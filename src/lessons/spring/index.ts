import { mountCourses } from "../course-player";
import { temperature, waterWheel, waterRace, waterFeatures } from "./water";
import { airBottle, airHunt, airFeatures } from "./air";
import { wheatWatch, plantFeatures, plantID } from "./plants";
import { magnetTest, magnetGap, magnetPlay } from "./magnets";
import { skyTools } from "./sky-tools";

mountCourses({
  "water-temperature":temperature, "water-wheel":waterWheel, "water-race":waterRace, "water-features":waterFeatures,
  "air-in-bottle":airBottle, "air-hunt":airHunt, "air-features":airFeatures,
  "wheat-watch":wheatWatch, "plant-features":plantFeatures, "plant-id":plantID,
  "magnet-test":magnetTest, "magnet-gap":magnetGap, "magnet-play":magnetPlay, "sky-tools":skyTools
});
