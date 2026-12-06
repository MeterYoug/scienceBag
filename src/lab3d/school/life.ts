import {c,node,box,oval,cyl,rod,tube,pan,glassWall,ring,mat,T,mechanism,segment,evidence,liquid,level,tau,type P,type Library} from "./kit";
import {plants} from "./plants";
import {animals} from "./animals";
function trunk(p:T.Group,v:string){
  tube(p,[[0,1.34,0],[0,1.09,0],[0,.94,0]],.074,"#ba967f");for(let i=0;i<6;i++)ring(p,[0,1.02+i*.05,0],.079,.009,c.paper,true);
  const lungs:T.Object3D[]=[],beads:T.Object3D[]=[],sacs=node(p);
  for(const side of [-1,1]){
    const l=oval(p,[side*.31,.61,0],[.26,.46,.17],"#cb9487");l.rotation.z=-side*.14;lungs.push(l);
    tube(p,[[0,.94,.10],[side*.15,.85,.15],[side*.28,.61,.16]],.042,"#b47c68");
    for(let i=0;i<4;i++)tube(p,[[side*.22,.74,.16],[side*.31,.61-i*.045,.17],[side*(.42-i*.02),.57-i*.084,.14]],.017,"#9f7060");
    for(let i=0;i<3;i++)beads.push(oval(p,[0,1.2,.18],[.024,.032,.022],c.blue));
  }
  for(let i=0;i<15;i++)oval(sacs,[.46+.09*Math.sin(i*2.4),.39+.09*Math.cos(i*1.6),.18],[.042,.046,.04],"#d7a297");
  mechanism(p,(f,q)=>{const k=q.state||v,rate=q.value??(k==="fast"?30:k==="recover"?21:18),timed=["rest","fast","recover"].includes(k);
    const cycles=rate/6,angle=cycles*f*tau;
    const inflation=timed?(1-Math.cos(angle))/2:k==="out"?1-segment(f):segment(f);
    lungs.forEach(l=>{l.scale.set(.23+.09*inflation,.41+.08*inflation,.15+.06*inflation);l.position.y=.66-.04*inflation;});
    const incoming=timed?Math.sin(angle)>=0:k!=="out",end=k==="trachea"?.37:k==="branch"?.71:1;
    beads.forEach((m,i)=>{const u=(incoming?1:-1)*(timed?cycles*f:f)+(i%3)/3;
      const travel=((u%1+1)%1)*end;m.position.set((i<3?-1:1)*.38*segment(travel,.36,1),1.32-.87*travel,.21);});
    sacs.visible=k==="alveoli";evidence(p,{breathsPerMinute:rate,elapsed:f*10,breaths:Math.floor(cycles*f),inflation,airflow:incoming?"吸入":"呼出"});
  },true);
}
function anatomy(p:T.Group,v:string){
  if(v==="eye"){oval(p,[0,.28,0],[.34,.27,.27],c.paper);oval(p,[.05,.29,.245],[.135,.14,.049],c.blue);oval(p,[.05,.29,.29],[.054,.065,.016],c.dark);return;}
  if(v==="nose"){const n=oval(p,[0,.39,0],[.16,.31,.20],"#ceab92");n.rotation.x=.28;for(const side of [-1,1]){
    oval(p,[side*.14,.24,.11],[.14,.11,.12],"#ceab92");oval(p,[side*.14,.19,.21],[.056,.033,.02],"#735950");
    const air=oval(p,[0,0,0],[.025,.028,.023],c.blue);mechanism(air,f=>{air.position.set(side*.14,.14+.12*f,.34-.16*f);});}return;}
  if(v==="heart"){const heart=oval(p,[0,.49,0],[.28,.38,.19],"#aa675d");heart.rotation.z=-.36;
    for(const side of [-1,1]){tube(p,[[side*.12,.65,0],[side*.15,.83,0],[side*.09,.94,0]],.058,side<0?c.blue:c.red);
      const blood=oval(p,[0,0,.057],[.031,.041,.030],side<0?c.blue:c.red);mechanism(blood,f=>{const t=side<0?1-f:f;blood.position.set(side*(.12+.025*Math.sin(t*Math.PI)),.64+.30*t,.052);});}
    mechanism(p,f=>{const beat=Math.sin(f*tau)**2;heart.scale.set(.28-.04*beat,.38-.045*beat,.19-.025*beat);});return;}
  const gut=new T.CatmullRomCurve3(Array.from({length:57},(_,i)=>{const t=i/56;return new T.Vector3(Math.sin(t*Math.PI*7)*.27,.66-t*.39,.09);}));
  const colon=new T.CatmullRomCurve3([[-.35,.22],[-.37,.65],[-.26,.78],[.27,.78],[.37,.65],[.33,.30],[.10,.17],[.06,.06]].map(([x,y])=>new T.Vector3(x,y,.14)));
  tube(p,[[.06,1.61,0],[.05,1.40,0],[.04,1.19,0]],.056,"#b38b7a");const stomach=oval(p,[-.07,1.05,0],[.26,.20,.12],"#ce9487");
  tube(p,[[-.02,.91,0],[.17,.86,0],[.08,.7,.07]],.05,"#ce9487");
  tube(p,gut.getPoints(56).map(v=>v.toArray() as P),.040,"#c68979");tube(p,colon.getPoints(26).map(v=>v.toArray() as P),.063,"#be9789");
  const food=oval(p,[0,1.6,.14],[.048,.055,.041],c.amber);
  mechanism(p,(f,q)=>{const k=q.state;
    if(k==="intestine"||k==="colon"){(k==="colon"?colon:gut).getPointAt(f,food.position);food.position.z+=.065;}
    else if(k==="stomach"){food.position.set(-.06+.11*Math.sin(f*tau*2),1.17-.22*f,.138);}
    else food.position.set(.06,1.59-.39*f,.068);
    stomach.scale.x=.26-(k==="stomach"?.046*Math.sin(tau*2*f)**2:0);evidence(p,{organ:k,foodHeight:food.position.y});},true);
}
export const life:Library={
  lungs:trunk,organ:anatomy,
  lungJar:p=>{glassWall(p,.52,1.22);cyl(p,0,1.22,0,.52,.52,.058,c.light);rod(p,[0,1.43,0],[0,.90,0],.036,c.metal);
    const sacs=[-1,1].map(side=>{rod(p,[0,.91,0],[side*.21,.77,0],.028,c.metal);return oval(p,[side*.21,.58,0],[.16,.22,.14],"#c58878");});
    const film=oval(p,[0,.055,0],[.51,.06,.51],c.blue),handle=rod(p,[0,.02,0],[0,-.12,0],.037,c.dark);
    mechanism(p,(f,q)=>{const inhale=q.state==="in"?segment(f):1-segment(f);
      film.position.y=.075-.11*inhale;film.scale.y=.042+.069*inhale;handle.position.y=-.04-.15*inhale;
      sacs.forEach(l=>{l.scale.set(.11+.09*inhale,.16+.09*inhale,.10+.066*inhale);l.position.y=.76-l.scale.y;});
      evidence(p,{diaphragm:film.position.y,balloon:sacs[0].scale.y});},true);},
  mouth:p=>{const jaw=node(p),tongue=oval(p,[0,.32,.06],[.28,.105,.29],"#bf8581");
    oval(p,[0,.22,0],[.49,.11,.38],"#c58e80");oval(jaw,[0,.78,0],[.47,.086,.37],"#c58e80");
    for(let i=0;i<12;i++){const a=i/11*Math.PI*1.48-.24*Math.PI,x=.43*Math.cos(a),z=.35*Math.sin(a);
      box(p,x,.38,z,.108,.147,.105,c.paper,.032);box(jaw,x,.68,z,.103,.127,.103,c.paper,.032);}
    const morsels=Array.from({length:3},()=>oval(p,[0,.47,.2],[.06,.045,.06],c.amber));
    mechanism(p,(f,q)=>{const chew=Math.sin(f*Math.PI*(q.state==="molar"?3:1))**2;jaw.position.y=-.16*chew;
      tongue.position.z=.06-(q.state==="tongue"?.17*segment(f):0);
      morsels.forEach((o,i)=>{o.position.set((i-1)*.07*segment(f)+(q.state==="molar"?.32:0),.46,.25-(q.state==="tongue"?.32*segment(f):0));o.scale.y=.045-.029*chew;});},true);},
  soil:(p,v)=>{box(p,0,.14,0,1.32,.27,.83,c.soil,.075);if(v!=="dry"){for(let i=0;i<4;i++)plants.leaf(node(p,-.45+i*.23,.25,.21*Math.sin(i)),"");}if(v==="worm"){const g=node(p,0,.27,0);g.scale.setScalar(.43);animals.worm(g,"");}},
  habitat:(p,v)=>{box(p,0,.075,0,1.40,.15,.86,c.wood);for(const s of [-1,1]){const m=box(p,s*.68,.42,0,.028,.70,.84,"#aabdb5");m.material=mat("#b4c7be").clone();m.material.transparent=true;m.material.opacity=.19;
    for(const z of [-.40,.40])rod(p,[s*.67,.10,z],[s*.67,.81,z],.018,c.metal);}
    box(p,0,.80,0,1.38,.06,.86,v==="closed"?c.wood:c.light);if(v!=="closed")for(let i=0;i<10;i++)oval(p,[(i%5-2)*.20,.833,(Math.floor(i/5)-.5)*.31],[.045,.007,.045],c.dark);
    box(p,0,.19,0,1.26,.10,.75,v==="flood"?c.water:c.soil);const leaf=node(p,-.20,.25);leaf.scale.setScalar(.43);plants.leaf(leaf,"");},
  birdhouse:p=>{box(p,0,.49,0,.67,.77,.55,c.wood);for(const s of [-1,1])box(p,s*.215,.95,0,.54,.066,.68,c.green).rotation.z=-s*.50;
    oval(p,[0,.64,.283],[.119,.119,.013],c.dark);rod(p,[0,.43,.27],[0,.43,.47],.023,c.wood);},
  house:p=>{box(p,0,.32,0,1.06,.61,.65,c.light);for(const s of [-1,1])box(p,s*.28,.74,0,.66,.08,.79,"#9e7868").rotation.z=-s*.49;box(p,-.21,.24,.33,.23,.43,.025,c.wood);box(p,.25,.38,.33,.26,.22,.025,c.glass);},
  tap:p=>{pan(p,.54);tube(p,[[-.35,.06,-.16],[-.35,.67,-.16],[-.28,.77,-.15],[0,.77,0],[.07,.65,.04]],.067,c.metal);
    const handle=node(p,-.35,.74,-.16);rod(handle,[-.10,0,0],[.10,0,0],.034,c.blue);
    const stream=rod(p,[.07,.63,.04],[.07,.12,.04],.025,c.water),water=liquid(p,.36,1);
    mechanism(p,(f,q)=>{const full=Math.max(1.2,...q.readings??[]),stop=q.state==="off"?(q.value??0)/full:1,on=f<stop;
      const amount=Math.min(f,stop)*full;handle.rotation.y=on?0:Math.PI/2;stream.visible=on;level(water,.12*amount/full,.057);
      evidence(p,{volume:amount,flow:on});},true);},
  soap:p=>box(p,0,.14,0,.67,.22,.40,"#cfb78d",.092),
  window:(p,v)=>{for(const x of [-.52,.52])box(p,x,.57,0,.07,1.12,.085,c.wood);for(const y of [.05,1.09])box(p,0,y,0,1.1,.07,.085,c.wood);for(const s of [-1,1]){const hinge=node(p,s*.50,.57,0);hinge.rotation.y=s*(v==="open"?.82:0);const a=box(hinge,-s*.23,0,0,.46,.95,.027,"#b6cfcc");a.material=mat("#b6cfcc").clone();a.material.transparent=true;a.material.opacity=.32;box(hinge,-s*.23,0,0,.46,.033,.055,c.wood);}},
  stethoscope:p=>{tube(p,[[-.34,1.10,0],[-.34,.82,0],[-.14,.59,0],[.06,.58,0],[.29,.82,0],[.27,1.08,0]],.030,c.metal);tube(p,[[-.04,.59,0],[-.08,.23,0],[.23,.09,0],[.49,.23,.05]],.039,c.dark);oval(p,[.51,.25,.07],[.12,.055,.12],c.metal);},
};
