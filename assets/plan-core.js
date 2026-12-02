/* plan-core.js — 집공부 인테리어 플래너 계산 엔진
   화면(DOM)을 건드리지 않아서 브라우저(planner.js)와 Node(_build/plan_pages.js, 평수별 예시 페이지) 둘 다에서 돈다.
   실무 기준 수치는 STD 한 곳에 모아 둠: 숫자를 바꾸면 경고·점수·예시 페이지가 같이 바뀐다. */
(function(G){
"use strict";
const STD={
  pass:.6,       // 주 통로 최소 폭(m). 사람이 몸을 틀지 않고 지나가는 폭
  passTight:.45, // 이보다 좁으면 '심각'
  gap:.05,       // 외벽에서 가구를 띄우는 최소 간격(m), 곰팡이 예방
  occWarn:.4,    // 가구가 바닥을 차지하는 비율(러그 제외): 이 이상이면 답답해 보이기 시작
  occBad:.5,     // 이 이상이면 동선이 막히기 시작
  outletFar:1.5, // 전기 쓰는 가구와 가장 가까운 콘센트 거리(m)
  boil:.6,       // 보일러·분배기 앞에 비워 둘 깊이(m)
  acBed:1.0,     // 벽걸이 에어컨과 침대 사이 최소 거리(m)
  winBand:.7,    // 창 앞에서 키 큰 가구를 피할 깊이(m)
  tile:1.0,      // 현관 신발 벗는 자리 깊이(m)
  bedSide:.5     // 둘이 쓰는 침대 양옆 최소 폭(m)
};
const SIDES=["top","right","bottom","left"],SEG=4;
const ovl=(a,b)=>a.x<b.x+b.w-1e-6&&b.x<a.x+a.w-1e-6&&a.y<b.y+b.d-1e-6&&b.y<a.y+a.d-1e-6;
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=(n,d)=>Number(n).toLocaleString("ko-KR",{maximumFractionDigits:d||0});
const josa=(w,a,b)=>{const c=String(w).replace(/\s*\(.*\)$/,"").replace(/[^가-힣]/g,"").slice(-1),j=c?(c.charCodeAt(0)-0xAC00)%28:0;return j&&!(a==="으로"&&j===8)?a:b};
const won=n=>fmt(Math.round(n/100)*100)+"원";
const mixW=(hex,t)=>{const n=parseInt(String(hex).slice(1),16);if(!(n>=0))return"#F1E6D6";const f=v=>Math.round(v+(255-v)*t);return"#"+[n>>16&255,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,"0")).join("")};

/* 가구: n 이름, sz [크기 이름, 가로, 깊이](m), h 높이(입체 보기), tall 창 앞을 막는 키 큰 가구,
   store 수납 길이 계수, acc 앞에 사람이 서야 하는 가구, elec 콘센트가 필요한 가구, pr 예산별 가격대 */
const CAT={
 bed:{n:"침대",sz:[["싱글",1.0,2.0],["슈퍼싱글",1.1,2.0],["퀸",1.5,2.0],["킹",1.6,2.0]],h:.45,pl:"bed",acc:1,pr:["6~15만원","15~35만원","35~80만원"],pn:"침대 프레임"},
 desk:{n:"책상",sz:[["100cm",1.0,.6],["120cm",1.2,.6],["140cm",1.4,.7],["160cm",1.6,.8]],h:.74,pl:"desk",acc:1,elec:1,pr:["4~10만원","10~25만원","25~60만원"]},
 ldesk:{n:"ㄱ자 책상",sz:[["140×140",1.4,1.4],["160×140",1.6,1.4]],h:.74,pl:"corner",acc:1,elec:1,pr:["10~20만원","20~40만원","40~80만원"]},
 ochair:{n:"사무용 의자",sz:[["60cm",.6,.6]],h:.95,pl:"deskchair",pr:["4~10만원","10~25만원","25~60만원"]},
 wardrobe:{n:"옷장",sz:[["80cm",.8,.6],["120cm",1.2,.6],["180cm",1.8,.6],["240cm",2.4,.6]],h:2.0,tall:1,store:1,acc:1,pl:"wall",walls:["bottom","left","right","top"],ord:"end",pr:["10~25만원","25~50만원","50~120만원"]},
 hanger:{n:"행거",sz:[["80cm",.8,.45],["120cm",1.2,.45]],h:1.6,tall:1,store:.8,acc:1,pl:"wall",walls:["left","right","bottom"],ord:"end",pr:["1~3만원","3~8만원","8~20만원"]},
 drawer:{n:"서랍장",sz:[["80cm",.8,.45],["120cm",1.2,.45]],h:.9,store:.6,acc:1,pl:"wall",walls:["right","left","bottom","top"],ord:"mid",pr:["3~8만원","8~20만원","20~50만원"]},
 shelf:{n:"수납 선반",sz:[["60cm",.6,.35],["80cm",.8,.35]],h:1.5,tall:1,store:.5,acc:1,pl:"wall",walls:["left","right","bottom"],ord:"start",pr:["2~6만원","6~15만원","15~35만원"]},
 bookcase:{n:"책장",sz:[["80cm",.8,.3],["120cm",1.2,.3]],h:1.8,tall:1,store:.5,acc:1,pl:"wall",walls:["right","left","bottom","top"],ord:"start",pr:["3~8만원","8~20만원","20~50만원"]},
 cabinet:{n:"거실장",sz:[["120cm",1.2,.4],["160cm",1.6,.4]],h:.5,store:.5,acc:1,pl:"wall",walls:["bottom","left","right"],ord:"mid",pr:["5~15만원","15~35만원","35~80만원"]},
 sofa:{n:"소파",sz:[["2인",1.6,.85],["3인",2.1,.9],["4인",2.6,.95]],h:.8,acc:1,pl:"sofa",pr:["15~35만원","35~80만원","80~200만원"]},
 sofabed:{n:"소파베드",sz:[["2인",1.8,.9]],h:.8,acc:1,pl:"sofa",pr:["12~25만원","25~50만원","50~100만원"]},
 sofa1:{n:"1인 소파",sz:[["75cm",.75,.75]],h:.8,acc:1,pl:"corner",pr:["3~8만원","8~20만원","20~50만원"]},
 armchair:{n:"암체어",sz:[["80cm",.8,.8]],h:.8,acc:1,pl:"corner",pr:["5~12만원","12~30만원","30~80만원"]},
 tv:{n:"TV장",sz:[["100cm",1.0,.4],["120cm",1.2,.45],["160cm",1.6,.45],["180cm",1.8,.45]],h:.45,tall:1,store:.3,elec:1,pl:"tv",pr:["4~10만원","10~25만원","25~60만원"]},
 coffee:{n:"커피 테이블",sz:[["90cm",.9,.5],["120cm",1.2,.6]],h:.4,pl:"front",pr:["2~6만원","6~15만원","15~40만원"]},
 lowtable:{n:"좌식 테이블",sz:[["80cm",.8,.6]],h:.35,pl:"front",pr:["1~3만원","3~8만원","8~20만원"]},
 side:{n:"사이드 테이블",sz:[["45cm",.45,.45]],h:.5,pl:"side",pr:["1~3만원","3~8만원","8~20만원"]},
 dining:{n:"식탁",sz:[["2인",.8,.7],["4인",1.2,.8],["6인",1.6,.9]],h:.74,acc:1,pl:"dining",pr:["5~12만원","12~30만원","30~80만원"]},
 mirror:{n:"전신 거울",sz:[["50cm",.5,.1]],h:1.6,tall:1,pl:"wall",walls:["left","right","bottom","top"],ord:"end",pr:["1~3만원","3~8만원","8~20만원"]},
 vanity:{n:"화장대",sz:[["80cm",.8,.45],["100cm",1.0,.45]],h:.75,store:.2,acc:1,elec:1,pl:"wall",walls:["left","right","bottom","top"],ord:"start",pr:["5~12만원","12~25만원","25~60만원"]},
 night:{n:"협탁",sz:[["1개",.45,.4],["2개",.45,.4]],h:.5,store:.15,pl:"night",pr:["2~5만원","5~12만원","12~30만원"]},
 bench:{n:"침대 벤치",sz:[["100cm",1.0,.4]],h:.45,pl:"bench",pr:["3~8만원","8~20만원","20~40만원"]},
 plant:{n:"대형 화분",sz:[["50cm",.5,.5]],h:1.2,pl:"small",pr:["1~3만원","3~8만원","8~20만원"]},
 lamp:{n:"스탠드 조명",sz:[["40cm",.4,.4]],h:1.5,pl:"small",pr:["2~5만원","5~12만원","12~30만원"]},
 rug:{n:"러그",sz:[["자동",0,0]],h:.01,pl:"rug",pr:["3~8만원","8~20만원","20~50만원"]},
 // 아래는 자동 배치에는 안 쓰고 '가구 추가'로만 넣는 것
 fridge:{n:"냉장고",sz:[["1도어",.6,.65],["양문형",.9,.75]],h:1.8,tall:1,elec:1,acc:1,pl:"none",pr:["30~60만원","60~120만원","120~250만원"]},
 washer:{n:"세탁기",sz:[["드럼",.6,.65]],h:.85,elec:1,acc:1,pl:"none",pr:["30~60만원","60~100만원","100~200만원"]},
 dchair:{n:"의자",sz:[["45cm",.45,.45]],h:.85,pl:"none",pr:["2~5만원","5~12만원","12~30만원"]},
 bunk:{n:"2층 침대",sz:[["싱글",1.05,2.05]],h:1.6,tall:1,acc:1,pl:"none",pr:["20~40만원","40~70만원","70~120만원"]},
 mattress:{n:"바닥 매트리스",sz:[["싱글",1.0,2.0],["퀸",1.5,2.0]],h:.2,acc:1,pl:"none",pr:["5~15만원","15~35만원","35~80만원"]},
 tallcab:{n:"키큰 수납장",sz:[["60cm",.6,.4],["80cm",.8,.4]],h:1.8,tall:1,store:.6,acc:1,pl:"none",pr:["5~12만원","12~25만원","25~50만원"]},
 recliner:{n:"리클라이너",sz:[["1인",.85,.95]],h:1.0,acc:1,pl:"none",pr:["15~30만원","30~60만원","60~150만원"]},
 beanbag:{n:"빈백",sz:[["80cm",.8,.8]],h:.6,pl:"none",pr:["3~6만원","6~15만원","15~30만원"]},
 stool:{n:"스툴·오토만",sz:[["40cm",.4,.4]],h:.45,pl:"none",pr:["1~3만원","3~8만원","8~20만원"]},
 display:{n:"장식장",sz:[["80cm",.8,.4]],h:1.6,tall:1,store:.3,acc:1,pl:"none",pr:["8~15만원","15~35만원","35~80만원"]},
 piano:{n:"디지털 피아노",sz:[["88건반",1.4,.45]],h:.85,acc:1,elec:1,pl:"none",pr:["40~70만원","70~120만원","120~250만원"]},
 console:{n:"콘솔 테이블",sz:[["100cm",1.0,.35]],h:.8,pl:"none",pr:["4~10만원","10~25만원","25~50만원"]},
 mdrawer:{n:"이동식 서랍",sz:[["40cm",.4,.5]],h:.6,store:.1,pl:"none",pr:["2~4만원","4~8만원","8~20만원"]},
 gchair:{n:"게이밍 의자",sz:[["70cm",.7,.7]],h:1.3,pl:"none",pr:["10~20만원","20~40만원","40~80만원"]},
 island:{n:"아일랜드·홈바",sz:[["120cm",1.2,.6]],h:.9,store:.3,acc:1,pl:"none",pr:["15~30만원","30~60만원","60~120만원"]},
 range:{n:"렌지대",sz:[["60cm",.6,.45],["80cm",.8,.45]],h:1.6,tall:1,store:.2,elec:1,acc:1,pl:"none",pr:["4~8만원","8~15만원","15~30만원"]},
 kimchi:{n:"김치냉장고",sz:[["스탠드형",.7,.8]],h:1.8,tall:1,elec:1,acc:1,pl:"none",pr:["60~100만원","100~180만원","180~300만원"]},
 dryer:{n:"건조기",sz:[["60cm",.6,.65]],h:.85,elec:1,acc:1,pl:"none",pr:["60~100만원","100~150만원","150~250만원"]},
 airp:{n:"공기청정기",sz:[["35cm",.35,.35]],h:.7,elec:1,pl:"none",pr:["10~20만원","20~40만원","40~80만원"]},
 standac:{n:"스탠드 에어컨",sz:[["40cm",.4,.35]],h:1.8,tall:1,elec:1,pl:"none",pr:["80~150만원","150~250만원","250~400만원"]},
 dehum:{n:"제습기",sz:[["35cm",.35,.3]],h:.6,elec:1,pl:"none",pr:["15~25만원","25~40만원","40~70만원"]},
 rack:{n:"빨래 건조대",sz:[["펼친 상태",1.6,.6]],h:1.0,pl:"none",pr:["2~4만원","4~8만원","8~15만원"]},
 shoe:{n:"신발장",sz:[["80cm",.8,.35],["120cm",1.2,.35]],h:1.1,store:.4,acc:1,pl:"none",pr:["4~10만원","10~25만원","25~50만원"]},
 cattower:{n:"캣타워",sz:[["50cm",.5,.5]],h:1.5,tall:1,pl:"none",pr:["3~8만원","8~20만원","20~40만원"]},
 petbed:{n:"반려동물 방석",sz:[["60cm",.6,.5]],h:.15,pl:"none",pr:["1~3만원","3~6만원","6~15만원"]},
 treadmill:{n:"러닝머신",sz:[["접이식",.75,1.6]],h:1.3,elec:1,acc:1,pl:"none",pr:["30~60만원","60~120만원","120~250만원"]},
 bike:{n:"실내 자전거",sz:[["50cm",.5,1.0]],h:1.2,acc:1,pl:"none",pr:["10~20만원","20~50만원","50~150만원"]},
 yogamat:{n:"요가 매트",sz:[["61×183",.61,1.83]],h:.01,flat:1,pl:"none",pr:["1~3만원","3~6만원","6~12만원"]},
 smallplant:{n:"작은 화분",sz:[["30cm",.3,.3]],h:.5,pl:"none",pr:["1~2만원","2~5만원","5~10만원"]},
 // 벽에 거는 것: wm = 바닥에서 아래쪽 끝까지 높이(m). 바닥을 차지하지 않고 통로 계산에서도 빠짐
 wtv:{n:"벽걸이 TV",sz:[["55인치",1.25,.06],["65인치",1.45,.06]],h:.72,wm:.7,elec:1,pl:"none",pr:["40~80만원","80~150만원","150~300만원"]},
 wshelf:{n:"벽 선반",sz:[["60cm",.6,.2],["90cm",.9,.2]],h:.25,wm:1.4,store:.15,pl:"none",pr:["1~3만원","3~6만원","6~15만원"]},
 wcab:{n:"벽 수납장",sz:[["80cm",.8,.32]],h:.6,wm:1.5,store:.3,pl:"none",pr:["4~8만원","8~15만원","15~30만원"]},
 frame:{n:"액자",sz:[["50cm",.5,.04],["80cm",.8,.04]],h:.6,wm:1.25,pl:"none",pr:["1~3만원","3~6만원","6~15만원"]},
 wmirror:{n:"벽걸이 거울",sz:[["50cm",.5,.04]],h:.7,wm:1.1,pl:"none",pr:["1~3만원","3~6만원","6~15만원"]},
 clock:{n:"벽시계",sz:[["30cm",.3,.05]],h:.3,wm:1.9,pl:"none",pr:["1~2만원","2~5만원","5~12만원"]},
 wlamp:{n:"벽 조명",sz:[["20cm",.2,.15]],h:.25,wm:1.7,elec:1,pl:"none",pr:["2~4만원","4~8만원","8~20만원"]},
 hook:{n:"벽 행거·후크",sz:[["60cm",.6,.25]],h:.3,wm:1.6,store:.1,pl:"none",pr:["1~2만원","2~4만원","4~8만원"]},
 wall:{n:"벽",sz:[["1m",1.0,.1],["1.5m",1.5,.1],["2m",2.0,.1],["3m",3.0,.1]],h:2.4,tall:1,struct:1,pl:"none",pr:["-","-","-"]},
 custom:{n:"직접 입력",sz:[["직접",.6,.4]],h:.8,pl:"none",pr:["-","-","-"]}};
// 편집할 때 고를 수 있는 크기를 더한 것(질문 폼·자동 배치에는 안 씀). 침대: 더블 140, 슈퍼킹 180(×200cm)
const PS={bed:[["더블",1.4,2.0],["슈퍼킹",1.8,2.0]],mattress:[["슈퍼싱글",1.1,2.0],["킹",1.6,2.0]],desk:[["80cm",.8,.5],["180cm",1.8,.8]],
 hanger:[["150cm",1.5,.45]],drawer:[["60cm",.6,.45]],shelf:[["120cm",1.2,.35]],bookcase:[["60cm",.6,.3]],cabinet:[["200cm",2.0,.4]],
 coffee:[["원형 70cm",.7,.7]],lowtable:[["100cm",1.0,.6],["120cm",1.2,.7]],mirror:[["80cm",.8,.1]],fridge:[["4도어",.91,.92]],
 wtv:[["43인치",.97,.06],["75인치",1.68,.06],["85인치",1.9,.06]],frame:[["30cm",.3,.03],["100cm",1.0,.04]],wshelf:[["120cm",1.2,.2]],
 rug:[["120×170",1.2,1.7],["140×200",1.4,2.0],["160×230",1.6,2.3],["200×300",2.0,3.0]]};
for(const k in PS)CAT[k].ps=PS[k];
const sizesOf=k=>{const c=CAT[k];return c?c.sz.filter(z=>z[1]>0).concat(c.ps||[]):[]};

/* 방 종류별 가구 선택지(def: 기본 선택과 크기 번호) */
const ROOMF={
 "원룸":{opts:["bed","desk","ochair","hanger","wardrobe","drawer","shelf","dining","lowtable","sofa1","tv","mirror","night","lamp","rug"],def:{bed:1,desk:1,ochair:0,hanger:1,shelf:1,rug:0}},
 "침실":{opts:["bed","night","wardrobe","drawer","vanity","mirror","bench","armchair","shelf","desk","lamp","plant","rug"],def:{bed:2,night:1,wardrobe:2,drawer:0,lamp:0,rug:0}},
 "거실":{opts:["sofa","tv","coffee","side","armchair","cabinet","bookcase","dining","plant","lamp","rug"],def:{sofa:1,tv:2,coffee:0,side:0,plant:0,rug:0}},
 "작업방":{opts:["desk","ldesk","ochair","bookcase","drawer","sofabed","sofa1","shelf","lamp","plant","rug"],def:{desk:2,ochair:0,bookcase:1,drawer:0,sofa1:0,lamp:0,rug:0}}};

/* 방 종류별 기본 구조: 벽마다 4칸으로 나눠 창·문·주방 등을 칸 번호로 둔다 */
const ROOMS={
 "원룸":{py:6,ratio:1.55,dtype:"out",dlabel:"현관문",ops:[["win","top",1],["win","top",2],["door","bottom",0],["kit","bottom",1],["kit","bottom",2]]},
 "침실":{py:3.5,ratio:1.15,dtype:"in",dlabel:"방문",ops:[["win","top",1],["win","top",2],["door","bottom",3]]},
 "거실":{py:6,ratio:1.25,dtype:"open",dlabel:"주방·현관 쪽",ops:[["win","top",0],["win","top",1],["win","top",2],["win","top",3],["door","bottom",0]]},
 "작업방":{py:3,ratio:1.1,dtype:"in",dlabel:"방문",ops:[["win","left",1],["win","left",2],["door","bottom",3]]}};
const TOOLS=[["win","창"],["door","문"],["kit","주방"],["closet","붙박이장"],["bath","화장실"],["balc","베란다"],["ac","에어컨"],["out","콘센트"],["boil","보일러·분배기"]];

const PAL={"미니멀":[["퓨어 화이트","#F4F4F1","벽·큰 가구 · 60%"],["라이트 그레이","#C9C9C4","패브릭·러그 · 30%"],["차콜","#3A3A3A","조명·소품 · 10%"]],
 "북유럽 내추럴":[["웜 화이트","#F1ECE3","벽·침구 · 60%"],["오크 우드","#B98A5A","가구·러그 · 30%"],["세이지 그린","#7E9A82","쿠션·화분 · 10%"]],
 "모던 블랙&화이트":[["오프 화이트","#F5F5F3","벽·침구 · 60%"],["블랙","#1F1F1F","가구 프레임·조명 · 30%"],["브러시드 골드","#B08D57","액자·소품 · 10%"]],
 "빈티지":[["크림 베이지","#E8DCC6","벽·침구 · 60%"],["월넛","#6B4A33","가구 · 30%"],["버건디","#7A2E2E","쿠션·패브릭 · 10%"]],
 "호텔식":[["그레이지","#D9D2C7","벽·침구 · 60%"],["토프","#8C7B6B","헤드보드·커튼 · 30%"],["브론즈","#9C7A4B","조명·소품 · 10%"]]};
const STYLES=Object.keys(PAL);
const DSC={"미니멀":{rug:"라이트 그레이 단색 러그",lamp:"화이트 무광 스탠드",cur:"화이트 린넨 커튼",shelf:"화이트 수납장",deco:"차콜 포인트 소품"},
 "북유럽 내추럴":{rug:"아이보리·베이지 러그",lamp:"원목 다리 스탠드",cur:"아이보리 린넨 커튼",shelf:"원목 오픈 선반",deco:"세이지 그린 쿠션·화분"},
 "모던 블랙&화이트":{rug:"차콜 단색 러그",lamp:"블랙 메탈 스탠드",cur:"화이트 암막 커튼",shelf:"블랙 철제 선반",deco:"골드 포인트 소품(액자·트레이)"},
 "빈티지":{rug:"패턴 있는 빈티지 러그",lamp:"황동 스탠드",cur:"베이지 코튼 커튼",shelf:"월넛 톤 원목 선반",deco:"버건디 쿠션·패브릭 포인트"},
 "호텔식":{rug:"토프 단색 숏파일 러그",lamp:"패브릭 갓 스탠드",cur:"그레이지 암막 커튼",shelf:"토프 톤 수납장",deco:"브론즈 톤 조명·소품"}};
const BUDGET=["30만원 이하","30~100만원","100만원 이상"],BCAP=[300000,1000000,0];
const DIRS=["남","동","서","북"],FLOORS=[["base","반지하"],["low","1~2층"],["mid","3층 이상"]];

/* 지금 방 상태 질문: a 항목, s 심각도(그래요일 때), buy 해결 소품 종류 */
const QS=[
 {id:"floor",a:"store",s:3,q:"바닥에 물건이 자주 쌓여 있어요",t:"바닥에 물건이 쌓여요",why:"수납 자리가 모자라거나, 자주 쓰는 물건의 자리가 손 닿는 곳에 없을 때 생겨요.",free:"바닥 물건을 '매일 씀·가끔 씀·안 씀'으로 나누고, 안 쓰는 것은 상자 하나에 모아 침대 밑이나 옷장 위로 올려요.",buy:"store"},
 {id:"clothes",a:"store",s:2,q:"옷이 의자나 침대 위에 걸쳐 있을 때가 많아요",t:"옷이 의자 위에 쌓여요",why:"한 번 입은 옷을 잠깐 둘 자리가 없으면 의자와 침대가 옷걸이가 돼요.",free:"문 뒤나 옷장 옆 한 칸을 '한 번 입은 옷' 자리로 정해요.",buy:"hang"},
 {id:"squeeze",a:"flow",s:3,q:"가구 사이를 지날 때 몸을 옆으로 틀어야 해요",t:"통로가 좁아요",why:`사람이 편하게 지나가려면 폭이 ${STD.pass*100}cm 정도 필요해요. 그보다 좁으면 매일 부딪혀요.`,free:"통로를 막는 가구 하나를 벽 쪽으로 붙이거나 잘 안 쓰는 가구를 빼보세요. 아래 배치도에서 끌어서 옮기면 통로 폭이 바로 나와요.",buy:"fold"},
 {id:"door",a:"flow",s:2,q:"문을 끝까지 열면 가구에 닿아요",t:"문이 가구에 걸려요",why:"문이 열리는 범위(문 폭만큼의 부채꼴)에 가구가 있으면 드나들기 불편하고 문과 가구가 상해요.",free:"문이 열리는 범위 밖으로 가구를 옮기고, 그 자리에는 문걸이 수납처럼 납작한 것만 두세요.",buy:"doorhang"},
 {id:"ceiling",a:"light",s:2,q:"밤에는 천장등 하나만 켜요",t:"천장등 하나만 써요",why:"천장등 하나는 방을 평평하고 하얗게 비춰서 좁고 차가워 보이게 해요.",free:"밤에 천장등을 끄고 가진 스탠드나 무드등만 켜서 비교해 보세요.",buy:"light"},
 {id:"shadow",a:"light",s:2,q:"책상이나 화장대에서 손·몸 그림자가 져요",t:"책상에 그림자가 져요",why:"빛이 등 뒤 천장에서만 오면 몸이 빛을 가려요.",free:"책상을 창 옆 벽으로 옮겨 빛이 옆에서 들어오게 해요. 오른손잡이라면 왼쪽에서 오는 빛이 좋아요.",buy:"light"},
 {id:"dark",a:"light",s:2,q:"낮에도 불을 켜야 할 만큼 어두워요",t:"낮에도 어두워요",why:"창 방향이나 창 앞 가구, 짙은 커튼 때문에 들어오는 빛이 적은 상태예요.",free:"창 앞의 키 큰 가구를 옆으로 옮기고, 커튼은 창틀보다 넓게 달아 낮에는 창을 다 드러내요.",buy:"curtain"},
 {id:"colors",a:"color",s:2,q:"눈에 띄는 색이 4가지 이상 섞여 있어요",t:"색이 너무 많아요",why:"색이 많으면 물건 하나하나가 눈에 띄어 어수선해 보여요.",free:"아래 색 조합에 없는 색의 작은 물건부터 수납함 안으로 넣어요.",buy:"fabric"},
 {id:"wood",a:"color",s:1,q:"가구 나무색이 서로 달라요",t:"나무색이 섞여 있어요",why:"나무색이 여러 개면 어느 것도 의도한 색처럼 보이지 않아요.",free:"가장 큰 가구의 나무색을 기준으로 정하고, 다른 색 가구는 패브릭이나 러그로 일부 가려요.",buy:"rug"},
 {id:"mold",a:"damp",s:3,q:"겨울에 창가나 벽 모서리에 물방울·곰팡이가 생겨요",t:"결로·곰팡이가 생겨요",why:"실내 습기가 차가운 외벽과 창에 닿아 물이 맺히는 결로예요. 가구가 외벽에 붙어 있으면 그 뒤가 더 심해요.",free:`가구를 외벽에서 ${STD.gap*100}~10cm 띄우고, 아침저녁 10분씩 창과 문을 같이 열어 환기해요.`,buy:""},
 {id:"vent",a:"damp",s:2,q:"환기를 하루 한 번도 못 할 때가 많아요",t:"환기가 부족해요",why:"요리·샤워·빨래에서 나온 습기가 방에 그대로 남아요.",free:"일어나서 한 번, 요리나 샤워 직후 한 번, 창과 현관(방문)을 같이 10분 열어요.",buy:""}];
const AXES=[["store","수납"],["flow","동선"],["light","조명·채광"],["color","색"],["damp","습기·환기"]];

/* 상태(입력값) */
const pyToWD=(py,ratio)=>{const A=py*3.3058,W=r1(cl(Math.sqrt(A/ratio),2.2,9));return[W,r1(cl(A/W,2.2,10))]};
function defaults(room){
  const R=ROOMS[room]||ROOMS["원룸"],F=ROOMF[room]||ROOMF["원룸"],[W,D]=pyToWD(R.py,R.ratio);
  const furn={};for(const k in F.def)furn[k]=[F.def[k],0];
  return{room:ROOMS[room]?room:"원룸",W,D,ops:R.ops.map(([k,side,seg])=>({k,side,seg})),dtype:R.dtype,bathD:1.5,balcD:1.2,dir:"",fl:"",furn,cond:{rent:1,work:0,pet:0,two:0},ans:{},style:"북유럽 내추럴",budget:0};
}
function normalize(s){
  const d=defaults(s&&s.room),o=Object.assign({},d,s||{});
  o.W=r2(cl(+o.W||d.W,1.8,12));o.D=r2(cl(+o.D||d.D,1.8,12));
  o.ops=(Array.isArray(o.ops)?o.ops:[]).filter(p=>p&&TOOLS.some(t=>t[0]===p.k)&&SIDES.includes(p.side)&&p.seg>=0&&p.seg<SEG).map(p=>({k:p.k,side:p.side,seg:p.seg|0}));
  if(!["in","out","open"].includes(o.dtype))o.dtype=d.dtype;
  o.bathD=r2(cl(+o.bathD||1.5,1.0,2.5));o.balcD=r2(cl(+o.balcD||1.2,.8,2.5));
  if(!DIRS.includes(o.dir))o.dir="";if(!FLOORS.some(f=>f[0]===o.fl))o.fl="";
  const F=ROOMF[o.room],furn={};for(const k in (o.furn||{}))if(F.opts.includes(k)&&CAT[k]){const v=o.furn[k];furn[k]=[cl(v[0]|0,0,CAT[k].sz.length-1),v[1]?1:0]}o.furn=furn;
  o.cond=Object.assign({rent:0,work:0,pet:0,two:0},o.cond||{});
  const ans={};for(const q of QS){const v=o.ans&&o.ans[q.id];if(v===0||v===1||v===2)ans[q.id]=v}o.ans=ans;
  if(!STYLES.includes(o.style))o.style=d.style;o.budget=cl(o.budget|0,0,2);
  return o;
}

/* 구조: 칸 번호 → 실제 위치(m) */
/* 벽에 거는 것·높이·글자 */
const isWM=it=>!!(it&&CAT[it.k]&&CAT[it.k].wm!=null);
const zOf=it=>isWM(it)?(it.z!=null?it.z:CAT[it.k].wm):0;
const hOf=it=>it.h||(CAT[it.k]||{}).h||.8;
const ltr=i=>String.fromCharCode(65+i%26)+(i>=26?String(Math.floor(i/26)+1):"");

/* 회전: 저장은 x,y,w,d(90° 단위로 돌린 발자국) + f(등 방향 0위 1오른쪽 2아래 3왼쪽) + ang(-45~45° 기울기).
   전체 각도 A=f*90+ang (화면에서 시계 방향). ang가 있으면 실제 모양은 중심을 축으로 ang만큼 돈 직사각형 */
const angOf=it=>(it&&it.ang)||0;
function corners(it){const a=angOf(it)*Math.PI/180,c=Math.cos(a),sn=Math.sin(a),cx=it.x+it.w/2,cy=it.y+it.d/2,hw=it.w/2,hd=it.d/2;
  return[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>[cx+u*c-v*sn,cy+u*sn+v*c])}
function aabb(it){if(!angOf(it))return it;const p=corners(it),xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys);
  return Object.assign({},it,{x,y,w:Math.max(...xs)-x,d:Math.max(...ys)-y})}
