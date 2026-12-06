import * as T from "three";
import {annotatedText} from "../catalog-text";
import {reducedMotion,type LabStage} from "./stage";

export type Spot={object:T.Object3D; point:T.Vector3; name:string; reading:string};
export type Target=Spot&{key:string; accepts?:boolean;prepare?:()=>void};
export type Grip=Spot&{
  kind:"drop"|"turn"|"hold"|"swipe"|"slide";
  slider?:{ends:[Spot,Spot];value:()=>number;commit:(fraction:number)=>void};
  targets?:Target[];
  key?:string;
  pivot?:Spot;
  begin?:()=>void;
  preview?:(progress:number)=>void;
  lens?:boolean;
  onBoard?:boolean;
  moveObject?:boolean;
  keepOnDrop?:boolean;
  tapKey?:string;
  finish?:(progress:number,committed:boolean)=>void;
};
export type Round={hint:string; grips:Grip[]};

export function spot(object:T.Object3D,name:string,reading:string,x=0,y=0,z=0):Spot{
  return {object,name,reading,point:new T.Vector3(x,y,z)};
}
export function target(key:string,at:Spot,accepts=true):Target{return {...at,key,accepts};}
export function carry(at:Spot,targets:Target[],lens=false):Grip{return {...at,kind:"drop",targets,lens};}

// Each independently moving instrument owns a track. A new command on another instrument preserves it.
export function motionTracks(){
  type Draw=(fraction:number)=>void;
  const running=new Map<object,{elapsed:number;duration:number;draw:Draw}>();
  function run(owner:object,duration:number,draw:Draw){
    running.delete(owner);
    if(reducedMotion.matches||duration<=0){draw(1);return;}
    running.set(owner,{elapsed:0,duration,draw});draw(0);
  }
  function tick(dt:number,instant:boolean){
    let completed=false;
    for(const [owner,track] of running){
      track.elapsed+=dt;
      const f=instant?1:Math.min(1,track.elapsed/track.duration);
      track.draw(f);
      if(f===1){running.delete(owner);completed=true;}
    }
    return completed;
  }
  return {run,tick,settled:()=>running.size===0,clear:()=>running.clear()};
}
export const phase=(t:number,from=0,to=1)=>T.MathUtils.smoothstep(t,from,to);

