import { Vector3 } from "three";
import type { Part } from "./workbench-models";
import type { LabStage } from "./stage";
import { annotatedText } from "../catalog-text";

const readings: Record<string,string> = {
  "放大":"fàng dà","全景":"quán jǐng", "模型":"mó xíng", "插图":"chā tú", "换个角度":"huàn ge jiǎo dù",
  "水果拼盘":"shuǐ guǒ pīn pán", "苹果":"píng guǒ", "香蕉":"xiāng jiāo", "橙子":"chéng zi",
  "观察纯水":"guān chá chún shuǐ", "瓶盖":"píng gài", "压一下":"yā yí xià",
  "回形针":"huí xíng zhēn", "木片":"mù piàn", "望远镜":"wàng yuǎn jìng", "纯水":"chún shuǐ", "花心":"huā xīn", "叶脉":"yè mài", "凉水":"liáng shuǐ", "温热水":"wēn rè shuǐ", "温水":"wēn shuǐ",
  "抽气筒":"chōu qì tǒng", "棉被":"mián bèi", "哈勃":"hā bó", "塔顶":"tǎ dǐng", "注射器":"zhù shè qì",
  "纸风车":"zhǐ fēng chē", "扇子":"shàn zi", "关节酢浆草":"guān jié cù jiāng cǎo", "气袋":"qì dài", "让纸条动":"ràng zhǐ tiáo dòng", "试吸":"shì xī", "换薄片":"huàn báo piàn"
};
export function labelReading(element: HTMLElement, text: string) {
  const words = document.createElement("span");
  words.className = "choice-reading";
  words.innerHTML = annotatedText(text,readings[text]);
  element.replaceChildren(words);
}

const ns = "http://www.w3.org/2000/svg";
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
// Fixed label positions leave the specimen unobstructed. The line endpoint follows the moving part.
const callouts: Record<string, Record<string, [number, number]>> = {
  "body-directions": {"place-1":[.50,.13],"place-3":[.14,.47],"place-5":[.85,.47],"place-7":[.50,.87],turn:[.81,.20]},
  "campus-compass": {"place-0":[.17,.15],"place-1":[.62,.13],"place-5":[.84,.60],"place-7":[.39,.86]},
  "animal-album": {ears:[.19,.17],tail:[.83,.63],beak:[.17,.13],feather:[.80,.84],pattern:[.79,.65],antennae:[.20,.22]},
  "rabbit-watch": {ears:[.14,.20], tail:[.87,.47], legs:[.77,.88]},
  "wheat-watch": {ear:[.75,.14], stem:[.78,.55], root:[.75,.86], leaf:[.19,.46]},
  "plant-id": {center:[.83,.19],petals:[.18,.18],leaflets:[.82,.82],pink:[.18,.17],purple:[.83,.17]},
  "plant-features": {tree:[.19,.16],berry:[.82,.14],berryLeaf:[.17,.16],treeFlower:[.82,.14]},
  "magnet-play": {clip:[.18,.14],wood:[.84,.77],left:[.14,.50],right:[.85,.52],up:[.53,.14],down:[.55,.88]},
  "air-in-bottle": {squeeze:[.83,.60],open:[.20,.17],bubble:[.81,.17]},
  "sky-tools": {fast:[.78,.16],dish:[.78,.16],lens:[.17,.16],hubble:[.80,.15]},
  "water-temperature": {cup1:[.16,.15],cup2:[.82,.15],cup3:[.16,.84],cup4:[.82,.84],coolHand:[.17,.18],warmHand:[.82,.18],dip:[.51,.85]},
  "water-features": {milk:[.13,.14],vinegar:[.50,.12],pure:[.86,.14],salt:[.21,.86],juice:[.77,.86]},
  "magnet-test": {iron:[.13,.14],wood:[.50,.13],copper:[.86,.14],nickel:[.23,.85],alu:[.76,.85]},
  "water-wheel": {axle:[.14,.48], bucket:[.43,.13], trough:[.79,.52]},
  "draw-ant": {body:[.73,.20], legs:[.74,.80], feelers:[.16,.22]}
};

export function modelLabels(host: HTMLElement, guides: SVGElement, activity: string) {
  const point = new Vector3();
  type Tag = {part: Part; key: string; button: HTMLButtonElement; line: SVGLineElement; dot: SVGCircleElement};
  const tags: Tag[] = [];
  function clear() {
    tags.length = 0;
    host.replaceChildren();
    guides.replaceChildren();
  }
  function add(part: Part, key: string, source: HTMLButtonElement) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "model-callout";
    button.dataset.modelKey = key;
    if (part.text) {
      labelReading(button,part.text);
      if (source.textContent?.includes("✓")) button.append(" ✓");
    }
    else {
      const copy = source.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('svg,img,[aria-hidden="true"]:not(rt)').forEach(child => child.remove());
      // Keep authored ruby, including multi-character readings. Discard layout wrappers from the flat view.
      function append(node: Node) {
        if (node.nodeType === Node.TEXT_NODE || node instanceof Element && node.matches("ruby"))
          button.append(node.cloneNode(true));
        else node.childNodes.forEach(append);
      }
      copy.childNodes.forEach(append);
    }
    const name = button.cloneNode(true) as HTMLElement;
    name.querySelectorAll("rt").forEach(rt => rt.remove());
    const text = name.textContent?.trim() ?? "";
    if (!text || text.length > 9) return;
    button.setAttribute("aria-label", text.replace(/\s*✓/g,"，已观察").trim());
    const pressed = source.getAttribute("aria-pressed");
    if (pressed !== null) button.setAttribute("aria-pressed", pressed);
    const line = document.createElementNS(ns,"line");
    const dot = document.createElementNS(ns,"circle");
    dot.setAttribute("r","3");
    guides.append(line, dot);
    host.append(button);
    tags.push({part, key, button, line, dot});
  }
  function position(stage: LabStage, width: number, height: number, hovered: Part | null) {
    const placed: {x:number; y:number; w:number; h:number}[] = [];
    const sizes = tags.map(({button}) => [button.offsetWidth,button.offsetHeight]);
    tags.forEach(({part,key,button,line,dot},i) => {
      point.copy(part.label);
      const tip = stage.projectToScreen(part.object.localToWorld(point));
      const [w,h] = sizes[i], dock = callouts[activity]?.[key];
      const dockWidth = Math.min(width,height*1.45);
      const x = clamp(dock ? width/2+(dock[0]-.5)*dockWidth : tip.x, w/2+5, width-w/2-5);
      const baseY = dock ? dock[1]*height : tip.y - h/2 - 14;
      const ys = [0, -1, 1, -2, 2, -3, 3].map(n => clamp(baseY+n*(h+5), h/2+5, height-h/2-5));
      const y = ys.find(y => placed.every(b => Math.abs(x-b.x) >= (w+b.w)/2+3 || Math.abs(y-b.y) >= (h+b.h)/2+3)) ?? ys[0];
      placed.push({x,y,w,h});
      button.style.transform = `translate(${Math.round(x-w/2)}px,${Math.round(y-h/2)}px)`;
      button.classList.toggle("over", part === hovered);
      line.setAttribute("x1", String(x)); line.setAttribute("y1", String(y));
      line.setAttribute("x2", String(tip.x)); line.setAttribute("y2", String(tip.y));
      dot.setAttribute("cx", String(tip.x)); dot.setAttribute("cy", String(tip.y));
    });
  }
  return {add,clear,position};
}
