/* 모바일 메뉴: 왼쪽에서 들어왔다 나가는 서랍 */
(function () {
  // 메뉴 클릭을 방문 통계(GA4)에 'menu_click'으로 남긴다: 어느 메뉴(top/drawer)에서 무엇을 눌렀는지
  function track(where, a) {
    if (typeof window.gtag !== 'function') return;
    var t = a.querySelector('.dtx, .dft b');
    window.gtag('event', 'menu_click', {
      menu_type: where,
      link_text: (t ? t.textContent : a.textContent).trim(),
      link_url: a.getAttribute('href'),
      transport_type: 'beacon'
    });
  }
  // data-track이 붙은 버튼 클릭은 'cta_click'으로 남긴다 (예: 홈 표지의 AI 플래너 버튼)
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-track]');
    if (!a || typeof window.gtag !== 'function') return;
    window.gtag('event', 'cta_click', { cta_id: a.getAttribute('data-track'), link_url: a.getAttribute('href') || '', transport_type: 'beacon' });
  });

  var top = document.querySelector('.bar>nav');
  if (top) top.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'); if (a) track('top', a);
  });

  var d = document.getElementById('drawer'), b = document.querySelector('.mbtn');
  if (!d || !b) return;
  var p = d.querySelector('.dpanel'), html = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var T = 300, back = null, timer = 0;

  // 지금 보고 있는 페이지 표시 (가장 길게 맞는 링크 하나만)
  var path = location.pathname, best = null, len = 0;
  if (path.indexOf('/posts/') === 0) path = '/journal/';
  [].forEach.call(d.querySelectorAll('.dnav a'), function (a) {
    var h = a.getAttribute('href');
    if (h !== '/' && path.indexOf(h) === 0 && h.length > len) { best = a; len = h.length; }
  });
  if (best) best.setAttribute('aria-current', 'page');

  function open() {
    if (!d.hidden) return;
    clearTimeout(timer);
    back = document.activeElement;
    d.hidden = false;
    html.style.overflow = 'hidden';
    b.setAttribute('aria-expanded', 'true');
    void d.offsetWidth;            // 숨김을 푼 뒤 한 번 그려야 미끄러져 들어온다
    d.classList.add('open');
    var c = d.querySelector('.dclose');
    if (c) c.focus({ preventScroll: true });
  }

  function close(then) {
    if (d.hidden) { if (then) then(); return; }
    d.classList.remove('open');
    p.style.transform = '';
    b.setAttribute('aria-expanded', 'false');
    var done = function () {
      d.hidden = true;
      html.style.overflow = '';
      if (then) then();
      else if (back && back.focus) back.focus({ preventScroll: true });
    };
    clearTimeout(timer);
    if (still.matches) done(); else timer = setTimeout(done, T);
  }

  b.addEventListener('click', open);

  d.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) { e.preventDefault(); close(); return; }
    var a = e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    e.preventDefault();
    if (a.closest('.dnav')) track('drawer', a);
    var href = a.href;
    close(function () { location.href = href; });   // 서랍이 들어간 다음 이동
  });

  document.addEventListener('keydown', function (e) {
    if (d.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    var f = p.querySelectorAll('a[href],button'), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // 왼쪽으로 밀어서 닫기
  var sx = null, sy = 0, dx = 0, axis = '';
  p.addEventListener('touchstart', function (e) {
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; axis = '';
  }, { passive: true });
  p.addEventListener('touchmove', function (e) {
    if (sx === null) return;
    var mx = e.touches[0].clientX - sx, my = e.touches[0].clientY - sy;
    if (!axis && Math.abs(mx) + Math.abs(my) > 8) axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
    if (axis !== 'x') return;
    dx = Math.min(0, mx);
    p.style.transition = 'none';
    p.style.transform = 'translateX(' + dx + 'px)';
  }, { passive: true });
  p.addEventListener('touchend', function () {
    if (sx === null) return;
    sx = null;
    p.style.transition = '';
    if (axis === 'x' && dx < -64) close();
    else p.style.transform = '';
  });

  // 뒤로 가기로 돌아왔을 때 서랍이 열린 채로 남지 않게
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    clearTimeout(timer);
    d.classList.remove('open'); d.hidden = true; p.style.transform = '';
    html.style.overflow = ''; b.setAttribute('aria-expanded', 'false');
  });

  // 화면을 넓히면 닫기
  var wide = window.matchMedia('(min-width: 761px)');
  var onWide = function () { if (wide.matches) close(); };
  if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
})();
