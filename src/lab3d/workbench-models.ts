import * as T from "three";
import {plantFeaturesScene,plantIdScene,wheatScene} from "./spring-botany-scenes";
import {bottleScene,airToolScene} from "./spring-air-scenes";
import {magneticMaze,magnetDistance,magnetSamples} from "./spring-magnet-scenes";
import {opticsScene} from "./spring-optics";
import {temperatureScene,waterWheelScene,raceScene,sampleScene} from "./spring-water-scenes";
import {fruitPiece} from "./fruit-pieces";
import {buildBanana} from "./banana";
import { createToonMaterial, matHeight, paintedTexture, solid } from "./stage";
import { bird,butterfly,carp,frog,plum,pupil,sculpt,snail } from "./specimens";
import { sittingRabbit } from "../lessons/rabbit/meadow";
import { buildApple } from "../lessons/senses/fruit-detective-models";

import {carry,motionTracks,phase,spot,target,type Round} from "./spring-play";

export type WorkbenchView = {
  field: HTMLElement;
  step: number;
  choice: string;
  controls: ReadonlyMap<string, HTMLButtonElement>;
};
export type Part = { object: T.Object3D; key: () => string; label: T.Vector3; text?: string };
export type Rig = ReturnType<typeof makeRig>;
type Update = (view: WorkbenchView) => void;
type Tick = (dt: number, time: number, instant: boolean) => void | boolean;
type Setup = (rig: Rig) => { subject?: T.Object3D; update?: Update; tick?: Tick; settled?:()=>boolean; evidence?:()=>string; play?:(view:WorkbenchView)=>Round|null };

const cream = "#f5e9cc", ivory = "#f7f6e9", wood = "#b68153", ochre = "#dbac54";
const teal = "#3d7776", deep = "#274e56", red = "#b85d50";
const leaf = "#709554", steel = "#9aacb7", black = "#384044";
const floor = matHeight + .015;
const tau = Math.PI * 2;
const materials = new Map<string,T.Material>();
const material = (color: string) => {
  if (!materials.has(color)) materials.set(color, createToonMaterial(color));
  return materials.get(color)!;
};
const move = <U extends T.Object3D>(parent: T.Object3D, child: U, x = 0, y = 0, z = 0) => {
  parent.add(child);
  child.position.set(x,y,z);
  return child;
};
const group = (parent: T.Object3D, x = 0, y = 0, z = 0) => move(parent,new T.Group(),x,y,z);
const box = (parent: T.Object3D, w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) =>
  move(parent,solid(new T.BoxGeometry(w,h,d),material(color),false),x,y,z);
const oval = (parent: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: string) => {
  const mesh = move(parent,solid(new T.SphereGeometry(1,24,14),material(color),false),x,y,z);
  mesh.scale.set(w,h,d);
  return mesh;
};
const tube = (parent: T.Object3D, r: number, height: number, color: string, x = 0, y = 0, z = 0, bottom = r) =>
  move(parent,solid(new T.CylinderGeometry(r,bottom,height,28),material(color),false),x,y,z);
const torus = (parent: T.Object3D, radius: number, thickness: number, color: string, x = 0, y = 0, z = 0) =>
  move(parent,solid(new T.TorusGeometry(radius,thickness,10,42),material(color),false),x,y,z);
function rod(parent: T.Object3D, a: [number,number,number], b: [number,number,number], radius: number, color: string) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b);
  const direction = end.clone().sub(start), middle = start.addScaledVector(direction,.5);
  const mesh = tube(parent,radius,direction.length(),color,middle.x,middle.y,middle.z);
  mesh.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,direction.normalize());
  return mesh;
}
function legend(parent: T.Object3D, caption: string, width: number, x: number, y: number, z: number) {
  const art = paintedTexture(320,100,(g,w,h) => {
    g.fillStyle = ivory; g.fillRect(0,0,w,h);
    g.strokeStyle = "#a3b0a4"; g.lineWidth = 3; g.strokeRect(6,6,w-12,h-12);
    g.fillStyle = deep; g.font = 'bold 49px "Microsoft YaHei", sans-serif';
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(caption,w/2,h/2+2,w-20);
  });
  return move(parent,new T.Mesh(new T.PlaneGeometry(width,width*.31),new T.MeshBasicMaterial({map:art})),x,y,z);
}
function makeRig() {
  const root = new T.Group();
  root.position.y = floor;
  const parts: Part[] = [];
  const hot = (object: T.Object3D, key: string | (() => string), y: number, z = 0, text?: string, x = 0) => {
    parts.push({object,key:typeof key==="string"?()=>key:key,label:new T.Vector3(x,y,z),text});
  };
  return {root,parts,hot,motion:motionTracks()};
}
const choose = (v: WorkbenchView, key: string) => v.controls.get(key)?.getAttribute("aria-pressed")==="true";
const element = (v: WorkbenchView, selector: string) => v.field.querySelector<HTMLElement>(selector);
const value = (e: HTMLElement | undefined | null, key: string, fallback = 0) =>
  Number(e?.dataset[key] ?? fallback);

