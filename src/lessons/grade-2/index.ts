import autumn from "../../../content/daxiang/grade-2-first-term/activities.json";
import spring from "../../../content/daxiang/grade-2-second-term/activities.json";
import autumnSpeech from "../../../content/daxiang/grade-2-first-term/speech.json";
import springSpeech from "../../../content/daxiang/grade-2-second-term/speech.json";
import { mountCourses } from "../course-player";
import { investigation, type Investigation } from "./investigation";

const term = document.body.dataset.term!;
const autumnBook = term === "grade-2-first-term";
// A build check verifies the tuples, pinyin and referenced cues in each authored activity.
const activities = (autumnBook ? autumn : spring) as unknown as Record<string, Investigation>;
const voiceBook = (autumnBook ? autumnSpeech : springSpeech) as Record<string, Record<string,string>>;
mountCourses(Object.fromEntries(Object.entries(activities).map(([name, activity]) => [
  name, () => investigation(activity, name, "../assets/daxiang/" + term + "/plates/" + name + ".webp", {...voiceBook.shared,...voiceBook[name]})
])));
