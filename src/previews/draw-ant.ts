import clips from "../../content/daxiang/grade-1-first-term/draw-ant-voice.json";
import { byId, ruby } from "../dom";
import { bindPinyinSwitch } from "../pinyin";
import { annotateChoices } from "../lessons/choice-readings";
import { completeDaxiangLesson } from "../progress";
import { createVoice } from "../voice";

type Part = "body" | "legs" | "feelers";
type Point = { x: number; y: number };
type Sketch = { strokes: Point[][]; onPaper: boolean };

const assets = "../assets/daxiang/grade-1-first-term/draw-ant/";
const lessonId = document.body.dataset.lesson;
const voice = createVoice(assets, clips);
const field = byId("field");
const showModel = window.mountGradeWorkbench?.(field);
const feedback = byId("feedback");
const next = byId<HTMLButtonElement>("next");
bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle"));
const steps = ["先画", "观察", "再画", "比较"];
const cues = ["first", "observe", "second", "compare", "finish"] as const;
const headings = ["画一只你记得的蚂蚁", "蚂蚁长什么样？", "把看到的样子画下来", "两幅画有什么不同？", "我的观察手记"];
const directions = ["直接在纸面上画，也可以用自己的纸。", "点蚂蚁身上，也可以点图下面的词。", "想再看一眼，可以打开观察图。", "比一比，点选一个你看清的地方。", "去校园看看蚂蚁在做什么，把它们的故事讲给同学听。观察时让蚂蚁自在活动。"];
const labels = ["去观察", "再画一只", "比一比", "记下发现", "再体验一次"];
const parts = ["body", "legs", "feelers"] as const;
const vocabulary = { body: ruby("身体", "shēn tǐ"), legs: ruby("腿", "tuǐ"), feelers: ruby("触角", "chù jiǎo") };
const claims: Record<Part, string> = { body: "身体分成头、胸、腹", legs: "六条腿都长在胸部", feelers: "头上有一对触角" };
const svgNS = "http://www.w3.org/2000/svg";

function blank(): Sketch { return { strokes: [], onPaper: false }; }
let first = blank();
let second = blank();
let step = 0;
let saving = false;
const seen = new Set<Part>();
let activePart: Part | null = null;
let reflection: Part | null = null;
let pending: { id: number; points: Point[]; path: SVGPathElement } | null = null;

