/* planner.js — 인테리어 플래너 화면. 계산은 plan-core.js(JGPlan)가 하고, 여기서는 입력·결과·편집·공유만 다룬다.
   AI 사진 분석은 서버·로그인·결제가 준비될 때까지 꺼 둔다(ai.html의 '준비 중' 칸). */
(()=>{
const J=window.JGPlan,form=document.getElementById("aiForm");if(!J||!form)return;
const $=id=>document.getElementById(id),esc=J.esc,fmt=J.fmt,won=J.won;
const res=$("aiRes"),msg=$("aiMsg"),busy=$("aiBusy"),go=$("aiGo");
const wide=matchMedia("(min-width: 761px)"),rm=matchMedia("(prefers-reduced-motion: reduce)");
const SIDE_KO={top:"위쪽 벽",right:"오른쪽 벽",bottom:"아래쪽 벽",left:"왼쪽 벽"};
const SAMPLE_ANS={floor:1,clothes:2,squeeze:0,door:0,ceiling:2,shadow:1,dark:0,colors:1,wood:0,mold:1,vent:1};
let S=J.defaults("원룸"),CATG=null,tool="win",pyMode=false;
let R=null,V=0,ITEMS=null,EDITS={},EDIT=true,SEL=-1,VIEW="2d",KIND="ex",A=null;
try{const v=localStorage.getItem("jg_view");if(v==="both"||v==="2d")VIEW=v}catch(x){}
const clone=a=>a.map(i=>Object.assign({},i));
const letter=i=>J.ltr(i);
const nm=n=>String(n).replace(/\s*\(.*\)$/,"");

/* ---------- 입력 화면 ---------- */
const mini=$("mini"),wmenu=$("wmenu");let wAt=null;
/* 벽 칸을 누르면 그 자리에 놓을 것을 고르는 메뉴 (도구를 먼저 고르지 않아도 됨) */
const drawMenu=()=>{if(!wAt){wmenu.hidden=true;return}const {side,seg}=wAt,here=new Set(S.ops.filter(o=>o.side===side&&o.seg===seg).map(o=>o.k));
  wmenu.innerHTML=`<div class="wmh"><b>${SIDE_KO[side]} ${seg+1}번째 칸</b><button type="button" class="linkbtn" data-x>닫기</button></div><div class="wmb">${J.TOOLS.map(([k,n])=>`<button type="button" class="tchip t-${k}" data-k="${k}" aria-pressed="${here.has(k)}"><i aria-hidden="true"></i>${esc(n)}${here.has(k)?" ✓":""}</button>`).join("")}</div><p class="small" style="margin:6px 0 0">${here.size?"✓ 표시된 걸 다시 누르면 지워져요.":"놓을 것을 누르세요. 여러 개를 같이 놓을 수도 있어요(예: 창 + 콘센트)."}</p>`;wmenu.hidden=false};
wmenu.addEventListener("click",e=>{if(e.target.closest("[data-x]")){wAt=null;drawMenu();drawMini();return}const b=e.target.closest("[data-k]");if(!b||!wAt)return;tool=b.dataset.k;toggleOp(wAt.side,wAt.seg);drawMenu();const f=wmenu.querySelector(`[data-k="${tool}"]`);if(f)f.focus()});
wmenu.addEventListener("keydown",e=>{if(e.key==="Escape"){const at=wAt;wAt=null;drawMenu();drawMini();const h=at&&mini.querySelector(`.hit[data-side="${at.side}"][data-seg="${at.seg}"]`);if(h)h.focus()}});
$("styleOpts").innerHTML=J.STYLES.map(s=>`<label class="opt"><input type="radio" name="style" value="${esc(s)}"><span>${esc(s)}</span></label>`).join("");
$("budgetOpts").innerHTML=J.BUDGET.map((b,i)=>`<label class="opt"><input type="radio" name="budget" value="${i}"><span>${esc(b)}</span></label>`).join("");
$("qList").innerHTML=J.QS.map(q=>`<div class="q" data-q="${q.id}"><span class="qt">${esc(q.q)}</span><span class="qb" role="group" aria-label="${esc(q.q)}">${[[2,"그래요"],[1,"가끔"],[0,"아니에요"]].map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="false">${t}</button>`).join("")}</span></div>`).join("");

const drawMini=()=>{
  const g0=J.geometry(S),W=S.W,D=S.D,k=Math.min(250/W,230/D),w=W*k,h=D*k,mb={top:34,right:34,bottom:34,left:34};(g0.balc||[]).forEach(b=>{mb[b.side]=34+b.d*k});const VW=w+mb.left+mb.right,VH=h+mb.top+mb.bottom,X=x=>mb.left+x*k,Y=y=>mb.top+y*k,f=v=>v.toFixed(1),m=0;
  const seg=side=>(side==="top"||side==="bottom"?W:D)/J.SEG;
  const P=(side,p,o)=>side==="top"?[X(p),Y(0)-o]:side==="bottom"?[X(p),Y(D)+o]:side==="left"?[X(0)-o,Y(p)]:[X(W)+o,Y(p)];
  let s="";(g0.balc||[]).forEach(b=>{const d=b.d*k,r=b.side==="top"?[X(b.a),Y(0)-d,(b.b-b.a)*k,d]:b.side==="bottom"?[X(b.a),Y(D),(b.b-b.a)*k,d]:b.side==="left"?[X(0)-d,Y(b.a),d,(b.b-b.a)*k]:[X(W),Y(b.a),d,(b.b-b.a)*k];
    s+=`<rect x="${f(r[0])}" y="${f(r[1])}" width="${f(r[2])}" height="${f(r[3])}" fill="#F1EDE6" stroke="#8C7B6B" stroke-dasharray="4 3"/><text x="${f(r[0]+r[2]/2)}" y="${f(r[1]+r[3]/2)}" font-size="10" text-anchor="middle" dominant-baseline="central" fill="#6F6459">베란다</text>`});
  s+=`<rect x="${f(X(0))}" y="${f(Y(0))}" width="${f(w)}" height="${f(h)}" fill="#FBF8F3"/>`;
  g0.fixtures.forEach(fx=>{if(fx.kind==="bath")s+=`<rect x="${f(X(fx.x))}" y="${f(Y(fx.y))}" width="${f(fx.w*k)}" height="${f(fx.d*k)}" fill="#E4EAEC" stroke="#2B2622" stroke-width="2.5"/><text x="${f(X(fx.x+fx.w/2))}" y="${f(Y(fx.y+fx.d/2))}" font-size="11" text-anchor="middle" dominant-baseline="central" fill="#4E5E64">화장실</text>`;
    if(fx.kind==="kit"||fx.kind==="closet")s+=`<rect x="${f(X(fx.x))}" y="${f(Y(fx.y))}" width="${f(fx.w*k)}" height="${f(fx.d*k)}" fill="${fx.kind==="kit"?"#DDD4C7":"#E6DDD0"}" stroke="#2B2622" stroke-width="1"/><text x="${f(X(fx.x+fx.w/2))}" y="${f(Y(fx.y+fx.d/2))}" font-size="11" text-anchor="middle" dominant-baseline="central" fill="#5E4130">${fx.kind==="kit"?"주방":"붙박이장"}</text>`});
  s+=`<rect x="${f(X(0))}" y="${f(Y(0))}" width="${f(w)}" height="${f(h)}" fill="none" stroke="#2B2622" stroke-width="5"/>`;
  g0.wins.concat(g0.bathWins||[]).forEach(wn=>{const a=P(wn.side,wn.a,0),b=P(wn.side,wn.b,0);s+=`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#7FA7B5" stroke-width="7"/>`});
  if(g0.door){const d=g0.door,a=P(d.side,d.at,0),b=P(d.side,d.at+d.w,0);s+=`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#fff" stroke-width="8"/><line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#B8875A" stroke-width="3" stroke-dasharray="${d.type==="open"?"5 4":"0"}"/>`;const c=P(d.side,d.at+d.w/2,-12);s+=`<text x="${f(c[0])}" y="${f(c[1])}" font-size="10" text-anchor="middle" dominant-baseline="central" fill="#8F5F33">${d.type==="out"?"현관":"문"}</text>`}
  g0.points.forEach(p=>{const c=P(p.side,p.pos,-9);s+=`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="8" fill="${p.kind==="ac"?"#E3EEF2":p.kind==="out"?"#fff":"#F3E6CF"}" stroke="#2B2622" stroke-width="1.2"/><text x="${f(c[0])}" y="${f(c[1])}" font-size="8" text-anchor="middle" dominant-baseline="central" fill="#2B2622">${p.kind==="ac"?"에":p.kind==="out"?"콘":"보"}</text>`});
  for(const side of J.SIDES)for(let i=0;i<J.SEG;i++){const q=seg(side),a=P(side,i*q+.04,0),b=P(side,(i+1)*q-.04,0);
    const here=S.ops.filter(o=>o.side===side&&o.seg===i).map(o=>(J.TOOLS.find(t=>t[0]===o.k)||[])[1]).join(", ");
    if(wAt&&wAt.side===side&&wAt.seg===i)s+=`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#C7862B" stroke-width="12" stroke-linecap="round" opacity=".55"/>`;
    s+=`<line class="hit" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" data-side="${side}" data-seg="${i}" tabindex="0" role="button" aria-label="${SIDE_KO[side]} ${i+1}번째 칸${here?": "+here:""}"/>`;
    if(i){const t=P(side,i*q,0),t2=P(side,i*q,7);s+=`<line x1="${f(t[0])}" y1="${f(t[1])}" x2="${f(t2[0])}" y2="${f(t2[1])}" stroke="#B9AD9E" stroke-width="1"/>`}}
  s+=`<text x="${f(X(W/2))}" y="${f(Y(0)-22-(mb.top-34))}" font-size="11" text-anchor="middle" fill="#6F6459">가로 ${Math.round(W*100)}cm</text><text x="${f(X(0)-22-(mb.left-34))}" y="${f(Y(D/2))}" font-size="11" text-anchor="middle" fill="#6F6459" transform="rotate(-90 ${f(X(0)-22-(mb.left-34))} ${f(Y(D/2))})">세로 ${Math.round(D*100)}cm</text>`;
  const has=k=>S.ops.some(o=>o.k===k);$("bathRow").hidden=!has("bath");$("balcRow").hidden=!has("balc");$("fixRow").hidden=!has("bath")&&!has("balc");
  const cnt=k=>S.ops.filter(o=>o.k===k).length;$("miniLg").innerHTML=J.TOOLS.filter(([k])=>cnt(k)).map(([k,n])=>`<span class="t-${k}"><i></i>${esc(k==="door"&&g0.door?g0.door.label:n)}</span>`).join("");
  mini.innerHTML=`<svg viewBox="0 0 ${Math.round(VW)} ${Math.round(VH)}" width="${Math.round(VW)}" height="${Math.round(VH)}" aria-label="방 구조 그리기"><g font-family="Pretendard Variable, Pretendard, sans-serif">${s}</g></svg>`;
};
const CONF={door:["win","kit","closet","bath"],win:["door","closet"],kit:["door","closet","bath"],closet:["door","win","kit","bath"],bath:["door","kit","closet"]};
const ovR=(a,b)=>a.x<b.x+b.w-1e-6&&b.x<a.x+a.w-1e-6&&a.y<b.y+b.d-1e-6&&b.y<a.y+a.d-1e-6;
const clash=()=>{const g=J.geometry(S),sol=g.fixtures.filter(f=>f.kind==="kit"||f.kind==="closet"||f.kind==="bath");
  for(let i=0;i<sol.length;i++)for(let j=i+1;j<sol.length;j++)if(ovR(sol[i],sol[j]))return`${sol[i].label}${J.josa(sol[i].label,"과","와")} ${sol[j].label}`;
  if(g.door){const z=g.band(g.door.side,g.door.at,g.door.w,.3),f=sol.find(f=>ovR(f,z));if(f)return`${f.label}${J.josa(f.label,"과","와")} ${g.door.label}`}return""};
