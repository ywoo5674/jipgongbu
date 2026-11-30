# jipgongbu 집공부

https://jipgongbu.co.kr

## 페이지 고치는 법
- 홈·AI 플래너·성향 테스트·글·평수 계산기·체크리스트: `_build/parts/*.html`(구역 내용), `assets/main.css`, `assets/main.js`를 고친 뒤 `python3 _build/pages.py`
- 소개·개인정보·연락처·글 본문(posts): `_build/subpages.py`를 고친 뒤 `python3 _build/subpages.py`
- 추천 가구(쿠팡 파트너스 링크): `assets/products.json`
- sitemap.xml은 `pages.py`가 만든다
