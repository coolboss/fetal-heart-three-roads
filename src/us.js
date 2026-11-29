/* ===== Simulated fetal ultrasound engine ===== */
const US = (() => {
  const W = 480, H = 400, APX = W / 2, APY = -30, HALF = 0.78; // sector half-angle (rad)
  const G = v => { const k = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${k},${k},${k})`; };
  const BLOOD = 0.035;

  // ---------- fixed speckle field ----------
  let SPECK = null;
  function speckle() {
    if (SPECK) return SPECK;
    let seed = 1234567;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const a = new Float32Array(W * H);
    for (let i = 0; i < a.length; i++) a[i] = -Math.log(rnd() + 1e-6);
    // anisotropic smoothing (lateral grain like real speckle)
    const b = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let dx = -2; dx <= 2; dx++) { const xx = x + dx; if (xx < 0 || xx >= W) continue; s += a[y * W + xx]; n++; }
      b[y * W + x] = s / n;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const y0 = Math.max(0, y - 1), y1 = Math.min(H - 1, y + 1);
      a[y * W + x] = (b[y0 * W + x] + b[y * W + x] * 2 + b[y1 * W + x]) / 4;
    }
    SPECK = a; return a;
  }

  // ---------- geometry helpers ----------
  function path(c, p) {
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    if (p.length === 2) { c.lineTo(p[1][0], p[1][1]); return; }
    for (let i = 1; i < p.length - 1; i++) {
      const last = i === p.length - 2;
      const ex = last ? p[i + 1][0] : (p[i][0] + p[i + 1][0]) / 2;
      const ey = last ? p[i + 1][1] : (p[i][1] + p[i + 1][1]) / 2;
      c.quadraticCurveTo(p[i][0], p[i][1], ex, ey);
    }
  }
  function ell(c, x, y, rx, ry, v, rot = 0) { c.fillStyle = typeof v === 'number' ? G(v) : v; c.beginPath(); c.ellipse(x, y, Math.max(.5, rx), Math.max(.5, ry), rot, 0, Math.PI * 2); c.fill(); }
  function line(c, p, w, v, cap = 'round') { path(c, p); c.lineCap = cap; c.lineJoin = 'round'; c.strokeStyle = typeof v === 'number' ? G(v) : v; c.lineWidth = w; c.stroke(); }
  function tube(c, p, w, wall = 4, wv = 0.72) { if (w <= 0) return; line(c, p, w + wall * 2, wv); line(c, p, w, BLOOD); }
  function cap(c, p, w) { line(c, p, w, BLOOD); }

  // ---------- Doppler helpers (drawn on colour layer, later masked to blood) ----------
  const COL = {
    r: ['#7a0d06', '#d8261a', '#ff8a2a'], b: ['#06207a', '#1e5ae0', '#4fd2ff']
  };
  function dTube(d, p, w, col) {
    const k = COL[col];
    line(d, p, w * 1.6, k[0]); line(d, p, w, k[1]); line(d, p, w * 0.35, k[2]);
  }
  function dBlob(d, x, y, rx, ry, col, rot = 0) {
    const k = COL[col];
    d.save(); d.translate(x, y); d.rotate(rot); d.scale(1, ry / rx);
    const g = d.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, k[2]); g.addColorStop(.45, k[1]); g.addColorStop(1, k[0]);
    d.fillStyle = g; d.beginPath(); d.arc(0, 0, rx, 0, Math.PI * 2); d.fill(); d.restore();
  }
  function dJet(d, x, y, rx, ry, rot = 0) { // aliased turbulent mosaic
    d.save(); d.translate(x, y); d.rotate(rot);
    d.beginPath(); d.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); d.clip();
    const cols = ['#ffe94a', '#3ff0ff', '#ffffff', '#ff4a2a', '#2a6bff', '#9cff5a', '#ff9a3a'];
    for (let i = 0; i < 260; i++) { d.fillStyle = cols[(i * 7 + (i >> 3)) % cols.length]; d.fillRect(-rx + ((i * 37) % (2 * rx)), -ry + ((i * 53) % (2 * ry)), 4, 3); }
    d.restore();
  }

  // ---------- body frames ----------
  function thorax(c, cx, cy, r, L, opts = {}) {
    ell(c, cx, cy, r + 20, r + 16, 0.30);           // body wall / skin
    ell(c, cx, cy, r, r - 4, 0.36);                 // lungs (homogeneous)
    // ribs (bright arcs + shadow handled by sector depth)
    c.lineCap = 'round';
    for (const a of [-2.6, -2.15, -1.0, -0.55, 0.0, 3.14]) {
      c.strokeStyle = G(0.95); c.lineWidth = 5;
      c.beginPath(); c.arc(cx, cy, r + 9, a - 0.12, a + 0.12); c.stroke();
    }
    // spine
    const sy = cy + r - 28;
    c.fillStyle = G(0.0);
    c.beginPath(); c.moveTo(cx - 26, sy + 6); c.lineTo(cx + 26, sy + 6); c.lineTo(cx + 46, H); c.lineTo(cx - 46, H); c.fill(); // acoustic shadow
    ell(c, cx, sy - 6, 9, 8, 1); ell(c, cx - 17, sy + 12, 7, 9, 1); ell(c, cx + 17, sy + 12, 7, 9, 1);
    if (!opts.noLab) L.push([cx - 60, sy + 18, 'Spine']);
    return sy;
  }

  // ---------- 4-CHAMBER VIEW ----------
  function fcv(c, d, p, L) {
    const cx = 240, cy = 215, r = 165;
    const sy = thorax(c, cx, cy, r, L);
    // descending aorta (and azygos)
    const ax = cx + 22, ay = sy - 34;
    if (p.azygos) { tube(c, [[ax + 24, ay + 6], [ax + 24.1, ay + 6]], 18, 3); L.push([ax + 40, ay + 22, 'Azygos (behind)']); }
    tube(c, [[ax, ay], [ax + .1, ay]], 22, 3); L.push([ax + 18, ay - 4, 'DAo']);
    if (d) dBlob(d, ax, ay, 11, 11, 'b');
    if (p.azygos && d) dBlob(d, ax + 24, ay + 6, 9, 9, 'r');

    const s = 1.04 * (p.scale || 1), rot = 40 * Math.PI / 180;
    const hx = 246, hy = 203;
    const T = (x, y) => [hx + s * (x * Math.cos(rot) - y * Math.sin(rot)), hy + s * (x * Math.sin(rot) + y * Math.cos(rot))];
    const lab = (x, y, t) => { const q = T(x, y); L.push([q[0], q[1], t, 1]); };

    c.save(); c.translate(hx, hy); c.rotate(rot); c.scale(s, s);
    if (d) { d.save(); d.translate(hx, hy); d.rotate(rot); d.scale(s, s); }

    const rv = p.rv || 1, lv = p.lv || 1;
    // geometry of cavities
    let RV = { x: -40, y: -42, rx: 34 * rv, ry: 50 * rv };
    let LV = { x: 40, y: -50, rx: 30 * lv, ry: 60 * lv };
    let RA = { x: -40, y: 38, rx: 34, ry: 30 };
    let LA = { x: 40, y: 38, rx: 32, ry: 30 };
    if (rv > 1) { RV.x = -40 - 6 * (rv - 1) * 10 / 2; }
    if (p.hlhs) { LV = { x: 30, y: -40, rx: 7, ry: 26 }; LA.rx = 22; LA.ry = 22; LA.x = 34; RV = { x: -34, y: -50, rx: 44, ry: 64 }; }
    if (p.lvBig) LV = { x: 44, y: -52, rx: 40, ry: 60 };
    if (p.rvSmall) RV = { x: -34, y: -38, rx: 14, ry: 26 };
    if (p.ta) RV = { x: -32, y: -50, rx: 16, ry: 26 };
    if (p.ebstein) { RA = { x: -48, y: 12, rx: 52, ry: 58 }; RV = { x: -40, y: -66, rx: 30, ry: 30 }; }

    // pericardial effusion
    if (p.effusion) { ell(c, 0, -20, 120, 130, 0.02); }
    // myocardium shells
    const wallV = 0.68;
    ell(c, 0, -20, 92, 104, 0.86); ell(c, 0, -20, 89, 101, wallV);   // pericardium + unified heart
    if (p.singleV) {
      ell(c, 0, -45, 84, 76, wallV);
    } else {
      ell(c, RV.x, RV.y, RV.rx + (p.rvThick ? 18 : 10), RV.ry + (p.rvThick ? 16 : 10), wallV);
      ell(c, LV.x, LV.y, LV.rx + 11, LV.ry + 11, wallV);
      if (p.hlhs) ell(c, 30, -40, 24, 46, wallV);
    }
    ell(c, RA.x, RA.y, RA.rx + 7, RA.ry + 7, wallV - .05);
    ell(c, LA.x, LA.y, LA.rx + 7, LA.ry + 7, wallV - .05);
    // septum myocardium filler between chambers (crux)
    c.fillStyle = G(wallV); c.fillRect(-14, -30, 28, 100);

    // cavities
    ell(c, RA.x, RA.y, RA.rx, RA.ry, BLOOD);
    ell(c, LA.x, LA.y, LA.rx, LA.ry, BLOOD);
    if (p.singleV) {
      ell(c, 0, -45, 70, 62, BLOOD);
    } else {
      ell(c, RV.x, RV.y, RV.rx, RV.ry, BLOOD);
      if (p.hlhs) { ell(c, LV.x, LV.y, LV.rx + 3, LV.ry + 3, 0.95); ell(c, LV.x, LV.y, LV.rx, LV.ry, BLOOD); }
      else ell(c, LV.x, LV.y, LV.rx, LV.ry, BLOOD);
      if (p.lvBright) { c.strokeStyle = G(0.97); c.lineWidth = 4; c.beginPath(); c.ellipse(LV.x, LV.y, LV.rx - 2, LV.ry - 2, 0, 0, Math.PI * 2); c.stroke(); }
    }

    // AV junction
    const avsd = p.avsd || p.singleV;
    if (avsd) {
      c.fillStyle = G(BLOOD); c.fillRect(-70, -26, 136, 44);   // common AV junction, no crux
      line(c, [[-68, -4], [0, 4], [62, -4]], 3, 0.9);             // common bridging leaflet, linear insertion
      line(c, [[-68, -4], [-60, -24]], 3, 0.9); line(c, [[62, -4], [56, -24]], 3, 0.9);
      lab(0, -14, 'Common AV valve (no offset)');
    } else {
      // mitral annulus
      if (!p.hlhs && !p.mvAtresia) { c.fillStyle = G(BLOOD); c.fillRect(14, -4, 52, 18); }
      // tricuspid annulus
      if (!p.ta) { c.fillStyle = G(BLOOD); c.fillRect(-70, -12, 58, 26); }
      // leaflets (offset: TV hinge more apical)
      const tvY = p.modLeft ? 2 : -8, mvY = p.modLeft ? -8 : 2;
      if (!p.ta && !p.ebstein) { line(c, [[-12, tvY], [-24, tvY - 22]], 3, 0.92); line(c, [[-70, tvY + 4], [-58, tvY - 18]], 3, 0.92); }
      if (!p.hlhs) { line(c, [[13, mvY], [24, mvY - 24]], 3, 0.92); line(c, [[66, mvY + 4], [58, mvY - 20]], 3, 0.92); }
      if (p.ta) { c.fillStyle = G(0.9); c.fillRect(-74, -6, 64, 12); lab(-48, 6, 'Echogenic plate (no TV)'); }
      if (p.hlhs) { c.fillStyle = G(0.8); c.fillRect(14, -2, 40, 8); }
    }
    if (p.ebstein) {
      line(c, [[-10, -58], [-28, -70]], 3, 0.95);                 // displaced septal leaflet
      line(c, [[-96, -8], [-80, -40], [-60, -66]], 3, 0.92);      // sail-like anterior leaflet
      lab(-10, -84, 'Septal leaflet displaced to apex'); lab(-70, 50, 'Huge RA + atrialised RV');
    }
    // atrial septum + foramen ovale
    if (!avsd) {
      c.fillStyle = G(BLOOD); c.fillRect(-10, 30, 20, p.foSmall ? 6 : 16);
      line(c, p.foDir === 'LR' ? [[-8, 30], [-22, 40]] : [[8, 30], [22, 42]], 2.5, 0.92); // flap bows into receiving atrium
    } else {
      c.fillStyle = G(BLOOD); c.fillRect(-10, 8, 20, 28);
      if (!p.singleV) lab(-2, 24, 'Primum ASD');
    }
    // VSD
    if (!p.singleV && p.vsd) {
      const yy = { musc: [-62, -52], inlet: [-26, -8], large: [-46, -10], small: [-60, -54] }[p.vsd];
      c.fillStyle = G(BLOOD); c.fillRect(-16, yy[0], 32, yy[1] - yy[0]);
      lab(0, (yy[0] + yy[1]) / 2, 'VSD');
    }
    if (avsd && !p.singleV) { c.fillStyle = G(BLOOD); c.fillRect(-16, -30, 32, 30); }
    // moderator band
    if (!p.singleV && !p.rvSmall && !p.ta && !p.ebstein) {
      if (p.modLeft) { line(c, [[66, -62], [12, -58]], 5, 0.85); lab(46, -76, 'Moderator band on LEFT'); }
      else line(c, [[-66 * Math.max(1, rv * .9), -54], [-10, -50]], 5, 0.85);
    }
    // pulmonary veins / TAPVR confluence
    if (p.pv === false) {
      ell(c, 40, 84, 36, 8, 0.6); ell(c, 40, 92, 34, 7, BLOOD);
      lab(40, 108, 'Confluence behind LA (no vein enters)');
    } else {
      tube(c, [[26, 60], [16, 92]], 7, 3); tube(c, [[54, 60], [66, 90]], 7, 3);
    }
    if (p.cs) { ell(c, -20, 66, 26, 10, 0.6); ell(c, -20, 66, 22, 7, BLOOD); lab(-20, 80, 'Dilated coronary sinus'); }
    // masses
    if (p.masses) { const m = [[0, -44, 14, 12], [52, -86, 11, 9], [-58, -72, 12, 10], [-30, -12, 8, 7]]; for (let i = 0; i < p.masses; i++) ell(c, m[i][0], m[i][1], m[i][2], m[i][3], 0.93); lab(0, -60, 'Echogenic masses'); }

    // labels
    if (!p.singleV) { lab(RV.x, RV.y - 4, p.modLeft ? 'mLV' : 'RV'); lab(LV.x + (p.hlhs ? 16 : 0), LV.y - 6, p.modLeft ? 'mRV' : 'LV'); }
    else lab(0, -50, 'Single ventricle');
    lab(RA.x, RA.y + 6, 'RA'); lab(LA.x, LA.y + 6, 'LA');
    if (p.foDir === 'LR') lab(0, 52, 'FO flow L→R');

    // ---- Doppler (diastole) ----
    if (d) {
      const inf = p.inflow || 'both';
      if (avsd || inf === 'common') dBlob(d, 0, -22, 50, 30, 'r');
      else {
        if (inf === 'both' || inf === 'tv') { if (!p.ta) dBlob(d, RV.x + 2, -18, 20 * Math.min(1.4, rv), 30, 'r'); }
        if (inf === 'both' || inf === 'mv') { if (!p.hlhs) dBlob(d, LV.x, -18, 20 * Math.min(1.3, lv), 32, 'r'); }
      }
      if (!avsd) dBlob(d, 0, 38, 14, 8, p.foDir === 'LR' ? 'r' : 'b');
      if (p.tr) dJet(d, p.ebstein ? -44 : -36, p.ebstein ? 10 : 28, 18, p.ebstein ? 38 : 26, 0);
      if (p.mr) dJet(d, 40, 30, 16, 24, 0);
      if (p.pv !== false) { dTube(d, [[26, 60], [16, 92]], 6, 'r'); dTube(d, [[54, 60], [66, 90]], 6, 'r'); }
      else dBlob(d, 40, 92, 30, 6, 'b');
      if (p.vsd && !p.singleV) { const yy = { musc: -57, inlet: -17, large: -28, small: -57 }[p.vsd]; dBlob(d, 0, yy, 12, 6, 'b'); }
    }
    c.restore(); if (d) d.restore();
    return { roi: [-0.62, 0.5, 60, 330] };
  }

  // ---------- LVOT (5-chamber) ----------
  function lvot(c, d, p, L) {
    const cx = 240, cy = 215, r = 165; const sy = thorax(c, cx, cy, r, L);
    tube(c, [[cx + 22, sy - 34], [cx + 22.1, sy - 34]], 20, 3); if (d) dBlob(d, cx + 22, sy - 34, 10, 10, 'b');
    const k = p.kind || 'normal';
    const wall = 0.68;
    // heart block of tissue
    ell(c, 268, 190, 123, 81, 0.86, -0.6); ell(c, 268, 190, 120, 78, wall, -0.6);
    // LA (posterior)
    ell(c, 248, 286, 30, 22, BLOOD); L.push([248, 290, 'LA']);
    // RV anterior
    const rvc = k === 'hlhs' ? [292, 142, 70, 30] : [300, 140, 60, 24];
    ell(c, rvc[0], rvc[1], rvc[2], rvc[3], BLOOD, -0.6); L.push([rvc[0] + 6, rvc[1] - 8, 'RV']);
    // LV
    let lvE = [298, 214, 70, 30];
    if (k === 'hlhs') lvE = [300, 214, 40, 6];
    if (k === 'as') lvE = [300, 210, 72, 40];
    if (k === 'as') { c.strokeStyle = G(.97); c.lineWidth = 4; c.beginPath(); c.ellipse(lvE[0], lvE[1], lvE[2] + 2, lvE[3] + 2, -0.6, 0, 7); c.stroke(); }
    ell(c, lvE[0], lvE[1], lvE[2], lvE[3], BLOOD, -0.6); L.push([lvE[0] + 26, lvE[1] + 4, k === 'hlhs' ? 'LV (slit)' : 'LV']);
    // mitral
    line(c, [[236, 252], [250, 236]], 3, .9);
    const root = [222, 214];
    let msgs = [];
    if (k === 'normal' || k === 'vsd' || k === 'as' || k === 'iaa' || k === 'hlhs') {
      const w = k === 'hlhs' ? 5 : k === 'iaa' ? 11 : k === 'as' ? 12 : 18;
      cap(c, [[240, 220], root], k === 'hlhs' ? 5 : 22);
      tube(c, [root, [180, 160], [150, 96]], w, 3);
      L.push([128, 92, k === 'hlhs' ? 'Thread aorta' : 'Aorta']);
      if (k === 'vsd') { c.fillStyle = G(BLOOD); c.fillRect(232, 182, 16, 22); L.push([214, 176, 'Perimembranous VSD']); }
      else if (k !== 'hlhs') L.push([200, 250, 'Septo-aortic continuity']);
      if (k === 'as') { line(c, [[212, 206], [222, 196], [234, 204]], 4, 1); L.push([170, 230, 'Thick domed valve']); }
      if (d) { if (k === 'as') dJet(d, 190, 176, 14, 34, -0.6); else if (k !== 'hlhs') dTube(d, [[250, 226], root, [180, 160], [154, 100]], w * .8, 'r'); else dTube(d, [[180, 160], root], 4, 'b'); }
    }
    if (k === 'tof' || k === 'truncus') {
      const w = k === 'truncus' ? 34 : 30;
      c.fillStyle = G(BLOOD); c.beginPath(); c.moveTo(238, 230); c.lineTo(250, 168); c.lineTo(270, 168); c.lineTo(262, 228); c.fill();
      tube(c, [[248, 190], [196, 140], [164, 80]], w, 3);
      line(c, [[262, 204], [268, 190]], 6, wall); // septal crest under the vessel
      L.push([140, 72, k === 'truncus' ? 'Single trunk' : 'Wide aorta']); L.push([286, 196, 'Malalignment VSD'], [220, 245, 'Override']);
      if (k === 'truncus') { tube(c, [[206, 150], [172, 188], [160, 230]], 12, 3); L.push([136, 244, 'PA from trunk']); line(c, [[226, 168], [244, 160], [256, 172]], 4, 1); }
      if (d) { dTube(d, [[280, 160], [248, 186], [196, 140], [168, 86]], 16, 'r'); dTube(d, [[300, 222], [248, 196]], 12, 'r'); if (k === 'truncus') dTube(d, [[206, 150], [172, 188], [160, 228]], 8, 'b'); }
    }
    if (k === 'tga' || k === 'dorv') {
      if (k === 'tga') {
        cap(c, [[240, 222], [222, 230]], 22);
        tube(c, [[222, 230], [190, 262], [176, 286]], 18, 3); tube(c, [[178, 284], [150, 316]], 10, 3); tube(c, [[178, 284], [204, 322]], 10, 3);
        L.push([124, 266, 'Vessel from LV dives & BRANCHES = PA']);
        tube(c, [[262, 120], [210, 80], [180, 40]], 18, 3); L.push([212, 52, 'Aorta from RV (anterior)']);
        if (d) { dTube(d, [[250, 226], [222, 230], [190, 262], [176, 286]], 14, 'b'); dTube(d, [[270, 126], [210, 80], [182, 44]], 14, 'r'); }
      } else {
        tube(c, [[262, 128], [210, 92], [184, 50]], 20, 3); tube(c, [[282, 126], [262, 92], [250, 46]], 16, 3);
        c.fillStyle = G(BLOOD); c.fillRect(240, 168, 20, 30);
        L.push([150, 44, 'Ao'], [264, 40, 'PA'], [200, 190, 'Both from RV; VSD = LV exit']);
        if (d) { dTube(d, [[262, 128], [210, 92], [186, 54]], 14, 'r'); dTube(d, [[282, 126], [262, 92], [252, 50]], 12, 'r'); dBlob(d, 250, 184, 10, 14, 'r'); }
      }
    }
    if (k === 'hlhs') L.push([200, 250, 'No forward flow']);
    if (k === 'iaa') L.push([120, 128, 'Small straight "candle" aorta']);
    return { roi: [-0.7, 0.55, 40, 340] };
  }

  // ---------- RVOT ----------
  function rvot(c, d, p, L) {
    const cx = 240, cy = 215, r = 165; const sy = thorax(c, cx, cy, r, L);
    const dax = cx + 24, day = sy - 34;
    tube(c, [[dax, day], [dax + .1, day]], 20, 3);
    if (d) dBlob(d, dax, day, 10, 10, 'b');
    const k = p.kind || 'normal', w = 20 * (p.paW || 1);
    ell(c, 290, 160, 103, 63, 0.86, -0.35); ell(c, 290, 160, 100, 60, 0.68, -0.35);
    ell(c, 300, 150, 66, 28, BLOOD, -0.35); L.push([318, 150, 'RV']);
    if (k !== 'parallel' && k !== 'none') {
      tube(c, [[248, 202], [248.1, 202]], 26, 4); L.push([248, 206, 'Ao']);  // aorta in cross-section
      if (d) dBlob(d, 248, 202, 12, 12, 'r');
    }
    const paPath = [[250, 146], [206, 160], [196, 214], [224, 262], [dax - 6, day - 12]];
    if (k === 'normal' || k === 'small' || k === 'ps') {
      tube(c, paPath, w, 3); tube(c, [[200, 200], [160, 232]], w * .6, 3);
      L.push([168, 150, k === 'small' ? 'Small PA' : 'PA'], [130, 250, 'RPA']); L.push([220, 290, 'Duct']);
      if (k === 'ps') { line(c, [[244, 136], [236, 148], [246, 160]], 4, 1); ell(c, 210, 170, 18, 22, BLOOD); L.push([258, 120, 'Thick domed PV']); }
      if (d) {
        if (k === 'ps') dJet(d, 214, 168, 14, 22, 0.5);
        if (p.ductFlow === 'rev') { dTube(d, paPath.slice(1).reverse(), w * .7, 'r'); }
        else dTube(d, [[268, 144], ...paPath], w * .7, 'b');
      }
    }
    if (k === 'atretic') {
      line(c, [[250, 146], [222, 154]], 4, 0.9); L.push([238, 128, 'Atretic valve - no lumen']);
      tube(c, paPath.slice(1), 8, 3); L.push([160, 160, 'Tiny PA']);
      if (d) dTube(d, paPath.slice(1).reverse(), 6, 'r');
      L.push([224, 300, 'Duct flow REVERSED']);
    }
    if (k === 'apv') {
      tube(c, [[250, 146], [196, 172], [190, 220]], 46, 3); tube(c, [[190, 220], [140, 252]], 30, 3); tube(c, [[194, 226], [232, 270]], 30, 3);
      line(c, [[244, 128], [244, 164]], 3, .95);
      L.push([120, 160, 'Aneurysmal PAs'], [254, 112, 'Rudimentary valve: to-and-fro'], [130, 300, 'No duct']);
      if (d) dJet(d, 220, 160, 26, 30, 0.4);
    }
    if (k === 'parallel') {
      tube(c, [[252, 136], [214, 86], [196, 42]], 20, 3); L.push([150, 58, 'Aorta (anterior, from RV)']);
      L.push([150, 250, 'No crossing - vessels parallel']);
      if (d) dTube(d, [[268, 140], [214, 86], [198, 46]], 14, 'r');
    }
    if (k === 'none') { L.push([150, 240, 'No separate pulmonary valve / PA from RV']); }
    return { roi: [-0.7, 0.55, 40, 340] };
  }

  // ---------- 3 VESSEL-TRACHEA ----------
  function tvt(c, d, p, L) {
    const cx = 240, cy = 210, r = 150; const sy = thorax(c, cx, cy, r, L);
    ell(c, 240, 230, 118, 80, 0.5);  // thymus/mediastinum
    const tx = 210, ty = 262;           // trachea
    ell(c, tx, ty, 13, 13, 0.95); ell(c, tx, ty, 8, 8, 0.12); L.push([tx - 56, ty + 4, 'Trachea']);
    const dax = 268, day = sy - 36;      // descending aorta
    const arch = p.arch || 'V', aoW = 18 * (p.aoW || 1), paW = 22 * (p.paW || 1);
    const ductFlow = p.ductFlow || 'fwd', archFlow = p.archFlow || 'fwd';
    const svc = [178, 172];
    tube(c, [svc, [svc[0] + .1, svc[1]]], 20, 3); L.push([svc[0] - 34, svc[1] - 16, 'SVC']);
    if (d) dBlob(d, svc[0], svc[1], 9, 9, 'b');
    if (p.extra) { const ex = [372, 168]; tube(c, [ex, [ex[0] + .1, ex[1]]], 16, 3); L.push([ex[0] + 4, ex[1] - 18, p.extra === 'vv' ? 'Vertical vein' : 'Left SVC']); if (d) dBlob(d, ex[0], ex[1], 7, 7, p.extra === 'vv' ? 'r' : 'b'); }

    const ductP = [[332, 132], [318, 200], [dax + 6, day - 8]];
    const archP = [[256, 146], [262, 214], [dax - 2, day - 6]];
    const flowCol = f => f === 'rev' ? 'r' : 'b';
    if (arch === 'V' || arch === 'iaa') {
      if (ductFlow !== 'none') { tube(c, ductP, paW, 3); L.push([344, 120, p.paW > 1.6 ? 'Huge PA' : p.paW < .7 ? 'Small PA/duct' : 'PA → duct']); }
      if (arch === 'V') { tube(c, archP, aoW, 3); L.push([200, 132, p.aoW < .6 ? 'Thin arch' : p.aoW > 1.2 ? 'Wide aorta' : 'Aortic arch']); }
      else { tube(c, [[258, 146], [260, 176]], aoW, 3); L.push([196, 132, 'Arch stops (interruption)']); }
      if (d) {
        if (ductFlow !== 'none') dTube(d, ductFlow === 'rev' ? [...ductP].reverse() : ductP, paW * .7, flowCol(ductFlow));
        if (arch === 'V') dTube(d, archFlow === 'rev' ? [...archP].reverse() : archP, Math.max(4, aoW * .7), flowCol(archFlow));
        else dTube(d, [[258, 146], [260, 176]], aoW * .7, 'b');
      }
      if (archFlow === 'rev') L.push([150, 214, 'Arch flow REVERSED']);
      if (ductFlow === 'rev') L.push([330, 214, 'Duct flow REVERSED']);
    }
    if (arch === 'I') {
      const iP = [[262, 116], [264, 200], [dax, day - 8]];
      tube(c, iP, 22, 3); L.push([276, 104, 'Aorta only: "I" sign']);
      if (d) dTube(d, iP, 15, 'b');
    }
    if (arch === 'single') {
      const sP = [[284, 120], [282, 200], [dax, day - 8]];
      tube(c, sP, 34, 3); L.push([300, 108, 'ONE great vessel']);
      if (d) dTube(d, sP, 22, 'b');
    }
    if (arch === 'U') {
      tube(c, ductP, paW, 3);
      const uP = [[250, 146], [176, 226], [196, 300], [dax - 4, day + 2]];
      tube(c, uP, aoW, 3); L.push([116, 230, 'Right arch'], [344, 120, 'Duct (left)'], [200, 330, '"U" around trachea']);
      if (d) { dTube(d, ductP, paW * .7, 'b'); dTube(d, uP, aoW * .7, 'b'); }
    }
    L.push([dax + 18, day + 4, 'DAo']);
    return { roi: [-0.62, 0.62, 60, 330] };
  }

  // ---------- ABDOMEN (situs) ----------
  function abd(c, d, p, L) {
    const cx = 240, cy = 210, r = 155;
    ell(c, cx, cy, r + 18, r + 14, 0.3); ell(c, cx, cy, r, r - 4, 0.42);
    const sy = cy + r - 28;
    c.fillStyle = G(0); c.beginPath(); c.moveTo(cx - 26, sy + 6); c.lineTo(cx + 26, sy + 6); c.lineTo(cx + 46, H); c.lineTo(cx - 46, H); c.fill();
    ell(c, cx, sy - 6, 9, 8, 1); ell(c, cx - 17, sy + 12, 7, 9, 1); ell(c, cx + 17, sy + 12, 7, 9, 1);
    L.push([cx - 60, sy + 18, 'Spine']);
    const t = p.type || 'normal';
    // stomach on fetal left (viewer right) unless right isomerism variant
    const stx = t === 'rai' ? 170 : 318;
    ell(c, stx, 176, 34, 24, BLOOD); L.push([stx - 10, 150, 'Stomach']);
    let ao = [cx + 20, sy - 36], ivc = [cx - 30, sy - 70];
    if (t === 'rai') { ao = [cx + 4, sy - 38]; ivc = [cx + 4, sy - 76]; L.push([300, 290, 'Ao & IVC on SAME side, one in front']); }
    tube(c, [ao, [ao[0] + .1, ao[1]]], 20, 3); L.push([ao[0] + 16, ao[1] + 8, 'Ao']);
    if (t !== 'lai') { tube(c, [ivc, [ivc[0] + .1, ivc[1]]], 20, 3); L.push([ivc[0] - 40, ivc[1] - 8, 'IVC']); }
    else { const az = [ao[0] - 4, ao[1] + 20]; tube(c, [az, [az[0] + .1, az[1]]], 14, 3); L.push([az[0] - 120, az[1] + 6, 'Azygos BEHIND aorta']); L.push([110, 210, 'No IVC (interrupted)']); }
    if (d) { dBlob(d, ao[0], ao[1], 10, 10, 'b'); if (t !== 'lai') dBlob(d, ivc[0], ivc[1], 10, 10, 'r'); else dBlob(d, ao[0] - 4, ao[1] + 20, 7, 7, 'r'); }
    tube(c, [[cx - 20, 150], [cx - 70, 200]], 8, 2); L.push([126, 132, 'Umbilical v.']);
    return { roi: [-0.6, 0.6, 60, 340] };
  }

  // ---------- M-MODE ----------
  function mmode(cv, p, labels) {
    const c = cv.getContext('2d'); const w = cv.width, h = cv.height;
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    let seed = 99; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const aRate = p.chb ? 140 : 140, vRate = p.chb ? 55 : 140;
    const pxPerSec = 160;
    const band = (y0, amp, rate, phase) => {
      for (let x = 0; x < w; x++) {
        const t = x / pxPerSec; const ph = ((t * rate / 60 + phase) % 1);
        const mv = ph < 0.35 ? Math.sin(ph / 0.35 * Math.PI) : 0;
        const y = y0 - amp * mv;
        for (let k = -4; k <= 4; k++) { const v = 0.6 + 0.4 * rnd(); c.fillStyle = G(v * (1 - Math.abs(k) / 5)); c.fillRect(x, y + k, 1, 1); }
        for (let k = 0; k < 3; k++) { c.fillStyle = G(0.15 + 0.2 * rnd()); c.fillRect(x, (rnd() * h) | 0, 1, 1); }
      }
    };
    band(110, 26, aRate, 0); band(270, 30, vRate, 0.12);
    c.fillStyle = '#7fe0ff'; c.font = '13px ui-monospace,monospace';
    c.fillText('ATRIAL WALL  ' + aRate + ' bpm', 12, 40);
    c.fillText('VENTRICULAR WALL  ' + vRate + ' bpm', 12, 200);
    c.fillStyle = '#ffd84a';
    for (let x = 0; x < w; x += pxPerSec * 60 / aRate) { c.fillRect(x + pxPerSec * 0.35 * 60 / aRate / 2, 140, 1, 10); }
    for (let x = 0; x < w; x += pxPerSec * 60 / vRate) { c.fillRect(x + pxPerSec * (0.12 * 60 / vRate) + pxPerSec * 0.35 * 60 / vRate / 2, 300, 1, 10); }
    c.fillStyle = '#ccc';
    c.fillText(p.chb ? 'Atria and ventricles beat to separate clocks (AV dissociation)' : 'Every atrial beat followed by a ventricular beat (1:1)', 12, h - 16);
  }

  // ---------- pipeline ----------
  const VIEWS = { fcv, lvot, rvot, tvt, abd };
  function render(canvas, view, p, opt = {}) {
    canvas.width = W; canvas.height = H;
    if (view === 'mmode') { mmode(canvas, p || {}, opt.labels); return; }
    const t = document.createElement('canvas'); t.width = W; t.height = H;
    const c = t.getContext('2d'); c.fillStyle = G(0.025); c.fillRect(0, 0, W, H);
    let d = null, dc = null;
    if (opt.doppler) { dc = document.createElement('canvas'); dc.width = W; dc.height = H; d = dc.getContext('2d'); }
    const L = [];
    const info = VIEWS[view](c, d, p || {}, L) || {};
    const tis = c.getImageData(0, 0, W, H).data;
    const dd = d ? d.getImageData(0, 0, W, H).data : null;
    const S = speckle();
    const out = canvas.getContext('2d').createImageData(W, H), o = out.data;
    const roi = info.roi || [-0.6, 0.6, 50, 340];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x, j = i * 4;
        const dx = x - APX, dy = y - APY, rr = Math.hypot(dx, dy), ang = Math.atan2(dx, dy);
        if (Math.abs(ang) > HALF || rr < 40 || rr > H - APY - 4) { o[j] = o[j + 1] = o[j + 2] = 0; o[j + 3] = 255; continue; }
        const tv = tis[j] / 255;
        let v = tv * S[i] * 0.95 + 0.012 * S[i];
        v *= 1.05 - 0.28 * (rr / H);                       // depth attenuation
        v = Math.pow(Math.min(1, v), 0.9);
        let R = v * 255, Gc = v * 250, B = v * 238;
        if (dd && dd[j + 3] > 0 && tv < 0.2 && ang > roi[0] && ang < roi[1] && rr > roi[2] && rr < roi[3]) {
          const n = 0.78 + 0.32 * S[i];
          R = Math.min(255, dd[j] * n); Gc = Math.min(255, dd[j + 1] * n); B = Math.min(255, dd[j + 2] * n);
        }
        o[j] = R; o[j + 1] = Gc; o[j + 2] = B; o[j + 3] = 255;
      }
    }
    const ctx = canvas.getContext('2d'); ctx.putImageData(out, 0, 0);
    // colour box outline
    if (opt.doppler) {
      ctx.strokeStyle = 'rgba(255,220,90,.55)'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.arc(APX, APY, roi[2], Math.PI / 2 - roi[1], Math.PI / 2 - roi[0]);
      ctx.arc(APX, APY, roi[3], Math.PI / 2 - roi[0], Math.PI / 2 - roi[1], true); ctx.closePath(); ctx.stroke();
      // colour bar
      const g = ctx.createLinearGradient(0, 30, 0, 130); g.addColorStop(0, '#ffd04a'); g.addColorStop(.25, '#d8261a'); g.addColorStop(.5, '#000'); g.addColorStop(.75, '#1e5ae0'); g.addColorStop(1, '#4fd2ff');
      ctx.fillStyle = g; ctx.fillRect(W - 18, 30, 8, 100);
      ctx.fillStyle = '#bbb'; ctx.font = '9px ui-monospace,monospace'; ctx.fillText('TOWARD', W - 58, 34); ctx.fillText('AWAY', W - 46, 130);
    }
    // depth ticks
    ctx.fillStyle = '#888'; for (let k = 1; k < 8; k++) ctx.fillRect(W - 6, k * 50, 5, 1);
    if (opt.labels) drawLabels(ctx, L);
  }
  function drawLabels(ctx, L) {
    ctx.font = '600 11px system-ui,sans-serif'; ctx.textBaseline = 'middle';
    for (const [x, y, t] of L) {
      const w = ctx.measureText(t).width + 8;
      let xx = Math.max(2, Math.min(W - w - 2, x - w / 2)), yy = Math.max(10, Math.min(H - 10, y));
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(xx, yy - 8, w, 16);
      ctx.fillStyle = '#ffe36b'; ctx.fillText(t, xx + 4, yy + 0.5);
    }
  }
  return { render, W, H };
})();
