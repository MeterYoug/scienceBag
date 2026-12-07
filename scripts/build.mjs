import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import {writeRenjiao,editionLinks} from "./renjiao-book.mjs";
import daxiang from "../content/daxiang/grade-1-first-term/catalog.json" with { type: "json" };
import vocabulary from "../content/daxiang/grade-1-first-term/vocabulary.json" with { type: "json" };
import spring from "../content/daxiang/grade-1-second-term/catalog.json" with { type: "json" };
import springWords from "../content/daxiang/grade-1-second-term/vocabulary.json" with { type: "json" };
import springSpeech from "../content/daxiang/grade-1-second-term/speech.json" with { type: "json" };
import gradeTwo from "../content/daxiang/grade-2-first-term/catalog.json" with { type: "json" };
import gradeTwoSpring from "../content/daxiang/grade-2-second-term/catalog.json" with { type: "json" };
import gradeTwoActivities from "../content/daxiang/grade-2-first-term/activities.json" with { type: "json" };
import gradeTwoSpringActivities from "../content/daxiang/grade-2-second-term/activities.json" with { type: "json" };
import gradeTwoWords from "../content/daxiang/grade-2-first-term/vocabulary.json" with { type: "json" };
import gradeTwoSpringWords from "../content/daxiang/grade-2-second-term/vocabulary.json" with { type: "json" };
import gradeTwoVoice from "../content/daxiang/grade-2-first-term/speech.json" with { type: "json" };
import gradeTwoSpringVoice from "../content/daxiang/grade-2-second-term/speech.json" with { type: "json" };
import choiceReadings from "../content/daxiang/choice-readings.json" with { type: "json" };
import {loadSchoolSpecimens} from "./school-specimens.mjs";
import { upperBooks } from "./upper-books.mjs";

const project = fileURLToPath(new URL("../", import.meta.url));
const studentStage=process.env.SCIENCEBAG_STUDENT_STAGE;
const dist = studentStage ?? join(project, "dist");
const favicon = "data:image/png;base64," + (await readFile(join(project, "assets/branding/favicon.png"))).toString("base64");
const template = await readFile(join(project, "src/index.html"), "utf8");
const spreadTemplate = await readFile(join(project, "src/book-spread/spread.html"), "utf8");
const spreadStyle = await readFile(join(project, "src/book-spread/spread.css"), "utf8");
const fieldHome = await readFile(join(project, "src/home/daxiang.html"), "utf8");
const tokensStyle = await readFile(join(project, "src/tokens.css"), "utf8");
const observationStyle = await readFile(join(project, "src/observation.css"), "utf8");
const shelfStyle = await readFile(join(project, "src/home/shelf.css"), "utf8");
const css = await readFile(join(project, "src/style.css"), "utf8");
const fishingCss = await readFile(join(project, "src/lessons/fishing.css"), "utf8");
const firstTerm = "grade-1-first-term";
const secondTerm = "grade-1-second-term";
const volumes = [
  {key:"autumn", term:firstTerm, catalog:daxiang, words:vocabulary, home:"index.html", cover:"draw-ant/worker-ant.webp"},
  {key:"spring", term:secondTerm, catalog:spring, words:springWords, home:"spring.html", cover:"plates/wheat.webp", speech:springSpeech},
  {key:"g2-autumn", term:"grade-2-first-term", catalog:gradeTwo, words:gradeTwoWords, home:"index.html", cover:"plates/sort-pack.webp", speech:gradeTwoVoice, activities:gradeTwoActivities},
  {key:"g2-spring", term:"grade-2-second-term", catalog:gradeTwoSpring, words:gradeTwoSpringWords, home:"index.html", cover:"plates/bubble-links.webp", speech:gradeTwoSpringVoice, activities:gradeTwoSpringActivities},
  ...await upperBooks()
];

for(const volume of volumes)if(volume.activities)volume.specimens=await loadSchoolSpecimens(volume);

