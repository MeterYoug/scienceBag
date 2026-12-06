import {Box3,Group,Raycaster,Vector2,Vector3,type Object3D} from "three";
import {createStage,matHeight} from "../../lab3d/stage";
import {readSpecimen,seekSpecimen,setSpecimenCondition,specimen,specimenString} from "../../lab3d/school/specimens";
import {renjiao} from "../../lab3d/school/renjiao";
import {clamp,trialSeconds,visibleBounds,type Library,type Trial} from "../../lab3d/school/kit";

type Grip="switch"|"heat"|"string"|"cargo"|"sample";
export interface ModelInput {
  grip:()=>Grip;
  value:()=>number;
  tap:(slot?:number)=>void;
  move:(value:number,direction:number,released:boolean)=>void;
  cancel:()=>void;
}

function apparatusRecipe(recipe:string,lesson?:string){
  if(lesson==="g1b-03")return recipe==="flag"?"compassroute.start":"compassroute.east";
  if(lesson==="g1b-04")return recipe.replace("leaf.","leaves.");
  if(lesson==="g2b-09")return recipe==="rabbit"?"animalSense.ear":"animalSense.whiskers";
  if(lesson==="g3b-09")return recipe==="sand"?"soilGrains.sand":"soilGrains.clay";
  if(lesson==="g3b-10")return recipe.replace("terrain.","soilSlope.");
  if(lesson==="g5a-16")return recipe.replace("light.","viewlight.");
  if(lesson==="g5a-01")return recipe==="micropond"?"focuswater.large":"focuswater.sample";
  if(recipe==="terrain.passage"||recipe==="terrain.road")return recipe.replace("terrain.","passage.");
  if(lesson==="g6a-11"&&recipe==="leaf.dew")return "crystalLeaf.dew";
  if(/^boat\.(empty|one|loaded)$/.test(recipe))return "boat.wide";
  if(recipe.startsWith("thermotube."))return "thermotube.cold";
  if(lesson==="g4a-11")return recipe==="ice"?"freezing.ice":"freezing.water";
  if(lesson==="g3b-02")return recipe==="salt"?"saline.crystals":"saline.clear";
  if(lesson==="g4a-09")return recipe.endsWith("dew")?"coldcup.dew":"coldcup.dry";
  if(lesson==="g4a-02"&&recipe==="burr")return "burr+loops";
  if(lesson==="g6a-08")return recipe==="turbine"?"hydro.input":"hydro.output";
  if(lesson==="g6a-03")return recipe.startsWith("grass")?"foodchain.first":"foodchain.next";
  return recipe;
}
export function mountSeriesModel(canvas:HTMLCanvasElement,available:(ok:boolean)=>void,library:Library=renjiao){
  const stage=createStage(canvas,null,available);if(!stage)return null;
  const turntable=new Group();turntable.position.y=matHeight+.014;stage.scene.add(turntable);
  const ray=new Raycaster();ray.params.Line={threshold:.048};
  let subject:Group|undefined,bearing=-.19,pitch=.29,key="",recipe="",seconds=1.25,opts:Partial<Trial>={};
  let input:ModelInput|undefined,voice:ReturnType<typeof specimenString>,positionInTrial=0;
  const bounds=new Box3();
  const marker=document.createElement("i");marker.className="grab-hint";marker.hidden=true;marker.setAttribute("aria-hidden","true");
  canvas.after(marker);
  function handle(){
    const grip=input?.grip();
    const name=grip==="switch"?(opts.lesson==="g3a-10"?"loose-connector":"switch-handle"):
      grip==="string"?"pluck-0":grip==="heat"?"bath-probe":grip==="cargo"&&(opts.count??0)>0?"boat-cargo":"";
    return name?subject?.getObjectByName(name):undefined;
  }
  function hint(){
    const part=handle();marker.hidden=!part||canvas.hidden;
    if(!part||marker.hidden)return;
    const point=stage!.projectToScreen(visibleBounds(part).getCenter(new Vector3()));
    marker.style.left=point.x+"px";marker.style.top=point.y+"px";marker.dataset.anchor=part.name;
  }
  new ResizeObserver(hint).observe(canvas);
  function turn(delta:number){bearing+=delta;turntable.rotation.y=bearing;turntable.updateWorldMatrix(true,true);hint();}
  function seek(f:number){
    if(!subject)return;
    positionInTrial=f;
    if(voice)voice.draw(f);else seekSpecimen(subject,f);
    hint();
  }
  function set(recipeId:string,options:Partial<Trial>,angle?:number,frame=false){
    const next=apparatusRecipe(recipeId,options.lesson);
    const newStudy=opts.lesson!==options.lesson;
    const fit=frame||newStudy||key.split(".")[0]!==next.split(".")[0];
    if(!subject){subject=specimen(next,library);turntable.add(subject);}
    key=next;recipe=recipeId;opts=options;
    setSpecimenCondition(subject,next,options);voice=recipe.startsWith("pluck.")?specimenString(subject,0):undefined;
    seconds=voice?.seconds??trialSeconds(next,options);
    if(angle!==undefined){bearing=angle;turn(0);}
    if(fit||bounds.isEmpty()){
      pitch=/^(micropond|leaf|frostleaf|compass|pod|coaster|terrain|paper|pond|phase|magnet|ant|crater)/.test(recipe)?.53:.28;
      if(/^(cells|soil|driver|glass|pinholes|prism|bridge|beans|coil|airscale|tweezers|switchlab|foodchain)/.test(next))pitch=.64;
      if(next.startsWith("boat"))pitch=.49;
      bounds.makeEmpty();
      for(const f of [0,.45,1]){seek(f);bounds.union(visibleBounds(subject));}
      stage!.frameSubject(bounds,pitch);
    }
    seek(0);
  }
  function hits(x:number,y:number){
    if(!subject)return false;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),stage!.camera);
    const parts:Object3D[]=[];subject.updateWorldMatrix(true,true);subject.traverseVisible(o=>{if("geometry" in o)parts.push(o);});
    const intersections=ray.intersectObjects(parts,false),part=handle();
    if(!part||input?.grip()==="cargo")return intersections.length>0;
    const markerBounds=marker.getBoundingClientRect();
    if(Math.hypot(x-markerBounds.left-markerBounds.width/2,y-markerBounds.top-markerBounds.height/2)<=22)return true;
    return intersections.some(hit=>{let o:Object3D|null=hit.object;while(o){if(o===part)return true;o=o.parent;}return false;});
  }
  function slotAt(x:number,y:number){
    const hull=subject?.getObjectByName("boat-cargo")?.parent;if(!hull)return 0;
    const rect=canvas.getBoundingClientRect(),a=stage!.projectToScreen(hull.localToWorld(new Vector3(-.60,.22,0)));
    const b=stage!.projectToScreen(hull.localToWorld(new Vector3(.60,.22,0))),dx=b.x-a.x,dy=b.y-a.y;
    return 4*clamp(((x-rect.left-a.x)*dx+(y-rect.top-a.y)*dy)/Math.max(1,dx*dx+dy*dy))-2;
  }
  let press:{id:number;x:number;y:number;last:number;max:number;grip?:Grip;base:number}|undefined;
  canvas.addEventListener("pointerdown",e=>{
    if(press||!e.isPrimary||e.button!==0)return;
    press={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,max:0,base:input?.value()??0,
      grip:hits(e.clientX,e.clientY)?input?.grip():undefined};
    canvas.setPointerCapture(e.pointerId);
  });
  function position(e:PointerEvent,released:boolean){
    const p=press;if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.max=Math.max(p.max,Math.hypot(dx,dy));
    if(p.max<7)return;
    if(!p.grip||p.grip==="sample"){turn((e.clientX-p.last)*.012);p.last=e.clientX;return;}
    const delta=Math.abs(dx)>Math.abs(dy)?dx:-dy,travel=Math.max(44,Math.min(canvas.clientHeight,canvas.clientWidth)*.28);
    const value=p.grip==="cargo"?slotAt(e.clientX,e.clientY):p.grip==="string"?clamp(Math.abs(delta)/travel):clamp(p.base+delta/travel);
    input?.move(value,delta<0?-1:1,released);
  }
  canvas.addEventListener("pointermove",e=>{if(press?.id===e.pointerId)position(e,false);});
  canvas.addEventListener("pointerup",e=>{
    if(press?.id!==e.pointerId)return;
    const p=press;position(e,true);press=undefined;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(p.max<7&&p.grip&&hits(e.clientX,e.clientY))input?.tap(p.grip==="cargo"?Math.round(slotAt(e.clientX,e.clientY)):undefined);
  });
  function cancel(e:PointerEvent){
    if(press?.id!==e.pointerId)return;
    const p=press;press=undefined;if(p.max>=7&&p.grip&&p.grip!=="sample")input?.cancel();
  }
  canvas.addEventListener("pointercancel",cancel);canvas.addEventListener("lostpointercapture",cancel);
  stage.start(()=>{});
  return {
    set,seek,turn,get bearing(){return bearing;},get seconds(){return seconds;},
    read:()=>subject?{...readSpecimen(subject),recipe,fraction:positionInTrial}: {},
    bind(handler:ModelInput){input=handler;hint();},hint,
    // The packaged illustration generator also uses this entry point and captures by seconds.
    show(id:string,angle=id.startsWith("vane.")?.63:-.19){
      const count=id==="boat.loaded"?3:id==="boat.one"?1:0;
      set(id,{count,previousCount:0},angle,true);seek(1);
    },
    loadCargo(count:number,offset:number){set(recipe,{...opts,count,offset:offset*2,previousCount:count,previousValue:offset*2});seek(1);},
    capture(time?:number,width=time===undefined?600:400){
      if(time!==undefined)seek(clamp(time/seconds));
      return stage.capture(width);
    }
  };
}
