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
const sheet=cover.querySelector(".ctext"),spacer=$("spacer");
let H=1,tick=false;
const measure=()=>{H=spacer.offsetHeight||innerHeight};
const frame=()=>{
  if(rm.matches){cover.style.transform=site.style.transform=sheet.style.opacity=site.style.opacity="";cover.style.visibility="";return}
  const s=Math.min(Math.max(scrollY,0),H),p=s/H;
  cover.style.transform=`translate3d(0,${(-p*cover.offsetHeight).toFixed(1)}px,0)`;
  sheet.style.opacity=String(1-p*.5);
  cover.style.visibility=p>=1?"hidden":"visible";
  site.style.transform=p>=1?"none":`translate3d(0,${(s-H).toFixed(1)}px,0) scale(${(.94+.06*p).toFixed(4)})`;
  site.style.opacity=p>=1?"":String(.35+.65*p);
};
addEventListener("scroll",()=>{if(!tick){tick=true;requestAnimationFrame(()=>{tick=false;frame()})}},{passive:true});
addEventListener("resize",()=>{measure();frame()});
if(rm.addEventListener)rm.addEventListener("change",()=>{measure();frame()});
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
 {t:"원룸 가구 배치 실수 5가지",c:"인테리어",d:"같은 방도 배치만 바꾸면 넓어집니다. 돈 안 드는 고치는 법까지.",m:7,h:"/posts/oneroom-layout-mistakes/"},
 {t:"6평 원룸 꾸미기, 예산별로 어디에 쓸까",c:"인테리어",d:"30만원 이하부터 100만원 이상까지 우선순위와 가격대.",m:8,h:"/posts/6pyeong-oneroom-budget/"},
 {t:"벽 모서리 곰팡이, 환기만 탓하면 안 되는 이유",c:"하자·관리",d:"결로는 습기가 아니라 차가운 벽 표면에서 시작됩니다.",m:6,h:"/journal/#featured"},
 {t:"전용 59㎡가 왜 25평일까: 전용·공급·계약면적",c:"집 구하기",d:"광고 평형과 실제 내 집 면적이 다른 이유.",m:5,h:"/calc/"},
 {t:"자취방 보러 갈 때 10분 안에 확인할 것",c:"집 구하기",d:"수압, 배수, 창 방향, 콘센트까지 현장 체크 순서.",m:7,h:"/checklist/"},
 {t:"도면 기호 읽는 법: 문, 창, 벽 두께",c:"도면 읽기",d:"분양 평면도에서 꼭 봐야 할 기호만 추렸습니다."},
 {t:"남향이 무조건 좋을까? 방향별 채광 차이",c:"집 구하기",d:"계절별 해 높이로 보는 남향·동향·서향."},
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
    cards.innerHTML=list.length?list.map(postCard).join(""):`<div class="empty">"${esc(q)}"에 맞는 글이 아직 없습니다. 다른 단어로 찾아보세요.</div>`};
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

