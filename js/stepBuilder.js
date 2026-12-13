/* ==========================================================================
   stepBuilder.js — STROGI ENGINE: 1 KORAK = 1 LINIJA / 1 LUK / 1 TAČKA
   Nikada ne dodaje više linija u jednom koraku. Automatski računa tačne
   dimenzije na A3 papiru (dužina u mm, poluprečnik šestara, ugao, koordinate).
   ========================================================================== */

window.KGStepBuilder = (function () {
  const G = window.KGGeom;

  function create(monge) {
    const steps = [];

    function paperCoordsStr(p) {
      const bl = monge.toPaperBL(p);
      return `X=${G.fmt(bl.x)} mm, Y=${G.fmt(bl.y)} mm`;
    }

    function addPoint(phase, title, desc, pt, label, style = 'point') {
      const bl = monge.toPaperBL(pt);
      steps.push({
        index: steps.length + 1,
        kind: 'point',
        kindLabel: 'TAČKA',
        phase,
        title,
        desc,
        prim: { type: 'point', x: pt.x, y: pt.y, label: label || '', style },
        metrics: [
          { label: 'Od lijevog ruba A3', val: `${G.fmt(bl.x)} mm` },
          { label: 'Od donjeg ruba A3', val: `${G.fmt(bl.y)} mm` }
        ]
      });
    }

    function addLine(phase, title, desc, a, b, style = 'construction', label = '') {
      const length = G.dist2(a, b);
      // Angle relative to horizontal right (counter-clockwise in paper coords where +y is up)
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
        prim: { type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, label },
        metrics: [
          { label: 'Dužina na papiru', val: `${G.fmt(length)} mm` },
          { label: 'Ugao linije', val: `${G.fmt(ang)}°` },
          { label: 'Početak (A3)', val: paperCoordsStr(a) },
          { label: 'Kraj (A3)', val: paperCoordsStr(b) }
        ]
      });
    }

    function addArc(phase, title, desc, center, radius, startPt, endPt, style = 'arc', label = '') {
      const a1 = Math.atan2(startPt.y - center.y, startPt.x - center.x);
      const a2 = Math.atan2(endPt.y - center.y, endPt.x - center.x);
      // Pick shorter arc direction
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

    function addCircle(phase, title, desc, center, radius, style = 'circle', label = '') {
      steps.push({
        index: steps.length + 1,
        kind: 'circle',
        kindLabel: 'KRUŽNICA',
        phase,
        title,
        desc,
        prim: { type: 'circle', cx: center.x, cy: center.y, r: radius, style, label },
        metrics: [
          { label: 'Poluprečnik (r)', val: `${G.fmt(radius)} mm` },
          { label: 'Prečnik (d)', val: `${G.fmt(radius * 2)} mm` },
          { label: 'Centar (A3)', val: paperCoordsStr(center) }
        ]
      });
    }

    function addEllipse(phase, title, desc, center, rx, ry, rotDeg, style = 'visible', label = '') {
      steps.push({
        index: steps.length + 1,
        kind: 'ellipse',
        kindLabel: 'ELIPSA',
        phase,
        title,
        desc,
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
        `Od donjeg ruba A3 papira odmjeri ${G.fmt(monge.oy)} mm i povuci horizontalnu osu x (F' / H'').`,
        { x: x1, y: monge.y0 },
        { x: x2, y: monge.y0 },
        'axis',
        "x (H''/F')"
      );
      addLine(
        'Ose projekcije',
        'Povuci vertikalnu osu y/z kroz ishodište O',
        `Od lijevog ruba A3 papira odmjeri ${G.fmt(monge.ox)} mm i povuci vertikalnu osu (P' / P''-F''').`,
        { x: monge.x0, y: y1 },
        { x: monge.x0, y: y2 },
        'axis',
        "P''"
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

    // Helper: plot a 3D point in 1st & 2nd projection (strictly 1 line/point per step!)
    function addMongePoint(phase, name, pt3, showOrdinals = true) {
      const pX = monge.X(pt3.x);
      const pH = monge.H(pt3);
      const pF = monge.F(pt3);
      if (showOrdinals && Math.abs(pt3.y) > 0.2) {
        addLine(
          phase,
          `Povuci ordinatu za ${name}' (y = ${G.fmt(pt3.y)} mm)`,
          `Na x = ${G.fmt(pt3.x)} mm od O povuci tanku okomicu dužine ${G.fmt(Math.abs(pt3.y))} mm ${pt3.y >= 0 ? 'prema dole' : 'prema gore'} za prvu projekciju ${name}'.`,
          pX, pH, 'construction'
        );
      }
      addPoint(
        phase,
        `Označi tačku ${name}'`,
        `Prva projekcija tačke ${name}: x = ${G.fmt(pt3.x)} mm, y = ${G.fmt(pt3.y)} mm.`,
        pH, `${name}'`, 'point'
      );
      if (showOrdinals && Math.abs(pt3.z) > 0.2) {
        addLine(
          phase,
          `Povuci ordinatu za ${name}'' (z = ${G.fmt(pt3.z)} mm)`,
          `Na x = ${G.fmt(pt3.x)} mm od O povuci tanku okomicu dužine ${G.fmt(Math.abs(pt3.z))} mm ${pt3.z >= 0 ? 'prema gore' : 'prema dole'} za drugu projekciju ${name}''.`,
          pX, pF, 'construction'
        );
      }
      addPoint(
        phase,
        `Označi tačku ${name}''`,
        `Druga projekcija tačke ${name}: x = ${G.fmt(pt3.x)} mm, z = ${G.fmt(pt3.z)} mm.`,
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
