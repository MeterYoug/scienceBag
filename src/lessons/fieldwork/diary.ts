import clips from "../../../content/daxiang/grade-1-first-term/field-diary-voice.json";
import { mountCourses } from "../course-player";
import { count, note, option, options, say, specimens, steps, tile, type Course } from "./materials";
import { makeJournal } from "./journal";

const observations=["bud","opening","bloom"];
const dates=["3 月 2 日","3 月 5 日","3 月 8 日"];
const pictures=["bud","opening","blossom"];
const leaves={treeSense:"比较水果",treeAnimal:"介绍动物",treePlace:"辨认方向",treeMoon:"记录月亮"};
function fieldDiary(): Course {
  const journal=makeJournal("nature",clips), seen=new Set<string>();
  let active=0, compared=false;
  const picked = new Set<keyof typeof leaves>();
  const stages=steps(clips,[
    ["read","学方法","竺可桢怎样留下观察记录？","比一比"],["compare","找变化","同一枝梅花，哪里变了？","写日记"],
    ["journal","记日记","今天你观察到了什么？","去挂成果叶"],["tree","挂成果","把自己的发现挂到树上","完成反思"],
    ["finish","完成","我的科学观察日记","再写一条"]
  ]);
  return {clips,stages,
    frame(step) {
      if (step===0) return {html:note("向竺可桢学观察","竺可桢多年留意天气和动植物的变化，把日期和观察都记下来。下面用同一枝梅花练习这种方法。")+
        specimens(tile(pictures[active],"梅花观察示例 · "+dates[active]))+options(...observations.map((id,i)=>option(id,dates[i],seen.has(id))))+count("翻过的记录",seen.size,3)+journal.shortcut()+journal.history(),ready:seen.size===3};
      if (step===1) return {html:specimens(tile("bud",dates[0]),tile("blossom",dates[2]))+options(option("happy","这朵花更开心了"),option("opened","花苞从合着到花瓣展开",compared)),ready:compared};
      if (step===2) return {html:journal.form(),ready:journal.ready()};
      if (step===3) return {html:'<div class="discovery-tree">'+Object.entries(leaves).map(([id,label])=>option(id,label,picked.has(id as keyof typeof leaves))).join("")+'</div>'+note("我的成果叶",[...picked].map(id=>clips[id]).join("<br>")||"选你亲手做过的事。"),ready:picked.size>0};
      return {html:journal.result()+note("我的成果叶",[...picked].map(id=>clips[id]).join("<br>"))+note("留给明天的问题","再到同一地点看看，那里会有什么变化？")+journal.history(),ready:true};
    },
    choose(step,key,fields) {
      if (step===0 && key==="continue-journal") return journal.resume();
      const i=observations.indexOf(key);
      if (step===0 && i>=0) { active=i; seen.add(key); return say(clips,key); }
      if (step===1 && !compared && ["opened","happy"].includes(key)) { compared=key==="opened"; return say(clips,compared?"yes":"again"); }
      if (step===2) return journal.choose(key,fields);
      if (step===3 && Object.hasOwn(leaves,key)) { picked.add(key as keyof typeof leaves); return say(clips,key); }
    }
  };
}
mountCourses({"field-diary":fieldDiary});
