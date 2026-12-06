import { annotatedText, normalized } from "../catalog-text";
import { byId } from "../dom";

export interface Lesson {
  id: string;
  number?: number;
  title: string;
  page: number;
  file?: string;
  pinyin?: string;
  thumbnail?: string;
}

export interface Unit {
  title: string;
  label?: string;
  pinyin?: string;
  page?: number;
  lessons: Lesson[];
}

// Each tab shows the subject of its unit, in the same order as the printed book.
const unitIcons = [
  '<g transform="rotate(-28 12 12)"><ellipse cx="6" cy="12" rx="3.2" ry="2.8"/><circle cx="12" cy="12" r="2.1"/><circle cx="17" cy="12" r="2.4"/><path d="m11 10-1-3-2-1m5 4 1-4m-3 8-2 3-2 1m6-4 1 4m4-8 2-3m-1 5 3-1"/></g>',
  '<path d="M12 8c-4-3-9 0-8 5 1 6 4 8 7 7 1-.5 2-.5 3 0 3 1 6-2 7-7 0-5-4-8-9-5Zm0-1c0-2 1-4 3-5m-2 4c3 0 5-1 6-3-3-1-5 0-6 3Z"/>',
  '<path d="M5 17c0-4 3-8 7-8 1-2 0-6 2-6s3 4 2 6c2-3 4-5 5-4s-1 5-3 7c2 3 1 6-2 7H7c-2 0-3-1-3-2Z"/><circle cx="4" cy="14" r="2"/><circle cx="16" cy="13" r=".7" fill="currentColor"/>',
  '<circle cx="12" cy="12" r="9"/><path d="m16.5 7.5-3 6-6 3 3-6Z"/>',
  '<path d="M18.5 16A8.5 8.5 0 0 1 8 4.5 8.6 8.6 0 1 0 18.5 16Z"/><path d="M17 4v4m-2-2h4"/>',
  '<path d="M14 5H5v15h14v-9M8 16l1-4L18 3l3 3-9 9Z"/>'
];

