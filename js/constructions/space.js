/* ==========================================================================
   space.js — čista prostorna matematika (ravnine, tragovi, prodori) i mali
   pomoćnici za vodiče. Ne crta ništa. Ostali fajlovi u constructions/ dodaju
   svoje konstrukcije na isti objekat window.KGMonge.
   ========================================================================== */

window.KGMonge = (function () {
  const G = window.KGGeom;

  function planeEqFromE(E) {
    if (E && E.n && typeof E.d === 'number' && isFinite(E.d)) return { n: G.norm3(E.n), d: E.d };
    const inv = v => (v !== null && v !== undefined && isFinite(v) && Math.abs(v) > 1e-6 ? 1 / v : 0);
    const g = { x: inv(E.ex), y: inv(E.ey), z: inv(E.ez) };
    const l = G.len3(g);
    return l > 1e-9 ? { n: G.scale3(g, 1 / l), d: 1 / l } : { n: { x: 0, y: 0, z: 1 }, d: 0 };
  }

  function planeEFromNormalPoint(nRaw, pt) {
    const n = G.norm3(nRaw);
    const d = G.dot3(n, pt);
    const cut = c => (Math.abs(c) > 1e-5 && Math.abs(d) > 1e-5 ? d / c : Infinity);
    return { ex: cut(n.x), ey: cut(n.y), ez: cut(n.z), n, d };
  }

  function footOnPlane(pt, nRaw, d) {
    const n = G.norm3(nRaw);
    return G.sub3(pt, G.scale3(n, G.dot3(n, pt) - d));
  }

  function footOnLine3(pt, A, B) {
    const u = G.norm3(G.sub3(B, A));
    return G.add3(A, G.scale3(u, G.dot3(G.sub3(pt, A), u)));
  }

  function intersectLinePlane3(A, B, nRaw, d) {
    const n = G.norm3(nRaw);
    const dir = G.sub3(B, A);
    const denom = G.dot3(n, dir);
    if (Math.abs(denom) < 1e-6) throw new Error('Pravac je paralelan sa ravninom — nema presjeka.');
    return G.add3(A, G.scale3(dir, (d - G.dot3(n, A)) / denom));
  }

  // Trag ravnine u H (z = 0) ili F (y = 0): tačka p0 i smjer u; null ako ga nema
  function traceLine3(n, d, which) {
    const c = which === 'H' ? 'y' : 'z';
    const den = n.x * n.x + n[c] * n[c];
    if (den < 1e-6) return null;
    const p0 = { x: (d * n.x) / den, y: 0, z: 0 };
    p0[c] = (d * n[c]) / den;
    const u = { x: -n[c], y: 0, z: 0 };
    u[c] = n.x;
    return { p0, u: G.norm3(u) };
  }

  const onSheet = p => Boolean(p) && p.x >= 5 && p.x <= G.A3_W - 5 && p.y >= 5 && p.y <= G.A3_H - 5;
  const near = (p, ref, max) => Boolean(p) && isFinite(p.x) && isFinite(p.y) && G.dist2(p, ref) <= max;

  function xAxisEnds(monge) {
    return [{ x: monge.x0 - 80, y: monge.y0 }, { x: monge.x0 + 80, y: monge.y0 }];
  }

  // Dio pravca kroz seed koji pokriva sve anchorPts i još pad mm sa obje strane
  function spanLineThrough(seed, uRaw, anchorPts, pad = 28) {
    const u = G.norm2(uRaw);
    let lo = -pad, hi = pad;
    (anchorPts || []).forEach(p => {
      if (!p || !isFinite(p.x) || !isFinite(p.y)) return;
      const t = G.dot2(G.sub2(p, seed), u);
      lo = Math.min(lo, t - pad);
      hi = Math.max(hi, t + pad);
    });
    return [G.add2(seed, G.scale2(u, Math.max(-280, lo))), G.add2(seed, G.scale2(u, Math.min(280, hi)))];
  }

  // ---- Vodiči: na šta se prislanja pribor ----
  const guide = {
    ruler: { tool: 'ruler' },
    perp: (at, a, b, label, measure) => ({ tool: 'setsquare', perp: { at, a, b, label }, measure }),
    par: (a, b, label, measure) => ({ tool: 'ruler', parallel: { a, b, label }, measure }),
    perpX: (monge, x) => {
      const [a, b] = xAxisEnds(monge);
      return { tool: 'setsquare', perp: { at: { x, y: monge.y0 }, a, b, label: '⊥ x' } };
    },
    parX: monge => {
      const [a, b] = xAxisEnds(monge);
      return { tool: 'ruler', parallel: { a, b, label: '∥ x' } };
    }
  };

  // Oznake i pristup jednoj projekciji, da se ista konstrukcija ne piše dvaput za H i F
  function side(monge, traces, which) {
    const isH = which === 'H';
    return {
      which, isH,
      proj: isH ? monge.H : monge.F,
      mark: isH ? "'" : "''",
      word: isH ? '1. projekcija' : '2. projekcija',
      height: isH ? 'z' : 'y',        // koordinata koja se u ovoj projekciji ne vidi
      has: Boolean(traces && (isH ? traces.hasH : traces.hasF)),
      a: traces && (isH ? traces.hA : traces.fA),
      b: traces && (isH ? traces.hB : traces.fB),
      name: traces && (isH ? traces.hName : traces.fName)
    };
  }

  function makeTraces(E, eq, label, t) {
    const l = label.toLowerCase();
    return Object.assign({ E, eq, label, hName: `${l}H'`, fName: `${l}F''` }, t);
  }

  return {
    planeEqFromE, planeEFromNormalPoint, footOnPlane, footOnLine3, intersectLinePlane3, traceLine3,
    onSheet, near, xAxisEnds, spanLineThrough, guide, side, makeTraces
  };
})();
