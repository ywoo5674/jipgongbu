# 메인 페이지들(홈, 플래너, 평수별 배치 예시, 성향 테스트, 글, 계산기, 체크리스트)과 sitemap.xml을 만든다
# 고칠 때: _build/parts/*.html(구역 내용), assets/main.css, assets/main.js를 고친 뒤 `python3 _build/pages.py`
import hashlib, html, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
P = R / '_build' / 'parts'
SITE = 'https://jipgongbu.co.kr'
TODAY = '2026-11-30'

def part(n): return (P / f'{n}.html').read_text()
def ver(f): return hashlib.md5((R / f).read_bytes()).hexdigest()[:8]
CSSV, JSV, NAVV = ver('assets/main.css'), ver('assets/main.js'), ver('assets/nav.js')
PLANJS = (f'<script>window.JG_P3D="/assets/plan3d.js?v={ver("assets/plan3d.js")}"</script>\n'
          f'<script src="/assets/plan-core.js?v={ver("assets/plan-core.js")}" defer></script>\n'
          f'<script src="/assets/planner.js?v={ver("assets/planner.js")}" defer></script>\n')

NAV = [('/planner/', 'AI 인테리어', 'hl'), ('/taste/', '성향 테스트', ''), ('/picks/', '추천 가구', 'hl'), ('/oneroom/', '원룸 꾸미기', ''),
       ('/journal/', '집 상식', ''), ('/checklist/', '체크리스트', ''), ('/calc/', '평수 계산기', '')]

TOOLS = [
    ('/planner/', 'AI planner', 'AI 인테리어 플래너', '방 치수와 창·문 위치로 가구 배치안을 만들고, 통로 폭과 문 열림까지 실무 기준으로 점검해요.'),
    ('/taste/', 'Style test', '인테리어 성향 테스트', '7개 질문으로 내 스타일을 찾고, 그 스타일에 필요한 가구를 알려드려요.'),
    ('/calc/', 'Calculator', '평수 계산기', '㎡와 평을 바로 바꾸고, 전용 59㎡가 왜 25평형인지까지 한눈에.'),
    ('/checklist/', 'Checklist', '계약 전 체크리스트', '자취방 보러 가서 10분 안에 확인할 10가지를 체크하며 보세요.'),
]

def tool_cards(skip=None):
    return '\n'.join(
        f'<a class="tool" href="{h}"><span class="ten">{en}</span><h3>{t}</h3><p>{d}</p><span class="tgo">바로 가기 →</span></a>'
        for h, en, t, d in TOOLS if h != skip)

def more(skip, cls='sand'):
    return f'''<section class="band {cls} more" aria-label="다른 도구">
  <div class="wrap"><div class="subchap"><span class="en">More tools</span>다른 도구도 써 보세요</div>
    <div class="tools">
{tool_cards(skip)}
    </div>
  </div>
</section>
'''

def header(cur):
    links = ''.join(
        f'<a href="{h}"' + (f' class="{c}"' if c else '') + (' aria-current="page"' if h == cur else '') + f'>{t}</a>'
        for h, t, c in NAV)
    return f'''<header>
  <div class="bar">
    <button class="mbtn" type="button" aria-label="메뉴 열기" aria-expanded="false" aria-controls="drawer"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    <a class="logo" href="/" aria-label="jipgongbu 집공부 홈"><span class="wm">jipgongbu</span><span class="wmk">집공부</span></a>
    <nav aria-label="주요 메뉴">{links}</nav>
    <form class="search" id="sform" role="search" action="/journal/"><input id="q" name="q" type="search" placeholder="곰팡이, 평수, 남향…" aria-label="글 검색"></form>
  </div>
</header>
'''

ADTOP_W = '<div class="adtop w"><p class="disc"><span class="adl">광고</span>이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p></div>\n'
ADTOP = '<div class="adtop"><p class="disc"><span class="adl">광고</span>이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p></div>\n'

FOOTER = '''<footer class="band foot" style="padding-block:34px">
  <div class="wrap"><span>© 2026 jipgongbu 집공부</span><span><a href="/journal/">전체 글</a> · <a href="/about/">소개</a> · <a href="/privacy/">개인정보처리방침</a> · <a href="/contact/">연락처</a></span><span>정보는 일반 참고용이며 개별 건물 진단을 대신하지 않습니다.</span></div>
</footer>
'''

# 예전 한 페이지 주소(#ai, #calc 같은)로 들어오면 새 페이지로 보내기
OLD_LINKS = '''<script>(function(){var h=location.hash.slice(1),s=location.search,m={ai:"/planner/",taste:"/taste/",posts:"/journal/",featured:"/journal/#featured",calc:"/calc/",check:"/checklist/",about:"/about/"};
if(/[?&](room|size|style|budget)=/.test(s)&&(!h||h==="ai")){location.replace("/planner/"+s);return}
if(m[h])location.replace(m[h].indexOf("#")>0?m[h]:m[h]+s)})();</script>
'''

