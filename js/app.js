/* ==========================================================================
   app.js — Kontroler aplikacije (Mobile-First + Desktop):
   1) Gate pitanje: "Ko je otac?" -> prihvata hamza / Hamza
   2) Unos zadatka: čitljiv pregled koordinata, Zalijepi, pretraga rokova
   3) A3 Studio: 1 korak = 1 linija, double-tap ivice, preskakanje faza i ±5,
      bottom sheetovi za korake/alate/parametre i live A3 validacija
   ========================================================================== */

(function () {
  const G = window.KGGeom;
  const Parser = window.KGParser;
  const Presets = window.KGPresets || [];
  const Graficki = window.KGGrafickiData || null;

  // Screens
  const gateScreen = document.getElementById('gate-screen');
  const modeScreen = document.getElementById('mode-screen');
  const grafickiScreen = document.getElementById('graficki-screen');
  const inputScreen = document.getElementById('input-screen');
  const studioScreen = document.getElementById('studio-screen');

  // Mode Picker DOM
  const btnModeGraficki = document.getElementById('btn-mode-graficki');
  const btnModeTest = document.getElementById('btn-mode-test');
  const btnInputBack = document.getElementById('btn-input-back');

  // Grafički DOM
  const btnGrafickiBack = document.getElementById('btn-graficki-back');
  const btnChangeIndex = document.getElementById('btn-change-index');
  const grafickiPillCode = document.getElementById('graficki-pill-code');
  const grafickiIndexView = document.getElementById('graficki-index-view');
  const grafickiDashboardView = document.getElementById('graficki-dashboard-view');
  const grafickiIndexForm = document.getElementById('graficki-index-form');
  const grafickiIndexInput = document.getElementById('graficki-index-input');
  const grafickiIndexError = document.getElementById('graficki-index-error');
  const gidxSuggestLabel = document.getElementById('gidx-suggest-label');
  const grafickiIndexSuggestions = document.getElementById('graficki-index-suggestions');
  const gdashStudentIndex = document.getElementById('gdash-student-index');
  const gdashStudentRbr = document.getElementById('gdash-student-rbr');
  const grafickiRadTabs = document.getElementById('graficki-rad-tabs');
  const grafickiRadBanner = document.getElementById('graficki-rad-banner');
  const grafickiTasksGrid = document.getElementById('graficki-tasks-grid');

  // Gate DOM
  const gateForm = document.getElementById('gate-form');
  const gateInput = document.getElementById('gate-input');
  const gateError = document.getElementById('gate-error');

  // Input DOM
  const taskPromptHeading = document.getElementById('task-prompt-heading');
  const inputGrid = document.querySelector('.input-grid');
  const inputMain = document.querySelector('.input-main');
  const wizardHost = document.getElementById('wizard-host');
  const taskTextarea = document.getElementById('task-textarea');
  const parsePreview = document.getElementById('parse-preview');
  const inputHelper = document.getElementById('input-helper');
  const inputError = document.getElementById('input-error');
  const btnSolve = document.getElementById('btn-solve');
  const btnTextToWizard = document.getElementById('btn-text-to-wizard');
  const btnClear = document.getElementById('btn-clear');
  const btnPaste = document.getElementById('btn-paste');
  const btnOpenPresetsMobile = document.getElementById('btn-open-presets-mobile');
  const presetsList = document.getElementById('presets-list');
  const presetsCount = document.getElementById('presets-count');
  const presetSearch = document.getElementById('preset-search');
  const mviewPresetsBadge = document.getElementById('mview-presets-badge');

  // Studio DOM
  const studioBody = document.getElementById('studio-body');
  const btnBackInput = document.getElementById('btn-back-input');
  const studioTitle = document.getElementById('studio-title');
  const studioBadge = document.getElementById('studio-badge');
  const svgHost = document.getElementById('svg-host');
  const hudCursor = document.getElementById('hud-cursor');
  const hudZoom = document.getElementById('hud-zoom');

  // Topbar & Canvas overlays
  const btnNoticesPill = document.getElementById('btn-notices-pill');
  const noticesPillCount = document.getElementById('notices-pill-count');
  const btnOpenStepsTop = document.getElementById('btn-open-steps-top');
  const topStepPill = document.getElementById('top-step-pill');
  const btnMobileTools = document.getElementById('btn-mobile-tools');

  const tapFeedbackLeft = document.getElementById('tap-feedback-left');
  const tapFeedbackRight = document.getElementById('tap-feedback-right');
  const tapLabelLeft = document.getElementById('tap-label-left');
  const tapLabelRight = document.getElementById('tap-label-right');
  const tapFeedbackCenter = document.getElementById('tap-feedback-center');
  const gestureHint = document.getElementById('gesture-hint');

  const btnCanvasFocus = document.getElementById('btn-canvas-focus');
  const btnCanvasFit = document.getElementById('btn-canvas-fit');
  const btnCanvasExpand = document.getElementById('btn-canvas-expand');

  // Desktop topbar controls
  const chkGrid = document.getElementById('chk-grid');
  const chkBorder = document.getElementById('chk-border');
  const chkTools = document.getElementById('chk-tools');
  const chkDimPrev = document.getElementById('chk-dim-prev');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomFit = document.getElementById('btn-zoom-fit');
  const btnZoomFocus = document.getElementById('btn-zoom-focus');
  const btnParamsToggle = document.getElementById('btn-params-toggle');
  const btnExportSvg = document.getElementById('btn-export-svg');
  const btnPrint = document.getElementById('btn-print');

  // Inspector / Step Dock DOM
  const solveNotes = document.getElementById('solve-notes');
  const btnPhaseChip = document.getElementById('btn-phase-chip');
  const stepPhase = document.getElementById('step-phase');
  const btnToggleDetails = document.getElementById('btn-toggle-details');
  const stepDetailsBody = document.getElementById('step-details-body');
  const btnStepCounter = document.getElementById('btn-step-counter');
  const stepCounter = document.getElementById('step-counter');
  const stepTitle = document.getElementById('step-title');
  const stepToolPills = document.getElementById('step-tool-pills');
  const stepDesc = document.getElementById('step-desc');
  const stepMetrics = document.getElementById('step-metrics');

  const btnFirst = document.getElementById('btn-first');
  const btnPrev = document.getElementById('btn-prev');
  const btnPlay = document.getElementById('btn-play');
  const iconPlay = document.getElementById('icon-play');
  const iconPause = document.getElementById('icon-pause');
  const playLabel = document.getElementById('play-label');
  const btnNext = document.getElementById('btn-next');
  const btnLast = document.getElementById('btn-last');
  const btnPrevPhase = document.getElementById('btn-prev-phase');
  const btnNextPhase = document.getElementById('btn-next-phase');
  const btnSkipBack5 = document.getElementById('btn-skip-back5');
  const btnSkipFwd5 = document.getElementById('btn-skip-fwd5');
  const stepSlider = document.getElementById('step-slider');
  const phaseStrip = document.getElementById('phase-strip');
  const stepsList = document.getElementById('steps-list');
  const stepsTotalBadge = document.getElementById('steps-total-badge');

  // Desktop params drawer
  const paramsDrawer = document.getElementById('params-drawer');
  const paramsFields = document.getElementById('params-fields');
  const btnApplyParams = document.getElementById('btn-apply-params');

  // Mobile Bottom Sheets
  const sheetBackdrop = document.getElementById('sheet-backdrop');
  const stepsSheet = document.getElementById('steps-sheet');
  const sheetStepsSub = document.getElementById('sheet-steps-sub');
  const sheetPhaseChips = document.getElementById('sheet-phase-chips');
  const sheetStepsList = document.getElementById('sheet-steps-list');

  const toolsSheet = document.getElementById('tools-sheet');
  const sheetToolsSub = document.getElementById('sheet-tools-sub');
  const sheetNotices = document.getElementById('sheet-notices');
  const mchkGrid = document.getElementById('mchk-grid');
  const mchkBorder = document.getElementById('mchk-border');
  const mchkTools = document.getElementById('mchk-tools');
  const mchkDimPrev = document.getElementById('mchk-dim-prev');
  const mbtnZoomOut = document.getElementById('mbtn-zoom-out');
  const mbtnZoomIn = document.getElementById('mbtn-zoom-in');
  const mbtnZoomFit = document.getElementById('mbtn-zoom-fit');
  const mbtnZoomFocus = document.getElementById('mbtn-zoom-focus');
  const mbtnExportSvg = document.getElementById('mbtn-export-svg');
  const mbtnPrint = document.getElementById('mbtn-print');
  const mparamsFields = document.getElementById('mparams-fields');
  const mbtnApplyParams = document.getElementById('mbtn-apply-params');

  // App state
  const appState = {
    activeScreen: 'gate',
    returnScreen: 'input', // 'input' | 'graficki'
    currentStudent: null,
    activeRad: 1,
    grafickiOriginMode: 'sheet', // 'sheet' (default: exact non-overlapping A3 paper layout!) | 'centered'
    activeSlot: 1,
    slotTexts: { 1: '', 2: '' },
    presetCategory: 'all',
    presetQuery: '',
    mobileInputView: 'editor',
    parsed: null,
    solution: null,
    phases: [],
    currentStep: 0,
    playTimer: null,
    activeSheet: null, // 'steps' | 'tools' | null
    detailsExpanded: false,
    canvasExpanded: false,
    hintDismissed: false,
    tapTimers: { left: null, right: null, center: null, hint: null }
  };

  function escHtml(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function normSearch(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function haptic(ms) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms || 10);
    } catch (_) {}
  }

  function dismissGestureHint() {
    if (appState.hintDismissed) return;
    appState.hintDismissed = true;
    gestureHint.classList.add('fade-out');
  }

  function flashEdgeFeedback(zone, streakCount) {
    dismissGestureHint();
    const el = zone === 'right' ? tapFeedbackRight : tapFeedbackLeft;
    const lbl = zone === 'right' ? tapLabelRight : tapLabelLeft;
    lbl.textContent = zone === 'right' ? `+${streakCount}` : `−${streakCount}`;

    el.classList.remove('active');
    void el.offsetWidth;
    el.classList.add('active');

    clearTimeout(appState.tapTimers[zone]);
    appState.tapTimers[zone] = setTimeout(() => {
      el.classList.remove('active');
    }, 520);
  }

  function flashCenterFeedback(mode) {
    dismissGestureHint();
    tapFeedbackCenter.textContent = mode === 'focus' ? 'Fokus crteža' : 'Cijeli A3 papir';
    tapFeedbackCenter.classList.remove('active');
    void tapFeedbackCenter.offsetWidth;
    tapFeedbackCenter.classList.add('active');
    clearTimeout(appState.tapTimers.center);
    appState.tapTimers.center = setTimeout(() => {
      tapFeedbackCenter.classList.remove('active');
    }, 750);
  }

  // Initialize A3 renderer with touch & double-tap callbacks
  const renderer = window.KGRenderer.create(svgHost, {
    onCursorMove(xMm, yMm) {
      if (xMm >= 0 && xMm <= G.A3_W && yMm >= 0 && yMm <= G.A3_H) {
        hudCursor.textContent = `X ${G.fmt(xMm)} · Y ${G.fmt(yMm)} mm`;
      } else {
        hudCursor.textContent = 'Van papira';
      }
    },
    onZoomChange(pct) {
      hudZoom.textContent = `${pct}%`;
    },
    onEdgeDoubleTap(zone, streakCount) {
      if (!appState.solution) return;
      stopPlay();
      const delta = zone === 'right' ? 1 : -1;
      const nextStep = G.clamp(appState.currentStep + delta, 0, appState.solution.steps.length);
      if (nextStep !== appState.currentStep) {
        goToStep(nextStep);
        haptic(10);
      } else {
        haptic(25);
      }
      flashEdgeFeedback(zone, streakCount);
    },
    onCenterDoubleTap(mode) {
      haptic(8);
      flashCenterFeedback(mode);
    }
  });

  function showScreen(name) {
    stopPlay();
    closeSheets();
    appState.activeScreen = name;
    gateScreen.classList.toggle('screen-active', name === 'gate');
    if (modeScreen) modeScreen.classList.toggle('screen-active', name === 'mode');
    if (grafickiScreen) grafickiScreen.classList.toggle('screen-active', name === 'graficki');
    inputScreen.classList.toggle('screen-active', name === 'input');
    studioScreen.classList.toggle('screen-active', name === 'studio');

    if (name === 'studio') {
      const backLabel = btnBackInput && btnBackInput.querySelector('span');
      if (backLabel) {
        backLabel.textContent = appState.returnScreen === 'graficki' ? 'Grafički' : 'Zadaci';
      }
      if (!appState.hintDismissed) {
        gestureHint.classList.remove('fade-out');
        clearTimeout(appState.tapTimers.hint);
        appState.tapTimers.hint = setTimeout(() => dismissGestureHint(), 4800);
      }
    }
  }

  // ==================== 1. GATE LOGIC ("Ko je otac?") ====================
  gateForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const ans = (gateInput.value || '').trim();
    if (ans === 'hamza' || ans === 'Hamza' || ans.toLowerCase() === 'hamza') {
      gateError.textContent = '';
      haptic(12);
      showScreen('mode');
    } else {
      gateError.textContent = 'Netačan odgovor. Pokušaj ponovo.';
      haptic(30);
      gateInput.classList.remove('shake');
      void gateInput.offsetWidth;
      gateInput.classList.add('shake');
      gateInput.select();
    }
  });

  // ==================== 1B. MODE PICKER ("Šta danas radimo?") ====================
  if (btnModeGraficki) {
    btnModeGraficki.addEventListener('click', () => {
      haptic(10);
      showScreen('graficki');
      if (appState.currentStudent) {
        showGrafickiDashboard(appState.currentStudent);
      } else {
        showGrafickiIndexEntry();
      }
    });
  }

  if (btnModeTest) {
    btnModeTest.addEventListener('click', () => {
      haptic(10);
      appState.returnScreen = 'input';
      showScreen('input');
    });
  }

  if (btnInputBack) {
    btnInputBack.addEventListener('click', () => {
      haptic(8);
      showScreen('mode');
    });
  }

  // ==================== 1C. GRAFIČKI RADOVI (INDEX LOOKUP & DASHBOARD) ====================
  function showGrafickiIndexEntry() {
    if (!grafickiIndexView || !grafickiDashboardView) return;
    grafickiIndexView.classList.remove('hidden');
    grafickiDashboardView.classList.add('hidden');
    if (btnChangeIndex) btnChangeIndex.classList.add('hidden');
    if (grafickiIndexError) grafickiIndexError.textContent = '';
    renderIndexSuggestions(grafickiIndexInput ? grafickiIndexInput.value : '');
    if (grafickiIndexInput) {
      setTimeout(() => grafickiIndexInput.focus(), 60);
    }
  }

  function renderIndexSuggestions(query) {
    if (!grafickiIndexSuggestions || !Graficki) return;
    const q = String(query || '').trim();
    let list;
    if (!q) {
      const defaults = ['II-6/26', 'III-7/26', 'I-26/26', 'II-1/26', 'I-1/26', 'III-18/26'];
      list = defaults.map(k => Graficki.STUDENTS[k]).filter(Boolean);
      if (gidxSuggestLabel) gidxSuggestLabel.textContent = 'Primjeri indeksa (ili počni kucati svoj):';
    } else {
      list = Graficki.searchStudents(q, 10);
      if (gidxSuggestLabel) {
        gidxSuggestLabel.textContent = list.length
          ? `Pronađeni indeksi (${list.length}):`
          : 'Nema poklapanja — provjeri format npr. II-6/26';
      }
    }
    grafickiIndexSuggestions.innerHTML = '';
    list.forEach(st => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gidx-chip';
      btn.textContent = st.index;
      btn.addEventListener('click', () => {
        if (grafickiIndexInput) grafickiIndexInput.value = st.index;
        selectStudent(st);
        haptic(10);
      });
      grafickiIndexSuggestions.appendChild(btn);
    });
  }

  function selectStudent(student) {
    appState.currentStudent = student;
    try { localStorage.setItem('kg_last_index', student.index); } catch (_) {}
    showGrafickiDashboard(student);
  }

  function showGrafickiDashboard(student) {
    if (!grafickiIndexView || !grafickiDashboardView || !Graficki) return;
    grafickiIndexView.classList.add('hidden');
    grafickiDashboardView.classList.remove('hidden');
    if (btnChangeIndex) btnChangeIndex.classList.remove('hidden');
    if (grafickiPillCode) grafickiPillCode.textContent = student.index;
    if (gdashStudentIndex) gdashStudentIndex.textContent = student.index;
    if (gdashStudentRbr) gdashStudentRbr.textContent = `R.br. ${student.rbr}`;

    renderGrafickiRadTabs();
    renderGrafickiRadContent();
  }

  function renderGrafickiRadTabs() {
    if (!grafickiRadTabs || !Graficki || !appState.currentStudent) return;
    grafickiRadTabs.innerHTML = '';
    Graficki.RADOVI_META.forEach(rad => {
      const count = (appState.currentStudent.radovi[String(rad.num)] || []).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `grad-tab${appState.activeRad === rad.num ? ' active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(appState.activeRad === rad.num));
      btn.innerHTML = `<span>${escHtml(rad.shortLabel)}</span><span class="grad-tab-count">${count}</span>`;
      btn.addEventListener('click', () => {
        appState.activeRad = rad.num;
        haptic(8);
        renderGrafickiRadTabs();
        renderGrafickiRadContent();
      });
      grafickiRadTabs.appendChild(btn);
    });
  }

  function renderGrafickiRadContent() {
    if (!Graficki || !appState.currentStudent || !grafickiRadBanner || !grafickiTasksGrid) return;
    const radMeta = Graficki.RADOVI_META.find(r => r.num === appState.activeRad);
    const items = Graficki.getStudentTasksForRad(appState.currentStudent, appState.activeRad);
    if (!radMeta) return;

    const originExpl = appState.grafickiOriginMode === 'sheet'
      ? '✓ Provjereno za tvoj A3 list: crteži se ne sijeku međusobno i ne ulaze u zaglavlje (180 × 55.25 mm). Korak 1 i 2 pokazuju mjerenje O(ox, oy).'
      : 'Centrirano za vježbanje jednog zadatka (iznad zaglavlja 55.25 mm). Za crtanje na hameru za predaju prebaci na "Pozicija na A3 listu".';

    grafickiRadBanner.innerHTML = `
      <div class="grad-banner-title">${escHtml(radMeta.label)} — ${escHtml(radMeta.chapter)}</div>
      <div class="grad-banner-note">${escHtml(radMeta.sheetNote)}</div>
      <div class="grad-banner-origin">📐 ${escHtml(originExpl)}</div>
    `;

    grafickiTasksGrid.innerHTML = '';
    items.forEach(entry => {
      const t = entry.task;
      const card = document.createElement('article');
      card.className = 'gtask-card';
      if (!t) {
        card.innerHTML = `<div class="gtask-title">Zadatak ${escHtml(entry.taskKey)}</div><div class="gtask-warn">Zadatak nije pronađen u bazi.</div>`;
        grafickiTasksGrid.appendChild(card);
        return;
      }

      const useOrigin = appState.grafickiOriginMode === 'sheet'
        ? { ox: entry.slot.ox, oy: entry.slot.oy }
        : (entry.centeredOrigin || { ox: t.origin.ox, oy: t.origin.oy });

      card.innerHTML = `
        <div class="gtask-top">
          <span class="gtask-id">Zadatak ${escHtml(t.id)}</span>
          <span class="gtask-slot">${escHtml(entry.slot.pos)}</span>
        </div>
        <h3 class="gtask-title">${escHtml(t.title.replace(/^Zadatak\s+[\d.]+\s*[—–-]\s*/i, ''))}</h3>
        <p class="gtask-desc">${escHtml(t.desc)}</p>
        <div class="gtask-meta-row">
          <span class="gtask-origin-chip">Ishodište O(${useOrigin.ox}, ${useOrigin.oy}) mm</span>
        </div>
        ${t.scanMissing ? `<div class="gtask-warn">⚠ Ova stranica je nedostajala u skeniranom PDF-u zbirke — koristi se standardni predložak zadatka; provjeri tačne brojeve u svojoj štampanoj zbirci.</div>` : ''}
        <button type="button" class="btn-primary gtask-launch">
          <span>Nacrtaj korak po korak</span>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
        </button>
      `;

      card.querySelector('.gtask-launch').addEventListener('click', () => {
        haptic(10);
        launchGrafickiTask(entry, useOrigin);
      });
      grafickiTasksGrid.appendChild(card);
    });
  }

  function launchGrafickiTask(entry, useOrigin) {
    const t = entry.task;
    if (!t) return;
    appState.returnScreen = 'graficki';

    try {
      let parsed;
      if (t.presetText) {
        parsed = Parser.parse(t.presetText);
        if (parsed.errors && parsed.errors.length) {
          throw new Error(parsed.errors.join('; '));
        }
        parsed.origin = { ox: useOrigin.ox, oy: useOrigin.oy };
        parsed.label = `${t.title}`;
      } else if (t.parsedDirect) {
        parsed = JSON.parse(JSON.stringify(t.parsedDirect));
        parsed.origin = { ox: useOrigin.ox, oy: useOrigin.oy };
        parsed.label = `${t.title}`;
      } else {
        parsed = {
          type: 'graficki_task',
          grafickiId: t.id,
          label: t.title,
          origin: { ox: useOrigin.ox, oy: useOrigin.oy },
          warnings: t.scanMissing
            ? ['Stranica ovog zadatka nedostajala je u skeniranom PDF-u zbirke — provjeri tačne koordinate u štampanoj zbirci.']
            : [],
          notes: [
            `${entry.radMeta.label} · ${entry.slot.pos} · Indeks ${appState.currentStudent ? appState.currentStudent.index : ''}`
          ]
        };
      }
      if (!parsed.notes) parsed.notes = [];
      if (t.presetText || t.parsedDirect) {
        parsed.notes.unshift(`${entry.radMeta.label} · ${entry.slot.pos} · Zadatak ${t.id}`);
      }
      launchSolution(parsed, false);
    } catch (err) {
      alert(err.message || `Greška pri pokretanju zadatka ${t.id}.`);
    }
  }

  if (btnGrafickiBack) {
    btnGrafickiBack.addEventListener('click', () => {
      haptic(8);
      showScreen('mode');
    });
  }

  if (btnChangeIndex) {
    btnChangeIndex.addEventListener('click', () => {
      haptic(8);
      showGrafickiIndexEntry();
    });
  }

  if (grafickiIndexInput) {
    grafickiIndexInput.addEventListener('input', () => {
      if (grafickiIndexError) grafickiIndexError.textContent = '';
      renderIndexSuggestions(grafickiIndexInput.value);
    });
  }

  if (grafickiIndexForm) {
    grafickiIndexForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!Graficki) return;
      const raw = (grafickiIndexInput.value || '').trim();
      if (!raw) {
        grafickiIndexError.textContent = 'Upiši broj indeksa (npr. II-6/26).';
        haptic(25);
        return;
      }
      const student = Graficki.findStudent(raw);
      if (!student) {
        const norm = Graficki.normalizeIndex(raw);
        grafickiIndexError.textContent = `Indeks "${norm}" nije pronađen na spisku za 2026./2027. Provjeri oznaku (npr. II-6/26, III-7/26, I-26/26).`;
        haptic(30);
        grafickiIndexInput.classList.remove('shake');
        void grafickiIndexInput.offsetWidth;
        grafickiIndexInput.classList.add('shake');
        return;
      }
      grafickiIndexError.textContent = '';
      grafickiIndexInput.value = student.index;
      haptic(12);
      selectStudent(student);
    });
  }

  document.querySelectorAll('.gorig-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.grafickiOriginMode = btn.dataset.omode;
      document.querySelectorAll('.gorig-btn').forEach(b => b.classList.toggle('active', b === btn));
      haptic(8);
      renderGrafickiRadContent();
    });
  });

  // Pre-fill last used index if stored
  try {
    const savedIdx = localStorage.getItem('kg_last_index');
    if (savedIdx && grafickiIndexInput && Graficki && Graficki.findStudent(savedIdx)) {
      grafickiIndexInput.value = savedIdx;
    }
  } catch (_) {}

  // ==================== 2. TASK INPUT & PRESETS ====================
  function updateSlotDots() {
    [1, 2].forEach(slot => {
      const dot = document.querySelector(`[data-slot-dot="${slot}"]`);
      if (dot) {
        const hasVal = Boolean((appState.slotTexts[slot] || '').trim());
        dot.classList.toggle('filled', hasVal);
      }
    });
  }

  function setMobileInputView(view) {
    appState.mobileInputView = view;
    if (inputGrid) inputGrid.dataset.activeMview = view;
    if (inputMain && (view === 'wizard' || view === 'editor')) {
      inputMain.dataset.editorMode = view;
      document.querySelectorAll('.dmode-tab').forEach(b => {
        const active = b.dataset.dmode === view;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
    }
    document.querySelectorAll('.mview-tab').forEach(btn => {
      const active = btn.dataset.mview === view;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  document.querySelectorAll('.mview-tab').forEach(btn => {
    btn.addEventListener('click', () => setMobileInputView(btn.dataset.mview));
  });

  document.querySelectorAll('.dmode-tab').forEach(btn => {
    btn.addEventListener('click', () => setMobileInputView(btn.dataset.dmode));
  });

  if (btnOpenPresetsMobile) {
    btnOpenPresetsMobile.addEventListener('click', () => setMobileInputView('presets'));
  }

  document.querySelectorAll('.slot-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.slotTexts[appState.activeSlot] = taskTextarea.value;
      appState.activeSlot = Number(btn.dataset.slot);
      document.querySelectorAll('.slot-btn').forEach(b => {
        const isActive = b === btn;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', String(isActive));
      });
      taskPromptHeading.textContent = appState.activeSlot === 1
        ? 'Šta si dobio u prvom zadatku?'
        : 'Šta si dobio u drugom zadatku?';
      taskTextarea.value = appState.slotTexts[appState.activeSlot] || '';
      inputError.textContent = '';
      updateSlotDots();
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

  if (presetSearch) {
    presetSearch.addEventListener('input', () => {
      appState.presetQuery = presetSearch.value.trim();
      renderPresets();
    });
  }

  function renderPresets() {
    if (mviewPresetsBadge) mviewPresetsBadge.textContent = String(Presets.length);
    const q = normSearch(appState.presetQuery);
    const filtered = Presets.filter(p => {
      if (appState.presetCategory !== 'all' && p.category !== appState.presetCategory) return false;
      if (!q) return true;
      const hay = normSearch(`${p.title} ${p.source} ${p.text}`);
      return hay.includes(q);
    });

    presetsCount.textContent = `${filtered.length} / ${Presets.length}`;
    presetsList.innerHTML = '';

    if (!filtered.length) {
      presetsList.innerHTML = `<div class="presets-empty">Nema zadataka za "${escHtml(appState.presetQuery)}".</div>`;
      return;
    }

    filtered.forEach(p => {
      const card = document.createElement('div');
      card.className = 'preset-card';
      const catMeta = {
        transformacija: ['Oblast 4', 'cat-4'],
        projiciranje: ['Oblast 5', 'cat-5'],
        zbirka_obla: ['Obla · PDF', 'cat-obla'],
        zbirka_rogljasta: ['Rogljasta · PDF', 'cat-rog']
      };
      const [catLabel, catClass] = catMeta[p.category] || ['Zadatak', 'cat-5'];

      card.innerHTML = `
        <button type="button" class="preset-card-body">
          <div class="preset-card-top">
            <span class="preset-cat ${catClass}">${catLabel}</span>
            <span class="preset-src">${escHtml(p.source)}</span>
          </div>
          <div class="preset-title">${escHtml(p.title)}</div>
          <div class="preset-excerpt">${escHtml(p.text)}</div>
        </button>
        <div class="preset-card-foot">
          <button type="button" class="preset-act-load">Učitaj tekst</button>
          <button type="button" class="preset-act-run">
            <span>Crtaj odmah</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>
      `;

      const loadPreset = () => {
        taskTextarea.value = p.text;
        appState.slotTexts[appState.activeSlot] = p.text;
        inputError.textContent = '';
        updateSlotDots();
        updateParsePreview();
        setMobileInputView('editor');
        haptic(8);
      };

      card.querySelector('.preset-card-body').addEventListener('click', loadPreset);
      card.querySelector('.preset-act-load').addEventListener('click', loadPreset);
      card.querySelector('.preset-act-run').addEventListener('click', () => {
        appState.returnScreen = 'input';
        if (p.parsed) {
          taskTextarea.value = p.text;
          appState.slotTexts[appState.activeSlot] = p.text;
          updateSlotDots();
          launchSolution(JSON.parse(JSON.stringify(p.parsed)), false);
          haptic(10);
          return;
        }
        loadPreset();
        triggerSolve();
      });

      presetsList.appendChild(card);
    });
  }

  function updateParsePreview() {
    const raw = taskTextarea.value.trim();
    if (inputHelper) inputHelper.classList.toggle('hidden', Boolean(raw));

    if (!raw) {
      parsePreview.classList.add('hidden');
      parsePreview.innerHTML = '';
      return;
    }

    const parsed = Parser.parse(raw);
    const ptKeys = Object.keys(parsed.points || {});
    const hasErr = parsed.type === 'unknown' || (parsed.errors && parsed.errors.length > 0);
    const hasWarn = !hasErr && (parsed.warnings && parsed.warnings.length > 0);
    const statusClass = hasErr ? 'is-err' : (hasWarn ? 'is-warn' : 'is-ok');
    const statusText = hasErr ? 'Nepotpun unos' : (hasWarn ? 'Spremno uz napomenu' : 'Spremno za A3');

    const chips = [];
    chips.push(`<span class="pchip pchip-origin"><strong>O</strong>(${parsed.origin.ox}, ${parsed.origin.oy}) mm</span>`);
    if (parsed.planeE) {
      chips.push(`<span class="pchip"><strong>E</strong>(${parsed.planeE.ex}, ${parsed.planeE.ey}, ${parsed.planeE.ez})</span>`);
    }
    ptKeys.filter(k => k !== 'E').slice(0, 8).forEach(k => {
      const pt = parsed.points[k];
      const f = v => (v === null ? '—' : (v === Infinity ? '∞' : v));
      chips.push(`<span class="pchip"><strong>${escHtml(k)}</strong>(${f(pt.x)}, ${f(pt.y)}, ${f(pt.z)})</span>`);
    });
    if (parsed.r) chips.push(`<span class="pchip"><strong>r</strong> = ${parsed.r} mm</span>`);
    if (parsed.v) chips.push(`<span class="pchip"><strong>v</strong> = ${parsed.v} mm</span>`);
    if (parsed.rotAngle !== undefined) chips.push(`<span class="pchip"><strong>φ</strong> = ${parsed.rotAngle}°</span>`);

    const msgs = [];
    (parsed.errors || []).forEach(t => msgs.push(`<div class="pmsg err">✗ ${escHtml(t)}</div>`));
    (parsed.warnings || []).forEach(t => msgs.push(`<div class="pmsg warn">⚠ ${escHtml(t)}</div>`));
    (parsed.notes || []).forEach(t => msgs.push(`<div class="pmsg info">ℹ ${escHtml(t)}</div>`));

    parsePreview.className = `parse-preview ${statusClass}`;
    parsePreview.innerHTML = `
      <div class="pp-head">
        <span class="pp-status">${statusText}</span>
        <span class="pp-label">${escHtml(parsed.label)}</span>
      </div>
      <div class="preview-chips">${chips.join('')}</div>
      ${msgs.length ? `<div class="pp-msgs">${msgs.join('')}</div>` : ''}
    `;
    parsePreview.classList.remove('hidden');
  }

  taskTextarea.addEventListener('input', () => {
    appState.slotTexts[appState.activeSlot] = taskTextarea.value;
    inputError.textContent = '';
    updateSlotDots();
    updateParsePreview();
  });

  btnClear.addEventListener('click', () => {
    taskTextarea.value = '';
    appState.slotTexts[appState.activeSlot] = '';
    inputError.textContent = '';
    updateSlotDots();
    updateParsePreview();
    taskTextarea.focus();
  });

  if (btnPaste) {
    btnPaste.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard || !navigator.clipboard.readText) {
          throw new Error('Clipboard API nedostupan');
        }
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          taskTextarea.value = text.trim();
          appState.slotTexts[appState.activeSlot] = taskTextarea.value;
          inputError.textContent = '';
          updateSlotDots();
          updateParsePreview();
          haptic(10);
          const span = btnPaste.querySelector('span');
          if (span) {
            span.textContent = 'Zalijepljeno';
            setTimeout(() => { span.textContent = 'Zalijepi'; }, 1400);
          }
        } else {
          inputError.textContent = 'Memorija (clipboard) je prazna.';
        }
      } catch (_) {
        taskTextarea.focus();
        inputError.textContent = 'Zadrži prst u polju iznad i klikni "Paste / Zalijepi".';
      }
    });
  }

  // ==================== 3. SOLVE ROUTER ====================
  function runSolver(parsed) {
    let sol;
    if (parsed.type === 'graficki_task' && Graficki) {
      const baseTask = Graficki.TASKS[parsed.grafickiId];
      if (!baseTask) throw new Error(`Grafički zadatak ${parsed.grafickiId} nije pronađen.`);
      const taskCopy = Object.assign({}, baseTask, {
        origin: parsed.origin || baseTask.origin
      });
      const solverName = taskCopy.spec && taskCopy.spec.solver;
      if ((solverName === 'ch6' || solverName === 'ch7') && window.KGSolverGrafickiSections) {
        sol = window.KGSolverGrafickiSections.solve(taskCopy);
      } else if (window.KGSolverGrafickiBasic) {
        sol = window.KGSolverGrafickiBasic.solve(taskCopy);
      } else {
        throw new Error('Solver za grafičke radove nije učitan.');
      }
      return window.KGStepBuilder && window.KGStepBuilder.trimAxesToContent
        ? window.KGStepBuilder.trimAxesToContent(sol, 5)
        : sol;
    }
    if (parsed.type === 'pdf_task' && window.KGSolverPDF) {
      sol = window.KGSolverPDF.solve(parsed);
      return window.KGStepBuilder && window.KGStepBuilder.trimAxesToContent
        ? window.KGStepBuilder.trimAxesToContent(sol, 5)
        : sol;
    }
    if (
      parsed.type === 'double_transformation' ||
      parsed.type === 'single_transformation' ||
      parsed.type === 'rotation_frontala' ||
      parsed.type === 'rotation_horizontala'
    ) {
      sol = window.KGSolverTransformacija.solve(parsed);
      return window.KGStepBuilder && window.KGStepBuilder.trimAxesToContent
        ? window.KGStepBuilder.trimAxesToContent(sol, 5)
        : sol;
    }
    if (
      parsed.type === 'solid_in_plane' ||
      parsed.type === 'cube_edge_line' ||
      parsed.type === 'solid_edge_line' ||
      parsed.type === 'pyramid_axis_sv' ||
      parsed.type === 'tetrahedron_edge_line' ||
      parsed.type === 'cone_cylinder_plane'
    ) {
      sol = window.KGSolverProjiciranje.solve(parsed);
      return window.KGStepBuilder && window.KGStepBuilder.trimAxesToContent
        ? window.KGStepBuilder.trimAxesToContent(sol, 5)
        : sol;
    }
    throw new Error('Nisam prepoznao tip zadatka. Provjeri podatke ili koristi "Brzi unos".');
  }

  function autoCenterOrigin() {
    if (!appState.parsed || !appState.solution) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    appState.solution.steps.forEach(st => {
      if (st.ignoreInBBox) return;
      const p = st.prim;
      if (!p) return;
      [['x1', 'y1'], ['x2', 'y2'], ['x', 'y'], ['cx', 'cy']].forEach(([a, b]) => {
        if (p[a] !== undefined && isFinite(p[a]) && isFinite(p[b])) {
          if (p[a] < minX) minX = p[a];
          if (p[b] < minY) minY = p[b];
          if (p[a] > maxX) maxX = p[a];
          if (p[b] > maxY) maxY = p[b];
        }
      });
      if (p.type === 'path' && Array.isArray(p.pts)) {
        p.pts.forEach(pt => {
          if (isFinite(pt.x) && isFinite(pt.y)) {
            if (pt.x < minX) minX = pt.x;
            if (pt.y < minY) minY = pt.y;
            if (pt.x > maxX) maxX = pt.x;
            if (pt.y > maxY) maxY = pt.y;
          }
        });
      }
    });
    if (!isFinite(minX)) return;
    // Target center of usable A3 inside ISO border (20..415 x 5..292)
    const targetCx = (20 + 415) / 2;
    const targetCy = (5 + 292) / 2;
    const curCx = (minX + maxX) / 2;
    const curCy = (minY + maxY) / 2;
    const dx = Math.round(targetCx - curCx);
    const dySvg = Math.round(targetCy - curCy);
    const updated = JSON.parse(JSON.stringify(appState.parsed));
    updated.origin.ox = Math.round(updated.origin.ox + dx);
    updated.origin.oy = Math.round(updated.origin.oy - dySvg);
    launchSolution(updated, true);
    closeSheets();
    haptic(12);
  }

  function renderNotices(list, canAutoFit) {
    const deduped = list.filter((n, i) => list.findIndex(m => m.text === n.text) === i);
    const html = deduped
      .map(n => `<div class="pmsg ${n.level}">${n.level === 'warn' ? '⚠' : 'ℹ'} ${escHtml(n.text)}</div>`)
      .join('') + (canAutoFit ? `<button type="button" class="btn-autofit">Auto-centriraj crtež na A3</button>` : '');

    solveNotes.innerHTML = html;
    solveNotes.classList.toggle('hidden', !deduped.length);

    if (sheetNotices) {
      sheetNotices.innerHTML = html;
      sheetNotices.classList.toggle('hidden', !deduped.length);
    }

    document.querySelectorAll('.btn-autofit').forEach(btn => {
      btn.addEventListener('click', autoCenterOrigin);
    });

    if (btnNoticesPill && noticesPillCount) {
      const warnCount = deduped.filter(n => n.level === 'warn').length;
      const count = warnCount || deduped.length;
      noticesPillCount.textContent = String(count);
      btnNoticesPill.classList.toggle('hidden', !deduped.length);
      btnNoticesPill.classList.toggle('is-info', !warnCount && deduped.length > 0);
    }
  }

  function computePhases(steps) {
    const phases = [];
    steps.forEach((s, idx) => {
      const stepNum = idx + 1;
      const last = phases[phases.length - 1];
      if (!last || last.name !== s.phase) {
        phases.push({ name: s.phase, startStep: stepNum, endStep: stepNum, count: 1 });
      } else {
        last.endStep = stepNum;
        last.count += 1;
      }
    });
    return phases;
  }

  function buildPhaseChips(container, closeAfter) {
    if (!container) return;
    container.innerHTML = '';
    appState.phases.forEach((ph, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'phase-chip';
      btn.dataset.phaseIdx = idx;
      btn.innerHTML = `<span class="phase-chip-name">${escHtml(ph.name)}</span><span class="phase-chip-range">${ph.startStep}–${ph.endStep}</span>`;
      btn.addEventListener('click', () => {
        stopPlay();
        goToStep(ph.startStep);
        haptic(8);
        if (closeAfter) closeSheets();
      });
      container.appendChild(btn);
    });
  }

  function buildStepsListInto(olEl, steps, closeAfter) {
    if (!olEl) return;
    olEl.innerHTML = '';
    let lastPhase = null;

    steps.forEach((s, idx) => {
      if (s.phase !== lastPhase) {
        lastPhase = s.phase;
        const head = document.createElement('li');
        head.className = 'step-phase-divider';
        head.textContent = s.phase;
        olEl.appendChild(head);
      }

      const li = document.createElement('li');
      li.className = 'step-row';
      li.dataset.step = idx + 1;
      li.innerHTML = `
        <span class="step-row-idx">${s.index}</span>
        <span class="step-row-kind">${escHtml(s.kindLabel)}</span>
        <span class="step-row-text">${escHtml(s.title)}</span>
      `;
      li.addEventListener('click', () => {
        stopPlay();
        goToStep(idx + 1);
        haptic(8);
        if (closeAfter) closeSheets();
      });
      olEl.appendChild(li);
    });
  }

  function launchSolution(parsed, preserveStep) {
    const sol = runSolver(parsed);
    appState.parsed = parsed;
    appState.solution = sol;
    appState.phases = computePhases(sol.steps);

    // Provjera: sve što se crta mora stati na A3 (420×297)
    let outside = 0;
    sol.steps.forEach(st => {
      if (st.ignoreInBBox) return;
      const p = st.prim;
      if (!p) return;
      [['x1', 'y1'], ['x2', 'y2'], ['x', 'y'], ['cx', 'cy']].forEach(([a, b]) => {
        if (p[a] !== undefined && (p[a] < 0 || p[a] > G.A3_W || p[b] < 0 || p[b] > G.A3_H)) outside++;
      });
      if (p.type === 'path' && Array.isArray(p.pts)) {
        if (p.pts.some(pt => pt.x < 0 || pt.x > G.A3_W || pt.y < 0 || pt.y > G.A3_H)) outside++;
      }
    });

    const notices = [];
    (parsed.warnings || []).forEach(t => notices.push({ level: 'warn', text: t }));
    (sol.notes || []).filter(n => n.level === 'warn').forEach(n => notices.push(n));
    (parsed.notes || []).forEach(t => notices.push({ level: 'info', text: t }));
    if (outside) {
      notices.push({ level: 'warn', text: `${outside} elemenata crteža izlazi izvan A3 formata — pomjeri ishodište O ili klikni Auto-centriraj.` });
    }
    renderNotices(notices, outside > 0);

    studioTitle.textContent = sol.title || parsed.label;
    studioBadge.textContent = `O(${parsed.origin.ox}, ${parsed.origin.oy}) · ${sol.steps.length} koraka`;
    stepsTotalBadge.textContent = `${sol.steps.length} poteza`;
    if (sheetStepsSub) sheetStepsSub.textContent = `${appState.phases.length} faza · ${sol.steps.length} poteza (1 korak = 1 linija)`;
    if (sheetToolsSub) sheetToolsSub.textContent = `O(${parsed.origin.ox}, ${parsed.origin.oy}) mm · Format A3`;

    stepSlider.min = 0;
    stepSlider.max = sol.steps.length;

    renderer.setData(sol.steps, { title: sol.title, origin: parsed.origin });
    buildPhaseChips(phaseStrip, false);
    buildPhaseChips(sheetPhaseChips, true);
    buildStepsListInto(stepsList, sol.steps, false);
    buildStepsListInto(sheetStepsList, sol.steps, true);
    buildParamsDrawer(parsed, paramsFields);
    buildParamsDrawer(parsed, mparamsFields);

    const targetStep = preserveStep ? G.clamp(appState.currentStep, 1, sol.steps.length) : 1;
    goToStep(targetStep);
    showScreen('studio');
  }

  function triggerSolve() {
    const raw = taskTextarea.value.trim();
    if (!raw) {
      inputError.textContent = 'Prvo upiši tekst zadatka ili izaberi gotov rok iz kartice "Rokovi & Vježbe".';
      return;
    }
    try {
      const parsed = Parser.parse(raw);
      if (parsed.errors && parsed.errors.length) {
        inputError.innerHTML = parsed.errors.map(t => '✗ ' + escHtml(t)).join('<br>');
        return;
      }
      inputError.textContent = '';
      appState.returnScreen = 'input';
      launchSolution(parsed, false);
    } catch (err) {
      inputError.textContent = err.message || 'Greška pri rješavanju zadatka.';
    }
  }

  btnSolve.addEventListener('click', triggerSolve);

  // ==================== 4. STUDIO STEP ENGINE & SKIPPING ====================
  function updatePhaseHighlights(stepNum) {
    const activePhaseIdx = appState.phases.findIndex(ph => stepNum >= ph.startStep && stepNum <= ph.endStep);
    [phaseStrip, sheetPhaseChips].forEach(container => {
      if (!container) return;
      container.querySelectorAll('.phase-chip').forEach(btn => {
        const idx = Number(btn.dataset.phaseIdx);
        btn.classList.toggle('active', idx === activePhaseIdx);
        btn.classList.toggle('done', activePhaseIdx !== -1 && idx < activePhaseIdx);
      });
      const activeBtn = container.querySelector('.phase-chip.active');
      if (activeBtn) {
        activeBtn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      }
    });
  }

  function goToStep(n) {
    if (!appState.solution) return;
    const total = appState.solution.steps.length;
    const clamped = G.clamp(n, 0, total);
    appState.currentStep = clamped;

    renderer.setStep(clamped);
    stepSlider.value = clamped;

    // Update slider fill progress CSS variable
    const pct = total > 0 ? (clamped / total) * 100 : 0;
    stepSlider.style.setProperty('--slider-pct', `${pct}%`);

    stepCounter.textContent = `${clamped} / ${total}`;
    if (topStepPill) topStepPill.textContent = `${clamped} / ${total}`;

    if (clamped === 0) {
      stepPhase.textContent = 'PRIPREMA A3';
      stepTitle.textContent = 'Prazan A3 papir (420 × 297 mm)';
      stepDesc.textContent = 'Tapni "Dalje" ili 2× tapni desnu ivicu papira za prvi potez.';
      stepMetrics.innerHTML = '';
      if (stepToolPills) { stepToolPills.innerHTML = ''; stepToolPills.classList.add('hidden'); }
    } else {
      const s = appState.solution.steps[clamped - 1];
      stepPhase.textContent = s.phase;
      stepTitle.textContent = `${s.index}. ${s.title}`;
      stepDesc.textContent = s.desc;
      stepMetrics.innerHTML = (s.metrics || []).map(m => `
        <div class="metric-box">
          <span class="metric-label">${escHtml(m.label)}</span>
          <span class="metric-val">${escHtml(m.val)}</span>
        </div>
      `).join('');

      if (stepToolPills) {
        const pills = [];
        const g = s.guide || {};
        if (s.prim && (s.prim.type === 'arc' || s.prim.type === 'circle')) {
          pills.push(`<span class="tpill tpill-compass">Šestar · r = ${G.fmt(s.prim.r)} mm</span>`);
        }
        if (g.measure) {
          pills.push(`<span class="tpill tpill-measure">${escHtml(g.measure.label || 'Prenesi mjeru')}</span>`);
        }
        if (g.parallel) {
          pills.push(`<span class="tpill tpill-ref">${escHtml(g.parallel.label || '∥ Referenca')}</span>`);
        }
        if (g.perp) {
          pills.push(`<span class="tpill tpill-ref">Trokut 90° · ${escHtml(g.perp.label || '⊥')}</span>`);
        }
        if (!pills.length && g.tool === 'ruler') {
          pills.push(`<span class="tpill tpill-ruler">Lenjir</span>`);
        }
        stepToolPills.innerHTML = pills.join('');
        stepToolPills.classList.toggle('hidden', !pills.length);
      }
    }

    // Button disabled states
    btnPrev.disabled = clamped <= 0;
    btnFirst.disabled = clamped <= 0;
    btnSkipBack5.disabled = clamped <= 0;
    btnPrevPhase.disabled = clamped <= 0;
    btnNext.disabled = clamped >= total;
    btnLast.disabled = clamped >= total;
    btnSkipFwd5.disabled = clamped >= total;
    btnNextPhase.disabled = clamped >= total;

    // Highlight active row in both desktop & sheet lists
    [stepsList, sheetStepsList].forEach(olEl => {
      if (!olEl) return;
      olEl.querySelectorAll('.step-row').forEach(li => {
        const sNum = Number(li.dataset.step);
        li.classList.toggle('current', sNum === clamped);
        li.classList.toggle('done', sNum < clamped);
      });
    });

    const activeLi = stepsList.querySelector(`.step-row[data-step="${clamped}"]`);
    if (activeLi && window.innerWidth >= 960) {
      activeLi.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    updatePhaseHighlights(clamped);
  }

  function goToPrevPhase() {
    if (!appState.solution || !appState.phases.length) return;
    const cur = appState.currentStep;
    const curIdx = appState.phases.findIndex(ph => cur >= ph.startStep && cur <= ph.endStep);
    if (curIdx === -1) {
      goToStep(0);
      return;
    }
    const ph = appState.phases[curIdx];
    // If deep inside a phase, jump to start of current phase; if already at start, jump to previous phase
    if (cur > ph.startStep) {
      goToStep(ph.startStep);
    } else if (curIdx > 0) {
      goToStep(appState.phases[curIdx - 1].startStep);
    } else {
      goToStep(0);
    }
  }

  function goToNextPhase() {
    if (!appState.solution || !appState.phases.length) return;
    const cur = appState.currentStep;
    if (cur === 0) {
      goToStep(appState.phases[0].startStep);
      return;
    }
    const curIdx = appState.phases.findIndex(ph => cur >= ph.startStep && cur <= ph.endStep);
    if (curIdx >= 0 && curIdx < appState.phases.length - 1) {
      goToStep(appState.phases[curIdx + 1].startStep);
    } else {
      goToStep(appState.solution.steps.length);
    }
  }

  function stopPlay() {
    if (appState.playTimer) {
      clearInterval(appState.playTimer);
      appState.playTimer = null;
      iconPlay.classList.remove('hidden');
      iconPause.classList.add('hidden');
      playLabel.textContent = 'Play';
      btnPlay.classList.remove('playing');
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
    iconPlay.classList.add('hidden');
    iconPause.classList.remove('hidden');
    playLabel.textContent = 'Pauza';
    btnPlay.classList.add('playing');
    appState.playTimer = setInterval(() => {
      if (!appState.solution || appState.currentStep >= appState.solution.steps.length) {
        stopPlay();
        return;
      }
      goToStep(appState.currentStep + 1);
    }, 850);
  }

  btnFirst.addEventListener('click', () => { stopPlay(); goToStep(0); haptic(8); });
  btnPrev.addEventListener('click', () => { stopPlay(); goToStep(appState.currentStep - 1); haptic(8); });
  btnNext.addEventListener('click', () => { stopPlay(); goToStep(appState.currentStep + 1); haptic(8); });
  btnLast.addEventListener('click', () => { stopPlay(); goToStep(appState.solution ? appState.solution.steps.length : 0); haptic(10); });
  btnSkipBack5.addEventListener('click', () => { stopPlay(); goToStep(appState.currentStep - 5); haptic(10); });
  btnSkipFwd5.addEventListener('click', () => { stopPlay(); goToStep(appState.currentStep + 5); haptic(10); });
  btnPrevPhase.addEventListener('click', () => { stopPlay(); goToPrevPhase(); haptic(12); });
  btnNextPhase.addEventListener('click', () => { stopPlay(); goToNextPhase(); haptic(12); });
  btnPlay.addEventListener('click', togglePlay);
  stepSlider.addEventListener('input', () => { stopPlay(); goToStep(Number(stepSlider.value)); });

  // Mobile details expand toggle (shows description + mm measurements)
  if (btnToggleDetails) {
    btnToggleDetails.addEventListener('click', () => {
      appState.detailsExpanded = !appState.detailsExpanded;
      stepDetailsBody.classList.toggle('expanded', appState.detailsExpanded);
      btnToggleDetails.classList.toggle('active', appState.detailsExpanded);
      btnToggleDetails.setAttribute('aria-expanded', String(appState.detailsExpanded));
    });
  }

  // Canvas expand / fullscreen-like toggle on mobile
  if (btnCanvasExpand) {
    btnCanvasExpand.addEventListener('click', () => {
      appState.canvasExpanded = !appState.canvasExpanded;
      studioBody.classList.toggle('canvas-expanded', appState.canvasExpanded);
      btnCanvasExpand.classList.toggle('active', appState.canvasExpanded);
      haptic(8);
    });
  }

  // ==================== 5. MOBILE BOTTOM SHEETS ====================
  function openSheet(kind) {
    closeSheets();
    appState.activeSheet = kind;
    sheetBackdrop.classList.remove('hidden');
    requestAnimationFrame(() => sheetBackdrop.classList.add('open'));

    const target = kind === 'steps' ? stepsSheet : toolsSheet;
    target.classList.remove('hidden');
    requestAnimationFrame(() => target.classList.add('open'));

    if (kind === 'steps') {
      setTimeout(() => {
        const activeLi = sheetStepsList.querySelector(`.step-row[data-step="${appState.currentStep}"]`);
        if (activeLi) activeLi.scrollIntoView({ block: 'center', behavior: 'auto' });
      }, 60);
    }
  }

  function closeSheets() {
    appState.activeSheet = null;
    sheetBackdrop.classList.remove('open');
    stepsSheet.classList.remove('open');
    toolsSheet.classList.remove('open');
    setTimeout(() => {
      if (!appState.activeSheet) {
        sheetBackdrop.classList.add('hidden');
        stepsSheet.classList.add('hidden');
        toolsSheet.classList.add('hidden');
      }
    }, 220);
  }

  sheetBackdrop.addEventListener('click', closeSheets);
  document.querySelectorAll('.sheet-close').forEach(btn => btn.addEventListener('click', closeSheets));

  if (btnOpenStepsTop) btnOpenStepsTop.addEventListener('click', () => openSheet('steps'));
  if (btnStepCounter) btnStepCounter.addEventListener('click', () => {
    if (window.innerWidth < 960) openSheet('steps');
  });
  if (btnPhaseChip) btnPhaseChip.addEventListener('click', () => {
    if (window.innerWidth < 960) openSheet('steps');
  });
  if (btnMobileTools) btnMobileTools.addEventListener('click', () => openSheet('tools'));
  if (btnNoticesPill) btnNoticesPill.addEventListener('click', () => openSheet('tools'));

  // Keyboard shortcuts in Studio
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && appState.activeSheet) {
      closeSheets();
      return;
    }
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

  // ==================== 6. TOPBAR & SYNCED DISPLAY CONTROLS ====================
  function setGridOption(val) {
    chkGrid.checked = val;
    if (mchkGrid) mchkGrid.checked = val;
    renderer.setOptions({ showGrid: val });
  }
  function setBorderOption(val) {
    chkBorder.checked = val;
    if (mchkBorder) mchkBorder.checked = val;
    renderer.setOptions({ showBorder: val });
  }
  function setDimPrevOption(val) {
    chkDimPrev.checked = val;
    if (mchkDimPrev) mchkDimPrev.checked = val;
    renderer.setOptions({ dimPrev: val });
  }
  function setToolsOption(val) {
    if (chkTools) chkTools.checked = val;
    if (mchkTools) mchkTools.checked = val;
    renderer.setOptions({ showTools: val });
  }

  btnBackInput.addEventListener('click', () => showScreen(appState.returnScreen || 'input'));
  chkGrid.addEventListener('change', () => setGridOption(chkGrid.checked));
  chkBorder.addEventListener('change', () => setBorderOption(chkBorder.checked));
  if (chkTools) chkTools.addEventListener('change', () => setToolsOption(chkTools.checked));
  chkDimPrev.addEventListener('change', () => setDimPrevOption(chkDimPrev.checked));
  if (mchkGrid) mchkGrid.addEventListener('change', () => setGridOption(mchkGrid.checked));
  if (mchkBorder) mchkBorder.addEventListener('change', () => setBorderOption(mchkBorder.checked));
  if (mchkTools) mchkTools.addEventListener('change', () => setToolsOption(mchkTools.checked));
  if (mchkDimPrev) mchkDimPrev.addEventListener('change', () => setDimPrevOption(mchkDimPrev.checked));

  btnZoomIn.addEventListener('click', () => renderer.zoomBy(0.8));
  btnZoomOut.addEventListener('click', () => renderer.zoomBy(1.25));
  btnZoomFit.addEventListener('click', () => renderer.fitA3());
  btnZoomFocus.addEventListener('click', () => renderer.focusDrawing());

  if (btnCanvasFocus) btnCanvasFocus.addEventListener('click', () => { renderer.focusDrawing(); haptic(8); });
  if (btnCanvasFit) btnCanvasFit.addEventListener('click', () => { renderer.fitA3(); haptic(8); });

  if (mbtnZoomIn) mbtnZoomIn.addEventListener('click', () => renderer.zoomBy(0.8));
  if (mbtnZoomOut) mbtnZoomOut.addEventListener('click', () => renderer.zoomBy(1.25));
  if (mbtnZoomFit) mbtnZoomFit.addEventListener('click', () => { renderer.fitA3(); closeSheets(); });
  if (mbtnZoomFocus) mbtnZoomFocus.addEventListener('click', () => { renderer.focusDrawing(); closeSheets(); });

  function doExportSvg() {
    const slug = (appState.parsed ? appState.parsed.type : 'zadatak');
    renderer.exportSVG(`KG_A3_${slug}.svg`);
  }
  btnExportSvg.addEventListener('click', doExportSvg);
  if (mbtnExportSvg) mbtnExportSvg.addEventListener('click', () => { doExportSvg(); closeSheets(); });

  btnPrint.addEventListener('click', () => window.print());
  if (mbtnPrint) mbtnPrint.addEventListener('click', () => { closeSheets(); setTimeout(() => window.print(), 240); });

  // ==================== 7. LIVE PARAMETER EDITOR ====================
  btnParamsToggle.addEventListener('click', () => {
    paramsDrawer.classList.toggle('hidden');
  });

  function buildParamsDrawer(parsed, targetEl) {
    if (!targetEl) return;
    targetEl.innerHTML = '';

    function addRow(label, fields) {
      const row = document.createElement('div');
      row.className = 'param-row';
      row.innerHTML = `<span class="param-name">${escHtml(label)}</span><div class="param-inputs">${
        fields.map(f => `<label>${escHtml(f.sub)}<input type="number" inputmode="decimal" step="1" data-bind="${f.bind}" value="${f.val === null || f.val === undefined || !isFinite(f.val) ? '' : f.val}" placeholder="—" /></label>`).join('')
      }</div>`;
      targetEl.appendChild(row);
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
        { sub: 'f/h°', bind: 'axisAngle', val: parsed.axisAngle }
      ]);
    }
    if (parsed.xs1 !== undefined && parsed.mode === 'direction_s') {
      addRow('Pravac s', [
        { sub: "xs''°", bind: 'xs2', val: parsed.xs2 },
        { sub: "xs'°", bind: 'xs1', val: parsed.xs1 }
      ]);
    }
  }

  function applyParamsFrom(containerEl) {
    if (!appState.parsed || !containerEl) return;
    const updated = JSON.parse(JSON.stringify(appState.parsed));
    containerEl.querySelectorAll('input[data-bind]').forEach(inp => {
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
      closeSheets();
    } catch (err) {
      alert(err.message || 'Greška pri preračunu sa novim parametrima.');
    }
  }

  btnApplyParams.addEventListener('click', () => applyParamsFrom(paramsFields));
  if (mbtnApplyParams) mbtnApplyParams.addEventListener('click', () => applyParamsFrom(mparamsFields));

  // Boot
  let wizardApi = null;
  if (wizardHost && window.KGWizard) {
    wizardApi = window.KGWizard.create(wizardHost, {
      onSolve(parsed) {
        try {
          appState.returnScreen = 'input';
          launchSolution(parsed, false);
        } catch (err) {
          const errBox = wizardHost.querySelector('#wiz-error');
          if (errBox) errBox.textContent = err.message || 'Greška pri rješavanju zadatka.';
        }
      }
    });
  }

  if (btnTextToWizard) {
    btnTextToWizard.addEventListener('click', () => {
      const raw = taskTextarea.value.trim();
      if (!raw) {
        inputError.textContent = 'Prvo upiši ili zalijepi tekst zadatka.';
        return;
      }
      const parsed = Parser.parse(raw);
      if (!wizardApi || !wizardApi.loadFromParsed(parsed)) {
        inputError.textContent = 'Nisam uspio prepoznati tip zadatka iz teksta — odaberi tip ručno u Brzom unosu.';
        return;
      }
      inputError.textContent = '';
      setMobileInputView('wizard');
      haptic(10);
    });
  }

  renderPresets();
  updateSlotDots();
})();