const bundles = await build({
  absWorkingDir: project,
  entryPoints: { app: "src/app.ts", shelf: "src/home/shelf.ts", "catalog-book": "src/previews/catalog-book.ts", "draw-ant": "src/previews/draw-ant.ts", senses: "src/lessons/senses.ts", spring: "src/lessons/spring/index.ts", "grade-2": "src/lessons/grade-2/index.ts",
    explorer:"src/lessons/explorer/game.ts", "renjiao-series":"src/lessons/explorer/series.ts", inquiry:"src/lessons/inquiry/index.ts", "fruit-detective-3d":"src/lessons/fruit-detective-entry.ts",
    "sense-lab-3d": "src/lessons/sense-lab-entry.ts",
    "rabbit-watch-3d": "src/lessons/rabbit/game.ts", "autumn-observations":"src/lessons/autumn/observations.ts",
    "moon-unit-3d": "src/lessons/moon3d/index.ts",
    "grade-one-workbench": "src/lab3d/workbench.ts", "school-workbench":"src/lab3d/school/workbench.ts",
    ...Object.fromEntries(["animals","directions","diary"].map(name => [name, `src/lessons/fieldwork/${name}.ts`])) },
  outdir: dist,
  bundle: true,
  format: "iife",
  platform: "browser",
  loader:{".webp":"dataurl"},
  target: "es2022",
  minify: true,
  write: false
});

function fillTemplate(source, values) {
  return source.replace(/{{(\w+)}}/g, (placeholder, key) => {
    if (key === "favicon") return favicon;
    if (!(key in values)) throw new Error(`Unknown template placeholder: ${placeholder}`);
    return values[key];
  });
}

function bookPlate(catalog) {
  const label = (part, word, sound) => `<ruby class="book-${part}">${word}<rt aria-hidden="true">${sound}</rt></ruby>`;
  return label("grade", catalog.grade, catalog.gradePinyin) + label("term", catalog.termLabel, catalog.termPinyin);
}

function spine(volume) {
  const {grade, termLabel} = volume.catalog;
  const plate = bookPlate(volume.catalog);
  const cover = volume.coverPath ?? "assets/daxiang/" + volume.term + "/" + volume.cover;
  return `<button type="button" class="volume ${volume.key}" data-term="${volume.key}" aria-label="抽出${grade}${termLabel}" tabindex="-1">
    <span class="spine" aria-hidden="true"><span class="page-edge"></span><span class="spine-band">${plate}</span><span class="spine-subject">科学</span></span>
    <span class="front-cover" aria-hidden="true"><span class="cover-paper"><span class="cover-subject">科学</span><span class="cover-volume">${plate}</span><img src="${cover}" alt="" draggable="false"></span></span>
  </button>`;
}
const bookSpines = volumes.map(spine).join("\n");

// Use an origin-clean copy of the printed cover for WebGL on file:// pages.
const shelfCovers = JSON.stringify(Object.fromEntries(await Promise.all(volumes.map(async volume => {
  const image = await readFile(join(project, "assets", "daxiang", volume.term, volume.cover));
  return [volume.key, "data:image/webp;base64," + image.toString("base64")];
})))).replace(/</g, "\\u003c");

function page({ title, edition = "renjiao", term = firstTerm, root = "", book = "", lesson = "" }) {
  if (edition === "daxiang") {
    const volume = volumes.find(book => book.term === term);
    const flowerMax=volume.catalog.units.flatMap(unit=>unit.lessons).filter(lesson=>lesson.file).length;
    return fillTemplate(fieldHome, {
      flowerLabel:volume.catalog.grade+volume.catalog.termLabel, flowerMax, flowerCount:`0／${flowerMax}`,
      title, term, edition, editionLabel:"大象版 · 一至六年级", editionTabs:editionLinks(edition), catalogHref: `catalog.html#${volume.key}/1`, bookSpines,
      shelfCovers, books: officialBooks,
      bookSpread: fillTemplate(spreadTemplate, {
        backControl: '<button class="back-bag" type="button" id="return-book">← 放回书包</button>',
        catalogLink: `<a id="full-catalog" href="catalog.html#${volume.key}/1">完整目录 ↗</a>`
      }),
      start: `lessons/${volume.catalog.units[0].lessons[0].file}`
    });
  }
  return fillTemplate(template, {
    title, edition, term, root, book, lesson, assets: `${root}assets/grade-1-first-term/`,
    homeHidden: lesson ? "hidden" : "", termLabel: "一年级上册", publisher: "人教版", start: `${book}#g1a-01`, startLabel: "打开第一课"
  });
}

