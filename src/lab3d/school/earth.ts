import {T,c,tau,node,box,oval,rod,tube,ring,cyl,shape,mat,label,mechanism,evidence,segment,mix,connect,link,type P,type Library} from "./kit";
import {paintedTexture} from "../stage";
import {mesh,surface} from "../spring-materials";
import {plants} from "./plants";
import {apparatus} from "./apparatus";

const worlds=new Map<string,T.MeshStandardMaterial>();
function worldSkin(kind:string){
  const old=worlds.get(kind);if(old)return old;
  let seed=371;const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  const map=paintedTexture(640,320,(g,w,h)=>{
    const palettes:Record<string,string[]>={moon:["#b9b8b0","#888980"],mercury:["#b0a296","#867d78"],mars:["#b87451","#9a5a40"],venus:["#d3b785","#c9aa6e"],sun:["#edbd63","#e9a947"],jupiter:["#ccb899","#a58268"],saturn:["#cbb78f","#b8a17b"],uranus:["#9bc3be","#7ea9ae"],neptune:["#7397bf","#537daf"]};
    if(kind==="earth"){
      g.fillStyle="#52849c";g.fillRect(0,0,w,h);const xy=(lng:number,lat:number)=>[(lng+180)*w/360,(90-lat)*h/180];
      const land=[[-168,68,-140,70,-105,72,-82,79,-60,57,-79,45,-82,25,-97,20,-88,12,-80,9,-103,18,-117,31,-126,48,-146,60],[-80,10,-62,12,-51,4,-35,-7,-40,-23,-54,-36,-67,-55,-74,-49,-71,-20],[-18,32,-6,36,10,37,32,30,34,15,52,12,42,-8,34,-27,19,-35,12,-19,8,-2,-10,6,-18,16],[-11,37,1,48,-6,57,12,55,20,70,55,70,84,75,145,71,179,64,159,51,142,49,127,36,122,22,107,16,103,2,93,18,79,7,70,23,53,28,45,13,31,29,16,42], [112,-20,121,-17,130,-12,143,-14,153,-27,147,-39,131,-32,116,-35],[-74,59,-49,83,-20,79,-30,64,-49,60],[45,-14,50,-15,47,-25,44,-22],[129,31,142,45,145,43,136,32],[-180,-74,-90,-70,-30,-79,50,-68,100,-67,180,-76,180,-90,-180,-90]];
      for(const polygon of land){g.beginPath();for(let i=0;i<polygon.length;i+=2){const [x,y]=xy(polygon[i],polygon[i+1]);if(i)g.lineTo(x,y);else g.moveTo(x,y);}g.closePath();g.fillStyle=polygon===land.at(-1)?"#e4e7d8":"#92a374";g.fill();g.save();g.clip();for(let i=0;i<230;i++){g.fillStyle=i%2?"#b5ab7b55":"#607f5c55";g.fillRect(rand()*w,rand()*h,8+rand()*17,2+rand()*7);}g.restore();}
    }else{const [base,detail]=palettes[kind]??palettes.moon;g.fillStyle=base;g.fillRect(0,0,w,h);
      if(["jupiter","saturn","venus","uranus","neptune"].includes(kind)){for(let i=0;i<50;i++){g.fillStyle=i%3?detail:base;g.globalAlpha=.18+rand()*.38;const y=rand()*h;g.beginPath();g.moveTo(0,y);for(let x=0;x<=w;x+=10)g.lineTo(x,y+3*Math.sin(x/56+i)+2*Math.sin(x/21));g.lineTo(w,y+6+rand()*9);g.lineTo(0,y+8);g.fill();}
        if(kind==="jupiter"){g.globalAlpha=.88;g.fillStyle="#af775d";g.beginPath();g.ellipse(w*.65,h*.60,27,9,-.12,0,tau);g.fill();}}
      else for(let i=0;i<1150;i++){const x=rand()*w,y=rand()*h,r=1+rand()**3*11;g.globalAlpha=.16+rand()*.32;g.fillStyle=detail;g.beginPath();g.ellipse(x,y,r*1.15,r,0,0,tau);g.fill();if(kind==="moon"){g.strokeStyle="#dfdfd1";g.lineWidth=1;g.beginPath();g.arc(x,y,r,.2,2.5);g.stroke();}}
    }
    g.globalAlpha=1;
  });
  const m=new T.MeshStandardMaterial({map,roughness:.87});worlds.set(kind,m);return m;
}
function sphere(p:T.Group,k:string,r=.68,x=0,y=r,z=0){const o=mesh(p,new T.SphereGeometry(r,48,30),worldSkin(k),x,y,z);if(k==="saturn"){const band=ring(p,[x,y,z],r*1.52,r*.13,"#c7b995",true);band.scale.z=.20;band.rotation.z=.25;}return o;}
function globe(p:T.Group,v:string){
  const rig=node(p),axis=node(rig,0,.91);axis.rotation.z=-.408;
  const earth=sphere(axis,"earth",.58,0,0),lamp=sphere(p,"sun",.17,1.07,.91);
  shade(earth,(out,tmp)=>lamp.getWorldPosition(out).sub(earth.getWorldPosition(tmp)).normalize());
  const lat=.24,r=.59,parallel=r*Math.cos(lat),height=r*Math.sin(lat);
  const pins=Array.from({length:3},(_,i)=>oval(earth,[0,0,0],[.047,.047,.047],[c.red,c.amber,c.paper][i]));
  rod(axis,[0,-.70,0],[0,.72,0],.025,c.brass);const pts:P[]=[];for(let j=0;j<=24;j++){const a=j*Math.PI/24;pts.push([-.68*Math.sin(a),.68*Math.cos(a),0]);}tube(axis,pts,.028,c.brass);
  cyl(rig,0,.075,0,.32,.39,.15,c.wood);rod(rig,[0,.12,0],[0,.31,0],.047,c.brass);
  const terminator=Math.acos(Math.tan(axis.rotation.z)*height/parallel);
  const angle=(s:string)=>{
    const lon=s.startsWith("west")?1.14:s.startsWith("middle")?.72:s.startsWith("east")?.30:.62;
    return lon+(/dawn|east|middle|west/.test(s)?-terminator+.045:s==="dusk"?terminator+.045:s==="night"?Math.PI:0);
  };
  mechanism(p,(f,q)=>{
    const k=q.state||v,season=["summer","winter"].includes(k),end=angle(k);
    const series=(s:string)=>s.endsWith("2")?"two":s.endsWith("3")?"three":"clock";
    let start=q.from&&q.from!==k&&series(q.from)===series(k)?angle(q.from):end-(k.startsWith("east")?.52:Math.PI/2);
    while(start>end)start-=tau;
    const orbital=(s:string)=>s==="winter"?Math.PI:0;
    const orbit=mix(orbital(q.from??k),orbital(k),segment(f));lamp.position.x=season?0:1.07;
    rig.position.set(season?-.96*Math.cos(orbit):0,0,season?.87*Math.sin(orbit):0);
    earth.rotation.y=season?f*tau:mix(start,end,segment(f));
    const count=k.endsWith("3")?3:k.endsWith("2")||season?2:1;
    const direction=lamp.position.clone().sub(new T.Vector3(rig.position.x,.91,rig.position.z)).normalize(),values:number[]=[];
    pins.forEach((m,i)=>{m.visible=i<count;if(!m.visible)return;
      const lon=count===1?.62:count===2?[.30,1.14][i]:[.30,.72,1.14][i];
      const phi=season?(i===0?.61:-.61):lat;
      m.position.set(r*Math.cos(phi)*Math.cos(lon),r*Math.sin(phi),r*Math.cos(phi)*Math.sin(lon));
      const dot=m.position.clone().normalize().applyQuaternion(earth.quaternion).applyQuaternion(axis.quaternion).dot(direction);
      values.push(dot);m.material=mat(dot>0?[c.red,c.amber,c.paper][i]:"#476376");
    });
    const declination=Math.asin(new T.Vector3(0,1,0).applyQuaternion(axis.quaternion).dot(direction));
    const dayHours=24*Math.acos(T.MathUtils.clamp(-Math.tan(.61)*Math.tan(declination),-1,1))/Math.PI;
    const noonAltitude=90-Math.abs(.61-declination)*180/Math.PI;
    evidence(p,{rotation:earth.rotation.y,axisTilt:axis.rotation.z,sunX:direction.x,sunZ:direction.z,dayHours,noonAltitude,morning:values.map(x=>x>=0?"亮":"暗").join(""),firstLight:values[0]});
  },true);
}
function shade(body:T.Mesh,direction:(out:T.Vector3,scratch:T.Vector3)=>T.Vector3){
  const m=(body.material as T.MeshStandardMaterial).clone(),sun={value:new T.Vector3(1,0,0)},tmp=new T.Vector3();
  m.onBeforeCompile=shader=>{
    shader.uniforms.schoolSun=sun;
    shader.vertexShader="varying vec3 globeNormal;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nglobeNormal=mat3(modelMatrix)*normal;");
    shader.fragmentShader="varying vec3 globeNormal; uniform vec3 schoolSun;\n"+shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb*=mix(.16,1.30,smoothstep(-.04,.04,dot(normalize(globeNormal),schoolSun)));");
  };
  m.customProgramCacheKey=()=>"school-world-sun";body.material=m;body.onBeforeRender=()=>{direction(sun.value,tmp);};
}
function moonPhase(p:T.Group){
  const ground=sphere(p,"moon",.48,.51,.61),center=sphere(p,"earth",.12,-.66,.20),moon=sphere(p,"moon",.066);
  ring(p,[-.66,.20,0],.35,.008,c.metal,true);sphere(p,"sun",.09,-.66,.20,.85);
  label(p,"地面所见",.58,.13,.51,.10,.12);const light=new T.Vector3(),world=new T.Quaternion();
  shade(ground,out=>out.copy(light).applyQuaternion(p.getWorldQuaternion(world)));
  shade(moon,out=>out.set(0,0,1).applyQuaternion(p.getWorldQuaternion(world)));
  const phases:Record<string,number>={new:0,crescent:.23*Math.PI,half:.5*Math.PI,full:Math.PI,waning:1.5*Math.PI};
  mechanism(p,(f,q)=>{const end=phases[q.state]??Math.PI;let start=phases[q.from??""]??Math.max(0,end-Math.PI*.33);
    if(start>end)start-=tau;const a=mix(start,end,segment(f));moon.position.set(center.position.x+.35*Math.sin(a),.20,.35*Math.cos(a));
    light.set(Math.sin(a),0,-Math.cos(a));evidence(p,{orbit:a,litFraction:(1-Math.cos(a))/2});},true);
}
function projection(p:T.Group,sundial:boolean){
  const floor=sundial?.19:.075,top:P=sundial?[-.13,.72,-.14]:[0,.86,0];
  if(sundial){cyl(p,0,.09,0,.66,.69,.18,c.light);for(let i=0;i<15;i++){const a=i*Math.PI/14;rod(p,[.46*Math.cos(a),floor,.46*Math.sin(a)],[.64*Math.cos(a),floor,.64*Math.sin(a)],.009,c.dark);}}
  else{box(p,0,.035,0,2.35,.07,1.10,c.light);label(p,"N",.14,.13,0,.078,-.46,true);}
  rod(p,[0,floor,0],top,.027,c.wood);const shadow=link(p,.023,"#706c5b"),sun=oval(p,[0,1.1,0],[.095,.095,.095],c.amber);
  mechanism(p,(f,q)=>{const x=(s:string)=>s==="evening"?1:s==="noon"?0:-1;
    const az=mix(x(q.from??"morning"),x(q.state),segment(f))*1.13;
    const length=q.unit==="厘米"?(q.value??45)/60:q.unit==="℃"?(q.state==="noon"?20:32)/60:sundial?.53:.66;
    const old=q.unit==="厘米"&&q.previousValue!==undefined?q.previousValue/60:length,len=mix(old,length,segment(f));
    const h=top[1]-floor,dir=new T.Vector3(-Math.sin(az)*len/h,1,-Math.cos(az)*len/h);
    sun.position.set(top[0]+dir.x*.66,top[1]+.66,top[2]+dir.z*.66);
    const end:P=[top[0]-dir.x*h,floor+.007,top[2]-dir.z*h];connect(shadow,[0,floor+.007,0],end);shadow.visible=q.state!=="cloud";
    evidence(p,{shadowX:end[0],shadowZ:end[2],sunX:sun.position.x,shadowLength:Math.hypot(end[0],end[2])});},true);
}
function nightSky(p:T.Group,v:string,dipper=false){
  const times:Record<string,string>={predictA:"20:05",predictB:"20:18",measured:"20:07"};
  if(times[v]){
    box(p,0,.62,-.06,1.9,1.24,.09,"#334754");
    for(let i=0;i<24;i++)oval(p,[.83*Math.sin(i*2.4),.36+.8*((i*23)%47)/47,0],[.012,.012,.012],"#b6c2bc");
    rod(p,[.26,.38,.01],[.26,1.16,.01],.012,c.brass);
    oval(p,[.26,.84,.035],[.06,.06,.03],"#ffe9a6");
    label(p,times[v],.84,.23,0,.19,.025);
    return;
  }
  const points:P[]=dipper?[[-.87,.88,0],[-.58,.92,.04],[-.31,.77,.01],[-.04,.82,0],[.14,.54,.02],[.48,.59,.01],[.45,.90,0]]:
    [[-.60,.41,.09],[.15,1.01,-.14],[.67,.35,.12],[-.90,.51,.16]];
  box(p,0,.68,-.32,2.39,1.36,.075,"#334754");
  for(let i=0;i<44;i++)oval(p,[1.10*Math.sin(i*2.4),.08+1.2*((i*23)%47)/47,-.26],[.008,.008,.008],"#b6c2bc");
  const rack=node(p),spots=points.map((q,i)=>{if(i>0&&(dipper||i<3))rod(rack,points[i-1],q,.008,"#859da0");return oval(rack,q,[.047,.047,.047],"#e9d5a0");});
  if(dipper){rod(rack,points[6],points[3],.008,"#859da0");
    const [x,y]=points[6],dx=x-points[5][0],dy=y-points[5][1],line=link(p,.012,c.brass),polar=oval(p,[x+5*dx,y+5*dy,0],[.060,.060,.055],c.paper);
    mechanism(p,(f,q)=>{const extended=q.state==="line"||q.state==="polar",end=extended?(q.state==="polar"?1:segment(f)):0;
      connect(line,[x,y,0],[x+5*dx*end,y+5*dy*end,0]);polar.visible=q.state==="polar";spots.slice(5).forEach(o=>o.material=mat(q.state==="edge"?c.amber:c.paper));},true);
  }else if(v==="side"||v==="front"){
    points.forEach((q,i)=>{spots[i].position.z=q[2]+(i%3)*.28;});
    ring(p,[0,.56,.86],.086,.019,c.brass);
    mechanism(p,(f,q)=>{const from=q.from==="side"?.98:0,to=q.state==="side"?.98:0;rack.rotation.y=mix(from,to,segment(f));},true);
  }else{
    const old=ring(p,[-.90,.51,.16],.062,.008,c.amber);
    mechanism(p,(f,q)=>{const late=q.state==="late"||q.state==="compare",x=late?mix(-.90,.04,segment(f)):-.90;
      spots[3].position.x=x;spots[3].visible=q.state!=="base";old.visible=q.state==="compare";},true);
  }
}
function terrain(p:T.Group,v:string){
  const watery=["stream","ground","lake","flood","ice","erosion","delta","high","terrace","fog","passage","forest","road","fence"].includes(v);
  const ground=(x:number,z:number)=>v==="flat"?.06:.09+(v==="terrace"?Math.floor((1.12-x)*3)*.085:.38*Math.exp(-((x+.80)**2+(z+.23)**2)/.40)+.16*Math.exp(-((x-.64)**2+(z+.41)**2)/.22));
  box(p,0,.04,0,2.30,.12,1.40,"#a08b66",.04);
  surface(p,32,24,(t,u)=>{const x=(t-.5)*2.28,z=(u-.5)*1.38;return [x,.09+ground(x,z),z];},mat(v==="flat"?"#b2b09f":v==="ice"?"#dce4dc":"#9cad7a"));
  if(watery&&!["road","fence","forest","passage","fog"].includes(v))surface(p,32,6,(t,u)=>{const x=(t-.5)*2.25,z=.16*Math.sin(t*8)+.14+(u-.5)*(v==="flood"?.81:v==="lake"?.21+.8*t:v==="delta"?.13+.47*t:.15);return [x,.112+ground(x,z),z];},mat(v==="ice"?"#c7dce0":"#70a8b1"));
  if(["passage","road","fence","forest","fog"].includes(v)){
    for(let i=0;i<5;i++){const x=(i-2)*.43,z=i%2?.41:-.39;const g=node(p,x,.09+ground(x,z),z);g.scale.setScalar(.27);plants.tree(g,"summer");}
    if(v!=="forest"&&v!=="fog"){box(p,0,.225,0,.31,.037,1.35,"#777d74");for(let i=0;i<7;i++)if(v==="fence"||v==="road"||i<2||i>4)rod(p,[.22,.22,(i-3)*.19],[.22,.47,(i-3)*.19],.019,c.wood);if(v==="passage")box(p,0,.40,0,.61,.065,.34,c.leaf);}
    if(v==="fog"){const a=node(p,0,.43,0);mist(a);}
  }
  if(v==="ground"){tube(p,[[-.80,.29,.64],[-.46,.15,.67],[.10,.12,.68],[.64,.19,.66]],.024,c.blue);}
  if(["stream","ground","delta","erosion","terrace"].includes(v)){
    const route=(t:number):P=>{const x=(t-.5)*2.22,z=.16*Math.sin(t*8)+.14;
      return [x,v==="ground"?.22+.24*(1-segment(t,0,.32)):.13+ground(x,z),v==="ground"?.65:z];};
    const tracers=Array.from({length:9},(_,i)=>oval(p,[0,0,0],[.024,.023,.023],v==="delta"||v==="erosion"?c.soil:i%3?c.blue:c.water));
    mechanism(p,f=>{tracers.forEach((bead,i)=>{const t=segment(f,i%3*.07,1);
      const q=route(mix(i*.031,.70+i*.031,t));bead.position.set(...q);if(v==="delta")bead.position.z+=.09*t*Math.sin(i);});});
  }
}
function mist(p:T.Group){for(let i=0;i<21;i++){const q=oval(p,[.68*Math.sin(i*2.4),.12+.07*Math.cos(i),.19*Math.cos(i*2.4)],[.17,.085,.12],"#dce4df");q.material=new T.MeshStandardMaterial({color:"#dce4df",transparent:true,opacity:.20,depthWrite:false});}}
function cloud(p:T.Group){
  const geo=new T.SphereGeometry(1,80,48),points=geo.getAttribute("position");
  const colors:number[]=[];
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
    const billows=.15*Math.sin(7*x+2*z)*Math.sin(5*y-3*z)+.085*Math.cos(10*z-3*x)*Math.cos(7*x+y)+.025*Math.sin(18*x+12*z);
    const radius=1+billows,upper=Math.max(0,y);
    points.setXYZ(i,x*.61*radius,.70+y*(y<0?.125:.25)*radius+.06*upper*Math.cos(x*5),z*.31*radius);
    const tone=.81+.18*(.5+y*.5)+billows*.10;colors.push(tone*.96,tone*.98,tone);
  }
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  mesh(p,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));
}
export const earth:Library={
  earth(p,v){
    if(v==="local"){
      const cap=new T.SphereGeometry(3.8,56,16,0,tau,0,.23);
      mesh(p,cap,mat("#83a17c"),0,-3.65,0);
      for(const x of [-.45,0,.45]){const y=Math.sqrt(3.8**2-x*x)-3.65;rod(p,[x,y,0],[x,y+.075,0],.012,c.wood);}
      return;
    }
    const e=sphere(p,"earth");e.rotation.y=v==="ocean"?2.4:-.45;
    if(v==="route")ring(p,[0,.68,0],.69,.018,c.amber,true);
  },globe,
  moon:p=>sphere(p,"moon"),sun:p=>sphere(p,"sun"),
  planet:(p,v)=>sphere(p,v),planets:(p,v)=>{
    // NASA Planetary Fact Sheet, equatorial diameters in km: https://nssdc.gsfc.nasa.gov/planetary/factsheet/
    const outer=v==="outer",names=outer?["jupiter","saturn","uranus","neptune"]:["mercury","venus","earth","mars"];
    const diameters=outer?[142984,120536,51118,49528]:[4879,12104,12756,6792],largest=Math.max(...diameters);
    names.forEach((name,i)=>sphere(p,name,.29*diameters[i]/largest,(i-1.5)*.69,.32));
  },
  moons:(p,v)=>{for(let i=0;i<4;i++)sphere(p,"moon",.05+i*.012,(i-1.5)*.28,.21+.06*Math.sin(i+(v==="late"?2:0)),Math.sin(i)*.14);},
  phase:moonPhase,
  stars:(p,v)=>nightSky(p,v),dipper:(p,v)=>nightSky(p,v,true),
  comet:p=>{sphere(p,"moon",.17,-.53,.40);for(let i=0;i<15;i++){const a=i*2.4;tube(p,[[-.49,.41,0],[.05,.48+.09*Math.cos(a),.08*Math.sin(a)],[.81,.64+.17*Math.cos(a),.17*Math.sin(a)]],.012+(i%3)*.004,i%2?"#adc6c8":"#d8cba9");}},
  spheres:(p,v)=>{oval(p,[-.57,.28,.24],[.28,.28,.28],c.amber);const r=v==="far"?.49:.28;oval(p,[.57,r,-.55],[r,r,r],c.blue);},
  crater:p=>{const ground=surface(p,44,28,(t,u)=>[(t-.5)*1.96,.18,(u-.5)*1.31],mat("#c3bba9"));
    const pos=ground.geometry.getAttribute("position"),ball=oval(p,[0,.90,0],[.13,.13,.13],c.metal);
    mechanism(p,(f,q)=>{const hit=q.state==="hit",d=hit?segment(f,.53,.90):0;ball.visible=q.state!=="smooth";ball.position.y=mix(.92,.31,segment(f,0,hit?.53:1))-.14*d;
      for(let i=0;i<pos.count;i++){const r=Math.hypot(pos.getX(i),pos.getZ(i));pos.setY(i,.18+d*(.12*Math.exp(-((r-.31)**2)/.002)-.14*Math.exp(-r*r/.043)));}
      pos.needsUpdate=true;ground.geometry.computeVertexNormals();evidence(p,{craterDepth:.14*d,ballHeight:ball.position.y});},true);},
  terrain,cloud,mist,weather:p=>{cloud(p);
    const particles=Array.from({length:15},(_,i)=>{const g=node(p,.52*Math.sin(i*2.4),.60,.19*Math.cos(i*2.4)),snow=node(g);
      for(let j=0;j<3;j++){const a=j*Math.PI/3;rod(snow,[-.036*Math.cos(a),-.036*Math.sin(a),0],[.036*Math.cos(a),.036*Math.sin(a),0],.007,c.paper);}
      const rain=oval(g,[0,0,0],[.013,.038,.014],c.blue);return {g,snow,rain};});
    mechanism(p,(f,q)=>{particles.forEach(({g,snow,rain},i)=>{const t=segment(f,i%5*.05,1);
      g.position.y=mix(.57+i%4*.024,.038+i%3*.024,t);snow.visible=q.state==="snow"||q.from==="snow"&&g.position.y>.31;rain.visible=!snow.visible;});},true);},
  pond:(p,v)=>{oval(p,[0,.075,0],[.97,.08,.59],"#84b5ba");for(let i=0;i<8;i++){const a=i*tau/8;oval(p,[.91*Math.cos(a),.09,.54*Math.sin(a)],[.11,.066,.08],"#9c9e83");}if(v==="weeds")for(let i=0;i<3;i++){const g=node(p,(i-1)*.40,.09,-.22);g.scale.setScalar(.59);plants.reeds(g,"");}if(v==="ripple")for(let i=0;i<3;i++)ring(p,[.12,.15,.04],.10+i*.11,.009,"#c2d4c9",true);},
  coast:(p,v)=>{box(p,0,.07,0,2.04,.12,1.22,c.water);oval(p,[-.49,.12,0],[v==="low"?.93:.72,.17,.70],"#c9b78b");
    if(v==="day"||v==="night"){const dir=v==="day"?-1:1;
      const route=new T.CatmullRomCurve3([[-.62,.38],[-.62,.76],[.08,.88],[.65,.73],[.65,.38],[0,.36]].map(([x,y])=>new T.Vector3(x,y,0)),true);
      const beads=Array.from({length:8},()=>oval(p,[0,0,0],[.029,.031,.029],c.blue));
      rod(p,[-dir*.69,.36,.08],[dir*.53,.36,.08],.015,c.blue);rod(p,[dir*.40,.42,.08],[dir*.53,.36,.08],.017,c.blue);
      const light=node(p,.75,.78,-.28);light.scale.setScalar(.22);sphere(light,v==="day"?"sun":"moon");
      mechanism(p,f=>beads.forEach((bead,i)=>route.getPointAt((1+i/8-dir*f*.83)%1,bead.position)));}},
  horizon:(p,v)=>{const curved=v!=="flat";surface(p,36,12,(t,u)=>[(t-.5)*2.3,curved?.40-.50*(t-.5)**2:.12,(u-.5)*.62+.10],mat(c.water));
    const ship=node(p);ship.scale.setScalar(.42);earth.ship(ship,"");
    mechanism(p,f=>{const distance=mix(-.84,v==="hidden"?.87:.46,segment(f));ship.position.set(distance,curved?.37-.50*((distance+.85)/1.75)**2:.14,-.21);
      evidence(p,{distance,hullHeight:ship.position.y});});},
  ship:p=>{apparatus.boat(p,"wide");rod(p,[0,.09,0],[0,1,0],.023,c.wood);shape(p,[[.035,.96],[.56,.38],[.035,.38]],c.paper,.019);},
  sundial:p=>projection(p,true),shadow:p=>projection(p,false),
  aquifer:p=>{box(p,0,.18,0,1.75,.33,.87,c.soil);const water=box(p,0,.25,.435,1.75,1,.025,c.blue);box(p,0,.60,0,1.75,.14,.87,c.leaf);tube(p,[[0,.23,.36],[0,.82,.36],[.17,.86,.36]],.035,c.metal);
    mechanism(p,(f,q)=>{const h=mix(.43,q.state==="low"?.15:.35,segment(f));water.position.y=.06+h/2;water.scale.y=h;},true);},
  rainbow:(p,v)=>{mist(p);if(!v)for(const [i,color] of ["#c77564","#dca463","#d3c774","#8fa775","#78a9aa","#828eb8","#9d8ca7"].entries()){const pts:P[]=[];for(let j=0;j<=30;j++){const a=j*Math.PI/30,r=.84-i*.022;pts.push([Math.cos(a)*r,.17+Math.sin(a)*r,0]);}tube(p,pts,.016,color);}if(v==="block")box(p,-.55,.48,0,.14,.86,.50,c.wood);},
};