function inside(r,px,py){if(!angOf(r))return px>r.x&&px<r.x+r.w&&py>r.y&&py<r.y+r.d;
  const a=-angOf(r)*Math.PI/180,dx=px-(r.x+r.w/2),dy=py-(r.y+r.d/2),u=dx*Math.cos(a)-dy*Math.sin(a),v=dx*Math.sin(a)+dy*Math.cos(a);return Math.abs(u)<r.w/2&&Math.abs(v)<r.d/2}
// 돌아간 직사각형끼리 겹침(분리축)
function ovlR(a,b){if(!angOf(a)&&!angOf(b))return ovl(a,b);if(!ovl(aabb(a),aabb(b)))return false;
  const pa=corners(a),pb=corners(b);
  for(const p of[pa,pb])for(let k=0;k<2;k++){const ax=p[k+1][0]-p[k][0],ay=p[k+1][1]-p[k][1],L=Math.hypot(ax,ay)||1,nx=-ay/L,ny=ax/L;
    const pr=q=>q.map(t=>t[0]*nx+t[1]*ny),A=pr(pa),B=pr(pb);if(Math.max(...A)<=Math.min(...B)+1e-6||Math.max(...B)<=Math.min(...A)+1e-6)return false}
  return true}
// 카탈로그 치수(가로=벽 쪽)와 비교해 지금 발자국이 90° 돌아간 상태인지
function oddOf(it){const c=CAT[it.k];if(isWM(it))return it.w<it.d;
  if(c&&c.sz&&c.sz[0][1]>0&&it.k!=="custom"){let ea=9,eb=9;c.sz.forEach(z=>{ea=Math.min(ea,Math.abs(it.w-z[1])+Math.abs(it.d-z[2]));eb=Math.min(eb,Math.abs(it.w-z[2])+Math.abs(it.d-z[1]))});return eb<ea-1e-6?true:ea<eb-1e-6?false:null}
  return it.k==="custom"?false:null}
// 등 방향: 직접 돌렸으면 그 값, 아니면 의자는 책상·식탁을 바라보게, 나머지는 가까운 벽을 등지게
function faceOf(g0,items,i){const it=items[i];if(it.f!=null)return it.f;const W=g0.W,D=g0.D,cx=it.x+it.w/2,cy=it.y+it.d/2;
  if(/chair/.test(it.k)){let best=null;items.forEach(o=>{if(!/desk|dining|vanity|island|lowtable|piano/.test(o.k))return;const dx=o.x+o.w/2-cx,dy=o.y+o.d/2-cy,dd=Math.hypot(dx,dy);if(dd<1.6&&(!best||dd<best.dd))best={dx,dy,dd}});
    if(best)return Math.abs(best.dx)>Math.abs(best.dy)?(best.dx>0?3:1):(best.dy>0?0:2)}
  const odd=oddOf(it),g=[[0,cy-it.d/2],[1,W-cx-it.w/2],[2,D-cy-it.d/2],[3,cx-it.w/2]].filter(e=>odd==null||(e[0]%2===1)===odd);g.sort((a,b)=>a[1]-b[1]);return g[0][0]}
