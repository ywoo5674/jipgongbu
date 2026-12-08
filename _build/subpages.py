# 소개·개인정보·연락처·글 페이지를 만든다 (assets/sub.css 사용). 고친 뒤 `python3 _build/subpages.py`
import json, html, pathlib
R=pathlib.Path(__file__).resolve().parent.parent
EMAIL='ywoo5677@naver.com'
GA=(R/'_build'/'parts'/'ga.html').read_text(encoding='utf-8')
DRAWER=(R/'_build'/'parts'/'drawer.html').read_text(encoding='utf-8')
import hashlib
def ver(f): return hashlib.md5((R/f).read_bytes()).hexdigest()[:8]
SUBV, NAVV = ver('assets/sub.css'), ver('assets/nav.js')
EN={'소개':'About','개인정보처리방침':'Privacy','연락처':'Contact','인테리어 · 원룸':'Journal','집 구하기 · 채광':'Journal','인테리어 · 침실':'Journal','인테리어 · 배치':'Journal'}
def page(path,title,desc,kick,h1,meta,body,article=None,modified=None):
    url='https://jipgongbu.co.kr/'+path
    ld=''
    if article:
        ld='<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@type":"Article","headline":h1,"description":desc,"datePublished":article,"dateModified":modified or article,"author":{"@type":"Person","name":"집공부 운영자"},"publisher":{"@type":"Organization","name":"jipgongbu 집공부"},"mainEntityOfPage":url},ensure_ascii=False).replace('<','\\u003c')+'</script>\n'
    doc=f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>document.documentElement.classList.add('js')</script>
{GA}<title>{html.escape(title)} | jipgongbu 집공부</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="{'article' if article else 'website'}">
<meta property="og:site_name" content="jipgongbu 집공부">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{url}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,400;1,500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/sub.css?v={SUBV}">
<script src="/assets/nav.js?v={NAVV}" defer></script>
{ld}</head>
<body>
<header class="top">
  <div class="bar">
    <button class="mbtn" type="button" aria-label="메뉴 열기" aria-expanded="false" aria-controls="drawer"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    <a class="logo" href="/" aria-label="jipgongbu 집공부 홈"><span class="wm">jipgongbu</span><span class="wmk">집공부</span></a>
    <nav aria-label="주요 메뉴"><a href="/planner/" class="hl">AI 인테리어</a><a href="/taste/">성향 테스트</a><a href="/picks/" class="hl">추천 가구</a><a href="/oneroom/">원룸 꾸미기</a><a href="/journal/">집 상식</a><a href="/checklist/">체크리스트</a><a href="/calc/">평수 계산기</a></nav>
  </div>
  <div class="hero"><div class="kick">{('<span class="en">'+EN.get(kick,'')+'</span>') if EN.get(kick) else ''}{kick}</div><h1>{h1}</h1><div class="meta">{meta}</div></div>
