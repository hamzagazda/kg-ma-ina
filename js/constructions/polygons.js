/* ==========================================================================
   polygons.js — pravilni mnogougao u pravoj veličini (2D, na papiru)
   pts = tačne koordinate vrhova redom po kružnici, lab(i) = oznaka vrha i.
   ========================================================================== */

(function (M) {
  const G = window.KGGeom;
  const gd = M.guide;

  const point = (sb, ph, lab, p, desc, guide) => {
    if (!sb.isMarked(p, lab)) sb.addPoint(ph, `Označi ${lab}`, desc, p, lab, 'point', guide || null);
  };

  function emitMidpoint(sb, ph, lab, A, B, aName, bName) {
    point(sb, ph, lab, G.mid2(A, B), `Izmjeri |${aName}${bName}| i nanesi polovinu od ${aName}.`,
      { tool: 'ruler', measure: { a: A, b: B, ratio: 0.5, destA: A, destB: G.mid2(A, B) } });
  }

  // Zraka iz A pod uglom deg prema kraku A–B, sve do tačke T
  function emitRay(sb, ph, title, desc, A, B, T, deg, name, over = 0) {
    const end = over ? G.add2(T, G.scale2(G.norm2(G.sub2(T, A)), over)) : T;
    sb.addLine(ph, title, desc, A, end, 'construction', '', { tool: 'setsquare', angle: { deg, name, a: A, b: B } });
  }

  // Kružnica (C kroz pts[0]) je već nacrtana i pts[0] označen; dobij ostale vrhove
  function emitVerticesOnCircle(sb, ph, C, cName, pts, lab) {
    const n = pts.length;
    const known = i => sb.isMarked(pts[i], lab(i));
    const opp = G.sub2(G.scale2(C, 2), pts[0]);
    const through = (a, b, t, d) => sb.addLine(ph, t, d, a, b, 'construction', '', gd.ruler);
    if (n === 4) {
      if (!known(2)) {
        through(pts[0], pts[2], `Kroz ${lab(0)} i ${cName} povuci prečnik → ${lab(2)}`, `Suprotni vrh kvadrata je na drugom kraju prečnika.`);
        point(sb, ph, lab(2), pts[2], `Presjek prečnika i kružnice.`);
      }
      sb.addLine(ph, `Kroz ${cName} okomica na ${lab(0)}${lab(2)} → ${lab(1)} i ${lab(3)}`, `Dijagonale kvadrata su okomite.`, pts[1], pts[3], 'construction', '', gd.perp(C, pts[0], pts[2], `⊥ ${lab(0)}${lab(2)}`));
      point(sb, ph, lab(1), pts[1], `Presjek okomice i kružnice.`);
      point(sb, ph, lab(3), pts[3], `Presjek okomice i kružnice.`);
      return;
    }
    if (n === 3) {
      const k = sb.freeName('K');
      through(pts[0], opp, `Kroz ${lab(0)} i ${cName} povuci prečnik → ${k}`, `Od njegovog drugog kraja nanosi se poluprečnik.`);
      point(sb, ph, k, opp, `Presjek prečnika i kružnice.`);
      [1, 2].forEach(i => point(sb, ph, lab(i), pts[i], `Od ${k} po kružnici nanesi poluprečnik.`, { tool: 'compass', measure: { a: C, b: pts[0], destA: opp, destB: pts[i] } }));
      return;
    }
    if (!known(1)) {
      if (n === 6) point(sb, ph, lab(1), pts[1], `Stranica šestougla jednaka je poluprečniku.`, { tool: 'compass', measure: { a: C, b: pts[0], destA: pts[0], destB: pts[1] } });
      else {
        through(C, pts[0], `Spoji ${cName} i ${lab(0)}`, `Krak od kojeg mjerimo središnji ugao.`);
        emitRay(sb, ph, `Iz ${cName} pod ${G.fmt(360 / n)}° prema ${lab(0)} → ${lab(1)}`, `Središnji ugao pravilnog ${n}-ugla je 360° : ${n}.`, C, pts[0], pts[1], 360 / n, `360° : ${n}`);
        point(sb, ph, lab(1), pts[1], `Presjek kraka i kružnice.`);
      }
    }
    for (let i = 2; i < n; i++) {
      if (known(i)) continue;
      point(sb, ph, lab(i), pts[i], `Od ${lab(i - 1)} po kružnici nanesi stranicu |${lab(0)}${lab(1)}|.`, { tool: 'compass', measure: { a: pts[0], b: pts[1], destA: pts[i - 1], destB: pts[i] } });
    }
  }

  function emitCircleThrough(sb, ph, C, cName, P, pName) {
    const r = G.dist2(C, P);
    sb.addCircle(ph, `Kružnica oko ${cName} kroz ${pName} (r = ${G.fmt(r)} mm)`, `Na njoj leže svi vrhovi osnove.`, C, r, 'circle', '', { measure: { a: C, b: P, destA: C, destB: P } });
  }

  function emitSides(sb, ph, pts, lab, skip = []) {
    pts.forEach((p, i) => {
      const j = (i + 1) % pts.length;
      if (!skip.includes(i)) sb.addLine(ph, `Spoji ${lab(i)}–${lab(j)}`, `Stranica osnove u pravoj veličini (${G.fmt(G.dist2(p, pts[j]))} mm).`, p, pts[j], 'construction', '', gd.ruler);
    });
  }

  // Središte iz stranice pts[0]–pts[1]
  function emitCenterFromSide(sb, ph, C, cName, pts, lab) {
    const n = pts.length, [A, B] = pts, mid = G.mid2(A, B), k = sb.freeName('K');
    sb.addLine(ph, `Spoji ${lab(0)}–${lab(1)}`, `Zadana stranica osnove.`, A, B, 'construction', '', gd.ruler);
    emitMidpoint(sb, ph, k, A, B, lab(0), lab(1));
    sb.addLine(ph, `Kroz ${k} okomica na ${lab(0)}${lab(1)}`, `Simetrala stranice prolazi kroz središte.`, mid, G.add2(C, G.scale2(G.norm2(G.sub2(C, mid)), 4)), 'construction', '', gd.perp(mid, A, B, `⊥ ${lab(0)}${lab(1)}`));
    const deg = 90 - 180 / n;
    emitRay(sb, ph, `Iz ${lab(0)} pod ${G.fmt(deg)}° prema stranici → ${cName}`, `Ugao između stranice i poluprečnika pravilnog ${n}-ugla.`, A, B, C, deg, `90° − 180° : ${n}`);
    point(sb, ph, cName, C, `Presjek kraka i simetrale.`);
  }

  // Osnova sa jednom stranicom na pravcu p i vrhom pts[0] izvan njega.
  // Stranica na p je pts[iB]–pts[iC]. Vraća kad su svi vrhovi označeni.
  function emitPolygonOnLine(sb, ph, C, cName, pts, lab, pA, pB, pName) {
    const n = pts.length, A = pts[0], foot = G.footOnLine2(A, pA, pB), even = n % 2 === 0;
    const iB = even ? n / 2 - 1 : (n - 1) / 2, iC = iB + 1;
    const footName = even ? lab(iB) : sb.freeName('K');
    sb.addLine(ph, `Iz ${lab(0)} okomica na ${pName} → ${footName}`, even ? `Osnova ima paran broj stranica, pa je podnožje jedan vrh.` : `Osa simetrije osnove kroz ${lab(0)}.`, A, foot, 'construction', '', gd.perp(foot, pA, pB, `⊥ ${pName}`));
    point(sb, ph, footName, foot, `Podnožje okomice na ${pName}.`);
    if (n === 4) {
      point(sb, ph, lab(2), pts[2], `Od ${lab(1)} po ${pName} nanesi stranicu |${lab(0)}${lab(1)}|.`, { tool: 'compass', measure: { a: A, b: pts[1], destA: pts[1], destB: pts[2] } });
      sb.addLine(ph, `Iz ${lab(0)} paralela sa ${pName} dužine |${lab(0)}${lab(1)}| → ${lab(3)}`, `Četvrti vrh kvadrata.`, A, pts[3], 'construction', '', gd.par(pA, pB, `∥ ${pName}`, { a: A, b: pts[1], destA: A, destB: pts[3] }));
      point(sb, ph, lab(3), pts[3], `Kraj nanesene stranice.`);
      return;
    }
    const deg = (even ? 180 : 90) / n;
    (even ? [iC] : [iB, iC]).forEach(i => {
      emitRay(sb, ph, `Iz ${lab(0)} pod ${G.fmt(deg)}° prema okomici → ${lab(i)}`, even ? `Periferni ugao nad jednom stranicom je 180° : ${n}.` : `Pola perifernog ugla nad stranicom (180° : ${n}).`, A, foot, pts[i], deg, `${even ? '180°' : '90°'} : ${n}`);
      point(sb, ph, lab(i), pts[i], `Presjek kraka i ${pName}.`);
    });
    if (n === 3) return;
    if (even) emitMidpoint(sb, ph, cName, A, pts[iC], lab(0), lab(iC));
    else {
      const d2 = 90 - 180 / n;
      emitRay(sb, ph, `Iz ${lab(iB)} pod ${G.fmt(d2)}° prema ${pName} → ${cName}`, `Poluprečnik do krajeva stranice.`, pts[iB], pts[iC], C, d2, `90° − 180° : ${n}`);
      point(sb, ph, cName, C, `Presjek sa osom simetrije.`);
    }
    emitCircleThrough(sb, ph, C, cName, A, lab(0));
    const m = { a: pts[iB], b: pts[iC] };
    const step = (from, to) => point(sb, ph, lab(to), pts[to], `Od ${lab(from)} po kružnici nanesi stranicu |${lab(iB)}${lab(iC)}|.`, { tool: 'compass', measure: Object.assign({ destA: pts[from], destB: pts[to] }, m) });
    for (let i = iB; i > 1; i--) step(i, i - 1);
    for (let i = iC; i < n - 1; i++) step(i, i + 1);
  }

  // Središte osnove iz već označenih vrhova (za visinu piramide)
  function emitCenterFromVertices(sb, ph, C, cName, pts, lab) {
    if (sb.isMarked(C, cName)) return;
    const n = pts.length;
    if (n % 2 === 0) {
      [[0, n / 2], [1, n / 2 + 1]].forEach(([i, j]) => sb.addLine(ph, `Dijagonala ${lab(i)}–${lab(j)}`, `Dijagonale kroz središte.`, pts[i], pts[j], 'construction', '', gd.ruler));
    } else {
      [0, 1].forEach(i => {
        const a = (i + (n - 1) / 2) % n, b = (a + 1) % n, k = sb.freeName('T');
        emitMidpoint(sb, ph, k, pts[a], pts[b], lab(a), lab(b));
        sb.addLine(ph, `Spoji ${lab(i)} i ${k}`, `Osa simetrije osnove.`, pts[i], G.mid2(pts[a], pts[b]), 'construction', '', gd.ruler);
      });
    }
    point(sb, ph, cName, C, `Presjek dvije ose osnove.`);
  }

  // Visina pravilnog tetraedra / razmak strana oktaedra: h² = a² − r²
  function emitRegularHeight(sb, ph, C, cName, A, aName, B, bName) {
    const a = G.dist2(A, B), r = G.dist2(C, A), h = Math.sqrt(a * a - r * r);
    const u = G.norm2(G.sub2(A, C));
    const T = [1, -1].map(s => G.add2(C, G.scale2(G.perp2(u), s * h))).sort((p, q) => G.dist2(q, B) - G.dist2(p, B))[0];
    const nm = sb.freeName('Hₒ');
    if (!sb.steps.some(s => s.prim.type === 'line' && G.dist2({ x: s.prim.x1, y: s.prim.y1 }, C) < 1e-6 && G.dist2({ x: s.prim.x2, y: s.prim.y2 }, A) < 1e-6)) {
      sb.addLine(ph, `Spoji ${cName}–${aName}`, `Kateta trougla za visinu.`, C, A, 'construction', '', gd.ruler);
    }
    sb.addLine(ph, `U ${cName} okomica na ${cName}${aName}`, `Druga kateta je visina tijela.`, C, G.add2(T, G.scale2(G.norm2(G.sub2(T, C)), 4)), 'construction', '', gd.perp(C, C, A, `⊥ ${cName}${aName}`));
    sb.addArc(ph, `Šestarom iz ${aName} otvorom |${aName}${bName}| presijeci okomicu → ${nm}`, `Bočni brid je jednak stranici osnove, pa je hipotenuza ${G.fmt(a)} mm.`, A, a, B, T, 'arc', '', { measure: { a: A, b: B } });
    sb.addPoint(ph, `Označi ${nm}: visina je |${cName}${nm}| = ${G.fmt(h)} mm`, `Presjek luka i okomice.`, T, nm);
    return { a: C, b: T };
  }

  Object.assign(M, {
    emitMidpoint, emitRay, emitVerticesOnCircle, emitCircleThrough, emitSides, emitCenterFromSide,
    emitPolygonOnLine, emitCenterFromVertices, emitRegularHeight
  });
})(window.KGMonge);