await mkdir(dist, { recursive: true });
await cp(join(project, "assets"), join(dist, "assets"), { recursive: true });
await cp(join(project, "LICENSE"), join(dist, "LICENSE"));
await cp(join(project, "node_modules/three/LICENSE"), join(dist, "THREE-LICENSE.txt"));
await writeFile(join(dist, "style.css"), [tokensStyle, css, fishingCss].join("\n"));
await writeFile(join(dist, "shelf.css"), [tokensStyle, observationStyle, shelfStyle, spreadStyle].join("\n"));
for (const name of ["app.js", "shelf.js", "explorer.js", "renjiao-series.js", "grade-one-workbench.js", "school-workbench.js"]) {
  const bundle = bundles.outputFiles.find(file => file.path === join(dist, name));
  await writeFile(join(dist, name), bundle.contents);
}
const explorerCss = await readFile(join(project, "src/lessons/explorer/lesson.css"), "utf8");
await writeFile(join(dist, "explorer.css"), tokensStyle + "\n" + explorerCss);

const lessonTemplate = await readFile(join(project, "src/previews/draw-ant.html"), "utf8");
const workbenchVersion = encodeURIComponent(bundles.outputFiles.find(file => file.path === join(dist, "grade-one-workbench.js")).hash);
const schoolVersion=encodeURIComponent(bundles.outputFiles.find(file=>file.path===join(dist,"school-workbench.js")).hash);
const schoolStyle=await readFile(join(project,"src/lab3d/school/workbench.css"),"utf8");
const workbenchStage = await readFile(join(project, "src/lab3d/workbench.html"), "utf8");
const workbenchStyle = await readFile(join(project, "src/lab3d/workbench.css"), "utf8");
// The autumn picture rack uses embedded textures when opening the lesson from disk.
const autumnTextures = {};
for (const bucket of ["field-notes", "senses", "draw-ant"]) {
  const folder = join(project, "assets", "daxiang", firstTerm, bucket);
  for (const name of await readdir(folder)) if (name.endsWith(".webp")) {
    autumnTextures[name] = "data:image/webp;base64," + (await readFile(join(folder, name))).toString("base64");
  }
}
await writeFile(join(dist, `workbench-art-${firstTerm}.js`), "window.scienceWorkbenchArt=" + JSON.stringify(autumnTextures) + ";");
const labTemplate = await readFile(join(project, "src/previews/lab3d-lesson.html"), "utf8");
const labHeader = await readFile(join(project, "src/lab3d/header.html"), "utf8");
const labGuide = await readFile(join(project, "src/lab3d/guide.html"), "utf8");
const lab3dStyle = await readFile(join(project, "src/lab3d/lab3d.css"), "utf8");
const labCss = [tokensStyle, observationStyle, lab3dStyle].join("\n");
const senseLabTemplate = await readFile(join(project, "src/previews/sense-lab-3d.html"), "utf8");
const senseLabCss = labCss + "\n" + await readFile(join(project, "src/lessons/senses/sense-lab-3d.css"), "utf8");
const moonTemplate = await readFile(join(project, "src/previews/moon-3d.html"), "utf8");
const moonCss = labCss + "\n" + await readFile(join(project, "src/lessons/moon3d/moon3d.css"), "utf8");
const autumnCss=await readFile(join(project,"src/lessons/autumn/observations.css"),"utf8");
const albumScript=bundles.outputFiles.find(file=>file.path===join(dist,"autumn-observations.js")).text;
const rabbitTemplate = await readFile(join(project, "src/lessons/rabbit/game.html"), "utf8");
const rabbitStyle = await readFile(join(project, "src/lessons/rabbit/game.css"), "utf8");
const rabbitCss = tokensStyle + "\n" + rabbitStyle;
const sensesCss = await readFile(join(project, "src/lessons/senses.css"), "utf8");
const fieldCss = sensesCss + "\n" + await readFile(join(project, "src/lessons/fieldwork/field.css"), "utf8");
const springCss = sensesCss + "\n" + await readFile(join(project, "src/lessons/spring/spring.css"), "utf8");
const gradeTwoCss = sensesCss + "\n" + await readFile(join(project, "src/lessons/grade-2/investigation.css"), "utf8");
const inquiryCss = sensesCss + "\n" + await readFile(join(project,"src/lessons/inquiry/inquiry.css"),"utf8");
const unitBundles = ["draw-ant","senses","animals","directions","moon-unit-3d","diary"];
function jsonScript(id,value){
  return `<script id="${id}" type="application/json">${JSON.stringify(value).replace(/</g,"\\u003c")}</script>`;
}
function dxPage(volume, lesson, next, bundleRoot, catalogHref, preview) {
  const activity = lesson.activity ?? "draw-ant";
  const moon = volume.term === firstTerm && ["moon-portrait", "moon-calendar", "day-and-night"].includes(activity);
  const lab = activity === "fruit-detective" ? {template: labTemplate, css: labCss}
    : activity === "sense-lab" ? {template: senseLabTemplate, css: senseLabCss}
    : activity === "rabbit-watch" ? {template: rabbitTemplate, css: rabbitCss}
    : moon ? {template: moonTemplate, css: moonCss} : null;
  const springLesson = volume.term === secondTerm;
  const school=volume.specimens?.[activity];
  const workbench = !lab;
  const activityStyle = volume.inquiry ? inquiryCss : volume.activities ? gradeTwoCss : springLesson ? springCss : activity === "draw-ant" ? "" : lesson.unitIndex === 1 ? sensesCss : fieldCss;
  const bundleName = volume.inquiry ? "inquiry" : volume.activities ? "grade-2" : springLesson ? "spring" : unitBundles[lesson.unitIndex];
  const scriptName = (lab && !moon ? activity + "-3d" : bundleName) + ".js";
  const script = bundles.outputFiles.find(file => file.path === join(dist, scriptName)).text;
  const volumeName = volume.catalog.grade + volume.catalog.termLabel;
  const unitLabel = lesson.number ? `${lesson.unit.title} · 第 ${lesson.number} 课` : lesson.unit.label;
  const rubric = `${unitLabel} · 第 ${lesson.page} 页`;
  const wordButtons = volume.words[activity].map((word, i) => `<button class="word-key" type="button" data-word="${word.cue}" aria-pressed="false"><span class="word-icon"><svg class="icon" aria-hidden="true"><use href="#${i ? "pencil" : "lens"}"/></svg></span><ruby>${word.text}<rt aria-hidden="true">${word.pinyin}</rt></ruby><svg class="icon" aria-hidden="true"><use href="#speaker"/></svg></button>`).join("\n");
  const source = lab ? lab.template.replace("{{labHeader}}", labHeader).replace("{{labGuide}}", labGuide) : lessonTemplate;
  const album=activity!=="rabbit-watch";
  return fillTemplate(source, {
    title: `${lesson.title} · 大象版科学书包${preview ? " · 互动设计稿" : ""}`,
    footer: preview ? `科学书包 · 《${lesson.title}》互动设计稿` : `科学书包 · 大象版${volumeName}`,
    heading: `<ruby>${lesson.title}<rt aria-hidden="true">${lesson.pinyin}</rt></ruby>`,
    meta: `大象版 · ${volumeName} · ${lab ? lesson.unit.label + " 第 " + lesson.number + " 课 · 第 " + lesson.page + " 页" : rubric}`,
    term: volume.term, activity, activityStyle: (lab?.css ?? activityStyle + (workbench ? "\n" + workbenchStyle + (school?schoolStyle:"") : "")) + (album ? autumnCss : ""),
    workbenchStage: workbench ? workbenchStage : "",
    workbenchAttrs: workbench ? ` class="workbench-course${school?" school-lab":""}" data-workbench-cover="${lesson.thumbnail.split("/").at(-1)}"` : "",
    nextLessonLink: !preview && next?.file ? `<a class="primary next-lesson" id="next-lesson" href="${next.file}" aria-label="学下一课《${next.title}》" hidden>学下一课 →</a>` : "",
    style: bundleRoot + "style.css", catalogHref, wordButtons,
    lessonData: (volume.inquiry ? jsonScript("inquiry-data",volume.activities[activity]) : "") +
      (school ? jsonScript("school-specimens",school) + `<script src="${bundleRoot}school-workbench.js?v=${schoolVersion}"></script>`
        : workbench ? (springLesson ? "" : `<script src="${bundleRoot}workbench-art-${volume.term}.js"></script>`) +
          `<script src="${bundleRoot}grade-one-workbench.js?v=${workbenchVersion}"></script>` : ""),
    lesson: preview ? "" : lesson.id, script: (script+(album ? "\n"+albumScript : "")).replace(/<\/script/gi, "<\\/script")
  });
}