</header>
<div class="paper"><main>
{body}
</main></div>
<footer><div><span>© 2026 jipgongbu 집공부</span><span><a href="/about/">소개</a> · <a href="/privacy/">개인정보처리방침</a> · <a href="/contact/">연락처</a></span></div></footer>
{DRAWER}</body>
</html>
'''
    out=R/path/'index.html'; out.parent.mkdir(parents=True,exist_ok=True); out.write_text(doc)

page('about/','사이트 소개','집공부는 현직 건축 실무자가 도면과 현장 기준으로 집·인테리어 상식을 정리하는 사이트입니다.','소개','집공부를 소개합니다','현직 건축 실무자가 운영합니다',f'''
<p class="lead">집공부(jipgongbu)는 건축회사에서 도면을 그리고 현장을 보는 실무자가 운영하는 집·인테리어 상식 사이트입니다.</p>
<p>매일 도면과 현장을 보면서, 정작 집을 구하고 꾸미는 사람들에게 필요한 정보는 어렵거나 흩어져 있다는 걸 자주 느꼈습니다. 곰팡이는 왜 모서리에만 생기는지, 광고 속 "25평"이 왜 실제로는 더 작은지, 원룸 가구를 어떻게 놓아야 덜 좁은지 같은 것들입니다. 이 사이트는 그런 내용을 쉬운 말로 정리합니다.</p>
<h2>이 사이트에서 하는 것</h2>
<ul>
<li><b>집 상식 글</b>: 원룸 꾸미기, 가구 배치, 하자와 관리, 도면 읽기처럼 집을 구하고 사는 데 필요한 내용</li>
<li><b>무료 도구</b>: AI 인테리어 플래너, 평수 계산기, 계약 전 현장 체크리스트</li>
</ul>
<h2>글을 쓰는 원칙</h2>
<ul>
<li>현장에서 확인했거나 근거가 있는 내용만 씁니다.</li>
<li>수치는 출처나 계산 근거를 함께 적고, 대략적인 값은 대략적이라고 밝힙니다.</li>
<li>틀린 내용을 알려주시면 확인한 뒤 바로 고칩니다.</li>
</ul>
<h2>AI 도구에 대해</h2>
<p>AI 인테리어 플래너는 고른 조건이나 올린 사진을 바탕으로 색 조합, 가구 배치, 구매 목록을 제안합니다. AI의 제안은 참고용이며, 실제 시공이나 구매 전에는 꼭 실측하고 확인해 주세요. 건물의 구조나 안전과 관련된 문제는 전문가의 현장 확인이 필요합니다.</p>
<h2>광고와 제휴 안내</h2>
<p>집공부는 사이트 운영을 위해 광고를 싣거나, 상품 링크를 통해 구매가 이루어지면 일정 수수료를 받는 제휴 프로그램에 참여할 수 있습니다. 제휴 링크가 들어간 글에는 그 사실을 따로 표시합니다. 수수료 여부가 글의 내용이나 추천에 영향을 주지 않도록 하겠습니다.</p>
<h2>연락</h2>
<p>오류 제보, 글 주제 제안, 제휴 문의는 <a href="/contact/">연락처</a> 페이지의 이메일로 보내주세요.</p>
''')

page('privacy/','개인정보처리방침','집공부의 개인정보처리방침입니다.','개인정보처리방침','개인정보처리방침','시행일: 2026년 12월 7일 (2026년 11월 30일 처음 시행)',f'''
<p>집공부(jipgongbu, 이하 "사이트")는 방문자의 개인정보를 소중히 여기며, 「개인정보 보호법」 등 관련 법령을 지킵니다. 이 방침은 사이트가 어떤 정보를 어떻게 다루는지 설명합니다.</p>
<h2>1. 수집하는 개인정보</h2>
<p>사이트는 회원가입 기능이 없으며, 방문자가 입력한 내용을 사이트 서버로 수집하거나 저장하지 않습니다.</p>
<ul>
<li><b>이메일 문의</b>: 방문자가 운영자에게 이메일을 보내는 경우, 답장을 위해 보낸 사람의 이메일 주소와 문의 내용을 받게 됩니다. 이 정보는 문의 처리 목적으로만 쓰며, 처리가 끝나고 더 이상 필요하지 않으면 지체 없이 삭제합니다.</li>
<li><b>브라우저 저장 정보</b>: 평수 계산기 입력값과 체크리스트 체크 상태는 방문자 본인의 브라우저(로컬 저장소)에만 저장되며 운영자에게 전송되지 않습니다. 브라우저의 사이트 데이터 삭제 기능으로 언제든 지울 수 있습니다.</li>
<li><b>AI 인테리어 플래너</b>: 이 사이트에서 플래너에 올린 방 사진과 입력한 조건은 방문자의 기기 안에서만 처리되며, 운영자의 서버로 전송되거나 저장되지 않습니다. 이후 외부 AI 서비스를 이용한 사진 분석 기능을 추가하는 경우, 그 전에 이 방침을 고쳐 전송 대상과 보관 여부를 알리겠습니다.</li>
</ul>
<h2>2. 자동으로 수집될 수 있는 정보</h2>
<ul>
<li><b>호스팅</b>: 사이트는 GitHub Pages로 제공됩니다. GitHub는 보안과 서비스 운영을 위해 방문자의 IP 주소 등 접속 기록을 처리할 수 있으며, 이는 GitHub의 개인정보 처리방침을 따릅니다.</li>
<li><b>글꼴</b>: 사이트는 Google Fonts와 jsDelivr(콘텐츠 전송 네트워크)에서 글꼴을 불러오며, 이 과정에서 방문자의 IP 주소가 해당 서비스에 전달될 수 있습니다.</li>
<li><b>방문 통계</b>: 사이트는 방문 현황을 파악하려고 Google 애널리틱스 4를 사용합니다. 이 도구는 쿠키를 이용해 방문한 페이지, 방문 시각, 들어온 경로(검색·링크 등), 기기·브라우저 종류, 대략적인 지역(도시 단위) 같은 정보를 모으며, 이름·연락처처럼 개인을 바로 알아볼 수 있는 정보는 모으지 않습니다. 수집된 정보는 Google이 처리하며 운영자는 합산된 통계만 봅니다. 보관 기간은 Google 애널리틱스 설정에 따르며 사용자 단위 데이터는 2개월 뒤 삭제되도록 설정합니다. 방문자는 <a href="https://tools.google.com/dlpage/gaoptout" rel="nofollow">Google 애널리틱스 차단 부가기능</a>을 설치하거나 브라우저에서 쿠키를 거부해 수집을 막을 수 있습니다.</li>
<li><b>광고</b>: 사이트는 향후 Google AdSense 등 광고를 게재할 수 있습니다. 이 경우 Google을 포함한 제3자 광고 사업자가 쿠키를 사용해 방문자의 이 사이트 및 다른 사이트 방문 기록을 바탕으로 광고를 제공할 수 있습니다. 방문자는 <a href="https://adssettings.google.com/" rel="nofollow">Google 광고 설정</a>에서 맞춤 광고를 끌 수 있으며, 브라우저 설정에서 쿠키 저장을 거부할 수 있습니다.</li>
</ul>
<h2>3. 제3자 제공</h2>
<p>사이트는 방문자의 개인정보를 제3자에게 팔거나 제공하지 않습니다. 다만 법령에 따라 요구되는 경우는 예외로 합니다.</p>
<h2>4. 방문자의 권리</h2>
<p>이메일 문의로 보낸 개인정보에 대해 열람, 정정, 삭제를 요청할 수 있습니다. 아래 연락처로 요청하시면 지체 없이 처리합니다.</p>
<h2>5. 개인정보 보호책임자</h2>
<div class="box">
<p style="margin:0">책임자: 집공부 운영자<br>이메일: <a href="mailto:{EMAIL}">{EMAIL}</a></p>
</div>
<h2>6. 방침의 변경</h2>
<p>이 방침이 바뀌는 경우 이 페이지에 변경 내용과 시행일을 알립니다.</p>
''')

page('contact/','연락처','집공부 운영자에게 오류 제보, 글 주제 제안, 제휴 문의를 보내는 방법입니다.','연락처','연락처','오류 제보 · 주제 제안 · 제휴 문의',f'''
<p class="lead">집공부에 하고 싶은 말이 있으면 이메일로 보내주세요.</p>
<div class="box">
<p style="margin:0 0 6px"><b>이메일</b></p>
<p style="margin:0;font-size:20px"><a href="mailto:{EMAIL}">{EMAIL}</a></p>
<p class="small" style="margin:8px 0 0">메일 앱이 열리지 않으면 위 주소를 복사해서 보내주세요.</p>
</div>
<h2>이런 내용을 보내주세요</h2>
<ul>
<li><b>오류 제보</b>: 글에서 틀린 내용이나 오래된 정보를 발견했을 때. 어떤 글의 어느 부분인지 알려주시면 확인 후 고칩니다.</li>
<li><b>글 주제 제안</b>: 집을 구하거나 꾸미면서 궁금했던 점</li>
<li><b>제휴·협업 문의</b>: 광고, 콘텐츠 협업 등</li>
</ul>
<p class="small">보내주신 이메일 주소와 내용은 답장과 문의 처리에만 사용합니다. 자세한 내용은 <a href="/privacy/">개인정보처리방침</a>을 확인해 주세요.</p>
''')

# 글 1
fig1='''<figure><svg viewBox="0 0 720 330" role="img" aria-label="같은 원룸에서 침대를 가운데 둔 배치와 벽 쪽으로 붙인 배치 비교">
<g font-family="Pretendard Variable, Pretendard, sans-serif" fill="#2B2622">
<text x="180" y="26" font-size="17" font-weight="700" text-anchor="middle">실수: 침대가 방 가운데</text>
<text x="540" y="26" font-size="17" font-weight="700" text-anchor="middle">개선: 큰 가구는 벽 쪽으로</text></g>
<g fill="none" stroke="#2B2622">
<rect x="60" y="44" width="240" height="250" stroke-width="6"/><rect x="420" y="44" width="240" height="250" stroke-width="6"/>
<line x1="130" y1="44" x2="230" y2="44" stroke="#FFFFFF" stroke-width="8"/><line x1="130" y1="41" x2="230" y2="41" stroke-width="1.5"/><line x1="130" y1="47" x2="230" y2="47" stroke-width="1.5"/>
<line x1="490" y1="44" x2="590" y2="44" stroke="#FFFFFF" stroke-width="8"/><line x1="490" y1="41" x2="590" y2="41" stroke-width="1.5"/><line x1="490" y1="47" x2="590" y2="47" stroke-width="1.5"/>
<line x1="80" y1="294" x2="140" y2="294" stroke="#FFFFFF" stroke-width="8"/><line x1="440" y1="294" x2="500" y2="294" stroke="#FFFFFF" stroke-width="8"/>
</g>
<g stroke="#2B2622" stroke-width="2" fill="#F1E6D6">
<rect x="140" y="110" width="74" height="130"/><rect x="66" y="60" width="40" height="80"/><rect x="230" y="236" width="64" height="54"/>
<rect x="582" y="104" width="72" height="130"/><rect x="426" y="104" width="40" height="80"/><rect x="590" y="244" width="64" height="44"/><rect x="486" y="120" width="80" height="100" fill="#FAF5EE" stroke-dasharray="5 4"/>
</g>
<g font-family="Pretendard Variable, Pretendard, sans-serif" font-size="14" fill="#2B2622" text-anchor="middle">
<text x="177" y="180">침대</text><text x="86" y="104">책상</text><text x="262" y="268">옷장</text>
<text x="618" y="174">침대</text><text x="446" y="148">책상</text><text x="622" y="270">옷장</text><text x="526" y="175">러그</text>
<text x="180" y="316">바닥이 조각나 동선이 끊김</text><text x="540" y="316">가운데 바닥이 한 덩어리로 남음</text></g>
</svg><figcaption>같은 원룸, 같은 가구예요. 큰 가구를 벽 쪽으로 모으기만 해도 쓸 수 있는 바닥이 달라져요.</figcaption></figure>'''

page('posts/oneroom-layout-mistakes/','원룸 가구 배치 실수 5가지','원룸이 유난히 좁아 보이는 건 평수보다 가구 배치 탓인 경우가 많아요. 현직 건축 실무자가 자주 보는 원룸 가구 배치 실수 5가지와 고치는 방법을 정리했어요.','인테리어 · 원룸','원룸 가구 배치 실수 5가지','집공부 · 2026년 11월 30일 · 7분 읽기',f'''
<p class="lead">원룸이 유난히 좁고 답답해 보인다면 평수보다 가구 배치를 먼저 의심해 보세요. 같은 방, 같은 가구라도 어디에 놓느냐에 따라 쓸 수 있는 바닥도, 생활하는 편함도 크게 달라져요.</p>
<p>도면을 그리고 현장을 다니면서 자주 보는 원룸 배치 실수 5가지와, 돈 안 들이고 고치는 방법을 정리했어요.</p>

