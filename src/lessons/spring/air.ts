import { buttons, lesson, observations, options, option, ordered, plate, prediction, questions, slip, tally, voiceOf, type Task } from "./workbench";

function bottleDemo(closed: boolean, pressed: boolean, submerged=false): string {
  const body=pressed&&!closed?"M92 37Q92 44 81 50Q70 59 90 71Q100 79 85 89L80 106Q79 116 94 116H134Q148 116 145 105L141 93Q130 79 138 69Q153 53 137 47L129 37Z":"M92 37Q92 43 78 50Q70 54 70 65V108Q70 116 80 116H141Q150 116 150 107V63Q150 53 138 46L129 37Z";
  const bubbles=submerged&&!closed&&pressed?'<g class="bubble-rise" fill="#effaff" stroke="#4789a5"><circle cx="133" cy="46" r="4"/><circle cx="148" cy="39" r="6"/><circle cx="136" cy="27" r="3"/><circle cx="154" cy="19" r="3"/></g>':"";
  return `<svg class="spring-diagram" data-bottle data-closed="${closed}" data-pressed="${pressed}" data-submerged="${submerged}" viewBox="0 0 230 135" role="img" aria-label="${submerged?"水下的瓶口":closed?"盖紧的软瓶":"开口的软瓶"}"><rect width="230" height="135" rx="14" fill="#e8f5f7"/>${submerged?'<path d="M0 17Q45 11 90 17T180 17T230 16V135H0Z" fill="#a3d7e7"/>':""}<g transform="${submerged?"rotate(24 112 65)":"rotate(0)"}"><path d="${body}" fill="#f9ffff" fill-opacity=".7" stroke="#46788c" stroke-width="3"/><path d="M94 38V25H126V38" fill="none" stroke="#46788c" stroke-width="3"/>${closed?'<rect x="90" y="19" width="41" height="11" rx="3" fill="#347caf"/>':""}</g>${bubbles}</svg>`;
}
export function airBottle() {
  const voice=voiceOf("air-in-bottle"), tested=new Set<string>();
  let guessed="",closed=true,pressed=false,bubbles=false;
  const lab:Task={
    view:()=>bottleDemo(closed,pressed)+buttons([["closed","盖紧"],["open","打开"]],id=>id===(closed?"closed":"open"))+options(option("squeeze","轻压瓶身"))+tally(tested.size,2),
    ready:()=>tested.size===2,
    act(id) {
      if (id==="closed"||id==="open") {closed=id==="closed";pressed=false;return [id];}
      if (id==="squeeze") {pressed=true;tested.add(closed?"closed":"open");return [closed?"firm":"flat"];}
    }
  };
  let solved=false,tankClosed=false,tankPressed=false;
  const tank:Task={
    view:()=>bottleDemo(tankClosed,tankPressed,true)+buttons([["closed","盖紧"],["open","打开"]],id=>id===(tankClosed?"closed":"open"))+
      options(option("bubble","轻压水中的瓶子"))+(bubbles?slip("水下观察",voice.bubbles)+buttons([["water","原来装满了水"],["air","原来瓶里有空气"]],id=>solved&&id==="air"):""),
    ready:()=>solved,
    act(id) {
      if(id==="open"||id==="closed"){tankClosed=id==="closed";tankPressed=false;return [id];}
      if(id==="bubble"){tankPressed=true;if(tankClosed)return ["firm"];bubbles=true;return ["bubbles","why"];}
      if (bubbles && (id==="air"||id==="water")) {solved=id==="air";return [solved?"sharedYes":"sharedRetry"];}
    }
  };
  return lesson("air-in-bottle",[
    ["猜一猜","guess","空瓶里面有什么？","轻压软瓶",prediction([["air","里面有空气"],["nothing","什么也没有"]],()=>plate("bottle","水喝完的透明软瓶"),id=>{guessed=id;})],
    ["压一压","test","开盖、盖紧，有什么不同？","放进水里看",lab],
    ["看气泡","bubble","给猜想找证据","记下发现",tank]
  ],"我的空瓶证据卡",()=>bottleDemo(false,true,true)+slip("我的猜想",guessed==="air"?"我猜瓶子里有空气。":"我猜瓶子里什么也没有。")+
    slip("我的证据","把瓶口放进水里，轻轻一压，气泡就冒出来了。原来瓶子里装着空气。"));
}

