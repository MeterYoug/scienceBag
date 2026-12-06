import clips from "../../../content/daxiang/grade-1-first-term/fruit-share-voice.json";
import { ruby } from "../../dom";
import { fruitChoices, fruits, isFruit, option, options, photo, pictureCard, specimens, type Course, type Fruit } from "./activity";
import { fruitExtensions } from "./platter";

const methods = {
  Look: ruby("看一看","kàn yi kàn"), Touch: ruby("摸一摸","mō yi mō"),
  Smell: ruby("闻一闻","wén yi wén"), Taste: ruby("听品尝记录","tīng pǐn cháng jì lù")
};
type Method = keyof typeof methods;
const riddles = { apple: { answer: "banana", cue: "riddleBanana", clue: "长长的，弯弯的，有可以剥下来的黄色外皮。" },
  banana: { answer: "orange", cue: "riddleOrange", clue: "圆圆的，橙色的皮上有小凹点，里面的果肉一瓣一瓣。" },
  orange: { answer: "apple", cue: "riddleApple", clue: "有红色外皮，浅色果肉，中间的果核里藏着种子。" } } as const;
export function fruitShare(): Course {
  let fruit: Fruit = "apple";
  let picked = false, solved = false;
  const collected = new Set<Method>();
  const extensions = fruitExtensions();
  const recordCues = () => [`${fruit}Intro` as const, ...Array.from(collected, key => `${fruit}${key}` as const)];
  return {
    clips,
    stages: [
      { tab: "选水果", heading: "你想介绍哪种水果？", instruction: "选一种，放到你的观察桌上。", cue: "choose", advance: "去观察" },
      { tab: "观察", heading: "为水果收集线索", instruction: "选至少三种方法。点「听品尝记录」可以听同学说味道。", cue: "observe", advance: "猜水果" },
      { tab: "猜水果", heading: "同学说的是哪种水果？", instruction: "听谜面，把几条线索放在一起想。", cue: "riddleBanana", advance: "做分享卡" },
      { tab: "分享", heading: "轮到你介绍啦", instruction: "用观察卡讲给身边的人听，也可以先听一遍。", cue: "share", advance: "我分享好了" },
      { tab: "", heading: "我的水果分享卡完成啦", instruction: "请大人准备水果片，用不同颜色和形状摆一盘。", cue: "finish", advance: "换个水果再玩" }
    ],
    frame(step) {
      if (step === 0) return { html: fruitChoices(picked ? fruit : undefined), ready: picked };
      if (step === 1) {
        const buttons = (Object.keys(methods) as Method[]).map(key =>
          option(key, methods[key] + (collected.has(key) ? " ✓" : ""), collected.has(key)));
        return { html: specimens(pictureCard(fruit, fruits[fruit].label)) + options(...buttons) +
          `<p class="field-count">已经收集 ${collected.size} 条线索</p>`, ready: collected.size >= 3 };
      }
      if (step === 2) return { html: `<div class="clue-card"><small>听同学说</small><p>${riddles[fruit].clue}</p></div>` +
        fruitChoices(solved ? riddles[fruit].answer : undefined), ready: solved, cue: riddles[fruit].cue };
      if (step === 3) {
        const lines = recordCues().map(cue => `<li>${clips[cue]}</li>`).join("");
        return { html: `<div class="sharing-card">${photo(fruit, fruits[fruit].name)}<h3>${fruits[fruit].name}观察卡</h3><ul>${lines}</ul></div>` +
          options(option("read", "听我的分享卡")), ready: true };
      }
      return { html: extensions.html() +
        `<p class="field-note">我介绍了${fruits[fruit].name}，分享了 ${collected.size} 条观察线索。</p>`, ready: true };
    },
    choose(step, choice) {
      if (step === 0 && isFruit(choice)) {
        fruit = choice;
        picked = true;
        return { cues: [`${fruit}Intro`], note: `我选了${fruits[fruit].name}。` };
      }
      if (step === 1 && Object.hasOwn(methods, choice)) {
        const method = choice as Method;
        collected.add(method);
        const cue = `${fruit}${method}` as const;
        return { cues: [cue], note: clips[cue] };
      }
      if (step === 2 && isFruit(choice)) {
        solved = choice === riddles[fruit].answer;
        return solved ? { cues: ["solved"], note: `猜对了，是${fruits[choice].name}！` } :
          { cues: ["retryRiddle", riddles[fruit].cue], note: "再听听，哪种水果符合这些线索？" };
      }
      if (step === 3 && choice === "read") return { cues: recordCues(), note: "这是你自己收集的线索。" };
      if (step === 4) return extensions.choose(choice);
    }
  };
}