const angleOf=(g0,items,i)=>((faceOf(g0,items,i)*90+angOf(items[i]))%360+360)%360;
// 전체 각도 A로 돌린 새 값 {x,y,w,d,f,ang}: 중심은 그대로
function rotTo(g0,items,i,A){const it=items[i],cx=it.x+it.w/2,cy=it.y+it.d/2;A=((Math.round(A)%360)+360)%360;
  const f=Math.round(A/90)%4,ang=((A-f*90+540)%360)-180,f0=faceOf(g0,items,i);let w=it.w,d=it.d;if((f-f0)%2!==0){w=it.d;d=it.w}
  return{x:r2(cx-w/2),y:r2(cy-d/2),w,d,f,ang:Math.abs(ang)<.5?0:ang}}

/* 가구를 붙일 수 있는 벽면: 방 네 벽 + 직접 세운 벽 양면 + 화장실 바깥벽
   o "v" 세로 벽(x=c), "h" 가로 벽(y=c), dir +1 방이 +쪽, a~b 벽 길이 구간, bl 거는 물건을 못 다는 구간 */
function wallSegs(g0,items,skip){
  const W=g0.W,D=g0.D,segs=[],opp={left:"v",right:"v",top:"h",bottom:"h"};
  for(const sd of SIDES){const L=opp[sd]==="v"?D:W,bl=[];
    g0.wins.concat(g0.bathWins||[]).filter(w=>w.side===sd).forEach(w=>bl.push({a:w.a,b:w.b,n:"창"}));
    if(g0.door&&g0.door.side===sd)bl.push({a:g0.door.at,b:g0.door.at+g0.door.w,n:g0.door.label});
    g0.fixtures.filter(f=>(f.kind==="bath"||f.kind==="closet")&&f.side===sd).forEach(f=>bl.push(opp[sd]==="v"?{a:f.y,b:f.y+f.d,n:f.label}:{a:f.x,b:f.x+f.w,n:f.label}));
    segs.push({o:opp[sd],c:sd==="right"?W:sd==="bottom"?D:0,dir:sd==="right"||sd==="bottom"?-1:1,a:0,b:L,bl,ext:g0.ext.has(sd),side:sd})}
  (items||[]).forEach((s2,j)=>{if(j===skip||!CAT[s2.k]||!CAT[s2.k].struct)return;const v=s2.d>s2.w;
    if(v){segs.push({o:"v",c:s2.x,dir:-1,a:s2.y,b:s2.y+s2.d,bl:[],j});segs.push({o:"v",c:s2.x+s2.w,dir:1,a:s2.y,b:s2.y+s2.d,bl:[],j})}
    else{segs.push({o:"h",c:s2.y,dir:-1,a:s2.x,b:s2.x+s2.w,bl:[],j});segs.push({o:"h",c:s2.y+s2.d,dir:1,a:s2.x,b:s2.x+s2.w,bl:[],j})}});
  g0.fixtures.filter(f=>f.kind==="bath").forEach(f=>{const v=f.side==="left"||f.side==="right",bl=[{a:f.door.a,b:f.door.b,n:"화장실 문"}];
    segs.push(v?{o:"v",c:f.side==="left"?f.x+f.w:f.x,dir:f.side==="left"?1:-1,a:f.y,b:f.y+f.d,bl}:{o:"h",c:f.side==="top"?f.y+f.d:f.y,dir:f.side==="top"?1:-1,a:f.x,b:f.x+f.w,bl})});
  return segs;
}
// 벽면 위 거리 p에서 길이 len이 막힌 구간을 피하는 가장 가까운 자리
const freeAlong=(sg,p,len)=>{const ok=q=>q>=sg.a-1e-6&&q+len<=sg.b+1e-6&&!sg.bl.some(z=>q<z.b-1e-6&&z.a<q+len-1e-6);
  const cs=[p].concat(sg.bl.flatMap(z=>[z.b,z.a-len]),[sg.a,sg.b-len]).filter(ok);return cs.length?cs.reduce((m,q)=>Math.abs(q-p)<Math.abs(m-p)?q:m):null};
// 가장 가까운 벽에 붙인 자리 {x,y,w,d}. 거는 물건은 얇은 쪽이 벽을 보게 돌리고 창·문·키 큰 가구를 피함
function wallSnap(g0,items,i){
  const it=items[i],wm=isWM(it),z0=zOf(it),W=g0.W,D=g0.D,cx=it.x+it.w/2,cy=it.y+it.d/2;let best=null;items=items.map(aabb);
  const z1=z0+hOf(it),others=items.filter((o,j)=>j!==i&&!o.rug&&!(CAT[o.k]&&CAT[o.k].struct)&&(isWM(o)?wm&&zOf(o)<z1-.01&&z0<zOf(o)+hOf(o)-.01:(!wm||hOf(o)>z0+.02))).concat(wm?[]:g0.solid);
  // 벽을 따라가는 길이(al)와 벽에서 나오는 깊이(dp): 카탈로그 치수(가로=벽 쪽)와 가까운 쪽으로 판단, 거는 물건은 얇은 쪽이 깊이
  let al=it.w,dp=it.d;const c=CAT[it.k];
  if(wm){al=Math.max(it.w,it.d);dp=Math.min(it.w,it.d)}
  else if(c&&c.sz&&c.sz[0][1]>0&&it.k!=="custom"){let ea=9,eb=9;c.sz.forEach(z=>{ea=Math.min(ea,Math.abs(it.w-z[1])+Math.abs(it.d-z[2]));eb=Math.min(eb,Math.abs(it.w-z[2])+Math.abs(it.d-z[1]))});if(eb<ea-1e-6){al=it.d;dp=it.w}}
  else if(it.d>it.w){al=it.d;dp=it.w}
  for(const sg of wallSegs(g0,items,i)){const w=sg.o==="v"?dp:al,d=sg.o==="v"?al:dp;
    const per=sg.o==="v"?w:d,len=sg.o==="v"?d:w,gap=!wm&&sg.ext?STD.gap:0;if(len>sg.b-sg.a+1e-6)continue;
    const q=sg.dir>0?sg.c+gap:sg.c-per-gap,band=sg.o==="v"?{x:q,y:sg.a,w:per,d:sg.b-sg.a}:{x:sg.a,y:q,w:sg.b-sg.a,d:per};
    const fb=others.filter(o=>ovl(o,band)).map(o=>sg.o==="v"?{a:o.y,b:o.y+o.d}:{a:o.x,b:o.x+o.w}),base=wm?sg.bl:sg.bl.filter(z=>z.n!=="창"||it.tall);
    const p0=cl((sg.o==="v"?cy:cx)-len/2,sg.a,sg.b-len);let p=freeAlong({a:sg.a,b:sg.b,bl:base.concat(fb)},p0,len),pen=0;
    if(p==null){p=wm?freeAlong(sg,p0,len):p0;pen=3;if(p==null)continue}
    const r=sg.o==="v"?{x:q,y:p,w,d}:{x:p,y:q,w,d};
    if(r.x<-1e-6||r.y<-1e-6||r.x+r.w>W+1e-6||r.y+r.d>D+1e-6)continue;
    const dist=Math.hypot(r.x+r.w/2-cx,r.y+r.d/2-cy)+pen;
    if(!best||dist<best.dist)best=Object.assign(r,{dist,f:sg.o==="v"?(sg.dir>0?3:1):(sg.dir>0?0:2)})}
  return best?{x:r2(best.x),y:r2(best.y),w:r2(best.w),d:r2(best.d),f:best.f,ang:0}:null;
}
// 끄는 중 벽 가까이(th m 안)면 벽에 딱 붙임. 외벽은 곰팡이 간격만큼 띄움
function edgeSnap(g0,items,i,x,y,th){
  const it=items[i],wm=isWM(it),b=aabb(Object.assign({},it,{x,y})),w=b.w,d=b.d,ox=b.x-x,oy=b.y-y;x=b.x;y=b.y;let bx=null,by=null,dx=th,dy=th;
  for(const sg of wallSegs(g0,items,i)){const gap=!wm&&sg.ext?STD.gap:0;
    if(sg.o==="v"){if(y+d<=sg.a+1e-6||y>=sg.b-1e-6)continue;const t=sg.dir>0?sg.c+gap:sg.c-w-gap,e=Math.abs(x-t);if(e<dx){dx=e;bx=t}}
    else{if(x+w<=sg.a+1e-6||x>=sg.b-1e-6)continue;const t=sg.dir>0?sg.c+gap:sg.c-d-gap,e=Math.abs(y-t);if(e<dy){dy=e;by=t}}}
  // 옆 가구에 붙이기·줄 맞추기 (벽보다 약하게)
  const tf=th*.6;items.forEach((o,j)=>{if(j===i||o.rug||isWM(o)!==wm)return;o=aabb(o);
    const yo=o.y<y+d+.15&&y<o.y+o.d+.15,xo=o.x<x+w+.15&&x<o.x+o.w+.15;
    if(o.y<y+d-1e-6&&y<o.y+o.d-1e-6)[o.x-w,o.x+o.w].forEach(t=>{const e=Math.abs(x-t);if(e<Math.min(dx,tf)){dx=e;bx=t}});
    if(o.x<x+w-1e-6&&x<o.x+o.w-1e-6)[o.y-d,o.y+o.d].forEach(t=>{const e=Math.abs(y-t);if(e<Math.min(dy,tf)){dy=e;by=t}});
    if(xo&&!(o.x<x+w-1e-6&&x<o.x+o.w-1e-6))[o.y,o.y+o.d-d].forEach(t=>{const e=Math.abs(y-t);if(e<Math.min(dy,tf)){dy=e;by=t}});
    if(yo&&!(o.y<y+d-1e-6&&y<o.y+o.d-1e-6))[o.x,o.x+o.w-w].forEach(t=>{const e=Math.abs(x-t);if(e<Math.min(dx,tf)){dx=e;bx=t}})});
  return{x:r2((bx==null?x:bx)-ox),y:r2((by==null?y:by)-oy),sx:bx!=null,sy:by!=null};
}

/* 고른 가구에서 사방으로 벽·가구까지 거리 (치수선) */
function gapsOf(g0,items,i){const it=aabb(items[i]),W=g0.W,D=g0.D,obs=g0.solid.concat(items.filter((o,j)=>j!==i&&!o.rug&&!isWM(o)).map(aabb)),out=[];
  const yo=o=>o.y<it.y+it.d-1e-6&&it.y<o.y+o.d-1e-6,xo=o=>o.x<it.x+it.w-1e-6&&it.x<o.x+o.w-1e-6,my=it.y+it.d/2,mx=it.x+it.w/2;
  let L=it.x,Rr=W-(it.x+it.w),T=it.y,B=D-(it.y+it.d);
  for(const o of obs){if(yo(o)){if(o.x+o.w<=it.x+1e-6)L=Math.min(L,it.x-(o.x+o.w));if(o.x>=it.x+it.w-1e-6)Rr=Math.min(Rr,o.x-(it.x+it.w))}
    if(xo(o)){if(o.y+o.d<=it.y+1e-6)T=Math.min(T,it.y-(o.y+o.d));if(o.y>=it.y+it.d-1e-6)B=Math.min(B,o.y-(it.y+it.d))}}
  out.push({s:3,d:L,a:[it.x-L,my],b:[it.x,my]},{s:1,d:Rr,a:[it.x+it.w,my],b:[it.x+it.w+Rr,my]},{s:0,d:T,a:[mx,it.y-T],b:[mx,it.y]},{s:2,d:B,a:[mx,it.y+it.d],b:[mx,it.y+it.d+B]});
  return out}
function dimsSvg(g0,items,i,ml,mt,U){const it=items[i];if(!it||isWM(it)||(CAT[it.k]&&CAT[it.k].struct))return"";const fr=(faceOf(g0,items,i)+2)%4,acc=CAT[it.k]&&CAT[it.k].acc;let s="";
  for(const g of gapsOf(g0,items,i)){if(g.d<.015)continue;const x1=ml+g.a[0]*U,y1=mt+g.a[1]*U,x2=ml+g.b[0]*U,y2=mt+g.b[1]*U,cx=(x1+x2)/2,cy=(y1+y2)/2,low=acc&&g.s===fr&&g.d<STD.pass,c=low?"#C0392B":"#8F5F33",t=Math.round(g.d*100)+"cm",tw=t.length*8+10;
    s+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
    if(g.d>=.12)s+=`<rect x="${(cx-tw/2).toFixed(1)}" y="${(cy-11).toFixed(1)}" width="${tw}" height="22" rx="11" fill="#fff" stroke="${c}" stroke-width="1.2"/><text x="${cx.toFixed(1)}" y="${(cy+1).toFixed(1)}" font-size="13" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${c}">${t}</text>`}
  return s}

function geometry(s){
  const W=s.W,D=s.D,L=side=>side==="left"||side==="right"?D:W,sl=side=>L(side)/SEG;
  const band=(side,a,len,dep)=>side==="left"?{x:0,y:a,w:dep,d:len}:side==="right"?{x:W-dep,y:a,w:dep,d:len}:side==="top"?{x:a,y:0,w:len,d:dep}:{x:a,y:D-dep,w:len,d:dep};
  const pt=(side,p)=>side==="top"?{x:p,y:0}:side==="bottom"?{x:p,y:D}:side==="left"?{x:0,y:p}:{x:W,y:p};
  const runs=k=>{const out=[];for(const side of SIDES){const ix=[...new Set(s.ops.filter(o=>o.k===k&&o.side===side).map(o=>o.seg))].sort((a,b)=>a-b);let a0=null,pv=null;
      for(const i of ix){if(a0===null){a0=i;pv=i}else if(i===pv+1)pv=i;else{out.push({side,s0:a0,s1:pv});a0=i;pv=i}}if(a0!==null)out.push({side,s0:a0,s1:pv})}return out};
  const wins=runs("win").map(r=>{const q=sl(r.side);let a=r.s0*q+.1,b=(r.s1+1)*q-.1;if(b-a<.5){const c=(a+b)/2;a=c-.25;b=c+.25}return{side:r.side,a:r2(a),b:r2(b)}});
  const dop=s.ops.find(o=>o.k==="door");let door=null;
  if(dop){const q=sl(dop.side),Ln=L(dop.side),w=s.dtype==="open"?cl(q,.9,1.4):cl(q-.1,.7,.9);let at=dop.seg===0?.05:dop.seg===SEG-1?Ln-.05-w:dop.seg*q+(q-w)/2;at=cl(at,.05,Math.max(.05,Ln-.05-w));
    door={side:dop.side,at:r2(at),w:r2(w),type:s.dtype,hinge:dop.seg>=SEG/2?"b":"a",label:s.dtype==="out"?"현관문":s.dtype==="open"?"트인 통로":"문"}}
  const solid=[],keep=[],fixtures=[];
  runs("kit").forEach(r=>{const q=sl(r.side),a=r.s0*q+.05,len=(r.s1-r.s0+1)*q-.1;const c=band(r.side,a,len,.6);fixtures.push(Object.assign({kind:"kit",label:"주방",side:r.side},c));solid.push(c);keep.push(band(r.side,a,len,1.4))});
  runs("closet").forEach(r=>{const q=sl(r.side),a=r.s0*q+.05,len=(r.s1-r.s0+1)*q-.1;const c=band(r.side,a,len,.6);fixtures.push(Object.assign({kind:"closet",label:"붙박이장",side:r.side,len},c));solid.push(c);keep.push(band(r.side,a,len,1.15))});
  const inner=(side,a,len,off,t)=>side==="top"?{x:a,y:off,w:len,d:t}:side==="bottom"?{x:a,y:D-off-t,w:len,d:t}:side==="left"?{x:off,y:a,w:t,d:len}:{x:W-off-t,y:a,w:t,d:len};
  const span=r=>{const q=sl(r.side),Ln=L(r.side);return[r.s0===0?0:r.s0*q,r.s1===SEG-1?Ln:(r.s1+1)*q]};
  runs("bath").forEach(r=>{const [a,b]=span(r),len=b-a,perp=r.side==="left"||r.side==="right"?W:D,dep=cl(s.bathD||1.5,1.0,Math.max(1.0,perp-1.2));
    const c=band(r.side,a,len,dep),dw=Math.min(.75,Math.max(.5,len-.2)),dc=a+len/2,door={a:r2(dc-dw/2),b:r2(dc+dw/2),dep};
    fixtures.push(Object.assign({kind:"bath",label:"화장실",side:r.side,len,dep,door,doorRect:inner(r.side,door.a,dw,dep,.02)},c));solid.push(c);keep.push(band(r.side,door.a-.1,dw+.2,dep+.6))});
  const balc=runs("balc").map(r=>{const [a,b]=span(r);return{side:r.side,a:r2(a),b:r2(b),d:cl(s.balcD||1.2,.8,2.5)}});
  const points=s.ops.filter(o=>["ac","out","boil"].includes(o.k)).map(o=>{const p=(o.seg+.5)*sl(o.side);return Object.assign({kind:o.k,side:o.side,pos:p},pt(o.side,p))});
  points.filter(p=>p.kind==="boil").forEach(p=>{const z=band(p.side,cl(p.pos-STD.boil/2,0,L(p.side)-STD.boil),STD.boil,STD.boil);keep.push(z);fixtures.push(Object.assign({kind:"boilzone",label:"보일러 앞",side:p.side},z))});
  let doorZone=null,swing=null;
  if(door){const Ln=L(door.side);
    if(door.type==="in"){doorZone=band(door.side,door.at,door.w,door.w);swing=Object.assign({},doorZone)}
    else if(door.type==="out"){const a=cl(door.at-.1,0,Ln),len=Math.min(Ln-a,door.w+.3);doorZone=band(door.side,a,len,STD.tile);fixtures.push(Object.assign({kind:"tile",label:"현관",side:door.side},doorZone))}
    else doorZone=band(door.side,door.at,door.w,1.0);
    keep.push(doorZone)}
  const bathF=fixtures.filter(f=>f.kind==="bath"),inBath=w=>bathF.some(f=>ovl(band(w.side,w.a,w.b-w.a,.05),f));
  const bathWins=wins.filter(inBath);for(let i=wins.length-1;i>=0;i--)if(inBath(wins[i]))wins.splice(i,1);
  const winBands=wins.map(w=>band(w.side,w.a,w.b-w.a,STD.winBand));
  const mw=wins.slice().sort((a,b)=>(b.b-b.a)-(a.b-a.a))[0]||null;
  return{W,D,L,band,inner,wins,bathWins,balc,mw,door,swing,doorZone,solid,keep,fixtures,points,winBands,ext:new Set(wins.map(w=>w.side)),area:W*D,fixArea:solid.reduce((t,r)=>t+r.w*r.d,0)};
}

