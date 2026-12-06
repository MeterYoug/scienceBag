import {byId} from "../../dom";
import {soundMuted,rememberMute,watchMute} from "../../sound-preference";
import {annotatedText} from "../../catalog-text";
import {bindPinyinSwitch} from "../../pinyin";
import {completeDaxiangLesson} from "../../progress";
import clips from "../../../content/daxiang/grade-1-first-term/rabbit-watch-voice.json";
import frames from "../../../assets/daxiang/grade-1-first-term/rabbit-watch/frames/anchors.json";
import {meadow,type Part,type RabbitPose} from "./meadow";

type Phase="search"|"guess"|"review"|"photo";
type Cue=keyof typeof clips;
type Card={id:string; frame:number; mirrored:boolean; image:string};
const partWords:Record<Part,[string,string]>={ears:["耳朵","ěr duo"],legs:["后腿","hòu tuǐ"],tail:["尾巴","wěi ba"]};
const stops:[number,string,string][]=[[17,"蹲下","dūn xià"],[38,"蹬地","dēng dì"],[72,"腾空","téng kōng"],[100,"落地","luò dì"]];
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
const art= document.body.dataset.assets!, official=document.body.dataset.lesson;
const packed:Record<string,string>=JSON.parse(document.getElementById("rabbit-media")?.textContent??"{}");
const media=(file:string)=>packed[file]??art+file;
const albumKey="science-bag.rabbit-photos."+(official||"preview");
const canvas=byId<HTMLCanvasElement>("stage"),flat=byId<HTMLImageElement>("flat"),frame=canvas.parentElement!;
const marker=byId<HTMLButtonElement>("marker"), parts=byId("parts"), help=byId<HTMLButtonElement>("part-help");
const scrub=byId<HTMLInputElement>("scrub"), action=byId<HTMLButtonElement>("main-action"), notes=byId<HTMLDialogElement>("notes");
const playVoice=byId<HTMLButtonElement>("play-voice"), player=new Audio(), guide=byId("guide-text");
const btn=(id:string)=>byId<HTMLButtonElement>(id);
const bound=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const read=(pair:[string,string])=>annotatedText(pair[0],pair[1]);
const stages:Record<Phase,[string,string,string]>={search:["寻找","找找短尾巴","自由观察"],guess:["猜想","哪里帮它跳起来？","观察身体"],review:["回放","看看哪里先发力","慢动作"],photo:["拍摄","拍下你的发现","选一帧"]};
const titles:Record<Phase,string>={search:"zhǎo zhao duǎn wěi ba",guess:"nǎ lǐ bāng tā tiào qǐ lái",review:"kàn kan nǎ lǐ xiān fā lì",photo:"pāi xià nǐ de fā xiàn"};
const pose:RabbitPose={angle:1.17,frame:0,jumping:false,mirrored:false};
let phase:Phase="search",cue:Cue="seek",tailFound=false,guess:Part|null=null,checked=false,helpOpen=false;
let tag:Part|null=null,hint=false,playing=false,motionId=0,observed=false,photoTaken=false,webgl=false,reference=false,run=0;
let points:Record<Part,{x:number;y:number}>|undefined;
let currentFlat="",notice="",audioTicket=0;
let introPending=false, introPaused=false, reviewFrameReady=false;
const angles=[1.17,.57,-.03,-.63,-1.30,Math.PI/2];
const sideAngle=()=>Math.asin(Math.sin(pose.angle));
const flippedPlate=()=>pose.mirrored!==(!pose.jumping&&Math.cos(pose.angle)<0);
const normalizeCards=(value:unknown):Card[]=>Array.isArray(value)?value.filter((c):c is Card=>c
  &&typeof c.id==="string"&&Number.isInteger(c.frame)&&c.frame>=0&&c.frame<=100&&typeof c.mirrored==="boolean"
  &&typeof c.image==="string"&&(!c.image||/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(c.image))):[];
