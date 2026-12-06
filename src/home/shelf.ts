import { mountBookSpread, type SpreadBooks, type SpreadLesson } from "../book-spread/spread";
import { annotatedText } from "../catalog-text";
import { byId } from "../dom";
import { bindPinyinSwitch } from "../pinyin";
import { daxiangVolumes, readProgress } from "../progress";
import { createBagAudio } from "./bag-audio";
import { createBagScene3D } from "./bag-scene-3d";
import { mountBookSelection, mountGradePicker, type ShelfView, type Term } from "./book-selection";

const renjiao = document.body.dataset.edition === "renjiao";
const currentEdition = renjiao ? "renjiao" : "daxiang";
const editionKey = "science-bag.settings.edition";
const books: SpreadBooks = JSON.parse(byId("books").textContent!);
try {
  if (!location.hash && !renjiao && !location.pathname.endsWith("spring.html") && localStorage.getItem(editionKey) === "renjiao") {
    location.replace("renjiao.html");
  } else { localStorage.setItem(editionKey, currentEdition); }
} catch { /* Explicit links still work with storage blocked. */ }
document.querySelectorAll<HTMLAnchorElement>(".edition-tabs a").forEach(link => {
  try {
    const last=localStorage.getItem("science-bag.shelf."+link.dataset.edition);
    if(last && /^#(?:home|shelf|book)-[a-z0-9-]+(?:\/\d+)?$/.test(last)) link.hash=last;
  } catch { /* Use the first book. */ }
  link.addEventListener("click", () => {
    try { localStorage.setItem(editionKey, link.dataset.edition!); } catch { /* Follow link. */ }
  });
});
const covers: Record<Term,string> = JSON.parse(byId("shelf-covers").textContent!);
const volumeKeys = Object.keys(books) as Term[];
const pageTerm: Term = document.body.dataset.term === "grade-1-second-term" ? "spring" : "autumn";
const workshop = byId("workshop"), gradeGroup = byId("shelf-grades");
const card = byId("hover-card");
const pillGroup = byId("book-pills");
const pills = new Map<Term, HTMLButtonElement>();
const audio = createBagAudio(byId<HTMLButtonElement>("sound-toggle"));
const reader = mountBookSpread(books, audio.paper, (term, page) => {
  const hash=`#book-${term}/${page+1}`;
  history.replaceState(null,"",hash);
  try{localStorage.setItem("science-bag.shelf."+currentEdition,hash);}catch{ /* Reading does not require storage. */ }
});
let selected: Term = pageTerm, preview: Term | null = null;
let view: ShelfView = "closed";
let keyboardFocus = true;
window.addEventListener("pointerdown", () => { keyboardFocus = false; }, true);
window.addEventListener("keydown", () => { keyboardFocus = true; }, true);

const records = Object.fromEntries(volumeKeys.map(key => {
  const lessons = books[key].units.flatMap(unit => unit.lessons);
  return [key, {lessons, openCount:lessons.filter(lesson=>lesson.href).length, saved:new Set<string>(), done:0}];
})) as Record<Term, {lessons:SpreadLesson[]; openCount:number; saved:Set<string>; done:number}>;
const finishes = volumeKeys.map(term => {
  const book = books[term];
  const spine = document.querySelector<HTMLButtonElement>(`#sleeve .volume[data-term="${term}"]`)!;
  const style = getComputedStyle(spine);
  const color = style.getPropertyValue("--book").trim(), binding = style.getPropertyValue("--binding").trim();
  const pill = document.createElement("button");
  pill.type = "button"; pill.className = "book-pill"; pill.dataset.term = term;
  pill.style.setProperty("--book", color);
  pill.innerHTML = `<img alt="" draggable="false"><span><strong>${annotatedText(book.termLabel, book.termPinyin)}</strong><small></small></span><span class="book-arrow" aria-hidden="true">→</span>`;
  pill.querySelector("img")!.src = covers[term];
  pill.addEventListener("pointerenter", () => setPreview(term));
  pill.addEventListener("pointerleave", () => setPreview(null));
  pill.addEventListener("focus", () => { if (pill.matches(":focus-visible")) setPreview(term); });
  pill.addEventListener("blur", () => { if (term === preview) setPreview(null); });
  pill.addEventListener("click", () => { if (view === "open") navigate("reading", term); });
  pillGroup.append(pill); pills.set(term, pill);
  return {term, grade: book.grade, termLabel: book.termLabel, coverArt: covers[term], color, binding};
});

const scene = createBagScene3D(byId<HTMLCanvasElement>("bag-stage"), byId("dock"), finishes, {
  setOpen: open => navigate(open ? "open" : "closed", selected), choose: term => navigate("reading", term),
  hover: setPreview,
  availability(active) {
    workshop.dataset.renderer = active ? "3d" : "flat";
    applyRoute(false, workshop.contains(document.activeElement));
  }
});
workshop.dataset.renderer = scene ? "3d" : "flat";
const shelf = mountBookSelection(books, navigate, scene);
const markGrade = mountGradePicker(gradeGroup, books, grade => {
  const candidates = volumeKeys.filter(key => books[key].grade === grade);
  const key = candidates.find(key => books[key].termLabel === books[selected].termLabel) ?? candidates[0];
  if (key && key !== selected) navigate("open", key, false);
});

function catalogUrl(term: Term, previousUnits = 0) {
  const offset = books[term].units.slice(0, previousUnits).reduce((total, unit) => total + unit.lessons.length, 0);
  return `${books[term].catalog ?? "catalog.html"}#${term}/${offset + 1}`;
}

function updateProgressBar(id: string, term: Term) {
  const bar = byId<HTMLProgressElement>(id);
  bar.max = Math.max(1,records[term].openCount);
  bar.value = records[term].done;
}
function showFlowers(term: Term) {
  const {grade, termLabel} = books[term], {done, lessons, openCount} = records[term];
  const partial=openCount<lessons.length;
  byId("flower-label").textContent = grade + termLabel + (partial ? ` · 已开放 ${openCount} 项` : "");
  byId("flower-count").textContent = (partial ? "完成 " : "") + `${done}／${openCount}`;
  const link = byId<HTMLAnchorElement>("progress-pill");
  link.href = catalogUrl(term);
  link.setAttribute("aria-label", `${grade}${termLabel}，已开放 ${openCount} 项，已完成 ${done} 项，打开本册目录`);
  updateProgressBar("flower-progress", term);
}
function cardContent(term: Term) {
  const book = books[term], {lessons, done} = records[term];
  byId("hover-title").innerHTML = annotatedText(book.grade, book.gradePinyin) + " · " + annotatedText(book.termLabel, book.termPinyin);
  byId("hover-count").textContent = `✿ ${done}／${records[term].openCount}`;
  byId("hover-lesson").textContent = "翻开先学《" + lessons[0].title + "》";
}
function setPreview(term: Term | null) {
  if (term && (view !== "open" || workshop.dataset.state !== "open")) return;
  if (term === preview) return;
  if (preview) pills.get(preview)!.classList.remove("previewing");
  preview = term;
  card.hidden = !term;
  scene?.hover(term);
  if (term) {
    pills.get(term)!.classList.add("previewing");
    audio.tick();
    cardContent(term);
  }
}

function loadProgress(key: Term) {
  const record = records[key], book = books[key];
  record.saved = readProgress(books[key].progress ?? daxiangVolumes[key].progress);
  record.done = record.lessons.filter(lesson => lesson.href && record.saved.has(lesson.id)).length;
  const pill = pills.get(key)!;
  pill.querySelector("small")!.textContent = `${record.done}/${record.openCount} 项`;
  pill.setAttribute("aria-label", `抽出${book.grade}${book.termLabel}，已完成 ${record.done} 项，已开放 ${record.openCount} 项`);
  pill.classList.toggle("has-progress", record.done > 0);
  scene?.stamp(key, record.done > 0);
}
function refreshLearning() {
  const book = books[selected], {lessons, saved, done} = records[selected];
  const next = lessons.find(lesson => lesson.href && !saved.has(lesson.id));
  const label = next ? (done ? "接着探索" : "开始探索") : lessons.some(item=>!item.href) ? "翻看目录" : "回顾全册";
  const thumb = byId<HTMLImageElement>("resume-thumb");
  thumb.src = (next ?? lessons[0]).image;
  thumb.hidden = false;
  const resume = byId<HTMLAnchorElement>("resume");
  resume.href = next ? next.href : catalogUrl(selected);
  resume.setAttribute("aria-label", `${label}，${book.grade}${book.termLabel}${next ? "，" + next.title : ""}`);
  byId("resume-label").textContent = label;
  byId("resume-lesson").innerHTML = next ? annotatedText(next.title, next.pinyin) : "翻看本册目录";
  showFlowers(selected);
  if (preview) cardContent(preview);
}

function navigate(next: ShelfView, term: Term, focus = keyboardFocus) {
  if (next === view && term === selected) return;
  if (view === "closed" && next === "open") audio.zipOpen();
  else if (next === "closed") audio.zipClose();
  else if (next === "reading") audio.pull();
  const name = {closed: "home", open: "shelf", reading: "book"}[next];
  const hash = `#${name}-${term}`;
  if (hash !== location.hash) history.pushState(null, "", hash);
  applyRoute(true, focus);
}
function applyRoute(effects: boolean, focus: boolean) {
  const hash = location.hash;
  const legacy = /^#(g1a-(?:\d+|review-\d+))$/.exec(hash);
  if (legacy && (renjiao || hash === "#g1a-01")) {
    const target = renjiao ? records.autumn.lessons.find(lesson => lesson.id === legacy[1])?.href : "lessons/g1a-01.html";
    if (target) { location.replace(target); return; }
  }
  if (hash === "#catalog" || hash.startsWith("#unit-")) {
    const unit = Number(/^#unit-(\d+)$/.exec(hash)?.[1] ?? 0);
    location.replace(catalogUrl(pageTerm, unit < books[pageTerm].units.length ? unit : 0));
    return;
  }
  setPreview(null);
  const target = /^#(home|shelf|book)-([a-z0-9-]+)(?:\/(\d+))?$/.exec(hash);
  const routeVolume = target && volumeKeys.find(term => term === target[2]);
  selected = routeVolume || pageTerm;
  if(routeVolume){
    try{localStorage.setItem("science-bag.shelf."+currentEdition, hash);}catch{ /* Local navigation remains available. */ }
  }
  if (!hash && pageTerm === "autumn") selected = volumeKeys.find(key => records[key].done > 0) ?? pageTerm;
  view = routeVolume && target?.[1] === "book" ? "reading" : routeVolume && target?.[1] === "shelf" ? "open" : "closed";
  const grade = books[selected].grade;
  markGrade(grade);
  for (const [key, pill] of pills) pill.hidden = books[key].grade !== grade;
  if (renjiao) {
    const note = document.getElementById("pending-edition") ?? document.createElement("small");
    note.id = "pending-edition"; note.textContent = "下册待新版教材核实后补充";
    note.hidden = volumeKeys.some(key => books[key].grade === grade && books[key].termLabel === "下册");
    if (!note.parentNode) pillGroup.after(note);
  }
  const fullCatalog = catalogUrl(selected);
  byId<HTMLAnchorElement>("catalog-shortcut").href = fullCatalog;
  if (view === "reading") reader.open(selected, Number(target?.[3] ?? 1)-1);
  else {
    reader.dismiss();
    document.title = "我的科学书包 · " + (renjiao ? "人教／鄂教版" : "大象版");
  }
  void shelf.show(view, selected, effects, focus);
  refreshLearning();
}

bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle"));
volumeKeys.forEach(loadProgress);
applyRoute(false, !!location.hash);
window.addEventListener("hashchange", () => applyRoute(false, true));
window.addEventListener("pageshow", () => { volumeKeys.forEach(loadProgress); refreshLearning(); });
window.addEventListener("storage", event => {
  const affected = volumeKeys.filter(key => event.key === null || event.key === (books[key].progress ?? daxiangVolumes[key].progress));
  if (affected.length) { affected.forEach(loadProgress); refreshLearning(); }
});
