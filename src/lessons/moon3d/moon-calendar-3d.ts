import * as THREE from "three";
import {createToonMaterial, matHeight, paintedTexture, reducedMotion} from "../../lab3d/stage";
import {moonCalendar} from "../fieldwork/sky";
import {shapes} from "../fieldwork/moon-shapes";
import {picture} from "../fieldwork/materials";
import {ball, box, brass, buildMoonSphere, ease, group, inscription, nights, paintPhase, panel, part, peg,
  phaseAngle, plaque, rim, starPaper, stars, tau, wood, type MoonWorld} from "./moon-assets";
import type {MoonLesson, MoonScene} from "./lesson";

type State=ReturnType<ReturnType<typeof moonCalendar>["view"]>;
const order=[2,0,1], orbit=1.33;
function paintEarth(g:CanvasRenderingContext2D,w:number,h:number) {
  g.fillStyle="#388bba"; g.fillRect(0,0,w,h);
  const lands=[
    [[0,26],[13,17],[29,20],[40,30],[32,36],[24,38],[25,47],[20,52],[14,43],[9,40]],
    [[24,49],[33,49],[38,56],[36,68],[30,84],[27,79],[28,64],[23,57]],
    [[45,30],[51,22],[58,25],[62,18],[73,23],[83,20],[96,31],[91,42],[82,41],[80,52],[72,44],[67,50],[61,39],[55,42],[50,37]],
    [[47,40],[54,39],[61,46],[59,56],[54,68],[50,68],[48,57],[44,49]],
    [[81,61],[89,57],[94,63],[92,70],[84,70],[81,66]],[[32,12],[39,9],[41,18],[35,25]]
  ];
  g.fillStyle="#76ac74"; g.strokeStyle="#4c8565"; g.lineWidth=1.5;
  for (const points of lands) {
    g.beginPath(); points.forEach(([x,y],i)=>i?g.lineTo(x*w/100,y*h/100):g.moveTo(x*w/100,y*h/100)); g.closePath(); g.fill();g.stroke();
  }
  g.fillStyle="#dae8dd"; g.fillRect(0,0,w,h*.06); g.fillRect(0,h*.92,w,h*.08);
  g.strokeStyle="rgba(239,249,222,.19)"; g.lineWidth=1; g.beginPath();
  for (let x=0;x<w;x+=w/12) {g.moveTo(x,0);g.lineTo(x,h);}
  for (let y=h/6;y<h;y+=h/6) {g.moveTo(0,y);g.lineTo(w,y);} g.stroke();
}

