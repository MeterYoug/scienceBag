import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { access, readFile } from "node:fs/promises";
import { build } from "esbuild";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import catalog from "../content/grade-1-first-term/catalog.json" with { type: "json" };
import clips from "../content/grade-1-first-term/fishing-voice.json" with { type: "json" };
import daxiang from "../content/daxiang/grade-1-first-term/catalog.json" with { type: "json" };
import antClips from "../content/daxiang/grade-1-first-term/draw-ant-voice.json" with { type: "json" };
import vocabulary from "../content/daxiang/grade-1-first-term/vocabulary.json" with { type: "json" };
import spring from "../content/daxiang/grade-1-second-term/catalog.json" with { type: "json" };
import springVoice from "../content/daxiang/grade-1-second-term/speech.json" with { type: "json" };
import springWords from "../content/daxiang/grade-1-second-term/vocabulary.json" with { type: "json" };
import gradeTwo from "../content/daxiang/grade-2-first-term/catalog.json" with { type: "json" };
import gradeTwoSpring from "../content/daxiang/grade-2-second-term/catalog.json" with { type: "json" };
import choiceReadings from "../content/daxiang/choice-readings.json" with { type: "json" };
import inquiryPrompts from "../content/daxiang/inquiry-prompts.json" with { type: "json" };
import {loadSchoolSpecimens} from "./school-specimens.mjs";
import { upperBooks } from "./upper-books.mjs";

const project = fileURLToPath(new URL("../", import.meta.url));
const studentStage=process.env.SCIENCEBAG_STUDENT_STAGE;
const dist = studentStage ?? join(project, "dist");
const lessons = catalog.units.flatMap(unit => unit.lessons);
const {books:rjBooks,activities:rjActivities}=await (await import("./renjiao-series.mjs")).renjiaoSeries();
const rjPages=Object.entries(rjBooks).flatMap(([key,book])=>book.units.flatMap(unit=>unit.lessons).map((item,index)=>({
  file:join("lessons",item.file),edition:"renjiao",id:item.id,rjKey:key,index,term:rjActivities.get(item.id)?.term??"grade-1-first-term"
})));
assert.deepEqual(Object.keys(rjBooks),["autumn","spring","g2-autumn","g2-spring","g3-autumn","g3-spring","g4-autumn","g5-autumn","g6-autumn"]);
assert.equal(new Set(rjPages.map(p=>p.id)).size,185);
assert.equal(rjPages.filter(p=>p.id.includes("-review-")).length,42);
assert.equal(new Set(Object.values(rjBooks).map(book=>book.progress)).size,9);
const rjMedia=new Set();
const rjMotion=JSON.parse(await readFile(join(project,"content/renjiao/motions.json"),"utf8"));
const released = lessons.filter(lesson => lesson.file);
assert.equal(catalog.units.length, 4);
assert.deepEqual(released.map(item=>item.id), rjBooks.autumn.units.flatMap(unit=>unit.lessons.map(l=>l.id)));
assert.deepEqual(released.slice(0,4).map(item=>item.id), ["g1a-01","g1a-02","g1a-03","g1a-review-1"]);
assert.equal(lessons.length, 16);
assert.deepEqual(lessons.filter(lesson => lesson.number).map(lesson => lesson.number), Array.from({ length: 12 }, (_, n) => n + 1));
assert.equal(new Set(lessons.map(lesson => lesson.id)).size, lessons.length);
assert.deepEqual(lessons.map(lesson => lesson.page), [2, 5, 9, 13, 17, 22, 26, 31, 35, 39, 44, 47, 51, 54, 58, 62]);

const dxLessons = daxiang.units.flatMap(unit => unit.lessons);
assert.equal(dxLessons.filter(lesson => lesson.file).length, 14);
assert.ok(dxLessons.slice(1).every(lesson => lesson.activity && lesson.file === lesson.id + ".html"));
const unitOne = daxiang.units[1].lessons;
assert.ok(unitOne.every(lesson => lesson.file && lesson.activity));
assert.deepEqual(daxiang.units.map(unit => unit.page), [1, 5, 19, 33, 47, 61]);
assert.deepEqual(dxLessons.map(lesson => lesson.page), [1, 6, 10, 14, 20, 24, 28, 34, 38, 42, 48, 52, 56, 61]);
assert.deepEqual(daxiang.units.map(unit => unit.lessons.flatMap(lesson => lesson.number ?? [])),
  [[], [1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3], []]);
