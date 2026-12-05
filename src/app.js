/* ===== Circulation schematic ===== */
const SCH = (() => {
  const EDGES = {
    uv: 'M 80 450 L 80 400', dv: 'M 80 400 L 80 340', ivc: 'M 80 340 L 80 250 L 120 250',
    bodyv: 'M 560 468 L 112 468 Q 100 468 100 456 L 100 352 Q 100 340 86 338',
    svc: 'M 345 44 L 345 62 L 175 62 L 175 205', tv: 'M 175 288 L 175 307',
    fo: 'M 230 240 C 262 214, 298 214, 330 240', mv: 'M 385 288 L 385 307', vsd: 'M 230 352 L 330 352',
    rvpa: 'M 222 306 L 262 282 L 262 200', patr: 'M 262 200 L 262 160 L 470 160',
    bpa: 'M 470 160 C 505 175, 545 185, 560 215', pvn: 'M 520 250 L 440 250',
    da: 'M 470 160 C 560 160, 650 150, 680 190', lvao: 'M 338 306 L 298 282 L 298 200',
    aoasc: 'M 298 200 L 298 90 L 390 90', headv: 'M 390 90 L 390 44',
    isth: 'M 390 90 L 640 90 C 668 90, 680 108, 680 190', desc: 'M 680 190 L 680 450',
    ua: 'M 640 500 L 640 515 L 80 515 L 80 500',
    tgaAo: 'M 222 306 L 262 282 L 262 90 L 390 90', tgaPa: 'M 338 306 L 298 282 L 298 160 L 470 160',
    trunk: 'M 280 306 L 280 90 L 390 90', trunkPa: 'M 280 160 L 470 160',
    rvao: 'M 222 306 C 250 292, 298 280, 298 200', vv: 'M 600 215 L 600 62 L 345 62',
    mapca: 'M 680 255 L 640 255', azy: 'M 560 482 L 125 482 L 125 120 L 175 120', lsvc: 'M 432 44 L 455 62 L 455 296 L 232 296'
  };
  const NF = { uv: 'r', dv: 'r', ivc: 'r', bodyv: 'b', svc: 'b', tv: 'p', fo: 'r', mv: 'r', vsd: 'off', rvpa: 'b', patr: 'b', bpa: 'b thin', pvn: 'b thin', da: 'b', lvao: 'r', aoasc: 'r', headv: 'r', isth: 'r thin', desc: 'p', ua: 'p' };
  const NB = { uv: 'off', dv: 'off', ivc: 'b', bodyv: 'b', svc: 'b', tv: 'b', fo: 'off', mv: 'r', vsd: 'off', rvpa: 'b', patr: 'b', bpa: 'b', pvn: 'r', da: 'off', lvao: 'r', aoasc: 'r', headv: 'r', isth: 'r', desc: 'r', ua: 'off' };
  const COLS = { r: '#ff5050', p: '#c47bff', b: '#4d8dff' };
  const ORG = {
    ok: ['#16261d', '#7ee0a0', 'well supplied'], blue: ['#162040', '#8fb2ff', 'CYANOSED'], shock: ['#3a1212', '#ff7a7a', 'NO FLOW → SHOCK'],
    rest: ['#1c1f24', '#8c96a3', 'resting factory'], on: ['#16261d', '#7ee0a0', 'oxygenating'], flooded: ['#2b2312', '#ffc861', 'FLOODED'],
    congested: ['#2b1a12', '#ff9a5a', 'CONGESTED'], none: ['#3a1212', '#ff7a7a', 'NO FLOW'], airway: ['#2b2312', '#ffc861', 'AIRWAY SQUEEZED'],
    pon: ['#2a1a12', '#ffb27a', 'POWER ON'], poff: ['#1c1f24', '#6c7682', 'disconnected']
  };
  function parse(s) {
    const t = (s || 'off').split(' ');
    return { off: t.includes('off'), rev: t.includes('rev'), thin: t.includes('thin'), thick: t.includes('thick'), block: t.includes('block'), pinch: t.includes('pinch'), col: t.find(x => COLS[x]) || 'p' };
  }
  function state(les, mode) {
    const s = les.sch || {};
    let e = Object.assign({}, NF, s.f || {});
    let org = { placenta: 'pon', lungs: 'rest', head: 'ok', body: 'ok' };
    if (mode !== 'f') {
      e = Object.assign({}, NB, s.n || {});
      org = { placenta: 'poff', lungs: 'on', head: 'ok', body: 'ok' };
      Object.assign(org, (s.org || {}).n || {});
      if (mode === 'p') { Object.assign(e, s.p || {}); org = { placenta: 'poff', lungs: 'on', head: 'ok', body: 'ok' }; Object.assign(org, (s.org || {}).p || (s.org || {}).n || {}); }
    }
    return { e, org };
  }
  function rect(id, x, y, w, h, st, lab, cls) {
    let X = x, Y = y, Wd = w, Ht = h, extra = '';
    if (st === 'small') { X = x + w * .22; Y = y + h * .22; Wd = w * .56; Ht = h * .56; extra = ' sm'; }
    if (st === 'big') { X = x - 8; Y = y - 6; Wd = w + 16; Ht = h + 12; }
    return `<g class="ch ${cls}${extra}"><rect x="${X}" y="${Y}" width="${Wd}" height="${Ht}" rx="14"/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle">${lab}</text></g>`;
  }
  function org(x, y, w, h, name, st) {
    const o = ORG[st] || ORG.ok;
    return `<g class="org"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${o[0]}" stroke="${o[1]}" stroke-opacity=".6"/><text x="${x + w / 2}" y="${y + h / 2 - 2}" text-anchor="middle" class="on">${name}</text><text x="${x + w / 2}" y="${y + h / 2 + 13}" text-anchor="middle" class="os" fill="${o[1]}">${o[2]}</text></g>`;
  }
  function svg(les, mode) {
    const { e, org: O } = state(les, mode);
    const s = les.sch || {}, ch = s.ch || {}, chLab = s.chLab || {};
    const roads = s.roads || [];
    let tracks = '', flows = '', glows = '';
    for (const [k, d] of Object.entries(EDGES)) {
      const st = parse(e[k]);
      const optional = !(k in NF);
      if (optional && st.off) continue;
      if (['dv', 'fo', 'da'].includes(k) && roads.includes(k)) glows += `<path d="${d}" class="glow"/>`;
      tracks += `<path d="${d}" class="trk${st.off || st.block ? ' closed' : ''}" ${st.block ? 'data-mark="block"' : st.pinch ? 'data-mark="pinch"' : ''}/>`;
      if (!st.off && !st.block) {
        const w = st.thick ? 7 : st.thin ? 2.6 : 4.5;
        flows += `<path d="${d}" class="flw${st.rev ? ' rev' : ''}" stroke="${COLS[st.col]}" stroke-width="${w}"/>`;
      }
    }
    const merge = ch.RV === 'merge';
    const pulse = s.block ? ' blk' : '';
    let chambers = rect('RA', 120, 205, 110, 85, ch.RA, 'RA', 'atr' + pulse) + rect('LA', 330, 205, 110, 85, ch.LA, 'LA', 'atr' + pulse);
    if (merge) chambers += `<g class="ch ven${pulse}"><rect x="120" y="305" width="320" height="95" rx="14"/><text x="280" y="358" text-anchor="middle">Single ventricle</text></g>`;
    else chambers += rect('RV', 120, 305, 110, 95, ch.RV, chLab.RV || 'RV', 'ven' + pulse) + rect('LV', 330, 305, 110, 95, ch.LV, chLab.LV || 'LV', 'ven' + pulse);
    if (ch.masses) chambers += `<circle cx="160" cy="340" r="9" class="pearl"/><circle cx="290" cy="372" r="7" class="pearl"/><circle cx="400" cy="335" r="8" class="pearl"/><circle cx="235" cy="330" r="6" class="pearl"/>`;
    const fetal = mode === 'f';
    const organs = org(330, 6, 120, 38, 'HEAD & BRAIN', O.head) + org(520, 215, 120, 60, 'LUNGS', O.lungs) +
      org(20, 450, 120, 50, 'PLACENTA', O.placenta) + org(560, 450, 170, 50, 'BODY', O.body) +
      `<g class="org"><rect x="12" y="345" width="56" height="50" rx="8" fill="#201a14" stroke="#7a5a3a"/><text x="40" y="374" text-anchor="middle" class="os" fill="#c9a27a">LIVER</text></g>`;
    const rl = (x, y, t, k) => `<text x="${x}" y="${y}" class="road${roads.includes(k) ? ' hot' : ''}">${t}</text>`;
    const roadLabels = rl(106, 392, '① DV', 'dv') + rl(250, 206, '② FO flyover', 'fo') + rl(560, 140, '③ Duct', 'da');
    const vl = (x, y, t) => `<text x="${x}" y="${y}" class="vl">${t}</text>`;
    const vlabs = vl(182, 56, 'SVC') + vl(36, 270, 'IVC') + vl(300, 82, 'Ao') + vl(400, 174, 'PA') + vl(688, 300, 'desc Ao') + vl(458, 244, 'PV') +
      (e.vv && !parse(e.vv).off ? vl(606, 120, 'vertical vein') : '') + (e.azy && !parse(e.azy).off ? vl(130, 140, 'azygos') : '') + (e.lsvc && !parse(e.lsvc).off ? vl(460, 120, 'L SVC') : '');
    return `<svg viewBox="0 0 740 525" class="sch" role="img" aria-label="Circulation schematic of ${les.name}">
      <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#5a6470" stroke-width="2"/></pattern></defs>
      ${glows}${tracks}${flows}${organs}${chambers}${roadLabels}${vlabs}
      <text x="730" y="20" text-anchor="end" class="mode">${fetal ? 'FETAL LIFE' : mode === 'n' ? 'AFTER BIRTH – roads closing' : 'AFTER BIRTH + TREATMENT'}</text>
    </svg>`;
  }
  function mount(el, les, mode) {
    el.innerHTML = svg(les, mode);
    const sv = el.querySelector('svg');
    sv.querySelectorAll('[data-mark]').forEach(p => {
      const L = p.getTotalLength(), pt = p.getPointAtLength(L / 2), k = p.dataset.mark;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.innerHTML = k === 'block'
        ? `<circle cx="${pt.x}" cy="${pt.y}" r="11" fill="#2a0d0d" stroke="#ff5050" stroke-width="2"/><path d="M ${pt.x - 5} ${pt.y - 5} L ${pt.x + 5} ${pt.y + 5} M ${pt.x + 5} ${pt.y - 5} L ${pt.x - 5} ${pt.y + 5}" stroke="#ff5050" stroke-width="3"/>`
        : `<rect x="${pt.x - 7}" y="${pt.y - 7}" width="14" height="14" transform="rotate(45 ${pt.x} ${pt.y})" fill="#ffcf4a" stroke="#000"/><text x="${pt.x + 10}" y="${pt.y - 9}" class="pinch">narrow</text>`;
      sv.appendChild(g);
    });
  }
  return { mount };
})();

