import clips from "../../../content/daxiang/grade-1-first-term/fruit-detective-voice.json";
import {byId} from "../../dom";
import {bindPinyinSwitch} from "../../pinyin";
import {completeDaxiangLesson, progressKeys} from "../../progress";
import {createVoice} from "../../voice";
import {createLabAudio} from "../../lab3d/audio";
import {annotateReadings, createCelebration, createNotes, floatingWord, reading} from "../../lab3d/hud";
import {masses, samples, type Sample} from "./fruit-detective-models";
import {createFruitScene, type Experiment, type Method} from "./fruit-detective-scene";

const assetRoot = "../assets/daxiang/grade-1-first-term/";
const observations = {
  weigh: ["轻重", "qīng zhòng", "样品 A 沉甸甸，样品 B 轻飘飘。"],
  look: ["外观", "wài guān", "两只都是红色，形状也很像。"],
  smell: ["气味", "qì wèi", "样品 A 有淡淡果香，样品 B 没闻到果香。"],
  touch: ["手感", "shǒu gǎn", "样品 A 有果皮小坑，样品 B 有一圈接缝。"]
} as const;
const captions = {
  weigh: [["沉甸甸", "chén diàn diàn"], ["轻飘飘", "qīng piāo piāo"]],
  look: [["颜色形状很像", "yán sè xíng zhuàng hěn xiàng"]],
  smell: [["淡淡果香", "dàn dàn guǒ xiāng"], ["没有果香", "méi yǒu guǒ xiāng"]],
  touch: [["果皮小坑", "guǒ pí xiǎo kēng"], ["一圈接缝", "yì quān jiē fèng"]]
} as const;
type Cue = keyof typeof clips;

