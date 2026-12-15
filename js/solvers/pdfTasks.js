/* ==========================================================================
   pdfTasks.js — Opšti geometrijski solveri za svih 30 zadataka iz RGGF/UNTZ
   zbirke (Ortogonalna projekcija oblog i rogljastog tijela, Mr. Sakić Noris).
   STROGO KORAK PO APSOLUTNI KORAK:
     - Nijedno središte S, prodor, trag (eH', eF''), prava veličina, poluprečnik,
       poluosa elipse (bH, bF) niti 2. projekcija ('') ne nastaje "magično"!
     - Svaki korak = 1 primitiv + grafički vodiči (šestar, lenjir, trokut, prenos).
   ========================================================================== */

window.KGSolverPDF = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const P = window.KGSolverProjiciranje;
  const ALPHA = 'ABCDEFGHIJKLMN';

  // Intersect sphere (center C, radius R) with 3D line (L0 + t * uDir)
  function intersectSphereLine3(C, R, L0, uDir, preferFn) {
    const u = G.norm3(uDir);
    const oc = G.sub3(L0, C);
    const b = G.dot3(oc, u);
    const c = G.dot3(oc, oc) - R * R;
    const disc = b * b - c;
    if (disc < -1e-4) throw new Error(`Kružnica poluprečnika ${G.fmt(R)} mm ne siječe zadani trag ravnine.`);
    const sq = Math.sqrt(Math.max(0, disc));
    const p1 = G.add3(L0, G.scale3(u, -b + sq));
    const p2 = G.add3(L0, G.scale3(u, -b - sq));
    if (preferFn) return preferFn(p1, p2);
    return (p1.x + p1.z >= p2.x + p2.z) ? p1 : p2;
  }

  // Exact 3D circumcenter of triangle (P1, P2, P3)
  function circumcenter3(A, B, C) {
    const ab = G.sub3(B, A);
    const ac = G.sub3(C, A);
    const cr = G.cross3(ab, ac);
    const cr2 = G.dot3(cr, cr);
    if (cr2 < 1e-6) throw new Error('Tri tačke izvodnica su kolinearne — ne definišu kružnicu osnove.');
    const t1 = G.scale3(G.cross3(cr, ab), G.dot3(ac, ac));
    const t2 = G.scale3(G.cross3(ac, cr), G.dot3(ab, ab));
    return G.add3(A, G.scale3(G.add3(t1, t2), 1 / (2 * cr2)));
  }

  function makePrismFaces(n) {
    const f = [[...Array(n).keys()], [...Array(n).keys()].map(i => n + i)];
    for (let i = 0; i < n; i++) f.push([i, (i + 1) % n, n + ((i + 1) % n), n + i]);
    return f;
  }

  function makePyramidFaces(n) {
    const f = [[...Array(n).keys()]];
    for (let i = 0; i < n; i++) f.push([i, (i + 1) % n, n]);
    return f;
  }

  // ---- Shared Explicit Polyhedron Finisher ----
  // Assumes plane traces & true-shape vertices `(baseNames[i])` have ALREADY been constructed step-by-step!
  // Handles: connecting true-shape edges -> full 4-step reverse obaranje -> upper base/apex ->
  //          visibility in H' -> explicit sutražnice/parallel lift to F'' -> visibility in F''.
  function finishPolyhedron(sb, monge, cfg) {
    const {
      title, traces, oDir, base3D, baseNames, top3D, topNames, faces,
      extraApex, apexName, isOcta, knownBaseIdx, knownTopIdx, knownLiftRef,
      eHName, eFName
    } = cfg;
    const knownBase = new Set(knownBaseIdx || []);
    const knownTop = new Set(knownTopIdx || []);
    const nB = base3D.length;

    const rabBase = (traces && traces.hasH)
      ? base3D.map(pt => M.rabbatPoint(monge, pt, traces.hA, traces.hB, oDir))
      : null;

    // 1. Connect true-shape base polygon edges in (E)
    if (rabBase) {
      const aEdge = G.dist2(rabBase[0].pTrue, rabBase[1].pTrue);
      for (let i = 0; i < nB; i++) {
        const j = (i + 1) % nB;
        sb.addLine('Prava veličina osnove u (E)', `Spoji (${baseNames[i]})–(${baseNames[j]})`, `Stranica osnove u pravoj veličini (a = ${G.fmt(aEdge)} mm).`, rabBase[i].pTrue, rabBase[j].pTrue, 'construction', '', { tool: 'ruler' });
      }
      // 2. Full 4-step reverse obaranje for EVERY base vertex not yet in H'
      for (let i = 0; i < nB; i++) {
        if (knownBase.has(i)) continue;
        M.emitReturnObaranjePoint(sb, monge, 'Vraćanje osnove u 1. projekciju', baseNames[i], base3D[i], traces, oDir, { eHName });
      }
    } else {
      for (let i = 0; i < nB; i++) {
        if (knownBase.has(i)) continue;
        sb.addPoint('Osnova u 1. projekciji (H)', `Označi vrh ${baseNames[i]}'`, `Prva projekcija vrha ${baseNames[i]}.`, monge.H(base3D[i]), `${baseNames[i]}'`);
      }
    }

    const allVerts = [...base3D];
    const allNames = [...baseNames];
    if (extraApex) { allVerts.push(extraApex); allNames.push(apexName || 'V'); }
    else if (top3D) { top3D.forEach((v, i) => { allVerts.push(v); allNames.push(topNames[i]); }); }

    const allH = allVerts.map(v => monge.H(v));
    const allF = allVerts.map(v => monge.F(v));

    // 3. Construct upper base / poles in 1st projection (H')
    let prikRes = null;
    let prikBaseIdx = 0;
    if (top3D && !isOcta) {
      if (knownLiftRef) {
        // Explicit parallel transfer along already-constructed axis/edge vector (e.g. S'V', E0'A', C'G')!
        const dH = G.dist2(knownLiftRef.aH, knownLiftRef.bH);
        for (let i = 0; i < top3D.length; i++) {
          if (knownTop.has(i)) continue;
          sb.addLine('Gornja osnova (1. projekcija)', `Iz ${baseNames[i]}' paralelno sa ${knownLiftRef.labelH} (d = ${G.fmt(dH)} mm) → ${topNames[i]}'`, `Prisloni lenjir uz ${knownLiftRef.labelH}, klizni do ${baseNames[i]}' i šestarom prenesi istu dužinu (${G.fmt(dH)} mm) → ${topNames[i]}'!`, allH[i], allH[nB + i], 'construction', '', {
            tool: 'ruler',
            parallel: { a: knownLiftRef.aH, b: knownLiftRef.bH, label: `∥ ${knownLiftRef.labelH}` },
            measure: dH > 0.6 ? { a: knownLiftRef.aH, b: knownLiftRef.bH, label: `UZMI d=${G.fmt(dH)} mm`, tool: 'compass', to: allH[nB + i], destA: allH[i], destB: allH[nB + i] } : null
          });
          sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${topNames[i]}'`, `Prva projekcija gornjeg vrha ${topNames[i]}.`, allH[nB + i], `${topNames[i]}'`);
        }
      } else if (rabBase) {
        // Pick a base vertex with non-zero z so priklonica po is a real right triangle!
        let bestZ = -1;
        for (let i = 0; i < nB; i++) {
          if (Math.abs(base3D[i].z) > bestZ) { bestZ = Math.abs(base3D[i].z); prikBaseIdx = i; }
        }
        prikRes = M.emitHeightViaPriklonica(
          sb, monge, 'Visina tijela (1. projekcija)',
          baseNames[prikBaseIdx], topNames[prikBaseIdx],
          base3D[prikBaseIdx], top3D[prikBaseIdx],
          rabBase[prikBaseIdx], traces, { eHName }
        );
        const refBaseH = allH[prikBaseIdx];
        const refTopH = allH[nB + prikBaseIdx];
        const refLblH = `${baseNames[prikBaseIdx]}'${topNames[prikBaseIdx]}'`;
        const dH = G.dist2(refBaseH, refTopH);
        for (let i = 0; i < top3D.length; i++) {
          if (i === prikBaseIdx || knownTop.has(i)) continue;
          sb.addLine('Gornja osnova (1. projekcija)', `Iz ${baseNames[i]}' paralelno sa ${refLblH} (d = ${G.fmt(dH)} mm) → ${topNames[i]}'`, `Prisloni lenjir uz ${refLblH}, klizni do ${baseNames[i]}' i šestarom prenesi istu dužinu (${G.fmt(dH)} mm) → ${topNames[i]}'.`, allH[i], allH[nB + i], 'construction', '', {
            tool: 'ruler',
            parallel: { a: refBaseH, b: refTopH, label: `∥ ${refLblH}` },
            measure: dH > 0.6 ? { a: refBaseH, b: refTopH, label: `UZMI d=${G.fmt(dH)} mm`, tool: 'compass', to: allH[nB + i], destA: allH[i], destB: allH[nB + i] } : null
          });
          sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${topNames[i]}'`, `Prva projekcija gornjeg vrha ${topNames[i]}.`, allH[nB + i], `${topNames[i]}'`);
        }
      }
    }

    // 4. Visibility in 1st projection (H)
    P.emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, allNames, "'", G.computeEdgeVisibility(allVerts, faces, { x: 0, y: 0, z: 1 }));

    // 5. Lift EVERY base vertex into 2nd projection (F'') via explicit sutražnica / compass z!
    for (let i = 0; i < nB; i++) {
      if (knownBase.has(i)) continue;
      M.emitLiftBasePointToF(sb, monge, 'Podizanje osnove u 2. projekciju (F)', baseNames[i], base3D[i], traces, rabBase ? rabBase[i] : null, { eHName, eFName });
    }

    // 6. Lift EVERY upper vertex into 2nd projection (F'') via compass z(priklonica) or ∥ reference lateral edge!
    if (top3D && !isOcta) {
      if (knownLiftRef) {
        for (let i = 0; i < top3D.length; i++) {
          if (knownTop.has(i)) continue;
          M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', topNames[i], top3D[i], {
            baseName: baseNames[i],
            baseF: allF[i],
            parallelTo: { aF: knownLiftRef.aF, bF: knownLiftRef.bF, label: knownLiftRef.labelF }
          });
        }
      } else {
        // First top corner lifted with Amber compass transfer of z from priklonica!
        if (!knownTop.has(prikBaseIdx)) {
          M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', topNames[prikBaseIdx], top3D[prikBaseIdx], {
            fromObaranje: prikRes
          });
        }
        const refBaseF = allF[prikBaseIdx];
        const refTopF = allF[nB + prikBaseIdx];
        const refLblF = `${baseNames[prikBaseIdx]}''${topNames[prikBaseIdx]}''`;
        for (let i = 0; i < top3D.length; i++) {
          if (i === prikBaseIdx || knownTop.has(i)) continue;
          M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', topNames[i], top3D[i], {
            baseName: baseNames[i],
            baseF: allF[i],
            parallelTo: { aF: refBaseF, bF: refTopF, label: refLblF }
          });
        }
      }
    }

    // 7. Visibility in 2nd projection (F)
    P.emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, allNames, "''", G.computeEdgeVisibility(allVerts, faces, { x: 0, y: 1, z: 0 }));

    return {
      title,
      monge,
      steps: sb.steps,
      result3D: { names: allNames, verts: allVerts, faces }
    };
  }

  // ==================== MAIN DISPATCHER FOR ALL 25 SPECIALIZED RGGF/PDF VARIANTS ====================
  function solve(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const pts = parsed.points || {};
    const vType = parsed.pdfVariant;
    const [xA, xB] = [{ x: monge.x0 - 80, y: monge.y0 }, { x: monge.x0 + 80, y: monge.y0 }];

    sb.addMongeAxes(110, 150, 125, 130);

    // ==================== 1. KONUS 1: U ravnini E, vrh V, dodiruje Π2 ====================
    if (vType === 'cone_touch_F') {
      const E = parsed.planeE;
      const V = pts.V;
      const eq = M.planeEqFromE(E);
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Zadani vrh V ∈ Π2', 'V', V, true);

      // Explicit Monge piercing S = n(V, ⊥E) ∩ E!
      const S = M.emitFootPerpOnPlane(sb, monge, 'Središte osnove S = prodor okomice iz V kroz E', 'V', V, eq, traces, 'S');

      // Explicit touch point T on eF'' (since eF'' lies in Π2, ST ⊥ eF'' projects as S''T'' ⊥ eF''!)
      const trF = M.traceLine3(eq.n, eq.d, 'F');
      const T = M.footOnLine3(S, trF.p0, G.add3(trF.p0, trF.u));
      const r = G.dist3(S, T);
      const sF = monge.F(S), tF = monge.F(T), tH = monge.H(T), sH = monge.H(S), sX = monge.X(S.x);

      sb.addLine("Dodir osnove sa Π2 (poluprečnik r)", "Spusti okomicu iz S'' na trag eF'' → T''", `Baza stošca dodiruje Π2, dakle kružnica dodiruje trag eF''. Pošto eF'' leži u Π2, pravi ugao se vidi bez skraćenja: spusti trokutom okomicu iz S'' na eF'' → tačka dodira T''.`, sF, tF, 'construction', '', {
        tool: 'setsquare', perp: { at: tF, a: traces.fA, b: traces.fB, label: "⊥ eF''" }
      });
      sb.addPoint("Dodir osnove sa Π2 (poluprečnik r)", "Označi tačku dodira T'' na eF''", `Tačka u kojoj kružnica baze dodiruje frontalni trag eF'' (Π2).`, tF, "T''");
      sb.addLine("Dodir osnove sa Π2 (poluprečnik r)", "Spusti T'' na x-osu → T'", `Tačka T leži u Π2 (y = 0), pa joj je prva projekcija T' na x-osi.`, tF, tH, 'construction', '', {
        tool: 'setsquare', perp: { at: tH, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint("Dodir osnove sa Π2 (poluprečnik r)", "Označi tačku dodira T'", `Prva projekcija tačke dodira na x-osi.`, tH, "T'");

      // True length r = |ST| by obaranje right triangle around eF'' (katete: |S''T''| and y(S))!
      const uEF = G.norm2(G.sub2(traces.fB, traces.fA));
      const sOF = G.add2(sF, G.scale2(uEF, Math.abs(S.y)));
      sb.addLine("Dodir osnove sa Π2 (poluprečnik r)", `Prenesi y(S) = ${G.fmt(Math.abs(S.y))} mm ∥ eF'' → So`, `Da dobiješ pravu veličinu poluprečnika r = |ST|, uzmi šestarom y(S) = ${G.fmt(Math.abs(S.y))} mm (od x-ose do S') i nanesi iz S'' paralelno sa eF'' → So.`, sF, sOF, 'construction', '', {
        tool: 'ruler',
        parallel: { a: traces.fA, b: traces.fB, label: "∥ eF''" },
        measure: { a: sX, b: sH, label: `UZMI y=${G.fmt(Math.abs(S.y))} mm`, tool: 'compass', to: sOF, destA: sF, destB: sOF }
      });
      sb.addPoint("Dodir osnove sa Π2 (poluprečnik r)", "Označi pomoćnu tačku So", `Kraj katete y(S) za pravu veličinu poluprečnika r.`, sOF, 'So');
      sb.addLine("Dodir osnove sa Π2 (poluprečnik r)", `Hipotenuza T''–So = pravi poluprečnik r = ${G.fmt(r)} mm`, `Spoji T'' i So — ova hipotenuza je tačna prava veličina poluprečnika osnove r = ${G.fmt(r)} mm!`, tF, sOF, 'trace', `r=${G.fmt(r)}`, { tool: 'ruler' });

      M.emitRevolutionSolid(sb, monge, false, S, V, r, eq.n, traces, { rMeasure: { a: tF, b: sOF } });
      return { title: `Konus 1 u E (vrh V, dodiruje Π2) — r=${G.fmt(r)} mm`, monge, steps: sb.steps };
    }

    // ==================== 2. KONUS 2: Osa SV i tačka T na plaštu ====================
    if (vType === 'cone_axis_point_T') {
      const S = pts.S, V = pts.V, T = pts.T;
      sb.addMongePoint('Osa SV i tačka T na plaštu', 'S', S, true);
      sb.addMongePoint('Osa SV i tačka T na plaštu', 'V', V, true);
      sb.addMongePoint('Osa SV i tačka T na plaštu', 'T', T, true);

      const pl = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ SV kroz S', 'SV', S, V, 'E');
      const vH = monge.H(V), tH = monge.H(T), vF = monge.F(V), tF = monge.F(T);
      const A3 = M.intersectLinePlane3(V, T, pl.eq.n, pl.eq.d);
      const [gH1, gH2] = M.spanLineThrough(vH, G.sub2(tH, vH), [vH, tH, monge.H(A3)], 8);
      const [gF1, gF2] = M.spanLineThrough(vF, G.sub2(tF, vF), [vF, tF, monge.F(A3)], 8);
      sb.addLine('Izvodnica VT i prodor A = VT ∩ E', "Povuci izvodnicu i' kroz V' i T'", `Spoji V' i T' — to je 1. projekcija izvodnice plašta.`, gH1, gH2, 'construction', "i'", { tool: 'ruler' });
      sb.addLine('Izvodnica VT i prodor A = VT ∩ E', "Povuci izvodnicu i'' kroz V'' i T''", `Spoji V'' i T'' — to je 2. projekcija izvodnice plašta.`, gF1, gF2, 'construction', "i''", { tool: 'ruler' });

      const A = M.emitLinePlaneIntersection(sb, monge, 'Izvodnica VT i prodor A = VT ∩ E', 'i', V, T, pl.eq, pl.traces, 'A');
      const tlR = M.emitTrueLength(sb, monge, 'Prava veličina poluprečnika r = |SA|', 'S', 'A', S, A, { lenLabel: 'r' });
      M.emitRevolutionSolid(sb, monge, false, S, V, tlR.dist, pl.eq.n, pl.traces, { rMeasure: { a: tlR.pStart, b: tlR.pEnd } });
      return { title: `Konus 2 (osa SV, tačka T na plaštu) — r=${G.fmt(tlR.dist)} mm`, monge, steps: sb.steps };
    }

    // ==================== 3. KONUS 3: Vrh V, ravnina E, ugao izvodnica 60° ====================
    if (vType === 'cone_vertex_plane_angle') {
      const E = parsed.planeE, V = pts.V, alpha = parsed.angleDeg || 60;
      const eq = M.planeEqFromE(E);
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Zadani vrh V', 'V', V, true);

      const S = M.emitFootPerpOnPlane(sb, monge, 'Središte osnove S = prodor okomice iz V kroz E', 'V', V, eq, traces, 'S');
      const tlH = M.emitTrueLength(sb, monge, 'Prava visina h = |SV| i poluprečnik r (ugao 60°)', 'S', 'V', S, V, { lenLabel: 'h' });
      const r = tlH.dist / Math.tan(G.deg2rad(alpha));

      // Construct exact 60° right triangle right on hypotenuse S'Vo (= h) to obtain r graphically!
      const uH = G.norm2(G.sub2(tlH.pEnd, tlH.pStart));
      let nH = G.perp2(uH);
      if (nH.y < 0) nH = G.scale2(nH, -1);
      const rEnd = G.add2(tlH.pStart, G.scale2(nH, r));
      sb.addLine('Prava visina h = |SV| i poluprečnik r (ugao 60°)', `Okomica iz S' na pravu visinu h`, `U tački S' postavi trokut pod 90° na hipotenuzu prave visine h = ${G.fmt(tlH.dist)} mm — duž nje leži poluprečnik r.`, tlH.pStart, rEnd, 'construction', '', {
        tool: 'setsquare', perp: { at: tlH.pStart, a: tlH.pStart, b: tlH.pEnd, label: '⊥ h' }
      });
      sb.addLine('Prava visina h = |SV| i poluprečnik r (ugao 60°)', `Iz Vo povuci izvodnicu pod ${90 - alpha}° prema h (ugao ${alpha}° na bazi) → Ro`, `Iz vrha Vo povuci pravac pod uglom ${90 - alpha}° prema visini h (tako da sa osnovom zaklapa tačno ${alpha}°) — presjek Ro daje pravi poluprečnik r = ${G.fmt(r)} mm!`, tlH.pEnd, rEnd, 'trace', `${alpha}°`, { tool: 'ruler' });
      sb.addPoint('Prava visina h = |SV| i poluprečnik r (ugao 60°)', `Označi Ro (r = ${G.fmt(r)} mm)`, `Dužina |S'Ro| = ${G.fmt(r)} mm je traženi poluprečnik osnove.`, rEnd, 'Ro');

      M.emitRevolutionSolid(sb, monge, false, S, V, r, eq.n, traces, { rMeasure: { a: tlH.pStart, b: rEnd } });
      return { title: `Konus 3 u E (vrh V, ugao ${alpha}°) — h=${G.fmt(tlH.dist)}, r=${G.fmt(r)} mm`, monge, steps: sb.steps };
    }

    // ==================== 4. KONUS 4: Ravnina E(∞,65,80), S, A na obodu, h=70 ====================
    if (vType === 'cone_plane_S_A_h') {
      const E = parsed.planeE;
      const S = G.solvePointOnPlane(E, pts.S);
      const A = G.solvePointOnPlane(E, pts.A);
      const n = G.planeNormal(E);
      const h = parsed.v || 70;
      const V = G.add3(S, G.scale3(n, h));
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      P.constructPointOnPlane(sb, monge, 'S', pts.S, S, traces);
      P.constructPointOnPlane(sb, monge, 'A', pts.A, A, traces);

      const tlR = M.emitTrueLength(sb, monge, 'Prava veličina poluprečnika r = |SA|', 'S', 'A', S, A, { lenLabel: 'r' });
      const oDir = M.chooseObaranjeDir(monge, S, traces);
      const rabS = M.emitObaranjePoint(sb, monge, 'Visina stošca h = 70 mm (priklonica po)', 'S', S, traces, oDir);
      const hRes = M.emitHeightViaPriklonica(sb, monge, 'Visina stošca h = 70 mm (priklonica po)', 'S', 'V', S, V, rabS, traces);
      M.emitLiftTopPointToF(sb, monge, 'Visina stošca h = 70 mm (priklonica po)', 'V', V, { fromObaranje: hRes });

      M.emitRevolutionSolid(sb, monge, false, S, V, tlR.dist, n, traces, { rMeasure: { a: tlR.pStart, b: tlR.pEnd } });
      return { title: `Konus 4 u E(∞,65,80) — r=${G.fmt(tlR.dist)}, h=${h} mm`, monge, steps: sb.steps };
    }

    // ==================== 5. KONUS 5: Osa VA, izvodnica VB, h=80 ====================
    if (vType === 'cone_axis_ray_gen_ray') {
      const V = pts.V, A = pts.A, B = pts.B, h = parsed.v || 80;
      sb.addMongePoint('Osa VA i izvodnica VB', 'V', V, true);
      sb.addMongePoint('Osa VA i izvodnica VB', 'A', A, true);
      sb.addMongePoint('Osa VA i izvodnica VB', 'B', B, true);

      const S = M.emitMarkLengthOnRay(sb, monge, `Nanošenje prave visine h = ${h} mm duž ose VA → S`, 'V', 'A', V, A, h, 'S');
      const pl = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ VA kroz S', 'SV', S, V, 'E', { skipAxis: true });

      const C3 = M.intersectLinePlane3(V, B, pl.eq.n, pl.eq.d);
      const [bH1, bH2] = M.spanLineThrough(monge.H(V), G.sub2(monge.H(B), monge.H(V)), [monge.H(V), monge.H(B), monge.H(C3)], 8);
      const [bF1, bF2] = M.spanLineThrough(monge.F(V), G.sub2(monge.F(B), monge.F(V)), [monge.F(V), monge.F(B), monge.F(C3)], 8);
      sb.addLine('Prodor izvodnice VB sa ravninom E → C', "Povuci izvodnicu i' kroz V' i B'", `Spoji V' i B' (1. projekcija izvodnice).`, bH1, bH2, 'construction', "i'", { tool: 'ruler' });
      sb.addLine('Prodor izvodnice VB sa ravninom E → C', "Povuci izvodnicu i'' kroz V'' i B''", `Spoji V'' i B'' (2. projekcija izvodnice).`, bF1, bF2, 'construction', "i''", { tool: 'ruler' });

      const C = M.emitLinePlaneIntersection(sb, monge, 'Prodor izvodnice VB sa ravninom E → C', 'i', V, B, pl.eq, pl.traces, 'C');
      const tlR = M.emitTrueLength(sb, monge, 'Prava veličina poluprečnika r = |SC|', 'S', 'C', S, C, { lenLabel: 'r' });
      M.emitRevolutionSolid(sb, monge, false, S, V, tlR.dist, pl.eq.n, pl.traces, { rMeasure: { a: tlR.pStart, b: tlR.pEnd } });
      return { title: `Konus 5 (osa VA, izvodnica VB, h=${h}) — r=${G.fmt(tlR.dist)} mm`, monge, steps: sb.steps };
    }

    // ==================== 6. KONUS 6: Osa VT, vrh V, osnova prolazi kroz A ====================
    if (vType === 'cone_axis_VT_base_A') {
      const V = pts.V, T = pts.T, A = pts.A;
      sb.addMongePoint('Osa VT i tačka A na bazi', 'V', V, true);
      sb.addMongePoint('Osa VT i tačka A na bazi', 'T', T, true);
      sb.addMongePoint('Osa VT i tačka A na bazi', 'A', A, true);

      sb.addLine('Osa VT i tačka A na bazi', "Spoji osu V'T'", `Prva projekcija ose VT.`, monge.H(V), monge.H(T), 'construction', "p'", { tool: 'ruler' });
      sb.addLine('Osa VT i tačka A na bazi', "Spoji osu V''T''", `Druga projekcija ose VT.`, monge.F(V), monge.F(T), 'construction', "p''", { tool: 'ruler' });

      const axisDir = G.sub3(T, V);
      const pl = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ VT kroz tačku A', 'VT', A, G.add3(A, axisDir), 'E', { skipAxis: true, sLbl: 'A', vLbl: 'T' });
      const S = M.emitLinePlaneIntersection(sb, monge, 'Središte osnove S = VT ∩ E', 'p', V, T, pl.eq, pl.traces, 'S');
      const tlR = M.emitTrueLength(sb, monge, 'Prava veličina poluprečnika r = |SA|', 'S', 'A', S, A, { lenLabel: 'r' });
      M.emitRevolutionSolid(sb, monge, false, S, V, tlR.dist, pl.eq.n, pl.traces, { rMeasure: { a: tlR.pStart, b: tlR.pEnd } });
      return { title: `Konus 6 (osa VT, osnova kroz A) — r=${G.fmt(tlR.dist)}, h=${G.fmt(G.dist3(S, V))} mm`, monge, steps: sb.steps };
    }

    // ==================== 7 & 10. KONUS 7 (SR, r, h) & KONUS 10 (istostrani AS, r) ====================
    if (vType === 'cone_axis_SR_r_h' || vType === 'cone_equilateral_axis_AS') {
      const isEq = vType === 'cone_equilateral_axis_AS';
      const S = pts.S;
      const other = isEq ? pts.A : pts.R;
      const otherLbl = isEq ? 'A' : 'R';
      const r = parsed.r || 30;
      const h = isEq ? r * Math.sqrt(3) : (parsed.v || 80);
      let u = G.norm3(G.sub3(other, S));
      if (!isEq && u.z < 0 && S.z + u.z * h < 0) u = G.scale3(u, -1);
      const dirPt = G.add3(S, G.scale3(u, G.dist3(S, other)));

      sb.addMongePoint('Zadana osa stošca', 'S', S, true);
      sb.addMongePoint('Zadana osa stošca', otherLbl, other, true);

      const V = M.emitMarkLengthOnRay(sb, monge, `Određivanje vrha V na pravoj visini h = ${G.fmt(h)} mm${isEq ? ' (r·√3)' : ''}`, 'S', otherLbl, S, dirPt, h, 'V');
      const pl = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ osi kroz S', `S${otherLbl}`, S, V, 'E', { skipAxis: true });
      M.emitRevolutionSolid(sb, monge, false, S, V, r, pl.eq.n, pl.traces);
      return { title: `${isEq ? 'Konus 10 (istostrani)' : 'Konus 7'} na osi — r=${r}, h=${G.fmt(h)} mm`, monge, steps: sb.steps };
    }

    // ==================== 8. KONUS 8: S, 2r=50, osnova ⊥ Π2 pod 30°, h=60 ====================
    if (vType === 'cone_S_perpF_angleH') {
      const S = pts.S, r = parsed.r || 25, h = parsed.v || 60, ang = parsed.angleDeg || 30;
      const rad = G.deg2rad(ang);
      const n = G.norm3({ x: Math.sin(rad), y: 0, z: Math.cos(rad) });
      const d = G.dot3(n, S);
      const V = G.add3(S, G.scale3(n, h));
      const sH = monge.H(S), sF = monge.F(S), vH = monge.H(V), vF = monge.F(V);
      const pEx = monge.X(d / n.x);

      sb.addMongePoint('Zadano središte S', 'S', S, true);
      const [fA, fB] = M.spanLineThrough(sF, { x: Math.cos(rad), y: Math.sin(rad) }, [sF, pEx], 35);
      sb.addLine('Ravnina osnove E ⊥ Π2 (ugao 30° sa Π1)', `Povuci drugi trag eF'' kroz S'' pod ${ang}° prema x-osi`, `Pošto je ravnina osnove okomita na Π2 (2. projicirajuća), trag eF'' prolazi direktno kroz S'' pod pravim uglom ${ang}° prema x-osi.`, fA, fB, 'trace', "eF''", { tool: 'ruler' });
      sb.addPoint('Ravnina osnove E ⊥ Π2 (ugao 30° sa Π1)', 'Označi presjek Ex na x-osi', `Presjek drugog traga eF'' sa x-osom daje tačku Ex.`, pEx, 'Ex');
      const hA = { x: pEx.x, y: pEx.y - 8 }, hB = { x: pEx.x, y: Math.max(sH.y + 45, pEx.y + 85) };
      sb.addLine('Ravnina osnove E ⊥ Π2 (ugao 30° sa Π1)', "Povuci prvi trag eH' ⊥ x iz Ex", `Za ravninu okomitu na Π2 prvi trag eH' je okomit na x-osu u tački Ex.`, hA, hB, 'trace', "eH'", {
        tool: 'setsquare', perp: { at: pEx, a: xA, b: xB, label: '⊥ x' }
      });

      // Axis SV is frontal (true length h in 2nd projection F'', ⊥ eF'')!
      sb.addLine('Osa i vrh V (prava dužina h u F)', `Iz S'' povuci okomicu na eF'' dužine h = ${h} mm → V''`, `Pošto je E ⊥ Π2, osa SV je frontala: iz S'' postavi trokut pod 90° na eF'' i nanesi direktno pravu visinu h = ${h} mm → V''!`, sF, vF, 'construction', '', {
        tool: 'setsquare', perp: { at: sF, a: fA, b: fB, label: "⊥ eF''" }
      });
      sb.addPoint('Osa i vrh V (prava dužina h u F)', "Označi vrh V''", `Druga projekcija vrha stošca na udaljenosti h = ${h} mm od S''.`, vF, "V''");
      sb.addLine('Osa i vrh V (prava dužina h u F)', "Iz S' povuci paralelu sa x-osom (frontala)", `Prva projekcija frontale je paralelna sa x-osom kroz S' (y(V) = y(S)).`, sH, vH, 'construction', '', {
        tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
      });
      sb.addLine('Osa i vrh V (prava dužina h u F)', "Spusti vertikalu iz V'' na paralelu iz S' → V'", `Iz V'' spusti okomicu na x-osu do presjeka sa paralelom iz S' → dobijaš V'!`, vF, vH, 'construction', '', {
        tool: 'setsquare', perp: { at: { x: vF.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint('Osa i vrh V (prava dužina h u F)', "Označi vrh V'", `Prva projekcija vrha stošca.`, vH, "V'");

      const traces = { hA, hB, fA, fB, hasH: true, hasF: true, pEx };
      M.emitRevolutionSolid(sb, monge, false, S, V, r, n, traces);
      return { title: `Konus 8 (osnova ⊥ Π2, ${ang}° sa Π1) — r=${r}, h=${h} mm`, monge, steps: sb.steps };
    }

    // ==================== 9. KONUS 9: Istostrani u E(150,130,100), r=40, d1=35, d2=45 ====================
    if (vType === 'cone_equilateral_plane_d1d2') {
      const E = parsed.planeE, r = parsed.r || 40, d1 = parsed.d1 || 35, d2 = parsed.d2 || 45;
      const S = G.solvePointOnPlane(E, { x: null, y: d2, z: d1 });
      const n = G.planeNormal(E);
      const h = r * Math.sqrt(3);
      const V = G.add3(S, G.scale3(n, h));
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');

      // Explicit construction of S ∈ E at z = d1 (from Π1) and y = d2 (from Π2)!
      const sH = monge.H(S), sF = monge.F(S);
      const zLineY = monge.y0 - d1;
      const yLineY = monge.y0 + d2;
      const hitF = G.intersectLines2({ x: monge.x0, y: zLineY }, { x: monge.x0 + 50, y: zLineY }, traces.fA, traces.fB);
      const hitX = { x: hitF.x, y: monge.y0 };
      const pZ0 = { x: monge.x0, y: zLineY };
      const pY0 = { x: monge.x0, y: yLineY };

      sb.addLine('Konstrukcija središta S ∈ E (d1=35, d2=45)', `Povuci horizontalu na visini z = d1 = ${d1} mm do eF''`, `Na visini d1 = ${d1} mm iznad x-ose povuci horizontalu paralelno sa x-osom do presjeka sa eF'' (sutražnica na visini z = ${d1} mm).`, pZ0, hitF, 'construction', "h''", {
        tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
      });
      sb.addLine('Konstrukcija središta S ∈ E (d1=35, d2=45)', `Spusti vertikalu sa eF'' na x-osu`, `Sa presjeka na eF'' spusti okomicu na x-osu.`, hitF, hitX, 'construction', '', {
        tool: 'setsquare', perp: { at: hitX, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addLine('Konstrukcija središta S ∈ E (d1=35, d2=45)', `Povuci 1. projekciju sutražnice h' ∥ eH'`, `Iz tačke na x-osi povuci paralelu sa prvim tragom eH' — na njoj leži S'.`, hitX, sH, 'construction', "h'", {
        tool: 'ruler', parallel: { a: traces.hA, b: traces.hB, label: "∥ eH'" }
      });
      sb.addLine('Konstrukcija središta S ∈ E (d1=35, d2=45)', `Povuci horizontalu na dubini y = d2 = ${d2} mm → S'`, `Na udaljenosti d2 = ${d2} mm ispod x-ose povuci paralelu sa x-osom — presjek sa sutražnicom h' daje S'!`, pY0, sH, 'construction', '', {
        tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
      });
      sb.addPoint('Konstrukcija središta S ∈ E (d1=35, d2=45)', "Označi središte S'", `Presjek linije y = ${d2} mm i sutražnice h' je prva projekcija S'.`, sH, "S'");
      sb.addLine('Konstrukcija središta S ∈ E (d1=35, d2=45)', "Podigni vertikalu iz S' na h'' → S''", `Iz S' podigni okomicu na x-osu do horizontale z = ${d1} mm → S''.`, sH, sF, 'construction', '', {
        tool: 'setsquare', perp: { at: { x: sH.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint('Konstrukcija središta S ∈ E (d1=35, d2=45)', "Označi središte S''", `Druga projekcija središta S u ravnini E.`, sF, "S''");

      const oDir = M.chooseObaranjeDir(monge, S, traces);
      const rabS = M.emitObaranjePoint(sb, monge, `Visina istostranog stošca h = r·√3 = ${G.fmt(h)} mm`, 'S', S, traces, oDir);
      const hRes = M.emitHeightViaPriklonica(sb, monge, `Visina istostranog stošca h = r·√3 = ${G.fmt(h)} mm`, 'S', 'V', S, V, rabS, traces);
      M.emitLiftTopPointToF(sb, monge, `Visina istostranog stošca h = r·√3 = ${G.fmt(h)} mm`, 'V', V, { fromObaranje: hRes });

      M.emitRevolutionSolid(sb, monge, false, S, V, r, n, traces);
      return { title: `Konus 9 (istostrani u E) — r=${r}, h=${G.fmt(h)} mm`, monge, steps: sb.steps };
    }

    // ==================== 11. KONUS 11: 3 izvodnice dužine d=90 na VA, VB, VC ====================
    if (vType === 'cone_three_generators') {
      const V = pts.V, A = pts.A, B = pts.B, C = pts.C, dLen = parsed.genLen || 90;
      sb.addMongePoint('Zadani vrh V i 3 pravca izvodnica', 'V', V, true);
      sb.addMongePoint('Zadani vrh V i 3 pravca izvodnica', 'A', A, true);
      sb.addMongePoint('Zadani vrh V i 3 pravca izvodnica', 'B', B, true);
      sb.addMongePoint('Zadani vrh V i 3 pravca izvodnica', 'C', C, true);

      const P1 = M.emitMarkLengthOnRay(sb, monge, `Nanošenje d = ${dLen} mm na izvodnice VA, VB, VC`, 'V', 'A', V, A, dLen, 'P1');
      const P2 = M.emitMarkLengthOnRay(sb, monge, `Nanošenje d = ${dLen} mm na izvodnice VA, VB, VC`, 'V', 'B', V, B, dLen, 'P2');
      const P3 = M.emitMarkLengthOnRay(sb, monge, `Nanošenje d = ${dLen} mm na izvodnice VA, VB, VC`, 'V', 'C', V, C, dLen, 'P3');

      const pl = M.emitPlaneFromLineAndPoint(sb, monge, 'Ravnina osnove E(P1, P2, P3)', 'p1', P1, P2, P3, 'E', { lM: 'P1', lN: 'P2', lA: 'P3', qName: 'q1' });
      const S = circumcenter3(P1, P2, P3);
      const r = G.dist3(S, P1);

      if (pl.traces && pl.traces.hasH) {
        const oDir = M.chooseObaranjeDir(monge, P1, pl.traces);
        const r1 = M.emitObaranjePoint(sb, monge, 'Obaranje trougla (P1)(P2)(P3) i opisana kružnica', 'P1', P1, pl.traces, oDir);
        const r2 = M.emitObaranjePoint(sb, monge, 'Obaranje trougla (P1)(P2)(P3) i opisana kružnica', 'P2', P2, pl.traces, oDir);
        const r3 = M.emitObaranjePoint(sb, monge, 'Obaranje trougla (P1)(P2)(P3) i opisana kružnica', 'P3', P3, pl.traces, oDir);
        const rS = M.rabbatPoint(monge, S, pl.traces.hA, pl.traces.hB, oDir);
        const m12 = G.mid2(r1.pTrue, r2.pTrue);
        const m23 = G.mid2(r2.pTrue, r3.pTrue);

        sb.addLine('Obaranje trougla (P1)(P2)(P3) i opisana kružnica', 'Spoji tetivu (P1)–(P2)', `Prva tetiva kružnice osnove u pravoj veličini.`, r1.pTrue, r2.pTrue, 'construction', '', { tool: 'ruler' });
        sb.addLine('Obaranje trougla (P1)(P2)(P3) i opisana kružnica', 'Spoji tetivu (P2)–(P3)', `Druga tetiva kružnice osnove u pravoj veličini.`, r2.pTrue, r3.pTrue, 'construction', '', { tool: 'ruler' });
        sb.addLine('Obaranje trougla (P1)(P2)(P3) i opisana kružnica', 'Simetrala s12 ⊥ (P1)(P2)', `Na polovištu tetive (P1)(P2) postavi okomicu (simetralu) — na njoj leži središte (S).`, m12, rS.pTrue, 'construction', 's12', {
          tool: 'setsquare', perp: { at: m12, a: r1.pTrue, b: r2.pTrue, label: '⊥ (P1)(P2)' }
        });
        sb.addLine('Obaranje trougla (P1)(P2)(P3) i opisana kružnica', 'Simetrala s23 ⊥ (P2)(P3) → (S)', `Na polovištu tetive (P2)(P3) postavi drugu simetralu — presjek simetrala daje oboreno središte (S)!`, m23, rS.pTrue, 'construction', 's23', {
          tool: 'setsquare', perp: { at: m23, a: r2.pTrue, b: r3.pTrue, label: '⊥ (P2)(P3)' }
        });
        sb.addPoint('Obaranje trougla (P1)(P2)(P3) i opisana kružnica', `Označi središte (S) (r = ${G.fmt(r)} mm)`, `Središte opisane kružnice kroz (P1), (P2), (P3).`, rS.pTrue, '(S)');
        sb.addCircle('Obaranje trougla (P1)(P2)(P3) i opisana kružnica', `Opisana kružnica (r = ${G.fmt(r)} mm)`, `Zabodi šestar u (S), otvori do (P1) — kružnica prolazi kroz sve tri tačke (P1), (P2), (P3)!`, rS.pTrue, r, 'circle');

        M.emitReturnObaranjePoint(sb, monge, 'Vraćanje središta S u H i F', 'S', S, pl.traces, oDir);
        M.emitLiftBasePointToF(sb, monge, 'Vraćanje središta S u H i F', 'S', S, pl.traces, rS);
        M.emitRevolutionSolid(sb, monge, false, S, V, r, pl.eq.n, pl.traces, { rMeasure: { a: rS.pTrue, b: r1.pTrue } });
      } else {
        M.emitRevolutionSolid(sb, monge, false, S, V, r, pl.eq.n, pl.traces);
      }
      return { title: `Konus 11 iz 3 izvodnice (d=${dLen} mm) — r=${G.fmt(r)}, h=${G.fmt(G.dist3(S, V))} mm`, monge, steps: sb.steps };
    }

    // ==================== 12. VALJAK 1: U E, gornji centar V, T na donjem obodu ====================
    if (vType === 'cyl_plane_V_rimT') {
      const E = parsed.planeE, V = pts.V, T = pts.T;
      const eq = M.planeEqFromE(E);
      const Tproj = M.footOnPlane(T, eq.n, eq.d);
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Zadani gornji centar V i tačka T na donjem obodu', 'V', V, true);
      sb.addMongePoint('Zadani gornji centar V i tačka T na donjem obodu', 'T', Tproj, true);

      const S = M.emitFootPerpOnPlane(sb, monge, 'Donji centar S = prodor okomice iz V kroz E', 'V', V, eq, traces, 'S');
      const tlR = M.emitTrueLength(sb, monge, 'Prava veličina poluprečnika r = |ST|', 'S', 'T', S, Tproj, { lenLabel: 'r' });
      M.emitRevolutionSolid(sb, monge, true, S, V, tlR.dist, eq.n, traces, { rMeasure: { a: tlR.pStart, b: tlR.pEnd } });
      return { title: `Valjak 1 u E (V, tačka T na donjem obodu) — r=${G.fmt(tlR.dist)} mm`, monge, steps: sb.steps };
    }

    // ==================== 13. VALJAK 2: Osa SR, T na plaštu, h=80 ====================
    if (vType === 'cyl_axis_SR_mantleT_h') {
      const S = pts.S, R = pts.R, T = pts.T, h = parsed.v || 80;
      let u = G.norm3(G.sub3(R, S));
      if (u.z < 0 && S.z + u.z * h < 0) u = G.scale3(u, -1);
      const dirPt = G.add3(S, G.scale3(u, G.dist3(S, R)));

      sb.addMongePoint('Zadana osa SR i tačka T na plaštu', 'S', S, true);
      sb.addMongePoint('Zadana osa SR i tačka T na plaštu', 'R', R, true);
      sb.addMongePoint('Zadana osa SR i tačka T na plaštu', 'T', T, true);

      const pl = M.emitPlanePerpToLine(sb, monge, 'Ravnina donje osnove E ⊥ SR kroz S', 'SR', S, dirPt, 'E', { sLbl: 'S', vLbl: 'R' });

      // Parallel generator through T ∥ SR intersecting E -> point A on base circle!
      const T2 = G.add3(T, G.scale3(u, 40));
      const A3 = M.intersectLinePlane3(T, T2, pl.eq.n, pl.eq.d);
      const [gH1, gH2] = M.spanLineThrough(monge.H(T), G.sub2(monge.H(R), monge.H(S)), [monge.H(T), monge.H(A3)], 10);
      const [gF1, gF2] = M.spanLineThrough(monge.F(T), G.sub2(monge.F(R), monge.F(S)), [monge.F(T), monge.F(A3)], 10);
      sb.addLine('Izvodnica kroz T ∥ SR do ravnine baze E → A', "Povuci izvodnicu i' ∥ S'R' kroz T'", `Prisloni lenjir uz S'R', klizni do T' i povuci izvodnicu plašta paralelnu sa osom.`, gH1, gH2, 'construction', "i'", {
        tool: 'ruler', parallel: { a: monge.H(S), b: monge.H(R), label: "∥ S'R'" }
      });
      sb.addLine('Izvodnica kroz T ∥ SR do ravnine baze E → A', "Povuci izvodnicu i'' ∥ S''R'' kroz T''", `Prisloni lenjir uz S''R'', klizni do T'' i povuci 2. projekciju izvodnice.`, gF1, gF2, 'construction', "i''", {
        tool: 'ruler', parallel: { a: monge.F(S), b: monge.F(R), label: "∥ S''R''" }
      });

      const A = M.emitLinePlaneIntersection(sb, monge, 'Izvodnica kroz T ∥ SR do ravnine baze E → A', 'i', T, T2, pl.eq, pl.traces, 'A');
      const tlR = M.emitTrueLength(sb, monge, 'Prava veličina poluprečnika r = |SA|', 'S', 'A', S, A, { lenLabel: 'r' });
      const V = M.emitMarkLengthOnRay(sb, monge, `Gornji centar V na pravoj visini h = ${h} mm`, 'S', 'R', S, dirPt, h, 'V', { skipRays: true });
      M.emitRevolutionSolid(sb, monge, true, S, V, tlR.dist, pl.eq.n, pl.traces, { rMeasure: { a: tlR.pStart, b: tlR.pEnd } });
      return { title: `Valjak 2 (osa SR, T na plaštu, h=${h}) — r=${G.fmt(tlR.dist)} mm`, monge, steps: sb.steps };
    }

    // ==================== 14. VALJAK 3: U E, S, tačka T na gornjem obodu ====================
    if (vType === 'cyl_plane_S_topRimT') {
      const E = parsed.planeE, T = pts.T;
      const S = G.solvePointOnPlane(E, pts.S);
      const eq = M.planeEqFromE(E);
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      P.constructPointOnPlane(sb, monge, 'S', pts.S, S, traces);
      sb.addMongePoint('Tačka T na gornjem obodu', 'T', T, true);

      // Construct upper base plane E1 ∥ E through T (axis normal ⊥ E is perpendicular to E1 too!)
      const plTop = M.emitPlanePerpToLine(sb, monge, 'Ravnina gornje osnove E1 ∥ E kroz T', 'n', T, G.add3(T, eq.n), 'E1', { skipAxis: true, sLbl: 'T', vLbl: 'n' });
      // Axis line n through S perpendicular to E intersecting E1 -> top center V!
      const V = M.emitFootPerpOnPlane(sb, monge, 'Gornji centar V = presjek ose iz S sa E1', 'S', S, plTop.eq, plTop.traces, 'V', { planeLbl: 'E1' });
      const tlR = M.emitTrueLength(sb, monge, 'Prava veličina poluprečnika r = |VT|', 'V', 'T', V, T, { lenLabel: 'r' });
      M.emitRevolutionSolid(sb, monge, true, S, V, tlR.dist, eq.n, traces, { rMeasure: { a: tlR.pStart, b: tlR.pEnd } });
      return { title: `Valjak 3 u E (S, T na gornjem obodu) — r=${G.fmt(tlR.dist)}, h=${G.fmt(G.dist3(S, V))} mm`, monge, steps: sb.steps };
    }

    // ==================== 15. VALJAK 4: Osa SV, r=30 ====================
    if (vType === 'cyl_axis_SV_r') {
      const S = pts.S, V = pts.V, r = parsed.r || 30;
      sb.addMongePoint('Zadana osa SV', 'S', S, true);
      sb.addMongePoint('Zadana osa SV', 'V', V, true);
      const pl = M.emitPlanePerpToLine(sb, monge, 'Ravnina donje osnove E ⊥ SV kroz S', 'SV', S, V, 'E');
      M.emitRevolutionSolid(sb, monge, true, S, V, r, pl.eq.n, pl.traces);
      return { title: `Valjak 4 (osa SV, r=${r} mm) — h=${G.fmt(G.dist3(S, V))} mm`, monge, steps: sb.steps };
    }

    // ==================== 16. KOCKA 1: U E(130,110,80), A∈Π1 (d=40), B∈Π2, a=50 ====================
    if (vType === 'cube_plane_A_H_B_F_a') {
      const E = parsed.planeE, dY = parsed.d2 || 40, a = parsed.edgeA || 50;
      const eq = M.planeEqFromE(E);
      const A = G.solvePointOnPlane(E, { x: null, y: dY, z: 0 });
      const trF = M.traceLine3(eq.n, eq.d, 'F');
      const B = intersectSphereLine3(A, a, trF.p0, trF.u, (p1, p2) => (p1.z >= p2.z ? p1 : p2));
      const uAB = G.norm3(G.sub3(B, A));
      const nUp = eq.n.z >= 0 ? eq.n : G.scale3(eq.n, -1);
      const vPerp = G.norm3(G.cross3(nUp, uAB));
      const C = G.add3(B, G.scale3(vPerp, a));
      const D = G.add3(A, G.scale3(vPerp, a));
      const base = [A, B, C, D];
      const top = base.map(p => G.add3(p, G.scale3(nUp, a)));

      const traces = P.drawPlaneTraces(sb, monge, E, 'E');

      // Explicit construction of A ∈ eH' at distance y = dY = 40 from Π2!
      const aH = monge.H(A), aF = monge.F(A);
      sb.addLine('Vrh A ∈ Π1 (na eH\', y = 40 mm)', `Povuci paralelu sa x-osom na y = ${dY} mm → A'`, `Vrh A leži u Π1 (dakle na tragu eH') i udaljen je ${dY} mm od Π2: povuci horizontalu na y = ${dY} mm ispod x-ose do presjeka sa eH' → A'!`, { x: monge.x0, y: monge.y0 + dY }, aH, 'construction', '', {
        tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
      });
      sb.addPoint('Vrh A ∈ Π1 (na eH\', y = 40 mm)', "Označi vrh A' na eH'", `Prva projekcija vrha A na prvom tragu eH'.`, aH, "A'");
      sb.addLine('Vrh A ∈ Π1 (na eH\', y = 40 mm)', "Podigni A' na x-osu → A'' (z = 0)", `Pošto A leži u Π1, druga projekcija A'' leži na x-osi.`, aH, aF, 'construction', '', {
        tool: 'setsquare', perp: { at: aF, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint('Vrh A ∈ Π1 (na eH\', y = 40 mm)', "Označi vrh A'' na x-osi", `Druga projekcija vrha A (z = 0).`, aF, "A''");

      // Obaranje (eF) + construct square (A)(B)(C)(D) in true shape!
      const oDir = M.chooseObaranjeDir(monge, C, traces);
      const obEF = M.emitObaranjeTraceF(sb, monge, 'Obaranje ravnine (E) i traga (eF)', E, eq, traces, oDir);
      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, traces.hA, traces.hB, oDir));

      sb.addPoint('Prava veličina kvadrata u (E)', 'Tačka (A) se poklapa sa A\' na eH\'', `Pošto A leži na osi obaranja eH', u oborenoj ravnini je (A) ≡ A'.`, rabBase[0].pTrue, '(A)');
      sb.addArc('Prava veličina kvadrata u (E)', `Šestarom iz (A) radijusom a = ${a} mm presijeci (eF) → (B)`, `Vrh B leži u Π2 (na oborenom tragu (eF)) i udaljen je a = ${a} mm od (A): zabodi šestar u (A), otvori na ${a} mm i presijeci (eF) → (B)!`, rabBase[0].pTrue, a, G.add2(rabBase[0].pTrue, { x: a, y: 0 }), rabBase[1].pTrue, 'arc');
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi oboreni vrh (B) na (eF)', `Presjek luka (A, a=${a} mm) sa (eF) daje (B).`, rabBase[1].pTrue, '(B)');
      sb.addLine('Prava veličina kvadrata u (E)', `Okomica iz (B) na (A)(B) dužine a = ${a} mm → (C)`, `Postavi trokut pod 90° na brid (A)(B) u (B) i šestarom prenesi a = ${a} mm → (C).`, rabBase[1].pTrue, rabBase[2].pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabBase[1].pTrue, a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: '⊥ (A)(B)' },
        measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${a} mm`, tool: 'compass', to: rabBase[2].pTrue, destA: rabBase[1].pTrue, destB: rabBase[2].pTrue }
      });
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi oboreni vrh (C)', `Treći vrh kvadrata u pravoj veličini.`, rabBase[2].pTrue, '(C)');
      sb.addLine('Prava veličina kvadrata u (E)', `Okomica iz (A) na (A)(B) dužine a = ${a} mm → (D)`, `Postavi trokut pod 90° na (A)(B) u (A) i prenesi šestarom a = ${a} mm → (D).`, rabBase[0].pTrue, rabBase[3].pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabBase[0].pTrue, a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: '⊥ (A)(B)' },
        measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${a} mm`, tool: 'compass', to: rabBase[3].pTrue, destA: rabBase[0].pTrue, destB: rabBase[3].pTrue }
      });
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi oboreni vrh (D)', `Četvrti vrh kvadrata u pravoj veličini.`, rabBase[3].pTrue, '(D)');
      void obEF;

      return finishPolyhedron(sb, monge, {
        title: `Kocka 1 u E (A∈Π1, B∈Π2, a=${a} mm)`,
        traces, oDir, base3D: base, baseNames: ['A', 'B', 'C', 'D'],
        top3D: top, topNames: ['E', 'F', 'G', 'H'], faces: makePrismFaces(4),
        knownBaseIdx: [0]
      });
    }

    // ==================== 17. KOCKA 2: Brid na pravcu p(M,N), središte S ====================
    if (vType === 'cube_edge_line_center_S') {
      const Mpt = pts.M, Npt = pts.N, S = pts.S;
      const uP = G.norm3(G.sub3(Npt, Mpt));
      const K = M.footOnLine3(S, Mpt, Npt);
      const ap = G.dist3(S, K);
      const a = 2 * ap;
      const uPerp = G.norm3(G.sub3(S, K));
      let nPl = G.norm3(G.cross3(uP, uPerp));
      if (nPl.z < 0) nPl = G.scale3(nPl, -1);
      const A = G.add3(K, G.scale3(uP, -ap));
      const B = G.add3(K, G.scale3(uP, ap));
      const C = G.add3(B, G.scale3(uPerp, a));
      const D = G.add3(A, G.scale3(uPerp, a));
      const base = [A, B, C, D];
      const top = base.map(p => G.add3(p, G.scale3(nPl, a)));

      sb.addMongePoint('Zadani pravac p(M,N) i središte S', 'M', Mpt, true);
      sb.addMongePoint('Zadani pravac p(M,N) i središte S', 'N', Npt, true);
      sb.addMongePoint('Zadani pravac p(M,N) i središte S', 'S', S, true);

      const pl = M.emitPlaneFromLineAndPoint(sb, monge, 'Ravnina osnove E(p, S)', 'p', Mpt, Npt, S, 'E', { lM: 'M', lN: 'N', lA: 'S' });
      const oDir = M.chooseObaranjeDir(monge, S, pl.traces);

      const rabS = M.emitObaranjePoint(sb, monge, 'Obaranje središta S i pravca p u (E)', 'S', S, pl.traces, oDir);
      const rabM = M.emitObaranjePoint(sb, monge, 'Obaranje središta S i pravca p u (E)', 'M', Mpt, pl.traces, oDir);
      const rabN = M.emitObaranjePoint(sb, monge, 'Obaranje središta S i pravca p u (E)', 'N', Npt, pl.traces, oDir);
      const [pT1, pT2] = G.extendSeg2(rabM.pTrue, rabN.pTrue, 20, 20);
      sb.addLine('Obaranje središta S i pravca p u (E)', 'Spoji (M)–(N) → oboreni pravac (p)', `Spoji (M) i (N) — dobijaš pravac (p) u pravoj veličini na kojem leži brid AB.`, pT1, pT2, 'trace', '(p)', { tool: 'ruler' });

      const rabK = M.rabbatPoint(monge, K, pl.traces.hA, pl.traces.hB, oDir);
      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, pl.traces.hA, pl.traces.hB, oDir));

      sb.addLine('Prava veličina kvadrata u (E)', `Okomica iz (S) na (p) → polovište (K) (a/2 = ${G.fmt(ap)} mm)`, `Postavi trokut pod 90° na (p) kroz (S) — udaljenost |(S)(K)| = ${G.fmt(ap)} mm je pola stranice kvadrata (a/2)!`, rabS.pTrue, rabK.pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabK.pTrue, a: pT1, b: pT2, label: '⊥ (p)' }
      });
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi polovište brida (K)', `Polovište stranice (A)(B) na pravcu (p).`, rabK.pTrue, '(K)');
      sb.addArc('Prava veličina kvadrata u (E)', `Šestarom iz (K) odmjeri a/2 = ${G.fmt(ap)} mm na (p) → (A)`, `Zabodi šestar u (K), otvori do (S) (r = a/2 = ${G.fmt(ap)} mm) i prenesi na jednu stranu pravca (p) → (A).`, rabK.pTrue, ap, rabS.pTrue, rabBase[0].pTrue, 'arc');
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi oboreni vrh (A)', `Prvi vrh kvadrata na pravcu (p).`, rabBase[0].pTrue, '(A)');
      sb.addArc('Prava veličina kvadrata u (E)', `Šestarom iz (K) odmjeri a/2 = ${G.fmt(ap)} mm na drugu stranu → (B)`, `Sa istim otvorom šestara (a/2 = ${G.fmt(ap)} mm) prenesi na drugu stranu od (K) duž (p) → (B).`, rabK.pTrue, ap, rabS.pTrue, rabBase[1].pTrue, 'arc');
      sb.addPoint('Prava veličina kvadrata u (E)', `Označi oboreni vrh (B) (a = ${G.fmt(a)} mm)`, `Drugi vrh kvadrata na (p); dužina brida je a = ${G.fmt(a)} mm.`, rabBase[1].pTrue, '(B)');

      sb.addLine('Prava veličina kvadrata u (E)', `Okomica iz (B) na (p) dužine a = ${G.fmt(a)} mm → (C)`, `Iz (B) podigni okomicu na (p) i šestarom prenesi cijeli brid a = |(A)(B)| = ${G.fmt(a)} mm → (C).`, rabBase[1].pTrue, rabBase[2].pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabBase[1].pTrue, a: pT1, b: pT2, label: '⊥ (p)' },
        measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${G.fmt(a)} mm`, tool: 'compass', to: rabBase[2].pTrue, destA: rabBase[1].pTrue, destB: rabBase[2].pTrue }
      });
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi oboreni vrh (C)', `Treći vrh kvadrata u pravoj veličini.`, rabBase[2].pTrue, '(C)');
      sb.addLine('Prava veličina kvadrata u (E)', `Okomica iz (A) na (p) dužine a = ${G.fmt(a)} mm → (D)`, `Iz (A) podigni okomicu na (p) i šestarom prenesi a = ${G.fmt(a)} mm → (D).`, rabBase[0].pTrue, rabBase[3].pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabBase[0].pTrue, a: pT1, b: pT2, label: '⊥ (p)' },
        measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${G.fmt(a)} mm`, tool: 'compass', to: rabBase[3].pTrue, destA: rabBase[0].pTrue, destB: rabBase[3].pTrue }
      });
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi oboreni vrh (D)', `Četvrti vrh kvadrata u pravoj veličini.`, rabBase[3].pTrue, '(D)');

      return finishPolyhedron(sb, monge, {
        title: `Kocka 2 (brid na p(M,N), središte S) — a=${G.fmt(a)} mm`,
        traces: pl.traces, oDir, base3D: base, baseNames: ['A', 'B', 'C', 'D'],
        top3D: top, topNames: ['E', 'F', 'G', 'H'], faces: makePrismFaces(4)
      });
    }

    // ==================== 18. KOCKA 3: Ploha u E, suprotni centar V, 4 brida ∥ Π2 ====================
    if (vType === 'cube_plane_V_4edges_F') {
      const E = parsed.planeE, V = pts.V;
      const eq = M.planeEqFromE(E);
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Središte suprotne plohe V', 'V', V, true);

      const S = M.emitFootPerpOnPlane(sb, monge, 'Središte baze S = prodor okomice iz V kroz E', 'V', V, eq, traces, 'S');
      const tlA = M.emitTrueLength(sb, monge, 'Prava dužina brida a = |SV|', 'S', 'V', S, V, { lenLabel: 'a' });
      const a = tlA.dist;
      const lift = G.sub3(V, S);

      let uF = G.cross3(eq.n, { x: 0, y: 1, z: 0 });
      uF = G.len3(uF) > 1e-5 ? G.norm3(uF) : { x: 1, y: 0, z: 0 };
      const vF = G.norm3(G.cross3(eq.n, uF));
      const h2 = a / 2;
      const base = [
        G.add3(S, G.add3(G.scale3(uF, -h2), G.scale3(vF, -h2))),
        G.add3(S, G.add3(G.scale3(uF, h2), G.scale3(vF, -h2))),
        G.add3(S, G.add3(G.scale3(uF, h2), G.scale3(vF, h2))),
        G.add3(S, G.add3(G.scale3(uF, -h2), G.scale3(vF, h2)))
      ];
      const top = base.map(p => G.add3(p, lift));

      const oDir = M.chooseObaranjeDir(monge, S, traces);
      const rabS = M.emitObaranjePoint(sb, monge, 'Obaranje (S) i traga (eF) za smjer ∥ Π2', 'S', S, traces, oDir);
      const obEF = M.emitObaranjeTraceF(sb, monge, 'Obaranje (S) i traga (eF) za smjer ∥ Π2', E, eq, traces, oDir);
      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, traces.hA, traces.hB, oDir));

      const uEF2 = obEF ? obEF.uDir : G.norm2(G.sub2(rabBase[1].pTrue, rabBase[0].pTrue));
      const nEF2 = G.perp2(uEF2);
      sb.addLine('Prava veličina kvadrata u (E)', `Pravac kroz (S) ∥ (eF) (smjer bridova ∥ Π2)`, `Četiri brida kocke su paralelna sa Π2, pa u (E) idu paralelno sa oborenim tragom (eF)! Povuci kroz (S) paralelu sa (eF) dužine a = ${G.fmt(a)} mm.`, G.sub2(rabS.pTrue, G.scale2(uEF2, h2)), G.add2(rabS.pTrue, G.scale2(uEF2, h2)), 'construction', '', {
        tool: 'ruler', parallel: obEF ? { a: obEF.pA, b: obEF.pB, label: '∥ (eF)' } : undefined
      });
      sb.addLine('Prava veličina kvadrata u (E)', `Okomica kroz (S) ⊥ (eF) dužine a = ${G.fmt(a)} mm`, `Postavi trokut pod 90° na (eF) kroz (S) i nanesi a/2 = ${G.fmt(h2)} mm na obje strane.`, G.sub2(rabS.pTrue, G.scale2(nEF2, h2)), G.add2(rabS.pTrue, G.scale2(nEF2, h2)), 'construction', '', {
        tool: 'setsquare', perp: obEF ? { at: rabS.pTrue, a: obEF.pA, b: obEF.pB, label: '⊥ (eF)' } : undefined
      });
      ['A', 'B', 'C', 'D'].forEach((nm, i) => {
        sb.addPoint('Prava veličina kvadrata u (E)', `Označi oboreni vrh (${nm})`, `Vrh kvadrata na udaljenosti a/2 = ${G.fmt(h2)} mm po oba okomita pravca od (S).`, rabBase[i].pTrue, `(${nm})`);
      });

      return finishPolyhedron(sb, monge, {
        title: `Kocka 3 u E (centar V, 4 brida ∥ Π2) — a=${G.fmt(a)} mm`,
        traces, oDir, base3D: base, baseNames: ['A', 'B', 'C', 'D'],
        top3D: top, topNames: ['E', 'F', 'G', 'H'], faces: makePrismFaces(4),
        knownLiftRef: { aH: monge.H(S), bH: monge.H(V), labelH: "S'V'", aF: monge.F(S), bF: monge.F(V), labelF: "S''V''" }
      });
    }

    // ==================== 19. KOCKA 4: Vrh A, suprotna ploha u E, vrh F ∈ Π2 ====================
    if (vType === 'cube_vertex_A_oppPlane_E_F_in_P2') {
      const E = parsed.planeE, A = pts.A;
      const eq = M.planeEqFromE(E);
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Zadani vrh A', 'A', A, true);

      const E0 = M.emitFootPerpOnPlane(sb, monge, 'Susjedni vrh E = prodor okomice iz A kroz E', 'A', A, eq, traces, 'E');
      const tlA = M.emitTrueLength(sb, monge, 'Prava dužina brida a = |AE|', 'E', 'A', E0, A, { lenLabel: 'a' });
      const a = tlA.dist;
      const trF = M.traceLine3(eq.n, eq.d, 'F');
      const F0 = intersectSphereLine3(E0, a, trF.p0, trF.u, (p1, p2) => (p1.z >= p2.z ? p1 : p2));
      const uEF = G.norm3(G.sub3(F0, E0));
      const nDir = G.norm3(G.sub3(A, E0));
      const vPerp = G.norm3(G.cross3(nDir, uEF));
      const G0 = G.add3(F0, G.scale3(vPerp, a));
      const H0 = G.add3(E0, G.scale3(vPerp, a));
      const base = [E0, F0, G0, H0];
      const lift = G.sub3(A, E0);
      const top = base.map(p => G.add3(p, lift));

      const oDir = M.chooseObaranjeDir(monge, E0, traces);
      const rabE0 = M.emitObaranjePoint(sb, monge, 'Obaranje (E) i traga (eF)', 'E', E0, traces, oDir);
      M.emitObaranjeTraceF(sb, monge, 'Obaranje (E) i traga (eF)', E, eq, traces, oDir);
      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, traces.hA, traces.hB, oDir));

      sb.addArc('Prava veličina kvadrata EFGH u (E)', `Šestarom iz (E) radijusom a = ${G.fmt(a)} mm presijeci (eF) → (F)`, `Uzmi šestarom dužinu brida a = ${G.fmt(a)} mm, zabodi u (E) i presijeci oboreni trag (eF) → dobijaš vrh (F) ∈ Π2!`, rabE0.pTrue, a, G.add2(rabE0.pTrue, { x: a, y: 0 }), rabBase[1].pTrue, 'arc', '', {
        measure: { a: tlA.pStart, b: tlA.pEnd, label: `UZMI a=${G.fmt(a)} mm`, tool: 'compass', to: rabBase[1].pTrue, destA: rabE0.pTrue, destB: rabBase[1].pTrue }
      });
      sb.addPoint('Prava veličina kvadrata EFGH u (E)', 'Označi oboreni vrh (F) na (eF)', `Vrh (F) u ravnini Π2 na udaljenosti a od (E).`, rabBase[1].pTrue, '(F)');
      sb.addLine('Prava veličina kvadrata EFGH u (E)', `Okomica iz (F) na (E)(F) dužine a → (G)`, `Postavi trokut pod 90° na (E)(F) u (F) i prenesi šestarom a = ${G.fmt(a)} mm → (G).`, rabBase[1].pTrue, rabBase[2].pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabBase[1].pTrue, a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: '⊥ (E)(F)' },
        measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${G.fmt(a)} mm`, tool: 'compass', to: rabBase[2].pTrue, destA: rabBase[1].pTrue, destB: rabBase[2].pTrue }
      });
      sb.addPoint('Prava veličina kvadrata EFGH u (E)', 'Označi oboreni vrh (G)', `Treći vrh kvadrata u (E).`, rabBase[2].pTrue, '(G)');
      sb.addLine('Prava veličina kvadrata EFGH u (E)', `Okomica iz (E) na (E)(F) dužine a → (H)`, `Postavi trokut pod 90° na (E)(F) u (E) i prenesi a = ${G.fmt(a)} mm → (H).`, rabBase[0].pTrue, rabBase[3].pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabBase[0].pTrue, a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: '⊥ (E)(F)' },
        measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${G.fmt(a)} mm`, tool: 'compass', to: rabBase[3].pTrue, destA: rabBase[0].pTrue, destB: rabBase[3].pTrue }
      });
      sb.addPoint('Prava veličina kvadrata EFGH u (E)', 'Označi oboreni vrh (H)', `Četvrti vrh kvadrata u (E).`, rabBase[3].pTrue, '(H)');

      return finishPolyhedron(sb, monge, {
        title: `Kocka 4 (vrh A, suprotna ploha u E, F∈Π2) — a=${G.fmt(a)} mm`,
        traces, oDir, base3D: base, baseNames: ['E', 'F', 'G', 'H'],
        top3D: top, topNames: ['A', 'B', 'C', 'D'], faces: makePrismFaces(4),
        knownBaseIdx: [0], knownTopIdx: [0],
        knownLiftRef: { aH: monge.H(E0), bH: monge.H(A), labelH: "E'A'", aF: monge.F(E0), bF: monge.F(A), labelF: "E''A''" }
      });
    }

    // ==================== 20. PRIZMA 2: Osa SV i tačka T na bočnom bridu ====================
    if (vType === 'prism_axis_SV_edgeT') {
      const S = pts.S, V = pts.V, T = pts.T, nSides = parsed.nSides || 4;
      sb.addMongePoint('Zadana osa SV i tačka T na bočnom bridu', 'S', S, true);
      sb.addMongePoint('Zadana osa SV i tačka T na bočnom bridu', 'V', V, true);
      sb.addMongePoint('Zadana osa SV i tačka T na bočnom bridu', 'T', T, true);

      const pl = M.emitPlanePerpToLine(sb, monge, 'Ravnina donje osnove E ⊥ SV kroz S', 'SV', S, V, 'E');
      const u = pl.eq.n;
      const T2 = G.add3(T, G.scale3(u, 40));
      const A3 = M.intersectLinePlane3(T, T2, pl.eq.n, pl.eq.d);

      const [lH1, lH2] = M.spanLineThrough(monge.H(T), G.sub2(monge.H(V), monge.H(S)), [monge.H(T), monge.H(A3)], 10);
      const [lF1, lF2] = M.spanLineThrough(monge.F(T), G.sub2(monge.F(V), monge.F(S)), [monge.F(T), monge.F(A3)], 10);
      sb.addLine('Bočni brid kroz T ∥ SV → vrh baze A', "Bočni brid b' ∥ S'V' kroz T'", `Prisloni lenjir uz S'V', klizni do T' i povuci bočni brid.`, lH1, lH2, 'construction', "b'", {
        tool: 'ruler', parallel: { a: monge.H(S), b: monge.H(V), label: "∥ S'V'" }
      });
      sb.addLine('Bočni brid kroz T ∥ SV → vrh baze A', "Bočni brid b'' ∥ S''V'' kroz T''", `Prisloni lenjir uz S''V'', klizni do T'' i povuci 2. projekciju bočnog brida.`, lF1, lF2, 'construction', "b''", {
        tool: 'ruler', parallel: { a: monge.F(S), b: monge.F(V), label: "∥ S''V''" }
      });
      const A = M.emitLinePlaneIntersection(sb, monge, 'Bočni brid kroz T ∥ SV → vrh baze A', 'b', T, T2, pl.eq, pl.traces, 'A');

      const vecSA = G.sub3(A, S);
      const R = G.len3(vecSA);
      const e1 = G.norm3(vecSA);
      const e2 = G.norm3(G.cross3(u, e1));
      const base = [];
      for (let i = 0; i < nSides; i++) {
        const ang = (2 * Math.PI * i) / nSides;
        base.push(G.add3(S, G.add3(G.scale3(e1, R * Math.cos(ang)), G.scale3(e2, R * Math.sin(ang)))));
      }
      const lift = G.sub3(V, S);
      const top = base.map(p => G.add3(p, lift));
      const bNames = [...ALPHA].slice(0, nSides);
      const tNames = [...ALPHA].slice(nSides, 2 * nSides);

      const oDir = M.chooseObaranjeDir(monge, S, pl.traces);
      const rabS = M.emitObaranjePoint(sb, monge, 'Obaranje (S) i (A) u pravu veličinu (E)', 'S', S, pl.traces, oDir);
      const rabA = M.emitObaranjePoint(sb, monge, 'Obaranje (S) i (A) u pravu veličinu (E)', 'A', A, pl.traces, oDir);
      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, pl.traces.hA, pl.traces.hB, oDir));

      const Rtrue = G.dist2(rabS.pTrue, rabA.pTrue);
      const aTrue = G.dist2(rabBase[0].pTrue, rabBase[1].pTrue);
      sb.addCircle('Prava veličina osnove u (E)', `Opisana kružnica oko (S) kroz (A) (r = ${G.fmt(Rtrue)} mm)`, `Zabodi šestar u (S), otvori do (A) i opiši kružnicu na kojoj leže svi vrhovi baze.`, rabS.pTrue, Rtrue, 'circle');
      for (let i = 1; i < nSides; i++) {
        sb.addPoint('Prava veličina osnove u (E)', `Šestarom nanesi stranicu a = ${G.fmt(aTrue)} mm → (${bNames[i]})`, `Na opisanoj kružnici odmjeri šestarom stranicu a = ${G.fmt(aTrue)} mm od (${bNames[i - 1]}) → (${bNames[i]}).`, rabBase[i].pTrue, `(${bNames[i]})`, 'point', {
          measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `a=${G.fmt(aTrue)} mm`, tool: 'compass', to: rabBase[i].pTrue, destA: rabBase[i - 1].pTrue, destB: rabBase[i].pTrue }
        });
      }

      return finishPolyhedron(sb, monge, {
        title: `Prizma 2 (${nSides}-str., osa SV, T na bridu)`,
        traces: pl.traces, oDir, base3D: base, baseNames: bNames,
        top3D: top, topNames: tNames, faces: makePrismFaces(nSides),
        knownBaseIdx: [0],
        knownLiftRef: { aH: monge.H(S), bH: monge.H(V), labelH: "S'V'", aF: monge.F(S), bF: monge.F(V), labelF: "S''V''" }
      });
    }

    // ==================== 21. PRIZMA 3: Paralelni pravci a(A,M) ∥ b(N), h=80 ====================
    if (vType === 'prism_parallel_lines_a_b') {
      const A = pts.A, Mpt = pts.M, Npt = pts.N, h = parsed.v || 80;
      const uA = G.norm3(G.sub3(Mpt, A));
      const footN = M.footOnLine3(Npt, A, Mpt);
      const aLen = G.dist3(Npt, footN);
      const uPerp = G.norm3(G.sub3(Npt, footN));
      let nPl = G.norm3(G.cross3(uA, uPerp));
      if (nPl.z < 0) nPl = G.scale3(nPl, -1);
      const B = G.add3(A, G.scale3(uA, aLen));
      const C = G.add3(B, G.scale3(uPerp, aLen));
      const D = G.add3(A, G.scale3(uPerp, aLen));
      const base = [A, B, C, D];
      const top = base.map(p => G.add3(p, G.scale3(nPl, h)));

      sb.addMongePoint('Zadani paralelni pravci a(A,M) i b(N)', 'A', A, true);
      sb.addMongePoint('Zadani paralelni pravci a(A,M) i b(N)', 'M', Mpt, true);
      sb.addMongePoint('Zadani paralelni pravci a(A,M) i b(N)', 'N', Npt, true);

      // emitPlaneFromLineAndPoint literally draws a(A,M), b ∥ a through N, their piercing points, and eF''/eH'!
      const pl = M.emitPlaneFromLineAndPoint(sb, monge, 'Ravnina osnove E(a ∥ b)', 'a', A, Mpt, Npt, 'E', { lM: 'A', lN: 'M', lA: 'N', qName: 'b' });
      const oDir = M.chooseObaranjeDir(monge, A, pl.traces);

      const rabA = M.emitObaranjePoint(sb, monge, 'Obaranje paralelnih pravaca (a) i (b)', 'A', A, pl.traces, oDir);
      const rabM = M.emitObaranjePoint(sb, monge, 'Obaranje paralelnih pravaca (a) i (b)', 'M', Mpt, pl.traces, oDir);
      const rabN = M.emitObaranjePoint(sb, monge, 'Obaranje paralelnih pravaca (a) i (b)', 'N', Npt, pl.traces, oDir);
      const [aT1, aT2] = G.extendSeg2(rabA.pTrue, rabM.pTrue, 15, 15);
      const uA2 = G.norm2(G.sub2(rabM.pTrue, rabA.pTrue));
      const [bT1, bT2] = M.spanLineThrough(rabN.pTrue, uA2, [rabN.pTrue, G.add2(rabN.pTrue, G.scale2(uA2, aLen))], 20);
      sb.addLine('Obaranje paralelnih pravaca (a) i (b)', 'Oboreni pravac (a) kroz (A) i (M)', `Spoji (A) i (M) → pravac (a) u pravoj veličini.`, aT1, aT2, 'trace', '(a)', { tool: 'ruler' });
      sb.addLine('Obaranje paralelnih pravaca (a) i (b)', 'Oboreni pravac (b) ∥ (a) kroz (N)', `Prisloni lenjir uz (a), klizni do (N) i povuci paralelu (b) — njihov razmak je stranica kvadrata a!`, bT1, bT2, 'trace', '(b)', {
        tool: 'ruler', parallel: { a: aT1, b: aT2, label: '∥ (a)' }
      });

      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, pl.traces.hA, pl.traces.hB, oDir));
      sb.addLine('Prava veličina kvadrata u (E)', `Okomica iz (A) na (b) → (D) (stranica a = ${G.fmt(aLen)} mm)`, `Postavi trokut pod 90° na pravac (b) kroz (A) — presjek daje vrh (D) i tačnu stranicu a = ${G.fmt(aLen)} mm!`, rabBase[0].pTrue, rabBase[3].pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabBase[3].pTrue, a: bT1, b: bT2, label: '⊥ (b)' }
      });
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi oboreni vrh (D)', `Vrh (D) na pravcu (b).`, rabBase[3].pTrue, '(D)');
      sb.addArc('Prava veličina kvadrata u (E)', `Šestarom prenesi a = ${G.fmt(aLen)} mm duž (a) → (B)`, `Zabodi šestar u (A), otvori do (D) (a = ${G.fmt(aLen)} mm) i prenesi duž pravca (a) → (B).`, rabBase[0].pTrue, aLen, rabBase[3].pTrue, rabBase[1].pTrue, 'arc');
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi oboreni vrh (B)', `Vrh (B) na pravcu (a).`, rabBase[1].pTrue, '(B)');
      sb.addLine('Prava veličina kvadrata u (E)', `Okomica iz (B) na (b) → (C)`, `Iz (B) povuci okomicu na (b) (paralelno sa (A)(D)) → dobijaš četvrti vrh (C).`, rabBase[1].pTrue, rabBase[2].pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabBase[2].pTrue, a: bT1, b: bT2, label: '⊥ (b)' }
      });
      sb.addPoint('Prava veličina kvadrata u (E)', 'Označi oboreni vrh (C)', `Četvrti vrh kvadrata u pravoj veličini.`, rabBase[2].pTrue, '(C)');

      return finishPolyhedron(sb, monge, {
        title: `Prizma 3 (pravci a∥b, h=${h} mm) — a=${G.fmt(aLen)} mm`,
        traces: pl.traces, oDir, base3D: base, baseNames: ['A', 'B', 'C', 'D'],
        top3D: top, topNames: ['E', 'F', 'G', 'H'], faces: makePrismFaces(4),
        knownBaseIdx: [0]
      });
    }

    // ==================== 22. PRIZMA 4: Paralelne ravnine P ∥ E, prostorna dijagonala MN ====================
    if (vType === 'prism_parallel_planes_diag_MN') {
      const PlP = parsed.planeP;
      const ex2 = parsed.planeE2x;
      const k = ex2 / PlP.ex;
      const PlE = { ex: ex2, ey: PlP.ey * k, ez: PlP.ez * k };
      const eqP = M.planeEqFromE(PlP);
      const eqE = M.planeEqFromE(PlE);
      const Mpt = pts.M, Npt = pts.N;

      const trP = P.drawPlaneTraces(sb, monge, PlP, 'P');
      // Draw parallel plane E explicitly through Ex = ex2 with eH' ∥ pH' and eF'' ∥ pF''!
      const pEx2 = monge.X(ex2);
      const uPH = G.norm2(G.sub2(trP.hB, trP.hA));
      const uPF = G.norm2(G.sub2(trP.fB, trP.fA));
      const [eHA, eHB] = M.spanLineThrough(pEx2, uPH, [pEx2, monge.Y(PlE.ey)], 35);
      const [eFA, eFB] = M.spanLineThrough(pEx2, uPF, [pEx2, monge.Z(PlE.ez)], 35);
      sb.addPoint('Paralelna ravnina E ∥ P', `Označi presjek Ex (${G.fmt(ex2)} mm)`, `Na x-osi odmjeri Ex = ${G.fmt(ex2)} mm — kroz Ex prolaze paralelni tragovi ravnine E ∥ P.`, pEx2, 'Ex');
      sb.addLine('Paralelna ravnina E ∥ P', "Povuci trag eF'' ∥ pF'' kroz Ex", `Prisloni lenjir uz pF'', klizni do Ex i povuci paralelni trag eF''.`, eFA, eFB, 'trace', "eF''", {
        tool: 'ruler', parallel: { a: trP.fA, b: trP.fB, label: "∥ pF''" }
      });
      sb.addLine('Paralelna ravnina E ∥ P', "Povuci trag eH' ∥ pH' kroz Ex", `Prisloni lenjir uz pH', klizni do Ex i povuci paralelni trag eH'.`, eHA, eHB, 'trace', "eH'", {
        tool: 'ruler', parallel: { a: trP.hA, b: trP.hB, label: "∥ pH'" }
      });
      const trE = { hA: eHA, hB: eHB, fA: eFA, fB: eFB, hasH: true, hasF: true, pEx: pEx2 };

      sb.addMongePoint('Prostorna dijagonala MN', 'M', Mpt, true);
      sb.addMongePoint('Prostorna dijagonala MN', 'N', Npt, true);
      const A = M.intersectLinePlane3(Mpt, Npt, eqP.n, eqP.d);
      const Gpt = M.intersectLinePlane3(Mpt, Npt, eqE.n, eqE.d);
      const [dH1, dH2] = M.spanLineThrough(monge.H(Mpt), G.sub2(monge.H(Npt), monge.H(Mpt)), [monge.H(Mpt), monge.H(Npt), monge.H(A), monge.H(Gpt)], 10);
      const [dF1, dF2] = M.spanLineThrough(monge.F(Mpt), G.sub2(monge.F(Npt), monge.F(Mpt)), [monge.F(Mpt), monge.F(Npt), monge.F(A), monge.F(Gpt)], 10);
      sb.addLine('Prostorna dijagonala MN', "Spoji dijagonalu a' kroz M'N'", `Prva projekcija pravca prostorne dijagonale.`, dH1, dH2, 'construction', "a'", { tool: 'ruler' });
      sb.addLine('Prostorna dijagonala MN', "Spoji dijagonalu a'' kroz M''N''", `Druga projekcija pravca prostorne dijagonale.`, dF1, dF2, 'construction', "a''", { tool: 'ruler' });

      M.emitLinePlaneIntersection(sb, monge, 'Prodor A = MN ∩ P (donja baza)', 'a', Mpt, Npt, eqP, trP, 'A', { planeLbl: 'P', idxTag: '1', idxTag2: '2' });
      M.emitLinePlaneIntersection(sb, monge, 'Prodor G = MN ∩ E (gornja baza)', 'a', Mpt, Npt, eqE, trE, 'G', { planeLbl: 'E', idxTag: '3', idxTag2: '4' });
      const C = M.emitFootPerpOnPlane(sb, monge, 'Suprotni vrh C = podnožje okomice iz G na P', 'G', Gpt, eqP, trP, 'C', { planeLbl: 'P', idxTag: '5', idxTag2: '6' });

      const S = G.scale3(G.add3(A, C), 0.5);
      const vecSA = G.sub3(A, S);
      const R = G.len3(vecSA);
      const e1 = G.norm3(vecSA);
      const e2 = G.norm3(G.cross3(eqP.n, e1));
      const B = G.add3(S, G.scale3(e2, R));
      const D = G.add3(S, G.scale3(e2, -R));
      const base = [A, B, C, D];
      const lift = G.sub3(Gpt, C);
      const top = base.map(p => G.add3(p, lift));

      const oDir = M.chooseObaranjeDir(monge, A, trP);
      const rA = M.emitObaranjePoint(sb, monge, 'Obaranje dijagonale AC u (P)', 'A', A, trP, oDir, { eHName: "pH'" });
      const rC = M.emitObaranjePoint(sb, monge, 'Obaranje dijagonale AC u (P)', 'C', C, trP, oDir, { eHName: "pH'" });
      const rS = G.mid2(rA.pTrue, rC.pTrue);
      const rB = M.rabbatPoint(monge, B, trP.hA, trP.hB, oDir);
      const rD = M.rabbatPoint(monge, D, trP.hA, trP.hB, oDir);

      sb.addLine('Prava veličina kvadrata u (P)', 'Spoji dijagonalu (A)–(C)', `Spoji (A) i (C) — dobijaš pravu veličinu dijagonale kvadrata baze.`, rA.pTrue, rC.pTrue, 'construction', '', { tool: 'ruler' });
      sb.addPoint('Prava veličina kvadrata u (P)', 'Polovište (S) dijagonale (A)(C)', `Polovište duži (A)(C) je središte kvadrata (S).`, rS, '(S)');
      sb.addCircle('Prava veličina kvadrata u (P)', `Kružnica oko (S) kroz (A) i (C) (r = ${G.fmt(G.dist2(rS, rA.pTrue))} mm)`, `Zabodi šestar u (S), otvori do (A) i opiši kružnicu kvadrata.`, rS, G.dist2(rS, rA.pTrue), 'circle');
      sb.addLine('Prava veličina kvadrata u (P)', 'Druga dijagonala (B)(D) ⊥ (A)(C) kroz (S)', `Postavi trokut pod 90° na (A)(C) kroz (S) — presjeci sa kružnicom daju (B) i (D)!`, rB.pTrue, rD.pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rS, a: rA.pTrue, b: rC.pTrue, label: '⊥ (A)(C)' }
      });
      sb.addPoint('Prava veličina kvadrata u (P)', 'Označi oboreni vrh (B)', `Drugi vrh kvadrata u pravoj veličini.`, rB.pTrue, '(B)');
      sb.addPoint('Prava veličina kvadrata u (P)', 'Označi oboreni vrh (D)', `Četvrti vrh kvadrata u pravoj veličini.`, rD.pTrue, '(D)');

      return finishPolyhedron(sb, monge, {
        title: `Prizma 4 (P∥E, dijagonala MN) — h=${G.fmt(G.len3(lift))} mm`,
        traces: trP, oDir, base3D: base, baseNames: ['A', 'B', 'C', 'D'],
        top3D: top, topNames: ['E', 'F', 'G', 'H'], faces: makePrismFaces(4),
        knownBaseIdx: [0, 2], knownTopIdx: [2],
        knownLiftRef: { aH: monge.H(C), bH: monge.H(Gpt), labelH: "C'G'", aF: monge.F(C), bF: monge.F(Gpt), labelF: "C''G''" },
        eHName: "pH'", eFName: "pF''"
      });
    }

    // ==================== 23. PIRAMIDA 1: 6-str., osa SV, bočni brid b=75, AB ∥ Π2 ====================
    if (vType === 'pyramid_axis_SV_latEdge_b_AB_F') {
      const S = pts.S, V = pts.V, nSides = parsed.nSides || 6, bLen = parsed.latEdge || 75;
      const h = G.dist3(S, V);
      if (bLen <= h + 0.5) throw new Error(`Bočni brid b = ${bLen} mm mora biti veći od visine |SV| = ${G.fmt(h)} mm.`);
      const R = Math.sqrt(bLen * bLen - h * h);

      sb.addMongePoint('Zadana osa SV', 'S', S, true);
      sb.addMongePoint('Zadana osa SV', 'V', V, true);

      const pl = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnove E ⊥ SV kroz S', 'SV', S, V, 'E');
      const tlH = M.emitTrueLength(sb, monge, `Prava visina h i poluprečnik R iz bočnog brida b = ${bLen} mm`, 'S', 'V', S, V, { lenLabel: 'h', skipProjLine: true });

      // Construct exact R = sqrt(b^2 - h^2) right on S'Vo!
      const uH = G.norm2(G.sub2(tlH.pEnd, tlH.pStart));
      let nH = G.perp2(uH);
      if (nH.y < 0) nH = G.scale2(nH, -1);
      const rEnd = G.add2(tlH.pStart, G.scale2(nH, R));
      sb.addLine(`Prava visina h i poluprečnik R iz bočnog brida b = ${bLen} mm`, `Okomica iz S' na pravu visinu h`, `U S' povuci okomicu na hipotenuzu prave visine h — duž nje ćemo presjeći šestarom poluprečnik R.`, tlH.pStart, rEnd, 'construction', '', {
        tool: 'setsquare', perp: { at: tlH.pStart, a: tlH.pStart, b: tlH.pEnd, label: '⊥ h' }
      });
      sb.addArc(`Prava visina h i poluprečnik R iz bočnog brida b = ${bLen} mm`, `Šestarom iz Vo radijusom b = ${bLen} mm presijeci okomicu → Ro`, `Zabodi šestar u Vo, otvori na zadani bočni brid b = ${bLen} mm i presijeci okomicu iz S' → Ro! Dužina |S'Ro| = ${G.fmt(R)} mm je tačan poluprečnik R!`, tlH.pEnd, bLen, G.add2(tlH.pEnd, G.scale2(G.sub2(tlH.pStart, tlH.pEnd), bLen / h)), rEnd, 'arc');
      sb.addPoint(`Prava visina h i poluprečnik R iz bočnog brida b = ${bLen} mm`, `Označi Ro (R = ${G.fmt(R)} mm)`, `Dobijeni poluprečnik opisane kružnice osnove R = ${G.fmt(R)} mm.`, rEnd, 'Ro');

      let uF = G.cross3(pl.eq.n, { x: 0, y: 1, z: 0 });
      uF = G.len3(uF) > 1e-5 ? G.norm3(uF) : { x: 1, y: 0, z: 0 };
      const vF = G.norm3(G.cross3(pl.eq.n, uF));
      const halfSec = Math.PI / nSides;
      const base = [];
      for (let i = 0; i < nSides; i++) {
        const ang = -halfSec + i * (2 * Math.PI / nSides);
        base.push(G.add3(S, G.add3(G.scale3(vF, R * Math.cos(ang)), G.scale3(uF, R * Math.sin(ang)))));
      }
      const bNames = [...ALPHA].slice(0, nSides);

      const oDir = M.chooseObaranjeDir(monge, S, pl.traces);
      const rabS = M.emitObaranjePoint(sb, monge, 'Obaranje (S) i traga (eF) za AB ∥ Π2', 'S', S, pl.traces, oDir);
      const obEF = M.emitObaranjeTraceF(sb, monge, 'Obaranje (S) i traga (eF) za AB ∥ Π2', pl.E, pl.eq, pl.traces, oDir);
      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, pl.traces.hA, pl.traces.hB, oDir));

      sb.addCircle('Prava veličina osnove u (E)', `Opiši kružnicu oko (S) poluprečnika R = ${G.fmt(R)} mm`, `Prenesi šestarom poluprečnik R = |S'Ro| = ${G.fmt(R)} mm u oboreno središte (S) i opiši kružnicu.`, rabS.pTrue, R, 'circle', '', {
        measure: { a: tlH.pStart, b: rEnd, label: `UZMI R=${G.fmt(R)} mm`, tool: 'compass', to: rabBase[0].pTrue, destA: rabS.pTrue, destB: rabBase[0].pTrue }
      });
      const uPar = obEF ? obEF.uDir : G.norm2(G.sub2(rabBase[1].pTrue, rabBase[0].pTrue));
      sb.addLine('Prava veličina osnove u (E)', 'Smjer kroz (S) ∥ (eF) za orijentaciju AB ∥ Π2', `Pošto je brid AB ∥ Π2, u oborenoj ravnini je (A)(B) ∥ (eF) (a prečnik kroz (S) ∥ (eF) daje smjer stranice!).`, G.sub2(rabS.pTrue, G.scale2(uPar, R)), G.add2(rabS.pTrue, G.scale2(uPar, R)), 'construction', '', {
        tool: 'ruler', parallel: obEF ? { a: obEF.pA, b: obEF.pB, label: '∥ (eF)' } : undefined
      });
      const aTrue = G.dist2(rabBase[0].pTrue, rabBase[1].pTrue);
      for (let i = 0; i < nSides; i++) {
        sb.addPoint('Prava veličina osnove u (E)', `Označi oboreni vrh (${bNames[i]})`, i === 0 ? `Početni vrh na kružnici tako da je (${bNames[0]})(${bNames[1]}) ∥ (eF).` : `Šestarom na kružnici odmjeri a = ${G.fmt(aTrue)} mm od (${bNames[i - 1]}) → (${bNames[i]}).`, rabBase[i].pTrue, `(${bNames[i]})`, 'point', i > 0 ? {
          measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `a=${G.fmt(aTrue)} mm`, tool: 'compass', to: rabBase[i].pTrue, destA: rabBase[i - 1].pTrue, destB: rabBase[i].pTrue }
        } : null);
      }

      return finishPolyhedron(sb, monge, {
        title: `Piramida 1 (${nSides}-str., osa SV, b=${bLen}, AB∥Π2) — R=${G.fmt(R)} mm`,
        traces: pl.traces, oDir, base3D: base, baseNames: bNames,
        faces: makePyramidFaces(nSides), extraApex: V, apexName: 'V'
      });
    }

    // ==================== 24. PIRAMIDA 2: 6-str. u E, vrh V, rogalj u Π1 ====================
    if (vType === 'pyramid_plane_E_V_corner_H') {
      const E = parsed.planeE, V = pts.V, nSides = parsed.nSides || 6;
      const eq = M.planeEqFromE(E);
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Zadani vrh V', 'V', V, true);

      const S = M.emitFootPerpOnPlane(sb, monge, 'Središte osnove S = prodor okomice iz V kroz E', 'V', V, eq, traces, 'S');
      const trH = M.traceLine3(eq.n, eq.d, 'H');
      const A = M.footOnLine3(S, trH.p0, G.add3(trH.p0, trH.u));
      const vecSA = G.sub3(A, S);
      const R = G.len3(vecSA);
      const e1 = G.norm3(vecSA);
      const e2 = G.norm3(G.cross3(eq.n, e1));
      const base = [];
      for (let i = 0; i < nSides; i++) {
        const ang = (2 * Math.PI * i) / nSides;
        base.push(G.add3(S, G.add3(G.scale3(e1, R * Math.cos(ang)), G.scale3(e2, R * Math.sin(ang)))));
      }
      const bNames = [...ALPHA].slice(0, nSides);

      const oDir = M.chooseObaranjeDir(monge, S, traces);
      const rabS = M.emitObaranjePoint(sb, monge, 'Obaranje središta (S) i rogalj (A) na eH\'', 'S', S, traces, oDir);
      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, traces.hA, traces.hB, oDir));

      sb.addPoint('Prava veličina osnove u (E)', `Rogalj (A) na tragu eH' (podnožje okomice iz (S))`, `Jedan rogalj baze leži u Π1 (dodiruje trag eH') — to je tačka (A) ≡ A' na podnožju okomice iz (S) na eH', pa je poluprečnik R = |(S)(A)| = ${G.fmt(R)} mm!`, rabBase[0].pTrue, '(A)');
      sb.addCircle('Prava veličina osnove u (E)', `Opisana kružnica oko (S) kroz (A) (R = ${G.fmt(R)} mm)`, `Zabodi šestar u (S), otvori do (A) na eH' i opiši kružnicu šestougla.`, rabS.pTrue, R, 'circle');
      const aTrue = G.dist2(rabBase[0].pTrue, rabBase[1].pTrue);
      for (let i = 1; i < nSides; i++) {
        sb.addPoint('Prava veličina osnove u (E)', `Šestarom odmjeri stranicu a = ${G.fmt(aTrue)} mm → (${bNames[i]})`, `Za pravilni šestougao je a = R = ${G.fmt(aTrue)} mm: odmjeri šestarom od (${bNames[i - 1]}) po kružnici → (${bNames[i]}).`, rabBase[i].pTrue, `(${bNames[i]})`, 'point', {
          measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `a=${G.fmt(aTrue)} mm`, tool: 'compass', to: rabBase[i].pTrue, destA: rabBase[i - 1].pTrue, destB: rabBase[i].pTrue }
        });
      }

      return finishPolyhedron(sb, monge, {
        title: `Piramida 2 (${nSides}-str. u E, vrh V, rogalj u Π1) — R=${G.fmt(R)} mm`,
        traces, oDir, base3D: base, baseNames: bNames,
        faces: makePyramidFaces(nSides), extraApex: V, apexName: 'V'
      });
    }

    // ==================== 25. OKTAEDAR 1: Osa MN, rogalj osnog presjeka A ====================
    if (vType === 'octahedron_axis_MN_corner_A') {
      const Mpt = pts.M, Npt = pts.N, A = pts.A;
      sb.addMongePoint('Zadana osa MN i rogalj A', 'M', Mpt, true);
      sb.addMongePoint('Zadana osa MN i rogalj A', 'N', Npt, true);
      sb.addMongePoint('Zadana osa MN i rogalj A', 'A', A, true);

      sb.addLine('Zadana osa MN i rogalj A', "Spoji 1. projekciju ose p' (M'N')", `Prva projekcija ose oktaedra.`, monge.H(Mpt), monge.H(Npt), 'construction', "p'", { tool: 'ruler' });
      sb.addLine('Zadana osa MN i rogalj A', "Spoji 2. projekciju ose p'' (M''N'')", `Druga projekcija ose oktaedra.`, monge.F(Mpt), monge.F(Npt), 'construction', "p''", { tool: 'ruler' });

      const uAx = G.norm3(G.sub3(Npt, Mpt));
      const pl = M.emitPlanePerpToLine(sb, monge, 'Ravnina osnog presjeka E ⊥ MN kroz A', 'MN', A, G.add3(A, uAx), 'E', { skipAxis: true, sLbl: 'A', vLbl: 'N' });
      const S = M.emitLinePlaneIntersection(sb, monge, 'Središte oktaedra S = MN ∩ E', 'p', Mpt, Npt, pl.eq, pl.traces, 'S');

      const vecSA = G.sub3(A, S);
      const R = G.len3(vecSA);
      const e1 = G.norm3(vecSA);
      const e2 = G.norm3(G.cross3(uAx, e1));
      const B = G.add3(S, G.scale3(e2, R));
      const C = G.add3(S, G.scale3(e1, -R));
      const D = G.add3(S, G.scale3(e2, -R));
      const base = [A, B, C, D];

      const oDir = M.chooseObaranjeDir(monge, S, pl.traces);
      const rabS = M.emitObaranjePoint(sb, monge, 'Obaranje kvadrata osnog presjeka u (E)', 'S', S, pl.traces, oDir);
      const rabA = M.emitObaranjePoint(sb, monge, 'Obaranje kvadrata osnog presjeka u (E)', 'A', A, pl.traces, oDir);
      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, pl.traces.hA, pl.traces.hB, oDir));

      sb.addCircle('Prava veličina osnog presjeka u (E)', `Opisana kružnica oko (S) kroz (A) (R = ${G.fmt(R)} mm)`, `Zabodi šestar u (S), otvori do (A) — poludijagonala oktaedra je R = ${G.fmt(R)} mm.`, rabS.pTrue, R, 'circle');
      sb.addLine('Prava veličina osnog presjeka u (E)', 'Dijagonala (A)–(C) kroz (S)', `Produži (A)(S) do suprotnog presjeka sa kružnicom → vrh (C).`, rabBase[0].pTrue, rabBase[2].pTrue, 'construction', '', { tool: 'ruler' });
      sb.addPoint('Prava veličina osnog presjeka u (E)', 'Označi oboreni vrh (C)', `Suprotni vrh kvadrata osnog presjeka.`, rabBase[2].pTrue, '(C)');
      sb.addLine('Prava veličina osnog presjeka u (E)', 'Dijagonala (B)–(D) ⊥ (A)(C) kroz (S)', `Postavi trokut pod 90° na (A)(C) kroz (S) — presjeci sa kružnicom daju (B) i (D)!`, rabBase[1].pTrue, rabBase[3].pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabS.pTrue, a: rabBase[0].pTrue, b: rabBase[2].pTrue, label: '⊥ (A)(C)' }
      });
      sb.addPoint('Prava veličina osnog presjeka u (E)', 'Označi oboreni vrh (B)', `Vrh kvadrata na okomitoj dijagonali.`, rabBase[1].pTrue, '(B)');
      sb.addPoint('Prava veličina osnog presjeka u (E)', 'Označi oboreni vrh (D)', `Suprotni vrh kvadrata na okomitoj dijagonali.`, rabBase[3].pTrue, '(D)');

      // Construct poles E and F explicitly at true length R along axis MN on both sides of S!
      const V1 = M.emitMarkLengthOnRay(sb, monge, `Vrhovi oktaedra E i F na osi MN (d = R = ${G.fmt(R)} mm od S)`, 'S', 'N', S, G.add3(S, G.scale3(uAx, 40)), R, 'E', {
        skipRays: true, measureSrc: { a: rabS.pTrue, b: rabA.pTrue, label: `UZMI R=${G.fmt(R)} mm`, tool: 'compass' }
      });
      const V2 = M.emitMarkLengthOnRay(sb, monge, `Vrhovi oktaedra E i F na osi MN (d = R = ${G.fmt(R)} mm od S)`, 'S', 'M', S, G.add3(S, G.scale3(uAx, -40)), R, 'F', {
        skipRays: true, measureSrc: { a: rabS.pTrue, b: rabA.pTrue, label: `UZMI R=${G.fmt(R)} mm`, tool: 'compass' }
      });

      const faces = [
        [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4],
        [0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 0, 5]
      ];

      return finishPolyhedron(sb, monge, {
        title: `Oktaedar 1 (osa MN, rogalj A) — a=${G.fmt(R * Math.SQRT2)} mm`,
        traces: pl.traces, oDir, base3D: base, baseNames: ['A', 'B', 'C', 'D'],
        top3D: [V1, V2], topNames: ['E', 'F'], faces, isOcta: true,
        knownBaseIdx: [0], knownTopIdx: [0, 1]
      });
    }

    throw new Error(`Nepoznata PDF varijanta: ${vType}`);
  }

  return { solve };
})();