const toggleOp=(side,seg)=>{const ix=S.ops.findIndex(o=>o.k===tool&&o.side===side&&o.seg===seg);
  if(ix>=0)S.ops.splice(ix,1);
  else{if(tool==="door")S.ops=S.ops.filter(o=>o.k!=="door");
    if(CONF[tool])S.ops=S.ops.filter(o=>!(o.side===side&&o.seg===seg&&CONF[tool].includes(o.k)));
    const before=S.ops.slice();S.ops.push({k:tool,side,seg});const c=clash();
    if(c){S.ops=before;opsMsg(`${c}${J.josa(c,"이","가")} 겹쳐서 놓을 수 없어요. 다른 칸을 눌러 보세요.`);return}}
  opsMsg("");drawMini();sums()};
const opsMsg=t=>{const m=$("opsMsg");if(m)m.textContent=t};
const pickSeg=(side,seg)=>{wAt={side,seg};drawMini();drawMenu()};
mini.addEventListener("click",e=>{const h=e.target.closest(".hit");if(h)pickSeg(h.dataset.side,+h.dataset.seg)});
mini.addEventListener("keydown",e=>{const h=e.target.closest(".hit");if(h&&(e.key==="Enter"||e.key===" ")){e.preventDefault();pickSeg(h.dataset.side,+h.dataset.seg);const b=wmenu.querySelector("[data-k]");if(b)b.focus()}});

const furnOpts=$("furnOpts"),furnRows=$("furnRows");
const drawFurn=()=>{const F=J.ROOMF[S.room];
  furnOpts.innerHTML=F.opts.map(k=>`<label class="opt"><input type="checkbox" name="furn" value="${k}"${S.furn[k]?" checked":""}><span>${esc(J.CAT[k].n)}</span></label>`).join("");
  furnRows.innerHTML=F.opts.filter(k=>S.furn[k]).map(k=>{const c=J.CAT[k],v=S.furn[k];return`<div class="frow" data-k="${k}"><b>${esc(c.n)}</b>${c.sz.length>1?`<select class="sel sm" aria-label="${esc(c.n)} 크기">${c.sz.map((z,i)=>`<option value="${i}"${v[0]===i?" selected":""}>${esc(z[0])}${k==="night"||k==="rug"?"":` (${Math.round(z[1]*100)}×${Math.round(z[2]*100)})`}</option>`).join("")}</select>`:`<span class="small">${k==="rug"?"방에 맞게":esc(c.sz[0][0])}</span>`}<label class="own"><input type="checkbox"${v[1]?" checked":""}>가지고 있어요</label></div>`}).join("");
  sums()};
furnOpts.addEventListener("change",e=>{const k=e.target.value;if(e.target.checked)S.furn[k]=[J.ROOMF[S.room].def[k]!=null?J.ROOMF[S.room].def[k]:0,0];else delete S.furn[k];drawFurn()});
furnRows.addEventListener("change",e=>{const r=e.target.closest(".frow");if(!r)return;const k=r.dataset.k;if(e.target.tagName==="SELECT")S.furn[k][0]=+e.target.value;else S.furn[k][1]=e.target.checked?1:0;sums()});
$("furnReset").addEventListener("click",()=>{S.furn=J.defaults(S.room).furn;drawFurn()});
$("qList").addEventListener("click",e=>{const b=e.target.closest("button[data-v]");if(!b)return;const q=b.closest(".q").dataset.q,v=+b.dataset.v;if(S.ans[q]===v)delete S.ans[q];else S.ans[q]=v;drawAns()});
const drawAns=()=>{$("qList").querySelectorAll(".q").forEach(r=>r.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(S.ans[r.dataset.q]===+b.dataset.v))));sums()};

const inW=$("inW"),inD=$("inD"),inPy=$("inPy");
const writeForm=()=>{
  form.querySelectorAll('input[name="room"]').forEach(r=>r.checked=r.value===S.room);
  inW.value=Math.round(S.W*100);inD.value=Math.round(S.D*100);inPy.value=(Math.round(S.W*S.D/3.3058*2)/2)||"";
  $("dtype").value=S.dtype;$("bathD").value=String(S.bathD||1.5);$("balcD").value=String(S.balcD||1.2);$("dir").value=S.dir;$("fl").value=S.fl;
  $("cRent").checked=!!S.cond.rent;$("cWork").checked=!!S.cond.work;$("cPet").checked=!!S.cond.pet;$("cTwo").checked=!!S.cond.two;
  form.querySelectorAll('input[name="style"]').forEach(r=>r.checked=r.value===S.style);
  form.querySelectorAll('input[name="budget"]').forEach(r=>r.checked=+r.value===S.budget);
  drawMini();drawFurn();drawAns();drawPy()};
const PYS=[3,4,5,6,7,8,10];
const drawPy=()=>{const py=S.W*S.D/3.3058;$("pyChips").innerHTML=PYS.map(p=>`<button type="button" class="pyb" data-py="${p}" aria-pressed="${Math.abs(py-p)<.26}">${p}평</button>`).join("")};
$("pyChips").addEventListener("click",e=>{const b=e.target.closest("[data-py]");if(!b)return;const wd=J.pyToWD(+b.dataset.py,J.ROOMS[S.room].ratio);S.W=wd[0];S.D=wd[1];inW.value=Math.round(S.W*100);inD.value=Math.round(S.D*100);drawMini();sums();drawPy()});
const readSize=()=>{if(pyMode){const py=parseFloat(inPy.value);if(py>0){const wd=J.pyToWD(py,J.ROOMS[S.room].ratio);S.W=wd[0];S.D=wd[1]}}
  else{const w=parseFloat(inW.value),d=parseFloat(inD.value);if(w>=180&&w<=1200)S.W=w/100;if(d>=180&&d<=1200)S.D=d/100}};
const sums=()=>{const g=J.geometry(S),py=S.W*S.D/3.3058;
  $("sv1").textContent=`${S.room} · ${Math.round(S.W*100)}×${Math.round(S.D*100)}cm(약 ${fmt(py,1)}평) · 창 ${g.wins.length} · ${g.door?g.door.label:"문 없음"}`;
  const fs=Object.values(S.furn),own=fs.filter(v=>v[1]).length;$("sv2").textContent=`${fs.length}개${own?` · 가진 것 ${own}`:""}`;
  const c=[S.cond.rent&&"월세",S.cond.work&&"재택",S.cond.pet&&"반려동물",S.cond.two&&"2인"].filter(Boolean);$("sv3").textContent=c.join(" · ")||"해당 없음";
  const n=Object.keys(S.ans).length;$("sv4").textContent=`${n}/${J.QS.length} 답함`;
  $("sv5").textContent=`${S.style} · ${J.BUDGET[S.budget]}`};
