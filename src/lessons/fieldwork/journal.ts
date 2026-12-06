import { note, option, options, picture, say } from "./materials";
import { moonStamp, shapes } from "./moon-shapes";
import { progressKeys, readProgress } from "../../progress";

interface Entry { day: string; subject: string; place: string; finding: string }
type Topic = "moon" | "nature";
const sessionRecords = new Map<string, Entry>();
const prefix = "science-bag.observations.daxiang.g1a.";
const ownPage = () => !!document.body.dataset.lesson;
function escape(value: string): string {
  return value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
}
function today(): string {
  const date=new Date();
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
}
function validDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value>today()) return false;
  const parsed=new Date(value+"T12:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10)===value;
}
function isEntry(value: unknown): value is Entry {
  if (!value || typeof value!=="object") return false;
  return ["day","subject","place","finding"].every(key=>typeof (value as Record<string,unknown>)[key]==="string");
}
function read(topic: Topic): Entry[] {
  const base=prefix+topic+".", all=new Map<string, Entry>();
  if (ownPage()) {
    try {
      for (let i=0;i<localStorage.length;i++) {
        const key=localStorage.key(i);
        if (!key?.startsWith(base)) continue;
        try { const entry: unknown=JSON.parse(localStorage.getItem(key)??"null"); if (isEntry(entry)) all.set(key,entry); } catch { /* Ignore an unreadable entry. */ }
      }
    } catch { /* Session entries remain available when local storage is blocked. */ }
  }
  for (const [key,entry] of sessionRecords) if (key.startsWith(base)) all.set(key,entry);
  return [...all.values()].sort((a,b)=>b.day.localeCompare(a.day));
}
function save(topic: Topic, entry: Entry): boolean {
  const value=JSON.stringify(entry), key=prefix+topic+"."+value;
  sessionRecords.set(key,entry);
  if (!ownPage()) return false;
  try { localStorage.setItem(key,value); return true; } catch { return false; }
}
function entryCard(entry: Entry, caption: string) {
  return note(caption,`<b>${escape(entry.subject)}</b> · ${escape(entry.place)} · ${escape(entry.day)}<br>${escape(entry.finding)}`);
}

export function makeJournal(topic: Topic, clips: Record<string,string>) {
  const moon=topic==="moon";
  let mode="", kept: Entry|undefined, persistence=false, draft={day:today(),subject:moon?"月亮":"",place:"",finding:"",shape:""};
  const examples: Record<string,string> = moon ? {crescent:"弯月",half:"半月",full:"圆月"} : {bud:"花苞紧紧合着",bloom:"花瓣已经展开"};
  function history(): string {
    const entries=read(topic);
    if (!entries.length) return "";
    return `<details class="field-history"><summary>翻看我的记录（${entries.length} 条）</summary>${entries.map(e=>entryCard(e,e.day)).join("")}</details>`;
  }
  function result(): string {
    if (!kept) return "";
    const caption=mode==="practice"?"课内练习卡":persistence?"我的观察记录":"本次打开的观察记录";
    return entryCard(kept,caption);
  }
  function form(): string {
    const switcher=options(option("practice","用示例练习",mode==="practice"),option("own","记自己的观察",mode==="own"));
    if (!mode) return switcher+history();
    if (kept) return switcher+result()+history();
    let body="";
    if (mode==="practice") {
      const demo=moon?moonStamp("half"):picture("blossom","花瓣已经展开的梅花");
      body=`<div class="diary-example">${demo}<p>${moon?"课内示例 · 农历初八 · 校园":"课内示例 · 3 月 8 日 · 梅树旁"}<br>这张图里看到了什么？</p></div>`+
        `<fieldset><legend>选图中所见</legend>${Object.entries(examples).map(([key,label])=>`<label><input type="radio" name="answer" value="${key}"> ${label}</label>`).join("")}</fieldset>`;
    } else {
      body=`<div class="entry-inputs"><label>观察日期<input name="day" type="date" value="${escape(draft.day)}" max="${today()}"></label>
        ${moon?"":`<label>观察对象<input name="subject" maxlength="30" placeholder="例如，窗边的豆苗" value="${escape(draft.subject)}"></label>`}
        <label>观察地点<input name="place" maxlength="40" placeholder="例如，校园花坛" value="${escape(draft.place)}"></label></div>`;
      body+=moon?`<fieldset><legend>当时看见什么？</legend>${Object.entries(shapes).map(([key,label])=>`<label><input type="radio" name="shape" value="${key}" ${draft.shape===key?"checked":""}> ${label}</label>`).join("")}</fieldset>`:
        `<label>我的发现<textarea name="finding" maxlength="180" rows="2" placeholder="我看见……">${escape(draft.finding)}</textarea></label>`;
    }
    return switcher+`<form class="entry-form">${body}<button class="tool-btn" data-choice="save" type="button">${mode==="practice"?"收好练习卡":"保存我的记录"}</button></form>`+history();
  }
  const canResume=()=>read(topic).length>0 || (ownPage() && readProgress(progressKeys.daxiang).has(document.body.dataset.lesson!));
  return {
    history, form, result, entry:()=>kept, ready:()=>!!kept,
    shortcut:()=>canResume()?options(option("continue-journal","继续写我的观察记录")):"",
    resume:()=>canResume()?{cues:["journal"],nextStep:2}:undefined,
    choose(key:string,fields?:FormData) {
      if (mode==="own" && fields && !kept) {
        const field=(name:string,max:number)=>String(fields.get(name)??"").trim().slice(0,max);
        draft={day:field("day",10),subject:moon?"月亮":field("subject",30),place:field("place",40),finding:field("finding",180),shape:field("shape",16)};
      }
      if (key==="practice" || key==="own") { mode=key; kept=undefined; return say(clips,key); }
      if (key!=="save" || !mode || !fields || kept) return;
      if (mode==="practice") {
        const answer=String(fields.get("answer")??"");
        if (answer!==(moon?"half":"bloom")) return {cues:["invalid"],note:"再看看示例，把图里实际看到的样子选出来。"};
        kept={day:moon?"农历初八":"3 月 8 日",subject:moon?"月亮":"梅花",place:moon?"校园":"梅树旁",finding:examples[answer]};
      } else {
        const finding=moon && Object.hasOwn(shapes,draft.shape)?shapes[draft.shape]:draft.finding;
        if (!validDay(draft.day)||!draft.subject||!draft.place||!finding) return say(clips,"invalid");
        kept={day:draft.day,subject:draft.subject,place:draft.place,finding};
        persistence=save(topic,kept);
      }
      return say(clips,...(moon&&draft.shape==="cloud"&&mode==="own"?["cloud","saved"]:["saved"]));
    }
  };
}
