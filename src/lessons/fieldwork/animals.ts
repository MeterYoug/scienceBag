import rabbitVoice from "../../../content/daxiang/grade-1-first-term/rabbit-watch-voice.json";
import tracksVoice from "../../../content/daxiang/grade-1-first-term/animal-tracks-voice.json";
import albumVoice from "../../../content/daxiang/grade-1-first-term/animal-album-voice.json";
import { mountCourses } from "../course-player";
import { count, note, option, options, picture, ruby, say, specimens, steps, tile, type Course } from "./materials";

const names: Record<string, string> = {
  rabbit: ruby("兔子","tù zi"), snail: ruby("蜗牛","wō niú"), fish: ruby("鲫鱼","jì yú"),
  butterfly: ruby("蝴蝶","hú dié"), sparrow: ruby("麻雀","má què")
};
function animalTile(id: string, choice?: string, selected = false): string {
  return tile(id === "fish" ? "carp" : id, names[id], choice, selected);
}
const parts = { ears: "耳朵", legs: "后腿", tail: "尾巴" };
function rabbitPlate(marked: Set<string>, active: string): string {
  const pins = Object.entries(parts).map(([key, name]) =>
    `<button class="field-pin pin-${key}" type="button" data-choice="${key}" aria-pressed="${active === key}">${name}${marked.has(key) ? " ✓" : ""}</button>`);
  const pointers='<svg class="part-leaders" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M20 16H32L37 20M52 87L64 73M88 54L91 76"/><g><circle cx="37" cy="20" r="1.6"/><circle cx="64" cy="73" r="1.6"/><circle cx="91" cy="76" r="1.6"/></g></svg>';
  return `<div class="rabbit-plate">${picture("rabbit","侧身坐着的白兔，能看见耳朵、后腿和尾巴。")}${pointers}${pins.join("")}</div>`;
}

function rabbitWatch(): Course {
  const clips = rabbitVoice;
  const seen = new Set<string>();
  let active = "", jump = false, quiet = false;
  const stages = steps(clips, [
    ["look","看外形","这只兔子长什么样？","看它怎样跳"], ["compare","找本领","哪一处帮兔子跳起来？","去观察"],
    ["note","选办法","怎样看见兔子平时的样子？","记下发现"], ["finish","完成","我的兔子观察卡","再观察一次"]
  ]);
  return { clips, stages,
    frame(step) {
      if (step === 0) return {html: rabbitPlate(seen, active) + count("观察过的部位",seen.size,3), ready: seen.size === 3};
      if (step === 1) return {html: rabbitPlate(new Set(jump ? ["legs"] : []), jump ? "legs" : ""), ready: jump};
      if (step === 2) return {html: specimens(animalTile("rabbit")) + options(option("chase","追着兔子跑"),option("quiet","安静地隔开一点看",quiet),option("shout","大声叫它过来")), ready: quiet};
      return {html: specimens(animalTile("rabbit")) + note("我看见的白兔","耳朵长、尾巴短，后腿粗壮。安静地观察，兔子可以自在活动。"), ready: true};
    },
    choose(step, key) {
      if (step === 0 && Object.hasOwn(parts,key)) { seen.add(key); active = key; return say(clips,key); }
      if (step === 1 && Object.hasOwn(parts,key) && !jump) { jump = key === "legs"; return say(clips,jump ? "jump" : "tryJump"); }
      if (step === 2 && ["quiet","chase","shout"].includes(key) && !quiet) { quiet = key === "quiet"; return say(clips,quiet ? "quiet" : "retry"); }
    }
  };
}