function stored():Card[]{try{return normalizeCards(JSON.parse(localStorage.getItem(albumKey)??"[]"));}catch{return [];}}
let cards=stored();
function mergeStored(){const ids=new Set(cards.map(c=>c.id));cards.push(...stored().filter(c=>!ids.has(c.id)));cards.sort((a,b)=>b.id.localeCompare(a.id));}
function soundOff(){
  audioTicket++;player.onended=player.onerror=null;player.pause();
  playVoice.removeAttribute("data-speaking");playVoice.setAttribute("aria-label","听当前提示");
}
function finishIntro(){introPending=false;introPaused=false;askWhenReady();}
function speak(next:Cue,resume=false){
  soundOff();cue=next;
  if(player.muted){if(next==="slow"&&introPending)finishIntro();return;}
  if(next==="slow"&&phase==="review"&&!observed)introPending=true;
  const ticket=audioTicket,src=media("audio/"+next+".mp3");
  if(!resume||player.getAttribute("src")!==src)player.src=src;
  function finish(failed:boolean){
    if(ticket!==audioTicket)return;
    soundOff();
    if(failed)guide.textContent=clips[next];
    if(next==="slow"&&introPending)finishIntro();
  }
  player.onended=()=>{if(player.ended)finish(false);};
  player.onerror=()=>{if(player.error)finish(true);};
  void player.play().then(()=>{
    if(ticket===audioTicket){playVoice.dataset.speaking="";playVoice.setAttribute("aria-label","暂停提示");}
  }).catch(()=>finish(true));
}
playVoice.onclick=()=>{
  if(player.paused){const resume=introPaused;introPaused=false;speak(cue,resume);}
  else{introPaused=introPending;soundOff();}
};
function syncMute(){
  playVoice.disabled=player.muted;
  btn("mute").setAttribute("aria-pressed",String(player.muted));btn("mute").setAttribute("aria-label",player.muted?"开启声音":"静音");
}
player.muted=soundMuted();syncMute();
watchMute(value=>{
  if(player.muted===value)return;
  player.muted=value;soundOff();syncMute();
  if(value&&introPending)finishIntro();
});
btn("mute").onclick=()=>{
  player.muted=!player.muted;rememberMute(player.muted);soundOff();syncMute();
  if(player.muted&&introPending)finishIntro();
};
function tell(text:string,id:Cue,voice=true){guide.textContent=text;cue=id;if(voice)speak(id);}
const initialText="轻轻转个角度，找到尾巴就点一下。";
bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle"));

function stagePoints(loc:NonNullable<typeof points>){points=loc;if(!tag||marker.hidden)return;
  const x=loc[tag].x, y=loc[tag].y,half=marker.offsetWidth/2;
  const left=Math.round(bound(x,half+5,frame.clientWidth-half-5)),top=Math.round(bound(y-4,marker.offsetHeight+6,frame.clientHeight-5));
  // A breathing rabbit should not move a child's tap target by a fraction of a pixel every frame.
  if(!marker.style.left||Math.abs(left-parseInt(marker.style.left))>3)marker.style.left=left+"px";
  if(!marker.style.top||Math.abs(top-parseInt(marker.style.top))>3)marker.style.top=top+"px";
}
const filmedFrames=Object.keys(frames).filter(k=>!k.startsWith("view-")).map(key=>({key,time:Number(key.split("-")[1])*(key.startsWith("jump-")?10:1)}));
function nearestFrame(t:number){return filmedFrames.reduce((a,b)=>Math.abs(b.time-t)<Math.abs(a.time-t)?b:a).key;}
function flatKey(){if(pose.jumping)return nearestFrame(pose.frame);
  const angle=sideAngle();return "view-"+angles.indexOf(angles.reduce((a,b)=>Math.abs(b-angle)<Math.abs(a-angle)?b:a));}
