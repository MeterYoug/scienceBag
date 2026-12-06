const key = "science-bag.settings.pinyin";

export function bindPinyinSwitch(input: HTMLInputElement): void {
  function display() {
    document.documentElement.dataset.pinyin = input.checked ? "on" : "off";
  }
  function read() {
    try { input.checked = localStorage.getItem(key) !== "off"; }
    catch { /* The current page still has its own switch. */ }
    display();
  }
  input.addEventListener("change", () => {
    display();
    try { localStorage.setItem(key, input.checked ? "on" : "off"); }
    catch { /* The visible setting works with storage disabled. */ }
  });
  window.addEventListener("pageshow", read);
  window.addEventListener("storage", event => { if (event.key === null || event.key === key) read(); });
  read();
}
