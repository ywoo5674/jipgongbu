# sitemap.xml 만들기: 모든 페이지를 찾아 넣고, lastmod는 "내용이 실제로 바뀐 날"로 적는다.
# 캐시용 ?v=해시만 바뀐 건 내용 변경으로 치지 않는다. 기록은 _build/lastmod.json에 남긴다.
# 사용: python3 _build/pages.py && python3 _build/subpages.py && python3 _build/sitemap.py
import hashlib, json, re, subprocess, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

R = Path(__file__).resolve().parent.parent
SITE = 'https://jipgongbu.co.kr'
DB = R / '_build' / 'lastmod.json'
TODAY = datetime.now(timezone(timedelta(hours=9))).date().isoformat()


def norm(html: str) -> str:
    html = re.sub(r'\?v=[0-9a-f]{6,}', '', html)          # 캐시 해시
    html = re.sub(r'window\.JG_P3D="[^"]*"', '', html)    # 3D 모듈 주소(해시 포함)
    return html


def digest(html: str) -> str:
    return hashlib.sha1(norm(html).encode()).hexdigest()


def pages():
    out = []
    for f in sorted(R.rglob('index.html')):
        rel = f.relative_to(R).as_posix()
        if rel.startswith(('_build/', '.git/', 'assets/')):
            continue
        html = f.read_text(encoding='utf-8')
        if re.search(r'<meta[^>]+name="robots"[^>]+noindex', html):
            continue
        url = rel[:-len('index.html')]
        out.append((url, f, html))
    # 홈 먼저, 나머지는 경로순
    out.sort(key=lambda x: (x[0] != '', x[0]))
    return out


def seed_from_git(rel: str):
    """처음 한 번: git 기록에서 내용이 마지막으로 바뀐 커밋 날짜를 찾는다."""
    try:
        log = subprocess.run(['git', 'log', '--format=%H %cs', '--', rel], cwd=R, capture_output=True, text=True, check=True).stdout.split('\n')
    except Exception:
        return None
    revs = [l.split() for l in log if l.strip()]
    last = None
    for i, (h, d) in enumerate(revs):           # 최신 → 과거
        try:
            cur = subprocess.run(['git', 'show', f'{h}:{rel}'], cwd=R, capture_output=True, text=True, check=True).stdout
        except Exception:
            break
        dg = digest(cur)
        if last is None:
            last = (dg, d)
            continue
        if dg != last[0]:
            return revs[i - 1][1]                  # 이 버전 다음 커밋에서 내용이 바뀜
        last = (dg, d)
    return revs[-1][1] if revs else None


db = json.loads(DB.read_text()) if DB.exists() else {}
seen = []
for url, f, html in pages():
    dg = digest(html)
    rel = f.relative_to(R).as_posix()
    rec = db.get(url)
    if rec is None:
        # 커밋된 내용과 같으면 git 기록의 날짜, 아니면(아직 안 올린 변경) 오늘
        try:
            head = subprocess.run(['git', 'show', f'HEAD:{rel}'], cwd=R, capture_output=True, text=True, check=True).stdout
        except Exception:
            head = ''
        date = (seed_from_git(rel) or TODAY) if head and digest(head) == dg else TODAY
        db[url] = [dg, date]
    elif rec[0] != dg:
        db[url] = [dg, TODAY]
    seen.append(url)

for k in list(db):
    if k not in seen:
        del db[k]

DB.write_text(json.dumps(db, ensure_ascii=False, indent=1, sort_keys=True) + '\n')
(R / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'  <url><loc>{SITE}/{u}</loc><lastmod>{db[u][1]}</lastmod></url>\n' for u in seen) + '</urlset>\n')
print('sitemap', len(seen), 'urls')
