import type {Rig,WorkbenchView} from "./workbench-models";
import {magnifier} from "./spring-instruments";
import {spot,target,carry,phase,type Round,type Target,type Spot} from "./spring-play";
import {Box3,Vector3,type Object3D} from "three";
import {node} from "./spring-materials";
import {stamp} from "./spring-magnet-scenes";
import {macroLeaf,macroLeaflets,macroSorrel,paulownia,sorrel,strawberry,wheatPlant} from "./spring-plants";

function observationGlass(root:Object3D,x:number,motion:Rig["motion"]){
  const glass=magnifier(root);glass.position.set(x,.14,.48);glass.rotation.z=.19;
  const rest=glass.position.clone();
  return {glass,focus(at?:Spot){
    const start=glass.position.clone(),end=rest.clone();
    if(at){
      end.copy(root.worldToLocal(at.object.localToWorld(at.point.clone())));
      end.y-=.66*Math.cos(glass.rotation.z);end.x+=.66*Math.sin(glass.rotation.z);end.z+=.18;
    }
    motion.run(glass,at?.object.visible ? .46 : 0,f=>glass.position.lerpVectors(start,end,phase(f)));
  },look(hint:string,targets:Target[]):Round{
    return {hint,grips:[{...carry(spot(glass,"观察镜","guān chá jìng",0,.66),targets,true),keepOnDrop:true}]};
  }};
}
export function wheatScene({root,hot,motion}:Rig){
  const plant=wheatPlant(root),detail=macroLeaf(root);detail.position.y=.40;
  const lens=observationGlass(root,-1.02,motion);
  const anchors=[target("root",spot(plant.roots,"根","gēn",0,.20)),target("stem",spot(plant.stem,"茎","jīng",0,1)),
    target("leaf",spot(plant.leaves,"叶","yè",-.54,1.57)),target("ear",spot(plant.ear,"穗","suì",0,.48))];
  const views=anchors.map(a=>{
    const holder=node(root,1.0,.8),copy=a.object.clone();holder.add(copy);
    copy.position.copy(a.point).multiplyScalar(-1);copy.rotation.set(0,0,0);
    holder.scale.setScalar(a.key==="ear"?1.35:a.key==="root"?1.55:.85);
    stamp(holder,a.name,.44,.20,0,-.58,.30);return holder;
  });
  hot(detail,"vein",.09,.15,"叶脉");
  hot(plant.roots,"root",.26,.14,"根");hot(plant.stem,"stem",1.47,.04,"茎");
  hot(plant.leaves,"leaf|vein",1.48,.18,"叶",-.49);hot(plant.ear,"ear|awn",.68,.04,"麦穗");
  return {play(v:WorkbenchView){
    if(v.step!==0)return null;
    return lens.look("移动观察镜，从根到麦穗找齐四个部分。",anchors);
  },update(v:WorkbenchView){
    const close=v.step===1||v.step===2;
    const leaf=!!v.field.querySelector('img[src$="wheat-leaf.webp"]');
    const key=close?(leaf?"leaf":"ear"):v.choice,anchor=anchors.find(a=>a.key===key);
    plant.whole.position.x=anchor?-.76:0;plant.whole.visible=true;
    detail.visible=close&&leaf;detail.position.x=.38;
    views.forEach((g,i)=>g.visible=anchor===anchors[i]&&!detail.visible);
    lens.glass.visible=v.step<=2;lens.focus(anchor);
  }};
}
export function plantFeaturesScene({root,hot,motion}:Rig){
  const tree=paulownia(root),berry=strawberry(root);
  const organs=[...tree.children,...berry.children];
  const details=organs.map(organ=>{
    const plant=organ.parent===tree?"tree":"berry",id=organ.name;
    const key=id==="berryFlower"||id.endsWith("Stem")?plant:id;
    const bounds=new Box3().setFromObject(organ),center=bounds.getCenter(new Vector3());
    hot(organ,key+"|"+plant,center.y,center.z,undefined,center.x);
    const model=node(root),copy=organ.clone();model.add(copy);copy.position.sub(center);
    const title=plant==="tree"?"泡桐":"草莓";
    stamp(model,title+({Leaf:"叶",Stem:"茎",Flower:"花",Fruit:"果实"}[id.replace(plant,"")]??""),.72,.22,0,-.76,.37);
    return {id,model};
  });
  hot(tree,"tree|treeFlower|treeLeaf|listen",1.55,.1,"泡桐");
  hot(berry,"berry|berryLeaf|berryFruit|listen",.74,.32,"草莓");
  const lens=observationGlass(root,0,motion);lens.glass.position.z=.89;
  return {play(v:WorkbenchView){
    if(v.step!==0&&!(v.step===1&&v.controls.has("tree")))return null;
    return lens.look(v.step===0?"把观察镜移到花和果实上，各找一条线索。":"听完线索，把观察镜交给对应的植物。",[
      target("tree",spot(tree,"泡桐","pāo tóng",.13,1.60)),target("berry",spot(berry,"草莓","cǎo méi",.36,.47,.50))]);
  },update(v:WorkbenchView){
    lens.glass.visible=v.step===0||v.step===1&&v.controls.has("tree");
    const two=v.step===0||!!v.field.querySelector(".spring-pair");
    tree.visible=two||!!v.field.querySelector('img[src$="paulownia.webp"]');
    berry.visible=two||!tree.visible;
    const selected=organs.find(o=>o.name===v.choice&&v.controls.get(v.choice)?.getAttribute("aria-pressed")==="true");
    for(const {id,model} of details){
      model.visible=!!selected&&v.step===2&&id.replace(/^(tree|berry)/,"")===selected.name.replace(/^(tree|berry)/,"");
      if(model.visible){
        tree.visible=berry.visible=false;model.position.set(id.endsWith("Fruit")?0:id.startsWith("tree")?-.9:.9,1.0,0);
      }
    }
    tree.position.x=two?-1.06:0;berry.position.x=two?1.12:0;
    const at=v.choice==="tree"?spot(tree,"","",.13,1.60):v.choice==="berry"?spot(berry,"","",.36,.47,.50):undefined;
    if(lens.glass.visible)lens.focus(at);
  }};
}
export function plantIdScene({root,hot,motion}:Rig){
  const pair=[sorrel(root,false),sorrel(root,true)];
  for(const [i,plant] of pair.entries()){
    hot(plant.flowers,i?"purple":"pink|petals|center",1.20,.12,i?"关节酢浆草":undefined);
    hot(plant.leaves,i?"purple":"leaflets|pink",.55,.19);
  }
  const lenses=[false,true].map(purple=>{
    const g=node(root,0,.78);macroSorrel(g,purple);hot(g,purple?"purple":"center|petals|pink",.035,.015);return g;
  });
  const leafView=node(root,0,.44);macroLeaflets(leafView);hot(leafView,"leaflets",.04,0);
  const glass=observationGlass(root,0,motion);glass.glass.position.set(0,.02,.84);
  return {play(v:WorkbenchView){
    if(v.step===0)return glass.look("找出小叶、花瓣和花心，用观察镜看看细节。",[
      target("leaflets",spot(pair[0].leaves,"小叶","xiǎo yè",-.24,.48,.12)),
      target("petals",spot(pair[0].flowers,"花瓣","huā bàn",-.29,1.15,.16)),
      target("center",spot(pair[0].flowers,"花心","huā xīn",.20,1.32,-.11))]);
    if(v.step!==1)return null;
    return glass.look("两朵花的花瓣很像。移动观察镜，比一比花心。",[
      target("pink",spot(lenses[0],"左花","zuǒ huā",0,.02)),target("purple",spot(lenses[1],"右花","yòu huā",0,.02))]);
  },update(v:WorkbenchView){
    glass.glass.visible=v.step<=1;
    const both=v.step===1||!!v.field.querySelector(".spring-pair"),purple=!!v.field.querySelector('img[src$="sorrel-purple.webp"]');
    const detail=v.field.querySelector<HTMLElement>(".plant-detail")?.dataset.feature;
    leafView.visible=detail==="leaflets";
    const close=detail==="center"||detail==="petals"||v.step===1||v.step===2;
    const magnification=detail==="center"?1.65:1;
    pair.forEach((p,i)=>{
      p.root.visible=v.step===0?i===0:!close&&!leafView.visible&&(both||i===Number(purple));
      p.root.position.x=v.step===0&&detail?-.69:0;leafView.position.x=v.step===0?.88:0;
      const fl=lenses[i];fl.visible=close&&(both||i===Number(purple));fl.position.x=both?(i-.5)*1.76:v.step===0?.98:0;
      fl.scale.setScalar(magnification);
    });
    const at=detail==="leaflets"?spot(leafView,"","",-.2,.12,.14):detail==="petals"?spot(lenses[0],"","",.42,.12,.12):
      detail==="center"?spot(lenses[0],"","",0,.04):v.step===1&&v.choice?spot(lenses[Number(v.choice==="purple")],"","",0,.04):undefined;
    glass.focus(at);
  }};
}
