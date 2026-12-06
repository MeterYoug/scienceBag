import { buttons, collect, lesson, observations, options, option, plate, questions, slip, voiceOf, type Choice, type Task } from "./workbench";
import { ruby } from "../../dom";

const metals: Choice[]=[["iron","铁片"],["wood","木块"],["copper","铜片"],["nickel",ruby("镍","niè")+"片"],["alu","铝片"]];
const magnetic=(id:string)=>id==="iron"||id==="nickel";
function sampleLabels(values:Set<string>):string {return metals.filter(([id])=>values.has(id)).map(([,label])=>label).join("、");}
function barMagnet() {return '<span class="bar-magnet" aria-hidden="true"><i>N</i><i>S</i></span>';}
export function magnetTest() {
  const guessed=new Set<string>(),tested=new Set<string>();
  let active="";
  const predict:Task={
    view:()=>plate("magnet","用同一块条形磁铁来检验")+buttons([...metals,["none","都吸不到"]],id=>guessed.has(id)),
    ready:()=>guessed.size>0,
    act(id) {
      if (!metals.some(([key])=>key===id)&&id!=="none") return;
      if (guessed.has(id)) guessed.delete(id);
      else {if(id==="none") guessed.clear();else guessed.delete("none");guessed.add(id);}
      return ["sharedPick"];
    }
  };
  const table=()=>'<div class="material-list">'+metals.map(([id,label])=>`<span>${label}<b>${tested.has(id)?magnetic(id)?"吸起":"留在桌上":"待测"}</b></span>`).join("")+"</div>";
  const test:Task={
    view:()=>`<div class="magnet-bench">${barMagnet()}<span class="material-chip ${active} ${magnetic(active)?"lifted":""}">${metals.find(([id])=>id===active)?.[1]??"待放材料"}</span></div>`+buttons(metals,id=>tested.has(id))+table(),
    ready:()=>tested.size===metals.length,
    act(id){if(metals.some(([key])=>key===id)){tested.add(id);active=id;return [id];}}
  };
  return lesson("magnet-test",[
    ["先预测","guess","哪些材料能被吸起来？","用磁铁检验",predict],
    ["做实验","test","一样一样靠近磁铁","整理结果",test],
    ["看数据","record","把吸起的材料归到一起","保存材料卡",collect(metals,["iron","nickel"],table,"能被吸起")]
  ],"我的磁铁实验表",()=>table()+slip("猜想和结果","我原来猜："+(guessed.has("none")?"都吸不到":sampleLabels(guessed))+"。实际吸起了铁片和镍片。"));
}

export function magnetGap() {
  const voice=voiceOf("magnet-gap");let gap=5,trial="",caught=false;
  const rail=()=>`<div class="gap-rail" role="img" aria-label="磁铁离回形针 ${gap} 格"><div class="gap-track"><span class="paperclip ${trial==="catch"?"drawn":""}"></span><div class="magnet-sled" style="--gap:${gap}">${barMagnet()}</div></div><b>相隔 ${gap} 格 · 本课模型</b></div>`;
  const dial:Task={
    view:()=>rail()+buttons([1,2,3,4,5].map(n=>["gap"+n,n+" 格"] as Choice),id=>id==="gap"+gap)+options(`<button class="tool-btn" data-choice="near" ${gap===1?"disabled":""}>近一格</button>`,`<button class="tool-btn" data-choice="far" ${gap===5?"disabled":""}>远一格</button>`,option("try","试吸回形针"))+(trial?slip("这次的观察",voice[trial]):""),
    ready:()=>caught,
    act(id) {
      if(/^gap[1-5]$/.test(id)){
        gap=Number(id.slice(3));trial=gap<=2?"catch":"miss";if(trial==="catch")caught=true;
        return [trial];
      }
      if(id==="near"&&gap>1){gap--;trial="";return ["near"];}
      if(id==="far"&&gap<5){gap++;trial="";return ["far"];}
      if(id==="try"){trial=gap<=2?"catch":"miss";if(trial==="catch") caught=true;return [trial];}
    }
  };
  return lesson("magnet-gap",[
    ["调距离","distance","怎样隔空吸动回形针？","加一层材料",dial],
    ["换薄片","barrier","隔着薄片，还能吸动吗？","让纸猴爬山",observations(voice,[["paper","换薄纸片"],["plastic","换薄塑料片"]],active=>active==="plastic"?`<div class="magnet-bench separator">${barMagnet()}<span class="thin-wall">薄塑料片</span><span class="paperclip"></span></div>`:plate("barrier","薄纸片分隔磁铁和铁回形针"))],
    ["用一用","apply","怎样让纸猴沿画好的山路走？","记下发现",questions(voice,[{cue:"apply",answers:[["wood","木块"],["magnet","磁铁"]],correct:"magnet"},{cue:"where",answers:[["far","离纸猴很远的桌角"],["back","贴近纸板背面移动"]],correct:"back"}])]
  ],"我的隔空吸铁记录",()=>plate("barrier","磁铁通过薄纸片吸引铁回形针")+slip("保留实验条件","这块磁铁在近处能吸动回形针，隔着本次用的薄片也能吸动。"));
}