<h2>실수 1. 침대를 방 한가운데 둬요</h2>
<p>침대는 원룸에서 가장 큰 가구예요. 이걸 방 가운데 두면 남은 바닥이 사방으로 잘게 쪼개져서, 면적은 같아도 실제로 쓸 수 있는 공간이 확 줄어요. 지나다닐 때마다 침대를 돌아가야 하니 동선도 끊기고요.</p>
{fig1}
<p><b>고치는 법</b>: 침대의 긴 면을 벽에 붙이세요. 가운데 바닥이 한 덩어리로 남으면 그 자리에 러그를 깔아 앉아서 쉬는 공간을 따로 만들 수 있어요. 원룸이 방 두 개처럼 나뉘어 보이는 효과도 있고요.</p>

<h2>실수 2. 가구를 외벽에 딱 붙여요</h2>
<p>벽에 붙이라고 해 놓고 무슨 말이냐 싶겠지만, 여기서 중요한 건 "딱"이에요. 바깥과 맞닿은 외벽은 겨울에 실내 벽보다 훨씬 차가워져요. 옷장이나 침대를 외벽에 바짝 붙이면 그 뒤로 따뜻한 공기가 돌지 못해서 벽 표면이 더 차가워지고, 결로가 생기면서 곰팡이로 이어지기 쉬워요.</p>
<p><b>고치는 법</b>: 외벽에 놓는 큰 가구는 벽에서 <b>5~10cm 정도</b> 띄우세요. 손이 들어갈 만큼만 틈이 있어도 공기가 돌아서 결로가 줄어요. 어디가 외벽인지 모르겠다면, 창문이 있는 벽과 그 양옆 벽이 외벽일 가능성이 커요.</p>
<div class="tip"><b>실무자 팁</b>곰팡이는 습기만의 문제가 아니라 "차가운 벽"의 문제예요. 자세한 원리는 <a href="/journal/#featured">벽 모서리 곰팡이, 환기만 탓하면 안 되는 이유</a>에 정리해 두었어요.</div>