function specimenRack(rig: Rig, options: {actions?: string; fallback?: string; byArt?: Record<string,string>} = {}) {
  const {root,hot} = rig;
  const slots = Array.from({length:3},(_,i) => {
    const base = group(root), card = group(base,0,1,.02);
    box(base,2.10,.14,1.66,i%2?deep:teal,0,.07);
    box(card,1.92,1.66,.10,ivory);
    const picture = new T.Mesh(new T.PlaneGeometry(1.75,1.45),new T.MeshBasicMaterial({color:cream}));
    move(card,picture,0,.025,.057);
    card.rotation.x = -.20;
    let key = "";
    hot(card,()=>key,.96,.08);
    return {base,card,picture,key: (name: string) => {key=name;}, source:"", lifted:0, target:0};
  });
  const textures = new Map<string,Promise<T.Texture>>();
  function texture(name: string) {
    const url=window.scienceWorkbenchArt?.[name];
    if (!url) return Promise.resolve(null);
    if (!textures.has(name)) textures.set(name,new T.TextureLoader().loadAsync(url).then(map => {
      map.colorSpace=T.SRGBColorSpace;
      return map;
    }));
    return textures.get(name)!;
  }
  function update(v: WorkbenchView) {
    const originals = [...v.field.querySelectorAll<HTMLImageElement>("img:not([hidden])")].filter(img => !img.closest("[hidden]"));
    const modelArt = originals.map(img => {
      const name = img.getAttribute("src")?.split("/").at(-1) ?? "";
      const key = img.closest<HTMLButtonElement>("button[data-choice]")?.dataset.choice ?? "";
      return {name,key};
    }).filter(({name}) => window.scienceWorkbenchArt?.[name]);
    const unique = modelArt.filter(({name},i) => modelArt.findIndex(item => item.name===name)===i).slice(0,3);
    const items = unique.length ? unique : [{name:options.fallback ?? document.body.dataset.workbenchCover ?? "",key:""}];
    slots.forEach((slot,i) => {
      const item = items[i];
      slot.base.visible=!!item;
      if (!item) {slot.key("");return;}
      slot.base.position.x=(i-(items.length-1)/2)*2.24;
      slot.base.rotation.y=i===0 && items.length>1 ? .14 : i===items.length-1&&items.length>1 ? -.14 : 0;
      slot.base.scale.setScalar(items.length===1?1.43:1);
      const action = item.key || options.byArt?.[item.name] || options.actions || "";
      slot.key(action);
      slot.target=Number(item.key===v.choice || (!!v.choice && action.split("|").includes(v.choice)));
      const flower = !!element(v,".plant-detail.flower-zoom"), leaves = !!element(v,".plant-detail.leaf-zoom");
      const zoom = flower ? 1.85 : leaves ? 1.5 : 1;
      const left = (1-1/zoom)/2, bottom = (1-1/zoom)*(flower ? .8 : .2);
      const uv = slot.picture.geometry.attributes.uv;
      for (let j=0;j<4;j++) uv.setXY(j,left+(j%2)/zoom,bottom+(j<2?1:0)/zoom);
      uv.needsUpdate = true;
      if (slot.source===item.name) return;
      slot.source=item.name;
      void texture(item.name).then(map => {
        if (slot.source!==item.name) return;
        slot.picture.material.map=map;
        slot.picture.material.color.set(map?"white":cream);
        slot.picture.material.needsUpdate=true;
        if (map) {
          const ratio=(map.image as HTMLImageElement).width/(map.image as HTMLImageElement).height;
          slot.picture.scale.set(Math.min(1,ratio*1.45/1.75),Math.min(1,1.75/(1.45*ratio)),1);
        }
      }).catch(()=>{});
    });
  }
  function tick(dt: number, _time: number, instant: boolean) {
    for (const slot of slots) {
      slot.lifted=instant?slot.target:T.MathUtils.damp(slot.lifted,slot.target,9,dt);
      slot.card.position.y=1+.16*slot.lifted;
      slot.card.rotation.x=-.20-.15*slot.lifted;
    }
  }
  return {update,tick};
}

function pencil(parent:T.Object3D,x:number,y:number,z:number) {
  const p=group(parent,x,y,z);
  tube(p,.062,1.85,ochre).rotation.z=Math.PI/2;
  const point=move(p,solid(new T.ConeGeometry(.062,.24,10),material(wood),false),1.01,0);
  point.rotation.z=-Math.PI/2;
  tube(p,.068,.17,"#bd7768",-.98).rotation.z=Math.PI/2;
  p.rotation.y=-.38;
  return p;
}

function ant(rig: Rig) {
  const {root,hot,motion} = rig;
  const pad=group(root,0,0,.24);
  box(pad,4.25,.12,2.75,ivory,0,.11);
  for (let i=0;i<7;i++) box(pad,3.8,.004,.014,"#c1cdc0",0,.174,.3*i-.86);
  pencil(pad,1.1,.24,1.02);
  const a=group(root,0,.04,-.10);
  const body=group(a), legs=group(a), feelers=group(a);
  const chitin=new T.MeshStandardMaterial({color:"#47322b",roughness:.43});
  sculpt(body,[[-1.28,.49,.025,.05],[-1.15,.53,.22,.25],[-.93,.54,.30,.36],[-.75,.52,.29,.34],[-.58,.50,.07,.09]],chitin);
  sculpt(body,[[-.63,.50,.07,.07],[-.44,.52,.21,.22],[-.22,.48,.19,.21],[-.07,.47,.145,.17],[.12,.48,.16,.16],[.25,.49,.065,.07],[.33,.53,.12,.10],[.41,.52,.061,.072]],chitin);
  sculpt(body,[[.37,.52,.056,.062],[.54,.55,.25,.30],[.78,.55,.35,.42],[1.05,.50,.31,.36],[1.30,.46,.18,.23],[1.45,.44,.025,.03]],chitin);
  const feelerBases:T.Group[]=[];
  for (const side of [-1,1]) {
    for (let i=0;i<3;i++) {
      const x=-.45+.25*i, knee=x+(i-1)*.53;
      rod(legs,[x,.48,side*.10],[knee,.34,side*.81],.050,"#654331");
      const ankle=knee+(i-1)*.25;
      rod(legs,[knee,.34,side*.81],[ankle,.035,side*1.13],.034,"#654331");
      rod(legs,[ankle,.035,side*1.13],[ankle+(i-1)*.11,.006,side*1.26],.020,"#75503c");
    }
    const base=group(feelers,-1.13,.60,side*.18);feelerBases.push(base);
    rod(base,[0,0,0],[-.45,.13,side*.24],.038,"#593c31");
    rod(base,[-.45,.13,side*.24],[-.78,-.05,side*.50],.025,"#593c31");
    oval(body,-1.03,.60,side*.30,.072,.081,.056,black);
    rod(body,[-1.17,.46,side*.19],[-1.34,.43,side*.13],.041,"#674632");
    rod(body,[-1.34,.43,side*.13],[-1.39,.47,side*.07],.023,"#52372a");
  }
  const joints=Array.from({length:3},(_,i)=>{
    const pair=group(a,-.45+.25*i,.49);
    for(const side of [-1,1]){
      oval(pair,0,.025,side*.14,.065,.052,.065,ochre);
      rod(pair,[0,.04,side*.12],[(i-1)*.53,-.13,side*.81],.021,ochre);
    }
    pair.visible=false;return pair;
  });
  hot(body,"body",.91,0,undefined,.42);
  hot(legs,"legs",.25,1.03,undefined,.16);
  hot(feelers,"feelers",.72,.23,undefined,-1.52);
  return {update(v:WorkbenchView) {
    a.visible=v.step===1||v.step>2;
    pad.visible=!a.visible;
    const legs=v.choice==="legs"||v.choice==="body";joints.forEach(g=>g.visible=false);
    motion.run(feelers,v.choice==="feelers"?.65:0,f=>feelerBases.forEach((base,i)=>{
      const probe=v.choice==="feelers"?.26*Math.sin(Math.PI*f)+.10*f:0;
      base.rotation.y=(i?1:-1)*probe;base.rotation.z=-.18*probe;
    }));
    if(legs)motion.run(joints,.72,f=>{joints.forEach((g,i)=>g.visible=f>=i*.30);});
  }};
}