/* 고른 가구 목록 (재택근무면 책상·의자를 자동으로 넣음) */
function furnList(s){
  const F=ROOMF[s.room],list=[];
  for(const k of F.opts){const v=s.furn[k];if(!v)continue;const z=CAT[k].sz[v[0]]||CAT[k].sz[0];list.push({k,n:CAT[k].n,label:z[0],w:z[1],d:z[2],own:!!v[1]})}
  if(s.cond.work&&s.room!=="거실"){if(!list.some(f=>f.k==="desk"||f.k==="ldesk")){const z=CAT.desk.sz[1];list.push({k:"desk",n:"책상",label:z[0],w:z[1],d:z[2],own:false,auto:1})}
    if(!list.some(f=>f.k==="ochair")&&F.opts.includes("ochair")){const z=CAT.ochair.sz[0];list.push({k:"ochair",n:"사무용 의자",label:z[0],w:z[1],d:z[2],own:false,auto:1})}}
  return list;
}
const nmOf=f=>CAT[f.k].sz.length>1&&f.k!=="night"&&f.k!=="rug"?`${f.n} (${f.label})`:f.n;

/* 난수 (같은 입력이면 같은 결과) */
const rngOf=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=(a,rng)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* 자동 배치 */
function autoLayout(g0,list,o){
  o=o||{};const {W,D}=g0,g=STD.gap,placed=[],missing=[],where={},rng=o.rng;
  const sh=a=>rng?shuffle(a,rng):a;
  const ov=(a,b)=>a.x<b.x+b.w-1e-6&&b.x<a.x+a.w-1e-6&&a.y<b.y+b.d-1e-6&&b.y<a.y+a.d-1e-6;
  const inside=r=>r.x>=-1e-6&&r.y>=-1e-6&&r.x+r.w<=W+1e-6&&r.y+r.d<=D+1e-6;
  const Ls=s=>s==="left"||s==="right"?D:W;
  const bedMode=o.bedMode||"side";
  const blocks=g0.keep.concat(g0.solid);
  const okR=(r,it)=>inside(r)&&!blocks.some(b=>ov(r,b))&&!(it.tall&&g0.winBands.some(z=>ov(r,z)))&&!placed.some(p=>ov(r,p)&&!(it.onRug&&p.rug)&&!(p.onRug&&it.rug)&&!(it.rug&&p.k==="bed"&&bedMode==="head"));
  const on=(wall,pos,len,dep)=>wall==="left"?{x:g,y:pos,w:dep,d:len}:wall==="right"?{x:W-dep-g,y:pos,w:dep,d:len}:wall==="top"?{x:pos,y:g,w:len,d:dep}:{x:pos,y:D-dep-g,w:len,d:dep};
  const put=(it,r,wall,pos)=>{placed.push(Object.assign(r,{k:it.k,name:it.name,rug:!!it.rug,onRug:!!it.onRug,tall:!!it.tall,own:!!it.own,wall}));where[it.k]={wall,r,pos};return true};
  const along=(it,walls,len,dep,ord)=>{for(const wall of walls){const max=Ls(wall)-len-g;if(max<g-1e-6)continue;let ps=[];for(let p=g;p<=max+1e-6;p+=.05)ps.push(+p.toFixed(2));
      if(ord==="end")ps.reverse();else if(ord==="mid"){const c=(g+max)/2;ps.sort((a,b)=>Math.abs(a-c)-Math.abs(b-c))}else if(typeof ord==="number")ps.sort((a,b)=>Math.abs(a-ord)-Math.abs(b-ord));
      for(const p of ps){const r=on(wall,p,len,dep);if(okR(r,it))return put(it,r,wall,p)}}return false};
  const pickOrd=d=>rng&&rng()<.5?["start","end","mid"][Math.floor(rng()*3)]:d;
  const opp={left:"right",right:"left",bottom:"top",top:"bottom"};
  const mw=g0.mw,ws=g0.ext,door=g0.door||{side:"bottom"};
  const adj=mw?(mw.side==="top"||mw.side==="bottom"?["left","right"]:["top","bottom"]):SIDES.slice();
  const nearWin=mw?(mw.side==="top"||mw.side==="left"?"start":"end"):"mid";
  let nonWin=SIDES.filter(s=>!ws.has(s));if(!nonWin.length)nonWin=SIDES.slice();
  const ctrW=mw?{x:(mw.side==="left"?0:mw.side==="right"?W:(mw.a+mw.b)/2),y:(mw.side==="top"?0:mw.side==="bottom"?D:(mw.a+mw.b)/2)}:{x:W/2,y:0};
  const corners=(fw,fd)=>[{x:g,y:g},{x:W-fw-g,y:g},{x:g,y:D-fd-g},{x:W-fw-g,y:D-fd-g}].map(p=>({x:p.x,y:p.y,w:fw,d:fd}))
    .sort((a,b)=>Math.hypot(a.x+a.w/2-ctrW.x,a.y+a.d/2-ctrW.y)-Math.hypot(b.x+b.w/2-ctrW.x,b.y+b.d/2-ctrW.y));
  const order=["bed","night","bench","wardrobe","sofa","sofabed","tv","desk","ldesk","dining","cabinet","bookcase","drawer","hanger","vanity","shelf","mirror","ochair","side","armchair","sofa1","plant","lamp","rug","coffee","lowtable"];
  const sorted=list.slice().sort((a,b)=>order.indexOf(a.k)-order.indexOf(b.k));
  for(const f of sorted){const c=CAT[f.k],it={k:f.k,name:nmOf(f),tall:!!c.tall,own:f.own};let ok=false;
    if(c.pl==="bed"){if(bedMode==="head")ok=along(it,sh(nonWin.filter(s=>s!==door.side)).concat([door.side]),f.w,f.d,"mid")||along(it,sh(SIDES.slice()),f.w,f.d,"mid");
      else ok=along(it,sh(["right","left"].filter(s=>!ws.has(s))),f.d,f.w,rng&&rng()<.5?"end":.55)||along(it,sh(nonWin),f.d,f.w,"mid")||along(it,sh(SIDES.slice()),f.d,f.w,"mid")}
    else if(c.pl==="desk")ok=along(it,sh(adj),f.w,f.d,pickOrd(nearWin))||along(it,sh(nonWin),f.w,f.d,"mid")||along(it,SIDES,f.w,f.d,"mid");
    else if(c.pl==="sofa")ok=along(it,sh(SIDES.filter(s=>!ws.has(s)&&s!==door.side)).concat([door.side]),f.w,f.d,"mid")||along(it,SIDES,f.w,f.d,"mid");
    else if(c.pl==="tv"){const s=where.sofa||where.sofabed;if(s&&s.wall!=="corner"){const sr=s.r,ctr=s.wall==="left"||s.wall==="right"?sr.y+sr.d/2-f.w/2:sr.x+sr.w/2-f.w/2;ok=along(it,[opp[s.wall]],f.w,f.d,ctr)}if(!ok)ok=along(it,sh(nonWin),f.w,f.d,"mid")||along(it,SIDES,f.w,f.d,"mid")}
    else if(c.pl==="dining")ok=along(it,(mw?[mw.side]:[]).concat(sh(adj)),f.w,f.d,"mid")||along(it,sh(nonWin),f.w,f.d,"mid");
    else if(c.pl==="wall")ok=along(it,sh(c.walls),f.w,f.d,pickOrd(c.ord));
    else if(c.pl==="corner"){const cs=corners(f.w,f.d);for(const r of (rng?shuffle(cs,rng):cs))if(okR(r,it)){ok=put(it,r,"corner");break}if(!ok)ok=along(it,sh(nonWin),f.w,f.d,"mid")}
    else if(c.pl==="small"){for(const r of corners(f.w,f.d).reverse())if(okR(r,it)){ok=put(it,r,"corner");break}if(!ok)ok=along(it,nonWin,f.w,f.d,"end")}
    else if(c.pl==="night"){const b=where.bed,cnt=f.label==="2개"?2:1;let got=0;
      if(b&&b.wall!=="corner"){const sideOf=[b.pos-f.w-.02,b.pos+(b.wall==="left"||b.wall==="right"?b.r.d:b.r.w)+.02];
        for(const p of sideOf){if(got>=cnt)break;const r=on(b.wall,p,f.w,f.d);if(okR(r,it)){put(Object.assign({},it,{k:"night"}),r,b.wall,p);got++}}}
      while(got<cnt&&along(Object.assign({},it,{k:"night"}),nonWin,f.w,f.d,"start"))got++;ok=got>0;if(got<cnt&&got>0)missing.push("협탁 1개")}
    else if(c.pl==="bench"){const b=where.bed;if(b&&bedMode==="head"){const r=b.r;
        const rr=b.wall==="left"?{x:r.x+r.w+.05,y:r.y+r.d/2-f.w/2,w:f.d,d:f.w}:b.wall==="right"?{x:r.x-.05-f.d,y:r.y+r.d/2-f.w/2,w:f.d,d:f.w}:b.wall==="top"?{x:r.x+r.w/2-f.w/2,y:r.y+r.d+.05,w:f.w,d:f.d}:{x:r.x+r.w/2-f.w/2,y:r.y-.05-f.d,w:f.w,d:f.d};
        if(okR(rr,it))ok=put(it,rr,"center")}if(!ok)ok=along(it,nonWin,f.w,f.d,"mid")}
    else if(c.pl==="deskchair"){const d=where.desk||where.ldesk;if(d){const r=d.r,cands=d.wall==="left"?[{x:r.x+r.w+.05,y:r.y+r.d/2-.3}]:d.wall==="right"?[{x:r.x-.65,y:r.y+r.d/2-.3}]:d.wall==="top"?[{x:r.x+r.w/2-.3,y:r.y+r.d+.05}]:d.wall==="bottom"?[{x:r.x+r.w/2-.3,y:r.y-.65}]:[{x:r.x+r.w/2-.3,y:r.y+r.d+.05},{x:r.x+r.w+.05,y:r.y+r.d/2-.3},{x:r.x-.65,y:r.y+r.d/2-.3},{x:r.x+r.w/2-.3,y:r.y-.65}];
        for(const p of cands){const rr={x:p.x,y:p.y,w:.6,d:.6};if(okR(rr,it)){ok=put(it,rr,"center");break}}}}
    else if(c.pl==="side"){const s=where.sofa||where.sofabed;if(s&&s.wall!=="corner"){const len=s.wall==="left"||s.wall==="right"?s.r.d:s.r.w;for(const p of [s.pos-f.w-.03,s.pos+len+.03]){const r=on(s.wall,p,f.w,f.d);if(okR(r,it)){ok=put(it,r,s.wall,p);break}}}if(!ok)ok=along(it,nonWin,f.w,f.d,"mid")}
    else if(c.pl==="rug"){const rit=Object.assign(it,{rug:true});let best=null;const s=where.sofa||where.sofabed||where.bed||where.desk;let cx=s?s.r.x+s.r.w/2:W/2,cy=s?s.r.y+s.r.d/2:D/2;
      if(bedMode==="head"&&where.bed&&!where.sofa){const b=where.bed,r=b.r;cx=b.wall==="left"?r.x+r.w:b.wall==="right"?r.x:r.x+r.w/2;cy=b.wall==="top"?r.y+r.d:b.wall==="bottom"?r.y:r.y+r.d/2}
      for(const [rw,rd] of [[1.6,2.0],[2.0,1.6],[1.4,1.8],[1.8,1.4],[1.2,1.6],[1.6,1.2],[1.0,1.4],[1.4,1.0],[0.9,1.2],[1.2,0.9],[0.8,1.0],[1.0,0.8]]){
        for(let x=.15;x+rw<=W-.15+1e-6;x+=.1)for(let y=.15;y+rd<=D-.15+1e-6;y+=.1){const r={x:+x.toFixed(2),y:+y.toFixed(2),w:rw,d:rd};if(!okR(r,rit))continue;const dd=Math.hypot(r.x+rw/2-cx,r.y+rd/2-cy);if(!best||dd<best.dd)best={r,dd}}
        if(best)break}
      if(best)ok=put(rit,best.r,"center")}
    else if(c.pl==="front"){const fit=Object.assign(it,{onRug:true});const s=where.sofa||where.sofabed||where.bed;
      if(s&&s.wall!=="corner"){const r=s.r,gap=.4;
        const rr=s.wall==="left"?{x:r.x+r.w+gap,y:r.y+r.d/2-f.w/2,w:f.d,d:f.w}:s.wall==="right"?{x:r.x-gap-f.d,y:r.y+r.d/2-f.w/2,w:f.d,d:f.w}:s.wall==="top"?{x:r.x+r.w/2-f.w/2,y:r.y+r.d+gap,w:f.w,d:f.d}:{x:r.x+r.w/2-f.w/2,y:r.y-gap-f.d,w:f.w,d:f.d};
        if(okR(rr,fit))ok=put(fit,rr,"center")}
      if(!ok){const rr={x:W/2-f.w/2,y:D/2-f.d/2,w:f.w,d:f.d};if(okR(rr,fit))ok=put(fit,rr,"center")}}
    if(!ok)missing.push(nmOf(f))}
  return{items:placed.map(p=>({k:p.k,name:p.name,x:r2(p.x),y:r2(p.y),w:r2(p.w),d:r2(p.d),rug:p.rug,onRug:p.onRug,tall:p.tall,own:p.own,wall:p.wall})),missing,bedMode};
}

