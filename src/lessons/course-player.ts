import { byId } from "../dom";
import { bindPinyinSwitch } from "../pinyin";
import { annotateChoices } from "./choice-readings";
import { completeDaxiangLesson, daxiangVolumes, progressKeys } from "../progress";
import { createVoice } from "../voice";
import type { Course } from "./senses/activity";

export function mountCourses(activities: Record<string, () => Course>, audioRoot?: string): void {
  const activity = document.body.dataset.activity ?? "";
  const makeCourse = activities[activity];
  const lessonId = document.body.dataset.lesson;
  let course = makeCourse();
  let step = 0;
  let saving = false;
  const term = document.body.dataset.term ?? "grade-1-first-term";
  const assets = `../assets/daxiang/${term}/`;
  const progressKey = Object.values(daxiangVolumes).find(book => book.term === term)?.progress ?? progressKeys.daxiang;
  const voice = createVoice(audioRoot ?? assets + activity + "/", course.clips, assets + "shared/");
  const field = byId("field");
  const showModel = window.mountGradeWorkbench?.(field);
  const feedback = byId("feedback");
  const heading = byId("instruction");
  const next = byId<HTMLButtonElement>("next");
  const nextLesson = document.getElementById("next-lesson");
  bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle"));

  function render(moved: boolean, choice = "", initial = false): void {
    const stage = course.stages[step];
    const frame = course.frame(step);
    const finished = step === course.stages.length - 1;
    field.innerHTML = frame.html;
    annotateChoices(field);
    showModel?.(step,choice);
    next.disabled = !frame.ready;
    heading.textContent = frame.heading ?? stage.heading;
    byId("detail").textContent = frame.instruction ?? stage.instruction;
    if (!moved) return;
    byId("steps").innerHTML = course.stages.slice(0, -1).map((item, i) =>
      `<li class="${i < step ? "done" : i === step ? "current" : ""}" ${i === step ? 'aria-current="step"' : ""}><span aria-hidden="true">${i < step ? "✓" : i + 1}</span>${item.tab}</li>`).join("");
    byId("next-label").textContent = stage.advance;
    byId("return-catalog").hidden = !finished || !lessonId;
    if (nextLesson) nextLesson.hidden = !finished;
    feedback.textContent = "";
    voice.setPrompt(frame.cues ?? [frame.cue ?? stage.cue], !initial || !showModel);
  }

  field.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>("button[data-choice]");
    const choice = button?.dataset.choice;
    if (!choice || button?.disabled || saving) return;
    const form = button?.form ?? field.querySelector("form");
    const response = course.choose(step, choice, form ? new FormData(form) : undefined);
    if (!response) return;
    if (response.nextStep !== undefined) {
      step = response.nextStep;
      render(true);
      heading.focus({ preventScroll: true });
      return;
    }
    render(false,choice);
    feedback.textContent = response.note ?? "";
    const current = field.querySelector<HTMLButtonElement>(`[data-choice="${CSS.escape(choice)}"]`);
    const focusTarget = current?.disabled ? field.querySelector<HTMLButtonElement>("button:not(:disabled)") : current;
    (focusTarget ?? (next.disabled ? heading : next)).focus({ preventScroll: true });
    if (response.cues.length) voice.setPrompt(response.cues);
  });

  next.addEventListener("click", async () => {
    if (saving || !course.frame(step).ready) return;
    const last = course.stages.length - 1;
    if (step === last) {
      step = 0;
      course = makeCourse();
      byId("word-meaning").hidden = true;
      document.querySelectorAll("[data-word]").forEach(item => item.setAttribute("aria-pressed","false"));
    } else {
      if (step === last - 1 && lessonId) {
        saving = true;
        next.disabled = true;
        await completeDaxiangLesson(lessonId, progressKey);
        saving = false;
      }
      step++;
    }
    render(true);
    heading.focus({ preventScroll: true });
    const lab = byId("lab");
    if (lab.getBoundingClientRect().top < 0) lab.scrollIntoView({ block: "start", behavior: "instant" });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-word]").forEach(button => {
    button.addEventListener("click", () => {
      const cue = button.dataset.word!;
      document.querySelectorAll("[data-word]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
      byId("word-meaning").hidden = false;
      byId("word-meaning").textContent = course.clips[cue];
      voice.explain(cue);
    });
  });
  render(true,"",true);
}
