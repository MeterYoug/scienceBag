import { mountBookSpread, type SpreadBooks } from "../book-spread/spread";
import { byId } from "../dom";
import { createBagAudio } from "../home/bag-audio";
import { bindPinyinSwitch } from "../pinyin";
import type { DaxiangVolume } from "../progress";

const books: SpreadBooks = JSON.parse(byId("books").textContent!);
const back = document.querySelector<HTMLAnchorElement>("a.back-bag")!;
const homeRoot = document.body.dataset.catalog === "preview" ? "../dist/" : "";
const audio = createBagAudio();
const reader = mountBookSpread(books, audio.paper, (term, page) => {
  const hash = `#${term}/${page+1}`;
  if (location.hash !== hash) history.pushState(null, "", hash);
});

function fromURL() {
  const route = /^#([a-z0-9-]+)\/(\d+)$/.exec(location.hash);
  const match = route && Object.hasOwn(books,route[1]) ? route : null;
  const term = (match?.[1] ?? "autumn") as DaxiangVolume;
  reader.open(term, Number(match?.[2] ?? 1)-1);
  back.href = homeRoot + books[term].home;
}
bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle"));
window.addEventListener("hashchange",fromURL);
fromURL();
