import * as THREE from "three";
import {fruitPiece} from "../../lab3d/fruit-pieces";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {createToonMaterial as toon, matHeight, paintedTexture, solid} from "../../lab3d/stage";
import {matches} from "./sense-lab";

export type Sense = typeof matches[number]["id"];

export function paintSenseMat(g: CanvasRenderingContext2D) {
  // 左区：听一听神秘圆垫
  g.save();
  g.setLineDash([10, 7]); g.strokeStyle = '#d88b43'; g.lineWidth = 3;
  g.beginPath(); g.arc(204, 315, 132, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]); g.strokeStyle = 'rgba(216,139,67,.28)'; g.lineWidth = 2;
  g.beginPath(); g.arc(204, 315, 154, -0.7, 0.7); g.stroke();
  g.beginPath(); g.arc(204, 315, 154, Math.PI - 0.7, Math.PI + 0.7); g.stroke();
  g.fillStyle = 'rgba(245,193,124,.18)'; g.beginPath(); g.arc(204, 315, 128, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#b46a26'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center';
  g.fillText('01', 204, 152);
  g.restore();

  // 中区：摸和看观察垫 + 软硬刻度
  g.save();
  g.setLineDash([10, 7]); g.strokeStyle = '#538bc4'; g.lineWidth = 3;
  g.strokeRect(386, 174, 246, 266);
  g.fillStyle = 'rgba(131,182,235,.13)'; g.fillRect(390, 178, 238, 258);
  g.setLineDash([]); g.strokeStyle = '#89aed4'; g.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    const y = 210 + i * 32;
    g.beginPath(); g.moveTo(396, y); g.lineTo(i % 2 ? 408 : 415, y); g.stroke();
  }
  g.fillStyle = '#366da6'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center';
  g.fillText('02', 509, 152);
  g.restore();

  // 右区：闻和尝双餐垫
  g.save();
  g.setLineDash([10, 7]); g.strokeStyle = '#4e9b64'; g.lineWidth = 3;
  g.beginPath(); g.arc(816, 198, 96, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(247,178,94,.16)'; g.beginPath(); g.arc(816, 198, 92, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(816, 398, 120, 86, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(133,205,152,.15)'; g.beginPath(); g.ellipse(816, 398, 116, 82, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2d7a46'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center';
  g.fillText('03', 816, 82);
  g.restore();
}

function floorRing(inner: number, outer: number, color: number) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 44),
    new THREE.MeshBasicMaterial({color, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false}));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = .015;
  ring.userData.ignorePick = true;
  return ring;
}

