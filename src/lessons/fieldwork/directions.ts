import bodyVoice from "../../../content/daxiang/grade-1-first-term/body-directions-voice.json";
import compassVoice from "../../../content/daxiang/grade-1-first-term/campus-compass-voice.json";
import sunVoice from "../../../content/daxiang/grade-1-first-term/sun-path-voice.json";
import { mountCourses } from "../course-player";
import { count, note, option, options, picture, ruby, say, steps, type Course } from "./materials";

const room = ["","黑板","","窗户","小禾","书架","","教室门",""];
const campus = ["小花园","教学楼","","","旗杆","球场","","校门",""];
const compassOptions = ["东","南","西","北"];
function scene(cells: string[], selected: number[], token = -1, frog = false, target = -1): string {
  return `<div class="place-grid"${target>=0?` data-goal="${target}"`:""}>` + cells.map((label,i) => {
    const body = `${i === token ? (frog ? picture("frog","面朝上方的青蛙") : '<strong class="map-you">我</strong>') : ""}${i === target && frog ? '<span class="map-target">小虫</span>' : ""}${label ? `<span>${label}</span>` : ""}`;
    return selected.includes(i) ? `<button class="place-cell landmark" data-choice="place-${i}" type="button">${body}</button>`
      : `<div class="place-cell${label ? " named" : ""}">${body}</div>`;
  }).join("") + "</div>";
}
function classroom(turned: boolean): string {
  const labels = [...room];
  const head=`<svg class="classmate" data-turned="${turned}" aria-hidden="true" viewBox="0 0 40 40"><g transform="rotate(${turned?180:0} 20 20)"><circle cx="8" cy="21" r="4" fill="#d9986b"/><circle cx="32" cy="21" r="4" fill="#d9986b"/><circle cx="20" cy="21" r="13" fill="#f3c49a" stroke="#78583b"/><path d="M16 10 20 3l4 7" fill="#d49a71" stroke="#78583b"/><path d="M8 21q12 10 24 0v3a12 12 0 0 1-24 0Z" fill="#513b33"/></g></svg>`;
  labels[4] = `${head}小禾 ${turned ? "↓" : "↑"}<br><small>面朝${turned ? "门" : "黑板"}</small>`;
  return scene(labels,[1,3,5,7]);
}
function bearing(): string {
  return '<div class="bearing-wheel" role="img" aria-label="方向盘，上北、右东、下南、左西"><span class="bearing north">北</span><span class="bearing east">东</span><span class="bearing south">南</span><span class="bearing west">西</span><span class="bearing-hand" aria-hidden="true">→</span><strong>小禾面向东</strong></div>';
}
function walkGame(frog: boolean) {
  const home = frog ? 6 : 7, target = frog ? 2 : 0;
  const labels = frog ? ["前一步","后一步","左一步","右一步"] : ["向北走","向南走","向西走","向东走"];
  const keys = ["up","down","left","right"];
  let pos = home, route=[home];
  return {
    finished: () => pos === target,
    record:()=>route.map((at,i)=>i===0?"起点":at-route[i-1]===-3?labels[0]:at-route[i-1]===3?labels[1]:at-route[i-1]===-1?labels[2]:labels[3]).join(" → "),
    board(interactive=true) {
      const map = scene(frog ? Array<string>(9).fill("") : campus,[],pos,frog,target).replace('class="place-grid"','class="place-grid" data-route="'+route.join(",")+'" data-position="'+pos+'"');
      return `<p class="map-legend">${frog ? "青蛙面朝格子上方 ↑" : "↑ 北　　目标：西北角的小花园"}</p>${map}` +
        (interactive?options(...(pos===target?[]:keys.map((key,i)=>option(key,labels[i]))),option("rewind","回到起点")):"");
    },
    move(key: string): string | undefined {
      if (key === "rewind") { pos=home; route=[home]; return "rewind"; }
      const i = keys.indexOf(key);
      if (i < 0 || pos === target) return;
      const x=pos%3+[0,0,-1,1][i], y=Math.floor(pos/3)+[-1,1,0,0][i];
      if (x<0 || x>2 || y<0 || y>2) return "edge";
      pos=y*3+x; route.push(pos);
      return pos===target ? "arrive" : "moved";
    }
  };
}

