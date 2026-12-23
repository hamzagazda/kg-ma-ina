/* ==========================================================================
   points.js — tačka u ravnini, profilni pogled, prodor pravca kroz ravninu,
   prava dužina duži i nanošenje prave dužine na pravac.
   ========================================================================== */

(function (M) {
  const G = window.KGGeom;
  const gd = M.guide;
  const EPS = 0.0021;   // mm: ispod ovoga se dvije tačke na papiru smatraju istom (kao TOL u sources.js)

  // ---- Bokocrt (3. projekcija, lijevo od O): y se lukom iz O prenosi na osu x ----
  // Tačka na osi P (udaljenost y od O) -> ista udaljenost na osi x
  function turnY(sb, monge, phase, name, y, back) {
    const O = monge.X(0), onP = monge.Y(y), onX = monge.X(-y);
    sb.addArc(phase, `Šestarom iz O prenesi y(${name}) na ${back ? 'osu P\'' : 'osu x'}`,
      `Igla u O, otvor do tačke na ${back ? 'osi x' : "osi P'"}, luk za 90°.`, O, Math.abs(y), back ? onX : onP, back ? onP : onX, 'arc');
    return back ? onP : onX;
  }

  function profilePoint(sb, monge, phase, name, P3) {
    const H = monge.H(P3), F = monge.F(P3);
    const p3 = { x: monge.x0 - P3.y, y: F.y };
    if (Math.abs(P3.y) > EPS) {
      if (Math.abs(H.x - monge.x0) > EPS) {
        sb.addLine(phase, `Iz ${name}' horizontala do ose P'`, `Prenosimo y(${name}) u profilni pogled.`, H, monge.Y(P3.y), 'construction', '', gd.parX(monge));
      }
      turnY(sb, monge, phase, name, P3.y);
      if (Math.abs(P3.z) > EPS) {
        sb.addLine(phase, `Vertikala za ${name}''' sa ose x`, `Na njoj leži ${name}'''.`, monge.X(-P3.y), p3, 'construction', '', gd.perpX(monge, p3.x));
      }
    }
    if (G.dist2(F, p3) > EPS) {
      sb.addLine(phase, `Horizontala iz ${name}'' → ${name}'''`, `Visina z(${name}) je ista u 2. i 3. projekciji.`, F, p3, 'construction', '', gd.parX(monge));
    }
    sb.addPoint(phase, `Označi ${name}'''`, `Treća (profilna) projekcija tačke ${name}.`, p3, `${name}'''`);
    return p3;
  }

  // Presjek ravnine sa profilnom ravninom na x: duž od (y1, z=0) do (y=0, z2)
  function profileCut(sb, monge, phase, traces, x) {
    const { n, d } = traces.eq;
    const alongX = Math.abs(n.x) < 1e-6;
    if (alongX && traces.profile) return traces.profile;
    const rest = d - n.x * x;
    const y1 = rest / n.y, z2 = rest / n.z;
    const nm = traces.label;
    const Pz = { x: monge.x0, y: monge.y0 - z2 };
    const gN = sb.freeName('g'), kN = sb.freeName('k');
    if (!alongX) {
      const oneH = { x: monge.x0 + x, y: monge.y0 + y1 }, twoF = { x: monge.x0 + x, y: monge.y0 - z2 };
      sb.addPoint(phase, `Presjek vertikale sa ${traces.hName}`, `Profilna ravnina na x = ${G.fmt(x)} mm siječe ${traces.hName}.`, oneH, gN);
      if (Math.abs(x) > EPS) sb.addLine(phase, `Iz ${gN} horizontala do ose P'`, `Prenos u profilni pogled.`, oneH, monge.Y(y1), 'construction', '', gd.parX(monge));
      sb.addPoint(phase, `Presjek vertikale sa ${traces.fName}`, `Ista profilna ravnina siječe ${traces.fName}.`, twoF, kN);
      if (Math.abs(x) > EPS) sb.addLine(phase, `Iz ${kN} horizontala do ose P''`, `Prenos u profilni pogled.`, twoF, Pz, 'construction', '', gd.parX(monge));
      sb.addPoint(phase, `Označi ${kN}'''`, `Na osi P''.`, Pz, `${kN}'''`);
    }
    const Py = turnY(sb, monge, phase, alongX ? `${nm}y` : gN, y1);
    const pyN = `${alongX ? `${nm}y` : gN}'''`;
    sb.addPoint(phase, `Označi ${pyN}`, `Kraj luka na osi x.`, Py, pyN);
    const cut = { a: Py, b: Pz };
    const [a, b] = G.extendSeg2(Py, Pz, 12, 12);
    sb.addLine(phase, `Profilni trag ${nm.toLowerCase()}'''`, `Spoji preneseni y sa osom x i z na osi P'' — tako se ravnina vidi sa strane.`, a, b, 'trace', `${nm.toLowerCase()}'''`, gd.ruler);
    if (alongX) traces.profile = cut;
    return cut;
  }

  // ---- Tačka P leži u ravnini i poznata joj je jedna projekcija: nađi drugu ----
  // from = 'H' (znamo P', tražimo P'') ili 'F' (znamo P'', tražimo P').
  // rab = { a, b }: duž sa obaranja čija je dužina tražena udaljenost od ose x.
  function emitPlanePointAcross(sb, monge, phase, name, P3, traces, from, rab) {
    const s = M.side(monge, traces, from), t = M.side(monge, traces, from === 'H' ? 'F' : 'H');
    const src = s.proj(P3), dst = t.proj(P3), X = monge.X(P3.x);
    const [xA, xB] = M.xAxisEnds(monge);
    const verb = s.isH ? 'Podigni' : 'Spusti';
    const S = `${name}${s.mark}`, D = `${name}${t.mark}`;
    const mark = why => sb.addPoint(phase, `Označi ${D}`, why, dst, D);
    const vertical = (a, b, title, desc) => {
      if (G.dist2(a, b) > EPS) sb.addLine(phase, title, desc, a, b, 'construction', '', gd.perpX(monge, a.x));
    };
    const isPerpX = tr => tr.has && Math.abs(tr.a.x - tr.b.x) < 1e-6;

    if (Math.abs(P3[s.height]) < EPS) {
      vertical(src, X, `${verb} vertikalu iz ${S} do ose x`, `${s.height}(${name}) = 0, pa je ${D} na samoj osi x.`);
      return mark(`${D} leži na osi x.`);
    }
    if (t.has && (!s.has || isPerpX(s)) && !isPerpX(t)) {
      vertical(src, dst, `${verb} vertikalu iz ${S} do ${t.name}`, `Ravnina je u ovoj projekciji vidljiva kao prava ${t.name}, pa su sve njene tačke na tom tragu.`);
      return mark(`Presjek vertikale i traga ${t.name}.`);
    }

    // Sutražnica paralelna sa tragom s: src → osa x → trag t → dst
    const direct = () => {
      if (!s.has || !t.has || isPerpX(t)) return null;
      const X1 = G.intersectLines2(src, G.add2(src, G.sub2(s.b, s.a)), xA, xB);
      const Y = X1 && G.intersectLines2(X1, { x: X1.x, y: X1.y + 10 }, t.a, t.b);
      if (!Y || !M.near(X1, src, 320)) return null;
      return { pts: [X1, Y], draw() {
        if (G.dist2(src, X1) > EPS) sb.addLine(phase, `Sutražnica iz ${S} ∥ ${s.name} do ose x`, `Lenjir uz ${s.name}, klizni do ${S}, povuci do ose x.`, src, X1, 'construction', '', gd.par(s.a, s.b, `∥ ${s.name}`));
        vertical(X1, Y, `Sa ose x vertikala do ${t.name}`, `Druga projekcija kraja sutražnice leži na ${t.name}.`);
        if (G.dist2(Y, dst) > EPS) sb.addLine(phase, `Horizontala sa ${t.name} za ${D}`, `Druga projekcija sutražnice je paralelna sa osom x.`, Y, dst, 'construction', '', gd.parX(monge));
        if (Math.abs(Y.x - dst.x) > EPS) vertical(src, dst, `${verb} vertikalu iz ${S} do horizontale`, `Presjek daje ${D}.`);
      } };
    };
    // Sutražnica paralelna sa tragom t: src → trag s → osa x → dst
    const other = () => {
      if (!s.has || !t.has || isPerpX(t)) return null;
      const Y = G.intersectLines2(src, { x: src.x + 10, y: src.y }, s.a, s.b);
      if (!Y || !M.near(Y, src, 320)) return null;
      const X1 = { x: Y.x, y: monge.y0 };
      return { pts: [Y, X1], draw() {
        if (G.dist2(src, Y) > EPS) sb.addLine(phase, `Sutražnica iz ${S} ∥ x do ${s.name}`, `Horizontala kroz ${S} do traga ${s.name}.`, src, Y, 'construction', '', gd.parX(monge));
        vertical(Y, X1, `Sa ${s.name} vertikala do ose x`, `Kraj sutražnice leži na osi x.`);
        if (G.dist2(X1, dst) > EPS) sb.addLine(phase, `Sa ose x paralela sa ${t.name} za ${D}`, `Druga projekcija ove sutražnice je paralelna sa ${t.name}.`, X1, dst, 'construction', '', gd.par(t.a, t.b, `∥ ${t.name}`));
        if (Math.abs(X1.x - dst.x) > EPS) vertical(src, dst, `${verb} vertikalu iz ${S} do paralele`, `Presjek daje ${D}.`);
      } };
    };
    const byCompass = () => rab && { pts: [], draw() {
      vertical(src, X, `${verb} vertikalu iz ${S} preko ose x`, `Na njoj leži ${D}.`);
      sb.addPoint(phase, `Šestarom prenesi ${s.height}(${name}) = ${G.fmt(Math.abs(P3[s.height]))} mm → ${D}`, `Igla na osi x, na vertikali iz ${S}.`, dst, D, 'point',
        { tool: 'compass', measure: { a: rab.a, b: rab.b, destA: X, destB: dst } });
    } };
    const byProfile = () => (Math.abs(traces.eq.n.y) > 1e-6 && Math.abs(traces.eq.n.z) > 1e-6) && { pts: [], draw() {
      const cut = profileCut(sb, monge, phase, traces, P3.x);
      const inP = { x: monge.x0 - P3.y, y: monge.y0 - P3.z };
      void cut;
      if (from === 'H') {
        if (Math.abs(src.x - monge.x0) > EPS) sb.addLine(phase, `Iz ${S} horizontala do ose P'`, `Prenosimo y(${name}) u profilni pogled.`, src, monge.Y(P3.y), 'construction', '', gd.parX(monge));
        const q = turnY(sb, monge, phase, name, P3.y);
        vertical(q, inP, `Vertikala do profilnog traga → ${name}'''`, `${name}''' leži na profilnom tragu ravnine.`);
        sb.addPoint(phase, `Označi ${name}'''`, `Tačka u bokocrtu.`, inP, `${name}'''`);
        sb.addLine(phase, `Horizontala iz ${name}''' za ${D}`, `Visina z(${name}) se prenosi horizontalno.`, inP, dst, 'construction', '', gd.parX(monge));
      } else {
        sb.addLine(phase, `Iz ${S} horizontala do profilnog traga → ${name}'''`, `Visina z(${name}) se prenosi horizontalno.`, src, inP, 'construction', '', gd.parX(monge));
        sb.addPoint(phase, `Označi ${name}'''`, `Tačka u bokocrtu.`, inP, `${name}'''`);
        const q = monge.X(-P3.y);
        vertical(inP, q, `Iz ${name}''' vertikala do ose x`, `Udaljenost od O je y(${name}).`);
        turnY(sb, monge, phase, name, P3.y, true);
        if (Math.abs(dst.x - monge.x0) > EPS) sb.addLine(phase, `Sa ose P' horizontala za ${D}`, `Na njoj leži ${D}.`, monge.Y(P3.y), dst, 'construction', '', gd.parX(monge));
      }
      vertical(src, dst, `${verb} vertikalu iz ${S} do horizontale`, `Presjek daje ${D}.`);
    } };

    const ways = [direct(), byCompass(), other(), byProfile()].filter(Boolean);
    if (!ways.length) throw new Error(`Za tačku ${name} nema izvodljive konstrukcije druge projekcije.`);
    const way = ways.find(w => w.pts.every(M.onSheet)) || ways[0];
    way.draw();
    if (!sb.isMarked(dst, D)) mark(`Presjek daje ${D}.`);
    return undefined;
  }

  // Zadana tačka u ravnini: jedna koordinata je "-" i nalazi se konstrukcijom.
  // names: kako se mjere zovu u zadatku ako nisu y(P), z(P) (npr. { y: 'd2', z: 'd1' })
  function emitGivenPlanePoint(sb, monge, phase, name, raw, P3, traces, names = {}) {
    const miss = ['x', 'y', 'z'].filter(k => typeof raw[k] !== 'number' || !isFinite(raw[k]))[0];
    if (!miss) { sb.addMongePoint(phase, name, P3); return; }
    if (miss !== 'x') {
      const from = miss === 'y' ? 'F' : 'H';
      sb.addMongePoint(phase, name, P3, from);
      emitPlanePointAcross(sb, monge, phase, name, P3, traces, from);
      return;
    }
    // Znamo y i z: sutražnica na visini z siječe se sa pravom na dubini y
    const O = monge.X(0), onZ = monge.Z(P3.z), onY = monge.Y(P3.y), H = monge.H(P3), F = monge.F(P3);
    const nz = names.z || `z(${name})`, ny = names.y || `y(${name})`;
    const Y = G.intersectLines2(onZ, { x: onZ.x + 10, y: onZ.y }, traces.fA, traces.fB);
    const X1 = { x: Y.x, y: monge.y0 };
    const tick = (p, label, given) => {
      sb.addPoint(phase, `Od O nanesi ${label} = ${G.fmt(G.dist2(O, p))} mm`, `Po vertikalnoj osi.`, p, '', 'tick', { tool: 'ruler', measure: { given, destA: O, destB: p } });
      sb.steps[sb.steps.length - 1].name = label;
    };
    if (Math.abs(P3.z) > EPS) {
      tick(onZ, nz, nz);
      sb.addLine(phase, `Horizontala na visini ${nz} do ${traces.fName}`, `Druga projekcija sutražnice na toj visini.`, onZ, Y, 'construction', '', gd.parX(monge));
      sb.addLine(phase, `Sa ${traces.fName} vertikala do ose x`, `Kraj sutražnice leži u F.`, Y, X1, 'construction', '', gd.perpX(monge, X1.x));
      if (G.dist2(X1, H) > EPS) sb.addLine(phase, `Sa ose x paralela sa ${traces.hName}`, `Prva projekcija sutražnice; na njoj leži ${name}'.`, X1, G.add2(H, G.scale2(G.norm2(G.sub2(H, X1)), 4)), 'construction', '', gd.par(traces.hA, traces.hB, `∥ ${traces.hName}`));
    }
    if (Math.abs(P3.y) > EPS) {
      tick(onY, ny, ny);
      sb.addLine(phase, `Horizontala na dubini ${ny} → ${name}'`, Math.abs(P3.z) > EPS ? `Presjek sa sutražnicom.` : `z(${name}) = 0, pa ${name}' leži na tragu ${traces.hName}.`, onY, H, 'construction', '', gd.parX(monge));
    }
    sb.addPoint(phase, `Označi ${name}'`, `Prva projekcija tačke ${name}.`, H, `${name}'`);
    if (G.dist2(H, F) > EPS) sb.addLine(phase, `Vertikala iz ${name}' → ${name}''`, `Do visine ${nz}.`, H, F, 'construction', '', gd.perpX(monge, H.x));
    sb.addPoint(phase, `Označi ${name}''`, `Druga projekcija tačke ${name}.`, F, `${name}''`);
  }

  // ---- Prodor pravca l(P1, P2) kroz ravninu ----
  function emitLinePlaneIntersection(sb, monge, phase, l, P1, P2, eq, traces, out, opts = {}) {
    const ln = opts.line || (m => l + m);      // ivica se piše A'D', a pravac l'
    const I = M.intersectLinePlane3(P1, P2, eq.n, eq.d);
    const iH = monge.H(I), iF = monge.F(I);
    const dir = G.sub3(P2, P1);
    const hName = traces.hName, fName = traces.fName, pl = traces.label;
    const flatH = Math.hypot(dir.x, dir.y) < 1e-6, flatF = Math.hypot(dir.x, dir.z) < 1e-6;
    const up = () => {
      if (G.dist2(iH, iF) > EPS) sb.addLine(phase, `Vertikala iz ${out}' na ${ln("''")}`, `Presjek daje ${out}''.`, iH, iF, 'construction', '', gd.perpX(monge, iH.x));
      sb.addPoint(phase, `Označi ${out}''`, `Druga projekcija prodora ${out}.`, iF, `${out}''`);
    };
    const down = () => {
      if (G.dist2(iH, iF) > EPS) sb.addLine(phase, `Vertikala iz ${out}'' na ${ln("'")}`, `Presjek daje ${out}'.`, iF, iH, 'construction', '', gd.perpX(monge, iF.x));
      sb.addPoint(phase, `Označi ${out}'`, `Prva projekcija prodora ${out}.`, iH, `${out}'`);
    };

    if (flatH || flatF) {
      const m = flatH ? "'" : "''";
      sb.addPoint(phase, `${out}${m} se poklapa sa ${ln(m)}`, `Pravac ${l} je okomit na ${flatH ? 'H' : 'F'}, pa se cijeli vidi kao jedna tačka.`, flatH ? iH : iF, `${out}${m}`);
      emitPlanePointAcross(sb, monge, phase, out, I, traces, flatH ? 'H' : 'F');
      return I;
    }
    if (Math.abs(eq.n.z) < 1e-6 && Math.abs(dir.x) > 1e-6) {
      sb.addPoint(phase, `Presjek ${ln("'")} ∩ ${hName} → ${out}'`, `Ravnina ${pl} je okomita na H, pa se u H vidi kao prava ${hName}.`, iH, `${out}'`);
      up();
      return I;
    }
    if (Math.abs(eq.n.y) < 1e-6 && Math.abs(dir.x) > 1e-6) {
      sb.addPoint(phase, `Presjek ${ln("''")} ∩ ${fName} → ${out}''`, `Ravnina ${pl} je okomita na F, pa se u F vidi kao prava ${fName}.`, iF, `${out}''`);
      down();
      return I;
    }

    // Pomoćna ravnina kroz pravac: P ⊥ H (which = 'H') ili Q ⊥ F (which = 'F')
    const aux = which => {
      const s = M.side(monge, traces, which), t = M.side(monge, traces, which === 'H' ? 'F' : 'H');
      if (!s.has || !t.has) return null;
      const a = s.proj(P1), b = s.proj(P2), [xA, xB] = M.xAxisEnds(monge);
      const p1 = G.intersectLines2(a, b, s.a, s.b);
      const p2 = G.intersectLines2(a, b, xA, xB);
      if (!p1 || !p2) return null;
      const p1x = { x: p1.x, y: monge.y0 };
      const p2t = G.intersectLines2(p2, { x: p2.x, y: p2.y + 10 }, t.a, t.b);
      if (!p2t || G.dist2(p1x, p2t) < 0.05) return null;
      const io = s.proj(I), it = t.proj(I);
      // Presječnica se smije skoro poklapati sa pravcem samo ako nema bolje mogućnosti
      const cross = Math.abs(G.cross2(G.norm2(G.sub2(p2t, p1x)), G.norm2(G.sub2(t.proj(P2), t.proj(P1)))));
      if (cross < 1e-4) return null;
      return { pts: [p1, p2, p2t], cross, draw() {
        const n1 = sb.freeName(opts.idxTag || '1', s.mark), n2 = sb.freeName(opts.idxTag2 || '2', s.mark);
        const aName = s.isH ? 'P' : 'Q';
        const [e1, e2] = M.spanLineThrough(a, G.sub2(b, a), [a, b, io, p1, p2], 6);
        sb.addLine(phase, `Kroz ${ln(s.mark)} pomoćna ravnina ${aName} ⊥ ${which}`, `Produži ${ln(s.mark)} da presiječe ${s.name} i osu x. U ovoj projekciji se pomoćna ravnina poklapa sa ${ln(s.mark)}.`, e1, e2, 'construction', '', gd.ruler);
        sb.addPoint(phase, `${n1}${s.mark} = ${ln(s.mark)} ∩ ${s.name}`, `Prva zajednička tačka ravnina ${aName} i ${pl}.`, p1, `${n1}${s.mark}`);
        if (G.dist2(p1, p1x) > EPS) sb.addLine(phase, `Vertikala iz ${n1}${s.mark} do ose x → ${n1}${t.mark}`, `Tačka ${n1} leži u ${which}, pa joj je druga projekcija na osi x.`, p1, p1x, 'construction', '', gd.perpX(monge, p1.x));
        sb.addPoint(phase, `Označi ${n1}${t.mark}`, `Na osi x.`, p1x, `${n1}${t.mark}`);
        sb.addPoint(phase, `${n2}${s.mark} = ${ln(s.mark)} ∩ osa x`, `Odavde ide drugi trag pomoćne ravnine.`, p2, `${n2}${s.mark}`);
        if (G.dist2(p2, p2t) > EPS) sb.addLine(phase, `Vertikala iz ${n2}${s.mark} do ${t.name} → ${n2}${t.mark}`, `Drugi trag ravnine ${aName} je okomit na osu x.`, p2, p2t, 'construction', '', gd.perpX(monge, p2.x));
        sb.addPoint(phase, `Označi ${n2}${t.mark}`, `Druga zajednička tačka ravnina ${aName} i ${pl}.`, p2t, `${n2}${t.mark}`);
        const [q1, q2] = M.spanLineThrough(p1x, G.sub2(p2t, p1x), [p1x, p2t, it], 6);
        sb.addLine(phase, `Presječnica ${n1}${t.mark}–${n2}${t.mark}`, `Spoji ${n1}${t.mark} i ${n2}${t.mark}. Gdje presiječe ${ln(t.mark)}, tu je ${out}${t.mark}.`, q1, q2, 'trace', '', gd.ruler);
        sb.addPoint(phase, `Prodor ${out}${t.mark}`, `Presjek presječnice i ${ln(t.mark)}.`, it, `${out}${t.mark}`);
        (s.isH ? down : up)();
      } };
    };
    const ways = Math.abs(dir.x) > 1e-6 ? [aux('H'), aux('F')].filter(Boolean) : [];
    const good = ways.filter(w => w.pts.every(M.onSheet));
    const roomy = good.filter(w => G.dist2(w.pts[0], w.pts[2]) > 5);   // predaleke ili preblizu tačke daju netačan crtež
    const best = (roomy.length ? roomy : good.length ? good : ways.filter(w => w.pts.every(p => M.near(p, iH, 900)))).sort((p, q) => q.cross - p.cross)[0];
    if (best) { best.draw(); return I; }

    if (Math.abs(dir.x) > 1e-6 && Math.abs(eq.n.x) > 1e-6) throw new Error(`Prodor ${out}: pomoćne tačke padaju predaleko van papira.`);
    // Pravac ili ravnina se vide tek sa strane: bokocrt
    const readH = Math.abs(eq.n.z) < 1e-6, readF = !readH && Math.abs(eq.n.y) < 1e-6;
    if (readH) sb.addPoint(phase, `Presjek ${ln("'")} ∩ ${hName} → ${out}'`, `Ravnina je okomita na H.`, iH, `${out}'`);
    if (readF) sb.addPoint(phase, `Presjek ${ln("''")} ∩ ${fName} → ${out}''`, `Ravnina je okomita na F.`, iF, `${out}''`);
    const cut = readH || readF ? null : profileCut(sb, monge, phase, traces, P1.x);
    const own = (P, d) => (sb.nameAt(monge.H(P)) || d).replace(/'+$/, '');
    const n1 = opts.n1 || own(P1, `${l}₁`), n2 = opts.n2 || own(P2, `${l}₂`);
    const perp = opts.perp && cut;                       // okomica na ravninu: druga tačka nije poznata, ali smjer jeste
    const a3 = profilePoint(sb, monge, phase, n1, P1), i3 = { x: monge.x0 - I.y, y: iF.y };
    const b3 = perp ? i3 : profilePoint(sb, monge, phase, n2, P2);
    const [e1, e2] = M.spanLineThrough(a3, G.sub2(b3, a3), [a3, b3, i3], 6);
    if (perp) sb.addLine(phase, `Kroz ${n1}''' okomica na profilni trag`, `Sa strane se vidi pravi ugao između okomice i ravnine.`, e1, e2, 'construction', `${l}'''`, gd.perp(i3, cut.a, cut.b, '⊥ profilni trag'));
    else sb.addLine(phase, `Spoji ${n1}'''–${n2}''' (pravac ${ln("'''")})`, `Pravac ${l} u bokocrtu.`, e1, e2, 'construction', '', gd.ruler);
    const across = (p, q, t) => { if (G.dist2(p, q) > EPS) sb.addLine(phase, t, `Visina je ista u F i bokocrtu.`, p, q, 'construction', '', gd.parX(monge)); };
    const fromH = () => {            // y prodora iz H u bokocrt
      if (Math.abs(I.y) < EPS) return;
      if (Math.abs(iH.x - monge.x0) > EPS) sb.addLine(phase, `Iz ${out}' horizontala do ose P'`, `Prenos y(${out}).`, iH, monge.Y(I.y), 'construction', '', gd.parX(monge));
      turnY(sb, monge, phase, out, I.y);
      if (Math.abs(I.z) > EPS) sb.addLine(phase, `Vertikala do ${ln("'''")}`, `Presjek je ${out}'''.`, monge.X(-I.y), i3, 'construction', '', gd.perpX(monge, i3.x));
    };
    const toH = () => {              // y prodora iz bokocrta u H
      if (Math.abs(I.y) > EPS) {
        if (Math.abs(I.z) > EPS) sb.addLine(phase, `Iz ${out}''' vertikala do ose x`, `Udaljenost od O je y(${out}).`, i3, monge.X(-I.y), 'construction', '', gd.perpX(monge, i3.x));
        turnY(sb, monge, phase, out, I.y, true);
        if (Math.abs(iH.x - monge.x0) > EPS) sb.addLine(phase, `Sa ose P' horizontala na ${ln("'")}`, `Presjek daje ${out}'.`, monge.Y(I.y), iH, 'construction', '', gd.parX(monge));
      }
      sb.addPoint(phase, `Označi ${out}'`, `Prva projekcija prodora.`, iH, `${out}'`);
    };
    if (readH) fromH();
    if (readF) across(iF, i3, `Horizontala iz ${out}'' na ${ln("'''")}`);
    sb.addPoint(phase, `Prodor ${out}''' na ${ln("'''")}`, readH || readF ? `Prenesen iz projekcije u kojoj je već poznat.` : `Presjek pravca i profilnog traga: sa strane se prodor vidi direktno.`, i3, `${out}'''`);
    if (!readF && Math.abs(dir.z) > 1e-6) { across(i3, iF, `Horizontala iz ${out}''' na ${ln("''")}`); sb.addPoint(phase, `Označi ${out}''`, `Druga projekcija prodora.`, iF, `${out}''`); }
    if (readH) return I;
    if (!readF && Math.abs(dir.x) > 1e-6 && Math.abs(dir.z) > 1e-6) { down(); return I; }
    toH();
    if (Math.abs(dir.z) <= 1e-6) up();
    return I;
  }

  // ---- Podnožje okomice iz V na ravninu ----
  function emitFootPerpOnPlane(sb, monge, phase, vName, V, eq, traces, out, opts = {}) {
    const S = M.footOnPlane(V, eq.n, eq.d);
    ['H', 'F'].forEach(w => {
      const s = M.side(monge, traces, w);
      const v = s.proj(V), f = s.proj(S);
      if (!s.has || G.dist2(v, f) < EPS) return;
      const foot = G.footOnLine2(v, s.a, s.b);
      const [a, b] = M.spanLineThrough(v, G.sub2(f, v), [v, f], 10);
      sb.addLine(phase, `Okomica n${s.mark} ⊥ ${s.name} kroz ${vName}${s.mark}`, `Okomica na ravninu je u svakoj projekciji okomita na odgovarajući trag.`, a, b, 'construction', `n${s.mark}`, gd.perp(foot, s.a, s.b, `⊥ ${s.name}`));
    });
    // Ravnina paralelna sa H ili F: jedan trag ne postoji, ali okomica je paralelna sa osom x ili je tačka
    return emitLinePlaneIntersection(sb, monge, phase, 'n', V, S, eq, traces, out, Object.assign({ n1: vName, perp: true }, opts));
  }

  // ---- Prava dužina duži AB (pravougli trougao nad prvom projekcijom) ----
  // Vraća { dist, pStart, pEnd }: duž na papiru koja ima pravu dužinu.
  function emitTrueLength(sb, monge, phase, a, b, A, B, opts = {}) {
    const aH = monge.H(A), bH = monge.H(B), aF = monge.F(A), bF = monge.F(B);
    const dist = G.dist3(A, B), dz = Math.abs(B.z - A.z);
    const seg = opts.segName || `${a}${b}`, lab = opts.lenLabel || 'd';

    if (G.dist2(aH, bH) < EPS) {
      sb.addLine(phase, `Prava dužina |${seg}| = |${a}''${b}''| = ${G.fmt(dist)} mm`, `Duž je okomita na H, pa se u F vidi u pravoj veličini.`, aF, bF, 'trace', lab, gd.ruler);
      return { dist, pStart: aF, pEnd: bF, startName: `${a}''`, endName: `${b}''` };
    }
    if (!opts.skipProjLine || dz < EPS) {
      sb.addLine(phase, dz < EPS ? `|${a}'${b}'| je već prava dužina (${G.fmt(dist)} mm)` : `Spoji ${a}' i ${b}'`, dz < EPS ? `z(${a}) = z(${b}), pa je duž paralelna sa H.` : `Nad ovom duži gradimo pravougli trougao.`, aH, bH, dz < EPS ? 'trace' : 'construction', '', gd.ruler);
    }
    if (dz < EPS) return { dist, pStart: aH, pEnd: bH, startName: `${a}'`, endName: `${b}'` };

    // Razlika visina se prvo napravi vidljivom na vertikali kroz B''
    const lvl = { x: bF.x, y: aF.y };
    if (G.dist2(aF, lvl) > EPS) {
      sb.addLine(phase, `Horizontala iz ${a}'' do vertikale kroz ${b}''`, `Od te horizontale do ${b}'' je razlika visina Δz.`, aF, lvl, 'construction', '', gd.parX(monge));
    }
    let nAB = G.perp2(G.norm2(G.sub2(bH, aH)));
    if (nAB.y < 0) nAB = G.scale2(nAB, -1);
    if (opts.flip) nAB = G.scale2(nAB, -1);
    const bO = G.add2(bH, G.scale2(nAB, dz));
    const o = sb.freeName(`${b}o`);
    sb.addLine(phase, `Iz ${b}' okomica dužine Δz = ${G.fmt(dz)} mm → ${o}`, `Trokut pod 90° na ${a}'${b}', Δz prenesi šestarom iz 2. projekcije.`, bH, bO, 'construction', '',
      gd.perp(bH, aH, bH, `⊥ ${a}'${b}'`, { a: lvl, b: bF, destA: bH, destB: bO }));
    sb.addPoint(phase, `Označi ${o}`, `Kraj katete Δz.`, bO, o);
    sb.addLine(phase, `Spoji ${a}'–${o}: prava dužina |${seg}| = ${G.fmt(dist)} mm`, `Hipotenuza pravouglog trougla.`, aH, bO, 'trace', lab, gd.ruler);
    return { dist, pStart: aH, pEnd: bO, startName: `${a}'`, endName: o, bO };
  }

  // ---- Nanesi pravu dužinu len od A prema B → out (negativan len = na suprotnu stranu) ----
  // opts.measure: odakle je dužina ({ given } iz teksta zadatka ili { a, b } sa crteža)
  function emitMarkLengthOnRay(sb, monge, phase, a, b, A, B, len, out, opts = {}) {
    const P = G.add3(A, G.scale3(G.norm3(G.sub3(B, A)), len));
    const aH = monge.H(A), bH = monge.H(B), pH = monge.H(P);
    const aF = monge.F(A), bF = monge.F(B), pF = monge.F(P);
    const L = `${G.fmt(Math.abs(len))} mm`, away = len < 0 ? ', na suprotnu stranu' : '';
    const hint = (from, to) => Object.assign({}, opts.measure, { destA: from, destB: to });

    if (!opts.skipRays) {
      [["'", aH, bH, pH], ["''", aF, bF, pF]].forEach(([m, p, q, r]) => {
        if (G.dist2(p, q) < EPS) return;
        const [e1, e2] = M.spanLineThrough(p, G.sub2(q, p), [p, q, r], 8);
        sb.addLine(phase, `Povuci pravac ${a}${m}${b}${m}`, `Spoji i produži.`, e1, e2, 'construction', '', gd.ruler);
      });
    }
    if (G.dist2(aH, bH) < EPS || Math.abs(B.z - A.z) < EPS) {
      const flat = G.dist2(aH, bH) < EPS;
      const [m, p, q] = flat ? ["''", aF, pF] : ["'", aH, pH];
      sb.addPoint(phase, `Od ${a}${m} nanesi ${L}${away} → ${out}${m}`, `U ovoj projekciji se pravac vidi u pravoj veličini.`, q, `${out}${m}`, 'point', { tool: 'compass', measure: hint(p, q) });
      if (flat) { sb.addPoint(phase, `${out}' se poklapa sa ${a}'`, `Pravac je okomit na H.`, pH, `${out}'`); return P; }
    } else {
      const tl = emitTrueLength(sb, monge, phase, a, b, A, B, { skipProjLine: true, flip: opts.flip });
      const pO = G.add2(aH, G.scale2(G.norm2(G.sub2(tl.pEnd, aH)), len));
      const o = sb.freeName(`${out}o`);
      if (len < 0) sb.addLine(phase, `Produži hipotenuzu preko ${a}'`, `Tijelo je na suprotnoj strani od ${b}.`, aH, G.add2(pO, G.scale2(G.norm2(G.sub2(pO, aH)), 4)), 'trace', '', gd.ruler);
      if (len > tl.dist) sb.addLine(phase, `Produži hipotenuzu preko ${tl.endName}`, `Tražena dužina je veća od |${a}${b}|.`, tl.pEnd, G.add2(pO, G.scale2(G.norm2(G.sub2(pO, aH)), 4)), 'trace', '', gd.ruler);
      sb.addPoint(phase, `Od ${a}' po hipotenuzi nanesi ${L}${away} → ${o}`, `Na hipotenuzi su dužine prave.`, pO, o, 'point', { tool: 'compass', measure: hint(aH, pO) });
      sb.addLine(phase, `Iz ${o} okomica na ${a}'${b}' → ${out}'`, `Vraćamo pravu dužinu u prvu projekciju.`, pO, pH, 'construction', '', gd.perp(pH, aH, bH, `⊥ ${a}'${b}'`));
      sb.addPoint(phase, `Označi ${out}'`, `Prva projekcija tačke ${out}.`, pH, `${out}'`);
    }
    if (Math.abs(B.x - A.x) > 1e-6) {
      sb.addLine(phase, `Vertikala iz ${out}' na ${a}''${b}''`, `Presjek daje ${out}''.`, pH, pF, 'construction', '', gd.perpX(monge, pH.x));
    } else {
      // Pravac je u profilnoj ravnini: vertikala ga ne siječe, omjer se prenosi profilnim pogledom
      const a3 = profilePoint(sb, monge, phase, a, A), b3 = profilePoint(sb, monge, phase, b, B);
      const p3 = { x: monge.x0 - P.y, y: pF.y };
      const [e1, e2] = M.spanLineThrough(a3, G.sub2(b3, a3), [a3, b3, p3], 6);
      sb.addLine(phase, `Spoji ${a}'''–${b}'''`, `Pravac u profilnom pogledu.`, e1, e2, 'construction', '', gd.ruler);
      if (Math.abs(pH.x - monge.x0) > EPS) sb.addLine(phase, `Iz ${out}' horizontala do ose P'`, `Prenos y(${out}).`, pH, monge.Y(P.y), 'construction', '', gd.parX(monge));
      turnY(sb, monge, phase, out, P.y);
      sb.addLine(phase, `Vertikala do pravca → ${out}'''`, `Presjek je ${out}'''.`, monge.X(-P.y), p3, 'construction', '', gd.perpX(monge, p3.x));
      sb.addLine(phase, `Horizontala iz ${out}''' na ${a}''${b}''`, `Presjek daje ${out}''.`, p3, pF, 'construction', '', gd.parX(monge));
    }
    sb.addPoint(phase, `Označi ${out}''`, `Druga projekcija tačke ${out}.`, pF, `${out}''`);
    return P;
  }

  Object.assign(M, {
    EPS, turnY, profilePoint, profileCut, emitPlanePointAcross, emitGivenPlanePoint,
    emitLinePlaneIntersection, emitFootPerpOnPlane, emitTrueLength, emitMarkLengthOnRay
  });
})(window.KGMonge);
