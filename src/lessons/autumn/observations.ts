import {annotatedText} from "../../catalog-text";

const assignments:Record<string,[string,string]> = {
  "draw-ant":["留下凭记忆画的蚂蚁","再拍观察后的画，数一数腿"],
  "fruit-detective":["拍下你猜的苹果","拍下称重或打开后的证据"],
  "sense-lab":["找到神秘的声音","再找一种能用手发现的特征"],
  "fruit-share":["为你选择的水果留个影","把自己的分享卡或拼盘收进来"],
  "animal-tracks":["选一种动物，停在你想看的动作","再选另一种，比较它们怎么动"],
  "animal-album":["拍下你选的谜底","再留一张自己的线索卡"],
  "body-directions":["拍下小禾转身前的朝向","转过身，再看看同一扇窗"],
  "campus-compass":["记住从哪一格出发","走到小花园，比较出发点和终点"],
  "sun-path":["记录早晨的太阳和影子","换个时段，看影子怎样变化"],
  "moon-portrait":["留下你的月亮记忆卡","打开观测窗，把两幅月亮放在一起看"],
  "moon-calendar":["保存月初的亮面","翻到另一天，比一比亮面"],
  "day-and-night":["记录白天的校园","等天暗下来，看看哪里亮了"],
  "field-diary":["记录花苞合着的样子","花瓣展开后，再留一张记录"],
  "water-temperature":["选一杯水测温，拍下读数","换一杯水，比一比读数"],
  "water-wheel":["记录水轮够不到水时的样子","降低水轮，拍下提到的水"],
  "water-race":["拍下原来两队的水位","换成相同的杯子，再拍一次"],
  "water-features":["透过纯水，拍下杯后的条纹","在五个样品里找到纯水"],
  "air-in-bottle":["记录盖紧时的瓶身","打开瓶盖，把水里的气泡拍下来"],
  "air-hunt":["拍下还没兜过空气的袋子","兜住空气，捏紧袋口再拍"],
  "air-features":["给圆气袋充气，拍下它的形状","换成长气袋，再拍一张"],
  "wheat-watch":["拍下一株完整的小麦","选一片叶或一支麦穗，拍下细节"],
  "plant-features":["拍下泡桐的花或叶","在草莓上拍到另一条线索"],
  "plant-id":["留下三个心形小叶的样子","放大花心，记住它的颜色"],
  "magnet-test":["拍下一种能被吸起的材料","再试一种，拍下没有被吸起的材料"],
  "magnet-gap":["把磁铁放远，拍下回形针","再靠近一些，拍下试吸结果"],
  "magnet-play":["把回形针装到纸青蛙背后","走到荷叶，留下终点照"],
  "sky-tools":["记录光学望远镜的镜筒","换成中国天眼，拍下接收面"]
};
type Shot={image:string;caption:string;date:string};
const activity=document.body.dataset.activity!;
const school=document.getElementById("school-specimens");
const tasks:[string,string]|undefined=school?["拍下你观察的实物","换一种条件，再拍一张作比较"]:assignments[activity];
if(tasks)mount(tasks);
function mount(tasks:[string,string]){
  const button=(text:string,py:string)=>{
    const b=document.createElement("button");b.type="button";b.innerHTML=annotatedText(text,py);return b;
  };
  let selected="";
  document.addEventListener("click",event=>{
    const target=event.target instanceof Element?event.target.closest<HTMLElement>("[data-choice],[data-flat],[data-pick]"):null;
    if(target)selected=target.dataset.choice||target.dataset.flat||target.dataset.pick||"";
  },true);
  const semester=school?document.body.dataset.term:document.body.dataset.term==="grade-1-second-term"?"spring":"autumn";
  const key="science-bag."+semester+"-evidence."+(document.body.dataset.lesson||"preview."+activity);
  const shots:(Shot|null)[]=[null,null];
  try{
    const stored=JSON.parse(localStorage.getItem(key)||"[]");
    if(Array.isArray(stored))stored.slice(0,2).forEach((s,i)=>{
      if(s && typeof s.caption==="string" && typeof s.date==="string" && typeof s.image==="string" && (!s.image||s.image.startsWith("data:image/")||s.image.startsWith("../assets/")))shots[i]=s;
    });
  }catch{/* Offline storage can be unavailable in private browsing. */}
  const strip=document.createElement("section");strip.className="field-camera";strip.setAttribute("aria-label","我的观察册");
  const prompt=document.createElement("span"), status=document.createElement("small");status.setAttribute("role","status");
  const snap=button("拍发现","pāi fā xiàn"),open=button("观察册","guān chá cè");
  strip.append(prompt,snap,open,status);
  const target=document.querySelector(".ant-lab,.experiment")!;
  target.append(strip);
  const dialog=document.createElement("dialog");dialog.className="field-album";dialog.setAttribute("aria-label","我的对照记录");
  const heading=document.createElement("h2");heading.textContent="我的对照记录";
  const spread=document.createElement("div");spread.className="observation-pair";
  const close=button("合上","hé shàng");close.onclick=()=>dialog.close();dialog.append(heading,spread,close);document.body.append(dialog);
  function draw(){
    const missing=shots.findIndex(s=>!s);prompt.textContent=missing===-1?"两次发现都收好了":tasks[missing];
    snap.disabled=missing===-1;open.setAttribute("aria-label","观察册，已有"+shots.filter(Boolean).length+"张");spread.replaceChildren();
    shots.forEach((s,i)=>{
      const figure=document.createElement("figure"),title=document.createElement("h3");title.textContent=tasks[i];figure.append(title);
      if(s){if(s.image){const img=new Image();img.src=s.image;img.alt=s.caption;figure.append(img);}
        const cap=document.createElement("figcaption");cap.textContent=s.caption;figure.append(cap);const date=document.createElement("small");date.textContent=s.date;figure.append(date);
        const redo=button("重拍这张","chóng pāi zhè zhāng");redo.onclick=()=>{dialog.close();capture(i);};figure.append(redo);
      }else{const empty=document.createElement("p");empty.textContent="等你来拍";figure.append(empty);}spread.append(figure);
    });
  }
  function capture(i:number){
    if(document.querySelector('#demo[aria-pressed="true"]')){status.textContent="结束演示后，可以拍下你自己的操作。";return;}
    const shown=(sel:string)=>[...document.querySelectorAll<HTMLElement>(sel)].filter(el=>el.checkVisibility());
    const text=(el:HTMLElement|undefined)=>{const copy=el?.cloneNode(true) as HTMLElement|undefined;copy?.querySelectorAll("rt").forEach(rt=>rt.remove());return copy?.textContent?.trim()||"";};
    let image="";
    const model=shown("#stage,#workbench-canvas").find(el=>document.body.dataset.renderer==="3d"&&el instanceof HTMLCanvasElement);
    const drawing=shown("#sheet,[data-moon-pad] svg,.sketch-mini").at(-1);
    if(model&&!drawing)model.dispatchEvent(new CustomEvent("observation-photo",{detail:(url:string)=>{image=url;}}));
    if(!image){
      const art=drawing||shown(".sun-chart,.spring-diagram")[0];
      if(art){const copy=art.cloneNode(true) as SVGElement;copy.setAttribute("xmlns","http://www.w3.org/2000/svg");image="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(copy.outerHTML);}
      else{
        const photos=shown("#flat img,#field img");
        const selectedPhoto=photos.find(el=>{
          const card=el.closest<HTMLElement>("[data-choice],[data-flat]");
          return !!selected&&(card?.dataset.choice===selected||card?.dataset.flat===selected);
        });
        const src=(selectedPhoto||photos[0])?.getAttribute("src")||"";
        if(src.startsWith("../assets/"))image=src;
        const map=shown("#field .place-grid")[0];
        if(map){
          const sheet=document.createElement("canvas");sheet.width=300;sheet.height=228;
          const g=sheet.getContext("2d")!;g.textAlign="center";g.textBaseline="middle";g.font="bold 13px sans-serif";
          [...map.children].forEach((cell,n)=>{
            const x=n%3*100,y=Math.floor(n/3)*76,person=cell.querySelector(".classmate,.map-you,img");
            g.fillStyle=person?"#c0d5b0":"#edf0d9";g.fillRect(x+1,y+1,98,74);
            const label=text(cell as HTMLElement).replace(/\s+/g," ").slice(0,11);
            g.fillStyle="#2b493b";g.fillText(label||((cell.querySelector("img")?"青蛙":"")),x+50,y+38,94);
          });image=sheet.toDataURL("image/webp",.82);
        }
      }
    }
    if(school&&!image){status.textContent="回到观察或动手步骤，就能拍下实物。";return;}
    const caption=school&&model?text(shown(".specimen-browser strong").at(-1)):[...new Set(["#feedback,#note-list li:last-child,#sheet-feedback",".spring-note:last-of-type p,.field-slip:last-of-type p,.field-note,.sharing-card li:last-child","#field [aria-pressed=true],#choices [aria-pressed=true]","#guide-text,#instruction"].map(sel=>text(shown(sel).at(-1))).filter(Boolean))].slice(0,2).join("　").slice(0,175);
    shots[i]={image,caption:caption||tasks[i],date:new Date().toLocaleDateString("zh-CN")};draw();
    try{localStorage.setItem(key,JSON.stringify(shots));status.textContent="已收进观察册";}catch{status.textContent="已收在本页，关闭后可能无法保留。";}
  }
  snap.onclick=()=>{const i=shots.findIndex(s=>!s);if(i>=0)capture(i);};
  open.onclick=()=>{draw();dialog.showModal();};draw();
}

