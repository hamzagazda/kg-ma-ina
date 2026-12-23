/* ==========================================================================
   dodatni.js — zadaci iz IV i V grafičkog rada koji nemaju standardan oblik:
   4.2 ikosaedar, 4.6 rotacija do pravca pogleda, 5.3 prizma sa upisanom
   kružnicom, 5.9 oktaedar sa bridom na pravcu.
   ========================================================================== */

window.KGSolverDodatni = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const P = window.KGSolverProjiciranje;
  const T = window.KGSolverTransformacija;
  const gd = M.guide;

  const KINDS = {
    // 4.2: duža dijagonala okomita na H; zadana je ivica BC donjeg petougla
    icosahedron_2t(task, sp) {
      const { B, C } = sp, a = G.dist3(B, C), R = a / (2 * Math.sin(Math.PI / 5)), cap = Math.sqrt(a * a - R * R);
      const mid = G.scale3(G.add3(B, C), 0.5), u = G.norm3(G.sub3(C, B));
      let v = { x: -u.y, y: u.x, z: 0 };
      if (v.x > 0) v = G.scale3(v, -1);
      const S = G.add3(mid, G.scale3(v, R * Math.cos(Math.PI / 5)));
      const a0 = Math.atan2(B.y - S.y, B.x - S.x), dir = Math.sin(Math.atan2(C.y - S.y, C.x - S.x) - a0) >= 0 ? 1 : -1;
      const ring = (z, off) => [...Array(5).keys()].map(i => ({ x: S.x + R * Math.cos(a0 + dir * (i + off) * 2 * Math.PI / 5), y: S.y + R * Math.sin(a0 + dir * (i + off) * 2 * Math.PI / 5), z }));
      const lo = ring(B.z, 0), hi = ring(B.z + R, 0.5);          // razmak petouglova je tačno R
      const verts = [{ x: S.x, y: S.y, z: B.z - cap }, ...lo, ...hi, { x: S.x, y: S.y, z: B.z + R + cap }];
      const names = [...'ABCDEFGHIJKL'];
      const faces = [0, 1, 2, 3, 4].flatMap(i => { const j = (i + 1) % 5; return [[0, 1 + i, 1 + j], [1 + i, 1 + j, 6 + i], [1 + j, 6 + j, 6 + i], [11, 6 + i, 6 + j]]; });
      const c = T.begin(task, { names, verts, faces }), { sb, monge } = c;

      T.drawBothViews(c, () => {
        const ph = 'Ikosaedar u H', H = P3 => monge.H(P3), cH = H(S), L = i => `${names[1 + i]}'`;
        ['B', 'C'].forEach(k => sb.addMongePoint('Zadana ivica BC', k, sp[k]));
        const pts = lo.map(H);
        M.emitCenterFromSide(sb, ph, cH, "T'", pts, L);
        M.emitCircleThrough(sb, ph, cH, "T'", pts[0], "B'");
        M.emitVerticesOnCircle(sb, ph, cH, "T'", pts, L);
        hi.forEach((q, i) => {
          const from = lo[(i + 3) % 5], n = names[6 + i], k = names[1 + (i + 3) % 5];
          sb.addLine(ph, `Kroz ${k}' i T' prečnik → ${n}'`, `Gornji petougao je zakrenut za pola koraka, pa je ${n} nasuprot ${k}.`, H(from), H(q), 'construction', '', gd.ruler);
          sb.addPoint(ph, `Označi ${n}'`, `Drugi kraj prečnika.`, H(q), `${n}'`);
        });
        ['A', 'L'].forEach(n => sb.addPoint(ph, `${n}' se poklapa sa T'`, `Duža dijagonala AL je okomita na H.`, cH, `${n}'`));
        const h = M.emitRegularHeight(sb, 'Visine ikosaedra', cH, "T'", H(B), "B'", H(C), "C'");
        const phF = 'Ikosaedar u F', X = monge.F(B), Tx = z => monge.F({ x: S.x, y: 0, z });
        // Osa u F i tri nivoa
        const lvl = z => [{ x: Tx(0).x - R - 6, y: Tx(z).y }, { x: Tx(0).x + R + 6, y: Tx(z).y }];
        sb.addLine(phF, "Vertikala iz T'", `Osa AL u drugoj projekciji.`, cH, G.add2(Tx(verts[11].z), { x: 0, y: -4 }), 'construction', '', gd.perpX(monge, cH.x));
        sb.addLine(phF, "Kroz B'' horizontala", `Nivo donjeg petougla.`, ...lvl(B.z), 'construction', '', Object.assign(gd.parX(monge), { from: X }));
        sb.addPoint(phF, "Označi T₁", `Presjek ose i donjeg nivoa.`, Tx(B.z), 'T₁');
        sb.addPoint(phF, `Od T₁ gore nanesi |T'B'| → T₂`, `Kod ikosaedra je razmak petouglova jednak poluprečniku.`, Tx(B.z + R), 'T₂', 'point', { tool: 'compass', measure: { a: cH, b: H(B), destA: Tx(B.z), destB: Tx(B.z + R) } });
        sb.addLine(phF, 'Kroz T₂ horizontala', `Nivo gornjeg petougla.`, ...lvl(B.z + R), 'construction', '', Object.assign(gd.parX(monge), { from: Tx(B.z + R) }));
        [['A', B.z, -cap, 'T₁', 'dole'], ['L', B.z + R, cap, 'T₂', 'gore']].forEach(([n, z, d, t, w]) => sb.addPoint(phF, `Od ${t} ${w} nanesi visinu kape → ${n}''`, `Visina kape je ${G.fmt(cap)} mm.`, Tx(z + d), `${n}''`, 'point', { tool: 'compass', measure: { a: h.a, b: h.b, destA: Tx(z), destB: Tx(z + d) } }));
        verts.slice(1, 11).forEach((q, i) => {
          const n = names[1 + i], f = monge.F(q);
          if (sb.isMarked(f, `${n}''`)) return;
          sb.addLine(phF, `Vertikala iz ${n}' do svog nivoa`, `Presjek daje ${n}''.`, H(q), f, 'construction', '', gd.perpX(monge, f.x));
          sb.addPoint(phF, `Označi ${n}''`, `Na nivou ${i < 5 ? 'donjeg' : 'gornjeg'} petougla.`, f, `${n}''`);
        });
      });
      T.transform(c, {
        first: q => T.axisThrough(q, sp.M, 'M', sp.N, 'N'),
        second: (q, ax, n) => T.axis34Through(q, ax, n, sp.P, 'P', sp.S, 'S')
      });
      return { monge, steps: sb.steps, given: { points: { B, C, M: sp.M, N: sp.N, P: sp.P, S: sp.S } } };
    },

    // 4.6: rotacija dok pravac RS ne postane okomit na F
    rot_frontala_view_s(task, sp) {
      const points = { M: sp.M, N: sp.N };
      sp.names.forEach((k, i) => { points[k] = sp.verts[i]; });
      const parsed = { type: 'rotation_frontala', solid: 'prizma', nSides: 4, origin: task.origin, axisAngle: sp.axisAngle, points };
      const sol = T.solveRotation(parsed, { R: sp.R, S: sp.S });
      return Object.assign(sol, { given: { axisAngle: sp.axisAngle, points: Object.assign({ R: sp.R, S: sp.S }, points) } });
    },

    // 5.3: prizma u ravnini E; zadana upisana kružnica, jedna stranica paralelna sa H
    prism_inscribed_edge_H(task, sp) {
      const monge = G.makeMonge(task.origin.ox, task.origin.oy), sb = SB.create(monge), n = sp.nSides, E = sp.planeE;
      sb.addMongeAxes(130, 130, 125, 130);
      const S = G.solvePointOnPlane(E, sp.rawS), nPl = G.planeNormal(E);
      const traces = M.drawPlaneTraces(sb, monge, E, 'E');
      M.emitGivenPlanePoint(sb, monge, 'Središte S u ravnini E', 'S', sp.rawS, S, traces);
      const shape = M.trueShape(monge, traces), ph = 'Osnova u pravoj veličini';
      M.emitObaranjePoint(sb, monge, 'Obaranje središta S', 'S', S, traces, shape.dir);
      const C = shape.pt(S), foot = G.footOnLine2(C, traces.hA, traces.hB), out = G.norm2(G.sub2(foot, C));
      const Tm = G.add2(C, G.scale2(out, sp.rIn)), t = G.norm2(G.sub2(traces.hB, traces.hA)), half = Math.PI / n, hs = sp.rIn * Math.tan(half);
      const names = [...'ABCDEFGH'].slice(0, n), lab = i => `(${names[i]})`;
      // Stranica AB je paralelna sa tragom, na udaljenosti r upisane kružnice od (S)
      const uH3 = G.norm3({ x: -nPl.y, y: nPl.x, z: 0 }), slope = G.norm3(G.cross3(nPl, uH3));
      const down = G.dot2(G.sub2(shape.pt(G.add3(S, slope)), C), out) > 0 ? slope : G.scale3(slope, -1);
      const A = G.add3(S, G.add3(G.scale3(down, sp.rIn), G.scale3(uH3, -hs)));
      const e1 = G.norm3(G.sub3(A, S)), B = G.add3(S, G.add3(G.scale3(down, sp.rIn), G.scale3(uH3, hs)));
      let base = P.regularPolygon(S, e1, G.norm3(G.cross3(nPl, e1)), G.dist3(S, A), n);
      if (G.dist3(base[1], B) > 1e-6) base = [base[0], ...base.slice(1).reverse()];
      const pts = base.map(shape.pt);
      sb.addCircle(ph, `Upisana kružnica oko (S), r = ${sp.rIn} mm`, `Zadana je upisana, a ne opisana kružnica.`, C, sp.rIn, 'circle', '', { measure: { given: 'rIn', show: 'r upisane kružnice', destA: C } });
      sb.addPoint(ph, 'Označi (T)', `Presjek kružnice i okomice iz (S) na eH'.`, Tm, '(T)');
      sb.addLine(ph, "Kroz (T) paralela sa eH'", `Stranica paralelna sa H je u ravnini paralelna sa tragom eH'.`, ...G.extendSeg2(pts[0], pts[1], 4, 4), 'construction', '', Object.assign(gd.par(traces.hA, traces.hB, "∥ eH'"), { from: Tm }));
      M.emitRay(sb, ph, `Iz (S) pod ${G.fmt(180 / n)}° prema (S)(T) → (A)`, `Pola središnjeg ugla.`, C, Tm, pts[0], 180 / n, `180° : ${n}`);
      sb.addPoint(ph, 'Označi (A)', `Presjek kraka i stranice.`, pts[0], '(A)');
      M.emitCircleThrough(sb, ph, C, '(S)', pts[0], '(A)');
      sb.addPoint(ph, 'Označi (B)', `Drugi presjek kružnice i stranice.`, pts[1], '(B)');
      M.emitVerticesOnCircle(sb, ph, C, '(S)', pts, lab);
      M.emitSides(sb, ph, pts, lab);
      void t;
      const n0 = [...'ABCDEFGHIJKLMNOP'].slice(n, 2 * n);
      M.finishSolid(sb, monge, { traces, base, baseNames: names, faces: M.prismFaces(n), top: { kind: 'prism', pts: base.map(q => G.add3(q, G.scale3(nPl, sp.v))), names: n0, measure: { given: 'v' } } });
      return { monge, steps: sb.steps, given: { planeE: E, points: { S: sp.rawS }, rIn: sp.rIn, v: sp.v } };
    },

    // 5.9
    octahedron_edge_center(task, sp) {
      const points = { M: sp.M, N: sp.N, S: sp.S };
      return Object.assign(window.KGSolverPDF.solve({ pdfVariant: 'octahedron_edge_line_center_S', origin: task.origin, points }), { given: { points } });
    }
  };

  function solve(task) {
    const sol = KINDS[task.spec.kind](task, task.spec);
    return Object.assign(sol, { title: task.title });
  }

  return { solve };
})();
