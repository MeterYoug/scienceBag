// Open dist/index.html in Playwright CLI, then run:
// playwright-cli run-code --filename scripts/test-renjiao-unit.js
async (page, options={}) => {
  const root = await page.evaluate(() => new URL(".", location.href).href);
  const entry = root + "index.html";
  const context = await page.context().browser().newContext({viewport:{width:390,height:844}, reducedMotion:"reduce"});
  try {
    const tab = await context.newPage();
    await tab.addInitScript(() => {
      if(location.protocol==="about:")return;
      localStorage.setItem("science-bag.settings.bag-muted","on");
    });
    const action = name => tab.getByRole("button",{name,exact:true}).click();
    const phase = state => tab.locator(`#bench[data-phase="${state}"]`).waitFor();
    const check = (condition,message) => { if(!condition) throw new Error(message); };
    const go=file=>tab.goto(root+"lessons/"+file+".html");
    const shot=async name=>{if(options.shot)await options.shot(tab,name);};
    await go("g1a-review-1");
    check(await tab.getByRole("link",{name:"去玩纸鱼"}).isVisible(),"Empty original review must link to the experiment");
    await tab.goto(entry);
    await tab.locator('.edition-tabs [data-edition="renjiao"]').click();
    check((await tab.locator("#flower-count").innerText())==="0／16","Shelf should count all sixteen first-volume activities");
    await tab.locator("#catalog-shortcut").click();
    await tab.locator("#search-toggle").click();
    await tab.locator("#search").fill("不倒翁");
    await tab.locator("#search-results button").click();
    await tab.locator("#launch").click();
    await phase("assemble");
    await action("合上外壳");
    const grip=await tab.locator('.grab-hint[data-anchor="body"]').boundingBox();
    check(grip,"No physical body grip");await tab.mouse.click(grip.x+grip.width/2,grip.y+grip.height/2);
    await phase("assemble");
    await action("合上外壳");
    check((await tab.locator("#feedback").innerText()).includes("换一个"),"Identical settings should require another trial");
    await action("上部卡槽");
    await action("合上外壳");
    await action("轻推并松手");
    await phase("compare");
    await action("第二次");
    check((await tab.locator("#feedback").innerText()).includes("再看一看"),"Incorrect answer should retain the comparison");
    await tab.emulateMedia({reducedMotion:"no-preference"});
    await action("慢放第1次");
    await phase("replay");
    await tab.reload();
    await phase("replay-paused");
    await action("重新回放");await tab.emulateMedia({reducedMotion:"reduce"});
    await phase("compare");
    await action("第一次");
    await phase("complete");
    // Leaving the very instant the reward is displayed used to lose the completion.
    await tab.locator("#return-catalog").click();
    check(await tab.locator("#done-badge").isVisible(),"Completion was lost on immediate navigation");
    await go("g1a-review-1");
    await action("不倒翁记录");
    await action("第一次");
    await action("我还不确定");
    await action("把配重放低，小企鹅能重新站稳");
    await phase("complete");
    const saved = await tab.evaluate(() => ({
      own:JSON.parse(localStorage.getItem("science-bag.progress.g1a") || "[]"),
      other:localStorage.getItem("science-bag.progress.daxiang.g1a")
    }));
    check(saved.own.includes("g1a-02") && saved.own.includes("g1a-review-1") && !saved.other,"Progress crossed editions");
    await go("g1a-03");
    await action("风的强弱");
    for(const setting of ["弱风","强风"]){
      await action(setting);
      if(setting==="弱风"){await tab.locator("#bench").focus();await tab.keyboard.press("Enter");}
      else {const rotor=await tab.locator('.grab-hint[data-anchor="rotor"]').boundingBox();await tab.mouse.click(rotor.x+rotor.width/2,rotor.y+rotor.height/2);}
      await phase("photo");await action("保存回放");
    }
    await phase("compare");
    const hasImages=await tab.evaluate(async()=>{
      const pair=JSON.parse(localStorage.getItem("science-bag.renjiao.g1a.evidence.wheel"));
      return Promise.all(pair.map(async trial=>{
        const img=new Image();img.src=trial.image;await img.decode();
        const canvas=document.createElement("canvas");canvas.width=img.width;canvas.height=img.height;
        const g=canvas.getContext("2d");g.drawImage(img,0,0);
        return g.getImageData(img.width/2,img.height/2,1,1).data[3]===255;
      }));
    });
    check(hasImages.every(Boolean),"Both saved records must contain the rendered windmill");
    await shot("unit-wheel-pair");await action("同时回放");
    await tab.getByRole("button",{name:"再看一次",exact:true}).waitFor();
    check((await tab.locator(".wheel-frames b").allTextContents()).join(",")==="1 圈,4 圈","Replay must reproduce both measured counts");
    await action("第二次");await phase("complete");
    await go("g1a-review-1");
    await action("纸风车记录");await action("第一次");await phase("evidence");
    await action("第二次");await phase("remember");await action("我还不确定");
    await action("方向相同，强风时转得更多");await phase("complete");
    await go("g1a-01");
    for(const label of ["右边的鱼","左边试钓","右边试钓","左鱼内部","右鱼内部","鱼竿线头","验证猜想","纸片","钢制回形针","向上提磁铁"])await action(label);
    await phase("complete");
    const pairs=await tab.evaluate(()=>Object.fromEntries(["fish","tumbler","wheel"].map(k=>[k,JSON.parse(localStorage.getItem("science-bag.renjiao.g1a.evidence."+k))])));
    check(pairs.fish[0].result===1&&pairs.fish[1].result===0&&pairs.fish.every(t=>t.motion.before&&t.motion.during),"Original magnet/material evidence");
    check(pairs.tumbler.every(t=>t.motion.mid>0)&&pairs.wheel.every(t=>t.wind.seconds===2&&t.wind.curve==="spin-up"),"Missing deterministic conditions");
    await go("g1a-review-1");await action("纸鱼记录");await action("动作前");await action("过程中");await action("稳定后");
    await shot("unit-fish-pair");
    await tab.evaluate(pair=>localStorage.setItem("science-bag.renjiao.g1a.evidence.wheel",JSON.stringify(pair.map(({wind,...old})=>old))),pairs.wheel);
    await go("g1a-review-1");await action("纸风车记录");await tab.emulateMedia({reducedMotion:"no-preference"});await action("同时回放");
    await tab.waitForFunction(()=>{const t=parseFloat(document.querySelector(".wheel-clock").textContent);return t>=.6&&t<1.5;});
    const linear=await tab.evaluate(()=>({t:parseFloat(document.querySelector(".wheel-clock").textContent),n:parseInt(document.querySelectorAll(".wheel-frames b")[1].textContent)}));
    check(Math.abs(linear.t*2-linear.n)<1.11,"Legacy replay lost linear phase");
    await tab.emulateMedia({reducedMotion:"reduce"});await tab.waitForFunction(()=>document.querySelector(".wheel-clock").textContent.startsWith("2.0"));
    await tab.evaluate(()=>localStorage.setItem("science-bag.renjiao.g1a.evidence.fish","[{bad"));
    await go("g1a-review-1");check(await tab.getByRole("link",{name:"去玩纸鱼"}).isVisible(),"Corrupt old record should be recoverable");
    await go("g1a-01-classic");await tab.locator('[data-fish="A"]').click();await tab.locator("[data-next]").click();
    await tab.emulateMedia({reducedMotion:"no-preference"});
    await tab.locator('[data-fish="B"]').focus();await tab.keyboard.press("Enter");
    await tab.waitForFunction(()=>document.querySelector('[data-fish="B"]').getAttribute("aria-label").includes("钓起来"));
    const delta=await tab.evaluate(()=>{const tip=document.querySelector("[data-face]").getBoundingClientRect(),fish=document.querySelector('[data-fish="B"] img').getBoundingClientRect();
      return Math.hypot(tip.left-fish.left-fish.width*.45,tip.top-fish.top-fish.height*.32);});
    check(delta<3,"Classic rod and lifted fish separated by "+delta);await shot("classic-contact");
    await tab.locator('[data-fish="A"]').click();await tab.emulateMedia({reducedMotion:"reduce"});
    await tab.waitForFunction(()=>document.querySelector('[data-fish="A"]').getAttribute("aria-label").includes("留在水里"));
    check(await tab.locator('[data-fish="A"] img').evaluate(el=>!el.style.transform),"Nonmagnetic fish moved");
    for(const selector of ["[data-next]",'[data-inspect="fish"]','[data-inspect="rod"]','input[value="clip"]',"[data-next]","[data-cup]","[data-next]"])await tab.locator(selector).click();
    check(await tab.locator(".discovery").isVisible(),"Classic fishing incomplete");
    const offline=await browserContext();
    async function browserContext(){
      const ctx=await page.context().browser().newContext({offline:true,hasTouch:true,reducedMotion:"reduce"});
      try{
        await ctx.addInitScript(()=>{if(location.protocol==="about:")return;localStorage.setItem("science-bag.settings.bag-muted","on");
          const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return k.startsWith("webgl")?null:original.call(this,k,...a);};});
        const t=await ctx.newPage();const base=options.file??(entry.startsWith("file:")?entry:undefined);
        if(!base)return "requires file entry";
        const folder=await t.evaluate(href=>new URL(".",href).href,base);
        await t.goto(folder+"lessons/g1a-01-classic.html");await t.locator('[data-fish="B"]').tap();await t.locator('[data-next]').tap();
        const rod=await t.locator(".rod").boundingBox(),a=await t.locator('[data-fish="A"]').boundingBox();
        await t.mouse.move(rod.x+rod.width/2,rod.y+rod.height/2);await t.mouse.down();await t.mouse.move(a.x+a.width/2,a.y+a.height/2,{steps:6});await t.mouse.up();
        check((await t.locator('[data-fish="A"]').getAttribute("aria-label")).includes("留在水里"),"Classic drop failed");
        await t.locator('[data-fish="B"]').tap();check((await t.locator('[data-fish="B"]').getAttribute("aria-label")).includes("钓起来"),"Classic touch failed");
        await t.goto(folder+"lessons/g1a-03.html");await t.getByRole("button",{name:"迎风方向",exact:true}).tap();
        for(const label of ["斜对风","正对风"]){await t.getByRole("button",{name:label,exact:true}).tap();await t.getByRole("button",{name:"开始吹风",exact:true}).tap();await t.getByRole("button",{name:"保存回放",exact:true}).tap();}
        check((await t.locator(".wheel-frames b").allTextContents()).join(",")==="1 圈,4 圈","Offline directional wind results");
        return "file/offline, no WebGL, touch, opposite classic materials and 1/4 turns";
      }finally{await ctx.close();}
    }
    return {originalActivities:4,windCounts:[1,4],seconds:2,newCurve:true,oldLinear:true,classicContactErrorPixels:delta,offline};
  } finally {
    await context.close();
  }
}
