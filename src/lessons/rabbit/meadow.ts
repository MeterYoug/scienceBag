import * as T from "three";
import {createStage, matHeight, paintedTexture, reducedMotion} from "../../lab3d/stage";
import {rabbitFur,sculpt} from "../../lab3d/specimens";

export type Part = "ears" | "legs" | "tail";
export type RabbitPose = {angle:number; frame:number; jumping:boolean; mirrored:boolean};
const fur="#f4eee0", shadowFur="#e9dfca", pink="#d59e90", dark="#332e2b";
const sphere=new T.SphereGeometry(1,36,24);
const colors=new Map<string,T.MeshStandardMaterial>();
function material(color:string) {
  if(!colors.has(color)) colors.set(color,new T.MeshStandardMaterial({color,roughness:.93}));
  return colors.get(color)!;
}
function group(parent:T.Object3D,x=0,y=0,z=0) {
  const g=new T.Group(); parent.add(g);g.position.set(x,y,z);return g;
}
function oval(parent:T.Object3D,color:string,x:number,y:number,z:number,w:number,h:number,d:number) {
  const mesh=new T.Mesh(sphere,material(color));mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);return mesh;
}
function curve(parent:T.Object3D,points:number[][],color:string,r:number) {
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
  parent.add(new T.Mesh(new T.TubeGeometry(path,12,r,6,false),material(color)));
}
function rabbit(root:T.Group) {
  const body=group(root,0,0,0), ears=group(body), legs=group(root),tail=group(body,1.03,.79,0);
  sculpt(body,[[-.78,1.13,.025,.035],[-.60,1.11,.35,.34],[-.36,.98,.58,.47],[-.03,.90,.58,.50],[.34,.82,.66,.56],[.68,.79,.57,.53],[.94,.75,.41,.38],[1.11,.72,.06,.08]],rabbitFur());
  const head=group(body,-.64,1.46,0);
  sculpt(head,[[-.51,-.075,.055,.072],[-.38,-.023,.22,.27],[-.20,.02,.39,.38],[.04,.045,.443,.42],[.25,.026,.39,.36],[.43,-.006,.20,.22],[.48,-.005,.02,.04]],rabbitFur());
  const earBases:T.Group[]=[],hips:T.Group[]=[],forelegs:T.Group[]=[];
  const hindLimbs:{shin:T.Mesh;foot:T.Mesh;side:number}[]=[];
  for(const side of [-1,1]){
    const base=group(ears,-.58+side*.11,1.78,side*.155);base.rotation.x=side*.18;
    const outer=sculpt(base,[[-.10,0,.05,.05],[.14,0,.11,.088],[.49,.006,.15,.12],[.87,.012,.117,.09],[1.09,.033,.063,.049],[1.16,.036,.007,.007]],rabbitFur());outer.rotation.z=Math.PI/2;
    oval(base,pink,-.052,.55,side*.046,.097,.48,.080);
    curve(base,[[-.064,.24,side*.10],[-.065,.55,side*.126],[-.063,.86,side*.087]],"#c19a8e",.006);
    earBases.push(base);
    const cheek=oval(head,fur,-.30,-.115,side*.142,.226,.181,.218);cheek.rotation.z=-.18;
    const eye=group(head,-.258,.083,side*.337);eye.rotation.y=-side*.59;
    oval(eye,"#a19078",0,0,0,.108,.123,.045);
    oval(eye,dark,0,.004,side*.018,.091,.104,.052);
    oval(eye,"#fff9e9",-.026,.039,side*.066,.026,.029,.012);
    oval(eye,"#b5a38a",.032,-.038,side*.059,.012,.014,.008);
    for(let i=0;i<3;i++) curve(head,[[-.42,-.14-i*.016,side*.22],[-.51,-.12-i*.041,side*.41],[-.59+i*.045,-.09-i*.081,side*.61]],"#a79b84",.006);
    const hip=group(legs,.46,.64,side*.32);hips.push(hip);
    const haunch=oval(hip,shadowFur,0,0,0,.49,.51,.31);haunch.rotation.z=-.19;
    const shin=oval(legs,shadowFur,0,0,0,.14,.30,.145),foot=oval(legs,fur,0,0,0,.14,.31,.15);
    hindLimbs.push({shin,foot,side});
    const fore=group(body,-.46,.71,side*.275);forelegs.push(fore);
    oval(fore,shadowFur,-.03,-.26,0,.133,.327,.14);
    oval(fore,fur,-.111,-.505,0,.229,.122,.145);
  }
  oval(head,pink,-.501,-.076,0,.089,.062,.088);
  for(const side of [-1,1])curve(head,[[-.513,-.11,0],[-.515,-.155,side*.026],[-.486,-.166,side*.071]],"#ad877a",.009);
  oval(tail,shadowFur,0,0,0,.237,.235,.211);oval(tail,fur,.055,.04,0,.207,.197,.19);
  const anchors={ears:group(ears,-.57,2.65,.13),legs:group(hips[1],0,.04,.26),tail:group(tail,.14,.13,.08)};
  const parts=new Map<T.Object3D,Part>([[ears,"ears"],[legs,"legs"],[tail,"tail"]]);
  return {body,head,earBases,hips,hindLimbs,forelegs,anchors,parts};
}

