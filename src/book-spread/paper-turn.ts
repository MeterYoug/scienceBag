const segments = 10;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function makePaperTurn(spread: HTMLElement, leaf: HTMLElement, snapshot: HTMLElement, narrow: boolean) {
  const width = leaf.clientWidth, height = leaf.clientHeight;
  const step = width / segments;
  const sheet = document.createElement("div");
  sheet.className = "paper-turn";
  sheet.inert = true;
  sheet.setAttribute("aria-hidden", "true");
  const strips = Array.from({length: segments}, (_, i) => {
    const hinge = document.createElement("div"), front = document.createElement("div"), back = document.createElement("div");
    hinge.className = "paper-strip";
    hinge.style.width = step + .6 + "px";
    front.className = "paper-front";
    back.className = "paper-back";
    const page = snapshot.cloneNode(true) as HTMLElement;
    page.style.width = width + "px";
    page.style.height = height + "px";
    page.style.transform = `translateX(${-i*step}px)`;
    front.append(page);
    hinge.append(front,back);
    sheet.append(hinge);
    return hinge;
  });
  spread.append(sheet);
  let frame = 0;
  function pose(amount: number) {
    let x = 0, z = 0;
    const fold = (narrow ? 2.23 : 2.92) * amount;
    const bend = Math.sin(Math.PI * amount) * (narrow ? .70 : 1.06);
    strips.forEach((strip,i) => {
      const angle = fold + bend * ((i + .5) / segments - .43);
      strip.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${-angle}rad)`;
      strip.style.setProperty("--crease", String(Math.min(.23,Math.abs(Math.sin(angle))*.17 + bend*i/segments*.065)));
      x += Math.cos(angle)*step;
      z += Math.sin(angle)*step;
    });
  }
  function drop() { cancelAnimationFrame(frame); sheet.remove(); }
  function settle(from: number, to: number, done: () => void) {
    cancelAnimationFrame(frame);
    const started = performance.now(), duration = 210 + Math.abs(to-from)*255;
    function tick(now: number) {
      const t = Math.min((now-started)/duration,1);
      pose(mix(from,to,1-Math.pow(1-t,2.8)));
      if (t<1) frame=requestAnimationFrame(tick);
      else done();
    }
    pose(from);
    frame=requestAnimationFrame(tick);
  }
  return {pose,settle,drop};
}