const onSize=()=>{readSize();drawMini();sums();drawPy()};
[inW,inD,inPy].forEach(i=>i.addEventListener("input",onSize));
form.addEventListener("change",e=>{const t=e.target;
  if(t.name==="room"){const keep={cond:S.cond,ans:S.ans,style:S.style,budget:S.budget,dir:S.dir,fl:S.fl};S=Object.assign(J.defaults(t.value),keep);if(pyMode)readSize();writeForm();return}
  if(t.id==="dtype"){S.dtype=t.value;drawMini();sums()}if(t.id==="bathD"||t.id==="balcD"){const old=S[t.id];S[t.id]=+t.value;const c=clash();if(c){S[t.id]=old;t.value=String(old);opsMsg(`${c}${J.josa(c,"이","가")} 겹쳐서 이 크기로는 놓을 수 없어요.`)}else opsMsg("");drawMini();sums()}if(t.id==="dir")S.dir=t.value;if(t.id==="fl")S.fl=t.value;
  if(t.id==="cRent")S.cond.rent=t.checked?1:0;if(t.id==="cWork")S.cond.work=t.checked?1:0;if(t.id==="cPet")S.cond.pet=t.checked?1:0;if(t.id==="cTwo")S.cond.two=t.checked?1:0;
  if(t.name==="style")S.style=t.value;if(t.name==="budget")S.budget=+t.value;sums()});
$("opsReset").addEventListener("click",()=>{const d=J.defaults(S.room);S.ops=d.ops;S.dtype=d.dtype;$("dtype").value=S.dtype;wAt=null;drawMenu();drawMini();sums()});

