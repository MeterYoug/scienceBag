import * as THREE from "three";

export const matHeight = 0.14;
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const ramp = new THREE.DataTexture(new Uint8Array([125, 180, 228, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
const ink = new THREE.LineBasicMaterial({color: 0x2a3040, transparent: true, opacity: 0.70});

export function createToonMaterial(color: THREE.ColorRepresentation, extra: THREE.MeshToonMaterialParameters = {}) {
  return new THREE.MeshToonMaterial({color, gradientMap: ramp, ...extra});
}

export function addInkEdges(mesh: THREE.Mesh, threshold = 28) {
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, threshold), ink));
}

export function solid(geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], outline = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  if (outline) addInkEdges(mesh);
  return mesh;
}

type Painter = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

export function paintedTexture(width: number, height: number, paint: Painter) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  paint(ctx, width, height);
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function book(scene: THREE.Scene, markings: Painter, coverColor: string, deskColor: string) {
  const wood = paintedTexture(512, 512, (g, w, h) => {
    g.fillStyle = deskColor;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 88; i++) {
      const y = i * h / 88;
      const bend = Math.sin(i * 3.1) * 12;
      g.strokeStyle = i % 4 ? "rgba(79,115,103,.05)" : "rgba(255,255,241,.25)";
      g.lineWidth = i % 3 + 1;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * .22, y + bend, w * .64, y - bend, w, y);
      g.stroke();
    }
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.strokeStyle = "rgba(98,128,116,.065)";
      g.ellipse(298, 212, 29 + i * 19, 2 + i * 2.4, .017, 0, Math.PI * 2);
      g.stroke();
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  wood.repeat.set(9, 9);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshLambertMaterial({map: wood}));
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -.33;
  desk.receiveShadow = true;
  scene.add(desk);

  function slab(w: number, h: number, d: number, x: number, y: number, color: string) {
    const mesh = solid(new THREE.BoxGeometry(w, h, d), createToonMaterial(color), false);
    mesh.position.set(x, y, 0);
    scene.add(mesh);
  }
  slab(10.8, .09, 6.8, 0, -.255, coverColor);
  slab(.14, .14, 6.47, 0, -.12, "#ad8155");
  for (const side of [-1, 1]) {
    slab(5.18, .17, 6.45, side * 2.64, -.12, "#f3dfb9");
    slab(5.16, .025, 6.46, side * 2.64, -.12, "#dac398");
    slab(5.16, .05, 6.43, side * 2.64, -.035, "#fff7e5");
  }
  const paper = paintedTexture(1024, 585, (g, w, h) => {
    g.fillStyle = "#fff8e9";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e7d9bc";
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 18; x < w; x += 36) { g.moveTo(x, 0); g.lineTo(x, h); }
    for (let y = 18; y < h; y += 36) { g.moveTo(0, y); g.lineTo(w, y); }
    g.stroke();
    g.lineWidth = 4;
    g.strokeStyle = "#d8be93";
    g.strokeRect(13, 13, w - 26, h - 26);
    markings(g, w, h);
  });
  const edge = createToonMaterial("#ebd8b5");
  const mat = solid(new THREE.BoxGeometry(8.4, matHeight, 4.8),
    [edge, edge, createToonMaterial("white", {map: paper}), edge, edge, edge], false);
  mat.position.y = matHeight / 2;
  scene.add(mat);
}

