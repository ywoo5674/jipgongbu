// 평수별 배치 예시 페이지용 계산 (pages.py가 node로 실행해 JSON을 받아 감)
// 고칠 때: 목록(PRESETS)이나 assets/plan-core.js를 고친 뒤 `python3 _build/pages.py`
const path=require("path");
const J=require(path.join(__dirname,"..","assets","plan-core.js"));
const CAT=require(path.join(__dirname,"..","assets","products.json"));
const PRESETS=[
  ["oneroom-4py","원룸",4,"4평 원룸"],["oneroom-5py","원룸",5,"5평 원룸"],["oneroom-6py","원룸",6,"6평 원룸"],
  ["oneroom-7py","원룸",7,"7평 원룸"],["oneroom-8py","원룸",8,"8평 원룸"],["oneroom-10py","원룸",10,"10평 원룸"],
  ["bedroom-3py","침실",3,"3평 침실"],["bedroom-4py","침실",4,"4평 침실"],["bedroom-5py","침실",5,"5평 안방"],
  ["living-5py","거실",5,"5평 거실"],["living-7py","거실",7,"7평 거실"],["study-3py","작업방",3,"3평 작업방"]];
// 크기별로 들어가는지 볼 가구
const FIT={"원룸":"bed","침실":"bed","거실":"sofa","작업방":"desk"};
// 작은 방은 기본 가구를 한 단계 작게 (예시가 현실적이도록)
const FURN={"oneroom-4py":{bed:[1,0],desk:[0,0],ochair:[0,0],hanger:[0,0],shelf:[0,0],rug:[0,0]},
  "bedroom-3py":{bed:[1,0],night:[0,0],wardrobe:[1,0],lamp:[0,0],rug:[0,0]}};
const out=[];
for(const [slug,room,py,title] of PRESETS){
  const s=J.defaults(room),wd=J.pyToWD(py,J.ROOMS[room].ratio);s.W=wd[0];s.D=wd[1];if(FURN[slug])s.furn=JSON.parse(JSON.stringify(FURN[slug]));s.style={"원룸":"북유럽 내추럴","침실":"호텔식","거실":"미니멀","작업방":"모던 블랙&화이트"}[room];
  const R=J.run(s,CAT,{n:36}),b=R.plans[0];
  const fk=FIT[room],sizes=J.CAT[fk].sz,fit=[];
  sizes.forEach((z,i)=>{const t=JSON.parse(JSON.stringify(R.s));t.furn[fk]=[i,0];const P=J.plans(J.normalize(t),{n:14}),p=P.plans[0],m=p.a.m;
    const st=p.missing.length?"no":(m.fails||m.nBad||m.occ>=J.STD.occBad)?"tight":m.occ>=J.STD.occWarn?"ok-":"ok";
    fit.push({label:z[0],w:Math.round(z[1]*100),d:Math.round(z[2]*100),st,occ:Math.round(m.occ*100),minW:Math.round(Math.min(m.minW,1.2)*100),miss:p.missing})});
  out.push({slug,room,py,title,W:R.g.W,D:R.g.D,area:+(R.g.W*R.g.D).toFixed(1),style:R.s.style,fitKey:fk,fitName:J.CAT[fk].n,fit,
    plans:R.plans.map(p=>({id:p.id,label:p.label,desc:p.desc,missing:p.missing,added:p.added,
      items:p.items.map(i=>({name:i.name,w:Math.round(i.w*100),d:Math.round(i.d*100)})),
      m:{occ:Math.round(p.a.m.occ*100),minW:Math.round(Math.min(p.a.m.minW,1.2)*100),storage:+p.a.m.storage.toFixed(1),open:+p.a.m.open.toFixed(1)},
      checks:p.a.checks.map(c=>({lvl:c.lvl,t:c.t,d:c.d})),
      svg:J.planSvg(R.g,p.items,{bad:p.a.bad,marks:p.a.marks})})),
    iso:J.isoSvg(R.g,b.items,R.s.style),
    steps:R.steps,pal:R.pal,
    prods:R.shop.rows.filter(r=>r.p).map(r=>({item:r.item,why:r.why,name:r.p.name,price:r.p.price,link:r.p.link,img:r.p.img||""}))});
}
process.stdout.write(JSON.stringify(out));
