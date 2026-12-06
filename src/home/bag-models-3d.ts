import * as THREE from "three";
import { createToonMaterial as toon, paintedTexture, solid } from "../lab3d/stage";
import type { Term } from "./book-selection";

export interface BookFinish {
  term: Term;
  grade: string;
  termLabel: string;
  coverArt: string;
  color: string;
  binding: string;
}

const tau = Math.PI * 2;
const paper = "#fff6e2", yellow = "#f4be37", lightYellow = "#ffd76a", ochre = "#d59829", blue = "#5ca0de";
const width = 2.32, height = 2.66, depth = 2.58, wall = .16;
export const bookWidth = 1.72, bookHeight = 2.16, bookDepth = .155;

function place<T extends THREE.Object3D>(parent: THREE.Object3D, part: T, x: number, y: number, z: number) {
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

// Extrude a rounded rectangle, including the bevel in the specified outer dimensions.
function panel(w: number, h: number, d: number, radius: number, bevel: number, color: string) {
  const x = w / 2 - bevel, y = h / 2 - bevel;
  const r = Math.min(x, y, radius - bevel);
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y); shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r); shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y); shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r); shape.quadraticCurveTo(-x, -y, -x + r, -y);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 4, curveSegments: 8
  });
  return solid(geometry.center(), toon(color), false);
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, petals: string, center: string, count = 10) {
  ctx.fillStyle = petals;
  for (let i = 0; i < count; i++) {
    const angle = tau * i / count;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(angle) * radius * .62, y + Math.sin(angle) * radius * .62,
      radius * .41, radius * .21, angle, 0, tau);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath(); ctx.arc(x, y, radius * .38, 0, tau); ctx.fill();
}

function printedPlane(w: number, h: number, texture: THREE.Texture, transparent = false) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon("white", {map: texture, transparent}));
}

