import portraitVoice from "../../../content/daxiang/grade-1-first-term/moon-portrait-voice.json";
import calendarVoice from "../../../content/daxiang/grade-1-first-term/moon-calendar-voice.json";
import lightVoice from "../../../content/daxiang/grade-1-first-term/day-and-night-voice.json";
import { count, note, option, options, picture, say, specimens, steps, tile, type Course } from "./materials";
import { moonButton, moonStamp, shapes } from "./moon-shapes";
import { makeJournal } from "./journal";
import { completedDrawing, drawing } from "./moon-sketch";

const firstShapes=["crescent","half","full"];
function shapeCard(shape: string, caption: string): string {
  return `<figure class="field-tile moon-tile">${moonStamp(shape)}<figcaption class="field-caption">${caption}</figcaption></figure>`;
}
export function moonPortrait() {
  const clips=portraitVoice;
  let memory="", revealed=false, matched=false, decision="", painting=false;
  let lines: string[]=[];
  const stages=steps(clips,[
    ["memory","凭记忆","记忆里的月亮是什么样？","打开观察卡"],["observe","看月亮","照片里的亮面是什么形状？","放在一起比"],
    ["compare","比轮廓","两张月亮卡一样吗？","保存比较结果"],["finish","完成","我的两张月亮卡","换种形状试试"]
  ]);
  const myCard=()=>memory==="ink"?`<figure class="field-tile painted-tile">${drawing(lines)}<figcaption class="field-caption">我的手绘卡</figcaption></figure>`:shapeCard(memory,"我的记忆卡");
  const pair=()=>specimens(myCard(),shapeCard("full","示例观察卡"));
  const view=()=>({memory,lines,revealed,matched,decision,painting});
  return {clips,stages,view,
    frame(step) {
      if (step===0 && painting) return {html:drawing([],true)+options('<button class="tool-btn" type="button" data-choice="keep-ink" disabled>收下这幅画</button>',option("redraw","重新画"),option("stamps","改用形状印章")),ready:false,instruction:clips.draw};
      if (step===0) return {html:specimens(...firstShapes.map(id=>moonButton(id,shapes[id],id,memory===id)))+options(option("draw","自己画一画"))+(memory==="ink"?specimens(myCard()):memory?note("我的记忆卡","我记得的月亮像"+shapes[memory]+"。"):""),cues:["memory","draw"],ready:!!memory};
      if (step===1) return {html:(revealed?specimens(tile("moon","课内模拟观察图")):options(option("reveal","翻开月亮观察图")))+(revealed?options(...firstShapes.map(id=>option(id,shapes[id],matched&&id==="full"))):""),ready:matched};
      if (step===2) return {html:pair()+options(option("same","形状一样",decision==="same"),option("different","形状不一样",decision==="different")),ready:!!decision};
      return {html:pair()+note("我的比较结果",decision==="same"?"我觉得两张卡的轮廓相像。":"我在两张卡上看到了不同的轮廓。"),ready:true};
    },
    choose(step,key) {
      if (step===0 && (key==="draw" || key==="redraw")) { painting=true; return say(clips,"draw"); }
      if (step===0 && key==="stamps") { painting=false; return say(clips,"memory"); }
      if (step===0 && key==="keep-ink") {
        const strokes=completedDrawing(); if (!strokes.length) return;
        lines=strokes; memory="ink"; painting=false; return say(clips,"ink");
      }
      if (step===0 && firstShapes.includes(key)) { memory=key; painting=false; return say(clips,key); }
      if (step===1 && key==="reveal") { revealed=true; return say(clips,"reveal"); }
      if (step===1 && revealed && !matched && firstShapes.includes(key)) { matched=key==="full"; return say(clips,matched?"yes":"retry"); }
      if (step===2 && ["same","different"].includes(key)) {
        if (memory==="ink") { decision=key; return say(clips,"ownCompare"); }
        if ((key==="same")!==(memory==="full")) return say(clips,"compareAgain");
        decision=key; return say(clips,key);
      }
    }
  } satisfies Course & {view:typeof view};
}

