import * as THREE from "three";
import {reducedMotion} from "./stage";

export interface ScreenPoint { x: number; y: number }

interface Picking<T> {
  objects: ReadonlyMap<THREE.Object3D, T>;
  trays?(): readonly THREE.Vector3[];
  canDrag?(id: T): boolean;
  enabled?(id: T): boolean;
  press?(id: T): ((cancelled: boolean) => void) | undefined;
  tap(id: T): void;
  hover(id: T | null): void;
  move?(id: T, point: THREE.Vector3, tray: number): void;
  drop?(id: T, tray: number, cancelled: boolean): void;
  engage(): void;
}

export function bindPicking<T>(canvas: HTMLCanvasElement, camera: THREE.Camera, surfaceY: number, actions: Picking<T>) {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -surfaceY);
  const hit = new THREE.Vector3();
  const roots = [...actions.objects.keys()];
  let press: {item: T; pointer: number; x: number; y: number; dragging: boolean; held: boolean;
    endPress?: (cancelled: boolean) => void} | null = null;
  let holdTimer = 0;

  function aim(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(ndc, camera);
  }
  function pick() {
    for (const root of roots) root.updateWorldMatrix(true, true);
    for (const {object} of ray.intersectObjects(roots, true)) {
      if (!(object instanceof THREE.Mesh) || object.userData.ignorePick) continue;
      for (let part: THREE.Object3D | null = object; part; part = part.parent) {
        if (!part.visible) break;
        if (actions.objects.has(part)) {
          const item = actions.objects.get(part)!;
          if (!actions.enabled || actions.enabled(item)) return item;
          break;
        }
      }
    }
    return null;
  }
  function nearestTray() {
    let nearest = -1, distance = .83;
    actions.trays?.().forEach((tray, i) => {
      plane.constant = -tray.y;
      if (!ray.ray.intersectPlane(plane, hit)) return;
      const delta = Math.hypot(tray.x - hit.x, tray.z - hit.z);
      if (delta < distance) { nearest = i; distance = delta; }
    });
    return nearest;
  }
  function release(cancelled: boolean) {
    clearTimeout(holdTimer);
    const current = press;
    press = null;
    if (!current) return;
    canvas.classList.remove("dragging");
    if (canvas.hasPointerCapture(current.pointer)) canvas.releasePointerCapture(current.pointer);
    if (current.endPress) current.endPress(cancelled);
    else if (current.dragging) actions.drop?.(current.item, cancelled ? -1 : nearestTray(), cancelled);
    else if (!cancelled && !current.held) actions.tap(current.item);
    actions.hover(null);
  }
  canvas.addEventListener("pointerdown", e => {
    if (press || !e.isPrimary || e.button !== 0) return;
    actions.engage();
    aim(e);
    const item = pick();
    if (item === null) return;
    press = {item, pointer: e.pointerId, x: e.clientX, y: e.clientY, held: false, dragging: false};
    canvas.setPointerCapture(e.pointerId);
    press.endPress = actions.press?.(item);
    if (!press.endPress && actions.canDrag?.(item)) holdTimer = window.setTimeout(() => {
      if (press && !press.dragging) { press.held = true; actions.tap(item); }
    }, 480);
  });
  canvas.addEventListener("pointermove", e => {
    if (!e.isPrimary || (press && e.pointerId !== press.pointer)) return;
    aim(e);
    if (!press) {
      const hovered = e.pointerType === "mouse" ? pick() : null;
      canvas.style.cursor = hovered === null ? "default" : "pointer";
      actions.hover(hovered);
      return;
    }
    if (press.held || press.endPress || !actions.canDrag?.(press.item)) return;
    if (!press.dragging && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 7) return;
    clearTimeout(holdTimer);
    press.dragging = true;
    canvas.classList.add("dragging");
    const tray = nearestTray();
    plane.constant = -(surfaceY + .55);
    if (ray.ray.intersectPlane(plane, hit)) actions.move?.(press.item, hit, tray);
  });
  canvas.addEventListener("pointerup", e => {
    if (press?.pointer === e.pointerId) { aim(e); release(false); }
  });
  for (const event of ["pointercancel", "lostpointercapture"] as const) {
    canvas.addEventListener(event, e => { if (press?.pointer === e.pointerId) release(true); });
  }
  canvas.addEventListener("pointerleave", () => { if (!press) actions.hover(null); });
  return () => release(true);
}

export function guideHand(el: HTMLElement | SVGElement, from: ScreenPoint, to: ScreenPoint, time: number, enabled: boolean) {
  if (!enabled || reducedMotion.matches) { el.style.opacity = "0"; return; }
  const phase = (time * .48) % 1;
  const t = THREE.MathUtils.smoothstep(phase, .09, .81);
  const x = THREE.MathUtils.lerp(from.x, to.x, t) - 14;
  const y = THREE.MathUtils.lerp(from.y, to.y, t) - 4 - Math.sin(t * Math.PI) * 26;
  el.style.transform = `translate(${x}px, ${y}px)`;
  el.style.opacity = String(Math.min(1, phase * 12, (1 - phase) * 10) * .9);
}
