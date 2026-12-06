import { ruby } from "./dom";

export function annotatedText(title: string, pinyin?: string): string {
  if (!pinyin) return title;
  const syllables = pinyin.split(" ");
  let index = 0;
  return Array.from(title, char => /[\u3400-\u9fff]/u.test(char) ? ruby(char, syllables[index++]) : char).join("");
}

export function normalized(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, "");
}
