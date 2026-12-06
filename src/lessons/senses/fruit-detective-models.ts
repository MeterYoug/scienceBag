import * as THREE from "three";
import {createToonMaterial as toon, matHeight, paintedTexture, solid} from "../../lab3d/stage";

export type Sample = "real" | "model";
export const samples: readonly Sample[] = ["real", "model"];
export const masses = {real: 180, model: 28};
const tau = Math.PI * 2;

export function paintFruitMat(g: CanvasRenderingContext2D) {
  g.save();
  g.fillStyle = "rgba(255,224,174,.26)";
  g.strokeStyle = "#c49150";
  g.lineWidth = 3;
  g.setLineDash([12, 8]);
  g.beginPath();
  g.roundRect(34, 42, 432, 498, 20);
  g.fill(); g.stroke();
  g.restore();
  g.textAlign = "center";
  g.font = 'bold 23px "Microsoft YaHei",sans-serif';
  g.fillStyle = "#79532d";
  g.fillText("天平称重区", 249, 499);
  for (let i = 0; i <= 20; i++) {
    const x = 121 + i * 13;
    g.fillRect(x, 516, 2, i % 5 === 0 ? 13 : 6);
  }
  for (const [i, x] of [620, 850].entries()) {
    g.fillStyle = "rgba(255,255,255,.76)";
    g.strokeStyle = "#c8a26b"; g.lineWidth = 3;
    g.beginPath(); g.arc(x, 352, 93, 0, tau); g.fill(); g.stroke();
    g.save();
    g.setLineDash([7, 7]); g.lineWidth = 2; g.strokeStyle = "#d99558";
    g.beginPath(); g.arc(x, 352, 82, 0, tau); g.stroke();
    g.restore();
    g.fillStyle = "#7a5937";
    g.fillText(i ? "右边这只" : "左边这只", x, 491);
    g.font = 'bold 22px "Microsoft YaHei",sans-serif';
    g.fillText(i ? "样品 B" : "样品 A", x, 228);
  }
}

