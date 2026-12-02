/* plan3d.js — 집공부 플래너 3D 보기. '3D로 보기'를 눌렀을 때만 불러온다(three.js 묶음: vendor/three-room.js).
   좌표: 평면도 x → 3D x, 평면도 y → 3D z, 높이 → 3D y. 방 가운데가 원점.
   햇빛: 창 방향(남/동/서/북) + 계절 + 시각으로 서울 기준 해 위치를 계산해 그림자를 만든다. */
import * as T from "./vendor/three-room.js";

const LAT = 37.57, WALL_H = 2.4, WALL_T = 0.12;
const DIR_AZ = { "남": 180, "동": 90, "서": 270, "북": 0 };
const DECL = { summer: 23.44, mid: 0, winter: -23.44 };

/* 서울 기준 해 높이·방위 (태양시) */
export function sunPos(season, hour) {
  const lat = LAT * Math.PI / 180, d = (DECL[season] ?? 0) * Math.PI / 180, H = (15 * (hour - 12)) * Math.PI / 180;
  const alt = Math.asin(Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(d) * Math.cos(lat)); // 남쪽 기준, 서쪽 +
  return { alt, az: (az * 180 / Math.PI + 180 + 360) % 360 }; // az: 북쪽 0° 시계 방향
}

const mat = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: new T.Color(c), roughness: 0.82, metalness: 0 }, o));
const tint = (hex, t) => { const c = new T.Color(hex); return c.lerp(new T.Color("#ffffff"), t); };
const shade = (hex, k) => { const c = new T.Color(hex); c.multiplyScalar(k); return c; };

