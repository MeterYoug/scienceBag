// Run with playwright-cli run-code on the local catalog in Chromium. The optional snapshot callback is for visual review.
async (page, snapshot, only, useTouch=false) => {
  const base=new URL("catalog.html",new URL(page.url().includes("/lessons/")?"../":"./",page.url()));
  const scenarios=[
    {before:["cup1"],kind:"drop",grip:"探头",spot:"cup1",rest:"cup2 cup3 cup4"},
    {before:["axle bucket trough","axle bucket trough"],prep:"low",kind:"turn",grip:"摇轮",rest:"turn"},
    {before:["teamA"],kind:"drop",grip:"甲队",spot:"pourA",wrong:"乙量杯",rest:"pourB"},
    {before:["color clear smell taste"],kind:"drop",grip:"甲瓶",spot:"milk",rest:"vinegar pure salt juice"},
    {before:["nothing"],prep:"closed",kind:"hold",grip:"挤瓶身",rest:"open squeeze"},
    {before:[],prep:"room",kind:"swipe",grip:"兜空气",rest:"tie yard sweep tie"},
    {before:["color clear smell"],prep:"round",kind:"drop",grip:"袋口",spot:"release",rest:"long release"},
    {before:[],kind:"drop",grip:"观察镜",spot:"root",rest:"stem leaf ear"},
    {before:[],kind:"drop",grip:"观察镜",spot:"tree",rest:"berry"},
    {before:["petals leaflets center"],kind:"drop",grip:"观察镜",spot:"pink",rest:"purple"},
    {before:["iron"],kind:"drop",grip:"磁铁",spot:"iron",rest:"wood copper nickel alu"},
    {before:[],kind:"drop",grip:"移磁铁",spot:"gap2",rest:""},
    {before:["pond clip"],kind:"drop",grip:"青蛙",spot:"right",rest:"right right up up"},
    {before:["eyes lens fast","galileo hubble dish","lens fast eyes"],kind:"drop",grip:"温度计",spot:"temp",rest:"wheat water"}
  ];
  const assert=(ok,message)=>{if(!ok)throw Error(message+" at "+page.url());};
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&/WebGLProgram|Shader Error/.test(m.text()))errors.push(m.text());});
  const cdp=useTouch?await page.context().newCDPSession(page):null;
  async function finger(type,x,y){
    if(cdp)return cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"||type==="touchCancel"?[]:[{x,y,id:1,radiusX:3,radiusY:3}]});
    if(type==="touchStart"){await page.mouse.move(x,y);await page.mouse.down();}
    else if(type==="touchMove")await page.mouse.move(x,y);
    else await page.mouse.up();
  }
  const center=async el=>{const b=await el.boundingBox();assert(b,"Hidden control");return {x:b.x+b.width/2,y:b.y+b.height/2};};
  async function clickSequence(seq){
    for(const key of seq.split(" ").filter(Boolean)){
      const tag=page.locator('[data-model-key="'+key+'"]:visible').first(),plain=page.locator('#field [data-choice="'+key+'"]:visible').first();
      await (await tag.count()?tag:plain).click();
    }
  }
  for(const [i,s] of scenarios.entries()){
    if(only&&!only.includes(i))continue;
    base.hash="spring/"+(i+1);await page.goto(base.href);await page.locator("#launch").click();
    await page.locator('body[data-renderer="3d"] #workbench-canvas').waitFor();
    for(const seq of s.before){await clickSequence(seq);await page.locator("#next").click();}
    if(s.prep)await clickSequence(s.prep);
    const stage=page.locator("#workbench-stage"),grip=stage.locator('[data-grip="'+s.grip+'"]');
    async function gesture(invalid=false){
      await stage.scrollIntoViewIfNeeded();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const from=await center(grip);await finger("touchStart",from.x,from.y);
      if(s.kind==="drop"){
        const dest=invalid?stage.locator('[data-drop-spot="'+s.wrong+'"]'):stage.locator('[data-drop-key="'+s.spot+'"]').first();
        await dest.waitFor({state:"visible"});
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const to=await center(dest);
        for(let n=1;n<=7;n++){
          const f=n/7;await finger("touchMove",from.x+(to.x-from.x)*f,from.y+(to.y-from.y)*f);
          if(snapshot&&!invalid&&n===(s.grip==="观察镜"?7:4))await snapshot(page,i,"action");
        }
      }else if(s.kind==="turn"){
        const ring=stage.locator(".crank-guide");const pivot=await center(ring);
        const radius=Math.hypot(from.x-pivot.x,from.y-pivot.y),angle=Math.atan2(from.y-pivot.y,from.x-pivot.x);
        for(let j=1;j<=32;j++){
          const a=angle+Math.PI*2*j/32;await finger("touchMove",pivot.x+radius*Math.cos(a),pivot.y+radius*Math.sin(a));
          if(snapshot&&j===14)await snapshot(page,i,"action");
        }
      }else if(s.kind==="swipe"){
        for(let n=1;n<=6;n++)await finger("touchMove",from.x+n*16,from.y);
        if(snapshot)await snapshot(page,i,"action");
      }else{
        if(invalid){await finger("touchEnd");return;}
        await page.waitForTimeout(660);if(snapshot)await snapshot(page,i,"action");
      }
      await finger("touchEnd");
    }
    if(i===0&&cdp){
      await stage.scrollIntoViewIfNeeded();
      const from=await center(grip);await finger("touchStart",from.x,from.y);
      await stage.locator('[data-drop-key="'+s.spot+'"]').waitFor();
      await finger("touchMove",from.x+25,from.y+15);await finger("touchCancel");
      assert(!await stage.locator(".tool-target").count()&&!await stage.locator(".tool-replay:visible").count(),"Cancelled touch changed the experiment");
    }
    if(s.wrong){
      const state=await page.locator("#field").innerText();
      await gesture(true);assert(await page.locator("#field").innerText()===state,"Wrong receiver changed the volume");
    }
    await gesture();await page.locator(".tool-replay").click({timeout:30000});
    const replay=page.locator("dialog.experiment-replay[open]");await replay.waitFor();
    const frames=replay.locator("div button");assert(await frames.count()>=2,"Missing before and after frames");
    await frames.first().click();const first=await replay.locator("img").getAttribute("src");
    await frames.last().click();const last=await replay.locator("img").getAttribute("src");
    assert(first?.startsWith("data:image/")&&last?.startsWith("data:image/"),"Missing local replay images");
    assert((await replay.locator("p").innerText()).trim(),"Missing experiment result");
    if(s.grip==="观察镜"){
      const detail=frames.nth(1);assert((await detail.innerText()).includes("镜"),"Missing lens detail in replay");
      await detail.click();assert(await replay.locator("img").getAttribute("src")!==last,"Lens view duplicated the full scene");
      if(snapshot)await snapshot(page,i,"detail");
      await frames.last().click();
    }
    if(snapshot)await snapshot(page,i,"result");
    await replay.locator(":scope > button").click();await clickSequence(s.rest);
    assert(await page.locator("#next").isEnabled(),"Gesture failed to advance lesson state");
    await page.locator("#next").click();assert(errors.length===0,errors.join(" / "));
    console.log("Hands-on experiment passed",i+1,s.grip);
  }
  const visit=async id=>{await page.goto(new URL("lessons/dx-g1b-"+id+".html",base).href);await page.locator("body[data-renderer='3d']").waitFor();};
  const pick=key=>page.locator('#field [data-choice="'+key+'"]').click();
  const label=()=>page.locator("#workbench-canvas").getAttribute("aria-label");
  const expectScene=async pattern=>page.waitForFunction(source=>new RegExp(source).test(document.querySelector("#workbench-canvas").getAttribute("aria-label")),pattern,{timeout:45000});
  const settled=()=>page.waitForFunction(()=>document.querySelector("#workbench-stage").dataset.motion==="settled",{},{timeout:45000});
  const next=()=>page.locator("#next").click();
  if(!only||only.includes(2)){
    await page.emulateMedia({reducedMotion:"no-preference"});
    await visit("1-2");await pick("teamA");await next();
    await expectScene("甲队源杯 3 格，量杯 0 格；乙队源杯 4 格，量杯 0 格");
    await pick("pourA");
    await expectScene("甲队源杯 [012][.]");
    assert((await label()).includes("乙队源杯 4 格，量杯 0 格"),"Idle team's water changed");
    if(snapshot){
      const image=await page.evaluate(()=>new Promise(resolve=>{
        function observe(){
          const canvas=document.querySelector("#workbench-canvas"),text=canvas.getAttribute("aria-label"),n=Number(text.match(/甲队源杯 ([.0-9]+)/)?.[1]);
          if(n<1.85&&n>.05){canvas.dispatchEvent(new CustomEvent("observation-photo",{detail:resolve}));return;}
          if(n===0){resolve("");return;}requestAnimationFrame(observe);
        }
        observe();
      }));
      await snapshot(page,2,"pouring",image);
    }
    await page.evaluate(()=>{for(const k of ["pourB","pourA","pourB"])document.querySelector('#field [data-choice='+k+']').click();});
    await settled();await expectScene("甲队源杯 0 格，量杯 3 格；乙队源杯 0 格，量杯 4 格");
    await page.locator(".tool-replay").click();
    const last=await page.locator(".experiment-replay[open] img").getAttribute("src");
    const stable=await page.evaluate(()=>{let image="";document.querySelector("#workbench-canvas").dispatchEvent(new CustomEvent("observation-photo",{detail:s=>image=s}));return image;});
    assert(last===stable,"Replay captured a frame before water settled");await page.locator(".experiment-replay[open] > button").click();
    await visit("1-2");await pick("teamB");await next();
    await page.evaluate(()=>{for(const k of ["pourB","pourA"])document.querySelector('#field [data-choice='+k+']').click();});
    await page.emulateMedia({reducedMotion:"reduce"});await expectScene("量杯 3 格；乙队源杯 0 格，量杯 4 格");
    if(snapshot)await snapshot(page,2,"instant");
    console.log("Independent transfers, original levels, re-click and mid-pour reduced motion passed");
  }
  if(!only||only.includes(4)){
    await visit("2-1");await pick("nothing");await next();await pick("squeeze");await pick("open");await pick("squeeze");await next();
    await pick("closed");await page.locator('[data-grip="挤瓶身"]').click();await expectScene("闭盖入水.*逸气 0");
    await pick("open");await page.locator('[data-grip="挤瓶身"]').focus();await page.keyboard.press("Enter");
    await expectScene("开盖入水.*逸气 8.*水进入瓶内");await pick("air");assert(await page.locator("#next").isEnabled(),"Open bottle evidence missing");
    await page.emulateMedia({reducedMotion:"no-preference"});
    const grip=page.locator('[data-grip="挤瓶身"]');await grip.scrollIntoViewIfNeeded();const p=await center(grip);
    await finger("touchStart",p.x,p.y);await expectScene("开盖入水.*逸气 [1-8]");await finger("touchEnd");
    await settled();console.log("Sealed/open mouth, tap, pressure and keyboard squeeze passed");
  }
  if(!only||only.includes(6)){
    await page.emulateMedia({reducedMotion:"no-preference"});
    await visit("2-3");for(const k of ["color","clear","smell"])await pick(k);await next();await pick("long");await pick("release");
    await expectScene("长袋.*受风转动");await expectScene("长袋，袋内气量 0%，风车惯性滑行");
    if(snapshot)await snapshot(page,6,"coast");
    await expectScene("长袋，袋内气量 0%，风车静止");await pick("release");await expectScene("受风转动");
    await page.emulateMedia({reducedMotion:"reduce"});await expectScene("长袋，袋内气量 0%，风车静止");console.log("Long pouch, jet, acceleration, coasting and replay passed");
  }
  if(!only||only.includes(11)){
    await visit("4-2");
    for(const n of [5,4,3,2,1]){
      await pick("gap"+n);await settled();await expectScene("相隔 "+n+" 格，回形针"+(n<=2?"贴住磁铁":"留在原处"));
      if(n>2)assert(!await page.locator("#next").isEnabled(),"Distant magnet attracted clip");
    }
    await next();await pick("paper");await expectScene("纸片，回形针贴在薄片近侧");await pick("plastic");await expectScene("塑料薄片，回形针贴在薄片近侧");
    await next();await pick("magnet");await pick("back");await expectScene("已在山顶对齐");
    assert(await page.locator("#next").isEnabled(),"Barrier or monkey did not finish");
  }
  if(!only||only.includes(12)){
    for(const [route,wall,moves] of [["pond","up",["right","right","right","up","up"]],["garden","up",["right","up","up","right","right"]]]){
      await page.emulateMedia({reducedMotion:route==="pond"?"no-preference":"reduce"});
      await visit("4-3");await pick(route);await pick("wood");assert(!await page.locator("#next").isEnabled(),"Wood moved frog");
      await pick("clip");await next();
      if(route==="pond")await pick("right");
      await pick(wall);await settled();
      const at=()=>page.locator(".maze-board").getAttribute("data-position");
      assert(await at()===(route==="pond"?"9":"8"),"Frog entered a rock");await pick("reset");
      for(const dir of moves)await pick(dir);
      await expectScene("第 4 格，板下磁铁与铁夹对齐");assert(await at()==="3","Frog missed goal");
      if(snapshot)await snapshot(page,12,route);
      await pick("reset");await expectScene("第 9 格，板下磁铁与铁夹对齐");assert(!await page.locator("#next").isEnabled(),"Reset retained arrival");
    }
    console.log("Both magnetic mazes, obstacles, finish and reset passed");
  }
  if(!only||only.includes(1)){
    await page.emulateMedia({reducedMotion:"no-preference"});await visit("1-1");
    for(let step=0;step<2;step++){for(const k of ["axle","bucket","trough"])await pick(k);await next();}
    await pick("low");await page.locator('[data-grip="摇轮"]').click();await expectScene("水轮转动 1 圈，接水盒 1 份水");
    await pick("reset");await pick("low");await page.evaluate(()=>{for(let i=0;i<2;i++)document.querySelector('#field [data-choice=turn]').click();});
    await expectScene("水轮转动 2 圈，接水盒 2 份水");
    await pick("reset");await pick("low");await pick("turn");await page.emulateMedia({reducedMotion:"reduce"});
    await expectScene("水轮转动 1 圈，接水盒 1 份水");if(snapshot)await snapshot(page,1,"instant");
    console.log("Water wheel single turn, consecutive turns, reset and instant volume passed");
  }
  assert(!errors.length,errors.join(" / "));if(cdp)await cdp.detach();
}
