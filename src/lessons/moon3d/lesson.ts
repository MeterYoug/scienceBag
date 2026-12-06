import type {Object3D} from "three";
import {byId} from "../../dom";
import {bindPinyinSwitch} from "../../pinyin";
import {completeDaxiangLesson} from "../../progress";
import {createVoice} from "../../voice";
import {createLabAudio} from "../../lab3d/audio";
import {annotateReadings, createCelebration, createNotes, reading} from "../../lab3d/hud";
import {createStage} from "../../lab3d/stage";
import {bindPicking} from "../../lab3d/interaction";
import {annotateChoices} from "../choice-readings";
import type {Course} from "../senses/activity";
import {bindDrawing} from "../fieldwork/moon-sketch";
import {createWorld, type MoonWorld} from "./moon-assets";

export interface MoonScene<S> {
  update(state:S, step:number):void;
  tick(dt:number, time:number):void;
  resolve?(key:string):string;
  turn?(delta:number):void;
  retry?(key:string):void;
}
type Stamp = readonly [key:string, title:string, pinyin:string];
export interface MoonLesson<S> {
  create(): Course & {view():S};
  stamps: readonly Stamp[];
  discoveries(state:S,step:number):Record<string,string>;
  guide(state:S,step:number):string;
  count?(state:S,step:number):string;
  caption?(state:S,step:number):string;
  flat?(state:S,step:number):string | undefined;
  markings(g:CanvasRenderingContext2D,w:number,h:number):void;
  scene(world:MoonWorld):MoonScene<S>;
  demo: string[];
}
const advanceReadings: Record<string,string>={
  "打开观察卡":"dǎ kāi guān chá kǎ","放在一起比":"fàng zài yì qǐ bǐ","保存比较结果":"bǎo cún bǐ jiào jié guǒ",
  "去排日期":"qù pái rì qī","记一笔":"jì yì bǐ","查看观察卡":"chá kàn guān chá kǎ",
  "看生活片段":"kàn shēng huó piàn duàn","再看天空":"zài kàn tiān kōng","记下发现":"jì xià fā xiàn",
  "查看我的发现":"chá kàn wǒ de fā xiàn"
};