function syncFlat(){
  if(reference){
    if(currentFlat!=="reference"){flat.src=media("../field-notes/rabbit.webp");currentFlat="reference";}
    flat.style.transform="";const w=frame.clientWidth,h=frame.clientHeight,scale=Math.min(w/510,h/481);
    const pt=(x:number,y:number)=>({x:w/2+(x-.5)*510*scale,y:h/2+(y-.5)*481*scale});
    stagePoints({ears:pt(.43,.17),legs:pt(.70,.71),tail:pt(.90,.78)});return;
  }
  if(webgl)return;
  const key=flatKey() as keyof typeof frames;
  if(currentFlat!==key){flat.src=media("frames/"+key+".webp");currentFlat=key;}
  const flipped=flippedPlate();flat.style.transform=flipped?"scaleX(-1)":"";
  const w=frame.clientWidth,h=frame.clientHeight,scale=Math.max(w/4,h/3);
  const pt=(k:Part)=>{const [x,y]=frames[key][k];return{x:w/2+((flipped?1-x:x)-.5)*4*scale,y:h/2+(y-.5)*3*scale};};
  stagePoints({ears:pt("ears"),legs:pt("legs"),tail:pt("tail")});
}
function showSurface(){const live=webgl&&!reference;document.body.dataset.renderer=live?"3d":"flat";
  document.body.dataset.reference=String(reference);canvas.hidden=!live;flat.hidden=live;
  scene?.present(live);if(!live)syncFlat();}
function available(up:boolean){webgl=up;showSurface();}
const scene=meadow(canvas,()=>pose,available,stagePoints);available(!!scene);new ResizeObserver(syncFlat).observe(frame);
const partButtons=new Map<Part,HTMLButtonElement>();
for(const part of Object.keys(partWords) as Part[]){
  const b=document.createElement("button");b.type="button";b.dataset.part=part;b.innerHTML=read(partWords[part]);b.onclick=()=>pick(part);
  parts.append(b);partButtons.set(part,b);
}
for(const [time,word,py] of stops){const b=document.createElement("button");b.type="button";b.dataset.frame=String(time);b.innerHTML=read([word,py]);
  if(time!==72){
    const img=new Image();img.src=media("frames/"+nearestFrame(time)+".webp");img.alt=word+"，第 "+time+" 帧";
    img.style.cssText="display:block;width:48px;height:36px;object-fit:cover;margin:auto";img.hidden=!reducedMotion.matches;
    if(img.hidden)img.style.display="none";b.prepend(img);
  }
  b.onclick=()=>inspect(time);byId("stops").append(b);}
function frameName(t:number){return t<27?stops[0]:t<50?stops[1]:t<86?stops[2]:[100,"落地","luò dì"] as const;}
function paintTime(){scrub.value=String(Math.round(pose.frame));const [,name,py]=frameName(pose.frame);
  byId("film-pose").innerHTML=read([name,py]);byId("film-position").textContent=Math.round(pose.frame)+" / 100";
  scrub.setAttribute("aria-valuetext",name+"，第 "+Math.round(pose.frame)+" 帧");
  for(const b of byId("stops").querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.frame)===Math.round(pose.frame)));
  syncFlat();}
