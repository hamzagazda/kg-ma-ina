/* ==========================================================================
   newViews.js — zadano tijelo u H i F (Oblast 4) i nova projekcija na dodatnu osu
   ========================================================================== */

(function (M) {
  const G = window.KGGeom;
  const gd = M.guide;
  const EPS = M.EPS;
  const full = p => Boolean(p) && ['x', 'y', 'z'].every(k => typeof p[k] === 'number' && isFinite(p[k]));

  /* Nova projekcija: okomica iz stare projekcije na osu, pa udaljenost šestarom.
     items: [{ name, from, d, a, b }] — from: stara projekcija, d: udaljenost sa predznakom, a–b: duž iz koje se uzima
     axis: { a, b, name }, n: smjer nanošenja, oldMark/newMark: npr. '' i ''' */
  function emitNewProjection(sb, ph, items, axis, n, oldMark, newMark) {
    return items.map(({ name, from, d, a, b }) => {
      const foot = G.footOnLine2(from, axis.a, axis.b), p = G.add2(foot, G.scale2(n, d));
      const ts = [0, G.dot2(G.sub2(foot, from), n), G.dot2(G.sub2(p, from), n)];
      const lo = Math.min(...ts), hi = Math.max(...ts);
      const at = t => G.add2(from, G.scale2(n, t));
      const over = Math.abs(d) > EPS ? 4 : 0;
      const e1 = lo < -EPS ? at(lo - over) : from, e2 = hi > EPS ? at(hi + over) : from;
      if (G.dist2(e1, e2) > EPS) sb.addLine(ph, `Iz ${name}${oldMark} okomica na osu ${axis.name}`, `Na njoj leži ${name}${newMark}.`, e1, e2, 'construction', '', Object.assign(gd.perp(foot, axis.a, axis.b, `⊥ ${axis.name}`), { from }));
      if (Math.abs(d) < EPS) sb.addPoint(ph, `${name}${newMark} je na osi ${axis.name}`, `Udaljenost je 0.`, p, `${name}${newMark}`);
      else sb.addPoint(ph, `Od ose ${axis.name} nanesi ${G.fmt(Math.abs(d))} mm → ${name}${newMark}`, `Udaljenost od ose se pri transformaciji ne mijenja.`, p, `${name}${newMark}`, 'point', { tool: 'compass', measure: { a, b, destA: foot, destB: p } });
      return p;
    });
  }

  // Nacrtaj zadano tijelo: zadane tačke po koordinatama, izvedene konstrukcijom
  function emitGivenSolid(sb, monge, ph, parsed, solid) {
    const keys = 'ABCDEFGHIJKL';
    const src = i => (parsed.points[keys[i]] || (solid.kind === 'piramida' && i === solid.verts.length - 1 ? parsed.points.V : null));
    const N = solid.names, V = solid.verts;
    const put = i => { if (!sb.isMarked(monge.H(V[i]), `${N[i]}'`) || !sb.isMarked(monge.F(V[i]), `${N[i]}''`)) sb.addMongePoint(ph, N[i], V[i]); };
    const missing = V.map((_, i) => i).filter(i => !full(src(i)));
    V.forEach((_, i) => { if (!missing.includes(i)) put(i); });
    if (!missing.length) return;

    const views = [["'", monge.H], ["''", monge.F]];
    // T = P + (R − Q), u obje projekcije: paralela i jednaka dužina
    const carry = (t, p, q, r) => views.forEach(([m, f]) => {
      const a = f(V[p]), b = f(V[t]), qa = f(V[q]), qb = f(V[r]), lab = `${N[t]}${m}`;
      if (sb.isMarked(b, lab)) return;
      if (G.dist2(a, b) < EPS) { sb.addPoint(ph, `${lab} se poklapa sa ${N[p]}${m}`, `Ivica je okomita na ovu projekciju.`, b, lab); return; }
      const ref = `${N[q]}${m}${N[r]}${m}`;
      sb.addLine(ph, `Iz ${N[p]}${m} paralela sa ${ref} iste dužine → ${lab}`, `Naspramne ivice su paralelne i jednake.`, a, b, 'construction', '', gd.par(qa, qb, `∥ ${ref}`, { a: qa, b: qb, destA: a, destB: b }));
      sb.addPoint(ph, `Označi ${lab}`, `Kraj nanesene dužine.`, b, lab);
    });
    const flat = pts => pts.every(i => Math.abs(V[i].z - V[pts[0]].z) < 1e-6);
    const H = i => monge.H(V[i]), F = i => monge.F(V[i]);
    // Tačka iznad C (H poznata) na visini nivoa tačke lvl, ili za measure iznad njega
    const raise = (name, P, lvl, measure) => {
      const pH = monge.H(P), pF = monge.F(P), base = { x: pF.x, y: F(lvl).y };
      if (!measure) {
        sb.addLine(ph, `Vertikala iz ${name}'`, `Na njoj leži ${name}''.`, pH, pF, 'construction', '', gd.perpX(monge, pH.x));
        if (G.dist2(F(lvl), pF) > EPS && Math.abs(P.z) > EPS) sb.addLine(ph, `Horizontala iz ${N[lvl]}'' → ${name}''`, `Tačke su na istoj visini.`, F(lvl), pF, 'construction', '', gd.parX(monge));
      } else {
        if (G.dist2(F(lvl), base) > EPS && Math.abs(V[lvl].z) > EPS) sb.addLine(ph, `Horizontala iz ${N[lvl]}'' do vertikale kroz ${name}'`, `Nivo osnove.`, F(lvl), base, 'construction', '', gd.parX(monge));
        sb.addLine(ph, `Vertikala iz ${name}'`, `Na njoj leži ${name}''.`, pH, G.add2(pF, { x: 0, y: -4 }), 'construction', '', gd.perpX(monge, pH.x));
        sb.addPoint(ph, `Od nivoa osnove nanesi visinu ${G.fmt(G.dist2(base, pF))} mm → ${name}''`, `Visina je okomita na H, pa se u F vidi u pravoj veličini.`, pF, `${name}''`, 'point', { tool: 'compass', measure: Object.assign({}, measure, { destA: base, destB: pF }) });
        return;
      }
      sb.addPoint(ph, `Označi ${name}''`, `Druga projekcija.`, pF, `${name}''`);
    };
    // Treći vrh jednakostraničnog trougla nad AB
    const equilateral = () => {
      const a = G.dist2(H(0), H(1));
      sb.addArc(ph, `Šestarom iz ${N[0]}' otvorom |${N[0]}'${N[1]}'|`, `ABC je jednakostraničan i paralelan sa H.`, H(0), a, H(1), H(2), 'arc');
      sb.addArc(ph, `Šestarom iz ${N[1]}' istim otvorom → ${N[2]}'`, `Presjek lukova.`, H(1), a, H(0), H(2), 'arc');
      sb.addPoint(ph, `Označi ${N[2]}'`, `Treći vrh trougla.`, H(2), `${N[2]}'`);
      raise(N[2], V[2], 0);
    };
    const center = n => {
      const c = window.KGSolids.center(V.slice(0, n));
      M.emitCenterFromVertices(sb, ph, monge.H(c), "S'", [...Array(n).keys()].map(H), i => `${N[i]}'`);
      return c;
    };
    const given = { given: 'v' };

    const n = solid.kind === 'piramida' ? V.length - 1 : solid.kind === 'tetraedar' || solid.kind === 'oktaedar' ? 3 : V.length / 2;
    if (n === 4 && missing.includes(3)) carry(3, 0, 1, 2);
    if (n === 3 && missing.includes(2)) { if (!flat([0, 1])) { put(2); } else equilateral(); }
    const base = [...Array(n).keys()];
    const top = missing.filter(i => i >= n);
    if (!top.length) return;

    if (solid.kind === 'zarubljena_piramida') { if (n === 4 && missing.includes(7)) carry(7, 4, 5, 6); return; }
    if (solid.kind === 'piramida' || solid.kind === 'tetraedar') {
      const p = src(n) || {}, c = flat(base) ? center(n) : null;
      const over = c && Math.hypot(c.x - V[n].x, c.y - V[n].y) < 1e-6;
      if (!over) { put(n); return; }
      const regular = solid.kind === 'tetraedar' && !Number.isFinite(p.z);
      const m = regular ? M.emitRegularHeight(sb, ph, monge.H(c), "S'", H(0), `${N[0]}'`, H(1), `${N[1]}'`) : given;
      sb.addPoint(ph, `${N[n]}' se poklapa sa S'`, `Vrh je tačno iznad središta osnove.`, H(n), `${N[n]}'`);
      if (Number.isFinite(p.z)) {
        const X = monge.X(V[n].x), f = F(n);
        sb.addLine(ph, `Vertikala iz ${N[n]}' preko ose x`, `Na njoj leži ${N[n]}''.`, H(n), G.add2(f, { x: 0, y: -4 }), 'construction', '', gd.perpX(monge, f.x));
        sb.addPoint(ph, `Od ose x nanesi z(${N[n]}) = ${G.fmt(p.z)} mm → ${N[n]}''`, `Zadana visina vrha.`, f, `${N[n]}''`, 'point', { tool: 'ruler', measure: { given: `z(${N[n]})`, destA: X, destB: f } });
      } else raise(N[n], V[n], 0, m);
      return;
    }
    if (solid.kind === 'oktaedar') {
      if (!flat(base)) { top.forEach(put); return; }
      const c = center(3), h = M.emitRegularHeight(sb, ph, monge.H(c), "S'", H(0), `${N[0]}'`, H(1), `${N[1]}'`);
      [3, 4, 5].forEach(i => {
        const a = H(i - 3), b = H(i), C = monge.H(c), an = `${N[i - 3]}'`;
        sb.addLine(ph, `Kroz ${an} i S' produži na drugu stranu`, `${N[i]} je u H nasuprot ${N[i - 3]}.`, C, G.add2(b, G.scale2(G.norm2(G.sub2(b, a)), 4)), 'construction', '', gd.ruler);
        sb.addPoint(ph, `Od S' nanesi |S'${an}| → ${N[i]}'`, `Suprotne strane oktaedra su zakrenute za 180°.`, b, `${N[i]}'`, 'point', { tool: 'compass', measure: { a: C, b: a, destA: C, destB: b } });
        raise(N[i], V[i], i === 3 ? 0 : 3, i === 3 ? h : null);
      });
      return;
    }
    // Kocka i prizma
    const measure = solid.kind === 'prizma' ? given : { a: H(0), b: H(1) };
    if (!missing.includes(n)) { top.forEach(i => carry(i, i - n, 0, n)); return; }
    if (flat(base)) {
      top.forEach(i => {
        sb.addPoint(ph, `${N[i]}' se poklapa sa ${N[i - n]}'`, `Osnova je paralelna sa H, pa su bočni bridovi okomiti na H.`, H(i), `${N[i]}'`);
        raise(N[i], V[i], i === n ? 0 : n, i === n ? measure : null);
      });
      return;
    }
    // Osnova u kosoj ravnini: visina preko priklonice, ostali bridovi paralelno
    const pl = M.emitPlaneFromLineAndPoint(sb, monge, `Ravnina osnove ${N.slice(0, n).join('')}`, 'p', V[0], V[1], V[2], 'E', { lM: N[0], lN: N[1], lA: N[2] });
    const tl = solid.kind === 'prizma' ? null : M.emitTrueLength(sb, monge, `Prava dužina ${N[0]}${N[1]}`, N[0], N[1], V[0], V[1], { skipProjLine: true });
    window.KGSolverProjiciranje.emitAxisFromHeight(sb, monge, 'Visina tijela okomito na osnovu', N[0], N[n], V[0], V[n], pl.traces, tl ? { a: tl.pStart, b: tl.pEnd } : given);
    top.slice(1).forEach(i => carry(i, i - n, 0, n));
  }

  Object.assign(M, { emitNewProjection, emitGivenSolid });
})(window.KGMonge);