function ready(): boolean {
  if (step === 0 || step === 2) {
    const sketch = step === 0 ? first : second;
    return sketch.onPaper || sketch.strokes.length > 0;
  }
  if (step === 1) return seen.size === parts.length;
  return step === 4 || reflection !== null;
}
function icon(id: string): string {
  return `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
}
function line(points: Point[]): string {
  const [start, ...rest] = points;
  return `M${start.x},${start.y}` + (rest.length ? rest.map(p => `L${p.x},${p.y}`).join("") : "l.01,0");
}
function ink(paths: Point[][]): string {
  return paths.map(points => `<path d="${line(points)}"/>`).join("");
}
const inkStyle = 'fill="none" stroke="#244465" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
function beginDrawing(sketch: Sketch): string {
  return `<div class="drawing-sheet"><svg role="img" aria-label="可以画画的纸面" id="sheet" viewBox="0 0 600 400">
    <g id="ink" ${inkStyle}>${ink(sketch.strokes)}</g></svg>
    <span class="pen-hint" id="pen-hint">${icon("pencil")}从这里开始画</span></div>
    <div class="drawing-bar"><button class="tool-btn" type="button" id="undo">${icon("undo-icon")}撤销一笔</button>
    <button class="tool-btn" type="button" id="paper" aria-pressed="${sketch.onPaper}">我画在纸上了</button>
    ${step === 2 ? `<button class="tool-btn" type="button" id="show-reference" aria-expanded="false" aria-controls="reference">${icon("lens")}观察图</button>` : ""}</div>
    ${step === 2 ? `<figure class="plate reference" id="reference" hidden>${antImage()}<figcaption>蚂蚁观察图</figcaption></figure>` : ""}`;
}
function updateDrawing(): void {
  const sketch = step === 0 ? first : second;
  byId("pen-hint").hidden = sketch.onPaper || sketch.strokes.length > 0 || !!pending;
  byId<HTMLButtonElement>("undo").disabled = !sketch.strokes.length;
  byId("paper").setAttribute("aria-pressed", String(sketch.onPaper));
  feedback.textContent = sketch.onPaper ? "纸上的画也一起留着。" : sketch.strokes.length ? "画好就点蓝色箭头。" : "";
  next.disabled = !ready();
}
function antImage(): string {
  return `<img src="${assets}worker-ant.webp" width="1008" height="672" alt="工蚁的俯视观察图，头在左，腹在右。">`;
}
function marker(x: number, y: number, label: string): string {
  return `<span class="mark" style="left:${x}%;top:${y}%">${label}</span>`;
}
function markPart(part: Part): string {
  if (part === "body") return marker(30, 49, "头") + marker(45, 49, "胸") + marker(73, 49, "腹");
  if (part === "feelers") return marker(6, 30, "1") + marker(6, 72, "2");
  return marker(26, 12, "1") + marker(59, 5, "2") + marker(82, 11, "3")
    + marker(25, 86, "4") + marker(56, 95, "5") + marker(80, 90, "6");
}
function lookAt(part: Part): void {
  const wasComplete = seen.size === parts.length;
  seen.add(part);
  activePart = part;
  byId("markings").innerHTML = markPart(part);
  field.querySelectorAll<HTMLButtonElement>("[data-part]").forEach(button => {
    const id = button.dataset.part as Part;
    button.setAttribute("aria-pressed", String(id === activePart));
    button.querySelector<HTMLElement>(".seen")!.textContent = seen.has(id) ? "✓" : "";
  });
  feedback.textContent = `${claims[part]}。`;
  next.disabled = !ready();
  voice.setPrompt(!wasComplete && ready() ? [part, "observed"] : [part]);
  showModel?.(step,part);
}
function mini(sketch: Sketch, name: string): string {
  const drawing = sketch.onPaper ? '<p class="paper-note">拿出纸上的画</p>' : `<svg class="sketch-mini" role="img" aria-label="${name}" viewBox="0 0 600 400"><g ${inkStyle}>${ink(sketch.strokes)}</g></svg>`;
  return `<figure><figcaption>${name}</figcaption>${drawing}</figure>`;
}
function render(): void {
  byId("steps").innerHTML = steps.map((name, index) => `<li class="${index < step ? "done" : index === step ? "current" : ""}" ${index === step ? 'aria-current="step"' : ""}><span aria-hidden="true">${index < step ? "✓" : index + 1}</span>${name}</li>`).join("");
  byId("instruction").textContent = headings[step];
  byId("detail").textContent = directions[step];
  byId("next-label").textContent = labels[step];
  byId("return-catalog").hidden = step !== 4 || !lessonId;
  const following = document.getElementById("next-lesson");
  if (following) following.hidden = step !== 4;
  feedback.textContent = "";
  next.disabled = !ready();
  if (step === 0 || step === 2) {
    field.innerHTML = beginDrawing(step === 0 ? first : second);
    // Pointer events draw the stroke. Keep its touch gesture from swallowing the next toolbar tap.
    const sheet = field.querySelector<SVGSVGElement>("#sheet")!;
    for (const type of ["touchstart", "touchend"] as const) {
      sheet.addEventListener(type, event => event.preventDefault(), { passive: false });
    }
    updateDrawing();
  } else if (step === 1) {
    field.innerHTML = `<figure class="plate">${antImage()}
      <svg class="hotspots" viewBox="0 0 150 100" aria-hidden="true" focusable="false">
        <path data-spot="legs" d="M64 42 54 29 40 14 M73 43 77 27 87 6 M84 45 97 28 121 12 M64 55 53 68 40 84 M73 55 76 72 83 92 M84 53 97 68 118 88"/>
        <path data-spot="feelers" d="M38 45 28 35 10 32 M38 53 28 63 11 69"/>
        <path data-spot="body" d="M41 49 H117"/>
      </svg><div id="markings" aria-hidden="true"></div></figure>
      <div class="choice-bar">${parts.map(part => `<button class="part-btn" type="button" data-part="${part}" aria-pressed="false">${vocabulary[part]}<span class="seen" aria-hidden="true"></span></button>`).join("")}</div>`;
  } else {
    field.innerHTML = `<div class="pair">${mini(first, "凭记忆画的")}${mini(second, "观察后画的")}</div>` +
      (step === 3 ? `<div class="choice-bar" aria-label="我看清的地方">${parts.map(part => `<button type="button" class="part-btn" data-discovery="${part}" aria-pressed="false">${vocabulary[part]}</button>`).join("")}</div>` : "");
    if (step === 4 && reflection) feedback.textContent = `我发现，${claims[reflection]}。`;
  }
  annotateChoices(field);
  showModel?.(step);
  voice.setPrompt([cues[step]], step !== 0 || !showModel);
}

function position(event: PointerEvent, svg: SVGSVGElement): Point {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
  return { x: Math.round(Math.max(0, Math.min(600, point.x))), y: Math.round(Math.max(0, Math.min(400, point.y))) };
}
field.addEventListener("pointerdown", event => {
  const sheet = event.target instanceof Element ? event.target.closest<SVGSVGElement>("#sheet") : null;
  if (!sheet || !event.isPrimary || event.button !== 0 || pending) return;
  const points = [position(event, sheet)];
  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", line(points));
  byId("ink").append(path);
  pending = { id: event.pointerId, points, path };
  sheet.setPointerCapture(event.pointerId);
  byId("pen-hint").hidden = true;
});
field.addEventListener("pointermove", event => {
  if (!pending || event.pointerId !== pending.id) return;
  const p = position(event, pending.path.ownerSVGElement!);
  const last = pending.points[pending.points.length - 1];
  if (last.x === p.x && last.y === p.y) return;
  pending.points.push(p);
  pending.path.setAttribute("d", line(pending.points));
});
function finishStroke(event: PointerEvent): void {
  if (!pending || event.pointerId !== pending.id) return;
  if (event.type === "pointerup") {
    pending.points.push(position(event, pending.path.ownerSVGElement!));
    pending.path.setAttribute("d", line(pending.points));
    const sketch = step === 0 ? first : second;
    sketch.strokes.push(pending.points);
    sketch.onPaper = false;
  } else pending.path.remove();
  pending = null;
  updateDrawing();
}
field.addEventListener("pointerup", finishStroke);
field.addEventListener("pointercancel", finishStroke);
field.addEventListener("lostpointercapture", finishStroke);

field.addEventListener("click", event => {
  if (!(event.target instanceof Element)) return;
  const spot = event.target.closest<SVGElement>("[data-spot]")?.dataset.spot;
  if (spot && step === 1) {
    lookAt(spot as Part);
    return;
  }
  const button = event.target.closest<HTMLButtonElement>("button");
  if (!button) return;
  const sketch = step === 0 ? first : second;
  if (button.id === "undo" && !pending) {
    sketch.strokes.pop();
    byId("ink").lastElementChild?.remove();
    updateDrawing();
  } else if (button.id === "paper") {
    sketch.onPaper = !sketch.onPaper;
    updateDrawing();
    voice.setPrompt([sketch.onPaper ? "paper" : cues[step]]);
  } else if (button.id === "show-reference") {
    const ref = byId("reference");
    ref.hidden = !ref.hidden;
    button.setAttribute("aria-expanded", String(!ref.hidden));
  } else if (button.dataset.part) {
    lookAt(button.dataset.part as Part);
  } else if (button.dataset.discovery) {
    reflection = button.dataset.discovery as Part;
    field.querySelectorAll("[data-discovery]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    feedback.textContent = `${claims[reflection]}。`;
    next.disabled = false;
    voice.setPrompt([reflection]);
  }
});
next.addEventListener("click", async () => {
  if (pending || saving || !ready()) return;
  if (step === 4) {
    first = blank(); second = blank(); seen.clear(); activePart = null; reflection = null; step = 0;
    byId("word-meaning").hidden = true;
    document.querySelectorAll("[data-word]").forEach(item => item.setAttribute("aria-pressed", "false"));
  } else {
    if (step === 3 && lessonId) {
      saving = true;
      next.disabled = true;
      await completeDaxiangLesson(lessonId);
      saving = false;
    }
    step++;
  }
  render();
  byId("instruction").focus({ preventScroll: true });
  if (byId("lab").getBoundingClientRect().top < 0) byId("lab").scrollIntoView({ block: "start" });
});
document.querySelectorAll<HTMLButtonElement>("[data-word]").forEach(button => {
  button.addEventListener("click", () => {
    const word = button.dataset.word as "wordObserve" | "wordRecord";
    document.querySelectorAll("[data-word]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    byId("word-meaning").hidden = false;
    byId("word-meaning").textContent = clips[word];
    voice.explain(word);
  });
});
render();
