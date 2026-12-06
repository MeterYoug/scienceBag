import type {Model} from "./models";
export interface Trial {
  setting:number; result:number; label:string; image:string;
  wind?:{seconds:number; facing:number; curve?:"spin-up"};
  motion?:{bearing:number;mid:number;before:string;during:string};
}
const prefix="science-bag.renjiao.g1a.evidence.";
export const lessonFiles:Record<Model,string>={fish:"g1a-01",tumbler:"g1a-02",wheel:"g1a-03"};
export function decodeTrials(model:Model,raw:string):Trial[]{
  try{
    if(raw.length>650000)return [];
    const value:unknown=JSON.parse(raw);
    if(!Array.isArray(value)||value.length!==2)return [];
    const views={fish:["fish","fish-open","fish-cup"],tumbler:["tumbler","tumbler-open","tumbler-high"],wheel:["wheel","wheel-tilt"]}[model];
    const validImage=(img:unknown)=>typeof img==="string"&&(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(img)||
      views.some(view=>img==="../assets/grade-1-first-term/explorer/"+view+".webp"));
    const valid=value.every(t=>t && (t.setting===0 || t.setting===1) && Number.isFinite(t.result) &&
      typeof t.label==="string" && t.label.length<64 && typeof t.image==="string" &&
      validImage(t.image)&&(!t.motion||Number.isFinite(t.motion.bearing)&&t.motion.mid>0&&t.motion.mid<1&&validImage(t.motion.before)&&validImage(t.motion.during)));
    if(!valid || value[0].setting===value[1].setting)return [];
    if(model==="wheel" && !value.every(t=>
      t.result===(t.setting?4:1) && (t.wind===undefined || (t.wind?.seconds===2 && [0,1].includes(t.wind?.facing)&&(t.wind.curve===undefined||t.wind.curve==="spin-up")))
    ))return [];
    if(model!=="wheel"&&!value.every(t=>t.result===1-t.setting))return [];
    return value;
  }catch{return [];}
}
// Direct review trips also work when a browser isolates each file's storage.
const returned=new Map<Model,Trial[]>();
export function readReturnedTrials(){
  const payload=new URLSearchParams(location.hash.slice(1));
  const model=payload.get("experiment");
  if(model!=="tumbler" && model!=="fish" && model!=="wheel")return;
  const pair=decodeTrials(model,payload.get("pair")??"");
  if(pair.length)returned.set(model,pair);
  history.replaceState(null,"",location.pathname+location.search);
}
export function readTrials(model:Model):Trial[]{
  const carried=returned.get(model);
  if(carried)return carried;
  try{return decodeTrials(model,localStorage.getItem(prefix+model)??"null");}catch{return [];}
}
export function saveTrials(model:Model,trials:Trial[]){
  if(trials.length!==2)return false;
  try{localStorage.setItem(prefix+model,JSON.stringify(trials));return true;}catch{return false;}
}
export function rockingAngle(level:number,t:number){
  // Damped restoring motion below the centre of curvature; the high ballast tips to a side rest.
  if(t>=2.1)return level===0?0:1.48;
  const release=.70;
  return level===0 ? release*Math.exp(-1.68*t)*Math.cos(7.4*t) :
    1.48-(1.48-release)*Math.exp(-2.0*t)*(Math.cos(4.5*t)+.44*Math.sin(4.5*t));
}
