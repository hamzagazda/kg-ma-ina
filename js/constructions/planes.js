/* ==========================================================================
   planes.js — tragovi ravnine: iz odsječaka, okomito na pravac, kroz pravac i tačku
   Svaka funkcija vraća { E, eq, traces } gdje traces nosi krajeve tragova i imena.
   ========================================================================== */

(function (M) {
  const G = window.KGGeom;
  const gd = M.guide;
  const EPS = M.EPS;

  // ---- Ravnina zadana odsječcima E(ex, ey, ez); ∞ = trag paralelan toj osi ----
  function drawPlaneTraces(sb, monge, E, label = 'E') {
    const ph = `Tragovi ravnine ${label}`;
    const O = monge.X(0);
    const cut = {};
    [['x', E.ex, monge.X, 'osi x'], ['y', E.ey, monge.Y, "osi P' (y)"], ['z', E.ez, monge.Z, "osi P'' (z)"]].forEach(([k, v, at, where]) => {
      if (!isFinite(v) || v === null) return;
      cut[k] = at(v);
      sb.addPoint(ph, `Odmjeri ${label}${k} = ${G.fmt(v)} mm`, `Od O po ${where}, ${v >= 0 ? 'u pozitivnom' : 'u negativnom'} smjeru.`, cut[k], `${label}${k}`, 'point',
        { tool: 'ruler', measure: { given: `e${k}`, show: `${label}${k}`, destA: O, destB: cut[k] } });
    });
    const eq = M.planeEqFromE(E);
    const t = M.makeTraces(E, eq, label, { pEx: cut.x || null, pEy: cut.y || null, pEz: cut.z || null, hasH: true, hasF: true });

    const trace = (other, down) => {
      if (cut.x && other) return [...G.extendSeg2(cut.x, other, down ? 38 : 15, down ? 30 : 28), gd.ruler];
      if (cut.x) return [cut.x, { x: cut.x.x, y: cut.x.y + (down ? 75 : -75) }, gd.perpX(monge, cut.x.x)];
      if (other) return [{ x: other.x - 65, y: other.y }, { x: other.x + 65, y: other.y }, gd.parX(monge)];
      return null;
    };
    const f = trace(cut.z, false), h = trace(cut.y, true);
    [t.fA, t.fB] = f || M.xAxisEnds(monge);
    [t.hA, t.hB] = h || M.xAxisEnds(monge);
    t.hasF = Boolean(f);
    t.hasH = Boolean(h);
    const why = (a, b) => (a && b ? `Spoji ${label}x i ${label}${b}.` : a ? `Okomito na osu x kroz ${label}x (drugi odsječak je ∞).` : `Paralelno sa osom x kroz ${label}${b}.`);
    if (f) sb.addLine(ph, `Povuci trag ${t.fName}`, why(cut.x, cut.z && 'z'), t.fA, t.fB, 'trace', t.fName, f[2]);
    if (h) sb.addLine(ph, `Povuci trag ${t.hName}`, why(cut.x, cut.y && 'y'), t.hA, t.hB, 'trace', t.hName, h[2]);
    return t;
  }

  // Povuci trag kroz poznatu tačku u zadatom smjeru
  function traceThrough(sb, ph, t, which, seed, u, anchors, desc, guide, pad = 32) {
    const isH = which === 'H';
    const [a, b] = M.spanLineThrough(seed, u, anchors, pad);
    if (isH) { t.hA = a; t.hB = b; } else { t.fA = a; t.fB = b; }
    const nm = isH ? t.hName : t.fName;
    sb.addLine(ph, `Povuci trag ${nm}`, desc, a, b, 'trace', nm, guide);
  }

  // ---- Ravnina kroz S okomita na osu ----
  // opts.axis = { A, B, a, b }: dvije stvarno nacrtane tačke ose i njihova imena (ako osa ne ide kroz S)
  function emitPlanePerpToLine(sb, monge, ph, axisName, S, V, label = 'E', opts = {}) {
    const s = opts.sLbl || 'S', v = opts.vLbl || 'V';
    const ax = opts.axis || { A: S, B: V, a: s, b: v };
    const n = G.norm3(G.sub3(V, S));
    const eq = { n, d: G.dot3(n, S) };
    const E = M.planeEFromNormalPoint(n, S);
    const t = M.makeTraces(E, eq, label, { hasH: Boolean(M.traceLine3(n, eq.d, 'H')), hasF: Boolean(M.traceLine3(n, eq.d, 'F')), pEx: null });
    [t.hA, t.hB] = M.xAxisEnds(monge);
    [t.fA, t.fB] = M.xAxisEnds(monge);
    const sH = monge.H(S), sF = monge.F(S);
    const aH = [monge.H(ax.A), monge.H(ax.B)], aF = [monge.F(ax.A), monge.F(ax.B)];
    const axH = `${ax.a}'${ax.b}'`, axF = `${ax.a}''${ax.b}''`;
    const perpH = at => gd.perp(at, aH[0], aH[1], `⊥ ${axH}`);
    const perpF = at => gd.perp(at, aF[0], aF[1], `⊥ ${axF}`);
    const done = () => ({ E, eq, traces: t });

    if (!opts.skipAxis) {
      if (G.dist2(...aH) > EPS) sb.addLine(ph, `Povuci osu ${axH}`, `Prva projekcija ose.`, aH[0], aH[1], 'construction', axH, gd.ruler);
      if (G.dist2(...aF) > EPS) sb.addLine(ph, `Povuci osu ${axF}`, `Druga projekcija ose.`, aF[0], aF[1], 'construction', axF, gd.ruler);
    }
    const uH = { x: -n.y, y: n.x }, uF = { x: n.z, y: n.x };

    if (!t.hasH) {
      traceThrough(sb, ph, t, 'F', sF, { x: 1, y: 0 }, [sF], `Osa je okomita na H, pa je ravnina ${label} paralelna sa H: ima samo trag ${t.fName}, paralelan sa osom x kroz ${s}''.`, gd.parX(monge), 55);
      return done();
    }
    if (!t.hasF) {
      traceThrough(sb, ph, t, 'H', sH, { x: 1, y: 0 }, [sH], `Osa je okomita na F, pa je ravnina ${label} paralelna sa F: ima samo trag ${t.hName}, paralelan sa osom x kroz ${s}'.`, gd.parX(monge), 55);
      return done();
    }

    if (Math.abs(n.x) < 1e-6) {
      // Osa je u profilnoj ravnini: okomica se povuče u profilnom pogledu, tragovi su ∥ x
      const a3 = M.profilePoint(sb, monge, ph, ax.a, ax.A), b3 = M.profilePoint(sb, monge, ph, ax.b, ax.B);
      sb.addLine(ph, `Spoji ${ax.a}'''–${ax.b}'''`, `Osa u profilnom pogledu ima pravu dužinu.`, a3, b3, 'construction', '', gd.ruler);
      const s3 = ax.A === S ? a3 : M.profilePoint(sb, monge, ph, s, S);
      const py = monge.X(-E.ey), pz = monge.Z(E.ez), Py = monge.Y(E.ey);
      const l = label.toLowerCase();
      const [e1, e2] = M.spanLineThrough(s3, G.sub2(pz, py), [s3, py, pz], 8);
      sb.addLine(ph, `Kroz ${s}''' okomica na osu → ${l}'''`, `To je ravnina ${label} viđena sa strane.`, e1, e2, 'trace', `${l}'''`, gd.perp(s3, a3, b3, `⊥ ${ax.a}'''${ax.b}'''`));
      sb.addPoint(ph, `Označi ${label}z`, `Presjek ${l}''' i ose P''.`, pz, `${label}z`);
      sb.addPoint(ph, `Označi ${label}y'''`, `Presjek ${l}''' i ose x.`, py, `${label}y'''`);
      M.turnY(sb, monge, ph, `${label}y`, E.ey, true);
      sb.addPoint(ph, `Označi ${label}y`, `Kraj luka na osi P'.`, Py, `${label}y`);
      t.profile = { a: py, b: pz };
      traceThrough(sb, ph, t, 'F', pz, { x: 1, y: 0 }, [pz, sF], `Ravnina je paralelna sa osom x: ${t.fName} ide kroz presjek ${l}''' i ose P''.`, gd.parX(monge), 50);
      traceThrough(sb, ph, t, 'H', Py, { x: 1, y: 0 }, [Py, sH], `${t.hName} ide kroz prenesenu tačku ${label}y na osi P'.`, gd.parX(monge), 50);
      return done();
    }

    const pEx = monge.X(eq.d / n.x);
    const exOk = M.near(pEx, sH, 420);
    t.pEx = exOk ? pEx : null;
    const markEx = from => sb.addPoint(ph, `Označi ${label}x = ${from} ∩ osa x`, `Oba traga prolaze kroz ovu tačku.`, pEx, `${label}x`);

    if (Math.abs(n.z) < 1e-6) {
      traceThrough(sb, ph, t, 'H', sH, uH, [sH, exOk && pEx], `Osa je paralelna sa H, pa ${t.hName} ide direktno kroz ${s}' okomito na ${axH}.`, perpH(sH), 40);
      if (exOk) { markEx(t.hName); traceThrough(sb, ph, t, 'F', pEx, { x: 0, y: 1 }, [sF], `Ravnina je okomita na H, pa je ${t.fName} okomit na osu x.`, gd.perpX(monge, pEx.x), 10); }
      return done();
    }
    if (Math.abs(n.y) < 1e-6) {
      traceThrough(sb, ph, t, 'F', sF, uF, [sF, exOk && pEx], `Osa je paralelna sa F, pa ${t.fName} ide direktno kroz ${s}'' okomito na ${axF}.`, perpF(sF), 40);
      if (exOk) { markEx(t.fName); traceThrough(sb, ph, t, 'H', pEx, { x: 0, y: 1 }, [sH], `Ravnina je okomita na F, pa je ${t.hName} okomit na osu x.`, gd.perpX(monge, pEx.x), 10); }
      return done();
    }

    // Opšti slučaj: sutražnica kroz S daje jednu tačku traga
    const [xA, xB] = M.xAxisEnds(monge);
    const mx = G.intersectLines2(sH, G.add2(sH, uH), xA, xB);   // m' ⊥ osa', siječe x
    const fx = G.intersectLines2(sF, G.add2(sF, uF), xA, xB);   // f'' ⊥ osa'', siječe x
    const viaM = () => {                                        // tačka na eF''
      if (Math.abs(S.y) < EPS) return sF;
      const top = { x: mx.x, y: sF.y };
      const nm = sb.freeName('m₀', "'");
      sb.addLine(ph, `Horizontala m' ⊥ ${axH} kroz ${s}'`, `Horizontalna sutražnica ravnine ${label}: u H je okomita na osu. Povuci do ose x.`, sH, mx, 'construction', "m'", perpH(sH));
      sb.addPoint(ph, `${nm}' = m' ∩ osa x`, `Tu sutražnica probada F.`, mx, `${nm}'`);
      sb.addLine(ph, `m'' ∥ x kroz ${s}''`, `U F je horizontala paralelna sa osom x.`, sF, G.add2(top, { x: Math.sign(top.x - sF.x) * 4 || 4, y: 0 }), 'construction', "m''", gd.parX(monge));
      if (G.dist2(mx, top) > EPS) sb.addLine(ph, `Vertikala iz ${nm}' na m''`, `Presjek je tačka traga ${t.fName}.`, mx, top, 'construction', '', gd.perpX(monge, mx.x));
      sb.addPoint(ph, `Označi ${nm}''`, `Leži na tragu ${t.fName}.`, top, `${nm}''`);
      return top;
    };
    const viaF = () => {                                        // tačka na eH'
      if (Math.abs(S.z) < EPS) return sH;
      const low = { x: fx.x, y: sH.y };
      const nm = sb.freeName('f₀', "'");
      sb.addLine(ph, `Frontala f'' ⊥ ${axF} kroz ${s}''`, `Frontalna sutražnica ravnine ${label}: u F je okomita na osu. Povuci do ose x.`, sF, fx, 'construction', "f''", perpF(sF));
      sb.addPoint(ph, `${nm}'' = f'' ∩ osa x`, `Tu sutražnica probada H.`, fx, `${nm}''`);
      sb.addLine(ph, `f' ∥ x kroz ${s}'`, `U H je frontala paralelna sa osom x.`, sH, G.add2(low, { x: Math.sign(low.x - sH.x) * 4 || 4, y: 0 }), 'construction', "f'", gd.parX(monge));
      if (G.dist2(fx, low) > EPS) sb.addLine(ph, `Vertikala iz ${nm}'' na f'`, `Presjek je tačka traga ${t.hName}.`, fx, low, 'construction', '', gd.perpX(monge, fx.x));
      sb.addPoint(ph, `Označi ${nm}'`, `Leži na tragu ${t.hName}.`, low, `${nm}'`);
      return low;
    };
    const F = p => traceThrough(sb, ph, t, 'F', p, uF, [p, sF, exOk && pEx], `Kroz tačku traga, okomito na ${axF}.`, perpF(p));
    const H = p => traceThrough(sb, ph, t, 'H', p, uH, [p, sH, exOk && pEx], `Kroz tačku traga, okomito na ${axH}.`, perpH(p));
    if (!exOk) { F(viaM()); H(viaF()); return done(); }
    if (G.dist2(mx, sH) <= G.dist2(fx, sF)) { F(viaM()); markEx(t.fName); H(pEx); } else { H(viaF()); markEx(t.hName); F(pEx); }
    return done();
  }

  // ---- Ravnina kroz pravac p(M, N) i tačku A ----
  function emitPlaneFromLineAndPoint(sb, monge, ph, p, Mp, Np, A, label = 'E', opts = {}) {
    const lM = opts.lM || 'M', lN = opts.lN || 'N', lA = opts.lA || 'A', q = opts.qName || 'q';
    const dir = G.sub3(Np, Mp);
    let n = G.norm3(G.cross3(dir, G.sub3(A, Mp)));
    if (n.z < -G.EPS || (Math.abs(n.z) <= G.EPS && n.y < -G.EPS)) n = G.scale3(n, -1);
    const eq = { n, d: G.dot3(n, A) };
    const E = M.planeEFromNormalPoint(n, A);
    const t = M.makeTraces(E, eq, label, { hasH: Boolean(M.traceLine3(n, eq.d, 'H')), hasF: Boolean(M.traceLine3(n, eq.d, 'F')), pEx: null });
    [t.hA, t.hB] = M.xAxisEnds(monge);
    [t.fA, t.fB] = M.xAxisEnds(monge);

    const drawLine = (nm, P, Q, a, b, par) => ["'", "''"].forEach(m => {
      const f = m === "'" ? monge.H : monge.F;
      if (G.dist2(f(P), f(Q)) < EPS) return;
      if (par) sb.addLine(ph, `${nm}${m} ∥ ${p}${m} kroz ${lA}${m}`, `Dva paralelna pravca određuju ravninu ${label}.`, f(P), f(Q), 'construction', `${nm}${m}`, gd.par(f(Mp), f(Np), `∥ ${p}${m}`));
      else sb.addLine(ph, `Povuci ${nm}${m} kroz ${a}${m} i ${b}${m}`, `${m === "'" ? 'Prva' : 'Druga'} projekcija pravca ${nm}.`, f(P), f(Q), 'construction', `${nm}${m}`, gd.ruler);
    });

    // Prodori pravca kroz F (y = 0) i H (z = 0)
    const pierce = (nm, P, Q) => {
      const d = G.sub3(Q, P);
      const one = (c, src, dst, ms, md, tag, wall) => {
        if (Math.abs(d[c]) < 1e-6) return null;
        const X3 = G.add3(P, G.scale3(d, -P[c] / d[c]));
        const x = src(X3), r = dst(X3);
        if (!M.near(x, src(P), 340) || !M.near(r, dst(P), 340)) return null;
        const up = sb.freeName(`${nm.toUpperCase()}${tag}`, ms);
        const far = Math.abs(P[c]) > Math.abs(Q[c]) ? P : Q;
        if (Math.abs(P[c]) > EPS && Math.abs(Q[c]) > EPS && G.dist2(src(far), x) > EPS) {
          sb.addLine(ph, `Produži ${nm}${ms} do ose x`, `Tražimo gdje ${nm} probada ${wall}.`, src(far), x, 'construction', '', gd.ruler);
        }
        sb.addPoint(ph, `${up}${ms} = ${nm}${ms} ∩ osa x`, `Prodor kroz ${wall}.`, x, `${up}${ms}`);
        if (G.dist2(x, r) > EPS) sb.addLine(ph, `Vertikala iz ${up}${ms} na ${nm}${md}`, `Presjek daje ${up}${md}.`, x, r, 'construction', '', gd.perpX(monge, x.x));
        sb.addPoint(ph, `Označi ${up}${md}`, `Leži na tragu ${md === "''" ? t.fName : t.hName}.`, r, `${up}${md}`);
        return { pt: r, name: `${up}${md}` };
      };
      return { F: one('y', monge.H, monge.F, "'", "''", 'F', 'F'), H: one('z', monge.F, monge.H, "''", "'", 'H', 'H') };
    };

    if (!opts.skipLineP) drawLine(p, Mp, Np, lM, lN);
    const pp = pierce(p, Mp, Np);
    let Q = G.add3(A, dir);
    if (pp.F || pp.H) drawLine(q, A, Q, lA, '', true);
    else { Q = Mp; drawLine(q, A, Mp, lA, lM); }
    const qp = pierce(q, A, Q);

    const pEx = Math.abs(n.x) > 1e-6 ? monge.X(eq.d / n.x) : null;
    const hits = w => [pp[w], qp[w]].filter((h, i, all) => h && (i === 0 || !all[0] || G.dist2(h.pt, all[0].pt) > EPS));
    const draw = (w, seeds) => {
      const nm = w === 'F' ? t.fName : t.hName;
      const u = w === 'F' ? { x: n.z, y: n.x } : { x: -n.y, y: n.x };
      const par = [[p, Mp, Np], [q, A, Q]].find(([, a, b]) => Math.abs(G.sub3(b, a)[w === 'F' ? 'y' : 'z']) < 1e-6);
      const f = w === 'F' ? monge.F : monge.H;
      const m = w === 'F' ? "''" : "'";
      const guide = seeds.length < 2 && par ? gd.par(f(par[1]), f(par[2]), `∥ ${par[0]}${m}`) : gd.ruler;
      traceThrough(sb, ph, t, w, seeds[0].pt, u, seeds.map(h => h.pt), seeds.length > 1 ? `Spoji ${seeds[0].name} i ${seeds[1].name}.` : `Kroz ${seeds[0].name}, paralelno sa ${par ? par[0] + m : 'osom x'} (taj pravac ne probada ${w}).`, guide, 30);
      void nm;
    };
    const order = hits('F').length >= hits('H').length ? ['F', 'H'] : ['H', 'F'];
    order.filter(w => (w === 'F' ? t.hasF : t.hasH)).forEach((w, i) => {
      const seeds = hits(w);
      if (i === 1 && pEx && M.near(pEx, monge.H(A), 420)) {
        t.pEx = pEx;
        const from = order[0] === 'F' ? t.fName : t.hName;
        if (!sb.isMarked(pEx, `${label}x`)) sb.addPoint(ph, `Označi ${label}x = ${from} ∩ osa x`, `Oba traga prolaze kroz ovu tačku.`, pEx, `${label}x`);
        if (!seeds.some(h => G.dist2(h.pt, pEx) < EPS)) seeds.push({ pt: pEx, name: `${label}x` });
      }
      if (!seeds.length) throw new Error(`Tragovi ravnine ${label} padaju predaleko van papira.`);
      draw(w, seeds);
    });
    return { E, eq, traces: t };
  }

  Object.assign(M, { drawPlaneTraces, emitPlanePerpToLine, emitPlaneFromLineAndPoint });
})(window.KGMonge);
