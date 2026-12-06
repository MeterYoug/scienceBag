import manuscripts from "../../../content/daxiang/grade-1-second-term/speech.json";
import { option, options } from "../senses/activity";
import type { Course } from "../senses/activity";

export { option, options };
export type Choice = readonly [id: string, label: string];
export type Sample = readonly [id: string, label: string, image?: string];
export type Question = { cue: string; answers: Choice[]; correct: string; picture?: string };
export interface Task {
  view(): string;
  ready(): boolean;
  act(id: string): string[] | undefined;
  prompt?(): string[];
}
export type Station = [tab: string, cue: string, heading: string, next: string, task: Task];
export type LessonName = Exclude<keyof typeof manuscripts, "shared">;

export function photo(id: string, alt = ""): string {
  return `<img class="spring-photo" src="../assets/daxiang/grade-1-second-term/plates/${id}.webp" alt="${alt}" draggable="false">`;
}
export function plate(id: string, caption: string): string {
  return `<figure class="spring-plate">${photo(id)}<figcaption>${caption}</figcaption></figure>`;
}
export function slip(title: string, body: string): string {
  return `<section class="spring-note"><h3>${title}</h3><p>${body}</p></section>`;
}
export function tally(n: number, total: number): string {
  return `<p class="spring-tally">已记录 ${n}／${total}</p>`;
}
export function buttons(items: readonly Choice[], selected: (id: string) => boolean = () => false): string {
  return options(...items.map(([id,label]) => option(id,label,selected(id))));
}
export function voiceOf(activity: LessonName): Record<string,string> {
  return { ...manuscripts.shared, ...manuscripts[activity] };
}
export function lesson(name: LessonName, stations: Station[], title: string, record: () => string): Course {
  const clips=voiceOf(name);
  const stages=stations.map(([tab,cue,heading,advance])=>({tab,cue,heading,advance,instruction:clips[cue]}));
  stages.push({tab:"完成",cue:"finish",heading:title,advance:"再做一次",instruction:clips.finish});
  return {clips,stages,
    frame(i) {
      if (i===stations.length) return {html:record(),ready:true};
      const task=stations[i][4];
      const cues=[stages[i].cue,...(task.prompt?.() ?? []).filter(cue=>cue!==stages[i].cue)];
      return {html:task.view(),ready:task.ready(),cues,instruction:cues.map(cue=>clips[cue]).join("")};
    },
    choose(i,id) {
      const cues=stations[i]?.[4].act(id);
      if (cues?.length) return {cues,note:cues.map(cue=>clips[cue]).join("")};
    }
  };
}

// An observation page can be revisited in any order. The child sees the evidence for the active item.
export function observations(clips: Record<string,string>, items: Sample[], display?: (active: string) => string): Task {
  const seen=new Set<string>();
  let active="";
  function image() {
    if (display) return display(active);
    const item=items.find(([id])=>id===active) ?? items[0];
    return item[2] ? plate(item[2],item[1]) : "";
  }
  return {
    view:()=>image()+buttons(items.map(([id,label])=>[id,label]),id=>seen.has(id))+
      (active?slip("我观察到",clips[active]):"")+tally(seen.size,items.length),
    ready:()=>seen.size===items.length,
    act(id) { if (items.some(([key])=>key===id)) {active=id;seen.add(id);return [id];} }
  };
}

export function prediction(items: Choice[], picture: () => string, picked: (key: string) => void): Task {
  let choice="";
  return {view:()=>picture()+buttons(items,id=>id===choice),ready:()=>!!choice,
    act(id) { if (items.some(([key])=>key===id)) {choice=id;picked(id);return ["sharedPick"];} }
  };
}

type Feature = [id: string, label: string, labelX: number, labelY: number, tipX: number, tipY: number];
export function featureStudy(clips: Record<string,string>, image: string, alt: string, parts: Feature[]): Task {
  const seen=new Set<string>();let active="";
  const guides=parts.map(([, ,x,y,tipX,tipY])=>`<path d="M${x} ${y}L${tipX} ${tipY}"/><circle cx="${tipX}" cy="${tipY}" r="1.3"/>`).join("");
  return {
    view() {
      const pins=parts.map(([key,label,x,y])=>`<button type="button" class="specimen-pin" style="left:${x}%;top:${y}%" data-choice="${key}" aria-pressed="${key===active}">${label}${seen.has(key)?" ✓":""}</button>`).join("");
      return `<div class="feature-sheet">${photo(image,alt)}<svg class="feature-guides" viewBox="0 0 100 100" aria-hidden="true">${guides}</svg>${pins}</div>`+
        tally(seen.size,parts.length)+(active?slip("我观察到",clips[active]):"");
    },
    ready:()=>seen.size===parts.length,
    act(id) {if (parts.some(([key])=>key===id)) {seen.add(id);active=id;return [id];}}
  };
}

export function ordered(items: Choice[], sequence: string[], title: string, display: () => string = () => ""): Task {
  const picked: string[]=[];
  return {
    view:()=>display()+buttons(items,id=>picked.includes(id))+slip(title,picked.map(key=>items.find(([id])=>id===key)![1]).join("　→　") || "点选第一步。"),
    ready:()=>picked.length===sequence.length,
    act(id) {
      if (picked.length===sequence.length || !items.some(([key])=>id===key)) return;
      if (id!==sequence[picked.length]) return ["sharedRetry"];
      picked.push(id);return ["sharedOrder"];
    }
  };
}
export function questions(clips: Record<string,string>, rounds: Question[], before: () => string = () => ""): Task {
  let answered=0;
  const at=()=>rounds[Math.min(answered,rounds.length-1)];
  return {
    prompt:()=>answered < rounds.length ? [at().cue] : [],
    view() {
      const q=at();
      return before()+(q.picture?plate(q.picture,"观察线索"):"")+
        (answered===rounds.length?slip("这组问题答好了",rounds.map(round=>round.answers.find(([id])=>id===round.correct)![1]).join("　·　")):
          slip("听一听，找答案",clips[q.cue])+buttons(q.answers))+tally(answered,rounds.length);
    },
    ready:()=>answered===rounds.length,
    act(id) {
      const q=at();
      if (answered===rounds.length || !q.answers.some(([key])=>key===id)) return;
      if (id!==q.correct) return ["sharedRetry",q.cue];
      answered++;return answered<rounds.length?["sharedYes",at().cue]:["sharedYes"];
    }
  };
}

export function collect(items: Choice[], correct: readonly string[], before: () => string, title: string): Task {
  const found=new Set<string>();
  return {
    view:()=>before()+buttons(items,id=>found.has(id))+slip(title,items.filter(([id])=>found.has(id)).map(([,label])=>label).join("　·　")||"把有证据的选项收进来。"),
    ready:()=>found.size===correct.length,
    act(id) {
      if (!items.some(([key])=>key===id)) return;
      if (!correct.includes(id)) return ["sharedRetry"];
      found.add(id);return ["sharedYes"];
    }
  };
}
