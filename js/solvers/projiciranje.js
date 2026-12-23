/* ==========================================================================
   projiciranje.js — Oblast 5: tijelo u ravnini E, na osi SV, na pravcu p(M,N),
   konus i valjak. Ovdje je samo redoslijed; same konstrukcije su u constructions/.
   ========================================================================== */

window.KGSolverProjiciranje = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const ALPHA = 'ABCDEFGHIJKLMNOP';
  const letters = (parsed, from, to) => [...ALPHA].slice(from, to).map(k => lbl(parsed, k));

  function lbl(parsed, key) {
    return (parsed.labels && parsed.labels[key] && String(parsed.labels[key]).trim()) || key;
  }

  function start(parsed) {
    const monge = G.makeMonge(parsed.origin.ox, parsed.origin.oy);
    const sb = SB.create(monge);
    sb.addMongeAxes(130, 130, 125, 130);
    return { monge, sb };
  }

  // Tragovi ravnine: iz odsječaka ili kroz tri zadane tačke P, Q, R
  function givenPlane(sb, monge, parsed, lE) {
    const q = parsed.planePts;
    if (parsed.planeMode !== 'three_points' || !q || !q.P || !q.Q || !q.R) return M.drawPlaneTraces(sb, monge, parsed.planeE, lE);
    ['P', 'Q', 'R'].forEach(k => sb.addMongePoint(`Zadane tačke ravnine ${lE}`, k, q[k]));
    return M.emitPlaneFromLineAndPoint(sb, monge, `Tragovi ravnine ${lE}(P, Q, R)`, 'p', q.P, q.Q, q.R, lE, { lM: 'P', lN: 'Q', lA: 'R' }).traces;
  }

  // Gornji dio tijela visine h nad pravilnom osnovom (središte S, normala nPl)
  function regularTop(sb, parsed, shape, S, sName, nPl, base, names) {
    const n = base.length, solid = parsed.solid;
    const pts = base.map(shape.pt), lab = i => shape.lab(names[i]);
    const ph = 'Visina tijela iz stranice osnove';
    const a = G.dist3(base[0], base[1]);
    const regular = solid === 'tetraedar' || solid === 'oktaedar';
    const cube = solid === 'kocka' || solid === 'heksaedar';
    const h = regular ? a * Math.sqrt(2 / 3) : cube ? a : parsed.v;
    let measure = { given: 'v' };
    if (cube) measure = { a: pts[0], b: pts[1] };
    if (regular) {
      M.emitCenterFromVertices(sb, ph, shape.pt(S), shape.lab(sName), pts, lab);
      measure = M.emitRegularHeight(sb, ph, shape.pt(S), shape.lab(sName), pts[0], lab(0), pts[1], lab(1));
    } else if (solid === 'piramida' || solid === 'zarubljena_piramida') {
      M.emitCenterFromVertices(sb, ph, shape.pt(S), shape.lab(sName), pts, lab);
    }
    const center = { P: S, name: sName }, up = G.scale3(nPl, h);
    if (solid === 'piramida' || solid === 'tetraedar') {
      return { faces: M.pyramidFaces(n), top: { kind: 'apex', P: G.add3(S, up), name: lbl(parsed, solid === 'tetraedar' ? 'D' : 'V'), center, measure }, h };
    }
    const names2 = letters(parsed, n, 2 * n);
    if (solid === 'oktaedar' || solid === 'zarubljena_piramida') {
      const k = solid === 'oktaedar' ? -1 : (parsed.topRatio || 0.5);
      const c2 = G.add3(S, up);
      return {
        faces: solid === 'oktaedar'
          ? [[0, 1, 2], [3, 4, 5], [0, 1, 5], [1, 2, 3], [2, 0, 4], [3, 4, 2], [4, 5, 0], [5, 3, 1]] : M.prismFaces(n),
        top: { kind: 'offset', pts: base.map(P => G.add3(c2, G.scale3(G.sub3(P, S), k))), names: names2, center, center2: { P: c2, name: 'S1' }, measure, k }, h
      };
    }
    return { faces: M.prismFaces(n), top: { kind: 'prism', pts: base.map(P => G.add3(P, up)), names: names2, measure }, h };
  }

  // Vrhovi pravilnog n-ugla oko S u ravnini (e1, e2); prvi je na e1
  function regularPolygon(S, e1, e2, R, n) {
    return [...Array(n).keys()].map(i => {
      const t = (2 * Math.PI * i) / n;
      return G.add3(S, G.add3(G.scale3(e1, R * Math.cos(t)), G.scale3(e2, R * Math.sin(t))));
    });
  }

  // ==================== 1. TIJELO U RAVNINI E ====================
  function solveSolidInPlane(parsed) {
    const { monge, sb } = start(parsed);
    const E = parsed.planeE, lE = lbl(parsed, 'E'), sName = lbl(parsed, 'S');
    const solid = parsed.solid;
    const mode = parsed.baseMode;
    const n = solid === 'tetraedar' || solid === 'oktaedar' ? 3
      : (solid === 'kocka' || solid === 'heksaedar' || mode === 'diag_AC') ? 4 : (parsed.nSides || 4);
    const nPl = G.planeNormal(E);
    const traces = givenPlane(sb, monge, parsed, lE);
    const names = letters(parsed, 0, n);
    const notes = [];

    // Dvije zadane tačke osnove: središte i vrh, brid AB, ili dijagonala AC
    const keys = mode === 'diag_AC' ? ['A', 'C'] : mode === 'edge_AB' ? ['A', 'B'] : ['S', 'A'];
    const [P1, P2] = keys.map(k => G.solvePointOnPlane(E, parsed.points[k]));
    const [n1, n2] = keys.map(k => lbl(parsed, k));
    if (G.dist3(P1, P2) < 1e-4) throw new Error(`Tačke ${n1} i ${n2} se poklapaju.`);
    keys.forEach((k, i) => M.emitGivenPlanePoint(sb, monge, `Tačke u ravnini ${lE}`, [n1, n2][i], parsed.points[k], [P1, P2][i], traces));

    let S, A;
    if (mode === 'diag_AC') { A = P1; S = G.scale3(G.add3(P1, P2), 0.5); }
    else if (mode === 'edge_AB') {
      A = P1;
      const inward = G.norm3(G.cross3(nPl, G.sub3(P2, P1)));
      S = G.add3(G.scale3(G.add3(P1, P2), 0.5), G.scale3(inward, G.dist3(P1, P2) / (2 * Math.tan(Math.PI / n))));
    } else { S = P1; A = P2; }
    const e1 = G.norm3(G.sub3(A, S)), e2 = G.norm3(G.cross3(nPl, e1));
    const base = regularPolygon(S, e1, e2, G.dist3(S, A), n);

    const shape = M.trueShape(monge, traces);
    const ph = shape.flat ? 'Osnova u pravoj veličini' : `Obaranje ravnine ${lE}`, phB = 'Osnova u pravoj veličini';
    if (!shape.flat) [P1, P2].forEach((P, i) => M.emitObaranjePoint(sb, monge, ph, [n1, n2][i], P, traces, shape.dir));
    const pts = base.map(shape.pt), lab = i => shape.lab(names[i]), C = shape.pt(S), cN = shape.lab(sName);
    if (mode === 'edge_AB') M.emitCenterFromSide(sb, phB, C, cN, pts, lab);
    if (mode === 'diag_AC') {
      sb.addLine(phB, `Spoji dijagonalu ${lab(0)}–${lab(2)}`, `Zadana dijagonala kvadrata.`, pts[0], pts[2], 'construction', '', M.guide.ruler);
      M.emitMidpoint(sb, phB, cN, pts[0], pts[2], lab(0), lab(2));
    }
    M.emitCircleThrough(sb, phB, C, cN, pts[0], lab(0));
    M.emitVerticesOnCircle(sb, phB, C, cN, pts, lab);
    M.emitSides(sb, phB, pts, lab, mode === 'edge_AB' ? [0] : []);

    let faces, top;
    const oblique = parsed.isOblique && parsed.points.V && (solid === 'piramida' || solid === 'prizma');
    if (oblique) {
      const V = parsed.points.V, vN = lbl(parsed, 'V');
      sb.addMongePoint('Zadani gornji centar / vrh', vN, V);
      if (solid === 'piramida') { faces = M.pyramidFaces(n); top = { kind: 'apex', P: V, name: vN }; }
      else {
        if (mode === 'edge_AB' || mode === 'diag_AC') { S = { x: S.x, y: S.y, z: S.z }; if (!shape.flat) M.emitReturnObaranjePoint(sb, monge, phB, sName, S, traces, shape.dir); M.emitPlanePointAcross(sb, monge, phB, sName, S, traces, 'H'); }
        faces = M.prismFaces(n);
        top = { kind: 'prism', pts: base.map(P => G.add3(P, G.sub3(V, S))), names: letters(parsed, n, 2 * n), axis: { A: S, B: V, a: sName, b: vN } };
      }
    } else ({ faces, top } = regularTop(sb, parsed, shape, S, sName, nPl, base, names));

    const result3D = M.finishSolid(sb, monge, { traces, base, baseNames: names, faces, top });
    const f = v => (isFinite(v) ? G.fmt(v) : '∞');
    return { title: `${parsed.label} — ${lE}(${f(E.ex)}, ${f(E.ey)}, ${f(E.ez)})`, notes, monge, steps: sb.steps, result3D };
  }

  // ==================== 2. PIRAMIDA / PRIZMA SA OSOM SV, DODIRUJE H ILI F ====================
  function solvePyramidAxisSV(parsed) {
    const { monge, sb } = start(parsed);
    const { S, V } = parsed.points, sN = lbl(parsed, 'S'), vN = lbl(parsed, 'V');
    const n = parsed.nSides || 6;
    const wall = parsed.touchPlane === 'F' ? 'F' : 'H';
    const byVertex = parsed.touchMode === 'vertex';
    sb.addMongePoint(`Zadana osa ${sN}${vN}`, sN, S);
    sb.addMongePoint(`Zadana osa ${sN}${vN}`, vN, V);
    const { traces, eq } = M.emitPlanePerpToLine(sb, monge, `Ravnina osnove E ⊥ ${sN}${vN}`, `${sN}${vN}`, S, V, 'E', { sLbl: sN, vLbl: vN });
    traces.about = wall;
    const s = M.side(monge, traces, wall);
    if (!s.has) throw new Error(`Osa ${sN}${vN} je okomita na ${wall} — osnova ne može dodirnuti ${wall}.`);

    const tr = M.traceLine3(eq.n, eq.d, wall);
    const foot = M.footOnLine3(S, tr.p0, G.add3(tr.p0, tr.u));
    const ap = G.dist3(S, foot);
    if (ap < 0.5) throw new Error(`Središte ${sN} leži na samom tragu ravnine — poluprečnik osnove bi bio 0.`);
    const e1 = G.norm3(G.sub3(foot, S)), e2 = G.norm3(G.cross3(eq.n, e1));
    const half = byVertex ? 0 : Math.PI / n;
    const at = t => G.add3(S, G.add3(G.scale3(e1, (ap / Math.cos(half)) * Math.cos(t)), G.scale3(e2, (ap / Math.cos(half)) * Math.sin(t))));
    const base = [...Array(n).keys()].map(i => at(half + (2 * Math.PI * i) / n));
    const names = letters(parsed, 0, n);

    const shape = M.trueShape(monge, traces);
    const ph = 'Osnova u pravoj veličini', C = shape.pt(S), cN = shape.lab(sN);
    M.emitObaranjePoint(sb, monge, `Obaranje središta ${sN}`, sN, S, traces, shape.dir);
    const pts = base.map(shape.pt), lab = i => shape.lab(names[i]), F2 = shape.pt(foot);
    if (byVertex) sb.addPoint(ph, `${lab(0)} je podnožje okomice na ${s.name}`, `Osnova jednim vrhom dodiruje ${wall}, i to najbliže središtu.`, pts[0], lab(0));
    else {
      M.emitRay(sb, ph, `Iz ${cN} pod ${G.fmt(180 / n)}° prema okomici → ${lab(0)}`, `Stranica je na tragu ${s.name}, a do njenog kraja je pola središnjeg ugla.`, C, F2, pts[0], 180 / n, `180° : ${n}`);
      sb.addPoint(ph, `Označi ${lab(0)}`, `Presjek kraka i traga ${s.name}.`, pts[0], lab(0));
    }
    M.emitCircleThrough(sb, ph, C, cN, pts[0], lab(0));
    if (byVertex) M.emitVerticesOnCircle(sb, ph, C, cN, pts, lab);
    else {
      sb.addPoint(ph, `Označi ${lab(n - 1)}`, `Drugi presjek kružnice i traga ${s.name}.`, pts[n - 1], lab(n - 1));
      const order = [0, ...[...Array(n - 1).keys()].map(i => n - 1 - i)];
      M.emitVerticesOnCircle(sb, ph, C, cN, order.map(i => pts[i]), i => lab(order[i]));
    }
    M.emitSides(sb, ph, pts, lab);

    const top = parsed.isPrismBody
      ? { kind: 'prism', pts: base.map(P => G.add3(P, G.sub3(V, S))), names: names.map(k => `${k}1`), axis: { A: S, B: V, a: sN, b: vN } }
      : { kind: 'apex', P: V, name: vN };
    const result3D = M.finishSolid(sb, monge, { traces, base, baseNames: names, faces: parsed.isPrismBody ? M.prismFaces(n) : M.pyramidFaces(n), top });
    return { title: `${parsed.label} — ${sN}(${S.x},${S.y},${S.z}), ${vN}(${V.x},${V.y},${V.z})`, monge, steps: sb.steps, result3D };
  }

  // ==================== 3. TIJELO SA BRIDOM NA PRAVCU p(M,N) I VRHOM A ====================
  function solveSolidEdgeLine(parsed) {
    const { monge, sb } = start(parsed);
    const { A, M: P, N: Q } = parsed.points;
    const lA = lbl(parsed, 'A'), lM = lbl(parsed, 'M'), lN = lbl(parsed, 'N');
    const solid = parsed.solid || (parsed.type === 'tetrahedron_edge_line' ? 'tetraedar' : 'kocka');
    const n = solid === 'tetraedar' ? 3 : solid === 'kocka' || solid === 'heksaedar' ? 4 : (parsed.nSides || 4);
    [[lA, A], [lM, P], [lN, Q]].forEach(([k, X]) => sb.addMongePoint('Zadani elementi', k, X));

    const uP = G.norm3(G.sub3(Q, P));
    const foot = M.footOnLine3(A, P, Q), h = G.dist3(A, foot);
    if (h < 0.5) throw new Error(`Tačka ${lA} leži na pravcu p(${lM},${lN}) — ne definiše ravninu osnove.`);
    const { traces, eq } = M.emitPlaneFromLineAndPoint(sb, monge, `Ravnina osnove E(p, ${lA})`, 'p', P, Q, A, 'E', { lM, lN, lA });

    // A je vrh osnove; stranica naspram njega leži na p
    const c = Math.cos(Math.PI / n), even = n % 2 === 0;
    const ap = even ? h / 2 : (h * c) / (1 + c);
    const a = 2 * ap * Math.tan(Math.PI / n);
    const uUp = G.norm3(G.sub3(A, foot));
    const S = G.add3(foot, G.add3(G.scale3(uUp, ap), G.scale3(uP, even ? a / 2 : 0)));
    const e1 = G.norm3(G.sub3(A, S));
    const x = G.dot3(e1, uP), y = G.dot3(e1, uUp);
    const base = regularPolygon(S, e1, G.add3(G.scale3(uP, -y), G.scale3(uUp, x)), G.dist3(S, A), n);
    const names = letters(parsed, 0, n);

    const shape = M.trueShape(monge, traces);
    const ph = 'Osnova u pravoj veličini', sN = 'S';
    if (!shape.flat) {
      [[lA, A], [lM, P], [lN, Q]].forEach(([k, X]) => M.emitObaranjePoint(sb, monge, 'Obaranje ravnine E', k, X, traces, shape.dir));
      const [t1, t2] = G.extendSeg2(shape.pt(P), shape.pt(Q), 18, 18);
      sb.addLine('Obaranje ravnine E', `Spoji (${lM})–(${lN}) → (p)`, `Pravac p u pravoj veličini.`, t1, t2, 'trace', '(p)', M.guide.ruler);
    }
    const pts = base.map(shape.pt), lab = i => shape.lab(names[i]);
    M.emitPolygonOnLine(sb, ph, shape.pt(S), shape.lab(sN), pts, lab, shape.pt(P), shape.pt(Q), shape.flat ? "p'" : '(p)');
    M.emitSides(sb, ph, pts, lab);

    const { faces, top } = regularTop(sb, Object.assign({}, parsed, { solid }), shape, S, sN, eq.n, base, names);
    const result3D = M.finishSolid(sb, monge, { traces, base, baseNames: names, faces, top });
    const kind = solid === 'tetraedar' ? 'Tetraedar' : solid === 'kocka' ? 'Kocka' : `${n}-strana ${solid}`;
    return { title: `${kind} (brid na p(${lM},${lN}), vrh ${lA}) — a = ${G.fmt(a)} mm`, monge, steps: sb.steps, result3D };
  }

  // Središte S u ravnini i visina h okomito na nju → V u obje projekcije
  function emitAxisFromHeight(sb, monge, ph, sN, vN, S, V, traces, measure) {
    if (!traces.hasH) {
      sb.addPoint(ph, `${vN}' se poklapa sa ${sN}'`, `Osa je okomita na H.`, monge.H(V), `${vN}'`);
      M.emitTopPointAcross(sb, monge, ph, vN, V, traces, { measure, base3: S, baseName: sN });
      return;
    }
    M.emitTopPointAcross(sb, monge, ph, vN, V, traces, M.emitHeightViaPriklonica(sb, monge, ph, sN, vN, S, V, traces, measure));
  }

  // ==================== 4. KONUS / VALJAK U RAVNINI E ====================
  function solveConeCylinderInPlane(parsed) {
    const { monge, sb } = start(parsed);
    const E = parsed.planeE, lE = lbl(parsed, 'E'), sN = lbl(parsed, 'S'), vN = lbl(parsed, 'V');
    const isCyl = parsed.solid === 'valjak', r = parsed.r, p = parsed.points;
    const traces = givenPlane(sb, monge, parsed, lE);
    const nPl = G.planeNormal(E);
    let S, V, h;
    if (isCyl && p.V && !p.S) {
      V = p.V;
      sb.addMongePoint('Zadano središte gornje osnove', vN, V);
      S = M.emitFootPerpOnPlane(sb, monge, `${sN} je podnožje okomice iz ${vN} na ${lE}`, vN, V, traces.eq, traces, sN);
      h = G.dist3(S, V);
    } else {
      S = G.solvePointOnPlane(E, p.S);
      M.emitGivenPlanePoint(sb, monge, `Središte osnove u ravnini ${lE}`, sN, p.S, S, traces);
      if (parsed.isOblique && p.V) {
        V = p.V;
        h = Math.abs(G.dot3(G.sub3(V, S), nPl));
        sb.addMongePoint(isCyl ? 'Zadano središte gornje osnove (kosi valjak)' : 'Zadani vrh kosog konusa', vN, V);
      } else {
        h = parsed.v;
        V = G.add3(S, G.scale3(nPl, h));
        emitAxisFromHeight(sb, monge, `Visina tijela v = ${G.fmt(h)} mm`, sN, vN, S, V, traces, { given: 'v' });
      }
    }
    if (h < 0.5) throw new Error(`Tačka ${vN} leži u ravnini ${lE} — visina tijela je 0.`);
    M.emitRevolutionSolid(sb, monge, isCyl, S, V, r, traces, { sLbl: sN, vLbl: vN });
    return { title: `${parsed.label} — r = ${r} mm, v = ${G.fmt(h)} mm`, monge, steps: sb.steps };
  }

  function solve(parsed) {
    switch (parsed.type) {
      case 'pyramid_axis_sv': return solvePyramidAxisSV(parsed);
      case 'tetrahedron_edge_line':
      case 'cube_edge_line':
      case 'solid_edge_line': return solveSolidEdgeLine(parsed);
      case 'cone_cylinder_plane': return solveConeCylinderInPlane(parsed);
      default: return solveSolidInPlane(parsed);
    }
  }

  return { solve, solveSolidInPlane, regularPolygon, emitAxisFromHeight };
})();