function calendarScene(world:MoonWorld):MoonScene<State> {
  const root=group(world.stage.scene,0,matHeight,0), instrument=group(root);
  const dial=group(instrument,-1.27,0,0), mirror=group(instrument,2.56,0,.02);
  const dialTex=paintedTexture(512,512,(g,w,h)=>{
    g.fillStyle="#203058"; g.fillRect(0,0,w,h); stars(g,w,h,118);
    for (const r of [247,230,179,77]) {
      g.strokeStyle=r===247?"#e5b85e":"#8c805f"; g.lineWidth=r===247?10:2; g.beginPath(); g.arc(256,256,r,0,tau); g.stroke();
    }
    g.strokeStyle="#f0c66d";
    for (let i=0;i<64;i++) {
      const a=i*tau/64, inset=i%4?238:231;
      g.lineWidth=i%4?1.7:3; g.beginPath(); g.moveTo(256+inset*Math.cos(a),256+inset*Math.sin(a));
      g.lineTo(256+245*Math.cos(a),256+245*Math.sin(a)); g.stroke();
    }
  });
  peg(dial,1.86,1.91,.15,wood,0,.09);
  const plate=part(dial,new THREE.CircleGeometry(1.84,80),new THREE.MeshBasicMaterial({map:dialTex}),0,.173);
  plate.rotation.x=-Math.PI/2;
  const rail=rim(dial,orbit,.035,brass,0,.20); rail.rotation.x=Math.PI/2;
  peg(dial,.14,.24,.10,brass,0,.24); peg(dial,.049,.072,.56,brass,0,.50);
  const earthMat=createToonMaterial("white",{map:paintedTexture(384,192,paintEarth)});
  const earth=ball(dial,.44,earthMat,0,.96); earth.rotation.z=.21;
  const axis=peg(dial,.021,.021,1.02,brass,0,.96); axis.rotation.z=.21;
  const lamp=group(dial,2.39,0,-.13);
  peg(lamp,.20,.26,.12,wood,0,.07); peg(lamp,.047,.084,.90,brass,0,.55);
  const light=ball(lamp,.30,new THREE.MeshBasicMaterial({color:"#ffcf5e"}),0,1.09);
  rim(light,.36,.018,brass).rotation.y=.26;
  for (let i=0;i<10;i++) {
    const a=i*tau/10, ray=box(light,.031,.105,.034,brass,.43*Math.sin(a),.43*Math.cos(a),0,false); ray.rotation.z=-a;
  }
  // Parallel rays point from the lamp toward the same +X-facing lunar hemisphere at every date.
  for (const z of [-.18,.06,.30]) {
    const ray=box(dial,.40,.022,.022,"#f1be57",1.96,.40,z,false);
    const head=part(ray,new THREE.ConeGeometry(.049,.11,8),"#e9ab3d",-.23); head.rotation.z=Math.PI/2;
  }
  const arm=group(dial); peg(arm,.028,.052,.66,brass,0,.53);
  const moon=buildMoonSphere(arm,.295); moon.position.y=.96;
  moon.name="orbiting-moon"; earth.name="earth";
  const nodes=nights.map((n,i)=>{
    const node=group(dial,Math.cos(n.angle)*orbit,.22,Math.sin(n.angle)*orbit);
    peg(node,.16,.205,.072,brass);
    const light=new THREE.MeshBasicMaterial({color:"#ffe187",side:THREE.DoubleSide,transparent:true,opacity:.70});
    const glow=part(node,new THREE.RingGeometry(.19,.255,36),light,0,.044);
    glow.rotation.x=-Math.PI/2;
    world.pick(node,"node-"+n.key);
    // Offset the front labels away from the planet and put the far date above its pedestal.
    const tag=world.label(node,n.label,n.py,i===0?.14:i===2?-.18:0,i===3?.46:.11,i===3?-.26:.38,()=>step===0);
    tag.classList.add("date-tag"); tag.dataset.date=n.key; tag.dataset.choice=n.key;
    return {glow,light,tag};
  });
  const sunTag=world.label(lamp,"太阳光","tài yáng guāng",0,1.67,0,()=>step===0); sunTag.classList.add("sun-tag");
  box(mirror,1.80,.15,1.08,wood,0,.085);
  for (const x of [-.71,.71]) box(mirror,.10,.83,.14,brass,x,.47,-.18);
  const screen=panel(mirror,1.87,1.95,brass,()=>{});
  screen.frame.name="phase-mirror";
  screen.frame.rotation.x=-.26; screen.frame.position.set(0,1.17,-.09);
  function mirrorFace(angle:number,title:string) {
    screen.repaint((g,w,h)=>{starPaper(g,w,h); paintPhase(g,angle,w*.5,h*.409,w*.291); plaque(g,w,h,title);});
  }

  const rack=group(root), slots:number[]=[-2.13,0,2.13];
  slots.forEach((x,i)=>{
    const seat=group(rack,x,.10,1.66);
    box(seat,1.40,.16,.78,wood);
    box(seat,1.19,.021,.54,"#5c443a",0,.088,0,false);
    for (const side of [-1,1]) box(seat,.10,.12,.72,brass,side*.625,.11,0,false);
    const label=panel(seat,.33,.25,"#c69555",(g,w,h)=>{g.fillStyle="#f6e7c9";g.fillRect(0,0,w,h);inscription(g,String(i+1),w/2,h/2,200,"#493e35");});
    label.frame.rotation.x=-.68; label.frame.position.set(0,.015,.434);
  });
  const cards=order.map((i,column)=>{
    const n=nights[i], tile=panel(rack,1.18,.91,wood,(g,w,h)=>{
      starPaper(g,w,h); paintPhase(g,n.angle,w*.5,h*.385,h*.288); plaque(g,w,h,n.label);
    }).frame;
    tile.position.set(slots[column],.58,.50); tile.rotation.x=-.55;
    world.pick(tile,"tile-"+n.key);
    return {tile,i,column,settle:0,shake:0};
  });
  const record=panel(root,2.55,1.87,brass,()=>{}); record.frame.rotation.x=-.25;
  record.frame.name="journal-card";
  let state:State, step=0, cur=nights[0].angle as number, shift=0, recordRise=0, shownAngle=NaN, shownTitle="", lastEntry:State["entry"];
  function recordFace(entry:NonNullable<State["entry"]>) {
    record.repaint((g,w,h)=>{
      g.fillStyle="#fff2d6";g.fillRect(0,0,w,h); g.strokeStyle="#c49b5f";g.lineWidth=3;g.strokeRect(12,12,w-24,h-24);
      inscription(g,entry.day,w*.5,h*.14,31,"#634224");
      const phase=Object.keys(shapes).find(k=>shapes[k]===entry.finding);
      if (phase==="cloud") {
        g.fillStyle="#91a3b3";g.beginPath();
        for (const [x,y,r] of [[.43,.45,.079],[.51,.406,.11],[.59,.456,.077]]) {g.moveTo(w*x+w*r,h*y);g.arc(w*x,h*y,w*r,0,tau);}g.fill();
      } else if (phase) paintPhase(g,phase==="gibbous"?.76*Math.PI:phaseAngle(phase),w/2,h*.43,h*.211);
      inscription(g,entry.place,w/2,h*.72,29,"#4d5c69",w*.86); plaque(g,w,h,entry.finding);
    });
  }
  return {
    update(s,n) {
      world.stage.frameSubject(new THREE.Box3(new THREE.Vector3(-3.67,.10,-1.80),new THREE.Vector3(3.67,2.52,2.22)),.49);
      state=s; step=n; rack.visible=n===1;
      nodes.forEach(({tag},i)=>tag.classList.toggle("active",i===s.active));
      if (s.entry && s.entry!==lastEntry) recordFace(s.entry);
      lastEntry=s.entry;
      if (n!==1) cards.forEach(c=>{c.shake=0; if (n===0) c.settle=0;});
      if(reducedMotion.matches)this.tick(0,0);
    },
    retry(key){const card=cards.find(c=>nights[c.i].key===key);if (card) card.shake=1;},
    resolve(key){return key.startsWith(step===0?"node-":step===1?"tile-":"none-")?key.slice(5):"";},
    tick(dt,time) {
      const night=nights[state.active], delta=THREE.MathUtils.euclideanModulo(night.angle-cur+Math.PI,tau)-Math.PI;
      cur=ease(cur,cur+delta,dt,7);
      arm.position.set(Math.cos(cur)*orbit,0,Math.sin(cur)*orbit);
      moon.rotation.y=-cur; // Keep the same lunar face directed toward Earth as the Moon revolves.
      if (!reducedMotion.matches) earth.rotation.y-=dt*.27;
      for (const [i,{glow,light}] of nodes.entries()) {
        light.opacity=i===state.active?(reducedMotion.matches?.95:.84+.12*Math.sin(time*3.8)):.43;
        glow.scale.setScalar(i===state.active?1.16:1);
      }
      const remaining=THREE.MathUtils.euclideanModulo(night.angle-cur+Math.PI,tau)-Math.PI;
      const turning=Math.abs(remaining)>.035;
      const title=turning?"地球视角":"农历"+night.label+" · 地球视角";
      if (!Number.isFinite(shownAngle)||Math.abs(cur-shownAngle)>.022||title!==shownTitle) {
        mirrorFace(turning?cur:night.angle,title); shownAngle=cur; shownTitle=title;
        world.stage.scene.userData.phaseTitle=title;
        document.getElementById("stage")?.setAttribute("aria-label",title);
      }
      shift=ease(shift,step===0?0:1,dt,5);
      instrument.position.set(0,0,-.99*shift); instrument.scale.setScalar(1-.31*shift);
      rack.position.y=ease(rack.position.y,rack.visible?0:-.48,dt,5);
      cards.forEach(c=>{
        c.settle=ease(c.settle,c.i<state.ordered?1:0,dt,5.5); c.shake=reducedMotion.matches?0:Math.max(0,c.shake-dt*2.1);
        c.tile.position.x=THREE.MathUtils.lerp(slots[c.column],slots[c.i],c.settle);
        c.tile.position.z=.47+1.17*c.settle;
        c.tile.position.y=.58-.30*c.settle+.58*Math.sin(c.settle*Math.PI);
        c.tile.rotation.x=-.55-.53*c.settle;
        c.tile.rotation.z=reducedMotion.matches?0:Math.sin(c.shake*24)*c.shake*.12;
      });
      recordRise=ease(recordRise,state.entry?1:0,dt,5); record.frame.visible=recordRise>.01;
      record.frame.position.set(0,-.9+2.06*recordRise,1.13); record.frame.scale.setScalar(Math.max(.01,recordRise));
    }
  };
}
export const calendar:MoonLesson<State>={
  create:moonCalendar,scene:calendarScene,
  stamps:nights.map(n=>[n.key,n.label,n.py] as const),
  discoveries(s) {return Object.fromEntries(nights.filter(n=>s.seen.has(n.key)).map(n=>[n.key,shapes[n.shape]+"，"+(n.shape==="full"?"亮面接近圆形。":n.shape==="waning"?"左侧亮。":"右侧亮。")]));},
  count(s,n){return n===0?s.seen.size+"/4":n===1?s.ordered+"/3":n===2?"记月亮":"已记录";},
  guide(_s,n){return ["点一点农历日期，看看这天月亮亮在哪里。","从月初往后，按日期点亮三块月相木牌。","可以用示例练习，也可以记下自己看到的天空。","月亮记录已经收好，下次可以接着写。"][n];},
  caption(s,n){return n===1?(s.ordered===3?"初三　→　初八　→　十五":"从月初开始 · 已放好 "+s.ordered+" 张木牌"):"";},
  flat(_s,n){if (n===2) return picture("moon-cards","示例月相记录");},
  markings(g) {
    g.setLineDash([10,7]);g.lineWidth=3;g.strokeStyle="#61769d";g.beginPath();g.arc(360,290,221,0,tau);g.stroke();
    g.strokeStyle="#be9757";g.strokeRect(694,112,278,344);g.setLineDash([]);
    g.fillStyle="#c9a469";
    for (const y of [257,289,321]) {g.beginPath();g.moveTo(652,y-3);g.lineTo(613,y-3);g.lineTo(613,y-10);g.lineTo(598,y);g.lineTo(613,y+10);g.lineTo(613,y+3);g.lineTo(652,y+3);g.fill();}
  },
  demo:["day3","day8","day15","day22","advance","day3","day8","day15","advance","practice","example-half","save"]
};
