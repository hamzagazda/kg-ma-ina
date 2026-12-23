/* ==========================================================================
   tools.js — pribor za crtanje na papiru: šestar, lenjir, trokut, uglomjer, olovka.
   Animacija jednog koraka se računa iz step.plan (sources.js) i step.prim, pa pribor
   uvijek pokazuje baš onu mjeru i onu liniju koje piše u tekstu "odakle je uzeto".
   ========================================================================== */

window.KGTools = (function () {
  const G = window.KGGeom;
  const { add2: add, sub2: sub, scale2: mul, norm2: norm, perp2: perp, dist2: dist } = G;
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) * (2 - 2 * t) / 2);
  const pts = l => l.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

  // Tačka na primitivu za napredak t (isti smjer u kojem SVG crta konturu)
  function along(p, t) {
    if (p.type === 'line') return lerp({ x: p.x1, y: p.y1 }, { x: p.x2, y: p.y2 }, t);
    if (p.type === 'arc') {
      const C = { x: p.cx, y: p.cy }, a = Math.atan2(p.y1 - p.cy, p.x1 - p.cx);
      let d = Math.atan2(p.y2 - p.cy, p.x2 - p.cx) - a;
      if (p.sweep && d < 0) d += 2 * Math.PI;
      if (!p.sweep && d > 0) d -= 2 * Math.PI;
      return add(C, { x: p.r * Math.cos(a + d * t), y: p.r * Math.sin(a + d * t) });
    }
    if (p.type === 'circle') return { x: p.cx + p.r * Math.cos(2 * Math.PI * t), y: p.cy + p.r * Math.sin(2 * Math.PI * t) };
    if (p.type === 'ellipse') return add({ x: p.cx, y: p.cy }, G.rotate2({ x: p.rx * Math.cos(2 * Math.PI * t), y: p.ry * Math.sin(2 * Math.PI * t) }, { x: 0, y: 0 }, G.deg2rad(p.rotDeg || 0)));
    if (p.type === 'path') {
      const l = p.closed ? p.pts.concat(p.pts[0]) : p.pts, len = l.slice(1).map((q, i) => dist(l[i], q));
      let s = t * len.reduce((a, b) => a + b, 0);
      for (let i = 0; i < len.length; i++) { if (s <= len[i]) return lerp(l[i], l[i + 1], len[i] ? s / len[i] : 0); s -= len[i]; }
      return l[l.length - 1];
    }
    return { x: p.x, y: p.y };
  }

  function create(layer, el) {
    const group = (cls, op = 1) => el('g', { class: cls, opacity: op }, layer);

    function badge(g, p, text, bg = '#0f172a', fg = '#fde68a') {
      const w = text.length * 1.95 + 4.2;
      el('rect', { x: p.x - w / 2, y: p.y - 2.7, width: w, height: 5.4, rx: 1.8, fill: bg, stroke: '#fff', 'stroke-width': 0.4 }, g);
      el('text', { x: p.x, y: p.y + 1.1, fill: fg, 'font-size': 2.9, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'ui-monospace, monospace' }, g).textContent = text;
    }

    function pencil(at, dir = { x: 0.45, y: -0.9 }) {
      const g = group('tool-pencil'), u = norm(dir), n = perp(u), q = (a, b) => add(at, add(mul(u, a), mul(n, b)));
      el('polygon', { points: pts([q(0, 0), q(5, 1.5), q(5, -1.5)]), fill: '#f5d0a9', stroke: '#92400e', 'stroke-width': 0.2 }, g);
      el('polygon', { points: pts([q(0, 0), q(1.6, 0.5), q(1.6, -0.5)]), fill: '#1e293b' }, g);
      el('polygon', { points: pts([q(5, 1.5), q(27, 1.5), q(27, -1.5), q(5, -1.5)]), fill: '#f59e0b', stroke: '#b45309', 'stroke-width': 0.25 }, g);
      el('polygon', { points: pts([q(27, 1.5), q(30, 1.5), q(30, -1.5), q(27, -1.5)]), fill: '#fda4af', stroke: '#be123c', 'stroke-width': 0.2 }, g);
    }

    // Šestar: igla u C, grafit u T; krakovi stalne dužine, pa se otvor stvarno vidi
    function compass(C, T, label) {
      const d = dist(C, T), g = group('tool-compass'), leg = Math.max(46, d * 0.56);
      const u = d > 0.01 ? norm(sub(T, C)) : { x: 1, y: 0 };
      let n = perp(u);
      if (n.y > 0) n = mul(n, -1);
      const hinge = add(add(C, mul(u, d / 2)), mul(n, Math.sqrt(Math.max(1, leg * leg - d * d / 4))));
      const top = add(hinge, mul(n, 9));
      const line = (a, b, c, w) => el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' }, g);
      const tip = P => lerp(P, hinge, 6 / leg);
      line(tip(C), hinge, '#475569', 2.6); line(tip(C), hinge, '#cbd5e1', 1.3);
      line(tip(T), hinge, '#475569', 2.6); line(tip(T), hinge, '#e2e8f0', 1.3);
      line(C, tip(C), '#0f172a', 0.6); line(T, tip(T), '#e11d48', 1.1);
      line(hinge, top, '#0f172a', 2.4);
      el('circle', { cx: hinge.x, cy: hinge.y, r: 3, fill: '#f8fafc', stroke: '#0f172a', 'stroke-width': 0.8 }, g);
      el('circle', { cx: C.x, cy: C.y, r: 1.4, fill: 'none', stroke: '#0f172a', 'stroke-width': 0.45 }, g);
      if (label) badge(g, add(top, mul(n, 5)), label);
    }

    // Lenjir: ivica od A u smjeru u, nula je u A; side = strana na kojoj leži tijelo lenjira
    function ruler(A, u, side, len, mark) {
      const g = group('tool-ruler', 0.9), n = mul(perp(u), side), q = (s, h) => add(A, add(mul(u, s), mul(n, h))), L = Math.max(60, len + 15);
      el('polygon', { points: pts([q(-6, 0), q(L, 0), q(L, 13), q(-6, 13)]), fill: 'rgba(125,211,252,0.34)', stroke: '#0284c7', 'stroke-width': 0.4 }, g);
      let d = '';
      for (let s = 0; s <= L - 2; s++) { const a = q(s, 0), b = q(s, s % 10 === 0 ? 4 : s % 5 === 0 ? 3 : 1.8); d += `M${a.x.toFixed(2)},${a.y.toFixed(2)}L${b.x.toFixed(2)},${b.y.toFixed(2)}`; }
      el('path', { d, stroke: '#075985', 'stroke-width': 0.18, fill: 'none' }, g);
      let deg = G.rad2deg(Math.atan2(u.y, u.x));
      if (Math.abs(deg) > 90) deg += 180;
      for (let s = 0; s <= L - 4; s += 10) { const c = q(s, 7); el('text', { x: c.x, y: c.y, transform: `rotate(${deg} ${c.x} ${c.y})`, 'font-size': 2.6, fill: '#075985', 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-family': 'ui-monospace, monospace' }, g).textContent = s / 10; }
      if (mark !== undefined) {
        const a = q(mark, -1.5), b = q(mark, 9);
        el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#e11d48', 'stroke-width': 0.6 }, g);
        badge(g, q(mark, 17), `${G.fmt(mark)} mm`);
      }
    }

    // Trokut sa pravim uglom u A, katete duž u i v
    function setSquare(A, u, v, a, b) {
      const g = group('tool-square', 0.92), q = (s, t) => add(A, add(mul(u, s), mul(v, t)));
      const k = 0.2, r = 1 - k - k * 0.9 - 0.18;
      el('path', { d: `M${pts([q(0, 0)])}L${pts([q(a, 0)])}L${pts([q(0, b)])}ZM${pts([q(a * k, b * k)])}L${pts([q(a * k, b * (k + r * 0.75))])}L${pts([q(a * (k + r * 0.75), b * k)])}Z`, fill: 'rgba(134,239,172,0.4)', 'fill-rule': 'evenodd', stroke: '#15803d', 'stroke-width': 0.45 }, g);
      el('path', { d: `M${pts([q(4, 0)])}L${pts([q(4, 4)])}L${pts([q(0, 4)])}`, fill: 'none', stroke: '#15803d', 'stroke-width': 0.5 }, g);
    }

    function protractor(A, u, to, deg) {
      const g = group('tool-protractor', 0.92), a0 = Math.atan2(u.y, u.x), s = G.cross2(u, to) >= 0 ? 1 : -1, at = (r, t) => add(A, { x: r * Math.cos(a0 + s * t), y: r * Math.sin(a0 + s * t) });
      const R = 32, e = at(R, Math.PI), b = at(R, 0);
      el('path', { d: `M${pts([b])}A${R} ${R} 0 0 ${s > 0 ? 1 : 0} ${pts([e])}Z`, fill: 'rgba(196,181,253,0.32)', stroke: '#6d28d9', 'stroke-width': 0.4 }, g);
      let d = '';
      for (let i = 0; i <= 180; i += 5) { const t = G.deg2rad(i); d += `M${pts([at(R, t)])}L${pts([at(R - (i % 30 ? 2 : 4), t)])}`; }
      el('path', { d, stroke: '#5b21b6', 'stroke-width': 0.25 }, g);
      const t = G.deg2rad(deg), m = at(R - 9, t / 2);
      el('path', { d: `M${pts([at(14, 0)])}A14 14 0 0 ${s > 0 ? 1 : 0} ${pts([at(14, t)])}`, fill: 'none', stroke: '#e11d48', 'stroke-width': 0.6 }, g);
      badge(g, m, `${G.fmt(deg)}°`);
    }

    // Duž sa koje se uzima mjera
    function source(m) {
      const g = group('tool-measure'), n = perp(norm(sub(m.b, m.a)));
      el('line', { x1: m.a.x, y1: m.a.y, x2: m.b.x, y2: m.b.y, stroke: '#f59e0b', 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: 0.85 }, g);
      [m.a, m.b].forEach(p => { const a = add(p, mul(n, 2)), b = sub(p, mul(n, 2)); el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#b45309', 'stroke-width': 0.6 }, g); });
    }

    /* Scene jednog koraka: [{ ms, draw(t) }]. draw crta pribor, a vraća koliko je
       primitiva već nacrtano (0–1); poslije zadnje scene je sve nacrtano. */
    function scenes(step) {
      const p = step.prim, pl = step.plan || {}, m = pl.measure, md = (step.guide && step.guide.measure) || {}, out = [];
      const add_ = (ms, draw) => out.push({ ms, draw });
      const open = () => {                         // otvori šestar na mjeri koja se uzima
        const d = dist(m.a, m.b);
        add_(650, t => { source(m); compass(m.a, lerp(m.a, m.b, 0.15 + 0.85 * t), `uzmi ${G.fmt(d * (0.15 + 0.85 * t))} mm`); return 0; });
      };
      const carry = (C, T) => {                    // prenesi otvor na odredište
        const d = dist(C, T), from = norm(sub(m.b, m.a)), a0 = Math.atan2(from.y, from.x);
        let da = Math.atan2(T.y - C.y, T.x - C.x) - a0;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (dist(m.a, C) + Math.abs(da) * d > 1) add_(700, t => { source(m); const c = lerp(m.a, C, t), a = a0 + da * t; compass(c, add(c, { x: d * Math.cos(a), y: d * Math.sin(a) }), `${G.fmt(d)} mm`); return 0; });
      };

      if (p.type === 'arc' || p.type === 'circle') {
        const C = { x: p.cx, y: p.cy }, s = along(p, 0), lab = `r = ${G.fmt(p.r)} mm`;
        if (m && dist(m.a, m.b) > 0.5) { open(); if (Math.abs(dist(m.a, m.b) - p.r) < 0.01) carry(C, s); }
        else add_(500, t => { compass(C, lerp(C, s, t), lab); return 0; });
        add_(p.type === 'circle' ? 1500 : 1000, t => { if (m) source(m); compass(C, along(p, t), lab); return t; });
        return out;
      }
      if (p.type === 'ellipse' || p.type === 'path') {
        add_(1600, t => { pencil(along(p, t)); return t; });
        return out;
      }
      if (p.type === 'point') {
        const P = { x: p.x, y: p.y }, B = md.destA;
        if (m && B && dist(m.a, m.b) > 0.5) {
          const whole = Math.abs(dist(m.a, m.b) - dist(B, P)) < 0.01;
          if (whole) {
            open(); carry(B, P);
            add_(450, t => { source(m); const u = sub(P, B), a = (t - 0.5) * 0.3; compass(B, add(B, G.rotate2(u, { x: 0, y: 0 }, a)), `${G.fmt(dist(B, P))} mm`); return t > 0.5 ? 1 : 0; });
          } else {                                 // dio dužine: mjeri se lenjirom
            const u = norm(sub(m.b, m.a)), L = dist(m.a, m.b);
            add_(700, t => { source(m); ruler(add(m.a, mul(perp(u), 18 * (1 - t))), u, 1, L, L); return 0; });
            const v = norm(sub(P, B));
            add_(800, t => { ruler(B, v, 1, dist(B, P), dist(B, P)); pencil(add(P, { x: 12 * (1 - t), y: -14 * (1 - t) })); return t > 0.9 ? 1 : 0; });
          }
        } else if (B && dist(B, P) > 0.5) {        // zadana mjera: lenjir sa nulom u polaznoj tački
          const v = norm(sub(P, B)), L = dist(B, P);
          add_(550, t => { ruler(add(B, mul(perp(v), 18 * (1 - t))), v, 1, L); return 0; });
          add_(750, t => { ruler(B, v, 1, L, L * t); pencil(add(B, mul(v, L * t))); return t > 0.95 ? 1 : 0; });
        } else add_(420, t => { pencil(add(P, { x: 14 * (1 - t), y: -18 * (1 - t) })); return t > 0.8 ? 1 : 0; });
        return out;
      }

      // Linija
      const A = { x: p.x1, y: p.y1 }, Z = { x: p.x2, y: p.y2 }, len = dist(A, Z), u = norm(sub(Z, A)), ref = pl.ref;
      const drawMs = Math.min(1300, 450 + len * 6);
      if (m && dist(m.a, m.b) > 0.5 && md.destA && md.destB) {
        open();
        if (Math.abs(dist(m.a, m.b) - dist(md.destA, md.destB)) < 0.01) carry(md.destA, md.destB);
      }
      const zero = md.given && md.destA ? (dist(md.destA, A) < 0.01 ? 0 : null) : null;
      if (ref && ref.rel === 'ang') {
        const arm = norm(sub(ref.b, ref.a)), V = ref.a, far = dist(V, A) > dist(V, Z) ? A : Z, to = norm(sub(far, V));
        const small = Math.abs(G.dot2(arm, to) - Math.cos(G.deg2rad(ref.deg))) < 1e-3 ? arm : mul(arm, -1);
        add_(600, t => { protractor(add(V, { x: 0, y: 14 * (1 - t) }), small, to, Math.abs(ref.deg) % 180 * t); return 0; });
        add_(drawMs, t => { protractor(V, small, to, Math.abs(ref.deg) % 180); ruler(A, u, 1, len); pencil(along(p, t)); return t; });
      } else if (ref) {
        const r = norm(sub(ref.b, ref.a)), F = G.footOnLine2(A, ref.a, ref.b);
        if (ref.rel === 'perp') {
          // Lenjir uz osnovnu liniju, trokut klizi po njemu do tačke
          const X = G.intersectLines2(A, Z, ref.a, ref.b) || F, mid = lerp(A, Z, 0.5), v = G.dot2(sub(mid, X), u) >= 0 ? u : mul(u, -1);
          const reach = Math.max(G.dot2(sub(A, X), v), G.dot2(sub(Z, X), v)), near = reach <= 150, O = near ? X : (G.dot2(sub(A, X), v) < G.dot2(sub(Z, X), v) ? A : Z);
          const b = Math.min(150, Math.max(45, (near ? reach : len) + 8)), a = Math.min(b, 70), side = G.dot2(perp(r), v) > 0 ? -1 : 1;
          const base = o => ruler(add(o, mul(r, -35)), r, side, 95);
          add_(800, t => { base(O); setSquare(add(O, mul(r, 38 * (1 - t))), r, v, a, b); return 0; });
          add_(drawMs, t => { base(O); setSquare(O, r, v, a, b); pencil(along(p, t)); return t; });
        } else {
          // Trokut krene sa osnovne linije i klizi uz lenjir do tačke
          const shift = sub(A, F), n = dist(A, F) > 0.01 ? norm(shift) : perp(u), b = Math.min(150, Math.max(45, len + 6)), back = mul(n, -1);
          const rl = () => ruler(add(add(A, mul(u, -0.2)), mul(n, 20)), back, G.dot2(perp(back), u) > 0 ? -1 : 1, Math.min(170, dist(A, F) + 60));
          add_(900, t => { rl(); setSquare(add(F, mul(shift, t)), back, u, Math.min(55, b * 0.7), b); return 0; });
          add_(drawMs, t => { rl(); setSquare(A, back, u, Math.min(55, b * 0.7), b); pencil(along(p, t)); return t; });
        }
      } else {
        add_(550, t => { ruler(add(A, mul(perp(u), 18 * (1 - t))), u, 1, len); return 0; });
        add_(drawMs, t => { ruler(A, u, 1, len, zero === 0 ? len * t : undefined); pencil(along(p, t)); return t; });
      }
      return out;
    }

    let raf = 0;
    const clear = () => { layer.innerHTML = ''; };
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    // Pusti korak; onDraw(t) otkriva primitiv, onDone kad je gotovo
    function play(step, speed, onDraw, onDone) {
      stop();
      const list = scenes(step), t0 = performance.now(), ends = [];
      list.reduce((s, q, i) => (ends[i] = s + q.ms / speed), 0);
      const frame = now => {
        const dt = now - t0, i = ends.findIndex(e => dt < e);
        clear();
        if (i < 0) { list[list.length - 1].draw(1); onDraw(1); raf = 0; onDone(); return; }
        const start = i ? ends[i - 1] : 0;
        onDraw(list[i].draw(ease((dt - start) / (ends[i] - start))));
        raf = requestAnimationFrame(frame);
      };
      frame(t0);
    }
    // Bez animacije: pribor u završnom položaju
    function still(step) { stop(); clear(); const l = scenes(step); if (l.length) l[l.length - 1].draw(1); }

    return { play, still, stop, clear: () => { stop(); clear(); }, isPlaying: () => raf !== 0 };
  }

  return { create, along };
})();