/* ===== App ===== */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const state = { tab: 'city', les: 'hlhs', view: 'fcv', dop: true, lab: true, mode: 'f', cityMode: 'f' };

function viewsOf(l) { const v = ['fcv', 'lvot', 'rvot', 'tvt']; if (l.us && l.us.abd) v.push('abd'); if (l.us && l.us.mmode) v.push('mmode'); return v; }
function monitor(title, sub) {
  return `<div class="mon"><div class="monbar"><span>${title}</span><span class="dim">${sub}</span></div><canvas></canvas></div>`;
}
function draw(canvas, lesId, view, dop, lab) {
  const l = L_BY[lesId]; const p = (l.us && l.us[view]) || {};
  US.render(canvas, view, p, { doppler: dop, labels: lab });
}
function chip(l, active) { const g = GROUPS[l.group] || { col: '#e8e8e8' }; return `<button class="chip${active ? ' on' : ''}" style="--c:${g.col}" data-les="${l.id}">${esc(l.name)}</button>`; }

/* --- City tab --- */
function renderCity() {
  const m = state.cityMode, l = L_BY.normal;
  $('#city').innerHTML = `
  <section class="hero"><h1>The fetal heart is a city with <em>three bypass roads</em></h1>
  <p class="lead">Before birth, three shunts hide almost every heart defect. At birth the roads close – and the lesions that <b>borrowed a road</b> declare themselves within hours to days. On every abnormal scan, ask one question: <b>which road is this baby secretly using, and what happens when it closes?</b></p></section>
  <div class="card"><div class="seg">${btn('f', 'Fetal life', m)}${btn('n', 'Birth: roads close', m)}</div>
  <div id="citysch" class="schwrap"></div><p class="msg">${esc(m === 'f' ? l.sch.msg.f : l.sch.msg.n)}</p>
  <div class="legend"><span><i style="background:#ff5050"></i>oxygen-rich</span><span><i style="background:#c47bff"></i>mixed</span><span><i style="background:#4d8dff"></i>oxygen-poor</span><span><i class="gl"></i>road this lesion borrows</span><span>moving dots = direction of flow</span></div></div>
  <div class="grid3">
    <div class="card road"><div class="num">①</div><h3>Ductus venosus</h3><p class="dim">Expressway past the liver</p><p>50–60% of umbilical venous blood skips the liver; its fast, oxygen-rich stream is aimed at the FO.</p><p class="close">Closes passively over 3–10 days. Matters for infracardiac TAPVR that drains through it.</p></div>
    <div class="card road"><div class="num">②</div><h3>Foramen ovale</h3><p class="dim">Flyover to the left heart</p><p>~40% of IVC blood crosses to the LA → LV → brain and coronaries (ascending aorta 5–10% more saturated than descending).</p><p class="close">Shuts in minutes–hours as LA pressure rises. Mixing lesions (d-TGA, HLHS) crash if it is restrictive.</p></div>
    <div class="card road"><div class="num">③</div><h3>Ductus arteriosus</h3><p class="dim">Bypass skipping the lung factory</p><p>Most RV output goes PA → duct → descending aorta; only a small share enters the lungs.</p><p class="close">Constricts over days with oxygen and falling prostaglandin. PGE1 keeps it open.</p></div>
  </div>
  <div class="card"><b>Prefer step-by-step plates?</b> The <button class="lnk" data-tab2="lessons">Lessons tab →</button> walks the same anatomy in 18 illustrated plates and a Doppler lab.</div>
  <div class="card big1"><b>One sentence to keep:</b> the fetus tolerates almost any structural lesion because the placenta oxygenates and the shunts reroute; the newborn does not, because the shunts close.</div>`;
  SCH.mount($('#citysch'), l, m);
  $('#city').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { state.cityMode = b.dataset.m; renderCity(); });
}
function btn(k, t, cur) { return `<button data-m="${k}" class="${cur === k ? 'on' : ''}">${t}</button>`; }