function paint(){
  const [step,title,mode]=stages[phase];
  document.body.dataset.phase=phase;byId("task-title").innerHTML=read([title,titles[phase]]);byId("step-label").textContent="观察任务 · "+step;
  byId("camera-mode").textContent=reference?"插图观察":mode;
  const ref=btn("reference-toggle");ref.hidden=pose.jumping;ref.textContent=reference?"回到草地":"看对照图";ref.setAttribute("aria-pressed",String(reference));
  document.querySelectorAll(".trail span").forEach((el,i)=>el.classList.toggle("active",i===(phase==="search"?0:phase==="photo"?2:1)));
  byId("orbit").hidden=phase!=="search"||reference;byId("film").hidden=byId("timeline").hidden=!pose.jumping;
  byId("clue").hidden=phase==="photo"||phase==="review"&&checked;
  parts.hidden=!(phase==="guess"||phase==="search"&&helpOpen||phase==="review"&&observed&&!checked);
  for(const [id,b] of partButtons)b.setAttribute("aria-pressed",String((phase==="guess"?guess:tag)===id));
  help.hidden=phase!=="search";help.textContent=helpOpen?"收起部位按钮":"用按钮找部位";help.setAttribute("aria-expanded",String(helpOpen));
  marker.hidden=!tag||pose.jumping;marker.disabled=phase!=="search"&&phase!=="guess";
  if(tag){marker.innerHTML=hint?"？":read(partWords[tag]);marker.setAttribute("aria-label",hint?"观察线索":partWords[tag][0]);if(points)stagePoints(points);}
  action.disabled=phase==="guess"&&!guess||phase==="review"&&!checked;
  action.hidden=phase==="review"&&!checked;
  action.textContent=phase==="search"?(tailFound?"看它怎样跳 →":reference?"给我线索":"绕到侧面 ↷"):phase==="guess"?"看它跳一次 ▶":phase==="review"?"去拍观察卡 →":photoTaken?"打开观察册":"拍下这一帧";
  if(phase==="photo"&&!photoTaken)action.insertAdjacentHTML("afterbegin",'<svg aria-hidden="true"><use href="#i-camera"/></svg>');
  btn("playback").textContent=playing?"Ⅱ 暂停":reducedMotion.matches?"看下一帧":"▷ 再放一次";
  byId("album-count").textContent=String(cards.length);paintTime();
}
function stop(){cancelAnimationFrame(motionId);playing=false;}
function askWhenReady(){
  if(phase!=="review"||introPending||!reviewFrameReady||observed||notes.open||document.hidden)return;
  observed=true;tell(clips.checkFeet,"checkFeet");paint();
}
function inspect(t:number){stop();pose.frame=bound(Math.round(t),0,100);
  reviewFrameReady=true;askWhenReady();
  paint();}
function playback(from=0){
  if(reducedMotion.matches){inspect(from||38);return;}
  stop();pose.frame=from;reviewFrameReady=false;playing=true;tag=null;paint();let last=performance.now();
  const tick=(now:number)=>{if(!playing)return;pose.frame=Math.min(100,pose.frame+Math.min(now-last,100)/28);last=now;paintTime();
    if(pose.frame<100){motionId=requestAnimationFrame(tick);return;}
    stop();reviewFrameReady=true;askWhenReady();paint();};
  motionId=requestAnimationFrame(tick);
}
function pick(part:Part){if(notes.open)return;
  if(phase==="search"){
    if(part==="tail"&&!reference&&!tailFound&&sideAngle()>.38){hint=false;tag=null;tell("从这里看不清尾巴。点弯箭头，看看它身后。","turnHint");paint();return;}
    tag=part;hint=false;if(part==="tail")tailFound=true;tell(clips[part],part);
  }else if(phase==="guess"){guess=part;tag=part;hint=false;tell("你猜是"+partWords[part][0]+"。看它跳一次，再来判断。","slow",false);soundOff();}
  else if(phase==="review"&&observed&&!checked){stop();
    if(part==="legs"){checked=true;tell("看见了！后腿向后蹬，身体向前跳。","jump");}
    else{pose.frame=38;tell("再看看贴着地面的脚。是哪一处在发力？","tryJump");}
  }else return;
  if(phase==="search"||phase==="guess")scene?.study(part);
  paint();
}
function turn(delta:number){if(phase!=="search"||reference)return;pose.angle+=delta;
  if(tag&&!hint){tag=null;scene?.study(null);}
  if(!tailFound){if(sideAngle()<=.38)tell("现在能看见它身后了。找一找那团短短的绒毛。","tail",false);
    else tell(initialText,"seek",false);}
  paint();
}
function startRun(replay:boolean){
  stop();soundOff();scene?.study(null);if(replay)run++;
  introPending=introPaused=reviewFrameReady=false;
  phase="search";tag=null;guess=null;tailFound=observed=checked=hint=helpOpen=photoTaken=reference=false;showSurface();
  pose.frame=0;pose.jumping=false;pose.mirrored=run%2===1;pose.angle=1.17;
  tell(initialText,"seek",replay);paint();
}
btn("left").onclick=()=>turn(pose.mirrored?-.60:.60);btn("right").onclick=()=>turn(pose.mirrored?.60:-.60);
help.onclick=()=>{helpOpen=!helpOpen;paint();};
marker.onclick=()=>{if(tag)pick(tag);};
btn("reference-toggle").onclick=()=>{reference=!reference;showSurface();hint=false;
  if(phase==="search"&&!tailFound)tell(reference?"看看图里的白兔，尾巴藏在哪里？":initialText,"seek",false);
  paint();};
