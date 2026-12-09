{
/* 공용 */
const $=id=>document.getElementById(id);
const rm=matchMedia("(prefers-reduced-motion: reduce)"),wide=matchMedia("(min-width: 761px)");
const beh=()=>rm.matches?"instant":"smooth";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const hdr=document.querySelector("body > header, #site > header");
const fmt=(n,d)=>n.toLocaleString("ko-KR",{maximumFractionDigits:d});

/* 표지 걷히는 효과 */
const cover=$("cover"),site=$("site");
if(cover&&site){
const sheet=cover.querySelector(".ctext"),spacer=$("spacer"),simple=matchMedia("(max-width: 900px), (hover: none)");
let H=1,CH=1,tick=false;
const measure=()=>{H=spacer.offsetHeight||innerHeight;CH=cover.offsetHeight||H};
// 휴대폰·터치·움직임 줄이기: 스크롤 따라 JS로 움직이지 않음(끊김 원인). 표지는 CSS만으로 자연스럽게 올라감
const off=()=>rm.matches||simple.matches;
const frame=()=>{
  if(off()){cover.style.transform=site.style.transform=sheet.style.opacity=site.style.opacity=site.style.willChange="";cover.style.visibility="";return}
  const s=Math.min(Math.max(scrollY,0),H),p=s/H;
  cover.style.transform=`translate3d(0,${(-p*CH).toFixed(1)}px,0)`;
  sheet.style.opacity=String(1-p*.5);
  cover.style.visibility=p>=1?"hidden":"visible";
  site.style.willChange=p>=1?"":"transform,opacity";
  site.style.transform=p>=1?"none":`translate3d(0,${(s-H).toFixed(1)}px,0) scale(${(.94+.06*p).toFixed(4)})`;
  site.style.opacity=p>=1?"":String(.35+.65*p);
};
addEventListener("scroll",()=>{if(off())return;if(!tick){tick=true;requestAnimationFrame(()=>{tick=false;frame()})}},{passive:true});
addEventListener("resize",()=>{if(off())return;measure();frame()});
[rm,simple].forEach(m=>{if(m.addEventListener)m.addEventListener("change",()=>{measure();frame()})});
measure();frame();
document.getElementById("enter").addEventListener("click",()=>scrollTo({top:site.offsetTop,behavior:beh()}));
}

/* 페이지 안 이동 (머리 메뉴 높이만큼 띄우기) */
const goTo=(id,b)=>{
  const el=$(id);if(!el)return false;
  let y=0,n=el;while(n){y+=n.offsetTop;n=n.offsetParent}
  const off=wide.matches&&hdr?hdr.offsetHeight+8:0;
  scrollTo({top:Math.max(0,y-off),behavior:b||beh()});return true;
};
document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute("href").slice(1);if(id&&goTo(id))e.preventDefault()});
if(location.hash)requestAnimationFrame(()=>goTo(decodeURIComponent(location.hash.slice(1)),"instant"));

