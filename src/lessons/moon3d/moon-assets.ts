import * as THREE from "three";
import {createToonMaterial, paintedTexture, reducedMotion, solid, type LabStage} from "../../lab3d/stage";
import {reading} from "../../lab3d/hud";

export const tau = Math.PI * 2;
export const inkBlue = "#24365d", brass = "#dda94f", wood = "#aa7547";
export const nights = [
  {key:"day3", label:"初三", py:"chū sān", shape:"crescent", angle:.25*Math.PI},
  {key:"day8", label:"初八", py:"chū bā", shape:"half", angle:.5*Math.PI},
  {key:"day15", label:"十五", py:"shí wǔ", shape:"full", angle:Math.PI},
  {key:"day22", label:"二十二", py:"èr shí èr", shape:"waning", angle:1.5*Math.PI}
] as const;
export type Phase = typeof nights[number]["shape"];

export function ease(from: number, to: number, dt: number, rate = 7) {
  return reducedMotion.matches ? to : THREE.MathUtils.damp(from, to, rate, dt);
}
export function group(parent: THREE.Object3D, x=0, y=0, z=0) {
  const obj = new THREE.Group();
  parent.add(obj);
  obj.position.set(x,y,z);
  return obj;
}
const materials = new Map<string, THREE.MeshToonMaterial>();
export function toon(color: string) {
  let mat = materials.get(color);
  if (!mat) { mat = createToonMaterial(color); materials.set(color,mat); }
  return mat;
}
export function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: string | THREE.Material | THREE.Material[],
  x=0,y=0,z=0, outline=false) {
  const mesh = solid(geometry, typeof material === "string" ? toon(material) : material, outline);
  mesh.position.set(x,y,z); parent.add(mesh);
  return mesh;
}
export function box(parent: THREE.Object3D, w:number,h:number,d:number, color:string | THREE.Material, x=0,y=0,z=0, outline=true) {
  return part(parent,new THREE.BoxGeometry(w,h,d),color,x,y,z,outline);
}
export function peg(parent: THREE.Object3D, top:number,bottom:number,height:number, color:string | THREE.Material, x=0,y=0,z=0) {
  return part(parent,new THREE.CylinderGeometry(top,bottom,height,32),color,x,y,z);
}
export function ball(parent: THREE.Object3D, radius:number, color:string | THREE.Material, x=0,y=0,z=0) {
  return part(parent,new THREE.SphereGeometry(radius,32,20),color,x,y,z);
}
export function rim(parent: THREE.Object3D, radius:number,tube:number,color:string,x=0,y=0,z=0) {
  return part(parent,new THREE.TorusGeometry(radius,tube,8,72),color,x,y,z);
}
export function random(seed: number) {
  return () => { seed = seed*16807%2147483647; return (seed-1)/2147483646; };
}
export function stars(g: CanvasRenderingContext2D, w:number, h:number, n:number, seed=172) {
  const rnd=random(seed);
  for (let i=0;i<n;i++) {
    const x=rnd()*w, y=rnd()*h, r=1+rnd()*2.8;
    g.fillStyle="rgba(255,235,177,"+(.28+rnd()*.62)+")";
    g.beginPath();
    if (i%5) g.arc(x,y,r*.69,0,tau);
    else {
      g.moveTo(x,y-r*1.9); g.lineTo(x+r*.32,y-r*.3); g.lineTo(x+r*1.45,y);
      g.lineTo(x+r*.32,y+r*.3); g.lineTo(x,y+r*1.9); g.lineTo(x-r*.32,y+r*.3);
      g.lineTo(x-r*1.45,y); g.lineTo(x-r*.32,y-r*.3); g.closePath();
    }
    g.fill();
  }
}
export function buildStarField(parent: THREE.Object3D, width:number,height:number, count:number) {
  const rnd=random(321), positions=[];
  for (let i=0;i<count;i++) positions.push((rnd()-.5)*width,(rnd()-.5)*height,rnd()*.09);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  const sprite=paintedTexture(48,48,g=>{
    g.fillStyle="white"; g.beginPath(); g.moveTo(24,1); g.quadraticCurveTo(26,21,46,24);
    g.quadraticCurveTo(27,26,24,47); g.quadraticCurveTo(21,27,2,24); g.quadraticCurveTo(21,22,24,1); g.fill();
  });
  const mat=new THREE.PointsMaterial({map:sprite,color:"#fff2ba",size:.097,transparent:true,depthWrite:false});
  const points=new THREE.Points(geometry,mat);
  parent.add(points);
  return points;
}

