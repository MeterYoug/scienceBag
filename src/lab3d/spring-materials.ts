import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { paintedTexture } from "./stage";

export type Point = [number,number,number];
export const turn = Math.PI*2;
const library = new Map<string,T.MeshStandardMaterial>();
export function finish(color:string, kind:"matte"|"metal"|"wood"|"clear"|"water"|"paper"="matte") {
  const id=color+kind;
  const cached=library.get(id);
  if(cached)return cached;
  const transparent=kind==="clear"||kind==="water";
  const mat=new T.MeshStandardMaterial({color,metalness:kind==="metal"?.56:.02,roughness:transparent?.18:kind==="metal"?.29:.72,
    transparent,opacity:kind==="clear"?.095:kind==="water"?.24:1,depthWrite:!transparent,side:T.DoubleSide});
  if(transparent){
    mat.forceSinglePass=true;
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",[
        "float rimLight = pow(1.0 - abs(dot(normalize(normal),normalize(vViewPosition))), 2.4);",
        "diffuseColor.a = min(0.80,diffuseColor.a + rimLight * 0.42);",
        "outgoingLight = mix(outgoingLight, vec3(0.48,0.68,0.68), rimLight * 0.28);",
        "#include <opaque_fragment>"
      ].join("\n"));
    };
  }
  if(kind==="wood"||kind==="metal"||kind==="paper"){
    let seed=2851;
    const random=()=>(seed=seed*16807%2147483647)/2147483647;
    mat.map=paintedTexture(256,128,(g,w,h)=>{
      g.fillStyle="#faf7ef";g.fillRect(0,0,w,h);
      for(let i=0;i<(kind==="wood"?160:470);i++){
        const x=random()*w,y=random()*h;
        g.strokeStyle=kind==="wood"?"rgba(83,47,15,.19)":"rgba(68,65,57,.13)";
        g.lineWidth=.25+random()*.9; g.beginPath();g.moveTo(x,y);
        g.bezierCurveTo(x+9,y+1,x+23,y-2,x+(kind==="paper"?4:random()*130),y+random()*2);g.stroke();
      }
    });
  }
  library.set(id,mat);return mat;
}
export function mount<U extends T.Object3D>(p:T.Object3D,o:U,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o;}
export function node(p:T.Object3D,x=0,y=0,z=0){return mount(p,new T.Group(),x,y,z);}
export function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
  const o=mount(p,new T.Mesh(g,m),x,y,z);o.castShadow=!m.transparent;o.receiveShadow=!m.transparent;return o;
}
export function orb(p:T.Object3D,m:T.Material,at:Point,size:Point){
  const o=mesh(p,new T.SphereGeometry(1,24,14),m,...at);o.scale.set(...size);return o;
}
export function lathe(p:T.Object3D,profile:[number,number][],m:T.Material,x=0,y=0,z=0){
  return mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48),m,x,y,z);
}
export function wire(p:T.Object3D,points:Point[],r:number,m:T.Material){
  const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
  return mesh(p,new T.TubeGeometry(curve,Math.max(6,points.length*3),r,7,false),m);
}
export function block(p:T.Object3D,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){
  return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
}
export function surface(p:T.Object3D,rows:number,cols:number,point:(v:number,u:number)=>Point,m:T.Material){
  const vertices:number[]=[],indices:number[]=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    vertices.push(...point(j/rows,i/cols));
    const a=j*(cols+1)+i;
    if(j&&i)indices.push(a-cols-2,a-1,a,a-cols-2,a,a-cols-1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);geo.computeVertexNormals();return mesh(p,geo,m);
}
// Batch stationary parts of one specimen while keeping its selectable groups independent.
export function bake(p:T.Group){
  p.updateWorldMatrix(true,true);
  const inverse=p.matrixWorld.clone().invert(),sets=new Map<T.Material,T.BufferGeometry[]>();
  p.traverse(child=>{
    if(!(child instanceof T.Mesh)||Array.isArray(child.material))return;
    const geo=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();
    geo.deleteAttribute("uv");geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,child.matrixWorld));
    const set=sets.get(child.material)??[];set.push(geo);sets.set(child.material,set);
  });
  p.clear();
  for(const [mat,geos] of sets){
    const merged=mergeGeometries(geos)!;mesh(p,merged,mat);geos.forEach(g=>g.dispose());
  }
}