/* 글 목록 */
const posts=[
 {t:"가구 배치 치수 총정리",c:"인테리어",d:"통로 60cm, 침대 옆, 책상 뒤, 식탁 뒤까지 비워야 할 간격을 한 장으로.",m:9,h:"/posts/furniture-clearance-guide/"},
 {t:"침대 크기별로 필요한 방 크기",c:"인테리어",d:"퀸 침대는 몇 평부터? 방 크기별로 직접 계산한 결과.",m:7,h:"/posts/bed-size-room-size/"},
 {t:"남향이 무조건 좋을까? 방향별 채광 차이",c:"집 구하기",d:"계절별 해 높이와 방향별 햇빛 시간을 계산해 비교했어요.",m:8,h:"/posts/house-orientation-sunlight/"},
 {t:"원룸 가구 배치 실수 5가지",c:"인테리어",d:"같은 방도 배치만 바꾸면 넓어져요. 돈 안 드는 고치는 법까지.",m:7,h:"/posts/oneroom-layout-mistakes/"},
 {t:"6평 원룸 꾸미기, 예산별로 어디에 쓸까",c:"인테리어",d:"30만원 이하부터 100만원 이상까지 우선순위와 가격대.",m:8,h:"/posts/6pyeong-oneroom-budget/"},
 {t:"벽 모서리 곰팡이, 환기만 탓하면 안 되는 이유",c:"하자·관리",d:"결로는 습기가 아니라 차가운 벽 표면에서 시작돼요.",m:6,h:"/journal/#featured"},
 {t:"전용 59㎡가 왜 25평일까: 전용·공급·계약면적",c:"집 구하기",d:"광고 평형과 실제 내 집 면적이 다른 이유.",m:5,h:"/calc/"},
 {t:"자취방 보러 갈 때 10분 안에 확인할 것",c:"집 구하기",d:"수압, 배수, 창 방향, 콘센트까지 현장 체크 순서.",m:7,h:"/checklist/"},
 {t:"도면 기호 읽는 법: 문, 창, 벽 두께",c:"도면 읽기",d:"분양 평면도에서 꼭 봐야 할 기호만 추렸어요."},
 {t:"층간소음, 바닥 구조를 알면 보이는 것",c:"도면 읽기",d:"슬래브 두께와 완충재가 소음에 주는 영향."},
 {t:"벽지 들뜸과 곰팡이, 구별하는 방법",c:"하자·관리",d:"시공 문제인지 습기 문제인지 보는 포인트."},
 {t:"벽에 못 박기 전에: 콘크리트·석고보드 구별",c:"인테리어",d:"두드리는 소리와 자석으로 벽 종류 알기."}
];
const postCard=p=>{const inner=`<span class="cat">${esc(p.c)}</span><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p><span class="meta">${p.h?p.m+"분 읽기":"준비 중"}</span>`;return p.h?`<a class="card" href="${esc(p.h)}">${inner}</a>`:`<div class="card soon">${inner}</div>`};
const cards=$("cards"),qi=$("q"),sform=$("sform");
if(cards){
  const chips=$("chips"),cats=["전체",...new Set(posts.map(p=>p.c))],qp=new URLSearchParams(location.search);
  let cat=cats.includes(qp.get("c"))?qp.get("c"):"전체",q=(qp.get("q")||"").trim();
  if(qi&&q)qi.value=q;
  const drawChips=()=>{chips.innerHTML=cats.map(c=>`<button class="chip" type="button" aria-pressed="${c===cat}" data-c="${esc(c)}">${esc(c)}</button>`).join("")};
  const draw=()=>{const list=posts.filter(p=>(cat==="전체"||p.c===cat)&&(!q||(p.t+p.d+p.c).includes(q)));
    cards.innerHTML=list.length?list.map(postCard).join(""):`<div class="empty">"${esc(q)}"에 맞는 글이 아직 없어요. 다른 단어로 찾아보세요.</div>`};
  chips.addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;cat=b.dataset.c;drawChips();draw()});
  if(qi)qi.addEventListener("input",()=>{q=qi.value.trim();draw()});
  if(sform)sform.addEventListener("submit",e=>{e.preventDefault();q=(qi&&qi.value||"").trim();draw();goTo("posts")});
  drawChips();draw();
}else if(sform){
  sform.addEventListener("submit",e=>{e.preventDefault();const v=(qi&&qi.value||"").trim();location.href="/journal/"+(v?"?q="+encodeURIComponent(v):"")+"#posts"});
}
/* 원룸 꾸미기: 가격대로 보기 */
const orf=document.querySelector(".orfilter");
if(orf)orf.addEventListener("click",e=>{const b=e.target.closest("[data-max]");if(!b)return;const mx=+b.dataset.max||Infinity;
  orf.querySelectorAll("[data-max]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  document.querySelectorAll("#oneroom .pc[data-price]").forEach(c=>{c.hidden=(+c.dataset.price||0)>mx});
  document.querySelectorAll("#oneroom .sgroup").forEach(g=>{g.hidden=![...g.querySelectorAll(".pc")].some(c=>!c.hidden)})});
/* 홈: 최신 글 */
const latest=$("latest");
if(latest)latest.innerHTML=posts.filter(p=>p.h).slice(0,4).map(postCard).join("");

if($("m2")){
/* 평수 계산기 */
const PY=400/121,m2=document.getElementById("m2"),py=document.getElementById("py"),out=document.getElementById("out"),lab=document.getElementById("outLabel");
const calc=src=>{
  const a=src==="m2"?m2:py,b=src==="m2"?py:m2,v=parseFloat(a.value),ok=Number.isFinite(v)&&v>=0;
  b.value=ok?(src==="m2"?v/PY:v*PY).toFixed(2):"";
  lab.textContent=ok?`${fmt(v,2)}${src==="m2"?"㎡는":"평은"}`:"값을 입력하세요";
  out.textContent=ok?(src==="m2"?`${fmt(v/PY,1)}평`:`${fmt(v*PY,1)}㎡`):"–";
  try{localStorage.setItem("jg-calc",JSON.stringify({src,v:a.value}))}catch(e){}
};
m2.addEventListener("input",()=>calc("m2"));py.addEventListener("input",()=>calc("py"));
const pre=document.getElementById("presets");
pre.innerHTML=[33,49,59,74,84,114].map(v=>`<button class="chip" type="button" data-v="${v}">${v}㎡</button>`).join("");
pre.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;m2.value=b.dataset.v;calc("m2")});
try{const s=JSON.parse(localStorage.getItem("jg-calc")||"null");if(s){(s.src==="py"?py:m2).value=s.v;calc(s.src)}else calc("m2")}catch(e){calc("m2")}
}

