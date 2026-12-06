import * as T from "three";
import {spot,target,carry,phase,type Round} from "./spring-play";
import type {Rig,WorkbenchView} from "./workbench-models";
import {paperAnimal,paperclip} from "./spring-instruments";
import {block,finish,mesh,node,orb,wire} from "./spring-materials";
import {paintedTexture} from "./stage";

export function stamp(p:T.Object3D,text:string,w:number,h:number,x:number,y:number,z:number,flat=false){
  const map=paintedTexture(160,72,(g,width,height)=>{
    g.fillStyle="#f3efe2";g.fillRect(0,0,width,height);g.textAlign="center";g.textBaseline="middle";
    g.fillStyle="#35463f";g.font='bold 48px "Microsoft YaHei",sans-serif';g.fillText(text,width/2,height*.52,width-12);
  });
  const item=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
  if(flat)item.rotation.x=-Math.PI/2;return item;
}
function magnet(p:T.Object3D){
  const g=node(p);
  for(const side of [-1,1]){
    block(g,.71,.24,.38,finish(side<0?"#aa5147":"#426c7c","metal"),side*.365);
    block(g,.022,.235,.373,finish("#999293","metal"),side*.725);
    stamp(g,side<0?"N":"S",.26,.18,side*.47,.123,.01,true);
    stamp(g,side<0?"N":"S",.22,.15,side*.47,0,.192);
  }
  return g;
}
export function magnetSamples({root,hot,motion}:Rig){
  const bar=magnet(root);bar.position.set(0,1.03,-.40);
  const keys=["iron","wood","copper","nickel","alu"];
  const names=["铁","木","铜","镍","铝"];
  const samples=keys.map((key,i)=>{
    const part=node(root),label=node(root);
    const wood=i===1,height=wood?.22:.080,r=.36;
    const paint=finish(["#6b7375","#bb8c59","#b66e42","#979c99","#c0c7c7"][i],wood?"wood":"metal");
    if(wood)block(part,.70,height,.44,paint);
    else{
      const shape=new T.Shape();shape.moveTo(-r,-.21);shape.lineTo(r-.05,-.21);shape.quadraticCurveTo(r,-.21,r,-.15);
      shape.lineTo(r,.15);shape.quadraticCurveTo(r,.21,r-.06,.21);shape.lineTo(-r+.06,.21);shape.quadraticCurveTo(-r,.21,-r,.15);shape.closePath();
      const hole=new T.Path();hole.absarc(-.24,.01,.041,0,Math.PI*2,true);shape.holes.push(hole);
      const plate=mesh(part,new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:true,bevelSize:.012,bevelThickness:.009,bevelSegments:2}),paint);
      plate.rotation.x=-Math.PI/2;plate.position.y=-height/2;
    }
    stamp(label,names[i],.48,.23,0,.12,.20,true);
    hot(part,key,.15,.10);return {part,label,height};
  });
  return {play(v:WorkbenchView):Round|null{
    if(v.step!==1)return null;
    const readings=["tiě","mù","tóng","niè","lǚ"];
    return {hint:"拿着磁铁靠近一种材料，松手，看哪一片会跟上来。",grips:[
      {...carry(spot(bar,"磁铁","cí tiě",0,.16),samples.map(({part},i)=>target(keys[i],spot(part,names[i],readings[i],0,.10)))),keepOnDrop:true}]};
  },update(v:WorkbenchView){
    const chip=v.field.querySelector(".material-chip");
    const chosen=samples.findIndex((_,i)=>chip?.classList.contains(keys[i]));
    samples.forEach(({part,label,height},i)=>{
      const x=i<3?(i-1)*1.15:(i-3.5)*1.15,z=i<3?.33:1.16;
      const home=new T.Vector3(x,height/2+.025,z);
      if(chosen>=0&&chosen!==i&&part.position.y>home.y+.01){
        const start=part.position.clone();motion.run(part,.38,f=>part.position.lerpVectors(start,home,phase(f)));
      }else motion.run(part,0,()=>part.position.copy(home));
      label.position.set(x,0,z+.24);
    });
    if(chosen<0){bar.position.set(0,1.03,-.40);return;}
    const {part,height}=samples[chosen],base=part.position.clone(),start=bar.position.clone();
    const lift=chip!.classList.contains("lifted"),pole=base.clone().add(new T.Vector3(.53,.22,0));
    motion.run(bar,1.08,f=>{
      bar.position.lerpVectors(start,pole,phase(f,0,.46));
      const contact=phase(f,.43,.62),up=.61*phase(f,.65,1);
      bar.position.y+=up;
      if(lift){part.position.x=base.x+.09*contact;part.position.y=base.y+(.22-.12-height/2)*contact+up;}
    });
  }};
}
export function magnetDistance({root,hot,motion}:Rig){
  const rail=node(root),card=node(root),bar=magnet(rail),clip=paperclip(rail);
  bar.scale.x=.82;clip.scale.setScalar(.80);
  const poleOffset=.74*bar.scale.x,clipTip=.36*clip.scale.x;
  const wood=finish("#c29f76","wood");
  block(rail,5.42,.12,1.14,wood,0,.06);
  for(let i=0;i<6;i++)block(rail,.018,.009,.76,finish("#826f54"),-2.20+i*.82,.125);
  const wall=block(rail,.042,.81,1.06,finish("#e0d4b8","paper"),-1.30,.53);
  const monkey=paperAnimal(card,"monkey"),under=magnet(card),backClip=paperclip(card);
  const board=block(card,2.65,1.60,.048,finish("#c3ba9d","clear"),0,.89,0);
  for(const x of [-1.32,1.32])block(board,.05,1.61,.06,wood,x);
  for(const y of [-.8,.8])block(board,2.65,.05,.06,wood,0,y);
  const path=new T.CatmullRomCurve3([new T.Vector3(-.79,.61,0),new T.Vector3(-.46,.75,0),new T.Vector3(-.13,.71,0),new T.Vector3(.30,1.02,0),new T.Vector3(.78,1.25,0)]);
  wire(card,path.getPoints(20).map(p=>[p.x,p.y,.032]),.018,finish("#758669"));
  monkey.scale.setScalar(.49);monkey.position.set(-.79,.61,.061);
  under.position.set(-.79,.57,-.18);under.scale.setScalar(.62);backClip.position.set(-.78,.60,.043);backClip.scale.setScalar(.57);backClip.rotation.x=Math.PI/2;
  hot(bar,"near|far",.18,.15,"磁铁");hot(clip,"try",.09,0,"试吸");
  hot(wall,"paper|plastic",.41,0,"换薄片");hot(under,"magnet|back",.23,0,"磁铁");
  let previousStep=-1,gap=5;
  return {play(v:WorkbenchView):Round|null{
    if(v.step===2&&v.controls.has("back"))return {hint:"把背面的磁铁移到山顶，看纸猴怎样跟上来。",grips:[carry(spot(under,"背面磁铁","bèi miàn cí tiě"),[target("back",spot(board,"山顶","shān dǐng",.73,.36))])]};
    if(v.step!==0)return null;
    return {hint:"把磁铁移到一条刻线上，松手试吸回形针。",grips:[carry(spot(bar,"移磁铁","yí cí tiě",0,.20),
      [1,2,3,4,5].map(n=>target("gap"+n,spot(rail,n+"格","gé",-2.20+.82*n,.145))))]};
  },update(v:WorkbenchView){
    card.visible=v.step===2;rail.visible=!card.visible;wall.visible=v.step===1||v.step>=3;
    gap=Number(v.field.querySelector<HTMLElement>(".magnet-sled")?.style.getPropertyValue("--gap")||2);
    const x=wall.visible?wall.position.x+.021+poleOffset:-2.20+.82*gap;
    const touching=wall.visible&&(v.step>=3||v.choice==="paper"||v.choice==="plastic");
    const end=touching?wall.position.x-.021-clipTip:v.field.querySelector(".paperclip.drawn")?x-poleOffset-clipTip:-2.45;
    wall.material=v.field.querySelector(".thin-wall")?finish("#aac7c6","clear"):finish("#e0d4b8","paper");
    const bx=bar.position.x,cx=clip.position.x,change=v.step===previousStep&&!!v.choice;
    motion.run(rail,change?.87:0,f=>{
      bar.position.set(T.MathUtils.lerp(bx,x,phase(f,0,.57)),.267,0);
      clip.position.set(T.MathUtils.lerp(cx,end,phase(f,.45,.91)),.155,0);
    });
    const climb=v.choice==="back";
    motion.run(card,climb?1.03:0,f=>{
      const move=(part:T.Object3D,t:number,z:number)=>{
        path.getPointAt(climb?t:0,part.position);part.position.z=z;
      };
      move(under,phase(f,0,.80),-.16);move(backClip,phase(f,.06,.89),.05);move(monkey,phase(f,.10,1),.075);
    });
    previousStep=v.step;
  },evidence:()=>{
    if(card.visible)return "板后磁铁和纸猴"+(monkey.position.x>.74&&Math.abs(monkey.position.x-under.position.x)<.02?"已在山顶对齐":"在山路上");
    const boundary=wall.visible?wall.position.x-.021:bar.position.x-poleOffset;
    const contact=Math.abs(clip.position.x+clipTip-boundary)<.025;
    if(wall.visible)return (wall.material===finish("#aac7c6","clear")?"塑料薄片":"纸片")+"，回形针"+(contact?"贴在薄片近侧":"留在原处");
    return "相隔 "+gap+" 格，回形针"+(contact?"贴住磁铁":"留在原处");
  }};
}
export function magneticMaze({root,hot}:Rig){
  const assembly=node(root),maze=node(root),frog=paperAnimal(assembly,"frog"),clip=paperclip(assembly);
  frog.position.set(-.38,.62,.05);clip.rotation.x=Math.PI/2;
  const strip=block(assembly,.66,.105,.25,finish("#ad8153","wood"),.86,.16,.03);
  hot(clip,"clip",.14,.01,"回形针");hot(strip,"wood",.25,0,"木片");
  const board=block(maze,3.85,.06,2.62,finish("#badaca","clear"),0,.42);
  for(const x of [-1.84,1.84])for(const z of [-1.21,1.21])block(maze,.09,.41,.09,finish("#ad8153","wood"),x,.21,z);
  const magnetUnder=magnet(maze);magnetUnder.scale.set(.74,.68,.78);
  hot(magnetUnder,"iron",.2);
  const moving=paperAnimal(maze,"frog");moving.scale.setScalar(.45);moving.rotation.x=-Math.PI/2;
  const attached=paperclip(maze);attached.scale.setScalar(.43);
  const trail=block(maze,.05,.012,1,finish("#a7884b"),0,.47,0);trail.visible=false;
  const tileMaterial=finish("#aabf97","clear").clone();tileMaterial.opacity=.19;
  const tiles=Array.from({length:12},(_,i)=>{
    const x=(i%4-1.5)*.92,z=(Math.floor(i/4)-1)*.83,cell=node(maze,x,.453,z);
    block(cell,.904,.018,.808,tileMaterial);
    for(const edge of [-1,1])block(cell,.012,.010,.806,finish("#89967f"),edge*.455,.010);
    const stone=orb(cell,finish("#8e9785"),[0,.125,0],[.25,.15,.21]);stone.rotation.z=.17*(i%3);
    const pad=node(cell,0,.047);
    const disk=new T.Shape();disk.moveTo(0,0);disk.lineTo(.32,0);disk.absarc(0,0,.32,0,Math.PI*1.88);disk.lineTo(0,0);
    const leaf=mesh(pad,new T.ExtrudeGeometry(disk,{depth:.021,bevelEnabled:false,curveSegments:26}),finish("#447559"));
    leaf.rotation.x=-Math.PI/2;
    for(let n=0;n<4;n++)wire(pad,[[0,.032,0],[.125*Math.sin(n*1.4),.036,.125*Math.cos(n*1.4)],[.28*Math.sin(n*1.4),.036,.28*Math.cos(n*1.4)]],.006,finish("#97a577"));
    let key="";hot(cell,()=>key,.12);return {cell,stone,pad,set:(s:string)=>{key=s;}};
  });
  const directions=[["left","左","zuǒ",-1,0],["right","右","yòu",1,0],["up","上","shàng",0,-1],["down","下","xià",0,1]] as const;
  function neighbor(pos:number,dx:number,dy:number){
    const x=pos%4+dx,y=Math.floor(pos/4)+dy;return x>=0&&x<4&&y>=0&&y<3?y*4+x:-1;
  }
  let position=-1,elapsed=0;
  type Move={from:number;to:number;bump:boolean};
  const queue:Move[]=[];
  function travel(move:Move,f:number){
    const a=tiles[move.from].cell.position,b=tiles[move.to].cell.position;
    const place=(obj:T.Object3D,t:number,y:number)=>{
      const u=move.bump?.28*Math.sin(t*Math.PI):t;
      obj.position.set(T.MathUtils.lerp(a.x,b.x,u),y,T.MathUtils.lerp(a.z,b.z,u));
    };
    place(magnetUnder,phase(f,0,.77),.29);place(attached,phase(f,.09,.90),.48);
    place(moving,phase(f,.16,1),move.to===3&&!move.bump?.55:.515);
    trail.visible=!move.bump&&move.from!==move.to;
    trail.position.set((a.x+b.x)/2,.479,(a.z+b.z)/2);trail.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
    trail.scale.z=Math.hypot(b.x-a.x,b.z-a.z);
  }
  return {play(v:WorkbenchView):Round|null{
    if(v.step!==1||position<0||position===3)return null;
    const neighbors=directions.flatMap(([key,name,reading,dx,dy])=>{
      const cell=neighbor(position,dx,dy);return cell<0?[]:[target(key,spot(tiles[cell].cell,name,reading,0,.07))];
    });
    return {hint:"拖板下的磁铁，或点相邻的一格，绕开石头到荷叶。",grips:[
      {...carry(spot(magnetUnder,"板下磁铁","bǎn xià cí tiě"),neighbors),onBoard:true,moveObject:false},
      {...carry(spot(moving,"青蛙","qīng wā"),neighbors),onBoard:true,moveObject:false}]};
  },update(v:WorkbenchView){
    const grid=v.field.querySelector(".maze-board"),cells=[...(grid?.children??[])];
    assembly.visible=!grid;maze.visible=!!grid;
    const added=v.controls.get("clip")?.getAttribute("aria-pressed")==="true"||v.step>0;
    clip.position.set(added?-.38:.91,added?.56:.57,added?-.015:.10);strip.visible=v.step===0;
    if(!grid){position=-1;queue.length=0;elapsed=0;return;}
    const pos=cells.findIndex(c=>c.classList.contains("maze-frog")),previous=position;position=pos;
    tiles.forEach(({stone,pad,set},i)=>{
      stone.visible=cells[i]?.classList.contains("maze-rock");pad.visible=i===3;
      const dx=i%4-pos%4,dy=Math.floor(i/4)-Math.floor(pos/4);
      set(Math.abs(dx)+Math.abs(dy)===1?(dx<0?"left":dx>0?"right":dy<0?"up":"down"):"");
    });
    if(pos<0)return;
    if(previous<0||v.choice==="reset"||!v.choice){queue.length=0;elapsed=0;travel({from:pos,to:pos,bump:false},1);}
    else if(pos!==previous)queue.push({from:previous,to:pos,bump:false});
    else {
      const direction=directions.find(([key])=>key===v.choice);
      const dest=direction?neighbor(pos,direction[3],direction[4]):-1;
      if(dest>=0&&tiles[dest].stone.visible)queue.push({from:pos,to:dest,bump:true});
    }
    board.receiveShadow=true;
  },settled:()=>queue.length===0,evidence:()=>position<0?"纸青蛙装配台":"纸青蛙第 "+(position+1)+" 格，板下磁铁"+(queue.length?"移动中":"与铁夹对齐"),
  tick(dt:number,_time:number,instant:boolean){
    elapsed+=dt;
    while(queue.length){
      const duration=queue[0].bump?.36:.43,f=instant?1:Math.min(1,elapsed/duration);
      travel(queue[0],f);
      if(f<1)break;
      queue.shift();elapsed=Math.max(0,elapsed-duration);
    }
    if(!queue.length)elapsed=0;
  }};
}
