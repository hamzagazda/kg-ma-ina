/* ==========================================================================
   revolution.js — konus i valjak: kružnica osnove se vidi kao elipsa.
   Velika poluosa = r (paralelna tragu), mala = r · cos nagiba. Nagib se ne računa,
   nego se uzme sa nacrtane priklonice.
   ========================================================================== */

(function (M) {
  const G = window.KGGeom;
  const gd = M.guide;
  const EPS = M.EPS;

  function ellipseAt(a, b, rotDeg) {
    const rot = G.deg2rad(rotDeg);
    return t => G.rotate2({ x: a * Math.cos(t), y: b * Math.sin(t) }, { x: 0, y: 0 }, rot);
  }

  // Dodirne tačke tangenti iz P na elipsu; prazno ako je P unutra
  function ellipseTangents(C, a, b, rotDeg, P) {
    const q = G.rotate2(G.sub2(P, C), { x: 0, y: 0 }, -G.deg2rad(rotDeg));
    const lx = q.x / a, ly = q.y / b, l = Math.hypot(lx, ly);
    if (l <= 1.0005) return [];
    const base = Math.atan2(ly, lx), d = Math.acos(1 / l), at = ellipseAt(a, b, rotDeg);
    return [base + d, base - d].map(t => G.add2(C, at(t)));
  }

  // Tačke elipse u kojima je tangenta paralelna sa axisDir
  function ellipseParallelTangentOffsets(a, b, rotDeg, axisDir) {
    const p = G.rotate2(G.perp2(G.norm2(axisDir)), { x: 0, y: 0 }, -G.deg2rad(rotDeg));
    const t = Math.atan2(b * p.y, a * p.x), at = ellipseAt(a, b, rotDeg);
    return [at(t), at(t + Math.PI)];
  }

  // Priklonica za ovu projekciju; ako S ne može (na tragu je ili nije nacrtana), uzme se druga tačka ravnine
  function ensurePriklonica(sb, monge, ph, sName, S, traces, which) {
    const have = which === 'H' ? traces.po : traces.poF;
    if (have) return have;
    const s = M.side(monge, traces, which);
    const ready = P => P && Math.abs(P[s.height]) > EPS && sb.nameAt(monge.H(P)) && sb.nameAt(monge.F(P));
    if (ready(S)) return M.emitPriklonica(sb, monge, ph, sName, S, traces, which);
    if (ready(traces.F0)) return M.emitPriklonica(sb, monge, ph, 'F0', traces.F0, traces, which);
    const { n, d } = traces.eq;
    const P = { x: 0, y: 0, z: 0 };
    P[s.height] = 40;
    P.x = Math.abs(n.x) > 1e-6 ? (d - n[s.height] * 40) / n.x : 0;
    const o = M.side(monge, traces, which === 'H' ? 'F' : 'H');
    const nm = sb.freeName('G');
    sb.addPoint(ph, `Izaberi bilo koju tačku ${nm}${o.mark} na ${o.name}`, `Slobodan izbor: treba nam jedna tačka ravnine van traga ${s.name}.`, o.proj(P), `${nm}${o.mark}`, 'point', { tool: 'ruler', free: true });
    sb.addLine(ph, `Vertikala iz ${nm}${o.mark} do ose x → ${nm}${s.mark}`, `Tačka leži na tragu ${o.name}.`, o.proj(P), s.proj(P), 'construction', '', gd.perpX(monge, s.proj(P).x));
    sb.addPoint(ph, `Označi ${nm}${s.mark}`, `Na osi x.`, s.proj(P), `${nm}${s.mark}`);
    return M.emitPriklonica(sb, monge, ph, nm, P, traces, which);
  }

  // Kružnica poluprečnika r oko C u ravnini → njena slika u jednoj projekciji
  function emitCircleImage(sb, monge, ph, which, C3, cName, r, rMeasure, traces) {
    const s = M.side(monge, traces, which);
    const C = s.proj(C3), c = `${cName}${s.mark}`;
    const cos = Math.abs(traces.eq.n[s.height]);
    if (!s.has || cos > 1 - 1e-9) {
      sb.addCircle(ph, `Kružnica oko ${c}, r = ${G.fmt(r)} mm`, `Ravnina osnove je paralelna sa ${which}, pa se kružnica vidi u pravoj veličini.`, C, r, 'visible', '', { measure: Object.assign({}, rMeasure, { destA: C }) });
      return { a: r, b: r, rotDeg: 0, flat: false, u: { x: 1, y: 0 } };
    }
    const u = G.norm2(G.sub2(s.b, s.a));
    const m1 = G.add2(C, G.scale2(u, r)), m2 = G.sub2(C, G.scale2(u, r));
    const rotDeg = G.rad2deg(Math.atan2(u.y, u.x));
    const flat = cos < 1e-4;
    sb.addLine(ph, flat ? `Osnova je duž kroz ${c}, po r na obje strane` : `Velika osa elipse kroz ${c}: po r = ${G.fmt(r)} mm na obje strane`,
      flat ? `Ravnina osnove je okomita na ${which}, pa se kružnica vidi kao duž 2r na tragu.` : `Prečnik paralelan sa ${s.name} se jedini vidi u pravoj veličini.`,
      m2, m1, flat ? 'visible' : 'construction', '', gd.par(s.a, s.b, `∥ ${s.name}`, Object.assign({}, rMeasure, { destA: C, destB: m1 })));
    if (flat) return { a: r, b: 0, rotDeg, flat, u };

    const po = ensurePriklonica(sb, monge, ph, cName, C3, traces, which);
    const w = G.norm2(G.sub2(po.b, po.a)), v = G.norm2(G.sub2(po.p, po.a));
    const b = r * cos;
    const K = G.add2(C, G.scale2(w, r)), b1 = G.add2(C, G.scale2(v, b)), b2 = G.sub2(C, G.scale2(v, b));
    const start = G.dist2(m1, K) < G.dist2(m2, K) ? m1 : m2;
    const kn = sb.freeName('Kₒ'), n1 = sb.freeName('b₁'), n2 = sb.freeName('b₂');
    sb.addLine(ph, `Kroz ${c} okomica na ${s.name}`, `Na njoj leži mala osa elipse.`, G.sub2(b2, G.scale2(v, 5)), G.add2(b1, G.scale2(v, 5)), 'construction', '', Object.assign(gd.perp(C, s.a, s.b, `⊥ ${s.name}`), { from: C }));
    sb.addLine(ph, `Kroz ${c} paralela sa priklonicom`, `Prenosimo nagib ravnine u ${c}.`, C, G.add2(K, G.scale2(w, 4)), 'construction', '', gd.par(po.a, po.b, '∥ priklonici'));
    sb.addArc(ph, `Šestarom iz ${c} otvorom r presijeci tu paralelu → ${kn}`, `Pravi poluprečnik nanesen po nagibu.`, C, r, start, K, 'arc');
    sb.addPoint(ph, `Označi ${kn}`, `Presjek luka i paralele.`, K, kn);
    sb.addLine(ph, `Iz ${kn} paralela sa ${s.name} do male ose → ${n1}`, `Tako dobijamo skraćeni poluprečnik b = ${G.fmt(b)} mm.`, K, b1, 'construction', '', gd.par(s.a, s.b, `∥ ${s.name}`));
    sb.addPoint(ph, `Označi ${n1}`, `Jedan kraj male ose.`, b1, n1);
    sb.addPoint(ph, `Isti razmak nanesi na drugu stranu → ${n2}`, `Drugi kraj male ose.`, b2, n2, 'point', { tool: 'compass', measure: { a: C, b: b1, destA: C, destB: b2 } });
    sb.addEllipse(ph, `Nacrtaj elipsu osnove oko ${c}`, `Krivuljarom kroz krajeve velike i male ose.`, C, r, b, rotDeg, 'visible');
    return { a: r, b, rotDeg, flat, u };
  }

  // opts: { sLbl, vLbl, rMeasure }
  function emitRevolutionSolid(sb, monge, isCyl, S, V, r, traces, opts = {}) {
    const sN = opts.sLbl || 'S', vN = opts.vLbl || 'V', rM = opts.rMeasure || { given: 'r' };
    ['H', 'F'].forEach(which => {
      const s = M.side(monge, traces, which), m = s.mark;
      const C = s.proj(S), T = s.proj(V);
      const ph1 = `Osnova u projekciji ${which}`, ph2 = `${isCyl ? 'Gornja osnova i konture' : 'Konture'} u projekciji ${which}`;
      const e = emitCircleImage(sb, monge, ph1, which, S, sN, r, rM, traces);
      const apart = G.dist2(C, T) > EPS;
      if (apart) sb.addLine(ph2, `Osa ${sN}${m}${vN}${m}`, `Spoji središte osnove i ${isCyl ? 'središte gornje osnove' : 'vrh'}.`, C, T, 'axis', '', gd.ruler);
      const ends = P => [G.add2(P, G.scale2(e.u, r)), G.sub2(P, G.scale2(e.u, r))];
      if (!isCyl) {
        const touch = e.flat ? ends(C) : ellipseTangents(C, e.a, e.b, e.rotDeg, T);
        if (apart) touch.forEach((p, i) => sb.addLine(ph2, `Konturna izvodnica ${i + 1} iz ${vN}${m}`, e.flat ? `Do kraja osnove.` : `Lenjir na ${vN}${m}, zakreni dok samo dodirne osnovu.`, T, p, 'visible', '', gd.ruler));
        return;
      }
      if (!apart) return;
      if (e.flat) {
        const [a, b] = ends(T);
        sb.addLine(ph2, `Gornja osnova: duž kroz ${vN}${m}, po r na obje strane`, `Paralelna sa donjom osnovom.`, b, a, 'visible', '', gd.par(s.a, s.b, `∥ ${s.name}`, Object.assign({}, rM, { destA: T, destB: a })));
        ends(C).forEach((p, i) => sb.addLine(ph2, `Konturna izvodnica ${i + 1}`, `Spoji krajeve osnova.`, p, [a, b][i], 'visible', '', gd.ruler));
        return;
      }
      if (Math.abs(e.a - e.b) < 1e-9) sb.addCircle(ph2, `Ista kružnica oko ${vN}${m}`, `Gornja osnova je jednaka donjoj.`, T, r, 'visible', '', { measure: Object.assign({}, rM, { destA: T }) });
      else sb.addEllipse(ph2, `Ista elipsa oko ${vN}${m}`, `Gornja osnova je jednaka donjoj: prenesi obje poluose.`, T, e.a, e.b, e.rotDeg, 'visible');
      ellipseParallelTangentOffsets(e.a, e.b, e.rotDeg, G.sub2(T, C)).forEach((o, i) => {
        sb.addLine(ph2, `Konturna izvodnica ${i + 1} ∥ osi`, `Lenjir uz osu ${sN}${m}${vN}${m}, klizni dok samo dodirne obje osnove.`, G.add2(C, o), G.add2(T, o), 'visible', '', gd.par(C, T, `∥ ${sN}${m}${vN}${m}`));
      });
    });
  }

  Object.assign(M, { ellipseTangents, ellipseParallelTangentOffsets, ensurePriklonica, emitCircleImage, emitRevolutionSolid });
})(window.KGMonge);
