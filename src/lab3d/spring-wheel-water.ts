import * as T from "three";
import {bambooCup,type modelRotor} from "./spring-optics";
import type {drinkingGlass} from "./spring-instruments";
import {mesh,turn} from "./spring-materials";

const {clamp,damp,euclideanModulo,lerp,smoothstep}=T.MathUtils;
const pourStart=.26,pourEnd=.58,flightTime=.68,pourTime=.34;
const tipX=.8,tipZ=.6,zAxis=new T.Vector3(0,0,1);
const cupHeading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.atan2(tipZ,tipX));

export function wheelWater(root:T.Group,wheel:T.Group,rotor:ReturnType<typeof modelRotor>,trough:T.Group,
  poolY:number,tank:ReturnType<typeof drinkingGlass>){
  // Bed points are in the installed trough's coordinates, just above the wooden floor.
  trough.updateMatrix();
  const bed=(x:number,z=0)=>new T.Vector3(x,.061,z).applyMatrix4(trough.matrix);
  const intake=bed(-.72,-.09),outlet=bed(.97,.018);
  const impact=new T.Vector3(tank.body.position.x,.095,tank.body.position.z+.025);
  const sheet=new T.MeshBasicMaterial({color:"#3aa8cf",transparent:true,opacity:.86,depthWrite:false,side:T.DoubleSide});
  sheet.forceSinglePass=true;
  const bead=new T.MeshStandardMaterial({color:"#5ac6e8",roughness:.12});
  const sphere=new T.SphereGeometry(1,10,7),ring=new T.RingGeometry(.88,1,36);
  const slices=16,point=new T.Vector3(),lip=new T.Vector3(),tipRotation=new T.Quaternion();
  // Each poured scoop owns a short moving ribbon and two beads until its tail reaches the receiver.
  const pours=rotor.scoops.map(()=>{
    const curve=new T.CatmullRomCurve3([new T.Vector3(),new T.Vector3(),intake,bed(-.53,-.08),
      bed(.03,-.02),bed(.63,.015),outlet,new T.Vector3(),impact]);
    const ribbon=mesh(root,new T.PlaneGeometry(1,1,1,slices),sheet);
    ribbon.visible=false;ribbon.frustumCulled=false;
    const drops=[-1,1].map(()=>{const drop=mesh(root,sphere,bead);drop.visible=drop.castShadow=false;return drop;});
    return {curve,ribbon,drops,age:Infinity,duration:pourTime,credit:0,volume:0};
  });
  const waves=rotor.scoops.map(()=>{
    const mat=new T.MeshBasicMaterial({color:"#73c9db",transparent:true,depthWrite:false});
    const wave=mesh(root,ring,mat);wave.rotation.x=-Math.PI/2;wave.visible=false;
    return {wave,mat,age:Infinity};
  });
  const cups=rotor.scoops.map(scoop=>({...scoop,fill:0,submerged:false,pour:null as typeof pours[number]|null}));
  let nextWave=0,origin=0,base=0,sent=0,received=0,shown=0;
  let tankY=tank.level(0),posed=false;

  function reset(rotation:number,lessonLevel:number,display=lessonLevel){
    origin=rotation;base=sent=lessonLevel;received=shown=display;tankY=tank.level(display);posed=false;
    for(const cup of cups){
      cup.fill=0;cup.submerged=false;cup.pour=null;cup.level(0,0);
      cup.body.rotation.set(0,0,cup.angle-.36);
    }
    for(const p of pours){p.age=Infinity;p.ribbon.visible=false;for(const drop of p.drops)drop.visible=false;}
    for(const w of waves){w.age=Infinity;w.wave.visible=false;}
  }
  function pose(rotation:number,travel:number,wet:boolean,demo:boolean,limit:number,instant:boolean,draw:boolean){
    for(const cup of cups){
      // Decreasing phase goes bottom (+π), left (+π/2), top (0), then right (negative).
      const phase=euclideanModulo(cup.angle+rotation+Math.PI,turn)-Math.PI;
      const dip=1-smoothstep(Math.PI-Math.abs(phase),.12,.78);
      const tip=smoothstep(-phase,pourStart-.09,pourEnd)*(1-smoothstep(-phase,.96,1.84));
      const tilt=.16-1.48*dip+1.65*tip;
      const s=Math.sin(tilt),c=Math.cos(tilt);
      const reach=Math.sign(s)*bambooCup.rimRadius*c+bambooCup.rimY*s;
      lip.set(wheel.position.x-rotor.radius*Math.sin(phase)+tipX*reach,
        wheel.position.y+rotor.radius*Math.cos(phase)+bambooCup.rimY*c-bambooCup.rimRadius*Math.abs(s),
        cup.body.position.z+tipZ*reach);
      const depth=poolY-lip.y;
      if(wet&&travel<0&&depth>0){
        if(!cup.submerged&&!instant){
          const w=waves[nextWave++%waves.length];w.age=0;w.wave.position.set(lip.x,poolY+.006,lip.z);
        }
        cup.fill=Math.max(cup.fill,smoothstep(depth,0,.085));
      }
      if(travel>0&&depth>0)cup.fill=0;
      cup.submerged=wet&&depth>0&&(travel<0||cup.submerged);
      const atIntake=-phase>=pourStart&&-phase<pourEnd;
      if(wet&&travel<0&&atIntake&&cup.fill>0){
        const progress=Math.max(0,(origin-rotation)/turn),cycle=Math.floor(progress);
        // A cold wheel has fewer filled scoops on its first turn. Divide the remaining lesson measure
        // among the real pours still to cross the inlet before this revolution ends.
        const remaining=1+Math.floor((1+cycle-progress)*cups.length);
        const target=demo?.14:Math.min(limit,base+.40*(cycle+1));
        sent+=(target-sent)/remaining;
        if(!instant){
          const p=pours.find(p=>!Number.isFinite(p.age));
          if(p){
            p.age=0;p.duration=pourTime;p.credit=sent;p.volume=cup.fill;cup.pour=p;
          }else{
            // Faster than the six ribbons can drain: merge into the last pour still on its way.
            const last=pours.reduce((a,b)=>a.age<=b.age?a:b);
            last.credit=sent;
          }
        }
        cup.fill=0;
      }
      let fill=cup.fill;
      if(cup.pour){
        const p=cup.pour;
        if(atIntake&&p.age<pourTime&&!instant){
          p.curve.points[0].copy(lip);
          p.curve.points[1].lerpVectors(lip,intake,.50);
          p.curve.points[1].y=lerp(lip.y,intake.y,.25);
          fill=p.volume*Math.min(1-p.age/pourTime,1-smoothstep(-phase,pourStart,pourEnd));
        }else{
          p.duration=Math.min(p.duration,p.age);cup.pour=null;
        }
      }
      if(draw){
        // Suspended on its pin, the cup stays upright on the ascent and tips towards the inlet.
        cup.body.quaternion.setFromAxisAngle(zAxis,-rotation).multiply(cupHeading)
          .multiply(tipRotation.setFromAxisAngle(zAxis,-tilt));
        cup.level(tilt,wet?fill:0);
      }
    }
  }
  function animate(dt:number,instant:boolean){
    impact.y=tankY+.005;
    for(const p of pours){
      if(!Number.isFinite(p.age))continue;
      p.age+=dt;
      const head=clamp(p.age/flightTime,0,1),tail=clamp((p.age-p.duration)/(flightTime+.24),0,1);
      if(head===1)received=Math.max(received,p.credit);
      p.ribbon.visible=!instant&&head>tail;
      if(!instant){
        p.curve.points[7].lerpVectors(outlet,impact,.65);
        p.curve.points[7].y=lerp(outlet.y,impact.y,.29);
        if(p.ribbon.visible){
          const positions=p.ribbon.geometry.attributes.position;
          for(let i=0;i<=slices;i++){
            const f=i/slices,u=lerp(tail,head,f);
            p.curve.getPoint(u,point);
            const onBed=smoothstep(u,.19,.31)*(1-smoothstep(u,.72,.84));
            const width=(.028+.068*onBed)*(.40+.60*Math.sin(f*Math.PI))*p.volume;
            const dx=width*(1-onBed)*.78;
            positions.setXYZ(i*2,point.x-dx,point.y,point.z+width);
            positions.setXYZ(i*2+1,point.x+dx,point.y,point.z-width);
          }
          positions.needsUpdate=true;
        }
      }
      for(const [i,drop] of p.drops.entries()){
        const u=(p.age-i*p.duration*.67)/(flightTime+i*.16),side=i?1:-1;
        drop.visible=!instant&&u>=0&&u<1.18;
        if(!drop.visible)continue;
        if(u<1){
          p.curve.getPoint(u,drop.position);
          drop.position.z+=side*.022*Math.sin(u*Math.PI);drop.position.y+=.012;
          drop.scale.set(.031,u>.78?.056:.028,.034);
        }else{
          const f=(u-1)/.18;
          drop.position.copy(impact);drop.position.x+=side*.095*f;drop.position.z+=.07*f;
          drop.position.y+=.10*4*f*(1-f);drop.scale.setScalar(.034*(1-f));
        }
      }
      if(instant||tail===1&&p.drops.every(drop=>!drop.visible))p.age=Infinity;
    }
    for(const w of waves){
      if(!Number.isFinite(w.age))continue;
      w.age+=dt;const f=clamp(w.age/.78,0,1);
      w.wave.visible=!instant&&f<1;w.wave.scale.setScalar(.045+.28*f);w.mat.opacity=.70*(1-f)**2;
      if(!w.wave.visible)w.age=Infinity;
    }
  }
  function tick(from:number,to:number,dt:number,wet:boolean,demo:boolean,instant:boolean,lessonLevel:number,preview:number){
    // Sample angular travel as well as the final pose, including a whole turn delivered by one pointer event.
    const start=instant?Math.min(from,to+2*turn):from;
    if(!posed||to!==from||cups.some(c=>c.pour)){
      const n=Math.max(1,Math.ceil(Math.abs(to-start)/.085)),limit=Math.min(.80,lessonLevel+(preview>0?.40:0));
      for(let i=1;i<=n;i++)pose(lerp(start,to,i/n),to-from,wet,demo,limit,instant,i===n);
      posed=true;
    }
    animate(dt,instant);
    if(instant&&wet)received=demo?sent:Math.min(.80,lessonLevel+.40*preview);
    shown=instant?received:damp(shown,received,4.8,dt);
    if(Math.abs(shown-received)<.0001)shown=received;
    tankY=tank.level(shown);
  }
  return {reset,tick,level:()=>shown};
}