function rabbit({root,hot}:Rig) {
  const bunny=group(root,0,0,-.1), ears=group(bunny,-.68,1.38,-.09), legs=group(bunny,.48,.22,.20), tail=group(bunny,1.13,.66,-.03);
  oval(bunny,.28,.62,0,.84,.62,.55,ivory);
  const head=oval(bunny,-.53,1.05,.05,.46,.43,.40,ivory);
  oval(bunny,-.80,.96,.28,.21,.18,.23,"#fcf0d9");
  oval(bunny,-.66,1.13,.41,.062,.063,.035,"#323b43");
  oval(bunny,-.68,1.15,.441,.016,.017,.008,"#fffef1");
  oval(bunny,-.97,1.02,.26,.071,.05,.052,"#bf8c86");
  for(const side of [-1,1]) {
    const ear=group(ears,side*.22,0,side*.12);
    oval(ear,0,.36,0,.16,.52,.123,ivory).rotation.z=side*.16;
    const inner=oval(ear,0,.39,.10,.088,.39,.035,"#d4a49b"); inner.rotation.z=side*.16;
    oval(legs,.04,.28,side*.25,.48,.43,.25,"#edeada");
    oval(legs,-.16,-.035,side*.26,.46,.17,.21,ivory);
  }
  oval(tail,0,0,0,.28,.28,.26,"#fdfbef");
  for(const side of [-1,1]) {
    const z=side*.26;
    oval(bunny,-.32,.40,z,.20,.35,.16,"#edeada").rotation.z=-.18;
    oval(bunny,-.49,.15,z,.22,.12,.17,ivory);
    for(const rise of [-.065,.035]) {
      rod(bunny,[-.85,.94,z+.075*side],[-1.15,.94+rise,z+.20*side],.009,"#a79989");
    }
  }
  const base=oval(root,.10,.012,0,1.59,.043,.87,"#a4bd9e");
  base.receiveShadow=true;
  hot(ears,"ears",.50,.17,undefined,-.20); hot(head,"ears",.7,.1);
  hot(legs,"legs",.25,.43); hot(tail,"tail",.09,.23);
  let vital=false, jump=0;
  return {
    subject:bunny,
    update(v:WorkbenchView){vital=v.step===1&&v.choice==="legs"&&choose(v,"legs");if(vital) jump=.66;},
    tick(dt:number,_t:number,instant:boolean){jump=Math.max(0,jump-dt); bunny.position.y=instant?0:Math.sin(Math.PI*jump/.66)*.26;}
  };
}