export function buildWritingDesk(scene: THREE.Scene, woodColor: string) {
  const wood = paintedTexture(768, 512, (g, w, h) => {
    g.fillStyle = woodColor; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 84; i++) {
      const y = i * h / 84, bend = Math.sin(i * 2.9) * 10;
      g.strokeStyle = i % 4 ? "rgba(111,88,58,.055)" : "rgba(255,252,231,.19)";
      g.lineWidth = i % 3 + 1;
      g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(w * .25, y + bend, w * .68, y - bend, w, y); g.stroke();
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  wood.repeat.set(10, 10);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({map: wood}));
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  scene.add(desk);
  const grid = paintedTexture(768, 512, (g, w, h) => {
    g.fillStyle = "#fff9ec"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e6d8bc"; g.lineWidth = 1.5; g.beginPath();
    for (let x = 24; x < w; x += 36) { g.moveTo(x, 0); g.lineTo(x, h); }
    for (let y = 22; y < h; y += 36) { g.moveTo(0, y); g.lineTo(w, y); }
    g.stroke(); g.strokeStyle = "#cfb58d"; g.lineWidth = 3; g.strokeRect(9, 9, w - 18, h - 18);
  });
  const edge = toon("#d6be97");
  place(scene, solid(new THREE.BoxGeometry(7.3, .045, 4.9),
    [edge, edge, toon("white", {map: grid}), edge, edge, edge], false), -.17, .023, .12);

  const pencil = place(scene, new THREE.Group(), 2.48, .11, 1.57);
  pencil.rotation.y = .35;
  const ferrule = (x: number, r: number, length: number, color: string, segments = 12) =>
    place(pencil, solid(new THREE.CylinderGeometry(r, r, length, segments), toon(color), false), x, 0, 0);
  ferrule(0, .055, 1.30, "#eea442", 6).rotation.z = Math.PI / 2;
  ferrule(-.68, .057, .08, "#b7a27c").rotation.z = Math.PI / 2;
  ferrule(-.77, .056, .12, "#e99192").rotation.z = Math.PI / 2;
  place(pencil, solid(new THREE.ConeGeometry(.055, .20, 6), toon("#f6d7a1"), false), .75, 0, 0).rotation.z = -Math.PI / 2;
  place(pencil, solid(new THREE.ConeGeometry(.017, .062, 6), toon("#303444"), false), .83, 0, 0).rotation.z = -Math.PI / 2;
  const lens = place(scene, new THREE.Group(), 2.49, .112, .22);
  lens.rotation.set(-Math.PI / 2, 0, -.66);
  lens.add(solid(new THREE.TorusGeometry(.33, .04, 10, 36), toon("#c48c41"), false));
  lens.add(new THREE.Mesh(new THREE.CircleGeometry(.31, 36),
    new THREE.MeshBasicMaterial({color: "#c4e7ec", transparent: true, opacity: .50})));
  place(lens, solid(new THREE.CylinderGeometry(.038, .06, .53, 12), toon("#8d592f"), false), 0, -.58, 0);
  return [pencil, lens];
}

function buildPack(shell: THREE.Group, volumeCount: number) {
  const front = depth / 2;
  place(shell, panel(width + .035, depth + .035, wall, .32, .058, ochre), 0, wall / 2, 0).rotation.x = Math.PI / 2;
  place(shell, panel(width + .035, depth + .035, wall, .32, .058, yellow), 0, height - wall / 2, 0).rotation.x = Math.PI / 2;
  place(shell, panel(width - .09, depth - .09, .29, .40, .135, lightYellow), 0, height + .018, 0).rotation.x = Math.PI / 2;
  place(shell, panel(depth - .04, height - .06, wall, .28, .064, yellow), width / 2 - wall / 2, height / 2, 0).rotation.y = Math.PI / 2;
  place(shell, panel(width, height - .06, wall, .30, .066, yellow), 0, height / 2, front - wall / 2);
  place(shell, panel(width, height - .06, wall, .30, .066, ochre), 0, height / 2, -front + wall / 2);
  const lining = toon("#79512f");
  const inside = (w: number, h: number, x: number, y: number, z: number) =>
    place(shell, new THREE.Mesh(new THREE.PlaneGeometry(w, h), lining), x, y, z);
  inside(width - .28, height - .33, .02, height / 2, -front + wall + .006);
  inside(width - .28, height - .33, .02, height / 2, front - wall - .006).rotation.y = Math.PI;
  inside(depth - .30, height - .33, width / 2 - wall - .008, height / 2, 0).rotation.y = -Math.PI / 2;
  inside(width - .23, depth - .29, .02, wall + .006, 0).rotation.x = -Math.PI / 2;

  place(shell, panel(1.76, 1.16, .35, .26, .085, blue), .02, .80, front + .12);
  place(shell, panel(1.79, .35, .34, .16, .09, "#7eb8e7"), .02, 1.28, front + .156);
  for (const x of [-.46, .50]) {
    place(shell, panel(.18, .78, .07, .065, .024, paper), x, 1.12, front + .329);
    place(shell, panel(.25, .18, .085, .052, .024, "#b27c36"), x, .96, front + .357);
    place(shell, panel(.13, .06, .025, .023, .008, "#f4dfaa"), x, .96, front + .405);
  }
  const zipArc = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.83, 1.63, front + .02), new THREE.Vector3(-.46, 1.56, front + .026),
    new THREE.Vector3(.41, 1.56, front + .026), new THREE.Vector3(.83, 1.66, front + .02)
  ]);
  shell.add(solid(new THREE.TubeGeometry(zipArc, 24, .023, 8, false), toon("#bf8127"), false));
  const name = paintedTexture(320, 122, (g, w, h) => {
    g.fillStyle = paper; g.fillRect(0, 0, w, h); g.strokeStyle = "#bd8737"; g.lineWidth = 3;
    g.setLineDash([7, 5]); g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = "#88481d"; g.font = 'bold 61px "Microsoft YaHei", sans-serif';
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("科学书包", w / 2, h / 2 + 2);
  });
  place(shell, panel(1.04, .42, .06, .06, .02, "#d7a04a"), 0, 2.05, front + .019);
  place(shell, printedPlane(.98, .37, name), 0, 2.05, front + .052);
  const badge = paintedTexture(160, 160, (g, w, h) => {
    g.fillStyle = paper; g.fillRect(0, 0, w, h);
    g.beginPath(); g.arc(80, 80, 75, 0, tau); g.strokeStyle = "#d89b3c"; g.lineWidth = 8; g.stroke();
    flower(g, 80, 80, 62, "#f4b32c", "#764822", 12);
  });
  place(shell, new THREE.Mesh(new THREE.CircleGeometry(.211, 36), toon("white", {map: badge})), -.49, .53, front + .301);
  place(shell, solid(new THREE.TorusGeometry(.42, .089, 12, 34, Math.PI), toon(ochre), false), 0, height + .13, .03);
  for (const x of [-.56, .59]) {
    place(shell, panel(.35, 2.01, .23, .15, .067, blue), x, 1.34, -front - .07);
    place(shell, panel(.28, 1.96, .24, .12, .065, yellow), x, 1.34, -front - .10);
  }
  const bottleX = width / 2 + .19;
  const cylinder = (radius: number, base: number, h: number, color: string, y: number) =>
    place(shell, solid(new THREE.CylinderGeometry(radius, base, h, 32), toon(color), false), bottleX, y, .18);
  cylinder(.335, .29, .88, blue, .63);
  cylinder(.339, .335, .07, "#75b5de", 1.06);
  cylinder(.243, .245, 1.15, "#6acaa3", 1.06);
  cylinder(.253, .253, .16, paper, 1.70);
  const straw = cylinder(.036, .036, .31, "#e58b41", 1.90);
  straw.position.x += .045; straw.rotation.z = -.31;

  // A point in front of this hinge must swing towards -X to clear the books.
  const hinge = place(shell, new THREE.Group(), -width / 2 + .016, height / 2, -front + .063);
  const doorDepth = depth - .125;
  place(hinge, panel(doorDepth, height - .12, .105, .15, .046, yellow), -.025, 0, doorDepth / 2).rotation.y = -Math.PI / 2;
  const cover = paintedTexture(360, 384, (g, w, h) => {
    g.fillStyle = "#f0b735"; g.fillRect(0, 0, w, h); g.strokeStyle = "#a36e24"; g.lineWidth = 3;
    g.setLineDash([7, 5]); g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 18); g.stroke();
    g.setLineDash([]); g.fillStyle = paper; g.beginPath(); g.roundRect(68, 144, 224, 99, 13); g.fill();
    g.textAlign = "center"; g.fillStyle = "#84491c"; g.font = "bold 35px sans-serif"; g.fillText(`${volumeCount} 册科学`, w / 2, 185);
    g.font = "24px sans-serif"; g.fillText("点我拉开", w / 2, 221);
  });
  place(hinge, printedPlane(doorDepth - .22, height - .34, cover), -.079, 0, doorDepth / 2).rotation.y = -Math.PI / 2;
  const quilt = paintedTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#b4814a"; g.fillRect(0, 0, w, h);
    g.lineWidth = 2; g.strokeStyle = "#d1ab77"; g.setLineDash([3, 3]); g.beginPath();
    for (let x = -h; x <= w + h; x += 40) {
      g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x, 0); g.lineTo(x - h, h);
    }
    g.stroke();
  });
  place(hinge, printedPlane(doorDepth - .19, height - .32, quilt), .030, 0, doorDepth / 2).rotation.y = Math.PI / 2;
  const zipper = place(hinge, panel(.105, .27, .07, .048, .02, "#db7025"), -.116, .87, doorDepth - .21);
  return {hinge, zipper};
}