const springIcons = [
  '<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Z"/><path d="M12 8v9m5-11h3m-3 4h2"/>',
  '<path d="M12 2C9 7 4 12 4 16a8 8 0 0 0 16 0c0-4-5-9-8-14Z"/><path d="M8 16c0 2 1 3 3 4"/>',
  '<path d="M2 9h13c5 0 5-7 1-7-2 0-3 1-3 3m-9 8h15c4 0 4 6 0 6m-17-2h8c4 0 4 5 1 5"/>',
  '<path d="M12 21v-9m0 4C6 16 3 13 3 8c7-1 10 3 9 8Zm0-3c0-6 3-10 9-10 0 6-3 10-9 10Z"/>',
  '<path d="M4 3h5v10a3 3 0 0 0 6 0V3h5v10a8 8 0 1 1-16 0ZM4 8h5m6 0h5"/>',
  '<path d="m4 11 12-6 2 5-12 6Zm11-7 3-1 3 7-3 1M3 12l-1 1 2 4 2-1m6-2v5m0-4-5 7m5-7 6 7"/>'
];
function unitButton(unit: Unit, index: number, icons: string[]): string {
  const icon = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[index] ?? ""}</svg>`;
  return `<button type="button" data-unit="${index}" aria-pressed="false" aria-controls="paper-sheet"><span class="tab-icon">${icon}</span><span class="tab-label"><small>${unit.label}</small><strong>${unit.title}</strong></span><span class="tab-marker" aria-hidden="true">✓</span></button>`;
}

function fieldLessonRow(lesson: Lesson, unit: Unit, complete: boolean, searching: boolean, term: string): string {
  const number = lesson.number ? `第 ${lesson.number} 课` : (unit.label ?? "");
  const detail = [searching && lesson.number ? unit.label : "", number, `第 ${lesson.page} 页`].filter(Boolean).join(" · ");
  const picture = lesson.thumbnail
    ? `<span class="lesson-picture"><img alt="" src="assets/daxiang/${term}/${lesson.thumbnail}"></span>`
    : '<span class="lesson-picture is-pending" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5zM14 3v6h5M8 13h8m-8 4h5"/></svg></span>';
  const metadata = searching || lesson.number ? `<span class="row-number">${detail}</span>` : "";
  const name = `<span class="lesson-detail">${metadata}<span class="row-name">${annotatedText(lesson.title, lesson.pinyin)}</span></span>`;
  if (!lesson.file) return `<div class="lesson-row">${picture}${name}<span class="row-status">待制作</span></div>`;
  const action = complete ? "已完成" : lesson.number ? "开始学习" : "开始体验";
  return `<a class="lesson-row" href="lessons/${lesson.file}">${picture}${name}<span class="row-status ready">${action}<span class="row-go" aria-hidden="true">${complete ? "✓" : "→"}</span></span></a>`;
}

export function mountFieldBook(units: Unit[], term: string, spring: boolean) {
  const list = byId("unit-list");
  const search = byId<HTMLInputElement>("search");
  const lessons = units.flatMap((unit, index) => unit.lessons.map(lesson => ({lesson, index})));
  let selected = 0;
  let completed = new Set<string>();
  const sheet = byId("paper-sheet");
  const stack = byId("paper-stack");
  const rows = byId("lesson-list");
  const title = byId("unit-title");
  const meta = byId("unit-meta");
  const pager = byId("page-controls");
  const previous = byId<HTMLButtonElement>("unit-prev");
  const next = byId<HTMLButtonElement>("unit-next");
  const position = byId("unit-position");
  const progress = byId<HTMLProgressElement>("book-progress");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canAnimate = () => !motion.matches && typeof sheet.animate === "function";
  const ease = "cubic-bezier(.22,.78,.28,1)";
  let active = -1;
  let lastRows = "";
  let turn: Animation | undefined;
  let leaf: HTMLElement | undefined;

  list.innerHTML = units.map((unit, index) => unitButton(unit, index, spring ? springIcons : unitIcons)).join("");
  const tabs = [...list.querySelectorAll("button")];
  function revealTab(index: number) {
    if (list.scrollWidth <= list.clientWidth) return;
    const tabBounds = tabs[index].getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    const left = tabBounds.left - bounds.left - 8;
    const right = tabBounds.right - bounds.right + 8;
    const delta = left < 0 ? left : Math.max(0, right);
    if (delta) list.scrollBy({left: delta, behavior: "instant"});
  }
  function stopTurn() {
    if (turn) { turn.onfinish = null; turn.cancel(); }
    turn = undefined;
    leaf?.remove();
    leaf = undefined;
  }
  function turnPage(forward: boolean) {
    const oldPage = sheet.cloneNode(true) as HTMLElement;
    oldPage.removeAttribute("id");
    oldPage.querySelectorAll("[id], [aria-live]").forEach(element => { element.removeAttribute("id"); element.removeAttribute("aria-live"); });
    oldPage.querySelectorAll(".ink-pulse").forEach(pulse => pulse.remove());
    oldPage.classList.add("leaf-copy");
    oldPage.inert = true;
    oldPage.setAttribute("aria-hidden", "true");
    oldPage.style.zIndex = forward ? "2" : "-1";
    stack.append(oldPage);
    leaf = oldPage;
    const flat = {transform: "rotateY(0deg)", opacity: 1};
    const lifted = {transform: "rotateY(-84deg)", opacity: .38};
    turn = (forward ? oldPage : sheet).animate(forward ? [flat, lifted] : [lifted, flat], {duration: 225, easing: ease});
    turn.onfinish = stopTurn;
  }
  function render(index: number, query: string, count: number, html: string, done: number, total: number) {
    byId("progress").textContent = `已完成 ${done}／${total} 项`;
    progress.max = total;
    progress.value = done;
    const selected = query ? -1 : index;
    if (selected !== active || html !== lastRows) {
      stopTurn();
      if (active >= 0 && selected >= 0 && active !== selected && canAnimate()) turnPage(selected > active);
      if (html !== lastRows) rows.innerHTML = html;
      rows.toggleAttribute("data-featured", !query && units[index].lessons.length === 1 && !!units[index].lessons[0].file);
      lastRows = html;
    }
    const unit = units[index];
    const single = !unit.lessons[0].number;
    const heading = query ? "搜索结果" : single ? unit.label ?? unit.title : unit.title;
    if (heading !== title.textContent) title.textContent = heading;
    meta.textContent = query ? `找到 ${count} 项` : single ? `教材第 ${unit.page} 页` : `${unit.label} · 第 ${unit.page} 页`;
    tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", String(i === selected)));
    if (selected >= 0 && selected !== active) revealTab(selected);
    active = selected;
    pager.hidden = !!query;
    previous.disabled = index === 0;
    next.disabled = index === units.length - 1;
    position.textContent = `${index + 1} ／ ${units.length}`;
  }
  list.addEventListener("keydown", event => {
    const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>("[data-unit]");
    if (!button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const index = Number(button.dataset.unit);
    const keys: Record<string, number> = {ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: units.length - 1};
    if (!(event.key in keys)) return;
    event.preventDefault();
    const target = Math.max(0, Math.min(units.length - 1, keys[event.key]));
    select(target);
    tabs[target].focus({preventScroll: true});
  });
  previous.addEventListener("click", () => {
    select(active - 1);
    if (previous.disabled) next.focus({preventScroll: true});
  });
  next.addEventListener("click", () => {
    select(active + 1);
    if (next.disabled) previous.focus({preventScroll: true});
  });

  let start: {x: number; y: number} | undefined;
  stack.addEventListener("touchstart", event => {
    const touch = event.touches[0];
    start = active >= 0 && event.touches.length === 1 ? {x: touch.clientX, y: touch.clientY} : undefined;
  }, {passive: true});
  stack.addEventListener("touchcancel", () => { start = undefined; });
  stack.addEventListener("touchend", event => {
    const origin = start;
    start = undefined;
    if (!origin || event.touches.length || active < 0) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - origin.x;
    if (Math.abs(dx) < 48 || Math.abs(dx) <= 1.5 * Math.abs(touch.clientY - origin.y)) return;
    const target = active + (dx < 0 ? 1 : -1);
    if (target < 0 || target >= units.length) return;
    if (event.cancelable) event.preventDefault();
    select(target);
  }, {passive: false});

  function refresh(saved = completed) {
    completed = saved;
    const query = normalized(search.value);
    const matches = lessons.filter(({lesson, index}) => {
      if (!query) return index === selected;
      const unit = units[index];
      const number = lesson.number ? `第${lesson.number}课` : "";
      return normalized(lesson.title + (unit.label ?? "") + unit.title + number).includes(query);
    });
    const html = matches.map(({lesson, index}) =>
      fieldLessonRow(lesson, units[index], completed.has(lesson.id), !!query, term)).join("");
    const done = lessons.filter(({lesson}) => completed.has(lesson.id)).length;
    render(selected, query, matches.length, html || '<p class="field-empty">没有找到这节课。换个词，或点单元书签再找找。</p>', done, lessons.length);
  }
  function open(index: number, saved: Set<string>) {
    selected = index;
    search.value = "";
    refresh(saved);
    revealTab(index);
  }
  function select(index: number) {
    if (!Number.isInteger(index) || index < 0 || index >= units.length) return;
    history.replaceState(null, "", `#unit-${index}`);
    open(index, completed);
  }
  list.addEventListener("click", event => {
    const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>("[data-unit]");
    if (button) select(Number(button.dataset.unit));
  });
  search.addEventListener("input", () => refresh());

  const catalog = byId("catalog");
  let choice: Animation | undefined;
  function cancelChoice() {
    if (!choice) return;
    choice.onfinish = null;
    choice.cancel();
    choice = undefined;
  }
  catalog.addEventListener("click", event => {
    cancelChoice();
    if (!canAnimate() || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a.lesson-row");
    if (!link) return;
    event.preventDefault();
    choice = link.animate([{backgroundColor: "#fff0bb", transform: "translateX(0)"}, {backgroundColor: "#ffdf78", transform: "translateX(3px)"}],
      {duration: 150, easing: ease, fill: "forwards"});
    choice.onfinish = () => {
      cancelChoice();
      if (!catalog.hidden && link.isConnected) location.assign(link.href);
    };
  });
  catalog.addEventListener("pointerdown", event => {
    if (!canAnimate() || !event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLElement>("button:enabled, a.lesson-row");
    if (!button) return;
    const box = button.getBoundingClientRect();
    const pulse = document.createElement("span");
    pulse.className = "ink-pulse";
    pulse.setAttribute("aria-hidden", "true");
    pulse.style.left = `${event.clientX - box.left}px`;
    pulse.style.top = `${event.clientY - box.top}px`;
    button.append(pulse);
    const animation = pulse.animate([{transform: "scale(.25)", opacity: .23}, {transform: "scale(3)", opacity: 0}], {duration: 215, easing: ease});
    animation.onfinish = animation.oncancel = () => pulse.remove();
  });
  motion.addEventListener("change", () => { if (motion.matches) { stopTurn(); choice?.finish(); } });
  window.addEventListener("hashchange", cancelChoice);
  window.addEventListener("pagehide", () => { stopTurn(); cancelChoice(); });
  return {open, refresh};
}