if($("checks")){
/* 체크리스트 */
const items=[["수압","주방·욕실 물을 동시에 틀어 세기와 온수 나오는 시간 확인"],["배수","물이 고이지 않고 빠지는지, 하수구 냄새는 없는지"],["곰팡이 흔적","창틀 아래, 벽 모서리, 붙박이장 안쪽 얼룩"],["창 방향과 채광","낮에 방문해 해 드는 방향과 앞 건물 거리 보기"],["창문·방충망","잘 닫히는지, 틈새 바람, 방충망 찢어짐"],["콘센트","책상·침대 놓을 자리 근처에 있는지"],["소음","창을 닫고 1~2분 조용히 서서 듣기"],["보일러","제조 연도와 작동 여부, 난방비 포함 여부"],["휴대폰 신호","방 안쪽과 화장실에서 통화·데이터 확인"],["권리관계","등기부등본으로 소유자와 근저당 확인 (중개사와 함께)"]];
const ul=document.getElementById("checks");let saved={};try{saved=JSON.parse(localStorage.getItem("jg-check")||"{}")}catch(e){}
ul.innerHTML=items.map((it,i)=>`<li><label><input type="checkbox" id="ck${i}" ${saved[i]?"checked":""}><span><b>${esc(it[0])}</b><span class="d">${esc(it[1])}</span></span></label></li>`).join("");
const upd=()=>{const bx=[...ul.querySelectorAll("input")],n=bx.filter(b=>b.checked).length;document.getElementById("pct").textContent=`${n} / ${bx.length} 확인`;document.getElementById("bar").style.width=(n/bx.length*100)+"%";const o={};bx.forEach((b,i)=>{if(b.checked)o[i]=1});try{localStorage.setItem("jg-check",JSON.stringify(o))}catch(e){}};
ul.addEventListener("change",upd);document.getElementById("reset").addEventListener("click",()=>{ul.querySelectorAll("input").forEach(b=>b.checked=false);upd()});upd();
}

/* 스타일별 색 조합 (플래너·성향 테스트 공용) */
const PAL={"미니멀":[["퓨어 화이트","#F4F4F1","벽·큰 가구 · 60%"],["라이트 그레이","#C9C9C4","패브릭·러그 · 30%"],["차콜","#3A3A3A","조명·소품 · 10%"]],
 "북유럽 내추럴":[["웜 화이트","#F1ECE3","벽·침구 · 60%"],["오크 우드","#B98A5A","가구·러그 · 30%"],["세이지 그린","#7E9A82","쿠션·화분 · 10%"]],
 "모던 블랙&화이트":[["오프 화이트","#F5F5F3","벽·침구 · 60%"],["블랙","#1F1F1F","가구 프레임·조명 · 30%"],["브러시드 골드","#B08D57","액자·소품 · 10%"]],
 "빈티지":[["크림 베이지","#E8DCC6","벽·침구 · 60%"],["월넛","#6B4A33","가구 · 30%"],["버건디","#7A2E2E","쿠션·패브릭 · 10%"]],
 "호텔식":[["그레이지","#D9D2C7","벽·침구 · 60%"],["토프","#8C7B6B","헤드보드·커튼 · 30%"],["브론즈","#9C7A4B","조명·소품 · 10%"]]};

/* 인테리어 플래너는 /assets/plan-core.js + /assets/planner.js (플래너 페이지에서만 불러옴) */