export function create(container) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.domElement.style.display = "block"; renderer.domElement.style.width = "100%"; renderer.domElement.style.touchAction = "none";
  renderer.domElement.setAttribute("aria-label", "가구 배치 3D 보기. 끌어서 돌리고, 두 손가락이나 휠로 확대해요.");
  container.appendChild(renderer.domElement);

  const scene = new T.Scene(); scene.background = new T.Color("#F3EEE6");
  const cam = new T.PerspectiveCamera(42, 1, 0.05, 200);
  const ctl = new T.OrbitControls(cam, renderer.domElement);
  ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.maxPolarAngle = Math.PI * 0.495; ctl.minDistance = 1.5; ctl.maxDistance = 30; ctl.screenSpacePanning = true;
  const hemi = new T.HemisphereLight(0xffffff, 0xd9c6ab, 0.75); scene.add(hemi);
  const fill = new T.DirectionalLight(0xffffff, 0.22); fill.position.set(-5, 8, 6); scene.add(fill);
  const sun = new T.DirectionalLight(0xfff0d8, 2.6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);

  let groups = [], selI = -1, root = null, sides = {}, dims = { W: 4, D: 4 }, data = null, sunState = { season: "winter", hour: 12 }, raf = 0, alive = true;

  function size() {
    const w = Math.max(200, container.clientWidth), fh = +container.dataset.h, h = fh > 0 ? Math.round(fh) : Math.round(Math.min(600, Math.max(320, w * 0.62)));
    renderer.setSize(w, h, false); renderer.domElement.style.height = h + "px"; cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size); ro.observe(container); size();

  function edges(mesh, op = 0.28) {
    const e = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 30), new T.LineBasicMaterial({ color: 0x2b2622, transparent: true, opacity: op }));
    mesh.add(e); return mesh;
  }
  function box(w, h, d, m, x, y, z, opt = {}) {
    const g = new T.Mesh(new T.BoxGeometry(w, h, d), m); g.position.set(x, y + h / 2, z);
    g.castShadow = opt.cast !== false; g.receiveShadow = true; if (opt.edge !== false) edges(g, opt.op); return g;
  }
  function label(ch) {
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
    x.fillStyle = "rgba(255,255,255,.92)"; x.beginPath(); x.arc(32, 32, 28, 0, Math.PI * 2); x.fill();
    x.lineWidth = 3; x.strokeStyle = "#2B2622"; x.stroke(); x.fillStyle = "#2B2622"; x.font = `bold ${ch.length > 1 ? 26 : 34}px sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ch, 32, 34);
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false })); s.scale.set(0.34, 0.34, 1); s.renderOrder = 10; return s;
  }

  /* 벽 하나: 길이 L을 따라 개구부(창·문)를 비우고 조각으로 쌓는다 */
  function wallSide(side, W, D, openings, wallMat) {
    const grp = new T.Group(), horiz = side === "top" || side === "bottom", L = horiz ? W + 2 * WALL_T : D, off = horiz ? -WALL_T : 0;
    const ops = openings.map(o => ({ a: o.a - off, b: o.b - off, y0: o.y0, y1: o.y1, glass: o.glass })).sort((p, q) => p.a - q.a);
    const pieces = []; let cur = 0;
    for (const o of ops) { if (o.a > cur) pieces.push([cur, o.a, 0, WALL_H]); if (o.y0 > 0.01) pieces.push([o.a, o.b, 0, o.y0]); if (o.y1 < WALL_H) pieces.push([o.a, o.b, o.y1, WALL_H]); cur = Math.max(cur, o.b) }
    if (cur < L) pieces.push([cur, L, 0, WALL_H]);
    const place = (a, b, y0, y1, m, thick) => {
      const len = b - a, h = y1 - y0, t = thick || WALL_T, mid = a + len / 2 + off;
      let mesh;
      if (horiz) mesh = box(len, h, t, m, mid - W / 2, y0, side === "top" ? -D / 2 - WALL_T / 2 : D / 2 + WALL_T / 2, { op: 0.18 });
      else mesh = box(t, h, len, m, side === "left" ? -W / 2 - WALL_T / 2 : W / 2 + WALL_T / 2, y0, mid - D / 2, { op: 0.18 });
      grp.add(mesh); return mesh;
    };
    pieces.forEach(p => { if (p[1] - p[0] > 0.005 && p[3] - p[2] > 0.005) place(p[0], p[1], p[2], p[3], wallMat) });
    ops.filter(o => o.glass).forEach(o => { const g = place(o.a, o.b, o.y0, o.y1, new T.MeshStandardMaterial({ color: 0xcfe3ea, transparent: true, opacity: 0.22, roughness: 0.1 }), 0.02); g.castShadow = false; g.children.forEach(c => c.material.opacity = 0.4) });
    return grp;
  }

  function build(d) {
    data = d; if (root) { scene.remove(root); root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose() }) }) }
    root = new T.Group(); scene.add(root); sides = {}; groups = [];
    const g = d.g, W = g.W, D = g.D, pal = d.pal, CAT = d.CAT; dims = { W, D };
    const X = x => x - W / 2, Z = z => z - D / 2;
    // 바닥
    const floor = new T.Mesh(new T.PlaneGeometry(W, D), mat("#D9BE98", { roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
    // 베란다
    (g.balc || []).forEach(b => {
      const r = b.side === "top" ? [b.a, -b.d - WALL_T, b.b - b.a, b.d] : b.side === "bottom" ? [b.a, D + WALL_T, b.b - b.a, b.d] : b.side === "left" ? [-b.d - WALL_T, b.a, b.d, b.b - b.a] : [W + WALL_T, b.a, b.d, b.b - b.a];
      const sl = box(r[2], 0.06, r[3], mat("#E4DED4"), X(r[0] + r[2] / 2), -0.06, Z(r[1] + r[3] / 2), { cast: false, op: 0.2 }); root.add(sl);
      const gm = new T.MeshStandardMaterial({ color: 0xd7e7ec, transparent: true, opacity: 0.35, roughness: 0.1 });
      const rail = b.side === "top" || b.side === "bottom" ? box(r[2], 1.1, 0.04, gm, X(r[0] + r[2] / 2), 0, Z(b.side === "top" ? r[1] + 0.02 : r[1] + r[3] - 0.02), { cast: false, op: 0.35 }) : box(0.04, 1.1, r[3], gm, X(b.side === "left" ? r[0] + 0.02 : r[0] + r[2] - 0.02), 0, Z(r[1] + r[3] / 2), { cast: false, op: 0.35 });
      root.add(rail);
    });
    // 벽 (창·문 개구부)
    const wallMat = () => mat(tint(pal[0][1], 0.15), { roughness: 0.92 });
    for (const side of ["top", "right", "bottom", "left"]) {
      const ops = [];
      g.wins.concat(g.bathWins || []).filter(w => w.side === side).forEach(w => {
        const toBalc = (g.balc || []).some(b => b.side === side && b.a < w.b && w.a < b.b);
        ops.push({ a: w.a, b: w.b, y0: toBalc ? 0.05 : 0.9, y1: toBalc ? 2.2 : 2.1, glass: true });
      });
      if (g.door && g.door.side === side) ops.push({ a: g.door.at, b: g.door.at + g.door.w, y0: 0, y1: 2.1, glass: false });
      const m = wallMat(), grp = wallSide(side, W, D, ops, m); grp.userData.mats = []; grp.traverse(o => { if (o.isMesh) grp.userData.mats.push(o.material) });
      grp.userData.normal = side === "top" ? new T.Vector3(0, 0, -1) : side === "bottom" ? new T.Vector3(0, 0, 1) : side === "left" ? new T.Vector3(-1, 0, 0) : new T.Vector3(1, 0, 0);
      sides[side] = grp; root.add(grp);
      // 벽을 숨겨도 방 경계가 보이도록 바닥 띠
      const horiz = side === "top" || side === "bottom";
      root.add(box(horiz ? W + 2 * WALL_T : WALL_T, 0.03, horiz ? WALL_T : D, mat("#4A4039"), horiz ? 0 : (side === "left" ? -W / 2 - WALL_T / 2 : W / 2 + WALL_T / 2), 0, horiz ? (side === "top" ? -D / 2 - WALL_T / 2 : D / 2 + WALL_T / 2) : 0, { cast: false, edge: false }));
    }
    // 보이지 않는 천장·윗집 발코니: 그림자만 만들어 햇빛이 창으로만 들어오게
    { let x0 = -WALL_T, x1 = W + WALL_T, z0 = -WALL_T, z1 = D + WALL_T;
      (g.balc || []).forEach(b => { if (b.side === "top") z0 = Math.min(z0, -b.d - WALL_T); if (b.side === "bottom") z1 = Math.max(z1, D + b.d + WALL_T); if (b.side === "left") x0 = Math.min(x0, -b.d - WALL_T); if (b.side === "right") x1 = Math.max(x1, W + b.d + WALL_T) });
      const cm = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), ceil = new T.Mesh(new T.BoxGeometry(x1 - x0, 0.12, z1 - z0), cm);
      ceil.position.set(X((x0 + x1) / 2), WALL_H + 0.06, Z((z0 + z1) / 2)); ceil.castShadow = true; ceil.receiveShadow = false; root.add(ceil) }
    // 고정물
    g.fixtures.forEach(f => {
      const cx = X(f.x + f.w / 2), cz = Z(f.y + f.d / 2);
      if (f.kind === "kit") {
        root.add(box(f.w, 0.82, f.d, mat("#E9E3DA"), cx, 0, cz)); root.add(box(f.w, 0.04, f.d, mat("#8C7B6B"), cx, 0.82, cz, { op: 0.2 }));
        const up = 0.35, ux = f.side === "left" ? X(f.x + up / 2) : f.side === "right" ? X(f.x + f.w - up / 2) : cx, uz = f.side === "top" ? Z(f.y + up / 2) : f.side === "bottom" ? Z(f.y + f.d - up / 2) : cz;
        root.add(box(f.side === "left" || f.side === "right" ? up : f.w, 0.7, f.side === "top" || f.side === "bottom" ? up : f.d, mat("#E9E3DA"), ux, 1.5, uz));
      } else if (f.kind === "closet") root.add(box(f.w, 2.3, f.d, mat("#E2D7C8"), cx, 0, cz));
      else if (f.kind === "tile") { const t = new T.Mesh(new T.PlaneGeometry(f.w, f.d), mat("#CFC8BE")); t.rotation.x = -Math.PI / 2; t.position.set(cx, 0.004, cz); t.receiveShadow = true; root.add(t) }
      else if (f.kind === "bath") {
        const t = new T.Mesh(new T.PlaneGeometry(f.w, f.d), mat("#DCE5E8")); t.rotation.x = -Math.PI / 2; t.position.set(cx, 0.005, cz); root.add(t);
        const bm = mat("#EEF1F1"), th = 0.1, dr = f.door, edgesB = [["top", f.y], ["bottom", f.y + f.d], ["left", f.x], ["right", f.x + f.w]];
        edgesB.forEach(([e, v]) => {
          const onBoundary = (e === "top" && v < 0.01) || (e === "bottom" && v > D - 0.01) || (e === "left" && v < 0.01) || (e === "right" && v > W - 0.01);
          if (onBoundary) return;
          const horiz = e === "top" || e === "bottom", a0 = horiz ? f.x : f.y, a1 = horiz ? f.x + f.w : f.y + f.d;
          const isDoor = (f.side === "left" && e === "right") || (f.side === "right" && e === "left") || (f.side === "top" && e === "bottom") || (f.side === "bottom" && e === "top");
          const segs = isDoor ? [[a0, dr.a, 0, WALL_H], [dr.b, a1, 0, WALL_H], [dr.a, dr.b, 2.1, WALL_H]] : [[a0, a1, 0, WALL_H]];
          const off = (e === "top" || e === "left") ? th / 2 : -th / 2;
          segs.forEach(([p, q, y0, y1]) => { if (q - p < 0.01) return; const len = q - p, mid = p + len / 2;
            root.add(horiz ? box(len, y1 - y0, th, bm, X(mid), y0, Z(v + off), { op: 0.2 }) : box(th, y1 - y0, len, bm, X(v + off), y0, Z(mid), { op: 0.2 })) });
        });
        // 변기·세면대 (단순 모양)
        const inX = f.side === "left" ? f.x + 0.35 : f.side === "right" ? f.x + f.w - 0.35 : f.x + f.w * 0.75, inZ = f.side === "top" ? f.y + 0.35 : f.side === "bottom" ? f.y + f.d - 0.35 : f.y + f.d * 0.75;
        const toilet = new T.Mesh(new T.CylinderGeometry(0.19, 0.17, 0.4, 20), mat("#FFFFFF", { roughness: 0.3 })); toilet.position.set(X(inX), 0.2, Z(inZ)); toilet.castShadow = true; root.add(toilet);
      }
    });
    (g.points || []).forEach(p => {
      const inward = 0.12, px = X(p.side === "left" ? inward / 2 : p.side === "right" ? W - inward / 2 : p.x), pz = Z(p.side === "top" ? inward / 2 : p.side === "bottom" ? D - inward / 2 : p.y);
      const along = p.side === "top" || p.side === "bottom";
      if (p.kind === "ac") root.add(box(along ? 0.85 : 0.22, 0.28, along ? 0.22 : 0.85, mat("#FAFAF8"), px, 2.0, pz));
      else if (p.kind === "out") root.add(box(along ? 0.1 : 0.03, 0.1, along ? 0.03 : 0.1, mat("#FFFFFF"), px, 0.3, pz, { cast: false }));
      else root.add(box(along ? 0.45 : 0.3, 0.6, along ? 0.3 : 0.45, mat("#F3E6CF"), px, 1.1, pz));
    });
    // 가구
    const woodP = pal[1][1], base = pal[0][1], acc = pal[2][1];
    d.items.forEach((it, i) => {
      const wood = it.col || woodP; // 가구마다 고른 색
      // 모델은 '등이 위쪽(-z)' 기준으로 만들고 그룹을 돌린다: A = 등 방향 f*90 + 기울기 ang (평면에서 시계 방향)
      const f = d.face ? d.face(i) : 0, odd = f % 2 === 1, A = f * 90 + (it.ang || 0);
      const c = CAT[it.k] || { h: 0.8 }, h = it.h || c.h || 0.8, w = odd ? it.d : it.w, dd = odd ? it.w : it.d, grp = new T.Group(), z0 = c.wm != null ? (it.z != null ? it.z : c.wm) : 0;
      grp.position.set(X(it.x + it.w / 2), z0, Z(it.y + it.d / 2)); grp.rotation.y = -A * Math.PI / 180;
      const near = () => ["top", 0], endNear = () => "top";
      const legs = (top, m) => { const l = 0.04, ix = w / 2 - 0.05, iz = dd / 2 - 0.05; [[-ix, -iz], [ix, -iz], [-ix, iz], [ix, iz]].forEach(([a, b]) => grp.add(box(l, top, l, m, a, 0, b, { op: 0.15 }))) };
      const k = it.k;
      if (it.rug) { const r = box(w, 0.012, dd, mat(it.col ? tint(it.col, 0.25) : tint(acc, 0.55), { roughness: 1 }), 0, 0, 0, { cast: false, op: 0.12 }); grp.add(r) }
      else if (k === "bed") {
        grp.add(box(w, 0.28, dd, mat(wood), 0, 0, 0)); grp.add(box(w - 0.04, 0.2, dd - 0.04, mat("#FBFAF7", { roughness: 0.95 }), 0, 0.28, 0, { op: 0.15 }));
        const e = endNear(), alongX = e === "left" || e === "right", hb = 0.07, sign = e === "left" || e === "top" ? -1 : 1;
        grp.add(alongX ? box(hb, 0.95, dd, mat(wood), sign * (w / 2 - hb / 2), 0, 0) : box(w, 0.95, hb, mat(wood), 0, 0, sign * (dd / 2 - hb / 2)));
        const n = (alongX ? dd : w) >= 1.35 ? 2 : 1, span = (alongX ? dd : w) - 0.2;
        for (let j = 0; j < n; j++) { const o = -span / 2 + span / n * (j + 0.5), pw = span / n - 0.08;
          grp.add(alongX ? box(0.32, 0.12, pw, mat("#FFFFFF", { roughness: 1 }), sign * (w / 2 - 0.3), 0.48, o, { op: 0.12 }) : box(pw, 0.12, 0.32, mat("#FFFFFF", { roughness: 1 }), o, 0.48, sign * (dd / 2 - 0.3), { op: 0.12 })) }
        grp.add(alongX ? box(w * 0.55, 0.05, dd - 0.02, mat(tint(acc, 0.35), { roughness: 1 }), -sign * w * 0.2, 0.48, 0, { op: 0.12 }) : box(w - 0.02, 0.05, dd * 0.55, mat(tint(acc, 0.35), { roughness: 1 }), 0, 0.48, -sign * dd * 0.2, { op: 0.12 }));
      } else if (["desk", "ldesk", "dining", "coffee", "lowtable", "side", "vanity"].includes(k)) {
        const m = mat(wood); grp.add(box(w, 0.04, dd, m, 0, h - 0.04, 0)); legs(h - 0.04, mat(shade(wood, 0.8)));
        if (k === "vanity") grp.add(box(Math.min(.6, w * .6), 0.7, 0.03, mat("#DDE7EA", { roughness: 0.15 }), 0, h + 0.15, -dd / 2 + 0.03));
      } else if (k === "ochair" || k === "dchair") {
        const m = mat(k === "ochair" ? (it.col || "#3A3A3A") : wood); grp.add(box(w * 0.85, 0.06, dd * 0.85, m, 0, 0.42, 0)); legs(0.42, mat(shade(k === "ochair" ? "#3A3A3A" : wood, 0.8)));
        grp.add(box(w * 0.85, 0.45, 0.05, m, 0, 0.48, -dd * 0.4));
      } else if (["sofa", "sofabed", "sofa1", "armchair"].includes(k)) {
        const m = mat(tint(wood, 0.45), { roughness: 1 }), cm = mat(tint(base, 0.05), { roughness: 1 }), nb = near(), alongX = w >= dd, sign = nb[0] === "left" || nb[0] === "top" ? -1 : 1;
        grp.add(box(w, 0.4, dd, m, 0, 0, 0)); grp.add(box(w - 0.1, 0.08, dd - 0.1, cm, 0, 0.4, 0, { op: 0.12 }));
        grp.add(alongX ? box(w, 0.42, 0.18, m, 0, 0.4, sign * (dd / 2 - 0.09)) : box(0.18, 0.42, dd, m, sign * (w / 2 - 0.09), 0.4, 0));
        if (alongX) { grp.add(box(0.14, 0.22, dd, m, -w / 2 + 0.07, 0.4, 0)); grp.add(box(0.14, 0.22, dd, m, w / 2 - 0.07, 0.4, 0)) }
        else { grp.add(box(w, 0.22, 0.14, m, 0, 0.4, -dd / 2 + 0.07)); grp.add(box(w, 0.22, 0.14, m, 0, 0.4, dd / 2 - 0.07)) }
      } else if (k === "shelf" || k === "bookcase") {
        const m = mat(wood), alongX = w >= dd, n = Math.max(3, Math.round(h / 0.38));
        grp.add(alongX ? box(0.03, h, dd, m, -w / 2 + 0.015, 0, 0) : box(w, h, 0.03, m, 0, 0, -dd / 2 + 0.015)); grp.add(alongX ? box(0.03, h, dd, m, w / 2 - 0.015, 0, 0) : box(w, h, 0.03, m, 0, 0, dd / 2 - 0.015));
        const nb = near(), sign = nb[0] === "left" || nb[0] === "top" ? -1 : 1;
        grp.add(alongX ? box(w, h, 0.02, m, 0, 0, sign * (dd / 2 - 0.01)) : box(0.02, h, dd, m, sign * (w / 2 - 0.01), 0, 0));
        for (let j = 0; j <= n; j++) grp.add(box(w - 0.02, 0.025, dd - 0.02, m, 0, Math.min(h - 0.025, j * h / n), 0, { op: 0.15 }));
        for (let j = 0; j < n; j++) if (j % 2 === 0) grp.add(box((alongX ? w : dd) * 0.35, 0.22, 0.14, mat(tint(acc, 0.2)), alongX ? -w * 0.2 : 0, j * h / n + 0.025, alongX ? 0 : -dd * 0.2, { op: 0.1 }));
      } else if (k === "hanger") {
        const m = mat("#3A3A3A", { metalness: 0.3, roughness: 0.5 }), alongX = w >= dd, L = alongX ? w : dd;
        [-1, 1].forEach(sg => grp.add(alongX ? box(0.03, h, 0.03, m, sg * (L / 2 - 0.03), 0, 0) : box(0.03, h, 0.03, m, 0, 0, sg * (L / 2 - 0.03))));
        grp.add(alongX ? box(w, 0.03, 0.03, m, 0, h - 0.05, 0) : box(0.03, 0.03, dd, m, 0, h - 0.05, 0));
        const cols = [tint(base, 0.1), tint(wood, 0.3), tint(acc, 0.2), "#C9C4BC", tint(wood, 0.05)], n = Math.max(3, Math.floor(L / 0.14));
        for (let j = 0; j < n; j++) { const o = -L / 2 + 0.1 + (L - 0.2) * j / (n - 1), hh = 0.7 + (j % 3) * 0.12;
          grp.add(alongX ? box(0.07, hh, dd * 0.8, mat(cols[j % cols.length], { roughness: 1 }), o, h - 0.08 - hh, 0, { op: 0.1 }) : box(dd * 0.8 > 0.3 ? 0.4 : dd * 0.8, hh, 0.07, mat(cols[j % cols.length], { roughness: 1 }), 0, h - 0.08 - hh, o, { op: 0.1 })) }
      } else if (k === "tv") {
        grp.add(box(w, h, dd, mat(wood), 0, 0, 0)); const alongX = w >= dd, tw = Math.min(1.25, (alongX ? w : dd) * 0.85);
        grp.add(alongX ? box(tw, tw * 0.58, 0.05, mat("#151515", { roughness: 0.3 }), 0, h + 0.05, 0) : box(0.05, tw * 0.58, tw, mat("#151515", { roughness: 0.3 }), 0, h + 0.05, 0));
      } else if (k === "plant") {
        grp.add(new T.Mesh(new T.CylinderGeometry(0.17, 0.13, 0.35, 18), mat("#B8875A"))); grp.children[grp.children.length - 1].position.y = 0.175;
        const leaf = new T.Mesh(new T.SphereGeometry(0.32, 18, 14), mat("#6F8F6A", { roughness: 1 })); leaf.position.y = 0.85; leaf.scale.set(1, 1.35, 1); leaf.castShadow = true; grp.add(leaf);
      } else if (k === "lamp") {
        grp.add(box(0.28, 0.03, 0.28, mat("#2B2622"), 0, 0, 0, { op: 0 })); grp.add(box(0.025, 1.3, 0.025, mat("#2B2622"), 0, 0.03, 0, { op: 0 }));
        const sh = new T.Mesh(new T.CylinderGeometry(0.13, 0.2, 0.26, 20, 1, true), new T.MeshStandardMaterial({ color: 0xf6e7c8, emissive: 0xf3d9a4, emissiveIntensity: 0.6, side: T.DoubleSide })); sh.position.y = 1.4; grp.add(sh);
      } else if (k === "bunk") {
        const m = mat(wood), p = 0.06, ix = w / 2 - p / 2, iz = dd / 2 - p / 2;
        [[-ix, -iz], [ix, -iz], [-ix, iz], [ix, iz]].forEach(([a, b]) => grp.add(box(p, h, p, m, a, 0, b, { op: 0.15 })));
        [0.22, 1.12].forEach(y => { grp.add(box(w, 0.08, dd, m, 0, y, 0)); grp.add(box(w - 0.06, 0.14, dd - 0.06, mat("#FBFAF7", { roughness: 0.95 }), 0, y + 0.08, 0, { op: 0.12 })) });
        const alongX = w >= dd; grp.add(alongX ? box(w, 0.05, 0.04, m, 0, h - 0.05, dd / 2 - 0.02) : box(0.04, 0.05, dd, m, w / 2 - 0.02, h - 0.05, 0));
        for (let j = 1; j <= 4; j++) grp.add(alongX ? box(0.42, 0.03, 0.04, m, w / 2 - 0.3, j * 0.26, dd / 2 + 0.01, { op: 0.12 }) : box(0.04, 0.03, 0.42, m, w / 2 + 0.01, j * 0.26, dd / 2 - 0.3, { op: 0.12 }));
      } else if (k === "mattress" || k === "petbed") {
        grp.add(box(w, h, dd, mat(k === "petbed" ? tint(acc, 0.35) : "#FBFAF7", { roughness: 1 }), 0, 0, 0, { op: 0.15 }));
        if (k === "mattress") { const alongX = w > dd; grp.add(alongX ? box(0.32, 0.1, dd - 0.2, mat("#FFFFFF", { roughness: 1 }), -w / 2 + 0.28, h, 0, { op: 0.1 }) : box(w - 0.2, 0.1, 0.32, mat("#FFFFFF", { roughness: 1 }), 0, h, -dd / 2 + 0.28, { op: 0.1 })) }
      } else if (["console", "island", "stool"].includes(k)) {
        const m = mat(k === "stool" ? tint(acc, 0.3) : wood); grp.add(box(w, k === "island" ? h - 0.04 : 0.04, dd, k === "island" ? mat(tint(wood, 0.25)) : m, 0, k === "island" ? 0 : h - 0.04, 0));
        if (k === "island") grp.add(box(w + 0.04, 0.04, dd + 0.04, mat("#F2EEE8", { roughness: 0.5 }), 0, h - 0.04, 0)); else legs(h - 0.04, mat(shade(wood, 0.8)));
      } else if (k === "gchair") {
        const m = mat(it.col || "#2E2E30"); grp.add(box(w * 0.75, 0.1, dd * 0.75, m, 0, 0.42, 0)); grp.add(box(0.06, 0.42, 0.06, mat("#555"), 0, 0, 0, { op: 0 })); grp.add(box(w * 0.6, 0.04, w * 0.6, mat("#555"), 0, 0.03, 0, { op: 0 }));
        grp.add(box(w * 0.7, 0.8, 0.09, m, 0, 0.5, -dd * 0.33));
      } else if (k === "beanbag") {
        const b = new T.Mesh(new T.SphereGeometry(0.5, 20, 14), mat(tint(acc, 0.25), { roughness: 1 })); b.scale.set(w, h * 1.6, dd); b.position.y = h * 0.45; b.castShadow = true; b.receiveShadow = true; grp.add(b);
      } else if (k === "recliner") {
        const m = mat(tint(wood, 0.45), { roughness: 1 }), alongX = w >= dd, nb = near(), sign = nb[0] === "left" || nb[0] === "top" ? -1 : 1;
        grp.add(box(w, 0.45, dd, m, 0, 0, 0)); grp.add(alongX ? box(w, 0.55, 0.2, m, 0, 0.45, sign * (dd / 2 - 0.1)) : box(0.2, 0.55, dd, m, sign * (w / 2 - 0.1), 0.45, 0));
      } else if (k === "piano") {
        const m = mat("#1E1C1B", { roughness: 0.35 }), alongX = w >= dd; grp.add(box(w, 0.12, dd, m, 0, h - 0.12, 0));
        grp.add(alongX ? box(w * 0.94, 0.02, dd * 0.4, mat("#F7F5F0"), 0, h, dd * 0.18, { op: 0.1 }) : box(w * 0.4, 0.02, dd * 0.94, mat("#F7F5F0"), w * 0.18, h, 0, { op: 0.1 }));
        [-1, 1].forEach(sg => grp.add(alongX ? box(0.05, h - 0.12, dd * 0.8, m, sg * (w / 2 - 0.03), 0, 0) : box(w * 0.8, h - 0.12, 0.05, m, 0, 0, sg * (dd / 2 - 0.03))));
      } else if (k === "range") {
        const m = mat(wood), n = 4; [-1, 1].forEach(sg => grp.add(w >= dd ? box(0.03, h, dd, m, sg * (w / 2 - 0.015), 0, 0) : box(w, h, 0.03, m, 0, 0, sg * (dd / 2 - 0.015))));
        for (let j = 0; j <= n; j++) grp.add(box(w - 0.02, 0.025, dd - 0.02, m, 0, Math.min(h - 0.025, j * h / n), 0, { op: 0.15 }));
        grp.add(box(Math.min(0.48, (w >= dd ? w : dd) * 0.8) * (w >= dd ? 1 : 0.7), 0.28, 0.36, mat(it.col || "#ECECEA", { roughness: 0.4 }), 0, h / n * 2 + 0.03, 0, { op: 0.15 }));
      } else if (["kimchi", "dryer", "airp", "standac", "dehum"].includes(k)) grp.add(box(w, h, dd, mat(it.col || "#ECECEA", { roughness: 0.4, metalness: 0.1 }), 0, 0, 0));
      else if (k === "rack") {
        const m = mat("#B9BDC0", { metalness: 0.4, roughness: 0.4 }), alongX = w >= dd, L = alongX ? w : dd, S = alongX ? dd : w;
        [-1, 1].forEach(a => [-1, 1].forEach(b => grp.add(alongX ? box(0.025, h, 0.025, m, a * (L / 2 - 0.03), 0, b * (S / 2 - 0.03), { op: 0 }) : box(0.025, h, 0.025, m, b * (S / 2 - 0.03), 0, a * (L / 2 - 0.03), { op: 0 }))));
        for (let j = 0; j < 4; j++) { const o = -S / 2 + 0.06 + (S - 0.12) * j / 3; grp.add(alongX ? box(L, 0.015, 0.015, m, 0, h - 0.02, o, { op: 0 }) : box(0.015, 0.015, L, m, o, h - 0.02, 0, { op: 0 })) }
        grp.add(alongX ? box(L * 0.5, 0.45, 0.02, mat(tint(acc, 0.4), { roughness: 1 }), -L * 0.15, h - 0.47, 0, { op: 0.1 }) : box(0.02, 0.45, L * 0.5, mat(tint(acc, 0.4), { roughness: 1 }), 0, h - 0.47, -L * 0.15, { op: 0.1 }));
      } else if (k === "cattower") {
        const post = mat("#C9B79A", { roughness: 1 }), pad = mat(tint(base, 0.2), { roughness: 1 });
        grp.add(box(w, 0.05, dd, pad, 0, 0, 0)); grp.add(box(0.1, h, 0.1, post, -w / 4, 0, -dd / 4, { op: 0.1 })); grp.add(box(0.1, h * 0.65, 0.1, post, w / 4, 0, dd / 4, { op: 0.1 }));
        [[h * 0.35, w / 4, dd / 4], [h * 0.65, -w / 4, -dd / 4], [h - 0.05, -w / 4, -dd / 4]].forEach(([y, a, b]) => grp.add(box(w * 0.6, 0.05, dd * 0.6, pad, a, y, b)));
      } else if (k === "treadmill") {
        const m = mat("#2B2B2D"), alongX = w >= dd, sign = near()[0] === "left" || near()[0] === "top" ? -1 : 1;
        grp.add(box(w, 0.2, dd, m, 0, 0, 0)); grp.add(box(w * (alongX ? 0.85 : 0.7), 0.01, dd * (alongX ? 0.7 : 0.85), mat("#555"), 0, 0.2, 0, { op: 0 }));
        const L = alongX ? w : dd, S = alongX ? dd : w;[-1, 1].forEach(b => grp.add(alongX ? box(0.05, h - 0.2, 0.05, m, -L / 2 + 0.1, 0.2, b * (S / 2 - 0.04)) : box(0.05, h - 0.2, 0.05, m, b * (S / 2 - 0.04), 0.2, -L / 2 + 0.1)));
        grp.add(alongX ? box(0.25, 0.08, S, m, -L / 2 + 0.15, h - 0.08, 0) : box(S, 0.08, 0.25, m, 0, h - 0.08, -L / 2 + 0.15)); void sign;
      } else if (k === "bike") {
        const m = mat("#2B2B2D"), alongX = w >= dd, L = alongX ? w : dd;
        grp.add(alongX ? box(L, 0.06, 0.4, m, 0, 0, 0) : box(0.4, 0.06, L, m, 0, 0, 0));
        grp.add(alongX ? box(0.06, 0.75, 0.06, m, L * 0.15, 0.06, 0) : box(0.06, 0.75, 0.06, m, 0, 0.06, L * 0.15)); grp.add(alongX ? box(0.25, 0.06, 0.14, mat("#444"), L * 0.15, 0.81, 0) : box(0.14, 0.06, 0.25, mat("#444"), 0, 0.81, L * 0.15));
        grp.add(alongX ? box(0.06, h - 0.06, 0.06, m, -L * 0.32, 0.06, 0) : box(0.06, h - 0.06, 0.06, m, 0, 0.06, -L * 0.32)); grp.add(alongX ? box(0.06, 0.04, 0.45, m, -L * 0.32, h - 0.04, 0) : box(0.45, 0.04, 0.06, m, 0, h - 0.04, -L * 0.32));
      } else if (k === "smallplant") {
        const pot = new T.Mesh(new T.CylinderGeometry(0.11, 0.08, 0.2, 16), mat("#B8875A")); pot.position.y = 0.1; pot.castShadow = true; grp.add(pot);
        const leaf = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), mat("#6F8F6A", { roughness: 1 })); leaf.position.y = 0.36; leaf.scale.set(1, 1.2, 1); leaf.castShadow = true; grp.add(leaf);
      } else if (k === "wtv") {
        grp.add(box(w, h, dd, mat("#151515", { roughness: 0.25, metalness: 0.2 }), 0, 0, 0));
      } else if (k === "frame") {
        const alongX = w >= dd; grp.add(box(w, h, dd, mat(shade(wood, 0.75)), 0, 0, 0));
        grp.add(alongX ? box(w - 0.08, h - 0.08, dd + 0.008, mat(tint(acc, 0.45), { roughness: 1 }), 0, 0.04, 0, { op: 0 }) : box(w + 0.008, h - 0.08, dd - 0.08, mat(tint(acc, 0.45), { roughness: 1 }), 0, 0.04, 0, { op: 0 }));
      } else if (k === "wmirror") grp.add(box(w, h, dd, mat("#DDE7EA", { roughness: 0.12, metalness: 0.2 }), 0, 0, 0));
      else if (k === "clock") {
        const cyl = new T.Mesh(new T.CylinderGeometry(Math.min(Math.max(w, dd), h) / 2, Math.min(Math.max(w, dd), h) / 2, Math.min(w, dd), 28), mat("#FBFAF7")); cyl.rotation[w >= dd ? "x" : "z"] = Math.PI / 2; cyl.position.y = h / 2; cyl.castShadow = true; edges(cyl, 0.4); grp.add(cyl);
      } else if (k === "wshelf") {
        grp.add(box(w, 0.03, dd, mat(wood), 0, 0, 0)); const alongX = w >= dd, L = alongX ? w : dd;
        for (let j = 0; j < 3; j++) { const o = -L / 2 + 0.08 + j * 0.07; grp.add(alongX ? box(0.05, 0.18 + (j % 2) * 0.03, dd * 0.75, mat(tint(acc, 0.15 + j * 0.15)), o, 0.03, 0, { op: 0.1 }) : box(dd * 0.75, 0.18 + (j % 2) * 0.03, 0.05, mat(tint(acc, 0.15 + j * 0.15)), 0, 0.03, o, { op: 0.1 })) }
      } else if (k === "wlamp") {
        grp.add(box(w * 0.5, h * 0.4, dd * 0.5, mat("#2B2622"), 0, h * 0.3, 0, { op: 0 }));
        const sh = new T.Mesh(new T.CylinderGeometry(0.07, 0.1, 0.14, 16, 1, true), new T.MeshStandardMaterial({ color: 0xf6e7c8, emissive: 0xf3d9a4, emissiveIntensity: 0.6, side: T.DoubleSide })); sh.position.y = h * 0.75; grp.add(sh);
      } else if (k === "hook") {
        const m = mat(wood), alongX = w >= dd, L = alongX ? w : dd; grp.add(alongX ? box(w, 0.06, 0.03, m, 0, h - 0.06, 0) : box(0.03, 0.06, dd, m, 0, h - 0.06, 0));
        for (let j = 0; j < 3; j++) { const o = -L / 3 + j * L / 3; grp.add(alongX ? box(0.12, 0.25, dd * 0.6, mat(tint(acc, 0.2 + j * 0.15), { roughness: 1 }), o, h - 0.33, 0, { op: 0.1 }) : box(dd * 0.6, 0.25, 0.12, mat(tint(acc, 0.2 + j * 0.15), { roughness: 1 }), 0, h - 0.33, o, { op: 0.1 })) }
      } else if (k === "mirror") grp.add(box(w, h, dd, mat("#DDE7EA", { roughness: 0.12, metalness: 0.2 }), 0, 0, 0));
      else if (k === "wall") grp.add(box(w, WALL_H, dd, mat(tint(base, 0.15), { roughness: 0.92 }), 0, 0, 0, { op: 0.2 }));
      else if (k === "fridge" || k === "washer") grp.add(box(w, h, dd, mat(it.col || "#ECECEA", { roughness: 0.4, metalness: 0.1 }), 0, 0, 0));
      else if (k === "display") { grp.add(box(w, h, dd, mat(wood), 0, 0, 0)); const alongX = w >= dd, nb = near(), sg = nb[0] === "left" || nb[0] === "top" ? 1 : -1;
        grp.add(alongX ? box(w - 0.08, h - 0.12, 0.01, mat("#DDE7EA", { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.6 }), 0, 0.06, sg * (dd / 2 + 0.005), { op: 0 }) : box(0.01, h - 0.12, dd - 0.08, mat("#DDE7EA", { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.6 }), sg * (w / 2 + 0.005), 0.06, 0, { op: 0 })) }
      else grp.add(box(w, h, dd, mat(["wardrobe", "drawer", "cabinet", "night", "tallcab", "shoe", "wcab", "mdrawer"].includes(k) ? wood : tint(wood, 0.25)), 0, 0, 0));
      if (!it.rug && k !== "wall") { const lb = label(d.ltr ? d.ltr(i) : String.fromCharCode(65 + i)); lb.position.set(0, Math.min(h, 2.2 - z0) + 0.25, 0); grp.add(lb); grp.userData.lb = lb }
      root.add(grp); groups[i] = grp;
    });
    setSun(sunState.season, sunState.hour); select(d.sel != null ? d.sel : selI);
    if (!d.keepView) resetView();
  }

  function resetView() {
    const { W, D } = dims, r = Math.max(W, D);
    cam.position.set(r * 0.5, r * 0.95, r * 0.95); ctl.target.set(0, 0.3, 0); ctl.update();
  }
  function topView() { const { W, D } = dims, r = Math.max(W, D); cam.position.set(0.001, r * 1.55, 0.01); ctl.target.set(0, 0, 0); ctl.update() }

  /* 창 방향에 맞춰 햇빛 놓기 */
  function setSun(season, hour) {
    sunState = { season, hour }; if (!data) return { up: false };
    const g = data.g, mw = g.mw, dirAz = DIR_AZ[data.dir] ?? 180;
    const nrm = mw ? ({ top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] })[mw.side] : [0, -1];
    const thN = Math.atan2(nrm[1], nrm[0]), p = sunPos(season, hour);
    const th = thN + (p.az - dirAz) * Math.PI / 180, R = 30;
    const up = p.alt > 0.02;
    sun.position.set(Math.cos(th) * Math.cos(p.alt) * R, Math.max(0.5, Math.sin(p.alt) * R), Math.sin(th) * Math.cos(p.alt) * R);
    sun.target.position.set(0, 0, 0);
    const lowK = Math.max(0, Math.min(1, p.alt / 0.6));
    sun.intensity = up ? 2.2 + 2.6 * lowK : 0; sun.color.set(new T.Color("#ffb46b").lerp(new T.Color("#fff3df"), lowK));
    hemi.intensity = up ? 0.7 : 0.95;
    const ext = Math.max(dims.W, dims.D) / 2 + 3, cm = sun.shadow.camera; cm.left = -ext; cm.right = ext; cm.top = ext; cm.bottom = -ext; cm.near = 1; cm.far = 80; cm.updateProjectionMatrix();
    return { up, alt: p.alt * 180 / Math.PI, az: p.az };
  }

  /* 카메라 쪽 벽은 안 보이게(그림자는 그대로) */
  const tmp = new T.Vector3();
  function cutaway() {
    tmp.copy(cam.position).sub(ctl.target); tmp.y = 0; tmp.normalize();
    for (const k in sides) { const grp = sides[k], hide = grp.userData.normal.dot(tmp) > 0.2;
      grp.userData.mats.forEach(m => { m.colorWrite = !hide; m.depthWrite = !hide }); grp.traverse(o => { if (o.isLineSegments) o.visible = !hide }) }
  }
  function loop() { if (!alive) return; raf = requestAnimationFrame(loop); ctl.update(); cutaway(); renderer.render(scene, cam) }
  loop();

  // 2D에서 끄는 동안 다시 만들지 않고 자리·방향만 바꿈 (cx,cy: 중심 m, A: 시계 방향 각도)
  function place(i, cx, cy, A) { const g = groups[i]; if (!g) return; g.position.x = cx - dims.W / 2; g.position.z = cy - dims.D / 2; g.rotation.y = -A * Math.PI / 180 }
  function select(i) { selI = i; groups.forEach((g, j) => { const lb = g && g.userData.lb; if (!lb) return; lb.material.color.set(j === i ? 0xf2b766 : 0xffffff); lb.scale.setScalar(j === i ? 0.44 : 0.34) }) }
  return {
    build, setSun, resetView, topView, place, select, resize: size,
    snapshot: () => renderer.domElement.toDataURL("image/png"),
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); renderer.dispose(); renderer.domElement.remove() }
  };
}