function fruit(rig:Rig) {
  const {root,hot}=rig;
  const fruits=group(root), plate=group(root);
  const dish=tube(plate,1.72,.16,ivory,0,.09);
  const rim=torus(plate,1.61,.055,"#94adb2",0,.185); rim.rotation.x=Math.PI/2;
  hot(dish,()=>plate.userData.arranging?"":"plate",.37,1.2,"水果拼盘");
  const apple=group(fruits,-2.43,.13), banana=group(fruits,0,.15), orange=group(fruits,2.43,.13);
  apple.add(buildApple("real").root);
  banana.add(buildBanana());
  const peel=paintedTexture(384,192,(g,w,h)=>{
    let seed=531;const rnd=()=>((seed=seed*16807%2147483647)-1)/2147483646;
    g.fillStyle="#df9a40";g.fillRect(0,0,w,h);
    for(let i=0;i<5200;i++){
      const x=rnd()*w,y=rnd()*h,r=.3+rnd()*.85;
      g.fillStyle="#edb661";g.fillRect(x+.5,y+.6,r*1.6,r);
      g.fillStyle=i%4?"#ce8c40":"#bc7e35";g.fillRect(x,y,r,r);
    }
  });
  const citrusGeo=new T.SphereGeometry(1,64,48),vertices=citrusGeo.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const r=Math.hypot(x,z),angle=Math.atan2(z,x),lobe=1+.014*Math.cos(8*angle)*Math.abs(y)**3;
    vertices.setXYZ(i,x*.606*lobe,.55+y*.55-Math.sign(y)*.066*Math.exp(-r*r*22),z*.586*lobe);
  }
  citrusGeo.computeVertexNormals();
  move(orange,solid(citrusGeo,new T.MeshStandardMaterial({map:peel,bumpMap:peel,bumpScale:.008,roughness:.76}),false));
  for(let i=0;i<5;i++){
    const a=tau*i/5;oval(orange,.053*Math.cos(a),1.042,.053*Math.sin(a),.066,.017,.026,"#87804d").rotation.y=-a;
  }
  rod(orange,[0,1.036,0],[.028,1.086,.008],.024,"#726743");
  hot(apple,"apple|piece-apple",1.34,0,"苹果");
  hot(banana,"banana|piece-banana",1.21,0,"香蕉");
  hot(orange,"orange|piece-orange",1.34,0,"橙子");
  const samples=group(root,0,.10,-1.95);
  box(samples,3.03,.085,.75,"#cfb991",0,.04);
  const kinds=["apple","banana","orange"] as const;
  const supply=kinds.map((kind,i)=>{
    const sample=group(samples,(i-1)*.94,.084,0);sample.add(fruitPiece(kind));
    hot(sample,"piece-"+kind,.16);return sample;
  });
  const slices=Array.from({length:6},(_,i)=>{
    const a=i*tau/6,slot=group(plate,Math.cos(a)*.94,.184,Math.sin(a)*.94);
    const ring=torus(slot,.295,.015,"#a1b2a5",0,.012);ring.rotation.x=-Math.PI/2;
    hot(ring,"slot-"+i,.03);const set=kinds.map(kind=>{const piece=fruitPiece(kind);plate.add(piece);piece.rotation.y=-a;piece.visible=false;return piece;});
    return {slot,ring,set,kind:""};
  });
  return {play(v:WorkbenchView):Round|null{
    const platter=element(v,".fruit-plate");if(!platter)return null;
    return {hint:"点水果片放入空格，也可以拖到你选的位置。",grips:supply.flatMap((sample,j)=>{
      const key="piece-"+kinds[j];if(!v.controls.has(key))return [];
      const ends=slices.flatMap(({slot,kind},i)=>kind?[]:[{...target(key,spot(slot,(i+1)+"格","gé")),prepare:()=>{platter.dataset.destination=String(i);}}]);
      return [{...carry(spot(sample,["苹果片","香蕉片","橙子瓣"][j],["píng guǒ piàn","xiāng jiāo piàn","chéng zi bàn"][j]),ends),tapKey:key}];
    })};
  },update(v:WorkbenchView){
    const inPlate=element(v,".fruit-plate");
    samples.visible=!!inPlate;plate.userData.arranging=!!inPlate;
    const cells=inPlate?.querySelectorAll<HTMLElement>("[data-slot]");
    slices.forEach((slice,i)=>{
      const next=cells?.[i]?.dataset.fruit??(v.step===4&&!inPlate&&element(v,'img[src$="/platter.webp"]')?kinds[i%3]:"");
      slice.ring.visible=!!inPlate&&!next;slice.ring.material=material(cells?.[i]?.getAttribute("aria-pressed")==="true"?ochre:"#a1b2a5");
      slice.set.forEach((piece,j)=>{
        const kind=kinds[j],placed=next===kind;
        if(inPlate&&(v.choice.startsWith("piece-")||v.choice==="undoPiece")&&slice.kind!==next&&(placed||slice.kind===kind)){
          const source=samples.position.clone().add(supply[j].position),end=placed?slice.slot.position:source;
          const start=piece.visible?piece.position.clone():source;
          piece.visible=true;
          rig.motion.run(piece,.58,f=>{
            piece.position.lerpVectors(start,end,phase(f));piece.position.y+=.44*Math.sin(f*Math.PI);
            piece.visible=f<1||placed;
          });
        }else if(!inPlate||!v.choice||slice.kind!==next){piece.visible=placed;if(placed)piece.position.copy(slice.slot.position);}
      });
      slice.kind=next;
    });
    plate.visible=!!inPlate||v.step===4; fruits.visible=v.step!==4;
    fruits.scale.setScalar(inPlate ? .70 : 1); fruits.position.set(0,0,inPlate ? -.95 : 0);
    for(const [item,key] of [[apple,"apple"],[banana,"banana"],[orange,"orange"]] as const) {
      item.position.y=.13+(choose(v,key)||v.choice===key ? .14 : 0);
      const hasFruit=element(v,`img[src$="/${key}.webp"]`);
      item.visible=v.step!==1&&v.step!==3||!!hasFruit;
    }
  }};
}