/* 인테리어 성향 테스트 */
{
const SK=["미니멀","북유럽 내추럴","모던 블랙&화이트","빈티지","호텔식"];
const STY={
 "미니멀":{one:"덜어낼수록 편안한 사람",desc:"물건이 적고 바닥이 넓게 비어 있을 때 마음이 편해지는 타입이에요. 색은 2~3가지로 줄이고, 수납은 문 뒤로 숨기는 게 핵심이에요.",tips:["보이는 곳의 물건 수를 절반으로","가구는 낮고 선이 단순한 것으로","색은 흰색·회색·검정 안에서"]},
 "북유럽 내추럴":{one:"햇살과 원목이 어울리는 사람",desc:"밝은 원목과 패브릭, 식물이 있는 따뜻한 공간을 좋아하는 타입이에요. 자연 소재를 섞고 조명을 전구색으로 맞추면 완성돼요.",tips:["밝은 오크 원목 가구 위주로","화분 하나는 꼭","천장등 대신 전구색 스탠드"]},
 "모던 블랙&화이트":{one:"선명하고 세련된 걸 좋아하는 사람",desc:"군더더기 없는 선과 분명한 대비를 좋아하는 타입이에요. 화이트 바탕에 블랙은 선으로만 쓰고, 그레이로 사이를 이어주세요.",tips:["블랙은 프레임·조명 같은 선으로만","가구 표면은 매끈한 무광","소품은 모노톤으로 하나씩"]},
 "빈티지":{one:"이야기가 있는 물건을 아끼는 사람",desc:"짙은 원목과 따뜻한 색, 오래 쓴 듯한 물건에서 편안함을 느끼는 타입이에요. 좋아하는 물건은 보여주되 색은 브라운 계열로 묶어주세요.",tips:["짙은 원목 가구 한두 개를 중심으로","황동 조명·패턴 러그로 포인트","진열은 한 구역에 모아서"]},
 "호텔식":{one:"정돈된 휴식이 중요한 사람",desc:"깔끔하게 정리된 침실과 은은한 조명에서 쉬는 걸 좋아하는 타입이에요. 대칭 배치, 차분한 톤, 간접조명이 핵심이에요.",tips:["침대 양쪽 협탁과 조명을 대칭으로","침구는 화이트·그레이지","천장등은 끄고 간접조명으로"]}};
const QZ=[
 {q:"쉬는 날, 가장 편한 집의 모습은?",o:[["아무것도 없이 깨끗하게 비운 바닥",{0:2}],["햇살 드는 창가와 화분",{1:2}],["선이 깔끔하고 세련된 거실",{2:2}],["좋아하는 물건에 둘러싸인 아늑함",{3:2}],["호텔처럼 정돈된 침대",{4:2}]]},
 {q:"끌리는 색 조합은?",o:[["화이트 · 그레이",{0:2,2:1},["#F4F4F1","#C9C9C4","#9A9A95"]],["화이트 · 오크 · 세이지",{1:2},["#F1ECE3","#B98A5A","#7E9A82"]],["블랙 · 화이트 · 그레이",{2:2},["#1F1F1F","#F5F5F3","#8A8A86"]],["크림 · 월넛 · 버건디",{3:2},["#E8DCC6","#6B4A33","#7A2E2E"]],["그레이지 · 토프 · 브론즈",{4:2},["#D9D2C7","#8C7B6B","#9C7A4B"]]]},
 {q:"손이 가는 가구 소재는?",o:[["매끈한 무광 화이트",{0:2,2:1}],["밝은 원목과 라탄",{1:2}],["블랙 메탈과 유리",{2:2}],["짙은 원목과 가죽",{3:2}],["부드러운 패브릭",{4:2,1:1}]]},
 {q:"저녁에 켜두고 싶은 조명은?",o:[["밝은 천장등 하나면 충분",{0:2}],["전구색 스탠드 여러 개",{1:2,3:1}],["얇은 라인 조명이나 펜던트",{2:2}],["황동 테이블 램프",{3:2}],["침대 뒤 은은한 간접조명",{4:2}]]},
 {q:"물건은 어떻게 두는 편인가요?",o:[["전부 수납장 안에 숨긴다",{0:2,4:1}],["예쁜 건 바구니나 선반에 꺼내둔다",{1:2}],["딱 몇 개만 골라 진열한다",{2:2}],["모은 물건을 보여주는 게 좋다",{3:2}],["침실만큼은 아무것도 안 둔다",{4:2}]]},
 {q:"하나만 들인다면 어떤 소품?",o:[["소품은 없어도 된다",{0:2}],["큰 화분",{1:2}],["흑백 아트 액자",{2:2}],["빈티지 램프나 오래된 책",{3:2}],["디퓨저와 좋은 침구",{4:2}]]},
 {q:"집에서 가장 중요한 건?",o:[["넓어 보이는 것",{0:2}],["따뜻하고 편안한 것",{1:2,4:1}],["세련돼 보이는 것",{2:2}],["나다운 개성",{3:2}],["푹 자고 쉬는 것",{4:2}]]}];
/* 쿠팡 파트너스 추천 가구 띠 */
const pkSec=$("picks");let pkInit=()=>{};
if(pkSec){
const pkRow=document.getElementById("pkRow"),pkChips=document.getElementById("pkChips"),pkPrev=document.getElementById("pkPrev"),pkNext=document.getElementById("pkNext");
let PK=[],pkSel="전체";
const pkUpd=()=>{const m=pkRow.scrollWidth-pkRow.clientWidth;pkPrev.disabled=pkRow.scrollLeft<4;pkNext.disabled=pkRow.scrollLeft>=m-4};
const pkDay=d=>{const m=String(d||"").match(/^(\d{4})-(\d\d)-(\d\d)$/);return m?`${m[1]}년 ${+m[2]}월 ${+m[3]}일`:""};
const pkDraw=()=>{const list=pkSel==="전체"?PK:PK.filter(p=>p.s===pkSel);
  const ds=[...new Set(list.map(p=>p.d).filter(Boolean))].sort(),de=document.getElementById("pkDate");
  if(ds.length){const a=ds[0],b=ds[ds.length-1];de.textContent=`가격은 ${pkDay(a)}${a!==b?`~${a.slice(0,4)===b.slice(0,4)?pkDay(b).replace(/^\d{4}년 /,""):pkDay(b)}`:""} 쿠팡 판매가 기준이며 바뀔 수 있어요.`}
  pkRow.innerHTML=list.map(p=>`<a class="pk" href="${esc(p.link)}" target="_blank" rel="sponsored nofollow noopener">${p.img?`<span class="pkimg"><img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></span>`:""}<span class="pkst">${esc(p.s)}</span><b>${esc(p.item)}</b>${p.name?`<span class="pkn">${esc(p.name)}</span>`:""}<span class="pkp">${esc(p.price||"")}</span></a>`).join("");
  pkRow.scrollLeft=0;pkUpd()};
pkInit=j=>{const st=j&&j.styles||{};
  const pkOk=p=>p&&/^https:\/\/link\.coupang\.com\//.test(p.link||""),pkIt=(s,p,d)=>({s,d,item:p.item,name:p.name,price:p.price,link:p.link,img:/^https:\/\/[a-z0-9.-]+\.coupangcdn\.com\//.test(p.img||"")?p.img:""});
  const groups=Object.entries(st).map(([s,a])=>(Array.isArray(a)?a:[]).filter(pkOk).map(p=>pkIt(s,p,j["_가격기준"])));
  const cj=j&&j.cats||{};(Array.isArray(cj.groups)?cj.groups:[]).forEach(g=>{if(g&&g.title)groups.push((Array.isArray(g.items)?g.items:[]).filter(pkOk).map(p=>pkIt(g.title,p,cj["_가격기준"])))});
  PK=[];const n=Math.max(0,...groups.map(g=>g.length));for(let i=0;i<n;i++)groups.forEach(g=>{if(g[i])PK.push(g[i])});
  if(!PK.length){pkSec.hidden=true;return}
  const sts=groups.filter(g=>g.length).map(g=>g[0].s);
  pkChips.innerHTML=["전체",...sts].map(c=>`<button type="button" class="chip" aria-pressed="${c===pkSel}" data-s="${esc(c)}">${esc(c)}</button>`).join("");
  pkDraw()};
pkChips.addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(!b)return;pkSel=b.dataset.s;pkChips.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",String(c===b)));pkDraw()});
const pkGo=d=>pkRow.scrollBy({left:d*Math.max(160,pkRow.clientWidth*.8),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
pkPrev.addEventListener("click",()=>pkGo(-1));pkNext.addEventListener("click",()=>pkGo(1));
pkRow.addEventListener("scroll",pkUpd,{passive:true});addEventListener("resize",pkUpd);
}
/* 사진 속 가구 태그: 점을 누르면 사진 바로 아래 줄에 비슷한 쿠팡 파트너스 가구 */
const lookImgs=[...document.querySelectorAll("img[data-look]")];
const lkInit=j=>{const LK=j&&j.looks||{},ST=j&&j.styles||{},pd=String(j&&j["_가격기준"]||"").match(/^\d{4}-(\d\d)-(\d\d)$/),PD=pd?` · ${+pd[1]}/${+pd[2]} 기준`:"";
  const OR=(j&&j.oneroom||[]).flatMap(c=>c&&c.items||[]);
  const find=(s,i)=>(s==="원룸"?OR:(ST[s]||[])).find(p=>p&&p.item===i&&/^https:\/\/link\.coupang\.com\//.test(p.link||""));
  const PH='<p class="hsph">사진 속 흰 점에는 비슷한 가구 정보가 있어요.</p>';
  lookImgs.forEach(img=>{const L=LK[img.dataset.look];const fig=img.parentElement;if(!L||!fig||fig.querySelector(".hs"))return;
    const tg=(L.tags||[]).map(t=>({...t,p:find(t.s,t.i)})).filter(t=>t.p&&t.x>=0&&t.x<=1&&t.y>=0&&t.y<=1);if(!tg.length)return;
    const wrap=document.createElement("div");wrap.className="lkwrap"+(fig.classList.contains("look")?" lkcard":"")+(fig.classList.contains("wide")?" wide":"");
    fig.parentNode.insertBefore(wrap,fig);wrap.appendChild(fig);fig.classList.add("hasTags");
    fig.insertAdjacentHTML("beforeend",tg.map((t,k)=>`<button type="button" class="hs" data-k="${k}" aria-pressed="false" aria-label="비슷한 가구 보기: ${esc(t.i)}"><span aria-hidden="true"></span></button>`).join(""));
    wrap.insertAdjacentHTML("beforeend",`<div class="hsbar" aria-live="polite">${PH}</div>`);
    const btns=[...fig.querySelectorAll(".hs")],bar=wrap.querySelector(".hsbar");let open=-1;
    const measure=()=>{const cw=fig.clientWidth,ch=fig.clientHeight,iw=img.naturalWidth||L.w,ih=img.naturalHeight||L.h,cs=getComputedStyle(img);let w=cw,h=ch,ox=0,oy=0;
      if(cs.objectFit==="cover"&&iw&&ih){const k=Math.max(cw/iw,ch/ih);w=iw*k;h=ih*k;const op=cs.objectPosition.split(" ").map(v=>parseFloat(v)/100);ox=(cw-w)*(Number.isFinite(op[0])?op[0]:.5);oy=(ch-h)*(Number.isFinite(op[1])?op[1]:.5)}
      btns.forEach((b,k)=>{const x=ox+tg[k].x*w,y=oy+tg[k].y*h,vis=x>=16&&x<=cw-16&&y>=16&&y<=ch-16;b.style.left=x+"px";b.style.top=y+"px";b.hidden=!vis})};
    const reset=()=>{if(open>=0){btns[open].setAttribute("aria-pressed","false");btns[open].classList.remove("on")}open=-1;bar.innerHTML=PH};
    const show=k=>{const t=tg[k],p=t.p,im=/^https:\/\/[a-z0-9.-]+\.coupangcdn\.com\//.test(p.img||"")?p.img:"";reset();
      bar.innerHTML=`<a class="hsprod" href="${esc(p.link)}" target="_blank" rel="sponsored nofollow noopener">${im?`<img src="${esc(im)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:""}<span class="hst"><span class="hk"><span class="adl">광고</span>비슷한 가구</span><b>${esc(t.i)}</b>${p.name?`<span class="hn">${esc(p.name)}</span>`:""}<span class="hp">${esc(p.price||"")}<small>${PD}</small></span></span><span class="hgo">쿠팡에서 보기 ↗</span></a>`;
      open=k;btns[k].setAttribute("aria-pressed","true");btns[k].classList.add("on")};
    fig.addEventListener("click",e=>{const b=e.target.closest(".hs");if(!b)return;e.preventDefault();e.stopPropagation();const k=+b.dataset.k;open===k?reset():show(k)});
    wrap.addEventListener("keydown",e=>{if(e.key==="Escape"&&open>=0){const k=open;reset();btns[k].focus()}});
    if(window.ResizeObserver)new ResizeObserver(measure).observe(fig);else addEventListener("resize",measure);
    if(!img.complete)img.addEventListener("load",measure);measure()})};
const box=document.getElementById("quiz");let ans=[],PROD=null,PDATE="",prodErr=false;
if(box||pkSec||lookImgs.length)fetch("/assets/products.json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{PROD=j&&j.styles||null;PDATE=(j&&j["_가격기준"])||"";try{pkInit(j)}catch(e){if(pkSec)pkSec.hidden=true}try{lkInit(j)}catch(e){}}).catch(()=>{prodErr=true;if(pkSec)pkSec.hidden=true});
if(box){
const ask=()=>{const i=ans.length,Q=QZ[i];
  box.innerHTML=`<div class="qtop"><span>질문 ${i+1} / ${QZ.length}</span><div class="qbar" aria-hidden="true"><i style="width:${(i/QZ.length*100).toFixed(0)}%"></i></div></div>
  <h3 class="qq">${esc(Q.q)}</h3>
  <div class="qopts">${Q.o.map((o,k)=>`<button type="button" class="qo" data-k="${k}">${o[2]?`<span class="qsw" aria-hidden="true">${o[2].map(c=>`<i style="background:${c}"></i>`).join("")}</span>`:""}<span>${esc(o[0])}</span></button>`).join("")}</div>
  ${i?`<div class="qnav"><button type="button" class="linkbtn" id="qBack">← 이전 질문</button></div>`:""}`};
const pickLink=p=>{const own=typeof p.link==="string"&&/^https:\/\//.test(p.link);return{href:own?p.link:"https://www.coupang.com/np/search?q="+encodeURIComponent(p.search||p.item),own}};
const result=()=>{
  const sc=[0,0,0,0,0];ans.forEach((k,i)=>{const m=QZ[i].o[k][1];for(const s in m)sc[s]+=m[s]});
  const tot=sc.reduce((a,b)=>a+b,0)||1,order=SK.map((n,i)=>({n,v:sc[i]})).sort((a,b)=>b.v-a.v),top=order[0].n,S=STY[top],pal=PAL[top]||[];
  const prods=PROD&&PROD[top]||[],anyOwn=prods.some(p=>pickLink(p).own);
  try{localStorage.setItem("jg-taste",top)}catch(e){}
  box.innerHTML=`<div class="qres">
   <span class="tag">나의 인테리어 성향</span>
   <h3 class="rt">${esc(top)}</h3><p class="r1">${esc(S.one)}</p>
   <div class="rgrid">
    <div><p style="margin:0 0 14px">${esc(S.desc)}</p>
     <div class="pal" aria-label="추천 색 조합">${pal.map(c=>`<span><i style="background:${c[1]}"></i><small>${esc(c[0])}</small></span>`).join("")}</div>
     <ul class="tips">${S.tips.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></div>
    <div><b style="display:block;margin-bottom:6px">성향 비율</b><ul class="bars">${order.map((o,i)=>`<li><span>${esc(o.n)}</span><span class="bt"><i style="width:${(o.v/tot*100).toFixed(0)}%;background:${i?"var(--oak)":"var(--walnut)"}"></i></span><span>${Math.round(o.v/tot*100)}%</span></li>`).join("")}</ul></div>
   </div>
   <h4 class="ph4">${esc(top)} 스타일에 필요한 가구</h4>
   ${prods.length?`${anyOwn?`<p class="disc"><span class="adl">광고</span>이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>`:""}<div class="prods">${prods.map(p=>{const L=pickLink(p);const im=typeof p.img==="string"&&/^https:\/\/[a-z0-9.-]+\.coupangcdn\.com\//.test(p.img)?p.img:"";return `<article class="pc">${im?`<a class="pimg" href="${esc(L.href)}" target="_blank" rel="sponsored nofollow noopener" tabindex="-1" aria-hidden="true"><img src="${esc(im)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></a>`:""}<span class="pcat">${esc(p.cat)}</span><b>${esc(p.item)}</b>${p.name?`<span class="pname">${esc(p.name)}</span>`:""}<p>${esc(p.why)}</p><div class="pf"><span class="pp">${esc(p.price)}</span><a class="btn sm${L.own?" solid":""}" href="${esc(L.href)}" target="_blank" rel="${L.own?"sponsored nofollow noopener":"nofollow noopener"}">${L.own?"쿠팡에서 보기":"쿠팡에서 찾아보기"} ↗</a></div></article>`}).join("")}</div>
    <p class="small" style="margin:10px 0 0">${PDATE&&anyOwn?`가격은 ${esc(PDATE.replace(/^(\d{4})-(\d\d)-(\d\d)$/,(m,y,mo,da)=>`${y}년 ${+mo}월 ${+da}일`))} 쿠팡 판매가 기준이며 바뀔 수 있어요. 상품은 사이트 예시 이미지의 분위기에 맞춰 골랐어요.`:"가격은 대략적인 범위이며 제품마다 달라요."}</p>`
    :`<p class="small">${prodErr?"가구 목록을 불러오지 못했어요. 새로고침해 주세요.":"가구 목록을 불러오는 중이에요…"}</p>`}
   <div class="ract"><a class="btn solid" href="/planner/?style=${encodeURIComponent(top.split(" ")[0])}" id="qToPlan">이 스타일로 AI 플랜 받기</a><button type="button" class="btn" id="qCopy">결과 복사</button><button type="button" class="btn" id="qAgain">다시 하기</button></div>
   <p class="small" id="qMsg" aria-live="polite" style="margin:8px 0 0"></p></div>`;
  if(!PROD&&!prodErr){const t=setInterval(()=>{if(PROD||prodErr){clearInterval(t);result()}},300)}
};
box.addEventListener("click",e=>{
  const o=e.target.closest(".qo");if(o){ans.push(+o.dataset.k);if(ans.length<QZ.length)ask();else result();box.scrollIntoView({block:"nearest",behavior:rm.matches?"instant":"smooth"});return}
  if(e.target.closest("#qBack")){ans.pop();ask();return}
  if(e.target.closest("#qAgain")){ans=[];ask();return}
  if(e.target.closest("#qCopy")){const top=box.querySelector(".rt").textContent,txt=`내 인테리어 성향은 '${top}'! 집공부(jipgongbu) 성향 테스트 https://jipgongbu.co.kr/taste/`,m=document.getElementById("qMsg");
    (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>{m.textContent="결과를 복사했어요. 친구에게 붙여넣어 보내보세요."}).catch(()=>{m.textContent=txt})}
});
ask();
}
}

/* 쇼케이스 슬라이더 (홈) */
if($("slides")){
const sl=$("slides"),items=[...sl.querySelectorAll(".slide")],dots=document.getElementById("dots");
dots.innerHTML=items.map((_,i)=>`<button type="button" aria-label="${i+1}번째 예시"></button>`).join("");
const db=[...dots.children];let cur=0,timer=null;
// 다음 장 사진을 미리 받아 디코딩해 두고 넘김(넘어가는 순간 사진이 늦게 떠서 끊기는 것 방지)
const imgs=items.map(x=>x.querySelector("img"));
const ready=i=>{const im=imgs[(i+items.length)%items.length];if(!im)return Promise.resolve();if(im.loading==="lazy")im.loading="eager";
  const dec=()=>im.decode?im.decode().catch(()=>{}):Promise.resolve();
  return im.complete&&im.naturalWidth?dec():new Promise(r=>{im.addEventListener("load",r,{once:true});im.addEventListener("error",r,{once:true});setTimeout(r,4000)}).then(dec)};
const warm=()=>imgs.forEach((im,k)=>{if(k&&im&&im.loading==="lazy")setTimeout(()=>{im.loading="eager"},k*400)});
if(document.readyState==="complete")setTimeout(warm,1500);else addEventListener("load",()=>setTimeout(warm,1500),{once:true});
const show=(i,user)=>{cur=(i+items.length)%items.length;sl.scrollTo({left:items[cur].offsetLeft-sl.offsetLeft,behavior:rm.matches?"instant":"smooth"});if(user)stop();ready(cur+1)};
// 자동 넘김은 슬라이드가 화면에 충분히 보이고, 화면을 스크롤하는 중이 아닐 때만(휴대폰에서 스크롤이 멈칫하는 것 방지)
let vis=!("IntersectionObserver" in window),lastScroll=0;
if(!vis)new IntersectionObserver(es=>{vis=es[es.length-1].intersectionRatio>=.6},{threshold:[0,.6,1]}).observe(sl);
addEventListener("scroll",()=>{lastScroll=performance.now()},{passive:true});
const mark=()=>{const i=Math.round(sl.scrollLeft/Math.max(1,sl.clientWidth));cur=Math.min(items.length-1,Math.max(0,i));db.forEach((b,k)=>b.setAttribute("aria-current",k===cur?"true":"false"))};
let st=null;sl.addEventListener("scroll",()=>{clearTimeout(st);st=setTimeout(mark,60)},{passive:true});
db.forEach((b,k)=>b.addEventListener("click",()=>show(k,true)));
document.getElementById("sPrev").addEventListener("click",()=>show(cur-1,true));
document.getElementById("sNext").addEventListener("click",()=>show(cur+1,true));
sl.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();show(cur+1,true)}if(e.key==="ArrowLeft"){e.preventDefault();show(cur-1,true)}});
const stop=()=>{clearInterval(timer);timer=null};
const start=()=>{if(rm.matches||timer)return;timer=setInterval(()=>{if(document.hidden||!vis||performance.now()-lastScroll<1500)return;const n=cur+1;ready(n).then(()=>{if(timer)show(n)})},6500)};
["pointerdown","wheel","touchstart","focusin"].forEach(ev=>sl.addEventListener(ev,stop,{passive:true}));
sl.addEventListener("mouseenter",stop);sl.addEventListener("mouseleave",start);
mark();start();
}
}
