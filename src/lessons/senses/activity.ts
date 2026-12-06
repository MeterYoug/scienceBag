import { ruby } from "../../dom";

export interface Stage {
  tab: string;
  heading: string;
  instruction: string;
  cue: string;
  advance: string;
}
export interface Frame {
  html: string;
  ready: boolean;
  cue?: string;
  cues?: string[];
  heading?: string;
  instruction?: string;
}
export interface Response {
  cues: string[];
  note?: string;
  nextStep?: number;
}
export interface Course {
  clips: Record<string, string>;
  stages: Stage[];
  frame(step: number): Frame;
  choose(step: number, choice: string, fields?: FormData): Response | undefined;
}

const images = "../assets/daxiang/grade-1-first-term/senses/";
export function photo(id: string, alt: string): string {
  return `<img class="specimen-photo" src="${images}${id}.webp" alt="${alt}" draggable="false">`;
}
export function pictureCard(id: string, label: string, options: { choice?: string; selected?: boolean; alt?: string } = {}): string {
  const picture = photo(id, options.alt ?? "");
  if (!options.choice) return `<figure class="specimen">${picture}<figcaption class="specimen-label">${label}</figcaption></figure>`;
  const pressed = options.selected === undefined ? "" : ` aria-pressed="${options.selected}"`;
  return `<button type="button" class="specimen" data-choice="${options.choice}"${pressed}>${picture}<span class="specimen-label">${label}</span></button>`;
}
export function option(id: string, text: string, selected?: boolean): string {
  const pressed = selected === undefined ? "" : ` aria-pressed="${selected}"`;
  return `<button class="tool-btn sense-option" type="button" data-choice="${id}"${pressed}>${text}</button>`;
}
export function options(...children: string[]): string {
  return `<div class="sense-options">${children.join("")}</div>`;
}
export function specimens(...children: string[]): string {
  return `<div class="specimens">${children.join("")}</div>`;
}
export const fruits = {
  apple: { name: "苹果", label: ruby("苹果", "píng guǒ") },
  banana: { name: "香蕉", label: ruby("香蕉", "xiāng jiāo") },
  orange: { name: "橙子", label: ruby("橙子", "chéng zi") }
};
export type Fruit = keyof typeof fruits;
export function isFruit(value: string): value is Fruit {
  return value === "apple" || value === "banana" || value === "orange";
}
export function fruitChoices(selected?: Fruit): string {
  return specimens(...Object.entries(fruits).map(([id, fruit]) =>
    pictureCard(id, fruit.label, { choice: id, selected: selected === undefined ? undefined : selected === id })));
}
