import { annotatedText } from "../../catalog-text";
import { option, options, type Course } from "../senses/activity";
import { loadingTest } from "./loading";

export type Label = [text: string, pinyin: string];
type Observation = [text: string, pinyin: string, note: string];
type Trial = [text: string, pinyin: string, note: string, value: number];
type Sorted = [text: string, pinyin: string, bin: number, note: string];
type Ordered = [text: string, pinyin: string, position: number];

type Experiment = {prompt: string} & (
  | {kind: "compare"; unit: string; max: number; samples: Trial[]}
  | {kind: "sort"; bins: Label[]; samples: Sorted[]}
  | {kind: "order"; samples: Ordered[]}
);

export interface Investigation {
  question: string;
  observe: {prompt: string; samples: Observation[]};
  experiment: Experiment;
  evidence: {prompt: string; answers: Label[]; correct: number; summary: string};
}

interface Station {
  render(review?: boolean): string;
  ready(): boolean;
  choose(id: string): string[] | undefined;
}

export function reading(label: Label): string {
  return annotatedText(...label);
}

function buttons(samples: Label[], prefix: string, selected: Set<number> = new Set()): string {
  return options(...samples.map((label, i) => option(prefix + i, reading(label), selected.has(i))));
}

function note(text: string): string {
  return '<p class="investigation-note">' + text + '</p>';
}

function count(ready: number, total: number): string {
  return '<p class="investigation-count" data-placed="' + ready + '">已记录 ' + ready + '／' + total + '</p>';
}

function comparison(test: Extract<Experiment, {kind: "compare"}>, activity: string): Station {
  const seen = new Set<number>();
  let active = -1;
  function readings() {
    const rows = test.samples.map((sample, i) => {
      const value = sample[3];
      const meter = seen.has(i)
        ? '<meter min="0" max="' + test.max + '" value="' + value + '" aria-label="' + sample[0] + '"></meter><strong>' + value + ' ' + test.unit + '</strong>'
        : '<span class="awaiting">待测</span>';
      return '<li data-trial-result="' + i + '" data-recorded="' + seen.has(i) + '"><span>' + reading([sample[0],sample[1]]) + '</span>' + meter + '</li>';
    });
    return '<ul class="trial-readings" aria-label="示例读数">' + rows.join("") + '</ul>';
  }
  function actionView() {
    if (active === -1) return "";
    const value = test.samples[active][3];
    if (activity === "bubble-links") {
      return '<div class="bubble-test" aria-hidden="true"><span style="--diameter:' + (value * 22) + 'px"></span></div>';
    }
    if (activity === "paper-rotor") {
      return '<div class="rotor-test" aria-hidden="true"><span style="--fall:' + value + 's;--revs:' + value * 4 + ';--wing:' + (active ? "70px" : "47px") + '"></span></div>';
    }
    if (activity !== "push-and-pull") return "";
    const offset = value * (active === 2 ? -12.5 : 12.5);
    return '<div class="cart-track" aria-hidden="true"><span style="--travel:' + offset + '%"></span></div>';
  }
  return {
    render(review = false) {
      const labels = test.samples.map(([text,pinyin]): Label => [text,pinyin]);
      return (review ? "" : buttons(labels,"trial-",seen) + actionView()) + readings();
    },
    ready: () => seen.size === test.samples.length,
    choose(id) {
      if (!/^trial-\d+$/.test(id)) return;
      const i = Number(id.slice(6));
      if (!test.samples[i]) return;
      seen.add(i);
      active = i;
      return ["trial" + i];
    }
  };
}

function classify(test: Extract<Experiment, {kind: "sort"}>): Station {
  let placed = 0;
  return {
    render() {
      const current = test.samples[placed];
      const choices = current
        ? '<div class="sorting-card"><strong>' + reading([current[0],current[1]]) + '</strong>' + note(current[3]) + '</div>'
          + buttons(test.bins, "bin-")
        : "";
      const bins = test.bins.map((bin, i) => {
        const inside = test.samples.slice(0,placed).filter(sample => sample[2] === i);
        return '<li><strong>' + reading(bin) + '</strong><span>' + inside.map(sample => sample[0]).join(" · ") + '</span></li>';
      });
      return choices + '<ul class="sorting-bins" aria-label="已分类的记录">' + bins.join("") + '</ul>' + count(placed, test.samples.length);
    },
    ready: () => placed === test.samples.length,
    choose(id) {
      const current = test.samples[placed];
      if (!current || !/^bin-\d+$/.test(id)) return;
      if (Number(id.slice(4)) !== current[2]) return ["sharedRetry"];
      placed++;
      return [placed === test.samples.length ? "sharedYes" : "sharedNext"];
    }
  };
}