const springLessons = spring.units.flatMap(unit => unit.lessons);
assert.deepEqual(spring.units.map(unit => unit.page), [1,6,20,35,50,64]);
assert.deepEqual(springLessons.map(lesson => lesson.page), [1,7,11,15,21,25,29,36,40,45,51,55,59,64]);
assert.deepEqual(spring.units.map(unit => unit.lessons.flatMap(lesson => lesson.number ?? [])), [[],[1,2,3],[1,2,3],[1,2,3],[1,2,3],[]]);
assert.ok(springLessons.every(lesson => lesson.file===lesson.id+".html" && lesson.activity && springVoice[lesson.activity]));
const inquiryVolumes = await upperBooks();
const gradeTwoVolumes = [
  ["g2-autumn", gradeTwo, "grade-2-first-term", "index.html"],
  ["g2-spring", gradeTwoSpring, "grade-2-second-term", "index.html"]
];
const volumes = [
  ["autumn", daxiang, "grade-1-first-term", "index.html"],
  ["spring", spring, "grade-1-second-term", "spring.html"],
  ...gradeTwoVolumes,
  ...inquiryVolumes.map(({key, catalog, term, home}) => [key, catalog, term, home])
];
const volumeLessons = Object.fromEntries(volumes.map(([key, book]) => [key, book.units.flatMap(unit => unit.lessons)]));
const inquiryByKey = new Map(inquiryVolumes.map(volume => [volume.key, volume]));
const expectedSpecimens=new Map();
for(const [key,book,term] of volumes.filter(([key])=>key.startsWith("g"))){
  const source=inquiryByKey.get(key)??{catalog:book,term,activities:JSON.parse(await readFile(join(project,"content/daxiang",term,"activities.json"),"utf8"))};
  expectedSpecimens.set(key,await loadSchoolSpecimens(source));
}
const expectedInquiryCounts = {
  "g3-autumn":28, "g3-spring":26, "g4-autumn":26, "g4-spring":26,
  "g5-autumn":26, "g5-spring":27, "g6-autumn":27, "g6-spring":25
};
assert.deepEqual(Object.fromEntries(inquiryVolumes.map(({key}) => [key, volumeLessons[key].length])), expectedInquiryCounts);

// Exercise the same registry the catalog and lesson player use to address local storage.
const progressModule = await build({entryPoints:[join(project,"src/progress.ts")], bundle:true, format:"esm", write:false});
const {daxiangVolumes, progressKeys} = await import("data:text/javascript;base64," + Buffer.from(progressModule.outputFiles[0].contents).toString("base64"));
assert.deepEqual(Object.keys(daxiangVolumes).sort(), Object.keys(volumeLessons).sort());
const storageKeys = new Set([progressKeys.renjiao]);
for (const [key, ,term] of volumes) {
  const record = daxiangVolumes[key];
  assert.equal(record.term, term);
  assert.ok(typeof record.progress === "string" && record.progress.trim() && !storageKeys.has(record.progress), key);
  storageKeys.add(record.progress);
}
assert.deepEqual(["autumn","spring","g2-autumn","g2-spring"].map(key => daxiangVolumes[key].progress), [
  "science-bag.progress.daxiang.g1a", "science-bag.progress.daxiang.g1b",
  "science-bag.progress.daxiang.g2a", "science-bag.progress.daxiang.g2b"
]);
assert.deepEqual(gradeTwo.units.map(unit => unit.page), [1, 5, 19, 34, 49, 63]);
assert.deepEqual(gradeTwoSpring.units.map(unit => unit.page), [1, 5, 19, 33, 47, 61]);
assert.deepEqual(volumeLessons["g2-autumn"].map(lesson => lesson.page), [1, 6, 10, 14, 20, 24, 28, 35, 39, 43, 50, 54, 58, 63]);
assert.deepEqual(volumeLessons["g2-spring"].map(lesson => lesson.page), [1, 6, 10, 14, 20, 24, 28, 34, 38, 42, 48, 52, 56, 61]);
const daxiangLessons = Object.values(volumeLessons).flat();
const allLessons = [...lessons, ...daxiangLessons];
assert.equal(new Set(allLessons.map(lesson => lesson.id)).size, allLessons.length);
for (const lesson of daxiangLessons) {
  assert.equal(lesson.title.match(/[\u3400-\u9fff]/gu).length, lesson.pinyin.split(" ").length);
}

