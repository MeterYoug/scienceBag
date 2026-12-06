export const progressKeys = {
  renjiao: "science-bag.progress.g1a",
  daxiang: "science-bag.progress.daxiang.g1a",
  daxiangSpring: "science-bag.progress.daxiang.g1b",
  daxiangGrade2: "science-bag.progress.daxiang.g2a",
  daxiangGrade2Spring: "science-bag.progress.daxiang.g2b"
} as const;

export const daxiangVolumes = {
  autumn: {term:"grade-1-first-term",progress:progressKeys.daxiang},
  spring: {term:"grade-1-second-term",progress:progressKeys.daxiangSpring},
  "g2-autumn": {term:"grade-2-first-term",progress:progressKeys.daxiangGrade2},
  "g2-spring": {term:"grade-2-second-term",progress:progressKeys.daxiangGrade2Spring},
  "g3-autumn": {term:"grade-3-first-term",progress:"science-bag.progress.daxiang.g3a"},
  "g3-spring": {term:"grade-3-second-term",progress:"science-bag.progress.daxiang.g3b"},
  "g4-autumn": {term:"grade-4-first-term",progress:"science-bag.progress.daxiang.g4a"},
  "g4-spring": {term:"grade-4-second-term",progress:"science-bag.progress.daxiang.g4b"},
  "g5-autumn": {term:"grade-5-first-term",progress:"science-bag.progress.daxiang.g5a"},
  "g5-spring": {term:"grade-5-second-term",progress:"science-bag.progress.daxiang.g5b"},
  "g6-autumn": {term:"grade-6-first-term",progress:"science-bag.progress.daxiang.g6a"},
  "g6-spring": {term:"grade-6-second-term",progress:"science-bag.progress.daxiang.g6b"}
} as const;
export type DaxiangVolume = keyof typeof daxiangVolumes;

export function readProgress(key: string, target = new Set<string>()): Set<string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(value)) {
      for (const id of value) if (typeof id === "string") target.add(id);
    }
  } catch {
    // A browser can block access to storage, particularly for local files.
  }
  return target;
}

export function completeLesson(key:string,lesson:string,progress=new Set<string>()):boolean{
  try {
    const entries:unknown=JSON.parse(localStorage.getItem(key)??"[]");
    if(!Array.isArray(entries)||!entries.every(id=>typeof id==="string"))return false;
    const stored=new Set<string>(entries);
    for(const id of stored)progress.add(id);
    progress.add(lesson);
    if(progress.size>stored.size)localStorage.setItem(key,JSON.stringify([...progress]));
    return true;
  } catch {
    return false;
  } finally {
    // The classic activity can also retain its own in-page completion set.
    progress.add(lesson);
  }
}

async function save(key:string,lesson:string):Promise<boolean>{
  try {
    if(navigator.locks)return await navigator.locks.request(key,()=>completeLesson(key,lesson));
  } catch {
    // Some local-file contexts restrict the lock manager.
  }
  return completeLesson(key,lesson);
}

export async function completeDaxiangLesson(lesson:string,key:string=progressKeys.daxiang,saveRecords?:()=>boolean):Promise<boolean>{
  const persist=async()=>(!saveRecords||saveRecords())&&await save(key,lesson);
  const saved=await persist();
  const previous=document.getElementById("progress-save-notice");
  if(saved){previous?.remove();return true;}
  const notice=previous??document.createElement("div");
  notice.id="progress-save-notice";notice.setAttribute("role","status");
  const message=document.createElement("span"),retry=document.createElement("button");
  message.textContent="本课已完成，进度未保存。";retry.type="button";retry.textContent="重试保存";
  notice.replaceChildren(message,retry);
  const surface=document.querySelector("dialog[open]")??document.querySelector(".controls")??
    document.getElementById("feedback")?.parentElement??document.querySelector("#lab,main")??document.body;
  surface.append(notice);
  retry.onclick=async()=>{
    retry.disabled=true;
    if(await persist()){message.textContent="进度已保存。";retry.remove();}
    else{message.textContent="仍未保存，可以再试一次。";retry.disabled=false;}
  };
  return false;
}