GA = (R / '_build' / 'parts' / 'ga.html').read_text(encoding='utf-8')
DRAWER = (R / '_build' / 'parts' / 'drawer.html').read_text(encoding='utf-8')

def head(path, title, desc, og_title=None, extra='', js=''):
    url = SITE + path
    t = html.escape(title)
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>document.documentElement.classList.add('js')</script>
{GA}<title>{t}</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta name="description" content="{html.escape(desc)}">
{extra}<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="jipgongbu 집공부">
<meta property="og:title" content="{html.escape(og_title or title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/assets/cover-living-1080.webp">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,400;1,500;1,600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/main.css?v={CSSV}">
<script src="/assets/main.js?v={JSV}" defer></script>
<script src="/assets/nav.js?v={NAVV}" defer></script>
{js}</head>
'''

def write(path, doc):
    out = R / path.lstrip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc)

def page(path, title, desc, cur, body, og_title=None, js=''):
    write(path, head(path, title, desc, og_title, js=js) + '<body>\n' + header(cur) + '<main>\n' + body + '</main>\n' + FOOTER + DRAWER + '</body>\n</html>\n')

# 홈
home_tools = f'''<section class="band sand" id="tools">
  <div class="wrap">
    <div class="chap"><span class="no" aria-hidden="true">02</span><div><div class="kick"><span class="en">Tools</span>무료 집 도구</div><h2>내 방에 바로 써 보세요</h2></div><div class="cside">회원가입이나 로그인 없이 무료로 써요.</div></div>
    <div class="tools">
{tool_cards()}
    </div>
  </div>
</section>
'''
home_latest = '''<section class="band" id="journal">
  <div class="wrap">
    <div class="chap"><span class="no" aria-hidden="true">03</span><div><div class="kick"><span class="en">Journal</span>집 상식 노트</div><h2>새로 올라온 글</h2></div><div class="cside"><a class="btn" href="/journal/">전체 글 보기</a></div></div>
    <div class="cards" id="latest"></div>
  </div>