function bodyDirections(): Course {
  const clips=bodyVoice, walk=walkGame(true);
  let found=0, turned=false, right=false;
  const stages=steps(clips,[
    ["look","找一找","从小禾的位置看","让她转身"],["turn","转一转","转身后，右边是哪儿？","带青蛙走"],
    ["walk","走格子","把青蛙送到小虫身边","记下路线"],["finish","完成","我会说前后左右了","再走一次"]
  ]);
  return {clips,stages,
    frame(step) {
      if (step===0) return {html:classroom(false)+count("找到的位置",found,2),instruction:found===1?clips.left:clips.look,ready:found===2};
      if (step===1) return {html:classroom(turned)+options(option("turn","转半圈",turned)),instruction:turned?clips.right:clips.turn,ready:right};
      if (step===2) return {html:walk.board(),ready:walk.finished()};
      return {html:walk.board(false)+note("我走过的路线",walk.record())+note("同一扇窗，在不同的一边","小禾面朝黑板时，窗户在左边。她转半圈面朝门，窗户就在她右边。"),ready:true};
    },
    choose(step,key) {
      if (step===0 && key.startsWith("place-") && found<2) {
        if (key!==["place-1","place-3"][found]) return say(clips,"again",found?"left":"front");
        found++; return say(clips,"yes",...(found===1?["left"]:[]));
      }
      if (step===1) {
        if (key==="turn") { turned=true; return say(clips,"right"); }
        if (!turned && key.startsWith("place-")) return say(clips,"turn");
        if (turned && !right && key.startsWith("place-")) { right=key==="place-3"; return say(clips,right?"yes":"again"); }
      }
      if (step===2) { const cue=walk.move(key); if (cue) return say(clips,cue); }
    }
  };
}

function campusCompass(): Course {
  const clips=compassVoice, walk=walkGame(false);
  let oriented=0, found=0;
  const stages=steps(clips,[
    ["orient","认方向","面向日出，哪边是北？","去看地图"],["map","读地图","从旗杆找两处地方","走校园"],
    ["walk","走校园","到小花园去","记下方向"],["finish","完成","我的校园方向图","再走一次"]
  ]);
  return {clips,stages,
    frame(step) {
      if (step===0) return {html:bearing()+options(...compassOptions.map(dir=>option(dir,dir))),ready:oriented===2,instruction:oriented===1?clips.left:clips.orient};
      if (step===1) return {html:'<p class="map-legend">↑ 北　　从中间的旗杆找</p>'+scene(campus,[0,1,5,7])+count("找到的地点",found,2),ready:found===2,instruction:found===1?clips.building:clips.map};
      if (step===2) return {html:walk.board(),ready:walk.finished()};
      return {html:walk.board(false)+note("我走过的路线",walk.record())+note("我会读图","教学楼在旗杆北边，球场在旗杆东边，校门在旗杆南边。"),ready:true};
    },
    choose(step,key) {
      if (step===0 && oriented<2 && compassOptions.includes(key)) {
        if (key!==["东","北"][oriented]) return say(clips,"retry",oriented?"left":"orient");
        oriented++; return say(clips,...(oriented===1?["east","left"]:["north"]));
      }
      if (step===1 && found<2 && key.startsWith("place-")) {
        if (key!==["place-1","place-5"][found]) return say(clips,"mapRetry");
        found++; return say(clips,found===1?"building":"court");
      }
      if (step===2) { const cue=walk.move(key); if (cue) return say(clips,cue); }
    }
  };
}

