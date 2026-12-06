import { byId, ruby } from "../dom";
import { annotatedText } from "../catalog-text";
import type { DaxiangVolume } from "../progress";
import type { BagScene } from "./bag-scene-3d";

export type Term = DaxiangVolume;
export type ShelfView = "closed" | "open" | "reading";

type Names = Record<Term, {grade: string; gradePinyin: string; termLabel: string}>;
type Visit = (view: ShelfView, term: Term) => void;

export function mountGradePicker(group: HTMLElement, books: Names, choose: (grade: string) => void) {
  const buttons = new Map<string, HTMLButtonElement>();
  for (const {grade, gradePinyin} of Object.values(books)) {
    if (buttons.has(grade)) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.grade = grade;
    button.setAttribute("aria-label", grade);
    button.innerHTML = annotatedText(grade, gradePinyin);
    button.addEventListener("click", () => choose(grade));
    group.append(button);
    buttons.set(grade, button);
  }
  return (selected: string) => {
    for (const [grade, button] of buttons) button.setAttribute("aria-pressed", String(selected === grade));
  };
}

export function mountBookSelection(names: Names, visit: Visit, scene?: BagScene | null) {
  const workshop = byId("workshop");
  const shelf = byId("shelf");
  const sleeve = byId("sleeve");
  const bag = byId<HTMLButtonElement>("bag-hit");
  const control = byId<HTMLButtonElement>("bag-control");
  const reader = byId("reader");
  const dock = byId("dock");
  const bottom = document.getElementById("bottom-dock") ?? control;
  const choices = byId("shelf-choices");
  const cover = document.createElement("div");
  dock.append(cover);
  const mast = document.querySelector<HTMLElement>(".mast")!;
  const shelfTools = mast.querySelector<HTMLElement>(".mast-tools")!, readerTools = byId("reader-settings");
  const settings = [byId("sound-toggle"), byId("pinyin-toggle").closest("label")!];
  const volumes = [...sleeve.querySelectorAll<HTMLButtonElement>(".volume")];
  const buttons = Object.fromEntries(volumes.map(button => [button.dataset.term,button])) as Record<Term,HTMLButtonElement>;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const animations = new Set<Animation>();
  let view: ShelfView = "closed";
  let term: Term = "autumn";
  let moving = false;
  let generation = 0;
  let destination: Term = term;
  let nextView: ShelfView = view;
  let ignoreClick: HTMLButtonElement | undefined;
  let drag: {button: HTMLButtonElement; pointer: number; x: number; y: number; moved: boolean; pull: number} | undefined;

  function animate(element: Element, frames: Keyframe[], options: KeyframeAnimationOptions = {}) {
    if (motion.matches || typeof element.animate !== "function") return;
    const animation = element.animate(frames, {duration: 220, easing: "cubic-bezier(.22,1,.36,1)", ...options});
    animations.add(animation);
    animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
    return animation;
  }
  function flyFlat(button: HTMLButtonElement, returning: boolean) {
    const from = button.getBoundingClientRect(), to = dock.getBoundingClientRect();
    if (!from.width || !to.width) return;
    cover.className = "volume";
    cover.dataset.term = button.dataset.term;
    cover.replaceChildren(button.querySelector(".front-cover")!.cloneNode(true));
    const x = from.left - to.left, y = from.top - to.top;
    const small = `scale(${from.width / to.width}, ${from.height / to.height})`;
    const frames = [
      {transform:`translate(${x}px,${y}px) ${small} rotateY(-60deg)`},
      {transform:`translate(${x}px,${y-from.height*.65}px) ${small} rotateY(-28deg)`,offset:.32},
      {transform:"none"}
    ];
    return animate(cover, returning ? frames.reverse().map(frame => ({transform:frame.transform})) : frames, {duration:410});
  }
  function resetDrag() {
    if (!drag) return;
    drag.button.classList.remove("dragging");
    drag.button.style.removeProperty("--pull");
    drag = undefined;
  }
  function updateView(next: ShelfView, selected: Term) {
    view = next;
    term = selected;
    workshop.dataset.state = view;
    const open = view === "open", reading = view === "reading";
    const info = names[term];
    mast.inert = reading;
    const controls = reading ? readerTools : shelfTools;
    for (const setting of settings) if (setting.parentElement !== controls) controls.append(setting);
    sleeve.inert = !open;
    shelf.inert = reading;
    bottom.inert = reading;
    choices.hidden = !open;
    reader.hidden = !reading;
    reader.inert = !reading;
    if (reading) window.scrollTo(0, 0);
    bag.setAttribute("aria-expanded", String(open));
    control.setAttribute("aria-expanded", String(open));
    bag.setAttribute("aria-label", open ? "合上黄色书包" : "打开黄色书包");
    control.innerHTML = `<span class="handle-icon" aria-hidden="true">${open ? "↓" : "↑"}</span>` +
      (open ? ruby("合上书包", "hé shàng shū bāo") : ruby("打开书包", "dǎ kāi shū bāo"));
    for (const button of volumes) {
      const entry = names[button.dataset.term as Term];
      button.hidden = entry.grade !== info.grade;
      button.tabIndex = open && !button.hidden ? 0 : -1;
    }
    byId("desk-title").textContent = open ? "选一本课本" : "今天学哪一册？";
    byId("hint").textContent = open ? (volumes.length === 1 ? "拿出上册，翻到你想玩的那一课。" : "选年级，再拿上册或下册。") : "点开书包，拿出你的科学课本。";
  }

  async function show(next: ShelfView, selected: Term, effects: boolean, focus: boolean) {
    const ticket = ++generation;
    destination = selected;
    nextView = next;
    for (const running of animations) running.cancel();
    for (const button of volumes) button.classList.remove("chosen");
    const taking = effects && view === "open" && next === "reading";
    const returning = effects && view === "reading" && next === "open";
    const in3D = scene && workshop.dataset.renderer === "3d";
    moving = taking || returning;
    resetDrag();

    if (returning) {
      reader.inert = true;
      workshop.dataset.state = "returning";
      animate(reader.querySelector(".hardcover")!, [{transform:"none"}, {transform:"perspective(1100px) rotateY(-9deg) scale(.78)"}], {duration:180});
      const fold = animate(reader, [{opacity:1}, {opacity:0}], {duration:180});
      if (fold) await fold.finished.catch(() => {});
      if (ticket !== generation) return;
    }
    if (taking || returning) {
      const button = buttons[selected];
      if (returning || (!in3D && button.hidden)) updateView("open", selected);
      workshop.dataset.state = taking ? "pulling" : "returning";
      shelf.inert = bottom.inert = true;
      if (in3D) {
        await scene.show(next, selected, true);
      } else {
        button.classList.add("chosen");
        const flight = flyFlat(button, returning);
        if (flight) await flight.finished.catch(() => {});
      }
      if (ticket !== generation) return;
      button.classList.remove("chosen");
    } else if (in3D) {
      scene.show(next, selected, effects);
    }
    updateView(next, selected);
    moving = false;
    if (focus) {
      const openTarget = bottom.querySelector<HTMLButtonElement>(`[data-term="${selected}"]`)!;
      const target = next === "reading" ? byId("lesson-title") : next === "open" ? openTarget : in3D ? control : bag;
      target.focus({preventScroll:true});
    }
  }
  function toggle() {
    if (view === "closed" || view === "open") visit(view === "closed" ? "open" : "closed", term);
  }
  bag.addEventListener("click", toggle);
  control.addEventListener("click", toggle);
  byId("rim").addEventListener("click", toggle);
  const putBack = () => { if (view === "reading") visit("open", term); };
  byId("return-book").addEventListener("click", putBack);
  for (const button of volumes) {
    const selected = button.dataset.term as Term;
    button.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      ignoreClick = undefined;
      if (moving || view !== "open") return;
      drag = {button, pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false, pull: 0};
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointermove", event => {
      if (!drag || drag.button !== button || drag.pointer !== event.pointerId) return;
      const dx = Math.abs(event.clientX - drag.x), dy = drag.y - event.clientY;
      if (Math.max(dx, Math.abs(dy)) < 7 && !drag.moved) return;
      drag.moved = true;
      drag.pull = dy > dx ? Math.min(dy, button.offsetHeight * .78) : 0;
      button.classList.add("dragging");
      button.style.setProperty("--pull", `${-drag.pull}px`);
    });
    button.addEventListener("pointerup", event => {
      if (!drag || drag.button !== button || drag.pointer !== event.pointerId) return;
      if (drag.moved) ignoreClick = button;
      if (drag.pull >= Math.min(46, button.offsetHeight * .28)) visit("reading", selected);
      else resetDrag();
    });
    const cancel = (event: PointerEvent) => {
      if (drag?.button === button && drag.pointer === event.pointerId) {
        ignoreClick = button;
        resetDrag();
      }
    };
    button.addEventListener("pointercancel", cancel);
    button.addEventListener("lostpointercapture", cancel);
    button.addEventListener("click", event => {
      if (event.detail && ignoreClick === button) { ignoreClick = undefined; return; }
      if (view === "open") visit("reading", selected);
    });
  }
  window.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (moving && nextView === "reading") visit("open", destination);
    else if (view === "reading") visit("open", term);
    else if (view === "open") visit("closed", term);
  });
  window.addEventListener("blur", resetDrag);
  motion.addEventListener("change", () => {
    if (motion.matches) for (const running of animations) running.finish();
  });
  return {show};
}