function mapModel(rig:Rig, kind:string) {
  const {root,hot,motion}=rig, columns=3;
  const tileWidth=1.13, tileDepth=.91, tileRow=group(root,0,0,.06), compass=group(root,-.42,.03,0);
  const positions=Array.from({length:columns*3},(_,i)=>[(i%columns-(columns-1)/2)*tileWidth,(Math.floor(i/columns)-1)*tileDepth] as const);
  let position=-1;
  const stepTo = (i:number) => position===i+columns?"up":position===i-columns?"down":
    Math.floor(position/columns)===Math.floor(i/columns)?position===i+1?"left":position===i-1?"right":"":"";
  const tiles=positions.map(([x,z],i)=>{
    const item=group(tileRow,x,.08,z), surface=box(item,1.105,.13,.886,i%2?"#c2d6c0":"#d0debe");
    const grass=oval(item,0,.07,0,.41,.045,.31,leaf), rock=oval(item,0,.23,0,.29,.18,.22,steel);
    const goalMarker=group(item),goalRing=torus(goalMarker,.414,.030,"#527533",0,.255);goalRing.rotation.x=-Math.PI/2;
    rod(goalMarker,[.43,.14,-.21],[.43,.85,-.21],.022,teal);legend(goalMarker,"终点",.40,.57,.80,-.21);
    const destinations:Record<string, number> = kind==="campus-compass"?{"小花园":0,"教学楼":1,"旗杆":4,"球场":5,"校门":7}:{"黑板":1,"窗户":3,"书架":5,"教室门":7};
    const objects=Object.fromEntries(Object.entries(destinations).filter(([,cell])=>cell===i).map(([name])=>[name,group(item)]));
    for(const [name,landmark] of Object.entries(objects)) {
      if (name==="旗杆") {tube(landmark,.035,1.20,steel,0,.6);box(landmark,.42,.26,.05,red,.20,1.04);}
      else if(name==="小花园"){
        box(landmark,.92,.12,.57,"#ae805e",0,.13);box(landmark,.85,.019,.49,"#76614a",0,.20);
        for(let n=0;n<7;n++){const x=(n%4-1.35)*.20,z=n<4?-.13:.10,h=.30+n%3*.055;
          rod(landmark,[x,.19,z],[x,h,z],.013,leaf);
          for(let j=0;j<5;j++)oval(landmark,x+.046*Math.cos(j*tau/5),h,z+.046*Math.sin(j*tau/5),.046,.028,.043,n%2?ivory:ochre);
        }
      }
      else if (name==="球场") {box(landmark,.91,.025,.62,"#b5c091",0,.08); const circle=torus(landmark,.20,.012,ivory,0,.10);circle.rotation.x=Math.PI/2;}
      else if(name==="书架"){
        for(const x of [-.37,.37])box(landmark,.045,.64,.29,wood,x,.39);
        for(const y of [.12,.37,.66])box(landmark,.78,.045,.29,wood,0,y);
        for(let n=0;n<10;n++)box(landmark,.07,.16+n%3*.02,.18,[teal,red,ochre,leaf][n%4],-.29+n%5*.128,.24+Math.floor(n/5)*.26,.03).rotation.z=n%4===1?.10:0;
      }else if(name==="窗户"||name==="黑板"||name==="教室门"){
        const w=name==="教室门"?.51:.84,h=name==="教室门"?.79:.54;
        box(landmark,w+.07,h+.066,.105,wood,0,.10+h/2);
        box(landmark,w,h,.028,name==="窗户"?"#a7c9d0":name==="黑板"?"#38574e":"#cda679",0,.10+h/2,.065);
        if(name==="窗户"){box(landmark,.035,h,.035,ivory,0,.10+h/2,.092);box(landmark,w,.035,.035,ivory,0,.10+h/2,.092);}
        if(name==="黑板"){box(landmark,w+.12,.035,.15,wood,0,.10,.105);box(landmark,.13,.023,.023,ivory,.18,.14,.12);}
        if(name==="教室门"){box(landmark,.28,.18,.022,"#9bbcc2",0,.65,.09);oval(landmark,.17,.43,.11,.032,.032,.031,ochre);}
      }else if(name==="校门"){
        for(const x of [-.4,.4]){box(landmark,.14,.62,.18,"#a57e63",x,.36);box(landmark,.18,.05,.22,cream,x,.68);}
        for(let i=0;i<7;i++)box(landmark,.019,.34,.032,deep,(i-3)*.09,.28);
        for(const y of [.19,.38])box(landmark,.71,.025,.04,deep,0,y);
      }else {
        box(landmark,.65,.48,.36,name==="黑板"?deep:name==="窗户"?"#82b2c1":wood,0,.31);
        if(name==="教学楼"){box(landmark,.70,.08,.41,red,0,.61); for(const a of [-.20,0,.20])box(landmark,.11,.13,.02,"#e6c776",a,.42,.185);}
      }
    }
    let key="";
    hot(item,()=>key,.56,.10);
    return {item,surface,grass,goalMarker,rock,objects,setKey: (val:string)=>{key=val;}};
  });
  const insect=group(tileRow);
  if(kind==="body-directions"){
    oval(insect,0,.09,0,.105,.088,.16,"#9f4e36");
    oval(insect,0,.091,-.137,.075,.055,.069,black);
    box(insect,.009,.012,.23,black,0,.174,0);
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const z=(j-1)*.074;
      oval(insect,s*.061,.156,z,.021,.011,.024,black);
      rod(insect,[s*.051,.079,z],[s*.15,.021,z+.024*(j-1)],.012,black);
    }
  }
  const student=pupil().root;
  const walker=group(tileRow);
  const animal=frog();animal.rotation.y=-Math.PI/2;animal.scale.setScalar(.53);walker.add(animal);
  tileRow.add(student);
  hot(student,"turn",.96);
  tube(compass,1.40,.15,deep,0,.10);
  tube(compass,1.33,.025,ivory,0,.193);
  for(const [label,x,z] of [["北",0,-1.02],["东",1.02,0],["南",0,1.02],["西",-1.02,0]] as const){
    const item=group(compass,x,.21,z);
    const marker=legend(item,label,.65,0,.018,0); marker.rotation.x=-Math.PI/2;
    tube(item,.32,.052,cream);
    hot(item,label,.40,0);
  }
  const north=legend(tileRow,"↑ 北",.64,-1.70,.66,-1.47);north.rotation.x=-.63;
  const startMark=legend(tileRow,"起点",.45,0,.21,0);startMark.rotation.x=-.85;
  const footprint=group(tileRow),facing=group(student),previousArrow=group(tileRow);
  for(const side of [-1,1])oval(footprint,side*.095,0,side*.05,.065,.018,.13,"#996f39");
  const arrow=(g:T.Object3D,color:string)=>{
    rod(g,[0,0,0],[0,0,-.33],.026,color);
    move(g,solid(new T.ConeGeometry(.085,.17,3),material(color),false),0,0,-.37).rotation.x=-Math.PI/2;
  };
  arrow(facing,red);arrow(previousArrow,ochre);facing.position.set(0,.09,-.12);
  const leftLabel=legend(student,"左",.30,-.29,.70,0),rightLabel=legend(student,"右",.30,.29,.70,0);
  for(const tag of [leftLabel,rightLabel]){(tag.material as T.MeshBasicMaterial).side=T.DoubleSide;}
  let lastStep=-1,goal=-1,facingName="北";
  const needle=move(compass,solid(new T.ConeGeometry(.22,1.18,3),material(red),false),.35,.26,0);needle.rotation.z=-Math.PI/2;
  return {play(v:WorkbenchView):Round|null{
    if(v.step===1&&v.controls.has("turn"))return {hint:"点小禾，或拖动她的肩膀转半圈。",grips:[
      {...spot(student,"肩膀","jiān bǎng",0,.77),kind:"swipe",key:"turn",preview:f=>{student.rotation.y=choose(v,"turn")?Math.PI:f*Math.PI;}}]};
    if(v.step!==2||position<0||position===goal)return null;
    const directions:Record<string,[string,string]>={up:["上","shàng"],down:["下","xià"],left:["左","zuǒ"],right:["右","yòu"]};
    return {hint:"拖到相邻的一格，或直接点方向走一步。",grips:[{...carry(spot(kind==="body-directions"?walker:student,"走一步","zǒu yí bù",0,.62),
      tiles.flatMap((tile,i)=>{const key=stepTo(i);return key?[target(key,spot(tile.item,...directions[key],0,.12))]:[];})),onBoard:true,moveObject:false}]};
  },update(v:WorkbenchView){
    const miniGrid=element(v,".place-grid, .maze-board"), cells=[...(miniGrid?.children??[])];
    const isCompass=kind==="campus-compass"&&v.step===0;
    compass.visible=isCompass; tileRow.visible=!isCompass;
    const classroom=!!element(v,".classmate"), isFrog=kind==="body-directions"&&!!miniGrid?.hasAttribute("data-route");
    const previous=position;goal=value(miniGrid,"goal",-1);
    position=cells.findIndex(cell=>!!cell.querySelector(".map-you")||cell.classList.contains("maze-frog")||!!cell.querySelector('img[src$="frog.webp"]'));
    if(position<0&&classroom) position=4;
    const visited=new Set((miniGrid?.dataset.route||"").split(",").filter(Boolean).map(Number));
    tiles.forEach((tile,i)=>{
      const cell=cells[i] as HTMLElement|undefined;
      const flatLabel=cell?.cloneNode(true) as HTMLElement|undefined;
      flatLabel?.querySelectorAll("rt").forEach(rt=>rt.remove());
      const label=flatLabel?.textContent??"";
      for(const [name,model] of Object.entries(tile.objects)) model.visible=label.includes(name)||!miniGrid;
      tile.rock.visible=!!cell?.classList.contains("maze-rock");
      const destination = i===value(miniGrid,"goal",-1);
      const prey=!!cell?.querySelector(".map-target");
      tile.grass.visible=tile.goalMarker.visible=destination;
      if(prey)insect.position.set(positions[i][0],.18,positions[i][1]);
      tile.setKey(cell?.dataset.choice??(position>=0&&position!==value(miniGrid,"goal",-1)?stepTo(i):""));
      tile.surface.material=material(i===position?"#92af88":visited.has(i)?"#dbbc78":i%2?"#c2d6c0":"#d0debe");
    });
    insect.visible=kind==="body-directions"&&!!element(v,".map-target");
    walker.visible=isFrog&&position>=0; student.visible=!isFrog&&position>=0;
    north.visible=kind==="campus-compass";leftLabel.visible=rightLabel.visible=classroom;
    footprint.visible=previousArrow.visible=false;startMark.visible=goal>=0;
    if(startMark.visible){const [x,z]=positions[kind==="body-directions"?6:7];startMark.position.set(x-.30,.25,z+.37);}
    if(position>=0){
      const actor=isFrog?walker:student,[x,z]=positions[position],from=actor.position.clone(),oldAngle=actor.rotation.y;
      let heading=classroom&&element(v,".classmate")?.dataset.turned==="true"?Math.PI:0;
      const route=(miniGrid?.dataset.route??"").split(",").map(Number);
      if(route.length>1){
        const [px,pz]=positions[route[route.length-2]];
        footprint.visible=true;footprint.position.set(px,.165,pz);
        if(!isFrog)heading=Math.atan2(px-x,pz-z);
      }else if(kind==="campus-compass")heading=-Math.PI/2;
      const diff=Math.atan2(Math.sin(heading-oldAngle),Math.cos(heading-oldAngle));
      const walk=lastStep===v.step&&previous!==position&&v.choice!=="rewind";
      const rotate=walk||classroom&&v.choice==="turn";
      if(rotate||classroom&&heading!==0){previousArrow.visible=true;previousArrow.position.copy(from);previousArrow.rotation.y=classroom?0:oldAngle;}
      motion.run(actor,rotate?(walk?.68:.62):0,f=>{
        actor.rotation.y=oldAngle+diff*phase(f,0,walk?.42:1);
        leftLabel.rotation.y=rightLabel.rotation.y=-actor.rotation.y;
        actor.position.lerpVectors(from,new T.Vector3(x,.18,z),phase(f,.36,1));
        if(walk)actor.position.y+=.055*Math.sin(Math.PI*phase(f,.36,1));
      });
      facingName=["北","西","南","东"][(Math.round(heading/(Math.PI/2))+4)%4];
    }
    lastStep=v.step;
  },evidence:()=>goal<0?"方向观察台":"目标草地第 "+(goal+1)+" 格，当前第 "+(position+1)+" 格，面向"+facingName};
}

