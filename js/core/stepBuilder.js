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

    function addPoint(phase, title, desc, pt, label, style = 'point', guide = null) {
      steps.push({
        index: steps.length + 1,
        kind: 'point',
        kindLabel: 'TAČKA',
        phase,
        title,
        desc,
        guide: guide || null,
        prim: { type: 'point', x: pt.x, y: pt.y, label: label || '', style }
      });
    }

    function addLine(phase, title, desc, a, b, style = 'construction', label = '', guide = null) {
      steps.push({
        index: steps.length + 1,
        kind: 'line',
        kindLabel: style === 'visible' ? 'BRID' : (style === 'hidden' ? 'NEVIDLJ.' : (style === 'axis' || style === 'trace' ? 'OSA/TRAG' : 'LINIJA')),
        phase,
        title,
        desc,
        guide: guide || null,
        prim: { type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, label }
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
        }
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
        prim: { type: 'circle', cx: center.x, cy: center.y, r: radius, style, label }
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
        prim: { type: 'ellipse', cx: center.x, cy: center.y, rx, ry, rotDeg, style, label }
      });
    }

    function addPath(phase, title, desc, pts, style = 'visible', label = '', guide = null, closed = false) {
      const clean = (pts || []).filter(p => p && isFinite(p.x) && isFinite(p.y));
      if (clean.length < 2) return;
      steps.push({
        index: steps.length + 1,
        kind: 'path',
        kindLabel: style === 'hidden' ? 'NEVIDLJ.' : (style === 'visible' ? 'KRIVULJA' : 'LINIJA'),
        phase,
        title,
        desc,
        guide: guide || null,
        prim: { type: 'path', pts: clean.map(p => ({ x: p.x, y: p.y })), closed: Boolean(closed), style, label }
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
        desc: `Pri vrhu lista stavi nulu lenjira na lijevi rub A3 hamer papira (X = 0 mm) i odmjeri tačno ${G.fmt(monge.ox)} mm udesno — tu prolazi vertikalna osa ishodišta O.`,
        ignoreInBBox: true,
        guide: {
          tool: 'ruler',
          measure: { a: xEdgeStart, b: xEdgeEnd, label: `ODMJERI ox=${G.fmt(monge.ox)} mm`, tool: 'ruler' }
        },
        prim: { type: 'line', x1: xEdgeStart.x, y1: xEdgeStart.y, x2: xEdgeEnd.x, y2: xEdgeEnd.y, style: 'construction', label: `ox=${G.fmt(monge.ox)}` }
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
        prim: { type: 'line', x1: yEdgeStart.x, y1: yEdgeStart.y, x2: yEdgeEnd.x, y2: yEdgeEnd.y, style: 'construction', label: `oy=${G.fmt(monge.oy)}` }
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
        { tool: 'setsquare', paper: 'oy' }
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
        { tool: 'setsquare', paper: 'ox' }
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
        'origin',
        { tool: 'ruler', paper: 'both' }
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

      addLine(ph, `Povuci osu x`, `Horizontalno, na visini oy = ${G.fmt(monge.oy)} mm od donjeg ruba (+x desno).`, { x: O.x - negX, y: O.y }, { x: O.x + spanX, y: O.y }, 'axis', 'x', { tool: 'setsquare', paper: 'oy' });
      addLine(ph, `Povuci osu z`, `Vertikalno, na ox = ${G.fmt(monge.ox)} mm od lijevog ruba (+z gore).`, { x: O.x, y: O.y + negZ }, { x: O.x, y: O.y - spanZ }, 'axis', 'z', { tool: 'setsquare', paper: 'ox' });
      addPoint(ph, `Označi ishodište O(${G.fmt(monge.ox)}, ${G.fmt(monge.oy)})`, `Presjek osa x i z.`, O, 'O', 'origin');
      const yPosEnd = { x: O.x + uY.x * spanY, y: O.y + uY.y * spanY };
      const yNegEnd = { x: O.x - uY.x * negY, y: O.y - uY.y * negY };
      addLine(ph, `Kroz O povuci osu y pod ${angleDeg}° prema osi x`, `Zadani ugao −xy = ${angleDeg}°: +y ide dole lijevo.${yScale !== 1 ? ` Dužine po y se skraćuju: ${yScale} · y.` : ''}`, yNegEnd, yPosEnd, 'axis', 'y',
        { tool: 'setsquare', from: O, angle: { deg: angleDeg, name: `zadano: −xy = ${angleDeg}°`, a: O, b: { x: O.x + spanX, y: O.y } } });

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

    // Odmjeri x od O po osi x. Ako je to mjesto već označeno, ne crta se drugi put.
    function addXTick(phase, name, x) {
      const at = monge.X(x);
      const done = steps.some(st => st.prim.type === 'point' && G.dist2(st.prim, at) < 2e-3);
      if (done) return at;
      addPoint(
        phase,
        `Odmjeri x(${name}) = ${G.fmt(x)} mm od O`,
        `Prisloni lenjir uz osu x sa nulom u O i odmjeri ${G.fmt(Math.abs(x))} mm ${x >= 0 ? 'udesno' : 'ulijevo'}. Na toj vertikali leže ${name}' i ${name}''.`,
        at, '', 'tick',
        { tool: 'ruler', measure: { given: `x(${name})`, destA: monge.X(0), destB: at } }
      );
      steps[steps.length - 1].name = `x(${name})`;
      return at;
    }

    const labelsAt = label => steps.filter(st => st.prim.type === 'point' && st.prim.label === label);
    const isMarked = (pt, label) => labelsAt(label).some(st => G.dist2(st.prim, pt) < 2e-3);
    const nameAt = pt => {
      const st = steps.find(q => q.prim.type === 'point' && q.prim.label && G.dist2(q.prim, pt) < 2e-3);
      return st ? st.prim.label : '';
    };
    // Oznaka koja još nije potrošena: So, So₂, So₃ … (ista oznaka na dva mjesta je protivrječnost)
    function freeName(base, mark = '') {
      const sub = i => String(i).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
      const taken = n => labelsAt(n + mark).length || (mark && (labelsAt(`${n}'`).length || labelsAt(`${n}''`).length));
      let name = base;
      for (let i = 2; taken(name); i++) name = base + sub(i);
      return name;
    }

    // Zadana tačka: x od O, pa y prema dole i z prema gore od ose x.
    // only = 'H' ili 'F' crta samo tu projekciju (druga se nalazi konstrukcijom).
    function addMongePoint(phase, name, pt3, only) {
      const pX = addXTick(phase, name, pt3.x);
      const xAxis = { a: { x: monge.x0 - 60, y: monge.y0 }, b: { x: monge.x0 + 60, y: monge.y0 }, label: '⊥ x' };
      const project = (axis, mark, target, dir) => {
        const v = pt3[axis];
        if (Math.abs(v) > 0.2) {
          addLine(
            phase,
            `Povuci ordinatu za ${name}${mark} (${axis} = ${G.fmt(v)} mm)`,
            `Od mjesta x(${name}) na osi x, trokutom pod 90°, odmjeri lenjirom ${G.fmt(Math.abs(v))} mm ${dir} → ${name}${mark}.`,
            pX, target, 'construction', '',
            { tool: 'setsquare', perp: Object.assign({ at: pX }, xAxis), measure: { given: `${axis}(${name})`, destA: pX, destB: target } }
          );
        }
        addPoint(phase, `Označi tačku ${name}${mark}`,
          Math.abs(v) > 0.2 ? `Kraj ordinate ${axis}(${name}) = ${G.fmt(v)} mm.` : `${axis}(${name}) = 0, pa ${name}${mark} leži na samoj osi x.`,
          target, `${name}${mark}`, 'point');
      };
      if (only !== 'F') project('y', "'", monge.H(pt3), pt3.y >= 0 ? 'prema dole' : 'prema gore');
      if (only !== 'H') project('z', "''", monge.F(pt3), pt3.z >= 0 ? 'prema gore' : 'prema dole');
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
      addMongePoint,
      addXTick,
      freeName,
      isMarked,
      nameAt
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
      } else if (st.isMongeAxis === 'y' && st.prim && st.prim.type === 'line') {
        st.prim.y1 = y1;
        st.prim.y2 = y2;
      }
    });
    return sol;
  }

  // Brojevi uz korak uvijek dolaze iz primitiva koji se stvarno crta
  function metricsOf(p) {
    const mm = v => `${G.fmt(v)} mm`;
    const at = (x, y) => `X=${mm(x)}, Y=${mm(G.A3_H - y)}`;
    if (p.type === 'point') {
      return [{ label: 'Od lijevog ruba A3', val: mm(p.x) }, { label: 'Od donjeg ruba A3', val: mm(G.A3_H - p.y) }];
    }
    if (p.type === 'line') {
      return [
        { label: 'Dužina na papiru', val: mm(Math.hypot(p.x2 - p.x1, p.y2 - p.y1)) },
        { label: 'Ugao linije', val: `${G.fmt(G.rad2deg(Math.atan2(p.y1 - p.y2, p.x2 - p.x1)))}°` },
        { label: 'Početak (A3)', val: at(p.x1, p.y1) },
        { label: 'Kraj (A3)', val: at(p.x2, p.y2) }
      ];
    }
    if (p.type === 'arc') {
      return [
        { label: 'Otvor šestara (r)', val: mm(p.r) },
        { label: 'Igla šestara (A3)', val: at(p.cx, p.cy) },
        { label: 'Kraj luka (A3)', val: at(p.x2, p.y2) }
      ];
    }
    if (p.type === 'circle') {
      return [{ label: 'Poluprečnik (r)', val: mm(p.r) }, { label: 'Centar (A3)', val: at(p.cx, p.cy) }];
    }
    if (p.type === 'ellipse') {
      return [
        { label: 'Velika poluosa (a)', val: mm(Math.max(p.rx, p.ry)) },
        { label: 'Mala poluosa (b)', val: mm(Math.min(p.rx, p.ry)) },
        { label: 'Centar (A3)', val: at(p.cx, p.cy) },
        { label: 'Nagib ose', val: `${G.fmt(-p.rotDeg)}°` }
      ];
    }
    return [{ label: 'Tačaka na krivulji', val: String(p.pts.length) }];
  }

  return { create, metricsOf, expandBBoxByPrim, computeStepsBBox, trimAxesToContent };
})();
