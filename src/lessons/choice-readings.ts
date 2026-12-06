import readings from "../../content/daxiang/choice-readings.json";
import { annotatedText } from "../catalog-text";

const phrases: Record<string,string> = readings;

// Only annotate printed choices. Preserve authored ruby, diagrams, punctuation, check marks
// and form controls when a lesson redraws its current step.
export function annotateChoices(field: HTMLElement): void {
  for (const control of field.querySelectorAll("button, label:has(input[type=radio])")) {
    const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (node.parentElement?.closest("ruby, svg, [aria-hidden=true]")) continue;
      if (/[\u3400-\u9fff]/u.test(node.data)) texts.push(node);
    }
    for (const node of texts) {
      const fragment = document.createDocumentFragment();
      for (const part of node.data.split(/([\u3400-\u9fff]+)/u)) {
        if (!part) continue;
        const pronunciation = phrases[part];
        if (!pronunciation) { fragment.append(part); continue; }
        const label = document.createElement("span");
        label.className = "choice-reading";
        label.innerHTML = annotatedText(part, pronunciation);
        fragment.append(label);
      }
      node.replaceWith(fragment);
    }
  }
}
