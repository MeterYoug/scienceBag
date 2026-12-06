// node scripts/test-school-experiment.js [--screenshots .tmp/<run>] [--base http://127.0.0.1:4189]
// PLAYWRIGHT_PATH may point to an existing Playwright installation. In a browser this expression returns the lesson probe.
(function schoolExperimentTests(){
  async function lesson({answer,interactive=false}){
    const one=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
    const assert=(ok,msg)=>{if(!ok)throw Error(document.title+" / "+msg);};
    const choice=k=>one('#field [data-choice="'+k+'"]');
    const click=k=>{const b=choice(k);assert(b&&!b.disabled,"Unusable "+k);b.click();};
    const spec=JSON.parse(one("#school-specimens").textContent),stage=one("#workbench-stage"),next=one("#next");
    const frame=()=>new Promise(r=>requestAnimationFrame(r));
    async function settled(){
      const start=performance.now();while(stage.dataset.motion!=="settled"){await frame();assert(performance.now()-start<65000,"Motion did not settle");}
      await frame();
    }
    const snap=()=>{let image="";one("#workbench-canvas").dispatchEvent(new CustomEvent("observation-photo",{detail:url=>image=url}));assert(image.startsWith("data:image/"),"Empty capture");return image;};
    assert(document.body.dataset.renderer==="3d"&&stage.checkVisibility(),"Missing 3D");
    if(one("#mute-voice").getAttribute("aria-pressed")!=="true")one("#mute-voice").click();
    for(const [i,s] of spec.observe.entries()){click("see-"+i);assert(stage.dataset.specimen===s.model,"Wrong observation "+i);}
    if(interactive){
      one(".workbench-zoom").click();assert(one(".workbench-zoom").getAttribute("aria-pressed")==="true","Zoom");one(".workbench-zoom").click();
      one("#workbench-picture").click();assert(document.body.dataset.renderer==="flat","Picture");one("#workbench-model").click();
    }
    assert(!next.disabled,"Observation");next.click();assert(next.disabled,"Task already solved");
    for(const [i,s] of spec.experiment.entries()){
      if(spec.kind==="sort"){
        if(!i&&spec.bins.length>1){click("bin-"+((s.bin+1)%spec.bins.length));assert(next.disabled&&stage.dataset.condition==="0","Wrong bin accepted");}
        assert(stage.dataset.specimen===s.model,"Wrong sample on table");click("bin-"+s.bin);
      }else if(spec.kind==="order"){
        if(!i&&spec.experiment.length>1){click("order-1");assert(choice("order-0")&&choice("order-1"),"Wrong sequence accepted");}
        for(let j=0;Number(stage.dataset.condition)!==i&&j<=spec.experiment.length;j++)one(".specimen-browser button:last-child").click();
        assert(stage.dataset.specimen===s.model,"Candidate unavailable");click("order-"+i);
        assert(Number(one("[data-placed]").dataset.placed)===i+1,"Missing ordered step");
      }else{
        click((spec.kind==="compare"?"trial-":"measure-")+i);
        assert(stage.dataset.specimen===s.model,"Wrong condition");
        if(choice("add-weight")){
          for(let n=0;n<=s.value;n++){click("add-weight");assert(Number(one(".load-demo").dataset.weight)===n+1,"Lost weight");}
          assert(!choice("add-weight"),"Overload permitted");
        }
        const reading=one('[data-trial-result="'+i+'"] strong');
        assert(reading?.textContent.trim()===s.value+" "+s.unit,"Authored measurement "+i);
      }
    }
    if(spec.kind==="measure"){const s=spec.experiment[0];click("measure-0");assert(stage.dataset.specimen===s.model&&one('[data-trial-result="0"] strong').textContent===s.value+" "+s.unit,"Return to first condition");}
    await settled();assert(!next.disabled,"Task locked");const finalPhoto=snap();
    const text=all("#field [data-trial-result] strong,#field .inquiry-sequence li,#field .inquiry-bin li,#field .sorting-bins li,#field .ordered-record li").map(el=>el.textContent);
    const albumKey=Object.keys(localStorage).find(k=>k.includes("-evidence.")&&k.endsWith(document.body.dataset.lesson));
    const shots=JSON.parse(localStorage.getItem(albumKey)||"[]").filter(Boolean);
    assert(shots.length===2&&shots.every(s=>s.caption&&s.image.startsWith("data:image/")),"Stable album not saved");
    one(".field-camera button:last-of-type").click();assert(one(".field-album").open&&all(".field-album img").length===2,"Album cannot be opened");one(".field-album").close();
    next.click();click("answer-"+(answer===0?1:0));assert(next.disabled,"Wrong conclusion accepted");click("answer-"+answer);assert(!next.disabled,"Evidence");
    next.click();while(one("#return-catalog").hidden)await frame();
    const id=document.body.dataset.lesson,progressKey="science-bag.progress.daxiang."+id.match(/dx-(g\d[ab])/)[1];
    const progress=JSON.parse(localStorage.getItem(progressKey)||"[]");assert(progress.filter(k=>k===id).length===1,"Progress missing or duplicated");
    if(window.schoolProgressWrites)assert(window.schoolProgressWrites[progressKey]===1,"Expected exactly one saved progress write");
    next.click();assert(next.disabled&&stage.dataset.condition==="0"&&document.body.dataset.renderer==="3d","Retry did not reset");
    return {text,shots:shots.map(s=>({caption:s.caption,image:s.image})),finalPhoto,progress:progress.filter(k=>k===id)};
  }

  async function physicalModels(catalog){
    const {specimen,setSpecimenCondition:set,seekSpecimen:seek,readSpecimen:read,specimenString,visibleBounds,createStage,deviceFor,renjiao,T}=window.schoolTest;
    const assert=(ok,msg)=>{if(!ok)throw Error(msg);},near=(a,b)=>Math.abs(a-b)<.00001;
    const model=specimen("pulley.fixed");
    function trial(recipe,options={}){set(model,recipe,options);return f=>{seek(model,f);return read(model);};}
    for(const [state,strands] of [["fixed",1],["moving",2]]){
      const frame=trial("pulley."+state),first=frame(0);for(let i=0;i<=24;i++){const r=frame(i/24);
        assert(near(first.ropeLength,r.ropeLength)&&near(r.lift*strands,r.pull),"Rope length "+state);
        assert(near(r.wheelHeight-first.wheelHeight,state==="moving"?r.lift:0),"Pulley axle "+state);}
    }
    const axle=trial("axle.small")(.68);assert(near(axle.lift,axle.angle*axle.radius),"Axle winding");
    const lever=trial("lever.near")(1);assert(trial("lever.far")(1).effortArm>lever.effortArm,"Lever arm");
    assert(near(trial("ramp.short")(1).rise,trial("ramp.long")(1).rise),"Ramp height");
    let pendulumArm;
    for(const [state,total] of [["short",10],["long",20]]){
      const frame=trial("pendulum."+state,{value:total,unit:"秒",label:state==="short"?"摆长 25 厘米":"摆长 100 厘米"});
      const arm=model.getObjectByName("pendulum-bob");assert(arm&&(!pendulumArm||arm===pendulumArm),"Pendulum rebuilt between conditions");pendulumArm=arm;
      for(let i=0;i<=20;i++){const r=frame(i/20);assert(r.swings===Math.floor(i/2)&&near(r.elapsed,total*i/20),"Half-swing counted as full");}
      assert(near(frame(0).angle,frame(1).angle)&&near(frame(.05).angle,-frame(0).angle),"Pendulum phase");
    }
    const empty=trial("boat.empty",{from:"empty"})(1),one=trial("boat.one",{from:"empty"}),first=one(1);
    const two=trial("boat.loaded",{from:"one"}),last=two(1);
    assert(first.weights===1&&last.weights===2&&empty.draft<first.draft&&first.draft<last.draft&&empty.hullHeight>first.hullHeight&&first.hullHeight>last.hullHeight,"10 / 20 g draft");
    assert(near(two(.30).draft,first.draft)&&two(.72).draft>first.draft&&near(two(1).waterline,empty.waterline),"Cargo before sinking");
    const bridge=trial("bridge.flat",{count:2,previousCount:1,capacity:3});assert(near(bridge(0).deflection,bridge(.32).deflection)&&bridge(1).deflection>bridge(.32).deflection,"Bridge contact");
    let slow,fast;
    for(const state of ["long","short"]){const frame=trial("ruler."+state);let crossings=0,previous=0;
      for(let i=0;i<180;i++){const x=frame(i/180).displacement;if(x*previous<0)crossings++;previous=x;}
      if(state==="long")slow=crossings;else fast=crossings;
      assert(frame(.08).amplitude>frame(.8).amplitude&&frame(1).displacement===0&&near(frame(.21).clampX,frame(.68).clampX),"Ruler decay or clamp");}
    assert(fast>slow,"Short ruler must oscillate faster");
    const lowLabel=trial("ruler.short",{lesson:"dx-g4a-p87",stage:1,index:1})(1),fastLabel=trial("ruler.long",{lesson:"dx-g4a-p87",stage:1,index:2})(1);
    assert(lowLabel.length>fastLabel.length&&lowLabel.frequency<fastLabel.frequency,"Sorting cards disagree with the physical ruler");
    for(const state of ["one","many","flat","raised"]){const d=trial("strings."+state,{lesson:"dx-g4a-p94"})(.36);assert(d.strings===3&&model.getObjectByName("pluck-2")&&!model.getObjectByName("pluck-3"),"Three strings "+state);}
    const flat=trial("strings.flat",{lesson:"dx-g4a-p94"})(1),raised=trial("strings.raised",{lesson:"dx-g4a-p94"})(1);
    assert(near(flat.frequency0,raised.frequency0)&&near(flat.frequency2,raised.frequency2)&&raised.frequency1>flat.frequency1,"Only middle bridge should change");
    const a=specimenString(model,0),b=specimenString(model,1);a.draw(.22);const held=read(model).displacement0;b.draw(.71);
    assert(held!==0&&near(read(model).displacement0,held)&&a.owner!==b.owner,"One pluck restarted a different string");
    const soft=trial("pluck.weak")(.19),loud=trial("pluck.strong")(.19);assert(near(soft.frequency0,loud.frequency0)&&soft.envelope0<loud.envelope0,"Strength changed pitch");
    const reversed=trial("pluck.strong",{drive:0});assert(near(reversed(.19).envelope0,soft.envelope0)&&reversed(.19).envelope0>reversed(.81).envelope0,"Reverse condition / damping");
    assert(deviceFor("pluck.strong","pluck.gentle").reversed&&!deviceFor("pluck.gentle","pluck.strong").reversed,"Legacy condition direction");
    const legacy=specimen("pluck.strong",renjiao);set(legacy,"pluck.strong",{drive:1});seek(legacy,.10);
    const left=read(legacy),line=legacy.getObjectByName("pluck-0"),points=line.geometry.getAttribute("position"),anchor=points.getY(0);
    seek(legacy,.85);assert(read(legacy).envelope0<left.envelope0&&near(points.getY(0),anchor),"Legacy drive missing string damping");
    set(legacy,"pluck.gentle",{drive:0});seek(legacy,.10);assert(read(legacy).envelope0<left.envelope0&&legacy.getObjectByName("pluck-0")===line,"Legacy strong / weak");
    for(const n of [.999,1]){set(legacy,"switchlab.closed",{drive:n});seek(legacy,1);assert(read(legacy).powered===(n===1),"Legacy contact");}
    for(const [i,damaged] of [32,23,15].entries()){const r=trial(i?"bird+leaf":"bird+leaf.holes",{stage:1,index:i,lesson:"dx-g5b-p48",value:damaged})(1);
      assert(r.birds===i+1&&r.damagedLeaves===damaged,"Ecology conditions or leaf record");}
    for(const kind of ["coil","bulb"]){const off=trial(kind+".off",{drive:.999})(1),on=trial(kind+".on",{drive:1})(1);
      assert(!off.powered&&on.powered,"Switch closed early");if(kind==="coil")assert(on.washerHeight>off.washerHeight&&on.needleAngle!==off.needleAngle,"Coil needs both outputs");}
    for(const state of ["east3","middle3","west3"]){const r=trial("globe."+state)(1);
      assert(r.morning===({east3:"亮暗暗",middle3:"亮亮暗",west3:"亮亮亮"})[state]&&near(r.axisTilt,-.408)&&near(r.sunX,1),"Terminator "+state+" "+r.morning);}
    const earth=trial("globe.dawn");assert(earth(0).firstLight<0&&earth(1).firstLight>0,"Morning crossing");
    const pins=trial("pinholes.offset",{from:"aligned"});assert(pins(0).screenLit&&!pins(1).screenLit&&pins(1).rayEnd<pins(0).rayEnd,"Blocked optical path");
    const moon=trial("phase.half");assert(near(moon(1).litFraction,.5)&&near(trial("phase.full")(1).litFraction,1),"Moon phases");
    const noon=trial("shadow.noon",{value:23,unit:"厘米"})(1),morning=trial("shadow.morning",{value:43,unit:"厘米"})(1);
    assert(noon.shadowLength<morning.shadowLength&&morning.shadowX*morning.sunX<0,"Shadow projection");
    const summer=trial("globe.summer")(1),winter=trial("globe.winter")(1);assert(near(summer.axisTilt,winter.axisTilt)&&summer.dayHours>winter.dayHours&&summer.noonAltitude>winter.noonAltitude,"Seasonal tilt or insolation");
    const brightness=["clear","frost","block"].map(k=>trial("light."+k)(1).brightness);
    assert(brightness[0]>brightness[1]&&brightness[1]>brightness[2],"Transmitted light at the screen");
    for(const [i,n] of [15,30,50].entries()){const r=trial("mirror."+["low","mid","high"][i],{value:n})(1);
      assert(near(r.incidence,n*Math.PI/180)&&near(Math.atan2(r.screenX,r.screenZ-.04),2*r.incidence),"Reflection target");}
    const beforeEye=trial("paper",{lesson:"dx-g6a-p12",index:1,stage:1})(1),atEye=trial("organ.eye",{lesson:"dx-g6a-p12",index:2,stage:1})(1);
    assert(beforeEye.incoming===1&&!beforeEye.eyeReached&&atEye.eyeReached,"Reflected light must travel from paper to the observer");
    const cold=trial("syringe.push",{lesson:"dx-g4a-p10",value:28,readings:[30,28],previousValue:30,unit:"毫升"}),warm=cold(0),cool=cold(1);
    assert(near(warm.volume,30)&&near(cool.volume,28)&&cool.membraneDepth>warm.membraneDepth&&cool.plunger>warm.plunger,"Cooling comparison");
    const flow=trial("waterclock.high",{value:30,unit:"毫升",readings:[30,15]});assert(flow(.8).received>flow(.2).received&&flow(.8).head<flow(.2).head,"Water conservation");
    const timedClock=trial("waterclock.low",{lesson:"dx-g6a-p92",stage:1,index:2,label:"第三分钟",value:12,readings:[18,15,12]});
    assert(timedClock(0).volume===33&&timedClock(1).volume===45&&timedClock(1).marks===3,"Missing third water-clock interval");
    const north=trial("compass.south",{lesson:"dx-g3b-p11"});assert(Math.abs(north(0).deflection)>2.9&&near(north(1).deflection,0),"South release never returned north");
    const frame=trial("thermometer.shade",{value:29,unit:"℃"});assert(near(frame(1).temperature,29),"Authored thermometer");seek(model,NaN);assert(near(read(model).fraction,1),"Invalid seek changed state");
    const pictures=[];
    const canvas=document.createElement("canvas");canvas.style.cssText="width:500px;height:310px";document.body.append(canvas);
    const stage=createStage(canvas,null,()=>{});assert(stage,"No WebGL for evidence");stage.scene.add(model);model.position.y=.16;model.rotation.y=.28;
    for(const [recipe,options,caption] of [
      ["pulley.moving",{},"动滑轮"],["pendulum.long",{value:20,unit:"秒"},"十次完整往返"],["boat.loaded",{from:"one"},"小船加至 20 g"],
      ["ruler.short",{},"短尺"],["strings.raised",{lesson:"dx-g4a-p94",from:"flat"},"乙弦弦桥"],["coil.on",{},"电磁铁"],
      ["globe.middle3",{from:"east3"},"中间标记过晨线"],["pinholes.offset",{from:"aligned"},"中孔移开"],
      ["light.block",{},"纸板插入光路"],["mirror.high",{previousValue:15,value:50},"镜面和屏斑"],
      ["globe.winter",{from:"summer"},"太阳与地轴"],["waterclock.low",{lesson:"dx-g6a-p92",index:2,label:"第三分钟",value:12,readings:[18,15,12]},"第三分钟水量"]
    ]){
      const get=trial(recipe,options),bounds=new T.Box3();for(const f of [0,.44,1]){get(f);bounds.union(visibleBounds(model));}bounds.expandByScalar(.07);stage.frameSubject(bounds,/coil|boat|strings|pinholes/.test(recipe)?.52:.30);
      const middle=recipe.startsWith("ruler")?.135:recipe.startsWith("strings")?.12:recipe.startsWith("coil")?.55:.44;
      const frames=[0,middle,1].map(f=>{get(f);return stage.capture(390);});assert(frames[0]!==frames[1]||frames[1]!==frames[2],"Static "+recipe);pictures.push({caption,frames});
    }
    let entries=0;
    for(const course of catalog){
      const root=specimen(course.spec.observe[0].model);
      for(const [stage,samples] of [course.spec.observe,course.spec.experiment].entries()){
        for(const [index,s] of samples.entries()){
          set(root,s.model,{...s,lesson:course.id,stage,index,readings:course.spec.experiment.map(e=>e.value??0)});
          for(const f of [0,.47,1]){seek(root,f);const box=visibleBounds(root);
            assert(!box.isEmpty()&&[...box.min.toArray(),...box.max.toArray(),...Object.values(read(root)).filter(x=>typeof x==="number")].every(Number.isFinite),course.id+" "+s.model+" invalid geometry");}
          entries++;
        }
      }
    }
    return {pictures,entries,slow,fast};
  }

  async function gestures(browser,base,observe,shots,path,assert){
    const ctx=await browser.newContext({hasTouch:true,reducedMotion:"no-preference",viewport:{width:1280,height:880}});await observe(ctx);
    try{
      const p=await ctx.newPage();await p.goto(base+"/lessons/dx-g3a-p8.html");
      const surface=p.locator("#workbench-canvas"),frame=p.locator("#workbench-stage");
      await surface.waitFor();await p.locator("#mute-voice").click();
      const choice=k=>p.locator('#field [data-choice="'+k+'"]');
      const stable=()=>p.waitForFunction(()=>document.querySelector("#workbench-stage").dataset.motion==="settled");
      const center=async locator=>{const b=await locator.boundingBox();assert.ok(b);return {x:b.x+b.width/2,y:b.y+b.height/2};};
      // The thermometer column is on the centre line. Pick exposed geometry below the overlay.
      let hit=false;
      for(const y of [.62,.57,.66,.50,.70]){
        const r=await surface.boundingBox(),x=r.x+r.width*.50,py=r.y+r.height*y;
        if(!await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==="workbench-canvas",[x,py]))continue;
        await p.mouse.click(x,py);if(await choice("see-0").getAttribute("aria-pressed")==="true"){hit=true;break;}
      }
      assert.ok(hit,"Direct raycast on the thermometer");await stable();
      await frame.locator(".specimen-browser button").last().click();const observeGrip=frame.locator('[data-grip="观察"]');
      await observeGrip.focus();await p.keyboard.press("Enter");assert.equal(await choice("see-1").getAttribute("aria-pressed"),"true");
      await p.locator("#next").click();const grip=frame.locator('[data-grip="试一次"]');const c=await center(grip);
      const capture=()=>p.evaluate(()=>{let data="";document.querySelector("#workbench-canvas").dispatchEvent(new CustomEvent("observation-photo",{detail:image=>data=image}));return data;});
      const before=await capture(),cdp=await ctx.newCDPSession(p);
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:c.x,y:c.y,id:3}]});
      await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:c.x+44,y:c.y,id:3}]});
      await cdp.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
      assert.equal(await choice("measure-0").getAttribute("aria-pressed"),"false");assert.equal(await capture(),before,"Cancelled preview changed the instrument");
      await p.mouse.move(c.x,c.y);await p.mouse.down();await p.mouse.move(c.x+23,c.y,{steps:3});await p.mouse.up();
      assert.equal(await choice("measure-0").getAttribute("aria-pressed"),"false","Short incomplete drag submitted");
      await p.mouse.move(c.x,c.y);await p.mouse.down();await p.mouse.move(c.x+112,c.y,{steps:8});await p.mouse.up();
      assert.equal(await choice("measure-0").getAttribute("aria-pressed"),"true");await stable();
      await frame.locator(".tool-replay").click();const film=p.locator(".experiment-replay");
      assert.equal(await film.locator("div button").count(),3,"Normal replay lacks before, process or settled frame");
      const frames=[];for(const button of await film.locator("div button").all()){await button.click();frames.push(await film.locator("img").getAttribute("src"));}
      assert.equal(new Set(frames).size,3,"Replay repeated a stale frame");await film.getByRole("button",{name:/回.*到/}).click();
      if(shots)await frame.screenshot({path:path.join(shots,"lesson-measure.png")});
      await frame.locator(".specimen-browser button").last().click();const tap=await center(frame.locator('[data-grip="试一次"]'));
      await p.touchscreen.tap(tap.x,tap.y);assert.equal(await choice("measure-1").getAttribute("aria-pressed"),"true");
      await p.emulateMedia({reducedMotion:"reduce"});await stable();assert.match(await surface.getAttribute("aria-label"),/29/);
      assert.equal(await p.locator(".field-camera button:last-of-type").getAttribute("aria-label"),"观察册，已有2张");
      await p.goto(base+"/lessons/dx-g5a-p12.html");await p.locator('body[data-renderer="3d"]').waitFor();
      await p.evaluate(()=>{for(const b of [...document.querySelectorAll('#field [data-choice^="see-"]')])document.querySelector('[data-choice="'+b.dataset.choice+'"]').click();document.querySelector("#next").click();});
      await frame.locator('[data-grip="拿起"]').focus();await p.keyboard.press("Enter");
      const bin=await p.locator("#school-specimens").evaluate(e=>JSON.parse(e.textContent).experiment[0].bin);
      await frame.locator('[data-drop-key="bin-'+bin+'"]').focus();await p.keyboard.press("Enter");
      assert.equal(await p.locator("[data-placed]").getAttribute("data-placed"),"1");
      if(shots)await frame.screenshot({path:path.join(shots,"lesson-sort.png")});
      if(shots)for(const [id,kind,action] of [["dx-g5b-p8","order","order-0"],["dx-g2b-1-2","compare","trial-0"]]){
        await p.goto(base+"/lessons/"+id+".html");await p.locator('body[data-renderer="3d"]').waitFor();
        await p.evaluate(()=>{for(const b of [...document.querySelectorAll('#field [data-choice^="see-"]')])document.querySelector('[data-choice="'+b.dataset.choice+'"]').click();document.querySelector("#next").click();});
        await choice(action).click();
        if(kind==="compare")await choice("add-weight").click();
        await stable();await frame.screenshot({path:path.join(shots,"lesson-"+kind+".png")});
      }
      console.log("Direct mesh tap, keyboard, touch, drag, partial drag, pointercancel, three-frame replay, live reduced-motion, keyboard tray passed");
    }finally{await ctx.close();}
  }
  async function run(){
    const {createRequire}=await import("node:module"),{readFile,readdir,mkdir}=await import("node:fs/promises");
    const path=await import("node:path"),{pathToFileURL}=await import("node:url"),{build}=await import("esbuild"),{strict:assert}=await import("node:assert");
    const req=createRequire(path.resolve("scripts/test-school-experiment.js"));
    const {chromium}=req(process.env.PLAYWRIGHT_PATH||"playwright");
    const arg=name=>{const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:undefined;};
    const base=arg("--base")||"http://127.0.0.1:4173",shots=arg("--screenshots");if(shots)await mkdir(shots,{recursive:true});
    const edge=process.env.EDGE_PATH||"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
    const dir=path.resolve("dist/lessons"),catalog=[];
    for(const file of (await readdir(dir)).filter(n=>/^dx-g[2-6][ab]-.+\.html$/.test(n))){
      const html=await readFile(path.join(dir,file),"utf8");
      const spec=JSON.parse(html.match(/<script id="school-specimens"[^>]*>([\s\S]*?)<\/script>/)[1]);
      catalog.push({id:file.slice(0,-5),spec});
    }
    assert.equal(catalog.length,239);
    const browser=await chromium.launch({executablePath:edge,headless:true,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--allow-file-access-from-files"]});
    console.log("Edge "+browser.version());
    const errors=[],external=[];const observe=async ctx=>{
      await ctx.addInitScript(()=>{const original=Storage.prototype.setItem;window.schoolProgressWrites=Object.create(null);
        Storage.prototype.setItem=function(key,value){const result=original.call(this,key,value);if(key.startsWith("science-bag.progress."))window.schoolProgressWrites[key]=(window.schoolProgressWrites[key]||0)+1;return result;};});
      ctx.on("page",p=>{p.on("pageerror",e=>errors.push(p.url()+" "+e.message));p.on("console",m=>{if(m.type()==="error")errors.push(p.url()+" "+m.text());});});
      ctx.on("request",r=>{const u=new URL(r.url());if(/^https?:$/.test(u.protocol)&&u.origin!==new URL(base).origin)external.push(u.href);});
    };
    try{
      const context=await browser.newContext({viewport:{width:1250,height:850}});await observe(context);const modelPage=await context.newPage();
      const module=await build({stdin:{contents:'export * from "./src/lab3d/school/specimens";export {T,visibleBounds} from "./src/lab3d/school/kit";export {createStage} from "./src/lab3d/stage";export {renjiao} from "./src/lab3d/school/renjiao";export {deviceFor} from "./src/lessons/explorer/series-control";',resolveDir:process.cwd()},bundle:true,write:false,format:"iife",globalName:"schoolTest",logLevel:"silent"});
      await modelPage.addScriptTag({content:module.outputFiles[0].text});
      const result=await modelPage.evaluate(physicalModels,catalog);console.log("239 courses, "+result.entries+" authored samples at 0 / .47 / 1. Ruler zero crossings long / short = "+result.slow+" / "+result.fast);
      if(shots){
        for(let n=0;n<Math.ceil(result.pictures.length/4);n++){
          const rows=result.pictures.slice(n*4,n*4+4);
          await modelPage.setContent('<style>body{margin:8px;font:15px "Microsoft YaHei";background:#eeeae0}table{border-collapse:collapse}th{padding:4px}img{display:block;width:285px}</style><table><tr><th>器材</th><th>动作前</th><th>过程</th><th>稳定</th></tr>'+rows.map(r=>'<tr><th>'+r.caption+'</th>'+r.frames.map(url=>'<td><img src="'+url+'"></td>').join("")+'</tr>').join("")+'</table>');
          await modelPage.locator("table").screenshot({path:path.join(shots,"mechanisms-"+(n+1)+".png")});
        }
      }
      await context.close();
      await gestures(browser,base,observe,shots,path,assert);
      const ids=["dx-g3a-p8","dx-g5b-p8","dx-g5a-p12","dx-g2a-1-1","dx-g2b-1-2","dx-g2b-1-3","dx-g4a-p94"];
      const reference=new Map();
      for(const mode of ["no-preference","reduce"]){
        const ctx=await browser.newContext({reducedMotion:mode,viewport:{width:1280,height:830},hasTouch:true});await observe(ctx);
        const page=await ctx.newPage();
        for(const id of ids){
          await page.goto(base+"/lessons/"+id+".html");await page.locator('body[data-renderer="3d"] canvas').first().waitFor();
          const answer=await page.evaluate(()=>JSON.parse(document.querySelector("#inquiry-data")?.textContent||"null")?.answer);
          const grade2={"dx-g2a-1-1":"hidden-salt","dx-g2b-1-2":"paper-bridge","dx-g2b-1-3":"foil-boat"};
          const correct=answer??JSON.parse(await readFile(path.resolve("content/daxiang/grade-2-"+(id.includes("g2a")?"first":"second")+"-term/activities.json"),"utf8"))[grade2[id]].evidence.correct;
          const result=await page.evaluate(lesson,{answer:correct,interactive:id===ids[0]});
          if(mode==="reduce"){const standard=reference.get(id);assert.deepEqual(result.text,standard.text,id+" result cards");assert.deepEqual(result.progress,standard.progress,id+" progress");
            assert.deepEqual(result.shots.map(s=>s.caption),standard.shots.map(s=>s.caption),id+" album labels");
            assert.ok(result.shots.every((s,i)=>s.image===standard.shots[i].image),id+" stable album images differ");
            assert.ok(result.finalPhoto===standard.finalPhoto,id+" final specimen differs");
          }else reference.set(id,result);
          console.log(mode+" "+id+" result, album, progress, retry");
        }
        await ctx.close();
      }
      const offline=await browser.newContext({offline:true,reducedMotion:"reduce"});await observe(offline);const page=await offline.newPage();
      await page.goto(pathToFileURL(path.join(dir,"dx-g3a-p8.html")).href);await page.locator('body[data-renderer="3d"]').waitFor();
      const answer=await page.locator("#inquiry-data").evaluate(e=>JSON.parse(e.textContent).answer);
      await page.evaluate(lesson,{answer});await offline.close();console.log("Offline file lesson completed");
      assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log("0 console/runtime errors; 0 external requests");
    }finally{await browser.close();}
  }
  if(typeof document!=="undefined")return lesson;
  return run().catch(err=>{console.error(err);process.exitCode=1;});
})()
