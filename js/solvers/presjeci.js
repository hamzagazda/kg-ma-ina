/* ==========================================================================
   presjeci.js — VI grafički rad (6.1–6.24): presjeci prizme, piramide, stošca i
   valjka ravninom, tangenta, prava veličina, mreža, tlocrt i bokocrt iz nacrta.
   ========================================================================== */

window.KGSolverPresjeci = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const gd = M.guide;
  const EPS = M.EPS;
  const ALPHA = 'ABCDEFGHIJKLMN';
  const VIEW = { H: { x: 0, y: 0, z: 1 }, F: { x: 0, y: 1, z: 0 } };
  const inf = v => (v === null || v === undefined ? Infinity : v);

  function begin(task) {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy), sb = SB.create(monge);
    sb.addMongeAxes(95, 165, 115, 115);
    return { monge, sb, sp: task.spec, given: { points: {} } };
  }
  const plane = sp => ({ ex: inf(sp.planeE.ex), ey: inf(sp.planeE.ey), ez: inf(sp.planeE.ez) });

  // ---- Osnova ----
  // Zadane tačke, ili pravilan mnogougao iz stranice CD / središta i vrha / središta i poluprečnika
  function plotBase(c) {
    const { sb, monge, sp, given } = c, ph = 'Osnova u H';
    if (sp.base) {
      sp.base.forEach((P, i) => { given.points[ALPHA[i]] = P; sb.addMongePoint(ph, ALPHA[i], P); });
      return sp.base;
    }
    const n = sp.nSides, circ = (S, R, a0, st) => [...Array(n).keys()].map(i => ({ x: S.x + R * Math.cos(a0 + i * st), y: S.y + R * Math.sin(a0 + i * st), z: 0 }));
    const step = 2 * Math.PI / n, lab = i => `${ALPHA[i]}'`;
    let base, S;
    if (sp.edgeCD) {
      const [C, D] = sp.edgeCD;
      Object.assign(given.points, { C, D });
      ['C', 'D'].forEach((k, i) => sb.addMongePoint(ph, k, sp.edgeCD[i]));
      const u = G.norm3(G.sub3(D, C)), a = G.dist3(C, D), mid = G.scale3(G.add3(C, D), 0.5);
      let v = { x: -u.y, y: u.x, z: 0 };
      if (v.x < 0) v = G.scale3(v, -1);                       // osnova je desno od stranice CD (Slika 6.6)
      S = G.add3(mid, G.scale3(v, a / (2 * Math.tan(step / 2))));
      const aC = Math.atan2(C.y - S.y, C.x - S.x), aD = Math.atan2(D.y - S.y, D.x - S.x), dir = Math.sin(aD - aC) > 0 ? 1 : -1;
      base = circ(S, G.dist3(S, C), aC - 2 * dir * step, dir * step);
      const order = [2, 3, 4, 0, 1].slice(0, n), pts = order.map(i => monge.H(base[i]));
      M.emitCenterFromSide(sb, ph, monge.H(S), "S'", pts, i => lab(order[i]));
      M.emitCircleThrough(sb, ph, monge.H(S), "S'", pts[0], "C'");
      M.emitVerticesOnCircle(sb, ph, monge.H(S), "S'", pts, i => lab(order[i]));
    } else {
      S = sp.S;
      given.points.S = S;
      sb.addMongePoint(ph, 'S', S);
      const C = monge.H(S);
      if (sp.A) {
        given.points.A = sp.A;
        sb.addMongePoint(ph, 'A', sp.A);
        base = circ(S, G.dist3(S, sp.A), Math.atan2(sp.A.y - S.y, sp.A.x - S.x), step);
        M.emitCircleThrough(sb, ph, C, "S'", monge.H(sp.A), "A'");
        M.emitVerticesOnCircle(sb, ph, C, "S'", base.map(monge.H), lab);
      } else {
        given.r = sp.r;
        base = circ(S, sp.r, G.deg2rad(sp.startDeg), G.deg2rad(sp.stepDeg));
        sb.addCircle(ph, `Kružnica oko S', r = ${sp.r} mm`, `Zadani poluprečnik.`, C, sp.r, 'circle', '', { measure: { given: 'r', destA: C } });
        // Glavna dijagonala je paralelna sa osom x ili okomita na nju
        const k = base.findIndex(P => Math.abs(P.x - S.x) < 1e-9 || Math.abs(P.y - S.y) < 1e-9), o = k + n / 2;
        const vert = Math.abs(base[k].x - S.x) < 1e-9;
        sb.addLine(ph, `Kroz S' prečnik ${vert ? 'okomit na osu x' : 'paralelan sa osom x'} → ${lab(k)} i ${lab(o)}`, `Položaj osnove prema slici u zbirci.`, monge.H(base[k]), monge.H(base[o]), 'construction', '', Object.assign(vert ? gd.perpX(monge, C.x) : gd.parX(monge), { from: C }));
        [k, o].forEach(i => sb.addPoint(ph, `Označi ${lab(i)}`, `Presjek prečnika i kružnice.`, monge.H(base[i]), lab(i)));
        const order = [...Array(n).keys()].map(i => (k + i) % n);
        M.emitVerticesOnCircle(sb, ph, C, "S'", order.map(i => monge.H(base[i])), i => lab(order[i]));
      }
    }
    base.forEach((P, i) => {
      if (sb.isMarked(monge.F(P), `${ALPHA[i]}''`)) return;
      sb.addLine(ph, `Vertikala iz ${lab(i)} do ose x`, `Osnova leži u H.`, monge.H(P), monge.F(P), 'construction', '', gd.perpX(monge, monge.F(P).x));
      sb.addPoint(ph, `Označi ${ALPHA[i]}''`, `Na osi x.`, monge.F(P), `${ALPHA[i]}''`);
    });
    return base;
  }

  // ---- Presječna ravnina: odsječci, ili "a i α sa slike" ----
  function plotPlane(c) {
    const { sb, monge, sp, given } = c, l = sp.planeName || 'E';
    if (!sp.planePerp) {
      given.planeE = plane(sp);
      return M.drawPlaneTraces(sb, monge, given.planeE, l);
    }
    // T ⊥ F (ili ⊥ H): na osi x je Tx na udaljenosti a od S'', a trag je pod uglom α
    Object.assign(given, { a: sp.a, alpha: sp.alpha });
    const ph = `Presječna ravnina ${l} ⊥ ${sp.planePerp}`, tx = sp.S.x + sp.a, X = monge.X(tx), Sx = monge.X(sp.S.x), isF = sp.planePerp === 'F', rad = G.deg2rad(sp.alpha);
    sb.addPoint(ph, `Od S'' po osi x nanesi a = ${sp.a} mm → ${l}x`, `Kota sa slike.`, X, `${l}x`, 'point', { tool: 'ruler', measure: { given: 'a', destA: Sx, destB: X } });
    const name = isF ? `${l.toLowerCase()}F''` : `${l.toLowerCase()}H'`, other = isF ? `${l.toLowerCase()}H'` : `${l.toLowerCase()}F''`;
    const u = { x: -Math.cos(rad), y: (isF ? -1 : 1) * Math.sin(rad) }, e = G.add2(X, G.scale2(u, isF ? 100 : 95));
    sb.addLine(ph, `Kroz ${l}x pod α = ${sp.alpha}° → trag ${name}`, `Ugao prema osi x, kota sa slike.`, X, e, 'trace', name, { tool: 'setsquare', angleTo: { deg: sp.alpha, name: `zadano: α = ${sp.alpha}°` } });
    const e2 = { x: X.x, y: X.y + (isF ? 90 : -90) };
    sb.addLine(ph, `Kroz ${l}x okomica na osu x → trag ${other}`, `Ravnina je okomita na ${sp.planePerp}.`, X, e2, 'trace', other, gd.perpX(monge, X.x));
    const t = Math.tan(rad), E = isF ? { ex: tx, ey: Infinity, ez: tx * t } : { ex: tx, ey: tx * t, ez: Infinity };
    return M.makeTraces(E, M.planeEqFromE(E), l, isF ? { fA: X, fB: e, hA: X, hB: e2, hasH: true, hasF: true, pEx: X } : { hA: X, hB: e, fA: X, fB: e2, hasH: true, hasF: true, pEx: X });
  }

  // ---- Presječni lik ----
  const joinViews = (c, sec) => [["'", c.monge.H, 'H'], ["''", c.monge.F, 'F']].forEach(([m, f, w]) => sec.forEach((P, i) => {
    const j = (i + 1) % sec.length;
    if (G.dist2(f(P), f(sec[j])) > EPS) c.sb.addLine(`Presječni lik u ${w}`, `Spoji ${i + 1}${m} i ${j + 1}${m}`, `Debelom linijom.`, f(P), f(sec[j]), 'visible', '', gd.ruler);
  }));

  function sideView(c, sec) {
    const ph = 'Bokocrt presjeka', p = sec.map((P, i) => M.profilePoint(c.sb, c.monge, ph, `${i + 1}`, P));
    p.forEach((q, i) => { const j = (i + 1) % p.length; if (G.dist2(q, p[j]) > EPS) c.sb.addLine(ph, `Spoji ${i + 1}''' i ${j + 1}'''`, `Treća projekcija presjeka.`, q, p[j], 'visible', '', gd.ruler); });
  }

  function trueSection(c, sec, traces) {
    const ph = 'Prava veličina presjeka', shape = M.trueShape(c.monge, traces);
    if (shape.flat) return;
    sec.forEach((P, i) => M.emitObaranjePoint(c.sb, c.monge, ph, `${i + 1}`, P, traces, shape.dir));
    sec.forEach((P, i) => { const j = (i + 1) % sec.length; c.sb.addLine(ph, `Spoji (${i + 1}) i (${j + 1})`, `Stranica presjeka u pravoj veličini.`, shape.pt(P), shape.pt(sec[j]), 'visible', '', gd.ruler); });
  }

  /* Slobodno mjesto za mrežu: probaj položaje i zakretanja, odbaci one koji prelaze preko crteža,
     i uzmi onaj sa kojim cijeli zadatak zauzima najmanje papira. shape(O, rot) → tačke mreže. */
  function findSpot(c, shape, rots) {
    const { sb, monge } = c, drawn = [], b = SB.computeStepsBBox(sb.steps, true);
    const seg = (p, q) => { const n = Math.max(1, Math.ceil(G.dist2(p, q) / 4)); for (let i = 0; i <= n; i++) drawn.push(G.add2(p, G.scale2(G.sub2(q, p), i / n))); };
    sb.steps.forEach(({ prim: p, ignoreInBBox }) => {
      if (ignoreInBBox) return;
      if (p.type === 'line') seg({ x: p.x1, y: p.y1 }, { x: p.x2, y: p.y2 });
      else if (p.type === 'point') drawn.push(p);
      else if (p.type === 'path') p.pts.forEach(q => drawn.push(q));
      else if (p.type === 'arc') { drawn.push({ x: p.x1, y: p.y1 }, { x: p.x2, y: p.y2 }); }
      else for (let i = 0; i < 24; i++) drawn.push({ x: p.cx + (p.r || p.rx) * Math.cos(i * Math.PI / 12), y: p.cy + (p.r || p.ry) * Math.sin(i * Math.PI / 12) });
    });
    let best = null;
    rots.forEach(rot => {
      const rel = shape({ x: 0, y: 0 }, rot), h = hull(rel, 5);
      const r = { x1: Math.min(...rel.map(p => p.x)), x2: Math.max(...rel.map(p => p.x)), y1: Math.min(...rel.map(p => p.y)), y2: Math.max(...rel.map(p => p.y)) };
      for (let x = -200; x <= 240; x += 5) for (let y = -130; y <= 300; y += 5) {
        const O = { x: monge.x0 + x, y: monge.y0 + y };
        const W = Math.max(b.maxX, O.x + r.x2) - Math.min(b.minX, O.x + r.x1), H = Math.max(b.maxY, O.y + r.y2) - Math.min(b.minY, O.y + r.y1);
        const cost = W * H + 1e5 * (Math.max(0, H - 222) + Math.max(0, W - 185));
        if (best && cost >= best.cost) continue;
        if (drawn.some(p => inHull(h, G.sub2(p, O)))) continue;
        best = { O, rot, cost };
      }
    });
    return best;
  }
  function hull(pts, pad) {
    const s = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y), half = l => l.reduce((h, p) => { while (h.length > 1 && G.cross2(G.sub2(h[h.length - 1], h[h.length - 2]), G.sub2(p, h[h.length - 2])) <= 0) h.pop(); h.push(p); return h; }, []);
    const h = half(s).slice(0, -1).concat(half(s.slice().reverse()).slice(0, -1)), c = G.scale2(h.reduce((a, p) => G.add2(a, p), G.p2(0, 0)), 1 / h.length);
    return h.map(p => G.add2(p, G.scale2(G.norm2(G.sub2(p, c)), pad)));
  }
  // Traka dužine per i visine h: baza vodoravno (rot 0) ili uspravno (rot 1)
  function findStrip(c, per, h) {
    const ax = rot => (rot ? { u: { x: 0, y: 1 }, v: { x: 1, y: 0 } } : { u: { x: 1, y: 0 }, v: { x: 0, y: -1 } });
    const { O, rot } = findSpot(c, (P, r) => { const { u, v } = ax(r), e = G.add2(P, G.scale2(u, per + 4)); return [P, e, G.add2(e, G.scale2(v, h)), G.add2(P, G.scale2(v, h))]; }, [0, 1]);
    const { u, v } = ax(rot);
    return { O, at: (s, y = 0) => G.add2(O, G.add2(G.scale2(u, s), G.scale2(v, y))), guide: rot ? gd.perpX(c.monge, O.x) : gd.parX(c.monge) };
  }
  const inHull = (h, p) => h.every((a, i) => G.cross2(G.sub2(h[(i + 1) % h.length], a), G.sub2(p, a)) >= 0);

  /* Prave dužine svih kosih ivica odjednom (kao na Slici 6.17): prva projekcija ivice nanese se
     na osu x od podnožja vrha T, pa spoji sa T''. on(P) prenosi tačku ivice horizontalno na taj spoj. */
  function lengthDiagram(c, ph, T, tName, items) {
    const { sb, monge } = c, X = monge.X(T.x), t = monge.F(T), tH = monge.H(T), done = [];
    items.forEach(({ P, name }) => {
      const len = G.dist2(tH, monge.H(P));
      const old = done.find(q => Math.abs(q.len - len) < 1e-6);
      if (old) { done.push(Object.assign({}, old, { P, name })); return; }
      const R = { x: X.x - len, y: X.y }, nm = sb.freeName(`${name}ₓ`);
      if (len > EPS) {
        sb.addPoint(ph, `Od podnožja ${tName} po osi x nanesi |${tName}'${name}'| → ${nm}`, `Ivicu ${tName}${name} zakrećemo dok ne postane paralelna sa F.`, R, nm, 'point', { tool: 'compass', measure: { a: tH, b: monge.H(P), destA: X, destB: R } });
        sb.addLine(ph, `Spoji ${nm} i ${tName}''`, `Prava dužina ivice ${tName}${name} = ${G.fmt(G.dist3(T, P))} mm.`, R, t, 'construction', '', gd.ruler);
      }
      done.push({ len, P, name, R, nm });
    });
    return {
      t, ends: done,
      on(i, Q, qName) {
        const e = done[i], f = monge.F(Q), k = Q.z / T.z, p = G.add2(e.R, G.scale2(G.sub2(t, e.R), k));
        if (Math.abs(Q.z) < EPS) return e.R;
        const nm = `${qName}ₓ`;
        if (sb.isMarked(p, nm)) return p;
        if (G.dist2(f, p) > EPS) sb.addLine(ph, `Horizontala iz ${qName}'' na pravu dužinu ${tName}${e.name}`, `Visina tačke se pri zakretanju ne mijenja.`, f, p, 'construction', '', gd.parX(monge));
        sb.addPoint(ph, `Označi ${nm}`, `Mjesto tačke ${qName} na ivici u pravoj dužini.`, p, nm);
        return p;
      }
    };
  }

  // Trougao u mreži: iz A i B lukovima dobij C (na strani side)
  function thirdPoint(A, B, ra, rb, side) {
    const d = G.dist2(A, B), u = G.norm2(G.sub2(B, A)), x = (d * d + ra * ra - rb * rb) / (2 * d), y = Math.sqrt(Math.max(0, ra * ra - x * x));
    return G.add2(A, G.add2(G.scale2(u, x), G.scale2(G.perp2(u), side * y)));
  }
  function triangle(c, ph, A, B, ra, rb, side, name, mA, mB, aName, bName) {
    const { sb } = c, C = thirdPoint(A, B, ra, rb, side);
    const from = (O, a) => G.rotate2(C, O, a);
    sb.addArc(ph, `Šestarom iz ${aName} otvorom ${G.fmt(ra)} mm`, `Prava dužina ivice.`, A, ra, from(A, 0.25), from(A, -0.12), 'arc', '', { measure: mA });
    sb.addArc(ph, `Šestarom iz ${bName} otvorom ${G.fmt(rb)} mm → ${name}`, `Presjek lukova.`, B, rb, from(B, 0.25), from(B, -0.12), 'arc', '', { measure: mB });
    sb.addPoint(ph, `Označi ${name}`, `Presjek dva luka.`, C, name);
    return C;
  }

  // Mreža omotača piramide ili stošca iz vrha V. secs[i] = [{ P, name }] tačke presjeka na ivici i
  function netFan(c, V, base, names, secs, closed) {
    const { sb, monge } = c, ph = 'Mreža omotača', n = base.length;
    const dia = lengthDiagram(c, ph, V, 'V', base.map((P, i) => ({ P, name: names[i] })));
    const len = i => G.dist3(V, base[i % n]), side = i => G.dist3(base[i % n], base[(i + 1) % n]);
    const angs = base.map((_, i) => Math.acos(G.clamp((len(i) ** 2 + len(i + 1) ** 2 - side(i) ** 2) / (2 * len(i) * len(i + 1)), -1, 1)));
    const cum = angs.reduce((l, a) => l.concat(l[l.length - 1] + a), [0]);
    const fan = (P, t) => [P].concat(cum.map((a, i) => G.add2(P, { x: len(i) * Math.cos(t - a), y: len(i) * Math.sin(t - a) })));
    const { O, rot: t0 } = findSpot(c, fan, [...Array(24).keys()].map(i => i * Math.PI / 12));
    sb.addPoint(ph, 'Izaberi mjesto za V₀', `Slobodan izbor na praznom dijelu papira.`, O, 'V₀', 'origin', { tool: 'ruler', free: true });
    const A = G.add2(O, { x: len(0) * Math.cos(t0), y: len(0) * Math.sin(t0) });
    const mV = i => ({ a: dia.t, b: dia.ends[i % n].R });
    sb.addLine(ph, `Kroz V₀ povuci pravac i nanesi |V${names[0]}| → ${names[0]}₀`, `Smjer prve ivice je slobodan; dužina je prava dužina ivice.`, O, A, 'visible', '', { tool: 'ruler', free: true, measure: Object.assign({ destA: O, destB: A }, mV(0)) });
    sb.addPoint(ph, `Označi ${names[0]}₀`, `Kraj ivice.`, A, `${names[0]}₀`);
    const net = [A], nn = [`${names[0]}₀`];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, nm = sb.freeName(`${names[j]}₀`), s = side(i);
      net.push(triangle(c, ph, O, net[i], len(j), s, -1, nm, mV(j), { a: monge.H(base[i]), b: monge.H(base[j]) }, 'V₀', nn[i]));
      nn.push(nm);
      sb.addLine(ph, `Spoji V₀ i ${nm}`, `Bočna ivica.`, O, net[i + 1], closed ? 'visible' : 'construction', '', gd.ruler);
    }
    if (closed) net.slice(1).forEach((p, i) => sb.addLine(ph, `Spoji ${nn[i]} i ${nn[i + 1]}`, `Stranica osnove.`, net[i], p, 'visible', '', gd.ruler));
    else M.emitCurve(sb, ph, 'Izvuci razvijenu osnovu', net, false);
    const secNet = net.map((p, i) => (secs[i % n] || []).map(q => {
      const x = dia.on(i % n, q.P, q.name), d = G.dist2(dia.t, x), at = G.add2(O, G.scale2(G.norm2(G.sub2(p, O)), d)), nm = sb.freeName(`${q.name}₀`);
      sb.addPoint(ph, `Od V₀ nanesi |V${q.name}| → ${nm}`, `Prava udaljenost tačke presjeka od vrha.`, at, nm, 'point', { tool: 'compass', measure: { a: dia.t, b: x, destA: O, destB: at } });
      return { p: at, nm, key: q.name };
    }));
    return { net, nn, secNet, ph };
  }

  // Mreža uspravne prizme/valjka: osnova razvijena po pravoj, visine se čitaju iz F
  function netUpright(c, base, names, sec, sName, closed) {
    const { sb, monge } = c, ph = 'Mreža omotača', n = base.length;
    const w = base.map((P, i) => G.dist3(P, base[(i + 1) % n])), per = w.reduce((a, b) => a + b, 0), h = Math.max(...sec.map(P => P.z));
    const { O, at, guide } = findStrip(c, per, h);
    sb.addPoint(ph, `Izaberi mjesto za ${names[0]}₀`, `Slobodan izbor na praznom dijelu papira.`, O, `${names[0]}₀`, 'origin', { tool: 'ruler', free: true });
    sb.addLine(ph, `Kroz ${names[0]}₀ povuci pravu`, `Na nju se razvija obim osnove.`, O, at(per + 4), 'construction', '', guide);
    const bot = [O], bn = [`${names[0]}₀`], run = [0];
    for (let i = 0; i < n; i++) {
      run.push(run[i] + w[i]);
      const j = (i + 1) % n, p = at(run[i + 1]), nm = sb.freeName(`${names[j]}₀`);
      sb.addPoint(ph, `Od ${bn[i]} nanesi |${names[i]}'${names[j]}'| → ${nm}`, `Osnova je u H u pravoj veličini.`, p, nm, 'point', { tool: 'compass', measure: { a: monge.H(base[i]), b: monge.H(base[j]), destA: bot[i], destB: p } });
      bot.push(p);
      bn.push(nm);
    }
    const top = bot.map((p, i) => {
      const P = sec[i % n], q = at(run[i], P.z), nm = sb.freeName(`${sName(i % n)}₀`);
      if (P.z > EPS) sb.addLine(ph, `U ${bn[i]} okomica visine tačke ${sName(i % n)} → ${nm}`, `Visina ${G.fmt(P.z)} mm je od ose x do ${sName(i % n)}''.`, p, q, closed ? 'visible' : 'construction', '', Object.assign(gd.perp(p, bot[0], bot[n], '⊥'), { measure: { a: monge.X(P.x), b: monge.F(P), destA: p, destB: q } }));
      sb.addPoint(ph, `Označi ${nm}`, `Tačka presjeka u mreži.`, q, nm);
      return { q, nm };
    });
    sb.addLine(ph, 'Izvuci razvijenu osnovu', `Donji rub mreže.`, bot[0], bot[n], 'visible', '', gd.ruler);
    if (closed) top.slice(1).forEach((t, i) => sb.addLine(ph, `Spoji ${top[i].nm} i ${t.nm}`, `Presječna ivica u mreži.`, top[i].q, t.q, 'visible', '', gd.ruler));
    else M.emitCurve(sb, ph, 'Izvuci presječnu krivulju u mreži', top.map(t => t.q), false);
  }

  /* Mreža kose prizme/valjka: svaka bočna strana je paralelogram, podijeli se dijagonalom na dva
     trougla čije su sve tri stranice poznate u pravoj dužini. */
  function netOblique(c, base, top, names, tName, sec, sName, closed) {
    const { sb, monge } = c, ph = 'Mreža omotača', n = base.length, T = top[0];
    // Dijagram za ivicu A–T (sve su jednake i paralelne)
    const edge = lengthDiagram(c, ph, T, tName, [{ P: base[0], name: names[0] }]);
    const L = G.dist3(base[0], T), side = i => G.dist3(base[i], base[(i + 1) % n]);
    // Dijagonala od gornjeg kraja ivice i do donjeg kraja ivice j: isti vrh T, pa se prenese razlika
    const diag = i => { const j = (i + 1) % n; return G.dist3(top[i], base[j]); };
    const strip = (P, r) => {
      const e = { x: L * Math.sin(r), y: -L * Math.cos(r) }, out = [P, G.add2(P, e)];
      let p = P;
      base.forEach((_, i) => { p = thirdPoint(G.add2(p, e), p, diag(i), side(i), -1); out.push(p, G.add2(p, e)); });
      return out;
    };
    // Dijagonale se još nanose na osu x lijevo od podnožja, pa i njima treba mjesta
    const { O: p0, rot } = findSpot(c, strip, [...Array(24).keys()].map(i => i * Math.PI / 12));
    sb.addPoint(ph, `Izaberi mjesto za ${names[0]}₀`, `Slobodan izbor na praznom dijelu papira.`, p0, `${names[0]}₀`, 'origin', { tool: 'ruler', free: true });
    const mL = { a: edge.t, b: edge.ends[0].R }, t0 = { x: p0.x + L * Math.sin(rot), y: p0.y - L * Math.cos(rot) };
    sb.addLine(ph, `Iz ${names[0]}₀ nanesi pravu dužinu bočne ivice`, `Smjer prve ivice je slobodan.`, p0, t0, closed ? 'visible' : 'construction', '', { tool: 'ruler', free: true, measure: Object.assign({ destA: p0, destB: t0 }, mL) });
    const gn = i => `${names[i % n]}ᵍ`;
    sb.addPoint(ph, `Označi ${gn(0)}`, `Gornji kraj ivice.`, t0, gn(0));
    const lo = [p0], hi = [t0], ln = [`${names[0]}₀`], hn = [gn(0)];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, tH = monge.H(top[i]), dH = G.dist2(tH, monge.H(base[j])), X = monge.X(T.x), R = { x: X.x - dH, y: X.y };
      const dn = sb.freeName('dₓ');
      sb.addPoint(ph, `Na osu x nanesi prvu projekciju dijagonale strane ${names[i]}${names[j]} → ${dn}`, `Dijagonala dijeli stranu na dva trougla.`, R, dn, 'point', { tool: 'compass', measure: { a: tH, b: monge.H(base[j]), destA: X, destB: R } });
      sb.addLine(ph, `Spoji ${dn} i ${tName}''`, `Prava dužina dijagonale: ${G.fmt(diag(i))} mm.`, R, edge.t, 'construction', '', gd.ruler);
      const lnm = sb.freeName(`${names[j]}₀`), hnm = sb.freeName(gn(j));
      const B = triangle(c, ph, hi[i], lo[i], diag(i), side(i), -1, lnm, { a: edge.t, b: R }, { a: monge.H(base[i]), b: monge.H(base[j]) }, hn[i], ln[i]);
      const Tj = G.add2(B, G.sub2(hi[i], lo[i]));
      sb.addLine(ph, `Iz ${lnm} paralela sa prethodnom ivicom, iste dužine → ${hnm}`, `Bočne ivice su paralelne i jednake.`, B, Tj, closed ? 'visible' : 'construction', '', gd.par(lo[i], hi[i], '∥ ivici', { a: lo[i], b: hi[i], destA: B, destB: Tj }));
      sb.addPoint(ph, `Označi ${hnm}`, `Gornji kraj ivice.`, Tj, hnm);
      lo.push(B); hi.push(Tj); ln.push(lnm); hn.push(hnm);
    }
    if (closed) lo.slice(1).forEach((p, i) => sb.addLine(ph, `Spoji ${ln[i]} i ${ln[i + 1]}`, `Stranica osnove.`, lo[i], p, 'visible', '', gd.ruler));
    else M.emitCurve(sb, ph, 'Izvuci razvijenu osnovu', lo, false);
    const cut = lo.map((p, i) => {
      const k = i % n, P = sec[k], x = P.z > EPS ? edge.on(0, P, sName(k)) : edge.ends[0].R, d = G.dist2(edge.ends[0].R, x), q = G.add2(p, G.scale2(G.norm2(G.sub2(hi[i], p)), d)), nm = sb.freeName(`${sName(k)}₀`);
      sb.addPoint(ph, `Od ${ln[i]} nanesi pravu udaljenost do ${sName(k)} → ${nm}`, `Uzeta sa prave dužine ivice.`, q, nm, 'point', { tool: 'compass', measure: { a: edge.ends[0].R, b: x, destA: p, destB: q } });
      return { q, nm };
    });
    if (closed) cut.slice(1).forEach((t, i) => sb.addLine(ph, `Spoji ${cut[i].nm} i ${t.nm}`, `Presječna ivica u mreži.`, cut[i].q, t.q, 'visible', '', gd.ruler));
    else M.emitCurve(sb, ph, 'Izvuci presječnu krivulju u mreži', cut.map(t => t.q), false);
  }

  function edgesBothViews(c, verts, names, faces) {
    [["'", 'H'], ["''", 'F']].forEach(([m, w]) => M.emitEdges(c.sb, `Bridovi u projekciji ${w}`, verts.map(c.monge[w]), names, m, G.computeEdgeVisibility(verts, faces, VIEW[w])));
  }

  // Tačke presjeka na izvodnicama k → krivulja u obje projekcije (dense = međutačke)
  function sectionCurve(c, exact, dense, closed) {
    [["'", c.monge.H, 'H'], ["''", c.monge.F, 'F']].forEach(([, f, w]) => {
      const pts = dense.concat(exact).sort((a, b) => a.t - b.t).map(q => f(q.P));
      M.emitCurve(c.sb, `Presječna krivulja u ${w}`, `Izvuci krivulju presjeka u ${w}`, pts, closed);
    });
  }

  // Tangenta na presjek u tački P na izvodnici kroz tačku osnove k
  function tangent(c, S, cand, traces) {
    const { sb, monge } = c, ph = 'Tangenta na presjek', C = monge.H(S);
    const ok = cand.map(q => {
      const k = monge.H(q.B), u = G.perp2(G.sub2(k, C)), R = G.intersectLines2(k, G.add2(k, u), traces.hA, traces.hB);
      return R && M.onSheet(R) && G.dist2(R, k) > 5 ? { q, k, R, d: G.dist2(R, k) } : null;
    }).filter(Boolean).sort((a, b) => a.d - b.d)[0];
    if (!ok) return;
    const { q, k, R } = ok, n = q.name, p = monge.H(q.P), f = monge.F(q.P), Rx = { x: R.x, y: monge.y0 };
    sb.addLine(ph, `Spoji središte osnove i ${q.base}'`, `Poluprečnik do tačke osnove na istoj izvodnici.`, C, k, 'construction', '', gd.ruler);
    sb.addLine(ph, `U ${q.base}' okomica na poluprečnik do ${traces.hName} → R'`, `To je prvi trag tangentne ravni tijela duž te izvodnice.`, k, R, 'construction', '', gd.perp(k, C, k, '⊥ poluprečnik'));
    sb.addPoint(ph, "Označi R'", `Zajednička tačka tangentne i presječne ravni.`, R, "R'");
    const ext = (a, b) => G.extendSeg2(a, b, 0, 14);
    sb.addLine(ph, `Spoji R' i ${n}' → t'`, `Presjek tih dviju ravni je tangenta.`, ...ext(R, p), 'trace', "t'", gd.ruler);
    if (G.dist2(R, Rx) > EPS) sb.addLine(ph, "Vertikala iz R' do ose x → R''", `R leži u H.`, R, Rx, 'construction', '', gd.perpX(monge, R.x));
    sb.addPoint(ph, "Označi R''", `Na osi x.`, Rx, "R''");
    sb.addLine(ph, `Spoji R'' i ${n}'' → t''`, `Druga projekcija tangente.`, ...ext(Rx, f), 'trace', "t''", gd.ruler);
  }

  const KINDS = {
    prism_plane(c) { return prism(c); },
    reg_prism_plane(c) { return prism(c); },

    // 6.8: osnova u profilnici, T ⊥ H
    profile_prism_plane(c) {
      const { sb, monge, sp, given } = c, { r, h, k, alpha, at } = sp, n = 5, names = [...'ABCDE'];
      Object.assign(given, { r, h, k, alpha });
      const wy = r * Math.sin(2 * Math.PI / 5), cy = at.y + wy, cz = at.z + r * Math.cos(Math.PI / 5), xL = at.x, xR = at.x + h;
      const base = names.map((_, i) => ({ x: xL, y: cy + r * Math.sin(i * 2 * Math.PI / 5), z: cz + r * Math.cos(i * 2 * Math.PI / 5) }));
      const S3 = P => ({ x: monge.x0 - P.y, y: monge.y0 - P.z }), C3 = S3({ y: cy, z: cz }), pts = base.map(S3), L3 = i => `${names[i]}'''`;
      const ph1 = 'Osnova u bokocrtu';
      sb.addPoint(ph1, "Izaberi mjesto za središte S'''", `Položaj prizme nije zadan, pa je izbor slobodan (lijevo od O, iznad ose x).`, C3, "S'''", 'point', { tool: 'ruler', free: true });
      sb.addCircle(ph1, `Kružnica oko S''', d = ${2 * r} mm`, `Kota d je prečnik opisane kružnice.`, C3, r, 'circle', '', { measure: { given: 'r', show: 'd : 2', destA: C3 } });
      sb.addLine(ph1, "Kroz S''' vertikala → A'''", `Vrh petougla je na osi simetrije.`, C3, pts[0], 'construction', '', gd.perpX(monge, C3.x));
      sb.addPoint(ph1, "Označi A'''", `Presjek vertikale i kružnice.`, pts[0], "A'''");
      M.emitVerticesOnCircle(sb, ph1, C3, "S'''", pts, L3);
      pts.forEach((p, i) => sb.addLine(ph1, `Spoji ${L3(i)} i ${L3((i + 1) % n)}`, `Stranica osnove.`, p, pts[(i + 1) % n], 'visible', '', gd.ruler));

      const ph2 = 'Prizma u H i F', XL = monge.X(xL), XR = monge.X(xR), yMax = Math.max(...base.map(P => P.y)), zMax = Math.max(...base.map(P => P.z));
      sb.addPoint(ph2, 'Izaberi mjesto osnove L na osi x', `Slobodan izbor.`, XL, 'L', 'point', { tool: 'ruler', free: true });
      sb.addPoint(ph2, `Od L nanesi h = ${h} mm → D₁`, `Dužina prizme.`, XR, 'D₁', 'point', { tool: 'ruler', measure: { given: 'h', destA: XL, destB: XR } });
      [[XL, 'L'], [XR, 'D₁']].forEach(([X, nm]) => sb.addLine(ph2, `Kroz ${nm} okomica na osu x`, `Na njoj je osnova u H i F.`, { x: X.x, y: X.y + yMax + k + 6 }, { x: X.x, y: X.y - zMax - 6 }, 'construction', '', Object.assign(gd.perpX(monge, X.x), { from: X })));
      const top = base.map(P => Object.assign({}, P, { x: xR }));
      base.forEach((P, i) => {
        const nm = names[i], f = monge.F(P), f1 = monge.F(top[i]), q = monge.X(-P.y), y = monge.Y(P.y), hp = monge.H(P), h1 = monge.H(top[i]);
        sb.addLine(ph2, `Horizontala iz ${nm}''' kroz F`, `Visina je ista u F i bokocrtu.`, pts[i], f1, 'construction', '', gd.parX(monge));
        sb.addPoint(ph2, `Označi ${nm}''`, `Na okomici kroz L.`, f, `${nm}''`);
        sb.addLine(ph2, `Vertikala iz ${nm}''' do ose x`, `Udaljenost od O je y(${nm}).`, pts[i], q, 'construction', '', gd.perpX(monge, q.x));
        M.turnY(sb, monge, ph2, nm, P.y, true);
        sb.addLine(ph2, `Sa ose P' horizontala kroz H`, `Na njoj je bočni brid iz ${nm}.`, y, h1, 'construction', '', gd.parX(monge));
        sb.addPoint(ph2, `Označi ${nm}'`, `Na okomici kroz L.`, hp, `${nm}'`);
        [["'", h1], ["''", f1]].forEach(([m, p]) => sb.addPoint(ph2, `Označi ${nm}₁${m}`, `Na okomici kroz D₁.`, p, `${nm}₁${m}`));
      });
      const faces = M.prismFaces(n), verts = base.concat(top), all = names.concat(names.map(q => `${q}₁`));
      edgesBothViews(c, verts, all, faces);

      // Trag: k ispred najbližeg brida, na okomici kroz L, pod uglom α prema toj okomici
      const ph3 = 'Presječna ravnina T ⊥ H', front = base.reduce((a, P, i) => (P.y > base[a].y ? i : a), 0), Fp = monge.H(base[front]), Q = { x: Fp.x, y: Fp.y + k }, tan = Math.tan(G.deg2rad(alpha));
      sb.addPoint(ph3, `Od ${names[front]}' po okomici nanesi k = ${k} mm → Q`, `Kota sa slike.`, Q, 'Q', 'point', { tool: 'ruler', measure: { given: 'k', destA: Fp, destB: Q } });
      const yQ = base[front].y + k, Tx = monge.X(xL + yQ * tan);
      sb.addLine(ph3, `Kroz Q pod α = ${alpha}° → trag tH'`, `Do ose x.`, Q, Tx, 'trace', "tH'", { tool: 'setsquare', angle: { deg: alpha, name: `zadano: α = ${alpha}°`, a: Q, b: Fp } });
      sb.addPoint(ph3, 'Označi Tx', `Presjek traga i ose x.`, Tx, 'Tx');
      sb.addLine(ph3, "Kroz Tx okomica na osu x → trag tF''", `Ravnina je okomita na H.`, Tx, { x: Tx.x, y: Tx.y - zMax - 8 }, 'trace', "tF''", gd.perpX(monge, Tx.x));

      // Presjek: bočni bridovi, a gdje trag izlazi kroz desnu osnovu, dvije njene stranice
      const yAt = x => yQ - (x - xL) / tan, yEnd = yAt(xR), sec = [];
      const phS = 'Tačke presjeka', put = (P, how) => { sec.push({ P, how }); };
      base.forEach((P, i) => {
        const x = xL + (yQ - P.y) * tan, x2 = xL + (yQ - base[(i + 1) % n].y) * tan;
        if (x <= xR) put(Object.assign({}, P, { x }), { edge: i });
        if ((x - xR) * (x2 - xR) < 0) { const s = (yEnd - P.y) / (base[(i + 1) % n].y - P.y); put({ x: xR, y: yEnd, z: P.z + s * (base[(i + 1) % n].z - P.z) }, { side: i }); }
      });
      const sideHits = sec.filter(q => q.how.side !== undefined);
      if (sideHits.length) {
        const e = monge.H(sideHits[0].P), y = monge.Y(yEnd), q = monge.X(-yEnd);
        sb.addPoint(phS, "Označi U' = tH' ∩ desna osnova", `Ravnina siječe i desnu osnovu.`, e, "U'");
        sb.addLine(phS, "Iz U' horizontala do ose P'", `Prenos u bokocrt.`, e, y, 'construction', '', gd.parX(monge));
        M.turnY(sb, monge, phS, 'U', yEnd);
        sb.addLine(phS, 'Vertikala kroz bokocrt', `Siječe stranice osnove u tačkama presjeka.`, q, { x: q.x, y: monge.y0 - zMax - 4 }, 'construction', '', gd.perpX(monge, q.x));
      }
      sec.forEach(({ P, how }, i) => {
        const nm = `${i + 1}`, hp = monge.H(P), f = monge.F(P), s = S3(P);
        if (how.edge !== undefined) {
          const e = names[how.edge];
          sb.addPoint(phS, `${nm}' = tH' ∩ brid ${e}${e}₁`, `Ravnina je okomita na H, pa se presjek čita direktno.`, hp, `${nm}'`);
          sb.addLine(phS, `Vertikala iz ${nm}' na brid ${e}''${e}₁''`, `Presjek daje ${nm}''.`, hp, f, 'construction', '', gd.perpX(monge, f.x));
          sb.addPoint(phS, `Označi ${nm}''`, `Na bridu.`, f, `${nm}''`);
          sb.addPoint(phS, `${nm}''' se poklapa sa ${e}'''`, `Brid je okomit na profilnicu.`, s, `${nm}'''`);
        } else {
          sb.addPoint(phS, `Označi ${nm}'''`, `Presjek vertikale i stranice osnove u bokocrtu.`, s, `${nm}'''`);
          sb.addLine(phS, `Horizontala iz ${nm}''' na desnu osnovu`, `Visina se prenosi u F.`, s, f, 'construction', '', gd.parX(monge));
          sb.addPoint(phS, `Označi ${nm}''`, `Na okomici kroz D₁.`, f, `${nm}''`);
          sb.addPoint(phS, `${nm}' se poklapa sa U'`, `Desna osnova se u H vidi kao duž.`, hp, `${nm}'`);
        }
      });
      const pts3 = sec.map(q => q.P);
      pts3.forEach((P, i) => sb.addLine('Presječni lik u F', `Spoji ${i + 1}'' i ${(i + 1) % pts3.length + 1}''`, `Debelom linijom.`, monge.F(P), monge.F(pts3[(i + 1) % pts3.length]), 'visible', '', gd.ruler));

      // Mreža lijevog dijela: obim osnove na pravoj, dužine bridova iz H
      const ph4 = 'Mreža omotača', w = base.map((P, i) => G.dist3(P, base[(i + 1) % n])), per = w.reduce((a, b) => a + b, 0);
      const { O, at: net, guide } = findStrip(c, per, h), run = [0];
      sb.addPoint(ph4, 'Izaberi mjesto za A₀', `Slobodan izbor na praznom dijelu papira.`, O, 'A₀', 'origin', { tool: 'ruler', free: true });
      sb.addLine(ph4, 'Kroz A₀ povuci pravu', `Na nju se razvija obim osnove.`, O, net(per + 4), 'construction', '', guide);
      const bot = [O], bn = ['A₀'];
      for (let i = 0; i < n; i++) {
        run.push(run[i] + w[i]);
        const p = net(run[i + 1]), nm = sb.freeName(`${names[(i + 1) % n]}₀`);
        sb.addPoint(ph4, `Od ${bn[i]} nanesi |${L3(i)}${L3((i + 1) % n)}| → ${nm}`, `Osnova je u bokocrtu u pravoj veličini.`, p, nm, 'point', { tool: 'compass', measure: { a: pts[i], b: pts[(i + 1) % n], destA: bot[i], destB: p } });
        bot.push(p); bn.push(nm);
      }
      const rim = [];
      for (let i = 0; i <= n; i++) {
        const j = i % n, lat = sec.findIndex(q => q.how.edge === j), full = lat < 0, len = full ? h : sec[lat].P.x - xL, q = net(run[i], len), nm = sb.freeName(full ? `${names[j]}₁₀` : `${lat + 1}₀`);
        const end = full ? monge.H(top[j]) : monge.H(sec[lat].P);
        sb.addLine(ph4, `U ${bn[i]} okomica dužine brida → ${nm}`, `Bridovi su paralelni sa H, pa im je dužina u H prava.`, bot[i], q, 'visible', '', Object.assign(gd.perp(bot[i], bot[0], bot[n], '⊥'), { measure: { a: monge.H(base[j]), b: end, destA: bot[i], destB: q } }));
        sb.addPoint(ph4, `Označi ${nm}`, `Kraj brida.`, q, nm);
        rim.push({ q, nm });
        const sd = i < n ? sec.findIndex(t => t.how.side === j) : -1;
        if (sd >= 0) {
          const d = G.dist2(pts[j], S3(sec[sd].P)), p = net(run[i] + d, h), sn = sb.freeName(`${sd + 1}₀`);
          const foot = net(run[i] + d), fn = sb.freeName('w');
          sb.addPoint(ph4, `Od ${bn[i]} nanesi |${L3(j)}${sd + 1}'''| → ${fn}`, `Tačka je na stranici osnove.`, foot, fn, 'point', { tool: 'compass', measure: { a: pts[j], b: S3(sec[sd].P), destA: bot[i], destB: foot } });
          sb.addLine(ph4, `U ${fn} okomica dužine h → ${sn}`, `Tačka je na desnoj osnovi.`, foot, p, 'construction', '', Object.assign(gd.perp(foot, bot[0], bot[n], '⊥'), { measure: { given: 'h', destA: foot, destB: p } }));
          sb.addPoint(ph4, `Označi ${sn}`, `Tačka presjeka u mreži.`, p, sn);
          rim.push({ q: p, nm: sn });
        }
      }
      sb.addLine(ph4, 'Izvuci razvijenu osnovu', `Donji rub mreže.`, bot[0], bot[n], 'visible', '', gd.ruler);
      rim.slice(1).forEach((t, i) => sb.addLine(ph4, `Spoji ${rim[i].nm} i ${t.nm}`, `Gornji rub mreže.`, rim[i].q, t.q, 'visible', '', gd.ruler));
    },

    pyramid_plane(c) { return pyramid(c); },
    reg_pyramid_plane(c) { return pyramid(c); },

    cone_plane(c) {
      const { sb, monge, sp, given } = c, { S, V, r } = sp, ph = 'Stožac u H i F';
      Object.assign(given, { r }); Object.assign(given.points, { S, V });
      sb.addMongePoint(ph, 'S', S); sb.addMongePoint(ph, 'V', V);
      M.emitRoundSolid(sb, monge, ph, { wall: 'H', S, T: V, r, kind: 'cone', s: 'S', t: 'V' });
      roundSection(c, S, r, 'S', B => ({ T: V, tName: 'V' }), plotPlane(c), 'cone', V);
    },

    cyl_plane(c) {
      const { sb, monge, sp, given } = c, { M: S, N: T, r } = sp, ph = 'Valjak u H i F';
      Object.assign(given, { r }); Object.assign(given.points, { M: S, N: T });
      sb.addMongePoint(ph, 'M', S); sb.addMongePoint(ph, 'N', T);
      M.emitRoundSolid(sb, monge, ph, { wall: 'H', S, T, r, kind: 'cyl', s: 'M', t: 'N' });
      const d = G.sub3(T, S);
      roundSection(c, S, r, 'M', B => ({ T: G.add3(B, d) }), plotPlane(c), 'cyl', T);
    },

    cone_cut_ellipse_slot(c) { return fromFront(c, coneSlot); },
    cone_cut_apex(c) { return fromFront(c, coneApex); },
    cyl_cut(c) { return fromFront(c, cylCut); }
  };

  function prism(c) {
    const { sb, monge, sp, given } = c, base = plotBase(c), n = base.length;
    const shift = sp.shift || { x: 0, y: 0, z: sp.v }, upright = Math.hypot(shift.x, shift.y) < 1e-9;
    const points = {};
    base.forEach((P, i) => { points[ALPHA[i]] = P; });
    if (upright) given.v = shift.z; else { points[ALPHA[n]] = G.add3(base[0], shift); given.points[ALPHA[n]] = points[ALPHA[n]]; }
    const parsed = { solid: 'prizma', nSides: n, points, v: shift.z }, solid = window.KGSolids.build(parsed);
    M.emitGivenSolid(sb, monge, 'Gornja osnova', parsed, solid);
    edgesBothViews(c, solid.verts, solid.names, solid.faces);
    const traces = plotPlane(c), top = solid.verts.slice(n), sec = [];
    base.forEach((B, i) => {
      const e = `${ALPHA[i]}${ALPHA[n + i]}`;
      sec.push(M.emitLinePlaneIntersection(sb, monge, `Prodor brida ${e} kroz ${traces.label}`, e, B, top[i], traces.eq, traces, `${i + 1}`, { idxTag: 'g', idxTag2: 'k', line: m => `${ALPHA[i]}${m}${ALPHA[n + i]}${m}`, n1: ALPHA[i], n2: ALPHA[n + i] }));
    });
    joinViews(c, sec);
    if (sp.wantSide) sideView(c, sec);
    if (sp.wantTrueShape) trueSection(c, sec, traces);
    if (sp.wantNet) (upright ? netUpright(c, base, ALPHA, sec, i => `${i + 1}`, true) : netOblique(c, base, top, ALPHA, ALPHA[n], sec, i => `${i + 1}`, true));
  }

  function pyramid(c) {
    const { sb, monge, sp, given } = c, base = plotBase(c), n = base.length;
    const V = sp.V || { x: sp.S.x, y: sp.S.y, z: sp.v };
    if (sp.V) { given.points.V = V; sb.addMongePoint('Vrh piramide', 'V', V); }
    else {
      given.v = sp.v;
      const f = monge.F(V), X = monge.X(V.x), ph = 'Vrh piramide';
      sb.addPoint(ph, "V' se poklapa sa S'", `Piramida je uspravna.`, monge.H(V), "V'");
      sb.addLine(ph, "Kroz S'' okomica na osu x dužine h → V''", `Visina h = ${sp.v} mm.`, X, f, 'construction', '', Object.assign(gd.perpX(monge, X.x), { measure: { given: 'v', show: 'h', destA: X, destB: f } }));
      sb.addPoint(ph, "Označi V''", `Kraj visine.`, f, "V''");
    }
    const names = [...ALPHA].slice(0, n), faces = M.pyramidFaces(n);
    edgesBothViews(c, base.concat(V), names.concat('V'), faces);
    const traces = plotPlane(c), { eq } = traces, val = P => G.dot3(eq.n, P) - eq.d, sec = [];
    const secs = base.map(() => []), rimAt = [];
    base.forEach((B, i) => {
      const j = (i + 1) % n, C = base[j], hit = (P, Q) => val(P) * val(Q) < 0;
      if (hit(B, V)) {
        const nm = `${sec.length + 1}`, e = `${names[i]}V`;
        const P = M.emitLinePlaneIntersection(sb, monge, `Prodor ivice ${e} kroz ${traces.label}`, e, B, V, eq, traces, nm, { idxTag: 'g', idxTag2: 'k', line: m => `${names[i]}${m}V${m}`, n1: names[i], n2: 'V' });
        sec.push(P);
        secs[i].push({ P, name: nm });
      }
      if (hit(B, C)) {           // ravnina siječe i osnovu: presjek je na tragu
        const nm = `${sec.length + 1}`, P = G.add3(B, G.scale3(G.sub3(C, B), val(B) / (val(B) - val(C)))), ph = `Presjek stranice ${names[i]}${names[j]} i ravnine`;
        sb.addPoint(ph, `${nm}' = ${names[i]}'${names[j]}' ∩ ${traces.hName}`, `Osnova je u H, pa je presjek na prvom tragu.`, monge.H(P), `${nm}'`);
        sb.addLine(ph, `Vertikala iz ${nm}' do ose x`, `z = 0.`, monge.H(P), monge.F(P), 'construction', '', gd.perpX(monge, monge.F(P).x));
        sb.addPoint(ph, `Označi ${nm}''`, `Na osi x.`, monge.F(P), `${nm}''`);
        sec.push(P);
        rimAt.push({ i, P, nm });
      }
    });
    joinViews(c, sec);
    if (sp.wantSide) sideView(c, sec);
    if (sp.wantTrueShape) trueSection(c, sec, traces);
    if (sp.wantNet) {
      const f = netFan(c, V, base, names, secs, true);
      // Tačke presjeka na stranicama osnove, pa redom spoji
      const rim = rimAt.map(({ i, P, nm }) => {
        const d = G.dist3(base[i], P), q = G.add2(f.net[i], G.scale2(G.norm2(G.sub2(f.net[i + 1], f.net[i])), d)), qn = sb.freeName(`${nm}₀`);
        sb.addPoint(f.ph, `Od ${f.nn[i]} nanesi |${names[i]}'${nm}'| → ${qn}`, `Osnova je u H u pravoj veličini.`, q, qn, 'point', { tool: 'compass', measure: { a: monge.H(base[i]), b: monge.H(P), destA: f.net[i], destB: q } });
        return { i, p: q, nm: qn };
      });
      const link = (a, b) => sb.addLine(f.ph, `Spoji ${a.nm} i ${b.nm}`, `Presječna ivica u mreži.`, a.p, b.p, 'visible', '', gd.ruler);
      for (let i = 0; i < n; i++) {
        const a = f.secNet[i][0], b = f.secNet[i + 1][0], r = rim.find(q => q.i === i);
        if (a && b) link(a, b);
        else if (r && (a || b)) link(a || b, r);
      }
    }
  }

  // Presjek stošca/valjka: 12 izvodnica
  function roundSection(c, S, r, sName, topOf, traces, kind, T) {
    const { sb, monge, sp } = c, { eq } = traces, C = monge.H(S), ph = '12 izvodnica';
    const pts = M.emitTwelve(sb, monge, ph, C, r, "'");
    const at = t => ({ x: S.x + r * Math.cos(t), y: S.y + r * Math.sin(t), z: 0 });
    const cut = t => {
      const B = at(t), Q = topOf(B).T, den = G.dot3(eq.n, G.sub3(Q, B));
      const s = Math.abs(den) < 1e-9 ? NaN : (eq.d - G.dot3(eq.n, B)) / den;
      return s >= -1e-9 && s <= 1 + 1e-9 ? { t, B, Q, P: G.add3(B, G.scale3(G.sub3(Q, B), s)) } : null;
    };
    const hits = pts.map((_, i) => { const q = cut(i * Math.PI / 6); return q ? Object.assign(q, { base: `${i + 1}`, name: `P${i + 1}` }) : null; });
    hits.forEach((q, i) => {
      if (!q) return;
      const k = `${i + 1}`, f = monge.F(q.B), line = `izvodnica ${k}`, phk = `Izvodnica ${k}`;
      if (G.dist2(pts[i], f) > EPS && !sb.isMarked(f, `${k}''`)) sb.addLine(phk, `Vertikala iz ${k}' do ose x`, `Osnova je u H.`, pts[i], f, 'construction', '', gd.perpX(monge, f.x));
      sb.addPoint(phk, `Označi ${k}''`, `Na osi x.`, f, `${k}''`);
      const TH = monge.H(q.Q), TF = monge.F(q.Q);
      if (kind === 'cone') {
        if (G.dist2(pts[i], TH) > EPS) sb.addLine(phk, `Spoji ${k}' i V'`, `Izvodnica u H.`, pts[i], TH, 'construction', '', gd.ruler);
        sb.addLine(phk, `Spoji ${k}'' i V''`, `Izvodnica u F.`, f, TF, 'construction', '', gd.ruler);
      } else {
        if (G.dist2(pts[i], TH) > EPS) sb.addLine(phk, `Kroz ${k}' paralela sa osom M'N'`, `Izvodnica u H, iste dužine kao osa.`, pts[i], TH, 'construction', '', gd.par(C, monge.H(T), "∥ M'N'", { a: C, b: monge.H(T), destA: pts[i], destB: TH }));
        sb.addLine(phk, `Kroz ${k}'' paralela sa osom M''N''`, `Izvodnica u F, do gornje osnove.`, f, TF, 'construction', '', gd.par(monge.F(S), monge.F(T), "∥ M''N''"));
      }
      M.emitLinePlaneIntersection(sb, monge, phk, line, q.B, q.Q, eq, traces, q.name, { idxTag: 'g', idxTag2: 'k', n1: k, n2: kind === 'cone' ? 'V' : `${k}ᵍ` });
    });
    const good = hits.filter(Boolean), closed = good.length === 12;
    const dense = [];
    for (let i = 0; i < 144; i++) { const q = i % 12 ? cut(i * Math.PI / 72) : null; if (q) dense.push(q); }
    let exact = good.slice();
    if (!closed) {
      // Otvorena krivulja: krajevi su na kružnici osnove (trag) — i počni od njih
      const tr = [traces.hA, traces.hB], foot = G.footOnLine2(C, ...tr), d = G.dist2(C, foot);
      if (d < r) {
        const u = G.norm2(G.sub2(tr[1], tr[0])), w = Math.sqrt(r * r - d * d);
        [1, -1].forEach((s, i) => {
          const p = G.add2(foot, G.scale2(u, s * w)), P = { x: p.x - monge.x0, y: p.y - monge.y0, z: 0 }, nm = `Q${i + 1}`, f = monge.F(P);
          sb.addPoint('Krajevi krivulje na osnovi', `${nm}' = ${traces.hName} ∩ kružnica osnove`, `Tu presjek izlazi kroz osnovu.`, p, `${nm}'`);
          sb.addLine('Krajevi krivulje na osnovi', `Vertikala iz ${nm}' do ose x`, `z = 0.`, p, f, 'construction', '', gd.perpX(monge, f.x));
          sb.addPoint('Krajevi krivulje na osnovi', `Označi ${nm}''`, `Na osi x.`, f, `${nm}''`);
          exact.push({ t: (Math.atan2(P.y - S.y, P.x - S.x) + 2 * Math.PI) % (2 * Math.PI), P });
        });
      }
      const all = exact.concat(dense).map(q => q.t).sort((a, b) => a - b);
      const gap = all.map((t, i) => ({ t: all[(i + 1) % all.length], d: (all[(i + 1) % all.length] - t + 2 * Math.PI) % (2 * Math.PI) })).sort((a, b) => b.d - a.d)[0].t;
      const turn = q => Object.assign({}, q, { t: (q.t - gap + 2 * Math.PI + 1e-12) % (2 * Math.PI) });
      exact = exact.map(turn);
      dense.forEach((q, i) => { dense[i] = turn(q); });
    }
    sectionCurve(c, exact, dense, closed);
    if (sp.wantTangent) tangent(c, S, good.filter(q => q.base !== '1' && q.base !== '7'), traces);
    if (!sp.wantNet) return;
    const all = [...Array(12).keys()], baseP = all.map(i => at(i * Math.PI / 6)), nm = all.map(i => `${i + 1}`);
    if (kind === 'cone') {
      const f = netFan(c, T, baseP, nm, hits.map(q => (q ? [{ P: q.P, name: q.name }] : [])), false);
      const run = f.secNet.map(s => s[0]).filter(Boolean).map(q => q.p);
      if (run.length > 2) M.emitCurve(sb, f.ph, 'Izvuci presječnu krivulju u mreži', run, false);
    } else {
      const sec = baseP.map((B, i) => (hits[i] ? hits[i].P : topOf(B).T)), sN = i => (hits[i] ? `P${i + 1}` : `${i + 1}`);
      if (Math.hypot(T.x - S.x, T.y - S.y) < 1e-9) netUpright(c, baseP, nm, sec, sN, false);
      else netOblique(c, baseP, baseP.map(B => topOf(B).T), nm, 'N', sec, sN, false);
    }
  }

  // ==================== Tlocrt i bokocrt iz zadanog nacrta (6.13, 6.14, 6.24) ====================
  /* shape(c) crta nacrt i vraća { rows: [{ name, x, z }], draw(p) }: rows su parovi tačaka
     (prednja i zadnja) čije se y nalazi preko kružnice na visini z. */
  function fromFront(c, shape) {
    const { sb, monge, sp, given } = c, { S, r, v } = sp, ph = 'Nacrt', isCone = sp.kind !== 'cyl_cut';
    Object.keys(sp).forEach(k => { if (typeof sp[k] === 'number') given[k] = sp[k]; });
    const X = x => S.x + x, f = (x, z) => monge.F({ x: X(x), y: 0, z }), h = (x, y) => monge.H({ x: X(x), y: S.y + y, z: 0 }), b = (y, z) => ({ x: monge.x0 - S.y - y, y: monge.y0 - z });
    const Cx = f(0, 0), CH = h(0, 0), CB = b(0, 0), rad = z => (isCone ? r * (1 - z / v) : r);
    sb.addPoint(ph, "Izaberi mjesto za središte osnove S''", `Položaj nije zadan, pa je izbor slobodan (desno od O).`, Cx, "S''", 'point', { tool: 'ruler', free: true });
    const T = f(0, v), axis = G.add2(T, { x: 0, y: -4 });
    sb.addLine(ph, "Kroz S'' osa tijela", `Okomito na osu x.`, { x: Cx.x, y: CH.y + r + 6 }, axis, 'axis', '', Object.assign(gd.perpX(monge, Cx.x), { from: Cx }));
    const kota = (n, p, from, giv, show, why) => sb.addPoint(ph, `Od ${sb.nameAt(from)} nanesi ${show} → ${n}`, why || `Kota sa slike.`, p, n, 'point', { tool: 'ruler', measure: Object.assign({ given: giv, show, destA: from, destB: p }) });
    kota("V''", T, Cx, 'v', `v = ${v}`, `Visina tijela.`);
    kota("A''", f(-r, 0), Cx, 'r', `Ø : 2 = ${r}`, `Poluprečnik osnove lijevo.`);
    kota("B''", f(r, 0), Cx, 'r', `Ø : 2 = ${r}`, `Poluprečnik osnove desno.`);
    const line = (a, bb, t, st = 'construction') => sb.addLine(ph, t, `Kontura nacrta.`, a, bb, st, '', gd.ruler);
    if (isCone) { line(f(-r, 0), T, "Spoji A'' i V''"); line(f(r, 0), T, "Spoji B'' i V''"); }
    const api = {
      c, f, h, b, rad, X, kota, line, ph, S, T,
      level: (p, z, to, t) => sb.addLine(ph, t, `Visina sa slike.`, p, to, 'construction', '', gd.parX(monge)),
      vertical: (p, q, t) => sb.addLine(ph, t, `Okomito na osu x.`, p, q, 'construction', '', gd.perpX(monge, p.x))
    };
    const out = shape(api);

    // Tlocrt: osnova, pa svaka tačka preko kružnice na svojoj visini
    const pt = 'Tlocrt i bokocrt';
    sb.addPoint(pt, "Izaberi mjesto za S' na osi tijela", `Udaljenost od F nije zadana.`, CH, "S'", 'point', { tool: 'ruler', free: true });
    sb.addCircle(pt, `Kružnica osnove oko S', r = ${r} mm`, `Osnova leži u H.`, CH, r, 'circle', '', { measure: { given: 'r', show: 'Ø : 2', destA: CH } });
    sb.addLine(pt, "Iz S' horizontala do ose P'", `Prenos ose u bokocrt.`, CH, monge.Y(S.y), 'construction', '', gd.parX(monge));
    M.turnY(sb, monge, pt, 'S', S.y);
    sb.addPoint(pt, "Označi S'''", `Osa tijela u bokocrtu.`, CB, "S'''");
    sb.addLine(pt, "Kroz S''' osa tijela", `Okomito na osu x.`, CB, b(0, v + 4), 'axis', '', gd.perpX(monge, CB.x));
    const lv = {};
    out.rows.forEach(({ name, x, z }) => {
      const y = Math.sqrt(Math.max(0, rad(z) ** 2 - x * x)), ph2 = `Tačke ${name}`, P = f(x, z), one = y < 1e-6;
      const lab = m => (one ? [`${name}${m}`] : [`${name}ₐ${m}`, `${name}ᵦ${m}`]), ys = one ? [0] : [y, -y];
      if (isCone && z > EPS && !lv[z]) {
        const e = f(rad(z), z), o = f(0, z), k = sb.freeName('e'), j = sb.freeName('o');
        sb.addLine(ph2, `Kroz ${name}'' horizontala do bokocrta`, `Ravan na toj visini siječe stožac po kružnici.`, x > 0 ? P : P, b(0, z), 'construction', '', gd.parX(monge));
        sb.addPoint(ph2, `Označi ${k} na konturi`, `Kraj te kružnice u nacrtu.`, e, k);
        sb.addPoint(ph2, `Označi ${j} na osi`, `Središte te kružnice u nacrtu.`, o, j);
        sb.addCircle(ph2, `Kružnica oko S' otvorom |${j}${k}|`, `Poluprečnik na visini z = ${G.fmt(z)} mm.`, CH, rad(z), 'circle', '', { measure: { a: o, b: e, destA: CH } });
        lv[z] = true;
      } else if (z > EPS && !lv[`${name}`]) {
        sb.addLine(ph2, `Kroz ${name}'' horizontala do bokocrta`, `Visina se prenosi.`, P, b(0, z), 'construction', '', gd.parX(monge));
      }
      if (one) {
        if (G.dist2(P, h(x, 0)) > EPS && Math.abs(x) > EPS) sb.addLine(ph2, `Vertikala iz ${name}'' na kružnicu`, `Dodiruje je u jednoj tački.`, P, h(x, 0), 'construction', '', gd.perpX(monge, P.x));
      } else if (Math.abs(x) > EPS) sb.addLine(ph2, `Vertikala iz ${name}'' kroz kružnicu`, `Siječe je u dvije tačke, ispred i iza ose.`, P, h(x, y), 'construction', '', gd.perpX(monge, P.x));
      ys.forEach((yy, i) => sb.addPoint(ph2, `Označi ${lab("'")[i]}`, `Presjek vertikale i kružnice.`, h(x, yy), lab("'")[i]));
      if (!one && Math.abs(x) > EPS) { const m = sb.freeName('m'); sb.addLine(ph2, `Kroz S' horizontala do te vertikale`, `Da izmjerimo udaljenost od ose.`, CH, h(x, 0), 'construction', '', gd.parX(monge)); sb.addPoint(ph2, `Označi ${m}`, `Presjek ose i vertikale.`, h(x, 0), m); }
      const base = b(0, z);
      ys.forEach((yy, i) => {
        if (one) { sb.addPoint(ph2, `Označi ${lab("'''")[i]}`, `Na osi tijela.`, base, lab("'''")[i]); return; }
        {
          const bn = `n${G.fmt(z)}`;
          if (z > EPS && !sb.nameAt(base)) sb.addPoint(ph2, `Označi ${bn} na osi bokocrta`, `Presjek horizontale i ose.`, base, bn);
          if (z > EPS && yy > 0) sb.addLine(ph2, `Produži horizontalu kroz bokocrt`, `Na njoj su obje tačke.`, b(-y - 3, z), b(y + 3, z), 'construction', '', Object.assign(gd.parX(monge), { from: base }));
        }
        sb.addPoint(ph2, `Udaljenost od ose nanesi u bokocrt → ${lab("'''")[i]}`, `Uzeta iz tlocrta.`, b(yy, z), lab("'''")[i], 'point', { tool: 'compass', measure: { a: h(x, 0), b: h(x, yy), destA: base, destB: b(yy, z) } });
      });
    });
    out.draw(api);
  }

  const range = (a, b, n) => [...Array(n + 1).keys()].map(i => a + (b - a) * i / n);
  // Kriva u tlocrtu i bokocrtu: niz (x, z, znak y) uzoraka koji sadrži i konstruisane tačke
  const track = (api, list) => ({ H: list.map(([x, z, s]) => api.h(x, s * Math.sqrt(Math.max(0, api.rad(z) ** 2 - x * x)))), B: list.map(([x, z, s]) => api.b(s * Math.sqrt(Math.max(0, api.rad(z) ** 2 - x * x)), z)) });

  // Debeli luk oko S' između dvije označene tačke tlocrta na istoj visini
  function rim(api, x1, x2, z, s1, s2, title) {
    const y = x => Math.sqrt(api.rad(z) ** 2 - x * x), a = api.h(x1, s1 * y(x1)), b = api.h(x2, s2 * y(x2));
    api.c.sb.addArc('Izvlačenje tlocrta i bokocrta', title, `Debelom linijom, istim otvorom kao kružnica na toj visini.`, api.h(0, 0), api.rad(z), a, b, 'visible');
  }

  function coneSlot(api) {
    const { c, f, kota, line, level, vertical, rad } = api, { sb, sp } = c, { r, v, zLijevo: z1, zDesno: z2, izrezVisina: q, izrezLijevo: l, izrezDesno: d } = sp;
    const O = f(0, 0), xl = -rad(z1), xr = rad(z2), xs = z => -l + z * r / v;
    const put = (n, p, why) => sb.addPoint(api.ph, `Označi ${n}''`, why, p, `${n}''`);
    const tick = (n, z, giv, to, t) => { kota(n, f(0, z), O, giv, `${z} mm`); level(f(0, z), z, to, t); };
    tick('u', z1, 'zLijevo', f(xl, z1), 'Horizontala do lijeve konture'); put('1', f(xl, z1), `Početak kosog reza.`);
    tick('w', z2, 'zDesno', f(xr, z2), 'Horizontala do desne konture'); put('5', f(xr, z2), `Kraj kosog reza.`);
    line(f(xl, z1), f(xr, z2), "Spoji 1'' i 5'' → kosi rez", 'visible');
    kota("6''", f(-l, 0), O, 'izrezLijevo', `${l} mm`); kota("10''", f(d, 0), O, 'izrezDesno', `${d} mm`);
    kota('t', f(0, q), O, 'izrezVisina', `${q} mm`);
    level(f(0, q), q, f(d + 3, q), 'Horizontala izreza udesno'); level(f(0, q), q, f(xs(q) - 3, q), 'Horizontala izreza ulijevo');
    sb.addLine(api.ph, "Kroz 6'' paralela sa lijevom konturom", `Na slici su oba ugla označena sa α.`, f(-l, 0), G.add2(f(xs(q), q), G.scale2(G.norm2(G.sub2(f(xs(q), q), f(-l, 0))), 3)), 'construction', '', gd.par(f(-r, 0), api.T, "∥ A''V''"));
    vertical(f(d, 0), f(d, q + 3), "Kroz 10'' vertikala");
    put('8', f(xs(q), q), `Presjek kose i horizontale.`); put('9', f(d, q), `Presjek vertikale i horizontale.`);
    [[-l, 0, xs(q), q, '6', '8'], [xs(q), q, d, q, '8', '9'], [d, q, d, 0, '9', '10']].forEach(([a, b, x, y, m, n]) => line(f(a, b), f(x, y), `Izvuci ivicu izreza ${m}''–${n}''`, 'visible'));
    const zAt = x => z1 + (z2 - z1) * (x - xl) / (xr - xl), mid = [xl * 0.5, 0, xr * 0.5];
    mid.forEach((x, i) => { sb.addPoint(api.ph, `Izaberi tačku ${i + 2}'' na kosom rezu`, `Međutačka po izboru.`, f(x, zAt(x)), `${i + 2}''`, 'point', { tool: 'ruler', free: true }); });
    sb.addPoint(api.ph, "Izaberi tačku 7'' na kosoj ivici izreza", `Međutačka po izboru.`, f(xs(q / 2), q / 2), "7''", 'point', { tool: 'ruler', free: true });
    sb.addPoint(api.ph, "Izaberi tačku 11'' na vertikalnoj ivici izreza", `Međutačka po izboru.`, f(d, q / 2), "11''", 'point', { tool: 'ruler', free: true });
    const rows = [['1', xl, z1], ...mid.map((x, i) => [`${i + 2}`, x, zAt(x)]), ['5', xr, z2], ['6', -l, 0], ['7', xs(q / 2), q / 2], ['8', xs(q), q], ['9', d, q], ['11', d, q / 2], ['10', d, 0]].map(([name, x, z]) => ({ name, x, z }));
    return { rows, draw() {
      const ph = 'Izvlačenje tlocrta i bokocrta', xsn = range(xl, xr, 24).concat(mid).sort((a, b) => a - b);
      const el = track(api, xsn.map(x => [x, zAt(x), 1]).concat(xsn.slice().reverse().map(x => [x, zAt(x), -1])));
      M.emitCurve(sb, ph, 'Elipsa kosog reza u tlocrtu', el.H, true); M.emitCurve(sb, ph, 'Elipsa kosog reza u bokocrtu', el.B, true);
      const zs = range(0, q, 6);
      [1, -1].forEach((s, i) => {
        const w = i ? 'iza' : 'ispred', p = track(api, zs.map(z => [xs(z), z, s])), h = track(api, zs.map(z => [d, z, s]));
        M.emitCurve(sb, ph, `Parabola lijevog zida izreza u tlocrtu, ${w} ose`, p.H, false); M.emitCurve(sb, ph, `Parabola u bokocrtu, ${w} ose`, p.B, false, 'hidden');
        M.emitCurve(sb, ph, `Hiperbola desnog zida izreza u bokocrtu, ${w} ose`, h.B, false);
        sb.addLine(ph, `Desni zid izreza u tlocrtu, ${w} ose`, `Zid je okomit na F i H, pa je u tlocrtu duž.`, h.H[0], h.H[h.H.length - 1], 'visible', '', gd.ruler);
      });
      rim(api, -l, -l, 0, 1, -1, 'Lijevi luk osnove u tlocrtu'); rim(api, d, d, 0, 1, -1, 'Desni luk osnove u tlocrtu');
      [1, -1].forEach(s => rim(api, xs(q), d, q, s, s, `Luk gornjeg ruba izreza u tlocrtu, ${s > 0 ? 'ispred' : 'iza'} ose`));
      sb.addLine(ph, 'Osnova u bokocrtu', `Vidljivi rub osnove.`, api.b(r, 0), api.b(-r, 0), 'visible', '', { tool: 'ruler', from: api.b(0, 0), measure: { given: 'r', show: 'Ø : 2', destA: api.b(0, 0), destB: api.b(r, 0) } });
      const z0 = zAt(0);
      [1, -1].forEach(s => sb.addLine(ph, `Kontura stošca u bokocrtu ${s > 0 ? 'lijevo' : 'desno'}`, `Od osnove do kosog reza.`, api.b(s * r, 0), api.b(s * rad(z0), z0), 'visible', '', gd.ruler));
    } };
  }

  function coneApex(api) {
    const { c, f, kota, line, level, rad } = api, { sb, sp } = c, { r, v, rub1, rub2, visina: q, desno: d, alpha } = sp, O = f(0, 0), A = f(-r, 0);
    const x1 = -r + rub1, x2 = x1 + rub2, xs = z => x1 + z * r / v, tan = Math.tan(G.deg2rad(alpha)), zs = x => (x - x2) * tan, zc = v * (1 - d / r);
    const put = (n, p, why) => sb.addPoint(api.ph, `Označi ${n}''`, why, p, `${n}''`);
    kota("1''", f(x1, 0), A, 'rub1', `${rub1} mm`); kota("7''", f(x2, 0), f(x1, 0), 'rub2', `${rub2} mm`); kota('d', f(d, 0), O, 'desno', `${d} mm`); kota('u', f(0, q), O, 'visina', `${q} mm`);
    level(f(0, q), q, f(xs(q) - 3, q), 'Horizontala na visini 40 ulijevo');
    sb.addLine(api.ph, "Kroz 1'' paralela sa lijevom konturom", `Zid je na slici paralelan izvodnici.`, f(x1, 0), G.add2(f(xs(q), q), G.scale2(G.norm2(G.sub2(f(xs(q), q), f(x1, 0))), 3)), 'construction', '', gd.par(A, api.T, "∥ A''V''"));
    put('3', f(xs(q), q), `Prelom zida.`);
    line(f(x1, 0), f(xs(q), q), "Izvuci 1''–3''", 'visible'); line(f(xs(q), q), api.T, "Izvuci 3''–V''", 'visible');
    sb.addLine(api.ph, "Kroz d vertikala do desne konture", `Vertikalni rez.`, f(d, 0), f(d, zc), 'construction', '', gd.perpX(c.monge, f(d, 0).x)); put('6', f(d, zc), `Presjek vertikale i konture.`);
    sb.addLine(api.ph, `Kroz 7'' pod ${alpha}° do vertikale`, `Ugao α očitan sa slike.`, f(x2, 0), G.add2(f(d, zs(d)), { x: 2, y: -2 * tan }), 'construction', '', { tool: 'setsquare', angleTo: { deg: alpha, name: `sa slike: α = ${alpha}°` } });
    put('5', f(d, zs(d)), `Presjek kosog i vertikalnog reza.`);
    line(f(x2, 0), f(d, zs(d)), "Izvuci 7''–5''", 'visible'); line(f(d, zs(d)), f(d, zc), "Izvuci 5''–6''", 'visible'); line(f(d, zc), api.T, "Izvuci 6''–V''", 'visible');
    const free = (n, x, z, w) => sb.addPoint(api.ph, `Izaberi tačku ${n}'' na ${w}`, `Međutačka po izboru.`, f(x, z), `${n}''`, 'point', { tool: 'ruler', free: true });
    free('2', xs(q / 2), q / 2, 'lijevom zidu'); free('8', 0, zs(0), 'kosom rezu'); free('9', d, (zs(d) + zc) / 2, 'vertikalnom rezu');
    const rows = [['1', x1, 0], ['2', xs(q / 2), q / 2], ['3', xs(q), q], ['7', x2, 0], ['8', 0, zs(0)], ['5', d, zs(d)], ['9', d, (zs(d) + zc) / 2], ['6', d, zc]].map(([name, x, z]) => ({ name, x, z }));
    return { rows, draw() {
      const ph = 'Izvlačenje tlocrta i bokocrta';
      sb.addPoint(ph, "V' se poklapa sa S'", `Vrh je iznad središta.`, api.h(0, 0), "V'");
      sb.addLine(ph, "Horizontala iz V'' u bokocrt", `Visina vrha.`, api.T, api.b(0, v), 'construction', '', gd.parX(c.monge)); sb.addPoint(ph, "Označi V'''", `Na osi tijela.`, api.b(0, v), "V'''");
      const z1 = range(0, q, 8), x = range(x2, d, 12).concat(0).sort((a, b) => a - b), z2 = range(zs(d), zc, 8);
      [1, -1].forEach((s, i) => {
        const w = i ? 'iza ose' : 'ispred ose', a = track(api, z1.map(z => [xs(z), z, s])), e = track(api, x.map(q2 => [q2, zs(q2), s]));
        M.emitCurve(sb, ph, `Parabola lijevog zida u tlocrtu, ${w}`, a.H, false); M.emitCurve(sb, ph, `Parabola lijevog zida u bokocrtu, ${w}`, a.B, false);
        [['H', "'"], ['B', "'''"]].forEach(([k, m]) => sb.addLine(ph, `Spoji 3${i ? 'ᵦ' : 'ₐ'}${m} i V${m}`, `Ravnina kroz vrh siječe stožac po izvodnici.`, a[k][a[k].length - 1], k === 'H' ? api.h(0, 0) : api.b(0, v), 'visible', '', gd.ruler));
        M.emitCurve(sb, ph, `Kosi rez u tlocrtu, ${w}`, e.H, false); M.emitCurve(sb, ph, `Kosi rez u bokocrtu, ${w}`, e.B, false, 'hidden');
      });
      const g = track(api, z2.map(z => [d, z, 1]).concat(z2.slice().reverse().map(z => [d, z, -1])));
      M.emitCurve(sb, ph, 'Hiperbola vertikalnog reza u bokocrtu', g.B, false, 'hidden');
      const y = (xx, z) => Math.sqrt(rad(z) ** 2 - xx * xx);
      sb.addLine(ph, 'Vertikalni rez u tlocrtu', `Vidi se kao duž.`, api.h(d, y(d, zs(d))), api.h(d, -y(d, zs(d))), 'visible', '', gd.ruler);
      [[x1, '1'], [x2, '7']].forEach(([xx, n]) => { sb.addLine(ph, `Rub osnove ${n}ₐ'–${n}ᵦ' u tlocrtu`, `Presjek zida i osnove.`, api.h(xx, y(xx, 0)), api.h(xx, -y(xx, 0)), n === '1' ? 'visible' : 'hidden', '', gd.ruler); });
      [1, -1].forEach(s => rim(api, x1, x2, 0, s, s, `Luk osnove u tlocrtu, ${s > 0 ? 'ispred' : 'iza'} ose`));
      sb.addLine(ph, 'Osnova u bokocrtu', `Vidljivi dio osnove.`, api.b(y(x2, 0), 0), api.b(-y(x2, 0), 0), 'visible', '', gd.ruler);
    } };
  }

  function cylCut(api) {
    const { c, f, kota, line, level, vertical } = api, { sb, sp, monge } = c, { r, v, pad, osa, R } = sp, O = f(0, 0), B = f(r, 0);
    const zAt = x => v - pad * (x + r) / (2 * r), xc = r - R, ph = api.ph;
    const put = (n, p, why) => sb.addPoint(ph, `Označi ${n}''`, why, p, `${n}''`);
    vertical(f(-r, 0), f(-r, v + 3), "Kroz A'' vertikala"); vertical(B, f(r, v + 3), "Kroz B'' vertikala");
    level(api.T, v, f(-r, v), "Kroz V'' horizontala ulijevo"); level(api.T, v, f(r, v), "Kroz V'' horizontala udesno");
    put('1', f(-r, v), `Gornji lijevi ugao.`); sb.addPoint(ph, 'Označi g', `Gornji desni ugao.`, f(r, v), 'g');
    kota('p', f(r, v - pad), f(r, v), 'pad', `${pad} mm`); line(f(-r, v), f(r, v - pad), "Spoji 1'' i p → kosi rez");
    kota('c', f(r, osa), B, 'osa', `${osa} mm`, `Osa valjkaste plohe.`);
    sb.addArc(ph, `Šestarom iz c, R = ${R} mm`, `Valjkasta ploha se u nacrtu vidi kao luk.`, f(r, osa), R, f(r, osa - R), f(xc, osa), 'arc', '', { measure: { given: 'R', destA: f(r, osa) } });
    level(f(r, osa), osa, f(xc - 3, osa), 'Kroz c horizontala ulijevo');
    put('5', f(xc, osa), `Kraj luka na horizontali kroz c.`); put('8', f(r, osa - R), `Kraj luka na desnoj konturi.`);
    vertical(f(xc, osa), f(xc, zAt(xc) + 3), "Kroz 5'' vertikala do kosog reza"); put('4', f(xc, zAt(xc)), `Presjek vertikale i kosog reza.`);
    line(f(-r, 0), f(-r, v), "Izvuci lijevu konturu", 'visible'); line(f(-r, v), f(xc, zAt(xc)), "Izvuci 1''–4''", 'visible'); line(f(xc, zAt(xc)), f(xc, osa), "Izvuci 4''–5''", 'visible'); line(f(r, osa - R), B, "Izvuci 8''–B''", 'visible'); line(f(-r, 0), B, "Izvuci osnovu A''–B''", 'visible');
    const free = (n, x, z, w) => sb.addPoint(ph, `Izaberi tačku ${n}'' na ${w}`, `Međutačka po izboru.`, f(x, z), `${n}''`, 'point', { tool: 'ruler', free: true });
    const arc = t => [r - R * Math.cos(t), osa - R * Math.sin(t)], a30 = arc(Math.PI / 6), a60 = arc(Math.PI / 3);
    free('2', -r / 2, zAt(-r / 2), 'kosom rezu'); free('3', 0, zAt(0), 'kosom rezu'); free('6', ...a30, 'luku'); free('7', ...a60, 'luku');
    const rows = [['1', -r, v], ['2', -r / 2, zAt(-r / 2)], ['3', 0, zAt(0)], ['4', xc, zAt(xc)], ['5', xc, osa], ['6', ...a30], ['7', ...a60], ['8', r, osa - R]].map(([name, x, z]) => ({ name, x, z }));
    return { rows, draw() {
      const p2 = 'Izvlačenje tlocrta i bokocrta', y = x => Math.sqrt(r * r - x * x);
      sb.addCircle(p2, 'Izvuci kružnicu tlocrta', `Kontura valjka odozgo.`, api.h(0, 0), r, 'visible', '', { measure: { given: 'r', show: 'Ø : 2', destA: api.h(0, 0) } });
      sb.addLine(p2, "Spoji 4ₐ' i 4ᵦ'", `Vertikalni rez u tlocrtu.`, api.h(xc, y(xc)), api.h(xc, -y(xc)), 'visible', '', gd.ruler);
      const xs = range(-r, xc, 24).concat(-r / 2, 0).sort((a, b) => a - b), el = track(api, xs.slice().reverse().map(x => [x, zAt(x), 1]).concat(xs.map(x => [x, zAt(x), -1])));
      M.emitCurve(sb, p2, 'Elipsa kosog reza u bokocrtu', el.B, false);
      sb.addLine(p2, "Spoji 4ₐ''' i 4ᵦ'''", `Ivica između kosog i vertikalnog reza.`, api.b(y(xc), zAt(xc)), api.b(-y(xc), zAt(xc)), 'hidden', '', gd.ruler);
      [1, -1].forEach((s, i) => sb.addLine(p2, `Spoji 4${'ₐᵦ'[i]}''' i 5${'ₐᵦ'[i]}'''`, `Vertikalni rez.`, api.b(s * y(xc), zAt(xc)), api.b(s * y(xc), osa), 'hidden', '', gd.ruler));
      const ts = range(0, Math.PI / 2, 18), cu = track(api, ts.map(t => [...arc(t), 1]).concat(ts.slice().reverse().map(t => [...arc(t), -1])));
      M.emitCurve(sb, p2, 'Kriva valjkastog izreza u bokocrtu', cu.B, false, 'hidden');
      const g = { given: 'r', show: 'Ø : 2', destA: api.b(0, 0), destB: api.b(r, 0) };
      sb.addLine(p2, 'Osnova u bokocrtu, po Ø : 2 od ose', `Donji rub.`, api.b(r, 0), api.b(-r, 0), 'visible', '', { tool: 'ruler', from: api.b(0, 0), measure: g });
      [1, -1].forEach(s => sb.addLine(p2, `Kontura valjka u bokocrtu ${s > 0 ? 'lijevo' : 'desno'}`, `Do elipse kosog reza.`, api.b(s * r, 0), api.b(s * r, zAt(0)), 'visible', '', gd.perpX(monge, api.b(s * r, 0).x)));
    } };
  }

  function solve(task) {
    const run = KINDS[task.spec.kind];
    if (!run) throw new Error(`Nepoznat tip presjeka: ${task.spec.kind}`);
    const c = begin(task);
    run(c);
    const notes = task.scanMissing ? [{ level: 'warn', text: 'Stranica ovog zadatka nedostaje u skeniranoj zbirci — provjeri brojeve u svojoj knjizi.' }] : [];
    return { title: task.title, notes, monge: c.monge, steps: c.sb.steps, given: c.given };
  }

  return { solve };
})();
