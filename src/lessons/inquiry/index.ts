import { annotatedText } from "../../catalog-text";
import { mountCourses } from "../course-player";
import { option, options, type Course } from "../senses/activity";

type Pair = [label: string, text: string];
type Task =
  | {kind: "sort"; prompt: string; bins: string[]; items: [string, number][]}
  | {kind: "order"; prompt: string; items: string[]}
  | {kind: "measure"; prompt: string; axis: string; unit: string; conditions: [string, number][]};

interface Inquiry {
  title: string;
  question: string;
  action: string;
  samples: Pair[];
  challenge: string;
  choices: Pair[];
  answer: number;
  task: Task;
  unitTitle: string;
  thumbnail: string;
  readings: Record<string, string>;
  cues: Record<string, string>;
  clips: Record<string, string>;
}

function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function count(action: string, done: number, total: number): string {
  return `<p class="inquiry-count" data-placed="${done}">${action} ${done}／${total}</p>`;
}

function shuffledSteps(length: number): number[] {
  const indices = Array.from({length}, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  if (length > 1 && indices.every((value, index) => value === index)) indices.push(indices.shift()!);
  return indices;
}

type Label = (text: string) => string;
interface Workbench {
  render(review?: boolean): string;
  ready(): boolean;
  select(index: number): boolean;
}

function makeWorkbench(task: Task, label: Label): Workbench {
  if (task.kind === "sort") {
    let placed = 0;
    return {
      ready: () => placed === task.items.length,
      select(index) {
        if (task.items[placed]?.[1] !== index) return false;
        placed++;
        return true;
      },
      render(review = false) {
        const current = task.items[placed];
        const card = current && !review
          ? `<div class="inquiry-card"><small>待分类</small><strong>${label(current[0])}</strong></div>` +
            options(...task.bins.map((bin, i) => option("bin-" + i, label(bin))))
          : "";
        const bins = task.bins.map((bin, i) => {
          const items = task.items.slice(0, placed).filter(([, category]) => category === i);
          const contents = items.map(([name]) => "<li>" + label(name) + "</li>").join("");
          return `<section class="inquiry-bin"><h3>${label(bin)}</h3><ul>${contents}</ul></section>`;
        });
        return card + '<div class="inquiry-bins">' + bins.join("") + "</div>" +
          (review ? "" : count("已归类", placed, task.items.length));
      }
    };
  }
  if (task.kind === "order") {
    const order = shuffledSteps(task.items.length);
    let placed = 0;
    return {
      ready: () => placed === task.items.length,
      select(index) {
        if (index !== placed || placed >= task.items.length) return false;
        placed++;
        return true;
      },
      render(review = false) {
        const remaining = order.filter(i => i >= placed);
        const choices = review || !remaining.length ? "" :
          options(...remaining.map(i => option("order-" + i, label(task.items[i]))));
        const steps = task.items.slice(0, placed).map(name => "<li>" + label(name) + "</li>");
        return choices + '<ol class="inquiry-sequence" aria-label="已排好的步骤">' + steps.join("") + "</ol>" +
          (review ? "" : count("已排好", placed, task.items.length));
      }
    };
  }

  const measured = new Set<number>();
  const values = task.conditions.map(([, value]) => value);
  const minimum = Math.min(0, ...values);
  const maximum = Math.max(0, ...values);
  // Each row uses the same scale. A zero-only series has a single mark at the centre.
  const position = (value: number) => maximum === minimum ? 50 : 100 * (value - minimum) / (maximum - minimum);
  const zero = position(0);
  return {
    ready: () => measured.size === task.conditions.length,
    select(index) {
      if (!task.conditions[index]) return false;
      measured.add(index);
      return true;
    },
    render(review = false) {
      const choices = review ? "" : '<p class="inquiry-hint">点选条件，查看相应的课堂示例读数。</p>' +
        options(...task.conditions.map(([name], i) => option("measure-" + i, label(name), measured.has(i))));
      const rows = task.conditions.map(([name, value], i) => {
        const needle = position(value);
        const graph = measured.has(i)
          ? `<span class="inquiry-track" aria-hidden="true" style="--zero:${zero}%;--start:${Math.min(zero,needle)}%;--width:${Math.abs(needle-zero)}%;--end:${needle}%"><i></i></span>` +
            `<strong>${value} ${escapeText(task.unit)}</strong>`
          : '<span class="inquiry-pending">待测</span>';
        return `<tr data-trial-result="${i}" data-recorded="${measured.has(i)}"><th scope="row">${label(name)}</th><td><div>${graph}</div></td></tr>`;
      });
      return choices + `<table class="inquiry-table"><caption>${escapeText(task.axis)}（课堂示例）</caption>` +
        '<thead><tr><th scope="col">条件</th><th scope="col">读数</th></tr></thead><tbody>' +
        rows.join("") + "</tbody></table>" + (review ? "" : count("已测量", measured.size, task.conditions.length));
    }
  };
}

type SampleModel={model:string;label:string;value?:number;unit?:string};
function createInquiry(data: Inquiry, specimens: {observe:SampleModel[];experiment:SampleModel[]}): Course {
  const {samples, choices, task, cues} = data;
  const seen = new Set<number>();
  let currentSample = 0;
  let answer = -1;
  function label(text: string): string {
    return '<span class="choice-reading">' + annotatedText(escapeText(text), data.readings[text]) + "</span>";
  }
  const bench = makeWorkbench(task, label);
  const benchPrefix = task.kind === "sort" ? "bin" : task.kind;
  const taskTitle = {measure: "量一量", sort: "分分类", order: "排顺序"}[task.kind];
  const conclusion = choices[data.answer][1];
  const record = () => '<dl class="inquiry-record">' + samples.map(([name, text], i) => seen.has(i)
    ? `<div><dt>${label(name)}</dt><dd>${escapeText(text)}</dd></div>` : "").join("") + "</dl>";
  const summary = () => '<details class="inquiry-review"><summary>' +
    annotatedText("查看探究记录", "chá kàn tàn jiū jì lù") + "</summary>" + record() + bench.render(true) + "</details>";
  return {
    clips: data.clips,
    stages: [
      {tab:"看线索", heading:data.question, instruction:data.action, cue:cues.look, advance:"去动手"},
      {tab:taskTitle, heading:taskTitle, instruction:task.prompt, cue:cues.work, advance:"找证据"},
      {tab:"找证据", heading:data.challenge, instruction:"根据刚才的探究记录，选择有证据支持的答案。", cue:cues.check, advance:"记下发现"},
      {tab:"完成", heading:"我的发现", instruction:conclusion, cue:cues.done, advance:"再做一次"}
    ],
    frame(step) {
      if (step === 0) {
        const sample=specimens.observe[currentSample];
        const caption=label(sample.label);
        const matches=specimens.experiment.filter(item=>item.model===sample.model);
        const reading=matches.find(item=>item.label===sample.label)??(matches.length===1?matches[0]:undefined);
        const measurement=task.kind==="measure"&&seen.has(currentSample)&&reading?.value!==undefined&&
          (reading.label===sample.label||samples[currentSample][1].includes(String(reading.value)))
          ? `<span class="inquiry-reading">${escapeText(task.axis)}　${reading.value} ${escapeText(task.unit)}</span>`:"";
        const image = "../assets/daxiang/inquiry/models/" + sample.model + ".webp";
        const sampleChoices = options(...samples.map(([name], i) => option("see-" + i, label(name), seen.has(i))));
        return {
          html:`<div class="inquiry-observe"><figure><img src="${escapeText(image)}" alt="${escapeText(samples[currentSample][1])}" draggable="false"><figcaption>${caption}${measurement}</figcaption></figure><div>` +
            sampleChoices + count("已观察", seen.size, samples.length) + "</div></div>" + record(),
          ready:seen.size === samples.length
        };
      }
      if (step === 1) return {html:bench.render(), ready:bench.ready(), cues:[cues.work, cues[task.kind]]};
      if (step === 2) return {
        html:options(...choices.map(([text], i) => option("answer-" + i, label(text), answer === i))) + summary(),
        ready:answer === data.answer
      };
      return {html:summary(), ready:true};
    },
    choose(step, choice) {
      const match = /^(see|bin|order|measure|answer)-(\d+)$/.exec(choice);
      if (!match) return;
      const [, prefix, rawIndex] = match;
      const index = Number(rawIndex);
      if (step === 0 && prefix === "see" && samples[index]) {
        currentSample=index;
        seen.add(index);
        return {cues:[], note:`已记录「${samples[index][0]}」。`};
      }
      if (step === 1 && prefix === benchPrefix) {
        if (!bench.select(index)) return {cues:[cues.retry], note:data.clips[cues.retry]};
        return {cues:[], note:bench.ready() ? "记录已齐，可以找证据了。" : "已记下这一项。"};
      }
      if (step === 2 && prefix === "answer" && choices[index]) {
        answer = index;
        return {cues:index === data.answer ? [] : [cues.retry], note:choices[index][1]};
      }
    }
  };
}

const data: Inquiry = JSON.parse(document.getElementById("inquiry-data")!.textContent!);
const {activity} = document.body.dataset;
const title = document.querySelector("h1")!;
const titleReading = title.querySelector("rt")!.textContent!;
title.innerHTML = annotatedText(escapeText(data.title), titleReading);
const models=JSON.parse(document.getElementById("school-specimens")!.textContent!);
mountCourses({[activity!]: () => createInquiry(data, models)}, "../assets/daxiang/inquiry/");
