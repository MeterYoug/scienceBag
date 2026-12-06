import { buttons, collect, featureStudy, lesson, observations, option, options, photo, plate, questions, slip, voiceOf, type Choice, type Task } from "./workbench";
import { ruby } from "../../dom";

export function wheatWatch() {
  const voice=voiceOf("wheat-watch");
  const dissect=featureStudy(voice,"wheat","一株带根、茎、叶和麦穗的小麦",[
    ["root","根",18,85,48,89],["stem","茎",82,70,49,65],["leaf","叶",17,38,32,41],["ear","麦穗",81,12,49,16]
  ]);
  return lesson("wheat-watch",[
    ["看整株","look","小麦有哪些部分？","拿放大镜",dissect],
    ["放大看","glass","穗和叶上还有什么？","写观察卡",observations(voice,[["awn","看麦穗","wheat-ear"],["vein","看叶片","wheat-leaf"]])],
    ["写记录","record","哪些是你观察到的？","收好小麦卡",collect([["broad","叶子又宽又圆"],["narrow","叶片细长，有叶脉"],["stone","穗上长着石子"],["awn","麦穗上有细长的麦芒"]],["narrow","awn"],()=>plate("wheat-ear","麦穗的局部放大示意"),"我观察到")]
  ],"我的小麦观察卡",()=>'<div class="spring-pair">'+plate("wheat","整株小麦")+plate("wheat-ear","麦穗局部")+"</div>"+slip("从整体到局部","先辨认根、茎、叶和穗，再把麦芒和叶脉的细节记下来。"));
}

export function plantFeatures() {
  const voice=voiceOf("plant-features");
  const kinds:Choice[]=[["tree","泡桐"],["berry","草莓"]];
  const clues:Choice[]=[["treeFlower","一串淡紫色的花"],["berryLeaf","叶边有小锯齿"],["treeLeaf","叶片宽大像心形"],["berryFruit","红果上有小点"]];
  const truths:Record<string,string[]>={tree:["treeFlower","treeLeaf"],berry:["berryLeaf","berryFruit"]};
  const chosen=new Set<string>();let favorite="";
  const pair=()=>'<div class="spring-pair">'+plate("paulownia","泡桐")+plate("strawberry","草莓")+"</div>";
  const card=()=>slip("我的两条线索",[...chosen].map(k=>voice[k]).join("")||"从图上挑出能看见的特征。");
  const riddle:Task={
    view:()=>buttons(kinds,id=>favorite===id)+(favorite?plate(favorite==="tree"?"paulownia":"strawberry",favorite==="tree"?"我的主角 · 泡桐":"我的主角 · 草莓")+buttons(clues,id=>chosen.has(id))+card()+(chosen.size===2?options(option("listen","听我的两条线索")):""):pair()),
    ready:()=>chosen.size===2,
    act(id) {
      if (id==="listen" && chosen.size===2) return [...chosen];
      if (kinds.some(([key])=>key===id)) {if(favorite!==id) chosen.clear();favorite=id;return [id,"chooseClues"];}
      if (!favorite||!clues.some(([key])=>key===id)) return;
      if (!truths[favorite].includes(id)) return ["sharedRetry"];
      chosen.add(id);return [id];
    }
  };
  return lesson("plant-features",[
    ["看植物","look","两种植物，各有什么特点？","听线索猜植物",observations(voice,[["tree","泡桐","paulownia"],["berry","草莓","strawberry"]])],
    ["猜植物","match","这条线索在说谁？","自己出谜语",questions(voice,[{cue:"bells",answers:kinds,correct:"tree"},{cue:"dots",answers:kinds,correct:"berry"}],pair)],
    ["出谜语","riddle","让同学猜猜你选的植物","收好谜语卡",riddle]
  ],"我的植物谜语卡",()=>plate(favorite==="tree"?"paulownia":"strawberry","谜底 · "+(favorite==="tree"?"泡桐":"草莓"))+card());
}

export function plantID() {
  const voice=voiceOf("plant-id");
  const sorrel=ruby("酢浆草","cù jiāng cǎo");
  const pink="红花"+sorrel, purple="关节"+sorrel;
  const compare=()=>'<div class="spring-pair">'+plate("sorrel-yellow",pink+" · 黄绿色花心")+plate("sorrel-purple",purple+" · 紫红色花心")+"</div>";
  const specimens=(active:string)=>`<div data-feature="${active}" class="plant-detail ${active==="center"?"flower-zoom":active==="leaflets"?"leaf-zoom":""}">${photo("sorrel-yellow","待识别的小草，五片粉色花瓣和三片心形小叶。")}</div>`;
  return lesson("plant-id",[
    ["看实物","clues","这株粉花小草叫什么？","翻开图鉴",observations(voice,[["petals","数花瓣"],["leaflets","看叶形"],["center","放大花心"]],specimens)],
    ["查图鉴","guide","逐条核对两个候选名字","制作标识牌",observations(voice,[["pink",pink,"sorrel-yellow"],["purple",purple,"sorrel-purple"]])],
    ["做标牌","label","给这株小草挂上名字","保存标识牌",questions(voice,[{cue:"label",answers:[["pink",pink],["purple",purple]],correct:"pink"},{cue:"key",answers:[["leaf","都有三片小叶"],["throat","花心的颜色不同"]],correct:"throat"}],compare)]
  ],"我的植物标识牌",()=>plate("sorrel-yellow",pink)+slip("辨认线索","五片粉红花瓣，花心偏黄绿色。两种候选植物叶形相似，花心提供了区分它们的证据。"));
}
