/* ==========================================================================
   pdfTasks.js — zadaci iz zbirke (Ortogonalna projekcija oblog i rogljastog tijela).
   Jedna funkcija = jedan zadatak; ključ u VARIANTS je parsed.pdfVariant.
   ========================================================================== */

window.KGSolverPDF = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const P = window.KGSolverProjiciranje;
  const gd = M.guide;
  const ALPHA = 'ABCDEFGHIJKLMN';
  const lab = names => i => `(${names[i]})`;

  // Presjek kružnice (C, R) sa pravcem u prostoru; biramo višu tačku
  function sphereLine(C, R, L0, uDir) {
    const u = G.norm3(uDir), oc = G.sub3(L0, C), b = G.dot3(oc, u);
    const disc = b * b - (G.dot3(oc, oc) - R * R);
    if (disc < -1e-4) throw new Error(`Dužina ${G.fmt(R)} mm je prekratka: kružnica ne siječe trag ravnine.`);
    const q = Math.sqrt(Math.max(0, disc));
    return [q, -q].map(t => G.add3(L0, G.scale3(u, t - b))).sort((p, r) => r.z - p.z)[0];
  }

  function plotAll(c, ph, names) {
    names.forEach(k => c.sb.addMongePoint(ph, k, c.pts[k]));
  }

  // Zadani pravac kroz dvije tačke, u obje projekcije
  function drawLine(c, ph, name, a, b, extra = []) {
    [["'", c.monge.H], ["''", c.monge.F]].forEach(([m, f]) => {
      const A = f(c.pts[a]), B = f(c.pts[b]);
      if (G.dist2(A, B) < M.EPS) return;
      const [e1, e2] = M.spanLineThrough(A, G.sub2(B, A), [A, B, ...extra.map(f)], 6);
      c.sb.addLine(ph, `Povuci ${name}${m} kroz ${a}${m} i ${b}${m}`, `Zadani pravac.`, e1, e2, 'construction', `${name}${m}`, gd.ruler);
    });
  }

  // Pravac kroz T paralelan sa osom (a, b): izvodnica plašta ili bočni brid
  function drawParallel(c, ph, name, T, tName, a, b, upTo) {
    [["'", c.monge.H], ["''", c.monge.F]].forEach(([m, f]) => {
      const A = f(c.pts[a]), B = f(c.pts[b]);
      if (G.dist2(A, B) < M.EPS) return;
      const [e1, e2] = M.spanLineThrough(f(T), G.sub2(B, A), [f(T), f(upTo)], 8);
      c.sb.addLine(ph, `Kroz ${tName}${m} paralela sa ${a}${m}${b}${m} → ${name}${m}`, `Lenjir uz ${a}${m}${b}${m}, klizni do ${tName}${m}.`, e1, e2, 'construction', `${name}${m}`, gd.par(A, B, `∥ ${a}${m}${b}${m}`));
    });
  }

  const measureOf = tl => ({ a: tl.pStart, b: tl.pEnd });
  const cone = (c, S, V, r, traces, rMeasure, title) => {
    M.emitRevolutionSolid(c.sb, c.monge, false, S, V, r, traces, { rMeasure });
    return { title };
  };
  const cylinder = (c, S, V, r, traces, rMeasure, title) => {
    M.emitRevolutionSolid(c.sb, c.monge, true, S, V, r, traces, { rMeasure });
    return { title };
  };

  // Osnova (već označena u pravoj veličini) → cijelo tijelo
  function solid(c, title, traces, base, baseNames, top) {
    const faces = top.faces || (top.kind === 'apex' ? M.pyramidFaces(base.length) : M.prismFaces(base.length));
    return { title, result3D: M.finishSolid(c.sb, c.monge, { traces, base, baseNames, faces, top }) };
  }
  const shift = (base, v) => base.map(p => G.add3(p, v));

  // Kvadrat iz stranice pts[0]–pts[1]: dvije okomice jednake dužine
  function squareFromSide(c, ph, pts, L) {
    [[1, 2], [0, 3]].forEach(([i, j]) => {
      c.sb.addLine(ph, `U ${L(i)} okomica na ${L(0)}${L(1)} dužine |${L(0)}${L(1)}| → ${L(j)}`, `Sve stranice kvadrata su jednake.`, pts[i], pts[j], 'construction', '',
        gd.perp(pts[i], pts[0], pts[1], `⊥ ${L(0)}${L(1)}`, { a: pts[0], b: pts[1], destA: pts[i], destB: pts[j] }));
      c.sb.addPoint(ph, `Označi ${L(j)}`, `Vrh kvadrata.`, pts[j], L(j));
    });
  }

  // Luk otvora r iz C koji siječe oboreni trag u T
  function arcToTrace(c, ph, C, cName, r, T, tName, measure, what) {
    const back = G.rotate2(T, C, 0.45);
    c.sb.addArc(ph, `Šestarom iz ${cName} otvorom ${G.fmt(r)} mm presijeci oboreni trag → ${tName}`, what, C, r, back, T, 'arc', '', { measure });
    c.sb.addPoint(ph, `Označi ${tName}`, `Presjek luka i oborenog traga.`, T, tName);
  }

  const TRUE = 'Osnova u pravoj veličini';

  const VARIANTS = {
    // Konus 1: osnova u E, vrh V, dodiruje F
    cone_touch_F(c) {
      const { sb, monge, pts, parsed } = c;
      const traces = M.drawPlaneTraces(sb, monge, parsed.planeE, 'E'), eq = traces.eq;
      plotAll(c, 'Zadani vrh', ['V']);
      const S = M.emitFootPerpOnPlane(sb, monge, 'S je podnožje okomice iz V na E', 'V', pts.V, eq, traces, 'S');
      const tr = M.traceLine3(eq.n, eq.d, 'F');
      const T = M.footOnLine3(S, tr.p0, G.add3(tr.p0, tr.u));
      const r = G.dist3(S, T), ph = 'Poluprečnik osnove iz dodira sa F';
      const po = M.emitPriklonica(sb, monge, ph, 'S', S, traces, 'F');
      sb.addPoint(ph, "Označi tačku dodira T''", `Osnova dodiruje F u podnožju okomice iz S'' na eF''. Priklonica |T''${po.name}| = r = ${G.fmt(r)} mm.`, monge.F(T), "T''");
      return cone(c, S, pts.V, r, traces, { a: po.a, b: po.b }, `Konus 1 u E (vrh V, dodiruje F) — r = ${G.fmt(r)} mm`);
    },

    // Konus 2: osa SV i tačka T na plaštu
    cone_axis_point_T(c) {
      const { sb, monge, pts } = c;
      plotAll(c, 'Osa SV i tačka T na plaštu', ['S', 'V', 'T']);
      const { traces, eq } = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ SV kroz S', 'SV', pts.S, pts.V);
      const ph = 'Izvodnica VT siječe ravninu osnove u A';
      drawLine(c, ph, 'i', 'V', 'T', [M.intersectLinePlane3(pts.V, pts.T, eq.n, eq.d)]);
      const A = M.emitLinePlaneIntersection(sb, monge, ph, 'i', pts.V, pts.T, eq, traces, 'A');
      const tl = M.emitTrueLength(sb, monge, 'Pravi poluprečnik r = |SA|', 'S', 'A', pts.S, A, { lenLabel: 'r' });
      return cone(c, pts.S, pts.V, tl.dist, traces, measureOf(tl), `Konus 2 (osa SV, T na plaštu) — r = ${G.fmt(tl.dist)} mm`);
    },

    // Konus 3: vrh V, osnova u E, ugao izvodnice prema osnovi
    cone_vertex_plane_angle(c) {
      const { sb, monge, pts, parsed } = c, alpha = parsed.angleDeg;
      const traces = M.drawPlaneTraces(sb, monge, parsed.planeE, 'E');
      plotAll(c, 'Zadani vrh', ['V']);
      const S = M.emitFootPerpOnPlane(sb, monge, 'S je podnožje okomice iz V na E', 'V', pts.V, traces.eq, traces, 'S');
      const ph = `Visina h i poluprečnik r iz ugla ${alpha}°`;
      const tl = M.emitTrueLength(sb, monge, ph, 'S', 'V', S, pts.V, { lenLabel: 'h' });
      const r = tl.dist / Math.tan(G.deg2rad(alpha));
      const u = G.norm2(G.sub2(tl.pEnd, tl.pStart));
      let v = G.perp2(u);
      if (v.y < 0) v = G.scale2(v, -1);
      const R = G.add2(tl.pStart, G.scale2(v, r));
      sb.addLine(ph, `U ${tl.startName} okomica na h`, `Na njoj leži poluprečnik osnove.`, tl.pStart, G.add2(R, G.scale2(v, 4)), 'construction', '', gd.perp(tl.pStart, tl.pStart, tl.pEnd, '⊥ h'));
      M.emitRay(sb, ph, `Iz ${tl.endName} pod ${90 - alpha}° prema h → Rₒ`, `Izvodnica sa osnovom zatvara ${alpha}°, pa sa visinom zatvara ${90 - alpha}°.`, tl.pEnd, tl.pStart, R, 90 - alpha, `90° − ${alpha}°`);
      sb.addPoint(ph, `Označi Rₒ: r = ${G.fmt(r)} mm`, `Presjek izvodnice i okomice.`, R, 'Rₒ');
      return cone(c, S, pts.V, r, traces, { a: tl.pStart, b: R }, `Konus 3 u E (vrh V, ugao ${alpha}°) — h = ${G.fmt(tl.dist)}, r = ${G.fmt(r)} mm`);
    },

    // Konus 4: ravnina ∥ x, središte S, A na obodu, visina h
    cone_plane_S_A_h(c) {
      const { sb, monge, pts, parsed } = c, E = parsed.planeE, h = parsed.v;
      const S = G.solvePointOnPlane(E, pts.S), A = G.solvePointOnPlane(E, pts.A);
      const V = G.add3(S, G.scale3(G.planeNormal(E), h));
      const traces = M.drawPlaneTraces(sb, monge, E, 'E');
      M.emitGivenPlanePoint(sb, monge, 'Tačke S i A u ravnini E', 'S', pts.S, S, traces);
      M.emitGivenPlanePoint(sb, monge, 'Tačke S i A u ravnini E', 'A', pts.A, A, traces);
      const tl = M.emitTrueLength(sb, monge, 'Pravi poluprečnik r = |SA|', 'S', 'A', S, A, { lenLabel: 'r' });
      P.emitAxisFromHeight(sb, monge, `Visina h = ${h} mm`, 'S', 'V', S, V, traces, { given: 'v', show: 'h' });
      return cone(c, S, V, tl.dist, traces, measureOf(tl), `Konus 4 u E — r = ${G.fmt(tl.dist)}, h = ${h} mm`);
    },

    // Konus 5: osa VA, izvodnica VB, visina h
    cone_axis_ray_gen_ray(c) {
      const { sb, monge, pts, parsed } = c, h = parsed.v;
      plotAll(c, 'Osa VA i izvodnica VB', ['V', 'A', 'B']);
      const S = M.emitMarkLengthOnRay(sb, monge, `Nanesi visinu h = ${h} mm na osu VA → S`, 'V', 'A', pts.V, pts.A, h, 'S', { measure: { given: 'v', show: 'h' } });
      const { traces, eq } = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ VA kroz S', 'VA', S, pts.V, 'E', { skipAxis: true, axis: { A: pts.V, B: pts.A, a: 'V', b: 'A' } });
      const ph = 'Izvodnica VB siječe ravninu osnove u C';
      drawLine(c, ph, 'i', 'V', 'B', [M.intersectLinePlane3(pts.V, pts.B, eq.n, eq.d)]);
      const C = M.emitLinePlaneIntersection(sb, monge, ph, 'i', pts.V, pts.B, eq, traces, 'C');
      const tl = M.emitTrueLength(sb, monge, 'Pravi poluprečnik r = |SC|', 'S', 'C', S, C, { lenLabel: 'r' });
      return cone(c, S, pts.V, tl.dist, traces, measureOf(tl), `Konus 5 (osa VA, izvodnica VB, h = ${h}) — r = ${G.fmt(tl.dist)} mm`);
    },

    // Konus 6: osa VT, vrh V, osnova prolazi kroz A
    cone_axis_VT_base_A(c) {
      const { sb, monge, pts } = c;
      plotAll(c, 'Osa VT i tačka A na osnovi', ['V', 'T', 'A']);
      drawLine(c, 'Osa VT i tačka A na osnovi', 'p', 'V', 'T');
      const { traces, eq } = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ VT kroz A', 'VT', pts.A, G.add3(pts.A, G.sub3(pts.T, pts.V)), 'E', { skipAxis: true, sLbl: 'A', axis: { A: pts.V, B: pts.T, a: 'V', b: 'T' } });
      const S = M.emitLinePlaneIntersection(sb, monge, 'S je presjek ose VT i ravnine E', 'p', pts.V, pts.T, eq, traces, 'S');
      const tl = M.emitTrueLength(sb, monge, 'Pravi poluprečnik r = |SA|', 'S', 'A', S, pts.A, { lenLabel: 'r' });
      return cone(c, S, pts.V, tl.dist, traces, measureOf(tl), `Konus 6 (osa VT, osnova kroz A) — r = ${G.fmt(tl.dist)}, h = ${G.fmt(G.dist3(S, pts.V))} mm`);
    },

    // Konus 7: osa SR, r i h zadani
    cone_axis_SR_r_h(c) {
      const { sb, monge, pts, parsed } = c, h = parsed.v, r = parsed.r;
      plotAll(c, 'Zadana osa SR', ['S', 'R']);
      const { V, dir } = pointOnAxis(c, 'S', 'R', h, 'V', { given: 'v', show: 'h' });
      const { traces } = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ SR kroz S', 'SR', pts.S, G.add3(pts.S, dir), 'E', { skipAxis: true, axis: { A: pts.S, B: pts.R, a: 'S', b: 'R' } });
      return cone(c, pts.S, V, r, traces, { given: 'r' }, `Konus 7 (osa SR) — r = ${r}, h = ${h} mm`);
    },

    // Konus 8: osnova okomita na F, ugao prema H
    cone_S_perpF_angleH(c) {
      const { sb, monge, pts, parsed } = c, { S } = pts, r = parsed.r, h = parsed.v, ang = parsed.angleDeg;
      const rad = G.deg2rad(ang), n = { x: Math.sin(rad), y: 0, z: Math.cos(rad) };
      const eq = { n, d: G.dot3(n, S) }, V = G.add3(S, G.scale3(n, h));
      plotAll(c, 'Zadano središte S', ['S']);
      const sF = monge.F(S), sH = monge.H(S), pEx = monge.X(eq.d / n.x), ph = `Ravnina osnove E ⊥ F, ${ang}° prema H`;
      sb.addLine(ph, "Kroz S'' horizontala", `Krak od kojeg mjerimo zadani ugao.`, { x: sF.x - 30, y: sF.y }, { x: sF.x + 30, y: sF.y }, 'construction', '', gd.parX(monge));
      const [fA, fB] = M.spanLineThrough(sF, G.sub2(pEx, sF), [sF, pEx], 12);
      sb.addLine(ph, `Kroz S'' pod ${ang}° prema horizontali → trag eF''`, `Ravnina je okomita na F, pa se u F vidi kao prava kroz S''.`, fA, fB, 'trace', "eF''", { tool: 'setsquare', from: sF, angleTo: { deg: ang, name: `zadano: ${ang}° prema H` } });
      sb.addPoint(ph, "Označi Ex = eF'' ∩ osa x", `Oba traga prolaze kroz ovu tačku.`, pEx, 'Ex');
      const hA = pEx, hB = { x: pEx.x, y: Math.max(sH.y + 40, pEx.y + 80) };
      sb.addLine(ph, "Povuci trag eH'", `Ravnina je okomita na F, pa je eH' okomit na osu x.`, hA, hB, 'trace', "eH'", gd.perpX(monge, pEx.x));
      const traces = M.makeTraces(M.planeEFromNormalPoint(n, S), eq, 'E', { hA, hB, fA, fB, hasH: true, hasF: true, pEx });
      const ph2 = `Visina h = ${h} mm`, vF = monge.F(V), vH = monge.H(V);
      sb.addLine(ph2, `Iz S'' okomica na eF'' dužine h = ${h} mm → V''`, `Osa je paralelna sa F, pa se u F vidi u pravoj veličini.`, sF, vF, 'construction', '', gd.perp(sF, fA, fB, "⊥ eF''", { given: 'v', show: 'h', destA: sF, destB: vF }));
      sb.addPoint(ph2, "Označi V''", `Kraj visine.`, vF, "V''");
      sb.addLine(ph2, "Vertikala iz V''", `Na njoj leži V'.`, vF, vH, 'construction', '', gd.perpX(monge, vF.x));
      sb.addLine(ph2, "Horizontala iz S' → V'", `Osa je paralelna sa F: y(V) = y(S).`, sH, vH, 'construction', '', gd.parX(monge));
      sb.addPoint(ph2, "Označi V'", `Presjek horizontale i vertikale.`, vH, "V'");
      return cone(c, S, V, r, traces, { given: 'r', show: 'r = prečnik : 2' }, `Konus 8 (osnova ⊥ F, ${ang}° prema H) — r = ${r}, h = ${h} mm`);
    },

    // Konus 9: istostrani u E, S na d1 od H i d2 od F
    cone_equilateral_plane_d1d2(c) {
      const { sb, monge, parsed } = c, E = parsed.planeE, { r, d1, d2 } = parsed;
      const raw = { x: null, y: d2, z: d1 }, S = G.solvePointOnPlane(E, raw);
      const h = r * Math.sqrt(3), V = G.add3(S, G.scale3(G.planeNormal(E), h));
      const traces = M.drawPlaneTraces(sb, monge, E, 'E');
      M.emitGivenPlanePoint(sb, monge, 'Središte S na udaljenostima d1 i d2', 'S', raw, S, traces, { z: 'd1', y: 'd2' });
      const hm = equilateralHeight(c, monge.H(S), "S'", r);
      P.emitAxisFromHeight(sb, monge, 'Visina h okomito na E', 'S', 'V', S, V, traces, hm);
      return cone(c, S, V, r, traces, { given: 'r' }, `Konus 9 (istostrani u E) — r = ${r}, h = ${G.fmt(h)} mm`);
    },

    // Konus 10: istostrani, osa AS
    cone_equilateral_axis_AS(c) {
      const { sb, monge, pts, parsed } = c, r = parsed.r, h = r * Math.sqrt(3);
      plotAll(c, 'Zadana osa AS', ['S', 'A']);
      const hm = equilateralHeight(c, monge.H(pts.S), "S'", r);
      const { V, dir } = pointOnAxis(c, 'S', 'A', h, 'V', hm);
      const { traces } = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ AS kroz S', 'AS', pts.S, G.add3(pts.S, dir), 'E', { skipAxis: true, axis: { A: pts.S, B: pts.A, a: 'S', b: 'A' } });
      return cone(c, pts.S, V, r, traces, { given: 'r' }, `Konus 10 (istostrani, osa AS) — r = ${r}, h = ${G.fmt(h)} mm`);
    },

    // Konus 11: tri izvodnice jednake dužine
    cone_three_generators(c) {
      const { sb, monge, pts, parsed } = c, d = parsed.genLen;
      plotAll(c, 'Vrh V i pravci tri izvodnice', ['V', 'A', 'B', 'C']);
      const ends = ['A', 'B', 'C'].map((k, i) => M.emitMarkLengthOnRay(sb, monge, `Na VA, VB, VC nanesi d = ${d} mm`, 'V', k, pts.V, pts[k], d, `P${i + 1}`, { measure: { given: 'genLen', show: 'd' }, flip: i === 1 }));
      const { traces, eq } = M.emitPlaneFromLineAndPoint(sb, monge, 'Ravnina osnove kroz P1, P2, P3', 'p', ends[0], ends[1], ends[2], 'E', { lM: 'P1', lN: 'P2', lA: 'P3' });
      const S = M.footOnPlane(pts.V, eq.n, eq.d);            // jednake izvodnice: S je podnožje visine
      const shape = M.trueShape(monge, traces), ph = 'Kružnica kroz (P1), (P2), (P3)';
      ends.forEach((X, i) => M.emitObaranjePoint(sb, monge, 'Obaranje ravnine E', `P${i + 1}`, X, traces, shape.dir));
      const q = ends.map(shape.pt), L = i => shape.lab(`P${i + 1}`), O = shape.pt(S), oN = shape.lab('S');
      [[0, 1], [1, 2]].forEach(([i, j]) => {
        const k = sb.freeName('K'), m = G.mid2(q[i], q[j]);
        sb.addLine(ph, `Spoji tetivu ${L(i)}–${L(j)}`, `Simetrala tetive prolazi kroz središte.`, q[i], q[j], 'construction', '', gd.ruler);
        M.emitMidpoint(sb, ph, k, q[i], q[j], L(i), L(j));
        sb.addLine(ph, `U ${k} okomica na ${L(i)}${L(j)}`, `Simetrala.`, m, G.add2(O, G.scale2(G.norm2(G.sub2(O, m)), 4)), 'construction', '', gd.perp(m, q[i], q[j], `⊥ ${L(i)}${L(j)}`));
      });
      sb.addPoint(ph, `Označi ${oN}`, `Presjek simetrala.`, O, oN);
      M.emitCircleThrough(sb, ph, O, oN, q[0], L(0));
      const r = G.dist3(S, ends[0]);
      if (!shape.flat) M.emitReturnObaranjePoint(sb, monge, 'Središte S u projekcijama', 'S', S, traces, shape.dir);
      const rb = shape.flat ? null : M.rabbatPoint(monge, S, traces, shape.dir);
      M.emitPlanePointAcross(sb, monge, 'Središte S u projekcijama', 'S', S, traces, 'H', rb && { a: rb.a, b: rb.b });
      return cone(c, S, pts.V, r, traces, { a: O, b: q[0] }, `Konus 11 (3 izvodnice d = ${d}) — r = ${G.fmt(r)}, h = ${G.fmt(G.dist3(S, pts.V))} mm`);
    },

    // Valjak 1: osnova u E, središte gornje osnove V, T na donjem obodu
    cyl_plane_V_rimT(c) {
      const { sb, monge, pts, parsed } = c;
      const traces = M.drawPlaneTraces(sb, monge, parsed.planeE, 'E'), eq = traces.eq;
      const ph = 'Središte V i tačka T na donjem obodu', off = Math.abs(G.dot3(eq.n, pts.T) - eq.d);
      if (off > 2) throw new Error(`Tačka T je ${G.fmt(off)} mm udaljena od ravnine E — provjeri koordinate.`);
      let T = pts.T;
      const notes = [];
      plotAll(c, ph, ['V']);
      if (off < 1e-6) plotAll(c, ph, ['T']);
      else {
        // Zaokružene koordinate iz zadatka: x i z se zadrže, a y se dobije konstrukcijom u ravnini
        const raw = { x: T.x, y: null, z: T.z };
        T = G.solvePointOnPlane(parsed.planeE, raw);
        notes.push({ level: 'warn', text: `Zadana T(${pts.T.x}, ${pts.T.y}, ${pts.T.z}) je ${G.fmt(off)} mm van ravnine E (zaokružene koordinate). Zadržani su x i z, a T' je nađena u ravnini: y = ${G.fmt(T.y)} mm.` });
        M.emitGivenPlanePoint(sb, monge, ph, 'T', raw, T, traces);
      }
      const S = M.emitFootPerpOnPlane(sb, monge, 'S je podnožje okomice iz V na E', 'V', pts.V, eq, traces, 'S');
      const tl = M.emitTrueLength(sb, monge, 'Pravi poluprečnik r = |ST|', 'S', 'T', S, T, { lenLabel: 'r' });
      return Object.assign({ notes }, cylinder(c, S, pts.V, tl.dist, traces, measureOf(tl), `Valjak 1 u E (V, T na donjem obodu) — r = ${G.fmt(tl.dist)} mm`));
    },

    // Valjak 2: osa SR, T na plaštu, visina h
    cyl_axis_SR_mantleT_h(c) {
      const { sb, monge, pts, parsed } = c, h = parsed.v;
      plotAll(c, 'Osa SR i tačka T na plaštu', ['S', 'R', 'T']);
      const { traces, eq } = M.emitPlanePerpToLine(sb, monge, 'Ravnina donje osnove E ⊥ SR kroz S', 'SR', pts.S, pts.R, 'E', { vLbl: 'R' });
      const T2 = G.add3(pts.T, G.sub3(pts.R, pts.S)), ph = 'Izvodnica kroz T siječe E u A';
      drawParallel(c, ph, 'i', pts.T, 'T', 'S', 'R', M.intersectLinePlane3(pts.T, T2, eq.n, eq.d));
      const A = M.emitLinePlaneIntersection(sb, monge, ph, 'i', pts.T, T2, eq, traces, 'A');
      const tl = M.emitTrueLength(sb, monge, 'Pravi poluprečnik r = |SA|', 'S', 'A', pts.S, A, { lenLabel: 'r' });
      const { V } = pointOnAxis(c, 'S', 'R', h, 'V', { given: 'v', show: 'h' });
      return cylinder(c, pts.S, V, tl.dist, traces, measureOf(tl), `Valjak 2 (osa SR, T na plaštu, h = ${h}) — r = ${G.fmt(tl.dist)} mm`);
    },

    // Valjak 3: osnova u E, središte S, T na gornjem obodu
    cyl_plane_S_topRimT(c) {
      const { sb, monge, pts, parsed } = c, E = parsed.planeE;
      const S = G.solvePointOnPlane(E, pts.S);
      const traces = M.drawPlaneTraces(sb, monge, E, 'E'), eq = traces.eq;
      M.emitGivenPlanePoint(sb, monge, 'Središte S u ravnini E', 'S', pts.S, S, traces);
      plotAll(c, 'Tačka T na gornjem obodu', ['T']);
      const V = M.footOnPlane(S, eq.n, G.dot3(eq.n, pts.T)), ph = 'Osa n ⊥ E kroz S';
      ['H', 'F'].forEach(w => {
        const s = M.side(monge, traces, w), a = s.proj(S), b = s.proj(V);
        if (!s.has || G.dist2(a, b) < M.EPS) return;
        const [e1, e2] = M.spanLineThrough(a, G.sub2(b, a), [a, b], 10);
        sb.addLine(ph, `n${s.mark} ⊥ ${s.name} kroz S${s.mark}`, `Osa valjka je okomita na ravninu osnove.`, e1, e2, 'construction', `n${s.mark}`, gd.perp(G.footOnLine2(a, s.a, s.b), s.a, s.b, `⊥ ${s.name}`));
      });
      const top = planeParallelThrough(c, 'Ravnina gornje osnove U ∥ E kroz T', traces, 'T', pts.T, 'U');
      M.emitLinePlaneIntersection(sb, monge, 'V je presjek ose n i ravnine U', 'n', S, V, top.eq, top, 'V');
      const tl = M.emitTrueLength(sb, monge, 'Pravi poluprečnik r = |VT|', 'V', 'T', V, pts.T, { lenLabel: 'r' });
      return cylinder(c, S, V, tl.dist, traces, measureOf(tl), `Valjak 3 u E (S, T na gornjem obodu) — r = ${G.fmt(tl.dist)}, h = ${G.fmt(G.dist3(S, V))} mm`);
    },

    // Valjak 4: osa SV i r
    cyl_axis_SV_r(c) {
      const { sb, monge, pts, parsed } = c;
      plotAll(c, 'Zadana osa SV', ['S', 'V']);
      const { traces } = M.emitPlanePerpToLine(sb, monge, 'Ravnina donje osnove E ⊥ SV kroz S', 'SV', pts.S, pts.V);
      return cylinder(c, pts.S, pts.V, parsed.r, traces, { given: 'r' }, `Valjak 4 (osa SV) — r = ${parsed.r}, h = ${G.fmt(G.dist3(pts.S, pts.V))} mm`);
    },

    // Kocka 1: A na H (d od F), B na F, brid a
    cube_plane_A_H_B_F_a(c) {
      const { sb, monge, parsed } = c, E = parsed.planeE, a = parsed.edgeA;
      const rawA = { x: null, y: parsed.d2, z: 0 };
      const A = G.solvePointOnPlane(E, rawA), eq = M.planeEqFromE(E);
      const tr = M.traceLine3(eq.n, eq.d, 'F');
      const B = sphereLine(A, a, tr.p0, tr.u);
      const up = G.planeNormal(E), v = G.scale3(G.norm3(G.cross3(up, G.sub3(B, A))), a);
      const base = [A, B, G.add3(B, v), G.add3(A, v)], names = ['A', 'B', 'C', 'D'], L = lab(names);
      const traces = M.drawPlaneTraces(sb, monge, E, 'E');
      M.emitGivenPlanePoint(sb, monge, "Vrh A na tragu eH'", 'A', rawA, A, traces, { y: 'd2' });
      const shape = M.trueShape(monge, traces);
      const ob = M.emitObaranjeTraceF(sb, monge, 'Obaranje traga eF', traces, shape.dir);
      M.emitObaranjePoint(sb, monge, 'Obaranje traga eF', 'A', A, traces, shape.dir);
      const pts = base.map(shape.pt);
      arcToTrace(c, TRUE, pts[0], L(0), a, pts[1], L(1), { given: 'edgeA', show: 'a' }, `B leži u F, dakle na ${ob.name}, na udaljenosti a od A.`);
      squareFromSide(c, TRUE, pts, L);
      M.emitSides(sb, TRUE, pts, L);
      return solid(c, `Kocka 1 u E (A na H, B na F) — a = ${a} mm`, traces, base, names, { kind: 'prism', pts: shift(base, G.scale3(up, a)), names: ['E', 'F', 'G', 'H'], measure: { a: pts[0], b: pts[1] } });
    },

    // Kocka 2: brid na p(M,N), S središte osnove
    cube_edge_line_center_S(c) {
      const { sb, monge, pts: p } = c;
      const uP = G.norm3(G.sub3(p.N, p.M)), K = M.footOnLine3(p.S, p.M, p.N), ap = G.dist3(p.S, K), a = 2 * ap;
      const out = G.scale3(G.sub3(p.S, K), 2);
      const A = G.add3(K, G.scale3(uP, -ap)), B = G.add3(K, G.scale3(uP, ap));
      const base = [A, B, G.add3(B, out), G.add3(A, out)], names = ['A', 'B', 'C', 'D'], L = lab(names);
      plotAll(c, 'Pravac p(M, N) i središte S', ['M', 'N', 'S']);
      const { traces, eq } = M.emitPlaneFromLineAndPoint(sb, monge, 'Ravnina osnove E(p, S)', 'p', p.M, p.N, p.S, 'E', { lA: 'S' });
      const shape = M.trueShape(monge, traces);
      ['S', 'M', 'N'].forEach(k => M.emitObaranjePoint(sb, monge, 'Obaranje ravnine E', k, p[k], traces, shape.dir));
      const pts = squareOnLine(c, shape, p, K, base, L);
      return solid(c, `Kocka 2 (brid na p, središte S) — a = ${G.fmt(a)} mm`, traces, base, names, { kind: 'prism', pts: shift(base, G.scale3(eq.n, a)), names: ['E', 'F', 'G', 'H'], measure: { a: pts[0], b: pts[1] } });
    },

    // Kocka 3: ploha u E, V središte suprotne plohe, 4 brida ∥ F
    cube_plane_V_4edges_F(c) {
      const { sb, monge, pts: p, parsed } = c;
      const traces = M.drawPlaneTraces(sb, monge, parsed.planeE, 'E'), eq = traces.eq;
      plotAll(c, 'Središte suprotne plohe', ['V']);
      const S = M.emitFootPerpOnPlane(sb, monge, 'S je podnožje okomice iz V na E', 'V', p.V, eq, traces, 'S');
      const tl = M.emitTrueLength(sb, monge, 'Pravi brid a = |SV|', 'S', 'V', S, p.V, { lenLabel: 'a' }), a = tl.dist;
      const e1 = M.traceLine3(eq.n, eq.d, 'F').u, e2 = G.norm3(G.cross3(eq.n, e1));
      const at = (i, j) => G.add3(S, G.add3(G.scale3(e1, i * a / 2), G.scale3(e2, j * a / 2)));
      const base = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], names = ['A', 'B', 'C', 'D'], L = lab(names);
      const shape = M.trueShape(monge, traces);
      M.emitObaranjePoint(sb, monge, 'Obaranje S i traga eF', 'S', S, traces, shape.dir);
      const ob = M.emitObaranjeTraceF(sb, monge, 'Obaranje S i traga eF', traces, shape.dir);
      const pts = base.map(shape.pt), C = shape.pt(S), half = { a: tl.pStart, b: tl.pEnd, ratio: 0.5 };
      // Dvije srednje linije kvadrata, pa kroz njihove krajeve paralele
      const mids = { u: [at(-1, 0), at(1, 0)].map(shape.pt), v: [at(0, -1), at(0, 1)].map(shape.pt) };
      sb.addLine(TRUE, `Kroz (S) paralela sa ${ob.name}, po a/2 = ${G.fmt(a / 2)} mm na obje strane`, `Četiri brida su paralelna sa F, a pravci paralelni sa F su u ravnini paralelni sa tragom ${ob.name}.`, mids.u[0], mids.u[1], 'construction', '', gd.par(ob.pA, ob.pB, `∥ ${ob.name}`, Object.assign({ destA: C, destB: mids.u[1] }, half)));
      sb.addLine(TRUE, `Kroz (S) okomica na ${ob.name}, po a/2 na obje strane`, `Druga srednja linija kvadrata.`, mids.v[0], mids.v[1], 'construction', '', gd.perp(C, ob.pA, ob.pB, `⊥ ${ob.name}`, Object.assign({ destA: C, destB: mids.v[1] }, half)));
      const ext = (P, Q) => G.extendSeg2(P, Q, 3, 3);
      [[0, 1, 0], [3, 2, 1]].forEach(([i, j, k]) => sb.addLine(TRUE, `Kroz kraj srednje linije paralela sa ${ob.name}`, `Stranica ${L(i)}${L(j)} leži na njoj.`, ...ext(pts[i], pts[j]), 'construction', '', Object.assign(gd.par(ob.pA, ob.pB, `∥ ${ob.name}`), { from: mids.v[k] })));
      [[0, 3, 0], [1, 2, 1]].forEach(([i, j, k]) => sb.addLine(TRUE, `Kroz kraj srednje linije okomica na ${ob.name}`, `Stranica ${L(i)}${L(j)} leži na njoj.`, ...ext(pts[i], pts[j]), 'construction', '', Object.assign(gd.perp(mids.u[k], ob.pA, ob.pB, `⊥ ${ob.name}`), { from: mids.u[k] })));
      pts.forEach((q, i) => sb.addPoint(TRUE, `Označi ${L(i)}`, `Presjek dvije stranice.`, q, L(i)));
      return solid(c, `Kocka 3 u E (središte V, 4 brida ∥ F) — a = ${G.fmt(a)} mm`, traces, base, names, { kind: 'prism', pts: shift(base, G.sub3(p.V, S)), names: ['E', 'F', 'G', 'H'], axis: { A: S, B: p.V, a: 'S', b: 'V' } });
    },

    // Kocka 4: vrh A, suprotna ploha u E, F na F-ravni
    cube_vertex_A_oppPlane_E_F_in_P2(c) {
      const { sb, monge, pts: p, parsed } = c;
      const traces = M.drawPlaneTraces(sb, monge, parsed.planeE, 'E'), eq = traces.eq;
      plotAll(c, 'Zadani vrh', ['A']);
      const E0 = M.emitFootPerpOnPlane(sb, monge, 'Vrh E je podnožje okomice iz A na ravninu E', 'A', p.A, eq, traces, 'E');
      const tl = M.emitTrueLength(sb, monge, 'Pravi brid a = |EA|', 'E', 'A', E0, p.A, { lenLabel: 'a' }), a = tl.dist;
      const tr = M.traceLine3(eq.n, eq.d, 'F'), lift = G.sub3(p.A, E0);
      const F0 = sphereLine(E0, a, tr.p0, tr.u);
      const v = G.scale3(G.norm3(G.cross3(G.norm3(lift), G.sub3(F0, E0))), a);
      const base = [E0, F0, G.add3(F0, v), G.add3(E0, v)], names = ['E', 'F', 'G', 'H'], L = lab(names);
      const shape = M.trueShape(monge, traces);
      M.emitObaranjePoint(sb, monge, 'Obaranje vrha E i traga eF', 'E', E0, traces, shape.dir);
      const ob = M.emitObaranjeTraceF(sb, monge, 'Obaranje vrha E i traga eF', traces, shape.dir);
      const pts = base.map(shape.pt);
      arcToTrace(c, TRUE, pts[0], L(0), a, pts[1], L(1), measureOf(tl), `Vrh F leži u F-ravni, dakle na ${ob.name}, na udaljenosti a od E.`);
      squareFromSide(c, TRUE, pts, L);
      M.emitSides(sb, TRUE, pts, L);
      return solid(c, `Kocka 4 (vrh A, suprotna ploha u E) — a = ${G.fmt(a)} mm`, traces, base, names, { kind: 'prism', pts: shift(base, lift), names: ['A', 'B', 'C', 'D'], axis: { A: E0, B: p.A, a: 'E', b: 'A' } });
    },

    // Prizma 2: osa SV, T na bočnom bridu
    prism_axis_SV_edgeT(c) {
      const { sb, monge, pts: p, parsed } = c, n = parsed.nSides || 4;
      plotAll(c, 'Osa SV i tačka T na bočnom bridu', ['S', 'V', 'T']);
      const { traces, eq } = M.emitPlanePerpToLine(sb, monge, 'Ravnina donje osnove E ⊥ SV kroz S', 'SV', p.S, p.V);
      const T2 = G.add3(p.T, G.sub3(p.V, p.S)), ph = 'Bočni brid kroz T siječe E u A';
      drawParallel(c, ph, 'b', p.T, 'T', 'S', 'V', M.intersectLinePlane3(p.T, T2, eq.n, eq.d));
      const A = M.emitLinePlaneIntersection(sb, monge, ph, 'b', p.T, T2, eq, traces, 'A');
      const { base, names } = polygonSA(c, traces, eq, p.S, A, n);
      return solid(c, `Prizma 2 (${n}-strana, osa SV, T na bridu)`, traces, base, names, { kind: 'prism', pts: shift(base, G.sub3(p.V, p.S)), names: [...ALPHA].slice(n, 2 * n), axis: { A: p.S, B: p.V, a: 'S', b: 'V' } });
    },

    // Prizma 3: dvije stranice osnove na paralelnim pravcima a(A,M) ∥ b(N)
    prism_parallel_lines_a_b(c) {
      const { sb, monge, pts: p, parsed } = c, h = parsed.v;
      const uA = G.norm3(G.sub3(p.M, p.A)), f = M.footOnLine3(p.N, p.A, p.M), w = G.sub3(p.N, f), a = G.len3(w);
      const D = G.add3(p.A, w), B = G.add3(p.A, G.scale3(uA, a));
      const base = [p.A, B, G.add3(B, w), D], names = ['A', 'B', 'C', 'D'], L = lab(names);
      plotAll(c, 'Paralelni pravci a(A, M) i b(N)', ['A', 'M', 'N']);
      const { traces, eq } = M.emitPlaneFromLineAndPoint(sb, monge, 'Ravnina osnove E(a ∥ b)', 'a', p.A, p.M, p.N, 'E', { lM: 'A', lN: 'M', lA: 'N', qName: 'b' });
      const shape = M.trueShape(monge, traces), phO = 'Obaranje pravaca a i b';
      ['A', 'M', 'N'].forEach(k => M.emitObaranjePoint(sb, monge, phO, k, p[k], traces, shape.dir));
      const pts = base.map(shape.pt), qM = shape.pt(p.M), qN = shape.pt(p.N);
      const [a1, a2] = G.extendSeg2(pts[0], qM, 15, 15);
      sb.addLine(phO, 'Spoji (A)–(M) → (a)', `Pravac a u pravoj veličini.`, a1, a2, 'trace', '(a)', gd.ruler);
      const [b1, b2] = M.spanLineThrough(qN, G.sub2(qM, pts[0]), [qN, pts[2], pts[3]], 12);
      sb.addLine(phO, 'Kroz (N) paralela sa (a) → (b)', `Razmak pravaca je stranica kvadrata.`, b1, b2, 'trace', '(b)', gd.par(a1, a2, '∥ (a)'));
      sb.addLine(TRUE, 'Iz (A) okomica na (b) → (D)', `Stranica kvadrata a = ${G.fmt(a)} mm.`, pts[0], pts[3], 'construction', '', gd.perp(pts[3], b1, b2, '⊥ (b)'));
      sb.addPoint(TRUE, 'Označi (D)', `Presjek okomice i (b).`, pts[3], '(D)');
      sb.addPoint(TRUE, 'Od (A) po (a) nanesi |(A)(D)| → (B)', `Stranice kvadrata su jednake.`, pts[1], '(B)', 'point', { tool: 'compass', measure: { a: pts[0], b: pts[3], destA: pts[0], destB: pts[1] } });
      sb.addLine(TRUE, 'Iz (B) okomica na (b) → (C)', `Četvrti vrh.`, pts[1], pts[2], 'construction', '', gd.perp(pts[2], b1, b2, '⊥ (b)'));
      sb.addPoint(TRUE, 'Označi (C)', `Presjek okomice i (b).`, pts[2], '(C)');
      M.emitSides(sb, TRUE, pts, L);
      const n = eq.n.z < 0 ? G.scale3(eq.n, -1) : eq.n;
      return solid(c, `Prizma 3 (a ∥ b, h = ${h} mm) — a = ${G.fmt(a)} mm`, traces, base, names, { kind: 'prism', pts: shift(base, G.scale3(n, h)), names: ['E', 'F', 'G', 'H'], measure: { given: 'v', show: 'h' } });
    },

    // Prizma 4: osnove u paralelnim ravninama, prostorna dijagonala na MN
    prism_parallel_planes_diag_MN(c) {
      const { sb, monge, pts: p, parsed } = c, PP = parsed.planeP, ex2 = parsed.planeE2x, k = ex2 / PP.ex;
      const trP = M.drawPlaneTraces(sb, monge, PP, 'P');
      const E = { ex: ex2, ey: PP.ey * k, ez: PP.ez * k }, eqE = M.planeEqFromE(E), pEx = monge.X(ex2), ph = 'Ravnina E ∥ P';
      sb.addPoint(ph, `Odmjeri Ex = ${G.fmt(ex2)} mm`, `Od O po osi x.`, pEx, 'Ex', 'point', { tool: 'ruler', measure: { given: 'planeE2x', show: 'Ex', destA: monge.X(0), destB: pEx } });
      const par = w => {
        const s = M.side(monge, trP, w);
        const [a, b] = M.spanLineThrough(pEx, G.sub2(s.b, s.a), [pEx], 70);
        const nm = `e${w}${s.mark}`;
        sb.addLine(ph, `Kroz Ex paralela sa ${s.name} → ${nm}`, `Paralelne ravnine imaju paralelne tragove.`, a, b, 'trace', nm, gd.par(s.a, s.b, `∥ ${s.name}`));
        return [a, b];
      };
      const [fA, fB] = par('F'), [hA, hB] = par('H');
      const trE = M.makeTraces(E, eqE, 'E', { hA, hB, fA, fB, hasH: true, hasF: true, pEx });
      plotAll(c, 'Pravac dijagonale MN', ['M', 'N']);
      const A3 = M.intersectLinePlane3(p.M, p.N, trP.eq.n, trP.eq.d), G3 = M.intersectLinePlane3(p.M, p.N, eqE.n, eqE.d);
      drawLine(c, 'Pravac dijagonale MN', 'a', 'M', 'N', [A3, G3]);
      const A = M.emitLinePlaneIntersection(sb, monge, 'A je presjek dijagonale i ravnine P', 'a', p.M, p.N, trP.eq, trP, 'A');
      const Gp = M.emitLinePlaneIntersection(sb, monge, 'G je presjek dijagonale i ravnine E', 'a', p.M, p.N, eqE, trE, 'G', { idxTag: '3', idxTag2: '4' });
      const C = M.emitFootPerpOnPlane(sb, monge, 'C je podnožje okomice iz G na P', 'G', Gp, trP.eq, trP, 'C', { idxTag: '5', idxTag2: '6' });
      const S = G.scale3(G.add3(A, C), 0.5);
      const { base, names } = polygonSA(c, trP, trP.eq, S, A, 4, C);
      return solid(c, `Prizma 4 (P ∥ E, dijagonala MN) — h = ${G.fmt(G.dist3(C, Gp))} mm`, trP, base, names, { kind: 'prism', pts: shift(base, G.sub3(Gp, C)), names: ['E', 'F', 'G', 'H'], axis: { A: C, B: Gp, a: 'C', b: 'G' } });
    },

    // Piramida 1: osa SV, bočni brid b, AB ∥ F
    pyramid_axis_SV_latEdge_b_AB_F(c) {
      const { sb, monge, pts: p, parsed } = c, n = parsed.nSides || 6, b = parsed.latEdge, h = G.dist3(p.S, p.V);
      if (b <= h + 0.5) throw new Error(`Bočni brid b = ${b} mm mora biti veći od visine |SV| = ${G.fmt(h)} mm.`);
      const R = Math.sqrt(b * b - h * h);
      plotAll(c, 'Zadana osa SV', ['S', 'V']);
      const { traces, eq } = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ SV kroz S', 'SV', p.S, p.V);
      const ph = `Poluprečnik osnove iz bočnog brida b = ${b} mm`;
      const tl = M.emitTrueLength(sb, monge, ph, 'S', 'V', p.S, p.V, { lenLabel: 'h', skipProjLine: true });
      let v = G.perp2(G.norm2(G.sub2(tl.pEnd, tl.pStart)));
      if (v.y < 0) v = G.scale2(v, -1);
      const Ro = G.add2(tl.pStart, G.scale2(v, R));
      sb.addLine(ph, `U ${tl.startName} okomica na h`, `Na njoj leži poluprečnik osnove.`, tl.pStart, G.add2(Ro, G.scale2(v, 4)), 'construction', '', gd.perp(tl.pStart, tl.pStart, tl.pEnd, '⊥ h'));
      const dir = G.norm2(G.sub2(tl.pStart, tl.pEnd));
      sb.addArc(ph, `Šestarom iz ${tl.endName} otvorom b = ${b} mm presijeci okomicu → Rₒ`, `Bočni brid je hipotenuza trougla visina–poluprečnik.`, tl.pEnd, b, G.add2(tl.pEnd, G.scale2(dir, b)), Ro, 'arc', '', { measure: { given: 'latEdge', show: 'b' } });
      sb.addPoint(ph, `Označi Rₒ: R = ${G.fmt(R)} mm`, `Presjek luka i okomice.`, Ro, 'Rₒ');

      const e1 = M.traceLine3(eq.n, eq.d, 'F').u;             // smjer paralelan sa F
      const base0 = P.regularPolygon(p.S, e1, G.norm3(G.cross3(eq.n, e1)), R, n);
      // Stranica AB je paralelna sa F: kod parnog n/2 prvi vrh nije na prečniku ∥ (eF), pa se zakrene za pola središnjeg ugla
      const onAxis = n % 4 === 2;
      const half = Math.PI / n, e2 = G.norm3(G.cross3(eq.n, e1));
      const f1 = onAxis ? e1 : G.add3(G.scale3(e2, Math.cos(half)), G.scale3(e1, Math.sin(half)));
      const ring = onAxis ? base0 : P.regularPolygon(p.S, f1, G.norm3(G.cross3(eq.n, f1)), R, n);
      const k0 = [...Array(n).keys()].find(i => Math.abs(G.sub3(ring[(i + 1) % n], ring[i]).y) < 1e-6);
      const base = ring.map((_, i) => ring[(k0 + i) % n]), names = [...ALPHA].slice(0, n), L = lab(names);

      const shape = M.trueShape(monge, traces), C = shape.pt(p.S);
      M.emitObaranjePoint(sb, monge, 'Obaranje S i traga eF', 'S', p.S, traces, shape.dir);
      const ob = M.emitObaranjeTraceF(sb, monge, 'Obaranje S i traga eF', traces, shape.dir);
      const pts = base.map(shape.pt);
      sb.addCircle(TRUE, `Kružnica oko (S), otvor |${tl.startName}Rₒ| = ${G.fmt(R)} mm`, `Na njoj leže svi vrhovi osnove.`, C, R, 'circle', '', { measure: { a: tl.pStart, b: Ro, destA: C } });
      const j = onAxis ? [...Array(n).keys()].find(i => Math.abs(G.cross2(G.norm2(G.sub2(pts[i], C)), ob.uDir)) < 1e-6) : 0;
      if (onAxis) {
        sb.addLine(TRUE, `Kroz (S) prečnik paralelan sa ${ob.name}`, `AB je paralelna sa F, pa je paralelna sa ${ob.name}, a isto vrijedi i za prečnik kroz ${L(j)}.`, ...[pts[j], pts[(j + n / 2) % n]], 'construction', '', Object.assign(gd.par(ob.pA, ob.pB, `∥ ${ob.name}`), { from: C }));
      } else {
        const top = G.add2(C, G.scale2(G.norm2(G.sub2(G.mid2(pts[0], pts[1]), C)), R));
        sb.addLine(TRUE, `Kroz (S) okomica na ${ob.name}`, `Osa stranice AB.`, C, top, 'construction', '', gd.perp(C, ob.pA, ob.pB, `⊥ ${ob.name}`));
        M.emitRay(sb, TRUE, `Iz (S) pod ${G.fmt(180 / n)}° prema toj osi → ${L(0)}`, `Pola središnjeg ugla.`, C, top, pts[0], 180 / n, `180° : ${n}`);
      }
      sb.addPoint(TRUE, `Označi ${L(j)}`, `Presjek sa kružnicom.`, pts[j], L(j));
      const order = [...Array(n).keys()].map(i => (j + i) % n);
      M.emitVerticesOnCircle(sb, TRUE, C, '(S)', order.map(i => pts[i]), i => L(order[i]));
      M.emitSides(sb, TRUE, pts, L);
      return solid(c, `Piramida 1 (${n}-strana, b = ${b}, AB ∥ F) — R = ${G.fmt(R)} mm`, traces, base, names, { kind: 'apex', P: p.V, name: 'V' });
    },

    // Piramida 2: osnova u E, vrh V, jedan rogalj na H
    pyramid_plane_E_V_corner_H(c) {
      const { sb, monge, pts: p, parsed } = c, n = parsed.nSides || 6;
      const traces = M.drawPlaneTraces(sb, monge, parsed.planeE, 'E'), eq = traces.eq;
      plotAll(c, 'Zadani vrh', ['V']);
      const S = M.emitFootPerpOnPlane(sb, monge, 'S je podnožje okomice iz V na E', 'V', p.V, eq, traces, 'S');
      const tr = M.traceLine3(eq.n, eq.d, 'H'), A = M.footOnLine3(S, tr.p0, G.add3(tr.p0, tr.u));
      const e1 = G.norm3(G.sub3(A, S));
      const base = P.regularPolygon(S, e1, G.norm3(G.cross3(eq.n, e1)), G.dist3(S, A), n), names = [...ALPHA].slice(0, n), L = lab(names);
      const shape = M.trueShape(monge, traces);
      M.emitObaranjePoint(sb, monge, 'Obaranje središta S', 'S', S, traces, shape.dir);
      const pts = base.map(shape.pt), C = shape.pt(S);
      sb.addPoint(TRUE, "(A) je podnožje okomice na eH'", `Samo jedan rogalj je na H, pa je to tačka traga najbliža središtu.`, pts[0], '(A)');
      M.emitCircleThrough(sb, TRUE, C, '(S)', pts[0], '(A)');
      M.emitVerticesOnCircle(sb, TRUE, C, '(S)', pts, L);
      M.emitSides(sb, TRUE, pts, L);
      return solid(c, `Piramida 2 (${n}-strana u E, rogalj na H) — R = ${G.fmt(G.dist3(S, A))} mm`, traces, base, names, { kind: 'apex', P: p.V, name: 'V' });
    },

    // Oktaedar 1: osa MN, rogalj osnog presjeka A
    octahedron_axis_MN_corner_A(c) {
      const { sb, monge, pts: p } = c, u = G.norm3(G.sub3(p.N, p.M));
      plotAll(c, 'Osa MN i rogalj A', ['M', 'N', 'A']);
      drawLine(c, 'Osa MN i rogalj A', 'p', 'M', 'N');
      const { traces, eq } = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnog presjeka E ⊥ MN kroz A', 'MN', p.A, G.add3(p.A, u), 'E', { skipAxis: true, sLbl: 'A', axis: { A: p.M, B: p.N, a: 'M', b: 'N' } });
      const S = M.emitLinePlaneIntersection(sb, monge, 'S je presjek ose MN i ravnine E', 'p', p.M, p.N, eq, traces, 'S');
      const { base, names, pts, C } = polygonSA(c, traces, eq, S, p.A, 4);
      return octahedronPoles(c, `Oktaedar 1 (osa MN, rogalj A) — a = ${G.fmt(G.dist3(base[0], base[1]))} mm`, traces, base, names, S, { a: C, b: pts[0] });
    },

    // Zadatak 5.9: oktaedar sa bridom na p(M,N), središte S
    octahedron_edge_line_center_S(c) {
      const { sb, monge, pts: p } = c;
      const uP = G.norm3(G.sub3(p.N, p.M)), K = M.footOnLine3(p.S, p.M, p.N), ap = G.dist3(p.S, K), out = G.scale3(G.sub3(p.S, K), 2);
      const A = G.add3(K, G.scale3(uP, -ap)), B = G.add3(K, G.scale3(uP, ap));
      const base = [A, B, G.add3(B, out), G.add3(A, out)], names = ['A', 'B', 'C', 'D'], L = lab(names);
      plotAll(c, 'Pravac p(M, N) i središte S', ['M', 'N', 'S']);
      const { traces } = M.emitPlaneFromLineAndPoint(sb, monge, 'Ravnina osnog presjeka E(p, S)', 'p', p.M, p.N, p.S, 'E', { lA: 'S' });
      const shape = M.trueShape(monge, traces);
      ['S', 'M', 'N'].forEach(k => M.emitObaranjePoint(sb, monge, 'Obaranje ravnine E', k, p[k], traces, shape.dir));
      const pts = squareOnLine(c, shape, p, K, base, L);
      return octahedronPoles(c, `Oktaedar (brid na p, središte S) — a = ${G.fmt(2 * ap)} mm`, traces, base, names, p.S, { a: shape.pt(p.S), b: pts[0] });
    }
  };

  // ---- Dijelovi zajednički za više zadataka ----

  // Tačka na osi S–R na pravoj udaljenosti len; ako bi pala ispod H, ide na drugu stranu
  function pointOnAxis(c, s, r, len, out, measure) {
    const S = c.pts[s], R = c.pts[r];
    let dir = G.sub3(R, S);
    if (S.z + G.norm3(dir).z * len < 0) dir = G.scale3(dir, -1);
    const back = G.dot3(dir, G.sub3(R, S)) < 0;
    const ph = `Nanesi visinu ${G.fmt(len)} mm na osu ${s}${r} → ${out}`;
    const V = M.emitMarkLengthOnRay(c.sb, c.monge, ph, s, r, S, R, back ? -len : len, out, { measure });
    return { V, dir: G.sub3(R, S) };
  }

  // Visina istostranog konusa: h je kateta trougla sa hipotenuzom 2r i katetom r
  function equilateralHeight(c, O, oName, r) {
    const { sb } = c, ph = 'Visina istostranog konusa iz r';
    const A = { x: O.x - r, y: O.y }, B = { x: O.x + r, y: O.y }, T = { x: O.x, y: O.y + r * Math.sqrt(3) };
    const g = q => ({ given: 'r', destA: O, destB: q });
    sb.addLine(ph, `Kroz ${oName} horizontala, po r na obje strane`, `Pomoćni crtež: osni presjek je jednakostraničan trougao stranice 2r.`, A, B, 'construction', '', Object.assign(gd.parX(c.monge), { measure: g(B) }));
    sb.addPoint(ph, 'Označi u', `Lijevi kraj.`, A, 'u');
    sb.addPoint(ph, 'Označi w', `Desni kraj.`, B, 'w');
    sb.addArc(ph, 'Šestarom iz u otvorom |uw|', `Stranica trougla je 2r.`, A, 2 * r, B, T, 'arc');
    sb.addArc(ph, 'Šestarom iz w istim otvorom → t', `Presjek lukova je vrh trougla.`, B, 2 * r, A, T, 'arc');
    sb.addPoint(ph, `Označi t: h = |${oName}t| = ${G.fmt(r * Math.sqrt(3))} mm`, `Vrh jednakostraničnog trougla.`, T, 't');
    return { a: O, b: T };
  }

  // Ravnina kroz T paralelna sa već nacrtanom ravninom
  function planeParallelThrough(c, ph, traces, tName, T, label) {
    const { sb, monge } = c, eq = { n: traces.eq.n, d: G.dot3(traces.eq.n, T) };
    const E = M.planeEFromNormalPoint(eq.n, T), l = label.toLowerCase();
    const t = M.makeTraces(E, eq, label, { hasH: traces.hasH, hasF: traces.hasF });
    const [xA, xB] = M.xAxisEnds(monge), tH = monge.H(T), hp = G.sub2(traces.hB, traces.hA), fp = G.sub2(traces.fB, traces.fA);
    const X = G.intersectLines2(tH, G.add2(tH, hp), xA, xB), Y = { x: X.x, y: monge.F(T).y };
    sb.addLine(ph, `Sutražnica kroz ${tName}' ∥ ${traces.hName} do ose x`, `Horizontala ravnine ${label}.`, tH, X, 'construction', '', gd.par(traces.hA, traces.hB, `∥ ${traces.hName}`));
    sb.addLine(ph, 'Sa ose x vertikala', `Na njoj je tačka traga ${l}F''.`, X, Y, 'construction', '', gd.perpX(monge, X.x));
    sb.addLine(ph, `Horizontala iz ${tName}'' do te vertikale`, `Druga projekcija sutražnice.`, monge.F(T), Y, 'construction', '', gd.parX(monge));
    sb.addPoint(ph, `Označi ${l}₀''`, `Tačka traga ${l}F''.`, Y, `${l}₀''`);
    [t.fA, t.fB] = M.spanLineThrough(Y, fp, [Y, monge.X(E.ex)], 25);
    sb.addLine(ph, `Kroz ${l}₀'' paralela sa ${traces.fName} → ${l}F''`, `Paralelne ravnine imaju paralelne tragove.`, t.fA, t.fB, 'trace', `${l}F''`, gd.par(traces.fA, traces.fB, `∥ ${traces.fName}`));
    t.pEx = monge.X(E.ex);
    sb.addPoint(ph, `Označi ${label}x`, `Presjek ${l}F'' i ose x.`, t.pEx, `${label}x`);
    [t.hA, t.hB] = M.spanLineThrough(t.pEx, hp, [t.pEx, tH], 25);
    sb.addLine(ph, `Kroz ${label}x paralela sa ${traces.hName} → ${l}H'`, `Prvi trag ravnine ${label}.`, t.hA, t.hB, 'trace', `${l}H'`, gd.par(traces.hA, traces.hB, `∥ ${traces.hName}`));
    return t;
  }

  // Kvadrat sa stranicom na oborenom pravcu (p) i poznatim središtem (S)
  function squareOnLine(c, shape, p, K, base, L) {
    const { sb } = c, qM = shape.pt(p.M), qN = shape.pt(p.N), C = shape.pt(p.S), k = shape.pt(K), pts = base.map(shape.pt);
    const [p1, p2] = G.extendSeg2(qM, qN, 20, 20);
    sb.addLine('Obaranje ravnine E', 'Spoji (M)–(N) → (p)', `Na (p) leži brid AB u pravoj veličini.`, p1, p2, 'trace', '(p)', gd.ruler);
    sb.addLine(TRUE, 'Iz (S) okomica na (p) → (K)', `|(S)(K)| je pola stranice kvadrata.`, C, k, 'construction', '', gd.perp(k, p1, p2, '⊥ (p)'));
    sb.addPoint(TRUE, 'Označi (K)', `Polovište stranice (A)(B).`, k, '(K)');
    [0, 1].forEach(i => sb.addPoint(TRUE, `Od (K) po (p) nanesi |(K)(S)| → ${L(i)}`, `Pola stranice na ${i ? 'drugu' : 'jednu'} stranu.`, pts[i], L(i), 'point', { tool: 'compass', measure: { a: k, b: C, destA: k, destB: pts[i] } }));
    squareFromSide(c, TRUE, pts, L);
    M.emitSides(sb, TRUE, pts, L);
    return pts;
  }

  // Obori S i A (i C ako je S polovište), pa pravilan n-ugao kroz A
  function polygonSA(c, traces, eq, S, A, n, C3) {
    const { sb, monge } = c, shape = M.trueShape(monge, traces), e1 = G.norm3(G.sub3(A, S));
    const base = P.regularPolygon(S, e1, G.norm3(G.cross3(eq.n, e1)), G.dist3(S, A), n), names = [...ALPHA].slice(0, n), L = lab(names);
    const pts = base.map(shape.pt), C = shape.pt(S), ph = 'Obaranje ravnine osnove';
    (C3 ? [['A', A], ['C', C3]] : [['S', S], ['A', A]]).forEach(([k, X]) => M.emitObaranjePoint(sb, monge, ph, k, X, traces, shape.dir));
    if (C3) {
      sb.addLine(TRUE, 'Spoji dijagonalu (A)–(C)', `Dijagonala osnove u pravoj veličini.`, pts[0], pts[2], 'construction', '', gd.ruler);
      M.emitMidpoint(sb, TRUE, '(S)', pts[0], pts[2], '(A)', '(C)');
    }
    M.emitCircleThrough(sb, TRUE, C, '(S)', pts[0], '(A)');
    M.emitVerticesOnCircle(sb, TRUE, C, '(S)', pts, L);
    M.emitSides(sb, TRUE, pts, L);
    return { base, names, pts, C };
  }

  // Dva preostala vrha oktaedra su na osi, na udaljenosti R od S
  function octahedronPoles(c, title, traces, base, names, S, R) {
    const { sb, monge } = c, r = G.dist3(S, base[0]), n = traces.eq.n;
    const poles = [G.add3(S, G.scale3(n, r)), G.add3(S, G.scale3(n, -r))], ph = 'Vrhovi E i F na osi, po R od S';
    poles.forEach((V, i) => P.emitAxisFromHeight(sb, monge, ph, 'S', 'EF'[i], S, V, traces, R));
    const faces = [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 0, 5]];
    return solid(c, title, traces, base, names, { kind: 'given', pts: poles, names: ['E', 'F'], faces });
  }

  function solve(parsed) {
    const run = VARIANTS[parsed.pdfVariant];
    if (!run) throw new Error(`Nepoznata PDF varijanta: ${parsed.pdfVariant}`);
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    sb.addMongeAxes(110, 150, 125, 130);
    return Object.assign({ monge, steps: sb.steps }, run({ parsed, monge, sb, pts: parsed.points || {} }));
  }

  return { solve };
})();