export function sittingRabbit() {
  const root=new T.Group(),rig=rabbit(root);
  for(const [part,id] of rig.parts)part.name=id;
  rig.earBases.forEach((ear,i)=>ear.rotation.z=-.30+i*.56);
  for(const {shin,foot,side} of rig.hindLimbs){
    shin.position.set(.53,.34,side*.43);shin.rotation.z=.52;
    foot.position.set(.34,.125,side*.44);foot.rotation.z=-1.44;
  }
  return {root,observe(f:number){rig.earBases.forEach((ear,i)=>{ear.rotation.y=(i?-.25:.43)*f;ear.rotation.z=-.30+i*.56+.17*f;});},animate(t:number){rig.head.rotation.z=.032*Math.sin(t*1.7);rig.earBases[0].rotation.z=-.30+.045*Math.sin(t*2.7);}};
}

function landscape(scene:T.Scene) {
  scene.background=paintedTexture(8,256,(g,w,h)=>{const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#a8cbca");sky.addColorStop(.60,"#e5eacb");sky.addColorStop(1,"#eef0d1");g.fillStyle=sky;g.fillRect(0,0,w,h);});
  scene.fog=new T.FogExp2("#dae4c8",.058);
  const land=group(scene,0,matHeight,0);
  const field=new T.Mesh(new T.CircleGeometry(19,96),material("#a6b888"));
  field.rotation.x=-Math.PI/2;field.position.y=.011;field.receiveShadow=true;land.add(field);
  for(const [x,z,w,h,col] of [[-5,-10,7,2.5,"#a0b49a"],[4,-12,8,3.3,"#9fb39f"],[-1,-8,5,1.35,"#97ac86"],
    [-4,-5,3.2,1.16,"#8ba77a"],[4.5,-6,3.0,1.7,"#829e7b"]] as const) oval(land,col,x,-.12,z,w,h,2.3);
  let seed=25876;const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  // Layer the distant hedgerow behind the clearing, leaving the animal's silhouette open.
  for(const [x,z,h] of [[-3.65,-4.4,2.1],[4.35,-5.4,2.55],[-5.5,-6.7,2.8]]){
    const tree=group(land,x,0,z);curve(tree,[[0,0,0],[.06,h*.48,0],[-.1,h*.83,0]],"#82795c",.074);
    curve(tree,[[.02,h*.38,0],[.32,h*.60,0],[.39,h*.73,0]],"#82795c",.045);
    for(const [dx,dy,r] of [[-.32,.78,.52],[.34,.8,.53],[0,1,.64]])
      oval(tree,"#789570",dx,h*dy,0,r,r*1.26,r*.81);
  }
  for(let i=0;i<16;i++){
    const x=(i-8)*.75,z=-4.35+Math.sin(i*.9)*.55,r=.25+random()*.28;
    oval(land,i%2?"#8fa677":"#79946c",x,r*.45,z,r*1.4,r*.72,r*.85);
  }
  const stalk=new T.Object3D(),green=new T.Color();
  const geo=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute([-.055,0,0,.052,0,.012,.092,.39,0],3));
  geo.computeVertexNormals();const blades=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide}),560);
  for(let i=0;i<blades.count;i++){
    const x=random()*17-8.5,z=random()*13-7.5;
    const size=(.4+random()*.85)*(Math.abs(x)<1.8&&Math.abs(z)<1.1?.26:1);
    stalk.position.set(x,.015,z);stalk.rotation.set(0,random()*6,.26-random()*.52);stalk.scale.setScalar(size);
    stalk.updateMatrix();blades.setMatrixAt(i,stalk.matrix);blades.setColorAt(i,green.set(["#7c985f","#b0b681","#879f6a"][i%3]));
  }land.add(blades);
  // Low meadow flowers frame the clearing. All petals and stems share one instanced mesh.
  const florets=new T.InstancedMesh(new T.SphereGeometry(1,10,7),material("#ffffff"),32*7);
  for(let i=0;i<32;i++){
    const side=i%2?1:-1,x=side*(1.55+random()*3.3),z=random()*4.8-2.1,h=.16+random()*.22,s=.075+random()*.055;
    const stamp=(j:number,c:string,x:number,y:number,z:number,w:number,h:number,d:number,a:number)=>{
      stalk.position.set(x,y,z);stalk.rotation.set(-.38,0,a);stalk.scale.set(w,h,d);stalk.updateMatrix();
      florets.setMatrixAt(i*7+j,stalk.matrix);florets.setColorAt(i*7+j,green.set(c));};
    stamp(0,"#648657",x,h/2,z,.014,h/2,.014,0);
    for(let j=0;j<5;j++){const a=j*2*Math.PI/5;stamp(j+1,"#fff2ce",x+Math.sin(a)*s*.56,h+Math.cos(a)*s*.44,z,.039,s*.57,.04,-a);}
    stamp(6,"#e4ad48",x,h,z+.038,.045,.045,.036,0);
  }land.add(florets);
  // The flattened hollow gives the hop a visible takeoff and landing spot.
  oval(land,"#8b9c67",-.36,.025,-.03,.25,.009,.89).castShadow=false;
  for(const [x,z,w] of [[-1.8,-.7,.26],[1.9,-1.5,.38],[-2.25,.19,.16],[2.75,.5,.22]])oval(land,"#abb09a",x,.035,z,w,w*.34,w*.64);
}