export function buildBellStation() {
  const root = new THREE.Group();
  root.position.set(-2.55, matHeight, 0.22);

  const halo = floorRing(0.95, 1.12, 0xf59e0b);
  root.add(halo);

  const boxGroup = new THREE.Group();
  root.add(boxGroup);

  // 木底托
  const plinth = solid(new RoundedBoxGeometry(1.48, 0.10, 1.32, 2, 0.035), toon("#b97e48"));
  plinth.position.y = 0.05; boxGroup.add(plinth);

  // 盒身四壁（中空可装小铃）
  const frontTex = paintedTexture(256, 192, (g, w, h) => {
    g.fillStyle = "#f5a13d"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c86a18"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#fff8e8"; g.beginPath(); g.arc(w / 2, h / 2, 56, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#b95814"; g.lineWidth = 4; g.stroke();
    g.fillStyle = "#d45a12"; g.font = "900 72px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("?", w / 2, h / 2 + 4);
  });
  const sideTex = paintedTexture(256, 192, (g, w, h) => {
    g.fillStyle = "#f29b38"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#753f16";
    for (let i = -1; i <= 1; i++) {
      g.beginPath(); g.roundRect(w / 2 - 44, h / 2 + i * 26 - 5, 88, 10, 5); g.fill();
    }
  });
  const wallT = 0.08, boxH = 0.94, boxW = 1.34, boxD = 1.18;
  const front = solid(new THREE.BoxGeometry(boxW, boxH, wallT),
    [toon("#e88d2c"), toon("#e88d2c"), toon("#e88d2c"), toon("#e88d2c"), toon("white", { map: frontTex }), toon("#d97d21")]);
  front.position.set(0, 0.1 + boxH / 2, boxD / 2 - wallT / 2);
  const back = solid(new THREE.BoxGeometry(boxW, boxH, wallT), toon("#e28426"));
  back.position.set(0, 0.1 + boxH / 2, -boxD / 2 + wallT / 2);
  const leftW = solid(new THREE.BoxGeometry(wallT, boxH, boxD - wallT * 2),
    [toon("#d97d21"), toon("white", { map: sideTex }), toon("#e88d2c"), toon("#e88d2c"), toon("#e88d2c"), toon("#e88d2c")]);
  leftW.position.set(-boxW / 2 + wallT / 2, 0.1 + boxH / 2, 0);
  const rightW = solid(new THREE.BoxGeometry(wallT, boxH, boxD - wallT * 2),
    [toon("white", { map: sideTex }), toon("#d97d21"), toon("#e88d2c"), toon("#e88d2c"), toon("#e88d2c"), toon("#e88d2c")]);
  rightW.position.set(boxW / 2 - wallT / 2, 0.1 + boxH / 2, 0);
  const innerFloor = solid(new THREE.BoxGeometry(boxW - 0.16, 0.04, boxD - 0.16), toon("#784522"), false);
  innerFloor.position.y = 0.12;
  boxGroup.add(front, back, leftW, rightW, innerFloor);

  // 铰链盒盖
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.1 + boxH, -boxD / 2 + 0.04);
  const lid = solid(new RoundedBoxGeometry(boxW + 0.08, 0.14, boxD + 0.08, 2, 0.045), toon("#d95f18"));
  lid.position.set(0, 0.07, boxD / 2 - 0.04);
  const ribbon = solid(new THREE.BoxGeometry(0.26, 0.155, boxD + 0.1), toon("#ffd15c"), false);
  ribbon.position.copy(lid.position);
  const knob = solid(new THREE.SphereGeometry(0.11, 16, 12), toon("#ffe07d"));
  knob.position.set(0, 0.2, boxD / 2 - 0.04);
  lidPivot.add(lid, ribbon, knob);
  boxGroup.add(lidPivot);

  // 木柄黄铜小铃（藏于盒内，开盒后升起）
  const bellRig = new THREE.Group();
  bellRig.position.set(0, 0.23, 0.02);
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 0.65, 0); // 以手柄顶附近为摆动支点
  bellRig.add(bellPivot);

  const bellPts = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.40, 0.07),
    new THREE.Vector2(0.28, 0.20),
    new THREE.Vector2(0.24, 0.44),
    new THREE.Vector2(0.15, 0.56),
    new THREE.Vector2(0.06, 0.60),
    new THREE.Vector2(0.0, 0.60)
  ];
  const bellCup = solid(new THREE.LatheGeometry(bellPts, 28), toon("#f2be35", { emissive: 0x3b2200, emissiveIntensity: 0.18 }));
  bellCup.position.y = -0.58;
  const bellRim = solid(new THREE.TorusGeometry(0.39, 0.032, 10, 28), toon("#ffdc6b"), false);
  bellRim.rotation.x = Math.PI / 2; bellRim.position.y = -0.57;
  const band = solid(new THREE.TorusGeometry(.245, .012, 8, 28), toon("#ffdc6b"), false);
  band.rotation.x = Math.PI / 2; band.position.y = -.16;
  const hanger = solid(new THREE.CylinderGeometry(.019, .019, .24, 8), toon("#a66e23"), false);
  hanger.position.y = -.57;
  const clapper = solid(new THREE.SphereGeometry(0.08, 14, 10), toon("#b87c16"));
  clapper.position.y = -.70;
  const collar = solid(new THREE.CylinderGeometry(0.075, 0.095, 0.1, 16), toon("#d69a22"));
  collar.position.y = 0.06;
  const handlePts = [
    new THREE.Vector2(0.055, 0),
    new THREE.Vector2(0.072, 0.18),
    new THREE.Vector2(0.095, 0.40),
    new THREE.Vector2(0.08, 0.50),
    new THREE.Vector2(0.0, 0.53)
  ];
  const handle = solid(new THREE.LatheGeometry(handlePts, 18), toon("#8f5429"));
  handle.position.y = 0.10;
  bellPivot.add(bellCup, bellRim, band, hanger, clapper, collar, handle);
  bellRig.visible = false;
  bellRig.scale.setScalar(0.55);
  root.add(bellRig);

  // 同心声波环
  const waves = Array.from({ length: 3 }, () => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.024, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 1.15, 0);
    ring.userData.ignorePick = true;
    root.add(ring);
    return ring;
  });

  const noteMap = paintedTexture(64, 64, g => {
    g.fillStyle = "#a45d0a"; g.font = "bold 52px serif";
    g.textAlign = "center"; g.fillText("♪", 32, 52);
  });
  const notes = [-1, 1].map(() => {
    const note = new THREE.Sprite(new THREE.SpriteMaterial({map: noteMap, transparent: true, depthWrite: false}));
    note.scale.setScalar(.29); root.add(note);
    return note;
  });
  return {root, halo, boxGroup, lidPivot, bellRig, bellPivot, waves, notes};
}