export function createStage(canvas: HTMLCanvasElement, markings: Painter | null, availability: (active: boolean) => void, coverColor = "#e56d17") {
  let renderer: THREE.WebGLRenderer;
  try {
    const options: WebGLContextAttributes = {antialias: true, alpha: false, depth: true, stencil: false};
    const context = canvas.getContext("webgl2", options);
    if (!context || !("isContextLost" in context) || context.isContextLost()) return null;
    renderer = new THREE.WebGLRenderer({canvas, context, antialias: true, alpha: false});
  } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  // Three r187 implements soft PCF sampling with PCFShadowMap.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const palette = canvas.closest(".workbench-course, .school-lab, #lab") ? getComputedStyle(canvas) : undefined;
  const sceneColor = palette?.getPropertyValue("--sb-scene").trim();
  const deskColor = palette?.getPropertyValue("--sb-desk").trim();
  scene.background = new THREE.Color(sceneColor || "#d4e0d7");
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 150);
  scene.add(new THREE.HemisphereLight(0xfffcf4, palette?.getPropertyValue("--sb-ground-light").trim() || 0xb0c5b9, 1.30));
  const sun = new THREE.DirectionalLight(0xfff9ec, 1.32);
  sun.position.set(-4.5, 11.5, 6.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 35});
  sun.shadow.bias = -.0006;
  sun.shadow.normalBias = .012;
  sun.shadow.radius = 2;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xf0f9ff, .38);
  fill.position.set(5, 5, -4);
  scene.add(fill);
  if (markings) book(scene, markings, coverColor, deskColor || "#d4e0d7");
  else {
    const specimenTable = document.body.dataset.term === "grade-1-second-term" || document.body.classList.contains("school-lab");
    scene.background = new THREE.Color(sceneColor || (specimenTable ? "#edece2" : "#dbeae2"));
    scene.fog = new THREE.FogExp2(scene.background, specimenTable ? .033 : .065);
    const floorMaterial = new THREE.MeshLambertMaterial({color: deskColor || (specimenTable ? "#e2e2d5" : "#c6d9ca")});
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(160,160), floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = matHeight;
    floor.receiveShadow = true;
    scene.add(floor);
    if(specimenTable){
      const lighting=paintedTexture(256,128,(ctx,w,h)=>{
        const sky=ctx.createLinearGradient(0,0,0,h);
        sky.addColorStop(0,"#f4f3ed");sky.addColorStop(.48,"#c5c8c3");
        sky.addColorStop(.56,"#878b84");sky.addColorStop(1,"#b3ad9d");
        ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
        ctx.fillStyle="#ffffff";ctx.fillRect(26,16,42,72);ctx.fillRect(175,28,22,53);
        ctx.fillStyle="#48554f";ctx.fillRect(102,35,12,55);
      });
      lighting.mapping=THREE.EquirectangularReflectionMapping;
      scene.environment=lighting;scene.environmentIntensity=.42;
    }
  }

  let width = 0, height = 0, focus = 0, targetFocus = 0;
  let active = true, presented = true, previous = 0, elapsed = 0, request = 0;
  let frame: ((dt: number, time: number) => void) | undefined;
  const point = new THREE.Vector3();
  const subjectCenter = new THREE.Vector3(), subjectSize = new THREE.Vector3();
  let subjectPitch: number | undefined;

  function positionCamera() {
    if (subjectPitch !== undefined) {
      const up = Math.cos(subjectPitch), depth = Math.sin(subjectPitch);
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const distance = Math.max(subjectSize.x / camera.aspect, subjectSize.y * up + subjectSize.z * depth)
        / (2 * tangent * .90) + (subjectSize.y * depth + subjectSize.z * up) / 2;
      camera.position.copy(subjectCenter);
      camera.position.y += depth * distance;
      camera.position.z += up * distance;
      camera.lookAt(subjectCenter);
      camera.updateMatrixWorld();
      return;
    }
    const narrow = width <= 620;
    const angle = narrow ? .82 : .68;
    const halfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfWidth = halfFov * camera.aspect;
    // Include perspective foreshortening at the near edge of the 8.4-wide mat.
    const x = 0;
    const fitWidth = 4.15 / halfWidth + 1.7;
    const fitHeight = 2.65 / halfFov + 2.2;
    const distance = Math.max(10, fitWidth, fitHeight) * (1.025 - .055 * focus);
    const y = .46, z = .08;
    camera.position.set(x, y + Math.sin(angle) * distance, z + Math.cos(angle) * distance);
    camera.lookAt(x, y, z);
    camera.updateMatrixWorld();
  }
  function resize() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width <= 620 ? 42 : 35;
    camera.updateProjectionMatrix();
    positionCamera();
  }
  let afterRender:(()=>void)|undefined;
  function render(now: number) {
    request = 0;
    if (!active || !presented || document.hidden || !frame) return;
    const dt = previous ? Math.min(.08, (now - previous) / 1000) : 0;
    previous = now;
    elapsed += dt;
    focus = reducedMotion.matches ? targetFocus : THREE.MathUtils.damp(focus, targetFocus, 5, dt);
    if (subjectPitch === undefined) positionCamera();
    frame(dt, elapsed);
    renderer.render(scene, camera);
    afterRender?.();
    request = requestAnimationFrame(render);
  }
  function resume() {
    cancelAnimationFrame(request);
    previous = 0;
    if (active && presented && !document.hidden && frame) request = requestAnimationFrame(render);
  }
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    active = false;
    resume();
    availability(false);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    active = true;
    resize();
    availability(true);
    resume();
  });
  document.addEventListener("visibilitychange", resume);
  new ResizeObserver(resize).observe(canvas);
  resize();
  function capture(maxWidth:number,detail?:{x:number;y:number;size:number}){
    renderer.render(scene,camera);
    const image=document.createElement("canvas"),ratio=canvas.width/Math.max(1,canvas.clientWidth);
    const size=detail?Math.min(canvas.width,canvas.height,Math.max(1,detail.size*ratio)):0;
    const w=size||canvas.width,h=size||canvas.height;
    const x=detail?THREE.MathUtils.clamp(detail.x*ratio-w/2,0,canvas.width-w):0;
    const y=detail?THREE.MathUtils.clamp(detail.y*ratio-h/2,0,canvas.height-h):0;
    image.width=Math.min(maxWidth,w);image.height=Math.max(1,Math.round(image.width*h/w));
    image.getContext("2d")!.drawImage(canvas,x,y,w,h,0,0,image.width,image.height);
    return image.toDataURL("image/webp",.84);
  }
  canvas.addEventListener("observation-photo",event=>{
    const deliver=(event as CustomEvent<(url:string)=>void>).detail;
    if(active && presented && typeof deliver==="function")deliver(capture(360));
  });
  return {
    scene,camera,capture,
    start(update: NonNullable<typeof frame>, after?:()=>void) { frame = update; afterRender=after; resume(); },
    present(show: boolean) {
      if (show === presented) return;
      presented = show;
      if (show) resize();
      resume();
    },
    focus(detail: boolean) { targetFocus = detail ? 1 : 0; },
    frameSubject(bounds: THREE.Box3, pitch: number) {
      if (bounds.isEmpty()) return;
      bounds.getCenter(subjectCenter);
      bounds.getSize(subjectSize);
      subjectPitch = pitch;
      positionCamera();
    },
    projectToScreen(world: THREE.Vector3) {
      point.copy(world).project(camera);
      return {x: (1 + point.x) * width / 2, y: (1 - point.y) * height / 2};
    }
  };
}

export type LabStage = NonNullable<ReturnType<typeof createStage>>;