/* ---------- 결과 ---------- */
const cur=()=>R.plans[V];
const analyzeCur=()=>{A=EDITS[cur().id]?J.analyze(R.g,ITEMS,R.s,{res:.05}):cur().a};
const prodLink=(p,label)=>`<a class="plink" href="${esc(p.link)}" target="_blank" rel="sponsored nofollow noopener">${/^https:\/\/[a-z0-9.-]+\.coupangcdn\.com\//.test(p.img||"")?`<img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:""}<span><span class="pk2"><span class="adl">광고</span>${esc(label||"쿠팡")}</span><b>${esc(p.name||p.item)}</b><span class="pp2">${esc(p.price)}</span></span><span class="hgo">쿠팡에서 보기 ↗</span></a>`;

const render=()=>{
  const s=R.s,g=R.g,dg=R.diag,py=s.W*s.D/3.3058,meta=`${s.room} ${Math.round(s.W*100)}×${Math.round(s.D*100)}cm(약 ${fmt(py,1)}평) · ${s.style}`;
  const ax=dg.axes.map(a=>`<li><span>${esc(a.n)}</span><span class="bt"><i style="width:${a.v==null?0:a.v}%;background:${a.v==null?"transparent":a.v<55?"#C0392B":a.v<80?"var(--oak)":"var(--walnut)"}"></i></span><span class="av">${a.v==null?"—":a.v}</span></li>`).join("");
  const iss=dg.top.map((i,n)=>{const p=i.buy?J.findProd(CATG,s.style,i.buy):null;return`<article class="iss"><span class="ino">${n+1}</span><div><b>${esc(i.t)}</b><p>${esc(i.why)}</p><p class="fix"><span class="fz">0원</span>${esc(i.free)}</p>${p?`<div class="fix2"><span class="fz">소품</span>${prodLink(p,"이 문제에 맞는 소품")}</div>`:""}</div></article>`}).join("");
  const tabs=R.plans.map((p,i)=>`<button type="button" role="tab" class="vt" data-v="${i}" aria-selected="${i===V}">${esc(p.label)}</button>`).join("");
  const sh=R.shop,cap=sh.cap,over=cap&&sh.total>cap;
  res.innerHTML=`<div class="rhead"><span class="tag${KIND==="ex"?" ex":""}">${KIND==="ex"?"예시 결과":KIND==="share"?"공유된 플랜":KIND==="pre"?"추천 조건 플랜":"내 방 플랜"} · ${esc(meta)}</span>
   <div class="ract"><button type="button" class="btn sm" data-act="share">링크 공유</button><button type="button" class="btn sm" data-act="img">이미지 저장</button><button type="button" class="btn sm" data-act="pdf">PDF 저장</button></div></div>
   ${KIND==="ex"?`<p class="note" style="margin:12px 0 0">예시예요. ${wide.matches?"왼쪽":"위"}에서 방 크기와 창·문 위치를 넣고 '플랜 받기'를 누르면 내 방 배치가 나와요.${lastSaved()?` <span class="resume">이 기기에 지난번에 만들던 플랜이 있어요${lastSaved().t?` (${lastSaved().t})`:""}. <button type="button" class="linkbtn" data-act="resume">이어서 보기</button></span>`:""}</p>`:""}
   <p class="small" id="actMsg" aria-live="polite" style="margin:8px 0 0;min-height:1em"></p>
   <p class="disc" id="resDisc" hidden><span class="adl">광고</span>이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>
   <nav class="rnav" aria-label="결과 바로 가기"><a href="#secPlan">배치도</a><a href="#secDg">진단</a><a href="#secShop">구매 목록</a><a href="#secTodo">할 일</a></nav>
   <h3 id="secPlan">가구 배치</h3>
   <div class="vtabs" role="tablist" aria-label="배치안">${tabs}</div>
   <p class="vdesc" id="vdesc"></p>
   <div class="vtools"><span class="seg2" role="group" aria-label="보기">${[["v2d","2d","2D 평면"],["v3d","3d","3D 입체"],["vboth","both","2D+3D 같이"]].map(([a,v,t])=>`<button type="button" data-act="${a}" aria-pressed="${VIEW===v}">${t}</button>`).join("")}</span><span class="vtr"><button type="button" class="btn sm" data-act="addopen" aria-expanded="${ADDOPEN}">+ 가구·벽 추가</button></span></div>
   <div id="planArea"></div>
   <h3 id="secDg">우리 방 진단</h3>
   <div class="dg"><div class="score"><b>${dg.score==null?"?":dg.score}</b><span>${dg.score==null?"점수 준비 중":"/ 100점"}</span></div><ul class="bars axes">${ax}</ul></div>
   ${dg.answered<4?`<p class="small" style="margin:8px 0 0">${dg.score==null?"'지금 방 상태' 질문에 답하면 점수가 나와요. ":"질문에 더 답할수록 점수가 정확해져요. "}<button type="button" class="linkbtn" data-act="ask">질문 열기</button></p>`:""}
   ${iss?`<h4 class="h4">가장 먼저 고칠 것</h4><div class="isss">${iss}</div>`:`<p>지금 입력한 조건에서는 큰 문제가 보이지 않아요.</p>`}
   <h3 id="secShop">구매 목록</h3>
   ${sh.own.length?`<p class="small" style="margin:-4px 0 8px">가진 가구 ${sh.own.map(f=>esc(J.nmOf(f))).join(", ")}${J.josa(J.nmOf(sh.own[sh.own.length-1]),"은","는")} 빼고 골랐어요.</p>`:""}
   <table class="shop stack"><thead><tr><th>품목</th><th>이유</th><th>추천 상품 · 가격</th></tr></thead><tbody>${sh.rows.map(r=>`<tr><td data-l="품목"><b>${esc(r.item)}</b></td><td data-l="이유">${esc(r.why)}</td><td data-l="추천 상품">${r.p?prodLink(r.p,"추천 상품"):`<span class="rng">약 ${esc(r.range)}</span>`}</td></tr>`).join("")}</tbody></table>
   <div class="budget"><div class="bh"><b>예상 합계 약 ${won(sh.total)}</b><span>${cap?`예산 ${J.BUDGET[s.budget]}`:"예산 100만원 이상"}</span></div>${cap?`<div class="bt big2"><i style="width:${Math.min(100,sh.total/cap*100).toFixed(0)}%;background:${over?"#C0392B":"var(--walnut)"}"></i></div><p class="small" style="margin:6px 0 0">${over?`예산보다 약 ${won(sh.total-cap)} 많아요. 가진 가구를 '가지고 있어요'로 표시하거나 큰 가구 크기를 줄여 보세요.`:`예산 안이에요. 약 ${won(cap-sh.total)} 남아요.`}</p>`:""}<p class="small" style="margin:4px 0 0">쿠팡 상품은 판매가(${esc(String((CATG&&CATG["_가격기준"])||"").replace(/^(\d{4})-(\d\d)-(\d\d)$/,(m,y,mo,d)=>`${+mo}월 ${+d}일`))} 기준), 나머지는 가격대 중간값으로 셈했어요. 가격은 바뀔 수 있어요.</p></div>
   <h3 id="secTodo">바로 할 일</h3><ol class="st">${R.steps.map(t=>`<li><b>${esc(t.title)}</b><span class="c">${esc(t.cost)}</span><span class="dt">${esc(t.detail)}</span></li>`).join("")}</ol>
   <h3>색 조합</h3><div class="sw">${R.pal.map(p=>`<div><i style="background:${p[1]}"></i><p><b>${esc(p[0])}</b><br><small>${esc(p[2])} · ${p[1]}</small></p></div>`).join("")}</div>
   <div class="note" style="margin-bottom:0">${s.cond.rent?"월세라면 못을 박지 않는 제품(압축봉, 스탠드형, 꼭꼬핀)을 고르세요. ":""}가구는 외벽에서 5~10cm 띄우면 곰팡이 예방에 좋아요. 사기 전에 꼭 줄자로 실측하세요.</div>
   <p class="small" style="margin:14px 0 0">고른 조건과 건축 실무 기준으로 계산한 제안이에요. 실제 방의 기둥·창틀·배관 위치에 따라 달라질 수 있어요.</p>`;
  renderPlan();
};
// 쿠팡 링크가 화면에 있을 때만 결과 맨 위에 대가성 문구 표시
const syncDisc=()=>{const d=$("resDisc");if(d)d.hidden=!res.querySelector('a[rel~="sponsored"]')};
const ADD_GROUPS=[["침실",["bed","bunk","mattress","night","wardrobe","hanger","drawer","tallcab","vanity","mirror","bench"]],["거실",["sofa","sofabed","sofa1","armchair","recliner","beanbag","stool","tv","coffee","side","cabinet","bookcase","display","console","piano","rug"]],["공부·작업",["desk","ldesk","ochair","gchair","dchair","mdrawer","shelf","lamp"]],["주방·가전",["dining","lowtable","island","range","fridge","kimchi","washer","dryer","airp","standac","dehum","rack"]],["현관",["shoe","mirror","tallcab","hook"]],["벽에 걸기",["wtv","wshelf","wcab","frame","wmirror","clock","wlamp","hook"]],["취미·반려",["treadmill","bike","yogamat","cattower","petbed","plant","smallplant"]],["벽·기타",["wall","custom"]]];
const ADD_DEF={bed:1,wall:2,wardrobe:1,sofa:1,tv:1,desk:1,dining:1,shoe:0,wshelf:1};
let COACH=0;const coachSeen=()=>{if(COACH)return true;try{return localStorage.getItem("jg_coach")==="1"}catch(x){return false}};
let ADDOPEN=false,ADDG=0,SUN={season:"winter",hour:12},V3=null,P3=null,p3dLoading=null;
const p3dBox=document.createElement("div");p3dBox.className="p3dbox";
const ensure3D=()=>{if(V3)return Promise.resolve(V3);if(p3dLoading)return p3dLoading;
  p3dLoading=import(window.JG_P3D||"/assets/plan3d.js").then(m=>{P3=m;V3=m.create(p3dBox);return V3}).catch(err=>{p3dLoading=null;throw err});return p3dLoading};
const sunMsg=()=>{if(!P3||!R)return"";const p=P3.sunPos(SUN.season,SUN.hour),alt=p.alt*180/Math.PI,dir=R.s.dir||"남",dAz={"남":180,"동":90,"서":270,"북":0}[dir];
  const diff=Math.abs(((p.az-dAz+540)%360)-180),pre=R.s.dir?"":"창 방향을 넣지 않아 남향으로 가정했어요. ";
  if(alt<=1)return pre+"해가 뜨기 전이나 진 뒤예요.";
  return pre+`해 높이 약 ${Math.round(alt)}° · `+(diff<85?`${dir}향 창으로 햇빛이 들어와요${alt<35?". 해가 낮아서 방 안쪽까지 깊이 들어와요":alt>60?". 해가 높아서 창가에만 닿아요":""}.`:`이 시각엔 ${dir}향 창으로 직사광이 들지 않아요.`)};
const hourTxt=h=>h===12?"정오":`${h<12?"오전":"오후"} ${h>12?Math.floor(h-12):Math.floor(h)}시${h%1?" 30분":""}`;
const render3D=host=>{host.appendChild(p3dBox);
  const pb=VIEW==="both"&&res.querySelector(".duo .planbox"),side=pb&&pb.offsetLeft!==host.offsetLeft;
  p3dBox.dataset.h=pb?(side?Math.max(300,pb.offsetHeight-2):Math.round(Math.min(340,Math.max(240,host.clientWidth*.72)))):"";
  ensure3D().then(v=>{v.resize();v.build({g:R.g,items:ITEMS,pal:R.pal,dir:R.s.dir,CAT:J.CAT,ltr:J.ltr,face:i=>J.faceOf(R.g,ITEMS,i),sel:VIEW==="both"?SEL:-1,keepView:!!p3dBox.dataset.built});p3dBox.dataset.built="1";v.setSun(SUN.season,SUN.hour);const m=$("sunMsg");if(m)m.textContent=sunMsg()})
  .catch(()=>{host.innerHTML=`<div class="planbox">${J.isoSvg(R.g,ITEMS,R.s.style)}</div><p class="small">이 기기에서는 3D를 열 수 없어 비스듬히 본 그림으로 보여드려요.</p>`})};
const renderPlan=()=>{
  const area=$("planArea"),p=cur();if(!area)return;analyzeCur();if(SNAP==null)SNAP=snapNow();
  const it=ITEMS,lv={ok:"✓",tip:"i",warn:"!",bad:"!"},ord={bad:0,warn:1,tip:2,ok:3},cs=A.checks.slice().sort((a,b)=>ord[a.lvl]-ord[b.lvl]),probs=cs.filter(c=>c.lvl!=="ok"),oks=cs.filter(c=>c.lvl==="ok"),nBad=cs.filter(c=>c.lvl==="bad"||c.lvl==="warn").length;
  const ckLi=c=>`<li class="${c.lvl}"><span class="ic" aria-hidden="true">${lv[c.lvl]}</span><span><b>${esc(c.t)}</b>${c.d?`<span class="dt">${esc(c.d)}</span>`:""}</span></li>`;
  res.querySelectorAll(".vt").forEach((b,i)=>b.setAttribute("aria-selected",String(i===V)));
  const m=A.m;$("vdesc").innerHTML=`${esc(p.desc)}${EDITS[p.id]?` <span class="edited">직접 고침</span>`:""}<span class="vstat">바닥 여유 ${Math.round((1-m.occ)*100)}% · 수납 약 ${fmt(m.storage,1)}m${m.fails?` · 좁은 통로 ${m.fails}곳`:""}</span>`;
  const selI=EDIT&&SEL>=0&&it[SEL]?it[SEL]:null,is3=VIEW==="3d",both=VIEW==="both";
  const addPanel=ADDOPEN?`<div class="addp" role="region" aria-label="가구·벽 추가"><div class="addg">${ADD_GROUPS.map((g,i)=>`<button type="button" data-addg="${i}" aria-pressed="${i===ADDG}">${g[0]}</button>`).join("")}</div>
    <div class="addi">${ADD_GROUPS[ADDG][1].filter(k=>J.CAT[k]&&k!=="custom").map(k=>`<button type="button" class="tchip" data-add="${k}">${esc(J.CAT[k].n)}</button>`).join("")}</div>
    ${ADD_GROUPS[ADDG][1].includes("custom")?`<div class="addc"><b>직접 입력</b><input id="cuN" maxlength="14" placeholder="이름 (예: 피아노)" aria-label="가구 이름"><input id="cuW" type="number" inputmode="numeric" min="10" max="600" placeholder="가로 cm" aria-label="가로 cm"><input id="cuD" type="number" inputmode="numeric" min="10" max="600" placeholder="세로 cm" aria-label="세로 cm"><input id="cuH" type="number" inputmode="numeric" min="5" max="260" placeholder="높이 cm" aria-label="높이 cm"><button type="button" class="btn sm solid" data-act="addcustom">넣기</button></div>`:""}
    <p class="small" style="margin:6px 0 0">누르면 빈자리에 놓여요. 그다음 끌어서 옮기고, 아래에서 크기를 바꿀 수 있어요.</p></div>`:"";
  const sunbar=is3||both?`<div class="sunbar"><span class="seg2" role="group" aria-label="계절">${[["summer","여름"],["mid","봄·가을"],["winter","겨울"]].map(([k,t])=>`<button type="button" data-sea="${k}" aria-pressed="${SUN.season===k}">${t}</button>`).join("")}</span>
    <label class="tm"><span>햇빛 시각</span><input type="range" id="sunH" min="6" max="19" step="0.5" value="${SUN.hour}"><output id="sunHo">${hourTxt(SUN.hour)}</output></label>
    <span class="v3b"><button type="button" class="linkbtn" data-act="v3reset">처음 시점</button><button type="button" class="linkbtn" data-act="v3top">위에서</button></span>
    <p class="small" id="sunMsg" aria-live="polite"></p><p class="small" style="margin:0">끌어서 돌리고, 휠이나 두 손가락으로 확대해요. 카메라 쪽 벽은 자동으로 숨겨요.</p></div>`:"";
  const sizeEd=selI?`<span class="szed"><label>가로<input type="number" inputmode="numeric" data-dim="w" min="10" max="1200" value="${Math.round(selI.w*100)}"></label><label>세로<input type="number" inputmode="numeric" data-dim="d" min="5" max="1200" value="${Math.round(selI.d*100)}"></label>${selI.rug?"":`<label>높이<input type="number" inputmode="numeric" data-dim="h" min="1" max="260" value="${Math.round(J.hOf(selI)*100)}"></label>`}${J.isWM(selI)?`<label>설치 높이<input type="number" inputmode="numeric" data-dim="z" min="0" max="250" value="${Math.round(J.zOf(selI)*100)}"></label>`:""}<span class="small">cm</span>${canTurn(selI)?`<label>각도<input type="number" inputmode="numeric" data-dim="a" min="0" max="359" step="5" value="${Math.round(J.angleOf(R.g,it,SEL))}"></label><span class="small">°</span>`:""}</span>`:"";
  const plan2d=`<div class="planbox editing" tabindex="0" aria-label="가구 배치 평면도. 가구를 끌어서 옮기고, 고른 가구의 동그란 손잡이를 끌면 돌아가요. 방향키로 5cm씩, R로 90도.">${J.planSvg(R.g,it,{sel:SEL,bad:A.bad,marks:A.marks,edit:true})}</div>`;
  const coach=!is3&&!coachSeen()?`<div class="coach" role="note"><div class="cst"><span>① 가구를 <b>끌어서</b> 옮기기</span><span>② <b>눌러서</b> 크기·색 바꾸기</span><span>③ 옆에 생기는 <b>동그라미</b>를 끌어 돌리기</span></div><button type="button" class="linkbtn" data-act="coachx">알겠어요</button></div>`:"";
  area.innerHTML=`${addPanel}${coach}<div class="lay${is3||both?" one":""}"><div>${is3?`<div class="p3dhost" id="p3dHost"></div>${sunbar}`:both?`<div class="duo">${plan2d}<div class="p3dhost" id="p3dHost"></div></div>${sunbar}`:plan2d}</div>
    <ul class="lg">${it.map((x,i)=>`<li${EDIT?` class="pick${i===SEL?" on":""}" data-i="${i}"`:""}><b>${x.k==="wall"?"▬":letter(i)}</b><span>${esc(x.name)} <small>${Math.round(x.w*100)}×${Math.round(x.d*100)}cm${J.isWM(x)?` · 바닥에서 ${Math.round(J.zOf(x)*100)}cm`:""}${x.own?" · 가진 가구":""}</small></span></li>`).join("")}
    ${p.missing.length&&!EDITS[p.id]?`<li><span class="warnt">자리가 없어 뺀 가구: ${esc(p.missing.join(", "))}</span></li>`:""}
    <li><span class="small">방 ${Math.round(R.g.W*100)}×${Math.round(R.g.D*100)}cm${R.g.fixtures.some(f=>f.kind==="kit"||f.kind==="closet")?" · 회색은 주방·붙박이장":""}</span></li></ul></div>
    ${EDIT?`<div class="edbar"><div class="edtop">${selI?`<span class="edn"><b>${selI.k==="wall"?"▬":letter(SEL)}</b> ${esc(selI.name)}</span>`:`<span class="small">가구를 눌러 고르면 여기서 크기·색을 바꿀 수 있어요.</span>`}<span class="edh"><button type="button" class="btn sm" data-act="back"${UNDO.length?"":" disabled"} aria-label="되돌리기 (Ctrl+Z)">↶ 되돌리기</button><button type="button" class="btn sm" data-act="fwd"${REDO.length?"":" disabled"} aria-label="다시 하기 (Ctrl+Shift+Z)">↷ 다시</button></span></div>
      ${selI?`${szChips(selI)}<div class="edrow"><span class="edl">직접</span>${sizeEd}</div>${colChips(selI)}<div class="edrow edact"><button type="button" class="btn sm" data-act="snapwall">벽에 붙이기</button>${J.isWM(selI)?"":`<button type="button" class="btn sm" data-act="rot">90° 돌리기</button>`}<button type="button" class="btn sm" data-act="dup">복사</button><button type="button" class="btn sm" data-act="del">빼기</button></div>`:""}
      <div class="edfoot"><span class="small">${selI&&!J.isWM(selI)&&!(J.CAT[selI.k]||{}).struct?"점선 숫자는 벽·가구까지 거리예요. 빨간 숫자는 앞 통로가 60cm보다 좁다는 뜻이에요.":""}</span><button type="button" class="linkbtn" data-act="reset">추천 배치로 처음부터</button></div></div>`:""}
    ${pstrip()}
    <h4 class="h4">실무 기준 점검 <span class="small">${nBad?`확인할 것 ${nBad}개`:"모두 통과"}</span></h4>
    ${probs.length?`<ul class="chk">${probs.map(ckLi).join("")}</ul>`:""}${oks.length?`<details class="okd"${probs.length?"":" open"}><summary>잘 된 점 ${oks.length}개 보기</summary><ul class="chk">${oks.map(ckLi).join("")}</ul></details>`:""}`;
  if(is3||both)render3D($("p3dHost"));
  syncDisc();
};
/* 배치도 바로 아래: 이 배치에 들어간 가구·소품 중 추천 상품이 있는 것 3개 (광고 표시는 카드마다) */
const pstrip=()=>{if(!R||!R.shop)return"";const rows=R.shop.rows.filter(r=>r.p).slice(0,3);if(!rows.length)return"";
  return`<div class="pstrip"><div class="psh"><h4 class="h4">이 배치에 맞는 추천 상품</h4><a href="#secShop" class="small">구매 목록 전체 ${R.shop.rows.length}개</a></div><div class="psg">${rows.map(r=>`<div class="psc"><span class="psi">${esc(r.item)}</span>${prodLink(r.p,"쿠팡")}</div>`).join("")}</div></div>`};
/* 가구·벽 추가 */
const freeSpot=(w,d)=>{const g=R.g,obs=g.solid.concat(g.keep).concat(ITEMS.filter(i=>!i.rug&&!J.isWM(i)).map(J.aabb)),cx=g.W/2,cy=g.D/2;let best=null;
  for(let x=.05;x+w<=g.W-.05+1e-6;x+=.1)for(let y=.05;y+d<=g.D-.05+1e-6;y+=.1){const r={x,y,w,d};if(obs.some(o=>ovR(r,o)))continue;const dd=Math.hypot(x+w/2-cx,y+d/2-cy);if(!best||dd<best.dd)best={x,y,dd}}
  return best?{x:Math.round(best.x*100)/100,y:Math.round(best.y*100)/100}:{x:Math.max(0,Math.round((cx-w/2)*100)/100),y:Math.max(0,Math.round((cy-d/2)*100)/100)}};
const addItem=(k,o)=>{const c=J.CAT[k];if(!c)return;o=o||{};let w,d,label;
  if(k==="rug"){w=1.4;d=2.0;label=""}else{const z=c.sz[ADD_DEF[k]!=null?Math.min(ADD_DEF[k],c.sz.length-1):0];w=o.w||z[1];d=o.d||z[2];label=z[0]}
  if(!EDITS[cur().id])ITEMS=clone(ITEMS);
  const name=o.name||(k==="wall"?`벽 (${Math.round(w*100)}cm)`:J.nmOf({k,n:c.n,label}));
  const wm=c.wm!=null,pos=wm?{x:Math.max(0,R.g.W/2-w/2),y:Math.max(0,R.g.D/2-d/2)}:freeSpot(w,d),it={k,name,x:pos.x,y:pos.y,w,d,rug:k==="rug"||!!c.flat,onRug:k==="coffee"||k==="lowtable",tall:!!c.tall,own:false,add:1};if(o.h)it.h=o.h;
  ITEMS.push(it);SEL=ITEMS.length-1;EDITS[cur().id]=ITEMS;
  if(wm){const r=J.wallSnap(R.g,ITEMS,SEL);if(r)Object.assign(it,r)}
  commit();say(`${nm(name)}${J.josa(nm(name),"을","를")} 넣었어요. ${VIEW==="3d"?"자리를 옮기려면 '2D 평면'이나 '2D+3D 같이'에서 끌어서 옮기세요.":wm?"벽을 따라 끌어서 자리를 잡으세요.":"끌어서 원하는 자리에 놓으세요."}`)};

/* 결과 안 버튼들 */
res.addEventListener("click",e=>{
  const t=e.target.closest("[data-act],.vt,.lg li.pick,[data-addg],[data-add],[data-sea],[data-sz],[data-col]");if(!t)return;
  if(t.dataset.sz!=null){setSize(+t.dataset.sz);return}
  if(t.dataset.col!=null){setCol(t.dataset.col);return}
  if(t.dataset.addg!=null){ADDG=+t.dataset.addg;renderPlan();return}
  if(t.dataset.add){addItem(t.dataset.add);return}
  if(t.dataset.sea){SUN.season=t.dataset.sea;res.querySelectorAll("[data-sea]").forEach(b=>b.setAttribute("aria-pressed",String(b===t)));if(V3)V3.setSun(SUN.season,SUN.hour);const m=$("sunMsg");if(m)m.textContent=sunMsg();return}
  if(t.classList.contains("vt")){V=+t.dataset.v;const p=cur();ITEMS=EDITS[p.id]?EDITS[p.id]:clone(p.items);SEL=-1;histReset();renderPlan();return}
  if(t.matches(".lg li.pick")){SEL=+t.dataset.i;renderPlan();return}
  const a=t.dataset.act;
  if(a==="v2d"||a==="v3d"||a==="vboth"){VIEW={v2d:"2d",v3d:"3d",vboth:"both"}[a];EDIT=VIEW!=="3d";try{if(VIEW!=="3d")localStorage.setItem("jg_view",VIEW)}catch(x){}res.querySelectorAll('[data-act="v2d"],[data-act="v3d"],[data-act="vboth"]').forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.act===a)));renderPlan()}
  else if(a==="snapwall")snapSel();
  else if(a==="addopen"){ADDOPEN=!ADDOPEN;t.setAttribute("aria-expanded",String(ADDOPEN));renderPlan()}
  else if(a==="addcustom"){const n=($("cuN").value||"").trim()||"내 가구",w=+$("cuW").value,d=+$("cuD").value,h=+$("cuH").value;if(!(w>=10&&d>=10)){say("가로·세로를 cm로 넣어 주세요.");return}addItem("custom",{name:n.slice(0,14),w:Math.min(6,w/100),d:Math.min(6,d/100),h:h>=5?Math.min(2.6,h/100):.8})}
  else if(a==="v3reset"){if(V3)V3.resetView()}
  else if(a==="v3top"){if(V3)V3.topView()}
  else if(a==="rot")rotSel();
  else if(a==="del"){if(SEL>=0){ITEMS.splice(SEL,1);SEL=-1;commit()}}
  else if(a==="reset"){delete EDITS[cur().id];ITEMS=clone(cur().items);SEL=-1;commit(true);say("추천 배치로 돌아갔어요. '되돌리기'로 방금 고친 배치를 다시 불러올 수 있어요.")}
  else if(a==="back")histGo(-1);
  else if(a==="fwd")histGo(1);
  else if(a==="dup")dupSel();
  else if(a==="resume")resume();
  else if(a==="coachx"){try{localStorage.setItem("jg_coach","1")}catch(x){}COACH=1;renderPlan()}
  else if(a==="share")share();
  else if(a==="img")saveImg();
  else if(a==="pdf")window.print();
  else if(a==="ask"){const d=$("st4");d.open=true;d.scrollIntoView({block:"start",behavior:rm.matches?"instant":"smooth"})}
});
const snapSel=()=>{const it=ITEMS[SEL];if(!it)return;if(!EDITS[cur().id]){ITEMS=clone(ITEMS);EDITS[cur().id]=ITEMS}const r=J.wallSnap(R.g,ITEMS,SEL);
  if(!r){say("붙일 수 있는 벽 자리가 없어요. 크기를 줄이거나 다른 가구를 옮겨 보세요.");return}Object.assign(ITEMS[SEL],r);delete ITEMS[SEL].ang;commit();const n=nm(ITEMS[SEL].name);say(`${n}${J.josa(n,"을","를")} 가장 가까운 벽에 붙였어요.`)};
/* 고친 기록: 바꾸기 전 상태를 쌓아 두고 되돌리기·다시 하기 */
let UNDO=[],REDO=[],SNAP=null;
const snapNow=()=>JSON.stringify({e:!!EDITS[cur().id],it:ITEMS});
const histReset=()=>{UNDO=[];REDO=[];SNAP=null};
const commit=(keep)=>{if(!keep)EDITS[cur().id]=ITEMS;const now=snapNow();if(SNAP&&SNAP!==now){UNDO.push(SNAP);if(UNDO.length>80)UNDO.shift();REDO=[]}SNAP=now;renderPlan();autosave()};
const histGo=dir=>{const from=dir<0?UNDO:REDO,to=dir<0?REDO:UNDO;if(!from.length)return;to.push(snapNow());const st=JSON.parse(from.pop());ITEMS=st.it;if(st.e)EDITS[cur().id]=ITEMS;else delete EDITS[cur().id];
  if(SEL>=ITEMS.length)SEL=-1;SNAP=snapNow();renderPlan();autosave();say(dir<0?"한 단계 되돌렸어요.":"다시 했어요.")};
/* 크기 고르기 */
const szList=it=>J.sizesOf(it.k).map((z,i)=>({i,z})).sort((a,b)=>a.z[1]-b.z[1]||a.z[2]-b.z[2]);
const szChips=it=>{const L=szList(it);if(L.length<2)return"";
  const on=z=>(Math.abs(it.w-z[1])<.011&&Math.abs(it.d-z[2])<.011)||(Math.abs(it.w-z[2])<.011&&Math.abs(it.d-z[1])<.011);
  return`<div class="edrow"><span class="edl">크기</span><div class="szp" role="group" aria-label="크기 고르기">${L.map(({i,z})=>`<button type="button" data-sz="${i}" aria-pressed="${on(z)}">${esc(z[0])}${z[0]===`${Math.round(z[1]*100)}×${Math.round(z[2]*100)}`?"":`<small>${Math.round(z[1]*100)}×${Math.round(z[2]*100)}</small>`}</button>`).join("")}</div></div>`};
const setSize=i=>{const it=ITEMS[SEL];if(!it)return;const z=J.sizesOf(it.k)[i];if(!z)return;if(!EDITS[cur().id]){ITEMS=clone(ITEMS);EDITS[cur().id]=ITEMS}const t=ITEMS[SEL],c=J.CAT[t.k];
  const f=J.faceOf(R.g,ITEMS,SEL),cx=t.x+t.w/2,cy=t.y+t.d/2,wm=J.isWM(t),thinX=wm&&t.w<t.d;
  if(wm){t.w=thinX?z[2]:z[1];t.d=thinX?z[1]:z[2]}else{t.w=f%2?z[2]:z[1];t.d=f%2?z[1]:z[2]}
  if(t.f==null&&!wm)t.f=f;t.x=cx-t.w/2;t.y=cy-t.d/2;
  t.name=t.k==="wall"?`벽 (${Math.round(z[1]*100)}cm)`:J.sizesOf(t.k).length>1||t.k==="rug"?`${c.n} (${z[0]})`:c.n;
  clampIt(t);if(wm){const r=J.wallSnap(R.g,ITEMS,SEL);if(r)Object.assign(t,r)}commit();say(`${c.n}${J.josa(c.n,"을","를")} ${z[0]}${J.josa(z[0],"으로","로")} 바꿨어요. (${Math.round(z[1]*100)}×${Math.round(z[2]*100)}cm)`)};
/* 색 (3D와 평면도에 반영) */
const COLS=[["기본",""],["원목","#B08358"],["밝은 원목","#D8BC94"],["월넛","#6B4A33"],["화이트","#F2EFEA"],["그레이","#9A9792"],["차콜","#3B3836"],["세이지","#8FA38C"],["네이비","#3D4A63"]];
const colChips=it=>(J.CAT[it.k]||{}).struct||it.k==="wtv"?"":`<div class="edrow"><span class="edl">색</span><div class="sws" role="group" aria-label="색 고르기">${COLS.map(([n,c])=>`<button type="button" data-col="${c}" aria-pressed="${(it.col||"")===c}" title="${n}" aria-label="${n}"${c?` style="--c:${c}"`:""}>${c?"":"기본"}</button>`).join("")}</div></div>`;
const setCol=c=>{if(!ITEMS[SEL])return;if(!EDITS[cur().id]){ITEMS=clone(ITEMS);EDITS[cur().id]=ITEMS}const t=ITEMS[SEL];if(c)t.col=c;else delete t.col;commit()};
/* 복사: 옆 빈자리에 같은 가구 하나 더 */
const dupSel=()=>{const it=ITEMS[SEL];if(!it)return;if(!EDITS[cur().id]){ITEMS=clone(ITEMS);EDITS[cur().id]=ITEMS}const n=Object.assign({},ITEMS[SEL]);
  const b=J.aabb(n),tries=[[b.w+.05,0],[0,b.d+.05],[-(b.w+.05),0],[0,-(b.d+.05)]];let ok=null;
  for(const [dx,dy] of tries){const t=Object.assign({},n,{x:n.x+dx,y:n.y+dy}),tb=J.aabb(t);if(tb.x<0||tb.y<0||tb.x+tb.w>R.g.W||tb.y+tb.d>R.g.D)continue;if(R.g.solid.some(z=>ovR(tb,z))||ITEMS.some(o=>!o.rug&&!J.isWM(o)&&J.ovlR(t,o)))continue;ok=t;break}
  if(!ok){const p=freeSpot(n.w,n.d);ok=Object.assign(n,p)}ITEMS.push(ok);SEL=ITEMS.length-1;if(J.isWM(ok)){const r=J.wallSnap(R.g,ITEMS,SEL);if(r)Object.assign(ok,r)}commit();const m=nm(ok.name);say(`${m}${J.josa(m,"을","를")} 하나 더 넣었어요.`)};
/* 자동 저장: 내 플랜이면 이 기기에 기억해 두고 다음에 '이어서 보기' */
const planParam=()=>{const p=cur(),view={i:p.id};if(EDITS[p.id])view.it=ITEMS.map(i=>[i.k,i.name,i.x,i.y,i.w,i.d,i.rug?1:0,i.onRug?1:0,i.tall?1:0,i.own?1:0,i.h?Math.round(i.h*100)/100:0,i.z!=null?Math.round(i.z*100)/100:-1,i.f!=null?i.f:-1,i.ang?Math.round(i.ang):0,i.col||""]);return J.encode(R.s,view)};
const lastSaved=()=>{try{const p=localStorage.getItem("jg_last");if(!p)return null;const t=+localStorage.getItem("jg_last_t"),d=t?new Date(t):null;return{p,t:d?`${d.getMonth()+1}월 ${d.getDate()}일`:""}}catch(x){return null}};
const resume=()=>{const l=lastSaved();if(!l)return;const d=J.decode(l.p);if(!d){say("저장된 플랜을 열지 못했어요.");return}S=d.s;writeForm();compute("resume",d.view)};
const autosave=()=>{if(!R||KIND==="ex")return;try{localStorage.setItem("jg_last",planParam());localStorage.setItem("jg_last_t",String(Date.now()))}catch(x){}};
// 돌린 가구는 감싸는 사각형 기준으로 방 안에 둠
const inRoom=(it,x,y)=>{const b=J.aabb(Object.assign({},it,{x,y}));return{x:Math.round((x+Math.min(Math.max(0,b.x),R.g.W-b.w)-b.x)*100)/100,y:Math.round((y+Math.min(Math.max(0,b.y),R.g.D-b.d)-b.y)*100)/100}};
const clampIt=it=>Object.assign(it,inRoom(it,it.x,it.y));
const canTurn=it=>!J.isWM(it)&&!(J.CAT[it.k]&&J.CAT[it.k].struct);
const turnTo=(i,A)=>{if(!EDITS[cur().id]){ITEMS=clone(ITEMS);EDITS[cur().id]=ITEMS}const it=ITEMS[i];if(!it)return;const r=J.rotTo(R.g,ITEMS,i,A);if(!canTurn(it))r.ang=0;Object.assign(it,r);if(!it.ang)delete it.ang;clampIt(it);commit()};
const rotSel=(d)=>{if(ITEMS[SEL])turnTo(SEL,J.angleOf(R.g,ITEMS,SEL)+(d||90))};

res.addEventListener("change",e=>{const t=e.target;if(t.dataset&&t.dataset.dim&&SEL>=0&&ITEMS[SEL]){if(!EDITS[cur().id]){ITEMS=clone(ITEMS);EDITS[cur().id]=ITEMS}const it=ITEMS[SEL],v=+t.value/100;if(!(v>0)&&t.dataset.dim!=="z"&&t.dataset.dim!=="a")return;
    if(t.dataset.dim==="h")it.h=Math.min(2.6,Math.max(.01,v));else if(t.dataset.dim==="z")it.z=Math.min(2.5,Math.max(0,+t.value/100||0));else if(t.dataset.dim==="a"){turnTo(SEL,+t.value||0);return}else{const cx=it.x+it.w/2,cy=it.y+it.d/2;it[t.dataset.dim]=Math.min(t.dataset.dim==="w"?R.g.W:R.g.D,Math.max(.05,v));it.x=cx-it.w/2;it.y=cy-it.d/2;clampIt(it);if(it.k==="wall")it.name=`벽 (${Math.round(Math.max(it.w,it.d)*100)}cm)`}
    commit()}});
res.addEventListener("input",e=>{if(e.target.id==="sunH"){SUN.hour=+e.target.value;const o=$("sunHo");if(o)o.textContent=hourTxt(SUN.hour);if(V3)V3.setSun(SUN.season,SUN.hour);const m=$("sunMsg");if(m)m.textContent=sunMsg()}});
/* 끌어서 옮기기·돌리기: 2D 평면이 보이면 늘 켜져 있음. 가구·손잡이 위에서만 화면 스크롤을 막고 빈 곳은 그대로 스크롤 */
const ed2=()=>VIEW!=="3d";
res.addEventListener("touchstart",e=>{if(ed2()&&e.target.closest&&e.target.closest(".planbox g.it,.planbox g.rh"))e.preventDefault()},{passive:false});
res.addEventListener("click",e=>{if(ed2()&&SEL>=0&&e.target.closest(".planbox")&&!e.target.closest("g.it,g.rh")){SEL=-1;renderPlan()}});
let drag=null;
const toM=(svg,e)=>{const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const p=pt.matrixTransform(svg.getScreenCTM().inverse());return{x:(p.x-(+svg.dataset.ml))/(+svg.dataset.u),y:(p.y-(+svg.dataset.mt))/(+svg.dataset.u)}};
const live3D=(i,x,y,ang)=>{if(VIEW!=="both"||!V3)return;const t=ITEMS.slice();t[i]=Object.assign({},ITEMS[i],{x,y});const it=t[i];V3.place(i,x+it.w/2,y+it.d/2,ang!=null?ang:J.angleOf(R.g,t,i))};
res.addEventListener("pointerdown",e=>{if(!ed2())return;const h=e.target.closest(".planbox g.rh");
  if(h){const svg=h.ownerSVGElement,i=+h.dataset.rh,it=ITEMS[i];if(!it)return;e.preventDefault();const cx=it.x+it.w/2,cy=it.y+it.d/2,p=toM(svg,e),U=+svg.dataset.u;
    drag={rot:1,i,svg,h,g:svg.querySelector(`g.it[data-i="${i}"]`),cx,cy,px:+svg.dataset.ml+cx*U,py:+svg.dataset.mt+cy*U,a0:J.angleOf(R.g,ITEMS,i),ang0:it.ang||0,s0:Math.atan2(p.y-cy,p.x-cx)*180/Math.PI,id:e.pointerId,moved:false};
    svg.classList.add("turning");try{svg.setPointerCapture(e.pointerId)}catch(x){}return}
  const g=e.target.closest(".planbox g.it");if(!g)return;const svg=g.ownerSVGElement,i=+g.dataset.i;e.preventDefault();
  SEL=i;res.querySelectorAll(".planbox g.it").forEach(x=>x.classList.toggle("sel",x===g));if(VIEW==="both"&&V3)V3.select(i);
  drag={i,g,svg,p0:toM(svg,e),x0:ITEMS[i].x,y0:ITEMS[i].y,moved:false,id:e.pointerId};svg.classList.add("dragging");try{svg.setPointerCapture(e.pointerId)}catch(x){}});
res.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id)return;const p=toM(drag.svg,e),it=ITEMS[drag.i],U=+drag.svg.dataset.u;
  if(drag.rot){let A=drag.a0+Math.atan2(p.y-drag.cy,p.x-drag.cx)*180/Math.PI-drag.s0;A=Math.round(A/5)*5;const m=Math.round(A/90)*90;if(Math.abs(A-m)<=7)A=m;A=((A%360)+360)%360;
    const dA=((A-drag.a0+540)%360)-180;drag.A=A;drag.moved=dA!==0;const rt=`rotate(${dA.toFixed(1)} ${drag.px.toFixed(1)} ${drag.py.toFixed(1)})`;
    if(drag.g)drag.g.setAttribute("transform",rt);drag.h.setAttribute("transform",`rotate(${(drag.ang0+dA).toFixed(1)} ${drag.px.toFixed(1)} ${drag.py.toFixed(1)})`);
    const ai=res.querySelector('[data-dim="a"]');if(ai)ai.value=Math.round(A);if(VIEW==="both"&&V3)V3.place(drag.i,drag.cx,drag.cy,A);return}
  let nx=Math.round((drag.x0+p.x-drag.p0.x)*20)/20,ny=Math.round((drag.y0+p.y-drag.p0.y)*20)/20;({x:nx,y:ny}=inRoom(it,nx,ny));
  const sn=J.edgeSnap(R.g,ITEMS,drag.i,nx,ny,J.isWM(it)?.25:.12);nx=sn.x;ny=sn.y;drag.g.classList.toggle("snap",sn.sx||sn.sy);
  if(Math.abs(nx-drag.x0)+Math.abs(ny-drag.y0)>.001)drag.moved=true;drag.nx=nx;drag.ny=ny;drag.g.setAttribute("transform",`translate(${((nx-drag.x0)*U).toFixed(1)} ${((ny-drag.y0)*U).toFixed(1)})`);live3D(drag.i,nx,ny);
  const dm=drag.svg.querySelector("g.dims");if(dm){const t=ITEMS.slice();t[drag.i]=Object.assign({},it,{x:nx,y:ny});dm.innerHTML=J.dimsSvg(R.g,t,drag.i,+drag.svg.dataset.ml,+drag.svg.dataset.mt,U)}});
const endDrag=e=>{if(!drag||(e&&e.pointerId!==drag.id))return;const d=drag;drag=null;d.svg.classList.remove("dragging","turning");
  if(d.rot){if(d.moved){SEL=d.i;turnTo(d.i,d.A);const n=nm(ITEMS[d.i].name);say(`${n}${J.josa(n,"을","를")} ${Math.round(d.A)}°로 돌렸어요.`)}else renderPlan();return}
  if(d.moved){if(!EDITS[cur().id]){ITEMS=clone(ITEMS);EDITS[cur().id]=ITEMS}const it=ITEMS[d.i];it.x=d.nx;it.y=d.ny;if(J.isWM(it)){const r=J.wallSnap(R.g,ITEMS,d.i);if(r)Object.assign(it,r)}commit()}else renderPlan();
  const pb=res.querySelector(".planbox");if(pb&&e&&e.pointerType!=="touch")pb.focus({preventScroll:true})};
res.addEventListener("pointerup",endDrag);res.addEventListener("pointercancel",endDrag);
document.addEventListener("keydown",e=>{if(!R||!(e.ctrlKey||e.metaKey)||e.altKey)return;const tg=e.target;if(tg&&(/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)||tg.isContentEditable))return;if(!res.contains(tg)&&tg!==document.body)return;
  const k=e.key.toLowerCase();if(k==="z"){e.preventDefault();histGo(e.shiftKey?1:-1)}else if(k==="y"){e.preventDefault();histGo(1)}else if(k==="d"&&ed2()&&SEL>=0){e.preventDefault();dupSel()}});
res.addEventListener("keydown",e=>{if(!ed2()||!e.target.closest(".planbox"))return;
  if(e.key==="Tab")return;
  if(SEL<0&&/^Arrow/.test(e.key)){SEL=0;e.preventDefault();renderPlan();return}
  const it=ITEMS[SEL];if(!it)return;const st=e.shiftKey?.25:.05;
  if(e.key==="ArrowLeft")it.x-=st;else if(e.key==="ArrowRight")it.x+=st;else if(e.key==="ArrowUp")it.y-=st;else if(e.key==="ArrowDown")it.y+=st;
  else if(e.key==="r"||e.key==="R"||e.key==="["||e.key==="]"){e.preventDefault();if(e.key==="["||e.key==="]"){if(canTurn(it))rotSel(e.key==="]"?15:-15)}else if(!J.isWM(it))rotSel(e.shiftKey?-90:90);res.querySelector(".planbox").focus();return}
  else if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();ITEMS.splice(SEL,1);SEL=-1;commit();res.querySelector(".planbox").focus();return}
  else if(e.key==="Escape"){SEL=-1;renderPlan();res.querySelector(".planbox").focus();return}
  else if(e.key==="n"||e.key==="N"){SEL=(SEL+1)%ITEMS.length;renderPlan();res.querySelector(".planbox").focus();return}
  else return;
  e.preventDefault();clampIt(it);commit();res.querySelector(".planbox").focus()});

/* 공유·저장 */
const shareUrl=()=>location.origin+"/planner/?p="+planParam();
const say=t=>{const m=$("actMsg");if(m)m.textContent=t};
const share=()=>{const u=shareUrl(),title="내 방 가구 배치 플랜 · 집공부";
  if(navigator.share&&matchMedia("(pointer: coarse)").matches){navigator.share({title,text:"집공부 인테리어 플래너로 만든 내 방 배치예요.",url:u}).catch(()=>{});return}
  (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>say("링크를 복사했어요. 카톡이나 메시지에 붙여넣으면 같은 플랜이 열려요.")).catch(()=>{say("이 주소를 복사해 보내세요: "+u)})};
const saveImg=()=>{
  if(VIEW==="3d"&&V3){const a=document.createElement("a");a.href=V3.snapshot();a.download=`jipgongbu-${R.s.room}-3d.png`;document.body.appendChild(a);a.click();a.remove();say("3D 화면을 이미지로 저장했어요.");return}
  const plan=J.planSvg(R.g,ITEMS,{}),vb=plan.match(/viewBox="0 0 (\d+) (\d+)"/),pw=+vb[1],ph=+vb[2],W=1080,iw=1000,ih=Math.round(ph*iw/pw);
  const s=R.s,dg=R.diag,rows=Math.ceil(ITEMS.length/2),H=200+ih+30+rows*40+110;
  const leg=ITEMS.map((it,i)=>`<text x="${60+(i%2)*500}" y="${200+ih+60+Math.floor(i/2)*40}" font-size="24" fill="#2B2622"><tspan font-weight="700">${letter(i)}</tspan>  ${esc(it.name)} ${Math.round(it.w*100)}×${Math.round(it.d*100)}</text>`).join("");
  const pal=R.pal.map((p,i)=>`<rect x="${780+i*90}" y="60" width="74" height="74" rx="10" fill="${p[1]}" stroke="#E4D9C9"/>`).join("");
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FAF8F4"/><g font-family="Apple SD Gothic Neo, Malgun Gothic, Noto Sans KR, sans-serif">
   <text x="40" y="82" font-size="40" font-weight="700" fill="#5E4130">${esc(s.room)} ${Math.round(s.W*100)}×${Math.round(s.D*100)}cm 배치 플랜</text>
   <text x="40" y="128" font-size="24" fill="#6F6459">${esc(cur().label)} · ${esc(s.style)}${dg.score!=null?` · 진단 ${dg.score}점`:""}</text>${pal}
   ${plan.replace("<svg ",`<svg x="40" y="170" width="${iw}" height="${ih}" `)}${leg}
   <text x="40" y="${H-40}" font-size="22" fill="#8F5F33">jipgongbu.co.kr/planner · 집공부 인테리어 플래너</text></g></svg>`;
  const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=W;c.height=H;c.getContext("2d").drawImage(img,0,0);c.toBlob(b=>{if(!b){say("이미지를 만들지 못했어요.");return}const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=`jipgongbu-${s.room}-plan.png`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);say("이미지를 저장했어요.")},"image/png")};
  img.onerror=()=>say("이미지를 만들지 못했어요. PDF 저장을 써 보세요.");img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)};

