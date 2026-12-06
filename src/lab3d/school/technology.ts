import {T,c,tau,node,box,oval,cyl,rod,tube,ring,profile,shape,label,stand,mat,mechanism,evidence,segment,mix,clamp,link,connect,type P,type Library} from "./kit";
import {mesh,surface} from "../spring-materials";
import {apparatus} from "./apparatus";
import {animals} from "./animals";
function base(p:T.Group,w=1.86){box(p,0,.055,0,w,.11,.75,c.wood,.055);}
function beam(p:T.Group,a:P,b:P,color="#deb75d"){return rod(p,a,b,.015,color);}
function plate(p:T.Group,x:number,h:number,color=c.paper){return box(p,x,h/2+.10,0,.055,h,.65,color);}
function lamp(p:T.Group,v:string){
  cyl(p,0,.06,0,.28,.33,.12,c.dark);profile(p,[[.16,0],[.17,.20],[.12,.25],[.14,.27]],c.brass,0,.10);
  for(let j=0;j<4;j++)ring(p,[0,.15+j*.041,0],.16,.013,c.metal,true);
  const bulb=profile(p,[[.10,0],[.14,.10],[.24,.23],[.25,.34],[.18,.45],[.03,.50]],v==="off"?"#abbab4":"#eed494",0,.35);
  const glass=mat("#b7b9a9").clone();bulb.material=glass;
  const light=(on:boolean)=>{glass.color.set(on?"#ffe3a2":"#a2a99f");glass.emissive.set(on?"#e8a848":"#000");glass.emissiveIntensity=on?.66:0;};
  light(v!=="off");return light;
}
function supply(p:T.Group,closed:boolean,a:P,b:P){
  const g=node(p,-.61,.12,.41);
  box(g,0,.09,0,.72,.15,.30,c.dark);rod(g,[-.29,.18,0],[.04,.18,0],.088,c.green);
  label(g,"+",.09,.075,.025,.21,.082);
  for(const x of [.18,.31])oval(g,[x,.18,.04],[.035,.03,.035],c.brass);
  rod(g,[.04,.18,0],[.17,.18,.04],.016,c.metal);
  const pivot=node(g,.17,.19,.04);rod(pivot,[0,0,0],[.14,0,0],.017,c.metal);
  tube(p,[a,[a[0]-.08,.12,a[2]-.12],[-1,.14,.11],[-.90,.30,.41]],.017,c.red);
  tube(p,[b,[b[0]+.12,.13,b[2]+.16],[.03,.14,.48],[-.30,.31,.45]],.017,c.dark);
  const set=(drive:number)=>{pivot.rotation.z=(1-clamp(drive))*.82;return drive===1;};
  set(closed?1:0);return set;
}
function wheel(p:T.Group,v:string){const g=node(p,0,.62,0);for(let i=0;i<8;i++){const a=i*tau/8;const o=box(g,.32*Math.cos(a),.32*Math.sin(a),0,.39,.09,.23,c.wood);o.rotation.z=a;}ring(g,[0,0,0],.48,.034,c.wood);stand(p,.62);mechanism(p,f=>{g.rotation.z=v==="off"?0:f*tau;evidence(p,{turns:v==="off"?0:f});});}
function motor(p:T.Group,v:string){
  base(p);const housing=cyl(p,-.22,.37,0,.23,.23,.56,c.metal);housing.rotation.z=Math.PI/2;
  for(let i=0;i<5;i++)box(p,-.41+i*.096,.54,0,.035,.033,.24,c.dark);rod(p,[-.02,.37,0],[.31,.37,0],.04,c.brass);
  const fan=node(p,.34,.37,0);for(let i=0;i<4;i++){const a=i*tau/4;const b=oval(fan,[0,.21*Math.cos(a),.21*Math.sin(a)],[.035,.23,.12],c.green);b.rotation.x=a+.19;}
  tube(p,[[-.48,.34,.13],[-.63,.11,.24],[-.82,.14,.26]],.020,c.red);
  fan.rotation.x=v==="off"?0:.25;return fan;
}
function panel(p:T.Group,thermal=false){
  const board=node(p,0,.49,0);board.rotation.x=-.92;
  box(board,0,0,0,1.39,.86,.09,c.metal);
  if(thermal){for(let i=0;i<7;i++)rod(board,[-.54+i*.18,-.35,.092],[-.54+i*.18,.35,.092],.053,"#4f6871");}
  else{for(let i=0;i<6;i++)for(let j=0;j<3;j++){const x=(i-2.5)*.215,y=(j-1)*.26;box(board,x,y,.057,.199,.247,.021,"#40596e");for(const s of [-1,1])box(board,x+s*.044,y,.071,.005,.238,.004,"#adc0c0");}}
  rod(p,[-.50,.03,-.24],[-.50,.63,-.24],.034,c.metal);rod(p,[.50,.03,-.24],[.50,.63,-.24],.034,c.metal);
}
function scope(p:T.Group,micro:boolean){
  if(micro){base(p,.88);tube(p,[[-.27,.12,-.04],[-.39,.61,-.04],[-.29,1.04,-.04],[.04,1.13,0]],.077,c.green);
    rod(p,[.12,.76,0],[-.05,1.34,0],.084,c.metal);rod(p,[-.04,1.33,0],[-.09,1.48,0],.073,c.dark);box(p,.07,.55,0,.52,.06,.46,c.dark);box(p,.08,.60,0,.31,.015,.13,"#bad1c4");
    ring(p,[-.29,.88,.09],.094,.029,c.dark);oval(p,[.06,.24,0],[.12,.031,.12],c.metal);}
  else{for(let i=0;i<3;i++){const a=i*tau/3;rod(p,[.41*Math.cos(a),.03,.41*Math.sin(a)],[0,.80,0],.038,c.wood);}rod(p,[-.48,.75,0],[.53,1.16,0],.11,c.blue,.16);rod(p,[-.60,.71,0],[-.47,.76,0],.066,c.dark);oval(p,[.55,1.17,0],[.045,.16,.15],"#92aebb");}
}
const colors=["#b65f53","#d29457","#d5bd67","#7aa57b","#699eaf","#7381af","#9181a8"];
export const technology:Library={
  bulb:(p,v)=>{const light=lamp(p,v),set=supply(p,v!=="off",[-.12,.16,0],[.12,.18,0]);
    const drive=(n:number)=>{const powered=set(n);light(powered);evidence(p,{drive:n,powered});};p.userData.drive=drive;
    mechanism(p,(f,q)=>drive(q.drive??(q.state==="off"?1-segment(f,0,.44):segment(f,0,.44))),true);},torch:p=>{rod(p,[-.58,.17,0],[.32,.18,0],.14,c.green,.15);rod(p,[.29,.18,0],[.58,.18,0],.13,c.metal,.235);},
  light:(p,v)=>{base(p,2.2);const l=node(p,-.85,.12);l.scale.setScalar(.5);lamp(l,"on");
    const screen=plate(p,.94,.9),face=mat(c.paper).clone();screen.material=face;
    const spot=oval(p,[.905,.43,0],[.014,.07,.07],c.amber);spot.material=new T.MeshBasicMaterial({color:"#ffe6a3"});
    const slab=plate(p,.05,.77,v==="block"?c.wood:"#aec9c6");const glass=mat("#b4c9bf").clone();slab.material=glass;
    const block=box(p,0,.31,0,.26,.27,.26,c.blue),incoming=link(p,.015,c.amber),rays=Array.from({length:5},()=>link(p,.012,c.amber));
    const paper=box(p,.03,.43,0,.027,.40,.32,c.paper);const eye=node(p,.82,.48,.23);oval(eye,[0,0,0],[.12,.08,.09],c.paper);oval(eye,[-.046,0,.078],[.049,.055,.017],c.dark);
    mechanism(p,(f,q)=>{const k=q.state,offset=.49*(1-segment(f,0,.45));slab.position.z=offset;
      glass.transparent=k==="clear"||k==="frost";glass.opacity=k==="clear"?.19:k==="frost"?.63:1;
      glass.color.set(k==="block"?c.wood:"#b4c9bf");const vision=k==="eye",lesson=q.lesson,sequence=vision&&q.stage===1&&["dx-g5b-p12","dx-g6a-p12"].includes(lesson??"");
      const paperTarget=lesson==="dx-g6a-p12";eye.visible=vision;block.visible=vision&&!paperTarget;paper.visible=vision&&paperTarget;slab.visible=screen.visible=!vision;
      const cut=offset<=.325,brightness=cut&&k==="block"?0:cut&&k==="frost"?.44:1;
      face.color.set(brightness===0?"#78796d":brightness<1?"#d4c8a8":"#f2ddb0");face.emissive.set(brightness===0?"#000":"#564626");face.emissiveIntensity=brightness;
      spot.visible=!vision&&brightness>0;spot.scale.set(.014,brightness<1?.17:.07,brightness<1?.15:.07);
      (spot.material as T.MeshBasicMaterial).color.set(brightness<1?"#e8d3a4":"#fff09b");
      const index=q.index??0,arrival=vision?(sequence?(index===0?.30*segment(f):index===1?mix(.30,1,segment(f)):1):segment(f,0,.42)):1;
      connect(incoming,[-.83,.43,0],[mix(-.83,.018,arrival),.43,0]);
      const last=paperTarget?2:3;
      const reflection=!vision?1:!sequence?segment(f,.42,.90):index<2?0:index<last?.48*segment(f):mix(last===3?.48:0,1,segment(f));
      rays.forEach((r,i)=>{const spread=k==="frost"&&cut?(i-2)*.083:0;
        connect(r,[.08,.43,0],[mix(.08,vision?.82:.90,reflection),.43+spread,vision?.23*reflection:spread*.73]);
        r.visible=reflection>0&&brightness>0&&(i===2||k==="frost"&&cut);});
      evidence(p,{brightness,incoming:arrival,reflected:reflection,eyeReached:vision&&reflection===1});},true);},
  pinholes:p=>{base(p,2.26);const boards:T.Group[]=[];
    for(let i=0;i<3;i++){const g=node(p,-.45+i*.44,.49);boards.push(g);if(i===1)g.name="middle-aperture";
      const outline=new T.Shape();outline.moveTo(-.29,-.35);outline.lineTo(.29,-.35);outline.lineTo(.29,.35);outline.lineTo(-.29,.35);outline.closePath();
      const hole=new T.Path();hole.absarc(0,0,.064,0,tau,true);outline.holes.push(hole);
      mesh(g,new T.ExtrudeGeometry(outline,{depth:.031,bevelEnabled:false}),mat(c.green)).rotation.y=Math.PI/2;}
    const l=node(p,-.98,.15,0);l.scale.setScalar(.46);lamp(l,"on");
    const screen=plate(p,.96,.84),face=mat(c.paper).clone();screen.material=face;screen.rotation.y=-.29;
    const ray=link(p,.019,"#efc45d"),spot=oval(p,[.925,.49,.009],[.034,.094,.092],"#ffd661");spot.material=new T.MeshBasicMaterial({color:"#fff083"});
    mechanism(p,(f,q)=>{const end=q.state==="offset"?.23:0,start=q.from==="offset"?.23:q.from==="aligned"?0:end===0?.23:0;
      const offset=q.drive!==undefined?.23*clamp(q.drive):mix(start,end,segment(f));boards[1].position.z=offset;
      const lit=Math.abs(offset)<.064;spot.visible=lit;face.color.set(lit?"#f2ddb0":"#78796d");face.emissive.set(lit?"#5c4d28":"#000");
      const hit=lit?.927:boards[1].position.x;connect(ray,[-.93,.49,0],[hit,.49,0]);
      evidence(p,{offset,screenLit:lit,rayEnd:hit});},true);},
  mirror:p=>{base(p,1.95);const mirror=node(p,0,.49);mirror.name="optical-mirror";box(mirror,0,0,0,.66,.71,.046,c.dark);box(mirror,0,0,.031,.62,.65,.014,"#b3d3da");
    const ray=link(p,.017,c.amber),reflected=link(p,.017,c.amber),normal=link(p,.008,c.blue);
    const radius=.90;surface(p,36,2,(t,u)=>{const theta=(-.07+t*.66)*Math.PI;return [radius*Math.sin(theta),.32+.32*u,.04+radius*Math.cos(theta)];},mat(c.paper));
    const mark=oval(p,[0,.49,0],[.045,.049,.035],c.amber);mark.material=new T.MeshBasicMaterial({color:"#f6b134"});
    mechanism(p,(f,q)=>{const degrees=q.value??(q.state==="low"?15:q.state==="mid"?30:45);
      const a=mix(q.previousValue??0,degrees,segment(f))*Math.PI/180;mirror.rotation.y=a;
      connect(ray,[0,.49,.84],[0,.49,.04]);connect(normal,[0,.49,.04],[.50*Math.sin(a),.49,.04+.50*Math.cos(a)]);
      const x=(radius-.018)*Math.sin(2*a),z=.04+(radius-.018)*Math.cos(2*a);
      connect(reflected,[0,.49,.04],[x,.49,z]);mark.position.set(x,.49,z);
      evidence(p,{incidence:a,reflection:a,screenX:x,screenZ:z});},true);},
  prism:p=>{base(p,2.06);const prism=shape(p,[[-.24,0],[.24,0],[0,.49]],"#b4cec8",.42);prism.material=mat("#b8d5ce").clone();prism.material.transparent=true;prism.material.opacity=.55;
    plate(p,.91,.83);beam(p,[-.98,.35,0],[0,.35,0],c.paper);
    const bands=colors.map((color,i)=>{const patch=box(p,.876,.29+i*.054,-.12+i*.04,.014,.057,.12,color);patch.material=new T.MeshBasicMaterial({color});return patch;});
    const plain=oval(p,[.871,.35,0],[.017,.055,.058],c.paper);plain.material=new T.MeshBasicMaterial({color:"#fff2c7"});
    const white=beam(p,[0,.35,0],[.88,.35,0],c.paper),rays=colors.map((color,i)=>beam(p,[0,.35,0],[.88,.29+i*.054,-.12+i*.04],color));
    mechanism(p,(f,q)=>{const z=mix(q.from==="spectrum"?-.20:.38,q.state==="spectrum"?-.20:.38,segment(f));
      prism.position.set(0,.12,z);const enters=z<=0;white.visible=plain.visible=!enters;rays.forEach((r,i)=>{r.visible=bands[i].visible=enters;});evidence(p,{spectrum:enters,screenBands:enters?7:0});},true);},
  refract:(p,v)=>{if(v!=="dry"){const cup=node(p);apparatus.glass(cup,"water");}
    rod(p,[-.17,.09,0],[.38,1.34,.06],.023,c.wood);
    const image=link(p,.017,c.amber);
    mechanism(p,f=>{const angle=mix(.22,.72,segment(f)),refracted=Math.asin(Math.sin(angle)/1.33);
      const depth=.45*Math.tan(refracted)/Math.tan(angle);
      connect(image,[.03,.55,.025],[-.17,.55-depth,.025]);image.visible=v!=="dry";evidence(p,{apparentDepth:depth});});},
  silhouette:p=>{base(p,2.08);const bear=node(p,0,.14,.52);bear.scale.setScalar(.38);animals.bear(bear,"");
    const l=node(p,-.88,.14);l.scale.setScalar(.48);lamp(l,"on");plate(p,.87,1.11);
    const shadow=node(p,.835,.47);oval(shadow,[0,0,0],[.019,.20,.22],"#747260");oval(shadow,[0,.20,.07],[.019,.11,.12],"#747260");
    for(const z of [-.11,.11])oval(shadow,[0,.30,z+.07],[.018,.046,.043],"#747260");
    const ray=link(p,.014,c.amber);mechanism(p,(f,q)=>{const side=q.state==="side",offset=side?.54*segment(f):.54*(1-segment(f));
      bear.position.z=offset;const blocked=offset<.22;shadow.visible=blocked;shadow.position.z=offset*1.8;
      connect(ray,[-.83,.43,0],[blocked?-.15:.83,.43,0]);evidence(p,{blocked,shadow:shadow.visible});},true);},
  coil:(p,v)=>{base(p,2.34);rod(p,[-.52,.44,0],[.52,.44,0],.082,c.metal);
    const pts:P[]=[];for(let i=0;i<=200;i++){const a=i*tau/12;pts.push([-.38+i*.0038,.44+.11*Math.cos(a),.11*Math.sin(a)]);}tube(p,pts,.018,"#b87950");
    const contact=supply(p,v==="on",[-.38,.54,0],[.38,.54,0]);
    const washers=Array.from({length:3},(_,i)=>ring(p,[.51,.13+i*.036,0],.088,.020,c.metal,true));
    const compass=node(p,.91,.115,.17);cyl(compass,0,.032,0,.21,.22,.058,c.paper);
    const needle=node(compass,0,.076,0);for(const side of [-1,1]){
      const half=shape(needle,[[0,-.033],[side*.17,0],[0,.033]],side===1?c.red:c.blue,.012);half.rotation.x=-Math.PI/2;}
    const set=(drive:number,response:number)=>{const powered=contact(drive);
      washers.forEach((w,i)=>w.position.y=.13+i*.036+.17*response);needle.rotation.y=Math.PI/2-1.13*response;
      evidence(p,{drive,powered,washerHeight:washers[0].position.y,needleAngle:needle.rotation.y});};
    p.userData.drive=(d:number)=>set(d,d===1?1:0);
    mechanism(p,(f,q)=>{if(q.drive!==undefined){p.userData.drive(q.drive);return;}
      const on=q.state==="on",drive=on?segment(f,0,.39):1-segment(f,0,.39);
      const t=on?clamp((f-.39)/.61):f;
      const response=f===1?1:1-Math.exp(-5.5*t)*Math.cos(t*6.6);
      set(drive,on?(drive===1?response:0):1-response);},true);},
  motor:(p,v)=>{const rotor=motor(p,v),contact=supply(p,v!=="off",[-.42,.35,-.11],[-.35,.32,-.14]);
    const post=node(p,.78,0,.04);stand(post,.75);const ribbon=node(post,0,.74);box(ribbon,0,-.18,0,.065,.36,.016,c.red);
    mechanism(p,(f,q)=>{const drive=q.drive??(q.state==="off"?0:segment(f,0,.30)),on=contact(drive);
      const coast=q.state==="off"&&q.from==="on"?1-(1-f)**3:0;rotor.rotation.x=on?tau*3*segment(f,.30,1):tau*.68*coast;
      ribbon.rotation.z=on?.86*segment(f,.41,.84):coast?.86*(1-segment(f,0,.87)):0;evidence(p,{drive,powered:on,rotation:rotor.rotation.x,ribbon:ribbon.rotation.z});},true);},
  windmill:p=>wheel(p,"on"),turbine:p=>wheel(p,"on"),panel:p=>panel(p),solarTube:p=>panel(p,true),
  solarDish:p=>{stand(p,.52);const d=profile(p,[[.04,0],[.23,.06],[.52,.22],[.60,.29],[.58,.31],[.32,.16],[.06,.05]],c.metal,0,.54);d.rotation.z=-.36;},
  crank:(p,v)=>{const rotor=motor(p,v),handle=node(p,-.60,.38,0);tube(handle,[[0,0,0],[-.12,0,0],[-.12,.26,0],[-.28,.26,0]],.037,c.brass);
    const l=node(p,.87,.10,0);l.scale.setScalar(.52);const light=lamp(l,v);
    mechanism(p,(f,q)=>{const turning=q.state!=="off"&&f>0;handle.rotation.x=turning?f*tau:0;rotor.rotation.x=handle.rotation.x*3;
      const output=turning&&(q.stage!==1||q.lesson!=="dx-g5b-p26"||(q.index??0)>=2);light(output);evidence(p,{powered:output,turns:turning?f:0});},true);},
  buzzer:p=>{cyl(p,0,.17,0,.37,.40,.32,c.dark);const plate=cyl(p,0,.34,0,.32,.34,.035,c.metal);
    mechanism(plate,f=>{plate.position.y=.34+.044*Math.sin(f*6*tau)*(1-f);});for(let i=0;i<5;i++)box(p,0,.368,(i-2)*.074,.34,.009,.024,c.dark);},
  battery:p=>{cyl(p,0,.37,0,.19,.19,.71,c.green);cyl(p,0,.72,0,.19,.19,.047,c.metal);cyl(p,0,.76,0,.072,.072,.053,c.brass);label(p,"+",.14,.12,0,.61,.19);},
  microscope:p=>scope(p,true),telescope:p=>scope(p,false),
  binoculars:p=>{for(const s of [-1,1]){rod(p,[s*.21,.24,-.36],[s*.21,.24,.31],.17,c.dark,.23);oval(p,[s*.21,.24,.32],[.191,.19,.025],"#82a4aa");}box(p,0,.28,0,.33,.12,.20,c.metal);},
  satellite:p=>{box(p,0,.48,0,.36,.42,.35,c.brass);for(const s of [-1,1]){const g=node(p,s*.62,.47,0);g.scale.setScalar(.56);panel(g);}const d=node(p,0,.62,0);d.scale.setScalar(.44);technology.solarDish(d,"");},
  rover:p=>{box(p,0,.27,0,.71,.22,.46,c.light);for(const s of [-1,1])for(let i=0;i<3;i++){const w=cyl(p,(i-1)*.28,.15,s*.25,.12,.12,.09,c.dark);w.rotation.x=Math.PI/2;}rod(p,[.22,.38,0],[.22,.76,0],.035,c.metal);box(p,.22,.79,0,.18,.12,.21,c.dark);},
  atomicClock:p=>{box(p,0,.34,0,.98,.67,.35,c.dark);label(p,"10:09:36",.80,.21,0,.45,.183);for(let i=0;i<3;i++)ring(p,[(i-1)*.19,.19,.19],.040,.012,c.metal);},
  camera:p=>{box(p,0,.34,0,.78,.49,.28,c.dark);box(p,.17,.63,0,.24,.09,.21,c.metal);rod(p,[0,.35,.14],[0,.35,.36],.16,c.dark,.19);oval(p,[0,.35,.37],[.141,.141,.021],"#7795a2");},
  circuit:(p,v)=>{const g=node(p);g.rotation.z=v==="broken"?.16:0;box(g,0,.05,0,.96,.07,.61,c.green);for(let i=0;i<4;i++){box(g,(i%2-.5)*.43,.13,Math.floor(i/2)*.24-.10,.20,.10,.13,c.dark);for(let j=0;j<5;j++)box(g,(i%2-.5)*.43+(j-2)*.035,.094,Math.floor(i/2)*.24,.019,.016,.19,c.brass);}if(v==="parts"){const b=node(p,.78);b.scale.setScalar(.48);technology.battery(b,"");}},
  plane:p=>{oval(p,[0,.32,0],[.77,.105,.115],"#e1ddc8");for(const s of [-1,1]){const wing=shape(p,[[.2,0],[-.07,s*.90],[-.29,s*.91],[-.13,0]],"#adbdc0",.027);wing.rotation.x=-Math.PI/2;wing.position.y=.34;const tail=oval(p,[-.56,.40,s*.16],[.15,.022,.18],c.blue);tail.rotation.y=s*.28;}shape(p,[[-.67,.36],[-.63,.62],[-.48,.38]],c.blue,.035);},
};