export function buildSpongeStation() {
  const root = new THREE.Group();
  root.position.set(-0.05, matHeight, 0.35);

  const halo = floorRing(0.86, 1.02, 0x3b82d6);
  root.add(halo);

  // The imprint follows the top as the block compresses.
  const pressRing = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.24, 36),
    new THREE.MeshBasicMaterial({ color: 0x62a8f5, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false }));
  pressRing.rotation.x = -Math.PI / 2; pressRing.position.y = 0.59;
  pressRing.userData.ignorePick = true;
  root.add(pressRing);

  // 器材 2：多孔蓝色海绵（先圆润顶点再描边 + 随机分布气孔）
  const poreTex = paintedTexture(512, 512, (g, w, h) => {
    g.fillStyle = "#3f8ee6"; g.fillRect(0, 0, w, h);
    let seed = 1337;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 220; i++) {
      g.fillStyle = "rgba(175,222,255,.22)";
      g.beginPath(); g.arc(rand() * w, rand() * h, 4 + rand() * 8, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 110; i++) {
      const x = 18 + rand() * (w - 36), y = 18 + rand() * (h - 36);
      const rx = 5 + rand() * 14, ry = rx * (0.65 + rand() * 0.35), rot = rand() * Math.PI;
      g.fillStyle = "rgba(136,202,255,.45)";
      g.beginPath(); g.ellipse(x + 2, y + 2, rx, ry, rot, 0, Math.PI * 2); g.fill();
      g.fillStyle = rand() > 0.35 ? "#1f5ea8" : "#164785";
      g.beginPath(); g.ellipse(x, y, rx * 0.78, ry * 0.72, rot, 0, Math.PI * 2); g.fill();
    }
  });

  const spongePivot = new THREE.Group();
  root.add(spongePivot);
  const spongeMat = toon("white", { map: poreTex });
  const spongeGeo = new RoundedBoxGeometry(1.42, 0.58, 1.06, 3, 0.13);
  spongeGeo.computeVertexNormals();
  const body = solid(spongeGeo, spongeMat);
  body.position.y = 0.29;
  spongePivot.add(body);

  // 停靠在后方的 3D 放大镜
  const lens = new THREE.Group();
  const frame = solid(new THREE.TorusGeometry(0.42, 0.055, 12, 32), toon("#d59633"));
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.39, 28),
    new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
  const shine = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.30, 16, 1, 0.4, 1.1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
  shine.position.z = 0.01;
  const stem = solid(new THREE.CylinderGeometry(0.055, 0.075, 0.72, 14), toon("#8d5228"));
  stem.position.set(0, -0.76, 0);
  lens.add(frame, glass, shine, stem);
  const lensPark = new THREE.Vector3(0.55, matHeight + 0.16, -1.42);
  lens.position.copy(lensPark);
  lens.rotation.set(-1.46, 0, -0.35);

  return { root, halo, pressRing, spongePivot, spongeMat, lens, lensPark };
}