/* 실무 점검: 통로 폭(가장 넓은 길), 문, 창, 외벽, 콘센트, 보일러, 에어컨, 겹침 */
const rdist=(px,py,r)=>Math.hypot(Math.max(r.x-px,0,px-(r.x+r.w)),Math.max(r.y-py,0,py-(r.y+r.d)));
function grid(g0,items,res){
  const W=g0.W,D=g0.D,nx=Math.max(1,Math.round(W/res)),ny=Math.max(1,Math.round(D/res)),N=nx*ny,clr=new Float32Array(N),occ=new Uint8Array(N);
  const obs=g0.solid.concat(items.filter(i=>!i.rug&&!isWM(i)));
  // 벽까지 거리 (문이 뚫린 부분은 벽이 아님: 문틀 양 끝까지 거리)
  const dr=g0.door,wd=(cx,cy)=>{let m=9;for(const sd of SIDES){const perp=sd==="top"?cy:sd==="bottom"?D-cy:sd==="left"?cx:W-cx,along=sd==="top"||sd==="bottom"?cx:cy;
      if(dr&&dr.side===sd&&along>dr.at&&along<dr.at+dr.w)m=Math.min(m,Math.hypot(Math.min(along-dr.at,dr.at+dr.w-along),perp));else m=Math.min(m,perp)}return m};
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const cx=(i+.5)*res,cy=(j+.5)*res;let o=0;for(const r of obs)if(inside(r,cx,cy)){o=1;break}occ[j*nx+i]=o;clr[j*nx+i]=o?0:wd(cx,cy)}
  const a=res,b=res*Math.SQRT2;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;if(!clr[k])continue;let v=clr[k];
    if(i>0)v=Math.min(v,clr[k-1]+a);if(j>0){v=Math.min(v,clr[k-nx]+a);if(i>0)v=Math.min(v,clr[k-nx-1]+b);if(i<nx-1)v=Math.min(v,clr[k-nx+1]+b)}clr[k]=v}
  for(let j=ny-1;j>=0;j--)for(let i=nx-1;i>=0;i--){const k=j*nx+i;if(!clr[k])continue;let v=clr[k];
    if(i<nx-1)v=Math.min(v,clr[k+1]+a);if(j<ny-1){v=Math.min(v,clr[k+nx]+a);if(i<nx-1)v=Math.min(v,clr[k+nx+1]+b);if(i>0)v=Math.min(v,clr[k+nx-1]+b)}clr[k]=v}
  // 장애물 칸 가장자리에서 반 칸만큼 덜어 실제 간격에 가깝게
  for(let k=0;k<N;k++)if(clr[k])clr[k]=Math.max(.001,clr[k]-res/2);
  return{nx,ny,res,clr,occ};
}
function widest(gr,src){
  const {nx,ny,clr}=gr,N=nx*ny,best=new Float32Array(N).fill(-1),par=new Int32Array(N).fill(-1),heap=[];
  const push=(k,v)=>{heap.push([v,k]);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]>=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<heap.length&&heap[a][0]>heap[m][0])m=a;if(b<heap.length&&heap[b][0]>heap[m][0])m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return t};
  for(const k of src)if(clr[k]>0&&clr[k]>best[k]){best[k]=clr[k];push(k,clr[k])}
  while(heap.length){const [v,k]=pop();if(v<best[k])continue;const i=k%nx,j=(k/nx)|0;
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=nx||b>=ny)continue;const n=b*nx+a;if(!(clr[n]>0))continue;const c=Math.min(v,clr[n]);if(c>best[n]){best[n]=c;par[n]=k;push(n,c)}}}
  return{best,par};
}
function analyze(g0,items,s,o){
  const P=items;items=items.map(aabb);
  o=o||{};const res=o.res||.05,W=g0.W,D=g0.D,gr=grid(g0,P,res),{nx,ny,clr}=gr;
  const cell=k=>({x:(k%nx+.5)*res,y:(((k/nx)|0)+.5)*res});
  // 출발점: 문 안쪽 띠
  const src=[];if(g0.door){const z=g0.band(g0.door.side,g0.door.at,g0.door.w,.4);for(let k=0;k<nx*ny;k++){const c=cell(k);if(c.x>z.x&&c.x<z.x+z.w&&c.y>z.y&&c.y<z.y+z.d)src.push(k)}}
  const wp=src.length?widest(gr,src):null;
  const reach=(r)=>{if(!wp)return{w:9,k:-1};let bv=-1,bk=-1;for(let k=0;k<nx*ny;k++){const v=wp.best[k];if(v<=bv)continue;const c=cell(k);if(rdist(c.x,c.y,r)<=v+.15){bv=v;bk=k}}return{w:bv<0?0:2*bv,k:bk}};
  const neck=(k)=>{if(!wp||k<0)return null;let m=k,mv=clr[k];for(let t=k,n=0;t>=0&&n<5000;t=wp.par[t],n++){if(clr[t]<mv){mv=clr[t];m=t}}return cell(m)};
  const lab=i=>items[i].name.replace(/\s*\(.*\)$/,"");
  const checks=[],bad=new Set(),marks=[];const add=(lvl,t,d,its,at)=>{checks.push({lvl,t,d:d||"",items:its||[],at:at||null});if(lvl==="bad"||lvl==="warn")(its||[]).forEach(i=>bad.add(i));if(at&&lvl!=="ok"&&lvl!=="tip")marks.push(at)};
  // 겹침·밖으로 나감 (직접 옮길 때)
  const realI=items.map((it,i)=>i).filter(i=>!items[i].rug&&!isWM(items[i])),wmI=items.map((it,i)=>i).filter(i=>isWM(items[i])),isS=i=>!!(CAT[items[i].k]&&CAT[items[i].k].struct),furnI=realI.filter(i=>!isS(i));
  for(const i of items.keys()){const r=items[i],t=angOf(P[i])?.008:.001;if(r.x<-t||r.y<-t||r.x+r.w>W+t||r.y+r.d>D+t)add("bad",`${lab(i)}${josa(lab(i),"이","가")} 방 밖으로 나갔어요`,"",[i])}
  for(let a=0;a<realI.length;a++)for(let b=a+1;b<realI.length;b++){const i=realI[a],j=realI[b];if(ovlR(P[i],P[j])&&!(items[i].onRug||items[j].onRug))add("bad",`${lab(i)}${josa(lab(i),"과","와")} ${lab(j)}${josa(lab(j),"이","가")} 겹쳐요`,"끌어서 떼어 놓으세요.",[i,j])}
  for(const i of realI){const f=g0.fixtures.find(f=>(f.kind==="kit"||f.kind==="closet"||f.kind==="bath")&&ovlR(P[i],f));if(f)add("bad",`${lab(i)}${josa(lab(i),"이","가")} ${f.label} 자리와 겹쳐요`,"",[i])}
  // 벽에 거는 것: 벽에 붙었나, 창·문 자리인가, 아래 가구와 높이가 부딪히나
  if(wmI.length){const segs=wallSegs(g0,items,-1);
    for(const i of wmI){const it=items[i],z0=zOf(it),z1=z0+hOf(it);
      const on=segs.find(sg=>{if(sg.j!=null&&sg.j===i)return false;const per=sg.o==="v"?it.w:it.d,a=sg.o==="v"?it.y:it.x,len=sg.o==="v"?it.d:it.w,face=sg.o==="v"?(sg.dir>0?it.x:it.x+it.w):(sg.dir>0?it.y:it.y+it.d);
        return Math.abs(face-sg.c)<=.07&&a>=sg.a-.02&&a+len<=sg.b+.02&&(per<=len||per<=.4)});
      if(!on){add("warn",`${lab(i)}${josa(lab(i),"이","가")} 벽에 붙어 있지 않아요`,"벽에 거는 물건이에요. 고른 뒤 '벽에 붙이기'를 누르면 가장 가까운 벽으로 옮겨요.",[i]);continue}
      const a=on.o==="v"?it.y:it.x,len=on.o==="v"?it.d:it.w,z=on.bl.find(q=>a<q.b-.01&&q.a<a+len-.01&&!(q.n==="창"&&z0>=2.2));
      if(z)add("bad",`${lab(i)}${josa(lab(i),"이","가")} ${z.n} 자리에 걸려 있어요`,z.n==="창"?"창 앞에는 걸 수 없어요. 창 옆 벽으로 옮기세요.":"문이 여닫히는 자리예요. 옆 벽으로 옮기세요.",[i]);
      const hit=realI.filter(j=>ovl(it,items[j])&&hOf(items[j])>z0+.02&&!(CAT[items[j].k]&&CAT[items[j].k].struct));
      if(hit.length)add("warn",`${lab(i)}${josa(lab(i),"이","가")} ${hit.map(lab).join(", ")}${josa(lab(hit[hit.length-1]),"과","와")} 높이가 겹쳐요`,`${lab(hit[0])} 높이는 ${Math.round(hOf(items[hit[0]])*100)}cm, ${lab(i)}${josa(lab(i),"은","는")} 바닥에서 ${Math.round(z0*100)}cm에 걸려 있어요. 더 높이 걸거나 옆으로 옮기세요.`,[i].concat(hit));
      for(const j of wmI)if(j>i&&ovl(it,items[j])&&zOf(items[j])<z1-.01&&z0<zOf(items[j])+hOf(items[j])-.01)add("bad",`${lab(i)}${josa(lab(i),"과","와")} ${lab(j)}${josa(lab(j),"이","가")} 벽에서 겹쳐요`,"높이나 자리를 바꾸세요.",[i,j])}
    const tv=wmI.find(i=>items[i].k==="wtv");
    if(s&&s.cond&&s.cond.rent)add("tip","월세라면 벽에 구멍 내기 전에 확인하세요","액자·선반·후크는 꼭꼬핀이나 무타공 제품으로 바꿀 수 있어요. 벽걸이 TV처럼 무거운 건 앵커를 박아야 해서 집주인과 먼저 상의하세요.",wmI);
    if(tv!=null){const t=items[tv],c=zOf(t)+hOf(t)/2;const far=c<.6||c>1.4;add(far?"warn":"tip",far?`벽걸이 TV 화면 가운데가 바닥에서 ${Math.round(c*100)}cm예요`:"벽걸이 TV는 벽 속부터 확인하세요",(far?"화면 가운데가 앉았을 때 눈높이 근처여야 목이 편해요. 소파에 앉아 눈높이를 재 보고 맞추세요. ":"")+"콘크리트 벽은 앵커로 고정하고, 석고보드 벽은 뒤에 보강재가 있어야 무게를 버텨요.",[tv])}}
  // 통로
  const tg=[];items.forEach((it,i)=>{if(CAT[it.k]&&CAT[it.k].acc)tg.push({n:lab(i),r:it,i})});
  g0.fixtures.filter(f=>f.kind==="kit"||f.kind==="closet").forEach(f=>tg.push({n:f.label,r:f,i:-1}));
  g0.fixtures.filter(f=>f.kind==="bath").forEach(f=>tg.push({n:"화장실 문",r:f.doorRect,i:-1}));
  g0.wins.forEach((w,wi)=>tg.push({n:g0.wins.length>1?`창 ${wi+1}`:"창",r:g0.band(w.side,w.a,w.b-w.a,.02),i:-1,win:1}));
  let minW=9,fails=[];
  for(const t of tg){const rr=reach(t.r);t.w=rr.w;t.k=rr.k;minW=Math.min(minW,rr.w);if(rr.w<STD.pass-1e-6)fails.push(t)}
  fails.sort((a,b)=>a.w-b.w);
  if(!g0.door)add("warn","문 위치가 없어요","구조 그리기에서 문을 표시하면 통로를 점검해요.");
  else if(!fails.length)add("ok",`통로 ${STD.pass*100}cm 이상 확보`,`${g0.door.label}에서 모든 가구와 창까지 몸을 틀지 않고 갈 수 있어요.${minW<1.2?` 가장 좁은 곳은 약 ${Math.round(minW*100)}cm예요.`:""}`);
  else fails.slice(0,3).forEach(t=>{const at=t.w>0?neck(t.k):{x:t.r.x+t.r.w/2,y:t.r.y+t.r.d/2};
    add(t.w<STD.passTight?"bad":"warn",t.w<=0?`${t.n} 앞에 설 자리가 없어요`:`${t.n}까지 가는 길이 약 ${Math.round(t.w*100)}cm로 좁아요`,t.w<=0?"가구에 막혀 다가갈 수 없어요. 주변 가구를 옮겨 길을 내세요.":`기준은 ${STD.pass*100}cm 이상이에요. 빨간 점이 가장 좁은 곳이에요.`,t.i>=0?[t.i]:[],at)});
  // 문
  if(g0.door){const dr=g0.door;
    if(dr.type==="in"){const sw=g0.swing,hp=dr.hinge==="a"?dr.at:dr.at+dr.w,hx=dr.side==="left"?0:dr.side==="right"?W:hp,hy=dr.side==="top"?0:dr.side==="bottom"?D:hp;
      const hit=realI.filter(i=>{const r=items[i],x0=Math.max(r.x,sw.x),y0=Math.max(r.y,sw.y),x1=Math.min(r.x+r.w,sw.x+sw.w),y1=Math.min(r.y+r.d,sw.y+sw.d);if(x0>=x1||y0>=y1)return false;return rdist(hx,hy,{x:x0,y:y0,w:x1-x0,d:y1-y0})<dr.w-.01});
      if(hit.length)add("bad",`문이 열릴 때 ${hit.map(lab).join(", ")}에 걸려요`,"문이 끝까지 열리도록 가구를 옮기세요.",hit,{x:sw.x+sw.w/2,y:sw.y+sw.d/2});else add("ok","문이 끝까지 열려요")}
    else{const z=g0.doorZone,hit=realI.filter(i=>ovl(items[i],z));
      if(hit.length)add("warn",dr.type==="out"?`현관 신발 벗는 자리를 ${hit.map(lab).join(", ")}${josa(lab(hit[hit.length-1]),"이","가")} 차지해요`:`트인 통로를 ${hit.map(lab).join(", ")}${josa(lab(hit[hit.length-1]),"이","가")} 막아요`,"",hit);
      else add("ok",dr.type==="out"?"현관 자리가 비어 있어요":"트인 통로가 비어 있어요",dr.type==="out"?"현관문은 보통 바깥으로 열려서 안쪽 가구와 부딪히지 않아요.":"")}}
  // 창
  const wb=furnI.filter(i=>items[i].tall&&g0.winBands.some(z=>ovl(items[i],z)));
  if(!g0.wins.length)add("warn","창 위치가 없어요","구조 그리기에서 창을 표시하면 채광과 결로를 점검해요.");
  else if(wb.length)add("warn",`키 큰 ${wb.map(lab).join(", ")}${josa(lab(wb[wb.length-1]),"이","가")} 창을 가려요`,"빛과 바람이 줄어요. 창 옆 벽으로 옮기세요.",wb);
  else add("ok","창 앞이 트여 있어요","키 큰 가구가 창을 가리지 않아요.");
  // 외벽
  const extHit=[],tooClose=[];
  for(const i of furnI){const r=items[i];for(const sd of g0.ext){const gap=sd==="top"?r.y:sd==="bottom"?D-(r.y+r.d):sd==="left"?r.x:W-(r.x+r.w);if(gap<.15){if(gap<STD.gap-.001)tooClose.push(i);else if(items[i].tall&&CAT[items[i].k]&&CAT[items[i].k].store)extHit.push(i)}}}
  if(tooClose.length)add("warn",`${[...new Set(tooClose)].map(lab).join(", ")}${josa(lab(tooClose[tooClose.length-1]),"이","가")} 외벽에 딱 붙어 있어요`,`외벽 쪽은 ${STD.gap*100}~10cm 띄워야 뒤에 곰팡이가 덜 생겨요.`,[...new Set(tooClose)]);
  else if(extHit.length)add("warn",`외벽 쪽 ${[...new Set(extHit)].map(lab).join(", ")} 뒤는 곰팡이 주의`,`창이 있는 벽은 겨울에 차가워요. 키 큰 수납가구는 가능하면 안쪽 벽으로, 아니면 10cm 띄우세요.`,[...new Set(extHit)]);
  else if(g0.wins.length)add("ok","외벽 쪽 가구는 띄워 두었어요");
  // 침대
  const bi=items.findIndex(i=>i.k==="bed");
  if(bi>=0){const b=items[bi];
    const under=g0.wins.some(w=>{const z=g0.band(w.side,w.a,w.b-w.a,.35);return ovl(b,z)});
    if(under)add("warn","침대가 창 바로 아래에 있어요","겨울에 창에서 찬 공기가 내려와요. 머리 쪽은 창에서 떨어뜨리세요.",[bi]);
    const ac=g0.points.filter(p=>p.kind==="ac").find(p=>rdist(p.x,p.y,b)<STD.acBed);
    if(ac)add("warn","에어컨 바람이 침대에 바로 닿아요",`에어컨과 침대를 ${STD.acBed*100}cm 이상 떨어뜨리면 잘 때 덜 추워요.`,[bi]);
    if(s&&s.cond&&s.cond.two){const sides=[b.x,W-(b.x+b.w),b.y,D-(b.y+b.d)],long=b.w<b.d?[0,1]:[2,3],free=long.filter(k=>sides[k]>=STD.bedSide).length;
      if(free<2)add("warn","둘이 쓰기엔 침대 한쪽이 막혀 있어요",`둘이 쓰는 침대는 머리를 벽에 붙이고 양옆을 ${STD.bedSide*100}cm 이상 비워야 서로 넘어 다니지 않아요.`,[bi])}}
  // 책상
  const di=items.findIndex(i=>i.k==="desk"||i.k==="ldesk");
  if(di>=0&&g0.wins.length){const dk=items[di],front=g0.winBands.some(z=>ovl(dk,z)),mw=g0.mw;
    const sideLit=mw&&!front&&(mw.side==="top"||mw.side==="bottom"?(dk.x<.2||dk.x+dk.w>W-.2):(dk.y<.2||dk.y+dk.d>D-.2));
    if(front)add("warn","책상이 창 바로 앞이에요","모니터가 역광이 되고 겨울엔 외풍이 들어요. 창 옆 벽이 더 편해요.",[di]);
    else if(sideLit)add("ok","책상에 빛이 옆에서 들어와요","화면 반사와 손 그림자가 적은 자리예요.")}
  // 콘센트
  const outs=g0.points.filter(p=>p.kind==="out");
  if(outs.length){const far=items.map((it,i)=>i).filter(i=>CAT[items[i].k]&&CAT[items[i].k].elec&&Math.min(...outs.map(p=>rdist(p.x,p.y,items[i])))>STD.outletFar);
    if(far.length)add("warn",`${far.map(lab).join(", ")} 가까이에 콘센트가 없어요`,"멀티탭 선이 바닥을 가로지르면 걸려 넘어지기 쉬워요. 콘센트 쪽 벽으로 옮겨 보세요.",far);
    else if(items.some(it=>CAT[it.k]&&CAT[it.k].elec))add("ok","전기 쓰는 가구가 콘센트 가까이에 있어요")}
  // 보일러
  const bz=g0.fixtures.filter(f=>f.kind==="boilzone");
  if(bz.length){const hit=realI.filter(i=>bz.some(z=>ovl(items[i],z)));if(hit.length)add("bad",`보일러·분배기 앞을 ${hit.map(lab).join(", ")}${josa(lab(hit[hit.length-1]),"이","가")} 막아요`,"점검하거나 고칠 때 꼭 열어야 하는 자리예요.",hit);else add("ok","보일러·분배기 앞이 비어 있어요")}
  // 바닥 점유
  const furnA=furnI.reduce((t,i)=>t+P[i].w*P[i].d,0),occ=furnA/Math.max(.5,g0.area-g0.fixArea);
  add(occ>=STD.occBad?"warn":occ>=STD.occWarn?"warn":"ok",`가구가 바닥의 ${Math.round(occ*100)}%를 차지해요`,occ>=STD.occWarn?`${Math.round(STD.occWarn*100)}%가 넘으면 답답해 보이기 시작해요. 한 단계 작은 크기나 낮은 가구를 고려해 보세요.`:"여유 있게 비어 보이는 정도예요.");
  // 현관(문)에서 창까지 시선: 키 큰 가구가 가로막으면 좁아 보인다 (점수에는 넣지 않는 조언)
  let sight=0,tallFace=0;
  if(g0.door&&g0.mw){const dr=g0.door,mw=g0.mw,c0=g0.band(dr.side,dr.at,dr.w,.3),w0=g0.band(mw.side,mw.a,mw.b-mw.a,.3);
    const x0=c0.x+c0.w/2,y0=c0.y+c0.d/2,x1=w0.x+w0.w/2,y1=w0.y+w0.d/2,len=Math.hypot(x1-x0,y1-y0),n=Math.max(2,Math.round(len/.1));
    const blk=realI.filter(i=>items[i].tall&&(()=>{for(let t=0;t<=n;t++){const px=x0+(x1-x0)*t/n,py=y0+(y1-y0)*t/n;if(rdist(px,py,items[i])<.3)return true}return false})());
    sight=blk.length;const opp={left:"right",right:"left",top:"bottom",bottom:"top"}[dr.side];tallFace=realI.filter(i=>items[i].tall&&items[i].wall===opp).length;
    if(blk.length)add("tip",`들어서면 ${blk.map(lab).join(", ")}${josa(lab(blk[blk.length-1]),"이","가")} 창 쪽 시선을 가려요`,"문에서 창까지 시선이 트이면 같은 방도 더 넓어 보여요. 키 큰 가구는 문과 같은 쪽 벽으로 옮기는 게 좋아요.",blk);
    else add("ok","문에서 창까지 시선이 트여 있어요","들어서자마자 창이 보여 방이 넓어 보여요.")}
  // 넓게 빈 바닥(가장 큰 직사각형)
  let maxR=0;const hgt=new Int32Array(nx);
  for(let j=0;j<ny;j++){for(let i=0;i<nx;i++)hgt[i]=gr.occ[j*nx+i]?0:hgt[i]+1;const st=[];for(let i=0;i<=nx;i++){const h=i<nx?hgt[i]:0;let start=i;while(st.length&&st[st.length-1][1]>=h){const [p,ph]=st.pop();maxR=Math.max(maxR,ph*(i-p));start=p}st.push([start,h])}}
  const storage=P.reduce((t,it)=>t+((CAT[it.k]&&CAT[it.k].store)||0)*Math.max(it.w,it.d),0)+g0.fixtures.filter(f=>f.kind==="closet").reduce((t,f)=>t+f.len,0);
  const lvl=checks.filter(c=>c.lvl==="bad"||c.lvl==="warn");
  return{checks,bad:[...bad],marks,m:{sight,tallFace,minW:fails.length?fails[0].w:Math.min(minW,1.2),fails:fails.length,occ,open:maxR*res*res,storage,nBad:lvl.filter(c=>c.lvl==="bad").length,nWarn:lvl.filter(c=>c.lvl==="warn").length,
    desk:di>=0?(checks.some(c=>c.t==="책상에 빛이 옆에서 들어와요")?1:0)-(checks.some(c=>c.t==="책상이 창 바로 앞이에요")?1:0)-(checks.some(c=>c.t.includes("콘센트가 없어요")&&c.items.includes(di))?1:0):0}};
}

