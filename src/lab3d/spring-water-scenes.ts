import * as T from "three";
import type {Rig,WorkbenchView} from "./workbench-models";
import {bottleSample,digitalProbe,drinkingGlass,magnifier} from "./spring-instruments";
import {block,finish,lathe,node,orb,wire} from "./spring-materials";
import {spot,target,carry,phase,type Round} from "./spring-play";
import {stamp} from "./spring-magnet-scenes";
import {modelRotor} from "./spring-optics";
import {wheelWater} from "./spring-wheel-water";


const timber=finish("#ad8053","wood"),metal=finish("#929e9c","metal"),teal=finish("#4d726e");
const glass=finish("#c7dfdd","clear"),liquid=finish("#99ced8","water");
function hand(p:T.Object3D,left:boolean){
  const g=node(p),skin=finish("#cd9c78"),nail=finish("#dfa98c"),side=left?-1:1;
  orb(g,skin,[0,0,0],[.215,.098,.245]);
  for(let i=0;i<4;i++){
    const x=side*(i-1.5)*.094,len=[.19,.27,.31,.265][i];
    wire(g,[[x,-.008,.115],[x*1.10,-.018,.225],[x*1.16,-.105,.23+len],[x*1.16,-.14,.23+len]],.045,skin);
    orb(g,nail,[x*1.16,-.101,.23+len],[.026,.011,.038]);
  }
  wire(g,[[side*.155,0,-.05],[side*.25,-.02,.02],[side*.32,-.05,.12]],.061,skin);
  orb(g,skin,[0,0,-.26],[.135,.093,.23]);
  const cuff=lathe(g,[[.126,0],[.149,.025],[.151,.12],[.16,.22]],finish(left?"#80978b":"#a6a07c"),0,0,-.33);
  cuff.rotation.x=-Math.PI/2;return g;
}
export function temperatureScene({root,hot,motion}:Rig){
  const rack=node(root),bath=node(root),probe=digitalProbe(rack);
  const cups=Array.from({length:4},(_,i)=>{
    const c=drinkingGlass(rack,(i%2-.5)*1.55,.43,.91);c.body.position.z=i<2?-.54:.54;c.level(.62);
    if(i===0){
      const dew=finish("#deece8","clear");
      for(let j=0;j<21;j++){
        const a=j*2.4,y=.15+.49*((j*17)%23)/23,r=.383+.04*y;
        orb(c.body,dew,[r*Math.cos(a),y,r*Math.sin(a)],[.012,.019+j%3*.004,.013]);
      }
    }
    stamp(c.body,String(i+1),.28,.21,0,.33,.393);hot(c.body,"cup"+(i+1),.98,0);
    return c;
  });
  const marker=node(rack,-1.30,.09,.90);lathe(marker,[[.005,0],[.17,0],[.18,.052],[.15,.068],[.002,.068]],teal);
  stamp(marker,"猜",.19,.14,0,.071,0,true);
  const basins=[-1.12,0,1.12].map(x=>{
    const bowl=drinkingGlass(bath,x,.51,.36);bowl.level(.66);return bowl;
  });
  const hands=[hand(bath,true),hand(bath,false)];
  hot(basins[0].body,"coolHand",.40,.06,"凉水");hot(basins[2].body,"warmHand",.40,.06,"温热水");
  hot(basins[1].body,"dip",.41,.04,"温水");
  let lastCup=-1,reading:number|null=null;
  return {play(v:WorkbenchView):Round|null{
    if(v.step>1)return null;
    const cupsToRead=cups.map((c,i)=>target("cup"+(i+1),spot(c.body,String(i+1)+"号杯","hào bēi",0,.68)));
    if(v.step===0)return {hint:"你猜哪杯水最冷？把猜想牌放到杯子旁。",grips:[carry(spot(marker,"猜想牌","cāi xiǎng pái",0,.12),cupsToRead)]};
    return {hint:"拿起温度计，把探头放进想测的杯子。",grips:[carry(spot(probe.root,"探头","tàn tóu",0,1.25),cupsToRead)]};
  },update(v:WorkbenchView){
    bath.visible=v.step===3;rack.visible=!bath.visible;marker.visible=v.step===0;
    const guess=[...v.controls.entries()].find(([key,b])=>key.startsWith("cup")&&b.getAttribute("aria-pressed")==="true");
    const voted=guess?cups[Number(guess[0].slice(3))-1]:undefined;
    marker.position.set(voted?voted.body.position.x+.37:-1.30,.09,voted?voted.body.position.z+.36:.90);
    const cells=[...v.field.querySelectorAll<HTMLElement>(".cup-card")],idx=cells.findIndex(el=>el.classList.contains("active"));
    probe.root.visible=v.step===1;
    if(idx<0||!probe.root.visible){
      lastCup=-1;reading=null;probe.root.position.set(-.08,.36,-.48);probe.root.rotation.z=-.2;probe.reading("--");
    }else if(idx!==lastCup){
      const start=probe.root.position.clone(),cup=cups[idx].body.position,end=new T.Vector3(cup.x,.19,cup.z);
      const initial=reading??22,final=Number(cells[idx].dataset.celsius);
      const display=v.field.querySelector(".thermo-reader output"),caption=v.field.querySelector(".thermo-reader span"),cell=cells[idx].querySelector("output");
      lastCup=idx;
      motion.run(probe,1.2,f=>{
        const travel=phase(f,.19,.49),immerse=phase(f,.46,.66);
        probe.root.position.lerpVectors(start,end,travel);
        probe.root.position.y=T.MathUtils.lerp(start.y,1.04,phase(f,0,.20))-(1.04-end.y)*immerse;
        probe.root.rotation.z=-.09;
        reading=f<.60?null:Math.round(T.MathUtils.lerp(initial,final,phase(f,.60,1)));
        probe.reading(reading===null?"--":String(reading));
        const value=reading===null?"待入水":reading+" ℃";
        if(display)display.textContent=value;if(cell)cell.textContent=value;
        if(caption)caption.textContent=(idx+1)+" 号杯 · "+(f===1?"稳定读数":reading===null?"移动探头":"正在测量");
      });
    }
    hands.forEach((h,i)=>{
      const same=!!v.field.querySelector(".same-bath"),dipped=v.controls.get(i?"warmHand":"coolHand")?.getAttribute("aria-pressed")==="true";
      const end=new T.Vector3((i?1:-1)*(same?.205:1.12),same||dipped?.40:.68,-.07),start=h.position.clone();
      h.rotation.x=.53;
      if(bath.visible&&["dip","warmHand","coolHand"].includes(v.choice))motion.run(h,.67,f=>{
        h.position.lerpVectors(start,end,phase(f));h.position.y+=Math.sin(Math.PI*f)*(same?.22:.04);
      });else h.position.copy(end);
    });
  },evidence:()=>lastCup<0?"温度观察台":(lastCup+1)+" 号杯，温度计 "+(reading??"待测")+" ℃"};
}
export function waterWheelScene({root,hot}:Rig){
  const supports=node(root,-.97),wheel=node(root,-.97,1.04),model=modelRotor(wheel);
  const {root:rotor,buckets}=model,trough=node(root,.48,1.23,.62);
  for(const z of [-.49,.49]){
    wire(supports,[[-.58,.09,z],[0,1.43,z],[.53,.09,z]],.065,timber);
    block(supports,1.36,.09,.13,timber,0,.07,z);
  }
  const crank=node(rotor,0,0,.47);
  wire(crank,[[0,0,0],[0,.29,0],[.01,.29,.25]],.046,metal);
  const grip=lathe(crank,[[.034,0],[.064,.04],[.058,.27],[.03,.29]],timber,0,.29,.12);grip.rotation.x=Math.PI/2;
  const pool=drinkingGlass(root,-1.01,.98,.40),poolY=pool.level(.80);pool.body.scale.z=.79;
  const tank=drinkingGlass(root,1.64,.50,.73);tank.body.position.z=trough.position.z;
  block(trough,1.94,.08,.46,timber);
  block(trough,1.94,.11,.062,timber,0,.048,.23);
  // Leave the wheel-facing side of the inlet open for the pouring lip.
  block(trough,1.52,.16,.062,timber,.21,.068,-.23);
  trough.rotation.z=-.28;
  const trestle=node(root,.92,0,trough.position.z);
  for(const z of [-.23,.23]){
    wire(trestle,[[-.20,.04,z],[0,1.04,z],[.19,.04,z]],.040,timber);
  }
  block(trestle,.23,.075,.58,timber,0,1.025);
  const flow=wheelWater(root,wheel,model,trough,poolY,tank);
  hot(crank,"axle|turn",.27,.12,"轮轴");hot(buckets,"bucket|turn",.78,.22,"提水槽");hot(rotor,"axle|bucket|turn",.78,.22);hot(trough,"trough",.15,0,"接水槽");
  let step=-1,wet=false,turns=0,water=0,goal=0,demoSpin=0;
  const glass=magnifier(root);glass.position.set(.41,.09,1.15);glass.rotation.z=-.24;
  let turning:number|null=null,dragStart=0,preview=0,released=false;
  return {play(v:WorkbenchView):Round|null{
    if(v.step===0)return {hint:"拿起观察镜，在水车上找到三个要装的部件；点水轮还能看它试转。",grips:[carry(spot(glass,"观察镜","guān chá jìng",0,.66),[
      target("axle",spot(crank,"轮轴","lún zhóu",0,.19)),target("bucket",spot(buckets,"提水槽","tí shuǐ cáo",0,.78,.22)),
      target("trough",spot(trough,"接水槽","jiē shuǐ cáo",.30,.08))],true)]};
    if(v.step!==2)return null;
    const at=spot(rotor,"摇轮","yáo lún",.76,0,.25);
    return {hint:"沿轮边往下摇一整圈，或点一下水轮，看看竹筒能不能舀到水。",grips:[{...at,kind:"turn",key:"turn",pivot:spot(wheel,"",""),
      preview:f=>{
        if(f>0&&turning===null)dragStart=rotor.rotation.z;
        if(!f&&turning!==null)released=true;
        preview=f;turning=f>0?dragStart-f*Math.PI*2:null;
      }}]};
  },update(v:WorkbenchView){
    const diagram=v.field.querySelector<HTMLElement>(".water-wheel"),build=v.step===1;
    glass.visible=v.step===0;
    const low=diagram?.dataset.low==="true",nextTurns=Number(diagram?.dataset.turns||0);
    const nextWet=v.step===0||v.step===2&&low;
    water=Number(diagram?.dataset.water||0)*.40;
    if(step!==v.step||v.choice==="reset"){
      rotor.rotation.z=goal=demoSpin=0;turns=0;turning=null;preview=0;released=false;
      flow.reset(0,water);
    }else if(wet!==nextWet){
      goal=rotor.rotation.z;turning=null;preview=0;released=false;
      flow.reset(goal,water,Math.min(water,flow.level()));
    }
    if(v.step===0){
      if(v.choice==="axle"||v.choice==="bucket")demoSpin-=Math.PI*2;
      goal=demoSpin;
    }else if(nextTurns>turns){goal-=(nextTurns-turns)*Math.PI*2;released=false;}
    step=v.step;wet=nextWet;turns=nextTurns;
    wheel.position.y=step===0||low?1.04:1.49;
    supports.scale.y=build?1:wheel.position.y/1.43;
    const attached=(id:string)=>v.controls.get(id)?.getAttribute("aria-pressed")==="true";
    wheel.position.x=build&&!attached("axle")?-1.30:-.97;
    // Before attachment the scoops rest together in front of the hub.
    buckets.position.set(build&&!attached("bucket")?.30:0,build&&!attached("bucket")?-.47:0,build&&!attached("bucket")?.60:0);
    buckets.scale.setScalar(build&&!attached("bucket")?.76:1);
    trestle.visible=!build||attached("trough");
    trough.position.set(.48,build&&!attached("trough")?.34:1.23,build&&!attached("trough")?.82:.62);
  },tick(dt:number,_t:number,instant:boolean){
    if(step!==0&&step!==2)return;
    if(released){flow.reset(goal,water);released=false;}
    const from=rotor.rotation.z;
    const move=T.MathUtils.damp(from,goal,4.2,dt)-from;
    const next=turning??(instant||Math.abs(goal-from)<.001?goal:from+T.MathUtils.clamp(move,-3.6*dt,3.6*dt));
    rotor.rotation.z=next;
    flow.tick(from,next,dt,wet,step===0,instant,water,preview);
  },settled:()=>turning===null&&Math.abs(rotor.rotation.z-goal)<.002&&(step!==2||!wet||Math.abs(flow.level()-water)<.002),
  evidence:()=>"水轮转动 "+turns+" 圈，接水盒 "+Number((flow.level()/.40).toFixed(2))+" 份水"};
}
// Cross section in physical units. Clip the tipped container below a horizontal waterline.
type SectionPoint={z:number;y:number};
function waterSection(height:number,tilt:number,fill:number){
  const c=Math.cos(tilt),s=Math.sin(tilt),depth=.94;
  const rectangle=[{z:-depth/2,y:0},{z:depth/2,y:0},{z:depth/2,y:height},{z:-depth/2,y:height}];
  const elevation=(p:SectionPoint)=>p.y*c-p.z*s;
  function below(line:number){
    const polygon:SectionPoint[]=[];
    rectangle.forEach((a,i)=>{
      const b=rectangle[(i+1)%4],ha=elevation(a),hb=elevation(b);
      if(ha<=line)polygon.push(a);
      if((ha<=line)!==(hb<=line)){
        const f=(line-ha)/(hb-ha);
        polygon.push({z:T.MathUtils.lerp(a.z,b.z,f),y:T.MathUtils.lerp(a.y,b.y,f)});
      }
    });
    return polygon;
  }
  const fraction=(p:SectionPoint[])=>Math.abs(p.reduce((sum,a,i)=>{
    const b=p[(i+1)%p.length];return sum+a.z*b.y-b.z*a.y;
  },0))/(2*depth*height);
  let low=Math.min(...rectangle.map(elevation)),high=elevation(rectangle[2]);
  const capacity=fraction(below(high));
  const volume=Math.min(fill,capacity);
  for(let i=0;i<12;i++){
    const mid=(low+high)/2;if(fraction(below(mid))<volume)low=mid;else high=mid;
  }
  return {polygon:below(high),remaining:volume};
}
export function raceScene({root,hot,motion}:Rig){
  const specs=[{width:29/49,height:115/64},{width:79/49,height:79/64}];
  const receiverHeight=115/64;
  const waterFill=finish("#71bfd1","water").clone();waterFill.opacity=.46;
  const fallingWater=finish("#359fbe","water").clone();fallingWater.opacity=.80;
  function glassBox(parent:T.Group,width:number,height:number){
    const cup=node(parent);
    for(const s of [-1,1]){
      block(cup,.025,height,.98,glass,s*width/2,height/2);
      block(cup,width,height,.023,glass,0,height/2,s*.49);
      block(cup,.027,.018,1,teal,s*width/2,height);
      block(cup,width,.018,.027,teal,0,height,s*.49);
    }
    block(cup,width,.04,.98,glass,0,.02);
    return cup;
  }
  const vessels=specs.map(({width,height},i)=>{
    const station=node(root,(i-.5)*2.0),source=glassBox(station,width,height),receiver=glassBox(station,1,receiverHeight);
    receiver.position.set(.39,0,.43);source.rotation.order="YXZ";source.rotation.y=.94;
    for(let n=1;n<=5;n++){
      const y=.04+n*.96*receiverHeight/6;
      block(receiver,n%2?.18:.26,.012,.018,teal,.34,y,.51);stamp(receiver,String(n),.12,.10,.14,y,.515);
    }
    const measured=block(receiver,.97,1,.94,waterFill);
    const geometry=new T.BufferGeometry(),vertices=new T.Float32BufferAttribute(new Float32Array(3*3*24),3);
    geometry.setAttribute("position",vertices);
    const fluid=new T.Mesh(geometry,waterFill);fluid.frustumCulled=false;source.add(fluid);
    const stream=block(station,.087,1,.082,fallingWater);stream.renderOrder=2;
    const direction=new T.Vector3(Math.sin(source.rotation.y),0,Math.cos(source.rotation.y));
    const units=i?4:3,filled=units/6*(.97*.96*receiverHeight)/((width-.028)*(height-.05));
    const tiltAt=(f:number)=>1.59*(phase(f,.20,.67)-phase(f,.79,.97));
    function timeAtTilt(angle:number){
      let lo=.20,hi=.67;
      for(let n=0;n<18;n++){
        const mid=(lo+hi)/2;
        if(tiltAt(mid)<angle)lo=mid;else hi=mid;
      }
      return (lo+hi)/2;
    }
    const firstDrop=timeAtTilt(Math.atan((1-filled)*2*(height-.05)/.94));
    const lastDrop=timeAtTilt(Math.PI/2),delay=.085;
    const lowLip=new T.Vector3(),impact=new T.Vector3(),up=new T.Vector3(0,1,0);
    const item={source,receiver,progress:0,reading:0,remaining:units,poured:false,paint};
    function paint(f:number,transferring:boolean,pickedUp?:T.Vector3){
      item.progress=f;
      const tilt=transferring?tiltAt(f):0,lift=transferring?phase(f,0,.24)*(1-phase(f,.80,1)):0;
      source.rotation.x=tilt;
      const lipZ=.49*Math.cos(tilt)+height*Math.sin(tilt);
      const carryY=receiverHeight+.51-(height*Math.cos(tilt)-.49*Math.sin(tilt));
      source.position.set(T.MathUtils.lerp(-.44,receiver.position.x-direction.x*lipZ,lift),lift*carryY,
        T.MathUtils.lerp(-.82,receiver.position.z-direction.z*lipZ,lift));
      if(pickedUp)source.position.addScaledVector(pickedUp,1-phase(f,0,.23));
      const {polygon,remaining}=waterSection(height-.05,tilt,filled);
      const retained=f>=.67&&transferring?0:remaining/filled;
      item.remaining=units*retained;
      let k=0;
      const vertex=(side:number,p:SectionPoint)=>vertices.setXYZ(k++,side*(width-.028)/2,p.y+.04,p.z);
      for(const sign of [-1,1])for(let j=1;j<polygon.length-1;j++){
        vertex(sign,polygon[0]);vertex(sign,polygon[j]);vertex(sign,polygon[j+1]);
      }
      polygon.forEach((a,j)=>{const b=polygon[(j+1)%polygon.length];vertex(-1,a);vertex(1,a);vertex(1,b);vertex(-1,a);vertex(1,b);vertex(-1,b);});
      vertices.needsUpdate=true;geometry.setDrawRange(0,k);geometry.computeVertexNormals();fluid.visible=retained>.002;
      // The receiver gets exactly the volume that crossed the lip one flight time earlier.
      const earlier=Math.max(0,f-delay);
      const arrived=transferring?(earlier>=.67?1:1-waterSection(height-.05,tiltAt(earlier),filled).remaining/filled):0;
      item.reading=units*T.MathUtils.clamp(arrived,0,1);
      measured.visible=item.reading>.001;measured.scale.y=Math.max(.001,item.reading/6*.96*receiverHeight);measured.position.y=.04+measured.scale.y/2;
      const spilling=transferring&&1-retained>arrived+.0001;
      stream.visible=spilling;
      if(spilling){
        lowLip.set(0,height,.49).applyQuaternion(source.quaternion).add(source.position);
        impact.set(receiver.position.x,.04+measured.scale.y,receiver.position.z);
        const head=T.MathUtils.clamp((f-firstDrop)/delay,0,1),tail=T.MathUtils.clamp((f-lastDrop)/delay,0,1);
        const start=lowLip.clone().lerp(impact,tail),end=lowLip.clone().lerp(impact,Math.max(tail,head));
        stream.position.lerpVectors(start,end,.5);stream.scale.y=Math.max(.001,start.distanceTo(end));
        stream.quaternion.setFromUnitVectors(up,end.sub(start).normalize());
      }
    }
    stamp(station,i?"乙队":"甲队",.51,.20,0,.08,1.52,true);
    hot(source,i?"pourB|teamB":"pourA|teamA",height);return item;
  });
  let step=-1;
  return {play(v:WorkbenchView):Round|null{
    if(v.step!==1)return null;
    const names=["甲","乙"],sounds=["jiǎ","yǐ"];
    return {hint:"点本队的杯子，或把它拖到同队的量杯。",grips:vessels.flatMap((item,i)=>item.poured?[]:[{
      ...carry(spot(item.source,names[i]+"队",sounds[i]+" duì",0,specs[i].height),
        vessels.map((other,j)=>target(j?"pourB":"pourA",spot(other.receiver,names[j]+"量杯",sounds[j]+" liáng bēi",0,1.36),i===j))),
      tapKey:i?"pourB":"pourA",keepOnDrop:true}])};
  },update(v:WorkbenchView){
    const cups=v.field.querySelectorAll(".measure-glass");
    vessels.forEach((item,i)=>{
      const poured=cups[i]?.classList.contains("graduated")??false;
      item.receiver.visible=v.step!==0;
      if(step!==v.step||!poured)item.paint(poured?1:0,poured);
      else if(!item.poured){
        const offset=item.source.position.clone().sub(new T.Vector3(-.44,0,-.82));
        motion.run(item,1.65,f=>item.paint(f,true,offset));
      }
      item.poured=poured;
    });
    step=v.step;
  },evidence:()=>vessels.map((v,i)=>(i?"乙":"甲")+"队源杯 "+Number(v.remaining.toFixed(2))+" 格，量杯 "+Number(v.reading.toFixed(2))+" 格").join("；")};
}
export function sampleScene({root,hot,motion}:Rig){
  const ids=["milk","vinegar","pure","salt","juice"];
  const bottles=ids.map((id,i)=>{
    const g=bottleSample(root,i===0?finish("#edead8"):i===4?finish("#deb05a"):liquid);
    const second=i>=3;g.position.set((second?i-3.5:i-1)*1.12,0,second?.91:-.28);
    stamp(g,["甲","乙","丙","丁","戊"][i],.33,.25,0,.53,.39);
    hot(g,id,1.40,0);return g;
  });
  const tray=node(root,0,0,1.42);lathe(tray,[[.49,0],[.51,.045],[.49,.080],[.43,.074],[.001,.070]],teal);
  stamp(tray,"观察台",.51,.16,0,.086,.25,true);
  const c=drinkingGlass(root,0,.60,1.18);c.level(.67);
  const chart=node(root,0,.64,-.68);block(chart,1.50,1.09,.025,finish("#edeadd","paper"));
  for(let i=0;i<7;i++)block(chart,.065,.83,.016,teal,(i-3)*.182,0,.023);
  const white=block(root,.64,.87,.028,finish("#fffdf3","paper"),.92,.55,-.22);
  hot(chart,"clear",.49,0,"条纹板");hot(white,"color",.38,0,"白底");
  hot(c.body,"color|clear|smell|taste",1.20,0,"观察纯水");
  return {play(v:WorkbenchView):Round|null{
    if(v.step!==1)return null;
    const sounds=["jiǎ","yǐ","bǐng","dīng","wù"],names=["甲","乙","丙","丁","戊"];
    return {hint:"把一瓶样品放上观察台，听它的线索。",grips:bottles.map((g,i)=>({...carry(spot(g,names[i]+"瓶",sounds[i]+" píng",0,1.19),
      [target(ids[i],spot(tray,"观察台","guān chá tái",0,.12))]),keepOnDrop:true}))};
  },update(v:WorkbenchView){
    c.body.visible=chart.visible=v.step===0||v.step>2;
    white.visible=c.body.visible&&v.choice==="color";
    const startX=chart.position.x,endX=v.choice==="clear"?0:1.37;
    if(v.step===0&&v.choice)motion.run(chart,.56,f=>{chart.position.x=T.MathUtils.lerp(startX,endX,phase(f));});
    else chart.position.x=endX;
    tray.visible=v.step===1;
    bottles.forEach((g,i)=>{
      const selected=tray.visible&&ids[i]===v.choice,second=i>=3;
      g.visible=!c.body.visible;
      const end=new T.Vector3(selected?0:(second?i-3.5:i-1)*1.14,selected?.081:0,selected?1.42:second?.40:-.72);
      const start=g.position.clone();
      if(tray.visible&&v.choice)motion.run(g,.64,f=>{g.position.lerpVectors(start,end,phase(f));g.position.y+=Math.sin(f*Math.PI)*.16;});
      else g.position.copy(end);
    });
  }};
}
