/* ==========================================================================
   wizard.js — Brzi unos zadataka na klikove (bez kucanja teksta!)
   Biraš: 1) Tip zadatka -> 2) Tijelo (+ n stranica / opcije) -> 3) Brojevi
   Podržava prilagođene oznake tačaka (npr. K, L, Σ) i direktnu KGParser
   validaciju prije pokretanja A3 konstrukcije.
   ========================================================================== */

window.KGWizard = (function () {
  const Parser = window.KGParser;
  const BASE_ALPHA = 'ABCDEFGHIJKLMNOP';

  const OPS = [
    { id: 'in_plane', group: 'Oblast 5 · Projiciranje', label: 'Tijelo u ravnini E' },
    { id: 'axis_sv', group: 'Oblast 5 · Projiciranje', label: 'Osa SV (dodiruje H/F)' },
    { id: 'edge_line', group: 'Oblast 5 · Projiciranje', label: 'Brid na pravcu p + vrh' },
    { id: 'cone_cyl', group: 'Oblast 5 · Projiciranje', label: 'Valjak / Konus u E' },
    { id: 'double_s', group: 'Oblast 4 · Transf. / Rot.', label: '2 transf. (pravac s)' },
    { id: 'double_mnp', group: 'Oblast 4 · Transf. / Rot.', label: '2 transf. (ravni M,N,P)' },
    { id: 'single_t', group: 'Oblast 4 · Transf. / Rot.', label: '1 transf. (3. proj.)' },
    { id: 'rot_f', group: 'Oblast 4 · Transf. / Rot.', label: 'Rotacija oko frontale f' },
    { id: 'rot_h', group: 'Oblast 4 · Transf. / Rot.', label: 'Rotacija oko horizontale h' }
  ];

  const SOLIDS_BY_OP = {
    double_s: [
      { id: 'heksaedar', label: 'Kocka' },
      { id: 'prizma', label: 'Prizma', hasSides: true },
      { id: 'piramida', label: 'Piramida', hasSides: true },
      { id: 'zarubljena_piramida', label: 'Zarubljena', hasSides: true },
      { id: 'tetraedar', label: 'Tetraedar' },
      { id: 'oktaedar', label: 'Oktaedar' }
    ],
    double_mnp: [
      { id: 'heksaedar', label: 'Kocka' },
      { id: 'prizma', label: 'Prizma', hasSides: true },
      { id: 'piramida', label: 'Piramida', hasSides: true },
      { id: 'zarubljena_piramida', label: 'Zarubljena', hasSides: true },
      { id: 'tetraedar', label: 'Tetraedar' },
      { id: 'oktaedar', label: 'Oktaedar' }
    ],
    single_t: [
      { id: 'heksaedar', label: 'Kocka' },
      { id: 'prizma', label: 'Prizma', hasSides: true },
      { id: 'piramida', label: 'Piramida', hasSides: true },
      { id: 'zarubljena_piramida', label: 'Zarubljena', hasSides: true },
      { id: 'tetraedar', label: 'Tetraedar' },
      { id: 'oktaedar', label: 'Oktaedar' }
    ],
    rot_f: [
      { id: 'heksaedar', label: 'Kocka' },
      { id: 'prizma', label: 'Prizma', hasSides: true },
      { id: 'piramida', label: 'Piramida', hasSides: true },
      { id: 'zarubljena_piramida', label: 'Zarubljena', hasSides: true },
      { id: 'tetraedar', label: 'Tetraedar' },
      { id: 'oktaedar', label: 'Oktaedar' }
    ],
    rot_h: [
      { id: 'heksaedar', label: 'Kocka' },
      { id: 'prizma', label: 'Prizma', hasSides: true },
      { id: 'piramida', label: 'Piramida', hasSides: true },
      { id: 'zarubljena_piramida', label: 'Zarubljena', hasSides: true },
      { id: 'tetraedar', label: 'Tetraedar' },
      { id: 'oktaedar', label: 'Oktaedar' }
    ],
    in_plane: [
      { id: 'kocka', label: 'Kocka' },
      { id: 'prizma', label: 'Prizma', hasSides: true },
      { id: 'piramida', label: 'Piramida', hasSides: true },
      { id: 'zarubljena_piramida', label: 'Zarubljena', hasSides: true },
      { id: 'tetraedar', label: 'Tetraedar' },
      { id: 'oktaedar', label: 'Oktaedar' }
    ],
    axis_sv: [
      { id: 'piramida', label: 'Piramida', hasSides: true },
      { id: 'prizma', label: 'Prizma', hasSides: true }
    ],
    edge_line: [
      { id: 'kocka', label: 'Kocka' },
      { id: 'tetraedar', label: 'Tetraedar' },
      { id: 'prizma', label: 'Prizma', hasSides: true },
      { id: 'piramida', label: 'Piramida', hasSides: true }
    ],
    cone_cyl: [
      { id: 'konus', label: 'Konus (stožac)' },
      { id: 'valjak', label: 'Valjak' }
    ]
  };

  function parseInputVal(raw, allowInf) {
    const t = String(raw === undefined || raw === null ? '' : raw).trim().replace(/[–—−]/g, '-').replace(',', '.');
    if (!t || t === '-' || t === '?') return null;
    if (allowInf && (/^inf$/i.test(t) || t === '∞')) return Infinity;
    const v = parseFloat(t);
    return isNaN(v) ? null : v;
  }

  function fmtVal(v) {
    if (v === null || v === undefined || Number.isNaN(v)) return '';
    if (v === Infinity) return '∞';
    return String(v);
  }

  function esc(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Generate clean working example values for ANY (op, solid, nSides, sub-options) combo
  function makeExampleData(cfg) {
    const { op, solid, nSides, baseMode, touchPlane, cylMode, singleMode } = cfg;
    const data = {
      origin: { ox: '200', oy: '145' },
      planeE: { ex: '-40', ey: '-40', ez: '60' },
      points: {},
      labels: {},
      scalars: { v: '60', r: '30', topRatio: '0.5', xs2: '60', xs1: '60', xs2Neg: false, xs1Neg: true, rotAngle: '-120', axisAngle: '-60' }
    };

    if (op === 'in_plane') {
      if (baseMode === 'edge_AB') {
        data.planeE = { ex: '90', ey: '80', ez: '85' };
        data.points.A = { x: '20', y: '25', z: '' };
        data.points.B = { x: '45', y: '18', z: '' };
      } else {
        data.planeE = { ex: '-40', ey: '-40', ez: '60' };
        data.points.S = { x: '-35', y: '', z: '55' };
        data.points.A = { x: '-40', y: '', z: '25' };
      }
      data.scalars.v = '65';
      return data;
    }

    if (op === 'axis_sv') {
      data.origin = { ox: '140', oy: '145' };
      data.points.S = touchPlane === 'F' ? { x: '10', y: '35', z: '25' } : { x: '0', y: '40', z: '25' };
      data.points.V = touchPlane === 'F' ? { x: '55', y: '65', z: '60' } : { x: '55', y: '10', z: '60' };
      return data;
    }

    if (op === 'edge_line') {
      data.origin = { ox: '140', oy: '150' };
      if (solid === 'tetraedar') {
        data.points.M = { x: '8', y: '5', z: '55' };
        data.points.N = { x: '21', y: '28', z: '21' };
        data.points.A = { x: '50', y: '0', z: '25' };
      } else {
        data.points.M = { x: '50', y: '40', z: '8' };
        data.points.N = { x: '37', y: '8', z: '50' };
        data.points.A = { x: '20', y: '23', z: '11' };
        data.scalars.v = '50';
      }
      return data;
    }

    if (op === 'cone_cyl') {
      data.origin = { ox: '210', oy: '145' };
      if (solid === 'valjak' && cylMode === 'top_V') {
        data.planeE = { ex: '67', ey: '58', ez: '50' };
        data.points.V = { x: '17', y: '55', z: '58' };
        data.scalars.r = '30';
      } else {
        data.planeE = { ex: '100', ey: '85', ez: '95' };
        data.points.S = { x: '25', y: '', z: '35' };
        data.scalars.r = '30';
        data.scalars.v = '60';
      }
      return data;
    }

    // Oblast 4: build regular polygon base in z = 0..10
    data.origin = (op === 'rot_f' || op === 'rot_h') ? { ox: '95', oy: '145' } : { ox: '190', oy: '150' };
    const n = (solid === 'tetraedar' || solid === 'oktaedar') ? 3 : (solid === 'heksaedar' ? 4 : nSides);
    const cx = 48, cy = 28, rad = 18;
    const z0 = solid === 'zarubljena_piramida' ? 10 : 0;

    if (solid === 'heksaedar') {
      data.points.A = { x: '40', y: '10', z: '0' };
      data.points.B = { x: '20', y: '30', z: '0' };
      data.points.C = { x: '40', y: '50', z: '0' };
      data.points.D = { x: '', y: '', z: '' };
    } else if (solid === 'oktaedar' || solid === 'tetraedar') {
      data.points.A = { x: '25', y: '35', z: '0' };
      data.points.B = { x: '55', y: '15', z: '0' };
      data.points.C = { x: '', y: '', z: '' };
    } else if (solid === 'zarubljena_piramida') {
      for (let i = 0; i < n; i++) {
        const ang = (2 * Math.PI * i) / n;
        const bx = Math.round(cx + rad * Math.cos(ang));
        const by = Math.round(cy + rad * Math.sin(ang));
        const tx = Math.round(cx + rad * 0.5 * Math.cos(ang));
        const ty = Math.round(cy + rad * 0.5 * Math.sin(ang));
        data.points[BASE_ALPHA[i]] = { x: String(bx), y: String(by), z: String(z0) };
        data.points[BASE_ALPHA[n + i]] = { x: String(tx), y: String(ty), z: '42' };
      }
    } else {
      // Prizma or Piramida (n = 3..6)
      for (let i = 0; i < n; i++) {
        const ang = (2 * Math.PI * i) / n;
        data.points[BASE_ALPHA[i]] = {
          x: String(Math.round(cx + rad * Math.cos(ang))),
          y: String(Math.round(cy + rad * Math.sin(ang))),
          z: '0'
        };
      }
      data.scalars.v = '38';
    }

    if (op === 'double_mnp') {
      data.points.M = { x: '0', y: '0', z: '90' };
      data.points.N = { x: '90', y: '0', z: '0' };
      data.points.P = { x: '105', y: '65', z: '-15' };
    } else if (op === 'single_t') {
      data.points.M = { x: '-10', y: '0', z: '0' };
      if (singleMode === 'planes_MN') data.points.N = { x: '80', y: '0', z: '60' };
    } else if (op === 'rot_f') {
      data.points.M = { x: '110', y: '12', z: '0' };
      data.points.N = { x: '0', y: '0', z: '20' };
      data.scalars.rotAngle = '-120';
      data.scalars.axisAngle = '-60';
    } else if (op === 'rot_h') {
      data.points.M = { x: '110', y: '0', z: '12' };
      data.points.N = { x: '0', y: '20', z: '0' };
      data.scalars.rotAngle = '-120';
      data.scalars.axisAngle = '-60';
    } else {
      data.points.M = { x: '-10', y: '0', z: '0' };
      data.points.N = { x: '0', y: '30', z: '0' };
    }

    return data;
  }

  function create(containerEl, callbacks) {
    const cb = callbacks || {};
    const state = {
      op: 'in_plane',
      solid: 'kocka',
      nSides: 4,
      baseMode: 'center_SA', // 'center_SA' | 'edge_AB'
      touchPlane: 'H',       // 'H' | 'F'
      touchMode: 'edge',     // 'edge' | 'vertex'
      cylMode: 'base_Sv',    // 'base_Sv' | 'top_V'
      singleMode: 'angle_s', // 'angle_s' | 'planes_MN'
      showExtraVerts: false,
      data: null
    };

    state.data = makeExampleData(state);

    function currentSolidList() {
      return SOLIDS_BY_OP[state.op] || SOLIDS_BY_OP.in_plane;
    }

    function currentSolidMeta() {
      const list = currentSolidList();
      return list.find(s => s.id === state.solid) || list[0];
    }

    function ensurePoint(key) {
      if (!state.data.points[key]) state.data.points[key] = { x: '', y: '', z: '' };
      return state.data.points[key];
    }

    function getLabel(key) {
      return (state.data.labels && state.data.labels[key]) || key;
    }

    // Build exact parsed object directly from Wizard state (zero text regexes!)
    function buildParsed() {
      const d = state.data;
      const ox = parseInputVal(d.origin.ox, false);
      const oy = parseInputVal(d.origin.oy, false);
      const origin = { ox, oy };
      const labels = Object.assign({}, d.labels || {});

      const readPt = key => {
        const raw = d.points[key];
        if (!raw) return null;
        const x = parseInputVal(raw.x, false);
        const y = parseInputVal(raw.y, false);
        const z = parseInputVal(raw.z, false);
        if (x === null && y === null && z === null) return null;
        return { x, y, z };
      };

      const points = {};
      Object.keys(d.points).forEach(k => {
        const pt = readPt(k);
        if (pt) points[k] = pt;
      });

      const planeE = {
        ex: parseInputVal(d.planeE.ex, true),
        ey: parseInputVal(d.planeE.ey, true),
        ez: parseInputVal(d.planeE.ez, true)
      };

      const v = parseInputVal(d.scalars.v, false);
      const r = parseInputVal(d.scalars.r, false);
      const topRatio = parseInputVal(d.scalars.topRatio, false);
      const xs2 = parseInputVal(d.scalars.xs2, false);
      const xs1 = parseInputVal(d.scalars.xs1, false);
      const rotAngle = parseInputVal(d.scalars.rotAngle, false);
      const axisAngle = parseInputVal(d.scalars.axisAngle, false);

      let parsed;
      const solidTitle = currentSolidMeta().label.toLowerCase();

      if (state.op === 'in_plane') {
        const nSides = currentSolidMeta().hasSides ? state.nSides : (state.solid === 'tetraedar' || state.solid === 'oktaedar' ? 3 : 4);
        parsed = {
          type: 'solid_in_plane',
          label: `Projiciranje (${solidTitle}${currentSolidMeta().hasSides ? ` ${nSides}-strana` : ''}) u ravnini ${getLabel('E')}`,
          solid: state.solid,
          nSides,
          baseMode: state.baseMode,
          origin,
          planeE,
          points,
          v,
          topRatio: state.solid === 'zarubljena_piramida' ? (topRatio !== null ? topRatio : 0.5) : null,
          labels
        };
      } else if (state.op === 'axis_sv') {
        const isPrismBody = state.solid === 'prizma';
        parsed = {
          type: 'pyramid_axis_sv',
          label: `Pravilna ${state.nSides}-strana ${isPrismBody ? 'prizma' : 'piramida'} (osa ${getLabel('S')}${getLabel('V')}, dodiruje ${state.touchPlane})`,
          nSides: state.nSides,
          isPrismBody,
          touchPlane: state.touchPlane,
          touchMode: state.touchMode,
          origin,
          points,
          labels
        };
      } else if (state.op === 'edge_line') {
        const type = state.solid === 'tetraedar' ? 'tetrahedron_edge_line' : (state.solid === 'kocka' ? 'cube_edge_line' : 'solid_edge_line');
        const nSides = currentSolidMeta().hasSides ? state.nSides : (state.solid === 'tetraedar' ? 3 : 4);
        parsed = {
          type,
          solid: state.solid,
          nSides,
          v,
          label: `${currentSolidMeta().label} (brid na p(${getLabel('M')},${getLabel('N')}), vrh ${getLabel('A')})`,
          origin,
          points,
          labels
        };
      } else if (state.op === 'cone_cyl') {
        const ptsFiltered = Object.assign({}, points);
        if (state.solid === 'valjak' && state.cylMode === 'top_V') delete ptsFiltered.S;
        else delete ptsFiltered.V;
        parsed = {
          type: 'cone_cylinder_plane',
          solid: state.solid,
          label: `Uspravni ${state.solid === 'valjak' ? 'valjak' : 'konus'} u ravnini ${getLabel('E')}`,
          origin,
          planeE,
          points: ptsFiltered,
          r,
          v: (state.solid === 'valjak' && state.cylMode === 'top_V') ? null : v,
          labels
        };
      } else if (state.op === 'single_t') {
        parsed = {
          type: 'single_transformation',
          solid: state.solid,
          mode: state.singleMode,
          nSides: currentSolidMeta().hasSides ? state.nSides : null,
          v,
          label: `Jedna transformacija (${solidTitle})`,
          origin,
          points,
          xs2,
          xs2Neg: Boolean(d.scalars.xs2Neg),
          labels
        };
      } else if (state.op === 'double_mnp' || state.op === 'double_s') {
        parsed = {
          type: 'double_transformation',
          solid: state.solid,
          mode: state.op === 'double_mnp' ? 'planes_MNP' : 'direction_s',
          nSides: currentSolidMeta().hasSides ? state.nSides : null,
          v,
          label: `Dvije transformacije (${solidTitle})`,
          origin,
          points,
          xs2,
          xs2Neg: Boolean(d.scalars.xs2Neg),
          xs1,
          xs1Neg: Boolean(d.scalars.xs1Neg),
          labels
        };
      } else {
        const isH = state.op === 'rot_h';
        parsed = {
          type: isH ? 'rotation_horizontala' : 'rotation_frontala',
          solid: state.solid,
          nSides: currentSolidMeta().hasSides ? state.nSides : null,
          v,
          label: `Rotacija (${solidTitle}) oko ${isH ? 'horizontale h' : 'frontale f'}`,
          origin,
          points,
          rotAngle,
          axisAngle,
          labels
        };
      }

      Parser.validate(parsed);
      return parsed;
    }

    function getPointSpecs() {
      const specs = [];
      const extraSpecs = [];
      const meta = currentSolidMeta();
      const n = meta.hasSides ? state.nSides : (state.solid === 'tetraedar' || state.solid === 'oktaedar' ? 3 : 4);

      if (state.op === 'in_plane') {
        if (state.baseMode === 'edge_AB') {
          specs.push({ key: 'A', hint: '1. vrh brida (prazno = iz E)' });
          specs.push({ key: 'B', hint: '2. vrh brida (prazno = iz E)' });
        } else {
          specs.push({ key: 'S', hint: 'Središte osnove (prazno = iz E)' });
          specs.push({ key: 'A', hint: 'Jedan vrh osnove (prazno = iz E)' });
        }
      } else if (state.op === 'axis_sv') {
        specs.push({ key: 'S', hint: 'Središte donje osnove' });
        specs.push({ key: 'V', hint: state.solid === 'prizma' ? 'Središte gornje osnove' : 'Vrh piramide' });
      } else if (state.op === 'edge_line') {
        specs.push({ key: 'M', hint: '1. tačka pravca p' });
        specs.push({ key: 'N', hint: '2. tačka pravca p' });
        specs.push({ key: 'A', hint: 'Zadani vrh tijela' });
      } else if (state.op === 'cone_cyl') {
        if (state.solid === 'valjak' && state.cylMode === 'top_V') {
          specs.push({ key: 'V', hint: 'Središte gornje osnove' });
        } else {
          specs.push({ key: 'S', hint: 'Središte osnove u ravnini E' });
        }
      } else {
        // Oblast 4: solid vertices + auxiliary M, N, (P)
        if (state.solid === 'heksaedar') {
          specs.push({ key: 'A', hint: 'Vrh osnove' });
          specs.push({ key: 'B', hint: 'Vrh osnove' });
          specs.push({ key: 'C', hint: 'Vrh osnove' });
          extraSpecs.push({ key: 'D', hint: 'Opc. (inače A+C−B)' });
          ['E', 'F', 'G', 'H'].forEach(k => extraSpecs.push({ key: k, hint: 'Gornja osnova (opc.)' }));
        } else if (state.solid === 'oktaedar' || state.solid === 'tetraedar') {
          specs.push({ key: 'A', hint: 'Vrh osnove' });
          specs.push({ key: 'B', hint: 'Vrh osnove' });
          extraSpecs.push({ key: 'C', hint: 'Opc. (inače jednakostr.)' });
          if (state.solid === 'tetraedar') extraSpecs.push({ key: 'D', hint: 'Vrh (opc. pravilan)' });
        } else if (state.solid === 'zarubljena_piramida') {
          for (let i = 0; i < n; i++) specs.push({ key: BASE_ALPHA[i], hint: 'Donja osnova' });
          for (let i = 0; i < n; i++) specs.push({ key: BASE_ALPHA[n + i], hint: 'Gornja osnova' });
        } else if (state.solid === 'prizma') {
          for (let i = 0; i < n; i++) {
            if (n === 4 && i === 3) extraSpecs.push({ key: BASE_ALPHA[i], hint: 'Opc. (inače A+C−B)' });
            else specs.push({ key: BASE_ALPHA[i], hint: 'Donja osnova' });
          }
          extraSpecs.push({ key: BASE_ALPHA[n], hint: '1. gornji vrh (kosa prizma)' });
          for (let i = 1; i < n; i++) extraSpecs.push({ key: BASE_ALPHA[n + i], hint: 'Gornji vrh (opc.)' });
        } else if (state.solid === 'piramida') {
          for (let i = 0; i < n; i++) {
            if (n === 4 && i === 3) extraSpecs.push({ key: BASE_ALPHA[i], hint: 'Opc. (inače A+C−B)' });
            else specs.push({ key: BASE_ALPHA[i], hint: 'Osnova' });
          }
          extraSpecs.push({ key: BASE_ALPHA[n], hint: 'Vrh (prazno x,y = težište)' });
          extraSpecs.push({ key: 'V', hint: 'Vrh V (alternativa)' });
        }

        // Auxiliary M, N, P for Oblast 4
        specs.push({ key: 'M', hint: state.op.startsWith('rot') ? 'Tačka na osi rotacije' : 'Tačka 1. ravni R⊥F', sep: true });
        if (state.op !== 'single_t' || state.singleMode === 'planes_MN') {
          specs.push({ key: 'N', hint: state.op.startsWith('rot') ? 'Ravan transformacije' : 'Tačka ravni Q⊥R / 2×3' });
        }
        if (state.op === 'double_mnp') {
          specs.push({ key: 'P', hint: 'Druga tačka ravni Q⊥R' });
        }
      }

      return { specs, extraSpecs };
    }

    function renderPointRow(spec) {
      const pt = ensurePoint(spec.key);
      const customLbl = getLabel(spec.key);
      return `
        <div class="wiz-pt-row${spec.sep ? ' has-sep' : ''}" data-pt-key="${spec.key}">
          <div class="wiz-pt-id">
            <input type="text" class="wiz-lbl-inp" data-lbl-key="${spec.key}" value="${esc(customLbl)}" maxlength="4" aria-label="Oznaka tačke ${spec.key}" title="Klikni da promijeniš slovo tačke" />
            <span class="wiz-pt-hint">${esc(spec.hint)}</span>
          </div>
          <div class="wiz-coords">
            <label><span>x</span><input type="text" class="wiz-num" data-pt="${spec.key}" data-axis="x" value="${esc(pt.x)}" placeholder="—" autocomplete="off" /></label>
            <label><span>y</span><input type="text" class="wiz-num" data-pt="${spec.key}" data-axis="y" value="${esc(pt.y)}" placeholder="—" autocomplete="off" /></label>
            <label><span>z</span><input type="text" class="wiz-num" data-pt="${spec.key}" data-axis="z" value="${esc(pt.z)}" placeholder="—" autocomplete="off" /></label>
          </div>
        </div>
      `;
    }

    function renderScalarsHTML() {
      const d = state.data.scalars;
      const items = [];
      const needsV =
        (state.op === 'in_plane' && (state.solid === 'prizma' || state.solid === 'piramida' || state.solid === 'zarubljena_piramida')) ||
        (state.op === 'edge_line' && (state.solid === 'prizma' || state.solid === 'piramida')) ||
        (state.op === 'cone_cyl' && !(state.solid === 'valjak' && state.cylMode === 'top_V')) ||
        (!['in_plane', 'axis_sv', 'edge_line', 'cone_cyl'].includes(state.op) && (state.solid === 'prizma' || state.solid === 'piramida'));

      if (state.op === 'cone_cyl') {
        items.push(`<label class="wiz-scalar"><span>Poluprečnik r (mm)</span><input type="text" class="wiz-num" data-scalar="r" value="${esc(d.r)}" placeholder="30" autocomplete="off" /></label>`);
      }
      if (needsV) {
        items.push(`<label class="wiz-scalar"><span>Visina v (mm)</span><input type="text" class="wiz-num" data-scalar="v" value="${esc(d.v)}" placeholder="60" autocomplete="off" /></label>`);
      }
      if (state.op === 'in_plane' && state.solid === 'zarubljena_piramida') {
        items.push(`<label class="wiz-scalar"><span>Omjer gornje (0–1)</span><input type="text" class="wiz-num" data-scalar="topRatio" value="${esc(d.topRatio)}" placeholder="0.5" autocomplete="off" /></label>`);
      }
      if (state.op === 'double_s' || (state.op === 'single_t' && state.singleMode === 'angle_s')) {
        items.push(`<label class="wiz-scalar"><span>Ugao xs'' (°)</span><input type="text" class="wiz-num" data-scalar="xs2" value="${esc(d.xs2)}" placeholder="60" autocomplete="off" /></label>`);
      }
      if (state.op === 'double_s') {
        items.push(`<label class="wiz-scalar"><span>Ugao -xs' (°)</span><input type="text" class="wiz-num" data-scalar="xs1" value="${esc(d.xs1)}" placeholder="60" autocomplete="off" /></label>`);
      }
      if (state.op === 'rot_f' || state.op === 'rot_h') {
        const axName = state.op === 'rot_h' ? 'horizontale h' : 'frontale f';
        items.push(`<label class="wiz-scalar"><span>Ugao rotacije φ (°)</span><input type="text" class="wiz-num" data-scalar="rotAngle" value="${esc(d.rotAngle)}" placeholder="-120" autocomplete="off" /></label>`);
        items.push(`<label class="wiz-scalar"><span>Nagib ${axName} (°)</span><input type="text" class="wiz-num" data-scalar="axisAngle" value="${esc(d.axisAngle)}" placeholder="-60" autocomplete="off" /></label>`);
      }
      if (!items.length) return '';
      return `<div class="wiz-scalars-grid">${items.join('')}</div>`;
    }

    function updateStatusOnly() {
      const box = containerEl.querySelector('#wiz-status');
      const errBox = containerEl.querySelector('#wiz-error');
      const parsed = buildParsed();
      const hasErr = parsed.errors && parsed.errors.length > 0;
      const hasWarn = !hasErr && parsed.warnings && parsed.warnings.length > 0;
      const cls = hasErr ? 'is-err' : (hasWarn ? 'is-warn' : 'is-ok');
      const badge = hasErr ? 'Fali podatak' : (hasWarn ? 'Spremno uz napomenu' : 'Spremno za A3');

      const msgs = [];
      (parsed.errors || []).forEach(t => msgs.push(`<div class="pmsg err">✗ ${esc(t)}</div>`));
      (parsed.warnings || []).forEach(t => msgs.push(`<div class="pmsg warn">⚠ ${esc(t)}</div>`));
      (parsed.notes || []).forEach(t => msgs.push(`<div class="pmsg info">ℹ ${esc(t)}</div>`));

      if (box) {
        box.className = `parse-preview ${cls}`;
        box.innerHTML = `
          <div class="pp-head">
            <span class="pp-status">${badge}</span>
            <span class="pp-label">${esc(parsed.label)}</span>
          </div>
          ${msgs.length ? `<div class="pp-msgs">${msgs.join('')}</div>` : ''}
        `;
      }
      if (errBox) errBox.textContent = '';
    }

    function render() {
      const solids = currentSolidList();
      if (!solids.some(s => s.id === state.solid)) state.solid = solids[0].id;
      const meta = currentSolidMeta();
      const { specs, extraSpecs } = getPointSpecs();
      const needsPlane = state.op === 'in_plane' || state.op === 'cone_cyl';

      const opGroups = {};
      OPS.forEach(o => {
        if (!opGroups[o.group]) opGroups[o.group] = [];
        opGroups[o.group].push(o);
      });

      const opsHTML = Object.keys(opGroups).map(g => `
        <div class="wiz-group-label">${esc(g)}</div>
        <div class="wiz-pill-grid">
          ${opGroups[g].map(o => `<button type="button" class="wiz-pill${state.op === o.id ? ' active' : ''}" data-op="${o.id}">${esc(o.label)}</button>`).join('')}
        </div>
      `).join('');

      const solidsHTML = `
        <div class="wiz-pill-grid compact">
          ${solids.map(s => `<button type="button" class="wiz-pill${state.solid === s.id ? ' active' : ''}" data-solid="${s.id}">${esc(s.label)}</button>`).join('')}
        </div>
      `;

      const subOpts = [];
      if (meta.hasSides) {
        subOpts.push(`
          <div class="wiz-sub-row">
            <span class="wiz-sub-lbl">Osnova (n):</span>
            <div class="wiz-seg">
              ${[3, 4, 5, 6].map(n => `<button type="button" class="wiz-seg-btn${state.nSides === n ? ' active' : ''}" data-nsides="${n}">${n}-str.</button>`).join('')}
            </div>
          </div>
        `);
      }
      if (state.op === 'in_plane') {
        subOpts.push(`
          <div class="wiz-sub-row">
            <span class="wiz-sub-lbl">Zadano:</span>
            <div class="wiz-seg">
              <button type="button" class="wiz-seg-btn${state.baseMode === 'center_SA' ? ' active' : ''}" data-basemode="center_SA">Središte S + vrh A</button>
              <button type="button" class="wiz-seg-btn${state.baseMode === 'edge_AB' ? ' active' : ''}" data-basemode="edge_AB">Brid A–B</button>
            </div>
          </div>
        `);
      }
      if (state.op === 'axis_sv') {
        subOpts.push(`
          <div class="wiz-sub-row">
            <span class="wiz-sub-lbl">Dodiruje:</span>
            <div class="wiz-seg">
              <button type="button" class="wiz-seg-btn${state.touchPlane === 'H' ? ' active' : ''}" data-touchplane="H">Horizontalnicu H</button>
              <button type="button" class="wiz-seg-btn${state.touchPlane === 'F' ? ' active' : ''}" data-touchplane="F">Frontalnicu F</button>
            </div>
          </div>
          <div class="wiz-sub-row">
            <span class="wiz-sub-lbl">Način:</span>
            <div class="wiz-seg">
              <button type="button" class="wiz-seg-btn${state.touchMode === 'edge' ? ' active' : ''}" data-touchmode="edge">Bridom</button>
              <button type="button" class="wiz-seg-btn${state.touchMode === 'vertex' ? ' active' : ''}" data-touchmode="vertex">Vrhom</button>
            </div>
          </div>
        `);
      }
      if (state.op === 'cone_cyl' && state.solid === 'valjak') {
        subOpts.push(`
          <div class="wiz-sub-row">
            <span class="wiz-sub-lbl">Zadano:</span>
            <div class="wiz-seg">
              <button type="button" class="wiz-seg-btn${state.cylMode === 'base_Sv' ? ' active' : ''}" data-cylmode="base_Sv">Donji centar S + v</button>
              <button type="button" class="wiz-seg-btn${state.cylMode === 'top_V' ? ' active' : ''}" data-cylmode="top_V">Gornji centar V</button>
            </div>
          </div>
        `);
      }
      if (state.op === 'single_t') {
        subOpts.push(`
          <div class="wiz-sub-row">
            <span class="wiz-sub-lbl">Osa 2×3:</span>
            <div class="wiz-seg">
              <button type="button" class="wiz-seg-btn${state.singleMode === 'angle_s' ? ' active' : ''}" data-singlemode="angle_s">Kroz M + ugao xs''</button>
              <button type="button" class="wiz-seg-btn${state.singleMode === 'planes_MN' ? ' active' : ''}" data-singlemode="planes_MN">Kroz tačke M i N</button>
            </div>
          </div>
        `);
      }

      const planeHTML = needsPlane ? `
        <div class="wiz-pt-row wiz-plane-row">
          <div class="wiz-pt-id">
            <input type="text" class="wiz-lbl-inp" data-lbl-key="E" value="${esc(getLabel('E'))}" maxlength="4" aria-label="Oznaka ravnine" title="Promijeni oznaku ravnine" />
            <span class="wiz-pt-hint">Ravnina (upiši inf za ∞)</span>
          </div>
          <div class="wiz-coords">
            <label><span>ex</span><input type="text" class="wiz-num" data-plane="ex" value="${esc(state.data.planeE.ex)}" placeholder="∞" autocomplete="off" /></label>
            <label><span>ey</span><input type="text" class="wiz-num" data-plane="ey" value="${esc(state.data.planeE.ey)}" placeholder="∞" autocomplete="off" /></label>
            <label><span>ez</span><input type="text" class="wiz-num" data-plane="ez" value="${esc(state.data.planeE.ez)}" placeholder="∞" autocomplete="off" /></label>
          </div>
        </div>
      ` : '';

      containerEl.innerHTML = `
        <div class="wiz-section">
          <div class="wiz-step-head">1. Tip zadatka</div>
          ${opsHTML}
        </div>

        <div class="wiz-section">
          <div class="wiz-step-head">2. Tijelo i opcije</div>
          ${solidsHTML}
          ${subOpts.length ? `<div class="wiz-sub-opts">${subOpts.join('')}</div>` : ''}
        </div>

        <div class="wiz-section">
          <div class="wiz-step-head-row">
            <span class="wiz-step-head">3. Koordinate i brojevi</span>
            <div class="editor-quick-actions">
              <button type="button" id="wiz-btn-example" class="btn-chip">Primjer</button>
              <button type="button" id="wiz-btn-reset" class="btn-chip btn-chip-muted">Očisti</button>
            </div>
          </div>
          <p class="wiz-tip">Klikni slovo tačke (lijevo) ako profesor koristi drugu oznaku. Prazno polje = <code>-</code> (automatski račun).</p>

          <div class="wiz-pt-row wiz-origin-row">
            <div class="wiz-pt-id">
              <span class="wiz-lbl-static">O</span>
              <span class="wiz-pt-hint">Ishodište na A3 (mm)</span>
            </div>
            <div class="wiz-coords two">
              <label><span>ox</span><input type="text" class="wiz-num" data-origin="ox" value="${esc(state.data.origin.ox)}" placeholder="180" autocomplete="off" /></label>
              <label><span>oy</span><input type="text" class="wiz-num" data-origin="oy" value="${esc(state.data.origin.oy)}" placeholder="150" autocomplete="off" /></label>
            </div>
          </div>

          ${planeHTML}
          ${specs.map(renderPointRow).join('')}

          ${extraSpecs.length ? `
            <button type="button" id="wiz-toggle-extra" class="wiz-extra-toggle">
              <span>${state.showExtraVerts ? 'Sakrij dodatne vrhove' : `Dodatni / opcionalni vrhovi (${extraSpecs.length})`}</span>
            </button>
            <div class="wiz-extra-wrap${state.showExtraVerts ? '' : ' hidden'}">
              ${extraSpecs.map(renderPointRow).join('')}
            </div>
          ` : ''}

          ${renderScalarsHTML()}
        </div>

        <div id="wiz-status" class="parse-preview"></div>
        <div id="wiz-error" class="input-error"></div>

        <div class="input-actions">
          <button type="button" id="wiz-btn-solve" class="btn-primary btn-solve-main">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>
            <span>Pokreni A3 konstrukciju</span>
          </button>
        </div>
      `;

      bindEvents();
      updateStatusOnly();
    }

    function bindEvents() {
      containerEl.querySelectorAll('[data-op]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.op = btn.dataset.op;
          const validSolids = currentSolidList();
          if (!validSolids.some(s => s.id === state.solid)) state.solid = validSolids[0].id;
          state.data = makeExampleData(state);
          render();
        });
      });

      containerEl.querySelectorAll('[data-solid]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.solid = btn.dataset.solid;
          state.data = makeExampleData(state);
          render();
        });
      });

      containerEl.querySelectorAll('[data-nsides]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.nSides = Number(btn.dataset.nsides);
          state.data = makeExampleData(state);
          render();
        });
      });

      containerEl.querySelectorAll('[data-basemode]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.baseMode = btn.dataset.basemode;
          state.data = makeExampleData(state);
          render();
        });
      });

      containerEl.querySelectorAll('[data-touchplane]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.touchPlane = btn.dataset.touchplane;
          state.data = makeExampleData(state);
          render();
        });
      });

      containerEl.querySelectorAll('[data-touchmode]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.touchMode = btn.dataset.touchmode;
          render();
        });
      });

      containerEl.querySelectorAll('[data-cylmode]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.cylMode = btn.dataset.cylmode;
          state.data = makeExampleData(state);
          render();
        });
      });

      containerEl.querySelectorAll('[data-singlemode]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.singleMode = btn.dataset.singlemode;
          state.data = makeExampleData(state);
          render();
        });
      });

      const btnExtra = containerEl.querySelector('#wiz-toggle-extra');
      if (btnExtra) {
        btnExtra.addEventListener('click', () => {
          state.showExtraVerts = !state.showExtraVerts;
          render();
        });
      }

      const btnExample = containerEl.querySelector('#wiz-btn-example');
      if (btnExample) {
        btnExample.addEventListener('click', () => {
          state.data = makeExampleData(state);
          render();
        });
      }

      const btnReset = containerEl.querySelector('#wiz-btn-reset');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          state.data.planeE = { ex: '', ey: '', ez: '' };
          Object.keys(state.data.points).forEach(k => { state.data.points[k] = { x: '', y: '', z: '' }; });
          state.data.scalars.v = '';
          state.data.scalars.r = '';
          render();
        });
      }

      containerEl.querySelectorAll('[data-origin]').forEach(inp => {
        inp.addEventListener('input', () => {
          state.data.origin[inp.dataset.origin] = inp.value;
          updateStatusOnly();
        });
      });

      containerEl.querySelectorAll('[data-plane]').forEach(inp => {
        inp.addEventListener('input', () => {
          state.data.planeE[inp.dataset.plane] = inp.value;
          updateStatusOnly();
        });
      });

      containerEl.querySelectorAll('[data-pt]').forEach(inp => {
        inp.addEventListener('input', () => {
          const pt = ensurePoint(inp.dataset.pt);
          pt[inp.dataset.axis] = inp.value;
          updateStatusOnly();
        });
      });

      containerEl.querySelectorAll('[data-lbl-key]').forEach(inp => {
        inp.addEventListener('input', () => {
          const k = inp.dataset.lblKey;
          const v = inp.value.trim();
          if (v && v !== k) state.data.labels[k] = v;
          else delete state.data.labels[k];
          updateStatusOnly();
        });
      });

      containerEl.querySelectorAll('[data-scalar]').forEach(inp => {
        inp.addEventListener('input', () => {
          state.data.scalars[inp.dataset.scalar] = inp.value;
          updateStatusOnly();
        });
      });

      const btnSolve = containerEl.querySelector('#wiz-btn-solve');
      if (btnSolve) {
        btnSolve.addEventListener('click', () => {
          const parsed = buildParsed();
          const errBox = containerEl.querySelector('#wiz-error');
          if (parsed.errors && parsed.errors.length) {
            if (errBox) errBox.innerHTML = parsed.errors.map(t => '✗ ' + esc(t)).join('<br>');
            return;
          }
          if (errBox) errBox.textContent = '';
          if (cb.onSolve) cb.onSolve(parsed);
        });
      }
    }

    render();
    return { render, buildParsed };
  }

  return { create, OPS, SOLIDS_BY_OP, makeExampleData };
})();
