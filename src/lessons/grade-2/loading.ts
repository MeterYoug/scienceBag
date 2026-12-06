import { annotatedText } from "../../catalog-text";
import { option, options } from "../senses/activity";

interface LoadTest {
  samples: [text: string, pinyin: string, note: string, value: number][];
}

// Add one weight at a time, using the last stable reading for each model.
export function loadingTest(test: LoadTest, activity: string) {
  const recorded = new Set<number>();
  let model = -1;
  let weight = 0;
  const bridge = activity === "paper-bridge";
  return {
    render(review = false) {
      const rows = test.samples.map(([label,pinyin, ,value],i) => {
        const result = recorded.has(i) ? value + ' 块' : '待测';
        return '<li data-trial-result="' + i + '" data-recorded="' + recorded.has(i) + '"><span>' + annotatedText(label,pinyin) + '</span><strong>' + result + '</strong></li>';
      });
      const readings = '<ul class="trial-readings" aria-label="最多稳稳托住的砝码">' + rows.join("") + '</ul>';
      if (review) return readings;
      const selector = options(...test.samples.map(([label,pinyin],i) => option("trial-" + i,annotatedText(label,pinyin),i===model)));
      if (model === -1) return selector + readings;
      const failed = weight > test.samples[model][3];
      const pieces = '<i></i>'.repeat(weight);
      const board = '<div data-weight="' + weight + '" class="load-demo ' + (bridge ? 'bridge-demo' : 'boat-demo') + (model ? ' alternate' : '') + (failed ? ' tipped' : '') + '" aria-hidden="true"><div class="load-model"><span class="load-counters">' + pieces + '</span><span class="load-base"></span></div></div>';
      const add = failed ? "" : options(option("add-weight",annotatedText("放一块砝码","fàng yí kuài fá mǎ")));
      const status = failed ? (bridge ? "纸面撑不住了。" : "船开始进水了。") : "已经放了 " + weight + " 块";
      return selector + board + '<p class="investigation-note">' + status + '</p>' + add + readings;
    },
    ready() { return recorded.size === test.samples.length; },
    choose(id: string) {
      if (/^trial-\d+$/.test(id)) {
        const selected = Number(id.slice(6));
        if (!test.samples[selected]) return;
        model = selected;
        weight = 0;
        return ["experiment"];
      }
      if (id !== "add-weight" || model === -1 || weight > test.samples[model][3]) return;
      weight++;
      if (weight <= test.samples[model][3]) return [];
      recorded.add(model);
      return ["trial" + model];
    }
  };
}
