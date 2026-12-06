import {byId} from "../../dom";
import {annotatedText} from "../../catalog-text";
import {bindPinyinSwitch} from "../../pinyin";
import {completeDaxiangLesson} from "../../progress";
import {mountSeriesModel} from "./series-model";
import {cargoAt,condition,deviceFor,driveAt,readings,trialRun,type CargoState,type Run} from "./series-control";
import {reducedMotion} from "../../lab3d/stage";
import {clamp,trialSeconds,type Evidence} from "../../lab3d/school/kit";
import {evidenceBook,front,phases,type Observation} from "./series-evidence";
import {soundMuted,rememberMute,watchMute} from "../../sound-preference";
import {createLabAudio} from "../../lab3d/audio";
import motions from "../../../content/renjiao/motions.json";

type Trial={action:string;model:string;observation:string};
type Study={id:string;question:string;trials:[Trial,Trial];claim:string;foil:string;audio:string;title:string};
type Lesson={id:string;review:boolean;progress:string;studies:Study[];readings:Record<string,string>};
const data:Lesson=JSON.parse(byId("study-data").textContent!);
const actions=byId("actions"),trail=byId("trail"),feedback=byId("feedback"),instruction=byId("instruction");
const canvas=byId<HTMLCanvasElement>("model"),flat=byId<HTMLImageElement>("fallback"),angle=byId<HTMLButtonElement>("angle");
const next=byId<HTMLAnchorElement>("next-lesson"),audioButton=byId<HTMLButtonElement>("voice");
const speaker=new Audio(),voicePath="../assets/grade-1-first-term/explorer/audio/";
let toneContext:AudioContext|undefined,rulerTone:OscillatorNode|undefined;
function silenceRuler(){if(rulerTone){rulerTone.stop();rulerTone=undefined;}}
let modelKey="",active=-1,round=0,match=0,phase:"study"|"match"|"claim"|"done"="study";
let records:Observation[]=[],muted=soundMuted(),progressSaved=false;
let load=0,offset=0,triedSide=false;
const album=evidenceBook(data.progress);
const study=()=>data.studies[round];
const image=(recipe:string)=>"../assets/renjiao/models/"+recipe+".webp";
const boat=()=>study().trials[0].model==="boat.one"&&study().trials[1].model==="boat.loaded";
const cargoImage=(n:number,pos:number)=>image("cargo-"+n+"-"+(pos+2));
const adjust=byId<HTMLInputElement>("adjust"),deviceBox=byId("device");
const cargoRange=byId<HTMLInputElement>("cargo-position"),cargoBox=byId("cargo");
function ruby(text:string){
  return annotatedText(text.replaceAll("&","&amp;").replaceAll("<","&lt;"),data.readings[text]);
}

