// Start on the built book's index and run with playwright-cli run-code --filename.
async (page,options={})=>{
  const root=await page.evaluate(()=>new URL(".",location.href).href);
  const lesson=id=>root+"lessons/"+id+".html";
  await page.goto(root+"renjiao.html");
  const books=await page.locator("#books").evaluate(el=>JSON.parse(el.textContent));
  const browser=page.context().browser(),ctx=await browser.newContext({reducedMotion:"reduce"});

  if(options.models){
    const tab=await ctx.newPage();
    try{
      await tab.goto(lesson("g3a-09"));await tab.addScriptTag({content:options.models});
      const trialPairs=await page.evaluate(async()=>{
        const books=JSON.parse(document.getElementById("books").textContent),out=[];
        for(const b of Object.values(books))for(const u of b.units)for(const item of u.lessons){
          if(!item.number||["g1a-01","g1a-02","g1a-03"].includes(item.id))continue;
          const doc=new DOMParser().parseFromString(await (await fetch(item.href)).text(),"text/html");
          const st=JSON.parse(doc.querySelector("#study-data").textContent).studies[0];out.push(st);
        }return out;
      });
      let commands=0;
      for(let j=0;j<trialPairs.length;j+=8){
        await tab.goto(lesson("g3a-09"));await tab.addScriptTag({content:options.models});
        commands+=await tab.evaluate(studies=>{
          const c=document.createElement("canvas");c.style.cssText="width:360px;height:240px";document.body.append(c);
          const model=science.mountSeriesModel(c,()=>{});if(!model)throw Error("WebGL2 unavailable");
          let count=0;
          for(const study of studies)for(const [i,t] of study.trials.entries()){
            const run=science.trialRun(study.trials,i),opts=science.condition(t.model,study.id,i,run);
            model.set(t.model,opts,-.19);
            let once;
            for(let cycle=0;cycle<2;cycle++){
              const frames=[0,.45,1].map(f=>{model.seek(f);const r=model.read();if(r.fraction!==f||Object.values(r).some(v=>typeof v==="number"&&!Number.isFinite(v)))throw Error(study.id+" invalid physical readout");return r;});
              const [start,mid,end]=frames;
              const expect=(yes,m)=>{if(!yes)throw Error(study.id+" "+t.model+" "+m+" "+JSON.stringify(frames));};
              switch(study.id){
                case "g1a-07":expect(i?end.travel>mid.travel&&mid.travel>start.travel:end.travel===0,"swimming direction");break;
                case "g2a-08":case "g3a-01":expect(!start.attracted&&end.attracted===(i?5:1),"pole pickup");break;
                case "g3a-05":expect(start.mass===132&&end.mass===(i?132.6:132),"rigid air tank mass");break;
                case "g3a-07":expect(start.volume===20&&end.volume===(i?19.9:14),"sealed plunger");break;
                case "g3a-10":expect(end.powered===Boolean(i)&&(!i||!mid.powered),"loose contact");break;
                case "g3a-18":expect(!start.weights&&end.weights===3&&Math.abs(end.deflection-.28*(i?.09:.83))<1e-8,"equal paper bridge loads");break;
                case "g3b-01":expect(start.visibleGrains>0&&!end.visibleGrains,"complete dissolution");break;
                case "g3b-02":expect(i?end.crystals>0&&end.waterLevel===0:!end.crystals,"evaporation");break;
                case "g3b-13":expect(end.passed===!i,"metal ball and ring");break;
                case "g3b-16":expect(!start.craterDepth&&!mid.craterDepth&&Boolean(end.craterDepth)===Boolean(i),"impact after contact");break;
                case "g4a-11":expect(!start.solidFraction&&end.solidFraction===i,"phase change");break;
                case "g5a-14":expect(Math.abs(end.incidence-end.reflection)<1e-8&&end.incidence>mid.incidence,"reflection law");break;
                case "g5a-15":expect(end.screenBands===(i?7:0),"prism screen");break;
                case "g5a-16":expect(end.eyeReached===Boolean(i),"blocked light path");break;
                case "g6a-06":expect(end.powered===Boolean(i)&&end.lift===i&&start.lift===1-i,"electromagnet pickup/release");break;
                case "g6a-08":expect(end.turns>0&&end.powered===Boolean(i),"generator coupling");break;
              }
              if(cycle&&JSON.stringify(frames)!==once)throw Error(study.id+" was not deterministic");once=JSON.stringify(frames);
            }count++;
          }return count;
        },trialPairs.slice(j,j+8));
      }return {numbered3D:trialPairs.length,modelConditions:commands,deterministicSamples:commands*6};
    }finally{await ctx.close();}
  }
  // Verify that every route can be completed on a device which cannot create a WebGL context.
  await ctx.addInitScript(()=>{
    if(location.protocol==="about:")return;
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith("webgl")?null:original.call(this,kind,...args);};
    localStorage.setItem("science-bag.settings.bag-muted","on");
  });
  const tab=await ctx.newPage(),errors=[];
  tab.on("pageerror",err=>errors.push(err.message));
  let done=0,records=0,reviews=0;
  try{
    if(options.onlyControls)return await exerciseBench();
    for(const [key,book] of Object.entries(books)){
      const leaves=book.units.flatMap(u=>u.lessons);
      for(const [index,item] of leaves.entries()){
        if(["g1a-01","g1a-02","g1a-03","g1a-review-1"].includes(item.id))continue;
        await tab.goto(root+item.href);
        const count=await tab.evaluate(async({id,key,index})=>{
          const el=id=>document.getElementById(id),check=(ok,m)=>{if(!ok)throw Error(id+" "+m);};
          const config=JSON.parse(el("study-data").textContent);
          const act=key=>{const b=document.querySelector('[data-action="'+key+'"]');check(b&&!b.disabled,"missing "+key);b.click();};
          check(el("return-catalog").hash==="#"+key+"/"+(index+1),"wrong catalog leaf");
          check(el("bench").dataset.renderer==="illustration","fallback missing");
          check(el("next-lesson").hidden,"completed early");
          for(const st of config.studies){
            if(document.querySelector('[data-action="trial-0"]')){
              check(!document.querySelector('[data-action="compare"]'),"skipped observations");
              const boat=st.trials[0].model==="boat.one"&&st.trials[1].model==="boat.loaded";
              for(const i of boat?[0,1]:[1,0]){
                if(boat&&i===1){
                  act("trial-1");
                  check(!document.querySelector('[data-action="record"]'),"two pieces counted as a full load");
                }
                act("trial-"+i);await el("fallback").decode();check(el("fallback").naturalWidth>100,"missing specimen");
                if(boat&&i===1){
                  check(document.querySelector('[data-action="record"]').disabled,"did not require a balance trial");
                  for(const value of ["-2","0"]){el("cargo-position").value=value;el("cargo-position").dispatchEvent(new Event("input"));}
                }
                act("record");check(document.querySelector('[data-action="record"]').disabled,"duplicate record");
              }
              act("compare");
            }
            const pure=el=>{const copy=el.cloneNode(true);copy.querySelectorAll("rt").forEach(rt=>rt.remove());return copy.textContent;};
            const answer=st.trials.findIndex(t=>t.observation===pure(el("instruction")));
            check(answer>=0,"wrong evidence prompt");
            act("match-"+(1-answer));check(!document.querySelector('[data-action="claim-0"]'),"accepted wrong evidence");
            act("match-"+answer);act("claim-1");
            check(el("next-lesson").hidden,"accepted unsupported conclusion");act("claim-0");
          }
          const until=Date.now()+3000;
          while(el("next-lesson").hidden&&Date.now()<until)await new Promise(r=>setTimeout(r,10));
          check(!el("next-lesson").hidden,"never finished");
          check(JSON.parse(localStorage.getItem(config.progress)||"[]").includes(id),"progress missing");
          document.querySelector('[data-action="retry"]').click();check(el("next-lesson").hidden,"retry broken");
          return {trials:config.studies.length,review:config.review};
        },{id:item.id,key,index});
        done++;if(count.review)reviews++;records+=count.trials;
      }
    }
    // A unit review must also work as a direct first visit with damaged or absent evidence.
    await tab.evaluate(()=>{localStorage.clear();localStorage.setItem("science-bag.progress.g1a.evidence.g1a-04","{");});
    await tab.goto(lesson("g1a-review-2"));
    for(let round=0;round<3;round++){
      for(const i of [0,1]){
        await tab.locator('[data-action="trial-'+i+'"]').click();
        await tab.locator('[data-action="record"]').click();
      }
      await tab.locator('[data-action="compare"]').click();
      await tab.locator('[data-action="match-0"]').click();
      if(!await tab.locator('[data-action="claim-0"]').count())await tab.locator('[data-action="match-1"]').click();
      await tab.locator('[data-action="claim-0"]').click();
    }
    await tab.locator("#next-lesson").waitFor();
    const saved=await tab.evaluate(()=>JSON.parse(localStorage.getItem("science-bag.progress.g1a")));
    if(JSON.stringify(saved)!=='["g1a-review-2"]')throw Error("Standalone review completed unrelated lessons");
    const physical=await exerciseBench();
    if(errors.length)throw Error(errors.join("\n"));
    return {completed:done,unitReviews:reviews,evidencePairsChecked:records,physical};
  }finally{await ctx.close();}

  async function exerciseBench(){
    const ctx=await browser.newContext({viewport:{width:1100,height:800},reducedMotion:"reduce",hasTouch:true});
    await ctx.addInitScript(()=>{if(location.protocol!=="about:")localStorage.setItem("science-bag.settings.bag-muted","on");});
    const t=await ctx.newPage();t.on("pageerror",e=>errors.push(e.message));
    const go=id=>t.goto(lesson(id));
    const act=key=>t.locator('[data-action="'+key+'"]');
    const check=(yes,m)=>{if(!yes)throw Error(m);};
    const text=()=>t.locator("#bench-label").innerText();
    const range=async(sel,val,change=true)=>{await t.locator(sel).evaluate((e,[v,c])=>{e.value=String(v);e.dispatchEvent(new Event("input",{bubbles:true}));
      if(c)e.dispatchEvent(new Event("change",{bubbles:true}));},[val,change]);};
    const shot=async n=>{if(options.shot)await options.shot(t,n);};
    const pair=()=>t.evaluate(()=>{const st=JSON.parse(document.querySelector("#study-data").textContent);return JSON.parse(localStorage.getItem(st.progress+".evidence."+st.studies[0].id));});
    const record=()=>act("record").click();
    try{
      await go("g3a-10");check(await t.locator('#bench[data-renderer="3d"]').count(),"Real WebGL required for physical controls");
      await range("#adjust",0);check((await text()).includes("灯灭"),"Open contact");await shot("switch-open");await record();
      await range("#adjust",53);check((await text()).includes("53%")&&(await text()).includes("灯灭")&&!await act("record").count(),"Partial contact conducted or recorded");
      await shot("switch-partial");await range("#adjust",99);check((await text()).includes("灯灭"),"Premature conduction");
      await t.locator("#model").focus();await t.keyboard.press("Enter");
      await range("#adjust",100);check((await text()).includes("灯亮"),"Closed contact remained dark");await shot("switch-closed");await record();
      const sw=await pair();check(sw[1].frames[2].powered&&!sw[0].frames[2].powered,"Saved contact states");
      await t.reload();check(await act("match-0").count(),"Completed evidence did not reopen");
      await t.locator('[data-record="1"]').click();await t.getByRole("button",{name:"稳定后",exact:true}).click();
      check((await text()).includes("灯亮"),"Closed contact replay lost end state");
      await go("g3a-09");const bench=await t.locator("#model").boundingBox();
      const grip=()=>t.locator(".grab-hint:visible").boundingBox();
      const handle=await grip();await t.mouse.click(handle.x+handle.width/2,handle.y+handle.height/2);
      check(await act("record").count(),"Direct physical tap did not operate switch");
      const beforeCancel=await text();
      const closed=await grip();await t.mouse.move(closed.x+closed.width/2,closed.y+closed.height/2);await t.mouse.down();await t.mouse.move(closed.x-bench.width*.15,closed.y+closed.height/2,{steps:4});
      await t.locator("#model").dispatchEvent("pointercancel",{pointerId:1,isPrimary:true});await t.mouse.up();
      check(await text()===beforeCancel,"Cancelled switch movement committed");
      await go("g4a-16");await range("#adjust",0);check((await text()).includes("力度 0%"),"Weak release");
      await range("#adjust",48);check((await text()).includes("48%")&&!await act("record").count(),"Intermediate release");
      await t.locator("#model").scrollIntoViewIfNeeded();
      const b=await t.locator("#model").boundingBox(),wire=await grip(),x=wire.x+wire.width/2,y=wire.y+wire.height/2;
      await t.mouse.move(x,y);await t.mouse.down();await t.mouse.move(x-Math.min(b.height,b.width)*.35,y,{steps:6});await t.mouse.up();
      check((await text()).includes("反向")&&(await text()).includes("100%"),"Reverse pluck on the instrument");await shot("string-reverse");await record();
      await range("#adjust",0);await record();const strings=await pair();
      const strong=strings.find(x=>x.index===0),weak=strings.find(x=>x.index===1);
      check(strong.model==="pluck.strong"&&strong.frames[0].direction===-1&&Math.abs(strong.frames[0].peak)>weak.frames[0].peak,"Reversed lesson order or amplitude");
      check(strong.frames[0].frequency0===weak.frames[0].frequency0&&strong.frames[1].envelope0<strong.frames[0].envelope0&&strong.frames[2].displacement0===0,"Damped independent string clock");
      await shot("string-peak");
      await go("g4a-15");await t.emulateMedia({reducedMotion:"no-preference"});
      await act("trial-1").tap();await t.waitForFunction(()=>document.querySelector("#bench-label").textContent.includes("正在减小"));
      check(await act("record").isDisabled(),"Live vibration recorded early");await shot("string-decay");
      await t.emulateMedia({reducedMotion:"reduce"});await record();
      await go("g3b-12");await range("#adjust",0);await record();
      await range("#adjust",51);check((await text()).includes("51%"),"Water bath midpoint");
      await t.emulateMedia({reducedMotion:"no-preference"});await act("trial-1").click();
      await t.waitForFunction(()=>{const s=document.querySelector("#bench-label").textContent;return /液柱 (?:[6-9]\d)%/.test(s);});
      check(await act("record").isDisabled(),"Heating recorded before equilibrium");await shot("heat-process");
      await t.emulateMedia({reducedMotion:"reduce"});await record();
      const hot=(await pair()).find(x=>x.index===1).frames;
      check(hot[0].column<hot[1].column&&hot[1].column<hot[2].column&&hot[2].bath===1,"Heat transport/column did not progress");
      await go("g2a-12");check((await text()).includes("空船"),"No empty hull");await shot("boat-empty");
      await t.emulateMedia({reducedMotion:"no-preference"});await t.locator("#model").focus();await t.keyboard.press("Enter");
      check(await act("record").isDisabled(),"Falling cargo recorded early");await shot("boat-loading");
      await t.emulateMedia({reducedMotion:"reduce"});await record();await act("trial-1").click();
      check((await text()).includes("2 件")&&!await act("record").count(),"Two load state");await act("trial-1").click();
      check(await act("record").isDisabled(),"No side test yet");
      const weight=await grip(),deck=await t.locator("#model").boundingBox(),wy=weight.y+weight.height/2;
      await t.mouse.move(weight.x+weight.width/2,wy);await t.mouse.down();await t.mouse.move(deck.x+deck.width*.19,wy,{steps:8});await t.mouse.up();
      check((await text()).includes("左边下沉")&&await act("record").isDisabled(),"Port side");await shot("boat-port");
      await t.locator("#cargo-position").focus();await t.keyboard.press("End");
      check((await text()).includes("右边下沉")&&await act("record").isDisabled(),"Starboard side");
      await t.emulateMedia({reducedMotion:"no-preference"});await range("#cargo-position",0);
      check(await act("record").isDisabled(),"Returning hull recorded early");await record();
      const cargo=(await pair()).find(x=>x.index===1);
      check(cargo.voyage.map(c=>c.count+"/"+c.offset).join(",")==="0/0,1/0,2/0,3/0,3/-2,3/2,3/0","Lost cargo voyage");
      check(cargo.frames[2].weights===3&&cargo.frames[2].tilt===0&&cargo.frames[0].tilt<0,"Final draft or tilt "+JSON.stringify(cargo));await shot("boat-stable");
      await t.reload();await t.emulateMedia({reducedMotion:"reduce"});await t.locator('[data-record="1"]').click();
      for(const label of ["动作前","过程中","稳定后"]){await t.getByRole("button",{name:label,exact:true}).click();}
      check((await text()).includes("3 件")&&(await text()).includes("平稳"),"Boat reopen final evidence");
      await t.evaluate(()=>localStorage.setItem("science-bag.progress.g1a.evidence.g1a-04",JSON.stringify(["sponge","bell"])));
      await go("g1a-review-2");check(await act("match-0").count(),"Old string observations");await t.locator('[data-record="1"]').click();
      await t.evaluate(()=>localStorage.setItem("science-bag.progress.g1a.evidence.g1a-04",'[null,{"index":7}]'));
      await t.reload();check(await act("trial-0").count()&&!await act("compare").count(),"Damaged observation pair");
      if(options.file||root.startsWith("file:")){
        const offline=await browser.newContext({offline:true,hasTouch:true,reducedMotion:"reduce"});
        try{
          await offline.addInitScript(()=>{if(location.protocol==="about:")return;localStorage.setItem("science-bag.settings.bag-muted","on");const base=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(k,...args){return k.startsWith("webgl")?null:base.call(this,k,...args);};});
          const f=await offline.newPage();f.on("pageerror",e=>errors.push(e.message));
          const href=await f.evaluate(base=>new URL("lessons/g3a-09.html",base).href,options.file??root);
          await f.goto(href);
          check(await f.locator('#bench[data-renderer="illustration"]').count(),"Offline illustration missing");
          for(const i of [0,1]){await f.locator('[data-action="trial-'+i+'"]').tap();await f.locator('[data-action="record"]').tap();}
          await f.locator('[data-action="compare"]').tap();check(await f.locator('[data-action="match-0"]').count(),"File URL evidence compare failed");
          check(await f.locator("#voice").innerText()==="开启语音","Silent mode lost");
        }finally{await offline.close();}
      }
      return {switch:"0/53/99/100",string:"0/48/100 reverse",heat:"0/51/100",cargo:"0/1/2/3 left/right/center",reopen:true,legacyStrings:true};
    }finally{await ctx.close();}
  }
}
