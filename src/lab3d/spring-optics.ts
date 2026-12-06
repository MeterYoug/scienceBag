import * as T from "three";
import {paintedTexture} from "./stage";
import {spot,target,carry,phase,type Round} from "./spring-play";
import type {Rig,WorkbenchView} from "./workbench-models";
import {digitalProbe,magnifier} from "./spring-instruments";
import {block,finish,lathe,mesh,node,orb,surface,turn,wire} from "./spring-materials";

const steel=finish("#acb4b3","metal"),black=finish("#34423f"),wood=finish("#a78254","wood");
function refractor(p:T.Object3D){
  const g=node(p);
  for(let i=0;i<3;i++){
    const a=i*turn/3,x=.57*Math.cos(a),z=.57*Math.sin(a);
    wire(g,[[x,.035,z],[x*.42,.73,z*.42],[0,1.2,0]],.047,wood);
    wire(g,[[x*.65,.42,z*.65],[0,.37,0]],.016,steel);
  }
  orb(g,black,[0,1.26,0],[.16,.13,.13]);
  const scope=node(g,0,1.33);scope.rotation.z=-1.19;scope.name="optical-tube";
  lathe(scope,[[.065,-.96],[.088,-.96],[.088,-.72],[.13,-.70],[.15,-.42],[.192,.60],[.209,.64],[.210,.82],[.19,.82]],finish("#e0d6b4","metal"));
  for(const [y,r] of [[-.75,.108],[-.46,.16],[.11,.185],[.67,.224]])lathe(scope,[[r,y],[r,y+.075]],black);
  orb(scope,finish("#588a94","metal"),[0,.80,0],[.18,.017,.18]);
  wire(scope,[[.14,-.25,0],[.29,-.25,0],[.29,.22,0]],.039,black);
  return g;
}
function fastDish(p:T.Object3D){
  const g=node(p),r=1.34;
  const height=(d:number)=>.14+.40*d*d;
  surface(g,20,84,(v,u)=>[r*v*Math.cos(u*turn),height(v),r*v*Math.sin(u*turn)],finish("#c1c7be","metal"));
  const edge=finish("#758477","metal");
  for(let i=1;i<=6;i++){
    const d=i/6,ring=mesh(g,new T.TorusGeometry(r*d,.008,6,72),edge,0,height(d)+.003);ring.rotation.x=-Math.PI/2;
  }
  for(let i=0;i<24;i++){
    const a=i*turn/24;
    wire(g,[.02,.26,.55,.80,1].map(v=>[r*v*Math.cos(a),height(v)+.006,r*v*Math.sin(a)]),.005,edge);
  }
  for(let i=0;i<6;i++){
    const a=(i+.5)*turn/6,x=1.43*Math.cos(a),z=1.43*Math.sin(a);
    for(const sign of [-1,1])wire(g,[[x+sign*.075,.01,z],[x+sign*.027,1.07,z]],.017,steel);
    wire(g,[[x,1.07,z],[x*.55,.92,z*.55],[0,.85,0]],.009,black);
  }
  orb(g,steel,[0,.83,0],[.099,.065,.099]);return g;
}
function tower(p:T.Object3D){
  const g=node(p);
  const brick=finish("#bc8e72").clone();brick.map=paintedTexture(192,256,(ctx,w,h)=>{
    ctx.fillStyle="#ab7d64";ctx.fillRect(0,0,w,h);
    for(let j=0;j<28;j++)for(let i=-1;i<9;i++){
      const v=101+((j*53+i*43)%23);ctx.fillStyle="rgb("+Math.round(v*1.42)+","+v+","+Math.round(v*.83)+")";
      ctx.fillRect((i+(j%2)*.5)*24,j*h/28,23,h/28-1);
    }
  });
  block(g,.85,1.54,.74,brick,0,.77);
  const trim=finish("#baaf97");
  for(const y of [.09,1.05,1.51])block(g,.90,.065,.79,trim,0,y);
  for(const side of [-1,1])for(const x of [-.20,.20]){
    block(g,.17,.27,.025,black,x,1.28,side*.378);
    block(g,.019,.27,.032,trim,x,1.28,side*.383);
    block(g,.17,.016,.033,trim,x,1.28,side*.383);
  }
  const face=paintedTexture(160,160,(ctx,w,h)=>{
    ctx.fillStyle="#f2e9d3";ctx.fillRect(0,0,w,h);ctx.translate(w/2,h/2);ctx.strokeStyle="#38403a";ctx.lineCap="round";
    for(let i=0;i<12;i++){ctx.save();ctx.rotate(i*turn/12);ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-56);ctx.lineTo(0,-69);ctx.stroke();ctx.restore();}
    ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-28,-23);ctx.lineTo(0,0);ctx.lineTo(39,-34);ctx.stroke();
  });
  mesh(g,new T.CircleGeometry(.176,48),new T.MeshBasicMaterial({map:face}),0,.79,.383);
  mesh(g,new T.TorusGeometry(.181,.014,8,40),steel,0,.79,.384);
  const roof=mesh(g,new T.ConeGeometry(.72,.35,4),finish("#828c89","metal"),0,1.72);roof.rotation.y=Math.PI/4;roof.scale.z=.91;
  wire(g,[[0,1.88,0],[0,2.02,0]],.009,steel);
  return g;
}
function hubble(p:T.Object3D){
  const g=node(p),body=node(g,0,.89);body.rotation.z=-1.24;
  lathe(body,[[.24,-.78],[.34,-.72],[.34,-.18],[.258,.01],[.258,.79],[.215,.88],[.01,.86]],steel);
  for(const y of [-.56,-.31,.25,.68])lathe(body,[[.27,y],[.28,y+.024]],black);
  for(const s of [-1,1]){
    block(body,.81,.57,.03,finish("#354e68","metal"),s*.73,-.18);
    for(let j=-2;j<=2;j++)block(body,.008,.56,.035,steel,s*.73+j*.14,-.18);
    block(body,.81,.009,.036,steel,s*.73,-.18);
  }
  return g;
}
export const bambooCup={baseRadius:.106,baseY:-.13,rimRadius:.127,rimY:.17};
const {baseRadius,baseY,rimRadius,rimY}=bambooCup;
const cupSection=[[-baseRadius,baseY],[baseRadius,baseY],[rimRadius,rimY],[-rimRadius,rimY]];
const bucketBlue=new T.MeshStandardMaterial({color:"#329fc4",roughness:.19,side:T.DoubleSide});

