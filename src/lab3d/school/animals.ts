import {T,c,tau,node,oval,rod,tube,shape,pan,mechanism,segment,mix,type Library} from "./kit";
import {bird,butterfly,carp,frog,snail,pupil,sculpt,rabbitFur} from "../specimens";

function eyes(p:T.Object3D,x:number,y:number,z:number,r=.048){
  for(const s of [-1,1]){oval(p,[x,y,s*z],[r,r*1.1,r*.62],"#282820");oval(p,[x+.014,y+.018,s*(z+r*.5)],[r*.23,r*.23,r*.12],"#fff9dd");}
}
function mammal(p:T.Group,v:string,k:string){
  const bear=["panda","bear"].includes(k),rodent=["mouse","hamster","hedgehog"].includes(k),giraffe=k==="giraffe",monkey=k==="monkey",bunny=k==="rabbit",cat=k==="cat"||k==="tiger",fox=k==="fox";
  const fur=({panda:"#eee8d8",bear:"#70503a",rabbit:"#e9dfc9",giraffe:"#d9ad60",monkey:"#d99d4f",fox:"#bc6940",cat:"#ac9272",tiger:"#db964e",mouse:"#a79886",hamster:"#c7a77e",hedgehog:"#846c52"} as Record<string,string>)[k];
  const dark=k==="panda"?"#343533":k==="giraffe"?"#93683d":"#76604d";
  const body=node(p);body.rotation.y=-.44;body.scale.setScalar(v==="young"?.85:1);
  const coat=(color:string)=>{const m=rabbitFur().clone();m.color.set(color);return m;};
  const coatMat=coat(fur),darkMat=coat(dark);
  const belly=rodent?.38:giraffe?1.25:.68;
  const torso=node(body,-.10,belly,0);
  torso.scale.set(rodent?.75:1,rodent?.68:giraffe?.84:1,rodent?.80:.98);
  sculpt(torso,[[-.74,0,.044,.055],[-.63,.025,.31,.30],[-.40,.03,.44,.38],[-.08,.015,.42,.36],[.23,.035,.40,.33],[.40,.085,.365,.29],[.57,.14,.24,.22],[.64,.16,.09,.10]],coatMat);
  if(k==="panda")sculpt(torso,[[.12,.032,.416,.349],[.20,.042,.417,.351],[.31,.062,.407,.335],[.40,.085,.374,.305],[.47,.110,.334,.278]],darkMat);
  for(const s of [-1,1])for(const e of [-1,1]){
    const x=e*(rodent?.28:.46)-.12,z=s*(rodent?.18:.24);
    const legColor=k==="panda"?dark:fur;
    const kneeX=x+(e<0?.13:-.035),ankleX=x+(e<0?-.045:.008),thick=bear?.17:giraffe?.078:rodent?.079:.12;
    oval(body,[x,belly*.78,z],[thick*1.15,belly*.38,thick],legColor).rotation.z=e<0?.21:-.08;
    tube(body,[[x,belly*.77,z],[kneeX,belly*.49,z],[ankleX,.15,z],[ankleX+.035,.10,z]],thick*.63,legColor);
    if(bear)for(let toe=0;toe<4;toe++)oval(body,[ankleX+.142,.078,z+(toe-1.5)*.039],[.036,.023,.014],"#7d7568");
    oval(body,[x+.045,.10,z],[giraffe?.10:.16,.084,.089],giraffe||k==="panda"?dark:fur);
  }
  const head=node(body,giraffe?.74:rodent?.37:.55,giraffe?2.42:rodent?.50:1,0);
  if(giraffe){const neck=node(body,.28,1.31,0);rod(neck,[0,0,0],[.43,1.09,0],.22,fur,.125);
    const start=head.position.clone();mechanism(body,f=>{neck.rotation.z=-.17*Math.sin(f*Math.PI);const d=new T.Vector3(.43,1.09,0).applyQuaternion(neck.quaternion);
      head.position.set(start.x+d.x-.43,start.y+d.y-1.09,0);});}
  if(v==="drink"||v==="groom"||v==="sleep"){head.position.y-=v==="drink"?.39:.16;head.rotation.z=-.36;}
  oval(head,[0,0,0],[giraffe?.23:rodent?.23:.34,rodent?.19:.29,rodent?.18:.27],fur);
  oval(head,[.23,-.08,0],[fox||giraffe?.29:.19,.134,.176],monkey?"#a7afab":fur);
  oval(head,[fox||giraffe?.49:.39,-.058,0],[.057,.047,.08],dark);
  for(const s of [-1,1]){
    if(k==="panda"){oval(head,[.16,.036,s*.212],[.14,.108,.072],dark);}
    if(cat||fox){const ear=shape(head,[[-.14,0],[.02,.29],[.14,0]],fur);ear.position.set(-.12,.18,s*.17);const inner=shape(ear,[[-.064,.022],[.012,.202],[.077,.024]],"#c4907a",.014);inner.position.z=s>0?.068:-.03;}
    else{const e=oval(head,[-.09,.21+(bunny?.24:0),s*.20],[bunny?.105:.132,bunny?.42:.122,.084],k==="panda"?dark:fur);e.rotation.z=bunny?.12:0;if(bunny)oval(head,[-.065,.46,s*.24],[.055,.30,.046],"#c9a394");}
    if(giraffe){rod(head,[-.08,.24,s*.08],[-.11,.40,s*.09],.043,fur);oval(head,[-.11,.41,s*.09],[.054,.052,.054],dark);}
    if(monkey)oval(head,[.17,.02,s*.16],[.15,.13,.07],"#9baaa4");
    if(giraffe||k==="tiger"||cat)for(let i=0;i<(v==="young"?3:7);i++){
      const x=-.65+i*.16,y=belly+.12+.05*Math.sin(i*2);
      oval(body,[x,y,s*(.31+.045*Math.cos(x*3))],[giraffe?.105:.043,giraffe?.098:.18,.025],dark).rotation.z=.23;
    }
  }
  if(v==="sleep"){for(const s of [-1,1])tube(head,[[.12,.045,s*.242],[.166,.028,s*.26],[.202,.046,s*.247]],.009,dark);}
  else eyes(head,.182,.055,rodent?.16:.246,.041);
  if(cat||fox||rodent)for(const s of [-1,1])for(let i=0;i<3;i++)tube(head,[[.29,-.067,s*.12],[.36,-.06+i*.019,s*.21],[.41,-.096+i*.045,s*(.33+i*.024)]],.004,"#aa9e87");
  if(giraffe)for(let j=0;j<12;j++){const t=j/13;for(const s of [-1,1])oval(body,[.31+t*.41,1.39+t*.94,s*(.18-t*.047)],[.050+(j%3)*.011,.052,.017],dark);}
  if(!bear){if(bunny||k==="hamster")oval(body,[-.78,belly+.06,0],[.14,.14,.13],fur);
    else tube(body,[[-.68,belly+.05,0],[-.93,belly-.06,.04],[-1.15,fox?.57:.29,.10],[-1.34,monkey?.89:.52,.17]],fox?.15:cat?.061:.036,fur);}
  if(k==="hedgehog")for(let i=0;i<80;i++){const a=i*2.4,t=i/80*Math.PI,x=-.2+.52*Math.cos(t),y=.36+.26*Math.sin(t)*Math.abs(Math.sin(a)),z=.30*Math.sin(t)*Math.cos(a);
    rod(body,[x,y,z],[x-.09,y+.09,z*1.12],.023,"#65523d",.001);}
  if(v==="drink"){const dish=node(p,.97,.01,0);dish.scale.setScalar(.58);pan(dish);}
  if(v==="sleep"){body.scale.y=.65;head.rotation.z=.16;}
  if(v==="groom")rod(body,[.41,.48,.25],[.73,.78,.22],.11,fur,.065);
  if(["drink","groom","sleep"].includes(v)){const y=head.position.y,angle=head.rotation.z;
    mechanism(head,f=>{const beat=Math.sin(f*Math.PI*(v==="sleep"?1:3))**2;head.rotation.z=angle-(v==="sleep"?.02:.24)*beat;
      head.position.y=y-(v==="drink"?.12:.035)*beat;if(v==="groom")head.rotation.x=-.28*beat;});}
}
function swallow(p:T.Group){
  const back="#3e5360";
  sculpt(p,[[-.52,.48,.035,.048],[-.34,.54,.13,.15],[0,.58,.18,.18],[.26,.63,.14,.14],[.38,.67,.085,.09]],back);
  oval(p,[.31,.68,0],[.146,.128,.12],back);oval(p,[.28,.62,.033],[.10,.075,.101],"#a37858");
  oval(p,[.03,.49,0],[.26,.084,.135],"#e2d8bd");rod(p,[.41,.68,0],[.54,.66,0],.048,c.dark,.005);eyes(p,.36,.71,.10,.024);
  for(const s of [-1,1]){
    const g=node(p,.06,.61,0);g.scale.z=s;const wing=shape(g,[[0,0],[-.08,.44],[-.53,1.02],[-.36,.48],[-.38,.20],[-.25,0]],back,.022);wing.rotation.x=Math.PI/2;
    mechanism(g,f=>{g.rotation.x=s*.42*Math.sin(f*2*tau);});const tail=shape(g,[[-.39,.03],[-.90,.26],[-.55,.055],[-.49,.015]],back,.019);tail.rotation.x=Math.PI/2;
  }
}
function fowl(p:T.Group,k:string){
  const duck=k==="duck",peng=k==="penguin",chick=k==="chick",sw=k==="swallow";
  const coat=peng||sw?"#35434a":duck?"#a39676":chick?"#dbb258":"#996b46";
  const g=node(p);oval(g,[-.10,.53,0],[peng?.33:.58,peng?.51:.33,.32],coat);
  oval(g,[.22,peng?.95:.89,0],[.237,.23,.218],duck?"#355e51":coat);
  for(const s of [-1,1]){
    const wing=oval(g,[-.11,.57,s*.246],[sw?.55:.38,.198,.095],sw?"#34434c":coat);wing.rotation.z=.23;
    if(!sw){rod(g,[.02,.36,s*.13],[.04,.09,s*.14],.036,"#a78246");
      if(duck||peng){const foot=shape(g,[[-.07,0],[.13,-.11],[.30,-.05],[.32,.07],[.13,.12]],"#ba8651",.032);foot.rotation.x=-Math.PI/2;foot.position.set(0,.071,s*.14);mechanism(foot,f=>{foot.rotation.z=s*.67*Math.sin(f*tau);foot.position.x=.10*Math.sin(f*tau)*s;});}
      else for(let i=-1;i<=1;i++)rod(g,[.04,.077,s*.14],[.23,.038,s*.14+i*.07],.018,"#a78246");}
  }
  eyes(g,.34,.93,.178,.032);
  oval(g,[.47,.845,0],[duck?.22:.115,duck?.045:.068,.094],c.amber);
  if(peng)oval(g,[.175,.53,.028],[.19,.37,.28],"#eee8d6");
  if(k==="hen"){for(let i=0;i<3;i++)oval(g,[.10+i*.085,1.10,0],[.061,.091,.043],"#a54a3a");oval(g,[.39,.75,0],[.047,.083,.034],"#a54a3a");}
  for(const s of [-1,1]){const tail=oval(g,[-.57,.63,s*.085],[sw?.37:.24,.076,.09],coat);tail.rotation.y=s*.30;tail.rotation.z=sw?0:-.32;}
}
function arthropod(p:T.Group,k:string){
  const spider=k==="spider",hopper=k==="hopper",dragon=k==="dragonfly",fire=k==="firefly";
  const body=hopper?"#86924f":spider?"#796653":fire?"#52573d":"#c79c43";
  oval(p,[-.33,.36,0],[dragon?.55:.32,.20,.18],body);oval(p,[.08,.37,0],[.23,.21,.19],body);if(!spider)oval(p,[.36,.40,0],[.16,.15,.14],body);
  eyes(p,spider?.21:.44,.43,.116,.043);
  for(const s of [-1,1]){
    for(let i=0;i<(spider?4:3);i++){
      const x=spider?i*.072-.06:i*.09-.04,r=hopper&&i===0?.054:.024;
      tube(p,[[x,.35,s*.12],[x+(i-1.5)*.16,hopper&&i===0?.61:.23,s*.35],[x+(i-1.5)*.23,.056,s*(spider?.68:.45)]],r,"#60573e");
    }
    if(!spider)tube(p,[[.42,.50,s*.075],[.53,.67,s*.14],[.68,.69,s*.19]],.013,c.dark);
    if(!spider&&!hopper)for(let j=0;j<2;j++){const w=oval(p,[.01-j*.20,.54,s*(dragon?.52:.29)],[.148,.023,dragon?.58:.31],"#c2d9cd");w.rotation.y=s*(.39-j*.54);}
  }
  if(k==="bee")for(let i=0;i<3;i++)oval(p,[-.52+i*.14,.36,0],[.049,.191-i*.006,.173],"#524b34");
  if(fire)oval(p,[-.53,.35,0],[.13,.115,.12],"#d8d771");
}
const animals:Library={};
for(const k of ["panda","bear","cat","tiger","giraffe","rabbit","mouse","hamster","fox","monkey","hedgehog"])animals[k]=(p,v)=>mammal(p,v,k);
for(const k of ["duck","chick","hen","penguin","swallow"])animals[k]=(p,v)=>{fowl(p,k);if(v==="foot"){
    p.clear();rod(p,[-.13,.77,-.09],[0,.16,0],.054,"#b28349");
    const web=shape(p,[[0,0],[-.30,.37],[-.12,.31],[.04,.52],[.17,.34],[.31,.43],[.24,.15]],"#c79657",.032);web.rotation.x=Math.PI/2;web.position.y=.10;
    for(const [x,z] of [[-.30,.37],[.04,.52],[.31,.43]])rod(p,[0,.108,0],[x,.107,z],.021,"#bd8547",.011);
  }};