const visitors = ["snail","fish","butterfly"];
const trail = ["shell","fins","wings"];
const questions: Record<string,string> = {askSnail:"蜗牛留下的痕迹",askFish:"鱼怎样转弯",askWing:"蝴蝶停下时的翅膀"};
function animalTracks(): Course {
  const clips = tracksVoice;
  const seen = new Set<string>();
  let focus = "", paired = 0, question = "";
  const stages = steps(clips, [
    ["look","认一认","三位小客人来了","听线索"], ["match","找朋友","这条线索属于谁？","存个问题"],
    ["ask","提问题","你想再观察什么？","收好存折"], ["finish","完成","我的科学问题存折","重新找一找"]
  ]);
  return { clips, stages,
    frame(step) {
      const pictures = specimens(...visitors.map(id => animalTile(id,id,step === 0 && seen.has(id))));
      if (step === 0) return {html: pictures + (focus ? '<label class="motion-strip"><ruby>慢动作<rt>màn dòng zuò</rt></ruby><input type="range" min="0" max="100" value="0" data-motion data-animal="' + focus + '" aria-label="拖动观察动物动作"></label>' : "") + (focus ? note("我的发现",clips[focus as keyof typeof clips]) : "") + count("看过的动物",seen.size,3), ready: seen.size === 3};
      if (step === 1) {
        const cue = trail[paired];
        return {html:pictures + count("配好的线索",paired,3), ready: paired === 3, cue: cue ?? "yes", instruction: cue ? clips[cue as keyof typeof clips] : "三条线索都找到了主人。"};
      }
      if (step === 2) return {html:options(...Object.entries(questions).map(([id,text])=>option(id,text,question === id))) + (question ? note("我想知道",clips[question as keyof typeof clips]) : ""),ready:!!question};
      return {html:specimens(animalTile(visitors[Object.keys(questions).indexOf(question)])) + note("下次带着这个问题去看",clips[question as keyof typeof clips]),ready:true};
    },
    choose(step,key) {
      if (step === 0 && visitors.includes(key)) { seen.add(key); focus=key; return say(clips,key); }
      if (step === 1 && visitors.includes(key) && paired < 3) {
        if (key !== visitors[paired]) return say(clips,"again",trail[paired]);
        paired++; return say(clips,"yes",...(paired < 3 ? [trail[paired]] : []));
      }
      if (step === 2 && Object.hasOwn(questions,key)) { question=key; return say(clips,key); }
    }
  };
}

const albumClues: Record<string,string[]> = {rabbit:["ears","tail","feather"], sparrow:["beak","antennae","feather"], butterfly:["tail","pattern","antennae"]};
const rightClues: Record<string,string[]> = {rabbit:["ears","tail"], sparrow:["beak","feather"], butterfly:["pattern","antennae"]};
const shortClues: Record<string,string> = {ears:"两只长耳朵",tail:"小绒球一样的尾巴",beak:"短短的鸟嘴",feather:"长着羽毛",pattern:"翅膀上有花纹",antennae:"一对细长的触角"};
function animalAlbum(): Course {
  const clips = albumVoice;
  let favorite = "", solved = false;
  const clues = new Set<string>();
  function riddle() { return note("我的两条线索",[...clues].map(key=>clips[key as keyof typeof clips]).join("")); }
  const stages = steps(clips, [
    ["pick","选主角","谁来当你的谜底？","挑线索"], ["clues","挑线索","哪些特征属于它？","请人猜"],
    ["guess","猜谜语","听线索，猜动物","收进画册"], ["finish","完成","我的动物猜谜卡","做一张新卡"]
  ]);
  return { clips, stages,
    frame(step) {
      if (step === 0) return {html:specimens(...Object.keys(albumClues).map(id=>animalTile(id,id,favorite===id))),ready:!!favorite};
      if (step === 1) return {html:specimens(animalTile(favorite)) + options(...albumClues[favorite].map(id=>option(id,shortClues[id],clues.has(id))))+count("留下的线索",clues.size,2),ready:clues.size===2};
      if (step === 2) return {html:riddle()+options(option("listen","听两条线索"))+specimens(...Object.keys(albumClues).map(id=>animalTile(id,id,solved&&id===favorite))),cues:["guess",...clues],ready:solved};
      return {html:specimens(animalTile(favorite))+riddle(),ready:true};
    },
    choose(step,key) {
      if (step === 0 && Object.hasOwn(albumClues,key)) { favorite=key; clues.clear(); return say(clips,key); }
      if (step === 1 && albumClues[favorite].includes(key)) {
        if (!rightClues[favorite].includes(key)) return say(clips,"again");
        clues.add(key); return say(clips,key);
      }
      if (step === 2 && key==="listen") return say(clips,...clues);
      if (step === 2 && Object.hasOwn(albumClues,key) && !solved) { solved=key===favorite; return say(clips,...(solved?["correct"]:["guessAgain",...clues])); }
    }
  };
}

mountCourses({"rabbit-watch":rabbitWatch, "animal-tracks":animalTracks, "animal-album":animalAlbum});
