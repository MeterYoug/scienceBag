import {mountMoonLesson} from "./lesson";
import {portrait} from "./moon-portrait-3d";
import {calendar} from "./moon-calendar-3d";
import {campus} from "./day-and-night-3d";

switch (document.body.dataset.activity) {
  case "moon-portrait": mountMoonLesson(portrait); break;
  case "moon-calendar": mountMoonLesson(calendar); break;
  case "day-and-night": mountMoonLesson(campus); break;
}
