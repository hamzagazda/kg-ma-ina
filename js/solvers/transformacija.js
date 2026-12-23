/* ==========================================================================
   transformacija.js — Oblast 4: jedna i dvije transformacije, rotacija oko frontale f
   ili horizontale h (rotacija oko h je ista konstrukcija sa zamijenjenim H i F).
   ========================================================================== */

window.KGSolverTransformacija = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const gd = M.guide;
  const VIEW = { H: { x: 0, y: 0, z: 1 }, F: { x: 0, y: 1, z: 0 } };

  function lbl(parsed, key) {
    return (parsed.labels && parsed.labels[key] && String(parsed.labels[key]).trim()) || key;
  }
  const centroid = pts => G.scale2(pts.reduce((a, p) => G.add2(a, p), G.p2(0, 0)), 1 / pts.length);
  // Normala ose okrenuta od crteža koji već postoji
  function awayFrom(pts, a, b) {
    const n = G.perp2(G.norm2(G.sub2(b, a))), c = centroid(pts);
    return G.dot2(G.sub2(c, G.footOnLine2(c, a, b)), n) > 0 ? G.scale2(n, -1) : n;
  }

  function begin(parsed, solidIn) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    const solid = solidIn || window.KGSolids.build(parsed);
    sb.addMongeAxes(135, 135, 125, 115);
    return { monge, sb, solid };
  }

  function drawBothViews(c, plot) {
    const { sb, monge, solid } = c, { names, verts, faces } = solid;
    plot();
    ['H', 'F'].forEach(w => {
      const m = w === 'H' ? "'" : "''";
      M.emitEdges(sb, `Bridovi u projekciji ${w}`, verts.map(monge[w]), names, m, G.computeEdgeVisibility(verts, faces, VIEW[w]));
    });
  }

  // Druge projekcije tačaka na osu 2×3; udaljenost y se uzima iz prve projekcije
  const byY = (monge, names, pts3) => pts3.map((p, i) => ({ name: names[i], from: monge.F(p), d: p.y, a: monge.X(p.x), b: monge.H(p) }));

  // Transformacije tijela koje je već nacrtano u H i F. axes(c) crta ose i vraća { ax23, ax34(n23) }
  function transform(c, axes) {
    const { sb, monge, solid } = c, { names, verts, faces } = solid;
    const F = verts.map(monge.F);
    const ax23 = axes.first(c);
    const u23 = G.norm2(G.sub2(ax23.b, ax23.a)), n23 = awayFrom(F, ax23.a, ax23.b);
    const p3 = M.emitNewProjection(sb, 'Treća projekcija (na ravan R)', byY(monge, names, verts), ax23, n23, "''", "'''");
    M.emitEdges(sb, 'Bridovi u trećoj projekciji', p3, names, "'''", G.computeEdgeVisibility(verts, faces, { x: -n23.x, y: 0, z: n23.y }));
    if (!axes.second) return;

    const ax34 = axes.second(c, ax23, n23);
    const n34 = awayFrom(p3, ax34.a, ax34.b);
    const items = verts.map((v, i) => {
      const f = G.footOnLine2(F[i], ax23.a, ax23.b);
      return { name: names[i], from: p3[i], d: -G.dot2(G.sub2(F[i], f), n23), a: f, b: F[i] };
    });
    const p4 = M.emitNewProjection(sb, 'Četvrta projekcija (na ravan Q)', items, ax34, n34, "'''", 'ᴵⱽ');
    // n34 u ravni R: komponenta duž ose 2×3 je u ravni xz, a duž n23 je smjer y
    const e1 = G.dot2(n34, u23), e2 = G.dot2(n34, n23);
    M.emitEdges(sb, 'Bridovi u četvrtoj projekciji', p4, names, 'ᴵⱽ', G.computeEdgeVisibility(verts, faces, { x: -e1 * u23.x, y: -e2, z: e1 * u23.y }));
  }

  const PH_R = 'Ravan R ⊥ F: osa 2×3', PH_Q = 'Ravan Q ⊥ R: osa 3×4';

  // Osa 2×3 kroz druge projekcije dvije zadane tačke
  function axisThrough(c, A, a, B, b) {
    const { sb, monge } = c, p = monge.F(A), q = monge.F(B);
    if (G.dist2(p, q) < 1e-3) throw new Error(`Druge projekcije ${a}'' i ${b}'' se poklapaju — osa 2×3 nije definisana.`);
    [[a, A], [b, B]].forEach(([k, P]) => sb.addMongePoint(PH_R, k, P));
    const [e1, e2] = G.extendSeg2(p, q, 25, 25);
    sb.addLine(PH_R, `Spoji ${a}'' i ${b}'' → osa 2×3`, `Ravan R je okomita na F, pa se u F vidi kao prava.`, e1, e2, 'axis', '2×3', gd.ruler);
    return { a: e1, b: e2, name: '2×3' };
  }
  // Osa 3×4 kroz treće projekcije dvije tačke
  function axis34Through(c, ax23, n23, A, a, B, b) {
    const { sb, monge } = c;
    [[a, A], [b, B]].forEach(([k, P]) => { if (!sb.isMarked(monge.F(P), `${k}''`)) sb.addMongePoint(PH_Q, k, P); });
    const [p, q] = M.emitNewProjection(sb, PH_Q, byY(monge, [a, b], [A, B]), ax23, n23, "''", "'''");
    if (G.dist2(p, q) < 1e-3) throw new Error(`Treće projekcije ${a}''' i ${b}''' se poklapaju — osa 3×4 nije definisana.`);
    const [e1, e2] = G.extendSeg2(p, q, 25, 35);
    sb.addLine(PH_Q, `Spoji ${a}''' i ${b}''' → osa 3×4`, `Ravan Q je okomita na R, pa se u trećoj projekciji vidi kao prava.`, e1, e2, 'axis', '3×4', gd.ruler);
    return { a: e1, b: e2, name: '3×4' };
  }

  // ==================== 1. JEDNA ILI DVIJE TRANSFORMACIJE ====================
  function solveTransformation(parsed) {
    const c = begin(parsed), { sb, monge, solid } = c;
    const single = parsed.type === 'single_transformation';
    const { M: Mp, N, P } = parsed.points;
    const [lM, lN, lP] = ['M', 'N', 'P'].map(k => lbl(parsed, k));
    drawBothViews(c, () => M.emitGivenSolid(sb, monge, 'Zadano tijelo u H i F', parsed, solid));

    const byPlanes = (parsed.mode === 'planes_MNP' && P) || (single && parsed.mode === 'planes_MN' && N);
    const rad = d => G.deg2rad(d);
    const dF = byPlanes ? null : { x: (parsed.xs2Neg ? -1 : 1) * Math.cos(rad(parsed.xs2)), y: -Math.sin(rad(parsed.xs2)) };
    const phS = 'Pravac pogleda s';

    const first = () => {
      if (byPlanes) return axisThrough(c, Mp, lM, N, lN);
      const f = monge.F(Mp);
      sb.addMongePoint(phS, lM, Mp);
      sb.addLine(phS, `Kroz ${lM}'' povuci s'' pod ${parsed.xs2}° prema osi x`, `Zadani ugao ${parsed.xs2Neg ? "−x s''" : "x s''"}.`, f, G.add2(f, G.scale2(dF, 35)), 'trace', "s''", { tool: 'setsquare', angleTo: { deg: parsed.xs2, name: `zadano: xs'' = ${parsed.xs2}°` } });
      const a = G.sub2(f, G.scale2(dF, 18)), b = G.add2(f, G.scale2(dF, 115));
      sb.addLine(PH_R, `Kroz ${lM}'' paralela sa s'' → osa 2×3`, `Ravan R je paralelna sa pravcem pogleda.`, a, b, 'axis', '2×3', Object.assign(gd.par(f, G.add2(f, dF), "∥ s''"), { from: f }));
      return { a, b, name: '2×3' };
    };
    const second = single ? null : (_, ax23, n23) => {
      if (byPlanes) return axis34Through(c, ax23, n23, N, lN, P, lP);
      // s' kroz M', pa treća projekcija pravca s iz dvije tačke: M i proizvoljne tačke 1
      const dH = { x: (parsed.xs1Neg ? -1 : 1) * Math.cos(rad(parsed.xs1)), y: Math.sin(rad(parsed.xs1)) };
      if (Math.abs(dF.x) < 1e-6 || Math.abs(dH.x) < 1e-6) throw new Error("Uglovi xs' i xs'' ne smiju biti 90° — pravac s tada nije određen.");
      const h = monge.H(Mp), dx = Math.sign(dF.x) * 25;
      const s1 = { x: h.x + dx, y: h.y + (dx * dH.y) / dH.x };
      const ext = G.scale2(G.norm2(G.sub2(s1, h)), 5);
      sb.addLine(phS, `Kroz ${lM}' povuci s' pod ${parsed.xs1}° prema osi x`, `Zadani ugao ${parsed.xs1Neg ? "−x s'" : "x s'"}.`, h, G.add2(s1, ext), 'trace', "s'", { tool: 'setsquare', angleTo: { deg: parsed.xs1, name: `zadano: xs' = ${parsed.xs1}°` } });
      const T = { x: Mp.x + dx, y: Mp.y + (dx * dH.y) / dH.x, z: Mp.z - (dx * dF.y) / dF.x };
      sb.addPoint(phS, "Izaberi bilo koju tačku 1'' na s''", `Slobodan izbor: treba nam još jedna tačka pravca s.`, monge.F(T), "1''", 'point', { tool: 'ruler', free: true });
      const same = G.dist2(monge.F(T), monge.H(T)) < M.EPS;
      sb.addLine(phS, "Vertikala kroz 1'' na s' → 1'", same ? `Ovdje se 1' i 1'' poklapaju; vertikala treba i za udaljenost od ose x.` : `Prva projekcija iste tačke.`, monge.F(T), same ? monge.X(T.x) : monge.H(T), 'construction', '', gd.perpX(monge, monge.F(T).x));
      sb.addPoint(phS, "Označi 1'", `Presjek vertikale i s'.`, monge.H(T), "1'");
      const [m3, t3] = M.emitNewProjection(sb, phS, byY(monge, [lM, '1'], [Mp, T]), ax23, n23, "''", "'''");
      sb.addLine(phS, `Spoji ${lM}''' i 1''' → s'''`, `U ravni R se pravac s vidi u pravoj veličini.`, m3, t3, 'trace', "s'''", gd.ruler);
      sb.addMongePoint(PH_Q, lN, N);
      const [n3] = M.emitNewProjection(sb, PH_Q, byY(monge, [lN], [N]), ax23, n23, "''", "'''");
      const u = G.perp2(G.norm2(G.sub2(t3, m3)));
      const w = G.dot2(u, G.sub2(centroid(solid.verts.map(v => G.add2(G.footOnLine2(monge.F(v), ax23.a, ax23.b), G.scale2(n23, v.y)))), n3)) < 0 ? G.scale2(u, -1) : u;
      const a = G.sub2(n3, G.scale2(w, 25)), b = G.add2(n3, G.scale2(w, 95));
      sb.addLine(PH_Q, `Kroz ${lN}''' okomica na s''' → osa 3×4`, `Ravan Q je okomita na pravac pogleda.`, a, b, 'axis', '3×4', Object.assign(gd.perp(G.footOnLine2(n3, m3, t3), m3, t3, "⊥ s'''"), { from: n3 }));
      return { a, b, name: '3×4' };
    };
    transform(c, { first, second });
    return { title: `${solid.title} — ${single ? 'Jedna transformacija' : 'Dvije transformacije'}`, notes: solid.notes, monge, steps: sb.steps };
  }

  // ==================== 2. ROTACIJA OKO f ILI h ====================
  // view = { R, S }: ugao nije zadan, nego se rotira dok pravac RS ne postane okomit na F (zadatak 4.6)
  function solveRotation(parsed, view) {
    const c = begin(parsed), { sb, monge, solid } = c, { names, verts, faces } = solid;
    const w = parsed.type === 'rotation_horizontala' ? 'H' : 'F', isF = w === 'F';
    const s = M.side(monge, null, w), o = M.side(monge, null, isF ? 'H' : 'F');
    const d = s.height;                                   // koordinata koja se nanosi od nove ose
    const { M: Mp, N } = parsed.points, lM = lbl(parsed, 'M'), lN = lbl(parsed, 'N');
    const l = isF ? 'f' : 'h', axN = isF ? '2×3' : '1×3', phA = `Osa rotacije (${isF ? 'frontala' : 'horizontala'} ${l})`;
    drawBothViews(c, () => M.emitGivenSolid(sb, monge, 'Zadano tijelo u H i F', parsed, solid));

    sb.addMongePoint(phA, lM, Mp);
    const m = s.proj(Mp), mo = o.proj(Mp);
    sb.addLine(phA, `Kroz ${lM}${o.mark} paralela sa osom x → ${l}${o.mark}`, `${isF ? 'Frontala' : 'Horizontala'} je paralelna sa ${w}.`, { x: mo.x - 35, y: mo.y }, { x: mo.x + 20, y: mo.y }, 'trace', `${l}${o.mark}`, gd.parX(monge));
    const ang = parsed.axisAngle, a = G.deg2rad(Math.abs(ang));
    const n = { x: (ang < 0 ? -1 : 1) * Math.cos(a), y: (isF ? -1 : 1) * Math.sin(a) };
    sb.addLine(phA, `Kroz ${lM}${s.mark} povuci ${l}${s.mark} pod ${ang}° prema osi x`, `Zadani ugao ose rotacije.`, m, G.add2(m, G.scale2(n, 95)), 'trace', `${l}${s.mark}`, { tool: 'setsquare', angleTo: { deg: Math.abs(ang), name: `zadano: ${ang}°` } });

    const phN = `Nova osa ${axN}`;
    sb.addMongePoint(phN, lN, N);
    let u = G.perp2(n);
    if (u.x < 0) u = G.scale2(u, -1);
    const nP = s.proj(N), reach = Math.max(...verts.concat(Mp).map(v => G.dot2(G.sub2(s.proj(v), nP), u))) + 12;
    const ax = { a: nP, b: G.add2(nP, G.scale2(u, Math.max(60, reach))), name: axN };
    sb.addLine(phN, `Kroz ${lN}${s.mark} okomica na ${l}${s.mark} → osa ${axN}`, `Nova ravan je okomita na osu rotacije, pa se ${l} u njoj vidi kao tačka.`, ax.a, ax.b, 'axis', axN, gd.perp(G.footOnLine2(nP, m, G.add2(m, n)), m, G.add2(m, G.scale2(n, 95)), `⊥ ${l}${s.mark}`));

    const items = (ns, ps) => ps.map((p, i) => ({ name: ns[i], from: s.proj(p), d: p[d], a: monge.X(p.x), b: o.proj(p) }));
    const ph3 = 'Treća projekcija prije rotacije';
    const p3 = M.emitNewProjection(sb, ph3, items(names, verts), ax, n, s.mark, "'''");
    const dir3 = isF ? { x: -n.x, y: 0, z: n.y } : { x: -n.x, y: -n.y, z: 0 };
    M.emitEdges(sb, ph3, p3, names, "'''", G.computeEdgeVisibility(verts, faces, dir3));

    const phR = 'Rotacija u trećoj projekciji';
    const [c3] = M.emitNewProjection(sb, phR, items([lM], [Mp]), ax, n, s.mark, "'''");
    let rot = parsed.rotAngle, angle = { given: 'rotAngle', name: `zadano: ${rot}°` };
    if (view) {
      const phV = 'Ugao rotacije iz pravca pogleda s(R, S)';
      ['R', 'S'].forEach(k => sb.addMongePoint(phV, k, view[k]));
      const [r3, s3] = M.emitNewProjection(sb, phV, items(['R', 'S'], [view.R, view.S]), ax, n, s.mark, "'''");
      sb.addLine(phV, "Spoji R''' i S''' → s'''", `Pravac pogleda u trećoj projekciji.`, r3, s3, 'trace', "s'''", gd.ruler);
      const us = G.norm2(G.sub2(s3, r3)), k1 = G.add2(c3, G.scale2(us, 30)), k2 = G.sub2(c3, G.scale2(n, 30));
      sb.addLine(phV, `Kroz ${lM}''' paralela sa s'''`, `Prvi krak traženog ugla.`, c3, k1, 'construction', '', gd.par(r3, s3, "∥ s'''"));
      sb.addLine(phV, `Kroz ${lM}''' okomica na osu ${axN}`, `Drugi krak: poslije rotacije s mora biti okomit na ${w}.`, c3, k2, 'construction', '', gd.perp(G.footOnLine2(c3, ax.a, ax.b), ax.a, ax.b, `⊥ ${axN}`));
      let t = G.rad2deg(Math.atan2(k2.y - c3.y, k2.x - c3.x) - Math.atan2(k1.y - c3.y, k1.x - c3.x));
      if (t > 180) t -= 360;
      if (t < -180) t += 360;
      rot = -t;
      angle = { between: [c3, k1, k2], name: `izmjeren između ta dva kraka` };
    }
    const rad = G.deg2rad((isF ? -1 : 1) * rot);
    const p3r = p3.map((p, i) => {
      const q = G.rotate2(p, c3, rad), r = G.dist2(c3, p);
      if (r > M.EPS) {
        sb.addArc(phR, `Zarotiraj ${names[i]}''' oko ${lM}''' za ${G.fmt(rot)}°`, `Igla u ${lM}''', otvor do ${names[i]}'''; ugao uglomjerom.`, c3, r, p, q, 'arc', '', { angle: Object.assign({ deg: Math.abs(rot), a: c3, b: p }, angle) });
      }
      sb.addPoint(phR, `Označi ${names[i]}r'''`, `Tačka poslije rotacije.`, q, `${names[i]}r'''`);
      return q;
    });
    // Tačka putuje u ravni okomitoj na osu: u projekciji w paralelno sa novom osom
    const back = p3r.map((q, i) => G.intersectLines2(q, G.add2(q, n), s.proj(verts[i]), G.add2(s.proj(verts[i]), u)));
    const vr = back.map((p, i) => {
      const dist = G.dot2(G.sub2(p3r[i], G.footOnLine2(p3r[i], ax.a, ax.b)), n), x = p.x - monge.x0;
      return isF ? { x, y: dist, z: monge.y0 - p.y } : { x, y: p.y - monge.y0, z: dist };
    });
    const rn = names.map(k => `${k}r`);
    M.emitEdges(sb, 'Zarotirana treća projekcija', p3r, rn, "'''", G.computeEdgeVisibility(vr, faces, dir3));

    const phB = `Zarotirana projekcija ${w}`;
    back.forEach((p, i) => {
      const from = s.proj(verts[i]), q = p3r[i];
      if (G.dist2(from, p) > M.EPS) sb.addLine(phB, `Iz ${names[i]}${s.mark} paralela sa osom ${axN}`, `Putanja tačke pri rotaciji.`, from, p, 'construction', '', gd.par(ax.a, ax.b, `∥ ${axN}`));
      if (G.dist2(q, p) > M.EPS) sb.addLine(phB, `Iz ${rn[i]}''' okomica na osu ${axN}`, `Presjek sa putanjom je ${rn[i]}${s.mark}.`, q, p, 'construction', '', gd.perp(G.footOnLine2(q, ax.a, ax.b), ax.a, ax.b, `⊥ ${axN}`));
      sb.addPoint(phB, `Označi ${rn[i]}${s.mark}`, `Presjek paralele i okomice.`, p, `${rn[i]}${s.mark}`);
    });
    M.emitEdges(sb, phB, back, rn, s.mark, G.computeEdgeVisibility(vr, faces, VIEW[w]));

    const phO = `Zarotirana projekcija ${o.which}`;
    const last = M.emitNewProjection(sb, phO, vr.map((v, i) => ({
      name: rn[i], from: back[i], d: (isF ? 1 : -1) * v[d], a: G.footOnLine2(p3r[i], ax.a, ax.b), b: p3r[i]
    })), { a: monge.X(-60), b: monge.X(60), name: 'x' }, { x: 0, y: 1 }, s.mark, o.mark);
    M.emitEdges(sb, phO, last, rn, o.mark, G.computeEdgeVisibility(vr, faces, VIEW[o.which]));

    const notes = (solid.notes || []).concat(isF ? [] : [{ level: 'warn', text: "Rotacija oko horizontale h: predznak ugla je izveden po uzoru na rotaciju oko frontale — provjeri sa službenim rješenjem." }]);
    return { title: `${solid.title} — Rotacija za ${G.fmt(rot)}° oko ${isF ? 'frontale f' : 'horizontale h'}`, notes, monge, steps: sb.steps, result3D: { names, verts: vr } };
  }

  function solve(parsed) {
    return /^rotation/.test(parsed.type) ? solveRotation(parsed) : solveTransformation(parsed);
  }

  return { solve, solveRotation, begin, drawBothViews, transform, axisThrough, axis34Through };
})();