if($("aiForm")){
/* AI 인테리어 플래너 */
const AIX={summary:"창이 한쪽 벽에만 있는 6평 원룸이라 큰 가구 위치가 방의 인상을 좌우합니다. 침대와 수납을 벽 쪽으로 모으면 가운데 바닥이 한 덩어리로 비어 훨씬 넓어 보입니다.",
 issues:["침대가 방 가운데 있어 동선이 끊기고 좁아 보임","책상이 창 바로 앞이라 겨울 외풍과 결로 지점에 노출","수납이 부족해 바닥에 물건이 쌓이기 쉬움"],
 palette:[{name:"웜 화이트",hex:"#F1ECE3",role:"벽·침구 · 60%"},{name:"오크 우드",hex:"#B98A5A",role:"가구·러그 · 30%"},{name:"세이지 그린",hex:"#7E9A82",role:"쿠션·화분 · 10%"}],
 layout:{room_w_m:3.6,room_d_m:5.4,window:"top",door:"bottom",items:[{name:"침대 (슈퍼싱글)",x:2.45,y:1.6,w:1.1,d:2.0},{name:"책상",x:0.05,y:1.4,w:0.6,d:1.2},{name:"러그",x:0.9,y:1.5,w:1.4,d:1.8},{name:"옷장",x:2.4,y:4.75,w:1.2,d:0.6},{name:"오픈 선반",x:0.05,y:3.0,w:0.4,d:1.0}]},
 steps:[{title:"침대를 오른쪽 벽으로 붙이기",detail:"가운데 바닥이 한 덩어리로 비어 방이 넓어 보이고 동선이 정리됩니다. 벽에서 5~10cm 띄우세요.",cost:"0원"},{title:"책상을 창 옆 왼쪽 벽으로",detail:"겨울 외풍과 창가 결로를 피하고, 낮에는 빛이 옆에서 들어와 화면 반사도 줄어듭니다.",cost:"0원"},{title:"침대 앞에 러그 깔기",detail:"러그 하나로 앉아서 쉬는 영역이 생겨 원룸이 방 두 개처럼 나뉘어 보입니다.",cost:"약 5~10만원"},{title:"천장등 대신 스탠드 두 개",detail:"전구색(3000K 전후) 스탠드를 대각선 양쪽에 두면 아늑하고 방 끝까지 깊어 보입니다.",cost:"약 4~8만원"},{title:"커튼을 높고 길게",detail:"압축봉으로 천장 가까이 달고 바닥까지 내리면 층고가 높아 보입니다. 못이 필요 없어요.",cost:"약 3~6만원"}],
 shopping:[{item:"러그 160×230cm, 아이보리·베이지",why:"생활 영역 구분, 바닥 소음 완화",price:"약 5~10만원"},{item:"스탠드 조명 2개 (전구색)",why:"간접조명으로 아늑한 분위기",price:"약 4~8만원"},{item:"압축봉 + 암막 커튼",why:"무타공 설치, 층고 높아 보이는 효과",price:"약 3~6만원"},{item:"원목 오픈 선반 (스탠드형)",why:"벽에 기대는 형태라 못 없이 수납 추가",price:"약 4~10만원"}],
 caution:"월세라면 벽에 못을 박지 않는 제품(압축봉, 스탠드형)을 고르고, 가구를 외벽에서 5~10cm 띄우면 곰팡이 예방에도 도움이 됩니다."};
const aiForm=document.getElementById("aiForm"),aiRes=document.getElementById("aiRes"),aiMsg=document.getElementById("aiMsg"),aiBusy=document.getElementById("aiBusy"),aiGo=document.getElementById("aiGo");
const nm=(v,lo,hi,df)=>{v=Number(v);return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):df};
const st=(v,n)=>typeof v==="string"?v.trim().slice(0,n||240):"";
const ar=(v,n)=>Array.isArray(v)?v.slice(0,n):[];
const sd=v=>["top","bottom","left","right"].includes(v)?v:"top";
const clean=d=>{
  d=d&&typeof d==="object"?d:{};const l=d.layout&&typeof d.layout==="object"?d.layout:{};
  const W=nm(l.room_w_m,1.5,12,3.6),D=nm(l.room_d_m,1.5,12,4.5);
  return{summary:st(d.summary,400),issues:ar(d.issues,4).map(x=>st(x)).filter(Boolean),
   palette:ar(d.palette,4).map(p=>({name:st(p&&p.name,30),hex:/^#[0-9a-f]{6}$/i.test(p&&p.hex)?p.hex:"#cccccc",role:st(p&&p.role,60)})),
   layout:{W,D,win:sd(l.window),door:sd(l.door),winA:Number.isFinite(l.win_a)&&Number.isFinite(l.win_b)&&l.win_a<l.win_b?cl(l.win_a,0,1):null,winB:Number.isFinite(l.win_a)&&Number.isFinite(l.win_b)&&l.win_a<l.win_b?cl(l.win_b,0,1):null,winLabel:st(l.win_label,12),doorAt:Number.isFinite(l.door_at)?Math.max(0,l.door_at):null,doorW:Number.isFinite(l.door_w)?cl(l.door_w,.5,2):null,doorOpen:l.door_open===true,doorLabel:st(l.door_label,12),fixtures:ar(l.fixtures,6).map(f=>({kind:f&&f.kind==="counter"?"counter":"tile",label:st(f&&f.label,8),x:nm(f&&f.x,0,W,0),y:nm(f&&f.y,0,D,0),w:nm(f&&f.w,.2,W,.5),d:nm(f&&f.d,.2,D,.5)})),items:ar(l.items,14).map(it=>{it=it||{};const w=nm(it.w,.2,W,1),dd=nm(it.d,.2,D,.6);return{name:st(it.name,24)||"가구",w,d:dd,x:nm(it.x,0,W-w,0),y:nm(it.y,0,D-dd,0)}})},
   steps:ar(d.steps,7).map(s=>({title:st(s&&s.title,60),detail:st(s&&s.detail,300),cost:st(s&&s.cost,30)})).filter(s=>s.title),
   shopping:ar(d.shopping,5).map(s=>({item:st(s&&s.item,60),why:st(s&&s.why,160),price:st(s&&s.price,30)})).filter(s=>s.item),
   caution:st(d.caution,300)};
};
const planSvg=L=>{
  const U=100,P=44,w=L.W*U,h=L.D*U,VW=w+P*2,VH=h+P*2+24,ink="#2B2622";
  const geo={top:[P,P,1,0,0,1,w],bottom:[P,P+h,1,0,0,-1,w],left:[P,P,0,1,1,0,h],right:[P+w,P,0,1,-1,0,h]};
  const pt=(s,a,k)=>{const g=geo[s];return[g[0]+g[2]*a+g[4]*k,g[1]+g[3]*a+g[5]*k]};
  const same=L.win===L.door,gw=geo[L.win],gd=geo[L.door];
  const w0=gw[6]*(L.winA!=null?L.winA:same?.45:.3),w1=gw[6]*(L.winB!=null?L.winB:same?.85:.7);
  const dw=L.doorW!=null?Math.min(L.doorW*U,gd[6]*.6):Math.min(90,gd[6]*.3),d0=L.doorAt!=null?Math.min(L.doorAt*U,gd[6]-dw):gd[6]*(same?.08:.12);
  const ln=(a,b,sw,c,dash)=>`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${c||ink}" stroke-width="${sw}"${dash?` stroke-dasharray="${dash}"`:""}/>`;
  const H=pt(L.door,d0,0),E=pt(L.door,d0+dw,0),Lf=pt(L.door,d0,dw),sweep=(gd[2]*gd[5]-gd[3]*gd[4])>0?1:0;
  const wl=pt(L.win,(w0+w1)/2,-22),dl=pt(L.door,d0+dw/2,-22);
  const fx=(L.fixtures||[]).map(f=>{const x=P+f.x*U,y=P+f.y*U,fw=f.w*U,fh=f.d*U;
    return f.kind==="counter"?`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${fw.toFixed(1)}" height="${fh.toFixed(1)}" fill="#DDD4C7" stroke="${ink}" stroke-width="2"/><rect x="${(x+fw*.6).toFixed(1)}" y="${(y+fh*.2).toFixed(1)}" width="${Math.min(50,fw*.3).toFixed(1)}" height="${(fh*.6).toFixed(1)}" rx="6" fill="#fff" stroke="${ink}" stroke-width="1.5"/><text x="${(x+fw*.3).toFixed(1)}" y="${(y+fh/2+6).toFixed(1)}" font-size="17" text-anchor="middle" fill="#5E4130">${esc(f.label)}</text>`
      :`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${fw.toFixed(1)}" height="${fh.toFixed(1)}" fill="#ECE8E2"/><text x="${(x+fw/2).toFixed(1)}" y="${(y+fh/2+6).toFixed(1)}" font-size="17" text-anchor="middle" fill="#6F6459">${esc(f.label)}</text>`}).join("");
  const items=L.items.map((it,i)=>[it,i]).sort((a,b)=>(/러그/.test(b[0].name)?1:0)-(/러그/.test(a[0].name)?1:0)).map(([it,i])=>{const x=P+it.x*U,y=P+it.y*U,iw=it.w*U,ih=it.d*U,f=Math.min(iw,ih)<44?16:24;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${iw.toFixed(1)}" height="${ih.toFixed(1)}" fill="#F1E6D6" stroke="${ink}" stroke-width="2"/><text x="${(/러그/.test(it.name)?x+iw-20:x+iw/2).toFixed(1)}" y="${(/러그/.test(it.name)?y+ih-14:y+ih/2+f*.35).toFixed(1)}" font-size="${f}" font-weight="700" text-anchor="middle" fill="${ink}">${String.fromCharCode(65+i)}</text>`}).join("");
  const doorSvg=L.doorOpen?`${ln(H,E,12,"#fff")}${ln(H,E,2,ink,"8 6")}`:`${ln(H,E,12,"#fff")}${ln(H,Lf,2.5)}<path d="M${E[0].toFixed(1)} ${E[1].toFixed(1)} A${dw.toFixed(1)} ${dw.toFixed(1)} 0 0 ${sweep} ${Lf[0].toFixed(1)} ${Lf[1].toFixed(1)}" fill="none" stroke="${ink}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  const vert=s=>s==="left"||s==="right";
  const lab=(p,t,s)=>vert(s)?`<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" font-size="20" text-anchor="middle" fill="${ink}" transform="rotate(-90 ${p[0].toFixed(1)} ${p[1].toFixed(1)})" dy="7">${esc(t)}</text>`:`<text x="${p[0].toFixed(1)}" y="${(p[1]+7).toFixed(1)}" font-size="20" text-anchor="middle" fill="${ink}">${esc(t)}</text>`;
  return `<svg viewBox="0 0 ${VW.toFixed(0)} ${VH.toFixed(0)}" role="img" aria-label="가구 배치 평면도"><g font-family="Pretendard Variable, Pretendard, sans-serif">
   ${fx}${items}<rect x="${P}" y="${P}" width="${w}" height="${h}" fill="none" stroke="${ink}" stroke-width="8"/>
   ${ln(pt(L.win,w0,0),pt(L.win,w1,0),12,"#fff")}${ln(pt(L.win,w0,-4),pt(L.win,w1,-4),2)}${ln(pt(L.win,w0,4),pt(L.win,w1,4),2)}
   ${doorSvg}${lab(wl,L.winLabel||"창",L.win)}${lab(dl,L.doorLabel||"문",L.door)}
   </g></svg>`;
};

const renderAI=(d,kind,meta)=>{
  const L=d.layout,bs=kind==="basic";
  aiRes.innerHTML=`<span class="tag${kind==="ex"?" ex":""}">${kind==="ex"?"예시 결과":bs?"기본 플랜":"AI 결과"} · ${esc(meta)}</span>
  <h3>${bs?"요약":"진단"}</h3><p style="margin-bottom:8px">${esc(d.summary)}</p>${d.issues.length?`${bs?'<p style="margin:0 0 6px;font-weight:500">이런 방에서 흔한 문제</p>':""}<ul>${d.issues.map(i=>`<li>${esc(i)}</li>`).join("")}</ul>`:""}
  ${d.palette.length?`<h3>색 조합</h3><div class="sw">${d.palette.map(p=>`<div><i style="background:${p.hex}"></i><p><b>${esc(p.name)}</b><br><small>${esc(p.role)} · ${p.hex.toUpperCase()}</small></p></div>`).join("")}</div>`:""}
  ${L.items.length?`<h3>가구 배치 <span style="font-weight:400;font-size:14px;color:var(--pale)">위에서 본 모습</span></h3><div class="lay">${planSvg(L)}<ul class="lg">${L.items.map((it,i)=>`<li><b>${String.fromCharCode(65+i)}</b><span>${esc(it.name)} <small>${fmt(it.w,1)}×${fmt(it.d,1)}m</small></span></li>`).join("")}<li><span style="color:var(--pale)">방 크기 약 ${fmt(L.W,1)} × ${fmt(L.D,1)}m</span></li>${L.fixtures&&L.fixtures.length?`<li><span style="color:var(--pale)">회색 칸은 ${L.fixtures.map(f=>esc(f.label)).join("·")} 같은 고정 공간이에요</span></li>`:""}</ul></div>`:""}
  ${d.steps.length?`<h3>바로 할 일</h3><ol class="st">${d.steps.map(s=>`<li><b>${esc(s.title)}</b><span class="c">${esc(s.cost)}</span><span class="dt">${esc(s.detail)}</span></li>`).join("")}</ol>`:""}
  ${d.shopping.length?`<h3>구매 목록</h3><table class="shop stack"><thead><tr><th>품목</th><th>이유</th><th>가격대</th></tr></thead><tbody>${d.shopping.map(s=>`<tr><td data-l="품목"><b>${esc(s.item)}</b></td><td data-l="이유">${esc(s.why)}</td><td data-l="가격대">${esc(s.price)}</td></tr>`).join("")}</tbody></table>`:""}
  ${d.caution?`<div class="note" style="margin-bottom:0">${esc(d.caution)}</div>`:""}
  <p class="small" style="margin:14px 0 0">${bs?"기본 플랜은 고른 조건으로 만든 일반적인 제안이에요. claude.ai에 로그인하면 사진까지 분석한 AI 맞춤 플랜을 받을 수 있어요. ":"AI 제안은 참고용이에요. "}가격은 대략적인 범위이고, 가구를 사기 전에 꼭 실측하세요.</p>`;
};
renderAI(clean(AIX),"ex","원룸 6평 · 북유럽 내추럴");

let photoBlob=null;
const shrink=f=>new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(f);img.onload=()=>{const k=Math.min(1,1280/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error("x")),"image/jpeg",.85)};img.onerror=()=>no(new Error("x"));img.src=u});
const takePhoto=async f=>{
  if(!f)return;if(!/^image\//.test(f.type)){aiMsg.textContent="이미지 파일만 올릴 수 있어요.";return}
  try{photoBlob=await shrink(f)}catch(e){photoBlob=f}
  const pv=document.getElementById("prev");pv.src=URL.createObjectURL(photoBlob);pv.style.display="block";document.getElementById("phIcon").style.display="none";
  document.getElementById("phTxt").textContent="사진이 올라갔어요. 바꾸려면 다시 누르세요.";aiMsg.textContent="";
};
const photo=document.getElementById("photo"),drop=document.getElementById("drop");
photo.addEventListener("change",()=>takePhoto(photo.files&&photo.files[0]));
drop.addEventListener("dragover",e=>{e.preventDefault();drop.classList.add("over")});
drop.addEventListener("dragleave",()=>drop.classList.remove("over"));
drop.addEventListener("drop",e=>{e.preventDefault();drop.classList.remove("over");takePhoto(e.dataTransfer&&e.dataTransfer.files[0])});

/* 기본 플랜 (AI 없이, 누구나) */
const DSC={"미니멀":{rug:"라이트 그레이 단색 러그",lamp:"화이트 무광 스탠드",cur:"화이트 린넨 커튼",shelf:"화이트 철제 선반",deco:"차콜 쿠션·액자 소품"},
 "북유럽 내추럴":{rug:"아이보리·베이지 러그",lamp:"원목 다리 스탠드",cur:"아이보리 린넨 커튼",shelf:"원목 오픈 선반",deco:"세이지 그린 쿠션·화분"},
 "모던 블랙&화이트":{rug:"차콜 단색 러그",lamp:"블랙 메탈 스탠드",cur:"화이트 암막 커튼",shelf:"블랙 철제 선반",deco:"골드 포인트 소품(액자·트레이)"},
 "빈티지":{rug:"패턴 있는 빈티지 러그",lamp:"황동 스탠드",cur:"베이지 코튼 커튼",shelf:"월넛 톤 원목 선반",deco:"버건디 쿠션·패브릭 포인트"},
 "호텔식":{rug:"토프 단색 숏파일 러그",lamp:"패브릭 갓 스탠드",cur:"그레이지 암막 커튼",shelf:"토프 톤 수납장",deco:"브론즈 톤 조명·소품"}};
const ISS={"원룸":["침대가 방 가운데 오면 동선이 끊기고 좁아 보여요","창 바로 앞 책상은 겨울 외풍과 결로에 노출돼요","수납이 부족하면 바닥에 물건이 쌓여요"],
 "침실":["침대 머리를 창 아래 두면 겨울에 외풍이 느껴져요","외벽에 붙은 옷장 뒤는 곰팡이가 생기기 쉬워요","천장등 하나뿐이면 잠들기 전 조명이 너무 밝아요"],
 "거실":["소파를 방 가운데 띄우면 통로가 좁아져요","TV를 창 맞은편에 두면 화면에 빛이 반사돼요","러그가 너무 작으면 가구가 떠 보여요"],
 "작업방":["모니터가 창을 등지면 화면 반사, 창을 마주하면 눈부심이 생겨요","책상 뒤 통로가 좁으면 의자를 빼기 어려워요","케이블이 바닥에 늘어지면 어수선해 보여요"]};
const ROOMSTEP={"원룸":["책상은 창 바로 앞을 피해서","창 옆 벽에 두면 겨울 외풍과 창가 결로를 피하고, 빛은 옆에서 들어와 눈이 편해요."],
 "침실":["침대 머리는 창 아래를 피해서","창 아래는 겨울에 찬 공기가 내려오는 자리예요. 머리 쪽을 안쪽 벽에 두면 잠자리가 따뜻해요."],
 "거실":["TV는 창과 직각 방향으로","창 맞은편이면 화면에 빛이 반사되고, 창을 등지면 눈이 부셔요. 창 옆 벽이 가장 편해요."],
 "작업방":["모니터는 창과 직각으로","창을 등지면 화면 반사, 창을 마주하면 눈부심이 생겨요. 창이 옆에 오게 책상을 놓으세요."]};
const DEFPY={"원룸":6,"침실":3.5,"거실":6,"작업방":3};
const PR={rug:["5~10만원","10~25만원","25~60만원"],lamp:["4~8만원","10~20만원","20~50만원"],cur:["3~6만원","6~15만원","15~40만원"],shelf:["4~10만원","10~25만원","25~60만원"],deco:["2~5만원","5~10만원","10~20만원"]};
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),r1=v=>Math.round(v*10)/10;
/* 방 종류별 가구 목록과 방 구조 */
const CAT={
 bed:{n:"침대",sz:[["싱글",1.0,2.0],["슈퍼싱글",1.1,2.0],["퀸",1.5,2.0],["킹",1.6,2.0]],tall:1,pl:"bed"},
 desk:{n:"책상",sz:[["100cm",1.0,.6],["120cm",1.2,.6],["140cm",1.4,.7],["160cm",1.6,.8]],pl:"desk"},
 ldesk:{n:"ㄱ자 책상",sz:[["140×140",1.4,1.4],["160×140",1.6,1.4]],pl:"corner"},
 ochair:{n:"사무용 의자",sz:[["60cm",.6,.6]],pl:"deskchair"},
 wardrobe:{n:"옷장",sz:[["80cm",.8,.6],["120cm",1.2,.6],["180cm",1.8,.6],["240cm",2.4,.6]],tall:1,pl:"wall",walls:["bottom","left","right","top"],ord:"end"},
 hanger:{n:"행거",sz:[["80cm",.8,.45],["120cm",1.2,.45]],tall:1,pl:"wall",walls:["left","right","bottom"],ord:"end"},
 drawer:{n:"서랍장",sz:[["80cm",.8,.45],["120cm",1.2,.45]],pl:"wall",walls:["right","left","bottom","top"],ord:"mid"},
 shelf:{n:"수납 선반",sz:[["60cm",.6,.35],["80cm",.8,.35]],tall:1,pl:"wall",walls:["left","right","bottom"],ord:"start"},
 bookcase:{n:"책장",sz:[["80cm",.8,.3],["120cm",1.2,.3]],tall:1,pl:"wall",walls:["right","left","bottom","top"],ord:"start"},
 cabinet:{n:"거실장",sz:[["120cm",1.2,.4],["160cm",1.6,.4]],pl:"wall",walls:["bottom","left","right"],ord:"mid"},
 sofa:{n:"소파",sz:[["2인",1.6,.85],["3인",2.1,.9],["4인",2.6,.95]],pl:"sofa"},
 sofabed:{n:"소파베드",sz:[["2인",1.8,.9]],pl:"sofa"},
 sofa1:{n:"1인 소파",sz:[["75cm",.75,.75]],pl:"corner"},
 armchair:{n:"암체어",sz:[["80cm",.8,.8]],pl:"corner"},
 tv:{n:"TV장",sz:[["100cm",1.0,.4],["120cm",1.2,.45],["160cm",1.6,.45],["180cm",1.8,.45]],tall:1,pl:"tv"},
 coffee:{n:"커피 테이블",sz:[["90cm",.9,.5],["120cm",1.2,.6]],pl:"front"},
 lowtable:{n:"좌식 테이블",sz:[["80cm",.8,.6]],pl:"front"},
 side:{n:"사이드 테이블",sz:[["45cm",.45,.45]],pl:"side"},
 dining:{n:"식탁",sz:[["2인",.8,.7],["4인",1.2,.8],["6인",1.6,.9]],pl:"dining"},
 mirror:{n:"전신 거울",sz:[["50cm",.5,.1]],tall:1,pl:"wall",walls:["left","right","bottom","top"],ord:"end"},
 vanity:{n:"화장대",sz:[["80cm",.8,.45],["100cm",1.0,.45]],pl:"wall",walls:["left","right","bottom","top"],ord:"start"},
 night:{n:"협탁",sz:[["1개",.45,.4],["2개",.45,.4]],pl:"night"},
 bench:{n:"침대 벤치",sz:[["100cm",1.0,.4]],pl:"bench"},
 plant:{n:"대형 화분",sz:[["50cm",.5,.5]],pl:"small"},
 lamp:{n:"스탠드 조명",sz:[["40cm",.4,.4]],pl:"small"},
 rug:{n:"러그",sz:[["자동",0,0]],pl:"rug"}};
const ROOMF={
 "원룸":{opts:["bed","desk","ochair","hanger","wardrobe","shelf","dining","lowtable","sofa1","tv","mirror","night","lamp","rug"],def:{bed:1,desk:1,ochair:0,hanger:1,shelf:1,rug:0}},
 "침실":{opts:["bed","night","wardrobe","drawer","vanity","mirror","bench","armchair","shelf","lamp","plant","rug"],def:{bed:2,night:1,wardrobe:2,drawer:0,lamp:0,rug:0}},
 "거실":{opts:["sofa","tv","coffee","side","armchair","cabinet","bookcase","dining","plant","lamp","rug"],def:{sofa:1,tv:2,coffee:0,side:0,plant:0,rug:0}},
 "작업방":{opts:["desk","ldesk","ochair","bookcase","drawer","sofabed","sofa1","shelf","lamp","plant","rug"],def:{desk:2,ochair:0,bookcase:1,drawer:0,sofa1:0,lamp:0,rug:0}}};
/* 방 구조: 비율(세로/가로), 창, 문, 고정 공간 */
const ROOMCFG={
 "원룸":{ratio:1.55,bed:"side",win:{side:"top",a:.25,b:.75,label:"창"},door:W=>({side:"bottom",at:.1,w:.85,label:"현관문"}),
   fix:(W,D)=>{const ew=Math.max(1.0,Math.min(1.3,W*.4)),ed=1.1,kx=ew+.05,kw=Math.min(2.0,W-kx-.05);return[{kind:"tile",label:"현관",x:0,y:D-ed,w:ew,d:ed}].concat(kw>=.6?[{kind:"counter",label:"주방",x:kx,y:D-.6,w:kw,d:.6},{kind:"zone",x:kx,y:D-1.4,w:kw,d:.8}]:[])}},
 "침실":{ratio:1.15,bed:"head",win:{side:"top",a:.3,b:.7,label:"창"},door:W=>({side:"bottom",at:Math.max(.1,W-1.0),w:.85,label:"문"}),fix:()=>[]},
 "거실":{ratio:1.25,bed:"side",win:{side:"top",a:.08,b:.92,label:"발코니 창"},door:W=>({side:"bottom",at:.25,w:Math.min(1.4,W*.4),open:true,label:"주방·현관 쪽"}),fix:()=>[]},
 "작업방":{ratio:1.1,bed:"side",win:{side:"left",a:.3,b:.7,label:"창"},door:W=>({side:"bottom",at:Math.max(.1,W-1.0),w:.85,label:"문"}),fix:()=>[]}};
const fOpts=document.getElementById("furnOpts"),fSz=document.getElementById("furnSizes");
const renderFurn=room=>{const R=ROOMF[room]||ROOMF["원룸"];
  fOpts.innerHTML=R.opts.map(k=>`<label class="opt"><input type="checkbox" name="furn" value="${k}"${k in R.def?" checked":""}><span>${CAT[k].n}</span></label>`).join("");
  fSz.innerHTML=R.opts.filter(k=>CAT[k].sz.length>1).map(k=>`<label class="fsel" data-k="${k}">${CAT[k].n}<select id="fs_${k}">${CAT[k].sz.map((s,i)=>`<option value="${i}"${R.def[k]===i?" selected":""}>${s[0]}${k==="night"?"":` (${Math.round(s[1]*100)}×${Math.round(s[2]*100)}cm)`}</option>`).join("")}</select></label>`).join("");
  syncSizes()};
const syncSizes=()=>{fSz.querySelectorAll(".fsel").forEach(l=>{const c=fOpts.querySelector(`input[value="${l.dataset.k}"]`);l.hidden=!(c&&c.checked)});
  document.getElementById("furnCount").textContent=`${fOpts.querySelectorAll("input:checked").length}개 선택`};
const applyFurnDefaults=room=>renderFurn(room);
fOpts.addEventListener("change",syncSizes);
aiForm.querySelectorAll('input[name="room"]').forEach(r=>r.addEventListener("change",()=>renderFurn(r.value)));
document.getElementById("furnReset").addEventListener("click",()=>renderFurn(aiForm.elements.namedItem("room").value));
renderFurn("원룸");
const pickedFurn=()=>[...fOpts.querySelectorAll("input:checked")].map(c=>{const k=c.value,f=CAT[k],s=document.getElementById("fs_"+k),z=f.sz[s?+s.value:0];return{k,n:f.n,label:z[0],w:z[1],d:z[2]}});
const josa=w=>{const c=String(w).replace(/[^가-힣]/g,"").slice(-1);return c&&(c.charCodeAt(0)-0xAC00)%28?"은":"는"};

/* 고른 가구로 자동 배치 */
const autoLayout=(W,D,list,cfg)=>{
  const g=.05,placed=[],missing=[],where={},door=cfg.door,win=cfg.win;
  const ov=(a,b)=>a.x<b.x+b.w-1e-6&&b.x<a.x+a.w-1e-6&&a.y<b.y+b.d-1e-6&&b.y<a.y+a.d-1e-6;
  const inside=r=>r.x>=-1e-6&&r.y>=-1e-6&&r.x+r.w<=W+1e-6&&r.y+r.d<=D+1e-6;
  const Ls=s=>s==="left"||s==="right"?D:W;
  const band=(side,a,len,dep)=>side==="left"?{x:0,y:a,w:dep,d:len}:side==="right"?{x:W-dep,y:a,w:dep,d:len}:side==="top"?{x:a,y:0,w:len,d:dep}:{x:a,y:D-dep,w:len,d:dep};
  const dz=band(door.side,door.at,door.w,door.open?1.0:door.w);
  const wz=band(win.side,Ls(win.side)*win.a,Ls(win.side)*(win.b-win.a),.7);
  const blocks=cfg.fixtures.map(f=>({x:f.x,y:f.y,w:f.w,d:f.d}));
  const okR=(r,it)=>inside(r)&&!ov(r,dz)&&!blocks.some(b=>ov(r,b))&&!(it.tall&&ov(r,wz))&&!placed.some(p=>ov(r,p)&&!(it.onRug&&p.rug)&&!(p.onRug&&it.rug)&&!(it.rug&&p.k==="bed"&&cfg.bed==="head"));
  const on=(wall,pos,len,dep)=>wall==="left"?{x:g,y:pos,w:dep,d:len}:wall==="right"?{x:W-dep-g,y:pos,w:dep,d:len}:wall==="top"?{x:pos,y:g,w:len,d:dep}:{x:pos,y:D-dep-g,w:len,d:dep};
  const put=(it,r,wall,pos)=>{placed.push(Object.assign(r,{k:it.k,name:it.name,rug:it.rug,onRug:it.onRug}));where[it.k]={wall,r,pos};return true};
  const along=(it,walls,len,dep,ord)=>{for(const wall of walls){const max=Ls(wall)-len-g;if(max<g-1e-6)continue;let ps=[];for(let p=g;p<=max+1e-6;p+=.05)ps.push(+p.toFixed(2));
      if(ord==="end")ps.reverse();else if(ord==="mid"){const c=(g+max)/2;ps.sort((a,b)=>Math.abs(a-c)-Math.abs(b-c))}else if(typeof ord==="number")ps.sort((a,b)=>Math.abs(a-ord)-Math.abs(b-ord));
      for(const p of ps){const r=on(wall,p,len,dep);if(okR(r,it))return put(it,r,wall,p)}}return false};
  const opp={left:"right",right:"left",bottom:"top",top:"bottom"};
  const adj=win.side==="top"||win.side==="bottom"?["left","right"]:["top","bottom"];
  const nearWin=win.side==="top"||win.side==="left"?"start":"end";
  const nonWin=["left","right","top","bottom"].filter(s=>s!==win.side);
  const corners=(fw,fd)=>[{x:g,y:g},{x:W-fw-g,y:g},{x:g,y:D-fd-g},{x:W-fw-g,y:D-fd-g}].map(p=>({x:p.x,y:p.y,w:fw,d:fd}))
    .sort((a,b)=>{const d=r=>{const c=wz;return Math.hypot(r.x+r.w/2-(c.x+c.w/2),r.y+r.d/2-(c.y+c.d/2))};return d(a)-d(b)});
  const nm=f=>CAT[f.k].sz.length>1&&f.k!=="night"?`${f.n} (${f.label})`:f.n;
  const order=["bed","night","bench","wardrobe","sofa","sofabed","tv","desk","ldesk","dining","cabinet","bookcase","drawer","hanger","vanity","shelf","mirror","ochair","side","armchair","sofa1","plant","lamp","rug","coffee","lowtable"];
  const sorted=list.slice().sort((a,b)=>order.indexOf(a.k)-order.indexOf(b.k));
  for(const f of sorted){const c=CAT[f.k],it={k:f.k,name:nm(f),tall:!!c.tall};let ok=false;
    if(c.pl==="bed"){if(cfg.bed==="head")ok=along(it,nonWin.filter(s=>s!==door.side).concat([door.side]),f.w,f.d,"mid");
      else ok=along(it,["right","left"].filter(s=>s!==win.side),f.d,f.w,.55)||along(it,nonWin,f.d,f.w,"mid")}
    else if(c.pl==="desk")ok=along(it,adj,f.w,f.d,nearWin)||along(it,nonWin,f.w,f.d,"mid");
    else if(c.pl==="sofa")ok=along(it,["left","right","bottom","top"].filter(s=>s!==win.side&&s!==door.side).concat([door.side]),f.w,f.d,"mid");
    else if(c.pl==="tv"){const s=where.sofa||where.sofabed;if(s){const sr=s.r,ctr=s.wall==="left"||s.wall==="right"?sr.y+sr.d/2-f.w/2:sr.x+sr.w/2-f.w/2;ok=along(it,[opp[s.wall]],f.w,f.d,ctr)}if(!ok)ok=along(it,nonWin,f.w,f.d,"mid")}
    else if(c.pl==="dining")ok=along(it,[win.side].concat(adj),f.w,f.d,"mid")||along(it,nonWin,f.w,f.d,"mid");
    else if(c.pl==="wall")ok=along(it,c.walls,f.w,f.d,c.ord);
    else if(c.pl==="corner"){for(const r of corners(f.w,f.d))if(okR(r,it)){ok=put(it,r,"corner");break}if(!ok)ok=along(it,nonWin,f.w,f.d,"mid")}
    else if(c.pl==="small"){for(const r of corners(f.w,f.d).reverse())if(okR(r,it)){ok=put(it,r,"corner");break}if(!ok)ok=along(it,nonWin,f.w,f.d,"end")}
    else if(c.pl==="night"){const b=where.bed,cnt=f.label==="2개"?2:1;let got=0;
      if(b&&b.wall!=="corner"){const sideOf=[b.pos-f.w-.02,b.pos+(b.wall==="left"||b.wall==="right"?b.r.d:b.r.w)+.02];
        for(const p of (cfg.bed==="head"?sideOf:sideOf.slice(0,1).concat(sideOf.slice(1)))){if(got>=cnt)break;const r=on(b.wall,p,f.w,f.d);if(okR(r,it)){put(Object.assign({},it,{k:"night"+got}),r,b.wall,p);got++}}}
      while(got<cnt&&along(Object.assign({},it,{k:"night"+got}),nonWin,f.w,f.d,"start"))got++;ok=got>0;if(got<cnt&&got>0)missing.push("협탁 1개")}
    else if(c.pl==="bench"){const b=where.bed;if(b&&cfg.bed==="head"){const r=b.r,v=b.wall==="left"||b.wall==="right";
        const rr=b.wall==="left"?{x:r.x+r.w+.05,y:r.y+r.d/2-f.w/2,w:f.d,d:f.w}:b.wall==="right"?{x:r.x-.05-f.d,y:r.y+r.d/2-f.w/2,w:f.d,d:f.w}:b.wall==="top"?{x:r.x+r.w/2-f.w/2,y:r.y+r.d+.05,w:f.w,d:f.d}:{x:r.x+r.w/2-f.w/2,y:r.y-.05-f.d,w:f.w,d:f.d};
        if(okR(rr,it))ok=put(it,rr,"center")}if(!ok)ok=along(it,nonWin,f.w,f.d,"mid")}
    else if(c.pl==="deskchair"){const d=where.desk||where.ldesk;if(d){const r=d.r,cands=d.wall==="left"?[{x:r.x+r.w+.05,y:r.y+r.d/2-.3}]:d.wall==="right"?[{x:r.x-.65,y:r.y+r.d/2-.3}]:d.wall==="top"?[{x:r.x+r.w/2-.3,y:r.y+r.d+.05}]:d.wall==="bottom"?[{x:r.x+r.w/2-.3,y:r.y-.65}]:[{x:r.x+r.w/2-.3,y:r.y+r.d/2-.3}];
        for(const p of cands){const rr={x:p.x,y:p.y,w:.6,d:.6};if(okR(rr,it)){ok=put(it,rr,"center");break}}}}
    else if(c.pl==="side"){const s=where.sofa||where.sofabed;if(s&&s.wall!=="corner"){const len=s.wall==="left"||s.wall==="right"?s.r.d:s.r.w;for(const p of [s.pos-f.w-.03,s.pos+len+.03]){const r=on(s.wall,p,f.w,f.d);if(okR(r,it)){ok=put(it,r,s.wall,p);break}}}if(!ok)ok=along(it,nonWin,f.w,f.d,"mid")}
    else if(c.pl==="rug"){const rit=Object.assign(it,{rug:true});let best=null;const s=where.sofa||where.sofabed||where.bed||where.desk;let cx=s?s.r.x+s.r.w/2:W/2,cy=s?s.r.y+s.r.d/2:D/2;
      if(cfg.bed==="head"&&where.bed&&!where.sofa){const b=where.bed,r=b.r;cx=b.wall==="left"?r.x+r.w:b.wall==="right"?r.x:r.x+r.w/2;cy=b.wall==="top"?r.y+r.d:b.wall==="bottom"?r.y:r.y+r.d/2}
      for(const [rw,rd] of [[1.6,2.0],[2.0,1.6],[1.4,1.8],[1.8,1.4],[1.2,1.6],[1.6,1.2],[1.0,1.4],[1.4,1.0],[0.9,1.2],[1.2,0.9],[0.8,1.0],[1.0,0.8]]){
        for(let x=.15;x+rw<=W-.15+1e-6;x+=.1)for(let y=.15;y+rd<=D-.15+1e-6;y+=.1){const r={x:+x.toFixed(2),y:+y.toFixed(2),w:rw,d:rd};if(!okR(r,rit))continue;const dd=Math.hypot(r.x+rw/2-cx,r.y+rd/2-cy);if(!best||dd<best.dd)best={r,dd}}
        if(best)break}
      if(best)ok=put(rit,best.r,"center")}
    else if(c.pl==="front"){const fit=Object.assign(it,{onRug:true});const s=where.sofa||where.sofabed||where.bed;
      if(s&&s.wall!=="corner"){const r=s.r,v=s.wall==="left"||s.wall==="right",gap=.4;
        const rr=s.wall==="left"?{x:r.x+r.w+gap,y:r.y+r.d/2-f.w/2,w:f.d,d:f.w}:s.wall==="right"?{x:r.x-gap-f.d,y:r.y+r.d/2-f.w/2,w:f.d,d:f.w}:s.wall==="top"?{x:r.x+r.w/2-f.w/2,y:r.y+r.d+gap,w:f.w,d:f.d}:{x:r.x+r.w/2-f.w/2,y:r.y-gap-f.d,w:f.w,d:f.d};
        if(okR(rr,fit))ok=put(fit,rr,"center")}
      if(!ok){const rr={x:W/2-f.w/2,y:D/2-f.d/2,w:f.w,d:f.d};if(okR(rr,fit))ok=put(fit,rr,"center")}}
    if(!ok)missing.push(nm(f))}
  const WN=s=>s===win.side?"창 쪽 벽":s===door.side?(door.open?"트인 쪽 벽":"문 쪽 벽"):s==="left"?"왼쪽 벽":s==="right"?"오른쪽 벽":s==="top"?"안쪽 벽":"아래쪽 벽";
  const desc=["bed","sofa","sofabed","desk","wardrobe","tv","dining","bookcase"].filter(k=>where[k]&&["left","right","top","bottom"].includes(where[k].wall)).slice(0,5).map(k=>`${CAT[k].n}${josa(CAT[k].n)} ${WN(where[k].wall)}`);
  return{items:placed.map(p=>({name:p.name,x:Math.round(p.x*100)/100,y:Math.round(p.y*100)/100,w:p.w,d:p.d})),missing,desc};
};

const basicPlan=inp=>{
  const sk=inp.style.replace(/\(.*\)/,"").trim(),pal=PAL[sk]||PAL["미니멀"],ds=DSC[sk]||DSC["미니멀"];
  const P=inp.budget.startsWith("30만원 이하")?0:inp.budget.startsWith("30~")?1:2;
  const cfg=ROOMCFG[inp.room]||ROOMCFG["원룸"];
  const py=inp.size>0?inp.size:DEFPY[inp.room]||5,A=py*3.3058,W=r1(cl(Math.sqrt(A/cfg.ratio),2.2,9)),D=r1(cl(A/W,2.2,10));
  const door=cfg.door(W),fixtures=cfg.fix(W,D);
  const list=inp.furn&&inp.furn.length?inp.furn:Object.entries((ROOMF[inp.room]||ROOMF["원룸"]).def).map(([k,i])=>{const z=CAT[k].sz[i];return{k,n:CAT[k].n,label:z[0],w:z[1],d:z[2]}});
  const fl=autoLayout(W,D,list,{bed:cfg.bed,win:cfg.win,door,fixtures});
  const items=fl.items,rug=items.find(i=>i.name==="러그"),rs=rug?`${fmt(rug.w,1)}×${fmt(rug.d,1)}m 내외`:"방 크기에 맞게";
  const rs2=ROOMSTEP[inp.room]||ROOMSTEP["원룸"];
  const steps=[];
  if(fl.desc.length||fl.missing.length)steps.push({title:"고른 가구 배치",detail:(fl.desc.length?fl.desc.join(", ")+"에 두고 가운데 바닥을 비웠어요.":"")+(fl.missing.length?` 공간이 부족해 ${fl.missing.join(", ")}${josa(fl.missing[fl.missing.length-1].replace(/\s*\(.*\)$/,""))} 넣지 못했어요. 크기를 줄이거나 하나를 빼보세요.`:""),cost:"0원"});
  steps.push({title:"큰 가구는 벽 쪽으로 모으기",detail:"가운데 바닥을 한 덩어리로 비우면 같은 평수도 훨씬 넓어 보여요. 외벽에서는 5~10cm 띄워 곰팡이를 막으세요.",cost:"0원"},
   {title:rs2[0],detail:rs2[1],cost:"0원"},
   {title:"러그로 영역 나누기",detail:`${ds.rug} 하나면 쉬는 자리가 생겨 공간이 정돈돼 보여요.`,cost:"약 "+PR.rug[P]},
   {title:"천장등 대신 스탠드 조명",detail:`${ds.lamp}를 대각선 양쪽에 두고 전구색(3000K 전후)으로 맞추면 아늑하고 깊어 보여요.`,cost:"약 "+PR.lamp[P]},
   {title:"커튼은 높고 길게",detail:inp.noDrill?"압축봉을 천장 가까이 달고 커튼을 바닥까지 내리면 층고가 높아 보여요. 못이 필요 없어요.":"커튼레일을 천장 가까이 달고 바닥까지 내리면 층고가 높아 보여요.",cost:"약 "+PR.cur[P]});
  if(P>=1)steps.push({title:"수납은 위로 쌓기",detail:inp.noDrill?"벽에 기대는 스탠드형 선반으로 바닥 짐을 위로 올리세요.":"벽 선반이나 높은 수납장으로 바닥 짐을 위로 올리세요.",cost:"약 "+PR.shelf[P]});
  const shop=[{item:`${ds.rug} (${rs})`,why:"영역 구분, 바닥 소음 완화",price:"약 "+PR.rug[P]},{item:`${ds.lamp} 2개 (전구색)`,why:"간접조명으로 아늑하게",price:"약 "+PR.lamp[P]},
   {item:(inp.noDrill?"압축봉 + ":"커튼레일 + ")+ds.cur,why:"층고가 높아 보이는 효과",price:"약 "+PR.cur[P]}];
  if(P>=1)shop.push({item:(inp.noDrill?"스탠드형 ":"")+ds.shelf,why:"바닥 짐을 위로 올려 넓게",price:"약 "+PR.shelf[P]});
  if(P===2)shop.push({item:`큰 패브릭 교체 (침구·소파 커버 등, ${pal[0][0]} 계열)`,why:"60% 바탕색을 가장 넓게 채우는 면",price:"약 25~50만원"});
  else shop.push({item:ds.deco,why:"10% 포인트 색",price:"약 "+PR.deco[P]});
  return{summary:`${inp.size>0?inp.room+" 약 "+fmt(py,1)+"평":inp.room+" 일반 크기(약 "+fmt(py,1)+"평)"}을 ${fmt(W,1)}×${fmt(D,1)}m로 가정한 기본 플랜이에요. 바탕색 ${pal[0][0]}, 메인색 ${pal[1][0]}, 포인트색 ${pal[2][0]} 조합으로 ${sk} 분위기를 만들어요.`,
   issues:(fl.missing.length?[`고른 가구에 비해 방이 좁아요: ${fl.missing.join(", ")}${josa(fl.missing[fl.missing.length-1].replace(/\s*\(.*\)$/,""))} 배치하지 못했어요`]:[]).concat(ISS[inp.room]||[]).slice(0,4),palette:pal.map(p=>({name:p[0],hex:p[1],role:p[2]})),
   layout:{room_w_m:W,room_d_m:D,window:cfg.win.side,door:door.side,win_a:cfg.win.a,win_b:cfg.win.b,win_label:cfg.win.label,door_at:door.at,door_w:door.w,door_open:!!door.open,door_label:door.label,fixtures:fixtures.filter(f=>f.kind!=="zone"),items},steps,shopping:shop,
   caution:inp.noDrill?"월세라면 못을 박지 않는 제품(압축봉, 스탠드형)을 고르세요. 가구를 외벽에서 5~10cm 띄우면 곰팡이 예방에도 좋아요.":"벽에 선반을 달 때는 벽 종류(콘크리트·석고보드)를 먼저 확인하고 맞는 앵커를 쓰세요. 가구는 외벽에서 5~10cm 띄우세요."};
};

const sP0=(window.claude&&typeof window.claude.use==="function")?Promise.resolve(window.claude.use("sample")).catch(()=>null):Promise.resolve(null);
const sP=Promise.race([sP0,new Promise(r=>setTimeout(()=>r(null),5000))]);
sP.then(s=>{if(!s){aiGo.textContent="기본 인테리어 플랜 받기";aiMsg.textContent="로그인 없이도 기본 플랜을 바로 받을 수 있어요. claude.ai에 로그인하면 사진까지 분석하는 AI 맞춤 플랜이 열려요.";document.getElementById("phTxt").textContent="사진 분석은 claude.ai에 로그인했을 때만 돼요. 사진 없이도 기본 플랜은 받을 수 있어요."}});
const parseJ=t=>{const m=String(t||"").match(/\{[\s\S]*\}/);return m?JSON.parse(m[0]):null};
aiForm.addEventListener("submit",async e=>{
  e.preventDefault();if(aiGo.disabled)return;
  const el=aiForm.elements,size=parseFloat(document.getElementById("aiSize").value);
  const inp={room:el.namedItem("room").value,style:el.namedItem("style").value,budget:el.namedItem("budget").value,size:Number.isFinite(size)&&size>0&&size<=60?size:0,noDrill:document.getElementById("aiNoDrill").checked,req:document.getElementById("aiReq").value.trim().slice(0,300),furn:pickedFurn()};
  const {room,style,budget,noDrill,req}=inp,meta=`${room}${inp.size?" "+inp.size+"평":""} · ${style.replace(/\(.*\)/,"").trim()}`;
  const showBasic=lead=>{renderAI(clean(basicPlan(inp)),"basic",meta);aiMsg.textContent=lead+(photoBlob?" 사진 분석은 로그인한 AI 플랜에서만 돼요.":"")+(req?" 요청사항은 AI 플랜에서만 반영돼요.":"");if(!wide.matches)goTo("aiRes")};
  aiGo.disabled=true;aiBusy.classList.add("on");aiMsg.textContent="플랜을 준비하고 있어요…";
  try{
    const s=await sP;
    if(!s){showBasic("기본 플랜을 만들었어요. claude.ai에 로그인하면 AI 맞춤 플랜을 받을 수 있어요.");return}
    let imgs=null;
    if(photoBlob){try{const lim=typeof s.limits==="function"?await s.limits():null;if(lim&&lim.images)imgs=[photoBlob]}catch(x){}}
    const prompt=`너는 한국의 건축·인테리어 실무자야. 사용자의 방을 꾸미는 실행 계획을 JSON 하나로만 답해. 설명 문장이나 코드블록 없이 JSON만 출력해.
[사용자 정보]
- 방 종류: ${room}
- 크기: ${inp.size?inp.size+"평 (1평은 약 3.3㎡)":"모름 (사진이나 일반적인 한국 "+room+" 크기로 추정)"}
- 원하는 분위기: ${style}
- 예산: ${budget}
- 월세라 벽에 못을 박을 수 없음: ${noDrill?"예":"아니오"}
- 꼭 넣을 가구(가로×세로, cm): ${inp.furn.length?inp.furn.filter(f=>f.k!=="rug").map(f=>f.n+(f.label&&f.label!=="자동"?" "+f.label:"")+" "+Math.round(f.w*100)+"×"+Math.round(f.d*100)).join(", ")+(inp.furn.some(f=>f.k==="rug")?", 러그(크기는 알맞게)":""):"정하지 않음 (방에 맞게 제안)"}
- 요청사항: ${req||"없음"}
- 사진: ${imgs?"첨부함. 사진에 보이는 창, 문, 가구, 바닥·벽 색, 문제점을 근거로 판단해":"없음. 일반적인 한국 "+room+" 구조를 가정해"}
[규칙]
- 모든 글은 한국어로, 짧고 구체적으로. 브랜드나 상품명 없이 일반 품목명만.
- 가격은 원화 범위("약 3~5만원")로 쓰고, 합계가 예산 안에 들게.
- 못을 못 박으면 무타공, 압축봉, 스탠드형 제품만 제안.
- 가구는 외벽에서 5~10cm 띄우고, 주요 동선은 60cm 이상 비워.
- layout은 위에서 본 배치. 단위는 m, 원점은 방 왼쪽 위 모서리, x는 오른쪽, y는 아래쪽. 가구끼리 겹치지 않고 방 안에만 있게. 러그도 가구로 쳐도 되지만 다른 가구와 겹치지 않게.
- window와 door는 "top","bottom","left","right" 중 하나.
[JSON 형식]
{"summary":"현재 방 진단 1~2문장","issues":["문제점, 최대 4개"],"palette":[{"name":"색 이름","hex":"#RRGGBB","role":"쓰는 곳 · 비율"}],"layout":{"room_w_m":3.5,"room_d_m":4.5,"window":"top","door":"bottom","items":[{"name":"가구 이름","x":0.1,"y":0.1,"w":1.1,"d":2.0}]},"steps":[{"title":"할 일","detail":"이유와 방법 1~2문장","cost":"약 0원"}],"shopping":[{"item":"품목과 크기","why":"이유","price":"약 3~5만원"}],"caution":"주의할 점 1문장"}
palette는 60·30·10 원칙으로 3~4개, items에는 사용자가 고른 가구를 모두 그 크기 그대로 넣고(고른 게 없으면 3~7개 제안), 공간이 모자라 못 넣는 가구가 있으면 issues에 적어, steps는 효과 큰 순서로 3~6개, shopping은 최대 5개.`;
    aiMsg.textContent=imgs?"AI가 사진을 살펴보고 있어요. 보통 20~40초 걸려요.":"AI가 계획을 세우고 있어요. 보통 20~40초 걸려요.";
    const opts={modelTier:"default"};if(imgs)opts.images=imgs;
    const v=typeof s.json==="function"?await s.json(prompt,opts):parseJ((await s(prompt,opts)).text);
    const d=clean(v);if(!d.summary&&!d.steps.length)throw{code:"empty"};
    renderAI(d,"ai",meta);
    aiMsg.textContent=photoBlob&&!imgs?"이 환경에서는 사진 분석이 안 돼서 입력한 정보로만 제안했어요.":"완성! 오른쪽에서 결과를 확인하세요.";
    if(!wide.matches)goTo("aiRes");
  }catch(err){
    const c=err&&err.code;
    showBasic(c==="not_granted"?"AI 사용이 허용되지 않아 기본 플랜을 보여드려요.":c==="rate_limited"?"AI 요청이 몰려 기본 플랜을 먼저 보여드려요. 잠시 뒤 다시 누르면 AI 플랜을 받을 수 있어요.":"AI 결과를 만들지 못해 기본 플랜을 보여드려요. 다시 누르면 AI로 재시도해요.");
  }finally{aiGo.disabled=false;aiBusy.classList.remove("on")}
});
/* 다른 페이지에서 넘어온 조건으로 미리 채우기 (?room=원룸&size=6&style=북유럽) */
try{const qp=new URLSearchParams(location.search);
  [["room","room"],["style","style"],["budget","budget"]].forEach(([k,n])=>{const v=qp.get(k);if(!v)return;const r=[...aiForm.querySelectorAll(`input[name="${n}"]`)].find(x=>x.value===v||x.value.startsWith(v));if(r)r.checked=true});
  const sz=parseFloat(qp.get("size"));if(sz>0&&sz<=60)document.getElementById("aiSize").value=String(sz);
  if(qp.get("room"))applyFurnDefaults(aiForm.elements.namedItem("room").value);
}catch(e){}
}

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
const pkDraw=()=>{const list=pkSel==="전체"?PK:PK.filter(p=>p.s===pkSel);
  pkRow.innerHTML=list.map(p=>`<a class="pk" href="${esc(p.link)}" target="_blank" rel="sponsored nofollow noopener">${p.img?`<span class="pkimg"><img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></span>`:""}<span class="pkst">${esc(p.s)}</span><b>${esc(p.item)}</b>${p.name?`<span class="pkn">${esc(p.name)}</span>`:""}<span class="pkp">${esc(p.price||"")}</span></a>`).join("");
  pkRow.scrollLeft=0;pkUpd()};
pkInit=j=>{const st=j&&j.styles||{};
  const groups=Object.entries(st).map(([s,a])=>(Array.isArray(a)?a:[]).filter(p=>p&&/^https:\/\/link\.coupang\.com\//.test(p.link||"")).map(p=>({s,item:p.item,name:p.name,price:p.price,link:p.link,img:/^https:\/\/[a-z0-9.-]+\.coupangcdn\.com\//.test(p.img||"")?p.img:""})));
  PK=[];const n=Math.max(0,...groups.map(g=>g.length));for(let i=0;i<n;i++)groups.forEach(g=>{if(g[i])PK.push(g[i])});
  if(!PK.length){pkSec.hidden=true;return}
  const sts=groups.filter(g=>g.length).map(g=>g[0].s);
  pkChips.innerHTML=["전체",...sts].map(c=>`<button type="button" class="chip" aria-pressed="${c===pkSel}" data-s="${esc(c)}">${esc(c)}</button>`).join("");
  const d=String(j["_가격기준"]||"").match(/^(\d{4})-(\d\d)-(\d\d)$/);if(d)document.getElementById("pkDate").textContent=`가격은 ${d[1]}년 ${+d[2]}월 ${+d[3]}일 쿠팡 판매가 기준이며 바뀔 수 있어요.`;
  pkDraw()};
pkChips.addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(!b)return;pkSel=b.dataset.s;pkChips.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",String(c===b)));pkDraw()});
const pkGo=d=>pkRow.scrollBy({left:d*Math.max(160,pkRow.clientWidth*.8),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
pkPrev.addEventListener("click",()=>pkGo(-1));pkNext.addEventListener("click",()=>pkGo(1));
pkRow.addEventListener("scroll",pkUpd,{passive:true});addEventListener("resize",pkUpd);
}
/* 사진 속 가구 태그: 점을 누르면 사진 바로 아래 줄에 비슷한 쿠팡 파트너스 가구 */
const lookImgs=[...document.querySelectorAll("img[data-look]")];
const lkInit=j=>{const LK=j&&j.looks||{},ST=j&&j.styles||{},pd=String(j&&j["_가격기준"]||"").match(/^\d{4}-(\d\d)-(\d\d)$/),PD=pd?` · ${+pd[1]}/${+pd[2]} 기준`:"";
  const find=(s,i)=>(ST[s]||[]).find(p=>p&&p.item===i&&/^https:\/\/link\.coupang\.com\//.test(p.link||""));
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
const show=(i,user)=>{cur=(i+items.length)%items.length;sl.scrollTo({left:items[cur].offsetLeft-sl.offsetLeft,behavior:rm.matches?"instant":"smooth"});if(user)stop()};
const mark=()=>{const i=Math.round(sl.scrollLeft/Math.max(1,sl.clientWidth));cur=Math.min(items.length-1,Math.max(0,i));db.forEach((b,k)=>b.setAttribute("aria-current",k===cur?"true":"false"))};
let st=null;sl.addEventListener("scroll",()=>{clearTimeout(st);st=setTimeout(mark,60)},{passive:true});
db.forEach((b,k)=>b.addEventListener("click",()=>show(k,true)));
document.getElementById("sPrev").addEventListener("click",()=>show(cur-1,true));
document.getElementById("sNext").addEventListener("click",()=>show(cur+1,true));
sl.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();show(cur+1,true)}if(e.key==="ArrowLeft"){e.preventDefault();show(cur-1,true)}});
const stop=()=>{clearInterval(timer);timer=null};
const start=()=>{if(rm.matches||timer)return;timer=setInterval(()=>{if(document.hidden)return;show(cur+1)},6500)};
["pointerdown","wheel","touchstart","focusin"].forEach(ev=>sl.addEventListener(ev,stop,{passive:true}));
sl.addEventListener("mouseenter",stop);sl.addEventListener("mouseleave",start);
mark();start();
}
}
