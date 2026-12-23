/* ==========================================================================
   osnovne.js — I grafički rad (1.17–1.35): peterougao, šesterougao, elipsa,
   hiperbola, parabola. Ključ u KINDS je spec.kind.
   ========================================================================== */

window.KGSolverOsnovne = (function () {
  const G = window.KGGeom;
  const SB = window.KGStepBuilder;
  const M = window.KGMonge;
  const gd = M.guide;
  const at = (P, dx, dy) => ({ x: P.x + dx, y: P.y + dy });

  // Mali rječnik poteza da konstrukcije ispod čitaju kao tekst iz knjige
  function pen(sb) {
    return {
      point: (ph, n, p, why, guide) => sb.addPoint(ph, `Označi ${n}`, why, p, n, 'point', guide || null),
      take: (ph, title, n, p, from, m, why) => sb.addPoint(ph, title, why, p, n, 'point', { tool: 'compass', measure: Object.assign({ destA: from, destB: p }, m) }),
      join: (ph, a, b, title, why, style = 'construction', label = '') => sb.addLine(ph, title, why, a, b, style, label, gd.ruler),
      perp: (ph, a, b, at_, ra, rb, title, why, style = 'construction', extra) => sb.addLine(ph, title, why, a, b, style, '', Object.assign(gd.perp(at_, ra, rb, '⊥'), extra)),
      par: (ph, a, b, ra, rb, title, why, extra) => sb.addLine(ph, title, why, a, b, 'construction', '', Object.assign(gd.par(ra, rb, '∥'), extra)),
      horizontal: (ph, a, b, from, title, why, style = 'axis', m) => sb.addLine(ph, title, why, a, b, style, '', Object.assign(gd.par({ x: 0, y: G.A3_H }, { x: G.A3_W, y: G.A3_H }, '∥ donji rub'), { from, measure: m })),
      arc: (ph, C, from, to, title, why, m) => sb.addArc(ph, title, why, C, G.dist2(C, to), from, to, 'arc', '', { measure: m }),
      circle: (ph, C, r, title, why, m, label = '') => sb.addCircle(ph, title, why, C, r, 'circle', label, { measure: Object.assign({ destA: C }, m) })
    };
  }

  function closePolygon(sb, ph, pts, names, skip = -1) {
    pts.forEach((p, i) => {
      const j = (i + 1) % pts.length;
      if (i !== skip) sb.addLine(ph, `Spoji ${names[i]}–${names[j]}`, `Stranica debelom linijom.`, p, pts[j], 'visible', '', gd.ruler);
    });
  }

  // Zadana stranica AB = a, horizontalno, sa O na polovini
  function sideAB(sb, w, O, a) {
    const ph = 'Zadana stranica AB', A = at(O, -a / 2, 0), B = at(O, a / 2, 0);
    w.horizontal(ph, A, B, O, `Kroz O nacrtaj AB = ${a} mm`, `Po pola dužine na svaku stranu od O.`, 'visible', { given: 'a', ratio: 0.5, destA: O, destB: B });
    w.point(ph, 'A', A, `Lijevi kraj.`);
    w.point(ph, 'B', B, `Desni kraj.`);
    return [A, B];
  }

  const KINDS = {
    pentagon_side(sb, w, O, { a }) {
      const [A, B] = sideAB(sb, w, O, a);
      const d = a * (1 + Math.sqrt(5)) / 2, h = a * Math.sqrt(3) / 2;
      const one = at(O, 0, -h), two = at(O, 0, h);
      const D = at(O, 0, -Math.sqrt(d * d - a * a / 4)), y = -a * Math.sin(G.deg2rad(72)), x = a / 2 + a * Math.cos(G.deg2rad(72));
      const C = at(O, x, y), E = at(O, -x, y);
      const p1 = 'Kružnice i simetrala', p2 = 'Dijagonala peterougla', p3 = 'Tjemena C, D, E';
      w.circle(p1, A, a, `Kružnica oko A kroz B`, `Otvor je stranica a.`, { a: A, b: B }, 'k1');
      w.circle(p1, B, a, `Kružnica oko B kroz A`, `Isti otvor.`, { a: B, b: A }, 'k2');
      w.point(p1, '1', one, `Gornji presjek k1 i k2.`);
      w.point(p1, '2', two, `Donji presjek k1 i k2.`);
      w.join(p1, two, at(D, 0, -8), 'Spoji 1 i 2 → simetrala', `Prolazi kroz O i na njoj je vrh D.`, 'axis');
      const B1 = at(B, 0, -a), K = at(O, d - a / 2, 0);
      w.perp(p2, B, B1, B, A, B, 'U B okomica na AB dužine a → B₁', `Dužina stranice.`, 'construction', { measure: { a: A, b: B, destA: B, destB: B1 } });
      w.point(p2, 'B₁', B1, `Kraj okomice.`);
      w.join(p2, B, at(K, 4, 0), 'Produži AB preko B', `Na produžetku će biti K.`);
      w.arc(p2, O, B1, K, 'Šestarom iz O kroz B₁ do produžetka → K', `O je polovište stranice.`);
      w.point(p2, 'K', K, `|AK| = ${G.fmt(d)} mm je dijagonala pravilnog peterougla.`);
      w.arc(p3, A, K, D, 'Šestarom iz A otvorom |AK| → C i D', `Luk siječe k2 u C, a simetralu u D.`);
      w.point(p3, 'C', C, `Presjek luka i k2.`);
      w.point(p3, 'D', D, `Presjek luka i simetrale.`);
      w.arc(p3, B, D, E, 'Šestarom iz B istim otvorom → E', `|BD| = |BE| = dijagonala; siječe k1.`);
      w.point(p3, 'E', E, `Presjek luka i k1.`);
      closePolygon(sb, 'Peterougao', [A, B, C, D, E], [...'ABCDE'], 0);
    },

    pentagon_circle(sb, w, O, { r }) {
      const N = at(O, r, 0), A = at(O, 0, -r), one = at(O, r / 2, -r * Math.sqrt(3) / 2), two = at(O, r / 2, r * Math.sqrt(3) / 2), Mp = at(O, r / 2, 0);
      const K = at(Mp, -G.dist2(Mp, A), 0), a5 = G.dist2(A, K);
      const p1 = 'Kružnica i prečnici', p2 = 'Polovište poluprečnika', p3 = 'Stranica peterougla';
      w.horizontal(p1, at(O, -r - 8, 0), at(O, r + 8, 0), O, 'Kroz O horizontalni prečnik', `Paralelno sa donjim rubom papira.`);
      w.perp(p1, at(O, 0, -r - 8), at(O, 0, r + 8), O, at(O, -r - 8, 0), at(O, r + 8, 0), 'Kroz O vertikalni prečnik', `Okomito na horizontalni.`, 'axis');
      w.circle(p1, O, r, `Kružnica oko O, r = ${r} mm`, `Zadana kružnica.`, { given: 'r' });
      w.point(p1, 'A', A, `Gornji presjek kružnice i prečnika.`);
      w.point(p1, 'N', N, `Desni presjek kružnice i prečnika.`);
      w.arc(p2, N, one, two, 'Šestarom iz N kroz O → 1 i 2', `Otvor je poluprečnik.`, { a: N, b: O });
      w.point(p2, '1', one, `Gornji presjek luka i kružnice.`);
      w.point(p2, '2', two, `Donji presjek luka i kružnice.`);
      w.join(p2, one, two, 'Spoji 1 i 2', `Prolazi kroz polovište od ON.`);
      w.point(p2, 'M', Mp, `Presjek sa horizontalnim prečnikom.`);
      w.arc(p3, Mp, A, K, 'Šestarom iz M kroz A do prečnika → K', `Luk spusti na horizontalni prečnik.`);
      w.point(p3, 'K', K, `|AK| = ${G.fmt(a5)} mm je stranica peterougla.`);
      w.join(p3, A, K, 'Spoji A i K', `Otvor šestara za sve stranice.`, 'trace');
      const names = [...'ABCDE'], v = names.map((_, i) => at(O, r * Math.sin(-i * 2 * Math.PI / 5), -r * Math.cos(i * 2 * Math.PI / 5)));
      for (let i = 1; i < 5; i++) w.take('Tjemena po kružnici', `Od ${names[i - 1]} po kružnici nanesi |AK| → ${names[i]}`, names[i], v[i], v[i - 1], { a: A, b: K }, `Isti otvor šestara.`);
      closePolygon(sb, 'Peterougao', v, names);
    },

    hexagon_circle(sb, w, O, { r }) {
      const names = [...'ABCDEF'], v = names.map((_, i) => at(O, -r * Math.cos(i * Math.PI / 3), r * Math.sin(i * Math.PI / 3)));
      const p1 = 'Kružnica i prečnik', p2 = 'Lukovi poluprečnikom';
      w.horizontal(p1, at(O, -r - 8, 0), at(O, r + 8, 0), O, 'Kroz O horizontalni prečnik', `Paralelno sa donjim rubom papira.`);
      w.circle(p1, O, r, `Kružnica oko O, r = ${r} mm`, `Zadana kružnica.`, { given: 'r' });
      w.point(p1, 'A', v[0], `Lijevi presjek.`);
      w.point(p1, 'D', v[3], `Desni presjek.`);
      [[0, 5, 1], [3, 2, 4]].forEach(([c, s, e]) => {
        w.arc(p2, v[c], v[s], v[e], `Šestarom iz ${names[c]} kroz O → ${names[s]} i ${names[e]}`, `Otvor je poluprečnik kružnice.`, { a: v[c], b: O });
        [s, e].forEach(i => w.point(p2, names[i], v[i], `Presjek luka i kružnice.`));
      });
      closePolygon(sb, 'Šesterougao', v, names);
    },

    hexagon_side(sb, w, O, { a }) {
      const [A, B] = sideAB(sb, w, O, a), C0 = at(O, 0, -a * Math.sqrt(3) / 2), names = [...'ABCDEF'];
      const v = names.map((_, i) => at(C0, a * Math.cos(G.deg2rad(120 - 60 * i)), a * Math.sin(G.deg2rad(120 - 60 * i))));
      const p1 = 'Središte', p2 = 'Tjemena po kružnici';
      w.arc(p1, A, B, C0, 'Šestarom iz A kroz B', `Otvor je stranica a.`);
      w.arc(p1, B, A, C0, 'Šestarom iz B kroz A → S', `Presjek lukova je središte kružnice.`);
      w.point(p1, 'S', C0, `Presjek lukova.`);
      w.circle(p1, C0, a, 'Kružnica oko S kroz A', `Prolazi kroz svih šest tjemena.`, { a: C0, b: A });
      for (let i = 2; i < 6; i++) w.take(p2, `Od ${names[i - 1]} po kružnici nanesi |AB| → ${names[i]}`, names[i], v[i], v[i - 1], { a: A, b: B }, `Isti otvor šestara.`);
      closePolygon(sb, 'Šesterougao', v, names, 0);
    },

    ellipse_concentric(sb, w, O, { a, b }) {
      const p1 = 'Ose i dvije kružnice', p2 = 'Zrake kroz O', p3 = 'Tačke elipse';
      const L = at(O, -a - 8, 0), R = at(O, a + 8, 0), U = at(O, 0, -a - 8), Dn = at(O, 0, a + 8);
      w.horizontal(p1, L, R, O, 'Kroz O velika osa', `Paralelno sa donjim rubom papira.`);
      w.perp(p1, U, Dn, O, L, R, 'Kroz O mala osa', `Okomito na veliku.`, 'axis');
      w.circle(p1, O, a, `Kružnica k1 oko O, a = ${a} mm`, `Velika poluosa.`, { given: 'a' }, 'k1');
      w.circle(p1, O, b, `Kružnica k2 oko O, b = ${b} mm`, `Mala poluosa.`, { given: 'b' }, 'k2');
      [['A', -a, 0], ['B', a, 0], ['C', 0, -b], ['D', 0, b]].forEach(([n, x, y]) => w.point(p1, n, at(O, x, y), y ? `Presjek k2 i male ose.` : `Presjek k1 i velike ose.`));
      const on = (r, t) => at(O, r * Math.cos(t), -r * Math.sin(t));
      [30, 60, 120, 150].forEach(d => {
        const t = G.deg2rad(d), small = d > 90 ? 180 - d : d;
        sb.addLine(p2, `Zraka kroz O pod ${small}° ${d > 90 ? 'lijevo' : 'desno'}`, `Trokutom 30°–60°. Ugao je po izboru: služi samo da dobijemo tačke.`, on(a, t + Math.PI), on(a, t), 'construction', '',
          { tool: 'setsquare', from: O, angle: { deg: small, name: 'trokut 30°–60°', a: O, b: at(O, a, 0) } });
      });
      [30, 60, 120, 150, 210, 240, 300, 330].forEach((d, i) => {
        const t = G.deg2rad(d), P = on(a, t), Q = on(b, t), E = { x: P.x, y: Q.y }, n = `${i + 1}`;
        w.par(p3, P, E, U, Dn, `Sa k1 paralela sa malom osom`, `Kroz presjek zrake i k1.`);
        w.par(p3, Q, E, L, R, `Sa k2 paralela sa velikom osom → ${n}`, `Kroz presjek iste zrake i k2.`);
        w.point(p3, n, E, `Presjek te dvije paralele je tačka elipse.`);
      });
      sb.addEllipse('Elipsa', 'Krivuljarom kroz A, B, C, D i tačke 1–8', `Glatka kriva.`, O, a, b, 0, 'visible');
    },

    ellipse_pencils(sb, w, O, { a, b }) {
      const p1 = 'Ose i pravougaonik', p2 = 'Podjela na 4 dijela', p3 = 'Pramenovi iz P i R', p4 = 'Simetrične tačke';
      const N = at(O, -a, 0), Mp = at(O, a, 0), P = at(O, 0, -b), R = at(O, 0, b);
      w.horizontal(p1, N, Mp, O, `Kroz O velika osa, po a = ${a} mm`, `Na obje strane.`, 'axis', { given: 'a', destA: O, destB: Mp });
      w.perp(p1, P, R, O, N, Mp, `Kroz O mala osa, po b = ${b} mm`, `Na obje strane.`, 'axis', { measure: { given: 'b', destA: O, destB: P } });
      [['N', N], ['M', Mp], ['P', P], ['R', R]].forEach(([n, p]) => w.point(p1, n, p, `Kraj ose.`));
      const c = { TL: at(O, -a, -b), TR: at(O, a, -b), BR: at(O, a, b), BL: at(O, -a, b) };
      const e = (p, q) => G.extendSeg2(p, q, 3, 3);
      w.par(p1, ...e(c.TL, c.TR), N, Mp, 'Kroz P paralela sa NM', `Gornja stranica.`, { from: P });
      w.par(p1, ...e(c.BL, c.BR), N, Mp, 'Kroz R paralela sa NM', `Donja stranica.`, { from: R });
      w.par(p1, c.TR, c.BR, P, R, 'Kroz M paralela sa PR', `Desna stranica.`, { from: Mp });
      w.par(p1, c.TL, c.BL, P, R, 'Kroz N paralela sa PR', `Lijeva stranica.`, { from: N });
      w.point(p1, 'Q', c.TR, `Gornji desni ugao.`);
      const div = (from, to, fn, tn, lab) => [1, 2, 3].map(k => {
        const p = G.add2(from, G.scale2(G.sub2(to, from), k / 4));
        w.take(p2, `Od ${fn} nanesi ${k}/4 dužine ${fn}${tn} → ${lab}${k}`, `${lab}${k}`, p, from, { a: from, b: to, ratio: k / 4 }, `Izmjeri |${fn}${tn}| i podijeli na 4 jednaka dijela.`);
        return p;
      });
      const ax = div(O, Mp, 'O', 'M', 'a'), side = div(Mp, c.TR, 'M', 'Q', 'b'), first = [];
      [0, 1, 2].forEach(i => {
        const X = G.intersectLines2(P, side[i], R, ax[i]);
        w.join(p3, P, side[i], `Spoji P i b${i + 1}`, `Zraka gornjeg pramena.`);
        w.join(p3, R, G.add2(X, G.scale2(G.norm2(G.sub2(X, R)), 4)), `Spoji R i a${i + 1} i produži → ${i + 1}`, `Zraka donjeg pramena, do presjeka sa P–b${i + 1}.`);
        w.point(p3, `${i + 1}`, X, `Presjek zraka istog broja je tačka elipse.`);
        first.push([`${i + 1}`, X]);
      });
      const mirror = (n, p, foot, ra, rb, osa, out) => {
        const q = G.sub2(G.scale2(foot, 2), p);
        w.perp(p4, p, G.add2(q, G.scale2(G.norm2(G.sub2(q, p)), 4)), foot, ra, rb, `Iz ${n} okomica na ${osa}`, `Elipsa je simetrična prema objema osama.`);
        w.take(p4, `Isti razmak na drugu stranu → ${out}`, out, q, foot, { a: foot, b: p }, `Od ose do ${n}.`);
        return q;
      };
      const all = first.flatMap(([n, p]) => {
        const l = mirror(n, p, { x: O.x, y: p.y }, P, R, 'PR', `${n}l`);
        return [[n, p], [`${n}l`, l]];
      });
      all.forEach(([n, p]) => mirror(n, p, { x: p.x, y: O.y }, N, Mp, 'NM', `${n}d`));
      sb.addEllipse('Elipsa', 'Krivuljarom kroz N, P, M, R i sve tačke', `Glatka kriva.`, O, a, b, 0, 'visible');
    },

    hyperbola(sb, w, O, { r1: a, r2: b }) {
      const c = Math.hypot(a, b), p1 = 'Tjemena, žarišta i asimptote', p2 = 'Tačke hiperbole';
      const L = at(O, -57, 0), R = at(O, 57, 0), U = at(O, 0, -45), Dn = at(O, 0, 45);
      const A = at(O, -a, 0), B = at(O, a, 0), Q = at(B, 0, -b), T = at(B, 0, b), F1 = at(O, -c, 0), F2 = at(O, c, 0);
      w.horizontal(p1, L, R, O, 'Kroz O realna osa', `Paralelno sa donjim rubom papira.`);
      w.perp(p1, U, Dn, O, L, R, 'Kroz O imaginarna osa', `Okomito na realnu.`, 'axis');
      w.circle(p1, O, a, `Kružnica oko O, r₁ = ${a} mm`, `Daje tjemena.`, { given: 'r1' });
      w.point(p1, 'A', A, `Lijevo tjeme.`);
      w.point(p1, 'B', B, `Desno tjeme.`);
      w.perp(p1, Q, T, B, L, R, `U B okomica, po r₂ = ${b} mm gore i dole`, `Stranica pravougaonika 2r₁ × 2r₂.`, 'construction', { from: B, measure: { given: 'r2', destA: B, destB: Q } });
      w.point(p1, 'Q', Q, `Gornji kraj.`);
      w.point(p1, 'T', T, `Donji kraj.`);
      [[Q, 'Q', 'a1'], [T, 'T', 'a2']].forEach(([p, n, l]) => {
        const u = G.scale2(G.norm2(G.sub2(p, O)), 48);
        w.join(p1, G.sub2(O, u), G.add2(O, u), `Spoji O i ${n} i produži → asimptota ${l}`, `Dijagonala pravougaonika.`, 'trace', l);
      });
      w.circle(p1, O, c, 'Kružnica oko O kroz Q', `|OQ| = c = ${G.fmt(c)} mm je udaljenost žarišta.`, { a: O, b: Q });
      w.point(p1, 'F₁', F1, `Lijevi presjek sa realnom osom.`);
      w.point(p1, 'F₂', F2, `Desni presjek sa realnom osom.`);
      const right = [B], left = [A];
      [40, 45, 50, 55].forEach((k, i) => {
        const K = at(O, k, 0), x = a * k / c, y = b * Math.sqrt(x * x / (a * a) - 1), n = i + 1, kn = `k${n}`;
        sb.addPoint(p2, `Izaberi tačku ${kn} na osi, desno od F₂`, `Slobodan izbor; svaka daje četiri tačke hiperbole.`, K, kn, 'point', { tool: 'ruler', free: true });
        [[1, F2, F1, 'F₂', 'F₁', right], [-1, F1, F2, 'F₁', 'F₂', left]].forEach(([s, near, far, nn, fn, list]) => {
          const up = at(O, s * x, -y), dn = at(O, s * x, y), t = s > 0 ? '' : 'l';
          w.arc(p2, near, dn, up, `Šestarom iz ${nn} otvorom |B${kn}|`, `Kraći razmak do žarišta.`, { a: B, b: K });
          w.arc(p2, far, dn, up, `Šestarom iz ${fn} otvorom |A${kn}|`, `Duži razmak: razlika je uvijek |AB| = 2r₁.`, { a: A, b: K });
          w.point(p2, `${n}${t}`, up, `Gornji presjek lukova.`);
          w.point(p2, `${n}${t}'`, dn, `Donji presjek lukova.`);
          list.push(up, dn);
        });
      });
      [[right, 'desnu', 'B'], [left, 'lijevu', 'A']].forEach(([list, w1, v]) => {
        const s = v === 'B' ? 1 : -1, ys = list.map(p => p.y - O.y);
        const top = Math.max(...ys);
        const dense = [...Array(41).keys()].map(i => -top + i * top / 20).concat(ys).sort((p, q) => p - q);
        sb.addPath('Hiperbola', `Krivuljarom kroz ${v} i tačke izvuci ${w1} granu`, `Grana se približava asimptotama.`, dense.map(y => at(O, s * a * Math.sqrt(1 + y * y / (b * b)), y)), 'visible');
      });
    },

    parabola(sb, w, O, { a }) {
      const p1 = 'Osa, direktrisa i žarište', p2 = 'Tačke parabole';
      const L = at(O, -a - 8, 0), R = at(O, 76, 0), D = at(O, -a, 0), F = at(O, a, 0);
      w.horizontal(p1, L, R, O, 'Kroz O osa parabole', `O je tjeme.`);
      const g = (from, to) => ({ given: 'a', destA: from, destB: to });
      sb.addPoint(p1, `Od O lijevo nanesi a = ${a} mm → D`, `Tu osu siječe direktrisa.`, D, 'D', 'point', { tool: 'ruler', measure: g(O, D) });
      sb.addPoint(p1, `Od O desno nanesi a = ${a} mm → F`, `Žarište.`, F, 'F', 'point', { tool: 'ruler', measure: g(O, F) });
      const d1 = at(D, 0, -68), d2 = at(D, 0, 68);
      w.perp(p1, d1, d2, D, L, R, 'U D okomica na osu → direktrisa d', `Svaka tačka parabole je jednako udaljena od d i od F.`, 'trace');
      const curve = [O];
      [8, 18, 30, 44, 60].forEach((x, i) => {
        const K = at(O, x, 0), y = Math.sqrt(4 * a * x), up = at(K, 0, -y), dn = at(K, 0, y), n = i + 1, kn = `k${n}`;
        sb.addPoint(p2, `Izaberi tačku ${kn} na osi`, `Slobodan izbor.`, K, kn, 'point', { tool: 'ruler', free: true });
        w.par(p2, at(up, 0, -4), at(dn, 0, 4), d1, d2, `Kroz ${kn} paralela sa d`, `Sve njene tačke su od d udaljene |D${kn}|.`, { from: K });
        w.arc(p2, F, dn, up, `Šestarom iz F otvorom |D${kn}| = ${G.fmt(x + a)} mm`, `Isti razmak do žarišta.`, { a: D, b: K });
        w.point(p2, `${n}`, up, `Gornji presjek.`);
        w.point(p2, `${n}'`, dn, `Donji presjek.`);
        curve.push(up, dn);
      });
      const ys = curve.map(p => p.y - O.y), top = Math.max(...ys);
      const dense = [...Array(41).keys()].map(i => -top + i * top / 20).concat(ys).sort((p, q) => p - q);
      sb.addPath('Parabola', 'Krivuljarom kroz O i sve tačke', `Glatka kriva.`, dense.map(y => at(O, y * y / (4 * a), y)), 'visible');
    }
  };

  function solve(task) {
    const monge = G.makeMonge(task.origin.ox, task.origin.oy);
    const sb = SB.create(monge);
    sb.addPlanarOrigin('O');
    KINDS[task.spec.kind](sb, pen(sb), { x: monge.x0, y: monge.y0 }, task.spec);
    return { title: task.title, monge, steps: sb.steps };
  }

  return { solve };
})();