/* 배치안 여러 개: 같은 가구로 위치를 여러 번 바꿔 보고 목적별로 가장 좋은 안을 고른다 */
function storageNeed(s){const base={"원룸":1.4,"침실":1.6,"거실":.8,"작업방":.8}[s.room]||1;return s.cond.two?base*1.6:base}
function plans(s,o){
  o=o||{};const N=o.n||28,g0=geometry(s),base=furnList(s),R=s.room;
  const defMode=(R==="침실"||s.cond.two)?"head":"side";
  const run=(list,seed,mode)=>{const L=autoLayout(g0,list,{rng:seed?rngOf(seed):null,bedMode:mode});const A=analyze(g0,L.items,s,{res:.1});return{L,A,list}};
  const search=(list,score,n)=>{let best=null;const modes=list.some(f=>f.k==="bed")?(R==="침실"||s.cond.two?["head"]:["side","head"]):["side"];
    for(let i=0;i<(n||N);i++){const mode=i===0?defMode:modes[i%modes.length];const c=run(list,i?i*7919+13:0,mode);c.sc=score(c);if(!best||c.sc<best.sc)best=c}return best};
  const pen=c=>1000*c.L.missing.length+70*c.A.m.nBad+25*c.A.m.nWarn+(c.A.m.minW<STD.pass?150*(STD.pass-c.A.m.minW):0);
  const out=[];const sig=c=>c.L.items.map(i=>`${i.k}${Math.round(i.x*10)},${Math.round(i.y*10)}`).join("|");
  const fin=(id,label,desc,c,added)=>{const A=analyze(g0,c.L.items,s,{res:.05});return{id,label,desc,items:c.L.items,missing:c.L.missing,added:added||[],a:A,bedMode:c.L.bedMode,sig:sig(c)}};
  const bal=search(base,c=>pen(c)-3*c.A.m.open-8*Math.min(c.A.m.minW,1)-12*c.A.m.desk);
  out.push(fin("base","추천","통로·문·창 기준을 가장 잘 지키는 안",bal));
  const spa=search(base,c=>pen(c)+45*c.A.m.sight+15*c.A.m.tallFace-12*c.A.m.open-6*Math.min(c.A.m.minW,1.2)+(sig(c)===out[0].sig?40:0));
  const b0=out[0].a.m,spaF=fin("open","넓어 보이게","",spa),m1=spaF.a.m;
  if(m1.nBad<=b0.nBad&&(m1.sight<b0.sight||m1.tallFace<b0.tallFace||m1.open>b0.open+.3)){spaF.desc=(m1.sight<b0.sight||m1.tallFace<b0.tallFace?"키 큰 가구를 문 쪽으로 돌려 들어서면 창까지 시선이 트이는 안":"가운데 바닥을 가장 크게 비운 안");out.push(spaF)}
  else out[0].desc="통로·문·창 기준을 지키면서 가운데 바닥도 넓게 비운 안";
  {const add=[],has=k=>base.some(f=>f.k===k),F=ROOMF[R].opts,sc=c=>pen(c)-30*c.A.m.storage-3*c.A.m.open;
    const cand=[["shelf",1],["drawer",0],["bookcase",0],["hanger",0],["wardrobe",1],["cabinet",0]].filter(([k])=>F.includes(k)&&!has(k));
    let list=base.slice(),sto=search(list,sc,12);const b0=sto;
    for(const [k,i] of cand){if(add.length>=2)break;const z=CAT[k].sz[i],nm=nmOf({k,n:CAT[k].n,label:z[0]});
      const t=search(list.concat([{k,n:CAT[k].n,label:z[0],w:z[1],d:z[2],own:false,extra:1}]),sc,12);
      if(!t.L.missing.length&&!t.A.m.fails&&!t.A.m.nBad&&t.A.m.storage>sto.A.m.storage+.1){const f=analyze(g0,t.L.items,s,{res:.05});if(!f.m.fails&&!f.m.nBad){list=t.list;sto=t;add.push(nm)}}}
    if(sto===b0)sto=search(list,sc);
    out.push(fin("store","수납 많이",add.length?`${add.join(", ")}${josa(add[add.length-1],"을","를")} 더해 수납을 늘린 안`:"수납가구를 벽 쪽으로 모은 안",sto,add))}
  if(R!=="거실"&&(s.cond.work||base.some(f=>f.k==="desk"||f.k==="ldesk"))){let list=base.slice(),note="";
    const d=list.findIndex(f=>f.k==="desk");if(d<0&&!list.some(f=>f.k==="ldesk")){const z=CAT.desk.sz[1];list.push({k:"desk",n:"책상",label:z[0],w:z[1],d:z[2],own:false,extra:1});note="책상 120cm를 넣고 "}
    else if(d>=0&&list[d].w<1.4&&!list[d].own){const z=CAT.desk.sz[2];list[d]=Object.assign({},list[d],{label:z[0],w:z[1],d:z[2]});note="책상을 140cm로 키우고 "}
    if(!list.some(f=>f.k==="ochair")&&ROOMF[R].opts.includes("ochair")){const z=CAT.ochair.sz[0];list.push({k:"ochair",n:"사무용 의자",label:z[0],w:z[1],d:z[2],own:false,extra:1})}
    if(!list.some(f=>f.k==="lamp")&&ROOMF[R].opts.includes("lamp")){const z=CAT.lamp.sz[0];list.push({k:"lamp",n:"스탠드 조명",label:z[0],w:z[1],d:z[2],own:false,extra:1})}
    let wk=search(list,c=>pen(c)-40*c.A.m.desk-4*c.A.m.open);
    if(note&&wk.L.missing.some(n=>/책상/.test(n))){wk=search(base,c=>pen(c)-40*c.A.m.desk-4*c.A.m.open);note=""}
    out.push(fin("work","작업 공간 위주",`${note}책상을 빛이 옆에서 드는 자리에 둔 안`,wk))}
  const seen=new Set(),uniq=[];for(const p of out){if(seen.has(p.sig))continue;seen.add(p.sig);uniq.push(p)}
  return{g:g0,list:base,plans:uniq};
}

/* 우리 방 진단 */
function diagnose(s,g0,list,A){
  const issues=[];const add=(a,sev,t,why,free,buy,src)=>issues.push({a,sev,t,why,free,buy,src});
  for(const q of QS){const v=s.ans[q.id];if(v===2||v===1)add(q.a,v===2?q.s:1,q.t,q.why,q.free,q.buy,"ans")}
  const dir=s.dir,fl=s.fl;
  if(fl==="base"){add("damp",3,"반지하라 습기가 많아요","땅과 맞닿은 벽은 여름에도 차가워 결로가 잘 생겨요.","제습기를 상시로 쓰고, 벽에서 가구를 10cm 이상 띄우세요. 옷장 안에는 제습제를 넣어요.","", "str");add("light",2,"반지하라 빛이 적어요","창이 지면 가까이라 들어오는 빛이 적어요.","바탕색을 밝은 웜 화이트로 맞추고 스탠드 조명을 여러 개 두어 어두운 구석을 없애요.","light","str")}
  if(dir==="북")add("light",2,"북향이라 직사광이 거의 없어요","북향은 하루 종일 빛이 고르지만 양이 적고 색이 차가워요.","바탕색은 따뜻한 흰색, 조명은 전구색(3000K 전후)으로 맞춰요.","light","str");
  if(dir==="북"&&fl!=="base")add("damp",1,"북향 외벽은 결로가 잘 생겨요","해가 안 드는 외벽은 겨울에 더 차가워요.","외벽 쪽 가구는 10cm 띄우고 겨울엔 아침저녁 환기를 꼭 해요.","","str");
  if(dir==="서")add("light",1,"서향이라 여름 오후가 덥고 눈부셔요","오후 늦게 낮은 햇빛이 깊숙이 들어와요.","오후에는 암막 커튼이나 블라인드로 빛을 조절해요.","curtain","str");
  if(!g0.wins.length)add("damp",2,"창이 없거나 표시되지 않았어요","창이 없으면 환기와 채광을 모두 기계와 조명에 기대야 해요.","구조 그리기에서 창을 표시해 주세요. 정말 창이 없다면 환풍기를 자주 돌리세요.","","str");
  else if(g0.ext.size===1)add("damp",1,"창이 한쪽 벽에만 있어 맞바람이 안 생겨요","바람이 들어올 곳만 있고 나갈 곳이 없어요.",`환기할 때 ${g0.door&&g0.door.type==="out"?"현관문":"방문"}을 같이 열어 바람길을 만들어요.`,"","str");
  const furnA=list.reduce((t,f)=>t+(f.k==="rug"?0:f.w*f.d*(f.k==="night"&&f.label==="2개"?2:1)),0),occ=furnA/Math.max(.5,g0.area-g0.fixArea);
  if(occ>=STD.occBad)add("flow",3,`고른 가구가 바닥의 ${Math.round(occ*100)}%예요`,"가구가 바닥 절반을 넘으면 어떻게 놓아도 통로가 좁아져요.","가장 덜 쓰는 가구 하나를 빼거나 한 단계 작은 크기로 바꿔 보세요.","fold","str");
  else if(occ>=STD.occWarn)add("flow",1,`고른 가구가 바닥의 ${Math.round(occ*100)}%예요`,`${Math.round(STD.occWarn*100)}%를 넘으면 답답해 보이기 시작해요.`,"키가 낮은 가구를 고르고, 가구 다리가 보이는 디자인을 고르면 덜 답답해 보여요.","","str");
  if(A&&A.miss&&A.miss.length)add("flow",3,`고른 가구가 다 들어가지 않아요`,`${A.miss.join(", ")}${josa(A.miss[A.miss.length-1],"은","는")} 자리가 없어요.`,"크기를 한 단계 줄이거나 하나를 빼보세요.","","str");
  const need=storageNeed(s),have=A?A.storage:0;
  if(have<need*.6)add("store",2,"수납가구가 모자라요",`이 방에는 수납 길이가 약 ${fmt(need,1)}m 필요한데 고른 가구로는 약 ${fmt(have,1)}m예요.`,"'수납 많이' 배치안을 눌러 보세요. 침대 밑과 문 뒤도 수납 자리예요.","store","str");
  else if(have<need)add("store",1,"수납이 조금 빠듯해요",`필요한 수납 길이 약 ${fmt(need,1)}m 중 ${fmt(have,1)}m를 채웠어요.`,"침대 밑 수납함이나 문걸이 수납으로 남은 만큼을 채워요.","store","str");
  const axes=AXES.map(([k,n])=>{const its=issues.filter(i=>i.a===k),asked=QS.filter(q=>q.a===k&&s.ans[q.id]!=null).length,known=asked>0||its.some(i=>i.src==="str");
    return{k,n,v:known?Math.max(15,100-its.reduce((t,i)=>t+i.sev*12,0)):null,asked}});
  const kn=axes.filter(a=>a.v!=null),answered=Object.keys(s.ans).length;
  const score=kn.length>=3?Math.round(kn.reduce((t,a)=>t+a.v,0)/kn.length):null;
  const top=issues.slice().sort((a,b)=>b.sev-a.sev||(a.src==="ans"?-1:1)).slice(0,3);
  return{score,axes,top,issues,answered,occ};
}

