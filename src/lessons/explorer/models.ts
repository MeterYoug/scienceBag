import * as T from "three";
import {box,cyl,glassWall,liquid,mat,oval,ring,rod,tube} from "../../lab3d/school/kit";
import {mesh,node,surface,type Point} from "../../lab3d/spring-materials";
import {createStage,matHeight} from "../../lab3d/stage";

export type Model = "fish" | "tumbler" | "wheel";
export type Anchor = "hook"|"leftFish"|"rightFish"|"weight"|"low"|"high"|"body"|"cupMagnet"|"rotor";
export interface Hotspot {x:number; y:number; rx:number; ry:number}
export interface Pose {
  level:number; closed:boolean; lean:number; angle:number; facing:number; wheel:number; wind:number;
  cover?:number[];target:number; dip:number; lift:number; inspect:boolean; opened:number; cup:boolean;
  held?:{x:number;y:number};
}
export const initialPose = ():Pose=>({level:0,closed:false,lean:0,angle:0,facing:0,wheel:0,wind:0,target:0,dip:0,lift:0,inspect:false,opened:0,cup:false});
const ink="#234c4e", ivory="#f8ecd3", orange="#bd633b", brass="#bd944d";
function makeTumbler(p:T.Group) {
  const pivot=node(p,0,matHeight+.89,0);
  const curve:[number,number][] = Array.from({length:23},(_,i)=>{
    const angle=-Math.PI/2+i*Math.PI/44;
    return [Math.max(.004,.89*Math.cos(angle)),.89*Math.sin(angle)];
  });
  curve.push([.883,.15],[.83,.37],[.72,.59],[.65,.77],[.63,.91],[.57,1.08],[.44,1.21],[.25,1.30],[.006,1.34]);
  function shell(start:number,colour:string) {
    const material=mat(colour).clone();material.side=T.DoubleSide;
    return mesh(pivot,new T.LatheGeometry(curve.map(([r,h])=>new T.Vector2(r,h)),72,start,Math.PI),material);
  }
  shell(Math.PI/2,ink);
  const front=node(pivot);
  front.attach(shell(-Math.PI/2,ink)); // Lathe zero faces +Z.
  const body=oval(front,[0,.01,.62],[.65,.72,.29],ivory);body.rotation.x=-.12;
  for(const sign of [-1,1]){
    oval(front,[.227*sign,.89,.505],[.24,.255,.135],ivory);
    oval(front,[.234*sign,.94,.632],[.058,.066,.035],"#202d30");
    oval(front,[.234*sign-.013,.966,.664],[.013,.014,.009],"#fffaf1");
    const wing=oval(front,[sign*.766,.20,.27],[.13,.39,.12],"#315a58");wing.rotation.z=sign*.28;
  }
  const beak=mesh(front,new T.ConeGeometry(.13,.255,28),mat(orange),0,.79,.655);beak.rotation.x=Math.PI/2;
  for(const sign of [-1,1])oval(front,[.295*sign,-.56,.52],[.16,.074,.16],orange);
  const frame=node(pivot);
  box(frame,0,.03,.06,.18,1.51,.12,brass);
  for(const y of [-.52,.66]){ring(frame,[0,y,.19],.095,.018,"#664e33");}
  const weight=node(frame,0,-.52,.15);
  const disk=cyl(weight,0,0,0,.305,.305,.23,"#697575",52);disk.rotation.x=Math.PI/2;
  ring(weight,[0,0,.13],.236,.022,brass);
  cyl(weight,0,0,.135,.072,.072,.07,brass).rotation.x=Math.PI/2;
  return (s:Pose)=>{
    pivot.rotation.z=s.lean;front.visible=s.closed;frame.visible=!s.closed;
    weight.position.y=s.held?T.MathUtils.clamp(s.held.y-pivot.position.y,-.52,.66):s.level===0?-.52:.66;
  };
}
function clip(p:T.Object3D,x:number,y:number,z:number){
  tube(p,[[-.09,-.13,0],[-.09,.17,0],[0,.24,0],[.1,.17,0],[.1,-.17,0],[.02,-.23,0],[-.042,-.17,0],[-.042,.105,0]],.022,"#758188").position.set(x,y,z);
}
function paperFish(p:T.Group,x:number) {
  const group=node(p,x,.55,.2), cover=node(group);
  function sheet(parent:T.Group,z:number){
    const outline=new T.Shape();
    outline.moveTo(-.7,0);outline.quadraticCurveTo(-.21,.55,.38,.22);outline.lineTo(.68,.39);outline.lineTo(.66,-.31);outline.lineTo(.36,-.15);outline.quadraticCurveTo(-.19,-.49,-.7,0);
    mesh(parent,new T.ExtrudeGeometry(outline,{depth:.045,bevelEnabled:true,bevelSegments:2,bevelSize:.014,bevelThickness:.012}),mat("#db9453"),0,0,z);
  }
  sheet(group,-.05);sheet(cover,.055);
  if(x<0)clip(group,-.1,.025,.024);
  oval(cover,[-.42,.081,.13],[.046,.051,.018],ink);
  tube(cover,[[-.25,.20,.119],[-.19,.07,.121],[-.25,-.13,.121]],.012,"#975a36");
  tube(cover,[[.35,.17,.12],[.29,.05,.12],[.35,-.12,.12]],.01,"#a36542");
  return {group,cover};
}
// Magnet face, clip crest and paper sleeve share this contact coordinate throughout the lift.
export function fishingPose(s:Pose){
  const steel=s.target===0,attract=steel?.058*T.MathUtils.smoothstep(s.dip,.83,1):0;
  const lift=s.lift*.72,fishY=.55+attract+(steel?lift:0);
  const face=s.cup?matHeight+.25+.20+.76*s.lift:T.MathUtils.lerp(1.47,.815+(steel?.058:0),s.dip)+lift;
  return {x:s.cup?.53:(s.target===0?-.87:.87)-.10,face,fishY,clipY:s.cup?face-matHeight-.20:fishY+.265};
}
// The side view keeps the same contact point and release angle on devices without WebGL.
export function drawSideView(canvas:HTMLCanvasElement,kind:"fish"|"tumbler",s:Pose){
  const g=canvas.getContext("2d");if(!g)return;
  const w=canvas.width,h=canvas.height;g.save();g.fillStyle="#f7f1e2";g.fillRect(0,0,w,h);
  g.translate(w/2,h*.85);const scale=Math.min(w/3.9,h/3.25);g.scale(scale,-scale);
  g.lineCap="round";g.lineWidth=.022;g.strokeStyle="#61746c";
  const line=(x:number,y:number,a:number,b:number)=>{g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();};
  const ellipse=(x:number,y:number,rx:number,ry:number,colour:string)=>{g.fillStyle=colour;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI);g.fill();};
  line(-1.78,.14,1.78,.14);
  if(kind==="fish"){
    const q=fishingPose(s);
    for(const i of [0,1]){
      const x=i?.87:-.87,y=i===0&&s.target===0?q.fishY:.55;g.save();g.translate(x,y);
      ellipse(-.10,0,.47,.235,"#d69552");g.fillStyle="#c48043";g.beginPath();g.moveTo(.23,0);g.lineTo(.62,.25);g.lineTo(.62,-.25);g.fill();
      ellipse(-.34,.06,.032,.035,ink);if(!i){g.strokeStyle="#5d7073";g.lineWidth=.027;
        g.beginPath();g.roundRect(-.15,-.02,.10,.285,.047);g.stroke();}
      g.restore();
    }
    g.strokeStyle="#946b42";g.lineWidth=.075;line(q.x+.88,q.face+1.39,q.x,q.face+1.00);
    g.strokeStyle="#3d5152";g.lineWidth=.018;line(q.x,q.face+1.00,q.x,q.face+.16);
    g.fillStyle="#5e7374";g.fillRect(q.x-.105,q.face,.21,.18);g.fillStyle=orange;g.fillRect(q.x-.105,q.face,.21,.046);
  }else{
    g.translate(0,1.03);g.rotate(s.lean);
    ellipse(0,0,.78,.89,ink);ellipse(0,.72,.54,.60,ink);ellipse(0,-.08,.55,.61,ivory);
    for(const sign of [-1,1]){ellipse(sign*.20,.86,.15,.18,ivory);ellipse(sign*.20,.89,.045,.055,ink);}
    ellipse(0,.70,.10,.06,orange);ellipse(0,s.level?.45:-.55,.135,.135,brass);
  }
  g.restore();
}
function makeFishing(p:T.Group){
  const rack=node(p), fish=[paperFish(rack,-.87),paperFish(rack,.87)];
  // Only the left paper sleeve contains steel. The right sleeve contains paper.
  const right=fish[1].group;
  box(right,0,.04,.045,.31,.29,.02,ivory,.01);
  const rodGroup=node(p), magnet=node(rodGroup);
  rod(rodGroup,[.9,2.88,-.1],[0,2.46,.1],.052,"#aa7851",.03);
  rod(rodGroup,[0,2.46,.1],[0,1.70,.12],.012,ink);
  cyl(magnet,0,1.59,.12,.115,.115,.20,"#697c7c");
  cyl(magnet,0,1.49,.12,.116,.116,.045,orange);
  const vessel=node(p,0,matHeight,0);
  glassWall(vessel,.47,.91);liquid(vessel,.426,.47);const submerged=node(vessel,.27,.25,.10);clip(submerged,0,0,0);
  return (s:Pose)=>{
    rack.visible=!s.cup;vessel.visible=s.cup;
    rodGroup.visible=!s.inspect || (s.opened&4)!==0;
    const q=fishingPose(s);
    rodGroup.position.set(q.x,q.face-1.4675,.104);
    if(s.held&&!s.cup)rodGroup.position.set(s.held.x,s.held.y-1.4675,.104);
    fish.forEach(({group,cover},i)=>{
      group.position.y=i===0&&s.target===0?q.fishY:.55;
      const open=s.inspect?(s.cover?.[i]??((s.opened&(1<<i))?1:0)):0;
      cover.rotation.x=-1.26*open;cover.position.y=.43*open;
    });
    submerged.position.set(.34,q.clipY,.105);
  };
}
function makeWheel(p:T.Group){
  const stand=node(p);cyl(stand,0,.22,-.12,.51,.58,.16,"#ae8455");
  rod(stand,[0,.23,-.16],[0,2.05,-.16],.055,"#ac8351");
  const rotor=node(stand,0,1.77,0);
  const colours=["#bd5e43","#608988","#d5ac58","#d8c9a1"];
  for(let i=0;i<4;i++){
    const blade=node(rotor);blade.rotation.z=i*Math.PI/2;
    const paper=mat(colours[i]).clone();paper.side=T.DoubleSide;
    surface(blade,16,10,(v,u):Point=>{
      const x=(1-v)*(.92*u)+v*.07, y=(1-v)*(.91-.08*u)+v*.04;
      return [x,y,.09+.32*Math.sin(Math.PI*v)*(1-u)+.13*u*(1-v)];
    },paper);
    tube(blade,[[.02,.9,.10],[.06,.49,.37],[.07,.04,.10]],.012,"#ecddc2");
  }
  oval(rotor,[0,0,.24],[.11,.11,.085],brass);
  const marker=node(stand,0,2.92,-.26);
  rod(stand,[0,.3,-.25],[0,2.94,-.27],.024,"#96764f");
  oval(marker,[0,.016,.012],[.073,.046,.028],orange);
  const flow=node(p,-.65,1.76,1.0);
  for(const x of [-.23,0,.23]){
    rod(flow,[x,0,.36],[x,0,-.15],.018,"#769ba6");
    for(const side of [-1,1])rod(flow,[x,0,-.15],[x+side*.053,0,-.05],.014,"#769ba6");
  }
  return (s:Pose)=>{rotor.rotation.z=s.wheel+.45;stand.rotation.y=s.facing;
    flow.visible=s.wind>0;flow.position.z=.89+.11*Math.cos(s.wind*8);};
}
export function mountModel(canvas:HTMLCanvasElement,kind:Model,availability:(ok:boolean)=>void) {
  const stage=createStage(canvas,null,availability);
  if(!stage)return null;
  const group=node(stage.scene);
  const draw=kind==="tumbler"?makeTumbler(group):kind==="fish"?makeFishing(group):makeWheel(group);
  const width=kind==="fish"?3.9:2.65,height=kind==="fish"?3.14:kind==="wheel"?3.16:2.72;
  stage.frameSubject(new T.Box3(new T.Vector3(-width/2,.04,-.67),new T.Vector3(width/2,height,.67)),kind==="fish"?.16:.10);
  let pose=initialPose();
  let framedCup=false;
  function update(s:Pose){
    pose=s;group.rotation.y=s.angle;draw(s);
    if(kind==="fish" && s.cup && !framedCup){
      // Keep the clip and both sides of the glass wall visible during the transfer.
      stage!.frameSubject(new T.Box3(new T.Vector3(-.88,.02,-.48),new T.Vector3(1.04,1.70,.54)),.19);
      framedCup=true;
    }
  }
  stage.start(()=>{draw(pose);});
  const camera=stage.camera, ray=new T.Raycaster(), plane=new T.Plane();
  const anchors:Record<Anchor,[number,number,number,number,number]>={
    hook:[0,1.57,.12,.13,.15],leftFish:[-.87,.55,.3,.65,.33],rightFish:[.87,.55,.3,.65,.33],
    weight:[0,0,.29,.31,.31],low:[0,matHeight+.89-.52,.29,.31,.29],
    high:[0,matHeight+.89+.66,.29,.31,.29],body:[0,1.16,.45,.73,.89],
    cupMagnet:[.53,.61,.224,.14,.16],rotor:[0,1.77,.15,.87,.87]
  };
  function hotspot(id:Anchor):Hotspot{
    let [x,y,z,rx,ry]=anchors[id];
    if(id==="hook"){const q=fishingPose(pose);x=q.x;y=q.face+.10;z=.224;}
    if(id==="weight")y=anchors[pose.level===0?"low":"high"][1];
    group.updateWorldMatrix(true,false);
    const project=(a:number,b:number)=>stage!.projectToScreen(group.localToWorld(new T.Vector3(a,b,z)));
    const center=project(x,y);
    return {...center,rx:Math.max(22,Math.abs(project(x+rx,y).x-center.x)),ry:Math.max(22,Math.abs(project(x,y+ry).y-center.y))};
  }
  function planePoint(x:number,y:number,z:number){
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(2*x/rect.width-1,1-2*y/rect.height),camera);
    plane.set(new T.Vector3(0,0,1),-z).applyMatrix4(group.matrixWorld);
    const hit=ray.ray.intersectPlane(plane,new T.Vector3());
    return hit?group.worldToLocal(hit):undefined;
  }
  return {update,hotspot,planePoint,capture:(width=400)=>stage.capture(width)};
}