let subjectIndex=0,run:Run={},fraction=0,busy=false,raf=0,clockStart=0,duration=0;
let voyage:CargoState[]=[],replay:Observation|undefined,group=-1,replayVoyage=false,queuedEnd:(()=>void)|undefined;
const bench=byId("bench"),caption=byId("bench-label");
const device=()=>deviceFor(study().trials[0].model,study().trials[1].model,study().id);
const strengthFor=(i:number)=>device()?.reversed?1-i:i;
function present(ok:boolean){
  canvas.hidden=!ok;flat.hidden=ok;angle.hidden=!ok;
  flat.tabIndex=ok?-1:0;bench.dataset.renderer=ok?"3d":"illustration";
  if(!ok&&modelKey)showFrame(fraction);
}
const scene=mountSeriesModel(canvas,present);present(!!scene);
const defaultRun=(i:number)=>trialRun(study().trials,i);
function configure(i:number,settings:Run,bearing?:number){
  subjectIndex=i;run=settings;modelKey=study().trials[i].model;
  scene?.set(modelKey,condition(modelKey,study().id,i,settings),bearing);
  flat.alt=study().trials[i].action;canvas.setAttribute("aria-label",flat.alt+"，点实物操作，拖空白处转动");
}
function currentCargo(f=fraction){return cargoAt(run.origin??{count:0,offset:0},run.cargo??{count:0,offset:0},f);}
function showFrame(f:number){
  fraction=f;scene?.seek(f);const d=device(),actual=scene&&!canvas.hidden?scene.read() as Evidence:readings(d?.kind,run,f);
  let text=study().trials[subjectIndex].action,src=image(modelKey);
  if(d){
    const value=driveAt(d.kind,run,f),pct=Math.round(100*value);
    if(d.kind==="switch")text=(study().id==="g3a-10"?"接头":"开关")+"行程 "+pct+"% · "+(value===1?"已接通，灯亮":"未接通，灯灭");
    if(d.kind==="heat")text="水浴 "+Math.round(100*Number(actual.bath??value))+"% · 液柱 "+pct+"%";
    if(d.kind==="string")text=(run.direction===-1?"反向":"正向")+"拨弦 · 力度 "+pct+"% · "+(f===0?"弦已拨开":f===1?"弦已停稳，虚线是最大振幅":"振幅正在减小");
    adjust.setAttribute("aria-valuetext",text);
    src=image(study().trials[Number(d.reversed?value<.5:d.kind==="switch"?value===1:value>=.5)].model);
  }else if(run.cargo&&boat()){
    const at=currentCargo(f),pos=run.cargo.offset,slot=Math.round(Math.max(-2,Math.min(2,pos)));
    const place=slot===0?"中间":slot<0?"左边":"右边";
    text=run.cargo.count+" 件 · "+place+" · "+(!run.cargo.count?"空船":f<1?"船身调整中":slot<0?"左边下沉":slot>0?"右边下沉":"船身平稳");
    byId("cargo-reading").textContent=text;cargoRange.setAttribute("aria-valuetext",place);
    src=cargoImage(Math.round(run.cargo.count),run.cargo.count?Math.max(-2,Math.min(2,Math.round(at.offset))):0);
  }else{
    if(typeof actual.mass==="number")text+=" · "+actual.mass.toFixed(1)+" g";
    if(typeof actual.attracted==="number"&&!/attract|repel/.test(modelKey))text+=" · 吸起 "+actual.attracted+" 枚";
    if(typeof actual.deflection==="number"&&modelKey.startsWith("compass"))text+=" · 偏转 "+Math.round(Math.abs(actual.deflection)*180/Math.PI)+"°";
    if(f>0&&f<1&&Object.hasOwn(motions,modelKey)&&!reducedMotion.matches)src="../assets/renjiao/motion/"+modelKey+".webp";
  }
  if(flat.getAttribute("src")!==src)flat.src=src;
  caption.textContent=text;
}
function stop(){cancelAnimationFrame(raf);raf=0;busy=false;queuedEnd=undefined;}
function renderAt(f:number){
  if(replayVoyage&&replay?.voyage&&replay.voyage.length>1){
    const path=replay.voyage,t=f*(path.length-1),i=Math.min(Math.floor(t),path.length-2);
    if(i!==group){configure(replay.index,{...replay.run,origin:path[i],cargo:path[i+1]});group=i;}
    showFrame(t-i);
  }else showFrame(f);
}
function settle(){
  if(!busy)return;
  const end=queuedEnd;stop();renderAt(1);end?.();draw();
}
function animate(end?:()=>void,from=0){
  stop();busy=true;queuedEnd=end;clockStart=performance.now();
  duration=(scene?.seconds??trialSeconds(modelKey))*(replayVoyage&&replay?.voyage?replay.voyage.length-1:1)*1000;
  clockStart-=from*duration;renderAt(from);draw();
  if(reducedMotion.matches){settle();return;}
  function step(now:number){
    if(!busy)return;
    const f=clamp((now-clockStart)/duration);
    if(f===1){settle();return;}
    renderAt(f);raf=requestAnimationFrame(step);
  }
  raf=requestAnimationFrame(step);
}
reducedMotion.addEventListener("change",()=>{if(reducedMotion.matches)settle();if(modelKey)showFrame(fraction);});
document.addEventListener("visibilitychange",()=>{if(document.hidden){settle();silenceRuler();}});
window.addEventListener("pagehide",()=>{settle();silenceRuler();speaker.pause();});
angle.onclick=()=>scene?.turn(Math.PI/4);
function play(src:string){
  speaker.pause();speaker.onended=null;speaker.onerror=null;
  if(!src||muted||document.hidden)return;
  speaker.src=src;void speaker.play().catch(()=>{});
}
function guide(){if(phase==="done"&&!progressSaved)return "";return phase==="study"?study().audio:voicePath+(phase==="done"?"done":phase==="claim"?"review-claim":"review-start")+".mp3";}
function voiceState(){audioButton.textContent=muted?"开启语音":"重听提示";byId<HTMLButtonElement>("mute").setAttribute("aria-pressed",String(muted));byId("mute").textContent=muted?"已静音":"静音";}
function setMuted(value:boolean){
  muted=value;rememberMute(value);
  if(value){speaker.pause();silenceRuler();}voiceState();
}
audioButton.onclick=()=>{if(muted)setMuted(false);play(guide());};
byId("mute").onclick=()=>{setMuted(!muted);if(!muted)play(guide());};
const sound=createLabAudio(byId<HTMLButtonElement>("mute"));

