// Run with playwright-cli run-code on the spring catalog or a lesson, using a fresh profile.
async page => {
  const catalog=new URL("catalog.html",new URL(page.url().includes("/lessons/")?"../":"./",page.url()));
  const routes=[
    ["cup1","cup1 cup2 cup3 cup4","cup1 cup3 cup2 cup4","coolHand warmHand dip thermometer"],
    ["axle bucket trough","axle bucket trough","low turn turn"],
    ["teamA","pourA pourB","teamB equal"],
    ["color clear smell taste","milk vinegar pure salt juice","pure ask"],
    ["nothing","closed squeeze open squeeze","bubble air"],
    ["room sweep tie yard sweep tie","fan syringe","bag pump thin"],
    ["color clear smell","round long release","turn varies"],
    ["root stem leaf ear","awn vein","narrow awn"],
    ["tree berry","tree berry","berry berryLeaf berryFruit"],
    ["petals leaflets center","pink purple","pink throat"],
    ["iron","iron wood copper nickel alu","iron nickel"],
    ["near near near try","paper plastic","magnet back"],
    ["pond clip","right right right up up","stays iron"],
    ["eyes lens fast","galileo hubble dish","lens fast eyes","temp wheat water"]
  ];
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const [i,stages] of routes.entries()){
    catalog.hash="spring/"+(i+1);await page.goto(catalog.href);
    await page.locator("#launch").click();
    await page.locator('body[data-renderer="3d"] #workbench-canvas').waitFor();
    if(await page.locator("#field .spring-photo:visible").count())throw Error("Duplicate illustration in "+page.url());
    if(await page.locator("#next").isEnabled())throw Error("Unsolved task already unlocked");
    for(const seq of stages){
      for(const key of seq.split(" ")){
        const tag=page.locator('[data-model-key="'+key+'"]').first();
        const control=await tag.isVisible()?tag:page.locator('#field [data-choice="'+key+'"]').first();
        await control.click();
      }
      await page.locator("#next").click();
    }
    await page.locator("#return-catalog").waitFor();
    const complete=await page.evaluate(()=>JSON.parse(localStorage.getItem("science-bag.progress.daxiang.g1b")||"[]").includes(document.body.dataset.lesson));
    if(!complete)throw Error("Missing spring progress in "+page.url());
    await page.locator("#next").click();
    if(await page.locator("#next").isEnabled())throw Error("Replay retained previous answer");
  }
  if(errors.length)throw Error(errors.join("\n"));
}
