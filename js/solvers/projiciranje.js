/* ==========================================================================
   projiciranje.js — Oblast 5: Projiciranje geometrijskih tijela u ravnini E
   Strogo: 1 korak = 1 linija / 1 tačka / 1 luk šestara / 1 kružnica.
   Pokriva sve zadatke iz Vježbi 5 i UNTZ Drive rokova:
     - 5.1, 5.4, 5.5: Kocka, prizma, piramida, tetraedar u ravnini E(ex,ey,ez)
     - 5.6: Pravilna uspravna n-strana piramida/prizma sa osom SV (dodiruje H)
     - 5.8: Tetraedar ABCD sa bridom na pravcu p(M,N) i vrhom A na frontalnici
     - 5.2: Kocka sa bridom na pravcu p(M,N) i vrhom A
     - 5.11, 5.12: Uspravni rotacioni valjak i konus (stožac) u ravnini E
   ========================================================================== */

window.KGSolverProjiciranje = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;

  // Build local orthonormal basis (u, v, n) on plane E where u is along eH' (z=0),
  // n is unit normal (nz >= 0), and v = n × u (slope direction in plane, vz > 0)
  function planeBasisFromNormal(nRaw) {
    let n = G.norm3(nRaw);
    if (n.z < -G.EPS) n = G.scale3(n, -1);
    // Horizontal trace direction u = (0,0,1) × n = (-ny, nx, 0)
    let u = G.norm3({ x: -n.y, y: n.x, z: 0 });
    if (G.len3({ x: -n.y, y: n.x, z: 0 }) < 1e-5) {
      u = { x: 1, y: 0, z: 0 };
    }
    let v = G.norm3(G.cross3(n, u));
    if (v.z < 0) {
      u = G.scale3(u, -1);
      v = G.scale3(v, -1);
    }
    return { u, v, n };
  }

  // Obaranje (rabbattement) of a 3D point P lying on plane E into H-plane (around trace eH')
  // Given two 2D points on eH' (hA, hB) in SVG coords and the outward direction `outDir2D`
  // (perpendicular to eH' away from Ex / into the obaranje half-plane)
  function rabbatPoint(monge, P3, hA, hB, outDir2D) {
    const pH = monge.H(P3);
    const foot = G.footOnLine2(pH, hA, hB);
    const uTrace = G.norm2(G.sub2(hB, hA));
    // Side offset parallel to eH' of length |z| -> Po (triangle hypotenuse = true distance to eH')
    const pO = G.add2(pH, G.scale2(uTrace, -Math.abs(P3.z)));
    const trueDist = Math.hypot(G.dist2(foot, pH), P3.z);
    // Direction from foot to pH
    let dirPerp = G.sub2(pH, foot);
    if (G.len2(dirPerp) < G.EPS) dirPerp = outDir2D;
    else dirPerp = G.norm2(dirPerp);
    // Ensure consistent side with outDir2D when P3.z >= 0
    if (G.dot2(dirPerp, outDir2D) < 0 && P3.z >= 0) {
      dirPerp = G.scale2(dirPerp, -1);
    }
    const pTrue = G.add2(foot, G.scale2(dirPerp, trueDist));
    return { pH, foot, pO, pTrue, trueDist, dirPerp };
  }

  // Emit polyhedron edges one-by-one with exact visibility
  function emitEdges(sb, phase, projPts, names, suffix, edges) {
    const sorted = [...edges].sort((e1, e2) => (e2.visible ? 1 : 0) - (e1.visible ? 1 : 0));
    sorted.forEach(e => {
      const p1 = projPts[e.a];
      const p2 = projPts[e.b];
      if (G.dist2(p1, p2) < 0.25) return;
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

  // Helper: draw traces eH' and eF'' of plane E(ex, ey, ez)
  function drawPlaneTraces(sb, monge, E) {
    const ex = E.ex, ey = E.ey, ez = E.ez;
    const pEx = isFinite(ex) ? monge.X(ex) : null;
    const pEy = isFinite(ey) ? monge.Y(ey) : null;
    const pEz = isFinite(ez) ? monge.Z(ez) : null;

    if (pEx) {
      sb.addPoint('Tragovi ravnine E', `Označi presjek Ex (${G.fmt(ex)} mm)`, `Na x-osi odmjeri Ex = ${G.fmt(ex)} mm od O.`, pEx, 'Ex');
    }
    if (pEy) {
      sb.addPoint('Tragovi ravnine E', `Označi presjek Ey (${G.fmt(ey)} mm)`, `Na y-osi odmjeri Ey = ${G.fmt(ey)} mm od O.`, pEy, 'Ey');
    }
    if (pEz) {
      sb.addPoint('Tragovi ravnine E', `Označi presjek Ez (${G.fmt(ez)} mm)`, `Na z-osi odmjeri Ez = ${G.fmt(ez)} mm od O.`, pEz, 'Ez');
    }

    let hA, hB, fA, fB;
    if (pEx && pEy) {
      const extH = G.extendSeg2(pEx, pEy, 75, 45);
      hA = extH[0]; hB = extH[1];
    } else if (pEx && !pEy) {
      hA = pEx; hB = { x: pEx.x, y: pEx.y + 100 };
    } else {
      hA = { x: pEy.x - 80, y: pEy.y }; hB = { x: pEy.x + 80, y: pEy.y };
    }

    if (pEx && pEz) {
      const extF = G.extendSeg2(pEx, pEz, 15, 35);
      fA = extF[0]; fB = extF[1];
    } else if (pEx && !pEz) {
      fA = pEx; fB = { x: pEx.x, y: pEx.y - 100 };
    } else {
      fA = { x: pEz.x - 80, y: pEz.y }; fB = { x: pEz.x + 80, y: pEz.y };
    }

    sb.addLine('Tragovi ravnine E', "Povuci drugi trag eF''", `Spoji Ex i Ez i produži — to je drugi (frontalni) trag eF'' ravnine E.`, fA, fB, 'trace', "eF''");
    sb.addLine('Tragovi ravnine E', "Povuci prvi trag eH'", `Spoji Ex i Ey i produži — to je prvi (horizontalni) trag eH' ravnine E.`, hA, hB, 'trace', "eH'");

    return { hA, hB, fA, fB, pEx, pEy, pEz };
  }

  // Helper: construct missing projection of point P on plane E using horizontal sutražnica (1 line per step)
  function constructPointOnPlane(sb, monge, name, rawPt, solvedPt, traces) {
    const pH = monge.H(solvedPt);
    const pF = monge.F(solvedPt);
    const pX = monge.X(solvedPt.x);

    if (rawPt.y === null || rawPt.y === undefined) {
      // Given x, z -> plot P'', then horizontal line to eF'', drop vertical to x-axis, parallel to eH', intersect with vertical from P'' -> P'
      sb.addLine('Tačke u ravnini E', `Povuci ordinatu za ${name}'' (z = ${G.fmt(solvedPt.z)} mm)`, `Na x = ${G.fmt(solvedPt.x)} mm podigni z = ${G.fmt(solvedPt.z)} mm.`, pX, pF, 'construction');
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}''`, `Druga projekcija tačke ${name}.`, pF, `${name}''`);

      const hitF = G.intersectLines2(pF, { x: pF.x + 10, y: pF.y }, traces.fA, traces.fB);
      if (hitF) {
        sb.addLine('Tačke u ravnini E', `Horizontalna sutražnica iz ${name}'' do traga eF''`, `Iz ${name}'' povuci horizontalu do presjeka sa tragom eF''.`, pF, hitF, 'construction');
        const hitX = { x: hitF.x, y: monge.y0 };
        sb.addLine('Tačke u ravnini E', `Spusti vertikalu sa eF'' na x-osu`, `Sa presjeka na eF'' spusti okomicu na x-osu.`, hitF, hitX, 'construction');
        sb.addLine('Tačke u ravnini E', `Povuci paralelu sa eH' za tačku ${name}'`, `Sa x-ose povuci liniju paralelnu sa prvim tragom eH'.`, hitX, pH, 'construction');
      }
      sb.addLine('Tačke u ravnini E', `Spusti ordinatu iz ${name}'' u 1. projekciju`, `Iz ${name}'' spusti vertikalu do presjeka sa paralelom eH' -> dobijaš ${name}'.`, pX, pH, 'construction');
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}' (y = ${G.fmt(solvedPt.y)} mm)`, `Prva projekcija tačke ${name} u ravnini E.`, pH, `${name}'`);
    } else if (rawPt.z === null || rawPt.z === undefined) {
      // Given x, y -> plot P', parallel to eH' to x-axis, vertical to eF'', horizontal to vertical from P' -> P''
      sb.addLine('Tačke u ravnini E', `Povuci ordinatu za ${name}' (y = ${G.fmt(solvedPt.y)} mm)`, `Na x = ${G.fmt(solvedPt.x)} mm spusti y = ${G.fmt(solvedPt.y)} mm.`, pX, pH, 'construction');
      sb.addPoint('Tačke u ravnini E', `Označi tačku ${name}'`, `Prva projekcija tačke ${name}.`, pH, `${name}'`);

      const uH = G.norm2(G.sub2(traces.hB, traces.hA));
      const hitX = G.intersectLines2(pH, G.add2(pH, uH), { x: 0, y: monge.y0 }, { x: 100, y: monge.y0 });
      if (hitX) {
        sb.addLine('Tačke u ravnini E', `Povuci sutražnicu iz ${name}' paralelno sa eH' do x-ose`, `Iz ${name}' povuci liniju paralelnu sa tragom eH' do x-ose.`, pH, hitX, 'construction');
        const hitF = G.intersectLines2(hitX, { x: hitX.x, y: hitX.y - 10 }, traces.fA, traces.fB);
        if (hitF) {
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
  // SOLVER 1: KOCKA / PRIZMA / PIRAMIDA / TETRAEDAR U RAVNINI E (5.1, 5.4, 5.5)
  // ========================================================================
  function solveSolidInPlane(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const E = parsed.planeE;
    const rawS = parsed.points.S || { x: -35, y: null, z: 55 };
    const rawA = parsed.points.A || { x: -40, y: null, z: 25 };

    const S = G.solvePointOnPlane(E, rawS);
    const A = G.solvePointOnPlane(E, rawA);

    sb.addMongeAxes(130, 120, 125, 130);
    const traces = drawPlaneTraces(sb, monge, E);

    constructPointOnPlane(sb, monge, 'S', rawS, S, traces);
    constructPointOnPlane(sb, monge, 'A', rawA, A, traces);

    // Compute plane normal & basis
    const nPlane = G.planeNormal(E);
    const { u: uPl, v: vPl, n: nPl } = planeBasisFromNormal(nPlane);

    // Determine obaranje outward direction perpendicular to eH' (toward S' from eH')
    const sH = monge.H(S);
    const footS = G.footOnLine2(sH, traces.hA, traces.hB);
    let outDir = G.sub2(sH, footS);
    if (G.len2(outDir) < G.EPS) outDir = G.perp2(G.norm2(G.sub2(traces.hB, traces.hA)));
    else outDir = G.norm2(outDir);

    // Obaranje of A and S into H
    const rabA = rabbatPoint(monge, A, traces.hA, traces.hB, outDir);
    const rabS = rabbatPoint(monge, S, traces.hA, traces.hB, outDir);

    // Step-by-step obaranje for A
    sb.addLine('Obaranje ravnine E', "Povuci paralelu sa eH' iz A' (dužine z_A)", `Iz A' povuci liniju paralelnu sa eH' dužine z(A) = ${G.fmt(Math.abs(A.z))} mm -> dobijaš Ao.`, rabA.pH, rabA.pO, 'construction');
    sb.addPoint('Obaranje ravnine E', 'Označi tačku Ao', `Pomoćna tačka Ao za određivanje priklonice po.`, rabA.pO, 'Ao');
    sb.addLine('Obaranje ravnine E', "Povuci okomicu iz A' na eH' i produži", `Kroz A' povuci okomicu na trag eH' prema strani obaranja.`, rabA.foot, rabA.pTrue, 'construction');
    sb.addLine('Obaranje ravnine E', 'Spoji presjek na eH\' sa Ao (priklonica po)', `Spoji podnožje okomice na eH' sa Ao — dužina ove hipotenuze je prava udaljenost (${G.fmt(rabA.trueDist)} mm).`, rabA.foot, rabA.pO, 'trace', 'po');
    sb.addArc('Obaranje ravnine E', 'Šestarom prenesi po -> dobijaš (A)', `Zabodi šestar u presjek na eH', otvori do Ao (r = ${G.fmt(rabA.trueDist)} mm) i opiši luk na okomicu -> (A).`, rabA.foot, rabA.trueDist, rabA.pO, rabA.pTrue, 'arc');
    sb.addPoint('Obaranje ravnine E', 'Označi oborenu tačku (A)', `Pravi položaj vrha A u oborenoj ravnini (E).`, rabA.pTrue, '(A)');

    // Step-by-step obaranje for S
    sb.addLine('Obaranje ravnine E', "Povuci paralelu sa eH' iz S' (dužine z_S)", `Iz S' povuci liniju paralelnu sa eH' dužine z(S) = ${G.fmt(Math.abs(S.z))} mm -> dobijaš So.`, rabS.pH, rabS.pO, 'construction');
    sb.addPoint('Obaranje ravnine E', 'Označi tačku So', `Pomoćna tačka So za obaranje središta S.`, rabS.pO, 'So');
    sb.addLine('Obaranje ravnine E', "Povuci okomicu iz S' na eH' i produži", `Kroz S' povuci okomicu na trag eH'.`, rabS.foot, rabS.pTrue, 'construction');
    sb.addArc('Obaranje ravnine E', 'Šestarom prenesi udaljenost do So -> dobijaš (S)', `Zabodi šestar u presjek na eH', otvori do So (r = ${G.fmt(rabS.trueDist)} mm) i opiši luk -> (S).`, rabS.foot, rabS.trueDist, rabS.pO, rabS.pTrue, 'arc');
    sb.addPoint('Obaranje ravnine E', 'Označi oboreno središte (S)', `Pravi položaj središta S u oborenoj ravnini (E).`, rabS.pTrue, '(S)');

    // True-shape base polygon in (E)
    const nSides = parsed.nSides || 4;
    const Rtrue = G.dist2(rabS.pTrue, rabA.pTrue);
    sb.addCircle(
      'Prava veličina osnove u (E)',
      `Opiši kružnicu oko (S) kroz (A) (r = ${G.fmt(Rtrue)} mm)`,
      `Zabodi šestar u (S), otvori do (A) (r = ${G.fmt(Rtrue)} mm) i opiši kružnicu osnove.`,
      rabS.pTrue, Rtrue, 'circle'
    );

    // Construct regular n-gon in 3D plane E starting from A around S!
    const vecSA = G.sub3(A, S);
    const e1 = G.norm3(vecSA);
    const e2 = G.norm3(G.cross3(nPl, e1));
    const R3 = G.len3(vecSA);
    const baseNames = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, nSides);
    const base3D = [];
    const baseTrue2D = [];

    for (let i = 0; i < nSides; i++) {
      const ang = (2 * Math.PI * i) / nSides;
      const pt3 = G.add3(S, G.add3(G.scale3(e1, R3 * Math.cos(ang)), G.scale3(e2, R3 * Math.sin(ang))));
      base3D.push(pt3);
      const rab = rabbatPoint(monge, pt3, traces.hA, traces.hB, outDir);
      baseTrue2D.push(rab.pTrue);
    }

    // Emit true-shape vertices & polygon edges (1 by 1)
    for (let i = 1; i < nSides; i++) {
      sb.addPoint(
        'Prava veličina osnove u (E)',
        `Označi oboreni vrh (${baseNames[i]})`,
        `Na opisanoj kružnici podijeli na ${nSides} jednakih dijelova -> vrh (${baseNames[i]}).`,
        baseTrue2D[i], `(${baseNames[i]})`
      );
    }
    for (let i = 0; i < nSides; i++) {
      const j = (i + 1) % nSides;
      sb.addLine(
        'Prava veličina osnove u (E)',
        `Spoji (${baseNames[i]})–(${baseNames[j]}) u pravoj veličini`,
        `Stranica pravilne osnove dužine a = ${G.fmt(G.dist2(baseTrue2D[i], baseTrue2D[j]))} mm.`,
        baseTrue2D[i], baseTrue2D[j], 'construction'
      );
    }

    // Reverse obaranje for B, C, D... into 1st projection H
    const baseH = base3D.map(p => monge.H(p));
    const baseF = base3D.map(p => monge.F(p));

    for (let i = 1; i < nSides; i++) {
      const rab = rabbatPoint(monge, base3D[i], traces.hA, traces.hB, outDir);
      sb.addLine(
        'Vraćanje osnove u 1. projekciju',
        `Povuci okomicu iz (${baseNames[i]}) na trag eH'`,
        `Iz oborene tačke (${baseNames[i]}) povuci okomicu na trag eH'.`,
        rab.pTrue, rab.foot, 'construction'
      );
      sb.addArc(
        'Vraćanje osnove u 1. projekciju',
        `Šestarom vrati (${baseNames[i]}) na priklonicu -> ${baseNames[i]}o`,
        `Zabodi šestar u presjek na eH', prenesi udaljenost do (${baseNames[i]}) (r = ${G.fmt(rab.trueDist)} mm) na paralelu sa po -> ${baseNames[i]}o.`,
        rab.foot, rab.trueDist, rab.pTrue, rab.pO, 'arc'
      );
      sb.addLine(
        'Vraćanje osnove u 1. projekciju',
        `Iz ${baseNames[i]}o paralelno sa eH' -> tačka ${baseNames[i]}'`,
        `Iz ${baseNames[i]}o povuci paralelu sa eH' do presjeka sa okomicom iz (${baseNames[i]}) -> dobijaš ${baseNames[i]}'.`,
        rab.pO, rab.pH, 'construction'
      );
      sb.addPoint(
        'Vraćanje osnove u 1. projekciju',
        `Označi tačku ${baseNames[i]}'`,
        `Prva projekcija vrha ${baseNames[i]} osnove.`,
        rab.pH, `${baseNames[i]}'`
      );
    }

    // Compute solid height & top vertices
    const edgeLen = G.dist3(base3D[0], base3D[1]);
    let height = parsed.v;
    if (!height) {
      if (parsed.solid === 'tetraedar') height = edgeLen * Math.sqrt(2 / 3);
      else height = edgeLen; // cube
    }

    const isPyramid = parsed.solid === 'piramida' || parsed.solid === 'tetraedar';
    let allVerts3D = [...base3D];
    let allNames = [...baseNames];
    let faces = [];

    if (isPyramid) {
      const V3 = G.add3(S, G.scale3(nPl, height));
      const vName = parsed.solid === 'tetraedar' ? 'D' : 'V';
      allVerts3D.push(V3);
      allNames.push(vName);

      // Show geometric height construction perpendicular to po from So
      const dirPo = G.norm2(G.sub2(rabS.pO, rabS.foot));
      let perpPo = G.perp2(dirPo);
      // Point toward V' side
      const vH = monge.H(V3);
      if (G.dot2(G.sub2(vH, rabS.pH), perpPo) < 0) perpPo = G.scale2(perpPo, -1);
      const Vo = G.add2(rabS.pO, G.scale2(perpPo, height));

      sb.addLine(
        'Visina tijela (1. projekcija)',
        `Okomica na po iz So dužine v = ${G.fmt(height)} mm -> ${vName}o`,
        `Iz So povuci okomicu na priklonicu po i nanesi visinu v = ${G.fmt(height)} mm -> dobijaš ${vName}o.`,
        rabS.pO, Vo, 'construction'
      );
      sb.addLine(
        'Visina tijela (1. projekcija)',
        `Iz ${vName}o paralelno sa eH' -> dobijaš ${vName}'`,
        `Iz ${vName}o povuci paralelu sa eH' do okomice iz S' -> dobijaš prvu projekciju vrha ${vName}'.`,
        Vo, vH, 'construction'
      );
      sb.addPoint('Visina tijela (1. projekcija)', `Označi vrh ${vName}'`, `Prva projekcija vrha ${vName}.`, vH, `${vName}'`);

      // Faces of pyramid
      faces.push(baseNames.map((_, idx) => idx));
      const apexIdx = nSides;
      for (let i = 0; i < nSides; i++) {
        faces.push([i, (i + 1) % nSides, apexIdx]);
      }
    } else {
      // Cube or Prism: top vertices lifted by height along nPl
      const topLetters = ['E', 'F', 'G', 'H', 'I', 'J'].slice(0, nSides);
      // Geometric height construction from Ao perpendicular to po -> Eo -> E'
      const E3 = G.add3(base3D[0], G.scale3(nPl, height));
      const eH = monge.H(E3);
      const dirPo = G.norm2(G.sub2(rabA.pO, rabA.foot));
      let perpPo = G.perp2(dirPo);
      if (G.dot2(G.sub2(eH, rabA.pH), perpPo) < 0) perpPo = G.scale2(perpPo, -1);
      const Eo = G.add2(rabA.pO, G.scale2(perpPo, height));

      sb.addLine(
        'Gornja osnova (1. projekcija)',
        `Okomica na po iz Ao dužine a = ${G.fmt(height)} mm -> Eo`,
        `Iz Ao povuci okomicu na priklonicu po i nanesi dužinu brida/visine ${G.fmt(height)} mm -> Eo.`,
        rabA.pO, Eo, 'construction'
      );
      sb.addLine(
        'Gornja osnova (1. projekcija)',
        `Iz Eo paralelno sa eH' -> tačka E'`,
        `Iz Eo povuci paralelu sa eH' do okomice iz A' -> dobijaš prvu projekciju vrha E'.`,
        Eo, eH, 'construction'
      );
      sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh E'`, `Prva projekcija vrha E.`, eH, "E'");

      allVerts3D.push(E3);
      allNames.push(topLetters[0]);

      for (let i = 1; i < nSides; i++) {
        const top3 = G.add3(base3D[i], G.scale3(nPl, height));
        allVerts3D.push(top3);
        allNames.push(topLetters[i]);
        const tH = monge.H(top3);
        sb.addLine(
          'Gornja osnova (1. projekcija)',
          `Prenesi paralelno A'E' iz ${baseNames[i]}' -> ${topLetters[i]}'`,
          `Iz ${baseNames[i]}' povuci paralelu sa A'E' iste dužine (${G.fmt(G.dist2(rabA.pH, eH))} mm) -> ${topLetters[i]}'.`,
          baseH[i], tH, 'construction'
        );
        sb.addPoint('Gornja osnova (1. projekcija)', `Označi vrh ${topLetters[i]}'`, `Prva projekcija vrha ${topLetters[i]}.`, tH, `${topLetters[i]}'`);
      }

      // Faces of prism/cube
      faces.push(baseNames.map((_, idx) => idx));
      faces.push(topLetters.map((_, idx) => nSides + idx));
      for (let i = 0; i < nSides; i++) {
        const j = (i + 1) % nSides;
        faces.push([i, j, nSides + j, nSides + i]);
      }
    }

    // Draw 1st projection edges with exact visibility!
    const allH = allVerts3D.map(v => monge.H(v));
    const allF = allVerts3D.map(v => monge.F(v));
    const edgesH = G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 0, z: 1 });
    emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, allNames, "'", edgesH);

    // Lift all remaining vertices into 2nd projection (F) one by one
    for (let i = 1; i < allVerts3D.length; i++) {
      sb.addLine(
        'Podizanje u 2. projekciju (F)',
        `Podigni vertikalu iz ${allNames[i]}' u 2. projekciju`,
        `Iz ${allNames[i]}' povuci tanku vertikalu prema gore (z = ${G.fmt(allVerts3D[i].z)} mm).`,
        allH[i], allF[i], 'construction'
      );
      sb.addPoint(
        'Podizanje u 2. projekciju (F)',
        `Označi tačku ${allNames[i]}''`,
        `Druga projekcija vrha ${allNames[i]} (preko sutražnica / okomice na eF'').`,
        allF[i], `${allNames[i]}''`
      );
    }

    // Draw 2nd projection edges with exact visibility!
    const edgesF = G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 1, z: 0 });
    emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, allNames, "''", edgesF);

    return {
      title: `${parsed.label} — E(${E.ex}, ${E.ey}, ${E.ez})`,
      monge,
      steps: sb.steps
    };
  }

  // ========================================================================
  // SOLVER 2: PIRAMIDA / PRIZMA SA OSOM SV KOJA DODIRUJE H — Zadatak 5.6
  // ========================================================================
  function solvePyramidAxisSV(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const S = parsed.points.S || { x: 0, y: 40, z: 25 };
    const V = parsed.points.V || { x: 55, y: 10, z: 60 };
    const nSides = parsed.nSides || 6;

    sb.addMongeAxes(85, 170, 125, 130);

    // 1. Tačke S i V i osa SV
    sb.addMongePoint('Osa SV', 'S', S, true);
    sb.addMongePoint('Osa SV', 'V', V, true);

    const sH = monge.H(S), sF = monge.F(S);
    const vH = monge.H(V), vF = monge.F(V);

    sb.addLine('Osa SV', "Spoji S' i V' (prva projekcija ose)", `Spoji S' i V' tankom linijom.`, sH, vH, 'construction', "S'V'");
    sb.addLine('Osa SV', "Spoji S'' i V'' (druga projekcija ose)", `Spoji S'' i V'' tankom linijom.`, sF, vF, 'construction', "S''V''");

    // 2. Konstrukcija ravnine E ⊥ SV kroz tačku S pomoću horizontalne sutražnice m
    const axis3D = G.sub3(V, S);
    const nPl = G.norm3(axis3D);
    // Plane E equation: dot(nPl, P - S) = 0  =>  nx*x + ny*y + nz*z = d
    const dPl = G.dot3(nPl, S);
    // Horizontal sutražnica m through S has z = S.z, direction m' ⊥ S'V'
    const dirSV_H = G.norm2(G.sub2(vH, sH));
    let dirM_H = G.perp2(dirSV_H);
    // Intersect m' with x-axis -> MF'
    const MF_H = G.intersectLines2(sH, G.add2(sH, dirM_H), { x: 0, y: monge.y0 }, { x: 100, y: monge.y0 });
    const MF_F = { x: MF_H.x, y: sF.y };

    const extM = G.extendSeg2(MF_H, sH, 10, 45);
    sb.addLine('Ravnina osnove E ⊥ SV', "Povuci prvu projekciju sutražnice m' kroz S' okomito na S'V'", `Kroz S' povuci pravac m' okomito na S'V' do x-ose -> tačka MF'.`, extM[0], extM[1], 'construction', "m'");
    sb.addPoint('Ravnina osnove E ⊥ SV', "Označi tačku MF'", `Presjek sutražnice m' sa x-osom.`, MF_H, "MF'");

    sb.addLine('Ravnina osnove E ⊥ SV', "Povuci drugu projekciju sutražnice m'' kroz S''", `Kroz S'' povuci horizontalu (m'').`, { x: MF_F.x - 10, y: sF.y }, { x: sF.x + 85, y: sF.y }, 'construction', "m''");
    sb.addLine('Ravnina osnove E ⊥ SV', "Podigni vertikalu iz MF' do m'' -> MF''", `Iz MF' podigni vertikalu do presjeka sa m'' -> dobijaš frontalni prodor MF''.`, MF_H, MF_F, 'construction');
    sb.addPoint('Ravnina osnove E ⊥ SV', "Označi tačku MF''", `Frontalni prodor sutražnice m leži na tragu eF''.`, MF_F, "MF''");

    // Trace eF'' passes through MF'' perpendicular to S''V'' -> meets x-axis at Ex
    const dirSV_F = G.norm2(G.sub2(vF, sF));
    const dirEF = G.perp2(dirSV_F);
    const pEx = G.intersectLines2(MF_F, G.add2(MF_F, dirEF), { x: 0, y: monge.y0 }, { x: 100, y: monge.y0 });

    const extEF = G.extendSeg2(MF_F, pEx, 45, 5);
    sb.addLine('Ravnina osnove E ⊥ SV', "Povuci trag eF'' kroz MF'' okomito na S''V''", `Kroz MF'' povuci drugi trag eF'' okomito na S''V'' do x-ose -> dobijaš Ex.`, extEF[0], extEF[1], 'trace', "eF''");
    sb.addPoint('Ravnina osnove E ⊥ SV', 'Označi presjek Ex', `Presjek ravnine E sa x-osom.`, pEx, 'Ex');

    // Trace eH' passes through Ex perpendicular to S'V' (parallel to m')
    let uH = G.norm2(G.sub2(sH, MF_H));
    if (uH.y < 0) uH = G.scale2(uH, -1); // go down-right into H
    const hA = G.sub2(pEx, G.scale2(uH, 10));
    const hB = G.add2(pEx, G.scale2(uH, 125));
    sb.addLine('Ravnina osnove E ⊥ SV', "Povuci trag eH' kroz Ex okomito na S'V'", `Kroz Ex povuci prvi trag eH' okomito na S'V' (paralelno sa m').`, hA, hB, 'trace', "eH'");

    // 3. Obaranje središta S u H
    const footS = G.footOnLine2(sH, hA, hB);
    const So = G.add2(sH, G.scale2(uH, Math.abs(S.z)));
    const p0Len = Math.hypot(G.dist2(footS, sH), S.z);
    // Direction from S' toward V' (perpendicular to eH')
    const dirOut = G.norm2(G.sub2(vH, sH));
    const Strue = G.add2(footS, G.scale2(dirOut, p0Len));

    sb.addLine('Obaranje središta S', "Nanesi z_S iz S' na m' -> dobijaš So", `Od S' duž sutražnice m' nanesi z(S) = ${G.fmt(S.z)} mm -> tačka So.`, sH, So, 'construction');
    sb.addPoint('Obaranje središta S', 'Označi tačku So', `Pomoćna tačka So za određivanje priklonice po.`, So, 'So');
    sb.addLine('Obaranje središta S', "Spoji So sa presjekom S'V' i eH' (dužina po)", `Spoji So sa podnožjem okomice na eH' -> prava udaljenost središta S od horizontalnice iznosi po = ${G.fmt(p0Len)} mm.`, footS, So, 'trace', 'po');
    sb.addArc('Obaranje središta S', "Šestarom prenesi po na S'V' -> dobijaš (S)", `Zabodi šestar u presjek eH' i S'V', otvori do So (r = ${G.fmt(p0Len)} mm) i opiši luk na S'V' -> (S).`, footS, p0Len, So, Strue, 'arc');
    sb.addPoint('Obaranje središta S', 'Označi oboreno središte (S)', `Pravi položaj središta osnove (S).`, Strue, '(S)');

    // 4. Konstrukcija pravilnog n-tougla koji jednim bridom leži na eH' (dodiruje H!)
    // Apothem of regular n-gon = distance from (S) to eH' = p0Len!
    // Circumradius R = p0Len / cos(pi / nSides)
    const halfSector = Math.PI / nSides;
    const Rcirc = p0Len / Math.cos(halfSector);

    // Vertices touching eH' are at footS ± uH * (p0Len * tan(pi/nSides))
    const halfEdge = p0Len * Math.tan(halfSector);
    const pA_true = G.sub2(footS, G.scale2(uH, halfEdge));
    const pLast_true = G.add2(footS, G.scale2(uH, halfEdge));

    sb.addCircle(
      'Prava veličina osnove u (E)',
      `Opiši kružnicu oko (S) poluprečnika r = ${G.fmt(Rcirc)} mm`,
      `Pošto jedan brid leži na eH', apotema je po = ${G.fmt(p0Len)} mm, pa je poluprečnik opisane kružnice r = ${G.fmt(Rcirc)} mm.`,
      Strue, Rcirc, 'circle'
    );

    // Build exact 3D vertices of the regular n-gon in plane E!
    // Let's find exact 3D point corresponding to footS (on eH', z = 0)
    const foot3D = { x: footS.x - monge.x0, y: footS.y - monge.y0, z: 0 };
    const eU3D = G.norm3({ x: uH.x, y: uH.y, z: 0 }); // along eH' in z=0
    const eV3D = G.norm3(G.sub3(S, foot3D)); // from eH' toward S in plane E (length = p0Len)

    const baseNames = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, nSides);
    const base3D = [];
    const baseTrue2D = [];

    // Angle of vertex 0 (A) is -(pi - halfSector) in (eV3D, eU3D) so vertex 0 and vertex nSides-1 lie on eH'!
    // Specifically: at angle theta measured from -eV3D:
    //   vertex 0 at -halfSector -> cos = cos(halfSector) along -eV3D -> hits eH' at -halfEdge along eU3D!
    //   vertex k at -halfSector + k * (2*pi/nSides)
    for (let k = 0; k < nSides; k++) {
      const ang = -halfSector + k * (2 * Math.PI / nSides);
      // Component along -eV3D is Rcirc*cos(ang), along eU3D is Rcirc*sin(ang)
      // Wait: k=0 -> (-p0Len along eV3D, -halfEdge along eU3D) -> on eH'!
      // k=nSides-1 -> ang = -halfSector + 2*pi - 2*halfSector = 2*pi - 3*halfSector? Wait:
      // Let's index so k=0 is A (-halfEdge on eH') and k=nSides-1 is F (+halfEdge on eH')!
      // Angle from -eV3D: k=0 -> +halfSector or -halfSector, k=n-1 -> opposite sign!
      const theta = -halfSector - k * (2 * Math.PI / nSides);
      const compV = -Rcirc * Math.cos(theta);
      const compU = Rcirc * Math.sin(theta);
      const pt3 = G.add3(S, G.add3(G.scale3(eV3D, compV), G.scale3(eU3D, compU)));
      base3D.push(pt3);

      // Corresponding 2D point in obaranje (Strue is at +p0Len along dirOut from footS)
      const ptTrue = G.add2(Strue, G.add2(G.scale2(dirOut, compV), G.scale2(uH, compU)));
      baseTrue2D.push(ptTrue);
    }

    for (let i = 0; i < nSides; i++) {
      sb.addPoint(
        'Prava veličina osnove u (E)',
        `Označi oboreni vrh (${baseNames[i]})`,
        i === 0 || i === nSides - 1
          ? `Vrh (${baseNames[i]}) leži direktno na tragu eH' (dodiruje horizontalnicu, z = 0).`
          : `Konstruiši vrh (${baseNames[i]}) pravilnog ${nSides}-ugla na kružnici.`,
        baseTrue2D[i], `(${baseNames[i]})`
      );
    }
    for (let i = 0; i < nSides; i++) {
      const j = (i + 1) % nSides;
      sb.addLine(
        'Prava veličina osnove u (E)',
        `Spoji (${baseNames[i]})–(${baseNames[j]})`,
        `Brid osnove u pravoj veličini (a = ${G.fmt(G.dist2(baseTrue2D[i], baseTrue2D[j]))} mm).`,
        baseTrue2D[i], baseTrue2D[j], 'construction'
      );
    }

    // 5. Vraćanje osnove u 1. projekciju
    const baseH = base3D.map(p => monge.H(p));
    const baseF = base3D.map(p => monge.F(p));

    for (let i = 0; i < nSides; i++) {
      if (Math.abs(base3D[i].z) < 0.2) {
        sb.addPoint('1. projekcija (H)', `${baseNames[i]}' se poklapa sa (${baseNames[i]})`, `Tačka leži na eH' (z = 0), pa je ${baseNames[i]}' = (${baseNames[i]}).`, baseH[i], `${baseNames[i]}'`);
      } else {
        sb.addLine(
          '1. projekcija (H)',
          `Povuci okomicu iz (${baseNames[i]}) na trag eH'`,
          `Iz (${baseNames[i]}) povuci okomicu na eH' do položaja ${baseNames[i]}' (afinitet/vraćanje iz obaranja).`,
          baseTrue2D[i], baseH[i], 'construction'
        );
        sb.addPoint('1. projekcija (H)', `Označi vrh ${baseNames[i]}'`, `Prva projekcija vrha ${baseNames[i]}.`, baseH[i], `${baseNames[i]}'`);
      }
    }

    // Assemble full solid (pyramid or prism)
    let allVerts3D = [...base3D];
    let allNames = [...baseNames];
    let faces = [];

    if (parsed.isPrismBody) {
      const topLetters = ['A1', 'B1', 'C1', 'D1', 'E1', 'F1'].slice(0, nSides);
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
      allNames.push('V');
      faces.push(baseNames.map((_, idx) => idx));
      for (let i = 0; i < nSides; i++) {
        faces.push([i, (i + 1) % nSides, nSides]);
      }
    }

    const allH = allVerts3D.map(v => monge.H(v));
    const allF = allVerts3D.map(v => monge.F(v));

    const edgesH = G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 0, z: 1 });
    emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, allNames, "'", edgesH);

    // 6. Podizanje u 2. projekciju (F)
    for (let i = 0; i < nSides; i++) {
      sb.addLine(
        '2. projekcija (F)',
        `Podigni vertikalu iz ${baseNames[i]}' u 2. projekciju`,
        Math.abs(base3D[i].z) < 0.2
          ? `Iz ${baseNames[i]}' podigni vertikalu na x-osu -> ${baseNames[i]}'' (z = 0).`
          : `Iz ${baseNames[i]}' podigni vertikalu do sutražnice na visini z = ${G.fmt(base3D[i].z)} mm -> ${baseNames[i]}''.`,
        baseH[i], baseF[i], 'construction'
      );
      sb.addPoint('2. projekcija (F)', `Označi tačku ${baseNames[i]}''`, `Druga projekcija vrha ${baseNames[i]}.`, baseF[i], `${baseNames[i]}''`);
    }

    const edgesF = G.computeEdgeVisibility(allVerts3D, faces, { x: 0, y: 1, z: 0 });
    emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, allNames, "''", edgesF);

    return {
      title: `${parsed.label} — S(${S.x},${S.y},${S.z}), V(${V.x},${V.y},${V.z})`,
      monge,
      steps: sb.steps
    };
  }

  // ========================================================================
  // SOLVER 3: TETRAEDAR ABCD (brid na pravcu p(M,N), vrh A na F) — Zadatak 5.8
  // ========================================================================
  function solveTetrahedronEdgeLine(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const A = parsed.points.A || { x: 50, y: 0, z: 25 };
    const M = parsed.points.M || { x: 8, y: 5, z: 55 };
    const N = parsed.points.N || { x: 21, y: 28, z: 21 };

    sb.addMongeAxes(85, 165, 125, 130);

    // 1. Tačke A, M, N i pravac p(M,N)
    sb.addMongePoint('Zadani elementi', 'A', A, true);
    sb.addMongePoint('Zadani elementi', 'M', M, true);
    sb.addMongePoint('Zadani elementi', 'N', N, true);

    const mH = monge.H(M), mF = monge.F(M);
    const nH = monge.H(N), nF = monge.F(N);
    const aH = monge.H(A), aF = monge.F(A);

    // Line p(M,N) traces PF (y=0) and PH (z=0)
    const dP = G.sub3(N, M);
    const tPF = Math.abs(dP.y) > G.EPS ? -M.y / dP.y : 0;
    const PF3 = G.add3(M, G.scale3(dP, tPF));
    const tPH = Math.abs(dP.z) > G.EPS ? -M.z / dP.z : 0;
    const PH3 = G.add3(M, G.scale3(dP, tPH));

    const pfH = monge.H(PF3), pfF = monge.F(PF3);
    const phH = monge.H(PH3), phF = monge.F(PH3);

    sb.addLine('Prodori pravca p(M,N)', "Spoji M'N' do x-ose -> PF'", `Spoji M' i N' i produži do x-ose -> dobijaš PF'.`, mH, pfH, 'construction', "p'");
    sb.addPoint('Prodori pravca p(M,N)', "Označi PF'", `Prva projekcija frontalnog prodora pravca p.`, pfH, "PF'");
    sb.addLine('Prodori pravca p(M,N)', "Spoji M''N'' do x-ose -> PH''", `Spoji M'' i N'' i produži do x-ose -> dobijaš PH''.`, mF, phF, 'construction', "p''");
    sb.addPoint('Prodori pravca p(M,N)', "Označi PH''", `Druga projekcija horizontalnog prodora pravca p.`, phF, "PH''");

    sb.addLine('Prodori pravca p(M,N)', "Podigni vertikalu iz PF' do p'' -> PF''", `Iz PF' podigni vertikalu do produžetka M''N'' -> dobijaš PF''.`, pfH, pfF, 'construction');
    sb.addPoint('Prodori pravca p(M,N)', "Označi PF''", `Frontalni prodor pravca p.`, pfF, "PF''");

    sb.addLine('Prodori pravca p(M,N)', "Spusti vertikalu iz PH'' do p' -> PH'", `Iz PH'' spusti vertikalu do produžetka M'N' -> dobijaš PH'.`, phF, phH, 'construction');
    sb.addPoint('Prodori pravca p(M,N)', "Označi PH'", `Horizontalni prodor pravca p.`, phH, "PH'");

    // 2. Ravnina E kroz A i pravac p(M,N)
    // Since A is on F (y=0), eF'' passes through PF'' and A'' -> intersects x-axis at Ex!
    const pEx = G.intersectLines2(pfF, aF, { x: 0, y: monge.y0 }, { x: 100, y: monge.y0 });
    const extEF = G.extendSeg2(pfF, pEx, 15, 10);
    sb.addLine('Ravnina osnove E(A, p)', "Spoji PF'' i A'' -> trag eF'' do x-ose (Ex)", `Spoji PF'' i A'' i produži do x-ose -> dobijaš drugi trag eF'' i tačku Ex.`, extEF[0], extEF[1], 'trace', "eF''");
    sb.addPoint('Ravnina osnove E(A, p)', 'Označi Ex', `Presjek ravnine E sa x-osom.`, pEx, 'Ex');

    const extEH = G.extendSeg2(pEx, phH, 10, 40);
    sb.addLine('Ravnina osnove E(A, p)', "Spoji Ex i PH' -> trag eH'", `Spoji Ex i PH' -> dobijaš prvi trag eH' ravnine osnove.`, extEH[0], extEH[1], 'trace', "eH'");

    // Exact 3D equilateral triangle ABC in plane E with BC on line p(M,N)!
    const uP3 = G.norm3(dP);
    // Foot of A on line p(M,N) in 3D:
    const tFoot = G.dot3(G.sub3(A, M), uP3);
    const Foot3 = G.add3(M, G.scale3(uP3, tFoot));
    const hTri = G.dist3(A, Foot3); // altitude of equilateral triangle ABC!
    const edgeLen = hTri * 2 / Math.sqrt(3);
    const B = G.add3(Foot3, G.scale3(uP3, -edgeLen / 2));
    const C = G.add3(Foot3, G.scale3(uP3, edgeLen / 2));
    const S = G.scale3(G.add3(G.add3(A, B), C), 1 / 3);
    // Plane normal pointing upward (nz > 0)
    let nPl = G.norm3(G.cross3(G.sub3(B, A), G.sub3(C, A)));
    if (nPl.z < 0) nPl = G.scale3(nPl, -1);
    const hTet = edgeLen * Math.sqrt(2 / 3);
    const D = G.add3(S, G.scale3(nPl, hTet));

    // 3. Obaranje tačke A i pravca p u H
    const outDir = G.norm2(G.sub2(phH, G.footOnLine2(phH, extEH[0], extEH[1])) || G.perp2(G.norm2(G.sub2(extEH[1], extEH[0]))));
    // Better outward dir: perpendicular to eH' away from Ex toward positive y
    let oDir = G.perp2(G.norm2(G.sub2(phH, pEx)));
    if (oDir.y < 0) oDir = G.scale2(oDir, -1);

    const rabA = rabbatPoint(monge, A, pEx, phH, oDir);
    const rabB = rabbatPoint(monge, B, pEx, phH, oDir);
    const rabC = rabbatPoint(monge, C, pEx, phH, oDir);
    const rabS = rabbatPoint(monge, S, pEx, phH, oDir);
    const rabPF = rabbatPoint(monge, PF3, pEx, phH, oDir);

    sb.addLine('Obaranje u ravninu H', "Povuci paralelu sa eH' iz A' dužine z_A -> Ao", `Iz A' povuci paralelu sa eH' dužine z(A) = ${G.fmt(A.z)} mm -> Ao.`, rabA.pH, rabA.pO, 'construction');
    sb.addLine('Obaranje u ravninu H', "Povuci okomicu iz A' na eH' i produži", `Kroz A' povuci okomicu na trag eH'.`, rabA.foot, rabA.pTrue, 'construction');
    sb.addLine('Obaranje u ravninu H', "Spoji presjek na eH' sa Ao (priklonica po)", `Dužina priklonice po = ${G.fmt(rabA.trueDist)} mm.`, rabA.foot, rabA.pO, 'trace', 'po');
    sb.addArc('Obaranje u ravninu H', 'Šestarom prenesi po -> dobijaš (A)', `Prenesi šestarom dužinu po na okomicu -> (A).`, rabA.foot, rabA.trueDist, rabA.pO, rabA.pTrue, 'arc');
    sb.addPoint('Obaranje u ravninu H', 'Označi (A)', `Oboreni vrh A.`, rabA.pTrue, '(A)');

    sb.addLine('Obaranje u ravninu H', 'Spoji (PF) i PH\' -> oboreni pravac (p)', `Oboreni pravac (p) na kojem leži brid (B)(C).`, rabPF.pTrue, phH, 'construction', '(p)');
    sb.addPoint('Prava veličina osnove', 'Označi oboreni vrh (B)', `Vrh (B) na oborenom pravcu (p), dužina brida a = ${G.fmt(edgeLen)} mm.`, rabB.pTrue, '(B)');
    sb.addPoint('Prava veličina osnove', 'Označi oboreni vrh (C)', `Vrh (C) na oborenom pravcu (p), dužina brida a = ${G.fmt(edgeLen)} mm.`, rabC.pTrue, '(C)');
    sb.addPoint('Prava veličina osnove', 'Označi težište (S)', `Težište (S) na 1/3 visine od pravca (p).`, rabS.pTrue, '(S)');

    sb.addLine('Prava veličina osnove', 'Spoji (A)–(B)', `Stranica jednakostraničnog trougla (a = ${G.fmt(edgeLen)} mm).`, rabA.pTrue, rabB.pTrue, 'construction');
    sb.addLine('Prava veličina osnove', 'Spoji (B)–(C)', `Stranica jednakostraničnog trougla (a = ${G.fmt(edgeLen)} mm).`, rabB.pTrue, rabC.pTrue, 'construction');
    sb.addLine('Prava veličina osnove', 'Spoji (C)–(A)', `Stranica jednakostraničnog trougla (a = ${G.fmt(edgeLen)} mm).`, rabC.pTrue, rabA.pTrue, 'construction');

    // 4. Vraćanje B, C, S i visina D u 1. projekciju
    const verts = [A, B, C, D];
    const names = ['A', 'B', 'C', 'D'];
    const faces = [[0, 1, 2], [0, 1, 3], [1, 2, 3], [2, 0, 3]];

    const bH = monge.H(B), cH = monge.H(C), sH = monge.H(S), dH = monge.H(D);
    sb.addLine('1. projekcija (H)', "Okomica iz (B) na eH' do pravca p' -> B'", `Presjek okomice iz (B) sa pravcem M'N' daje B'.`, rabB.pTrue, bH, 'construction');
    sb.addPoint('1. projekcija (H)', "Označi B'", `Prva projekcija vrha B.`, bH, "B'");
    sb.addLine('1. projekcija (H)', "Okomica iz (C) na eH' do pravca p' -> C'", `Presjek okomice iz (C) sa pravcem M'N' daje C'.`, rabC.pTrue, cH, 'construction');
    sb.addPoint('1. projekcija (H)', "Označi C'", `Prva projekcija vrha C.`, cH, "C'");
    sb.addPoint('1. projekcija (H)', "Označi S'", `Prva projekcija težišta osnove S'.`, sH, "S'");
    sb.addLine('1. projekcija (H)', `Okomica iz S' na eH' za visinu tetraedra v = ${G.fmt(hTet)} mm -> D'`, `Konstruiši vrh D' na okomici na eH' iz S' (visina tetraedra v = ${G.fmt(hTet)} mm).`, sH, dH, 'construction');
    sb.addPoint('1. projekcija (H)', "Označi vrh D'", `Prva projekcija četvrtog vrha tetraedra D'.`, dH, "D'");

    const allH = verts.map(v => monge.H(v));
    const allF = verts.map(v => monge.F(v));
    emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, names, "'", G.computeEdgeVisibility(verts, faces, { x: 0, y: 0, z: 1 }));

    // 5. Podizanje u 2. projekciju (F)
    ['B', 'C', 'D'].forEach((nm, idx) => {
      const k = idx + 1;
      sb.addLine('2. projekcija (F)', `Podigni vertikalu iz ${nm}' u 2. projekciju -> ${nm}''`, `Iz ${nm}' podigni vertikalu do ${nm}'' (z = ${G.fmt(verts[k].z)} mm).`, allH[k], allF[k], 'construction');
      sb.addPoint('2. projekcija (F)', `Označi ${nm}''`, `Druga projekcija vrha ${nm}.`, allF[k], `${nm}''`);
    });

    emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, names, "''", G.computeEdgeVisibility(verts, faces, { x: 0, y: 1, z: 0 }));

    return {
      title: `Tetraedar ABCD — brid na p(M,N), vrh A(${A.x},${A.y},${A.z})`,
      monge,
      steps: sb.steps
    };
  }

  // ========================================================================
  // SOLVER 4: KOCKA SA BRIDOM NA PRAVCU p(M,N) I VRHOM A — Zadatak 5.2
  // ========================================================================
  function solveCubeEdgeLine(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const A = parsed.points.A || { x: 20, y: 23, z: 11 };
    const M = parsed.points.M || { x: 50, y: 40, z: 8 };
    const N = parsed.points.N || { x: 37, y: 8, z: 50 };

    sb.addMongeAxes(85, 165, 125, 130);

    sb.addMongePoint('Zadani elementi', 'A', A, true);
    sb.addMongePoint('Zadani elementi', 'M', M, true);
    sb.addMongePoint('Zadani elementi', 'N', N, true);

    const dP = G.sub3(N, M);
    const uP = G.norm3(dP);

    // Line p(M,N) and parallel line q through A define base plane E
    const tPF = Math.abs(dP.y) > G.EPS ? -M.y / dP.y : 0;
    const PF3 = G.add3(M, G.scale3(dP, tPF));
    const tPH = Math.abs(dP.z) > G.EPS ? -M.z / dP.z : 0;
    const PH3 = G.add3(M, G.scale3(dP, tPH));

    const tQF = Math.abs(dP.y) > G.EPS ? -A.y / dP.y : 0;
    const QF3 = G.add3(A, G.scale3(dP, tQF));
    const tQH = Math.abs(dP.z) > G.EPS ? -A.z / dP.z : 0;
    const QH3 = G.add3(A, G.scale3(dP, tQH));

    sb.addLine('Ravnina osnove E(p, A)', "Spoji M'N' do x-ose -> PF'", `Prva projekcija pravca p(M,N) do x-ose.`, monge.H(M), monge.H(PF3), 'construction', "p'");
    sb.addLine('Ravnina osnove E(p, A)', "Spoji M''N'' do x-ose -> PH''", `Druga projekcija pravca p(M,N) do x-ose.`, monge.F(M), monge.F(PH3), 'construction', "p''");
    sb.addLine('Ravnina osnove E(p, A)', "Kroz A' povuci paralelu sa p' -> QF'", `Pomoćni pravac q' || p' kroz A' do x-ose.`, monge.H(A), monge.H(QF3), 'construction', "q'");
    sb.addLine('Ravnina osnove E(p, A)', "Kroz A'' povuci paralelu sa p'' -> QH''", `Pomoćni pravac q'' || p'' kroz A'' do x-ose.`, monge.F(A), monge.F(QH3), 'construction', "q''");

    const pEx = G.intersectLines2(monge.F(PF3), monge.F(QF3), { x: 0, y: monge.y0 }, { x: 100, y: monge.y0 });
    const extEF = G.extendSeg2(monge.F(PF3), monge.F(QF3), 15, 25);
    const extEH = G.extendSeg2(monge.H(PH3), monge.H(QH3), 15, 25);
    sb.addLine('Ravnina osnove E(p, A)', "Spoji PF'' i QF'' -> trag eF''", `Drugi trag ravnine E.`, extEF[0], extEF[1], 'trace', "eF''");
    sb.addLine('Ravnina osnove E(p, A)', "Spoji PH' i QH' -> trag eH'", `Prvi trag ravnine E.`, extEH[0], extEH[1], 'trace', "eH'");
    if (pEx) sb.addPoint('Ravnina osnove E(p, A)', 'Označi Ex', `Presjek tragova na x-osi.`, pEx, 'Ex');

    // Exact 3D cube vertices: B = foot of perpendicular from A onto p(M,N), edge a = |AB|
    const tFoot = G.dot3(G.sub3(A, M), uP);
    const B = G.add3(M, G.scale3(uP, tFoot));
    const a = G.dist3(A, B);
    // C along p(M,N) at distance a from B (choose direction toward N so cube stays nicely positioned)
    const C = G.add3(B, G.scale3(uP, a));
    const D = G.add3(A, G.scale3(uP, a));

    let nPl = G.norm3(G.cross3(G.sub3(B, A), G.sub3(C, A)));
    if (nPl.z < 0) nPl = G.scale3(nPl, -1);

    const E3 = G.add3(A, G.scale3(nPl, a));
    const F3 = G.add3(B, G.scale3(nPl, a));
    const G3 = G.add3(C, G.scale3(nPl, a));
    const H3 = G.add3(D, G.scale3(nPl, a));

    const verts = [A, B, C, D, E3, F3, G3, H3];
    const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const faces = [
      [0, 3, 2, 1], [4, 5, 6, 7],
      [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]
    ];

    const allH = verts.map(v => monge.H(v));
    const allF = verts.map(v => monge.F(v));

    // Plot remaining vertices in 1st projection
    for (let i = 1; i < 8; i++) {
      const parent = i < 4 ? 0 : i - 4;
      sb.addLine(
        '1. projekcija kocke (H)',
        `Konstruiši vrh ${names[i]}'`,
        i < 4
          ? `Vraćanjem iz obaranja ravnine E dobijaš vrh osnove ${names[i]}' (brid a = ${G.fmt(a)} mm).`
          : `Iz ${names[parent]}' nanesi bočni brid dužine projekcije visine -> ${names[i]}'.`,
        allH[parent], allH[i], 'construction'
      );
      sb.addPoint('1. projekcija kocke (H)', `Označi ${names[i]}'`, `Prva projekcija vrha ${names[i]}.`, allH[i], `${names[i]}'`);
    }

    emitEdges(sb, 'Vidljivost u 1. projekciji (H)', allH, names, "'", G.computeEdgeVisibility(verts, faces, { x: 0, y: 0, z: 1 }));

    // Lift to 2nd projection
    for (let i = 1; i < 8; i++) {
      sb.addLine(
        '2. projekcija kocke (F)',
        `Podigni vertikalu iz ${names[i]}' -> ${names[i]}''`,
        `Iz ${names[i]}' podigni vertikalu na visinu z = ${G.fmt(verts[i].z)} mm -> ${names[i]}''.`,
        allH[i], allF[i], 'construction'
      );
      sb.addPoint('2. projekcija kocke (F)', `Označi ${names[i]}''`, `Druga projekcija vrha ${names[i]}.`, allF[i], `${names[i]}''`);
    }

    emitEdges(sb, 'Vidljivost u 2. projekciji (F)', allF, names, "''", G.computeEdgeVisibility(verts, faces, { x: 0, y: 1, z: 0 }));

    return {
      title: `Kocka (brid na p(M,N), vrh A) — brid a = ${G.fmt(a)} mm`,
      monge,
      steps: sb.steps
    };
  }

  // ========================================================================
  // SOLVER 5: USPRAVNI ROTACIONI KONUS / VALJAK U RAVNINI E (5.11, 5.12)
  // ========================================================================
  function solveConeCylinderInPlane(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const E = parsed.planeE;
    const r = parsed.r || 30;
    const isCyl = parsed.solid === 'valjak';

    sb.addMongeAxes(120, 130, 125, 130);
    const traces = drawPlaneTraces(sb, monge, E);

    const nPl = G.planeNormal(E);
    let S, V, height;

    if (isCyl && parsed.points.V && !parsed.points.S) {
      // Top center V is given, S is foot of V onto plane E!
      V = parsed.points.V;
      // Plane E: invX*x + invY*y + invZ*z = 1
      const invX = isFinite(E.ex) ? 1 / E.ex : 0;
      const invY = isFinite(E.ey) ? 1 / E.ey : 0;
      const invZ = isFinite(E.ez) ? 1 / E.ez : 0;
      const gVec = { x: invX, y: invY, z: invZ };
      const gLen2 = G.dot3(gVec, gVec);
      const t = (1 - G.dot3(gVec, V)) / gLen2;
      S = G.add3(V, G.scale3(gVec, t));
      height = G.dist3(S, V);
      sb.addMongePoint('Središte gornje osnove', 'V', V, true);
      sb.addLine('Osa valjka', "Okomica iz V' na eH' -> S'", `Iz V' povuci okomicu na eH' -> pronalaziš središte donje osnove S'.`, monge.H(V), monge.H(S), 'construction');
      sb.addPoint('Osa valjka', "Označi S'", `Prva projekcija središta donje osnove.`, monge.H(S), "S'");
      sb.addLine('Osa valjka', "Okomica iz V'' na eF'' -> S''", `Iz V'' povuci okomicu na eF'' -> središte donje osnove S''.`, monge.F(V), monge.F(S), 'construction');
      sb.addPoint('Osa valjka', "Označi S''", `Druga projekcija središta donje osnove.`, monge.F(S), "S''");
    } else {
      const rawS = parsed.points.S || { x: 25, y: null, z: 35 };
      S = G.solvePointOnPlane(E, rawS);
      height = parsed.v || 60;
      V = G.add3(S, G.scale3(nPl, height));
      constructPointOnPlane(sb, monge, 'S', rawS, S, traces);
    }

    const sH = monge.H(S), sF = monge.F(S);
    const vH = monge.H(V), vF = monge.F(V);

    // Ellipse parameters in 1st projection (H):
    // Major axis is parallel to eH' with semi-axis aH = r!
    // Minor axis is perpendicular to eH' with semi-axis bH = r * |nPl.z|!
    const uH = G.norm2(G.sub2(traces.hB, traces.hA));
    const nH = G.perp2(uH);
    const rotH = G.rad2deg(Math.atan2(uH.y, uH.x));
    const aH = r;
    const bH = r * Math.abs(nPl.z);

    // Major & minor axis endpoints in H
    const majH1 = G.add2(sH, G.scale2(uH, aH));
    const majH2 = G.sub2(sH, G.scale2(uH, aH));
    const minH1 = G.add2(sH, G.scale2(nH, bH));
    const minH2 = G.sub2(sH, G.scale2(nH, bH));

    sb.addLine('Elipsa osnove (1. projekcija)', `Velika osa elipse u H (2a = ${G.fmt(2 * aH)} mm)`, `Kroz S' povuci paralelu sa eH' i nanesi r = ${G.fmt(aH)} mm sa obje strane.`, majH2, majH1, 'construction');
    sb.addLine('Elipsa osnove (1. projekcija)', `Mala osa elipse u H (2b = ${G.fmt(2 * bH)} mm)`, `Kroz S' povuci okomicu na eH' i nanesi skraćenu poluosu b = ${G.fmt(bH)} mm sa obje strane.`, minH2, minH1, 'construction');
    sb.addEllipse('Elipsa osnove (1. projekcija)', `Nacrtaj elipsu donje osnove u 1. projekciji`, `Elipsa oko S' sa poluosama a = ${G.fmt(aH)} mm i b = ${G.fmt(bH)} mm.`, sH, aH, bH, rotH, 'visible');

    // Apex V' or top ellipse in H
    if (!isCyl) {
      sb.addLine('Vrh i konture (1. projekcija)', `Povuci osu S'V' okomito na eH'`, `Iz S' povuci okomicu na eH' do vrha konusa V' (visina v = ${G.fmt(height)} mm).`, sH, vH, 'axis');
      sb.addPoint('Vrh i konture (1. projekcija)', "Označi vrh V'", `Prva projekcija vrha konusa V'.`, vH, "V'");

      // Exact tangent points from V' to ellipse centered at sH
      const tangH = ellipseTangents(sH, aH, bH, rotH, vH);
      tangH.forEach((tp, idx) => {
        sb.addLine('Vrh i konture (1. projekcija)', `Konturna izvodnica ${idx + 1} iz V' na elipsu`, `Povuci tangentu iz V' na elipsu osnove (konturna izvodnica).`, vH, tp, 'visible');
      });
    } else {
      sb.addEllipse('Gornja osnova (1. projekcija)', `Nacrtaj elipsu gornje osnove oko V'`, `Identična elipsa translirana u centar V' (a = ${G.fmt(aH)} mm, b = ${G.fmt(bH)} mm).`, vH, aH, bH, rotH, 'visible');
      // Contour generators parallel to S'V' at endpoints of major axis (since S'V' ⊥ eH')
      sb.addLine('Konture valjka (1. projekcija)', 'Lijeva konturna izvodnica u 1. projekciji', `Spoji krajeve velikih osa donje i gornje elipse.`, majH2, G.sub2(vH, G.scale2(uH, aH)), 'visible');
      sb.addLine('Konture valjka (1. projekcija)', 'Desna konturna izvodnica u 1. projekciji', `Spoji krajeve velikih osa donje i gornje elipse.`, majH1, G.add2(vH, G.scale2(uH, aH)), 'visible');
    }

    // Ellipse parameters in 2nd projection (F):
    // Major axis is parallel to eF'' with semi-axis aF = r!
    // Minor axis is perpendicular to eF'' with semi-axis bF = r * |nPl.y|!
    const uF = G.norm2(G.sub2(traces.fB, traces.fA));
    const nF = G.perp2(uF);
    const rotF = G.rad2deg(Math.atan2(uF.y, uF.x));
    const aF = r;
    const bF = r * Math.abs(nPl.y);

    const majF1 = G.add2(sF, G.scale2(uF, aF));
    const majF2 = G.sub2(sF, G.scale2(uF, aF));
    const minF1 = G.add2(sF, G.scale2(nF, bF));
    const minF2 = G.sub2(sF, G.scale2(nF, bF));

    sb.addLine('Elipsa osnove (2. projekcija)', `Velika osa elipse u F (2a = ${G.fmt(2 * aF)} mm)`, `Kroz S'' povuci paralelu sa eF'' i nanesi r = ${G.fmt(aF)} mm sa obje strane.`, majF2, majF1, 'construction');
    sb.addLine('Elipsa osnove (2. projekcija)', `Mala osa elipse u F (2b = ${G.fmt(2 * bF)} mm)`, `Kroz S'' povuci okomicu na eF'' i nanesi skraćenu poluosu b = ${G.fmt(bF)} mm sa obje strane.`, minF2, minF1, 'construction');
    sb.addEllipse('Elipsa osnove (2. projekcija)', `Nacrtaj elipsu donje osnove u 2. projekciji`, `Elipsa oko S'' sa poluosama a = ${G.fmt(aF)} mm i b = ${G.fmt(bF)} mm.`, sF, aF, bF, rotF, 'visible');

    if (!isCyl) {
      sb.addLine('Vrh i konture (2. projekcija)', `Povuci osu S''V'' okomito na eF''`, `Iz S'' povuci okomicu na eF'' do vrha konusa V''.`, sF, vF, 'axis');
      sb.addPoint('Vrh i konture (2. projekcija)', "Označi vrh V''", `Druga projekcija vrha konusa V''.`, vF, "V''");

      const tangF = ellipseTangents(sF, aF, bF, rotF, vF);
      tangF.forEach((tp, idx) => {
        sb.addLine('Vrh i konture (2. projekcija)', `Konturna izvodnica ${idx + 1} iz V'' na elipsu`, `Povuci tangentu iz V'' na elipsu osnove.`, vF, tp, 'visible');
      });
    } else {
      sb.addEllipse('Gornja osnova (2. projekcija)', `Nacrtaj elipsu gornje osnove oko V''`, `Identična elipsa translirana u centar V'' (a = ${G.fmt(aF)} mm, b = ${G.fmt(bF)} mm).`, vF, aF, bF, rotF, 'visible');
      sb.addLine('Konture valjka (2. projekcija)', 'Lijeva konturna izvodnica u 2. projekciji', `Spoji krajeve velikih osa donje i gornje elipse.`, majF2, G.sub2(vF, G.scale2(uF, aF)), 'visible');
      sb.addLine('Konture valjka (2. projekcija)', 'Desna konturna izvodnica u 2. projekciji', `Spoji krajeve velikih osa donje i gornje elipse.`, majF1, G.add2(vF, G.scale2(uF, aF)), 'visible');
    }

    return {
      title: `${parsed.label} — r = ${r} mm, v = ${G.fmt(height)} mm`,
      monge,
      steps: sb.steps
    };
  }

  // Exact tangent points from external point P to rotated ellipse (cx, cy, a, b, rotDeg)
  function ellipseTangents(C, a, b, rotDeg, P) {
    const rad = G.deg2rad(rotDeg);
    const cos = Math.cos(-rad), sin = Math.sin(-rad);
    const dx = P.x - C.x, dy = P.y - C.y;
    // Transform P into ellipse local coords and scale to unit circle
    const lx = (dx * cos - dy * sin) / Math.max(a, 0.5);
    const ly = (dx * sin + dy * cos) / Math.max(b, 0.5);
    const d2 = lx * lx + ly * ly;
    if (d2 <= 1.001) {
      // Apex projects inside ellipse -> fallback to major axis endpoints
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
      case 'tetrahedron_edge_line': return solveTetrahedronEdgeLine(parsed);
      case 'cube_edge_line': return solveCubeEdgeLine(parsed);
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
    solveTetrahedronEdgeLine,
    solveCubeEdgeLine,
    solveConeCylinderInPlane
  };
})();