/* --- In a Nutshell tab (summary of the 17 Nov discussion) --- */
const HAATHI_SVG = `<svg viewBox="0 0 900 430" class="haathi" role="img" aria-label="An elephant fed by the duct, steps up to the lungs, and a tight door">
<defs><marker id="hh" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="#ffcf4a"/></marker></defs>
<rect x="0" y="0" width="900" height="430" rx="14" fill="#0d1116"/>
<line x1="20" y1="362" x2="880" y2="362" stroke="#2a323c" stroke-width="2"/>
<!-- heart -->
<g transform="translate(450,62)"><path d="M0 22 C-26 4 -30 -16 -16 -24 C-7 -29 0 -22 0 -15 C0 -22 7 -29 16 -24 C30 -16 26 4 0 22Z" fill="#ff5050"/><text y="48" text-anchor="middle" class="hl">baby's heart</text></g>
<!-- duct to elephant -->
<path id="dA" d="M424 70 C320 60 230 100 200 182" fill="none" stroke="#2a323c" stroke-width="14" stroke-linecap="round"/>
<path d="M424 70 C320 60 230 100 200 182" class="hf" stroke="#c47bff"/>
<text x="292" y="62" class="hl" fill="#ffcf4a">③ duct</text>
<!-- elephant -->
<g class="elly">
<path d="M98 238 q-20 12 -12 34" stroke="#7d8792" stroke-width="5" fill="none" stroke-linecap="round"/>
<rect x="118" y="282" width="28" height="78" rx="9" fill="#7d8792"/><rect x="150" y="286" width="28" height="74" rx="9" fill="#6c7682"/>
<rect x="212" y="286" width="28" height="74" rx="9" fill="#6c7682"/><rect x="244" y="282" width="28" height="78" rx="9" fill="#7d8792"/>
<ellipse cx="192" cy="248" rx="100" ry="66" fill="#8e98a3"/>
<path d="M322 232 C350 262 346 304 326 326 C320 334 330 342 338 332 C362 302 360 256 330 222Z" fill="#8e98a3"/>
<circle cx="292" cy="212" r="50" fill="#8e98a3"/>
<ellipse cx="266" cy="214" rx="32" ry="44" fill="#a9b2bb"/>
<circle cx="306" cy="200" r="5" fill="#111"/>
<path d="M306 244 Q324 262 342 254" stroke="#f4efe3" stroke-width="7" fill="none" stroke-linecap="round"/>
</g>
<text x="192" y="395" text-anchor="middle" class="big" fill="#ff5a5a">HACI ≈ HAATHI</text>
<text x="192" y="417" text-anchor="middle" class="hl">the big BODY · goes GREY</text>
<!-- steps + lungs -->
<path d="M470 362 L470 322 L512 322 L512 282 L554 282 L554 242 L596 242 L596 202 L638 202 L638 362Z" fill="#1d2630" stroke="#3a4552"/>
<path d="M466 70 C560 60 610 90 612 140" fill="none" stroke="#2a323c" stroke-width="14" stroke-linecap="round"/>
<path d="M466 70 C560 60 610 90 612 140" class="hf" stroke="#4d8dff"/>
<path d="M490 345 L530 305 L572 265 L614 225" fill="none" stroke="#ffcf4a" stroke-width="2" stroke-dasharray="4 6" marker-end="url(#hh)"/>
<g class="lung"><path d="M584 150 C560 160 556 200 570 214 C584 222 600 210 604 190 L604 152 Z" fill="#4d8dff" opacity=".85"/><path d="M640 150 C664 160 668 200 654 214 C640 222 624 210 620 190 L620 152 Z" fill="#4d8dff" opacity=".85"/><path d="M612 120 L612 152 M604 152 L620 152" stroke="#9fc0ff" stroke-width="4"/></g>
<text x="550" y="395" text-anchor="middle" class="big" fill="#4d9dff">STEP-T</text>
<text x="550" y="417" text-anchor="middle" class="hl">a step up to the LUNGS · BLUE</text>
<!-- tight door -->
<text x="738" y="150" text-anchor="middle" class="big" fill="#c47bff">T</text><text x="842" y="150" text-anchor="middle" class="big" fill="#c47bff">T</text>
<rect x="726" y="160" width="22" height="202" fill="#3a2f4a"/><rect x="832" y="160" width="22" height="202" fill="#3a2f4a"/><rect x="726" y="156" width="128" height="14" fill="#3a2f4a"/>
<rect x="748" y="170" width="84" height="192" fill="#120f18"/>
<rect class="door" x="754" y="170" width="78" height="192" fill="#5b4a72" stroke="#c47bff"/>
<text x="793" y="276" text-anchor="middle" class="big" fill="#e8dcff">H</text>
<circle cx="770" cy="272" r="4" fill="#ffcf4a"/>
<g transform="translate(700,240)"><ellipse cx="0" cy="0" rx="13" ry="16" fill="#ffcf4a"/><path d="M0 16 q-6 14 4 26" stroke="#ffcf4a" fill="none" stroke-width="2"/></g>
<text x="800" y="395" text-anchor="middle" class="big" fill="#c47bff">T-H-T = TighT</text>
<text x="800" y="417" text-anchor="middle" class="hl">blue fast · balloon, not a drug</text>
</svg>`;

function renderNutshell() {
  const L = id => chip(L_BY[id]);
  $('#nutshell').innerHTML = `
  <section class="hero"><h1>In a nutshell: <em>the haathi, the step and the tight door</em></h1>
  <p class="lead">Everything an obstetrician needs at the anomaly scan, in one picture and one sentence.</p></section>
  <div class="card"><div class="schwrap">${HAATHI_SVG}</div>
  <p class="motto">“The haathi needs the duct, the lungs need a step, and the door must not be tight.”</p>
  <p class="dim" style="text-align:center;margin:0">The order follows the roads: body (duct) · lungs (duct) · door (foramen ovale). And the haathi is grey – just like a HACI baby.</p></div>

  <div class="grid3">
   <div class="card rcol" style="--c:${GROUPS.left.col}"><h3>HACI ≈ Haathi</h3><p class="dim">The duct feeds the BODY</p>
    <div class="mn"><b>H</b> HLHS · <b>A</b> critical Aortic stenosis · <b>C</b> Coarctation · <b>I</b> Interrupted arch</div>
    <p><b>Grey baby.</b> When the duct closes: weak pulses, acidosis, shock.</p><p><b>Treatment:</b> prostaglandin.</p>
    <p class="exc"><b>Where it bends:</b> HLHS is not truly pink (saturation ~75–85% from complete mixing). Coarctation / IAA can show lower foot than right-hand saturation while the duct is open. Pulse oximetry often misses coarctation – it presents day 3–10, after discharge.</p>
    <div class="chips">${['hlhs', 'cas', 'coa', 'iaa'].map(L).join('')}</div></div>
   <div class="card rcol" style="--c:${GROUPS.right.col}"><h3>STEP-T</h3><p class="dim">The lungs sit up high – the duct is the step</p>
    <div class="mn"><b>S</b> critical pulmonary Stenosis · <b>T</b> TOF with pulmonary atresia · <b>E</b> Ebstein · <b>P</b> PA with intact septum · <b>T</b> Tricuspid atresia</div>
    <p><b>Blue baby.</b> When the duct closes, too little reaches the lungs.</p><p><b>Treatment:</b> prostaglandin.</p>
    <p class="exc"><b>Where it bends:</b> mild TOF can be pink. Ebstein can be very blue at birth and improve as lung resistance falls. PA-VSD with MAPCAs may not need the duct.</p>
    <div class="chips">${['cps', 'pavsd', 'ebstein', 'paivs', 'ta'].map(L).join('')}</div></div>
   <div class="card rcol" style="--c:${GROUPS.mix.col}"><h3>T-H-T = TighT door</h3><p class="dim">Tonight's Heart Trouble – the atrial door</p>
    <div class="mn"><b>T</b> TGA · <b>H</b> HLHS with restrictive / intact septum · <b>T</b> TAPVR, obstructed</div>
    <p><b>Blue FAST</b> – within hours.</p><p><b>Treatment:</b> a procedure – balloon septostomy, atrial stent or surgery. A drug cannot open a door.</p>
    <p class="exc">The two T's are the doorposts; the H is the door between them.</p>
    <div class="chips">${['dtga', 'hlhs', 'tapvr'].map(L).join('')}</div></div>
  </div>

  <div class="card"><h2>Grey baby or blue baby?</h2>
   <div class="gb"><div class="gbx grey"><b>LEFT lesions → GREY</b><p>The problem is perfusion. The baby looks pale, mottled, shocked.</p></div><div class="gbx blue"><b>RIGHT lesions → BLUE</b><p>The problem is lung flow. Cyanosis deepens as the duct closes.</p></div></div>
   <p><b>Fits neither side:</b> ${L('dtga')} the bluest baby of all with normal-looking ventricles · ${L('tapvr')} blue plus congested lungs, no help from prostaglandin · ${L('truncus')} ${L('avsd')} mildly desaturated; the trouble comes weeks later when the lungs flood.</p></div>

  <div class="card big1"><h2 style="margin-top:0">The treatment rule</h2>
   <p style="font-size:18px;margin:0 0 10px"><b>HACI and STEP-T get prostaglandin. T-H-T gets a procedure.</b></p>
   <ul class="ul">
    <li><b>HLHS with a restrictive or intact septum</b> needs both – prostaglandin AND urgent septostomy.</li>
    <li><b>Ebstein with a circular shunt</b> (pulmonary regurgitation) – an open duct can steal blood round in a loop; the cardiologist decides.</li>
    <li><b>PA-VSD with MAPCAs</b> may have enough lung flow without the duct.</li>
    <li><b>Mild TOF, mild coarctation</b> may not need it, but watch as the duct closes.</li>
    <li><b>Prostaglandin can cause apnoea</b> – the baby being transferred needs someone who can support breathing.</li>
   </ul></div>

  <div class="card"><h2>Shunts in one look</h2>
   <div class="grid2" style="margin-top:0">
    <div class="sh lr"><h3>Left-to-right → PINK at birth, lungs flood later</h3><div class="chips">${['vsd', 'asd', 'avsd'].map(L).join('')} <span class="chip" style="--c:#9aa4b1">PDA</span></div>
     <p>Quiet at birth because lung resistance is still high. As it falls over 4–8 weeks, blood rushes into the lungs: breathlessness, poor feeding, heart failure.</p></div>
    <div class="sh rl"><h3>Right-to-left → BLUE at birth</h3>
     <p><b>Blocked road – blood detours across a hole:</b></p><div class="chips">${['tof', 'pavsd', 'ta', 'paivs', 'ebstein'].map(L).join('')}</div>
     <p><b>Wrong wiring – streams mix:</b></p><div class="chips">${['dtga', 'tapvr', 'truncus', 'rai'].map(L).join('')}</div></div>
   </div>
   <p class="motto2">The STEP-T lesions ARE right-to-left shunts: once the duct closes, the only way left is across the hole.</p></div>

  <div class="card"><h2>The obstetrician's job at the anomaly scan</h2>
   <div class="steps4"><div><span>1</span><b>See it</b><p>Get outflows, 3VV and 3VT on every scan – not just the 4-chamber view.</p></div><div><span>2</span><b>Sort it by road</b><p>Haathi, step, tight door – or none.</p></div><div><span>3</span><b>Offer genetics</b><p>Microarray, especially conotruncal and arch lesions (22q11.2), AVSD (trisomy 21).</p></div><div><span>4</span><b>Plan the place of birth</b><p>Duct-dependent or T-H-T suspected → deliver where prostaglandin and a cardiac team are available, even if the echo is delayed.</p></div></div>
   <h3 style="margin-top:16px">A referral line the cardiologist reads in one second</h3>
   <div class="rep">“3VT: small aorta, reversed arch flow – ? duct-dependent systemic (HACI). Please see urgently.”<br>“3VT: two vessels only, I-sign – ? d-TGA (T-H-T). Please plan delivery at a septostomy centre.”<br>“4CV normal, 3VV: PA smaller than aorta – ? TOF. Microarray offered.”</div>
   <h3 style="margin-top:16px">What sits outside the haathi picture</h3>
   <ul class="ul"><li><b>Stable at birth, important later:</b> VSD, AVSD, mild TOF, truncus, ccTGA – counselling turns on genetics and infant surgery.</li>
   <li><b>Lesions that evolve:</b> coarctation is often only “suspected”; a restrictive septum may appear late; critical AS can become HLHS – re-scan at 34–37 weeks for the T-H-T group.</li>
   <li><b>Diagnosis is the fetal echo's job.</b> Yours is to notice, sort and send.</li></ul></div>`;
}

