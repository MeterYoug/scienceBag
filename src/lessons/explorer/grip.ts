import type {Anchor,Hotspot,Pose,mountModel} from "./models";

interface Actions {
  phase:()=>string; locked:()=>boolean; paint:()=>void;
  place:(level:number)=>void; cast:(fish:number)=>void; push:()=>void; lift:()=>void;
  availableFish:(index:number)=>boolean; blow:()=>void;
}
const grips:Record<string,Anchor>={assemble:"weight",fish:"hook",push:"body",cup:"cupMagnet","wind-setup":"rotor"};
const destinations:Partial<Record<string,Anchor[]>>={assemble:["low","high"],fish:["leftFish","rightFish"]};

// Measured on the packaged frontal model photographs, before object-fit:contain.
const flatAnchors:Record<Anchor,[number,number,number,number]>={
  hook:[.338,.505,.025,.036],leftFish:[.338,.74,.125,.085],rightFish:[.66,.74,.125,.085],
  weight:[.5,.74,.07,.08],low:[.5,.74,.07,.08],high:[.5,.418,.07,.08],
  body:[.5,.53,.20,.30],cupMagnet:[.65,.665,.045,.055],rotor:[.5,.42,.21,.25]
};
export function bindGrips(bench:HTMLElement,photo:HTMLImageElement,scene:ReturnType<typeof mountModel>,pose:Pose,actions:Actions){
  const marker=document.createElement("i");marker.className="grab-hint";marker.setAttribute("aria-hidden","true");bench.append(marker);
  const ring=document.createElement("i");ring.className="snap-ring";ring.hidden=true;ring.setAttribute("aria-hidden","true");bench.append(ring);
  let drag:{id:number;phase:string;x:number;y:number;max:number;direct?:Anchor}|undefined;
  function point(id:Anchor):Hotspot{
    if(scene && bench.dataset.renderer==="3d")return scene.hotspot(id);
    const rect=bench.getBoundingClientRect(),w=photo.naturalWidth||589,h=photo.naturalHeight||461;
    const scale=Math.min(rect.width/w,rect.height/h);
    const [x,y,rx,ry]=flatAnchors[id==="weight"?(pose.level?"high":"low"):id];
    return {x:(rect.width-w*scale)/2+x*w*scale,y:(rect.height-h*scale)/2+y*h*scale,
      rx:Math.max(22,rx*w*scale),ry:Math.max(22,ry*h*scale)};
  }
  function position(el:HTMLElement,spot:Hotspot){
    el.style.left=spot.x+"px";el.style.top=spot.y+"px";
  }
  function refresh(){
    const id=grips[actions.phase()];
    marker.hidden=!id || actions.locked();
    if(!marker.hidden && !drag){
      marker.dataset.anchor=id;position(marker,point(id));
    }
  }
  function hit(id:Anchor,x:number,y:number){
    const s=point(id);
    return ((x-s.x)/s.rx)**2+((y-s.y)/s.ry)**2<=1;
  }
  function nearest(x:number,y:number){
    return destinations[actions.phase()]?.find((id,i)=>
      (actions.phase()!=="fish" || actions.availableFish(i)) && hit(id,x,y));
  }
  function release(){
    const id=drag?.id;drag=undefined;pose.held=undefined;ring.hidden=true;marker.classList.remove("held");
    if(id!==undefined && bench.hasPointerCapture(id))bench.releasePointerCapture(id);
    refresh();
  }
  function local(e:PointerEvent){
    const r=bench.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};
  }
  bench.addEventListener("pointerdown",e=>{
    const phase=actions.phase(),grip=grips[phase],p=local(e);
    if(!e.isPrimary||e.button!==0||actions.locked()||!grip||(e.target instanceof Element&&e.target.closest("button")))return;
    const direct=nearest(p.x,p.y);
    if(!hit(grip,p.x,p.y)&&!direct)return;
    drag={id:e.pointerId,phase,max:0,direct,...p};bench.setPointerCapture(e.pointerId);marker.classList.add("held");
  });
  bench.addEventListener("pointermove",e=>{
    if(drag?.id!==e.pointerId || actions.phase()!==drag.phase || actions.locked())return;
    const {x,y}=local(e),target=nearest(x,y);
    drag.max=Math.max(drag.max,Math.hypot(x-drag.x,y-drag.y));
    ring.hidden=!target;
    if(target)position(ring,point(target));
    marker.style.left=x+"px";marker.style.top=y+"px";
    if(drag.phase==="push")pose.lean=Math.min(.70,Math.abs(x-drag.x)/bench.clientWidth*2.2);
    if(scene && bench.dataset.renderer==="3d" && ["assemble","fish"].includes(drag.phase)){
      const to=target?point(target):{x,y};
      pose.held=scene.planePoint(to.x,to.y,drag.phase==="fish"?.12:.29);
    }
    actions.paint();
  });
  bench.addEventListener("pointerup",e=>{
    if(drag?.id!==e.pointerId)return;
    const start=drag,{x,y}=local(e),target=nearest(x,y);release();
    if(actions.phase()!==start.phase || actions.locked())return;
    const short=Math.max(start.max,Math.hypot(x-start.x,y-start.y))<7;
    if(start.phase==="wind-setup"&&short)actions.blow();
    else if(start.phase==="assemble" && (target==="low" || target==="high"))actions.place(target==="high"?1:0);
    else if(start.phase==="fish" && (target==="leftFish" || target==="rightFish")&&(!start.direct||short))actions.cast(target==="rightFish"?1:0);
    else if(start.phase==="push" && (short||Math.abs(x-start.x)>14))actions.push();
    else if(start.phase==="cup" && (short||start.y-y>15))actions.lift();
    else {pose.lean=0;actions.paint();}
    refresh();
  });
  function cancel(){if(!drag)return;release();pose.lean=0;actions.paint();}
  bench.addEventListener("pointercancel",cancel);bench.addEventListener("lostpointercapture",cancel);
  new ResizeObserver(()=>requestAnimationFrame(refresh)).observe(bench);
  photo.addEventListener("load",refresh);
  return {refresh,cancel};
}
