/* ==========================================================================
   prodori.js — VII grafički rad (7.1–7.12): prodori dva tijela.
   Rogljasta tijela: svaka ivica kroz svaku plohu, pomoćnom ravni.
   Obla tijela: snop pomoćnih ravni koje oba tijela sijeku po izvodnicama.
   ========================================================================== */

window.KGSolverProdori = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const gd = M.guide;
  const EPS = M.EPS;
  const VIEW = { H: { x: 0, y: 0, z: 1 }, F: { x: 0, y: 1, z: 0 } };

  // ==================== Rogljasta tijela ====================
  /* Nacrtaj tijelo iz zadanih tačaka. Gornji vrhovi: zadani vrh, zadana visina, ili
     zadana tačka na jednom bočnom bridu (sd.edge = { from, name, P, end }). */
  function plotSolid(c, sd, num) {
    const { sb, monge, given } = c, ph = `Tijelo ${num} (osnova u ${sd.basePlane})`, n = sd.base.length, isH = sd.basePlane === 'H';
    const names = sd.names.slice(), base = sd.base;
    base.forEach((P, i) => { given.points[names[i]] = P; sb.addMongePoint(ph, names[i], P); });
    const s = M.side(monge, null, sd.basePlane), o = M.side(monge, null, isH ? 'F' : 'H'), k = s.height;
    // Okomito na osnovu: u osnovnoj projekciji se poklapa, u drugoj je visina prava
    const raise = (name, P, from, why) => {
      const f = o.proj(P), X = monge.X(P.x);
      if (from) sb.addPoint(ph, `${name}${s.mark} se poklapa sa ${from}${s.mark}`, why, s.proj(P), `${name}${s.mark}`);
      if (!from) sb.addLine(ph, `Vertikala iz ${name}${s.mark} do ose x`, `Odatle se mjeri visina.`, s.proj(P), X, 'construction', '', gd.perpX(monge, X.x));
      sb.addLine(ph, `Kroz ${name}${s.mark} okomica na osu x, visine ${G.fmt(P[k])} mm → ${name}${o.mark}`, `Visina je okomita na ${sd.basePlane}, pa je u ${o.which} prava.`, X, f, 'construction', '', Object.assign(gd.perpX(monge, X.x), { measure: { given: `visina${num}`, show: isH ? 'v' : 'h', destA: X, destB: f } }));
      sb.addPoint(ph, `Označi ${name}${o.mark}`, `Kraj visine.`, f, `${name}${o.mark}`);
    };
    let verts, all, faces;
    if (sd.type === 'pyramid') {
      const V = sd.apexName;
      let P = sd.apex;
      if (sd.upright) {
        given[`visina${num}`] = sd.v;
        const q = base.map(s.proj), X = G.intersectLines2(q[0], q[2], q[1], q[3]);
        P = isH ? { x: X.x - monge.x0, y: X.y - monge.y0, z: sd.v } : { x: X.x - monge.x0, y: sd.v, z: monge.y0 - X.y };
        [[0, 2], [1, 3]].forEach(([i, j]) => sb.addLine(ph, `Dijagonala ${names[i]}${s.mark}–${names[j]}${s.mark}`, `Vrh uspravne piramide je iznad presjeka dijagonala.`, q[i], q[j], 'construction', '', gd.ruler));
        sb.addPoint(ph, `Označi ${V}${s.mark}`, `Presjek dijagonala.`, X, `${V}${s.mark}`);
        raise(V, P, null);
      } else { given.points[V] = P; sb.addMongePoint(ph, V, P); }
      verts = base.concat(P); all = names.concat(V); faces = M.pyramidFaces(n);
    } else {
      const topN = names.map(q => `${q}₁`);
      let d;
      if (sd.edge) {
        const { from, name, P, end } = sd.edge, i0 = names.indexOf(from), v0 = G.sub3(P, base[i0]);
        given.points[name] = P;
        sb.addMongePoint(ph, name, P);
        d = end ? v0 : G.scale3(v0, sd.reach / v0[k]);
        if (end) topN[i0] = name;
        else {
          // Zadana je samo tačka na bridu: brid produžimo do visine po izboru
          const T = G.add3(base[i0], d), tn = topN[i0];
          [s, o].forEach(q => sb.addLine(ph, `Spoji ${from}${q.mark} i ${name}${q.mark} i produži`, `Smjer bočnih bridova.`, q.proj(base[i0]), G.add2(q.proj(T), G.scale2(G.norm2(G.sub2(q.proj(T), q.proj(base[i0]))), 4)), 'construction', '', gd.ruler));
          sb.addPoint(ph, `Izaberi kraj brida ${tn}${o.mark}`, `Dužina prizme nije zadana: izbor je slobodan, samo da prodor stane.`, o.proj(T), `${tn}${o.mark}`, 'point', { tool: 'ruler', free: true });
          if (G.dist2(o.proj(T), s.proj(T)) > EPS) sb.addLine(ph, `Vertikala iz ${tn}${o.mark}`, `Druga projekcija istog kraja.`, o.proj(T), s.proj(T), 'construction', '', gd.perpX(monge, s.proj(T).x));
          sb.addPoint(ph, `Označi ${tn}${s.mark}`, `Presjek vertikale i produženog brida.`, s.proj(T), `${tn}${s.mark}`);
        }
        const T0 = G.add3(base[i0], d);
        base.forEach((B, i) => {
          if (i === i0) return;
          const T = G.add3(B, d);
          [s, o].forEach(q => {
            const a = q.proj(B), b = q.proj(T), ra = q.proj(base[i0]), rb = q.proj(T0), m = q.mark, r = `${from}${m}${topN[i0]}${m}`;
            if (G.dist2(a, b) < EPS) { sb.addPoint(ph, `${topN[i]}${m} se poklapa sa ${names[i]}${m}`, `Brid je okomit na ${q.which}.`, b, `${topN[i]}${m}`); return; }
            sb.addLine(ph, `Iz ${names[i]}${m} paralela sa ${r} iste dužine → ${topN[i]}${m}`, `Bočni bridovi su paralelni i jednaki.`, a, b, 'construction', '', gd.par(ra, rb, `∥ ${r}`, { a: ra, b: rb, destA: a, destB: b }));
            sb.addPoint(ph, `Označi ${topN[i]}${m}`, `Kraj brida.`, b, `${topN[i]}${m}`);
          });
        });
      } else {
        given[`visina${num}`] = sd.v;
        d = { x: 0, y: isH ? 0 : sd.v, z: isH ? sd.v : 0 };
        base.forEach((B, i) => raise(topN[i], G.add3(B, d), names[i], `Prizma je uspravna, pa su bridovi okomiti na ${sd.basePlane}.`));
      }
      verts = base.concat(base.map(P => G.add3(P, d))); all = names.concat(topN); faces = M.prismFaces(n);
    }
    [["'", 'H'], ["''", 'F']].forEach(([m, w]) => M.emitEdges(sb, `Bridovi tijela ${num} u ${w}`, verts.map(monge[w]), all, m, G.computeEdgeVisibility(verts, faces, VIEW[w])));
    const oriented = G.orientFacesOutward(verts, faces);
    const edges = new Map();
    oriented.forEach((f, i) => f.indices.forEach((a, j) => {
      const b = f.indices[(j + 1) % f.indices.length], key = `${Math.min(a, b)}-${Math.max(a, b)}`;
      if (!edges.has(key)) edges.set(key, { a: Math.min(a, b), b: Math.max(a, b), faces: [] });
      edges.get(key).faces.push(i);
    }));
    return { verts, names: all, oriented, edges: [...edges.values()] };
  }

  function insideFace(X, mesh, f) {
    return f.indices.every((a, i) => {
      const P = mesh.verts[a], Q = mesh.verts[f.indices[(i + 1) % f.indices.length]];
      return G.dot3(G.cross3(G.norm3(G.sub3(Q, P)), G.sub3(X, P)), f.normal) >= -1e-6;
    });
  }

  function polyPoly(c) {
    const { sb, monge, sp } = c, A = plotSolid(c, sp.solidA, 1), B = plotSolid(c, sp.solidB, 2), nodes = [];
    [[A, B, 'A', 'B'], [B, A, 'B', 'A']].forEach(([src, dst, sk, dk]) => src.edges.forEach(e => {
      const P = src.verts[e.a], d = G.sub3(src.verts[e.b], P);
      dst.oriented.forEach((f, fi) => {
        const den = G.dot3(f.normal, d);
        if (Math.abs(den) < 1e-9) return;
        const t = G.dot3(f.normal, G.sub3(dst.verts[f.indices[0]], P)) / den, X = G.add3(P, G.scale3(d, t));
        if (t < -1e-9 || t > 1 + 1e-9 || !insideFace(X, dst, f)) return;
        const old = nodes.find(q => G.dist3(q.X, X) < 1e-4);
        if (old) { e.faces.forEach(i => old[sk].add(i)); old[dk].add(fi); return; }
        nodes.push({ X, [sk]: new Set(e.faces), [dk]: new Set([fi]), src, dst, e, f });
      });
    }));
    nodes.forEach((q, i) => {
      const a = q.src.names[q.e.a], b = q.src.names[q.e.b], fn = q.f.indices.map(j => q.dst.names[j]);
      M.emitEdgeThroughFace(sb, monge, `Prodor ${i + 1}: brid ${a}${b} kroz plohu ${fn.join('')}`, { A: q.src.verts[q.e.a], B: q.src.verts[q.e.b], a, b }, { pts: q.f.indices.map(j => q.dst.verts[j]), names: fn }, q.X, `${i + 1}`);
    });
    // Dvije tačke se spajaju ako leže na istoj plohi oba tijela
    nodes.forEach((p, i) => nodes.slice(i + 1).forEach((q, k) => {
      const j = i + 1 + k, fa = [...p.A].find(x => q.A.has(x)), fb = [...p.B].find(x => q.B.has(x));
      if (fa === undefined || fb === undefined) return;
      [["'", 'H'], ["''", 'F']].forEach(([m, w]) => {
        const vis = G.dot3(A.oriented[fa].normal, VIEW[w]) > 1e-6 && G.dot3(B.oriented[fb].normal, VIEW[w]) > 1e-6, a = monge[w](p.X), b = monge[w](q.X);
        if (G.dist2(a, b) > EPS) sb.addLine(`Prodorni lik u ${w}`, `Spoji ${i + 1}${m} i ${j + 1}${m} (${vis ? 'vidljivo' : 'nevidljivo'})`, vis ? `Obje plohe na kojima leže se vide.` : `Bar jedna od ploha je zaklonjena.`, a, b, vis ? 'visible' : 'hidden', '', gd.ruler);
      });
    }));
  }

  // ==================== Obla tijela ====================
  const lineCircle = (C, r, P, u) => {
    const o = G.sub2(P, C), b = G.dot2(o, u), q = b * b - G.dot2(o, o) + r * r;
    return q <= 1e-9 ? [] : [-1, 1].map(s => G.add2(P, G.scale2(u, -b + s * Math.sqrt(q))));
  };
  // Presjek dvije izvodnice iste pomoćne ravni
  const meet = (A, dA, B, dB) => {
    const n = G.cross3(dA, dB), l = G.dot3(n, n);
    if (l < 1e-9) return null;
    const t = G.dot3(G.cross3(G.sub3(B, A), dB), n) / l, s = G.dot3(G.cross3(G.sub3(B, A), dA), n) / l;
    return { P: G.add3(A, G.scale3(dA, t)), t, s };
  };

  /* bodies[i] = { wall, S, T, r, kind, s, t, rName }, traces(x) = { H: {P, u}, F: {P, u} } pravci tragova
     pomoćne ravni za parametar x; draw(x, i) crta te tragove. */
  function curved(c, bodies, traceOf, params, drawTraces) {
    const { sb, monge } = c, dirOf = (b, B) => (b.kind === 'cone' ? G.sub3(b.T, B) : G.sub3(b.T, b.S));
    const to3 = (w, p) => (w === 'H' ? { x: p.x - monge.x0, y: p.y - monge.y0, z: 0 } : { x: p.x - monge.x0, y: 0, z: monge.y0 - p.y });
    const cut = x => {
      const t = traceOf(x), g = bodies.map(b => lineCircle(monge[b.wall](b.S), b.r, t[b.wall].P, t[b.wall].u).map(p => to3(b.wall, p)));
      if (g.some(q => q.length < 2)) return null;
      const pts = [0, 1].flatMap(i => [0, 1].map(j => {
        const m = meet(g[0][i], dirOf(bodies[0], g[0][i]), g[1][j], dirOf(bodies[1], g[1][j]));
        return m && [m.t, m.s].every(v => v > -1e-6 && v < 1 + 1e-6) ? { i, j, P: m.P } : null;
      }));
      return { x, g, pts };
    };
    const exact = params.map(cut).filter(Boolean);
    let num = 1;
    exact.forEach((q, k) => {
      const ph = `Pomoćna ravan ${k + 1}`;
      drawTraces(ph, q.x, k + 1);
      const lab = q.g.map((gs, bi) => gs.map((_, i) => `${'ab'[bi]}${2 * k + i + 1}`));
      const used = bi => i => q.pts.some(p => p && (bi ? p.j : p.i) === i);
      bodies.forEach((b, bi) => {
        const s = M.side(monge, null, b.wall), o = M.side(monge, null, b.wall === 'H' ? 'F' : 'H');
        q.g[bi].forEach((B, i) => {
          if (!used(bi)(i)) return;
          const n = lab[bi][i], T = G.add3(B, dirOf(b, B)), p = s.proj(B), x = o.proj(B);
          sb.addPoint(ph, `Označi ${n}${s.mark}`, `Trag siječe osnovu tijela ${bi + 1}: odavde ide izvodnica.`, p, `${n}${s.mark}`);
          if (G.dist2(p, x) > EPS) sb.addLine(ph, `Vertikala iz ${n}${s.mark} do ose x`, `Osnova leži u ${b.wall}.`, p, x, 'construction', '', gd.perpX(monge, p.x));
          sb.addPoint(ph, `Označi ${n}${o.mark}`, `Na osi x.`, x, `${n}${o.mark}`);
          [[s, p], [o, x]].forEach(([v, a]) => {
            const e = v.proj(T), S = v.proj(b.S), E = v.proj(b.T);
            if (G.dist2(a, e) < EPS) return;
            if (b.kind === 'cone') sb.addLine(ph, `Spoji ${n}${v.mark} i ${b.t}${v.mark}`, `Izvodnica stošca.`, a, e, 'construction', '', gd.ruler);
            else sb.addLine(ph, `Kroz ${n}${v.mark} paralela sa ${b.s}${v.mark}${b.t}${v.mark}`, `Izvodnica valjka, iste dužine kao osa.`, a, e, 'construction', '', gd.par(S, E, `∥ ${b.s}${v.mark}${b.t}${v.mark}`, { a: S, b: E, destA: a, destB: e }));
          });
        });
      });
      q.pts.forEach(p => {
        if (!p) return;
        const n = `${num++}`, why = `Presjek izvodnica ${lab[0][p.i]} i ${lab[1][p.j]}: obje su u istoj pomoćnoj ravni.`;
        p.n = n;
        sb.addPoint(ph, `Označi ${n}'`, why, monge.H(p.P), `${n}'`);
        sb.addPoint(ph, `Označi ${n}''`, `Iste dvije izvodnice u F (i na vertikali iz ${n}').`, monge.F(p.P), `${n}''`);
      });
    });
    // Glatke krive: četiri niza (i, j) po parametru; susjedni nizovi se spajaju na krajevima raspona
    const [lo, hi] = [c.range[0], c.range[1]], all = [...Array(241).keys()].map(k => cut(lo + (hi - lo) * k / 240)).filter(Boolean).concat(exact).sort((a, b) => a.x - b.x);
    const arcs = [];
    [0, 1, 2, 3].forEach(k => {
      let run = [];
      all.forEach((q, i) => {
        const p = q.pts[k];
        if (p && (!run.length || G.dist3(run[run.length - 1], p.P) < 12)) run.push(p.P);
        else { if (run.length > 1) arcs.push(run); run = p ? [p.P] : []; }
        if (i === all.length - 1 && run.length > 1) arcs.push(run);
      });
    });
    // Poveži lukove čiji su krajevi blizu
    const loops = [];
    while (arcs.length) {
      let loop = arcs.shift(), grew = true;
      while (grew) {
        grew = false;
        const e = loop[loop.length - 1];
        const next = arcs.map((a, i) => ({ i, d0: G.dist3(e, a[0]), d1: G.dist3(e, a[a.length - 1]) })).sort((a, b) => Math.min(a.d0, a.d1) - Math.min(b.d0, b.d1))[0];
        if (next && Math.min(next.d0, next.d1) < 9 && Math.min(next.d0, next.d1) < G.dist3(e, loop[0])) {
          const a = arcs.splice(next.i, 1)[0];
          loop = loop.concat(next.d0 <= next.d1 ? a : a.slice().reverse());
          grew = true;
        }
      }
      loops.push(loop);
    }
    loops.filter(l => l.length > 8).forEach((l, i) => [['H', monge.H], ['F', monge.F]].forEach(([w, f]) =>
      M.emitCurve(sb, 'Prodorna krivulja', `Izvuci prodornu krivulju ${loops.length > 1 ? `${i + 1} ` : ''}u ${w}`, l.map(f), G.dist3(l[0], l[l.length - 1]) < 9)));
  }

  // Raspon parametra u kojem pomoćna ravan siječe oba tijela, pa n vrijednosti unutar njega
  function sweep(c, bodies, traceOf, from, to, n) {
    const { monge } = c, ok = x => { const t = traceOf(x); return bodies.every(b => lineCircle(monge[b.wall](b.S), b.r, t[b.wall].P, t[b.wall].u).length === 2); };
    const xs = [...Array(2001).keys()].map(i => from + (to - from) * i / 2000).filter(ok);
    if (!xs.length) throw new Error('Nijedna pomoćna ravan ne siječe oba tijela.');
    c.range = [xs[0], xs[xs.length - 1]];
    const [a, b] = c.range;
    return [...Array(n).keys()].map(i => a + (b - a) * (i + 0.5) / n);
  }

  function plotRound(c, bodies) {
    const { sb, monge, given } = c;
    bodies.forEach((b, i) => {
      const ph = `Tijelo ${i + 1}: ${b.kind === 'cone' ? 'stožac' : 'valjak'} (osnova u ${b.wall})`;
      given.points[b.s] = b.S; given.points[b.t] = b.T; given[b.rName] = b.r;
      sb.addMongePoint(ph, b.s, b.S); sb.addMongePoint(ph, b.t, b.T);
      M.emitRoundSolid(sb, monge, ph, b);
    });
  }
  const freeX = (c, ph, p, n) => c.sb.addPoint(ph, `Izaberi tačku ${n} na osi x`, `Slobodan izbor, ali tako da tragovi sijeku obje osnove.`, p, n, 'point', { tool: 'ruler', free: true });
  // Trag pomoćne ravni od X do iza kružnice osnove
  const traceEnd = (c, b, t) => { const h = lineCircle(c.monge[b.wall](b.S), b.r, t.P, t.u); return h; };

  const KINDS = {
    poly_poly: polyPoly,

    // Pomoćne ravni paralelne sa obje ose
    cyl_cyl(c) {
      const { sb, monge, sp } = c, A = sp.cylA, B = sp.cylB;
      const bodies = [{ wall: 'H', S: A.S, T: A.T, r: A.r, kind: 'cyl', s: 'M', t: 'N', rName: 'r1' }, { wall: 'F', S: B.S, T: B.T, r: B.r, kind: 'cyl', s: 'P', t: 'R', rName: 'r2' }];
      plotRound(c, bodies);
      // Jedna takva ravan: kroz osu MN i paralelu sa PR kroz N
      const ph = 'Smjer pomoćnih ravni', half = G.scale3(G.sub3(B.S, B.T), 0.5), U = G.add3(A.T, half);
      [["'", monge.H], ["''", monge.F]].forEach(([m, f]) => {
        const a = f(A.T), b = f(U), p = f(B.S), r = f(B.T);
        sb.addLine(ph, `Kroz N${m} paralela sa P${m}R${m}, pola dužine → U${m}`, `Ravan kroz MN i NU je paralelna sa obje ose.`, a, b, 'construction', '', gd.par(p, r, `∥ P${m}R${m}`, { a: p, b: r, ratio: 0.5, destA: a, destB: b }));
        sb.addPoint(ph, `Označi U${m}`, `Kraj nanesene dužine.`, b, `U${m}`);
      });
      const { traces } = M.emitPlaneFromLineAndPoint(sb, monge, ph, 'p', A.T, U, A.S, 'D', { lM: 'N', lN: 'U', lA: 'M', qName: 'q' });
      const uH = G.norm2(G.sub2(traces.hB, traces.hA)), uF = G.norm2(G.sub2(traces.fB, traces.fA));
      const traceOf = x => ({ H: { P: monge.X(x), u: uH }, F: { P: monge.X(x), u: uF } });
      const xs = sweep(c, bodies, traceOf, -400, 500, 5);
      curved(c, bodies, traceOf, xs, (phk, x, k) => {
        const X = monge.X(x), t = traceOf(x), n = `X${k}`;
        // Osa x može biti daleko: ravan se tada bira tačkom na osnovi, a do ose x se produži
        freeX(c, phk, X, n);
        [[0, 'H', traces.hA, traces.hB, traces.hName, "'"], [1, 'F', traces.fA, traces.fB, traces.fName, "''"]].forEach(([i, w, a, b, nm]) => {
          const h = traceEnd(c, bodies[i], t[w]), far = h.sort((p, q) => G.dist2(q, X) - G.dist2(p, X))[0];
          sb.addLine(phk, `Kroz ${n} paralela sa ${nm}`, `Trag pomoćne ravni u ${w}.`, X, G.add2(far, G.scale2(G.norm2(G.sub2(far, X)), 4)), 'construction', '', gd.par(a, b, `∥ ${nm}`));
        });
      });
    },

    // Pomoćne ravni kroz vrh stošca, paralelne sa osom valjka: svi prvi tragovi idu kroz Q'
    cyl_cone(c) {
      const { sb, monge, sp } = c, C = sp.cyl, K = sp.cone;
      const bodies = [{ wall: 'H', S: C.S, T: C.T, r: C.r, kind: 'cyl', s: 'M', t: 'L', rName: 'rv' }, { wall: 'H', S: K.S, T: K.V, r: K.r, kind: 'cone', s: 'S', t: 'V', rName: 'rs' }];
      plotRound(c, bodies);
      const d = G.sub3(C.T, C.S), Q = G.add3(K.V, G.scale3(d, -K.V.z / d.z)), ph = 'Tačka Q kroz koju idu svi tragovi';
      const q1 = monge.H(Q), q2 = monge.F(Q), v1 = monge.H(K.V), v2 = monge.F(K.V);
      sb.addLine(ph, "Kroz V'' paralela sa M''L'' do ose x", `Prava kroz vrh stošca paralelna sa osom valjka leži u svakoj pomoćnoj ravni.`, v2, q2, 'construction', '', gd.par(monge.F(C.S), monge.F(C.T), "∥ M''L''"));
      sb.addPoint(ph, "Označi Q''", `Presjek sa osom x: tu ta prava probada H.`, q2, "Q''");
      sb.addLine(ph, "Kroz V' paralela sa M'L'", `Prva projekcija iste prave.`, v1, G.add2(q1, G.scale2(G.norm2(G.sub2(q1, v1)), 4)), 'construction', '', gd.par(monge.H(C.S), monge.H(C.T), "∥ M'L'"));
      if (G.dist2(q1, q2) > EPS) sb.addLine(ph, "Vertikala iz Q'' → Q'", `Presjek sa prvom projekcijom.`, q2, q1, 'construction', '', gd.perpX(monge, q2.x));
      sb.addPoint(ph, "Označi Q'", `Kroz Q' prolazi prvi trag svake pomoćne ravni.`, q1, "Q'");
      const a0 = Math.atan2(monge.H(K.S).y - q1.y, monge.H(K.S).x - q1.x);
      const traceOf = x => { const u = { x: Math.cos(a0 + x), y: Math.sin(a0 + x) }; return { H: { P: q1, u } }; };
      const xs = sweep(c, bodies, traceOf, -1.2, 1.2, 6);
      curved(c, bodies, traceOf, xs, (phk, x) => {
        const t = traceOf(x).H, far = bodies.flatMap(b => traceEnd(c, b, t)).sort((p, q) => G.dist2(q, q1) - G.dist2(p, q1))[0];
        sb.addLine(phk, "Kroz Q' povuci zraku preko obje osnove", `Smjer je slobodan, ali mora sjeći obje kružnice.`, q1, G.add2(far, G.scale2(t.u, 4)), 'construction', '', { tool: 'ruler', free: true });
      });
    },

    // Pomoćne ravni kroz spojnicu vrhova
    cone_cone(c) {
      const { sb, monge, sp } = c, A = sp.coneA, B = sp.coneB;
      const bodies = [{ wall: 'H', S: A.S, T: A.V, r: A.r, kind: 'cone', s: 'M', t: 'U', rName: 'r' }, { wall: 'F', S: B.S, T: B.V, r: B.r, kind: 'cone', s: 'N', t: 'V', rName: 'r' }];
      plotRound(c, bodies);
      const d = G.sub3(B.V, A.V), at = t => G.add3(A.V, G.scale3(d, t)), Q1 = at(-A.V.z / d.z), Q2 = at(-A.V.y / d.y), ph = 'Spojnica vrhova UV i njeni prodori';
      [["'", monge.H], ["''", monge.F]].forEach(([m, f]) => {
        const [e1, e2] = M.spanLineThrough(f(A.V), G.sub2(f(B.V), f(A.V)), [f(A.V), f(B.V), f(Q1), f(Q2)], 5);
        sb.addLine(ph, `Spoji U${m} i V${m} i produži`, `Spojnica vrhova leži u svakoj pomoćnoj ravni.`, e1, e2, 'construction', '', gd.ruler);
      });
      [[Q1, 'Q₁', monge.F, "''", monge.H, "'", 'H'], [Q2, 'Q₂', monge.H, "'", monge.F, "''", 'F']].forEach(([Q, n, f, m, g, k, w]) => {
        sb.addPoint(ph, `Označi ${n}${m}`, `Presjek spojnice i ose x: tu ona probada ${w}.`, f(Q), `${n}${m}`);
        if (G.dist2(f(Q), g(Q)) > EPS) sb.addLine(ph, `Vertikala iz ${n}${m} → ${n}${k}`, `Druga projekcija prodora.`, f(Q), g(Q), 'construction', '', gd.perpX(monge, f(Q).x));
        sb.addPoint(ph, `Označi ${n}${k}`, `Kroz nju prolaze svi tragovi pomoćnih ravni u ${w}.`, g(Q), `${n}${k}`);
      });
      const q1 = monge.H(Q1), q2 = monge.F(Q2);
      const traceOf = x => { const X = monge.X(x); return { H: { P: q1, u: G.norm2(G.sub2(X, q1)) }, F: { P: q2, u: G.norm2(G.sub2(X, q2)) } }; };
      const xs = sweep(c, bodies, traceOf, -monge.x0 + 6, G.A3_W - monge.x0 - 6, 6);
      curved(c, bodies, traceOf, xs, (phk, x, k) => {
        const X = monge.X(x), t = traceOf(x), n = `X${k}`;
        freeX(c, phk, X, n);
        [[0, 'H', q1, "Q₁'"], [1, 'F', q2, "Q₂''"]].forEach(([i, w, q, qn]) => {
          const pts = traceEnd(c, bodies[i], t[w]).concat(X, q), [e1, e2] = M.spanLineThrough(q, t[w].u, pts, 3);
          sb.addLine(phk, `Spoji ${n} i ${qn}`, `Trag pomoćne ravni u ${w}.`, e1, e2, 'construction', '', gd.ruler);
        });
      });
    }
  };

  function solve(task) {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy), sb = SB.create(monge);
    sb.addMongeAxes(55, 195, 115, 115);
    const c = { sb, monge, sp: task.spec, given: { points: {} } };
    KINDS[task.spec.kind](c);
    const notes = task.scanMissing ? [{ level: 'warn', text: 'Stranica ovog zadatka nedostaje u skeniranoj zbirci — provjeri brojeve u svojoj knjizi.' }] : [];
    return { title: task.title, notes, monge, steps: sb.steps, given: c.given };
  }

  return { solve };
})();
