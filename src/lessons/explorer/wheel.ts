import type {Trial} from "./records";
// Keep frame captures origin-clean when the offline lesson is opened directly from disk.
import frontSheet from "../../../assets/grade-1-first-term/explorer/wheel-motion-front.webp";
import tiltSheet from "../../../assets/grade-1-first-term/explorer/wheel-motion-tilt.webp";

import {reducedMotion} from "../../lab3d/stage";
export const windSeconds = 2;
// Integrate a rotor accelerating from rest. Both curves end at exactly the measured count.
export function windTurns(count:number,seconds:number,accelerate:boolean){
  const u=Math.max(0,Math.min(1,seconds/windSeconds));
  return count*(accelerate?u-(1-(1-u)**4)*.25:u)*(accelerate?4/3:1);
}
const columns=6, rows=4;
const frameCount=columns*rows;
interface Sheet {image:HTMLImageElement; pending:Map<HTMLCanvasElement,number>}
const sheets=new Map<string,Sheet>();
const currentSheet=new WeakMap<HTMLCanvasElement,Sheet>();

export function wheelCanvas() {
  const canvas=document.createElement("canvas");
  canvas.width=320;canvas.height=256;
  return canvas;
}

function paintFrame(canvas:HTMLCanvasElement,image:HTMLImageElement,frame:number) {
  const w=image.naturalWidth/columns,h=image.naturalHeight/rows;
  canvas.getContext("2d")?.drawImage(image,(frame%columns)*w,Math.floor(frame/columns)*h,w,h,0,0,canvas.width,canvas.height);
}

// Both sheets photograph the same model at 24 angles around its axle. Only the blades move.
export function drawWheel(canvas:HTMLCanvasElement,turns:number,facing:number) {
  const view=facing>.5?"tilt":"front";
  let sheet=sheets.get(view);
  if(!sheet){
    const image=new Image(),pending=new Map<HTMLCanvasElement,number>();
    const loaded={image,pending};
    sheets.set(view,loaded);sheet=loaded;
    image.onload=()=>{
      for(const [target,frame] of pending)if(currentSheet.get(target)===loaded)paintFrame(target,image,frame);
      pending.clear();
    };
    image.onerror=()=>pending.clear();
    image.src=view==="tilt"?tiltSheet:frontSheet;
  }
  currentSheet.set(canvas,sheet);
  const frame=((Math.round(turns*frameCount)%frameCount)+frameCount)%frameCount;
  if(sheet.image.complete && sheet.image.naturalWidth)paintFrame(canvas,sheet.image,frame);
  else sheet.pending.set(canvas,frame);
}

export async function wheelStamp(trial:Pick<Trial,"result"|"label">,facing:number) {
  const canvas=wheelCanvas();
  drawWheel(canvas,trial.result,facing);
  const sheet=currentSheet.get(canvas)!;
  if(!sheet.image.complete || !sheet.image.naturalWidth){
    await sheet.image.decode();
    drawWheel(canvas,trial.result,facing);
  }
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#f9f8ee";ctx.fillRect(0,0,canvas.width,31);
  ctx.fillStyle="#23564f";ctx.font="bold 18px sans-serif";ctx.fillText(trial.label,8,22);
  return canvas.toDataURL("image/webp",.86);
}

// Older records also came from a two-second constant-speed run. Their labels retain the direction.
export function replaySpec(trial:Trial) {
  return trial.wind ?? {seconds:windSeconds,facing:trial.label.includes("斜对风")?1:0};
}

export function mountWheelReplay(parent:HTMLElement,pair:Trial[],reading:(text:string)=>string) {
  const panel=document.createElement("section");panel.className="wheel-comparison";
  panel.setAttribute("aria-label","两次风车试验的同步回放");
  const frames=document.createElement("div");frames.className="wheel-frames";
  const cards=pair.map((trial,i)=>{
    const fig=document.createElement("figure"),canvas=wheelCanvas(),cap=document.createElement("figcaption");
    const count=document.createElement("b");
    cap.textContent=(i?"第二次 · ":"第一次 · ")+trial.label.split(" · ")[0];
    fig.append(cap,canvas,count);frames.append(fig);
    return {trial,canvas,count,...replaySpec(trial)};
  });
  const play=document.createElement("button");play.type="button";
  function playLabel(text:string){play.setAttribute("aria-label",text);play.innerHTML=reading(text);}
  playLabel("同时回放");
  const clock=document.createElement("span");clock.className="wheel-clock";
  const controls=document.createElement("div");controls.className="wheel-controls";controls.append(play,clock);
  panel.append(frames,controls);parent.append(panel);
  const duration=Math.max(...cards.map(c=>c.seconds));
  let raf=0;
  function show(seconds:number){
    for(const c of cards){
      const turns=windTurns(c.trial.result,seconds,c.trial.wind?.curve==="spin-up");
      drawWheel(c.canvas,turns,c.facing);
      c.count.textContent=Math.floor(turns+1e-7)+" 圈";
    }
    clock.textContent=seconds.toFixed(1)+" / "+duration.toFixed(1)+" 秒";
  }
  function stop(){cancelAnimationFrame(raf);raf=0;}
  function run(){
    stop();
    if(reducedMotion.matches){show(duration);playLabel("再看一次");return;}
    const start=performance.now();
    playLabel("从头回放");show(0);
    function animate(t:number){
      if(!panel.isConnected || document.hidden){stop();return;}
      const seconds=Math.min(duration,(t-start)/1000);show(seconds);
      if(seconds<duration)raf=requestAnimationFrame(animate);
      else{playLabel("再看一次");raf=0;}
    }
    raf=requestAnimationFrame(animate);
  }
  play.addEventListener("click",run);
  const preference=()=>{if(reducedMotion.matches){stop();show(duration);playLabel("再看一次");}};
  reducedMotion.addEventListener("change",preference);show(duration);
  return ()=>{stop();reducedMotion.removeEventListener("change",preference);};
}
