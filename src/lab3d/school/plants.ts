import {c,tau,T,node,box,oval,rod,tube,shape,pan,profile,grid,ring,mat,mechanism,segment,mix,evidence,type Library,type P} from "./kit";
import {surface,mesh} from "../spring-materials";
export function blade(p:T.Object3D,base:P,len:number,width:number,color:string,angle=0,droop=.1,serrated=false){
  const g=node(p,...base);g.rotation.y=angle;
  surface(g,18,5,(t,u)=>[len*t,.17*Math.sin(t*Math.PI)-droop*t*t+.045*(1-Math.abs(u*2-1))*Math.sin(t*Math.PI),(u-.5)*width*Math.sin(Math.PI*t)**.78*(serrated&&Math.round(t*18)%2?.82:1)],mat(color));
  tube(g,[[0,.006,0],[len*.3,.14-droop*.09,0],[len*.67,.18-droop*.45,0],[len,-droop,0]],.010,"#9ba66e");return g;
}
function twig(p:T.Group,state:string){
  tube(p,[[-.76,.12,0],[-.30,.49,.02],[.24,.74,-.05],[.53,1.08,0]],.044,c.wood);
  for(let i=0;i<7;i++){const x=-.54+i*.163,y=.28+i*.094,s=i%2?1:-1;
    rod(p,[x,y,0],[x+s*.17,y+.23,.08*s],.023,c.wood,.012);
    if(state==="flower"){const g=node(p,x+s*.17,y+.24,.08*s);g.scale.setScalar(.22);blossom(g,"pink");}
    else if(state==="cypress"){for(let j=0;j<9;j++)rod(p,[x,y+j*.018,0],[x+s*.14,y+.06+j*.022,.06],.016,c.leaf,.004);}
    else oval(p,[x+s*.17,y+.24,s*.08],[.048,.09,.042],state==="lichen"?"#acb090":"#8eab63").rotation.z=-s*.33;
  }
}
function blossom(p:T.Group,v:string){
  const petal=v==="violet"?"#9977a6":v==="pink"?"#cc8c9f":v==="yellow"?"#dcb85c":"#dfceaa";
  for(let j=0;j<5;j++){const a=j*tau/5;const o=oval(p,[.30*Math.cos(a),.28,.30*Math.sin(a)],[.30,.072,.20],petal);o.rotation.y=-a;}
  for(let j=0;j<10;j++){const a=j*tau/10,x=.112*Math.cos(a),z=.112*Math.sin(a);rod(p,[x,.30,z],[x*1.35,.48,z*1.35],.013,"#ae9968");oval(p,[x*1.35,.48,z*1.35],[.034,.047,.031],"#d6a23e");}
  rod(p,[0,.28,0],[0,.54,0],.031,c.green);oval(p,[0,.54,0],[.059,.031,.059],v==="stigma"?"#7b9762":"#8aa76d");
}
function tree(p:T.Group,state:string){
  const canopy:T.Group[]=[],fruit=node(p),leafMaterial=mat(c.leaf).clone(),fromColor=new T.Color(),toColor=new T.Color();
  rod(p,[0,.03,0],[.028,1.16,0],.132,c.wood,.069);
  for(let i=0;i<11;i++){const a=i*2.4,y=.58+(i%4)*.14,x=Math.cos(a)*(.37+i%3*.055),z=Math.sin(a)*.43;
    rod(p,[.02,y,0],[x,y+.53,z],.054,c.wood,.016);
    for(let j=0;j<4;j++){const b=a+j*1.7,tip:P=[x+.22*Math.cos(b),y+.66+j*.038,z+.24*Math.sin(b)];rod(p,[x,y+.43,z],tip,.023,c.wood,.005);
      const cluster=node(p,...tip);canopy.push(cluster);
      for(let k=0;k<3;k++){const leaf=blade(cluster,[0,0,0],.24+.10*k,.17,c.leaf,b+k*2,.08);(leaf.children[0] as T.Mesh).material=leafMaterial;}
      if(j%2===0)oval(fruit,[tip[0],tip[1]-.07,tip[2]],[.05,.085,.048],"#765262");
    }
  }
  const extent=(s:string)=>s==="winter"?0:s==="spring"?.65:1;
  const tint=(s:string)=>s==="autumn"?"#bd8d42":s==="spring"?"#94ac6a":"#698457";
  const draw=(f:number,q:{state:string;from?:string})=>{const k=p.userData.schoolInstrument==="tree"?q.state:state,old=q.from??k;
    const scale=mix(extent(old),extent(k),segment(f));canopy.forEach(g=>{g.visible=scale>.002;g.scale.setScalar(Math.max(.001,scale));});
    leafMaterial.color.copy(fromColor.set(tint(old))).lerp(toColor.set(tint(k)),segment(f));fruit.visible=k==="berry";};
  draw(1,{state});mechanism(p,draw,true);
}
function foliage(p:T.Group,v:string){
  if(v==="ginkgo"){const outline=[[0,.02],...Array.from({length:27},(_,i)=>{const a=(i/26*1.25-.12)*Math.PI;return [.59*Math.cos(a),.40+.45*Math.sin(a)*(i===12?.76:1)];})];shape(p,outline,"#96a550",.023);rod(p,[0,-.22,0],[0,.18,0],.018,c.green);return;}
  const color=v==="starch"?"#48586a":"#799854";
  const g=blade(p,[-.67,.14,0],1.42,.80,color,0,-.06,v==="tooth");g.rotation.z=.29;
  if(v==="mask"||v==="starch"){const patch=box(g,.66,.205,0,.41,.025,.61,v==="mask"?"#444f4a":"#ab9564");
    mechanism(p,f=>{patch.position.y=.205+(v==="mask"?.22*(1-segment(f)):0);});}
  for(let j=0;j<6;j++){const x=.20+j*.16,w=.31*Math.sin(x/1.4*Math.PI);for(const s of [-1,1])rod(g,[x,.17*Math.sin(x/1.4*Math.PI)+.035,0],[x+.14,.14,s*w],.008,"#a6ad80");}
  if(v==="dew")for(let i=0;i<6;i++)oval(g,[.3+i*.14,.20,(i%2-.5)*.19],[.044,.035,.044],"#b6d0c0");
  if(v==="holes")for(let i=0;i<4;i++)oval(g,[.36+i*.21,.201,.12*Math.sin(i)],[.062,.015,.042],c.soil);
}
export function pot(p:T.Object3D){profile(p,[[.015,0],[.27,.015],[.37,.55],[.40,.55],[.40,.61],[.345,.61],[.32,.51],[.01,.49]],"#ac795b");oval(p,[0,.55,0],[.345,.03,.345],c.soil);}
function seedling(p:T.Group,v:string){
  pot(p);const stalk=node(p,0,.54),stem=tube(stalk,[[0,0,0],[.023,.43,.015],[-.04,1,0]],.027,c.green);
  const leafMat=mat(c.leaf).clone(),green=new T.Color("#76935b"),yellow=new T.Color("#d1c27c");
  const leaves=Array.from({length:4},(_,i)=>{const leaf=blade(stalk,[0,(i+1)*.20,0],.44-i*.038,.23,c.leaf,.40+i*2.6,.036);
    (leaf.children[0] as T.Mesh).material=leafMat;return leaf;});
  const height=(key:string)=>key==="pale"?1.29:key==="two"?.72:key==="three"?.88:1;
  mechanism(p,(f,q)=>{const k=q.state||v,old=q.from??k,amount=segment(f),h=mix(height(old),height(k),amount);
    stem.scale.y=h;stalk.rotation.z=mix(old==="wilt"?-.20:0,k==="wilt"?-.20:0,amount);
    const n=(s:string)=>s==="two"?2:s==="three"?3:4,num=mix(n(old),n(k),amount);
    leaves.forEach((leaf,i)=>{leaf.visible=num>i;leaf.scale.setScalar(Math.min(1,Math.max(.001,num-i)));leaf.position.y=(i+1)*.20*h;
      leaf.rotation.z=mix(old==="wilt"?-.58:0,k==="wilt"?-.58:0,amount);});
    leafMat.color.copy(old==="pale"?yellow:green).lerp(k==="pale"?yellow:green,amount);evidence(p,{leafCount:n(k),height:q.value??h});},true);
}
function grains(p:T.Object3D,kind:string,count:number){
  const rice=kind==="rice";for(let i=0;i<count;i++){const a=i*2.3999,r=.043*Math.sqrt(i);
    const o=oval(p,[r*Math.cos(a),.10+.11*(1-r/.53),r*Math.sin(a)],[rice?.066:.040,rice?.027:.033,rice?.029:.040],kind==="sand"?"#b89867":rice?"#f0e6cd":"#e7deca");o.rotation.y=a;}
}
export const plants:Library={
  branch:twig,flower:blossom,tree,leaf:foliage,pot:p=>pot(p),seedling,
  grass:p=>{for(let i=0;i<27;i++){const a=i*2.39;blade(p,[Math.cos(a)*.15,.01,Math.sin(a)*.15],.34+(i%4)*.11,.065,c.leaf,a,-.45);}},
  reeds:p=>{for(let i=0;i<7;i++){const x=(i%3-1)*.20,z=Math.sin(i)*.27,h=.70+i%3*.21;rod(p,[x,0,z],[x+.04,h,z],.017,c.green);oval(p,[x+.04,h,z],[.043,.15,.043],"#956f4f");blade(p,[x,.04,z],.32,.08,c.leaf,i,-.51);}},
  lily:p=>{for(let i=0;i<4;i++){const a=i*2.4,x=Math.cos(a)*.35,z=Math.sin(a)*.28;const disk=mesh(p,new T.CylinderGeometry(.32,.31,.026,44,1,false,0,5.8),mat("#77966e"),x,.34,z);disk.rotation.y=a;rod(p,[x-.06,0,z],[x,.34,z],.016,c.green);}const f=node(p,.16,.30,-.12);f.scale.setScalar(.44);blossom(f,"pink");},
  cactus:p=>{pot(p);for(const [x,y,r,h] of [[0,1,.22,.54],[-.27,1.25,.14,.29],[.23,1.56,.13,.23]]){oval(p,[x,y,0],[r,h,r*.69],"#679473");for(let j=0;j<29;j++){const a=j*2.4,t=(j%9-4)/5,q=Math.sqrt(1-t*t);rod(p,[x+r*Math.cos(a)*q,y+h*t,r*.69*Math.sin(a)*q],[x+(r+.058)*Math.cos(a)*q,y+h*t+.043,(r*.69+.048)*Math.sin(a)*q],.009,c.light,.001);}}},
  beans:p=>{pan(p,.65);const roots:T.Group[]=[];grid(10,(_i,x,z)=>{const a=x*.24,b=z*.22;oval(p,[a,.16,b],[.10,.071,.077],"#839261");
    const base=node(p,a+.05,.15,b);tube(base,[[0,0,0],[.085,-.02,.035],[.12,-.06,.16]],.023,c.paper);roots.push(base);});
    mechanism(p,(f,q)=>{const n=q.unit==="粒"?q.value??0:q.state==="sprout"?8:q.state==="few"?2:0;
      roots.forEach((r,i)=>{r.visible=i<n;r.scale.setScalar(.02+.98*segment(f,.06*(i%5),1));});evidence(p,{germinated:n});},true);},
  pod:(p,v)=>{const shell=oval(p,[0,.19,0],[.69,.154,.13],v==="open"?"#b6a36b":c.leaf);shell.rotation.z=.10;if(v==="open"){mechanism(shell,f=>{shell.position.z=-.19*segment(f);shell.rotation.x=.64*segment(f);});for(let j=0;j<5;j++)oval(p,[(j-2)*.217,.20,.02],[.102,.096,.10],"#96a762");}},
  lotusRoot:p=>{
    const stem=node(p,-.12,.23,0);stem.rotation.y=-.22;
    const color="#bc9d72";
    const rhizome=profile(stem,[[.005,-.74],[.12,-.70],[.20,-.56],[.22,-.33],[.17,-.20],[.077,-.14],[.09,-.09],[.19,-.02],[.225,.19],[.203,.43],[.16,.52],[.15,.525]],color);
    rhizome.rotation.z=-Math.PI/2;
    const joint=ring(stem,[-.125,0,0],.085,.009,"#967956");joint.rotation.y=Math.PI/2;joint.name="rhizome-node";
    const roots=node(stem,-.13,-.13,.02);roots.name="rhizome-roots";
    for(let i=0;i<8;i++){const z=(i-3.5)*.027;tube(roots,[[0,.15,z],[.01,.01,z+.028],[-.06+(i%3)*.04,-.042,z+.068]],.009,"#9f896b");}
    const slice=new T.Shape();slice.absellipse(0,0,.241,.213,0,tau,false,0);
    for(let i=0;i<8;i++){const a=i*tau/8,hole=new T.Path();hole.absellipse(.14*Math.cos(a),.12*Math.sin(a),.048,.030,0,tau,true,a);slice.holes.push(hole);}
    const middle=new T.Path();middle.absarc(0,0,.024,0,tau,true);slice.holes.push(middle);
    const bud=oval(stem,[-.13,.16,.05],[.042,.095,.044],"#a2a674");bud.name="rhizome-bud";
    const cut=mesh(p,new T.ExtrudeGeometry(slice,{depth:.065,bevelEnabled:true,bevelSize:.006,bevelThickness:.004,bevelSegments:2}),mat("#decba2"),.64,.23,.13);cut.rotation.set(-.20,.33,-.08);
    const indicator=ring(stem,[0,0,.13],.112,.011,c.amber);
    mechanism(p,(f,q)=>{const feature=q.feature??(q.label?.includes("细根")?"roots":q.label?.includes("芽")?"bud":"node");
      const target=feature==="roots"?roots:feature==="bud"?bud:joint;
      indicator.visible=!!q.feature||q.stage===1;indicator.position.copy(target.position);indicator.position.z+=.115;
      indicator.scale.setScalar(1+.22*(1-segment(f)));evidence(p,{feature});},true);
  },
  carrot:p=>{profile(p,[[.02,.0],[.11,.27],[.20,.77],[.16,.94],[.03,1]],"#cc8050");for(let i=0;i<7;i++)blade(p,[0,.96,0],.33,.065,c.leaf,i,-.24);},
  fern:p=>{tube(p,[[-.72,.07,0],[0,.33,0],[.68,.57,0]],.021,c.green);for(let i=0;i<13;i++)for(const s of [-1,1])blade(p,[-.64+i*.10,.10+i*.035,0],.30*Math.sin((i+1)*Math.PI/15)+.06,.082,c.leaf,s*.94,.05);},
  berries:p=>{for(let i=0;i<14;i++){const a=i*2.4,r=.065*Math.sqrt(i);oval(p,[r*Math.cos(a),.11+(i%3)*.061,r*Math.sin(a)],[.095,.092,.09],"#755269");}blade(p,[0,.24,0],.31,.16,c.leaf);},
  rice:(p,v)=>{if(v!=="grain"){pan(p,.58);grains(p,"rice",60);}else oval(p,[0,.10,0],[.39,.127,.147],"#e9dfc4");if(v==="iodine"){const stain=oval(p,[0,.18,0],[.24,.07,.20],"#4e5060");mechanism(stain,f=>{stain.scale.set(.24*segment(f),.07,.20*segment(f));});}
    if(v==="pile"){const grains=p.children.slice(1);grains.forEach((grain,i)=>{const end=grain.position.clone();mechanism(grain,f=>{const k=segment(f,i%7*.04,1);grain.position.set(end.x-.24*(1-k),end.y+.64*(1-k),end.z);});});}},
  tofu:p=>{for(let i=0;i<5;i++)box(p,(i%3-1)*.25,.13+Math.floor(i/3)*.16,.12*Math.sin(i),.245,.22,.24,"#e7dcc2");},
  peanut:p=>{
    const g=node(p,0,.19,0);g.rotation.y=-.28;
    const radius=(t:number)=>.166*Math.sqrt(Math.max(0,1-(t*2-1)**2))*(1-.24*Math.exp(-((t-.51)**2)/.008)+.17*Math.exp(-((t-.21)**2)/.025)+.15*Math.exp(-((t-.82)**2)/.018));
    const point=(t:number,a:number,lift=0):P=>[(t-.5)*.95,(radius(t)+lift)*Math.cos(a),(radius(t)+lift)*.90*Math.sin(a)];
    surface(g,48,32,(t,u)=>point(t,-tau*u),mat("#b49363"));
    for(let i=0;i<12;i++){const a=i*tau/12;const line:P[]=[];
      for(let j=1;j<16;j++){const t=j/16;line.push(point(t,a+.09*Math.sin(t*19+i),.004));}tube(g,line,.005,"#c2a577");}
    for(let j=1;j<14;j++){const line:P[]=[];for(let i=0;i<=24;i++){const a=i*tau/24;line.push(point(j/14+.011*Math.sin(a*4+j),a,.003));}tube(g,line,.0035,"#a7895f");}
  },
  dandelion:p=>{oval(p,[0,.17,0],[.052,.16,.046],c.wood);rod(p,[0,.26,0],[0,.72,0],.012,c.light);for(let i=0;i<45;i++){const a=i*2.4,r=.32+.15*Math.sin(i);rod(p,[0,.72,0],[r*Math.cos(a),.97+.07*Math.sin(i*2),r*Math.sin(a)],.007,c.paper);}},
  burr:p=>{oval(p,[0,.26,0],[.36,.18,.19],"#8f925e");for(let i=0;i<52;i++){const a=i*2.4,x=(i%11-5)*.054,y=.26+.15*Math.cos(a),z=.16*Math.sin(a);tube(p,[[x,y,z],[x+.025,y+.105*Math.cos(a),z+.10*Math.sin(a)],[x+.058,y+.083*Math.cos(a),z+.087*Math.sin(a)]],.009,"#7c8150");}},
  fruitPeel:p=>{const g=profile(p,[[.01,.05],[.23,.08],[.41,.25],[.43,.48],[.35,.48],[.31,.29],[.13,.17],[.01,.16]],"#c99950");g.rotation.z=.23;},
  salt:p=>{pan(p,.48);grains(p,"salt",55);},sand:p=>grains(p,"sand",100),
  tea:(p,v)=>{for(let i=0;i<12;i++){const a=i*2.4,r=.11*Math.sqrt(i);blade(p,[r*Math.cos(a),.02+.025*(i%3),r*Math.sin(a)],v==="wet"?.32:.17,v==="wet"?.12:.047,"#64694a",a,.02);}},
  dough:(p,v)=>{const h=v==="flat"?.17:v==="mid"?.27:.38;const loaf=oval(p,[0,h*.76,0],[.59,h,.47],"#dfc69e");mechanism(loaf,f=>{loaf.scale.y=mix(.17,h,segment(f));loaf.position.y=loaf.scale.y*.76;});if(v==="cut"||v==="risen")for(let i=0;i<17;i++){const x=(i%6-2.5)*.13,y=.13+Math.floor(i/6)*.10;oval(p,[x,y,.42*Math.sqrt(Math.max(.1,1-(x/.59)**2-((y-h*.76)/h)**2))],[.032+(i%3)*.014,.031,.017],"#b89973");}},
  mold:p=>{plants.dough(p,"cut");for(let i=0;i<43;i++){const x=.27*Math.sin(i*2.4),z=.23*Math.cos(i*.8),y=.61;const q:P=[x+.06*Math.sin(i),y+(i%4)*.025,z+.04];rod(p,[x,.51,z],q,.008,"#8d9284");oval(p,q,[.019,.020,.018],"#686953");}},
  sugar:(p,v)=>{if(v==="brown"){const sugar=oval(p,[0,.074,0],[.44,.065,.30],"#a57144");const material=mat(c.paper).clone();sugar.material=material;
    mechanism(sugar,f=>material.color.set("#ede4cf").lerp(new T.Color("#a57144"),segment(f)));return;}grid(v==="halves"?2:24,(_i,x,z)=>box(p,x*(v==="halves"?.30:.085),.053,z*.089,v==="halves"?.24:.077,v==="halves"?.15:.063,v==="halves"?.24:.071,"#f1ead3"));},
  cells:p=>{const slide=node(p);const cells:T.Group[]=[];
    for(let j=-3;j<=3;j++)for(let i=-4;i<=4;i++){const g=node(slide,i*.23+(j%2)*.06,0,j*.13);cells.push(g);
      box(g,0,.06,0,.225,.060,.125,"#a6b38b");box(g,0,.098,0,.20,.019,.099,"#d6d6b1");oval(g,[.032,.119,.012],[.020,.013,.019],"#8f8893");}
    ring(p,[0,.16,0],.60,.025,c.dark,true);mechanism(p,(f,q)=>{const high=q.state==="high",zoom=mix(q.from==="high"?2.2:1,high?2.2:1,segment(f));
      slide.scale.set(zoom,1,zoom);cells.forEach(g=>{g.visible=Math.hypot(g.position.x,g.position.z)*zoom<.56;});evidence(p,{magnification:zoom});},true);},
  loops:p=>{box(p,0,.04,0,1.15,.08,.75,"#b3a185");grid(36,(_i,x,z)=>ring(p,[x*.17,.12,z*.12],.067,.014,"#d3bea0"));},
};
plants.fossil=p=>{box(p,0,.09,0,1.75,.17,.95,"#ad9b7e",.10);const g=node(p,0,.16,0);plants.fern(g,"");g.scale.y=.07;g.traverse(o=>{if(o instanceof T.Mesh)o.material=mat("#776f5b");});};
