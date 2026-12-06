import { buttons, featureStudy, lesson, observations, options, option, ordered, photo, plate, prediction, questions, slip, tally, voiceOf, type Choice, type Task } from "./workbench";

const cups: Choice[]=[["cup1","1 号杯"],["cup2","2 号杯"],["cup3","3 号杯"],["cup4","4 号杯"]];
const temperatures=[8,30,24,38];
function cupRack(measured: Set<string>, active=""): string {
  return '<div class="cup-rack">'+cups.map(([id,label],i)=>`<div class="cup-card ${active===id?"active":""}" data-celsius="${temperatures[i]}"><span class="cup-liquid" aria-hidden="true"></span><strong>${label}</strong><output>${measured.has(id)?temperatures[i]+" ℃":"待测"}</output></div>`).join("")+"</div>";
}
export function temperature() {
  const voice=voiceOf("water-temperature"), measured=new Set<string>();
  let guessed="",active="";
  const guess=prediction(cups,()=>cupRack(measured)+slip("观察线索",voice.coldClue),id=>{guessed=id;});
  guess.prompt=()=>["coldClue"];
  function thermometer() {
    const i=cups.findIndex(([id])=>id===active);
    const label=i<0?"点一个杯子测量":cups[i][1]+" · 稳定读数";
    return `<div class="thermo-reader">${photo("thermometer","电子温度计的探头浸在水里")}<div><span>${label}</span><output>${i<0?"待测":temperatures[i]+" ℃"}</output></div></div>`;
  }
  const lab: Task={
    view:()=>cupRack(measured,active)+thermometer()+buttons(cups,id=>measured.has(id))+tally(measured.size,4),
    ready:()=>measured.size===4,
    act(id) { if (cups.some(([key])=>key===id)) {measured.add(id);active=id;return [id];} }
  };
  const hands=new Set<string>();
  let dipped=false,checked=false;
  const bath:Task={
    view:()=>`<div class="bath-grid ${dipped?"same-bath":""}"><span class="cool">左手 · ${dipped?"觉得偏暖":hands.has("coolHand")?"已入凉水":"凉水"}</span><span class="warm">右手 · ${dipped?"觉得偏凉":hands.has("warmHand")?"已入温热水":"温热水"}</span></div>`+
      (!dipped?buttons([["coolHand","左手进凉水"],["warmHand","右手进温热水"]],id=>hands.has(id))+options(`<button class="tool-btn" data-choice="dip" ${hands.size<2?"disabled":""}>两手换入同一盆温水</button>`):
        slip("同一盆温水",voice.sameBath)+buttons([["guessAgain","只凭手感"],["thermometer","用温度计测量"]],id=>checked&&id==="thermometer")),
    ready:()=>checked,
    act(id) {
      if (!dipped && (id==="coolHand"||id==="warmHand")) {hands.add(id);return [id];}
      if (id==="dip" && hands.size===2) {dipped=true;return ["sameBath","judge"];}
      if (dipped && (id==="thermometer"||id==="guessAgain")) {checked=id==="thermometer";return [checked?"sharedYes":"sharedRetry"];}
    }
  };
  return lesson("water-temperature",[
    ["猜冷热","guess","哪一杯水最冷？","用温度计",guess],
    ["测温度","test","测出四杯水的温度","从冷到热排一排",lab],
    ["比读数","rank","从最冷排到最热","试试双手的感觉",ordered(cups,["cup1","cup3","cup2","cup4"],"从冷到热",()=>cupRack(measured))],
    ["再比较","hands","同一盆水，两只手感觉一样吗？","收好温度卡",bath]
  ],"我的四杯水温度卡",()=>cupRack(measured)+slip("我的猜想和测量","我猜最冷的是 "+cups.find(([id])=>id===guessed)![1]+"。测得的顺序是 1 号、3 号、2 号、4 号。"));
}

function wheelModel(low: boolean, turns: number, water: number, spinning=false): string {
  const y=low?78:54;
  const buckets=Array.from({length:6},(_,i)=>`<g transform="rotate(${i*60} 0 0)"><path d="M0 0V-35" stroke="#806443" stroke-width="4"/><path d="M-8-41H7L4-32H-6Z" fill="#efa854" stroke="#754d32" stroke-width="2"/></g>`).join("");
  return `<svg class="spring-diagram water-wheel" data-low="${low}" data-turns="${turns}" data-water="${water}" role="img" aria-label="水轮在${low?"低":"高"}处，接水盒有 ${water} 份水" viewBox="0 0 320 150"><rect width="320" height="150" rx="12" fill="#e8f4f8"/><path d="M0 111Q28 107 56 111T112 111T168 111V150H0Z" fill="#6cb9d4"/><path d="M70 129L108 ${y}l38 ${129-y}Z" fill="#b89872" stroke="#826747"/><g transform="translate(108 ${y})"><g class="wheel-rotor ${spinning?"spinning":""}" style="--turn:${turns*360}deg;--previous:${Math.max(0,turns-1)*360}deg"><circle r="34" fill="none" stroke="#9c784d" stroke-width="5"/>${buckets}</g><circle r="5" fill="#485564"/></g><path d="M144 62L213 84h24" fill="none" stroke="#8a6a48" stroke-width="7"/><path d="M205 86v37h58V86" fill="#f7faf8" stroke="#51788a" stroke-width="3"/><rect x="207" y="${121-water*13}" width="54" height="${water*13}" fill="#54a8ce"/></svg>`;
}
export function waterWheel() {
  const voice=voiceOf("water-wheel");
  let low=false,turns=0,water=0,spinning=false;
  const lab: Task={
    view:()=>wheelModel(low,turns,water,spinning)+buttons([["high","升高水轮"],["low","降低水轮"]],id=>id===(low?"low":"high"))+
      options(option("turn","转动一圈"),option("reset","重新试转"))+slip("接水盒",`已经提起 ${water}／2 份水。`),
    ready:()=>water===2,
    act(id) {
      spinning=id==="turn";
      if (id==="reset") {low=false;turns=water=0;return ["sharedReset"];}
      if (id==="high"||id==="low") {low=id==="low";return [id];}
      if (id==="turn") {
        turns++;
        if (!low) return [water?"dryWithWater":"dry"];
        if (water===2) return ["full"];
        water++;return ["filled"];
      }
    }
  };
  return lesson("water-wheel",[
    ["看水车","observe","水是怎样被提起来的？","开始组装",featureStudy(voice,"wheel","手摇提水小水车，木轮上有竹筒，旁边有接水槽。",[["axle","轮轴",14,45,42,39],["bucket","提水槽",73,12,64,23],["trough","接水槽",81,61,72,38]])],
    ["装水车","build","按顺序搭好小水车","试转水车",ordered([["trough","接好高处水槽"],["axle","装好轮轴"],["bucket","固定提水小槽"]],["axle","bucket","trough"],"我的装配顺序",()=>wheelModel(true,0,0))],
    ["试提水","test","怎样把水送到接水盒？","收好试验记录",lab]
  ],"我的小水车",()=>wheelModel(low,turns,water)+slip("我改进了什么","让小槽在最低处舀到水，再转到高处把水倒进接水槽。"));
}