<h2>실수 3. 지나다닐 길을 안 남겨요</h2>
<p>가구를 하나씩 들이다 보면 어느새 현관에서 침대, 책상, 창문까지 가는 길이 게걸음이 돼요. 매일 수십 번 지나는 길이 좁으면 방 전체가 답답하게 느껴지죠.</p>
<p><b>고치는 법</b>: 현관에서 방 안쪽까지 이어지는 주 동선은 몸이 편하게 지나갈 폭을 남기세요. 한 사람이 지나가려면 최소 60cm 정도는 필요하고, 물건을 들고 편하게 오가려면 넓을수록 좋아요. 배치를 바꾸기 전에 줄자로 바닥에 길을 먼저 표시해 보면 실수가 줄어요. 간격 기준은 <a href="/posts/furniture-clearance-guide/">가구 배치 치수 총정리</a>에 한 장으로 모아 두었어요.</p>

<h2>실수 4. 키 큰 가구를 현관 쪽에 둬요</h2>
<p>현관문을 열자마자 높은 옷장이나 책장이 시야를 막으면, 방에 들어서는 순간 좁다는 인상이 생겨요. 사람은 들어서면서 방 안쪽 끝까지 보이는지로 넓이를 느끼거든요.</p>
<p><b>고치는 법</b>: 키 큰 가구는 현관에서 먼 쪽 벽이나 현관과 같은 벽(들어서면 등 뒤가 되는 쪽)에 두고, 현관에서 보이는 쪽에는 침대나 낮은 수납장처럼 낮은 가구를 두세요. 시선이 방 끝까지 닿으면 같은 평수도 더 넓어 보여요.</p>