export function mountFruitDetective() {
  annotateReadings();
  bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle"));
  const voice = createVoice(assetRoot + "fruit-detective/", clips);
  const mute = byId<HTMLButtonElement>("mute-voice");
  const sound = createLabAudio(mute);
  const notes = createNotes(), modal = createCelebration();
  const dialog = byId<HTMLDialogElement>("reason-dialog");
  const advance = byId<HTMLButtonElement>("advance");
  const demo = byId<HTMLButtonElement>("demo");
  const turnControls = byId("turn-controls");
  const flat = byId("flat"), floats = byId("float-layer");
  const methodButtons = document.querySelectorAll<HTMLButtonElement>("[data-method]");
  const wordButtons = document.querySelectorAll<HTMLButtonElement>("[data-word]");
  const answers = document.querySelectorAll<HTMLButtonElement>("[data-evidence]");
  const state: Experiment = {phase: "predict", guess: null, changingGuess: false, opened: false, ghost: false, pan: {real: -1, model: -1}};
  const found = new Set<Method>();
  let firstGuess: Sample | null = null, guidance = "", flatResult = "";
  let currentPrompt: Cue[] = ["predict"];
  let demoRunning = false, demoTimer = 0, tapTimer = 0;
  let restoreRun: (() => void) | undefined;
  let scene: ReturnType<typeof createFruitScene> = null;
  const coreReady = () => found.has("look") && found.has("smell") && found.has("touch");
  const isFlat = () => !flat.hidden;
  const engage = () => { state.ghost = false; };

  function setPrompt(ids: Cue[], playImmediately = true) {
    currentPrompt = ids;
    voice.setPrompt(ids, playImmediately);
    byId("dialog-copy").textContent = ids.map(id => clips[id]).join("");
  }
  function prompt(...ids: Cue[]) { setPrompt(ids); }
  function guide(text: string) {
    guidance = text;
    byId("guide-text").textContent = text;
    byId("live").textContent = text;
  }
  function flatView() {
    if (!isFlat()) return;
    for (const button of flat.querySelectorAll<HTMLButtonElement>("[data-flat]")) {
      const id = button.dataset.flat as Sample, real = id === "real";
      const file = state.opened ? real ? "cut-apple" : "open-model" : real ? "apple" : "model-apple";
      const img = button.querySelector("img")!;
      if (img.dataset.sample !== file) {
        img.dataset.sample = file;
        img.src = assetRoot + "senses/" + file + ".webp";
        img.alt = state.opened ? real ? "左边的切面有浅色果肉和棕色种子" : "右边是打开的中空塑料壳" : real ? "左边红色样品 A" : "右边红色样品 B";
      }
      const pan = state.pan[id];
      button.querySelector("small")!.textContent = pan >= 0 ? (pan ? "右盘" : "左盘") + " · " + masses[id] + " 克"
        : state.phase === "explore" && state.guess === id ? "⚑ 我猜是真的" : "";
    }
    byId("flat-balance").textContent = state.pan.real >= 0 && state.pan.model >= 0 ? (state.pan.real ? "右盘" : "左盘") + "下沉" : "";
    byId("flat-observation").textContent = flatResult || guidance;
  }
  function availability(active: boolean) {
    document.body.dataset.renderer = active ? "3d" : "flat";
    flat.hidden = active;
    turnControls.hidden = !active || !state.opened;
    floats.replaceChildren();
    if (!active) { engage(); flatView(); }
  }
  function draw() {
    const exploring = state.phase === "explore";
    document.body.dataset.phase = state.phase;
    document.body.dataset.opened = String(state.opened);
    const choosing = state.phase === "predict" || state.changingGuess || state.phase === "verify" && !state.opened;
    byId("picks").hidden = !choosing;
    turnControls.hidden = !state.opened || isFlat();
    byId("methods").hidden = !exploring || state.changingGuess;
    byId("change-guess").hidden = !exploring || state.changingGuess;
    methodButtons.forEach(btn => btn.setAttribute("aria-pressed", String(found.has(btn.dataset.method as Method))));
    byId("guide-count").textContent = state.phase === "predict" ? "猜一猜" : exploring ? "线索 " + found.size + " 条"
      : state.phase === "verify" ? "看里面" : state.phase === "finish" ? "已完成" : "说理由";
    const ready = exploring && coreReady() && !state.changingGuess;
    advance.hidden = !(ready || state.opened);
    advance.classList.toggle("ready", ready);
    advance.innerHTML = state.phase === "finish" ? reading("看我的发现", "kàn wǒ de fā xiàn")
      : state.opened ? reading("去说理由", "qù shuō lǐ yóu") + " →" : reading("打开看里面", "dǎ kāi kàn lǐ miàn") + " →";
    flatView();
  }
  function focusNext(selector: string) {
    if (!demoRunning && (document.activeElement === document.body || document.activeElement?.closest("[hidden]"))) {
      document.querySelector<HTMLElement>(selector)?.focus({preventScroll: true});
    }
  }
  function annotate(id: Sample, text: string, py: string, tone = "") {
    const current = scene;
    if (current && !isFlat()) floatingWord(floats, text, py, () => current.anchor(id), tone);
  }
  function chooseGuess(id: Sample) {
    const first = firstGuess === null;
    firstGuess ??= id;
    state.guess = id; state.phase = "explore"; state.changingGuess = false;
    state.ghost = first && !demoRunning && !isFlat();
    const side = id === "real" ? "左边" : "右边";
    notes.put("guess", "猜想", "cāi xiǎng", "我猜" + side + "这只是真的。");
    annotate(id, "我猜它", "wǒ cāi tā", "good");
    guide(isFlat() ? "选一种方法，比较两只苹果。" : "把苹果拖上天平，或点下面的方法找线索。");
    flatResult = "";
    draw();
    prompt(id === "real" ? "guessLeft" : "guessRight", "explore");
    focusNext("[data-method]");
  }
  function record(method: Method, single?: Sample) {
    if (state.phase !== "explore" || state.changingGuess) return;
    engage();
    // The recorded comparisons call A the left apple and B the right apple.
    // Restore that order if a child placed B on the scale to the left of A.
    if (method !== "weigh" && state.pan.model >= 0 && (state.pan.real < 0 || state.pan.model < state.pan.real)) {
      state.pan.real = state.pan.model = -1;
    }
    found.add(method);
    const [title, py, detail] = observations[method];
    notes.put(method, title, py, detail);
    flatResult = detail;
    guide(coreReady() ? found.size === 4 ? "四条线索集齐了！打开看里面吧。" : "看、闻、摸都试过了，可以打开看里面。" : detail);
    floats.replaceChildren();
    captions[method].forEach(([text, pinyin], i) => {
      if (!single || single === samples[i]) annotate(samples[i], text, pinyin, i ? "cool" : "good");
    });
    scene?.effect(method, single);
    draw();
    clearTimeout(tapTimer);
    if (method === "touch") {
      sound(single === "model" ? "shell" : "fruit");
      if (!single) tapTimer = window.setTimeout(() => sound("shell"), 290);
    } else if (method === "smell") sound("breeze");
    else if (method === "weigh") sound("balance");
    prompt(method === "weigh" ? "explore" : method);
  }
  function place(id: Sample, pan: number) {
    if (state.phase !== "explore" || state.changingGuess) return;
    const other = id === "real" ? "model" : "real";
    if (pan >= 0 && state.pan[other] === pan) state.pan[other] = 1 - pan;
    state.pan[id] = pan;
    sound("drop");
    if (state.pan.real >= 0 && state.pan.model >= 0) record("weigh");
    else {
      guide(pan >= 0 ? "再把另一只苹果放到另一边的盘里。" : "苹果回到观察位，再试试其他方法。");
      draw();
    }
  }
  function method(id: Method) {
    if (state.phase !== "explore" || state.changingGuess) return;
    if (id === "weigh") {
      state.pan.real = 0; state.pan.model = 1;
      sound("drop");
    }
    record(id);
  }
  function verify() {
    if (!coreReady() || state.phase !== "explore") return;
    clearTimeout(tapTimer); scene?.cancelDrag(); scene?.clearEffects(); floats.replaceChildren();
    state.ghost = state.changingGuess = false; state.phase = "verify";
    state.pan.real = state.pan.model = -1;
    flatResult = "";
    guide("哪一只里面有果肉和果核？选一只。");
    draw(); prompt("verify"); focusNext("[data-pick]");
  }
  function pick(id: Sample | "lens") {
    if (id === "lens") { method("look"); return; }
    if (state.phase === "predict" || state.changingGuess) { chooseGuess(id); return; }
    if (state.phase === "explore") { record("touch", id); return; }
    if (state.opened) {
      scene?.rotate(id);
      flatResult = id === "real" ? "左边能看到果肉和种子。" : "右边是带卡扣的塑料空壳。";
      flatView();
      return;
    }
    if (state.phase !== "verify") return;
    if (id === "model") {
      scene?.wrong(); sound("retry");
      guide("右边摸到了一圈接缝，再想想，选另一只试试。");
      annotate(id, "再想想", "zài xiǎng xiang", "cool");
      flatResult = ""; draw(); prompt("retryFruit"); return;
    }
    state.opened = true;
    sound("cut"); floats.replaceChildren();
    notes.put("inside", "内部证据", "nèi bù zhèng jù", "左边有果肉和种子，右边是中空塑料壳。");
    guide("左边有果肉和种子，右边是空壳。你会怎样说明？");
    flatResult = "左边有果肉和种子，右边是中空塑料壳。";
    draw(); prompt("inside"); focusNext("#advance");
  }
  function openReason() {
    if (!state.opened) return;
    byId("replay").hidden = byId("return-catalog").hidden = demoRunning;
    if (state.phase !== "finish") {
      state.phase = "evidence";
      byId("reason-title").innerHTML = reading("用证据说理由", "yòng zhèng jù shuō lǐ yóu");
      byId("reason-badge").textContent = "内部证据";
      byId("evidence-feedback").textContent = "";
      answers.forEach(btn => btn.classList.remove("wrong"));
      prompt("evidence");
    }
    draw(); modal.show(); byId("reason-title").focus({preventScroll: true});
  }
  function renderResult() {
    answers[0].classList.remove("wrong");
    answers[1].classList.add("correct");
    answers.forEach(btn => btn.disabled = true);
    byId("evidence-feedback").textContent = "里面有果肉和种子，这就是证据。";
    byId("reason-title").innerHTML = reading("我会用证据辨真假", "wǒ huì yòng zhèng jù biàn zhēn jiǎ");
    byId("reason-badge").textContent = demoRunning ? "演示完成" : "实验完成";
    let comparison = firstGuess === "real" ? "我的猜想和打开后看到的一样。" : "打开以后，我改变了最初的想法。";
    if (state.guess !== firstGuess) {
      const beforeOpening = firstGuess === "real" ? "我先猜左边，后来改猜右边。" : "我先猜右边，后来改猜左边。";
      comparison = beforeOpening + "打开后，我看见左边有果肉和种子。";
    }
    byId("comparison").textContent = comparison;
    byId("reflection").hidden = false;
    byId("replay").hidden = byId("return-catalog").hidden = demoRunning;
    const next = document.getElementById("next-lesson");
    if (next) next.hidden = demoRunning;
  }
  function answer(correct: boolean) {
    if (state.phase !== "evidence") return;
    if (!correct) {
      answers[0].classList.add("wrong");
      byId("evidence-feedback").textContent = "两只都是红色。再看看，打开后有什么不同？";
      sound("retry"); prompt("retryEvidence"); return;
    }
    state.phase = "finish";
    renderResult();
    guide(demoRunning ? "演示看完了，回到自己的实验吧。" : "实验完成，再看一眼你的发现吧。");
    draw(); prompt("proved", "finish"); sound("success"); modal.celebrate();
    byId("reason-title").focus({preventScroll: true});
    const lesson = document.body.dataset.lesson;
    if (!demoRunning && lesson === "dx-g1a-1-1") void completeDaxiangLesson(lesson, progressKeys.daxiang);
  }
  function stopDemo() {
    clearTimeout(demoTimer);
    demoRunning = false;
    demo.setAttribute("aria-pressed", "false"); demo.setAttribute("aria-label", "演示");
    byId("demo-icon").textContent = "▶"; demo.querySelector(".tool-name")!.textContent = "演示";
    byId("inspect-again").textContent = "再看切面";
  }
  function interruptDemo() {
    if (!restoreRun) return;
    const restore = restoreRun;
    reset(false);
    restore();
  }
  function reset(speak = true) {
    restoreRun = undefined;
    stopDemo(); clearTimeout(tapTimer); voice.stop(); scene?.cancelDrag();
    state.phase = "predict"; state.guess = firstGuess = null;
    state.opened = state.changingGuess = state.ghost = false;
    state.pan.real = state.pan.model = -1;
    found.clear(); notes.clear(); scene?.reset(); modal.hide(); floats.replaceChildren();
    byId("reflection").hidden = byId("replay").hidden = byId("return-catalog").hidden = true;
    const next = document.getElementById("next-lesson");
    if (next) next.hidden = true;
    answers.forEach(btn => { btn.disabled = false; btn.classList.remove("correct", "wrong"); });
    wordButtons.forEach(btn => btn.setAttribute("aria-pressed", "false"));
    byId("word-meaning").hidden = true;
    byId<HTMLDetailsElement>("dialog-text").open = false;
    flatResult = ""; guide("先猜一猜，哪一只是真苹果？");
    draw();
    setPrompt(["predict"], speak);
  }
  function startDemo() {
    const saved = {state: {...state, pan: {...state.pan}}, firstGuess, guidance, flatResult, prompt: currentPrompt, found: [...found]};
    const restoreNotes = notes.snapshot();
    reset(false); demoRunning = true;
    restoreRun = () => {
      Object.assign(state, saved.state);
      firstGuess = saved.firstGuess; flatResult = saved.flatResult;
      for (const method of saved.found) found.add(method);
      restoreNotes();
      guide(saved.guidance); setPrompt(saved.prompt, false);
      if (state.phase === "finish") renderResult();
      draw();
    };
    demo.setAttribute("aria-pressed", "true"); demo.setAttribute("aria-label", "停止演示");
    byId("demo-icon").textContent = "■"; demo.querySelector(".tool-name")!.textContent = "停止";
    byId("inspect-again").textContent = "回到我的实验";
    guide("正在演示。点「停止」可以回到自己的实验。");
    const steps: [number, () => void][] = [
      [820, () => chooseGuess("real")], [2200, () => method("weigh")], [2200, () => method("look")],
      [3100, () => method("smell")], [2300, () => method("touch")], [2350, verify],
      [2050, () => pick("real")], [2700, openReason], [3000, () => answer(true)]
    ];
    function schedule(i: number) {
      if (!demoRunning || !steps[i]) return;
      const [delay, run] = steps[i];
      function ready(){
        if(!demoRunning)return;
        if(byId("play-voice").hasAttribute("data-speaking")){
          demoTimer=window.setTimeout(ready,150);
          return;
        }
        run();schedule(i+1);
      }
      demoTimer=window.setTimeout(ready,delay);
    }
    schedule(0);
  }
  function reclaim(event: Event) {
    if (event.target instanceof Element && !event.target.closest("#demo, #reason-dialog")) {
      engage();
      interruptDemo();
    }
  }
  document.addEventListener("pointerdown", reclaim, true);
  document.addEventListener("keydown", reclaim, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden) interruptDemo(); });
  demo.onclick = () => demoRunning ? interruptDemo() : startDemo();
  byId("reset").onclick = () => reset();
  byId("replay").onclick = () => { reset(); focusNext("[data-pick]"); };
  byId("change-guess").onclick = () => {
    if (state.phase !== "explore") return;
    state.changingGuess = true; engage(); scene?.cancelDrag(); flatResult = "";
    if (matchMedia("(max-width:880px)").matches) notes.collapse(true);
    guide("还可以改猜。你现在猜哪一只是真的？"); draw(); prompt("predict"); focusNext("[data-pick]");
  };
  document.querySelectorAll<HTMLButtonElement>("[data-pick],[data-flat]").forEach(btn =>
    btn.onclick = () => pick((btn.dataset.pick ?? btn.dataset.flat) as Sample));
  turnControls.querySelectorAll<HTMLButtonElement>("[data-turn]").forEach(btn =>
    btn.onclick = () => pick(btn.dataset.turn as Sample));
  methodButtons.forEach(btn => btn.onclick = () => method(btn.dataset.method as Method));
  advance.onclick = () => state.opened ? openReason() : verify();
  answers.forEach(btn => btn.onclick = () => answer(btn.dataset.evidence === "flesh"));
  byId("inspect-again").onclick = () => demoRunning ? interruptDemo() : modal.hide();
  dialog.addEventListener("close", () => {
    if (demoRunning) { interruptDemo(); return; }
    if (!dialog.open && state.phase === "evidence") { state.phase = "verify"; draw(); prompt("inside"); }
  });
  byId("dialog-listen").onclick = () => byId("play-voice").click();
  byId("dialog-mute").onclick = () => mute.click();
  mute.addEventListener("click", () => {
    const muted = mute.getAttribute("aria-pressed") === "true";
    byId("dialog-mute").textContent = muted ? "取消静音" : "静音";
    byId<HTMLButtonElement>("dialog-listen").disabled = muted;
  });
  const audioMessage = byId("audio-message");
  new MutationObserver(() => {
    if (dialog.open && !audioMessage.hidden && !byId("transcript").hidden) byId<HTMLDetailsElement>("dialog-text").open = true;
  }).observe(audioMessage, {attributes: true, childList: true});
  wordButtons.forEach(btn => btn.onclick = () => {
    const cue = btn.dataset.word as "wordModel" | "wordEvidence";
    const meaning = byId("word-meaning");
    wordButtons.forEach(word => word.setAttribute("aria-pressed", String(word === btn)));
    meaning.textContent = clips[cue]; meaning.hidden = false; voice.explain(cue);
  });
  scene = createFruitScene(state, {availability, engage, tap: pick, drop: place});
  availability(!!scene);
  reset(false);
}