const measuringCup={width:53,height:119};
function vessel(label: string, units: number, {width,height}: typeof measuringCup, measured=false) {
  // The model vessels have the same depth. One unit fills one sixth of the measuring cup.
  const innerArea=(w: number,h: number)=>(w-4)*(h-4);
  const level=units/6*innerArea(measuringCup.width,measuringCup.height)/innerArea(width,height)*100;
  const scale=measured?'<div class="vessel-scale" aria-hidden="true">'+[5,4,3,2,1].map(tick=>`<b style="bottom:${tick*100/6}%">${tick}</b>`).join("")+'</div>':"";
  return `<figure class="vessel-card"><div class="measure-glass ${measured?"graduated":""}" data-units="${units}" data-level="${level/100}" style="--vwidth:${width}px;--vheight:${height}px"><span style="height:${level}%"></span>${scale}</div><figcaption>${label}</figcaption></figure>`;
}
export function waterRace() {
  const voice=voiceOf("water-race"), poured=new Set<string>();let guess="";
  const teams: Choice[]=[["teamA","甲队"],["teamB","乙队"]];
  const containers=()=>'<div class="vessels">'+
    (poured.has("pourA")?vessel("甲队 · 3 格",3,measuringCup,true):vessel("甲队 · 细高杯",3,{width:33,height:119}))+
    (poured.has("pourB")?vessel("乙队 · 4 格",4,measuringCup,true):vessel("乙队 · 宽盒",4,{width:83,height:83}))+"</div>";
  const lab:Task={view:()=>containers()+buttons([["pourA","倒甲队的水"],["pourB","倒乙队的水"]],id=>poured.has(id)),ready:()=>poured.size===2,
    act(id) {if ((id==="pourA"||id==="pourB")&&!poured.has(id)) {poured.add(id);return [id];}}};
  return lesson("water-race",[
    ["先猜猜","guess","谁运的水更多？","换相同的杯子",prediction(teams,containers,k=>{guess=k;})],
    ["倒一倒","test","给两队换成相同的杯子","比较两队",lab],
    ["比多少","compare","读一读水位","保存比赛记录",questions(voice,[{cue:"compare",answers:teams,correct:"teamB"},{cue:"why",answers:[["looks","只看原来哪个杯子高"],["equal","相同的杯子里比水位"]],correct:"equal"}],containers)]
  ],"我的运水比赛记录",()=>containers()+slip("用数据来看","我猜的是"+(guess==="teamA"?"甲队":"乙队")+"。换成相同的杯子，甲队 3 格，乙队 4 格。"));
}

export function waterFeatures() {
  const voice=voiceOf("water-features");
  const samples:Choice[]=[["milk","甲瓶"],["vinegar","乙瓶"],["pure","丙瓶"],["salt","丁瓶"],["juice","戊瓶"]];
  function bottles(active:string) {
    return '<div class="bottle-line">'+samples.map(([id,label],i)=>`<span class="sample-bottle ${id===active?"active":""}" style="--fluid:${["#f3f0df","#c5e1e5","#c5e1e5","#c5e1e5","#efae51"][i]}"><span></span><b>${label}</b></span>`).join("")+"</div>";
  }
  return lesson("water-features",[
    ["看纯水","look","怎样描述这杯纯水？","查五瓶记录",observations(voice,[["color","看颜色"],["clear","看条纹"],["smell","查气味"],["taste","读味道记录"]],()=>plate("water","饮用纯水 · 透过水杯看条纹"))],
    ["查样品","lab","五个样品各有什么线索？","找出纯水",observations(voice,samples.map(([id,label])=>[id,label]),bottles)],
    ["辨一辨","identify","综合线索来判断","收好观察卡",questions(voice,[{cue:"identify",answers:samples,correct:"pure"},{cue:"safe",answers:[["sip","喝一口试试"],["ask","保留标签，请老师核实"]],correct:"ask"}],()=>bottles(""))]
  ],"我的水样观察卡",()=>plate("water","丙瓶 · 饮用纯水")+slip("四条观察线索","无色、透明、无气味、无味道。陌生液体不品尝。"));
}
