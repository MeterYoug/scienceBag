import {T,box,c,cyl,glassWall,label,liquid,node,mat,mechanism,evidence,segment,mix,clamp,tau,link,connect,level,ticks,type P,oval,profile,ring,rod,shape,tube,type Library} from "./kit";
import {buildApple} from "../../lessons/senses/fruit-detective-models";
import {blade,plants} from "./plants";
import {surface} from "../spring-materials";
import {paperclip} from "../spring-instruments";
import {cargoAt,driveAt,readings,stringAt} from "../../lessons/explorer/series-control";
import {carp} from "../specimens";
import {paintedTexture} from "../stage";
import {materials} from "./materials";
import {earth} from "./earth";
import {life} from "./life";
import {animals} from "./animals";
import {apparatus} from "./apparatus";
import {technology} from "./technology";

export const renjiao:Library={
  apple(p,v){
    const apple=buildApple("real");p.add(apple.root);
    mechanism(p,f=>{apple.split(v==="cut"?segment(f):0);apple.root.rotation.y=-.36*(1-segment(f));});
  },
  glass(p,v){
    if(!["salt","sugar"].includes(v)){apparatus.glass(p,v);return;}
    glassWall(p,.43,.90);liquid(p,.39,.51);label(p,v==="salt"?"盐水":"糖水",.36,.14,0,.35,.423);
    const grains=Array.from({length:19},()=>oval(p,[0,0,0],[.035,.026,.03],c.paper));
    const spoon=node(p);rod(spoon,[.09,.12,0],[.25,1.08,0],.018,c.metal);
    mechanism(p,f=>{spoon.rotation.y=f*tau*2;spoon.visible=f<.87;
      grains.forEach((g,i)=>{const a=i*2.4+f*9,r=.055*Math.sqrt(i),k=1-segment(f,.12+i*.013,.63+i*.018);
        g.position.set(r*Math.cos(a),.09+.23*Math.sin(Math.PI*f),r*Math.sin(a));g.scale.set(.036*k,.027*k,.031*k);g.visible=k>.005;});
      evidence(p,{visibleGrains:grains.filter(g=>g.visible).length});});
  },
  bridge(p,v){
    apparatus.bridge(p,v);const deck=p.getObjectByName("paper-deck") as T.Mesh;
    const weights=Array.from({length:3},()=>ring(p,[0,0,0],.14,.028,c.metal,true));
    mechanism(p,f=>{const bend=(v==="flat"?.83:.09)*segment(f,.42,.94);
      deck.morphTargetInfluences![0]=bend;
      weights.forEach((w,i)=>w.position.y=(v==="flat"?.63:.67)-.28*bend+i*.056+.46*(1-segment(f,0,.42)));
      evidence(p,{weights:f>=.42?3:0,span:1.58,deflection:.28*bend});});
  },
  boat(p,v){
    const hull=node(p);apparatus.boat(hull,v==="narrow"?"narrow":"wide");
    const breadth=v==="narrow"?.31:.48,waterHeight=.15;
    box(p,0,-.09,0,2.40,.13,1.45,"#a6c8c6");
    const tankGlass=new T.MeshStandardMaterial({color:"#85bfc3",transparent:true,opacity:.62,depthWrite:false});
    for(const side of [-1,1]){
      const edge=box(p,side*1.20,.065,0,.018,.18,1.45,"#a6c8c6");
      const face=box(p,0,.065,side*.725,2.40,.18,.018,"#a6c8c6");
      edge.material=face.material=tankGlass;
    }
    // The inner ring follows the hull at the waterline; the outer ring stays on the tank.
    const n=64,geometry=new T.BufferGeometry(),vertices=new T.Float32BufferAttribute(new Float32Array(n*6),3);
    const indices:number[]=[];const section=Array.from({length:n},(_,i)=>{
      const a=i*tau/n,cx=Math.cos(a),sz=Math.sin(a),outer=1/Math.max(Math.abs(cx)/1.20,Math.abs(sz)/.725);
      vertices.setXYZ(n+i,cx*outer,waterHeight,sz*outer);
      const j=(i+1)%n;indices.push(i,j,n+i,j,n+j,n+i);
      return {x:Math.sign(cx)*Math.abs(cx)**.63,z:Math.sign(sz)*Math.abs(sz)**.65,rise:.34+.12*Math.abs(cx)**4};
    });
    geometry.setAttribute("position",vertices);geometry.setIndex(indices);
    const water=new T.Mesh(geometry,new T.MeshStandardMaterial({color:"#80babe",roughness:.44,side:T.DoubleSide}));
    p.add(water);
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const u=(i+1)/8,z=side*(breadth*(.71+.29*u)+.009),y=.07+u*.34;
      rod(hull,[.02,y,z],[i%2?.11:.17,y,z],.008,c.dark);
    }
    const cargo=node(hull);cargo.name="boat-cargo";
    const weights=Array.from({length:3},(_,i)=>ring(cargo,[0,.165+i*.056,0],.15,.033,c.brass,true));
    mechanism(p,(f,q)=>{
      const count=q.count??(v==="loaded"?3:v==="one"?1:0),old=q.previousCount??0;
      const at=cargoAt({count:old,offset:q.previousValue??0},{count,offset:q.offset??0},f);
      cargo.position.x=at.offset*.30;hull.rotation.z=-at.offset*at.count*.034;
      hull.position.y=.065-at.count*.033;
      weights.forEach((w,i)=>{w.visible=i<count;w.position.y=.165+i*.068+(i>=Math.round(old)?.36*(1-segment(f,0,.34)):0);});
      const sin=Math.sin(hull.rotation.z),cos=Math.cos(hull.rotation.z);
      section.forEach(({x,z,rise},i)=>{
        const u=clamp((waterHeight-hull.position.y-sin*.82*x-cos*.07)/(sin*.19*x+cos*rise));
        vertices.setXYZ(i,cos*(.82+.19*u)*x-sin*(.07+rise*u),waterHeight,breadth*(.71+.29*u)*z);
      });
      vertices.needsUpdate=true;geometry.computeVertexNormals();
      evidence(p,{weights:count,draft:.033*at.count,loadAt:at.count,cargoOffset:at.offset,tilt:hull.rotation.z,waterline:waterHeight});
    });
  },
  prism:technology.prism,
  goldfish(p,v){
    const fish=carp();
    fish.root.scale.set(.86,1.09,1.08);
    fish.root.traverse(obj=>{
      if(!(obj instanceof T.Mesh)||!(obj.material instanceof T.MeshStandardMaterial))return;
      const material=obj.material.clone();
      if(material.map){
        const original=material.map.image as HTMLCanvasElement;
        material.map=paintedTexture(original.width,original.height,(ctx,w,h)=>{
          ctx.drawImage(original,0,0);const pixels=ctx.getImageData(0,0,w,h);
          for(let i=0;i<pixels.data.length;i+=4){
            const light=pixels.data[i+1]/255;
            pixels.data[i]=Math.round(161+91*light);
            pixels.data[i+1]=Math.round(62+123*light);
            pixels.data[i+2]=Math.round(19+79*light);
          }
          ctx.putImageData(pixels,0,0);
        });material.color.set("#ffffff");
      }
      else if(material.color.getHSL({h:0,s:0,l:0}).l>.22)material.color.lerp(new T.Color("#db874b"),.52);
      obj.material=material;
    });
    p.add(fish.root);
    mechanism(p,f=>{const travel=v==="tail"?.96*segment(f):0;fish.animate(f*(v==="tail"?3.4:1.3));
      fish.root.position.x=.40-travel;evidence(p,{travel});});
  },
  coaster(p,v){
    const radius=v==="wide"?.65:.32;cyl(p,0,.035,0,radius,radius,.07,c.wood,64);
    const cup=node(p);glassWall(cup,.47,.75);liquid(cup,.41,.35);
    mechanism(p,f=>{cup.position.y=.07+.37*(1-segment(f));evidence(p,{supported:v==="wide",radius});});
  },
  holder(p,v){
    const holder=node(p),pen=node(holder),r=v==="wide"?.54:.24;
    cyl(holder,0,.04,0,r,r,.08,c.wood);
    profile(holder,[[.01,0],[.23,0],[.23,.80],[.20,.80],[.20,.06],[.01,.06]],"#788f83");
    rod(pen,[0,.1,0],[.17,1.28,.02],.032,c.amber);rod(pen,[.17,1.28,.02],[.19,1.40,.023],.032,c.wood,.001);
    mechanism(p,f=>{pen.position.y=.74*(1-segment(f,0,.45));
      const t=segment(f,.45,1);holder.rotation.z=v==="slim"?-1.19*t:-.15*Math.sin(t*Math.PI*2)*(1-t);
      holder.position.y=r*Math.sin(Math.abs(holder.rotation.z));evidence(p,{tilt:holder.rotation.z,penSeated:f>=.45});});
  },
  ant(p,v){
    const dark="#4b3024";
    oval(p,[-.44,.30,0],[.20,.155,.15],dark);
    oval(p,[-.09,.29,0],[.18,.145,.13],dark);
    oval(p,[.12,.27,0],[.065,.074,.075],dark);
    oval(p,[.42,.28,0],[.25,.183,.17],dark);
    for(const s of [-1,1]){
      oval(p,[-.51,.34,.12*s],[.046,.046,.025],"#241f1d");
      tube(p,[[-.54,.34,.08*s],[-.66,.49,.15*s],[-.85,.47,.23*s]],.015,dark);
      for(const n of [-1,0,1])tube(p,[[-.09+n*.085,.26,.06*s],[-.13+n*.19,.34,.22*s],[-.17+n*.28,.025,.42*s]],.018,dark);
    }
    if(v==="side")p.rotation.y=.55;
  },
  flagview(p,v){
    materials.flag(p,"");const person=node(p,-.42,0,.35);
    shape(person,[[0,.04],[.28,.03],[.28,-.05],[.49,.08],[.28,.21],[.28,.13],[0,.13]],c.blue,.025);
    mechanism(p,f=>{person.rotation.y=(v==="back"?segment(f):0)*Math.PI;evidence(p,{heading:person.rotation.y});});
  },
  snailview(p){const foot=node(p);animals.snail(foot,"");foot.rotation.x=-.46;
    mechanism(p,f=>{foot.position.x=.27*f;foot.scale.x=1+.06*Math.sin(f*tau*2);});},
  airscale(p,v){
    box(p,0,.09,0,1.04,.18,.7,c.dark);cyl(p,0,.2,0,.44,.40,.06,c.metal);
    cyl(p,0,.50,0,.24,.24,.55,"#b9c7c2");cyl(p,0,.80,0,.12,.19,.06,c.metal);cyl(p,0,.86,0,.08,.08,.07,c.dark);
    const pump=node(p,.55,.07,0);cyl(pump,0,.19,0,.09,.09,.37,c.green);const plunger=node(pump,0,.29,0);
    rod(plunger,[0,0,0],[0,.26,0],.024,c.metal);rod(plunger,[-.11,.26,0],[.11,.26,0],.033,c.wood);
    tube(p,[[.55,.10,0],[.70,.17,-.14],[.43,.78,-.11],[0,.86,0]],.015,c.dark);
    const digits=Array.from({length:7},(_,i)=>label(p,(132+i/10).toFixed(1)+" g",.55,.14,0,.1,.357));
    mechanism(p,f=>{const mass=132+(v==="more"?.6*segment(f,.20,.88):0);
      pump.visible=v==="more";plunger.position.y=.29-.16*(segment(f,0,.42)-segment(f,.46,.69));
      digits.forEach((d,i)=>d.visible=i===Math.round((mass-132)*10));evidence(p,{mass});});
  },
  switchlab(p){
    box(p,0,.055,0,1.75,.11,1.04,c.wood);const cell=node(p,-.48,.20,-.23);
    rod(cell,[-.22,0,0],[.22,0,0],.105,c.green);label(cell,"+",.09,.09,.13,0,.108);
    const lamp=node(p,.42,.12,0);cyl(lamp,0,.08,0,.16,.18,.16,c.dark);
    const bulb=oval(lamp,[0,.32,0],[.15,.19,.15],"#e6c17e"),lever=node(p,-.58,.18,.25);
    lever.name="switch-handle";rod(lever,[0,0,0],[.44,0,0],.037,c.brass);
    cyl(p,-.14,.14,.25,.05,.05,.08,c.metal);
    const plug=node(p);plug.name="loose-connector";rod(plug,[-.27,.18,.25],[-.14,.18,.25],.036,c.brass);
    const lead=link(p,.022,c.red);
    tube(p,[[-.70,.19,-.23],[-.78,.14,.04],[-.58,.18,.25]],.019,c.red);
    tube(p,[[-.14,.15,.25],[.13,.14,.32],[.37,.20,.12]],.019,c.red);
    tube(p,[[.50,.18,-.08],[.44,.14,-.36],[-.25,.20,-.23]],.019,c.dark);
    const material=mat(c.paper).clone();bulb.material=material;
    mechanism(p,(f,q)=>{const drive=driveAt("switch",{start:q.previousValue??(q.state==="closed"?0:1),drive:q.drive??(q.state==="closed"?1:0)},f);
      const repair=q.lesson==="g3a-10",powered=drive===1;
      lever.visible=!repair;lever.rotation.z=(1-drive)*.75;plug.visible=repair;
      plug.position.set(-.23*(1-drive),.20*(1-drive),0);
      connect(lead,[-.58,.18,.25],[-.27+plug.position.x,.18+plug.position.y,.25]);lead.visible=repair;
      material.color.set(powered?"#ffe1a0":"#a1a89e");material.emissive.set(powered?"#ebb45d":"#000");
      evidence(p,{drive,powered,contactGap:(1-drive)*.30});},true);
  },
  pluck(p){
    box(p,0,.18,0,1.36,.34,.70,c.wood,.085);oval(p,[0,.356,0],[.15,.009,.12],c.dark);
    const height=.62;
    for(const s of [-1,1])box(p,s*.56,.48,0,.07,.26,.52,c.light);
    const points=Array.from({length:41},(_,i)=>new T.Vector3(-.56+i*1.12/40,height,0));
    const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:"#263d40"}));
    const peak=new T.Line(line.geometry.clone(),new T.LineDashedMaterial({color:"#a14932",dashSize:.037,gapSize:.024}));
    p.add(line,peak);line.name="pluck-0";
    let drive=0,sign=1;
    const draw=(f:number)=>{const sample=stringAt(drive,sign,f);
      for(const [o,offset] of [[line,sample.displacement0],[peak,sample.peak]] as const){
        const pos=o.geometry.getAttribute("position");for(let i=0;i<pos.count;i++)pos.setY(i,height+offset*Math.sin(Math.PI*i/(pos.count-1)));
        pos.needsUpdate=true;
      }
      peak.visible=f===1;if(peak.visible)peak.computeLineDistances();
      evidence(p,sample);
    };
    line.userData.pluck=draw;
    mechanism(p,(f,q)=>{drive=q.drive??(q.state==="strong"?1:0);sign=q.offset===-1?-1:1;draw(f);},true);
  },
  thermotube(p){
    glassWall(p,.49,.61);glassWall(p,.28,.74);liquid(p,.25,.62,"#bc5e48");cyl(p,0,.76,0,.27,.27,.065,c.wood);
    rod(p,[0,.78,0],[0,1.54,0],.036,"#c3d9d5");ticks(p,.085,.84,.032,.62,8,true);
    const column=link(p,.017,c.red),bath=liquid(p,.447,.46);column.name="bath-probe";
    const bathMat=mat("#82bdce").clone();bath.material=bathMat;bathMat.transparent=true;bathMat.opacity=.30;bathMat.depthWrite=false;
    mechanism(p,(f,q)=>{const run={start:q.previousValue??0,drive:q.drive??(q.state==="warm"?1:0)};
      const sample=readings("heat",run,f);
      bathMat.color.set("#82bdce").lerp(new T.Color("#e69e75"),Number(sample.bath));
      connect(column,[0,.78,.034],[0,.78+Number(sample.column),.034]);evidence(p,sample);});
  },
  metalsphere(p,v){
    ring(p,[0,.65,0],.29,.032,c.brass,true);rod(p,[.28,.65,0],[.85,.65,0],.041,c.wood);
    const ball=oval(p,[0,1.12,0],[.24,.24,.24],c.brass),chain=link(p,.012,c.metal);
    mechanism(p,f=>{const hot=v==="hot",r=.24+(hot?.065*segment(f,0,.36):0);
      const stop=hot?.65+Math.sqrt(Math.max(0,r*r-.258**2)):.26;
      ball.scale.setScalar(r);ball.position.y=mix(1.16,Number.isFinite(stop)?stop:1.16,segment(f,.40,.91));
      connect(chain,[0,ball.position.y+r,0],[0,1.55,0]);evidence(p,{radius:r,height:ball.position.y,passed:ball.position.y<.65});});
  },
  airflask(p,v){
    profile(p,[[.04,.01],[.36,.02],[.39,.36],[.14,.63],[.12,.79],[.09,.8],[.09,.65],[.34,.35],[.31,.06],[.04,.05]],"#c0d6cf");
    const balloon=oval(p,[0,.84,0],[.15,.08,.12],"#d59674");
    mechanism(p,f=>{const warm=v==="warm"?segment(f,.18,.96):1-segment(f,.18,.96);
      balloon.scale.set(.15+.13*warm,.08+.22*warm,.12+.15*warm);balloon.position.y=.77+balloon.scale.y;evidence(p,{expansion:warm});});
  },
  micropond(p){
    cyl(p,0,.012,0,.68,.68,.024,"#d9e7d8");
    for(let i=0;i<5;i++){
      const a=i*2.4,x=.40*Math.cos(a),z=.40*Math.sin(a),g=node(p,x,.055,z);g.rotation.y=a;
      oval(g,[0,.018,0],[.145,.023,.062],"#79a690");oval(g,[.025,.04,0],[.034,.009,.023],c.green);
      for(let j=0;j<8;j++)for(const s of [-1,1])rod(g,[(j-3.5)*.028,.027,s*.04],[(j-3.5)*.032+.015,.03,s*.076],.003,c.green);
    }
  },
  hand(p){box(p,0,.52,0,.77,1.04,.08,c.wood);box(p,0,.58,.069,.14,.40,.058,c.metal);rod(p,[0,.65,.08],[0,.65,.22],.042,c.metal);rod(p,[0,.65,.22],[.29,.65,.22],.045,c.metal);},
  candle(p,v){
    cyl(p,0,.32,0,.19,.20,.64,"#e8d6a6");const pool=oval(p,[.03,.643,0],[.154,.019,.133],"#c3ae79");
    rod(p,[0,.64,0],[.013,.72,0],.012,"#41372b");
    const flame=node(p,0,.70,0);profile(flame,[[.003,0],[.054,.03],[.068,.09],[.039,.16],[.002,.27]],"#e99538");
    mechanism(p,f=>{const melted=segment(f,.13,.93);pool.scale.set(.04+.11*melted,.019,.04+.09*melted);
      flame.visible=v==="lit"&&f>.06;flame.scale.setScalar(segment(f,.06,.32));evidence(p,{melted,flame:flame.visible});});
  },
  heatbar(p,v){
    rod(p,[-.64,.38,0],[.64,.38,0],.058,c.brass);
    for(const s of [-1,1])rod(p,[s*.46,.02,0],[s*.46,.33,0],.038,c.dark);
    const heat=cyl(p,-.56,.17,0,.078,.092,.20,c.red);
    const sensors=Array.from({length:4},(_,i)=>{const m=cyl(p,-.56+i*.36,.45,0,.056,.056,.045,c.blue);
      const color=mat(c.blue).clone();m.material=color;return color;});
    mechanism(p,f=>{heat.visible=f>0;
      const elapsed=(v==="far"?1:.43)*f;
      sensors.forEach((m,i)=>m.color.set(c.blue).lerp(new T.Color("#d96c39"),segment(elapsed,i*.15,.36+i*.17)));
      evidence(p,{near:segment(elapsed,0,.36),far:segment(elapsed,.45,.87)});});
  },
  convection(p,v){glassWall(p,.46,.78);liquid(p,.423,.62);
    const warm=oval(p,[-.22,.025,0],[.17,.025,.15],c.red);
    const beads=Array.from({length:12},()=>oval(p,[0,0,.20],[.029,.037,.029],c.blue));
    mechanism(p,f=>{warm.visible=f>0;beads.forEach((g,i)=>{const a=i*tau/12+f*4.9;
      g.position.set(-.26*Math.cos(a),.35+.24*Math.sin(a),.20);g.material=mat(Math.cos(a)>0?c.red:c.blue);});
      evidence(p,{flow:v==="up"?"暖水上升":"冷水回流",elapsed:f});});
  },
  heatpanel(p){box(p,-.42,.45,0,.11,.86,.56,"#a95739");
    const plate=box(p,.45,.45,0,.07,.78,.56,c.metal),color=mat(c.metal).clone();plate.material=color;
    const waves=[-.12,.12].map(z=>tube(p,[[-.31,.37,z],[-.17,.42,z],[0,.37,z],[.17,.42,z],[.32,.37,z]],.014,c.amber));
    mechanism(p,f=>{waves.forEach(w=>w.visible=f>.10);color.color.set(c.metal).lerp(new T.Color("#cf895a"),segment(f,.32,1));
      evidence(p,{warming:segment(f,.32,1)});});
  },
  insulate(p,v){glassWall(p,.37,.73);liquid(p,.334,.50);
    if(v==="wrap")for(let i=0;i<9;i++)ring(p,[0,.09+i*.07,0],.36,.046,"#a99270",true);
    rod(p,[.09,.31,0],[.09,1.09,0],.031,c.paper);const column=link(p,.015,c.red);
    mechanism(p,f=>{const h=.97-(v==="wrap"?.088:.22)*f;
      connect(column,[.09,.42,.027],[.09,h,.027]);evidence(p,{column:h,elapsed:f});});
  },
  frostleaf(p){
    blade(p,[-.60,.03,0],1.2,.64,"#7b936d",0,.03);
    for(let i=0;i<34;i++){
      const t=.09+.82*((i*.618)%1),u=.15+.7*((i*.414)%1);
      const x=-.60+1.2*t,z=(u-.5)*.64*Math.sin(Math.PI*t)**.78;
      const y=.044+.17*Math.sin(Math.PI*t)-.03*t*t+.045*(1-Math.abs(u*2-1))*Math.sin(Math.PI*t);
      const crystal=node(p,x,y,z);mechanism(crystal,f=>{crystal.scale.setScalar(segment(f,i%6*.045,.70+i%6*.055));});
      for(let k=0;k<3;k++){const a=k*Math.PI/3;rod(crystal,[-.034*Math.cos(a),0,-.034*Math.sin(a)],[.034*Math.cos(a),0,.034*Math.sin(a)],.008,"#f3f7f7");}
    }
  },
  tweezers(p){
    const tool=node(p),arms=[-1,1].map(()=>link(tool,.025,c.metal)),bead=oval(p,[.49,.066,0],[.047,.053,.046],c.amber);
    mechanism(p,f=>{const closed=segment(f,0,.42),lift=.29*segment(f,.42,.92);
      arms.forEach((o,i)=>connect(o,[-.54,.085,0],[.49,.068,(i?1:-1)*mix(.14,.042,closed)]));
      tool.position.y=lift;bead.position.y=.066+lift;evidence(p,{gap:2*mix(.14,.042,closed),lift});});
  },
  sponge(p){
    const top=new T.Mesh(new T.BoxGeometry(.84,.33,.56,22,2,16),mat("#c6a65c"));top.position.y=.165;p.add(top);
    const pos=top.geometry.getAttribute("position"),rest=pos.clone();
    const holes=Array.from({length:24},(_,i)=>oval(p,[.36*Math.sin(i*2.4),.336,.23*Math.cos(i*.81)],[.023,.006,.019],"#988046"));
    const finger=oval(p,[.13,.52,.03],[.072,.095,.069],"#ceab8e");
    mechanism(p,f=>{const press=segment(f,0,.45)-segment(f,.55,1);
      const depth=(x:number,z:number)=>.095*press*Math.exp(-((x-.13)**2+(z-.03)**2)/.018);
      for(let i=0;i<pos.count;i++)if(rest.getY(i)>.16)pos.setY(i,.165-depth(pos.getX(i),pos.getZ(i)));
      pos.needsUpdate=true;top.geometry.computeVertexNormals();finger.position.y=.54-.21*press;
      holes.forEach(g=>g.position.y=.336-depth(g.position.x,g.position.z));evidence(p,{indent:.095*press});});
  },
  cart(p,v){
    apparatus.cart(p,v);
    const vehicle=p.children[0],cord=vehicle.children.find(o=>o instanceof T.Mesh&&o.geometry.type==="TubeGeometry");
    const draw=p.userData.schoolDraw,pullLine=link(p,.015,c.light),hand=oval(p,[0,.27,0],[.071,.065,.06],"#ceab8e");
    mechanism(p,(f,q,seconds)=>{const pulling=q.state==="pull",pushing=q.state==="push",start=pulling?.18:0;
      draw(clamp((f-start)/(1-start)),q,seconds);if(cord)cord.visible=false;
      hand.visible=pulling||pushing;hand.position.set(vehicle.position.x-(pulling?.76+.15*segment(f,0,.18):.59),.30,0);
      connect(pullLine,[vehicle.position.x-.51,.27,0],[hand.position.x,.30,0]);pullLine.visible=pulling;
      evidence(p,{forceDirection:pulling?-1:1,taut:pulling&&f>=.18});});
  },
  driver(p,v){
    const bit=node(p);materials.driver(bit,v);bit.rotation.z=-1.94;bit.position.x=.04;
    box(p,0,.055,0,.77,.11,.56,c.wood);cyl(p,0,.13,0,.14,.14,.06,c.metal);
    for(const a of [0,Math.PI/2])box(p,0,.163,0,.16,.005,.028,c.dark).rotation.y=a;
    mechanism(p,f=>{bit.position.y=1.45-(v==="cross"?.31:.23)*segment(f,0,.74);
      bit.rotation.y=v==="cross"?.35*segment(f,.74,1):0;evidence(p,{engaged:v==="cross"&&f>=.74});});
  },
  paper(p,v){
    if(v!=="flat"&&v!=="fold"&&v!=="reuse"){materials.paper(p,v);return;}
    const sheet=surface(p,16,6,(t,u)=>[(t-.5)*1.45,.15,(u-.5)*.75],mat(c.paper)),verts=sheet.geometry.getAttribute("position");
    const fibers=node(p);for(let i=0;i<34;i++)rod(fibers,[.56*Math.sin(i*2.4),.06,.29*Math.cos(i)],[.56*Math.sin(i*2.4)+.10,.062,.29*Math.cos(i)+.025],.008,c.light);
    mechanism(p,f=>{const fold=v==="fold"?segment(f):0,t=segment(f,.4,1);
      for(let i=0;i<=16;i++)for(let j=0;j<=6;j++)verts.setXYZ(i*7+j,(i/16-.5)*1.45*Math.sqrt(1-.64*fold*fold),.15+(i%2)*.072*fold-(v==="flat"?.095*Math.sin(i*Math.PI/16)*segment(f):0),(j/6-.5)*.75);
      verts.needsUpdate=true;sheet.geometry.computeVertexNormals();fibers.visible=v==="reuse"&&t<1;sheet.visible=v!=="reuse"||t>0;
      if(v==="reuse")sheet.scale.set(1,.3+t*.7,.1+t*.9);evidence(p,{fold,fibers:fibers.visible});});
  },
  hourglass(p){
    const pivot=node(p,0,.64,0),body=node(pivot,0,-.64);apparatus.hourglass(body,"");
    // Retain the original transparent glass and turn the complete frame around its centre.
    const chamber=body.children.at(-1)!;
    const [upper,lower]=[chamber.children.at(-1)!,chamber.children.at(-2)!];
    const stream=link(chamber,.011,c.light);
    mechanism(p,f=>{const t=segment(f,.33,1);pivot.rotation.z=Math.PI*(1-segment(f,0,.30));
      upper.scale.y=1-t;upper.position.y=.56*t;lower.scale.y=t;upper.visible=t<1;lower.visible=t>0;
      connect(stream,[0,.54,0],[0,.06+.15*t,0]);stream.visible=f>.32&&f<.98;
      evidence(p,{upperSand:1-t,lowerSand:t});});
  },
  magnet(p,v){
    const bar=(g:T.Group)=>{for(const s of [-1,1]){box(g,s*.245,0,0,.49,.18,.25,s<0?c.red:c.blue);
      label(g,s<0?"N":"S",.16,.11,s*.26,0,.129);}};
    const held=node(p),free=node(p);bar(held);bar(free);
    const clips=Array.from({length:5},()=>{const clip=paperclip(p);clip.scale.setScalar(.23);return clip;});
    mechanism(p,f=>{const pair=v==="attract"||v==="repel",toward=segment(f,0,.43),response=segment(f,.39,.91);
      free.visible=pair;
      held.position.set(pair?-.90+.38*toward:0,pair?.20:.58-.34*toward+.36*segment(f,.56,.95),0);
      free.position.set(.91+(v==="repel"?.39:-.44)*response,.20,0);free.rotation.y=v==="repel"?Math.PI:0;
      const n=v==="middle"?1:5,x=v==="left"?-.38:v==="right"?.38:0;
      clips.forEach((o,i)=>{o.visible=!pair;const caught=i<n&&f>=.42;
        o.position.set(x+(i-2)*.043,caught?held.position.y-.14-(i%2)*.014:.065,.015+(i%2)*.027);});
      evidence(p,{attracted:!pair&&f>=.42?n:0,gap:pair?free.position.x-held.position.x-.98:0});});
  },
  coil(p){
    box(p,0,.05,0,1.62,.10,.73,c.wood);const core=node(p,0,.68,0);rod(core,[0,-.22,0],[0,.24,0],.087,c.metal);
    const turns:P[]=Array.from({length:181},(_,i)=>[.114*Math.cos(i*tau/15),-.15+i*.002,.114*Math.sin(i*tau/15)]);tube(core,turns,.020,"#b8734b");
    const cell=node(p,-.53,.21,0);rod(cell,[-.16,0,0],[.16,0,0],.082,c.green);
    tube(p,[[-.69,.22,0],[-.75,.16,-.16],[0,.16,-.18],[.11,.53,0]],.016,c.dark);
    const lever=node(p,-.39,.17,.17);rod(lever,[0,0,0],[.24,0,0],.025,c.brass);
    tube(p,[[-.37,.21,0],[-.42,.17,.09],[-.39,.17,.17]],.014,c.red);
    tube(p,[[-.15,.17,.17],[.21,.16,.21],[.12,.89,0]],.016,c.red);
    const washers=Array.from({length:3},(_,i)=>ring(p,[0,.14+i*.034,0],.089,.02,c.metal,true));
    mechanism(p,(f,q)=>{const on=q.state==="on",drive=on?segment(f,0,.34):1-segment(f,0,.22);
      lever.rotation.z=.73*(1-drive);
      const lift=on?segment(f,.34,.84):1-segment(f,.04,.55);
      washers.forEach((w,i)=>w.position.y=.14+i*.034+.234*lift);
      evidence(p,{powered:drive===1,drive,lift,washerHeight:washers[0].position.y});});
  },
  ramp(p,v){
    const rough=v==="rough",track=box(p,0,.045,0,2.65,.09,.56,c.wood);
    if(rough)for(let i=0;i<21;i++)box(track,-1.20+i*.12,.053,0,.025,.015,.52,c.dark);
    const car=node(p);box(car,0,.22,0,.42,.13,.29,c.green);
    const wheels=[-.14,.14].flatMap(x=>[-.16,.16].map(z=>{const o=cyl(car,x,.14,z,.071,.071,.046,c.dark);o.rotation.x=Math.PI/2;return o;}));
    mechanism(p,f=>{const travel=(rough?1.02:1.94)*(1-(1-f)**2);car.position.set(-1.03+travel,.02,0);
      wheels.forEach(w=>w.rotation.y=travel/.071);evidence(p,{travel});});
  },
  dandelion(p,v){const seed=node(p);plants.dandelion(seed,v);
    mechanism(p,f=>{const travel=.96*segment(f);seed.position.set(-.48+travel,.15+.16*Math.sin(f*Math.PI),0);seed.rotation.z=-.24*Math.sin(f*Math.PI);evidence(p,{travel});});},
  saline(p,v){
    glassWall(p,.42,.78);const water=liquid(p,.38,1);
    const grains=Array.from({length:26},(_,i)=>box(p,.055*Math.sqrt(i)*Math.cos(i*2.4),.09,.055*Math.sqrt(i)*Math.sin(i*2.4),.052,.043,.046,c.paper));
    mechanism(p,f=>{const t=v==="crystals"?segment(f):0;level(water,.51*(1-t));
      grains.forEach((g,i)=>{const k=segment(t,.35+i*.012,1);g.visible=k>0;g.scale.setScalar(k);});
      evidence(p,{waterLevel:.51*(1-t),crystals:grains.filter(g=>g.visible).length});});
  },
  hydro(p,v){
    box(p,0,.07,0,2.15,.14,.82,c.wood);const wheel=node(p,-.42,.56,0);
    ring(wheel,[0,0,0],.34,.028,c.wood);for(let i=0;i<8;i++){const b=box(wheel,0,0,0,.37,.055,.21,c.light);
      const a=i*tau/8;b.position.set(.20*Math.cos(a),.20*Math.sin(a),0);b.rotation.z=a;}
    const nozzle=node(p,-.76,.94,0);rod(nozzle,[-.25,.13,0],[0,0,0],.073,c.metal);
    const drops=Array.from({length:12},()=>oval(p,[0,0,0],[.029,.045,.031],c.blue));
    const rotor=node(p,.42,.56,0);cyl(rotor,0,0,0,.16,.16,.34,c.metal).rotation.x=Math.PI/2;
    box(rotor,0,0,.18,.25,.035,.025,c.red);tube(p,[[-.42,.66,.12],[.42,.66,.12],[.42,.46,.12],[-.42,.46,.12],[-.42,.66,.12]],.015,c.dark);
    const lamp=oval(p,[.84,.39,0],[.09,.12,.09],c.paper),color=mat(c.paper).clone();lamp.material=color;
    mechanism(p,f=>{const run=segment(f,.16,1);wheel.rotation.z=f<=.16?0:run*tau*1.7;rotor.rotation.z=wheel.rotation.z*2;
      drops.forEach((d,i)=>{const t=(f*2+i/12)%1;d.visible=f>i*.011;d.position.set(-.76+.34*t,.94-.79*t*t,0);});
      const powered=v==="output"&&f>.35;color.emissive.set(powered?"#e6a33e":"#000");evidence(p,{turns:run*1.7,powered});});
  },
  foodchain(p,v){
    const specimens=[plants.grass,animals.rabbit,animals.fox];specimens.forEach((build,i)=>{const g=node(p,(i-1)*.91);g.scale.setScalar(.46);build(g,"");});
    const arrows=[-.46,.46].map(x=>{const g=node(p,x,.31,.33);rod(g,[-.18,0,0],[.15,0,0],.018,c.amber);
      for(const s of [-1,1])rod(g,[.15,0,0],[.055,s*.065,0],.018,c.amber);return g;});
    mechanism(p,f=>{arrows[0].scale.x=v==="next"?1:segment(f);arrows[1].scale.x=v==="next"?segment(f):0;
      evidence(p,{links:v==="next"&&f===1?2:f>0?1:0});});
  },
  freezing(p,v){
    glassWall(p,.42,.81);const water=liquid(p,.38,1),ice=liquid(p,.38,1);ice.material=mat("#b5d5df");
    const front=ring(p,[0,.57,0],.37,.011,"#ebf5f5",true);
    mechanism(p,f=>{const solid=v==="ice"?segment(f,.12,.95):0;
      level(ice,.52*solid);level(water,.52*(1-solid),.05+.52*solid);
      front.visible=solid>0&&solid<1;front.position.y=.05+.52*solid;evidence(p,{solidFraction:solid,liquidFraction:1-solid});});
  },
  egg(p,v){
    const shell=node(p);animals.egg(shell,v);
    const chick=node(p,.04,.19,.10);chick.scale.setScalar(.48);animals.chick(chick,"");
    const crack=node(shell);tube(crack,[[-.22,.43,.21],[-.14,.50,.27],[-.04,.42,.30],[.05,.52,.31],[.16,.44,.27],[.24,.50,.20]],.009,c.dark);
    mechanism(p,f=>{const h=segment(f,.48,.94);crack.visible=f>.28;shell.rotation.z=-.42*h;
      shell.position.x=-.32*h;chick.visible=h>.01;chick.position.set(.04+.25*h,.13+.12*h,.09);evidence(p,{hatched:f>=.94});});
  },
  sugar(p,v){
    if(v!=="crushed"){plants.sugar(p,v);return;}
    const cube=box(p,0,.18,0,.36,.36,.36,c.paper);
    const grains=Array.from({length:26},(_,i)=>box(p,0,.046,0,.061,.070,.059,i%2?c.paper:"#e9dfc9"));
    mechanism(p,f=>{const t=segment(f,.31,.91);cube.visible=t<.45;cube.scale.y=1-.72*t;cube.position.y=.18*cube.scale.y;
      grains.forEach((g,i)=>{const r=.076*Math.sqrt(i)*t;g.visible=t>.12;g.position.set(r*Math.cos(i*2.4),.043+.06*(1-t),r*Math.sin(i*2.4));});
      evidence(p,{fragments:grains.filter(g=>g.visible).length});});
  },
  animalSense(p,v){
    const rabbit=v==="ear";animals[rabbit?"rabbit":"cat"](p,"");
    const body=p.children[0],head=body.children.find(o=>o instanceof T.Group&&o.position.y>.9)!;
    if(rabbit){
      const ears=head.children.filter(o=>o.position.y>.35&&o.scale.y>.25),pivots=[-1,1].map(s=>node(head,-.09,.19,s*.20));
      ears.forEach(o=>pivots[Number(o.position.z>0)].attach(o));
      mechanism(p,f=>{pivots.forEach(o=>o.rotation.x=.46*segment(f));evidence(p,{earAngle:pivots[0].rotation.x});});
    }else{
      const stem=rod(head,[.43,-.21,.39],[.43,.12,.39],.014,c.wood);
      mechanism(p,f=>{stem.position.z=.39+.27*(1-segment(f));evidence(p,{whiskerContact:f===1});});
    }
  },
  soilGrains(p,v){
    const particles=Array.from({length:45},(_,i)=>oval(p,[0,0,0],[.046,.037,.041],i%3?"#ac8862":"#806650"));
    mechanism(p,f=>{const wet=v==="clay",t=wet?segment(f):0;
      particles.forEach((g,i)=>{const a=i*2.4,r=.080*Math.sqrt(i);
        g.position.set(r*Math.cos(a)*(1-.63*t),.045+t*(.045+.13*(1-i/45)),r*Math.sin(a)*(1-.63*t));});
      evidence(p,{clumped:wet&&f===1});});
  },
  soilSlope(p,v){
    earth.terrain(p,v);const cover=v==="forest";
    const rain=Array.from({length:12},(_,i)=>oval(p,[(i%6-2.5)*.31,.93,(i<6?-.25:.25)],[.014,.034,.014],c.blue));
    const silt=Array.from({length:12},()=>oval(p,[0,0,0],[.023,.023,.027],c.soil));
    mechanism(p,f=>{rain.forEach((d,i)=>{d.visible=f>0&&f<.72;d.position.y=.96-.56*((f*3+i/12)%1);});
      silt.forEach((g,i)=>{const moving=!cover||i<2,t=moving?segment(f,.21,.94):0;
        g.position.set(-.70+i*.025+1.31*t,.53-.32*t,.15+.04*Math.sin(i+3*t));});
      evidence(p,{transported:f===1?(cover?2:12):0});});
  },
  lungJar(p,v){
    life.lungJar(p,v);
    const beads=Array.from({length:6},()=>oval(p,[0,0,0],[.018,.026,.018],c.blue));
    mechanism(beads[0],(f,q)=>{const inhale=q.state==="in";
      beads.forEach((m,i)=>{const u=clamp(f*1.4-(i%3)*.18),t=inhale?u:1-u;
        m.visible=f>0&&f<1;m.position.set((i<3?-1:1)*.21*segment(t,.43,1),1.41-.74*t,.05);});});
  },
  phone(p,v){
    for(const s of [-1,1]){const cup=node(p,s*.75,.52,0);cup.rotation.z=-s*Math.PI/2;glassWall(cup,.27,.36);}
    const points=Array.from({length:35},(_,i)=>new T.Vector3(-.71+i*1.42/34,.52,0));
    const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:c.dark}));p.add(line);
    const receiver=ring(p,[.72,.52,0],.14,.013,c.amber);receiver.rotation.y=Math.PI/2;
    mechanism(p,f=>{const tauWave=v==="taut"?1:.17,t=f*1.26,verts=line.geometry.getAttribute("position");
      for(let i=0;i<verts.count;i++){const u=i/(verts.count-1),lag=t-u,signal=lag<0||lag>.27?0:Math.sin(lag/.27*tau)*Math.sin(Math.PI*lag/.27);
        verts.setY(i,.52-(v==="slack"?.27*Math.sin(Math.PI*u):0)+signal*.10*(1-(1-tauWave)*u));}
      verts.needsUpdate=true;receiver.visible=f>.79;receiver.scale.setScalar(.15+tauWave*.93*segment(f,.79,.97));
      evidence(p,{signalAtReceiver:f>.79?tauWave:0});});
  },
  coldcup(p,v){
    const cup=cyl(p,0,.42,0,.42,.39,.78,c.metal);ring(p,[0,.82,0],.414,.014,c.metal,true);
    const drops=Array.from({length:18},(_,i)=>{const a=-1.38+(i%6)*.54;
      return oval(p,[.415*Math.sin(a),.24+Math.floor(i/6)*.19,.415*Math.cos(a)],[.035,.04,.024],c.water);});
    const source=label(p,"空气中的水蒸气",.72,.13,0,.92,0);
    mechanism(p,f=>{cup.visible=true;source.visible=v==="dew";drops.forEach((d,i)=>{const k=v==="dew"?segment(f,(i%4)*.08,1):0;
      d.visible=k>.001;d.scale.set(.042*k,.054*k,.028*k);});evidence(p,{droplets:drops.filter(d=>d.visible).length});});
  },
  syringe(p){
    const tubeBody=node(p);tubeBody.rotation.z=-.32;const barrel=node(tubeBody);glassWall(barrel,.18,.82);
    const seal=cyl(barrel,0,.04,0,.09,.09,.08,c.dark),fluid=liquid(barrel,.154,1);
    const plunger=node(barrel);cyl(plunger,0,0,0,.155,.155,.065,c.dark);rod(plunger,[0,.03,0],[0,.56,0],.037,c.light);cyl(plunger,0,.57,0,.16,.16,.03,c.wood);
    mechanism(p,(f,q)=>{const volume=mix(20,q.value??(q.state==="air"?14:19.9),segment(f)),h=volume*.03;
      plunger.position.y=.09+h;level(fluid,h,.08);fluid.visible=q.state==="water";seal.visible=true;evidence(p,{volume,plunger:h});});
  },
  crank(p,v){technology.crank(p,v);
    const shared=p.userData.schoolDraw;
    const mark=label(p,"发电时灯亮",.66,.12,.66,.19,.26);
    mechanism(p,(f,q,seconds)=>{shared(f,q,seconds);mark.visible=q.state==="on"&&f>.30;
      if(q.state==="on"&&f===1){shared(0,q,seconds);evidence(p,{turns:1,powered:false});}});
  },
  viewlight(p,v){
    const source=node(p,-.76,.10,0);source.scale.setScalar(.38);technology.bulb(source,"on");
    box(p,0,.29,0,.22,.26,.22,c.blue);
    const eye=node(p,.80,.43,0);oval(eye,[0,0,0],[.13,.095,.10],c.paper);oval(eye,[-.065,0,.074],[.051,.052,.024],c.dark);
    const screen=box(p,.40,.43,0,.055,.50,.46,c.wood),ray=link(p,.015,c.amber);
    rod(p,[-.75,.33,.04],[-.09,.35,.05],.014,c.amber);
    mechanism(p,f=>{screen.position.z=(v==="block"?1-segment(f):segment(f))*.52;const open=screen.position.z>.23;
      connect(ray,[.08,.35,.05],[open?.76:.37,open?.43:.38,.055]);evidence(p,{eyeReached:open,screenOffset:screen.position.z});});
  },
  soil(p,v){life.soil(p,v);const layer=box(p,0,.31,0,1.34,.09,.85,"#947451");
    mechanism(layer,f=>{layer.position.x=-.98*segment(f);layer.visible=f<1;evidence(layer,{opened:f});});},
  tray(p,v){materials.tray(p,v);for(let i=0;i<4;i++)ring(p,[-.36+i*.23,.13,.04],.072,.014,c.metal,true);},
  drawer(p){materials.drawer(p,"");const goods=Array.from({length:4},(_,i)=>ring(p,[(i-1.5)*.14,.61,.22],.054,.014,c.metal,true));
    mechanism(p,f=>{const t=segment(f,.35,1);goods.forEach(g=>{g.position.y=.61-.18*t;g.position.z=.22+.54*t;});});},
  branch(p,v){plants.branch(p,v);const point=ring(p,[-.21,.68,.10],.15,.014,c.amber);
    mechanism(point,f=>{point.scale.setScalar(1.22-.22*segment(f));});},
  leaves(p,v){
    for(const [i,k] of ["smooth","tooth"].entries()){const g=node(p,(i-.5)*1.18);plants.leaf(g,k);
      mechanism(g,f=>{g.scale.setScalar(.70+(v===k?.20*segment(f):0));});}
  },
  compassroute(p,v){const flag=node(p,-.79,0);flag.scale.setScalar(.48);materials.flag(flag,"");
    const dial=node(p,.57);dial.scale.setScalar(.65);apparatus.compass(dial,"east");
    const route=link(p,.021,c.amber);mechanism(p,f=>{const t=v==="east"?segment(f):0;
      connect(route,[-.73,.08,.29],[mix(-.73,.67,t),.08,.29]);evidence(p,{eastward:t});});},
  umbrella(p,v){materials.umbrella(p,v);const drops=Array.from({length:14},(_,i)=>oval(p,[(i%7-3)*.265,1.53,(Math.floor(i/7)-.5)*.28],[.013,.04,.014],c.blue));
    mechanism(p,f=>{drops.forEach((d,i)=>{const under=Math.abs(d.position.x)<.65,stop=under?1.15-.22*(d.position.x/.65)**2:.054;
      d.position.y=mix(1.49+(i%3)*.08,stop,segment(f,(i%4)*.06,1));});evidence(p,{sheltered:true});});},
  passage(p,v){earth.terrain(p,v);const track=node(p);for(let i=0;i<9;i++)oval(track,[-.47+i*.12,.46,Math.sin(i)*.035],[.042,.010,.024],c.amber);
    mechanism(track,f=>{track.children.forEach((g,i)=>g.visible=v==="passage"&&f>i/10);});},
  window(p,v){life.window(p,v);const rays=Array.from({length:3},(_,i)=>link(p,.014,i%2?c.amber:c.blue));
    mechanism(p,(f,q)=>{const ventilation=q.lesson==="g3a-16";rays.forEach((r,i)=>{const t=segment(f,i*.08,1);
      const y=.38+i*.18;connect(r,[-.36+i*.22,y,-.58],[-.36+i*.22,y+(ventilation?.07*t:0),-.58+1.20*t]);});});},
  wall(p,v){materials.wall(p,v);const ray=link(p,.017,c.amber);mechanism(p,f=>connect(ray,[0,.44,.65],[0,.44,.65-.56*segment(f)]));},
  crystalLeaf(p,v){plants.leaf(p,"");const drops=Array.from({length:10},(_,i)=>oval(p,[-.32+i*.075,.28+i*.019,.11*Math.cos(i)],[.048,.042,.038],c.water));
    mechanism(p,f=>drops.forEach((d,i)=>{const k=segment(f,i%3*.08,1);d.visible=v==="dew"&&k>0;d.scale.set(.045*k,.038*k,.04*k);}));},
  focuswater(p,v){const sample=node(p,-.63);sample.scale.setScalar(.65);apparatus.glass(sample,"water");const region=ring(p,[-.62,.31,.22],.08,.013,c.amber);
    const field=node(p,.37,.04,0);field.scale.setScalar(.79);renjiao.micropond(field,"");ring(field,[0,.04,0],.68,.019,c.dark,true);
    mechanism(p,f=>{region.visible=true;field.visible=v==="large"&&f>.15;});},
  solarTube(p,v){technology.solarTube(p,v);const hot=ring(p,[0,.54,.31],.16,.014,c.amber);mechanism(hot,f=>{hot.visible=f>.25;});},
  solarDish(p,v){technology.solarDish(p,v);const receiver=oval(p,[.14,.99,0],[.07,.08,.07],c.dark);
    const rays=[-.35,0,.35].map(x=>rod(p,[x,.75,0],[.14,.99,0],.009,c.amber));
    mechanism(receiver,f=>{rays.forEach(r=>r.visible=f>.3);});},
  bell(p,v){const bell=node(p);materials.bell(bell,v);const striker=node(p);rod(striker,[.28,.14,0],[.48,.32,0],.024,c.wood);
    mechanism(p,(f,q)=>{const struck=q.lesson==="g4a-17";striker.visible=struck;striker.rotation.z=struck?.48*Math.sin(Math.PI*segment(f,0,.4)):0;
      bell.rotation.z=struck&&f>.19?.13*Math.sin((f-.19)*23)*Math.exp(-5*(f-.19))*(1-f):0;});}
};
