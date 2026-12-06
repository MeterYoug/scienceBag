import renjiao from "../content/grade-1-first-term/catalog.json";
import { annotatedText, normalized } from "./catalog-text";
import { byId } from "./dom";
import type { Lesson, Unit } from "./home/field-book";
import { fishingTitle, mountFishing } from "./lessons/fishing";
import { completeDaxiangLesson, progressKeys, readProgress } from "./progress";

const units: Unit[] = renjiao.units;
const lessons = units.flatMap((unit, index) => unit.lessons.map((lesson: Lesson) => ({ ...lesson, unit: index })));
const firstLesson = lessons[0];
const countedLessons = lessons.filter(lesson => lesson.number !== undefined);
const progressKey = progressKeys.renjiao;
const completed = readProgress(progressKey);
const book = document.body.dataset.book ?? "";
const standalone = document.body.dataset.lesson === firstLesson.id;
const catalogHref = `${book}#catalog`;
const fishingRoute = `#${renjiao.units[0].lessons[0].id}`;
const home = byId("home");
const activity = document.getElementById("activity");
const unitList = byId("unit-list");
const lessonList = byId("lesson-list");
const search = byId<HTMLInputElement>("search");
const progressMessage = byId("catalog-message");
let selectedUnit = 0;
const fishing = mountFishing(`${document.body.dataset.assets}fishing/`, catalogHref, async () => {
  await completeDaxiangLesson(firstLesson.id,progressKey);
  renderCatalog();
});

function renderCatalog(): void {
  readProgress(progressKey,completed);
  const query = normalized(search.value);
  const done = countedLessons.filter(lesson => completed.has(lesson.id)).length;
  const next = countedLessons.find(lesson => !completed.has(lesson.id));
  byId("progress").textContent = `已完成 ${done}／${countedLessons.length} 课`;
  const resume = next?.file ? `${book}#${next.id}` : catalogHref;
  byId<HTMLAnchorElement>("start-link").href = resume;
  byId<HTMLAnchorElement>("resume-nav").href = resume;
  byId("start-label").textContent = done ? "接着学" : "打开第一课";
  byId("resume-nav").textContent = done ? "接着学" : "开始学习";
  progressMessage.textContent = !query && (location.hash === "#catalog" || location.hash.startsWith("#unit-")) && done && next && !next.file
    ? `下一课是《${next.title}》，正在准备中。`
    : "";

  const matching = lessons.filter(lesson => {
    if (!query) return lesson.unit === selectedUnit;
    const numberLabel = lesson.number ? `第${lesson.number}课` : "";
    const unit = units[lesson.unit];
    return normalized(`${lesson.title}${unit.label ?? ""}${unit.title}${numberLabel}`).includes(query);
  });
  unitList.innerHTML = units.map((unit, index) =>
    `<button type="button" data-unit="${index}" aria-pressed="${index === selectedUnit && !query}">${index + 1} · ${unit.title}</button>`
  ).join("");
  lessonList.innerHTML = matching.map(lesson => {
    const numberLabel = lesson.number ? `第 ${lesson.number} 课` : units[lesson.unit].label ?? "回顾";
    const title = lesson.id === firstLesson.id ? fishingTitle : annotatedText(lesson.title, lesson.pinyin);
    const subtitle = query ? ` <small class="row-number">· ${units[lesson.unit].title}</small>` : "";
    const status = completed.has(lesson.id) ? "已完成" : lesson.file ? "开始 →" : "待制作";
    const content = `<span class="row-number">${numberLabel}</span><span class="row-name">${title}${subtitle}</span><span class="row-status ${lesson.file ? "ready" : ""}">${status}</span>`;
    const pageLabel = `教材第 ${lesson.page} 页`;
    if (!lesson.file) return `<div class="lesson-row" title="${pageLabel}">${content}</div>`;
    const href = `${book}#${lesson.id}`;
    return `<a class="lesson-row" href="${href}" title="${pageLabel}">${content}</a>`;
  }).join("") || '<p class="catalog-message">没有找到这节课。试试别的关键词。</p>';
}

function applyRoute(): void {
  const isLesson = standalone || location.hash === fishingRoute;
  const leavingLesson = activity && !isLesson && !activity.hidden;
  home.hidden = isLesson;
  if (activity) activity.hidden = !isLesson;
  renderCatalog();
  if (isLesson) {
    fishing.show();
    window.scrollTo(0, 0);
    byId("lesson-title").focus({ preventScroll: true });
    return;
  }
  if (leavingLesson) fishing.hide();
  if (location.hash === "#catalog") {
    byId("catalog").scrollIntoView();
    byId("catalog-title").focus({ preventScroll: true });
  } else {
    window.scrollTo(0, 0);
  }
}

byId("lesson-title").innerHTML = fishingTitle;
byId("lesson-meta").textContent = `${units[firstLesson.unit].title} · 第 ${firstLesson.number} 课`;
function selectUnit(index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= units.length) return;
  selectedUnit = index;
  search.value = "";
  renderCatalog();
}
unitList.addEventListener("click", event => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>("[data-unit]");
  if (!button) return;
  selectUnit(Number(button.dataset.unit));
  unitList.querySelector<HTMLButtonElement>(`[data-unit="${selectedUnit}"]`)?.focus({preventScroll: true});
});
search.addEventListener("input", () => {
  renderCatalog();
});
for (const id of ["start-link", "resume-nav"]) {
  const link = byId<HTMLAnchorElement>(id);
  link.addEventListener("click", () => {
    if (location.hash && link.getAttribute("href") === location.hash) applyRoute();
  });
}
window.addEventListener("hashchange", applyRoute);
function refreshCatalog(): void {
  readProgress(progressKey, completed);
  renderCatalog();
}
window.addEventListener("pageshow", refreshCatalog);
window.addEventListener("storage", event => {
  if (event.key === progressKey || event.key === null) {
    completed.clear();
    refreshCatalog();
  }
});
applyRoute();