</section>
'''
VERIFY = ('<meta name="google-site-verification" content="Ou5Pqfqxf7M0I03P6A0-aQcK9q-GSBE3orPxQsKsx9o" />\n'
          '<meta name="naver-site-verification" content="a2b893031eb74ec9b6585a26be74f1eecea859fa" />\n')
write('/', head('/', 'jipgongbu 집공부 · 건축 실무자의 인테리어 노트',
                '현직 건축회사 실무자가 도면과 현장 기준으로 정리한 집·인테리어·건축 상식. AI 인테리어 플래너와 성향 테스트도 무료로.',
                'jipgongbu 집공부 · 현직 건축 실무자의 인테리어 노트', VERIFY + OLD_LINKS)
      + '<body>\n\n' + part('cover') + '\n<div id="site">\n' + header('/') + '<main>\n'
      + part('showcase') + '\n' + part('picks') + '\n' + home_tools + '\n' + home_latest
      + '</main>\n' + FOOTER + '</div>\n' + DRAWER + '</body>\n</html>\n')

S = ' | jipgongbu 집공부'
# 평수별 배치 예시 페이지 (/planner/<slug>/): 계산은 node _build/plan_examples.js
import subprocess
EXAMPLES = json.loads(subprocess.run(['node', str(R / '_build' / 'plan_examples.js')], capture_output=True, check=True).stdout)
def ex_dim(e): return f"{round(e['W']*100)}×{round(e['D']*100)}cm"
EXAMPLES_LINKS = ('<section class="band sand" aria-label="평수별 배치 예시">\n  <div class="wrap"><div class="subchap"><span class="en">Examples</span>평수별 가구 배치 예시</div>\n'
    '    <p class="small" style="margin:8px 0 0">많이 찾는 방 크기로 미리 짜 둔 배치예요. 내 방과 비슷한 크기를 열어 보세요.</p>\n    <div class="exlinks">'
    + ''.join(f'<a href="/planner/{e["slug"]}/"><b>{html.escape(e["title"])}</b><span>{ex_dim(e)} 배치도</span></a>' for e in EXAMPLES)
    + '</div>\n  </div>\n</section>\n')
ROOM_TIPS = {
  '원룸': [(4.5, '4평대 원룸은 침대와 책상을 한쪽 벽에 일렬로 붙이고 반대편 벽을 통로로 비우는 배치가 기본이에요. 가구는 키가 낮고 다리가 보이는 디자인을 고르면 덜 답답해 보여요.'),
           (7.5, '5~7평 원룸은 현관에서 들어와 침대가 바로 보이지 않게 두는 것만으로 방이 정돈돼 보여요. 침대는 창과 먼 쪽, 책상은 창 옆 벽에 두면 결로와 눈부심을 함께 피할 수 있어요.'),
           (99, '8평 이상 원룸은 러그와 낮은 수납장으로 잠자는 곳과 쉬는 곳을 나눌 여유가 있어요. 영역을 나눌 때도 현관에서 창까지 시선은 막지 않는 게 좋아요.')],
  '침실': [(3.5, '3평대 침실은 침대가 방의 절반 가까이를 차지해요. 침대 머리를 벽에 붙이고 한쪽 옆만 비우거나, 옷장 깊이를 60cm 이하로 고르면 통로가 생겨요.'),
           (99, '4평 이상 침실은 침대 머리를 안쪽 벽에 붙이고 양옆에 협탁을 두는 대칭 배치가 잘 맞아요. 창 아래는 겨울에 찬 공기가 내려오니 침대 머리는 창에서 떨어뜨리세요.')],
  '거실': [(99, '거실은 소파와 TV를 마주 보게 두고 그 사이를 러그로 묶는 게 기본이에요. TV는 창과 직각인 벽에 두면 화면 반사와 눈부심이 줄어요.')],
  '작업방': [(99, '작업방은 책상을 창 옆 벽에 붙여 빛이 옆에서 들어오게 하는 게 핵심이에요. 책상 뒤로 의자를 빼고 지나갈 수 있게 90cm 정도 비워 두세요.')]}
FIT_ST = {'ok': ('여유 있음', '통로 60cm 이상, 가구가 바닥의 40% 미만'), 'ok-': ('들어가요', '들어가지만 가구가 바닥의 40% 이상이라 조금 답답해 보여요'),
          'tight': ('빠듯해요', '들어가긴 하지만 통로가 좁아지거나 가구가 바닥 절반을 넘어요'), 'no': ('안 들어가요', '다른 가구와 함께는 자리가 없어요')}
LV = {'ok': '✓', 'tip': 'i', 'warn': '!', 'bad': '!'}
LVO = {'bad': 0, 'warn': 1, 'tip': 2, 'ok': 3}
def josa_wa(w):
    c = [ch for ch in re.sub(r'\s*\(.*\)$', '', w) if '가' <= ch <= '힣']
    return '과' if c and (ord(c[-1]) - 0xAC00) % 28 else '와'
def ex_page(e):
    py, room, W, D = e['py'], e['room'], e['W'], e['D']
    b = e['plans'][0]
    tip = next(t for lim, t in ROOM_TIPS[room] if py <= lim)
    legend = ''.join(f'<li><b>{chr(65+i)}</b><span>{html.escape(it["name"])} <small>{it["w"]}×{it["d"]}cm</small></span></li>' for i, it in enumerate(b['items']))
    chk = ''.join(f'<li class="{c["lvl"]}"><span class="ic" aria-hidden="true">{LV[c["lvl"]]}</span><span><b>{html.escape(c["t"])}</b>'
                  + (f'<span class="dt">{html.escape(c["d"])}</span>' if c['d'] else '') + '</span></li>'
                  for c in sorted(b['checks'], key=lambda c: LVO[c['lvl']]))
    others = ''.join(f'<article class="excard"><div class="planbox">{p["svg"]}</div><b>{html.escape(p["label"])}</b><p>{html.escape(p["desc"])}</p>'
                     f'<span class="small">바닥 여유 {100-p["m"]["occ"]}% · 수납 약 {p["m"]["storage"]}m</span></article>' for p in e['plans'][1:])
    fits = ''.join(f'<tr><td data-l="크기"><b>{html.escape(f["label"])}</b> <small>{f["w"]}×{f["d"]}cm</small></td><td data-l="결과"><span class="fit {f["st"]}">{FIT_ST[f["st"]][0]}</span></td>'
                   f'<td data-l="설명">{FIT_ST[f["st"]][1]} (바닥 {f["occ"]}%)</td></tr>' for f in e['fit'])
    with_names = [it['name'] for it in b['items'] if not it['name'].startswith(e['fitName']) and it['name'] not in ('러그', '협탁')]
    others_with = ', '.join(with_names)
    wa = josa_wa(with_names[-1]) if with_names else '와'
    steps = ''.join(f'<li><b>{html.escape(t["title"])}</b><span class="c">{html.escape(t["cost"])}</span><span class="dt">{html.escape(t["detail"])}</span></li>' for t in e['steps'][:5])
    prods = ''.join(f'<a class="plink" href="{html.escape(p["link"])}" target="_blank" rel="sponsored nofollow noopener">'
                    + (f'<img src="{html.escape(p["img"])}" alt="" loading="lazy" referrerpolicy="no-referrer">' if p['img'].startswith('https://') and 'coupangcdn.com/' in p['img'] else '')
                    + f'<span><span class="pk2">{html.escape(p["item"])}</span><b>{html.escape(p["name"])}</b><span class="pp2">{html.escape(p["price"])}</span></span><span class="hgo">쿠팡에서 보기 ↗</span></a>'
                    for p in e['prods'])
    best = [f for f in e['fit'] if f['st'] in ('ok', 'ok-')]
    big = best[-1]['label'] if best else None
    fit_n = e['fitName']
    faq = [(f'{e["title"]}에 {fit_n}{"는" if (ord(fit_n[-1]) - 0xAC00) % 28 == 0 else "은"} 어느 크기까지 들어가나요?',
            (f'{others_with}{wa} 함께 놓는다면 {fit_n} {big}까지는 통로 60cm를 지키며 들어가요.' if big else f'{others_with}{wa} 함께라면 {fit_n} 자리가 빠듯해요. 다른 가구를 줄이는 게 먼저예요.')
            + ' 다른 가구를 빼면 더 큰 크기도 가능하니 플래너에서 직접 바꿔 보세요.'),
           ('통로는 얼마나 비워야 하나요?', '사람이 몸을 틀지 않고 지나가려면 60cm, 둘이 비켜 가려면 90cm 정도가 필요해요. 이 배치는 문에서 모든 가구와 창까지 이 기준으로 계산했어요.'),
           ('외벽 쪽에 가구를 붙여도 되나요?', '창이 있는 벽은 겨울에 차가워서 가구 뒤에 결로와 곰팡이가 생기기 쉬워요. 외벽 쪽 가구는 5~10cm 띄우고, 옷장처럼 키 큰 수납가구는 안쪽 벽에 두는 게 좋아요.')]
    faq_html = ''.join(f'<details class="faq"><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>' for q, a in faq)
    rel = ''.join(f'<a href="/planner/{x["slug"]}/"><b>{html.escape(x["title"])}</b><span>{ex_dim(x)}</span></a>' for x in EXAMPLES if x['slug'] != e['slug'])
    cta = f'/planner/?room={room}&amp;size={py}'
    other_html = f'<h3>다른 배치안</h3><div class="exother">{others}</div>' if others else ''
    prod_html = (f'<h3>이 배치에 어울리는 소품</h3><div class="exprods">{prods}</div><p class="small" style="margin:6px 0 0">가격은 쿠팡 판매가 기준이며 바뀔 수 있어요.</p>') if prods else ''
    body = (ADTOP_W + '<section class="band oakt">\n  <div class="wrap">\n'
        f'    <div class="chap nonum"><div><div class="kick"><span class="en">Layout example</span>평수별 배치 예시</div><h1>{html.escape(e["title"])} 가구 배치</h1></div>'
        f'<div class="cside">가로 {W:g}m × 세로 {D:g}m(약 {e["area"]:g}㎡) 기준이에요. 건축 실무 기준으로 통로 폭, 문 열림, 창 가림을 점검한 배치예요.</div></div>\n'
        '    <div class="res pp exres">\n'
        f'      <p style="margin:0">{html.escape(tip)}</p>\n'
        '      <h2 class="h3x">추천 배치</h2>\n'
        f'      <p class="vdesc">{html.escape(b["desc"])}<span class="vstat">바닥 여유 {100-b["m"]["occ"]}% · 수납 약 {b["m"]["storage"]}m · {html.escape(e["style"])} 색 조합</span></p>\n'
        f'      <div class="lay"><div class="planbox">{b["svg"]}</div><ul class="lg">{legend}<li><span class="small">방 {round(W*100)}×{round(D*100)}cm · 위에서 본 모습</span></li></ul></div>\n'
        f'      <h3>실무 기준 점검</h3><ul class="chk">{chk}</ul>\n'
        f'      <h3>입체로 보면</h3><div class="planbox isobox">{e["iso"]}</div>\n'
        f'      {other_html}\n'
        f'      <h3>이 크기에 들어가는 {html.escape(fit_n)}</h3>\n'
        f'      <p class="small" style="margin:-4px 0 8px">{html.escape(others_with)}{wa} 함께 놓을 때 기준이에요.</p>\n'
        f'      <table class="shop stack"><thead><tr><th>크기</th><th>결과</th><th>설명</th></tr></thead><tbody>{fits}</tbody></table>\n'
        f'      <h3>바로 할 일</h3><ol class="st">{steps}</ol>\n'
        f'      {prod_html}\n'
        f'      <h3>자주 묻는 질문</h3>{faq_html}\n'
        f'      <div class="excta"><div><b>내 방은 치수가 조금 다르다면</b><p class="small" style="margin:2px 0 0">가로·세로와 창·문 위치를 넣으면 내 방에 맞춰 다시 짜고, 지금 방 상태도 진단해요.</p></div><a class="btn solid" href="{cta}">내 방 치수로 다시 짜기</a></div>\n'
        '    </div>\n'
        f'    <div class="subchap" style="margin-top:34px"><span class="en">More</span>다른 크기도 보기</div><div class="exlinks">{rel}</div>\n'
        '  </div>\n</section>\n')
    page(f'/planner/{e["slug"]}/', f'{e["title"]} 가구 배치 예시 · {round(W*100)}×{round(D*100)}cm 배치도와 실무 점검' + S,
         f'{e["title"]}({W:g}×{D:g}m) 가구 배치도 예시. {fit_n} 크기별로 들어가는지, 통로 60cm·문 열림·창 가림 점검, 넓어 보이는 배치와 수납 많은 배치까지.',
         '/planner/', body + more('/planner/', 'sand'))
for e in EXAMPLES:
    ex_page(e)

page('/planner/', 'AI 인테리어 플래너 · 내 방 치수로 가구 배치도와 실무 점검' + S,
     '방 가로·세로와 창·문 위치를 넣으면 가구 배치 2~4안, 통로 폭·문 열림·창 가림 점검, 우리 방 진단 점수, 구매 목록까지. 로그인 없이 무료.',
     '/planner/', part('ai') + '\n' + EXAMPLES_LINKS + more('/planner/', ''), js=PLANJS)
page('/taste/', '인테리어 성향 테스트 · 7문항으로 찾는 내 스타일' + S,
     '7개 질문으로 미니멀, 북유럽 내추럴, 모던, 빈티지, 호텔식 중 내 인테리어 성향과 꼭 필요한 가구를 알려드려요.',
     '/taste/', part('taste') + '\n' + more('/taste/'))
page('/journal/', '집 상식 노트 · 집 구하기, 하자, 인테리어, 도면 읽기' + S,
     '원룸 가구 배치, 곰팡이와 결로, 평수 계산, 계약 전 점검까지. 건축 실무자가 도면과 현장 기준으로 정리한 집 상식 글.',
     '/journal/', part('posts') + '\n' + part('featured') + '\n' + part('plan'))
page('/calc/', '평수 계산기 · ㎡ 평 변환과 전용·공급면적' + S,
     '㎡를 평으로, 평을 ㎡로 바로 바꿔요. 전용 59㎡, 84㎡가 몇 평형인지와 전용·공급면적 차이까지 한 번에 확인하세요.',
     '/calc/', part('calc') + '\n' + more('/calc/'))
page('/checklist/', '자취방 계약 전 체크리스트 · 현장에서 볼 10가지' + S,
     '수압, 배수, 곰팡이, 채광, 소음, 권리관계까지. 자취방 보러 가서 10분 안에 확인할 10가지를 체크하며 보세요.',
     '/checklist/', part('check') + '\n' + more('/checklist/'))

# 추천 가구 모음 (assets/products.json에서 만든다)
PJ = json.loads((R / 'assets' / 'products.json').read_text())
ONE = {'미니멀': '덜어낼수록 편안한 사람', '북유럽 내추럴': '햇살과 원목이 어울리는 사람', '모던 블랙&화이트': '선명하고 세련된 걸 좋아하는 사람',
       '빈티지': '이야기가 있는 물건을 아끼는 사람', '호텔식': '정돈된 휴식이 중요한 사람'}
SLUG = {'미니멀': 'minimal', '북유럽 내추럴': 'nordic', '모던 블랙&화이트': 'modern', '빈티지': 'vintage', '호텔식': 'hotel'}
e = html.escape
def pdate(d):
    y, m, dd = d.split('-'); return f'{y}년 {int(m)}월 {int(dd)}일'
def card(p, attrs=''):
    ok = p.get('link', '').startswith('https://link.coupang.com/')
    href = p['link'] if ok else 'https://www.coupang.com/np/search?q=' + e(p.get('search') or p['item'])
    rel = 'sponsored nofollow noopener' if ok else 'nofollow noopener'
    img = p.get('img', '')
    im = (f'<a class="pimg" href="{e(href)}" target="_blank" rel="{rel}" tabindex="-1" aria-hidden="true"><img src="{e(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></a>'
          if img.startswith('https://') and '.coupangcdn.com/' in img else '')
    return (f'<article class="pc"{attrs}>{im}<span class="pcat">{e(p["cat"])}</span><b>{e(p["item"])}</b>'
            + (f'<span class="pname">{e(p["name"])}</span>' if p.get('name') else '')
            + (f'<span class="prv">후기 {int(p["rv"]):,}개 · 별점 {float(p["r"]):.1f}</span>' if p.get('rv') else '')
            + f'<p>{e(p["why"])}</p><div class="pf"><span class="pp">{e(p["price"])}</span>'
            + f'<a class="btn sm{" solid" if ok else ""}" href="{e(href)}" target="_blank" rel="{rel}">{"쿠팡에서 보기" if ok else "쿠팡에서 찾아보기"} ↗</a></div></article>')
order = ['cover', 'white-wood', 'shelf-divider', 'black-gray', 'hidden-closet', 'sage-green', 'curtain-zone', 'terracotta', 'daybed', 'kitchen-storage']
looks = PJ.get('looks', {})
figs = ''.join(
    f'<figure class="look{" wide" if k == "cover" else ""}"><img data-look="{k}" src="{e(looks[k]["img"])}" alt="{e(looks[k]["title"])} 예시 사진" width="{looks[k]["w"]}" height="{looks[k]["h"]}" loading="{"eager" if k == "cover" else "lazy"}"><figcaption>{e(looks[k]["title"])} · AI 예시 이미지</figcaption></figure>\n'
    for k in order if k in looks)
groups = ''.join(
    f'''<div class="sgroup" id="s-{SLUG.get(st, "x")}">
      <div class="shead"><div><h2>{e(st)}</h2><p>{e(ONE.get(st, ""))}에게 어울리는 가구</p></div><a href="/taste/">내 성향 확인하기 →</a></div>
      <div class="prods">{"".join(card(p) for p in items)}</div>
    </div>
