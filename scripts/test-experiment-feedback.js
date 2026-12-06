// Run from the student homepage in a browser with WebGL and audio enabled.
async page=>{
  const root=new URL(".",page.url()),url=id=>new URL("lessons/"+id+".html",root).href;
  const check=(condition,message)=>{if(!condition)throw Error(message);};
  const action=k=>page.locator('[data-action="'+k+'"]').click();
  const capture=()=>page.locator("#model").evaluate(canvas=>{
    let photo="";canvas.dispatchEvent(new CustomEvent("observation-photo",{detail:image=>{photo=image;}}));
    if(photo.length<500)throw Error("Model did not render");return photo;
  });
  await page.goto(url("g3a-09"));
  await action("trial-0");const open=await capture();
  await action("trial-1");const closed=await capture();
  check(open!==closed,"Opening the circuit did not extinguish the lamp");
  await action("trial-0");check(await capture()===open,"Lamp remained on after reopening");
  await page.locator("#adjust").fill("60");
  check((await page.locator("#fallback").getAttribute("src")).endsWith("switchlab.open.webp"),"Partial contact shows a closed circuit");
  await action("trial-1");check(await capture()===closed,"Button did not reset partial contact");

  await page.addInitScript(()=>{
    if(!location.pathname.endsWith("/g4a-15.html"))return;
    const connect=AudioNode.prototype.connect;
    window.plucked=0;const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){window.plucked++;return start.apply(this,args);};
    AudioNode.prototype.connect=function(to,...args){
      if(to instanceof AudioDestinationNode){
        const meter=this.context.createAnalyser();meter.fftSize=4096;meter.smoothingTimeConstant=0;connect.call(this,meter);
        const buffer=new Float32Array(meter.fftSize);
        const spectrum=new Float32Array(meter.frequencyBinCount),hz=this.context.sampleRate/meter.fftSize;
        window.setInterval(()=>{meter.getFloatTimeDomainData(buffer);let sum=0;for(const s of buffer)sum+=s*s;
          const rms=Math.sqrt(sum/buffer.length);
          if(rms>(window.peak||0)){window.peak=rms;meter.getFloatFrequencyData(spectrum);
            let strongest=1;for(let i=2;i*hz<1000;i++)if(spectrum[i]>spectrum[strongest])strongest=i;
            window.pitch=strongest*hz;}
        },8);
      }
      return connect.call(this,to,...args);
    };
  });
  await page.goto(url("g4a-15"));
  if(await page.locator("#mute").getAttribute("aria-pressed")==="true")await page.locator("#mute").click();
  const strengths=[];
  for(const n of ["0","100"]){
    await page.evaluate(()=>{window.peak=0;window.plucked=0;window.pitch=0;});
    await page.locator("#adjust").evaluate((input,value)=>{
      input.value=value;input.dispatchEvent(new Event("input"));input.dispatchEvent(new Event("change"));
    },n);
    await page.waitForFunction(()=>window.peak>.003);await page.waitForTimeout(720);
    strengths.push(await page.evaluate(()=>({rms:window.peak,pitch:window.pitch,partials:window.plucked})));
  }
  check(strengths[1].rms>strengths[0].rms*1.7,"Plucks have indistinguishable loudness");
  check(strengths.every(s=>s.partials===3&&Math.abs(s.pitch-220)<12)&&strengths[0].pitch===strengths[1].pitch,"Plucks changed pitch: "+JSON.stringify(strengths));
  await page.locator("#mute").click();
  await page.evaluate(()=>{window.plucked=0;});await action("trial-1");
  check(await page.evaluate(()=>!window.plucked),"Muted experiment played sound");
  await page.goto(url("dx-g3a-p12"));check(await page.locator("#mute-voice").getAttribute("aria-pressed")==="true","New edition forgot mute");
  await page.goto(url("dx-g3a-p16"));check(await page.locator("#mute-voice").getAttribute("aria-pressed")==="true","New lesson forgot mute");

  await page.goto(url("g1a-04"));
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem;window.full=true;
    Storage.prototype.setItem=function(k,v){if(window.full&&k.startsWith("science-bag.progress."))throw new DOMException("Quota","QuotaExceededError");return write.call(this,k,v);};
  });
  for(const i of [1,0]){await action("trial-"+i);await action("record");}
  await action("compare");
  const correct=await page.evaluate(()=>{
    const text=document.getElementById("instruction").cloneNode(true);text.querySelectorAll("rt").forEach(n=>n.remove());
    const s=JSON.parse(document.getElementById("study-data").textContent).studies[0];
    return s.trials.findIndex(t=>t.observation===text.textContent);
  });
  await action("match-"+correct);await action("claim-0");await page.locator("#next-lesson").waitFor();
  check((await page.locator("#progress-save-notice").textContent()).includes("进度未保存"),"Save failure hidden");
  check(await page.evaluate(()=>!JSON.parse(localStorage.getItem("science-bag.progress.g1a")||"[]").includes("g1a-04")),"Simulated failure wrote progress");
  await page.locator("#progress-save-notice button").click();
  check((await page.locator("#progress-save-notice").textContent()).includes("仍未保存"),"A failed retry claimed success");
  await page.evaluate(()=>{window.full=false;});await page.locator("#progress-save-notice button").click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("science-bag.progress.g1a")||"[]").includes("g1a-04"));
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("science-bag.progress.g1a.evidence.g1a-04")));
  check(saved.map(r=>r.index).join()==="1,0","Retry did not restore original observation order");
  await page.goto(url("g1a-review-2"));
  check((await page.locator("[data-record]").evaluateAll(nodes=>nodes.map(n=>n.dataset.record).join()))==="1,0","Unit review lost observation order");
  await page.evaluate(()=>{
    const st=JSON.parse(document.getElementById("study-data").textContent).studies[0];
    localStorage.setItem("science-bag.progress.g1a.evidence."+st.id,JSON.stringify(st.trials.map(t=>t.model)));
  });
  await page.reload();
  check(await page.locator('[data-action="match-0"]').count()===1,"Previous edition's saved evidence did not open");

  const no=await page.context().browser().newContext({viewport:{width:360,height:760},reducedMotion:"reduce"});
  try{
    await no.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith("webgl")?null:original.call(this,type,...args);};});
    const flat=await no.newPage();await flat.goto(url("dx-g3a-p12"));
    const names=[];
    for(const i of [0,1]){
      await flat.locator('[data-choice="see-'+i+'"]').click();
      names.push(await flat.locator("#field figure img").evaluate(async img=>{await img.decode();return img.getAttribute("src");}));
    }
    check(names[0].endsWith("vane.west.webp")&&names[1].endsWith("vane.north.webp"),"Wind conditions share the wrong image");
  }finally{await no.close();}
  return {circuit:"matched after toggling and partial contact",pluck:strengths,storage:"failed, retried, recovered both records",wind:"west and north"};
}
