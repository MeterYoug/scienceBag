export const soundPreferenceKey="science-bag.settings.bag-muted";

export function soundMuted():boolean{
  try{return localStorage.getItem(soundPreferenceKey)==="on";}catch{return false;}
}
export function rememberMute(muted:boolean):void{
  try{localStorage.setItem(soundPreferenceKey,muted?"on":"off");}catch{/* The control still works on this page. */}
}

export function watchMute(update:(muted:boolean)=>void):void{
  window.addEventListener("pageshow",event=>{if(event.persisted)update(soundMuted());});
  window.addEventListener("storage",event=>{
    if(event.key===soundPreferenceKey||event.key===null)update(soundMuted());
  });
}
