/* ==========================================================================
   projiciranje.js — Oblast 5: Projiciranje geometrijskih tijela
   STROGO KORAK PO APSOLUTNI KORAK: 1 korak = 1 primitiv + vizuelni vodiči.
   Sve ravnine (sutražnice, prodori), obaranja, vraćanja iz obaranja, visine
   preko priklonice po, poluose elipsi (bH, bF) i podizanja u 2. projekciju
   (sutražnice / paralelni bridovi / šestar) rade se bez ikakvog preskakanja!
   ========================================================================== */

window.KGSolverProjiciranje = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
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
    return M.rabbatPoint(monge, P3, hA, hB, outDir2D);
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
        e.visible ? 'visible' : 'hidden',
        '',
        { tool: 'ruler' }
      );
    });
  }

  // Safe plane trace drawing for given E(ex, ey, ez) including special (∞) planes
  function drawPlaneTraces(sb, monge, E, planeLbl) {
    const pLbl = planeLbl || 'E';
    const eHName = `${pLbl.toLowerCase()}H'`;
    const eFName = `${pLbl.toLowerCase()}F''`;
    const ex = E.ex, ey = E.ey, ez = E.ez;
    const pEx = isFinite(ex) ? monge.X(ex) : null;
    const pEy = isFinite(ey) ? monge.Y(ey) : null;
    const pEz = isFinite(ez) ? monge.Z(ez) : null;
    const xA = { x: monge.x0 - 80, y: monge.y0 };
    const xB = { x: monge.x0 + 80, y: monge.y0 };

    if (pEx) {
      sb.addPoint(`Tragovi ravnine ${pLbl}`, `Označi presjek ${pLbl}x (${G.fmt(ex)} mm)`, `Na x-osi odmjeri lenjirom ${pLbl}x = ${G.fmt(ex)} mm od O.`, pEx, `${pLbl}x`);
    }
    if (pEy) {
      sb.addPoint(`Tragovi ravnine ${pLbl}`, `Označi presjek ${pLbl}y (${G.fmt(ey)} mm)`, `Na y-osi odmjeri lenjirom ${pLbl}y = ${G.fmt(ey)} mm od O.`, pEy, `${pLbl}y`);
    }
    if (pEz) {
      sb.addPoint(`Tragovi ravnine ${pLbl}`, `Označi presjek ${pLbl}z (${G.fmt(ez)} mm)`, `Na z-osi odmjeri lenjirom ${pLbl}z = ${G.fmt(ez)} mm od O.`, pEz, `${pLbl}z`);
    }

    let hA = null, hB = null, fA = null, fB = null;
    let hasH = true, hasF = true;
    let hGuide = { tool: 'ruler' }, fGuide = { tool: 'ruler' };

    if (pEx && pEy) {
      [hA, hB] = G.extendSeg2(pEx, pEy, 75, 45);
    } else if (pEx && !pEy) {
      hA = { x: pEx.x, y: pEx.y };
      hB = { x: pEx.x, y: pEx.y + 100 };
      hGuide = { tool: 'setsquare', perp: { at: pEx, a: xA, b: xB, label: '⊥ x' } };
    } else if (!pEx && pEy) {
      hA = { x: pEy.x - 80, y: pEy.y };
      hB = { x: pEy.x + 80, y: pEy.y };
      hGuide = { tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' } };
    } else {
      hasH = false;
      hA = { x: monge.x0 - 80, y: monge.y0 };
      hB = { x: monge.x0 + 80, y: monge.y0 };
    }

    if (pEx && pEz) {
      [fA, fB] = G.extendSeg2(pEx, pEz, 15, 35);
    } else if (pEx && !pEz) {
      fA = { x: pEx.x, y: pEx.y };
      fB = { x: pEx.x, y: pEx.y - 100 };
      fGuide = { tool: 'setsquare', perp: { at: pEx, a: xA, b: xB, label: '⊥ x' } };
    } else if (!pEx && pEz) {
      fA = { x: pEz.x - 80, y: pEz.y };
      fB = { x: pEz.x + 80, y: pEz.y };
      fGuide = { tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' } };
    } else {
      hasF = false;
      fA = { x: monge.x0 - 80, y: monge.y0 };
      fB = { x: monge.x0 + 80, y: monge.y0 };
    }

    if (hasF) {
      sb.addLine(`Tragovi ravnine ${pLbl}`, `Povuci drugi trag ${eFName}`, `Drugi (frontalni) trag ${eFName} ravnine ${pLbl}.`, fA, fB, 'trace', eFName, fGuide);
    }
    if (hasH) {
      sb.addLine(`Tragovi ravnine ${pLbl}`, `Povuci prvi trag ${eHName}`, `Prvi (horizontalni) trag ${eHName} ravnine ${pLbl}.`, hA, hB, 'trace', eHName, hGuide);
    }

    return { hA, hB, fA, fB, pEx, pEy, pEz, hasH, hasF };
  }

  function constructPointOnPlane(sb, monge, name, rawPt, solvedPt, traces) {
    const pH = monge.H(solvedPt);
    const pF = monge.F(solvedPt);
    const pX = monge.X(solvedPt.x);
    const xA = { x: monge.x0 - 80, y: monge.y0 };
    const xB = { x: monge.x0 + 80, y: monge.y0 };

    if ((rawPt.y === null || rawPt.y === undefined) && traces.hasF && traces.hasH) {
      sb.addLine('Tačke u ravnini E', `Povuci ordinatu za ${name}'' (z = ${G.fmt(solvedPt.z)} mm)`, `Na x = ${G.fmt(solvedPt.x)} mm podigni trokutom okomicu na x-osu dužine z = ${G.fmt(solvedPt.z)} mm.`, pX, pF, 'construction', '', {
        tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}''`, `Druga projekcija tačke ${name}.`, pF, `${name}''`);

      const hitF = G.intersectLines2(pF, { x: pF.x + 10, y: pF.y }, traces.fA, traces.fB);
      if (hitF && G.dist2(pF, hitF) < 400) {
        sb.addLine('Tačke u ravnini E', `Horizontalna sutražnica iz ${name}'' do traga eF''`, `Iz ${name}'' povuci horizontalu (∥ x) do presjeka sa tragom eF''.`, pF, hitF, 'construction', '', {
          tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
        });
        const hitX = { x: hitF.x, y: monge.y0 };
        sb.addLine('Tačke u ravnini E', `Spusti vertikalu sa eF'' na x-osu`, `Sa presjeka na eF'' spusti okomicu (⊥ x) na x-osu.`, hitF, hitX, 'construction', '', {
          tool: 'setsquare', perp: { at: hitX, a: xA, b: xB, label: '⊥ x' }
        });
        sb.addLine('Tačke u ravnini E', `Povuci paralelu sa eH' za tačku ${name}'`, `Prisloni lenjir uz eH', klizni do presjeka na x-osi i povuci paralelu — na njoj leži ${name}'.`, hitX, pH, 'construction', '', {
          tool: 'ruler', parallel: { a: traces.hA, b: traces.hB, label: "∥ eH'" }
        });
      }
      sb.addLine('Tačke u ravnini E', `Spusti ordinatu iz ${name}'' u 1. projekciju`, `Iz ${name}'' spusti vertikalu (⊥ x) do presjeka sa paralelom eH' → dobijaš ${name}'!`, pX, pH, 'construction', '', {
        tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}' (y = ${G.fmt(solvedPt.y)} mm)`, `Prva projekcija tačke ${name} u ravnini E.`, pH, `${name}'`);
    } else if ((rawPt.z === null || rawPt.z === undefined) && traces.hasF && traces.hasH) {
      sb.addLine('Tačke u ravnini E', `Povuci ordinatu za ${name}' (y = ${G.fmt(solvedPt.y)} mm)`, `Na x = ${G.fmt(solvedPt.x)} mm spusti trokutom okomicu na x-osu dužine y = ${G.fmt(solvedPt.y)} mm.`, pX, pH, 'construction', '', {
        tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}'`, `Prva projekcija tačke ${name}.`, pH, `${name}'`);

      const uH = G.norm2(G.sub2(traces.hB, traces.hA));
      const hitX = G.intersectLines2(pH, G.add2(pH, uH), xA, xB);
      if (hitX && G.dist2(pH, hitX) < 400) {
        sb.addLine('Tačke u ravnini E', `Sutražnica iz ${name}' ∥ eH' do x-ose`, `Prisloni lenjir uz eH', klizni do ${name}' i povuci paralelu do x-ose.`, pH, hitX, 'construction', '', {
          tool: 'ruler', parallel: { a: traces.hA, b: traces.hB, label: "∥ eH'" }
        });
        const hitF = G.intersectLines2(hitX, { x: hitX.x, y: hitX.y - 10 }, traces.fA, traces.fB);
        if (hitF && G.dist2(hitX, hitF) < 400) {
          sb.addLine('Tačke u ravnini E', `Podigni vertikalu sa x-ose do eF''`, `Iz tačke na x-osi podigni okomicu (⊥ x) do presjeka sa tragom eF''.`, hitX, hitF, 'construction', '', {
            tool: 'setsquare', perp: { at: hitX, a: xA, b: xB, label: '⊥ x' }
          });
          sb.addLine('Tačke u ravnini E', `Povuci horizontalu sa eF'' za ${name}''`, `Sa presjeka na eF'' povuci horizontalu (∥ x) do vertikale iz ${name}'.`, hitF, pF, 'construction', '', {
            tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
          });
        }
      }
      sb.addLine('Tačke u ravnini E', `Podigni ordinatu iz ${name}' u 2. projekciju`, `Iz ${name}' podigni vertikalu (⊥ x) do presjeka sa horizontalom → dobijaš ${name}''!`, pX, pF, 'construction', '', {
        tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}'' (z = ${G.fmt(solvedPt.z)} mm)`, `Druga projekcija tačke ${name} u ravnini E.`, pF, `${name}''`);
    } else {
      sb.addMongePoint('Tačke u ravnini E', name, solvedPt, true);
    }
  }

  // ========================================================================
  // SOLVER 1: TIJELO U RAVNINI E (S+A, brid A-B, ili dijagonala A-C)
  // ========================================================================
  function solveSolidInPlane(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const E = parsed.planeE;
    const lE = lbl(parsed, 'E');
    const lS = lbl(parsed, 'S');
    const lA = lbl(parsed, 'A');
    const lB = lbl(parsed, 'B');
    const lC = lbl(parsed, 'C');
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
    let traces;
    if (parsed.planeMode === 'three_points' && parsed.planePts && parsed.planePts.P && parsed.planePts.Q && parsed.planePts.R) {
      sb.addMongePoint(`Zadane tačke ravnine ${lE}`, 'P', parsed.planePts.P, true);
      sb.addMongePoint(`Zadane tačke ravnine ${lE}`, 'Q', parsed.planePts.Q, true);
      sb.addMongePoint(`Zadane tačke ravnine ${lE}`, 'R', parsed.planePts.R, true);
      const pl3 = M.emitPlaneFromLineAndPoint(sb, monge, `Tragovi ravnine ${lE}(P,Q,R)`, 'p', parsed.planePts.P, parsed.planePts.Q, parsed.planePts.R, lE, { lM: 'P', lN: 'Q', lA: 'R' });
      traces = pl3.traces;
    } else {
      traces = drawPlaneTraces(sb, monge, E, lE);
    }

    if (isDiagAC) {
      const rawA = parsed.points.A;
      const rawC = parsed.points.C;
      A = G.solvePointOnPlane(E, rawA);
      C = G.solvePointOnPlane(E, rawC);
      if (G.dist3(A, C) < 1e-4) throw new Error(`Tačke dijagonale ${lA} i ${lC} se poklapaju.`);
      constructPointOnPlane(sb, monge, lA, rawA, A, traces);
      constructPointOnPlane(sb, monge, lC, rawC, C, traces);
      S = G.scale3(G.add3(A, C), 0.5);
      sb.addLine('Središte kvadrata (polovište dijagonale)', `Spoji dijagonalu ${lA}'${lC}'`, `Spoji ${lA}' i ${lC}' — polovište je 1. projekcija središta ${lS}'.`, monge.H(A), monge.H(C), 'construction', '', { tool: 'ruler' });
      sb.addPoint('Središte kvadrata (polovište dijagonale)', `Označi polovište ${lS}'`, `Polovište dijagonale ${lA}'${lC}' daje ${lS}'.`, monge.H(S), `${lS}'`);
      sb.addLine('Središte kvadrata (polovište dijagonale)', `Spoji dijagonalu ${lA}''${lC}''`, `Spoji ${lA}'' i ${lC}'' — polovište je 2. projekcija središta ${lS}''.`, monge.F(A), monge.F(C), 'construction', '', { tool: 'ruler' });
      sb.addPoint('Središte kvadrata (polovište dijagonale)', `Označi polovište ${lS}''`, `Polovište dijagonale ${lA}''${lC}'' daje ${lS}''.`, monge.F(S), `${lS}''`);
      notes.push({ level: 'info', text: `Središte kvadrata ${lS} = polovište dijagonale ${lA}${lC} (d = ${G.fmt(G.dist3(A, C))} mm).` });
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
      notes.push({ level: 'info', text: `Pravilna osnova konstruisana u oborenoj ravnini (${lE}) direktno iz brida (${lA})(${lB}) (a = ${G.fmt(edgeLen)} mm).` });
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

    const defaultBase = [...BASE_ALPHA].slice(0, nSides);
    const baseNames = defaultBase.map(k => lbl(parsed, k));
    const base3D = [];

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

    const isHorizontalPlane = !traces.hasH;
    const baseH = base3D.map(p => monge.H(p));
    const knownBaseIdx = new Set([0]);
    if (isEdgeAB) knownBaseIdx.add(1);
    if (isDiagAC) knownBaseIdx.add(2);

    let rabBase = null, rabS = null, oDir = null;
    if (!isHorizontalPlane) {
      oDir = M.chooseObaranjeDir(monge, isEdgeAB ? A : S, traces);
      const rabA = M.emitObaranjePoint(sb, monge, `Obaranje ravnine ${lE}`, lA, A, traces, oDir);

      if (isEdgeAB) {
        const rabB = M.emitObaranjePoint(sb, monge, `Obaranje ravnine ${lE}`, lB, B, traces, oDir);
        rabS = M.rabbatPoint(monge, S, traces.hA, traces.hB, oDir);
        const sideTrueLen = G.dist2(rabA.pTrue, rabB.pTrue);
        const midAB2 = G.mid2(rabA.pTrue, rabB.pTrue);
        sb.addLine('Prava veličina osnove u (E)', `Spoji oboreni brid (${lA})–(${lB}) (a = ${G.fmt(sideTrueLen)} mm)`, `Spoji (${lA}) i (${lB}) — to je prava veličina stranice osnove.`, rabA.pTrue, rabB.pTrue, 'construction', '', { tool: 'ruler' });
        sb.addLine('Prava veličina osnove u (E)', `Simetrala brida (${lA})(${lB}) → središte (${lS})`, `Na polovištu brida (${lA})(${lB}) postavi okomicu i odmjeri apotemu — dobijaš središte (${lS})!`, midAB2, rabS.pTrue, 'construction', '', {
          tool: 'setsquare', perp: { at: midAB2, a: rabA.pTrue, b: rabB.pTrue, label: `⊥ (${lA})(${lB})` }
        });
        sb.addPoint('Prava veličina osnove u (E)', `Označi oboreno središte (${lS})`, `Središte opisane kružnice pravilne osnove.`, rabS.pTrue, `(${lS})`);
      } else {
        rabS = M.emitObaranjePoint(sb, monge, `Obaranje ravnine ${lE}`, lS, S, traces, oDir);
      }

      const Rtrue = G.dist2(rabS.pTrue, rabA.pTrue);
      sb.addCircle(
        'Prava veličina osnove u (E)',
        `Opiši kružnicu oko (${lS}) kroz (${lA}) (r = ${G.fmt(Rtrue)} mm)`,
        `Zabodi šestar u (${lS}), otvori do (${lA}) (r = ${G.fmt(Rtrue)} mm) i opiši kružnicu osnove.`,
        rabS.pTrue, Rtrue, 'circle'
      );

      rabBase = base3D.map(pt3 => M.rabbatPoint(monge, pt3, traces.hA, traces.hB, oDir));
      const sideTrueLen = G.dist2(rabBase[0].pTrue, rabBase[1].pTrue);
      for (let i = 1; i < nSides; i++) {
        if (isEdgeAB && i === 1) continue;
        sb.addPoint('Prava veličina osnove u (E)', `Označi oboreni vrh (${baseNames[i]})`, `Šestarom na kružnici odmjeri dužinu stranice a = ${G.fmt(sideTrueLen)} mm od (${baseNames[i - 1]}) → (${baseNames[i]}).`, rabBase[i].pTrue, `(${baseNames[i]})`, 'point', {
          measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `a = ${G.fmt(sideTrueLen)} mm`, tool: 'compass', to: rabBase[i].pTrue, destA: rabBase[i - 1].pTrue, destB: rabBase[i].pTrue }
        });
      }
      for (let i = 0; i < nSides; i++) {
        const j = (i + 1) % nSides;
        if (isEdgeAB && i === 0) continue;
        sb.addLine('Prava veličina osnove u (E)', `Spoji (${baseNames[i]})–(${baseNames[j]}) u pravoj veličini`, `Stranica pravilne osnove a = ${G.fmt(G.dist2(rabBase[i].pTrue, rabBase[j].pTrue))} mm.`, rabBase[i].pTrue, rabBase[j].pTrue, 'construction', '', { tool: 'ruler' });
      }

      if (isEdgeAB && (parsed.solid === 'piramida' || parsed.solid === 'tetraedar' || parsed.solid === 'oktaedar' || parsed.solid === 'zarubljena_piramida')) {
        M.emitReturnObaranjePoint(sb, monge, 'Vraćanje osnove u 1. projekciju', lS, S, traces, oDir);
      }
      for (let i = 1; i < nSides; i++) {
        if (knownBaseIdx.has(i)) continue;
        M.emitReturnObaranjePoint(sb, monge, 'Vraćanje osnove u 1. projekciju', baseNames[i], base3D[i], traces, oDir);
      }
    } else {
      sb.addCircle('Osnova u horizontalnoj ravnini', `Opiši kružnicu oko ${lS}' kroz ${lA}' (r = ${G.fmt(R3)} mm)`, `Ravnina je horizontalna, pa je osnova u 1. projekciji u pravoj veličini.`, monge.H(S), R3, 'circle');
      for (let i = 1; i < nSides; i++) {
        if (knownBaseIdx.has(i)) continue;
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
    let prikRes = null;
    let prikBaseIdx = 0;
    let isObliqueSolid = false;

    if (parsed.solid === 'piramida' || parsed.solid === 'tetraedar') {
      const isOblique = Boolean(parsed.isOblique && parsed.solid === 'piramida' && parsed.points.V);
      isObliqueSolid = isOblique;
      const V3 = isOblique ? parsed.points.V : G.add3(S, G.scale3(nPl, height));
      const vName = parsed.solid === 'tetraedar' ? lbl(parsed, 'D') : lV;
      allVerts3D.push(V3);
      allNames.push(vName);
      if (isOblique) {
        sb.addMongePoint('Vrh kose piramide', vName, V3, true);
      } else if (rabS && Math.abs(S.z) > 0.3) {
        prikRes = M.emitHeightViaPriklonica(sb, monge, 'Visina tijela (1. projekcija)', lS, vName, S, V3, rabS, traces);
      } else {
        sb.addPoint('Visina tijela (1. projekcija)', `Označi vrh ${vName}'`, `Prva projekcija vrha ${vName} (vertikalna osa iznad ${lS}').`, monge.H(V3), `${vName}'`);
      }
      faces.push(baseNames.map((_, idx) => idx));
      for (let i = 0; i < nSides; i++) faces.push([i, (i + 1) % nSides, nSides]);
    } else if (parsed.solid === 'oktaedar') {
      const topCenter = G.add3(S, G.scale3(nPl, height));
      if (rabS && Math.abs(S.z) > 0.3) {
        prikRes = M.emitHeightViaPriklonica(sb, monge, 'Visina gornje strane oktaedra', lS, 'S1', S, topCenter, rabS, traces);
      }
      const topNames = ['D', 'E', 'F'].map(k => lbl(parsed, k));
      const s1H = monge.H(topCenter);
      for (let i = 0; i < 3; i++) {
        const opp = G.add3(
          { x: 2 * S.x - base3D[i].x, y: 2 * S.y - base3D[i].y, z: 2 * S.z - base3D[i].z },
          G.scale3(nPl, height)
        );
        allVerts3D.push(opp);
        allNames.push(topNames[i]);
        const oH = monge.H(opp);
        const rLen = G.dist2(monge.H(S), baseH[i]);
        sb.addLine('Gornja strana oktaedra (1. projekcija)', `Vrh ${topNames[i]}' simetrično od ${baseNames[i]}' oko S1'`, `Iz S1' povuci liniju paralelnu i suprotnu od ${lS}'${baseNames[i]}' (ista dužina ${G.fmt(rLen)} mm) → ${topNames[i]}'.`, s1H, oH, 'construction', '', {
          tool: 'ruler', parallel: { a: monge.H(S), b: baseH[i], label: `∥ ${lS}'${baseNames[i]}'` },
          measure: { a: monge.H(S), b: baseH[i], label: `UZMI d=${G.fmt(rLen)} mm`, tool: 'compass', to: oH, destA: s1H, destB: oH }
        });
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
      if (rabS && Math.abs(S.z) > 0.3) {
        prikRes = M.emitHeightViaPriklonica(sb, monge, 'Visina zarubljene piramide', lS, 'S1', S, topCenter, rabS, traces);
      }
      const s1H = monge.H(topCenter);
      const topNames = [...BASE_ALPHA].slice(nSides, 2 * nSides).map(k => lbl(parsed, k));
      for (let i = 0; i < nSides; i++) {
        const radial = G.sub3(base3D[i], S);
        const topPt = G.add3(topCenter, G.scale3(radial, ratio));
        allVerts3D.push(topPt);
        allNames.push(topNames[i]);
        const tH = monge.H(topPt);
        sb.addLine('Gornja osnova zarubljene piramide', `Iz S1' paralelno sa ${lS}'${baseNames[i]}' (omjer ${ratio}) → ${topNames[i]}'`, `Iz gornjeg centra S1' nanesi ${Math.round(ratio * 100)}% dužine |${lS}'${baseNames[i]}'| paralelno sa ${lS}'${baseNames[i]}' → ${topNames[i]}'.`, s1H, tH, 'construction', '', {
          tool: 'ruler', parallel: { a: monge.H(S), b: baseH[i], label: `∥ ${lS}'${baseNames[i]}'` }
        });
        sb.addPoint('Gornja osnova zarubljene piramide', `Označi vrh ${topNames[i]}'`, `Prva projekcija gornjeg vrha ${topNames[i]}.`, tH, `${topNames[i]}'`);
      }
      faces.push(baseNames.map((_, idx) => idx));
      faces.push(topNames.map((_, idx) => nSides + idx));
      for (let i = 0; i < nSides; i++) {
        const j = (i + 1) % nSides;
        faces.push([i, j, nSides + j, nSides + i]);
      }
    } else {
      // Kocka / Prizma (uspravna ili kosa)
      const isObliquePrism = Boolean(parsed.isOblique && parsed.solid === 'prizma' && parsed.points.V);
      isObliqueSolid = isObliquePrism;
      const shiftVec = isObliquePrism ? G.sub3(parsed.points.V, S) : G.scale3(nPl, height);
      const topDefault = [...BASE_ALPHA].slice(nSides, 2 * nSides);
      const topLetters = topDefault.map(k => lbl(parsed, k));

      // Pick a base vertex with non-zero z for priklonica height
      if (rabBase) {
        let bestZ = -1;
        for (let i = 0; i < nSides; i++) {
          if (Math.abs(base3D[i].z) > bestZ) { bestZ = Math.abs(base3D[i].z); prikBaseIdx = i; }
        }
      }
      const refTop3 = G.add3(base3D[prikBaseIdx], shiftVec);
      const refTopH = monge.H(refTop3);

      if (isObliquePrism) {
        sb.addMongePoint('Osa kose prizme', lV, parsed.points.V, true);
        const dAxisH = G.dist2(monge.H(S), monge.H(parsed.points.V));
        sb.addLine('Gornja osnova (1. projekcija)', `Iz ${baseNames[prikBaseIdx]}' paralelno sa ${lS}'${lV}' → ${topLetters[prikBaseIdx]}'`, `Prisloni lenjir uz osu ${lS}'${lV}', klizni do ${baseNames[prikBaseIdx]}' i prenesi šestarom istu dužinu → ${topLetters[prikBaseIdx]}'.`, baseH[prikBaseIdx], refTopH, 'construction', '', {
          tool: 'ruler', parallel: { a: monge.H(S), b: monge.H(parsed.points.V), label: `∥ ${lS}'${lV}'` },
          measure: dAxisH > 0.5 ? { a: monge.H(S), b: monge.H(parsed.points.V), label: `UZMI d=${G.fmt(dAxisH)} mm`, tool: 'compass', to: refTopH, destA: baseH[prikBaseIdx], destB: refTopH } : null
        });
        sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${topLetters[prikBaseIdx]}'`, `Prva projekcija prvog gornjeg vrha.`, refTopH, `${topLetters[prikBaseIdx]}'`);
      } else if (rabBase && Math.abs(base3D[prikBaseIdx].z) > 0.3) {
        prikRes = M.emitHeightViaPriklonica(sb, monge, 'Gornja osnova (1. projekcija)', baseNames[prikBaseIdx], topLetters[prikBaseIdx], base3D[prikBaseIdx], refTop3, rabBase[prikBaseIdx], traces);
      } else {
        sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${topLetters[prikBaseIdx]}'`, `Gornji vrh se u 1. projekciji poklapa sa ${baseNames[prikBaseIdx]}' (horizontalna osnova).`, refTopH, `${topLetters[prikBaseIdx]}'`);
      }

      const top3DList = base3D.map(b => G.add3(b, shiftVec));
      top3DList.forEach((t, i) => { allVerts3D.push(t); allNames.push(topLetters[i]); });

      const projEdgeLen = G.dist2(baseH[prikBaseIdx], refTopH);
      for (let i = 0; i < nSides; i++) {
        if (i === prikBaseIdx) continue;
        const tH = monge.H(top3DList[i]);
        if (projEdgeLen > 0.4) {
          sb.addLine('Gornja osnova (1. projekcija)', `Iz ${baseNames[i]}' paralelno sa ${baseNames[prikBaseIdx]}'${topLetters[prikBaseIdx]}' (d = ${G.fmt(projEdgeLen)} mm) → ${topLetters[i]}'`, `Prisloni lenjir uz ${baseNames[prikBaseIdx]}'${topLetters[prikBaseIdx]}', klizni do ${baseNames[i]}' i šestarom prenesi istu dužinu (${G.fmt(projEdgeLen)} mm) → ${topLetters[i]}'.`, baseH[i], tH, 'construction', '', {
            tool: 'ruler',
            parallel: { a: baseH[prikBaseIdx], b: refTopH, label: `∥ ${baseNames[prikBaseIdx]}'${topLetters[prikBaseIdx]}'` },
            measure: { a: baseH[prikBaseIdx], b: refTopH, label: `UZMI d=${G.fmt(projEdgeLen)} mm`, tool: 'compass', to: tH, destA: baseH[i], destB: tH }
          });
        }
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

    // EXPLICIT LIFTING TO 2ND PROJECTION (F'') — NO MORE TELEPORTING!
    // 1) Base vertices via horizontal sutražnica (or compass z from obaranje)
    for (let i = 0; i < nSides; i++) {
      if (knownBaseIdx.has(i)) continue;
      M.emitLiftBasePointToF(sb, monge, 'Podizanje osnove u 2. projekciju (F)', allNames[i], allVerts3D[i], traces, rabBase ? rabBase[i] : null);
    }

    // 2) Upper vertices / apex
    if (parsed.solid === 'piramida' || parsed.solid === 'tetraedar') {
      if (!isObliqueSolid) {
        M.emitLiftTopPointToF(sb, monge, 'Podizanje vrha u 2. projekciju (F)', allNames[nSides], allVerts3D[nSides], { fromObaranje: prikRes });
      }
    } else if (parsed.solid === 'oktaedar' || parsed.solid === 'zarubljena_piramida') {
      if (prikRes) {
        M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', 'S1', G.add3(S, G.scale3(nPl, height)), { fromObaranje: prikRes });
      }
      for (let i = nSides; i < allVerts3D.length; i++) {
        M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', allNames[i], allVerts3D[i], {});
      }
    } else {
      // Cube / Prism: lift ref top corner from priklonica (or ∥ S''V'' if oblique), then ALL others ∥ ref edge!
      if (isObliqueSolid) {
        const sF = monge.F(S), vF = monge.F(parsed.points.V);
        for (let i = 0; i < nSides; i++) {
          M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', allNames[nSides + i], allVerts3D[nSides + i], {
            baseName: allNames[i], baseF: allF[i],
            parallelTo: { aF: sF, bF: vF, label: `${lS}''${lV}''` }
          });
        }
      } else {
        M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', allNames[nSides + prikBaseIdx], allVerts3D[nSides + prikBaseIdx], {
          fromObaranje: prikRes
        });
        const refBaseF = allF[prikBaseIdx];
        const refTopF = allF[nSides + prikBaseIdx];
        const refLblF = `${allNames[prikBaseIdx]}''${allNames[nSides + prikBaseIdx]}''`;
        for (let i = 0; i < nSides; i++) {
          if (i === prikBaseIdx) continue;
          M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', allNames[nSides + i], allVerts3D[nSides + i], {
            baseName: allNames[i], baseF: allF[i],
            parallelTo: { aF: refBaseF, bF: refTopF, label: refLblF }
          });
        }
      }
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
    const xA = { x: monge.x0 - 80, y: monge.y0 };
    const xB = { x: monge.x0 + 80, y: monge.y0 };

    sb.addMongeAxes(85, 170, 125, 130);
    sb.addMongePoint(`Osa ${lS}${lV}`, lS, S, true);
    sb.addMongePoint(`Osa ${lS}${lV}`, lV, V, true);

    // 1. Explicit construction of plane E ⊥ SV through S via horizontal/frontal sutražnica!
    const pl = M.emitPlanePerpToLine(sb, monge, `Ravnina osnove E ⊥ ${lS}${lV}`, `${lS}${lV}`, S, V, 'E', { sLbl: lS, vLbl: lV });
    const nPl = pl.eq.n;
    const dPl = pl.eq.d;

    let eU3D, foot3D, p0Len;
    if (!touchF) {
      const denom2 = nPl.x * nPl.x + nPl.y * nPl.y;
      if (denom2 < 1e-6) throw new Error('Osa SV je vertikalna — ravnina osnove ne siječe horizontalnicu H.');
      eU3D = G.norm3({ x: -nPl.y, y: nPl.x, z: 0 });
      const eSlope = G.norm3(G.cross3(nPl, eU3D));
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
    if (p0Len < 0.5) throw new Error(`Središte ${lS} leži na samom tragu ravnine — poluprečnik osnove bi bio 0.`);

    const sH = monge.H(S), sF = monge.F(S);
    const tA2D = touchF ? pl.traces.fA : pl.traces.hA;
    const tB2D = touchF ? pl.traces.fB : pl.traces.hB;
    const foot2D = touchF ? monge.F(foot3D) : monge.H(foot3D);
    const traceLbl = touchF ? "eF''" : "eH'";

    // 2. Explicit obaranje of S around touch trace (eH' or eF'') with full visual guides!
    const sProj = touchF ? sF : sH;
    const uTrace2D = G.norm2(G.sub2(tB2D, tA2D));
    const liftCoord = touchF ? Math.abs(S.y) : Math.abs(S.z);
    const So = G.add2(sProj, G.scale2(uTrace2D, liftCoord));
    let dirOut = G.sub2(sProj, foot2D);
    if (G.len2(dirOut) < G.EPS) dirOut = G.perp2(uTrace2D);
    else dirOut = G.norm2(dirOut);
    const Strue = G.add2(foot2D, G.scale2(dirOut, p0Len));

    const srcMeasA = monge.X(S.x);
    const srcMeasB = touchF ? sH : sF;

    sb.addLine(`Obaranje središta ${lS}`, `Prenesi ${touchF ? 'y' : 'z'}(${lS}) = ${G.fmt(liftCoord)} mm ∥ ${traceLbl} → ${lS}o`, `Uzmi šestarom ${touchF ? `y(${lS}) iz 1. projekcije` : `z(${lS}) iz 2. projekcije`} (${G.fmt(liftCoord)} mm) i nanesi paralelno sa ${traceLbl} iz ${lS}${touchF ? "''" : "'"} → ${lS}o.`, sProj, So, 'construction', '', {
      tool: 'ruler',
      parallel: { a: tA2D, b: tB2D, label: `∥ ${traceLbl}` },
      measure: { a: srcMeasA, b: srcMeasB, label: `UZMI ${touchF ? 'y' : 'z'}=${G.fmt(liftCoord)} mm`, tool: 'compass', to: So, destA: sProj, destB: So }
    });
    sb.addPoint(`Obaranje središta ${lS}`, `Označi ${lS}o`, `Pomoćna tačka ${lS}o za priklonicu po.`, So, `${lS}o`);
    sb.addLine(`Obaranje središta ${lS}`, `Okomica iz ${lS}${touchF ? "''" : "'"} na ${traceLbl}`, `Postavi trokut pod 90° na ${traceLbl} kroz ${lS}${touchF ? "''" : "'"} i produži na stranu obaranja.`, foot2D, Strue, 'construction', '', {
      tool: 'setsquare', perp: { at: foot2D, a: tA2D, b: tB2D, label: `⊥ ${traceLbl}` }
    });
    sb.addLine(`Obaranje središta ${lS}`, `Spoji podnožje na ${traceLbl} sa ${lS}o (priklonica po = ${G.fmt(p0Len)} mm)`, `Prava udaljenost središta od traga iznosi po = ${G.fmt(p0Len)} mm.`, foot2D, So, 'trace', 'po', { tool: 'ruler' });
    sb.addArc(`Obaranje središta ${lS}`, `Šestarom prenesi po = ${G.fmt(p0Len)} mm → (${lS})`, `Zabodi šestar na ${traceLbl}, otvori do ${lS}o (r = ${G.fmt(p0Len)} mm) i prenesi lukom na okomicu → (${lS}).`, foot2D, p0Len, So, Strue, 'arc');
    sb.addPoint(`Obaranje središta ${lS}`, `Označi oboreno središte (${lS})`, `Pravi položaj središta osnove (${lS}).`, Strue, `(${lS})`);

    const halfSector = Math.PI / nSides;
    const Rcirc = byVertex ? p0Len : (p0Len / Math.cos(halfSector));

    sb.addCircle(
      'Prava veličina osnove u (E)',
      `Opiši kružnicu oko (${lS}) poluprečnika r = ${G.fmt(Rcirc)} mm`,
      byVertex
        ? `Osnova vrhom dodiruje ${touchF ? 'F' : 'H'}, pa je poluprečnik kružnice r = po = ${G.fmt(Rcirc)} mm.`
        : `Osnova bridom dodiruje ${touchF ? 'F' : 'H'}, pa je apotema po = ${G.fmt(p0Len)} mm i poluprečnik opisane kružnice r = ${G.fmt(Rcirc)} mm.`,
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

    const aTrue = G.dist2(baseTrue2D[0], baseTrue2D[1]);
    for (let i = 0; i < nSides; i++) {
      const touches = byVertex ? (i === 0) : (i === 0 || i === nSides - 1);
      sb.addPoint(
        'Prava veličina osnove u (E)',
        `Označi oboreni vrh (${baseNames[i]})`,
        touches ? `Vrh (${baseNames[i]}) leži direktno na tragu ${traceLbl} (dodiruje ${touchF ? 'F' : 'H'}).` : `Šestarom na kružnici odmjeri stranicu a = ${G.fmt(aTrue)} mm → (${baseNames[i]}).`,
        baseTrue2D[i], `(${baseNames[i]})`, 'point',
        (!touches && i > 0) ? { measure: { a: baseTrue2D[0], b: baseTrue2D[1], label: `a=${G.fmt(aTrue)} mm`, tool: 'compass', to: baseTrue2D[i], destA: baseTrue2D[i - 1], destB: baseTrue2D[i] } } : null
      );
    }
    for (let i = 0; i < nSides; i++) {
      const j = (i + 1) % nSides;
      sb.addLine('Prava veličina osnove u (E)', `Spoji (${baseNames[i]})–(${baseNames[j]})`, `Brid osnove a = ${G.fmt(aTrue)} mm.`, baseTrue2D[i], baseTrue2D[j], 'construction', '', { tool: 'ruler' });
    }

    const baseH = base3D.map(p => monge.H(p));
    const baseF = base3D.map(p => monge.F(p));

    // 3. Full 4-step reverse obaranje into primary projection (H or F)!
    const primProj = touchF ? baseF : baseH;
    const primSuf = touchF ? "''" : "'";
    const primPhase = touchF ? 'Vraćanje osnove u 2. projekciju (F)' : 'Vraćanje osnove u 1. projekciju (H)';
    const primPoPts = [];

    for (let i = 0; i < nSides; i++) {
      const coord = touchF ? Math.abs(base3D[i].y) : Math.abs(base3D[i].z);
      const footI = G.footOnLine2(baseTrue2D[i], tA2D, tB2D);
      const trueD = G.dist2(footI, baseTrue2D[i]);
      const pOi = G.add2(primProj[i], G.scale2(uTrace2D, coord));
      primPoPts.push({ pH: primProj[i], pO: pOi, foot: footI });

      if (coord < 0.25) {
        sb.addPoint(primPhase, `${baseNames[i]}${primSuf} se poklapa sa (${baseNames[i]})`, `Tačka leži direktno na tragu ${traceLbl}, pa se projekcija poklapa sa oborenom tačkom.`, primProj[i], `${baseNames[i]}${primSuf}`);
      } else {
        sb.addLine(primPhase, `Okomica iz (${baseNames[i]}) na ${traceLbl}`, `Postavi trokut pod 90° na ${traceLbl} kroz (${baseNames[i]}) do podnožja na tragu.`, baseTrue2D[i], footI, 'construction', '', {
          tool: 'setsquare', perp: { at: footI, a: tA2D, b: tB2D, label: `⊥ ${traceLbl}` }
        });
        sb.addArc(primPhase, `Šestarom vrati (${baseNames[i]}) na priklonicu → ${baseNames[i]}o`, `Zabodi šestar na ${traceLbl}, otvori do (${baseNames[i]}) (r = ${G.fmt(trueD)} mm) i prenesi lukom na priklonicu po → ${baseNames[i]}o.`, footI, trueD, baseTrue2D[i], pOi, 'arc');
        sb.addLine(primPhase, `Iz ${baseNames[i]}o paralelno sa ${traceLbl} → ${baseNames[i]}${primSuf}`, `Prisloni lenjir uz ${traceLbl}, klizni do ${baseNames[i]}o i povuci paralelu do okomice iz (${baseNames[i]}) → ${baseNames[i]}${primSuf}!`, pOi, primProj[i], 'construction', '', {
          tool: 'ruler', parallel: { a: tA2D, b: tB2D, label: `∥ ${traceLbl}` }
        });
        sb.addPoint(primPhase, `Označi vrh ${baseNames[i]}${primSuf}`, `Projekcija vrha ${baseNames[i]}.`, primProj[i], `${baseNames[i]}${primSuf}`);
      }
    }

    // 4. Assemble full solid & construct prism upper base explicitly parallel to SV!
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
      const refA = touchF ? sF : sH;
      const refB = touchF ? monge.F(V) : monge.H(V);
      const refLbl = touchF ? `${lS}''${lV}''` : `${lS}'${lV}'`;
      const dRef = G.dist2(refA, refB);
      for (let i = 0; i < nSides; i++) {
        const tP = touchF ? monge.F(allVerts3D[nSides + i]) : monge.H(allVerts3D[nSides + i]);
        sb.addLine('Gornja osnova prizme', `Iz ${baseNames[i]}${primSuf} paralelno sa ${refLbl} → ${topLetters[i]}${primSuf}`, `Prisloni lenjir uz ${refLbl}, klizni do ${baseNames[i]}${primSuf} i šestarom prenesi dužinu ose (${G.fmt(dRef)} mm) → ${topLetters[i]}${primSuf}.`, primProj[i], tP, 'construction', '', {
          tool: 'ruler', parallel: { a: refA, b: refB, label: `∥ ${refLbl}` },
          measure: dRef > 0.5 ? { a: refA, b: refB, label: `UZMI d=${G.fmt(dRef)} mm`, tool: 'compass', to: tP, destA: primProj[i], destB: tP } : null
        });
        sb.addPoint('Gornja osnova prizme', `Označi ${topLetters[i]}${primSuf}`, `Gornji vrh prizme.`, tP, `${topLetters[i]}${primSuf}`);
      }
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

    // Visibility in primary projection
    if (!touchF) {
      emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, allNames, "'", G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 0, z: 1 }));
    } else {
      emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, allNames, "''", G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 1, z: 0 }));
    }

    // 5. Lift base vertices into secondary projection explicitly (sutražnica / compass transfer from Po)!
    const secPhase = touchF ? 'Prenos osnove u 1. projekciju (H)' : 'Podizanje osnove u 2. projekciju (F)';
    if (!touchF) {
      for (let i = 0; i < nSides; i++) {
        M.emitLiftBasePointToF(sb, monge, secPhase, baseNames[i], base3D[i], pl.traces, primPoPts[i]);
      }
    } else {
      // Touching F: lift from F'' down to H' via compass transfer of y = |P''–Po| (or y = 0 on x-axis)!
      for (let i = 0; i < nSides; i++) {
        const pF = baseF[i], pH = baseH[i], pX = monge.X(base3D[i].x);
        const yLen = Math.abs(base3D[i].y);
        sb.addLine(secPhase, `Spusti vertikalu iz ${baseNames[i]}'' u 1. projekciju`, `Iz ${baseNames[i]}'' spusti okomicu (⊥ x) u 1. projekciju.`, pF, pH, 'construction', '', {
          tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
        });
        if (yLen < 0.25) {
          sb.addPoint(secPhase, `Označi ${baseNames[i]}' na x-osi (y = 0)`, `Tačka leži u Π2 (y = 0), pa je ${baseNames[i]}' na x-osi.`, pH, `${baseNames[i]}'`);
        } else {
          sb.addPoint(secPhase, `Prenesi y(${baseNames[i]}) = ${G.fmt(yLen)} mm šestarom → ${baseNames[i]}'`, `Uzmi šestarom y(${baseNames[i]}) = |${baseNames[i]}''${baseNames[i]}o| iz obaranja (${G.fmt(yLen)} mm) i prenesi ispod x-ose → ${baseNames[i]}'!`, pH, `${baseNames[i]}'`, 'point', {
            measure: { a: primPoPts[i].pH, b: primPoPts[i].pO, label: `UZMI y=${G.fmt(yLen)} mm`, tool: 'compass', to: pH, destA: pX, destB: pH }
          });
        }
      }
    }

    // For prism: transfer upper base vertices in secondary projection parallel to SV!
    if (parsed.isPrismBody) {
      const secA = touchF ? sH : sF;
      const secB = touchF ? monge.H(V) : monge.F(V);
      const secLbl = touchF ? `${lS}'${lV}'` : `${lS}''${lV}''`;
      const secSuf = touchF ? "'" : "''";
      const dSec = G.dist2(secA, secB);
      for (let i = 0; i < nSides; i++) {
        const bPt = touchF ? baseH[i] : baseF[i];
        const tPt = touchF ? allH[nSides + i] : allF[nSides + i];
        const pFrom = touchF ? allF[nSides + i] : allH[nSides + i];
        const pX = monge.X(allVerts3D[nSides + i].x);
        sb.addLine('Gornja osnova (druga projekcija)', `Vertikala iz ${allNames[nSides + i]}${primSuf} i paralela sa ${secLbl} → ${allNames[nSides + i]}${secSuf}`, `Iz ${baseNames[i]}${secSuf} povuci paralelu sa ${secLbl} (šestarom d = ${G.fmt(dSec)} mm) do vertikale iz ${allNames[nSides + i]}${primSuf} → ${allNames[nSides + i]}${secSuf}!`, bPt, tPt, 'construction', '', {
          tool: 'ruler', parallel: { a: secA, b: secB, label: `∥ ${secLbl}` },
          measure: dSec > 0.5 ? { a: secA, b: secB, label: `UZMI d=${G.fmt(dSec)} mm`, tool: 'compass', to: tPt, destA: bPt, destB: tPt } : null
        });
        sb.addLine('Gornja osnova (druga projekcija)', `Ordinata za ${allNames[nSides + i]}${secSuf}`, `Vertikalna ordinata (⊥ x) povezuje obje projekcije vrha ${allNames[nSides + i]}.`, pFrom, tPt, 'construction', '', {
          tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
        });
        sb.addPoint('Gornja osnova (druga projekcija)', `Označi ${allNames[nSides + i]}${secSuf}`, `Projekcija gornjeg vrha ${allNames[nSides + i]}.`, tPt, `${allNames[nSides + i]}${secSuf}`);
      }
    }

    // Visibility in secondary projection
    if (!touchF) {
      emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, allNames, "''", G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 1, z: 0 }));
    } else {
      emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, allNames, "'", G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 0, z: 1 }));
    }

    return {
      title: `${parsed.label} — ${lS}(${S.x},${S.y},${S.z}), ${lV}(${V.x},${V.y},${V.z})`,
      monge,
      steps: sb.steps,
      result3D: { names: allNames, verts: allVerts3D, faces }
    };
  }

  // ========================================================================
  // SOLVER 3: TIJELO SA BRIDOM NA PRAVCU p(M,N) I VRHOM A (bilo gdje u 3D!)
  // ========================================================================
  function solveSolidEdgeLine(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const A = parsed.points.A;
    const Mpt = parsed.points.M;
    const Npt = parsed.points.N;
    const lA = lbl(parsed, 'A');
    const lM = lbl(parsed, 'M');
    const lN = lbl(parsed, 'N');

    let solidKind = parsed.solid || (parsed.type === 'tetrahedron_edge_line' ? 'tetraedar' : 'kocka');
    let nSides = parsed.nSides || (solidKind === 'tetraedar' ? 3 : 4);
    if (solidKind === 'tetraedar') nSides = 3;
    if (solidKind === 'kocka' || solidKind === 'heksaedar') nSides = 4;

    sb.addMongeAxes(85, 165, 125, 130);
    sb.addMongePoint('Zadani elementi', lA, A, true);
    sb.addMongePoint('Zadani elementi', lM, Mpt, true);
    sb.addMongePoint('Zadani elementi', lN, Npt, true);

    const dP = G.sub3(Npt, Mpt);
    const uP = G.norm3(dP);
    const tFoot = G.dot3(G.sub3(A, Mpt), uP);
    const Foot3 = G.add3(Mpt, G.scale3(uP, tFoot));
    const hDist = G.dist3(A, Foot3);
    if (hDist < 0.5) {
      throw new Error(`Tačka ${lA} leži na pravcu p(${lM},${lN}) — ne definiše ravninu osnove.`);
    }

    // 1. Explicit construction of plane E(p, A) via p's piercing points + parallel q ∥ p through A!
    const pl = M.emitPlaneFromLineAndPoint(sb, monge, 'Pravac p i ravnina osnove E(p, A)', 'p', Mpt, Npt, A, 'E', { lM, lN, lA });
    const nPl = pl.eq.n;

    const uPerp = G.norm3(G.sub3(A, Foot3));
    let base3D = [];
    let edgeLen = hDist;

    if (nSides === 3) {
      edgeLen = (hDist * 2) / Math.sqrt(3);
      const B = G.add3(Foot3, G.scale3(uP, -edgeLen / 2));
      const C = G.add3(Foot3, G.scale3(uP, edgeLen / 2));
      base3D = [A, B, C];
    } else if (nSides === 4) {
      edgeLen = hDist;
      const B = Foot3;
      const C = G.add3(B, G.scale3(uP, edgeLen));
      const D = G.add3(A, G.scale3(uP, edgeLen));
      base3D = [A, B, C, D];
    } else {
      const apothem = (nSides % 2 === 0)
        ? (hDist / 2)
        : (hDist * Math.cos(Math.PI / nSides)) / (1 + Math.cos(Math.PI / nSides));
      const Rcirc = apothem / Math.cos(Math.PI / nSides);
      edgeLen = 2 * apothem * Math.tan(Math.PI / nSides);
      const S = G.add3(Foot3, G.scale3(uPerp, apothem));
      const halfSec = Math.PI / nSides;
      for (let k = 0; k < nSides; k++) {
        const th = -halfSec - k * (2 * Math.PI / nSides);
        const compPerp = -Rcirc * Math.cos(th);
        const compP = Rcirc * Math.sin(th);
        base3D.push(G.add3(S, G.add3(G.scale3(uPerp, compPerp), G.scale3(uP, compP))));
      }
    }

    const S3 = base3D.reduce((acc, p) => G.add3(acc, p), { x: 0, y: 0, z: 0 });
    S3.x /= nSides; S3.y /= nSides; S3.z /= nSides;

    const baseNames = [...BASE_ALPHA].slice(0, nSides).map(k => lbl(parsed, k));
    let verts = [...base3D];
    let names = [...baseNames];
    let faces = [];
    const hVal = solidKind === 'tetraedar' ? edgeLen * Math.sqrt(2 / 3) : (solidKind === 'kocka' ? edgeLen : (parsed.v || edgeLen * 1.3));

    if (solidKind === 'tetraedar') {
      verts.push(G.add3(S3, G.scale3(nPl, hVal)));
      names.push(lbl(parsed, 'D'));
      faces = [[0, 1, 2], [0, 1, 3], [1, 2, 3], [2, 0, 3]];
    } else if (solidKind === 'piramida') {
      verts.push(G.add3(S3, G.scale3(nPl, hVal)));
      names.push(lbl(parsed, 'V'));
      faces.push(baseNames.map((_, idx) => idx));
      for (let i = 0; i < nSides; i++) faces.push([i, (i + 1) % nSides, nSides]);
    } else {
      const topNames = [...BASE_ALPHA].slice(nSides, 2 * nSides).map(k => lbl(parsed, k));
      base3D.forEach((b, i) => {
        verts.push(G.add3(b, G.scale3(nPl, hVal)));
        names.push(topNames[i]);
      });
      faces.push(baseNames.map((_, idx) => idx));
      faces.push(topNames.map((_, idx) => nSides + idx));
      for (let i = 0; i < nSides; i++) {
        const j = (i + 1) % nSides;
        faces.push([i, j, nSides + j, nSides + i]);
      }
    }

    const allH = verts.map(v => monge.H(v));
    const allF = verts.map(v => monge.F(v));

    let rabBase = null, prikRes = null, prikBaseIdx = 0;

    if (pl.traces && pl.traces.hasH) {
      const oDir = M.chooseObaranjeDir(monge, A, pl.traces);
      const rabA = M.emitObaranjePoint(sb, monge, 'Obaranje ravnine osnove (E)', lA, A, pl.traces, oDir);
      const rabM = M.emitObaranjePoint(sb, monge, 'Obaranje ravnine osnove (E)', lM, Mpt, pl.traces, oDir);
      const rabN = M.emitObaranjePoint(sb, monge, 'Obaranje ravnine osnove (E)', lN, Npt, pl.traces, oDir);

      const [pT1, pT2] = G.extendSeg2(rabM.pTrue, rabN.pTrue, 18, 18);
      sb.addLine('Obaranje ravnine osnove (E)', `Spoji (${lM})–(${lN}) → oboreni pravac (p)`, `Spoji oborene tačke (${lM}) i (${lN}) — to je pravac (p) u pravoj veličini na kojem leži brid osnove!`, pT1, pT2, 'trace', '(p)', { tool: 'ruler' });

      rabBase = base3D.map(pt => M.rabbatPoint(monge, pt, pl.traces.hA, pl.traces.hB, oDir));

      if (nSides === 4) {
        sb.addLine('Prava veličina osnove u (E)', `Okomica iz (${lA}) na (p) → (${names[1]})`, `Postavi trokut pod 90° na (p) kroz (${lA}) — presjek daje (${names[1]}) i dužinu brida a = ${G.fmt(edgeLen)} mm.`, rabBase[0].pTrue, rabBase[1].pTrue, 'construction', '', {
          tool: 'setsquare', perp: { at: rabBase[1].pTrue, a: pT1, b: pT2, label: '⊥ (p)' }
        });
        sb.addPoint('Prava veličina osnove u (E)', `Označi (${names[1]}) (a = ${G.fmt(edgeLen)} mm)`, `Podnožje okomice iz (${lA}) na (p).`, rabBase[1].pTrue, `(${names[1]})`);
        sb.addLine('Prava veličina osnove u (E)', `Šestarom prenesi a = ${G.fmt(edgeLen)} mm duž (p) → (${names[2]})`, `Uzmi šestarom a = |(${lA})(${names[1]})| = ${G.fmt(edgeLen)} mm, zabodi u (${names[1]}) i nanesi duž (p) → (${names[2]}).`, rabBase[1].pTrue, rabBase[2].pTrue, 'construction', '', {
          measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${G.fmt(edgeLen)} mm`, tool: 'compass', to: rabBase[2].pTrue, destA: rabBase[1].pTrue, destB: rabBase[2].pTrue }
        });
        sb.addPoint('Prava veličina osnove u (E)', `Označi (${names[2]})`, `Vrh (${names[2]}) na pravcu (p).`, rabBase[2].pTrue, `(${names[2]})`);
        sb.addLine('Prava veličina osnove u (E)', `Iz (${lA}) paralelno sa (p) dužine a → (${names[3]})`, `Prisloni lenjir uz (p), klizni do (${lA}) i prenesi šestarom a = ${G.fmt(edgeLen)} mm → (${names[3]}).`, rabBase[0].pTrue, rabBase[3].pTrue, 'construction', '', {
          tool: 'ruler', parallel: { a: pT1, b: pT2, label: '∥ (p)' },
          measure: { a: rabBase[0].pTrue, b: rabBase[1].pTrue, label: `UZMI a=${G.fmt(edgeLen)} mm`, tool: 'compass', to: rabBase[3].pTrue, destA: rabBase[0].pTrue, destB: rabBase[3].pTrue }
        });
        sb.addPoint('Prava veličina osnove u (E)', `Označi (${names[3]})`, `Četvrti vrh kvadrata u pravoj veličini.`, rabBase[3].pTrue, `(${names[3]})`);
        sb.addLine('Prava veličina osnove u (E)', `Spoji (${names[2]})–(${names[3]})`, `Zatvori kvadrat u pravoj veličini.`, rabBase[2].pTrue, rabBase[3].pTrue, 'construction', '', { tool: 'ruler' });
      } else if (nSides === 3) {
        const foot2 = G.footOnLine2(rabA.pTrue, pT1, pT2);
        sb.addLine('Prava veličina osnove u (E)', `Visina iz (${lA}) okomito na (p) (h = ${G.fmt(hDist)} mm)`, `Spusti okomicu iz (${lA}) na (p) — od podnožja na obje strane duž (p) nanesi a/2 = ${G.fmt(edgeLen / 2)} mm (uglovi 60° iz (${lA})) → (${names[1]}) i (${names[2]}).`, rabA.pTrue, foot2, 'construction', '', {
          tool: 'setsquare', perp: { at: foot2, a: pT1, b: pT2, label: '⊥ (p)' }
        });
        sb.addPoint('Prava veličina osnove u (E)', `Označi (${names[1]}) na (p)`, `Vrh jednakostraničnog trougla na pravcu (p) (a = ${G.fmt(edgeLen)} mm).`, rabBase[1].pTrue, `(${names[1]})`);
        sb.addPoint('Prava veličina osnove u (E)', `Označi (${names[2]}) na (p)`, `Drugi vrh jednakostraničnog trougla na (p).`, rabBase[2].pTrue, `(${names[2]})`);
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3;
          sb.addLine('Prava veličina osnove u (E)', `Spoji (${names[i]})–(${names[j]})`, `Stranica jednakostraničnog trougla a = ${G.fmt(edgeLen)} mm.`, rabBase[i].pTrue, rabBase[j].pTrue, 'construction', '', { tool: 'ruler' });
        }
      } else {
        for (let i = 1; i < nSides; i++) {
          sb.addPoint('Prava veličina osnove u (E)', `Označi oboreni vrh (${names[i]})`, `Vrh pravilne ${nSides}-strane osnove (brid a = ${G.fmt(edgeLen)} mm).`, rabBase[i].pTrue, `(${names[i]})`);
          sb.addLine('Prava veličina osnove u (E)', `Spoji (${names[i - 1]})–(${names[i]})`, `Stranica osnove u pravoj veličini a = ${G.fmt(edgeLen)} mm.`, rabBase[i - 1].pTrue, rabBase[i].pTrue, 'construction', '', { tool: 'ruler' });
        }
        sb.addLine('Prava veličina osnove u (E)', `Spoji (${names[nSides - 1]})–(${names[0]})`, `Zatvori osnovu u pravoj veličini.`, rabBase[nSides - 1].pTrue, rabBase[0].pTrue, 'construction', '', { tool: 'ruler' });
      }

      // Full 4-step reverse obaranje for EVERY base vertex (B), (C), (D)...!
      for (let i = 1; i < nSides; i++) {
        M.emitReturnObaranjePoint(sb, monge, 'Vraćanje osnove u 1. projekciju', names[i], base3D[i], pl.traces, oDir);
      }

      // Height & upper vertices via priklonica po!
      if (solidKind === 'tetraedar' || solidKind === 'piramida') {
        const rabS = M.emitReturnObaranjePoint(sb, monge, 'Težište S i visina tijela', 'S', S3, pl.traces, oDir);
        if (Math.abs(S3.z) > 0.3) {
          prikRes = M.emitHeightViaPriklonica(sb, monge, 'Težište S i visina tijela', 'S', names[nSides], S3, verts[nSides], rabS, pl.traces);
        } else {
          sb.addPoint('Težište S i visina tijela', `Označi vrh ${names[nSides]}'`, `Prva projekcija vrha ${names[nSides]}.`, allH[nSides], `${names[nSides]}'`);
        }
      } else {
        let bestZ = -1;
        for (let i = 0; i < nSides; i++) {
          if (Math.abs(base3D[i].z) > bestZ) { bestZ = Math.abs(base3D[i].z); prikBaseIdx = i; }
        }
        const refTopIdx = nSides + prikBaseIdx;
        if (Math.abs(base3D[prikBaseIdx].z) > 0.3) {
          prikRes = M.emitHeightViaPriklonica(sb, monge, 'Gornja osnova (1. projekcija)', names[prikBaseIdx], names[refTopIdx], base3D[prikBaseIdx], verts[refTopIdx], rabBase[prikBaseIdx], pl.traces);
        } else {
          sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${names[refTopIdx]}'`, `Prva projekcija gornjeg vrha.`, allH[refTopIdx], `${names[refTopIdx]}'`);
        }
        const projH = G.dist2(allH[prikBaseIdx], allH[refTopIdx]);
        for (let i = 0; i < nSides; i++) {
          if (i === prikBaseIdx) continue;
          const topIdx = nSides + i;
          sb.addLine('Gornja osnova (1. projekcija)', `Iz ${names[i]}' paralelno sa ${names[prikBaseIdx]}'${names[refTopIdx]}' (d = ${G.fmt(projH)} mm) → ${names[topIdx]}'`, `Prisloni lenjir uz ${names[prikBaseIdx]}'${names[refTopIdx]}', klizni do ${names[i]}' i šestarom prenesi istu dužinu (${G.fmt(projH)} mm) → ${names[topIdx]}'.`, allH[i], allH[topIdx], 'construction', '', {
            tool: 'ruler',
            parallel: { a: allH[prikBaseIdx], b: allH[refTopIdx], label: `∥ ${names[prikBaseIdx]}'${names[refTopIdx]}'` },
            measure: projH > 0.5 ? { a: allH[prikBaseIdx], b: allH[refTopIdx], label: `UZMI d=${G.fmt(projH)} mm`, tool: 'compass', to: allH[topIdx], destA: allH[i], destB: allH[topIdx] } : null
          });
          sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${names[topIdx]}'`, `Prva projekcija vrha ${names[topIdx]}.`, allH[topIdx], `${names[topIdx]}'`);
        }
      }
    } else {
      // Horizontal plane E (base is already true shape in H!)
      for (let i = 1; i < verts.length; i++) {
        sb.addPoint('1. projekcija tijela (H)', `Označi ${names[i]}'`, `Ravnina osnove je horizontalna, pa je 1. projekcija u pravoj veličini.`, allH[i], `${names[i]}'`);
      }
    }

    emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, names, "'", G.computeEdgeVisibility(verts, faces, { x: 0, y: 0, z: 1 }));

    // EXPLICIT LIFTING TO 2ND PROJECTION (F'')
    for (let i = 1; i < nSides; i++) {
      M.emitLiftBasePointToF(sb, monge, 'Podizanje osnove u 2. projekciju (F)', names[i], verts[i], pl.traces, rabBase ? rabBase[i] : null);
    }
    if (solidKind === 'tetraedar' || solidKind === 'piramida') {
      M.emitLiftTopPointToF(sb, monge, 'Podizanje vrha u 2. projekciju (F)', names[nSides], verts[nSides], { fromObaranje: prikRes });
    } else {
      const refTopIdx = nSides + prikBaseIdx;
      M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', names[refTopIdx], verts[refTopIdx], { fromObaranje: prikRes });
      const refBaseF = allF[prikBaseIdx], refTopF = allF[refTopIdx];
      const refLblF = `${names[prikBaseIdx]}''${names[refTopIdx]}''`;
      for (let i = 0; i < nSides; i++) {
        if (i === prikBaseIdx) continue;
        M.emitLiftTopPointToF(sb, monge, 'Gornja osnova (2. projekcija F)', names[nSides + i], verts[nSides + i], {
          baseName: names[i], baseF: allF[i],
          parallelTo: { aF: refBaseF, bF: refTopF, label: refLblF }
        });
      }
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
  // SOLVER 4: USPRAVNI / KOSI ROTACIONI KONUS / VALJAK U RAVNINI E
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
    let traces;
    if (parsed.planeMode === 'three_points' && parsed.planePts && parsed.planePts.P && parsed.planePts.Q && parsed.planePts.R) {
      sb.addMongePoint(`Zadane tačke ravnine ${lE}`, 'P', parsed.planePts.P, true);
      sb.addMongePoint(`Zadane tačke ravnine ${lE}`, 'Q', parsed.planePts.Q, true);
      sb.addMongePoint(`Zadane tačke ravnine ${lE}`, 'R', parsed.planePts.R, true);
      traces = M.emitPlaneFromLineAndPoint(sb, monge, `Tragovi ravnine ${lE}(P,Q,R)`, 'p', parsed.planePts.P, parsed.planePts.Q, parsed.planePts.R, lE, { lM: 'P', lN: 'Q', lA: 'R' }).traces;
    } else {
      traces = drawPlaneTraces(sb, monge, E, lE);
    }

    const eq = M.planeEqFromE(E);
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
      sb.addMongePoint('Središte gornje osnove', lV, V, true);
      // FULL EXPLICIT MONGE PIERCING S = n(V, ⊥E) ∩ E!
      S = M.emitFootPerpOnPlane(sb, monge, `Donji centar ${lS} = prodor okomice iz ${lV} kroz ${lE}`, lV, V, eq, traces, lS, { planeLbl: lE });
      height = G.dist3(S, V);
      if (height < 0.5) throw new Error(`Središte gornje osnove ${lV} leži u samoj ravnini ${lE} — visina valjka je 0.`);
    } else {
      const rawS = parsed.points.S;
      S = G.solvePointOnPlane(E, rawS);
      height = parsed.v;
      V = G.add3(S, G.scale3(nPl, height));
      constructPointOnPlane(sb, monge, lS, rawS, S, traces);
      // Explicit construction of V at true height v perpendicular to E via priklonica po!
      if (traces.hasH && Math.abs(S.z) > 0.3) {
        const oDir = M.chooseObaranjeDir(monge, S, traces);
        const rabS = M.emitObaranjePoint(sb, monge, `Visina tijela v = ${G.fmt(height)} mm (priklonica po)`, lS, S, traces, oDir);
        const hRes = M.emitHeightViaPriklonica(sb, monge, `Visina tijela v = ${G.fmt(height)} mm (priklonica po)`, lS, lV, S, V, rabS, traces);
        M.emitLiftTopPointToF(sb, monge, `Visina tijela v = ${G.fmt(height)} mm (priklonica po)`, lV, V, { fromObaranje: hRes });
      } else {
        sb.addPoint(`Visina tijela v = ${G.fmt(height)} mm`, `Označi ${lV}'`, `Prva projekcija tačke ${lV}.`, monge.H(V), `${lV}'`);
        sb.addLine(`Visina tijela v = ${G.fmt(height)} mm`, `Nanesi visinu v = ${G.fmt(height)} mm u 2. projekciji → ${lV}''`, `Ravnina je specijalna, pa se visina v = ${G.fmt(height)} mm nanosi direktno.`, monge.F(S), monge.F(V), 'construction', '', { tool: 'ruler' });
        sb.addPoint(`Visina tijela v = ${G.fmt(height)} mm`, `Označi ${lV}''`, `Druga projekcija tačke ${lV}.`, monge.F(V), `${lV}''`);
      }
    }

    // Explicit ellipse + minor axis construction in H' and F''!
    M.emitRevolutionSolid(sb, monge, isCyl, S, V, r, nPl, traces, { sLbl: lS, vLbl: lV });

    return {
      title: `${parsed.label} — r = ${r} mm, v = ${G.fmt(height)} mm`,
      monge,
      steps: sb.steps
    };
  }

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
    planeBasisFromNormal,
    rabbatPoint,
    emitEdges,
    drawPlaneTraces,
    constructPointOnPlane,
    ellipseTangents,
    ellipseParallelTangentOffsets
  };
})();
