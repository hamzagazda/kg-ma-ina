/* ==========================================================================
   curved.js — zadani konus/valjak sa kružnom osnovom u H ili F, izvodnice,
   i prodor ivice kroz ravnu plohu (za presjek trouglova i prodore tijela)
   ========================================================================== */

(function (M) {
  const G = window.KGGeom;
  const gd = M.guide;
  const EPS = M.EPS;

  /* Nacrtaj oblo tijelo. b: { wall: 'H'|'F', S, T, r, kind: 'cone'|'cyl', s, t, rName }
     s, t = imena središta osnove i vrha / drugog središta (već nacrtani). */
  function emitRoundSolid(sb, monge, ph, b) {
    const s = M.side(monge, null, b.wall), o = M.side(monge, null, b.wall === 'H' ? 'F' : 'H');
    const C = s.proj(b.S), T = s.proj(b.T), To = o.proj(b.T), So = o.proj(b.S);
    const cn = `${b.s}${s.mark}`, tn = `${b.t}${s.mark}`, ax = `${cn}${tn}`, axo = `${b.s}${o.mark}${b.t}${o.mark}`;
    const rm = { given: b.rName || 'r' };
    sb.addCircle(ph, `Osnova: kružnica oko ${cn}, r = ${b.r} mm`, `Osnova leži u ${b.wall}, pa se ovdje vidi u pravoj veličini.`, C, b.r, 'visible', '', { measure: Object.assign({ destA: C }, rm) });
    const apart = G.dist2(C, T) > EPS;
    if (b.kind === 'cone') M.ellipseTangents(C, b.r, b.r, 0, T).forEach((p, i) => sb.addLine(ph, `Konturna izvodnica ${i + 1} iz ${tn}`, `Lenjir na ${tn}, zakreni dok samo dodirne osnovu.`, T, p, 'visible', '', gd.ruler));
    else if (apart) {
      sb.addCircle(ph, `Druga osnova: ista kružnica oko ${tn}`, `Isti poluprečnik.`, T, b.r, 'visible', '', { measure: Object.assign({ destA: T }, rm) });
      M.ellipseParallelTangentOffsets(b.r, b.r, 0, G.sub2(T, C)).forEach((q, i) => sb.addLine(ph, `Konturna izvodnica ${i + 1} ∥ ${ax}`, `Dodiruje obje kružnice.`, G.add2(C, q), G.add2(T, q), 'visible', '', gd.par(C, T, `∥ ${ax}`)));
    }
    // Krajnje izvodnice u drugoj projekciji: iz lijeve i desne tačke osnove
    const L = { x: C.x - b.r, y: C.y }, R = { x: C.x + b.r, y: C.y };
    sb.addLine(ph, `Kroz ${cn} horizontalni prečnik`, `Daje krajnju lijevu i desnu tačku osnove.`, L, R, 'construction', '', Object.assign(gd.parX(monge), { from: C }));
    const top = [];
    if (b.kind === 'cyl') {
      const lv = [{ x: To.x - b.r - 3, y: To.y }, { x: To.x + b.r + 3, y: To.y }];
      sb.addLine(ph, `Kroz ${b.t}${o.mark} horizontala`, `Na njoj je druga osnova.`, ...lv, 'construction', '', Object.assign(gd.parX(monge), { from: To }));
    }
    [L, R].forEach((p, i) => {
      const x = { x: p.x, y: monge.y0 }, which = i ? 'desna' : 'lijeva';
      if (G.dist2(p, x) > EPS) sb.addLine(ph, `Vertikala iz krajnje ${i ? 'desne' : 'lijeve'} tačke do ose x`, `Osnova se u ${o.which} vidi kao duž na osi x.`, p, x, 'construction', '', gd.perpX(monge, p.x));
      const e = b.kind === 'cone' ? To : G.add2(x, G.sub2(To, So));
      const g = b.kind === 'cone' ? gd.ruler : gd.par(So, To, `∥ ${axo}`);
      sb.addLine(ph, `Krajnja ${which} izvodnica u ${o.which}`, b.kind === 'cone' ? `Spoji sa ${b.t}${o.mark}.` : `Paralelno sa ${axo} do druge osnove.`, x, e, 'visible', '', g);
      top.push(e);
    });
    if (b.kind === 'cyl') sb.addLine(ph, `Druga osnova u ${o.which}`, `Duž između krajnjih izvodnica.`, top[0], top[1], 'visible', '', gd.ruler);
  }

  // 12 jednakih dijelova kružnice samo šestarom: četiri kraja prečnika, pa poluprečnik od njih
  function emitTwelve(sb, monge, ph, C, r, mark) {
    const p = i => ({ x: C.x + r * Math.cos(i * Math.PI / 6), y: C.y + r * Math.sin(i * Math.PI / 6) });
    const nm = i => `${i + 1}${mark}`, pts = [...Array(12).keys()].map(p);
    sb.addLine(ph, 'Vertikalni prečnik osnove', `Zajedno sa horizontalnim dijeli kružnicu na 4 dijela.`, p(9), p(3), 'construction', '', Object.assign(gd.perpX(monge, C.x), { from: C }));
    [0, 3, 6, 9].forEach(i => sb.addPoint(ph, `Označi ${nm(i)}`, `Kraj prečnika.`, pts[i], nm(i)));
    [[1, 3], [2, 0], [4, 6], [5, 3], [7, 9], [8, 6], [10, 0], [11, 9]].forEach(([i, q]) => sb.addPoint(ph, `Od ${nm(q)} po kružnici nanesi poluprečnik → ${nm(i)}`, `Poluprečnik je tetiva od 60°.`, pts[i], nm(i), 'point', { tool: 'compass', measure: { a: C, b: p(0), destA: pts[q], destB: pts[i] } }));
    return pts;
  }

  /* Prodor X ivice A–B kroz ravnu konveksnu plohu.
     edge: { A, B, a, b }, face: { pts, names }, out: ime prodora */
  function emitEdgeThroughFace(sb, monge, ph, edge, face, X, out) {
    const e = m => `${edge.a}${m}${edge.b}${m}`, fn = face.names.join('');
    const n = G.norm3(G.cross3(G.sub3(face.pts[1], face.pts[0]), G.sub3(face.pts[2], face.pts[0])));
    const views = ['H', 'F'].map(w => M.side(monge, null, w));
    const finish = (s, o) => {       // X je označen u s; druga projekcija je na istoj vertikali
      const p = s.proj(X), q = o.proj(X);
      if (G.dist2(p, q) > EPS) sb.addLine(ph, `Vertikala iz ${out}${s.mark} na ${e(o.mark)}`, `Druga projekcija prodora.`, p, q, 'construction', '', gd.perpX(monge, p.x));
      sb.addPoint(ph, `Označi ${out}${o.mark}`, `Presjek vertikale i ${e(o.mark)}.`, q, `${out}${o.mark}`);
    };
    const steep = P => Math.abs(P.B.x - P.A.x) < 1e-6;   // ivica u profilnoj ravni: vertikala je ne siječe
    const point = (P, s) => G.dist2(s.proj(P.A), s.proj(P.B)) < 1e-6;

    // 1. Ploha se u nekoj projekciji vidi kao duž: prodor se čita direktno
    for (const [s, o] of [views, views.slice().reverse()]) {
      if (Math.abs(n[s.height]) < 1e-6 && !steep(edge)) {
        sb.addPoint(ph, `${out}${s.mark} = ${e(s.mark)} ∩ ploha ${fn}`, `Ploha je okomita na ${s.which}, pa se tu vidi kao duž i prodor se čita direktno.`, s.proj(X), `${out}${s.mark}`);
        finish(s, o);
        return;
      }
    }
    const faceEdges = face.pts.map((P, i) => ({ P, Q: face.pts[(i + 1) % face.pts.length], p: face.names[i], q: face.names[(i + 1) % face.pts.length] }));
    // Pravac u jednoj projekciji siječe konturu plohe u dvije tačke; vrati ih u obje projekcije
    const cutFace = (s, o, a, b) => {
      const hits = faceEdges.map(f => {
        const p = s.proj(f.P), d = G.sub2(s.proj(f.Q), p), Y = G.intersectLines2(a, b, p, G.add2(p, d));
        const t = Y ? G.dot2(G.sub2(Y, p), d) / G.dot2(d, d) : -1;
        return t > -1e-9 && t < 1 + 1e-9 ? { f, a: Y, b: o.proj(G.add3(f.P, G.scale3(G.sub3(f.Q, f.P), t))), corner: t < 1e-6 ? f.p : t > 1 - 1e-6 ? f.q : null } : null;
      }).filter(Boolean);
      const u = hits.filter((h, i) => hits.findIndex(k => G.dist2(k.a, h.a) < EPS) === i);
      return u.length === 2 && u.every(h => h.corner || Math.abs(h.f.P.x - h.f.Q.x) > 1e-6) ? u : null;
    };
    const drawCut = (s, o, u, why) => u.map(h => {
      if (h.corner) return `${h.corner}`;
      const m = sb.freeName('m', s.mark), fe = q => `${h.f.p}${q}${h.f.q}${q}`;
      sb.addPoint(ph, `${m}${s.mark} na ${fe(s.mark)}`, why, h.a, `${m}${s.mark}`);
      if (G.dist2(h.a, h.b) > EPS) sb.addLine(ph, `Vertikala iz ${m}${s.mark} na ${fe(o.mark)}`, `Ista tačka u drugoj projekciji.`, h.a, h.b, 'construction', '', gd.perpX(monge, h.a.x));
      sb.addPoint(ph, `Označi ${m}${o.mark}`, `Presjek vertikale i ${fe(o.mark)}.`, h.b, `${m}${o.mark}`);
      return m;
    });

    // 2. Pomoćna ravan kroz ivicu, okomita na H ili F
    const ways = [views, views.slice().reverse()].filter(([s]) => !point(edge, s) && !steep(edge)).map(([s, o]) => {
      const u = cutFace(s, o, s.proj(edge.A), s.proj(edge.B));
      if (!u) return null;
      const cross = Math.abs(G.cross2(G.norm2(G.sub2(u[1].b, u[0].b)), G.norm2(G.sub2(o.proj(edge.B), o.proj(edge.A)))));
      return cross > 1e-3 ? { s, o, u, cross } : null;
    }).filter(Boolean).sort((p, q) => q.cross - p.cross);
    if (ways.length) {
      const { s, o, u } = ways[0];
      const [m1, m2] = drawCut(s, o, u, `Kroz ${edge.a}${edge.b} postavljamo pomoćnu ravan okomitu na ${s.which}. Ona siječe plohu ${fn}.`);
      sb.addLine(ph, `Spoji ${m1}${o.mark} i ${m2}${o.mark}`, `Presječnica pomoćne ravni i plohe.`, u[0].b, u[1].b, 'trace', '', gd.ruler);
      sb.addPoint(ph, `${out}${o.mark} = presječnica ∩ ${e(o.mark)}`, `Tu ivica probada plohu.`, o.proj(X), `${out}${o.mark}`);
      finish(o, s);
      return;
    }
    // 3. Ivica se u nekoj projekciji vidi kao tačka: prava plohe kroz tu tačku
    for (const [s, o] of [views, views.slice().reverse()]) {
      if (!point(edge, s)) continue;
      const x = s.proj(X);
      const best = face.pts.map((P, i) => ({ i, u: cutFace(s, o, s.proj(P), x), d: Math.abs(s.proj(P).x - x.x) })).filter(q => q.u && q.d > 1).sort((p, q) => q.d - p.d)[0];
      if (!best) continue;
      sb.addPoint(ph, `${out}${s.mark} se poklapa sa ${e(s.mark)}`, `Ivica je okomita na ${s.which}.`, x, `${out}${s.mark}`);
      const v = face.names[best.i], far = best.u.find(h => h.corner !== v);
      sb.addLine(ph, `Kroz ${v}${s.mark} i ${out}${s.mark} povuci pravac u plohi ${fn}`, `Pomoćna prava plohe kroz traženu tačku.`, s.proj(face.pts[best.i]), far.a, 'construction', '', gd.ruler);
      const [m] = drawCut(s, o, [far], `Kraj pomoćne prave na ivici plohe.`);
      sb.addLine(ph, `Spoji ${v}${o.mark} i ${m}${o.mark}`, `Ista prava u drugoj projekciji.`, o.proj(face.pts[best.i]), far.b, 'trace', '', gd.ruler);
      sb.addPoint(ph, `${out}${o.mark} = ta prava ∩ ${e(o.mark)}`, `Tu ivica probada plohu.`, o.proj(X), `${out}${o.mark}`);
      return;
    }
    throw new Error(`Prodor ${out}: nema izvodljive pomoćne ravni.`);
  }

  // Zatvorena ili otvorena kriva kroz konstruisane tačke; dense su međutačke za glatkoću
  function emitCurve(sb, ph, title, pts, closed, style = 'visible') {
    sb.addPath(ph, title, `Krivuljarom kroz označene tačke.`, pts.length > 16 ? pts : smooth(pts, closed), style, '', null, closed);
  }
  // Catmull–Rom: kriva prolazi tačno kroz sve zadane tačke
  function smooth(p, closed) {
    const n = p.length, at = i => (closed ? p[(i + n) % n] : p[G.clamp(i, 0, n - 1)]), out = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let k = 0; k < 8; k++) {
        const t = k / 8, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
        out.push(k ? { x: f('x'), y: f('y') } : b);
      }
    }
    return closed ? out : out.concat(p[n - 1]);
  }

  Object.assign(M, { emitRoundSolid, emitTwelve, emitEdgeThroughFace, emitCurve });
})(window.KGMonge);
