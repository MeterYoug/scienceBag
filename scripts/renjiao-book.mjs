import {readFile,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {reading,renjiaoSeries} from "./renjiao-series.mjs";

export function editionLinks(current) {
  return [["daxiang","大象版","index.html#home-autumn"],["renjiao","人教／鄂教版","renjiao.html#home-autumn"]].map(([edition,label,url])=>
    `<a href="${url}" data-edition="${edition}"${current===edition?' aria-current="page"':""}>${label}</a>`).join("");
}
const labels=["取证","对照","解释","选一项操作，观察模型后把证据记下来。","记下这次观察","已记录","对照两份记录","这条证据来自哪次观察？","哪一项发现有证据支持？","再看看两份记录里的差别。","这句话与观察不符，再比较一次。","单元证据已整理","发现已记入书包","再做一次","移动开关手柄","断开","闭合","调节水浴温度","冷","暖","调节拨弦幅度","轻拨","重拨","拖到两端，分别记录。"];
export async function writeRenjiao({project,dist,fieldHome,flipTemplate,spreadTemplate,spine,fillTemplate,jsonForPage,style,script}){
  const {books:catalogs,activities}=await renjiaoSeries(),books=jsonForPage(catalogs);
  const first=catalogs.autumn,catalogHref=first.catalog+"#autumn/1",covers={},spines=[];
  for(const [key,catalog] of Object.entries(catalogs)){
    const cover=catalog.units[0].lessons[0].image;
    covers[key]="data:image/webp;base64,"+(await readFile(join(project,cover))).toString("base64");
    spines.push(spine({key,catalog,coverPath:cover}));
  }
  const firstList=first.units.flatMap(u=>u.lessons);
  await writeFile(join(dist,"renjiao.html"),fillTemplate(fieldHome,{
    flowerLabel:"一年级上册",flowerMax:firstList.length,flowerCount:"0／"+firstList.length,
    title:"人教／鄂教版科学书包",edition:"renjiao",editionLabel:"人教／鄂教版 · 一至六年级",editionTabs:editionLinks("renjiao"),
    term:"grade-1-first-term",catalogHref,books,shelfCovers:jsonForPage(covers),
    bookSpines:spines.join("\n"),start:firstList[0].href,
    bookSpread:fillTemplate(spreadTemplate,{backControl:'<button class="back-bag" type="button" id="return-book">← 放回书包</button>',
      catalogLink:`<a id="full-catalog" href="${catalogHref}">完整目录 ↗</a>`})
  }));
  await writeFile(join(dist,first.catalog),fillTemplate(flipTemplate,{
    mode:"official",books,style,script:script.replace(/<\/script/gi,"<\\/script"),
    bookSpread:fillTemplate(spreadTemplate,{backControl:'<a class="back-bag" id="return-bag" href="renjiao.html#shelf-autumn">← 返回书包</a>',catalogLink:""})
  }));
  const templates=await Promise.all(["lesson","series"].map(name=>readFile(join(project,"src/lessons/explorer/"+name+".html"),"utf8")));
  for(const [key,book] of Object.entries(catalogs)){
    const leaves=book.units.flatMap(u=>u.lessons.map(item=>({item,unit:u.title})));
    for(const [index,{item,unit}] of leaves.entries()){
      const study=activities.get(item.id),next=leaves[index+1]?.item;
      const back="../"+first.catalog+"#"+key+"/"+(index+1);
      let sound=0;
      const syllables=item.pinyin.split(" "),heading=[...item.title].map(c=>/[\u3400-\u9fff]/u.test(c)?`<ruby>${c}<rt>${syllables[sound++]}</rt></ruby>`:c).join("");
      const values={title:item.title,heading,id:item.id,page:item.page,unit,edition:book.editionNote,
        question:item.question,back,next:next?.file??back,nextText:next?"下一课 · "+next.title:"返回本册目录"};
      if(study){
        const words=new Set([...labels,"本课已完成","每次添一件相同的货物，移动砝码观察船身。","把砝码移到一侧，再移回中间。","再添一件，比较船身和水线。"]);
        for(const s of study.studies){
          [s.question,s.claim,s.foil,...s.trials.flatMap(t=>[t.action,t.observation])].forEach(w=>words.add(w));
        }
        values.term=study.term;
        values.data=jsonForPage({...study,id:item.id,readings:Object.fromEntries([...words].map(w=>[w,reading(w)]))});
      }
      await writeFile(join(dist,item.href),fillTemplate(templates[study?1:0],values));
    }
  }
}
