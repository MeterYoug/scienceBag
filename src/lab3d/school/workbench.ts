import {T,c,node,box,pan,ring,label,visibleBounds,trialSeconds,type Trial} from "./kit";
import {specimen,seekSpecimen,setSpecimenCondition,readSpecimen,specimenString} from "./specimens";
import {createStage,reducedMotion} from "../stage";
import {carry,spot,target,springPlay,motionTracks,type Grip,type Round} from "../spring-play";
import {annotatedText} from "../../catalog-text";
import {labelReading} from "../workbench-labels";
import {byId} from "../../dom";

type Sample={model:string;label:string;reading:string;bin?:number;value?:number;unit?:string};
interface Spec {observe:Sample[];experiment:Sample[];kind:"sort"|"order"|"compare"|"measure";bins:string[];}
function mount(field:HTMLElement){
  const data:Spec=JSON.parse(byId("school-specimens").textContent!);
  const frame=byId("workbench-stage"),canvas=byId<HTMLCanvasElement>("workbench-canvas"),tools=byId("workbench-tools");
  const flat=byId<HTMLButtonElement>("workbench-picture"),model=byId<HTMLButtonElement>("workbench-model"),angle=byId<HTMLButtonElement>("workbench-angle");
  const zoom=document.createElement("button");zoom.type="button";zoom.className="workbench-zoom";tools.insertBefore(zoom,angle);labelReading(zoom,"放大");
  for(const b of [model,flat,angle])labelReading(b,b.textContent!);
  let supported=false,preferModel=true,shown=false,step=0;
  let play:ReturnType<typeof springPlay>|undefined;
  const stage=createStage(canvas,null,available);
  function available(ok:boolean){
    supported=ok;shown=ok&&preferModel&&step<2;tools.hidden=!ok||step>=2;frame.hidden=!shown;
    document.body.dataset.renderer=shown?"3d":"flat";
    model.setAttribute("aria-pressed",String(shown));flat.setAttribute("aria-pressed",String(!shown));
    if(!shown)play?.cancel();stage?.present(shown);
  }
  if(!stage){available(false);return ()=>{};}
  const lab=stage,tracks=motionTracks(),root=node(lab.scene),holder=node(root),table=node(root),history=node(root);
  root.position.y=.16;
  const subject=specimen(data.observe[0].model);holder.add(subject);
  const nav=document.createElement("figcaption");nav.className="specimen-browser";
  function button(t:string,py:string){const el=document.createElement("button");el.type="button";el.innerHTML=annotatedText(t,py);return el;}
  const prev=button("上一个","shàng yí gè"),next=button("下一个","xià yí gè"),name=document.createElement("strong");
  name.setAttribute("aria-live","polite");nav.append(prev,name,next);
  const tip=document.createElement("div");tip.className="specimen-tip";frame.append(nav,tip);
  const controls=(key:string)=>field.querySelector<HTMLButtonElement>('[data-choice="'+key+'"]:not([disabled])');
  const samples=()=>step===0?data.observe:data.experiment;
  let selected=0,bearing=.18,placed=0,loadIndex=-1,count=0,fraction=1,lastStep=-1;
  let active=data.observe[0],trial:Partial<Trial>={},previous:Sample|undefined;
  let candidates:number[]=[],pendingPhoto="",photoCaption="",issued="",previousCount=0;
  const comparisons=new Map<string,T.Group>();
  const receipts=new Map<number,T.Group>(),panels=new Map<string,T.Group>(),photographed=new Set<string>();
  const values=data.experiment.map(s=>s.value??0),testedStrings=new Set<number>();
  const lesson=document.body.dataset.lesson;
  const pendingManual=new Set<HTMLElement>();
  const read=()=>readSpecimen(subject);
  function fit(envelope=false){
    root.rotation.y=bearing+(active.model.startsWith("vane")?.44:/^(pinholes|light|prism)\./.test(active.model)?.40:0);
    const bounds=visibleBounds(root);
    if(envelope&&holder.visible){const saved=fraction;for(const phase of [0,.5,1]){seekSpecimen(subject,phase);bounds.union(visibleBounds(root));}seekSpecimen(subject,saved);}
    if(!bounds.isEmpty()){bounds.expandByScalar(.09);lab.frameSubject(bounds,/^(vane|boat|coil|pinholes|strings|pulley|prism|sieve)/.test(active.model)?.53:.32);}
  }
  function seek(f:number){fraction=f;seekSpecimen(subject,f);}
  function motionState(){frame.dataset.motion=tracks.settled()?"settled":"moving";}
  function finish(){
    tracks.tick(0,true);motionState();if(shown){play?.afterRender();album();}
  }
  function album(){
    if(!tracks.settled()||!shown)return;
    const key=pendingPhoto;pendingPhoto="";
    const manual=[...pendingManual];pendingManual.clear();
    if(!manual.length&&(!key||photographed.has(key)))return;
    const old=name.innerHTML;
    if(photoCaption)name.textContent=photoCaption;
    if(manual.length)manual.forEach(b=>b.click());
    else document.querySelector<HTMLButtonElement>(".field-camera button:first-of-type:not(:disabled)")?.click();
    if(key)photographed.add(key);name.innerHTML=old;
  }
  function clearFurniture(){
    for(const item of [...panels.values(),...comparisons.values()])item.removeFromParent();
    table.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});table.clear();
    for(const token of receipts.values())token.removeFromParent();history.clear();
  }
  function context(sample:Sample,i:number):Partial<Trial>{
    return {lesson,stage:step,index:i,label:sample.label,value:sample.value,unit:sample.unit,readings:values,
      from:previous?.model.split(".")[0]===sample.model.split(".")[0]?previous.model.split(".")[1]:undefined,
      previousValue:previous?.unit===sample.unit?previous?.value:undefined,
      ...(lesson==="dx-g4b-p46"&&step===1?{count:i===0?0:1,previousCount:i<=1?0:1}:{}),
      ...(step===1&&loadIndex===i?{count,previousCount,capacity:sample.value}:{})};
  }
  function begin(owner:T.Object3D=subject,render=seek,duration=trialSeconds(active.model,trial)){
    tracks.run(owner,shown?duration:0,render);motionState();
  }
  function choose(key:string){
    if(key==="inspect"){begin();if(active.model.startsWith("ruler.")&&!active.model.endsWith("still"))sound(Number(read().frequency),.09);return;}
    if(key==="rhizome-bud"||key==="rhizome-node"||key==="rhizome-roots"){
      if(step===0)controls("see-"+selected)?.click();
      trial={...trial,feature:key==="rhizome-bud"?"bud":key==="rhizome-roots"?"roots":"node"};
      setSpecimenCondition(subject,active.model,trial);begin();return;
    }
    if(key.startsWith("pluck-")){
      const i=Number(key.slice(6)),voice=specimenString(subject,i);
      if(voice){testedStrings.add(i);begin(voice.owner,voice.draw,voice.seconds);sound(voice.owner.userData.hz,voice.owner.userData.strength);
        if(["dx-g4a-p91","dx-g4a-p94"].includes(lesson??"")){tip.hidden=false;tip.textContent=["甲","乙","丙"].map((n,j)=>n+"弦"+(testedStrings.has(j)?"已试奏":"待试奏")).join("　");}}
      return;
    }
    controls(key)?.click();
  }
  let audio:AudioContext|undefined,soundGeneration=0;
  const ringing=new Set<OscillatorNode>();
  function hush(){soundGeneration++;for(const voice of ringing)voice.stop();ringing.clear();}
  byId("mute-voice").addEventListener("click",()=>queueMicrotask(()=>{if(byId("mute-voice").getAttribute("aria-pressed")==="true")hush();}));
  function sound(hz:number,strength:number){
    if(byId("mute-voice").getAttribute("aria-pressed")==="true"||!window.AudioContext)return;
    try{audio??=new AudioContext();const ctx=audio,generation=soundGeneration;void ctx.resume().then(()=>{
      if(generation!==soundGeneration)return;
      const oscillator=ctx.createOscillator(),volume=ctx.createGain(),now=ctx.currentTime;
      oscillator.frequency.value=hz*66;volume.gain.setValueAtTime(strength*.32,now);volume.gain.exponentialRampToValueAtTime(.0001,now+.83);
      oscillator.connect(volume).connect(ctx.destination);ringing.add(oscillator);oscillator.onended=()=>{ringing.delete(oscillator);oscillator.disconnect();volume.disconnect();};
      oscillator.start(now);oscillator.stop(now+.85);
    }).catch(()=>{});}catch{/* The visible vibration also works without an audio device. */}
  }
  play=springPlay(lab,canvas,frame,choose,tracks.settled);
  function addHistory(toTrays:boolean){
    for(let i=0;i<placed;i++){
      const item=data.experiment[i];
      let token=receipts.get(i);
      if(!token){token=specimen(item.model);setSpecimenCondition(token,item.model,context(item,i));seekSpecimen(token,1);receipts.set(i,token);}
      history.add(token);
      if(toTrays){
        const inBin=data.experiment.slice(0,i).filter(s=>s.bin===item.bin).length;
        token.scale.setScalar(.22/(item.model.includes("+")?1.5:1));
        token.position.set(((item.bin??0)-(data.bins.length-1)/2)*1.43+(inBin%3-1)*.28,.12,.85+Math.floor(inBin/3)*.23);
      }else{
        token.scale.setScalar(.29/(item.model.includes("+")?1.5:1));token.position.set((i-(data.experiment.length-1)/2)*.70,.09,.93);
        label(table,String(i+1),.13,.11,token.position.x,.075,1.22,true);
        if(i>0&&["dx-g5b-p46","dx-g6a-p69","dx-g6a-p72"].includes(lesson??""))
          table.add(new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(token.position.x-.49,.21,1.02),.25,0x496d4b,.09,.08));
      }
    }
  }
  function paired(sample:Sample){
    if(!previous||previous===sample||!/^tree|^branch|^seedling|^beans|^bird\+|^pot\+|^leaf|^paper\.(stack|reuse)|^dough|^metal|^coast|^stars|^terrain|^moons/.test(sample.model))return;
    const key=previous.model+"|"+previous.label;let other=comparisons.get(key);
    if(!other){other=specimen(previous.model);comparisons.set(key,other);}
    setSpecimenCondition(other,previous.model,context(previous,Math.max(0,samples().indexOf(previous))));seekSpecimen(other,1);
    table.add(other);const width=.72/Math.max(1,sample.model.split("+").length);
    other.scale.setScalar(width);holder.scale.setScalar(width);other.position.set(-.84,0,-.14);holder.position.set(.84,0,-.14);
    label(table,previous.label,1.15,.17,-.84,.04,.62,true);label(table,sample.label,1.15,.17,.84,.04,.62,true);
  }
  function webBranch(){
    if(lesson!=="dx-g6a-p72"||placed<4)return;
    let mouse=comparisons.get("web-mouse");if(!mouse){mouse=specimen("mouse");comparisons.set("web-mouse",mouse);}
    table.add(mouse);mouse.scale.setScalar(.22);mouse.position.set(0,0,1.58);
    for(const [x1,z1,x2,z2] of [[-.97,1.16,-.24,1.60],[.18,1.60,.96,1.16]]){
      const dir=new T.Vector3(x2-x1,0,z2-z1);
      table.add(new T.ArrowHelper(dir.clone().normalize(),new T.Vector3(x1,.16,z1),dir.length(),0x496d4b,.10,.08));
    }
  }
  function feedbackForModel(){
    const r=read();let text="";
    if(typeof r.swings==="number")text="完整往返 "+r.swings+"／10 次，"+Number(r.elapsed).toFixed(1)+" 秒";
    else if(r.frequency!==undefined&&active.model!=="ruler.still")text="慢放对照：相同的 1 秒内，尺端约振动 "+Math.round(Number(r.frequency))+" 次";
    else if(r.morning!==undefined){text=active.model.endsWith("summer")||active.model.endsWith("winter")?"模型中北纬 35° 的白昼约 "+Number(r.dayHours).toFixed(1)+" 小时，正午太阳高度约 "+Math.round(Number(r.noonAltitude))+"°":"标记从东到西："+String(r.morning).split("").join("、");}
    else if(r.strands!==undefined)text="重物由 "+r.strands+" 段绳支承"+(r.strands===2?"，绳端行程是升程的 2 倍":"，绳端行程等于升程");
    if(text){tip.hidden=false;if(tip.textContent!==text)tip.textContent=text;}
  }
  function render(action="",accepted=false,actedIndex=selected){
    play!.cancel();clearFurniture();
    const sample=active=samples()[selected];trial=context(sample,selected);
    setSpecimenCondition(subject,sample.model,trial);seek(accepted?0:1);
    holder.position.set(0,0,0);holder.scale.setScalar(1);holder.visible=true;
    frame.dataset.specimen=sample.model;frame.dataset.condition=String(selected);
    name.innerHTML=annotatedText(sample.label,sample.reading);
    prev.disabled=next.disabled=candidates.length<2;nav.classList.toggle("single",prev.disabled);
    const scaleNote=sample.model==="sun+earth"?"太阳和地球分别放大展示，大小和距离未按比例。":sample.model.startsWith("planets.")?"组内大小按实际比例缩小，间距为观察留白。":"";
    tip.hidden=!scaleNote;tip.textContent=scaleNote;
    const bounds=visibleBounds(subject),h=bounds.max.y-bounds.min.y;
    const at=spot(holder,"拿起","ná qǐ",-.39,h*.64),grips:Grip[]=[];
    const observe=spot(holder,"观察","guān chá",0,h*.62);
    let hint="";
    if(step===0){
      paired(sample);
      hint="点实物或按回车观察，拖动空处可以转动视角。";
      grips.push({...observe,kind:"hold",key:"see-"+selected});
    }else if(data.kind==="sort"){
      holder.scale.setScalar(.83);holder.position.z=-.40;
      const trays=data.bins.map((bin,i)=>{
        const tray=node(table,(i-(data.bins.length-1)/2)*1.43,0,.94);
        pan(tray,.55,i===0?"#a4b6a4":"#b7a789").scale.y=.55;
        const display=bin.length<=4?bin:["甲盘","乙盘","丙盘","丁盘"][i];
        const b=controls("bin-"+i),py=bin.length<=4?[...b?.querySelectorAll("rt")??[]].map(el=>el.textContent?.trim()).join(" "):["jiǎ pán","yǐ pán","bǐng pán","dīng pán"][i];
        if(b&&bin.length>4&&!b.querySelector(".bin-prefix")){const marker=document.createElement("span");marker.className="bin-prefix";marker.innerHTML=annotatedText(display,py)+" · ";b.prepend(marker);}
        return target("bin-"+i,spot(tray,display,py,0,.18),sample.bin===i);
      });
      addHistory(true);holder.visible=placed<data.experiment.length;
      if(holder.visible){
        grips.push({...carry(at,trays),finish:(_f,committed)=>{if(committed)begin();}});
        grips.push({...observe,kind:"hold",key:"inspect"});hint="先点观察看实物，再把它拖进盘里。也可以点拿起，再选盘。";
      }else name.textContent="所有物品已归类";
    }else if(data.kind==="order"){
      holder.scale.setScalar(.84);holder.position.set(-.37,0,-.38);addHistory(false);webBranch();
      const slot=node(table,1.03,0,-.07);box(slot,0,.06,0,.65,.11,.53,c.wood);ring(slot,[0,.13,0],.18,.012,c.brass,true);
      if(controls("order-"+selected))grips.push(carry(at,[target("order-"+selected,spot(slot,"记录台","jì lù tái",0,.21))]));
      grips.push({...observe,kind:"hold",key:"inspect"});hint="观察候选步骤，按先后放到记录台。已放好的实物留在前排。";
    }else {
      paired(sample);
      const key=(data.kind==="compare"?"trial-":"measure-")+selected;
      const before=fraction;
      grips.push({...spot(holder,"试一次","shì yí cì",-.31,h*.69),kind:"swipe",key,
        preview:f=>seek(f),finish:()=>seek(before)});
      hint="点实物试一次，也可以横向拖动观察过程，或用键盘操作。";
      if(loadIndex===selected&&controls("add-weight")){
        const weight=node(table,-1.10,.07,.46);ring(weight,[0,.04,0],.15,.036,c.metal,true);
        grips.unshift({...carry(spot(weight,"砝码","fǎ mǎ",0,.09),[target("add-weight",spot(holder,"放这里","fàng zhè lǐ",0,.32))]),tapKey:"add-weight"});
      }
    }
    if(step===1){
      for(const [id,title,py] of [["middle-aperture","移中孔","yí zhōng kǒng"],["optical-mirror","转镜面","zhuǎn jìng miàn"],["rope-end","拉绳","lā shéng"],["ruler-tip","拨尺端","bō chǐ duān"]]){
        const part=subject.getObjectByName(id);if(!part)continue;
        const at=spot(part,title,py);if(id==="ruler-tip")at.point.set(.43,.43,0);
        const key=data.kind==="measure"?"measure-"+selected:data.kind==="order"&&controls("order-"+selected)?"order-"+selected:"inspect";
        const spare=grips.findIndex(g=>g.key==="inspect");if(spare>=0&&data.kind==="sort")grips.splice(spare,1);
        let saved=fraction;
        grips.unshift({...at,kind:"swipe",key,begin:()=>{saved=fraction;},preview:f=>seek(f),finish:()=>seek(saved)});
      }
    }
    if(sample.model==="lotusRoot"&&holder.visible){
      for(const [key,text,py] of [["rhizome-bud","看芽","kàn yá"],["rhizome-node","看节","kàn jié"],["rhizome-roots","看细根","kàn xì gēn"]]){
        const part=subject.getObjectByName(key);if(part)grips.unshift({...spot(part,text,py),kind:"hold",key});
      }
    }
    if(sample.model.startsWith("strings.")||sample.model.startsWith("pluck.")){
      const voices:Grip[]=[];for(let i=0;i<3;i++){const part=subject.getObjectByName("pluck-"+i);if(part)voices.push({...spot(part,["拨甲弦","拨乙弦","拨丙弦"][i],["bō jiǎ xián","bō yǐ xián","bō bǐng xián"][i],0,.47,(i-1)*.26),kind:"hold",key:"pluck-"+i});}
      grips.unshift(...voices);
    }
    let board:T.Group|undefined;
    const measured=step===1&&sample.value!==undefined&&(data.kind==="measure"||data.kind==="compare")&&
      (field.querySelector('[data-trial-result="'+selected+'"]')?.getAttribute("data-recorded")==="true");
    if(measured){const text=sample.value+" "+sample.unit;board=panels.get(text);
      if(!board){board=new T.Group();box(board,0,.15,0,.68,.30,.043,c.green);label(board,text,.62,.22,0,.15,.026);panels.set(text,board);}
      table.add(board);board.position.set(.70,.025,.60);
    }
    fit(true);const round:Round={hint,grips};play!.set(round,step);
    canvas.setAttribute("aria-label",sample.label+"，立体实物模型");
    if(accepted){
      const acted=samples()[actedIndex];
      if(!action.startsWith("bin-")){if(board)board.visible=false;play!.beforeChoice();}
      if(sample.model==="ruler.still")hush();
      else if(sample.model.startsWith("ruler."))sound(Number(read().frequency),.09);
      const draw=(f:number)=>{seek(f);if(board)board.visible=f===1;
        feedbackForModel();
        if(f===1&&measured&&board)canvas.setAttribute("aria-label",sample.label+"，"+sample.value+" "+sample.unit);};
      if(action.startsWith("bin-")){
        const token=receipts.get(actedIndex);if(token){
          const end=token.position.clone(),start=new T.Vector3(0,.22,-.38),scale=token.scale.x;
          begin(token,f=>{seekSpecimen(token,f);token.position.lerpVectors(start,end,f);token.scale.setScalar(T.MathUtils.lerp(.69,scale,f));},trialSeconds(acted.model));
        }
        seek(1);
      }else begin(subject,draw);
      if(step===1&&(loadIndex<0||measured)){
        pendingPhoto=action.startsWith("bin-")?"bin-item-"+actedIndex:action==="add-weight"?"load-"+selected:action;
        photoCaption=acted.label+(acted.value!==undefined?"　"+acted.value+" "+acted.unit:"");
      }
      play!.afterChoice();
      previous=acted;
    }else{motionState();feedbackForModel();}
  }
  function browse(dir:number){if(candidates.length<2)return;finish();selected=candidates[(candidates.indexOf(selected)+dir+candidates.length)%candidates.length];render();}
  prev.onclick=()=>browse(-1);next.onclick=()=>browse(1);
  model.onclick=()=>{preferModel=true;available(supported);fit();};flat.onclick=()=>{finish();preferModel=false;available(supported);};
  angle.onclick=()=>{play!.cancel();bearing+=Math.PI/4;fit();};
  zoom.setAttribute("aria-pressed","false");zoom.onclick=()=>{play!.cancel();const close=zoom.getAttribute("aria-pressed")!=="true";lab.camera.zoom=close?1.33:1;lab.camera.updateProjectionMatrix();labelReading(zoom,close?"全景":"放大");zoom.setAttribute("aria-pressed",String(close));};
  let drag:{id:number;x:number;angle:number}|undefined;
  canvas.onpointerdown=e=>{if(e.isPrimary&&e.button===0){drag={id:e.pointerId,x:e.clientX,angle:bearing};canvas.setPointerCapture(e.pointerId);}};
  canvas.onpointermove=e=>{if(drag?.id===e.pointerId){bearing=drag.angle+(e.clientX-drag.x)*.011;fit();}};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=undefined;};
  field.addEventListener("click",e=>{const b=e.target instanceof Element?e.target.closest<HTMLButtonElement>("[data-choice]"):null;
    if(!shown||!b||b.disabled)return;finish();issued=b.dataset.choice??"";play!.beforeChoice();
  },true);
  document.addEventListener("click",e=>{const b=e.target instanceof Element?e.target.closest<HTMLElement>(".field-camera button:first-of-type,.field-album figure button"):null;
    if(!b||!shown||tracks.settled())return;e.preventDefault();e.stopPropagation();pendingManual.add(b);},true);
  byId("next").addEventListener("click",finish,true);
  reducedMotion.addEventListener("change",()=>{if(reducedMotion.matches)finish();});
  lab.start(dt=>{tracks.tick(dt,reducedMotion.matches);motionState();},()=>{play!.afterRender();album();});
  available(true);
  return (newStep:number,choice="")=>{
    step=newStep;available(supported);
    if(lastStep!==step){tracks.clear();pendingPhoto="";pendingManual.clear();previous=undefined;placed=0;loadIndex=-1;count=previousCount=0;selected=0;issued="";
      if(step===0){bearing=.18;photographed.clear();lab.camera.zoom=1;lab.camera.updateProjectionMatrix();labelReading(zoom,"放大");zoom.setAttribute("aria-pressed","false");}
    }
    if(lastStep!==step||choice.startsWith("order-"))testedStrings.clear();
    lastStep=step;if(step>1){play!.set(null,step);return;}
    const list=samples(),i=Number(choice.split("-").at(-1)),oldPlaced=placed;
    candidates=list.map((_,n)=>n);let accepted=!!choice&&issued===choice,acted=selected;
    if(step===1&&data.kind==="sort"){
      placed=Number(field.querySelector<HTMLElement>("[data-placed]")?.dataset.placed??0);
      accepted=accepted&&placed>oldPlaced;acted=oldPlaced;selected=Math.min(placed,list.length-1);candidates=[selected];
    }else if(step===1&&data.kind==="order"){
      placed=Number(field.querySelector<HTMLElement>("[data-placed]")?.dataset.placed??0);
      const remaining=[...field.querySelectorAll<HTMLButtonElement>('[data-choice^="order-"]')].map(b=>Number(b.dataset.choice!.slice(6)));
      accepted=accepted&&placed>oldPlaced;selected=accepted?i:remaining.includes(selected)?selected:remaining[0]??list.length-1;
      acted=selected;candidates=[...new Set([selected,...remaining])];
    }else if(/^(see|trial|measure)-\d+$/.test(choice)){selected=acted=i;
      if(step===1&&field.querySelector(".load-demo")){loadIndex=i;previousCount=count=0;}
    }else if(choice==="add-weight"){previousCount=count;count=Number(field.querySelector<HTMLElement>(".load-demo")?.dataset.weight??0);}
    if(choice&&!accepted){issued="";return;}
    render(choice,accepted,acted);issued="";
  };
}
window.mountGradeWorkbench=mount;