function rod(a: THREE.Vector3, b: THREE.Vector3, radius: number, color: string) {
  const delta = b.clone().sub(a);
  const mesh = solid(new THREE.CylinderGeometry(radius, radius, delta.length(), 9), toon(color), false);
  mesh.position.copy(a).lerp(b, .5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  return mesh;
}

export function buildBalance() {
  const root = new THREE.Group();
  root.position.set(-2.14, matHeight, -.17);
  const wood = toon("#d39b57"), dark = toon("#986332"), brass = toon("#d8aa53");
  const foot = solid(new THREE.CylinderGeometry(.58, .73, .16, 36), dark);
  foot.position.y = .08;
  const post = solid(new THREE.CylinderGeometry(.11, .15, 1.5, 18), wood);
  post.position.y = .86;
  const dialShape = new THREE.Shape();
  dialShape.absarc(0, 0, .40, 0, Math.PI, false);
  dialShape.closePath();
  const dial = solid(new THREE.ExtrudeGeometry(dialShape, {depth: .055, bevelEnabled: false}), brass);
  dial.position.set(0, 1.58, -.12);
  root.add(foot, post, dial);
  for (let i = -3; i <= 3; i++) {
    const a = i * .27;
    root.add(rod(new THREE.Vector3(Math.sin(a) * .30, 1.58 + Math.cos(a) * .30, -.058),
      new THREE.Vector3(Math.sin(a) * .37, 1.58 + Math.cos(a) * .37, -.058), .012, "#76552e"));
  }
  const beam = new THREE.Group();
  beam.position.y = 1.56;
  root.add(beam);
  const pin = solid(new THREE.CylinderGeometry(.13, .13, .27, 20), brass);
  pin.rotation.x = Math.PI / 2;
  const pointer = solid(new THREE.ConeGeometry(.046, .34, 9), toon("#bd5221"));
  pointer.position.set(0, .17, .01);
  beam.add(solid(new THREE.BoxGeometry(2.67, .12, .17), wood), pointer, pin);
  const trays = [-1, 1].map(side => {
    const tray = new THREE.Group();
    root.add(tray);
    const pan = solid(new THREE.CylinderGeometry(.57, .46, .09, 32), wood);
    tray.add(pan);
    for (const [x, z] of [[-.36, -.21], [.36, -.21], [0, .40]]) {
      tray.add(rod(new THREE.Vector3(x, .04, z), new THREE.Vector3(0, .83, 0), .013, "#87633d"));
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(.48, .61, 32),
      new THREE.MeshBasicMaterial({color: 0xe78628, side: THREE.DoubleSide, transparent: true, opacity: 0}));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = .052;
    tray.add(ring);
    return {side, tray, ring, position: new THREE.Vector3()};
  });
  function tilt(angle: number) {
    beam.rotation.z = angle;
    for (const {side, tray, position} of trays) {
      tray.position.set(side * Math.cos(angle) * 1.18, 1.56 + side * Math.sin(angle) * 1.18 - .83, 0);
      position.copy(tray.position).add(root.position);
    }
  }
  tilt(0);
  return {root, trays, tilt};
}

function appleProfile(real: boolean) {
  return Array.from({length: 33}, (_, i) => {
    const t = i / 32, a = t * Math.PI;
    const r = Math.sin(a) * (.505 + (real ? .056 : .027) * (t - .35) + .044 * Math.sin(tau * t) ** 2);
    const y = .448 - .459 * Math.cos(a) + .083 * Math.exp(-t * t * 290) - .124 * Math.exp(-((1 - t) ** 2) * 210);
    return new THREE.Vector2(Math.max(.001, r), y);
  });
}

function appleSkin(real: boolean) {
  const map = paintedTexture(512, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, real ? "#c88b42" : "#dc4344");
    grad.addColorStop(.25, real ? "#e64b41" : "#ef414a");
    grad.addColorStop(.72, real ? "#c43237" : "#da3340");
    grad.addColorStop(1, "#a92d35");
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    if (real) {
      for (let i = 0; i < 54; i++) {
        const x = i * w / 54, length = 52 + (i * 23 % 100);
        g.strokeStyle = i % 3 ? "rgba(226,123,55,.24)" : "rgba(255,190,98,.32)";
        g.lineWidth = 1 + i % 4;
        g.beginPath(); g.moveTo(x, 3); g.quadraticCurveTo(x + 9, 54, x - 2, length); g.stroke();
      }
      for (let i = 0; i < 550; i++) {
        const x = (i * .61803398875 % 1) * w;
        const y = ((i * .434358 + .1124 * Math.sin(i * .73)) % 1) * h;
        g.fillStyle = i % 5 ? "#efb58d" : "#ffe0ac";
        g.beginPath(); g.ellipse(x, y, 1.05 + i % 3 * .32, 1.0, .3, 0, tau); g.fill();
      }
    } else {
      const shine = g.createLinearGradient(75, 0, 136, 0);
      shine.addColorStop(0, "rgba(255,255,255,0)"); shine.addColorStop(.52, "rgba(255,230,206,.28)");
      shine.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = shine; g.fillRect(75, 9, 61, h - 36);
    }
  });
  return toon("white", {map});
}

function stem(real: boolean) {
  const group = new THREE.Group();
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, .77, 0),
    new THREE.Vector3(real ? .016 : 0, .94, 0), new THREE.Vector3(real ? -.082 : 0, 1.105, .018));
  group.add(solid(new THREE.TubeGeometry(curve, 8, real ? .031 : .037, 9, false), toon(real ? "#78502d" : "#845638"), false));
  if (real) {
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0);
    leaf.quadraticCurveTo(.16, .235, .43, .145);
    leaf.quadraticCurveTo(.25, -.079, 0, 0);
    const blade = solid(new THREE.ShapeGeometry(leaf), toon("#55983c", {side: THREE.DoubleSide}), false);
    blade.position.set(-.042, .999, 0);
    blade.rotation.x = -.77;
    blade.add(rod(new THREE.Vector3(0, .005, .006), new THREE.Vector3(.365, .12, .006), .009, "#9bb459"));
    group.add(blade);
  }
  return group;
}

