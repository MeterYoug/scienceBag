import * as THREE from "three";
import {createToonMaterial, matHeight, paintedTexture, reducedMotion} from "../../lab3d/stage";
import {dayAndNight} from "../fieldwork/sky";
import {picture} from "../fieldwork/materials";
import {ball, box, brass, buildMoonSphere, buildStarField, ease, group, 
  part, peg, paintPhase, rim, tau, wood, type MoonWorld} from "./moon-assets";
import {barnOwl,pupil} from "../../lab3d/specimens";
import type {MoonLesson, MoonScene} from "./lesson";

type State=ReturnType<ReturnType<typeof dayAndNight>["view"]>;
function campusSky(parent:THREE.Object3D) {
  const positions=[],uv=[],indices=[];
  for (let i=0;i<=48;i++) {
    const u=i/48, x=(u-.5)*7.04, z=-1.64+.43*(2*u-1)**2, top=2.28+.69*Math.sin(u*Math.PI);
    for (const v of [0,1]) {positions.push(x,.13+top*v,z); uv.push(u,v);}
    if (i) {const a=(i-1)*2; indices.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  const geo=new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(indices); geo.computeVertexNormals();
  const uniforms={dusk:{value:0},dayTop:{value:new THREE.Color("#69b7ec")},dayBottom:{value:new THREE.Color("#d6ede9")},
    nightTop:{value:new THREE.Color("#142349")},nightBottom:{value:new THREE.Color("#45577a")}};
  const mat=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,
    vertexShader:"varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 v; uniform float dusk; uniform vec3 dayTop,dayBottom,nightTop,nightBottom;
      void main(){vec3 c=mix(mix(dayBottom,dayTop,v.y),mix(nightBottom,nightTop,v.y),dusk);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`});
  const mesh=part(parent,geo,mat); mesh.castShadow=false;
  const arch=Array.from({length:25},(_,i)=>{const u=i/24;return new THREE.Vector3((u-.5)*7.04,2.41+.69*Math.sin(u*Math.PI),-1.64+.43*(2*u-1)**2);});
  part(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arch),38,.035,7,false),brass);
  return {mesh,uniforms};
}
function schoolyard(g:CanvasRenderingContext2D,w:number,h:number) {
  g.fillStyle="#8da976";g.fillRect(0,0,w,h);
  g.strokeStyle="#b6c28d";g.lineWidth=3;
  for (let i=0;i<86;i++) {const x=i*193%w,y=i*117%h;g.beginPath();g.moveTo(x,y);g.lineTo(x+4,y-4);g.stroke();}
  g.fillStyle="#d3c8a5";g.fillRect(w*.12,h*.49,w*.76,h*.08);
  g.fillRect(w*.48,h*.34,w*.048,h*.59);
  const x=w*.18,y=h*.62,tw=w*.61,th=h*.31;
  g.fillStyle="#c37b54";g.beginPath();g.roundRect(x,y,tw,th,th/2);g.fill();
  g.strokeStyle="#ffddb3";g.lineWidth=2;
  for (const inset of [5,12,19]) {g.beginPath();g.roundRect(x+inset,y+inset,tw-inset*2,th-inset*2,(th-inset*2)/2);g.stroke();}
  g.fillStyle="#9fb582";g.beginPath();g.roundRect(x+25,y+25,tw-50,th-50,(th-50)/2);g.fill();
  g.strokeStyle="#e3e6b9";g.lineWidth=2;g.strokeRect(x+tw*.29,y+th*.3,tw*.42,th*.40);
  g.beginPath();g.arc(x+tw*.5,y+th*.50,th*.14,0,tau);g.stroke();g.beginPath();g.moveTo(x+tw*.5,y+th*.30);g.lineTo(x+tw*.5,y+th*.70);g.stroke();
}
function campusScene(world:MoonWorld):MoonScene<State> {
  const root=group(world.stage.scene,0,matHeight,0), campus=group(root), sky=campusSky(campus);
  world.pick(sky.mesh,"sky");
  const board=box(campus,7.12,.20,3.46,wood,0,.10,.02);
  box(board,7.06,.06,3.41,"#64845e",0,.113,0);
  const lawn=new THREE.MeshBasicMaterial({map:paintedTexture(800,416,schoolyard)});
  const yard=part(campus,new THREE.PlaneGeometry(7.03,3.38),lawn,0,.249,.02);
  yard.rotation.x=-Math.PI/2; yard.castShadow=false;
  const building=group(campus,-.25,.26,-.38);
  box(building,2.77,.98,.77,"#efd7a6",0,.52,.0);
  box(building,2.88,.095,.85,"#b88a68",0,.054,0);
  box(building,2.81,.069,.80,"#d3a17a",0,.53,0);
  const roof=new THREE.Shape();roof.moveTo(-.52,0);roof.lineTo(0,.37);roof.lineTo(.52,0);roof.closePath();
  const roofMesh=part(building,new THREE.ExtrudeGeometry(roof,{depth:2.99,bevelEnabled:false}),"#b85342",1.495,1.01,0,true);
  roofMesh.rotation.y=-Math.PI/2;
  const ridge=peg(building,.046,.046,3.03,"#d9815c",0,1.39,0);ridge.rotation.z=Math.PI/2;
  const pane=createToonMaterial("#5b8497",{emissive:"#ffcb65",emissiveIntensity:0});
  for (const y of [.32,.75]) for (const x of [-1.15,-.80,-.45,.45,.80,1.15]) {
    box(building,.253,.266,.051,"#976c54",x,y,.407,false);
    box(building,.202,.213,.022,pane,x,y,.444,false).name="campus-window";
    box(building,.018,.214,.011,"#e4c69a",x,y,.460,false);
    box(building,.20,.018,.011,"#e4c69a",x,y+.022,.461,false);
  }
  box(building,.50,.093,.22,"#ba6347",0,.57,.48);
  box(building,.38,.45,.056,"#79614d",0,.28,.422);box(building,.018,.39,.012,"#d4ae73",0,.27,.455,false);
  for (const [i,w] of [.59,.47].entries()) box(building,w,.053,.26,"#cec5b2",0,.027+i*.05,.56-i*.09,false);
  const clockFace=paintedTexture(128,128,(g,w,h)=>{
    g.fillStyle="#fff2cf";g.fillRect(0,0,w,h);g.strokeStyle="#584c45";g.lineWidth=8;
    g.beginPath();g.moveTo(64,22);g.lineTo(64,64);g.lineTo(91,76);g.stroke();
  });
  const clock=part(building,new THREE.CircleGeometry(.138,32),new THREE.MeshBasicMaterial({map:clockFace}),0,.817,.446);
  rim(clock,.14,.015,brass);

  for (const [i,[x,z]] of [[-2.43,-.44],[1.93,-.58],[2.78,.15]].entries()) {
    const tree=group(campus,x,.25,z);peg(tree,.075,.11,.57,"#926e48",0,.28);
    const col=["#779c63","#668c64","#82a269"][i];
    ball(tree,.37,col,0,.80).scale.set(.93,1.22,.88);
    ball(tree,.26,col,-.23,.71,.05);ball(tree,.23,col,.20,.73,.05);
    peg(tree,.28,.32,.06,"#b7b18b",0,.035);
  }
  const flagPole=group(campus,-2.46,.25,.77);peg(flagPole,.18,.24,.08,"#bcb29b",0,.04);
  peg(flagPole,.022,.034,1.12,brass,0,.63);ball(flagPole,.049,brass,0,1.215);
  const flag=group(flagPole,0,1.08,0);
  const cloth=new THREE.Shape();cloth.moveTo(0,.025);cloth.bezierCurveTo(.15,.13,.32,-.095,.49,0);
  cloth.lineTo(.47,-.22);cloth.bezierCurveTo(.26,-.33,.15,-.11,0,-.20);cloth.closePath();
  part(flag,new THREE.ShapeGeometry(cloth),new THREE.MeshBasicMaterial({color:"#c44e42",side:THREE.DoubleSide}));
  const lamps=group(campus,2.63,.25,.97);
  peg(lamps,.028,.043,.56,"#525d60",0,.28);const lamp=ball(lamps,.10,pane,0,.60);
  peg(lamp,.024,.13,.07,"#6c746d",0,.087);

  const sun=group(campus);ball(sun,.247,new THREE.MeshBasicMaterial({color:"#ffce54"}));rim(sun,.289,.022,"#f2ae43");
  for(let i=0;i<9;i++){const a=i*tau/9;const ray=box(sun,.029,.092,.033,brass,.363*Math.sin(a),.363*Math.cos(a),0,false);ray.rotation.z=-a;}
  const moon=buildMoonSphere(campus,.245,new THREE.Vector3(.33,.42,.85));
  world.pick(sun,"sky");world.pick(moon,"sky");
  const clouds=group(campus);
  const cloudMaterial=new THREE.MeshBasicMaterial({color:"#fff6dd",transparent:true,depthWrite:false});
  for(const [x,y,sc] of [[-1.13,2.31,.83],[1.25,2.09,1],[2.58,2.55,.62]]) {
    const cloud=group(clouds,x,y,-1.13);cloud.scale.setScalar(sc);
    for(const [dx,dy,r] of [[-.22,0,.16],[0,.07,.205],[.22,0,.14]]) ball(cloud,r,cloudMaterial,dx,dy).scale.set(1.33,.77,.64);
    world.pick(cloud,"sky");
  }
  const stars=buildStarField(campus,6.24,1.36,52);stars.position.set(0,1.93,-1.18);
  const daytimeMoon=group(campus,.50,2.48,-1.06);
  daytimeMoon.name="daytime-moon";
  // In this morning sky the Sun is to the Moon's left, so the left half is bright.
  const moonTex=paintedTexture(160,160,g=>paintPhase(g,1.5*Math.PI,80,80,72,false));
  const faint=new THREE.MeshBasicMaterial({map:moonTex,transparent:true,opacity:0,depthWrite:false});
  part(daytimeMoon,new THREE.PlaneGeometry(.61,.61),faint);
  const halo=part(daytimeMoon,new THREE.RingGeometry(.324,.334,48),new THREE.MeshBasicMaterial({color:"#fffad8",transparent:true,opacity:.48}));
  world.pick(daytimeMoon,"sky");
  const actors=[pupil(true),barnOwl()];
  const closeups=[false,true].map(dark=>{
    const setting=group(root);
    const backdrop=paintedTexture(640,320,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,dark?"#293350":"#a4cccf");sky.addColorStop(.68,dark?"#758085":"#dfe4ca");
      sky.addColorStop(1,dark?"#596953":"#90a388");g.fillStyle=sky;g.fillRect(0,0,w,h);
      for(let i=0;i<17;i++){
        g.fillStyle=dark?"#4d6059":"#91aa95";g.beginPath();
        g.ellipse(i*w/15,h*.82,44,22+(i*17)%40,0,0,tau);g.fill();
      }
    });
    part(setting,new THREE.PlaneGeometry(18,8),new THREE.MeshBasicMaterial({map:backdrop}),0,2.5,-2.4).castShadow=false;
    box(setting,15,.12,8,dark?"#6f7454":"#ad806a",0,.17,.3);
    if(dark){
      const bark=paintedTexture(320,192,(g,w,h)=>{
        g.fillStyle="#927659";g.fillRect(0,0,w,h);
        for(let i=0;i<120;i++){const x=i*w/119;g.strokeStyle=i%3?"#755f48":"#ae9473";g.lineWidth=1+i%3;
          g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+8,55,x-7,107,x+4,h);g.stroke();}
      });
      const stump=part(setting,new THREE.CylinderGeometry(.30,.37,.52,42),new THREE.MeshStandardMaterial({map:bark,roughness:.94}),0,.48,1.37);
      stump.rotation.z=.035;
      const end=peg(setting,.305,.299,.025,"#c9b08c",0,.746,1.37);end.rotation.z=.035;
    }else for(const z of [-.8,.47,1.85])box(setting,15,.008,.036,"#e8d4ad",0,.236,z);
    return setting;
  });
  const cards=actors.map(({root:actor},i)=>{
    const groupRoot=group(root,0,i?.65:.24,1.36);groupRoot.add(actor);
    actor.rotation.y=i?-.39:Math.PI-.24;
    world.pick(groupRoot,i?"owl-card":"school-card");return groupRoot;
  });
  const light=world.stage.scene.children.find((o):o is THREE.DirectionalLight=>o instanceof THREE.DirectionalLight && o.castShadow)!;
  const hemi=world.stage.scene.children.find((o):o is THREE.HemisphereLight=>o instanceof THREE.HemisphereLight)!;
  const sunColor=light.color.clone(),nightColor=new THREE.Color("#9dbbdd"),ambient=hemi.color.clone(),cool=new THREE.Color("#b5c8e0");
  const clearGlass=new THREE.Color("#5b8497"),litGlass=new THREE.Color("#f6bc5a");
  const daylight=new THREE.Color("white"),moonlight=new THREE.Color("#939eb6");
  let state:State,step=0, night=0, reveal=0, shift=0, cheer=0,prevSort=0;
  return {
    update(s,n){
      state=s;step=n;
      cards.forEach((card,i)=>{card.visible=n===1&&i===s.sorted;closeups[i].visible=card.visible;});
      campus.visible=n!==1||s.sorted>=2;
      if(n===1&&s.sorted>prevSort)cheer=1;
      prevSort=s.sorted;
      const bounds=n===1&&s.sorted<2?new THREE.Box3(new THREE.Vector3(-1.65,.16,.53),new THREE.Vector3(1.65,2.73,2.12)):new THREE.Box3(new THREE.Vector3(-3.68,.10,-1.66),new THREE.Vector3(3.68,3.29,1.70));
      world.stage.frameSubject(bounds,n===1?.19:.37);
    },
    resolve(key) {
      if (key==="sky") return step===0?(state.light==="day"?"night":"day"):step===2&&!state.revealed?"reveal":"";
      return step===1 && state.sorted<2?(key==="school-card"?"day":"night"):"";
    },
    tick(dt,time) {
      night=ease(night,(step===1?state.sorted===1:step===0&&state.light==="night")?1:0,dt,4);
      reveal=ease(reveal,step>=2 && state.revealed?1:0,dt,3.3);
      sky.uniforms.dusk.value=night; pane.color.copy(clearGlass).lerp(litGlass,night);pane.emissiveIntensity=night*.79;
      lawn.color.copy(daylight).lerp(moonlight,night);
      light.color.copy(sunColor).lerp(nightColor,night);light.intensity=1.32-(step===1?.16:.61)*night;
      hemi.color.copy(ambient).lerp(cool,night); hemi.intensity=1.30+(step===1?.32:-.26)*night;
      const sunAngle=2.17+night*1.68, moonAngle=-.64+night*1.52;
      for (const [body,angle] of [[sun,sunAngle],[moon,moonAngle]] as const) {
        body.position.set(2.97*Math.cos(angle),.83+1.84*Math.sin(angle),-.97);body.visible=body.position.y>.43;
      }
      stars.material.opacity=night*(reducedMotion.matches?.87:.81+.12*Math.sin(time*2.5));
      cloudMaterial.opacity=1-THREE.MathUtils.smoothstep(night,.08,.86);
      clouds.visible=cloudMaterial.opacity>.01;
      faint.opacity=.68*reveal;daytimeMoon.visible=reveal>.005;daytimeMoon.position.y=2.37+reveal*.11;
      halo.visible=reveal>.10; halo.scale.setScalar(reducedMotion.matches?1:1+.033*Math.sin(time*2.4));
      cheer=Math.max(0,cheer-dt);flag.rotation.y=reducedMotion.matches?0:Math.sin(time*(cheer?10:2))*(.095+cheer*.5);
      shift=ease(shift,step===1?1:0,dt,6);campus.position.z=-shift*.49;campus.scale.setScalar(.94-shift*.09);
      cards.forEach((card,i)=>{
        if(!card.visible)return;
        card.scale.setScalar(i?1.12:1.65);
        actors[i].animate(reducedMotion.matches?0:time);
      });
    }
  };
}

export const campus:MoonLesson<State>={
  create:dayAndNight,scene:campusScene,
  stamps:[["day","白天","bái tiān"],["night","夜晚","yè wǎn"],["life","看活动","kàn huó dòng"],["sky","找月亮","zhǎo yuè liang"]],
  discoveries(s) {return {day:s.seen.has("day")?"阳光照亮操场。":"",night:s.seen.has("night")?"天暗了，窗边亮起灯。":"",
    life:s.sorted===2?"白天做操，仓鸮在天暗后觅食。":"",sky:s.solved?"白天有时也能看见月亮。":""};},
  guide(s,n){return n===0?"点「看白天」和「看夜晚」，比一比校园哪里变了。":n===1?(s.sorted===0?"小朋友在操场做课间操，是白天还是夜晚？":s.sorted===1?"仓鸮在天暗后觅食，是白天还是夜晚？":"两个生活片段都找到了时间。"):
    n===2?(s.revealed?"看着蓝天里的月亮，选出你的发现。":"点一点蓝天，看看白云之间有什么。"):"你发现了白天也能看见的月亮。";},
  count(s,n){return n===0?s.seen.size+"/2":n===1?s.sorted+"/2":n===2?"找月亮":"已完成";},
  caption(s,n){return n===1?(s.sorted===0?"片段一 · 阳光下做课间操":s.sorted===1?"片段二 · 仓鸮在天暗后觅食":"两段生活观察都完成了"):"";},
  flat(s,n){if(n===0) return '<button class="flat-photo" data-choice="'+(s.light==="day"?"night":"day")+'">'+picture("campus-"+s.light,s.light==="day"?"白天的校园":"夜晚亮灯的校园")+'</button>';},
  markings(g,w,h){g.strokeStyle="#8ea17e";g.lineWidth=3;g.setLineDash([12,8]);g.strokeRect(w*.065,h*.10,w*.87,h*.78);g.setLineDash([]);},
  demo:["day","night","advance","day","night","advance","reveal","possible","advance"]
};
