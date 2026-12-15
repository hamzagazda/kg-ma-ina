/* ==========================================================================
   transformacija.js — Oblast 4: Transformacija i rotacija geometrijskih tijela
   Strogo: 1 korak = 1 linija / 1 tačka / 1 luk šestara.
   Pokriva:
     - Dvije transformacije heksaedra (4.1), zarubljene piramide (4.3),
       oktaedra (4.4), prizme i piramide (pravac s ili ravni kroz M, N, P).
     - Rotacija piramide (4.7) i prizme/heksaedra (4.5) oko frontale f.
   ========================================================================== */

window.KGSolverTransformacija = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;

  // Build 3D solid (vertices, names, faces) from parsed points — vidi solids.js
  function buildSolid3D(parsed) {
    return window.KGSolids.build(parsed);
  }

  // Helper: draw polyhedron edges one-by-one (1 step = 1 edge)
  function emitPolyhedronEdges(sb, phase, projPts, names, suffix, edges) {
    // Draw visible edges first, then hidden dashed edges
    const sorted = [...edges].sort((e1, e2) => (e2.visible ? 1 : 0) - (e1.visible ? 1 : 0));
    sorted.forEach(e => {
      const p1 = projPts[e.a];
      const p2 = projPts[e.b];
      if (G.dist2(p1, p2) < 0.25) return; // coinciding points in this projection
      const n1 = `${names[e.a]}${suffix}`;
      const n2 = `${names[e.b]}${suffix}`;
      sb.addLine(
        phase,
        `${e.visible ? 'Vidljivi' : 'Nevidljivi'} brid ${n1}–${n2}`,
        e.visible
          ? `Spoji ${n1} i ${n2} punom debelom linijom (vidljiv brid u ovoj projekciji).`
          : `Spoji ${n1} i ${n2} isprekidanom linijom (zaklonjen brid u ovoj projekciji).`,
        p1, p2,
        e.visible ? 'visible' : 'hidden'
      );
    });
  }

  // Helper: custom point label from Wizard (falls back to default key)
  function lbl(parsed, key) {
    return (parsed.labels && parsed.labels[key] && String(parsed.labels[key]).trim()) || key;
  }

  // ========================================================================
  // SOLVER 1: JEDNA ILI DVIJE TRANSFORMACIJE (R ⊥ F, Q ⊥ R)
  // ========================================================================
  function solveDoubleTransformation(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const solid = buildSolid3D(parsed);
    const { names, verts, faces } = solid;
    const isSingle = parsed.type === 'single_transformation';
    const lM = lbl(parsed, 'M');
    const lN = lbl(parsed, 'N');
    const lP = lbl(parsed, 'P');

    // 1. Ose
    sb.addMongeAxes(135, 110, 125, 115);

    // 2. Prva i druga projekcija tijela (1 po 1 tačka i linija)
    const ptsH = verts.map(v => monge.H(v));
    const ptsF = verts.map(v => monge.F(v));

    verts.forEach((v, i) => {
      sb.addMongePoint('1. i 2. projekcija', names[i], v, true);
    });

    const edgesH = G.computeEdgeVisibility(verts, faces, { x: 0, y: 0, z: 1 });
    emitPolyhedronEdges(sb, '1. projekcija (H)', ptsH, names, "'", edgesH);

    const edgesF = G.computeEdgeVisibility(verts, faces, { x: 0, y: 1, z: 0 });
    emitPolyhedronEdges(sb, '2. projekcija (F)', ptsF, names, "''", edgesF);

    // 3. Određivanje ose transformacije 2x3 (R ⊥ F)
    const M = parsed.points.M;
    const N = parsed.points.N || null;
    const P = parsed.points.P || null;

    sb.addMongePoint('Ravan transformacije R⊥F', lM, M, true);
    if (N && (!isSingle || parsed.mode === 'planes_MN')) {
      sb.addMongePoint('Ravan transformacije R⊥F', lN, N, true);
    }

    let axis23A, axis23B, sDirH, sDirF;

    if ((parsed.mode === 'planes_MNP' && P) || (isSingle && parsed.mode === 'planes_MN' && N)) {
      const Mf = monge.F(M);
      const Nf = monge.F(N);
      if (G.dist2(Mf, Nf) < 1e-3) {
        throw new Error(`Druge projekcije ${lM}'' i ${lN}'' se poklapaju — osa 2×3 nije definisana.`);
      }
      const ext = G.extendSeg2(Mf, Nf, 25, 25);
      axis23A = ext[0];
      axis23B = ext[1];
      sb.addLine(
        'Ravan transformacije R⊥F',
        `Povuci osu 2×3 kroz ${lM}'' i ${lN}''`,
        `Spoji tačke ${lM}'' i ${lN}'' i produži — to je osa prve transformacije 2×3 (ravan R ⊥ F).`,
        axis23A, axis23B, 'axis', '2×3'
      );
    } else {
      const ang2 = G.deg2rad(parsed.xs2);
      sDirF = parsed.xs2Neg
        ? { x: -Math.cos(ang2), y: -Math.sin(ang2) }
        : { x: Math.cos(ang2), y: -Math.sin(ang2) };

      const Mf = monge.F(M);
      const s2End = G.add2(Mf, G.scale2(sDirF, 35));
      sb.addLine(
        'Pravac pogleda s',
        `Nacrtaj pravac s'' pod uglom ${parsed.xs2}° prema +x`,
        `Kroz ${lM}'' povuci pravac s'' pod uglom ${parsed.xs2}° iznad +x ose.`,
        Mf, s2End, 'trace', "s''"
      );

      if (!isSingle) {
        const ang1 = G.deg2rad(parsed.xs1);
        sDirH = parsed.xs1Neg
          ? { x: -Math.cos(ang1), y: Math.sin(ang1) }
          : { x: Math.cos(ang1), y: Math.sin(ang1) };
        const OrigH = monge.X(0);
        const s1End = G.add2(OrigH, G.scale2(sDirH, 40));
        sb.addLine(
          'Pravac pogleda s',
          `Nacrtaj pravac s' pod uglom ${parsed.xs1}° prema -x`,
          `Kroz O povuci pravac s' pod uglom ${parsed.xs1}° ispod -x ose.`,
          OrigH, s1End, 'trace', "s'"
        );
      }

      axis23A = G.sub2(Mf, G.scale2(sDirF, 18));
      axis23B = G.add2(Mf, G.scale2(sDirF, 115));
      sb.addLine(
        'Ravan transformacije R⊥F',
        `Povuci osu 2×3 kroz ${lM}'' paralelno sa s''`,
        `Kroz tačku ${lM}'' povuci osu prve transformacije 2×3 paralelno sa s'' (ravan R ⊥ F).`,
        axis23A, axis23B, 'axis', '2×3'
      );
    }

    // Determine normal direction from 2nd projection across 2x3 into 3rd projection
    const u23 = G.norm2(G.sub2(axis23B, axis23A));
    let n23 = G.perp2(u23);
    const centF = ptsF.reduce((acc, p) => G.add2(acc, p), G.p2(0, 0));
    centF.x /= ptsF.length; centF.y /= ptsF.length;
    const footCentF = G.footOnLine2(centF, axis23A, axis23B);
    if (G.dot2(G.sub2(centF, footCentF), n23) > 0) {
      n23 = G.scale2(n23, -1);
    }

    // 4. Treća projekcija (R)
    const pts3 = [];
    verts.forEach((v, i) => {
      const pF = ptsF[i];
      const pH = ptsH[i];
      const pX = monge.X(v.x);
      const foot = G.footOnLine2(pF, axis23A, axis23B);
      const yDist = v.y;
      const p3 = G.add2(foot, G.scale2(n23, yDist));
      pts3.push(p3);

      sb.addLine(
        '3. projekcija (R)',
        `Okomica iz ${names[i]}'' na osu 2×3`,
        `Postavi trokut pod 90° na osu 2×3 kroz ${names[i]}'' i povuci tanku liniju preko ose.`,
        pF, p3, 'construction', '',
        { tool: 'setsquare', perp: { at: foot, a: axis23A, b: axis23B, label: '⊥ 2×3' } }
      );
      sb.addPoint(
        '3. projekcija (R)',
        `Prenesi y(${names[i]}) = ${G.fmt(yDist)} mm šestarom → ${names[i]}'''`,
        `Uzmi šestarom udaljenost od x-ose do ${names[i]}' (y = ${G.fmt(yDist)} mm) iz 1. projekcije, zabodi na osu 2×3 i prenesi → ${names[i]}'''.`,
        p3, `${names[i]}'''`, 'point',
        { measure: { a: pX, b: pH, label: `UZMI y=${G.fmt(Math.abs(yDist))} mm`, tool: 'compass', to: p3, destA: foot, destB: p3 } }
      );
    });

    const viewDir3 = { x: -n23.x, y: 0, z: n23.y };
    const edges3 = G.computeEdgeVisibility(verts, faces, viewDir3);
    emitPolyhedronEdges(sb, '3. projekcija (R)', pts3, names, "'''", edges3);

    if (isSingle) {
      return {
        title: `${solid.title} — Jedna transformacija`,
        notes: solid.notes,
        monge,
        steps: sb.steps
      };
    }

    // 5. Određivanje ose 3×4 (Q ⊥ R)
    let axis34A, axis34B;
    if (parsed.mode === 'planes_MNP' && P) {
      sb.addMongePoint('Ravan transformacije Q⊥R', lP, P, true);
      const footN = G.footOnLine2(monge.F(N), axis23A, axis23B);
      const N3 = G.add2(footN, G.scale2(n23, N.y));
      sb.addLine('Ravan transformacije Q⊥R', `Okomica iz ${lN}'' na osu 2×3`, `Postavi trokut pod 90° na 2×3 kroz ${lN}'' i produži preko ose.`, monge.F(N), N3, 'construction', '', {
        tool: 'setsquare', perp: { at: footN, a: axis23A, b: axis23B, label: '⊥ 2×3' }
      });
      sb.addPoint('Ravan transformacije Q⊥R', `Prenesi y(${lN}) = ${G.fmt(N.y)} mm šestarom → ${lN}'''`, `Uzmi šestarom y(${lN}) = ${G.fmt(N.y)} mm iz 1. projekcije (od x-ose do ${lN}') i prenesi od 2×3 → ${lN}'''.`, N3, `${lN}'''`, 'point', Math.abs(N.y) > 0.3 ? {
        measure: { a: monge.X(N.x), b: monge.H(N), label: `UZMI y=${G.fmt(Math.abs(N.y))} mm`, tool: 'compass', to: N3, destA: footN, destB: N3 }
      } : null);

      const footP = G.footOnLine2(monge.F(P), axis23A, axis23B);
      const P3 = G.add2(footP, G.scale2(n23, P.y));
      sb.addLine('Ravan transformacije Q⊥R', `Okomica iz ${lP}'' na osu 2×3`, `Postavi trokut pod 90° na 2×3 kroz ${lP}'' i produži preko ose.`, monge.F(P), P3, 'construction', '', {
        tool: 'setsquare', perp: { at: footP, a: axis23A, b: axis23B, label: '⊥ 2×3' }
      });
      sb.addPoint('Ravan transformacije Q⊥R', `Prenesi y(${lP}) = ${G.fmt(P.y)} mm šestarom → ${lP}'''`, `Uzmi šestarom y(${lP}) = ${G.fmt(P.y)} mm iz 1. projekcije (od x-ose do ${lP}') i prenesi od 2×3 → ${lP}'''.`, P3, `${lP}'''`, 'point', Math.abs(P.y) > 0.3 ? {
        measure: { a: monge.X(P.x), b: monge.H(P), label: `UZMI y=${G.fmt(Math.abs(P.y))} mm`, tool: 'compass', to: P3, destA: footP, destB: P3 }
      } : null);

      if (G.dist2(N3, P3) < 1e-3) {
        throw new Error(`Treće projekcije ${lN}''' i ${lP}''' se poklapaju — osa 3×4 nije definisana.`);
      }
      const ext34 = G.extendSeg2(N3, P3, 25, 35);
      axis34A = ext34[0];
      axis34B = ext34[1];
      sb.addLine(
        'Ravan transformacije Q⊥R',
        `Povuci osu 3×4 kroz ${lN}''' i ${lP}'''`,
        `Spoji tačke ${lN}''' i ${lP}''' — to je osa druge transformacije 3×4 (ravan Q ⊥ R).`,
        axis34A, axis34B, 'axis', '3×4'
      );
    } else {
      const Mf = monge.F(M);
      const tM = Math.abs(sDirH.x) > 1e-4 ? (M.x / sDirH.x) : 0;
      const yS_at_M = tM * sDirH.y;
      const M3 = G.add2(G.footOnLine2(Mf, axis23A, axis23B), G.scale2(n23, yS_at_M));

      // Second point on s shifted along sDirF by 40mm (works even when M.x = 0 or sDirF.x = 0!)
      let S03;
      if (Math.abs(M.x) > 1 && Math.abs(sDirF.x) > 1e-4) {
        const t0 = -M.x / sDirF.x;
        const S0f = G.add2(Mf, G.scale2(sDirF, t0));
        S03 = G.footOnLine2(S0f, axis23A, axis23B);
      } else {
        const S1f = G.add2(Mf, G.scale2(sDirF, 40));
        const dx1 = S1f.x - monge.x0;
        const y1 = Math.abs(sDirH.x) > 1e-4 ? (dx1 / sDirH.x) * sDirH.y : 40 * sDirH.y;
        S03 = G.add2(G.footOnLine2(S1f, axis23A, axis23B), G.scale2(n23, y1));
      }

      const Nf = monge.F(N);
      const footM23 = G.footOnLine2(Mf, axis23A, axis23B);
      const footN23 = G.footOnLine2(Nf, axis23A, axis23B);
      const mSonH = { x: monge.x0 + M.x, y: monge.y0 + yS_at_M };
      sb.addLine(
        'Ravan transformacije Q⊥R',
        `Okomica iz ${lM}'' na osu 2×3 → ${lM}'''`,
        `Iz ${lM}'' postavi trokut pod 90° na 2×3 i šestarom prenesi udaljenost od x-ose do s' (${G.fmt(Math.abs(yS_at_M))} mm) → ${lM}'''.`,
        Mf, M3, 'construction', '',
        { tool: 'setsquare', perp: { at: footM23, a: axis23A, b: axis23B, label: '⊥ 2×3' } }
      );
      sb.addPoint('Ravan transformacije Q⊥R', `Prenesi y(s') = ${G.fmt(Math.abs(yS_at_M))} mm → ${lM}'''`, `Treća projekcija tačke ${lM} pravca s.`, M3, `${lM}'''`, 'point', Math.abs(yS_at_M) > 0.3 ? {
        measure: { a: monge.X(M.x), b: mSonH, label: `UZMI y=${G.fmt(Math.abs(yS_at_M))} mm`, tool: 'compass', to: M3, destA: footM23, destB: M3 }
      } : null);

      const N3 = G.add2(footN23, G.scale2(n23, N.y));
      sb.addLine(
        'Ravan transformacije Q⊥R',
        `Okomica iz ${lN}'' na osu 2×3 → ${lN}'''`,
        `Iz ${lN}'' postavi trokut pod 90° na 2×3 i produži preko ose.`,
        Nf, N3, 'construction', '',
        { tool: 'setsquare', perp: { at: footN23, a: axis23A, b: axis23B, label: '⊥ 2×3' } }
      );
      sb.addPoint('Ravan transformacije Q⊥R', `Prenesi y(${lN}) = ${G.fmt(N.y)} mm šestarom → ${lN}'''`, `Uzmi šestarom y(${lN}) iz 1. projekcije (od x-ose do ${lN}') i nanesi od 2×3 → ${lN}'''.`, N3, `${lN}'''`, 'point', Math.abs(N.y) > 0.3 ? {
        measure: { a: monge.X(N.x), b: monge.H(N), label: `UZMI y=${G.fmt(Math.abs(N.y))} mm`, tool: 'compass', to: N3, destA: footN23, destB: N3 }
      } : null);

      sb.addLine(
        'Ravan transformacije Q⊥R',
        `Spoji ${lM}''' sa presjekom na 2×3 -> pravac s'''`,
        `Pravac s''' predstavlja pravu veličinu i pravac pogleda u 3. projekciji.`,
        M3, S03, 'trace', "s'''", { tool: 'ruler' }
      );

      const s3Dir = G.norm2(G.sub2(S03, M3));
      const ax34Dir = G.perp2(s3Dir);
      axis34A = G.sub2(N3, G.scale2(ax34Dir, 25));
      axis34B = G.add2(N3, G.scale2(ax34Dir, 95));
      sb.addLine(
        'Ravan transformacije Q⊥R',
        `Povuci osu 3×4 kroz ${lN}''' okomito na s'''`,
        `Postavi trokut pod 90° na s''' i kroz ${lN}''' povuci osu druge transformacije 3×4 (ravan Q ⊥ R).`,
        axis34A, axis34B, 'axis', '3×4',
        { tool: 'setsquare', perp: { at: G.footOnLine2(N3, M3, S03), a: M3, b: S03, label: "⊥ s'''" } }
      );
    }

    // Normal direction from 3rd projection across 3x4 into 4th projection
    const u34 = G.norm2(G.sub2(axis34B, axis34A));
    let n34 = G.perp2(u34);
    const cent3 = pts3.reduce((acc, p) => G.add2(acc, p), G.p2(0, 0));
    cent3.x /= pts3.length; cent3.y /= pts3.length;
    const footCent3 = G.footOnLine2(cent3, axis34A, axis34B);
    if (G.dot2(G.sub2(cent3, footCent3), n34) > 0) {
      n34 = G.scale2(n34, -1);
    }

    // 6. Četvrta projekcija (Q): okomice iz 3. projekcije na 3×4 + prenos udaljenosti iz 2. projekcije od ose 2×3
    const pts4 = [];
    verts.forEach((v, i) => {
      const pF = ptsF[i];
      const foot23 = G.footOnLine2(pF, axis23A, axis23B);
      const distFrom23 = G.dot2(G.sub2(pF, foot23), G.scale2(n23, -1));
      const p3 = pts3[i];
      const foot34 = G.footOnLine2(p3, axis34A, axis34B);
      const p4 = G.add2(foot34, G.scale2(n34, distFrom23));
      pts4.push(p4);

      sb.addLine(
        '4. projekcija (Q)',
        `Okomica iz ${names[i]}''' na osu 3×4`,
        `Postavi trokut pod 90° na osu 3×4 kroz ${names[i]}''' i povuci tanku liniju preko ose.`,
        p3, p4, 'construction', '',
        { tool: 'setsquare', perp: { at: foot34, a: axis34A, b: axis34B, label: '⊥ 3×4' } }
      );
      sb.addPoint(
        '4. projekcija (Q)',
        `Prenesi udaljenost od 2×3 do ${names[i]}'' (${G.fmt(Math.abs(distFrom23))} mm) → ${names[i]}ᴵⱽ`,
        `Uzmi šestarom udaljenost od ose 2×3 do ${names[i]}'' (${G.fmt(Math.abs(distFrom23))} mm), zabodi na osu 3×4 i prenesi → ${names[i]}ᴵⱽ.`,
        p4, `${names[i]}ᴵⱽ`, 'point',
        { measure: { a: foot23, b: pF, label: `UZMI d=${G.fmt(Math.abs(distFrom23))} mm`, tool: 'compass', to: p4, destA: foot34, destB: p4 } }
      );
    });

    // Exact 3D viewing direction for 4th projection:
    // The 3rd projection plane R is spanned by:
    //   e1 (along u23 in 3D F-plane): (u23.x, 0, -u23.y)
    //   e2 (along n23 in 3D -> +y direction): (0, 1, 0)
    // Vector n34 in R-plane has components (dot(n34, u23), dot(n34, n23)) along (e1, e2)!
    const compE1 = G.dot2(n34, u23);
    const compE2 = G.dot2(n34, n23);
    const n34_3D = {
      x: compE1 * u23.x,
      y: compE2,
      z: compE1 * (-u23.y)
    };
    const viewDir4 = G.scale3(n34_3D, -1);
    const edges4 = G.computeEdgeVisibility(verts, faces, viewDir4);
    emitPolyhedronEdges(sb, '4. projekcija (Q)', pts4, names, "ᴵⱽ", edges4);

    return {
      title: `${solid.title} — Dvije transformacije`,
      notes: solid.notes,
      monge,
      steps: sb.steps
    };
  }

  // ========================================================================
  // SOLVER 2: ROTACIJA OKO FRONTALE f — Zadatak 4.7 (piramida) & 4.5 (prizma)
  // ========================================================================
  function solveRotationFrontala(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const solid = buildSolid3D(parsed);
    const { names, verts, faces } = solid;

    const M = parsed.points.M;
    const N = parsed.points.N;
    const lM = lbl(parsed, 'M');
    const lN = lbl(parsed, 'N');
    const axisAngleDeg = parsed.axisAngle;
    const rotAngleDeg = parsed.rotAngle;

    // 1. Ose
    sb.addMongeAxes(45, 195, 130, 110);

    // 2. Prva i druga projekcija tijela
    const ptsH = verts.map(v => monge.H(v));
    const ptsF = verts.map(v => monge.F(v));

    verts.forEach((v, i) => {
      sb.addMongePoint('1. i 2. projekcija', names[i], v, true);
    });

    const edgesH = G.computeEdgeVisibility(verts, faces, { x: 0, y: 0, z: 1 });
    emitPolyhedronEdges(sb, '1. projekcija (H)', ptsH, names, "'", edgesH);

    const edgesF = G.computeEdgeVisibility(verts, faces, { x: 0, y: 1, z: 0 });
    emitPolyhedronEdges(sb, '2. projekcija (F)', ptsF, names, "''", edgesF);

    // 3. Tačke M i N, te frontala f
    sb.addMongePoint('Osa rotacije (frontala f)', lM, M, true);
    sb.addMongePoint('Ravan transformacije', lN, N, true);

    const Mh = monge.H(M);
    const Mf = monge.F(M);
    const Nf = monge.F(N);

    // f' is parallel to x-axis through M'
    sb.addLine(
      'Osa rotacije (frontala f)',
      "Povuci prvu projekciju frontale f' kroz M'",
      `Pošto je f frontala, njena prva projekcija f' je paralelna sa x-osom kroz M' (y = ${G.fmt(M.y)} mm).`,
      { x: Mh.x - 45, y: Mh.y },
      { x: Mh.x + 55, y: Mh.y },
      'trace', "f'"
    );

    // f'' through M'' making angle axisAngleDeg with horizontal (-60° goes up-left from M'')
    // In UNTZ convention (see Vjezbe 4 page 24): -60° from -x goes up-left: (-cos60, -sin60) in SVG
    const aRad = G.deg2rad(Math.abs(axisAngleDeg));
    const fDir2D = axisAngleDeg < 0
      ? { x: -Math.cos(aRad), y: -Math.sin(aRad) }
      : { x: Math.cos(aRad), y: -Math.sin(aRad) };

    const f2End = G.add2(Mf, G.scale2(fDir2D, 115));
    sb.addLine(
      'Osa rotacije (frontala f)',
      `Povuci drugu projekciju frontale f'' pod uglom ${axisAngleDeg}°`,
      `Kroz M'' povuci pravac f'' pod uglom ${axisAngleDeg}° prema horizontalnici.`,
      Mf, f2End, 'trace', "f''"
    );

    // 4. Osa transformacije 2×3 kroz N'' okomito na f''
    let u23 = G.perp2(fDir2D);
    if (u23.x < 0) u23 = G.scale2(u23, -1); // go right-up from N''
    const axis23A = Nf;
    const axis23B = G.add2(Nf, G.scale2(u23, 145));
    sb.addLine(
      'Ravan transformacije 2×3',
      "Povuci osu 2×3 kroz N'' okomito na f''",
      `Kroz N'' povuci osu 2×3 okomito na frontalu f'' tako da osa rotacije f u 3. projekciji postane tačka M'''.`,
      axis23A, axis23B, 'axis', '2×3'
    );

    // Normal n23 pointing up-left (parallel to fDir2D)
    const n23 = fDir2D;

    // 5. Treća projekcija tijela (A'''..E''') i ose rotacije M'''
    const pts3 = [];
    verts.forEach((v, i) => {
      const pF = ptsF[i];
      const pH = ptsH[i];
      const pX = monge.X(v.x);
      const foot = G.footOnLine2(pF, axis23A, axis23B);
      const p3 = G.add2(foot, G.scale2(n23, v.y));
      pts3.push(p3);

      sb.addLine(
        '3. projekcija (prije rotacije)',
        `Okomica iz ${names[i]}'' na osu 2×3`,
        `Iz ${names[i]}'' postavi trokut pod 90° na 2×3 (paralelno sa f'') i produži preko ose.`,
        pF, p3, 'construction', '',
        { tool: 'setsquare', perp: { at: foot, a: axis23A, b: axis23B, label: '⊥ 2×3' } }
      );
      sb.addPoint(
        '3. projekcija (prije rotacije)',
        `Prenesi y(${names[i]}) = ${G.fmt(v.y)} mm šestarom → ${names[i]}'''`,
        `Uzmi šestarom y(${names[i]}) = ${G.fmt(v.y)} mm iz 1. projekcije (od x-ose do ${names[i]}') i nanesi od 2×3 → ${names[i]}'''.`,
        p3, `${names[i]}'''`, 'point',
        { measure: { a: pX, b: pH, label: `UZMI y=${G.fmt(Math.abs(v.y))} mm`, tool: 'compass', to: p3, destA: foot, destB: p3 } }
      );
    });

    const viewDir3 = { x: -n23.x, y: 0, z: n23.y };
    const edges3 = G.computeEdgeVisibility(verts, faces, viewDir3);
    emitPolyhedronEdges(sb, '3. projekcija (prije rotacije)', pts3, names, "'''", edges3);

    // Osa rotacije M''' u 3. projekciji
    const footM = G.footOnLine2(Mf, axis23A, axis23B);
    const M3 = G.add2(footM, G.scale2(n23, M.y));
    sb.addPoint(
      'Rotacija u 3. projekciji',
      `Prenesi y(M) = ${G.fmt(M.y)} mm šestarom → M''' (centar rotacije)`,
      `Uzmi šestarom y(M) = ${G.fmt(M.y)} mm iz 1. projekcije (od x-ose do M'), zabodi na 2×3 i prenesi duž produžetka f'' → M''' je centar rotacije.`,
      M3, "M'''", 'origin',
      Math.abs(M.y) > 0.3 ? { measure: { a: monge.X(M.x), b: Mh, label: `UZMI y=${G.fmt(Math.abs(M.y))} mm`, tool: 'compass', to: M3, destA: footM, destB: M3 } } : null
    );

    // 6. Rotacija svih tačaka oko M''' za ugao rotAngleDeg (u SVG je +ugao u smjeru kazaljke na satu,
    // a negativan ugao -135° u KG znači u smjeru kazaljke na satu = +135° u SVG!)
    const rotRadSVG = G.deg2rad(-rotAngleDeg);
    const pts3Rot = [];
    const vertsRot3D = [];

    // Also compute exact 3D rotated vertices around axis f (through M with direction fDir3D)
    const fDir3D = G.norm3({ x: fDir2D.x, y: 0, z: -fDir2D.y });
    // Rodrigues rotation around fDir3D; check sign to match SVG rotation!
    // In 3rd proj, e1 = (u23.x, 0, -u23.y), e2 = (0, 1, 0), axis = fDir3D = e1 × e2?
    // Let's compute exact 3D position directly from 3rd proj rotated point & unchanged F-coordinate along fDir!
    verts.forEach((v, i) => {
      const p3 = pts3[i];
      const p3r = G.rotate2(p3, M3, rotRadSVG);
      pts3Rot.push(p3r);
      const rComp = G.dist2(M3, p3);

      sb.addArc(
        'Rotacija u 3. projekciji',
        `Rotiraj ${names[i]}''' oko M''' za ${rotAngleDeg}°`,
        `Zabodi šestar u M''', otvori do ${names[i]}''' (r = ${G.fmt(rComp)} mm) i opiši luk za ugao ${rotAngleDeg}° -> dobijaš ${names[i]}r'''.`,
        M3, rComp, p3, p3r, 'arc'
      );
      sb.addPoint(
        'Rotacija u 3. projekciji',
        `Označi rotiranu tačku ${names[i]}r'''`,
        `Rotirana pozicija vrha ${names[i]} u 3. projekciji.`,
        p3r, `${names[i]}r'''`
      );
    });

    // Reconstruct exact 3D rotated coordinates from p3r and original F-projection along fDir
    const ptsFRot = [];
    const ptsHRot = [];
    verts.forEach((v, i) => {
      const pF = ptsF[i];
      const p3r = pts3Rot[i];
      // Back-project p3r perpendicular to 2x3 (along -n23) and intersect with line through pF parallel to 2x3 (along u23)
      const pFr = G.intersectLines2(p3r, G.add2(p3r, n23), pF, G.add2(pF, u23));
      ptsFRot.push(pFr);

      // New y-coordinate = signed distance of p3r from 2x3 along n23
      const foot3r = G.footOnLine2(p3r, axis23A, axis23B);
      const newY = G.dot2(G.sub2(p3r, foot3r), n23);
      const newX = pFr.x - monge.x0;
      const newZ = monge.y0 - pFr.y;
      const vRot = { x: newX, y: newY, z: newZ };
      vertsRot3D.push(vRot);
      ptsHRot.push(monge.H(vRot));
    });

    // Draw rotated 3rd projection edges (1 by 1)
    const edges3Rot = G.computeEdgeVisibility(vertsRot3D, faces, viewDir3);
    emitPolyhedronEdges(sb, 'Rotirana 3. projekcija', pts3Rot, names, "r'''", edges3Rot);

    // 7. Povratak u 2. projekciju (Ar''..Er'') — strogo 1 po 1 linija
    verts.forEach((v, i) => {
      const pF = ptsF[i];
      const p3r = pts3Rot[i];
      const pFr = ptsFRot[i];
      const foot3r = G.footOnLine2(p3r, axis23A, axis23B);

      sb.addLine(
        'Rotirana 2. projekcija (F)',
        `Povuci paralelu sa 2×3 iz ${names[i]}''`,
        `Prisloni lenjir uz osu 2×3, klizni do ${names[i]}'' i povuci tanku paralelu (putanja rotacije).`,
        pF, pFr, 'construction', '',
        { tool: 'ruler', parallel: { a: axis23A, b: axis23B, label: '∥ 2×3' } }
      );
      sb.addLine(
        'Rotirana 2. projekcija (F)',
        `Spusti okomicu iz ${names[i]}r''' na 2×3 do presjeka`,
        `Iz ${names[i]}r''' povuci okomicu pod 90° na 2×3 do presjeka sa paralelom iz ${names[i]}'' → ${names[i]}r''.`,
        p3r, pFr, 'construction', '',
        { tool: 'setsquare', perp: { at: foot3r, a: axis23A, b: axis23B, label: '⊥ 2×3' } }
      );
      sb.addPoint(
        'Rotirana 2. projekcija (F)',
        `Označi tačku ${names[i]}r''`,
        `Presjek paralele i okomice daje ${names[i]}r'' (x = ${G.fmt(vertsRot3D[i].x)}, z = ${G.fmt(vertsRot3D[i].z)} mm).`,
        pFr, `${names[i]}r''`
      );
    });

    const edgesFRot = G.computeEdgeVisibility(vertsRot3D, faces, { x: 0, y: 1, z: 0 });
    emitPolyhedronEdges(sb, 'Rotirana 2. projekcija (F)', ptsFRot, names, "r''", edgesFRot);

    // 8. Povratak u 1. projekciju (Ar'..Er') — spuštanje vertikala i prenos y sa 2×3
    verts.forEach((v, i) => {
      const pFr = ptsFRot[i];
      const pHr = ptsHRot[i];
      const p3r = pts3Rot[i];
      const foot3r = G.footOnLine2(p3r, axis23A, axis23B);
      const pXr = { x: pFr.x, y: monge.y0 };
      const newY = vertsRot3D[i].y;

      sb.addLine(
        'Rotirana 1. projekcija (H)',
        `Spusti vertikalu iz ${names[i]}r'' u 1. projekciju`,
        `Iz ${names[i]}r'' spusti okomicu na x-osu.`,
        pFr, pHr, 'construction', '',
        { tool: 'setsquare', perp: { at: pXr, a: { x: monge.x0 - 60, y: monge.y0 }, b: { x: monge.x0 + 60, y: monge.y0 }, label: '⊥ x' } }
      );
      sb.addPoint(
        'Rotirana 1. projekcija (H)',
        `Prenesi novo y = ${G.fmt(newY)} mm šestarom → ${names[i]}r'`,
        `Uzmi šestarom udaljenost od 2×3 do ${names[i]}r''' (${G.fmt(Math.abs(newY))} mm), zabodi na x-osu ispod ${names[i]}r'' i prenesi → ${names[i]}r'.`,
        pHr, `${names[i]}r'`, 'point',
        { measure: { a: foot3r, b: p3r, label: `UZMI y=${G.fmt(Math.abs(newY))} mm`, tool: 'compass', to: pHr, destA: pXr, destB: pHr } }
      );
    });

    const edgesHRot = G.computeEdgeVisibility(vertsRot3D, faces, { x: 0, y: 0, z: 1 });
    emitPolyhedronEdges(sb, 'Rotirana 1. projekcija (H)', ptsHRot, names, "r'", edgesHRot);

    return {
      title: `${solid.title} — Rotacija za ${rotAngleDeg}° oko frontale f`,
      notes: solid.notes,
      monge,
      steps: sb.steps,
      result3D: { names, verts: vertsRot3D }
    };
  }

  // ======================================================================
  // ROTACIJA OKO HORIZONTALE h  (dual rotacije oko frontale: uloge H i F su zamijenjene)
  //   h'' je paralelna sa x-osom kroz M'', h' zaklapa zadani ugao sa x-osom.
  //   Nova osa 1×3 je okomita na h' kroz N' => u 3. projekciji h postaje tačka M'''.
  // ======================================================================
  function solveRotationHorizontala(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const solid = buildSolid3D(parsed);
    const { names, verts, faces } = solid;

    const M = parsed.points.M;
    const N = parsed.points.N;
    const lM = lbl(parsed, 'M');
    const lN = lbl(parsed, 'N');
    const axisAngleDeg = parsed.axisAngle;
    const rotAngleDeg = parsed.rotAngle;

    sb.addMongeAxes(45, 195, 110, 130);

    const ptsH = verts.map(v => monge.H(v));
    const ptsF = verts.map(v => monge.F(v));
    verts.forEach((v, i) => sb.addMongePoint('1. i 2. projekcija', names[i], v, true));

    emitPolyhedronEdges(sb, '1. projekcija (H)', ptsH, names, "'", G.computeEdgeVisibility(verts, faces, { x: 0, y: 0, z: 1 }));
    emitPolyhedronEdges(sb, '2. projekcija (F)', ptsF, names, "''", G.computeEdgeVisibility(verts, faces, { x: 0, y: 1, z: 0 }));

    sb.addMongePoint('Osa rotacije (horizontala h)', lM, M, true);
    sb.addMongePoint('Ravan transformacije', lN, N, true);

    const Mh = monge.H(M);
    const Mf = monge.F(M);
    const Nh = monge.H(N);

    sb.addLine(
      'Osa rotacije (horizontala h)',
      "Povuci drugu projekciju horizontale h'' kroz M''",
      `Pošto je h horizontala, njena druga projekcija h'' je paralelna sa x-osom kroz M'' (z = ${G.fmt(M.z)} mm).`,
      { x: Mf.x - 45, y: Mf.y }, { x: Mf.x + 55, y: Mf.y }, 'trace', "h''"
    );

    // h' kroz M' pod uglom axisAngleDeg prema x-osi (dual smjera f'' kod frontale: ogledalo oko x-ose)
    const aRad = G.deg2rad(Math.abs(axisAngleDeg));
    const hDir2D = axisAngleDeg < 0
      ? { x: -Math.cos(aRad), y: Math.sin(aRad) }
      : { x: Math.cos(aRad), y: Math.sin(aRad) };
    const h1End = G.add2(Mh, G.scale2(hDir2D, 115));
    sb.addLine(
      'Osa rotacije (horizontala h)',
      `Povuci prvu projekciju horizontale h' pod uglom ${axisAngleDeg}°`,
      `Kroz M' povuci pravac h' pod uglom ${axisAngleDeg}° prema x-osi.`,
      Mh, h1End, 'trace', "h'"
    );

    // Osa 1×3 kroz N' okomito na h'
    let u13 = G.perp2(hDir2D);
    if (u13.x < 0) u13 = G.scale2(u13, -1);
    const axisA = Nh;
    const axisB = G.add2(Nh, G.scale2(u13, 145));
    sb.addLine(
      'Ravan transformacije 1×3',
      "Povuci osu 1×3 kroz N' okomito na h'",
      `Postavi trokut pod 90° na horizontalu h' i kroz N' povuci osu 1×3 tako da se h u 3. projekciji preslika u tačku M'''.`,
      axisA, axisB, 'axis', '1×3',
      { tool: 'setsquare', perp: { at: G.footOnLine2(Nh, Mh, h1End), a: Mh, b: h1End, label: "⊥ h'" } }
    );

    const n13 = hDir2D;   // smjer nanošenja visina z

    const pts3 = [];
    verts.forEach((v, i) => {
      const pH = ptsH[i];
      const pF = ptsF[i];
      const pX = monge.X(v.x);
      const foot = G.footOnLine2(pH, axisA, axisB);
      const p3 = G.add2(foot, G.scale2(n13, v.z));
      pts3.push(p3);
      sb.addLine(
        '3. projekcija (prije rotacije)',
        `Okomica iz ${names[i]}' na osu 1×3`,
        `Postavi trokut pod 90° na 1×3 kroz ${names[i]}' (paralelno sa h') i produži preko ose.`,
        pH, p3, 'construction', '',
        { tool: 'setsquare', perp: { at: foot, a: axisA, b: axisB, label: '⊥ 1×3' } }
      );
      sb.addPoint(
        '3. projekcija (prije rotacije)',
        `Prenesi z(${names[i]}) = ${G.fmt(v.z)} mm šestarom → ${names[i]}'''`,
        `Uzmi šestarom visinu z(${names[i]}) = ${G.fmt(v.z)} mm iz 2. projekcije (od x-ose do ${names[i]}''), zabodi na 1×3 i prenesi → ${names[i]}'''.`,
        p3, `${names[i]}'''`, 'point',
        Math.abs(v.z) > 0.3 ? { measure: { a: pX, b: pF, label: `UZMI z=${G.fmt(Math.abs(v.z))} mm`, tool: 'compass', to: p3, destA: foot, destB: p3 } } : null
      );
    });

    const viewDir3 = { x: -n13.x, y: -n13.y, z: 0 };
    emitPolyhedronEdges(sb, '3. projekcija (prije rotacije)', pts3, names, "'''", G.computeEdgeVisibility(verts, faces, viewDir3));

    const footM = G.footOnLine2(Mh, axisA, axisB);
    const M3 = G.add2(footM, G.scale2(n13, M.z));
    sb.addPoint(
      'Rotacija u 3. projekciji',
      `Prenesi z(M) = ${G.fmt(M.z)} mm šestarom → M''' (centar rotacije)`,
      `Uzmi šestarom z(M) = ${G.fmt(M.z)} mm iz 2. projekcije (od x-ose do M''), zabodi na 1×3 i prenesi duž produžetka h' → M''' je centar rotacije.`,
      M3, "M'''", 'origin',
      Math.abs(M.z) > 0.3 ? { measure: { a: monge.X(M.x), b: Mf, label: `UZMI z=${G.fmt(Math.abs(M.z))} mm`, tool: 'compass', to: M3, destA: footM, destB: M3 } } : null
    );

    // Dual rotacije oko frontale (ogledalo oko x-ose mijenja smjer okretanja)
    const rotRadSVG = G.deg2rad(rotAngleDeg);
    const pts3Rot = [];
    verts.forEach((v, i) => {
      const p3r = G.rotate2(pts3[i], M3, rotRadSVG);
      pts3Rot.push(p3r);
      const rComp = G.dist2(M3, pts3[i]);
      sb.addArc(
        'Rotacija u 3. projekciji',
        `Rotiraj ${names[i]}''' oko M''' za ${rotAngleDeg}°`,
        `Zabodi šestar u M''', otvori do ${names[i]}''' (r = ${G.fmt(rComp)} mm) i opiši luk za ugao ${rotAngleDeg}° -> dobijaš ${names[i]}r'''.`,
        M3, rComp, pts3[i], p3r, 'arc'
      );
      sb.addPoint(
        'Rotacija u 3. projekciji',
        `Označi rotiranu tačku ${names[i]}r'''`,
        `Rotirana pozicija vrha ${names[i]} u 3. projekciji.`,
        p3r, `${names[i]}r'''`
      );
    });

    const ptsHRot = [];
    const ptsFRot = [];
    const vertsRot3D = [];
    verts.forEach((v, i) => {
      const pH = ptsH[i];
      const p3r = pts3Rot[i];
      const pHr = G.intersectLines2(p3r, G.add2(p3r, n13), pH, G.add2(pH, u13));
      const foot3r = G.footOnLine2(p3r, axisA, axisB);
      const newZ = G.dot2(G.sub2(p3r, foot3r), n13);
      const vRot = { x: pHr.x - monge.x0, y: pHr.y - monge.y0, z: newZ };
      ptsHRot.push(pHr);
      vertsRot3D.push(vRot);
      ptsFRot.push(monge.F(vRot));
    });

    emitPolyhedronEdges(sb, 'Rotirana 3. projekcija', pts3Rot, names, "r'''", G.computeEdgeVisibility(vertsRot3D, faces, viewDir3));

    verts.forEach((v, i) => {
      const foot3r = G.footOnLine2(pts3Rot[i], axisA, axisB);
      sb.addLine(
        'Rotirana 1. projekcija (H)',
        `Povuci paralelu sa 1×3 iz ${names[i]}'`,
        `Prisloni lenjir uz 1×3, klizni do ${names[i]}' i povuci tanku paralelu (putanja rotacije oko h).`,
        ptsH[i], ptsHRot[i], 'construction', '',
        { tool: 'ruler', parallel: { a: axisA, b: axisB, label: '∥ 1×3' } }
      );
      sb.addLine(
        'Rotirana 1. projekcija (H)',
        `Spusti okomicu iz ${names[i]}r''' na 1×3 do presjeka`,
        `Iz ${names[i]}r''' postavi trokut pod 90° na 1×3 do presjeka sa paralelom iz ${names[i]}' → ${names[i]}r'.`,
        pts3Rot[i], ptsHRot[i], 'construction', '',
        { tool: 'setsquare', perp: { at: foot3r, a: axisA, b: axisB, label: '⊥ 1×3' } }
      );
      sb.addPoint(
        'Rotirana 1. projekcija (H)',
        `Označi tačku ${names[i]}r'`,
        `Rotirana prva projekcija vrha ${names[i]}: x = ${G.fmt(vertsRot3D[i].x)} mm, y = ${G.fmt(vertsRot3D[i].y)} mm.`,
        ptsHRot[i], `${names[i]}r'`
      );
    });
    emitPolyhedronEdges(sb, 'Rotirana 1. projekcija (H)', ptsHRot, names, "r'", G.computeEdgeVisibility(vertsRot3D, faces, { x: 0, y: 0, z: 1 }));

    verts.forEach((v, i) => {
      const foot3r = G.footOnLine2(pts3Rot[i], axisA, axisB);
      const pXr = { x: ptsHRot[i].x, y: monge.y0 };
      const newZ = vertsRot3D[i].z;
      sb.addLine(
        'Rotirana 2. projekcija (F)',
        `Podigni vertikalu iz ${names[i]}r' u 2. projekciju`,
        `Iz ${names[i]}r' podigni okomicu (⊥ x) u 2. projekciju.`,
        ptsHRot[i], ptsFRot[i], 'construction', '',
        { tool: 'setsquare', perp: { at: pXr, a: { x: monge.x0 - 60, y: monge.y0 }, b: { x: monge.x0 + 60, y: monge.y0 }, label: '⊥ x' } }
      );
      sb.addPoint(
        'Rotirana 2. projekcija (F)',
        `Prenesi novo z = ${G.fmt(newZ)} mm šestarom → ${names[i]}r''`,
        `Uzmi šestarom udaljenost od 1×3 do ${names[i]}r''' (${G.fmt(Math.abs(newZ))} mm), zabodi na x-osu iznad ${names[i]}r' i prenesi → ${names[i]}r''.`,
        ptsFRot[i], `${names[i]}r''`, 'point',
        Math.abs(newZ) > 0.3 ? { measure: { a: foot3r, b: pts3Rot[i], label: `UZMI z=${G.fmt(Math.abs(newZ))} mm`, tool: 'compass', to: ptsFRot[i], destA: pXr, destB: ptsFRot[i] } } : null
      );
    });
    emitPolyhedronEdges(sb, 'Rotirana 2. projekcija (F)', ptsFRot, names, "r''", G.computeEdgeVisibility(vertsRot3D, faces, { x: 0, y: 1, z: 0 }));

    const notes = (solid.notes || []).concat([{
      level: 'warn',
      text: 'Rotacija oko horizontale h: smjer ugla (predznak) i ugla h\' je izveden kao dual rotacije oko frontale — provjeri sa službenim rješenjem.'
    }]);
    return {
      title: `${solid.title} — Rotacija za ${rotAngleDeg}° oko horizontale h`,
      notes,
      monge,
      steps: sb.steps,
      result3D: { names, verts: vertsRot3D }
    };
  }

  function solve(parsed) {
    if (parsed.type === 'rotation_frontala') return solveRotationFrontala(parsed);
    if (parsed.type === 'rotation_horizontala') return solveRotationHorizontala(parsed);
    return solveDoubleTransformation(parsed);
  }

  return {
    solve,
    solveDoubleTransformation,
    solveRotationFrontala,
    solveRotationHorizontala
  };
})();