const times=["morning","noon","afternoon"];
const timeNames=["早晨","接近正午","下午"];
const sunAlts=["偏东、较低","接近中间、最高","偏西、较低"];
function sunChart(i: number): string {
  const x=[49,154,260][i],y=[79,24,79][i];
  return `<svg class="sun-chart" role="img" aria-label="太阳在${sunAlts[i]}的位置" viewBox="0 0 310 125">
    <rect width="310" height="125" fill="#dceff6"/><path d="M12 105 Q154 -57 298 105" fill="none" stroke="#6e939f" stroke-dasharray="4 6"/>
    <circle cx="${x}" cy="${y}" r="15" fill="#ffcd57" stroke="#b96a22" stroke-width="2"/>
    <path d="M0 107 Q55 92 99 106 Q162 90 208 103 Q258 92 310 103 V125H0Z" fill="#86aca0"/>
    <path d="M154 103v-16" stroke="#72563e" stroke-width="3"/><path data-shadow d="M154 103l${[49,4,-49][i]} 4" stroke="#60716a" stroke-width="3"/>
    <g fill="#18384c" font-size="13" font-weight="bold"><text x="12" y="122">东</text><text x="284" y="122">西</text></g></svg>`;
}
function sunPath(): Course {
  const clips=sunVoice, seen=new Set<string>();
  let time=0, ordered=0, solved=false;
  const stages=steps(clips,[
    ["look","看位置","太阳在天空哪里？","排一排"],["order","排时间","把一天的记录排好","辨方向"],
    ["apply","辨方向","面对落日是哪边？","记下规律"],["finish","完成","一天的太阳位置记录","再比较一次"]
  ]);
  return {clips,stages,
    frame(step) {
      if (step===0) return {html:'<p class="map-legend">同一地点，面朝南 · 位置示意</p>'+sunChart(time)+'<label class="sun-dial"><ruby>拨动时间<rt>bō dòng shí jiān</rt></ruby><input type="range" min="0" max="100" value="'+time*50+'" data-sun-time aria-label="拨动时间观察影子"></label>'+options(...times.map((id,i)=>option(id,timeNames[i],seen.has(id))))+count("看过的时段",seen.size,3),ready:seen.size===3};
      if (step===1) {
        const cards=[2,0,1].map(i=>`<button type="button" class="sun-card" data-choice="${times[i]}" ${i<ordered?"disabled":""}>${sunChart(i)}<span>${sunAlts[i]}</span></button>`);
        return {html:`<div class="sun-cards">${cards.join("")}</div>`+note("我的时间条",timeNames.slice(0,ordered).join("　→　")||"点最早的那张图。"),ready:ordered===3};
      }
      if (step===2) return {html:sunChart(2)+options(...compassOptions.map(dir=>option(dir,dir,solved&&dir==="西"))),ready:solved};
      return {html:`<div class="sun-cards">${times.map((_,i)=>`<figure class="sun-card">${sunChart(i)}<figcaption>${timeNames[i]}</figcaption></figure>`).join("")}</div>`+note("我发现",`从早晨到${ruby("正午","zhèng wǔ")}附近，太阳逐渐升高。下午，它又逐渐降低。`),ready:true};
    },
    choose(step,key) {
      const i=times.indexOf(key);
      if (step===0 && i>=0) { time=i; seen.add(key); return say(clips,key); }
      if (step===1 && i>=0 && ordered<3) { if (i!==ordered) return say(clips,"again"); ordered++; return say(clips,"yes"); }
      if (step===2 && !solved && compassOptions.includes(key)) { solved=key==="西"; return say(clips,solved?"west":"retry"); }
    }
  };
}

if(document.body.dataset.activity==="sun-path"){
  const field=document.getElementById("field")!;
  field.addEventListener("change",event=>{
    const dial=event.target;
    if(!(dial instanceof HTMLInputElement)||!dial.matches("[data-sun-time]"))return;
    const time=Number(dial.value),nearest=Math.round(time/50);
    if(Math.abs(time-nearest*50)<=5){
      field.querySelector<HTMLButtonElement>('[data-choice="'+times[nearest]+'"]')?.click();
      field.querySelector<HTMLInputElement>("[data-sun-time]")?.focus({preventScroll:true});
    }
  });
  field.addEventListener("input",event=>{
    if(!(event.target instanceof HTMLInputElement)||!event.target.matches("[data-sun-time]"))return;
    const t=Number(event.target.value)/100;
    field.querySelector("[data-shadow]")?.setAttribute("d","M154 103l"+((.5-t)*98)+" 4");
    const sun=field.querySelector(".sun-chart circle");
    sun?.setAttribute("cx",String(49+211*t));sun?.setAttribute("cy",String(79-55*Math.sin(t*Math.PI)));
  });
}
mountCourses({"body-directions":bodyDirections,"campus-compass":campusCompass,"sun-path":sunPath});