export function buildOrangeStation() {
  const root = new THREE.Group();
  root.position.set(2.48, matHeight, -0.76);

  const halo = floorRing(0.74, 0.88, 0x2b9348);
  root.add(halo);

  // 小瓷碟
  const dish = solid(new THREE.CylinderGeometry(0.72, 0.56, 0.09, 28), toon("#fffdf6"));
  dish.position.y = 0.045;
  const dishRim = solid(new THREE.TorusGeometry(0.68, 0.028, 8, 28), toon("#f0c893"), false);
  dishRim.rotation.x = Math.PI / 2; dishRim.position.y = 0.085;
  root.add(dish, dishRim);

  // 半颗鲜橙（球壳 + 8 瓣晶莹果肉切面）
  const orangeGroup = new THREE.Group();
  orangeGroup.position.set(-0.14, 0.09, -0.05);
  const skin = solid(new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon("#f2851d"));
  skin.position.y = 0.36;
  const sliceTex = paintedTexture(256, 256, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = "#f2851d"; g.beginPath(); g.arc(cx, cy, 126, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff5df"; g.beginPath(); g.arc(cx, cy, 114, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + 0.07;
      const a1 = ((i + 1) / 8) * Math.PI * 2 - 0.07;
      g.fillStyle = i % 2 ? "#ff9f24" : "#f78e1b";
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 102, a0, a1); g.closePath(); g.fill();
      g.save();g.clip();
      for(let j=0;j<124;j++){
        const angle=a0+(a1-a0)*((j*47)%127)/127,radius=19+((j*73)%91);
        g.fillStyle=j%3?"rgba(255,223,141,.50)":"rgba(199,101,27,.45)";
        g.beginPath();g.ellipse(cx+radius*Math.cos(angle),cy+radius*Math.sin(angle),4.8,1.45,angle,0,Math.PI*2);g.fill();
      }
      g.restore();
    }
    g.fillStyle = "#fff8e8"; g.beginPath(); g.arc(cx, cy, 15, 0, Math.PI * 2); g.fill();
  });
  const topFace = new THREE.Mesh(new THREE.CircleGeometry(0.418, 28), toon("white", { map: sliceTex }));
  topFace.rotation.x = -Math.PI / 2; topFace.position.y = 0.362;
  orangeGroup.rotation.z = -0.18; orangeGroup.rotation.x = 0.16;
  orangeGroup.add(skin, topFace);
  root.add(orangeGroup);

  // 旁边一片卷曲橙皮
  const peelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.28, 0.10, 0.18),
    new THREE.Vector3(0.42, 0.22, 0.08),
    new THREE.Vector3(0.36, 0.32, -0.10),
    new THREE.Vector3(0.46, 0.20, -0.22)
  ]);
  const strip = new THREE.Shape();
  strip.moveTo(-.09, -.017); strip.lineTo(.09, -.017);
  strip.lineTo(.09, .017); strip.lineTo(-.09, .017); strip.closePath();
  const peel = solid(new THREE.ExtrudeGeometry(strip, {extrudePath: peelCurve, steps: 24, bevelEnabled: false}),
    [toon("#ffe5aa"), toon("#f07814")], false);
  peel.position.y = .055;
  root.add(peel);

  // 清香丝带与粒子
  const aroma = new THREE.Group();
  aroma.position.set(0.08, 0.45, 0);
  aroma.visible = false;
  const dots = Array.from({ length: 14 }, (_, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.026 + (i % 3) * 0.01, 8, 6),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb347 : 0x7fd17b, transparent: true }));
    aroma.add(d);
    return d;
  });
  for (const s of [-1, 1]) {
    const p = new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) =>
      new THREE.Vector3(Math.sin(i * 0.32 + s) * 0.12 + s * 0.1, i / 20 * 0.85, Math.cos(i * 0.28) * 0.08)));
    aroma.add(new THREE.Mesh(new THREE.TubeGeometry(p, 24, 0.014, 6, false),
      new THREE.MeshBasicMaterial({ color: s > 0 ? 0xffb84d : 0x86d47f, transparent: true, opacity: 0.82 })));
  }
  root.add(aroma);

  return {root, halo, peel, aroma, dots};
}

