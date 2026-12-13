/* ==========================================================================
   renderer.js — Interaktivni A3 (420 × 297 mm) SVG renderer
   Prave dimenzije u milimetrima, mreža (5/10 mm), lenjiri, A3 okvir i UNTZ
   zaglavlje, isticanje aktivnog koraka, zum/pan i 1:1 A3 SVG izvoz.
   ========================================================================== */

window.KGRenderer = (function () {
  const G = window.KGGeom;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const k in attrs) {
        if (attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function create(hostEl, callbacks) {
    const cb = callbacks || {};
    const state = {
      steps: [],
      currentStep: 0,
      meta: { title: 'Konstruktivna geometrija', origin: { ox: 180, oy: 150 } },
      opts: { showGrid: true, showBorder: true, dimPrev: false },
      vb: { x: -12, y: -12, w: G.A3_W + 24, h: G.A3_H + 24 },
      dragging: false,
      dragStart: null,
      vbStart: null
    };

    const svg = el('svg', {
      class: 'a3-svg',
      viewBox: `${state.vb.x} ${state.vb.y} ${state.vb.w} ${state.vb.h}`,
      preserveAspectRatio: 'xMidYMid meet'
    });

    // Defs for crisp markers & glow filter
    const defs = el('defs', null, svg);
    const filter = el('filter', { id: 'active-glow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
    el('feDropShadow', { dx: 0, dy: 0, stdDeviation: 0.9, 'flood-color': '#e11d48', 'flood-opacity': 0.45 }, filter);

    // Layer groups (strict z-order)
    const gPaper = el('g', { id: 'layer-paper' }, svg);
    const gGrid = el('g', { id: 'layer-grid' }, svg);
    const gBorder = el('g', { id: 'layer-border' }, svg);
    const gPrev = el('g', { id: 'layer-prev' }, svg);
    const gLabels = el('g', { id: 'layer-labels' }, svg);
    const gActive = el('g', { id: 'layer-active' }, svg);

    hostEl.innerHTML = '';
    hostEl.appendChild(svg);

    function applyViewBox() {
      svg.setAttribute('viewBox', `${state.vb.x.toFixed(2)} ${state.vb.y.toFixed(2)} ${state.vb.w.toFixed(2)} ${state.vb.h.toFixed(2)}`);
      const zoomPct = Math.round(((G.A3_W + 24) / state.vb.w) * 100);
      if (cb.onZoomChange) cb.onZoomChange(zoomPct);
    }

    function drawStaticPaper() {
      gPaper.innerHTML = '';
      // Drop shadow rect + white A3 paper
      el('rect', { x: 2.5, y: 2.5, width: G.A3_W, height: G.A3_H, fill: 'rgba(15,23,42,0.18)', rx: 1 }, gPaper);
      el('rect', { x: 0, y: 0, width: G.A3_W, height: G.A3_H, fill: '#ffffff', stroke: '#94a3b8', 'stroke-width': 0.5 }, gPaper);
    }

    function drawGrid() {
      gGrid.innerHTML = '';
      if (!state.opts.showGrid) return;

      // 5 mm minor lines
      const minorParts = [];
      const majorParts = [];
      for (let x = 5; x < G.A3_W; x += 5) {
        if (x % 10 === 0) majorParts.push(`M${x},0 V${G.A3_H}`);
        else minorParts.push(`M${x},0 V${G.A3_H}`);
      }
      for (let y = 5; y < G.A3_H; y += 5) {
        // Measure from bottom so major lines align with bottom-origin mm coordinates
        const sy = G.A3_H - y;
        if (y % 10 === 0) majorParts.push(`M0,${sy} H${G.A3_W}`);
        else minorParts.push(`M0,${sy} H${G.A3_W}`);
      }
      el('path', { d: minorParts.join(' '), stroke: '#f1f5f9', 'stroke-width': 0.18, fill: 'none' }, gGrid);
      el('path', { d: majorParts.join(' '), stroke: '#e2e8f0', 'stroke-width': 0.28, fill: 'none' }, gGrid);

      // Rulers outside top & left edges (every 20 mm)
      const gRuler = el('g', { fill: '#64748b', 'font-size': 3.2, 'font-family': 'ui-monospace, monospace' }, gGrid);
      for (let x = 0; x <= G.A3_W; x += 20) {
        el('line', { x1: x, y1: -2.2, x2: x, y2: 0, stroke: '#94a3b8', 'stroke-width': 0.3 }, gRuler);
        const t = el('text', { x: x, y: -3.2, 'text-anchor': 'middle' }, gRuler);
        t.textContent = String(x);
      }
      for (let yFromBot = 0; yFromBot <= G.A3_H; yFromBot += 20) {
        const sy = G.A3_H - yFromBot;
        el('line', { x1: -2.2, y1: sy, x2: 0, y2: sy, stroke: '#94a3b8', 'stroke-width': 0.3 }, gRuler);
        const t = el('text', { x: -3.2, y: sy + 1.1, 'text-anchor': 'end' }, gRuler);
        t.textContent = String(yFromBot);
      }
    }

    function drawBorder() {
      gBorder.innerHTML = '';
      if (!state.opts.showBorder) return;

      // ISO A3 standard drawing border: 20 mm left, 5 mm top/right/bottom
      el('rect', {
        x: 20, y: 5, width: G.A3_W - 25, height: G.A3_H - 10,
        fill: 'none', stroke: '#334155', 'stroke-width': 0.55
      }, gBorder);

      // Compact UNTZ MŠF zaglavlje in bottom-right corner (130 × 22 mm)
      const zw = 130, zh = 22;
      const zx = G.A3_W - 5 - zw;
      const zy = G.A3_H - 5 - zh;

      el('rect', { x: zx, y: zy, width: zw, height: zh, fill: 'rgba(255,255,255,0.92)', stroke: '#334155', 'stroke-width': 0.45 }, gBorder);
      el('line', { x1: zx, y1: zy + 8, x2: zx + zw, y2: zy + 8, stroke: '#334155', 'stroke-width': 0.3 }, gBorder);
      el('line', { x1: zx, y1: zy + 15, x2: zx + zw, y2: zy + 15, stroke: '#334155', 'stroke-width': 0.3 }, gBorder);
      el('line', { x1: zx + 82, y1: zy + 8, x2: zx + 82, y2: zy + zh, stroke: '#334155', 'stroke-width': 0.3 }, gBorder);

      const t1 = el('text', { x: zx + 3, y: zy + 5.5, fill: '#0f172a', 'font-size': 3.6, 'font-weight': 700, 'font-family': 'sans-serif' }, gBorder);
      t1.textContent = 'UNTZ · Mašinski fakultet — Konstruktivna geometrija';

      const titleStr = (state.meta.title || 'II Parcijalni ispit').slice(0, 42);
      const t2 = el('text', { x: zx + 3, y: zy + 12.8, fill: '#334155', 'font-size': 3.1, 'font-family': 'sans-serif' }, gBorder);
      t2.textContent = titleStr;

      const t3 = el('text', { x: zx + 84.5, y: zy + 12.8, fill: '#0f172a', 'font-size': 3.0, 'font-family': 'ui-monospace, monospace' }, gBorder);
      t3.textContent = 'Format: A3 (1:1)';

      const ox = state.meta.origin ? state.meta.origin.ox : 180;
      const oy = state.meta.origin ? state.meta.origin.oy : 150;
      const t4 = el('text', { x: zx + 3, y: zy + 19.8, fill: '#475569', 'font-size': 2.9, 'font-family': 'ui-monospace, monospace' }, gBorder);
      t4.textContent = `Ishodište: O(${G.fmt(ox)}, ${G.fmt(oy)}) mm`;

      const t5 = el('text', { x: zx + 84.5, y: zy + 19.8, fill: '#475569', 'font-size': 2.9, 'font-family': 'ui-monospace, monospace' }, gBorder);
      t5.textContent = `Korak: ${state.currentStep}/${state.steps.length}`;
    }

    function styleAttrs(style, isActive) {
      if (isActive) {
        const dash = style === 'hidden' ? '2.4 1.6' : (style === 'axis' ? '7 1.8 1.2 1.8' : null);
        return {
          stroke: '#e11d48',
          'stroke-width': style === 'visible' ? 0.95 : 0.72,
          'stroke-dasharray': dash,
          'stroke-linecap': 'round',
          filter: 'url(#active-glow)'
        };
      }
      switch (style) {
        case 'axis':
          return { stroke: '#334155', 'stroke-width': 0.36, 'stroke-dasharray': '8 1.8 1.2 1.8' };
        case 'trace':
          return { stroke: '#0369a1', 'stroke-width': 0.48 };
        case 'visible':
          return { stroke: '#0f172a', 'stroke-width': 0.68, 'stroke-linecap': 'round' };
        case 'hidden':
          return { stroke: '#334155', 'stroke-width': 0.40, 'stroke-dasharray': '2.4 1.6', 'stroke-linecap': 'round' };
        case 'arc':
        case 'circle':
          return { stroke: '#0e7490', 'stroke-width': 0.28, 'stroke-dasharray': '3 1.4' };
        case 'construction':
        default:
          return { stroke: '#64748b', 'stroke-width': 0.24 };
      }
    }

    function renderLabel(x, y, text, isActive, offset) {
      if (!text) return;
      const dx = (offset && offset.dx) || 2.0;
      const dy = (offset && offset.dy) || -1.8;
      const target = isActive ? gActive : gLabels;
      const t = el('text', {
        x: x + dx,
        y: y + dy,
        fill: isActive ? '#be123c' : '#0f172a',
        'font-size': isActive ? 4.0 : 3.3,
        'font-weight': isActive ? 700 : 600,
        'font-family': 'ui-sans-serif, system-ui, sans-serif',
        'paint-order': 'stroke',
        stroke: '#ffffff',
        'stroke-width': 0.9,
        'stroke-linejoin': 'round'
      }, target);
      t.textContent = text;
    }

    function renderPrimitive(step, isActive) {
      const p = step.prim;
      const container = isActive ? gActive : gPrev;
      const attrs = styleAttrs(p.style, isActive);

      if (p.type === 'line') {
        el('line', Object.assign({
          x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2,
          class: isActive ? 'svg-active-stroke' : ''
        }, attrs), container);

        if (isActive) {
          // Draw crisp start/end crosshairs so the user sees exact pencil endpoints
          for (const pt of [{ x: p.x1, y: p.y1 }, { x: p.x2, y: p.y2 }]) {
            el('circle', { cx: pt.x, cy: pt.y, r: 1.0, fill: '#e11d48', stroke: '#ffffff', 'stroke-width': 0.35 }, gActive);
          }
        }
        if (p.label) {
          const lx = p.x2;
          const ly = p.y2;
          renderLabel(lx, ly, p.label, isActive, { dx: 1.8, dy: -1.6 });
        }
      } else if (p.type === 'point') {
        const r = isActive ? 1.45 : (p.style === 'origin' ? 1.1 : 0.85);
        const fill = isActive ? '#e11d48' : (p.style === 'origin' ? '#0f172a' : '#1d4ed8');
        el('circle', {
          cx: p.x, cy: p.y, r,
          fill, stroke: '#ffffff', 'stroke-width': 0.35
        }, container);
        if (isActive) {
          el('circle', {
            cx: p.x, cy: p.y, r: 3.4,
            fill: 'none', stroke: '#e11d48', 'stroke-width': 0.45, 'stroke-dasharray': '1.2 1.0'
          }, gActive);
        }
        if (p.label) {
          renderLabel(p.x, p.y, p.label, isActive, { dx: 2.0, dy: -1.8 });
        }
      } else if (p.type === 'arc') {
        const d = `M ${p.x1} ${p.y1} A ${p.r} ${p.r} 0 ${p.largeArc} ${p.sweep} ${p.x2} ${p.y2}`;
        el('path', Object.assign({ d, fill: 'none', class: isActive ? 'svg-active-stroke' : '' }, attrs), container);
        if (isActive) {
          // Show compass needle center and radius leg
          el('line', { x1: p.cx, y1: p.cy, x2: p.x2, y2: p.y2, stroke: '#fb7185', 'stroke-width': 0.35, 'stroke-dasharray': '1.5 1.2' }, gActive);
          el('circle', { cx: p.cx, cy: p.cy, r: 1.2, fill: '#ffffff', stroke: '#e11d48', 'stroke-width': 0.5 }, gActive);
          el('circle', { cx: p.x2, cy: p.y2, r: 1.0, fill: '#e11d48' }, gActive);
        }
        if (p.label) {
          renderLabel(p.x2, p.y2, p.label, isActive, { dx: 2.0, dy: -1.5 });
        }
      } else if (p.type === 'circle') {
        el('circle', Object.assign({ cx: p.cx, cy: p.cy, r: p.r, fill: 'none' }, attrs), container);
        if (isActive) {
          el('circle', { cx: p.cx, cy: p.cy, r: 1.2, fill: '#ffffff', stroke: '#e11d48', 'stroke-width': 0.5 }, gActive);
          el('line', { x1: p.cx, y1: p.cy, x2: p.cx + p.r, y2: p.cy, stroke: '#fb7185', 'stroke-width': 0.35, 'stroke-dasharray': '1.5 1.2' }, gActive);
        }
        if (p.label) {
          renderLabel(p.cx + p.r * 0.72, p.cy - p.r * 0.72, p.label, isActive);
        }
      } else if (p.type === 'ellipse') {
        el('ellipse', Object.assign({
          cx: p.cx, cy: p.cy, rx: p.rx, ry: p.ry,
          transform: `rotate(${p.rotDeg || 0} ${p.cx} ${p.cy})`,
          fill: 'none'
        }, attrs), container);
        if (isActive) {
          el('circle', { cx: p.cx, cy: p.cy, r: 1.1, fill: '#ffffff', stroke: '#e11d48', 'stroke-width': 0.45 }, gActive);
        }
        if (p.label) {
          renderLabel(p.cx, p.cy - p.ry, p.label, isActive);
        }
      }
    }

    function renderSteps() {
      gPrev.innerHTML = '';
      gLabels.innerHTML = '';
      gActive.innerHTML = '';

      gPrev.setAttribute('opacity', state.opts.dimPrev ? '0.35' : '1');
      gLabels.setAttribute('opacity', state.opts.dimPrev ? '0.45' : '1');

      const n = Math.min(state.currentStep, state.steps.length);
      for (let i = 0; i < n - 1; i++) {
        renderPrimitive(state.steps[i], false);
      }
      if (n >= 1) {
        renderPrimitive(state.steps[n - 1], true);
      }
      drawBorder();
    }

    function computeDrawingBBox() {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      function include(x, y) {
        if (!isFinite(x) || !isFinite(y)) return;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
      for (const s of state.steps) {
        const p = s.prim;
        if (p.type === 'point') include(p.x, p.y);
        else if (p.type === 'line') { include(p.x1, p.y1); include(p.x2, p.y2); }
        else if (p.type === 'arc') { include(p.x1, p.y1); include(p.x2, p.y2); include(p.cx, p.cy); }
        else if (p.type === 'circle') { include(p.cx - p.r, p.cy - p.r); include(p.cx + p.r, p.cy + p.r); }
        else if (p.type === 'ellipse') {
          const m = Math.max(p.rx, p.ry);
          include(p.cx - m, p.cy - m);
          include(p.cx + m, p.cy + m);
        }
      }
      if (!isFinite(minX)) return { x: 0, y: 0, w: G.A3_W, h: G.A3_H };
      return { x: minX, y: minY, w: Math.max(40, maxX - minX), h: Math.max(40, maxY - minY) };
    }

    function fitA3() {
      state.vb = { x: -12, y: -12, w: G.A3_W + 24, h: G.A3_H + 24 };
      applyViewBox();
    }

    function focusDrawing() {
      const bb = computeDrawingBBox();
      const pad = 22;
      let w = bb.w + pad * 2;
      let h = bb.h + pad * 2;
      const targetAspect = G.A3_W / G.A3_H;
      if (w / h > targetAspect) h = w / targetAspect;
      else w = h * targetAspect;
      const cx = bb.x + bb.w / 2;
      const cy = bb.y + bb.h / 2;
      state.vb = { x: cx - w / 2, y: cy - h / 2, w, h };
      applyViewBox();
    }

    function zoomBy(factor, clientPt) {
      const rect = svg.getBoundingClientRect();
      const fx = clientPt ? (clientPt.x - rect.left) / rect.width : 0.5;
      const fy = clientPt ? (clientPt.y - rect.top) / rect.height : 0.5;
      const newW = G.clamp(state.vb.w * factor, 45, G.A3_W * 1.8);
      const newH = newW * (G.A3_H / G.A3_W);
      const mx = state.vb.x + fx * state.vb.w;
      const my = state.vb.y + fy * state.vb.h;
      state.vb = {
        x: mx - fx * newW,
        y: my - fy * newH,
        w: newW,
        h: newH
      };
      applyViewBox();
    }

    function clientToSvg(clientX, clientY) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const ctm = svg.getScreenCTM();
      if (!ctm) return { x: 0, y: 0 };
      const res = pt.matrixTransform(ctm.inverse());
      return { x: res.x, y: res.y };
    }

    // Mouse wheel zoom
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.14 : 0.88;
      zoomBy(factor, { x: e.clientX, y: e.clientY });
    }, { passive: false });

    // Mouse drag pan + cursor mm readout
    svg.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      state.dragging = true;
      state.dragStart = { x: e.clientX, y: e.clientY };
      state.vbStart = Object.assign({}, state.vb);
      svg.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', function (e) {
      if (state.dragging && state.dragStart) {
        const rect = svg.getBoundingClientRect();
        const scaleX = state.vbStart.w / rect.width;
        const scaleY = state.vbStart.h / rect.height;
        state.vb.x = state.vbStart.x - (e.clientX - state.dragStart.x) * scaleX;
        state.vb.y = state.vbStart.y - (e.clientY - state.dragStart.y) * scaleY;
        applyViewBox();
      } else if (cb.onCursorMove) {
        const rect = svg.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          const p = clientToSvg(e.clientX, e.clientY);
          const xMm = p.x;
          const yFromBot = G.A3_H - p.y;
          cb.onCursorMove(xMm, yFromBot);
        }
      }
    });

    window.addEventListener('mouseup', function () {
      if (state.dragging) {
        state.dragging = false;
        svg.style.cursor = 'grab';
      }
    });

    function exportSVG(filename) {
      const clone = svg.cloneNode(true);
      clone.setAttribute('xmlns', SVG_NS);
      clone.setAttribute('width', `${G.A3_W}mm`);
      clone.setAttribute('height', `${G.A3_H}mm`);
      clone.setAttribute('viewBox', `0 0 ${G.A3_W} ${G.A3_H}`);
      const serializer = new XMLSerializer();
      const source = '<?xml version="1.0" encoding="UTF-8"?>\n' + serializer.serializeToString(clone);
      const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'KG_A3_crtez.svg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    drawStaticPaper();
    drawGrid();
    drawBorder();
    applyViewBox();

    return {
      setData(steps, meta) {
        state.steps = steps || [];
        state.meta = meta || state.meta;
        state.currentStep = steps && steps.length ? 1 : 0;
        drawGrid();
        renderSteps();
        focusDrawing();
      },
      setStep(n) {
        state.currentStep = G.clamp(n, 0, state.steps.length);
        renderSteps();
      },
      setOptions(partial) {
        Object.assign(state.opts, partial || {});
        drawGrid();
        renderSteps();
      },
      fitA3,
      focusDrawing,
      zoomBy,
      exportSVG
    };
  }

  return { create };
})();
