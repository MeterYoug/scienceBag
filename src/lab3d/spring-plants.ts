import * as T from "three";
import {bake,finish,lathe,node,orb,surface,turn,wire,type Point} from "./spring-materials";

const green=finish("#486b33"), fresh=finish("#628845"), midrib=finish("#96a762"), stalk=finish("#788a4c");
const pale=finish("#cfb276"), straw=finish("#b59954"), pollen=finish("#e6ad31");
const leafPaints=new Map<T.Material,T.MeshStandardMaterial>();
function leafPaint(base:T.Material){
  let paint=leafPaints.get(base);
  if(!paint){paint=(base as T.MeshStandardMaterial).clone();paint.vertexColors=true;leafPaints.set(base,paint);}
  return paint;
}
type Leaf="heart"|"saw"|"notch"|"grass"|"petal";
function blade(p:T.Object3D,kind:Leaf,len:number,w:number,mat:T.Material){
  const g=node(p);
  const shape=(t:number,u:number):Point=>{
    const wave=Math.max(.0001,Math.sin(Math.PI*t));
    let width=w*Math.pow(wave,kind==="grass"?.72:.54);
    if(kind==="saw")width*=1-.12*((t*13)%1);
    if(kind==="heart")width*=1.35-.73*t;
    if(kind==="notch")width*=.3+t*1.32;
    const side=2*u-1;
    let z=t*len;
    if(kind==="notch")z-=len*.32*Math.pow(t,4)*Math.exp(-side*side*12);
    if(kind==="heart")z-=len*.35*(1-t)*Math.abs(side)*Math.pow(wave,.29);
    const fold=kind==="petal"?.18:.11;
    return [side*width,(Math.sin(t*Math.PI)*.15-t*t*.14)*len+fold*Math.abs(side)*width,z];
  };
  const rows=kind==="saw"?65:28,cols=24;
  // The distal notch and two rounded lobes distinguish an Oxalis leaflet from an oval leaf.
  const outline=(t:number,u:number):Point=>{
    const a=u*turn,side=Math.sin(a)**3;
    const h=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+17)/29;
    const axial=.45+t*(h-.45);
    const z=len*(kind==="heart"?.76-axial:axial),x=w*t*side;
    return [x,.12*len*Math.sin(z/len*Math.PI)-.12*x*x/w+.06*x,z];
  };
  const skin=leafPaint(mat);
  const face=surface(g,rows,cols,kind==="notch"||kind==="heart"?outline:shape,skin);
  const colors:number[]=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const t=j/rows,u=i/cols;
    const lateral=Math.abs(2*u-1);
    const veins=.5+.5*Math.cos((lateral*(kind==="petal"?5:6)-t*.74)*turn);
    const shade=kind==="petal"?.74+.22*t+.07*veins**5:.80+.11*t+.08*veins**8;
    colors.push(shade,shade*(kind==="petal"?.94:1),shade*(kind==="petal"?.98:.90));
  }
  face.geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  if(kind==="notch"){wire(g,[[0,.003,0],[0,.108*len,.41*len],[0,.11*len,.72*len]],len*.009,midrib);}
  else if(kind==="heart"){
    for(const dir of [-1,1])for(let i=0;i<3;i++){
      const z=i*.17*len,extent=(.73-i*.11)*w;
      wire(g,[[0,.12*len*Math.sin(z/len*Math.PI)+.007,z],[dir*extent*.48,.087*len,z+.08*len],[dir*extent,.065*len,z+.16*len]],len*.005,midrib);
    }
    wire(g,[[0,.006,0],[0,.102*len,.28*len],[0,.119*len,.49*len],[0,.097*len,.70*len]],len*.009,midrib);
  }else if(kind!=="petal"){
    wire(g,[.02,.28,.58,.84,.96].map(t=>{const [x,y,z]=shape(t,.5);return [x,y+.006,z] as Point;}),len*.008,midrib);
    if(kind==="saw")for(const side of [-1,1])for(let j=1;j<5;j++){
      const t=j*.16;
      const pts=[[t,.5],[t+.05,.5+side*.21],[t+.10,.5+side*.40]].map(([v,u])=>{
        const [x,y,z]=shape(v,u);return [x,y+.006,z] as Point;
      });wire(g,pts,len*.0035,midrib);
    }
  }
  return g;
}
function rosette(p:T.Object3D,at:Point,kind:"saw"|"notch",size:number,angle:number){
  const crown=node(p,...at);crown.rotation.y=angle;
  for(let j=0;j<3;j++){
    const leaf=blade(crown,kind,size,size*(kind==="saw"?.32:.63),j===1?fresh:green);leaf.rotation.y=j*turn/3;
    leaf.rotation.x=-.12+(j%2)*.2;
  }
}
function flower(p:T.Object3D,at:Point,r:number,colors:[T.Material,T.Material],tilt:number){
  const head=node(p,...at);head.rotation.x=tilt;
  for(let j=0;j<5;j++){
    const petal=blade(head,"petal",r,r*.44,colors[0]);petal.rotation.y=j*turn/5;petal.rotation.x=-.14;
  }
  orb(head,colors[1],[0,.017,0],[r*.235,r*.092,r*.235]);
  for(let i=0;i<8;i++){
    const a=i*turn/8;orb(head,pollen,[r*.148*Math.cos(a),.017+r*.086,r*.148*Math.sin(a)],[r*.036,r*.050,r*.032]);
  }
}
export function sorrel(p:T.Object3D,purple:boolean){
  const g=node(p),leaves=node(g),flowers=node(g);
  for(let i=0;i<6;i++){
    const a=i*2.4,x=Math.cos(a)*.51,z=Math.sin(a)*.46,h=.32+(i%3)*.14;
    wire(leaves,[[0,0,0],[x*.36,h*.59,z*.32],[x,h,z]],.014,stalk);
    rosette(leaves,[x,h,z],"notch",.36,a);
  }
  const tint=finish(purple?"#bc53a2":"#de79a2"),center=finish(purple?"#873867":"#adbc4a");
  wire(flowers,[[.01,0,0],[.07,.51,-.05],[.02,.90,-.08]],.022,stalk);
  for(const [x,y,z] of [[-.32,1.12,.16],[.21,1.34,-.13],[.39,1.02,.20]]){
    wire(flowers,[[.02,.86,-.08],[x*.72,y-.13,z*.8],[x,y,z]],.014,stalk);
    flower(flowers,[x,y,z],.265,[tint,center],.68);
  }
  bake(leaves);bake(flowers);
  return {root:g,leaves,flowers};
}
function berry(p:T.Object3D,x:number,h:number,z:number,size:number){
  const fruit=node(p,x,h,z);fruit.scale.setScalar(size);fruit.rotation.z=-.16;
  const radius=(v:number)=>.267*Math.sin(Math.PI*v)**.59*(.54+.62*v);
  const seeds=Array.from({length:7},(_,row)=>{
    const level=.14+row*.115,n=Math.round(4+radius(level)*39);
    return Array.from({length:n},(_,j)=>({v:level+.012*Math.sin(j*3.71+row),a:(j+(row%2)*.47+.05*Math.sin(j*1.97))*turn/n}));
  }).flat();
  const berryMat=leafPaint(finish("#c23527"));
  const paint:number[]=[];
  surface(fruit,56,96,(v,u)=>{
    const a=u*turn,r=radius(v);
    let pit=0;
    for(const seed of seeds){
      const dy=(v-seed.v)*.54;
      if(Math.abs(dy)>.049)continue;
      const angle=Math.abs(seed.a-a),dx=Math.min(angle,turn-angle)*r;
      pit=Math.max(pit,Math.exp(-((dy/.023)**2+(dx/.019)**2)));
    }
    const side=1+.028*Math.cos(a*5+v)+.021*Math.sin(a*3-v);
    const size=Math.max(.001,r*side-.018*pit);
    const hue=.91+.055*Math.sin(a*3+v*2)+.07*v;
    paint.push(hue*(1-.23*pit),(.86+.26*v)*(1-.45*pit),.89*(1-.39*pit));
    return [Math.sin(a)*size+.017*v*v,.55*v,Math.cos(a)*size];
  },berryMat).geometry.setAttribute("color",new T.Float32BufferAttribute(paint,3));
  for(const {v,a} of seeds){
    const r=radius(v)*(1+.028*Math.cos(a*5+v)+.021*Math.sin(a*3-v))-.010;
    const seed=orb(fruit,finish("#dba860"),[Math.sin(a)*r+.017*v*v,.55*v,Math.cos(a)*r],[.008,.014,.008]);seed.rotation.y=a;
  }
  const top=node(fruit,0,.52,0);
  for(let j=0;j<7;j++){const sepal=blade(top,"petal",.23,.042,green);sepal.rotation.y=j*turn/7;sepal.rotation.x=.35;}
}
export function strawberry(p:T.Object3D){
  const g=node(p),leaves=node(g),fruits=node(g),flowers=node(g),stems=node(g);
  leaves.name="berryLeaf";fruits.name="berryFruit";flowers.name="berryFlower";stems.name="berryStem";
  for(let i=0;i<5;i++){
    const a=2.4*i,x=.54*Math.cos(a),z=.49*Math.sin(a),h=.51+(i%2)*.22;
    wire(stems,[[0,.05,0],[x*.36,h*.62,z*.4],[x,h,z]],.024,stalk);
    rosette(leaves,[x,h,z],"saw",.42,a);
  }
  for(const [x,y,z,s] of [[.48,.12,.47,1.05],[-.32,.29,.56,.75]]){
    wire(stems,[[0,.09,0],[x*.2,1.04,z*.26],[x*.83,.88,z*.78],[x,y+s*.52,z]],.019,green);
    berry(fruits,x,y,z,s);
  }
  wire(stems,[[0,.05,0],[.04,.74,-.14],[.18,1.06,-.09]],.019,stalk);
  flower(flowers,[.18,1.06,-.09],.24,[finish("#fff8e8"),pollen],.54);
  [leaves,fruits,flowers,stems].forEach(bake);return g;
}
export function paulownia(p:T.Object3D){
  const g=node(p),bark=finish("#765943"),leaves=node(g),flowers=node(g),stems=node(g);
  leaves.name="treeLeaf";flowers.name="treeFlower";stems.name="treeStem";
  wire(stems,[[-.31,0,.04],[-.16,.42,.08],[.03,1.05,0],[.17,1.74,-.17]],.061,bark);
  for(const [x,y,z,s] of [[-.62,.78,.05,1],[.57,1.09,.13,.88],[-.35,1.32,-.16,.71]]){
    const branchY=y-.27,base:Point=[-.31+branchY*.325,branchY,.055*Math.sin(branchY*2.7)];
    wire(stems,[base,[x*.56,y-.06,z*.54],[x,y,z]],.031,bark);
    const leaf=blade(leaves,"heart",.83*s,.41*s,fresh);leaf.position.set(x,y,z);leaf.rotation.set(.58,x<0?-1.12:1.03,x<0?.43:-.37);
  }
  const bell=finish("#b18cbb"),lip=finish("#c5a1ca");
  for(let i=0;i<10;i++){
    const a=i*2.4,r=.29-(i/10)*.15,y=1.30+i*.076,x=.12+Math.cos(a)*r,z=-.10+Math.sin(a)*r;
    wire(flowers,[[.1,y-.10,-.10],[x,y+.04,z],[x+.03,y,z+.02]],.014,stalk);
    const pedicel=node(flowers,x+.03,y,z+.02);pedicel.rotation.y=a;
    const f=node(pedicel);f.rotation.x=2.04+.27*Math.sin(a);
    surface(f,12,40,(t,u)=>{
      const b=u*turn,rr=.031+.058*t+.063*t*t+Math.cos(b*5)*.018*t**4;
      return [rr*Math.cos(b),.30*t+.037*Math.cos(b*5)*t**5,rr*Math.sin(b)+.027*t*t];
    },i%3?bell:lip);
    for(const side of [-1,1]){
      wire(f,[[side*.018,.05,.012],[side*.023,.12,.015],[side*.023,.20,.022]],.006,finish("#d4bd91"));
      orb(f,pollen,[side*.023,.202,.022],[.007,.011,.007]);
    } 
  }
  [leaves,flowers,stems].forEach(bake);return g;
}
export function wheatPlant(p:T.Object3D){
  const whole=node(p),roots=node(whole),stem=node(whole),leaves=node(whole),ear=node(whole);
  const rootMat=finish("#b29664");
  for(let i=0;i<23;i++){
    const a=i*2.4,len=.38+.19*Math.sin(i*1.3),x=Math.cos(a)*len,z=Math.sin(a)*len*.63;
    wire(roots,[[0,.56,0],[x*.28,.36,z*.24],[x*.68,.18+.07*Math.cos(a),z*.73],[x,.045,z]],.014,rootMat);
    wire(roots,[[x*.57,.24,z*.59],[x*.77,.13,z*.78+.045],[x*.97,.06,z*.90+.067]],.008,pale);
  }
  wire(stem,[[0,.56,0],[.007,1.20,.025],[.09,2.02,0],[.13,2.62,0]],.037,straw);
  for(let i=0;i<3;i++){
    const h=.89+i*.4;lathe(stem,[[.041,0],[.052,.036],[.041,.063]],straw,i*.029,h);
    const leaf=blade(leaves,"grass",1.23-i*.13,.113, i===1?fresh:green);
    leaf.position.set(i*.03,h,.01);leaf.rotation.set(-.47-i*.09,(i%2?1:-1)*1.22,.03);
  }
  ear.position.set(.13,2.0,0);ear.rotation.z=-.14;
  wire(ear,[[0,0,0],[0,.39,0],[0,.80,0]],.022,straw);
  for(let i=0;i<9;i++)for(const side of [-1,1]){
    const y=.052+i*.078+(side===1?.029:0),x=side*(.074-i*.005),z=side*.031;
    const spike=node(ear,x,y,z);spike.rotation.z=-side*.41;
    const glume=lathe(spike,[[.006,-.058],[.059,.009],[.071,.08],[.048,.139],[.003,.221]],i%3?pale:straw);glume.scale.z=.70;
    wire(spike,[[0,.15,.02],[side*.016,.285,.03],[side*.027,.51-i*.012,.037]],.0065,straw);
  }
  for(const part of [roots,stem,leaves,ear])bake(part);
  return {whole,roots,stem,leaves,ear};
}

export function macroSorrel(p:T.Object3D,purple:boolean){
  flower(p,[0,0,0],.70,[finish(purple?"#bc53a2":"#de79a2"),finish(purple?"#873867":"#adbc4a")],.87);
}
export function macroLeaf(p:T.Object3D){
  const g=blade(p,"grass",2.60,.22,fresh);
  for(const side of [-1,1])for(const fraction of [.33,.68]){
    const pts:Point[]=[];
    for(let i=1;i<18;i++){
      const t=i/18,wave=Math.sin(t*Math.PI),w=.22*wave**.72;
      pts.push([side*fraction*w,(wave*.15-t*t*.14)*2.6+.11*fraction*w+.005,t*2.60]);
    }
    wire(g,pts,.004,midrib);
  }
  g.rotation.set(-.21,1.12,.14);bake(g);return g;
}

export function macroLeaflets(p:T.Object3D){
  rosette(p,[0,0,0],"notch",.63,.16);p.rotation.x=.53;
}