export function mountMoonLesson<S>(spec:MoonLesson<S>) {
  const activity=document.body.dataset.activity!, calendar=activity==="moon-calendar";
  const makeRun=()=>({course:spec.create(),step:0,cues:[] as string[],feedback:"",sheetClosed:false,history:false});
  let run=makeRun();
  const canvas=byId<HTMLCanvasElement>("stage"), flat=byId("flat"), choices=byId("choices");
  const sheet=byId("worksheet"), content=byId("sheet-content"), dialog=byId<HTMLDialogElement>("summary-dialog");
  const advance=byId<HTMLButtonElement>("advance"), demo=byId<HTMLButtonElement>("demo");
  const play=byId<HTMLButtonElement>("play-voice"), mute=byId<HTMLButtonElement>("mute-voice");
  const voice=createVoice("../assets/daxiang/grade-1-first-term/"+activity+"/",run.course.clips);
  const sound=createLabAudio(mute), notes=createNotes(), modal=createCelebration(dialog);
  const wordButtons=[...document.querySelectorAll<HTMLButtonElement>("[data-word]")];
  const next=document.getElementById("next-lesson");
  let scene:MoonScene<S> | undefined, allowed=new Set<string>(), demoTimer=0;
  let beforeDemo:{run:typeof run; sheetNodes:ChildNode[]; word:string|undefined; focus:HTMLElement|null; summary:boolean; scroll:number} | undefined;
  annotateReadings(); bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle")); bindDrawing(content);
  document.querySelector(".stamps")!.innerHTML=spec.stamps.map(([key,title,py])=>
    '<span class="stamp" data-stamp="'+key+'">'+reading(title,py)+'</span>').join("");
  byId("empty-note").textContent=calendar?"点一下农历日期，留下那天的月相。":"完成观察，把发现贴在这里。";

  function setVoice(cues:string[], silent=false) {
    run.cues=cues; voice.setPrompt(cues,!silent);
    byId("dialog-copy").textContent=cues.map(c=>run.course.clips[c]).join("");
  }
  function word(cue?:string, speak=true) {
    wordButtons.forEach(b=>b.setAttribute("aria-pressed",String(!!cue && b.dataset.word===cue)));
    const meaning=byId("word-meaning"); meaning.hidden=!cue; meaning.textContent=cue?run.course.clips[cue]:"";
    if (cue && speak) voice.explain(cue);
  }
  wordButtons.forEach(b=>b.onclick=()=>word(b.dataset.word));
  function actionButton(key:string,label:string,pressed:string|null=null) {
    const button=document.createElement("button"); button.type="button"; button.dataset.choice=key; button.textContent=label;
    if (pressed!==null) button.setAttribute("aria-pressed",pressed);
    choices.append(button); allowed.add(key);
  }
  function draw() {
    const active=document.activeElement;
    const focused=active instanceof HTMLElement && active.matches(":focus-visible") && !!active.closest("#dock, #worksheet");
    const focusKey=focused ? active.dataset.choice : undefined;
    const {course,step}=run, state=course.view(), frame=course.frame(step), station=course.stages[step], final=step===3;
    const template=document.createElement("template"); template.innerHTML=frame.html;
    const source=template.content;
    document.body.dataset.step=String(step); document.body.dataset.phase=station.cue;
    byId("guide-text").textContent=byId("live").textContent=run.feedback || spec.guide(state,step);
    byId("guide-count").textContent=spec.count?.(state,step) ?? (Math.min(step+1,3)+"/3");
    const caption=spec.caption?.(state,step) ?? "";
    byId("stage-caption").textContent=caption; byId("stage-caption").hidden=!caption;
    notes.clear();
    const found=spec.discoveries(state,step);
    for (const [key,label,py] of spec.stamps) if (found[key]) notes.put(key,label,py,found[key]);
    choices.replaceChildren(); allowed=new Set();
    const painting=!!source.querySelector("[data-moon-pad]"), journal=calendar && step===2;
    const history=source.querySelector("details.field-history");
    const worksheet=painting || journal || run.history && !!history;
    if (worksheet) {
      byId("sheet-title").textContent=painting?"画下记忆里的月亮":journal?"我的月亮手记":"我的观察记录";
      content.innerHTML=painting || journal ? frame.html : history!.outerHTML;
      if (run.history) content.querySelector("details")!.open=true;
      annotateChoices(content);
      for (const b of content.querySelectorAll<HTMLElement>("[data-choice]")) allowed.add(b.dataset.choice!);
    }
    sheet.hidden=!worksheet || run.sheetClosed;
    document.body.classList.toggle("sheet-open",!sheet.hidden);
    if (!worksheet) content.replaceChildren();
    byId("sheet-feedback").hidden=!journal || !run.feedback;
    byId("sheet-feedback").textContent=run.feedback;
    if (journal || painting) {
      if (sheet.hidden) actionButton("open-sheet",painting?"打开画板":"打开观察手记");
    } else if (!final) {
      for (const button of source.querySelectorAll<HTMLButtonElement>("button[data-choice]")) {
        const label=button.querySelector(".field-caption")?.textContent ?? button.textContent!;
        actionButton(button.dataset.choice!,label,button.getAttribute("aria-pressed"));
      }
      if (step===0 && history && sheet.hidden) actionButton("history","翻看我的记录");
    }
    annotateChoices(choices);
    advance.hidden=!frame.ready || journal || painting;
    if (!advance.hidden) {
      const text=final?(calendar?"查看观察卡":"查看我的发现"):calendar && step===0?"去排日期":station.advance;
      advance.innerHTML=reading(text,advanceReadings[text] ?? "")+(final?"":" →");
      advance.classList.toggle("ready",!final);
    }
    flatContent();
    scene?.update(state,step);
    if (next) next.hidden=!final || !!beforeDemo;
    if (focused && !active.checkVisibility()) {
      const region=sheet.hidden ? choices : content;
      const same=focusKey && region.querySelector<HTMLButtonElement>(`[data-choice="${CSS.escape(focusKey)}"]:enabled`);
      const fallback=sheet.hidden && !advance.hidden ? advance : region.querySelector<HTMLButtonElement>("button:enabled");
      (same || fallback)?.focus();
    }

    function flatContent() {
      if (flat.hidden) return;
      const host=byId("flat-content");
      byId("flat-station").textContent=station.tab;
      const custom=spec.flat?.(state,step);
      if (custom!==undefined) host.innerHTML=custom;
      else {
        const copy=source.cloneNode(true) as DocumentFragment;
        copy.querySelectorAll(".sense-options, .field-count, .field-history, .entry-form, [data-moon-pad]").forEach(e=>e.remove());
        host.replaceChildren(copy);
      }
      annotateChoices(host);
    }
  }
  function showSummary() {
    byId("summary-badge").textContent=beforeDemo?"演示完成":"观察完成";
    byId("summary-title").textContent=run.course.stages[3].heading;
    byId("replay").textContent="↺ "+run.course.stages[3].advance;
    byId("inspect-again").textContent=beforeDemo?"回到我的实验":"再看实验台";
    byId("summary-result").innerHTML=run.course.frame(3).html;
    byId<HTMLDetailsElement>("dialog-text").open=!byId("transcript").hidden;
    modal.show(); byId("summary-title").focus({preventScroll:true}); modal.celebrate();
  }
  function enter(step:number,cues?:string[],silent=false) {
    run.step=step; run.feedback=""; run.sheetClosed=false; run.history=false;
    const frame=run.course.frame(step);
    draw();
    setVoice(cues ?? frame.cues ?? [run.course.stages[step].cue,...(frame.cue && frame.cue!==run.course.stages[step].cue?[frame.cue]:[])],silent);
    if (step===3) {
      if (!beforeDemo && document.body.dataset.lesson) void completeDaxiangLesson(document.body.dataset.lesson);
      sound("success");
      // Leave the saved card on the desk; children can open their journal summary from the dock.
      if (!calendar || beforeDemo) showSummary();
    }
  }
  function nextStep() {
    if (!run.course.frame(run.step).ready) return;
    if (run.step===3) showSummary(); else enter(run.step+1);
  }
  function choose(key:string) {
    if (key==="open-sheet" || key==="history") {
      run.sheetClosed=false;
      if (key==="history") {run.history=true; draw();}
      else {sheet.hidden=false; document.body.classList.add("sheet-open"); choices.replaceChildren();}
      return;
    }
    if (key==="turn") {scene?.turn?.(.48); return;}
    if (!allowed.has(key)) return;
    const form=content.querySelector("form");
    if (beforeDemo && calendar && (key==="own" || key==="save" && !form?.querySelector('[name="answer"]'))) return;
    const reply=run.course.choose(run.step,key,form?new FormData(form):undefined);
    if (!reply) return;
    if (reply.nextStep!==undefined) {enter(reply.nextStep,reply.cues); return;}
    const wrong=reply.cues.some(c=>["retry","again","compareAgain","invalid"].includes(c));
    if (wrong) {sound("retry"); scene?.retry?.(key);} else sound("pop");
    if (calendar && key==="save" && run.course.frame(2).ready) {
      enter(3,[...reply.cues,"finish"]); return;
    }
    run.feedback=reply.note ?? ""; run.sheetClosed=false;
    draw(); setVoice(reply.cues);
    if (wrong) choices.querySelector('[data-choice="'+key+'"]')?.classList.add("wrong");
  }
  for (const area of [choices,content,flat]) area.addEventListener("click",event=>{
    const b=event.target instanceof Element && event.target.closest<HTMLButtonElement>("button[data-choice]");
    if (b && !b.disabled) choose(b.dataset.choice!);
  });
  byId("labels").addEventListener("click",event=>{
    const tag=event.target instanceof Element && event.target.closest<HTMLElement>(".date-tag");
    if (tag && tag.dataset.choice && run.step===0) choose(tag.dataset.choice);
  });
  content.addEventListener("submit",event=>{event.preventDefault(); choose("save");});
  byId("close-sheet").onclick=()=>{
    if (content.querySelector("[data-moon-pad]")) {choose("stamps"); return;}
    if (run.history) {run.history=false; draw(); return;}
    run.sheetClosed=true; sheet.hidden=true; document.body.classList.remove("sheet-open"); actionButton("open-sheet","打开观察手记");
  };
  advance.onclick=nextStep;
  function availability(active:boolean) {
    document.body.dataset.renderer=active?"3d":"flat"; flat.hidden=active;
    // A lost context may arrive while a child is drawing or typing. Only refresh the flat illustration.
    if (!active) {
      const saved=[...content.childNodes], scroll=sheet.scrollTop; draw();
      if (saved.length) content.replaceChildren(...saved);
      sheet.scrollTop=scroll;
    }
  }
  const stage=createStage(canvas,spec.markings,availability,"#3b5791");
  if (stage) {
    const world=createWorld(stage); scene=spec.scene(world);
    function resolved(key:string) {return scene?.resolve?.(key) ?? key;}
    const targets=new Map([...world.objects.keys()].map(root=>[root,root]));
    const action=(root:Object3D)=>resolved(world.objects.get(root)!);
    let dragX:number|undefined;
    bindPicking(canvas,stage.camera,.14,{objects:targets,engage(){dragX=undefined;},hover(){},
      enabled(root){
        let visible=root.visible; root.traverseAncestors(parent=>{if (!parent.visible) visible=false;});
        const act=action(root); return visible && (act==="turn" || allowed.has(act));
      },
      tap(root){choose(action(root));},canDrag:root=>action(root)==="turn",
      move(_key,point){if (dragX!==undefined) scene?.turn?.((point.x-dragX)*1.2); dragX=point.x;},
      drop(){dragX=undefined;}
    });
    stage.start((dt,time)=>{scene!.tick(dt,time); world.projectLabels();});
  }
  availability(!!stage);

  function demoMode(on:boolean) {
    clearTimeout(demoTimer);
    demo.setAttribute("aria-pressed",String(on)); demo.setAttribute("aria-label",on?"停止演示":"演示"); demo.title=on?"停止演示":"演示";
    byId("demo-icon").textContent=on?"■":"▶"; demo.querySelector(".tool-name")!.textContent=on?"停止":"演示";
  }
  function restore() {
    if (!beforeDemo) return;
    const saved=beforeDemo; beforeDemo=undefined; demoMode(false); voice.stop(); modal.hide();
    run=saved.run; draw();
    content.replaceChildren(...saved.sheetNodes); sheet.scrollTop=saved.scroll; word(saved.word,false);
    setVoice(run.cues,true);
    if (saved.summary) showSummary();
    if (saved.focus?.isConnected) saved.focus.focus({preventScroll:true});
  }
  function startDemo() {
    beforeDemo={run,sheetNodes:[...content.childNodes],word:wordButtons.find(b=>b.getAttribute("aria-pressed")==="true")?.dataset.word,
      focus:document.activeElement instanceof HTMLElement?document.activeElement:null,summary:dialog.open,scroll:sheet.scrollTop};
    modal.hide(); word(); run=makeRun(); demoMode(true); enter(0);
    let i=0;
    function playStep() {
      if (!beforeDemo || i===spec.demo.length) return;
      if (play.hasAttribute("data-speaking")) {demoTimer=window.setTimeout(playStep,180); return;}
      const action=spec.demo[i++];
      if (action==="advance") nextStep();
      else if (action==="example-half") content.querySelector<HTMLInputElement>('[name="answer"][value="half"]')!.checked=true;
      else choose(action);
      if (i<spec.demo.length) demoTimer=window.setTimeout(playStep,1050);
    }
    demoTimer=window.setTimeout(playStep,850);
  }
  function reset() {
    beforeDemo=undefined; demoMode(false); modal.hide(); word(); run=makeRun(); enter(0);
  }
  let swallowClick=false;
  function reclaim(event:Event) {
    const target=event.target instanceof Element?event.target:null;
    if (event.type==="pointerdown") swallowClick=false;
    if (event.type==="click" && swallowClick) {
      swallowClick=false; event.preventDefault(); event.stopImmediatePropagation(); return;
    }
    if (!beforeDemo || !target || target.closest("#demo, #inspect-again, #replay")) return;
    if (target.closest(".tools, #notes-toggle, #voice, #play-voice")) {restore(); return;}
    swallowClick=event.type==="pointerdown";
    event.preventDefault(); event.stopImmediatePropagation(); restore();
  }
  for (const e of ["pointerdown","click","keydown"]) document.addEventListener(e,reclaim,true);
  document.addEventListener("visibilitychange",()=>{if (document.hidden) restore();});
  demo.onclick=()=>beforeDemo?restore():startDemo();
  byId("reset").onclick=byId("replay").onclick=reset;
  byId("inspect-again").onclick=()=>beforeDemo?restore():modal.hide();
  dialog.addEventListener("cancel",event=>{if (beforeDemo) {event.preventDefault(); restore();}});
  byId("dialog-listen").onclick=()=>play.click(); byId("dialog-mute").onclick=()=>mute.click();
  mute.addEventListener("click",()=>{
    const muted=mute.getAttribute("aria-pressed")==="true";
    byId("dialog-mute").textContent=muted?"取消静音":"静音"; byId<HTMLButtonElement>("dialog-listen").disabled=muted;
  });
  enter(0,undefined,true);
}
