import { ruby } from "../../dom";
import clips from "../../../content/daxiang/grade-1-first-term/fruit-share-voice.json";
import { option, options, pictureCard, specimens, type Fruit, type Response } from "./activity";

// Each crop comes from the fruit on the photographed example plate (415 × 442).
const pieces = {
  apple: { name: "苹果片", cue: "pieceApple", view: "273 187 108 70", edge: "M278 204 Q297 181 329 190 Q363 193 376 215 Q385 237 351 248 Q311 259 282 241 Q274 231 278 204Z" },
  banana: { name: "香蕉片", cue: "pieceBanana", view: "125 198 81 81", edge: "M129 223 Q134 202 161 200 Q187 195 199 218 Q211 243 193 263 Q178 281 151 275 Q121 267 129 223Z" },
  orange: { name: "橙子瓣", cue: "pieceOrange", view: "142 276 76 105", edge: "M179 280 Q196 267 208 295 Q223 333 201 357 Q180 379 153 378 Q135 377 146 347 Q156 312 179 280Z" }
} as const;
const care = {
  careEye: ruby("眼睛", "yǎn jing"), careEar: ruby("耳朵", "ěr duo"),
  careNose: ruby("鼻子", "bí zi"), careTongue: ruby("舌头", "shé tou"), careSkin: ruby("皮肤", "pí fū")
};
function slice(id: Fruit): string {
  return `<svg class="fruit-slice" viewBox="${pieces[id].view}" aria-hidden="true"><image href="../assets/daxiang/grade-1-first-term/senses/platter.webp" width="415" height="442" clip-path="url(#cut-${id})"/></svg>`;
}
export function fruitExtensions() {
  let open: "" | "plate" | "care" = "";
  const plate:{fruit:Fruit;slot:number}[]=[];
  let selectedSlot=-1;
  const at=(slot:number)=>plate.find(p=>p.slot===slot)?.fruit;
  let habit: keyof typeof care | undefined;
  function workbench(): string {
    const cuts = Object.entries(pieces).map(([id, item]) => `<clipPath id="cut-${id}" clipPathUnits="userSpaceOnUse"><path d="${item.edge}"/></clipPath>`).join("");
    const places=Array.from({length:6},(_,i)=>{
      const fruit=at(i);
      return `<button type="button" class="fruit-place" data-slot="${i}" data-fruit="${fruit??""}" data-choice="slot-${i}" aria-label="第 ${i+1} 格" aria-pressed="${selectedSlot===i}" ${fruit?"disabled":""}>${fruit?slice(fruit):""}</button>`;
    }).join("");
    const choices = (Object.keys(pieces) as Fruit[]).map(id => `<button type="button" class="tool-btn" data-choice="piece-${id}" ${plate.length === 6 ? "disabled" : ""}>${slice(id)}${pieces[id].name}</button>`).join("");
    const description = plate.map(({fruit})=>pieces[fruit].name).join("、") || "还没有水果片";
    const tip = plate.length === 6 ? "盘子摆满了，想换一块就点撤回。" : "点水果片就能摆盘，也可以先选一个空格。";
    return `<svg width="0" height="0" aria-hidden="true" class="cut-defs"><defs>${cuts}</defs></svg>
      <div class="fruit-plate" role="group" aria-label="我的拼盘，${description}">${places}</div>
      <p class="field-note">${tip}</p><div class="sense-options">${choices}
      <button type="button" class="tool-btn" data-choice="undoPiece" ${plate.length ? "" : "disabled"}>撤回一块</button></div>`;
  }
  return {
    html(): string {
      let panel = specimens(pictureCard("platter", "把水果片摆成一朵花", { alt: "香蕉圆片、苹果块和橙子瓣组成的水果拼盘" }));
      if (open === "plate") panel = workbench();
      if (open === "care") {
        const buttons = (Object.keys(care) as Array<keyof typeof care>).map(key => option(key, care[key], habit === key));
        panel = `<div class="clue-card"><p>怎样照顾我们的感官？</p></div>` + options(...buttons) +
          (habit ? `<p class="field-note">${clips[habit]}</p>` : "");
      }
      return panel + options(option("plate", "摆个水果拼盘", open === "plate"), option("care", "保护感官", open === "care"));
    },
    choose(choice: string): Response | undefined {
      if (choice === "plate" || choice === "care") {
        if (open === choice) {
          open = "";
          return { cues: ["finish"] };
        }
        open = choice;
        return { cues: [choice === "plate" ? "makePlate" : "care"] };
      }
      if (open === "plate") {
        const fruit = (Object.keys(pieces) as Fruit[]).find(id => choice === "piece-" + id);
        if(/^slot-[0-5]$/.test(choice)&&!at(Number(choice.slice(5)))){
          selectedSlot=Number(choice.slice(5));return {cues:[],note:"已选第 "+(selectedSlot+1)+" 格。"};
        }
        if (fruit && plate.length < 6) {
          const requested=document.querySelector<HTMLElement>(".fruit-plate")?.dataset.destination;
          const slot=requested===undefined?selectedSlot:Number(requested);
          const dest=slot>=0&&slot<6&&!at(slot)?slot:Array.from({length:6},(_,i)=>i).find(i=>!at(i))!;
          plate.push({fruit,slot:dest});selectedSlot=-1;
          return { cues: [plate.length === 6 ? "plateFull" : pieces[fruit].cue], note: `盘里有 ${plate.length} 块水果。` };
        }
        if (choice === "undoPiece" && plate.length) {
          plate.pop();
          return { cues: ["undoPiece"], note: `盘里有 ${plate.length} 块水果。` };
        }
      }
      if (open === "care" && Object.hasOwn(care, choice)) {
        habit = choice as keyof typeof care;
        return { cues: [habit] };
      }
    }
  };
}
