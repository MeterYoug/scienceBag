import * as THREE from "three";
import { reducedMotion } from "../lab3d/stage";
import { buildBag, buildWritingDesk, bookWidth, bookHeight, bookDepth, type BookFinish } from "./bag-models-3d";
import type { ShelfView, Term } from "./book-selection";

interface SceneEvents {
  availability(active: boolean): void;
  setOpen(open: boolean): void;
  choose(term: Term): void;
  hover(term: Term | null): void;
}
const smooth = (n: number) => THREE.MathUtils.smoothstep(n, 0, 1);
const mix = THREE.MathUtils.lerp;

export function createBagScene3D(canvas: HTMLCanvasElement, dock: HTMLElement,
                                 finishes: BookFinish[], events: SceneEvents) {
  let renderer: THREE.WebGLRenderer;
  try {
    const options: WebGLContextAttributes = {alpha: false, antialias: true, depth: true, stencil: false};
    const context = canvas.getContext("webgl2", options);
    // Three r187 requires WebGL2. A WebGL1-only browser uses the same photo shelf.
    if (!context || context.isContextLost()) return null;
    renderer = new THREE.WebGLRenderer({canvas, context, ...options});
  } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const palette = getComputedStyle(canvas);
  scene.background = new THREE.Color(palette.getPropertyValue("--sb-scene").trim());
  scene.fog = new THREE.Fog(scene.background, 17, 40);
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xfffcf6, palette.getPropertyValue("--sb-ground-light").trim(), 1.28));
  const sun = new THREE.DirectionalLight(0xfff8e7, 1.28);
  sun.position.set(-5.5, 10, 6.5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30});
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .014;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xeff9ff, .42);
  fill.position.set(5, 5, -4); scene.add(fill);
  const deskTools = buildWritingDesk(scene, palette.getPropertyValue("--sb-desk").trim());
  const {root, shell, hinge, zipper, books} = buildBag(scene, finishes);
  const corners = (box: THREE.Box3) => [box.min.x, box.max.x].flatMap(x =>
    [box.min.y, box.max.y].flatMap(y => [box.min.z, box.max.z].map(z => new THREE.Vector3(x, y, z))));
  const toolCorners = deskTools.flatMap(tool => corners(new THREE.Box3().setFromObject(tool)));
  const hingeCenter = hinge.getWorldPosition(new THREE.Vector3());
  const doorCorners = corners(new THREE.Box3().setFromObject(hinge)).map(p => p.sub(hingeCenter));
  const bookIndex = new Map(books.map((book, i) => [book.term, i]));
  const shellMeshes: THREE.Mesh[] = [];
  shell.traverse(object => { if (object instanceof THREE.Mesh) shellMeshes.push(object); });
  const pickable = [...books.map(book => book.mesh), ...shellMeshes];
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), parallax = new THREE.Vector2();
  const target = new THREE.Vector3(), world = new THREE.Vector3(), forward = new THREE.Vector3();
  const restRotation = new THREE.Quaternion();
  const eye = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  const doorAxis = new THREE.Vector3(0, 1, 0), corner = new THREE.Vector3();
  let coverX = 0, coverY = 0, coverWidth = 0, coverHeight = 0;
  let width = 1, height = 1, previous = 0, request = 0, redrawUntil = 0;
  let active = true, bagHovered = false, hovered = -1, selected = 0;
  let mode: ShelfView | "pulling" | "returning" = "closed";
  let openness = 0, flight = 0;
  let turn: {from: number; to: number; start: number; duration: number} | undefined;
  let travel: {from: number; to: number; start: number; duration: number; done: () => void} | undefined;

  function wake(duration = 0) {
    redrawUntil = Math.max(redrawUntil, performance.now() + duration);
    if (active && !document.hidden && !request) request = requestAnimationFrame(draw);
  }
  function measure() {
    width = Math.max(1, canvas.clientWidth); height = Math.max(1, canvas.clientHeight);
    const stageBox = canvas.getBoundingClientRect(), coverBox = dock.getBoundingClientRect();
    coverWidth = coverBox.width; coverHeight = coverBox.height;
    coverX = coverBox.left - stageBox.left + coverWidth / 2;
    coverY = coverBox.top - stageBox.top + coverHeight / 2;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width <= 680 ? 41 : 33;
    camera.updateProjectionMatrix();
    wake();
  }
  function positionCamera(dt: number) {
    const amount = reducedMotion.matches ? 1 : 1 - Math.exp(-8 * dt);
    parallax.lerp(pointer, amount);
    const sway = reducedMotion.matches ? 0 : 1 - openness;
    const theta = mix(.30, -1.33, openness) + parallax.x * .035 * sway;
    const elevation = mix(.205, .152, openness) - parallax.y * .016 * sway;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // Fit the open door as well as the bag within the stage.
    const fitWidth = mix(2.10, 2.63, openness) / (tan * width / height) + 1.4;
    const fitHeight = 1.78 / tan + 1.18;
    let distance = Math.max(width > 680 ? 8.45 : 0, fitWidth, fitHeight);
    target.set(mix(width <= 680 ? .68 : .20, -.72, openness), mix(1.50, 1.45, openness), mix(.10, -.81, openness));
    eye.set(Math.sin(theta) * Math.cos(elevation), Math.sin(elevation), Math.cos(theta) * Math.cos(elevation));
    right.set(Math.cos(theta), 0, -Math.sin(theta)); up.crossVectors(eye, right);
    const halfWidth = tan * width / height * .94, halfHeight = tan * .98;
    // Corners nearer the lens need extra distance even when their world-space span fits.
    const include = (p: THREE.Vector3) => {
      p.sub(target);
      distance = Math.max(distance, p.dot(eye) + Math.max(Math.abs(p.dot(right)) / halfWidth, Math.abs(p.dot(up)) / halfHeight));
    };
    for (const p of doorCorners) include(corner.copy(p).applyAxisAngle(doorAxis, -THREE.MathUtils.degToRad(132) * openness).add(hingeCenter));
    for (const p of toolCorners) include(corner.copy(p));
    camera.position.copy(eye).multiplyScalar(distance).add(target);
    camera.lookAt(target); camera.updateMatrixWorld();
  }
  function moveBookToStand(mesh: THREE.Mesh, position: THREE.Vector3) {
    // Match the plane of the printed cover to the DOM cover before changing ownership.
    const reveal = smooth((flight - .46) / .54);
    mesh.position.copy(position);
    mesh.position.x -= 2.22 * smooth(flight / .46);
    mesh.position.y += .12 * Math.sin(Math.PI * flight);
    mesh.quaternion.identity(); mesh.scale.setScalar(1);
    if (!reveal) return;
    const faceDistance = 4.9;
    const scalePerPixel = 2 * faceDistance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / height;
    const sx = coverWidth * scalePerPixel / bookWidth, sy = coverHeight * scalePerPixel / bookHeight;
    camera.getWorldDirection(forward);
    world.set(coverX / width * 2 - 1, 1 - coverY / height * 2, .5).unproject(camera).sub(camera.position);
    world.multiplyScalar(faceDistance / world.dot(forward)).add(camera.position);
    world.addScaledVector(forward, bookDepth * sy / 2).sub(root.position);
    mesh.position.lerp(world, reveal);
    mesh.quaternion.slerpQuaternions(restRotation, camera.quaternion, reveal);
    mesh.scale.set(mix(1, sx, reveal), mix(1, sy, reveal), mix(1, sy, reveal));
  }
  function draw(now: number) {
    request = 0;
    if (!active || document.hidden) return;
    const dt = previous ? Math.min(.5, (now - previous) / 1000) : 1 / 60;
    previous = now;
    if (turn) {
      const t = reducedMotion.matches ? 1 : (now - turn.start) / turn.duration;
      openness = mix(turn.from, turn.to, smooth(t));
      if (t >= 1) turn = undefined;
    }
    if (travel) {
      const t = reducedMotion.matches ? 1 : THREE.MathUtils.clamp((now - travel.start) / travel.duration, 0, 1);
      flight = mix(travel.from, travel.to, t);
      if (t >= 1) {
        mode = travel.to ? "reading" : "open";
        travel.done(); travel = undefined;
      }
    }
    positionCamera(dt);
    hinge.rotation.y = -THREE.MathUtils.degToRad(132) * openness;
    zipper.rotation.x = bagHovered && !reducedMotion.matches ? .12 : 0;
    root.position.x = .12 + 1.85 * smooth((flight - .40) / .60);
    root.position.y = .048;
    for (const [index, book] of books.entries()) {
      const {mesh, rest} = book;
      mesh.visible = !(mode === "reading" && index === selected);
      if (index === selected && flight > 0) { moveBookToStand(mesh, rest); continue; }
      const distance2 = (index - hovered) ** 2;
      // A narrow crest and a broad shoulder give the adjacent spines about .20 and .08 units of travel.
      const chosenGrade = finishes[index].grade === finishes[selected].grade;
      const wave = mode !== "open" ? 0 : hovered >= 0
        ? .53 * Math.exp(-2.8 * distance2) + .47 * Math.exp(-.28 * distance2) : chosenGrade ? .23 : 0;
      const gain = reducedMotion.matches ? 1 : 1 - Math.exp(-14 * dt);
      book.peek = mix(book.peek, wave, gain);
      const entry = !reducedMotion.matches && turn?.to === 1
        ? .085 * Math.sin(Math.PI * THREE.MathUtils.clamp((openness - .46 - index * .014) / .34, 0, 1)) : 0;
      const reach = book.peek * smooth((openness - .32) / .56);
      mesh.position.set(rest.x - .52 * reach - entry, rest.y + .055 * reach, rest.z);
      mesh.rotation.set(0, 0, -.030 * reach);
      mesh.scale.setScalar(1);
    }
    scene.updateMatrixWorld();
    renderer.render(scene, camera);
    if (turn || travel || (!reducedMotion.matches && now < redrawUntil)) wake();
  }
  function show(next: ShelfView, term: Term, effects: boolean) {
    const was = mode, oldIndex = selected;
    travel?.done(); travel = undefined;
    selected = bookIndex.get(term)!;
    if (next === "reading") books[selected].illustrate(wake);
    hovered = -1; bagHovered = false; canvas.classList.remove("pointing");
    const animate = active && effects && !reducedMotion.matches;
    const to = next === "closed" ? 0 : 1;
    const now = performance.now();
    let doorWait = 0;
    if (!animate) { openness = to; turn = undefined; }
    else if (to !== openness) {
      const duration = (next === "reading" ? 310 : 710) * Math.abs(to - openness);
      turn = {from: openness, to, start: now, duration};
      if (next === "reading") doorWait = duration;
    } else turn = undefined;
    const taking = next === "reading" && (was === "open" || was === "returning");
    const returning = next === "open" && (was === "reading" || was === "pulling");
    wake(850);
    if (animate && (taking || returning)) {
      if (oldIndex !== selected) flight = 0;
      mode = taking ? "pulling" : "returning";
      const end = taking ? 1 : 0;
      return new Promise<void>(done => {
        travel = {from: flight, to: end, start: now + doorWait, duration: Math.max(1, 680 * Math.abs(end - flight)), done};
      });
    }
    mode = next; flight = next === "reading" ? 1 : 0;
    if (active) { cancelAnimationFrame(request); draw(now); }
  }
  function hover(term: Term | null) {
    const index = term === null ? -1 : bookIndex.get(term)!;
    if (index >= 0) books[index].illustrate(wake);
    if (hovered !== index) { hovered = index; wake(550); }
  }
  function hit(event: PointerEvent): Term | "bag" | null {
    if (!active || (mode !== "closed" && mode !== "open")) return null;
    const box = canvas.getBoundingClientRect();
    pointer.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
    ray.setFromCamera(pointer, camera);
    if (mode === "closed") return ray.intersectObjects(shellMeshes, false).length ? "bag" : null;
    const first = ray.intersectObjects(pickable, false)[0]?.object;
    return first ? books.find(book => book.mesh === first)?.term ?? "bag" : null;
  }
  function point(event: PointerEvent) {
    const picked = hit(event);
    const overBag = picked === "bag";
    if (overBag !== bagHovered) { bagHovered = overBag; wake(); }
    canvas.classList.toggle("pointing", picked !== null);
    events.hover(picked === "bag" ? null : picked);
    return picked;
  }
  let press: {id: number; x: number; y: number; book: ReturnType<typeof hit>} | undefined;
  canvas.addEventListener("pointermove", event => { if (event.isPrimary) point(event); });
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    press = {id: event.pointerId, x: event.clientX, y: event.clientY, book: point(event)};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointerup", event => {
    const start = press; press = undefined;
    if (!start || start.id !== event.pointerId || Math.hypot(start.x - event.clientX, start.y - event.clientY) > 12) return;
    if (start.book === "bag" && (mode === "closed" || mode === "open")) events.setOpen(mode === "closed");
    else if (start.book && start.book !== "bag" && mode === "open") events.choose(start.book);
  });
  function clearPointer() {
    bagHovered = false; pointer.set(0, 0); canvas.classList.remove("pointing"); events.hover(null);
    wake();
  }
  canvas.addEventListener("pointerleave", clearPointer);
  canvas.addEventListener("pointercancel", () => { press = undefined; clearPointer(); });
  canvas.addEventListener("lostpointercapture", () => { press = undefined; });
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault(); active = false; press = undefined;
    cancelAnimationFrame(request); request = 0;
    travel?.done(); travel = undefined;
    events.availability(false);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    active = true; measure(); events.availability(true); wake();
  });
  const observer = new ResizeObserver(measure);
  [canvas, dock].forEach(element => observer.observe(element));
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(request); request = 0; previous = 0;
    if (!document.hidden) wake();
  });
  reducedMotion.addEventListener("change", () => wake(600));
  measure();
  return {show, hover, stamp(term: Term, completed: boolean) {
    books[bookIndex.get(term)!].stamp(completed);
    wake();
  }};
}

export type BagScene = NonNullable<ReturnType<typeof createBagScene3D>>;
