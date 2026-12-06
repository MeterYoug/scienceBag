import * as T from "three";
import {paintedTexture} from "./stage";

export function buildBanana() {
  // Each section follows the fruit's centre line, from the dry blossom to the cut stalk.
  const sections = [
    [-1.16,.53,.019,.027],[-1.13,.515,.058,.062],[-1.04,.43,.108,.101],
    [-.82,.32,.158,.15],[-.48,.235,.187,.169],[-.10,.22,.193,.178],
    [.28,.285,.187,.17],[.57,.424,.156,.147],[.77,.613,.117,.105],
    [.86,.78,.071,.065],[.91,.92,.058,.053],[.948,1.025,.079,.068],
    [.953,1.046,.075,.064]
  ];
  const spine = new T.CatmullRomCurve3(sections.map(([x,y],i)=>new T.Vector3(x,y,.065*Math.sin(i/12*Math.PI))));
  const radii = new T.CatmullRomCurve3(sections.map(([,,height,width],i)=>new T.Vector3(i,height,width)),false,"catmullrom",.38);
  const points:number[]=[], colors:number[]=[], uv:number[]=[], indices:number[]=[];
  const around=60, along=96, vertical=new T.Vector3(), lateral=new T.Vector3(), point=new T.Vector3();
  const yellow=new T.Color("#ecc64b"), light=new T.Color("#f5df75"), green=new T.Color("#a4aa57"), dry=new T.Color("#59432c");
  function vertex(p:T.Vector3,c:T.Color,u:number,v:number) {
    points.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);uv.push(u,v);
  }
  for(let i=0;i<=along;i++){
    const u=i/along,center=spine.getPoint(u),tangent=spine.getTangent(u),size=radii.getPoint(u);
    vertical.set(-tangent.y,tangent.x,0).normalize();lateral.crossVectors(tangent,vertical).normalize();
    for(let j=0;j<=around;j++){
      const a=j/around*2*Math.PI, ridge=Math.cos(a*5+.3*u);
      const profile=1+.058*ridge;
      point.copy(center).addScaledVector(vertical,size.y*Math.cos(a)*profile).addScaledVector(lateral,size.z*Math.sin(a)*profile);
      const c=yellow.clone().lerp(light,.17+.12*ridge+.12*Math.cos(a))
        .lerp(green,.86*T.MathUtils.smoothstep(u,.70,.91))
        .lerp(dry,.98*(1-T.MathUtils.smoothstep(u,.068,.135))+.95*T.MathUtils.smoothstep(u,.941,.989));
      vertex(point,c,u,j/around);
      if(i&&j){const k=i*(around+1)+j;indices.push(k-around-2,k-around-1,k,k-around-2,k,k-1);}
    }
  }
  for(const row of [0,along]){
    const center=points.length/3;vertex(spine.getPoint(row/along),dry,row/along,.5);
    for(let j=0;j<around;j++){
      const a=row*(around+1)+j;indices.push(center,row?a:a+1,row?a+1:a);
    }
  }
  const map=paintedTexture(768,256,(ctx,w,h)=>{
    ctx.fillStyle="#fffdf5";ctx.fillRect(0,0,w,h);
    let seed=459;const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
    for(let i=0;i<1800;i++){
      const x=random()*w,y=random()*h;
      ctx.fillStyle=i%17?"rgba(115,87,47,.09)":"rgba(105,78,44,.38)";
      ctx.beginPath();ctx.ellipse(x,y,.6+random()*1.5,.25+random()*.7,0,0,Math.PI*2);ctx.fill();
    }
    for(let i=0;i<15;i++){
      const x=(.08+.80*random())*w,y=random()*h;
      ctx.fillStyle="rgba(99,68,37,.51)";ctx.beginPath();
      ctx.ellipse(x,y,1.3+random()*2.4,.65+random()*1.2,.3,0,Math.PI*2);ctx.fill();
    }
  });
  const geometry=new T.BufferGeometry();geometry.setIndex(indices);
  geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.79}));
  mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
