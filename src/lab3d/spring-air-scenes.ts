import * as T from "three";
import {spot,carry,target,phase,type Round} from "./spring-play";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {paintedTexture,reducedMotion} from "./stage";
import type {Rig,WorkbenchView} from "./workbench-models";
import {airPouch,drinkingGlass,handFan,paperWheel,softBottle,syringe} from "./spring-instruments";
import {block,finish,lathe,mesh,node,orb,surface,wire} from "./spring-materials";

export function bottleScene({root,hot,motion}:Rig){
  const tank=node(root),bottle=softBottle(root);
  const bottom=finish("#789898"),glass=finish("#c7e4df","clear"),water=finish("#91d0da","water");
  block(tank,2.94,.07,1.46,bottom,0,.04);
  for(const x of [-1.44,1.44])block(tank,.036,1.27,1.46,glass,x,.69);
  for(const z of [-.72,.72])block(tank,2.90,1.27,.035,glass,0,.69,z);
  const bathWater=water.clone();bathWater.opacity=.075;bathWater.side=T.FrontSide;
  const bath=block(tank,2.86,.99,1.40,bathWater,0,.58);
  for(const x of [-1.44,1.44])for(const z of [-.72,.72])wire(tank,[[x,.09,z],[x,1.31,z]],.011,bottom);
  hot(bottle.root,"squeeze|bubble",.85,.40,"压一下");
  let capped=true;
  hot(bottle.cap,()=>capped?"open":"closed",.14,0,"瓶盖");
  const air=finish("#dae7e7","clear").clone();air.opacity=.47;
  const bubbles=Array.from({length:8},(_,i)=>{
    const bubble=node(root),r=.046+.013*(i%3);
    orb(bubble,air,[0,0,0],[r,r,r]);orb(bubble,finish("#fffdf0"),[-r*.30,r*.31,r*.78],[r*.21,r*.13,r*.11]);
    return bubble;
  });
  const ages=bubbles.map(()=>Infinity),mouth=new T.Vector3(),mouthAt=new T.Vector3();
  const level=block(bottle.root,.49,.019,.53,finish("#5eacbd","water"),0,0,0);
  const diagram=node(root),trail=bubbles.slice(0,4).map(b=>{const copy=b.clone();diagram.add(copy);return copy;});
  let pressure=0,peak=0,airOut=0,emitted=0,manual=0,escaped=false,lastStep=-1;
  function locateMouth(){
    mouth.set(0,1.76,0);bottle.root.updateMatrix();return mouth.applyMatrix4(bottle.root.matrix);
  }
  function press(amount:number){
    const delta=Math.max(0,amount-pressure);pressure=amount;
    bottle.press(amount*(capped?.10:1));
    locateMouth();
    if(!capped&&tank.visible&&mouth.y<1.075){
      airOut=Math.min(1,airOut+delta);
      const count=Math.floor(airOut*8);
      while(emitted<count){
        const i=emitted++;ages[i]=0;bubbles[i].position.copy(mouth);
        bubbles[i].position.z+=(i%3-1)*.034;bubbles[i].visible=!reducedMotion.matches;
      }
    }
    peak=Math.max(peak,amount);
    // Water drawn back into the uncapped neck replaces the escaped air on release.
    level.visible=tank.visible&&!capped&&airOut>.04;
    level.rotation.z=-bottle.root.rotation.z;
    level.position.set(-.21+.39*airOut*(1-.62*amount),.85,0);
    bath.scale.y=1-.018*airOut*(1-amount);bath.position.y=.085+.495*bath.scale.y;
  }
  function clear(){
    peak=airOut=emitted=manual=0;escaped=false;diagram.visible=false;
    ages.fill(Infinity);bubbles.forEach(b=>b.visible=false);pressure=0;press(0);
  }
  let saved:{pressure:number;peak:number;airOut:number;emitted:number;escaped:boolean}|null=null;
  clear();
  return {play(v:WorkbenchView):Round|null{
    const key=v.step===2?"bubble":"squeeze";
    if(!v.controls.has(key))return null;
    return {hint:"点一下瓶身，或慢慢按住再松手，观察瓶口和水面。",grips:[
      {...spot(bottle.root,"挤瓶身","jǐ píng shēn",0,.77,.37),kind:"hold",key,
        begin:()=>{
          motion.tick(0,true);saved={pressure,peak,airOut,emitted,escaped};clear();
        },
        preview:f=>{manual=f;press(f);},
        finish:(f,commit)=>{
          if(!commit&&saved){
            clear();({pressure,peak,airOut,emitted,escaped}=saved);press(pressure);diagram.visible=escaped;
          }else manual=f;
          saved=null;
        }}]};
  },update(v:WorkbenchView){
    const model=v.field.querySelector<HTMLElement>("[data-bottle]");
    tank.visible=model?.dataset.submerged==="true";
    bottle.root.rotation.z=tank.visible?1.65:0;
    bottle.root.position.set(tank.visible?.75:0,tank.visible?.52:0,0);
    capped=model?.dataset.closed!=="false";bottle.cap.visible=true;
    bottle.cap.position.set(capped?0:.88,capped?1.65:.026,capped?0:.26);
    bottle.cap.rotation.z=capped?0:.085;
    if(v.step!==lastStep||v.choice==="open"||v.choice==="closed"){motion.clear();clear();}
    lastStep=v.step;
    if(v.choice==="bubble"||v.choice==="squeeze"){
      const held=manual>.38,start=held?pressure:0;manual=0;
      if(!held)clear();
      const duration=held?1.04:1.55;
      motion.run(bottle,duration,f=>{
        // Even when a frame skips the crest, account for its full positive compression.
        if(f>=.42&&peak<(held?start:1))press(held?start:1);
        const amount=held?start*(1-phase(f,0,.43)):phase(f,0,.42)*(1-phase(f,.42,.70));
        press(amount);
        if(f===1){
          escaped=airOut>.02;diagram.visible=escaped;
          locateMouth();trail.forEach((b,i)=>{b.visible=true;b.position.copy(mouth);b.position.y+=(1.075-mouth.y)*(i+.4)/4;b.position.x+=Math.sin(i*2)*.05;b.scale.setScalar(.65);});
        }
      });
    }
  },tick(dt:number,_t:number,instant:boolean){
    diagram.visible=escaped&&instant;
    locateMouth();mouthAt.copy(mouth);
    bubbles.forEach((b,i)=>{
      if(!Number.isFinite(ages[i]))return;
      ages[i]+=dt;
      b.position.y=mouthAt.y+ages[i]*(.87+i%3*.15);
      b.position.x=mouthAt.x+.045*Math.sin(ages[i]*8+i);
      b.visible=!instant&&b.position.y<1.075;
      if(!b.visible)ages[i]=Infinity;
    });
  },evidence:()=>(capped?"闭盖":"开盖")+(tank.visible?"入水":"在空气中")+"，压缩 "+Math.round(pressure*(capped?10:100))+"%，逸气 "+emitted+" 个气泡"+(escaped?"，水进入瓶内":"")};
}
export function airToolScene({root,hot,motion}:Rig,hunt:boolean){
  const pouch=airPouch(root),fan=handFan(root),inject=syringe(root),wheel=paperWheel(root);
  const cup=drinkingGlass(root,-.52,.48,1.02);cup.level(.64);
  const stripes=node(root,-.51,.51,-.59);
  block(stripes,1.16,.83,.027,finish("#f1e9d8"));
  for(let i=0;i<5;i++)block(stripes,.060,.66,.017,finish("#4c6965"),(i-2)*.19,0,.025);
  const streamer=node(root,1.14);
  wire(streamer,[[0,0,0],[0,1.72,0],[-.40,1.72,0]],.032,finish("#9f805f","wood"));
  lathe(streamer,[[.25,0],[.26,.06],[.18,.11],[.01,.11]],finish("#8c9d8c"));
  const ribbon=node(streamer,-.40,1.69);
  surface(ribbon,20,2,(t,u)=>[(u-.5)*.15+.026*Math.sin(t*6),-t*.94,.02*Math.sin(t*9)],finish("#bb7959","paper"));
  const storage=node(root),quilt=node(storage),valve=lathe(storage,[[.17,0],[.18,.05],[.14,.07],[.01,.07]],finish("#52756a"),.52,.48);
  const cloth=finish("#d3c4a4").clone();cloth.roughness=.96;
  cloth.map=paintedTexture(256,256,(ctx,w,h)=>{
    ctx.fillStyle="#faf4e5";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="rgba(111,98,71,.12)";ctx.lineWidth=1;
    for(let i=0;i<h;i+=3){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(w,i);ctx.stroke();}
    ctx.setLineDash([3,2]);ctx.strokeStyle="#b5a88c";ctx.lineWidth=1.4;
    for(let i=-4;i<8;i++)for(const dir of [-1,1]){ctx.beginPath();ctx.moveTo(i*52,0);ctx.lineTo(i*52+dir*h,h);ctx.stroke();}
  });
  for(let i=0;i<3;i++){
    const layer=mesh(quilt,new RoundedBoxGeometry(2.04,.225,1.19,4,.108),cloth,.028*Math.sin(i),.14+i*.185);
    layer.rotation.y=(i-1)*.03;
    wire(layer,[[-.92,.004,.58],[-.45,.003,.60],[.42,.003,.60],[.92,.006,.58]],.009,finish("#ab9c7e"));
  }
  const film=mesh(storage,new RoundedBoxGeometry(2.24,.77,1.37,3,.085),finish("#b6d9cd","clear"),0,.42);
  const pump=node(storage,1.53);
  lathe(pump,[[.27,.02],[.27,.08],[.12,.13],[.12,.76],[.14,.79],[.001,.80]],finish("#66847b"));
  const handle=node(pump);wire(handle,[[0,.70,0],[0,1.04,0]],.042,finish("#aeafb0","metal"));block(handle,.47,.075,.09,finish("#4b6359"),0,1.07);
  wire(pump,[[0,.17,0],[-.25,.13,.16],[-.50,.21,.22],[-1.00,.50,0]],.026,finish("#4b534c"));
  const jet=node(root),streaks=[-.11,0,.11].map(y=>wire(jet,[[0,y,0],[.38,y*.7,0],[.77,y,0]],.016,finish("#538e9a")));
  const direction=mesh(jet,new T.ConeGeometry(.076,.17,8),finish("#538e9a"),.80);direction.rotation.z=-Math.PI/2;
  const witness=block(wheel.root,.028,.16,.03,finish("#a85e3d"),0,2.27,.04);
  let usingSyringe=false,bagSwept=false,long=false,volume=0,speed=0,coasting=false,lastStep=-1,sweepExtent=0;
  function pack(f:number){
    quilt.scale.y=1-.63*f;film.scale.y=1-.57*f;film.position.y=.42-.22*f;valve.position.y=.82-.46*f;
  }
  hot(pouch.root,hunt?()=>bagSwept?"tie|sweep":"sweep|tie":"round|long",1.4,.03,"气袋");
  hot(fan,"fan",1.30,.10,"扇子");hot(inject.root,"syringe",.23,.05,"注射器");
  hot(wheel.head,"release|turn",.58,0,"纸风车");
  hot(cup.body,"color|clear|smell",1.03,0,"纯水");
  hot(quilt,"bag|thin",.59,.25,"棉被");hot(pump,"pump",1.15,0,"抽气筒");
  return {play(v:WorkbenchView):Round|null{
    if(hunt&&v.step===0&&v.controls.has("sweep")){
      const tied=v.field.querySelector<HTMLElement>("[data-air-bag]")?.dataset.tied==="true";
      if(tied)return null;
      const grasp=spot(pouch.root,bagSwept?"捏袋口":"兜空气",bagSwept?"niē dài kǒu":"dōu kōng qì",0,bagSwept?1.35:.85);
      return {hint:bagSwept?"袋子鼓起来了，按住袋口把空气留在里面。":"拿着袋子横着兜一下，让空气进去。",grips:[{...grasp,kind:bagSwept?"hold":"swipe",key:bagSwept?"tie":"sweep",
        preview:f=>{pouch.root.rotation.z=bagSwept?0:-f*.19;pouch.root.position.x=bagSwept?0:f*.48;if(!bagSwept)pouch.shape(f,false,false);},
        finish:(f,commit)=>{sweepExtent=!bagSwept&&commit?f:0;pouch.root.rotation.z=0;if(!commit&&!bagSwept)pouch.shape(0,false,false);}}]};
    }
    if(!hunt&&v.step===1&&v.field.querySelector(".inflated-bag.round,.inflated-bag.long")){
      return {hint:"把鼓起的袋口对准风车，松手放气。",grips:[
        carry(spot(pouch.root,"袋口","dài kǒu",0,1.35),[target("release",spot(wheel.head,"风车","fēng chē",0,.12))])]};
    }
    return null;
  },update(v:WorkbenchView){
    const tools=hunt&&v.step===1,shape=!hunt&&v.step===1,check=!hunt&&v.step===0;
    const bag=v.field.querySelector<HTMLElement>("[data-air-bag],.inflated-bag");
    bagSwept=bag?.dataset.swept==="true";
    const panel=v.field.querySelector<HTMLElement>(".bag-and-fan");
    const released=panel?.dataset.released==="true";
    long=panel?.dataset.shape==="long";
    if(v.step!==lastStep){volume=speed=0;coasting=false;jet.visible=false;wheel.head.rotation.z=0;}
    lastStep=v.step;
    pouch.root.visible=hunt?(v.step===0||v.step>=3):shape;
    pouch.root.position.x=shape?-.94:0;pouch.root.rotation.z=shape?-.30:0;
    if(!released){volume=Number(bagSwept||!!panel?.dataset.shape);pouch.shape(volume,long,bag?.dataset.tied==="true");}
    cup.body.visible=stripes.visible=check;
    wheel.root.visible=!hunt&&!check;wheel.root.position.x=shape?.88:0;
    usingSyringe=v.choice==="syringe";inject.root.visible=fan.visible=tools;
    fan.position.set(-1.28,0,-.28);
    inject.root.position.set(-.60,1.19,.12);
    streamer.visible=tools;storage.visible=hunt&&v.step===2;
    const packed=v.controls.get("bag")?.getAttribute("aria-pressed")==="true";
    const compressed=v.controls.get("pump")?.getAttribute("aria-pressed")==="true";
    film.visible=valve.visible=packed;witness.visible=shape&&released;
    if(v.choice==="pump"&&compressed){
      motion.run(storage,1.25,f=>{const stroke=3*f;handle.position.y=.36*Math.sin(Math.PI*stroke)**2;pack((Math.floor(stroke)+phase(stroke%1,.40,1))/3);});
    }else motion.run(storage,0,()=>{pack(Number(compressed));handle.position.y=0;});
    if(tools&&(v.choice==="syringe"||v.choice==="fan")){
      jet.position.set(usingSyringe?.47:-.25,1.19,.14);
      motion.run(ribbon,1.1,f=>{
        const push=phase(f,0,.46),air=phase(f,.16,.38)*(1-phase(f,.58,.88));
        inject.plunger.position.y=.47*push;
        jet.visible=f===1||air>.03;jet.scale.set(f===1?.37:Math.max(.01,air),.7,.7);
        ribbon.rotation.z=.90*phase(f,.26,.56)*(1-.67*phase(f,.71,1));
        fan.rotation.z=usingSyringe?0:-.36*Math.sin(push*Math.PI);
      });
    }else if(!hunt&&(v.choice==="release"&&released||v.choice==="turn")){
      const start=wheel.head.rotation.z;
      jet.position.set(-.47,1.48,.09);
      motion.run(wheel,2.25,f=>{
        const exhaust=phase(f,0,.56);
        volume=1-exhaust;pouch.shape(volume,long,false);
        jet.visible=(f>.02&&f<.62)||f===1;jet.scale.set(f===1?.85:Math.max(.01,1.5*phase(f,.01,.16)),1,1);
        streaks.forEach(s=>s.visible=f>.02&&f<.60);
        // Integrate an accelerating rotor followed by a freely decelerating rotor.
        const a=T.MathUtils.clamp((f-.09)/.47,0,1),c=T.MathUtils.clamp((f-.56)/.44,0,1);
        speed=f<=.56?10*a:10*(1-c)**2;coasting=f>.56&&f<1;
        wheel.head.rotation.z=start-2.25*10*(.47*a*a/2+.44*(1-(1-c)**3)/3);
      });
    }else{
      jet.visible=false;speed=0;coasting=false;ribbon.rotation.z=fan.rotation.z=inject.plunger.position.y=0;
      if(shape&&!released){motion.run(wheel,0,()=>{});wheel.head.rotation.z=0;}
      if(hunt&&v.choice==="sweep"){
        const start=sweepExtent;sweepExtent=0;
        motion.run(pouch,.64,f=>{volume=start+(1-start)*phase(f);pouch.root.position.x=start*.48*(1-f)+(1-start)*.4*Math.sin(Math.PI*f);pouch.shape(volume,false,false);});
      }
    }
  },evidence:()=>(long?"长袋":"圆袋")+"，袋内气量 "+Math.round(volume*100)+"%，风车"+(coasting?"惯性滑行":speed>.02?"受风转动":"静止")+"，转角 "+Math.round(-wheel.head.rotation.z*180/Math.PI)+"°"};
}
