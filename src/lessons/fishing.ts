import clips from "../../content/grade-1-first-term/fishing-voice.json";
import { byId, ruby } from "../dom";
import { createVoice } from "../voice";
import { reducedMotion } from "../lab3d/stage";
import { createRodScene } from "./rod-scene";

type Fish = "A" | "B";
type Part = "rod" | "fish";
type Cue = keyof typeof clips;
type Word = "fish" | "rod" | "magnet" | "clip";

export const fishingTitle = `“${ruby("钓鱼", "diào yú")}”游戏`;

const words = {
  fish: { name: "纸鱼", pinyin: "zhǐ yú", cue: "wordFish" },
  rod: { name: "鱼竿", pinyin: "yú gān", cue: "wordRod" },
  magnet: { name: "磁铁", pinyin: "cí tiě", cue: "wordMagnet" },
  clip: { name: "回形针", pinyin: "huí xíng zhēn", cue: "wordClip" }
} as const;

const steps = ["猜一猜", "钓一钓", "找一找", "用一用"];
const openingCues = ["predict", "fish", "inspect", "retrieve", "complete"] as const;
const nextLabels = ["开始试钓", "找找原因", "去水杯试试", "看看发现"];
const fishNames = ["A", "B"] as const;
const speakerIcon = '<svg class="word-speaker" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';

function newRound() {
  return {
    step: 0,
    choice: null as Fish | null,
    tried: new Set<Fish>(),
    lastFish: null as Fish | null,
    checked: new Set<Part>(),
    answer: null as "clip" | "paper" | null,
    retrieved: false,
    word: null as Word | null,
    cues: ["predict"] as Cue[]
  };
}

function wordLabel(key: Word): string {
  return ruby(words[key].name, words[key].pinyin);
}