<h2>실수 5. 재보지 않고 가구부터 사요</h2>
<p>가장 흔하면서 돈이 드는 실수예요. 크기만 보고 샀는데 문이 끝까지 안 열리거나, 콘센트를 가리거나, 창문 앞을 막아 버리는 경우가 정말 많아요.</p>
<p><b>사기 전에 재야 할 것</b></p>
<ul>
<li><b>놓을 자리의 가로·세로·높이</b>: 천장 높이와 창문 아래 높이도 함께 재 두세요.</li>
<li><b>문이 열리는 범위</b>: 방문과 옷장 문은 문 폭만큼 부채꼴을 그리며 열려요. 그 안에는 가구를 두지 마세요.</li>
<li><b>콘센트와 스위치 위치</b>: 침대 머리맡과 책상 쪽에 콘센트가 있는지 봐 두세요.</li>
<li><b>들어오는 길</b>: 현관문, 복도, 엘리베이터보다 큰 가구는 아예 못 들어올 수 있어요.</li>
<li><b>보일러 분배기와 점검구</b>: 바닥이나 벽의 점검구는 나중에 열 수 있게 비워 두세요.</li>
</ul>

<h2>정리</h2>
<div class="box">
<ol style="margin:0">
<li>큰 가구는 벽 쪽으로 모아 가운데 바닥 비우기</li>
<li>외벽에 놓는 가구는 5~10cm 띄우기</li>
<li>현관에서 안쪽까지 지나다닐 길부터 정하기</li>
<li>키 큰 가구는 현관에서 안 보이는 쪽에 두기</li>
<li>사기 전에 자리, 문, 콘센트, 들어오는 길 재기</li>
</ol>
</div>
<div class="cta"><p><b>내 원룸은 어떻게 놓아야 할까?</b><br>방 치수와 창·문 위치를 넣으면 가구 배치안과 실무 기준 점검을 바로 받아 볼 수 있어요.</p><a href="/planner/?room=원룸&amp;size=6">플래너로 배치도 받기</a></div>
''',article='2026-11-30',modified='2026-12-02')

# 글 2
rows=[("30만원 이하","배치 바꾸기 + 조명 + 패브릭","러그 1장(약 5~10만원), 전구색 스탠드 2개(약 4~8만원), 압축봉 커튼(약 3~6만원), 쿠션·소품(약 2~5만원)","약 14~29만원"),
("30~100만원","위 구성 + 수납 정리","러그(약 10~25만원), 스탠드 2개(약 10~20만원), 커튼(약 6~15만원), 스탠드형 선반·수납(약 10~25만원), 소품(약 5~10만원)","약 41~95만원"),
("100만원 이상","가구 일부 교체 + 큰 패브릭","러그(약 25~60만원), 조명(약 20~50만원), 커튼(약 15~40만원), 수납 가구(약 25~60만원), 침구 등 큰 패브릭 교체(약 25~50만원)","약 110~260만원")]
trs=''.join(f'<tr><td class="n"><b>{a}</b></td><td>{b}</td><td>{c}</td><td class="n">{d}</td></tr>' for a,b,c,d in rows)
page('posts/6pyeong-oneroom-budget/','6평 원룸 꾸미기 예산별 정리 (30만원·100만원·그 이상)','6평 원룸을 30만원 이하, 30~100만원, 100만원 이상 예산별로 어디에 돈을 쓰면 효과가 큰지 정리했어요. 돈 안 드는 배치부터 품목별 대략적인 가격대까지.','인테리어 · 원룸','6평 원룸 꾸미기, 예산별로 어디에 쓸까','집공부 · 2026년 11월 30일 · 8분 읽기',f'''
<p class="lead">원룸 꾸미기는 돈을 많이 쓴다고 좋아지지 않아요. 같은 예산이라도 <b>어디에 먼저 쓰느냐</b>에 따라 결과가 크게 달라져요. 6평 원룸 기준으로 예산별 우선순위를 정리했어요.</p>