/* 바로 할 일 */
function steps(s,g0,pl){
  const ds=DSC[s.style],P=s.budget,st=[],c=s.cond;
  const desc=["bed","sofa","sofabed","desk","ldesk","wardrobe","tv","dining","bookcase"].map(k=>pl.items.find(i=>i.k===k)).filter(i=>i&&SIDES.includes(i.wall)).slice(0,4)
    .map(i=>{const w=i.wall,nm=i.name.replace(/\s*\(.*\)$/,"");return`${nm}${josa(nm,"은","는")} ${g0.ext.has(w)?"창 쪽 벽":g0.door&&w===g0.door.side?"문 쪽 벽":w==="left"?"왼쪽 벽":w==="right"?"오른쪽 벽":w==="top"?"안쪽 벽":"아래쪽 벽"}`});
  if(desc.length)st.push({title:"배치도대로 큰 가구부터",detail:desc.join(", ")+"에 두고 가운데 바닥을 비워요."+(pl.missing.length?` ${pl.missing.join(", ")}${josa(pl.missing[pl.missing.length-1],"은","는")} 자리가 없어 뺐어요.`:""),cost:"0원"});
  st.push({title:"외벽 가구는 5~10cm 띄우기",detail:"창이 있는 벽은 겨울에 차가워 가구 뒤에 결로와 곰팡이가 생기기 쉬워요.",cost:"0원"});
  if(c.work)st.push({title:"책상은 창 옆, 콘센트 가까이",detail:"빛이 옆에서 들어오면 화면 반사와 손 그림자가 줄어요. 스탠드는 쓰는 손 반대쪽에 두세요.",cost:"0원"});
  if(c.two)st.push({title:"침대는 양쪽에서 오르내리게",detail:`머리를 벽에 붙이고 양옆을 ${STD.bedSide*100}cm 이상 비우면 서로 넘어 다니지 않아도 돼요.`,cost:"0원"});
  st.push({title:"러그로 영역 나누기",detail:`${ds.rug} 하나면 쉬는 자리가 생겨 방이 정돈돼 보여요.${c.pet?" 반려동물이 있다면 물세탁되는 짧은 털 제품이 관리가 쉬워요.":""}`,cost:"약 "+CAT.rug.pr[P]});
  st.push({title:"천장등 대신 스탠드 조명",detail:`${ds.lamp}를 대각선 양쪽에 두고 전구색(3000K 전후)으로 맞추면 아늑하고 깊어 보여요.${s.dir==="북"||s.fl==="base"?" 빛이 적은 방일수록 효과가 커요.":""}`,cost:"약 "+CAT.lamp.pr[P]});
  st.push({title:"커튼은 높고 길게",detail:c.rent?"압축봉을 천장 가까이 달고 커튼을 바닥까지 내리면 층고가 높아 보여요. 못이 필요 없어요.":"커튼레일을 천장 가까이 달고 바닥까지 내리면 층고가 높아 보여요.",cost:"약 "+["3~6만원","6~15만원","15~40만원"][P]});
  if(c.pet)st.push({title:"반려동물과 같이 쓰는 방이라면",detail:"전선은 가구 뒤로 정리하고, 화분은 반려동물에게 안전한 종류인지 먼저 확인하세요.",cost:"0원"});
  return st.slice(0,7);
}

/* 쿠팡 파트너스 상품 찾기 */
const priceOf=p=>{const m=String(p.price||"").replace(/,/g,"").match(/(\d+)\s*원/);if(!m)return 0;let v=+m[1];if(/개당/.test(p.price)){const c=String(p.item).match(/(\d)개/);if(c)v*=+c[1]}return v};
const rangeMid=t=>{const m=String(t).match(/(\d+)~(\d+)만원/);return m?(+m[1]+ +m[2])/2*10000:0};
const TAG={
 store:p=>/수납|서랍|선반|트롤리|침대 밑/.test(p.cat+p.item)&&!/협탁|책장/.test(p.item),hang:p=>/행거|문걸이/.test(p.item),doorhang:p=>/문걸이/.test(p.item),
 light:p=>p.cat==="조명"||/무드등|스탠드|조명/.test(p.item),lamp:p=>/스탠드/.test(p.item)&&!/탁상|테이블|협탁/.test(p.item+p.name),curtain:p=>p.cat==="커튼",rug:p=>p.cat==="러그"||/러그/.test(p.item),
 fabric:p=>/쿠션|블랭킷|이불|침구/.test(p.item),fold:p=>/접이식|트롤리/.test(p.item),
 bed:p=>p.cat==="침대",sofa:p=>p.cat==="소파",armchair:p=>p.cat==="의자",shelf:p=>/선반/.test(p.item),bookcase:p=>/책장|선반/.test(p.item),drawer:p=>/서랍/.test(p.item)&&!/협탁/.test(p.item),
 hanger:p=>/행거/.test(p.item),night:p=>/협탁/.test(p.item)&&!/스탠드/.test(p.item),side:p=>/사이드테이블/.test(p.item),lowtable:p=>/좌식/.test(p.item),mirror:p=>/거울/.test(p.item),plant:p=>p.cat==="식물",deco:p=>p.cat==="소품"||/쿠션/.test(p.item)};
const FTAG={bed:"bed",sofa:"sofa",sofabed:"sofa",armchair:"armchair",sofa1:"armchair",shelf:"shelf",bookcase:"bookcase",drawer:"drawer",hanger:"hanger",night:"night",side:"side",lowtable:"lowtable",mirror:"mirror",lamp:"lamp",plant:"plant",rug:"rug"};
function findProd(cat,style,tag,used){
  if(!cat||!TAG[tag])return null;const ok=p=>p&&/^https:\/\/link\.coupang\.com\//.test(p.link||"")&&TAG[tag](p)&&!(used&&used.has(p.link));
  const st=(cat.styles&&cat.styles[style])||[];let p=st.find(ok);if(p)return p;
  for(const g of (cat.oneroom||[])){p=(g.items||[]).find(ok);if(p)return p}
  return null;
}
function shop(s,list,cat){
  const P=s.budget,ds=DSC[s.style],used=new Set(),rows=[];
  const row=(item,why,tag,pr,qty)=>{const p=tag?findProd(cat,s.style,tag,used):null;if(p)used.add(p.link);rows.push({item,why,p,range:pr,qty:qty||1,v:p?priceOf(p):rangeMid(pr)*(qty||1)})};
  const mine=list.filter(f=>!f.own&&f.k!=="rug"&&f.k!=="lamp");
  mine.forEach(f=>row(nmOf(f)+(f.k==="night"&&f.label==="2개"?" 2개":""),f.auto?"재택근무라 넣은 가구":f.extra?"배치안에 더한 가구":"고른 가구",FTAG[f.k],CAT[f.k].pr[P]));
  const own=list.filter(f=>f.own);
  if(!list.some(f=>f.k==="rug"&&f.own))row(ds.rug,"영역 구분, 바닥 소음 완화","rug",CAT.rug.pr[P]);
  if(!list.some(f=>f.k==="lamp"&&f.own))row(`${ds.lamp} (전구색)`,"천장등 대신 아늑한 빛","lamp",CAT.lamp.pr[P]);
  row((s.cond.rent?"압축봉 + ":"커튼레일 + ")+ds.cur,"층고가 높아 보이는 효과","curtain",["3~6만원","6~15만원","15~40만원"][P]);
  if(!list.some(f=>f.k==="shelf"||f.k==="bookcase"||f.k==="drawer"))row(ds.shelf,"바닥 짐을 위로","store",CAT.shelf.pr[P]);
  row(ds.deco,"10% 포인트 색","deco",["2~5만원","5~10만원","10~20만원"][P]);
  const total=rows.reduce((t,r)=>t+r.v,0),cap=BCAP[P];
  return{rows,own,total,cap,linked:rows.filter(r=>r.p).length};
}

/* 평면도 SVG: o.sel 선택 번호, o.bad 경고 번호 배열, o.marks 빨간 점, o.edit 편집 중 */
function planSvg(g0,items,o){
  o=o||{};const U=100,ink="#2B2622",W=g0.W*U,H=g0.D*U,dr=g0.door,bad=new Set(o.bad||[]);
  const out=dr&&dr.type==="out"?dr.w*U+14:0;const m={top:54,right:46,bottom:54,left:58};if(dr&&out)m[dr.side]=Math.max(m[dr.side],out+26);const bo={top:0,right:0,bottom:0,left:0};(g0.balc||[]).forEach(b=>{bo[b.side]=b.d*U;m[b.side]=Math.max(m[b.side],b.d*U+50)});
  const VW=W+m.left+m.right,VH=H+m.top+m.bottom,X=x=>m.left+x*U,Y=y=>m.top+y*U,f1=v=>v.toFixed(1);
  const wallPt=(side,p,k)=>side==="top"?[X(p),Y(0)-k]:side==="bottom"?[X(p),Y(g0.D)+k]:side==="left"?[X(0)-k,Y(p)]:[X(g0.W)+k,Y(p)];
  const ln=(a,b,sw,c,dash)=>`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c||ink}" stroke-width="${sw}"${dash?` stroke-dasharray="${dash}"`:""}/>`;
  const lab=(p,t,side,sz)=>{const v=side==="left"||side==="right";return`<text x="${f1(p[0])}" y="${f1(p[1])}" font-size="${sz||19}" text-anchor="middle" dominant-baseline="central" fill="${ink}"${v?` transform="rotate(-90 ${f1(p[0])} ${f1(p[1])})"`:""}>${esc(t)}</text>`};
  let s="";
  (g0.balc||[]).forEach(b=>{const d=b.d*U,r=b.side==="top"?[X(b.a),Y(0)-d,(b.b-b.a)*U,d]:b.side==="bottom"?[X(b.a),Y(g0.D),(b.b-b.a)*U,d]:b.side==="left"?[X(0)-d,Y(b.a),d,(b.b-b.a)*U]:[X(g0.W),Y(b.a),d,(b.b-b.a)*U];
    s+=`<rect x="${f1(r[0])}" y="${f1(r[1])}" width="${f1(r[2])}" height="${f1(r[3])}" fill="#F1EDE6" stroke="#8C7B6B" stroke-width="2" stroke-dasharray="7 5"/>`+lab([r[0]+r[2]/2,r[1]+r[3]/2],"베란다",b.side,16).replace('fill="#2B2622"','fill="#6F6459"')});
  s+=`<rect x="${X(0)}" y="${Y(0)}" width="${W}" height="${H}" fill="#FBF8F3"/>`;
  g0.fixtures.forEach(f=>{const x=X(f.x),y=Y(f.y),w=f.w*U,h=f.d*U;
    if(f.kind==="kit")s+=`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#DDD4C7" stroke="${ink}" stroke-width="2"/><text x="${f1(x+w/2)}" y="${f1(y+h/2)}" font-size="16" text-anchor="middle" dominant-baseline="central" fill="#5E4130">주방</text>`;
    else if(f.kind==="closet")s+=`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#E6DDD0" stroke="${ink}" stroke-width="2"/>${ln([x,y],[x+w,y+h],1,"#8C7B6B")}<text x="${f1(x+w/2)}" y="${f1(y+h/2)}" font-size="15" text-anchor="middle" dominant-baseline="central" fill="#5E4130" paint-order="stroke" stroke="#E6DDD0" stroke-width="5">붙박이장</text>`;
    else if(f.kind==="bath"){const dd=f.door,v=f.side==="left"||f.side==="right";
      s+=`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#E4EAEC" stroke="${ink}" stroke-width="5"/>`;
      const p1=f.side==="top"?[X(dd.a),Y(dd.dep)]:f.side==="bottom"?[X(dd.a),Y(g0.D-dd.dep)]:f.side==="left"?[X(dd.dep),Y(dd.a)]:[X(g0.W-dd.dep),Y(dd.a)],p2=v?[p1[0],p1[1]+(dd.b-dd.a)*U]:[p1[0]+(dd.b-dd.a)*U,p1[1]];
      const k=(dd.b-dd.a)*U,inw=f.side==="top"||f.side==="left"?-1:1,lf=v?[p1[0]+inw*k,p1[1]]:[p1[0],p1[1]+inw*k];
      s+=ln(p1,p2,7,"#E4EAEC")+ln(p1,lf,2)+`<path d="M${f1(p2[0])} ${f1(p2[1])} A${f1(k)} ${f1(k)} 0 0 ${(f.side==="top"||f.side==="right")?1:0} ${f1(lf[0])} ${f1(lf[1])}" fill="none" stroke="${ink}" stroke-width="1.3" stroke-dasharray="4 4"/>`;
      s+=`<text x="${f1(x+w/2)}" y="${f1(y+h/2)}" font-size="16" text-anchor="middle" dominant-baseline="central" fill="#4E5E64">화장실</text>`}
    else if(f.kind==="tile")s+=`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#ECE8E2"/><text x="${f1(x+w/2)}" y="${f1(y+h/2)}" font-size="15" text-anchor="middle" dominant-baseline="central" fill="#6F6459">현관</text>`;
    else if(f.kind==="boilzone")s+=`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="none" stroke="#9C7A4B" stroke-width="1.5" stroke-dasharray="4 4"/>`});
  const rk=x=>x.rug?0:isWM(x)?2:1,its=items.map((it,i)=>[it,i]).sort((a,b)=>rk(a[0])-rk(b[0]));const lbs=[];let hdl="";
  its.forEach(([it,i])=>{const x=X(it.x),y=Y(it.y),w=it.w*U,h=it.d*U,fs=Math.min(w,h)<44?15:22,isB=bad.has(i),isS=o.sel===i;
    if(it.k==="wall"){s+=`<g class="it${isS?" sel":""}" data-i="${i}"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${isB?"#C0392B":"#4A4039"}" stroke="${isS?"#C7862B":"none"}" stroke-width="${isS?4:0}"/><rect x="${f1(x-6)}" y="${f1(y-6)}" width="${f1(w+12)}" height="${f1(h+12)}" fill="transparent"/></g>`;return}
    if(isWM(it)){const th=Math.min(w,h),cx=x+w/2,cy=y+h/2,vt=w<h,sg=vt?(cx<X(g0.W/2)?1:-1):(cy<Y(g0.D/2)?1:-1);let lx=th<34?(vt?cx+sg*(w/2+15):cx):cx,ly=th<34?(vt?cy:cy+sg*(h/2+15)):cy;
      for(let n=0;n<6&&lbs.some(p=>Math.abs(p[0]-lx)<20&&Math.abs(p[1]-ly)<20);n++){if(vt)lx+=sg*22;else ly+=sg*22}lbs.push([lx,ly]);
      s+=`<g class="it wmi${isS?" sel":""}" data-i="${i}"><rect x="${f1(x-8)}" y="${f1(y-8)}" width="${f1(w+16)}" height="${f1(h+16)}" fill="transparent"/><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(Math.max(h,1))}" fill="${th<12?(isB?"#C0392B":isS?"#8F5F33":"#6B5E52"):"#FBF7F0"}" stroke="${isB?"#C0392B":isS?"#8F5F33":ink}" stroke-width="${isB||isS?3:1.6}" stroke-dasharray="${th<12?"none":"6 4"}"/>`
        +`<text x="${f1(lx)}" y="${f1(ly)}" font-size="15" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${isB?"#C0392B":ink}" paint-order="stroke" stroke="#fff" stroke-width="4">${ltr(i)}</text></g>`;return}
    const ang=angOf(it),cxp=x+w/2,cyp=y+h/2,rt=ang?` transform="rotate(${f1(ang)} ${f1(cxp)} ${f1(cyp)})"`:"",fc=faceOf(g0,items,i);
    // 등(머리·등받이) 쪽 표시: 돌리면 방향이 보이게
    const strip=(dep,fill,st)=>{const t=Math.min(dep*U,(fc%2?w:h)*.45),r=fc===0?[x,y,w,t]:fc===1?[x+w-t,y,t,h]:fc===2?[x,y+h-t,w,t]:[x,y,t,h];return`<rect x="${f1(r[0]+2)}" y="${f1(r[1]+2)}" width="${f1(Math.max(1,r[2]-4))}" height="${f1(Math.max(1,r[3]-4))}" rx="3" fill="${fill}" stroke="${st}" stroke-width="1.2"/>`};
    const mk=/^(bed|bunk|mattress)$/.test(it.k)?strip(.32,"#FFFFFF","rgba(43,38,34,.45)"):/sofa|armchair|recliner|chair/.test(it.k)?strip(/^(ochair|dchair|gchair)$/.test(it.k)?.12:.2,"rgba(143,95,51,.3)","none"):/^(tv|piano|treadmill)$/.test(it.k)?strip(.06,"rgba(43,38,34,.55)","none"):"";
    s+=`<g class="it${isS?" sel":""}" data-i="${i}"><g${rt}><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${it.col?mixW(it.col,it.rug?.72:.6):it.rug?"#EFE4D2":it.own?"#E9E3DA":"#F1E6D6"}" stroke="${isB?"#C0392B":isS?"#8F5F33":ink}" stroke-width="${isB||isS?3.5:2}"${it.rug?' stroke-dasharray="7 5"':""}/>${mk}</g>`
      +`<text x="${f1(it.rug&&!ang?x+w-18:cxp)}" y="${f1(it.rug&&!ang?y+h-16:cyp)}" font-size="${fs}" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${isB?"#C0392B":ink}">${ltr(i)}</text></g>`;
    // 고른 가구: 앞쪽에 돌리기 손잡이
    if(isS&&o.edit&&!(CAT[it.k]&&CAT[it.k].struct)){const k=26,e=fc===0?[cxp,y+h]:fc===1?[x,cyp]:fc===2?[cxp,y]:[x+w,cyp],hp=fc===0?[cxp,y+h+k]:fc===1?[x-k,cyp]:fc===2?[cxp,y-k]:[x+w+k,cyp];
      hdl+=`<g class="rh" data-rh="${i}"${rt}><line x1="${f1(e[0])}" y1="${f1(e[1])}" x2="${f1(hp[0])}" y2="${f1(hp[1])}" stroke="#8F5F33" stroke-width="2"/><circle cx="${f1(hp[0])}" cy="${f1(hp[1])}" r="20" fill="transparent"/><circle cx="${f1(hp[0])}" cy="${f1(hp[1])}" r="12" fill="#fff" stroke="#8F5F33" stroke-width="2.5"/>`
        +`<path d="M${f1(hp[0]+5.5)} ${f1(hp[1]-2.5)} A6 6 0 1 0 ${f1(hp[0]+4)} ${f1(hp[1]+4.5)}" fill="none" stroke="#8F5F33" stroke-width="2.2"/><path d="M${f1(hp[0]+2.5)} ${f1(hp[1]-5)} l4.5 2.6 l-0.6 -5.2z" fill="#8F5F33"/></g>`}});
  s+=`<rect x="${X(0)}" y="${Y(0)}" width="${W}" height="${H}" fill="none" stroke="${ink}" stroke-width="8"/>`;
  (g0.bathWins||[]).forEach(w=>{s+=ln(wallPt(w.side,w.a,0),wallPt(w.side,w.b,0),12,"#fff")+ln(wallPt(w.side,w.a,-4),wallPt(w.side,w.b,-4),2)+ln(wallPt(w.side,w.a,4),wallPt(w.side,w.b,4),2)});
  g0.wins.forEach((w,wi)=>{const a=wallPt(w.side,w.a,0),b=wallPt(w.side,w.b,0);s+=ln(a,b,12,"#fff")+ln(wallPt(w.side,w.a,-4),wallPt(w.side,w.b,-4),2)+ln(wallPt(w.side,w.a,4),wallPt(w.side,w.b,4),2)+lab(wallPt(w.side,(w.a+w.b)/2,24),g0.wins.length>1?`창 ${wi+1}`:"창",w.side)});
  if(dr){const a=wallPt(dr.side,dr.at,0),b=wallPt(dr.side,dr.at+dr.w,0);s+=ln(a,b,12,"#fff");
    if(dr.type==="open")s+=ln(a,b,2,ink,"8 6");
    else{const hp=dr.hinge==="a"?dr.at:dr.at+dr.w,ep=dr.hinge==="a"?dr.at+dr.w:dr.at,k=dr.type==="in"?-dr.w*U:dr.w*U,H0=wallPt(dr.side,hp,0),E=wallPt(dr.side,ep,0),Lf=wallPt(dr.side,hp,k);
      const cr=(E[0]-H0[0])*(Lf[1]-H0[1])-(E[1]-H0[1])*(Lf[0]-H0[0]);
      s+=ln(H0,Lf,2.5)+`<path d="M${f1(E[0])} ${f1(E[1])} A${f1(dr.w*U)} ${f1(dr.w*U)} 0 0 ${cr>0?1:0} ${f1(Lf[0])} ${f1(Lf[1])}" fill="none" stroke="${ink}" stroke-width="1.5" stroke-dasharray="5 4"/>`}
    const lp=dr.type==="out"?wallPt(dr.side,dr.at+dr.w/2,-22):wallPt(dr.side,dr.at+dr.w/2,24);if(dr.type!=="out")s+=lab(lp,dr.label,dr.side);else s+=lab(wallPt(dr.side,dr.at+dr.w+.35,24),dr.label,dr.side,16)}
  g0.points.forEach(p=>{const q=wallPt(p.side,p.pos,0),v=p.side==="left"||p.side==="right";
    if(p.kind==="out")s+=`<g><circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="9" fill="#fff" stroke="${ink}" stroke-width="1.8"/><circle cx="${f1(q[0]-3)}" cy="${f1(q[1])}" r="1.5" fill="${ink}"/><circle cx="${f1(q[0]+3)}" cy="${f1(q[1])}" r="1.5" fill="${ink}"/></g>`;
    else if(p.kind==="ac"){s+=`<rect x="${f1(q[0]-(v?7:26))}" y="${f1(q[1]-(v?26:7))}" width="${v?14:52}" height="${v?52:14}" rx="3" fill="#E3EEF2" stroke="${ink}" stroke-width="1.8"/>`+lab(wallPt(p.side,p.pos,22),"에어컨",p.side,13)}
    else s+=`<rect x="${f1(q[0]-11)}" y="${f1(q[1]-11)}" width="22" height="22" fill="#F3E6CF" stroke="#9C7A4B" stroke-width="2"/><text x="${f1(q[0])}" y="${f1(q[1])}" font-size="12" text-anchor="middle" dominant-baseline="central" fill="#5E4130">보</text>`});
  (o.marks||[]).forEach(p=>{s+=`<circle cx="${f1(X(p.x))}" cy="${f1(Y(p.y))}" r="11" fill="#C0392B" fill-opacity=".18" stroke="#C0392B" stroke-width="2.5"/>`});
  s+=`<g class="dims">${o.edit&&o.sel>=0&&items[o.sel]?dimsSvg(g0,items,o.sel,m.left,m.top,U):""}</g>`+hdl;
  s+=lab([X(g0.W/2),Y(0)-bo.top-(g0.wins.some(w=>w.side==="top")||(dr&&dr.side==="top")?44:24)],`${Math.round(g0.W*100)}cm`,"top",15).replace('fill="#2B2622"','fill="#6F6459"');
  s+=lab([X(0)-bo.left-(g0.wins.some(w=>w.side==="left")||(dr&&dr.side==="left")?44:26),Y(g0.D/2)],`${Math.round(g0.D*100)}cm`,"left",15).replace('fill="#2B2622"','fill="#6F6459"');
  return`<svg viewBox="0 0 ${Math.round(VW)} ${Math.round(VH)}" role="img" aria-label="가구 배치 평면도${o.edit?" (편집 중)":""}" data-ml="${m.left}" data-mt="${m.top}" data-u="${U}"><g font-family="Pretendard Variable, Pretendard, -apple-system, sans-serif">${s}</g></svg>`;
}

