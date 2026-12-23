/* ==========================================================================
   renderer.js — Interaktivni A3 (420 × 297 mm) SVG renderer
   Prave dimenzije u milimetrima, mreža (5/10 mm), lenjiri, A3 okvir i UNTZ
   zaglavlje, isticanje aktivnog koraka, touch pinch-zum/pan, double-tap ivice
   za korake i 1:1 A3 SVG izvoz.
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
      opts: { showGrid: true, showBorder: true, dimPrev: false, showTools: true, animate: true, speed: 1 },
      vb: { x: -12, y: -12, w: G.A3_W + 24, h: G.A3_H + 24 },
      viewMode: 'focus', // 'focus' | 'fit' | 'custom'
      dragging: false,
      dragStart: null,
      vbStart: null,
      // Touch gesture tracking
      touchMode: 'none', // 'none' | 'pan' | 'pinch'
      touchStartPt: null,
      touchMoved: false,
      pinchStartDist: 0,
      pinchStartSvgMid: null,
      pinchStartVb: null,
      lastTouchEndTime: 0,
      // Double-tap & rapid-tap streak tracking
      lastTapTime: 0,
      lastTapZone: null,
      streakZone: null,
      streakCount: 0,
      streakExpires: 0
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
    const gRefs = el('g', { id: 'layer-refs' }, svg);
    const gPrev = el('g', { id: 'layer-prev' }, svg);
    const gLabels = el('g', { id: 'layer-labels' }, svg);
    const gActive = el('g', { id: 'layer-active' }, svg);
    const gTools = el('g', { id: 'layer-tools', class: 'layer-tools', 'pointer-events': 'none' }, svg);

    hostEl.innerHTML = '';
    hostEl.appendChild(svg);

    function applyViewBox() {
      svg.setAttribute('viewBox', `${state.vb.x.toFixed(2)} ${state.vb.y.toFixed(2)} ${state.vb.w.toFixed(2)} ${state.vb.h.toFixed(2)}`);
      const zoomPct = Math.round(((G.A3_W + 24) / state.vb.w) * 100);
      if (cb.onZoomChange) cb.onZoomChange(zoomPct);
    }

    function mmPerCssPx(vb) {
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return 1;
      const b = vb || state.vb;
      return Math.max(b.w / rect.width, b.h / rect.height);
    }

    function drawStaticPaper() {
      gPaper.innerHTML = '';
      el('rect', { x: 2.8, y: 2.8, width: G.A3_W, height: G.A3_H, fill: 'rgba(6,10,18,0.38)', rx: 1 }, gPaper);
      el('rect', { x: 0, y: 0, width: G.A3_W, height: G.A3_H, fill: '#fcfbf7', stroke: '#94a3b8', 'stroke-width': 0.5 }, gPaper);
    }

    function drawGrid() {
      gGrid.innerHTML = '';
      if (!state.opts.showGrid) return;

      const minorParts = [];
      const majorParts = [];
      for (let x = 5; x < G.A3_W; x += 5) {
        if (x % 10 === 0) majorParts.push(`M${x},0 V${G.A3_H}`);
        else minorParts.push(`M${x},0 V${G.A3_H}`);
      }
      for (let y = 5; y < G.A3_H; y += 5) {
        const sy = G.A3_H - y;
        if (y % 10 === 0) majorParts.push(`M0,${sy} H${G.A3_W}`);
        else minorParts.push(`M0,${sy} H${G.A3_W}`);
      }
      el('path', { d: minorParts.join(' '), stroke: '#f1f5f9', 'stroke-width': 0.18, fill: 'none' }, gGrid);
      el('path', { d: majorParts.join(' '), stroke: '#e2e8f0', 'stroke-width': 0.28, fill: 'none' }, gGrid);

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

      el('rect', {
        x: 20, y: 5, width: G.A3_W - 25, height: G.A3_H - 10,
        fill: 'none', stroke: '#334155', 'stroke-width': 0.55
      }, gBorder);

      // Standard UNTZ Mašinski fakultet A3 zaglavlje: širina 180 mm × visina 55.25 mm (donji desni ugao)
      const zw = 180, zh = 55.25;
      const zx = G.A3_W - 5 - zw; // 235 mm
      const zy = G.A3_H - 5 - zh; // 236.75 mm

      el('rect', { x: zx, y: zy, width: zw, height: zh, fill: 'rgba(255,255,255,0.94)', stroke: '#334155', 'stroke-width': 0.55 }, gBorder);
      // Horizontal grid lines matching 55.25 mm UNTZ zaglavlje rows
      [11, 22, 33, 44].forEach(dy => {
        el('line', { x1: zx, y1: zy + dy, x2: zx + zw, y2: zy + dy, stroke: '#334155', 'stroke-width': 0.3 }, gBorder);
      });
      // Vertical dividers
      el('line', { x1: zx + 60, y1: zy + 11, x2: zx + 60, y2: zy + zh, stroke: '#334155', 'stroke-width': 0.3 }, gBorder);
      el('line', { x1: zx + 125, y1: zy + 11, x2: zx + 125, y2: zy + zh, stroke: '#334155', 'stroke-width': 0.3 }, gBorder);

      const t1 = el('text', { x: zx + 4, y: zy + 7.2, fill: '#0f172a', 'font-size': 4.1, 'font-weight': 700, 'font-family': 'sans-serif' }, gBorder);
      t1.textContent = 'UNIVERZITET U TUZLI · MAŠINSKI FAKULTET — KONSTRUKTIVNA GEOMETRIJA';

      const titleStr = (state.meta.title || 'Grafički rad / Test').slice(0, 52);
      const t2 = el('text', { x: zx + 4, y: zy + 18.0, fill: '#334155', 'font-size': 3.3, 'font-weight': 600, 'font-family': 'sans-serif' }, gBorder);
      t2.textContent = titleStr;

      const t3 = el('text', { x: zx + 128, y: zy + 18.0, fill: '#0f172a', 'font-size': 3.2, 'font-family': 'ui-monospace, monospace' }, gBorder);
      t3.textContent = 'Format: A3 (1:1)';

      const ox = state.meta.origin ? state.meta.origin.ox : 180;
      const oy = state.meta.origin ? state.meta.origin.oy : 150;
      const t4 = el('text', { x: zx + 4, y: zy + 29.0, fill: '#475569', 'font-size': 3.1, 'font-family': 'ui-monospace, monospace' }, gBorder);
      t4.textContent = `Ishodište: O(${G.fmt(ox)}, ${G.fmt(oy)}) mm`;

      const t4b = el('text', { x: zx + 63, y: zy + 29.0, fill: '#475569', 'font-size': 3.1, 'font-family': 'sans-serif' }, gBorder);
      t4b.textContent = 'Zaglavlje: 180 × 55.25 mm';

      const t5 = el('text', { x: zx + 128, y: zy + 29.0, fill: '#0f172a', 'font-size': 3.1, 'font-family': 'ui-monospace, monospace' }, gBorder);
      t5.textContent = `Korak: ${state.currentStep}/${state.steps.length}`;

      const t6 = el('text', { x: zx + 4, y: zy + 40.0, fill: '#64748b', 'font-size': 3.0, 'font-family': 'sans-serif' }, gBorder);
      t6.textContent = 'Student / Indeks:';
      const t7 = el('text', { x: zx + 63, y: zy + 40.0, fill: '#64748b', 'font-size': 3.0, 'font-family': 'sans-serif' }, gBorder);
      t7.textContent = 'Pregledao:';
      const t8 = el('text', { x: zx + 128, y: zy + 40.0, fill: '#64748b', 'font-size': 3.0, 'font-family': 'sans-serif' }, gBorder);
      t8.textContent = 'Razmjera: 1 : 1';

      const t9 = el('text', { x: zx + 4, y: zy + 51.0, fill: '#64748b', 'font-size': 2.9, 'font-family': 'sans-serif' }, gBorder);
      t9.textContent = 'Datum: 2026./2027.';
      const t10 = el('text', { x: zx + 63, y: zy + 51.0, fill: '#64748b', 'font-size': 2.9, 'font-family': 'sans-serif' }, gBorder);
      t10.textContent = 'List br.:';
      const t11 = el('text', { x: zx + 128, y: zy + 51.0, fill: '#64748b', 'font-size': 2.9, 'font-family': 'sans-serif' }, gBorder);
      t11.textContent = 'Ocjena:';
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

      const dot = (x, y, r = 1) => el('circle', { cx: x, cy: y, r, fill: '#e11d48', stroke: '#ffffff', 'stroke-width': 0.35 }, gActive);
      if (p.type === 'point') {
        const tick = p.style === 'tick';
        el('circle', {
          cx: p.x, cy: p.y, r: isActive ? 1.45 : tick ? 0.55 : p.style === 'origin' ? 1.1 : 0.85,
          fill: isActive ? '#e11d48' : p.style === 'origin' ? '#0f172a' : tick ? '#64748b' : '#1d4ed8', stroke: '#ffffff', 'stroke-width': 0.35
        }, container);
        if (isActive) el('circle', { cx: p.x, cy: p.y, r: 3.4, fill: 'none', stroke: '#e11d48', 'stroke-width': 0.45, 'stroke-dasharray': '1.2 1.0' }, gActive);
        renderLabel(p.x, p.y, p.label, isActive);
        return;
      }
      el(...shapeOf(p, attrs), container);
      if (p.type === 'line') {
        if (isActive) { dot(p.x1, p.y1); dot(p.x2, p.y2); }
        renderLabel(p.x2, p.y2, p.label, isActive);
      } else if (p.type === 'arc') {
        if (isActive) dot(p.x2, p.y2);
        renderLabel(p.x2, p.y2, p.label, isActive);
      } else if (p.type === 'circle') renderLabel(p.cx + p.r * 0.72, p.cy - p.r * 0.72, p.label, isActive);
      else if (p.type === 'ellipse') renderLabel(p.cx, p.cy - p.ry, p.label, isActive);
      else { const m = p.pts[Math.floor(p.pts.length / 2)]; renderLabel(m.x, m.y, p.label, isActive); }
    }

    // ==================== PRIBOR I ANIMACIJA KORAKA ====================
    const tools = window.KGTools.create(gTools, el);

    // Koraci na koje se poziva "odakle je uzeto", istaknuti žuto ispod aktivnog poteza
    function drawRefs(list, strong) {
      gRefs.innerHTML = '';
      list.forEach(i => {
        const st = state.steps[i - 1];
        if (!st || i >= state.currentStep) return;
        const p = st.prim, a = { stroke: '#f59e0b', 'stroke-width': strong ? 1.9 : 1.1, opacity: strong ? 0.95 : 0.55, fill: 'none', 'stroke-linecap': 'round' };
        if (p.type === 'point') el('circle', Object.assign({ cx: p.x, cy: p.y, r: strong ? 3.4 : 2.4 }, a), gRefs);
        else el(...shapeOf(p, a), gRefs);
      });
    }

    function shapeOf(p, attrs) {
      if (p.type === 'line') return ['line', Object.assign({ x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2 }, attrs)];
      if (p.type === 'arc') return ['path', Object.assign({ d: `M ${p.x1} ${p.y1} A ${p.r} ${p.r} 0 ${p.largeArc} ${p.sweep} ${p.x2} ${p.y2}`, fill: 'none' }, attrs)];
      if (p.type === 'circle') return ['circle', Object.assign({ cx: p.cx, cy: p.cy, r: p.r, fill: 'none' }, attrs)];
      if (p.type === 'ellipse') return ['ellipse', Object.assign({ cx: p.cx, cy: p.cy, rx: p.rx, ry: p.ry, transform: `rotate(${p.rotDeg || 0} ${p.cx} ${p.cy})`, fill: 'none' }, attrs)];
      return ['path', Object.assign({ d: `M ${p.pts.map(q => `${q.x} ${q.y}`).join(' L ')}${p.closed ? ' Z' : ''}`, fill: 'none', 'stroke-linejoin': 'round' }, attrs)];
    }

    function renderSteps(animate) {
      tools.clear();
      gPrev.innerHTML = '';
      gLabels.innerHTML = '';
      gActive.innerHTML = '';
      gRefs.innerHTML = '';
      gPrev.setAttribute('opacity', state.opts.dimPrev ? '0.32' : '1');
      gLabels.setAttribute('opacity', state.opts.dimPrev ? '0.42' : '1');
      drawBorder();

      const n = Math.min(state.currentStep, state.steps.length);
      for (let i = 0; i < n - 1; i++) renderPrimitive(state.steps[i], false);
      if (n < 1) return;
      const step = state.steps[n - 1];
      drawRefs(step.refs || [], false);
      const finish = () => { gActive.innerHTML = ''; renderPrimitive(step, true); };
      if (!animate || !state.opts.animate) {
        finish();
        if (state.opts.showTools) tools.still(step);
        return;
      }
      // Dok animacija traje vidi se samo već nacrtani dio linije
      const point = step.prim.type === 'point';
      const live = point ? null : el(...shapeOf(step.prim, { stroke: '#e11d48', 'stroke-width': 0.8, 'stroke-linecap': 'butt', pathLength: 1, 'stroke-dasharray': '0 2' }), gActive);
      let shown = false;
      tools.play(step, state.opts.speed, t => {
        if (live) live.setAttribute('stroke-dasharray', `${t} 2`);
        else if (t >= 1 && !shown) { shown = true; finish(); }
      }, () => {
        finish();
        if (!state.opts.showTools) tools.clear();
        if (cb.onStepDrawn) cb.onStepDrawn();
      });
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
        if (s.ignoreInBBox) continue;
        const p = s.prim;
        if (p.type === 'point') include(p.x, p.y);
        else if (p.type === 'line') { include(p.x1, p.y1); include(p.x2, p.y2); }
        else if (p.type === 'arc') { include(p.x1, p.y1); include(p.x2, p.y2); include(p.cx, p.cy); }
        else if (p.type === 'circle') { include(p.cx - p.r, p.cy - p.r); include(p.cx + p.r, p.cy + p.r); }
        else if (p.type === 'ellipse') {
          const m = Math.max(p.rx, p.ry);
          include(p.cx - m, p.cy - m);
          include(p.cx + m, p.cy + m);
        } else if (p.type === 'path' && Array.isArray(p.pts)) {
          p.pts.forEach(pt => include(pt.x, pt.y));
        }
      }
      if (!isFinite(minX)) return { x: 0, y: 0, w: G.A3_W, h: G.A3_H };
      return { x: minX, y: minY, w: Math.max(40, maxX - minX), h: Math.max(40, maxY - minY) };
    }

    function fitA3() {
      state.viewMode = 'fit';
      state.vb = { x: -10, y: -10, w: G.A3_W + 20, h: G.A3_H + 20 };
      applyViewBox();
    }

    function focusDrawing() {
      state.viewMode = 'focus';
      const bb = computeDrawingBBox();
      const pad = 18;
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

    function toggleFocusFit() {
      if (state.viewMode === 'focus') {
        fitA3();
        return 'fit';
      }
      focusDrawing();
      return 'focus';
    }

    function clientToSvg(clientX, clientY) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const ctm = svg.getScreenCTM();
      if (!ctm) return { x: state.vb.x + state.vb.w / 2, y: state.vb.y + state.vb.h / 2 };
      const res = pt.matrixTransform(ctm.inverse());
      return { x: res.x, y: res.y };
    }

    function zoomBy(factor, clientPt) {
      state.viewMode = 'custom';
      const anchor = clientPt
        ? clientToSvg(clientPt.x, clientPt.y)
        : { x: state.vb.x + state.vb.w / 2, y: state.vb.y + state.vb.h / 2 };

      const newW = G.clamp(state.vb.w * factor, 40, G.A3_W * 1.9);
      const newH = newW * (G.A3_H / G.A3_W);
      const ratio = newW / state.vb.w;

      state.vb = {
        x: anchor.x - (anchor.x - state.vb.x) * ratio,
        y: anchor.y - (anchor.y - state.vb.y) * ratio,
        w: newW,
        h: newH
      };
      applyViewBox();
    }

    function getTapZone(clientX) {
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return 'center';
      const relX = (clientX - rect.left) / rect.width;
      if (relX <= 0.32) return 'left';
      if (relX >= 0.68) return 'right';
      return 'center';
    }

    function handleDiscreteTap(clientX) {
      const now = Date.now();
      const zone = getTapZone(clientX);

      // Active rapid-tap streak on left or right edge (YouTube-style continuous stepping)
      if ((zone === 'left' || zone === 'right') && state.streakZone === zone && now <= state.streakExpires) {
        state.streakCount += 1;
        state.streakExpires = now + 520;
        state.lastTapTime = 0;
        if (cb.onEdgeDoubleTap) cb.onEdgeDoubleTap(zone, state.streakCount);
        return;
      }

      // Check for double-tap in the same zone
      if (state.lastTapZone === zone && now - state.lastTapTime <= 340) {
        state.lastTapTime = 0;
        state.lastTapZone = null;

        if (zone === 'left' || zone === 'right') {
          state.streakZone = zone;
          state.streakCount = 1;
          state.streakExpires = now + 520;
          if (cb.onEdgeDoubleTap) cb.onEdgeDoubleTap(zone, 1);
        } else {
          state.streakZone = null;
          state.streakCount = 0;
          const mode = toggleFocusFit();
          if (cb.onCenterDoubleTap) cb.onCenterDoubleTap(mode);
        }
      } else {
        state.lastTapTime = now;
        state.lastTapZone = zone;
        state.streakZone = null;
        state.streakCount = 0;
      }
    }

    // ==================== MOUSE CONTROLS ====================
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.14 : 0.88;
      zoomBy(factor, { x: e.clientX, y: e.clientY });
    }, { passive: false });

    svg.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      state.dragging = true;
      state.dragStart = { x: e.clientX, y: e.clientY };
      state.vbStart = Object.assign({}, state.vb);
      svg.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', function (e) {
      if (state.dragging && state.dragStart) {
        const scale = mmPerCssPx(state.vbStart);
        state.viewMode = 'custom';
        state.vb.x = state.vbStart.x - (e.clientX - state.dragStart.x) * scale;
        state.vb.y = state.vbStart.y - (e.clientY - state.dragStart.y) * scale;
        applyViewBox();
      } else if (cb.onCursorMove) {
        const rect = svg.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          const p = clientToSvg(e.clientX, e.clientY);
          cb.onCursorMove(p.x, G.A3_H - p.y);
        }
      }
    });

    window.addEventListener('mouseup', function () {
      if (state.dragging) {
        state.dragging = false;
        svg.style.cursor = 'grab';
      }
    });

    // Desktop double-click on left/right edges or center (guarded against synthetic touch events)
    svg.addEventListener('dblclick', function (e) {
      if (Date.now() - state.lastTouchEndTime < 550) return;
      const zone = getTapZone(e.clientX);
      if (zone === 'left' || zone === 'right') {
        if (cb.onEdgeDoubleTap) cb.onEdgeDoubleTap(zone, 1);
      } else {
        const mode = toggleFocusFit();
        if (cb.onCenterDoubleTap) cb.onCenterDoubleTap(mode);
      }
    });

    // ==================== TOUCH CONTROLS (PAN + PINCH-ZOOM + DOUBLE-TAP) ====================
    function touchDist(t1, t2) {
      return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    }

    svg.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        state.touchMode = 'pan';
        state.touchStartPt = { x: t.clientX, y: t.clientY };
        state.vbStart = Object.assign({}, state.vb);
        state.touchMoved = false;
      } else if (e.touches.length === 2) {
        e.preventDefault();
        state.touchMode = 'pinch';
        state.touchMoved = true;
        state.lastTapTime = 0;
        state.streakZone = null;
        const t1 = e.touches[0], t2 = e.touches[1];
        state.pinchStartDist = Math.max(10, touchDist(t1, t2));
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        state.pinchStartSvgMid = clientToSvg(midX, midY);
        state.pinchStartVb = Object.assign({}, state.vb);
      }
    }, { passive: false });

    svg.addEventListener('touchmove', function (e) {
      if (state.touchMode === 'pan' && e.touches.length === 1 && state.touchStartPt) {
        const t = e.touches[0];
        const dx = t.clientX - state.touchStartPt.x;
        const dy = t.clientY - state.touchStartPt.y;
        if (!state.touchMoved && Math.hypot(dx, dy) > 8) {
          state.touchMoved = true;
        }
        if (state.touchMoved) {
          e.preventDefault();
          const scale = mmPerCssPx(state.vbStart);
          state.viewMode = 'custom';
          state.vb.x = state.vbStart.x - dx * scale;
          state.vb.y = state.vbStart.y - dy * scale;
          applyViewBox();
        }
      } else if (state.touchMode === 'pinch' && e.touches.length === 2 && state.pinchStartVb) {
        e.preventDefault();
        const t1 = e.touches[0], t2 = e.touches[1];
        const curDist = Math.max(10, touchDist(t1, t2));
        const zoomFactor = state.pinchStartDist / curDist;
        const newW = G.clamp(state.pinchStartVb.w * zoomFactor, 40, G.A3_W * 1.9);
        const newH = newW * (G.A3_H / G.A3_W);

        // Keep pinchStartSvgMid anchored under the current finger midpoint
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        const rect = svg.getBoundingClientRect();
        const scale = Math.max(newW / rect.width, newH / rect.height);
        const renderedW = newW / scale;
        const renderedH = newH / scale;
        const offsetX = (rect.width - renderedW) / 2;
        const offsetY = (rect.height - renderedH) / 2;
        const fx = (midX - rect.left - offsetX) / renderedW;
        const fy = (midY - rect.top - offsetY) / renderedH;

        state.viewMode = 'custom';
        state.vb = {
          x: state.pinchStartSvgMid.x - fx * newW,
          y: state.pinchStartSvgMid.y - fy * newH,
          w: newW,
          h: newH
        };
        applyViewBox();
      }
    }, { passive: false });

    svg.addEventListener('touchend', function (e) {
      state.lastTouchEndTime = Date.now();
      if (state.touchMode === 'pan' && !state.touchMoved && e.changedTouches.length === 1) {
        e.preventDefault(); // Prevents iOS Safari double-tap-to-zoom on canvas
        const t = e.changedTouches[0];
        handleDiscreteTap(t.clientX);
      }

      if (e.touches.length === 1) {
        // Transition smoothly from 2-finger pinch back to 1-finger pan
        const t = e.touches[0];
        state.touchMode = 'pan';
        state.touchStartPt = { x: t.clientX, y: t.clientY };
        state.vbStart = Object.assign({}, state.vb);
        state.touchMoved = true;
      } else if (e.touches.length === 0) {
        state.touchMode = 'none';
        state.touchStartPt = null;
      }
    }, { passive: false });

    svg.addEventListener('touchcancel', function () {
      state.touchMode = 'none';
      state.touchStartPt = null;
      state.touchMoved = false;
    });

    function exportSVG(filename) {
      const clone = svg.cloneNode(true);
      clone.querySelectorAll('#layer-tools, #layer-refs').forEach(n => n.remove());   // na papir ide crtež, ne pribor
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
      setStep(n, animate) {
        state.currentStep = G.clamp(n, 0, state.steps.length);
        renderSteps(animate);
      },
      replay() { renderSteps(true); },
      isAnimating: () => tools.isPlaying(),
      // Istakni jedan raniji korak (null = opet svi na koje se aktivni poziva)
      highlight(i) {
        const st = state.steps[state.currentStep - 1];
        drawRefs(i ? [i] : (st && st.refs) || [], Boolean(i));
      },
      setOptions(partial) {
        Object.assign(state.opts, partial || {});
        drawGrid();
        renderSteps();
      },
      fitA3,
      focusDrawing,
      toggleFocusFit,
      zoomBy,
      exportSVG
    };
  }

  return { create };
})();