btn("clue").onclick=()=>{
  if(phase==="search"){if(!reference)pose.angle=-.03;tag="tail";hint=true;tell("看这个小绒球，轻轻点一下。",reference?"tail":"turnHint");}
  if(phase==="guess")tell("先猜一猜。耳朵、后腿、尾巴都可以选。","compare");
  if(phase==="review"){const repeat=observed;inspect(38);if(repeat)tell(clips.checkFeet,"checkFeet");}
  paint();};
scrub.oninput=()=>inspect(Number(scrub.value));btn("playback").onclick=()=>{
  if(reducedMotion.matches){inspect([17,38,100].find(n=>n>pose.frame)??17);return;}
  if(playing)inspect(pose.frame);else playback();
};
reducedMotion.addEventListener("change",()=>{
  for(const image of byId("stops").querySelectorAll("img")){image.hidden=!reducedMotion.matches;image.style.display=image.hidden?"none":"block";}
  if(reducedMotion.matches&&playing)inspect(Math.round(pose.frame));else paint();
});
function observeTap(x:number,y:number){
  if(phase!=="guess"&&phase!=="search")return;
  let picked=webgl&&scene&&!reference?scene.pick(x,y):null;
  if(!picked&&points){let distance=webgl&&!reference?26:Math.max(30,frame.clientWidth*.09);
    for(const [key,p] of Object.entries(points)){const d=Math.hypot(x-p.x,y-p.y);if(d<distance){distance=d;picked=key as Part;}}}
  if(picked)pick(picked);else if(phase==="search"&&!tailFound)tell("轻轻转个角度，找找身后的小绒球。","turnHint",false);
}
let drag:{id:number;x:number;y:number;angle:number;moved:boolean}|null=null;
for(const surface of [canvas,flat]){
  surface.addEventListener("pointerdown",e=>{const event=e as PointerEvent;if(!event.isPrimary||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,angle:pose.angle,moved:false};surface.setPointerCapture(event.pointerId);});
  surface.addEventListener("pointermove",e=>{const event=e as PointerEvent;if(!drag||drag.id!==event.pointerId)return;
    const dx=event.clientX-drag.x;drag.moved ||= Math.abs(dx)>5||Math.abs(event.clientY-drag.y)>6;
    if(drag.moved&&phase==="search"){const angle=drag.angle+dx*(pose.mirrored?-1:1)*.012;if(angle!==pose.angle)turn(angle-pose.angle);}});
  surface.addEventListener("pointerup",e=>{const event=e as PointerEvent;if(!drag||drag.id!==event.pointerId)return;
    if(!drag.moved){const r=surface.getBoundingClientRect();observeTap(event.clientX-r.left,event.clientY-r.top);}drag=null;});
  surface.addEventListener("lostpointercapture",()=>{drag=null;});surface.addEventListener("pointercancel",()=>{drag=null;});
}
canvas.onkeydown=e=>{if(phase==="search"&&["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();btn(e.key==="ArrowLeft"?"left":"right").click();}};
function album(){
  mergeStored();stop();soundOff();paint();const host=byId("cards");host.replaceChildren();
  if(!cards.length){const empty=document.createElement("p");empty.textContent="找到尾巴、看完起跳，就能把自己的第一张照片放在这里。";host.append(empty);}
  for(const card of cards){const figure=document.createElement("figure"),img=new Image(),cap=document.createElement("figcaption"),watch=document.createElement("button");
    const [,name,py]=frameName(card.frame);figure.className="photo";img.alt="白兔"+name+"的观察照片";
    img.src=card.image||media("frames/"+nearestFrame(card.frame)+".webp");if(!card.image&&card.mirrored)img.style.transform="scaleX(-1)";
    cap.innerHTML=read([name,py])+" · 我的兔子观察卡<small>后腿蹬地，兔子向前跳。</small>";
    watch.type="button";watch.className="text-btn";watch.textContent="回看这一帧";watch.onclick=()=>{
      introPending=introPaused=reviewFrameReady=false;
      notes.close();stop();phase="photo";checked=observed=true;photoTaken=reference=false;pose.jumping=true;pose.frame=card.frame;pose.angle=.08;pose.mirrored=card.mirrored;showSurface();
      tag=null;tell("这是你留下的一帧。可以拖动回放，再拍一次。","shutter",false);paint();};
    figure.append(img,cap,watch);host.append(figure);}
  byId("album-status").textContent=notice;btn("again").hidden=!photoTaken&&!cards.length;
  if(!notes.open)notes.showModal();
}
function photograph(){if(photoTaken){album();return;}stop();let image="";
  if(webgl&&scene)try{image=scene.capture();}catch{/* The matching local pose remains available. */}
  const saved:Card={id:Date.now()+"-"+Math.random().toString(36).slice(2,8),frame:Math.round(pose.frame),mirrored:pose.mirrored,image};
  mergeStored();cards.unshift(saved);notice="";
  try{localStorage.setItem(albumKey,JSON.stringify(cards));}catch{notice="照片已放进本次观察册。当前浏览器暂时无法保存到下次打开。";}
  photoTaken=true;if(official){void completeDaxiangLesson(official);const next=document.getElementById("next-lesson");if(next)next.hidden=false;}
  album();
}
action.onclick=()=>{
  if(phase==="search"){if(!tailFound){if(reference){btn("clue").click();return;}pose.angle=-.03;tag=null;hint=false;tell("现在转到侧面了。点一点兔子身后的小绒球。","turnHint");}
    else{phase="guess";scene?.study(null);reference=false;showSurface();pose.angle=.08;tag=null;hint=false;tell("你猜兔子跳起来时，主要靠哪里发力？","compare");}}
  else if(phase==="guess"&&guess){
    phase="review";pose.jumping=true;reference=false;showSurface();tag=null;
    introPending=true;introPaused=reviewFrameReady=false;tell(clips.slow,"slow");playback();
  }
  else if(phase==="review"&&checked){stop();phase="photo";pose.frame=38;tell("挑一帧你想留下的动作，按下快门。","shutter");}
  else if(phase==="photo")photograph();
  paint();};
btn("album-open").onclick=album;btn("album-close").onclick=()=>notes.close();
btn("again").onclick=()=>{notes.close();startRun(true);};
window.addEventListener("storage",e=>{if(e.key===albumKey){mergeStored();if(notes.open)album();else paint();}});
function resumeReview(){
  if(phase!=="review"||notes.open||document.hidden||observed)return;
  if(!playing&&!reviewFrameReady)playback(pose.frame);
  if(introPending&&!introPaused&&player.paused)speak("slow",true);
  askWhenReady();
}
notes.addEventListener("close",resumeReview);
document.addEventListener("visibilitychange",()=>{if(document.hidden){soundOff();stop();}else resumeReview();});
window.addEventListener("pageshow",resumeReview);
window.addEventListener("pagehide",()=>{soundOff();stop();});
startRun(false);

