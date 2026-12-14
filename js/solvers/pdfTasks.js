/* ==========================================================================
   pdfTasks.js — Opšti geometrijski solveri za svih 30 zadataka iz RGGF/UNTZ
   zbirke (Ortogonalna projekcija oblog i rogljastog tijela, Mr. Sakić Noris).
   Koristi tačnu 3D analitičku geometriju + strogo 1 korak = 1 potez + grafičke
   vodiče (šestar, lenjir, trokut, prenos dužine).
   ========================================================================== */

window.KGSolverPDF = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const P = window.KGSolverProjiciranje;
  const ALPHA = 'ABCDEFGHIJKLMN';

  // ---- 3D Plane & Line Analytic Helpers ----
  function planeEqFromE(E) {
    const invX = (E.ex !== null && isFinite(E.ex) && Math.abs(E.ex) > 1e-6) ? 1 / E.ex : 0;
    const invY = (E.ey !== null && isFinite(E.ey) && Math.abs(E.ey) > 1e-6) ? 1 / E.ey : 0;
    const invZ = (E.ez !== null && isFinite(E.ez) && Math.abs(E.ez) > 1e-6) ? 1 / E.ez : 0;
    const g = { x: invX, y: invY, z: invZ };
    const gl = G.len3(g);
    const n = G.scale3(g, 1 / gl);
    const d = 1 / gl; // dot(n, X) = d
    return { n, d };
  }

  function planeEFromNormalPoint(nRaw, pt) {
    const n = G.norm3(nRaw);
    const d = G.dot3(n, pt);
    if (Math.abs(d) < 1e-5) {
      return { ex: Infinity, ey: Infinity, ez: Infinity, n, d: 0, throughOrigin: true };
    }
    return {
      ex: Math.abs(n.x) > 1e-5 ? d / n.x : Infinity,
      ey: Math.abs(n.y) > 1e-5 ? d / n.y : Infinity,
      ez: Math.abs(n.z) > 1e-5 ? d / n.z : Infinity,
      n, d
    };
  }

  function footOnPlane(pt, nRaw, d) {
    const n = G.norm3(nRaw);
    const dist = G.dot3(n, pt) - d;
    return G.sub3(pt, G.scale3(n, dist));
  }

  function footOnLine3(pt, A, B) {
    const u = G.norm3(G.sub3(B, A));
    const t = G.dot3(G.sub3(pt, A), u);
    return G.add3(A, G.scale3(u, t));
  }

  function intersectLinePlane3(A, B, nRaw, d) {
    const n = G.norm3(nRaw);
    const dir = G.sub3(B, A);
    const denom = G.dot3(n, dir);
    if (Math.abs(denom) < 1e-6) throw new Error('Pravac je paralelan sa ravninom — nema presjeka.');
    const t = (d - G.dot3(n, A)) / denom;
    return G.add3(A, G.scale3(dir, t));
  }

  // Intersect sphere (center C, radius R) with 3D line (L0 + t * uDir), choosing root closest to preferPt (or larger x+y+z)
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

  // Trace line of plane (n, d) in Π1 (z=0) or Π2 (y=0)
  function traceLine3(n, d, which) {
    if (which === 'H') {
      // nx*x + ny*y = d, z = 0
      const den = n.x * n.x + n.y * n.y;
      if (den < 1e-6) return null;
      const p0 = { x: (d * n.x) / den, y: (d * n.y) / den, z: 0 };
      const u = G.norm3({ x: -n.y, y: n.x, z: 0 });
      return { p0, u };
    }
    // F: nx*x + nz*z = d, y = 0
    const den = n.x * n.x + n.z * n.z;
    if (den < 1e-6) return null;
    const p0 = { x: (d * n.x) / den, y: 0, z: (d * n.z) / den };
    const u = G.norm3({ x: -n.z, y: 0, z: n.x });
    return { p0, u };
  }

  // ---- Shared Emitter: Upright Cone or Cylinder from (S, V, r, nPl, planeE) ----
  function emitRevolutionSolid(sb, monge, isCyl, S, V, r, nPl, planeE) {
    const sH = monge.H(S), sF = monge.F(S);
    const vH = monge.H(V), vF = monge.F(V);
    const height = G.dist3(S, V);

    // Direction of major axes in H (⊥ nPl_xy) and F (⊥ nPl_xz)
    let uH = { x: -nPl.y, y: nPl.x };
    if (G.len2(uH) < 1e-5) uH = { x: 1, y: 0 };
    else uH = G.norm2(uH);
    const nH = G.perp2(uH);
    const rotH = G.rad2deg(Math.atan2(uH.y, uH.x));
    const aH = r;
    const bH = Math.max(0.2, r * Math.abs(nPl.z));

    const majH1 = G.add2(sH, G.scale2(uH, aH));
    const majH2 = G.sub2(sH, G.scale2(uH, aH));
    const minH1 = G.add2(sH, G.scale2(nH, bH));
    const minH2 = G.sub2(sH, G.scale2(nH, bH));

    sb.addLine('Elipsa osnove (1. projekcija H)', `Velika osa elipse u H (2a = ${G.fmt(2 * aH)} mm)`, `Kroz S' povuci pravac okomit na osu S'V' (paralelan sa eH') i nanesi poluprečnik r = ${G.fmt(aH)} mm sa obje strane.`, majH2, majH1, 'construction', '', {
      tool: 'setsquare', perp: { at: sH, a: sH, b: G.dist2(sH, vH) > 0.5 ? vH : G.add2(sH, nH), label: "⊥ S'V'" }
    });
    if (bH > 0.4) {
      sb.addLine('Elipsa osnove (1. projekcija H)', `Mala osa elipse u H (2b = ${G.fmt(2 * bH)} mm)`, `Duž ose S'V' nanesi skraćenu poluosu b = ${G.fmt(bH)} mm sa obje strane od S'.`, minH2, minH1, 'construction', '', { tool: 'ruler' });
      sb.addEllipse('Elipsa osnove (1. projekcija H)', `Nacrtaj elipsu donje osnove u 1. projekciji`, `Elipsa oko S' sa poluosama a = ${G.fmt(aH)} mm i b = ${G.fmt(bH)} mm.`, sH, aH, bH, rotH, 'visible');
    } else {
      sb.addLine('Elipsa osnove (1. projekcija H)', `Projekcija baze u H (duž 2r = ${G.fmt(2 * aH)} mm)`, `Osnova je okomita na H, pa se kružnica projicira u duž.`, majH2, majH1, 'visible', '', { tool: 'ruler' });
    }

    if (!isCyl) {
      if (G.dist2(sH, vH) > 0.3) sb.addLine('Konture u 1. projekciji (H)', `Osa S'V' (visina h = ${G.fmt(height)} mm)`, `Spoji središte osnove S' i vrh V'.`, sH, vH, 'axis', '', { tool: 'ruler' });
      sb.addPoint('Konture u 1. projekciji (H)', "Označi vrh V'", `Prva projekcija vrha stošca V'.`, vH, "V'");
      if (G.dist2(sH, vH) > 0.5) {
        P.ellipseTangents(sH, aH, bH, rotH, vH).forEach((tp, idx) => {
          sb.addLine('Konture u 1. projekciji (H)', `Konturna izvodnica ${idx + 1} iz V' na elipsu`, `Prisloni lenjir na vrh V' i povuci tangentu na elipsu osnove.`, vH, tp, 'visible', '', { tool: 'ruler' });
        });
      }
    } else {
      if (bH > 0.4) {
        sb.addEllipse('Gornja osnova i konture (H)', `Elipsa gornje osnove oko V'`, `Identična elipsa translirana u gornji centar V' (a = ${G.fmt(aH)}, b = ${G.fmt(bH)} mm).`, vH, aH, bH, rotH, 'visible');
      } else {
        sb.addLine('Gornja osnova i konture (H)', `Gornja osnova u H`, `Duž 2r oko V' paralelna sa donjom osnovom.`, G.sub2(vH, G.scale2(uH, aH)), G.add2(vH, G.scale2(uH, aH)), 'visible', '', { tool: 'ruler' });
      }
      if (G.dist2(sH, vH) > 0.5) {
        const [o1, o2] = P.ellipseParallelTangentOffsets(aH, bH, rotH, G.sub2(vH, sH));
        sb.addLine('Gornja osnova i konture (H)', 'Lijeva konturna izvodnica valjka u H', `Spoji krajeve elipsi paralelno sa osom S'V'.`, G.add2(sH, o1), G.add2(vH, o1), 'visible', '', {
          tool: 'ruler', parallel: { a: sH, b: vH, label: "∥ S'V'" }
        });
        sb.addLine('Gornja osnova i konture (H)', 'Desna konturna izvodnica valjka u H', `Spoji suprotne krajeve elipsi paralelno sa osom S'V'.`, G.add2(sH, o2), G.add2(vH, o2), 'visible', '', {
          tool: 'ruler', parallel: { a: sH, b: vH, label: "∥ S'V'" }
        });
      }
    }

    // 2nd projection (F): note SVG y is -z, so normal in F is (nPl.x, -nPl.z) => perpendicular is (nPl.z, nPl.x)
    let uF = { x: nPl.z, y: nPl.x };
    if (G.len2(uF) < 1e-5) uF = { x: 1, y: 0 };
    else uF = G.norm2(uF);
    const nF = G.perp2(uF);
    const rotF = G.rad2deg(Math.atan2(uF.y, uF.x));
    const aF = r;
    const bF = Math.max(0.2, r * Math.abs(nPl.y));

    const majF1 = G.add2(sF, G.scale2(uF, aF));
    const majF2 = G.sub2(sF, G.scale2(uF, aF));
    const minF1 = G.add2(sF, G.scale2(nF, bF));
    const minF2 = G.sub2(sF, G.scale2(nF, bF));

    sb.addLine('Elipsa osnove (2. projekcija F)', `Velika osa elipse u F (2a = ${G.fmt(2 * aF)} mm)`, `Kroz S'' povuci pravac okomit na osu S''V'' (paralelan sa eF'') i nanesi r = ${G.fmt(aF)} mm sa obje strane.`, majF2, majF1, 'construction', '', {
      tool: 'setsquare', perp: { at: sF, a: sF, b: G.dist2(sF, vF) > 0.5 ? vF : G.add2(sF, nF), label: "⊥ S''V''" }
    });
    if (bF > 0.4) {
      sb.addLine('Elipsa osnove (2. projekcija F)', `Mala osa elipse u F (2b = ${G.fmt(2 * bF)} mm)`, `Duž ose S''V'' nanesi skraćenu poluosu b = ${G.fmt(bF)} mm.`, minF2, minF1, 'construction', '', { tool: 'ruler' });
      sb.addEllipse('Elipsa osnove (2. projekcija F)', `Nacrtaj elipsu donje osnove u 2. projekciji`, `Elipsa oko S'' (a = ${G.fmt(aF)} mm, b = ${G.fmt(bF)} mm).`, sF, aF, bF, rotF, 'visible');
    } else {
      sb.addLine('Elipsa osnove (2. projekcija F)', `Projekcija baze u F (duž 2r = ${G.fmt(2 * aF)} mm)`, `Osnova je okomita na F, pa se kružnica projicira u duž.`, majF2, majF1, 'visible', '', { tool: 'ruler' });
    }

    if (!isCyl) {
      if (G.dist2(sF, vF) > 0.3) sb.addLine('Konture u 2. projekciji (F)', `Osa S''V''`, `Spoji središte S'' i vrh V''.`, sF, vF, 'axis', '', { tool: 'ruler' });
      sb.addPoint('Konture u 2. projekciji (F)', "Označi vrh V''", `Druga projekcija vrha stošca V''.`, vF, "V''");
      if (G.dist2(sF, vF) > 0.5) {
        P.ellipseTangents(sF, aF, bF, rotF, vF).forEach((tp, idx) => {
          sb.addLine('Konture u 2. projekciji (F)', `Konturna izvodnica ${idx + 1} iz V'' na elipsu`, `Povuci tangentu iz V'' na elipsu osnove.`, vF, tp, 'visible', '', { tool: 'ruler' });
        });
      }
    } else {
      if (bF > 0.4) {
        sb.addEllipse('Gornja osnova i konture (F)', `Elipsa gornje osnove oko V''`, `Translirana elipsa u gornji centar V''.`, vF, aF, bF, rotF, 'visible');
      } else {
        sb.addLine('Gornja osnova i konture (F)', `Gornja osnova u F`, `Duž 2r oko V''.`, G.sub2(vF, G.scale2(uF, aF)), G.add2(vF, G.scale2(uF, aF)), 'visible', '', { tool: 'ruler' });
      }
      if (G.dist2(sF, vF) > 0.5) {
        const [o1, o2] = P.ellipseParallelTangentOffsets(aF, bF, rotF, G.sub2(vF, sF));
        sb.addLine('Gornja osnova i konture (F)', 'Lijeva konturna izvodnica valjka u F', `Tangenta paralelna sa osom S''V''.`, G.add2(sF, o1), G.add2(vF, o1), 'visible', '', {
          tool: 'ruler', parallel: { a: sF, b: vF, label: "∥ S''V''" }
        });
        sb.addLine('Gornja osnova i konture (F)', 'Desna konturna izvodnica valjka u F', `Tangenta paralelna sa osom S''V''.`, G.add2(sF, o2), G.add2(vF, o2), 'visible', '', {
          tool: 'ruler', parallel: { a: sF, b: vF, label: "∥ S''V''" }
        });
      }
    }
  }

  // ---- Shared Emitter: Polyhedron in Plane E (full explicit steps + obaranje + guides!) ----
  function emitPolyhedronWithObaranje(sb, monge, title, E, base3D, baseNames, top3D, topNames, faces, extraApex, apexName, isOcta) {
    const allVerts = [...base3D];
    const allNames = [...baseNames];
    if (extraApex) { allVerts.push(extraApex); allNames.push(apexName || 'V'); }
    else if (top3D) { top3D.forEach((v, i) => { allVerts.push(v); allNames.push(topNames[i]); }); }

    const allH = allVerts.map(v => monge.H(v));
    const allF = allVerts.map(v => monge.F(v));

    // Show base obaranje if finite horizontal trace exists
    const traces = (E && !E.throughOrigin) ? P.drawPlaneTraces(sb, monge, E, 'E') : null;
    if (traces && traces.hasH && base3D.length >= 3) {
      const p0H = allH[0];
      const foot0 = G.footOnLine2(p0H, traces.hA, traces.hB);
      let oDir = G.sub2(p0H, foot0);
      if (G.len2(oDir) < G.EPS) oDir = G.perp2(G.norm2(G.sub2(traces.hB, traces.hA)));
      else oDir = G.norm2(oDir);

      const rabBase = base3D.map(pt => P.rabbatPoint(monge, pt, traces.hA, traces.hB, oDir));
      const r0 = rabBase[0];
      const aEdge = G.dist2(rabBase[0].pTrue, rabBase[1].pTrue);

      sb.addLine('Obaranje osnove u (E)', `Prenesi z(${baseNames[0]}) = ${G.fmt(Math.abs(base3D[0].z))} mm ∥ eH' → ${baseNames[0]}o`, `Uzmi visinu z iz 2. projekcije (od x-ose do ${baseNames[0]}'') i nanesi paralelno sa eH'.`, r0.pH, r0.pO, 'construction', '', {
        tool: 'ruler', parallel: { a: traces.hA, b: traces.hB, label: "∥ eH'" },
        measure: { a: monge.X(base3D[0].x), b: monge.F(base3D[0]), label: `UZMI z=${G.fmt(Math.abs(base3D[0].z))} mm`, tool: 'compass', to: r0.pO, destA: r0.pH, destB: r0.pO }
      });
      sb.addLine('Obaranje osnove u (E)', `Okomica iz ${baseNames[0]}' na eH'`, `Postavi trokut pod 90° na eH' kroz ${baseNames[0]}'.`, r0.foot, r0.pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: r0.foot, a: traces.hA, b: traces.hB, label: "⊥ eH'" }
      });
      sb.addArc('Obaranje osnove u (E)', `Šestarom prenesi po = ${G.fmt(r0.trueDist)} mm → (${baseNames[0]})`, `Zabodi šestar u presjek na eH', otvori do ${baseNames[0]}o i opiši luk na okomicu → (${baseNames[0]}).`, r0.foot, r0.trueDist, r0.pO, r0.pTrue, 'arc');
      sb.addPoint('Obaranje osnove u (E)', `Označi (${baseNames[0]})`, `Oboreni vrh ${baseNames[0]} u pravoj veličini ravnine osnove.`, r0.pTrue, `(${baseNames[0]})`);

      for (let i = 1; i < base3D.length; i++) {
        sb.addPoint('Prava veličina osnove u (E)', `Konstruiši oboreni vrh (${baseNames[i]}) (a = ${G.fmt(aEdge)} mm)`, `Šestarom na kružnici/kvadratu odmjeri stranicu a = ${G.fmt(aEdge)} mm od (${baseNames[i - 1]}) → (${baseNames[i]}).`, rabBase[i].pTrue, `(${baseNames[i]})`, 'point', {
          measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `a = ${G.fmt(aEdge)} mm`, tool: 'compass', to: rabBase[i].pTrue, destA: rabBase[i - 1].pTrue, destB: rabBase[i].pTrue }
        });
      }
      for (let i = 0; i < base3D.length; i++) {
        const j = (i + 1) % base3D.length;
        sb.addLine('Prava veličina osnove u (E)', `Spoji (${baseNames[i]})–(${baseNames[j]})`, `Stranica osnove u pravoj veličini (a = ${G.fmt(aEdge)} mm).`, rabBase[i].pTrue, rabBase[j].pTrue, 'construction', '', { tool: 'ruler' });
      }
      for (let i = 0; i < base3D.length; i++) {
        const rb = rabBase[i];
        sb.addLine('Vraćanje osnove u 1. projekciju', `Okomica iz (${baseNames[i]}) na eH' → ${baseNames[i]}'`, `Postavi trokut pod 90° na eH' kroz (${baseNames[i]}) i vrati tačku u 1. projekciju → ${baseNames[i]}'.`, rb.pTrue, rb.pH, 'construction', '', {
          tool: 'setsquare', perp: { at: rb.foot, a: traces.hA, b: traces.hB, label: "⊥ eH'" }
        });
        sb.addPoint('Vraćanje osnove u 1. projekciju', `Označi vrh ${baseNames[i]}'`, `Prva projekcija vrha ${baseNames[i]}.`, rb.pH, `${baseNames[i]}'`);
      }
    } else {
      for (let i = 0; i < base3D.length; i++) {
        sb.addPoint('Osnova u 1. projekciji (H)', `Označi vrh ${baseNames[i]}'`, `Prva projekcija vrha ${baseNames[i]}.`, allH[i], `${baseNames[i]}'`);
      }
    }

    // Upper vertices / apex / poles in 1st projection
    const nB = base3D.length;
    if (extraApex) {
      sb.addPoint('Vrh tijela (1. projekcija)', `Označi vrh ${apexName || 'V'}'`, `Prva projekcija vrha ${apexName || 'V'}.`, allH[nB], `${apexName || 'V'}'`);
    } else if (top3D && isOcta) {
      // Poles V1, V2 along axis
      for (let i = 0; i < top3D.length; i++) {
        sb.addPoint('Vrhovi oktaedra (1. projekcija)', `Označi vrh ${topNames[i]}'`, `Vrh oktaedra na osi na udaljenosti R od središta S.`, allH[nB + i], `${topNames[i]}'`);
      }
    } else if (top3D) {
      const eH0 = allH[nB];
      const projH = G.dist2(allH[0], eH0);
      sb.addLine('Gornja osnova (1. projekcija)', `Bočni brid ${baseNames[0]}'${topNames[0]}' (d = ${G.fmt(projH)} mm)`, `Od ${baseNames[0]}' nanesi projekciju visine/bočnog brida → ${topNames[0]}'.`, allH[0], eH0, 'construction', '', { tool: 'ruler' });
      sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${topNames[0]}'`, `Prva projekcija prvog gornjeg vrha.`, eH0, `${topNames[0]}'`);
      for (let i = 1; i < top3D.length; i++) {
        sb.addLine('Gornja osnova (1. projekcija)', `Iz ${baseNames[i]}' paralelno sa ${baseNames[0]}'${topNames[0]}' (d = ${G.fmt(projH)} mm) → ${topNames[i]}'`, `Prisloni lenjir uz ${baseNames[0]}'${topNames[0]}', klizni do ${baseNames[i]}' i prenesi šestarom istu dužinu → ${topNames[i]}'.`, allH[i], allH[nB + i], 'construction', '', {
          tool: 'ruler',
          parallel: { a: allH[0], b: eH0, label: `∥ ${baseNames[0]}'${topNames[0]}'` },
          measure: { a: allH[0], b: eH0, label: `UZMI d=${G.fmt(projH)} mm`, tool: 'compass', to: allH[nB + i], destA: allH[i], destB: allH[nB + i] }
        });
        sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${topNames[i]}'`, `Prva projekcija vrha ${topNames[i]}.`, allH[nB + i], `${topNames[i]}'`);
      }
    }

    P.emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, allNames, "'", G.computeEdgeVisibility(allVerts, faces, { x: 0, y: 0, z: 1 }));

    // Lift to 2nd projection (F)
    for (let i = 0; i < allVerts.length; i++) {
      sb.addLine('Podizanje u 2. projekciju (F)', `Podigni vertikalu iz ${allNames[i]}' → ${allNames[i]}''`, `Postavi trokut pod 90° na x-osu u ${allNames[i]}' i podigni na visinu z = ${G.fmt(allVerts[i].z)} mm → ${allNames[i]}''.`, allH[i], allF[i], 'construction', '', {
        tool: 'setsquare', perp: { at: { x: allH[i].x, y: monge.y0 }, a: { x: monge.x0 - 60, y: monge.y0 }, b: { x: monge.x0 + 60, y: monge.y0 }, label: '⊥ x' }
      });
      sb.addPoint('Podizanje u 2. projekciju (F)', `Označi ${allNames[i]}''`, `Druga projekcija vrha ${allNames[i]} (z = ${G.fmt(allVerts[i].z)} mm).`, allF[i], `${allNames[i]}''`);
    }

    P.emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, allNames, "''", G.computeEdgeVisibility(allVerts, faces, { x: 0, y: 1, z: 0 }));

    return {
      title,
      monge,
      steps: sb.steps,
      result3D: { names: allNames, verts: allVerts, faces }
    };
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

  // ==================== MAIN DISPATCHER FOR ALL RGGF/PDF VARIANTS ====================
  function solve(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const pts = parsed.points || {};
    const vType = parsed.pdfVariant;

    sb.addMongeAxes(110, 150, 125, 130);

    // ==================== OBLA TIJELA (KONUS 1-11, VALJAK 1-4) ====================
    if (vType === 'cone_touch_F') {
      const E = parsed.planeE;
      const V = pts.V;
      const { n, d } = planeEqFromE(E);
      const S = footOnPlane(V, n, d);
      const trF = traceLine3(n, d, 'F');
      const touchPt = footOnLine3(S, trF.p0, G.add3(trF.p0, trF.u));
      const r = G.dist3(S, touchPt);
      P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Zadani vrh V ∈ Π2', 'V', V, true);
      sb.addLine('Osa stošca ⊥ E', "Okomica iz V' na eH' → S'", `Iz V' spusti okomicu na eH' — podnožje na ravnini E daje središte baze S'.`, monge.H(V), monge.H(S), 'construction', '', { tool: 'setsquare' });
      sb.addPoint('Osa stošca ⊥ E', "Označi središte S'", `Središte baze u ravnini E.`, monge.H(S), "S'");
      sb.addPoint('Osa stošca ⊥ E', "Označi središte S''", `Druga projekcija središta S.`, monge.F(S), "S''");
      sb.addPoint("Dodir sa Π2 (eF'')", `Tačka dodira T na tragu eF'' (r = ${G.fmt(r)} mm)`, `Najbliža tačka traga eF'' do središta S daje poluprečnik osnove r = ${G.fmt(r)} mm.`, monge.F(touchPt), "T''");
      emitRevolutionSolid(sb, monge, false, S, V, r, n, E);
      return { title: `Konus u E (vrh V, dodiruje Π2) — r=${G.fmt(r)} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cone_axis_point_T') {
      const S = pts.S, V = pts.V, T = pts.T;
      const n = G.norm3(G.sub3(V, S));
      const d = G.dot3(n, S);
      const E = planeEFromNormalPoint(n, S);
      const A = intersectLinePlane3(V, T, n, d);
      const r = G.dist3(S, A);
      sb.addMongePoint('Osa SV i tačka T na plaštu', 'S', S, true);
      sb.addMongePoint('Osa SV i tačka T na plaštu', 'V', V, true);
      sb.addMongePoint('Osa SV i tačka T na plaštu', 'T', T, true);
      sb.addLine('Izvodnica VT do ravnine osnove E', "Povuci izvodnicu V'T' do presjeka sa E → A'", `Kroz vrh V i tačku T na plaštu povuci izvodnicu do presjeka sa ravninom baze E ⊥ SV → tačka A na obodu (r = ${G.fmt(r)} mm).`, monge.H(V), monge.H(A), 'construction', '', { tool: 'ruler' });
      sb.addPoint('Izvodnica VT do ravnine osnove E', `Tačka A' na obodu (r = ${G.fmt(r)} mm)`, `Udaljenost |SA| u pravoj veličini je poluprečnik r = ${G.fmt(r)} mm.`, monge.H(A), "A'");
      emitRevolutionSolid(sb, monge, false, S, V, r, n, E);
      return { title: `Konus (osa SV, tačka T na plaštu) — r=${G.fmt(r)} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cone_vertex_plane_angle') {
      const E = parsed.planeE, V = pts.V, alpha = parsed.angleDeg || 60;
      const { n, d } = planeEqFromE(E);
      const S = footOnPlane(V, n, d);
      const h = G.dist3(S, V);
      const r = h / Math.tan(G.deg2rad(alpha));
      P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Vrh V i osa ⊥ E', 'V', V, true);
      sb.addLine('Vrh V i osa ⊥ E', `Okomica iz V' na eH' → S' (h = ${G.fmt(h)} mm)`, `Spusti okomicu iz V na ravninu E → središte S, prava visina h = ${G.fmt(h)} mm.`, monge.H(V), monge.H(S), 'construction', '', { tool: 'setsquare' });
      sb.addPoint('Vrh V i osa ⊥ E', `Označi S' (r = h / tg ${alpha}° = ${G.fmt(r)} mm)`, `Iz pravouglog trougla sa uglom ${alpha}° dobijaš poluprečnik r = ${G.fmt(r)} mm.`, monge.H(S), "S'");
      sb.addPoint('Vrh V i osa ⊥ E', "Označi S''", `Druga projekcija središta osnove.`, monge.F(S), "S''");
      emitRevolutionSolid(sb, monge, false, S, V, r, n, E);
      return { title: `Konus u E (vrh V, ugao ${alpha}°) — h=${G.fmt(h)}, r=${G.fmt(r)} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cone_plane_S_A_h') {
      const E = parsed.planeE;
      const S = G.solvePointOnPlane(E, pts.S);
      const A = G.solvePointOnPlane(E, pts.A);
      const r = G.dist3(S, A);
      const n = G.planeNormal(E);
      const h = parsed.v || 70;
      const V = G.add3(S, G.scale3(n, h));
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      P.constructPointOnPlane(sb, monge, 'S', pts.S, S, traces);
      P.constructPointOnPlane(sb, monge, 'A', pts.A, A, traces);
      sb.addLine('Poluprečnik baze r = |SA|', `Spoji S'A' (r = ${G.fmt(r)} mm)`, `Tačka A leži na obodu baze u ravnini E → r = ${G.fmt(r)} mm.`, monge.H(S), monge.H(A), 'construction', '', { tool: 'ruler' });
      emitRevolutionSolid(sb, monge, false, S, V, r, n, E);
      return { title: `Konus u E(∞,65,80) — r=${G.fmt(r)}, h=${h} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cone_axis_ray_gen_ray') {
      const V = pts.V, A = pts.A, B = pts.B, h = parsed.v || 80;
      const u = G.norm3(G.sub3(A, V));
      const S = G.add3(V, G.scale3(u, h));
      const d = G.dot3(u, S);
      const C = intersectLinePlane3(V, B, u, d);
      const r = G.dist3(S, C);
      const E = planeEFromNormalPoint(u, S);
      sb.addMongePoint('Osa VA i izvodnica VB', 'V', V, true);
      sb.addMongePoint('Osa VA i izvodnica VB', 'A', A, true);
      sb.addMongePoint('Osa VA i izvodnica VB', 'B', B, true);
      sb.addLine('Osa VA i izvodnica VB', `Nanesi visinu h = ${h} mm duž ose VA → S'`, `Na pravcu VA od vrha V nanesi pravu dužinu h = ${h} mm → središte osnove S.`, monge.H(V), monge.H(S), 'construction', '', { tool: 'ruler' });
      sb.addPoint('Osa VA i izvodnica VB', "Označi središte S'", `Središte baze S na udaljenosti h = ${h} mm od V.`, monge.H(S), "S'");
      sb.addLine('Osa VA i izvodnica VB', `Presjek izvodnice VB sa ravninom E ⊥ VA → C' (r = ${G.fmt(r)} mm)`, `Kroz S postavi ravninu baze E ⊥ VA; presjek sa VB daje tačku C na obodu (r = ${G.fmt(r)} mm).`, monge.H(V), monge.H(C), 'construction', '', { tool: 'ruler' });
      emitRevolutionSolid(sb, monge, false, S, V, r, u, E);
      return { title: `Konus (osa VA, izvodnica VB, h=${h}) — r=${G.fmt(r)} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cone_axis_VT_base_A') {
      const V = pts.V, T = pts.T, A = pts.A;
      const S = footOnLine3(A, V, T);
      const n = G.norm3(G.sub3(V, S));
      const r = G.dist3(S, A);
      const E = planeEFromNormalPoint(n, S);
      sb.addMongePoint('Osa VT i tačka A na bazi', 'V', V, true);
      sb.addMongePoint('Osa VT i tačka A na bazi', 'T', T, true);
      sb.addMongePoint('Osa VT i tačka A na bazi', 'A', A, true);
      sb.addLine('Središte baze S = podnožje A na VT', `Ravnina kroz A okomito na VT → S' (r = ${G.fmt(r)} mm)`, `Ravnina osnove prolazi kroz A okomito na osu VT; presjek sa osom daje S i r = |SA| = ${G.fmt(r)} mm.`, monge.H(A), monge.H(S), 'construction', '', { tool: 'setsquare' });
      sb.addPoint('Središte baze S = podnožje A na VT', "Označi središte S'", `Središte baze na osi VT.`, monge.H(S), "S'");
      emitRevolutionSolid(sb, monge, false, S, V, r, n, E);
      return { title: `Konus (osa VT, osnova kroz A) — r=${G.fmt(r)}, h=${G.fmt(G.dist3(S, V))} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cone_axis_SR_r_h' || vType === 'cone_equilateral_axis_AS') {
      const S = pts.S;
      const other = vType === 'cone_equilateral_axis_AS' ? pts.A : pts.R;
      const r = parsed.r || 30;
      const h = vType === 'cone_equilateral_axis_AS' ? r * Math.sqrt(3) : (parsed.v || 80);
      let u = G.norm3(G.sub3(other, S));
      // For Konus 7 (SR): if R goes below H/F into negative y,z, choose +z orientation unless user kept SR ray
      if (vType === 'cone_axis_SR_r_h' && u.z < 0 && S.z + u.z * h < 0) u = G.scale3(u, -1);
      const V = G.add3(S, G.scale3(u, h));
      const E = planeEFromNormalPoint(u, S);
      sb.addMongePoint('Osa stošca', 'S', S, true);
      sb.addMongePoint('Osa stošca', vType === 'cone_equilateral_axis_AS' ? 'A' : 'R', other, true);
      sb.addLine('Visina na osi', `Nanesi visinu h = ${G.fmt(h)} mm duž ose → V'`, `Na pravcu ose od S nanesi ${vType === 'cone_equilateral_axis_AS' ? 'visinu istostranog stošca h = r·√3 = ' : 'h = '}${G.fmt(h)} mm → vrh V.`, monge.H(S), monge.H(V), 'construction', '', { tool: 'ruler' });
      emitRevolutionSolid(sb, monge, false, S, V, r, u, E);
      return { title: `${vType === 'cone_equilateral_axis_AS' ? 'Istostrani konus' : 'Konus'} na osi — r=${r}, h=${G.fmt(h)} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cone_S_perpF_angleH') {
      const S = pts.S, r = parsed.r || 25, h = parsed.v || 60, ang = parsed.angleDeg || 30;
      const rad = G.deg2rad(ang);
      const n = G.norm3({ x: Math.sin(rad), y: 0, z: Math.cos(rad) });
      const E = planeEFromNormalPoint(n, S);
      const V = G.add3(S, G.scale3(n, h));
      P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Središte osnove S', 'S', S, true);
      emitRevolutionSolid(sb, monge, false, S, V, r, n, E);
      return { title: `Konus (osnova ⊥ Π2, ugao ${ang}° sa Π1) — r=${r}, h=${h} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cone_equilateral_plane_d1d2') {
      const E = parsed.planeE, r = parsed.r || 40;
      const rawS = { x: null, y: parsed.d2 || 45, z: parsed.d1 || 35 };
      const S = G.solvePointOnPlane(E, rawS);
      const n = G.planeNormal(E);
      const h = r * Math.sqrt(3);
      const V = G.add3(S, G.scale3(n, h));
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      P.constructPointOnPlane(sb, monge, 'S', rawS, S, traces);
      emitRevolutionSolid(sb, monge, false, S, V, r, n, E);
      return { title: `Istostrani konus u E — r=${r}, h=${G.fmt(h)} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cone_three_generators') {
      const V = pts.V, A = pts.A, B = pts.B, C = pts.C, dLen = parsed.genLen || 90;
      const P1 = G.add3(V, G.scale3(G.norm3(G.sub3(A, V)), dLen));
      const P2 = G.add3(V, G.scale3(G.norm3(G.sub3(B, V)), dLen));
      const P3 = G.add3(V, G.scale3(G.norm3(G.sub3(C, V)), dLen));
      const S = circumcenter3(P1, P2, P3);
      const r = G.dist3(S, P1);
      const n = G.norm3(G.sub3(V, S));
      const E = planeEFromNormalPoint(n, S);
      sb.addMongePoint('Vrh V i 3 izvodnice', 'V', V, true);
      sb.addMongePoint('Tačke na d = 90 mm (baza)', 'P1', P1, false);
      sb.addMongePoint('Tačke na d = 90 mm (baza)', 'P2', P2, false);
      sb.addMongePoint('Tačke na d = 90 mm (baza)', 'P3', P3, false);
      sb.addPoint('Središte opisane kružnice P1P2P3', `Označi S' (r = ${G.fmt(r)} mm)`, `Opisana kružnica kroz P1, P2, P3 (na dužini izvodnice d = ${dLen} mm od V) daje središte baze S i r = ${G.fmt(r)} mm.`, monge.H(S), "S'");
      emitRevolutionSolid(sb, monge, false, S, V, r, n, E);
      return { title: `Konus iz 3 izvodnice (d=${dLen} mm) — r=${G.fmt(r)}, h=${G.fmt(G.dist3(S, V))} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cyl_plane_V_rimT') {
      const E = parsed.planeE, V = pts.V, T = pts.T;
      const { n, d } = planeEqFromE(E);
      const S = footOnPlane(V, n, d);
      const Tproj = footOnPlane(T, n, d);
      const r = G.dist3(S, Tproj);
      P.drawPlaneTraces(sb, monge, E, 'E');
      sb.addMongePoint('Gornji centar V i tačka T na obodu', 'V', V, true);
      sb.addMongePoint('Gornji centar V i tačka T na obodu', 'T', Tproj, true);
      sb.addLine('Osa valjka ⊥ E', `Okomica iz V' na eH' → S'`, `Spusti okomicu iz V na ravninu E → donji centar S, r = |ST| = ${G.fmt(r)} mm.`, monge.H(V), monge.H(S), 'construction', '', { tool: 'setsquare' });
      sb.addPoint('Osa valjka ⊥ E', `Označi S' (r = ${G.fmt(r)} mm)`, `Središte donje osnove u ravnini E.`, monge.H(S), "S'");
      emitRevolutionSolid(sb, monge, true, S, V, r, n, E);
      return { title: `Valjak u E (V, tačka T na donjem obodu) — r=${G.fmt(r)} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cyl_axis_SR_mantleT_h') {
      const S = pts.S, R = pts.R, T = pts.T, h = parsed.v || 80;
      let u = G.norm3(G.sub3(R, S));
      if (u.z < 0 && S.z + u.z * h < 0) u = G.scale3(u, -1);
      const footT = footOnLine3(T, S, R);
      const r = G.dist3(T, footT);
      const V = G.add3(S, G.scale3(u, h));
      const E = planeEFromNormalPoint(u, S);
      sb.addMongePoint('Osa SR i tačka T na plaštu', 'S', S, true);
      sb.addMongePoint('Osa SR i tačka T na plaštu', 'R', R, true);
      sb.addMongePoint('Osa SR i tačka T na plaštu', 'T', T, true);
      sb.addLine('Poluprečnik r = d(T, SR)', `Okomica iz T na osu SR (r = ${G.fmt(r)} mm)`, `Udaljenost tačke T na plaštu od ose SR daje poluprečnik valjka r = ${G.fmt(r)} mm.`, monge.H(T), monge.H(footT), 'construction', '', { tool: 'setsquare' });
      emitRevolutionSolid(sb, monge, true, S, V, r, u, E);
      return { title: `Valjak (osa SR, T na plaštu, h=${h}) — r=${G.fmt(r)} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cyl_plane_S_topRimT') {
      const E = parsed.planeE, T = pts.T;
      const S = G.solvePointOnPlane(E, pts.S);
      const { n } = planeEqFromE(E);
      const hSigned = G.dot3(G.sub3(T, S), n);
      const V = G.add3(S, G.scale3(n, hSigned));
      const r = G.dist3(V, T);
      const traces = P.drawPlaneTraces(sb, monge, E, 'E');
      P.constructPointOnPlane(sb, monge, 'S', pts.S, S, traces);
      sb.addMongePoint('Tačka T na gornjem obodu', 'T', T, true);
      sb.addLine('Visina i gornji centar V', `Okomica iz S na ravninu E → V' (h = ${G.fmt(Math.abs(hSigned))} mm)`, `Projekcija tačke T na osu kroz S daje gornji centar V i r = |VT| = ${G.fmt(r)} mm.`, monge.H(S), monge.H(V), 'construction', '', { tool: 'setsquare' });
      emitRevolutionSolid(sb, monge, true, S, V, r, n, E);
      return { title: `Valjak u E (S, T na gornjem obodu) — r=${G.fmt(r)}, h=${G.fmt(Math.abs(hSigned))} mm`, monge, steps: sb.steps };
    }

    if (vType === 'cyl_axis_SV_r') {
      const S = pts.S, V = pts.V, r = parsed.r || 30;
      const n = G.norm3(G.sub3(V, S));
      const E = planeEFromNormalPoint(n, S);
      sb.addMongePoint('Osa SV', 'S', S, true);
      sb.addMongePoint('Osa SV', 'V', V, true);
      emitRevolutionSolid(sb, monge, true, S, V, r, n, E);
      return { title: `Valjak (osa SV, r=${r} mm) — h=${G.fmt(G.dist3(S, V))} mm`, monge, steps: sb.steps };
    }

    // ==================== ROGLJASTA TIJELA (KOCKA, PRIZMA, PIRAMIDA, OKTAEDAR) ====================
    if (vType === 'cube_plane_A_H_B_F_a') {
      const E = parsed.planeE, dY = parsed.d2 || 40, a = parsed.edgeA || 50;
      const { n, d } = planeEqFromE(E);
      const A = G.solvePointOnPlane(E, { x: null, y: dY, z: 0 });
      const trF = traceLine3(n, d, 'F');
      const B = intersectSphereLine3(A, a, trF.p0, trF.u, (p1, p2) => (p1.z >= p2.z ? p1 : p2));
      const uAB = G.norm3(G.sub3(B, A));
      let nUp = n.z >= 0 ? n : G.scale3(n, -1);
      const vPerp = G.norm3(G.cross3(nUp, uAB));
      const C = G.add3(B, G.scale3(vPerp, a));
      const D = G.add3(A, G.scale3(vPerp, a));
      const base = [A, B, C, D];
      const top = base.map(p => G.add3(p, G.scale3(nUp, a)));
      sb.addMongePoint('Vrh A ∈ Π1 (y = d)', 'A', A, true);
      sb.addMongePoint('Vrh B ∈ Π2 (|AB| = a)', 'B', B, true);
      return emitPolyhedronWithObaranje(sb, monge, `Kocka u E (A∈Π1, B∈Π2, a=${a} mm)`, E, base, ['A', 'B', 'C', 'D'], top, ['E', 'F', 'G', 'H'], makePrismFaces(4));
    }

    if (vType === 'cube_edge_line_center_S') {
      const M = pts.M, N = pts.N, S = pts.S;
      const uP = G.norm3(G.sub3(N, M));
      const K = footOnLine3(S, M, N);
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
      const E = planeEFromNormalPoint(nPl, S);
      sb.addMongePoint('Pravac p(M,N) i središte S', 'M', M, true);
      sb.addMongePoint('Pravac p(M,N) i središte S', 'N', N, true);
      sb.addMongePoint('Pravac p(M,N) i središte S', 'S', S, true);
      sb.addLine('Polovište brida K na p(M,N)', `Okomica iz S na p(M,N) → K (a = 2·|SK| = ${G.fmt(a)} mm)`, `Udaljenost središta S od pravca p je pola stranice kvadrata (a/2 = ${G.fmt(ap)} mm).`, monge.H(S), monge.H(K), 'construction', '', { tool: 'setsquare' });
      return emitPolyhedronWithObaranje(sb, monge, `Kocka (brid na p(M,N), središte S) — a=${G.fmt(a)} mm`, E, base, ['A', 'B', 'C', 'D'], top, ['E', 'F', 'G', 'H'], makePrismFaces(4));
    }

    if (vType === 'cube_plane_V_4edges_F') {
      const E = parsed.planeE, V = pts.V;
      const { n, d } = planeEqFromE(E);
      const S = footOnPlane(V, n, d);
      const a = G.dist3(S, V);
      const lift = G.sub3(V, S);
      // Frontal direction in plane E (parallel to Π2: y = const)
      let uF = G.cross3(n, { x: 0, y: 1, z: 0 });
      uF = G.len3(uF) > 1e-5 ? G.norm3(uF) : { x: 1, y: 0, z: 0 };
      const vF = G.norm3(G.cross3(n, uF));
      const h2 = a / 2;
      const A = G.add3(S, G.add3(G.scale3(uF, -h2), G.scale3(vF, -h2)));
      const B = G.add3(S, G.add3(G.scale3(uF, h2), G.scale3(vF, -h2)));
      const C = G.add3(S, G.add3(G.scale3(uF, h2), G.scale3(vF, h2)));
      const D = G.add3(S, G.add3(G.scale3(uF, -h2), G.scale3(vF, h2)));
      const base = [A, B, C, D];
      const top = base.map(p => G.add3(p, lift));
      sb.addMongePoint('Središte suprotne plohe V', 'V', V, true);
      sb.addLine('Osa kocke SV ⊥ E', `Okomica iz V na E → S (brid a = ${G.fmt(a)} mm)`, `Udaljenost tačke V od ravnine E jednaka je bridu kocke a = ${G.fmt(a)} mm.`, monge.H(V), monge.H(S), 'construction', '', { tool: 'setsquare' });
      return emitPolyhedronWithObaranje(sb, monge, `Kocka u E (centar V, 4 brida ∥ Π2) — a=${G.fmt(a)} mm`, E, base, ['A', 'B', 'C', 'D'], top, ['E', 'F', 'G', 'H'], makePrismFaces(4));
    }

    if (vType === 'cube_vertex_A_oppPlane_E_F_in_P2') {
      const E = parsed.planeE, A = pts.A;
      const { n, d } = planeEqFromE(E);
      const E0 = footOnPlane(A, n, d);
      const a = G.dist3(A, E0);
      const trF = traceLine3(n, d, 'F');
      const F0 = intersectSphereLine3(E0, a, trF.p0, trF.u, (p1, p2) => (p1.z >= p2.z ? p1 : p2));
      const uEF = G.norm3(G.sub3(F0, E0));
      const nDir = G.norm3(G.sub3(A, E0));
      const vPerp = G.norm3(G.cross3(nDir, uEF));
      const G0 = G.add3(F0, G.scale3(vPerp, a));
      const H0 = G.add3(E0, G.scale3(vPerp, a));
      const base = [E0, F0, G0, H0];
      const lift = G.sub3(A, E0);
      const top = base.map(p => G.add3(p, lift));
      sb.addMongePoint('Zadani vrh A', 'A', A, true);
      sb.addLine('Brid AE ⊥ E', `Okomica iz A na ravninu E → E' (a = ${G.fmt(a)} mm)`, `Podnožje okomice iz A na E je susjedni vrh E; dužina brida je a = ${G.fmt(a)} mm.`, monge.H(A), monge.H(E0), 'construction', '', { tool: 'setsquare' });
      sb.addPoint("Vrh F u Π2 (eF'')", `Presjek kružnice (E, a) sa tragom eF'' → F''`, `Vrh F leži na tragu eF'' na udaljenosti a = ${G.fmt(a)} mm od E.`, monge.F(F0), "F''");
      return emitPolyhedronWithObaranje(sb, monge, `Kocka (vrh A, suprotna ploha u E, F∈Π2) — a=${G.fmt(a)} mm`, E, base, ['E', 'F', 'G', 'H'], top, ['A', 'B', 'C', 'D'], makePrismFaces(4));
    }

    if (vType === 'prism_axis_SV_edgeT') {
      const S = pts.S, V = pts.V, T = pts.T;
      const nSides = parsed.nSides || 4;
      const u = G.norm3(G.sub3(V, S));
      const d = G.dot3(u, S);
      // Project T along axis SV onto base plane E ⊥ SV through S -> base vertex A!
      const A = intersectLinePlane3(T, G.add3(T, u), u, d);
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
      const E = planeEFromNormalPoint(u, S);
      const bNames = [...ALPHA].slice(0, nSides);
      const tNames = [...ALPHA].slice(nSides, 2 * nSides);
      sb.addMongePoint('Osa SV i tačka T na bočnom bridu', 'S', S, true);
      sb.addMongePoint('Osa SV i tačka T na bočnom bridu', 'V', V, true);
      sb.addMongePoint('Osa SV i tačka T na bočnom bridu', 'T', T, true);
      sb.addLine('Bočni brid kroz T ∥ SV', `Paralela sa S'V' kroz T' do baze → A'`, `Prisloni lenjir uz S'V', klizni do T' — presjek sa ravninom osnove E daje vrh A (r = ${G.fmt(R)} mm).`, monge.H(T), monge.H(A), 'construction', '', {
        tool: 'ruler', parallel: { a: monge.H(S), b: monge.H(V), label: "∥ S'V'" }
      });
      return emitPolyhedronWithObaranje(sb, monge, `${nSides}-strana prizma (osa SV, tačka T na bridu)`, E, base, bNames, top, tNames, makePrismFaces(nSides));
    }

    if (vType === 'prism_parallel_lines_a_b') {
      const A = pts.A, M = pts.M, N = pts.N, h = parsed.v || 80;
      const uA = G.norm3(G.sub3(M, A));
      const footN = footOnLine3(N, A, M);
      const aLen = G.dist3(N, footN);
      const uPerp = G.norm3(G.sub3(N, footN));
      let nPl = G.norm3(G.cross3(uA, uPerp));
      if (nPl.z < 0) nPl = G.scale3(nPl, -1);
      const B = G.add3(A, G.scale3(uA, aLen));
      const C = G.add3(B, G.scale3(uPerp, aLen));
      const D = G.add3(A, G.scale3(uPerp, aLen));
      const base = [A, B, C, D];
      const top = base.map(p => G.add3(p, G.scale3(nPl, h)));
      const E = planeEFromNormalPoint(nPl, A);
      sb.addMongePoint('Paralelni pravci a(A,M) i b(N)', 'A', A, true);
      sb.addMongePoint('Paralelni pravci a(A,M) i b(N)', 'M', M, true);
      sb.addMongePoint('Paralelni pravci a(A,M) i b(N)', 'N', N, true);
      sb.addLine('Razmak pravaca a i b = stranica a', `Udaljenost između a i b daje stranicu kvadrata a = ${G.fmt(aLen)} mm`, `Ravnina osnove sadrži oba paralelna pravca a i b; njihov razmak je stranica kvadrata a = ${G.fmt(aLen)} mm.`, monge.H(footN), monge.H(N), 'construction', '', { tool: 'setsquare' });
      return emitPolyhedronWithObaranje(sb, monge, `Četverostrana prizma (pravci a∥b, h=${h} mm) — a=${G.fmt(aLen)} mm`, E, base, ['A', 'B', 'C', 'D'], top, ['E', 'F', 'G', 'H'], makePrismFaces(4));
    }

    if (vType === 'prism_parallel_planes_diag_MN') {
      const PlP = parsed.planeP;
      const ex2 = parsed.planeE2x;
      const k = ex2 / PlP.ex;
      const PlE = { ex: ex2, ey: PlP.ey * k, ez: PlP.ez * k };
      const eqP = planeEqFromE(PlP);
      const eqE = planeEqFromE(PlE);
      const M = pts.M, N = pts.N;
      const A = intersectLinePlane3(M, N, eqP.n, eqP.d);
      const Gpt = intersectLinePlane3(M, N, eqE.n, eqE.d);
      const C = footOnPlane(Gpt, eqP.n, eqP.d);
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
      sb.addMongePoint('Pravac prostorne dijagonale MN', 'M', M, true);
      sb.addMongePoint('Pravac prostorne dijagonale MN', 'N', N, true);
      sb.addPoint('Prodori MN sa ravninama P i E', `Prodor A = MN ∩ P`, `Presjek pravca MN sa ravninom P daje vrh donje baze A.`, monge.H(A), "A'");
      sb.addPoint('Prodori MN sa ravninama P i E', `Prodor G = MN ∩ E`, `Presjek pravca MN sa paralelnom ravninom E(${G.fmt(PlE.ex)}, ${G.fmt(PlE.ey)}, ${G.fmt(PlE.ez)}) daje suprotni vrh G.`, monge.H(Gpt), "G'");
      return emitPolyhedronWithObaranje(sb, monge, `Pravilna 4-str. prizma (P∥E, dijagonala MN) — h=${G.fmt(G.len3(lift))} mm`, PlP, base, ['A', 'B', 'C', 'D'], top, ['E', 'F', 'G', 'H'], makePrismFaces(4));
    }

    if (vType === 'pyramid_axis_SV_latEdge_b_AB_F') {
      const S = pts.S, V = pts.V, nSides = parsed.nSides || 6, bLen = parsed.latEdge || 75;
      const h = G.dist3(S, V);
      if (bLen <= h + 0.5) throw new Error(`Bočni brid b = ${bLen} mm mora biti veći od visine |SV| = ${G.fmt(h)} mm.`);
      const R = Math.sqrt(bLen * bLen - h * h);
      const n = G.norm3(G.sub3(V, S));
      const E = planeEFromNormalPoint(n, S);
      // Edge AB parallel to Π2 (y = const)
      let uF = G.cross3(n, { x: 0, y: 1, z: 0 });
      uF = G.len3(uF) > 1e-5 ? G.norm3(uF) : { x: 1, y: 0, z: 0 };
      const vF = G.norm3(G.cross3(n, uF));
      const halfSec = Math.PI / nSides;
      const base = [];
      for (let i = 0; i < nSides; i++) {
        const ang = -halfSec + i * (2 * Math.PI / nSides);
        base.push(G.add3(S, G.add3(G.scale3(vF, R * Math.cos(ang)), G.scale3(uF, R * Math.sin(ang)))));
      }
      const bNames = [...ALPHA].slice(0, nSides);
      sb.addMongePoint('Osa SV', 'S', S, true);
      sb.addMongePoint('Osa SV', 'V', V, true);
      return emitPolyhedronWithObaranje(sb, monge, `Pravilna ${nSides}-str. piramida (osa SV, b=${bLen}, AB∥Π2) — R=${G.fmt(R)} mm`, E, base, bNames, null, null, makePyramidFaces(nSides), V, 'V');
    }

    if (vType === 'pyramid_plane_E_V_corner_H') {
      const E = parsed.planeE, V = pts.V, nSides = parsed.nSides || 6;
      const { n, d } = planeEqFromE(E);
      const S = footOnPlane(V, n, d);
      const trH = traceLine3(n, d, 'H');
      const A = footOnLine3(S, trH.p0, G.add3(trH.p0, trH.u));
      const vecSA = G.sub3(A, S);
      const R = G.len3(vecSA);
      const e1 = G.norm3(vecSA);
      const e2 = G.norm3(G.cross3(n, e1));
      const base = [];
      for (let i = 0; i < nSides; i++) {
        const ang = (2 * Math.PI * i) / nSides;
        base.push(G.add3(S, G.add3(G.scale3(e1, R * Math.cos(ang)), G.scale3(e2, R * Math.sin(ang)))));
      }
      const bNames = [...ALPHA].slice(0, nSides);
      sb.addMongePoint('Vrh V i središte baze S ⊥ E', 'V', V, true);
      sb.addLine('Osa piramide SV ⊥ E', `Okomica iz V na ravninu E → S`, `Podnožje okomice iz V na E daje središte baze S; najbliži vrh na eH' je rogalj A (r = ${G.fmt(R)} mm).`, monge.H(V), monge.H(S), 'construction', '', { tool: 'setsquare' });
      return emitPolyhedronWithObaranje(sb, monge, `${nSides}-strana piramida u E (vrh V, rogalj u Π1) — R=${G.fmt(R)} mm`, E, base, bNames, null, null, makePyramidFaces(nSides), V, 'V');
    }

    if (vType === 'octahedron_axis_MN_corner_A') {
      const M = pts.M, N = pts.N, A = pts.A;
      const uAx = G.norm3(G.sub3(N, M));
      const S = footOnLine3(A, M, N);
      const vecSA = G.sub3(A, S);
      const R = G.len3(vecSA);
      const e1 = G.norm3(vecSA);
      const e2 = G.norm3(G.cross3(uAx, e1));
      const B = G.add3(S, G.scale3(e2, R));
      const C = G.add3(S, G.scale3(e1, -R));
      const D = G.add3(S, G.scale3(e2, -R));
      const V1 = G.add3(S, G.scale3(uAx, R));
      const V2 = G.add3(S, G.scale3(uAx, -R));
      const E = planeEFromNormalPoint(uAx, S);
      const faces = [
        [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4],
        [0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 0, 5]
      ];
      sb.addMongePoint('Osa oktaedra MN i rogalj A', 'M', M, true);
      sb.addMongePoint('Osa oktaedra MN i rogalj A', 'N', N, true);
      sb.addMongePoint('Osa oktaedra MN i rogalj A', 'A', A, true);
      sb.addLine('Središte S = podnožje A na MN', `Okomica iz A na osu MN → S (poludijagonala R = ${G.fmt(R)} mm)`, `Ravnina osnog presjeka (kvadrat ABCD) prolazi kroz A okomito na MN; vrhovi V1 i V2 su na osi na udaljenosti R = ${G.fmt(R)} mm od S.`, monge.H(A), monge.H(S), 'construction', '', { tool: 'setsquare' });
      return emitPolyhedronWithObaranje(sb, monge, `Oktaedar (osa MN, rogalj A) — a=${G.fmt(R * Math.SQRT2)} mm`, E, [A, B, C, D], ['A', 'B', 'C', 'D'], [V1, V2], ['E', 'F'], faces, null, null, true);
    }

    throw new Error(`Nepoznata PDF varijanta: ${vType}`);
  }

  return { solve };
})();
