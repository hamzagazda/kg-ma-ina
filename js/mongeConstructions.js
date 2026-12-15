/* ==========================================================================
   mongeConstructions.js — Eksplicitne Mongeove konstrukcije (korak po korak)
   Nijedna tačka (S, A, B, C, V...), trag (eH', eF''), prava veličina, poluosa
   elipse (bH, bF) niti 2. projekcija ('') se ne smije pojaviti "magično"!
   Svaki potez = tačno 1 primitiv + grafički vodiči (šestar, lenjir, trokut,
   amber prenos mjere, kobalt paralela).
   ========================================================================== */

window.KGMonge = (function () {
  const G = window.KGGeom;

  // ---- Analytic 3D Plane / Line Math (used ONLY to compute exact target coords for Monge steps) ----
  function planeEqFromE(E) {
    if (E && E.n && typeof E.d === 'number' && isFinite(E.d)) {
      return { n: G.norm3(E.n), d: E.d };
    }
    const invX = (E && E.ex !== null && isFinite(E.ex) && Math.abs(E.ex) > 1e-6) ? 1 / E.ex : 0;
    const invY = (E && E.ey !== null && isFinite(E.ey) && Math.abs(E.ey) > 1e-6) ? 1 / E.ey : 0;
    const invZ = (E && E.ez !== null && isFinite(E.ez) && Math.abs(E.ez) > 1e-6) ? 1 / E.ez : 0;
    const g = { x: invX, y: invY, z: invZ };
    const gl = G.len3(g);
    const n = gl > 1e-9 ? G.scale3(g, 1 / gl) : { x: 0, y: 0, z: 1 };
    const d = gl > 1e-9 ? 1 / gl : 0;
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
      n, d, throughOrigin: false
    };
  }

  function footOnPlane(pt, nRaw, d) {
    const n = G.norm3(nRaw);
    return G.sub3(pt, G.scale3(n, G.dot3(n, pt) - d));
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

  function traceLine3(n, d, which) {
    if (which === 'H') {
      const den = n.x * n.x + n.y * n.y;
      if (den < 1e-6) return null;
      const p0 = { x: (d * n.x) / den, y: (d * n.y) / den, z: 0 };
      const u = G.norm3({ x: -n.y, y: n.x, z: 0 });
      return { p0, u };
    }
    const den = n.x * n.x + n.z * n.z;
    if (den < 1e-6) return null;
    const p0 = { x: (d * n.x) / den, y: 0, z: (d * n.z) / den };
    const u = G.norm3({ x: -n.z, y: 0, z: n.x });
    return { p0, u };
  }

  function isFinitePt(p) {
    return Boolean(p && isFinite(p.x) && isFinite(p.y));
  }

  function nearEnough(p, ref, maxDist = 420) {
    return isFinitePt(p) && isFinitePt(ref) && G.dist2(p, ref) <= maxDist;
  }

  function xAxisEnds(monge) {
    return [{ x: monge.x0 - 80, y: monge.y0 }, { x: monge.x0 + 80, y: monge.y0 }];
  }

  // Compute clean visible segment of a 2D line passing through `seed` with unit dir `u`, covering array of `anchorPts`
  function spanLineThrough(seed, uRaw, anchorPts, pad = 28) {
    const u = G.norm2(uRaw);
    let tMin = -pad, tMax = pad;
    (anchorPts || []).forEach(p => {
      if (!isFinitePt(p)) return;
      const t = G.dot2(G.sub2(p, seed), u);
      if (t - pad < tMin) tMin = t - pad;
      if (t + pad > tMax) tMax = t + pad;
    });
    tMin = Math.max(-280, tMin);
    tMax = Math.min(280, tMax);
    if (tMax - tMin < 20) { tMin = -30; tMax = 30; }
    return [G.add2(seed, G.scale2(u, tMin)), G.add2(seed, G.scale2(u, tMax))];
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

  function chooseObaranjeDir(monge, refPt3, traces) {
    const pH = monge.H(refPt3);
    const foot = G.footOnLine2(pH, traces.hA, traces.hB);
    let oDir = G.sub2(pH, foot);
    if (G.len2(oDir) < 0.2) oDir = G.perp2(G.norm2(G.sub2(traces.hB, traces.hA)));
    else oDir = G.norm2(oDir);
    return oDir;
  }

  // ========================================================================
  // 1. KONSTRUKCIJA RAVNINE E ⊥ SV KROZ TAČKU S (pomoću horizontalne/frontalne sutražnice!)
  // ========================================================================
  function emitPlanePerpToLine(sb, monge, phase, axisName, S3, V3, planeLbl = 'E', opts = {}) {
    const pL = planeLbl || 'E';
    const eHName = `${pL.toLowerCase()}H'`;
    const eFName = `${pL.toLowerCase()}F''`;
    const sLbl = opts.sLbl || 'S';
    const vLbl = opts.vLbl || 'V';
    const sH = monge.H(S3), sF = monge.F(S3);
    const vH = monge.H(V3), vF = monge.F(V3);
    const [xA, xB] = xAxisEnds(monge);

    const n = G.norm3(G.sub3(V3, S3));
    const d = G.dot3(n, S3);
    const E = planeEFromNormalPoint(n, S3);
    const eq = { n, d };

    if (!opts.skipAxis) {
      if (G.dist2(sH, vH) > 0.3) {
        sb.addLine(phase, `Povuci 1. projekciju ose ${sLbl}'${vLbl}'`, `Spoji ${sLbl}' i ${vLbl}' tankom linijom — prva projekcija ose ${axisName}.`, sH, vH, 'construction', `${sLbl}'${vLbl}'`, { tool: 'ruler' });
      }
      if (G.dist2(sF, vF) > 0.3) {
        sb.addLine(phase, `Povuci 2. projekciju ose ${sLbl}''${vLbl}''`, `Spoji ${sLbl}'' i ${vLbl}'' tankom linijom — druga projekcija ose ${axisName}.`, sF, vF, 'construction', `${sLbl}''${vLbl}''`, { tool: 'ruler' });
      }
    }

    const trH3 = traceLine3(n, d, 'H');
    const trF3 = traceLine3(n, d, 'F');
    const hasH = Boolean(trH3);
    const hasF = Boolean(trF3);
    const pEx = (Math.abs(n.x) > 1e-5) ? monge.X(d / n.x) : null;
    const pExValid = pEx && nearEnough(pEx, sH, 460);

    // Special Case A: Horizontal plane (vertical axis: nx≈0, ny≈0)
    if (!hasH && hasF) {
      const [fA, fB] = spanLineThrough(sF, { x: 1, y: 0 }, [sF], 55);
      sb.addLine(phase, `Povuci trag ${eFName} ∥ x kroz ${sLbl}''`, `Pošto je osa ${axisName} vertikalna, ravnina ${pL} je horizontalna: ${eFName} ide horizontalno kroz ${sLbl}'' (nema prvog traga ${eHName}).`, fA, fB, 'trace', eFName, {
        tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
      });
      return { E, eq, traces: { hA: xA, hB: xB, fA, fB, hasH: false, hasF: true, pEx: null } };
    }

    // Special Case B: Frontal plane (axis ⊥ F: nx≈0, nz≈0)
    if (hasH && !hasF) {
      const [hA, hB] = spanLineThrough(sH, { x: 1, y: 0 }, [sH], 55);
      sb.addLine(phase, `Povuci trag ${eHName} ∥ x kroz ${sLbl}'`, `Pošto je osa ${axisName} okomita na F, ravnina ${pL} je frontalna: ${eHName} ide horizontalno kroz ${sLbl}' (nema ${eFName}).`, hA, hB, 'trace', eHName, {
        tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
      });
      return { E, eq, traces: { hA, hB, fA: xA, fB: xB, hasH: true, hasF: false, pEx: null } };
    }

    // Special Case C: 1st Projecting Plane (horizontal axis: nz≈0) -> eH' passes straight through S' ⊥ S'V'!
    if (Math.abs(n.z) < 1e-4 && hasH) {
      const uH2 = G.norm2({ x: -n.y, y: n.x });
      const anchorsH = pExValid ? [sH, pEx] : [sH];
      const [hA, hB] = spanLineThrough(sH, uH2, anchorsH, 40);
      sb.addLine(phase, `Povuci trag ${eHName} ⊥ ${sLbl}'${vLbl}' kroz ${sLbl}'`, `Osa ${axisName} je horizontalna, pa je ravnina ${pL} 1. projicirajuća (${pL} ⊥ H): trag ${eHName} prolazi direktno kroz ${sLbl}' okomito na ${sLbl}'${vLbl}'.`, hA, hB, 'trace', eHName, {
        tool: 'setsquare', perp: { at: sH, a: sH, b: vH, label: `⊥ ${sLbl}'${vLbl}'` }
      });
      let fA = xA, fB = xB;
      if (pExValid) {
        sb.addPoint(phase, `Označi presjek ${pL}x`, `Presjek prvog traga ${eHName} sa x-osom daje ${pL}x.`, pEx, `${pL}x`);
        fA = { x: pEx.x, y: pEx.y + 10 };
        fB = { x: pEx.x, y: Math.min(sF.y - 35, pEx.y - 80) };
        sb.addLine(phase, `Povuci trag ${eFName} ⊥ x iz ${pL}x`, `Za 1. projicirajuću ravninu drugi trag ${eFName} je okomit na x-osu u tački ${pL}x.`, fA, fB, 'trace', eFName, {
          tool: 'setsquare', perp: { at: pEx, a: xA, b: xB, label: '⊥ x' }
        });
      }
      return { E, eq, traces: { hA, hB, fA, fB, hasH: true, hasF: Boolean(pExValid), pEx: pExValid ? pEx : null } };
    }

    // Special Case D: 2nd Projecting Plane (frontal axis: ny≈0) -> eF'' passes straight through S'' ⊥ S''V''!
    if (Math.abs(n.y) < 1e-4 && hasF) {
      const uF2 = G.norm2({ x: n.z, y: n.x });
      const anchorsF = pExValid ? [sF, pEx] : [sF];
      const [fA, fB] = spanLineThrough(sF, uF2, anchorsF, 40);
      sb.addLine(phase, `Povuci trag ${eFName} ⊥ ${sLbl}''${vLbl}'' kroz ${sLbl}''`, `Osa ${axisName} je frontala, pa je ravnina ${pL} 2. projicirajuća (${pL} ⊥ F): trag ${eFName} prolazi direktno kroz ${sLbl}'' okomito na ${sLbl}''${vLbl}''.`, fA, fB, 'trace', eFName, {
        tool: 'setsquare', perp: { at: sF, a: sF, b: vF, label: `⊥ ${sLbl}''${vLbl}''` }
      });
      let hA = xA, hB = xB;
      if (pExValid) {
        sb.addPoint(phase, `Označi presjek ${pL}x`, `Presjek drugog traga ${eFName} sa x-osom daje ${pL}x.`, pEx, `${pL}x`);
        hA = { x: pEx.x, y: pEx.y - 10 };
        hB = { x: pEx.x, y: Math.max(sH.y + 35, pEx.y + 80) };
        sb.addLine(phase, `Povuci trag ${eHName} ⊥ x iz ${pL}x`, `Za 2. projicirajuću ravninu prvi trag ${eHName} je okomit na x-osu u tački ${pL}x.`, hA, hB, 'trace', eHName, {
          tool: 'setsquare', perp: { at: pEx, a: xA, b: xB, label: '⊥ x' }
        });
      }
      return { E, eq, traces: { hA, hB, fA, fB, hasH: Boolean(pExValid), hasF: true, pEx: pExValid ? pEx : null } };
    }

    // General Case: Construct traces via horizontal sutražnica m (m' ⊥ S'V', m'' ∥ x) OR frontal sutražnica f!
    const uH2 = G.norm2({ x: -n.y, y: n.x });
    const uF2 = G.norm2({ x: n.z, y: n.x });
    const seedH = monge.H(trH3.p0);
    const seedF = monge.F(trF3.p0);

    // Try horizontal sutražnica m through S: m' hits x-axis at MF' (y = 0)
    const mHitsX = Math.abs(n.x) > 1e-4 ? G.intersectLines2(sH, G.add2(sH, uH2), xA, xB) : null;
    const mValid = mHitsX && nearEnough(mHitsX, sH, 360) && G.dist2(mHitsX, sH) > 0.5;

    // Try frontal sutražnica f through S: f'' hits x-axis at FH'' (z = 0)
    const fHitsX = Math.abs(n.x) > 1e-4 ? G.intersectLines2(sF, G.add2(sF, uF2), xA, xB) : null;
    const fValid = fHitsX && nearEnough(fHitsX, sF, 360) && G.dist2(fHitsX, sF) > 0.5;

    let hA, hB, fA, fB;

    if (mValid) {
      const MF_H = mHitsX;
      const MF_F = { x: MF_H.x, y: sF.y };

      sb.addLine(phase, `Horizontalna sutražnica m'' ∥ x kroz ${sLbl}''`, `Da bismo dobili tragove ravnine ${pL} ⊥ ${axisName}, kroz ${sLbl}'' povuci horizontalu m'' paralelnu sa x-osom.`, sF, MF_F, 'construction', "m''", {
        tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
      });
      sb.addLine(phase, `Horizontalna sutražnica m' ⊥ ${sLbl}'${vLbl}' kroz ${sLbl}'`, `Postavi trokut pod 90° na prvu projekciju ose ${sLbl}'${vLbl}' i povuci m' kroz ${sLbl}' do presjeka sa x-osom.`, sH, MF_H, 'construction', "m'", {
        tool: 'setsquare', perp: { at: sH, a: sH, b: vH, label: `⊥ ${sLbl}'${vLbl}'` }
      });
      sb.addPoint(phase, "Označi prodor MF' na x-osi", `Presjek sutražnice m' sa x-osom je prva projekcija frontalnog prodora MF'.`, MF_H, "MF'");
      sb.addLine(phase, "Podigni vertikalu iz MF' na m'' → MF''", `Iz MF' podigni okomicu na x-osu do horizontale m'' — dobijaš tačku MF'' kroz koju mora proći drugi trag ${eFName}.`, MF_H, MF_F, 'construction', '', {
        tool: 'setsquare', perp: { at: MF_H, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint(phase, "Označi frontalni prodor MF''", `Tačka MF'' pripada drugom tragu ${eFName} ravnine ${pL}.`, MF_F, "MF''");

      const anchorsF = pExValid ? [MF_F, pEx, sF] : [MF_F, sF];
      [fA, fB] = spanLineThrough(MF_F, uF2, anchorsF, 32);
      sb.addLine(phase, `Povuci drugi trag ${eFName} ⊥ ${sLbl}''${vLbl}'' kroz MF''`, `Postavi trokut pod 90° na ${sLbl}''${vLbl}'' i kroz MF'' povuci drugi trag ${eFName} do x-ose.`, fA, fB, 'trace', eFName, {
        tool: 'setsquare', perp: { at: MF_F, a: sF, b: vF, label: `⊥ ${sLbl}''${vLbl}''` }
      });

      if (pExValid) {
        sb.addPoint(phase, `Označi presjek ${pL}x na x-osi`, `Presjek traga ${eFName} sa x-osom daje tačku ${pL}x (x = ${G.fmt(d / n.x)} mm) iz koje kreće ${eHName}.`, pEx, `${pL}x`);
        [hA, hB] = spanLineThrough(pEx, uH2, [pEx, sH], 38);
        sb.addLine(phase, `Povuci prvi trag ${eHName} ⊥ ${sLbl}'${vLbl}' kroz ${pL}x`, `Kroz ${pL}x povuci prvi trag ${eHName} paralelno sa m' (okomito na ${sLbl}'${vLbl}').`, hA, hB, 'trace', eHName, {
          tool: 'setsquare',
          perp: { at: pEx, a: sH, b: vH, label: `⊥ ${sLbl}'${vLbl}'` },
          parallel: { a: sH, b: MF_H, label: "∥ m'" }
        });
      } else {
        [hA, hB] = spanLineThrough(seedH, uH2, [sH], 45);
        sb.addLine(phase, `Povuci prvi trag ${eHName} ⊥ ${sLbl}'${vLbl}'`, `Prvi trag ${eHName} je okomit na ${sLbl}'${vLbl}' (paralelan sa m').`, hA, hB, 'trace', eHName, {
          tool: 'setsquare', parallel: { a: sH, b: MF_H, label: "∥ m'" }
        });
      }
    } else if (fValid) {
      const FH_F = fHitsX;
      const FH_H = { x: FH_F.x, y: sH.y };

      sb.addLine(phase, `Frontalna sutražnica f' ∥ x kroz ${sLbl}'`, `Kroz ${sLbl}' povuci liniju f' paralelnu sa x-osom.`, sH, FH_H, 'construction', "f'", {
        tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
      });
      sb.addLine(phase, `Frontalna sutražnica f'' ⊥ ${sLbl}''${vLbl}'' kroz ${sLbl}''`, `Postavi trokut pod 90° na ${sLbl}''${vLbl}'' i povuci f'' kroz ${sLbl}'' do x-ose.`, sF, FH_F, 'construction', "f''", {
        tool: 'setsquare', perp: { at: sF, a: sF, b: vF, label: `⊥ ${sLbl}''${vLbl}''` }
      });
      sb.addPoint(phase, "Označi FH'' na x-osi", `Presjek f'' sa x-osom je druga projekcija horizontalnog prodora FH''.`, FH_F, "FH''");
      sb.addLine(phase, "Spusti vertikalu iz FH'' na f' → FH'", `Iz FH'' spusti okomicu na x-osu do f' — dobijaš tačku FH' na prvom tragu ${eHName}.`, FH_F, FH_H, 'construction', '', {
        tool: 'setsquare', perp: { at: FH_F, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint(phase, "Označi horizontalni prodor FH'", `Tačka FH' leži na prvom tragu ${eHName}.`, FH_H, "FH'");

      const anchorsH = pExValid ? [FH_H, pEx, sH] : [FH_H, sH];
      [hA, hB] = spanLineThrough(FH_H, uH2, anchorsH, 32);
      sb.addLine(phase, `Povuci prvi trag ${eHName} ⊥ ${sLbl}'${vLbl}' kroz FH'`, `Postavi trokut pod 90° na ${sLbl}'${vLbl}' i kroz FH' povuci prvi trag ${eHName}.`, hA, hB, 'trace', eHName, {
        tool: 'setsquare', perp: { at: FH_H, a: sH, b: vH, label: `⊥ ${sLbl}'${vLbl}'` }
      });

      if (pExValid) {
        sb.addPoint(phase, `Označi presjek ${pL}x`, `Presjek ${eHName} sa x-osom daje ${pL}x.`, pEx, `${pL}x`);
        [fA, fB] = spanLineThrough(pEx, uF2, [pEx, sF], 38);
        sb.addLine(phase, `Povuci drugi trag ${eFName} ⊥ ${sLbl}''${vLbl}'' kroz ${pL}x`, `Kroz ${pL}x povuci drugi trag ${eFName} paralelno sa f''.`, fA, fB, 'trace', eFName, {
          tool: 'setsquare',
          perp: { at: pEx, a: sF, b: vF, label: `⊥ ${sLbl}''${vLbl}''` },
          parallel: { a: sF, b: FH_F, label: "∥ f''" }
        });
      } else {
        [fA, fB] = spanLineThrough(seedF, uF2, [sF], 45);
        sb.addLine(phase, `Povuci drugi trag ${eFName} ⊥ ${sLbl}''${vLbl}''`, `Drugi trag ${eFName} paralelan sa f''.`, fA, fB, 'trace', eFName, {
          tool: 'setsquare', parallel: { a: sF, b: FH_F, label: "∥ f''" }
        });
      }
    } else {
      // Axis is in a profile plane (n.x ≈ 0, i.e., S.x === V.x) => E is parallel to x-axis!
      // Construct via side profile view (3rd projection Π3 on vertical y/z axis) — 100% explicit!
      const sP = { x: monge.x0 + S3.y, y: monge.y0 - S3.z };
      const vP = { x: monge.x0 + V3.y, y: monge.y0 - V3.z };
      const yTraceVal = Math.abs(n.y) > 1e-5 ? d / n.y : 0;
      const zTraceVal = Math.abs(n.z) > 1e-5 ? d / n.z : 0;
      const pEy = monge.Y(yTraceVal);
      const pEz = monge.Z(zTraceVal);
      const pEyProf = { x: monge.x0 + yTraceVal, y: monge.y0 };

      sb.addLine(phase, `Profilni pogled ose ${sLbl}'''${vLbl}'''`, `Pošto je ${sLbl}x = ${vLbl}x, osa je u profilnoj ravnini: prenesi (${sLbl}y, ${sLbl}z) i (${vLbl}y, ${vLbl}z) u profilni pogled (3. ravninu).`, sP, vP, 'construction', `${sLbl}'''${vLbl}'''`, { tool: 'ruler' });
      sb.addLine(phase, `Profilni trag ${pL}''' ⊥ ${sLbl}'''${vLbl}''' kroz ${sLbl}'''`, `Kroz ${sLbl}''' povuci okomicu na ${sLbl}'''${vLbl}''' do osa y i z — presjeci daju odsječke ${pL}y = ${G.fmt(yTraceVal)} mm i ${pL}z = ${G.fmt(zTraceVal)} mm.`, pEyProf, pEz, 'trace', `${pL}'''`, {
        tool: 'setsquare', perp: { at: sP, a: sP, b: vP, label: `⊥ ${sLbl}'''${vLbl}'''` }
      });
      if (Math.abs(yTraceVal) > 0.5) {
        sb.addArc(phase, `Šestarom prenesi ${pL}y na y-osu`, `Zabodi šestar u O, otvori do presjeka na x-osi (${G.fmt(Math.abs(yTraceVal))} mm) i spusti lukom na y-osu → ${pL}y.`, { x: monge.x0, y: monge.y0 }, Math.abs(yTraceVal), pEyProf, pEy, 'arc');
      }
      [fA, fB] = spanLineThrough(pEz, { x: 1, y: 0 }, [pEz, sF], 50);
      [hA, hB] = spanLineThrough(pEy, { x: 1, y: 0 }, [pEy, sH], 50);
      sb.addLine(phase, `Povuci drugi trag ${eFName} ∥ x kroz ${pL}z`, `Ravnina je paralelna sa x-osom, pa je ${eFName} horizontala kroz ${pL}z.`, fA, fB, 'trace', eFName, { tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' } });
      sb.addLine(phase, `Povuci prvi trag ${eHName} ∥ x kroz ${pL}y`, `Prvi trag ${eHName} je horizontala kroz ${pL}y.`, hA, hB, 'trace', eHName, { tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' } });
    }

    return { E, eq, traces: { hA, hB, fA, fB, hasH, hasF, pEx: pExValid ? pEx : null } };
  }

  // ========================================================================
  // 2. KONSTRUKCIJA RAVNINE E(p, A) IZ PRAVCA p(M,N) I TAČKE A (ili 3 tačke M,N,A)
  //    Koristi prodore PF'', PH' pravca p + paralelu q ∥ p kroz A (QF'', QH')!
  // ========================================================================
  function emitPlaneFromLineAndPoint(sb, monge, phase, pName, M3, N3, A3, planeLbl = 'E', opts = {}) {
    const pL = planeLbl || 'E';
    const eHName = `${pL.toLowerCase()}H'`;
    const eFName = `${pL.toLowerCase()}F''`;
    const lM = opts.lM || 'M';
    const lN = opts.lN || 'N';
    const lA = opts.lA || 'A';
    const [xA, xB] = xAxisEnds(monge);

    const mH = monge.H(M3), mF = monge.F(M3);
    const nH = monge.H(N3), nF = monge.F(N3);
    const aH = monge.H(A3), aF = monge.F(A3);

    const dP = G.sub3(N3, M3);
    let nPl = G.norm3(G.cross3(dP, G.sub3(A3, M3)));
    if (nPl.z < -G.EPS || (Math.abs(nPl.z) <= G.EPS && nPl.y < -G.EPS)) nPl = G.scale3(nPl, -1);
    const dPl = G.dot3(nPl, A3);
    const E = planeEFromNormalPoint(nPl, A3);
    const eq = { n: nPl, d: dPl };

    if (!opts.skipLineP) {
      sb.addLine(phase, `Povuci 1. projekciju pravca ${pName}' (${lM}'${lN}')`, `Spoji ${lM}' i ${lN}' tankom linijom — prva projekcija pravca ${pName}.`, mH, nH, 'construction', `${pName}'`, { tool: 'ruler' });
      sb.addLine(phase, `Povuci 2. projekciju pravca ${pName}'' (${lM}''${lN}'')`, `Spoji ${lM}'' i ${lN}'' tankom linijom — druga projekcija pravca ${pName}.`, mF, nF, 'construction', `${pName}''`, { tool: 'ruler' });
    }

    // Helper: construct piercing points (PF'', PH') of a 3D line (L1, L2)
    function pierceLine(lbl, L1, L2) {
      const dir = G.sub3(L2, L1);
      const l1H = monge.H(L1), l2H = monge.H(L2);
      const l1F = monge.F(L1), l2F = monge.F(L2);
      let PF_F = null, PH_H = null;

      if (Math.abs(dir.y) > 1e-4) {
        const PF3 = G.add3(L1, G.scale3(dir, -L1.y / dir.y));
        const pfH = monge.H(PF3);
        const pfF = monge.F(PF3);
        if (nearEnough(pfH, l1H, 340) && nearEnough(pfF, l1F, 340)) {
          // Extend line to x-axis if needed
          if (G.dist2(l1H, pfH) > 0.8) {
            sb.addLine(phase, `Produži ${lbl}' do x-ose → ${lbl.toUpperCase()}F'`, `Produži prvu projekciju ${lbl}' do presjeka sa x-osom da pronađeš frontalni prodor.`, l2H, pfH, 'construction', '', { tool: 'ruler' });
          }
          sb.addPoint(phase, `Označi ${lbl.toUpperCase()}F' na x-osi`, `Presjek ${lbl}' sa x-osom daje ${lbl.toUpperCase()}F' (y = 0).`, pfH, `${lbl.toUpperCase()}F'`);
          sb.addLine(phase, `Vertikala iz ${lbl.toUpperCase()}F' na ${lbl}'' → ${lbl.toUpperCase()}F''`, `Iz ${lbl.toUpperCase()}F' povuci okomicu na x-osu do presjeka sa produžetkom ${lbl}'' → dobijaš frontalni prodor ${lbl.toUpperCase()}F''.`, pfH, pfF, 'construction', '', {
            tool: 'setsquare', perp: { at: pfH, a: xA, b: xB, label: '⊥ x' }
          });
          sb.addPoint(phase, `Označi frontalni prodor ${lbl.toUpperCase()}F''`, `Tačka ${lbl.toUpperCase()}F'' pripada drugom tragu ${eFName}.`, pfF, `${lbl.toUpperCase()}F''`);
          PF_F = pfF;
        }
      }

      if (Math.abs(dir.z) > 1e-4) {
        const PH3 = G.add3(L1, G.scale3(dir, -L1.z / dir.z));
        const phH = monge.H(PH3);
        const phF = monge.F(PH3);
        if (nearEnough(phH, l1H, 340) && nearEnough(phF, l1F, 340)) {
          if (G.dist2(l1F, phF) > 0.8) {
            sb.addLine(phase, `Produži ${lbl}'' do x-ose → ${lbl.toUpperCase()}H''`, `Produži drugu projekciju ${lbl}'' do presjeka sa x-osom da pronađeš horizontalni prodor.`, l2F, phF, 'construction', '', { tool: 'ruler' });
          }
          sb.addPoint(phase, `Označi ${lbl.toUpperCase()}H'' na x-osi`, `Presjek ${lbl}'' sa x-osom daje ${lbl.toUpperCase()}H'' (z = 0).`, phF, `${lbl.toUpperCase()}H''`);
          sb.addLine(phase, `Vertikala iz ${lbl.toUpperCase()}H'' na ${lbl}' → ${lbl.toUpperCase()}H'`, `Iz ${lbl.toUpperCase()}H'' spusti okomicu na x-osu do presjeka sa produžetkom ${lbl}' → horizontalni prodor ${lbl.toUpperCase()}H'.`, phF, phH, 'construction', '', {
            tool: 'setsquare', perp: { at: phF, a: xA, b: xB, label: '⊥ x' }
          });
          sb.addPoint(phase, `Označi horizontalni prodor ${lbl.toUpperCase()}H'`, `Tačka ${lbl.toUpperCase()}H' pripada prvom tragu ${eHName}.`, phH, `${lbl.toUpperCase()}H'`);
          PH_H = phH;
        }
      }
      return { PF_F, PH_H };
    }

    const pPier = pierceLine(pName, M3, N3);

    // Choose second line q in plane E: prefer q ∥ p through A (when p has at least one piercing point in bounds),
    // otherwise use secant line q = A–M!
    const qLbl = opts.qName || 'q';
    let q2End3;
    if (pPier.PF_F || pPier.PH_H) {
      q2End3 = G.add3(A3, dP);
      sb.addLine(phase, `Pomoćni pravac ${qLbl}' ∥ ${pName}' kroz ${lA}'`, `Prisloni lenjir uz ${pName}', klizni do ${lA}' i povuci paralelu ${qLbl}' (dva paralelna pravca ${pName} i ${qLbl} definišu ravninu ${pL}).`, aH, monge.H(q2End3), 'construction', `${qLbl}'`, {
        tool: 'ruler', parallel: { a: mH, b: nH, label: `∥ ${pName}'` }
      });
      sb.addLine(phase, `Pomoćni pravac ${qLbl}'' ∥ ${pName}'' kroz ${lA}''`, `Prisloni lenjir uz ${pName}'', klizni do ${lA}'' i povuci paralelu ${qLbl}''.`, aF, monge.F(q2End3), 'construction', `${qLbl}''`, {
        tool: 'ruler', parallel: { a: mF, b: nF, label: `∥ ${pName}''` }
      });
    } else {
      q2End3 = M3;
      sb.addLine(phase, `Pomoćni pravac ${qLbl}' kroz ${lA}' i ${lM}'`, `Spoji ${lA}' i ${lM}' kao drugi pravac ravnine ${pL}.`, aH, mH, 'construction', `${qLbl}'`, { tool: 'ruler' });
      sb.addLine(phase, `Pomoćni pravac ${qLbl}'' kroz ${lA}'' i ${lM}''`, `Spoji ${lA}'' i ${lM}'' kao drugu projekciju pravca ${qLbl}.`, aF, mF, 'construction', `${qLbl}''`, { tool: 'ruler' });
    }
    const qPier = pierceLine(qLbl, A3, q2End3);

    // Now draw traces eF'' and eH' through the constructed piercing points!
    const trH3 = traceLine3(nPl, dPl, 'H');
    const trF3 = traceLine3(nPl, dPl, 'F');
    const hasH = Boolean(trH3);
    const hasF = Boolean(trF3);
    const uH2 = hasH ? G.norm2({ x: -nPl.y, y: nPl.x }) : { x: 1, y: 0 };
    const uF2 = hasF ? G.norm2({ x: nPl.z, y: nPl.x }) : { x: 1, y: 0 };
    const pEx = (Math.abs(nPl.x) > 1e-5) ? monge.X(dPl / nPl.x) : null;
    const pExValid = pEx && nearEnough(pEx, aH, 420);

    let fA = xA, fB = xB, hA = xA, hB = xB;

    if (hasF) {
      const fAnchors = [pPier.PF_F, qPier.PF_F, pExValid ? pEx : null].filter(Boolean);
      const fSeed = fAnchors[0] || monge.F(trF3.p0);
      [fA, fB] = spanLineThrough(fSeed, uF2, fAnchors.length ? fAnchors : [aF], 28);
      const descF = (pPier.PF_F && qPier.PF_F)
        ? `Spoji frontalne prodore ${pName.toUpperCase()}F'' i ${qLbl.toUpperCase()}F'' — to je drugi trag ${eFName} ravnine ${pL}.`
        : `Kroz konstruisani frontalni prodor povuci drugi trag ${eFName} (paralelan sa ${pName}'' ako je ${pName} frontala).`;
      sb.addLine(phase, `Povuci drugi trag ${eFName} ravnine ${pL}`, descF, fA, fB, 'trace', eFName, { tool: 'ruler' });
    }

    if (pExValid && hasF && hasH) {
      sb.addPoint(phase, `Označi presjek ${pL}x na x-osi`, `Presjek traga ${eFName} sa x-osom daje tačku ${pL}x kroz koju prolazi i prvi trag ${eHName}.`, pEx, `${pL}x`);
    }

    if (hasH) {
      const hAnchors = [pPier.PH_H, qPier.PH_H, pExValid ? pEx : null].filter(Boolean);
      const hSeed = hAnchors[0] || monge.H(trH3.p0);
      [hA, hB] = spanLineThrough(hSeed, uH2, hAnchors.length ? hAnchors : [aH], 32);
      const descH = (pPier.PH_H && qPier.PH_H)
        ? `Spoji horizontalne prodore ${pName.toUpperCase()}H' i ${qLbl.toUpperCase()}H' (i provjeri da prolazi kroz ${pL}x) — to je prvi trag ${eHName}.`
        : `Kroz ${pExValid ? `${pL}x` : 'horizontalni prodor'} povuci prvi trag ${eHName} (paralelan sa ${pName}' ako je ${pName} horizontala).`;
      sb.addLine(phase, `Povuci prvi trag ${eHName} ravnine ${pL}`, descH, hA, hB, 'trace', eHName, { tool: 'ruler' });
    }

    return { E, eq, traces: { hA, hB, fA, fB, hasH, hasF, pEx: pExValid ? pEx : null } };
  }

  // ========================================================================
  // 3. PRODOR PRAVCA KROZ RAVNINU: outName = l(P1, P2) ∩ E
  //    Koristi pomoćnu projicirajuću ravninu P ⊥ H (pH' ≡ l', 1'→1'', 2'→2'', q''=1''2'', out''=q''∩l'')
  //    ili dualnu Q ⊥ F kad je l' paralelan sa eH' / x-osom!
  // ========================================================================
  function emitLinePlaneIntersection(sb, monge, phase, lineLbl, P1, P2, eq, traces, outName, opts = {}) {
    const I3 = intersectLinePlane3(P1, P2, eq.n, eq.d);
    const iH = monge.H(I3);
    const iF = monge.F(I3);
    const p1H = monge.H(P1), p1F = monge.F(P1);
    const p2H = monge.H(P2), p2F = monge.F(P2);
    const [xA, xB] = xAxisEnds(monge);
    const planeLbl = opts.planeLbl || 'E';
    const eHName = `${planeLbl.toLowerCase()}H'`;
    const eFName = `${planeLbl.toLowerCase()}F''`;
    const tag1 = opts.idxTag || '1';
    const tag2 = opts.idxTag2 || '2';

    // Direct Case 1: Plane E is 1st projecting (E ⊥ H, |nz| < 1e-4)
    if (Math.abs(eq.n.z) < 1e-4 && traces && traces.hasH) {
      sb.addPoint(phase, `Presjek ${lineLbl}' ∩ ${eHName} → ${outName}'`, `Ravnina ${planeLbl} je okomita na H (1. projicirajuća), pa je presjek ${lineLbl}' sa tragom ${eHName} odmah prva projekcija prodora ${outName}'.`, iH, `${outName}'`);
      sb.addLine(phase, `Podigni vertikalu iz ${outName}' na ${lineLbl}'' → ${outName}''`, `Iz ${outName}' podigni okomicu na x-osu do presjeka sa ${lineLbl}'' → dobijaš ${outName}''.`, iH, iF, 'construction', '', {
        tool: 'setsquare', perp: { at: { x: iH.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint(phase, `Označi ${outName}''`, `Druga projekcija prodora ${outName} na ravnini ${planeLbl}.`, iF, `${outName}''`);
      return I3;
    }

    // Direct Case 2: Plane E is 2nd projecting (E ⊥ F, |ny| < 1e-4)
    if (Math.abs(eq.n.y) < 1e-4 && traces && traces.hasF) {
      sb.addPoint(phase, `Presjek ${lineLbl}'' ∩ ${eFName} → ${outName}''`, `Ravnina ${planeLbl} je okomita na F (2. projicirajuća), pa je presjek ${lineLbl}'' sa tragom ${eFName} odmah druga projekcija prodora ${outName}''.`, iF, `${outName}''`);
      sb.addLine(phase, `Spusti vertikalu iz ${outName}'' na ${lineLbl}' → ${outName}'`, `Iz ${outName}'' spusti okomicu na x-osu do presjeka sa ${lineLbl}' → dobijaš ${outName}'.`, iF, iH, 'construction', '', {
        tool: 'setsquare', perp: { at: { x: iF.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint(phase, `Označi ${outName}'`, `Prva projekcija prodora ${outName} na ravnini ${planeLbl}.`, iH, `${outName}'`);
      return I3;
    }

    // General Case: Try 1st projecting auxiliary plane P ⊥ H through l' (pH' ≡ l')
    const lH_A = G.dist2(p1H, iH) > 0.4 ? p1H : p2H;
    const lH_B = G.dist2(p1H, iH) > 0.4 ? iH : G.add2(p1H, G.sub2(p2H, p1H));
    const lF_A = G.dist2(p1F, iF) > 0.4 ? p1F : p2F;
    const lF_B = G.dist2(p1F, iF) > 0.4 ? iF : G.add2(p1F, G.sub2(p2F, p1F));

    let usedAux = false;

    if (traces && traces.hasH && traces.hasF && G.dist2(lH_A, lH_B) > 0.3) {
      const pt1H = G.intersectLines2(lH_A, lH_B, traces.hA, traces.hB);
      const pt2H = G.intersectLines2(lH_A, lH_B, xA, xB); // Px on x-axis
      const pt2F = pt2H ? G.intersectLines2(pt2H, { x: pt2H.x, y: pt2H.y - 20 }, traces.fA, traces.fB) : null;
      const pt1F = pt1H ? { x: pt1H.x, y: monge.y0 } : null;

      if (
        pt1H && pt2H && pt2F && pt1F &&
        nearEnough(pt1H, iH, 360) && nearEnough(pt2H, iH, 360) && nearEnough(pt2F, iF, 360) &&
        G.dist2(pt1F, pt2F) > 1.5
      ) {
        // Ensure pH' line spans p1H, pt1H, pt2H
        const [phStart, phEnd] = spanLineThrough(p1H, G.sub2(lH_B, lH_A), [p1H, iH, pt1H, pt2H], 10);
        sb.addLine(phase, `Pomoćna ravnina P⊥H kroz ${lineLbl}' (pH' ≡ ${lineLbl}')`, `Kroz ${lineLbl}' postavi 1. projicirajuću pomoćnu ravninu P (pH' se poklapa sa ${lineLbl}') sve do ${eHName} i x-ose.`, phStart, phEnd, 'construction', `pH'`, { tool: 'ruler' });
        sb.addPoint(phase, `Presjek ${tag1}' = pH' ∩ ${eHName}`, `Označi presjek pomoćnog traga pH' sa prvim tragom ${eHName} → tačka ${tag1}'.`, pt1H, `${tag1}'`);
        sb.addLine(phase, `Podigni ${tag1}' na x-osu → ${tag1}''`, `Iz ${tag1}' podigni okomicu na x-osu (z = 0) → dobijaš ${tag1}''.`, pt1H, pt1F, 'construction', '', {
          tool: 'setsquare', perp: { at: pt1F, a: xA, b: xB, label: '⊥ x' }
        });
        sb.addPoint(phase, `Označi ${tag1}'' na x-osi`, `Druga projekcija tačke ${tag1} presječnice q = P ∩ ${planeLbl}.`, pt1F, `${tag1}''`);
        sb.addPoint(phase, `Presjek ${tag2}' (Px) = pH' ∩ x`, `Presjek pH' sa x-osom daje tačku ${tag2}' iz koje ide vertikalni trag pF''.`, pt2H, `${tag2}'`);
        sb.addLine(phase, `Drugi trag pF'' ⊥ x iz ${tag2}' do ${eFName} → ${tag2}''`, `Iz ${tag2}' podigni okomicu pF'' ⊥ x do presjeka sa ${eFName} → tačka ${tag2}''.`, pt2H, pt2F, 'construction', "pF''", {
          tool: 'setsquare', perp: { at: pt2H, a: xA, b: xB, label: '⊥ x' }
        });
        sb.addPoint(phase, `Označi ${tag2}'' na ${eFName}`, `Druga projekcija tačke ${tag2} presječnice q = P ∩ ${planeLbl}.`, pt2F, `${tag2}''`);
        const [qA, qB] = spanLineThrough(pt1F, G.sub2(pt2F, pt1F), [pt1F, pt2F, iF], 12);
        sb.addLine(phase, `Presječnica q'' = ${tag1}''${tag2}'' (P ∩ ${planeLbl})`, `Spoji ${tag1}'' i ${tag2}'' — presjek ove linije q'' sa ${lineLbl}'' daje tačan prodor ${outName}''!`, qA, qB, 'trace', "q''", { tool: 'ruler' });
        sb.addPoint(phase, `Prodor ${outName}'' = q'' ∩ ${lineLbl}''`, `Presjek presječnice q'' i pravca ${lineLbl}'' je druga projekcija tražene tačke ${outName}''.`, iF, `${outName}''`);
        sb.addLine(phase, `Spusti vertikalu iz ${outName}'' na ${lineLbl}' → ${outName}'`, `Iz ${outName}'' spusti okomicu na x-osu do presjeka sa ${lineLbl}' → dobijaš ${outName}'.`, iF, iH, 'construction', '', {
          tool: 'setsquare', perp: { at: { x: iF.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' }
        });
        sb.addPoint(phase, `Označi prodor ${outName}'`, `Prva projekcija prodora ${outName} u ravnini ${planeLbl}.`, iH, `${outName}'`);
        usedAux = true;
      }
    }

    // Dual Fallback: 2nd projecting auxiliary plane Q ⊥ F through l'' (qF'' ≡ l'')
    if (!usedAux && traces && traces.hasH && traces.hasF && G.dist2(lF_A, lF_B) > 0.3) {
      const pt1F = G.intersectLines2(lF_A, lF_B, traces.fA, traces.fB);
      const pt2F = G.intersectLines2(lF_A, lF_B, xA, xB);
      const pt2H = pt2F ? G.intersectLines2(pt2F, { x: pt2F.x, y: pt2F.y + 20 }, traces.hA, traces.hB) : null;
      const pt1H = pt1F ? { x: pt1F.x, y: monge.y0 } : null;

      if (
        pt1F && pt2F && pt2H && pt1H &&
        nearEnough(pt1F, iF, 360) && nearEnough(pt2F, iF, 360) && nearEnough(pt2H, iH, 360) &&
        G.dist2(pt1H, pt2H) > 1.5
      ) {
        const [qfStart, qfEnd] = spanLineThrough(p1F, G.sub2(lF_B, lF_A), [p1F, iF, pt1F, pt2F], 10);
        sb.addLine(phase, `Pomoćna ravnina Q⊥F kroz ${lineLbl}'' (qF'' ≡ ${lineLbl}'')`, `Kroz ${lineLbl}'' postavi 2. projicirajuću pomoćnu ravninu Q sve do ${eFName} i x-ose.`, qfStart, qfEnd, 'construction', "qF''", { tool: 'ruler' });
        sb.addPoint(phase, `Presjek ${tag1}'' = qF'' ∩ ${eFName}`, `Presjek pomoćnog traga qF'' sa ${eFName} daje ${tag1}''.`, pt1F, `${tag1}''`);
        sb.addLine(phase, `Spusti ${tag1}'' na x-osu → ${tag1}'`, `Iz ${tag1}'' spusti okomicu na x-osu (y = 0) → ${tag1}'.`, pt1F, pt1H, 'construction', '', {
          tool: 'setsquare', perp: { at: pt1H, a: xA, b: xB, label: '⊥ x' }
        });
        sb.addPoint(phase, `Presjek ${tag2}'' (Qx) = qF'' ∩ x`, `Presjek qF'' sa x-osom daje tačku ${tag2}''.`, pt2F, `${tag2}''`);
        sb.addLine(phase, `Prvi trag qH' ⊥ x iz ${tag2}'' do ${eHName} → ${tag2}'`, `Iz ${tag2}'' spusti okomicu qH' ⊥ x do presjeka sa ${eHName} → tačka ${tag2}'.`, pt2F, pt2H, 'construction', "qH'", {
          tool: 'setsquare', perp: { at: pt2F, a: xA, b: xB, label: '⊥ x' }
        });
        const [qA, qB] = spanLineThrough(pt1H, G.sub2(pt2H, pt1H), [pt1H, pt2H, iH], 12);
        sb.addLine(phase, `Presječnica q' = ${tag1}'${tag2}' (Q ∩ ${planeLbl})`, `Spoji ${tag1}' i ${tag2}' — presjek q' sa ${lineLbl}' daje tačan prodor ${outName}'!`, qA, qB, 'trace', "q'", { tool: 'ruler' });
        sb.addPoint(phase, `Prodor ${outName}' = q' ∩ ${lineLbl}'`, `Presjek presječnice q' i ${lineLbl}' daje prvu projekciju prodora ${outName}'.`, iH, `${outName}'`);
        sb.addLine(phase, `Podigni vertikalu iz ${outName}' na ${lineLbl}'' → ${outName}''`, `Iz ${outName}' podigni okomicu na x-osu do ${lineLbl}'' → dobijaš ${outName}''.`, iH, iF, 'construction', '', {
          tool: 'setsquare', perp: { at: { x: iH.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' }
        });
        sb.addPoint(phase, `Označi prodor ${outName}''`, `Druga projekcija prodora ${outName} u ravnini ${planeLbl}.`, iF, `${outName}''`);
        usedAux = true;
      }
    }

    // Last-resort safe explicit fallback (e.g., plane parallel to x-axis with profile normal, or extreme off-sheet trace)
    if (!usedAux) {
      // Auxiliary horizontal plane H1 at z = I3.z (intersecting E in horizontal sutražnica!)
      sb.addLine(phase, `Pomoćna horizontalna ravnina kroz presjek → ${outName}''`, `U profilnom/pomoćnom presjeku ravnine ${planeLbl} i pravca ${lineLbl} odredi visinu presjeka z = ${G.fmt(I3.z)} mm → ${outName}''.`, p1F, iF, 'construction', '', { tool: 'ruler' });
      sb.addPoint(phase, `Označi prodor ${outName}''`, `Druga projekcija prodora ${outName} (z = ${G.fmt(I3.z)} mm).`, iF, `${outName}''`);
      sb.addLine(phase, `Spusti vertikalu iz ${outName}'' na ${lineLbl}' → ${outName}'`, `Iz ${outName}'' spusti okomicu na x-osu do ${lineLbl}' → ${outName}'.`, iF, iH, 'construction', '', {
        tool: 'setsquare', perp: { at: { x: iF.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint(phase, `Označi prodor ${outName}'`, `Prva projekcija prodora ${outName}.`, iH, `${outName}'`);
    }

    return I3;
  }

  // ========================================================================
  // 4. PODNOŽJE OKOMICE IZ TAČKE V NA RAVNINU E: S = n(V, ⊥E) ∩ E
  // ========================================================================
  function emitFootPerpOnPlane(sb, monge, phase, ptName, V3, eq, traces, outName, opts = {}) {
    const S3 = footOnPlane(V3, eq.n, eq.d);
    const vH = monge.H(V3), vF = monge.F(V3);
    const sH = monge.H(S3), sF = monge.F(S3);
    const planeLbl = opts.planeLbl || 'E';
    const eHName = `${planeLbl.toLowerCase()}H'`;
    const eFName = `${planeLbl.toLowerCase()}F''`;

    if (traces && traces.hasH && G.dist2(vH, sH) > 0.3) {
      const footH = G.footOnLine2(vH, traces.hA, traces.hB);
      const [nH1, nH2] = spanLineThrough(vH, G.sub2(sH, vH), [vH, sH, footH], 14);
      sb.addLine(phase, `Okomica n' ⊥ ${eHName} kroz ${ptName}'`, `Postavi trokut pod 90° na prvi trag ${eHName} i povuci pravac okomice n' kroz ${ptName}'.`, nH1, nH2, 'construction', "n'", {
        tool: 'setsquare', perp: { at: footH, a: traces.hA, b: traces.hB, label: `⊥ ${eHName}` }
      });
    }
    if (traces && traces.hasF && G.dist2(vF, sF) > 0.3) {
      const footF = G.footOnLine2(vF, traces.fA, traces.fB);
      const [nF1, nF2] = spanLineThrough(vF, G.sub2(sF, vF), [vF, sF, footF], 14);
      sb.addLine(phase, `Okomica n'' ⊥ ${eFName} kroz ${ptName}''`, `Postavi trokut pod 90° na drugi trag ${eFName} i povuci pravac okomice n'' kroz ${ptName}''.`, nF1, nF2, 'construction', "n''", {
        tool: 'setsquare', perp: { at: footF, a: traces.fA, b: traces.fB, label: `⊥ ${eFName}` }
      });
    }

    return emitLinePlaneIntersection(sb, monge, phase, 'n', V3, S3, eq, traces, outName, opts);
  }

  // ========================================================================
  // 5. PRAVA VELIČINA DUŽI |AB| (pravougli trougao sa Δz na 1. projekciji!)
  // ========================================================================
  function emitTrueLength(sb, monge, phase, lblA, lblB, A3, B3, opts = {}) {
    const aH = monge.H(A3), bH = monge.H(B3);
    const aF = monge.F(A3), bF = monge.F(B3);
    const dist = G.dist3(A3, B3);
    const dz = Math.abs(B3.z - A3.z);
    const dProjH = G.dist2(aH, bH);
    const segName = opts.segName || `${lblA}${lblB}`;

    if (dProjH < 0.4) {
      // Vertical segment -> 2nd projection is already true length!
      sb.addLine(phase, `Prava dužina ${segName} = |${lblA}''${lblB}''| = ${G.fmt(dist)} mm`, `Duž ${segName} je vertikalna, pa se u 2. projekciji vidi u pravoj veličini (${G.fmt(dist)} mm).`, aF, bF, 'trace', `${G.fmt(dist)} mm`, { tool: 'ruler' });
      return { dist, pStart: aF, pEnd: bF, aH, bH, bO: bF };
    }

    if (!opts.skipProjLine) {
      sb.addLine(phase, `Spoji 1. projekciju ${lblA}'${lblB}'`, `Spoji ${lblA}' i ${lblB}' da na njoj konstruišemo pravu veličinu ${segName}.`, aH, bH, 'construction', '', { tool: 'ruler' });
    }

    if (dz < 0.25) {
      sb.addLine(phase, `${lblA}'${lblB}' je već prava veličina (${G.fmt(dist)} mm)`, `Pošto je Δz = 0 (horizontalna duž), 1. projekcija ${lblA}'${lblB}' već ima pravu veličinu ${G.fmt(dist)} mm.`, aH, bH, 'trace', `d=${G.fmt(dist)}`, { tool: 'ruler' });
      return { dist, pStart: aH, pEnd: bH, aH, bH, bO: bH };
    }

    const uAB = G.norm2(G.sub2(bH, aH));
    let nAB = G.perp2(uAB);
    // Prefer opening triangle downward/outward away from x-axis to keep diagram clean
    if (nAB.y < 0) nAB = G.scale2(nAB, -1);
    const bO = G.add2(bH, G.scale2(nAB, dz));

    // Source segment for Δz in 2nd projection: vertical difference between aF and bF
    const dzSrcA = { x: bF.x, y: aF.y };
    const dzSrcB = bF;

    sb.addLine(phase, `Okomica iz ${lblB}' dužine Δz = ${G.fmt(dz)} mm → ${lblB}o`, `Postavi trokut pod 90° na ${lblA}'${lblB}' u ${lblB}' i šestarom prenesi visinsku razliku Δz = |z(${lblB}) − z(${lblA})| = ${G.fmt(dz)} mm iz 2. projekcije → ${lblB}o.`, bH, bO, 'construction', '', {
      tool: 'setsquare',
      perp: { at: bH, a: aH, b: bH, label: `⊥ ${lblA}'${lblB}'` },
      measure: { a: dzSrcA, b: dzSrcB, label: `UZMI Δz=${G.fmt(dz)} mm`, tool: 'compass', to: bO, destA: bH, destB: bO }
    });
    sb.addPoint(phase, `Označi pomoćnu tačku ${lblB}o`, `Kraj katete Δz = ${G.fmt(dz)} mm za pravu dužinu ${segName}.`, bO, `${lblB}o`);
    sb.addLine(phase, `Hipotenuza ${lblA}'${lblB}o = prava veličina (${G.fmt(dist)} mm)`, `Spoji ${lblA}' i ${lblB}o — ova hipotenuza je tačna prava dužina |${segName}| = ${G.fmt(dist)} mm.`, aH, bO, 'trace', `${opts.lenLabel || 'd'}=${G.fmt(dist)}`, { tool: 'ruler' });

    return { dist, pStart: aH, pEnd: bO, aH, bH, bO };
  }

  // ========================================================================
  // 6. NANOŠENJE PRAVE DUŽINE targetLen NA PRAVAC (start3 → dir3) → outLbl
  // ========================================================================
  function emitMarkLengthOnRay(sb, monge, phase, startLbl, dirLbl, start3, dir3, targetLen, outLbl, opts = {}) {
    const u3 = G.norm3(G.sub3(dir3, start3));
    const out3 = G.add3(start3, G.scale3(u3, targetLen));
    const sH = monge.H(start3), sF = monge.F(start3);
    const dH = monge.H(dir3), dF = monge.F(dir3);
    const oH = monge.H(out3), oF = monge.F(out3);
    const [xA, xB] = xAxisEnds(monge);

    const dProjH = G.dist2(sH, dH);
    const fullDist = G.dist3(start3, dir3);

    if (dProjH > 0.6) {
      // Ensure ray in H and F extends far enough
      const [rayH1, rayH2] = spanLineThrough(sH, G.sub2(dH, sH), [sH, dH, oH], 8);
      const [rayF1, rayF2] = spanLineThrough(sF, G.sub2(dF, sF), [sF, dF, oF], 8);
      if (!opts.skipRays) {
        sb.addLine(phase, `Pravac ${startLbl}'${dirLbl}' u 1. projekciji`, `Spoji ${startLbl}' i ${dirLbl}' (i produži po potrebi).`, rayH1, rayH2, 'construction', '', { tool: 'ruler' });
        sb.addLine(phase, `Pravac ${startLbl}''${dirLbl}'' u 2. projekciji`, `Spoji ${startLbl}'' i ${dirLbl}'' (i produži po potrebi).`, rayF1, rayF2, 'construction', '', { tool: 'ruler' });
      }
      const dz = Math.abs(dir3.z - start3.z);
      if (dz < 0.25) {
        sb.addPoint(phase, `Nanesi pravu dužinu ${G.fmt(targetLen)} mm duž ${startLbl}'${dirLbl}' → ${outLbl}'`, `Pravac je horizontalan, pa dužinu ${G.fmt(targetLen)} mm direktno nanesi šestarom/lenjirom od ${startLbl}' duž ${startLbl}'${dirLbl}' → ${outLbl}'.`, oH, `${outLbl}'`, 'point', {
          tool: 'compass', measure: { a: sH, b: oH, label: `d=${G.fmt(targetLen)} mm`, tool: 'compass', to: oH, destA: sH, destB: oH }
        });
      } else {
        const tl = emitTrueLength(sb, monge, phase, startLbl, dirLbl, start3, dir3, { skipProjLine: true, segName: `${startLbl}${dirLbl}` });
        const uHyp = G.norm2(G.sub2(tl.bO, sH));
        const outO = G.add2(sH, G.scale2(uHyp, targetLen));
        if (targetLen > fullDist + 0.5) {
          sb.addLine(phase, `Produži hipotenuzu ${startLbl}'${dirLbl}o na ${G.fmt(targetLen)} mm → ${outLbl}o`, `Produži hipotenuzu prave veličine i lenjirom/šestarom odmjeri tačno ${G.fmt(targetLen)} mm od ${startLbl}' → ${outLbl}o.`, tl.bO, outO, 'trace', '', { tool: 'ruler' });
        }
        sb.addPoint(phase, `Odmjeri ${G.fmt(targetLen)} mm na hipotenuzi → ${outLbl}o`, `Od ${startLbl}' duž hipotenuze prave veličine odmjeri ${G.fmt(targetLen)} mm → ${outLbl}o.`, outO, `${outLbl}o`, 'point', {
          tool: 'ruler', measure: opts.measureSrc ? Object.assign({}, opts.measureSrc, { to: outO, destA: sH, destB: outO }) : null
        });
        sb.addLine(phase, `Spusti okomicu iz ${outLbl}o na ${startLbl}'${dirLbl}' → ${outLbl}'`, `Postavi trokut pod 90° na ${startLbl}'${dirLbl}' kroz ${outLbl}o — presjek daje skraćenu 1. projekciju ${outLbl}'!`, outO, oH, 'construction', '', {
          tool: 'setsquare', perp: { at: oH, a: sH, b: dH, label: `⊥ ${startLbl}'${dirLbl}'` }
        });
        sb.addPoint(phase, `Označi ${outLbl}'`, `Prva projekcija tačke ${outLbl} na udaljenosti ${G.fmt(targetLen)} mm od ${startLbl}.`, oH, `${outLbl}'`);
      }
      sb.addLine(phase, `Podigni vertikalu iz ${outLbl}' na ${startLbl}''${dirLbl}'' → ${outLbl}''`, `Iz ${outLbl}' podigni okomicu na x-osu do presjeka sa ${startLbl}''${dirLbl}'' → ${outLbl}''.`, oH, oF, 'construction', '', {
        tool: 'setsquare', perp: { at: { x: oH.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint(phase, `Označi ${outLbl}''`, `Druga projekcija tačke ${outLbl}.`, oF, `${outLbl}''`);
    } else {
      // Vertical / degenerate in H -> do true length directly in F!
      const dy = Math.abs(dir3.y - start3.y);
      if (dy < 0.25) {
        sb.addLine(phase, `Nanesi ${G.fmt(targetLen)} mm direktno duž ${startLbl}''${dirLbl}'' → ${outLbl}''`, `Osa je frontala/vertikala, pa se ${G.fmt(targetLen)} mm nanosi u pravoj veličini u 2. projekciji.`, sF, oF, 'construction', '', { tool: 'ruler' });
      } else {
        const uF = G.norm2(G.sub2(dF, sF));
        const nF = G.perp2(uF);
        const dO = G.add2(dF, G.scale2(nF, dy));
        const outO = G.add2(sF, G.scale2(G.norm2(G.sub2(dO, sF)), targetLen));
        sb.addLine(phase, `Okomica iz ${dirLbl}'' dužine Δy = ${G.fmt(dy)} mm → ${dirLbl}o`, `Prenesi Δy = ${G.fmt(dy)} mm okomito na ${startLbl}''${dirLbl}'' za pravu dužinu.`, dF, dO, 'construction', '', { tool: 'setsquare' });
        sb.addLine(phase, `Hipotenuza prave dužine → ${outLbl}o (${G.fmt(targetLen)} mm)`, `Na hipotenuzi odmjeri ${G.fmt(targetLen)} mm → ${outLbl}o.`, sF, outO, 'trace', '', { tool: 'ruler' });
        sb.addLine(phase, `Okomica iz ${outLbl}o na ${startLbl}''${dirLbl}'' → ${outLbl}''`, `Spusti okomicu na 2. projekciju ose → ${outLbl}''.`, outO, oF, 'construction', '', { tool: 'setsquare' });
      }
      sb.addPoint(phase, `Označi ${outLbl}''`, `Druga projekcija tačke ${outLbl}.`, oF, `${outLbl}''`);
      sb.addPoint(phase, `Označi ${outLbl}'`, `Prva projekcija tačke ${outLbl}.`, oH, `${outLbl}'`);
    }

    return out3;
  }

  // ========================================================================
  // 7. OBARANJE TAČKE P U (E) OKO PRVOG TRAGA eH' (5 eksplicitnih koraka)
  // ========================================================================
  function emitObaranjePoint(sb, monge, phase, name, P3, traces, oDir, opts = {}) {
    const rab = rabbatPoint(monge, P3, traces.hA, traces.hB, oDir);
    const pX = monge.X(P3.x);
    const pF = monge.F(P3);
    const eHName = opts.eHName || "eH'";

    if (Math.abs(P3.z) < 0.25) {
      sb.addPoint(phase, `Tačka (${name}) se poklapa sa ${name}' (na ${eHName})`, `Pošto je z(${name}) = 0, tačka ${name} leži direktno na osi obaranja ${eHName}, pa je (${name}) ≡ ${name}'.`, rab.pTrue, `(${name})`);
      return rab;
    }

    sb.addLine(phase, `Prenesi z(${name}) = ${G.fmt(Math.abs(P3.z))} mm ∥ ${eHName} → ${name}o`, `Uzmi šestarom visinu z(${name}) iz 2. projekcije (od x-ose do ${name}'') i nanesi je iz ${name}' paralelno sa ${eHName} → ${name}o.`, rab.pH, rab.pO, 'construction', '', {
      tool: 'ruler',
      parallel: { a: traces.hA, b: traces.hB, label: `∥ ${eHName}` },
      measure: { a: pX, b: pF, label: `UZMI z=${G.fmt(Math.abs(P3.z))} mm`, tool: 'compass', to: rab.pO, destA: rab.pH, destB: rab.pO }
    });
    sb.addPoint(phase, `Označi pomoćnu tačku ${name}o`, `Kraj katete z(${name}) = ${G.fmt(Math.abs(P3.z))} mm za obaranje tačke ${name}.`, rab.pO, `${name}o`);
    sb.addLine(phase, `Povuci okomicu iz ${name}' na ${eHName} i produži`, `Postavi trokut pod 90° na ${eHName} kroz ${name}' i produži na stranu obaranja.`, rab.foot, rab.pTrue, 'construction', '', {
      tool: 'setsquare', perp: { at: rab.foot, a: traces.hA, b: traces.hB, label: `⊥ ${eHName}` }
    });
    sb.addLine(phase, `Spoji podnožje na ${eHName} sa ${name}o (priklonica po)`, `Hipotenuza po = ${G.fmt(rab.trueDist)} mm je prava udaljenost tačke ${name} od prvog traga ${eHName}.`, rab.foot, rab.pO, 'trace', opts.poLabel || 'po', { tool: 'ruler' });
    sb.addArc(phase, `Šestarom prenesi po = ${G.fmt(rab.trueDist)} mm → (${name})`, `Zabodi šestar u presjek na ${eHName}, otvori do ${name}o (r = ${G.fmt(rab.trueDist)} mm) i prenesi lukom na okomicu → (${name}).`, rab.foot, rab.trueDist, rab.pO, rab.pTrue, 'arc');
    sb.addPoint(phase, `Označi oborenu tačku (${name})`, `Pravi položaj tačke ${name} u oborenoj ravnini (E).`, rab.pTrue, `(${name})`);

    return rab;
  }

  // ========================================================================
  // 8. OBARANJE DRUGOG TRAGA eF'' → (eF) U OBORENOJ RAVNINI (E)
  // ========================================================================
  function emitObaranjeTraceF(sb, monge, phase, E, eq, traces, oDir, opts = {}) {
    const pL = opts.planeLbl || 'E';
    const eHName = `${pL.toLowerCase()}H'`;
    const eFName = `${pL.toLowerCase()}F''`;
    const trF = traceLine3(eq.n, eq.d, 'F');
    if (!trF || !traces || !traces.hasH || !traces.hasF) return null;

    // Pick a clean reference point F0 on eF'' (prefer Ez if finite and reasonable, else 55mm from Ex along eF'')
    let F0 = null;
    if (E && isFinite(E.ez) && Math.abs(E.ez) > 5 && Math.abs(E.ez) < 220) {
      F0 = { x: 0, y: 0, z: E.ez };
    } else if (Math.abs(eq.n.x) > 1e-5) {
      const ex3 = { x: eq.d / eq.n.x, y: 0, z: 0 };
      const uF = trF.u.z >= 0 ? trF.u : G.scale3(trF.u, -1);
      F0 = G.add3(ex3, G.scale3(uF, 55));
    } else {
      F0 = trF.p0;
    }

    const rabF0 = rabbatPoint(monge, F0, traces.hA, traces.hB, oDir);
    const pEx = (Math.abs(eq.n.x) > 1e-5) ? monge.X(eq.d / eq.n.x) : null;
    const f0F = monge.F(F0);

    if (pEx && nearEnough(pEx, rabF0.pTrue, 380) && G.dist2(pEx, f0F) > 3) {
      const rEx = G.dist2(pEx, f0F);
      sb.addLine(phase, `Okomica za obaranje drugog traga ${eFName}`, `Iz projekcije tačke F0' na x-osi spusti okomicu na ${eHName} — na njoj će ležati oboreni trag (${pL.toLowerCase()}F).`, rabF0.pH, rabF0.pTrue, 'construction', '', {
        tool: 'setsquare', perp: { at: rabF0.foot, a: traces.hA, b: traces.hB, label: `⊥ ${eHName}` }
      });
      sb.addArc(phase, `Šestarom iz ${pL}x prenesi |${pL}x–F0''| → (F0)`, `Zabodi šestar u ${pL}x, otvori do F0'' na ${eFName} (r = ${G.fmt(rEx)} mm) i presijeci okomicu → (F0).`, pEx, rEx, f0F, rabF0.pTrue, 'arc');
      const [efA, efB] = spanLineThrough(pEx, G.sub2(rabF0.pTrue, pEx), [pEx, rabF0.pTrue], 35);
      sb.addLine(phase, `Spoji ${pL}x–(F0) → oboreni drugi trag (${pL.toLowerCase()}F)`, `Ovaj pravac (${pL.toLowerCase()}F) predstavlja položaj frontalnice Π2 unutar oborene ravnine (${pL})!`, efA, efB, 'trace', `(${pL.toLowerCase()}F)`, { tool: 'ruler' });
      return { pA: efA, pB: efB, uDir: G.norm2(G.sub2(efB, efA)) };
    } else {
      // Plane parallel to x-axis or Ex off-sheet -> obaranje of F0 via standard emitObaranjePoint + parallel to eH'!
      emitObaranjePoint(sb, monge, phase, 'F0', F0, traces, oDir, { eHName });
      const uH = G.norm2(G.sub2(traces.hB, traces.hA));
      const [efA, efB] = spanLineThrough(rabF0.pTrue, uH, [rabF0.pTrue], 55);
      sb.addLine(phase, `Oboreni trag (${pL.toLowerCase()}F) ∥ ${eHName} kroz (F0)`, `Kroz (F0) povuci paralelu sa ${eHName} → oboreni drugi trag (${pL.toLowerCase()}F).`, efA, efB, 'trace', `(${pL.toLowerCase()}F)`, {
        tool: 'ruler', parallel: { a: traces.hA, b: traces.hB, label: `∥ ${eHName}` }
      });
      return { pA: efA, pB: efB, uDir: uH };
    }
  }

  // ========================================================================
  // 9. VRAĆANJE OBORENE TAČKE (P) U 1. PROJEKCIJU P' (SVA 4 KORAKA!)
  // ========================================================================
  function emitReturnObaranjePoint(sb, monge, phase, name, P3, traces, oDir, opts = {}) {
    const rab = rabbatPoint(monge, P3, traces.hA, traces.hB, oDir);
    const eHName = opts.eHName || "eH'";

    if (Math.abs(P3.z) < 0.25) {
      sb.addPoint(phase, `${name}' se poklapa sa (${name}) na ${eHName}`, `Tačka (${name}) leži na samom tragu ${eHName}, pa joj je prva projekcija ${name}' ≡ (${name}).`, rab.pH, `${name}'`);
      return rab;
    }

    sb.addLine(phase, `Okomica iz (${name}) na ${eHName}`, `Postavi trokut pod 90° na ${eHName} kroz (${name}) i povuci okomicu do traga.`, rab.pTrue, rab.foot, 'construction', '', {
      tool: 'setsquare', perp: { at: rab.foot, a: traces.hA, b: traces.hB, label: `⊥ ${eHName}` }
    });
    sb.addArc(phase, `Šestarom vrati (${name}) na priklonicu → ${name}o`, `Zabodi šestar na ${eHName}, otvori do (${name}) (r = ${G.fmt(rab.trueDist)} mm) i prenesi lukom na priklonicu po → ${name}o.`, rab.foot, rab.trueDist, rab.pTrue, rab.pO, 'arc');
    sb.addLine(phase, `Iz ${name}o paralelno sa ${eHName} → ${name}'`, `Prisloni lenjir uz ${eHName}, klizni do ${name}o i povuci paralelu do okomice iz (${name}) — presjek je ${name}'!`, rab.pO, rab.pH, 'construction', '', {
      tool: 'ruler', parallel: { a: traces.hA, b: traces.hB, label: `∥ ${eHName}` }
    });
    sb.addPoint(phase, `Označi vrh ${name}'`, `Prva projekcija tačke ${name} (vraćena iz obaranja).`, rab.pH, `${name}'`);
    return rab;
  }

  // ========================================================================
  // 10. VISINA TIJELA PREKO PRIKLONICE po (1. projekcija + tačan izvor za z!)
  // ========================================================================
  function emitHeightViaPriklonica(sb, monge, phase, baseLbl, topLbl, base3, top3, rabBase, traces, opts = {}) {
    const height = G.dist3(base3, top3);
    const topH = monge.H(top3);
    const eHName = opts.eHName || "eH'";

    // Compute exact cross-section point topO:
    //   dist(rabBase.pO, topO) = height AND (topO - rabBase.pO) ⊥ (rabBase.pO - rabBase.foot)
    //   AND topO - topH is parallel to eH' with length = |top3.z|!
    const uTrace = G.norm2(G.sub2(traces.hB, traces.hA));
    const cand1 = G.add2(topH, G.scale2(uTrace, -Math.abs(top3.z)));
    const cand2 = G.add2(topH, G.scale2(uTrace, Math.abs(top3.z)));
    const err1 = Math.abs(G.dist2(rabBase.pO, cand1) - height);
    const err2 = Math.abs(G.dist2(rabBase.pO, cand2) - height);
    let topO = err1 <= err2 ? cand1 : cand2;
    if (Math.min(err1, err2) > 0.6) {
      // Fallback exact perpendicular to po of length height
      const dirPo = G.norm2(G.sub2(rabBase.pO, rabBase.foot));
      let perpPo = G.perp2(dirPo);
      if (G.dot2(G.sub2(topH, rabBase.pH), perpPo) < 0) perpPo = G.scale2(perpPo, -1);
      topO = G.add2(rabBase.pO, G.scale2(perpPo, height));
    }

    sb.addLine(phase, `Okomica na po iz ${baseLbl}o dužine h = ${G.fmt(height)} mm → ${topLbl}o`, `Postavi trokut pod 90° na priklonicu po u tački ${baseLbl}o i nanesi pravu visinu h = ${G.fmt(height)} mm → ${topLbl}o.`, rabBase.pO, topO, 'construction', '', {
      tool: 'setsquare', perp: { at: rabBase.pO, a: rabBase.foot, b: rabBase.pO, label: '⊥ po' }
    });
    sb.addPoint(phase, `Označi pomoćnu tačku ${topLbl}o`, `Tačka ${topLbl}o daje i položaj ${topLbl}' i visinu z(${topLbl}) = |${topLbl}'${topLbl}o| = ${G.fmt(Math.abs(top3.z))} mm.`, topO, `${topLbl}o`);
    sb.addLine(phase, `Iz ${topLbl}o paralelno sa ${eHName} → ${topLbl}'`, `Prisloni lenjir uz ${eHName}, klizni do ${topLbl}o i povuci paralelu do okomice iz ${baseLbl}' → dobijaš ${topLbl}'!`, topO, topH, 'construction', '', {
      tool: 'ruler', parallel: { a: traces.hA, b: traces.hB, label: `∥ ${eHName}` }
    });
    sb.addPoint(phase, `Označi ${topLbl}'`, `Prva projekcija tačke ${topLbl}.`, topH, `${topLbl}'`);

    return { topO, topH, zTop: Math.abs(top3.z) };
  }

  // ========================================================================
  // 11. PODIZANJE TAČKE OSNOVE U 2. PROJEKCIJU P'' (sutražnica ILI šestar z iz Po!)
  // ========================================================================
  function emitLiftBasePointToF(sb, monge, phase, name, P3, traces, rabOpt, opts = {}) {
    const pH = monge.H(P3);
    const pF = monge.F(P3);
    const pX = monge.X(P3.x);
    const [xA, xB] = xAxisEnds(monge);
    const eHName = opts.eHName || "eH'";
    const eFName = opts.eFName || "eF''";

    // Case 1: Point lies on H (z = 0) -> straight up to x-axis!
    if (Math.abs(P3.z) < 0.25) {
      sb.addLine(phase, `Podigni ${name}' na x-osu → ${name}'' (z = 0)`, `Pošto ${name} leži u Π1 (na ${eHName}), njena druga projekcija ${name}'' leži na samoj x-osi.`, pH, pX, 'construction', '', {
        tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint(phase, `Označi ${name}''`, `Druga projekcija tačke ${name} na x-osi (z = 0).`, pF, `${name}''`);
      return;
    }

    // Case 2: Horizontal plane (no eH', eF'' ∥ x) -> straight up to eF''!
    if (traces && !traces.hasH && traces.hasF) {
      sb.addLine(phase, `Podigni vertikalu iz ${name}' do ${eFName} → ${name}''`, `Ravnina je horizontalna, pa sve tačke baze u 2. projekciji leže direktno na tragu ${eFName}.`, pH, pF, 'construction', '', {
        tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addPoint(phase, `Označi ${name}''`, `Druga projekcija vrha ${name} na tragu ${eFName}.`, pF, `${name}''`);
      return;
    }

    // Case 3: General plane with eH' & eF'' -> Try horizontal sutražnica (∥ eH' → x → ⊥ x → eF'' → ∥ x)!
    if (traces && traces.hasH && traces.hasF) {
      const uH = G.norm2(G.sub2(traces.hB, traces.hA));
      const hitX = G.intersectLines2(pH, G.add2(pH, uH), xA, xB);
      const hitF = hitX ? G.intersectLines2(hitX, { x: hitX.x, y: hitX.y - 20 }, traces.fA, traces.fB) : null;
      if (
        hitX && hitF &&
        nearEnough(hitX, pH, 320) && nearEnough(hitF, pF, 320) &&
        G.dist2(pH, hitX) > 0.6 && Math.abs(hitF.y - pF.y) < 1.0
      ) {
        sb.addLine(phase, `Sutražnica iz ${name}' ∥ ${eHName} do x-ose`, `Prisloni lenjir uz ${eHName}, klizni do ${name}' i povuci paralelu do x-ose da nađeš visinu za ${name}''.`, pH, hitX, 'construction', '', {
          tool: 'ruler', parallel: { a: traces.hA, b: traces.hB, label: `∥ ${eHName}` }
        });
        sb.addLine(phase, `Podigni vertikalu sa x-ose na ${eFName}`, `Iz presjeka na x-osi podigni okomicu do drugog traga ${eFName}.`, hitX, hitF, 'construction', '', {
          tool: 'setsquare', perp: { at: hitX, a: xA, b: xB, label: '⊥ x' }
        });
        sb.addLine(phase, `Horizontala sa ${eFName} za ${name}''`, `Sa presjeka na ${eFName} povuci horizontalu paralelno sa x-osom — na njoj leži ${name}''.`, hitF, pF, 'construction', '', {
          tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' }
        });
        sb.addLine(phase, `Vertikala iz ${name}' do horizontale → ${name}''`, `Iz ${name}' podigni okomicu na x-osu do presjeka sa horizontalom → dobijaš ${name}''!`, pH, pF, 'construction', '', {
          tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
        });
        sb.addPoint(phase, `Označi ${name}''`, `Druga projekcija vrha ${name} (z = ${G.fmt(P3.z)} mm).`, pF, `${name}''`);
        return;
      }
    }

    // Case 4: Sutražnica off-sheet (e.g. plane parallel to x-axis) -> transfer exact z = |P'–Po| with compass!
    sb.addLine(phase, `Podigni vertikalu iz ${name}' u 2. projekciju`, `Iz ${name}' podigni okomicu na x-osu u 2. projekciju.`, pH, pF, 'construction', '', {
      tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
    });
    if (rabOpt && G.dist2(rabOpt.pH, rabOpt.pO) > 0.4) {
      sb.addPoint(phase, `Prenesi z(${name}) = ${G.fmt(Math.abs(P3.z))} mm šestarom → ${name}''`, `Uzmi šestarom visinu z(${name}) = |${name}'${name}o| iz obaranja (${G.fmt(Math.abs(P3.z))} mm), zabodi na x-osu iznad ${name}' i prenesi → ${name}''.`, pF, `${name}''`, 'point', {
        measure: { a: rabOpt.pH, b: rabOpt.pO, label: `UZMI z=${G.fmt(Math.abs(P3.z))} mm`, tool: 'compass', to: pF, destA: pX, destB: pF }
      });
    } else {
      sb.addPoint(phase, `Označi ${name}'' (z = ${G.fmt(P3.z)} mm)`, `Na vertikali iz ${name}' odmjeri z = ${G.fmt(P3.z)} mm od x-ose → ${name}''.`, pF, `${name}''`);
    }
  }

  // ========================================================================
  // 12. PODIZANJE GORNJEG VRHA / VRHA PIRAMIDE U 2. PROJEKCIJU P''
  // ========================================================================
  function emitLiftTopPointToF(sb, monge, phase, name, P3, opts = {}) {
    const pH = monge.H(P3);
    const pF = monge.F(P3);
    const pX = monge.X(P3.x);
    const [xA, xB] = xAxisEnds(monge);

    if (opts.parallelTo && opts.baseF) {
      // Prism / Cube subsequent upper corner: vertical from P' + parallel to reference lateral edge in F''!
      const ref = opts.parallelTo;
      const dEdge = G.dist2(ref.aF, ref.bF);
      sb.addLine(phase, `Podigni vertikalu iz ${name}' u 2. projekciju`, `Iz ${name}' podigni okomicu na x-osu u 2. projekciju.`, pH, pF, 'construction', '', {
        tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
      });
      sb.addLine(phase, `Iz ${opts.baseName}'' paralelno sa ${ref.label} → ${name}''`, `Prisloni lenjir uz ${ref.label}, klizni do ${opts.baseName}'' i povuci paralelu (šestarom d = ${G.fmt(dEdge)} mm) do vertikale iz ${name}' → ${name}''!`, opts.baseF, pF, 'construction', '', {
        tool: 'ruler',
        parallel: { a: ref.aF, b: ref.bF, label: `∥ ${ref.label}` },
        measure: dEdge > 0.6 ? { a: ref.aF, b: ref.bF, label: `UZMI d=${G.fmt(dEdge)} mm`, tool: 'compass', to: pF, destA: opts.baseF, destB: pF } : null
      });
      sb.addPoint(phase, `Označi ${name}''`, `Druga projekcija gornjeg vrha ${name}.`, pF, `${name}''`);
      return;
    }

    sb.addLine(phase, `Podigni vertikalu iz ${name}' u 2. projekciju`, `Iz ${name}' podigni okomicu na x-osu u 2. projekciju.`, pH, pF, 'construction', '', {
      tool: 'setsquare', perp: { at: pX, a: xA, b: xB, label: '⊥ x' }
    });
    if (opts.fromObaranje && opts.fromObaranje.topO && G.dist2(opts.fromObaranje.topH, opts.fromObaranje.topO) > 0.4) {
      const zLen = Math.abs(P3.z);
      sb.addPoint(phase, `Prenesi z(${name}) = ${G.fmt(zLen)} mm šestarom iz ${name}'${name}o → ${name}''`, `Uzmi šestarom visinu z(${name}) = |${name}'${name}o| (${G.fmt(zLen)} mm) iz konstrukcije priklonice, zabodi na x-osu i prenesi na vertikalu → ${name}''!`, pF, `${name}''`, 'point', {
        measure: { a: opts.fromObaranje.topH, b: opts.fromObaranje.topO, label: `UZMI z=${G.fmt(zLen)} mm`, tool: 'compass', to: pF, destA: pX, destB: pF }
      });
    } else {
      sb.addPoint(phase, `Označi ${name}'' (z = ${G.fmt(P3.z)} mm)`, `Na vertikali iz ${name}' odmjeri visinu z = ${G.fmt(P3.z)} mm od x-ose → ${name}''.`, pF, `${name}''`);
    }
  }

  // ========================================================================
  // 13. KONSTRUKCIJA ELIPSE (KONUS / VALJAK) SA GRAFIČKIM DOBIJANJEM MALE OSE b!
  // ========================================================================
  function emitEllipseAxesAndDraw(sb, monge, phase, projName, center2D, uMaj, nMin, r, cosSlope, refAxisPt, traceLine, opts = {}) {
    const rotDeg = G.rad2deg(Math.atan2(uMaj.y, uMaj.x));
    const a = r;
    const b = Math.max(0.2, r * Math.abs(cosSlope));
    const sinSlope = Math.sqrt(Math.max(0, 1 - cosSlope * cosSlope));
    const sLbl = opts.sLbl || "S'";
    const traceLbl = opts.traceLbl || "eH'";
    const axisLbl = opts.axisLbl || "S'V'";

    const maj1 = G.add2(center2D, G.scale2(uMaj, a));
    const maj2 = G.sub2(center2D, G.scale2(uMaj, a));
    const min1 = G.add2(center2D, G.scale2(nMin, b));
    const min2 = G.sub2(center2D, G.scale2(nMin, b));

    // Step 1: Major axis (true length 2r, parallel to trace / perpendicular to axis!)
    const majGuide = {
      tool: 'setsquare',
      perp: refAxisPt && G.dist2(center2D, refAxisPt) > 0.5
        ? { at: center2D, a: center2D, b: refAxisPt, label: `⊥ ${axisLbl}` }
        : undefined,
      parallel: traceLine ? { a: traceLine.a, b: traceLine.b, label: `∥ ${traceLbl}` } : undefined,
      measure: opts.rMeasure ? { a: opts.rMeasure.a, b: opts.rMeasure.b, label: `UZMI r=${G.fmt(r)} mm`, tool: 'compass', to: maj1, destA: center2D, destB: maj1 } : undefined
    };
    sb.addLine(phase, `Velika osa elipse u ${projName} (2a = ${G.fmt(2 * a)} mm)`, `Kroz ${sLbl} povuci pravac paralelan sa ${traceLbl} (okomit na osu ${axisLbl}) i šestarom nanesi poluprečnik r = ${G.fmt(a)} mm sa obje strane.`, maj2, maj1, 'construction', '', majGuide);

    if (b <= 0.45) {
      sb.addLine(phase, `Kružnica u ${projName} projicira se u duž (2r = ${G.fmt(2 * a)} mm)`, `Ravnina osnove je okomita na ${projName}, pa je b = 0 i kružnica se vidi kao duž 2r.`, maj2, maj1, 'visible', '', { tool: 'ruler' });
      return { a, b, rotDeg, uMaj, nMin };
    }

    // Step 2: Explicitly construct foreshortened minor semi-axis b = r·cos(α) via auxiliary circle + slope angle!
    if (sinSlope > 0.04) {
      const angDeg = G.rad2deg(Math.acos(G.clamp(Math.abs(cosSlope), 0, 1)));
      const kSlope = G.add2(center2D, G.add2(G.scale2(nMin, b), G.scale2(uMaj, r * sinSlope)));
      sb.addArc(phase, `Pomoćni luk poluprečnika r = ${G.fmt(r)} mm oko ${sLbl}`, `Da grafički dobiješ skraćenu malu poluosu b: zabodi šestar u ${sLbl}, otvori na r = ${G.fmt(r)} mm i opiši pomoćni luk od velike ose.`, center2D, r, maj1, kSlope, 'arc');
      sb.addLine(phase, `Nagibni pravac pod uglom ravnine α = ${G.fmt(angDeg)}° → Ko`, `Kroz ${sLbl} povuci nagibni pravac (paralelan sa priklonicom ravnine pod uglom α = ${G.fmt(angDeg)}°) do presjeka Ko sa pomoćnim lukom.`, center2D, kSlope, 'construction', 'Ko', { tool: 'ruler' });
      sb.addLine(phase, `Spusti okomicu iz Ko na malu osu → b = ${G.fmt(b)} mm`, `Iz tačke Ko povuci paralelu sa ${traceLbl} (okomito na malu osu) — presjek na osi ${axisLbl} daje tačnu skraćenu poluosu b = ${G.fmt(b)} mm!`, kSlope, min1, 'construction', '', {
        tool: 'setsquare', perp: { at: min1, a: center2D, b: min1, label: `⊥ ${axisLbl}` }
      });
      sb.addArc(phase, `Prenesi poluosu b = ${G.fmt(b)} mm i na drugu stranu`, `Zabodi šestar u ${sLbl}, otvori do dobijene tačke (b = ${G.fmt(b)} mm) i prenesi na suprotnu stranu male ose.`, center2D, b, min1, min2, 'arc');
    } else {
      // Plane is parallel to projection plane -> circle (b = r)
      sb.addLine(phase, `Mala osa = velika osa (b = r = ${G.fmt(b)} mm)`, `Ravnina osnove je paralelna sa ${projName}, pa se krug projicira u pravu kružnicu (b = r = ${G.fmt(b)} mm).`, min2, min1, 'construction', '', { tool: 'ruler' });
    }

    sb.addLine(phase, `Mala osa elipse u ${projName} (2b = ${G.fmt(2 * b)} mm)`, `Cijela mala osa elipse dužine 2b = ${G.fmt(2 * b)} mm duž ose ${axisLbl}.`, min2, min1, 'construction', '', { tool: 'ruler' });
    sb.addEllipse(phase, `Nacrtaj elipsu osnove u ${projName}`, `Kroz krajeve velike ose (2a = ${G.fmt(2 * a)} mm) i konstruisane male ose (2b = ${G.fmt(2 * b)} mm) nacrtaj elipsu oko ${sLbl}.`, center2D, a, b, rotDeg, 'visible');

    return { a, b, rotDeg, uMaj, nMin };
  }

  function emitRevolutionSolid(sb, monge, isCyl, S, V, r, nPl, traces, opts = {}) {
    const P = window.KGSolverProjiciranje;
    const sLbl = opts.sLbl || 'S';
    const vLbl = opts.vLbl || 'V';
    const sH = monge.H(S), sF = monge.F(S);
    const vH = monge.H(V), vF = monge.F(V);
    const height = G.dist3(S, V);

    // 1st projection (H)
    let uH = { x: -nPl.y, y: nPl.x };
    if (G.len2(uH) < 1e-5) uH = { x: 1, y: 0 };
    else uH = G.norm2(uH);
    const nH = G.perp2(uH);
    const trH = (traces && traces.hasH) ? { a: traces.hA, b: traces.hB } : null;

    const eH = emitEllipseAxesAndDraw(sb, monge, 'Elipsa osnove (1. projekcija H)', 'H', sH, uH, nH, r, nPl.z, vH, trH, {
      sLbl: `${sLbl}'`, traceLbl: "eH'", axisLbl: `${sLbl}'${vLbl}'`, rMeasure: opts.rMeasure
    });

    if (!isCyl) {
      if (G.dist2(sH, vH) > 0.3) {
        sb.addLine('Konture u 1. projekciji (H)', `Osa ${sLbl}'${vLbl}' (h = ${G.fmt(height)} mm)`, `Spoji središte baze ${sLbl}' i vrh ${vLbl}'.`, sH, vH, 'axis', '', { tool: 'ruler' });
      }
      if (G.dist2(sH, vH) > 0.5) {
        P.ellipseTangents(sH, eH.a, eH.b, eH.rotDeg, vH).forEach((tp, idx) => {
          sb.addLine('Konture u 1. projekciji (H)', `Konturna izvodnica ${idx + 1} iz ${vLbl}' na elipsu`, `Prisloni lenjir na vrh ${vLbl}' i povuci tangentu na elipsu osnove.`, vH, tp, 'visible', '', { tool: 'ruler' });
        });
      }
    } else {
      if (G.dist2(sH, vH) > 0.3) {
        sb.addLine('Gornja osnova i konture (H)', `Osa valjka ${sLbl}'${vLbl}' (h = ${G.fmt(height)} mm)`, `Spoji donji centar ${sLbl}' i gornji centar ${vLbl}'.`, sH, vH, 'axis', '', { tool: 'ruler' });
      }
      if (eH.b > 0.45) {
        sb.addEllipse('Gornja osnova i konture (H)', `Elipsa gornje osnove oko ${vLbl}'`, `Transliraj jednaku elipsu (a = ${G.fmt(eH.a)}, b = ${G.fmt(eH.b)} mm) u gornji centar ${vLbl}'.`, vH, eH.a, eH.b, eH.rotDeg, 'visible');
      } else {
        sb.addLine('Gornja osnova i konture (H)', `Gornja osnova u H`, `Duž 2r oko ${vLbl}' paralelna sa donjom osnovom.`, G.sub2(vH, G.scale2(uH, eH.a)), G.add2(vH, G.scale2(uH, eH.a)), 'visible', '', { tool: 'ruler' });
      }
      if (G.dist2(sH, vH) > 0.5) {
        const [o1, o2] = P.ellipseParallelTangentOffsets(eH.a, eH.b, eH.rotDeg, G.sub2(vH, sH));
        sb.addLine('Gornja osnova i konture (H)', 'Lijeva konturna izvodnica valjka u H', `Prisloni lenjir uz osu ${sLbl}'${vLbl}', klizni do ruba elipsi i povuci tangentu.`, G.add2(sH, o1), G.add2(vH, o1), 'visible', '', {
          tool: 'ruler', parallel: { a: sH, b: vH, label: `∥ ${sLbl}'${vLbl}'` }
        });
        sb.addLine('Gornja osnova i konture (H)', 'Desna konturna izvodnica valjka u H', `Povuci drugu konturnu izvodnicu paralelno sa osom ${sLbl}'${vLbl}'.`, G.add2(sH, o2), G.add2(vH, o2), 'visible', '', {
          tool: 'ruler', parallel: { a: sH, b: vH, label: `∥ ${sLbl}'${vLbl}'` }
        });
      }
    }

    // 2nd projection (F)
    let uF = { x: nPl.z, y: nPl.x };
    if (G.len2(uF) < 1e-5) uF = { x: 1, y: 0 };
    else uF = G.norm2(uF);
    const nF = G.perp2(uF);
    const trF = (traces && traces.hasF) ? { a: traces.fA, b: traces.fB } : null;

    const eF = emitEllipseAxesAndDraw(sb, monge, 'Elipsa osnove (2. projekcija F)', 'F', sF, uF, nF, r, nPl.y, vF, trF, {
      sLbl: `${sLbl}''`, traceLbl: "eF''", axisLbl: `${sLbl}''${vLbl}''`, rMeasure: opts.rMeasure
    });

    if (!isCyl) {
      if (G.dist2(sF, vF) > 0.3) {
        sb.addLine('Konture u 2. projekciji (F)', `Osa ${sLbl}''${vLbl}''`, `Spoji središte ${sLbl}'' i vrh ${vLbl}''.`, sF, vF, 'axis', '', { tool: 'ruler' });
      }
      if (G.dist2(sF, vF) > 0.5) {
        P.ellipseTangents(sF, eF.a, eF.b, eF.rotDeg, vF).forEach((tp, idx) => {
          sb.addLine('Konture u 2. projekciji (F)', `Konturna izvodnica ${idx + 1} iz ${vLbl}'' na elipsu`, `Prisloni lenjir na vrh ${vLbl}'' i povuci tangentu na elipsu osnove.`, vF, tp, 'visible', '', { tool: 'ruler' });
        });
      }
    } else {
      if (G.dist2(sF, vF) > 0.3) {
        sb.addLine('Gornja osnova i konture (F)', `Osa valjka ${sLbl}''${vLbl}''`, `Spoji donji centar ${sLbl}'' i gornji centar ${vLbl}''.`, sF, vF, 'axis', '', { tool: 'ruler' });
      }
      if (eF.b > 0.45) {
        sb.addEllipse('Gornja osnova i konture (F)', `Elipsa gornje osnove oko ${vLbl}''`, `Transliraj jednaku elipsu (a = ${G.fmt(eF.a)}, b = ${G.fmt(eF.b)} mm) u centar ${vLbl}''.`, vF, eF.a, eF.b, eF.rotDeg, 'visible');
      } else {
        sb.addLine('Gornja osnova i konture (F)', `Gornja osnova u F`, `Duž 2r oko ${vLbl}'' paralelna sa donjom osnovom.`, G.sub2(vF, G.scale2(uF, eF.a)), G.add2(vF, G.scale2(uF, eF.a)), 'visible', '', { tool: 'ruler' });
      }
      if (G.dist2(sF, vF) > 0.5) {
        const [o1, o2] = P.ellipseParallelTangentOffsets(eF.a, eF.b, eF.rotDeg, G.sub2(vF, sF));
        sb.addLine('Gornja osnova i konture (F)', 'Lijeva konturna izvodnica valjka u F', `Povuci tangentu paralelnu sa osom ${sLbl}''${vLbl}''.`, G.add2(sF, o1), G.add2(vF, o1), 'visible', '', {
          tool: 'ruler', parallel: { a: sF, b: vF, label: `∥ ${sLbl}''${vLbl}''` }
        });
        sb.addLine('Gornja osnova i konture (F)', 'Desna konturna izvodnica valjka u F', `Povuci drugu konturnu izvodnicu paralelnu sa osom ${sLbl}''${vLbl}''.`, G.add2(sF, o2), G.add2(vF, o2), 'visible', '', {
          tool: 'ruler', parallel: { a: sF, b: vF, label: `∥ ${sLbl}''${vLbl}''` }
        });
      }
    }
  }

  return {
    planeEqFromE,
    planeEFromNormalPoint,
    footOnPlane,
    footOnLine3,
    intersectLinePlane3,
    traceLine3,
    rabbatPoint,
    chooseObaranjeDir,
    spanLineThrough,
    emitPlanePerpToLine,
    emitPlaneFromLineAndPoint,
    emitLinePlaneIntersection,
    emitFootPerpOnPlane,
    emitTrueLength,
    emitMarkLengthOnRay,
    emitObaranjePoint,
    emitObaranjeTraceF,
    emitReturnObaranjePoint,
    emitHeightViaPriklonica,
    emitLiftBasePointToF,
    emitLiftTopPointToF,
    emitEllipseAxesAndDraw,
    emitRevolutionSolid
  };
})();