/* --- Roads tab --- */
function renderRoads() {
  const col = (g, title, sub, mn, ids, sign, birth) => `<div class="card rcol" style="--c:${GROUPS[g].col}"><h3>${title}</h3><p class="dim">${sub}</p>
    <div class="mn">${mn}</div><div class="chips">${ids.map(i => chip(L_BY[i])).join('')}</div><p><b>Colour sign:</b> ${sign}</p><p><b>At birth:</b> ${birth}</p></div>`;
  $('#roads').innerHTML = `
  <section class="hero"><h1>Classify every lesion by <em>the road it borrows</em></h1></section>
  <div class="card"><b>Memory hook:</b> “The <b style="color:#ff5a5a">haathi</b> needs the duct, the lungs need a <b style="color:#4d9dff">step</b>, and the door must not be <b style="color:#c47bff">tight</b>.” <button class="lnk" data-tab2="nutshell">See the picture →</button></div>
  <div class="grid3">
    ${col('left', 'Duct feeds the BODY', 'Systemic duct-dependent · “the left heart coughs”', '<b>HACI</b> – HLHS · critical Aortic stenosis · severe Coarctation · Interrupted arch', ['hlhs', 'cas', 'coa', 'iaa'], 'REVERSED flow in the transverse arch; left-to-right FO flow.', 'PGE1.')}
    ${col('right', 'Duct feeds the LUNGS', 'Pulmonary duct-dependent · “the lungs need a ladder”', '<b>STEP-T</b> – critical pulmonary Stenosis · TOF/pulmonary atresia · Ebstein (functional atresia) · PA-IVS · Tricuspid atresia + PS', ['cps', 'pavsd', 'ebstein', 'paivs', 'ta'], 'REVERSED flow in the duct (aorta → PA); little or no forward pulmonary flow.', 'PGE1.')}
    ${col('mix', 'Atrial door must stay open', 'Mixing / drainage · <b>T-H-T: Tonight’s Heart Trouble</b>', '<b>T</b>GA with restrictive FO · <b>H</b>LHS with restrictive/intact septum · obstructed <b>T</b>APVR', ['dtga', 'hlhs', 'tapvr'], 'Small, fixed or hypermobile FO flap; abnormal pulmonary-vein Doppler; vertical vein; duct constriction.', '<b>PGE1 is NOT enough</b> – septostomy, atrial stent or surgery (LOC 4).')}
  </div>
  <div class="card"><h2>Read the arrow: the fetus confesses on the 3VT view</h2>
  <p>Normally both arches flow the same way (same colour). <b>Any reversed arrow is a confession</b> – and the vessel flowing backwards is the one the baby will need prostaglandin to keep fed.</p>
  <div class="mons3" id="confess">${monitor('NORMAL', 'same colour, V')}${monitor('LEFT CONFESSION', 'arch reversed · HACI')}${monitor('RIGHT CONFESSION', 'duct reversed · STEP-T')}</div></div>
  <div class="card"><h2>The building: which floor finds which lesion</h2>
  <p class="dim">ISUOG 2023 made outflows, 3VV and 3VT part of routine screening, because TGA, TOF, DORV, truncus and PA-VSD hide behind a normal four-chamber view.</p>
  <div class="bld">
   ${floor('Terrace · 3VV / 3VT', 'Count · Calibre · Colour · Course', ['coa', 'iaa', 'rarch', 'dtga', 'pavsd', 'truncus', 'tapvr', 'lsvc'])}
   ${floor('First floor · LVOT / RVOT', 'Where does each artery come from? Do they cross?', ['dtga', 'tof', 'dorv', 'truncus', 'cas', 'cps'])}
   ${floor('Ground floor · 4-chamber', 'Size, crux, offset, valves, veins, walls', ['hlhs', 'avsd', 'ta', 'paivs', 'ebstein', 'rhabdo', 'cctga', 'tapvr', 'coa'])}
   ${floor('Basement · abdomen', 'Situs, aorta vs IVC, azygos', ['rai', 'lai'])}
  </div></div>
  <div class="card"><h2>Mnemonics in one place</h2><table class="tbl">
   <tr><td>Haathi · step · tight door</td><td>HACI ≈ haathi (the big grey body) · STEP-T = a step up to the lungs (blue) · T-H-T = a TighT atrial door (procedure, not a drug)</td></tr>
   <tr><td>HACI</td><td>Duct feeds the body: HLHS, critical AS, Coarctation, Interrupted arch</td></tr>
   <tr><td>STEP-T</td><td>Duct feeds the lungs: Stenosis (PS), TOF-PA, Ebstein, PA-IVS, Tricuspid atresia</td></tr>
   <tr><td>T-H-T</td><td>Tonight’s Heart Trouble: TGA + restrictive FO, HLHS + intact septum, obstructed TAPVR</td></tr>
   <tr><td>Half · third · sixth</td><td>22q11.2 in IAA type B (~52%), truncus (~34%), TOF (~16%) – cohort figures, use to choose testing</td></tr>
   <tr><td>BIAS</td><td>Left isomerism: Block, Interrupted IVC, AVSD, Several spleens</td></tr>
   <tr><td>SPAT</td><td>Right isomerism: Spleen absent, Pulmonary veins + outflow, AVSD, Two vessels same side</td></tr>
   <tr><td>21 loses its crux</td><td>Trisomy 21 → AVSD</td></tr>
   <tr><td>Turner turns left</td><td>Coarctation, bicuspid valve, HLHS</td></tr>
   <tr><td>Noonan narrows the pulmonary</td><td>Dysplastic PS, HCM</td></tr>
   <tr><td>Many pearls, one diagnosis</td><td>Multiple rhabdomyomas → tuberous sclerosis</td></tr>
   <tr><td>2 – 18 – 7</td><td>Anti-Ro heart block: ~2% first, ~18% recurrence, 7.4% recurrence on hydroxychloroquine (PATCH, previously affected pregnancies)</td></tr>
  </table></div>`;
  const cs = $('#confess').querySelectorAll('canvas');
  US.render(cs[0], 'tvt', {}, { doppler: true, labels: true });
  US.render(cs[1], 'tvt', { aoW: .35, archFlow: 'rev', paW: 1.3 }, { doppler: true, labels: true });
  US.render(cs[2], 'tvt', { paW: .5, ductFlow: 'rev' }, { doppler: true, labels: true });
}
function floor(t, s, ids) { return `<div class="fl"><div><b>${t}</b><div class="dim">${s}</div></div><div class="chips">${ids.map(i => chip(L_BY[i])).join('')}</div></div>`; }

