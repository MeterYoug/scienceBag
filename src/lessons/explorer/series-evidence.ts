import type {Evidence} from "../../lab3d/school/kit";
import type {CargoState,Run} from "./series-control";
export type Observation={index:number;model:string;bearing:number;offset:number;photo?:string;run?:Run;frames?:Evidence[];voyage?:CargoState[]};
type Study={id:string;trials:{model:string}[]};
export const front=-.19;
export const phases=[0,.45,1] as const;
function between(n:unknown,min:number,max:number):n is number{return typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;}
function cargo(c:CargoState){return c&&between(c.count,0,3.15)&&between(c.offset,-2.12,2.12);}
function validFrames(frames:Evidence[]){
  return Array.isArray(frames)&&frames.length===3&&frames.every((frame,i)=>
    frame&&frame.fraction===phases[i]&&Object.values(frame).every(v=>
      typeof v==="boolean"||typeof v==="number"&&Number.isFinite(v)||typeof v==="string"&&v.length<120));
}
function validRun(r:Run,st:Study){
  return r&&typeof r==="object"&&!Array.isArray(r)&&(r.from===undefined||st.trials.some(t=>t.model===r.from))&&
    [r.drive,r.start].every(v=>v===undefined||between(v,0,1))&&
    (r.direction===undefined||r.direction===1||r.direction===-1)&&
    (!r.cargo&&!r.origin||cargo(r.cargo!)&&cargo(r.origin!));
}
export function evidenceBook(progressKey:string){
  const session=new Map<string,Observation[]>(),pending=new Set<string>();
  const key=(id:string)=>progressKey+".evidence."+id;
  function read(st:Study):Observation[]{
    const recent=session.get(st.id);if(recent)return recent.map(r=>({...r}));
    try{
      const raw=localStorage.getItem(key(st.id));if(!raw||raw.length>50000)return [];
      const value=JSON.parse(raw);if(!Array.isArray(value)||value.length!==2)return [];
      const pair:Observation[]=value.map((e,i)=>typeof e==="string"?{index:st.trials[i].model===e?i:st.trials.findIndex(t=>t.model===e),model:e,bearing:front,offset:0}:
        {index:e.index,model:e.model,bearing:e.bearing,offset:e.offset,run:e.run,frames:e.frames,voyage:e.voyage});
      if(pair[0].index===pair[1].index||!pair.every(r=>
        (r.index===0||r.index===1)&&r.model===st.trials[r.index].model&&Number.isFinite(r.bearing)&&
        Number.isInteger(r.offset)&&Math.abs(r.offset)<=2&&
        (r.run===undefined||validRun(r.run,st))&&
        (r.voyage===undefined||Array.isArray(r.voyage)&&r.voyage.length>1&&r.voyage.length<=32&&r.voyage.every(cargo))&&
        (r.frames===undefined||validFrames(r.frames))))return [];
      return pair;
    }catch{return [];}
  }
  function flush(){
    try{
      for(const id of pending){
        const params=session.get(id)!.map(({photo,...entry})=>entry);
        localStorage.setItem(key(id),JSON.stringify(params));pending.delete(id);
      }
      return true;
    }catch{return false;}
  }
  return {read,flush,keep(st:Study,pair:Observation[]){
    session.set(st.id,pair.map(r=>({...r})));pending.add(st.id);return flush();
  }};
}