let lunarTexture: THREE.CanvasTexture | undefined;
function moonSurface() {
  return lunarTexture ??= paintedTexture(512,256,(g,w,h)=>{
    const rnd=random(889);
    g.fillStyle="#f4eed6"; g.fillRect(0,0,w,h);
    // Wrap features across the seam of the equirectangular lunar surface.
    for (let i=0;i<108;i++) {
      const maria=i<16, x=rnd()*w, y=10+rnd()*(h-20), r=maria?11+rnd()*27:1.4+rnd()**2*11;
      const rx=r*(maria?1.6:1.12), ry=r*(maria?.68:.9);
      for (const offset of [-w,0,w]) {
        g.beginPath(); g.ellipse(x+offset,y,rx,ry,.15,0,tau);
        g.fillStyle=maria?"rgba(174,173,156,.32)":"#fcf6dd"; g.fill();
        if (!maria) {
          g.beginPath(); g.ellipse(x+offset-.8,y-1,rx*.81,ry*.80,.15,0,tau);
          g.fillStyle="#b8af98"; g.fill();
          g.beginPath(); g.ellipse(x+offset+.2,y+.1,rx*.61,ry*.57,.15,0,tau);
          g.fillStyle="#cec5ab"; g.fill();
        }
      }
    }
  });
}
export function buildMoonSphere(parent: THREE.Object3D, radius:number, towardsSun = new THREE.Vector3(1,0,0)) {
  const material = new THREE.ShaderMaterial({
    uniforms:{surface:{value:moonSurface()},sunDirection:{value:towardsSun.clone().normalize()}},
    vertexShader:`varying vec2 texCoord; varying vec3 worldNormal;
      void main() { texCoord=uv; worldNormal=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`uniform sampler2D surface; uniform vec3 sunDirection;
      varying vec2 texCoord; varying vec3 worldNormal;
      void main() {
        float incidence=dot(normalize(worldNormal),sunDirection);
        float band=floor(clamp(incidence,0.0,0.999)*4.0)/3.0;
        float day=smoothstep(-0.018,0.022,incidence);
        vec3 lit=mix(vec3(.64,.63,.59),vec3(1.06,1.04,.98),band);
        vec3 color=texture2D(surface,texCoord).rgb * mix(vec3(.052,.068,.12),lit,day);
        gl_FragColor=vec4(color,1.0);
        #include <colorspace_fragment>
      }`
  });
  return part(parent,new THREE.SphereGeometry(radius,48,32),material);
}

// The cosine of the elongation gives the projected terminator's horizontal radius.
export function paintPhase(g:CanvasRenderingContext2D, angle:number, x:number,y:number,r:number, dark=true) {
  const a=THREE.MathUtils.euclideanModulo(angle,tau), right=a<=Math.PI;
  g.save(); g.translate(x,y);
  if (dark) {
    g.fillStyle="#304268"; g.beginPath(); g.arc(0,0,r,0,tau); g.fill();
    g.strokeStyle="#64708a"; g.lineWidth=1.4; g.stroke();
  }
  if (!right) g.scale(-1,1);
  g.beginPath(); g.arc(0,0,r,-Math.PI/2,Math.PI/2);
  const terminator=Math.cos(a);
  if (Math.abs(terminator)<.0001) g.lineTo(0,-r);
  else g.ellipse(0,0,Math.abs(terminator)*r,r,0,Math.PI/2,-Math.PI/2,terminator>0);
  g.closePath(); g.clip();
  if (!right) g.scale(-1,1);
  g.drawImage(moonSurface().image,68,19,226,226,-r,-r,r*2,r*2);
  const grad=g.createRadialGradient(r*.19,-r*.26,r*.05,0,0,r);
  grad.addColorStop(0,"rgba(255,252,224,.20)"); grad.addColorStop(.8,"rgba(234,211,152,.06)"); grad.addColorStop(1,"rgba(182,153,105,.28)");
  g.fillStyle=grad; g.fillRect(-r,-r,r*2,r*2); g.restore();
}
export const phaseAngle = (phase:string) => nights.find(n=>n.shape===phase)?.angle ?? Math.PI;

type Painter=(g:CanvasRenderingContext2D,w:number,h:number)=>void;
export function panel(parent:THREE.Object3D, width:number,height:number, edge:string, painter:Painter) {
  const frame=group(parent);
  box(frame,width,height,.13,edge);
  const w=512,h=Math.round(512*height/width), texture=paintedTexture(w,h,painter);
  const face=part(frame,new THREE.PlaneGeometry(width-.10,height-.10),new THREE.MeshBasicMaterial({map:texture}),0,0,.071);
  face.castShadow=false;
  return {frame, repaint(paint:Painter) {
    const g=texture.image.getContext("2d")!;
    g.clearRect(0,0,w,h); paint(g,w,h); texture.needsUpdate=true;
  }};
}
export function starPaper(g:CanvasRenderingContext2D,w:number,h:number) {
  const grad=g.createLinearGradient(0,0,w,h);
  grad.addColorStop(0,"#293e68"); grad.addColorStop(.65,"#172643"); grad.addColorStop(1,"#233655");
  g.fillStyle=grad; g.fillRect(0,0,w,h); stars(g,w,h,75);
  g.strokeStyle="#bca572"; g.lineWidth=2; g.strokeRect(10,10,w-20,h-20);
}
export function inscription(g:CanvasRenderingContext2D, text:string, x:number,y:number, size:number,color:string, maxWidth?:number) {
  g.fillStyle=color; g.textAlign="center"; g.textBaseline="middle";
  g.font="bold "+size+'px "Microsoft YaHei", sans-serif'; g.fillText(text,x,y,maxWidth);
}
export function plaque(g:CanvasRenderingContext2D, w:number,h:number, title:string) {
  g.fillStyle="#f4e4bf"; g.beginPath(); g.roundRect(w*.095,h*.78,w*.81,h*.148,12); g.fill();
  inscription(g,title,w/2,h*.854,Math.min(33,w*.083),"#2a3b56",w*.76);
}
export function buildMoonDisc(parent:THREE.Object3D,phase:Phase,radius:number) {
  const disc=group(parent);
  const face=paintedTexture(256,256,(g,w,h)=>{
    starPaper(g,w,h); paintPhase(g,phaseAngle(phase),128,128,97);
  });
  peg(disc,radius,radius*1.06,.14,brass);
  const top=part(disc,new THREE.CircleGeometry(radius*.93,48),new THREE.MeshBasicMaterial({map:face}),0,.073);
  top.rotation.x=-Math.PI/2;
  return disc;
}

export function createWorld(stage:LabStage) {
  const objects=new Map<THREE.Object3D,string>(), layer=document.getElementById("labels")!;
  const tags:{el:HTMLElement; obj:THREE.Object3D; offset:THREE.Vector3; visible:()=>boolean}[]=[];
  const point=new THREE.Vector3();
  function label(obj:THREE.Object3D, text:string,py:string, x:number,y:number,z:number, visible=()=>true) {
    const el=document.createElement("span"); el.className="astro-tag"; el.innerHTML=reading(text,py);
    layer.append(el); tags.push({el,obj,offset:new THREE.Vector3(x,y,z),visible}); return el;
  }
  return {stage, objects, label, pick(obj:THREE.Object3D,key:string) { obj.name ||= key; objects.set(obj,key); },
    projectLabels() {
      for (const tag of tags) {
        tag.el.hidden=!tag.visible(); if (tag.el.hidden) continue;
        const pos=stage.projectToScreen(tag.obj.localToWorld(point.copy(tag.offset)));
        tag.el.style.left=pos.x+"px"; tag.el.style.top=pos.y+"px";
      }
    }};
}
export type MoonWorld = ReturnType<typeof createWorld>;