/* --- Atlas tab --- */
function renderAtlas() {
  const l = L_BY[state.les]; const g = GROUPS[l.group] || { col: '#ddd', name: 'Reference', sub: '' };
  const vs = viewsOf(l); if (!vs.includes(state.view)) state.view = vs[0];
  const s = l.sch || {};
  const groups = Object.entries(GROUPS).map(([k, G]) => `<div class="pg"><div class="pgh" style="color:${G.col}">${G.name} <span class="dim">${G.sub}</span></div><div class="chips">${LESIONS.filter(x => x.group === k).map(x => chip(x, x.id === l.id)).join('')}</div></div>`).join('');
  const modeBtns = btn('f', 'Fetal life', state.mode) + btn('n', 'Birth: roads close', state.mode) + (s.noP ? '' : btn('p', s.pLabel || 'Birth + PGE1', state.mode));
  if (s.noP && state.mode === 'p') state.mode = 'n';
  const msg = (s.msg || {})[state.mode] || '';
  $('#atlas').innerHTML = `
  <div class="picker"><div class="chips">${chip(L_BY.normal, l.id === 'normal')}</div>${groups}</div>
  <div class="card head" style="--c:${g.col}">
    <div class="tag" style="color:${g.col}">${g.name} · ${g.sub}</div>
    <h1>${esc(l.name)}</h1><p class="sig">“${esc(l.sig)}”</p>
    <div class="badges"><span class="bd">Road borrowed: <b>${esc(l.road)}</b></span><span class="bd">Level of care: <b>${esc(l.loc)}</b></span>${l.id!=="normal"?`<button class="bd dlv" data-dlv="${l.id}">Where to deliver →</button>`:""}</div>
  </div>
  <div class="card"><h2>On the scan <span class="dim">· ${FLOOR[state.view]}</span></h2>
    <div class="vtabs">${vs.map(v => `<button data-v="${v}" class="${v === state.view ? 'on' : ''}">${VIEWNAMES[v]}</button>`).join('')}
      <span class="sp"></span><label class="tg"><input type="checkbox" id="dop" ${state.dop ? 'checked' : ''}> Colour</label><label class="tg"><input type="checkbox" id="lab" ${state.lab ? 'checked' : ''}> Labels</label></div>
    <div class="mons2">${monitor('NORMAL', VIEWNAMES[state.view])}${monitor(l.name.toUpperCase(), VIEWNAMES[state.view])}</div>
    <p class="dim small">Simulated beam from the top of the image: red = toward the probe, blue = away. Colour shows direction, not oxygen. Try the Doppler lab in Lessons to flip the beam.</p>
    <p class="finding"><b>${VIEWNAMES[state.view]}:</b> ${esc((l.views || {})[state.view] || L_BY.normal.views[state.view] || '')}</p>
  </div>
  <div class="card"><h2>The circulation <span class="dim">· which road does this baby borrow?</span></h2>
    <div class="seg">${modeBtns}</div><div id="sch" class="schwrap"></div><p class="msg">${esc(msg)}</p>
    <div class="legend"><span><i style="background:#ff5050"></i>oxygen-rich</span><span><i style="background:#c47bff"></i>mixed</span><span><i style="background:#4d8dff"></i>oxygen-poor</span><span><i class="gl"></i>borrowed road</span><span><b style="color:#ff5050">⊗</b> closed</span><span><b style="color:#ffcf4a">◆</b> narrowed</span></div>
  </div>
  <div class="grid2"><div class="card"><h3>Think / counsel</h3><p>${esc(l.think)}</p></div><div class="card"><h3>Scanning-room tip</h3><p>${esc(l.tip)}</p></div></div>
  <div class="card"><h3>Every view at a glance</h3><table class="tbl">${vs.map(v => `<tr><td>${VIEWNAMES[v]}</td><td>${esc((l.views || {})[v] || '')}</td></tr>`).join('')}</table></div>
  <div class="navnext"><button id="prev">← Previous</button><button id="next">Next lesion →</button></div>`;
  const cs = $('#atlas').querySelectorAll('.mons2 canvas');
  draw(cs[0], 'normal', state.view, state.dop, state.lab);
  draw(cs[1], l.id, state.view, state.dop, state.lab);
  SCH.mount($('#sch'), l, state.mode);
  $('#atlas').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { state.view = b.dataset.v; renderAtlas(); });
  $('#atlas').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { state.mode = b.dataset.m; renderAtlas(); });
  $('#dop').onchange = e => { state.dop = e.target.checked; renderAtlas(); };
  $('#lab').onchange = e => { state.lab = e.target.checked; renderAtlas(); };
  const i = LESIONS.findIndex(x => x.id === l.id);
  $('#prev').onclick = () => openLes(LESIONS[(i - 1 + LESIONS.length) % LESIONS.length].id);
  $('#next').onclick = () => openLes(LESIONS[(i + 1) % LESIONS.length].id);
}
function openLes(id) {
  const l = L_BY[id]; state.les = id; state.mode = 'f';
  state.view = l.key && l.key !== 'normal' ? l.key : 'fcv';
  location.hash = 'l-' + id; show('atlas'); window.scrollTo(0, 0);
}


/* --- Lessons tab (illustrated plates + Doppler lab) --- */
const LX = { i: 0, s: 0, paused: false, clean: null };
const LES_LINK = [['normal'], ['normal'], [], ['normal', 'avsd', 'cctga'], ['hlhs', 'paivs', 'dtga', 'rarch', 'lsvc'], ['dtga', 'cctga', 'dorv'], ['vsd', 'asd', 'avsd'], ['hlhs', 'cas', 'coa', 'iaa'], ['paivs', 'cps', 'ta', 'ebstein'], ['tof', 'pavsd', 'tofapv'], ['dtga'], ['dorv', 'truncus', 'cctga'], ['tapvr'], ['lai', 'rai'], ['chb', 'rhabdo'], ['tof', 'avsd', 'iaa', 'rhabdo'], ['hlhs', 'paivs', 'dtga', 'tapvr'], ['hlhs', 'tof', 'coa', 'rarch']];
function renderLessons() {
  if (LX.clean) { LX.clean(); LX.clean = null; }
  const n = LES.pages.length, total = n + 1;
  const titles = [...LES.pages.map(p => p.title), 'Doppler flow lab: normal and abnormal'];
  const links = LX.i < n ? (LES_LINK[LX.i] || []) : ['tof', 'paivs', 'hlhs', 'coa', 'tofapv'];
  $('#lessons').innerHTML = `
  <section class="hero"><h1>Illustrated lessons <em>and Doppler lab</em></h1><p class="lead">Eighteen printed-style plates that walk the anatomy step by step, plus a lab where you set the beam direction and watch the colour change. Use “Explore” buttons on each plate.</p></section>
  <div class="lnav"><button id="lp" ${LX.i === 0 ? 'disabled' : ''}>← Previous</button><select id="lsel">${titles.map((t, k) => `<option value="${k}" ${k === LX.i ? 'selected' : ''}>${String(k + 1).padStart(2, '0')} · ${esc(t)}</option>`).join('')}</select><button id="ln" ${LX.i === total - 1 ? 'disabled' : ''}>Next →</button><button id="lmot">${LX.paused ? 'Play motion' : 'Pause motion'}</button></div>
  ${links.length ? `<div class="lsee"><span class="dim">See it on the simulated scanner:</span> ${links.map(id => chip(L_BY[id])).join('')}</div>` : ''}
  <div id="lplate" class="${LX.paused ? 'paused' : ''}"></div>
  <details class="card ldet"><summary>Abbreviations</summary><div class="glos">${Object.entries(LES.glossary).map(([k, v]) => `<div><b>${esc(k)}</b> ${esc(v)}</div>`).join('')}</div></details>`;
  const box = $('#lplate'); box.id = 'lessons-inner';
  const host = document.createElement('div'); host.id = 'lplate-host';
  if (LX.i === n) { box.innerHTML = document.getElementById('doppler-template').innerHTML; LX.clean = window.initDoppler(); }
  else box.innerHTML = LES.plate(LES.pages[LX.i], LX.i, LX.s);
  box.querySelectorAll('[data-state]').forEach(b => b.onclick = () => { LX.s = Number(b.dataset.state); renderLessons(); });
  const go = k => { LX.i = Math.max(0, Math.min(total - 1, k)); LX.s = 0; renderLessons(); window.scrollTo(0, 0); };
  $('#lp').onclick = () => go(LX.i - 1); $('#ln').onclick = () => go(LX.i + 1); $('#lsel').onchange = e => go(Number(e.target.value));
  $('#lmot').onclick = () => { LX.paused = !LX.paused; renderLessons(); };
}