''' for st, items in PJ['styles'].items())
chips = ''.join(f'<a class="chip" href="#s-{SLUG.get(st, "x")}">{e(st)}</a>' for st in PJ['styles'])
shop = f'''<section class="band" id="shop">
  <div class="wrap">
    <div class="chap nonum"><div><div class="kick"><span class="en">Shop the look</span>집공부가 고른 가구</div><h1>추천 가구 모음</h1></div><div class="cside">사이트 예시 사진의 분위기에 맞춰 쿠팡에서 고른 가구예요. 사진 속 흰 점에는 비슷한 가구 정보가 있고, 아래에 <a href="#items">디자인 수납·인기 조명</a>도 따로 모아뒀어요. 5만원 이하 소품은 <a href="/oneroom/">원룸 꾸미기</a>에, 유튜브 자취 영상에 자주 나온 가구는 <a href="/oneroom/furniture/">자취 고수들의 원룸 가구</a>에 따로 모아뒀어요.</div></div>
    <p class="pkdate" style="margin:0 0 20px">가격은 {pdate(PJ.get("_가격기준", TODAY))} 쿠팡 판매가 기준이며 바뀔 수 있어요. 사진은 AI로 만든 예시이고, 점으로 표시한 상품은 사진 속 가구와 같은 제품이 아니라 비슷한 제품이에요.</p>
    <div class="subchap"><span class="en">By photo</span>사진으로 고르기</div>
    <div class="looks">
{figs}    </div>
  </div>
