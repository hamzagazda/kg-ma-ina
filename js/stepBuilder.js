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

    // Standard Monge axes — strictly 1 line per step!
    function addMongeAxes(spanLeft = 110, spanRight = 130, spanUp = 115, spanDown = 115) {
      const x1 = Math.max(12, monge.x0 - spanLeft);
      const x2 = Math.min(G.A3_W - 12, monge.x0 + spanRight);
      const y1 = Math.max(12, monge.y0 - spanUp);
      const y2 = Math.min(G.A3_H - 12, monge.y0 + spanDown);

      addLine(
        'Ose projekcije',
        'Povuci osu x (granica H / F)',
        `Od donjeg ruba A3 papira odmjeri lenjirom ${G.fmt(monge.oy)} mm i povuci horizontalnu osu x (F' / H'').`,
        { x: x1, y: monge.y0 },
        { x: x2, y: monge.y0 },
        'axis',
        "x (H''/F')",
        { tool: 'ruler' }
      );
      addLine(
        'Ose projekcije',
        'Povuci vertikalnu osu y/z kroz ishodište O',
        `Od lijevog ruba A3 papira odmjeri ${G.fmt(monge.ox)} mm i trokutom pod 90° na x-osu povuci vertikalnu osu.`,
        { x: monge.x0, y: y1 },
        { x: monge.x0, y: y2 },
        'axis',
        "P''",
        {
          tool: 'setsquare',
          perp: { at: { x: monge.x0, y: monge.y0 }, a: { x: x1, y: monge.y0 }, b: { x: x2, y: monge.y0 }, label: '⊥ x-osa' }
        }
      );
      addPoint(
        'Ose projekcije',
        'Označi ishodište O',
        `Presjek osa je ishodište O(${G.fmt(monge.ox)}, ${G.fmt(monge.oy)}) mm na A3 listu.`,
        { x: monge.x0, y: monge.y0 },
        'O',
        'origin'
      );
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
      addMongeAxes,
      addMongePoint
    };
  }

  return { create };
})();
