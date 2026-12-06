import * as THREE from "three";
import {springPlay} from "./spring-play";
import { byId } from "../dom";
import { bindPicking } from "./interaction";
import { createStage, reducedMotion } from "./stage";
import { buildModel, type Part, type WorkbenchView } from "./workbench-models";
import { labelReading, modelLabels } from "./workbench-labels";
import { annotateChoices } from "../lessons/choice-readings";

declare global {
  interface Window {
    mountGradeWorkbench?: (field: HTMLElement) => (step: number, choice?: string) => void;
    scienceWorkbenchArt?: Record<string, string>;
  }
}

function mountWorkbench(field: HTMLElement) {
  const canvas = byId<HTMLCanvasElement>("workbench-canvas"), frame = byId("workbench-stage");
  const labels = byId("workbench-labels"), viewButton = byId<HTMLButtonElement>("workbench-angle");
  const activity = document.body.dataset.activity!;
  const toolbar = byId("workbench-tools"), modelButton = byId("workbench-model"), pictureButton = byId("workbench-picture");
  const tags = modelLabels(labels, document.querySelector<SVGElement>("#workbench-guides")!, activity);
  toolbar.querySelectorAll("button").forEach(button => labelReading(button,button.textContent!.trim()));
  let controls = new Map<string, HTMLButtonElement>();
  const spring=document.body.dataset.term==="grade-1-second-term";
  const orbit=spring||["draw-ant","animal-tracks","animal-album","field-diary","fruit-share"].includes(activity);
  const freeOrbit=()=>orbit&&!(activity==="magnet-play"&&field.querySelector(".maze-board"));
  let yaw=.10, alternate = false, hovered: Part | null = null;
  let prefersModel = true, supported = false, worksheet = false;
  let play:ReturnType<typeof springPlay>|undefined;
  const stage = createStage(canvas, null, available);
  function available(active: boolean) {
    supported = active;
    const show = active && prefersModel && !worksheet;
    toolbar.hidden = !active || worksheet;
    frame.hidden = viewButton.hidden = !show;
    modelButton.setAttribute("aria-pressed", String(show));
    pictureButton.setAttribute("aria-pressed", String(!show));
    document.body.dataset.renderer = show ? "3d" : "flat";
    if(!show)play?.cancel();
    stage?.present(show);
  }
  if (!stage) { available(false); return (_step: number, _choice?: string) => {}; }
  available(true);
  modelButton.onclick = () => { prefersModel = true; available(supported); };
  pictureButton.onclick = () => { prefersModel = false; available(supported); };
  labels.addEventListener("click", event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-model-key]") : null;
    const key = button?.dataset.modelKey;
    if (!key) return;
    controls.get(key)?.click();
    labels.querySelector<HTMLButtonElement>(`[data-model-key="${CSS.escape(key)}"]`)?.focus({preventScroll:true});
  });

  const model = buildModel(activity);
  stage.scene.add(model.root);
  play=springPlay(stage,canvas,frame,key=>controls.get(key)?.click(),model.settled);
  field.addEventListener("click",e=>{
    if(!frame.hidden&&e.target instanceof Element&&e.target.closest("button[data-choice],button[data-part],button[data-discovery]"))play?.beforeChoice();
  },true);
  if(spring){
    const zoom=document.createElement("button");zoom.type="button";zoom.className="workbench-zoom";
    labelReading(zoom,"放大");zoom.setAttribute("aria-pressed","false");toolbar.insertBefore(zoom,viewButton);
    zoom.onclick=()=>{
      play?.cancel();const close=zoom.getAttribute("aria-pressed")!=="true";
      stage.camera.zoom=close?1.38:1;stage.camera.updateProjectionMatrix();
      zoom.setAttribute("aria-pressed",String(close));labelReading(zoom,close?"全景":"放大");
    };
  }
  const bounds = new THREE.Box3(), meshBounds = new THREE.Box3();
  const hitParts = new Map(model.parts.map(part => [part.object, part]));
  // Fit visible geometry only. An unused tray or a hidden second specimen must not widen the shot.
  function frameModel() {
    bounds.makeEmpty();
    const rotation = model.root.rotation.y;
    model.root.rotation.y = activity==="campus-compass"?0:freeOrbit() ? yaw : alternate ? -.36 : .10;
    model.root.updateMatrixWorld(true);
    model.subject.traverseVisible(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const geometry = object.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      bounds.union(meshBounds.copy(geometry.boundingBox!).applyMatrix4(object.matrixWorld));
    });
    model.root.rotation.y = rotation;
    model.root.updateMatrixWorld(true);
    const pitch = activity==="fruit-share"&&field.querySelector(".fruit-plate") ? .79
      : activity==="body-directions"&&field.querySelector(".classmate") ? .63
      : activity==="magnet-play" ? (field.querySelector(".maze-board") ? .76 : .25)
      : ["campus-compass","body-directions"].includes(activity) ? (alternate?.74:.91)
      : activity === "rabbit-watch" ? .20 : .42;
    if(activity==="sun-path"){
      bounds.min.set(-2.72,.11,-1.12);bounds.max.set(2.72,3.60,2.03);
    }else if(activity==="water-race"){
      bounds.min.set(-2.57,.03,-1.52);bounds.max.set(2.24,3.34,1.45);
    }
    stage!.frameSubject(bounds,pitch);
  }
  const actionFor = (part: Part) => {
    const keys=part.key().split("|").filter(key=>controls.has(key));
    return keys.find(key=>controls.get(key)?.getAttribute("aria-pressed")!=="true") ?? keys[0];
  };

  if(orbit){
    let drag:{id:number;x:number;y:number;angle:number;turned:boolean}|null=null;
    canvas.style.touchAction="pan-y";
    canvas.onpointerdown=e=>{if(freeOrbit()&&e.isPrimary&&e.button===0)drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:yaw,turned:false};};
    canvas.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x;
      if(!drag.turned && Math.abs(dx)>8 && Math.abs(dx)>Math.abs(e.clientY-drag.y)){
        drag.turned=true;cancelPicking();canvas.setPointerCapture(e.pointerId);
      }
      if(drag.turned){yaw=drag.angle+dx*.012;frameModel();}
    };
    canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
  }
  const cancelPicking=bindPicking(canvas, stage.camera, .14, {
    objects: hitParts,
    enabled(part) {
      let visible = part.object.visible;
      part.object.traverseAncestors(parent => { if (!parent.visible) visible = false; });
      return visible && !!actionFor(part);
    },
    tap(part) { const key = actionFor(part); if (key) controls.get(key)?.click(); },
    hover(part) { hovered = part; },
    engage() {}
  });
  let currentView:WorkbenchView,scrubbing=false;
  field.addEventListener("input",event=>{
    if(!(event.target instanceof HTMLInputElement)||!event.target.matches("[data-motion],[data-sun-time]")||!currentView)return;
    if(!play?.active()&&!scrubbing){play?.beforeChoice();scrubbing=true;}
    model.update({...currentView,choice:""});
  });
  field.addEventListener("change",()=>{if(scrubbing){play?.afterChoice();scrubbing=false;}});
  viewButton.onclick = () => {
    play?.cancel();
    if(freeOrbit())yaw+=Math.PI/4;
    alternate = !alternate;
    viewButton.setAttribute("aria-pressed", String(alternate));
    frameModel();
  };

  function settleInstant(){
    if(!reducedMotion.matches||!currentView)return;
    model.tick(0,0,true);model.root.updateMatrixWorld(true);
    frame.dataset.motion=model.settled()?"settled":"moving";
    const reading=model.evidence?.();if(reading)canvas.setAttribute("aria-label",reading);
  }
  reducedMotion.addEventListener("change",settleInstant);
  canvas.addEventListener("observation-photo",settleInstant,true);
  stage.start((dt, time) => {
    const instant = reducedMotion.matches;
    const angle = activity==="campus-compass"?0:freeOrbit() ? yaw : alternate ? -.36 : .10;
    model.root.rotation.y = instant ? angle : THREE.MathUtils.damp(model.root.rotation.y, angle, 8, dt);
    if(model.tick(dt,time,instant))frameModel();
    frame.dataset.motion=model.settled()?"settled":"moving";
    const reading=model.evidence?.();
    if(reading&&canvas.getAttribute("aria-label")!==reading)canvas.setAttribute("aria-label",reading);
    model.root.updateMatrixWorld(true);
    if(!frame.classList.contains("play-round"))tags.position(stage,canvas.clientWidth,canvas.clientHeight,hovered);
  },play?.afterRender);

  return (step: number, choice = "") => {
    controls = new Map();scrubbing=false;
    for (const button of field.querySelectorAll<HTMLButtonElement>("button[data-choice], button[data-part], button[data-discovery]")) {
      const key = button.dataset.choice ?? button.dataset.part ?? button.dataset.discovery;
      if (key && !button.disabled && !button.closest("[hidden]")) controls.set(key, button);
    }
    const view: WorkbenchView = { field, step, choice, controls };
    worksheet = !!field.querySelector("#sheet,.entry-form,.pair:has(.sketch-mini),.pair:has(.paper-note)");
    available(supported);
    play?.cancel();
    currentView=view;model.update(view);settleInstant();
    frameModel();
    play?.set(model.play?.(view),step,choice==="reset"||choice==="rewind");
    if(choice&&choice!=="reset"&&choice!=="rewind"&&!frame.hidden)play?.afterChoice();
    const seen = new Set<string>();
    tags.clear();
    for (const part of model.parts) {
      let visible = part.object.visible;
      part.object.traverseAncestors(parent => { if (!parent.visible) visible = false; });
      if (!visible) continue;
      const key = actionFor(part);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      tags.add(part,key,controls.get(key)!);
    }
    annotateChoices(labels);
    for (const plate of field.querySelectorAll(".rabbit-plate,.feature-sheet")) {
      const pins = [...plate.querySelectorAll<HTMLButtonElement>("button[data-choice]")];
      plate.classList.toggle("represented-pins", pins.every(pin =>
        labels.querySelector(`[data-model-key="${CSS.escape(pin.dataset.choice!)}"]`)));
    }
  };
}

if (document.getElementById("workbench-tools")) window.mountGradeWorkbench = mountWorkbench;