function listen(){
  silenceRuler();
  if(muted||document.hidden)return;
  if(modelKey.startsWith("ruler.")&&modelKey!=="ruler.still"&&window.AudioContext){
    try{
      toneContext??=new AudioContext();const ctx=toneContext;
      if(ctx.state==="suspended")void ctx.resume().catch(()=>{});
      const frequency=Number((scene?.read() as Evidence|undefined)?.frequency??(modelKey.endsWith("short")?5.01:2.15));
      const tone=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
      tone.frequency.value=frequency*100;gain.gain.setValueAtTime(.12,now);gain.gain.exponentialRampToValueAtTime(.0008,now+.88);
      tone.connect(gain).connect(ctx.destination);tone.onended=()=>{tone.disconnect();gain.disconnect();if(rulerTone===tone)rulerTone=undefined;};
      rulerTone=tone;tone.start(now);tone.stop(now+.9);
    }catch{/* The ruler and peak outline also work with audio unavailable. */}
  }else if(device()?.kind==="string"||modelKey==="strings.one"){
    speaker.pause();sound("pluck",run.drive??.55);
  }else if(modelKey==="bell"&&study().id==="g4a-17")sound("bell");
}
bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle"));voiceState();
watchMute(value=>{muted=value;if(value){speaker.pause();silenceRuler();}voiceState();});
function button(text:string,key:string,act:()=>void,selected?:boolean){
  const b=document.createElement("button");b.type="button";b.dataset.action=key;b.innerHTML=ruby(text);
  if(selected!==undefined)b.setAttribute("aria-pressed",String(selected));
  b.onclick=act;actions.append(b);return b;
}
function shuffled(){return Math.random()<.5?[0,1]:[1,0];}
function note(text:string){feedback.innerHTML=ruby(text);}
function heading(text:string,prompt:string){
  byId("action-title").innerHTML=ruby(text);instruction.innerHTML=ruby(prompt);
}

