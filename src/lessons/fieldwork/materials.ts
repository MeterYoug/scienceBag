import type { Response, Stage } from "../senses/activity";

export { ruby } from "../../dom";
export { option, options, specimens } from "../senses/activity";
export type { Course } from "../senses/activity";
export const plates = "../assets/daxiang/grade-1-first-term/field-notes/";

export function steps(clips: Record<string, string>, entries: [string, string, string, string][]): Stage[] {
  return entries.map(([cue, tab, heading, advance]) => ({ cue, tab, heading, advance, instruction: clips[cue] }));
}

export function say(clips: Record<string, string>, ...cues: string[]): Response {
  return { cues, note: cues.map(key => clips[key]).join("") };
}

export function picture(id: string, alt: string): string {
  return `<img class="field-photo" src="${plates}${id}.webp" alt="${alt}" draggable="false">`;
}

export function tile(id: string, caption: string, choice?: string, selected = false): string {
  const body = picture(id, "") + `<span class="field-caption">${caption}</span>`;
  return choice ? `<button type="button" class="field-tile" data-choice="${choice}" aria-pressed="${selected}">${body}</button>`
    : `<figure class="field-tile">${body}</figure>`;
}

export function note(title: string, body: string): string {
  return `<section class="field-slip"><h3>${title}</h3><p>${body}</p></section>`;
}

export function count(label: string, value: number, total: number): string {
  return `<p class="field-count">${label} ${value}／${total}</p>`;
}
