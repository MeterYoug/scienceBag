import { mountCourses } from "./course-player";
import { fruitDetective } from "./senses/fruit-detective";
import { fruitShare } from "./senses/fruit-share";
import { senseLab } from "./senses/sense-lab";

mountCourses({ "fruit-detective": fruitDetective, "sense-lab": senseLab, "fruit-share": fruitShare });