export function springPlay(stage:LabStage,canvas:HTMLCanvasElement,frame:HTMLElement,choose:(key:string)=>void,settled=()=>true){
  const surface=canvas.parentElement!;
  const overlay=document.createElement("div");overlay.className="tool-overlay";
  const orbitGuide=document.createElement("span");orbitGuide.className="crank-guide";orbitGuide.setAttribute("aria-hidden","true");orbitGuide.hidden=true;surface.append(orbitGuide);
  const footer=document.createElement("figcaption");footer.className="tool-guide";footer.hidden=true;
  const hint=document.createElement("span"),status=document.createElement("output");
  status.setAttribute("aria-live","polite");
  const progress=document.createElement("progress");progress.max=1;progress.hidden=true;progress.setAttribute("aria-label","操作进度");
  footer.append(hint,progress,status);surface.append(overlay);frame.append(footer);
  const lens=document.createElement("canvas");lens.width=lens.height=192;lens.className="inspection-lens";lens.hidden=true;surface.append(lens);
  let round:Round|null=null;
  type Marker={at:Spot;el:HTMLButtonElement;target?:Target};
  let grips:Marker[]=[],targets:Marker[]=[];
  type Active={grip:Grip;id:number;x:number;y:number;startX:number;startY:number;startTime:number;original:T.Vector3;
    offset:T.Vector3;plane:T.Plane;wasVisible:boolean;traveled:boolean;initial:number;angle:number;rotation:number;progress:number};
  let active:Active|null=null;
  const replay=document.createElement("button");replay.type="button";replay.className="tool-replay";replay.hidden=true;
  replay.innerHTML=annotatedText("看回放","kàn huí fàng");footer.append(replay);
  const viewer=document.createElement("dialog");viewer.className="experiment-replay";viewer.setAttribute("aria-label","我的操作回放");
  const picture=new Image(),caption=document.createElement("p"),film=document.createElement("div");
  const done=document.createElement("button");done.type="button";done.innerHTML=annotatedText("回到实验","huí dào shí yàn");done.onclick=()=>viewer.close();
  viewer.append(picture,film,caption,done);document.body.append(viewer);
  let before="",during="",take:{start:string;middle:string;inspected:boolean;at:number}|null=null;
  let frames:string[]=[],note="",inspected=false,sceneStep=-1;
  function saveBefore(){
    before=stage.capture(360);during="";
  }
  function showShot(index:number){
    picture.src=frames[index];picture.alt=["动手前",inspected?"镜中":"操作中","松手后"][index===frames.length-1?2:index];
    [...film.children].forEach((el,i)=>el.setAttribute("aria-pressed",String(i===index)));
  }
  replay.onclick=()=>{
    if(!frames.length)return;
    film.replaceChildren();
    const labels=frames.length===3?[["动手前","dòng shǒu qián"],(inspected?["镜中","jìng zhōng"]:["操作中","cāo zuò zhōng"]),["松手后","sōng shǒu hòu"]]:[["动手前","dòng shǒu qián"],["松手后","sōng shǒu hòu"]];
    labels.forEach(([text,py],i)=>{const b=document.createElement("button");b.type="button";b.innerHTML=annotatedText(text,py);b.onclick=()=>showShot(i);film.append(b);});
    caption.textContent=note;showShot(frames.length-1);viewer.showModal();
  };
  let issuing=false;
  function queueEvidence(detail=false){
    if(before){take={start:before,middle:during,inspected:detail,at:performance.now()};replay.hidden=true;}
    before=during="";
  }
  function perform(key:string,detail=false){
    issuing=true;
    try{choose(key);queueEvidence(detail);}finally{issuing=false;}
  }
  // Lesson buttons, model picks and keyboard commands use the same synchronous course update.
  function beforeChoice(){if(!issuing)saveBefore();}
  function afterChoice(){if(!issuing)queueEvidence();}
  const ray=new T.Raycaster(),ndc=new T.Vector2(),world=new T.Vector3(),hit=new T.Vector3();
  const anchor=(at:Spot)=>at.object.localToWorld(at.point.clone());
  const screen=(at:Spot)=>stage.projectToScreen(anchor(at));
  const local=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
  function aim(x:number,y:number){
    ndc.set(2*x/canvas.clientWidth-1,1-2*y/canvas.clientHeight);ray.setFromCamera(ndc,stage.camera);
  }
  function record(message:string){status.textContent=message;}
  function clearTargets(){for(const m of targets)m.el.remove();targets=[];for(const m of grips)m.el.setAttribute("aria-pressed","false");}
  function marker(at:Spot,isTarget:boolean){
    const el=document.createElement("button");el.type="button";el.className=isTarget?"tool-target":"tool-grip";
    el.innerHTML=annotatedText(at.name,at.reading);el.setAttribute("aria-label",at.name);el.dataset[isTarget?"dropSpot":"grip"]=at.name;
    overlay.append(el);return el;
  }
  function commitTarget(t:Target,g:Grip){
    if(t.accepts===false){record("位置还没对上，再试一次。");return;}
    if(g.lens){
      const point=screen(t),visible=g.object.visible;g.object.visible=false;
      try{during=stage.capture(320,{...point,size:Math.min(canvas.clientWidth,canvas.clientHeight)*.38});}
      finally{g.object.visible=visible;}
    }
    t.prepare?.();clearTargets();perform(t.key,!!g.lens);
  }
  function select(g:Grip){
    clearTargets();
    grips.find(m=>m.at===g)?.el.setAttribute("aria-pressed","true");
    targets=(g.targets??[]).map(t=>{
      const el=marker(t,true);el.dataset.dropKey=t.key;el.onclick=()=>commitTarget(t,g);return {at:t,target:t,el};
    });
    position();
  }
  function cancel(committed=false,keepPosition=false){
    if(active){
      const a=active;active=null;if(!keepPosition)a.grip.object.position.copy(a.original);a.grip.object.visible=a.wasVisible;if(a.grip.finish)a.grip.finish(a.progress,committed);else if(!a.grip.slider||!committed)a.grip.preview?.(a.initial);a.grip.object.updateWorldMatrix(true,true);
      if(surface.hasPointerCapture(a.id))surface.releasePointerCapture(a.id);
    }
    clearTargets();lens.hidden=progress.hidden=true;surface.classList.remove("using-tool");position();
  }
  function set(next:Round|null|undefined,step:number,reset=false){
    // A later choice must never put its result on the previous experiment’s frames.
    take=null;
    if(step!==sceneStep||reset){replay.hidden=true;frames=[];note="";before=during="";if(viewer.open)viewer.close();}
    sceneStep=step;
    cancel();overlay.replaceChildren();grips=[];round=next?.grips.length?next:null;
    frame.classList.toggle("play-round",!!round);footer.hidden=!round&&!frames.length;
    hint.textContent=round?.hint??"";record("");
    grips=(round?.grips??[]).map(g=>{
      const el=marker(g,false);el.setAttribute("aria-pressed","false");
      // Assistive technology and keyboard activation share the same lesson actions.
      el.onclick=e=>{if(e.detail!==0)return;saveBefore();if(g.kind==="drop"){select(g);targets[0]?.el.focus({preventScroll:true});}else if(g.key)perform(g.key);};
      return {at:g,el};
    });
    position();
  }
  function position(){
    const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
    const wheel=round?.grips.find(g=>g.kind==="turn"&&g.pivot);orbitGuide.hidden=!wheel;
    if(wheel?.pivot){
      const c=screen(wheel.pivot);
      const dx=screen(wheel).x-c.x,dy=screen(wheel).y-c.y;
      const radius=Math.max(20,Math.hypot(dx,dy));
      orbitGuide.style.cssText="left:"+c.x+"px;top:"+c.y+"px;width:"+2*radius+"px;height:"+2*radius+"px";
    }
    const placed:{x:number;y:number;w:number;h:number}[]=[];
    for(const m of [...targets,...grips]){
      const p=screen(m.at),w=m.el.offsetWidth,h=m.el.offsetHeight;
      const x=T.MathUtils.clamp(p.x,w/2+2,width-w/2-2);
      const offset=m.target?(round?.grips[0]?.onBoard?h*.66:0):h*.63;
      const base=T.MathUtils.clamp(p.y-offset,h/2+2,height-h/2-2);
      const ys=[0,1,-1,2,-2].map(i=>T.MathUtils.clamp(base+i*(h+3),h/2+2,height-h/2-2));
      const y=ys.find(y=>placed.every(b=>Math.abs(x-b.x)>(w+b.w)/2||Math.abs(y-b.y)>(h+b.h)/2))??base;
      m.el.style.transform="translate("+Math.round(x-w/2)+"px,"+Math.round(y-h/2)+"px)";
      placed.push({x,y,w,h});
    }
  }
  function targetAt(x:number,y:number){
    const bounds=canvas.getBoundingClientRect();
    let best:Target|undefined,dist=Infinity;
    for(const m of targets){
      const p=screen(m.at),r=m.el.getBoundingClientRect();
      const inside=x+bounds.left>=r.left&&x+bounds.left<=r.right&&y+bounds.top>=r.top&&y+bounds.top<=r.bottom;
      const d=Math.hypot(x-p.x,y-p.y);
      if(inside)return m.target;
      if(d<Math.min(38,dist)){best=m.target;dist=d;}
    }
    return best;
  }
  function start(e:PointerEvent){
    if(!round||active||!e.isPrimary||e.button!==0||!(e.target instanceof Element))return;
    if(e.target.closest(".tool-target"))return;
    const {x,y}=local(e),button=e.target.closest(".tool-grip");
    let g=round.grips.find(item=>grips.find(m=>m.at===item)?.el===button);
    if(!g&&e.target===canvas){
      aim(x,y);const hits=ray.intersectObjects(round.grips.map(item=>item.object),true);
      for(const h of hits){
        let obj:T.Object3D|null=h.object;
        while(obj&&obj.visible&&!g){g=round.grips.find(item=>item.object===obj);obj=obj.parent;}
        if(g)break;
      }
    }
    if(!g)return;
    e.preventDefault();e.stopPropagation();record("");saveBefore();g.begin?.();select(g);
    const at=anchor(g),normal=g.onBoard?new T.Vector3(0,1,0):stage.camera.getWorldDirection(world);
    const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,at);
    // A flat paper token must stay above its board, including when moving toward the camera.
    if(g.onBoard)plane.constant-=.07;
    aim(x,y);ray.ray.intersectPlane(plane,hit);
    const pivot=screen(g.pivot??g);
    active={grip:g,id:e.pointerId,x,y,startX:x,startY:y,startTime:performance.now(),original:g.object.position.clone(),
      offset:g.onBoard?new T.Vector3():g.object.getWorldPosition(world).clone().sub(hit),plane,wasVisible:g.object.visible,traveled:false,initial:g.slider?.value()??0,angle:Math.atan2(y-pivot.y,x-pivot.x),rotation:0,progress:0};
    surface.setPointerCapture(e.pointerId);surface.classList.add("using-tool");
    progress.hidden=g.kind==="drop";progress.value=0;
  }
  function move(e:PointerEvent){
    const a=active;if(!a||a.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();
    const p=local(e);a.x=p.x;a.y=p.y;
    const dx=p.x-a.startX,dy=p.y-a.startY;
    if(Math.hypot(dx,dy)>6)a.traveled=true;
    if(a.grip.kind==="drop"&&a.traveled){
      // The optical view replaces the physical glass so its rim cannot magnify itself.
      if(a.grip.lens)a.grip.object.visible=false;
      const over=targetAt(p.x,p.y);
      const destination=a.grip.onBoard&&over?screen(over):p;
      aim(destination.x,destination.y);
      if(a.grip.moveObject!==false&&ray.ray.intersectPlane(a.plane,hit)&&a.grip.object.parent){
        a.grip.object.position.copy(a.grip.object.parent.worldToLocal(hit.add(a.offset)));a.grip.object.updateWorldMatrix(false,true);
      }
      targets.forEach(m=>m.el.classList.toggle("aimed",m.target===over));
    }
    if(a.grip.slider&&a.traveled){
      const [lo,hi]=a.grip.slider.ends.map(screen);
      a.progress=T.MathUtils.clamp(a.initial+dx/(hi.x-lo.x||1),0,1);
      progress.value=a.progress;a.grip.preview?.(a.progress);
    }
    if(a.grip.kind==="turn"){
      const center=screen(a.grip.pivot??a.grip);
      if(Math.hypot(p.x-center.x,p.y-center.y)>10){
        const angle=Math.atan2(p.y-center.y,p.x-center.x),delta=angle-a.angle;
        a.rotation+=Math.atan2(Math.sin(delta),Math.cos(delta));a.angle=angle;
        a.progress=T.MathUtils.clamp(a.rotation/(Math.PI*1.90),0,1);
      }
    }else if(a.grip.kind==="swipe")a.progress=Math.min(1,Math.abs(dx)/Math.min(90,canvas.clientWidth*.24));
    if(a.grip.kind==="swipe"||a.grip.kind==="turn"){progress.value=a.progress;a.grip.preview?.(a.progress);}
  }
  function end(e:PointerEvent){
    const a=active;if(!a||a.id!==e.pointerId)return;e.stopPropagation();e.preventDefault();
    const point=local(e),t=a.grip.kind==="drop"&&a.traveled?targetAt(point.x,point.y):undefined;
    const tap=!a.traveled&&Math.hypot(point.x-a.startX,point.y-a.startY)<=7;
    const hold=a.grip.kind==="hold"&&!a.traveled&&(performance.now()-a.startTime)>=580;
    const passed=tap||hold||!!a.grip.slider&&a.traveled||(a.grip.kind==="turn"?a.progress>=.75:a.grip.kind==="swipe"&&a.progress>=.99);
    if(e.type==="pointerup"&&!during&&(a.traveled||hold))during=stage.capture(360);
    cancel(e.type==="pointerup"&&passed,e.type==="pointerup"&&!!t&&t.accepts!==false&&a.grip.keepOnDrop);
    if(e.type!=="pointerup"){before=during="";return;}
    if(a.grip.kind==="drop"){
      if(t)commitTarget(t,a.grip);
      else if(!a.traveled&&a.grip.tapKey)perform(a.grip.tapKey);
      else if(!a.traveled){select(a.grip);record("再点一下要放的位置。");}
      else record("对准标记后松手，再试一次。");
    }else if(a.grip.slider&&a.traveled){a.grip.slider.commit(a.progress);queueEvidence();}
    else if(passed&&a.grip.key)perform(a.grip.key);
    else record(a.grip.kind==="turn"?"点一下水轮，或沿轮边往下摇一整圈。":a.grip.kind==="hold"?"再按久一点，等进度条走满。":"再横着移动远一点。");
  }
  surface.addEventListener("pointerdown",start,true);surface.addEventListener("pointermove",move,true);
  for(const type of ["pointerup","pointercancel","lostpointercapture"] as const)surface.addEventListener(type,end,true);
  surface.addEventListener("keydown",e=>{if(e.key==="Escape"){cancel();record("");}});
  surface.addEventListener("keydown",e=>{if(e.repeat&&(e.key==="Enter"||e.key===" "))e.preventDefault();});
  window.addEventListener("blur",()=>cancel());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)cancel();});
  function afterRender(){
    if(take&&!settled()&&!take.middle&&performance.now()-take.at>=260)take.middle=stage.capture(360);
    if(take&&settled()){
      frames=[take.start,...(take.middle?[take.middle]:[]),stage.capture(360)];inspected=take.inspected;take=null;
      note=document.getElementById("feedback")?.textContent?.trim()||canvas.getAttribute("aria-label")||"";
      replay.hidden=footer.hidden=false;
    }
    if(!round)return;
    if(active?.grip.kind==="hold"){
      active.progress=Math.min(1,(performance.now()-active.startTime)/580);progress.value=active.progress;active.grip.preview?.(active.progress);
    }
    if(active&&!during&&((active.traveled&&performance.now()-active.startTime>150)||active.progress>.46))during=stage.capture(360);
    position();
    if(!active?.grip.lens||!active.traveled){lens.hidden=true;return;}
    const ctx=lens.getContext("2d");if(!ctx)return;
    const ratio=canvas.width/canvas.clientWidth,side=54*ratio;
    const over=targetAt(active.x,active.y),subject=over?screen(over):active;
    const x=T.MathUtils.clamp(subject.x,27,canvas.clientWidth-27),y=T.MathUtils.clamp(subject.y,27,canvas.clientHeight-27);
    ctx.drawImage(canvas,x*ratio-side/2,y*ratio-side/2,side,side,0,0,192,192);
    lens.hidden=false;lens.style.left=T.MathUtils.clamp(active.x-48,2,canvas.clientWidth-98)+"px";
    lens.style.top=(active.y>116?active.y-110:Math.min(canvas.clientHeight-98,active.y+22))+"px";
  }
  return {set,cancel,beforeChoice,afterChoice,afterRender,active:()=>active!==null};
}