/* 계산 */
const compute=(kind,view,st)=>{KIND=kind;go.disabled=true;busy.classList.add("on");if(kind!=="ex")msg.textContent="배치안을 계산하고 있어요…";
  setTimeout(()=>{try{
    R=J.run(st||S,CATG);if(!st)S=R.s;V=0;delete p3dBox.dataset.built;ADDOPEN=false;EDITS={};EDIT=VIEW!=="3d";SEL=-1;
    if(view){const vi=R.plans.findIndex(p=>p.id===view.i);if(vi>=0)V=vi;if(Array.isArray(view.it)){const its=view.it.filter(a=>Array.isArray(a)&&J.CAT[a[0]]).map(a=>Object.assign({k:a[0],name:String(a[1]).slice(0,30),x:+a[2]||0,y:+a[3]||0,w:Math.max(.05,+a[4]||.5),d:Math.max(.05,+a[5]||.5),rug:!!a[6],onRug:!!a[7],tall:!!a[8],own:!!a[9]},+a[10]>0?{h:Math.min(2.6,+a[10])}:{},a[11]!=null&&+a[11]>=0?{z:Math.min(2.5,+a[11])}:{},[0,1,2,3].includes(+a[12])&&a[12]!==""?{f:+a[12]}:{},Math.abs(+a[13])>0&&Math.abs(+a[13])<=45?{ang:+a[13]}:{},/^#[0-9a-fA-F]{6}$/.test(a[14]||"")?{col:a[14]}:{}));if(its.length)EDITS[cur().id]=its}}
    ITEMS=EDITS[cur().id]||clone(cur().items);histReset();render();autosave();
    msg.textContent=kind==="ex"?"":kind==="share"?"공유받은 플랜을 열었어요.":kind==="resume"?"지난번에 만들던 플랜을 이어서 열었어요.":kind==="pre"?"넘어온 조건으로 만든 플랜이에요. 창·문 위치와 크기를 내 방에 맞게 바꾸고 다시 눌러 보세요.":`완성! ${wide.matches?"오른쪽":"아래"}에서 결과를 확인하세요.`;
    if(kind==="mine"&&!wide.matches)res.scrollIntoView({block:"start",behavior:rm.matches?"instant":"smooth"});
  }catch(err){msg.textContent="계산 중 문제가 생겼어요. 조건을 바꿔 다시 눌러 주세요.";if(window.console)console.error(err)}
  finally{go.disabled=false;busy.classList.remove("on")}},20)};
form.addEventListener("submit",e=>{e.preventDefault();readSize();compute("mine")});

/* 시작: 공유 주소(?p=) → 그대로 열기, 예전 주소(?room=&size=&style=) → 미리 채우기, 아니면 예시 */
const start=()=>{let kind="ex",view=null;
  try{const q=new URLSearchParams(location.search);
    if(q.get("p")){const d=J.decode(q.get("p"));if(d){S=d.s;view=d.view;kind="share"}}
    else if(q.get("room")||q.get("size")||q.get("style")||q.get("budget")){const room=J.ROOMF[q.get("room")]?q.get("room"):"원룸";S=J.defaults(room);
      const sz=parseFloat(q.get("size"));if(sz>0&&sz<=40){const wd=J.pyToWD(sz,J.ROOMS[room].ratio);S.W=wd[0];S.D=wd[1]}
      const st=q.get("style");if(st){const f=J.STYLES.find(x=>x===st||x.startsWith(st));if(f)S.style=f}
      const b=q.get("budget");if(b){const i=J.BUDGET.findIndex(x=>x===b||x.startsWith(b));if(i>=0)S.budget=i}
      kind="pre"}
    else{try{const t=localStorage.getItem("jg-taste");if(t&&J.STYLES.includes(t))S.style=t}catch(x){}}
  }catch(x){}
  writeForm();
  if(kind==="ex")compute("ex",null,Object.assign({},S,{ans:SAMPLE_ANS,dir:"남",fl:"mid",ops:S.ops.concat([{k:"out",side:"left",seg:1},{k:"ac",side:"top",seg:3}])}));
  else compute(kind,view)};
const ready=fetch("/assets/products.json").then(r=>r.ok?r.json():null).catch(()=>null);
Promise.race([ready,new Promise(r=>setTimeout(()=>r(null),2500))]).then(j=>{CATG=j;start();if(!j)ready.then(j2=>{if(j2&&R){CATG=j2;R.shop=J.shop(R.s,R.list,CATG);render()}})});
})();
