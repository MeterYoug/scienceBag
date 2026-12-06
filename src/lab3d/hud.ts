import {byId, ruby} from "../dom";
import {reducedMotion} from "./stage";
import type {ScreenPoint} from "./interaction";

export function reading(text: string, pinyin: string) {
  const syllables = pinyin.trim().split(/\s+/);
  let i = 0;
  return Array.from(text, ch => /[\u3400-\u9fff]/u.test(ch) ? ruby(ch, syllables[i++] ?? "") : ch).join("");
}

export function annotateReadings(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>("[data-reading]").forEach(el => {
    el.innerHTML = reading(el.textContent ?? "", el.dataset.reading!);
  });
}

export function createNotes() {
  const pane = byId("notes"), toggle = byId<HTMLButtonElement>("notes-toggle"), list = byId("note-list");
  const narrow = matchMedia("(max-width: 880px)");
  function collapse(value: boolean) {
    pane.classList.toggle("collapsed", value);
    byId("notes-body").hidden = value;
    toggle.setAttribute("aria-expanded", String(!value));
    byId("notes-arrow").textContent = value ? "＋" : "−";
  }
  collapse(narrow.matches);
  narrow.addEventListener("change", () => collapse(narrow.matches));
  toggle.onclick = () => collapse(!pane.classList.contains("collapsed"));
  const notes = new Map<string, HTMLElement>();
  const total = byId("notes-total");
  function clear() {
    notes.clear();
    total.textContent = "";
    list.replaceChildren();
    pane.querySelectorAll(".stamp.on").forEach(el => el.classList.remove("on"));
    byId("empty-note").hidden = false;
  }
  function put(key: string, title: string, py: string, detail: string) {
    const item = notes.get(key) ?? document.createElement("li");
    item.className = "sticker";
    const heading = document.createElement("strong");
    heading.innerHTML = reading(title, py);
    const description = document.createElement("div");
    description.textContent = detail;
    item.replaceChildren(heading, description);
    notes.set(key, item);
    list.prepend(item);
    total.textContent = notes.size + " 条";
    byId("empty-note").hidden = true;
    pane.querySelector(`[data-stamp="${key}"]`)?.classList.add("on");
  }
  function snapshot() {
    const saved = [...notes], items = [...list.children], stamps = [...pane.querySelectorAll(".stamp.on")];
    return () => {
      clear();
      for (const [key, item] of saved) notes.set(key, item);
      list.replaceChildren(...items);
      for (const stamp of stamps) stamp.classList.add("on");
      total.textContent = notes.size ? notes.size + " 条" : "";
      byId("empty-note").hidden = notes.size > 0;
    };
  }
  return {clear, put, collapse, snapshot};
}

export function floatingWord(layer: HTMLElement, text: string, pinyin: string, position: () => ScreenPoint, tone = "") {
  const label = document.createElement("span");
  label.className = "floating-word " + tone;
  label.innerHTML = reading(text, pinyin);
  layer.append(label);
  const half = label.offsetWidth / 2 + 4;
  function track() {
    if (!label.isConnected) return;
    const point = position();
    label.style.left = Math.max(half, Math.min(layer.clientWidth - half, point.x)) + "px";
    label.style.top = point.y + "px";
    requestAnimationFrame(track);
  }
  track();
  window.setTimeout(() => label.remove(), 1800);
}

export function createCelebration(dialog = byId<HTMLDialogElement>("reason-dialog")) {
  const confetti = byId("confetti");
  function clear() { confetti.replaceChildren(); }
  dialog.addEventListener("close", clear);
  function celebrate() {
    clear();
    if (reducedMotion.matches) return;
    const colors = ["#edcf7d", "#438375", "#8ca9b7"];
    for (let i = 0; i < 24; i++) {
      const piece = document.createElement("i");
      piece.style.background = colors[i % colors.length];
      piece.style.left = (18 + Math.random() * 64) + "%";
      confetti.append(piece);
      const x = (Math.random() - .5) * 250;
      const animation = piece.animate([
        {transform: "translateY(0) rotate(0)", opacity: 1},
        {transform: `translate(${x * .55}px,-70px) rotate(120deg)`, offset: .24},
        {transform: `translate(${x}px,280px) rotate(360deg)`, opacity: 0}
      ], {duration: 1050 + Math.random() * 520, easing: "ease-out"});
      animation.onfinish = () => piece.remove();
    }
  }
  return {
    show() { if (!dialog.open) dialog.showModal(); },
    hide() { if (dialog.open) dialog.close(); clear(); },
    celebrate
  };
}
