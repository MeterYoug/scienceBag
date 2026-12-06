import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderer
} from "three";

export function createRodScene(pond: HTMLElement) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  } catch {
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  canvas.className = "pond-3d";
  canvas.setAttribute("aria-hidden", "true");
  pond.append(canvas);

  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 0, -1, 0.1, 160);
  camera.position.z = 90;
  scene.add(new HemisphereLight(0xfff5e0, 0x749ac1, 2.2));
  const sunshine = new DirectionalLight(0xffffff, 1.6);
  sunshine.position.set(-100, 100, 100);
  scene.add(sunshine);

  const model = new Group();
  scene.add(model);
  const wood = new Mesh(
    new CylinderGeometry(6, 7, 104, 16),
    new MeshStandardMaterial({ color: 0xd3934c, roughness: 0.76 })
  );
  wood.rotation.z = -Math.PI / 2 + Math.PI / 10;
  wood.position.y = 9;
  model.add(wood);

  const metal = new MeshStandardMaterial({ color: 0x41546d, roughness: 0.53, metalness: 0.18 });
  const string = new Mesh(new CylinderGeometry(0.7, 0.7, 34, 6), metal);
  string.position.set(48, 8, 2);
  model.add(string);
  const magnet = new Mesh(new BoxGeometry(13, 8, 8), metal);
  magnet.position.set(48, -12, 2);
  model.add(magnet);

  const up=new Vector3(0,1,0),tip=new Vector3(),end=new Vector3(),direction=new Vector3();
  function segment(part:Mesh,a:Vector3,b:Vector3,length:number){
    direction.subVectors(b,a);part.scale.y=direction.length()/length;
    part.position.copy(a).lerp(b,.5);part.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  let target: HTMLElement | null = null;
  let frame = 0;
  let width = 0;
  let height = 0;

  function redraw(): void {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const nextWidth = pond.clientWidth;
      const nextHeight = pond.clientHeight;
      if (!nextWidth || !nextHeight || renderer.getContext().isContextLost()) return;
      if (width !== nextWidth || height !== nextHeight) {
        width = nextWidth;
        height = nextHeight;
        renderer.setSize(width, height, false);
        camera.right = width;
        camera.bottom = -height;
        camera.updateProjectionMatrix();
      }
      model.visible = target !== null;
      if (target) {
        const area = pond.getBoundingClientRect();
        const rod = target.getBoundingClientRect();
        const face=target.querySelector<HTMLElement>("[data-face]")!.getBoundingClientRect();
        const line=target.querySelector<HTMLElement>(".rod-line")!;
        const scale=rod.width/target.offsetWidth,angle=Number(line.style.transform.match(/-?[\d.]+/)?.[0]??0);
        end.set(face.left-area.left,area.top-face.top+4*scale,2);
        tip.copy(end);tip.x+=(line.offsetHeight+5)*Math.sin(angle)*scale;tip.y+=(line.offsetHeight+5)*Math.cos(angle)*scale;
        segment(string,tip,end,34);magnet.position.copy(end);magnet.scale.setScalar(scale);
        end.copy(tip);end.x-=rod.width*.84;end.y-=rod.width*.24;
        segment(wood,end,tip,104);wood.scale.x=wood.scale.z=scale;
      }
      renderer.render(scene, camera);
      pond.classList.add("has-three");
    });
  }

  new ResizeObserver(redraw).observe(pond);
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    pond.classList.remove("has-three");
  });
  canvas.addEventListener("webglcontextrestored", redraw);
  return {
    show(rod: HTMLElement | null): void {
      target = rod;
      redraw();
    },
    redraw
  };
}
