import * as T from "three";
import {paintedTexture} from "./stage";

type Fruit="apple"|"banana"|"orange";
const materials=new Map<Fruit,T.Material[]>();
function surfaces(kind:Fruit){
  const cached=materials.get(kind);if(cached)return cached;
  const map=paintedTexture(256,256,(g,w,h)=>{
    let seed=811;const rnd=()=>((seed=seed*16807%2147483647)-1)/2147483646;
    g.fillStyle=kind==="apple"?"#f5dfb4":kind==="orange"?"#e49941":"#eee0a9";g.fillRect(0,0,w,h);
    for(let i=0;i<1000;i++){
      const x=rnd()*w,y=rnd()*h;
      g.fillStyle=i%3?"rgba(255,251,207,.39)":"rgba(157,109,51,.18)";
      g.beginPath();g.ellipse(x,y,kind==="orange"?4.8:1.25,kind==="orange"?1.8:.8,.55*Math.sin(x/88),0,2*Math.PI);g.fill();
    }
    if(kind==="banana"){
      for(let i=0;i<3;i++){
        g.save();g.translate(128,128);g.rotate(i*2*Math.PI/3+.3);g.beginPath();g.moveTo(-3,0);
        g.quadraticCurveTo(-14,22,-4,71);g.quadraticCurveTo(4,24,4,0);g.fillStyle="#d1b87c";g.fill();
        for(let j=0;j<4;j++){g.fillStyle="#96754c";g.beginPath();g.ellipse(j%2?4:-5,7+j*5,1.6,2.6,0,0,Math.PI*2);g.fill();}
        g.restore();
      }
    }
  });
  const face=new T.MeshStandardMaterial({map,roughness:kind==="orange"?.42:.76});
  const edge=new T.MeshStandardMaterial({color:kind==="apple"?"#af4d39":kind==="banana"?"#e4cf94":"#fff0cd",roughness:.8});
  const set=[face,edge];materials.set(kind,set);return set;
}
export function fruitPiece(kind:Fruit){
  const shape=new T.Shape();
  if(kind==="banana"){
    const outline=Array.from({length:64},(_,i)=>{
      const a=i*Math.PI/32,r=1+.039*Math.cos(5*a+.4);
      return new T.Vector2(r*.237*Math.cos(a),r*.207*Math.sin(a));
    });shape.setFromPoints(outline);shape.closePath();
  }else{
    shape.moveTo(-.42,0);shape.bezierCurveTo(-.31,-.19,.23,-.24,.42,-.025);
    if(kind==="orange")shape.bezierCurveTo(.27,.22,-.23,.23,-.42,0);
    else shape.bezierCurveTo(.19,.094,-.20,.135,-.42,0);
  }
  const depth=kind==="banana"?.105:.112;
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,bevelThickness:.016,bevelSize:.014,curveSegments:22});
  const pos=geo.attributes.position,uv=geo.attributes.uv;geo.computeBoundingBox();
  const bounds=geo.boundingBox!,size=bounds.getSize(new T.Vector3());
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i);
    uv.setXY(i,(x-bounds.min.x)/size.x,(y-bounds.min.y)/size.y);
    if(kind!=="banana"&&pos.getZ(i)>0)pos.setZ(i,pos.getZ(i)+.057*Math.max(0,1-(x/.43)**2)*Math.max(0,1-(y/.24)**2));
  }
  geo.computeVertexNormals();const obj=new T.Mesh(geo,surfaces(kind));
  obj.rotation.x=-Math.PI/2;obj.castShadow=obj.receiveShadow=true;return obj;
}