function photo(){
  if(scene&&!canvas.hidden)try{return scene.capture(undefined,240);}catch{/* Drawing parameters still restore the evidence. */}
}
function showRecord(r:Observation,f=1,play=false){
  stop();replay=r;group=-1;replayVoyage=play;
  configure(r.index,r.run??defaultRun(r.index),r.bearing);
  if(boat()){
    load=r.index?3:1;offset=r.offset;triedSide=load===3;
    if(!r.run)configure(r.index,{...run,cargo:{count:load,offset}},r.bearing);
    cargoRange.value=String(offset);
  }
  if(device())adjust.value=String((run.drive??strengthFor(r.index))*100);
  if(play){listen();animate();}else renderAt(f);
}
function evidence(){
  trail.replaceChildren();if(!records.length)return;
  const list=document.createElement("div");list.className="record-list";
  for(const record of records){
    const i=record.index,t=study().trials[i],b=document.createElement("button");b.type="button";b.dataset.record=String(i);
    const thumb=document.createElement("img");thumb.src=record.photo??(boat()?cargoImage(i?3:1,record.offset):image(t.model));thumb.alt="";
    const text=document.createElement("small");text.innerHTML=ruby(t.action);b.append(thumb,text);
    b.setAttribute("aria-label","重看记录："+t.action);
    b.onclick=()=>{if(phase==="study")active=i;showRecord(record,0,true);note(t.observation);};list.append(b);
  }
  trail.append(list);
  if(replay){
    const bar=document.createElement("div");bar.className="wheel-controls";
    ["动作前","过程中","稳定后"].forEach((label,i)=>{const b=document.createElement("button");b.type="button";b.textContent=label;
      b.onclick=()=>{showRecord(replay!,phases[i]);draw();note(label+" · "+(i===2?study().trials[subjectIndex].observation:caption.textContent));};bar.append(b);});
    trail.append(bar);
  }
}
function advance(to:typeof phase){
  settle();phase=to;draw();play(guide());byId("action-title").focus({preventScroll:true});
}
function resetRound(retry=false){
  stop();held=undefined;replay=undefined;active=-1;match=shuffled()[0];load=offset=0;triedSide=false;voyage=[{count:0,offset:0}];
  records=retry?[]:album.read(study());phase=records.length?"match":"study";
  if(records.length){
    for(const r of records){showRecord(r);r.photo??=photo();}
    showRecord(records[0]);
  }else{
    let initial=defaultRun(0);
    if(boat())initial={origin:{count:0,offset:0},cargo:{count:0,offset:0}};
    if(device())initial={...initial,start:initial.drive};
    configure(0,initial,front);showFrame(1);adjust.value=String((initial.drive??0)*100);cargoRange.value="0";
  }
  draw();
}
function cargoTo(count:number,pos:number,preview=false){
  if(phase!=="study"||!boat())return;
  const origin=currentCargo();stop();replay=undefined;
  load=count;offset=pos;active=count===1?0:count===3?1:-1;
  configure(count<=1?0:1,{origin,cargo:{count,offset:pos}});
  cargoRange.value=String(Math.round(pos));
  const arrived=()=>{
    if(count===3&&pos!==0)triedSide=true;
    const last=voyage.at(-1);
    if(!last||last.count!==count||last.offset!==pos){
      if(voyage.length>=32)voyage.splice(2,1);
      voyage.push({count,offset:pos});
    }
  };
  if(preview){showFrame(1);draw();}else animate(arrived);
}
function select(i:number){
  if(phase!=="study")return;
  if(boat()){
    if(i===1&&(load===0||load===3))return;
    if(i===0){triedSide=false;voyage=[{count:0,offset:0}];}
    cargoTo(i===0?1:load+1,i===0?0:offset);return;
  }
  const d=device(),prior=modelKey,previous=d?driveAt(d.kind,run,fraction):undefined;
  stop();replay=undefined;active=i;const settings=defaultRun(i);
  if(prior!==study().trials[i].model)settings.from=prior;
  if(d){
    settings.start=previous;
    adjust.value=String(100*settings.drive!);
  }
  configure(i,settings);listen();animate();
}
function drive(value:number,direction=1,released=true){
  const d=device();if(!d||phase!=="study")return;
  if(d.kind!=="string"&&value===run.drive&&fraction===1&&active>=0&&!replay)return;
  const actual=driveAt(d.kind,run,fraction),prior=modelKey;
  stop();replay=undefined;
  const high=d.kind==="switch"?value===1:value>=.5;
  const which=Number(d.reversed?!high:high);
  active=value===0||value===1?which:-1;
  const start=d.kind==="switch"&&held?driveAt(d.kind,held.run,held.f):actual;
  configure(which,{from:prior,drive:value,start,direction});adjust.value=String(Math.round(value*100));
  if(d.kind==="string"&&released){listen();animate();}
  else if(d.kind==="heat"&&actual!==value)animate();
  else{showFrame(d.kind==="string"?0:1);draw();}
}
let held:{run:Run;i:number;active:number;side:boolean;f:number;load:number;offset:number;busy:boolean;end?:()=>void;voyage:CargoState[]}|undefined;
function rememberGrip(){if(!held)held={run,i:subjectIndex,active,side:triedSide,f:fraction,load,offset,busy,end:queuedEnd,voyage:[...voyage]};}
function cancelGrip(){
  if(!held)return;const h=held;held=undefined;
  stop();replay=undefined;active=h.active;load=h.load;offset=h.offset;triedSide=h.side;voyage=h.voyage;configure(h.i,h.run);
  adjust.value=String((h.run.drive??0)*100);cargoRange.value=String(Math.round(offset));showFrame(h.f);
  if(h.busy)animate(h.end,h.f);else draw();
}
function tap(slot?:number){
  if(phase!=="study"){if(replay)showRecord(replay,0,true);return;}
  if(boat()){
    if(!load)select(0);
    else if(slot!==undefined&&slot!==offset)cargoTo(load,slot);
    else if(load<3)select(1);else cargoTo(load,0);
  }else if(device()?.kind==="switch")select(run.drive===1?0:1);
  else if(device()?.kind==="heat")select((run.drive??0)>=.5?0:1);
  else{
    const [a,b]=study().trials,sameInstrument=a.model.split(".")[0]===b.model.split(".")[0];
    select(sameInstrument&&active>=0?1-active:subjectIndex);
  }
}
scene?.bind({grip:()=>phase!=="study"?"sample":boat()?"cargo":device()?.kind??"sample",
  value:()=>run.drive??0,tap,cancel:cancelGrip,
  move:(v,sign,released)=>{if(phase!=="study")return;rememberGrip();
    if(boat()){if(load)cargoTo(load,released?Math.round(v):v,!released);}
    else drive(v,sign,released);if(released){held=undefined;draw();}}});