const paths:Record<string,number[]>={pond:[1,5,6],garden:[4,6,10]};
const routes:Choice[]=[["pond","池塘小路"],["garden","花园小路"]];
const arrows:Choice[]=[["up","↑ 向上"],["left","← 向左"],["right","向右 →"],["down","↓ 向下"]];
export function magnetPlay() {
  const voice=voiceOf("magnet-play");let route="",clipped=false,pos=8;
  const planning:Task={
    view:()=>plate("frog-game","铁回形针可以装到纸青蛙背后")+buttons(routes,id=>route===id)+buttons([["clip","装铁回形针"],["wood","装木片"]],id=>clipped&&id==="clip"),
    ready:()=>!!route&&clipped,
    act(id) {
      if (Object.hasOwn(paths,id)) {route=id;return [id];}
      if(id==="wood"||id==="clip"){clipped=id==="clip";return [id];}
    }
  };
  const name=()=>routes.find(([id])=>id===route)?.[1]??"迷宫";
  function map() {
    return `<div class="maze-board" data-goal="3" data-route="${route}" data-position="${pos}" role="img" aria-label="${name()}，青蛙在第 ${Math.floor(pos/4)+1} 行第 ${pos%4+1} 列">${Array.from({length:12},(_,i)=>{
      const cell=pos===i?"frog":i===3?"goal":paths[route]?.includes(i)?"rock":"path";
      return `<span class="maze-${cell}">${cell==="frog"?"🐸":cell==="goal"?"荷叶":cell==="rock"?"石头":""}</span>`;
    }).join("")}</div>`;
  }
  const maze:Task={
    view:()=>map()+(pos===3?slip("抵达荷叶",voice.arrive):buttons(arrows))+options(option("reset","回到起点")),
    ready:()=>pos===3,
    act(id) {
      if(id==="reset"){pos=8;return ["sharedReset"];}
      const d:Record<string,[number,number]>={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
      if(!Object.hasOwn(d,id)||pos===3) return;
      const x=pos%4+d[id][0],y=Math.floor(pos/4)+d[id][1];
      if(x<0||x>3||y<0||y>2||paths[route].includes(y*4+x)) return ["sharedWall"];
      pos=y*4+x;return [pos===3?"arrive":"move"];
    }
  };
  return lesson("magnet-play",[
    ["设计游戏","plan","你想走哪条路？","带青蛙出发",planning],
    ["走迷宫","maze","在纸板下面移动磁铁","讲讲原理",maze],
    ["说原理","explain","为什么青蛙会跟着走？","保存游戏卡",questions(voice,[{cue:"explain",answers:[["moves","还是跟着磁铁走"],["stays","只有纸片，吸不动"]],correct:"stays"},{cue:"how",answers:[["air","用空气推动纸板"],["iron","隔着薄纸板吸引铁夹"]],correct:"iron"}])]
  ],"我设计的磁铁游戏",()=>map()+slip(name(),"把铁回形针固定在纸青蛙上。我在纸板下面移磁铁，让青蛙绕开石头，抵达荷叶。"));
}