await mkdir(join(dist, "lessons"), { recursive: true });
if (!studentStage) {
  await mkdir(join(dist, "previews"), { recursive: true });
  await mkdir(join(project, "design"), { recursive: true });
}
for (const volume of volumes) {
  const lessons = volume.catalog.units.flatMap((unit, unitIndex) => unit.lessons.map(lesson => ({ ...lesson, unit, unitIndex })));
  for (const [index, lesson] of lessons.entries()) {
    if (!lesson.file) continue;
    const previewName = (lesson.activity ?? "draw-ant") + ".html";
    const hash = `#${volume.key}/${index + 1}`;
    const catalogHref = "../catalog.html" + hash;
    await writeFile(join(dist, "lessons", lesson.file), dxPage(volume, lesson, lessons[index + 1], "../", catalogHref, false));
    if(studentStage)continue;
    await writeFile(join(dist, "previews", previewName), dxPage(volume, lesson, null, "../", catalogHref, true));
    await writeFile(join(project, "design", previewName), dxPage(volume, lesson, null, "../dist/", "catalog-book.html" + hash, true));
    if (lesson.activity === "rabbit-watch") {
      const media = {};
      const folder = join(project, "assets/daxiang", volume.term, lesson.activity);
      const reference = await readFile(join(folder, "../field-notes/rabbit.webp"));
      media["../field-notes/rabbit.webp"] = "data:image/webp;base64," + reference.toString("base64");
      for (const [group, extension, mime] of [["audio", ".mp3", "audio/mpeg"], ["frames", ".webp", "image/webp"]]) {
        for (const name of await readdir(join(folder, group))) {
          if (!name.endsWith(extension)) continue;
          const bytes = await readFile(join(folder, group, name));
          media[group + "/" + name] = "data:" + mime + ";base64," + bytes.toString("base64");
        }
      }
      const sample = dxPage(volume, lesson, null, "../", catalogHref, true)
        .replace(' · 互动设计稿</title>', ' · 游戏样板</title>')
        .replace(/<a class="back-link"[^>]*>.*?<\/a>/, '<strong>科学书包</strong>')
        .replace(/<a id="return-catalog"[^>]*>.*?<\/a>/, '')
        .replace('<script>', () => '<script type="application/json" id="rabbit-media">' + JSON.stringify(media) + '</script><script>');
      await writeFile(join(dist, "previews", "rabbit-game.html"), sample);
    }
  }
}

