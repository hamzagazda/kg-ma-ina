/* ==========================================================================
   solids.js — Opšti graditelj tijela za Oblast 4 (transformacija i rotacija)
   Gradi tačne vrhove/strane iz zadanih tačaka. NIKADA ne pogađa podatke:
   ako nešto fali, baci grešku sa jasnom porukom. Izvedene tačke se bilježe
   u notes (npr. D = A + C - B).
   Podržano: heksaedar (kocka), n-strana prizma (uspravna i kosa),
   n-strana piramida, zarubljena n-strana piramida, tetraedar, oktaedar.
   ========================================================================== */

window.KGSolids = (function () {
  const G = window.KGGeom;
  const L = 'ABCDEFGHIJKL';
  const ok = v => typeof v === 'number' && isFinite(v);
  const has3 = p => !!p && ok(p.x) && ok(p.y) && ok(p.z);
  const cp = p => ({ x: p.x, y: p.y, z: p.z });
  const f1 = n => G.fmt(n);
  const pstr = p => `(${f1(p.x)}, ${f1(p.y)}, ${f1(p.z)})`;

  function need(pts, n) {
    if (!has3(pts[n])) {
      throw new Error(`Nedostaje tačka ${n}(x, y, z) sa sve tri koordinate u tekstu zadatka.`);
    }
    return cp(pts[n]);
  }

  // Jedinična normala ravnine kroz tri tačke, orijentisana "naviše" (+z; ako je z=0 onda +y)
  function baseNormal(P0, P1, P2) {
    const cr = G.cross3(G.sub3(P1, P0), G.sub3(P2, P1));
    if (G.len3(cr) < 1e-4) {
      throw new Error('Tačke osnove su kolinearne ili se poklapaju — ne definišu ravninu osnove.');
    }
    let n = G.norm3(cr);
    if (n.z < -1e-9 || (Math.abs(n.z) <= 1e-9 && n.y < -1e-9)) n = G.scale3(n, -1);
    return n;
  }

  function centroid(vs) {
    const c = { x: 0, y: 0, z: 0 };
    vs.forEach(v => { c.x += v.x; c.y += v.y; c.z += v.z; });
    return { x: c.x / vs.length, y: c.y / vs.length, z: c.z / vs.length };
  }

  // Središte osnove onako kako se konstruiše: presjek dvije dijagonale (paran n) ili dvije
  // ose simetrije (neparan n). Kod zaokruženih koordinata težište nije tačno na tom mjestu.
  function center(vs) {
    const n = vs.length, c = centroid(vs);
    if (n === 3 || vs.some(v => Math.abs(v.z - vs[0].z) > 1e-6)) return c;
    const line = i => (n % 2 === 0 ? [vs[i], vs[i + n / 2]] : [vs[i], centroid([vs[(i + (n - 1) / 2) % n], vs[(i + (n + 1) / 2) % n]])]);
    const X = G.intersectLines2(...line(0), ...line(1));
    return X ? { x: X.x, y: X.y, z: c.z } : c;
  }

  // Osnova od n tačaka sa imenima names; za četverougao dozvoljeno D = A + C - B
  function polygon(pts, names, notes) {
    const out = [];
    for (let i = 0; i < names.length; i++) {
      const nm = names[i];
      if (has3(pts[nm])) out.push(cp(pts[nm]));
      else if (names.length === 4 && i === 3 && out.length === 3) {
        const D = G.sub3(G.add3(out[0], out[2]), out[1]);
        notes.push({ level: 'info', text: `${nm} nije zadana: ${nm} = ${names[0]} + ${names[2]} − ${names[1]} = ${pstr(D)}` });
        out.push(D);
      } else {
        throw new Error(`Nedostaje tačka ${nm}(x, y, z) sa sve tri koordinate u tekstu zadatka.`);
      }
    }
    return out;
  }

  function warnRegular(poly, names, notes, what) {
    const n = poly.length;
    const sides = poly.map((p, i) => G.dist3(p, poly[(i + 1) % n]));
    const min = Math.min(...sides), max = Math.max(...sides);
    if (max - min > 0.6) {
      notes.push({ level: 'warn', text: `${what} nije pravilna: stranice osnove su ${sides.map(f1).join(', ')} mm (razlika ${f1(max - min)} mm). Crtam tačno prema zadanim tačkama.` });
    }
  }

  function prismFaces(n) {
    // isti redoslijed strana kao u prvoj verziji (da redoslijed koraka ostane isti)
    const faces = [];
    faces.push([0, ...[...Array(n - 1).keys()].map(i => n - 1 - i)]);
    faces.push([...Array(n).keys()].map(i => n + i));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push([i, j, n + j, n + i]); }
    return faces;
  }

  // ---------- Heksaedar (kocka) ----------
  function cube(pts, notes) {
    const base = polygon(pts, ['A', 'B', 'C', 'D'], notes);
    const a = G.dist3(base[0], base[1]);
    const b = G.dist3(base[1], base[2]);
    if (Math.abs(a - b) > 0.6) {
      notes.push({ level: 'warn', text: `ABCD nije kvadrat (|AB| = ${f1(a)}, |BC| = ${f1(b)} mm). Visina kocke uzeta kao |AB|.` });
    }
    const top = ['E', 'F', 'G', 'H'];
    let t;
    if (top.every(nm => has3(pts[nm]))) {
      return {
        names: [...'ABCDEFGH'], verts: [...base, ...top.map(nm => cp(pts[nm]))],
        faces: prismFaces(4), title: 'Heksaedar (kocka) ABCDEFGH'
      };
    }
    const nrm = baseNormal(base[0], base[1], base[2]);
    t = G.scale3(nrm, a);
    notes.push({ level: 'info', text: `Gornja osnova EFGH dobijena pomakom ABCD za a = ${f1(a)} mm okomito na osnovu.` });
    return {
      names: [...'ABCDEFGH'], verts: [...base, ...base.map(p => G.add3(p, t))],
      faces: prismFaces(4), title: 'Heksaedar (kocka) ABCDEFGH'
    };
  }

  // ---------- Prizma ----------
  function prism(pts, n, vH, notes) {
    const baseNames = [...L].slice(0, n);
    const topNames = [...L].slice(n, 2 * n);
    const base = polygon(pts, baseNames, notes);
    warnRegular(base, baseNames, notes, 'Osnova prizme');
    let top;
    if (topNames.every(nm => has3(pts[nm]))) {
      top = topNames.map(nm => cp(pts[nm]));
    } else {
      let t;
      if (has3(pts[topNames[0]])) {
        t = G.sub3(pts[topNames[0]], base[0]);
        notes.push({ level: 'info', text: `Gornja osnova dobijena translacijom ABC… za vektor ${baseNames[0]}${topNames[0]} = ${pstr(t)} (kosa prizma ako vektor nije okomit na osnovu).` });
      } else if (ok(vH)) {
        const nrm = baseNormal(base[0], base[1], base[2]);
        t = G.scale3(nrm, vH);
        notes.push({ level: 'info', text: `Uspravna prizma: gornja osnova pomaknuta za v = ${f1(vH)} mm okomito na osnovu.` });
      } else {
        throw new Error(`Nedostaje gornja osnova prizme: zadaj tačku ${topNames[0]}(x, y, z) ili visinu v.`);
      }
      top = base.map(p => G.add3(p, t));
    }
    return {
      names: [...baseNames, ...topNames], verts: [...base, ...top], faces: prismFaces(n),
      title: `${n === 3 ? 'Trostrana' : n === 4 ? 'Četverostrana' : n === 5 ? 'Peterostrana' : n === 6 ? 'Šestostrana' : n + '-strana'} prizma ${baseNames.join('')}${topNames.join('')}`
    };
  }

  // ---------- Piramida ----------
  function pyramid(pts, n, vH, notes) {
    const baseNames = [...L].slice(0, n);
    const base = polygon(pts, baseNames, notes);
    warnRegular(base, baseNames, notes, 'Osnova piramide');
    const cen = center(base);
    const apexName = has3(pts.V) || (pts.V && !pts[L[n]]) ? 'V' : L[n];
    const raw = pts[apexName] || pts.V || pts[L[n]];
    let apex;
    if (raw && (ok(raw.x) || ok(raw.y) || ok(raw.z))) {
      const sub = [];
      const x = ok(raw.x) ? raw.x : (sub.push('x'), cen.x);
      const y = ok(raw.y) ? raw.y : (sub.push('y'), cen.y);
      let z;
      if (ok(raw.z)) z = raw.z;
      else if (ok(vH)) { z = base[0].z + vH; sub.push('z'); }
      else throw new Error(`Vrh ${apexName} nema z koordinatu, a visina v nije zadana.`);
      if (sub.length) notes.push({ level: 'info', text: `Vrh ${apexName}: koordinata ${sub.join(', ')} uzeta iz središta osnove / visine v → ${apexName}${pstr({ x, y, z })}.` });
      apex = { x, y, z };
    } else if (ok(vH)) {
      apex = G.add3(cen, G.scale3(baseNormal(base[0], base[1], base[2]), vH));
      notes.push({ level: 'info', text: `Uspravna piramida: vrh ${L[n]} iznad središta osnove, v = ${f1(vH)} mm → ${L[n]}${pstr(apex)}.` });
    } else {
      throw new Error(`Nedostaje vrh piramide: zadaj ${L[n]}(x, y, z) (ili V) ili visinu v.`);
    }
    const faces = [[0, ...[...Array(n - 1).keys()].map(i => n - 1 - i)]];
    for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]);
    const nm = apexName === 'V' ? 'V' : L[n];
    return {
      names: [...baseNames, nm], verts: [...base, apex], faces,
      title: `${n === 3 ? 'Trostrana' : n === 4 ? 'Četverostrana' : n === 5 ? 'Peterostrana' : n === 6 ? 'Šestostrana' : n + '-strana'} piramida ${baseNames.join('')}${nm}`
    };
  }

  // ---------- Zarubljena piramida ----------
  function frustum(pts, n, notes) {
    const baseNames = [...L].slice(0, n);
    const topNames = [...L].slice(n, 2 * n);
    const base = polygon(pts, baseNames, notes);
    const top = polygon(pts, topNames, notes);
    return {
      names: [...baseNames, ...topNames], verts: [...base, ...top], faces: prismFaces(n),
      title: `Zarubljena ${n}-strana piramida ${baseNames.join('')}${topNames.join('')}`.replace('4-strana', 'četverostrana')
    };
  }

  // Jednakostranični trougao ABC u horizontalnoj ravni kroz A,B (C na strani većeg x+y)
  function equilateralFromAB(A, B) {
    const ab = G.sub3(B, A);
    const a = G.len3(ab);
    if (a < 1e-4) throw new Error('Tačke A i B se poklapaju — dužina brida mora biti > 0.');
    const u = G.norm3(ab);
    let perp = { x: -u.y, y: u.x, z: 0 };
    if (G.len3(perp) < 1e-5) perp = { x: 1, y: 0, z: 0 };
    const v1 = G.norm3(perp);
    const v2 = G.scale3(v1, -1);
    const mid = G.scale3(G.add3(A, B), 0.5);
    const h = a * Math.sqrt(3) / 2;
    const c1 = G.add3(mid, G.scale3(v1, h));
    const c2 = G.add3(mid, G.scale3(v2, h));
    return (c1.x + c1.y >= c2.x + c2.y) ? c1 : c2;
  }

  // ---------- Tetraedar ----------
  function tetra(pts, notes) {
    const A = need(pts, 'A'), B = need(pts, 'B');
    let C;
    if (has3(pts.C)) C = cp(pts.C);
    else {
      C = equilateralFromAB(A, B);
      notes.push({ level: 'info', text: `Pravilni tetraedar: C izračunato tako da je ABC jednakostraničan trougao u ravni kroz A i B → C${pstr(C)}.` });
    }
    const a = G.dist3(A, B);
    let D;
    const cen = centroid([A, B, C]);
    if (has3(pts.D)) D = cp(pts.D);
    else if (pts.D && ok(pts.D.z)) {
      D = { x: ok(pts.D.x) ? pts.D.x : cen.x, y: ok(pts.D.y) ? pts.D.y : cen.y, z: pts.D.z };
      notes.push({ level: 'info', text: `Vrh D: nedostajuće koordinate uzete iz težišta ABC → D${pstr(D)}.` });
    } else {
      D = G.add3(cen, G.scale3(baseNormal(A, B, C), a * Math.sqrt(2 / 3)));
      notes.push({ level: 'info', text: `Pravilni tetraedar: vrh D iznad težišta ABC na visini a·√(2/3) = ${f1(a * Math.sqrt(2 / 3))} mm → D${pstr(D)}.` });
    }
    const sides = [G.dist3(A, B), G.dist3(B, C), G.dist3(C, A), G.dist3(A, D), G.dist3(B, D), G.dist3(C, D)];
    if (Math.max(...sides) - Math.min(...sides) > 0.8) {
      notes.push({ level: 'warn', text: `Tetraedar nije pravilan (bridovi ${sides.map(f1).join(', ')} mm). Crtam tačno prema zadanim tačkama.` });
    }
    return {
      names: ['A', 'B', 'C', 'D'], verts: [A, B, C, D],
      faces: [[0, 1, 2], [0, 1, 3], [1, 2, 3], [2, 0, 3]], title: 'Tetraedar ABCD'
    };
  }

  // ---------- Oktaedar ----------
  function octa(pts, notes) {
    const A = need(pts, 'A'), B = need(pts, 'B');
    const C = has3(pts.C) ? cp(pts.C) : equilateralFromAB(A, B);
    if (!has3(pts.C)) notes.push({ level: 'info', text: `Oktaedar: C izračunato (ABC je jednakostraničan trougao u ravni kroz A i B) → C${pstr(C)}.` });
    const a = G.dist3(A, B);
    const S = centroid([A, B, C]);
    const nrm = baseNormal(A, B, C);
    const hOct = a * Math.sqrt(2 / 3);
    const lift = p => G.add3({ x: 2 * S.x - p.x, y: 2 * S.y - p.y, z: 2 * S.z - p.z }, G.scale3(nrm, hOct));
    const D = lift(A), E = lift(B), F = lift(C);
    return {
      names: [...'ABCDEF'], verts: [A, B, C, D, E, F],
      faces: [[0, 1, 2], [3, 4, 5], [0, 1, 5], [1, 2, 3], [2, 0, 4], [3, 4, 2], [4, 5, 0], [5, 3, 1]],
      title: 'Oktaedar ABCDEF'
    };
  }

  // n stranica: iz parsed.nSides, ili iz niza slova (npr. ABCDEFGH)
  function sidesFor(kind, parsed) {
    if (parsed.nSides) return parsed.nSides;
    const m = (parsed.rawText || '').match(/\b([A-L]{3,12})\b/);
    const len = m ? m[1].length : 0;
    if (kind === 'prizma' || kind === 'zarubljena_piramida') return len ? Math.round(len / 2) : 4;
    if (kind === 'piramida') return len ? len - 1 : 4;
    return 4;
  }

  function build(parsed) {
    const pts = parsed.points || {};
    const notes = [];
    const kind = parsed.solid || 'heksaedar';
    let res;
    if (kind === 'oktaedar') res = octa(pts, notes);
    else if (kind === 'tetraedar') res = tetra(pts, notes);
    else if (kind === 'zarubljena_piramida') res = frustum(pts, sidesFor(kind, parsed), notes);
    else if (kind === 'piramida') res = pyramid(pts, sidesFor(kind, parsed), parsed.v, notes);
    else if (kind === 'prizma') res = prism(pts, sidesFor(kind, parsed), parsed.v, notes);
    else res = cube(pts, notes);

    // Apply custom vertex labels if user renamed points in Wizard
    if (parsed.labels) {
      res.names = res.names.map(nm => (parsed.labels[nm] && String(parsed.labels[nm]).trim()) || nm);
    }
    res.notes = notes;
    res.kind = kind;
    return res;
  }

  return { build, center };
})();
