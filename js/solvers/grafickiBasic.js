/* ==========================================================================
   grafickiBasic.js — Korak-po-korak solveri za:
     - I grafički rad (1.17, 1.21, 1.22, 1.23, 1.30, 1.33, 1.34, 1.35)
     - II grafički rad (3.1–3.12: kosa i 3 ortogonalne projekcije tačaka i prave)
     - III grafički rad (3.32–3.36 presjek trouglova, 3.40–3.46 presjek ravni)
     - IV dodatni (4.2 ikosaedar, 4.6 zarubljena prizma rotacija do pravca s)
     - V dodatni (5.3 prizma sa upisanom kružnicom, 5.9 oktaedar sa bridom na p)
   Svaki korak = 1 primitiv + eksplicitno postavljanje ishodišta O na A3 + vodiči!
   ========================================================================== */

window.KGSolverGrafickiBasic = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const P = window.KGSolverProjiciranje;

  // ========================================================================
  // I GRAFIČKI RAD: OSNOVNE GEOMETRIJSKE KONSTRUKCIJE (1.17–1.35)
  // ========================================================================
  function solvePlanar(task) {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy);
    const sb = SB.create(monge);
    const sp = task.spec;
    const O = { x: monge.x0, y: monge.y0 };
    sb.addPlanarOrigin('O');

    if (sp.kind === 'pentagon_side') {
      const a = sp.a || 50;
      const A = { x: O.x - a / 2, y: O.y };
      const B = { x: O.x + a / 2, y: O.y };
      sb.addLine('Zadana stranica AB', `Nacrtaj zadanu stranicu AB = ${a} mm`, `Simetrično oko polazne tačke O povuci horizontalnu duž AB dužine a = ${a} mm.`, A, B, 'visible', `a=${a}`, { tool: 'ruler' });
      sb.addPoint('Zadana stranica AB', 'Označi tjemena A i B (tačka A)', `Lijevo tjeme A osnovice peterougla.`, A, 'A');
      sb.addPoint('Zadana stranica AB', 'Označi tjeme B', `Desno tjeme B osnovice peterougla.`, B, 'B');

      // Textbook Slika 1.17 exact construction:
      const R5 = a / (2 * Math.sin(Math.PI / 5));
      const hC = R5 * Math.cos(Math.PI / 5);
      const center5 = { x: O.x, y: O.y - hC };
      const verts = [A, B];
      for (let i = 2; i < 5; i++) {
        const ang = Math.atan2(B.y - center5.y, B.x - center5.x) - (i - 1) * (2 * Math.PI / 5);
        verts.push({ x: center5.x + R5 * Math.cos(ang), y: center5.y + R5 * Math.sin(ang) });
      }
      const [_, __, C, D, E] = verts;
      const Mpt = { x: O.x, y: O.y };
      const hEq = a * Math.sqrt(3) / 2;
      const pt1 = { x: O.x, y: O.y - hEq };
      const ptN = { x: O.x, y: O.y + hEq };

      sb.addCircle('1. Faza — Kružnice poluprečnika a', `Opiši kružnicu oko A poluprečnika r = a = ${a} mm`, `Zabodi šestar u A, otvori do B (a = ${a} mm) i opiši kružnicu k1.`, A, a, 'circle', 'k1');
      sb.addCircle('1. Faza — Kružnice poluprečnika a', `Opiši kružnicu oko B poluprečnika r = a = ${a} mm`, `Zabodi šestar u B istim otvorom (a = ${a} mm) i opiši kružnicu k2 — presjeci su 1 i N.`, B, a, 'circle', 'k2');
      sb.addLine('2. Faza — Simetrala i kružnica k3', 'Spoji presjeke 1–N (simetrala duži AB)', `Povuci vertikalnu simetralu kroz gornji i donji presjek k1 i k2.`, ptN, { x: O.x, y: D.y - 8 }, 'axis', 's', { tool: 'setsquare', perp: { at: Mpt, a: A, b: B, label: '⊥ AB' } });

      // Construct exact diagonal d = a * phi via right triangle on B:
      const Bup = { x: B.x, y: B.y - a };
      const Mmid = { x: O.x, y: O.y };
      const dDiag = a * (1 + Math.sqrt(5)) / 2;
      const radM = G.dist2(Mmid, Bup);
      const extX = { x: Mmid.x + radM, y: O.y };
      sb.addLine('2. Faza — Određivanje dijagonale d', `Okomica iz B dužine a = ${a} mm → B1`, `Postavi trokut pod 90° na AB u B i nanesi dužinu a = ${a} mm → B1.`, B, Bup, 'construction', '', {
        tool: 'setsquare', perp: { at: B, a: A, b: B, label: '⊥ AB' }
      });
      sb.addArc('2. Faza — Određivanje dijagonale d', `Šestarom iz polovišta M kroz B1 na produžetak AB → K`, `Zabodi šestar u polovište M, otvori do B1 (r = ${G.fmt(radM)} mm) i spusti luk na produžetak AB → tačka K (dužina |AK| = dijagonala d = ${G.fmt(dDiag)} mm!).`, Mmid, radM, Bup, extX, 'arc');
      sb.addPoint('2. Faza — Određivanje dijagonale d', `Označi tačku K (|AK| = d = ${G.fmt(dDiag)} mm)`, `Dužina AK je tačna dijagonala pravilnog peterougla d = ${G.fmt(dDiag)} mm.`, extX, 'K');

      sb.addArc('3. Faza — Tjemena C, D, E', `Šestarom iz A radijusom d presijeci simetralu → D i k2 → C`, `Zabodi šestar u A, otvori do K (d = ${G.fmt(dDiag)} mm) i opiši luk — presjek sa k2 daje tjeme C, a sa simetralom gornje tjeme D!`, A, dDiag, extX, D, 'arc', '', {
        measure: { a: A, b: extX, label: `UZMI d=${G.fmt(dDiag)} mm`, tool: 'compass', to: D, destA: A, destB: D }
      });
      sb.addPoint('3. Faza — Tjemena C, D, E', 'Označi tjeme C', `Presjek luka (A, d) i kružnice k2(B, a).`, C, 'C');
      sb.addPoint('3. Faza — Tjemena C, D, E', 'Označi vrh D na simetrali', `Presjek luka (A, d) sa simetralom duži AB.`, D, 'D');
      sb.addArc('3. Faza — Tjemena C, D, E', `Šestarom iz B radijusom d presijeci k1 → E`, `Istim otvorom d = ${G.fmt(dDiag)} mm zabodi u B i presijeci kružnicu k1 → dobijaš tjeme E.`, B, dDiag, D, E, 'arc');
      sb.addPoint('3. Faza — Tjemena C, D, E', 'Označi tjeme E', `Peto tjeme pravilnog peterougla.`, E, 'E');

      const names = ['A', 'B', 'C', 'D', 'E'];
      for (let i = 1; i < 5; i++) {
        const j = (i + 1) % 5;
        sb.addLine('Završetak peterougla', `Spoji brid ${names[i]}–${names[j]}`, `Izvuci punom debelom linijom stranicu ${names[i]}${names[j]} = ${a} mm.`, verts[i], verts[j], 'visible', '', { tool: 'ruler' });
      }
    } else if (sp.kind === 'pentagon_circle') {
      const r = sp.r || 45;
      const N = { x: O.x + r, y: O.y };
      const A = { x: O.x, y: O.y - r };
      const p1 = { x: O.x + r / 2, y: O.y - r * Math.sqrt(3) / 2 };
      const p2 = { x: O.x + r / 2, y: O.y + r * Math.sqrt(3) / 2 };
      const Mpt = { x: O.x + r / 2, y: O.y };
      const rMA = G.dist2(Mpt, A);
      const Bpt = { x: Mpt.x - rMA, y: O.y };
      const a5 = G.dist2(A, Bpt);

      sb.addLine('1. Faza — Ose i kružnica', `Povuci horizontalni i vertikalni prečnik (2r = ${2 * r} mm)`, `Kroz O povuci horizontalni prečnik dužine ${2 * r + 16} mm.`, { x: O.x - r - 8, y: O.y }, { x: O.x + r + 8, y: O.y }, 'axis', '', { tool: 'ruler' });
      sb.addLine('1. Faza — Ose i kružnica', 'Povuci vertikalni prečnik kroz O', `Trokutom pod 90° povuci vertikalni prečnik kroz O.`, { x: O.x, y: O.y - r - 8 }, { x: O.x, y: O.y + r + 8 }, 'axis', '', { tool: 'setsquare', perp: { at: O, a: { x: O.x - r, y: O.y }, b: { x: O.x + r, y: O.y }, label: '⊥ osa' } });
      sb.addCircle('1. Faza — Ose i kružnica', `Opiši kružnicu poluprečnika r = ${r} mm`, `Zabodi šestar u O, otvori na r = ${r} mm i opiši zadanu kružnicu.`, O, r, 'circle', `r=${r}`);
      sb.addPoint('1. Faza — Ose i kružnica', 'Označi vrh A i tačku N', `Gornji presjek vertikalnog prečnika je vrh A.`, A, 'A');
      sb.addPoint('1. Faza — Ose i kružnica', 'Označi tačku N na desnom kraju', `Desni presjek horizontalnog prečnika je N.`, N, 'N');

      sb.addArc('1. Faza — Polovište M poluprečnika ON', `Luk iz N poluprečnika r = ${r} mm → 1 i 2`, `Zabodi šestar u N istim otvorom r = ${r} mm i presijeci kružnicu u tačkama 1 i 2.`, N, r, p1, p2, 'arc');
      sb.addLine('1. Faza — Polovište M poluprečnika ON', 'Spoji 1–2 → polovište M', `Spoji presjeke 1 i 2 — presjek sa ON daje polovište M!`, p1, p2, 'construction', '', { tool: 'ruler' });
      sb.addPoint('1. Faza — Polovište M poluprečnika ON', 'Označi polovište M', `Polovište poluprečnika ON.`, Mpt, 'M');

      sb.addArc('2. Faza — Stranica peterougla a5', `Šestarom iz M kroz A presijeci horizontalni prečnik → B`, `Zabodi šestar u M, otvori do vrha A (r = ${G.fmt(rMA)} mm) i spusti luk na horizontalni prečnik → B.`, Mpt, rMA, A, Bpt, 'arc');
      sb.addPoint('2. Faza — Stranica peterougla a5', 'Označi tačku B', `Tetiva |AB| = ${G.fmt(a5)} mm je tačna stranica pravilnog peterougla!`, Bpt, 'B');
      sb.addLine('2. Faza — Stranica peterougla a5', `Spoji A–B = stranica peterougla a5 = ${G.fmt(a5)} mm`, `Duž AB daje tačan otvor šestara za nanošenje tjemena po kružnici.`, A, Bpt, 'trace', `a5=${G.fmt(a5)}`, { tool: 'ruler' });

      const vNames = ['A', 'B', 'C', 'D', 'E'];
      const verts = [];
      for (let i = 0; i < 5; i++) {
        const th = -Math.PI / 2 - i * (2 * Math.PI / 5);
        verts.push({ x: O.x + r * Math.cos(th), y: O.y + r * Math.sin(th) });
      }
      for (let i = 1; i < 5; i++) {
        sb.addArc('3. Faza — Nanošenje tjemena po kružnici', `Šestarom nanesi a5 = ${G.fmt(a5)} mm → ${vNames[i]}`, `Prenesi šestarom dužinu a5 = |AB| od ${vNames[i - 1]} po kružnici → ${vNames[i]}.`, verts[i - 1], a5, verts[i - 1], verts[i], 'arc', '', {
          measure: { a: A, b: Bpt, label: `UZMI a5=${G.fmt(a5)} mm`, tool: 'compass', to: verts[i], destA: verts[i - 1], destB: verts[i] }
        });
        sb.addPoint('3. Faza — Nanošenje tjemena po kružnici', `Označi tjeme ${vNames[i]}`, `Tjeme ${vNames[i]} upisanog peterougla.`, verts[i], vNames[i]);
      }
      for (let i = 0; i < 5; i++) {
        const j = (i + 1) % 5;
        sb.addLine('Završetak peterougla', `Spoji stranicu ${vNames[i]}–${vNames[j]}`, `Izvuci punom debelom linijom stranicu ${vNames[i]}${vNames[j]}.`, verts[i], verts[j], 'visible', '', { tool: 'ruler' });
      }
    } else if (sp.kind === 'hexagon_circle') {
      const r = sp.r || 45;
      const verts = [];
      const names = ['A', 'B', 'C', 'D', 'E', 'F'];
      for (let i = 0; i < 6; i++) {
        const th = Math.PI - i * (Math.PI / 3);
        verts.push({ x: O.x + r * Math.cos(th), y: O.y + r * Math.sin(th) });
      }
      sb.addLine('1. Faza — Prečnik i kružnica', `Povuci horizontalni prečnik AD (2r = ${2 * r} mm)`, `Kroz O povuci horizontalni prečnik.`, { x: O.x - r - 8, y: O.y }, { x: O.x + r + 8, y: O.y }, 'axis', '', { tool: 'ruler' });
      sb.addCircle('1. Faza — Prečnik i kružnica', `Opiši kružnicu poluprečnika r = ${r} mm`, `Zabodi šestar u O, otvori na r = ${r} mm i opiši kružnicu.`, O, r, 'circle', `r=${r}`);
      sb.addPoint('1. Faza — Prečnik i kružnica', 'Označi tjemena A i D (tačka A)', `Lijevi presjek prečnika i kružnice je tjeme A.`, verts[0], 'A');
      sb.addPoint('1. Faza — Prečnik i kružnica', 'Označi tjeme D', `Desni presjek prečnika i kružnice je tjeme D.`, verts[3], 'D');

      sb.addArc('2. Faza — Lukovi iz A i D (otvor r)', `Iz A opiši luk poluprečnika r = ${r} mm → B i F`, `Ne mijenjajući otvor šestara (r = ${r} mm), zabodi u A i presijeci kružnicu u B i F!`, verts[0], r, verts[5], verts[1], 'arc');
      sb.addPoint('2. Faza — Lukovi iz A i D (otvor r)', 'Označi tjeme B', `Donji presjek luka iz A sa kružnicom.`, verts[1], 'B');
      sb.addPoint('2. Faza — Lukovi iz A i D (otvor r)', 'Označi tjeme F', `Gornji presjek luka iz A sa kružnicom.`, verts[5], 'F');
      sb.addArc('2. Faza — Lukovi iz A i D (otvor r)', `Iz D opiši luk poluprečnika r = ${r} mm → C i E`, `Istim otvorom (r = ${r} mm) zabodi u D i presijeci kružnicu u C i E!`, verts[3], r, verts[2], verts[4], 'arc');
      sb.addPoint('2. Faza — Lukovi iz A i D (otvor r)', 'Označi tjeme C', `Donji presjek luka iz D sa kružnicom.`, verts[2], 'C');
      sb.addPoint('2. Faza — Lukovi iz A i D (otvor r)', 'Označi tjeme E', `Gornji presjek luka iz D sa kružnicom.`, verts[4], 'E');

      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        sb.addLine('Završetak šesterougla', `Spoji stranicu ${names[i]}–${names[j]}`, `Izvuci punom debelom linijom brid ${names[i]}${names[j]} = ${r} mm.`, verts[i], verts[j], 'visible', '', { tool: 'ruler' });
      }
    } else if (sp.kind === 'hexagon_side') {
      const a = sp.a || 45;
      const A = { x: O.x - a / 2, y: O.y };
      const B = { x: O.x + a / 2, y: O.y };
      const C0 = { x: O.x, y: O.y - a * Math.sqrt(3) / 2 };
      const verts = [A, B];
      for (let i = 2; i < 6; i++) {
        const th = Math.PI / 3 - (i - 1) * (Math.PI / 3);
        verts.push({ x: C0.x + a * Math.cos(th), y: C0.y + a * Math.sin(th) });
      }
      const names = ['A', 'B', 'C', 'D', 'E', 'F'];
      sb.addLine('1. Faza — Stranica AB i središte O1', `Nacrtaj zadanu stranicu AB = ${a} mm`, `Povuci horizontalnu duž AB dužine a = ${a} mm.`, A, B, 'visible', `a=${a}`, { tool: 'ruler' });
      sb.addPoint('1. Faza — Stranica AB i središte O1', 'Označi A', `Lijevo tjeme A.`, A, 'A');
      sb.addPoint('1. Faza — Stranica AB i središte O1', 'Označi B', `Desno tjeme B.`, B, 'B');
      sb.addArc('1. Faza — Stranica AB i središte O1', `Iz A opiši luk r = a = ${a} mm iznad AB`, `Zabodi šestar u A, otvori do B (r = ${a} mm) i opiši luk.`, A, a, B, C0, 'arc');
      sb.addArc('1. Faza — Stranica AB i središte O1', `Iz B opiši luk r = a = ${a} mm → središte O1`, `Zabodi šestar u B istim otvorom (r = ${a} mm) — presjek lukova je središte opisane kružnice O1!`, B, a, A, C0, 'arc');
      sb.addPoint('1. Faza — Stranica AB i središte O1', 'Označi središte O1', `Središte opisane kružnice pravilnog šesterougla.`, C0, 'O1');
      sb.addCircle('2. Faza — Opisana kružnica', `Opiši kružnicu oko O1 poluprečnika r = a = ${a} mm`, `Zabodi šestar u O1, otvori do A (r = ${a} mm) i opiši kružnicu.`, C0, a, 'circle');

      for (let i = 2; i < 6; i++) {
        sb.addArc('3. Faza — Nanošenje ostalih tjemena', `Šestarom nanesi a = ${a} mm od ${names[i - 1]} → ${names[i]}`, `Otvorom r = a = ${a} mm odmjeri duž kružnice od ${names[i - 1]} → ${names[i]}.`, verts[i - 1], a, C0, verts[i], 'arc');
        sb.addPoint('3. Faza — Nanošenje ostalih tjemena', `Označi tjeme ${names[i]}`, `Tjeme ${names[i]} pravilnog šesterougla.`, verts[i], names[i]);
      }
      for (let i = 1; i < 6; i++) {
        const j = (i + 1) % 6;
        sb.addLine('Završetak šesterougla', `Spoji stranicu ${names[i]}–${names[j]}`, `Izvuci punom debelom linijom stranicu ${names[i]}${names[j]}.`, verts[i], verts[j], 'visible', '', { tool: 'ruler' });
      }
    } else if (sp.kind === 'ellipse_concentric') {
      const a = sp.a || 55, b = sp.b || 34;
      sb.addLine('1. Faza — Ose i koncentrični krugovi', `Povuci veliku osu AB = ${2 * a} mm`, `Kroz O povuci horizontalnu osu dužine ${2 * a + 16} mm.`, { x: O.x - a - 8, y: O.y }, { x: O.x + a + 8, y: O.y }, 'axis', '', { tool: 'ruler' });
      sb.addLine('1. Faza — Ose i koncentrični krugovi', `Povuci malu osu CD = ${2 * b} mm`, `Trokutom pod 90° povuci vertikalnu osu kroz O.`, { x: O.x, y: O.y - a - 8 }, { x: O.x, y: O.y + a + 8 }, 'axis', '', { tool: 'setsquare', perp: { at: O, a: { x: O.x - a, y: O.y }, b: { x: O.x + a, y: O.y }, label: '⊥ AB' } });
      sb.addCircle('1. Faza — Ose i koncentrični krugovi', `Velika kružnica k1 (r1 = a = ${a} mm)`, `Zabodi šestar u O i opiši kružnicu poluprečnika a = ${a} mm.`, O, a, 'circle', 'k1');
      sb.addCircle('1. Faza — Ose i koncentrični krugovi', `Mala kružnica k2 (r2 = b = ${b} mm)`, `Zabodi šestar u O i opiši kružnicu poluprečnika b = ${b} mm.`, O, b, 'circle', 'k2');

      const angles = [30, 60, 120, 150, 210, 240, 300, 330];
      angles.forEach((deg, idx) => {
        const rad = G.deg2rad(deg);
        const pOut = { x: O.x + a * Math.cos(rad), y: O.y - a * Math.sin(rad) };
        const pIn = { x: O.x + b * Math.cos(rad), y: O.y - b * Math.sin(rad) };
        const pEl = { x: pOut.x, y: pIn.y };
        if (idx < 4) {
          const pOpp = { x: O.x - a * Math.cos(rad), y: O.y + a * Math.sin(rad) };
          sb.addLine('2. Faza — Radijalne zrake', `Zraka ${idx + 1} kroz O pod uglom ${deg}°`, `Povuci zraku kroz O koja siječe obje kružnice k1 i k2.`, pOpp, pOut, 'construction', '', { tool: 'ruler' });
        }
        sb.addLine('3. Faza — Tačke elipse', `Vertikala iz k1 i horizontala iz k2 → tačka ${idx + 1}`, `Iz presjeka na k1 spusti vertikalu (∥ CD), a iz presjeka na k2 horizontalu (∥ AB) → dobijaš tačku ${idx + 1} na elipsi!`, pOut, pEl, 'construction', '', { tool: 'setsquare' });
        sb.addLine('3. Faza — Tačke elipse', `Horizontala iz k2 → tačka ${idx + 1}`, `Horizontala iz presjeka na k2 siječe vertikalu u tački ${idx + 1}.`, pIn, pEl, 'construction', '', { tool: 'ruler' });
        sb.addPoint('3. Faza — Tačke elipse', `Označi tačku ${idx + 1} elipse`, `Konstruisana tačka elipse.`, pEl, `${idx + 1}`);
      });
      sb.addEllipse('Završetak elipse', `Spoji sve tačke krivuljarom → elipsa (a=${a}, b=${b} mm)`, `Kroz tjemena A, B, C, D i svih 8 konstruisanih tačaka izvuci elipsu krivuljarom.`, O, a, b, 0, 'visible');
    } else if (sp.kind === 'ellipse_pencils') {
      const a = sp.a || 55, b = sp.b || 34;
      const Ppt = { x: O.x, y: O.y - b }, Rpt = { x: O.x, y: O.y + b };
      const Npt = { x: O.x - a, y: O.y }, Mpt = { x: O.x + a, y: O.y };
      const TL = { x: O.x - a, y: O.y - b }, TR = { x: O.x + a, y: O.y - b };
      const BR = { x: O.x + a, y: O.y + b }, BL = { x: O.x - a, y: O.y + b };

      sb.addLine('1. Faza — Ose i pravougaonik 2a×2b', `Velika osa NM = ${2 * a} mm`, `Povuci horizontalnu osu NM = ${2 * a} mm kroz O.`, Npt, Mpt, 'axis', '', { tool: 'ruler' });
      sb.addLine('1. Faza — Ose i pravougaonik 2a×2b', `Mala osa PR = ${2 * b} mm`, `Povuci vertikalnu osu PR = ${2 * b} mm kroz O.`, Ppt, Rpt, 'axis', '', { tool: 'setsquare', perp: { at: O, a: Npt, b: Mpt, label: '⊥ NM' } });
      sb.addLine('1. Faza — Ose i pravougaonik 2a×2b', 'Gornja stranica pravougaonika A–B', `Kroz P povuci horizontalu dužine ${2 * a} mm.`, TL, TR, 'construction', '', { tool: 'ruler' });
      sb.addLine('1. Faza — Ose i pravougaonik 2a×2b', 'Desna stranica B–D', `Kroz M povuci vertikalu dužine ${2 * b} mm.`, TR, BR, 'construction', '', { tool: 'setsquare' });
      sb.addLine('1. Faza — Ose i pravougaonik 2a×2b', 'Donja stranica D–C', `Kroz R povuci horizontalu dužine ${2 * a} mm.`, BR, BL, 'construction', '', { tool: 'ruler' });
      sb.addLine('1. Faza — Ose i pravougaonik 2a×2b', 'Lijeva stranica C–A', `Kroz N povuci vertikalu dužine ${2 * b} mm.`, BL, TL, 'construction', '', { tool: 'setsquare' });

      // Divide OM and MB into 4 parts (3 interior points per quadrant, mirror across all 4 quadrants!)
      const nDiv = 4;
      const quadrants = [
        { sx: 1, sy: -1, pole1: Ppt, pole2: Rpt, name: 'I kvadrant' },
        { sx: -1, sy: -1, pole1: Ppt, pole2: Rpt, name: 'II kvadrant' },
        { sx: -1, sy: 1, pole1: Rpt, pole2: Ppt, name: 'III kvadrant' },
        { sx: 1, sy: 1, pole1: Rpt, pole2: Ppt, name: 'IV kvadrant' }
      ];
      quadrants.forEach((q, qi) => {
        for (let k = 1; k < nDiv; k++) {
          const t = k / nDiv;
          const ptAxis = { x: O.x + q.sx * a * t, y: O.y };
          const ptSide = { x: O.x + q.sx * a, y: O.y + q.sy * b * t };
          const hit = G.intersectLines2(q.pole1, ptSide, q.pole2, ptAxis);
          if (!hit) continue;
          if (qi === 0) {
            sb.addLine('2. Faza — Pramenovi iz tjemena P i R', `Zraka P–${k} (podjela stranice ${k}/${nDiv})`, `Spoji gornje tjeme P sa tačkom podjele ${k} na bočnoj stranici.`, q.pole1, ptSide, 'construction', '', { tool: 'ruler' });
            sb.addLine('2. Faza — Pramenovi iz tjemena P i R', `Zraka R–${k} kroz podjelu na osi → presjek`, `Spoji donje tjeme R kroz tačku ${k} na osi do presjeka sa zrakom P–${k} → tačka elipse!`, q.pole2, hit, 'construction', '', { tool: 'ruler' });
          } else {
            sb.addLine(`3. Faza — ${q.name}`, `Presjek zraka pramenova (${k}/${nDiv})`, `Istom podjelom pramenova dobijamo simetričnu tačku u ${q.name}.`, q.pole1, hit, 'construction', '', { tool: 'ruler' });
          }
          sb.addPoint(qi === 0 ? '2. Faza — Pramenovi iz tjemena P i R' : `3. Faza — ${q.name}`, `Označi tačku elipse (${qi + 1}.${k})`, `Tačka na elipsi dobijena presjekom odgovarajućih zraka.`, hit, `${qi + 1}.${k}`);
        }
      });
      sb.addEllipse('Završetak elipse', `Spoji sve tačke krivuljarom → elipsa`, `Kroz tjemena N, P, M, R i sve dobijene tačke izvuci elipsu krivuljarom.`, O, a, b, 0, 'visible');
    } else if (sp.kind === 'hyperbola') {
      const a = sp.r1 || 20, b = sp.r2 || 30;
      const c = Math.hypot(a, b);
      const A = { x: O.x - a, y: O.y }, B = { x: O.x + a, y: O.y };
      const F1 = { x: O.x - c, y: O.y }, F2 = { x: O.x + c, y: O.y };

      sb.addLine('1. Faza — Ose, krugovi i asimptote', 'Povuci realnu osu x kroz O', `Horizontalna osa hiperbole.`, { x: O.x - 56, y: O.y }, { x: O.x + 56, y: O.y }, 'axis', '', { tool: 'ruler' });
      sb.addLine('1. Faza — Ose, krugovi i asimptote', 'Povuci imaginarnu osu y kroz O', `Vertikalna osa simetrije hiperbole.`, { x: O.x, y: O.y - 62 }, { x: O.x, y: O.y + 62 }, 'axis', '', { tool: 'setsquare', perp: { at: O, a: { x: O.x - 50, y: O.y }, b: { x: O.x + 50, y: O.y }, label: '⊥ osa' } });
      sb.addCircle('1. Faza — Ose, krugovi i asimptote', `Kružnica poluprečnika r1 = a = ${a} mm → tjemena A, B`, `Zabodi šestar u O, otvori na r1 = ${a} mm — presjeci sa x-osom su tjemena A i B!`, O, a, 'circle', `r1=${a}`);
      sb.addPoint('1. Faza — Ose, krugovi i asimptote', 'Označi tjemena A i B (tačka A)', `Lijevo tjeme A (−${a}, 0).`, A, 'A');
      sb.addPoint('1. Faza — Ose, krugovi i asimptote', 'Označi tjeme B', `Desno tjeme B (+${a}, 0).`, B, 'B');
      sb.addCircle('1. Faza — Ose, krugovi i asimptote', `Kružnica poluprečnika c = √(r1²+r2²) = ${G.fmt(c)} mm → žarišta F1, F2`, `Dijagonala pravougaonika (r1=${a}, r2=${b}) daje c = ${G.fmt(c)} mm: prenesi šestarom iz O na x-osu → žarišta F1 i F2!`, O, c, 'circle', `c=${G.fmt(c)}`);
      sb.addPoint('1. Faza — Ose, krugovi i asimptote', 'Označi žarište F1', `Lijevo žarište F1.`, F1, 'F1');
      sb.addPoint('1. Faza — Ose, krugovi i asimptote', 'Označi žarište F2', `Desno žarište F2.`, F2, 'F2');

      // Asymptotes y = ±(b/a)x
      const dxAs = 36, dyAs = dxAs * (b / a);
      sb.addLine('1. Faza — Ose, krugovi i asimptote', 'Asimptota a1 kroz O (nagib r2/r1)', `Povuci prvu asimptotu kroz dijagonalu pravougaonika 2r1 × 2r2.`, { x: O.x - dxAs, y: O.y + dyAs }, { x: O.x + dxAs, y: O.y - dyAs }, 'trace', 'a1', { tool: 'ruler' });
      sb.addLine('1. Faza — Ose, krugovi i asimptote', 'Asimptota a2 kroz O (nagib −r2/r1)', `Povuci drugu asimptotu simetrično.`, { x: O.x - dxAs, y: O.y - dyAs }, { x: O.x + dxAs, y: O.y + dyAs }, 'trace', 'a2', { tool: 'ruler' });

      // Construct 4 points per branch via short compass marks (r_near = |F2 - xk|, r_far = r_near + 2a)!
      const xVals = [a + 5, a + 11, a + 17, a + 24];
      xVals.forEach((xv, idx) => {
        const yv = b * Math.sqrt((xv * xv) / (a * a) - 1);
        const pTopR = { x: O.x + xv, y: O.y - yv };
        const pBotR = { x: O.x + xv, y: O.y + yv };
        const rNear = G.dist2(F2, pTopR);
        const rFar = rNear + 2 * a;
        // Short clean compass tick arc around pTopR (does not balloon outside task width!)
        const angT = Math.atan2(pTopR.y - F2.y, pTopR.x - F2.x);
        const arcA = { x: F2.x + rNear * Math.cos(angT - 0.22), y: F2.y + rNear * Math.sin(angT - 0.22) };
        const arcB = { x: F2.x + rNear * Math.cos(angT + 0.22), y: F2.y + rNear * Math.sin(angT + 0.22) };
        sb.addArc('2. Faza — Tačke hiperbole šestarom', `Lukovi za tačku ${idx + 1}: r'=${G.fmt(rNear)}, r''=r'+2a=${G.fmt(rFar)} mm`, `Zabodi u F2 otvorom r' = ${G.fmt(rNear)} mm i u F1 otvorom r'' = r' + 2a = ${G.fmt(rFar)} mm — presjeci su tačke desne grane!`, F2, rNear, arcA, arcB, 'arc');
        sb.addPoint('2. Faza — Tačke hiperbole šestarom', `Označi tačku ${idx + 1} (desna grana)`, `Presjek lukova iz F1 i F2 daje tačku ${idx + 1} desne grane hiperbole.`, pTopR, `${idx + 1}`);
        sb.addPoint('2. Faza — Tačke hiperbole šestarom', `Simetrična tačka ${idx + 1}' (lijeva grana)`, `Isti otvor zamijenjeno iz F1 i F2 daje lijevu granu hiperbole.`, { x: O.x - xv, y: O.y - yv }, `${idx + 1}'`);
        void pBotR;
      });

      // Smooth both branches!
      const rightPts = [], leftPts = [];
      for (let i = -24; i <= 24; i++) {
        const yv = (i / 24) * 58;
        const xv = a * Math.sqrt(1 + (yv * yv) / (b * b));
        rightPts.push({ x: O.x + xv, y: O.y + yv });
        leftPts.push({ x: O.x - xv, y: O.y + yv });
      }
      sb.addPath('Završetak hiperbole', 'Izvuci desnu granu hiperbole krivuljarom', `Spoji tjeme B i sve konstruisane tačke u glatku desnu granu hiperbole.`, rightPts, 'visible', 'H2');
      sb.addPath('Završetak hiperbole', 'Izvuci lijevu granu hiperbole krivuljarom', `Spoji tjeme A i simetrične tačke u glatku lijevu granu hiperbole.`, leftPts, 'visible', 'H1');
    } else if (sp.kind === 'parabola') {
      const a = sp.a || 20; // Slika 1.35: a = p/2 = 20 mm (O = vertex, F at +a, directrix d at -a)
      const F = { x: O.x + a, y: O.y };
      const D0 = { x: O.x - a, y: O.y };

      sb.addLine('1. Faza — Osa, direktrisa i žarište F', 'Povuci osu parabole kroz O', `Horizontalna osa simetrije parabole.`, { x: O.x - a - 8, y: O.y }, { x: O.x + 76, y: O.y }, 'axis', 'osa', { tool: 'ruler' });
      sb.addLine('1. Faza — Osa, direktrisa i žarište F', `Povuci direktrisu d na −a = −${a} mm od tjemena O`, `Lijevo od O odmjeri a = ${a} mm i trokutom pod 90° povuci direktrisu d.`, { x: D0.x, y: O.y - 68 }, { x: D0.x, y: O.y + 68 }, 'trace', 'd', {
        tool: 'setsquare', perp: { at: D0, a: { x: O.x - a - 8, y: O.y }, b: { x: O.x + 65, y: O.y }, label: '⊥ osa' }
      });
      sb.addPoint('1. Faza — Osa, direktrisa i žarište F', `Označi žarište F (+a = +${a} mm od O)`, `Desno od tjemena O odmjeri a = ${a} mm → žarište F.`, F, 'F');

      const xs = [8, 18, 30, 44, 60];
      xs.forEach((xv, idx) => {
        const yv = Math.sqrt(4 * a * xv);
        const r = xv + a;
        const pTop = { x: O.x + xv, y: O.y - yv };
        const pBot = { x: O.x + xv, y: O.y + yv };
        sb.addLine('2. Faza — Okomice i lukovi iz žarišta F', `Okomica ${idx + 1} na x = ${xv} mm od O`, `Na udaljenosti ${xv} mm desno od O povuci vertikalu paralelno sa direktrisom d.`, pBot, pTop, 'construction', `${idx + 1}`, { tool: 'setsquare' });
        const angT = Math.atan2(pTop.y - F.y, pTop.x - F.x);
        const arcA = { x: F.x + r * Math.cos(angT - 0.18), y: F.y + r * Math.sin(angT - 0.18) };
        const arcB = { x: F.x + r * Math.cos(angT + 0.18), y: F.y + r * Math.sin(angT + 0.18) };
        sb.addArc('2. Faza — Okomice i lukovi iz žarišta F', `Luk iz F radijusom r = ${xv}+${a} = ${r} mm → tačke ${idx + 1}, ${idx + 1}'`, `Uzmi šestarom udaljenost okomice ${idx + 1} od direktrise (r = ${r} mm), zabodi u žarište F i presijeci okomicu ${idx + 1} gore i dole!`, F, r, arcA, arcB, 'arc', '', {
          measure: { a: { x: D0.x, y: O.y }, b: { x: O.x + xv, y: O.y }, label: `UZMI r=${r} mm`, tool: 'compass', to: pTop, destA: F, destB: pTop }
        });
        sb.addPoint('2. Faza — Okomice i lukovi iz žarišta F', `Označi gornju tačku ${idx + 1} parabole`, `Tačka na paraboli (jednako udaljena od F i direktrise d).`, pTop, `${idx + 1}`);
        sb.addPoint('2. Faza — Okomice i lukovi iz žarišta F', `Označi donju tačku ${idx + 1}' parabole`, `Simetrična donja tačka na paraboli.`, pBot, `${idx + 1}'`);
      });

      const curve = [];
      for (let i = -30; i <= 30; i++) {
        const yv = (i / 30) * Math.sqrt(4 * a * 64);
        const xv = (yv * yv) / (4 * a);
        curve.push({ x: O.x + xv, y: O.y + yv });
      }
      sb.addPath('Završetak parabole', 'Izvuci parabolu krivuljarom kroz O i sve tačke', `Spoji tjeme O i sve konstruisane tačke u glatku parabolu.`, curve, 'visible', 'P');
    }

    return { title: task.title, monge, steps: sb.steps };
  }

  // ========================================================================
  // II & III GRAFIČKI RAD: KOSA, 3 ORTOGONALNE, TROUGLOVI, PRESJEK RAVNI
  // ========================================================================
  function drawObliquePlanesBox(sb, ob, b) {
    const ph = 'Ograničenje projekcijskih ravni H, F, P';
    const P0 = (x, y, z) => ob.project({ x, y, z });
    // H plane: [-b..b] x [-b..b] x {0}
    const hPts = [P0(-b, -b, 0), P0(b, -b, 0), P0(b, b, 0), P0(-b, b, 0)];
    sb.addPath(ph, `Ograniči horizontalnicu H (x=y=${b} mm)`, `Nacrtaj okvir horizontalnice H paralelno sa osama x i y (odsječci ±${b} mm).`, hPts, 'construction', 'H', { tool: 'ruler' }, true);
    const fPts = [P0(-b, 0, -b), P0(b, 0, -b), P0(b, 0, b), P0(-b, 0, b)];
    sb.addPath(ph, `Ograniči frontalnicu F (x=z=${b} mm)`, `Nacrtaj okvir frontalnice F paralelno sa osama x i z (odsječci ±${b} mm).`, fPts, 'construction', 'F', { tool: 'ruler' }, true);
    const pPts = [P0(0, -b, -b), P0(0, b, -b), P0(0, b, b), P0(0, -b, b)];
    sb.addPath(ph, `Ograniči profilnicu P (y=z=${b} mm)`, `Nacrtaj okvir profilnice P paralelno sa osama y i z (odsječci ±${b} mm).`, pPts, 'construction', 'P', { tool: 'ruler' }, true);
  }

  function solveCh3(task) {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy);
    const sb = SB.create(monge);
    const sp = task.spec;
    const notes = task.scanMissing ? [{ level: 'warn', text: 'Stranica ovog zadatka nedostaje u skeniranoj zbirci — provjeri brojeve u svojoj knjizi i po potrebi prilagodi u Parametrima.' }] : [];

    // ---- 3.1–3.3: Oblique points ----
    if (sp.kind === 'oblique_points') {
      const b = sp.bounds || 55;
      const ob = sb.addObliqueAxes(b + 6, b + 6, b + 6, sp.angleDeg || 45, 1);
      drawObliquePlanesBox(sb, ob, b);

      Object.keys(sp.points).forEach(nm => {
        const pt = sp.points[nm];
        const ph = `Tačka ${nm}(${pt.x}, ${pt.y}, ${pt.z})`;
        const pX = ob.project({ x: pt.x, y: 0, z: 0 });
        const pH = ob.project({ x: pt.x, y: pt.y, z: 0 });
        const pF = ob.project({ x: pt.x, y: 0, z: pt.z });
        const pP = ob.project({ x: 0, y: pt.y, z: pt.z });
        const p3 = ob.project(pt);

        sb.addPoint(ph, `Odmjeri x(${nm}) = ${pt.x} mm na x-osi`, `Na x-osi odmjeri ${pt.x} mm od O.`, pX, `${nm}x`);
        if (Math.abs(pt.y) > 0.2) {
          sb.addLine(ph, `Iz ${nm}x nanesi y = ${pt.y} mm ∥ osi y → ${nm}'`, `Paralelno sa kosom osom y nanesi ${pt.y} mm → prva projekcija ${nm}'.`, pX, pH, 'construction', '', { tool: 'ruler' });
        }
        sb.addPoint(ph, `Označi 1. projekciju ${nm}'`, `Prva projekcija tačke ${nm} u ravnini H.`, pH, `${nm}'`);
        if (Math.abs(pt.z) > 0.2) {
          sb.addLine(ph, `Iz ${nm}' nanesi z = ${pt.z} mm ∥ osi z → ${nm}`, `Trokutom vertikalno iz ${nm}' nanesi z = ${pt.z} mm → prostorna tačka ${nm}!`, pH, p3, 'construction', '', { tool: 'setsquare' });
        }
        sb.addPoint(ph, `Označi prostornu tačku ${nm}`, `Konačan položaj tačke ${nm}(${pt.x},${pt.y},${pt.z}) u kosoj projekciji.`, p3, nm, 'origin');
        if (Math.abs(pt.y) > 0.2) sb.addLine(ph, `Projekcija na F: iz ${nm} ∥ y → ${nm}''`, `Paralelno sa y iz ${nm} (ili iz ${nm}x po z) dobijaš drugu projekciju ${nm}''.`, p3, pF, 'construction', '', { tool: 'ruler' });
        sb.addPoint(ph, `Označi ${nm}'' na F`, `Druga projekcija ${nm}''.`, pF, `${nm}''`);
        if (Math.abs(pt.x) > 0.2) sb.addLine(ph, `Projekcija na P: iz ${nm} ∥ x → ${nm}'''`, `Paralelno sa x iz ${nm} dobijaš treću projekciju ${nm}''' na P.`, p3, pP, 'construction', '', { tool: 'ruler' });
        sb.addPoint(ph, `Označi ${nm}''' na P`, `Treća projekcija ${nm}'''.`, pP, `${nm}'''`);
      });
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 3.4–3.6: 3 orthogonal projections of points (H', F'', P''') ----
    if (sp.kind === 'ortho3_points') {
      sb.addMongeAxes(110, 110, 100, 100);
      const O = { x: monge.x0, y: monge.y0 };
      const xA = { x: O.x - 80, y: O.y }, xB = { x: O.x + 80, y: O.y };

      Object.keys(sp.points).forEach(nm => {
        const pt = sp.points[nm];
        const ph = `Tačka ${nm}(${pt.x}, ${pt.y}, ${pt.z})`;
        sb.addMongePoint(ph, nm, pt, true);
        // 3rd projection P''' in UNTZ convention: x_svg = x0 - y, y_svg = y0 - z!
        const pH = monge.H(pt), pF = monge.F(pt);
        const pYaxis = { x: O.x, y: pH.y };
        const pXneg = { x: O.x - pt.y, y: O.y };
        const p3 = { x: O.x - pt.y, y: pF.y };

        sb.addLine(ph, `Prenesi y(${nm}) = ${pt.y} mm horizontalno do y-ose`, `Iz ${nm}' povuci horizontalu do vertikalne ose P'.`, pH, pYaxis, 'construction', '', { tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' } });
        if (Math.abs(pt.y) > 0.3) {
          sb.addArc(ph, `Šestarom iz O prenesi y = ${Math.abs(pt.y)} mm na −x osu`, `Zabodi šestar u O, otvori do y(${nm}) (${Math.abs(pt.y)} mm) i zarotiraj za 90° na osu x → (${pt.y >= 0 ? '−x' : '+x'}).`, O, Math.abs(pt.y), pYaxis, pXneg, 'arc');
        }
        sb.addLine(ph, `Vertikala iz presjeka na x-osi za ${nm}'''`, `Iz prenesene tačke na x-osi podigni vertikalu (⊥ x).`, pXneg, p3, 'construction', '', { tool: 'setsquare', perp: { at: pXneg, a: xA, b: xB, label: '⊥ x' } });
        sb.addLine(ph, `Horizontala iz ${nm}'' do vertikale → ${nm}'''`, `Iz ${nm}'' povuci horizontalu (∥ x) do presjeka sa vertikalom → ${nm}'''!`, pF, p3, 'construction', '', { tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' } });
        sb.addPoint(ph, `Označi 3. projekciju ${nm}'''`, `Treća projekcija (bokocrt) tačke ${nm}.`, p3, `${nm}'''`);
      });

      (sp.segments || []).forEach(([k1, k2]) => {
        const a = sp.points[k1], b = sp.points[k2];
        sb.addLine(`Duž ${k1}${k2}`, `Spoji 1. projekciju ${k1}'${k2}'`, `Spoji ${k1}' i ${k2}' punom linijom.`, monge.H(a), monge.H(b), 'visible', '', { tool: 'ruler' });
        sb.addLine(`Duž ${k1}${k2}`, `Spoji 2. projekciju ${k1}''${k2}''`, `Spoji ${k1}'' i ${k2}'' punom linijom.`, monge.F(a), monge.F(b), 'visible', '', { tool: 'ruler' });
        sb.addLine(`Duž ${k1}${k2}`, `Spoji 3. projekciju ${k1}'''${k2}'''`, `Spoji ${k1}''' i ${k2}''' punom linijom.`, { x: O.x - a.y, y: monge.F(a).y }, { x: O.x - b.y, y: monge.F(b).y }, 'visible', '', { tool: 'ruler' });
      });
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 3.7–3.8: Oblique line a(A,B) piercing PH, PF, PP + visibility ----
    if (sp.kind === 'oblique_line_pierce') {
      const b = sp.bounds || 55;
      const ob = sb.addObliqueAxes(b + 12, b + 12, b + 12, sp.angleDeg || 45, 1);
      drawObliquePlanesBox(sb, ob, b);
      const A = sp.A, B = sp.B;
      const dir = G.sub3(B, A);

      // Plot A and B in oblique
      [['A', A], ['B', B]].forEach(([nm, pt]) => {
        const ph = `Tačka ${nm}(${pt.x}, ${pt.y}, ${pt.z})`;
        sb.addLine(ph, `Odmjeri x=${pt.x}, y=${pt.y} → ${nm}'`, `Na x-osi odmjeri ${pt.x}, zatim ∥ y nanesi ${pt.y} → ${nm}'.`, ob.project({ x: pt.x, y: 0, z: 0 }), ob.project({ x: pt.x, y: pt.y, z: 0 }), 'construction', '', { tool: 'ruler' });
        sb.addPoint(ph, `Označi ${nm}'`, `Prva projekcija ${nm}'.`, ob.project({ x: pt.x, y: pt.y, z: 0 }), `${nm}'`);
        sb.addLine(ph, `Nanesi z=${pt.z} iz ${nm}' → ${nm}`, `Vertikalno iz ${nm}' nanesi z=${pt.z} → ${nm}.`, ob.project({ x: pt.x, y: pt.y, z: 0 }), ob.project(pt), 'construction', '', { tool: 'setsquare' });
        sb.addPoint(ph, `Označi prostornu tačku ${nm}`, `Tačka ${nm} na pravoj a.`, ob.project(pt), nm, 'origin');
      });

      const tList = [];
      const pierces = [];
      if (Math.abs(dir.z) > 1e-5) { const t = -A.z / dir.z; tList.push(t); pierces.push({ name: 'PH', t, pt: G.add3(A, G.scale3(dir, t)), plane: 'H (z=0)' }); }
      if (Math.abs(dir.y) > 1e-5) { const t = -A.y / dir.y; tList.push(t); pierces.push({ name: 'PF', t, pt: G.add3(A, G.scale3(dir, t)), plane: 'F (y=0)' }); }
      if (Math.abs(dir.x) > 1e-5) { const t = -A.x / dir.x; tList.push(t); pierces.push({ name: 'PP', t, pt: G.add3(A, G.scale3(dir, t)), plane: 'P (x=0)' }); }
      const tMin = Math.min(0, ...tList) - 0.35;
      const tMax = Math.max(1, ...tList) + 0.35;
      const Pstart = G.add3(A, G.scale3(dir, tMin));
      const Pend = G.add3(A, G.scale3(dir, tMax));

      // Draw projections a', a'', a'''
      sb.addLine('Projekcije prave a', "Povuci 1. projekciju a' kroz A'B'", `Spoji A' i B' i produži u ravnini H.`, ob.project({ x: Pstart.x, y: Pstart.y, z: 0 }), ob.project({ x: Pend.x, y: Pend.y, z: 0 }), 'construction', "a'", { tool: 'ruler' });
      sb.addLine('Projekcije prave a', "Povuci 2. projekciju a'' kroz A''B''", `Spoji A'' i B'' i produži u ravnini F.`, ob.project({ x: Pstart.x, y: 0, z: Pstart.z }), ob.project({ x: Pend.x, y: 0, z: Pend.z }), 'construction', "a''", { tool: 'ruler' });
      sb.addLine('Projekcije prave a', "Povuci 3. projekciju a''' kroz A'''B'''", `Spoji A''' i B''' i produži u ravnini P.`, ob.project({ x: 0, y: Pstart.y, z: Pstart.z }), ob.project({ x: 0, y: Pend.y, z: Pend.z }), 'construction', "a'''", { tool: 'ruler' });

      pierces.forEach(pr => {
        sb.addPoint('Prodori PH, PF, PP', `Označi prodor ${pr.name} u ${pr.plane}`, `Presjek prostorne prave a sa projekcijom u ${pr.plane} daje prodor ${pr.name}(${G.fmt(pr.pt.x)}, ${G.fmt(pr.pt.y)}, ${G.fmt(pr.pt.z)}).`, ob.project(pr.pt), pr.name);
      });

      // Split line into visibility intervals by t of PH, PF, PP (1st octant x>0,y>0,z>0 is ALWAYS visible!)
      const cuts = [tMin, ...pierces.map(p => p.t).sort((u, v) => u - v), tMax];
      for (let i = 0; i < cuts.length - 1; i++) {
        const tm = (cuts[i] + cuts[i + 1]) / 2;
        const mid3 = G.add3(A, G.scale3(dir, tm));
        const in1st = mid3.x >= -1e-4 && mid3.y >= -1e-4 && mid3.z >= -1e-4;
        const p1 = ob.project(G.add3(A, G.scale3(dir, cuts[i])));
        const p2 = ob.project(G.add3(A, G.scale3(dir, cuts[i + 1])));
        sb.addLine('Vidljivost prave a', `${in1st ? 'Vidljivi' : 'Nevidljivi'} dio prave a (segment ${i + 1})`, in1st ? `Ovaj dio prolazi kroz 1. oktant (ispred neprovidnih ravni) — vuče se punom debelom linijom.` : `Ovaj dio je zaklonjen neprovidnim projekcijskim ravnima — vuče se isprekidanom linijom.`, p1, p2, in1st ? 'visible' : 'hidden', '', { tool: 'ruler' });
      }
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 3.9–3.12: 3 orthogonal projections of line a(A,B) + PH, PF, PP + visibility ----
    if (sp.kind === 'ortho3_line_pierce') {
      sb.addMongeAxes(115, 115, 100, 100);
      const O = { x: monge.x0, y: monge.y0 };
      const xA = { x: O.x - 80, y: O.y }, xB = { x: O.x + 80, y: O.y };
      const A = sp.A, B = sp.B;
      const dir = G.sub3(B, A);
      const P3 = pt => ({ x: O.x - pt.y, y: O.y - pt.z });

      [['A', A], ['B', B]].forEach(([nm, pt]) => {
        sb.addMongePoint(`Zadana tačka ${nm}`, nm, pt, true);
        const p3 = P3(pt), pY = { x: O.x, y: monge.H(pt).y }, pXn = { x: O.x - pt.y, y: O.y };
        sb.addLine(`Zadana tačka ${nm}`, `Prenesi ${nm} u 3. projekciju → ${nm}'''`, `Prenesi y(${nm}) = ${pt.y} mm šestarom na osu x i podigni do visine ${nm}'' → ${nm}'''.`, monge.F(pt), p3, 'construction', '', {
          tool: 'ruler', measure: Math.abs(pt.y) > 0.3 ? { a: O, b: pY, label: `UZMI y=${Math.abs(pt.y)} mm`, tool: 'compass', to: pXn, destA: O, destB: pXn } : null
        });
        sb.addPoint(`Zadana tačka ${nm}`, `Označi ${nm}'''`, `Treća projekcija tačke ${nm}.`, p3, `${nm}'''`);
      });

      const tH = Math.abs(dir.z) > 1e-5 ? -A.z / dir.z : null;
      const tF = Math.abs(dir.y) > 1e-5 ? -A.y / dir.y : null;
      const tP = Math.abs(dir.x) > 1e-5 ? -A.x / dir.x : null;
      const ts = [0, 1, tH, tF, tP].filter(v => v !== null && isFinite(v));
      const tMin = Math.min(...ts) - 0.35, tMax = Math.max(...ts) + 0.35;

      const PH = tH !== null ? G.add3(A, G.scale3(dir, tH)) : null;
      const PF = tF !== null ? G.add3(A, G.scale3(dir, tF)) : null;
      const PP = tP !== null ? G.add3(A, G.scale3(dir, tP)) : null;

      // Construct piercing points step-by-step
      if (PH) {
        sb.addPoint('Horizontalni prodor PH (z = 0)', "Presjek a'' sa x-osom → PH''", `Gdje druga projekcija a'' siječe x-osu (z = 0) nalazi se PH''.`, monge.F(PH), "PH''");
        sb.addLine('Horizontalni prodor PH (z = 0)', "Vertikala iz PH'' na a' → PH'", `Spusti okomicu na x-osu do a' → dobijaš horizontalni prodor PH'!`, monge.F(PH), monge.H(PH), 'construction', '', { tool: 'setsquare', perp: { at: monge.F(PH), a: xA, b: xB, label: '⊥ x' } });
        sb.addPoint('Horizontalni prodor PH (z = 0)', "Označi PH'", `Prva projekcija horizontalnog prodora.`, monge.H(PH), "PH'");
        sb.addPoint('Horizontalni prodor PH (z = 0)', "Označi PH''' na x-osi", `Presjek a''' sa x-osom daje PH'''.`, P3(PH), "PH'''");
      }
      if (PF) {
        sb.addPoint('Frontalni prodor PF (y = 0)', "Presjek a' sa x-osom → PF'", `Gdje prva projekcija a' siječe x-osu (y = 0) nalazi se PF'.`, monge.H(PF), "PF'");
        sb.addLine('Frontalni prodor PF (y = 0)', "Vertikala iz PF' na a'' → PF''", `Podigni okomicu na x-osu do a'' → dobijaš frontalni prodor PF''!`, monge.H(PF), monge.F(PF), 'construction', '', { tool: 'setsquare', perp: { at: monge.H(PF), a: xA, b: xB, label: '⊥ x' } });
        sb.addPoint('Frontalni prodor PF (y = 0)', "Označi PF''", `Druga projekcija frontalnog prodora.`, monge.F(PF), "PF''");
        sb.addPoint('Frontalni prodor PF (y = 0)', "Označi PF''' na z-osi", `Presjek a''' sa vertikalnom osom daje PF'''.`, P3(PF), "PF'''");
      }
      if (PP) {
        sb.addPoint('Profilni prodor PP (x = 0)', "Presjek a'' sa vertikalnom osom → PP''", `Gdje a'' siječe vertikalnu osu (x = 0) nalazi se PP''.`, monge.F(PP), "PP''");
        sb.addPoint('Profilni prodor PP (x = 0)', "Presjek a' sa vertikalnom osom → PP'", `Gdje a' siječe vertikalnu osu (x = 0) nalazi se PP'.`, monge.H(PP), "PP'");
        sb.addLine('Profilni prodor PP (x = 0)', "Horizontala iz PP'' na a''' → PP'''", `Iz PP'' povuci horizontalu do a''' → dobijaš profilni prodor PP'''!`, monge.F(PP), P3(PP), 'construction', '', { tool: 'ruler', parallel: { a: xA, b: xB, label: '∥ x' } });
        sb.addPoint('Profilni prodor PP (x = 0)', "Označi PP'''", `Treća projekcija profilnog prodora.`, P3(PP), "PP'''");
      }

      // Draw exact visibility of a', a'', a''' (a' visible when z > 0, a'' visible when y > 0, a''' visible when x > 0!)
      const emitLineVis = (projName, projFn, visTest, cutsRaw) => {
        const cuts = [tMin, ...cutsRaw.filter(v => v !== null && isFinite(v)).sort((u, v) => u - v), tMax];
        for (let i = 0; i < cuts.length - 1; i++) {
          const tm = (cuts[i] + cuts[i + 1]) / 2;
          const mid = G.add3(A, G.scale3(dir, tm));
          const vis = visTest(mid);
          sb.addLine(`Vidljivost ${projName}`, `${projName} (${vis ? 'vidljivi' : 'nevidljivi'} dio ${i + 1})`, vis ? `Ovaj dio prave je vidljiv u ${projName} (puna debela linija).` : `Ovaj dio je zaklonjen neprovidnom ravni (isprekidana linija).`, projFn(G.add3(A, G.scale3(dir, cuts[i]))), projFn(G.add3(A, G.scale3(dir, cuts[i + 1]))), vis ? 'visible' : 'hidden', i === cuts.length - 2 ? projName : '', { tool: 'ruler' });
        }
      };
      emitLineVis("a'", p => monge.H(p), p => p.z >= 0 && p.x >= 0 && p.y >= 0 ? true : (p.z >= 0), [tH]);
      emitLineVis("a''", p => monge.F(p), p => p.y >= 0, [tF]);
      emitLineVis("a'''", p => P3(p), p => p.x >= 0, [tP]);

      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 3.32–3.36: Intersection of two triangles ABC and DEF + exact visibility ----
    if (sp.kind === 'triangle_intersection') {
      sb.addMongeAxes(45, 175, 120, 105);
      const T1 = [sp.A, sp.B, sp.C], N1 = ['A', 'B', 'C'];
      const T2 = [sp.D, sp.E, sp.F], N2 = ['D', 'E', 'F'];
      const xA = { x: monge.x0 - 40, y: monge.y0 }, xB = { x: monge.x0 + 160, y: monge.y0 };

      N1.forEach((nm, i) => sb.addMongePoint('Trougao ABC', nm, T1[i], true));
      N2.forEach((nm, i) => sb.addMongePoint('Trougao DEF', nm, T2[i], true));

      // Draw construction outlines first
      const drawTri = (ph, pts, names, projFn, suf) => {
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3;
          sb.addLine(ph, `Stranica ${names[i]}${suf}–${names[j]}${suf}`, `Spoji ${names[i]}${suf} i ${names[j]}${suf} tankom linijom.`, projFn(pts[i]), projFn(pts[j]), 'construction', '', { tool: 'ruler' });
        }
      };
      drawTri('Trougao ABC', T1, N1, p => monge.H(p), "'");
      drawTri('Trougao ABC', T1, N1, p => monge.F(p), "''");
      drawTri('Trougao DEF', T2, N2, p => monge.H(p), "'");
      drawTri('Trougao DEF', T2, N2, p => monge.F(p), "''");

      // Exact 3D edge-vs-triangle piercing test
      function pointInTri3D(Ppt, A, B, C) {
        const v0 = G.sub3(C, A), v1 = G.sub3(B, A), v2 = G.sub3(Ppt, A);
        const d00 = G.dot3(v0, v0), d01 = G.dot3(v0, v1), d02 = G.dot3(v0, v2);
        const d11 = G.dot3(v1, v1), d12 = G.dot3(v1, v2);
        const inv = 1 / (d00 * d11 - d01 * d01);
        const u = (d11 * d02 - d01 * d12) * inv;
        const v = (d00 * d12 - d01 * d02) * inv;
        return u >= -1e-4 && v >= -1e-4 && (u + v) <= 1.0001;
      }
      function intersectSegTri(P1, P2, tri) {
        const n = G.cross3(G.sub3(tri[1], tri[0]), G.sub3(tri[2], tri[0]));
        const dir = G.sub3(P2, P1);
        const den = G.dot3(n, dir);
        if (Math.abs(den) < 1e-6) return null;
        const t = G.dot3(n, G.sub3(tri[0], P1)) / den;
        if (t < -1e-4 || t > 1.0001) return null;
        const X = G.add3(P1, G.scale3(dir, t));
        return pointInTri3D(X, tri[0], tri[1], tri[2]) ? { pt: X, t } : null;
      }

      const hits = [];
      const checkEdges = (srcT, srcN, dstT, dstN, triTag) => {
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3;
          const res = intersectSegTri(srcT[i], srcT[j], dstT);
          if (res && !hits.some(h => G.dist3(h.pt, res.pt) < 0.3)) {
            hits.push({ pt: res.pt, edgeName: `${srcN[i]}${srcN[j]}`, edgeA: srcT[i], edgeB: srcT[j], dstT, dstN, triTag });
          }
        }
      };
      checkEdges(T1, N1, T2, N2, 'DEF');
      checkEdges(T2, N2, T1, N1, 'ABC');

      // Explicit Monge auxiliary projecting plane construction for each piercing point P1, P2!
      hits.forEach((h, idx) => {
        const pName = `P${idx + 1}`;
        const ph = `Prodor ${pName} (${h.edgeName} ∩ ${h.triTag})`;
        // Find where edge projection in F'' crosses edges of dstT in F'' -> auxiliary points 1'', 2''!
        const eFA = monge.F(h.edgeA), eFB = monge.F(h.edgeB);
        const auxHits = [];
        for (let k = 0; k < 3; k++) {
          const m = (k + 1) % 3;
          const dA = monge.F(h.dstT[k]), dB = monge.F(h.dstT[m]);
          const x2 = G.intersectLines2(eFA, eFB, dA, dB);
          if (x2) {
            const s = G.dot2(G.sub2(x2, dA), G.sub2(dB, dA)) / (G.dot2(G.sub2(dB, dA), G.sub2(dB, dA)) || 1);
            if (s >= -0.02 && s <= 1.02) {
              const p3d = G.add3(h.dstT[k], G.scale3(G.sub3(h.dstT[m], h.dstT[k]), s));
              auxHits.push({ ptF: x2, ptH: monge.H(p3d), edge: `${h.dstN[k]}${h.dstN[m]}` });
            }
          }
        }
        if (auxHits.length >= 2) {
          const a1 = auxHits[0], a2 = auxHits[1];
          const n1 = `${2 * idx + 1}`, n2 = `${2 * idx + 2}`;
          sb.addPoint(ph, `Presjek ${n1}'' = ${h.edgeName}'' ∩ ${a1.edge}''`, `Kroz ${h.edgeName}'' postavi 2. projicirajuću pomoćnu ravninu — prvi presjek sa ${h.triTag} je ${n1}''.`, a1.ptF, `${n1}''`);
          sb.addLine(ph, `Spusti ${n1}'' na ${a1.edge}' → ${n1}'`, `Iz ${n1}'' spusti vertikalu (⊥ x) na ${a1.edge}' → ${n1}'.`, a1.ptF, a1.ptH, 'construction', '', { tool: 'setsquare', perp: { at: { x: a1.ptF.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' } });
          sb.addPoint(ph, `Presjek ${n2}'' = ${h.edgeName}'' ∩ ${a2.edge}''`, `Drugi presjek pomoćne ravnine sa trouglom ${h.triTag} je ${n2}''.`, a2.ptF, `${n2}''`);
          sb.addLine(ph, `Spusti ${n2}'' na ${a2.edge}' → ${n2}'`, `Iz ${n2}'' spusti vertikalu (⊥ x) na ${a2.edge}' → ${n2}'.`, a2.ptF, a2.ptH, 'construction', '', { tool: 'setsquare', perp: { at: { x: a2.ptF.x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' } });
          sb.addLine(ph, `Presječnica ${n1}'${n2}' → presjek sa ${h.edgeName}' daje ${pName}'`, `Spoji ${n1}' i ${n2}' — gdje presiječe ${h.edgeName}' nalazi se tačan prodor ${pName}'!`, a1.ptH, a2.ptH, 'trace', '', { tool: 'ruler' });
        }
        sb.addPoint(ph, `Označi prodor ${pName}'`, `Prva projekcija prodora ${pName} stranice ${h.edgeName} kroz trougao ${h.triTag}.`, monge.H(h.pt), `${pName}'`);
        sb.addLine(ph, `Podigni vertikalu iz ${pName}' na ${h.edgeName}'' → ${pName}''`, `Iz ${pName}' podigni okomicu (⊥ x) na ${h.edgeName}'' → ${pName}''!`, monge.H(h.pt), monge.F(h.pt), 'construction', '', { tool: 'setsquare', perp: { at: { x: monge.H(h.pt).x, y: monge.y0 }, a: xA, b: xB, label: '⊥ x' } });
        sb.addPoint(ph, `Označi prodor ${pName}''`, `Druga projekcija prodora ${pName}.`, monge.F(h.pt), `${pName}''`);
      });

      if (hits.length >= 2) {
        sb.addLine('Presječna duž P1P2', "Spoji presječnicu P1'–P2' u 1. projekciji", `Spoji prodore P1' i P2' punom debelom linijom — to je presjek trouglova u H!`, monge.H(hits[0].pt), monge.H(hits[1].pt), 'visible', '', { tool: 'ruler' });
        sb.addLine('Presječna duž P1P2', "Spoji presječnicu P1''–P2'' u 2. projekciji", `Spoji prodore P1'' i P2'' punom debelom linijom — to je presjek trouglova u F!`, monge.F(hits[0].pt), monge.F(hits[1].pt), 'visible', '', { tool: 'ruler' });
      }

      // Exact depth-split visibility for every edge of both triangles in H' and F''!
      function emitOccludedEdges(phase, projName, projFn, depthOf) {
        const evalTriDepth = (pt2, tri) => {
          const p0 = projFn(tri[0]), p1 = projFn(tri[1]), p2 = projFn(tri[2]);
          const den = (p1.y - p2.y) * (p0.x - p2.x) + (p2.x - p1.x) * (p0.y - p2.y);
          if (Math.abs(den) < 1e-6) return null;
          const w0 = ((p1.y - p2.y) * (pt2.x - p2.x) + (p2.x - p1.x) * (pt2.y - p2.y)) / den;
          const w1 = ((p2.y - p0.y) * (pt2.x - p2.x) + (p0.x - p2.x) * (pt2.y - p2.y)) / den;
          const w2 = 1 - w0 - w1;
          if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) return null;
          return w0 * depthOf(tri[0]) + w1 * depthOf(tri[1]) + w2 * depthOf(tri[2]);
        };
        const allSpecs = [[T1, N1, T2], [T2, N2, T1]];
        allSpecs.forEach(([srcT, srcN, otherT]) => {
          for (let i = 0; i < 3; i++) {
            const j = (i + 1) % 3;
            const A3 = srcT[i], B3 = srcT[j];
            const A2 = projFn(A3), B2 = projFn(B3);
            const ts = [0, 1];
            // Split at apparent crossings with other triangle's edges AND intersection segment
            for (let k = 0; k < 3; k++) {
              const m = (k + 1) % 3;
              const C2 = projFn(otherT[k]), D2 = projFn(otherT[m]);
              const X = G.intersectLines2(A2, B2, C2, D2);
              if (X) {
                const t = G.dot2(G.sub2(X, A2), G.sub2(B2, A2)) / (G.dot2(G.sub2(B2, A2), G.sub2(B2, A2)) || 1);
                const s = G.dot2(G.sub2(X, C2), G.sub2(D2, C2)) / (G.dot2(G.sub2(D2, C2), G.sub2(D2, C2)) || 1);
                if (t > 0.01 && t < 0.99 && s >= -0.01 && s <= 1.01) ts.push(t);
              }
            }
            hits.forEach(h => {
              if (h.edgeName === `${srcN[i]}${srcN[j]}`) {
                const t = G.dist3(A3, h.pt) / (G.dist3(A3, B3) || 1);
                if (t > 0.01 && t < 0.99) ts.push(t);
              }
            });
            ts.sort((u, v) => u - v);
            for (let k = 0; k < ts.length - 1; k++) {
              if (ts[k + 1] - ts[k] < 0.015) continue;
              const tm = (ts[k] + ts[k + 1]) / 2;
              const mid3 = G.add3(A3, G.scale3(G.sub3(B3, A3), tm));
              const mid2 = projFn(mid3);
              const dOther = evalTriDepth(mid2, otherT);
              const vis = (dOther === null) || (depthOf(mid3) >= dOther - 0.15);
              const p1 = projFn(G.add3(A3, G.scale3(G.sub3(B3, A3), ts[k])));
              const p2 = projFn(G.add3(A3, G.scale3(G.sub3(B3, A3), ts[k + 1])));
              sb.addLine(phase, `${vis ? 'Vidljivi' : 'Nevidljivi'} dio brida ${srcN[i]}${srcN[j]} (${projName})`, vis ? `Ovaj dio brida ${srcN[i]}${srcN[j]} je ispred drugog trougla (puna linija).` : `Ovaj dio brida ${srcN[i]}${srcN[j]} je zaklonjen drugim trouglom (isprekidana linija).`, p1, p2, vis ? 'visible' : 'hidden', '', { tool: 'ruler' });
            }
          }
        });
      }
      emitOccludedEdges('Vidljivost u 1. projekciji (H)', 'H', p => monge.H(p), p => p.z);
      emitOccludedEdges('Vidljivost u 2. projekciji (F)', 'F', p => monge.F(p), p => p.y);
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    // ---- 3.40–3.46: Intersection of 2 or 3 opaque planes in 1st octant (oblique -xy=30°) ----
    if (sp.kind === 'oblique_planes') {
      const ob = sb.addObliqueAxes(98, 92, 108, sp.angleDeg || 30, sp.yScale || 1, true);
      // Convert each plane spec into exact (n, d) and clip its polygon to the 1st octant box [0,bx]x[0,by]x[0,bz]
      function buildPlaneEq(pl) {
        if (pl.pts) {
          const [A, B, C] = pl.pts;
          const n = G.norm3(G.cross3(G.sub3(B, A), G.sub3(C, A)));
          return { n, d: G.dot3(n, A) };
        }
        const [ex, ey, ez] = pl.intercepts;
        return M.planeEqFromE({ ex, ey, ez });
      }
      function clipPlaneToBox(eq, box) {
        const [bx, by, bz] = box;
        const corners = [
          {x:0,y:0,z:0},{x:bx,y:0,z:0},{x:bx,y:by,z:0},{x:0,y:by,z:0},
          {x:0,y:0,z:bz},{x:bx,y:0,z:bz},{x:bx,y:by,z:bz},{x:0,y:by,z:bz}
        ];
        const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
        const pts = [];
        edges.forEach(([i, j]) => {
          const a = corners[i], b = corners[j];
          const da = G.dot3(eq.n, a) - eq.d, db = G.dot3(eq.n, b) - eq.d;
          if (Math.abs(da) < 1e-4) pts.push(a);
          if (Math.abs(db) < 1e-4) pts.push(b);
          if (da * db < 0) {
            const t = da / (da - db);
            pts.push(G.add3(a, G.scale3(G.sub3(b, a), t)));
          }
        });
        // Deduplicate & sort CCW around centroid in plane!
        const uniq = [];
        pts.forEach(p => { if (!uniq.some(q => G.dist3(p, q) < 0.3)) uniq.push(p); });
        if (uniq.length < 3) return uniq;
        const cent = uniq.reduce((acc, p) => G.add3(acc, p), { x: 0, y: 0, z: 0 });
        cent.x /= uniq.length; cent.y /= uniq.length; cent.z /= uniq.length;
        const u = G.norm3(G.sub3(uniq[0], cent));
        const v = G.norm3(G.cross3(eq.n, u));
        uniq.sort((p1, p2) => Math.atan2(G.dot3(G.sub3(p1, cent), v), G.dot3(G.sub3(p1, cent), u)) - Math.atan2(G.dot3(G.sub3(p2, cent), v), G.dot3(G.sub3(p2, cent), u)));
        return uniq;
      }
      function intersectPolyWithPlane(poly, eq) {
        const hits = [];
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length];
          const da = G.dot3(eq.n, a) - eq.d, db = G.dot3(eq.n, b) - eq.d;
          if (Math.abs(da) < 1e-3) hits.push(a);
          else if (da * db <= 0 && Math.abs(da - db) > 1e-6) {
            const t = da / (da - db);
            if (t >= -1e-3 && t <= 1.001) hits.push(G.add3(a, G.scale3(G.sub3(b, a), t)));
          }
        }
        const uniq = [];
        hits.forEach(p => { if (!uniq.some(q => G.dist3(p, q) < 0.3)) uniq.push(p); });
        return uniq;
      }

      const built = sp.planes.map(pl => {
        const eq = buildPlaneEq(pl);
        const poly = clipPlaneToBox(eq, pl.box || [100, 100, 100]);
        return { name: pl.name, eq, poly, spec: pl };
      });

      // Step-by-step draw each plane's traces / boundary edges in 1st octant!
      built.forEach(pl => {
        const ph = `Tragovi ravni ${pl.name} u 1. oktantu`;
        const poly = pl.poly;
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length];
          const onH = Math.abs(a.z) < 0.5 && Math.abs(b.z) < 0.5;
          const onF = Math.abs(a.y) < 0.5 && Math.abs(b.y) < 0.5;
          const onP = Math.abs(a.x) < 0.5 && Math.abs(b.x) < 0.5;
          const tLbl = onH ? `${pl.name.toLowerCase()}H` : (onF ? `${pl.name.toLowerCase()}F` : (onP ? `${pl.name.toLowerCase()}P` : ''));
          sb.addLine(ph, tLbl ? `Povuci trag ${tLbl} ravni ${pl.name}` : `Granična ivica ravni ${pl.name}`, `Nacrtaj ${tLbl ? `trag ${tLbl}` : 'graničnu ivicu'} ravni ${pl.name} u prvom oktantu.`, ob.project(a), ob.project(b), tLbl ? 'trace' : 'visible', tLbl, { tool: 'ruler' });
        }
      });

      // Pairwise intersection lines of planes clipped to BOTH polygons!
      let ptIdx = 1;
      for (let i = 0; i < built.length; i++) {
        for (let j = i + 1; j < built.length; j++) {
          const A = built[i], B = built[j];
          const segA = intersectPolyWithPlane(A.poly, B.eq);
          const segB = intersectPolyWithPlane(B.poly, A.eq);
          if (segA.length >= 2 && segB.length >= 2) {
            const u = G.norm3(G.sub3(segA[1], segA[0]));
            const o0 = segA[0];
            const tA = segA.map(p => G.dot3(G.sub3(p, o0), u)).sort((a, b) => a - b);
            const tB = segB.map(p => G.dot3(G.sub3(p, o0), u)).sort((a, b) => a - b);
            const tLo = Math.max(tA[0], tB[0]);
            const tHi = Math.min(tA[tA.length - 1], tB[tB.length - 1]);
            if (tHi - tLo > 0.5) {
              const p1 = G.add3(o0, G.scale3(u, tLo));
              const p2 = G.add3(o0, G.scale3(u, tHi));
              const ph = `Presječnica ravni ${A.name} ∩ ${B.name}`;
              sb.addPoint(ph, `Presjek tragova → tačka ${ptIdx}`, `Presjek odgovarajućih tragova ravni ${A.name} i ${B.name} daje tačku ${ptIdx}.`, ob.project(p1), `${ptIdx}`);
              sb.addPoint(ph, `Drugi presjek tragova → tačka ${ptIdx + 1}`, `Druga tačka presječnice ravni ${A.name} i ${B.name}.`, ob.project(p2), `${ptIdx + 1}`);
              sb.addLine(ph, `Spoji presječnicu ${ptIdx}–${ptIdx + 1} (${A.name} ∩ ${B.name})`, `Spoji tačke ${ptIdx} i ${ptIdx + 1} punom debelom linijom — to je presjek ravni ${A.name} i ${B.name}!`, ob.project(p1), ob.project(p2), 'visible', '', { tool: 'ruler' });
              ptIdx += 2;
            }
          }
        }
      }

      // Triple intersection point M = R ∩ S ∩ T (if 3 planes!)
      if (built.length === 3) {
        const n1 = built[0].eq.n, n2 = built[1].eq.n, n3 = built[2].eq.n;
        const det = G.dot3(n1, G.cross3(n2, n3));
        if (Math.abs(det) > 1e-5) {
          const M3 = G.scale3(
            G.add3(
              G.add3(G.scale3(G.cross3(n2, n3), built[0].eq.d), G.scale3(G.cross3(n3, n1), built[1].eq.d)),
              G.scale3(G.cross3(n1, n2), built[2].eq.d)
            ),
            1 / det
          );
          if (M3.x >= -1 && M3.y >= -1 && M3.z >= -1 && M3.x <= 120 && M3.y <= 120 && M3.z <= 120) {
            sb.addPoint('Zajednička tačka M = R ∩ S ∩ T', `Označi zajedničku tačku M(${G.fmt(M3.x)}, ${G.fmt(M3.y)}, ${G.fmt(M3.z)})`, `Sve tri presječnice se sijeku u jednoj zajedničkoj tački M!`, ob.project(M3), 'M', 'origin');
          }
        }
      }
      return { title: task.title, notes, monge, steps: sb.steps };
    }

    throw new Error(`Nepoznat tip Ch3 zadatka: ${sp.kind}`);
  }

  // ========================================================================
  // IV GRAFIČKI RAD DODATNI: 4.2 (IKOSAEDAR) & 4.6 (ROTACIJA DO PRAVCA s)
  // ========================================================================
  function solveCh4Extra(task) {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy);
    const sb = SB.create(monge);
    const sp = task.spec;

    if (sp.kind === 'icosahedron_2t') {
      // Regular icosahedron with vertical long diagonal (⊥ H), edge BC in lower pentagon ring (z = 10)
      const B = sp.B, C = sp.C;
      const a = G.dist3(B, C);
      const Rring = a / (2 * Math.sin(Math.PI / 5)); // circumradius of regular pentagon of side a
      const ap = Rring * Math.cos(Math.PI / 5);
      const midBC = G.scale3(G.add3(B, C), 0.5);
      const uBC = G.norm2({ x: C.x - B.x, y: C.y - B.y });
      // Center of pentagon in H: shift left toward -x (Slika 4.2 has center to the left of vertical BC!)
      let nIn = G.perp2(uBC);
      if (nIn.x > 0) nIn = G.scale2(nIn, -1);
      const cx = midBC.x + nIn.x * ap;
      const cy = midBC.y + nIn.y * ap;
      // Height relations of regular icosahedron with circumradius R_ico = a * sqrt(10 + 2*sqrt(5)) / 4:
      // Actually in vertex-up orientation:
      //   Bottom pole A at z0 = z_low - hCap
      //   Lower pentagon ring (5 verts: B, C, D, E, F) at z_low = B.z
      //   Upper pentagon ring (5 verts rotated by 36°: G, H, I, J, K) at z_high = z_low + hMid
      //   Top pole L at z_top = z_high + hCap
      // Exact lengths: Rring = a / (2*sin(36°)), hCap = sqrt(a^2 - Rring^2),
      //                hMid = sqrt(a^2 - (2*Rring*sin(18°))^2)... wait: exact icosahedron edge between lower & upper ring:
      //   angle diff = 36° => horiz dist^2 = 2*Rring^2*(1 - cos 36°), so hMid = sqrt(a^2 - 2*Rring^2*(1 - cos 36°))!
      const hCap = Math.sqrt(Math.max(1, a * a - Rring * Rring));
      const dHoriz2 = 2 * Rring * Rring * (1 - Math.cos(Math.PI / 5));
      const hMid = Math.sqrt(Math.max(1, a * a - dHoriz2));
      const zLow = B.z;
      const zBot = zLow - hCap;
      const zHigh = zLow + hMid;
      const zTop = zHigh + hCap;

      const angB = Math.atan2(B.y - cy, B.x - cx);
      const angC = Math.atan2(C.y - cy, C.x - cx);
      const dirStep = Math.sin(angC - angB) >= 0 ? 1 : -1;

      const verts = [{ x: cx, y: cy, z: zBot }]; // 0: A (bottom pole)
      const names = ['A'];
      const lowNames = ['B', 'C', 'D', 'E', 'F'];
      const hiNames = ['G', 'H', 'I', 'J', 'K'];
      for (let i = 0; i < 5; i++) {
        const th = angB + dirStep * i * (2 * Math.PI / 5);
        verts.push({ x: cx + Rring * Math.cos(th), y: cy + Rring * Math.sin(th), z: zLow });
        names.push(lowNames[i]);
      }
      for (let i = 0; i < 5; i++) {
        const th = angB + dirStep * (i + 0.5) * (2 * Math.PI / 5);
        verts.push({ x: cx + Rring * Math.cos(th), y: cy + Rring * Math.sin(th), z: zHigh });
        names.push(hiNames[i]);
      }
      verts.push({ x: cx, y: cy, z: zTop }); // 11: L (top pole)
      names.push('L');

      const faces = [];
      for (let i = 0; i < 5; i++) {
        const n = (i + 1) % 5;
        faces.push([0, 1 + i, 1 + n]);           // 5 bottom faces
        faces.push([1 + i, 1 + n, 6 + i]);       // 5 lower band faces
        faces.push([1 + n, 6 + n, 6 + i]);       // 5 upper band faces
        faces.push([11, 6 + i, 6 + n]);          // 5 top faces
      }

      sb.addMongeAxes(75, 195, 125, 105);
      const ptsH = verts.map(v => monge.H(v));
      const ptsF = verts.map(v => monge.F(v));
      verts.forEach((v, i) => sb.addMongePoint('1. i 2. projekcija ikosaedra', names[i], v, i < 3));
      P.emitEdges(sb, '1. projekcija (H)', ptsH, names, "'", G.computeEdgeVisibility(verts, faces, { x: 0, y: 0, z: 1 }));
      P.emitEdges(sb, '2. projekcija (F)', ptsF, names, "''", G.computeEdgeVisibility(verts, faces, { x: 0, y: 1, z: 0 }));

      // R ⊥ F through M, N
      sb.addMongePoint('Ravan transformacije R⊥F (osa 2×3)', 'M', sp.M, true);
      sb.addMongePoint('Ravan transformacije R⊥F (osa 2×3)', 'N', sp.N, true);
      const [ax23A, ax23B] = G.extendSeg2(monge.F(sp.M), monge.F(sp.N), 20, 45);
      sb.addLine('Ravan transformacije R⊥F (osa 2×3)', "Povuci osu 2×3 kroz M'' i N''", `Spoji M'' i N'' — osa prve transformacije 2×3.`, ax23A, ax23B, 'axis', '2×3', { tool: 'ruler' });

      const u23 = G.norm2(G.sub2(ax23B, ax23A));
      let n23 = G.perp2(u23);
      const cF = ptsF[0];
      if (G.dot2(G.sub2(cF, G.footOnLine2(cF, ax23A, ax23B)), n23) > 0) n23 = G.scale2(n23, -1);

      const pts3 = verts.map((v, i) => {
        const foot = G.footOnLine2(ptsF[i], ax23A, ax23B);
        const p3 = G.add2(foot, G.scale2(n23, v.y));
        sb.addLine('3. projekcija (R)', `Okomica iz ${names[i]}'' na 2×3`, `Postavi trokut pod 90° na 2×3 kroz ${names[i]}''.`, ptsF[i], p3, 'construction', '', { tool: 'setsquare', perp: { at: foot, a: ax23A, b: ax23B, label: '⊥ 2×3' } });
        sb.addPoint('3. projekcija (R)', `Prenesi y(${names[i]}) = ${G.fmt(v.y)} mm šestarom → ${names[i]}'''`, `Uzmi šestarom y(${names[i]}) iz 1. projekcije i prenesi od 2×3 → ${names[i]}'''.`, p3, `${names[i]}'''`, 'point', {
          measure: { a: monge.X(v.x), b: ptsH[i], label: `UZMI y=${G.fmt(Math.abs(v.y))} mm`, tool: 'compass', to: p3, destA: foot, destB: p3 }
        });
        return p3;
      });
      P.emitEdges(sb, '3. projekcija (R)', pts3, names, "'''", G.computeEdgeVisibility(verts, faces, { x: -n23.x, y: 0, z: n23.y }));

      // Q ⊥ R through P, S
      sb.addMongePoint('Ravan transformacije Q⊥R (osa 3×4)', 'P', sp.P, true);
      sb.addMongePoint('Ravan transformacije Q⊥R (osa 3×4)', 'S', sp.S, true);
      const footP = G.footOnLine2(monge.F(sp.P), ax23A, ax23B);
      const P3 = G.add2(footP, G.scale2(n23, sp.P.y));
      const footS = G.footOnLine2(monge.F(sp.S), ax23A, ax23B);
      const S3 = G.add2(footS, G.scale2(n23, sp.S.y));
      sb.addLine('Ravan transformacije Q⊥R (osa 3×4)', "Prenesi P'' na 2×3 → P'''", `Okomica iz P'' na 2×3 i prenos y(P) = ${sp.P.y} mm.`, monge.F(sp.P), P3, 'construction', '', { tool: 'setsquare' });
      sb.addPoint('Ravan transformacije Q⊥R (osa 3×4)', "Označi P'''", `Treća projekcija tačke P.`, P3, "P'''");
      sb.addLine('Ravan transformacije Q⊥R (osa 3×4)', "Prenesi S'' na 2×3 → S'''", `Okomica iz S'' na 2×3 i prenos y(S) = ${sp.S.y} mm.`, monge.F(sp.S), S3, 'construction', '', { tool: 'setsquare' });
      sb.addPoint('Ravan transformacije Q⊥R (osa 3×4)', "Označi S'''", `Treća projekcija tačke S.`, S3, "S'''");

      const [ax34A, ax34B] = G.extendSeg2(P3, S3, 25, 35);
      sb.addLine('Ravan transformacije Q⊥R (osa 3×4)', "Povuci osu 3×4 kroz P''' i S'''", `Spoji P''' i S''' — osa druge transformacije 3×4.`, ax34A, ax34B, 'axis', '3×4', { tool: 'ruler' });

      const u34 = G.norm2(G.sub2(ax34B, ax34A));
      let n34 = G.perp2(u34);
      const cent3 = pts3[0];
      if (G.dot2(G.sub2(cent3, G.footOnLine2(cent3, ax34A, ax34B)), n34) > 0) n34 = G.scale2(n34, -1);

      const pts4 = verts.map((v, i) => {
        const foot23 = G.footOnLine2(ptsF[i], ax23A, ax23B);
        const d23 = G.dot2(G.sub2(ptsF[i], foot23), G.scale2(n23, -1));
        const foot34 = G.footOnLine2(pts3[i], ax34A, ax34B);
        const p4 = G.add2(foot34, G.scale2(n34, d23));
        sb.addLine('4. projekcija (Q)', `Okomica iz ${names[i]}''' na 3×4`, `Postavi trokut pod 90° na 3×4 kroz ${names[i]}'''.`, pts3[i], p4, 'construction', '', { tool: 'setsquare', perp: { at: foot34, a: ax34A, b: ax34B, label: '⊥ 3×4' } });
        sb.addPoint('4. projekcija (Q)', `Prenesi udaljenost od 2×3 (${G.fmt(Math.abs(d23))} mm) → ${names[i]}ᴵⱽ`, `Uzmi šestarom udaljenost od 2×3 do ${names[i]}'' i prenesi od 3×4 → ${names[i]}ᴵⱽ.`, p4, `${names[i]}ᴵⱽ`, 'point', {
          measure: { a: foot23, b: ptsF[i], label: `UZMI d=${G.fmt(Math.abs(d23))} mm`, tool: 'compass', to: p4, destA: foot34, destB: p4 }
        });
        return p4;
      });
      const c1 = G.dot2(n34, u23), c2 = G.dot2(n34, n23);
      P.emitEdges(sb, '4. projekcija (Q)', pts4, names, 'ᴵⱽ', G.computeEdgeVisibility(verts, faces, { x: -c1 * u23.x, y: -c2, z: c1 * u23.y }));
      return { title: task.title, monge, steps: sb.steps };
    }

    if (sp.kind === 'rot_frontala_view_s') {
      // Zadatak 4.6: Rotate truncated prism around frontala f(M, -30°) until viewing direction s(R,S) becomes perpendicular to F!
      // In 3rd projection (along frontala f), direction s''' projects to vector s3Dir.
      // Rotating s3Dir until it becomes perpendicular to F (i.e. parallel to +y / n23!) gives the exact rotation angle!
      const { verts, names, R, S, M: Mpt, N, axisAngle } = sp;
      const faces = [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];

      // Compute exact rotation angle in 3rd projection
      const aRad = G.deg2rad(Math.abs(axisAngle));
      const fDir2D = { x: -Math.cos(aRad), y: -Math.sin(aRad) };
      let u23 = G.perp2(fDir2D);
      if (u23.x < 0) u23 = G.scale2(u23, -1);
      const n23 = fDir2D;

      const sF_R = monge.F(R), sF_S = monge.F(S);
      const axA = monge.F(N), axB = G.add2(axA, G.scale2(u23, 140));
      const R3 = G.add2(G.footOnLine2(sF_R, axA, axB), G.scale2(n23, R.y));
      const S3 = G.add2(G.footOnLine2(sF_S, axA, axB), G.scale2(n23, S.y));
      const sVec3 = G.norm2(G.sub2(S3, R3));
      // Target direction: perpendicular to F means parallel to n23 (viewing along y-axis in 3rd proj -> actually perpendicular to 2x3 or along F normal!)
      // Angle from sVec3 to n23:
      const curAng = Math.atan2(sVec3.y, sVec3.x);
      const tgtAng = Math.atan2(-n23.y, -n23.x);
      let dAng = G.rad2deg(tgtAng - curAng);
      while (dAng > 180) dAng -= 360;
      while (dAng < -180) dAng += 360;

      // Delegate cleanly to KGSolverTransformacija.solveRotationFrontala with exact computed angle + explicit solid!
      const parsed = {
        type: 'rotation_frontala',
        solid: 'prizma',
        nSides: 4,
        origin: task.origin,
        axisAngle,
        rotAngle: Math.round(-dAng * 10) / 10,
        points: {
          A: verts[0], B: verts[1], C: verts[2], D: verts[3],
          E: verts[4], F: verts[5], G: verts[6], H: verts[7],
          M: Mpt, N
        }
      };
      const sol = window.KGSolverTransformacija.solveRotationFrontala(parsed);
      sol.title = `${task.title} (ugao rotacije φ = ${G.fmt(parsed.rotAngle)}°)`;
      return sol;
    }

    throw new Error(`Nepoznat Ch4 extra zadatak: ${sp.kind}`);
  }

  // ========================================================================
  // V GRAFIČKI RAD DODATNI: 5.3 (PRIZMA UPISANA KRUŽNICA) & 5.9 (OKTAEDAR BRID NA p)
  // ========================================================================
  function solveCh5Extra(task) {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy);
    const sb = SB.create(monge);
    const sp = task.spec;

    if (sp.kind === 'prism_inscribed_edge_H') {
      // Zadatak 5.3: 5-sided upright prism in E(10,32,-8), S(25,43,-), inscribed r=30, v=85, one edge ∥ H (i.e. ∥ eH'!)
      const E = sp.planeE, nSides = sp.nSides || 5, rIn = sp.rIn || 30, v = sp.v || 85;
      const S = G.solvePointOnPlane(E, sp.rawS);
      const nPl = G.planeNormal(E);
      const uH3 = G.norm3({ x: -nPl.y, y: nPl.x, z: 0 }); // direction ∥ eH'
      const vSlope = G.norm3(G.cross3(nPl, uH3));
      const Rcirc = rIn / Math.cos(Math.PI / nSides);
      // Place edge AB parallel to uH3 -> vertex A at angle (-pi/2 - pi/n) from vSlope!
      const half = Math.PI / nSides;
      const A = G.add3(S, G.add3(G.scale3(vSlope, -Rcirc * Math.cos(half)), G.scale3(uH3, -Rcirc * Math.sin(half))));
      const parsed = {
        type: 'solid_in_plane',
        label: task.title,
        solid: 'prizma',
        nSides,
        baseMode: 'center_SA',
        origin: task.origin,
        planeE: E,
        points: { S: sp.rawS, A: { x: A.x, y: A.y, z: null } },
        v
      };
      return P.solveSolidInPlane(parsed);
    }

    if (sp.kind === 'octahedron_edge_center') {
      // Zadatak 5.9: Regular octahedron with one edge AB on p(M,N) and center S(35,23,26)!
      // In a regular octahedron of edge a: distance from center S to midpoint K of ANY edge AB is a / sqrt(2)!
      // Wait: vertices of octahedron (±R,0,0),(0,±R,0),(0,0,±R) have a = R*sqrt(2), midpoint of (R,0,0)-(0,R,0) is (R/2,R/2,0) at distance R/sqrt(2) = a/2 from S!
      // YES!! Distance |SK| = a / 2! So a = 2 * |SK|, and R = a / sqrt(2) = |SK| * sqrt(2)!
      // And the square equatorial plane containing edge AB and center S?
      // Wait: S and edge AB lie in the diagonal plane through S, A, B — which IS a square cross-section ABCD!
      // Let's verify: in octahedron (±R,0,0),(0,±R,0),(0,0,±R), the 4 vertices (R,0,0), (0,R,0), (-R,0,0), (0,-R,0) form a SQUARE of side a = R*sqrt(2) centered at S(0,0,0), and the distance from S to edge AB IS a/2!!
      // And the remaining 2 poles E, F lie on the normal to plane(S, AB) through S at distance ±R = ±a/sqrt(2)!!
      // BOOM! That's IDENTICAL to Kocka 2's base square ABCD + 2 poles E, F at ±R along normal!!
      const Mpt = sp.M, Npt = sp.N, S = sp.S;
      const uP = G.norm3(G.sub3(Npt, Mpt));
      const K = M.footOnLine3(S, Mpt, Npt);
      const ap = G.dist3(S, K);
      const a = 2 * ap;
      const R = a / Math.SQRT2;
      const uPerp = G.norm3(G.sub3(K, S));
      let nPl = G.norm3(G.cross3(uP, uPerp));
      if (nPl.z < 0) nPl = G.scale3(nPl, -1);

      const A = G.add3(K, G.scale3(uP, -ap));
      const B = G.add3(K, G.scale3(uP, ap));
      const C = G.add3(S, G.add3(G.scale3(uPerp, -ap), G.scale3(uP, ap)));
      const D = G.add3(S, G.add3(G.scale3(uPerp, -ap), G.scale3(uP, -ap)));
      const E = G.add3(S, G.scale3(nPl, R));
      const F = G.add3(S, G.scale3(nPl, -R));

      sb.addMongeAxes(85, 165, 125, 130);
      sb.addMongePoint('Zadani pravac p(M,N) i središte S', 'M', Mpt, true);
      sb.addMongePoint('Zadani pravac p(M,N) i središte S', 'N', Npt, true);
      sb.addMongePoint('Zadani pravac p(M,N) i središte S', 'S', S, true);

      const pl = M.emitPlaneFromLineAndPoint(sb, monge, 'Ravnina osnog presjeka E(p, S)', 'p', Mpt, Npt, S, 'E', { lM: 'M', lN: 'N', lA: 'S' });
      const oDir = M.chooseObaranjeDir(monge, S, pl.traces);
      const rabS = M.emitObaranjePoint(sb, monge, 'Obaranje (S) i pravca (p) u (E)', 'S', S, pl.traces, oDir);
      const rabM = M.emitObaranjePoint(sb, monge, 'Obaranje (S) i pravca (p) u (E)', 'M', Mpt, pl.traces, oDir);
      const rabN = M.emitObaranjePoint(sb, monge, 'Obaranje (S) i pravca (p) u (E)', 'N', Npt, pl.traces, oDir);
      const [pT1, pT2] = G.extendSeg2(rabM.pTrue, rabN.pTrue, 18, 18);
      sb.addLine('Obaranje (S) i pravca (p) u (E)', 'Spoji (M)–(N) → oboreni pravac (p)', `Pravac (p) u pravoj veličini na kojem leži brid AB oktaedra.`, pT1, pT2, 'trace', '(p)', { tool: 'ruler' });

      const base = [A, B, C, D];
      const rabK = M.rabbatPoint(monge, K, pl.traces.hA, pl.traces.hB, oDir);
      const rabBase = base.map(pt => M.rabbatPoint(monge, pt, pl.traces.hA, pl.traces.hB, oDir));

      sb.addLine('Prava veličina kvadrata ABCD u (E)', `Okomica iz (S) na (p) → (K) (a/2 = ${G.fmt(ap)} mm)`, `Udaljenost središta S od brida AB iznosi a/2 = ${G.fmt(ap)} mm.`, rabS.pTrue, rabK.pTrue, 'construction', '', { tool: 'setsquare', perp: { at: rabK.pTrue, a: pT1, b: pT2, label: '⊥ (p)' } });
      sb.addArc('Prava veličina kvadrata ABCD u (E)', `Šestarom iz (K) odmjeri a/2 na obje strane → (A), (B)`, `Otvorom a/2 = ${G.fmt(ap)} mm iz (K) po pravcu (p) dobijaš (A) i (B).`, rabK.pTrue, ap, rabBase[0].pTrue, rabBase[1].pTrue, 'arc');
      ['A', 'B', 'C', 'D'].forEach((nm, i) => sb.addPoint('Prava veličina kvadrata ABCD u (E)', `Označi (${nm})`, `Vrh osnog kvadrata oktaedra (a = ${G.fmt(a)} mm, R = ${G.fmt(R)} mm).`, rabBase[i].pTrue, `(${nm})`));
      for (let i = 0; i < 4; i++) sb.addLine('Prava veličina kvadrata ABCD u (E)', `Spoji (${['A','B','C','D'][i]})–(${['A','B','C','D'][(i+1)%4]})`, `Stranica osnog kvadrata.`, rabBase[i].pTrue, rabBase[(i + 1) % 4].pTrue, 'construction', '', { tool: 'ruler' });

      ['A', 'B', 'C', 'D'].forEach((nm, i) => M.emitReturnObaranjePoint(sb, monge, 'Vraćanje kvadrata u 1. projekciju', nm, base[i], pl.traces, oDir));
      const hE = M.emitHeightViaPriklonica(sb, monge, 'Vrhovi oktaedra E i F (h = R)', 'S', 'E', S, E, rabS, pl.traces);
      const hF = M.emitHeightViaPriklonica(sb, monge, 'Vrhovi oktaedra E i F (h = R)', 'S', 'F', S, F, rabS, pl.traces);

      const verts = [A, B, C, D, E, F], names = ['A', 'B', 'C', 'D', 'E', 'F'];
      const faces = [[0,1,4],[1,2,4],[2,3,4],[3,0,4],[0,1,5],[1,2,5],[2,3,5],[3,0,5]];
      P.emitEdges(sb, 'Vidljivost u 1. projekciji (H)', verts.map(v => monge.H(v)), names, "'", G.computeEdgeVisibility(verts, faces, { x: 0, y: 0, z: 1 }));
      ['A', 'B', 'C', 'D'].forEach((nm, i) => M.emitLiftBasePointToF(sb, monge, 'Podizanje u 2. projekciju (F)', nm, base[i], pl.traces, rabBase[i]));
      M.emitLiftTopPointToF(sb, monge, 'Podizanje u 2. projekciju (F)', 'E', E, { fromObaranje: hE });
      M.emitLiftTopPointToF(sb, monge, 'Podizanje u 2. projekciju (F)', 'F', F, { fromObaranje: hF });
      P.emitEdges(sb, 'Vidljivost u 2. projekciji (F)', verts.map(v => monge.F(v)), names, "''", G.computeEdgeVisibility(verts, faces, { x: 0, y: 1, z: 0 }));

      return { title: `${task.title} — a=${G.fmt(a)} mm`, monge, steps: sb.steps, result3D: { names, verts, faces } };
    }

    throw new Error(`Nepoznat Ch5 extra zadatak: ${sp.kind}`);
  }

  function solve(task) {
    const sp = task.spec;
    if (!sp) throw new Error('Nedostaje spec zadatka');
    if (sp.solver === 'planar') return solvePlanar(task);
    if (sp.solver === 'ch3') return solveCh3(task);
    if (sp.solver === 'ch4_extra') return solveCh4Extra(task);
    if (sp.solver === 'ch5_extra') return solveCh5Extra(task);
    throw new Error(`Nepoznat solver u grafickiBasic: ${sp.solver}`);
  }

  return { solve };
})();
