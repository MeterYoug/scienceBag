import {pinyin} from "pinyin-pro";
import {annotatedText} from "../../catalog-text";
import {byId} from "../../dom";
import {bindPinyinSwitch} from "../../pinyin";
import {completeDaxiangLesson,progressKeys} from "../../progress";
import {soundMuted,rememberMute} from "../../sound-preference";
import specs from "../../../content/grade-1-first-term/explorer.json";
import clips from "../../../content/grade-1-first-term/explorer-voice.json";
import {drawSideView,initialPose,mountModel,type Model} from "./models";
import {decodeTrials,lessonFiles,readReturnedTrials,readTrials,rockingAngle,saveTrials,type Trial} from "./records";

import {reducedMotion} from "../../lab3d/stage";
import {windTurns,drawWheel,mountWheelReplay,wheelCanvas,wheelStamp,windSeconds} from "./wheel";
import {bindGrips} from "./grip";

type Cue=keyof typeof clips;
const lesson=document.body.dataset.lesson as keyof typeof specs, spec=specs[lesson];
const kind=spec.model as Model|"review";
const names:Record<Model,string>={fish:"纸鱼",tumbler:"不倒翁",wheel:"纸风车"};
const actions=byId("actions"),overlay=byId("overlay"),trail=byId("trail"),feedback=byId("feedback");
const canvas=byId<HTMLCanvasElement>("model"),fallback=byId<HTMLImageElement>("fallback");
const voice=byId<HTMLButtonElement>("voice"),angle=byId<HTMLButtonElement>("angle");
const steps=byId("steps"), guide=byId("instruction"), title=byId("action-title"), benchLabel=byId("bench-label");
const bench=byId("bench");
const flatWheel=wheelCanvas();
const sideView=wheelCanvas();sideView.hidden=true;sideView.setAttribute("aria-hidden","true");
if(kind==="fish"||kind==="tumbler")canvas.after(sideView);
flatWheel.className="flat-wheel";flatWheel.hidden=true;
if(kind==="wheel")canvas.after(flatWheel);
const pose=initialPose(), trials:Trial[]=[];
let grips:ReturnType<typeof bindGrips>|undefined;
let stopPair:(()=>void)|undefined;
let activeReplay:number|undefined;
const audio=new Audio();audio.preload="none";
let phase="",cue:Cue="review-start",pendingSpeech=0,animation=0,locked=false;
let hypothesis=0,opened=0,setting=0,plan:"force"|"direction"="force";
let muted=soundMuted(),finishPending=false,playingFeedback=false;
const physicsDuration=2.1;
const asset=(model:Model)=>"../assets/grade-1-first-term/explorer/"+model+".webp";
function ruby(text:string){
  const safe=text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  return annotatedText(safe,pinyin(text,{nonZh:"removed",type:"array"}).join(" "));
}
function say(id:Cue,after?:()=>void){
  playingFeedback=id==="retry";
  if(!playingFeedback)cue=id;
  const ticket=++pendingSpeech; audio.pause();audio.onended=null;audio.onerror=null;
  const done=()=>{if(ticket===pendingSpeech){audio.onended=null;audio.onerror=null;after?.();}};
  if(muted || document.hidden){done();return;}
  audio.src="../assets/grade-1-first-term/explorer/audio/"+id+".mp3";
  audio.onended=done;audio.onerror=done;
  void audio.play().catch(done);
}
function available(ok:boolean){
  canvas.hidden=!ok;fallback.hidden=ok || kind==="review" || kind==="wheel";
  flatWheel.hidden=ok || kind!=="wheel";angle.hidden=!ok;
  bench.dataset.renderer=ok?"3d":"illustration";
  if(!fallback.hidden)fallback.src=fallbackFrame();
  if(!flatWheel.hidden)drawWheel(flatWheel,-pose.wheel/(2*Math.PI),pose.facing);
  sideView.hidden=true;
  grips?.refresh();
}
const scene=kind==="review"?null:mountModel(canvas,kind,available);
if(kind!=="review")fallback.src=asset(kind);
available(!!scene);
function paint(){
  scene?.update(pose);
  if(kind==="fish"||kind==="tumbler"){
    sideView.hidden=bench.dataset.renderer!=="illustration"||!locked||pose.inspect||pose.cup;
    if(!sideView.hidden){drawSideView(sideView,kind,pose);sideView.style.zIndex="1";}
  }
  if(!flatWheel.hidden)drawWheel(flatWheel,-pose.wheel/(2*Math.PI),pose.facing);
  grips?.refresh();
  if(kind!=="review" && !fallback.hidden && fallback.getAttribute("src")!==fallbackFrame())fallback.src=fallbackFrame();
  fallback.style.transform=kind==="tumbler" && pose.closed?"rotate("+(-pose.lean)+"rad)":"none";
}
function fallbackFrame(){
  let view:string=kind;
  if(kind==="tumbler" && !pose.closed)view=pose.level?"tumbler-high":"tumbler-open";
  if(kind==="fish" && pose.cup)view="fish-cup";
  else if(kind==="fish" && pose.inspect && pose.opened)view="fish-open";
  if(kind==="wheel" && pose.facing>.6)view="wheel-tilt";
  return "../assets/grade-1-first-term/explorer/"+view+".webp";
}
let finishAnimation:(()=>void)|undefined;
function tick(duration:number,frame:(t:number)=>void,end:()=>void){
  cancelAnimationFrame(animation);locked=true;grips?.refresh();
  actions.querySelectorAll("button").forEach(b=>b.disabled=true);
  trail.querySelectorAll("button").forEach(b=>b.disabled=true);
  angle.disabled=true;
  function finish(){
    cancelAnimationFrame(animation);finishAnimation=undefined;frame(duration);paint();
    locked=false;angle.disabled=false;end();
  }
  finishAnimation=finish;
  if(reducedMotion.matches){finish();return;}
  const start=performance.now();
  function run(now:number){
    if(finishAnimation!==finish)return;
    const t=(now-start)/1000;
    if(t>=duration){finish();return;}
    frame(t);paint();animation=requestAnimationFrame(run);
  }
  frame(0);paint();animation=requestAnimationFrame(run);
}
reducedMotion.addEventListener("change",()=>{if(reducedMotion.matches)finishAnimation?.();});
function button(label:string,fn:()=>void,primary=false,parent=actions){
  const b=document.createElement("button");b.type="button";b.setAttribute("aria-label",label);b.innerHTML=ruby(label);
  b.classList.toggle("primary",primary);b.addEventListener("click",()=>{if(!locked)fn();});parent.append(b);return b;
}
function choice(label:string,value:number,fn:(n:number)=>void,active:boolean){
  const b=button(label,()=>fn(value));b.setAttribute("aria-pressed",String(active));return b;
}
function heading(id:string,step:number,h:string,description:string,voiceCue?:Cue){
  grips?.cancel();stopPair?.();stopPair=undefined;bench.classList.remove("comparing-wheels");
  phase=id;bench.dataset.phase=id;actions.replaceChildren();trail.replaceChildren();overlay.replaceChildren();feedback.textContent="";
  title.innerHTML=ruby(h);guide.innerHTML=ruby(description);
  steps.replaceChildren(...spec.steps.map((label,i)=>{
    const s=document.createElement("span");s.textContent=label;
    if(i===step)s.setAttribute("aria-current","step");return s;
  }));
  byId<HTMLAnchorElement>("next-lesson").hidden=true;
  if(voiceCue)say(voiceCue);paint();
}
function snapshot(model:Model):string{
  if(scene && !canvas.hidden){try{return scene.capture();}catch{/* Illustration mode still records the observation. */}}
  if(model==="fish"||model==="tumbler"){drawSideView(sideView,model,pose);return sideView.toDataURL("image/webp",.84);}
  return kind===model?fallbackFrame():asset(model);
}
function records(items:Trial[],fn?:(i:number)=>void){
  trail.replaceChildren();const wrapper=document.createElement("div");wrapper.className="record-list";trail.append(wrapper);
  items.forEach((t,i)=>{
    const card=document.createElement(fn?"button":"div");card.className="record";
    const img=new Image();img.alt="";img.src=t.image;
    const word=document.createElement("small");word.textContent="第"+(i+1)+"次 · "+t.label;
    card.append(img,word);wrapper.append(card);
    if(fn){card.setAttribute("aria-label","慢放第"+(i+1)+"次");card.addEventListener("click",()=>{if(!locked)fn(i);});}
  });
}
function savedPair(model:Model){if(!saveTrials(model,trials))feedback.textContent="本次记录可在当前页面查看。浏览器未能保存到下次。";}
async function complete(message:string){
  heading("saving",spec.steps.length-1,"记下发现",message);
  const saveRecords=kind==="review"?undefined:()=>saveTrials(kind,trials);
  if(await completeDaxiangLesson(lesson,progressKeys.renjiao,saveRecords))say("done");
  phase="complete";byId("bench").dataset.phase=phase;
  const next=byId<HTMLAnchorElement>("next-lesson");next.hidden=false;
  if(kind!=="review" && new URLSearchParams(location.search).get("from")==="review"){
    next.href="g1a-review-1.html#"+new URLSearchParams({experiment:kind,pair:JSON.stringify(trials)});
    next.textContent="回到单元回顾 →";
  }
  button("再玩一次",()=>location.reload());
  if(kind!=="review")records(trials);
}
function incorrect(){feedback.textContent=clips.retry;say("retry");}
function compare(model:Model){
  const weight=model==="tumbler";
  heading("compare",3,"哪一次符合记录？",weight?clips["weight-question"]:clips["wheel-question"],weight?"weight-question":"wheel-question");
  benchLabel.textContent="两次试验 · 对照记录";
  const answer=trials.findIndex(t=>weight?t.setting===0:t.result===Math.max(...trials.map(r=>r.result)));
  for(let i=0;i<trials.length;i++)button("第"+(i===0?"一":"二")+"次",()=>{
    if(i!==answer){incorrect();return;}
    complete(weight?"把同一块配重固定在底部，小企鹅从相同角度松开后能重新站稳。":
      plan==="force"?"在这个风车模型里，方向和吹风时间相同，较强的风让纸风车转得更多。":"同样的风吹相同时间，纸风车正对风时比斜对风时转得更多。");
  });
  if(weight)records(trials,replayWeight);
  else showWindPair(trials);
}
function showWindPair(pair:Trial[]){
  bench.classList.add("comparing-wheels");stopPair?.();overlay.replaceChildren();
  stopPair=mountWheelReplay(overlay,pair,ruby);
}
function replayWeight(i:number){
  if(locked || finishPending)return;
  activeReplay=i;
  history.replaceState({...history.state,weightReplay:i,weightTrials:JSON.stringify(trials)},"");
  const trial=trials[i];pose.closed=true;pose.level=trial.setting;
  heading("replay",3,"慢动作回放","第"+(i+1)+"次 · "+trial.label);
  let described=false,played=false;
  const finish=()=>{if((described||reducedMotion.matches)&&played&&phase==="replay")endReplay();};
  finishPending=true;say("weight-replay",()=>{described=true;finish();});
  tick(physicsDuration*1.7,t=>{pose.lean=rockingAngle(trial.setting,t/1.7);},()=>{played=true;finish();});
}
function endReplay(){
  finishPending=false;activeReplay=undefined;history.replaceState({...history.state,weightReplay:null,weightTrials:null},"");
  compare("tumbler");
}
function pauseReplay(){
  if(phase!=="replay" || activeReplay===undefined)return;
  ++pendingSpeech;audio.onended=null;audio.onerror=null;audio.pause();
  cancelAnimationFrame(animation);finishAnimation=undefined;locked=false;finishPending=false;angle.disabled=false;
  const i=activeReplay;
  heading("replay-paused",3,"回放已暂停","可以从头看这次慢动作，也可以回到两次记录。");
  button("重新回放",()=>replayWeight(i),true);button("比较记录",endReplay);
}
function weightLevel(n:number){
  if(locked || phase!=="assemble")return;
  setting=n;pose.level=n;paint();
  actions.querySelectorAll("[data-level]").forEach(el=>el.setAttribute("aria-pressed",String(Number((el as HTMLElement).dataset.level)===n)));
  benchLabel.textContent=n===0?"配重 · 底部":"配重 · 上部";
}
function assemble(){
  const next=trials.length===1;pose.closed=false;pose.lean=0;pose.angle=0;
  heading("assemble",next?2:0,"把配重装进肚子",next?clips["weight-again"]:clips["weight-start"],next?"weight-again":"weight-start");
  [0,1].forEach(n=>{const b=choice(n===0?"底部卡槽":"上部卡槽",n,weightLevel,setting===n);b.dataset.level=String(n);});
  button("合上外壳",()=>{
    if(next && trials[0].setting===setting){feedback.textContent="这次换一个卡槽，其余条件保持一样。";return;}
    pose.closed=true;pose.angle=0;heading("push",next?2:1,"推开，再松手",clips["weight-push"],"weight-push");
    benchLabel.textContent="相同推角 · 40°";
    button("轻推并松手",pushWeight,true);
    button("打开外壳",assemble);
  },true);
  weightLevel(setting);records(trials);
}
function sampleMotion(mid:number,draw:(f:number)=>void){
  const saved={...pose};
  const photo=(f:number)=>{draw(f);paint();
    if(scene&&!canvas.hidden)try{return scene.capture(225);}catch{/* Keep the bundled illustration. */}
    if(kind==="fish"||kind==="tumbler"){drawSideView(sideView,kind,pose);return sideView.toDataURL("image/webp",.84);}
    return fallbackFrame();
  };
  const before=photo(0),during=photo(mid);Object.assign(pose,saved);paint();
  return {bearing:pose.angle,mid,before,during};
}
function pushWeight(){
  if(phase!=="push"||locked)return;
  const frame=(t:number)=>{pose.lean=rockingAngle(setting,t);};
  tick(physicsDuration,frame,()=>{
    const stable=setting===0;
    const motion=sampleMotion(.23,f=>frame(physicsDuration*f));
    trials.push({setting,result:stable?1:0,label:stable?"底部 · 重新站稳":"上部 · 停在侧面",image:snapshot("tumbler"),motion});
    if(trials.length===2){savedPair("tumbler");replayWeight(1);return;}
    assemble();
  });
}
function fishPrediction(){
  benchLabel.textContent="同一根磁铁鱼竿";
  heading("predict",0,"先猜一条纸鱼",clips["fish-start"],"fish-start");
  for(const n of [0,1])button(n?"右边的鱼":"左边的鱼",()=>{hypothesis=n;fishTest();});
  const link=document.createElement("a");link.href="g1a-01-classic.html";link.textContent="插图玩法";link.className="action-link";actions.append(link);
}
function fishTest(){
  heading("fish",1,"试试同一根鱼竿",clips["fish-test"],"fish-test");
  for(const n of [0,1]){
    const tried=trials.some(t=>t.setting===n);
    const b=button((n?"右边":"左边")+(tried?"已记录":"试钓"),()=>cast(n));
    b.disabled=tried;
  }
  records(trials);
}
function cast(n:number){
  if(locked||phase!=="fish"||trials.some(t=>t.setting===n))return;
  pose.target=n;
  function frame(f:number){
    pose.dip=Math.min(1,f/.43);pose.lift=Math.min(1,Math.max(0,(f-.50)/.44));
    benchLabel.textContent=pose.lift>0?(n?"磁铁提起，纸鱼留在原处":"磁铁与钢夹一起提起"):f>=.43?(n?"磁铁靠近纸片":"磁铁吸住钢夹"):"磁铁向纸鱼靠近";
  }
  tick(1.15,t=>frame(t/1.15),()=>{
    const motion=sampleMotion(.47,frame);
    trials.push({setting:n,result:n===0?1:0,label:n?"右鱼 · 留在原处":"左鱼 · 被钓起来",image:snapshot("fish"),motion});
    pose.lift=0;pose.dip=0;
    if(trials.length===1){fishTest();feedback.textContent=trials[0].label+"。再试另一条。";}else{fishInspect(true);}
  });
}
function fishInspect(first=false){
  pose.inspect=true;pose.opened=opened;
  heading("inspect",2,"看看里面藏着什么",clips["fish-look"],first?"fish-look":undefined);
  const labels=["左鱼内部","右鱼内部","鱼竿线头"], findings=["钢制回形针","同样大小的纸片","一块小磁铁"];
  for(let i=0;i<3;i++){
    const b=button(labels[i],()=>{
      const done=()=>{opened|=1<<i;pose.cover=undefined;fishInspect();feedback.textContent=labels[i]+" · "+findings[i];};
      if(i<2&&!(opened&(1<<i))){
        pose.cover=[opened&1?1:0,opened&2?1:0];tick(.38,t=>{pose.cover![i]=Math.min(1,t/.38);},done);
      }else done();
    });b.setAttribute("aria-pressed",String(!!(opened&(1<<i))));
  }
  if(opened===7)button("验证猜想",()=>{
    heading("fish-choice",3,"磁铁吸住了什么？",clips["fish-question"],"fish-question");
    button("纸片",incorrect);button("钢制回形针",()=>{
      pose.inspect=false;pose.cup=true;pose.target=0;pose.lift=0;pose.dip=.5;
      heading("cup",3,"隔着杯壁试一试",clips["fish-cup"],"fish-cup");
      button("向上提磁铁",liftCup,true);benchLabel.textContent="用发现解决新问题";
    });
  },true);
  records(trials);
}
function liftCup(){
  if(phase!=="cup" || locked)return;
  tick(1.25,t=>{pose.lift=Math.min(t,1);pose.dip=.5*(1-pose.lift);},()=>complete((hypothesis===0?"你猜中了。":"试钓让你修正了猜想。")+"钢制回形针能被磁铁吸引，隔着杯壁也能跟着磁铁向上移动。"));
}
function wheelPlan(){
  heading("plan",0,"你想改变什么？",clips["wheel-start"],"wheel-start");benchLabel.textContent="同一架纸风车";
  button("风的强弱",()=>{plan="force";windSetup();});
  button("迎风方向",()=>{plan="direction";windSetup();});
}
function windLabel(n:number){return plan==="force"?(n?"强风":"弱风"):(n?"正对风":"斜对风");}
function windSetup(){
  const again=trials.length===1;
  heading("wind-setup",again?2:1,again?"改变一个条件":"准备第一次试验",again?clips["wheel-again"]:clips["wheel-test"],again?"wheel-again":"wheel-test");
  function pick(n:number){
    setting=n;pose.facing=plan==="direction" && n===0 ? 1.0:0;pose.wheel=0;pose.wind=0;paint();
    for(const el of actions.querySelectorAll<HTMLElement>("[data-wind]"))el.setAttribute("aria-pressed",String(el.dataset.wind===String(n)));
    benchLabel.textContent=windLabel(n)+" · "+(plan==="force"?"方向相同":"风力相同")+" · 2 秒";
  }
  for(const n of [0,1])choice(windLabel(n),n,pick,n===setting).dataset.wind=String(n);
  button("开始吹风",()=>{
    if(again && setting===trials[0].setting){feedback.textContent="换一种条件再试，才能比较。";return;}
    blow();
  },true);pick(setting);records(trials);
}
function blow(){
  if(locked||phase!=="wind-setup")return;
  if(trials.some(t=>t.setting===setting)){feedback.textContent="换一种条件再试，才能比较。";return;}
  pose.angle=0;
  const turns=setting===1?4:1;
  tick(windSeconds,t=>{
    const turnsSoFar=windTurns(turns,t,true);
    pose.wheel=-turnsSoFar*2*Math.PI;pose.wind=t;
    benchLabel.textContent="已过 "+t.toFixed(1)+" 秒 · "+Math.floor(turnsSoFar+1e-8)+" 圈";
  },()=>{
    heading("photo",2,"保存这次回放",windLabel(setting)+"，两秒里转了 "+turns+" 圈。把回放夹进记录本。","wheel-save");
    const save=button("保存回放",async()=>{
      save.disabled=true;
      const label=windLabel(setting)+" · "+turns+" 圈";
      let image:string;
      try{image=await wheelStamp({result:turns,label},pose.facing);}
      catch{image=snapshot("wheel");}
      trials.push({setting,result:turns,label,image,wind:{seconds:windSeconds,facing:pose.facing,curve:"spin-up"}});
      if(trials.length===1)windSetup();else{savedPair("wheel");compare("wheel");}
    },true);
  });
}
const statements:Record<Model,string>={fish:"藏着钢制回形针的纸鱼能被磁铁钓起",tumbler:"把配重放低，小企鹅能重新站稳",wheel:"改变一个条件，两次圈数会不同"};
function review(){
  const models:Model[]=["fish","tumbler","wheel"];
  const ready=models.filter(model=>readTrials(model).length);
  const prompt=ready.length?"review-start":"review-empty";
  heading("review",0,"翻开我的实验记录",clips[prompt],prompt);
  benchLabel.textContent="我的证据夹";
  if(!ready.length){
    guide.innerHTML=ruby(clips["review-empty"]);
    readyNote();
  }
  for(const model of models){
    if(ready.includes(model))button(names[model]+"记录",()=>reviewPair(model));
    else{const link=document.createElement("a");link.className="action-link";link.href=lessonFiles[model]+".html?from=review";link.textContent="去玩"+names[model];actions.append(link);}
  }
  if(ready.length)showPair(readTrials(ready[0]));
}
function readyNote(){
  const img=new Image();img.alt="不倒翁实验材料";img.src=asset("tumbler");overlay.append(img);
}
function showPair(pair:Trial[]){
  const wrap=document.createElement("div");wrap.className="pair";overlay.replaceChildren(wrap);
  const images=pair.map(t=>{const figure=document.createElement("figure"),img=new Image(),cap=document.createElement("figcaption");
    img.alt=t.label;img.src=t.image;cap.textContent=t.label;figure.append(img,cap);wrap.append(figure);return img;});
  trail.querySelector(".wheel-controls")?.remove();
  if(!pair.every(t=>t.motion))return;
  const bar=document.createElement("div");bar.className="wheel-controls";trail.append(bar);
  for(const [i,label] of ["动作前","过程中","稳定后"].entries()){
    const b=button(label,()=>{
      pair.forEach((t,n)=>images[n].src=i===0?t.motion!.before:i===1?t.motion!.during:t.image);
      bar.querySelectorAll("button").forEach((el,k)=>el.setAttribute("aria-pressed",String(k===i)));benchLabel.textContent=label;
    },false,bar);b.setAttribute("aria-pressed",String(i===2));
  }
}
function reviewPair(model:Model){
  const pair=readTrials(model);if(pair.length!==2){review();return;}
  const wheel=model==="wheel";
  const finding=wheel?(pair.some(t=>t.label.includes("正对风"))?"风力相同，正对风时转得更多":"方向相同，强风时转得更多"):statements[model];
  const prompt=wheel?"review-wheel":model==="fish"?"review-fish":"review-weight";
  const showEvidence=()=>{if(wheel)showWindPair(pair);else showPair(pair);};
  heading("evidence",1,wheel?"比较两次风车记录":"哪张记录支持这个发现？",clips[prompt],prompt);
  showEvidence();
  function remember(){
    heading("remember",2,"我原来怎么想？",clips["review-before"],"review-before");showEvidence();
    const other={fish:"两条鱼都能被钓起",tumbler:"两种装法都能站稳",wheel:"两次圈数会一样"}[model];
    function finishSentence(before:string){
      heading("claim",2,"用证据说一句话",clips["review-claim"],"review-claim");showEvidence();
      for(const statement of wheel?[finding,other]:[other,finding]){
        button(statement,()=>{
          if(statement!==finding){incorrect();return;}
          void complete("实验前，"+before+"。试过以后，我发现："+statement+"。");showEvidence();
        });
      }
    }
    for(const thought of ["我还不确定","我以为"+other,"我猜"+finding])button(thought,()=>finishSentence(thought));
  }
  const selected=new Set<number>();
  pair.forEach((trial,i)=>{
    const b=button(i?"第二次":"第一次",()=>{
      if(!wheel){if(trial.result===1)remember();else incorrect();return;}
      if(selected.has(i))selected.delete(i);else selected.add(i);
      b.setAttribute("aria-pressed",String(selected.has(i)));
      if(selected.size===2)remember();
      else feedback.textContent=selected.size?"还需要另一次记录，才能比较。":"";
    });
    if(wheel)b.setAttribute("aria-pressed","false");
  });
  button("换一组记录",review);
}

