/* ==========================================================================
   wizard.js — Brzi unos zadataka na klikove (bez kucanja teksta!)
   Biraš: 1) Tip zadatka -> 2) Tijelo (+ n stranica / uspravno/koso / 3 tačke)
          3) Brojevi + prilagođene oznake tačaka + +/- smjer uglova
   Podržava i loadFromParsed(parsed) za prebacivanje iz Tekst moda u Brzi unos!
   ========================================================================== */

window.KGWizard = (function () {
  const Parser = window.KGParser;
  const BASE_ALPHA = 'ABCDEFGHIJKLMNOP';

  const OPS = [
    { id: 'in_plane', group: 'Oblast 5 · Projiciranje', label: 'Tijelo u ravnini E', sub: 'E(x,y,z) ili 3 tačke · S,A / A–B' },
    { id: 'axis_sv', group: 'Oblast 5 · Projiciranje', label: 'Osa SV (dodiruje H/F)', sub: 'bridom ili vrhom dodiruje H/F' },
    { id: 'edge_line', group: 'Oblast 5 · Projiciranje', label: 'Brid na pravcu p + vrh', sub: 'p(M,N) i tačka A u 3D' },
    { id: 'cone_cyl', group: 'Oblast 5 · Projiciranje', label: 'Valjak / Konus u E', sub: 'uspravni ili kosi · r, v / V' },
    { id: 'double_s', group: 'Oblast 4 · Transf. / Rot.', label: '2 transf. (pravac s)', sub: 'tačke M, N + uglovi xs\'\', xs\'' },
    { id: 'double_mnp', group: 'Oblast 4 · Transf. / Rot.', label: '2 transf. (ravni M,N,P)', sub: 'R⊥F kroz M,N · Q⊥R kroz N,P' },
    { id: 'single_t', group: 'Oblast 4 · Transf. / Rot.', label: '1 transf. (3. proj.)', sub: 'samo 3. projekcija (2×3)' },
    { id: 'rot_f', group: 'Oblast 4 · Transf. / Rot.', label: 'Rotacija oko frontale f', sub: 'ugao φ oko f kroz M, ravan N' },
    { id: 'rot_h', group: 'Oblast 4 · Transf. / Rot.', label: 'Rotacija oko horizontale h', sub: 'ugao φ oko h kroz M, ravan N' }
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
      { id: 'prizma', label: 'Prizma', hasSides: true, canOblique: true },
      { id: 'piramida', label: 'Piramida', hasSides: true, canOblique: true },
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
      { id: 'konus', label: 'Konus (stožac)', canOblique: true },
      { id: 'valjak', label: 'Valjak', canOblique: true }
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
    if (v === Infinity) return 'inf';
    return String(v);
  }

  function esc(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function makeExampleData(cfg) {
    const { op, solid, nSides, baseMode, planeMode, isOblique, touchPlane, cylMode, singleMode } = cfg;
    const data = {
      origin: { ox: '200', oy: '145' },
      planeE: { ex: '-40', ey: '-40', ez: '60' },
      planePts: {
        P: { x: '90', y: '0', z: '0' },
        Q: { x: '0', y: '80', z: '0' },
        R: { x: '0', y: '0', z: '85' }
      },
      points: {},
      labels: {},
      scalars: { v: '60', r: '30', topRatio: '0.5', xs2: '60', xs1: '60', xs2Neg: false, xs1Neg: true, rotAngle: '-120', axisAngle: '-60' }
    };

    if (op === 'in_plane') {
      if (baseMode === 'diag_AC') {
        data.planeE = { ex: 'inf', ey: '40', ez: '70' };
        data.points.A = { x: '15', y: '', z: '20' };
        data.points.C = { x: '70', y: '', z: '50' };
      } else if (planeMode === 'three_points' || baseMode === 'edge_AB') {
        data.planeE = { ex: '90', ey: '80', ez: '85' };
        if (baseMode === 'edge_AB') {
          data.points.A = { x: '20', y: '25', z: '' };
          data.points.B = { x: '45', y: '18', z: '' };
        } else {
          data.points.S = { x: '25', y: '25', z: '' };
          data.points.A = { x: '45', y: '18', z: '' };
        }
        if (isOblique) data.points.V = { x: '70', y: '65', z: '85' };
      } else {
        data.planeE = { ex: '-40', ey: '-40', ez: '60' };
        data.points.S = { x: '-35', y: '', z: '55' };
        data.points.A = { x: '-40', y: '', z: '25' };
        if (isOblique) data.points.V = { x: '15', y: '25', z: '95' };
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
      if (isOblique) {
        data.planeE = { ex: '100', ey: '85', ez: '95' };
        data.points.S = { x: '25', y: '', z: '35' };
        data.points.V = { x: '75', y: '60', z: '85' };
        data.scalars.r = '28';
      } else if (solid === 'valjak' && cylMode === 'top_V') {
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

    // Oblast 4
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
      baseMode: 'center_SA',     // 'center_SA' | 'edge_AB'
      planeMode: 'intercepts',   // 'intercepts' | 'three_points'
      isOblique: false,          // true for kosa piramida/prizma/konus/valjak
      touchPlane: 'H',           // 'H' | 'F'
      touchMode: 'edge',         // 'edge' | 'vertex'
      cylMode: 'base_Sv',        // 'base_Sv' | 'top_V'
      singleMode: 'angle_s',     // 'angle_s' | 'planes_MN'
      showExtraVerts: false,
      isExample: true,
      data: null
    };

    state.data = makeExampleData(state);

    // Compact live SVG schematic explaining what each letter/angle means for the selected task
    function renderGuideCard() {
      const lE = esc(getLabel('E'));
      const lS = esc(getLabel('S'));
      const lA = esc(getLabel('A'));
      const lB = esc(getLabel('B'));
      const lV = esc(getLabel('V'));
      const lM = esc(getLabel('M'));
      const lN = esc(getLabel('N'));
      const lP = esc(getLabel('P'));

      let svgInner = '';
      let bullets = [];

      if (state.op === 'in_plane') {
        const isEdge = state.baseMode === 'edge_AB';
        const meta = currentSolidMeta();
        const isObl = Boolean(state.isOblique && meta.canOblique);
        svgInner = `
          <polygon points="22,94 128,94 188,36 82,36" fill="rgba(59,130,246,0.10)" stroke="#3b82f6" stroke-width="1.3" stroke-dasharray="4 3"/>
          <text x="172" y="48" fill="#60a5fa" font-size="11" font-weight="700">${lE}</text>
          <polygon points="72,76 112,82 132,64 92,58" fill="rgba(225,29,72,0.12)" stroke="#f43f5e" stroke-width="1.5"/>
          <circle cx="102" cy="70" r="3" fill="#34d399"/><text x="108" y="73" fill="#34d399" font-size="10.5" font-weight="700">${lS}</text>
          <circle cx="72" cy="76" r="3" fill="#fbbf24"/><text x="58" y="86" fill="#fbbf24" font-size="10.5" font-weight="700">${lA}</text>
          ${isEdge ? `<circle cx="112" cy="82" r="3" fill="#fbbf24"/><text x="114" y="92" fill="#fbbf24" font-size="10.5" font-weight="700">${lB}</text>` : ''}
          ${isObl
            ? `<line x1="102" y1="70" x2="146" y2="18" stroke="#e2e8f0" stroke-width="1.4" stroke-dasharray="3 2"/><circle cx="146" cy="18" r="3.2" fill="#f43f5e"/><text x="152" y="22" fill="#fda4af" font-size="11" font-weight="700">${lV}</text>`
            : `<line x1="102" y1="70" x2="102" y2="20" stroke="#e2e8f0" stroke-width="1.4" stroke-dasharray="3 2"/><circle cx="102" cy="20" r="3" fill="#f43f5e"/><text x="108" y="25" fill="#fda4af" font-size="10.5" font-weight="700">${state.solid === 'kocka' ? 'a' : 'v'}</text>`
          }
        `;
        bullets = [
          state.planeMode === 'three_points'
            ? `<strong>P, Q, R</strong> — tri tačke koje definišu ravninu osnove ${lE}.`
            : `<strong>${lE}(ex, ey, ez)</strong> — odsječci ravnine na osama (ako je paralelna sa osom, upiši <code>inf</code>).`,
          isEdge
            ? `<strong>${lA}, ${lB}</strong> — dva susjedna vrha osnove u ravnini ${lE} (ostavi 1 koordinatu praznu ako u zadatku piše <code>-</code>).`
            : `<strong>${lS}</strong> = središte osnove, <strong>${lA}</strong> = jedan vrh osnove u ravnini ${lE} (prazno = <code>-</code>).`,
          isObl
            ? `<strong>${lV}</strong> — koordinate vrha / gornjeg centra kosog tijela.`
            : (state.solid === 'kocka' || state.solid === 'tetraedar' || state.solid === 'oktaedar'
              ? `Visina se za ovo tijelo računa automatski iz osnove.`
              : `<strong>v</strong> — visina tijela okomito na ravninu ${lE} (u mm).`)
        ];
      } else if (state.op === 'axis_sv') {
        const isF = state.touchPlane === 'F';
        svgInner = `
          <line x1="16" y1="88" x2="204" y2="88" stroke="#64748b" stroke-width="1.4"/>
          <text x="184" y="83" fill="#94a3b8" font-size="10" font-weight="700">${isF ? 'F (y=0)' : 'H (z=0)'}</text>
          <polygon points="56,88 94,88 106,68 78,56 48,68" fill="rgba(59,130,246,0.14)" stroke="#60a5fa" stroke-width="1.4"/>
          <line x1="77" y1="73" x2="142" y2="20" stroke="#f43f5e" stroke-width="1.8"/>
          <circle cx="77" cy="73" r="3.2" fill="#34d399"/><text x="64" y="75" fill="#34d399" font-size="11" font-weight="700">${lS}</text>
          <circle cx="142" cy="20" r="3.2" fill="#f43f5e"/><text x="148" y="24" fill="#fda4af" font-size="11" font-weight="700">${lV}</text>
          <text x="108" y="42" fill="#cbd5e1" font-size="10">osa ${lS}${lV}</text>
        `;
        bullets = [
          `<strong>${lS}</strong> — središte donje osnove (sve 3 koordinate).`,
          `<strong>${lV}</strong> — ${state.solid === 'prizma' ? 'središte gornje osnove' : 'vrh piramide'} (sve 3 koordinate).`,
          `Osnova je automatski okomita na ${lS}${lV} i ${state.touchMode === 'vertex' ? 'jednim vrhom' : 'jednim bridom'} dodiruje ${isF ? 'frontalnicu F' : 'horizontalnicu H'}.`
        ];
      } else if (state.op === 'edge_line') {
        svgInner = `
          <line x1="22" y1="88" x2="188" y2="54" stroke="#60a5fa" stroke-width="1.7"/>
          <circle cx="48" cy="83" r="3" fill="#60a5fa"/><text x="42" y="98" fill="#93c5fd" font-size="10.5" font-weight="700">${lM}</text>
          <circle cx="158" cy="60" r="3" fill="#60a5fa"/><text x="155" y="75" fill="#93c5fd" font-size="10.5" font-weight="700">${lN}</text>
          <line x1="76" y1="77" x2="128" y2="66" stroke="#f43f5e" stroke-width="2.6"/>
          <polygon points="76,77 128,66 94,28" fill="rgba(225,29,72,0.14)" stroke="#f43f5e" stroke-width="1.4"/>
          <circle cx="94" cy="28" r="3.4" fill="#fbbf24"/><text x="102" y="30" fill="#fbbf24" font-size="11" font-weight="700">${lA}</text>
          <text x="172" y="50" fill="#60a5fa" font-size="10.5" font-weight="700">p</text>
        `;
        bullets = [
          `<strong>${lM}, ${lN}</strong> — dvije zadane tačke pravca p(${lM},${lN}) na kojem leži jedan brid osnove.`,
          `<strong>${lA}</strong> — zadani suprotni/susjedni vrh (unesi sve 3 koordinate; ako je na frontalnici, y = 0).`
        ];
      } else if (state.op === 'cone_cyl') {
        const isCyl = state.solid === 'valjak';
        const isObl = Boolean(state.isOblique);
        svgInner = `
          <ellipse cx="96" cy="78" rx="44" ry="15" fill="rgba(59,130,246,0.14)" stroke="#60a5fa" stroke-width="1.6"/>
          <line x1="96" y1="78" x2="140" y2="78" stroke="#fbbf24" stroke-width="1.4"/><text x="114" y="74" fill="#fbbf24" font-size="10.5" font-weight="700">r</text>
          <circle cx="96" cy="78" r="3" fill="#34d399"/><text x="82" y="82" fill="#34d399" font-size="10.5" font-weight="700">${lS}</text>
          ${isCyl
            ? `<ellipse cx="${isObl ? 124 : 96}" cy="26" rx="44" ry="15" fill="rgba(225,29,72,0.10)" stroke="#f43f5e" stroke-width="1.5"/>
               <line x1="52" y1="78" x2="${isObl ? 80 : 52}" y2="26" stroke="#f43f5e" stroke-width="1.4"/>
               <line x1="140" y1="78" x2="${isObl ? 168 : 140}" y2="26" stroke="#f43f5e" stroke-width="1.4"/>
               <circle cx="${isObl ? 124 : 96}" cy="26" r="3" fill="#f43f5e"/><text x="${isObl ? 131 : 103}" y="29" fill="#fda4af" font-size="10.5" font-weight="700">${lV}</text>`
            : `<line x1="52" y1="78" x2="${isObl ? 132 : 96}" y2="18" stroke="#f43f5e" stroke-width="1.5"/>
               <line x1="140" y1="78" x2="${isObl ? 132 : 96}" y2="18" stroke="#f43f5e" stroke-width="1.5"/>
               <circle cx="${isObl ? 132 : 96}" cy="18" r="3.2" fill="#f43f5e"/><text x="${isObl ? 138 : 103}" y="22" fill="#fda4af" font-size="10.5" font-weight="700">${lV}</text>`
          }
        `;
        bullets = [
          `<strong>${lE}</strong> — ravnina donje osnove (odsječci ili 3 tačke).`,
          `<strong>r</strong> — poluprečnik kružne osnove u mm.`,
          isObl
            ? `<strong>${lS}</strong> (u ravnini ${lE}) i <strong>${lV}</strong> (${isCyl ? 'središte gornje osnove' : 'vrh kosog konusa'}).`
            : (isCyl && state.cylMode === 'top_V'
              ? `<strong>${lV}</strong> — središte gornje osnove (donji centar ${lS} i visina v se računaju okomito na ${lE}).`
              : `<strong>${lS}</strong> (u ravnini ${lE}, jedna koordinata može biti prazna) i visina <strong>v</strong>.`)
        ];
      } else if (state.op === 'rot_f' || state.op === 'rot_h') {
        const isH = state.op === 'rot_h';
        svgInner = `
          <line x1="20" y1="62" x2="200" y2="62" stroke="#475569" stroke-width="1.2" stroke-dasharray="4 3"/>
          <text x="190" y="57" fill="#64748b" font-size="10">x</text>
          <polygon points="36,52 72,52 72,22 36,22" fill="rgba(59,130,246,0.14)" stroke="#60a5fa" stroke-width="1.5"/>
          <text x="46" y="41" fill="#93c5fd" font-size="10" font-weight="700">A..D</text>
          <line x1="158" y1="54" x2="104" y2="16" stroke="#34d399" stroke-width="1.8"/>
          <circle cx="158" cy="54" r="3" fill="#34d399"/><text x="163" y="58" fill="#34d399" font-size="10.5" font-weight="700">${lM}</text>
          <text x="108" y="15" fill="#34d399" font-size="10" font-weight="700">${isH ? "h'" : "f''"} (α°)</text>
          <line x1="88" y1="86" x2="148" y2="44" stroke="#f43f5e" stroke-width="1.5" stroke-dasharray="5 2"/>
          <circle cx="96" cy="80" r="3" fill="#fbbf24"/><text x="80" y="96" fill="#fbbf24" font-size="10.5" font-weight="700">${lN} (${isH ? '1×3' : '2×3'})</text>
          <path d="M 152 24 A 14 14 0 0 1 174 36" fill="none" stroke="#f43f5e" stroke-width="1.6"/>
          <text x="174" y="28" fill="#fda4af" font-size="10.5" font-weight="700">φ°</text>
        `;
        bullets = [
          `<strong>A, B, C…</strong> — vrhovi tijela u 1. i 2. projekciji (za 4-stranu osnovu D može ostati prazno).`,
          `<strong>${lM}</strong> — tačka kroz koju prolazi osa rotacije (${isH ? 'horizontala h' : 'frontala f'}).`,
          `<strong>${lN}</strong> — tačka kroz koju ide ravan transformacije (${isH ? '1×3' : '2×3'}).`,
          `<strong>φ°</strong> = ugao rotacije (npr. <code>-120</code>), <strong>nagib°</strong> = ugao ose ${isH ? 'h' : 'f'} (npr. <code>-60</code>).`
        ];
      } else {
        const isMNP = state.op === 'double_mnp';
        const isSingle = state.op === 'single_t';
        svgInner = `
          <polygon points="24,66 64,66 64,34 24,34" fill="rgba(59,130,246,0.14)" stroke="#60a5fa" stroke-width="1.5"/>
          <text x="32" y="54" fill="#93c5fd" font-size="10" font-weight="700">Tijelo</text>
          <line x1="78" y1="86" x2="122" y2="18" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="5 2"/>
          <circle cx="88" cy="70" r="3" fill="#34d399"/><text x="68" y="82" fill="#34d399" font-size="10.5" font-weight="700">${lM}</text>
          <text x="114" y="16" fill="#fda4af" font-size="10" font-weight="700">2×3 (R⊥F)</text>
          ${!isSingle ? `
            <line x1="126" y1="30" x2="194" y2="76" stroke="#fbbf24" stroke-width="1.6" stroke-dasharray="5 2"/>
            <circle cx="144" cy="42" r="3" fill="#fbbf24"/><text x="148" y="38" fill="#fbbf24" font-size="10.5" font-weight="700">${lN}</text>
            ${isMNP ? `<circle cx="182" cy="68" r="3" fill="#fbbf24"/><text x="184" y="63" fill="#fbbf24" font-size="10.5" font-weight="700">${lP}</text>` : ''}
            <text x="148" y="88" fill="#fbbf24" font-size="10" font-weight="700">3×4 (Q⊥R)</text>
          ` : ''}
        `;
        bullets = [
          `<strong>A, B, C…</strong> — vrhovi tijela (ako je 4-strana osnova, D se računa sam ako ga ostaviš praznog; dodatne vrhove otvori ispod).`,
          isMNP
            ? `<strong>${lM}, ${lN}</strong> definišu 1. ravan transformacije R⊥F (2×3), a <strong>${lN}, ${lP}</strong> drugu ravan Q⊥R (3×4).`
            : (isSingle
              ? (state.singleMode === 'planes_MN'
                ? `<strong>${lM}, ${lN}</strong> — dvije tačke kroz koje ide osa transformacije 2×3.`
                : `<strong>${lM}</strong> + ugao <strong>xs''</strong> — osa 2×3 prolazi kroz ${lM}'' pod uglom xs''.`)
              : `<strong>${lM}</strong> = 1. ravan (R⊥F), <strong>${lN}</strong> = 2. ravan (Q⊥R), <strong>xs''</strong> i <strong>-xs'</strong> = uglovi pravca pogleda s.`)
        ];
      }

      return `
        <div class="wiz-guide-card">
          <div class="wiz-guide-visual">
            <svg viewBox="0 0 220 104" class="wiz-guide-svg" aria-hidden="true">${svgInner}</svg>
          </div>
          <div class="wiz-guide-text">
            <div class="wiz-guide-title">Šta znači koje polje:</div>
            <ul class="wiz-guide-list">${bullets.map(b => `<li>${b}</li>`).join('')}</ul>
          </div>
        </div>
      `;
    }

    // Readable exam-style comparison preview so user can verify every number against their paper!
    function buildExamSummaryHTML(parsed) {
      const fNum = v => (v === null || v === undefined || Number.isNaN(v) ? '—' : (v === Infinity ? '∞' : v));
      const fmtPt = (key, pt) => `${esc(getLabel(key))}(${fNum(pt.x)}, ${fNum(pt.y)}, ${fNum(pt.z)})`;

      const chips = [];
      if (parsed.origin) {
        chips.push(`<span class="pchip pchip-origin"><strong>O</strong>(${fNum(parsed.origin.ox)}, ${fNum(parsed.origin.oy)})</span>`);
      }
      if (parsed.planeE && (state.op === 'in_plane' || state.op === 'cone_cyl')) {
        const fE = v => (v === null || v === undefined || Number.isNaN(v) ? '—' : (v === Infinity ? '∞' : (Math.round(v * 10) / 10)));
        chips.push(`<span class="pchip pchip-plane"><strong>${esc(getLabel('E'))}</strong>(${fE(parsed.planeE.ex)}, ${fE(parsed.planeE.ey)}, ${fE(parsed.planeE.ez)})</span>`);
      }
      Object.keys(parsed.points || {}).forEach(k => {
        chips.push(`<span class="pchip">${fmtPt(k, parsed.points[k])}</span>`);
      });
      if (parsed.r !== undefined && parsed.r !== null) chips.push(`<span class="pchip"><strong>r</strong> = ${parsed.r} mm</span>`);
      const usesV =
        (state.op === 'in_plane' && !parsed.isOblique && (state.solid === 'prizma' || state.solid === 'piramida' || state.solid === 'zarubljena_piramida')) ||
        (state.op === 'edge_line' && (state.solid === 'prizma' || state.solid === 'piramida')) ||
        (state.op === 'cone_cyl' && !parsed.isOblique && !(state.solid === 'valjak' && state.cylMode === 'top_V')) ||
        (!['in_plane', 'axis_sv', 'edge_line', 'cone_cyl'].includes(state.op) && (state.solid === 'prizma' || state.solid === 'piramida'));
      if (usesV && parsed.v !== undefined && parsed.v !== null) chips.push(`<span class="pchip"><strong>v</strong> = ${parsed.v} mm</span>`);
      if (parsed.rotAngle !== undefined && parsed.rotAngle !== null) chips.push(`<span class="pchip"><strong>φ</strong> = ${parsed.rotAngle}°</span>`);
      if (parsed.axisAngle !== undefined && parsed.axisAngle !== null) chips.push(`<span class="pchip"><strong>${state.op === 'rot_h' ? 'h' : 'f'}</strong> = ${parsed.axisAngle}°</span>`);
      if (parsed.xs2 !== undefined && parsed.xs2 !== null) chips.push(`<span class="pchip"><strong>${parsed.xs2Neg ? "-xs''" : "xs''"}</strong> = ${parsed.xs2}°</span>`);
      if (parsed.xs1 !== undefined && parsed.xs1 !== null) chips.push(`<span class="pchip"><strong>${parsed.xs1Neg ? "-xs'" : "xs'"}</strong> = ${parsed.xs1}°</span>`);

      const genMap = {
        kocka: 'kocke', heksaedar: 'heksaedra (kocke)', prizma: 'prizme', piramida: 'piramide',
        zarubljena_piramida: 'zarubljene piramide', tetraedar: 'tetraedra', oktaedar: 'oktaedra',
        konus: 'konusa', valjak: 'valjka'
      };
      const sGen = genMap[state.solid] || currentSolidMeta().label.toLowerCase();
      let sentence = '';
      const nPrefix = currentSolidMeta().hasSides ? `${state.nSides}-strane ` : '';
      if (state.op === 'in_plane') {
        const modeTxt = state.baseMode === 'edge_AB'
          ? `sa bridom ${esc(getLabel('A'))}${esc(getLabel('B'))}`
          : `sa središtem ${esc(getLabel('S'))} i vrhom ${esc(getLabel('A'))}`;
        sentence = `Nacrtati projekcije ${parsed.isOblique ? 'kose ' : ''}${nPrefix}${sGen} u ravnini ${esc(getLabel('E'))} ${modeTxt}${usesV && parsed.v ? `, visine v=${parsed.v} mm` : ''}.`;
      } else if (state.op === 'axis_sv') {
        sentence = `Nacrtati projekcije pravilne ${nPrefix}${sGen} sa osom ${esc(getLabel('S'))}${esc(getLabel('V'))}, koja ${state.touchMode === 'vertex' ? 'vrhom' : 'bridom'} dodiruje ${state.touchPlane === 'F' ? 'frontalnicu F' : 'horizontalnicu H'}.`;
      } else if (state.op === 'edge_line') {
        sentence = `Nacrtati projekcije ${nPrefix}${sGen} kome jedan brid leži na pravcu p(${esc(getLabel('M'))},${esc(getLabel('N'))}), a vrh je ${esc(getLabel('A'))}.`;
      } else if (state.op === 'cone_cyl') {
        sentence = `Nacrtati projekcije ${parsed.isOblique ? 'kosog ' : 'uspravnog '}${sGen} (r=${fNum(parsed.r)} mm) u ravnini ${esc(getLabel('E'))}.`;
      } else if (state.op === 'rot_f' || state.op === 'rot_h') {
        sentence = `Rotirati tijelo (${nPrefix}${sGen}) za φ=${fNum(parsed.rotAngle)}° oko ${state.op === 'rot_h' ? 'horizontale h' : 'frontale f'} tačke ${esc(getLabel('M'))} (nagib ${fNum(parsed.axisAngle)}°), ravan kroz ${esc(getLabel('N'))}.`;
      } else if (state.op === 'double_mnp') {
        sentence = `Dvije transformacije ${nPrefix}${sGen}: R⊥F kroz ${esc(getLabel('M'))},${esc(getLabel('N'))} i Q⊥R kroz ${esc(getLabel('N'))},${esc(getLabel('P'))}.`;
      } else if (state.op === 'single_t') {
        sentence = `Jedna transformacija ${nPrefix}${sGen} u 3. projekciju preko tačke ${esc(getLabel('M'))}.`;
      } else {
        sentence = `Dvije transformacije ${nPrefix}${sGen} u pravcu s (R⊥F kroz ${esc(getLabel('M'))}, Q⊥R kroz ${esc(getLabel('N'))}).`;
      }

      return `
        <div class="wiz-exam-echo">
          <div class="wiz-echo-head">
            <span>Uporedi sa svojim zadatkom</span>
            <span class="wiz-data-badge${state.isExample ? ' is-ex' : ''}">${state.isExample ? 'Primjer brojeva' : 'Tvoji brojevi'}</span>
          </div>
          <p class="wiz-echo-sentence">${sentence}</p>
          <div class="preview-chips">${chips.join('')}</div>
        </div>
      `;
    }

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

    // Load ANY parsed task (from Text parser or Presets) directly into Wizard controls!
    function loadFromParsed(p) {
      if (!p || p.type === 'unknown') return false;
      state.planeMode = 'intercepts';
      state.isOblique = Boolean(p.isOblique);
      state.showExtraVerts = false;

      if (p.type === 'double_transformation') {
        state.op = p.mode === 'planes_MNP' ? 'double_mnp' : 'double_s';
        state.solid = p.solid || 'heksaedar';
      } else if (p.type === 'single_transformation') {
        state.op = 'single_t';
        state.singleMode = p.mode === 'planes_MN' ? 'planes_MN' : 'angle_s';
        state.solid = p.solid || 'heksaedar';
      } else if (p.type === 'rotation_frontala') {
        state.op = 'rot_f';
        state.solid = p.solid || 'heksaedar';
      } else if (p.type === 'rotation_horizontala') {
        state.op = 'rot_h';
        state.solid = p.solid || 'heksaedar';
      } else if (p.type === 'solid_in_plane') {
        state.op = 'in_plane';
        state.solid = p.solid || 'kocka';
        state.baseMode = p.baseMode || 'center_SA';
      } else if (p.type === 'pyramid_axis_sv') {
        state.op = 'axis_sv';
        state.solid = p.isPrismBody ? 'prizma' : 'piramida';
        state.touchPlane = p.touchPlane || 'H';
        state.touchMode = p.touchMode || 'edge';
      } else if (p.type === 'tetrahedron_edge_line') {
        state.op = 'edge_line';
        state.solid = 'tetraedar';
      } else if (p.type === 'cube_edge_line') {
        state.op = 'edge_line';
        state.solid = 'kocka';
      } else if (p.type === 'solid_edge_line') {
        state.op = 'edge_line';
        state.solid = p.solid || 'prizma';
      } else if (p.type === 'cone_cylinder_plane') {
        state.op = 'cone_cyl';
        state.solid = p.solid || 'konus';
        state.cylMode = (state.solid === 'valjak' && p.points && p.points.V && !p.points.S) ? 'top_V' : 'base_Sv';
      }

      if (p.nSides && p.nSides >= 3 && p.nSides <= 6) state.nSides = p.nSides;

      const d = makeExampleData(state);
      d.points = {};
      if (p.origin) {
        d.origin = { ox: fmtVal(p.origin.ox), oy: fmtVal(p.origin.oy) };
      }
      if (p.planeE) {
        d.planeE = { ex: fmtVal(p.planeE.ex), ey: fmtVal(p.planeE.ey), ez: fmtVal(p.planeE.ez) };
      }
      if (p.points) {
        const isPlaneOp = state.op === 'in_plane' || state.op === 'cone_cyl';
        Object.keys(p.points).forEach(k => {
          if (k === 'E' && isPlaneOp) return;
          const pt = p.points[k];
          d.points[k] = { x: fmtVal(pt.x), y: fmtVal(pt.y), z: fmtVal(pt.z) };
        });
      }
      d.labels = Object.assign({}, p.labels || {});
      d.scalars = {
        v: fmtVal(p.v),
        r: fmtVal(p.r),
        topRatio: fmtVal(p.topRatio !== undefined && p.topRatio !== null ? p.topRatio : 0.5),
        xs2: fmtVal(p.xs2),
        xs1: fmtVal(p.xs1),
        xs2Neg: Boolean(p.xs2Neg),
        xs1Neg: p.xs1Neg !== undefined ? Boolean(p.xs1Neg) : true,
        rotAngle: fmtVal(p.rotAngle),
        axisAngle: fmtVal(p.axisAngle)
      };

      // If Oblast 4 preset has extra points (e.g. D, E..H), auto-expand extra verts so user sees all loaded coords!
      if (['double_s', 'double_mnp', 'single_t', 'rot_f', 'rot_h'].includes(state.op)) {
        const hasExtra = Object.keys(d.points).some(k => ['D', 'E', 'F', 'G', 'H', 'V'].includes(k));
        if (hasExtra) state.showExtraVerts = true;
      }

      state.data = d;
      state.isExample = false;
      if (containerEl) render();
      return true;
    }

    function buildParsed() {
      const d = state.data;
      const ox = parseInputVal(d.origin.ox, false);
      const oy = parseInputVal(d.origin.oy, false);
      const origin = { ox, oy };
      const labels = Object.assign({}, d.labels || {});

      const readPt = raw => {
        if (!raw) return null;
        const x = parseInputVal(raw.x, false);
        const y = parseInputVal(raw.y, false);
        const z = parseInputVal(raw.z, false);
        if (x === null && y === null && z === null) return null;
        return { x, y, z };
      };

      const points = {};
      Object.keys(d.points).forEach(k => {
        const pt = readPt(d.points[k]);
        if (pt) points[k] = pt;
      });

      const planeE = {
        ex: parseInputVal(d.planeE.ex, true),
        ey: parseInputVal(d.planeE.ey, true),
        ez: parseInputVal(d.planeE.ez, true)
      };

      const planePts = d.planePts ? {
        P: readPt(d.planePts.P),
        Q: readPt(d.planePts.Q),
        R: readPt(d.planePts.R)
      } : null;

      const v = parseInputVal(d.scalars.v, false);
      const r = parseInputVal(d.scalars.r, false);
      const topRatio = parseInputVal(d.scalars.topRatio, false);
      const xs2 = parseInputVal(d.scalars.xs2, false);
      const xs1 = parseInputVal(d.scalars.xs1, false);
      const rotAngle = parseInputVal(d.scalars.rotAngle, false);
      const axisAngle = parseInputVal(d.scalars.axisAngle, false);

      let parsed;
      const meta = currentSolidMeta();
      const solidTitle = meta.label.toLowerCase();
      const obliqueActive = Boolean(state.isOblique && meta.canOblique);

      if (state.op === 'in_plane') {
        const nSides = meta.hasSides ? state.nSides : (state.solid === 'tetraedar' || state.solid === 'oktaedar' ? 3 : 4);
        parsed = {
          type: 'solid_in_plane',
          label: `Projiciranje (${obliqueActive ? 'kosa ' : ''}${solidTitle}${meta.hasSides ? ` ${nSides}-strana` : ''}) u ravnini ${getLabel('E')}`,
          solid: state.solid,
          nSides,
          baseMode: state.baseMode,
          planeMode: state.planeMode,
          planePts: state.planeMode === 'three_points' ? planePts : null,
          isOblique: obliqueActive,
          origin,
          planeE,
          points,
          v: obliqueActive ? null : v,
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
        const nSides = meta.hasSides ? state.nSides : (state.solid === 'tetraedar' ? 3 : 4);
        parsed = {
          type,
          solid: state.solid,
          nSides,
          v,
          label: `${meta.label} (brid na p(${getLabel('M')},${getLabel('N')}), vrh ${getLabel('A')})`,
          origin,
          points,
          labels
        };
      } else if (state.op === 'cone_cyl') {
        const ptsFiltered = Object.assign({}, points);
        if (!obliqueActive) {
          if (state.solid === 'valjak' && state.cylMode === 'top_V') delete ptsFiltered.S;
          else delete ptsFiltered.V;
        }
        parsed = {
          type: 'cone_cylinder_plane',
          solid: state.solid,
          isOblique: obliqueActive,
          planeMode: state.planeMode,
          planePts: state.planeMode === 'three_points' ? planePts : null,
          label: `${obliqueActive ? 'Kosi' : 'Uspravni'} ${state.solid === 'valjak' ? 'valjak' : 'konus'} u ravnini ${getLabel('E')}`,
          origin,
          planeE,
          points: ptsFiltered,
          r,
          v: (obliqueActive || (state.solid === 'valjak' && state.cylMode === 'top_V')) ? null : v,
          labels
        };
      } else if (state.op === 'single_t') {
        parsed = {
          type: 'single_transformation',
          solid: state.solid,
          mode: state.singleMode,
          nSides: meta.hasSides ? state.nSides : null,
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
          nSides: meta.hasSides ? state.nSides : null,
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
          nSides: meta.hasSides ? state.nSides : null,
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
      const obliqueActive = Boolean(state.isOblique && meta.canOblique);
      const n = meta.hasSides ? state.nSides : (state.solid === 'tetraedar' || state.solid === 'oktaedar' ? 3 : 4);

      if (state.op === 'in_plane') {
        if (state.baseMode === 'diag_AC') {
          specs.push({ key: 'A', hint: '1. vrh dijagonale AC (prazno = iz E)' });
          specs.push({ key: 'C', hint: 'Suprotni vrh dijagonale AC (prazno = iz E)' });
        } else if (state.baseMode === 'edge_AB') {
          specs.push({ key: 'A', hint: '1. vrh brida (prazno = iz E)' });
          specs.push({ key: 'B', hint: '2. vrh brida (prazno = iz E)' });
        } else {
          specs.push({ key: 'S', hint: 'Središte osnove (prazno = iz E)' });
          specs.push({ key: 'A', hint: 'Jedan vrh osnove (prazno = iz E)' });
        }
        if (obliqueActive) {
          specs.push({ key: 'V', hint: state.solid === 'prizma' ? 'Gornji centar kose prizme' : 'Vrh kose piramide', sep: true });
        }
      } else if (state.op === 'axis_sv') {
        specs.push({ key: 'S', hint: 'Središte donje osnove' });
        specs.push({ key: 'V', hint: state.solid === 'prizma' ? 'Središte gornje osnove' : 'Vrh piramide' });
      } else if (state.op === 'edge_line') {
        specs.push({ key: 'M', hint: '1. tačka pravca p' });
        specs.push({ key: 'N', hint: '2. tačka pravca p' });
        specs.push({ key: 'A', hint: 'Zadani vrh tijela' });
      } else if (state.op === 'cone_cyl') {
        if (obliqueActive) {
          specs.push({ key: 'S', hint: 'Središte osnove u ravnini E' });
          specs.push({ key: 'V', hint: state.solid === 'valjak' ? 'Središte gornje osnove' : 'Vrh kosog konusa', sep: true });
        } else if (state.solid === 'valjak' && state.cylMode === 'top_V') {
          specs.push({ key: 'V', hint: 'Središte gornje osnove' });
        } else {
          specs.push({ key: 'S', hint: 'Središte osnove u ravnini E' });
        }
      } else {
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

    function renderPlane3PtRow(key, hint) {
      const pt = state.data.planePts[key] || { x: '', y: '', z: '' };
      return `
        <div class="wiz-pt-row wiz-plane-row">
          <div class="wiz-pt-id">
            <span class="wiz-lbl-static plane">${key}</span>
            <span class="wiz-pt-hint">${esc(hint)}</span>
          </div>
          <div class="wiz-coords">
            <label><span>x</span><input type="text" class="wiz-num" data-plpt="${key}" data-axis="x" value="${esc(pt.x)}" placeholder="0" autocomplete="off" /></label>
            <label><span>y</span><input type="text" class="wiz-num" data-plpt="${key}" data-axis="y" value="${esc(pt.y)}" placeholder="0" autocomplete="off" /></label>
            <label><span>z</span><input type="text" class="wiz-num" data-plpt="${key}" data-axis="z" value="${esc(pt.z)}" placeholder="0" autocomplete="off" /></label>
          </div>
        </div>
      `;
    }

    function renderScalarsHTML() {
      const d = state.data.scalars;
      const meta = currentSolidMeta();
      const obliqueActive = Boolean(state.isOblique && meta.canOblique);
      const items = [];
      const needsV =
        (state.op === 'in_plane' && !obliqueActive && (state.solid === 'prizma' || state.solid === 'piramida' || state.solid === 'zarubljena_piramida')) ||
        (state.op === 'edge_line' && (state.solid === 'prizma' || state.solid === 'piramida')) ||
        (state.op === 'cone_cyl' && !obliqueActive && !(state.solid === 'valjak' && state.cylMode === 'top_V')) ||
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
        items.push(`
          <div class="wiz-scalar">
            <div class="wiz-scalar-head">
              <span>Ugao ${d.xs2Neg ? "-xs''" : "+xs''"} (°)</span>
              <button type="button" class="wiz-sign-btn${d.xs2Neg ? ' neg' : ''}" data-toggle-sign="xs2Neg">${d.xs2Neg ? '−x' : '+x'}</button>
            </div>
            <input type="text" class="wiz-num" data-scalar="xs2" value="${esc(d.xs2)}" placeholder="60" autocomplete="off" />
          </div>
        `);
      }
      if (state.op === 'double_s') {
        items.push(`
          <div class="wiz-scalar">
            <div class="wiz-scalar-head">
              <span>Ugao ${d.xs1Neg ? "-xs'" : "+xs'"} (°)</span>
              <button type="button" class="wiz-sign-btn${d.xs1Neg ? ' neg' : ''}" data-toggle-sign="xs1Neg">${d.xs1Neg ? '−x' : '+x'}</button>
            </div>
            <input type="text" class="wiz-num" data-scalar="xs1" value="${esc(d.xs1)}" placeholder="60" autocomplete="off" />
          </div>
        `);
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
      if (!containerEl) return;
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
          ${buildExamSummaryHTML(parsed)}
          ${msgs.length ? `<div class="pp-msgs">${msgs.join('')}</div>` : ''}
        `;
      }
      if (errBox) errBox.textContent = '';
    }

    function render() {
      if (!containerEl) return;
      const solids = currentSolidList();
      if (!solids.some(s => s.id === state.solid)) state.solid = solids[0].id;
      const meta = currentSolidMeta();
      if (!meta.canOblique) state.isOblique = false;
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
          ${opGroups[g].map(o => `
            <button type="button" class="wiz-pill wiz-op-pill${state.op === o.id ? ' active' : ''}" data-op="${o.id}">
              <span class="wiz-op-title">${esc(o.label)}</span>
              <span class="wiz-op-sub">${esc(o.sub)}</span>
            </button>
          `).join('')}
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
      if (needsPlane) {
        subOpts.push(`
          <div class="wiz-sub-row">
            <span class="wiz-sub-lbl">Ravnina E:</span>
            <div class="wiz-seg">
              <button type="button" class="wiz-seg-btn${state.planeMode === 'intercepts' ? ' active' : ''}" data-planemode="intercepts">Odsječci (ex,ey,ez)</button>
              <button type="button" class="wiz-seg-btn${state.planeMode === 'three_points' ? ' active' : ''}" data-planemode="three_points">3 tačke (P,Q,R)</button>
            </div>
          </div>
        `);
      }
      if (state.op === 'in_plane') {
        const canDiag = state.solid === 'kocka' || ((state.solid === 'piramida' || state.solid === 'prizma') && state.nSides === 4);
        subOpts.push(`
          <div class="wiz-sub-row">
            <span class="wiz-sub-lbl">Osnova:</span>
            <div class="wiz-seg">
              <button type="button" class="wiz-seg-btn${state.baseMode === 'center_SA' ? ' active' : ''}" data-basemode="center_SA">S + vrh A</button>
              <button type="button" class="wiz-seg-btn${state.baseMode === 'edge_AB' ? ' active' : ''}" data-basemode="edge_AB">Brid A–B</button>
              ${canDiag ? `<button type="button" class="wiz-seg-btn${state.baseMode === 'diag_AC' ? ' active' : ''}" data-basemode="diag_AC">Dijag. A–C</button>` : ''}
            </div>
          </div>
        `);
        if (meta.canOblique) {
          subOpts.push(`
            <div class="wiz-sub-row">
              <span class="wiz-sub-lbl">Tip tijela:</span>
              <div class="wiz-seg">
                <button type="button" class="wiz-seg-btn${!state.isOblique ? ' active' : ''}" data-oblique="0">Uspravno (v)</button>
                <button type="button" class="wiz-seg-btn${state.isOblique ? ' active' : ''}" data-oblique="1">Koso (vrh V)</button>
              </div>
            </div>
          `);
        }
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
      if (state.op === 'cone_cyl') {
        subOpts.push(`
          <div class="wiz-sub-row">
            <span class="wiz-sub-lbl">Zadano:</span>
            <div class="wiz-seg">
              <button type="button" class="wiz-seg-btn${!state.isOblique && state.cylMode === 'base_Sv' ? ' active' : ''}" data-conemode="upright_Sv">Uspravni (S + v)</button>
              ${state.solid === 'valjak' ? `<button type="button" class="wiz-seg-btn${!state.isOblique && state.cylMode === 'top_V' ? ' active' : ''}" data-conemode="upright_V">Uspravni (V)</button>` : ''}
              <button type="button" class="wiz-seg-btn${state.isOblique ? ' active' : ''}" data-conemode="oblique_SV">Kosi (S + V)</button>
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

      let planeHTML = '';
      if (needsPlane) {
        if (state.planeMode === 'three_points') {
          planeHTML =
            renderPlane3PtRow('P', '1. tačka ravnine E') +
            renderPlane3PtRow('Q', '2. tačka ravnine E') +
            renderPlane3PtRow('R', '3. tačka ravnine E');
        } else {
          planeHTML = `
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
          `;
        }
      }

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
              <button type="button" id="wiz-btn-reset" class="btn-chip btn-chip-muted">Isprazni</button>
            </div>
          </div>
          ${renderGuideCard()}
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
          state.isOblique = false;
          state.isExample = true;
          const validSolids = currentSolidList();
          if (!validSolids.some(s => s.id === state.solid)) state.solid = validSolids[0].id;
          state.data = makeExampleData(state);
          render();
        });
      });

      containerEl.querySelectorAll('[data-solid]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.solid = btn.dataset.solid;
          state.isOblique = false;
          state.isExample = true;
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

      containerEl.querySelectorAll('[data-planemode]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.planeMode = btn.dataset.planemode;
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

      containerEl.querySelectorAll('[data-oblique]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.isOblique = btn.dataset.oblique === '1';
          state.data = makeExampleData(state);
          render();
        });
      });

      containerEl.querySelectorAll('[data-conemode]').forEach(btn => {
        btn.addEventListener('click', () => {
          const m = btn.dataset.conemode;
          if (m === 'oblique_SV') { state.isOblique = true; state.cylMode = 'base_Sv'; }
          else if (m === 'upright_V') { state.isOblique = false; state.cylMode = 'top_V'; }
          else { state.isOblique = false; state.cylMode = 'base_Sv'; }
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

      containerEl.querySelectorAll('[data-singlemode]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.singleMode = btn.dataset.singlemode;
          state.data = makeExampleData(state);
          render();
        });
      });

      containerEl.querySelectorAll('[data-toggle-sign]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.toggleSign;
          state.data.scalars[key] = !state.data.scalars[key];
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
          state.isExample = true;
          state.data = makeExampleData(state);
          render();
        });
      }

      const btnReset = containerEl.querySelector('#wiz-btn-reset');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          state.isExample = false;
          state.data.planeE = { ex: '', ey: '', ez: '' };
          Object.keys(state.data.points).forEach(k => { state.data.points[k] = { x: '', y: '', z: '' }; });
          state.data.scalars.v = '';
          state.data.scalars.r = '';
          render();
        });
      }

      containerEl.querySelectorAll('[data-origin]').forEach(inp => {
        inp.addEventListener('input', () => {
          state.isExample = false;
          state.data.origin[inp.dataset.origin] = inp.value;
          updateStatusOnly();
        });
      });

      containerEl.querySelectorAll('[data-plane]').forEach(inp => {
        inp.addEventListener('input', () => {
          state.isExample = false;
          state.data.planeE[inp.dataset.plane] = inp.value;
          updateStatusOnly();
        });
      });

      containerEl.querySelectorAll('[data-plpt]').forEach(inp => {
        inp.addEventListener('input', () => {
          state.isExample = false;
          const k = inp.dataset.plpt;
          if (!state.data.planePts[k]) state.data.planePts[k] = { x: '', y: '', z: '' };
          state.data.planePts[k][inp.dataset.axis] = inp.value;
          updateStatusOnly();
        });
      });

      containerEl.querySelectorAll('[data-pt]').forEach(inp => {
        inp.addEventListener('input', () => {
          state.isExample = false;
          const pt = ensurePoint(inp.dataset.pt);
          pt[inp.dataset.axis] = inp.value;
          updateStatusOnly();
        });
      });

      containerEl.querySelectorAll('[data-lbl-key]').forEach(inp => {
        inp.addEventListener('input', () => {
          state.isExample = false;
          const k = inp.dataset.lblKey;
          const v = inp.value.trim();
          if (v && v !== k) state.data.labels[k] = v;
          else delete state.data.labels[k];
          updateStatusOnly();
        });
      });

      containerEl.querySelectorAll('[data-scalar]').forEach(inp => {
        inp.addEventListener('input', () => {
          state.isExample = false;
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

    if (containerEl) render();
    return { render, buildParsed, loadFromParsed };
  }

  return { create, OPS, SOLIDS_BY_OP, makeExampleData };
})();