// First-grade lessons predate the activities registry. Keep their catalog questions with the build data.
const firstGradeQuestions = {
  "draw-ant":"看一看，蚂蚁的腿长在哪里？", "fruit-detective":"两只苹果，怎样找出真的那一只？", "sense-lab":"听、看、摸，各能发现什么？", "fruit-share":"怎样让同学猜出你带来的水果？",
  "rabbit-watch":"兔子起跳时，主要靠哪里蹬地？", "animal-tracks":"谁有壳，谁有鳍，谁有翅膀？", "animal-album":"只说两条线索，能猜出你喜欢的动物吗？",
  "body-directions":"小禾转过身，她的右边变了吗？", "campus-compass":"从旗杆出发，小花园在哪个方向？", "sun-path":"一天里，太阳在天空中的位置怎样变化？",
  "moon-portrait":"记忆里的月亮，和观察到的形状一样吗？", "moon-calendar":"把月亮排一排，亮面的形状怎样变化？", "day-and-night":"白天也能在天空中找到月亮吗？", "field-diary":"同一枝梅花，过几天有什么变化？",
  "water-temperature":"哪杯水更凉？用温度计量一量。", "water-wheel":"转动木轮，水怎样被提到高处？", "water-race":"杯子不同，怎样公平地比较水量？", "water-features":"五瓶样品里，哪一瓶是纯水？",
  "air-in-bottle":"看起来空空的瓶子，里面有什么？", "air-hunt":"在哪里能收集到一袋空气？", "air-features":"放出袋里的空气，纸风车会怎样？",
  "wheat-watch":"从根看到麦穗，你发现了哪些特点？", "plant-features":"哪些线索能分辨草莓和泡桐？", "plant-id":"对照花和叶，你能找出它的名字吗？",
  "magnet-test":"这些材料，哪些能被磁铁吸起来？", "magnet-gap":"隔着一张薄片，磁铁还能吸动回形针吗？", "magnet-play":"怎样让纸青蛙沿着小路走？", "sky-tools":"观察远处和细微之处，各要用什么工具？"
};
const catalogBooks = {};
for (const volume of volumes) {
  const {grade, gradePinyin, termLabel, termPinyin} = volume.catalog;
  const units = [];
  for (const unit of volume.catalog.units) {
    const lessons = [];
    for (const item of unit.lessons) {
      const activity = item.activity ?? "draw-ant";
      const clips = volume.speech?.[activity] ??
        JSON.parse(await readFile(join(project, "content/daxiang", volume.term, activity+"-voice.json"), "utf8"));
      const words = activity === "rabbit-watch"
        ? [["ears","耳朵"],["tail","尾巴"],["legs","后腿"]].map(([cue,text]) => ({text, pinyin: choiceReadings[text], meaning: clips[cue]}))
        : volume.words[activity].map(({text,pinyin,cue}) => ({text,pinyin,meaning: clips[cue]}));
      lessons.push({id:item.id, title:item.title, pinyin:item.pinyin, page:item.page, number:item.number,
        activity, href:item.file ? "lessons/" + item.file : "", image:`assets/daxiang/${volume.term}/${volume.specimens ? "specimens/"+item.id+".webp" : item.thumbnail}`,
        lab3d:!!item.file, question:volume.activities?.[activity].question ?? firstGradeQuestions[activity], words});
    }
    units.push({label:unit.label, title:unit.title, page:unit.page, pinyin:unit.pinyin ?? lessons[0].pinyin, lessons});
  }
  catalogBooks[volume.key] = {grade, gradePinyin, termLabel, termPinyin, editionNote:volume.catalog.editionNote, home:`${volume.home}#shelf-${volume.key}`, units};
}
const jsonForPage = value => JSON.stringify(value).replace(/</g, "\\u003c");
const officialBooks = jsonForPage(catalogBooks);
await writeFile(join(dist, "index.html"), page({ title: "大象版科学书包 · 一年级上册", edition: "daxiang" }));
await writeFile(join(dist, "spring.html"), page({ title: "大象版科学书包 · 一年级下册", edition: "daxiang", term: secondTerm }));

