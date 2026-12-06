// Run with playwright-cli on a fresh profile at dist/lessons/dx-g1a-2-2.html.
async (page,snapshot) => {
  const url=page.url(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const go=id=>page.goto(new URL("dx-g1a-"+id+".html",url).href);
  const assert=(ok,why)=>{if(!ok)throw Error(why+" at "+page.url());};
  const pick=async key=>{
    const label=page.locator('[data-model-key="'+key+'"]:visible').first(),plain=page.locator('#field [data-choice="'+key+'"]:visible').first();
    await (await plain.count()?plain:label).click();
  };
  const next=()=>page.locator("#next").click();
  const settled=()=>page.waitForFunction(()=>document.querySelector("#workbench-stage")?.dataset.motion==="settled");
  const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  // These specialist scenes position DOM labels at the mesh or tray's projected anchor.
  async function projected(id){
    await page.locator("#stage").scrollIntoViewIfNeeded();await frame();
    return page.evaluate(id=>{
      const r=document.querySelector("#stage").getBoundingClientRect(),tag=document.getElementById(id);
      return {x:r.x+parseFloat(tag.style.left),y:r.y+parseFloat(tag.style.top)};
    },id);
  }
  const field = page.locator("#field");
  const camera = page.locator(".field-camera button");
  const album = page.locator(".field-album");
  for (const [i, key] of ["fish","butterfly"].entries()) {
    await field.locator('[data-choice="'+key+'"]').click();
    if (await page.locator("body").getAttribute("data-renderer") === "3d") {
      await field.locator("[data-motion]").fill(i ? "85" : "20");
      await page.locator("#workbench-angle").click();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    await camera.first().click();
  }
  await page.reload();
  await camera.last().click();
  const pictures = await album.locator("figure img").evaluateAll(imgs => imgs.map(img => img.getAttribute("src")));
  if (pictures.length !== 2 || pictures[0] === pictures[1]) throw Error("Expected two different saved observations.");
  await album.locator(":scope > button").click();
  await page.locator("#pinyin-toggle").uncheck();
  if (await camera.last().locator("rt").first().isVisible()) throw Error("Camera reading switch did not update.");
  for(const [animal,word] of [["fish","摆尾转弯"],["snail","腹足缓行"],["butterfly","停栖合翅"]]){
    await pick(animal);await field.locator("[data-motion]").fill("72");
    await page.waitForFunction(w=>document.querySelector("#workbench-canvas").getAttribute("aria-label")===w+" 72%",word);
  }
  if(snapshot)await snapshot(page,6,"animal");
  await go("2-3");await pick("sparrow");await next();await pick("beak");await pick("feather");await settled();
  assert(await page.locator("#next").isEnabled(),"Bird clues missing");
  await go("3-2");for(const k of ["东","北"])await pick(k);await next();for(const k of ["place-1","place-5"])await pick(k);await next();
  assert(await field.locator("[data-route]").getAttribute("data-goal")==="0","Campus goal missing");
  await page.waitForFunction(()=>document.querySelector("#workbench-canvas").getAttribute("aria-label").includes("目标草地第 1 格"));
  if(snapshot)await snapshot(page,9,"goal");
  for(const k of ["up","up","left"])await pick(k);await settled();
  assert((await page.locator("#workbench-canvas").getAttribute("aria-label")).includes("当前第 1 格，面向西"),"Campus arrival heading");
  assert(await page.locator("#next").isEnabled()&&!await field.locator("[data-choice=up]").count(),"Route continued after arriving");
  await pick("rewind");assert(await field.locator("[data-route]").getAttribute("data-route")==="7","Rewind did not reset footsteps");
  await go("3-1");await pick("place-1");await pick("place-3");await next();
  await page.locator('[data-grip="肩膀"]').focus();await page.keyboard.press("Enter");await pick("place-3");await next();
  assert(await field.locator("[data-route]").getAttribute("data-goal")==="2","Frog goal missing");
  for(const k of ["right","right","up","up"])await pick(k);
  assert(await page.locator("#next").isEnabled(),"Frog route not complete");
  await go("3-3");await page.emulateMedia({reducedMotion:"no-preference"});await pick("morning");await settled();
  const shade=()=>page.locator("#workbench-canvas").getAttribute("aria-label");
  assert(Number((await shade()).split(" ").at(-1))>0,"Morning shadow points toward light");
  const dial=field.locator("[data-sun-time]");
  await dial.fill("73");await page.waitForFunction(()=>document.querySelector("#workbench-canvas").getAttribute("aria-label").includes("时刻 73%"));
  const sun=page.locator('[data-grip="太阳"]');await sun.scrollIntoViewIfNeeded();const box=await sun.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2-62,box.y+box.height/2,{steps:4});await page.mouse.up();
  assert(Number(await dial.inputValue())<73,"Dragging the Sun did not set the time control");
  await pick("afternoon");await page.emulateMedia({reducedMotion:"reduce"});await settled();
  assert(Number((await shade()).split(" ").at(-1))<0,"Afternoon shadow did not reverse");
  if(snapshot)await snapshot(page,10,"shadow");
  await go("4-2");const moon=await page.evaluate(()=>{
    const key="day22";document.querySelector('#choices [data-choice="'+key+'"]').click();
    const canvas=document.querySelector("#stage"),title=canvas.getAttribute("aria-label");let image="";
    canvas.dispatchEvent(new CustomEvent("observation-photo",{detail:url=>image=url}));
    document.querySelector(".field-camera button").click();
    return {title,image:image.startsWith("data:image/"),date:document.querySelector(".date-tag.active")?.dataset.date};
  });
  assert(moon.title==="农历二十二 · 地球视角"&&moon.date==="day22"&&moon.image,"First-frame moon date/phase mismatch");
  if(snapshot)await snapshot(page,12,"moon");
  for(const k of ["day3","day8","day15"])await page.locator('#choices [data-choice="'+k+'"]').click();
  await page.locator("#advance").click();
  for(const k of ["day3","day8","day15"])await page.locator('#choices [data-choice="'+k+'"]').click();
  assert(await page.locator("#advance").isVisible(),"Moon ordering failed");
  await go("reflection");for(const k of ["bud","opening","bloom"])await pick(k);await next();
  await pick("opened");assert(await page.locator("#next").isEnabled(),"Dated blossom comparison failed");
  await go("1-3");await pick("apple");await next();for(const k of ["Look","Touch","Smell"])await pick(k);await next();await pick("banana");await next();await next();await pick("plate");
  const slice=page.locator('[data-grip="苹果片"]');await slice.focus();await page.keyboard.press("Enter");
  await page.locator('[data-drop-spot="5格"]').click();
  assert(await field.locator('[data-slot="4"]').getAttribute("data-fruit")==="apple","Wrong plate slot");
  await pick("undoPiece");assert(await field.locator('[data-slot="4"]').getAttribute("data-fruit")==="","Undo kept slice");
  for(let i=0;i<6;i++)await pick("piece-banana");
  assert(await field.locator('[data-choice="piece-banana"]').isDisabled(),"Full plate allowed more fruit");
  await go("experience");
  const draw=async()=>{const pad=page.locator("#sheet");await pad.scrollIntoViewIfNeeded();const r=await pad.boundingBox();await page.mouse.move(r.x+r.width*.4,r.y+r.height*.4);await page.mouse.down();await page.mouse.move(r.x+r.width*.6,r.y+r.height*.6,{steps:4});await page.mouse.up();};
  await draw();await next();for(const k of ["feelers","body","legs"])await page.locator('#field [data-part="'+k+'"]').click();
  await next();await draw();await next();assert(await field.locator(".sketch-mini path").count()===2,"Ant drawing lost strokes");
  await go("1-1");await page.locator('[data-pick=real]:visible').click();
  await page.locator("[data-method=weigh]").click();await frame();
  const stage=page.locator("#stage");
  const panState=()=>page.evaluate(()=>{
    const pt=id=>{const s=document.getElementById(id).style;return [parseFloat(s.left),parseFloat(s.top)];};
    const [lx,ly]=pt("pan-left"),[rx,ry]=pt("pan-right"),[ax]=pt("label-real"),[bx]=pt("label-model");
    return {realLeft:Math.abs(ax-lx)<Math.abs(ax-rx),modelLeft:Math.abs(bx-lx)<Math.abs(bx-rx),tilt:ly-ry};
  });
  async function placeApple(target,cancel=false){
    const a=await projected("label-real");
    await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(a.x+15,a.y-12,{steps:2});
    const b=await projected(target);
    await page.mouse.move(b.x,b.y,{steps:6});
    assert(await stage.evaluate(s=>s.classList.contains("dragging")),"Apple did not lift from its pan");
    if(cancel)await stage.dispatchEvent("pointercancel",{pointerId:1,isPrimary:true,pointerType:"mouse"});
    await page.mouse.up();await frame();
  }
  const initial=await panState();
  assert(initial.realLeft&&!initial.modelLeft,"Starting samples are on the wrong pans");
  await placeApple("pan-right",true);const cancelled=await panState();
  assert(cancelled.realLeft&&!cancelled.modelLeft&&Math.abs(cancelled.tilt-initial.tilt)<1,"Cancelled drag changed the loaded pans");
  await placeApple("pan-right");const swapped=await panState();
  assert(!swapped.realLeft&&swapped.modelLeft&&swapped.tilt<initial.tilt-2,"Moving real apple did not exchange and tilt the two pans "+JSON.stringify({initial,swapped}));
  await placeApple("pan-left");const restored=await panState();
  assert(restored.realLeft&&!restored.modelLeft&&Math.abs(restored.tilt-initial.tilt)<1,"Returning the apple did not reverse the tilt");
  for(const m of ["look","smell","touch"])await page.locator('[data-method='+m+']').click();
  await page.locator("#advance").click();await page.locator('[data-pick=real]:visible').click();
  await page.locator("#advance").click();await page.locator("[data-evidence=flesh]").click();await page.locator("#replay").click();
  assert(await page.locator('[data-pick=real]:visible').count()>0,"Fruit did not reset");
  if(/^https?:/.test(url)){
    const completed=()=>JSON.parse(localStorage.getItem("science-bag.progress.daxiang.g1a")||"[]").filter(id=>id==="dx-g1a-1-1").length===1;
    await page.waitForFunction(completed);await page.reload();
    assert(await page.evaluate(completed),"Reload lost or duplicated the completed autumn lesson");
  }
  await go("1-2");
  const mute=page.locator("#mute-voice"),menu=page.locator("details.tool-menu summary");
  if(await mute.getAttribute("aria-pressed")!=="true"){
    if(!await mute.isVisible())await menu.click();
    await mute.click();
    if(await mute.isVisible())await menu.click();
  }
  for(const a of ["showCaption","guessRing"])await page.locator('[data-act='+a+']').click();
  await page.locator("#advance").click();
  async function pressSponge(){
    const block=await projected("label-sponge"),size=await stage.boundingBox();
    for(const [dx,dy] of [[.035,.050],[.020,.032],[.005,.070],[.038,-.028],[0,-.056],[.022,.11]]){
      await page.mouse.move(block.x+size.width*dx,block.y+size.height*dy);await page.mouse.down();
      if(await stage.evaluate(s=>s.classList.contains("dragging")))return;
      await page.mouse.up();
    }
    throw Error("Sponge did not receive the press");
  }
  await pressSponge();await page.mouse.up();
  assert(await page.locator("[data-act=pressSponge]").getAttribute("aria-pressed")==="true","A short press did not discover the sponge");
  await pressSponge();await page.waitForTimeout(630);
  assert(await stage.evaluate(s=>s.classList.contains("dragging")),"Long squeeze lost contact");
  await page.mouse.up();assert(await page.locator('#note-list [data-sense=skin]').count()===1,"Two squeezes duplicated the observation");
  await page.locator("[data-act=lookColor]").click();
  await page.locator("#advance").click();for(const a of ["smellOrange","tasteBanana"])await page.locator('[data-act='+a+']').click();
  assert(await page.locator("#advance").isVisible(),"Senses evidence missing");
  await go("4-1");for(const k of ["crescent","advance","reveal"])await page.locator(k==="advance"?"#advance":'#choices [data-choice="'+k+'"]').click();
  await stage.scrollIntoViewIfNeeded();await frame();const windowBox=await stage.boundingBox();
  const middle={x:windowBox.x+windowBox.width*.5,y:windowBox.y+windowBox.height*.50};
  await page.mouse.move(middle.x,middle.y);await page.mouse.down();await page.mouse.move(middle.x+53,middle.y,{steps:5});
  assert(await stage.evaluate(s=>s.classList.contains("dragging")),"Revealed Moon could not be turned");
  await page.mouse.up();assert(!await stage.evaluate(s=>s.classList.contains("dragging")),"Moon stayed attached after release");
  await page.locator('#choices [data-choice=full]').click();
  await go("4-3");for(const k of ["night","day","advance","day","night","advance","reveal","possible"])await page.locator(k==="advance"?"#advance":'#choices [data-choice="'+k+'"]').click();
  assert(await page.locator("#advance").isVisible(),"Daytime moon evidence missing");assert(!errors.length,errors.join(" / "));
  console.log("Autumn album, animal motion, ant drawings, platter, maps, sun, moon, diary and specialist regressions passed");
}