</section>
<section class="band sand" id="styles">
  <div class="wrap">
    <div class="subchap"><span class="en">By style</span>스타일별로 고르기</div>
    <nav class="chips" aria-label="스타일 바로가기">{chips}</nav>
{groups}  </div>
</section>
'''
CATS = PJ.get('cats', {})
CG = [g for g in CATS.get('groups', []) if g.get('items')]
def cat_items(g):
    return ''.join(card(dict(p, cat=p.get('cat') or g.get('cat') or g['title'])) for p in g['items'])
cat_html = ''
if CG:
    cat_chips = ''.join(f'<a class="chip" href="#c-{g["key"]}">{e(g["title"])}</a>' for g in CG)
    cat_groups = ''.join(f'''<div class="sgroup" id="c-{g["key"]}">
      <div class="shead"><div><span class="en">{e(g["en"])}</span><h2>{e(g["title"])}</h2><p class="otip">{e(g["tip"])}</p></div></div>
      <div class="prods">{cat_items(g)}</div>
    </div>
''' for g in CG)
    cat_html = f'''<section class="band" id="items">
  <div class="wrap">
    <div class="subchap"><span class="en">By item</span>종류별로 고르기</div>
    <p class="pkdate" style="margin:0 0 16px">쿠팡 판매량순 검색에서 후기 1,000개 이상, 별점 4.5 이상인 상품 중 디자인을 보고 골랐어요. 가격과 후기 수는 {pdate(CATS.get("_가격기준", TODAY))} 기준이라 바뀔 수 있어요.</p>
    <nav class="chips" aria-label="종류 바로가기">{cat_chips}</nav>
{cat_groups}  </div>
</section>
'''
page('/picks/', '추천 가구 모음 · 스타일별 가구와 예쁜 수납·인기 조명' + S,
     '미니멀, 북유럽 내추럴, 모던, 빈티지, 호텔식 스타일별 가구와 후기 많은 디자인 수납·인기 조명 모음. 예시 사진 속 가구와 비슷한 상품도 바로 찾아보세요.',
     '/picks/', ADTOP + shop + cat_html + more(None, 'sand' if cat_html else ''))

# 원룸·자취방 꾸미기 소형 가구 (assets/products.json의 oneroom)
import re as _re
def pnum(x):
    m = _re.search(r'([\d,]+)원', x or ''); return int(m.group(1).replace(',', '')) if m else 0
ORC = [c for c in PJ.get('oneroom', []) if c.get('items')]
or_chips = ''.join(f'<a class="chip" href="#o-{c["key"]}">{e(c["title"])}</a>' for c in ORC)
def or_items(c):
    out = []
    for p in c['items']:
        q = dict(p); q['cat'] = q.get('cat') or c['title']
        out.append(card(q, f' data-price="{pnum(q.get("price"))}"'))
    return ''.join(out)
or_groups = ''.join(f'''<div class="sgroup" id="o-{c["key"]}">
      <div class="shead"><div><span class="en">{e(c["en"])}</span><h2>{e(c["title"])}</h2><p class="otip">{e(c["tip"])}</p></div></div>
      <div class="prods">{or_items(c)}</div>
    </div>
