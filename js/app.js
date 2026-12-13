/* ==========================================================================
   app.js — Kontroler aplikacije:
   1) Gate pitanje: "Ko je otac?" -> prihvata hamza / Hamza
   2) Unos zadatka: "Šta si dobio u prvom zadatku?" (+ Zadatak 2 i UNTZ rokovi)
   3) A3 Studio: korak po korak (1 korak = 1 linija), parametri, prečice
   ========================================================================== */

(function () {
  const G = window.KGGeom;
  const Parser = window.KGParser;
  const Presets = window.KGPresets || [];

  // DOM references
  const gateScreen = document.getElementById('gate-screen');
  const inputScreen = document.getElementById('input-screen');
  const studioScreen = document.getElementById('studio-screen');

  const gateForm = document.getElementById('gate-form');
  const gateInput = document.getElementById('gate-input');
  const gateError = document.getElementById('gate-error');

  const taskPromptHeading = document.getElementById('task-prompt-heading');
  const taskTextarea = document.getElementById('task-textarea');
  const parsePreview = document.getElementById('parse-preview');
  const inputError = document.getElementById('input-error');
  const btnSolve = document.getElementById('btn-solve');
  const btnClear = document.getElementById('btn-clear');
  const presetsList = document.getElementById('presets-list');
  const presetsCount = document.getElementById('presets-count');

  const btnBackInput = document.getElementById('btn-back-input');
  const studioTitle = document.getElementById('studio-title');
  const studioBadge = document.getElementById('studio-badge');
  const svgHost = document.getElementById('svg-host');
  const hudCursor = document.getElementById('hud-cursor');
  const hudZoom = document.getElementById('hud-zoom');

  const chkGrid = document.getElementById('chk-grid');
  const chkBorder = document.getElementById('chk-border');
  const chkDimPrev = document.getElementById('chk-dim-prev');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomFit = document.getElementById('btn-zoom-fit');
  const btnZoomFocus = document.getElementById('btn-zoom-focus');
  const btnParamsToggle = document.getElementById('btn-params-toggle');
  const btnExportSvg = document.getElementById('btn-export-svg');
  const btnPrint = document.getElementById('btn-print');

  const stepPhase = document.getElementById('step-phase');
  const stepCounter = document.getElementById('step-counter');
  const stepTitle = document.getElementById('step-title');
  const stepDesc = document.getElementById('step-desc');
  const stepMetrics = document.getElementById('step-metrics');
  const btnFirst = document.getElementById('btn-first');
  const btnPrev = document.getElementById('btn-prev');
  const btnPlay = document.getElementById('btn-play');
  const btnNext = document.getElementById('btn-next');
  const btnLast = document.getElementById('btn-last');
  const stepSlider = document.getElementById('step-slider');
  const stepsList = document.getElementById('steps-list');
  const stepsTotalBadge = document.getElementById('steps-total-badge');

  const paramsDrawer = document.getElementById('params-drawer');
  const paramsFields = document.getElementById('params-fields');
  const btnApplyParams = document.getElementById('btn-apply-params');

  // App state
  const appState = {
    activeScreen: 'gate',
    activeSlot: 1,
    slotTexts: { 1: '', 2: '' },
    presetCategory: 'all',
    parsed: null,
    solution: null,
    currentStep: 0,
    playTimer: null
  };

  // Initialize A3 renderer
  const renderer = window.KGRenderer.create(svgHost, {
    onCursorMove(xMm, yMm) {
      if (xMm >= 0 && xMm <= G.A3_W && yMm >= 0 && yMm <= G.A3_H) {
        hudCursor.textContent = `A3 kursor: X = ${G.fmt(xMm)} mm, Y = ${G.fmt(yMm)} mm`;
      } else {
        hudCursor.textContent = 'A3 kursor: van papira';
      }
    },
    onZoomChange(pct) {
      hudZoom.textContent = `Zum: ${pct}%`;
    }
  });

  function showScreen(name) {
    stopPlay();
    appState.activeScreen = name;
    gateScreen.classList.toggle('screen-active', name === 'gate');
    inputScreen.classList.toggle('screen-active', name === 'input');
    studioScreen.classList.toggle('screen-active', name === 'studio');
    if (name === 'input') {
      setTimeout(() => taskTextarea.focus(), 60);
    }
  }

  // ==================== 1. GATE LOGIC ("Ko je otac?") ====================
  gateForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const ans = (gateInput.value || '').trim();
    if (ans === 'hamza' || ans === 'Hamza' || ans.toLowerCase() === 'hamza') {
      gateError.textContent = '';
      showScreen('input');
    } else {
      gateError.textContent = 'Netačan odgovor. Pokušaj ponovo.';
      gateInput.classList.remove('shake');
      void gateInput.offsetWidth;
      gateInput.classList.add('shake');
      gateInput.select();
    }
  });

  // ==================== 2. TASK INPUT & PRESETS ====================
  document.querySelectorAll('.slot-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.slotTexts[appState.activeSlot] = taskTextarea.value;
      appState.activeSlot = Number(btn.dataset.slot);
      document.querySelectorAll('.slot-btn').forEach(b => b.classList.toggle('active', b === btn));
      taskPromptHeading.textContent = appState.activeSlot === 1
        ? 'Šta si dobio u prvom zadatku?'
        : 'Šta si dobio u drugom zadatku?';
      taskTextarea.value = appState.slotTexts[appState.activeSlot] || '';
      updateParsePreview();
    });
  });

  document.querySelectorAll('.ptab').forEach(tab => {
    tab.addEventListener('click', () => {
      appState.presetCategory = tab.dataset.cat;
      document.querySelectorAll('.ptab').forEach(t => t.classList.toggle('active', t === tab));
      renderPresets();
    });
  });

  function renderPresets() {
    const filtered = Presets.filter(p => appState.presetCategory === 'all' || p.category === appState.presetCategory);
    presetsCount.textContent = `${filtered.length} zadataka`;
    presetsList.innerHTML = '';

    filtered.forEach(p => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'preset-card';
      card.innerHTML = `
        <div class="preset-card-top">
          <span class="preset-title">${p.title}</span>
          <span class="preset-src">${p.source}</span>
        </div>
        <div class="preset-excerpt">${p.text}</div>
      `;
      card.addEventListener('click', () => {
        taskTextarea.value = p.text;
        appState.slotTexts[appState.activeSlot] = p.text;
        inputError.textContent = '';
        updateParsePreview();
      });
      presetsList.appendChild(card);
    });
  }

  function updateParsePreview() {
    const raw = taskTextarea.value.trim();
    if (!raw) {
      parsePreview.classList.add('hidden');
      parsePreview.innerHTML = '';
      return;
    }
    const parsed = Parser.parse(raw);
    const ptKeys = Object.keys(parsed.points || {});
    const isOk = parsed.type !== 'unknown' && !(parsed.errors && parsed.errors.length);

    const chips = [];
    chips.push(`<span class="pchip ${isOk ? 'ok' : 'warn'}">${parsed.label}</span>`);
    chips.push(`<span class="pchip">O(${parsed.origin.ox}, ${parsed.origin.oy}) mm</span>`);
    if (parsed.planeE) {
      chips.push(`<span class="pchip">E(${parsed.planeE.ex}, ${parsed.planeE.ey}, ${parsed.planeE.ez})</span>`);
    }
    ptKeys.filter(k => k !== 'E').slice(0, 6).forEach(k => {
      const pt = parsed.points[k];
      const f = v => (v === null ? '—' : (v === Infinity ? '∞' : v));
      chips.push(`<span class="pchip">${k}(${f(pt.x)}, ${f(pt.y)}, ${f(pt.z)})</span>`);
    });
    if (parsed.r) chips.push(`<span class="pchip">r = ${parsed.r} mm</span>`);
    if (parsed.v) chips.push(`<span class="pchip">v = ${parsed.v} mm</span>`);
    if (parsed.rotAngle !== undefined) chips.push(`<span class="pchip">φ = ${parsed.rotAngle}°</span>`);

    const esc = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const msgs = [];
    (parsed.errors || []).forEach(t => msgs.push(`<div class="pmsg err">✗ ${esc(t)}</div>`));
    (parsed.warnings || []).forEach(t => msgs.push(`<div class="pmsg warn">⚠ ${esc(t)}</div>`));
    (parsed.notes || []).forEach(t => msgs.push(`<div class="pmsg info">ℹ ${esc(t)}</div>`));
    parsePreview.innerHTML = `<div class="preview-chips">${chips.join('')}</div>${msgs.join('')}`;
    parsePreview.classList.remove('hidden');
  }

  taskTextarea.addEventListener('input', () => {
    appState.slotTexts[appState.activeSlot] = taskTextarea.value;
    inputError.textContent = '';
    updateParsePreview();
  });

  btnClear.addEventListener('click', () => {
    taskTextarea.value = '';
    appState.slotTexts[appState.activeSlot] = '';
    inputError.textContent = '';
    updateParsePreview();
    taskTextarea.focus();
  });

  // ==================== 3. SOLVE ROUTER ====================
  function runSolver(parsed) {
    if (parsed.type === 'double_transformation' || parsed.type === 'rotation_frontala' || parsed.type === 'rotation_horizontala') {
      return window.KGSolverTransformacija.solve(parsed);
    }
    if (
      parsed.type === 'solid_in_plane' ||
      parsed.type === 'cube_edge_line' ||
      parsed.type === 'pyramid_axis_sv' ||
      parsed.type === 'tetrahedron_edge_line' ||
      parsed.type === 'cone_cylinder_plane'
    ) {
      return window.KGSolverProjiciranje.solve(parsed);
    }
    throw new Error('Nisam prepoznao tip zadatka. Provjeri da li tekst sadrži tip tijela (kocka/heksaedar, piramida, tetraedar, prizma, oktaedar, valjak, konus) i koordinate, ili izaberi jedan od UNTZ rokova sa desne strane.');
  }

  function renderNotices(list) {
    let box = document.getElementById('solve-notes');
    if (!box) {
      box = document.createElement('div');
      box.id = 'solve-notes';
      box.className = 'solve-notes';
      studioTitle.parentNode.appendChild(box);
    }
    const e = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    list = list.filter((n, i) => list.findIndex(m => m.text === n.text) === i);
    box.innerHTML = list.map(n => `<div class="pmsg ${n.level}">${n.level === 'warn' ? '⚠' : 'ℹ'} ${e(n.text)}</div>`).join('');
    box.style.display = list.length ? 'block' : 'none';
  }

  function launchSolution(parsed, preserveStep) {
    const sol = runSolver(parsed);
    appState.parsed = parsed;
    appState.solution = sol;

    // Provjera: sve što se crta mora stati na A3 (420×297)
    let outside = 0;
    sol.steps.forEach(st => {
      const p = st.prim;
      if (!p) return;
      [['x1', 'y1'], ['x2', 'y2'], ['x', 'y'], ['cx', 'cy']].forEach(([a, b]) => {
        if (p[a] !== undefined && (p[a] < 0 || p[a] > G.A3_W || p[b] < 0 || p[b] > G.A3_H)) outside++;
      });
    });
    const notices = [];
    (parsed.warnings || []).forEach(t => notices.push({ level: 'warn', text: t }));
    (sol.notes || []).filter(n => n.level === 'warn').forEach(n => notices.push(n));
    (parsed.notes || []).forEach(t => notices.push({ level: 'info', text: t }));
    if (outside) notices.push({ level: 'warn', text: `${outside} elemenata crteža izlazi izvan A3 formata — pomjeri ishodište O u zadatku.` });
    renderNotices(notices);

    studioTitle.textContent = sol.title || parsed.label;
    studioBadge.textContent = `A3 · O(${parsed.origin.ox}, ${parsed.origin.oy}) mm · ${sol.steps.length} koraka`;
    stepsTotalBadge.textContent = `${sol.steps.length} poteza`;

    stepSlider.min = 0;
    stepSlider.max = sol.steps.length;

    renderer.setData(sol.steps, { title: sol.title, origin: parsed.origin });
    buildStepsList(sol.steps);
    buildParamsDrawer(parsed);

    const targetStep = preserveStep ? G.clamp(appState.currentStep, 1, sol.steps.length) : 1;
    goToStep(targetStep);
    showScreen('studio');
  }

  btnSolve.addEventListener('click', () => {
    const raw = taskTextarea.value.trim();
    if (!raw) {
      inputError.textContent = 'Prvo upiši tekst zadatka ili klikni na jedan od UNTZ rokova sa desne strane.';
      return;
    }
    try {
      const parsed = Parser.parse(raw);
      if (parsed.errors && parsed.errors.length) {
        inputError.innerHTML = parsed.errors.map(t => '✗ ' + String(t).replace(/</g, '&lt;')).join('<br>');
        return;
      }
      inputError.textContent = '';
      launchSolution(parsed, false);
    } catch (err) {
      inputError.textContent = err.message || 'Greška pri rješavanju zadatka.';
    }
  });

  // ==================== 4. STUDIO STEP ENGINE ====================
  function buildStepsList(steps) {
    stepsList.innerHTML = '';
    steps.forEach((s, idx) => {
      const li = document.createElement('li');
      li.className = 'step-row';
      li.dataset.step = idx + 1;
      li.innerHTML = `
        <span class="step-row-idx">${s.index}</span>
        <span class="step-row-kind">${s.kindLabel}</span>
        <span class="step-row-text">${s.title}</span>
      `;
      li.addEventListener('click', () => {
        stopPlay();
        goToStep(idx + 1);
      });
      stepsList.appendChild(li);
    });
  }

  function goToStep(n) {
    if (!appState.solution) return;
    const total = appState.solution.steps.length;
    const clamped = G.clamp(n, 0, total);
    appState.currentStep = clamped;

    renderer.setStep(clamped);
    stepSlider.value = clamped;
    stepCounter.textContent = `Korak ${clamped} / ${total}`;

    if (clamped === 0) {
      stepPhase.textContent = 'PRIPREMA A3 LISTA';
      stepTitle.textContent = 'Prazan A3 papir (420 × 297 mm)';
      stepDesc.textContent = 'Klikni "Dalje" ili pritisni Space / → da povučeš prvu liniju.';
      stepMetrics.innerHTML = '';
    } else {
      const s = appState.solution.steps[clamped - 1];
      stepPhase.textContent = s.phase;
      stepTitle.textContent = `${s.index}. ${s.title}`;
      stepDesc.textContent = s.desc;
      stepMetrics.innerHTML = (s.metrics || []).map(m => `
        <div class="metric-box">
          <span class="metric-label">${m.label}</span>
          <span class="metric-val">${m.val}</span>
        </div>
      `).join('');
    }

    // Highlight active row in list
    stepsList.querySelectorAll('.step-row').forEach(li => {
      const sNum = Number(li.dataset.step);
      li.classList.toggle('current', sNum === clamped);
      li.classList.toggle('done', sNum < clamped);
    });
    const activeLi = stepsList.querySelector(`.step-row[data-step="${clamped}"]`);
    if (activeLi) {
      activeLi.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function stopPlay() {
    if (appState.playTimer) {
      clearInterval(appState.playTimer);
      appState.playTimer = null;
      btnPlay.textContent = '▶';
    }
  }

  function togglePlay() {
    if (!appState.solution) return;
    if (appState.playTimer) {
      stopPlay();
      return;
    }
    if (appState.currentStep >= appState.solution.steps.length) {
      goToStep(0);
    }
    btnPlay.textContent = '⏸';
    appState.playTimer = setInterval(() => {
      if (!appState.solution || appState.currentStep >= appState.solution.steps.length) {
        stopPlay();
        return;
      }
      goToStep(appState.currentStep + 1);
    }, 850);
  }

  btnFirst.addEventListener('click', () => { stopPlay(); goToStep(0); });
  btnPrev.addEventListener('click', () => { stopPlay(); goToStep(appState.currentStep - 1); });
  btnNext.addEventListener('click', () => { stopPlay(); goToStep(appState.currentStep + 1); });
  btnLast.addEventListener('click', () => { stopPlay(); goToStep(appState.solution ? appState.solution.steps.length : 0); });
  btnPlay.addEventListener('click', togglePlay);
  stepSlider.addEventListener('input', () => { stopPlay(); goToStep(Number(stepSlider.value)); });

  // Keyboard shortcuts in Studio
  window.addEventListener('keydown', (e) => {
    if (appState.activeScreen !== 'studio') return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      stopPlay();
      goToStep(appState.currentStep + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stopPlay();
      goToStep(appState.currentStep - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      stopPlay();
      goToStep(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      stopPlay();
      goToStep(appState.solution ? appState.solution.steps.length : 0);
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      togglePlay();
    }
  });

  // Topbar controls
  btnBackInput.addEventListener('click', () => showScreen('input'));
  chkGrid.addEventListener('change', () => renderer.setOptions({ showGrid: chkGrid.checked }));
  chkBorder.addEventListener('change', () => renderer.setOptions({ showBorder: chkBorder.checked }));
  chkDimPrev.addEventListener('change', () => renderer.setOptions({ dimPrev: chkDimPrev.checked }));
  btnZoomIn.addEventListener('click', () => renderer.zoomBy(0.8));
  btnZoomOut.addEventListener('click', () => renderer.zoomBy(1.25));
  btnZoomFit.addEventListener('click', () => renderer.fitA3());
  btnZoomFocus.addEventListener('click', () => renderer.focusDrawing());
  btnExportSvg.addEventListener('click', () => {
    const slug = (appState.parsed ? appState.parsed.type : 'zadatak');
    renderer.exportSVG(`KG_A3_${slug}.svg`);
  });
  btnPrint.addEventListener('click', () => window.print());

  // ==================== 5. LIVE PARAMETER EDITOR ====================
  btnParamsToggle.addEventListener('click', () => {
    paramsDrawer.classList.toggle('hidden');
  });

  function buildParamsDrawer(parsed) {
    paramsFields.innerHTML = '';

    function addRow(label, fields) {
      const row = document.createElement('div');
      row.className = 'param-row';
      row.innerHTML = `<span class="param-name">${label}</span><div class="param-inputs">${
        fields.map(f => `<label>${f.sub}<input type="number" step="1" data-bind="${f.bind}" value="${f.val === null || f.val === undefined || !isFinite(f.val) ? '' : f.val}" placeholder="—" /></label>`).join('')
      }</div>`;
      paramsFields.appendChild(row);
    }

    addRow('O (mm)', [
      { sub: 'ox', bind: 'origin.ox', val: parsed.origin.ox },
      { sub: 'oy', bind: 'origin.oy', val: parsed.origin.oy }
    ]);

    if (parsed.planeE) {
      addRow('Ravnina E', [
        { sub: 'ex', bind: 'planeE.ex', val: parsed.planeE.ex },
        { sub: 'ey', bind: 'planeE.ey', val: parsed.planeE.ey },
        { sub: 'ez', bind: 'planeE.ez', val: parsed.planeE.ez }
      ]);
    }

    Object.keys(parsed.points || {}).filter(k => k !== 'E').forEach(k => {
      const pt = parsed.points[k];
      addRow(`Tačka ${k}`, [
        { sub: 'x', bind: `points.${k}.x`, val: pt.x },
        { sub: 'y', bind: `points.${k}.y`, val: pt.y },
        { sub: 'z', bind: `points.${k}.z`, val: pt.z }
      ]);
    });

    if (parsed.r !== undefined && parsed.r !== null) {
      addRow('Poluprečnik', [{ sub: 'r', bind: 'r', val: parsed.r }]);
    }
    if (parsed.v !== undefined && parsed.v !== null) {
      addRow('Visina', [{ sub: 'v', bind: 'v', val: parsed.v }]);
    }
    if (parsed.rotAngle !== undefined) {
      addRow('Rotacija', [
        { sub: 'φ°', bind: 'rotAngle', val: parsed.rotAngle },
        { sub: 'f°', bind: 'axisAngle', val: parsed.axisAngle }
      ]);
    }
    if (parsed.xs1 !== undefined && parsed.mode === 'direction_s') {
      addRow('Pravac s', [
        { sub: "xs''°", bind: 'xs2', val: parsed.xs2 },
        { sub: "xs'°", bind: 'xs1', val: parsed.xs1 }
      ]);
    }
  }

  btnApplyParams.addEventListener('click', () => {
    if (!appState.parsed) return;
    const updated = JSON.parse(JSON.stringify(appState.parsed));
    paramsFields.querySelectorAll('input[data-bind]').forEach(inp => {
      const path = inp.dataset.bind.split('.');
      const raw = inp.value.trim();
      const val = raw === '' ? null : parseFloat(raw);
      let cur = updated;
      for (let i = 0; i < path.length - 1; i++) {
        cur = cur[path[i]];
      }
      if (val !== null && !isNaN(val)) {
        cur[path[path.length - 1]] = val;
      } else if (path[0] === 'points') {
        cur[path[path.length - 1]] = null;
      }
    });
    try {
      launchSolution(updated, true);
    } catch (err) {
      alert(err.message || 'Greška pri preračunu sa novim parametrima.');
    }
  });

  // Boot
  renderPresets();
})();
