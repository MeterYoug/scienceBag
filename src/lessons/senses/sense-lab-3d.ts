import {byId} from "../../dom";
import {bindPinyinSwitch} from "../../pinyin";
import {completeDaxiangLesson, daxiangVolumes} from "../../progress";
import {createVoice} from "../../voice";
import {createLabAudio, type Sound} from "../../lab3d/audio";
import {annotateReadings, createCelebration, createNotes, floatingWord, reading} from "../../lab3d/hud";
import {reducedMotion} from "../../lab3d/stage";
import {clips, clues, matches} from "./sense-lab";
import type {Sense} from "./sense-lab-models";
import {createSenseScene, isActiveProp, propFor, type Item, type Prop, type SenseExperiment} from "./sense-lab-scene";

type Cue = keyof typeof clips;
const assetRoot = "../assets/daxiang/grade-1-first-term/";
const progressKeys = {daxiangAutumn: daxiangVolumes.autumn.progress};
const stationNames = {listen: "听一听", sponge: "摸和看", smellTaste: "闻和尝", match: "配一配", finish: "我的发现"};
const observations: Record<Sense, {cue: Cue; word: string; py: string; sound: Sound}> = {
  ear: {cue: "bellFound", word: "小铃响了", py: "xiǎo líng xiǎng le", sound: "bell"},
  eye: {cue: "blue", word: "蓝色的", py: "lán sè de", sound: "pop"},
  skin: {cue: "soft", word: "软软的", py: "ruǎn ruǎn de", sound: "squeeze"},
  nose: {cue: "orangeScent", word: "有清香", py: "yǒu qīng xiāng", sound: "breeze"},
  tongue: {cue: "bananaTaste", word: "甜甜的", py: "tián tián de", sound: "pop"}
};
const actionSense = {lookColor: "eye", pressSponge: "skin", smellOrange: "nose", tasteBanana: "tongue"} as const;
const nextLabel = {
  listen: ["去摸一摸", "qù mō yi mō"], sponge: ["去闻和尝", "qù wén hé cháng"],
  smellTaste: ["找感官朋友", "zhǎo gǎn guān péng you"], finish: ["查看五感总结", "chá kàn wǔ gǎn zǒng jié"]
} as const;
const senseInfo = (id: Sense) => matches.find(s => s.id === id)!;
function senseName(s: typeof matches[number]) {
  return `<span aria-hidden="true">${s.icon}</span><span>${reading(s.name, s.py)}</span>`;
}