// Slice the tapered bore with a horizontal plane. Even a tipped cup cannot hold water above its lowest lip.
function bucketSurface(body:T.Group){
  const slices=16,geometry=new T.PlaneGeometry(1,1,1,slices),water=mesh(body,geometry,bucketBlue);
  const {position,normal}=geometry.attributes;
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),.23);
  geometry.boundingBox=new T.Box3(new T.Vector3(-rimRadius,baseY,-rimRadius),new T.Vector3(rimRadius,rimY,rimRadius));
  water.visible=water.castShadow=false;
  let lastTilt=NaN,lastFill=NaN;
  return (tilt:number,fill:number)=>{
    if(tilt===lastTilt&&fill===lastFill)return;
    lastTilt=tilt;lastFill=fill;
    const s=Math.sin(tilt),c=Math.cos(tilt);
    const lip=rimY*c-rimRadius*Math.abs(s),bottom=baseY*c-baseRadius*Math.abs(s);
    water.visible=fill>.01&&lip>bottom+.003;
    if(!water.visible)return;
    const height=T.MathUtils.lerp(bottom,lip-.002,fill);
    let left=Infinity,right=-Infinity;
    for(let i=0;i<4;i++){
      const [x,y]=cupSection[i],[nx,ny]=cupSection[(i+1)%4];
      const a=y*c-x*s,b=ny*c-nx*s;
      if((a>height)===(b>height))continue;
      const f=(height-a)/(b-a),along=(x+(nx-x)*f)*c+(y+(ny-y)*f)*s;
      left=Math.min(left,along);right=Math.max(right,along);
    }
    for(let i=0;i<=slices;i++){
      const along=T.MathUtils.lerp(left,right,i/slices),x=along*c-height*s,y=along*s+height*c;
      const radius=T.MathUtils.lerp(baseRadius,rimRadius,(y-baseY)/(rimY-baseY));
      const z=Math.sqrt(Math.max(0,radius*radius-x*x));
      position.setXYZ(i*2,x,y,z);position.setXYZ(i*2+1,x,y,-z);
      normal.setXYZ(i*2,-s,c,0);normal.setXYZ(i*2+1,-s,c,0);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}
export function modelRotor(p:T.Object3D){
  const g=node(p),radius=.78;
  for(const z of [-.22,.22]){
    mesh(g,new T.TorusGeometry(radius,.042,8,48),wood,0,0,z);
  }
  const buckets=node(g);
  const scoops=Array.from({length:6},(_,i)=>{
    const angle=i*turn/6,rib=node(g);rib.rotation.z=angle;
    block(rib,.074,.82,.12,wood,0,.40);
    const scoop=node(buckets,-radius*Math.sin(angle),radius*Math.cos(angle),.20);
    scoop.rotation.z=angle-.36;
    const bamboo=finish("#c99f56","wood");
    lathe(scoop,[[.006,-.17],[.119,-.17],[.141,.12],[.145,.16],[rimRadius,rimY],[baseRadius,baseY],[.002,baseY]],bamboo);
    lathe(scoop,[[.119,-.12],[.128,-.111],[.128,-.092],[.12,-.085]],wood);
    orb(scoop,steel,[0,-.05,.13],[.025,.025,.012]);
    return {angle,body:scoop,level:bucketSurface(scoop)};
  });
  buckets.name="bamboo-buckets";
  const axle=lathe(g,[[.08,-.43],[.11,-.40],[.11,.39],[.078,.44]],steel);axle.rotation.x=Math.PI/2;
  return {root:g,buckets,scoops,radius};
}
export function opticsScene({root,hot,motion}:Rig){
  const scope=refractor(root),dish=fastDish(root),landmark=tower(root),space=hubble(root);
  const tube=scope.getObjectByName("optical-tube")!;
  const signals=node(dish);
  for(const x of [-.86,-.48,.48,.86]){
    const y=.14+.40*(x/1.34)**2;
    wire(signals,[[x,1.57,0],[x,y,0]],.012,finish("#c6a750"));
    wire(signals,[[x,y,0],[0,.83,0]],.015,finish("#648f87"));
  }
  const receiver=orb(signals,finish("#d8a541"),[0,.83,0],[.10,.09,.10]);
  const grounds=node(root);
  const field=finish("#85966d"),track=finish("#b18572"),tree=finish("#547453");
  block(grounds,5.05,.07,1.77,field,0,.025,-.06);
  const runningTrack=mesh(grounds,new T.RingGeometry(.71,.89,80),track,0,.066,.15);
  runningTrack.rotation.x=-Math.PI/2;runningTrack.scale.set(2.35,.70,1);
  for(let i=0;i<10;i++){
    const x=(i-4.5)*.51;if(Math.abs(x)<.42)continue;
    const h=.29+(i%3)*.075;wire(grounds,[[x,.05,-.64],[x,h,-.64]],.031,wood);
    for(let j=0;j<3;j++){
      const a=j*turn/3;orb(grounds,tree,[x+.092*Math.sin(a),h+.06+(j%2)*.09,-.64+.086*Math.cos(a)],[.145,.20,.14]);
    }
  }
  const train=node(root),items:T.Object3D[]=[],wagons:T.Object3D[]=[];
  for(let i=0;i<3;i++){
    const car=node(train,(i-1)*1.42);wagons.push(car);block(car,1.27,.23,.73,wood,0,.29);
    for(const s of [-1,1])block(car,1.24,.12,.042,finish("#658575"),0,.45,s*.34);
    for(const x of [-.40,.40])for(const z of [-.39,.39]){
      const w=lathe(car,[[.002,-.044],[.16,-.044],[.16,.044],[.002,.044]],black,x,.17,z);w.rotation.x=Math.PI/2;
    }
    const part=i===0?digitalProbe(car).root:i===1?magnifier(car):modelRotor(car).root;
    part.scale.setScalar(i===2?.50:.66);part.position.y=i===2?.91:.52;items.push(part);
    hot(car,["temp","wheat","water"][i],.77,0);
  }
  hot(scope,"lens|galileo",1.59,0,"望远镜");hot(dish,"fast|dish",.65,0,"中国天眼");hot(landmark,"eyes",1.46,0,"塔顶");
  hot(space,"hubble",1.29,0,"哈勃");
  const keys=["temp","wheat","water"],names=["温度计","放大镜","水车"],sounds=["wēn dù jì","fàng dà jìng","shuǐ chē"];
  let loaded=0;
  return {play(v:WorkbenchView):Round|null{
    if(v.step===0&&scope.visible)return {hint:"点镜筒，或把镜筒朝向塔顶，看看同一座塔。",grips:[{
      ...carry(spot(tube,"镜筒","jìng tǒng",0,.38),[target("lens",spot(landmark,"塔顶","tǎ dǐng",0,1.89))]),tapKey:"lens",moveObject:false}]};
    if(v.step!==3||loaded>=3)return null;
    const destination=spot(wagons[loaded],(loaded+1)+"号车","hào chē",0,.50);
    return {hint:["给一号车找能测冷热的工具。","给二号车找能看清近处细节的工具。","给三号车找能提水的工具。"][loaded],
      grips:items.flatMap((item,i)=>i<loaded?[]:[carry(spot(item,names[i],sounds[i],0,i===2?0:.65),[target(keys[i],destination)])])};
  },update(v:WorkbenchView){
    const story=v.step===1,which=v.choice;
    train.visible=v.step>=3;
    const look=v.step===0;
    const near=look&&which==="lens";
    landmark.visible=look&&which!=="fast"||v.step===2&&!which;
    scope.visible=look&&which!=="fast"||story&&(!which||which==="galileo")||v.step===2;
    dish.visible=look&&which==="fast"||story&&which==="dish"||v.step===2;
    space.visible=story&&which==="hubble";
    // With the optical instrument selected the tower is brought into close view alongside the tube.
    grounds.visible=look&&which!=="fast";
    const scale=near?1.22:look?.64:.91,start=landmark.scale.x,angle=tube.rotation.z;
    landmark.position.x=look?1.05:v.step===2?-2.35:0;
    scope.position.x=look?-1.0:v.step===2?-.68:0;dish.position.x=v.step===2?1.70:0;
    const goal=look?-Math.atan2(landmark.position.x-scope.position.x,scale*1.88-tube.position.y):-1.19;
    motion.run(scope,look&&which ? .75 : 0,f=>{
      tube.rotation.z=T.MathUtils.lerp(angle,goal,phase(f,0,.60));
      landmark.scale.setScalar(T.MathUtils.lerp(start,scale,phase(f,.24,1)));
    });
    signals.visible=dish.visible;
    if(dish.visible)motion.run(signals,.78,f=>{signals.scale.y=.30+.70*phase(f);receiver.scale.setScalar(.06+.04*phase(f,.62,1));});
    const cars=[...v.field.querySelectorAll(".train-car")];
    loaded=cars.filter(car=>!car.textContent?.includes("待装车")).length;
    items.forEach((item,i)=>{
      item.visible=!!cars[i];const onboard=i<loaded;
      const start=item.position.clone(),end=new T.Vector3(0,onboard?(i===2?.91:.52):(i===2?.43:.06),onboard?0:1.22);
      if(v.step===3&&which===keys[i])motion.run(item,.55,f=>{item.position.lerpVectors(start,end,phase(f));item.position.y+=.16*Math.sin(Math.PI*f);});
      else item.position.copy(end);
    });
  }};
}