/* --- Scan room --- */
let FSEL = 0;
function renderScan() {
  $('#scan').innerHTML = `
  <section class="hero"><h1>The scanning room: <em>if you see X, think Y</em></h1></section>
  <div class="rules">${RULES.map((r, i) => `<div class="rule"><div class="rn">${i + 1}</div><div><b>${esc(r[0])}</b><p>${esc(r[1])}</p>${r[2] ? `<button class="lnk" data-les="${r[2]}">See it →</button>` : ''}</div></div>`).join('')}</div>
  <div class="card"><h2>Finding → possible anomalies → what to check next</h2><p class="dim">Practical differentials by view – not one-to-one rules. A suspicious finding warrants a complete fetal echocardiogram.</p>
  <div class="seg" id="fsel">${['All views', ...LES.scanFindings.map(g => g.name)].map((t, k) => `<button data-f="${k}" class="${k === FSEL ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>
  ${LES.scanFindings.filter((g, k) => FSEL === 0 || FSEL === k + 1).map(g => `<h3 class="fgh">${esc(g.name)}</h3><p class="fnorm"><b>Normal:</b> ${esc(g.normal)}</p><div class="fscroll"><table class="tbl ftbl"><tr><th>What you see</th><th>Possible anomalies</th><th>What to check next</th></tr>${g.rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table></div>`).join('')}</div>
  <div class="grid2">
  <div class="card"><h2>Tree A · the 4CV is abnormal</h2>${treeA()}</div>
  <div class="card"><h2>Tree B · 4CV normal, terrace abnormal</h2>${treeB()}</div></div>
  <div class="card"><h2>Birth-night triage (AHA level of care)</h2><div class="triage">
   <div class="tri t1"><b>LOC 1 · Nothing urgent</b><p>VSD, ASD, AVSD, mild TOF, isolated ccTGA with normal rhythm, single rhabdomyoma.</p><span>Local delivery; outpatient cardiology.</span></div>
   <div class="tri t2"><b>LOC 2 · PGE1 + transfer</b><p>HACI and STEP-T lesions, truncus, IAA.</p><span>Term delivery (about 39 weeks) at or near a cardiac centre; neonatologist present; PGE1 ready.</span></div>
   <div class="tri t3"><b>LOC 3 · Team in the room</b><p>Every d-TGA (septum may close), uncontrolled arrhythmia, heart block with heart failure.</p><span>Planned delivery at a centre that can do rapid procedures; timing agreed with the team.</span></div>
   <div class="tri t4"><b>LOC 4 · Procedure in the room</b><p>T-H-T lesions with severe restriction; obstructed TAPVR; Ebstein with hydrops; TOF-APV with airway threat; heart block with low rate, EFE or hydrops.</p><span>Delivery in a cardiac facility, specialists in the room.</span></div>
  </div><p class="dim" style="margin:10px 2px 0">When mother and fetus are stable, aim for about 39–40 weeks rather than routine early delivery. CHD alone is not an indication for caesarean. Local level-of-care definitions may differ – agree each plan with the receiving centre.</p></div>
  <div class="grid2">
  <div class="card"><h2>Counselling numbers</h2><table class="tbl">
   <tr><td>CHD birth prevalence</td><td>~8 per 1000 live births</td></tr>
   <tr><td>Prenatal detection worldwide</td><td>fewer than half (best protocolised units ~92% for critical CHD)</td></tr>
   <tr><td>Most-missed lesions</td><td>coarctation, TGA, TAPVR</td></tr>
   <tr><td>22q11.2 deletion</td><td>IAA-B ~52% · truncus ~34% · TOF ~16% · VSD 5–10% (referral cohorts – a reason to test, not an individual risk)</td></tr>
   <tr><td>Trisomy 21</td><td>40–50% have CHD (AVSD typical)</td></tr>
   <tr><td>Trisomy 13 / 18</td><td>60–80% have CHD</td></tr>
   <tr><td>Turner</td><td>~30%: coarctation, bicuspid valve, HLHS</td></tr>
   <tr><td>Noonan</td><td>~80%: PS, ASD, HCM</td></tr>
   <tr><td>Anti-Ro heart block</td><td>~2% first exposed pregnancy · ~18% after an affected child · 7.4% recurrence on hydroxychloroquine (PATCH, single-arm, previously affected pregnancies)</td></tr>
  </table></div>
  <div class="card"><h2>Write this in every abnormal report</h2><div class="rep">Lesion: ……<br>Road borrowed: duct-systemic / duct-pulmonary / atrial / none<br>Level of care: LOC 1–4<br>Delivery: centre with PGE1 ± septostomy ± surgery<br>Genetics: microarray offered (22q11.2 for conotruncal/arch)<br>Re-scan: 34–37 weeks for FO, duct, pulmonary-vein Doppler (T-H-T lesions)</div>
  <p class="dim">Why lesions are missed (van Nisselrooij 2020): 49% inadequate images, 31% abnormality not recognised, 20% planes normal at the time.</p></div></div>
  <div class="card"><h2>Sources & where to see real images</h2><ul class="src">${SOURCES.map(s => `<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join('')}${LES.references.filter(r => !/isuog\.org\/static\/a529|asecho/.test(r[2])).map(r => `<li><a href="${r[2]}" target="_blank" rel="noopener">${esc(r[1])}</a></li>`).join('')}</ul>
  <details class="cav"><summary>Clinical qualifications and how to read the animations</summary>${LES.caveats}</details>
  <p class="dim">Images here are simulated teaching schematics, not real scans. Figures come from referral cohorts and may be higher than in an unselected population.</p></div>`;
  $('#scan').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { FSEL = Number(b.dataset.f); renderScan(); });
}
function node(q, kids) { return `<details open><summary>${q}</summary><div class="kids">${kids}</div></details>`; }
function leaf(t, id) { return `<div class="leaf">${t}${id ? ` <button class="lnk" data-les="${id}">open</button>` : ''}</div>`; }
function treeA() {
  return `<div class="tree">${node('Abnormal 4CV', [
    node('Situs / axis wrong?', leaf('Heterotaxy work-up: IVC/aorta, rhythm, spleen', 'rai')),
    node('One ventricle small?', node('LV small → arch flow reversed?', leaf('Yes → HLHS / critical AS (HACI) → pulmonary-vein Doppler', 'hlhs') + leaf('No → coarctation? isthmus z-score, I/D ratio', 'coa')) + node('RV small → tricuspid patent?', leaf('No → tricuspid atresia (check great arteries)', 'ta') + leaf('Yes → PA-IVS / critical PS (duct reversed?)', 'paivs'))),
    node('Crux missing / no offset', leaf('AVSD → trisomy 21, heterotaxy', 'avsd')),
    node('Huge RA / displaced TV', leaf('Ebstein → PR? effusion? circular shunt', 'ebstein')),
    node('Pulmonary veins not entering LA', leaf('TAPVR → find vertical vein; obstruction?', 'tapvr')),
    node('Masses in wall', leaf('Rhabdomyoma → count; brain MRI; TSC testing', 'rhabdo')),
    node('Cardiomegaly / effusion / slow rate', leaf('Rhythm (block, tachycardia), anaemia, AV fistula', 'chb'))].join(''))}</div>`;
}
function treeB() {
  return `<div class="tree">${node('Normal 4CV, abnormal 3VV/3VT', [
    node('Two vessels only (Ao + SVC), “I” sign', leaf('d-TGA → FO and duct near term; LOC 3–4', 'dtga')),
    node('One big vessel', leaf('Truncus vs PA-VSD (colour into PAs)', 'truncus')),
    node('PA small, aorta big', leaf('TOF / PA-VSD / DORV → 22q11.2', 'tof')),
    node('Aorta small, PA big', leaf('Coarctation / IAA / evolving HLHS', 'coa')),
    node('“U” around trachea', leaf('Right arch / double arch / ring', 'rarch')),
    node('Four vessels', leaf('Left SVC (check coronary sinus) or vertical vein (TAPVR)', 'lsvc')),
    node('Reversed flow', leaf('Arch reversed = HACI; duct reversed = STEP-T', 'hlhs'))].join(''))}</div>`;
}

/* --- Quiz --- */
const Q = { cur: null, score: 0, n: 0, answered: false };
function newQ() {
  const pool = LESIONS.filter(l => l.group && !l.noQuiz);
  const l = pool[Math.floor(Math.random() * pool.length)];
  const view = l.key || 'fcv';
  const others = pool.filter(x => x.id !== l.id).sort(() => Math.random() - .5).slice(0, 3);
  Q.cur = { l, view, opts: [l, ...others].sort(() => Math.random() - .5) }; Q.answered = false; renderQuiz();
}
function renderQuiz() {
  if (!Q.cur) return newQ();
  const { l, view, opts } = Q.cur;
  $('#quiz').innerHTML = `<section class="hero"><h1>Name that scan</h1><p class="lead">Read it like a sonologist: floor → road → lesion. Score <b>${Q.score}/${Q.n}</b></p></section>
  <div class="card"><div class="mons1">${monitor('UNKNOWN', VIEWNAMES[view])}</div>
  <div class="opts">${opts.map(o => `<button data-o="${o.id}" class="opt${Q.answered ? (o.id === l.id ? ' good' : Q.pick === o.id ? ' bad' : '') : ''}">${esc(o.name)}</button>`).join('')}</div>
  ${Q.answered ? `<div class="ans"><b>${Q.pick === l.id ? 'Correct.' : 'It was ' + esc(l.name) + '.'}</b> “${esc(l.sig)}”<p>${esc(l.views[view])}</p><p class="dim">Road: ${esc(l.road)} · LOC ${esc(l.loc)}</p>
   <button class="lnk" data-les="${l.id}">Open in atlas →</button> <button id="nq" class="primary">Next scan</button></div>` : `<p class="dim">Colour Doppler is on. Labels appear after you answer.</p>`}</div>`;
  const cv = $('#quiz canvas');
  US.render(cv, view, (l.us && l.us[view]) || {}, { doppler: view !== 'mmode', labels: Q.answered });
  $('#quiz').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { if (Q.answered) return; Q.pick = b.dataset.o; Q.answered = true; Q.n++; if (Q.pick === l.id) Q.score++; renderQuiz(); });
  const nq = $('#nq'); if (nq) nq.onclick = newQ;
}