function fleshMaterial() {
  const map = paintedTexture(256, 256, (g, w, h) => {
    const c = w / 2;
    const gradient = g.createRadialGradient(c, c, 12, c, c, c);
    gradient.addColorStop(0, "#eedda1");
    gradient.addColorStop(.42, "#fff7d9");
    gradient.addColorStop(.935, "#fff3c8");
    gradient.addColorStop(.97, "#eabe82");
    gradient.addColorStop(1, "#bb3540");
    g.fillStyle = gradient; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 270; i++) {
      g.fillStyle = i % 2 ? "rgba(210,174,107,.20)" : "rgba(255,255,248,.42)";
      g.fillRect((i * .61803 % 1) * w, ((i * .4831 + .12 * Math.sin(i)) % 1) * h, 1.3, 2);
    }
    g.fillStyle = "#d9bd86"; g.strokeStyle = "#c5a36d"; g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i <= 100; i++) {
      const a = i * tau / 100 - Math.PI / 2;
      const r = 18 + 24 * (.5 + .5 * Math.cos(i * tau / 20)) ** 1.5;
      const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath(); g.fill(); g.stroke();
    for (let i = 0; i < 5; i++) {
      const a = i * tau / 5 - Math.PI / 2;
      g.fillStyle = "#996e46";
      g.beginPath(); g.ellipse(c + Math.cos(a) * 24, c + Math.sin(a) * 24, 13, 6, a, 0, tau); g.fill();
    }
  });
  return toon("white", {map, side: THREE.DoubleSide});
}

function realHalves(profile: THREE.Vector2[], skin: THREE.Material) {
  // A transverse cut goes through all five seed chambers. Both faces turn toward the child.
  const mid = 16, center = profile[mid], flesh = fleshMaterial(), seed = toon("#59321d");
  return [false, true].map(upper => {
    const group = new THREE.Group(), inside = new THREE.Group();
    const points = upper ? profile.slice(mid) : profile.slice(0, mid + 1);
    const surface = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p.x, p.y - center.y)), 48);
    const uv = surface.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setY(i, (upper ? .5 : 0) + uv.getY(i) * .5);
    group.add(solid(surface, skin, false));
    const face = new THREE.Mesh(new THREE.CircleGeometry(center.x, 48), flesh);
    face.rotation.x = upper ? Math.PI / 2 : -Math.PI / 2;
    inside.add(face);
    for (let i = 0; i < 5; i++) {
      const angle = i * tau / 5 + Math.PI / 2;
      const pip = solid(new THREE.SphereGeometry(.031, 12, 8), seed, false);
      pip.scale.set(.72, .49, 1.55);
      pip.position.set(Math.cos(angle) * .094, upper ? -.009 : .009, Math.sin(angle) * .094);
      pip.rotation.y = Math.PI / 2 - angle;
      inside.add(pip);
    }
    if (upper) { const twig = stem(true); twig.position.y = -center.y; group.add(twig); }
    group.add(inside);
    inside.visible = false;
    return {group, inside};
  });
}

function shellHalves(profile: THREE.Vector2[], skin: THREE.Material) {
  return [-1, 1].map(side => {
    const group = new THREE.Group(), inside = new THREE.Group();
    const phi = side < 0 ? Math.PI : 0;
    const shape = new THREE.LatheGeometry(profile, 28, phi, Math.PI);
    group.add(solid(shape, skin, false));
    const innerShape = shape.clone();
    const vertices = innerShape.getAttribute("position");
    const colors: number[] = [];
    const rimColor = new THREE.Color("#c8535e"), cavityColor = new THREE.Color("#661a2c");
    const shade = new THREE.Color();
    for (let i = 0; i < vertices.count; i++) {
      const depth = THREE.MathUtils.clamp(Math.abs(vertices.getX(i)) / .49, 0, 1);
      shade.copy(rimColor).lerp(cavityColor, Math.sqrt(depth));
      colors.push(shade.r, shade.g, shade.b);
    }
    innerShape.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const lining = new THREE.Mesh(innerShape, toon("white", {side: THREE.BackSide, vertexColors: true}));
    lining.scale.set(.91, .92, .91);
    lining.position.y = .036;
    inside.add(lining);
    const lip = new THREE.Shape();
    const outline = [...profile.map(p => new THREE.Vector2(p.x, p.y)), ...profile.slice().reverse().map(p => new THREE.Vector2(-p.x, p.y))];
    lip.setFromPoints(outline); lip.closePath();
    const hole = new THREE.Path();
    hole.setFromPoints(outline.slice().reverse().map(p => new THREE.Vector2(p.x * .91, p.y * .92 + .036)));
    hole.closePath(); lip.holes.push(hole);
    const rim = new THREE.Mesh(new THREE.ShapeGeometry(lip), toon("#f07171", {side: THREE.DoubleSide}));
    rim.rotation.y = Math.PI / 2;
    inside.add(rim);
    for (const [y, z] of [[.20, .29], [.20, -.29], [.71, .295], [.71, -.295]]) {
      const latch = solid(new THREE.BoxGeometry(.11, .074, .09), toon("#ed9b94"), false);
      latch.position.set(-side * .018, y, z);
      inside.add(latch);
    }
    if (side < 0) group.add(stem(false));
    group.add(inside);
    inside.visible = false;
    return {group, inside};
  });
}