function sun({root,hot,motion}:Rig) {
  const stand=group(root),pin=group(stand,0,0,.5),sky=group(root);
  box(stand,4.58,.12,2.43,ivory,0,.06,.47);
  tube(pin,.049,1.01,wood,0,.60).castShadow=false;
  const ground=.14,tip=1.105,keys=["morning","noon","afternoon"];
  const position=(t:number)=>new T.Vector3((t-.5)*4.45,2.12+1.12*Math.sin(Math.PI*t),-.48);
  const lamp=group(sky),sun=oval(lamp,0,0,0,.27,.27,.27,ochre);
  sun.material=new T.MeshBasicMaterial({color:"#f4c773"});sun.castShadow=false;
  function shadow(light:T.Vector3,pivot:T.Group,strip:T.Mesh){
    const ratio=(tip-ground)/(light.y-tip),x=-light.x*ratio,z=(pin.position.z-light.z)*ratio;
    pivot.rotation.y=Math.atan2(x,z);strip.scale.z=Math.hypot(x,z);strip.position.z=strip.scale.z/2;
    return x;
  }
  const pivot=group(pin,0,ground),strip=box(pivot,.084,.012,1,"#607574");
  const marks=keys.map((key,i)=>{
    const g=group(sky);g.position.copy(position(i/2));
    const ring=torus(g,.34,.025,ochre);ring.castShadow=false;hot(g,key,.37);
    const base=group(pin,0,ground+i*.003),bar=box(base,.047,.008,1,"#82918c");shadow(g.position,base,bar);
    return {g,base};
  });
  let current=0,endX=0;
  hot(lamp,()=>keys[(Math.round(current*2)+1)%3],.37,0,"太阳");
  return {play(v:WorkbenchView):Round|null{
    const dial=v.field.querySelector<HTMLInputElement>("[data-sun-time]");if(!dial)return null;
    return {hint:"拖动太阳看影子，点一下切换时段。",grips:[{...spot(lamp,"太阳","tài yáng"),kind:"slide",key:keys[(Math.round(Number(dial.value)/50)+1)%3],
      slider:{ends:[spot(marks[0].g,"",""),spot(marks[2].g,"","")],value:()=>Number(dial.value)/100,
        commit:f=>{dial.value=String(Math.round(f*100));dial.dispatchEvent(new Event("change",{bubbles:true}));}},
      preview:f=>{dial.value=String(Math.round(f*100));dial.dispatchEvent(new Event("input",{bubbles:true}));}}]};
  },update(v:WorkbenchView){
    const dial=v.field.querySelector<HTMLInputElement>("[data-sun-time]");
    const compare=v.step===1||v.step===3,start=current;
    const end=dial?Number(dial.value)/100:v.step===2?1:Math.max(0,keys.indexOf(v.choice))/2;
    lamp.visible=pivot.visible=!compare;
    marks.forEach(({g,base})=>g.visible=base.visible=compare);
    motion.run(lamp,v.choice&&dial ? .72 : 0,f=>{
      current=T.MathUtils.lerp(start,end,phase(f));lamp.position.copy(position(current));endX=shadow(lamp.position,pivot,strip);
    });
  },evidence:()=>"太阳时刻 "+Math.round(100*current)+"%，影端横坐标 "+endX.toFixed(2)};
}