function paintSpine(g: CanvasRenderingContext2D, book: BookFinish, completed: boolean) {
  const {color, binding, grade, termLabel} = book;
  g.fillStyle = color; g.fillRect(0, 0, 96, 1024);
  g.fillStyle = binding; g.fillRect(0, 0, 8, 1024); g.fillRect(90, 0, 6, 1024);
  g.fillStyle = "#fff3da"; g.fillRect(7, 85, 83, 255);
  g.fillStyle = "#d7b98a"; g.fillRect(7, 85, 83, 8); g.fillRect(7, 332, 83, 8);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#302f35"; g.font = 'bold 73px "Microsoft YaHei", sans-serif'; g.fillText(grade[0], 48, 170);
  g.fillStyle = binding; g.fillText(termLabel[0], 48, 268);
  g.fillStyle = "#fff8e7"; g.font = 'bold 62px "Microsoft YaHei", sans-serif';
  g.fillText("科", 48, 485); g.fillText("学", 48, 574);
  g.fillStyle = "#e8d2a7"; g.fillRect(21, 687, 54, 5); g.fillRect(21, 704, 54, 3);
  if (completed) {
    g.fillStyle = paper; g.beginPath(); g.arc(48, 846, 35, 0, tau); g.fill();
    flower(g, 48, 846, 28, "#cf4266", "#f9bc55", 6);
  }
}

