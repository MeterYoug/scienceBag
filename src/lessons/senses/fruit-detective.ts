import clips from "../../../content/daxiang/grade-1-first-term/fruit-detective-voice.json";
import { ruby } from "../../dom";
import { option, options, pictureCard, specimens, type Course } from "./activity";

const methods = { look: ["看一看", "kàn yi kàn"], smell: ["闻一闻", "wén yi wén"], touch: ["摸一摸", "mō yi mō"] } as const;
type Method = keyof typeof methods;
function apples(selectable = false, selected = ""): string {
  return specimens(
    pictureCard("apple", "左边这只", { choice: selectable ? "left" : undefined, selected: selected === "left", alt: "左边红色的样品" }),
    pictureCard("model-apple", "右边这只", { choice: selectable ? "right" : undefined, selected: selected === "right", alt: "右边红色的样品" })
  );
}
function opened(): string {
  return specimens(pictureCard("cut-apple", "左边有果肉和种子", { alt: "真的苹果切开后露出浅色的果肉和棕色种子" }),
    pictureCard("open-model", "右边是空心模型", { alt: "打开的红色塑料壳" }));
}
export function fruitDetective(): Course {
  let guess = "";
  const seen = new Set<Method>();
  let verified = false;
  let explained = false;
  return {
    clips,
    stages: [
      { tab: "先猜", heading: "哪一只是真苹果？", instruction: "点你猜的那一只，再去找线索。", cue: "predict", advance: "找线索" },
      { tab: "观察", heading: "两只苹果哪里不同？", instruction: "点三种方法，听两只苹果的观察记录。", cue: "explore", advance: "去验证" },
      { tab: "验证", heading: "哪一只里面有果肉？", instruction: "选一只，再看老师打开后的样子。", cue: "verify", advance: "说理由" },
      { tab: "说理由", heading: "什么能说明它是真的？", instruction: "看一看打开的样品，选一条证据。", cue: "evidence", advance: "记下发现" },
      { tab: "", heading: "我会用证据辨真假", instruction: "试试把这个方法用在鲜花和布花上。", cue: "finish", advance: "再试一次" }
    ],
    frame(step) {
      if (step === 0) return { html: apples(true, guess), ready: !!guess };
      if (step === 1) {
        const buttons = (Object.keys(methods) as Method[]).map(id => option(id, ruby(methods[id][0], methods[id][1]) + (seen.has(id) ? " ✓" : ""), seen.has(id)));
        return { html: apples() + options(...buttons), ready: seen.size === 3 };
      }
      if (step === 2) return verified
        ? { html: opened(), ready: true, heading: "里面的样子不一样", instruction: "把果肉和空壳放在一起比一比，再点「说理由」。" }
        : { html: apples(true), ready: false };
      if (step === 3) return { html: opened() + options(option("red", "它是红色的"), option("flesh", "里面有果肉和种子", explained)), ready: explained };
      const reflection = guess === "left" ? "我的猜想和打开后看到的一样。" : "打开以后，我改变了最初的想法。";
      return { html: opened() + `<p class="field-note">${reflection}</p>`, ready: true };
    },
    choose(step, choice) {
      if (step === 0 && (choice === "left" || choice === "right")) {
        guess = choice;
        const cue = choice === "left" ? "guessLeft" : "guessRight";
        return { cues: [cue], note: clips[cue] };
      }
      if (step === 1 && (choice === "look" || choice === "smell" || choice === "touch")) {
        seen.add(choice);
        return { cues: [choice], note: clips[choice] };
      }
      if (step === 2 && !verified && (choice === "left" || choice === "right")) {
        verified = choice === "left";
        return verified ? { cues: ["inside"], note: "左边是真苹果，右边是模型。" } : { cues: ["retryFruit"], note: "还可以换一只，再试试。" };
      }
      if (step === 3 && (choice === "red" || choice === "flesh")) {
        explained = choice === "flesh";
        return explained ? { cues: ["proved"], note: "我看到了果肉和种子。" } : { cues: ["retryEvidence"], note: "两只都是红色，再看看里面。" };
      }
    }
  };
}