function sequence(test: Extract<Experiment, {kind: "order"}>): Station {
  const chosen: number[] = [];
  const cards = test.samples.map(([text, pinyin, position]) => ({label:[text,pinyin] as Label, position}));
  const mixed = [...cards.slice(1), cards[0]];
  return {
    render() {
      const remaining = mixed.filter(card => !chosen.includes(card.position));
      const selections = remaining.map(card => option("order-" + card.position, reading(card.label)));
      return (selections.length ? options(...selections) : "")
        + '<ol class="ordered-record" aria-label="排序记录">' + chosen.map((_,i) => {
          const card = cards.find(item => item.position === i)!;
          return '<li>' + reading(card.label) + '</li>';
        }).join("") + '</ol>' + count(chosen.length,test.samples.length);
    },
    ready: () => chosen.length === cards.length,
    choose(id) {
      if (chosen.length === cards.length || !/^order-\d+$/.test(id)) return;
      const position = Number(id.slice(6));
      if (position !== chosen.length) return ["sharedRetry"];
      chosen.push(position);
      return ["sharedOrder"];
    }
  };
}

function picture(src: string): string {
  return '<figure class="investigation-photo"><img src="' + src + '" alt="本课观察示意图" draggable="false"></figure>';
}

export function investigation(spec: Investigation, activity: string, image: string, clips: Record<string,string>): Course {
  const experiment = spec.experiment;
  let test: Station;
  if (experiment.kind === "sort") test = classify(experiment);
  else if (experiment.kind === "order") test = sequence(experiment);
  else if (activity === "paper-bridge" || activity === "foil-boat") test = loadingTest(experiment,activity);
  else test = comparison(experiment,activity);

  const checked = new Set<number>();
  let answer = -1;
  const choiceLabels = spec.observe.samples.map(([label,pinyin]): Label => [label,pinyin]);
  return {
    clips,
    stages:[
      {tab:"看线索", heading:spec.question, instruction:spec.observe.prompt, cue:"look", advance:"去试一试"},
      {tab:"动手试", heading:"动手留下记录", instruction:experiment.prompt, cue:"experiment", advance:"找证据"},
      {tab:"找证据", heading:spec.evidence.prompt, instruction:"想一想刚才得到的记录，选出有证据的一项。", cue:"check", advance:"记下发现"},
      {tab:"完成", heading:"我的发现", instruction:spec.evidence.summary, cue:"finish", advance:"再做一次"}
    ],
    frame(step) {
      if (step === 0) return {
        html:picture(image) + buttons(choiceLabels,"see-",checked) + count(checked.size,choiceLabels.length),
        ready:checked.size === choiceLabels.length
      };
      if (step === 1) return {html:test.render(),ready:test.ready()};
      if (step === 2) return {
        html:test.render(true) +
          buttons(spec.evidence.answers,"answer-",new Set([answer])), ready:answer === spec.evidence.correct
      };
      return {html:picture(image) + test.render(true),ready:true};
    },
    choose(step,id) {
      let cues: string[] | undefined;
      if (step === 0 && id.startsWith("see-")) {
        const i = Number(id.slice(4));
        if (!choiceLabels[i]) return;
        checked.add(i);
        cues = ["seen" + i];
      }
      if (step === 1) cues = test.choose(id);
      if (step === 2 && id.startsWith("answer-")) {
        answer = Number(id.slice(7));
        cues = answer === spec.evidence.correct ? ["sharedYes"] : ["sharedRetry"];
      }
      if (cues) return {cues,note:cues.map(cue => clips[cue]).join("")};
    }
  };
}