<h2>먼저 알아둘 것: 6평이 전부 방은 아니에요</h2>
<p>6평은 약 19.8㎡예요(1평 ≈ 3.3058㎡). 그런데 원룸의 6평에는 보통 주방, 욕실, 현관이 함께 들어 있어서, 실제로 가구를 놓는 방 부분은 이보다 꽤 작아요. 가구를 고를 때는 계약서의 평수가 아니라 <b>방 부분을 직접 잰 치수</b>를 기준으로 하세요. 평수가 헷갈리면 <a href="/calc/">평수 계산기</a>로 ㎡와 평을 바꿔 볼 수 있어요.</p>

<h2>예산 0원: 무조건 먼저 할 것</h2>
<p>어떤 예산이든 돈을 쓰기 전에 배치부터 바꾸세요. 효과는 가장 크고 비용은 0원이에요.</p>
<ul>
<li>침대처럼 큰 가구를 벽 쪽으로 모아 가운데 바닥을 비우기</li>
<li>외벽에 붙은 가구는 5~10cm 띄우기 (결로·곰팡이 예방)</li>
<li>현관에서 방 안쪽까지 지나다닐 길 확보하기</li>
<li>안 쓰는 물건 정리하기: 바닥에 놓인 물건이 줄어드는 것만으로 방이 넓어 보여요</li>
</ul>
<p>자세한 방법은 <a href="/posts/oneroom-layout-mistakes/">원룸 가구 배치 실수 5가지</a>에 정리해 두었어요.</p>

