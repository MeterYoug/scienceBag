import * as T from "three";
import {paintedTexture} from "./stage";
import {block,finish,lathe,mesh,node,orb,surface,turn,wire,type Point} from "./spring-materials";

const enamel=finish("#396366"),steel=finish("#a6b5b7","metal"),timber=finish("#ae8053","wood");
const clear=finish("#c2e2de","clear"),water=finish("#98d4df","water");
export function drinkingGlass(p:T.Object3D,x:number,r:number,h:number){
  const body=node(p,x);
  lathe(body,[[.01,.028],[r*.78,.028],[r*.87,.065],[r*.906,h*.45],[r,h-.025],[r,h],[r-.025,h+.009],[r-.041,h-.018],[r*.83,.095],[.005,.095]],clear);
  const foot=lathe(body,[[r*.77,.032],[r*.83,.04],[r*.85,.067]],finish("#a7c2bc"));foot.scale.y=.8;
  const fluid=lathe(body,[[.001,0],[r*.831,0],[r*.91,.97],[r*.913,1],[r*.86,.985],[.001,.985]],water,0,.08);
  return {body,level(f:number){
    fluid.visible=f>.02;fluid.scale.y=(h-.12)*Math.min(1,Math.max(0,f));
    return Math.max(.095,fluid.position.y+.985*fluid.scale.y);
  }};
}
export function digitalProbe(p:T.Object3D){
  const g=node(p),body=lathe(g,[[.055,.03],[.117,.09],[.15,.18],[.15,.82],[.125,.93],[.045,.955],[.002,.957]],finish("#e6e2d5"),0,.79);
  body.scale.z=.58;
  lathe(g,[[.004,0],[.026,.045],[.028,.70],[.047,.78],[.05,.84]],steel);
  block(g,.213,.255,.016,finish("#445651"),0,1.39,.088);
  const mat=new T.MeshBasicMaterial({color:"white"}),display=mesh(g,new T.PlaneGeometry(.196,.208),mat,0,1.39,.099);
  orb(g,enamel,[0,1.12,.088],[.052,.049,.021]);
  let last="";
  function reading(text:string){
    if(text===last)return;last=text;mat.map?.dispose();
    mat.map=paintedTexture(128,100,(ctx,w,h)=>{
      ctx.fillStyle="#ced2b3";ctx.fillRect(0,0,w,h);ctx.fillStyle="#26362c";ctx.textAlign="center";ctx.font="bold 54px monospace";ctx.fillText(text,w/2,66,w-6);
    });display.material.needsUpdate=true;
  }
  reading("℃");return {root:g,reading};
}
export function softBottle(p:T.Object3D){
  const g=node(p),shell=node(g),h=1.76,r=.52;
  const wall=surface(shell,64,64,(v,u)=>{
    const angle=u*turn,y=v*h;
    let radius=r;
    if(v<.055)radius*=.80+.20*Math.sin(v/.055*Math.PI/2);
    else if(v>.86)radius=.172;
    else if(v>.67){const t=(v-.67)/.19;radius=.172+(r-.172)*(1+Math.cos(Math.PI*t))/2;}
    const ribs=v>.07&&v<.66?.031*Math.pow(Math.max(0,Math.cos((v-.14)*turn/.135)),4):0;
    const grip=v>.12&&v<.64?.022*Math.sin(5*angle+v*5)*Math.sin((v-.12)/.52*Math.PI):0;
    const radiusHere=radius-ribs+grip;
    return [Math.cos(angle)*radiusHere,y,Math.sin(angle)*radiusHere];
  },clear);
  for(let i=0;i<5;i++){
    const a=i*turn/5;orb(shell,clear,[.28*Math.cos(a),.061,.28*Math.sin(a)],[.154,.059,.150]);
  }
  const original=(wall.geometry.attributes.position.array as Float32Array).slice();
  const ribMat=finish("#a2bdb9","clear").clone();ribMat.opacity=.35;
  for(const v of [.14,.275,.41,.545]){
    lathe(shell,[[r-.033,v*h-.008],[r-.027,v*h],[r-.025,v*h+.010]],ribMat);
  }
  lathe(shell,[[.005,.06],[.30,.08],[.46,.02],[.485,.05]],clear);
  for(let i=0;i<3;i++)lathe(g,[[.17,0],[.193,.012],[.191,.025],[.17,.032]],finish("#9ebcb8"),0,1.60+i*.05);
  const cap=node(g,0,1.65);
  lathe(cap,[[.19,0],[.222,.024],[.221,.174],[.205,.194],[.001,.194]],enamel);
  for(let i=0;i<28;i++){const a=i*turn/28;wire(cap,[[.222*Math.sin(a),.034,.222*Math.cos(a)],[.222*Math.sin(a),.157,.222*Math.cos(a)]],.005,enamel);}
  const ribs=shell.children.filter(item=>item!==wall&&item instanceof T.Mesh&&item.material===ribMat);
  let previous=0;
  function press(value:boolean|number){
    const on=typeof value==="boolean"?Number(value):Math.round(value*24)/24;
    if(on===previous)return;previous=on;
    const pos=wall.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=original[i*3],y=original[i*3+1],z=original[i*3+2],dent=on*Math.exp(-((y-.77)**2)/.09);
      pos.setXYZ(i,x*(1-.62*dent),y,z*(1+.065*dent));
    }
    ribs.forEach(rib=>{rib.visible=!on;});
    pos.needsUpdate=true;wall.geometry.computeVertexNormals();wall.geometry.computeBoundingBox();
  }
  return {root:g,cap,press};
}
export function bottleSample(p:T.Object3D,liquid:T.Material){
  const g=node(p);
  lathe(g,[[.002,.03],[.31,.03],[.37,.075],[.38,.16],[.38,.94],[.366,1.03],[.27,1.13],[.163,1.16],[.163,1.31]],clear);
  lathe(g,[[.002,.07],[.328,.07],[.352,.12],[.353,.76],[.338,.75],[.001,.75]],liquid);
  lathe(g,[[.164,1.20],[.191,1.22],[.191,1.37],[.161,1.39],[.001,1.39]],enamel);
  for(let i=0;i<18;i++){
    const a=turn*i/18;wire(g,[[.191*Math.sin(a),1.245,.191*Math.cos(a)],[.191*Math.sin(a),1.344,.191*Math.cos(a)]],.006,enamel);
  }
  return g;
}
export function paperWheel(p:T.Object3D){
  const g=node(p);
  wire(g,[[0,0,-.09],[0,1.65,-.09]],.043,timber);
  const head=node(g,0,1.55,0);
  for(let i=0;i<4;i++){
    const blade=node(head);blade.rotation.z=i*turn/4;
    surface(blade,14,12,(v,u)=>[v*(u-.57)*.71+.16*Math.sin(Math.PI*v),v*(.67-.22*u),.22*Math.sin(Math.PI*u)*v+.14*u*(1-v)],finish(["#427b77","#e2bc65","#ae695e","#8fa672"][i],"paper"));
  }
  orb(head,steel,[0,0,.14],[.075,.075,.047]);return {root:g,head};
}
export function airPouch(p:T.Object3D){
  const g=node(p), bag=node(g);
  const shell=surface(bag,32,64,(v,u)=>{
    const a=u*turn;
    const w=.51+.18*Math.sin(v*Math.PI)-.16*v*v;
    const r=w*(1+.035*Math.cos(10*a+v*10)+.028*Math.sin(5*a-v*5));
    const squircle=(q:number)=>Math.sign(q)*Math.abs(q)**.58;
    return [r*squircle(Math.cos(a)),v*1.43+.035*Math.sin(a*3)*v,.65*r*squircle(Math.sin(a))*(.24+.76*Math.sin(v*Math.PI)**.6)+.015*Math.cos(6*a+v*9)];
  },finish("#8dc4c2","clear"));
  const original=(shell.geometry.attributes.position.array as Float32Array).slice();
  wire(bag,[[-.49,.015,0],[0,.018,.013],[.49,.015,0]],.016,finish("#a8bbb3"));
  const tie=node(g,0,1.30);lathe(tie,[[.10,0],[.11,.05],[.10,.07]],finish("#ac7552"));
  let lastVolume=-1,lastLong=false,lastTie=false;
  function shape(filled:boolean|number,long:boolean,tied:boolean){
    const volume=Math.round(Number(filled)*64)/64;
    if(volume===lastVolume&&long===lastLong&&tied===lastTie)return;
    lastVolume=volume;lastLong=long;lastTie=tied;
    const pos=shell.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=original[i*3],y=original[i*3+1],z=original[i*3+2],v=Math.min(1,y/1.43);
      const pinch=tied?1-.86*Math.exp(-((v-.92)**2)/.004):1;
      const flare=!tied&&v>.78?(v-.78)*1.5:0;
      pos.setXYZ(i,x*pinch*(.80+.20*volume),y,z*(.18+.82*volume)*pinch+flare*Math.sin(i%65/64*turn));
    }
    pos.needsUpdate=true;shell.geometry.computeVertexNormals();shell.geometry.computeBoundingBox();
    g.scale.set(long?.71:1,long?1.18:1,1);tie.visible=tied;
  }
  shape(false,false,false);return {root:g,shape};
}
export function syringe(p:T.Object3D){
  const g=node(p); const tube=node(g);tube.rotation.z=-Math.PI/2;
  lathe(tube,[[.158,0],[.159,.91],[.14,.94],[.049,.96],[.042,1.09]],clear);
  lathe(tube,[[.18,-.034],[.24,-.02],[.24,.02],[.16,.03]],finish("#afcecd"));
  for(let i=1;i<=8;i++)block(tube,i%2?.065:.11,.012,.009,enamel,0,i*.1,.158);
  const plunger=node(tube);
  lathe(plunger,[[.19,-.78],[.19,-.73],[.055,-.70],[.054,.22],[.14,.23],[.146,.32],[.003,.33]],finish("#e4e5dc"));
  lathe(plunger,[[.14,.26],[.151,.278],[.151,.35],[.14,.37]],finish("#414846"));
  return {root:g,plunger};
}
export function handFan(p:T.Object3D){
  const g=node(p);block(g,.095,.66,.054,timber,0,.31);
  const panel=surface(g,12,40,(v,u)=>{
    const a=(u-.5)*2.25,r=.25+v*.83;
    return [r*Math.sin(a),.41+r*Math.cos(a),.042*Math.cos(u*turn*10)*v];
  },finish("#d7bf88","paper"));panel.castShadow=true;
  for(let i=0;i<=10;i++){
    const a=(i/10-.5)*2.25;wire(g,[[0,.41,.014],[.53*Math.sin(a),.41+.53*Math.cos(a),.04],[1.07*Math.sin(a),.41+1.07*Math.cos(a),.05]],.014,timber);
  }
  return g;
}
export function paperAnimal(p:T.Object3D,kind:"frog"|"monkey"){
  const g=node(p),s=new T.Shape();
  const pts=kind==="frog"?[[-.83,-.39],[-.68,-.18],[-.78,.16],[-.51,.42],[-.45,.68],[-.24,.76],[-.08,.59],[.16,.60],[.34,.75],[.54,.68],[.59,.45],[.76,.20],[.68,-.15],[.85,-.39],[.49,-.38],[.28,-.24],[-.27,-.23],[-.52,-.38]]:
    [[-.44,-.51],[-.34,-.18],[-.55,.12],[-.64,.34],[-.53,.51],[-.40,.49],[-.25,.71],[.11,.74],[.32,.57],[.52,.57],[.62,.41],[.54,.24],[.37,.24],[.34,.06],[.45,-.21],[.30,-.55],[.08,-.52],[.10,-.26],[-.12,-.25],[-.25,-.53]];
  s.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<=pts.length;i++){const a=pts[i%pts.length],b=pts[(i+1)%pts.length];s.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}
  const body=mesh(g,new T.ExtrudeGeometry(s,{depth:.028,bevelEnabled:false}),finish(kind==="frog"?"#77a563":"#a97952","paper"));
  body.position.z=0;
  for(const x of [-.30,.31]){
    const y=kind==="frog"?.53:.43;
    orb(g,finish("#ede7c9"),[x,y,.032],[.13,.135,.009]);orb(g,finish("#38473d"),[x+.018,y+.008,.047],[.051,.063,.008]);
  }
  wire(g,[[-.24,.19,.038],[0,.12,.039],[.25,.22,.038]],.017,enamel);
  if(kind==="monkey")wire(g,[[.25,-.17,.015],[.68,-.23,.015],[.80,.04,.013],[.63,.13,.014]],.062,finish("#a97952"));
  return g;
}
export function paperclip(p:T.Object3D){
  const g=node(p);
  const pts:Point[]=[[-.17,0,.04],[.21,0,.04],[.29,0,.09],[.27,0,.16],[.20,0,.18],[-.24,0,.18],[-.35,0,.13],[-.36,0,.02],[-.29,0,-.07],[.24,0,-.07],[.35,0,-.01],[.36,0,.085],[.32,0,.14]];
  wire(g,pts,.024,steel);return g;
}
export function magnifier(p:T.Object3D){
  const g=node(p);
  wire(g,[[0,0,0],[0,.37,0]],.066,timber);
  mesh(g,new T.TorusGeometry(.28,.036,10,48),steel,0,.66);
  const lens=orb(g,clear,[0,.66,0],[.265,.265,.047]);lens.castShadow=false;return g;
}
