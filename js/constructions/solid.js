/* ==========================================================================
   solid.js — završetak svakog rogljastog tijela čija je osnova već u pravoj veličini:
   vraćanje osnove → gornji vrhovi → bridovi → druga projekcija → bridovi
   ========================================================================== */

(function (M) {
  const G = window.KGGeom;
  const gd = M.guide;
  const EPS = M.EPS;
  const VIEW = { H: { x: 0, y: 0, z: 1 }, F: { x: 0, y: 1, z: 0 } };

  function emitEdges(sb, ph, pts, names, mark, edges) {
    [true, false].forEach(vis => edges.filter(e => e.visible === vis).forEach(e => {
      const a = pts[e.a], b = pts[e.b];
      if (!a || !b || G.dist2(a, b) < EPS) return;
      const n = `${names[e.a]}${mark}–${names[e.b]}${mark}`;
      sb.addLine(ph, `${vis ? 'Vidljivi' : 'Nevidljivi'} brid ${n}`, vis ? `Debela puna linija.` : `Isprekidana linija: brid je zaklonjen.`, a, b, vis ? 'visible' : 'hidden', '', gd.ruler);
    }));
  }

  // Ravnina osnove paralelna sa H (ili F): osnova se tamo odmah vidi u pravoj veličini
  function trueShape(monge, traces) {
    const s = M.side(monge, traces, traces.about || 'H');
    if (!s.has) return { flat: true, pt: P => s.proj(P), lab: n => `${n}${s.mark}`, dir: null };
    const dir = M.chooseObaranjeDir(monge, traces);
    return { flat: false, dir, pt: P => M.rabbatPoint(monge, P, traces, dir).pTrue, lab: n => `(${n})` };
  }

  /* cfg: { traces, base, baseNames, faces, top }
     top.kind = 'apex'   { P, name, center: { P, name }, measure }   (vrh iznad središta; P već nacrtan ako je zadan)
                'prism'  { pts, names, measure } ili { pts, names, axis: { A, B, a, b } }
                'offset' { pts, names, center, center2: { P, name }, measure, k }   (gornja osnova oko S1: k = omjer, −1 = nasuprot)
                'given'  { pts, names }                              (svi gornji vrhovi su već nacrtani) */
  function finishSolid(sb, monge, cfg) {
    const { traces, base, baseNames, faces, top } = cfg;
    const about = traces.about || 'H';
    const s = M.side(monge, traces, about), o = M.side(monge, traces, about === 'H' ? 'F' : 'H');
    const shape = trueShape(monge, traces);
    const n = base.length;
    const phBack = `Vraćanje osnove u projekciju ${about}`;
    const phTopS = `Gornji vrhovi u projekciji ${about}`, phBaseO = `Osnova u projekciji ${o.which}`, phTopO = `Gornji vrhovi u projekciji ${o.which}`;
    const back = (ph, name, P) => { if (!shape.flat) M.emitReturnObaranjePoint(sb, monge, ph, name, P, traces, shape.dir); };
    const across = (ph, name, P) => {
      if (sb.isMarked(o.proj(P), `${name}${o.mark}`)) return;
      const r = shape.flat ? null : M.rabbatPoint(monge, P, traces, shape.dir);
      M.emitPlanePointAcross(sb, monge, ph, name, P, traces, about, r && G.dist2(r.a, r.b) > EPS && sb.nameAt(r.b) ? { a: r.a, b: r.b } : null);
    };

    base.forEach((P, i) => back(phBack, baseNames[i], P));

    // ---- Gornji vrhovi u projekciji u kojoj se obara ----
    const how = {};
    const height = (name, B, bn, T) => {
      if (shape.flat) {
        sb.addPoint(phTopS, `${name}${s.mark} se poklapa sa ${bn}${s.mark}`, `Visina je okomita na ${about}, pa se ovdje vidi kao tačka.`, s.proj(T), `${name}${s.mark}`);
        return { measure: top.measure, base3: B, baseName: bn };
      }
      return M.emitHeightViaPriklonica(sb, monge, phTopS, bn, name, B, T, traces, top.measure);
    };
    const carry = (name, bn, B, T, ref, k) => {   // paralela i jednaka (ili k puta) sa već nacrtanom duži ref
      const a = s.proj(B), b = s.proj(T), lab = `${name}${s.mark}`;
      if (sb.isMarked(b, lab)) return;
      if (G.dist2(a, b) < EPS) { sb.addPoint(phTopS, `${lab} se poklapa sa ${bn}${s.mark}`, `Ivica je okomita na ${about}.`, b, lab); return; }
      const ra = s.proj(ref.A), rb = s.proj(ref.B), rl = `${ref.a}${s.mark}${ref.b}${s.mark}`;
      const K = Math.abs(k || 1);
      sb.addLine(phTopS, `Iz ${bn}${s.mark} paralela sa ${rl} dužine ${G.fmt(G.dist2(a, b))} mm → ${lab}`, k < 0 ? `Ista dužina, suprotan smjer.` : `Smjer i dužina se uzimaju od ${rl}.`, a, b, 'construction', '',
        gd.par(ra, rb, `∥ ${rl}`, { a: ra, b: rb, ratio: Math.abs(K - 1) < 1e-9 ? undefined : K, destA: a, destB: b }));
      sb.addPoint(phTopS, `Označi ${lab}`, `${s.word} tačke ${name}.`, b, lab);
    };

    let lead = 0, axis = top.axis;
    if (top.kind === 'apex' && !sb.isMarked(s.proj(top.P), `${top.name}${s.mark}`)) {
      back(phTopS, top.center.name, top.center.P);
      how.apex = height(top.name, top.center.P, top.center.name, top.P);
    } else if (top.kind === 'prism') {
      if (!axis) {
        base.forEach((P, i) => { if (Math.abs(P[s.height]) > Math.abs(base[lead][s.height]) + 1e-9) lead = i; });
        how.lead = height(top.names[lead], base[lead], baseNames[lead], top.pts[lead]);
        axis = { A: base[lead], B: top.pts[lead], a: baseNames[lead], b: top.names[lead] };
      }
      top.pts.forEach((T, i) => carry(top.names[i], baseNames[i], base[i], T, axis, 1));
    } else if (top.kind === 'offset') {
      back(phTopS, top.center.name, top.center.P);
      how.c2 = height(top.center2.name, top.center.P, top.center.name, top.center2.P);
      top.pts.forEach((T, i) => carry(top.names[i], top.center2.name, top.center2.P, T, { A: top.center.P, B: base[i], a: top.center.name, b: baseNames[i] }, top.k));
    }

    const verts = base.concat(top.kind === 'apex' ? [top.P] : top.pts);
    const names = baseNames.concat(top.kind === 'apex' ? [top.name] : top.names);
    const edges = w => G.computeEdgeVisibility(verts, faces, VIEW[w]);
    emitEdges(sb, `Vidljivost u projekciji ${about}`, verts.map(s.proj), names, s.mark, edges(about));

    // ---- Druga projekcija ----
    base.forEach((P, i) => across(phBaseO, baseNames[i], P));
    const lift = (name, P, h) => M.emitTopPointAcross(sb, monge, phTopO, name, P, traces, h);
    const refO = r => ({ a: o.proj(r.A), b: o.proj(r.B), label: `${r.a}${o.mark}${r.b}${o.mark}` });
    if (how.apex) {
      if (how.apex.base3) across(phTopO, top.center.name, top.center.P);
      lift(top.name, top.P, how.apex);
    } else if (top.kind === 'prism') {
      if (how.lead) lift(top.names[lead], top.pts[lead], how.lead);
      const ref = refO(axis);
      top.pts.forEach((T, i) => lift(top.names[i], T, { parallelTo: ref, base3: base[i], baseName: baseNames[i] }));
    } else if (top.kind === 'offset') {
      across(phTopO, top.center.name, top.center.P);
      lift(top.center2.name, top.center2.P, how.c2);
      top.pts.forEach((T, i) => lift(top.names[i], T, {
        parallelTo: refO({ A: top.center.P, B: base[i], a: top.center.name, b: baseNames[i] }), base3: top.center2.P, baseName: top.center2.name
      }));
    }
    emitEdges(sb, `Vidljivost u projekciji ${o.which}`, verts.map(o.proj), names, o.mark, edges(o.which));
    return { names, verts, faces };
  }

  function prismFaces(n) {
    const lo = [...Array(n).keys()];
    return [lo, lo.map(i => n + i), ...lo.map(i => [i, (i + 1) % n, n + ((i + 1) % n), n + i])];
  }
  function pyramidFaces(n) {
    const lo = [...Array(n).keys()];
    return [lo, ...lo.map(i => [i, (i + 1) % n, n])];
  }

  Object.assign(M, { emitEdges, trueShape, finishSolid, prismFaces, pyramidFaces });
})(window.KGMonge);
