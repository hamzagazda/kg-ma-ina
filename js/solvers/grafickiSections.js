/* ==========================================================================
   grafickiSections.js — Korak-po-korak solveri za:
     - VI grafički rad (6.1–6.24): Presjeci prizmi, piramida, stožaca i valjaka
       ravninom (+ prava veličina, tangenta, mreža omotača, 3-projekcijski rezovi)
     - VII grafički rad (7.1–7.12): Prodori (zadori) dva geometrijska tijela
       (prizma×prizma, piramida×prizma, piramida×piramida, valjak×valjak,
       valjak×stožac, stožac×stožac)
   ========================================================================== */

window.KGSolverGrafickiSections = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const P = window.KGSolverProjiciranje;
  const ALPHA = 'ABCDEFGHIJKLMN';

  function xAxisEnds(monge) {
    return [{ x: monge.x0 - 90, y: monge.y0 }, { x: monge.x0 + 130, y: monge.y0 }];
  }

  function P3(monge, pt) {
    return { x: monge.x0 - pt.y, y: monge.y0 - pt.z };
  }

  // Regular n-gon in H (z=0) from center S and vertex A, or from edge C-D
  function buildRegPolygonH(sp) {
    const n = sp.nSides || 5;
    let S, A;
    if (sp.edgeCD) {
      const [C, D] = sp.edgeCD;
      const eVec = G.sub3(D, C);
      const a = G.len3(eVec);
      const u = G.norm3(eVec);
      // Inward perpendicular toward +x (Slika 6.6 has C(9,35,0), D(9,17,0) on left -> polygon extends to +x!)
      let nIn = { x: -u.y, y: u.x, z: 0 };
      if (nIn.x < 0) nIn = G.scale3(nIn, -1);
      const ap = a / (2 * Math.tan(Math.PI / n));
      const mid = G.scale3(G.add3(C, D), 0.5);
      S = G.add3(mid, G.scale3(nIn, ap));
      A = C;
    } else if (sp.S && sp.A) {
      S = sp.S; A = sp.A;
    } else {
      S = sp.S || { x: 35, y: 35, z: 0 };
      const r = sp.r || 25;
      A = { x: S.x - r, y: S.y, z: 0 };
    }
    const R = G.dist3(S, A);
    const ang0 = Math.atan2(A.y - S.y, A.x - S.x);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const th = ang0 + (2 * Math.PI * i) / n;
      pts.push({ x: S.x + R * Math.cos(th), y: S.y + R * Math.sin(th), z: 0 });
    }
    return { S, pts, R };
  }

  // Emit true shape of section polygon via obaranje around horizontal trace (or frontal if eH' missing)
  function emitSectionTrueShape(sb, monge, sec3D, traces, planeName) {
    if (!traces || !traces.hasH || sec3D.length < 3) return;
    const oDir = M.chooseObaranjeDir(monge, sec3D[0], traces);
    const ph = `Prava veličina presjeka (${planeName})`;
    const rabPts = sec3D.map((pt, i) => M.emitObaranjePoint(sb, monge, ph, `${i + 1}`, pt, traces, oDir, { eHName: `${planeName.toLowerCase()}H'` }).pTrue);
    for (let i = 0; i < rabPts.length; i++) {
      const j = (i + 1) % rabPts.length;
      sb.addLine(ph, `Stranica presjeka (${i + 1})–(${j + 1}) u pravoj veličini`, `Spoji (${i + 1}) i (${j + 1}) punom linijom.`, rabPts[i], rabPts[j], 'visible', '', { tool: 'ruler' });
    }
  }

  // Emit developed lateral net of an upright prism cleanly BELOW projections (translation-invariant & compact!)
  function emitPrismNet(sb, monge, base3D, sec3D, baseNames) {
    const ph = 'Razvijena mreža omotača prizme';
    const n = base3D.length;
    let perim = 0, maxH = 0;
    for (let i = 0; i < n; i++) {
      perim += G.dist3(base3D[i], base3D[(i + 1) % n]);
      maxH = Math.max(maxH, G.dist3(base3D[i], sec3D[i]));
    }
    const bb = SB.computeStepsBBox(sb.steps, true);
    const startX = isFinite(bb.minX) ? (bb.minX + bb.maxX) / 2 - perim / 2 : monge.x0 - perim / 2;
    const baseY = isFinite(bb.maxY) ? bb.maxY + maxH + 8 : monge.y0 + 100;

    let curX = startX;
    const botPts = [], topPts = [];
    for (let i = 0; i <= n; i++) {
      const idx = i % n;
      const h = G.dist3(base3D[idx], sec3D[idx]);
      const pBot = { x: curX, y: baseY };
      const pTop = { x: curX, y: baseY - h };
      botPts.push(pBot);
      topPts.push(pTop);
      sb.addLine(ph, `Bočni brid ${baseNames[idx]}o–${idx + 1}o (h = ${G.fmt(h)} mm)`, `Podigni okomicu na liniju razvijanja dužine ${G.fmt(h)} mm → ${idx + 1}o.`, pBot, pTop, 'visible', `${idx + 1}o`, { tool: 'setsquare' });
      if (i < n) {
        const edgeW = G.dist3(base3D[idx], base3D[(idx + 1) % n]);
        curX += edgeW;
      }
    }
    sb.addLine(ph, 'Donja linija razvijanja baze', `Spoji donje vrhove razvijene mreže.`, botPts[0], botPts[n], 'visible', '', { tool: 'ruler' });
    for (let i = 0; i < n; i++) {
      sb.addLine(ph, `Presječni rub mreže ${i + 1}o–${((i + 1) % n) + 1}o`, `Spoji vrhove presjeka na susjednim bočnim bridovima.`, topPts[i], topPts[i + 1], 'visible', '', { tool: 'ruler' });
    }
  }

  // Emit developed lateral net of a pyramid cleanly BELOW projections (symmetric downward fan like Slika 6.18/6.19!)
  function emitPyramidNet(sb, monge, base3D, sec3D, V3, baseNames) {
    const ph = 'Razvijena mreža omotača piramide';
    const n = base3D.length;
    const dAngs = [];
    let totalAng = 0;
    for (let i = 0; i < n; i++) {
      const l1 = G.dist3(V3, base3D[i]);
      const l2 = G.dist3(V3, base3D[(i + 1) % n]);
      const aE = G.dist3(base3D[i], base3D[(i + 1) % n]);
      const cosD = G.clamp((l1 * l1 + l2 * l2 - aE * aE) / (2 * l1 * l2), -1, 1);
      const da = Math.acos(cosD);
      dAngs.push(da);
      totalAng += da;
    }
    const bb = SB.computeStepsBBox(sb.steps, true);
    const center2D = {
      x: isFinite(bb.minX) ? (bb.minX + bb.maxX) / 2 : monge.x0,
      y: isFinite(bb.maxY) ? bb.maxY + 8 : monge.y0 + 70
    };
    let ang = Math.PI / 2 - totalAng / 2;
    const baseNet = [], secNet = [];
    sb.addPoint(ph, 'Označi vrh razvijene mreže Vo', `Iz vrha Vo razvijamo sve bočne trouglove piramide u pravoj veličini.`, center2D, 'Vo', 'origin');
    for (let i = 0; i <= n; i++) {
      const idx = i % n;
      const lenFull = G.dist3(V3, base3D[idx]);
      const lenSec = G.dist3(V3, sec3D[idx]);
      const pB = { x: center2D.x + lenFull * Math.cos(ang), y: center2D.y + lenFull * Math.sin(ang) };
      const pS = { x: center2D.x + lenSec * Math.cos(ang), y: center2D.y + lenSec * Math.sin(ang) };
      baseNet.push(pB);
      secNet.push(pS);
      sb.addLine(ph, `Bočni brid Vo–${baseNames[idx]}o (l = ${G.fmt(lenFull)} mm)`, `Nanesi pravu dužinu bočnog brida ${baseNames[idx]}V = ${G.fmt(lenFull)} mm.`, center2D, pB, 'construction', '', { tool: 'ruler' });
      sb.addPoint(ph, `Tačka presjeka ${idx + 1}o (d = ${G.fmt(lenSec)} mm od Vo)`, `Na bridu Vo–${baseNames[idx]}o nanesi šestarom pravu udaljenost |V–${idx + 1}| = ${G.fmt(lenSec)} mm.`, pS, `${idx + 1}o`);
      if (i < n) ang += dAngs[i];
    }
    for (let i = 0; i < n; i++) {
      sb.addLine(ph, `Donja stranica mreže ${baseNames[i]}o–${baseNames[(i + 1) % n]}o`, `Stranica osnove u mreži.`, baseNet[i], baseNet[i + 1], 'visible', '', { tool: 'ruler' });
      sb.addLine(ph, `Presječna ivica mreže ${i + 1}o–${((i + 1) % n) + 1}o`, `Presječna ivica na razvijenoj bočnoj strani.`, secNet[i], secNet[i + 1], 'visible', '', { tool: 'ruler' });
    }
  }

  // ========================================================================
  // VI GRAFIČKI RAD: PRESJECI TIJELA RAVNINOM (6.1–6.24)
  // ========================================================================
  function solveCh6(task) {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy);
    const sb = SB.create(monge);
    const sp = task.spec;
    const notes = task.scanMissing ? [{ level: 'warn', text: 'Stranica ovog zadatka nedostaje u skeniranoj zbirci — provjeri brojeve u svojoj knjizi i po potrebi prilagodi u Parametrima.' }] : [];
    const [xA, xB] = xAxisEnds(monge);

    // ---- 6.1–6.7: Prism (upright or oblique) in H × plane T/E ----
    if (sp.kind === 'prism_plane' || sp.kind === 'reg_prism_plane') {
      sb.addMongeAxes(95, 165, 110, 115);
      const base3D = sp.kind === 'reg_prism_plane' ? buildRegPolygonH(sp).pts : sp.base;
      const shift = sp.shift || { x: 0, y: 0, z: sp.v || 35 };
      const top3D = base3D.map(p => G.add3(p, shift));
      const n = base3D.length;
      const bNames = [...ALPHA].slice(0, n);
      const tNames = [...ALPHA].slice(n, 2 * n);
      const allV = [...base3D, ...top3D], allN = [...bNames, ...tNames];
      const faces = [[...Array(n).keys()], [...Array(n).keys()].map(i => n + i)];
      for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n + ((i + 1) % n), n + i]);

      base3D.forEach((p, i) => sb.addMongePoint('Osnova i prizma u H i F', bNames[i], p, i < 3));
      if (Math.hypot(shift.x, shift.y) > 0.3) {
        sb.addMongePoint('Osnova i prizma u H i F', tNames[0], top3D[0], true);
      }
      P.emitEdges(sb, 'Prizma u 1. projekciji (H)', allV.map(v => monge.H(v)), allN, "'", G.computeEdgeVisibility(allV, faces, { x: 0, y: 0, z: 1 }));
      P.emitEdges(sb, 'Prizma u 2. projekciji (F)', allV.map(v => monge.F(v)), allN, "''", G.computeEdgeVisibility(allV, faces, { x: 0, y: 1, z: 0 }));

      const pName = sp.planeName || 'T';
      const traces = P.drawPlaneTraces(sb, monge, sp.planeE, pName);
      const eq = M.planeEqFromE(sp.planeE);

      const sec3D = [];
      for (let i = 0; i < n; i++) {
        const pt = M.emitLinePlaneIntersection(sb, monge, `Prodori bočnih bridova sa ravninom ${pName}`, `${bNames[i]}${tNames[i]}`, base3D[i], top3D[i], eq, traces, `${i + 1}`, { planeLbl: pName, idxTag: `p${i + 1}`, idxTag2: `q${i + 1}` });
        // Clamp softly if plane cuts slightly outside top/base (keep real geometric intersection)
        sec3D.push(pt);
      }

      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        sb.addLine('Presječni poligon (H i F)', `Spoji presječnu ivicu ${i + 1}'–${j + 1}' u H`, `Spoji tačke presjeka ${i + 1}' i ${j + 1}' u 1. projekciji.`, monge.H(sec3D[i]), monge.H(sec3D[j]), 'visible', '', { tool: 'ruler' });
        sb.addLine('Presječni poligon (H i F)', `Spoji presječnu ivicu ${i + 1}''–${j + 1}'' u F`, `Spoji tačke presjeka ${i + 1}'' i ${j + 1}'' u 2. projekciji.`, monge.F(sec3D[i]), monge.F(sec3D[j]), 'visible', '', { tool: 'ruler' });
      }

      if (sp.wantSide) {
        sec3D.forEach((p, i) => sb.addPoint('Treća projekcija (bokocrt P)', `Prenesi ${i + 1}''' u bokocrt`, `Prenesi y(${i + 1}) šestarom u 3. projekciju → ${i + 1}'''.`, P3(monge, p), `${i + 1}'''`));
        for (let i = 0; i < n; i++) sb.addLine('Treća projekcija (bokocrt P)', `Presjek u bokocrtu ${i + 1}'''–${((i + 1) % n) + 1}'''`, `Spoji presječni lik u bokocrtu.`, P3(monge, sec3D[i]), P3(monge, sec3D[(i + 1) % n]), 'visible', '', { tool: 'ruler' });
      }
      if (sp.wantTrueShape) emitSectionTrueShape(sb, monge, sec3D, traces, pName);
      if (sp.wantNet) emitPrismNet(sb, monge, base3D, sec3D, bNames);

      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 6.8: Profile upright pentagonal prism × T ⊥ H ----
    if (sp.kind === 'profile_prism_plane') {
      sb.addMongeAxes(95, 165, 105, 115);
      const n = sp.nSides || 5, r = sp.r || 25, h = sp.h || 60, k = sp.k || 20, ang = sp.alphaDeg || 45;
      const cy = r + 10, cz = r + 8;
      const base3D = [], top3D = [];
      for (let i = 0; i < n; i++) {
        const th = -Math.PI / 2 + (2 * Math.PI * i) / n;
        const y = cy + r * Math.cos(th), z = cz + r * Math.sin(th);
        base3D.push({ x: 10, y, z });
        top3D.push({ x: 10 + h, y, z });
      }
      const bNames = ['A', 'B', 'C', 'D', 'E'];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        sb.addLine('Baza u profilnici (P)', `Stranica ${bNames[i]}'''–${bNames[j]}'''`, `Pravilni peterougao baze u 3. projekciji (r = ${r} mm).`, P3(monge, base3D[i]), P3(monge, base3D[j]), 'visible', '', { tool: 'ruler' });
        sb.addLine('Projekcije prizme u H i F', `Bočni brid ${bNames[i]}' u H (dužina h = ${h} mm)`, `Prenesi ${bNames[i]}''' u 1. projekciju (dužina prizme h = ${h} mm).`, monge.H(base3D[i]), monge.H(top3D[i]), 'visible', '', { tool: 'ruler' });
        sb.addLine('Projekcije prizme u H i F', `Bočni brid ${bNames[i]}'' u F`, `Prenesi ${bNames[i]}''' horizontalno u 2. projekciju.`, monge.F(base3D[i]), monge.F(top3D[i]), 'visible', '', { tool: 'ruler' });
      }
      // 1st projecting plane T ⊥ H at angle alphaDeg passing through (10 + k, 0, 0)
      const rad = G.deg2rad(ang);
      const nPl = G.norm3({ x: Math.sin(rad), y: -Math.cos(rad), z: 0 });
      const ptOnT = { x: 10 + h - k, y: cy, z: 0 };
      const eq = { n: nPl, d: G.dot3(nPl, ptOnT) };
      const tx = eq.d / nPl.x;
      const pTx = monge.X(tx);
      const tHA = monge.H({ x: tx, y: 0, z: 0 }), tHB = monge.H({ x: tx - 65 / Math.tan(rad), y: 65, z: 0 });
      sb.addLine('Presječna ravnina T ⊥ H', `Povuci prvi trag tH' pod uglom α = ${ang}°`, `Prvi trag tH' siječe prizmu pod uglom ${ang}° u 1. projekciji.`, tHA, tHB, 'trace', "tH'", { tool: 'ruler' });
      sb.addLine('Presječna ravnina T ⊥ H', `Povuci drugi trag tF'' ⊥ x iz Tx`, `Za 1. projicirajuću ravninu T ⊥ H drugi trag tF'' je okomit na x-osu.`, pTx, { x: pTx.x, y: pTx.y - 75 }, 'trace', "tF''", { tool: 'setsquare', perp: { at: pTx, a: xA, b: xB, label: '⊥ x' } });

      const sec3D = [];
      for (let i = 0; i < n; i++) {
        const pt = M.intersectLinePlane3(base3D[i], top3D[i], eq.n, eq.d);
        sec3D.push(pt);
        sb.addPoint('Tačke presjeka (H → F)', `Presjek ${i + 1}' = ${bNames[i]}' ∩ tH'`, `Ravnina je okomita na H, pa se presjek ${i + 1}' očitava direktno na tragu tH'!`, monge.H(pt), `${i + 1}'`);
        sb.addLine('Tačke presjeka (H → F)', `Podigni ${i + 1}' na ${bNames[i]}'' → ${i + 1}''`, `Iz ${i + 1}' podigni okomicu na x-osu do brida ${bNames[i]}'' → ${i + 1}''.`, monge.H(pt), monge.F(pt), 'construction', '', { tool: 'setsquare' });
        sb.addPoint('Tačke presjeka (H → F)', `Označi ${i + 1}''`, `Druga projekcija tačke presjeka.`, monge.F(pt), `${i + 1}''`);
      }
      for (let i = 0; i < n; i++) {
        sb.addLine('Presječni lik u F', `Spoji ${i + 1}''–${((i + 1) % n) + 1}''`, `Spoji presječni poligon u 2. projekciji.`, monge.F(sec3D[i]), monge.F(sec3D[(i + 1) % n]), 'visible', '', { tool: 'ruler' });
      }
      if (sp.wantNet) emitPrismNet(sb, monge, base3D, sec3D, bNames);
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 6.15–6.20: Pyramid (upright or oblique) in H × plane E/T ----
    if (sp.kind === 'pyramid_plane' || sp.kind === 'reg_pyramid_plane') {
      sb.addMongeAxes(95, 165, 115, 115);
      const base3D = sp.kind === 'reg_pyramid_plane' ? buildRegPolygonH(sp).pts : sp.base;
      const V3 = sp.V || { x: sp.S.x, y: sp.S.y, z: sp.v || 60 };
      const n = base3D.length;
      const bNames = [...ALPHA].slice(0, n);
      const allV = [...base3D, V3], allN = [...bNames, 'V'];
      const faces = [[...Array(n).keys()]];
      for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]);

      base3D.forEach((p, i) => sb.addMongePoint('Osnova i vrh V piramide', bNames[i], p, i < 3));
      sb.addMongePoint('Osnova i vrh V piramide', 'V', V3, true);
      P.emitEdges(sb, 'Piramida u 1. projekciji (H)', allV.map(v => monge.H(v)), allN, "'", G.computeEdgeVisibility(allV, faces, { x: 0, y: 0, z: 1 }));
      P.emitEdges(sb, 'Piramida u 2. projekciji (F)', allV.map(v => monge.F(v)), allN, "''", G.computeEdgeVisibility(allV, faces, { x: 0, y: 1, z: 0 }));

      const pName = sp.planeName || 'E';
      const traces = P.drawPlaneTraces(sb, monge, sp.planeE, pName);
      const eq = M.planeEqFromE(sp.planeE);

      // Check whether plane cuts ALL n lateral edges inside [0, 1] or cuts the base (e.g. T ⊥ H in 6.19!)
      const latHits = base3D.map((B, i) => {
        const den = G.dot3(eq.n, G.sub3(V3, B));
        if (Math.abs(den) < 1e-6) return null;
        const t = (eq.d - G.dot3(eq.n, B)) / den;
        if (t < -1e-4 || t > 1 + 1e-4) return null;
        return { edgeIdx: i, t: G.clamp(t, 0, 1), pt: G.add3(B, G.scale3(G.sub3(V3, B), G.clamp(t, 0, 1))) };
      });
      const allLateralCut = latHits.every(h => h !== null);

      if (allLateralCut) {
        const sec3D = [];
        for (let i = 0; i < n; i++) {
          const pt = M.emitLinePlaneIntersection(sb, monge, `Prodori bočnih bridova sa ravninom ${pName}`, `${bNames[i]}V`, base3D[i], V3, eq, traces, `${i + 1}`, { planeLbl: pName, idxTag: `p${i + 1}`, idxTag2: `q${i + 1}` });
          sec3D.push(pt);
        }
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          sb.addLine('Presječni poligon (H i F)', `Presječna ivica ${i + 1}'–${j + 1}' u H`, `Spoji tačke presjeka ${i + 1}' i ${j + 1}' u 1. projekciji.`, monge.H(sec3D[i]), monge.H(sec3D[j]), 'visible', '', { tool: 'ruler' });
          sb.addLine('Presječni poligon (H i F)', `Presječna ivica ${i + 1}''–${j + 1}'' u F`, `Spoji tačke presjeka ${i + 1}'' i ${j + 1}'' u 2. projekciji.`, monge.F(sec3D[i]), monge.F(sec3D[j]), 'visible', '', { tool: 'ruler' });
        }
        if (sp.wantSide) {
          for (let i = 0; i < n; i++) sb.addLine('Treća projekcija (bokocrt P)', `Presjek u bokocrtu ${i + 1}'''–${((i + 1) % n) + 1}'''`, `Prenesi tačke presjeka u bokocrt.`, P3(monge, sec3D[i]), P3(monge, sec3D[(i + 1) % n]), 'visible', '', { tool: 'ruler' });
        }
        if (sp.wantTrueShape) emitSectionTrueShape(sb, monge, sec3D, traces, pName);
        if (sp.wantNet) emitPyramidNet(sb, monge, base3D, sec3D, V3, bNames);
      } else {
        // Plane cuts base + subset of lateral edges (e.g. 6.19: 1st-projecting plane T ⊥ H!)
        const rawHits = [];
        for (let i = 0; i < n; i++) {
          const A = base3D[i], B = base3D[(i + 1) % n];
          const den = G.dot3(eq.n, G.sub3(B, A));
          if (Math.abs(den) > 1e-6) {
            const t = (eq.d - G.dot3(eq.n, A)) / den;
            if (t >= -1e-4 && t <= 1 + 1e-4) {
              rawHits.push({ kind: 'base', edge: `${bNames[i]}${bNames[(i + 1) % n]}`, pt: G.add3(A, G.scale3(G.sub3(B, A), G.clamp(t, 0, 1))) });
            }
          }
        }
        latHits.forEach((h, i) => {
          if (h) rawHits.push({ kind: 'lat', latIdx: i, edge: `${bNames[i]}V`, pt: h.pt });
        });
        const hits = [];
        rawHits.forEach(h => {
          if (!hits.some(e => G.dist3(e.pt, h.pt) < 0.4)) hits.push(h);
        });
        const cen = hits.reduce((acc, h) => ({ x: acc.x + h.pt.x / hits.length, y: acc.y + h.pt.y / hits.length, z: acc.z + h.pt.z / hits.length }), { x: 0, y: 0, z: 0 });
        const nU = G.norm3(eq.n);
        const ref = Math.abs(nU.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
        const uAx = G.norm3(G.cross3(nU, ref));
        const vAx = G.cross3(nU, uAx);
        hits.sort((a, b) => {
          const da = G.sub3(a.pt, cen), db = G.sub3(b.pt, cen);
          return Math.atan2(G.dot3(da, vAx), G.dot3(da, uAx)) - Math.atan2(G.dot3(db, vAx), G.dot3(db, uAx));
        });

        hits.forEach((h, idx) => {
          const num = idx + 1;
          sb.addPoint(`Prodori ravnine ${pName} sa bridovima`, `Tačka presjeka ${num}' na bridu ${h.edge} u H`, `Očitaj presjek prvog traga ${pName}H' sa bridom ${h.edge}' → tačka ${num}'.`, monge.H(h.pt), `${num}'`);
          sb.addLine(`Prodori ravnine ${pName} sa bridovima`, `Podigni ${num}' okomicom na ${h.edge}'' → ${num}''`, `Iz tačke ${num}' povuci vertikalu (⊥ x) do brida ${h.edge}'' u 2. projekciji.`, monge.H(h.pt), monge.F(h.pt), 'construction', '', { tool: 'setsquare', perp: { at: monge.X(h.pt.x), a: xA, b: xB, label: '⊥ x' } });
          sb.addPoint(`Prodori ravnine ${pName} sa bridovima`, `Označi ${num}'' u F`, `Druga projekcija tačke presjeka ${num} (z = ${G.fmt(h.pt.z)} mm).`, monge.F(h.pt), `${num}''`);
        });
        for (let i = 0; i < hits.length; i++) {
          const j = (i + 1) % hits.length;
          sb.addLine('Presječni poligon (H i F)', `Presječna ivica ${i + 1}'–${j + 1}' u H`, `U 1. projekciji presjek leži duž prvog traga ${pName}H'.`, monge.H(hits[i].pt), monge.H(hits[j].pt), 'visible', '', { tool: 'ruler' });
          sb.addLine('Presječni poligon (H i F)', `Presječna ivica ${i + 1}''–${j + 1}'' u F`, `Spoji tačke presjeka ${i + 1}'' i ${j + 1}'' u 2. projekciji.`, monge.F(hits[i].pt), monge.F(hits[j].pt), 'visible', '', { tool: 'ruler' });
        }
        if (sp.wantSide) {
          hits.forEach((h, idx) => sb.addPoint('Treća projekcija (bokocrt P)', `Prenesi ${idx + 1}''' u bokocrt`, `Prenesi y(${idx + 1}) na visini z = ${G.fmt(h.pt.z)} mm u bokocrt.`, P3(monge, h.pt), `${idx + 1}'''`));
          for (let i = 0; i < hits.length; i++) {
            const j = (i + 1) % hits.length;
            sb.addLine('Treća projekcija (bokocrt P)', `Presjek u bokocrtu ${i + 1}'''–${j + 1}'''`, `Spoji presječni poligon u lijevom bokocrtu.`, P3(monge, hits[i].pt), P3(monge, hits[j].pt), 'visible', '', { tool: 'ruler' });
          }
        }
        if (sp.wantNet) {
          const ph = 'Razvijena mreža omotača piramide';
          const Ledge = G.dist3(V3, base3D[0]);
          const sideA = G.dist3(base3D[0], base3D[1]);
          const dAng = 2 * Math.asin(Math.min(0.99, sideA / (2 * Ledge)));
          // Place Vo cleanly beside H' (total width <= 210 mm so 6.19 stays strictly left of x=235 zaglavlje!)
          const originNet = { x: monge.x0 + 82, y: monge.y0 + 22 };
          sb.addPoint(ph, 'Početni vrh mreže Vo', `Označi vrh Vo razvijene mreže piramide.`, originNet, 'Vo');
          let ang = Math.PI * 0.44;
          const bNet = [];
          for (let i = 0; i <= n; i++) {
            const idx = i % n;
            const pB = { x: originNet.x + Ledge * Math.cos(ang), y: originNet.y + Ledge * Math.sin(ang) };
            bNet.push(pB);
            sb.addLine(ph, `Bočni brid mreže Vo–${bNames[idx]}o (L = ${G.fmt(Ledge)} mm)`, `Nanesi pravu dužinu bočnog brida L = ${G.fmt(Ledge)} mm.`, originNet, pB, 'visible', '', { tool: 'ruler' });
            const lh = latHits[idx];
            if (lh) {
              const dV = G.dist3(V3, lh.pt);
              const pS = { x: originNet.x + dV * Math.cos(ang), y: originNet.y + dV * Math.sin(ang) };
              sb.addPoint(ph, `Presjek na bridu ${bNames[idx]}o (d = ${G.fmt(dV)} mm od Vo)`, `Prenesi pravu udaljenost od vrha V na razvijeni brid.`, pS, `P${idx + 1}o`);
            }
            ang += dAng;
          }
          for (let i = 0; i < n; i++) {
            sb.addLine(ph, `Stranica osnove u mreži ${bNames[i]}o–${bNames[(i + 1) % n]}o`, `Stranica osnove a = ${G.fmt(sideA)} mm.`, bNet[i], bNet[i + 1], 'visible', '', { tool: 'ruler' });
          }
        }
      }
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 6.9–6.12: Cone in H × plane E ----
    if (sp.kind === 'cone_plane') {
      sb.addMongeAxes(95, 165, 110, 115);
      const S = sp.S, V = sp.V, r = sp.r;
      sb.addMongePoint('Osnova i vrh stošca', 'S', S, true);
      sb.addMongePoint('Osnova i vrh stošca', 'V', V, true);
      sb.addCircle('Stožac u 1. i 2. projekciji', `Kružnica baze oko S' (r = ${r} mm)`, `Zabodi šestar u S', otvori na r = ${r} mm i opiši bazu u H.`, monge.H(S), r, 'visible');
      const vH = monge.H(V), sH = monge.H(S), vF = monge.F(V);
      if (G.dist2(sH, vH) > r + 0.5) {
        P.ellipseTangents(sH, r, r, 0, vH).forEach((tp, idx) => sb.addLine('Stožac u 1. i 2. projekciji', `Konturna izvodnica ${idx + 1} u H`, `Tangenta iz V' na kružnicu baze.`, vH, tp, 'visible', '', { tool: 'ruler' }));
      }
      sb.addLine('Stožac u 1. i 2. projekciji', "Lijeva konturna izvodnica u F", `Spoji lijevi rub baze na x-osi sa V''.`, monge.F({ x: S.x - r, y: 0, z: 0 }), vF, 'visible', '', { tool: 'ruler' });
      sb.addLine('Stožac u 1. i 2. projekciji', "Desna konturna izvodnica u F", `Spoji desni rub baze na x-osi sa V''.`, monge.F({ x: S.x + r, y: 0, z: 0 }), vF, 'visible', '', { tool: 'ruler' });

      const traces = P.drawPlaneTraces(sb, monge, sp.planeE, 'E');
      const eq = M.planeEqFromE(sp.planeE);

      // 12 generators -> find exact intersection points on plane E
      const nGen = 12;
      const curvePts = [];
      for (let i = 0; i < nGen; i++) {
        const th = (2 * Math.PI * i) / nGen;
        const B3 = { x: S.x + r * Math.cos(th), y: S.y + r * Math.sin(th), z: 0 };
        const den = G.dot3(eq.n, G.sub3(V, B3));
        if (Math.abs(den) < 1e-5) continue;
        const t = (eq.d - G.dot3(eq.n, B3)) / den;
        if (t < -0.05 || t > 1.05) continue;
        const P3d = G.add3(B3, G.scale3(G.sub3(V, B3), t));
        curvePts.push(P3d);
        if (i % 2 === 0) {
          sb.addLine('Presječne tačke na izvodnicama', `Izvodnica ${i + 1}' u H (${i * 30}°)`, `Spoji tačku ${i + 1}' na bazi sa vrhom V'.`, monge.H(B3), vH, 'construction', '', { tool: 'ruler' });
          sb.addPoint('Presječne tačke na izvodnicama', `Tačka presjeka ${i + 1}' u H`, `Prodor izvodnice ${i + 1} kroz ravninu E u 1. projekciji.`, monge.H(P3d), `${i + 1}'`);
          sb.addLine('Presječne tačke na izvodnicama', `Podigni ${i + 1}' na izvodnicu u F → ${i + 1}''`, `Podigni okomicu (⊥ x) iz ${i + 1}' na odgovarajuću izvodnicu u F → ${i + 1}''.`, monge.H(P3d), monge.F(P3d), 'construction', '', { tool: 'setsquare' });
          sb.addPoint('Presječne tačke na izvodnicama', `Tačka presjeka ${i + 1}'' u F`, `Druga projekcija tačke ${i + 1} na presječnoj krivulji.`, monge.F(P3d), `${i + 1}''`);
        }
      }
      // Dense smooth curve (36 samples)
      const denseH = [], denseF = [];
      for (let i = 0; i <= 36; i++) {
        const th = (2 * Math.PI * i) / 36;
        const B3 = { x: S.x + r * Math.cos(th), y: S.y + r * Math.sin(th), z: 0 };
        const den = G.dot3(eq.n, G.sub3(V, B3));
        if (Math.abs(den) < 1e-5) continue;
        const t = (eq.d - G.dot3(eq.n, B3)) / den;
        if (t < -0.05 || t > 1.05) continue;
        const P3d = G.add3(B3, G.scale3(G.sub3(V, B3), t));
        denseH.push(monge.H(P3d));
        denseF.push(monge.F(P3d));
      }
      if (denseH.length >= 3) {
        sb.addPath('Presječna krivulja (H i F)', 'Spoji tačke krivuljarom → presječna elipsa u H', `Kroz sve dobijene tačke 1'–12' izvuci glatku krivulju presjeka u 1. projekciji.`, denseH, 'visible', "e'");
        sb.addPath('Presječna krivulja (H i F)', 'Spoji tačke krivuljarom → presječna krivulja u F', `Kroz sve dobijene tačke 1''–12'' izvuci krivulju presjeka u 2. projekciji.`, denseF, 'visible', "e''");
      }
      if (sp.wantTangent && denseH.length >= 6) {
        const k = 4;
        const tH = G.norm2(G.sub2(denseH[k + 1], denseH[k - 1]));
        const tF = G.norm2(G.sub2(denseF[k + 1], denseF[k - 1]));
        sb.addLine('Tangenta na presječnu krivulju', "Tangenta t' u tački krivulje (H)", `Presjek tangentne ravni stošca i presječne ravni E daje tangentu t'.`, G.sub2(denseH[k], G.scale2(tH, 24)), G.add2(denseH[k], G.scale2(tH, 24)), 'trace', "t'", { tool: 'ruler' });
        sb.addLine('Tangenta na presječnu krivulju', "Tangenta t'' u tački krivulje (F)", `Druga projekcija tangente t'' na presječnu krivulju.`, G.sub2(denseF[k], G.scale2(tF, 24)), G.add2(denseF[k], G.scale2(tF, 24)), 'trace', "t''", { tool: 'ruler' });
      }
      if (sp.wantNet && curvePts.length >= 6) {
        const baseGen = [];
        for (let i = 0; i < nGen; i++) {
          const th = (2 * Math.PI * i) / nGen;
          baseGen.push({ x: S.x + r * Math.cos(th), y: S.y + r * Math.sin(th), z: 0 });
        }
        if (curvePts.length === nGen) {
          emitPyramidNet(sb, monge, baseGen, curvePts, V, Array.from({ length: nGen }, (_, i) => `${i + 1}`));
        }
      }
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 6.21–6.23: Cylinder in H × plane E ----
    if (sp.kind === 'cyl_plane') {
      sb.addMongeAxes(95, 165, 110, 115);
      const S = sp.M, T = sp.N, r = sp.r;
      const shift = G.sub3(T, S);
      sb.addMongePoint('Osa valjka', 'M', S, true);
      sb.addMongePoint('Osa valjka', 'N', T, true);
      sb.addCircle('Valjak u 1. i 2. projekciji', `Donja baza oko M' (r = ${r} mm)`, `Zabodi šestar u M' i opiši kružnicu baze u H.`, monge.H(S), r, 'visible');
      if (G.dist2(monge.H(S), monge.H(T)) > 0.5) {
        sb.addCircle('Valjak u 1. i 2. projekciji', `Gornja baza oko N' (r = ${r} mm)`, `Transliraj kružnicu baze u gornji centar N'.`, monge.H(T), r, 'visible');
        const [o1, o2] = P.ellipseParallelTangentOffsets(r, r, 0, G.sub2(monge.H(T), monge.H(S)));
        sb.addLine('Valjak u 1. i 2. projekciji', 'Lijeva konturna izvodnica u H', `Tangenta paralelna sa osom M'N'.`, G.add2(monge.H(S), o1), G.add2(monge.H(T), o1), 'visible', '', { tool: 'ruler' });
        sb.addLine('Valjak u 1. i 2. projekciji', 'Desna konturna izvodnica u H', `Tangenta paralelna sa osom M'N'.`, G.add2(monge.H(S), o2), G.add2(monge.H(T), o2), 'visible', '', { tool: 'ruler' });
      }
      sb.addLine('Valjak u 1. i 2. projekciji', 'Lijeva konturna izvodnica u F', `Spoji lijevi rub donje i gornje baze u F.`, monge.F({ x: S.x - r, y: 0, z: 0 }), monge.F({ x: T.x - r, y: 0, z: T.z }), 'visible', '', { tool: 'ruler' });
      sb.addLine('Valjak u 1. i 2. projekciji', 'Desna konturna izvodnica u F', `Spoji desni rub donje i gornje baze u F.`, monge.F({ x: S.x + r, y: 0, z: 0 }), monge.F({ x: T.x + r, y: 0, z: T.z }), 'visible', '', { tool: 'ruler' });
      sb.addLine('Valjak u 1. i 2. projekciji', 'Gornja baza u F', `Gornja horizontalna osnova valjka u F.`, monge.F({ x: T.x - r, y: 0, z: T.z }), monge.F({ x: T.x + r, y: 0, z: T.z }), 'visible', '', { tool: 'ruler' });

      const traces = P.drawPlaneTraces(sb, monge, sp.planeE, 'E');
      const eq = M.planeEqFromE(sp.planeE);

      const denseH = [], denseF = [], base12 = [], sec12 = [];
      for (let i = 0; i <= 36; i++) {
        const th = (2 * Math.PI * i) / 36;
        const B3 = { x: S.x + r * Math.cos(th), y: S.y + r * Math.sin(th), z: 0 };
        const den = G.dot3(eq.n, shift);
        if (Math.abs(den) < 1e-5) continue;
        const t = (eq.d - G.dot3(eq.n, B3)) / den;
        const P3d = G.add3(B3, G.scale3(shift, t));
        denseH.push(monge.H(P3d));
        denseF.push(monge.F(P3d));
        if (i < 36 && i % 3 === 0) {
          base12.push(B3); sec12.push(P3d);
          const idx = i / 3 + 1;
          if (idx % 2 === 1) {
            sb.addLine('Presječne tačke na izvodnicama', `Izvodnica ${idx}' ∥ M'N'`, `Iz tačke ${idx}' na bazi povuci izvodnicu paralelnu sa M'N'.`, monge.H(B3), monge.H(P3d), 'construction', '', { tool: 'ruler' });
            sb.addPoint('Presječne tačke na izvodnicama', `Označi presjek ${idx}' u H`, `Tačka presjeka na izvodnici ${idx}.`, monge.H(P3d), `${idx}'`);
            sb.addLine('Presječne tačke na izvodnicama', `Podigni ${idx}' u F → ${idx}''`, `Vertikala (⊥ x) iz ${idx}' na odgovarajuću izvodnicu u F → ${idx}''.`, monge.H(P3d), monge.F(P3d), 'construction', '', { tool: 'setsquare' });
            sb.addPoint('Presječne tačke na izvodnicama', `Označi presjek ${idx}'' u F`, `Druga projekcija tačke ${idx}.`, monge.F(P3d), `${idx}''`);
          }
        }
      }
      if (denseH.length >= 3) {
        sb.addPath('Presječna krivulja (H i F)', 'Izvuci presječnu krivulju u H', `Spoji dobijene tačke krivuljarom u 1. projekciji.`, denseH, 'visible', "e'");
        sb.addPath('Presječna krivulja (H i F)', 'Izvuci presječnu krivulju u F', `Spoji dobijene tačke krivuljarom u 2. projekciji.`, denseF, 'visible', "e''");
      }
      if (sp.wantNet && base12.length === 12) {
        emitPrismNet(sb, monge, base12, sec12, base12.map((_, i) => `${i + 1}`));
      }
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 6.13, 6.14: Cone 3-view cutouts (nacrt -> tlocrt + lijevi bokocrt) ----
    if (sp.kind === 'cone_3view_cut') {
      sb.addMongeAxes(115, 115, 105, 105);
      const r = sp.r || 35, v = sp.v || 80;
      const sx = 45, sy = 45;
      const S = { x: sx, y: sy, z: 0 }, V = { x: sx, y: sy, z: v };
      // Front view triangle + base circle + side view triangle
      sb.addLine('Zadani nacrt (F) i konture stošca', `Osnova stošca u nacrtu (Ø${2 * r} mm)`, `Na x-osi nacrtaj osnovicu prečnika ${2 * r} mm oko S''(x=${sx}).`, monge.F({ x: sx - r, y: 0, z: 0 }), monge.F({ x: sx + r, y: 0, z: 0 }), 'visible', '', { tool: 'ruler' });
      sb.addLine('Zadani nacrt (F) i konture stošca', `Lijeva izvodnica u F (v = ${v} mm)`, `Spoji lijevi rub baze sa vrhom V''(x=${sx}, z=${v}).`, monge.F({ x: sx - r, y: 0, z: 0 }), monge.F(V), 'visible', '', { tool: 'ruler' });
      sb.addLine('Zadani nacrt (F) i konture stošca', 'Desna izvodnica u F', `Spoji desni rub baze sa vrhom V''.`, monge.F({ x: sx + r, y: 0, z: 0 }), monge.F(V), 'visible', '', { tool: 'ruler' });
      sb.addCircle('Tlocrt (H) — osnova stošca', `Kružnica baze u H (r = ${r} mm)`, `U tlocrtu opiši kružnicu baze oko S'(x=${sx}, y=${sy}).`, monge.H(S), r, 'visible');
      sb.addLine('Lijevi bokocrt (P) — konture stošca', 'Lijeva konturna izvodnica u bokocrtu', `Prenesi bazu i vrh V''' u bokocrt (P).`, P3(monge, { x: 0, y: sy + r, z: 0 }), P3(monge, V), 'visible', '', { tool: 'ruler' });
      sb.addLine('Lijevi bokocrt (P) — konture stošca', 'Desna konturna izvodnica u bokocrtu', `Druga konturna izvodnica stošca u bokocrtu.`, P3(monge, { x: 0, y: sy - r, z: 0 }), P3(monge, V), 'visible', '', { tool: 'ruler' });

      // Cut 1: Oblique ellipse cut in F (e.g. from z=50 on left contour to z=20 on right contour)
      const z1 = sp.variant === 13 ? 50 : 58, z2 = sp.variant === 13 ? 20 : 28;
      const x1 = sx - r * (1 - z1 / v), x2 = sx + r * (1 - z2 / v);
      sb.addLine('Presječne ravni u nacrtu (F)', `Kosi rez (elipsa) u nacrtu: z=${z1} → z=${z2} mm`, `Povuci kosu presječnu liniju u nacrtu (2. projicirajuća ravan).`, monge.F({ x: x1, y: 0, z: z1 }), monge.F({ x: x2, y: 0, z: z2 }), 'visible', '', { tool: 'ruler' });
      const ellH = [], ellP = [];
      for (let i = 0; i <= 24; i++) {
        const s = i / 24;
        const xc = x1 + s * (x2 - x1);
        const zc = z1 + s * (z2 - z1);
        const rLevel = r * (1 - zc / v);
        const dx = xc - sx;
        const dy = Math.sqrt(Math.max(0, rLevel * rLevel - dx * dx));
        ellH.push(monge.H({ x: xc, y: sy + dy, z: zc }));
        ellP.push(P3(monge, { x: xc, y: sy + dy, z: zc }));
      }
      for (let i = 24; i >= 0; i--) {
        const s = i / 24;
        const xc = x1 + s * (x2 - x1);
        const zc = z1 + s * (z2 - z1);
        const rLevel = r * (1 - zc / v);
        const dx = xc - sx;
        const dy = Math.sqrt(Math.max(0, rLevel * rLevel - dx * dx));
        ellH.push(monge.H({ x: xc, y: sy - dy, z: zc }));
        ellP.push(P3(monge, { x: xc, y: sy - dy, z: zc }));
      }
      // Show 3 explicit horizontal level circles transferring cut points to H and P!
      [0.25, 0.5, 0.75].forEach((s, idx) => {
        const xc = x1 + s * (x2 - x1), zc = z1 + s * (z2 - z1);
        const rL = r * (1 - zc / v);
        const dy = Math.sqrt(Math.max(0, rL * rL - (xc - sx) * (xc - sx)));
        sb.addCircle('Pomoćne horizontalne kružnice', `Kružnica nivoa ${idx + 1} (z = ${G.fmt(zc)} mm, r = ${G.fmt(rL)} mm)`, `Na visini z = ${G.fmt(zc)} mm prenesi poluprečnik r = ${G.fmt(rL)} mm u tlocrt — spuštanjem vertikale iz nacrta dobijaš tačke elipse!`, monge.H(S), rL, 'circle');
        sb.addLine('Pomoćne horizontalne kružnice', `Spusti tačku ${idx + 1} iz F na kružnicu u H`, `Vertikala (⊥ x) siječe kružnicu nivoa u dvije simetrične tačke tlocrta.`, monge.F({ x: xc, y: 0, z: zc }), monge.H({ x: xc, y: sy + dy, z: zc }), 'construction', '', { tool: 'setsquare' });
        sb.addPoint('Pomoćne horizontalne kružnice', `Označi tačku ${idx + 1}' u tlocrtu`, `Tačka kosog reza u tlocrtu.`, monge.H({ x: xc, y: sy + dy, z: zc }), `${idx + 1}'`);
        sb.addPoint('Pomoćne horizontalne kružnice', `Označi tačku ${idx + 1}''' u bokocrtu`, `Prenesi y u bokocrt na istu visinu z = ${G.fmt(zc)} mm.`, P3(monge, { x: xc, y: sy + dy, z: zc }), `${idx + 1}'''`);
      });
      sb.addPath('Konstruisane krivulje u H i P', 'Izvuci elipsu reza u tlocrtu (H)', `Spoji tačke kosog reza krivuljarom u tlocrtu.`, ellH, 'visible', '', null, true);
      sb.addPath('Konstruisane krivulje u H i P', 'Izvuci elipsu reza u bokocrtu (P)', `Spoji tačke kosog reza krivuljarom u lijevom bokocrtu.`, ellP, 'visible', '', null, true);

      // Cut 2: Vertical hyperbola cutout at x = sx + 10 (z = 0..20)
      const xHyp = sx + (sp.variant === 13 ? 10 : -8), zHyp = 20;
      sb.addLine('Vertikalni izrez (hiperbola) u F, H i P', `Vertikalni rez u nacrtu (x = ${xHyp}, z = 0..${zHyp})`, `Vertikalna presječna linija u nacrtu siječe stožac po grani hiperbole u bokocrtu!`, monge.F({ x: xHyp, y: 0, z: 0 }), monge.F({ x: xHyp, y: 0, z: zHyp }), 'visible', '', { tool: 'setsquare' });
      const hypP = [];
      for (let i = 0; i <= 16; i++) {
        const zc = (i / 16) * zHyp;
        const rL = r * (1 - zc / v);
        const dy = Math.sqrt(Math.max(0, rL * rL - (xHyp - sx) * (xHyp - sx)));
        hypP.push(P3(monge, { x: xHyp, y: sy + dy, z: zc }));
      }
      for (let i = 16; i >= 0; i--) {
        const zc = (i / 16) * zHyp;
        const rL = r * (1 - zc / v);
        const dy = Math.sqrt(Math.max(0, rL * rL - (xHyp - sx) * (xHyp - sx)));
        hypP.push(P3(monge, { x: xHyp, y: sy - dy, z: zc }));
      }
      const dy0 = Math.sqrt(Math.max(0, r * r - (xHyp - sx) * (xHyp - sx)));
      sb.addLine('Vertikalni izrez (hiperbola) u F, H i P', 'Tetiva vertikalnog reza u tlocrtu (H)', `Vertikalna ravan se u tlocrtu projicira u pravu duž.`, monge.H({ x: xHyp, y: sy - dy0, z: 0 }), monge.H({ x: xHyp, y: sy + dy0, z: 0 }), 'visible', '', { tool: 'setsquare' });
      sb.addPath('Vertikalni izrez (hiperbola) u F, H i P', 'Hiperbola vertikalnog reza u bokocrtu (P)', `Spoji tačke vertikalnog reza krivuljarom u lijevom bokocrtu.`, hypP, 'visible');
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 6.24: Cylinder 3-view cutout (Ø60, v=90) ----
    if (sp.kind === 'cyl_3view_cut') {
      sb.addMongeAxes(115, 115, 110, 100);
      const r = sp.r || 30, v = sp.v || 90, sx = 45, sy = 45;
      const S = { x: sx, y: sy, z: 0 };
      sb.addLine('Zadani nacrt (F) valjka Ø60 × 90', 'Lijeva kontura valjka u F', `Vertikalna izvodnica na x = ${sx - r} visine ${v} mm.`, monge.F({ x: sx - r, y: 0, z: 0 }), monge.F({ x: sx - r, y: 0, z: v }), 'visible', '', { tool: 'setsquare' });
      sb.addLine('Zadani nacrt (F) valjka Ø60 × 90', 'Desna kontura valjka u F', `Vertikalna izvodnica na x = ${sx + r}.`, monge.F({ x: sx + r, y: 0, z: 0 }), monge.F({ x: sx + r, y: 0, z: 50 }), 'visible', '', { tool: 'setsquare' });
      sb.addLine('Zadani nacrt (F) valjka Ø60 × 90', 'Kosi gornji rez (z=90 → z=50)', `Gornja kosa presječna ravan u nacrtu daje elipsu u bokocrtu.`, monge.F({ x: sx - r, y: 0, z: v }), monge.F({ x: sx + r, y: 0, z: 50 }), 'visible', '', { tool: 'ruler' });
      sb.addCircle('Tlocrt (H) valjka', `Kružnica baze u H (r = ${r} mm)`, `U tlocrtu opiši kružnicu valjka oko S'(${sx},${sy}).`, monge.H(S), r, 'visible');

      const ellP = [];
      for (let i = 0; i <= 36; i++) {
        const th = (2 * Math.PI * i) / 36;
        const x = sx + r * Math.cos(th), y = sy + r * Math.sin(th);
        const z = v - ((x - (sx - r)) / (2 * r)) * 40;
        const p3 = P3(monge, { x, y, z });
        ellP.push(p3);
        if (i < 36 && i % 6 === 0) {
          const num = i / 6 + 1;
          const pF = monge.F({ x, y: 0, z });
          sb.addLine('Prenos tačaka presjeka u bokocrt (P)', `Horizontalna zračka iz ${num}'' u bokocrt (z = ${G.fmt(z)} mm)`, `Prenesi visinu tačke ${num}'' iz nacrta (F) paralelno sa x-osom u lijevi bokocrt (P).`, pF, p3, 'construction', '', { tool: 'setsquare', parallel: { a: xA, b: xB, label: '∥ x' } });
          sb.addPoint('Prenos tačaka presjeka u bokocrt (P)', `Tačka presjeka ${num}''' u bokocrtu (y = ${G.fmt(y)} mm)`, `Iz tlocrta ${num}' prenesi y = ${G.fmt(y)} mm u bokocrt na presjek sa visinom z = ${G.fmt(z)} mm.`, p3, `${num}'''`);
        }
      }
      sb.addLine('Lijevi bokocrt (P)', 'Konturne izvodnice valjka u bokocrtu', `Lijeva vertikalna kontura valjka u bokocrtu.`, P3(monge, { x: 0, y: sy + r, z: 0 }), P3(monge, { x: 0, y: sy + r, z: 70 }), 'visible', '', { tool: 'setsquare' });
      sb.addLine('Lijevi bokocrt (P)', 'Desna kontura valjka u bokocrtu', `Desna vertikalna kontura valjka u bokocrtu.`, P3(monge, { x: 0, y: sy - r, z: 0 }), P3(monge, { x: 0, y: sy - r, z: 70 }), 'visible', '', { tool: 'setsquare' });
      sb.addPath('Lijevi bokocrt (P)', 'Elipsa kosog reza u bokocrtu (P)', `Spoji prenesene tačke u elipsu kosog reza u bokocrtu.`, ellP, 'visible');
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    throw new Error(`Nepoznat Ch6 tip zadatka: ${sp.kind}`);
  }

  // ========================================================================
  // VII GRAFIČKI RAD: PRODORI (ZADORI) DVA TIJELA (7.1–7.12)
  // ========================================================================
  function buildSolidMesh(sd) {
    const base = sd.base;
    const n = base.length;
    const names = sd.names || [...ALPHA].slice(0, n);
    let verts, allNames, faces;
    if (sd.type === 'pyramid') {
      verts = [...base, sd.apex];
      allNames = [...names, sd.apexName || 'V'];
      faces = [[...Array(n).keys()]];
      for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]);
    } else {
      const top = base.map(p => G.add3(p, sd.shift));
      verts = [...base, ...top];
      allNames = [...names, ...names.map(k => `${k}1`)];
      faces = [[...Array(n).keys()], [...Array(n).keys()].map(i => n + i)];
      for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n + ((i + 1) % n), n + i]);
    }
    const oriented = G.orientFacesOutward(verts, faces);
    // Unique edges with their two incident face indices
    const edgeMap = new Map();
    oriented.forEach((f, fi) => {
      const m = f.indices.length;
      for (let i = 0; i < m; i++) {
        const a = f.indices[i], b = f.indices[(i + 1) % m];
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        if (!edgeMap.has(key)) edgeMap.set(key, { a: Math.min(a, b), b: Math.max(a, b), faces: [fi] });
        else edgeMap.get(key).faces.push(fi);
      }
    });
    return { verts, names: allNames, faces, oriented, edges: Array.from(edgeMap.values()) };
  }

  function pointInConvexFace3D(pt, verts, faceIndices, normal) {
    const m = faceIndices.length;
    for (let i = 0; i < m; i++) {
      const a = verts[faceIndices[i]];
      const b = verts[faceIndices[(i + 1) % m]];
      const cr = G.cross3(G.sub3(b, a), G.sub3(pt, a));
      if (G.dot3(cr, normal) < -1e-2) return false;
    }
    return true;
  }

  function computePolyPolyIntersection(meshA, meshB) {
    const nodes = [];
    function addNode(pt, facesA, facesB, desc) {
      const existing = nodes.find(nd => G.dist3(nd.pt, pt) < 0.45);
      if (existing) {
        facesA.forEach(f => existing.facesA.add(f));
        facesB.forEach(f => existing.facesB.add(f));
        return;
      }
      nodes.push({ pt, facesA: new Set(facesA), facesB: new Set(facesB), desc });
    }

    // 1. Edges of A piercing faces of B
    meshA.edges.forEach(e => {
      const P1 = meshA.verts[e.a], P2 = meshA.verts[e.b];
      const dir = G.sub3(P2, P1);
      meshB.oriented.forEach((fB, fiB) => {
        const den = G.dot3(fB.normal, dir);
        if (Math.abs(den) < 1e-6) return;
        const t = G.dot3(fB.normal, G.sub3(meshB.verts[fB.indices[0]], P1)) / den;
        if (t < -1e-3 || t > 1.001) return;
        const X = G.add3(P1, G.scale3(dir, t));
        if (pointInConvexFace3D(X, meshB.verts, fB.indices, fB.normal)) {
          addNode(X, e.faces, [fiB], `Brid ${meshA.names[e.a]}${meshA.names[e.b]} probada stranu tijela 2`);
        }
      });
    });

    // 2. Edges of B piercing faces of A
    meshB.edges.forEach(e => {
      const P1 = meshB.verts[e.a], P2 = meshB.verts[e.b];
      const dir = G.sub3(P2, P1);
      meshA.oriented.forEach((fA, fiA) => {
        const den = G.dot3(fA.normal, dir);
        if (Math.abs(den) < 1e-6) return;
        const t = G.dot3(fA.normal, G.sub3(meshA.verts[fA.indices[0]], P1)) / den;
        if (t < -1e-3 || t > 1.001) return;
        const X = G.add3(P1, G.scale3(dir, t));
        if (pointInConvexFace3D(X, meshA.verts, fA.indices, fA.normal)) {
          addNode(X, [fiA], e.faces, `Brid ${meshB.names[e.a]}${meshB.names[e.b]} probada stranu tijela 1`);
        }
      });
    });

    // 3. Connect pairs of nodes that share a common face of A AND a common face of B!
    const segs = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        let commonA = null, commonB = null;
        for (const fa of nodes[i].facesA) if (nodes[j].facesA.has(fa)) { commonA = fa; break; }
        for (const fb of nodes[i].facesB) if (nodes[j].facesB.has(fb)) { commonB = fb; break; }
        if (commonA !== null && commonB !== null) {
          segs.push({ i, j, fA: commonA, fB: commonB });
        }
      }
    }
    return { nodes, segs };
  }

  // Exact curved solid surface intersection via auxiliary cutting planes!
  function solveCurvedIntersection(sb, monge, sp) {
    const nPlanes = 28;
    const ptsLoops = [[], []]; // up to 2 branches

    // Helper: intersect circle (cx, cy, r) with 2D line P0 + t*u -> returns 0, 1 or 2 points
    function lineCircle2D(cx, cy, r, p0, u) {
      const ocx = p0.x - cx, ocy = p0.y - cy;
      const b = ocx * u.x + ocy * u.y;
      const c = ocx * ocx + ocy * ocy - r * r;
      const d = b * b - c;
      if (d < 0) return [];
      const sq = Math.sqrt(d);
      return [
        { x: p0.x + (-b - sq) * u.x, y: p0.y + (-b - sq) * u.y },
        { x: p0.x + (-b + sq) * u.x, y: p0.y + (-b + sq) * u.y }
      ];
    }
    // Intersect two 3D rays/lines (A1 + t*d1) and (B1 + s*d2) known to be coplanar!
    function intersectCoplanarLines3(A1, d1, B1, d2) {
      const cr = G.cross3(d1, d2);
      const l2 = G.dot3(cr, cr);
      if (l2 < 1e-6) return null;
      const t = G.dot3(G.cross3(G.sub3(B1, A1), d2), cr) / l2;
      const s = G.dot3(G.cross3(G.sub3(B1, A1), d1), cr) / l2;
      const P1 = G.add3(A1, G.scale3(d1, t));
      const P2 = G.add3(B1, G.scale3(d2, s));
      if (G.dist3(P1, P2) > 1.5) return null;
      return { pt: G.scale3(G.add3(P1, P2), 0.5), t, s };
    }

    if (sp.kind === 'cyl_cyl') {
      const A = sp.cylA, B = sp.cylB; // A base in H (z=0), B base in F (y=0)
      const dA = G.sub3(A.T, A.S), dB = G.sub3(B.T, B.S);
      // Draw both cylinders in H and F
      sb.addCircle('Valjak 1 (osnova u H)', `Osnova valjka 1 oko M' (r = ${A.r} mm)`, `Opiši kružnicu donje baze valjka 1 u H.`, monge.H(A.S), A.r, 'visible');
      sb.addCircle('Valjak 1 (osnova u H)', `Gornja baza valjka 1 oko N'`, `Transliraj kružnicu u gornji centar N'.`, monge.H(A.T), A.r, 'visible');
      sb.addLine('Valjak 1 (osnova u H)', 'Konturne izvodnice valjka 1 u F (lijeva)', `Spoji lijeve krajeve baza u F.`, monge.F({ x: A.S.x - A.r, y: 0, z: 0 }), monge.F({ x: A.T.x - A.r, y: 0, z: A.T.z }), 'visible', '', { tool: 'ruler' });
      sb.addLine('Valjak 1 (osnova u H)', 'Konturne izvodnice valjka 1 u F (desna)', `Spoji desne krajeve baza u F.`, monge.F({ x: A.S.x + A.r, y: 0, z: 0 }), monge.F({ x: A.T.x + A.r, y: 0, z: A.T.z }), 'visible', '', { tool: 'ruler' });

      sb.addCircle('Valjak 2 (osnova u F)', `Osnova valjka 2 oko P'' (r = ${B.r} mm)`, `Opiši kružnicu baze valjka 2 u F.`, monge.F(B.S), B.r, 'visible');
      sb.addCircle('Valjak 2 (osnova u F)', `Suprotna baza valjka 2 oko R''`, `Transliraj kružnicu u centar R''.`, monge.F(B.T), B.r, 'visible');
      sb.addLine('Valjak 2 (osnova u F)', 'Konturne izvodnice valjka 2 u H (lijeva)', `Spoji lijeve krajeve u H.`, monge.H({ x: B.S.x - B.r, y: 0, z: 0 }), monge.H({ x: B.T.x - B.r, y: B.T.y, z: 0 }), 'visible', '', { tool: 'ruler' });
      sb.addLine('Valjak 2 (osnova u F)', 'Konturne izvodnice valjka 2 u H (desna)', `Spoji desne krajeve u H.`, monge.H({ x: B.S.x + B.r, y: 0, z: 0 }), monge.H({ x: B.T.x + B.r, y: B.T.y, z: 0 }), 'visible', '', { tool: 'ruler' });

      // Auxiliary plane normal n = dA × dB (parallel to BOTH cylinder axes!)
      const nPl = G.norm3(G.cross3(dA, dB));
      const uH = G.norm2({ x: -nPl.y, y: nPl.x }); // trace direction in H (z=0)
      const uF = G.norm2({ x: -nPl.z, y: nPl.x }); // trace direction in F (y=0, math (x,z))
      // Sweep d across overlap of both base circles!
      const dMinA = nPl.x * A.S.x + nPl.y * A.S.y - A.r * Math.hypot(nPl.x, nPl.y);
      const dMaxA = nPl.x * A.S.x + nPl.y * A.S.y + A.r * Math.hypot(nPl.x, nPl.y);
      const dMinB = nPl.x * B.S.x + nPl.z * B.S.z - B.r * Math.hypot(nPl.x, nPl.z);
      const dMaxB = nPl.x * B.S.x + nPl.z * B.S.z + B.r * Math.hypot(nPl.x, nPl.z);
      const dLo = Math.max(dMinA, dMinB) + 0.3, dHi = Math.min(dMaxA, dMaxB) - 0.3;

      const upper0 = [], lower0 = [], upper1 = [], lower1 = [];
      for (let i = 0; i <= nPlanes; i++) {
        const dVal = dLo + (i / nPlanes) * (dHi - dLo);
        const denH = nPl.x * nPl.x + nPl.y * nPl.y;
        const p0H = { x: (dVal * nPl.x) / denH, y: (dVal * nPl.y) / denH };
        const denF = nPl.x * nPl.x + nPl.z * nPl.z;
        const p0F = { x: (dVal * nPl.x) / denF, y: (dVal * nPl.z) / denF };
        const hitsA = lineCircle2D(A.S.x, A.S.y, A.r, p0H, uH).map(p => ({ x: p.x, y: p.y, z: 0 }));
        const hitsB = lineCircle2D(B.S.x, B.S.z, B.r, p0F, uF).map(p => ({ x: p.x, y: 0, z: p.y }));
        if (hitsA.length === 2 && hitsB.length === 2) {
          const p00 = intersectCoplanarLines3(hitsA[0], dA, hitsB[0], dB);
          const p01 = intersectCoplanarLines3(hitsA[0], dA, hitsB[1], dB);
          const p10 = intersectCoplanarLines3(hitsA[1], dA, hitsB[0], dB);
          const p11 = intersectCoplanarLines3(hitsA[1], dA, hitsB[1], dB);
          if (p00) upper0.push(p00.pt);
          if (p01) lower0.push(p01.pt);
          if (p10) upper1.push(p10.pt);
          if (p11) lower1.push(p11.pt);
          if (i === Math.floor(nPlanes / 4) || i === Math.floor(nPlanes / 2) || i === Math.floor(3 * nPlanes / 4)) {
            sb.addLine('Pomoćne ravnine ∥ objema osama', `Trag pomoćne ravnine u H (korak ${i})`, `Ravnina paralelna sa osama MN i PR siječe oba valjka po pravim izvodnicama.`, monge.H(hitsA[0]), monge.H(hitsA[1]), 'construction', '', { tool: 'ruler' });
            if (p00) {
              sb.addPoint('Tačke prodorne krivulje', `Tačka prodora u H (presjek izvodnica)`, `Presjek odgovarajućih izvodnica u 1. projekciji.`, monge.H(p00.pt), `${i}'`);
              sb.addPoint('Tačke prodorne krivulje', `Tačka prodora u F`, `Druga projekcija tačke prodora.`, monge.F(p00.pt), `${i}''`);
            }
          }
        }
      }
      ptsLoops[0] = [...upper0, ...lower0.reverse()];
      ptsLoops[1] = [...upper1, ...lower1.reverse()];
    } else if (sp.kind === 'cyl_cone') {
      const C = sp.cyl, K = sp.cone; // Both bases in H (z=0)!
      const dC = G.sub3(C.T, C.S);
      sb.addCircle('Valjak i stožac (obje baze u H)', `Baza valjka oko M' (r = ${C.r} mm)`, `Kružnica baze valjka u H.`, monge.H(C.S), C.r, 'visible');
      sb.addCircle('Valjak i stožac (obje baze u H)', `Baza stošca oko S' (r = ${K.r} mm)`, `Kružnica baze stošca u H.`, monge.H(K.S), K.r, 'visible');
      sb.addMongePoint('Valjak i stožac (obje baze u H)', 'V', K.V, true);
      sb.addLine('Valjak i stožac (obje baze u H)', 'Konturne izvodnice stošca u F (lijeva)', `Spoji lijevi rub baze stošca sa V''.`, monge.F({ x: K.S.x - K.r, y: 0, z: 0 }), monge.F(K.V), 'visible', '', { tool: 'ruler' });
      sb.addLine('Valjak i stožac (obje baze u H)', 'Konturne izvodnice stošca u F (desna)', `Spoji desni rub baze stošca sa V''.`, monge.F({ x: K.S.x + K.r, y: 0, z: 0 }), monge.F(K.V), 'visible', '', { tool: 'ruler' });
      sb.addLine('Valjak i stožac (obje baze u H)', 'Konturne izvodnice valjka u F (lijeva)', `Lijeva izvodnica valjka u F.`, monge.F({ x: C.S.x - C.r, y: 0, z: 0 }), monge.F({ x: C.T.x - C.r, y: 0, z: C.T.z }), 'visible', '', { tool: 'ruler' });
      sb.addLine('Valjak i stožac (obje baze u H)', 'Konturne izvodnice valjka u F (desna)', `Desna izvodnica valjka u F.`, monge.F({ x: C.S.x + C.r, y: 0, z: 0 }), monge.F({ x: C.T.x + C.r, y: 0, z: C.T.z }), 'visible', '', { tool: 'ruler' });

      // Auxiliary planes through cone apex V parallel to cylinder axis dC -> ALL their horizontal traces pass through Q = (V + t*dC) ∩ H!
      const tQ = -K.V.z / dC.z;
      const Q = G.add3(K.V, G.scale3(dC, tQ));
      sb.addLine('Pomoćna zraka iz vrha V ∥ osi valjka → Q', "Iz V' povuci paralelu sa M'L' → Q'", `Sve pomoćne presječne ravnine prolaze kroz V paralelno sa osom valjka — njihovi prvi tragovi se sijeku u tački Q ∈ H!`, monge.H(K.V), monge.H(Q), 'trace', '', { tool: 'ruler' });
      sb.addPoint('Pomoćna zraka iz vrha V ∥ osi valjka → Q', "Označi pol Q' u H", `Pol Q' iz kojeg povlačimo zrake pomoćnih ravni preko obje baze u H.`, monge.H(Q), "Q'");

      // Sweep rays from Q through both circles!
      const angC = Math.atan2(C.S.y - Q.y, C.S.x - Q.x);
      const halfC = Math.asin(Math.min(0.99, C.r / Math.max(C.r + 0.1, Math.hypot(C.S.x - Q.x, C.S.y - Q.y))));
      const angK = Math.atan2(K.S.y - Q.y, K.S.x - Q.x);
      const halfK = Math.asin(Math.min(0.99, K.r / Math.max(K.r + 0.1, Math.hypot(K.S.x - Q.x, K.S.y - Q.y))));
      const aLo = Math.max(angC - halfC, angK - halfK) + 0.01;
      const aHi = Math.min(angC + halfC, angK + halfK) - 0.01;

      const u0 = [], l0 = [], u1 = [], l1 = [];
      for (let i = 0; i <= nPlanes; i++) {
        const th = aLo + (i / nPlanes) * (aHi - aLo);
        const dir2 = { x: Math.cos(th), y: Math.sin(th) };
        const hC = lineCircle2D(C.S.x, C.S.y, C.r, Q, dir2).map(p => ({ x: p.x, y: p.y, z: 0 }));
        const hK = lineCircle2D(K.S.x, K.S.y, K.r, Q, dir2).map(p => ({ x: p.x, y: p.y, z: 0 }));
        if (hC.length === 2 && hK.length === 2) {
          const p00 = intersectCoplanarLines3(hC[0], dC, hK[0], G.sub3(K.V, hK[0]));
          const p01 = intersectCoplanarLines3(hC[0], dC, hK[1], G.sub3(K.V, hK[1]));
          const p10 = intersectCoplanarLines3(hC[1], dC, hK[0], G.sub3(K.V, hK[0]));
          const p11 = intersectCoplanarLines3(hC[1], dC, hK[1], G.sub3(K.V, hK[1]));
          if (p00 && p00.pt.z >= 0) u0.push(p00.pt);
          if (p01 && p01.pt.z >= 0) l0.push(p01.pt);
          if (p10 && p10.pt.z >= 0) u1.push(p10.pt);
          if (p11 && p11.pt.z >= 0) l1.push(p11.pt);
          if (i === 5 || i === 14 || i === 23) {
            sb.addLine('Pomoćne zrake iz pola Q\'', `Zraka pomoćne ravni iz Q' (korak ${i})`, `Zraka iz Q' siječe bazu valjka i bazu stošca u tačkama izvodnica koje se sijeku u prostoru.`, monge.H(Q), monge.H(hK[1]), 'construction', '', { tool: 'ruler' });
            if (p00 && p00.pt.z >= 0) {
              sb.addPoint('Tačke prodorne krivulje', `Tačka prodora u H`, `Presjek izvodnice valjka i izvodnice stošca u 1. projekciji.`, monge.H(p00.pt), `${i}'`);
              sb.addPoint('Tačke prodorne krivulje', `Tačka prodora u F`, `Druga projekcija tačke prodora.`, monge.F(p00.pt), `${i}''`);
            }
          }
        }
      }
      ptsLoops[0] = [...u0, ...l0.reverse()];
      ptsLoops[1] = [...u1, ...l1.reverse()];
    } else if (sp.kind === 'cone_cone') {
      const A = sp.coneA, B = sp.coneB; // A base in H (z=0), B base in F (y=0)
      sb.addCircle('Stožac 1 (baza u H) i Stožac 2 (baza u F)', `Baza stošca 1 oko M' (r = ${A.r} mm)`, `Kružnica baze prvog stošca u H.`, monge.H(A.S), A.r, 'visible');
      sb.addMongePoint('Stožac 1 (baza u H) i Stožac 2 (baza u F)', 'U', A.V, true);
      sb.addCircle('Stožac 1 (baza u H) i Stožac 2 (baza u F)', `Baza stošca 2 oko N'' (r = ${B.r} mm)`, `Kružnica baze drugog stošca u F.`, monge.F(B.S), B.r, 'visible');
      sb.addMongePoint('Stožac 1 (baza u H) i Stožac 2 (baza u F)', 'V', B.V, true);
      sb.addLine('Stožac 1 (baza u H) i Stožac 2 (baza u F)', 'Lijeva izvodnica stošca 1 u F', `Konturna izvodnica prvog stošca u F.`, monge.F({ x: A.S.x - A.r, y: 0, z: 0 }), monge.F(A.V), 'visible', '', { tool: 'ruler' });
      sb.addLine('Stožac 1 (baza u H) i Stožac 2 (baza u F)', 'Desna izvodnica stošca 1 u F', `Druga konturna izvodnica prvog stošca u F.`, monge.F({ x: A.S.x + A.r, y: 0, z: 0 }), monge.F(A.V), 'visible', '', { tool: 'ruler' });
      sb.addLine('Stožac 1 (baza u H) i Stožac 2 (baza u F)', 'Lijeva izvodnica stošca 2 u H', `Konturna izvodnica drugog stošca u H.`, monge.H({ x: B.S.x - B.r, y: 0, z: 0 }), monge.H(B.V), 'visible', '', { tool: 'ruler' });
      sb.addLine('Stožac 1 (baza u H) i Stožac 2 (baza u F)', 'Desna izvodnica stošca 2 u H', `Druga konturna izvodnica drugog stošca u H.`, monge.H({ x: B.S.x + B.r, y: 0, z: 0 }), monge.H(B.V), 'visible', '', { tool: 'ruler' });

      // Line joining both apices U and V -> piercing points Q1 ∈ H (z=0) and Q2 ∈ F (y=0)!
      const uv = G.sub3(B.V, A.V);
      const Q1 = G.add3(A.V, G.scale3(uv, -A.V.z / uv.z));
      const Q2 = G.add3(A.V, G.scale3(uv, -A.V.y / uv.y));
      sb.addLine('Spojnica vrhova UV i polovi Q1 (H), Q2 (F)', "Spoji vrhove U'V' do prodora Q1' ∈ H", `Sve pomoćne ravni prolaze kroz spojnicu vrhova UV — prvi tragovi prolaze kroz Q1, a drugi kroz Q2!`, monge.H(A.V), monge.H(Q1), 'trace', '', { tool: 'ruler' });
      sb.addPoint('Spojnica vrhova UV i polovi Q1 (H), Q2 (F)', "Označi pol Q1' u H", `Horizontalni prodor spojnice vrhova UV.`, monge.H(Q1), "Q1'");
      sb.addLine('Spojnica vrhova UV i polovi Q1 (H), Q2 (F)', "Spoji vrhove U''V'' do prodora Q2'' ∈ F", `Frontalni prodor spojnice vrhova UV.`, monge.F(A.V), monge.F(Q2), 'trace', '', { tool: 'ruler' });
      sb.addPoint('Spojnica vrhova UV i polovi Q1 (H), Q2 (F)', "Označi pol Q2'' u F", `Pol Q2'' iz kojeg idu drugi tragovi pomoćnih ravni.`, monge.F(Q2), "Q2''");

      // Sweep planes through UV parameterized by x-axis crossing point X0 = (t, 0, 0)
      const u0 = [], l0 = [], u1 = [], l1 = [];
      for (let i = 0; i <= 40; i++) {
        const x0 = 15 + (i / 40) * 125;
        const X0 = { x: x0, y: 0, z: 0 };
        const dirH = G.norm2({ x: X0.x - Q1.x, y: X0.y - Q1.y });
        const dirF = G.norm2({ x: X0.x - Q2.x, y: 0 - Q2.z });
        const hA = lineCircle2D(A.S.x, A.S.y, A.r, Q1, dirH).map(p => ({ x: p.x, y: p.y, z: 0 }));
        const hB = lineCircle2D(B.S.x, B.S.z, B.r, { x: Q2.x, y: Q2.z }, dirF).map(p => ({ x: p.x, y: 0, z: p.y }));
        if (hA.length === 2 && hB.length === 2) {
          const p00 = intersectCoplanarLines3(hA[0], G.sub3(A.V, hA[0]), hB[0], G.sub3(B.V, hB[0]));
          const p01 = intersectCoplanarLines3(hA[0], G.sub3(A.V, hA[0]), hB[1], G.sub3(B.V, hB[1]));
          const p10 = intersectCoplanarLines3(hA[1], G.sub3(A.V, hA[1]), hB[0], G.sub3(B.V, hB[0]));
          const p11 = intersectCoplanarLines3(hA[1], G.sub3(A.V, hA[1]), hB[1], G.sub3(B.V, hB[1]));
          const ok = r => r && r.t >= 0 && r.t <= 1 && r.s >= 0 && r.s <= 1;
          if (ok(p00)) u0.push(p00.pt);
          if (ok(p01)) l0.push(p01.pt);
          if (ok(p10)) u1.push(p10.pt);
          if (ok(p11)) l1.push(p11.pt);
        }
      }
      ptsLoops[0] = [...u0, ...l0.reverse()];
      ptsLoops[1] = [...u1, ...l1.reverse()];
    }

    ptsLoops.forEach((loop, li) => {
      if (loop.length < 3) return;
      sb.addPath('Prodorne krivulje (H i F)', `Prodorna krivulja ${li + 1} u 1. projekciji (H)`, `Spoji dobijene tačke prodora krivuljarom u 1. projekciji.`, loop.map(p => monge.H(p)), 'visible', '', null, true);
      sb.addPath('Prodorne krivulje (H i F)', `Prodorna krivulja ${li + 1} u 2. projekciji (F)`, `Spoji dobijene tačke prodora krivuljarom u 2. projekciji.`, loop.map(p => monge.F(p)), 'visible', '', null, true);
    });
  }

  function solveCh7(task) {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy);
    const sb = SB.create(monge);
    const sp = task.spec;
    const notes = task.scanMissing ? [{ level: 'warn', text: 'Stranica ovog zadatka nedostaje u skeniranoj zbirci — provjeri brojeve u svojoj knjizi i po potrebi prilagodi u Parametrima.' }] : [];
    const [xA, xB] = xAxisEnds(monge);

    sb.addMongeAxes(55, 195, 115, 115);

    if (sp.kind === 'poly_poly') {
      const mA = buildSolidMesh(sp.solidA);
      const mB = buildSolidMesh(sp.solidB);

      // 1. Plot both solids
      P.emitEdges(sb, 'Tijelo 1 u 1. projekciji (H)', mA.verts.map(v => monge.H(v)), mA.names, "'", G.computeEdgeVisibility(mA.verts, mA.faces, { x: 0, y: 0, z: 1 }));
      P.emitEdges(sb, 'Tijelo 1 u 2. projekciji (F)', mA.verts.map(v => monge.F(v)), mA.names, "''", G.computeEdgeVisibility(mA.verts, mA.faces, { x: 0, y: 1, z: 0 }));
      P.emitEdges(sb, 'Tijelo 2 u 1. projekciji (H)', mB.verts.map(v => monge.H(v)), mB.names, "'", G.computeEdgeVisibility(mB.verts, mB.faces, { x: 0, y: 0, z: 1 }));
      P.emitEdges(sb, 'Tijelo 2 u 2. projekciji (F)', mB.verts.map(v => monge.F(v)), mB.names, "''", G.computeEdgeVisibility(mB.verts, mB.faces, { x: 0, y: 1, z: 0 }));

      // 2. Exact 3D penetration points and segments
      const inter = computePolyPolyIntersection(mA, mB);
      inter.nodes.forEach((nd, idx) => {
        const num = idx + 1;
        sb.addPoint('Tačke prodora (pomoćne ravnine)', `Tačka prodora ${num}' u H`, `${nd.desc} (x=${G.fmt(nd.pt.x)}, y=${G.fmt(nd.pt.y)}, z=${G.fmt(nd.pt.z)} mm).`, monge.H(nd.pt), `${num}'`);
        sb.addLine('Tačke prodora (pomoćne ravnine)', `Vertikala iz ${num}' u 2. projekciju → ${num}''`, `Poveži tačku prodora ${num}' sa njenom drugom projekcijom ${num}'' okomicom na x-osu.`, monge.H(nd.pt), monge.F(nd.pt), 'construction', '', { tool: 'setsquare', perp: { at: monge.X(nd.pt.x), a: xA, b: xB, label: '⊥ x' } });
        sb.addPoint('Tačke prodora (pomoćne ravnine)', `Tačka prodora ${num}'' u F`, `Druga projekcija prodorne tačke ${num}.`, monge.F(nd.pt), `${num}''`);
      });

      // 3. Emit penetration polyline segments with exact face-normal visibility in H and F!
      const vH = { x: 0, y: 0, z: 1 }, vF = { x: 0, y: 1, z: 0 };
      inter.segs.forEach(sg => {
        const A3 = inter.nodes[sg.i].pt, B3 = inter.nodes[sg.j].pt;
        const visH = G.dot3(mA.oriented[sg.fA].normal, vH) > 1e-4 && G.dot3(mB.oriented[sg.fB].normal, vH) > 1e-4;
        const visF = G.dot3(mA.oriented[sg.fA].normal, vF) > 1e-4 && G.dot3(mB.oriented[sg.fB].normal, vF) > 1e-4;
        sb.addLine('Prodorni poligon u 1. projekciji (H)', `${visH ? 'Vidljiva' : 'Nevidljiva'} prodorna ivica ${sg.i + 1}'–${sg.j + 1}'`, visH ? `Obje presječene plohe su vidljive odozgo → puna debela linija.` : `Jedna od presječenih ploha je zaklonjena u H → isprekidana linija.`, monge.H(A3), monge.H(B3), visH ? 'visible' : 'hidden', '', { tool: 'ruler' });
        sb.addLine('Prodorni poligon u 2. projekciji (F)', `${visF ? 'Vidljiva' : 'Nevidljiva'} prodorna ivica ${sg.i + 1}''–${sg.j + 1}''`, visF ? `Obje presječene plohe su vidljive sprijeda → puna debela linija.` : `Jedna od presječenih ploha je zaklonjena u F → isprekidana linija.`, monge.F(A3), monge.F(B3), visF ? 'visible' : 'hidden', '', { tool: 'ruler' });
      });

      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // Curved × Curved (7.8, 7.9, 7.10)
    solveCurvedIntersection(sb, monge, sp);
    return { title: task.title, notes, monge, steps: sb.steps };
  }

  function solve(task) {
    const sp = task.spec;
    if (!sp) throw new Error('Nedostaje spec zadatka');
    if (sp.solver === 'ch6') return solveCh6(task);
    if (sp.solver === 'ch7') return solveCh7(task);
    throw new Error(`Nepoznat solver u grafickiSections: ${sp.solver}`);
  }

  return { solve };
})();
