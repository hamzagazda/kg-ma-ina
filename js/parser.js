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

  function parse(rawText) {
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

    if (hasRot) {
      type = 'rotation_frontala';
      const solid = isPrism ? 'prizma' : (isCube ? 'kocka' : 'piramida');
      label = `Rotacija (${solid}) oko frontale f`;
      return {
        type,
        label,
        solid,
        origin,
        points: triples,
        rotAngle: angles.rotAngle !== undefined ? angles.rotAngle : -135,
        axisAngle: angles.axisAngle !== undefined ? angles.axisAngle : -60,
        rawText
      };
    }

    if (hasTransf) {
      type = 'double_transformation';
      let solid = 'heksaedar';
      if (isZarub) solid = 'zarubljena_piramida';
      else if (isOkta) solid = 'oktaedar';
      else if (isPyramid) solid = 'piramida';
      else if (isPrism) solid = 'prizma';

      const byPlanes = Boolean(triples.M && triples.N && triples.P);
      label = `Dvije transformacije (${solid.replace('_', ' ')})`;
      return {
        type,
        label,
        solid,
        mode: byPlanes ? 'planes_MNP' : 'direction_s',
        origin,
        points: triples,
        xs2: angles.xs2 !== undefined ? angles.xs2 : 60,
        xs2Neg: Boolean(angles.xs2Neg),
        xs1: angles.xs1 !== undefined ? angles.xs1 : 60,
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

  return { parse };
})();