/* --- TGA tab --- */
const TG = { m: 'd' };
const TGM = { normal: { av: 'c', va: 'c', note: 'Each artery leaves its proper ventricle. One figure 8.' }, d: { av: 'c', va: 'd', note: 'One swap, at the arteries. Blue blood goes back to the body.' }, cc: { av: 'd', va: 'd', note: 'Two swaps that cancel out. Blood takes the normal route, but the RV pumps to the body.' } };
function tgSvg(m) {
  const W = 130, P = { RA: [30, 60, 48], LA: [200, 60, 48], mRV: [30, 180, 56], mLV: [200, 180, 56], PA: [30, 308, 48], Ao: [200, 308, 48], lungs: [30, 410, 44], body: [200, 410, 44] };
  const cx = k => P[k][0] + W / 2;
  const box = (k, cls, t, s, w) => { const [x, y, h] = P[k]; return `<rect class="bx ${cls}" x="${x}" y="${y}" width="${W}" height="${h}" rx="10"/><text class="t1" x="${x + W / 2}" y="${y + h / 2 - 2}" text-anchor="middle">${t}</text><text class="t2${w ? ' w' : ''}" x="${x + W / 2}" y="${y + h / 2 + 15}" text-anchor="middle">${s}</text>`; };
  const edge = (a, b, c, dis) => { const x1 = cx(a), y1 = P[a][1] + P[a][2] + 3, x2 = cx(b), y2 = P[b][1] - 7, mm = (y1 + y2) / 2; return `<path class="e ${c}${dis ? ' dis' : ''}" d="M${x1} ${y1}C${x1} ${mm},${x2} ${mm},${x2} ${y2}" marker-end="url(#tga${c})"/>`; };
  const o = TGM[m], av = o.av === 'c' ? { RA: 'mRV', LA: 'mLV' } : { RA: 'mLV', LA: 'mRV' }, va = o.va === 'c' ? { mRV: 'PA', mLV: 'Ao' } : { mRV: 'Ao', mLV: 'PA' };
  const col = { RA: 'b', LA: 'r' }; col[av.RA] = 'b'; col[av.LA] = 'r'; col[va.mRV] = col.mRV; col[va.mLV] = col.mLV;
  const lungOK = col.PA === 'b', bodyOK = col.Ao === 'r', sysRV = va.mRV === 'Ao';
  let s = `<defs>${[['b', '#4d8dff'], ['r', '#ff6b6b']].map(([c, f]) => `<marker id="tga${c}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1L8 5L1 9z" fill="${f}"/></marker>`).join('')}</defs>`;
  s += `<text class="t2" x="95" y="28" text-anchor="middle" style="fill:#4d8dff;font-weight:600">from the body</text><text class="t2" x="265" y="28" text-anchor="middle" style="fill:#ff6b6b;font-weight:600">from the lungs</text><path class="e b" d="M95 36V52" marker-end="url(#tgab)"/><path class="e r" d="M265 36V52" marker-end="url(#tgar)"/>`;
  s += edge('RA', av.RA, 'b', o.av === 'd') + edge('LA', av.LA, 'r', o.av === 'd') + edge('mRV', va.mRV, col.mRV, o.va === 'd') + edge('mLV', va.mLV, col.mLV, o.va === 'd') + edge('PA', 'lungs', col.PA) + edge('Ao', 'body', col.Ao);
  s += box('RA', 'b', 'RA', 'right atrium') + box('LA', 'r', 'LA', 'left atrium');
  s += box('mRV', col.mRV + (sysRV ? ' w' : ''), 'RV', sysRV ? 'pumps to the body' : 'morphological right', sysRV) + box('mLV', col.mLV, 'LV', 'morphological left');
  s += box('PA', col.PA, 'PA', 'pulmonary artery') + box('Ao', col.Ao, 'Aorta', 'aorta');
  s += box('lungs', 'n' + (lungOK ? '' : ' w'), 'Lungs', lungOK ? 'get blue blood ✓' : 'get red blood ✗', !lungOK) + box('body', 'n' + (bodyOK ? '' : ' w'), 'Body', bodyOK ? 'gets red blood ✓' : 'gets blue blood ✗', !bodyOK);
  const par = o.av !== o.va, rows = [['Atrium → ventricle', o.av === 'c' ? 'Concordant' : 'Discordant', o.av === 'c'], ['Ventricle → artery', o.va === 'c' ? 'Concordant' : 'Discordant', o.va === 'c'], ['Circulation', par ? 'Two parallel loops' : 'In series', !par], ['At birth', par ? 'Blue unless blood mixes' : sysRV ? 'Pink, RV pumps to body' : 'Pink', !par && !sysRV]];
  return { svg: s, rows: rows.map(r => `<div class="trow"><span>${r[0]}</span><span class="tchip${r[2] ? '' : ' bad'}">${r[1]}</span></div>`).join(''), note: o.note };
}
function tgDraw() {
  const r = tgSvg(TG.m);
  $('#tgw').innerHTML = r.svg; $('#tgread').innerHTML = r.rows; $('#tgnote').textContent = r.note;
  document.querySelectorAll('#tgseg button').forEach(b => b.classList.toggle('on', b.dataset.m === TG.m));
}
function renderTGA() {
  const eight = sw => `<path class="lp" stroke="#4d8dff" d="M60 75C100 45 100 15 60 15"/><path class="lp" stroke="#ff6b6b" d="M60 15C20 15 20 45 60 75"/><path class="lp" stroke="#ff6b6b" d="M60 75C100 105 100 135 60 135"/><path class="lp" stroke="#4d8dff" d="M60 135C20 135 20 105 60 75"/>${sw ? '<circle cx="60" cy="75" r="15" fill="none" stroke="#ffcf4a" stroke-width="2.5" stroke-dasharray="4 4"/>' : ''}`;
  const circles = `<circle cx="60" cy="42" r="28" fill="none" stroke="#ff6b6b" stroke-width="6"/><circle cx="60" cy="108" r="28" fill="none" stroke="#4d8dff" stroke-width="6"/><path d="M60 72V78" stroke="#ffcf4a" stroke-width="3"/>`;
  const E = [['Normal', 'one figure 8', eight(false)], ['d-TGA', 'two separate circles', circles], ['ccTGA', 'same 8, two swaps', eight(true)]];
  const det = (dot, t, body) => `<details class="tdet"><summary><span class="tdot" style="background:${dot}"></span>${t}</summary>${body}</details>`;
  $('#tga').innerHTML = `
  <section class="hero"><h1>Transposition: <em>one swap or two</em></h1><p class="lead">Switch between the three hearts and follow the blood through each connection.</p></section>
  <div class="card"><div class="seg" id="tgseg"><button data-m="normal">Normal</button><button data-m="d">d-TGA</button><button data-m="cc">ccTGA (L-TGA)</button></div>
   <div class="tgh"><div><svg class="tw" id="tgw" viewBox="0 0 360 470" role="img" aria-label="Wiring chart of atria, ventricles and great arteries"></svg>
    <div class="tkey"><span><i></i>concordant</span><span><i class="d"></i>discordant</span><span style="color:#4d8dff">blue = deoxygenated</span><span style="color:#ff6b6b">red = oxygenated</span></div></div>
    <div><p class="tnote" id="tgnote"></p><div id="tgread" style="border-top:2px solid var(--tx)"></div>
     ${det('var(--cy)', 'Wiring view vs real anatomy', '<ul><li>d-TGA: the ventricles are in their normal places (d-loop). The aorta sits anterior and to the right of the PA.</li><li>ccTGA: the ventricles have swapped sides (L-loop), so the morphological RV is on the left. The aorta sits anterior and to the left.</li><li>Either way, the two arteries run parallel instead of crossing.</li></ul>')}
     ${det('var(--cy)', 'What “d” and “L” mean', '<p>Dextro (right) and levo (left), the direction the embryonic heart tube loops. They describe position, not physiology. That is why many cardiologists simply say TGA and ccTGA.</p>')}
     <div class="badges" style="margin-top:12px"><button class="lnk" data-les="dtga">d-TGA on the scanner →</button><button class="lnk" data-les="cctga">ccTGA on the scanner →</button><button class="lnk" data-les="dorv">DORV / Taussig-Bing →</button></div></div></div></div>
  <div class="card"><h2>Remember it as a figure 8</h2><p class="dim" style="margin-top:-6px">The heart sits at the waist of each 8.</p><div class="t8">${E.map(e => `<figure><svg viewBox="0 0 120 150" role="img" aria-label="${e[0]}: ${e[1]}">${e[2]}</svg><figcaption><b>${e[0]}</b><small>${e[1]}</small></figcaption></figure>`).join('')}</div></div>
  <div class="grid2">
   <div class="card"><h2>d-TGA: three subtypes</h2><p class="dim">What decides the baby's course is how much the two loops can mix.</p>
    <div class="tsplit" aria-hidden="true"><div style="flex:55;background:#2f6bd6">Intact septum</div><div style="flex:35;background:#7a5bd0">With VSD</div><div style="flex:10;background:#d24b4b"></div></div>
    <p class="small dim">Rough share: about half, about a third, about 1 in 10</p>
    ${det('#2f6bd6', 'Intact ventricular septum', '<ul><li>Mixing only at the PFO and the duct, so it is the most urgent type</li><li>Blue within hours of birth</li><li>PGE1, often a balloon atrial septostomy (Rashkind)</li><li>Arterial switch (Jatene) in the first 2–3 weeks, before the LV weakens</li></ul>')}
    ${det('#7a5bd0', 'With VSD', '<ul><li>Mixing is better, so the baby is less blue</li><li>Risks: heart failure and early pulmonary vascular disease</li><li>Arterial switch with VSD closure, still done early</li></ul>')}
    ${det('#d24b4b', 'With VSD and LVOT obstruction', '<ul><li>Pulmonary stenosis under the PA, so it behaves more like Fallot</li><li>Repair with Rastelli, REV or Nikaidoh rather than a simple switch</li></ul>')}</div>
   <div class="card"><h2>ccTGA: what comes with it</h2><p class="dim">The route is normal. These are what cause trouble later.</p>
    ${det('var(--amb)', 'Heart block', '<p>The AV node and bundle are displaced and fragile. Complete heart block can appear at any age, even before birth.</p>')}
    ${det('var(--amb)', 'Leaky tricuspid valve', '<p>The tricuspid valve stays with the RV, so it sits on the high-pressure systemic side. It is often Ebstein-like and leaks.</p>')}
    ${det('var(--amb)', 'VSD and pulmonary stenosis', '<p>Most patients have a VSD, pulmonary stenosis, or both. These decide whether the baby is blue or in failure.</p>')}
    ${det('var(--amb)', 'Tiring systemic RV', '<p>A ventricle built for low pressure pumps to the whole body for life. Failure often shows up in adult life.</p>')}</div></div>
  <div class="card"><h2>On the anomaly scan</h2><p class="dim">The 4-chamber view is what tells the two apart.</p><div class="fscroll"><table class="tbl ftbl"><tr><th>View</th><th>d-TGA</th><th>ccTGA</th></tr>
   <tr><td>4-chamber</td><td>Looks normal, which is why it is missed</td><td>Abnormal: moderator band and the more apical AV valve sit in the left-sided ventricle</td></tr>
   <tr><td>Outflows</td><td>Run parallel. The vessel from the LV dives back and branches, so it is the PA</td><td>Run parallel. The aorta is anterior and to the left</td></tr>
   <tr><td>3-vessel trachea</td><td>Often only two vessels (aorta and SVC), the “I” sign</td><td>Abnormal vessel arrangement</td></tr>
   <tr><td>Watch for</td><td>A small or flap-restricted foramen ovale, or a restrictive duct. Deliver where a septostomy can be done (LOC 3–4)</td><td>Fetal heart block, tricuspid regurgitation, VSD and PS. Isolated with normal rhythm: LOC 1</td></tr></table></div></div>`;
  $('#tgseg').onclick = e => { const b = e.target.closest('button'); if (b) { TG.m = b.dataset.m; tgDraw(); } };
  tgDraw();
}

