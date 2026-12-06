import * as THREE from "three";
import {byId} from "../../dom";
import type {Sound} from "../../lab3d/audio";
import {bindPicking, guideHand} from "../../lab3d/interaction";
import {createStage, matHeight, reducedMotion} from "../../lab3d/stage";
import {clues} from "./sense-lab";
import {buildBananaStation, buildBellStation, buildOrangeStation, buildSenseFlags, buildSpongeStation, paintSenseMat, type Sense} from "./sense-lab-models";

export type Phase = "listen" | "sponge" | "smellTaste" | "match" | "finish";
export type Prop = "bell" | "sponge" | "orange" | "banana";
export type Item = Prop | "lens";
export const propFor: Record<Sense, Prop> = {ear: "bell", skin: "sponge", eye: "sponge", nose: "orange", tongue: "banana"};
export interface SenseExperiment {
  phase: Phase;
  found: Set<Sense>;
  paired: Set<Sense>;
  ghost: boolean;
}
interface Actions {
  availability(active: boolean): void;
  engage(): void;
  tap(item: Item, released?: boolean): void;
  sound(kind: Sound): void;
}

export function isActiveProp(state: SenseExperiment, prop: Prop) {
  switch (state.phase) {
    case "listen": return prop === "bell";
    case "sponge": return prop === "sponge";
    case "smellTaste": return prop === "orange" || prop === "banana";
    case "match": return state.paired.size<clues.length && prop === propFor[clues[state.paired.size].id];
    case "finish": return true;
  }
}

