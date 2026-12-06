import {clamp,mix,segment,tau,type Evidence,type Trial} from "../../lab3d/school/kit";

type Device={kind:"switch"|"heat"|"string";label:string;start:string;end:string;reversed?:boolean};
export function deviceFor(first:string,second:string,lesson=""):Device|undefined{
  if(first==="switchlab.open" && second==="switchlab.closed")return {kind:"switch",label:lesson==="g3a-10"?"移动断开的接头":"移动开关手柄",start:"断开",end:"闭合"};
  if(first==="thermotube.cold" && second==="thermotube.warm")return {kind:"heat",label:"调节水浴温度",start:"冷",end:"暖"};
  if(first.startsWith("pluck.")&&second.startsWith("pluck."))return {kind:"string",label:"调节拨弦幅度",start:"轻拨",end:"重拨",reversed:first==="pluck.strong"};
}
export type CargoState={count:number;offset:number};
export type Run={
  from?:string;start?:number;drive?:number;direction?:number;
  cargo?:CargoState;origin?:CargoState;
};
export function trialRun(trials:readonly {model:string}[],i:number):Run{
  const recipe=trials[i].model,from=trials[1-i].model,d=deviceFor(trials[0].model,trials[1].model);
  if(d){const drive=d.reversed?1-i:i;return {from,start:1-drive,drive,direction:1};}
  if(recipe.startsWith("boat.")){
    const count=recipe.endsWith("loaded")?3:recipe.endsWith("one")?1:0;
    return {from,cargo:{count,offset:0},origin:{count:0,offset:0}};
  }
  return {from};
}
// All offsets here use the five original storage slots (-2 through 2).
export function cargoAt(from:CargoState,to:CargoState,f:number){
  if(f<=0)return {...from};
  if(f>=1)return {...to};
  const adding=from.count!==to.count;
  const t=clamp((f-(adding?.34:0))/(adding?.66:1));
  const settled=t>=1?1:1-Math.exp(-6.8*t)*(Math.cos(6*t)+6.8/6*Math.sin(6*t));
  return {count:mix(from.count,to.count,settled),offset:mix(from.offset,to.offset,settled)};
}
export function driveAt(kind:Device["kind"],run:Run,f:number){
  if(kind==="string")return run.drive??0;
  return mix(run.start??0,run.drive??0,kind==="heat"?segment(f,.08,1):segment(f));
}
export function stringAt(drive:number,sign:number,f:number){
  const peak=sign*(.032+.115*drive),t=1.8*f,envelope=Math.exp(-2.7*t);
  return {strength:drive,direction:sign,frequency0:3.05,peak,envelope0:f===1?0:Math.abs(peak)*envelope,
    displacement0:f===1?0:peak*envelope*Math.cos(t*tau*3.05)};
}
export function readings(kind:Device["kind"]|undefined,run:Run,f:number):Evidence{
  if(run.cargo&&run.origin){
    const at=cargoAt(run.origin,run.cargo,f);
    return {weights:run.cargo.count,loadAt:at.count,cargoOffset:at.offset,draft:.033*at.count,tilt:-.034*at.offset*at.count};
  }
  if(!kind)return {};
  const drive=driveAt(kind,run,f);
  if(kind==="switch")return {drive,powered:drive===1,contactGap:(1-drive)*.30};
  if(kind==="string")return stringAt(drive,run.direction??1,f);
  return {drive,column:.19+.44*drive,bath:mix(run.start??0,run.drive??0,segment(f,0,.79))};
}
export function condition(recipe:string,lesson:string,index:number,run:Run):Partial<Trial>{
  const options:Partial<Trial>={lesson,index,from:run.from?.split(".")[1]??"",drive:run.drive,
    previousValue:run.start,offset:run.direction??1};
  if(run.cargo&&run.origin)Object.assign(options,{count:run.cargo.count,previousCount:run.origin.count,
    offset:run.cargo.offset,previousValue:run.origin.offset});
  if(lesson==="g3a-07")Object.assign(options,{readings:[20],previousValue:20,value:recipe.endsWith("air")?14:19.9});
  if(lesson==="g6a-17"||lesson==="g6a-18")options.from="green";
  if(lesson==="g6a-19")options.from="two";
  if(lesson==="g4a-03"&&recipe==="lotusRoot")options.feature="bud";
  if(recipe.startsWith("weather."))options.from=recipe.split(".")[1];
  return options;
}
