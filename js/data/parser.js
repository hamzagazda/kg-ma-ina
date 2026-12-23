/* ==========================================================================
   parser.js — Pametni parser i strogi validator za Konstruktivnu geometriju
   Prepoznaje tip zadatka, sve tačke A(x,y,z), ravninu E(ex,ey,ez), uglove,
   poluprečnik r, visinu v i ishodište O(ox,oy) na A3 papiru.
   Exportuje i validate(parsed) za direktan "Brzi unos" (Wizard) bez teksta.
   ========================================================================== */

window.KGParser = (function () {
  function cleanText(raw) {
    return (raw || '')
      .replace(/[–—−]/g, '-')
      .replace(/['’′`]/g, "'")
      .replace(/["”″]/g, "''")
      .replace(/∞|beskonačno|beskonacno/gi, 'INF')
      .replace(/(\d)\s*,\s*(\d)/g, '$1,$2')
      .trim();
  }

  function parseNum(tok) {
    const t = String(tok || '').trim();
    if (!t || t === '-' || t === '—' || t === '?') return null;
    if (/^INF$/i.test(t) || t === '∞') return Infinity;
    const v = parseFloat(t);
    return isNaN(v) ? null : v;
  }

  function extractTriples(text) {
    const map = {};
    const re = /\b([A-Z][12]?)\s*\(\s*([^,()]+?)\s*,\s*([^,()]+?)\s*,\s*([^,()]+?)\s*\)/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      const name = m[1];
      map[name] = {
        x: parseNum(m[2]),
        y: parseNum(m[3]),
        z: parseNum(m[4])
      };
    }
    return map;
  }

  function extractOrigin(text) {
    const re = /\bO[1234]?\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/i;
    const m = re.exec(text);
    if (m) return { ox: parseFloat(m[1]), oy: parseFloat(m[2]) };
    return { ox: 180, oy: 150 };
  }

  function extractScalar(text, names) {
    for (const n of names) {
      const re = new RegExp(`\\b${n}\\s*=\\s*(-?\\d+(?:\\.\\d+)?)`, 'i');
      const m = re.exec(text);
      if (m) return parseFloat(m[1]);
    }
    return null;
  }

  function extractAngles(text) {
    const res = {};
    let m = /(-?\s*x\s*s\s*''|s\s*''\s*x)\s*=\s*(-?\d+(?:\.\d+)?)/i.exec(text);
    if (m) {
      res.xs2 = parseFloat(m[2]);
      res.xs2Neg = m[1].trim().startsWith('-');
    }
    m = /(-?\s*x\s*s\s*'(?!')|s\s*'(?!')\s*x)\s*=\s*(-?\d+(?:\.\d+)?)/i.exec(text);
    if (m) {
      res.xs1 = parseFloat(m[2]);
      res.xs1Neg = m[1].trim().startsWith('-');
    }
    m = /rotira\w*\s+za\s+ugao(?:\s+od)?\s*(-?\d+(?:\.\d+)?)/i.exec(text);
    if (m) res.rotAngle = parseFloat(m[1]);

    m = /zaklapa\s+ugao(?:\s+od)?\s*(-?\d+(?:\.\d+)?)/i.exec(text);
    if (m) res.axisAngle = parseFloat(m[1]);

    return res;
  }

  function detectSides(low) {
    const m = /(\d)\s*-?\s*stran/.exec(low);
    if (m && +m[1] >= 3 && +m[1] <= 8) return +m[1];
    if (/trostr|tro-?strana/.test(low)) return 3;
    if (/cetvero|četvero|cetverostr|četverostr|kvadrat/.test(low)) return 4;
    if (/petero|petostr/.test(low)) return 5;
    if (/sestero|šestero|sestostr|šestostr/.test(low)) return 6;
    if (/sedmero|sedmostr/.test(low)) return 7;
    if (/osmero|osmostr/.test(low)) return 8;
    return null;
  }

  const isFin = v => typeof v === 'number' && isFinite(v);
  const isPlaneVal = v => typeof v === 'number' && !isNaN(v) && (v === Infinity || Math.abs(v) > 1e-6);
  const full = q => !!q && isFin(q.x) && isFin(q.y) && isFin(q.z);
  const nulls = q => (q ? ['x', 'y', 'z'].filter(k => !isFin(q[k])).length : 3);

  function same3(a, b) {
    return full(a) && full(b) && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-3;
  }

  // Provjera ulaza: NIKAD ne crtaj sa pogođenim podacima. Ako nešto fali ili je degenerisano, reci šta.
  function validate(p) {
    p.errors = [];
    p.warnings = [];
    p.notes = [];
    const E = p.errors, W = p.warnings;
    const pts = p.points || {};
    const lbl = k => (p.labels && p.labels[k]) || k;

    const needFull = (n, why) => {
      if (!pts[n]) E.push(`Nedostaje tačka ${lbl(n)}(x, y, z)${why ? ' — ' + why : ''}.`);
      else if (!full(pts[n])) E.push(`Tačka ${lbl(n)} mora imati sve tri konačne koordinate.`);
    };

    const needPlane = () => {
      if (p.planeMode === 'three_points' && p.planePts) {
        const { P, Q, R } = p.planePts;
        if (!full(P) || !full(Q) || !full(R)) {
          E.push(`Ravnina ${lbl('E')} zadana sa 3 tačke zahtijeva sve koordinate za P, Q i R.`);
          return false;
        }
        if (window.KGGeom) {
          try {
            p.planeE = window.KGGeom.planeFrom3Points(P, Q, R);
            const f = v => (isFinite(v) ? window.KGGeom.fmt(v) : '∞');
            p.notes.push(`Ravnina iz 3 tačke → ${lbl('E')}(${f(p.planeE.ex)}, ${f(p.planeE.ey)}, ${f(p.planeE.ez)})`);
          } catch (err) {
            E.push(err.message);
            return false;
          }
        }
      }
      const e = p.planeE;
      if (!e || !isPlaneVal(e.ex) || !isPlaneVal(e.ey) || !isPlaneVal(e.ez)) {
        E.push(`Nedostaje ispravna ravnina ${lbl('E')}(ex, ey, ez) — vrijednosti moraju biti brojevi ≠ 0 ili ∞.`);
        return false;
      }
      const finCount = [e.ex, e.ey, e.ez].filter(isFin).length;
      if (finCount === 0) {
        E.push(`Ravnina ${lbl('E')} mora imati bar jedan konačan odsječak (ne mogu sva tri biti ∞).`);
        return false;
      }
      return true;
    };

    const needPlanePoint = n => {
      if (!pts[n]) {
        E.push(`Nedostaje tačka ${lbl(n)}(x, y, z). Jedna koordinata može biti "-" (računa se iz ravnine).`);
        return null;
      }
      if (nulls(pts[n]) > 1) {
        E.push(`Tačka ${lbl(n)} mora imati bar dvije zadane koordinate (treća se računa iz ravnine).`);
        return null;
      }
      if (p.planeE && window.KGGeom) {
        try {
          const solved = window.KGGeom.solvePointOnPlane(p.planeE, pts[n]);
          if (nulls(pts[n]) === 0) {
            const invX = isFin(p.planeE.ex) ? 1 / p.planeE.ex : 0;
            const invY = isFin(p.planeE.ey) ? 1 / p.planeE.ey : 0;
            const invZ = isFin(p.planeE.ez) ? 1 / p.planeE.ez : 0;
            const resid = Math.abs(solved.x * invX + solved.y * invY + solved.z * invZ - 1);
            if (resid > 0.05) {
              W.push(`Tačka ${lbl(n)} ne leži tačno u ravnini ${lbl('E')} — provjeri koordinate ili ostavi jednu praznu (-).`);
            }
          }
          return solved;
        } catch (err) {
          E.push(`${lbl(n)}: ${err.message}`);
          return null;
        }
      }
      return null;
    };

    if (!p.origin || !isFin(p.origin.ox) || !isFin(p.origin.oy)) {
      E.push('Ishodište O(ox, oy) mora imati konačne koordinate u mm.');
    }

    switch (p.type) {
      case 'unknown':
        E.push('Nisam prepoznao tip zadatka. Navedi tijelo (kocka/heksaedar, piramida, prizma, tetraedar, oktaedar, valjak, konus) i šta se traži (transformacija, rotacija, ravnina E, pravac p(M,N), osa SV).');
        break;

      case 'solid_in_plane': {
        const planeOk = needPlane();
        const isEdgeAB = p.baseMode === 'edge_AB';
        const isDiagAC = p.baseMode === 'diag_AC';
        let p1 = null, p2 = null;
        if (isDiagAC) {
          p1 = planeOk ? needPlanePoint('A') : null;
          p2 = planeOk ? needPlanePoint('C') : null;
          if (!planeOk) { needPlanePoint('A'); needPlanePoint('C'); }
          if (p1 && p2 && same3(p1, p2)) E.push(`Tačke dijagonale ${lbl('A')} i ${lbl('C')} se poklapaju.`);
        } else if (isEdgeAB) {
          p1 = planeOk ? needPlanePoint('A') : null;
          p2 = planeOk ? needPlanePoint('B') : null;
          if (!planeOk) { needPlanePoint('A'); needPlanePoint('B'); }
          if (p1 && p2 && same3(p1, p2)) E.push(`Tačke ${lbl('A')} i ${lbl('B')} se poklapaju — dužina brida mora biti > 0.`);
        } else {
          p1 = planeOk ? needPlanePoint('S') : null;
          p2 = planeOk ? needPlanePoint('A') : null;
          if (!planeOk) { needPlanePoint('S'); needPlanePoint('A'); }
          if (p1 && p2 && same3(p1, p2)) E.push(`Tačke ${lbl('S')} i ${lbl('A')} se poklapaju — poluprečnik osnove mora biti > 0.`);
        }
        const isOblique = Boolean(p.isOblique && (p.solid === 'piramida' || p.solid === 'prizma'));
        if (isOblique) {
          needFull('V', 'vrh / gornji centar kosog tijela');
          if (planeOk && full(pts.V) && p1 && window.KGGeom) {
            const nPl = window.KGGeom.planeNormal(p.planeE);
            const distPl = Math.abs(window.KGGeom.dot3(window.KGGeom.sub3(pts.V, p1), nPl));
            if (distPl < 0.5) E.push(`Tačka ${lbl('V')} leži u samoj ravnini ${lbl('E')} — visina tijela je 0.`);
          }
        } else if ((p.solid === 'piramida' || p.solid === 'prizma' || p.solid === 'zarubljena_piramida') && (!isFin(p.v) || p.v <= 0)) {
          E.push('Nedostaje pozitivna visina tijela (npr. v = 60 mm).');
        }
        if (p.solid === 'zarubljena_piramida' && p.topRatio !== undefined && p.topRatio !== null) {
          if (!isFin(p.topRatio) || p.topRatio <= 0 || p.topRatio >= 1) {
            E.push('Omjer gornje osnove zarubljene piramide mora biti između 0 i 1 (npr. 0.5).');
          }
        }
        break;
      }

      case 'cone_cylinder_plane': {
        const planeOk = needPlane();
        const cylByV = p.solid === 'valjak' && !p.isOblique && full(pts.V) && !pts.S;
        const isOblique = Boolean(p.isOblique);
        let solvedS = null;
        if (!cylByV) {
          solvedS = needPlanePoint('S');
        }
        if (isOblique) {
          needFull('V', p.solid === 'valjak' ? 'središte gornje osnove kosog valjka' : 'vrh kosog konusa');
          if (planeOk && full(pts.V) && solvedS && window.KGGeom) {
            const nPl = window.KGGeom.planeNormal(p.planeE);
            const distPl = Math.abs(window.KGGeom.dot3(window.KGGeom.sub3(pts.V, solvedS), nPl));
            if (distPl < 0.5) E.push(`Tačka ${lbl('V')} leži u samoj ravnini ${lbl('E')} — visina tijela je 0.`);
          }
        }
        if (!isFin(p.r) || p.r <= 0) E.push('Nedostaje pozitivan poluprečnik osnove (npr. r = 30 mm).');
        if (!cylByV && !isOblique && (!isFin(p.v) || p.v <= 0)) E.push('Nedostaje pozitivna visina tijela (npr. v = 60 mm).');
        break;
      }

      case 'pyramid_axis_sv':
        needFull('S', 'središte osnove na osi SV');
        needFull('V', 'vrh / središte gornje osnove na osi SV');
        if (same3(pts.S, pts.V)) E.push(`Tačke ${lbl('S')} i ${lbl('V')} se poklapaju — osa mora imati dužinu > 0.`);
        if (full(pts.S) && full(pts.V)) {
          const touchF = p.touchPlane === 'F';
          if (!touchF && Math.abs(pts.S.z) < 0.5) {
            E.push(`Tačka ${lbl('S')} leži na horizontalnici (z = 0) — osnova mora imati z(S) ≠ 0 da bi dodirivala H.`);
          }
          if (touchF && Math.abs(pts.S.y) < 0.5) {
            E.push(`Tačka ${lbl('S')} leži na frontalnici (y = 0) — osnova mora imati y(S) ≠ 0 da bi dodirivala F.`);
          }
          const axis = { x: pts.V.x - pts.S.x, y: pts.V.y - pts.S.y, z: pts.V.z - pts.S.z };
          const horizLen = Math.hypot(axis.x, axis.y);
          const frontLen = Math.hypot(axis.x, axis.z);
          if (!touchF && horizLen < 1e-3) {
            E.push('Osa SV je potpuno vertikalna (ravnina osnove je paralelna sa H i nikad ne dodiruje H).');
          }
          if (touchF && frontLen < 1e-3) {
            E.push('Osa SV je okomita na F (ravnina osnove je paralelna sa F i nikad ne dodiruje F).');
          }
        }
        break;

      case 'tetrahedron_edge_line':
      case 'cube_edge_line':
      case 'solid_edge_line': {
        needFull('M', 'tačka pravca p(M,N)');
        needFull('N', 'tačka pravca p(M,N)');
        needFull('A', 'zadani vrh');
        if (same3(pts.M, pts.N)) E.push(`Tačke ${lbl('M')} i ${lbl('N')} se poklapaju — pravac nije definisan.`);
        if (full(pts.M) && full(pts.N) && full(pts.A) && !same3(pts.M, pts.N) && window.KGGeom) {
          const G = window.KGGeom;
          const uP = G.norm3(G.sub3(pts.N, pts.M));
          const foot = G.add3(pts.M, G.scale3(uP, G.dot3(G.sub3(pts.A, pts.M), uP)));
          if (G.dist3(pts.A, foot) < 0.5) {
            E.push(`Tačka ${lbl('A')} leži na pravcu p(${lbl('M')},${lbl('N')}) — mora biti izvan pravca.`);
          }
        }
        if ((p.solid === 'prizma' || p.solid === 'piramida') && (!isFin(p.v) || p.v <= 0)) {
          E.push('Nedostaje pozitivna visina tijela (npr. v = 50 mm).');
        }
        break;
      }

      case 'single_transformation':
        needFull('M', 'tačka na osi 2×3');
        if (p.mode === 'planes_MN') {
          needFull('N', 'druga tačka na osi 2×3');
          if (same3(pts.M, pts.N)) E.push(`Tačke ${lbl('M')} i ${lbl('N')} se poklapaju.`);
        } else {
          if (!isFin(p.xs2)) E.push("Nedostaje ugao xs'' (npr. xs'' = 60°).");
        }
        break;

      case 'double_transformation':
        needFull('M');
        needFull('N');
        if (p.mode === 'planes_MNP') {
          needFull('P');
          if (same3(pts.M, pts.N)) E.push(`Tačke ${lbl('M')} i ${lbl('N')} se poklapaju.`);
          if (same3(pts.N, pts.P)) E.push(`Tačke ${lbl('N')} i ${lbl('P')} se poklapaju.`);
        } else {
          if (!isFin(p.xs2)) E.push("Nedostaje ugao xs'' (npr. xs''=60°) ili tačka P za drugu ravan transformacije.");
          if (!isFin(p.xs1)) E.push("Nedostaje ugao xs' (npr. -xs'=60°) ili tačka P za drugu ravan transformacije.");
        }
        break;

      case 'rotation_frontala':
      case 'rotation_horizontala':
        needFull('M', 'tačka kroz koju prolazi osa rotacije');
        needFull('N', 'tačka kroz koju prolazi ravan transformacije');
        if (!isFin(p.rotAngle)) E.push('Nedostaje ugao rotacije (npr. -120°).');
        if (!isFin(p.axisAngle)) E.push(`Nedostaje ugao koji osa ${p.type === 'rotation_horizontala' ? 'h' : 'f'} zaklapa (npr. -60°).`);
        break;

      case 'pdf_task':
        if (!p.pdfVariant) E.push('Nedostaje varijanta zadatka iz zbirke.');
        break;

      default:
        break;
    }

    // Oblast 4: sagradi tijelo odmah da se greške i izvedene tačke vide prije crtanja
    if (
      (p.type === 'double_transformation' ||
        p.type === 'single_transformation' ||
        p.type === 'rotation_frontala' ||
        p.type === 'rotation_horizontala') &&
      window.KGSolids
    ) {
      try {
        const s = window.KGSolids.build(p);
        (s.notes || []).forEach(n => (n.level === 'warn' ? W : p.notes).push(n.text));
      } catch (e) {
        E.push(e.message);
      }
    }

    return p;
  }

  const skeleton = s => cleanText(s).toLowerCase().replace(/inf|-?\d+(?:\.\d+)?/g, '#').replace(/\s+/g, ' ');

  function findPdfPreset(text) {
    const mine = skeleton(text);
    const list = (window.KGPresets || []).filter(p => p.parsed && p.parsed.type === 'pdf_task');
    const exact = list.find(p => skeleton(p.text) === mine);
    if (exact) return exact;
    // Malo izmijenjen tekst: najduži zajednički početak, ali samo ako je jednoznačan
    const common = p => { const t = skeleton(p.text); let i = 0; while (i < t.length && t[i] === mine[i]) i++; return i / t.length; };
    const ranked = list.map(p => ({ p, c: common(p) })).sort((a, b) => b.c - a.c);
    return ranked.length && ranked[0].c > 0.75 && ranked[0].c - (ranked[1] ? ranked[1].c : 0) > 0.1 ? ranked[0].p : null;
  }

  function parseCore(rawText) {
    const text = cleanText(rawText);
    const low = text.toLowerCase();
    const triples = extractTriples(text);
    const origin = extractOrigin(text);
    const angles = extractAngles(text);
    // "prečnik R=50" je 2r, ne r
    const diameter = /\bpre[cč]nik\w*\s+(?:osnove\s+)?(?:\w+\s*=\s*)?(\d+(?:\.\d+)?)/i.exec(text);
    const r = diameter ? parseFloat(diameter[1]) / 2 : extractScalar(text, ['r']);
    const v = extractScalar(text, ['v', 'h']);

    // Zadatak iz zbirke prepoznajemo po rečenici bez brojeva, pa korisnik smije mijenjati brojeve.
    const preset = findPdfPreset(text);
    if (preset) {
      const cloned = JSON.parse(JSON.stringify(preset.parsed));
      cloned.origin = origin;
      if (triples.E && cloned.planeE) cloned.planeE = { ex: triples.E.x, ey: triples.E.y, ez: triples.E.z };
      Object.keys(cloned.points || {}).forEach(k => { if (triples[k]) cloned.points[k] = triples[k]; });
      const override = (key, val) => { if (cloned[key] !== undefined && val !== null) cloned[key] = val; };
      override('r', r);
      override('v', v);
      override('edgeA', extractScalar(text, ['a']));
      override('latEdge', extractScalar(text, ['b']));
      override('genLen', extractScalar(text, ['d']));
      override('d1', extractScalar(text, ['d1']));
      override('d2', extractScalar(text, ['d2', 'd']));
      const ang = /ugao\s+od\s+(\d+(?:\.\d+)?)/i.exec(text);
      override('angleDeg', ang ? parseFloat(ang[1]) : null);
      cloned.rawText = rawText;
      return cloned;
    }

    const hasRot = /rotira/.test(low);
    const hasTransf = /transformacij/.test(low);
    const isSingleTransf = /jedn[au]\s+transformacij|prvu\s+transformacij/.test(low);
    const isZarub = /zarubljen/.test(low);
    const isOkta = /oktaed/.test(low);
    const isTetra = /tetraed/.test(low);
    const isCube = /heksaed|kock/.test(low);
    const isPyramid = /piramid/.test(low);
    const isPrism = /prizm/.test(low);
    const isCone = /konus|sto[zž]ac|sto[sš]ca|kup/.test(low);
    const isCyl = /valj/.test(low);
    const hasLineP = /pravc[au]\s+p\s*\(\s*m\s*,\s*n\s*\)|pravcu\s*\(\s*m\s*,\s*n\s*\)/i.test(text) || (triples.M && triples.N && !hasTransf && !hasRot);
    const hasAxisSV = /osa\s+sv|dodiruje\s+horizontalnic|dodiruje\s+frontalnic/i.test(low);

    const pickSolid = () => {
      if (isZarub) return 'zarubljena_piramida';
      if (isOkta) return 'oktaedar';
      if (isTetra) return 'tetraedar';
      if (isPyramid) return 'piramida';
      if (isPrism) return 'prizma';
      return 'heksaedar';
    };
    const nSidesW = detectSides(low);

    if (hasRot) {
      const axisH = /horizontal(?:e|a|u)\b|\bh\s*\(\s*M/i.test(text) && !/frontal(?:e|a|u)\s+f\b/i.test(text);
      const type = axisH ? 'rotation_horizontala' : 'rotation_frontala';
      const solid = pickSolid();
      return {
        type,
        label: `Rotacija (${solid.replace('_', ' ')}) oko ${axisH ? 'horizontale h' : 'frontale f'}`,
        solid,
        nSides: nSidesW,
        v,
        origin,
        points: triples,
        rotAngle: angles.rotAngle,
        axisAngle: angles.axisAngle,
        rawText
      };
    }

    if (hasTransf) {
      const solid = pickSolid();
      if (isSingleTransf && !triples.P && angles.xs1 === undefined) {
        const byMN = Boolean(triples.M && triples.N && angles.xs2 === undefined);
        return {
          type: 'single_transformation',
          label: `Jedna transformacija (${solid.replace('_', ' ')})`,
          solid,
          mode: byMN ? 'planes_MN' : 'angle_s',
          nSides: nSidesW,
          v,
          origin,
          points: triples,
          xs2: angles.xs2,
          xs2Neg: Boolean(angles.xs2Neg),
          rawText
        };
      }
      const byPlanes = Boolean(triples.M && triples.N && triples.P);
      return {
        type: 'double_transformation',
        label: `Dvije transformacije (${solid.replace('_', ' ')})`,
        solid,
        mode: byPlanes ? 'planes_MNP' : 'direction_s',
        nSides: nSidesW,
        v,
        origin,
        points: triples,
        xs2: angles.xs2,
        xs2Neg: Boolean(angles.xs2Neg),
        xs1: angles.xs1,
        xs1Neg: angles.xs1Neg !== undefined ? angles.xs1Neg : true,
        rawText
      };
    }

    if (isCone || isCyl) {
      const solid = isCyl ? 'valjak' : 'konus';
      return {
        type: 'cone_cylinder_plane',
        label: `Projiciranje uspravnog rotacionog ${solid === 'valjak' ? 'valjka' : 'konusa'} u ravnini E`,
        solid,
        origin,
        planeE: triples.E ? { ex: triples.E.x, ey: triples.E.y, ez: triples.E.z } : null,
        points: triples,
        r,
        v,
        rawText
      };
    }

    if (hasAxisSV && triples.S && triples.V) {
      const nSides = nSidesW || 6;
      const isPrismBody = isPrism && !isPyramid;
      const touchPlane = /dodiruje\s+frontalnic/i.test(low) ? 'F' : 'H';
      const touchMode = /vrhom\s+dodiruje|dodiruje\s+\w+\s+vrhom/i.test(low) ? 'vertex' : 'edge';
      return {
        type: 'pyramid_axis_sv',
        label: `Projiciranje pravilne ${nSides}-strane ${isPrismBody ? 'prizme' : 'piramide'} (osa SV)`,
        nSides,
        isPrismBody,
        touchPlane,
        touchMode,
        origin,
        points: triples,
        rawText
      };
    }

    if (isTetra && hasLineP) {
      return {
        type: 'tetrahedron_edge_line',
        solid: 'tetraedar',
        label: 'Projiciranje tetraedra ABCD (brid na pravcu p(M,N), vrh A)',
        origin,
        points: triples,
        rawText
      };
    }

    if ((isCube || isPrism || isPyramid) && hasLineP && !triples.E) {
      if (isCube) {
        return {
          type: 'cube_edge_line',
          solid: 'kocka',
          label: 'Projiciranje kocke (brid na pravcu p(M,N), vrh A)',
          origin,
          points: triples,
          rawText
        };
      }
      const solid = isPyramid ? 'piramida' : 'prizma';
      const nSides = nSidesW || 4;
      return {
        type: 'solid_edge_line',
        solid,
        nSides,
        v,
        label: `Projiciranje ${nSides}-strane ${solid === 'piramida' ? 'piramide' : 'prizme'} (brid na p(M,N), vrh A)`,
        origin,
        points: triples,
        rawText
      };
    }

    // Detect plane named E(...) or K(...) (e.g. "u ravnini K(-100,80,100)")
    let planeTriple = triples.E || null;
    let planeName = 'E';
    if (!planeTriple) {
      const pm = /ravnin[iea]\s+([A-Z])\s*\(/i.exec(text);
      if (pm && triples[pm[1].toUpperCase()]) {
        planeName = pm[1].toUpperCase();
        planeTriple = triples[planeName];
      }
    }

    if (planeTriple && (isCube || isPyramid || isPrism || isTetra || isOkta || isZarub)) {
      let solid = 'kocka';
      let nSides = nSidesW || 4;
      if (isZarub) { solid = 'zarubljena_piramida'; nSides = nSidesW || 4; }
      else if (isOkta) { solid = 'oktaedar'; nSides = 3; }
      else if (isTetra) { solid = 'tetraedar'; nSides = 3; }
      else if (isPyramid) { solid = 'piramida'; nSides = nSidesW || 4; }
      else if (isPrism) { solid = 'prizma'; nSides = nSidesW || 4; }

      const isDiag = /dijagonal/i.test(low) && triples.A && triples.C && !triples.S;
      const baseMode = isDiag ? 'diag_AC' : ((!triples.S && triples.A && triples.B) ? 'edge_AB' : 'center_SA');
      const labels = planeName !== 'E' ? { E: planeName } : {};
      return {
        type: 'solid_in_plane',
        label: `Projiciranje (${solid.replace('_', ' ')}${nSides > 4 ? ` ${nSides}-strana` : ''}) u ravnini ${planeName}`,
        solid,
        nSides,
        baseMode,
        origin,
        planeE: { ex: planeTriple.x, ey: planeTriple.y, ez: planeTriple.z },
        points: triples,
        v: v || null,
        labels,
        rawText
      };
    }

    return {
      type: 'unknown',
      label: 'Nepoznat format zadatka',
      origin,
      points: triples,
      rawText
    };
  }

  function parse(rawText) {
    const p = parseCore(rawText);
    try { validate(p); } catch (e) { p.errors = [e.message]; }
    return p;
  }

  return { parse, validate, detectSides };
})();