/* 입체 미리보기(비스듬히 위에서 본 모습) */
function isoSvg(g0,items,style){
  const pal=PAL[style]||PAL["미니멀"],S=78,c30=Math.cos(Math.PI/6),s30=.5,WH=2.4;
  const P=(x,y,z)=>[(x-y)*c30*S,(x+y)*s30*S-z*S];
  const tint=(hex,t)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.round(v+(255-v)*t);return"#"+[n>>16&255,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,"0")).join("")};
  const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(v*k)));return`rgb(${f(n>>16&255)},${f(n>>8&255)},${f(n&255)})`};
  const poly=(pts,fill,st)=>`<polygon points="${pts.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ")}" fill="${fill}"${st?` stroke="${st}" stroke-width="1"`:""} stroke-linejoin="round"/>`;
  const W=g0.W,D=g0.D;let s="";
  (g0.balc||[]).forEach(b=>{const r=b.side==="top"?[b.a,-b.d,b.b-b.a,b.d]:b.side==="bottom"?[b.a,D,b.b-b.a,b.d]:b.side==="left"?[-b.d,b.a,b.d,b.b-b.a]:[W,b.a,b.d,b.b-b.a];s+=poly([P(r[0],r[1],0),P(r[0]+r[2],r[1],0),P(r[0]+r[2],r[1]+r[3],0),P(r[0],r[1]+r[3],0)],"#EDE7DE","#B9AD9E")});
  const wallC=pal[0][1];
  s+=poly([P(0,0,0),P(0,0,WH),P(W,0,WH),P(W,0,0)],shade(wallC,.97),"#B9AD9E");
  s+=poly([P(0,0,0),P(0,0,WH),P(0,D,WH),P(0,D,0)],shade(wallC,.9),"#B9AD9E");
  g0.wins.filter(w=>w.side==="top"||w.side==="left").forEach(w=>{const z0=.85,z1=2.15;
    s+=w.side==="top"?poly([P(w.a,0,z0),P(w.a,0,z1),P(w.b,0,z1),P(w.b,0,z0)],"#E3EEF2","#8FA3AA"):poly([P(0,w.a,z0),P(0,w.a,z1),P(0,w.b,z1),P(0,w.b,z0)],"#DCE8EC","#8FA3AA")});
  s+=poly([P(0,0,0),P(W,0,0),P(W,D,0),P(0,D,0)],"#E2CBA8","#B9986E");
  const boxes=g0.fixtures.filter(f=>f.kind==="kit"||f.kind==="closet"||f.kind==="bath").map(f=>({x:f.x,y:f.y,w:f.w,d:f.d,h:f.kind==="kit"?.85:f.kind==="bath"?2.3:2.3,col:f.kind==="kit"?"#D6CDC0":f.kind==="bath"?"#DCE4E7":"#E6DDD0",lab:""}))
    .concat(items.map((it,i)=>{it=aabb(it);const c=CAT[it.k]||{h:.5};const col=it.k==="wall"?"#D8CFC2":it.rug?tint(pal[2][1],.55):/bed|sofa/.test(it.k)?pal[0][1]:it.k==="plant"?"#7E9A82":it.k==="lamp"?pal[2][1]:/chair|sofa1|armchair/.test(it.k)?tint(pal[1][1],.35):pal[1][1];return{x:it.x,y:it.y,w:it.w,d:it.d,h:it.rug?.015:(it.h||c.h),z:zOf(it),col:isWM(it)?(it.k==="wtv"?"#2E2B29":it.k==="frame"?"#EDE6DA":it.k==="wmirror"?"#DDE6EA":col):col,rug:it.rug,k:it.k,lab:ltr(i)}}));
  boxes.sort((a,b)=>(a.rug?-1:0)-(b.rug?-1:0)||(a.x+a.w/2+a.y+a.d/2)-(b.x+b.w/2+b.y+b.d/2));
  boxes.forEach(b=>{const {x,y,w,d}=b,z=b.z||0,h=z+b.h,top=b.col;
    if(b.k==="lamp"){const cx=x+w/2,cy=y+d/2;s+=`<line x1="${P(cx,cy,0)[0].toFixed(1)}" y1="${P(cx,cy,0)[1].toFixed(1)}" x2="${P(cx,cy,h-.25)[0].toFixed(1)}" y2="${P(cx,cy,h-.25)[1].toFixed(1)}" stroke="#2B2622" stroke-width="2"/>`+poly([P(cx-.15,cy+.15,h-.3),P(cx+.15,cy-.15,h-.3),P(cx+.1,cy-.1,h),P(cx-.1,cy+.1,h)],"#F6E7C8","#8C7B6B");return}
    s+=poly([P(x,y+d,z),P(x+w,y+d,z),P(x+w,y+d,h),P(x,y+d,h)],shade(top,.84),"rgba(43,38,34,.35)");
    s+=poly([P(x+w,y,z),P(x+w,y+d,z),P(x+w,y+d,h),P(x+w,y,h)],shade(top,.72),"rgba(43,38,34,.35)");
    s+=poly([P(x,y,h),P(x+w,y,h),P(x+w,y+d,h),P(x,y+d,h)],shade(top,1),"rgba(43,38,34,.35)");
    if(b.k==="bed"){const pl=.42;let r;if(w>d){r=x<W-(x+w)?[x,y,pl,d]:[x+w-pl,y,pl,d]}else{r=y<D-(y+d)?[x,y,w,pl]:[x,y+d-pl,w,pl]}
      s+=poly([P(r[0],r[1],h+.01),P(r[0]+r[2],r[1],h+.01),P(r[0]+r[2],r[1]+r[3],h+.01),P(r[0],r[1]+r[3],h+.01)],"#FFFFFF","rgba(43,38,34,.25)")}
    if(b.lab&&!b.rug){const c=P(x+w/2,y+d/2,h);s+=`<text x="${c[0].toFixed(1)}" y="${(c[1]+5).toFixed(1)}" font-size="15" font-weight="700" text-anchor="middle" fill="#2B2622" paint-order="stroke" stroke="rgba(255,255,255,.85)" stroke-width="4">${b.lab}</text>`}});
  const xs=[P(0,0,WH),P(W,0,0),P(0,D,0),P(W,D,0),P(0,0,0),P(W,0,WH),P(0,D,WH)],mnx=Math.min(...xs.map(p=>p[0]))-16,mxx=Math.max(...xs.map(p=>p[0]))+16,mny=Math.min(...xs.map(p=>p[1]))-16,mxy=Math.max(...xs.map(p=>p[1]))+16;
  return`<svg viewBox="${mnx.toFixed(0)} ${mny.toFixed(0)} ${(mxx-mnx).toFixed(0)} ${(mxy-mny).toFixed(0)}" role="img" aria-label="가구 배치 입체 미리보기"><g font-family="Pretendard Variable, Pretendard, -apple-system, sans-serif">${s}</g></svg>`;
}

/* 공유 주소용 (상태 → 짧은 문자열) */
const b64e=str=>{const u=typeof TextEncoder!=="undefined"?new TextEncoder().encode(str):Buffer.from(str,"utf8");let b="";u.forEach(c=>b+=String.fromCharCode(c));return(typeof btoa!=="undefined"?btoa(b):Buffer.from(b,"binary").toString("base64")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
const b64d=t=>{t=t.replace(/-/g,"+").replace(/_/g,"/");const bin=typeof atob!=="undefined"?atob(t):Buffer.from(t,"base64").toString("binary");const u=Uint8Array.from(bin,c=>c.charCodeAt(0));return typeof TextDecoder!=="undefined"?new TextDecoder().decode(u):Buffer.from(u).toString("utf8")};
function encode(s,view){const o={r:s.room,w:s.W,d:s.D,o:s.ops.map(p=>p.k[0]+(p.k==="closet"?"c":p.k==="boil"?"b":p.k==="out"?"o":p.k==="ac"?"a":p.k==="kit"?"k":p.k==="door"?"d":p.k==="bath"?"t":p.k==="balc"?"v":"w")+SIDES.indexOf(p.side)+p.seg).join(""),t:s.dtype,bd:s.bathD,vd:s.balcD,di:s.dir,fl:s.fl,
  f:Object.entries(s.furn).map(([k,v])=>[k,v[0],v[1]]),c:[s.cond.rent,s.cond.work,s.cond.pet,s.cond.two].join(""),a:QS.map(q=>s.ans[q.id]==null?"-":s.ans[q.id]).join(""),s:STYLES.indexOf(s.style),b:s.budget};
  if(view)o.v=view;return b64e(JSON.stringify(o))}
function decode(t){try{const o=JSON.parse(b64d(t));const K={w:"win",d:"door",k:"kit",c:"closet",a:"ac",o:"out",b:"boil",t:"bath",v:"balc"};const ops=[];String(o.o||"").replace(/[a-z]([wdkcaobtv])(\d)(\d)/g,(m,k,sd,sg)=>{ops.push({k:K[k],side:SIDES[+sd],seg:+sg})});
  const furn={};(o.f||[]).forEach(([k,i,w])=>{furn[k]=[i,w]});const c=String(o.c||"1000");const ans={};String(o.a||"").split("").forEach((v,i)=>{if(QS[i]&&v!=="-")ans[QS[i].id]=+v});
  return{s:normalize({room:o.r,W:o.w,D:o.d,ops,dtype:o.t,bathD:o.bd,balcD:o.vd,dir:o.di,fl:o.fl,furn,cond:{rent:+c[0]||0,work:+c[1]||0,pet:+c[2]||0,two:+c[3]||0},ans,style:STYLES[o.s]||"북유럽 내추럴",budget:o.b}),view:o.v||null}}catch(e){return null}}

/* 한 번에: 입력 → 결과 묶음 */
function run(s,cat,o){
  s=normalize(s);const P=plans(s,o),g0=P.g,b=P.plans[0];
  const D=diagnose(s,g0,P.list,{storage:Math.max(...P.plans.filter(p=>p.id==="base").map(p=>p.a.m.storage)),miss:b.missing});
  return{s,g:g0,list:P.list,plans:P.plans,diag:D,steps:steps(s,g0,b),shop:shop(s,P.list,cat),pal:PAL[s.style]};
}

G.JGPlan={STD,SIDES,SEG,CAT,ROOMF,ROOMS,TOOLS,PAL,STYLES,DSC,BUDGET,DIRS,FLOORS,QS,AXES,defaults,normalize,geometry,furnList,autoLayout,analyze,plans,diagnose,steps,shop,findProd,priceOf,planSvg,isoSvg,encode,decode,run,pyToWD,nmOf,esc,fmt,won,josa,isWM,zOf,hOf,ltr,wallSegs,wallSnap,edgeSnap,aabb,corners,ovlR,faceOf,angleOf,rotTo,oddOf,sizesOf,gapsOf,dimsSvg};
if(typeof module!=="undefined"&&module.exports)module.exports=G.JGPlan;
})(typeof window!=="undefined"?window:globalThis);
