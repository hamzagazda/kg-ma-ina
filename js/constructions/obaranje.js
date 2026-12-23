/* ==========================================================================
   obaranje.js — obaranje ravnine oko prvog traga, vraćanje, visina tijela
   Priklonica po je hipotenuza trougla (udaljenost od traga, z). Nagib joj je isti
   za cijelu ravninu, pa se za svaku novu tačku povuče paralela sa prvom priklonicom.
   traces.po / traces.poF = nacrtana priklonica uz prvi / drugi trag.
   ========================================================================== */

(function (M) {
  const G = window.KGGeom;
  const gd = M.guide;
  const EPS = M.EPS;
  // Obara se oko prvog traga (traces.about = 'H'), ili oko drugog ('F') kad tijelo dodiruje F
  const base_ = (monge, traces) => M.side(monge, traces, traces.about || 'H');
  const other_ = (monge, traces) => M.side(monge, traces, traces.about === 'F' ? 'H' : 'F');
  const poOf = traces => (traces.about === 'F' ? traces.poF : traces.po);
  // Ravnina okomita na projekciju u koju se obara
  const isVertical = traces => Math.abs(traces.eq.n[traces.about === 'F' ? 'y' : 'z']) < 1e-6;

  // Strana na koju se obaraju tačke ispred / iznad ravni crteža
  function chooseObaranjeDir(monge, traces) {
    const { n } = traces.eq;
    const s = base_(monge, traces);
    if (isVertical(traces)) return G.perp2(G.norm2(G.sub2(s.b, s.a)));
    return G.norm2(s.isH ? { x: -n.x * Math.sign(n.z), y: -n.y * Math.sign(n.z) } : { x: -n.x * Math.sign(n.y), y: n.z * Math.sign(n.y) });
  }

  // Samo koordinate: P', podnožje na tragu, Po, (P). a–b je duž dužine |z|.
  function rabbatPoint(monge, P3, traces, outDir) {
    const s = base_(monge, traces), h = P3[s.height];
    const pH = s.proj(P3);
    const foot = G.footOnLine2(pH, s.a, s.b);
    const u = G.norm2(G.sub2(s.b, s.a));
    const pO = G.add2(pH, G.scale2(u, -h));
    const trueDist = Math.hypot(G.dist2(foot, pH), h);
    const pTrue = G.add2(foot, G.scale2(outDir, (h < 0 ? -1 : 1) * trueDist));
    const flat = G.dist2(pH, foot) < EPS;
    return { pH, foot, pO, pTrue, trueDist, a: flat ? foot : pH, b: flat ? pTrue : pO };
  }

  // Priklonica uz trag which: Po = P + udaljenost ∥ tragu, pa spoj sa podnožjem
  function emitPriklonica(sb, monge, ph, name, P3, traces, which, len) {
    const s = M.side(monge, traces, which), o = M.side(monge, traces, which === 'H' ? 'F' : 'H');
    const p = s.proj(P3), foot = G.footOnLine2(p, s.a, s.b);
    const u = G.norm2(G.sub2(s.b, s.a));
    const h = P3[s.height];
    const pO = G.add2(p, G.scale2(u, -h));
    const on = sb.freeName(`${name}o`);
    const past = G.add2(p, G.scale2(G.norm2(G.sub2(p, foot)), len || 0));
    sb.addLine(ph, `Kroz ${name}${s.mark} okomica na ${s.name}`, `Po njoj se tačka ${name} kreće pri obaranju.`, foot, len ? past : p, 'construction', '', gd.perp(foot, s.a, s.b, `⊥ ${s.name}`));
    sb.addLine(ph, `Iz ${name}${s.mark} ∥ ${s.name} nanesi ${s.height}(${name}) = ${G.fmt(Math.abs(h))} mm → ${on}`, `Dužinu uzmi šestarom iz druge projekcije: od ose x do ${name}${o.mark}.`, p, pO, 'construction', '',
      gd.par(s.a, s.b, `∥ ${s.name}`, { a: monge.X(P3.x), b: o.proj(P3), destA: p, destB: pO }));
    sb.addPoint(ph, `Označi ${on}`, `Kraj nanesene dužine.`, pO, on);
    sb.addLine(ph, `Spoji podnožje na ${s.name} sa ${on} → priklonica po`, `Prava udaljenost tačke ${name} od traga je po = ${G.fmt(G.dist2(foot, pO))} mm.`, foot, pO, 'trace', sb.freeName(which === 'H' ? 'po' : 'poF'), gd.ruler);
    const res = { a: foot, b: pO, p, name: on };
    if (which === 'H') traces.po = traces.po || res; else traces.poF = traces.poF || res;
    return res;
  }

  // ---- Obori tačku P u ravninu crteža ----
  function emitObaranjePoint(sb, monge, ph, name, P3, traces, oDir) {
    const s = base_(monge, traces), o = other_(monge, traces), h = s.height;
    const r = rabbatPoint(monge, P3, traces, oDir);
    const lab = `(${name})`;
    if (sb.isMarked(r.pTrue, lab)) return r;
    if (Math.abs(P3[h]) < EPS) {
      sb.addPoint(ph, `${lab} se poklapa sa ${name}${s.mark}`, `${h}(${name}) = 0: tačka je na samom tragu, pa se pri obaranju ne pomjera.`, r.pTrue, lab);
      return r;
    }
    if (isVertical(traces)) {
      sb.addLine(ph, `Iz ${name}${s.mark} okomica na ${s.name} dužine ${h}(${name}) → ${lab}`, `Ravnina je okomita na ${s.which}, pa je udaljenost od traga jednaka ${h} = ${G.fmt(Math.abs(P3[h]))} mm.`, r.foot, r.pTrue, 'construction', '',
        gd.perp(r.foot, s.a, s.b, `⊥ ${s.name}`, { a: monge.X(P3.x), b: o.proj(P3), destA: r.foot, destB: r.pTrue }));
      sb.addPoint(ph, `Označi ${lab}`, `Oborena tačka.`, r.pTrue, lab);
      return r;
    }
    const pk = emitPriklonica(sb, monge, ph, name, P3, traces, s.which, r.trueDist - G.dist2(r.foot, r.pH) + 4);
    sb.addArc(ph, `Šestarom iz podnožja prenesi po na okomicu → ${lab}`, `Igla u podnožju na ${s.name}, otvor do ${pk.name} (po = ${G.fmt(r.trueDist)} mm).`, r.foot, r.trueDist, r.pO, r.pTrue, 'arc');
    sb.addPoint(ph, `Označi ${lab}`, `Tačka ${name} u pravoj veličini.`, r.pTrue, lab);
    return r;
  }

  // ---- Vrati oborenu tačku (P) u projekciju ----
  function emitReturnObaranjePoint(sb, monge, ph, name, P3, traces, oDir) {
    const s = base_(monge, traces), o = other_(monge, traces), h = s.height;
    const r = rabbatPoint(monge, P3, traces, oDir);
    const lab = `${name}${s.mark}`;
    if (sb.isMarked(r.pH, lab)) return r;
    if (Math.abs(P3[h]) < EPS) {
      sb.addPoint(ph, `${lab} se poklapa sa (${name})`, `Tačka je na tragu ${s.name}.`, r.pH, lab);
      return r;
    }
    sb.addLine(ph, `Iz (${name}) okomica na ${s.name}`, `Povuci do traga.`, r.pTrue, r.foot, 'construction', '', gd.perp(r.foot, s.a, s.b, `⊥ ${s.name}`));
    if (isVertical(traces)) {
      sb.addPoint(ph, `Označi ${lab}`, `Ravnina je okomita na ${s.which}, pa je projekcija na samom tragu.`, r.pH, lab);
      return r;
    }
    const po = poOf(traces) || M.ensurePriklonica(sb, monge, ph, '', null, traces, s.which);
    const on = sb.freeName(`${name}o`);
    const ext = G.add2(r.pO, G.scale2(G.norm2(G.sub2(r.pO, r.foot)), 4));
    if (G.dist2(po.a, r.foot) > EPS) {
      sb.addLine(ph, `Kroz podnožje paralela sa priklonicom po`, `Nagib ravnine je svuda isti, pa je i priklonica za ${name} paralelna sa po.`, r.foot, ext, 'construction', '', gd.par(po.a, po.b, '∥ po'));
    } else if (G.dist2(r.foot, r.pO) > G.dist2(po.a, po.b)) {
      sb.addLine(ph, `Produži priklonicu po`, `Tačka ${name} je dalje od traga.`, po.b, ext, 'construction', '', gd.ruler);
    }
    sb.addArc(ph, `Šestarom iz podnožja vrati (${name}) na priklonicu → ${on}`, `Igla u podnožju, otvor do (${name}) (r = ${G.fmt(r.trueDist)} mm).`, r.foot, r.trueDist, r.pTrue, r.pO, 'arc');
    sb.addPoint(ph, `Označi ${on}`, `Presjek luka i priklonice.`, r.pO, on);
    sb.addLine(ph, `Iz ${on} paralela sa ${s.name} → ${lab}`, `Povuci do okomice iz (${name}).`, r.pO, r.pH, 'construction', '', gd.par(s.a, s.b, `∥ ${s.name}`));
    sb.addPoint(ph, `Označi ${lab}`, `${s.word} tačke ${name}.`, r.pH, lab);
    return r;
  }

  // ---- Obori drugi trag: (eF) ----
  function emitObaranjeTraceF(sb, monge, ph, traces, oDir) {
    const { eq, E, label } = traces;
    const name = `(${label.toLowerCase()}F)`;
    const trF = M.traceLine3(eq.n, eq.d, 'F');
    if (Math.abs(eq.n.x) < 1e-6) {
      const F0 = { x: 0, y: 0, z: E.ez };
      if (!sb.isMarked(monge.F(F0), `${label}z`)) sb.addPoint(ph, `Označi ${label}z`, `Presjek ${traces.fName} i ose P''.`, monge.F(F0), `${label}z`);
      const r = emitObaranjePoint(sb, monge, ph, `${label}z`, F0, traces, oDir);
      const [a, b] = M.spanLineThrough(r.pTrue, G.sub2(traces.hB, traces.hA), [r.pTrue], 55);
      sb.addLine(ph, `Kroz (${label}z) paralela sa ${traces.hName} → ${name}`, `Oba traga su paralelna sa osom x, pa ostaju paralelna i nakon obaranja.`, a, b, 'trace', name, gd.par(traces.hA, traces.hB, `∥ ${traces.hName}`));
      return { pA: a, pB: b, uDir: G.norm2(G.sub2(b, a)), name };
    }
    const ex3 = { x: eq.d / eq.n.x, y: 0, z: 0 };
    const pEx = monge.X(ex3.x);
    const u = trF.u.z >= 0 ? trF.u : G.scale3(trF.u, -1);
    const F0 = G.add3(ex3, G.scale3(u, 50));
    const f = monge.F(F0), r = rabbatPoint(monge, F0, traces, oDir);
    sb.addPoint(ph, `Izaberi bilo koju tačku F0'' na ${traces.fName}`, `Slobodan izbor: ovdje 50 mm od ${label}x.`, f, "F0''", 'point', { tool: 'ruler', free: true });
    sb.addLine(ph, `Vertikala iz F0'' do ose x → F0'`, `F0 leži u F (y = 0), pa je F0' na osi x.`, f, r.pH, 'construction', '', gd.perpX(monge, f.x));
    sb.addPoint(ph, `Označi F0'`, `Na osi x.`, r.pH, "F0'");
    traces.F0 = F0;
    sb.addLine(ph, `Iz F0' okomica na ${traces.hName}`, `Po njoj se F0 obara.`, r.foot, G.add2(r.pTrue, G.scale2(G.norm2(G.sub2(r.pTrue, r.foot)), 4)), 'construction', '', gd.perp(r.foot, traces.hA, traces.hB, `⊥ ${traces.hName}`));
    sb.addArc(ph, `Šestarom iz ${label}x kroz F0'' presijeci okomicu → (F0)`, `|${label}x F0| se pri obaranju ne mijenja, a u F se vidi u pravoj veličini.`, pEx, G.dist2(pEx, f), f, r.pTrue, 'arc');
    sb.addPoint(ph, `Označi (F0)`, `Presjek luka i okomice.`, r.pTrue, '(F0)');
    const [a, b] = M.spanLineThrough(pEx, G.sub2(r.pTrue, pEx), [pEx, r.pTrue], 35);
    sb.addLine(ph, `Spoji ${label}x i (F0) → oboreni trag ${name}`, `Na njemu su sve tačke ravnine koje leže u F.`, a, b, 'trace', name, gd.ruler);
    return { pA: a, pB: b, uDir: G.norm2(G.sub2(b, a)), name };
  }

  // ---- Visina tijela okomito na ravninu osnove → projekcija gornje tačke ----
  // measure: { given } ili { a, b } — odakle je visina
  function emitHeightViaPriklonica(sb, monge, ph, base, top, B3, T3, traces, measure) {
    const s = base_(monge, traces), k = s.height, mk = s.mark;
    const h = G.dist3(B3, T3);
    const tP = s.proj(T3), bP = s.proj(B3), lab = `${top}${mk}`;
    if (isVertical(traces)) {
      sb.addLine(ph, `Iz ${base}${mk} okomica na ${s.name} dužine h = ${G.fmt(h)} mm → ${lab}`, `Ravnina osnove je okomita na ${s.which}, pa se visina tijela ovdje vidi u pravoj veličini.`, bP, tP, 'construction', '',
        gd.perp(bP, s.a, s.b, `⊥ ${s.name}`, Object.assign({}, measure, { destA: bP, destB: tP })));
      sb.addPoint(ph, `Označi ${lab}`, `${s.word} tačke ${top}.`, tP, lab);
      return { sameHeightAs: base, base3: B3 };
    }
    const po = M.ensurePriklonica(sb, monge, ph, base, B3, traces, s.which);
    const u = G.norm2(G.sub2(s.b, s.a));
    const from = G.add2(bP, G.scale2(u, -B3[k])), tO = G.add2(tP, G.scale2(u, -T3[k]));
    const onTrace = Math.abs(B3[k]) < EPS;
    const on = sb.freeName(`${top}o`);
    const fromName = onTrace ? `${base}${mk}` : sb.nameAt(from) || `${base}o`;
    sb.addLine(ph, `Iz ${fromName} okomica na priklonicu dužine h = ${G.fmt(h)} mm → ${on}`, `Visina tijela je okomita na ravninu, a sa strane se ravnina vidi kao priklonica po.`, from, tO, 'construction', '',
      gd.perp(from, po.a, po.b, '⊥ po', Object.assign({}, measure, { destA: from, destB: tO })));
    sb.addPoint(ph, `Označi ${on}`, `Kraj visine.`, tO, on);
    if (onTrace) sb.addLine(ph, `Kroz ${base}${mk} okomica na ${s.name}`, `Na njoj leži ${lab}.`, bP, G.add2(tP, G.scale2(G.norm2(G.sub2(tP, bP)), 4)), 'construction', '', gd.perp(bP, s.a, s.b, `⊥ ${s.name}`));
    if (Math.abs(T3[k]) > EPS) sb.addLine(ph, `Iz ${on} paralela sa ${s.name} → ${lab}`, `Povuci do okomice kroz ${base}${mk}. Dužina |${lab}${on}| je ${k}(${top}).`, tO, tP, 'construction', '', gd.par(s.a, s.b, `∥ ${s.name}`));
    sb.addPoint(ph, `Označi ${lab}`, `${s.word} tačke ${top}.`, tP, lab);
    return { rab: { a: tP, b: tO } };
  }

  // ---- Druga projekcija gornje tačke (from = projekcija koju već imamo) ----
  // how = { rab } | { measure, base3, baseName } | { sameHeightAs, base3 } | { parallelTo: {a,b,label}, base3, baseName }
  function emitTopPointAcross(sb, monge, ph, name, P3, traces, how) {
    const s = base_(monge, traces), o = other_(monge, traces), k = s.height;
    const src = s.proj(P3), dst = o.proj(P3), X = monge.X(P3.x), lab = `${name}${o.mark}`;
    if (sb.isMarked(dst, lab)) return;
    const vertical = why => {
      if (G.dist2(src, dst) > EPS) sb.addLine(ph, `Vertikala iz ${name}${s.mark}`, why, src, dst, 'construction', '', gd.perpX(monge, src.x));
    };
    if (how.parallelTo) {
      const ref = how.parallelTo, from = o.proj(how.base3), bn = `${how.baseName}${o.mark}`;
      if (G.dist2(from, dst) < EPS) {
        sb.addPoint(ph, `${lab} se poklapa sa ${bn}`, `Ivica je okomita na ${o.which}.`, dst, lab);
        return;
      }
      const along = Math.abs(from.x - dst.x) < EPS;      // ivica je vertikalna: presjeka nema, treba mjera
      if (!along) vertical(`Na njoj leži ${lab}.`);
      const q = G.dist2(from, dst) / G.dist2(ref.a, ref.b);
      sb.addLine(ph, `Iz ${bn} paralela sa ${ref.label} → ${lab}`, along ? `Ivica je vertikalna, pa dužinu prenesi šestarom.` : `Povuci do vertikale iz ${name}${s.mark}.`, from, dst, 'construction', '',
        gd.par(ref.a, ref.b, `∥ ${ref.label}`, along ? { a: ref.a, b: ref.b, ratio: Math.abs(q - 1) < 1e-6 ? undefined : q, destA: from, destB: dst } : undefined));
    } else if (how.sameHeightAs) {
      if (Math.abs(o.proj(how.base3).x - dst.x) > EPS) vertical(`Na njoj leži ${lab}.`);
      if (G.dist2(o.proj(how.base3), dst) > EPS) sb.addLine(ph, `Horizontala iz ${how.sameHeightAs}${o.mark} → ${lab}`, `Obje tačke imaju isti ${k}.`, o.proj(how.base3), dst, 'construction', '', gd.parX(monge));
    } else if (how.measure) {
      const from = o.proj(how.base3);
      sb.addLine(ph, `Iz ${how.baseName}${o.mark} okomica na ${o.name} dužine ${G.fmt(G.dist2(from, dst))} mm → ${lab}`, `Osnova je paralelna sa ${s.which}, pa se visina vidi u pravoj veličini.`, from, dst, 'construction', '',
        gd.perp(from, o.a, o.b, `⊥ ${o.name}`, Object.assign({}, how.measure, { destA: from, destB: dst })));
    } else {
      vertical(`Na njoj leži ${lab}.`);
      if (Math.abs(P3[k]) > EPS) {
        sb.addPoint(ph, `Šestarom od ose x nanesi ${k}(${name}) = ${G.fmt(Math.abs(P3[k]))} mm → ${lab}`, `Dužina je iz konstrukcije sa priklonicom.`, dst, lab, 'point',
          { tool: 'compass', measure: Object.assign({}, how.rab, { destA: X, destB: dst }) });
        return;
      }
    }
    sb.addPoint(ph, `Označi ${lab}`, `${o.word} tačke ${name}.`, dst, lab);
  }

  Object.assign(M, {
    chooseObaranjeDir, rabbatPoint, emitPriklonica, emitObaranjePoint, emitReturnObaranjePoint,
    emitObaranjeTraceF, emitHeightViaPriklonica, emitTopPointAcross
  });
})(window.KGMonge);