export function buildBananaStation() {
  const root = new THREE.Group();
  root.position.set(2.48, matHeight, 0.90);

  const halo = floorRing(0.84, 0.98, 0xd64c72);
  root.add(halo);

  // 白瓷椭圆餐盘
  const plate = solid(new THREE.CylinderGeometry(0.84, 0.68, 0.09, 32), toon("#fffef9"));
  plate.scale.set(1.12, 1, 0.84); plate.position.y = 0.045;
  const plateRim = solid(new THREE.TorusGeometry(0.79, 0.026, 8, 32), toon("#8bc9a0"), false);
  plateRim.rotation.x = Math.PI / 2; plateRim.scale.set(1.12, 0.84, 1); plateRim.position.y = 0.088;
  root.add(plate, plateRim);

  // 3 片香蕉切片
  function makeSlice(){
    const slice=new THREE.Group(),piece=fruitPiece("banana");
    piece.scale.setScalar(.9);piece.position.y=-.065;slice.add(piece);return slice;
  }
  const s1 = makeSlice(); s1.position.set(-.43, .16, -.10);
  const s2 = makeSlice(); s2.position.set(.04, .16, -.24);
  const scoopSlice = makeSlice(); scoopSlice.position.set(.23, .16, .21);
  const sliceRest = scoopSlice.position.clone();
  root.add(s1, s2, scoopSlice);

  // 儿童专用小勺
  const spoon = new THREE.Group();
  const bowl = solid(new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48), toon("#dce5f0", {side: THREE.DoubleSide}));
  bowl.scale.set(1.25, 0.55, 0.92); bowl.position.set(0, 0.08, 0);
  const shaft = solid(new THREE.BoxGeometry(0.68, 0.045, 0.095), toon("#6ec48c"));
  shaft.position.set(0.48, 0.08, 0);
  spoon.add(bowl, shaft);
  const spoonRest = new THREE.Vector3(.32, .12, .56);
  spoon.position.copy(spoonRest);
  spoon.rotation.set(0.1, -0.35, 0.16);
  root.add(spoon);

  // 安全小立牌
  const signTex = paintedTexture(192, 128, (g, w, h) => {
    g.fillStyle = "#e7f8ec"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#389957"; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = "#258746"; g.beginPath(); g.arc(46, h / 2, 26, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath();
    g.moveTo(34, h / 2 + 2); g.lineTo(43, h / 2 + 12); g.lineTo(60, h / 2 - 10); g.stroke();
    g.fillStyle = "#1f5e35"; g.font = "bold 28px sans-serif"; g.textAlign = "left";
    g.fillText("安全", 84, 56);
    g.font = "bold 24px sans-serif"; g.fillText("小勺", 84, 92);
  });
  const sign = new THREE.Group();
  const pole = solid(new THREE.CylinderGeometry(0.025, 0.025, 0.46, 10), toon("#659e77"), false);
  pole.position.y = 0.23;
  const board = solid(new THREE.BoxGeometry(0.62, 0.40, 0.045),
    [toon("#389957"), toon("#389957"), toon("#389957"), toon("#389957"), toon("white", { map: signTex }), toon("#d8f2df")]);
  board.position.y = 0.50;
  sign.add(pole, board);
  sign.position.set(-0.62, 0.08, -0.45);
  sign.rotation.y = 0.25;
  root.add(sign);

  // 甜味金色星粒
  const stars = new THREE.Group();
  stars.position.set(0.18, 0.65, -0.04);
  stars.visible = false;
  const starMeshes = Array.from({ length: 10 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd24c : 0xff8fab, transparent: true }));
    stars.add(m);
    return m;
  });
  root.add(stars);

  return { root, halo, scoopSlice, sliceRest, spoon, spoonRest, stars, starMeshes };
}

export function buildSenseFlags() {
  const layout: Record<Sense, [number, number, string]> = {
    ear: [-3.58, 1.03, "#e56d17"], eye: [-.96, -.39, "#2e72c9"], skin: [.76, .94, "#7a4bc4"],
    nose: [1.50, -1.25, "#2b9348"], tongue: [1.51, 1.32, "#d64c72"]
  };
  const baseMaterial = toon("#8f5c2d"), wood = toon("#6e4824");
  const baseGeo = new THREE.CylinderGeometry(.12, .15, .06, 14);
  const poleGeo = new THREE.CylinderGeometry(.022, .022, .92, 10);
  return matches.map(({id, icon}) => {
    const [x, z, color] = layout[id];
    const group = new THREE.Group();
    const base = solid(baseGeo, baseMaterial), pole = solid(poleGeo, wood, false);
    base.position.y = .03; pole.position.y = .48;
    const map = paintedTexture(128, 96, (g, w, h) => {
      g.fillStyle = color; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#fff8e8"; g.lineWidth = 7; g.strokeRect(5, 5, w - 10, h - 10);
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = '50px "Segoe UI Emoji",sans-serif';
      g.fillText(icon, w / 2, h / 2 + 2);
    });
    const edge = toon(color), face = toon("white", {map});
    const cloth = solid(new THREE.BoxGeometry(.48, .34, .035), [edge, edge, edge, edge, face, face]);
    cloth.position.set(.24, .76, 0); cloth.rotation.x = -.24;
    group.add(base, pole, cloth);
    group.position.set(x, matHeight, z); group.scale.setScalar(.001); group.visible = false;
    return {id, group};
  });
}
