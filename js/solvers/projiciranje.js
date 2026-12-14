/* ==========================================================================
   projiciranje.js — Oblast 5: Projiciranje geometrijskih tijela
   Strogo: 1 korak = 1 linija / 1 tačka / 1 luk šestara / 1 kružnica / 1 elipsa.
   Potpuna pokrivenost:
     - Tijelo u ravnini E(ex,ey,ez) [uključujući ∞ specijalne ravnine]:
       Kocka, prizma (3..8), piramida (3..8), zarubljena piramida (3..8),
       tetraedar, oktaedar — zadano preko (S, A) ILI preko brida (A, B).
     - Pravilna uspravna n-strana piramida/prizma sa osom SV:
       dodiruje H ili F, bridom ili vrhom (sigurno i za S.x = V.x).
     - Tijelo sa bridom na pravcu p(M,N) i vrhom A (bilo gdje u 3D, i za y≠0):
       Tetraedar, kocka, prizma (3..6), piramida (3..6).
     - Uspravni rotacioni valjak i konus u ravnini E (preko S+v ili V).
   ========================================================================== */

window.KGSolverProjiciranje = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const BASE_ALPHA = 'ABCDEFGHIJKLMNOP';

  function lbl(parsed, key) {
    return (parsed.labels && parsed.labels[key] && String(parsed.labels[key]).trim()) || key;
  }

  function planeBasisFromNormal(nRaw) {
    let n = G.norm3(nRaw);
    if (n.z < -G.EPS || (Math.abs(n.z) <= G.EPS && n.y < -G.EPS)) n = G.scale3(n, -1);
    let u = { x: -n.y, y: n.x, z: 0 };
    if (G.len3(u) < 1e-5) u = { x: 1, y: 0, z: 0 };
    else u = G.norm3(u);
    let v = G.norm3(G.cross3(n, u));
    if (v.z < -1e-6) {
      u = G.scale3(u, -1);
      v = G.scale3(v, -1);
    }
    return { u, v, n };
  }

  function rabbatPoint(monge, P3, hA, hB, outDir2D) {
    const pH = monge.H(P3);
    const foot = G.footOnLine2(pH, hA, hB);
    const uTrace = G.norm2(G.sub2(hB, hA));
    const pO = G.add2(pH, G.scale2(uTrace, -Math.abs(P3.z)));
    const trueDist = Math.hypot(G.dist2(foot, pH), P3.z);
    let dirPerp = G.sub2(pH, foot);
    if (G.len2(dirPerp) < G.EPS) dirPerp = outDir2D;
    else dirPerp = G.norm2(dirPerp);
    if (G.dot2(dirPerp, outDir2D) < 0 && P3.z >= 0) {
      dirPerp = G.scale2(dirPerp, -1);
    }
    const pTrue = G.add2(foot, G.scale2(dirPerp, trueDist));
    return { pH, foot, pO, pTrue, trueDist, dirPerp };
  }

  function emitEdges(sb, phase, projPts, names, suffix, edges) {
    const sorted = [...edges].sort((e1, e2) => (e2.visible ? 1 : 0) - (e1.visible ? 1 : 0));
    sorted.forEach(e => {
      const p1 = projPts[e.a];
      const p2 = projPts[e.b];
      if (!p1 || !p2 || G.dist2(p1, p2) < 0.25) return;
      const n1 = `${names[e.a]}${suffix}`;
      const n2 = `${names[e.b]}${suffix}`;
      sb.addLine(
        phase,
        `${e.visible ? 'Vidljivi' : 'Nevidljivi'} brid ${n1}–${n2}`,
        e.visible
          ? `Spoji ${n1} i ${n2} punom debelom linijom (vidljiv brid).`
          : `Spoji ${n1} i ${n2} isprekidanom linijom (zaklonjen brid).`,
        p1, p2,
        e.visible ? 'visible' : 'hidden'
      );
    });
  }

  // Safe plane trace drawing for general AND special (∞) planes
  function drawPlaneTraces(sb, monge, E, planeLbl) {
    const pLbl = planeLbl || 'E';
    const ex = E.ex, ey = E.ey, ez = E.ez;
    const pEx = isFinite(ex) ? monge.X(ex) : null;
    const pEy = isFinite(ey) ? monge.Y(ey) : null;
    const pEz = isFinite(ez) ? monge.Z(ez) : null;

    if (pEx) {
      sb.addPoint(`Tragovi ravnine ${pLbl}`, `Označi presjek ${pLbl}x (${G.fmt(ex)} mm)`, `Na x-osi odmjeri ${pLbl}x = ${G.fmt(ex)} mm od O.`, pEx, `${pLbl}x`);
    }
    if (pEy) {
      sb.addPoint(`Tragovi ravnine ${pLbl}`, `Označi presjek ${pLbl}y (${G.fmt(ey)} mm)`, `Na y-osi odmjeri ${pLbl}y = ${G.fmt(ey)} mm od O.`, pEy, `${pLbl}y`);
    }
    if (pEz) {
      sb.addPoint(`Tragovi ravnine ${pLbl}`, `Označi presjek ${pLbl}z (${G.fmt(ez)} mm)`, `Na z-osi odmjeri ${pLbl}z = ${G.fmt(ez)} mm od O.`, pEz, `${pLbl}z`);
    }

    let hA = null, hB = null, fA = null, fB = null;
    let hasH = true, hasF = true;

    if (pEx && pEy) {
      const extH = G.extendSeg2(pEx, pEy, 75, 45);
      hA = extH[0]; hB = extH[1];
    } else if (pEx && !pEy) {
      // Plane parallel to y-axis (frontal projecting or profile): eH' is vertical through Ex
      hA = { x: pEx.x, y: pEx.y };
      hB = { x: pEx.x, y: pEx.y + 100 };
    } else if (!pEx && pEy) {
      // Plane parallel to x-axis: eH' is horizontal through Ey
      hA = { x: pEy.x - 80, y: pEy.y };
      hB = { x: pEy.x + 80, y: pEy.y };
    } else {
      // Horizontal plane E(∞, ∞, ez): no eH' trace
      hasH = false;
      hA = { x: monge.x0 - 80, y: monge.y0 };
      hB = { x: monge.x0 + 80, y: monge.y0 };
    }

    if (pEx && pEz) {
      const extF = G.extendSeg2(pEx, pEz, 15, 35);
      fA = extF[0]; fB = extF[1];
    } else if (pEx && !pEz) {
      // Horizontal projecting or profile plane: eF'' is vertical through Ex
      fA = { x: pEx.x, y: pEx.y };
      fB = { x: pEx.x, y: pEx.y - 100 };
    } else if (!pEx && pEz) {
      // Parallel to x-axis or horizontal plane: eF'' is horizontal through Ez
      fA = { x: pEz.x - 80, y: pEz.y };
      fB = { x: pEz.x + 80, y: pEz.y };
    } else {
      // Frontal plane E(∞, ey, ∞): no eF'' trace
      hasF = false;
      fA = { x: monge.x0 - 80, y: monge.y0 };
      fB = { x: monge.x0 + 80, y: monge.y0 };
    }

    if (hasF) {
      sb.addLine(`Tragovi ravnine ${pLbl}`, "Povuci drugi trag eF''", `Drugi (frontalni) trag eF'' ravnine ${pLbl}.`, fA, fB, 'trace', "eF''");
    }
    if (hasH) {
      sb.addLine(`Tragovi ravnine ${pLbl}`, "Povuci prvi trag eH'", `Prvi (horizontalni) trag eH' ravnine ${pLbl}.`, hA, hB, 'trace', "eH'");
    }

    return { hA, hB, fA, fB, pEx, pEy, pEz, hasH, hasF };
  }

  function constructPointOnPlane(sb, monge, name, rawPt, solvedPt, traces) {
    const pH = monge.H(solvedPt);
    const pF = monge.F(solvedPt);
    const pX = monge.X(solvedPt.x);

    if ((rawPt.y === null || rawPt.y === undefined) && traces.hasF && traces.hasH) {
      sb.addLine('Tačke u ravnini E', `Povuci ordinatu za ${name}'' (z = ${G.fmt(solvedPt.z)} mm)`, `Na x = ${G.fmt(solvedPt.x)} mm podigni z = ${G.fmt(solvedPt.z)} mm.`, pX, pF, 'construction');
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}''`, `Druga projekcija tačke ${name}.`, pF, `${name}''`);

      const hitF = G.intersectLines2(pF, { x: pF.x + 10, y: pF.y }, traces.fA, traces.fB);
      if (hitF && G.dist2(pF, hitF) < 400) {
        sb.addLine('Tačke u ravnini E', `Horizontalna sutražnica iz ${name}'' do traga eF''`, `Iz ${name}'' povuci horizontalu do presjeka sa tragom eF''.`, pF, hitF, 'construction');
        const hitX = { x: hitF.x, y: monge.y0 };
        sb.addLine('Tačke u ravnini E', `Spusti vertikalu sa eF'' na x-osu`, `Sa presjeka na eF'' spusti okomicu na x-osu.`, hitF, hitX, 'construction');
        sb.addLine('Tačke u ravnini E', `Povuci paralelu sa eH' za tačku ${name}'`, `Sa x-ose povuci liniju paralelnu sa prvim tragom eH'.`, hitX, pH, 'construction');
      }
      sb.addLine('Tačke u ravnini E', `Spusti ordinatu iz ${name}'' u 1. projekciju`, `Iz ${name}'' spusti vertikalu do presjeka sa paralelom eH' -> dobijaš ${name}'.`, pX, pH, 'construction');
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}' (y = ${G.fmt(solvedPt.y)} mm)`, `Prva projekcija tačke ${name} u ravnini E.`, pH, `${name}'`);
    } else if ((rawPt.z === null || rawPt.z === undefined) && traces.hasF && traces.hasH) {
      sb.addLine('Tačke u ravnini E', `Povuci ordinatu za ${name}' (y = ${G.fmt(solvedPt.y)} mm)`, `Na x = ${G.fmt(solvedPt.x)} mm spusti y = ${G.fmt(solvedPt.y)} mm.`, pX, pH, 'construction');
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}'`, `Prva projekcija tačke ${name}.`, pH, `${name}'`);

      const uH = G.norm2(G.sub2(traces.hB, traces.hA));
      const hitX = G.intersectLines2(pH, G.add2(pH, uH), { x: 0, y: monge.y0 }, { x: 100, y: monge.y0 });
      if (hitX && G.dist2(pH, hitX) < 400) {
        sb.addLine('Tačke u ravnini E', `Povuci sutražnicu iz ${name}' paralelno sa eH' do x-ose`, `Iz ${name}' povuci liniju paralelnu sa tragom eH' do x-ose.`, pH, hitX, 'construction');
        const hitF = G.intersectLines2(hitX, { x: hitX.x, y: hitX.y - 10 }, traces.fA, traces.fB);
        if (hitF && G.dist2(hitX, hitF) < 400) {
          sb.addLine('Tačke u ravnini E', `Podigni vertikalu sa x-ose do eF''`, `Iz tačke na x-osi podigni vertikalu do presjeka sa tragom eF''.`, hitX, hitF, 'construction');
          sb.addLine('Tačke u ravnini E', `Povuci horizontalu sa eF'' za ${name}''`, `Sa presjeka na eF'' povuci horizontalu do vertikale iz ${name}'.`, hitF, pF, 'construction');
        }
      }
      sb.addLine('Tačke u ravnini E', `Podigni ordinatu iz ${name}' u 2. projekciju`, `Iz ${name}' podigni vertikalu do presjeka sa horizontalom -> dobijaš ${name}''.`, pX, pF, 'construction');
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}'' (z = ${G.fmt(solvedPt.z)} mm)`, `Druga projekcija tačke ${name} u ravnini E.`, pF, `${name}''`);
    } else {
      sb.addMongePoint('Tačke u ravnini E', name, solvedPt, true);
    }
  }

  // ========================================================================
  // SOLVER 1: TIJELO U RAVNINI E (S+A ili brid A-B)
  // Podržava: kocka, tetraedar, prizma (3..8), piramida (3..8),
  //           oktaedar, zarubljena_piramida (3..8) + specijalne ravnine ∞
  // ========================================================================
  function solveSolidInPlane(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const E = parsed.planeE;
    const lE = lbl(parsed, 'E');
    const lS = lbl(parsed, 'S');
    const lA = lbl(parsed, 'A');
    const lB = lbl(parsed, 'B');
    const lV = lbl(parsed, 'V');
    const isEdgeAB = parsed.baseMode === 'edge_AB';
    const isDiagAC = parsed.baseMode === 'diag_AC';

    let nSides = parsed.nSides || 4;
    if (parsed.solid === 'tetraedar' || parsed.solid === 'oktaedar') nSides = 3;
    if (parsed.solid === 'kocka' || parsed.solid === 'heksaedar' || isDiagAC) nSides = 4;

    const nPlane = G.planeNormal(E);
    const { n: nPl } = planeBasisFromNormal(nPlane);

    let S, A, B = null, C = null;
    const notes = [];

    sb.addMongeAxes(130, 120, 125, 130);
    const traces = drawPlaneTraces(sb, monge, E, lE);

    if (isDiagAC) {
      const rawA = parsed.points.A;
      const rawC = parsed.points.C;
      A = G.solvePointOnPlane(E, rawA);
      C = G.solvePointOnPlane(E, rawC);
      if (G.dist3(A, C) < 1e-4) throw new Error(`Tačke dijagonale ${lA} i ${lbl(parsed, 'C')} se poklapaju.`);
      constructPointOnPlane(sb, monge, lA, rawA, A, traces);
      constructPointOnPlane(sb, monge, lbl(parsed, 'C'), rawC, C, traces);
      S = G.scale3(G.add3(A, C), 0.5);
      notes.push({ level: 'info', text: `Središte kvadrata ${lS} = polovište dijagonale ${lA}${lbl(parsed, 'C')} (d = ${G.fmt(G.dist3(A, C))} mm).` });
    } else if (isEdgeAB) {
      const rawA = parsed.points.A;
      const rawB = parsed.points.B;
      A = G.solvePointOnPlane(E, rawA);
      B = G.solvePointOnPlane(E, rawB);
      constructPointOnPlane(sb, monge, lA, rawA, A, traces);
      constructPointOnPlane(sb, monge, lB, rawB, B, traces);

      const edgeVec = G.sub3(B, A);
      const edgeLen = G.len3(edgeVec);
      if (edgeLen < 1e-4) throw new Error(`Tačke ${lA} i ${lB} se poklapaju.`);
      const uAB = G.norm3(edgeVec);
      const perpAB = G.norm3(G.cross3(nPl, uAB));
      const apothem = edgeLen / (2 * Math.tan(Math.PI / nSides));
      const midAB = G.scale3(G.add3(A, B), 0.5);
      S = G.add3(midAB, G.scale3(perpAB, apothem));
      notes.push({ level: 'info', text: `Središte osnove ${lS} izračunato iz brida ${lA}${lB} (a = ${G.fmt(edgeLen)} mm).` });
    } else {
      const rawS = parsed.points.S;
      const rawA = parsed.points.A;
      S = G.solvePointOnPlane(E, rawS);
      A = G.solvePointOnPlane(E, rawA);
      if (G.dist3(S, A) < 1e-4) throw new Error(`Tačke ${lS} i ${lA} se poklapaju.`);
      constructPointOnPlane(sb, monge, lS, rawS, S, traces);
      constructPointOnPlane(sb, monge, lA, rawA, A, traces);
    }

    // Build regular n-gon in 3D plane E
    const vecSA = G.sub3(A, S);
    const e1 = G.norm3(vecSA);
    const e2 = G.norm3(G.cross3(nPl, e1));
    const R3 = G.len3(vecSA);

    // Base vertex names (honor custom A, B labels if provided)
    const defaultBase = [...BASE_ALPHA].slice(0, nSides);
    const baseNames = defaultBase.map(k => lbl(parsed, k));
    const base3D = [];

    // If baseMode is edge_AB, ensure vertex[1] matches B exactly!
    let dirSign = 1;
    if (isEdgeAB && B) {
      const angStep = (2 * Math.PI) / nSides;
      const candPos = G.add3(S, G.add3(G.scale3(e1, R3 * Math.cos(angStep)), G.scale3(e2, R3 * Math.sin(angStep))));
      const candNeg = G.add3(S, G.add3(G.scale3(e1, R3 * Math.cos(-angStep)), G.scale3(e2, R3 * Math.sin(-angStep))));
      if (G.dist3(candNeg, B) < G.dist3(candPos, B)) dirSign = -1;
    }

    for (let i = 0; i < nSides; i++) {
      const ang = dirSign * (2 * Math.PI * i) / nSides;
      base3D.push(G.add3(S, G.add3(G.scale3(e1, R3 * Math.cos(ang)), G.scale3(e2, R3 * Math.sin(ang)))));
    }

    // Obaranje (skip if horizontal plane where H' is already true shape!)
    const isHorizontalPlane = !traces.hasH;
    const baseH = base3D.map(p => monge.H(p));

    let rabA = null, rabS = null;
    if (!isHorizontalPlane) {
      const sH = monge.H(S);
      const footS = G.footOnLine2(sH, traces.hA, traces.hB);
      let outDir = G.sub2(sH, footS);
      if (G.len2(outDir) < G.EPS) outDir = G.perp2(G.norm2(G.sub2(traces.hB, traces.hA)));
      else outDir = G.norm2(outDir);

      rabA = rabbatPoint(monge, A, traces.hA, traces.hB, outDir);
      rabS = rabbatPoint(monge, S, traces.hA, traces.hB, outDir);

      const aX = monge.X(A.x), aF = monge.F(A);
      const sX = monge.X(S.x), sF = monge.F(S);

      sb.addLine('Obaranje ravnine E', `Prenesi z(${lA}) = ${G.fmt(Math.abs(A.z))} mm paralelno sa eH' → ${lA}o`, `Uzmi visinu z(${lA}) iz 2. projekcije (od x-ose do ${lA}'') i nanesi je iz ${lA}' paralelno sa tragom eH' → ${lA}o.`, rabA.pH, rabA.pO, 'construction', '', {
        tool: 'ruler',
        parallel: { a: traces.hA, b: traces.hB, label: "∥ eH'" },
        measure: { a: aX, b: aF, label: `UZMI z=${G.fmt(Math.abs(A.z))} mm`, tool: 'compass', to: rabA.pO, destA: rabA.pH, destB: rabA.pO }
      });
      sb.addPoint('Obaranje ravnine E', `Označi tačku ${lA}o`, `Pomoćna tačka ${lA}o na visini z(${lA}) paralelno sa eH'.`, rabA.pO, `${lA}o`);
      sb.addLine('Obaranje ravnine E', `Povuci okomicu iz ${lA}' na eH' i produži`, `Postavi trokut pod 90° na trag eH' kroz ${lA}' i produži na stranu obaranja.`, rabA.foot, rabA.pTrue, 'construction', '', {
        tool: 'setsquare',
        perp: { at: rabA.foot, a: traces.hA, b: traces.hB, label: "⊥ eH'" }
      });
      sb.addLine('Obaranje ravnine E', `Spoji podnožje na eH' sa ${lA}o (priklonica po)`, `Dužina ove hipotenuze (po = ${G.fmt(rabA.trueDist)} mm) je prava udaljenost tačke ${lA} od traga eH'.`, rabA.foot, rabA.pO, 'trace', 'po', { tool: 'ruler' });
      sb.addArc('Obaranje ravnine E', `Šestarom prenesi po → (${lA})`, `Zabodi šestar u presjek na eH', otvori do ${lA}o (r = ${G.fmt(rabA.trueDist)} mm) i prenesi lukom na okomicu → (${lA}).`, rabA.foot, rabA.trueDist, rabA.pO, rabA.pTrue, 'arc');
      sb.addPoint('Obaranje ravnine E', `Označi oborenu tačku (${lA})`, `Pravi položaj vrha ${lA} u oborenoj ravnini.`, rabA.pTrue, `(${lA})`);

      sb.addLine('Obaranje ravnine E', `Prenesi z(${lS}) = ${G.fmt(Math.abs(S.z))} mm paralelno sa eH' → ${lS}o`, `Uzmi visinu z(${lS}) iz 2. projekcije (od x-ose do ${lS}'') i nanesi paralelno sa eH' iz ${lS}' → ${lS}o.`, rabS.pH, rabS.pO, 'construction', '', {
        tool: 'ruler',
        parallel: { a: traces.hA, b: traces.hB, label: "∥ eH'" },
        measure: { a: sX, b: sF, label: `UZMI z=${G.fmt(Math.abs(S.z))} mm`, tool: 'compass', to: rabS.pO, destA: rabS.pH, destB: rabS.pO }
      });
      sb.addPoint('Obaranje ravnine E', `Označi tačku ${lS}o`, `Pomoćna tačka ${lS}o za obaranje središta.`, rabS.pO, `${lS}o`);
      sb.addLine('Obaranje ravnine E', `Povuci okomicu iz ${lS}' na eH'`, `Postavi trokut pod 90° na eH' kroz ${lS}'.`, rabS.foot, rabS.pTrue, 'construction', '', {
        tool: 'setsquare',
        perp: { at: rabS.foot, a: traces.hA, b: traces.hB, label: "⊥ eH'" }
      });
      sb.addArc('Obaranje ravnine E', `Šestarom prenesi do ${lS}o → (${lS})`, `Zabodi šestar na eH', otvori do ${lS}o (r = ${G.fmt(rabS.trueDist)} mm) i prenesi na okomicu → (${lS}).`, rabS.foot, rabS.trueDist, rabS.pO, rabS.pTrue, 'arc');
      sb.addPoint('Obaranje ravnine E', `Označi oboreno središte (${lS})`, `Pravi položaj središta u oborenoj ravnini.`, rabS.pTrue, `(${lS})`);

      const Rtrue = G.dist2(rabS.pTrue, rabA.pTrue);
      sb.addCircle(
        'Prava veličina osnove u (E)',
        `Opiši kružnicu oko (${lS}) kroz (${lA}) (r = ${G.fmt(Rtrue)} mm)`,
        `Zabodi šestar u (${lS}), otvori do (${lA}) (r = ${G.fmt(Rtrue)} mm) i opiši kružnicu osnove.`,
        rabS.pTrue, Rtrue, 'circle'
      );

      const baseTrue2D = base3D.map(pt3 => rabbatPoint(monge, pt3, traces.hA, traces.hB, outDir).pTrue);
      const sideTrueLen = G.dist2(baseTrue2D[0], baseTrue2D[1]);
      for (let i = 1; i < nSides; i++) {
        sb.addPoint('Prava veličina osnove u (E)', `Označi oboreni vrh (${baseNames[i]})`, `Šestarom na kružnici odmjeri dužinu stranice a = ${G.fmt(sideTrueLen)} mm od (${baseNames[i - 1]}) → (${baseNames[i]}).`, baseTrue2D[i], `(${baseNames[i]})`, 'point', {
          measure: { a: baseTrue2D[0], b: baseTrue2D[1], label: `a = ${G.fmt(sideTrueLen)} mm`, tool: 'compass', to: baseTrue2D[i], destA: baseTrue2D[i - 1], destB: baseTrue2D[i] }
        });
      }
      for (let i = 0; i < nSides; i++) {
        const j = (i + 1) % nSides;
        sb.addLine('Prava veličina osnove u (E)', `Spoji (${baseNames[i]})–(${baseNames[j]}) u pravoj veličini`, `Stranica pravilne osnove a = ${G.fmt(G.dist2(baseTrue2D[i], baseTrue2D[j]))} mm.`, baseTrue2D[i], baseTrue2D[j], 'construction', '', { tool: 'ruler' });
      }

      for (let i = 1; i < nSides; i++) {
        const rab = rabbatPoint(monge, base3D[i], traces.hA, traces.hB, outDir);
        sb.addLine('Vraćanje osnove u 1. projekciju', `Okomica iz (${baseNames[i]}) na eH'`, `Postavi trokut pod 90° na eH' kroz (${baseNames[i]}) i povuci okomicu do traga.`, rab.pTrue, rab.foot, 'construction', '', {
          tool: 'setsquare',
          perp: { at: rab.foot, a: traces.hA, b: traces.hB, label: "⊥ eH'" }
        });
        sb.addArc('Vraćanje osnove u 1. projekciju', `Šestarom vrati (${baseNames[i]}) na priklonicu → ${baseNames[i]}o`, `Zabodi šestar na eH', otvori do (${baseNames[i]}) (r = ${G.fmt(rab.trueDist)} mm) i prenesi na paralelu sa po → ${baseNames[i]}o.`, rab.foot, rab.trueDist, rab.pTrue, rab.pO, 'arc');
        sb.addLine('Vraćanje osnove u 1. projekciju', `Iz ${baseNames[i]}o paralelno sa eH' → ${baseNames[i]}'`, `Prisloni lenjir uz eH', klizni do ${baseNames[i]}o i povuci paralelu do okomice iz (${baseNames[i]}) → ${baseNames[i]}'.`, rab.pO, rab.pH, 'construction', '', {
          tool: 'ruler',
          parallel: { a: traces.hA, b: traces.hB, label: "∥ eH'" }
        });
        sb.addPoint('Vraćanje osnove u 1. projekciju', `Označi ${baseNames[i]}'`, `Presjek paralele i okomice daje prvu projekciju vrha ${baseNames[i]}'.`, rab.pH, `${baseNames[i]}'`);
      }
    } else {
      // Horizontal plane: H' is already true shape
      sb.addCircle('Osnova u horizontalnoj ravnini', `Opiši kružnicu oko ${lS}' kroz ${lA}' (r = ${G.fmt(R3)} mm)`, `Ravnina je horizontalna, pa je osnova u 1. projekciji u pravoj veličini.`, monge.H(S), R3, 'circle');
      for (let i = 1; i < nSides; i++) {
        sb.addPoint('Osnova u horizontalnoj ravnini', `Označi vrh ${baseNames[i]}'`, `Vrh pravilne osnove u 1. projekciji.`, baseH[i], `${baseNames[i]}'`);
      }
    }

    // Build 3D solid top/apex vertices & faces
    const edgeLen = G.dist3(base3D[0], base3D[1]);
    let height = parsed.v;
    if (!height) {
      if (parsed.solid === 'tetraedar' || parsed.solid === 'oktaedar') height = edgeLen * Math.sqrt(2 / 3);
      else height = edgeLen;
    }

    let allVerts3D = [...base3D];
    let allNames = [...baseNames];
    let faces = [];

    if (parsed.solid === 'piramida' || parsed.solid === 'tetraedar') {
      const isOblique = Boolean(parsed.isOblique && parsed.solid === 'piramida' && parsed.points.V);
      const V3 = isOblique ? parsed.points.V : G.add3(S, G.scale3(nPl, height));
      const vName = parsed.solid === 'tetraedar' ? lbl(parsed, 'D') : lV;
      allVerts3D.push(V3);
      allNames.push(vName);
      const vH = monge.H(V3);

      if (isOblique) {
        sb.addMongePoint('Vrh kose piramide', vName, V3, true);
      } else {
        if (rabS) {
          const dirPo = G.norm2(G.sub2(rabS.pO, rabS.foot));
          let perpPo = G.perp2(dirPo);
          if (G.dot2(G.sub2(vH, rabS.pH), perpPo) < 0) perpPo = G.scale2(perpPo, -1);
          const Vo = G.add2(rabS.pO, G.scale2(perpPo, height));
          sb.addLine('Visina tijela (1. projekcija)', `Okomica na po iz ${lS}o dužine v = ${G.fmt(height)} mm -> ${vName}o`, `Nanesi visinu v = ${G.fmt(height)} mm okomito na priklonicu po.`, rabS.pO, Vo, 'construction');
          sb.addLine('Visina tijela (1. projekcija)', `Iz ${vName}o paralelno sa eH' -> ${vName}'`, `Paralela sa eH' do okomice iz ${lS}' daje ${vName}'.`, Vo, vH, 'construction');
        }
        sb.addPoint('Visina tijela (1. projekcija)', `Označi vrh ${vName}'`, `Prva projekcija vrha ${vName}.`, vH, `${vName}'`);
      }

      faces.push(baseNames.map((_, idx) => idx));
      for (let i = 0; i < nSides; i++) faces.push([i, (i + 1) % nSides, nSides]);
    } else if (parsed.solid === 'oktaedar') {
      // Regular octahedron with face ABC in plane E: opposite rotated face DEF at height a*sqrt(2/3)
      const topNames = ['D', 'E', 'F'].map(k => lbl(parsed, k));
      for (let i = 0; i < 3; i++) {
        const opp = G.add3(
          { x: 2 * S.x - base3D[i].x, y: 2 * S.y - base3D[i].y, z: 2 * S.z - base3D[i].z },
          G.scale3(nPl, height)
        );
        allVerts3D.push(opp);
        allNames.push(topNames[i]);
        const oH = monge.H(opp);
        sb.addLine('Gornja strana oktaedra (1. projekcija)', `Konstruiši vrh ${topNames[i]}' (visina h = ${G.fmt(height)} mm)`, `Nasuprotni vrh pravilnog oktaedra na visini a·√(2/3) = ${G.fmt(height)} mm iznad ravnine ${lE}.`, monge.H(S), oH, 'construction');
        sb.addPoint('Gornja strana oktaedra (1. projekcija)', `Označi vrh ${topNames[i]}'`, `Prva projekcija vrha ${topNames[i]}.`, oH, `${topNames[i]}'`);
      }
      faces = [
        [0, 1, 2], [3, 4, 5],
        [0, 1, 5], [1, 2, 3], [2, 0, 4],
        [3, 4, 2], [4, 5, 0], [5, 3, 1]
      ];
    } else if (parsed.solid === 'zarubljena_piramida') {
      const ratio = (typeof parsed.topRatio === 'number' && isFinite(parsed.topRatio)) ? parsed.topRatio : 0.5;
      const topCenter = G.add3(S, G.scale3(nPl, height));
      const topNames = [...BASE_ALPHA].slice(nSides, 2 * nSides).map(k => lbl(parsed, k));
      for (let i = 0; i < nSides; i++) {
        const radial = G.sub3(base3D[i], S);
        const topPt = G.add3(topCenter, G.scale3(radial, ratio));
        allVerts3D.push(topPt);
        allNames.push(topNames[i]);
        const tH = monge.H(topPt);
        sb.addLine('Gornja osnova zarubljene piramide', `Konstruiši vrh ${topNames[i]}' (v = ${G.fmt(height)} mm, omjer ${ratio})`, `Gornji vrh zarubljene piramide na visini v = ${G.fmt(height)} mm.`, baseH[i], tH, 'construction');
        sb.addPoint('Gornja osnova zarubljene piramide', `Označi vrh ${topNames[i]}'`, `Prva projekcija vrha ${topNames[i]}.`, tH, `${topNames[i]}'`);
      }
      faces.push(baseNames.map((_, idx) => idx));
      faces.push(topNames.map((_, idx) => nSides + idx));
      for (let i = 0; i < nSides; i++) {
        const j = (i + 1) % nSides;
        faces.push([i, j, nSides + j, nSides + i]);
      }
    } else {
      // Kocka / Prizma (uspravna ili kosa preko gornjeg centra V)
      const isObliquePrism = Boolean(parsed.isOblique && parsed.solid === 'prizma' && parsed.points.V);
      const shiftVec = isObliquePrism ? G.sub3(parsed.points.V, S) : G.scale3(nPl, height);
      const topDefault = [...BASE_ALPHA].slice(nSides, 2 * nSides);
      const topLetters = topDefault.map(k => lbl(parsed, k));
      const E3 = G.add3(base3D[0], shiftVec);
      const eH = monge.H(E3);

      if (isObliquePrism) {
        sb.addMongePoint('Osa kose prizme', lV, parsed.points.V, true);
        sb.addLine('Gornja osnova (1. projekcija)', `Transliraj ${baseNames[0]}' paralelno sa ${lS}'${lV}' -> ${topLetters[0]}'`, `Pomak za vektor ose ${lS}${lV}.`, baseH[0], eH, 'construction');
      } else if (rabA) {
        const dirPo = G.norm2(G.sub2(rabA.pO, rabA.foot));
        let perpPo = G.perp2(dirPo);
        if (G.dot2(G.sub2(eH, rabA.pH), perpPo) < 0) perpPo = G.scale2(perpPo, -1);
        const Eo = G.add2(rabA.pO, G.scale2(perpPo, height));
        sb.addLine('Gornja osnova (1. projekcija)', `Okomica na po iz ${lA}o dužine ${G.fmt(height)} mm → ${topLetters[0]}o`, `Postavi trokut pod 90° na priklonicu po u tački ${lA}o i nanesi dužinu ${G.fmt(height)} mm → ${topLetters[0]}o.`, rabA.pO, Eo, 'construction', '', {
          tool: 'setsquare',
          perp: { at: rabA.pO, a: rabA.foot, b: rabA.pO, label: '⊥ po' }
        });
        sb.addLine('Gornja osnova (1. projekcija)', `Iz ${topLetters[0]}o paralelno sa eH' → ${topLetters[0]}'`, `Prisloni lenjir uz eH', klizni do ${topLetters[0]}o i povuci paralelu do okomice iz ${lA}' → ${topLetters[0]}'.`, Eo, eH, 'construction', '', {
          tool: 'ruler',
          parallel: { a: traces.hA, b: traces.hB, label: "∥ eH'" }
        });
      }
      sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${topLetters[0]}'`, `Prva projekcija vrha ${topLetters[0]}.`, eH, `${topLetters[0]}'`);

      allVerts3D.push(E3);
      allNames.push(topLetters[0]);

      const projEdgeLen = G.dist2(baseH[0], eH);
      for (let i = 1; i < nSides; i++) {
        const top3 = G.add3(base3D[i], shiftVec);
        allVerts3D.push(top3);
        allNames.push(topLetters[i]);
        const tH = monge.H(top3);
        sb.addLine('Gornja osnova (1. projekcija)', `Iz ${baseNames[i]}' paralelno sa ${baseNames[0]}'${topLetters[0]}' (d = ${G.fmt(projEdgeLen)} mm) → ${topLetters[i]}'`, `Prisloni lenjir uz ${baseNames[0]}'${topLetters[0]}', klizni do ${baseNames[i]}' i šestarom prenesi istu dužinu (${G.fmt(projEdgeLen)} mm) → ${topLetters[i]}'.`, baseH[i], tH, 'construction', '', {
          tool: 'ruler',
          parallel: { a: baseH[0], b: eH, label: `∥ ${baseNames[0]}'${topLetters[0]}'` },
          measure: { a: baseH[0], b: eH, label: `UZMI d=${G.fmt(projEdgeLen)} mm`, tool: 'compass', to: tH, destA: baseH[i], destB: tH }
        });
        sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${topLetters[i]}'`, `Prva projekcija vrha ${topLetters[i]}.`, tH, `${topLetters[i]}'`);
      }

      faces.push(baseNames.map((_, idx) => idx));
      faces.push(topLetters.map((_, idx) => nSides + idx));
      for (let i = 0; i < nSides; i++) {
        const j = (i + 1) % nSides;
        faces.push([i, j, nSides + j, nSides + i]);
      }
    }

    const allH = allVerts3D.map(v => monge.H(v));
    const allF = allVerts3D.map(v => monge.F(v));
    emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, allNames, "'", G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 0, z: 1 }));

    const startLift = isEdgeAB ? 2 : 1;
    for (let i = startLift; i < allVerts3D.length; i++) {
      sb.addLine('Podizanje u 2. projekciju (F)', `Podigni vertikalu iz ${allNames[i]}' u 2. projekciju`, `Iz ${allNames[i]}' povuci vertikalu na visinu z = ${G.fmt(allVerts3D[i].z)} mm.`, allH[i], allF[i], 'construction');
      sb.addPoint('Podizanje u 2. projekciju (F)', `Označi ${allNames[i]}''`, `Druga projekcija vrha ${allNames[i]}.`, allF[i], `${allNames[i]}''`);
    }

    emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, allNames, "''", G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 1, z: 0 }));

    const fmtE = v => (isFinite(v) ? G.fmt(v) : '∞');
    return {
      title: `${parsed.label} — ${lE}(${fmtE(E.ex)}, ${fmtE(E.ey)}, ${fmtE(E.ez)})`,
      notes,
      monge,
      steps: sb.steps,
      result3D: { names: allNames, verts: allVerts3D, faces }
    };
  }

  // ========================================================================
  // SOLVER 2: PIRAMIDA / PRIZMA SA OSOM SV (DODIRUJE H ili F, BRIDOM ili VRHOM)
  // ========================================================================
  function solvePyramidAxisSV(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const S = parsed.points.S;
    const V = parsed.points.V;
    const lS = lbl(parsed, 'S');
    const lV = lbl(parsed, 'V');
    const nSides = parsed.nSides || 6;
    const touchF = parsed.touchPlane === 'F';
    const byVertex = parsed.touchMode === 'vertex';

    sb.addMongeAxes(85, 170, 125, 130);

    sb.addMongePoint(`Osa ${lS}${lV}`, lS, S, true);
    sb.addMongePoint(`Osa ${lS}${lV}`, lV, V, true);

    const sH = monge.H(S), sF = monge.F(S);
    const vH = monge.H(V), vF = monge.F(V);

    sb.addLine(`Osa ${lS}${lV}`, `Spoji ${lS}' i ${lV}' (1. projekcija ose)`, `Spoji ${lS}' i ${lV}' tankom linijom.`, sH, vH, 'construction', `${lS}'${lV}'`);
    sb.addLine(`Osa ${lS}${lV}`, `Spoji ${lS}'' i ${lV}'' (2. projekcija ose)`, `Spoji ${lS}'' i ${lV}'' tankom linijom.`, sF, vF, 'construction', `${lS}''${lV}''`);

    // Exact 3D plane E through S perpendicular to axis SV: dot(nPl, P - S) = 0
    const axis3D = G.sub3(V, S);
    const nPl = G.norm3(axis3D);
    const dPl = G.dot3(nPl, S);

    // Intersection line of plane E with touch plane (H: z=0 or F: y=0)
    // For H (z=0): nx*x + ny*y = dPl -> line direction eU3D = norm(-ny, nx, 0)
    // For F (y=0): nx*x + nz*z = dPl -> line direction eU3D = norm(-nz, 0, nx)
    let eU3D, foot3D, p0Len;
    if (!touchF) {
      const denom2 = nPl.x * nPl.x + nPl.y * nPl.y;
      if (denom2 < 1e-6) throw new Error('Osa SV je vertikalna — ravnina osnove ne siječe horizontalnicu H.');
      // Closest point on line {nx*x + ny*y = dPl, z = 0} to S in 3D!
      // Point on trace directly along slope from S: S - (S.z / (1 - nz^2)) * (nPl x eU3D)
      eU3D = G.norm3({ x: -nPl.y, y: nPl.x, z: 0 });
      // Direction in plane E perpendicular to eU3D:
      const eSlope = G.norm3(G.cross3(nPl, eU3D));
      // Solve (S + t*eSlope).z = 0 -> t = -S.z / eSlope.z
      const tHit = -S.z / eSlope.z;
      foot3D = G.add3(S, G.scale3(eSlope, tHit));
      p0Len = Math.abs(tHit);
    } else {
      const denom2 = nPl.x * nPl.x + nPl.z * nPl.z;
      if (denom2 < 1e-6) throw new Error('Osa SV je okomita na F — ravnina osnove ne siječe frontalnicu F.');
      eU3D = G.norm3({ x: -nPl.z, y: 0, z: nPl.x });
      const eSlope = G.norm3(G.cross3(nPl, eU3D));
      const tHit = -S.y / eSlope.y;
      foot3D = G.add3(S, G.scale3(eSlope, tHit));
      p0Len = Math.abs(tHit);
    }

    if (p0Len < 0.5) {
      throw new Error(`Središte ${lS} leži na samom tragu ravnine — poluprečnik osnove bi bio 0.`);
    }

    // Draw traces eH' and eF'' cleanly from exact 3D plane equation (works even when S.x === V.x!)
    const tracePt1 = G.add3(foot3D, G.scale3(eU3D, -55));
    const tracePt2 = G.add3(foot3D, G.scale3(eU3D, 75));
    const foot2D = touchF ? monge.F(foot3D) : monge.H(foot3D);
    const tA2D = touchF ? monge.F(tracePt1) : monge.H(tracePt1);
    const tB2D = touchF ? monge.F(tracePt2) : monge.H(tracePt2);

    // Ex on x-axis if nx != 0
    if (Math.abs(nPl.x) > 1e-5) {
      const exVal = dPl / nPl.x;
      const pEx = monge.X(exVal);
      if (pEx.x >= -150 && pEx.x <= G.A3_W + 150) {
        sb.addPoint(`Ravnina osnove E ⊥ ${lS}${lV}`, 'Označi presjek Ex', `Presjek ravnine E sa x-osom (x = ${G.fmt(exVal)} mm).`, pEx, 'Ex');
      }
    }

    sb.addLine(
      `Ravnina osnove E ⊥ ${lS}${lV}`,
      touchF ? `Povuci trag eF'' okomito na ${lS}''${lV}''` : `Povuci trag eH' okomito na ${lS}'${lV}'`,
      `Trag ravnine E u ravnini dodira (${touchF ? 'F' : 'H'}), okomit na projekciju ose.`,
      tA2D, tB2D, 'trace', touchF ? "eF''" : "eH'"
    );

    // Draw the second trace too
    if (!touchF && Math.abs(nPl.x) + Math.abs(nPl.z) > 1e-5) {
      const uF3 = G.norm3({ x: -nPl.z, y: 0, z: nPl.x });
      const fSeed = Math.abs(nPl.x) > 1e-5 ? { x: dPl / nPl.x, y: 0, z: 0 } : { x: S.x, y: 0, z: dPl / nPl.z };
      const fA = monge.F(G.add3(fSeed, G.scale3(uF3, -45)));
      const fB = monge.F(G.add3(fSeed, G.scale3(uF3, 75)));
      sb.addLine(`Ravnina osnove E ⊥ ${lS}${lV}`, `Povuci drugi trag eF'' okomito na ${lS}''${lV}''`, `Frontalni trag ravnine E.`, fA, fB, 'trace', "eF''");
    } else if (touchF && Math.abs(nPl.x) + Math.abs(nPl.y) > 1e-5) {
      const uH3 = G.norm3({ x: -nPl.y, y: nPl.x, z: 0 });
      const hSeed = Math.abs(nPl.x) > 1e-5 ? { x: dPl / nPl.x, y: 0, z: 0 } : { x: S.x, y: dPl / nPl.y, z: 0 };
      const hA = monge.H(G.add3(hSeed, G.scale3(uH3, -45)));
      const hB = monge.H(G.add3(hSeed, G.scale3(uH3, 75)));
      sb.addLine(`Ravnina osnove E ⊥ ${lS}${lV}`, `Povuci prvi trag eH' okomito na ${lS}'${lV}'`, `Horizontalni trag ravnine E.`, hA, hB, 'trace', "eH'");
    }

    // Obaranje središta S u ravninu dodira (H ili F)
    const sProj = touchF ? sF : sH;
    const uTrace2D = G.norm2(G.sub2(tB2D, tA2D));
    const liftCoord = touchF ? Math.abs(S.y) : Math.abs(S.z);
    const So = G.add2(sProj, G.scale2(uTrace2D, liftCoord));
    let dirOut = G.sub2(sProj, foot2D);
    if (G.len2(dirOut) < G.EPS) dirOut = G.perp2(uTrace2D);
    else dirOut = G.norm2(dirOut);
    const Strue = G.add2(foot2D, G.scale2(dirOut, p0Len));

    sb.addLine(`Obaranje središta ${lS}`, `Nanesi ${touchF ? 'y' : 'z'}(${lS}) = ${G.fmt(liftCoord)} mm -> ${lS}o`, `Paralelno sa tragom nanesi ${G.fmt(liftCoord)} mm -> ${lS}o.`, sProj, So, 'construction');
    sb.addPoint(`Obaranje središta ${lS}`, `Označi ${lS}o`, `Pomoćna tačka ${lS}o za određivanje priklonice po.`, So, `${lS}o`);
    sb.addLine(`Obaranje središta ${lS}`, `Spoji ${lS}o sa podnožjem na tragu (po = ${G.fmt(p0Len)} mm)`, `Prava udaljenost središta od traga iznosi po = ${G.fmt(p0Len)} mm.`, foot2D, So, 'trace', 'po');
    sb.addArc(`Obaranje središta ${lS}`, `Šestarom prenesi po -> (${lS})`, `Prenesi šestarom r = ${G.fmt(p0Len)} mm na okomicu -> (${lS}).`, foot2D, p0Len, So, Strue, 'arc');
    sb.addPoint(`Obaranje središta ${lS}`, `Označi oboreno središte (${lS})`, `Pravi položaj središta osnove (${lS}).`, Strue, `(${lS})`);

    // Circumradius: if touching by edge -> apothem = p0Len => R = p0Len / cos(pi/n); if by vertex -> R = p0Len!
    const halfSector = Math.PI / nSides;
    const Rcirc = byVertex ? p0Len : (p0Len / Math.cos(halfSector));

    sb.addCircle(
      'Prava veličina osnove u (E)',
      `Opiši kružnicu oko (${lS}) poluprečnika r = ${G.fmt(Rcirc)} mm`,
      byVertex
        ? `Osnova vrhom dodiruje ${touchF ? 'F' : 'H'}, pa je poluprečnik kružnice r = po = ${G.fmt(Rcirc)} mm.`
        : `Osnova bridom dodiruje ${touchF ? 'F' : 'H'}, pa je apotema po = ${G.fmt(p0Len)} mm i poluprečnik r = ${G.fmt(Rcirc)} mm.`,
      Strue, Rcirc, 'circle'
    );

    const eV3D = G.norm3(G.sub3(S, foot3D));
    const baseNames = [...BASE_ALPHA].slice(0, nSides).map(k => lbl(parsed, k));
    const base3D = [];
    const baseTrue2D = [];

    for (let k = 0; k < nSides; k++) {
      const startAng = byVertex ? 0 : -halfSector;
      const theta = startAng - k * (2 * Math.PI / nSides);
      const compV = -Rcirc * Math.cos(theta);
      const compU = Rcirc * Math.sin(theta);
      base3D.push(G.add3(S, G.add3(G.scale3(eV3D, compV), G.scale3(eU3D, compU))));
      baseTrue2D.push(G.add2(Strue, G.add2(G.scale2(dirOut, compV), G.scale2(uTrace2D, compU))));
    }

    for (let i = 0; i < nSides; i++) {
      const touches = byVertex ? (i === 0) : (i === 0 || i === nSides - 1);
      sb.addPoint(
        'Prava veličina osnove u (E)',
        `Označi oboreni vrh (${baseNames[i]})`,
        touches ? `Vrh (${baseNames[i]}) leži direktno na tragu (dodiruje ${touchF ? 'F' : 'H'}).` : `Vrh pravilnog ${nSides}-ugla na kružnici.`,
        baseTrue2D[i], `(${baseNames[i]})`
      );
    }
    for (let i = 0; i < nSides; i++) {
      const j = (i + 1) % nSides;
      sb.addLine('Prava veličina osnove u (E)', `Spoji (${baseNames[i]})–(${baseNames[j]})`, `Brid osnove a = ${G.fmt(G.dist2(baseTrue2D[i], baseTrue2D[j]))} mm.`, baseTrue2D[i], baseTrue2D[j], 'construction');
    }

    const baseH = base3D.map(p => monge.H(p));
    const baseF = base3D.map(p => monge.F(p));

    // Return base into primary projection (H if touch H, F if touch F)
    const primProj = touchF ? baseF : baseH;
    const primSuf = touchF ? "''" : "'";
    const primPhase = touchF ? '2. projekcija (F)' : '1. projekcija (H)';
    for (let i = 0; i < nSides; i++) {
      const distZero = touchF ? Math.abs(base3D[i].y) : Math.abs(base3D[i].z);
      if (distZero < 0.2) {
        sb.addPoint(primPhase, `${baseNames[i]}${primSuf} se poklapa sa (${baseNames[i]})`, `Tačka leži na tragu ravnine.`, primProj[i], `${baseNames[i]}${primSuf}`);
      } else {
        sb.addLine(primPhase, `Okomica iz (${baseNames[i]}) na trag -> ${baseNames[i]}${primSuf}`, `Vraćanje vrha iz obaranja na okomicu na trag.`, baseTrue2D[i], primProj[i], 'construction');
        sb.addPoint(primPhase, `Označi vrh ${baseNames[i]}${primSuf}`, `Projekcija vrha ${baseNames[i]}.`, primProj[i], `${baseNames[i]}${primSuf}`);
      }
    }

    // Assemble full solid
    let allVerts3D = [...base3D];
    let allNames = [...baseNames];
    let faces = [];

    if (parsed.isPrismBody) {
      const topLetters = baseNames.map(nm => `${nm}1`);
      const shift = G.sub3(V, S);
      base3D.forEach((b, i) => {
        allVerts3D.push(G.add3(b, shift));
        allNames.push(topLetters[i]);
      });
      faces.push(baseNames.map((_, idx) => idx));
      faces.push(topLetters.map((_, idx) => nSides + idx));
      for (let i = 0; i < nSides; i++) {
        const j = (i + 1) % nSides;
        faces.push([i, j, nSides + j, nSides + i]);
      }
    } else {
      allVerts3D.push(V);
      allNames.push(lV);
      faces.push(baseNames.map((_, idx) => idx));
      for (let i = 0; i < nSides; i++) faces.push([i, (i + 1) % nSides, nSides]);
    }

    const allH = allVerts3D.map(v => monge.H(v));
    const allF = allVerts3D.map(v => monge.F(v));

    emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, allNames, "'", G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 0, z: 1 }));

    const secPhase = touchF ? '1. projekcija (H)' : '2. projekcija (F)';
    const secSuf = touchF ? "'" : "''";
    for (let i = 0; i < nSides; i++) {
      sb.addLine(secPhase, `Ordinata za ${baseNames[i]}${secSuf}`, `Prenesi vrh ${baseNames[i]} u drugu projekciju.`, baseH[i], baseF[i], 'construction');
      sb.addPoint(secPhase, `Označi ${baseNames[i]}${secSuf}`, `Projekcija vrha ${baseNames[i]}.`, touchF ? baseH[i] : baseF[i], `${baseNames[i]}${secSuf}`);
    }

    emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, allNames, "''", G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 1, z: 0 }));

    return {
      title: `${parsed.label} — ${lS}(${S.x},${S.y},${S.z}), ${lV}(${V.x},${V.y},${V.z})`,
      monge,
      steps: sb.steps,
      result3D: { names: allNames, verts: allVerts3D, faces }
    };
  }

  // ========================================================================
  // SOLVER 3: TIJELO SA BRIDOM NA PRAVCU p(M,N) I VRHOM A (bilo gdje u 3D!)
  // Podržava: tetraedar, kocka, prizma (3..6), piramida (3..6)
  // ========================================================================
  function solveSolidEdgeLine(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const A = parsed.points.A;
    const M = parsed.points.M;
    const N = parsed.points.N;
    const lA = lbl(parsed, 'A');
    const lM = lbl(parsed, 'M');
    const lN = lbl(parsed, 'N');

    let solidKind = parsed.solid || (parsed.type === 'tetrahedron_edge_line' ? 'tetraedar' : 'kocka');
    let nSides = parsed.nSides || (solidKind === 'tetraedar' ? 3 : 4);
    if (solidKind === 'tetraedar') nSides = 3;
    if (solidKind === 'kocka' || solidKind === 'heksaedar') nSides = 4;

    sb.addMongeAxes(85, 165, 125, 130);

    sb.addMongePoint('Zadani elementi', lA, A, true);
    sb.addMongePoint('Zadani elementi', lM, M, true);
    sb.addMongePoint('Zadani elementi', lN, N, true);

    const mH = monge.H(M), mF = monge.F(M);
    const nH = monge.H(N), nF = monge.F(N);

    const dP = G.sub3(N, M);
    const uP = G.norm3(dP);
    const tFoot = G.dot3(G.sub3(A, M), uP);
    const Foot3 = G.add3(M, G.scale3(uP, tFoot));
    const hDist = G.dist3(A, Foot3);
    if (hDist < 0.5) {
      throw new Error(`Tačka ${lA} leži na pravcu p(${lM},${lN}) — ne definiše ravninu osnove.`);
    }

    // Exact 3D base plane normal
    let nPl = G.norm3(G.cross3(G.sub3(Foot3, A), uP));
    if (nPl.z < -G.EPS || (Math.abs(nPl.z) <= G.EPS && nPl.y < -G.EPS)) nPl = G.scale3(nPl, -1);

    // Draw p' and p'' + traces safely (works even if p is horizontal or frontal!)
    const hasPF = Math.abs(dP.y) > 1e-4;
    const hasPH = Math.abs(dP.z) > 1e-4;
    const PF3 = hasPF ? G.add3(M, G.scale3(dP, -M.y / dP.y)) : null;
    const PH3 = hasPH ? G.add3(M, G.scale3(dP, -M.z / dP.z)) : null;

    sb.addLine('Pravac p i ravnina osnove', `Spoji ${lM}'${lN}' (prva projekcija pravca p)`, `Prva projekcija pravca p(${lM},${lN}).`, mH, nH, 'construction', "p'");
    sb.addLine('Pravac p i ravnina osnove', `Spoji ${lM}''${lN}'' (druga projekcija pravca p)`, `Druga projekcija pravca p(${lM},${lN}).`, mF, nF, 'construction', "p''");

    if (PF3 && G.dist2(mH, monge.H(PF3)) < 350) {
      sb.addPoint('Pravac p i ravnina osnove', "Označi frontalni prodor PF''", `Frontalni prodor pravca p (y = 0).`, monge.F(PF3), "PF''");
    }
    if (PH3 && G.dist2(mF, monge.F(PH3)) < 350) {
      sb.addPoint('Pravac p i ravnina osnove', "Označi horizontalni prodor PH'", `Horizontalni prodor pravca p (z = 0).`, monge.H(PH3), "PH'");
    }

    // Plane E traces from exact 3D plane equation dot(nPl, P - A) = 0
    const dPlane = G.dot3(nPl, A);
    const traceE = {
      ex: Math.abs(nPl.x) > 1e-5 ? dPlane / nPl.x : Infinity,
      ey: Math.abs(nPl.y) > 1e-5 ? dPlane / nPl.y : Infinity,
      ez: Math.abs(nPl.z) > 1e-5 ? dPlane / nPl.z : Infinity
    };
    // Guard plane through origin (dPlane ≈ 0)
    if (Math.abs(dPlane) > 1e-4) {
      const pEx = isFinite(traceE.ex) ? monge.X(traceE.ex) : null;
      const pEy = isFinite(traceE.ey) ? monge.Y(traceE.ey) : null;
      const pEz = isFinite(traceE.ez) ? monge.Z(traceE.ez) : null;
      if (pEx && pEz && G.dist2(pEx, pEz) < 600) {
        const extF = G.extendSeg2(pEx, pEz, 15, 25);
        sb.addLine('Pravac p i ravnina osnove', "Povuci drugi trag eF'' ravnine E(p, A)", `Drugi trag ravnine osnove definisane pravcem p i tačkom ${lA}.`, extF[0], extF[1], 'trace', "eF''");
      }
      if (pEx && pEy && G.dist2(pEx, pEy) < 600) {
        const extH = G.extendSeg2(pEx, pEy, 15, 35);
        sb.addLine('Pravac p i ravnina osnove', "Povuci prvi trag eH' ravnine E(p, A)", `Prvi trag ravnine osnove definisane pravcem p i tačkom ${lA}.`, extH[0], extH[1], 'trace', "eH'");
      }
    }

    // Construct exact 3D base polygon with one edge on line p(M,N) and vertex A in plane E
    const uPerp = G.norm3(G.sub3(A, Foot3)); // unit vector in plane E from line p toward A (length hDist)
    let base3D = [];
    let edgeLen = hDist;

    if (nSides === 3) {
      // Equilateral triangle ABC: A is opposite to edge BC on p(M,N), altitude = hDist
      edgeLen = (hDist * 2) / Math.sqrt(3);
      const B = G.add3(Foot3, G.scale3(uP, -edgeLen / 2));
      const C = G.add3(Foot3, G.scale3(uP, edgeLen / 2));
      base3D = [A, B, C];
    } else if (nSides === 4) {
      // Square ABCD: B = foot of A on p, C along p at distance a = hDist, D = A + a*uP
      edgeLen = hDist;
      const B = Foot3;
      const C = G.add3(B, G.scale3(uP, edgeLen));
      const D = G.add3(A, G.scale3(uP, edgeLen));
      base3D = [A, B, C, D];
    } else {
      // General regular n-gon (n=5, 6): edge lies on p(M,N), vertex A is farthest/opposite point at distance hDist from edge!
      // For even n: distance from opposite vertex/edge = 2 * apothem => apothem = hDist / 2
      // For odd n: distance from opposite vertex to base edge = R + apothem = R*(1 + cos(pi/n))
      const apothem = (nSides % 2 === 0)
        ? (hDist / 2)
        : (hDist * Math.cos(Math.PI / nSides)) / (1 + Math.cos(Math.PI / nSides));
      const Rcirc = apothem / Math.cos(Math.PI / nSides);
      edgeLen = 2 * apothem * Math.tan(Math.PI / nSides);
      const S = G.add3(Foot3, G.scale3(uPerp, apothem));
      const halfSec = Math.PI / nSides;
      for (let k = 0; k < nSides; k++) {
        // Place vertices symmetrically with edge (n-1, 0) on line p
        const th = -halfSec - k * (2 * Math.PI / nSides);
        const compPerp = -Rcirc * Math.cos(th);
        const compP = Rcirc * Math.sin(th);
        base3D.push(G.add3(S, G.add3(G.scale3(uPerp, compPerp), G.scale3(uP, compP))));
      }
    }

    // Center of base
    const S3 = base3D.reduce((acc, p) => G.add3(acc, p), { x: 0, y: 0, z: 0 });
    S3.x /= nSides; S3.y /= nSides; S3.z /= nSides;

    const baseNames = [...BASE_ALPHA].slice(0, nSides).map(k => lbl(parsed, k));
    let verts = [...base3D];
    let names = [...baseNames];
    let faces = [];

    if (solidKind === 'tetraedar') {
      const hTet = edgeLen * Math.sqrt(2 / 3);
      const D3 = G.add3(S3, G.scale3(nPl, hTet));
      verts.push(D3);
      names.push(lbl(parsed, 'D'));
      faces = [[0, 1, 2], [0, 1, 3], [1, 2, 3], [2, 0, 3]];
    } else if (solidKind === 'piramida') {
      const hPyr = parsed.v || edgeLen * 1.4;
      const V3 = G.add3(S3, G.scale3(nPl, hPyr));
      verts.push(V3);
      names.push(lbl(parsed, 'V'));
      faces.push(baseNames.map((_, idx) => idx));
      for (let i = 0; i < nSides; i++) faces.push([i, (i + 1) % nSides, nSides]);
    } else {
      // Kocka or Prizma
      const hPrism = solidKind === 'kocka' ? edgeLen : (parsed.v || edgeLen * 1.3);
      const topNames = [...BASE_ALPHA].slice(nSides, 2 * nSides).map(k => lbl(parsed, k));
      base3D.forEach((b, i) => {
        verts.push(G.add3(b, G.scale3(nPl, hPrism)));
        names.push(topNames[i]);
      });
      faces.push(baseNames.map((_, idx) => idx));
      faces.push(topNames.map((_, idx) => nSides + idx));
      for (let i = 0; i < nSides; i++) {
        const j = (i + 1) % nSides;
        faces.push([i, j, nSides + j, nSides + i]);
      }
    }

    // Draw full explicit obaranje of plane E(p, A) so EVERY vertex B, C, D... is visibly constructed!
    const allH = verts.map(v => monge.H(v));
    const allF = verts.map(v => monge.F(v));

    // Find valid horizontal trace eH' for obaranje (if plane is non-horizontal)
    const pEx2 = (Math.abs(dPlane) > 1e-4 && isFinite(traceE.ex)) ? monge.X(traceE.ex) : null;
    const pEy2 = (Math.abs(dPlane) > 1e-4 && isFinite(traceE.ey)) ? monge.Y(traceE.ey) : null;
    let ehA = null, ehB = null;
    if (pEx2 && pEy2 && G.dist2(pEx2, pEy2) > 1 && G.dist2(pEx2, pEy2) < 600) {
      [ehA, ehB] = G.extendSeg2(pEx2, pEy2, 20, 40);
    } else if (PH3 && Math.abs(nPl.x) + Math.abs(nPl.y) > 1e-4) {
      const uH = G.norm2({ x: -nPl.y, y: nPl.x });
      ehA = G.sub2(monge.H(PH3), G.scale2(uH, 60));
      ehB = G.add2(monge.H(PH3), G.scale2(uH, 60));
    }

    if (ehA && ehB) {
      const aH0 = monge.H(A);
      const footA0 = G.footOnLine2(aH0, ehA, ehB);
      let oDir = G.sub2(aH0, footA0);
      if (G.len2(oDir) < G.EPS) oDir = G.perp2(G.norm2(G.sub2(ehB, ehA)));
      else oDir = G.norm2(oDir);

      const rabA = rabbatPoint(monge, A, ehA, ehB, oDir);
      const rabBase = base3D.map(pt => rabbatPoint(monge, pt, ehA, ehB, oDir));

      // Obaranje A -> (A)
      sb.addLine('Obaranje ravnine osnove (E)', `Prenesi z(${lA}) = ${G.fmt(Math.abs(A.z))} mm ∥ eH' → ${lA}o`, `Uzmi visinu z(${lA}) iz 2. projekcije (od x-ose do ${lA}'') i nanesi paralelno sa eH' iz ${lA}' → ${lA}o.`, rabA.pH, rabA.pO, 'construction', '', {
        tool: 'ruler',
        parallel: { a: ehA, b: ehB, label: "∥ eH'" },
        measure: { a: monge.X(A.x), b: monge.F(A), label: `UZMI z=${G.fmt(Math.abs(A.z))} mm`, tool: 'compass', to: rabA.pO, destA: rabA.pH, destB: rabA.pO }
      });
      sb.addLine('Obaranje ravnine osnove (E)', `Povuci okomicu iz ${lA}' na eH'`, `Postavi trokut pod 90° na trag eH' kroz ${lA}' i produži na stranu obaranja.`, rabA.foot, rabA.pTrue, 'construction', '', {
        tool: 'setsquare',
        perp: { at: rabA.foot, a: ehA, b: ehB, label: "⊥ eH'" }
      });
      sb.addLine('Obaranje ravnine osnove (E)', `Spoji podnožje sa ${lA}o (priklonica po)`, `Prava udaljenost tačke ${lA} od traga eH' je po = ${G.fmt(rabA.trueDist)} mm.`, rabA.foot, rabA.pO, 'trace', 'po', { tool: 'ruler' });
      sb.addArc('Obaranje ravnine osnove (E)', `Šestarom prenesi po → (${lA})`, `Zabodi šestar na eH', otvori do ${lA}o (r = ${G.fmt(rabA.trueDist)} mm) i prenesi na okomicu → (${lA}).`, rabA.foot, rabA.trueDist, rabA.pO, rabA.pTrue, 'arc');
      sb.addPoint('Obaranje ravnine osnove (E)', `Označi oboreni vrh (${lA})`, `Pravi položaj vrha ${lA} u oborenoj ravnini osnove.`, rabA.pTrue, `(${lA})`);

      // Oboreni pravac (p)
      const rabM = rabbatPoint(monge, M, ehA, ehB, oDir);
      const rabN = rabbatPoint(monge, N, ehA, ehB, oDir);
      const [pT1, pT2] = G.extendSeg2(rabM.pTrue, rabN.pTrue, 18, 18);
      sb.addLine('Obaranje ravnine osnove (E)', 'Povuci oboreni pravac (p)', `Obaranjem tačaka ${lM} i ${lN} na isti način dobijaš oboreni pravac (p) na kojem leži brid osnove.`, pT1, pT2, 'trace', '(p)', { tool: 'ruler' });

      // Construct true-shape base vertices (B), (C), (D)... step by step!
      if (nSides === 4) {
        // Kocka / 4-strana prizma: B is perpendicular foot from (A) to (p), C is at distance a along (p), D completes square!
        sb.addLine('Prava veličina osnove u (E)', `Okomica iz (${lA}) na (p) → (${names[1]})`, `Postavi trokut pod 90° na oboreni pravac (p) kroz (${lA}) — presjek daje (${names[1]}), a dužina je brid a = ${G.fmt(edgeLen)} mm.`, rabBase[0].pTrue, rabBase[1].pTrue, 'construction', '', {
          tool: 'setsquare',
          perp: { at: rabBase[1].pTrue, a: pT1, b: pT2, label: '⊥ (p)' }
        });
        sb.addPoint('Prava veličina osnove u (E)', `Označi (${names[1]}) (brid a = ${G.fmt(edgeLen)} mm)`, `Podnožje okomice iz (${lA}) na (p) je vrh (${names[1]}).`, rabBase[1].pTrue, `(${names[1]})`);

        sb.addLine('Prava veličina osnove u (E)', `Šestarom prenesi a = ${G.fmt(edgeLen)} mm duž (p) → (${names[2]})`, `Uzmi šestarom dužinu a = |(${lA})(${names[1]})| = ${G.fmt(edgeLen)} mm, zabodi u (${names[1]}) i nanesi duž pravca (p) → (${names[2]}).`, rabBase[1].pTrue, rabBase[2].pTrue, 'construction', '', {
          measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${G.fmt(edgeLen)} mm`, tool: 'compass', to: rabBase[2].pTrue, destA: rabBase[1].pTrue, destB: rabBase[2].pTrue }
        });
        sb.addPoint('Prava veličina osnove u (E)', `Označi (${names[2]})`, `Vrh (${names[2]}) na pravcu (p) na udaljenosti a = ${G.fmt(edgeLen)} mm od (${names[1]}).`, rabBase[2].pTrue, `(${names[2]})`);

        sb.addLine('Prava veličina osnove u (E)', `Iz (${lA}) paralelno sa (p) dužine a → (${names[3]})`, `Prisloni lenjir uz (p), klizni do (${lA}) i nanesi šestarom istu dužinu a = ${G.fmt(edgeLen)} mm → (${names[3]}).`, rabBase[0].pTrue, rabBase[3].pTrue, 'construction', '', {
          tool: 'ruler',
          parallel: { a: pT1, b: pT2, label: '∥ (p)' },
          measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${G.fmt(edgeLen)} mm`, tool: 'compass', to: rabBase[3].pTrue, destA: rabBase[0].pTrue, destB: rabBase[3].pTrue }
        });
        sb.addPoint('Prava veličina osnove u (E)', `Označi (${names[3]})`, `Četvrti vrh kvadrata u pravoj veličini.`, rabBase[3].pTrue, `(${names[3]})`);
      } else {
        for (let i = 1; i < nSides; i++) {
          sb.addPoint('Prava veličina osnove u (E)', `Označi oboreni vrh (${names[i]})`, `Vrh pravilne ${nSides}-strane osnove u oborenoj ravnini (brid a = ${G.fmt(edgeLen)} mm).`, rabBase[i].pTrue, `(${names[i]})`);
          sb.addLine('Prava veličina osnove u (E)', `Spoji (${names[i - 1]})–(${names[i]})`, `Stranica osnove u pravoj veličini a = ${G.fmt(edgeLen)} mm.`, rabBase[i - 1].pTrue, rabBase[i].pTrue, 'construction', '', { tool: 'ruler' });
        }
      }

      // Return every base vertex (B), (C), (D)... back into 1st projection H with explicit perpendicular + compass!
      for (let i = 1; i < nSides; i++) {
        const rb = rabBase[i];
        sb.addLine('Vraćanje osnove u 1. projekciju', `Okomica iz (${names[i]}) na trag eH' → ${names[i]}'`, `Postavi trokut pod 90° na eH' kroz (${names[i]}) i vrati tačku u 1. projekciju (presjek sa p' ili afinitetom) → ${names[i]}'.`, rb.pTrue, rb.pH, 'construction', '', {
          tool: 'setsquare',
          perp: { at: rb.foot, a: ehA, b: ehB, label: "⊥ eH'" }
        });
        sb.addPoint('Vraćanje osnove u 1. projekciju', `Označi ${names[i]}'`, `Prva projekcija vrha ${names[i]} osnove.`, rb.pH, `${names[i]}'`);
      }

      // Height / upper vertices with explicit parallel + compass transfer!
      const hVal = solidKind === 'tetraedar' ? edgeLen * Math.sqrt(2 / 3) : (solidKind === 'kocka' ? edgeLen : (parsed.v || edgeLen * 1.3));
      if (solidKind === 'tetraedar' || solidKind === 'piramida') {
        const vIdx = nSides;
        const sH0 = monge.H(S3);
        sb.addLine('Visina tijela (1. projekcija)', `Okomica iz težišta S' na eH' (visina v = ${G.fmt(hVal)} mm) → ${names[vIdx]}'`, `Iz težišta osnove S' povuci okomicu na eH' i preko priklonice po nanesi pravu visinu v = ${G.fmt(hVal)} mm → ${names[vIdx]}'.`, sH0, allH[vIdx], 'construction', '', {
          tool: 'setsquare',
          perp: { at: G.footOnLine2(sH0, ehA, ehB), a: ehA, b: ehB, label: "⊥ eH'" }
        });
        sb.addPoint('Visina tijela (1. projekcija)', `Označi vrh ${names[vIdx]}'`, `Prva projekcija vrha ${names[vIdx]}.`, allH[vIdx], `${names[vIdx]}'`);
      } else {
        // First top corner E' constructed from Ao perpendicular to po!
        const eIdx = nSides;
        const dirPo = G.norm2(G.sub2(rabA.pO, rabA.foot));
        let perpPo = G.perp2(dirPo);
        if (G.dot2(G.sub2(allH[eIdx], rabA.pH), perpPo) < 0) perpPo = G.scale2(perpPo, -1);
        const Eo = G.add2(rabA.pO, G.scale2(perpPo, hVal));

        sb.addLine('Gornja osnova (1. projekcija)', `Okomica na po iz ${lA}o dužine ${G.fmt(hVal)} mm → ${names[eIdx]}o`, `Postavi trokut pod 90° na priklonicu po u ${lA}o i nanesi visinu ${G.fmt(hVal)} mm → ${names[eIdx]}o.`, rabA.pO, Eo, 'construction', '', {
          tool: 'setsquare',
          perp: { at: rabA.pO, a: rabA.foot, b: rabA.pO, label: '⊥ po' }
        });
        sb.addLine('Gornja osnova (1. projekcija)', `Iz ${names[eIdx]}o paralelno sa eH' → ${names[eIdx]}'`, `Prisloni lenjir uz eH', klizni do ${names[eIdx]}o i povuci paralelu do okomice iz ${lA}' → ${names[eIdx]}'.`, Eo, allH[eIdx], 'construction', '', {
          tool: 'ruler',
          parallel: { a: ehA, b: ehB, label: "∥ eH'" }
        });
        sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${names[eIdx]}'`, `Prva projekcija prvog gornjeg vrha ${names[eIdx]}'.`, allH[eIdx], `${names[eIdx]}'`);

        const projH = G.dist2(allH[0], allH[eIdx]);
        for (let i = 1; i < nSides; i++) {
          const topIdx = nSides + i;
          sb.addLine('Gornja osnova (1. projekcija)', `Iz ${names[i]}' paralelno sa ${lA}'${names[eIdx]}' (d = ${G.fmt(projH)} mm) → ${names[topIdx]}'`, `Prisloni lenjir uz ${lA}'${names[eIdx]}', klizni do ${names[i]}' i šestarom prenesi istu dužinu (${G.fmt(projH)} mm) → ${names[topIdx]}'.`, allH[i], allH[topIdx], 'construction', '', {
            tool: 'ruler',
            parallel: { a: allH[0], b: allH[eIdx], label: `∥ ${lA}'${names[eIdx]}'` },
            measure: { a: allH[0], b: allH[eIdx], label: `UZMI d=${G.fmt(projH)} mm`, tool: 'compass', to: allH[topIdx], destA: allH[i], destB: allH[topIdx] }
          });
          sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${names[topIdx]}'`, `Prva projekcija vrha ${names[topIdx]}.`, allH[topIdx], `${names[topIdx]}'`);
        }
      }
    } else {
      for (let i = 1; i < verts.length; i++) {
        const parent = i < nSides ? 0 : (solidKind === 'piramida' || solidKind === 'tetraedar' ? 0 : i - nSides);
        sb.addLine('1. projekcija tijela (H)', `Konstruiši vrh ${names[i]}'`, `Vrh tijela u 1. projekciji (brid a = ${G.fmt(edgeLen)} mm).`, allH[parent], allH[i], 'construction', '', { tool: 'ruler' });
        sb.addPoint('1. projekcija tijela (H)', `Označi ${names[i]}'`, `Prva projekcija vrha ${names[i]}.`, allH[i], `${names[i]}'`);
      }
    }

    emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, names, "'", G.computeEdgeVisibility(verts, faces, { x: 0, y: 0, z: 1 }));

    for (let i = 1; i < verts.length; i++) {
      sb.addLine('2. projekcija tijela (F)', `Podigni vertikalu iz ${names[i]}' -> ${names[i]}''`, `Iz ${names[i]}' podigni vertikalu na visinu z = ${G.fmt(verts[i].z)} mm.`, allH[i], allF[i], 'construction');
      sb.addPoint('2. projekcija tijela (F)', `Označi ${names[i]}''`, `Druga projekcija vrha ${names[i]}.`, allF[i], `${names[i]}''`);
    }

    emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, names, "''", G.computeEdgeVisibility(verts, faces, { x: 0, y: 1, z: 0 }));

    const kindTitle = solidKind === 'tetraedar' ? 'Tetraedar' : (solidKind === 'kocka' ? 'Kocka' : `${nSides}-strana ${solidKind}`);
    return {
      title: `${kindTitle} (brid na p(${lM},${lN}), vrh ${lA}) — a = ${G.fmt(edgeLen)} mm`,
      monge,
      steps: sb.steps,
      result3D: { names, verts, faces }
    };
  }

  // ========================================================================
  // SOLVER 4: USPRAVNI ROTACIONI KONUS / VALJAK U RAVNINI E
  // ========================================================================
  function solveConeCylinderInPlane(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const E = parsed.planeE;
    const lE = lbl(parsed, 'E');
    const lS = lbl(parsed, 'S');
    const lV = lbl(parsed, 'V');
    const r = parsed.r;
    const isCyl = parsed.solid === 'valjak';

    sb.addMongeAxes(120, 130, 125, 130);
    const traces = drawPlaneTraces(sb, monge, E, lE);

    const nPl = G.planeNormal(E);
    let S, V, height;

    if (parsed.isOblique && parsed.points.S && parsed.points.V) {
      const rawS = parsed.points.S;
      S = G.solvePointOnPlane(E, rawS);
      V = parsed.points.V;
      height = Math.abs(G.dot3(G.sub3(V, S), nPl));
      if (height < 0.5) throw new Error(`Tačka ${lV} leži u ravnini ${lE} — visina tijela je 0.`);
      constructPointOnPlane(sb, monge, lS, rawS, S, traces);
      sb.addMongePoint(isCyl ? 'Središte gornje osnove (kosi valjak)' : 'Vrh kosog konusa', lV, V, true);
    } else if (isCyl && parsed.points.V && !parsed.points.S) {
      V = parsed.points.V;
      const invX = isFinite(E.ex) ? 1 / E.ex : 0;
      const invY = isFinite(E.ey) ? 1 / E.ey : 0;
      const invZ = isFinite(E.ez) ? 1 / E.ez : 0;
      const gVec = { x: invX, y: invY, z: invZ };
      const gLen2 = G.dot3(gVec, gVec);
      const t = (1 - G.dot3(gVec, V)) / gLen2;
      S = G.add3(V, G.scale3(gVec, t));
      height = G.dist3(S, V);
      if (height < 0.5) throw new Error(`Središte gornje osnove ${lV} leži u samoj ravnini ${lE} — visina valjka je 0.`);
      sb.addMongePoint('Središte gornje osnove', lV, V, true);
      sb.addLine('Osa valjka', `Okomica iz ${lV}' na eH' -> ${lS}'`, `Iz ${lV}' povuci okomicu na eH' -> središte donje osnove ${lS}'.`, monge.H(V), monge.H(S), 'construction');
      sb.addPoint('Osa valjka', `Označi ${lS}'`, `Prva projekcija središta donje osnove.`, monge.H(S), `${lS}'`);
      sb.addLine('Osa valjka', `Okomica iz ${lV}'' na eF'' -> ${lS}''`, `Iz ${lV}'' povuci okomicu na eF'' -> središte donje osnove ${lS}''.`, monge.F(V), monge.F(S), 'construction');
      sb.addPoint('Osa valjka', `Označi ${lS}''`, `Druga projekcija središta donje osnove.`, monge.F(S), `${lS}''`);
    } else {
      const rawS = parsed.points.S;
      S = G.solvePointOnPlane(E, rawS);
      height = parsed.v;
      V = G.add3(S, G.scale3(nPl, height));
      constructPointOnPlane(sb, monge, lS, rawS, S, traces);
    }

    const sH = monge.H(S), sF = monge.F(S);
    const vH = monge.H(V), vF = monge.F(V);

    // 1st projection ellipse (H)
    const uH = G.norm2(G.sub2(traces.hB, traces.hA));
    const nH = G.perp2(uH);
    const rotH = G.rad2deg(Math.atan2(uH.y, uH.x));
    const aH = r;
    const bH = Math.max(0.2, r * Math.abs(nPl.z));

    const majH1 = G.add2(sH, G.scale2(uH, aH));
    const majH2 = G.sub2(sH, G.scale2(uH, aH));
    const minH1 = G.add2(sH, G.scale2(nH, bH));
    const minH2 = G.sub2(sH, G.scale2(nH, bH));

    sb.addLine('Elipsa osnove (1. projekcija)', `Velika osa elipse u H (2a = ${G.fmt(2 * aH)} mm)`, `Kroz ${lS}' povuci paralelu sa eH' i nanesi r = ${G.fmt(aH)} mm sa obje strane.`, majH2, majH1, 'construction');
    if (bH > 0.4) {
      sb.addLine('Elipsa osnove (1. projekcija)', `Mala osa elipse u H (2b = ${G.fmt(2 * bH)} mm)`, `Kroz ${lS}' povuci okomicu na eH' i nanesi poluosu b = ${G.fmt(bH)} mm.`, minH2, minH1, 'construction');
      sb.addEllipse('Elipsa osnove (1. projekcija)', `Nacrtaj elipsu donje osnove u 1. projekciji`, `Elipsa oko ${lS}' (a = ${G.fmt(aH)} mm, b = ${G.fmt(bH)} mm).`, sH, aH, bH, rotH, 'visible');
    } else {
      sb.addLine('Elipsa osnove (1. projekcija)', `Projekcija kružnice osnove (duž 2r = ${G.fmt(2 * aH)} mm)`, `Ravnina je okomita na H, pa se kružnica projicira u duž.`, majH2, majH1, 'visible');
    }

    if (!isCyl) {
      if (G.dist2(sH, vH) > 0.3) sb.addLine('Vrh i konture (1. projekcija)', `Povuci osu ${lS}'${lV}'`, `Osa konusa u 1. projekciji (v = ${G.fmt(height)} mm).`, sH, vH, 'axis');
      sb.addPoint('Vrh i konture (1. projekcija)', `Označi vrh ${lV}'`, `Prva projekcija vrha konusa.`, vH, `${lV}'`);
      if (G.dist2(sH, vH) > 0.5) {
        ellipseTangents(sH, aH, bH, rotH, vH).forEach((tp, idx) => {
          sb.addLine('Vrh i konture (1. projekcija)', `Konturna izvodnica ${idx + 1} iz ${lV}'`, `Tangenta iz ${lV}' na elipsu osnove.`, vH, tp, 'visible');
        });
      }
    } else {
      if (bH > 0.4) sb.addEllipse('Gornja osnova (1. projekcija)', `Elipsa gornje osnove oko ${lV}'`, `Translirana elipsa u centar ${lV}'.`, vH, aH, bH, rotH, 'visible');
      else sb.addLine('Gornja osnova (1. projekcija)', `Gornja osnova u 1. projekciji`, `Projekcija gornje kružnice u duž.`, G.sub2(vH, G.scale2(uH, aH)), G.add2(vH, G.scale2(uH, aH)), 'visible');
      if (G.dist2(sH, vH) > 0.5) {
        const [offH1, offH2] = ellipseParallelTangentOffsets(aH, bH, rotH, G.sub2(vH, sH));
        sb.addLine('Konture valjka (1. projekcija)', 'Lijeva konturna izvodnica u H', `Tangenta na obje elipse paralelna sa osom ${lS}'${lV}'.`, G.add2(sH, offH1), G.add2(vH, offH1), 'visible');
        sb.addLine('Konture valjka (1. projekcija)', 'Desna konturna izvodnica u H', `Tangenta na obje elipse paralelna sa osom ${lS}'${lV}'.`, G.add2(sH, offH2), G.add2(vH, offH2), 'visible');
      }
    }

    // 2nd projection ellipse (F)
    const uF = G.norm2(G.sub2(traces.fB, traces.fA));
    const nF = G.perp2(uF);
    const rotF = G.rad2deg(Math.atan2(uF.y, uF.x));
    const aF = r;
    const bF = Math.max(0.2, r * Math.abs(nPl.y));

    const majF1 = G.add2(sF, G.scale2(uF, aF));
    const majF2 = G.sub2(sF, G.scale2(uF, aF));
    const minF1 = G.add2(sF, G.scale2(nF, bF));
    const minF2 = G.sub2(sF, G.scale2(nF, bF));

    sb.addLine('Elipsa osnove (2. projekcija)', `Velika osa elipse u F (2a = ${G.fmt(2 * aF)} mm)`, `Kroz ${lS}'' povuci paralelu sa eF'' i nanesi r = ${G.fmt(aF)} mm.`, majF2, majF1, 'construction');
    if (bF > 0.4) {
      sb.addLine('Elipsa osnove (2. projekcija)', `Mala osa elipse u F (2b = ${G.fmt(2 * bF)} mm)`, `Kroz ${lS}'' povuci okomicu na eF'' i nanesi poluosu b = ${G.fmt(bF)} mm.`, minF2, minF1, 'construction');
      sb.addEllipse('Elipsa osnove (2. projekcija)', `Nacrtaj elipsu donje osnove u 2. projekciji`, `Elipsa oko ${lS}'' (a = ${G.fmt(aF)} mm, b = ${G.fmt(bF)} mm).`, sF, aF, bF, rotF, 'visible');
    } else {
      sb.addLine('Elipsa osnove (2. projekcija)', `Projekcija kružnice osnove u F (duž 2r)`, `Ravnina je okomita na F, pa se kružnica projicira u duž.`, majF2, majF1, 'visible');
    }

    if (!isCyl) {
      if (G.dist2(sF, vF) > 0.3) sb.addLine('Vrh i konture (2. projekcija)', `Povuci osu ${lS}''${lV}''`, `Osa konusa u 2. projekciji.`, sF, vF, 'axis');
      sb.addPoint('Vrh i konture (2. projekcija)', `Označi vrh ${lV}''`, `Druga projekcija vrha konusa.`, vF, `${lV}''`);
      if (G.dist2(sF, vF) > 0.5) {
        ellipseTangents(sF, aF, bF, rotF, vF).forEach((tp, idx) => {
          sb.addLine('Vrh i konture (2. projekcija)', `Konturna izvodnica ${idx + 1} iz ${lV}''`, `Tangenta iz ${lV}'' na elipsu osnove.`, vF, tp, 'visible');
        });
      }
    } else {
      if (bF > 0.4) sb.addEllipse('Gornja osnova (2. projekcija)', `Elipsa gornje osnove oko ${lV}''`, `Translirana elipsa u centar ${lV}''.`, vF, aF, bF, rotF, 'visible');
      else sb.addLine('Gornja osnova (2. projekcija)', `Gornja osnova u 2. projekciji`, `Projekcija gornje kružnice u duž.`, G.sub2(vF, G.scale2(uF, aF)), G.add2(vF, G.scale2(uF, aF)), 'visible');
      if (G.dist2(sF, vF) > 0.5) {
        const [offF1, offF2] = ellipseParallelTangentOffsets(aF, bF, rotF, G.sub2(vF, sF));
        sb.addLine('Konture valjka (2. projekcija)', 'Lijeva konturna izvodnica u F', `Tangenta na obje elipse paralelna sa osom ${lS}''${lV}''.`, G.add2(sF, offF1), G.add2(vF, offF1), 'visible');
        sb.addLine('Konture valjka (2. projekcija)', 'Desna konturna izvodnica u F', `Tangenta na obje elipse paralelna sa osom ${lS}''${lV}''.`, G.add2(sF, offF2), G.add2(vF, offF2), 'visible');
      }
    }

    return {
      title: `${parsed.label} — r = ${r} mm, v = ${G.fmt(height)} mm`,
      monge,
      steps: sb.steps
    };
  }

  // Support offsets on rotated ellipse for contour lines parallel to `axisDir` (works for both upright & oblique cylinders!)
  function ellipseParallelTangentOffsets(a, b, rotDeg, axisDir) {
    const rad = G.deg2rad(rotDeg);
    const perp = G.perp2(G.norm2(axisDir));
    const cos = Math.cos(-rad), sin = Math.sin(-rad);
    const px = perp.x * cos - perp.y * sin;
    const py = perp.x * sin + perp.y * cos;
    const th = Math.atan2(b * py, a * px);
    const rc = Math.cos(rad), rs = Math.sin(rad);
    const pt = t => {
      const ux = a * Math.cos(t), uy = b * Math.sin(t);
      return { x: ux * rc - uy * rs, y: ux * rs + uy * rc };
    };
    return [pt(th), pt(th + Math.PI)];
  }

  function ellipseTangents(C, a, b, rotDeg, P) {
    const rad = G.deg2rad(rotDeg);
    const cos = Math.cos(-rad), sin = Math.sin(-rad);
    const dx = P.x - C.x, dy = P.y - C.y;
    const lx = (dx * cos - dy * sin) / Math.max(a, 0.5);
    const ly = (dx * sin + dy * cos) / Math.max(b, 0.5);
    const d2 = lx * lx + ly * ly;
    if (d2 <= 1.001) {
      const u = { x: Math.cos(rad), y: Math.sin(rad) };
      return [G.add2(C, G.scale2(u, a)), G.sub2(C, G.scale2(u, a))];
    }
    const baseAng = Math.atan2(ly, lx);
    const delta = Math.acos(1 / Math.sqrt(d2));
    return [baseAng + delta, baseAng - delta].map(th => {
      const ux = a * Math.cos(th);
      const uy = b * Math.sin(th);
      const rc = Math.cos(rad), rs = Math.sin(rad);
      return {
        x: C.x + ux * rc - uy * rs,
        y: C.y + ux * rs + uy * rc
      };
    });
  }

  function solve(parsed) {
    switch (parsed.type) {
      case 'pyramid_axis_sv': return solvePyramidAxisSV(parsed);
      case 'tetrahedron_edge_line':
      case 'cube_edge_line':
      case 'solid_edge_line':
        return solveSolidEdgeLine(parsed);
      case 'cone_cylinder_plane': return solveConeCylinderInPlane(parsed);
      case 'solid_in_plane':
      default:
        return solveSolidInPlane(parsed);
    }
  }

  return {
    solve,
    solveSolidInPlane,
    solvePyramidAxisSV,
    solveTetrahedronEdgeLine: solveSolidEdgeLine,
    solveCubeEdgeLine: solveSolidEdgeLine,
    solveSolidEdgeLine,
    solveConeCylinderInPlane,
    // Shared helpers reused by pdfTasks.js
    planeBasisFromNormal,
    rabbatPoint,
    emitEdges,
    drawPlaneTraces,
    constructPointOnPlane,
    ellipseTangents,
    ellipseParallelTangentOffsets
  };
})();