function keys(e:KeyboardEvent){
  if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();scene?.turn(e.key==="ArrowRight"?.25:-.25);}
  if((e.key==="Enter"||e.key===" ")&&!e.repeat){e.preventDefault();tap();}
}
canvas.onkeydown=flat.onkeydown=keys;
flat.style.pointerEvents="auto";
let flatPress:{id:number;x:number;y:number;max:number;base:number}|undefined;
flat.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||flatPress)return;
  flatPress={id:e.pointerId,x:e.clientX,y:e.clientY,max:0,base:boat()?offset:run.drive??0};flat.setPointerCapture(e.pointerId);
};
function moveFlat(e:PointerEvent,released:boolean){
  const p=flatPress;if(!p||p.id!==e.pointerId)return;
  const dx=e.clientX-p.x,dy=p.y-e.clientY,delta=Math.abs(dx)>Math.abs(dy)?dx:dy;
  p.max=Math.max(p.max,Math.hypot(dx,dy));
  if(p.max<7){if(released)tap();return;}
  if(phase!=="study")return;
  rememberGrip();const travel=Math.max(44,flat.clientHeight*.28);
  if(boat()&&load){const pos=Math.max(-2,Math.min(2,p.base+delta/travel*2));cargoTo(load,released?Math.round(pos):pos,!released);}
  else if(device())drive(device()?.kind==="string"?clamp(Math.abs(delta)/travel):clamp(p.base+delta/travel),delta<0?-1:1,released);
}
flat.onpointermove=e=>moveFlat(e,false);
flat.onpointerup=e=>{if(flatPress?.id!==e.pointerId)return;moveFlat(e,true);flatPress=undefined;held=undefined;draw();};
flat.onpointercancel=flat.onlostpointercapture=()=>{if(flatPress){flatPress=undefined;cancelGrip();}};
adjust.onpointerdown=cargoRange.onpointerdown=rememberGrip;
adjust.onpointercancel=cargoRange.onpointercancel=cancelGrip;
adjust.oninput=()=>drive(Number(adjust.value)/100,1,false);
adjust.onchange=()=>{held=undefined;if(device()?.kind==="string")drive(Number(adjust.value)/100);else draw();};
cargoRange.oninput=()=>{if(load)cargoTo(load,Number(cargoRange.value));};
cargoRange.onchange=()=>{held=undefined;draw();};
adjust.onpointerup=cargoRange.onpointerup=()=>{held=undefined;draw();};
function showDevice(){
  cargoBox.hidden=!boat()||phase!=="study";cargoRange.disabled=load===0;
  const d=device();deviceBox.hidden=phase!=="study"||!d;
  if(!d)return;
  byId("adjust-label").innerHTML=ruby(d.label);byId("from").innerHTML=ruby(d.start);byId("to").innerHTML=ruby(d.end);
}
function recordTrial(){
  if(active<0||busy||fraction!==1||held||replay||records.some(r=>r.index===active)||boat()&&load===3&&(!triedSide||offset!==0))return;
  const frames=phases.map(f=>{scene?.seek(f);return {...(scene&&!canvas.hidden?scene.read():readings(device()?.kind,run,f)),recipe:modelKey,fraction:f};});
  const r:Observation={index:active,model:modelKey,bearing:scene?.bearing??front,offset,run,frames,photo:photo()};
  if(boat())r.voyage=voyage.map(c=>({...c}));
  records.push(r);if(records.length===2)album.keep(study(),records);draw();
}
function draw(){
  showDevice();
  scene?.hint();
  actions.replaceChildren();feedback.textContent="";next.hidden=phase!=="done";
  const st=study();
  byId("steps").innerHTML=["取证","对照","解释"].map((s,i)=>'<span'+(["study","match","claim"][i]===phase?' aria-current="step"':'')+'>'+s+"</span>").join("");
  if(data.review)byId("round").textContent="单元证据 "+(round+1)+"／"+data.studies.length+" · "+st.title;
  evidence();
  if(phase==="study"){
    heading(st.question,boat()?"每次添一件相同的货物，移动砝码观察船身。":"选一项操作，观察模型后把证据记下来。");
    st.trials.forEach((t,i)=>{
      const b=button(t.action,"trial-"+i,()=>select(i),i===active);
      if(boat()&&i===1)b.disabled=load===0||load===3;
    });
    if(active>=0){
      const taken=records.some(r=>r.index===active),balance=boat()&&load===3&&(!triedSide||offset!==0);
      note(balance?"把砝码移到一侧，等船倾斜后移回中间。":busy?"观察器材的变化，等它稳定后记录。":st.trials[active].observation);
      const b=button(taken?"已记录":"记下这次观察","record",recordTrial);
      b.disabled=taken||balance||busy||fraction!==1||!!held||!!replay;
    }else if(boat()&&load===2)note("再添一件，比较船身和水线。");
    else if(device()&&run.drive!==undefined&&run.drive>0&&run.drive<1)note("观察中间位置，再分别记录两端。");
    if(records.length===2){
      const b=button("对照两份记录","compare",()=>{
        album.keep(st,records);
        advance("match");
      });b.className="primary";
    }
  }else if(phase==="match"){
    heading("这条证据来自哪次观察？",st.trials[match].observation);
    for(const i of shuffled())button(st.trials[i].action,"match-"+i,()=>{
      const record=records.find(r=>r.index===i);if(record)showRecord(record);
      if(i!==match){note("再看看两份记录里的差别。");play(voicePath+"retry.mp3");return;}
      advance("claim");
    });
  }else if(phase==="claim"){
    heading("哪一项发现有证据支持？",st.question);
    for(const i of shuffled())button(i?st.foil:st.claim,"claim-"+i,async()=>{
      if(i){note("这句话与观察不符，再比较一次。");play(voicePath+"retry.mp3");return;}
      if(round+1<data.studies.length){round++;resetRound();play(guide());}
      else{
        actions.querySelectorAll("button").forEach(b=>b.disabled=true);
        progressSaved=await completeDaxiangLesson(data.id,data.progress,album.flush);
        advance("done");
      }
    });
  }else{
    heading(!progressSaved?"本课已完成":data.review?"单元证据已整理":"发现已记入书包",st.claim);
    if(data.review){
      trail.replaceChildren();
      const list=document.createElement("ol");list.className="findings";
      for(const s of data.studies){const li=document.createElement("li");li.innerHTML=ruby(s.claim);list.append(li);}trail.append(list);
    }
    button("再做一次","retry",()=>{round=0;resetRound(true);play(guide());});
  }
}
resetRound();play(guide());
