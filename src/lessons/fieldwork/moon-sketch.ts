const ns="http://www.w3.org/2000/svg";
export function drawing(paths: string[], editable=false): string {
  return `<svg class="moon-paper" ${editable?'data-moon-pad aria-label="画月亮的纸面"':'aria-label="我画的月亮"'} role="img" viewBox="0 0 240 150"><g fill="none" stroke="#24456b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${paths.map(d=>`<path d="${d}"/>`).join("")}</g></svg>`;
}
export function completedDrawing(): string[] {
  return Array.from(document.querySelectorAll<SVGPathElement>("[data-moon-pad] path[data-finished]"),p=>p.getAttribute("d")!);
}
export function bindDrawing(field: HTMLElement): void {
  let pen: {id:number; path:SVGPathElement; pad:SVGSVGElement} | undefined;
  // Pointer events own the stroke. Finish the touch gesture on the paper so the next toolbar tap fires a click.
  for (const type of ["touchstart","touchend"] as const) {
    field.addEventListener(type,event=>{
      if (event.cancelable && event.target instanceof Element && event.target.closest("[data-moon-pad]")) event.preventDefault();
    },{passive:false});
  }
  function point(event: PointerEvent, pad: SVGSVGElement) {
    const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(pad.getScreenCTM()!.inverse());
    return [Math.round(Math.min(240,Math.max(0,p.x))),Math.round(Math.min(150,Math.max(0,p.y)))].join(",");
  }
  field.addEventListener("pointerdown",event=>{
    const pad=event.target instanceof Element && event.target.closest<SVGSVGElement>("[data-moon-pad]");
    if (!pad || !event.isPrimary || event.button!==0 || pen?.pad.isConnected) return;
    const path=document.createElementNS(ns,"path");
    path.setAttribute("d","M"+point(event,pad)+"l.01,0");
    pad.querySelector("g")!.append(path);
    pen={id:event.pointerId,path,pad};
    pad.setPointerCapture(event.pointerId);
  });
  field.addEventListener("pointermove",event=>{
    if (pen?.id===event.pointerId) pen.path.setAttribute("d",pen.path.getAttribute("d")+"L"+point(event,pen.pad));
  });
  function release(event: PointerEvent) {
    if (!pen || pen.id!==event.pointerId) return;
    if (event.type==="pointerup") {
      pen.path.setAttribute("d",pen.path.getAttribute("d")+"L"+point(event,pen.pad));
      pen.path.setAttribute("data-finished","");
      const keep=field.querySelector<HTMLButtonElement>('[data-choice="keep-ink"]');
      if (keep) keep.disabled=false;
    } else pen.path.remove();
    pen=undefined;
  }
  field.addEventListener("pointerup",release);
  field.addEventListener("pointercancel",release);
  field.addEventListener("lostpointercapture",release);
}