const designDir = join(project, "design");
for (const [text, pinyin] of Object.entries(choiceReadings)) {
  assert.equal([...text].length, pinyin.trim().split(/\s+/).length, text);
}
for (const [folder, filename, official] of [[dist, "catalog.html", true], [designDir, "catalog-book.html", false]]) {
  if(studentStage&&!official)continue;
  const flip = await readFile(join(folder, filename), "utf8");
  const embedded = flip.match(/<script type="application\/json" id="books">([\s\S]*?)<\/script>/);
  assert.ok(embedded && !flip.includes("{{"), "Incomplete catalog: " + filename);
  assert.ok(flip.includes(official ? 'data-catalog="official"' : 'data-catalog="preview"'));
  assert.equal(flip.includes('id="return-bag"'), official);
  assert.ok(flip.includes('id="pinyin-toggle"') && flip.includes('class="page-step"'));
  const books = JSON.parse(embedded[1]);
  assert.deepEqual(Object.keys(books).sort(), Object.keys(volumeLessons).sort());
  for (const [term, source, assetDir, home] of volumes) {
    const book = books[term];
    assert.deepEqual([book.grade, book.termLabel], [source.grade, source.termLabel]);
    assert.equal(book.home, home + "#shelf-" + term);
    assert.deepEqual(book.units.map(u => [u.label, u.title, u.page]), source.units.map(u => [u.label, u.title, u.page]));
    for (const [index, unit] of source.units.entries()) {
      const leaves = book.units[index].lessons;
      assert.deepEqual(leaves.map(l => [l.id, l.title, l.pinyin, l.page]), unit.lessons.map(l => [l.id, l.title, l.pinyin, l.page]));
      for (const [n, leaf] of leaves.entries()) {
        const lesson = unit.lessons[n];
        assert.equal(leaf.activity, lesson.activity ?? "draw-ant");
        assert.equal(leaf.href, official ? "lessons/" + lesson.file : leaf.activity + ".html");
        assert.equal(leaf.image, (official ? "" : "../") + "assets/daxiang/" + assetDir + "/" + (expectedSpecimens.has(term)?"specimens/"+lesson.id+".webp":lesson.thumbnail));
        assert.ok((await readFile(resolve(folder, leaf.image))).length);
        const target = await readFile(resolve(folder, leaf.href), "utf8");
        assert.ok(target.includes('data-lesson="' + (official ? lesson.id : "") + '"'));
        if(expectedSpecimens.has(term)){
          const spec=target.match(/<script id="school-specimens" type="application\/json">([\s\S]*?)<\/script>/);
          assert.ok(spec, lesson.id);
          assert.deepEqual(JSON.parse(spec[1]),expectedSpecimens.get(term)[lesson.activity],lesson.id);
          const thumb=await readFile(resolve(folder,leaf.image));
          assert.equal(thumb.toString("ascii",8,12),"WEBP",lesson.id);
          assert.deepEqual(thumb,await readFile(join(project,"assets/daxiang",assetDir,"specimens",lesson.id+".webp")));
        }
        const hasModel = Boolean(lesson.file);
        assert.equal(leaf.lab3d, hasModel, `3D catalog flag: ${lesson.id}`);
        assert.equal(target.includes('class="stage-frame"') || target.includes('id="workbench-canvas"'), hasModel, lesson.id);
        assert.ok(leaf.words.length && leaf.words.every(w => w.meaning && w.text.match(/[\u3400-\u9fff]/gu)?.length === w.pinyin.split(" ").length));
        if (leaf.activity === "rabbit-watch") assert.deepEqual(leaf.words.map(w => [w.text,w.pinyin]), [["耳朵","ěr duo"],["尾巴","wěi ba"],["后腿","hòu tuǐ"]]);
      }
    }
  }
}

