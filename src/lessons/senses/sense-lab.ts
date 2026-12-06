import words from "../../../content/daxiang/grade-1-first-term/sense-lab-voice.json";
import { ruby } from "../../dom";
import { option, options, pictureCard, specimens, type Course } from "./activity";

const clips = { ...words, chime: "叮……叮……两声清脆的响声，慢慢变小。" };
const matches = [
  { id: "eye", name: "眼睛", py: "yǎn jing", cue: "matchEye", clue: "海绵是蓝色的。", icon: "👀" },
  { id: "ear", name: "耳朵", py: "ěr duo", cue: "matchEar", clue: "小铃响了。", icon: "👂" },
  { id: "nose", name: "鼻子", py: "bí zi", cue: "matchNose", clue: "橙皮有清香。", icon: "👃" },
  { id: "tongue", name: "舌头", py: "shé tou", cue: "matchTongue", clue: "香蕉是甜的。", icon: "👅" },
  { id: "skin", name: "皮肤", py: "pí fū", cue: "matchSkin", clue: "海绵是软的。", icon: "✋" }
] as const;
const senseName = (item: typeof matches[number]) => `<span aria-hidden="true">${item.icon}</span> ${ruby(item.name, item.py)}`;
const clues = [matches[1], matches[4], matches[0], matches[2], matches[3]];
export {clips, matches, clues};
export function senseLab(): Course {
  let heard = false, caption = false, found = false;
  let saw = false, pressed = false, scent = false, taste = false;
  let paired = 0;
  let lastAction = "";
  return {
    clips,
    stages: [
      { tab: "听一听", heading: "这是什么声音？", instruction: "先听神秘声音，再选它来自哪里。", cue: "listen", advance: "去摸一摸" },
      { tab: "摸和看", heading: "这块海绵是什么样？", instruction: "看一眼，再按一下，留意松开后的变化。", cue: "pressLook", advance: "闻和尝" },
      { tab: "闻和尝", heading: "香气和甜味是怎么发现的？", instruction: "点两张图，听同学的观察。只尝大人确认能吃、准备好的食物。", cue: "smellTaste", advance: "找朋友" },
      { tab: "配一配", heading: "给发现找个感官朋友", instruction: "听一条发现，点帮助我们发现它的感官。", cue: "matchEye", advance: "记下发现" },
      { tab: "", heading: "五种感官都有本领", instruction: "到校园里看看树叶、听听鸟叫，再说说你发现了什么。", cue: "finish", advance: "再试一次" }
    ],
    frame(step) {
      if (step === 0) {
        const sound = found ? specimens(pictureCard("bell", "发出声音的小铃", { alt: "木柄黄铜铃" })) :
          `<div class="listening-station"><button type="button" class="listen-disc" data-choice="play"><svg class="icon" aria-hidden="true"><use href="#speaker"/></svg><span>${heard ? "再听一次" : "听神秘声音"}</span></button></div>`;
        const clue = caption ? `<p class="field-note">${clips.chime}</p>` : "";
        const answers = heard && !found ? options(option("ring", ruby("铃声","líng shēng")), option("talk", ruby("说话声","shuō huà shēng"))) : "";
        return { html: sound + (found ? "" : options(option("caption", "看声音线索", caption))) + clue + answers, ready: found,
          heading: found ? "听出来了，是铃声" : undefined, instruction: found ? "耳朵帮你找到了小铃。接下来去摸一摸海绵。" : undefined };
      }
      if (step === 1) return { html: `<div class="sponge-demo ${lastAction === "press" ? "squeezed" : ""}">${specimens(pictureCard("sponge","蓝色海绵",{alt:"一块有很多小孔的海绵"}))}</div>` +
        options(option("color", "看颜色" + (saw ? " ✓" : ""), saw), option("press", "按一按" + (pressed ? " ✓" : ""), pressed)), ready: saw && pressed };
      if (step === 2) return { html: specimens(
        pictureCard("orange", ruby("闻橙皮","wén chéng pí"), { choice: "scent", selected: scent }),
        pictureCard("banana", ruby("尝香蕉","cháng xiāng jiāo"), { choice: "taste", selected: taste })), ready: scent && taste };
      if (step === 3 && paired < matches.length) {
        const target = clues[paired];
        return { html: `<div class="clue-card"><small>第 ${paired + 1} 条发现 · 共 5 条</small><p>${target.clue}</p></div>` +
          options(...matches.map(item => option(item.id, senseName(item)))), ready: false, cue: target.cue };
      }
      const summary = matches.map(item => `<li><span>${senseName(item)}</span>${item.clue}</li>`).join("");
      return { html: `<ul class="sense-findings">${summary}</ul>`, ready: true,
        heading: step === 3 ? "五条发现都找到了朋友" : undefined,
        instruction: step === 3 ? "看一眼自己的配对，再点「记下发现」。" : undefined };
    },
    choose(step, choice) {
      if (step === 0 && !found) {
        if (choice === "play" || choice === "caption") {
          heard = true;
          caption = choice === "caption";
          return { cues: choice === "play" ? ["chime","whichSound"] : ["whichSound"], note: "选出声音来自哪里。" };
        }
        if (heard && (choice === "ring" || choice === "talk")) {
          found = choice === "ring";
          return found ? { cues: ["bellFound"], note: "耳朵听到了铃声。" } : { cues: ["wrongSound"], note: "再听一次，也可以看声音线索。" };
        }
      }
      if (step === 1 && (choice === "color" || choice === "press")) {
        lastAction = choice;
        if (choice === "color") saw = true;
        else pressed = true;
        const cue = choice === "color" ? "blue" : "soft";
        return { cues: [cue], note: clips[cue] };
      }
      if (step === 2 && (choice === "scent" || choice === "taste")) {
        if (choice === "scent") scent = true;
        else taste = true;
        const cue = choice === "scent" ? "orangeScent" : "bananaTaste";
        return { cues: [cue], note: clips[cue] };
      }
      if (step === 3 && paired < matches.length && matches.some(item => item.id === choice)) {
        const current = clues[paired];
        if (choice !== current.id) return { cues: ["retryMatch",current.cue], note: "再听听这条发现，换一个试试。" };
        paired++;
        const upcoming = clues[paired];
        return { cues: [upcoming?.cue ?? "matched"], note: upcoming ? `找对了！再听一条。${upcoming.clue}` : "五种感官都配好了。" };
      }
    }
  };
}