export function mountSenseLab() {
  annotateReadings();
  bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle"));
  const voice = createVoice(assetRoot + "sense-lab/", clips);
  const mute = byId<HTMLButtonElement>("mute-voice"), play = byId<HTMLButtonElement>("play-voice");
  const sound = createLabAudio(mute), notes = createNotes();
  const dialog = byId<HTMLDialogElement>("summary-dialog"), modal = createCelebration(dialog);
  const flat = byId("flat"), floats = byId("float-layer"), dock = byId("dock");
  const demo = byId<HTMLButtonElement>("demo"), advance = byId<HTMLButtonElement>("advance");
  const wordButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-word]")];
  const flatButtons = [...flat.querySelectorAll<HTMLButtonElement>("[data-flat]")];
  const buttons = new Map([...dock.querySelectorAll<HTMLButtonElement>("[data-act]")].map(b => [b.dataset.act!, b]));
  const matchControls = byId("match-controls");
  matchControls.innerHTML = matches.map(s => `<button type="button" data-match="${s.id}">${senseName(s)}</button>`).join("");
  document.querySelector(".stamps")!.innerHTML = (["ear", "eye", "skin", "nose", "tongue"] as const).map(senseInfo)
    .map(s => `<span class="stamp" data-stamp="${s.id}">${senseName(s)}</span>`).join("");
  byId("summary-list").innerHTML = matches.map(s => `<li data-sense="${s.id}"><b>${senseName(s)}</b><span>${s.clue}</span></li>`).join("");

  const state: SenseExperiment = {phase: "listen", found: new Set(), paired: new Set(), ghost: true};
  let heard = false, caption = false, feedback = "", currentPrompt: readonly Cue[] = ["listen"];
  let lastFinding: Sense | null = null;
  let scene: ReturnType<typeof createSenseScene> = null;
  let demoRunning = false, demoTimer = 0, summaryTimer = 0, flatSpringTimer = 0;
  let flatAnimation: Animation | undefined;
  function snapshot() {
    return {phase: state.phase, ghost: state.ghost, found: [...state.found], paired: [...state.paired], heard, caption, feedback, currentPrompt, lastFinding};
  }
  let beforeDemo: ReturnType<typeof snapshot> | null = null;

  function prompt(...ids: Cue[]) {
    currentPrompt = ids;
    voice.setPrompt(ids);
    byId("dialog-copy").textContent = ids.map(id => clips[id]).join("");
  }
  function ready() {
    switch (state.phase) {
      case "listen": return state.found.has("ear");
      case "sponge": return state.found.has("eye") && state.found.has("skin");
      case "smellTaste": return state.found.has("nose") && state.found.has("tongue");
      default: return state.phase === "finish";
    }
  }
  function instruction() {
    if (feedback) return feedback;
    switch (state.phase) {
      case "listen": return ready() ? "耳朵听到了小铃声！" : heard ? "你听到了什么？选一选。" : "听听神秘声音盒里是什么声音。";
      case "sponge": return ready() ? "眼睛看到蓝色，皮肤感到柔软。" : "用放大镜看颜色，再按住海绵，松手试试。";
      case "smellTaste": return ready() ? "五种感官都试过了，给发现找朋友吧！" : "闻一闻橙皮，再用自己的干净小勺尝香蕉。";
      case "match": return "哪个感官帮你有了这条发现？";
      case "finish": return "五种感官都有本领！再点器材，可以重看你的发现。";
    }
  }
  function flatView() {
    if (flat.hidden) return;
    let count = 0;
    for (const btn of flatButtons) {
      const id = btn.dataset.flat as Prop;
      btn.hidden = !isActiveProp(state, id);
      if (btn.hidden) continue;
      count++;
      const hiddenBell = id === "bell" && !state.found.has("ear");
      const img = btn.querySelector("img")!;
      img.hidden = hiddenBell;
      if (!hiddenBell && !img.hasAttribute("src")) img.src = assetRoot + "senses/" + id + ".webp";
      if (id === "bell") {
        btn.querySelector<HTMLElement>(".mystery-box")!.hidden = !hiddenBell;
        btn.querySelector(".item-name")!.textContent = hiddenBell ? "神秘声音盒" : "黄铜小铃";
      }
    }
    flat.querySelector(".flat-samples")!.classList.toggle("single", count === 1);
    byId("flat-station").textContent = stationNames[state.phase];
    const observation = byId("flat-observation");
    const detail = state.phase === "match" ? "点器材，可以重听这条发现。" : lastFinding ? senseInfo(lastFinding).clue : "";
    observation.textContent = detail;
    observation.hidden = !detail;
  }
  function availability(active: boolean) {
    document.body.dataset.renderer = active ? "3d" : "flat";
    flat.hidden = active; floats.replaceChildren(); flatAnimation?.cancel();
    clearTimeout(flatSpringTimer);
    flatView();
  }
  function draw() {
    const {phase, found, paired} = state;
    const opened = found.has("ear"), matching = phase === "match";
    document.body.dataset.phase = phase;
    byId("guide-count").textContent = matching ? `配对 ${paired.size + 1}/5` : `${found.size}/5`;
    byId("guide-text").textContent = byId("live").textContent = instruction();
    byId("label-bell").firstElementChild!.innerHTML = opened ? reading("黄铜小铃", "huáng tóng xiǎo líng") : reading("神秘声音盒", "shén mì shēng yīn hé");
    byId("listen-controls").hidden = phase !== "listen" || opened;
    buttons.get("ringBell")!.hidden = phase !== "listen" || !opened;
    buttons.get("playSound")!.lastElementChild!.innerHTML = heard ? reading("再听一次", "zài tīng yí cì") : reading("听神秘声音", "tīng shén mì shēng yīn");
    buttons.get("showCaption")!.setAttribute("aria-expanded", String(caption));
    buttons.get("guessRing")!.hidden = buttons.get("guessTalk")!.hidden = !heard;
    byId("sponge-controls").hidden = phase !== "sponge";
    byId("food-controls").hidden = phase !== "smellTaste";
    for (const [act, sense] of Object.entries(actionSense)) buttons.get(act)!.setAttribute("aria-pressed", String(found.has(sense)));
    matchControls.hidden = !matching;
    const card = byId("stage-card"), safety = phase === "smellTaste";
    card.hidden = !(phase === "listen" && caption && !opened || safety || matching);
    card.classList.toggle("safety", safety);
    if (!card.hidden) {
      byId("card-title").textContent = matching ? `第 ${paired.size + 1} 条 · 共 5 条` : safety ? "安全提醒" : "声音线索";
      byId("card-text").textContent = matching ? clues[paired.size].clue : safety ? "只尝大人确认能吃、准备好的食物。" : clips.chime;
    }
    advance.hidden = !ready();
    if (!advance.hidden && phase !== "match") {
      const [label, py] = nextLabel[phase];
      advance.innerHTML = reading(label, py) + (phase === "finish" ? "" : " →");
    }
    advance.classList.toggle("ready", !advance.hidden && phase !== "finish");
    flatView();
    if (!demoRunning && document.activeElement?.closest("[hidden]")) {
      [...dock.querySelectorAll("button")].find(b => !b.closest("[hidden]"))?.focus({preventScroll: true});
    }
  }
  function putNote(id: Sense) {
    const sense = senseInfo(id);
    notes.put(id, sense.name, sense.py, sense.clue);
    const note = byId("note-list").firstElementChild as HTMLElement;
    note.dataset.sense = id; note.classList.toggle("paired", state.paired.has(id));
  }
  function floatAt(id: Prop, text: string, py: string, tone = "") {
    if (!flat.hidden || !scene) return;
    const current = scene;
    floatingWord(floats, text, py, () => {
      const p = current.anchor(id);
      return {x: p.x, y: p.y - (id === "banana" ? 47 : 58)};
    }, tone);
  }
  function effect(id: Sense, released = false) {
    if (released) return;
    sound(observations[id].sound);
    if (flat.hidden) { scene?.effect(id); return; }
    const image = flat.querySelector<HTMLElement>(`[data-flat="${propFor[id]}"] img`);
    flatAnimation?.cancel();
    if (image && !reducedMotion.matches) {
      const peak = id === "skin" ? "scale(1.12,.60)" : id === "ear" ? "rotate(-9deg)" : "translateY(-6px)";
      flatAnimation = image.animate([{transform: "none"}, {transform: peak, offset: .42}, {transform: "none"}],
        {duration: 580, easing: "ease-in-out"});
    }
    if (id === "skin") {
      clearTimeout(flatSpringTimer);
      flatSpringTimer = window.setTimeout(() => sound("spring"), 260);
    }
  }
  function discover(id: Sense, released = false) {
    state.ghost = false; feedback = ""; lastFinding = id;
    if (!state.found.has(id)) { state.found.add(id); putNote(id); }
    effect(id, released);
    const {word, py, cue} = observations[id];
    floatAt(propFor[id], word, py, id === "eye" || id === "skin" ? "cool" : "good");
    draw(); prompt(cue);
  }
  function listen(showCaption = false) {
    if (state.phase !== "listen" || state.found.has("ear")) return;
    state.ghost = false; heard = true; feedback = "";
    if (showCaption) caption = !caption;
    else scene?.ring();
    draw();
    if (showCaption) prompt("whichSound");
    else prompt("chime", "whichSound");
  }
  function wrong(button?: HTMLElement) {
    if (button) {
      button.classList.remove("wrong"); void button.offsetWidth; button.classList.add("wrong");
    }
    sound("retry");
  }
  function guess(correct: boolean) {
    if (state.phase !== "listen" || !heard || state.found.has("ear")) return;
    if (correct) { caption = false; sound("pop"); discover("ear"); }
    else {
      wrong(buttons.get("guessTalk")); scene?.wrong();
      feedback = "再听一次，也可以看看声音线索。"; draw(); prompt("wrongSound");
    }
  }
  function cueMatch(released = false) {
    const next = clues[state.paired.size];
    if (!released) { scene?.clearEffects(); clearTimeout(flatSpringTimer); }
    effect(next.id, released); prompt(next.cue);
  }
  function tap(item: Item, released = false) {
    const prop = item === "lens" ? "sponge" : item;
    if (state.phase === "match" && isActiveProp(state, prop)) { cueMatch(released); return; }
    if (item === "bell") {
      if (state.found.has("ear")) { effect("ear"); floatAt("bell", "小铃响了", "xiǎo líng xiǎng le"); }
      else listen();
      return;
    }
    if (!isActiveProp(state, prop)) return;
    const id = {lens: "eye", sponge: "skin", orange: "nose", banana: "tongue"}[item] as Sense;
    if (state.phase === "finish") { effect(id, released); prompt(observations[id].cue); }
    else discover(id, released);
  }
  function showSummary() {
    clearTimeout(summaryTimer);
    byId<HTMLDetailsElement>("dialog-text").open = !byId("transcript").hidden;
    modal.show(); byId("summary-title").focus({preventScroll: true}); modal.celebrate();
  }
  function nextStation() {
    if (!ready()) return;
    if (state.phase === "finish") { prompt("matched", "finish"); showSummary(); return; }
    scene?.clearEffects(); floats.replaceChildren(); feedback = ""; lastFinding = null;
    if (state.phase === "listen") { state.phase = "sponge"; state.ghost = !demoRunning; prompt("pressLook"); }
    else if (state.phase === "sponge") { state.phase = "smellTaste"; state.ghost = false; prompt("smellTaste"); }
    else { state.phase = "match"; cueMatch(); }
    draw();
  }
  function pair(id: Sense, button?: HTMLElement) {
    if (state.phase !== "match") return;
    const expected = clues[state.paired.size];
    if (id !== expected.id) {
      wrong(button); feedback = "再听听这条发现，换一个感官试试。"; draw(); prompt("retryMatch", expected.cue); return;
    }
    matchControls.querySelectorAll(".wrong").forEach(b => b.classList.remove("wrong"));
    state.paired.add(id); feedback = "";
    byId("note-list").querySelector(`[data-sense="${id}"]`)?.classList.add("paired");
    sound("pop"); floatAt(propFor[id], "找对啦！", "zhǎo duì la", "good");
    if (state.paired.size < clues.length) { draw(); cueMatch(); return; }
    state.phase = "finish";
    byId("summary-badge").textContent = demoRunning ? "演示完成" : "五感探索完成";
    const next = document.getElementById("next-lesson");
    if (next) next.hidden = false;
    const lessonId = document.body.dataset.lesson;
    if (!demoRunning && lessonId === "dx-g1a-1-2") void completeDaxiangLesson(lessonId, progressKeys.daxiangAutumn);
    draw(); prompt("matched", "finish"); sound("success");
    summaryTimer = window.setTimeout(() => { showSummary(); setDemo(false); beforeDemo = null; }, reducedMotion.matches ? 0 : 500);
  }
  function setDemo(value: boolean) {
    clearTimeout(demoTimer); demoRunning = value;
    const name = value ? "停止演示" : "演示";
    demo.setAttribute("aria-pressed", String(value)); demo.setAttribute("aria-label", name); demo.title = name;
    byId("demo-icon").textContent = value ? "■" : "▶"; demo.querySelector(".tool-name")!.textContent = value ? "停止" : "演示";
  }
  function reset(speak = true) {
    setDemo(false); clearTimeout(summaryTimer); clearTimeout(flatSpringTimer);
    voice.stop(); flatAnimation?.cancel(); modal.hide(); floats.replaceChildren();
    state.phase = "listen"; state.found.clear(); state.paired.clear(); state.ghost = true;
    heard = caption = false; feedback = ""; currentPrompt = ["listen"]; lastFinding = null;
    notes.clear(); scene?.reset();
    dock.querySelectorAll(".wrong").forEach(b => b.classList.remove("wrong"));
    wordButtons.forEach(b => b.setAttribute("aria-pressed", "false"));
    byId("word-meaning").hidden = true;
    const next = document.getElementById("next-lesson");
    if (next) next.hidden = true;
    draw(); if (speak) prompt("listen");
  }
  function interruptDemo() {
    if (!demoRunning || !beforeDemo) return;
    const saved = beforeDemo;
    beforeDemo = null; reset(false);
    state.phase = saved.phase; state.ghost = saved.ghost;
    for (const id of saved.paired) state.paired.add(id);
    for (const id of saved.found) { state.found.add(id); putNote(id); }
    heard = saved.heard; caption = saved.caption; feedback = saved.feedback; lastFinding = saved.lastFinding;
    scene?.reset(); draw(); prompt(...saved.currentPrompt); voice.stop();
    const next = document.getElementById("next-lesson");
    if (next) next.hidden = state.phase !== "finish";
  }
  function startDemo() {
    beforeDemo = snapshot(); reset(false); setDemo(true); state.ghost = false;
    feedback = "正在演示，点一下即可回到自己的实验。"; draw(); prompt("listen");
    const steps: (() => void)[] = [() => listen(), () => guess(true), nextStation, () => discover("eye"), () => discover("skin"),
      nextStation, () => discover("nose"), () => discover("tongue"), nextStation, ...clues.map(s => () => pair(s.id))];
    function run(index: number) {
      if (!demoRunning || index >= steps.length) return;
      // Let each local recording finish. Muted demonstrations keep their visual pace.
      if (play.hasAttribute("data-speaking")) { demoTimer = window.setTimeout(() => run(index), 150); return; }
      steps[index]();
      if (index + 1 < steps.length) demoTimer = window.setTimeout(() => run(index + 1), 1250);
    }
    demoTimer = window.setTimeout(() => run(0), 650);
  }
  let consumeClick = false, pressedSurface: Element | null = null;
  function reclaim(event: Event) {
    const target = event.target;
    if (event.type === "click") {
      // Losing WebGL under a held finger can retarget its click to a picture
      // that has just appeared below the canvas.
      const crossedSurface = event instanceof MouseEvent && event.detail > 0 && pressedSurface &&
        target instanceof Node && !pressedSurface.contains(target);
      pressedSurface = null;
      if (consumeClick || crossedSurface) {
        consumeClick = false; event.preventDefault(); event.stopImmediatePropagation(); return;
      }
    } else {
      consumeClick = false;
      pressedSurface = event.type === "pointerdown" && target instanceof Element ? target.closest("#stage, #flat") : null;
    }
    if (!demoRunning || !(target instanceof Element) || target.closest("#demo")) return;
    // The stopping gesture belongs to the demonstration, even when the restored
    // question has a button in exactly the same place. Toolbar actions still work.
    if (target.closest("#stage, #flat, #dock")) {
      consumeClick = event.type === "pointerdown";
      event.preventDefault(); event.stopImmediatePropagation();
    }
    interruptDemo();
  }
  for (const event of ["pointerdown", "click", "keydown"]) document.addEventListener(event, reclaim, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden) interruptDemo(); });
  demo.onclick = () => demoRunning ? interruptDemo() : startDemo();
  byId("reset").onclick = byId("replay").onclick = () => { beforeDemo = null; reset(); };
  byId("inspect-again").onclick = () => modal.hide();
  byId("dialog-listen").onclick = () => play.click();
  byId("dialog-mute").onclick = () => mute.click();
  mute.addEventListener("click", () => {
    const muted = mute.getAttribute("aria-pressed") === "true";
    byId("dialog-mute").textContent = muted ? "取消静音" : "静音";
    byId<HTMLButtonElement>("dialog-listen").disabled = muted;
  });
  wordButtons.forEach(btn => btn.onclick = () => {
    const cue = btn.dataset.word as "wordSense" | "wordSkin";
    wordButtons.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
    byId("word-meaning").textContent = clips[cue]; byId("word-meaning").hidden = false; voice.explain(cue);
  });
  buttons.get("playSound")!.onclick = () => listen();
  buttons.get("showCaption")!.onclick = () => listen(true);
  buttons.get("guessRing")!.onclick = () => guess(true);
  buttons.get("guessTalk")!.onclick = () => guess(false);
  buttons.get("ringBell")!.onclick = () => tap("bell");
  for (const [act, id] of Object.entries(actionSense)) buttons.get(act)!.onclick = () => {
    if (state.phase === (id === "eye" || id === "skin" ? "sponge" : "smellTaste")) discover(id);
  };
  matchControls.querySelectorAll<HTMLButtonElement>("[data-match]").forEach(b => b.onclick = () => pair(b.dataset.match as Sense, b));
  flatButtons.forEach(b => b.onclick = () => tap(b.dataset.flat as Prop));
  advance.onclick = nextStation;
  scene = createSenseScene(state, {availability, sound, tap, engage() { state.ghost = false; }});
  availability(!!scene); reset(false);
  voice.setPrompt(["listen"], false);
}
