import {readFile,writeFile,mkdir,readdir} from "node:fs/promises";
import {existsSync} from "node:fs";
import {spawnSync} from "node:child_process";
import motions from "../content/renjiao/motions.json" with {type:"json"};
import {createRequire} from "node:module";
import {join} from "node:path";
import {build} from "esbuild";

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH || "playwright");
const inquiry=process.argv.includes("--inquiry");
const target=inquiry?"assets/daxiang/inquiry/models":"assets/renjiao/models";
await mkdir(target,{recursive:true});
if(!inquiry)await mkdir("assets/renjiao/motion",{recursive:true});
const recipes=new Set();
const source=inquiry?"content/daxiang":"content/renjiao";
for(const name of await readdir(source)){
  if(!name.startsWith("grade-")||(inquiry&&!/^grade-[3-6]-/.test(name)))continue;
  const data=JSON.parse(await readFile(join(source,name,inquiry?"specimens.json":"coursebook.json"),"utf8"));
  if(inquiry){for(const lesson of Object.values(data))for(const model of lesson.observe)recipes.add(model);}
  else for(const unit of data.units)for(const lesson of unit.lessons)for(const trial of lesson.trials)recipes.add(trial.model);
}
const cargoFrames=new Map();
if(!inquiry)for(let count=0;count<=3;count++)for(const offset of count?[-2,-1,0,1,2]:[0]){
  const key="cargo-"+count+"-"+(offset+2);recipes.add(key);cargoFrames.set(key,{count,offset});
}
const only=process.argv.slice(2).filter(arg=>!arg.startsWith("--"));
const bundle=await build({stdin:{contents:'export {mountSeriesModel} from "./src/lessons/explorer/series-model";',resolveDir:process.cwd()},bundle:true,write:false,globalName:"renderLab",format:"iife",loader:{".webp":"dataurl"}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  let page,rendered=0;
  for(const recipe of recipes){
    const file=join(target,recipe+".webp");
    const animation=join("assets/renjiao/motion",recipe+".webp");
    const cycle=inquiry?undefined:motions[recipe];
    if(only.length && !only.some(prefix=>recipe.startsWith(prefix)))continue;
    if(!only.length&&existsSync(file)&&(!cycle||existsSync(animation))&&!process.argv.includes("--all"))continue;
    if(rendered%18===0){
      await page?.close();page=await browser.newPage({viewport:{width:600,height:420}});
      await page.setContent('<body class="school-lab" style="margin:0"><canvas style="width:600px;height:420px"></canvas>');
      await page.addScriptTag({content:bundle.outputFiles[0].text});
      await page.evaluate(dx=>{window.lab=renderLab.mountSeriesModel(document.querySelector("canvas"),()=>{},dx?{}:undefined);if(!window.lab)throw Error("WebGL unavailable");},inquiry);
    }
    const url=await page.evaluate(({key,cargo})=>{
      window.lab.show(cargo?"boat.one":key);
      if(cargo)window.lab.loadCargo(cargo.count,cargo.offset/2);
      return window.lab.capture();
    },{key:recipe,cargo:cargoFrames.get(recipe)});
    await writeFile(file,Buffer.from(url.split(",")[1],"base64"));
    if(cycle){
      const frames=await page.evaluate(cycle=>Array.from({length:20},(_,i)=>window.lab.capture(i*cycle/20).split(",")[1]),cycle);
      const encode=spawnSync(process.env.PYTHON||"python",["-c",[
        "import sys,json,io,base64","from PIL import Image",
        "frames=[Image.open(io.BytesIO(base64.b64decode(b))).convert('RGB') for b in json.load(sys.stdin)]",
        "frames[0].save(sys.argv[1],save_all=True,append_images=frames[1:],duration=int(sys.argv[2]),loop=0,quality=82)"
      ].join("\n"),animation,String(Math.max(30,Math.round(cycle*1000/20)))],{input:JSON.stringify(frames),encoding:"utf8"});
      if(encode.status!==0)throw Error("Animation "+recipe+": "+encode.stderr);
    }
    rendered++;
  }
  console.log("Model views",recipes.size,"rendered",rendered);
}finally{await browser.close();}