const pages = [
  { file: "index.html", edition: "daxiang", id: "", volume: "autumn", term: "grade-1-first-term" },
  { file: "spring.html", edition: "daxiang", id: "", volume: "spring", term: "grade-1-second-term" },
  { file: "renjiao.html", edition: "renjiao", id: "" },
  ...volumes.flatMap(([volume, ,term]) => volumeLessons[volume].filter(lesson => lesson.file).map(lesson => ({
    file:join("lessons",lesson.file), edition:"daxiang", id:lesson.id, volume, term
  }))),
  ...rjPages
];
for (const page of pages) {
  const path = join(dist, page.file);
  const html = await readFile(path, "utf8");
  assert.ok(!html.includes("{{"), `Unresolved placeholder: ${page.file}`);
  assert.ok(html.includes(`data-lesson="${page.id}"`), `Incorrect lesson entry: ${page.file}`);
  assert.ok(html.includes(`data-edition="${page.edition}"`));
  const list = volumeLessons[page.volume];
  const volume = page.volume;
  assert.ok(html.includes(`data-term="${page.term ?? "grade-1-first-term"}"`));
  if (page.edition === "daxiang" && page.id) {
    assert.match(html, /<script>[^<]+/);
    assert.ok(!html.includes("设计稿"));
    assert.ok(html.includes('id="pinyin-toggle"'));
    const lessonIndex = list.findIndex(lesson => lesson.id === page.id);
    const back = "../catalog.html#" + volume + "/" + (lessonIndex + 1);
    assert.ok(html.includes(`id="return-catalog" href="${back}"`));
    const lab = html.includes('class="stage-frame"');
    assert.ok(html.includes(lab ? `class="back-link" href="${back}"` : `<a href="${back}">← 课程目录</a>`));
    if (lab) {
      for (const id of ["stage", "flat", "guide-text", "play-voice", "dock", "notes"]) {
        assert.equal(html.split(`id="${id}"`).length - 1, 1, `${page.file}: ${id}`);
      }
    }
    if (inquiryByKey.has(volume)) {
      const activity = inquiryByKey.get(volume).activities[page.id];
      verifyInquiryPage(html, activity, page.file);
    }
    const following = list[lessonIndex + 1];
    if (following?.file) assert.ok(html.includes(`id="next-lesson" href="${following.file}"`));
    else assert.ok(!html.includes('id="next-lesson"'));
  } else if (page.edition === "daxiang") {
    assert.match(html, /<script defer src="shelf\.js"><\/script>/);
    assert.ok(html.includes('id="workshop" data-state="closed"'));
    assert.ok(html.includes('id="bag-hit"') && html.includes('aria-controls="sleeve"'));
    assert.ok(html.includes('id="bag-control" aria-expanded="false" aria-controls="shelf-choices"'));
    assert.ok(html.includes('id="pinyin-toggle" checked'));
    assert.ok(html.includes('href="shelf.css"'));
    assert.ok(html.includes(`id="resume" href="lessons/${list[0].file}"`));
    const fullCatalog = "catalog.html#" + volume + "/1";
    assert.ok(html.includes(`id="full-catalog" href="${fullCatalog}"`));
    assert.ok(html.includes(`id="catalog-shortcut" href="${fullCatalog}"`));
    for (const [term, book] of volumes) {
      const button = html.match(new RegExp(`<button[^>]+data-term="${term}"[\\s\\S]*?</button>`))?.[0];
      assert.ok(button?.includes(`aria-label="抽出${book.grade}${book.termLabel}"`));
      for (const [type, word, py] of [["grade", book.grade, book.gradePinyin], ["term", book.termLabel, book.termPinyin]]) {
        assert.equal(button.split(`<ruby class="book-${type}">${word}<rt aria-hidden="true">${py}</rt></ruby>`).length - 1, 2);
      }
      for (const unit of book.units) {
        assert.equal(unit.title.match(/[\u3400-\u9fff]/gu).length, (unit.pinyin ?? unit.lessons[0].pinyin).split(" ").length);
      }
    }
    assert.ok(!html.includes("../dist/") && !html.includes("design/"));
  } else {
    if(page.id){
      const series=rjActivities.get(page.id);
      assert.ok(html.includes('<script defer src="../'+(series?"renjiao-series":"explorer")+'.js">') && html.includes('id="actions"'));
      assert.ok(html.includes('../renjiao-catalog.html#'+page.rjKey+'/'+(page.index+1)));
      if(series){
        const data=JSON.parse(html.match(/id="study-data" type="application\/json">([^<]+)</)[1]);
        assert.equal(data.progress,rjBooks[page.rjKey].progress);
        for(const s of data.studies){
          assert.equal(s.trials.length,2);assert.notEqual(s.claim,s.foil);
          assert.notEqual(s.trials[0].model,s.trials[1].model);
          for(const t of s.trials){
            assert.ok(t.observation && t.action && data.readings[t.action]);
            rjMedia.add("models/"+t.model+".webp");
            if(Object.hasOwn(rjMotion,t.model))rjMedia.add("motion/"+t.model+".webp");
          }
          rjMedia.add("audio/"+s.audio.split("/").at(-1));
        }
      }
    } else {
      assert.ok(html.includes('<script defer src="shelf.js">') && html.includes('id="workshop"'));
      const data=JSON.parse(html.match(/<script type="application\/json" id="books">([^<]+)<\/script>/)[1]);
      assert.equal(data.autumn.progress,progressKeys.renjiao);
      assert.deepEqual(data,rjBooks);
    }
  }

  const markup = html.replace(/<script>[\s\S]*?<\/script>/gi, "");
  for (const [, url] of markup.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    if (url.startsWith("#") || url.startsWith("data:")) continue;
    assert.ok(!/^([a-z]+:|\/)/i.test(url), `External resource: ${url}`);
    const linkedFile = await readFile(resolve(dirname(path), url.split(/[?#]/,1)[0]));
    assert.ok(linkedFile.length, `Empty resource: ${url}`);
  }
}

const dxReleased = dxLessons.filter(lesson => lesson.file);
for (const [volume, list] of Object.entries(studentStage?{}:volumeLessons)) {
  for (const [index, lesson] of list.entries()) {
    const activity = lesson.activity ?? "draw-ant";
    const route = "#" + volume + "/" + (index + 1);
    for (const [folder, back] of [[join(dist, "previews"), "../catalog.html" + route], [designDir, "catalog-book.html" + route]]) {
      const html = await readFile(join(folder, activity + ".html"), "utf8");
      assert.ok(html.includes("互动设计稿") && html.includes("<script>") && !html.includes("{{"));
      assert.ok(html.includes('data-lesson=""') && html.includes(`data-activity="${activity}"`));
      assert.ok(html.includes(`href="${back}"`));
      assert.ok(!html.includes('id="next-lesson"'));
      assert.ok(html.includes('id="pinyin-toggle"'));
      if (inquiryByKey.has(volume)) {
        verifyInquiryPage(html, inquiryByKey.get(volume).activities[activity], activity);
      }
    }
  }
}

const base = "assets/grade-1-first-term";
const resources = [
  "backpack-cover.webp", "fishing/pond.webp", "fishing/paper-fish.webp", "fishing/tools.webp",
  ...Object.keys(clips).map(id => `fishing/audio/${id}.mp3`),
  ...Object.keys(JSON.parse(await readFile(join(project,"content/grade-1-first-term/explorer-voice.json"),"utf8"))).map(id=>`explorer/audio/${id}.mp3`),
  ...["tumbler","tumbler-open","tumbler-high","wheel","wheel-tilt","wheel-motion-front","wheel-motion-tilt","fish","fish-open","fish-cup"].map(view=>`explorer/${view}.webp`)
];
for (const resource of resources) {
  const source = await readFile(join(project, base, resource));
  const output = await readFile(join(dist, base, resource));
  assert.ok(output.length > 1024 && source.equals(output), `Invalid packaged resource: ${resource}`);
  if (resource.endsWith(".mp3")) assert.equal(output.subarray(0, 3).toString(), "ID3");
}
assert.ok((await readFile(join(dist, "THREE-LICENSE.txt"), "utf8")).includes("MIT License"));
assert.deepEqual(await readFile(join(dist, "LICENSE")), await readFile(join(project, "LICENSE")));
const dxDir = "assets/daxiang/grade-1-first-term";
// The standalone rabbit game also runs after the HTML file is moved away from dist.
const rabbitSample = studentStage?null:await readFile(join(dist, "previews/rabbit-game.html"), "utf8");
const rabbitMedia = rabbitSample===null?null:JSON.parse(rabbitSample.match(/<script type="application\/json" id="rabbit-media">([\s\S]*?)<\/script>/)[1]);
const rabbitFrames = JSON.parse(await readFile(join(project, dxDir, "rabbit-watch/frames/anchors.json"), "utf8"));
const rabbitClips = JSON.parse(await readFile(join(project, "content/daxiang/grade-1-first-term/rabbit-watch-voice.json"), "utf8"));
const rabbitFiles = ["../field-notes/rabbit.webp", ...Object.keys(rabbitFrames).map(key => "frames/" + key + ".webp"), ...Object.keys(rabbitClips).map(key => "audio/" + key + ".mp3")];
if(rabbitMedia)assert.deepEqual(Object.keys(rabbitMedia).sort(), rabbitFiles.sort());
for (const file of rabbitFiles) {
  const bytes = await readFile(join(project, dxDir, "rabbit-watch", file));
  if (file.endsWith(".mp3")) assert.ok(bytes.includes(Buffer.from(" / 灵风信_中性")), `Rabbit narration voice: ${file}`);
  assert.ok(bytes.equals(await readFile(join(dist, dxDir, "rabbit-watch", file))), file);
  if(rabbitMedia)assert.ok(bytes.equals(Buffer.from(rabbitMedia[file].split(",")[1], "base64")), file);
}
const dxResources = ["home/field-bag.webp", "home/field-bag-closed.webp", "draw-ant/worker-ant.webp", ...Object.keys(antClips).map(id => `draw-ant/audio/${id}.mp3`),
  "sense-lab/audio/chime.mp3", ...["apple","banana","orange","model-apple","cut-apple","open-model","bell","sponge","platter"].map(id => `senses/${id}.webp`),
  ...["rabbit","snail","carp","butterfly","sparrow","owl","campus-day","campus-night","moon","bud","opening","blossom","frog","compass","sun-stick","moon-cards"].map(id => `field-notes/${id}.webp`)];
for (const lesson of dxReleased) {
  assert.ok(dxResources.includes(lesson.thumbnail), `Missing catalog thumbnail: ${lesson.title}`);
}
for (const { activity } of dxReleased.filter(lesson => lesson.activity)) {
  const manuscript = JSON.parse(await readFile(join(project, "content/daxiang/grade-1-first-term", activity + "-voice.json"), "utf8"));
  for (const word of vocabulary[activity]) assert.ok(manuscript[word.cue], `Missing vocabulary audio: ${word.cue}`);
  dxResources.push(...Object.keys(manuscript).map(cue => `${activity}/audio/${cue}.mp3`));
}
for (const file of dxResources) {
  const data = await readFile(join(dist, dxDir, file));
  assert.ok(data.length > 1024 && data.equals(await readFile(join(project, dxDir, file))), `Invalid packaged resource: ${file}`);
  if (file.endsWith(".mp3")) assert.equal(data.subarray(0, 3).toString(), "ID3");
}
const springDir = "assets/daxiang/grade-1-second-term";
const plates = ["thermometer","wheel","beakers","water","bottle","air-bag","pinwheel","magnet","fast","wheat","wheat-ear","strawberry","paulownia","sorrel-yellow","sorrel-purple","tower-far","tower-near","optical","wheat-leaf","frog-game","barrier"].map(id=>"plates/"+id+".webp");
const springResources = [...plates];
for (const lesson of springLessons) {
  assert.ok(plates.includes(lesson.thumbnail));
  for (const word of springWords[lesson.activity]) assert.ok(springVoice[lesson.activity][word.cue]);
}
for (const [activity, manuscript] of Object.entries(springVoice)) {
  assert.ok(activity === "shared" || springLessons.some(lesson=>lesson.activity===activity));
  for (const [cue,line] of Object.entries(manuscript)) {
    assert.ok(line.trim());
    springResources.push(`${activity}/audio/${cue}.mp3`);
  }
}
for (const file of springResources) {
  const data = await readFile(join(dist,springDir,file));
  assert.ok(data.length>1024 && data.equals(await readFile(join(project,springDir,file))), `Invalid packaged resource: ${file}`);
  if (file.endsWith(".mp3")) assert.equal(data.subarray(0,3).toString(),"ID3");
  else assert.equal(data.subarray(8,12).toString(),"WEBP");
}
let gradeTwoResources = 0;
for (const [volume, book, term] of gradeTwoVolumes) {
  const folder = join(project,"content","daxiang",term);
  const names = ["activities","vocabulary","speech"];
  const [activities, words, speech] = await Promise.all(names.map(async name => JSON.parse(await readFile(join(folder,name+".json"),"utf8"))));
  const entries = volumeLessons[volume];
  assert.deepEqual(book.units.map(unit => unit.lessons.flatMap(lesson => lesson.number ?? [])), [[],[1,2,3],[1,2,3],[1,2,3],[1,2,3],[]]);
  const expectedNames = entries.map(lesson => lesson.activity).sort();
  assert.deepEqual(Object.keys(activities).sort(),expectedNames);
  assert.deepEqual(Object.keys(words).sort(),expectedNames);
  assert.deepEqual(Object.keys(speech).filter(name => name !== "shared").sort(),expectedNames);
  const files = entries.map(lesson => lesson.thumbnail);
  for (const {activity, id, file} of entries) {
    assert.equal(file, id + ".html");
    const {question, observe, experiment, evidence} = activities[activity];
    const voice = speech[activity];
    assert.ok(question.trim());
    assert.equal(voice.look, observe.prompt);
    assert.equal(voice.experiment, experiment.prompt);
    assert.equal(voice.check, evidence.prompt);
    assert.equal(voice.finish, evidence.summary);
    assert.ok(evidence.answers[evidence.correct]);
    for (const [i, [, ,note]] of observe.samples.entries()) assert.equal(voice["seen"+i],note);
    const choices = [...observe.samples, ...experiment.samples, ...(experiment.bins ?? []), ...evidence.answers];
    for (const [text, pinyin] of choices) {
      assert.equal(text.match(/[\u3400-\u9fff]/gu)?.length, pinyin.split(" ").length);
    }
    if (experiment.kind === "order") {
      assert.deepEqual(experiment.samples.map(item => item[2]).sort(),experiment.samples.map((_,i)=>i));
    } else if (experiment.kind === "sort") {
      assert.ok(experiment.samples.every(item => experiment.bins[item[2]]));
    } else {
      assert.equal(experiment.kind,"compare");
      for (const [i,[,,note,value]] of experiment.samples.entries()) {
        assert.ok(Number.isFinite(value) && value >= 0 && value <= experiment.max);
        assert.equal(voice["trial"+i],note);
      }
    }
    for (const word of words[activity]) assert.ok(voice[word.cue]?.trim());
  }
  for (const [activity, lines] of Object.entries(speech)) {
    for (const [cue,line] of Object.entries(lines)) {
      assert.ok(line.trim());
      files.push(activity + "/audio/" + cue + ".mp3");
    }
  }
  for (const file of files) {
    const asset = join("assets","daxiang",term,file);
    const output = await readFile(join(dist,asset));
    assert.ok(output.length>1024 && output.equals(await readFile(join(project,asset))),asset);
    if (file.endsWith(".mp3")) assert.equal(output.subarray(0,3).toString(),"ID3");
    else assert.equal(output.subarray(8,12).toString(),"WEBP");
  }
  gradeTwoResources += files.length;
}
function verifyInquiryPage(html, activity, file) {
  const embedded = html.match(/<script id="inquiry-data" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(embedded, `Missing inquiry activity: ${file}`);
  assert.deepEqual(JSON.parse(embedded[1]), activity, `Stale inquiry activity: ${file}`);
  assert.ok(html.includes(`data-word="${activity.cues.word}"`), `Missing glossary audio control: ${file}`);
}

function nonempty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function checkLabels(labels, context) {
  assert.ok(labels.length >= 2 && labels.every(nonempty), context);
  assert.equal(new Set(labels).size, labels.length, `Duplicate option in ${context}`);
}

function checkTask(task, context) {
  assert.ok(task && nonempty(task.prompt), context);
  if (task.kind === "order") {
    checkLabels(task.items, context);
    return [...task.items];
  }
  if (task.kind === "sort") {
    checkLabels(task.bins, context);
    const labels = task.items.map(([label]) => label);
    checkLabels(labels, context);
    const categories = task.items.map(item => {
      assert.equal(item.length, 2, context);
      const index = item[1];
      assert.ok(Number.isInteger(index) && index >= 0 && index < task.bins.length, context);
      return index;
    });
    assert.equal(new Set(categories).size, task.bins.length, `Unused category: ${context}`);
    return [...task.bins, ...labels];
  }
  assert.equal(task.kind, "measure", context);
  assert.ok(nonempty(task.axis) && nonempty(task.unit), context);
  const labels = task.conditions.map(([label]) => label);
  checkLabels(labels, context);
  assert.ok(task.conditions.every(item => item.length === 2 && Number.isFinite(item[1])), context);
  return labels;
}

const inquiryMedia = new Set();
const visualComparisons=new Set(["dx-g3a-p12","dx-g4a-p43","dx-g4b-p28","dx-g4b-p56"]);
assert.deepEqual(Object.keys(inquiryPrompts).sort(), ["done","measure","order","retry","sort"]);
for (const volume of inquiryVolumes) {
  const {term, activities, speech, words, catalog:book} = volume;
  const source = JSON.parse(await readFile(join(project, "content/daxiang", term, "coursebook.json"), "utf8"));
  assert.ok(nonempty(source.editionNote) && source.sources.length && source.sources.every(url => /^https:\/\//.test(url)), term);
  assert.equal(source.units.length, book.units.length, term);
  const activityIds = volumeLessons[volume.key].map(l => l.id).sort();
  for (const registry of [activities, words, speech]) {
    assert.deepEqual(Object.keys(registry).sort(), activityIds, term);
  }
  const assetDir = join("assets", "daxiang", term);
  inquiryMedia.add(join(assetDir, volume.cover));
  let previousPage = 0;
  for (const [ui, unit] of book.units.entries()) {
    const authoredUnit = source.units[ui];
    assert.ok(nonempty(unit.label) && nonempty(unit.title) && unit.lessons.length > 0, term);
    assert.ok(Number.isInteger(unit.page) && unit.page > previousPage, term);
    assert.deepEqual([unit.title, unit.label, unit.page], [authoredUnit.title, authoredUnit.label, authoredUnit.page], term);
    assert.equal(unit.lessons.length, authoredUnit.lessons.length, term);
    for (const [i, lesson] of unit.lessons.entries()) {
      const id = lesson.id;
      const item = activities[id];
      const imageHashes=[];
      for(const {model} of expectedSpecimens.get(volume.key)[id].observe){
        const asset=join("assets","daxiang","inquiry","models",model+".webp");
        inquiryMedia.add(asset);
        if(visualComparisons.has(id))imageHashes.push(createHash("sha256").update(await readFile(join(dist,asset))).digest("hex"));
      }
      assert.equal(new Set(imageHashes).size,imageHashes.length,`Identical observation views: ${id}`);
      assert.equal(lesson.activity, id, id);
      assert.equal(lesson.file, id + ".html", id);
      assert.ok(Number.isInteger(lesson.page) && lesson.page >= unit.page && lesson.page > previousPage, id);
      if (unit.label.startsWith("第")) assert.equal(lesson.number, i + 1, id);
      previousPage = lesson.page;
      for (const [key, value] of Object.entries(authoredUnit.lessons[i])) assert.deepEqual(item[key], value, `${id}.${key}`);
      for (const key of ["title","question","action","challenge","word","meaning"]) assert.ok(nonempty(item[key]), `${id}.${key}`);
      assert.deepEqual([lesson.title,lesson.page,lesson.number], [item.title,item.page,item.number], id);
      assert.ok(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < item.choices.length, id);
      const labels = checkTask(item.task, id);
      for (const group of [item.samples,item.choices]) {
        assert.ok(group.every(pair => pair.length === 2 && pair.every(nonempty)), id);
        const options = group.map(([label]) => label);
        checkLabels(options, id);
        labels.push(...options);
      }
      for (const label of new Set(labels)) {
        const syllables = item.readings[label];
        assert.equal(typeof syllables, "string", `Missing reading: ${id} ${label}`);
        const written = label.match(/[\u3400-\u9fff]/gu) ?? [];
        assert.equal(syllables.trim().split(/\s+/u).filter(Boolean).length, written.length, `${id} ${label}`);
      }
      const expectedLines = {look:item.question, work:item.task.prompt, check:item.challenge, word:item.word+"。"+item.meaning, ...inquiryPrompts};
      const expectedClips = {};
      for (const [key,line] of Object.entries(expectedLines)) {
        assert.ok(nonempty(line), id);
        const digest = createHash("sha256").update(line, "utf8").digest("hex").slice(0,24);
        assert.equal(item.cues[key], digest, `${id} ${key}`);
        expectedClips[digest] = line;
        inquiryMedia.add(join("assets", "daxiang", "inquiry", "audio", digest+".mp3"));
      }
      assert.deepEqual(item.clips, expectedClips, id);
      assert.deepEqual(speech[id], expectedClips, id);
      assert.deepEqual(words[id].map(w => [w.text,w.cue]), [[item.word,item.cues.word]], id);
      assert.equal(item.thumbnail, lesson.thumbnail, id);
      inquiryMedia.add(join(assetDir, lesson.thumbnail));
    }
  }
}
for (const asset of inquiryMedia) {
  const [output, source] = await Promise.all([readFile(join(dist, asset)), readFile(join(project, asset))]);
  assert.ok(output.length > 1024 && output.equals(source), `Invalid packaged resource: ${asset}`);
  if (asset.endsWith(".mp3")) assert.equal(output.subarray(0,3).toString(), "ID3", asset);
  else assert.equal(output.subarray(8,12).toString(), "WEBP", asset);
}
for(let n=0;n<=3;n++)for(const slot of n?[0,1,2,3,4]:[2])rjMedia.add(`models/cargo-${n}-${slot}.webp`);
for(const asset of rjMedia){
  const source=join(project,"assets/renjiao",asset),packed=join(dist,"assets/renjiao",asset);
  await access(source);
  assert.ok((await readFile(source)).equals(await readFile(packed)),asset);
}
const mediaCount = resources.length + dxResources.length + springResources.length + gradeTwoResources + inquiryMedia.size + rjMedia.size + [...expectedSpecimens.values()].reduce((sum,specs)=>sum+Object.keys(specs).length,0);
console.log(`Verified ${pages.length} home/lesson entries, ${studentStage?0:daxiangLessons.length*2} lesson previews, ${volumes.length} Daxiang and ${Object.keys(rjBooks).length} Renjiao volumes, and ${mediaCount} packaged resources.`);
