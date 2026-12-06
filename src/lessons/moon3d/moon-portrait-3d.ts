import * as THREE from "three";
import {matHeight, paintedTexture, reducedMotion} from "../../lab3d/stage";
import {moonPortrait} from "../fieldwork/sky";
import {drawing} from "../fieldwork/moon-sketch";
import {moonStamp, shapes} from "../fieldwork/moon-shapes";
import {picture} from "../fieldwork/materials";
import {ball, box, brass, buildMoonDisc, buildMoonSphere, buildStarField, ease, group, inkBlue, inscription, paintPhase,
  panel, part, peg, phaseAngle, plaque, rim, starPaper, stars, tau, wood, type MoonWorld, type Phase} from "./moon-assets";
import type {MoonLesson, MoonScene} from "./lesson";

type State=ReturnType<ReturnType<typeof moonPortrait>["view"]>;
const phases:Phase[]=["crescent","half","full"];
function cardPainting(g:CanvasRenderingContext2D,w:number,h:number,memory:string,paths:string[],title:string,compare:boolean) {
  starPaper(g,w,h);
  if (compare) {
    g.save(); g.setLineDash([8,6]); g.lineWidth=3; g.strokeStyle="#efd48b"; g.strokeRect(20,20,w-40,h*.73); g.restore();
  }
  if (memory==="ink") {
    g.save(); g.translate(w*.055,h*.10);
    // Fit the very same 240 × 150 SVG coordinates without stretching the child's line.
    const scale=Math.min(w*.89/240,h*.59/150);
    g.translate((w*.89-240*scale)/2,(h*.59-150*scale)/2); g.scale(scale,scale);
    g.strokeStyle="#fff0bb"; g.lineWidth=3; g.lineCap=g.lineJoin="round";
    for (const path of paths) g.stroke(new Path2D(path));
    g.restore();
  } else if (memory) paintPhase(g,phaseAngle(memory),w/2,h*.405,Math.min(w*.31,h*.30));
  else {
    g.strokeStyle="#a4acc0"; g.setLineDash([5,9]); g.lineWidth=2;
    g.beginPath(); g.arc(w/2,h*.41,h*.24,0,tau); g.stroke(); g.setLineDash([]);
    inscription(g,"？",w/2,h*.41,53,"#d4c596");
  }
  plaque(g,w,h,title);
}