function animalVisitors(rig:Rig, tracks:boolean) {
  type Actor={root:T.Group;animate:(t:number)=>void;observe?:(f:number)=>void};
  const actors:Record<string,Actor>=tracks?{snail:snail(),fish:carp(),butterfly:butterfly()}:{rabbit:sittingRabbit(),sparrow:bird(),butterfly:butterfly()};
  const entries=Object.entries(actors),marker=torus(rig.root,.26,.019,ochre);
  const trace=group(rig.root),dots=Array.from({length:14},(_,i)=>oval(trace,0,.045,0,.052,.013,i===13?.08:.045,"#8b9c79"));
  const bounds=new T.Box3(),point=new T.Vector3(),macro=group(rig.root),origin=legend(trace,"起点",.38,0,.15,.10);
  const arrow=new T.ArrowHelper(new T.Vector3(-1,0,0),new T.Vector3(),.34,0x856b32,.12,.11);trace.add(arrow);
  let focus="",fraction=0;
  for(const [key,actor] of entries){
    rig.root.add(actor.root);
    actor.root.traverse(part=>{
      if(!part.name)return;
      if(!tracks){const locations:Record<string,[number,number,number]>={ears:[-.58,2.54,.15],tail:[.18,.06,.04],beak:[-.45,-.01,.05],feather:[0,.18,.52],pattern:[-.23,.72,.34],antennae:[-.54,.21,.18]};
        const at=locations[part.name];if(at)rig.hot(part,part.name,at[1],at[2],undefined,at[0]);
      }else if(["foot","fins","pattern"].includes(part.name)){
        rig.hot(part,key,.28,.15,{snail:"腹足",fish:"尾鳍",butterfly:"翅膀"}[key]);
      }
    });
    rig.hot(actor.root,key,1.45);
  }
  return {update(v:WorkbenchView){
    const pictured=[...v.field.querySelectorAll("img")].map(img=>img.src.split("/").pop()?.split(".")[0]).map(id=>id==="carp"?"fish":id);
    const scrub=v.field.querySelector<HTMLInputElement>("[data-motion]");
    if(scrub)focus=scrub.dataset.animal??focus;
    else if(pictured.length===1)focus=pictured[0]??"";
    else if(actors[v.choice])focus=v.choice;
    else if(!v.choice||v.step===1&&tracks)focus="";
    if(tracks&&v.step===2)focus=({askSnail:"snail",askFish:"fish",askWing:"butterfly"} as Record<string,string>)[v.choice]??"";
    const compare=!focus||(!tracks&&v.step===2)||tracks&&v.step===1;
    entries.forEach(([key,actor],i)=>{
      actor.root.visible=compare||key===focus;actor.root.position.set(compare?(i-1)*2.95:0,0,0);
      actor.root.scale.setScalar(key==="rabbit"?.74:1);
      if(compare)actor.animate(0);
    });
    marker.visible=trace.visible=macro.visible=false;macro.clear();
    rig.motion.run(actors,0,()=>{});
    const actor=actors[focus];if(!actor||compare)return;
    if(tracks){
      const automatic=v.choice===focus||v.choice.startsWith("ask");
      trace.visible=true;
      const paint=(f:number)=>{
        fraction=f;actor.observe?.(f);
        if(scrub)scrub.value=String(Math.round(100*f));
        origin.position.set(focus==="snail"?1.6:focus==="fish"?.74:.53,.16,.22);
        arrow.visible=f>.12;arrow.position.set(origin.position.x-(focus==="snail"?1.40:focus==="fish"?1.48:.53)*f,.075,focus==="fish"?.38*Math.sin(Math.PI*f):.04);
        dots.forEach((dot,i)=>{
          const t=i/(dots.length-1);dot.visible=t<=f;
          if(focus==="fish")dot.position.set(.74-1.48*t,.08,.38*Math.sin(Math.PI*t));
          else if(focus==="snail")dot.position.set(1.60-1.40*t,.025,0);
          else dot.position.set(.53*(1-t),.27+.57*(1-t),.19);
        });
      };
      const end=scrub?Number(scrub.value)/100:1;
      rig.motion.run(actors,automatic?1.38:0,t=>paint(automatic?t:end));
    }else{
      const chosen=actor.root.getObjectByName(v.choice);
      if(!chosen||!choose(v,v.choice))return;
      actor.root.position.x=-.82;macro.visible=true;const enlarged=chosen.clone(true);macro.add(enlarged);enlarged.matrixAutoUpdate=false;
      const placeMarker=()=>{
        chosen.updateWorldMatrix(true,true);bounds.setFromObject(chosen);bounds.getCenter(point);rig.root.worldToLocal(point);
        const size=bounds.getSize(new T.Vector3()),zoom=Math.min(3.6,1.35/Math.max(size.x,size.y,size.z,.01));
        enlarged.matrix.copy(rig.root.matrixWorld).invert().multiply(chosen.matrixWorld);enlarged.matrixWorldNeedsUpdate=true;
        macro.scale.setScalar(zoom);macro.position.set(1.24,1.02,.16).addScaledVector(point,-zoom);
        marker.visible=true;marker.position.copy(point);marker.position.z+=.22;
        marker.scale.setScalar(v.choice==="pattern"||v.choice==="feather"?1.85:.95);
      };
      if(v.choice==="ears"||v.choice==="beak")rig.motion.run(actors,.65,f=>{actor.observe?.(phase(f));placeMarker();});
      else placeMarker();
    }
  },evidence:()=>tracks&&focus?({snail:"腹足缓行",fish:"摆尾转弯",butterfly:"停栖合翅"}[focus]??focus)+" "+Math.round(100*fraction)+"%":"动物观察台"};
}

