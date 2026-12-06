export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element: ${id}`);
  return element as T;
}

export function ruby(hanzi: string, pinyin: string): string {
  return `<ruby>${hanzi}<rt aria-hidden="true">${pinyin}</rt></ruby>`;
}
