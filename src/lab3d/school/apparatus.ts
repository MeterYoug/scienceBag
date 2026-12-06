import {T,c,tau,finish,node,box,oval,cyl,rod,tube,ring,profile,shape,label,ticks,stand,pan,glassWall,liquid,mat,spin,mechanism,evidence,segment,mix,clamp,level,connect,link,type Library,type P} from "./kit";
import {syringe as makeSyringe, paperclip,handFan,paperWheel} from "../spring-instruments";
import {surface,mesh} from "../spring-materials";

export function cart(p:T.Group){
  const g=node(p);box(g,0,.25,0,1.04,.17,.62,c.wood);
  const block=box(g,0,.46,0,.24,.24,.26,c.amber);
  const wheels:T.Group[]=[];
  for(const z of [-.34,.34])for(const x of [-.34,.34]){
    const hub=node(g,x,.15,z);wheels.push(hub);cyl(hub,0,0,0,.14,.14,.078,c.dark).rotation.x=Math.PI/2;
    box(hub,0,0,Math.sign(z)*.042,.019,.22,.012,c.brass);
  }
  const cord=tube(g,[[-.52,.27,0],[-.86,.24,.03],[-1.12,.38,.09]],.018,c.light);
  const obstacle=box(p,.62,.21,0,.20,.39,.52,c.green);
  box(p,0,.008,0,3.52,.03,.91,c.light);ticks(p,-1.6,.046,.43,3.2,16);
  mechanism(p,(f,q)=>{
    const hit=["bump","far","pad"].includes(q.state),pull=q.state==="pull";
    const distance=q.unit==="厘米/秒"?(Number(q.label?.match(/\d+/)?.[0])||120)/100:
      q.unit==="厘米"&&!hit?(q.value??80)/70:q.unit==="格"?(q.value??5)*.24:q.state==="slow"?.66:q.state==="fast"?1.65:1.10;
    const travel=hit?1.01*segment(f,0,.60):distance*f;
    const prior=q.lesson==="dx-g5a-p39"?(q.readings??[]).slice(0,q.index??0).reduce((a,b)=>a+b,0)*.24:0;
    g.position.x=(pull?1:-1)*(.92-travel-prior);cord.visible=pull;obstacle.visible=hit;
    obstacle.position.x=.72+(hit?(q.value??(q.state==="far"?8:3))*.055*segment(f,.60,.96):0);
    block.position.x=hit?.23*segment(f,.60,.79):0;
    wheels.forEach(w=>w.rotation.z=(pull?1:-1)*(prior+travel)/.14);
    evidence(p,{travel, wheelAngle:wheels[0].rotation.z});
  },true);
}
function board(p:T.Group,v:string){
  for(const s of [-1,1])box(p,s*.79,.28,0,.27,.56,.65,c.wood);
  const deck=surface(p,12,32,(t,u)=>[(u-.5)*1.91,v==="flat"?.60:.58+.072*(Math.round(t*12)%2),(t-.5)*.71],finish("#90afa7","paper"));
  const points=deck.geometry.getAttribute("position"),bent=points.clone();
  for(let i=0;i<points.count;i++){const span=points.getX(i)/.79;bent.setY(i,points.getY(i)-.28*Math.max(0,1-span*span)**2);}
  deck.geometry.morphAttributes.position=[bent];deck.updateMorphTargets();deck.name="paper-deck";
  if(p.userData.schoolInstrument!=="bridge")return;
  const weights=cargo(p);
  mechanism(p,(f,q)=>{
    const n=q.count??0,old=q.previousCount??0,max=q.capacity??5;
    const bend=(count:number)=>count>max?1:.35*count/Math.max(1,max);
    const deflection=mix(bend(old),bend(n),segment(f,.38,.92));
    deck.morphTargetInfluences![0]=deflection;
    weights(n,old,f,(v==="flat"?.60:.65)-.28*deflection);
    evidence(p,{weights:n,deflection});
  });
}
function cargo(p:T.Group){
  const pieces:T.Object3D[]=[];
  return (count:number,previous:number,f:number,height:number)=>{
    while(pieces.length<count)pieces.push(ring(p,[0,0,0],.14,.032,c.metal,true));
    pieces.forEach((w,i)=>{
      w.visible=i<count;w.position.y=height+.033+i*.063+(i>=previous?.37*(1-segment(f,0,.38)):0);
    });
  };
}
export function boat(p:T.Group,v:string){
  const floating=node(p,0,.18),hull=node(floating),weights=cargo(floating);
  surface(hull,22,24,(t,u)=>{const a=u*tau,s=Math.sin(a),q=Math.cos(a);return [(1.01-.19*(1-t))*Math.sign(q)*Math.abs(q)**.63,.07+t*(.34+.12*Math.abs(q)**4),(.71+.29*t)*Math.sign(s)*Math.abs(s)**.65];},mat("#acb6b4"));
  oval(hull,[0,.08,0],[.86,.055,.80],"#a1acaa");
  hull.scale.z=v==="narrow"?.32:.48;
  if(p.userData.schoolInstrument!=="boat"){floating.position.y=0;return;}
  for(const x of [-1,1])box(p,x*1.12,.18,0,.018,.34,1.05,c.glass);
  const water=liquid(p,1,.10);water.scale.set(1.46,1,.75);water.position.y=.23;
  const mark=(y:number,col:string)=>rod(p,[-1.09,y,.55],[1.09,y,.55],.009,col);
  mark(.28,c.blue);const hullMarks=node(hull);
  for(let i=0;i<4;i++)rod(hullMarks,[-.26,.10+.050*i,.78+i*.042],[-.10,.10+.050*i,.78+i*.042],.011,i%2?c.red:c.dark);
  const countFor=(s?:string)=>s==="loaded"?2:s==="one"?1:0;
  mechanism(p,(f,q)=>{
    const n=q.count??countFor(q.state),old=q.previousCount??countFor(q.from);
    const max=q.capacity??4,t=clamp((f-.38)/.62),response=t===1?1:1-Math.exp(-5.4*t)*(Math.cos(8*t)+.675*Math.sin(8*t));
    const load=mix(old,n,response);
    const beam=q.state==="narrow"?.32:.48,draft=load*(q.capacity!==undefined?.23/(max+1):.05)*(.48/beam);
    hull.scale.z=beam;floating.position.y=.18-draft;floating.rotation.z=(n>max?.20:0)*t+(q.offset??0)*.06*load;
    weights(n,old,f,.14);
    evidence(p,{weights:n,draft,waterline:.28,hullHeight:floating.position.y});
  },true);
}
function spring(p:T.Group){
  const lengths:Record<string,number>={rest:.85,mid:1.05,long:1.32,compress:.77,short:.62,shortest:.46};
  box(p,0,.07,0,.68,.14,.59,c.dark);box(p,-.25,.85,-.15,.072,1.52,.08,c.wood);ticks(p,-.245,.19,-.097,1.24,12,true);
  const coils=node(p,0,.15),pts:P[]=[];for(let i=0;i<=112;i++){const a=i*tau/14;pts.push([.138*Math.cos(a),i/112,.138*Math.sin(a)]);}
  tube(coils,pts,.022,c.metal);const cap=node(p);cyl(cap,0,0,0,.194,.19,.058,c.brass);rod(cap,[-.20,0,.03],[.04,0,.03],.017,c.red);
  mechanism(p,(f,q)=>{const h=mix(lengths[q.from??"rest"]??.85,lengths[q.state]??.85,segment(f));coils.scale.y=h;cap.position.y=.17+h;evidence(p,{springLength:h});},true);
}
function wheel(p:T.Group,r:number){
  ring(p,[0,0,0],r,.045,c.wood);for(let i=0;i<8;i++){const a=i*tau/8;rod(p,[0,0,0],[r*Math.cos(a),r*Math.sin(a),0],.025,c.wood);}const hub=cyl(p,0,0,0,.09,.09,.17,c.metal);hub.rotation.x=Math.PI/2;
}
function dial(p:T.Group,r:number,text:string){
  const face=cyl(p,0,.09,0,r,r,.12,c.light);for(let i=0;i<24;i++){const a=i*tau/24;rod(p,[r*.83*Math.sin(a),.157,r*.83*Math.cos(a)],[r*.94*Math.sin(a),.157,r*.94*Math.cos(a)],.008,c.dark);}
  if(text)label(p,text,r*.66,.16,0,.16,-r*.55,true);return face;
}
function waterclock(p:T.Group){
  const lower=node(p,.37,0,.04);glassWall(lower,.40,.73);const received=liquid(lower,.36,1);ticks(lower,.15,.11,.361,.52,10,true);
  box(p,-.48,.58,-.10,.10,1.16,.18,c.wood);box(p,-.25,1.13,-.10,.58,.08,.42,c.wood);
  const top=node(p,-.15,1.17,-.10);glassWall(top,.39,.67);const source=liquid(top,.35,1);
  tube(p,[[.12,1.20,0],[.31,1.17,.03],[.33,1.03,.04]],.033,c.metal);
  const drops=Array.from({length:5},()=>oval(p,[.33,.9,.04],[.025,.038,.025],c.blue));
  const lines=[.22,.43,.57].map(h=>ring(lower,[0,h,0],.389,.009,c.brass,true));
  const feed=tube(p,[[-.67,1.97,-.14],[-.44,1.97,-.14],[-.35,1.80,-.14]],.027,c.metal);
  mechanism(p,(f,q)=>{
    const series=/第[一二三123]|分钟时|再过/.test(q.label??""),idx=q.index??0;
    const readings=q.readings??[],sum=readings.reduce((a,b)=>a+b,0);
    const baseline=series&&sum?readings.slice(0,idx).reduce((a,b)=>a+b,0):0;
    const start=q.state==="empty"?0:sum&&series?.52*baseline/sum:series&&idx>1?.21:0;
    const amount=q.state==="empty"?0:q.value!==undefined?.52*q.value/(series?sum||q.value:Math.max(1,...readings,q.value)):
      q.state==="high"?(series?.21:.46):q.state==="mid"?.30:series?.21:.19;
    const constant=q.state==="feed"||q.lesson==="dx-g4b-p41"&&q.stage===1;
    const elapsed=clamp((f-.04)/.96),passed=constant?elapsed:elapsed+.13*elapsed*(1-elapsed),volume=start+amount*passed;
    const head=series?.6-start*.76:q.state==="low"?.30:.59;
    level(received,volume);level(source,constant?.54:head-amount*passed*.78);feed.visible=constant;
    lines.forEach((m,i)=>{const line=sum?.52*readings.slice(0,i+1).reduce((a,b)=>a+b,0)/sum:.21*(i+1);
      m.visible=series&&i<(readings.length||2)&&volume+1e-6>=line;m.position.y=.05+line;});
    const cycles=series&&q.value!==undefined?6*q.value/Math.max(1,...readings):q.state==="low"?3:6;
    drops.forEach((d,i)=>{d.visible=f>.04&&f<1&&amount>0;d.position.y=mix(1.04,.05+volume,((passed*cycles+i/5)%1)**2);});
    evidence(p,{received:volume,head:source.scale.y,marks:lines.filter(m=>m.visible).length,volume:q.value!==undefined?baseline+q.value*passed:volume});
  },true);
}
function ruler(p:T.Group){
  const clampX=-.40,baseY=.43;
  box(p,-.65,.19,0,.54,.38,.54,c.wood);
  box(p,-.64,baseY,0,.48,.055,.22,c.light);
  box(p,-.54,baseY+.047,0,.28,.073,.31,c.dark);
  const strip=mesh(p,new T.BoxGeometry(1,.045,.22,28,1,1),mat(c.light));strip.name="ruler-tip";
  const pos=strip.geometry.getAttribute("position"),rest=pos.clone();
  const marks=Array.from({length:16},()=>box(p,0,0,.064,.011,.008,.068,c.dark));
  const peak=Array.from({length:12},()=>link(p,.008,c.red));
  const bend=(u:number)=>u*u*(3-u)/2;
  mechanism(p,(f,q,seconds)=>{
    const length=q.state==="short"?.76:1.16,hz=2.15*(1.16/length)**2,amp=q.state==="still"?0:.18;
    const elapsed=f*seconds,env=amp*Math.exp(-2.2*elapsed),tip=f===1?0:env*Math.sin(tau*hz*elapsed);
    for(let i=0;i<rest.count;i++){const u=rest.getX(i)+.5;pos.setXYZ(i,clampX+length*u,baseY+rest.getY(i)+tip*bend(u),rest.getZ(i));}
    pos.needsUpdate=true;strip.geometry.computeVertexNormals();strip.geometry.computeBoundingSphere();strip.geometry.computeBoundingBox();
    marks.forEach((m,i)=>{const u=i/16;m.position.set(clampX+u*length,baseY+.027+tip*bend(u),.064);});
    peak.forEach((o,i)=>{const u=i/12,w=(i+.72)/12;connect(o,[clampX+length*u,baseY+amp*bend(u),-.11],[clampX+length*w,baseY+amp*bend(w),-.11]);o.visible=f===1&&amp>0;});
    evidence(p,{length,frequency:hz,amplitude:env,displacement:tip,clampX});
  },true);
}
function strings(p:T.Group,initial:string,single=false){
  const n=single||["soft","loud","strong","weak","reverse"].includes(initial)?1:3;
  box(p,0,.17,0,1.61,.31,.96,c.wood,.08);oval(p,[0,.329,0],[.19,.015,.18],c.dark);
  const bridges:T.Group[]=[],voices:((t:number,strength:number,hz:number,left:number,right:number)=>void)[]=[];
  const tags=["甲","乙","丙"];
  for(let i=0;i<n;i++){
    const z=(i-(n-1)/2)*.26,bridge=node(p,0,.36,z);bridges.push(bridge);
    box(bridge,0,.04,0,.075,.12,.145,c.light);
    const start=node(p,-.59,.42,z);box(start,0,-.04,0,.065,.12,.15,c.light);
    const contact=node(p);contact.name="pluck-"+i;
    const sections=Array.from({length:18},()=>link(contact,.010,c.dark));
    const guide=Array.from({length:8},()=>link(contact,.006,c.brass));
    rod(p,[-.72,.345,z],[-.59,.447,z],.011,c.metal);const tail=link(p,.011,c.metal);
    if(n===3)label(p,tags[i],.115,.11,-.69,.354,z,true);
    const sound=(t:number,strength:number,hz:number,left:number,right:number)=>{
      const displacement=t>=1.8?0:strength*Math.exp(-2.45*t)*Math.sin(tau*hz*t);
      const at=(u:number,amp:number):P=>[mix(left,right,u),.449+amp*Math.sin(Math.PI*u),z];
      sections.forEach((o,j)=>connect(o,at(j/18,displacement),at((j+1)/18,displacement)));
      guide.forEach((o,j)=>{connect(o,at(j/8,strength),at((j+.59)/8,strength));o.visible=t>=1.8&&strength>0;});
      connect(tail,[right,.449,z],[.73,.345,z]);
      evidence(contact,{["frequency"+i]:hz,["displacement"+i]:displacement,["envelope"+i]:strength*Math.exp(-2.45*t)});
    };
    voices.push(sound);
    contact.userData.pluck=(f:number)=>sound(f*1.8,contact.userData.strength,contact.userData.hz,-.59,bridge.position.x);
  }
  mechanism(p,(f,q,seconds)=>{
    const revised=["raised","many"].includes(q.state),making=q.lesson==="dx-g4a-p94";
    const strength=q.drive!==undefined?mix(.068,.185,clamp(q.drive)):/loud|strong/.test(q.state)?.185:.068;
    bridges.forEach((b,i)=>{
      const end=(state:string)=>n===1?.59:i===2?(making||state!=="one"?.26:.59):i===1&&["many","raised"].includes(state)?.36:.59;
      const x=mix(end(q.from??q.state),end(q.state),segment(f,0,.28)),hz=3.4*1.18/(x+.59);
      b.position.x=x;const contact=p.getObjectByName("pluck-"+i)!;
      contact.userData.hz=hz;contact.userData.strength=strength;
      const active=q.stringIndex===undefined||q.stringIndex===i;
      const t=n===3?Math.max(0,(f-i*.13)/(1-i*.13))*seconds:f*seconds;
      voices[i](f===1?1.8:t,active?strength:0,hz,-.59,x);
    });
    evidence(p,{strings:n,adjusted:revised,strength});
  },true);
}
function lever(p:T.Group){
  const base=shape(p,[[-.21,0],[.21,0],[0,.52]],c.wood,.35);base.position.z=-.17;
  const arm=node(p,0,.52);box(arm,0,0,0,2.12,.08,.27,c.light);box(arm,-.73,.16,0,.23,.24,.21,c.metal);
  const pull=node(arm);ring(pull,[0,.08,0],.056,.014,c.red);ticks(arm,-.96,0,.141,1.9,12);
  mechanism(p,(f,q)=>{const x=q.state==="near"?.28:q.state==="mid"?.56:.84;
    pull.position.x=x;arm.rotation.z=-.26*segment(f);evidence(p,{effortArm:x,loadHeight:.52+.73*Math.sin(-arm.rotation.z)});},true);
}
function pulley(p:T.Group){
  const post=node(p,-.64);stand(post,1.80);box(p,-.10,1.78,0,1.23,.075,.15,c.wood);
  const block=node(p),movingWheel=node(block);wheel(movingWheel,.19);
  const guide=node(p,.44,1.53,0);wheel(guide,.19);
  const hanger=link(p,.023,c.metal),anchor=link(p,.019,c.metal),rope=[link(p,.019,c.light),link(p,.019,c.light),link(p,.019,c.light)];
  const wrap=(parent:T.Group,r:number,sign:number)=>{const pts:P[]=[];for(let i=0;i<=18;i++){const a=Math.PI*i/18;pts.push([-r*Math.cos(a),sign*r*Math.sin(a),0]);}return tube(parent,pts,.018,c.light);};
  const under=wrap(block,.19,-1),over=wrap(block,.19,1);wrap(guide,.19,1);
  const load=box(p,0,.3,0,.23,.24,.21,c.metal),handle=oval(p,[0,.6,0],[.077,.060,.06],c.red);handle.name="rope-end";
  mechanism(p,(f,q)=>{
    const moving=q.state==="moving",x=moving?.06:.12,y0=moving?.65:1.42,h=.32*segment(f),y=moving?y0+h:y0;
    const loadY=(moving?.34:.38)+h,freeY=(moving?1.18:1.12)-(moving?2:1)*h;
    block.position.set(x,y,0);movingWheel.rotation.z=(moving?1:-1)*h/.19;guide.rotation.z=-2*h/.19;
    load.position.set(moving?x:x-.19,loadY,0);handle.position.set(moving?.63:x+.19,freeY,0);
    guide.visible=under.visible=moving;over.visible=!moving;
    connect(hanger,[load.position.x,loadY+.12,0],[moving?x:x-.19,moving?y-.06:y,0]);
    hanger.visible=moving;connect(anchor,[x,1.75,0],[x,y,0]);anchor.visible=!moving;
    connect(rope[0],[x-.19,moving?1.75:loadY+.12,0],[x-.19,y,0]);
    connect(rope[1],[x+.19,y,0],[x+.19,moving?1.53:freeY,0]);
    connect(rope[2],[.63,1.53,0],[.63,freeY,0]);rope[2].visible=moving;
    const straight=moving?(1.75-y)+(1.53-y)+(1.53-freeY):(y-loadY-.12)+(y-freeY);
    evidence(p,{strands:moving?2:1,lift:h,pull:(moving?2:1)*h,ropeLength:straight+Math.PI*.19*(moving?2:1),wheelHeight:y});
  },true);
}
function axle(p:T.Group){
  stand(p,1.23);const g=node(p,0,1.23,0),rim=node(g,0,0,.20);wheel(rim,.50);
  rod(g,[0,0,-.18],[0,0,.20],.12,c.metal);const rope=link(p,.018,c.light),load=box(p,-.12,.24,-.11,.21,.20,.20,c.metal);
  mechanism(p,(f,q)=>{const a=tau*.74*segment(f),radius=.12;rim.scale.setScalar(q.state==="small"?.66:q.state==="mid"?.9:1.16);
    g.rotation.z=-a;load.position.y=.24+a*radius;connect(rope,[-radius,1.23,-.11],[-radius,load.position.y+.10,-.11]);
    evidence(p,{angle:a,radius,wound:a*radius,lift:load.position.y-.24});},true);
}
function ramp(p:T.Group){
  const slope=node(p),deck=box(slope,0,0,0,1,.09,.64,c.wood),crate=box(slope,0,.17,0,.29,.23,.30,c.light);
  const grooves=Array.from({length:18},()=>box(slope,0,.053,0,.012,.012,.59,c.dark));
  const support=box(p,.86,.27,0,.15,.54,.57,c.wood),springScale=node(slope);
  box(springScale,.21,.18,0,.40,.12,.14,c.paper);ticks(springScale,.03,.20,.08,.34,8);const pointer=box(springScale,0,.19,.092,.014,.09,.01,c.red);
  mechanism(p,(f,q)=>{const friction=["rough","smooth","paper"].includes(q.state),measuring=friction&&q.unit==="牛";
    const l=q.state==="short"?1.12:q.state==="long"?2.21:1.65,h=measuring?0:.50,span=Math.hypot(l,h);
    support.visible=!measuring;slope.position.set(.92-l/2,.07+h/2,0);slope.rotation.z=Math.atan2(h,l);deck.scale.x=span;
    deck.material=mat(q.state==="paper"?c.paper:q.state==="rough"?"#a99c89":c.wood);
    grooves.forEach((g,i)=>{g.visible=q.state==="rough";g.position.x=(i/17-.5)*span;});
    const down=friction&&!measuring,travel=measuring?f:segment(f,0,q.state==="smooth"?.78:1);
    crate.position.x=(down?.5-travel:travel-.5)*(span-(measuring?.82:.31));springScale.position.x=crate.position.x+.145;
    springScale.visible=measuring;pointer.position.x=.03+.31*(q.value??0)/Math.max(1,...q.readings??[3])*segment(f,0,.14);
    evidence(p,{length:l,rise:h,travel:span*travel});},true);
}
function pendulum(p:T.Group){
  box(p,0,.05,0,1.13,.10,.54,c.wood);for(const x of [-.46,.46])rod(p,[x,.09,-.12],[x,1.65,-.12],.04,c.wood);
  box(p,0,1.65,0,1.04,.09,.36,c.wood);
  const arm=node(p,0,1.61,.08);arm.name="pendulum-bob";const line=link(arm,.015,c.dark),bob=oval(arm,[0,-1,0],[.13,.13,.11],c.brass);
  const dots=Array.from({length:10},(_,i)=>oval(p,[(i-4.5)*.099,.13,.24],[.033,.033,.018],c.green));
  mechanism(p,(f,q,seconds)=>{
    const period=(q.value&&q.unit==="秒"?q.value:seconds)/10;
    const length=q.state==="short"?.31: /100/.test(q.label??"")?1.24:.31*period**2;
    const l=q.state==="long"?Math.min(1.24,Math.max(.60,length)):length;
    connect(line,[0,0,0],[0,-l,0]);bob.position.y=-l;arm.rotation.z=.34*Math.cos(tau*10*f);
    const count=Math.min(10,Math.floor(f*10+1e-9));dots.forEach((d,i)=>{d.material=mat(i<count?c.green:c.light);});
    evidence(p,{length:l,period,swings:count,elapsed:f*period*10,angle:arm.rotation.z});
  },true);
}
export const apparatus:Library={
  cart,bridge:board,boat,spring,waterclock,
  glass(p,v){
    const cup=node(p),wall=node(cup);glassWall(wall,1,1);const water=liquid(cup,1,1);
    const grains=Array.from({length:18},()=>oval(cup,[0,.1,0],[.038,.029,.033],c.paper));
    const droplets=Array.from({length:18},()=>oval(cup,[0,.1,0],[.025,.032,.025],c.glass));
    const stir=node(cup);rod(stir,[.07,.10,0],[.23,1.16,0],.017,c.metal);
    const heater=box(p,0,-.055,0,1.12,.11,.9,c.dark);
    const ice=liquid(cup,.40,1,"#bddeea");ice.material=mat("#bedce4");
    const gauge=node(p,.48,.02,.01);box(gauge,0,.54,0,.14,1.05,.055,c.light);ticks(gauge,.045,.11,.036,.85,10,true);const column=link(gauge,.012,c.red);
    const source=node(p,-.80,.67);glassWall(source,.23,.62);const left=liquid(source,.205,1),stream=link(p,.024,c.water);
    const draw:import("./kit").DrawTrial=(f,q)=>{
      const k=q.state,r=k==="wide"?.57:k==="narrow"?.32:.43,h=k==="wide"?.74:1.02;
      wall.scale.set(r,h,r);
      const heat=["heat","hot","boil","boilLow"].includes(k),soluble=/dx-g2a-1-[12]/.test(q.lesson??"")||["salt","sugar","sand","stir"].includes(k);
      const vol=k==="wide"||k==="narrow"?.32*.32*.78/(r*r):k==="boilLow"?mix(.51,.37,f):.51;
      water.scale.x=water.scale.z=r*.93;level(water,vol);
      water.material=finish(k==="tea"?"#ab905a":k==="pulp"?"#b8ad83":c.water,"water");
      const freeze=k==="frozen"||k==="slush",chilling=q.lesson==="dx-g4a-p19",portion=k==="frozen"?mix(.40,1,segment(f)):k==="slush"?.40*segment(f):0;
      ice.visible=freeze&&portion>0;ice.scale.set(r*.94/.40,Math.max(.001,vol*portion),r*.94/.40);ice.position.y=.05+vol*portion/2;
      if(freeze)level(water,vol*(1-portion),.05+vol*portion);
      gauge.visible=heat||chilling;
      const temp=heat?mix(q.previousValue??(k==="boilLow"?100:22),q.value??(k.startsWith("boil")?100:60),segment(f)):
        k==="frozen"?((q.index??0)>=3?-3*segment(f):0):k==="slush"?1-segment(f):mix(4,1,segment(f));
      const hh=heat?.11+.85*temp/110:.46+.064*temp;connect(column,[0,.06,.043],[0,hh,.043]);
      const pouring=k==="wide"||k==="narrow";source.visible=pouring;stream.visible=false;
      if(pouring){
        const out=segment(f,.19,.78),received=segment(f,.26,.86);
        source.rotation.z=-1.04*(segment(f,0,.23)-segment(f,.76,1));level(left,.50*(1-out));
        level(water,vol*received);const lip=new T.Vector3(.16,.61,0).applyQuaternion(source.quaternion).add(source.position);
        connect(stream,lip.toArray() as P,[0,.08+vol*received,0]);stream.visible=f>.19&&f<.85;
      }
      if(pouring&&q.lesson==="dx-g3a-p73"&&q.unit==="毫升"){
        const sent=segment(f,.10,.41),arrived=segment(f,.15,.46),back=segment(f,.57,.88),returned=segment(f,.63,.94);
        source.rotation.z=-(segment(f,0,.14)-segment(f,.41,.53))*.89;
        wall.rotation.z=.48*(segment(f,.48,.59)-segment(f,.86,1));
        level(left,.50*(1-sent+returned));level(water,vol*(arrived-back));
        const toCup=f<.51;connect(stream,toCup?[-.41,1.04,0]:[-.29,.79,.02],toCup?[0,.07+vol*arrived,0]:[-.77,.68+.50*returned,0]);
        stream.visible=f>.12&&f<.46||f>.60&&f<.94;
      }else wall.rotation.z=0;
      stir.visible=k==="stir"||(soluble&&k!=="salt"&&f<1);stir.rotation.y=f*tau*2;
      heater.visible=heat;
      const dryCount=k==="salt"?5:k==="sand"?Math.round(q.unit==="粒"?q.value??12:12):0;
      grains.forEach((g,i)=>{
        const aa=i*2.4+(k==="salt"?0:f*tau),rad=.048*Math.sqrt(i);
        const solid=["tea","pulp","slush"].includes(k),dissolving=soluble&&!dryCount;
        const size=dissolving?1-segment(f,.16+i*.012,.79+i*.012):k==="slush"?segment(f):1;
        g.visible=(solid||soluble)&&(dryCount?i<dryCount:i<12)&&size>.01;
        g.scale.set((k==="tea"?.068:.038)*size,.024*size,.032*size);
        g.position.set(rad*Math.cos(aa),.088+.39*(1-segment(f,0,.82))+(i%3)*.012,rad*Math.sin(aa));
        g.material=mat(k==="tea"?"#777343":k==="sand"?"#ad9169":"#e8dfc7");
      });
      droplets.forEach((d,i)=>{const aa=i*2.4,dew=k==="dew",boil=k==="boil"||k==="boilLow",rad=r*(dew?.98:.69);
        d.visible=dew||boil&&f>.22;d.position.set(rad*Math.cos(aa),dew?.15+i%8*.084:.09+((f*2+i/18)%1)*vol,rad*Math.sin(aa));
        d.scale.setScalar((dew?segment(f,.05,.85):1)*(.021+i%3*.004));});
      evidence(p,{waterLevel:water.visible?water.scale.y:0,temperature:temp,solidFraction:portion,visibleGrains:grains.filter(g=>g.visible).length});
    };draw(1,{state:v},1);mechanism(p,draw,true);
  },
  rainGauge(p){glassWall(p,.37,1.29);const water=liquid(p,.34,1);
    ticks(p,.10,.12,.34,.96,16,true);label(p,"mm",.25,.12,0,1.16,.37);
    const drops=Array.from({length:7},(_,i)=>oval(p,[.11*Math.sin(i),1.2,.14*Math.cos(i)],[.019,.039,.019],c.blue));
    mechanism(p,(f,q)=>{const mm=q.value??(q.state==="zero"?0:q.state==="high"?8:3);level(water,.06*mm*f,.12);
      drops.forEach((d,i)=>{d.visible=mm>0&&f>0&&f<1;d.position.y=mix(1.42,.12+water.scale.y,(f*4+i/7)%1);});evidence(p,{rain:mm*f});},true);},
  cylinder:p=>{glassWall(p,.26,1.30);const w=liquid(p,.235,1);ticks(p,.075,.14,.237,1.02,14,true);label(p,"mL",.24,.13,0,1.15,.26);cyl(p,0,.03,0,.33,.36,.06,c.metal);
    mechanism(p,(f,q)=>{level(w,.61*(q.value??50)/50*f);evidence(p,{volume:(q.value??50)*f});});},
  thermometer:p=>{box(p,0,.78,0,.40,1.54,.10,c.light);tube(p,[[0,.18,.07],[0,1.39,.07]],.035,"#d5dfd4");
    const column=link(p,.016,c.red);oval(p,[0,.14,.08],[.072,.095,.060],c.red);ticks(p,.095,.25,.058,1.05,20,true);label(p,"°C",.23,.13,0,1.44,.055);
    mechanism(p,(f,q)=>{const value=mix(q.previousValue??20,q.value??(q.state==="sun"?34:q.state==="shade"?29:20),segment(f));
      connect(column,[0,.15,.106],[0,.25+value*1.05/40,.106]);evidence(p,{temperature:value});},true);},
  syringe:p=>{const g=makeSyringe(p);g.root.rotation.z=-.28;
    const barrel=g.plunger.parent!,fluid=node(barrel,0,.38,0);liquid(fluid,.132,.49);
    const seal=cyl(barrel,0,1.09,0,.052,.052,.068,c.dark);
    mechanism(p,(f,q)=>{fluid.visible=q.state==="water";seal.visible=["dx-g3a-p76","dx-g4a-p6","dx-g4a-p10"].includes(q.lesson??"");
      const base=q.readings?.[0]??20,vol=q.value??(q.state==="push"?16:q.state==="warm"?22:q.state==="return"?19:base);
      const release=q.state==="return",from=q.previousValue??(release?q.readings?.[1]??16:base);
      const t=release&&f<1?1-Math.exp(-6*f)*Math.cos(f*7):segment(f),amount=mix(from,vol,t);
      g.plunger.position.y=(base-amount)*.045;evidence(p,{volume:amount,plunger:g.plunger.position.y});},true);},
  inverted:p=>{glassWall(p,.68,.8);liquid(p,.62,.49);const cup=node(p,0,.91);glassWall(cup,.32,.62);
    const paper=oval(cup,[0,.12,0],[.17,.085,.13],c.paper),inside=liquid(p,.26,1);
    const bubbles=Array.from({length:5},()=>oval(p,[0,0,0],[.035,.041,.035],c.glass));
    mechanism(p,(f,q)=>{const t=q.state==="dry"?0:f;cup.rotation.z=Math.PI-.62*segment(t,0,.42);
      level(inside,.42*segment(t,.42,.94),.24);paper.material=mat(q.state==="wet"&&t>.78?"#a6a697":c.paper);
      bubbles.forEach((d,i)=>{d.visible=t>.28&&t<.88;const a=(t*3+i/5)%1;d.position.set(.33+.12*a,.36+.34*a,.09);});},true);},
  ice:p=>{for(let i=0;i<4;i++){const o=box(p,(i%2-.5)*.33,.23,Math.floor(i/2)*.27,.32,.35,.30,"#b5d5dc",.065);o.rotation.y=.33*i;
    mechanism(o,f=>{o.scale.setScalar(.24+.76*segment(f));});}},
  magnet:p=>{function bar(g:T.Group){for(const s of [-1,1]){box(g,s*.26,.17,0,.52,.24,.29,s<0?c.red:c.blue);label(g,s<0?"N":"S",.20,.15,s*.27,.17,.148);}}
    const fixed=node(p),free=node(p);bar(fixed);bar(free);
    const clips=Array.from({length:5},()=>{const o=paperclip(p);o.scale.setScalar(.30);return o;});
    mechanism(p,(f,q)=>{const pair=q.state==="attract"||q.state==="repel",n=q.state==="middle"?1:q.state?5:0;
      const t=segment(f,.10,.86),x=q.state==="left"?-.42:q.state==="right"?.42:0;
      fixed.position.set(pair?-.74:0,pair?0:.69,0);free.visible=pair;free.position.x=mix(.58,q.state==="repel"?1.03:.31,t);free.rotation.y=q.state==="repel"?Math.PI:0;
      clips.forEach((o,i)=>{o.visible=!pair&&i<n;o.position.set(x+(i%2)*.056,mix(.06+i*.019,.65-i*.099,t),.025);});
      evidence(p,{attracted:pair?0:n,gap:free.position.x-fixed.position.x-1.04});},true);},
  washer:p=>ring(p,[0,.06,0],.30,.076,c.metal,true),
  compass:p=>{
    dial(p,.61,"N");
    const east=node(p);cyl(east,.40,.165,0,.126,.126,.018,c.green);label(east,"东",.177,.15,.40,.177,0,true);
    const needle=node(p,0,.19,0);needle.name="magnetic-needle";
    for(const side of [-1,1]){const half=shape(needle,[[0,-.08],[side*.46,0],[0,.08]],side<0?c.blue:c.red,.023);half.rotation.x=-Math.PI/2;}
    const bar=node(p,.92,.22);for(const s of [-1,1]){box(bar,s*.13,0,0,.26,.12,.14,s<0?c.red:c.blue);label(bar,s<0?"N":"S",.10,.08,s*.13,0,.073);}
    mechanism(p,(f,q,seconds)=>{const k=q.state,north=Math.PI/2,release=q.lesson==="dx-g3b-p11"||q.lesson==="dx-g3b-p15";
      east.visible=k==="east";bar.visible=k==="magnet"||q.from==="magnet"&&f<1;
      const approach=k==="magnet"?segment(f,0,.77):1-segment(f,0,.65);bar.position.x=1.56-.75*approach;
      const swing=k==="turn"?1.16:release&&k==="east"?-Math.PI/2:release&&k==="south"?-Math.PI+.05:q.from==="magnet"?-1.12:0;
      const t=f*seconds,oscillation=f<1?swing*Math.cos(9*t)*Math.exp(-2.7*t):0;
      needle.rotation.y=k==="stuck"?.66:north+(k==="magnet"?-1.12*approach:oscillation);
      evidence(p,{needleAngle:needle.rotation.y,deflection:needle.rotation.y-north});},true);
  },
  fan:p=>{const fan=handFan(p),standAt=node(p,.94);stand(standAt,1.1);const hinge=node(standAt,0,1.09);box(hinge,0,-.24,0,.10,.48,.024,c.amber);
    mechanism(p,(f,q)=>{const force=q.state==="still"?0:q.state==="far"?.36:q.state==="wide"?.91:.67;
      standAt.position.x=q.state==="far"?1.34:.94;fan.rotation.z=-.10+force*.32*Math.sin(f*3*tau);hinge.rotation.z=force*segment(f,.17,.63);
      evidence(p,{ribbonAngle:hinge.rotation.z});},true);},
  windmill:p=>{const w=paperWheel(p);spin(w.head,"z",1.3);},
  rotor:(p,v)=>{const g=node(p);box(g,0,.51,0,.18,.96,.026,c.paper);for(const side of [-1,1]){const wing=box(g,side*.27,1,0,.57,.026,v==="wide"?.36:.19,c.light);wing.rotation.x=side*.30;}
    mechanism(p,f=>{const fall=segment(f);g.position.y=1.10*(1-fall);g.rotation.y=fall*tau*(v==="wide"?3:2);});},
  bubble:(p,v)=>{const r=v==="large"?.43:.23;ring(p,[0,.89,0],r,.026,c.green);rod(p,[0,.03,0],[0,.89-r,0],.036,c.green);
    const film=mesh(p,new T.SphereGeometry(r,32,20),new T.MeshPhysicalMaterial({color:"#b7d6d0",transparent:true,opacity:.49,iridescence:1,roughness:.09}));
    mechanism(p,f=>{film.scale.set(.85,.85,.04+.81*segment(f,0,.60));film.position.set(.30*segment(f,.6,1),.89+.23*segment(f,.6,1),.58*segment(f,.12,.86));});},
  ruler,lever,pulley,axle,ramp,strings,pluck:(p,v)=>strings(p,v,true),pendulum,
  phone:(p,v)=>{
    for(const s of [-1,1]){const cup=node(p,s*.75,.52,0);cup.rotation.z=-s*Math.PI/2;glassWall(cup,.27,.36);}
    tube(p,[[-.71,.52,0],[0,v==="slack"?.13:.52,0],[.71,.52,0]],.014,c.light);
    const wave=ring(p,[-.71,.52,0],.075,.013,c.amber);wave.rotation.y=Math.PI/2;
    mechanism(p,f=>{wave.position.x=mix(-.71,.71,segment(f));wave.visible=v!=="slack";});
  },
  hourglass:p=>{for(const y of [.05,1.22])cyl(p,0,y,0,.39,.40,.08,c.wood);for(let i=0;i<3;i++){const a=i*tau/3;rod(p,[.34*Math.cos(a),.07,.34*Math.sin(a)],[.34*Math.cos(a),1.20,.34*Math.sin(a)],.022,c.brass);}const g=node(p,0,.09,0);const profilePts:[number,number][]=[[.27,.02],[.30,.16],[.08,.48],[.035,.54],[.08,.60],[.30,.94],[.28,1.06]];const o=profile(g,profilePts,c.glass);o.material=mat(c.glass).clone();o.material.transparent=true;o.material.opacity=.27;profile(g,[[.01,.03],[.27,.035],[.025,.21]],c.light);profile(g,[[.015,.56],[.21,.84],[.01,.84]],c.light);},
  clock:p=>{const g=node(p,0,.61,0);g.rotation.x=Math.PI/2;dial(g,.57,"12");rod(g,[0,.17,0],[.24,.17,.16],.020,c.dark);rod(g,[0,.185,0],[-.08,.185,-.41],.014,c.dark);},
  windmeter:p=>{stand(p,1.28);const g=node(p,0,1.29,0);for(let i=0;i<3;i++){const a=i*tau/3;rod(g,[0,0,0],[Math.cos(a)*.44,0,Math.sin(a)*.44],.019,c.metal);const cup=pan(g,.14,c.metal);cup.position.set(.45*Math.cos(a),0,.45*Math.sin(a));cup.rotation.set(Math.PI/2,-a,0);}mechanism(p,(f,q)=>{const speed=q.value??(q.state==="fast"?7:2);const turns=speed*.52*f;g.rotation.y=turns*tau;evidence(p,{windSpeed:speed,turns});},true);},
  vane(p){
    stand(p,1.22);const g=node(p,0,1.22,0);
    shape(g,[[-.56,0],[-.33,.17],[-.33,.046],[.34,.046],[.34,.14],[.56,.13],[.56,-.11],[.34,-.13],[.34,-.038],[-.33,-.038],[-.33,-.15]],c.green,.035);
    const pointer=shape(g,[[-.61,0],[-.32,.14],[-.32,-.14]],c.green,.025);pointer.rotation.x=-Math.PI/2;
    const ribbon=shape(g,[[0,0],[.23,-.03],[.49,-.015],[.73,-.08],[.70,-.16],[.48,-.10],[.21,-.12],[0,-.07]],c.red,.012);
    ribbon.position.y=-.28;
    mechanism(p,(f,q)=>{const dir=(s?:string)=>s==="north"?-Math.PI/2:s==="east"?Math.PI:0;
      g.rotation.y=mix(dir(q.from),dir(q.state),segment(f));ribbon.rotation.z=.21*(1-segment(f))+.11*Math.sin(f*3*tau)*(1-f);
      evidence(p,{bearing:g.rotation.y});},true);
    for(const [word,x,z] of [["北",0,-.34],["东",.33,0],["南",0,.34],["西",-.33,0]] as const)label(p,word,.185,.16,x,.125,z,true);
  },
};