for(const k of ["spider","hopper","dragonfly","bee","firefly"])animals[k]=p=>arthropod(p,k);
for(const [k,fn] of Object.entries({fish:carp,snail,bird,butterfly,silkmoth:butterfly}))animals[k]=(p,v)=>{const a=k==="bird"&&v==="woodpecker"?bird():fn();p.add(a.root);if(k==="silkmoth")a.root.traverse(o=>{if(o instanceof T.Mesh)o.material=new T.MeshStandardMaterial({color:"#d4c8ad",side:T.DoubleSide});});if(k==="bird"&&v==="woodpecker"){mechanism(a.root,f=>{a.animate(f*1.4);a.root.rotation.z=-.32*Math.sin(f*3*Math.PI)**2;});}
    else a.root.userData.motion=a.animate;};
animals.swallow=p=>swallow(p);
animals.monkey=p=>{
  const coat="#c69a5b",limb="#9b8063";
  tube(p,[[-.77,.34,-.05],[-.29,.57,.02],[.23,.70,.01],[.74,.82,.05]],.064,c.wood);
  const body=oval(p,[-.05,.90,0],[.27,.38,.23],coat);body.rotation.z=-.19;
  const head=node(p,.10,1.32,.01);oval(head,[0,0,0],[.23,.24,.215],coat);
  oval(head,[.109,-.019,.07],[.151,.163,.152],"#b6beb2");oval(head,[.226,-.016,.136],[.041,.047,.049],"#849b9b");eyes(head,.204,.062,.154,.027);
  for(const s of [-1,1]){oval(head,[-.066,.008,s*.18],[.072,.078,.043],limb);
    tube(p,[[.09,1.10,s*.15],[.25,.91,s*.235],[.43,.78,s*.08]],.062,limb);
    tube(p,[[-.15,.74,s*.16],[.02,.60,s*.24],[.17,.65,s*.10]],.076,coat);
    for(let j=0;j<3;j++)rod(p,[.42,.79,s*.085+j*.013],[.46,.743,s*.075+j*.014],.011,limb);}
  tube(p,[[-.23,.77,0],[-.46,.64,.06],[-.60,.39,.10],[-.76,.20,.09],[-1.0,.24,.04]],.064,coat);
};
animals.frog=p=>p.add(frog());
animals.pupil=(p,v)=>{const a=pupil();p.add(a.root);a.root.rotation.y=Math.PI-.22;
  if(v==="curl")for(let i=0;i<28;i++){
    const phi=(i+.5)/28*1.40,az=i*2.40;
    oval(a.root,[.173*Math.sin(phi)*Math.cos(az),1.033+.134*Math.cos(phi),.025+.15*Math.sin(phi)*Math.sin(az)],[.045,.041,.043],"#493c31");
  }};