''' for c in ORC)
oneroom_html = f'''<section class="band" id="oneroom">
  <div class="wrap">
    <div class="chap nonum"><div><div class="kick"><span class="en">Small room</span>5만원 이하로 바꾸는 방</div><h1>원룸·자취방 꾸미기 소형 가구</h1></div><div class="cside">원룸은 큰 가구 하나보다 작은 소품 몇 개가 분위기를 더 크게 바꿔요. 택배로 받아 혼자 설치할 수 있고, 이사할 때 들고 갈 수 있는 것만 골랐어요. 침대·행거·서랍장 같은 큰 가구는 <a href="/oneroom/furniture/">자취 고수들이 실제로 쓰는 원룸 가구</a>에 따로 모아뒀어요.</div></div>
    <div class="orules">
      <div class="orule"><span class="rn">1</span><b>벽에 못 박지 않기</b><p>전·월세는 계약이 끝나면 원래 상태로 돌려놔야 해요. 붙이거나 거는 무타공 제품 위주로 골랐어요.</p></div>
      <div class="orule"><span class="rn">2</span><b>바닥 비워 두기</b><p>바닥이 보이는 면적이 넓을수록 방이 넓어 보여요. 다리 있는 가구, 문 뒤·침대 밑 수납을 먼저 쓰세요.</p></div>
      <div class="orule"><span class="rn">3</span><b>빛을 여러 개로 나누기</b><p>천장등 하나 대신 낮은 조명 2~3개를 두면 같은 방도 깊이가 생겨요.</p></div>
    </div>
    <div class="orbar">
      <nav class="chips" aria-label="종류 바로가기">{or_chips}</nav>
      <div class="chips orfilter" role="group" aria-label="가격대로 보기"><button type="button" class="chip" aria-pressed="true" data-max="0">전체 가격</button><button type="button" class="chip" aria-pressed="false" data-max="19999">1만원대까지</button><button type="button" class="chip" aria-pressed="false" data-max="30000">3만원 이하</button><button type="button" class="chip" aria-pressed="false" data-max="50000">5만원 이하</button></div>
    </div>
    <p class="pkdate">가격은 {pdate(PJ.get("_가격기준", TODAY))} 쿠팡 판매가 기준이며 바뀔 수 있어요.</p>
{or_groups}    <div class="subchap" style="margin-top:36px"><span class="en">Read more</span>같이 보면 좋은 글</div>
    <div class="cards">
      <a class="card" href="/oneroom/furniture/"><span class="cat">원룸 가구</span><h3>자취 고수들이 실제로 쓰는 원룸 가구</h3><p>유튜브 자취 영상에 자주 나온 침대·행거·파티션·식탁.</p><span class="meta">가구 모음</span></a>
      <a class="card" href="/posts/furniture-clearance-guide/"><span class="cat">인테리어</span><h3>가구 배치 치수 총정리</h3><p>통로, 침대 옆, 책상 뒤에 비워야 할 간격.</p><span class="meta">9분 읽기</span></a>
      <a class="card" href="/posts/bed-size-room-size/"><span class="cat">인테리어</span><h3>침대 크기별로 필요한 방 크기</h3><p>퀸 침대는 몇 평부터 들어갈까?</p><span class="meta">7분 읽기</span></a>
      <a class="card" href="/posts/house-orientation-sunlight/"><span class="cat">집 구하기</span><h3>남향이 무조건 좋을까?</h3><p>계절별 해 높이로 본 방향별 채광 차이.</p><span class="meta">8분 읽기</span></a>
      <a class="card" href="/planner/?room=원룸&amp;size=6"><span class="cat">무료 도구</span><h3>내 방에 맞춰 배치도 받기</h3><p>방 크기만 넣으면 가구 배치와 구매 목록이 나와요.</p><span class="meta">AI 인테리어 플래너</span></a>
    </div>
  </div>
