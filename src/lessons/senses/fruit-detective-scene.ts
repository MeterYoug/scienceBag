import * as THREE from "three";
import {byId} from "../../dom";
import {bindPicking, guideHand} from "../../lab3d/interaction";
import {createStage, matHeight, paintedTexture, reducedMotion} from "../../lab3d/stage";
import {buildApple, buildBalance, buildFlag, buildLens, masses, paintFruitMat, samples, type Sample} from "./fruit-detective-models";

export type Method = "weigh" | "look" | "smell" | "touch";
export type Phase = "predict" | "explore" | "verify" | "evidence" | "finish";
export interface Experiment {
  phase: Phase;
  guess: Sample | null;
  changingGuess: boolean;
  opened: boolean;
  ghost: boolean;
  pan: Record<Sample, number>;
}
type Pick = Sample | "lens";
interface Actions {
  availability(active: boolean): void;
  engage(): void;
  tap(item: Pick): void;
  drop(item: Sample, tray: number): void;
}

export function createFruitScene(state: Experiment, actions: Actions) {
  const canvas = byId<HTMLCanvasElement>("stage");
  const stage = createStage(canvas, paintFruitMat, active => {
    cancelDrag();
    actions.availability(active);
  });
  if (!stage) return null;
  const balance = buildBalance(), lens = buildLens(), flag = buildFlag();
  const apples = {real: buildApple("real"), model: buildApple("model")};
  const home = {real: new THREE.Vector3(.88, matHeight, .48), model: new THREE.Vector3(2.79, matHeight, .48)};
  const verifySpots = {real: new THREE.Vector3(.02, matHeight, 1.03), model: new THREE.Vector3(2.61, matHeight, 1.03)};
  const parking = new THREE.Vector3(1.97, matHeight + .15, -1.48);
  const points = balance.trays.map(t => t.position);
  const targets = new Map<THREE.Object3D, Pick>([[apples.real.root, "real"], [apples.model.root, "model"], [lens, "lens"]]);
  stage.scene.add(balance.root, apples.real.root, apples.model.root, lens, flag);
  const hand = byId("hand");
  const sampleLabels = {real: byId("label-real"), model: byId("label-model")};
  const panLabels = [byId("pan-left"), byId("pan-right")];
  const timeLeft = {lens: 0, smell: 0, seam: 0, shake: 0, real: 0, model: 0};
  const origin = new THREE.Vector3(), target = new THREE.Vector3(), aux = new THREE.Vector3();
  const positions = {real: home.real.clone(), model: home.model.clone()};
  let hovered: Pick | null = null, dragged: Sample | null = null, hotTray = -1;
  let angle = 0, velocity = 0, opening = 0, handTime = 0;
  const turn = {real: 0, model: 0};
  const enlargement = {real: 0, model: 0};
  const flight = {real: 0, model: 0};
  const lastPans = {real: -1, model: -1};

  const aroma = new THREE.Group();
  const particles = Array.from({length: 15}, (_, i) => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.025 + i % 3 * .012, 9, 7),
      new THREE.MeshBasicMaterial({color: i % 2 ? 0x99c780 : 0xf2c76b, transparent: true}));
    aroma.add(dot);
    return dot;
  });
  for (const side of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3(Array.from({length: 22}, (_, i) =>
      new THREE.Vector3(Math.sin(i * .27 + side) * .10 + side * .09, i / 22 * .75, Math.cos(i * .25) * .056)));
    const wisp = new THREE.Mesh(new THREE.TubeGeometry(path, 28, .012, 6, false),
      new THREE.MeshBasicMaterial({color: side > 0 ? 0xc6d68d : 0xe9c273, transparent: true, opacity: .80}));
    aroma.add(wisp);
  }
  const mist = new THREE.Sprite(new THREE.SpriteMaterial({transparent: true, depthWrite: false,
    map: paintedTexture(80, 80, g => {
      g.fillStyle = "rgba(215,213,203,.85)"; g.beginPath(); g.ellipse(40, 43, 31, 26, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#746d64"; g.textAlign = "center"; g.font = "bold 42px sans-serif"; g.fillText("?", 40, 57);
    })}));
  mist.scale.setScalar(.42);
  stage.scene.add(aroma, mist);
  const rings = samples.map(id => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(.42, .46, 40), new THREE.MeshBasicMaterial({
      color: id === "real" ? 0xe4a146 : 0x5f92bf, side: THREE.DoubleSide, transparent: true, depthWrite: false
    }));
    mesh.rotation.x = -Math.PI / 2;
    stage.scene.add(mesh);
    return {id, mesh};
  });

  function canDrag(id: Pick): id is Sample { return id !== "lens" && state.phase === "explore" && !state.changingGuess; }
  const cancelDrag = bindPicking<Pick>(canvas, stage.camera, matHeight, {
    objects: targets, trays: () => points, canDrag, engage: actions.engage, tap: actions.tap,
    hover(id) { hovered = id; },
    move(id, point, tray) {
      if (!canDrag(id)) return;
      dragged = id; hotTray = tray; flight[id] = 0;
      positions[id].set(THREE.MathUtils.clamp(point.x, -4, 3.8), matHeight + .6, THREE.MathUtils.clamp(point.z, -2, 2));
    },
    drop(id, tray, cancelled) {
      dragged = null; hotTray = -1;
      if (canDrag(id) && !cancelled) actions.drop(id, tray);
    }
  });

  function reset() {
    cancelDrag();
    angle = velocity = opening = handTime = 0;
    for (const key of Object.keys(timeLeft) as (keyof typeof timeLeft)[]) timeLeft[key] = 0;
    for (const id of samples) {
      turn[id] = flight[id] = enlargement[id] = 0; lastPans[id] = -1;
      positions[id].copy(home[id]);
      apples[id].root.position.copy(home[id]); apples[id].root.rotation.y = 0; apples[id].split(0);
    }
    flag.visible = aroma.visible = mist.visible = false;
    lens.position.copy(parking);
    balance.tilt(0);
    stage!.focus(false);
  }
  reset();

  let lastShot="";
  stage.start((dt, time) => {
    if(lastShot!==state.phase){
      lastShot=state.phase;
      const all=state.phase==="explore",initial=state.phase==="predict";
      balance.root.visible=all;
      stage.frameSubject(new THREE.Box3(new THREE.Vector3(all?-3.95:initial?.02:-1.19,.08,all?-1.70:-.46),
        new THREE.Vector3(all?3.65:3.84,all?2.24:1.72,all?1.9:2)),.44);
    }
    const still = reducedMotion.matches;
    const mix = still ? 1 : 1 - Math.exp(-8 * dt);
    for (const key of Object.keys(timeLeft) as (keyof typeof timeLeft)[]) timeLeft[key] = Math.max(0, timeLeft[key] - dt);
    const exploring = state.phase === "explore";
    const checking = state.phase !== "predict" && !exploring;
    const load = [0, 0];
    samples.forEach(id => { if (state.pan[id] >= 0 && id !== dragged) load[state.pan[id]] += masses[id]; });
    const tilt = THREE.MathUtils.clamp((load[0] - load[1]) / 460, -.34, .34);
    if (still) { angle = tilt; velocity = 0; }
    else {
      velocity += (tilt - angle) * 38 * dt;
      velocity *= Math.exp(-5.5 * dt);
      angle += velocity * dt;
    }
    balance.tilt(angle);
    opening = THREE.MathUtils.lerp(opening, state.opened ? 1 : 0, mix);
    for (const [i, tray] of balance.trays.entries()) {
      tray.ring.material.opacity = dragged ? hotTray === i ? .94 : .38 : 0;
      const screen = stage.projectToScreen(tray.position);
      const label = panLabels[i];
      label.style.left = screen.x + "px"; label.style.top = screen.y + "px";
      label.hidden = !exploring || state.changingGuess;
    }
    for (const id of samples) {
      const {root, halo, skin} = apples[id], pan = state.pan[id];
      target.copy(checking ? verifySpots[id] : home[id]);
      if (exploring && pan >= 0) { target.copy(points[pan]); target.y += .05; }
      if (lastPans[id] !== pan) { flight[id] = pan >= 0 && !still ? 1 : 0; lastPans[id] = pan; }
      if (dragged !== id) positions[id].lerp(target, mix);
      flight[id] = Math.max(0, flight[id] - dt * 1.8);
      root.position.copy(positions[id]);
      root.position.y += still ? 0 : .66 * Math.sin(flight[id] * Math.PI);
      if (id === "model" && !still) root.position.x += Math.sin(timeLeft.shake * 36) * timeLeft.shake * .13;
      const squash = still ? 0 : Math.sin(Math.min(1, timeLeft[id] / .48) * Math.PI) * .11;
      const underLens = exploring && timeLeft.lens > 0 && (timeLeft.lens > 1.5 ? "real" : "model") === id;
      enlargement[id] = THREE.MathUtils.lerp(enlargement[id], underLens ? .16 : 0, mix);
      const scale = 1 + opening * .20 + enlargement[id];
      root.scale.set((1 + squash) * scale, (1 - squash) * scale, (1 + squash) * scale * (id === "real" ? .97 : 1));
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, state.opened ? turn[id] : 0, mix);
      apples[id].split(opening);
      skin.emissive.setHex(id === "real" && timeLeft.real > 0 ? 0x381707 : 0);
      const choosing = state.phase === "predict" || state.changingGuess || (checking && !state.opened);
      halo.material.opacity = hovered === id ? .75 : choosing ? .29 : 0;
      const label = sampleLabels[id];
      const center = stage.projectToScreen(aux.copy(root.position).addScaledVector(THREE.Object3D.DEFAULT_UP, .46));
      const above = stage.projectToScreen(aux.copy(root.position).addScaledVector(THREE.Object3D.DEFAULT_UP, 1.25));
      label.style.left = center.x + "px"; label.style.top = center.y + "px";
      label.style.setProperty("--rise", (above.y - center.y) + "px");
      label.classList.toggle("shown", !state.opened && (!exploring || state.changingGuess || hovered === id));
    }
    const seam = apples.model.seam!;
    seam.material.color.setHex(timeLeft.seam > 0 ? 0xffce66 : 0xb32332);
    seam.material.opacity = timeLeft.seam > 0 ? still ? .93 : .87 + .12 * Math.sin(time * 14) : .30;
    if (state.guess && exploring) {
      flag.visible = true;
      flag.position.copy(apples[state.guess].root.position);
      flag.position.x -= .49; flag.position.z -= .41;
    } else flag.visible = false;
    lens.visible = exploring;
    const looking = exploring && timeLeft.lens > 0;
    stage.focus(looking || state.opened);
    if (looking) {
      const id = timeLeft.lens > 1.5 ? "real" : "model";
      target.copy(apples[id].root.position);
      target.x += .02; target.y += 1.13; target.z += .24;
    } else target.copy(parking);
    lens.position.lerp(target, mix);
    lens.rotation.x = THREE.MathUtils.lerp(lens.rotation.x, looking ? -.75 : -1.46, mix);
    lens.scale.setScalar(hovered === "lens" ? 1.07 : 1);
    aroma.visible = mist.visible = exploring && timeLeft.smell > 0;
    if (aroma.visible) {
      aroma.position.copy(apples.real.root.position); aroma.position.y += .93;
      mist.position.copy(apples.model.root.position); mist.position.y += 1.37;
      particles.forEach((dot, i) => {
        const p = ((still ? 0 : time * .69) + i / particles.length) % 1;
        dot.position.set(Math.cos(p * 6.5 + i) * .23, p * 1.05, Math.sin(p * 6.5 + i) * .16);
        dot.material.opacity = .25 + Math.sin(p * Math.PI) * .7;
      });
    }
    for (const {id, mesh} of rings) {
      mesh.visible = !still && timeLeft[id] > 0 && exploring;
      if (!mesh.visible) continue;
      mesh.position.copy(apples[id].root.position); mesh.position.y += .18;
      mesh.scale.setScalar(1 + (1 - timeLeft[id] / .48) * 1.18);
      mesh.material.opacity = timeLeft[id] / .48;
    }
    if (state.ghost) handTime += dt; else handTime = 0;
    origin.copy(apples.real.root.position); origin.y += .46;
    guideHand(hand, stage.projectToScreen(origin), stage.projectToScreen(points[0]), handTime, state.ghost && exploring);
  });
  return {
    reset, cancelDrag,
    clearEffects() { timeLeft.lens = timeLeft.smell = timeLeft.seam = timeLeft.real = timeLeft.model = 0; },
    effect(method: Method, id?: Sample) {
      if (method === "look") timeLeft.lens = timeLeft.seam = 3;
      if (method === "smell") timeLeft.smell = 3.2;
      if (method === "touch") {
        if (id !== "model") timeLeft.real = .48;
        if (id !== "real") { timeLeft.model = .48; timeLeft.seam = 2.6; }
      }
    },
    wrong() { timeLeft.shake = .62; timeLeft.seam = 1.7; },
    rotate(id: Sample) { turn[id] = turn[id] > 0 ? -.32 : .34; },
    anchor(id: Sample) {
      return stage.projectToScreen(aux.copy(apples[id].root.position).addScaledVector(THREE.Object3D.DEFAULT_UP, 1.35));
    }
  };
}