export function buildApple(id: Sample) {
  const real = id === "real", root = new THREE.Group(), profile = appleProfile(real), skin = appleSkin(real);
  const halves = real ? realHalves(profile, skin) : shellHalves(profile, skin);
  root.add(...halves.map(half => half.group));
  if (real) root.scale.z = .97;
  const seamPath = [...profile.map(p => new THREE.Vector3(0, p.y, p.x * 1.008)),
    ...profile.slice().reverse().map(p => new THREE.Vector3(0, p.y, -p.x * 1.008))];
  const seam = real ? null : new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPath, true), 88, .008, 6, true),
    new THREE.MeshBasicMaterial({color: 0xb32332, transparent: true, opacity: .30})
  );
  if (seam) root.add(seam);
  const halo = new THREE.Mesh(new THREE.RingGeometry(.54, .61, 44),
    new THREE.MeshBasicMaterial({color: 0xf2a62f, side: THREE.DoubleSide, transparent: true, opacity: 0}));
  halo.rotation.x = -Math.PI / 2; halo.position.y = .014; halo.userData.ignorePick = true;
  root.add(halo);
  function split(t: number) {
    halves.forEach(({group, inside}, i) => {
      inside.visible = t > .002;
      const side = i ? 1 : -1;
      group.position.set(side * t * (real ? .54 : .43), real ? profile[16].y + t * .035 : t * .12, 0);
      group.rotation.set(real ? (i ? -1.80 : .35) * t : -.42 * t, real ? side * .25 * t : side * .88 * t, 0, "XYZ");
    });
    if (seam) seam.visible = t < .03;
  }
  split(0);
  return {root, halo, seam, skin, split};
}

export function buildFlag() {
  const flag = new THREE.Group();
  const pole = solid(new THREE.CylinderGeometry(.018, .022, .95, 9), toon("#9f6e38"), false);
  pole.position.y = .475;
  const map = paintedTexture(256, 104, (g, w, h) => {
    g.fillStyle = "#d86521";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 9); g.lineTo(w - 24, h / 2); g.lineTo(w, h - 7); g.lineTo(0, h); g.fill();
    g.fillStyle = "#fff9e8"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = 'bold 43px "Microsoft YaHei",sans-serif'; g.fillText("我猜是真的", 120, 54);
  });
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.96, .4),
    new THREE.MeshBasicMaterial({map, transparent: true, side: THREE.DoubleSide}));
  cloth.position.set(.48, .76, 0);
  cloth.rotation.x = -.28;
  flag.add(pole, cloth);
  return flag;
}

export function buildLens() {
  const lens = new THREE.Group();
  const rim = solid(new THREE.TorusGeometry(.45, .052, 14, 40), toon("#b98536"), false);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(.427, 36),
    new THREE.MeshBasicMaterial({color: 0xc0e9ec, transparent: true, opacity: .36, side: THREE.DoubleSide, depthWrite: false}));
  const handle = rod(new THREE.Vector3(.36, -.28, 0), new THREE.Vector3(.88, -.69, 0), .067, "#855631");
  lens.add(rim, glass, handle);
  return lens;
}
