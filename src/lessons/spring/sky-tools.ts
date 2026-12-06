import { buttons, lesson, observations, plate, questions, slip, voiceOf, type Choice, type Task } from "./workbench";

export function skyTools() {
  const voice=voiceOf("sky-tools");
  const tools:Choice[]=[["eyes","肉眼"],["lens","光学望远镜"],["fast","中国天眼"]];
  const cars:Choice[]=[["temp","温度计"],["wheat","放大镜"],["water","小水车"]];
  const trainTools:Choice[]=[cars[2],cars[0],cars[1]];
  const installed:string[]=[];
  const history: Choice[]=[["galileo","1609 · 观测月面"],["hubble","1990 · 哈勃升空"],["dish","2016 · 中国天眼落成"]];
  const discoveries:string[]=[];
  const timeLine: Task={
    view:()=>buttons([history[2],history[0],history[1]],id=>discoveries.includes(id))+slip("望远镜的故事",discoveries.map(id=>voice[id]).join("<br>")||"从最早的一张探索卡开始。"),
    ready:()=>discoveries.length===history.length,
    act(id) {
      if (discoveries.length===history.length || !history.some(([key])=>key===id)) return;
      if(id!==history[discoveries.length][0]) return ["sharedRetry"];
      discoveries.push(id);return [id];
    }
  };
  const train=()=>'<div class="tool-train" aria-label="工具小火车">'+cars.map(([,label],i)=>`<div class="train-car"><small>${i+1} 号车厢</small><b>${i<installed.length?label:"待装车"}</b></div>`).join("")+"</div>";
  const load:Task={
    view:()=>train()+(installed.length<cars.length?slip("这节车厢的任务",voice[cars[installed.length][0]])+buttons(trainTools):slip("三节车厢装好了","量冷热　·　看细节　·　提起水")),
    ready:()=>installed.length===cars.length,
    prompt:()=>installed.length<cars.length?[cars[installed.length][0]]:[],
    act(id){
      if(installed.length>=cars.length||!cars.some(([key])=>key===id)) return;
      if(id!==cars[installed.length][0]) return ["sharedRetry",cars[installed.length][0]];
      installed.push(id);return installed.length<cars.length?["sharedYes",cars[installed.length][0]]:["sharedYes"];
    }
  };
  const story=(id:string)=>{
    if(id==="lens") return '<div class="spring-pair">'+plate("optical","光学望远镜")+plate("tower-near","通过望远镜看塔顶 · 示意")+"</div>";
    if(id==="fast") return plate("fast","中国天眼 · 射电望远镜示意");
    return plate("tower-far","同一座塔 · 肉眼看到的远景示意");
  };
  return lesson("sky-tools",[
    ["看远处","look","工具怎样帮助我们观察？","翻开探索故事",observations(voice,[["eyes","肉眼"],["lens","光学望远镜"],["fast","中国天眼"]],story)],
    ["排故事","history","望远镜的故事先后怎样？","帮任务选工具",timeLine],
    ["选工具","match","哪个工具能完成这项观察？","组装工具小火车",questions(voice,[{cue:"detail",answers:tools,correct:"lens"},{cue:"radio",answers:tools,correct:"fast"},{cue:"nearby",answers:tools,correct:"eyes"}])],
    ["挂车厢","train","工具小火车还缺哪一节？","完成全册反思",load]
  ],"我的科学工具小火车",()=>train()+slip("我会选工具","温度计用来比较冷热，放大镜用来看近处细节。光学望远镜收集可见光，中国天眼接收无线电波。"));
}
