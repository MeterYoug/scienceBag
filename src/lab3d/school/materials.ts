import {T,c,tau,node,box,oval,cyl,rod,tube,ring,profile,pan,glassWall,liquid,mat,label,shape,oscillate,mechanism,evidence,segment,mix,connect,link,level,type Library} from "./kit";
import {surface,mesh} from "../spring-materials";
import {softBottle,airPouch} from "../spring-instruments";
function paper(p:T.Group,v:string){
  const sheet=node(p);const origin=p;p=sheet;
  mechanism(origin,(f,q)=>{const falling=q.lesson==="dx-g5a-p35";if(falling){const t=segment(f,0,v==="ball"?.66:1);sheet.position.set(v==="ball"?0:.18*Math.sin(f*Math.PI*3),1.04*(1-t),0);sheet.rotation.z=v==="ball"?0:.23*(1-t)*Math.sin(f*12);}
});
  if(v==="ball"){const g=mesh(p,new T.IcosahedronGeometry(.28,1),mat(c.paper),0,.25,0);g.scale.set(1,.83,.85);return;}
  if(v==="strips"){for(let i=0;i<6;i++)box(p,(i-2.5)*.16,.031,0,.125,.024,.82,c.paper).rotation.y=i*.047;return;}
  const n=v==="stack"?12:v==="reuse"?4:1;for(let i=0;i<n;i++){const g=node(p,.008*Math.sin(i),i*.017,0);if(v==="fold"){
      const dx=1.19/16,arc=2*dx,fold=surface(g,16,3,(t,u)=>[(t-.5)*1.19,.035+(Math.round(t*16)%2)*Math.sqrt(3)*dx,(u-.5)*.73],mat(c.paper));
      const pos=fold.geometry.getAttribute("position");mechanism(fold,(f,q)=>{const rise=Math.sqrt(3)*dx*(q.unit==="平方厘米"?1-segment(f):1);
        const span=16*Math.sqrt(arc*arc-rise*rise);for(let j=0;j<=16;j++)for(let k=0;k<=3;k++)pos.setXYZ(j*4+k,(j/16-.5)*span,.035+j%2*rise,(k/3-.5)*.73);
        pos.needsUpdate=true;fold.geometry.computeVertexNormals();fold.geometry.computeBoundingBox();});
    }else box(g,0,.025,0,1.19,.031,.75,v==="wet"?"#c4c8b7":c.paper);}
  if(v==="stack"||v==="reuse"){
    const bundles=node(p);for(let i=0;i<20;i++)box(bundles,0,.034+i*.031,0,1.16,.027,.72,i%2?c.paper:"#d8d6ba");
    const key=label(bundles,"每层 5 张",.53,.13,0,.07,.41);const pages=p.children.filter(o=>o!==bundles);
    mechanism(bundles,(f,q)=>{const grouped=q.unit==="张";bundles.visible=grouped;pages.forEach(page=>page.visible=!grouped);
      if(!grouped)return;const count=Math.round((q.value??0)/5);bundles.children.forEach((o,i)=>o.visible=o===key||i<count);
      key.position.y=.07+count*.031;key.position.z=.39;key.scale.setScalar(.83+.17*segment(f));});
  }
  if(v==="wet"){const water=oval(p,[0,.048,0],[.53,.008,.32],c.water);mechanism(water,f=>{water.scale.x=.53*(1-.85*segment(f));});}
  if(v==="oil")oval(p,[.09,.047,0],[.26,.009,.18],"#c9b991");
  if(v==="fiber"){mechanism(sheet,f=>{sheet.rotation.x=-.32*segment(f);sheet.position.y=.18*segment(f);});}
  if(v==="fiber")for(let i=0;i<37;i++){const x=.51*Math.sin(i*2.4),z=.28*Math.cos(i*1.91);rod(p,[x,.046,z],[x+.08,.046,z+.04*Math.sin(i)],.004,"#aba68e");}
}
function book(p:T.Group,v:string){
  const bound=v!=="stack";if(!bound){paper(p,"stack");return;}
  for(const s of [-1,1]){const g=node(p,s*.36,.08,0);g.rotation.z=s*.075;box(g,0,0,0,.73,.07,.95,c.green);box(g,0,.066,0,.69,.077,.89,c.paper);
    for(let j=0;j<6;j++)box(g,.03,.112,(j-2.5)*.10,.45-j%3*.06,.006,.012,"#a3a18e");}
  const page=node(p,0,.192);box(page,.315,0,0,.63,.013,.80,c.paper);
  mechanism(page,f=>{page.rotation.z=Math.PI*segment(f);});tube(p,[[0,.16,-.41],[0,.17,0],[0,.16,.41]],.019,c.wood);if(v==="tight"||v==="bound")for(let j=0;j<4;j++)ring(p,[v==="tight"?.21:.05,.145,-.34+j*.22],.047,.011,c.dark);
}
function meshScreen(p:T.Group,v:string){
  const sieve=node(p,0,.41,0);ring(sieve,[0,.20,0],.48,.026,c.metal,true);rod(sieve,[.45,.19,0],[.92,.24,0],.028,c.wood);
  for(let i=-6;i<=6;i++){const x=i*.065,r=Math.sqrt(.47**2-x*x);rod(sieve,[x,.18,-r],[x,.18,r],.007,c.metal);rod(sieve,[-r,.18,x],[r,.18,x],.007,c.metal);}
  pan(p,.50);const fine=Array.from({length:19},(_,i)=>oval(p,[.21*Math.sin(i*2.4),.7,.18*Math.cos(i*2.4)],[.021,.019,.019],v==="tea"||v==="pulp"?c.water:c.light));
  for(let i=0;i<10;i++){const a=i*2.4,r=.085*Math.sqrt(i);oval(sieve,[r*Math.cos(a),.23+.012*(i%3),r*Math.sin(a)],[v==="tea"?.082:.051,.034,v==="tea"?.034:.053],v==="pulp"?c.paper:v==="tea"?"#686b49":"#998f74");}
  const bowl=liquid(p,.33,1);mechanism(p,f=>{sieve.position.x=.034*Math.sin(f*5*tau)*(1-f);
    fine.forEach((m,i)=>{const t=segment(f,.03+(i%7)*.04,.55+(i%7)*.065);m.position.y=mix(.73,.092,t);m.visible=t<1||!["tea","pulp"].includes(v);});
    level(bowl,["tea","pulp"].includes(v)?.13*segment(f,.26,.92):0);evidence(p,{retained:10,passed:fine.filter(m=>m.position.y<.12).length});});
}
function metal(p:T.Group,v:string){
  const coated=v==="paint"||v==="scratch";box(p,0,.05,0,1.17,.086,.65,coated?c.green:c.metal);
  if(v==="rust"||v==="scratch")for(let i=0;i<(v==="rust"?40:11);i++){
    const x=.49*Math.sin(i*2.42),z=v==="scratch"?x*.37:.26*Math.cos(i*.81);oval(p,[x,.099,z],[.046,.008,.032],i%2?"#a56c48":"#94593c");}
  if(v==="dew")for(let i=0;i<19;i++){const droplet=oval(p,[.47*Math.sin(i*2.4),.111,.25*Math.cos(i*.86)],[.031,.028,.031],"#b7cecb");
    mechanism(droplet,f=>{const size=.036*segment(f,(i%4)*.08,1);droplet.scale.set(size,size*.80,size);});}
}
function tray(p:T.Group,v:string){
  const g=node(p);box(g,0,.06,0,1.3,.09,.78,"#839f9a");
  for(const side of [-1,1]){box(g,side*.63,.17,0,.06,.20,.78,c.green);box(g,0,.17,side*.36,1.27,.20,.055,c.green);}
  if(!["leak","stable","tilt","seal","drain"].includes(v))return;
  const water=box(g,0,.13,0,1.15,.075,.62,c.water),puddle=oval(p,[.77,.024,.18],[.26,.022,.17],c.water);
  const stream=link(p,.025,c.blue),plug=ring(g,[.60,.11,.19],.051,.013,c.metal,true);
  mechanism(p,(f,q)=>{const tilted=q.state==="tilt",leaks=q.state==="leak"||tilted,t=leaks?segment(f,.27,.9):0;
    g.rotation.z=tilted?-.24*segment(f,0,.39):0;water.rotation.z=-g.rotation.z;water.scale.y=1-.68*t;
    plug.visible=q.state==="seal"||q.state==="drain";puddle.scale.x=.26*t;puddle.visible=t>0;
    connect(stream,[.65,.13,.19],[.77,.03,.18]);stream.visible=t>0&&t<1;evidence(p,{leak:leaks,spilled:t});},true);
}
function boxParcel(p:T.Group,v:string){
  const parcel=node(p);box(parcel,0,.06,0,.99,.11,.75,c.wood);for(const s of [-1,1]){box(parcel,s*.47,.25,0,.051,.40,.74,c.light);box(parcel,0,.25,s*.35,.96,.40,.046,c.light);}
  const pad=box(parcel,0,.2,0,.85,1,.63,"#a0b3a0"),load=oval(parcel,[0,.34,0],[.18,.20,.16],"#cfbd98");
  const straps=node(parcel);for(const s of [-1,1])tube(straps,[[s*.11,.16,-.23],[s*.11,.45,0],[s*.11,.16,.23]],.033,c.green);
  mechanism(p,(f,q)=>{const k=q.state||v,h=k==="soft"?.19:k==="thin"?.086:.026;
    parcel.position.y=.72*(1-segment(f,0,.49));const compression=h*.64*(segment(f,.49,.64)-segment(f,.64,1));
    pad.scale.y=h-compression;pad.position.y=.12+pad.scale.y/2;load.position.y=.30+pad.scale.y;load.position.x=k==="loose"?.19*segment(f,.49,.84):0;
    straps.visible=k==="strap";evidence(p,{compression,impact:q.value??0});},true);
}
function chute(p:T.Group,v:string){
  const canopy=node(p),r=v==="small"?.48:.77;
  surface(canopy,10,44,(t,u)=>{const a=t*Math.PI/2,b=u*tau;return [r*Math.sin(a)*Math.cos(b),1.16+r*.52*Math.cos(a)-.032*Math.cos(b*8)*Math.sin(a),r*Math.sin(a)*Math.sin(b)];},mat("#c7a269"));
  const cords=Array.from({length:8},()=>link(p,.010,c.light)),load=box(p,0,.15,0,.21,.197,.18,c.green);
  mechanism(p,(f,q)=>{const opening=.35+.65*segment(f,0,.23),time=q.value??(v==="small"?1.1:1.7);
    const fallen=segment(f),height=.85*(1-fallen);canopy.scale.set(opening,1,opening);canopy.position.y=height;load.position.y=.15+height;
    cords.forEach((o,i)=>{const a=i*tau/8;connect(o,[r*opening*Math.cos(a),1.14+height,r*opening*Math.sin(a)],[.08*Math.cos(a),.23+height,.08*Math.sin(a)]);});
    evidence(p,{elapsed:time*fallen,height});});
}
function driver(p:T.Group,v:string){if(v==="strip"){box(p,0,.08,0,.97,.02,.22,"#9bad9e").rotation.z=.12;return;}
  const g=node(p);g.rotation.z=-1.20;profile(g,[[.035,0],[.115,.033],[.135,.15],[.116,.40],[.086,.48],[.055,.5]],c.green);
  rod(g,[0,.48,0],[0,.91,0],.035,c.metal);box(g,0,.96,0,.088,.13,.022,c.metal);if(v==="cross")box(g,0,.96,0,.022,.13,.088,c.metal);}