export function airHunt() {
  const voice=voiceOf("air-hunt"), places=new Set<string>();let place="",swept=false,tied=false;
  function bagView() {
    if (!place) return plate("air-bag","观察工具 · 能兜住空气的袋子");
    const shape=tied?"M73 31Q60 44 53 91Q54 110 73 112H153Q170 110 167 91Q162 53 148 31Z":
      swept?"M60 29Q48 69 57 104Q105 118 167 106Q180 82 161 29":"M67 27L73 107Q107 110 122 101L112 29";
    const label=tied?"捏紧口，空气留在袋里":swept?"袋口敞开，已经兜过空气":"袋口敞开，准备兜空气";
    return `<figure class="spring-plate" data-air-bag data-swept="${swept}" data-tied="${tied}"><svg class="spring-diagram" role="img" aria-label="${label}" viewBox="0 0 218 130"><rect width="218" height="130" fill="${place==="room"?"#e9f2f9":"#e0eee2"}"/><path d="${shape}" fill="#c7e9ee" fill-opacity=".8" stroke="#608e9d" stroke-width="3"/><path d="${tied?"M73 31Q108 36 148 31":swept?"M60 29Q108 44 161 29":"M67 27Q82 34 112 29"}" fill="none" stroke="${tied?"#ad6149":"#739ba7"}" stroke-width="4"/></svg><figcaption>${place==="yard"?"操场":"教室"} · ${label}</figcaption></figure>`;
  }
  const hunt:Task={
    view:()=>bagView()+
      buttons([["room","教室"],["yard","操场"]],id=>id===place)+
      (place?options(option("sweep","张开袋口兜一兜"),option("tie","捏紧袋口")):"")+
      slip("找过的地方",[...places].map(k=>k==="room"?"教室":"操场").join("　·　")||"先选一个地方。")+tally(places.size,2),
    ready:()=>places.size===2,
    act(id) {
      if (id==="room"||id==="yard") {place=id;swept=tied=false;return [id];}
      if (!place) return;
      if (id==="sweep") {swept=true;tied=false;return ["sweep"];}
      if (id==="tie") {if (!swept) return ["first"];tied=true;places.add(place);return ["tie"];}
    }
  };
  return lesson("air-hunt",[
    ["兜空气","bag","哪里能兜到空气？","换个工具",hunt],
    ["找证据","tools","怎样看见空气在动？","用在生活里",observations(voice,[["fan","用扇子扇"],["syringe","用无针注射器推气"]],active=>`<div class="ribbon-demo ${active?"blown":""}"><span class="streamer"></span><b>${active==="syringe"?"推气口":active==="fan"?"扇子扇风":"观察纸条"}</b></div>`)],
    ["用一用","quilt","怎样把棉被收得更薄？","收好发现",ordered([["thin","看到棉被变薄"],["bag","把棉被装进袋"],["pump","密封后抽出空气"]],["bag","pump","thin"],"收纳顺序")]
  ],"我在两处找到了空气",()=>plate("air-bag","教室和操场都找得到空气")+slip("看不见，也能找到","用袋子能兜住空气。让空气流动，还能看到纸条摆动。"));
}

export function airFeatures() {
  const voice=voiceOf("air-features"), shapes=new Set<string>();let bag="",released=false;
  const lab:Task={
    view:()=>`<div class="bag-and-fan" data-shape="${bag}" data-released="${released}"><div class="inflated-bag ${released||!bag?"empty":bag}" role="img" aria-label="${released?"放气后":bag==="round"?"圆气袋":bag==="long"?"长气袋":"空袋"}"></div><div class="fan-disc ${released?"spin":""}">✣</div></div>`+
      buttons([["round","给圆气袋充气"],["long","给长气袋充气"]],id=>shapes.has(id))+options(option("release","打开气口"))+tally(shapes.size,2),
    ready:()=>shapes.size===2&&released,
    act(id) {
      if (id==="long"||id==="round") {bag=id;released=false;shapes.add(id);return [id];}
      if (id==="release") {if (!bag) return ["empty"];released=true;return ["release"];}
    }
  };
  return lesson("air-features",[
    ["比特征","look","清洁空气和纯水有哪些相同点？","给气袋充气",observations(voice,[["color","颜色"],["clear","透明"],["smell","气味和味道"]],()=>plate("water","对照样品 · 纯水和周围的清洁空气"))],
    ["变形状","shape","换种袋子，空气是什么形状？","说出证据",lab],
    ["说证据","decide","纸风车为什么转起来？","收好空气卡",questions(voice,[{cue:"decide",answers:[["still","气袋挂着不动"],["turn","放气时风车转动"]],correct:"turn"},{cue:"shapeQ",answers:[["fixed","总是圆形"],["varies","形状会随气袋改变"]],correct:"varies"}],()=>plate("pinwheel","收集空气流动的证据"))]
  ],"我的空气特征卡",()=>plate("pinwheel","流动的空气能推动风车")+slip("空气是气体","没有固定形状，会流动。清洁空气无色、透明、无味。"));
}