function bookCover(book: BookFinish) {
  return paintedTexture(320, 424, (g, w, h) => {
    g.fillStyle = book.color; g.fillRect(0, 0, w, h);
    g.fillStyle = book.binding; g.fillRect(0, 0, 18, h); g.fillRect(31, 0, 3, h);
    g.fillStyle = "#fff8e8"; g.fillRect(43, 21, w - 62, h - 42);
    g.strokeStyle = "#d9c7a4"; g.lineWidth = 2; g.strokeRect(48, 26, w - 72, h - 52);
    g.fillStyle = "#2c3340"; g.font = 'bold 70px "Microsoft YaHei", sans-serif'; g.fillText("科学", 64, 114);
    g.fillStyle = book.binding; g.font = "bold 27px sans-serif";
    g.fillText(book.grade + " " + book.termLabel, 65, 164);
  });
}

// Decode on first preview or extraction. The HTML stand uses this exact illustration as well.
function illustrateCover(texture: THREE.CanvasTexture, source: string, redraw: () => void) {
  const artwork = new Image();
  artwork.onload = () => {
    const scale = Math.min(223 / artwork.naturalWidth, 185 / artwork.naturalHeight);
    const w = artwork.naturalWidth * scale, h = artwork.naturalHeight * scale;
    const g = (texture.image as HTMLCanvasElement).getContext("2d")!;
    g.save(); g.globalCompositeOperation = "multiply";
    g.drawImage(artwork, 172.5 - w / 2, 282.5 - h / 2, w, h); g.restore();
    texture.needsUpdate = true;
    redraw();
  };
  artwork.src = source;
}

export function buildBag(scene: THREE.Scene, finishes: BookFinish[]) {
  const root = place(scene, new THREE.Group(), .12, .048, 0);
  const shell = new THREE.Group();
  root.add(shell);
  const {hinge, zipper} = buildPack(shell, finishes.length);
  const paperEdges = paintedTexture(128, 128, (g, w, h) => {
    g.fillStyle = "#fbf2dd"; g.fillRect(0, 0, w, h);
    for (let y = 3; y < h; y += 7) { g.fillStyle = y % 2 ? "#ddceb0" : "#ebdfc6"; g.fillRect(0, y, w, 2); }
  });
  const pages = toon("white", {map: paperEdges});
  const geometry = new THREE.BoxGeometry(bookWidth, bookHeight, bookDepth);
  const books = finishes.map((finish, index) => {
    const spine = paintedTexture(96, 1024, g => paintSpine(g, finish, false));
    const cover = bookCover(finish);
    const mesh = solid(geometry, [pages, toon("white", {map: spine}), pages, pages,
      toon("white", {map: cover}), toon(finish.binding)]);
    const rest = new THREE.Vector3(-.15, wall + bookHeight / 2 + .019, -.99 + index * .18);
    mesh.position.copy(rest); root.add(mesh);
    let stamped = false, illustrated = false;
    return {mesh, rest, peek: 0, term: finish.term, illustrate(redraw: () => void) {
      if (illustrated) return;
      illustrated = true;
      illustrateCover(cover, finish.coverArt, redraw);
    }, stamp(completed: boolean) {
      if (completed === stamped) return;
      stamped = completed;
      paintSpine((spine.image as HTMLCanvasElement).getContext("2d")!, finish, completed);
      spine.needsUpdate = true;
    }};
  });
  return {root, shell, hinge, zipper, books};
}
