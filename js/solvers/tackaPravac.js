/* ==========================================================================
   tackaPravac.js — II i III grafički rad (3.1–3.46): tačke i pravci u kosoj i
   ortogonalnoj projekciji, presjek trouglova, presjek ravni u 1. oktantu.
   ========================================================================== */

window.KGSolverTackaPravac = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const gd = M.guide;
  const EPS = M.EPS;
  const AX = ['x', 'y', 'z'];
  const unit = k => ({ x: k === 'x' ? 1 : 0, y: k === 'y' ? 1 : 0, z: k === 'z' ? 1 : 0 });

  // Kosa projekcija: crtanje po osama
  function oblique(sb, monge, ob, yScale = 1) {
    const O = ob.O, pr = ob.project;
    const axis = k => gd.par(O, pr(G.scale3(unit(k), 40)), `∥ osi ${k}`);
    const ratio = k => (k === 'y' && yScale !== 1 ? yScale : undefined);
    const api = {
      pr,
      // Odmjeri koordinatu na osi
      tick(ph, k, v, label, given, show) {
        const p = pr(G.scale3(unit(k), v));
        if (Math.abs(v) < EPS || sb.isMarked(p, label)) return p;
        sb.addPoint(ph, `Od O po osi ${k} nanesi ${G.fmt(v)} mm → ${label}`, v < 0 ? `Negativan smjer ose.` : `Pozitivan smjer ose.`, p, label, 'point', { tool: 'ruler', measure: { given, show, ratio: ratio(k), destA: O, destB: p } });
        return p;
      },
      // Od tačke A paralelno sa osom k za v
      move(ph, k, A, aName, v, bName, given) {
        const a = pr(A), B = G.add3(A, G.scale3(unit(k), v)), b = pr(B);
        if (Math.abs(v) > EPS) sb.addLine(ph, `Iz ${aName} paralela sa osom ${k} dužine ${G.fmt(Math.abs(v))} mm → ${bName}`, `Koordinata ${k}.`, a, b, 'construction', '', Object.assign(axis(k), { measure: given ? { given, ratio: ratio(k), destA: a, destB: b } : undefined }));
        return B;
      },
      par(ph, title, why, A, B, k, style = 'construction', label = '') {
        if (G.dist2(pr(A), pr(B)) > EPS) sb.addLine(ph, title, why, pr(A), pr(B), style, label, axis(k));
      },
      mark(ph, label, P, why, style = 'point') {
        if (!sb.isMarked(pr(P), label)) sb.addPoint(ph, `Označi ${label}`, why, pr(P), label, style);
      }
    };
    return api;
  }

  // Okviri tri projekcijske ravni: ±b na svakoj osi, pa paralele
  function planeFrames(sb, d, b) {
    const ph = 'Okviri projekcijskih ravni';
    const P = (k, v) => G.scale3(unit(k), v);
    AX.forEach(k => [1, -1].forEach(s => d.tick(ph, k, s * b, `${s > 0 ? '+' : '−'}${k}`, 'bounds', 'odsječak')));
    [['H', 'x', 'y'], ['F', 'x', 'z'], ['P', 'y', 'z']].forEach(([w, u, v]) => {
      [[u, v], [v, u]].forEach(([at, along]) => [1, -1].forEach(s => {
        const c = P(at, s * b);
        const g = d.pr(c);
        sb.addLine(ph, `Ravan ${w}: kroz ${s > 0 ? '+' : '−'}${at} paralela sa osom ${along}`, `Ivica okvira, po ${b} mm na obje strane.`, d.pr(G.add3(c, P(along, -b))), d.pr(G.add3(c, P(along, b))), 'construction', '',
          Object.assign(gd.par(d.pr(P(along, -b)), d.pr(P(along, b)), `∥ osi ${along}`), { from: g, measure: { given: 'bounds', show: 'odsječak', destA: g, destB: d.pr(G.add3(c, P(along, b))) } }));
      }));
    });
  }

  // Tačka u kosoj projekciji sa sve tri projekcije
  function obliquePoint(sb, d, n, P) {
    const ph = `Tačka ${n}(${P.x}, ${P.y}, ${P.z})`;
    const X = { x: P.x, y: 0, z: 0 }, H = { x: P.x, y: P.y, z: 0 }, F = { x: P.x, y: 0, z: P.z }, S = { x: 0, y: P.y, z: P.z }, Y = { x: 0, y: P.y, z: 0 };
    d.tick(ph, 'x', P.x, `${n}x`, `x(${n})`);
    const xn = Math.abs(P.x) > EPS ? `${n}x` : 'O';
    d.move(ph, 'y', X, xn, P.y, `${n}'`, `y(${n})`);
    d.mark(ph, `${n}'`, H, `Prva projekcija, u ravni H.`);
    d.move(ph, 'z', H, `${n}'`, P.z, n, `z(${n})`);
    d.mark(ph, n, P, `Tačka u prostoru.`, 'origin');
    d.move(ph, 'z', X, xn, P.z, `${n}''`, `z(${n})`);
    d.mark(ph, `${n}''`, F, `Druga projekcija, u ravni F.`);
    d.par(ph, `Spoji ${n} i ${n}''`, `Zraka je paralelna sa osom y.`, P, F, 'y');
    // Treća projekcija: y na osi y, pa z
    d.tick(ph, 'y', P.y, `${n}y`, `y(${n})`);
    d.move(ph, 'z', Y, Math.abs(P.y) > EPS ? `${n}y` : 'O', P.z, `${n}'''`, `z(${n})`);
    d.mark(ph, `${n}'''`, S, `Treća projekcija, u ravni P.`);
    d.par(ph, `Spoji ${n} i ${n}'''`, `Zraka je paralelna sa osom x.`, P, S, 'x');
  }

  const start = (task, axes) => {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy), sb = SB.create(monge);
    if (axes) sb.addMongeAxes(...axes);
    return { monge, sb };
  };

  // Pravac AB sa prodorima kroz H, F, P: parametar t, tačka i zid
  function piercings(A, B) {
    const dir = G.sub3(B, A), at = t => G.add3(A, G.scale3(dir, t));
    const list = [['PH', 'z', 'H'], ['PF', 'y', 'F'], ['PP', 'x', 'P']].filter(([, k]) => Math.abs(dir[k]) > 1e-9)
      .map(([name, k, wall]) => ({ name, k, wall, t: -A[k] / dir[k], P: at(-A[k] / dir[k]) }));
    const ts = list.map(p => p.t).concat(0, 1);
    return { at, list, lo: Math.min(...ts) - 0.35, hi: Math.max(...ts) + 0.35 };
  }

  // Podijeli [lo, hi] tačkama i svaki dio izvuci puno ili isprekidano
  function drawByVisibility(sb, ph, name, cuts, lo, hi, project, at, visible) {
    const ts = [lo, ...cuts.slice().sort((a, b) => a - b), hi];
    ts.slice(1).forEach((t, i) => {
      if (t - ts[i] < 1e-6) return;
      const v = visible(at((t + ts[i]) / 2));
      sb.addLine(ph, `${v ? 'Vidljivi' : 'Nevidljivi'} dio ${name} (${i + 1})`, v ? `Puna debela linija.` : `Isprekidano: zaklanja ga projekcijska ravan.`, project(at(ts[i])), project(at(t)), v ? 'visible' : 'hidden', '', gd.ruler);
    });
  }

  const KINDS = {
    oblique_points(task, sp) {
      const { monge, sb } = start(task), b = sp.bounds;
      const d = oblique(sb, monge, sb.addObliqueAxes(b + 6, b + 6, b + 6, sp.angleDeg, 1));
      planeFrames(sb, d, b);
      Object.keys(sp.points).forEach(n => obliquePoint(sb, d, n, sp.points[n]));
      return { monge, sb };
    },

    ortho3_points(task, sp) {
      const { monge, sb } = start(task, [110, 110, 100, 100]), p = sp.points;
      Object.keys(p).forEach(n => {
        const ph = `Tačka ${n}(${p[n].x}, ${p[n].y}, ${p[n].z})`;
        sb.addMongePoint(ph, n, p[n]);
        M.profilePoint(sb, monge, ph, n, p[n]);
      });
      const S = q => ({ x: monge.x0 - q.y, y: monge.y0 - q.z });
      (sp.segments || []).forEach(([a, b]) => [["'", monge.H], ["''", monge.F], ["'''", S]].forEach(([m, f]) =>
        sb.addLine(`Duž ${a}${b}`, `Spoji ${a}${m} i ${b}${m}`, `Projekcija duži.`, f(p[a]), f(p[b]), 'visible', '', gd.ruler)));
      return { monge, sb };
    },

    oblique_line_pierce(task, sp) {
      const { monge, sb } = start(task), b = sp.bounds;
      const d = oblique(sb, monge, sb.addObliqueAxes(b + 12, b + 12, b + 12, sp.angleDeg, 1));
      planeFrames(sb, d, b);
      obliquePoint(sb, d, 'A', sp.A);
      obliquePoint(sb, d, 'B', sp.B);
      const { at, list, lo, hi } = piercings(sp.A, sp.B), ph = 'Pravac a i njegove projekcije';
      const line = (title, why, flat, label) => sb.addLine(ph, title, why, d.pr(flat(at(lo))), d.pr(flat(at(hi))), 'construction', label, gd.ruler);
      line('Spoji A i B → a', `Pravac u prostoru.`, P => P, 'a');
      line("Spoji A' i B' → a'", `Prva projekcija pravca.`, P => ({ x: P.x, y: P.y, z: 0 }), "a'");
      line("Spoji A'' i B'' → a''", `Druga projekcija pravca.`, P => ({ x: P.x, y: 0, z: P.z }), "a''");
      line("Spoji A''' i B''' → a'''", `Treća projekcija pravca.`, P => ({ x: 0, y: P.y, z: P.z }), "a'''");
      const proj = { H: "a'", F: "a''", P: "a'''" };
      list.forEach(q => sb.addPoint('Prodori', `${q.name} = a ∩ ${proj[q.wall]}`, `Tu pravac probada ravan ${q.wall}.`, d.pr(q.P), q.name));
      // U prvom oktantu se pravac vidi; iza bilo koje od neprovidnih ravni ne
      drawByVisibility(sb, 'Vidljivost pravca a', 'pravca a', list.map(q => q.t), lo, hi, d.pr, at, P => P.x >= -1e-6 && P.y >= -1e-6 && P.z >= -1e-6);
      return { monge, sb };
    },

    ortho3_line_pierce(task, sp) {
      const { monge, sb } = start(task, [115, 115, 100, 100]);
      const S = q => ({ x: monge.x0 - q.y, y: monge.y0 - q.z });
      const views = [["'", monge.H, 'z'], ["''", monge.F, 'y'], ["'''", S, 'x']];
      ['A', 'B'].forEach(n => { sb.addMongePoint(`Tačka ${n}`, n, sp[n]); M.profilePoint(sb, monge, `Tačka ${n}`, n, sp[n]); });
      const { at, list, lo, hi } = piercings(sp.A, sp.B);
      views.forEach(([m, f]) => sb.addLine('Tri projekcije pravca a', `Spoji A${m} i B${m} → a${m}`, `Produži na obje strane.`, f(at(lo)), f(at(hi)), 'construction', `a${m}`, gd.ruler));
      list.forEach(({ name, wall, P }) => {
        const ph = `Prodor ${name} kroz ${wall}`, h = monge.H(P), f = monge.F(P), s = S(P);
        const pt = (m, p, why) => sb.addPoint(ph, `Označi ${name}${m}`, why, p, `${name}${m}`);
        const up = (a, b, t) => { if (G.dist2(a, b) > EPS) sb.addLine(ph, t, `Presjek je tražena projekcija.`, a, b, 'construction', '', gd.perpX(monge, a.x)); };
        const side = (a, b, t) => { if (G.dist2(a, b) > EPS) sb.addLine(ph, t, `Visina se prenosi horizontalno.`, a, b, 'construction', '', gd.parX(monge)); };
        if (wall === 'H') {
          pt("''", f, `z = 0: presjek a'' i ose x.`);
          up(f, h, `Vertikala iz ${name}'' na a'`);
          pt("'", h, `Presjek vertikale i a'.`);
          pt("'''", s, `z = 0: presjek a''' i ose x.`);
        } else if (wall === 'F') {
          pt("'", h, `y = 0: presjek a' i ose x.`);
          up(h, f, `Vertikala iz ${name}' na a''`);
          pt("''", f, `Presjek vertikale i a''.`);
          side(f, s, `Horizontala iz ${name}'' na a'''`);
          pt("'''", s, `y = 0: na osi P''.`);
        } else {
          pt("''", f, `x = 0: presjek a'' i ose P''.`);
          pt("'", h, `x = 0: presjek a' i ose P'.`);
          side(f, s, `Horizontala iz ${name}'' na a'''`);
          pt("'''", s, `Presjek horizontale i a'''.`);
        }
      });
      views.forEach(([m, f, k]) => drawByVisibility(sb, `Vidljivost a${m}`, `a${m}`, list.filter(q => q.k === k).map(q => q.t), lo, hi, f, at, P => P[k] >= 0));
      return { monge, sb };
    },

    triangle_intersection(task, sp) {
      const { monge, sb } = start(task, [45, 175, 120, 105]);
      const tri = [['A', 'B', 'C'], ['D', 'E', 'F']];
      tri.forEach(t => t.forEach(n => sb.addMongePoint(`Trougao ${t.join('')}`, n, sp[n])));
      const edges = t => t.map((n, i) => [n, t[(i + 1) % 3]]);
      const views = [["'", monge.H, 'z', 'H'], ["''", monge.F, 'y', 'F']];
      tri.forEach(t => views.forEach(([m, f]) => edges(t).forEach(([a, b]) =>
        sb.addLine(`Trougao ${t.join('')}`, `Spoji ${a}${m} i ${b}${m}`, `Tanko; vidljivost određujemo na kraju.`, f(sp[a]), f(sp[b]), 'construction', '', gd.ruler))));

      // Prodori stranica jednog trougla kroz drugi
      const inside = (X, t) => {
        const [A, B, C] = t.map(n => sp[n]), n = G.cross3(G.sub3(B, A), G.sub3(C, A));
        return [[A, B], [B, C], [C, A]].every(([P, Q]) => G.dot3(G.cross3(G.sub3(Q, P), G.sub3(X, P)), n) >= -1e-6 * G.dot3(n, n));
      };
      const hits = [];
      [[tri[0], tri[1]], [tri[1], tri[0]]].forEach(([src, dst]) => edges(src).forEach(([a, b]) => {
        const [P, Q, R] = dst.map(n => sp[n]), n = G.cross3(G.sub3(Q, P), G.sub3(R, P)), dir = G.sub3(sp[b], sp[a]), den = G.dot3(n, dir);
        if (Math.abs(den) < 1e-9) return;
        const t = G.dot3(n, G.sub3(P, sp[a])) / den, X = G.add3(sp[a], G.scale3(dir, t));
        if (t >= -1e-9 && t <= 1 + 1e-9 && inside(X, dst) && !hits.some(h => G.dist3(h.X, X) < 1e-3)) hits.push({ X, a, b, dst, t });
      }));

      hits.forEach((h, i) => M.emitEdgeThroughFace(sb, monge, `Prodor stranice ${h.a}${h.b} kroz ${h.dst.join('')}`,
        { A: sp[h.a], B: sp[h.b], a: h.a, b: h.b }, { pts: h.dst.map(n => sp[n]), names: h.dst }, h.X, `P${i + 1}`));
      if (hits.length >= 2) views.forEach(([m, f]) => sb.addLine('Presječnica trouglova', `Spoji P1${m} i P2${m}`, `Vidljiva je cijela: pripada objema plohama.`, f(hits[0].X), f(hits[1].X), 'visible', '', gd.ruler));

      // Vidljivost: stranica se dijeli na mjestima gdje je siječe slika druge stranice ili prodor
      views.forEach(([, f, k, w]) => [[tri[0], tri[1]], [tri[1], tri[0]]].forEach(([src, dst]) => edges(src).forEach(([a, b]) => {
        const A = sp[a], dir = G.sub3(sp[b], A), at = t => G.add3(A, G.scale3(dir, t)), D2 = G.sub2(f(sp[b]), f(A));
        const cuts = edges(dst).map(([c, d]) => {
          const X = G.intersectLines2(f(A), f(sp[b]), f(sp[c]), f(sp[d]));
          if (!X) return null;
          const E = G.sub2(f(sp[d]), f(sp[c])), s = G.dot2(G.sub2(X, f(sp[c])), E) / G.dot2(E, E);
          return s >= -1e-9 && s <= 1 + 1e-9 ? G.dot2(G.sub2(X, f(A)), D2) / G.dot2(D2, D2) : null;
        }).concat(hits.filter(h => h.a === a && h.b === b).map(h => h.t)).filter(t => t !== null && t > 1e-3 && t < 1 - 1e-3);
        const [P, Q, R] = dst.map(n => sp[n]), n = G.cross3(G.sub3(Q, P), G.sub3(R, P));
        drawByVisibility(sb, `Vidljivost u projekciji ${w}`, `stranice ${a}${b}`, cuts.filter((t, i) => cuts.findIndex(u => Math.abs(u - t) < 1e-3) === i), 0, 1, f, at, X => {
          if (Math.abs(n[k]) < 1e-9) return true;
          const Y = Object.assign({}, X);                 // tačka druge plohe na istoj zraki pogleda
          Y[k] = X[k] - G.dot3(n, G.sub3(X, P)) / n[k];
          return !inside(Y, dst) || X[k] >= Y[k] - 1e-6;
        });
      })));
      return { monge, sb };
    },

    // Ravni u kosoj projekciji, ograničene na prvi oktant
    oblique_planes(task, sp) {
      const { monge, sb } = start(task), scale = sp.yScale || 1;
      const d = oblique(sb, monge, sb.addObliqueAxes(98, 92, 108, sp.angleDeg, scale, true), scale);
      const givenPts = {}, limits = {};
      let next = 0;
      const planes = sp.planes.map((pl, i) => {
        const names = pl.pts ? pl.pts.map(() => 'ABCDEFGHJ'[next++]) : null;
        if (names) names.forEach((n, j) => { givenPts[n] = pl.pts[j]; });
        const inf = v => (v === null || v === undefined ? Infinity : v);
        const eq = pl.pts ? (() => { const [A, B, C] = pl.pts, n = G.norm3(G.cross3(G.sub3(B, A), G.sub3(C, A))); return { n, d: G.dot3(n, A) }; })()
          : M.planeEqFromE({ ex: inf(pl.intercepts[0]), ey: inf(pl.intercepts[1]), ez: inf(pl.intercepts[2]) });
        AX.forEach((k, j) => { limits[`${k}${pl.name}`] = pl.box[j]; if (!pl.pts && isFinite(inf(pl.intercepts[j]))) limits[`${pl.name}${k}`] = pl.intercepts[j]; });
        return Object.assign({ index: i, eq, names }, pl);
      });
      planes.forEach(pl => drawPlaneInOctant(sb, d, pl));

      // Presječnice: dvije zajedničke tačke tragova na istoj ravni
      let num = 1;
      const lines = [];
      planes.forEach((A, i) => planes.slice(i + 1).forEach(B => {
        const dir = G.cross3(A.eq.n, B.eq.n);
        if (G.len3(dir) < 1e-9) return;
        const ph = `Presječnica ${A.name} ∩ ${B.name}`, ends = [];
        A.sides.filter(s => !s.helper).forEach(s => B.sides.filter(t => !t.helper).forEach(t => {
          if (!s.wall || s.wall !== t.wall) return;
          const X = G.intersectLines2(d.pr(s.P), d.pr(s.Q), d.pr(t.P), d.pr(t.Q));
          if (!X) return;
          const on = q => { const a = d.pr(q.P), v = G.sub2(d.pr(q.Q), a), u = G.dot2(G.sub2(X, a), v) / G.dot2(v, v); return u > -1e-6 && u < 1 + 1e-6 ? G.add3(q.P, G.scale3(G.sub3(q.Q, q.P), u)) : null; };
          const P = on(s);
          if (P && on(t) && !ends.some(e => G.dist3(e.P, P) < 1e-3)) ends.push({ P, wall: s.wall });
        }));
        // Granična ivica jedne ravni može probosti drugu: tamo se presječnica završava
        [[A, B], [B, A]].forEach(([S, T]) => S.sides.filter(s => !s.wall).forEach(s => {
          const u = (T.eq.d - G.dot3(T.eq.n, s.P)) / (G.dot3(T.eq.n, G.sub3(s.Q, s.P)) || Infinity), P = G.add3(s.P, G.scale3(G.sub3(s.Q, s.P), u));
          if (u > -1e-6 && u < 1 + 1e-6 && T.holds(P) && !ends.some(e => G.dist3(e.P, P) < 1e-3)) ends.push({ P, edge: s, of: S });
        }));
        const walls = ends.filter(e => e.wall);
        if (ends.length < 2) return;
        const fmtEnd = e => (e.wall ? `presjek tragova u ravni ${e.wall}` : `presjek sa graničnom ivicom ravni ${e.of.name}`);
        const u = G.norm3(dir), sorted = ends.sort((p, q) => G.dot3(p.P, u) - G.dot3(q.P, u)), two = [sorted[0], sorted[sorted.length - 1]];
        const n1 = `${num++}`, n2 = `${num++}`;
        if (walls.length >= 2 || two.every(e => e.wall)) {
          two.forEach((e, j) => sb.addPoint(ph, `Označi ${[n1, n2][j]}`, `Zajednička tačka obje ravni: ${fmtEnd(e)}.`, d.pr(e.P), [n1, n2][j]));
          sb.addLine(ph, `Spoji ${n1} i ${n2}`, `Presječnica debelom linijom.`, d.pr(two[0].P), d.pr(two[1].P), 'visible', '', gd.ruler);
        } else {
          // Samo jedna tačka je na tragovima: drugu daje presječnica produžena do pomoćne tačke tragova
          const aux = extraTracePoint(A, B, d, ends);
          const w = two.find(e => e.wall) || two[0], far = two.find(e => e !== w);
          sb.addPoint(ph, `Označi ${n1}`, `Zajednička tačka: ${fmtEnd(w)}.`, d.pr(w.P), n1);
          if (aux) extendTraces(sb, d, ph, A, B, aux, 'v' + n1);
          const p = d.pr(w.P), q = aux ? d.pr(aux.P) : d.pr(far.P);
          const [e1, e2] = M.spanLineThrough(p, G.sub2(q, p), [p, d.pr(far.P)], 3);
          sb.addLine(ph, `Spoji ${n1} i ${aux ? 'v' + n1 : n2}`, `Pravac presječnice.`, ...(aux ? [e1, e2] : [p, q]), 'construction', '', gd.ruler);
          sb.addPoint(ph, `Označi ${n2}`, `Presječnica ovdje izlazi: ${fmtEnd(far)}.`, d.pr(far.P), n2);
          sb.addLine(ph, `Izvuci presječnicu ${n1}–${n2}`, `Debelom linijom.`, p, d.pr(far.P), 'visible', '', gd.ruler);
        }
        lines.push(two);
      }));
      if (planes.length === 3 && lines.length >= 2) {
        const [a, b, c] = planes.map(p => p.eq), det = G.dot3(a.n, G.cross3(b.n, c.n));
        if (Math.abs(det) > 1e-9) {
          const X = G.scale3(G.add3(G.add3(G.scale3(G.cross3(b.n, c.n), a.d), G.scale3(G.cross3(c.n, a.n), b.d)), G.scale3(G.cross3(a.n, b.n), c.d)), 1 / det);
          const between = ([p, q]) => G.dist3(p.P, X) + G.dist3(X, q.P) - G.dist3(p.P, q.P) < 1e-3;
          if (lines.filter(between).length >= 2) sb.addPoint('Zajednička tačka tri ravni', 'Označi M', `Presječnice se sijeku u jednoj tački.`, d.pr(X), 'M', 'origin');
        }
      }
      return { monge, sb, given: Object.assign({ points: givenPts, angleDeg: sp.angleDeg }, limits) };
    }
  };

  /* Ravan u prvom oktantu: poligon dobijen odsijecanjem kvadrom granica.
     Tačke na osama se odmjere, ostale se dobiju presjekom traga i granične paralele. */
  function drawPlaneInOctant(sb, d, pl) {
    const { n, d: dd } = pl.eq, box = pl.box, ph = `Ravan ${pl.name}`;
    const val = P => G.dot3(n, P) - dd;
    const cs = [0, 1].flatMap(i => [0, 1].flatMap(j => [0, 1].map(k => ({ x: i * box[0], y: j * box[1], z: k * box[2] }))));
    const raw = [];
    cs.forEach((P, i) => cs.slice(i + 1).forEach(Q => {
      if (AX.filter(k => P[k] !== Q[k]).length !== 1) return;
      const a = val(P), b = val(Q);
      if (Math.abs(a) < 1e-7) raw.push(P);
      if (Math.abs(b) < 1e-7) raw.push(Q);
      if (a * b < -1e-12) raw.push(G.add3(P, G.scale3(G.sub3(Q, P), a / (a - b))));
    }));
    const pts = raw.filter((P, i) => raw.findIndex(Q => G.dist3(P, Q) < 1e-4) === i);
    const c = G.scale3(pts.reduce((s, P) => G.add3(s, P), { x: 0, y: 0, z: 0 }), 1 / pts.length), e1 = G.norm3(G.sub3(pts[0], c)), e2 = G.cross3(n, e1);
    const ang = P => Math.atan2(G.dot3(G.sub3(P, c), e2), G.dot3(G.sub3(P, c), e1));
    pts.sort((P, Q) => ang(P) - ang(Q));
    const wallOf = (P, Q) => [['z', 'H'], ['y', 'F'], ['x', 'P']].filter(([k]) => Math.abs(P[k]) < 1e-6 && Math.abs(Q[k]) < 1e-6).map(([, w]) => w)[0] || '';
    pl.sides = pts.map((P, i) => ({ P, Q: pts[(i + 1) % pts.length], wall: wallOf(P, pts[(i + 1) % pts.length]) }));
    pl.holds = X => Math.abs(val(X)) < 1e-6 && AX.every((k, i) => X[k] > -1e-6 && X[k] < box[i] + 1e-6);

    if (pl.names) pl.names.forEach((nm, i) => obliquePointOnly(sb, d, ph, nm, pl.pts[i]));
    const cut = k => (Math.abs(n[k]) > 1e-9 ? dd / n[k] : Infinity);
    const l = pl.name.toLowerCase();
    // Trag u jednoj koordinatnoj ravni: kroz dva odsječka, ili kroz jedan paralelno sa osom
    const seen = {};
    const axisPoint = k => {
      const v = cut(k), P = G.scale3(unit(k), v), nm = `${pl.name}${k}`;
      if (!isFinite(v)) return null;
      if (seen[k]) return seen[k];
      const known = pl.names && pl.pts.findIndex(Q => G.dist3(P, Q) < 1e-6);
      if (known >= 0 && pl.names) return (seen[k] = { P, nm: pl.names[known] });
      if (!pl.names) d.tick(ph, k, v, nm, nm);
      else return { P, nm, todo: true };
      return (seen[k] = { P, nm });
    };
    const drawn = [];
    const trace = (w, a, b) => {
      const s = pl.sides.find(q => q.wall === w);
      if (!s) return;
      const A = axisPoint(a), B = axisPoint(b), on = (pl.names || []).map((nm, i) => ({ P: pl.pts[i], nm })).filter(q => Math.abs(q.P[w === 'H' ? 'z' : w === 'F' ? 'y' : 'x']) < 1e-6);
      const ends = [A, B, ...on].filter(q => q && !q.todo).filter((q, i, all) => all.findIndex(r => G.dist3(r.P, q.P) < 1e-6) === i);
      if (!ends.length) { drawn.push([w, a, b]); return; }
      const p = d.pr(ends[0].P), dir = G.sub2(d.pr(s.Q), d.pr(s.P));
      const span = M.spanLineThrough(p, dir, [d.pr(s.P), d.pr(s.Q), ends[1] && d.pr(ends[1].P)], 0.01);
      const lab = `${l}${w}`;
      if (ends.length > 1) sb.addLine(ph, `Spoji ${ends[0].nm} i ${ends[1].nm} → trag ${lab}`, `Trag ravni ${pl.name} u ravni ${w}.`, ...G.extendSeg2(...span, 3, 3), 'trace', lab, gd.ruler);
      else {
        const k = A ? b : a;
        sb.addLine(ph, `Kroz ${ends[0].nm} paralela sa osom ${k} → trag ${lab}`, `Odsječak na osi ${k} je ∞.`, ...G.extendSeg2(...span, 0, 3), 'trace', lab, Object.assign(gd.par(d.pr({ x: 0, y: 0, z: 0 }), d.pr(G.scale3(unit(k), 40)), `∥ osi ${k}`), { from: p }));
      }
      [[a, A], [b, B]].forEach(([k, q]) => { if (q && q.todo && !seen[k]) { sb.addPoint(ph, `Označi ${q.nm}`, `Presjek traga i ose ${k}.`, d.pr(q.P), q.nm); seen[k] = { P: q.P, nm: q.nm }; } });
    };
    const todo = [['H', 'x', 'y'], ['F', 'x', 'z'], ['P', 'y', 'z']];
    const rank = ([w, a, b]) => -(pl.names || []).filter((_, i) => Math.abs(pl.pts[i][w === 'H' ? 'z' : w === 'F' ? 'y' : 'x']) < 1e-6).length - [a, b].filter(k => seen[k]).length;
    todo.sort((p, q) => rank(p) - rank(q)).forEach(t => trace(...t));
    drawn.splice(0).forEach(t => trace(...t));

    // Granice: tačke poligona van osa su na zadanim granicama x ≤, y ≤, z ≤
    const named = P => sb.nameAt(d.pr(P)), onWall = P => AX.some(k => Math.abs(P[k]) < 1e-6);
    const free = pl.sides.filter(q => !q.wall).map(q => {
      const i = AX.findIndex((k, j) => Math.abs(q.P[k] - box[j]) < 1e-6 && Math.abs(q.Q[k] - box[j]) < 1e-6);
      return Object.assign({ k: AX[i], lim: box[i] }, q);
    });
    let corner = 0;
    const next = () => `${l}${++corner}`;
    free.forEach(q => [q.P, q.Q].forEach(P => { if (onWall(P) && !named(P)) limitPoint(sb, d, ph, pl, P, q.k, q.lim, next()); }));
    // Ugao koji nije ni na jednoj projekcijskoj ravni: presjek dvije granične ivice.
    // Ivica na granici k je paralelna sa tragom u ravni na kojoj je k = 0 (ili sa osom).
    const TRACE = { x: 'P', y: 'F', z: 'H' };
    for (let turn = 0; turn < 4; turn++) free.forEach(q => [q.P, q.Q].forEach(C => {
      if (named(C)) return;
      const arms = free.filter(r => r.P === C || r.Q === C).map(r => ({ r, N: r.P === C ? r.Q : r.P })).filter(r => named(r.N));
      if (arms.length < 2) return;
      arms.forEach(({ r, N }) => {
        ensureTrace(sb, d, ph, pl, TRACE[r.k]);
        const v = G.norm3(G.sub3(C, N)), k = AX.find(x => Math.abs(Math.abs(v[x]) - 1) < 1e-9), side = pl.sides.find(t => t.wall === TRACE[r.k]);
        const p = d.pr(N), c2 = d.pr(C), e = G.add2(c2, G.scale2(G.norm2(G.sub2(c2, p)), 3));
        const g = k ? gd.par(d.pr({ x: 0, y: 0, z: 0 }), d.pr(G.scale3(unit(k), 40)), `∥ osi ${k}`) : side ? gd.par(d.pr(side.P), d.pr(side.Q), `∥ ${l}${TRACE[r.k]}`) : {};
        sb.addLine(ph, `Kroz ${named(N)} paralela sa ${k ? `osom ${k}` : `tragom ${l}${TRACE[r.k]}`}`, `Granica ${r.k} ≤ ${r.lim} mm siječe ravan po toj pravoj.`, p, e, 'construction', '', Object.assign(g, { from: p }));
      });
      sb.addPoint(ph, `Označi ${l}${corner + 1}`, `Presjek dvije granične ivice.`, d.pr(C), next());
    }));
    free.forEach(q => sb.addLine(ph, `Granična ivica ${named(q.P)}–${named(q.Q)}`, `Ravan je ograničena na ${q.k} ≤ ${q.lim} mm.`, d.pr(q.P), d.pr(q.Q), 'visible', '', gd.ruler));
  }

  // Trag koji ne prolazi kroz prvi oktant: dobije se produženjem druga dva traga do osa
  function ensureTrace(sb, d, ph, pl, w) {
    const { n, d: dd } = pl.eq, k = { H: 'z', F: 'y', P: 'x' }[w], [p, q] = AX.filter(a => a !== k), l = pl.name.toLowerCase();
    if (pl.sides.some(t => t.wall === w) || Math.abs(n[p]) < 1e-9 || Math.abs(n[q]) < 1e-9) return;
    const ends = [p, q].map(a => {
      const P = G.scale3(unit(a), dd / n[a]), other = { H: 'z', F: 'y', P: 'x' }, wall = Object.keys(other).find(x => other[x] !== a && other[x] !== k);
      const side = pl.sides.find(t => t.wall === wall), nm = `${pl.name}${a}`, x = d.pr(P);
      if (!side) return null;
      const A = d.pr(side.P), B = d.pr(side.Q), near = G.dist2(A, x) < G.dist2(B, x) ? A : B, far = near === A ? B : A;
      if (!sb.isMarked(x, nm)) {
        sb.addLine(ph, `Produži trag ${l}${wall} do ose ${a} → ${nm}`, `Treba nam pravac traga ${l}${w}.`, far, x, 'construction', '', gd.ruler);
        sb.addPoint(ph, `Označi ${nm}`, `Presjek produženog traga i ose ${a}.`, x, nm);
      }
      return { x, nm };
    });
    if (ends.some(e => !e)) return;
    pl.sides.push({ P: G.scale3(unit(p), dd / n[p]), Q: G.scale3(unit(q), dd / n[q]), wall: w, helper: true });
    sb.addLine(ph, `Spoji ${ends[0].nm} i ${ends[1].nm} → ${l}${w}`, `Trag van prvog oktanta, samo za smjer.`, ends[0].x, ends[1].x, 'construction', `${l}${w}`, gd.ruler);
  }

  // Tačka traga na granici k = lim: granica se odmjeri na osi k, pa paralela sa drugom osom do traga
  function limitPoint(sb, d, ph, pl, P, k, lim, lab) {
    const other = AX.find(a => a !== k && Math.abs(P[a]) > 1e-6);
    const base = G.scale3(unit(k), lim), bn = `${k}${pl.name}`;
    d.tick(ph, k, lim, bn, bn, `granica ${k}`);
    const p = d.pr(P), b = d.pr(base);
    if (other && G.dist2(p, b) > EPS) {
      const zero = AX.filter(a => a !== k && a !== other)[0];
      if (Math.abs(P[zero]) < 1e-6) sb.addLine(ph, `Kroz ${bn} paralela sa osom ${other}`, `Do traga ravni ${pl.name}.`, b, G.add2(p, G.scale2(G.norm2(G.sub2(p, b)), 3)), 'construction', '', gd.par(d.pr({ x: 0, y: 0, z: 0 }), d.pr(G.scale3(unit(other), 40)), `∥ osi ${other}`));
    }
    sb.addPoint(ph, `Označi ${lab}`, `Presjek granice i traga.`, p, lab);
  }

  function obliquePointOnly(sb, d, ph, n, P) {
    let nm = 'O', cur = { x: 0, y: 0, z: 0 };
    AX.filter(k => Math.abs(P[k]) > 1e-9).forEach((k, i, all) => {
      const last = i === all.length - 1, lab = last ? n : `${n}${AX.slice(0, AX.indexOf(k) + 1).filter(q => Math.abs(P[q]) > 1e-9).join('')}`;
      if (i === 0) { d.tick(ph, k, P[k], lab, `${k}(${n})`); cur = G.scale3(unit(k), P[k]); }
      else { cur = d.move(ph, k, cur, nm, P[k], lab, `${k}(${n})`); d.mark(ph, lab, cur, last ? `Zadana tačka ravni.` : `Međutačka.`); }
      nm = lab;
    });
  }

  // Zajednička tačka produženih tragova van nacrtanog dijela, najbliža crtežu
  function extraTracePoint(A, B, d, ends) {
    const c = [];
    [['H', 'z'], ['F', 'y'], ['P', 'x']].forEach(([wall, k]) => {
      const [p, q] = AX.filter(a => a !== k), D = A.eq.n[p] * B.eq.n[q] - A.eq.n[q] * B.eq.n[p];
      if (Math.abs(D) < 1e-9) return;
      const P = { x: 0, y: 0, z: 0 };
      P[p] = (A.eq.d * B.eq.n[q] - A.eq.n[q] * B.eq.d) / D;
      P[q] = (A.eq.n[p] * B.eq.d - A.eq.d * B.eq.n[p]) / D;
      const sA = A.sides.find(s => s.wall === wall), sB = B.sides.find(s => s.wall === wall);
      if (sA && sB && !ends.some(e => G.dist3(e.P, P) < 1e-3)) c.push({ P, wall, sA, sB });
    });
    return c.sort((a, b) => G.len3(a.P) - G.len3(b.P))[0] || null;
  }
  function extendTraces(sb, d, ph, A, B, aux, lab) {
    const x = d.pr(aux.P);
    [[A, aux.sA], [B, aux.sB]].forEach(([pl, s]) => {
      const p = d.pr(s.P), q = d.pr(s.Q), near = G.dist2(p, x) < G.dist2(q, x) ? p : q, far = near === p ? q : p;
      if (G.dist2(p, x) + G.dist2(x, q) - G.dist2(p, q) > 1e-3) sb.addLine(ph, `Produži trag ${pl.name.toLowerCase()}${aux.wall}`, `Tražimo još jednu zajedničku tačku.`, far, G.add2(x, G.scale2(G.norm2(G.sub2(x, far)), 3)), 'construction', '', gd.ruler);
    });
    sb.addPoint(ph, `Označi ${lab}`, `Presjek produženih tragova u ravni ${aux.wall}.`, x, lab);
  }

  function solve(task) {
    const run = KINDS[task.spec.kind];
    if (!run) throw new Error(`Nepoznat tip zadatka: ${task.spec.kind}`);
    const { monge, sb, given } = run(task, task.spec);
    const notes = task.scanMissing ? [{ level: 'warn', text: 'Stranica ovog zadatka nedostaje u skeniranoj zbirci — provjeri brojeve u svojoj knjizi.' }] : [];
    return { title: task.title, notes, monge, steps: sb.steps, given };
  }

  return { solve };
})();