</section>
'''
if ORC:
    page('/oneroom/', '원룸·자취방 꾸미기 소형 가구 · 5만원 이하 방꾸미기' + S,
         '조명, 러그, 수납, 작은 가구, 벽 꾸미기까지. 못 박지 않고 혼자 설치할 수 있는 5만원 이하 원룸·자취방 꾸미기 소품을 건축 실무자가 골랐어요.',
         '/oneroom/', ADTOP + oneroom_html + more(None, 'sand'))

# 유튜브 원룸·자취 영상에 자주 나온 가구 (assets/products.json의 ytpicks)
YT = PJ.get('ytpicks') or {}
if YT.get('groups'):
    VID = YT['videos']
    def yt_links(ids):
        by = {}
        for i in ids:
            if i in VID: by.setdefault(VID[i]['ch'], []).append(i)
        a = lambda i, t: f'<a href="https://www.youtube.com/watch?v={e(i)}" target="_blank" rel="nofollow noopener">{e(t)}</a>'
        return ' · '.join(a(v[0], ch) if len(v) == 1 else ch + ' ' + ', '.join(a(i, f'영상{k + 1}') for k, i in enumerate(v)) for ch, v in by.items())
    def yt_card(p):
        c = card(p)
        src = f'<span class="yts">영상에 나온 곳: {yt_links(p.get("yt", []))}</span>'
        return c.replace('<div class="pf">', src + '<div class="pf">', 1)
    yt_n = sum(len(g['items']) for g in YT['groups'])
    yt_chips = ''.join(f'<a class="chip" href="#y-{g["key"]}">{e(g["title"])}</a>' for g in YT['groups'])
    yt_groups = ''.join(f'''<div class="sgroup" id="y-{g["key"]}">
      <div class="shead"><div><span class="en">{e(g["en"])}</span><h2>{e(g["title"])}</h2><p class="otip">{e(g["tip"])}</p></div></div>
      <div class="prods">{"".join(yt_card(p) for p in g["items"])}</div>
    </div>