function portraitScene(world:MoonWorld):MoonScene<State> {
  const root=group(world.stage.scene,0,matHeight,0), easel=group(root,-1.78,0,-.05);
  for (const side of [-1,1]) {
    const leg=box(easel,.125,1.97,.14,wood,side*.61,.9,-.18);
    leg.rotation.z=side*.13; leg.rotation.x=-.18;
  }
  const back=box(easel,.13,1.78,.14,wood,0,.83,-.54); back.rotation.x=.39;
  box(easel,1.97,.14,.39,"#b78550",0,.41,.16);
  const memoryCard=panel(root,1.97,1.74,brass,(g,w,h)=>cardPainting(g,w,h,"",[],"我的记忆卡",false));
  const observationCard=panel(root,1.97,1.74,brass,(g,w,h)=>cardPainting(g,w,h,"full",[],"示例观察卡",true));
  const memory=memoryCard.frame, sample=observationCard.frame;
  memory.name="memory-card"; sample.name="observation-card";
  memory.position.set(-1.78,1.27,-.11); memory.rotation.x=-.26;
  sample.position.set(1.83,1.21,-.13); sample.rotation.x=-.26;
  const stamps=group(root,-1.65,0,1.39);
  for (const [i,phase] of phases.entries()) {
    const handle=group(stamps,(i-1)*.71,.11,0);
    peg(handle,.25,.3,.22,wood);
    const disc=buildMoonDisc(handle,phase,.29);
    disc.position.set(0,.135,.015); disc.rotation.x=.39;
    world.pick(handle,phase);
  }
  const pencil=group(root,.03,.15,1.19); pencil.rotation.z=-1.28; pencil.rotation.x=1.18;
  peg(pencil,.077,.077,.94,"#e4a631");
  peg(pencil,.078,.078,.12,"#bd7056",0,.52);
  peg(pencil,.079,.079,.065,"#dbcbaa",0,.435);
  peg(pencil,.075,.012,.22,"#dfbf8b",0,-.57);
  peg(pencil,.026,0,.078,"#263650",0,-.69);
  world.pick(pencil,"draw");

  const window=group(root,1.79,0,-.23);
  box(window,1.78,.16,1.0,wood,0,.08,.08);
  for (const side of [-1,1]) box(window,.15,.82,.26,wood,side*.61,.42,-.08);
  const porthole=group(window,0,1.29,0); porthole.rotation.x=-.24;
  const disc=part(porthole,new THREE.CircleGeometry(1.06,72),new THREE.MeshBasicMaterial({map:
    paintedTexture(384,384,(g,w,h)=>{starPaper(g,w,h);})}));
  rim(porthole,1.07,.083,brass); rim(porthole,.972,.019,"#e9c987",0,0,.03);
  for (let i=0;i<12;i++) ball(porthole,.035,"#e9cf99",Math.cos(i*tau/12)*1.075,Math.sin(i*tau/12)*1.075,.067);
  world.pick(disc,"window");
  const moon=buildMoonSphere(porthole,.68,new THREE.Vector3(0,.62,.79));
  moon.position.set(0,0,.32); world.pick(moon,"window");
  const dust=buildStarField(porthole,1.53,1.12,21); dust.position.z=.1;

  const fabric=paintedTexture(256,384,(g,w,h)=>{
    for (let x=0;x<w;x++) {
      const fold=(Math.cos(x/w*Math.PI*6)+1)*.5;
      g.fillStyle="rgb("+Math.round(39+fold*19)+","+Math.round(55+fold*23)+","+Math.round(88+fold*27)+")";
      g.fillRect(x,0,1,h);
    }
    stars(g,w,h,49);
    g.strokeStyle="#e5c780"; g.lineWidth=7; g.beginPath(); g.moveTo(0,h-14);
    for (let x=0;x<=w;x+=4) g.lineTo(x,h-15-Math.cos(x/w*Math.PI*6)*4); g.stroke();
  });
  const curtains=[-1,1].map(side=>{
    const curtain=group(porthole,side*1.04,.035,.52);
    const geo=new THREE.PlaneGeometry(1.045,1.89,24,12), pos=geo.attributes.position;
    for (let i=0;i<pos.count;i++) {
      const u=(pos.getX(i)+.5225)/1.045, v=(pos.getY(i)+.945)/1.89;
      pos.setXYZ(i, -side*(u*1.045),pos.getY(i)+.04*Math.cos(u*Math.PI*6)*(1-v),.049*Math.cos(u*Math.PI*6));
    }
    geo.computeVertexNormals();
    part(curtain,geo,new THREE.MeshBasicMaterial({map:fabric,side:THREE.DoubleSide})); world.pick(curtain,"window");
    return curtain;
  });
  const rod=peg(porthole,.04,.04,2.36,brass,0,1.04,.55); rod.rotation.z=Math.PI/2;
  for (const x of [-1.19,1.19]) ball(porthole,.074,brass,x,1.04,.55);

  let state:State, step=0, open=0, compare=0, angle=0, targetAngle=0, flash=0, lastPaths:string[]|undefined, lastKey="";
  const narrow=matchMedia("(max-width:760px)");
  const halo=rim(porthole,.74,.022,"#ffe09b",0,0,.40); halo.visible=false;
  world.label(stamps,"月相印章","yuè xiàng yìn zhāng",0,.04,.53,()=>step===0).classList.add("minor");
  world.label(easel,"我的记忆卡","wǒ de jì yì kǎ",0,2.30,-.18,()=>step===0);
  world.label(window,"观测窗","guān cè chuāng",0,2.65,-.4,()=>step===1);
  return {
    update(s,n) {
      const looking=n===1;
      const left=looking?.20:-3.46,right=n===0?.43:3.45;
      world.stage.frameSubject(new THREE.Box3(new THREE.Vector3(left,.07,-1.18),new THREE.Vector3(right,2.96,1.36)),.31);
      state=s; step=n; const key=s.memory+(n>=2?"-pair":"");
      if (key!==lastKey || lastPaths!==s.lines) {
        memoryCard.repaint((g,w,h)=>cardPainting(g,w,h,s.memory,s.lines,s.memory==="ink"?"我的手绘卡":"我的记忆卡",n>=2));
        lastPaths=s.lines; lastKey=key;
      }
      if (!s.revealed) {targetAngle=0; flash=0;}
    },
    resolve(key){return key==="window" ? step===1?(state.revealed?"turn":"reveal"):"" : step===0?key:"";},
    turn(delta){targetAngle+=delta;},
    retry(){flash=1;},
    tick(dt,time) {
      open=ease(open,state.revealed?1:0,dt,4.8); compare=ease(compare,step>=2?1:0,dt,6);
      angle=ease(angle,targetAngle,dt,10);
      moon.visible=open>.025; moon.scale.setScalar(.79+.21*open);
      moon.position.y=(open-1)*.51; moon.rotation.y=angle+(reducedMotion.matches?0:.09*Math.sin(time*.52));
      curtains.forEach(c=>c.scale.x=1-.89*open);
      dust.visible=open>.25; dust.material.opacity=open*(reducedMotion.matches?.78:.73+.18*Math.sin(time*1.9));
      flash=Math.max(0,flash-dt); halo.visible=step===1 && flash>0 && state.revealed;
      halo.scale.setScalar(1+(reducedMotion.matches?0:.04*Math.sin(flash*17)));
      const pairScale=narrow.matches?1.52:1, separation=1.13*pairScale;
      memory.visible=step!==1;
      memory.scale.setScalar(THREE.MathUtils.lerp(1,pairScale,compare));
      memory.position.set(THREE.MathUtils.lerp(-1.78,-separation,compare),THREE.MathUtils.lerp(1.27,1.06*pairScale,compare),-.11+.69*compare);
      sample.visible=compare>.01; sample.position.set(THREE.MathUtils.lerp(1.79,separation,compare),1.06*pairScale,-.13+.71*compare);
      sample.scale.setScalar(Math.max(.01,compare*pairScale));
      easel.visible=step===0||step>=2&&compare<.985;window.visible=step===1||step>=2&&compare<.985;
      easel.scale.setScalar(Math.max(.01,1-compare)); window.scale.setScalar(Math.max(.01,1-compare));
      stamps.visible=pencil.visible=step===0;
    }
  };
}