function diary(rig:Rig) {
  const rackRig=makeRig();
  const flowers=[plum(0),plum(1)],dates=["3 月 2 日","3 月 5 日","3 月 8 日"];
  let opening=0,selected=0;
  flowers.forEach(flower=>{rackRig.root.add(flower.root);rackRig.hot(flower.root,()=>["bud","opening","bloom"][(selected+1)%3],1.32);});
  const stamps=dates.map(d=>legend(rackRig.root,d,.89,0,.13,.37));
  rig.root.add(rackRig.root);rackRig.root.position.y=0;
  rig.parts.push(...rackRig.parts);
  const tree=group(rig.root,0,0,-.12);
  tube(tree,1.23,.13,deep,0,.07);
  tube(tree,.115,1.67,wood,0,.85);
  const activities=["treeSense","treeAnimal","treePlace","treeMoon"];
  const foliage=activities.map((key,i)=>{
    const x=(i%2===0?-1:1)*(.70+Math.floor(i/2)*.35), y=1.95-Math.floor(i/2)*.65;
    rod(tree,[0,y-.55,0],[x,y,0],.056,wood);
    const branch=group(tree,x,y,0);
    const crown=oval(branch,0,0,0,.48,.23,.115,leaf);
    crown.rotation.z=x*.28;
    const badge=legend(branch,["水果","动物","方向","月亮"][i],.76,0,0,.14);
    rig.hot(branch,key,.34,.09);
    return {crown,badge};
  });
  return {
    update(v:WorkbenchView) {
      tree.visible=v.step>=3; rackRig.root.visible=!tree.visible;
      if(!tree.visible) {
        const art=element(v,"img")?.getAttribute("src")??"";
        const current=art.includes("blossom")?2:art.includes("opening")?1:0;
        selected=current;const pair=v.step===1;
        flowers[0].root.position.x=pair?-1.40:0;flowers[1].root.visible=pair;flowers[1].root.position.x=1.40;
        const start=opening,end=pair?0:[0,.45,1][current];
        rig.motion.run(flowers[0],v.choice&&!pair ? .73 : 0,f=>{opening=T.MathUtils.lerp(start,end,phase(f));flowers[0].open(opening);});
        stamps.forEach((tag,i)=>{tag.visible=pair?i!==1:i===current;tag.position.x=pair?(i-1)*1.4:0;});
      }
      else foliage.forEach(({crown,badge},i)=>{
        crown.material=material(choose(v,activities[i])?ochre:leaf);
        badge.position.z=choose(v,activities[i])?.23:.14;
      });
    },

  };
}

export function buildModel(activity:string) {
  const rig=makeRig();
  const setup: ReturnType<Setup> = (setups[activity]??specimenRack)(rig);
  let step=-1;
  return {root:rig.root,subject:setup.subject??rig.root,parts:rig.parts,play:setup.play,evidence:setup.evidence,
    settled:()=>rig.motion.settled()&&(setup.settled?.()??true),
    update(view:WorkbenchView){
      if(step!==view.step||view.choice==="reset"||view.choice==="rewind")rig.motion.clear();
      step=view.step;setup.update?.(view);
    },
    tick(dt:number,time:number,instant:boolean){
      const completed=rig.motion.tick(dt,instant);
      return setup.tick?.(dt,time,instant)||completed;
    }};

}

const setups: Record<string, Setup> = {
  "draw-ant":ant,
  "fruit-share":fruit,
  "rabbit-watch":rabbit,
  "animal-tracks":rig=>animalVisitors(rig,true),
  "animal-album":rig=>animalVisitors(rig,false),
  "body-directions":rig=>mapModel(rig,"body-directions"),
  "campus-compass":rig=>mapModel(rig,"campus-compass"),
  "sun-path":sun,
  "field-diary":diary,
  "water-temperature":temperatureScene,
  "water-wheel":waterWheelScene,
  "water-race":raceScene,
  "water-features":sampleScene,
  "air-in-bottle":bottleScene,
  "air-hunt":rig=>airToolScene(rig,true),
  "air-features":rig=>airToolScene(rig,false),
  "magnet-test":magnetSamples,
  "magnet-gap":magnetDistance,
  "magnet-play":magneticMaze,
  "sky-tools":opticsScene,
  "wheat-watch":wheatScene,
  "plant-features":plantFeaturesScene,
  "plant-id":plantIdScene,
};