''' for g in YT['groups'])
    yt_src = ''.join(f'<li><a href="https://www.youtube.com/watch?v={e(i)}" target="_blank" rel="nofollow noopener">{e(v["t"])}</a> <span>{e(v["ch"])} · {pdate(v["d"])}</span></li>'
                     for i, v in sorted(VID.items(), key=lambda kv: kv[1]['d'], reverse=True))
    yt_html = f'''<section class="band" id="ytpicks">
  <div class="wrap">
    <div class="chap nonum"><div><div class="kick"><span class="en">Seen on YouTube</span>자취 영상에 자주 나온 가구</div><h1>자취 고수들이 실제로 쓰는 원룸 가구 {yt_n}가지</h1></div><div class="cside">조회수가 높은 원룸·자취 유튜브 영상 {len(VID)}개의 설명란과 목차를 모아, 여러 영상에 겹쳐 나온 가구만 골랐어요. 예쁜 것보다 좁은 방에서 실제로 쓰는 가구 위주예요.</div></div>
    <div class="orules">
      <div class="orule"><span class="rn">1</span><b>많이 본 영상만</b><p>조회수 5만 회 이상, 최근 3년 안에 올라온 원룸·자취 영상의 설명란과 목차를 봤어요.</p></div>
      <div class="orule"><span class="rn">2</span><b>겹쳐 나온 가구만</b><p>한 영상에만 나온 건 빼고, 대부분 두 개 이상 영상에 나온 가구 종류만 남겼어요.</p></div>
      <div class="orule"><span class="rn">3</span><b>후기 많은 상품으로</b><p>같은 종류 중 쿠팡에서 후기가 많은 상품을 붙였어요. 영상 속 제품과 같은 제품은 아닐 수 있어요.</p></div>
    </div>
    <nav class="chips" aria-label="종류 바로가기">{yt_chips}</nav>
    <p class="pkdate">가격은 {pdate(YT.get("_가격기준", TODAY))} 쿠팡 판매가 기준이며 바뀔 수 있어요. 침대처럼 큰 가구는 사기 전에 방 치수와 현관·엘리베이터 폭을 꼭 재 보세요.</p>
{yt_groups}    <div class="subchap" style="margin-top:36px"><span class="en">Sources</span>참고한 영상</div>
    <ul class="ytsrc">{yt_src}</ul>
    <div class="subchap" style="margin-top:36px"><span class="en">Read more</span>같이 보면 좋은 글</div>
    <div class="cards">
      <a class="card" href="/oneroom/"><span class="cat">원룸 꾸미기</span><h3>5만원 이하 원룸 소품</h3><p>조명, 러그, 수납, 벽 꾸미기까지 못 박지 않는 소품.</p><span class="meta">원룸 꾸미기</span></a>
      <a class="card" href="/posts/bed-size-room-size/"><span class="cat">인테리어</span><h3>침대 크기별로 필요한 방 크기</h3><p>퀸 침대는 몇 평부터 들어갈까?</p><span class="meta">7분 읽기</span></a>
      <a class="card" href="/posts/furniture-clearance-guide/"><span class="cat">인테리어</span><h3>가구 배치 치수 총정리</h3><p>통로, 침대 옆, 책상 뒤에 비워야 할 간격.</p><span class="meta">9분 읽기</span></a>
      <a class="card" href="/planner/?room=원룸&amp;size=6"><span class="cat">무료 도구</span><h3>내 방에 넣어 보기</h3><p>방 크기를 넣으면 이 가구들이 들어가는지 배치도로 보여 줘요.</p><span class="meta">AI 인테리어 플래너</span></a>
    </div>
  </div>
</section>
'''
    page('/oneroom/furniture/', f'자취 고수들이 실제로 쓰는 원룸 가구 {yt_n}가지 · 유튜브 자취 영상 모음' + S,
         f'조회수 높은 원룸·자취 유튜브 영상 {len(VID)}개에 겹쳐 나온 가구만 모았어요. 수납침대, 행거, 파티션, 원형 식탁, 빨래건조대까지 좁은 방에서 실제로 쓰는 가구와 쿠팡 상품.',
         '/oneroom/', ADTOP + yt_html + more(None, 'sand'))

# sitemap.xml은 _build/sitemap.py가 만든다(모든 페이지를 빌드한 뒤 실행)
print('pages built', CSSV, JSV)
