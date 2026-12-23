/* ==========================================================================
   sources.js — ODAKLE JE UZETA SVAKA MJERA
   Čita gotove korake redom i za svaku tačku, liniju i otvor šestara iz same
   geometrije nalazi porijeklo među onim što je do tada nacrtano ili zadano.
   Tekst "uzeto odatle" se ne piše ručno u solverima, pa ne može protivrječiti
   crtežu. Ono što se ne može objasniti ide u `step.gaps` (= preskočen korak)
   i na tome pada tests/sources.js.
   ========================================================================== */

window.KGSources = (function () {
  const G = window.KGGeom;
  const TOL = 2e-3;      // mm: solveri računaju tačno, pa je podudaranje strogo
  const ANG = 2e-5;      // sin ugla za ∥ i ⊥
  const mm = v => `${G.fmt(v)} mm`;
  const same = (p, q) => Math.abs(p.x - q.x) < TOL && Math.abs(p.y - q.y) < TOL;
  const sinBetween = (u, v) => Math.abs(G.cross2(G.norm2(u), G.norm2(v)));
  const cosBetween = (u, v) => Math.abs(G.dot2(G.norm2(u), G.norm2(v)));

  // ---- Zadane vrijednosti iz teksta zadatka -> [{ name, value }] ----
  function collectGiven(task) {
    const out = [];
    const skip = /^(origin|id|rad|nSides|labels|label|title|desc|grafickiId|warnings|errors|notes|slot.*)$/;
    (function walk(node, path) {
      if (typeof node === 'number' && isFinite(node)) {
        const key = path[path.length - 1];
        const owner = path[path.length - 2];
        const coord = /^[xyz]$/.test(key) && owner !== undefined;
        const who = coord ? (task.labels && task.labels[owner]) || String(owner) : null;
        out.push({ name: coord ? `${key}(${who})` : key, owner: who, value: node });
      } else if (node && typeof node === 'object') {
        Object.keys(node).forEach(k => { if (!skip.test(k)) walk(node[k], path.concat(k)); });
      }
    })(task || {}, []);
    return out;
  }

  // ---- Nacrtani elementi ----
  function curveOf(step) {
    const p = step.prim;
    if (p.type === 'line') return { type: 'line', a: { x: p.x1, y: p.y1 }, b: { x: p.x2, y: p.y2 }, step };
    if (p.type === 'arc' || p.type === 'circle') return { type: 'circle', c: { x: p.cx, y: p.cy }, r: p.r, step };
    if (p.type === 'ellipse') return { type: 'ellipse', c: { x: p.cx, y: p.cy }, rx: p.rx, ry: p.ry, rot: G.deg2rad(p.rotDeg || 0), step };
    if (p.type === 'path') return { type: 'path', pts: p.pts, closed: p.closed, step };
    return null;
  }

  function onCurve(c, p) {
    if (c.type === 'line') {
      const len = G.dist2(c.a, c.b);
      if (len < TOL) return false;
      return Math.abs(G.cross2(G.sub2(c.b, c.a), G.sub2(p, c.a))) / len < TOL;
    }
    if (c.type === 'circle') return Math.abs(G.dist2(c.c, p) - c.r) < TOL;
    if (c.type === 'ellipse') {
      if (c.ry < TOL || c.rx < TOL) return false;
      const q = G.rotate2(p, c.c, -c.rot);
      const e = Math.hypot((q.x - c.c.x) / c.rx, (q.y - c.c.y) / c.ry);
      return Math.abs(e - 1) * Math.min(c.rx, c.ry) < 0.01;
    }
    return c.pts.some((q, i) => {
      const n = c.pts[i + 1] || (c.closed ? c.pts[0] : null);
      if (same(p, q)) return true;
      return n && G.dist2(p, q) + G.dist2(p, n) - G.dist2(q, n) < 1e-3;
    });
  }

  // Pravac tangente krive u tački (za provjeru da dvije krive stvarno sijeku, ne poklapaju se)
  function tangentAt(c, p) {
    if (c.type === 'line') return G.sub2(c.b, c.a);
    if (c.type === 'circle') return G.perp2(G.sub2(p, c.c));
    if (c.type === 'ellipse') {
      const q = G.rotate2(p, c.c, -c.rot);
      const t = { x: -(q.y - c.c.y) / (c.ry * c.ry), y: (q.x - c.c.x) / (c.rx * c.rx) };
      return G.rotate2(t, { x: 0, y: 0 }, c.rot);
    }
    return null;
  }

  function analyze(steps, task) {
    const given = collectGiven(task);
    const pts = [];      // imenovane tačke
    const curves = [];
    const ends = [];     // krajevi ranijih poteza
    const paper = [
      { type: 'line', a: { x: 0, y: 0 }, b: { x: 0, y: G.A3_H }, name: 'lijevi rub papira' },
      { type: 'line', a: { x: 0, y: G.A3_H }, b: { x: G.A3_W, y: G.A3_H }, name: 'donji rub papira' }
    ];
    const at = s => `(korak ${s.index})`;

    // Mjesta koja kasniji potezi stvarno koriste: takav kraj linije ne smije biti proizvoljan
    const usedLater = (p, idx, u) => {
      for (let i = idx + 1; i < steps.length; i++) {
        const q = steps[i].prim;
        // Linija preko iste linije: njen kraj je jednako proizvoljan kao i ovaj
        if (u && q.type === 'line' && sinBetween(u, { x: q.x2 - q.x1, y: q.y2 - q.y1 }) < 1e-6) continue;
        if (q.type === 'point' && same(q, p)) return steps[i];
        if (q.type === 'line' && (same({ x: q.x1, y: q.y1 }, p) || same({ x: q.x2, y: q.y2 }, p))) return steps[i];
        if (q.cx !== undefined && same({ x: q.cx, y: q.cy }, p)) return steps[i];
        if (q.type === 'arc' && (same({ x: q.x1, y: q.y1 }, p) || same({ x: q.x2, y: q.y2 }, p))) return steps[i];
      }
      return null;
    };
    // Linija-nosilac: q još nije određena, tačno mjesto daje tek jedan od naredna 4 poteza
    // (presječe je druga linija/luk ili se na nju nanese mjera).
    const fixedNext = (q, u, idx) => {
      for (let i = idx + 1; i < Math.min(idx + 5, steps.length); i++) {
        const s = steps[i], t = s.prim;
        if (t.type === 'point' && same(t, q)) return s.guide && s.guide.measure ? s : null;
        if (t.type === 'line' && [[t.x1, t.y1], [t.x2, t.y2]].some(([x, y]) => same({ x, y }, q))
          && sinBetween(u, { x: t.x2 - t.x1, y: t.y2 - t.y1 }) > 1e-3) return s;
        if (t.type === 'arc' && (same({ x: t.x2, y: t.y2 }, q))) return s;
      }
      return null;
    };
    // Povuci liniju 4 mm preko q da se vidi da q tu nastaje tek presjekom
    const overshoot = (prim, q, K) => {
      const e = G.add2(q, G.scale2(G.norm2(G.sub2(q, K)), 4));
      if (same({ x: prim.x1, y: prim.y1 }, q)) { prim.x1 = e.x; prim.y1 = e.y; } else { prim.x2 = e.x; prim.y2 = e.y; }
      return e;
    };
    // Ime koje će tačka dobiti u nekom od narednih koraka
    const futureName = (p, idx) => {
      const s = steps.slice(idx, idx + 4).find(t => t.prim.type === 'point' && t.prim.label && same(t.prim, p));
      return s ? s.prim.label : '';
    };

    const pointAt = p => pts.find(q => same(q, p)) || null;
    const nameOfPt = p => { const q = pointAt(p); return q ? q.label : ''; };

    function curveName(c) {
      if (c.name) return c.name;
      const s = c.step, p = s.prim;
      if (s.isMongeAxis === 'x') return `osa x ${at(s)}`;
      const kind = { line: 'linija', arc: 'luk', circle: 'kružnica', ellipse: 'elipsa', path: 'kriva' }[p.type];
      if (p.label && !/[=\d]/.test(p.label)) return `${kind} ${p.label} ${at(s)}`;
      if (p.type === 'line') {
        const a = nameOfPt(c.a), b = nameOfPt(c.b);
        if (a && b) return `linija ${a}–${b} ${at(s)}`;
        if (a || b) return `linija kroz ${a || b} ${at(s)}`;
      } else if (c.c && nameOfPt(c.c)) return `${kind} oko ${nameOfPt(c.c)} ${at(s)}`;
      return `${kind} iz koraka ${s.index}`;
    }

    // ---- Porijeklo jedne tačke: imenovana / kraj / presjek ----
    function known(p) {
      const q = pointAt(p);
      if (q) return { text: `tačka ${q.label} ${at(q.step)}`, name: q.label, step: q.step };
      const hits = curves.filter(c => onCurve(c, p));
      for (let i = hits.length - 1; i >= 0; i--) {
        for (let j = i - 1; j >= 0; j--) {
          const u = tangentAt(hits[i], p), v = tangentAt(hits[j], p);
          if (u && v && sinBetween(u, v) < 1e-3) continue;
          return { text: `presjek: ${curveName(hits[j])} i ${curveName(hits[i])}`, name: '', step: hits[i].step };
        }
      }
      const e = ends.find(t => t.ok && same(t.p, p));
      if (e) {
        const len = (e.step.sources || []).find(q => /^dužinu/.test(q.za));   // odmah reci i odakle je ta dužina
        return { text: `kraj linije iz koraka ${e.step.index}${len ? ` (${len.od})` : ''}`, name: '', step: e.step };
      }
      return null;
    }

    const ratioText = k => {
      for (let q = 2; q <= 12; q++) for (let p = 1; p < q; p++) if (Math.abs(p / q - k) < 1e-9) return p === 1 && q === 2 ? 'polovina' : `${p}/${q}`;
      return `${G.fmt(k * 100)}%`;
    };
    // hint.given se provjerava: "zadano" smije pisati samo ako taj broj stvarno stoji u zadatku
    function isGiven(name, len) {
      return given.some(v => v.name === name && Math.abs(Math.abs(v.value) - len) < 1e-6);
    }

    // ---- Porijeklo dužine ----
    function lengthSource(len, hint, targetName, center) {
      if (hint && hint.given) {
        const k = hint.ratio || 1;
        if (!isGiven(hint.given, len / k)) return null;
        return { text: `zadano u zadatku: ${hint.show || hint.given} = ${mm(len / k)}${hint.ratio ? `, od toga ${ratioText(k)} = ${mm(len)}` : ''}`, given: true };
      }
      if (hint && hint.a && hint.b) {
        const na = known(hint.a), nb = known(hint.b), k = hint.ratio || 1;
        if (!na || !nb || Math.abs(G.dist2(hint.a, hint.b) * k - len) > TOL) return null;
        const nm = na.name && nb.name ? `razmak ${na.name} – ${nb.name}` : `razmak od [${na.text}] do [${nb.text}]`;
        const full = G.dist2(hint.a, hint.b);
        return { text: hint.ratio ? `${nm} = ${mm(full)}, od toga ${ratioText(k)} = ${mm(len)}` : `${nm} = ${mm(len)}, uzet sa crteža`, a: hint.a, b: hint.b };
      }
      const owner = String(targetName || '').replace(/[^A-Za-z0-9]/g, '');
      const g = given.filter(v => Math.abs(Math.abs(v.value) - len) < 1e-6);
      const own = g.find(v => v.owner && v.owner === owner) || (new Set(g.map(v => v.name)).size === 1 ? g[0] : null);
      if (own) return { text: `zadano u zadatku: ${own.name} = ${mm(own.value)}`, given: true };
      const near = center && pts.find(q => Math.abs(G.dist2(q, center) - len) < TOL);
      if (near) return { text: `razmak do tačke ${near.label} = ${mm(len)}, uzet sa crteža`, a: center, b: near };
      for (let i = pts.length - 1; i >= 0; i--) {
        for (let j = i - 1; j >= 0; j--) {
          if (Math.abs(G.dist2(pts[i], pts[j]) - len) < TOL) {
            return { text: `razmak ${pts[j].label} – ${pts[i].label} = ${mm(len)}, uzet sa crteža`, a: pts[j], b: pts[i] };
          }
        }
      }
      // Udaljenost tačke od nacrtane linije (npr. visina iznad ose x)
      for (let i = pts.length - 1; i >= 0; i--) {
        for (const c of curves) {
          if (c.type !== 'line') continue;
          const f = G.footOnLine2(pts[i], c.a, c.b);
          if (Math.abs(G.dist2(pts[i], f) - len) < TOL) {
            return { text: `udaljenost tačke ${pts[i].label} od: ${curveName(c)} = ${mm(len)}, uzeta sa crteža`, a: f, b: pts[i] };
          }
        }
      }
      return null;
    }

    // ---- Porijeklo pravca linije kroz jednu poznatu tačku ----
    function directionSource(u, k, step) {
      const g = step.guide || {};
      const ref = (h, rel) => {
        if (!h || !h.a || !h.b) return null;
        const v = G.sub2(h.b, h.a);
        const ok = rel === 'par' ? sinBetween(u, v) < ANG : cosBetween(u, v) < ANG;
        if (!ok) return null;
        const c = paper.concat(curves).find(t => t.type === 'line' && sinBetween(G.sub2(t.b, t.a), v) < ANG && onCurve(t, h.a));
        // Lenjir se može prisloniti i na dvije označene tačke između kojih linija nije povučena
        const p = !c && nameOfPt(h.a), q = !c && nameOfPt(h.b);
        if (p && q) return { rel, a: h.a, b: h.b, c: { type: 'line', a: h.a, b: h.b, name: `pravac kroz tačke ${p} i ${q}` } };
        return c ? { rel, a: c.a, b: c.b, c } : null;
      };
      const through = pts.find(q => !same(q, k) && Math.abs(G.cross2(G.norm2(u), G.sub2(q, k))) < TOL);
      if (g.angle) {
        const { deg, name, a, b } = g.angle;
        const v = G.sub2(b, a), c = Math.abs(cosBetween(u, v) - Math.abs(Math.cos(G.deg2rad(deg)))) < 1e-6;
        const armDrawn = curves.some(t => t.type === 'line' && onCurve(t, a) && onCurve(t, b));
        return c && known(a) && (known(b) || armDrawn)
          ? { text: `ugao ${G.fmt(deg)}° (${name}), krak ${known(b) && nameOfPt(b) ? `${nameOfPt(a)}–${nameOfPt(b)}` : `nacrtana linija kroz ${nameOfPt(a) || 'tu tačku'}`}`, rel: 'ang', a, b, deg } : null;
      }
      if (g.angleTo) {
        const x = curves.find(c => c.step.isMongeAxis === 'x');
        const okAng = x && Math.abs(cosBetween(u, G.sub2(x.b, x.a)) - Math.abs(Math.cos(G.deg2rad(g.angleTo.deg)))) < 1e-6
          && given.some(v => !v.owner && Math.abs(Math.abs(v.value) - g.angleTo.deg) < 1e-6);
        return okAng ? { text: `ugao ${G.fmt(g.angleTo.deg)}° prema osi x (${g.angleTo.name})`, rel: 'ang', a: k, b: G.add2(k, { x: 20, y: 0 }), deg: g.angleTo.deg } : null;
      }
      let r = ref(g.perp, 'perp') || ref(g.parallel, 'par');
      if (!r && through) return { text: `lenjir kroz ${nameOfPt(k) || 'poznatu tačku'} i ${through.label} ${at(through.step)}`, through };
      if (!r) {
        const lines = curves.filter(c => c.type === 'line' && G.dist2(c.a, c.b) > 1);
        const c1 = lines.find(c => cosBetween(u, G.sub2(c.b, c.a)) < ANG && c.step.isMongeAxis === 'x')
          || lines.find(c => cosBetween(u, G.sub2(c.b, c.a)) < ANG && onCurve(c, k));
        const c2 = lines.find(c => sinBetween(u, G.sub2(c.b, c.a)) < ANG);
        const c3 = lines.find(c => cosBetween(u, G.sub2(c.b, c.a)) < ANG);
        if (c1) r = { rel: 'perp', a: c1.a, b: c1.b, c: c1 };
        else if (c2) r = { rel: 'par', a: c2.a, b: c2.b, c: c2 };
        else if (c3) r = { rel: 'perp', a: c3.a, b: c3.b, c: c3 };
      }
      if (r) return Object.assign(r, { text: `${r.rel === 'par' ? 'paralelno sa' : 'pod 90° na'}: ${curveName(r.c)}` });
      for (const v of given.filter(q => !q.owner)) {
        const a = Math.abs(v.value) % 180;
        if (!a) continue;
        const c = curves.find(t => t.type === 'line' && G.dist2(t.a, t.b) > 1 && onCurve(t, k)
          && Math.abs(cosBetween(u, G.sub2(t.b, t.a)) - Math.abs(Math.cos(G.deg2rad(a)))) < 1e-6);
        if (c) return { text: `uglomjerom ${G.fmt(Math.abs(v.value))}° (zadano: ${v.name}) od: ${curveName(c)}`, angle: v.value, a: c.a, b: c.b };
      }
      return null;
    }

    // Rotacija za ugao: zadan u zadatku ili izmjeren između dva nacrtana kraka
    function arcAngleSource(ang, C, S, T) {
      const full = (a, b) => { const t = Math.abs(G.rad2deg(Math.atan2(G.cross2(a, b), G.dot2(a, b)))); return t; };
      const want = Math.abs(ang.deg) % 360, w = want > 180 ? 360 - want : want;
      if (Math.abs(full(G.sub2(S, C), G.sub2(T, C)) - w) > 1e-4) return null;
      if (ang.given) return given.some(v => v.name === ang.given && Math.abs(Math.abs(v.value) - Math.abs(ang.deg)) < 1e-6) ? `${G.fmt(ang.deg)}°, ${ang.name}` : null;
      const [c, a, b] = ang.between;
      const drawn = q => curves.some(k => k.type === 'line' && onCurve(k, c) && onCurve(k, q));
      return drawn(a) && drawn(b) && Math.abs(full(G.sub2(a, c), G.sub2(b, c)) - w) < 1e-4 ? `${G.fmt(ang.deg)}°, ${ang.name}` : null;
    }

    steps.forEach((step, idx) => {
      const p = step.prim;
      const src = [];            // [{ za, od }] -> "za X uzeto je od Y"
      const gaps = [];
      const plan = {};           // šta animacija alata radi
      const g = step.guide || {};
      const addMeasure = m => { if (m && m.a && m.b && !plan.measure) plan.measure = { a: m.a, b: m.b }; };
      const label = q => nameOfPt(q) || futureName(q, idx);

      if (step.kindLabel === 'ISHODIŠTE') {
        src.push({ za: 'dužinu', od: `zadano ishodište: ${p.label.replace('=', ' = ')} mm, mjereno lenjirom od ${/^ox/.test(p.label) ? 'lijevog' : 'donjeg'} ruba papira` });
      } else if (g.paper) {
        const ox = `ox iz koraka 1 (od lijevog ruba papira)`, oy = `oy iz koraka 2 (od donjeg ruba papira)`;
        if (g.paper === 'both') src.push({ za: label({ x: p.x, y: p.y }) || 'tačku', od: `${ox} i ${oy}` });
        else {
          src.push({ za: 'položaj', od: g.paper === 'ox' ? ox : oy }, { za: 'pravac', od: `paralelno sa ${g.paper === 'ox' ? 'lijevim' : 'donjim'} rubom papira` });
          plan.ref = g.paper === 'ox' ? { a: paper[0].a, b: paper[0].b, rel: 'par' } : { a: paper[1].a, b: paper[1].b, rel: 'par' };
        }
      } else if (p.type === 'point') {
        const label = p.label || 'tačku';
        const twin = p.label && pts.find(q => q.label === p.label && !same(q, p));
        if (twin) gaps.push(`oznaka ${p.label} već stoji na drugom mjestu ${at(twin.step)}`);
        const k = known(p);
        const gm = g.measure || {};
        const pair = gm.a && gm.b && nameOfPt(gm.a) && nameOfPt(gm.b) && onCurve({ type: 'line', a: gm.a, b: gm.b }, p)
          ? { type: 'line', a: gm.a, b: gm.b, name: `pravac kroz tačke ${nameOfPt(gm.a)} i ${nameOfPt(gm.b)}` } : null;
        const c = curves.filter(t => onCurve(t, p)).pop() || pair;
        if (k) {
          src.push({ za: label, od: k.text });
          if (g.measure && g.measure.destA) {   // tačka je već presjek, ali korak kaže da se mjeri: provjeri i mjeru
            const l = lengthSource(G.dist2(g.measure.destA, p), g.measure, label);
            if (l) { src.push({ za: `razmak od ${nameOfPt(g.measure.destA) || 'polazne tačke'}`, od: l.text }); addMeasure(l); plan.from = g.measure.destA; }
            else gaps.push(`${label}: navedena mjera se ne slaže sa crtežom`);
          }
        } else if (g.free) {
          src.push({ za: label, od: c ? `slobodan izbor na: ${curveName(c)}` : 'slobodan izbor na praznom dijelu papira' });
        } else {
          const bases = [g.measure && g.measure.destA].filter(Boolean).concat(pts.filter(q => q.label === 'O'), pts.slice().reverse());
          let hit = null;
          if (c) {
            for (const b of bases) {
              if (c.type !== 'line' && c.c && same(b, c.c)) continue;   // centar daje samo kružnicu, ne i mjesto na njoj
              const l = lengthSource(G.dist2(b, p), g.measure, label);
              if (l && (l.given || g.measure || onCurve(c, b)) && known(b)) { hit = { b, l }; break; }
              if (g.measure) break;   // navedena mjera mora sama biti dovoljna
            }
          }
          if (hit) {
            src.push({ za: label, od: `leži na: ${curveName(c)}` });
            src.push({ za: `razmak od ${nameOfPt(hit.b) || 'polazne tačke'}`, od: hit.l.text });
            addMeasure(hit.l);
            plan.from = { x: hit.b.x, y: hit.b.y };
          } else gaps.push(`${label}: nije presjek ni kraj ničega nacrtanog`);
        }
      } else if (p.type === 'line') {
        let A = { x: p.x1, y: p.y1 }, B = { x: p.x2, y: p.y2 };
        const u = G.sub2(B, A);
        const loose = [];   // proizvoljni krajevi: kasnije se ne smiju koristiti kao poznate tačke
        const kA = known(A), kB = known(B);
        if (G.len2(u) < TOL) {
          gaps.push('linija dužine 0');
        } else if (kA && kB) {
          src.push({ za: 'početak', od: kA.text }, { za: 'kraj', od: kB.text });
          const d = (g.perp || g.parallel) && directionSource(u, A, step);
          if (d && d.rel) { src.push({ za: 'pravac', od: d.text }); plan.ref = { a: d.a, b: d.b, rel: d.rel }; }
        } else {
          // Nosilac: jedna poznata tačka na liniji + pravac (ili dvije poznate tačke)
          const mid = pts.filter(q => onCurve({ type: 'line', a: A, b: B }, q)).pop();
          const base = [g.from, g.measure && g.measure.destA].find(q => q && known(q) && onCurve({ type: 'line', a: A, b: B }, q));
          const K = base || (kA ? A : (kB ? B : mid));
          const touched = !K && curves.filter(c => (c.type === 'ellipse' || c.type === 'circle') && [A, B].some(q => onCurve(c, q) && sinBetween(tangentAt(c, q), u) < 1e-3));
          if (touched && touched.length) {
            const d = directionSource(u, A, step);
            src.push({ za: 'dodir', od: touched.map(curveName).join(' i ') });
            if (d) { src.push({ za: 'pravac', od: d.text }); if (d.rel) plan.ref = { a: d.a, b: d.b, rel: d.rel }; }
            else if (touched.length < 2) gaps.push('pravac linije nema izvor');
          } else if (!K) {
            gaps.push('linija ne prolazi ni kroz jednu poznatu tačku');
          } else {
            const kk = known(K);
            src.push({ za: 'položaj', od: `prolazi kroz: ${kk.text}` });
            const d = directionSource(u, K, step);
            const tangent = !d && curves.find(c => (c.type === 'ellipse' || c.type === 'circle') && [A, B].some(q => onCurve(c, q) && sinBetween(tangentAt(c, q), u) < 1e-3));
            if (d) {
              src.push({ za: 'pravac', od: d.text });
              if (d.rel) plan.ref = { a: d.a, b: d.b, rel: d.rel, deg: d.deg };
            } else if (tangent) src.push({ za: 'pravac', od: `tangenta na: ${curveName(tangent)}` });
            else if (g.free) src.push({ za: 'pravac', od: 'slobodan izbor' });
            else gaps.push('pravac linije nema izvor');

            [[A, kA], [B, kB]].forEach(([q, kq]) => {
              if (kq || same(q, K)) return;
              const nm = label(q) || 'kraj';
              const c = curves.filter(t => onCurve(t, q) && !(t.type === 'line' && sinBetween(G.sub2(t.b, t.a), u) < ANG)).pop();
              if (c) { src.push({ za: nm, od: `dokle siječe: ${curveName(c)}` }); return; }
              const next = !g.measure && fixedNext(q, u, idx);
              if (next) {
                src.push({ za: 'kraj', od: `povuci malo preko; ${nm === 'kraj' ? 'tačno mjesto' : nm} se dobija u koraku ${next.index}` });
                const e = overshoot(p, q, K);
                if (q === A) A = e; else B = e;
                loose.push(e);
                return;
              }
              const l = lengthSource(G.dist2(K, q), g.measure, nm);
              if (g.measure && !l) { gaps.push(`${nm}: navedena mjera se ne slaže sa crtežom`); return; }
              if (l && (usedLater(q, idx, u) || g.measure)) {
                src.push({ za: `dužinu do ${nm === 'kraj' ? 'kraja' : nm}`, od: l.text });
                addMeasure(l);
                return;
              }
              const later = usedLater(q, idx, u);
              if (later) gaps.push(`${nm}: dužina ${mm(G.dist2(K, q))} nema izvor, a koristi se u koraku ${later.index}`);
              else { src.push({ za: 'kraj', od: 'proizvoljan, povuci malo preko' }); loose.push(q); }
            });
          }
        }
        [A, B].forEach(q => ends.push({ p: q, step, ok: !gaps.length && !loose.some(l => same(l, q)) }));
      } else if (p.type === 'arc' || p.type === 'circle') {
        const C = { x: p.cx, y: p.cy };
        const kc = known(C);
        if (kc) src.push({ za: 'iglu', od: kc.text }); else gaps.push('igla šestara nije u poznatoj tački');
        const S = p.type === 'arc' ? { x: p.x1, y: p.y1 } : null;
        const ks = S && known(S);
        if (ks) {
          src.push({ za: `otvor r = ${mm(p.r)}`, od: `od igle do: ${ks.text}` });
          plan.measure = { a: C, b: S };
        } else {
          const l = lengthSource(p.r, g.measure, '', C);
          if (l) { src.push({ za: `otvor r = ${mm(p.r)}`, od: l.text }); addMeasure(l); }
          else gaps.push(`otvor šestara ${mm(p.r)} nema izvor`);
        }
        if (p.type === 'arc') {
          const T = { x: p.x2, y: p.y2 };
          const kt = known(T);
          const c = curves.filter(t => onCurve(t, T)).pop();
          const later = usedLater(T, idx);
          const turn = g.angle && arcAngleSource(g.angle, C, S, T);
          if (turn) src.push({ za: 'ugao luka', od: turn });
          else if (g.angle) gaps.push('ugao luka nema izvor');
          else if (kt) src.push({ za: 'kraj luka', od: kt.text });
          else if (c) src.push({ za: `kraj luka${label(T) ? ` ${label(T)}` : ''}`, od: `dokle siječe: ${curveName(c)}` });
          else if (later && !curveCrossedLater(steps, idx, T, later)) gaps.push(`kraj luka nema izvor, a koristi se u koraku ${later.index}`);
          else src.push({ za: 'kraj luka', od: 'proizvoljan, povuci malo preko' });
          ends.push({ p: T, step, ok: !gaps.length && Boolean(kt || c || turn) });
        }
      } else if (p.type === 'ellipse') {
        const C = { x: p.cx, y: p.cy };
        const kc = known(C);
        if (kc) src.push({ za: 'središte', od: kc.text }); else gaps.push('središte elipse nije poznata tačka');
        const rot = G.deg2rad(p.rotDeg || 0);
        [[p.rx, { x: Math.cos(rot), y: Math.sin(rot) }, 'veliku poluosu'], [p.ry, { x: -Math.sin(rot), y: Math.cos(rot) }, 'malu poluosu']].forEach(([r, v, nm]) => {
          const tip = [G.add2(C, G.scale2(v, r)), G.sub2(C, G.scale2(v, r))].map(known).find(Boolean);
          const l = tip ? null : ellipseCopy(curves, p) || lengthSource(r, null, '');
          if (tip) src.push({ za: `${nm} = ${mm(r)}`, od: tip.text });
          else if (l) src.push({ za: `${nm} = ${mm(r)}`, od: l.text });
          else gaps.push(`${nm} ${mm(r)} nema izvor`);
        });
      } else if (p.type === 'path') {
        const found = p.pts.filter(q => pointAt(q));
        const need = Math.min(3, p.pts.length);
        if (found.length >= need) src.push({ za: 'krivu', od: `krivuljarom kroz tačke ${[...new Set(found.map(nameOfPt))].join(', ')}` });
        else gaps.push(`kriva prolazi kroz samo ${found.length} konstruisanih tačaka`);
      }

      step.sources = src.filter((q, i) => src.findIndex(t => t.za === q.za && t.od === q.od) === i);
      step.refs = [...new Set(src.flatMap(q => [...q.od.matchAll(/kora[kc]a? (\d+)/g)].map(r => Number(r[1]))))];
      step.gaps = gaps;
      step.plan = plan;
      if (p.type === 'point') pts.push({ x: p.x, y: p.y, label: p.label || step.name || `iz koraka ${step.index}`, step });
      const c = curveOf(step);
      if (c) curves.push(c);
    });
    return steps;

    function ellipseCopy(list, e) {
      const c = list.find(t => t.type === 'ellipse' && Math.abs(t.rx - e.rx) < TOL && Math.abs(t.ry - e.ry) < TOL);
      return c ? { text: `ista kao: ${curveName(c)}` } : null;
    }
  }

  // Luk se smije povući "u prazno" ako ga naredni potez presiječe baš u toj tački
  function curveCrossedLater(steps, idx, T, later) {
    return steps.slice(idx + 1, later.index - 1).concat(later).some(s => {
      const c = curveOf(s);
      return c && onCurve(c, T);
    });
  }

  return { analyze, collectGiven };
})();