<h2>예산별 우선순위 한눈에 보기</h2>
<div class="scroll"><table>
<thead><tr><th>예산</th><th>집중할 곳</th><th>구성 예시 (대략적인 가격대)</th><th>합계</th></tr></thead>
<tbody>{trs}</tbody>
</table></div>
<p class="small" style="margin-top:8px">가격은 2026년 11월 기준으로 흔히 보이는 제품의 대략적인 범위예요. 브랜드와 크기에 따라 크게 달라져요.</p>

<h2>30만원 이하: 조명과 패브릭에 쓰기</h2>
<p>적은 예산으로 분위기를 가장 크게 바꾸는 건 <b>조명</b>과 <b>패브릭</b>이에요.</p>
<ul>
<li><b>조명</b>: 원룸 천장등은 대개 밝고 하얀 빛이라 방이 사무실처럼 보여요. 전구색(3000K 전후) 스탠드 두 개를 방의 대각선 양쪽에 두면 빛이 방 끝까지 퍼져서 아늑하고 깊어 보여요.</li>
<li><b>러그</b>: 침대 옆이나 앞에 러그를 깔면 앉아서 쉬는 공간이 생겨요. 바닥 소음도 줄여 주고요.</li>
<li><b>커튼</b>: 압축봉을 천장 가까이 높게 달고 커튼을 바닥까지 내리면 천장이 높아 보여요. 못을 박지 않아도 되니 월세집에도 좋아요.</li>
</ul>

<h2>30~100만원: 수납부터 해결하기</h2>
<p>이 예산이라면 위 구성에 <b>수납</b>을 더하세요. 원룸이 지저분해 보이는 가장 큰 이유는 물건이 바닥에 나와 있기 때문이거든요.</p>
<ul>
<li>벽에 기대는 스탠드형 선반이나 높은 수납장으로 짐을 위로 올리기</li>
<li>침대 밑 수납함으로 계절 옷과 이불 정리하기</li>
<li>색은 2~3가지로 맞추기: 바탕색(벽·침구) 60%, 메인색(가구·러그) 30%, 포인트색(쿠션·소품) 10% 비율이 가장 무난해요.</li>
</ul>

<h2>100만원 이상: 가장 넓은 면부터 바꾸기</h2>
<p>예산이 넉넉하면 새 가구를 여러 개 사기보다 <b>눈에 가장 넓게 보이는 면</b>을 바꾸는 게 효과적이에요. 원룸에서 가장 넓은 면은 침대 위 침구와 창문 커튼이에요. 여기에 바탕색을 정하고, 수납 가구와 조명을 그 색에 맞춰 고르면 방 전체가 한 번에 정돈돼 보여요.</p>
<div class="tip"><b>실무자 팁</b>원룸에서 가구를 바꿀 때는 높이를 낮추는 쪽을 먼저 생각해 보세요. 눈높이 아래로 가구를 맞추면 벽 위쪽이 비어 보여서 같은 방도 훨씬 넓게 느껴져요.</div>

<h2>예산과 상관없이 피할 것</h2>
<ul>
<li><b>재보지 않고 사기</b>: 문 열리는 범위, 콘센트 위치, 엘리베이터 폭을 먼저 재세요.</li>
<li><b>한 번에 다 사기</b>: 배치를 바꾸고 1~2주 살아 본 뒤 정말 필요한 것만 사면 실패가 줄어요.</li>
<li><b>색 너무 많이 쓰기</b>: 좁은 방일수록 색이 많으면 산만해 보여요.</li>
</ul>

<div class="cta"><p><b>내 예산으로 직접 짜 보기</b><br>예산과 원하는 분위기를 고르면 배치안, 색 조합, 예산 대비 구매 목록까지 바로 만들어 드려요.</p><a href="/planner/?room=원룸&amp;size=6">플래너로 예산별 플랜 받기</a></div>
''',article='2026-11-30',modified='2026-12-02')

# 2026년 12월 글
exec((R/'_build'/'posts_2026_12.py').read_text())

print('built')