export function mountFishing(assets: string, catalogHref: string, markComplete: () => void) {
  const scene = byId("scene");
  const pond = byId("pond");
  const title = byId("prompt-heading");
  const detail = byId("prompt-detail");
  const shelf = byId("words");
  const meaning = byId("word-meaning");
  const voice = createVoice(assets, clips);
  let state = newRound();
  let initialized = false;
  let model: ReturnType<typeof createRodScene>;

  let frame=0,finishCast:(()=>void)|undefined;
  function stopCast(){cancelAnimationFrame(frame);finishCast=undefined;}
  function drawCast(target:Fish|"cup",f:number){
    const handle=scene.querySelector<HTMLElement>(".rod"),image=scene.querySelector<HTMLElement>(target==="cup"?".cup-metal":'[data-fish="'+target+'"] img');
    if(!handle||!image)return;
    const face=handle.querySelector<HTMLElement>("[data-face]")!,line=face.parentElement!;
    handle.style.transform="";image.style.transform="";image.style.animation="none";
    const approach=Math.min(1,f/.48),rise=Math.max(0,Math.min(1,(f-.54)/.42));
    const smooth=(v:number)=>v*v*(3-2*v);
    line.style.transformOrigin="50% 0";line.style.transform="rotate("+(.12*Math.sin(approach*Math.PI*2)*(1-approach)+.055*Math.sin(rise*Math.PI*2)*(1-rise))+"rad)";
    const at=face.getBoundingClientRect(),item=image.getBoundingClientRect(),scale=handle.getBoundingClientRect().width/handle.offsetWidth;
    const lift=(target==="cup"?scene.clientHeight*.42:scene.clientHeight*.21)*smooth(rise);
    const x=item.left+item.width*(target==="cup"?.52:.45),y=item.top+item.height*(target==="cup"?.16:.32);
    handle.style.transform="translate("+((x-at.left)*smooth(approach)/scale)+"px,"+(((y-at.top)*smooth(approach)-lift)/scale)+"px)";
    if(target!=="A")image.style.transform="translateY("+(-lift)+"px)";
    model?.redraw();
  }
  function cast(target:Fish|"cup",end:()=>void){
    if(finishCast)return;
    const start=performance.now();
    const finish=()=>{stopCast();drawCast(target,1);end();};
    finishCast=finish;
    if(reducedMotion.matches){finish();return;}
    const step=(now:number)=>{const f=(now-start)/1050;if(f>=1){finish();return;}
      drawCast(target,f);frame=requestAnimationFrame(step);};
    drawCast(target,0);frame=requestAnimationFrame(step);
  }
  reducedMotion.addEventListener("change",()=>{if(reducedMotion.matches)finishCast?.();});
  function picture(key: Word | "paper"): string {
    if (key === "fish") return `<img class="object-fish" src="${assets}paper-fish.webp" alt="">`;
    return `<span class="tool-image tool-${key}" aria-hidden="true"></span>`;
  }

  function renderWords(): void {
    const clipKnown = state.step > 2 || state.checked.has("fish");
    const magnetKnown = state.step > 2 || state.checked.has("rod");
    const available: Word[] = [clipKnown ? "clip" : "fish", magnetKnown ? "magnet" : "rod"];
    if (state.word && !available.includes(state.word)) state.word = null;
    shelf.innerHTML = available.map(key => `<button class="word-item" data-word="${key}" type="button" aria-pressed="${state.word === key}" aria-label="听${words[key].name}的意思">
      <span class="word-picture">${picture(key)}</span>
      <span class="word-name">${wordLabel(key)}</span>${speakerIcon}
    </button>`).join("");
    meaning.hidden = state.word === null;
    meaning.textContent = state.word ? clips[words[state.word].cue] : "";
  }

  function rod(active: boolean): string {
    return `<div class="rod" aria-hidden="true" data-draggable="${active}"><span class="rod-stick"></span><span class="rod-line"><i data-face style="position:absolute;left:50%;bottom:-9px"></i></span></div>`;
  }

  function fishButtons(): string {
    return `<div class="fish-zone">${fishNames.map(name => {
      const selected = state.step === 0 && state.choice === name;
      const side = name === "A" ? "左边的鱼" : "右边的鱼";
      const tried = state.step === 1 && state.tried.has(name);
      const result = name === "A" ? "留在水里" : "钓起来了";
      const pressed = state.step === 0 ? `aria-pressed="${selected}"` : "";

      return `<button class="fish ${selected ? "selected" : ""} " type="button" data-fish="${name}" aria-label="${side}${tried ? "，" + result : ""}" ${pressed}>
        ${picture("fish")}<span class="fish-label">${selected ? "✓ " : ""}${tried ? result : side}</span>
      </button>`;
    }).join("")}</div>`;
  }

  function inspectTools(): string {
    return `<div class="inspect-tools">${(["rod", "fish"] as const).map(part => {
      const checked = state.checked.has(part);
      const found = part === "rod" ? "magnet" : "clip";
      const label = part === "rod" ? "看鱼竿线头" : "翻开纸鱼";
      return `<button class="prop object-choice" type="button" data-inspect="${part}" aria-label="${checked ? words[found].name : label}">
        <span class="choice-art">${picture(checked ? found : part)}</span>
        <span>${checked ? wordLabel(found) : label}</span>
      </button>`;
    }).join("")}</div>`;
  }

  function quiz(): string {
    return `<fieldset class="pond-quiz"><legend class="screen-reader">磁铁吸住了什么？</legend>
      <p class="observation">${picture("magnet")} 线头有磁铁<span aria-hidden="true">·</span>${picture("clip")} 鱼里有回形针</p>
      <div class="answer-pair">${(["paper", "clip"] as const).map(key => `<label class="object-choice quiz-choice">
        <input type="radio" name="reason" value="${key}" ${state.answer === key ? "checked" : ""}>
        <span class="choice-art">${picture(key)}</span><span>${key === "paper" ? ruby("纸片", "zhǐ piàn") : wordLabel("clip")}</span>
      </label>`).join("")}</div></fieldset>`;
  }

  function ready(): boolean {
    return [state.choice !== null, state.tried.size === 2, state.answer === "clip", state.retrieved][state.step] ?? false;
  }

  function render(focus?: string): void {
    byId("steps").innerHTML = steps.map((label, index) => {
      const done = index < state.step;
      const current = index === state.step;
      return `<li class="${done ? "done" : current ? "current" : ""}" ${current ? 'aria-current="step"' : ""}><span aria-hidden="true">${done ? "✓" : index + 1}</span>${label}</li>`;
    }).join("");
    let note = "";
    switch (state.step) {
      case 0:
        title.textContent = "哪条鱼能钓起来？";
        detail.innerHTML = `猜一猜，点一下你选的${wordLabel("fish")}。`;
        scene.innerHTML = rod(false) + fishButtons();
        note = state.choice ? `你选了${state.choice === "A" ? "左" : "右"}边的鱼。` : "还没选鱼";
        break;
      case 1:
        title.textContent = "两条鱼都钓一钓";
        detail.textContent = "点一条鱼试钓，也可以把鱼竿拖过去。";
        scene.innerHTML = rod(true) + fishButtons();
        note = state.tried.size === 2 ? "两条都试过啦！" : state.tried.size ? "再试另一条鱼。" : "两条鱼都可以先试。";
        break;
      case 2: {
        const both = state.checked.size === 2;
        title.textContent = both ? "磁铁吸住了什么？" : "鱼为什么能钓起来？";
        detail.innerHTML = both ? "点图选答案。" : `点开${wordLabel("rod")}和纸鱼看一看。`;
        scene.innerHTML = both ? quiz() : inspectTools();
        if (state.answer) note = state.answer === "clip" ? "对啦！吸住的是钢制回形针。" : "再看看，纸鱼里面藏着什么？";
        else if (both) note = "选一张图。";
        else if (state.checked.has("rod")) note = "线头有磁铁！再翻开纸鱼。";
        else if (state.checked.has("fish")) note = "纸鱼里有回形针！再看线头。";
        else note = "两件东西都要看。";
        break;
      }
      case 3:
        title.textContent = "水里的回形针怎么取？";
        detail.textContent = "点一下水杯，让磁铁靠近回形针。";
        scene.innerHTML = rod(!state.retrieved) + `<button class="cup-target ${state.retrieved ? "caught" : ""}" type="button" data-cup aria-label="用磁铁从水杯里取回形针">
          <span class="cup" aria-hidden="true"><span class="cup-metal">${picture("clip")}</span></span>
          <span class="fish-label">${state.retrieved ? "取出来啦" : "点水杯"}</span></button>`;
        note = state.retrieved ? "磁铁把回形针带出水面了！" : "回形针在杯底。";
        break;
      default:
        title.textContent = "你发现了什么？";
        detail.textContent = "磁铁能吸住钢制回形针。";
        scene.innerHTML = `<div class="discovery"><div class="discovery-pair">${picture("magnet")}${picture("clip")}</div><strong><span aria-hidden="true">✓</span> 实验完成</strong></div>`;
        note = "纸鱼钓起来了，杯里的回形针也取出来了。";
    }
    byId("feedback").textContent = note;
    const arrow = '<span class="next-arrow" aria-hidden="true">→</span>';
    byId("advance").innerHTML = state.step === 4
      ? `<a class="primary next-button" href="${catalogHref}">回到目录${arrow}</a>`
      : `<button class="primary next-button" type="button" data-next ${ready() ? "" : "disabled"}>${nextLabels[state.step]}${arrow}</button>`;
    model?.show(scene.querySelector<HTMLElement>(".rod"));
    if(state.step===1&&state.lastFish)drawCast(state.lastFish,1);
    if(state.step===3&&state.retrieved)drawCast("cup",1);
    renderWords();
    if (focus) document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    voice.setPrompt(state.cues);
  }

  function moveTo(step: number): void {
    stopCast();state.step = step;
    state.word = null;
    state.cues = [openingCues[step]];
    if (step === 4) markComplete();
    render("#prompt-heading");
    if (title.getBoundingClientRect().top < 0) byId("task").scrollIntoView({ block: "start" });
  }

  function tryTarget(target: Element): void {
    if(finishCast)return;
    const fish = target.closest<HTMLElement>("[data-fish]")?.dataset.fish;
    if (fish === "A" || fish === "B") {
      if (state.step === 0) {
        state.choice = fish;
        state.cues = ["chosen"];
      } else if (state.step === 1) {
        scene.querySelectorAll<HTMLElement>(".fish img").forEach(img=>img.style.transform="");
        cast(fish,()=>{
          state.tried.add(fish);state.lastFish=fish;
          state.cues=[fish==="B"?"catch":"miss",state.tried.size===2?"compared":"tryOther"];
          render('[data-fish="'+fish+'"]');
        });return;
      } else return;
      render(`[data-fish="${fish}"]`);
      return;
    }
    const part = target.closest<HTMLElement>("[data-inspect]")?.dataset.inspect;
    if (state.step === 2 && (part === "rod" || part === "fish")) {
      state.checked.add(part);
      const both = state.checked.size === 2;
      state.cues = [part === "rod" ? "magnet" : "clip", both ? "question" : "lookOther"];
      render(both ? "#prompt-heading" : `[data-inspect="${part}"]`);
      return;
    }
    if (state.step === 3 && target.closest("[data-cup]") && !state.retrieved) {
      cast("cup",()=>{state.retrieved=true;state.cues=["retrieved"];render("[data-cup]");});
    }
  }

  scene.addEventListener("click", event => {
    if (event.target instanceof Element) tryTarget(event.target);
  });
  scene.addEventListener("pointerdown", event => {
    if (!(event.target instanceof Element) || event.button !== 0 || !event.isPrimary) return;
    const handle = event.target.closest<HTMLElement>('.rod[data-draggable="true"]');
    if (!handle||finishCast) return;
    const { pointerId, clientX: x, clientY: y } = event;
    const origin=handle.getBoundingClientRect(),rest=handle.style.transform;
    handle.setPointerCapture(pointerId);
    handle.classList.add("dragging");
    const follow = (position: PointerEvent) => {
      if(position.pointerId!==pointerId)return;
      const scale=origin.width/handle.offsetWidth;
      handle.style.transform=rest+" translate("+((position.clientX-x)/scale)+"px,"+((position.clientY-y)/scale)+"px)";
      model?.redraw();
    };
    const finish = (position: PointerEvent) => {
      if(position.pointerId!==pointerId)return;
      handle.removeEventListener("pointercancel",finish);
      handle.removeEventListener("pointermove", follow);
      handle.removeEventListener("pointerup", finish);
      handle.removeEventListener("lostpointercapture", finish);
      handle.classList.remove("dragging");
      handle.style.transform=rest;
      model?.redraw();
      if (position.type !== "pointerup") return;
      const target = document.elementsFromPoint(position.clientX, position.clientY)
        .find(element => scene.contains(element) && element.matches("[data-fish], [data-cup]"));
      if (target) tryTarget(target);
    };
    handle.addEventListener("pointermove", follow);
    handle.addEventListener("pointerup", finish);
    handle.addEventListener("pointercancel",finish);
    handle.addEventListener("lostpointercapture", finish);
  });
  scene.addEventListener("change", event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.name !== "reason" || state.checked.size !== 2) return;
    if (input.value !== "paper" && input.value !== "clip") return;
    state.answer = input.value;
    state.cues = [state.answer === "clip" ? "correct" : "wrong"];
    render(`input[name="reason"][value="${state.answer}"]`);
  });
  byId("advance").addEventListener("click", event => {
    if (event.target instanceof Element && event.target.closest("[data-next]") && ready()) moveTo(state.step + 1);
  });
  shelf.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const key = event.target.closest<HTMLButtonElement>("[data-word]")?.dataset.word as Word | undefined;
    if (!key || !(key in words)) return;
    state.word = key;
    renderWords();
    shelf.querySelector<HTMLButtonElement>(`[data-word="${key}"]`)?.focus({ preventScroll: true });
    voice.explain(words[key].cue);
  });
  byId("reset").addEventListener("click", () => {
    state = newRound();
    moveTo(0);
  });

  window.addEventListener("pagehide",stopCast);
  return {
    show(): void {
      if (!initialized) {
        model = createRodScene(pond);
        initialized = true;
      }
      render();
    },
    hide(): void {
      stopCast();voice.stop();
      model?.show(null);
    }
  };
}
