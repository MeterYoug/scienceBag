import {T,node,c,oval,ring,mechanism,evidence,visibleBounds,trialSeconds,clamp,segment,mix,type Library,type Trial,type Evidence,type DrawTrial} from "./kit";
import {animals} from "./animals";
import {plants} from "./plants";
import {apparatus} from "./apparatus";
import {earth} from "./earth";
import {life} from "./life";
import {materials} from "./materials";
import {technology} from "./technology";
import {reducedMotion} from "../stage";

const builders:Library={...animals,...plants,...apparatus,...earth,...life,...materials,...technology};
type Part={mount:T.Group;model:T.Group;draws:DrawTrial[];motions:((seconds:number)=>void)[];state:string;name:string;trial:Trial};
interface Assembly {library:Library;cache:Map<string,Part>;parts:Part[];recipe:string;fraction:number;markers:T.Group;layout:string}
const assemblies=new WeakMap<T.Group,Assembly>();

function makePart(name:string,state:string,builder:Library[string],scaleTo:number,external:boolean):Part{
  const mount=new T.Group(),model=node(mount),draws:DrawTrial[]=[],motions:((t:number)=>void)[]=[];
  model.userData.schoolInstrument=external?"":name;
  builder(model,state);
  if(external&&name==="pluck"&&!model.userData.schoolDraw)bindLegacyString(model,state);
  if(external&&name==="switchlab"&&model.userData.drive&&!model.userData.schoolDraw){
    mechanism(model,(f,q)=>{const drive=q.drive??(q.state==="closed"?segment(f,0,.52):1-segment(f,0,.52));model.userData.drive(drive);evidence(model,{drive,powered:drive===1});},true);
  }
  model.traverse(o=>{
    if(o.userData.schoolDraw)draws.push(o.userData.schoolDraw);
    if(o.userData.motion&&!o.userData.schoolClock)motions.push(o.userData.motion);
  });
  const trial={state};
  draws.forEach(draw=>draw(1,trial,trialSeconds(name+"."+state)));
  const bounds=visibleBounds(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  const scale=scaleTo/Math.max(.001,size.x,size.y,size.z);
  model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  return {mount,model,state,name,trial,draws,motions};
}

// Older series pages pass their own single-string builder and call drive / motion directly.
function bindLegacyString(model:T.Group,state:string){
  let string:T.Line|undefined;
  model.traverse(o=>{if(o instanceof T.Line&&o.userData.motion)string=o;});
  if(!string||!model.userData.drive)return;
  const line=string,rawDrive=model.userData.drive,rawMotion=line.userData.motion;
  const pos=line.geometry.getAttribute("position");rawMotion(0);
  const rest=Array.from({length:pos.count},(_,i)=>pos.getY(i)),hz=19/(2*Math.PI);
  const peak=new T.Line(line.geometry.clone(),new T.LineDashedMaterial({color:c.brass,dashSize:.045,gapSize:.026}));
  line.parent!.add(peak);peak.position.copy(line.position);peak.quaternion.copy(line.quaternion);
  const peakPos=peak.geometry.getAttribute("position");
  let drive=state==="strong"?1:0,start=performance.now();
  function draw(f:number){
    const t=f*1.8,decay=Math.exp(-2.45*t);rawMotion(t);
    for(let i=0;i<pos.count;i++){pos.setY(i,rest[i]+(f===1?0:decay*(pos.getY(i)-rest[i])));
      peakPos.setY(i,rest[i]+(.019+drive*.103)*Math.sin(Math.PI*i/(pos.count-1)));}
    peakPos.needsUpdate=true;peak.visible=f===1;if(peak.visible)peak.computeLineDistances();
    line.userData.hz=hz;line.userData.strength=.019+drive*.103;
    pos.needsUpdate=true;const middle=Math.floor(pos.count/2);
    evidence(model,{strings:1,strength:drive,frequency0:hz,displacement0:pos.getY(middle)-rest[middle],envelope0:(.019+drive*.103)*decay});
  }
  line.name="pluck-0";line.userData.pluck=draw;line.userData.schoolClock=true;
  line.userData.motion=()=>draw(reducedMotion.matches?1:clamp((performance.now()-start)/1800));
  model.userData.drive=(amount:number)=>{drive=clamp(amount);rawDrive(drive);start=performance.now();draw(reducedMotion.matches?1:0);};
  mechanism(model,(f,q)=>{drive=q.drive??(q.state==="strong"?1:0);rawDrive(drive);draw(f);},true);
}
export function specimenString(root:T.Group,index:number){
  if(!Number.isInteger(index)||index<0)return;
  const owner=root.getObjectByName("pluck-"+index);
  if(owner?.userData.pluck)return {owner,seconds:1.8,draw:owner.userData.pluck as (fraction:number)=>void};
}
// The root, instrument, normalization and local axes survive condition changes.
// Different specimens (or immutable shape variants) are mounted once per slot.
export function setSpecimenCondition(root:T.Group,recipe:string,options:Partial<Trial>={}){
  const a=assemblies.get(root);if(!a)throw Error("Unknown specimen");
  let layout=recipe;
  if(options.lesson==="dx-g4a-p10"&&recipe.startsWith("syringe."))layout=recipe+"+film."+(recipe.endsWith("push")?"dent":"flat");
  if(options.stage===1){
    if(options.lesson==="dx-g3b-p35")layout="flower+bee+flower";
    if(options.lesson==="dx-g5b-p48"&&recipe.startsWith("bird+"))layout=[...Array(Math.min(3,Math.max(1,(options.index??0)+1))).fill("bird"),recipe.split("+")[1]].join("+");
    if(options.lesson==="dx-g4a-p43")layout="bat+"+(recipe.endsWith("near")?"wall.near":"wall");
    if(options.lesson==="dx-g4a-p87"&&options.index!==undefined)layout=options.index<2?"ruler.long":"ruler.short";
    if(options.lesson==="dx-g4b-p24")layout="silhouette."+(recipe.endsWith("side")?"side":"bear");
    if(["dx-g5b-p12","dx-g6a-p12"].includes(options.lesson??""))layout="light.eye";
    if(options.lesson==="dx-g5b-p20")layout="motor.on";
    if(options.lesson==="dx-g5b-p26")layout="crank.on";
    if(options.lesson==="dx-g6a-p18")layout=recipe.startsWith("bulb")?"prism.white":recipe;
    if(options.lesson==="dx-g6a-p15"&&options.index===1)layout="refract.wet";
    if(options.lesson==="dx-g6a-p15"&&options.index===2)layout="mirror.low";
    if(options.lesson==="dx-g4b-p46"&&recipe==="washer")layout="boat.one";
    if(options.lesson==="dx-g3b-p64"&&recipe==="organ.nose")layout="lungs.nose";
    if(options.lesson==="dx-g3b-p47"&&recipe==="mouth")layout="organ.mouth";
    if(options.lesson==="dx-g4a-p19"&&recipe==="ice")layout="glass.frozen";
  }
  const parts=layout.split("+"),old=a.parts;
  for(const id of parts){const name=id.split(".")[0];if(!(a.library[name]??builders[name]))throw Error("Missing science specimen: "+id);}
  a.layout=layout;
  const earthMoon=parts.length===2&&parts.includes("earth")&&parts.includes("moon");
  a.parts=parts.map((id,i)=>{
    const [name,state=""]=id.split("."),builder=a.library[name]??builders[name];
    const family=name==="stars"?(["front","side"].includes(state)?"depth":/^(predictA|predictB|measured)$/.test(state)?state:"trace"):
      name==="tray"&&!["leak","stable","tilt","seal","drain"].includes(state)?"empty":
      name==="organ"&&["eye","heart","nose"].includes(state)?state:
      name==="strings"&&/^(soft|loud|strong|weak|reverse)$/.test(state)?"single":"";
    const slot=(options.lesson==="dx-g5b-p48"&&name==="leaf"?"leaf":i)+":"+name+":"+family+(earthMoon?":orbit":"");
    const key=slot+"."+state;
    let part=a.cache.get(slot)??a.cache.get(key);
    if(!part){part=makePart(name,state,builder,earthMoon&&name==="moon"?.459:1.68,!!a.library[name]);
      a.cache.set(part.model.userData.schoolMutable&&(!a.library[name]||name==="pluck"||name==="switchlab")?slot:key,part);}
    const prior=old[i];
    part.trial={from:prior?.name===name?prior.state:undefined,previousValue:prior?.trial.value,...options,state};
    part.state=state;root.add(part.mount);part.mount.scale.setScalar(1);part.mount.rotation.set(0,0,0);
    part.mount.position.set((i-(parts.length-1)/2)*(earthMoon?1.37:1.86),earthMoon&&name==="moon"?.61:0,0);
    if(parts[0]==="bat"&&parts[1]?.startsWith("wall"))part.mount.position.x=(i-.5)*(parts[1]==="wall.near"?1.8:3.15);
    return part;
  });
  for(const part of old)if(!a.parts.includes(part))part.mount.removeFromParent();
  a.recipe=recipe;
  seekSpecimen(root,0);
}
export function seekSpecimen(root:T.Group,fraction:number){
  const a=assemblies.get(root);if(!a||!Number.isFinite(fraction))return;
  const f=a.fraction=clamp(fraction);
  for(const part of a.parts){
    const seconds=trialSeconds(part.name+"."+part.state,part.trial);
    for(const draw of part.draws)draw(f,part.trial,seconds);
    for(const motion of part.motions)motion(f*seconds);
  }
  // Shared combinations use the same contact point throughout the trial.
  a.markers.visible=false;
  const [actor,item]=a.parts;
  if(!item)return;
  if(a.layout==="flower+bee+flower"){
    const [first,bee,last]=a.parts;first.mount.scale.setScalar(.70);last.mount.scale.setScalar(.70);bee.mount.scale.setScalar(.27);
    first.mount.position.set(-.77,0,0);last.mount.position.set(.77,0,0);
    const index=first.trial.index??0,travel=index===0?0:index===1?.32*f:index===2?.32+.68*f:1;
    bee.mount.position.set(mix(-.77,.77,travel),.38+.43*Math.sin(Math.PI*travel),0);
    a.markers.visible=true;
    for(let i=0;i<4;i++){const grain=a.markers.children[i];grain.visible=true;
      grain.position.set(bee.mount.position.x+.035*i-.05,.38+(index===3?.08*(1-f):.43*Math.sin(Math.PI*travel)),.095+.025*i);}
    a.markers.children[4].visible=false;return;
  }
  const t=segment(f,.12,.72);
  if(actor.trial.lesson==="dx-g5b-p48"&&actor.trial.stage===1&&actor.name==="bird"){
    const flock=a.parts.slice(0,-1),leaf=a.parts.at(-1)!;
    flock.forEach((part,i)=>{part.mount.scale.setScalar(.44);part.mount.position.set(-.75+.31*i,.03*Math.sin(Math.PI*t),i===1?-.36:.12);});
    leaf.mount.scale.setScalar(.65);leaf.mount.position.set(.69,0,0);evidence(actor.model,{birds:flock.length,damagedLeaves:actor.trial.value??0});return;
  }
  if(actor.name==="burr"&&(item.name==="loops"||item.name==="sheet")){
    const lift=segment(f,.56,1),hooked=item.name==="loops";actor.mount.scale.setScalar(.39);item.mount.scale.setScalar(.85);
    item.mount.position.set(.12,hooked?.28*lift:0,0);actor.mount.position.set(.04+(hooked?0:.60*lift),.82-.62*segment(f,0,.48)+.28*lift,.08);
    evidence(actor.model,{hooked:hooked&&f>=.48,contact:f>=.48&&(hooked||f<.60)});return;
  }
  if(actor.name==="magnet"&&item.name==="washer")item.mount.position.x=mix(.90,.16,t);
  if(actor.name==="bee"&&item.name==="flower"){
    actor.mount.scale.setScalar(.36);actor.mount.position.set(mix(-.90,.53,t),mix(.9,.42,t),.05);
  }
  if(actor.name==="bat"&&item.name==="wall"){
    a.markers.visible=true;a.markers.children.slice(0,4).forEach(o=>o.visible=false);
    const pulse=a.markers.children[4],reach=f<=.52?f/.52:1-(f-.52)/.48;
    pulse.visible=f>0;pulse.position.set(mix(actor.mount.position.x+.38,item.mount.position.x-.06,reach),.83,.10);
    pulse.scale.setScalar(.48+.55*reach);actor.mount.rotation.y=.36*segment(f,.96,1);
  }
  if(actor.name==="giraffe"&&item.name==="leaf"){item.mount.scale.setScalar(.38);item.mount.position.set(.02,1.32,.14);}
}
export function readSpecimen(root:T.Group):Evidence{
  const a=assemblies.get(root);if(!a)return {};
  const result:Evidence={recipe:a.recipe,fraction:a.fraction};
  for(const {model} of a.parts)model.traverseVisible(o=>Object.assign(result,o.userData.schoolEvidence));
  return result;
}
export function specimen(recipe:string,extra:Library={}){
  const root=new T.Group();
  const markers=node(root);markers.visible=false;
  for(let i=0;i<4;i++)oval(markers,[0,0,0],[.028,.028,.028],c.amber);
  ring(markers,[0,0,0],.18,.013,c.blue).rotation.y=Math.PI/2;
  assemblies.set(root,{library:extra,cache:new Map(),parts:[],recipe,fraction:1,markers,layout:recipe});
  setSpecimenCondition(root,recipe);seekSpecimen(root,1);return root;
}