export const portrait:MoonLesson<State>={
  create:moonPortrait, scene:portraitScene,
  stamps:[["memory","记忆卡","jì yì kǎ"],["observe","观察卡","guān chá kǎ"],["compare","比轮廓","bǐ lún kuò"]],
  discoveries(s) {
    return {memory:s.memory?(s.memory==="ink"?"收好了自己画的月亮。":"我记得的月亮像"+shapes[s.memory]+"。"):"",
      observe:s.matched?"这次观察的亮面接近圆形。":"", compare:s.decision?(s.decision==="same"?"两张轮廓相像。":"两张轮廓有不同。"):""};
  },
  guide(s,n) {
    if (n===0) return s.painting?"画出你记得的月亮，画好后收下这幅画。":"选一枚月亮印章，也可以自己画一画。";
    return n===1?(s.revealed?"沿着亮面看一圈，它是什么形状？":"翻开帘布，看看窗里的月亮。"):n===2?"两张月亮卡放在一起了。比一比，形状一样吗？":"收好了你的记忆卡和观察卡。";
  },
  flat(s,n) {
    if (n===0 && s.memory) return '<figure class="flat-moon">'+(s.memory==="ink"?drawing(s.lines):moonStamp(s.memory))+'<figcaption>我的记忆卡</figcaption></figure>';
    if (n===1 && !s.revealed) return '<button class="flat-curtain" data-choice="reveal">翻开月亮观察图</button>';
    if (n===1) return picture("moon","示例观察图中的满月");
  },
  markings(g,w,h) {
    g.strokeStyle="#a5a3a4"; g.lineWidth=3; g.setLineDash([12,8]);
    g.strokeRect(w*.07,h*.13,w*.38,h*.56); g.beginPath(); g.arc(w*.72,h*.45,h*.27,0,tau); g.stroke(); g.setLineDash([]);
    inscription(g,"月 亮 观 测 手 记",w*.74,h*.87,19,inkBlue);
  },
  demo:["crescent","advance","reveal","full","advance","different","advance"]
};