function airFlow(p:T.Group,v:string,radiator:boolean){
  if(radiator){for(let i=0;i<6;i++)box(p,(i-2.5)*.145,.42,0,.095,.65,.32,"#b8b7a8",.045);rod(p,[-.48,.21,0],[.48,.21,0],.043,c.metal);}
  else{box(p,0,.07,0,1.39,.13,.78,c.wood);for(const s of [-1,1]){const glass=node(p,s*.58,.14,0);glassWall(glass,.22,.68);}box(p,-.52,.24,0,.22,.13,.27,v==="cold"?c.metal:c.red);}
  const route=new T.CatmullRomCurve3([[-.53,.29,0],[-.52,.99,0],[-.43,1.22,0],[.42,1.19,0],[.55,.92,0],[.52,.30,0],[.21,.25,0],[-.30,.25,0]].map(x=>new T.Vector3(...x)),true);
  const beads=Array.from({length:9},(_,i)=>oval(p,[0,0,0],[.030,.043,.030],i%3?c.blue:c.amber));
  const ribbon=box(p,-.53,1.10,.06,.064,.35,.015,c.red);
  mechanism(p,f=>{beads.forEach((b,i)=>{b.visible=v!=="cold";route.getPointAt((i/9+f*.80)%1,b.position);});ribbon.rotation.z=v==="cold"?0:.68*segment(f,.15,.7);});
}
function device(p:T.Group,screen:string){box(p,0,.41,0,1.02,.78,.09,c.dark,.059);label(p,screen,.86,.60,0,.43,.049);}
export const materials:Library={
  paper,book,metal,tray,parcel:boxParcel,chute,driver,sieve:meshScreen,radiator:(p,v)=>airFlow(p,v,true),airbox:(p,v)=>airFlow(p,v,false),
  shapes:(p,v)=>{if(v==="dome"){mesh(p,new T.SphereGeometry(.43,32,18,0,tau,0,Math.PI/2),mat(c.red));cyl(p,0,.007,0,.43,.43,.014,c.red);return;}
    const tri=(x:number,col:string)=>{const g=shape(p,[[-.26,0],[.26,0],[0,.44]],col,.13);g.position.x=x;};
    if(v==="set"||v==="pair"){cyl(p,-.43,.23,0,.22,.22,.46,c.blue);box(p,.13,.20,0,.38,.40,.38,c.red);tri(.64,c.red);}
    else if(v.endsWith("tri"))tri(0,v==="redtri"?c.red:c.amber);else if(v==="reddisc")cyl(p,0,.055,0,.35,.35,.11,c.red);else box(p,0,.08,0,.54,.16,.54,c.blue);},
  sheet:p=>{const g=box(p,0,.07,0,1.10,.051,.67,"#acccc4");g.material=mat("#b0d1c9").clone();g.material.transparent=true;g.material.opacity=.49;},
  pouch:(p,v)=>{if(v==="food"){
    const bag=node(p);const b=airPouch(bag);b.shape(true,false,true);const food=Array.from({length:4},(_,i)=>box(bag,(i-1.5)*.14,.31,.04,.12,.13,.10,c.light));
    mechanism(bag,f=>{const press=Math.sin(f*2*Math.PI)**2;bag.scale.set(1-.15*press,1+.10*press,1);food.forEach((o,i)=>{o.position.y=.31+.07*Math.sin(f*tau+i);o.rotation.z=.44*press;});});
  }else{
    const sack=node(p);sack.scale.z=.74;profile(sack,[[.05,0],[.38,.035],[.47,.23],[.42,.60],[.18,.80],[.16,.88],[.25,1.0],[.19,1.01]],"#8c6850");
    ring(sack,[0,.83,0],.18,.023,c.light,true);tube(sack,[[.17,.84,.04],[.32,.76,.12],[.31,.59,.16]],.018,c.light);
    for(let j=0;j<8;j++){const a=j*tau/8; tube(sack,[[.36*Math.cos(a),.12,.36*Math.sin(a)],[.425*Math.cos(a),.41,.425*Math.sin(a)],[.19*Math.cos(a),.77,.19*Math.sin(a)]],.008,"#af8765");}
  }},bottle:p=>softBottle(p),
  brush:(p,v)=>{const g=node(p);g.rotation.z=-.95;
    const stroke=box(p,.82,.031,.16,.48,.014,.062,c.dark);mechanism(p,f=>{stroke.visible=v==="ink"||v==="tip";stroke.scale.x=Math.max(.001,segment(f,.35,1));stroke.position.x=.62+.24*stroke.scale.x;
      if(stroke.visible){g.rotation.z=-.95-.68*segment(f,0,.34);g.position.x=.34*segment(f,.35,1);}});rod(g,[0,.02,0],[0,.98,0],.037,c.wood);if(v!=="rod"){profile(g,[[.059,.94],[.080,1.01],[.064,1.15],[.001,1.32]],v==="ink"?c.dark:"#a08b72");for(let i=0;i<10;i++){const a=i*tau/10;rod(g,[.065*Math.cos(a),1.01,.065*Math.sin(a)],[.01*Math.cos(a),1.28,.01*Math.sin(a)],.005,c.dark);}}},
  sponge:p=>{const tissue=node(p);mechanism(tissue,f=>{const push=segment(f,0,.48)-segment(f,.54,1);tissue.scale.set(1+.15*push,1-.55*push,1+.09*push);});p=tissue;box(p,0,.17,0,.84,.34,.56,"#c4a35c",.063);for(let i=0;i<24;i++){const x=.35*Math.sin(i*2.4),z=.22*Math.cos(i*.81);oval(p,[x,.342,z],[.025,.007,.022],"#a78d53");}},
  clay:(p,v)=>{if(v==="bowl")pan(p,.48,"#b37d66");else{const lump=oval(p,[0,.23,0],[.36,.23,.29],"#af7d68");mechanism(p,f=>{const t=v==="flat"?segment(f,0,.65):0;lump.scale.set(.36+.16*t,.23-.15*t,.29+.08*t);lump.position.y=lump.scale.y;});}},
  ball:p=>{oval(p,[0,.35,0],[.35,.35,.35],"#b88555");ring(p,[0,.35,0],.349,.010,"#786747");},
  spoon:p=>{oval(p,[-.33,.06,0],[.23,.045,.14],c.metal);rod(p,[-.14,.074,0],[.58,.12,0],.028,c.metal,.043);},
  bell:p=>profile(p,[[.31,0],[.30,.045],[.23,.09],[.17,.30],[.081,.38],[.02,.38]],c.brass),
  dish:(p,v)=>{const r=v==="wide"?.65:.35;pan(p,r,c.metal);const g=node(p,0,.09,0);const water=liquid(g,r*.78,1);mechanism(p,(f,q)=>{const loss=q.value??(v==="wide"?3:1);level(water,(.22-.040*loss*f)*(.35/r)**2,0);evidence(p,{loss:loss*f});});const scale=node(p,0,0,-.70);materials.measure(scale,"");},
  rocks:p=>{for(let i=0;i<6;i++){const g=mesh(p,new T.IcosahedronGeometry(.13+i%3*.045,1),mat(i%2?"#9e9887":"#878778"),.40*Math.sin(i*2.4),.10,.21*Math.cos(i));g.scale.y=.7;}},
  coal:p=>{const g=mesh(p,new T.IcosahedronGeometry(.38,1),mat("#414342"),0,.26,0);g.scale.set(1.25,.73,.80);},
  oil:p=>{cyl(p,0,.45,0,.34,.34,.89,c.blue);for(const y of [.09,.41,.80])ring(p,[0,y,0],.34,.014,c.metal,true);label(p,"油",.25,.20,0,.55,.33);},
  film:p=>{pan(p,.52,c.light);const film=surface(p,15,40,(t,u)=>[.51*t*Math.cos(u*tau),.207,.51*t*Math.sin(u*tau)],mat("#bacbc2"));
    const pos=film.geometry.getAttribute("position");mechanism(p,(f,q)=>{const start=q.from==="dent"?.17:0,depth=mix(start,q.state==="dent"?.17:0,segment(f));
      for(let i=0;i<pos.count;i++){const r=Math.hypot(pos.getX(i),pos.getZ(i))/.51;pos.setY(i,.207-depth*(1-r*r));}
      pos.needsUpdate=true;film.geometry.computeVertexNormals();evidence(p,{membraneDepth:depth});},true);},
  pressure:p=>{const clay=surface(p,26,20,(t,u)=>[(t-.5)*1.34,.23,(u-.5)*.82],mat("#d2c6a3"));
    const pos=clay.geometry.getAttribute("position"),load=box(p,0,.5,0,1,1,.42,c.wood);box(p,0,.03,0,1.35,.06,.83,c.light);
    mechanism(p,(f,q)=>{const w=q.state==="wide"?.65:q.state==="mid"?.45:.29,h=.19/w;
      const depth=.024*(q.value??(q.state==="wide"?2:q.state==="mid"?4:6))*segment(f,.31,1);
      for(let i=0;i<pos.count;i++){const d=Math.max(Math.abs(pos.getX(i))-w/2,Math.abs(pos.getZ(i))-.21);pos.setY(i,.23-depth*(1-segment(d,0,.13)));}
      pos.needsUpdate=true;clay.geometry.computeVertexNormals();load.scale.set(w,h,1);load.position.y=.23+h/2-depth+.20*(1-segment(f,0,.31));evidence(p,{depth,contactArea:w*.42});},true);},
  cushion:p=>box(p,0,.16,0,.95,.29,.68,"#9faf94",.11),
  sandbag:(p,v)=>{const bag=node(p);mechanism(bag,f=>{bag.position.x=mix(-.62,v==="pad"?.025:.44,segment(f,0,.8));});oval(bag,[0,.18,0],[.38,.19,.30],"#a18a68");for(let i=0;i<12;i++)box(bag,(i-5.5)*.048,.20,.287,.024,.012,.012,c.light);if(v==="pad")box(p,.53,.22,0,.21,.42,.63,"#9aa88f",.08);},
  umbrella:(p,v)=>{const g=node(p);if(v==="rack")g.rotation.z=.13;rod(g,[0,.12,0],[0,1.11,0],.023,c.metal);tube(g,[[0,.17,0],[0,.07,0],[-.075,.04,0],[-.12,.12,0]],.027,c.wood);
    surface(g,8,48,(t,u)=>{const a=u*tau,r=.66*t;return [r*Math.cos(a),1.16-.22*t*t-.04*Math.sin(a*5)**2*t,r*Math.sin(a)];},mat(c.green));},
  broom:(p,v)=>{const dust=Array.from({length:11},(_,i)=>oval(p,[-.40,.07,0],[.018,.018,.018],i%2?c.soil:c.light));mechanism(p,f=>{dust.forEach((d,i)=>{d.visible=v==="dry";d.position.set(-.40+.24*(i/10)*f,.07+.45*Math.sin(f*Math.PI)*(i%4)/4,.13*Math.sin(i));});});rod(p,[-.27,.13,0],[.40,1.16,0],.030,c.wood);for(let i=0;i<16;i++)rod(p,[-.24,.29,0],[-.56+i*.03,.035,(i%3)*.034],.021,v==="wet"?"#94ada4":"#bda076");},
  bus:(p,v)=>{const scene=p,vehicle=node(p);p=vehicle;mechanism(vehicle,f=>{vehicle.position.x=v==="road"?mix(-.52,.32,segment(f)):0;});box(p,0,.34,0,1.28,.46,.54,"#bf9f65",.08);for(let i=0;i<4;i++)for(const s of [-1,1])box(p,(i-1.5)*.28,.44,s*.275,.23,.17,.015,"#89a9b4");for(const x of [-.39,.39])for(const s of [-1,1]){const w=cyl(p,x,.16,s*.25,.13,.13,.094,c.dark);w.rotation.x=Math.PI/2;}if(v==="road"){rod(scene,[.86,.03,0],[.86,.98,0],.027,c.metal);oval(scene,[.81,.99,0],[.14,.042,.08],c.light);}},
  drawer:p=>{box(p,0,.26,0,.92,.51,.71,c.wood);const moving=node(p);mechanism(moving,f=>{moving.position.z=.29*segment(f);});box(moving,0,.26,.48,.76,.28,.43,c.light);rod(moving,[-.15,.26,.71],[.15,.26,.71],.025,c.metal);},
  swing:p=>{for(const x of [-.58,.58])for(const s of [-1,1])rod(p,[x,0,s*.34],[x,1.24,0],.039,c.wood);rod(p,[-.65,1.24,0],[.65,1.24,0],.04,c.wood);const g=node(p,0,1.20,0);for(const s of [-1,1])rod(g,[s*.25,0,0],[s*.25,-.91,0],.012,c.light);box(g,0,-.93,0,.63,.05,.28,c.wood);oscillate(g,"x",.32,2);},
  table:p=>{box(p,0,.54,0,1.16,.08,.71,c.wood);for(const s of [-1,1])for(const e of [-1,1])box(p,s*.48,.27,e*.27,.08,.54,.08,c.wood);},
  measure:(p,v)=>{const l=v==="long"?1.7:1.28;box(p,0,.05,0,l,.08,.27,c.light);for(let i=0;i<29;i++)box(p,l*(i/30-.48),.095,.06,.010,.012,i%5?.06:.12,c.dark);},
  hammer:p=>{rod(p,[-.48,.09,0],[.37,.20,0],.048,c.wood);box(p,.39,.20,0,.16,.16,.47,c.metal);},
  tweezers:p=>{for(const s of [-1,1])rod(p,[-.54,.07,0],[.49,.08,s*.11],.037,c.metal,.010);},
  tablet:p=>device(p,"科学笔记"),radio:p=>{device(p,"FM");rod(p,[.36,.80,0],[.67,1.27,0],.011,c.metal);},
  microphone:p=>{rod(p,[0,.03,0],[.12,.68,0],.069,c.dark);oval(p,[.13,.79,0],[.145,.18,.14],c.metal);},
  speaker:p=>{box(p,0,.37,0,.51,.72,.35,c.wood);ring(p,[0,.34,.19],.17,.031,c.dark);oval(p,[0,.34,.18],[.15,.15,.035],c.dark);},
  sign:p=>{rod(p,[0,0,0],[0,.80,0],.03,c.wood);box(p,0,.75,0,.67,.36,.03,c.paper);label(p,"求助",.49,.24,0,.76,.022);},
  flag:p=>{rod(p,[0,0,0],[0,1.17,0],.023,c.wood);shape(p,[[0,1.13],[.58,.99],[0,.82]],c.amber,.012);},
  wall:p=>box(p,0,.43,0,.96,.86,.15,"#b2a895"),
  letter:p=>{box(p,0,.05,0,.93,.07,.63,c.paper);tube(p,[[-.45,.091,-.29],[0,.091,.074],[.45,.091,-.29]],.009,c.wood);},
  recycleBox:p=>{box(p,0,.36,0,.66,.72,.51,c.green);box(p,0,.75,0,.72,.07,.55,c.green);label(p,"回收",.41,.19,0,.45,.26);},
  elements:p=>{
    const cards=["Li","Be","B","Na","Mg","Al"].map((symbol,i)=>{const card=node(p,(i%3-1)*.37,0,(Math.floor(i/3)-.5)*.48);
      box(card,0,.04,0,.34,.06,.45,c.paper);label(card,symbol,.25,.20,0,.075,0,true);return card;});
    const prediction=node(p,0,0,.24);box(prediction,0,.029,0,.34,.05,.45,c.light);label(prediction,"？",.24,.19,0,.059,0,true);
    mechanism(p,(f,q)=>{const checking=q.state==="full",gap=q.state==="gap",move=segment(f);
      prediction.visible=gap||checking;prediction.position.z=.24+(checking?.54*move:0);
      const candidate=cards[4];candidate.visible=!gap;candidate.position.set(checking?.49*(1-move):0,checking?.13*Math.sin(Math.PI*move):0,.24+(checking?.54*(1-move):0));
      if(q.state==="sorted")cards.forEach((card,i)=>{card.position.x=(i%3-1)*.37+Math.sin(i*2.4)*.12*(1-move);});
      else cards.forEach((card,i)=>{if(i!==4)card.position.x=(i%3-1)*.37;});
      evidence(p,{gap,predictionVisible:prediction.visible,checked:checking&&f===1});},true);
  },
  type:p=>{const blocks=[-.24,.24].map((x,i)=>{const block=node(p,x);box(block,0,.17,0,.44,.33,.42,c.wood);
    const glyph=label(block,["日","月"][i],.34,.32,0,.34,0,true);glyph.scale.x=-1;return block;});
    const sheet=node(p);box(sheet,0,0,0,1.02,.015,.53,c.paper);const impression=node(sheet);
    label(impression,"日 月",.71,.28,0,.014,0,true);
    mechanism(p,(f,q)=>{const k=q.state;blocks.forEach((g,i)=>g.position.z=(k==="loose"?1-segment(f):0)*(i?-.24:.14));
      sheet.visible=k==="press"||k==="print";sheet.position.set(0,.36+.45*(k==="print"?segment(f,.42,1):1-segment(f,0,.65)),k==="print"?.57*segment(f,.42,1):0);
      impression.visible=k==="print"&&f>.44;blocks.forEach(o=>{(o.children[0] as T.Mesh).material=mat(k==="ink"||k==="press"?c.dark:c.wood);});},true);},
  chart:p=>{box(p,0,.38,0,1.2,.72,.055,c.paper);for(let i=0;i<9;i++){const h=.17+.32*Math.sin((i+1)*Math.PI/10);box(p,(i-4)*.112,.14+h/2,.035,.067,h,.022,c.green);}},
  poster:(p,v)=>{box(p,0,.53,0,1.24,1.02,.046,c.paper);label(p,v==="data"?"实验记录":"作品介绍",1.02,.19,0,.90,.027);if(v==="data")for(let i=0;i<4;i++)box(p,(i-1.5)*.20,.28+i*.035,.037,.13,.21+i*.07,.021,c.green);else label(p,"我们的装置",.79,.26,0,.52,.027);},
  gas:(p,v)=>{const n=v==="nitrogen"?78:v==="oxygen"?21:1;box(p,0,.027,0,1.46,.054,1.46,c.paper);
    for(let i=0;i<100;i++)oval(p,[(i%10-4.5)*.137,.089,(Math.floor(i/10)-4.5)*.137],[.050,.044,.050],i<n?c.blue:"#d4d6c8");},
};