bindPinyinSwitch(byId<HTMLInputElement>("pinyin-toggle"));
function voiceLabel(){
  voice.textContent=muted?"开启声音":playingFeedback?"重听题目":!audio.paused?"停一下":"听提示";
  voice.title=voice.textContent;
}
voiceLabel();
voice.addEventListener("click",()=>{
  if(phase==="replay-paused" && activeReplay!==undefined){muted=false;replayWeight(activeReplay);}
  else if(playingFeedback){muted=false;say(cue);}
  else if(!audio.paused && !audio.ended){muted=true;const ended=audio.onended;audio.pause();if(ended)ended.call(audio,new Event("ended"));}
  else{muted=false;if(!finishPending)say(cue);}
  rememberMute(muted);voiceLabel();
});
audio.addEventListener("playing",voiceLabel);
audio.addEventListener("pause",voiceLabel);audio.addEventListener("ended",voiceLabel);
angle.hidden=kind==="review" || !scene;
angle.addEventListener("click",()=>{
  if(locked)return;
  pose.angle=pose.angle>.01?-.4:pose.angle<-.01?0:.4;
  paint();
});
grips=bindGrips(bench,fallback,scene,pose,{
  phase:()=>phase,locked:()=>locked,paint,place:weightLevel,cast,push:pushWeight,lift:liftCup,blow,
  availableFish:n=>!trials.some(t=>t.setting===n)
});
if(kind!=="review"){
  bench.tabIndex=0;bench.setAttribute("aria-label",names[kind]+"操作台，按回车键操作当前实物");
  bench.addEventListener("keydown",e=>{if(e.target!==bench||e.repeat||locked||!["Enter"," "].includes(e.key))return;
    e.preventDefault();
    if(phase==="fish")cast(trials.some(t=>t.setting===0)?1:0);
    if(phase==="push")pushWeight();if(phase==="cup")liftCup();if(phase==="wind-setup")blow();
  });
}
const question=document.querySelector<HTMLElement>(".question")!;
question.innerHTML=ruby(question.textContent??"");
window.addEventListener("pagehide",()=>{pauseReplay();grips?.cancel();++pendingSpeech;audio.pause();});
document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseReplay();});
if(kind==="fish")fishPrediction();
else if(kind==="tumbler"){
  const restored=history.state?.weightReplay;
  const pair=(restored===0 || restored===1)?decodeTrials("tumbler",history.state?.weightTrials??"null"):[];
  if(pair.length===2){
    trials.push(...pair);activeReplay=restored;pose.closed=true;pose.level=pair[restored].setting;
    phase="replay";pauseReplay();
  }else assemble();
}else if(kind==="wheel")wheelPlan();
else {readReturnedTrials();review();}