const keyframes=[
  // time, forward motion, height, torso tilt, hind-leg extension, foreleg lift
  [0,.70,0,0,0,0],[.18,.70,0,.13,-.22,-.11],[.38,.29,.20,-.20,.62,-.55],
  [.53,-.03,.55,-.12,1.08,-.75],[.72,-.46,.66,.03,.66,-.69],[.88,-.92,.35,.16,.05,-.35],[1,-1.15,0,0,0,0]
];
function motion(frame:number) {
  const t=T.MathUtils.clamp(frame/100,0,1);
  const i=keyframes.findIndex((v,i)=>i>0 && v[0]>=t), a=keyframes[i-1],b=keyframes[i];
  const ratio=(t-a[0])/(b[0]-a[0]);return a.slice(1).map((v,j)=>T.MathUtils.lerp(v,b[j+1],ratio));
}

export function meadow(canvas:HTMLCanvasElement,getPose:()=>RabbitPose,availability:(up:boolean)=>void,project:(locations:Record<Part,{x:number;y:number}>)=>void){
  const stage=createStage(canvas,null,availability); if(!stage)return null;
  landscape(stage.scene);
  const direction=group(stage.scene,0,matHeight+.02,0), root=group(direction), rig=rabbit(root);
  // A soft contact shadow anchors the feet and separates from them during flight.
  const shade=new T.Mesh(new T.PlaneGeometry(2.75,1.72),new T.MeshBasicMaterial({map:paintedTexture(128,128,(g,w,h)=>{
    const grd=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);grd.addColorStop(0,"rgba(54,68,39,.28)");grd.addColorStop(1,"rgba(54,68,39,0)");g.fillStyle=grd;g.fillRect(0,0,w,h);}),transparent:true,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;direction.add(shade);
  const bounds=new T.Box3(), vec=new T.Vector3(), ray=new T.Raycaster();
  const knee=new T.Vector3(),heel=new T.Vector3(),toe=new T.Vector3(),limbDirection=new T.Vector3();
  function segment(mesh:T.Mesh,from:T.Vector3,to:T.Vector3){
    limbDirection.subVectors(to,from);
    mesh.position.copy(from).addScaledVector(limbDirection,.5);
    mesh.scale.y=limbDirection.length()/2+.055;
    mesh.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,limbDirection.normalize());
  }
  let previousShot="",lastTime=0,selected:Part|null=null,studyStart=0;
  const outline=new T.Mesh(new T.TorusGeometry(.263,.017,8,44),new T.MeshBasicMaterial({color:"#b18339"}));
  rig.anchors.tail.parent!.add(outline);outline.position.z=.14;outline.visible=false;
  function pose(time:number){
    const s=getPose(), shot=s.jumping?"jump":"look";
    if(previousShot!==shot){bounds.min.set(s.jumping?-2.0:-1.36,.05,-.39);bounds.max.set(s.jumping?2.0:1.36,s.jumping?3.55:3.19,.52);
      stage!.frameSubject(bounds,.115);previousShot=shot;}
    const f=reducedMotion.matches?1:Math.min(1,Math.max(0,(time-studyStart)/1.05));
    const localJump=!s.jumping&&selected==="legs",jumping=s.jumping||localJump;
    const frame=localJump?(reducedMotion.matches?38:f*100):s.frame;
    const [x,y,tilt,extension,fore]=jumping?motion(frame):[0,0,0,0,0];
    outline.visible=!s.jumping&&selected==="tail";
    direction.scale.x=s.mirrored?-1:1;root.rotation.y=s.angle;
    root.position.set(localJump?x-.70:x,y,0);rig.body.rotation.z=tilt;
    const breath=jumping||reducedMotion.matches?0:Math.sin(time*2)*.012;
    rig.body.scale.y=1+breath-(jumping&&frame<38?Math.sin(frame/38*Math.PI)*.10:0);
    rig.head.rotation.z=tilt*.22+breath*.5;
    rig.earBases.forEach((ear,i)=>{
      const attention=!s.jumping&&selected==="ears"?T.MathUtils.smoothstep(f,0,.70):0;
      ear.rotation.y=(i?-.28:.43)*attention;ear.rotation.z=-.30+i*.56+extension*.32+breath*(i?2:-2)+.21*attention;
    });
    rig.hips.forEach((hip,i)=>{hip.rotation.z=extension*(.88+i*.035);hip.position.y=.64+extension*.08;});
    // Keep toes on the same patch of ground through the push, then tuck them in flight.
    const reach=Math.max(0,extension),pushing=jumping&&frame<=38;
    for(const {shin,foot,side} of rig.hindLimbs){
      knee.set(.40+reach*.15,.52+reach*.09,side*.43);
      heel.set(.65+reach*.38,.18+reach*.10,side*.43);
      const toeX=pushing?.72-x:.02+reach*.66+Math.max(0,reach-.62)*1.28;
      const toeY=pushing?.09-y:.09-reach*.26;
      toe.set(toeX,toeY,side*.44);
      segment(shin,knee,heel);segment(foot,heel,toe);
    }
    rig.forelegs.forEach(leg=>{leg.rotation.z=fore;});
    shade.position.set(root.position.x,.035,0);shade.scale.setScalar(1+y*.2);shade.material.opacity=1-y*.6;
    root.updateWorldMatrix(true,true);
    const pos=(part:Part)=>stage!.projectToScreen(rig.anchors[part].getWorldPosition(vec));
    project({ears:pos("ears"),legs:pos("legs"),tail:pos("tail")});
  }
  stage.start((_dt,time)=>{lastTime=time;pose(time);});
  return {
    study(part:Part|null){selected=part;studyStart=lastTime;pose(lastTime);},
    pick(x:number,y:number):Part|null{
      const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(x/rect.width*2-1,1-y/rect.height*2),stage.camera);
      const hit=ray.intersectObject(root,true)[0];let obj:T.Object3D|null=hit?.object??null;
      while(obj){const part=rig.parts.get(obj);if(part)return part;obj=obj.parent;}return null;
    },
    capture(){pose(lastTime);return stage.capture(540);},
    present:stage.present
  };
}