animals.whale=(p,v)=>{const g=node(p);oval(g,[0,.49,0],[.97,.39,.39],"#647f88");eyes(g,.63,.53,.28,.045);
  for(const s of [-1,1]){oval(g,[-.96,.47,s*.19],[.27,.053,.27],"#647f88").rotation.y=s*.42;oval(g,[.31,.29,s*.37],[.13,.07,.28],"#647f88").rotation.y=s*.40;}
  if(v==="calf"){const baby=g.clone();p.add(baby);baby.scale.setScalar(.46);baby.position.set(.38,0,.70);mechanism(baby,f=>{baby.position.x=mix(.58,.13,segment(f));baby.position.z=mix(.79,.51,segment(f));});}};
animals.bat=p=>{oval(p,[0,.63,0],[.17,.32,.14],"#695647");for(const s of [-1,1]){const wing=shape(p,[[0,.69],[.34,1.0],[.74,.88],[1.10,.53],[.78,.62],[.67,.42],[.48,.53],[.36,.36],[.18,.47],[0,.39]],"#6d625a",.025);wing.scale.x=s;rod(p,[s*.08,.84,0],[s*.15,1.02,0],.066,"#6b5644",.006);}};
animals.worm=p=>tube(p,[[-.86,.09,-.14],[-.49,.1,.18],[-.12,.095,.24],[.26,.09,-.09],[.69,.095,-.04]],.066,"#aa8371");
animals.snake=p=>{tube(p,[[-.82,.09,-.2],[-.48,.10,.22],[.07,.12,.11],[.37,.14,-.23],[.66,.30,-.14]],.106,"#778159");oval(p,[.73,.31,-.13],[.17,.105,.12],"#778159");};
animals.lizard=p=>{const subject=node(p);mechanism(subject,f=>{subject.position.x=.33*segment(f);});p=subject;oval(p,[0,.21,0],[.48,.15,.18],"#8c915e");oval(p,[.48,.24,0],[.20,.13,.16],"#8c915e");tube(p,[[-.37,.21,0],[-.7,.12,.05],[-1.02,.055,.18]],.062,"#8c915e");eyes(p,.51,.28,.14,.03);for(const s of [-1,1])for(const e of [-1,1])tube(p,[[e*.25,.22,s*.13],[e*.36,.12,s*.30],[e*.29,.04,s*.39]],.036,"#8c915e");};
animals.egg=(p,v)=>{oval(p,[0,.47,0],[.32,.45,.32],v?"#e3b98b":"#e8ddbf");if(v){oval(p,[0,.46,.25],[v==="late"?.22:.082,v==="late"?.26:.08,.074],"#85594b");for(let i=0;i<7;i++){const a=i*tau/7;tube(p,[[0,.46,.29],[Math.cos(a)*.12,.46+Math.sin(a)*.12,.301],[Math.cos(a+.13)*.22,.46+Math.sin(a)*.23,.211]],.008,"#a26a51");}}};
animals.eggs=p=>{for(let i=0;i<14;i++)oval(p,[(i%5)*.132,.05,Math.floor(i/5)*.13],[.062,.042,.061],"#b0a17e");};
animals.cocoon=p=>{oval(p,[0,.25,0],[.44,.23,.23],"#eee3c0");for(let i=0;i<19;i++){const x=(i-9)*.039,rad=.20*Math.sqrt(1-(x/.45)**2);tube(p,[[x,.25-rad,0],[x+.012,.25,rad],[x-.008,.25+rad,0]],.006,"#d6cba8");}};
animals.silkworm=p=>{for(let i=0;i<13;i++){const x=(i-6)*.102;oval(p,[x,.13+.056*Math.cos(i*.48),.09*Math.sin(i*.5)],[.107,.116,.118],i===12?"#a98d68":"#e4dbc5");}};
export {animals};
