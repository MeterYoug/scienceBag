import * as T from "three";
import {paintedTexture} from "./stage";

type Point = [number, number, number];
type Section = [x:number, y:number, height:number, width:number];
const tau = 2 * Math.PI;
const ball = new T.SphereGeometry(1,32,22);
const paints = new Map<string,T.MeshStandardMaterial>();
function paint(color:string, gloss=.7) {
  const key=color+gloss;
  if (!paints.has(key)) paints.set(key,new T.MeshStandardMaterial({color,roughness:gloss,side:T.DoubleSide}));
  return paints.get(key)!;
}
function mesh(parent:T.Object3D, geo:T.BufferGeometry, mat:T.Material|string, x=0,y=0,z=0) {
  const m=new T.Mesh(geo,typeof mat==="string"?paint(mat):mat);
  parent.add(m); m.position.set(x,y,z); m.castShadow=m.receiveShadow=true; return m;
}
function oval(parent:T.Object3D, color:T.Material|string, at:Point, size:Point) {
  const m=mesh(parent,ball,color,...at); m.scale.set(...size); return m;
}
function group(parent:T.Object3D,x=0,y=0,z=0) {
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
function stroke(parent:T.Object3D, points:Point[], radius:number, color:string) {
  return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(8,points.length*3),radius,7,false),color);
}
// Two smooth longitudinal profiles define the silhouette and the cross-section independently.
export function sculpt(parent:T.Object3D, sections:Section[], surface:T.Material|string) {
  const flank=new T.CatmullRomCurve3(sections.map(([x,y,h])=>new T.Vector3(x,y,h)));
  const breadth=new T.CatmullRomCurve3(sections.map(([x,,h,w])=>new T.Vector3(x,h,w)));
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let i=0;i<=44;i++) {
    const p=flank.getPoint(i/44),width=Math.max(.001,breadth.getPoint(i/44).z);
    for(let j=0;j<=40;j++) {
      const a=tau*j/40;
      vertices.push(p.x,p.y+Math.cos(a)*Math.max(.001,p.z),Math.sin(a)*width);
      uv.push(i/44,1-j/40);
      if(i&&j){const k=i*41+j;indices.push(k-42,k-41,k,k-42,k,k-1);}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  return mesh(parent,geo,surface);
}
const textures = new Map<string,T.MeshStandardMaterial>();
function skin(kind:"scale"|"feather"|"fur"|"frog") {
  const cached=textures.get(kind);if(cached)return cached;
  let seed=351;
  const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const map=paintedTexture(512,256,(g,w,h)=>{
    const gradient=g.createLinearGradient(0,0,0,h);
    const tones={scale:["#556657","#e6e2c9","#556657"],feather:["#71523d","#96704a","#dcc8a1"],
      fur:["#dcd3c4","#efe7d9","#fcf5e8"],frog:["#536042","#809451","#c9ca90"]}[kind];
    for(const [n,c] of tones.entries())gradient.addColorStop(n/2,c);
    g.fillStyle=gradient;g.fillRect(0,0,w,h);
    if(kind==="scale") {
      for(let row=0;row<24;row++)for(let col=-1;col<29;col++){
        const x=col*19+(row%2)*9,y=row*12;if(x<114+10*Math.cos(y/42))continue;g.beginPath();g.ellipse(x,y,11,7,-.1,-1.2,1.3);
        g.strokeStyle="rgba(53,67,49,.46)";g.lineWidth=1.7;g.stroke();g.translate(-1.8,0);
        g.strokeStyle="rgba(250,244,213,.48)";g.lineWidth=1;g.stroke();g.translate(1.8,0);
      }
    }else for(let i=0;i<(kind==="frog"?160:3400);i++){
      const x=random()*w,y=random()*h;
      g.strokeStyle=i%3?"rgba(60,43,26,.15)":"rgba(255,248,219,.50)";g.lineWidth=.6+random();
      if(kind==="frog"){g.fillStyle="rgba(57,66,36,.42)";g.beginPath();g.ellipse(x,y,1+8*random(),1+4*random(),random()*3,0,tau);g.fill();}
      else {g.beginPath();g.moveTo(x,y);g.lineTo(x+8+random()*6,y+random()*5);g.stroke();}
    }
  });
  const mat=new T.MeshStandardMaterial({map,roughness:kind==="scale"?.46:.82,side:T.DoubleSide});
  textures.set(kind,mat);return mat;
}
export const rabbitFur=()=>skin("fur");
function eye(parent:T.Object3D,at:Point,r:number,side:number) {
  oval(parent,paint("#241e19",.22),at,[r,r*.94,r*.58]);
  oval(parent,"#fff5d8",[at[0]-r*.25,at[1]+r*.32,at[2]+side*r*.49],[r*.22,r*.21,r*.11]);
}
function fin(parent:T.Object3D,points:[number,number][],color:string,z=0) {
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return mesh(parent,new T.ExtrudeGeometry(shape,{depth:.019,bevelEnabled:true,bevelSegments:2,bevelThickness:.012,bevelSize:.01}),color,0,0,z);
}
export function carp() {
  const root=new T.Group(),body=group(root,0,.83,0);
  sculpt(body,[[-1.32,-.02,.016,.018],[-1.19,.02,.19,.17],[-.92,.07,.37,.28],[-.50,.12,.51,.37],[.05,.13,.55,.39],[.52,.09,.42,.31],[.95,.035,.19,.15],[1.15,.025,.12,.087],[1.23,.02,.07,.05]],skin("scale"));
  const tail=group(body,1.13,.025,0);tail.name="fins";
  fin(tail,[[0,.12],[.24,.25],[.59,.39],[.49,.15],[.34,0],[.55,-.36],[.26,-.26],[0,-.11]],"#998c70");
  for(let n=-3;n<=3;n++)stroke(tail,[[.02,n*.026,.025],[.23,n*.061,.026],[.33+Math.abs(n)*.054,n*.103,.026]],.008,"#726f59");
  fin(body,[[-.60,.49],[-.32,.90],[-.21,.88],[.05,.78],[.35,.66],[.60,.52],[.66,.37]],"#909378");
  for(let n=0;n<9;n++){
    const x=-.48+n*.111,y=.51-.11*Math.max(0,x);
    stroke(body,[[x,y,.017],[x+.056,y+.093,.019],[x+.14,.864-n*.042,.020]],.008,"#777b65");
  }
  fin(body,[[.29,-.32],[.67,-.51],[.67,-.27]],"#a89a78");
  for(const s of [-1,1]){
    const flap=fin(body,[[-.60,-.02],[-.27,-.095],[-.17,-.36],[-.43,-.28]],"#b29d7b",s*.315);
    flap.rotation.x=s*.40;
    const pelvic=fin(body,[[-.07,-.26],[.06,-.54],[.24,-.59],[.17,-.31]],"#b4aa88",s*.21);
    pelvic.rotation.x=s*.17;
    oval(body,"#b7a16c",[-.98,.18,s*.26],[.091,.085,.045]);
    eye(body,[-1.00,.18,s*.291],.065,s);
    stroke(body,[[-1.306,-.024,s*.028],[-1.24,-.045,s*.10],[-1.14,-.053,s*.185]],.011,"#645c4a");
    stroke(body,[[-.73,.33,s*.21],[-.64,.13,s*.341],[-.69,-.13,s*.305],[-.82,-.21,s*.23]],.014,"#687465");
  }
  return {root,observe(f:number){
    body.position.set(.74-1.48*f,.83,.38*Math.sin(Math.PI*f));body.rotation.y=.64*Math.cos(Math.PI*f);
    tail.rotation.y=.48*Math.sin(f*4*Math.PI);
  },animate(t:number){tail.rotation.y=Math.sin(t*4)*.39;body.rotation.y=.13*Math.sin(t*2);body.position.y=.82+.047*Math.sin(t*2);}};
}
export function snail() {
  const root=new T.Group(),flesh=paint("#a9916a",.58);
  sculpt(root,[[-1.23,.54,.035,.04],[-1.08,.50,.17,.19],[-.84,.36,.19,.24],[-.43,.19,.16,.30],[.13,.16,.14,.31],[.76,.12,.105,.23],[1.24,.075,.042,.09],[1.39,.065,.01,.01]],flesh).name="foot";
  const shell=group(root,.15,.83,0);
  // Sweep one widening whorl around the shell axis. The last whorl ends in an open lip beside the head.
  const pos:number[]=[],uv:number[]=[],indices:number[]=[],colors:number[]=[];
  const amber=new T.Color("#d2ac77"), umber=new T.Color("#6e4f33");
  const turns=208,sides=52;
  for(let i=0;i<=turns;i++){
    const u=i/turns,a=(u-1)*Math.PI*7.5+3.78,k=Math.exp((u-1)*3.47);
    const grooving=1+.015*Math.sin(u*840)+.007*Math.cos(u*1150);
    for(let j=0;j<=sides;j++){
      const b=j*tau/sides,r=k*(.54+.407*Math.cos(b)*grooving);
      pos.push(r*Math.cos(a),r*Math.sin(a),.55*(1-k)+.49*k*Math.sin(b)*grooving);
      uv.push(u,j/sides);
      const band=Math.max(0,Math.cos(6*b+.36*Math.sin(a*1.7)+.12*Math.sin(u*265)))**2;
      const color=amber.clone().lerp(umber,.16+.49*band+.11*Math.cos(u*350));colors.push(color.r,color.g,color.b);
      if(i&&j){const n=i*(sides+1)+j;indices.push(n-sides-2,n-1,n,n-sides-2,n,n-sides-1);}
    }
  }
  const geometry=new T.BufferGeometry();geometry.setIndex(indices);geometry.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const mottling=paintedTexture(768,256,(g,w,h)=>{
    g.fillStyle="#f5e9cc";g.fillRect(0,0,w,h);let seed=771;
    const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
    for(let i=0;i<8000;i++){
      const x=rand()*w,y=rand()*h;
      g.fillStyle=i%4?"rgba(91,58,39,.24)":"rgba(255,244,212,.64)";
      g.fillRect(x,y,.6+rand()*2,.8+rand()*6);
    }
  });
  mesh(shell,geometry,new T.MeshStandardMaterial({map:mottling,vertexColors:true,roughness:.61,side:T.DoubleSide}));
  const rim:Point[]=[];
  for(let j=0;j<=sides;j++){const k=(turns*(sides+1)+j)*3;rim.push([pos[k],pos[k+1],pos[k+2]]);}
  stroke(shell,rim,.022,"#e5c39a");
  const head=group(root,-1.01,.57,0);
  for(const s of [-1,1]){
    stroke(head,[[0,0,s*.11],[-.16,.21,s*.16],[-.28,.41,s*.27]],.032,"#9c8969");
    eye(head,[-.28,.42,s*.27],.053,s);
    stroke(head,[[-.07,-.07,s*.095],[-.20,-.02,s*.24],[-.27,.02,s*.30]],.019,"#ad9874");
  }
  return {root,observe(f:number){
    root.position.x=.70-1.40*f;head.rotation.x=.10*Math.sin(4*Math.PI*f);shell.rotation.z=.035*Math.sin(4*Math.PI*f);
  },animate(t:number){head.rotation.x=Math.sin(t*2)*.10;shell.rotation.z=.028*Math.sin(t*1.6);}};
}
export function butterfly() {
  const root=new T.Group(),wings:T.Group[]=[];
  const thorax=group(root,0,.77,0);
  oval(thorax,"#46382c",[-.03,0,0],[.22,.116,.12]);
  oval(thorax,"#4e402f",[.33,-.015,0],[.32,.068,.078]);
  oval(thorax,"#48382b",[-.27,.035,0],[.125,.13,.135]);
  for(const s of [-1,1]){
    const wing=group(thorax);wing.name="pattern";wings.push(wing);
    for(const fore of [true,false]){
      // The two wings have separate outlines and hinges; veins fan out from the base.
      const outline=new T.Shape();
      if(fore){outline.moveTo(-.13,0);outline.bezierCurveTo(-.34,.38,-.83,1.24,-.69,1.42);outline.bezierCurveTo(-.45,1.55,.32,1.20,.40,.85);outline.bezierCurveTo(.39,.55,.08,.21,-.13,0);}
      else{
        outline.moveTo(.05,.05);outline.bezierCurveTo(.54,.08,.72,.26,.81,.38);
        outline.quadraticCurveTo(.72,.47,.92,.53);outline.quadraticCurveTo(.83,.59,.94,.63);
        outline.lineTo(1.20,.70);outline.quadraticCurveTo(1.22,.74,.93,.72);
        outline.quadraticCurveTo(.79,.75,.86,.86);outline.quadraticCurveTo(.72,.85,.73,.98);
        outline.quadraticCurveTo(.58,.94,.56,1.08);outline.bezierCurveTo(.34,1.17,.18,.94,.05,.05);
      }
      const panel=group(wing);
      panel.rotation.x=s*(Math.PI/2+(fore?-.04:.06));panel.position.y=fore?.019:0;
      const geo=new T.ShapeGeometry(outline,28);
      geo.computeBoundingBox();
      const bounds=geo.boundingBox!,size=bounds.getSize(new T.Vector3()),pos=geo.attributes.position;
      for(let i=0;i<pos.count;i++)geo.attributes.uv.setXY(i,(pos.getX(i)-bounds.min.x)/size.x,(pos.getY(i)-bounds.min.y)/size.y);
      const pattern=paintedTexture(320,320,(g,w,h)=>{
        g.fillStyle="#433b31";g.fillRect(0,0,w,h);
        g.setTransform(w/size.x,0,0,-h/size.y,-bounds.min.x*w/size.x,bounds.max.y*h/size.y);
        const draw=(x:number,y:number,rx:number,ry:number,tilt:number,color:string)=>{
          g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,tilt,0,tau);g.fill();
        };
        g.save();g.scale(.84,.89);g.fillStyle="#eac96e";g.beginPath();
        outline.getPoints(56).forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fill();g.restore();
        const arcs=fore?[[-.65,1.32],[-.37,1.34],[-.05,1.24],[.22,1.04]]:[[.70,.47],[.80,.65],[.65,.89],[.43,1.03]];
        for(const [x,y] of arcs){
          g.beginPath();g.moveTo(0,.03);g.quadraticCurveTo(x*.47,y*.61,x,y);
          g.strokeStyle="#625034";g.lineWidth=.014;g.stroke();draw(x,y,.034,.052,.19,"#f3dea4");
        }
        if(fore)for(let n=0;n<3;n++)draw(-.28-.106*n,.54+.28*n,.116,.040,.22,"#4a3d29");
        else{
          draw(.72,.45,.065,.047,-.2,"#c77b38");
          for(let n=0;n<4;n++)draw(.78-.057*n,.59+.103*n,.043,.03,.32,"#8296a1");
        }
      });
      mesh(panel,geo,new T.MeshStandardMaterial({map:pattern,side:T.DoubleSide,roughness:.94}));

    }
    stroke(thorax,[[-.29,.11,s*.05],[-.48,.23,s*.12],[-.59,.25,s*.23]],.012,"#423427").name="antennae";
    oval(thorax,"#453a2f",[-.59,.25,s*.23],[.035,.025,.019]);
    for(let n=0;n<3;n++)stroke(thorax,[[-.12+n*.095,-.055,s*.055],[-.26+n*.15,-.15,s*.14],[-.26+n*.16,-.23,s*.27]],.012,"#594834");
  }
  root.rotation.y=-.62;
  return {root,observe(f:number){
    const landing=T.MathUtils.smoothstep(f,0,.66),fold=T.MathUtils.smoothstep(f,.60,1);
    thorax.position.set(.53*(1-landing),.24+.56*(1-landing),0);
    wings.forEach((w,i)=>{w.rotation.x=(i===0?1:-1)*(.42+.45*Math.sin(f*24)*(1-fold)+.97*fold);});
  },animate(t:number){wings.forEach((w,i)=>w.rotation.x=(i===0?1:-1)*(-.46+.39*Math.sin(t*4)));}};
}
export function barnOwl(){
  const root=new T.Group(),body=group(root,0,.83,0),head=group(root,0,1.44,.08);
  oval(body,skin("feather"),[0,0,0],[.39,.63,.34]);
  oval(body,"#e5d9bd",[0,-.02,.117],[.343,.55,.265]);
  for(const s of [-1,1]){
    const wing=oval(body,skin("feather"),[s*.284,-.052,-.015],[.147,.556,.26]);wing.rotation.z=s*.14;
    const tail=oval(body,skin("feather"),[s*.115,-.45,-.10],[.12,.30,.10]);tail.rotation.x=.33;
    for(let i=0;i<14;i++){
      const y=.34-(i%7)*.097;
      oval(body,i%3?"#685b49":"#d6bb9b",[s*(.29+(i%3)*.028),y,.198-(i%2)*.038],[.018,.026,.013]);
    }
    stroke(root,[[s*.15,.43,0],[s*.141,.21,.019],[s*.15,.115,.092]],.039,"#aa9680");
    for(const k of [-1,0,1])stroke(root,[[s*.15,.115,.08],[s*.15+k*.05,.075,.154],[s*.15+k*.072,.045,.202]],.014,"#897463");
  }
  oval(head,"#a78a68",[0,0,0],[.422,.382,.284]);
  const mask=new T.Shape();mask.moveTo(0,-.33);mask.bezierCurveTo(-.19,-.22,-.43,-.026,-.345,.163);
  mask.bezierCurveTo(-.30,.315,-.11,.31,0,.178);mask.bezierCurveTo(.11,.31,.30,.315,.345,.163);
  mask.bezierCurveTo(.43,-.026,.19,-.22,0,-.33);
  const outline=mask.getPoints(24),points:number[]=[],tints:number[]=[],triangles:number[]=[];
  const cream=new T.Color("#f6ebd6"),rim=new T.Color("#ac9276");
  for(let ring=0;ring<=14;ring++){
    const r=ring/14;
    for(let j=0;j<outline.length;j++){
      const {x,y}=outline[j];
      const skull=.284*Math.sqrt(Math.max(.01,1-(x*r/.422)**2-((y*r+.016)/.382)**2));
      const z=skull+.013+.009*(1-r*r);
      points.push(x*r,y*r+.016,z);
      const c=cream.clone().lerp(rim,.6*r**6+.09*r*Math.sin(j*1.8)**2);tints.push(c.r,c.g,c.b);
      if(ring&&j){const n=ring*outline.length+j;triangles.push(n-1,n,n-outline.length,n-1,n-outline.length,n-outline.length-1);}
    }
  }
  const disc=new T.BufferGeometry();disc.setIndex(triangles);disc.setAttribute("position",new T.Float32BufferAttribute(points,3));
  disc.setAttribute("color",new T.Float32BufferAttribute(tints,3));disc.computeVertexNormals();
  mesh(head,disc,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93}));
  for(const s of [-1,1]) eye(head,[s*.153,.045,.288],.065,1);
  const beak=mesh(head,new T.ConeGeometry(.055,.152,12),"#a49178",0,-.067,.304);beak.rotation.z=Math.PI;
  return {root,animate(t:number){head.rotation.y=.24*Math.sin(t*1.1);head.rotation.z=.049*Math.sin(t*1.7);}};
}
export function bird() {
  const root=new T.Group(),body=group(root,0,.70,0), plumage=skin("feather");
  sculpt(body,[[-.67,.19,.07,.07],[-.49,.18,.35,.27],[-.23,.13,.45,.36],[.12,.11,.42,.34],[.53,.03,.27,.26],[.81,-.03,.10,.16]],plumage);
  const head=group(body,-.42,.52,0);
  const face=paintedTexture(384,192,(g,w,h)=>{
    g.fillStyle="#95613f";g.fillRect(0,0,w,h);
    for(const side of [-1,1]){
      g.save();g.translate(0,h/2);g.scale(1,side);g.fillStyle="#ded2b8";
      g.beginPath();g.moveTo(0,-h*.24);g.bezierCurveTo(w*.30,-h*.38,w*.43,-h*.27,w*.69,-h*.24);
      g.bezierCurveTo(w*.88,-h*.24,w*.87,-h*.12,w*.78,0);g.lineTo(0,0);g.fill();
      g.fillStyle="#4c4035";g.beginPath();g.ellipse(.51*w,-.215*h,.095*w,.048*h,-.10,0,tau);g.fill();
      g.fillStyle="#443a2f";g.beginPath();g.moveTo(0,-.20*h);g.quadraticCurveTo(.28*w,-.11*h,.40*w,0);g.lineTo(0,0);g.fill();
      g.restore();
    }
  });
  sculpt(head,[[-.335,-.03,.044,.08],[-.27,.005,.17,.18],[-.14,.023,.252,.255],[.036,.038,.284,.28],[.22,.013,.239,.23],[.32,-.01,.155,.15],[.36,-.032,.033,.04]],new T.MeshStandardMaterial({map:face,roughness:.9}));

  for(const s of [-1,1]){
    const wing=oval(body,plumage,[.22,.15,s*.24],[.62,.25,.14]);wing.name="feather";wing.rotation.z=-.25;
    for(let n=0;n<5;n++){
      const feather=sculpt(body,[[-.21,0,.008,.009],[-.08,.01,.056,.027],[.12,.007,.058,.029],[.31,-.01,.037,.017],[.49,-.04,.005,.005]],n%2?"#877052":"#65543f");
      feather.position.set(.44+n*.032,.21-n*.054,s*(.337-n*.012));feather.rotation.z=-.18;
    }
    eye(head,[-.20,.064,s*.222],.044,s);
    const leg:Point=[-.14,.40,s*.145];
    stroke(root,[leg,[-.13,.22,s*.16],[-.18,.11,s*.16]],.025,"#a58167");
    for(const k of [-1,0,1])stroke(root,[[-.18,.11,s*.16],[-.29,.087,s*.16+k*.05],[-.37,.075,s*.16+k*.078]],.014,"#947861");
    const tail=oval(body,"#675341",[.83,-.055,s*.09],[.43,.063,.088]);tail.rotation.z=-.11;
  }
  sculpt(head,[[-.56,-.07,.004,.005],[-.43,-.012,.052,.065],[-.27,-.006,.081,.082]],"#514437").name="beak";

  return {root,observe(f:number){head.rotation.y=-.48*f;head.rotation.z=0;},animate(t:number){head.rotation.y=.21*Math.sin(t*1.3);head.rotation.z=.05*Math.sin(t*2.1);}};
}
export function frog() {
  const root=new T.Group(),body=group(root);
  sculpt(body,[[-.83,.34,.04,.07],[-.59,.37,.18,.30],[-.28,.34,.26,.37],[.23,.30,.26,.38],[.60,.27,.15,.23],[.72,.24,.045,.08]],skin("frog"));
  for(const s of [-1,1]){
    oval(body,"#81945c",[-.45,.52,s*.223],[.144,.14,.115]);
    oval(body,"#bea766",[-.47,.55,s*.31],[.088,.083,.047]);
    oval(body,"#302e23",[-.47,.55,s*.348],[.064,.023,.015]);
    stroke(body,[[-.79,.34,s*.11],[-.66,.317,s*.26],[-.46,.30,s*.315]],.009,"#68714c");
    const thigh=oval(body,skin("frog"),[.32,.23,s*.305],[.39,.195,.18]);thigh.rotation.z=.13;
    stroke(body,[[.53,.21,s*.35],[.62,.13,s*.49],[.27,.08,s*.52],[.05,.066,s*.47]],.068,"#83905a");
    stroke(body,[[-.32,.29,s*.26],[-.16,.14,s*.40],[-.47,.062,s*.42]],.045,"#8e9d69");
    for(const k of [-1,0,1])stroke(body,[[-.47,.062,s*.42],[-.55,.044,s*.43+k*.05],[-.64,.035,s*.43+k*.086]],.015,"#a5ab76");
  }
  return root;
}
export function pupil(raising=false) {
  const root=new T.Group();
  for(const s of [-1,1]){
    oval(root,"#394d51",[s*.105,.25,0],[.09,.24,.103]);
    oval(root,"#d9ccb2",[s*.11,.072,-.05],[.113,.074,.17]);
  }
  const shirt=sculpt(root,[[.38,0,.14,.12],[.42,0,.165,.143],[.57,0,.156,.127],[.68,0,.18,.139],[.726,0,.19,.14],[.773,0,.104,.094]],"#638486");
  shirt.rotation.z=Math.PI/2;
  oval(root,"#d2a682",[0,.787,0],[.081,.092,.084]);
  for(const s of [-1,1])stroke(root,[[s*.09,.757,-.045],[s*.072,.714,-.111],[0,.695,-.127]],.014,"#e6e4ce");
  const arms:T.Group[]=[];
  for(const s of [-1,1]){
    const arm=group(root,s*.177,.71,0);arms.push(arm);
    stroke(arm,[[0,0,0],[s*.071,-.13,.008],[s*.087,-.23,-.045]],.056,"#6c9392");
    oval(arm,"#cfa17e",[s*.085,-.24,-.044],[.056,.071,.055]);
  }
  oval(root,"#dcb38f",[0,.956,0],[.178,.203,.158]);
  oval(root,"#493e34",[0,1.035,.027],[.185,.146,.16]);
  for(const s of [-1,1])oval(root,"#423831",[s*.065,.965,-.141],[.018,.021,.012]);
  oval(root,"#c99d7f",[0,.927,-.157],[.031,.037,.031]);
  return {root,animate(t:number){if(raising)arms.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*(1.75+.51*Math.sin(t*2)));}};
}
export function plum(openness:number) {
  const root=new T.Group(),petals:T.Group[]=[],buds:T.Mesh[]=[],centers:T.Group[]=[];
  stroke(root,[[-1.36,.10,.02],[-.70,.46,.04],[.03,.77,-.05],[.66,1.06,0],[1.31,1.22,-.07]],.064,"#695043");
  const petalSurface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86});
  for(const [x,y,z,n] of [[-.64,.48,0,0],[-.12,.72,.03,1],[.38,.94,-.01,2],[.83,1.10,0,3]]){
    const bloom=group(root,x,y+.13,z+.08);bloom.rotation.x=.59+n*.09;
    stroke(root,[[x-.05,y,0],[x+.016,y+.09,.08],[x,y+.14,z+.08]],.029,"#714d3b");
    const size=.67+.083*n; bloom.scale.setScalar(size);
    for(let i=0;i<5;i++){
      const turn=group(bloom);turn.rotation.y=i*tau/5+.087*n;
      const petal=group(turn,0,.035,.045);petals.push(petal);
      // Grow a thin, cupped blade from a narrow base to a broad rounded petal.
      const vertices:number[]=[],colors:number[]=[],indices:number[]=[];
      const base=new T.Color("#c38792"),tip=new T.Color(i%2?"#f5dfdb":"#fae8df");
      for(let row=0;row<=16;row++){
        const u=row/16,width=.148*Math.sin(Math.PI*u)**.61*(.53+.77*u);
        for(let col=0;col<=8;col++){
          const across=col/4-1,fold=.073*Math.sin(Math.PI*u)+.060*across**2*u-.033*u*u;
          vertices.push(across*width,.36*u,fold);
          const c=base.clone().lerp(tip,Math.min(1,.14+u*1.4+.065*Math.abs(across)));
          colors.push(c.r,c.g,c.b);
          if(row&&col){const n=row*9+col;indices.push(n-10,n-9,n,n-10,n,n-1);}
        }
      }
      const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
      mesh(petal,geo,petalSurface);
      oval(turn,"#976b62",[0,-.015,.045],[.044,.048,.026]);
    }
    buds.push(oval(bloom,"#c98590",[0,.156,0],[.109,.173,.102]));
    const center=group(bloom);centers.push(center);oval(center,"#d7ae73",[0,.088,0],[.062,.040,.062]);
    for(let i=0;i<17;i++){
      const a=i*tau/17;const end:Point=[.093*Math.cos(a),.191+.038*Math.sin(i),.093*Math.sin(a)];
      stroke(center,[[0,.075,0],end],.008,"#dac486");oval(center,"#ba943f",end,[.019,.015,.019]);
    }
  }
  function open(value:number){
    petals.forEach(p=>p.rotation.x=-.14+value*1.53);
    buds.forEach(b=>{b.visible=value<.57;b.scale.set(.109,.173,.102).multiplyScalar(Math.max(0,1-value/.57));});
    centers.forEach(c=>c.scale.setScalar(Math.max(.01,T.MathUtils.smoothstep(value,.1,.48))));
  }
  open(openness);return {root,open};
}

