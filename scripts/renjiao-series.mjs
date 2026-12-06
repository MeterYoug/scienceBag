import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {pinyin} from "pinyin-pro";
import original from "../content/grade-1-first-term/catalog.json" with {type:"json"};
import games from "../content/grade-1-first-term/explorer.json" with {type:"json"};

export const reading=text=>pinyin(text,{nonZh:"removed",type:"array"}).join(" ");
const resource="assets/grade-1-first-term/explorer/";
const unitsCN="一二三四五六";
export const volumeIds=["g1a","g1b","g2a","g2b","g3a","g3b","g4a","g5a","g6a"];
export const modelImage=model=>"assets/renjiao/models/"+model+".webp";
export async function renjiaoSeries(){
  const books={},activities=new Map();
  for(const code of volumeIds){
    const g=Number(code[1]),spring=code[2]==="b",semester=spring?"spring":"autumn";
    const term="grade-"+g+"-"+(spring?"second":"first")+"-term";
    const course=JSON.parse(await readFile(new URL("../content/renjiao/"+term+"/coursebook.json",import.meta.url),"utf8"));
    const key=(g===1?"":"g"+g+"-")+semester;
    const grade=unitsCN[g-1]+"年级",termLabel=spring?"下册":"上册";
    const progress=code==="g1a"?"science-bag.progress.g1a":"science-bag.progress.renjiao."+code;
    const notes="人教／鄂教版 · "+grade+termLabel;
    const book={grade,gradePinyin:reading(grade),termLabel,termPinyin:reading(termLabel),home:"renjiao.html#shelf-"+key,catalog:"renjiao-catalog.html",
      progress,editionNote:notes,publisher:"人教／鄂教版 · 科学",units:[]};
    books[key]=book;
    let number=0;
    if(code==="g1a"){
      const first=original.units[0];
      book.units.push({title:first.title,page:1,label:"第一单元",pinyin:reading(first.title),lessons:first.lessons.map(item=>{
        const game=games[item.id];if(item.number)number++;
        return {...item,pinyin:reading(item.title),activity:game.model,href:"lessons/"+item.file,
          image:resource+(game.model==="review"?"tumbler":game.model)+".webp",lab3d:game.model!=="review",
          question:game.question,words:[{text:game.word,pinyin:reading(game.word),meaning:game.meaning}]};
      })});
    }
    for(const unit of course.units){
      const n=book.units.length+1,leaves=[],studies=[];
      const entry=(id,title,page,question,image)=>({id,title,page,pinyin:reading(title),activity:id,file:id+".html",href:"lessons/"+id+".html",image,lab3d:true,question,words:[]});
      for(const line of unit.lessons){
        const id=code+"-"+String(++number).padStart(2,"0");
        const item=entry(id,line.title,line.page,line.question,modelImage(line.trials[0].model));
        item.number=number;
        item.words=line.trials.map(t=>({text:t.action,pinyin:reading(t.action),meaning:t.observation}));
        leaves.push(item);
        const name=createHash("sha256").update(line.question).digest("hex").slice(0,24);
        const study={...line,id,audio:"../assets/renjiao/audio/"+name+".mp3"};
        studies.push(study);activities.set(id,{term,progress,review:false,studies:[study]});
      }
      const id=code+"-review-"+n;
      leaves.push(entry(id,"单元回顾",unit.review,"回看本单元的实物记录，哪些发现有证据支持？",modelImage(studies.at(-1).trials[1].model)));
      activities.set(id,{term,progress,review:true,studies});
      book.units.push({title:unit.title,label:"第"+unitsCN[n-1]+"单元",pinyin:reading(unit.title),page:unit.page,lessons:leaves});
    }
    if(code==="g1a"){
      const shape=units=>units.map(u=>[u.title,u.lessons.map(l=>[l.id,l.title,l.page,l.number])]);
      if(JSON.stringify(shape(book.units))!==JSON.stringify(shape(original.units)))throw Error("Existing first-grade bookmarks and print pages must match");
    }
  }
  return {books,activities};
}
