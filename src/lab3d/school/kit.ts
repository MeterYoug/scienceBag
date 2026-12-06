import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {finish,lathe,mesh,node,orb,wire,type Point} from "../spring-materials";
import {paintedTexture} from "../stage";

export type Builder=(p:T.Group,state:string)=>void;
export type Library=Record<string,Builder>;
export interface Trial {
  state:string;
  from?:string;
  label?:string;
  lesson?:string;
  stage?:number;
  index?:number;
  value?:number;
  unit?:string;
  previousValue?:number;
  count?:number;
  previousCount?:number;
  capacity?:number;
  offset?:number;
  drive?:number;
  stringIndex?:number;
  feature?:"bud"|"node"|"roots";
  readings?:readonly number[];
}
export type Evidence=Record<string,number|string|boolean>;
export type DrawTrial=(fraction:number,trial:Trial,seconds:number)=>void;
export const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export const mix=T.MathUtils.lerp;
export function segment(f:number,start=0,end=1){return T.MathUtils.smoothstep(f,start,end);}
// Mutable instruments accept a new state on the existing geometry. Other builders cache their authored variants.
export function mechanism(p:T.Object3D,draw:DrawTrial,mutable=false){
  p.userData.schoolDraw=draw;p.userData.schoolMutable=mutable;
}
export function evidence(p:T.Object3D,values:Evidence){Object.assign(p.userData.schoolEvidence??={},values);}
export function trialSeconds(recipe:string,trial:Partial<Trial>={}){
  if(recipe.startsWith("pendulum"))return trial.unit==="秒"&&trial.value?trial.value:recipe.endsWith("short")?10:14;
  if(/^(strings|pluck|ruler|compass)/.test(recipe))return 1.8;
  if(/^(rotor|chute)/.test(recipe)&&trial.unit==="秒"&&trial.value&&trial.value>0)return trial.value;
  if(/^cart/.test(recipe)&&trial.unit==="厘米/秒")return Number(trial.label?.match(/用\s*(\d+)\s*秒/)?.[1]??2);
  return 1.25;
}
// Reposition a unit-height cylindrical segment without allocating geometry each frame.
export function connect(o:T.Object3D,a:P,b:P){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
  o.visible=len>.0001;if(!o.visible)return;
  o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.scale.y=len;
  o.quaternion.setFromUnitVectors(up,direction.set(dx,dy,dz).multiplyScalar(1/len));
}
const up=new T.Vector3(0,1,0),direction=new T.Vector3();
export function link(p:T.Object3D,r:number,color:string){return cyl(p,0,0,0,r,r,1,color,12);}
export function level(o:T.Object3D,h:number,bottom=.05){o.visible=h>.001;o.scale.y=Math.max(.001,h);o.position.y=bottom+h/2;}
export function visibleBounds(p:T.Object3D){
  const bounds=new T.Box3(),part=new T.Box3();p.updateWorldMatrix(true,true);
  p.traverseVisible(o=>{if(!(o instanceof T.Mesh||o instanceof T.Line))return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    if(o.geometry.boundingBox)bounds.union(part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));});
  return bounds;
}
export type P=Point;
export const tau=Math.PI*2;
export const c={wood:"#b78b59",light:"#e6cf9a",brass:"#bb9753",metal:"#88989b",dark:"#364747",green:"#52775b",leaf:"#709056",blue:"#477b91",red:"#ab5c4e",paper:"#f5efdb",glass:"#b7dcd7",water:"#7cbbc7",soil:"#785d47",amber:"#dda343"};
export {T,node,finish};
export function mat(color:string){return finish(color,color===c.metal||color===c.brass?"metal":color===c.wood?"wood":color===c.paper?"paper":"matte");}
export function box(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,color:string,r=.025){
  return mesh(p,new RoundedBoxGeometry(w,h,d,2,Math.min(w/3,h/3,d/3,r)),mat(color),x,y,z);
}
export function oval(p:T.Object3D,pos:P,size:P,color:string){return orb(p,mat(color),pos,size);}
export function cyl(p:T.Object3D,x:number,y:number,z:number,top:number,base:number,h:number,color:string,n=36){
  return mesh(p,new T.CylinderGeometry(top,base,h,n),mat(color),x,y,z);
}
export function tube(p:T.Object3D,pts:P[],rad:number,color:string){return wire(p,pts,rad,mat(color));}
export function rod(p:T.Object3D,a:P,b:P,r:number,color:string,end=r){
  const v=new T.Vector3(...a),w=new T.Vector3(...b),dir=w.clone().sub(v);
  const o=mesh(p,new T.CylinderGeometry(end,r,dir.length(),12),mat(color));o.position.copy(v.addScaledVector(dir,.5));
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o;
}
export function ring(p:T.Object3D,pos:P,r:number,t:number,color:string,flat=false){
  const o=mesh(p,new T.TorusGeometry(r,t,9,40),mat(color),...pos);if(flat)o.rotation.x=Math.PI/2;return o;
}
export function profile(p:T.Object3D,pts:[number,number][],color:string,x=0,y=0,z=0){return lathe(p,pts,mat(color),x,y,z);}
export function shape(p:T.Object3D,points:number[][],color:string,depth=.06){
  const path=new T.Shape();points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
  return mesh(p,new T.ExtrudeGeometry(path,{depth,bevelEnabled:true,bevelThickness:.014,bevelSize:.014,bevelSegments:2}),mat(color));
}
const decals=new Map<string,T.MeshBasicMaterial>();
export function label(p:T.Object3D,txt:string,w:number,h:number,x:number,y:number,z:number,flat=false){
  const key=txt+"|"+Math.round(w/h*10);
  let m=decals.get(key);
  if(!m){
    const map=paintedTexture(384,Math.max(48,Math.round(384*h/w)),(g,b,a)=>{
      g.fillStyle="#f3ecd8";g.fillRect(0,0,b,a);g.fillStyle="#284c4b";g.textAlign="center";g.textBaseline="middle";
      g.font="600 "+Math.floor(Math.min(a*.73,b/(Math.max(1,txt.length)*.72)))+"px Microsoft YaHei, sans-serif";g.fillText(txt,b/2,a*.52,b*.94);
    });
    m=new T.MeshBasicMaterial({map,side:T.DoubleSide});decals.set(key,m);
  }
  const o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);o.castShadow=false;if(flat)o.rotation.x=-Math.PI/2;return o;
}
export function ticks(p:T.Object3D,x:number,y:number,z:number,len:number,n:number,vertical=false){
  for(let i=0;i<=n;i++){const d=i%5===0?.15:.075;box(p,x+(vertical?0:i*len/n),y+(vertical?i*len/n:0),z,vertical?d:.013,vertical?.012:d,.009,c.dark,0);}
}
export function stand(p:T.Object3D,h=1.55){cyl(p,0,.06,0,.48,.52,.12,c.dark);rod(p,[0,.10,0],[0,h,0],.045,c.metal);}
export function pan(p:T.Object3D,r=.55,color=c.paper){return profile(p,[[.01,0],[r*.66,.018],[r,.18],[r,.21],[r*.92,.18],[r*.63,.055],[.01,.053]],color);}
export function glassWall(p:T.Object3D,r:number,h:number){
  const wall=lathe(p,[[.01,.02],[r*.87,.02],[r,h],[r-.022,h+.008],[r*.87-.025,.065],[.001,.065]],finish(c.glass,"clear"));
  ring(p,[0,h,0],r,.012,"#9ebbb6",true);return wall;
}
export function liquid(p:T.Object3D,r:number,h:number,col=c.water){
  return mesh(p,new T.CylinderGeometry(r,r*.94,h,48),finish(col,"water"),0,.05+h/2,0);
}
export function spin(o:T.Object3D,axis:"x"|"y"|"z",speed:number){const base=o.rotation[axis];o.userData.motion=(t:number)=>{o.rotation[axis]=base+t*speed;};}
export function oscillate(o:T.Object3D,axis:"x"|"y"|"z",swing:number,speed:number){const base=o.rotation[axis];o.userData.motion=(t:number)=>{o.rotation[axis]=base+swing*Math.sin(t*speed);};}
export function grid(n:number,cb:(i:number,x:number,z:number)=>void){const cols=Math.ceil(Math.sqrt(n));for(let i=0;i<n;i++)cb(i,(i%cols-(cols-1)/2),Math.floor(i/cols)-(Math.ceil(n/cols)-1)/2);}

