/* ==========================================================================
   parser.js — Pametni parser za tekst zadataka iz Konstruktivne geometrije
   Prepoznaje tip zadatka, sve tačke A(x,y,z), ravninu E(ex,ey,ez), uglove,
   poluprečnik r, visinu v i ishodište O(ox,oy) na A3 papiru.
   ========================================================================== */

window.KGParser = (function () {
  // Normalize text (handle fancy quotes, unicode minus, degree symbols, OCR glitches)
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
    const t = tok.trim();
    if (!t || t === '-' || t === '—' || t === '?') return null;
    if (/^INF$/i.test(t)) return Infinity;
    const v = parseFloat(t);
    return isNaN(v) ? null : v;
  }

  // Extract all 3D points/planes of form NAME(a, b, c)
  function extractTriples(text) {
    const map = {};
    // Match single uppercase letter (optionally followed by 1/2) + (a, b, c)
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

  // Extract origin O(ox, oy) or O1(ox, oy)
  function extractOrigin(text) {
    const re = /\bO[1234]?\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/i;
    const m = re.exec(text);
    if (m) {
      return { ox: parseFloat(m[1]), oy: parseFloat(m[2]) };
    }
    return { ox: 180, oy: 150 };
  }

  // Extract scalar like r=30, v=60, h=70
  function extractScalar(text, names) {
    for (const n of names) {
      const re = new RegExp(`\\b${n}\\s*=\\s*(-?\\d+(?:\\.\\d+)?)`, 'i');
      const m = re.exec(text);
      if (m) return parseFloat(m[1]);
    }
    return null;
  }

  // Extract angles
  function extractAngles(text) {
    const res = {};
    // ugao xs''=60° or xs''=60
    let m = /(-?\s*x\s*s\s*''|s\s*''\s*x)\s*=\s*(-?\d+(?:\.\d+)?)/i.exec(text);
    if (m) {
      res.xs2 = parseFloat(m[2]);
      res.xs2Neg = m[1].trim().startsWith('-');
    }
    // ugao -xs'=60° or xs'=60
    m = /(-?\s*x\s*s\s*'(?!')|s\s*'(?!')\s*x)\s*=\s*(-?\d+(?:\.\d+)?)/i.exec(text);
    if (m) {
      res.xs1 = parseFloat(m[2]);
      res.xs1Neg = m[1].trim().startsWith('-');
    }
    // rotation angle: rotirati za ugao (od) -135°
    m = /rotira\w*\s+za\s+ugao(?:\s+od)?\s*(-?\d+(?:\.\d+)?)/i.exec(text);
    if (m) res.rotAngle = parseFloat(m[1]);

    // frontala/horizontala inclination: zaklapa ugao -60°
    m = /zaklapa\s+ugao(?:\s+od)?\s*(-?\d+(?:\.\d+)?)/i.exec(text);
    if (m) res.axisAngle = parseFloat(m[1]);

    return res;
  }

  // Broj stranica osnove iz teksta (trostrana, četverostrana, peterostrana, šestostrana, "6-strana")
  function detectSides(low) {
    const m = /(\d)\s*-?\s*stran/.exec(low);
    if (m && +m[1] >= 3 && +m[1] <= 8) return +m[1];
    if (/trostr|tro-?strana/.test(low)) return 3;
    if (/cetvero|četvero|cetverostr|četverostr|kvadrat/.test(low)) return 4;
    if (/petero|petostr/.test(low)) return 5;
    if (/sestero|šestero|sestostr|šestostr/.test(low)) return 6;
    return null;
  }

  const isNum = v => typeof v === 'number' && !isNaN(v);
  const full = q => !!q && isNum(q.x) && isNum(q.y) && isNum(q.z);
  const nulls = q => (q ? ['x', 'y', 'z'].filter(k => !isNum(q[k])).length : 3);

  // Provjera ulaza: NIKAD ne crtaj sa pogođenim podacima. Ako nešto fali, reci šta.
  function validate(p) {
    const E = p.errors, W = p.warnings;
    const pts = p.points || {};
    const needFull = (n, why) => {
      if (!pts[n]) E.push(`Nedostaje tačka ${n}(x, y, z)${why ? ' — ' + why : ''}.`);
      else if (!full(pts[n])) E.push(`Tačka ${n} mora imati sve tri koordinate.`);
    };
    const needPlane = () => {
      const e = p.planeE;
      if (!e || !isNum(e.ex) || !isNum(e.ey) || !isNum(e.ez)) E.push('Nedostaje ravnina E(ex, ey, ez) sa sve tri vrijednosti (npr. E(100, 85, 95)).');
    };
    const needPlanePoint = n => {
      if (!pts[n]) E.push(`Nedostaje tačka ${n}(x, y, z). Jedna koordinata može biti "-" (računa se iz ravnine E).`);
      else if (nulls(pts[n]) > 1) E.push(`Tačka ${n} mora imati bar dvije zadane koordinate (treća se računa iz ravnine E).`);
    };

    switch (p.type) {
      case 'unknown':
        E.push('Nisam prepoznao tip zadatka. Navedi tijelo (kocka/heksaedar, piramida, prizma, tetraedar, oktaedar, valjak, konus) i šta se traži (transformacija, rotacija, ravnina E, pravac p(M,N), osa SV).');
        break;
      case 'solid_in_plane':
        needPlane();
        needPlanePoint('S');
        needPlanePoint('A');
        if ((p.solid === 'piramida' || p.solid === 'prizma') && !isNum(p.v)) E.push('Nedostaje visina tijela (npr. v=45).');
        break;
      case 'cone_cylinder_plane':
        needPlane();
        if (!(p.solid === 'valjak' && pts.V && !pts.S)) needPlanePoint('S');
        if (!isNum(p.r)) E.push('Nedostaje poluprečnik osnove (npr. r=30).');
        if (!isNum(p.v) && !(p.solid === 'valjak' && pts.V && !pts.S)) E.push('Nedostaje visina tijela (npr. v=60).');
        break;
      case 'pyramid_axis_sv':
        needFull('S', 'središte osnove na osi SV');
        needFull('V', 'vrh na osi SV');
        break;
      case 'tetrahedron_edge_line':
      case 'cube_edge_line':
        needFull('M', 'tačka pravca p(M,N)');
        needFull('N', 'tačka pravca p(M,N)');
        if (!pts.A) E.push('Nedostaje tačka A(x, y, z).');
        break;
      case 'double_transformation':
        needFull('M');
        needFull('N');
        if (p.mode === 'planes_MNP') needFull('P');
        else {
          if (!isNum(p.xs2)) E.push("Nedostaje ugao xs'' (npr. xs''=60°) ili tačka P za drugu ravan transformacije.");
          if (!isNum(p.xs1)) E.push("Nedostaje ugao xs' (npr. -xs'=60°) ili tačka P za drugu ravan transformacije.");
        }
        break;
      case 'rotation_frontala':
      case 'rotation_horizontala':
        needFull('M', 'tačka kroz koju prolazi osa rotacije');
        needFull('N', 'tačka kroz koju prolazi ravan transformacije');
        if (!isNum(p.rotAngle)) E.push('Nedostaje ugao rotacije (npr. "rotirati za ugao od -120°").');
        if (!isNum(p.axisAngle)) E.push(`Nedostaje ugao koji osa ${p.type === 'rotation_horizontala' ? 'h' : 'f'} zaklapa (npr. "zaklapa ugao -60°").`);
        break;
      default: break;
    }

    // Oblast 4: sagradi tijelo odmah da se greške i izvedene tačke vide prije crtanja
    if ((p.type === 'double_transformation' || p.type === 'rotation_frontala' || p.type === 'rotation_horizontala') && window.KGSolids) {
      try {
        const s = window.KGSolids.build(p);
        (s.notes || []).forEach(n => (n.level === 'warn' ? W : p.notes).push(n.text));
      } catch (e) {
        E.push(e.message);
      }
    }
  }

  function parseCore(rawText) {
    const text = cleanText(rawText);
    const low = text.toLowerCase();
    const triples = extractTriples(text);
    const origin = extractOrigin(text);
    const angles = extractAngles(text);
    const r = extractScalar(text, ['r']);
    const v = extractScalar(text, ['v', 'h']);

    // Determine exact task type
    let type = null;
    let label = '';

    const hasRot = /rotira/.test(low);
    const hasTransf = /transformacij/.test(low);
    const isZarub = /zarubljen/.test(low);
    const isOkta = /oktaed/.test(low);
    const isTetra = /tetraed/.test(low);
    const isCube = /heksaed|kock/.test(low);
    const isPyramid = /piramid/.test(low);
    const isPrism = /prizm/.test(low);
    const isCone = /konus|sto[zž]ac|sto[sš]ca|kup/.test(low);
    const isCyl = /valj/.test(low);
    const hasLineP = /pravc[au]\s+p\s*\(\s*m\s*,\s*n\s*\)|pravcu\s*\(\s*m\s*,\s*n\s*\)/i.test(text) || (triples.M && triples.N && !hasTransf && !hasRot);
    const hasAxisSV = /osa\s+sv|dodiruje\s+horizontalnic/i.test(low);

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
      type = axisH ? 'rotation_horizontala' : 'rotation_frontala';
      const solid = pickSolid();
      label = `Rotacija (${solid.replace('_', ' ')}) oko ${axisH ? 'horizontale h' : 'frontale f'}`;
      return {
        type,
        label,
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
      type = 'double_transformation';
      const solid = pickSolid();

      const byPlanes = Boolean(triples.M && triples.N && triples.P);
      label = `Dvije transformacije (${solid.replace('_', ' ')})`;
      return {
        type,
        label,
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
      type = 'cone_cylinder_plane';
      const solid = isCyl ? 'valjak' : 'konus';
      label = `Projiciranje uspravnog rotacionog ${solid === 'valjak' ? 'valjka' : 'konusa'} u ravnini E`;
      return {
        type,
        label,
        solid,
        origin,
        planeE: triples.E ? { ex: triples.E.x, ey: triples.E.y, ez: triples.E.z } : { ex: 100, ey: 85, ez: 95 },
        points: triples,
        r: r || 30,
        v: v || 60,
        rawText
      };
    }

    if (hasAxisSV && triples.S && triples.V) {
      type = 'pyramid_axis_sv';
      let nSides = 6;
      if (/petero|peto/.test(low)) nSides = 5;
      else if (/cetvero|četvero|kvadrat/.test(low)) nSides = 4;
      else if (/trostr/.test(low)) nSides = 3;
      const isPrismBody = isPrism && !isPyramid;
      label = `Projiciranje pravilne ${nSides}-strane ${isPrismBody ? 'prizme' : 'piramide'} (osa SV)`;
      return {
        type,
        label,
        nSides,
        isPrismBody,
        origin,
        points: triples,
        rawText
      };
    }

    if (isTetra && hasLineP) {
      type = 'tetrahedron_edge_line';
      label = 'Projiciranje tetraedra ABCD (brid na pravcu p(M,N), vrh A na F)';
      return {
        type,
        label,
        origin,
        points: triples,
        rawText
      };
    }

    if (isCube && hasLineP && !triples.E) {
      type = 'cube_edge_line';
      label = 'Projiciranje kocke (brid na pravcu p(M,N), vrh A)';
      return {
        type,
        label,
        origin,
        points: triples,
        rawText
      };
    }

    if (triples.E && (isCube || isPyramid || isPrism || isTetra)) {
      type = 'solid_in_plane';
      let solid = 'kocka';
      let nSides = 4;
      if (isTetra) { solid = 'tetraedar'; nSides = 3; }
      else if (isPyramid) {
        solid = 'piramida';
        if (/sestero|šestero|sestostr|šestostr/.test(low)) nSides = 6;
        else if (/petero|petostr/.test(low)) nSides = 5;
        else if (/trostr/.test(low)) nSides = 3;
        else nSides = 4;
      } else if (isPrism) {
        solid = 'prizma';
        if (/sestero|šestero|sestostr|šestostr/.test(low)) nSides = 6;
        else if (/petero|petostr/.test(low)) nSides = 5;
        else if (/trostr/.test(low)) nSides = 3;
        else nSides = 4;
      }
      label = `Projiciranje (${solid}${nSides > 4 ? ` ${nSides}-strana` : ''}) u ravnini E`;
      return {
        type,
        label,
        solid,
        nSides,
        origin,
        planeE: { ex: triples.E.x, ey: triples.E.y, ez: triples.E.z },
        points: triples,
        v: v || null,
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
    p.errors = [];
    p.warnings = [];
    p.notes = [];
    try { validate(p); } catch (e) { p.errors.push(e.message); }
    return p;
  }

  return { parse, detectSides };
})();
