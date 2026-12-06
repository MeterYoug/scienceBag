import { annotatedText, normalized } from "../catalog-text";
import { byId } from "../dom";
import { daxiangVolumes, readProgress, type DaxiangVolume } from "../progress";
import { makePaperTurn } from "./paper-turn";

interface Word { text: string; pinyin: string; meaning: string }
export interface SpreadLesson {
  id: string; title: string; pinyin: string; page: number; number?: number;
  activity: string; question: string; href: string; image: string; unitPlate?: boolean; lab3d?: boolean; words: Word[];
}
interface Unit { label: string; title: string; pinyin: string; page: number; lessons: SpreadLesson[] }
interface Book { grade: string; gradePinyin: string; termLabel: string; termPinyin: string; home: string; editionNote?: string; publisher?: string; progress?: string; catalog?: string; units: Unit[] }
export type SpreadBooks = Record<DaxiangVolume, Book>;
export function mountBookSpread(books: SpreadBooks, paperSound: () => void, pageChanged: (term: DaxiangVolume, page: number) => void) {
  const reader = byId("reader"), spread = byId("spread"), leaf = byId("reading-leaf"), index = byId("unit-index");
  const mobile = matchMedia("(max-width: 760px)"), reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const previous = byId<HTMLButtonElement>("previous"), next = byId<HTMLButtonElement>("next");
  const drawer = byId<HTMLButtonElement>("index-toggle"), searchToggle = byId("search-toggle");
  const dialog = byId<HTMLDialogElement>("course-search"), search = byId<HTMLInputElement>("search");
  const results = byId("search-results"), image = byId<HTMLImageElement>("plate-image");
  const launch = byId<HTMLAnchorElement>("launch"), plate = byId<HTMLAnchorElement>("plate-link");
  const catalogLink = reader.querySelector<HTMLAnchorElement>("#full-catalog");
  let term: DaxiangVolume;
  let sheets: {unit: Unit; lesson: SpreadLesson; ui: number}[] = [];
  let page = 0;
  let currentGroup: HTMLDetailsElement | undefined;
  let turn: Animation | undefined;
  let paper: ReturnType<typeof makePaperTurn> | undefined;

  reader.querySelectorAll<HTMLElement>("[data-sound]").forEach(el => {
    el.innerHTML = annotatedText(el.textContent!, el.dataset.sound);
  });

  function drawIndex(book: Book) {
    let offset = 0, unitNumber = 0;
    index.innerHTML = book.units.map(unit => {
      const chip = unit.label.startsWith("第") ? String(++unitNumber).padStart(2, "0") : unit.label[0];
      const rows = unit.lessons.map(lesson => `<li><button class="lesson-btn" type="button" data-page="${offset++}" aria-label="${lesson.title}，教材第 ${lesson.page} 页">
        <span class="l-state" aria-hidden="true">○</span><span class="l-title">${annotatedText(lesson.title,lesson.pinyin)}</span>
        <span class="l-page">P.${lesson.page}</span></button></li>`).join("");
      return `<details class="unit-group"><summary class="unit-btn" aria-label="${unit.label}，${unit.title}"><span class="unit-chip">${chip}</span><span class="unit-name">${annotatedText(unit.title,unit.pinyin)}</span><span class="unit-meta">${unit.lessons.length} 课</span></summary><ul class="lesson-ul">${rows}</ul></details>`;
    }).join("");
    index.scrollTop = 0;
  }
  function refreshProgress() {
    if (!sheets.length) return;
    const saved = readProgress(books[term].progress ?? daxiangVolumes[term].progress);
    const count = sheets.filter(({lesson}) => saved.has(lesson.id)).length;
    const progress = byId<HTMLProgressElement>("catalog-progress");
    progress.max = sheets.length;
    progress.value = count;
    byId("flower-total").textContent = `${count} 朵小红花`;
    byId("total").textContent = `${count}／${sheets.length} 课`;
    index.querySelectorAll<HTMLButtonElement>("[data-page]").forEach(row => {
      const lesson = sheets[Number(row.dataset.page)].lesson;
      const done = saved.has(lesson.id);
      row.classList.toggle("done", done);
      row.querySelector(".l-state")!.textContent = done ? "✿" : "○";
      row.setAttribute("aria-label", `${lesson.title}，教材第 ${lesson.page} 页${done ? "，已完成" : ""}`);
    });
    const lesson = sheets[page].lesson, done = saved.has(lesson.id);
    byId("done-badge").hidden = !done;
    const action = done ? "再玩一次课件" : "打开互动课件";
    byId("launch-label").innerHTML = annotatedText(action, done ? "zài wán yí cì kè jiàn" : "dǎ kāi hù dòng kè jiàn");
    if (!lesson.href) byId("launch-label").textContent = "待制作";
    launch.setAttribute("aria-disabled", String(!lesson.href));
    launch.setAttribute("aria-label", lesson.href ? `${action}《${lesson.title}》` : `《${lesson.title}》待制作`);
  }
  function showDrawer(open: boolean) {
    open = mobile.matches && open;
    spread.classList.toggle("drawer-open", open);
    drawer.setAttribute("aria-expanded", String(open));
    drawer.textContent = open ? "✕ 收起" : "☰ 目录";
    byId("index-leaf").inert = mobile.matches && !open;
    leaf.inert = open;
  }
  function closeSearch() {
    if (dialog.open) dialog.close();
    searchToggle.setAttribute("aria-expanded", "false");
  }
  function stopTurn() {
    paper?.drop();
    paper = undefined;
    turn?.cancel();
    turn = undefined;
    spread.querySelectorAll(":scope > .turning-leaf, :scope > .turn-under").forEach(el => el.remove());
  }
  function dismiss() { closeSearch(); showDrawer(false); stopTurn(); }
  function copyPage() {
    const copy = leaf.cloneNode(true) as HTMLElement;
    copy.removeAttribute("id");
    copy.removeAttribute("aria-labelledby");
    copy.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
    copy.inert = true;
    copy.setAttribute("aria-hidden","true");
    return copy;
  }
  function flip(old: HTMLElement, forward: boolean, pulled = 0) {
    if (reader.classList.contains("model-book")) {
      if (!forward && !pulled) {
        const under = document.createElement("div");
        under.className = "turn-under";
        under.inert = true;
        under.setAttribute("aria-hidden", "true");
        under.append(old);
        spread.append(under);
      }
      paper = makePaperTurn(spread,leaf,forward || pulled ? old : copyPage(),mobile.matches);
      paper.settle(forward || pulled ? pulled : 1,forward || pulled ? 1 : 0,stopTurn);
      return;
    }
    const sheet = document.createElement("div"), face = document.createElement("div"), back = document.createElement("div");
    sheet.className = "turning-leaf"; face.className = "turn-front"; back.className = "turn-back";
    sheet.inert = true; sheet.setAttribute("aria-hidden","true");
    face.append(forward ? old : copyPage());
    if (!forward) {
      const under = document.createElement("div");
      under.className = "turn-under"; under.inert = true; under.setAttribute("aria-hidden","true");
      under.append(old); spread.append(under);
    }
    sheet.append(face,back); spread.append(sheet);
    const frames = [{transform:"rotateY(0deg)"}, {transform:`rotateY(${mobile.matches ? -112 : -163}deg)`}];
    turn = sheet.animate(forward ? frames : frames.reverse(), {duration:350, easing:"cubic-bezier(.22,.8,.36,1)"});
    turn.onfinish = stopTurn;
  }
  function selectWord(i: number, reveal = false) {
    const word = sheets[page].lesson.words[i];
    if (!word) return;
    leaf.querySelectorAll<HTMLElement>("[data-word]").forEach(el => el.setAttribute("aria-pressed", String(Number(el.dataset.word) === i)));
    const note = byId("word-note");
    note.textContent = word.meaning;
    if (reveal && mobile.matches) note.scrollIntoView({block:"nearest", behavior:reduced.matches ? "instant" : "smooth"});
  }
  function wordButtons(words: Word[], css: string) {
    return words.map((word,i) => `<button type="button" class="${css}" data-word="${i}" aria-label="${word.text}">${annotatedText(word.text,word.pinyin)}</button>`).join("");
  }
  function drawPage() {
    const {unit,lesson,ui} = sheets[page];
    const current = index.querySelector<HTMLButtonElement>(`[data-page="${page}"]`)!;
    index.querySelector("[aria-current]")?.removeAttribute("aria-current");
    current.setAttribute("aria-current","page");
    const group = index.querySelectorAll("details")[ui];
    if (currentGroup && currentGroup !== group) currentGroup.open = false;
    group.open = true;
    currentGroup = group;
    if (!mobile.matches && !reader.hidden) current.scrollIntoView({block:"nearest", behavior:reduced.matches ? "instant" : "smooth"});
    byId("unit-label").textContent = unit.label + " · " + unit.title;
    byId("textbook-page").textContent = String(lesson.page);
    byId("lab-badge").hidden = !lesson.lab3d;
    byId("lesson-title").innerHTML = annotatedText(lesson.title,lesson.pinyin);
    byId("lesson-question").textContent = lesson.question;
    if (lesson.href) { launch.href = plate.href = lesson.href; }
    else { launch.removeAttribute("href"); plate.removeAttribute("href"); }
    plate.setAttribute("aria-label", `从观察图打开《${lesson.title}》课件`);
    image.alt = lesson.unitPlate ? `《${unit.title}》单元主题图` : `《${lesson.title}》观察图`;
    const figure = image.closest("figure")!;
    figure.hidden = !lesson.image;
    if (lesson.image) image.src = lesson.image;
    else image.removeAttribute("src");
    byId("word-chips").closest("aside")!.hidden = !lesson.words.length;
    byId("plate-hint").textContent = lesson.unitPlate ? "单元主题图 · 进入课件 ↗" : "点击进入互动实验 ↗";
    const rabbit = lesson.activity === "rabbit-watch";
    byId("rabbit-map").hidden = !rabbit;
    byId("rabbit-pins").innerHTML = rabbit ? wordButtons(lesson.words, "pin") : "";
    byId("word-chips").innerHTML = wordButtons(lesson.words, "word-chip");
    selectWord(0);
    const following = sheets[page+1]?.lesson;
    byId("next-hint").textContent = following ? `下一课：《${following.title}》（第 ${following.page} 页）` : "你已经翻到本册最后一课了。";
    byId("position").textContent = `${page+1} / ${sheets.length}`;
    const dots = byId("dot-strip"), compact = sheets.length > 16;
    dots.classList.toggle("compact", compact);
    dots.innerHTML = compact ? `<i style="width:${100*(page+1)/sheets.length}%"></i>`
      : sheets.map((_,i) => i === page ? '<i class="on"></i>' : '<i></i>').join("");
    previous.disabled = page === 0; next.disabled = page === sheets.length-1;
    if (catalogLink) catalogLink.href = `${books[term].catalog ?? "catalog.html"}#${term}/${page+1}`;
    document.title = lesson.title + " · " + books[term].grade + books[term].termLabel + "科学";
    leaf.scrollTop = 0;
    leaf.querySelector(".page-content")!.scrollTop = 0;
    refreshProgress();
  }

  function open(key: DaxiangVolume, position = 0) {
    dismiss();
    if (key !== term) {
      term = key;
      const book = books[term];
      sheets = book.units.flatMap((unit,ui) => unit.lessons.map(lesson => ({unit,ui,lesson})));
      reader.classList.toggle("model-book",sheets.some(({lesson})=>lesson.lab3d));
      reader.dataset.term = term;
      byId("volume-name").textContent = book.grade + " · " + book.termLabel;
      byId("publisher-name").textContent = book.publisher ?? "大象出版社 · 科学";
      byId("unit-count").textContent = `${book.units.length} 单元 · ${sheets.length} 课`;
      byId("edition-note").textContent = book.editionNote ?? "大象版 · " + book.grade + book.termLabel;
      drawIndex(book);
    }
    page = Number.isInteger(position) && position >= 0 && position < sheets.length ? position : 0;
    drawPage();
  }
  function go(position: number, pulled = 0) {
    if (!Number.isInteger(position) || position < 0 || position >= sheets.length) return;
    const animate = position !== page && !reduced.matches && typeof leaf.animate === "function" &&
      (!spread.classList.contains("drawer-open") || reader.classList.contains("model-book"));
    const forward = position > page;
    const old = animate ? copyPage() : null;
    dismiss();
    if (position === page) return;
    page = position;
    drawPage();
    if (old) flip(old,forward,pulled);
    paperSound();
    pageChanged(term,page);
  }
  function filterSearch() {
    const query = normalized(search.value);
    const pageNumber = /^(?:教材)?(?:第|p\.?)?(\d+)页?$/i.exec(query);
    const matches = sheets.flatMap(({unit,lesson},i) => {
      const searchable = normalized(lesson.title + unit.label + unit.title + (lesson.number ? `第${lesson.number}课` : ""));
      if (query && !(pageNumber ? lesson.page === Number(pageNumber[1]) : searchable.includes(query))) return [];
      return [`<li><button type="button" data-page="${i}"><span>${lesson.title} · ${unit.label}</span><small>第 ${lesson.page} 页</small></button></li>`];
    });
    results.innerHTML = matches.join("");
    byId("search-status").textContent = matches.length ? `${matches.length} 个课题` : "没有找到课题，换个词或教材页码试试。";
  }
  function pick(event: MouseEvent) {
    const btn = event.target instanceof Element && event.target.closest<HTMLButtonElement>("button[data-page]");
    if (!btn) return;
    const focusTitle = dialog.open || mobile.matches;
    go(Number(btn.dataset.page));
    if (focusTitle) byId("lesson-title").focus({preventScroll:true});
  }
  index.addEventListener("click",pick);
  results.addEventListener("click",pick);
  previous.addEventListener("click", () => { go(page-1); if (previous.disabled) next.focus({preventScroll:true}); });
  next.addEventListener("click", () => { go(page+1); if (next.disabled) previous.focus({preventScroll:true}); });
  drawer.addEventListener("click", () => {
    const opening = !spread.classList.contains("drawer-open");
    stopTurn(); showDrawer(opening);
    if (opening) index.querySelector<HTMLButtonElement>("[aria-current]")?.focus();
  });
  leaf.addEventListener("click", event => {
    const btn = event.target instanceof Element && event.target.closest<HTMLButtonElement>("button[data-word]");
    if (btn) selectWord(Number(btn.dataset.word),true);
  });
  searchToggle.addEventListener("click", () => {
    search.value = ""; filterSearch();
    dialog.showModal(); searchToggle.setAttribute("aria-expanded","true"); search.focus();
  });
  byId("search-close").addEventListener("click",closeSearch);
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeSearch();
  });
  dialog.addEventListener("close", () => searchToggle.setAttribute("aria-expanded", String(dialog.open)));
  search.addEventListener("input",filterSearch);
  document.addEventListener("keydown", event => {
    if (reader.hidden || reader.inert || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (dialog.open) {
      if (event.key === "Escape") { event.preventDefault(); closeSearch(); }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      if (spread.classList.contains("drawer-open")) { showDrawer(false); drawer.focus(); }
      else reader.querySelector<HTMLElement>(".back-bag")!.click();
      return;
    }
    if (event.target instanceof HTMLInputElement && event.target.type !== "checkbox") return;
    const steps: Record<string,number> = {ArrowLeft:page-1, ArrowRight:page+1, Home:0, End:sheets.length-1};
    if (Object.hasOwn(steps,event.key)) { event.preventDefault(); go(steps[event.key]); }
  });
  let start: {id:number; x:number; y:number; amount:number} | undefined, swiped = false;
  leaf.addEventListener("pointerdown", event => {
    swiped = false;
    if (event.isPrimary && event.button === 0) start = {id:event.pointerId,x:event.clientX,y:event.clientY,amount:0};
  });
  leaf.addEventListener("pointermove", event => {
    if (!start || start.id!==event.pointerId || reduced.matches || !reader.classList.contains("model-book")) return;
    const dx = event.clientX-start.x, dy = event.clientY-start.y;
    if (!start.amount && (Math.abs(dx)<12 || Math.abs(dx)<1.5*Math.abs(dy))) return;
    const offset = dx<0?1:-1;
    if (page+offset<0 || page+offset>=sheets.length) {
      if (start.amount) {stopTurn();start.amount=0;}
      return;
    }
    if (!start.amount) {
      stopTurn();
      paper=makePaperTurn(spread,leaf,copyPage(),mobile.matches);
      leaf.setPointerCapture(event.pointerId);
    }
    start.amount=Math.min(.68,Math.abs(dx)/leaf.clientWidth);
    paper?.pose(start.amount);
  });
  leaf.addEventListener("pointerup", event => {
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX-start.x, dy = event.clientY-start.y;
    const amount = start.amount;
    start = undefined;
    if (Math.abs(dx) < 48 || Math.abs(dx) <= 1.5*Math.abs(dy)) {
      if (amount) { swiped=true; paper?.settle(amount,0,stopTurn); }
      return;
    }
    swiped = true; go(page + (dx < 0 ? 1 : -1),amount);
  });
  leaf.addEventListener("pointercancel", () => {
    if (start?.amount) stopTurn();
    start = undefined;
  });
  leaf.addEventListener("click", event => {
    if (swiped && event.detail) { event.preventDefault(); event.stopImmediatePropagation(); swiped = false; }
  },true);
  mobile.addEventListener("change",dismiss);
  reduced.addEventListener("change",stopTurn);
  window.addEventListener("pagehide",dismiss);
  window.addEventListener("pageshow",refreshProgress);
  window.addEventListener("storage", event => {
    if (term && (event.key === null || event.key === (books[term].progress ?? daxiangVolumes[term].progress))) refreshProgress();
  });
  return {open,dismiss};
}
