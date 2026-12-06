import {readFile} from "node:fs/promises";

export async function loadSchoolSpecimens(volume) {
  const source = new URL(`../content/daxiang/${volume.term}/specimens.json`, import.meta.url);
  const recipes = JSON.parse(await readFile(source, "utf8"));
  const result = {};

  for (const lesson of volume.catalog.units.flatMap(unit => unit.lessons)) {
    const id = lesson.activity;
    const recipe = recipes[volume.inquiry ? lesson.page : id];
    const activity = volume.activities[id];
    const task = activity.task ?? activity.experiment;
    const observations = activity.samples ?? activity.observe.samples;
    const items = task.conditions ?? task.items ?? task.samples;
    const bins = (task.bins ?? []).map(bin => typeof bin === "string" ? bin : bin[0]);

    if (recipe?.observe?.length !== observations.length || recipe?.experiment?.length !== items.length)
      throw Error(`Missing observation or experiment model in ${id}`);

    function sample(row, model) {
      if (typeof model !== "string" || !model.trim()) throw Error(`Empty model in ${id}`);
      const label = typeof row === "string" ? row : row[0];
      const reading = volume.inquiry ? activity.readings[label] : row[1];
      if (/\p{Script=Han}/u.test(label) && !reading) throw Error(`Missing pronunciation in ${id}: ${label}`);
      return {model, label, reading};
    }

    const observe = observations.map((row, i) => sample(row, recipe.observe[i]));
    const experiment = items.map((row, i) => {
      const item = sample(row, recipe.experiment[i]);
      if (task.kind === "sort") {
        const bin = row[volume.inquiry ? 1 : 2];
        if (!Number.isInteger(bin) || bin < 0 || bin >= bins.length) throw Error(`Unknown sort tray in ${id}`);
        return {...item, bin};
      }
      if (task.kind === "measure" || task.kind === "compare") {
        const value = row[volume.inquiry ? 1 : 3];
        if (!Number.isFinite(value) || !task.unit) throw Error(`Missing reading or unit in ${id}`);
        return {...item, value, unit: task.unit};
      }
      return item;
    });
    result[id] = {observe, experiment, bins, kind: task.kind};
  }
  if (Object.keys(recipes).length !== Object.keys(result).length) throw Error(`Stale specimen entry for ${volume.term}`);
  return result;
}