const flipTemplate = await readFile(join(project, "src/previews/catalog-book.html"), "utf8");
const flipStyle = await readFile(join(project, "src/previews/catalog-book.css"), "utf8");
const catalogStyle = [tokensStyle, flipStyle, spreadStyle].join("\n");
const flipScript = bundles.outputFiles.find(file => file.path === join(dist, "catalog-book.js")).text;
for (const [mode, output] of [["official", join(dist, "catalog.html")], ["preview", join(project, "design/catalog-book.html")]]) {
  const official = mode === "official";
  if(studentStage&&!official)continue;
  const books = official ? officialBooks : jsonForPage(Object.fromEntries(Object.entries(catalogBooks).map(([key, book]) => [key, {
    ...book, units: book.units.map(unit => ({...unit, lessons: unit.lessons.map(lesson => ({
      ...lesson,
      href: lesson.activity + ".html",
      image: "../" + lesson.image
    }))}))
  }])));
  await writeFile(output, fillTemplate(flipTemplate, {
    mode, books, style: catalogStyle,
    bookSpread: fillTemplate(spreadTemplate, {
      backControl: `<a class="back-bag"${official ? ' id="return-bag"' : ''} href="${official ? "" : "../dist/"}${catalogBooks.autumn.home}">← 返回书包</a>`,
      catalogLink: ""
    }),
    script: flipScript.replace(/<\/script/gi, "<\\/script")
  }));
}

await writeRenjiao({project,dist,fieldHome,flipTemplate,spreadTemplate,spine,fillTemplate,jsonForPage,
  style:catalogStyle,script:flipScript});
await writeFile(join(dist,"lessons/g1a-01-classic.html"),page({title:"“钓鱼”游戏 · 插图玩法",root:"../",book:"../renjiao.html",lesson:"g1a-01"}));
console.log(studentStage?"Student files built in the clean staging directory.":"Offline package written to dist.");
