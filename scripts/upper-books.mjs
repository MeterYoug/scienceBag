import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { customPinyin, pinyin } from "pinyin-pro";
import prompts from "../content/daxiang/inquiry-prompts.json" with {type:"json"};

const digits = ["三", "四", "五", "六"];
// These readings depend on what pupils do or observe in the activity.
customPinyin({
  "给水加热":"gěi shuǐ jiā rè", "倒入":"dào rù", "倒出":"dào chū", "倒进":"dào jìn",
  "长出":"zhǎng chū", "长着细根":"zhǎng zhe xì gēn", "结一粒":"jiē yí lì", "结成豆荚":"jiē chéng dòu jiá",
  "隐没":"yǐn mò", "校好的":"jiào hǎo de", "数稳定":"shǔ wěn dìng", "供暖":"gōng nuǎn",
  "供手握持":"gōng shǒu wò chí", "夹取":"jiā qǔ", "载流":"zài liú", "伸长量":"shēn cháng liàng",
  "图中弹簧":"tú zhōng tán huáng", "转轴":"zhuàn zhóu"
});
const reading = text => pinyin(text, {nonZh:"removed"});
const cue = text => createHash("sha256").update(text).digest("hex").slice(0, 24);

function choiceReadings(lesson) {
  const {task} = lesson;
  const labels = [...lesson.samples, ...lesson.choices].map(([text]) => text);
  if (task.kind === "sort") {
    labels.push(...task.bins, ...task.items.map(([text]) => text));
  } else if (task.kind === "order") {
    labels.push(...task.items);
  } else if (task.kind === "measure") {
    labels.push(...task.conditions.map(([text]) => text));
  }
  return Object.fromEntries(labels.map(label => [label, reading(label)]));
}

export async function upperBooks() {
  const volumes = [];
  for (const [index, digit] of digits.entries()) {
    const gradeNumber = index + 3;
    const grade = digit + "年级";
    for (const spring of [false, true]) {
      const term = `grade-${gradeNumber}-${spring ? "second" : "first"}-term`;
      const source = new URL(`../content/daxiang/${term}/coursebook.json`, import.meta.url);
      const book = JSON.parse(await readFile(source, "utf8"));
      const termLabel = spring ? "下册" : "上册";
      const catalog = {
        grade, gradePinyin: reading(grade), termLabel, termPinyin: reading(termLabel),
        units: [], editionNote: book.editionNote
      };
      const activities = {}, words = {}, speech = {};
      for (const [unitIndex, unit] of book.units.entries()) {
        const thumbnail = `plates/unit-${unitIndex + 1}.webp`;
        const lessons = unit.lessons.map(item => {
          const id = `dx-g${gradeNumber}${spring ? "b" : "a"}-p${item.page}`;
          const {word, meaning, task, title, page, number} = item;
          const narration = {
            look: item.question, work: task.prompt, check: item.challenge,
            word: word + "。" + meaning, ...prompts
          };
          const cues = {}, clips = {};
          for (const [key, line] of Object.entries(narration)) {
            cues[key] = cue(line);
            clips[cues[key]] = line;
          }
          activities[id] = {...item, readings: choiceReadings(item), cues, clips, thumbnail, unitTitle: unit.title};
          speech[id] = clips;
          words[id] = [{text: word, pinyin: reading(word), cue: cues.word}];
          return {id, file: id + ".html", activity: id, title, pinyin: reading(title), page, number, thumbnail};
        });
        catalog.units.push({
          label: unit.label, title: unit.title, pinyin: reading(unit.title), page: unit.page, lessons
        });
      }
      volumes.push({
        key: `g${gradeNumber}-${spring ? "spring" : "autumn"}`, term, catalog, words, activities, speech,
        home: "index.html", cover: "plates/cover.webp", inquiry: true
      });
    }
  }
  return volumes;
}