export function createSenseScene(state: SenseExperiment, actions: Actions) {
  const canvas = byId<HTMLCanvasElement>("stage"), hand = byId("hand");
  const stage = createStage(canvas, paintSenseMat, active => {
    clearEffects();
    actions.availability(active);
  });
  if (!stage) return null;

  const bell = buildBellStation(), sponge = buildSpongeStation();
  const orange = buildOrangeStation(), banana = buildBananaStation();
  const stations = {bell, sponge, orange, banana};
  const props: readonly Prop[] = ["bell", "sponge", "orange", "banana"];
  const labels = props.map(id => byId("label-" + id));
  const offsets = {
    bell: new THREE.Vector3(0, 1.48, 0), sponge: new THREE.Vector3(-.32, .98, -.06),
    orange: new THREE.Vector3(0, .96, -.18), banana: new THREE.Vector3(.06, .10, 1.00)
  };
  const flags = buildSenseFlags().map(flag => ({...flag, rise: 0}));
  stage.scene.add(bell.root, sponge.root, sponge.lens, orange.root, banana.root, ...flags.map(f => f.group));
  const targets = new Map<THREE.Object3D, Item>([
    [bell.root, "bell"], [sponge.spongePivot, "sponge"], [sponge.lens, "lens"], [orange.root, "orange"], [banana.root, "banana"]
  ]);
  const timeLeft = {waves: 0, shake: 0, lens: 0, compress: 0, aroma: 0, scoop: 0};
  const timers = Object.keys(timeLeft) as (keyof typeof timeLeft)[];
  const point = new THREE.Vector3(), destination = new THREE.Vector3();
  let hovered: Item | null = null, holding = false, opening = 0, squeeze = 0, velocity = 0, handTime = 0;

  const cancelPress = bindPicking(canvas, stage.camera, matHeight, {
    objects: targets, engage: actions.engage, tap: actions.tap,
    enabled(item) {
      if (item === "bell" && state.found.has("ear")) return true;
      return isActiveProp(state, item === "lens" ? "sponge" : item);
    },
    hover(item) { hovered = item; },
    press(item) {
      if (item !== "sponge" || state.phase === "match" && clues[state.paired.size].id !== "skin") return;
      const start = performance.now();
      holding = true;
      timeLeft.compress = 0;
      canvas.classList.add("dragging");
      actions.sound("squeeze");
      return cancelled => {
        holding = false;
        if (cancelled) return;
        // A tap still gives the block enough time to visibly compress.
        const held = (performance.now() - start) / 1000;
        timeLeft.compress = held < .18 ? .32 - held : 0;
        if (!timeLeft.compress) actions.sound("spring");
        actions.tap("sponge", true);
      };
    }
  });
  window.addEventListener("blur", cancelPress);
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancelPress(); });

  function clearEffects() {
    cancelPress();
    for (const key of timers) timeLeft[key] = 0;
    holding = false; hovered = null;
  }
  function reset() {
    clearEffects();
    opening = state.found.has("ear") ? 1 : 0;
    squeeze = velocity = handTime = 0;
    for (const flag of flags) flag.rise = state.paired.has(flag.id) ? 1 : 0;
    sponge.lens.position.copy(sponge.lensPark);
  }
  function ring() { timeLeft.shake = .85; timeLeft.waves = 1.85; }
  function effect(sense: Sense) {
    switch (sense) {
      case "ear": ring(); break;
      case "eye": timeLeft.lens = 2.4; break;
      case "skin": timeLeft.compress = .48; break;
      case "nose": timeLeft.aroma = 2.6; break;
      case "tongue": timeLeft.scoop = 2.6; break;
    }
  }
  function anchor(id: Prop) {
    return stage!.projectToScreen(point.copy(stations[id].root.position).add(offsets[id]));
  }

  let lastShot="";
  stage.start((dt, elapsed) => {
    const shot=state.phase+"-"+(state.phase==="match"?state.paired.size:"");
    if(shot!==lastShot){
      lastShot=shot;
      const bounds=new THREE.Box3();
      for(const [i,id] of props.entries()){
        const visible=state.phase==="finish"||isActiveProp(state,id);
        const station=stations[id].root;station.visible=visible;labels[i].hidden=!visible;
        if(visible){
          const origin=station.position;
          bounds.expandByPoint(origin.clone().add(new THREE.Vector3(-1.05,-.06,-.85)));
          bounds.expandByPoint(origin.clone().add(new THREE.Vector3(1.05,id==="bell"?3.42:1.78,1.03)));
        }
      }
      sponge.lens.visible=sponge.root.visible;
      stage.frameSubject(bounds,.40);
    }
    const still = reducedMotion.matches, time = still ? 0 : elapsed;
    const mix = still ? 1 : 1 - Math.exp(-8 * dt);
    const compressing = timeLeft.compress > 0;
    for (const key of timers) timeLeft[key] = Math.max(0, timeLeft[key] - dt);
    if (compressing && !timeLeft.compress && !holding) actions.sound("spring");

    const open = state.found.has("ear");
    opening = THREE.MathUtils.lerp(opening, open ? 1 : 0, mix);
    bell.lidPivot.rotation.x = -opening * THREE.MathUtils.degToRad(115);
    // Give the lid a head start before lifting the handle through the opening.
    const lift = THREE.MathUtils.smoothstep(opening, .25, 1);
    bell.bellRig.visible = lift > .001;
    bell.bellRig.scale.setScalar(.55 + lift * .45);
    bell.bellRig.position.y = .23 + lift * .93;
    const shake = still ? 0 : Math.sin(timeLeft.shake * 32) * timeLeft.shake;
    bell.boxGroup.rotation.z = open ? 0 : shake * .11;
    bell.bellPivot.rotation.z = open ? shake * .34 : 0;
    bell.bellPivot.rotation.x = -lift * (.16 + Math.abs(shake) * .55);
    bell.waves.forEach((wave, i) => {
      wave.visible = timeLeft.waves > 0;
      const p = (time * 1.45 + (i + .2) / 3) % 1;
      wave.scale.setScalar(.65 + p * 2.15);
      wave.position.y = (open ? 1.46 : 1.13) + p * .47;
      wave.material.opacity = (1 - p) * .85;
    });
    bell.notes.forEach((note, i) => {
      note.visible = timeLeft.waves > 0;
      const p = (time * .85 + i * .49) % 1;
      note.position.set((i ? 1 : -1) * (.56 + p * .22), 1.35 + p * .65, .04);
    });

    const target = holding || timeLeft.compress > 0 ? 1 : 0;
    if (still) { squeeze = target; velocity = 0; }
    else {
      // Small substeps keep the damped spring stable on slower renderers.
      const steps = Math.max(1, Math.ceil(dt * 120)), step = dt / steps;
      for (let i = 0; i < steps; i++) {
        velocity += ((target - squeeze) * 118 - velocity * 11) * step;
        squeeze = THREE.MathUtils.clamp(squeeze + velocity * step, -.13, 1);
      }
    }
    sponge.spongePivot.scale.set(1 + squeeze * .14, 1 - squeeze * .44, 1 + squeeze * .14);
    sponge.pressRing.position.y = .58 * sponge.spongePivot.scale.y + .012;
    sponge.pressRing.material.opacity = Math.max(0, squeeze) * .78;
    const looking = timeLeft.lens > 0;
    sponge.spongeMat.emissive.setHex(looking ? 0x12315a : 0);
    if (looking) destination.set(sponge.root.position.x + Math.sin(time * 3) * .15, matHeight + 1.18, .58);
    else destination.copy(sponge.lensPark);
    sponge.lens.position.lerp(destination, mix);
    sponge.lens.rotation.x = THREE.MathUtils.lerp(sponge.lens.rotation.x, looking ? -.78 : -1.46, mix);
    sponge.lens.rotation.z = THREE.MathUtils.lerp(sponge.lens.rotation.z, looking ? -.18 : -.35, mix);

    orange.aroma.visible = timeLeft.aroma > 0;
    orange.peel.rotation.z = orange.aroma.visible ? Math.sin(time * 14) * .065 : 0;
    if (orange.aroma.visible) {
      orange.aroma.rotation.y = time * .85;
      orange.dots.forEach((dot, i) => {
        const p = (time * .75 + i / orange.dots.length) % 1;
        dot.position.set(Math.cos(p * 6 + i) * .24, p * 1.05, Math.sin(p * 6 + i) * .18);
        dot.material.opacity = Math.sin(p * Math.PI) * .88;
      });
    }

    const scoop = timeLeft.scoop > 0 ? (still ? 1 : Math.sin((1 - timeLeft.scoop / 2.6) * Math.PI)) : 0;
    const approach = THREE.MathUtils.smoothstep(scoop, 0, .35), raise = THREE.MathUtils.smoothstep(scoop, .35, 1);
    const {spoon, spoonRest, scoopSlice, sliceRest} = banana;
    destination.set(sliceRest.x, .081, sliceRest.z);
    spoon.position.copy(spoonRest).lerp(destination, approach);
    spoon.position.y += .58 * raise; spoon.position.z += .17 * raise;
    spoon.rotation.z = .16 - .25 * raise;
    scoopSlice.position.copy(sliceRest);
    scoopSlice.position.y += .58 * raise; scoopSlice.position.z += .17 * raise;
    scoopSlice.rotation.z = -.09 * raise;
    banana.stars.visible = scoop > .45;
    if (banana.stars.visible) banana.starMeshes.forEach((star, i) => {
      const p = (time + i / banana.starMeshes.length) % 1, a = i * 1.2 + time * 2;
      star.position.set(Math.cos(a) * (.16 + p * .3), p * .75, Math.sin(a) * (.16 + p * .3));
      star.rotation.y = time * 4; star.material.opacity = Math.sin(p * Math.PI);
    });

    offsets.bell.y = 1.48 + lift * 1.12;
    // On a narrow mat, put the label at the block's front edge so the child
    // can see and touch both the block and the magnifier directly behind it.
    if (canvas.clientWidth <= 760) offsets.sponge.set(0, .08, .74);
    else offsets.sponge.set(-.32, looking ? 1.78 : .98, -.06);
    props.forEach((id, i) => {
      const active = isActiveProp(state, id) && state.phase !== "finish";
      const over = hovered === id || id === "sponge" && hovered === "lens";
      stations[id].halo.material.opacity = over ? .78 : active ? .48 + Math.sin(time * 4) * .18 : 0;
      const screen = anchor(id), label = labels[i];
      label.style.left = screen.x + "px"; label.style.top = screen.y + "px";
      label.classList.toggle("active", active);
    });
    for (const flag of flags) {
      flag.group.visible = state.phase==="finish" && state.paired.has(flag.id);
      flag.rise = flag.group.visible ? (still ? 1 : Math.min(1, flag.rise + dt * 4)) : 0;
      flag.group.scale.setScalar(Math.max(.001, flag.rise * (1 + Math.sin(flag.rise * Math.PI) * .22)));
    }
    handTime = state.ghost ? handTime + dt : 0;
    if (state.ghost) {
      const home = state.phase === "listen" ? bell.root.position : sponge.root.position;
      const to = stage.projectToScreen(point.copy(home).add(destination.set(.07, state.phase === "listen" ? 1.12 : .58, .10)));
      guideHand(hand, {x: to.x + 14, y: to.y - 19}, to, handTime, true);
    } else hand.style.opacity = "0";
    stage.focus(looking || state.phase === "match");
  });
  return {anchor, effect, ring, reset, clearEffects, cancelPress, wrong() { timeLeft.shake = .55; }};
}