/* --- shell --- */
function renderDeliver() {
  const sec = $('#deliver'); let f = sec.querySelector('iframe');
  const want = state.dlv ? '#' + state.dlv : '';
  if (!f) {
    sec.innerHTML = '<iframe src="deliver.html' + want + '" title="Where to Deliver" style="display:block;width:100%;height:1200px;border:0;background:#0a0c0f"></iframe>';
    f = sec.querySelector('iframe');
    f.addEventListener('load', () => { try { const d = f.contentDocument; const fit = () => { f.style.height = Math.ceil(d.body.getBoundingClientRect().height) + 'px'; }; new ResizeObserver(fit).observe(d.body); fit(); } catch (e) { f.style.height = '85vh'; } });
  } else if (state.dlv) { try { f.contentWindow.location.hash = state.dlv; } catch (e) {} }
  state.dlv = null;
}
window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || !e.data.wtd) return;
  if (e.data.wtd === 'top') { const y = $('#deliver').getBoundingClientRect().top + scrollY - 60; if (scrollY > y) window.scrollTo(0, Math.max(0, y)); }
  if (e.data.wtd === 'les' && L_BY[e.data.id]) { location.hash = 'l-' + e.data.id; }
});
document.addEventListener('click', e => { const d = e.target.closest('[data-dlv]'); if (d) { e.preventDefault(); state.dlv = d.dataset.dlv; location.hash = 'deliver'; show('deliver'); window.scrollTo(0, 0); } });
const TABS = { city: renderCity, nutshell: renderNutshell, roads: renderRoads, atlas: renderAtlas, deliver: renderDeliver, tga: renderTGA, lessons: renderLessons, scan: renderScan, quiz: renderQuiz };
function show(tab) {
  if (tab !== 'lessons' && LX.clean) { LX.clean(); LX.clean = null; }
  state.tab = tab;
  document.querySelectorAll('main > section.page').forEach(s => s.hidden = s.id !== tab);
  document.querySelectorAll('nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  TABS[tab]();
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-les]'); if (c) { e.preventDefault(); openLes(c.dataset.les); return; }
  const t2 = e.target.closest('[data-tab2]'); if (t2) { location.hash = t2.dataset.tab2; show(t2.dataset.tab2); window.scrollTo(0, 0); return; }
  const t = e.target.closest('nav [data-tab]'); if (t) { location.hash = t.dataset.tab; show(t.dataset.tab); window.scrollTo(0, 0); }
});
function route() {
  const h = location.hash.slice(1);
  if (h.startsWith('l-') && L_BY[h.slice(2)]) { const l = L_BY[h.slice(2)]; if (state.les !== l.id) { state.les = l.id; state.mode = 'f'; state.view = l.key || 'fcv'; } show('atlas'); }
  else if (h.startsWith('d-')) { state.dlv = h.slice(2); show('deliver'); }
  else if (TABS[h]) show(h); else show('city');
}
window.addEventListener('hashchange', route);
route();
