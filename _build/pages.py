# 메인 페이지들(홈, 플래너, 성향 테스트, 글, 계산기, 체크리스트)과 sitemap.xml을 만든다
# 고칠 때: _build/parts/*.html(구역 내용), assets/main.css, assets/main.js를 고친 뒤 `python3 _build/pages.py`
import hashlib, html, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
P = R / '_build' / 'parts'
SITE = 'https://jipgongbu.co.kr'
TODAY = '2026-11-30'

def part(n): return (P / f'{n}.html').read_text()
def ver(f): return hashlib.md5((R / f).read_bytes()).hexdigest()[:8]
CSSV, JSV = ver('assets/main.css'), ver('assets/main.js')

NAV = [('/planner/', 'AI 인테리어', 'hl'), ('/taste/', '성향 테스트', ''), ('/journal/', '집 상식', ''),
       ('/calc/', '평수 계산기', ''), ('/checklist/', '체크리스트', '')]

TOOLS = [
    ('/planner/', 'AI planner', 'AI 인테리어 플래너', '방 종류와 평수만 고르면 색 조합, 가구 배치도, 구매 목록까지 바로 나와요.'),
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
    <a class="logo" href="/" aria-label="jipgongbu 집공부 홈"><span class="wm">jipgongbu</span><span class="wmk">집공부</span></a>
    <nav aria-label="주요 메뉴">{links}</nav>
    <form class="search" id="sform" role="search" action="/journal/"><input id="q" name="q" type="search" placeholder="곰팡이, 평수, 남향…" aria-label="글 검색"></form>
  </div>
</header>
'''

FOOTER = '''<footer class="band foot" style="padding-block:34px">
  <div class="wrap"><span>© 2026 jipgongbu 집공부</span><span><a href="/journal/">전체 글</a> · <a href="/about/">소개</a> · <a href="/privacy/">개인정보처리방침</a> · <a href="/contact/">연락처</a></span><span>정보는 일반 참고용이며 개별 건물 진단을 대신하지 않습니다.</span></div>
</footer>
'''

# 예전 한 페이지 주소(#ai, #calc 같은)로 들어오면 새 페이지로 보내기
OLD_LINKS = '''<script>(function(){var h=location.hash.slice(1),s=location.search,m={ai:"/planner/",taste:"/taste/",posts:"/journal/",featured:"/journal/#featured",calc:"/calc/",check:"/checklist/",about:"/about/"};
if(/[?&](room|size|style|budget)=/.test(s)&&(!h||h==="ai")){location.replace("/planner/"+s);return}
if(m[h])location.replace(m[h].indexOf("#")>0?m[h]:m[h]+s)})();</script>
'''

def head(path, title, desc, og_title=None, extra=''):
    url = SITE + path
    t = html.escape(title)
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t}</title>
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
</head>
'''

def write(path, doc):
    out = R / path.lstrip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc)

def page(path, title, desc, cur, body, og_title=None):
    write(path, head(path, title, desc, og_title) + '<body>\n' + header(cur) + '<main>\n' + body + '</main>\n' + FOOTER + '</body>\n</html>\n')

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
      + '</main>\n' + FOOTER + '</div>\n</body>\n</html>\n')

S = ' | jipgongbu 집공부'
page('/planner/', 'AI 인테리어 플래너 · 평수만 넣으면 가구 배치도' + S,
     '방 종류와 평수, 분위기만 고르면 색 조합, 가구 배치도, 구매 목록을 바로 받아보세요. 로그인 없이 무료로 써요.',
     '/planner/', part('ai') + '\n' + more('/planner/', ''))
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

# sitemap
urls = ['', 'planner/', 'taste/', 'journal/', 'calc/', 'checklist/',
        'posts/oneroom-layout-mistakes/', 'posts/6pyeong-oneroom-budget/', 'about/', 'privacy/', 'contact/']
(R / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'  <url><loc>{SITE}/{u}</loc><lastmod>{TODAY}</lastmod></url>\n' for u in urls) + '</urlset>\n')
print('pages built', CSSV, JSV)
