# jipgongbu 집공부

https://jipgongbu.co.kr

## 페이지 고치는 법
- 홈·AI 플래너·성향 테스트·글·평수 계산기·체크리스트: `_build/parts/*.html`(구역 내용), `assets/main.css`, `assets/main.js`를 고친 뒤 `python3 _build/pages.py`
- 소개·개인정보·연락처·글 본문(posts): `_build/subpages.py`를 고친 뒤 `python3 _build/subpages.py`
- 추천 가구(쿠팡 파트너스 링크): `assets/products.json`
- sitemap.xml은 마지막에 `python3 _build/sitemap.py`로 만든다. 모든 페이지를 자동으로 넣고, lastmod는 내용이 실제로 바뀐 날(캐시용 ?v= 해시 변경은 제외, 기록은 `_build/lastmod.json`)
- 전체 빌드: `python3 _build/pages.py && python3 _build/subpages.py && python3 _build/sitemap.py`
- 검색 알림: 배포가 끝나면 `.github/workflows/indexnow.yml`이 내용이 바뀐 페이지를 IndexNow로 네이버·빙에 보낸다(키 파일은 루트의 `430e71731af64922e81493320962b286.txt`, 공개돼도 되는 값). 전체를 다시 보내려면 Actions → IndexNow → Run workflow. 구글은 IndexNow를 쓰지 않으니 서치콘솔에서 사이트맵·색인 요청

## 인테리어 플래너
- 계산 엔진: `assets/plan-core.js` (배치, 실무 점검, 진단 점수, 구매 목록, 평면도·입체 그림). 화면과 무관해서 Node에서도 돈다.
  - 실무 기준 숫자(통로 60cm, 외벽 띄우기 5cm, 가구 점유율 40%/50% 등)는 맨 위 `STD` 한 곳에서 고친다.
  - 지금 방 상태 질문은 `QS`, 방 종류별 기본 구조는 `ROOMS`, 가구 목록·가격대는 `CAT`.
  - `CAT`에서 `pl:"none"`은 자동 배치에 안 쓰고 '가구·벽 추가'로만 넣는 가구. `wm`이 있으면 벽에 거는 물건(바닥에서 걸린 높이, m)이라 바닥 점유·통로 계산에서 빠지고, 벽에 붙었는지·창/문 자리인지·아래 가구와 높이가 겹치는지 따로 점검한다.
  - 벽에 붙이기: `wallSnap`(버튼), 끌 때 벽 근처 자동 붙임: `edgeSnap`. 붙일 수 있는 벽면 목록은 `wallSegs`(방 네 벽 + 직접 세운 벽 + 화장실 바깥벽).
- 2D 평면은 늘 편집 상태: 가구를 바로 끌어서 옮긴다. 휴대폰에선 가구 위에서만 스크롤을 막는다.
- 편집 패널: 크기 고르기(`CAT.sz` + 편집 전용 `PS`, `sizesOf`), 색(`col`, 3D·평면도에 반영), 복사, 되돌리기·다시(Ctrl+Z / Ctrl+Shift+Z), 고른 가구에서 벽·가구까지 거리 점선(`dimsSvg`). 내 플랜은 이 기기에 자동 저장(`jg_last`)되고 예시 화면에 '이어서 보기'가 뜬다.
- 보기: '2D 평면' / '3D 입체' / '2D+3D 같이'(마지막 선택을 localStorage `jg_view`에 기억). 같이 보기에서는 2D에서 끄는 동안 3D가 `place()`로 바로 따라 움직인다.
- 회전: 가구 값은 x,y,w,d(90° 단위 발자국) + `f`(등 방향 0위·1오른쪽·2아래·3왼쪽) + `ang`(-45~45° 기울기). `rotTo`가 전체 각도를 이 값으로 바꾼다. `f`가 없으면 `faceOf`가 정함(의자는 책상을 보게, 나머지는 가까운 벽을 등지게). 기울어진 가구는 겹침·통로 계산에 실제 모양을 쓰고, 나머지 점검은 감싸는 사각형(`aabb`)으로 한다.
- 화면: `assets/planner.js` + `_build/parts/ai.html` (플래너 페이지에서만 불러옴)
- 3D 보기: `assets/plan3d.js` ('3D 입체'를 눌렀을 때만 불러옴). three.js는 필요한 부분만 묶은 `assets/vendor/three-room.js` (MIT, `THREE-LICENSE.txt`).
  - 다시 묶을 때: `npm i three esbuild` 후 필요한 클래스만 export하는 entry 파일을 `esbuild --bundle --minify --format=esm`으로 묶는다.
  - 햇빛: 창 방향 + 계절 + 시각으로 서울 기준 해 위치를 계산. 천장·윗집 발코니는 보이지 않게 그림자만 만든다.
- 평수별 배치 예시 페이지(`/planner/oneroom-6py/` 등): 목록은 `_build/plan_examples.js`의 `PRESETS`. `python3 _build/pages.py`가 node로 계산해서 만든다.
- AI 방 사진 분석은 보류 중(서버·로그인·결제 준비 후 다시 붙일 예정).