const nights=["day3","day8","day15","day22"];
const lunarDates=["初三","初八","十五","二十二"];
const nightShapes=["crescent","half","full","waning"];
export function moonCalendar() {
  const clips=calendarVoice, journal=makeJournal("moon",clips), seen=new Set<string>();
  let active=0, ordered=0;
  const stages=steps(clips,[
    ["look","翻月历","同一个月，亮面怎样变？","排好记录"],["order","排日期","找出最早的那张","记一笔"],
    ["journal","记月亮","给月亮记下日期","收好记录"],["finish","完成","我的月亮记录","再记一次"]
  ]);
  const view=()=>({active,seen,ordered,entry:journal.entry()});
  return {clips,stages,view,
    frame(step) {
      if (step===0) return {html:'<p class="map-legend">同一个农历月 · 课内示意记录</p>'+specimens(shapeCard(nightShapes[active],lunarDates[active]))+options(...nights.map((id,i)=>option(id,lunarDates[i],seen.has(id))))+count("翻过的记录",seen.size,4)+journal.shortcut()+journal.history(),ready:seen.size===4};
      if (step===1) return {html:specimens(...[2,0,1].map(i=>moonButton(nightShapes[i],lunarDates[i],nights[i],i<ordered)))+note("按日期排的月亮",lunarDates.slice(0,ordered).join("　→　")||"从月初开始。"),ready:ordered===3};
      if (step===2) return {html:journal.form(),ready:journal.ready()};
      return {html:journal.result()+journal.history(),ready:true};
    },
    choose(step,key,fields) {
      if (step===0 && key==="continue-journal") return journal.resume();
      const i=nights.indexOf(key);
      if (step===0 && i>=0) { active=i; seen.add(key); return say(clips,key); }
      if (step===1 && i>=0 && i<3 && ordered<3) { if (i!==ordered) return say(clips,"again"); active=i;ordered++;return say(clips,"yes"); }
      if (step===2) return journal.choose(key,fields);
    }
  } satisfies Course & {view:typeof view};
}

export function dayAndNight() {
  const clips=lightVoice, seen=new Set<string>();
  let light="day", sorted=0, revealed=false, solved=false;
  const stages=steps(clips,[
    ["look","看校园","同一个地方，哪里变了？","看生活片段"],["sort","看活动","这个片段在什么时候？","再看天空"],
    ["sky","找月亮","白天的天空里有什么？","记下发现"],["finish","完成","我的昼夜观察卡","再看一次"]
  ]);
  function sky() { return `<div class="sky-window">${picture("campus-day","晴朗的校园，树木上方是蓝色天空。")}${revealed?moonStamp("waning"):""}</div>`; }
  const view=()=>({light,seen,sorted,revealed,solved});
  return {clips,stages,view,
    frame(step) {
      if (step===0) return {html:specimens(tile("campus-"+light,light==="day"?"白天的校园":"夜晚的校园"))+options(option("day","看白天",seen.has("day")),option("night","看夜晚",seen.has("night")))+count("比较过的时段",seen.size,2),ready:seen.size===2};
      if (step===1) {
        const cue=sorted===0?"school":"owl";
        return {html:specimens(sorted===0?tile("campus-day","片段一 · 小朋友在阳光下做课间操"):tile("owl","片段二 · 仓鸮在天暗后出门觅食"))+options(option("day","白天"),option("night","夜晚"))+count("读懂的片段",sorted,2),instruction:sorted===2?"两个片段都有了时间线索。":clips[cue],cue:sorted===2?"yes":cue,ready:sorted===2};
      }
      if (step===2) return {html:sky()+'<p class="field-count">白天的月亮 · 校园天空示意</p>'+(revealed?options(option("only","只有天黑才能看见月亮"),option("possible","白天有时也能看见月亮",solved)):options(option("reveal","看一看蓝天"))),ready:solved};
      return {html:specimens(tile("campus-day","白天"),tile("campus-night","夜晚"))+note("我发现","天色和活动会改变。月亮有时也能出现在白天的天空。"),ready:true};
    },
    choose(step,key) {
      if (step===0 && ["day","night"].includes(key)) { light=key; seen.add(key); return say(clips,key); }
      if (step===1 && sorted<2 && ["day","night"].includes(key)) {
        if (key!==["day","night"][sorted]) return say(clips,"again",sorted?"owl":"school");
        light=key; sorted++; return say(clips,"yes",...(sorted===1?["owl"]:[]));
      }
      if (step===2 && key==="reveal") { revealed=true; return say(clips,"reveal","choice"); }
      if (step===2 && revealed && !solved && ["possible","only"].includes(key)) { solved=key==="possible"; return say(clips,solved?"correct":"retry"); }
    }
  } satisfies Course & {view:typeof view};
}
