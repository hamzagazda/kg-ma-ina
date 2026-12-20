/* ==========================================================================
   stepBuilder.js — STROGI ENGINE: 1 KORAK = 1 LINIJA / 1 LUK / 1 TAČKA
   Nikada ne dodaje više linija u jednom koraku. Automatski računa tačne
   dimenzije na A3 papiru i čuva grafičke vodiče (guide):
     - measure: { a, b, label, tool: 'compass' | 'ruler', to? } -> odakle uzimaš dužinu!
     - parallel: { a, b, label } -> sa čime povlačiš paralelno!
     - perp: { at, a, b, label } -> na šta stavljaš ugao 90°!
     - tool: 'compass' | 'ruler' | 'setsquare'
   ========================================================================== */

window.KGStepBuilder = (function () {
  const G = window.KGGeom;

  function create(monge) {
    const steps = [];

    function paperCoordsStr(p) {
      const bl = monge.toPaperBL(p);
      return `X=${G.fmt(bl.x)} mm, Y=${G.fmt(bl.y)} mm`;
    }

    function addPoint(phase, title, desc, pt, label, style = 'point', guide = null) {
      const bl = monge.toPaperBL(pt);
      steps.push({
        index: steps.length + 1,
        kind: 'point',
        kindLabel: 'TAČKA',
        phase,
        title,
        desc,
        guide: guide || null,
        prim: { type: 'point', x: pt.x, y: pt.y, label: label || '', style },
        metrics: [
          { label: 'Od lijevog ruba A3', val: `${G.fmt(bl.x)} mm` },
          { label: 'Od donjeg ruba A3', val: `${G.fmt(bl.y)} mm` }
        ]
      });
    }

    function addLine(phase, title, desc, a, b, style = 'construction', label = '', guide = null) {
      const length = G.dist2(a, b);
      const dx = b.x - a.x;
      const dy = -(b.y - a.y);
      let ang = G.rad2deg(Math.atan2(dy, dx));
      if (ang < -180) ang += 360;
      steps.push({
        index: steps.length + 1,
        kind: 'line',
        kindLabel: style === 'visible' ? 'BRID' : (style === 'hidden' ? 'NEVIDLJ.' : (style === 'axis' || style === 'trace' ? 'OSA/TRAG' : 'LINIJA')),
        phase,
        title,
        desc,
        guide: guide || null,
        prim: { type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, label },
        metrics: [
          { label: 'Dužina na papiru', val: `${G.fmt(length)} mm` },
          { label: 'Ugao linije', val: `${G.fmt(ang)}°` },
          { label: 'Početak (A3)', val: paperCoordsStr(a) },
          { label: 'Kraj (A3)', val: paperCoordsStr(b) }
        ]
      });
    }

    function addArc(phase, title, desc, center, radius, startPt, endPt, style = 'arc', label = '', guide = null) {
      const a1 = Math.atan2(startPt.y - center.y, startPt.x - center.x);
      const a2 = Math.atan2(endPt.y - center.y, endPt.x - center.x);
      let diff = a2 - a1;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      const sweep = diff >= 0 ? 1 : 0;
      const largeArc = Math.abs(diff) > Math.PI ? 1 : 0;

      steps.push({
        index: steps.length + 1,
        kind: 'arc',
        kindLabel: 'ŠESTAR',
        phase,
        title,
        desc,
        guide: Object.assign({ tool: 'compass' }, guide || {}),
        prim: {
          type: 'arc',
          cx: center.x, cy: center.y, r: radius,
          x1: startPt.x, y1: startPt.y,
          x2: endPt.x, y2: endPt.y,
          largeArc, sweep, style, label
        },
        metrics: [
          { label: 'Otvor šestara (r)', val: `${G.fmt(radius)} mm` },
          { label: 'Ugao luka', val: `${G.fmt(Math.abs(G.rad2deg(diff)))}°` },
          { label: 'Igla šestara (A3)', val: paperCoordsStr(center) },
          { label: 'Ciljna tačka (A3)', val: paperCoordsStr(endPt) }
        ]
      });
    }

    function addCircle(phase, title, desc, center, radius, style = 'circle', label = '', guide = null) {
      steps.push({
        index: steps.length + 1,
        kind: 'circle',
        kindLabel: 'KRUŽNICA',
        phase,
        title,
        desc,
        guide: Object.assign({ tool: 'compass' }, guide || {}),
        prim: { type: 'circle', cx: center.x, cy: center.y, r: radius, style, label },
        metrics: [
          { label: 'Poluprečnik (r)', val: `${G.fmt(radius)} mm` },
          { label: 'Prečnik (d)', val: `${G.fmt(radius * 2)} mm` },
          { label: 'Centar (A3)', val: paperCoordsStr(center) }
        ]
      });
    }

    function addEllipse(phase, title, desc, center, rx, ry, rotDeg, style = 'visible', label = '', guide = null) {
      steps.push({
        index: steps.length + 1,
        kind: 'ellipse',
        kindLabel: 'ELIPSA',
        phase,
        title,
        desc,
        guide: guide || null,
        prim: { type: 'ellipse', cx: center.x, cy: center.y, rx, ry, rotDeg, style, label },
        metrics: [
          { label: 'Velika poluosa (a)', val: `${G.fmt(Math.max(rx, ry))} mm` },
          { label: 'Mala poluosa (b)', val: `${G.fmt(Math.min(rx, ry))} mm` },
          { label: 'Centar (A3)', val: paperCoordsStr(center) },
          { label: 'Nagib ose', val: `${G.fmt(-rotDeg)}°` }
        ]
      });
    }

    function addPath(phase, title, desc, pts, style = 'visible', label = '', guide = null, closed = false) {
      const clean = (pts || []).filter(p => p && isFinite(p.x) && isFinite(p.y));
      if (clean.length < 2) return;
      let totalLen = 0;
      for (let i = 1; i < clean.length; i++) totalLen += G.dist2(clean[i - 1], clean[i]);
      if (closed && clean.length > 2) totalLen += G.dist2(clean[clean.length - 1], clean[0]);
      steps.push({
        index: steps.length + 1,
        kind: 'path',
        kindLabel: style === 'hidden' ? 'NEVIDLJ.' : (style === 'visible' ? 'KRIVULJA' : 'LINIJA'),
        phase,
        title,
        desc,
        guide: guide || null,
        prim: { type: 'path', pts: clean.map(p => ({ x: p.x, y: p.y })), closed: Boolean(closed), style, label },
        metrics: [
          { label: 'Dužina krivulje', val: `${G.fmt(totalLen)} mm` },
          { label: 'Tačaka na krivulji', val: `${clean.length}` },
          { label: 'Početak (A3)', val: paperCoordsStr(clean[0]) },
          { label: 'Kraj (A3)', val: paperCoordsStr(clean[clean.length - 1]) }
        ]
      });
    }

    // Explicit A3 origin setup: measure ox from left edge of A3 and oy from bottom edge of A3!
    function addOriginMeasurement(phaseName) {
      const ph = phaseName || 'Postavljanje ishodišta O na A3';
      // Measure ox along top margin (y = 11 mm from top) so it never overlaps the 55.25 mm bottom-right zaglavlje!
      const xEdgeStart = { x: 0, y: 11 };
      const xEdgeEnd = { x: monge.x0, y: 11 };
      const yEdgeStart = { x: 12, y: G.A3_H };
      const yEdgeEnd = { x: 12, y: monge.y0 };

      steps.push({
        index: steps.length + 1,
        kind: 'line',
        kindLabel: 'ISHODIŠTE',
        phase: ph,
        title: `Odmjeri ox = ${G.fmt(monge.ox)} mm od lijevog ruba A3`,
        desc: `Prisloni lenjir uz donji dio lijevog ruba A3 hamer papira (X = 0 mm) i odmjeri tačno ${G.fmt(monge.ox)} mm udesno — tu prolazi vertikalna osa ishodišta O.`,
        ignoreInBBox: true,
        guide: {
          tool: 'ruler',
          measure: { a: xEdgeStart, b: xEdgeEnd, label: `ODMJERI ox=${G.fmt(monge.ox)} mm`, tool: 'ruler' }
        },
        prim: { type: 'line', x1: xEdgeStart.x, y1: xEdgeStart.y, x2: xEdgeEnd.x, y2: xEdgeEnd.y, style: 'construction', label: `ox=${G.fmt(monge.ox)}` },
        metrics: [
          { label: 'Od lijevog ruba A3 (ox)', val: `${G.fmt(monge.ox)} mm` },
          { label: 'Format papira', val: 'A3 (420 × 297 mm)' }
        ]
      });

      steps.push({
        index: steps.length + 1,
        kind: 'line',
        kindLabel: 'ISHODIŠTE',
        phase: ph,
        title: `Odmjeri oy = ${G.fmt(monge.oy)} mm od donjeg ruba A3`,
        desc: `Prisloni lenjir uz lijevi rub A3 hamer papira od donjeg ruba (Y = 0 mm) i odmjeri tačno ${G.fmt(monge.oy)} mm prema gore — tu prolazi horizontalna osa x.`,
        ignoreInBBox: true,
        guide: {
          tool: 'ruler',
          measure: { a: yEdgeStart, b: yEdgeEnd, label: `ODMJERI oy=${G.fmt(monge.oy)} mm`, tool: 'ruler' }
        },
        prim: { type: 'line', x1: yEdgeStart.x, y1: yEdgeStart.y, x2: yEdgeEnd.x, y2: yEdgeEnd.y, style: 'construction', label: `oy=${G.fmt(monge.oy)}` },
        metrics: [
          { label: 'Od donjeg ruba A3 (oy)', val: `${G.fmt(monge.oy)} mm` },
          { label: 'Format papira', val: 'A3 (420 × 297 mm)' }
        ]
      });
    }

    // Standard Monge axes — strictly 1 line per step, starting with A3 origin setup!
    function addMongeAxes(spanLeft = 110, spanRight = 130, spanUp = 115, spanDown = 115) {
      const ph = 'Postavljanje ishodišta O na A3';
      addOriginMeasurement(ph);

      const x1 = Math.max(12, monge.x0 - spanLeft);
      const x2 = Math.min(G.A3_W - 12, monge.x0 + spanRight);
      const y1 = Math.max(12, monge.y0 - spanUp);
      const y2 = Math.min(G.A3_H - 12, monge.y0 + spanDown);

      addLine(
        ph,
        `Povuci osu x (H''/F') na visini oy = ${G.fmt(monge.oy)} mm`,
        `Postavi trokut pod 90° na lijevi rub papira u tački oy = ${G.fmt(monge.oy)} mm i povuci horizontalnu osu x (granica H i F).`,
        { x: x1, y: monge.y0 },
        { x: x2, y: monge.y0 },
        'axis',
        "x (H''/F')",
        { tool: 'setsquare', perp: { at: { x: 12, y: monge.y0 }, a: { x: 12, y: G.A3_H }, b: { x: 12, y: 12 }, label: '⊥ rub A3' } }
      );
      steps[steps.length - 1].isMongeAxis = 'x';
      addLine(
        ph,
        `Povuci vertikalnu osu P''/P' na ox = ${G.fmt(monge.ox)} mm`,
        `Postavi trokut pod 90° na x-osu na udaljenosti ox = ${G.fmt(monge.ox)} mm od lijevog ruba i povuci vertikalnu osu y/z.`,
        { x: monge.x0, y: y1 },
        { x: monge.x0, y: y2 },
        'axis',
        "P''",
        {
          tool: 'setsquare',
          perp: { at: { x: monge.x0, y: monge.y0 }, a: { x: x1, y: monge.y0 }, b: { x: x2, y: monge.y0 }, label: '⊥ x-osa' }
        }
      );
      steps[steps.length - 1].isMongeAxis = 'y';
      addPoint(
        ph,
        `Označi ishodište O(${G.fmt(monge.ox)}, ${G.fmt(monge.oy)})`,
        `Presjek osa je ishodište O(${G.fmt(monge.ox)}, ${G.fmt(monge.oy)}) mm od lijevog i donjeg ruba A3 lista.`,
        { x: monge.x0, y: monge.y0 },
        'O',
        'origin'
      );
    }

    // Planar origin setup for Grafički I (basic geometric constructions)
    function addPlanarOrigin(label = 'O') {
      const ph = 'Postavljanje ishodišta O na A3';
      addOriginMeasurement(ph);
      addPoint(
        ph,
        `Označi polaznu tačku ${label}(${G.fmt(monge.ox)}, ${G.fmt(monge.oy)})`,
        `Na presjeku mjera ox = ${G.fmt(monge.ox)} mm od lijevog ruba i oy = ${G.fmt(monge.oy)} mm od donjeg ruba označi tačku ${label}.`,
        { x: monge.x0, y: monge.y0 },
        label,
        'origin'
      );
    }

    // Oblique projection axes (kosa projekcija: +x desno, +z gore, +y dole-lijevo pod uglom -xy)
    function addObliqueAxes(spanX = 75, spanY = 75, spanZ = 75, angleDeg = 45, yScale = 1, firstOctantOnly = false) {
      const ph = 'Postavljanje ishodišta O i osa kose projekcije';
      addOriginMeasurement(ph);
      const rad = G.deg2rad(angleDeg);
      const uY = { x: -Math.cos(rad) * yScale, y: Math.sin(rad) * yScale };
      const O = { x: monge.x0, y: monge.y0 };
      const negX = firstOctantOnly ? 10 : spanX;
      const negY = firstOctantOnly ? 10 : spanY;
      const negZ = firstOctantOnly ? 10 : spanZ;

      addLine(ph, `Povuci osu x (horizontalno kroz oy = ${G.fmt(monge.oy)} mm)`, `Kroz visinu oy = ${G.fmt(monge.oy)} mm povuci horizontalnu osu x (+x desno${firstOctantOnly ? '' : ', −x lijevo'}).`, { x: O.x - negX, y: O.y }, { x: O.x + spanX, y: O.y }, 'axis', 'x', { tool: 'ruler' });
      addLine(ph, `Povuci osu z (okomito na x u ox = ${G.fmt(monge.ox)} mm)`, `Trokutom pod 90° na osu x kroz ox = ${G.fmt(monge.ox)} mm povuci vertikalnu osu z (+z gore${firstOctantOnly ? '' : ', −z dole'}).`, { x: O.x, y: O.y + negZ }, { x: O.x, y: O.y - spanZ }, 'axis', 'z', {
        tool: 'setsquare', perp: { at: O, a: { x: O.x - negX, y: O.y }, b: { x: O.x + spanX, y: O.y }, label: '⊥ x' }
      });
      const yPosEnd = { x: O.x + uY.x * spanY, y: O.y + uY.y * spanY };
      const yNegEnd = { x: O.x - uY.x * negY, y: O.y - uY.y * negY };
      addLine(ph, `Povuci kosu osu y pod uglom −xy = ${angleDeg}°${yScale !== 1 ? ` (skraćenje ${yScale})` : ' (bez skraćenja)'}`, `Postavi trokut/uglomjer na ${angleDeg}° ispod −x ose kroz O i povuci osu y (+y dole-lijevo${firstOctantOnly ? '' : ', −y gore-desno'}).`, yNegEnd, yPosEnd, 'axis', 'y', { tool: 'ruler' });
      addPoint(ph, `Označi ishodište O(${G.fmt(monge.ox)}, ${G.fmt(monge.oy)})`, `Presjek osa x, y, z je ishodište O kose projekcije.`, O, 'O', 'origin');

      return {
        O,
        uY,
        project(pt) {
          return {
            x: O.x + pt.x + pt.y * uY.x,
            y: O.y - pt.z + pt.y * uY.y
          };
        }
      };
    }

    // Plot a 3D point in 1st & 2nd projection (strictly 1 line/point per step, with visual ruler/perp guides!)
    function addMongePoint(phase, name, pt3, showOrdinals = true) {
      const pX = monge.X(pt3.x);
      const pH = monge.H(pt3);
      const pF = monge.F(pt3);
      const xAxisA = { x: monge.x0 - 60, y: monge.y0 };
      const xAxisB = { x: monge.x0 + 60, y: monge.y0 };

      if (showOrdinals && Math.abs(pt3.y) > 0.2) {
        addLine(
          phase,
          `Povuci ordinatu za ${name}' (y = ${G.fmt(pt3.y)} mm)`,
          `Na x = ${G.fmt(pt3.x)} mm od O postavi trokut pod 90° na x-osu i odmjeri lenjirom ${G.fmt(Math.abs(pt3.y))} mm ${pt3.y >= 0 ? 'prema dole' : 'prema gore'} za ${name}'.`,
          pX, pH, 'construction', '',
          { tool: 'setsquare', perp: { at: pX, a: xAxisA, b: xAxisB, label: '⊥ x' } }
        );
      }
      addPoint(
        phase,
        `Označi tačku ${name}'`,
        `Prva projekcija tačke ${name}: x = ${G.fmt(pt3.x)} mm od O, y = ${G.fmt(pt3.y)} mm od x-ose.`,
        pH, `${name}'`, 'point'
      );
      if (showOrdinals && Math.abs(pt3.z) > 0.2) {
        addLine(
          phase,
          `Povuci ordinatu za ${name}'' (z = ${G.fmt(pt3.z)} mm)`,
          `Na istoj vertikali x = ${G.fmt(pt3.x)} mm odmjeri lenjirom ${G.fmt(Math.abs(pt3.z))} mm ${pt3.z >= 0 ? 'prema gore' : 'prema dole'} za ${name}''.`,
          pX, pF, 'construction', '',
          { tool: 'setsquare', perp: { at: pX, a: xAxisA, b: xAxisB, label: '⊥ x' } }
        );
      }
      addPoint(
        phase,
        `Označi tačku ${name}''`,
        `Druga projekcija tačke ${name}: x = ${G.fmt(pt3.x)} mm od O, z = ${G.fmt(pt3.z)} mm od x-ose.`,
        pF, `${name}''`, 'point'
      );
    }

    return {
      steps,
      addPoint,
      addLine,
      addArc,
      addCircle,
      addEllipse,
      addPath,
      addOriginMeasurement,
      addMongeAxes,
      addPlanarOrigin,
      addObliqueAxes,
      addMongePoint
    };
  }

  // Exact SVG-mm bounding box of any primitive (samples actual arc sweep instead of full circle!)
  function expandBBoxByPrim(bb, p) {
    if (!p) return;
    const add = (x, y) => {
      if (!isFinite(x) || !isFinite(y)) return;
      if (x < bb.minX) bb.minX = x;
      if (x > bb.maxX) bb.maxX = x;
      if (y < bb.minY) bb.minY = y;
      if (y > bb.maxY) bb.maxY = y;
    };
    if (p.type === 'circle') {
      add(p.cx - p.r, p.cy - p.r);
      add(p.cx + p.r, p.cy + p.r);
    } else if (p.type === 'ellipse') {
      const th = G.deg2rad(p.rotDeg || 0);
      const c = Math.cos(th), s = Math.sin(th);
      const hx = Math.hypot(p.rx * c, p.ry * s);
      const hy = Math.hypot(p.rx * s, p.ry * c);
      add(p.cx - hx, p.cy - hy);
      add(p.cx + hx, p.cy + hy);
    } else if (p.type === 'arc') {
      add(p.x1, p.y1);
      add(p.x2, p.y2);
      if (isFinite(p.cx) && isFinite(p.cy) && isFinite(p.r)) {
        const a1 = Math.atan2(p.y1 - p.cy, p.x1 - p.cx);
        const a2 = Math.atan2(p.y2 - p.cy, p.x2 - p.cx);
        let diff = a2 - a1;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;
        if (p.sweep === 1 && diff < 0) diff += 2 * Math.PI;
        if (p.sweep === 0 && diff > 0) diff -= 2 * Math.PI;
        for (let k = 1; k < 12; k++) {
          const a = a1 + diff * (k / 12);
          add(p.cx + p.r * Math.cos(a), p.cy + p.r * Math.sin(a));
        }
      }
    } else if (p.type === 'path' && Array.isArray(p.pts)) {
      p.pts.forEach(pt => add(pt.x, pt.y));
    } else if (p.x1 !== undefined) {
      add(p.x1, p.y1);
      add(p.x2, p.y2);
    } else if (p.x !== undefined) {
      add(p.x, p.y);
    }
  }

  function computeStepsBBox(steps, skipAxes = false) {
    const bb = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    (steps || []).forEach(st => {
      if (st.ignoreInBBox) return;
      if (skipAxes && st.isMongeAxis) return;
      expandBBoxByPrim(bb, st.prim);
    });
    return bb;
  }

  // Trim oversized Monge x / P axes so they tightly frame the actual drawing (+ pad mm)
  function trimAxesToContent(sol, pad = 6) {
    if (!sol || !sol.steps || !sol.monge) return sol;
    const hasMongeAxes = sol.steps.some(st => st.isMongeAxis);
    if (!hasMongeAxes) return sol;
    const bb = computeStepsBBox(sol.steps, true);
    if (!isFinite(bb.minX)) return sol;
    const x0 = sol.monge.x0, y0 = sol.monge.y0;
    const x1 = Math.max(20, Math.min(bb.minX - pad, x0 - 10));
    const x2 = Math.min(G.A3_W - 5, Math.max(bb.maxX + pad, x0 + 10));
    const y1 = Math.max(5, Math.min(bb.minY - pad, y0 - 10));
    const y2 = Math.min(G.A3_H - 5, Math.max(bb.maxY + pad, y0 + 10));

    sol.steps.forEach(st => {
      if (st.isMongeAxis === 'x' && st.prim && st.prim.type === 'line') {
        st.prim.x1 = x1;
        st.prim.x2 = x2;
        if (st.metrics && st.metrics[0]) {
          st.metrics[0].val = `${G.fmt(Math.abs(x2 - x1))} mm`;
        }
      } else if (st.isMongeAxis === 'y' && st.prim && st.prim.type === 'line') {
        st.prim.y1 = y1;
        st.prim.y2 = y2;
        if (st.metrics && st.metrics[0]) {
          st.metrics[0].val = `${G.fmt(Math.abs(y2 - y1))} mm`;
        }
        if (st.guide && st.guide.perp) {
          st.guide.perp.a = { x: x1, y: y0 };
          st.guide.perp.b = { x: x2, y: y0 };
        }
      }
    });
    return sol;
  }

  return { create, expandBBoxByPrim, computeStepsBBox, trimAxesToContent };
})();
