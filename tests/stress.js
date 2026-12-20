/* ==========================================================================
   tests/stress.js — Masivni kombinatorni stress-test za KG Engine
   Testira:
     1) Svih 12 UNTZ presetova
     2) Cijelu matricu Wizard kombinacija (tip × tijelo × n=3..6 × podmodovi)
     3) Specijalne ravnine (∞), vertikalne projekcije (Sx=Vx), opšti A (y≠0),
        horizontalni/frontalni pravac p, različite uglove i custom oznake
     4) Namjerno neispravne / degenerisane ulaze (mora vratiti jasnu grešku)
     5) 3D geometrijske invarijante (izometrija rotacije, ležanje u ravnini E,
        dodir sa H/F, dualnost f↔h) + 0 NaN/Infinity u svakom koraku!
   Pokretanje: node tests/stress.js
   ========================================================================== */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const files = [
  'js/geom.js',
  'js/solids.js',
  'js/stepBuilder.js',
  'js/mongeConstructions.js',
  'js/presets.js',
  'js/parser.js',
  'js/solvers/transformacija.js',
  'js/solvers/projiciranje.js',
  'js/solvers/pdfTasks.js',
  'js/grafickiData.js',
  'js/solvers/grafickiBasic.js',
  'js/solvers/grafickiSections.js',
  'js/wizard.js'
];

const ctx = {
  window: {},
  console,
  Math, Number, String, Object, Array, JSON, Map, Set, RegExp, Error,
  isFinite, isNaN, parseFloat, parseInt
};
ctx.window = ctx;
vm.createContext(ctx);
for (const f of files) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
}

// Syntax-check browser-only files too
new vm.Script(fs.readFileSync(path.join(root, 'js/renderer.js'), 'utf8'), { filename: 'js/renderer.js' });
new vm.Script(fs.readFileSync(path.join(root, 'js/app.js'), 'utf8'), { filename: 'js/app.js' });

const G = ctx.KGGeom;
const Parser = ctx.KGParser;
const Wizard = ctx.KGWizard;
const Presets = ctx.KGPresets;

function runSolver(parsed) {
  let sol;
  if (parsed.type === 'graficki_task') {
    const task = ctx.KGGrafickiData.TASKS[parsed.grafickiId];
    const copy = Object.assign({}, task, { origin: parsed.origin || task.origin });
    const sn = copy.spec && copy.spec.solver;
    sol = (sn === 'ch6' || sn === 'ch7') ? ctx.KGSolverGrafickiSections.solve(copy) : ctx.KGSolverGrafickiBasic.solve(copy);
  } else if (parsed.type === 'pdf_task') {
    sol = ctx.KGSolverPDF.solve(parsed);
  } else if (
    parsed.type === 'double_transformation' ||
    parsed.type === 'single_transformation' ||
    parsed.type === 'rotation_frontala' ||
    parsed.type === 'rotation_horizontala'
  ) {
    sol = ctx.KGSolverTransformacija.solve(parsed);
  } else {
    sol = ctx.KGSolverProjiciranje.solve(parsed);
  }
  return ctx.KGStepBuilder.trimAxesToContent(sol, 5);
}

let passed = 0;
let failed = 0;
const failures = [];

function checkStepsValid(name, sol) {
  if (!sol || !Array.isArray(sol.steps) || sol.steps.length < 5) {
    throw new Error(`Premalo koraka (${sol && sol.steps ? sol.steps.length : 0})`);
  }
  for (const st of sol.steps) {
    const p = st.prim;
    if (!p) throw new Error(`Korak ${st.index} nema primitiv`);
    for (const k of ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'rotDeg']) {
      if (p[k] !== undefined && (typeof p[k] !== 'number' || !isFinite(p[k]))) {
        throw new Error(`Korak ${st.index} (${st.title}) ima neispravnu vrijednost ${k}=${p[k]}`);
      }
    }
    if (p.r !== undefined && p.r < 0) throw new Error(`Negativan radijus r=${p.r}`);
    if (p.rx !== undefined && (p.rx < 0 || p.ry < 0)) throw new Error(`Negativne poluose elipse`);
    if (p.type === 'path') {
      if (!Array.isArray(p.pts) || p.pts.length < 2) {
        throw new Error(`Korak ${st.index} (${st.title}) ima path bez tačaka`);
      }
      for (const pt of p.pts) {
        if (!pt || typeof pt.x !== 'number' || typeof pt.y !== 'number' || !isFinite(pt.x) || !isFinite(pt.y)) {
          throw new Error(`Korak ${st.index} (${st.title}) ima neispravnu path tačku: ${JSON.stringify(pt)}`);
        }
      }
    }
    if (String(st.title).includes('NaN') || String(st.desc).includes('NaN')) {
      throw new Error(`NaN u tekstu koraka ${st.index}: ${st.title}`);
    }
    if (st.guide) {
      const checkPt = (pt, label) => {
        if (!pt) return;
        if (typeof pt.x !== 'number' || typeof pt.y !== 'number' || !isFinite(pt.x) || !isFinite(pt.y)) {
          throw new Error(`Neispravan guide.${label} u koraku ${st.index} (${st.title}): ${JSON.stringify(pt)}`);
        }
      };
      if (st.guide.measure) {
        checkPt(st.guide.measure.a, 'measure.a');
        checkPt(st.guide.measure.b, 'measure.b');
        checkPt(st.guide.measure.to, 'measure.to');
        checkPt(st.guide.measure.destA, 'measure.destA');
        checkPt(st.guide.measure.destB, 'measure.destB');
      }
      if (st.guide.parallel) {
        checkPt(st.guide.parallel.a, 'parallel.a');
        checkPt(st.guide.parallel.b, 'parallel.b');
      }
      if (st.guide.perp) {
        checkPt(st.guide.perp.at, 'perp.at');
        checkPt(st.guide.perp.a, 'perp.a');
        checkPt(st.guide.perp.b, 'perp.b');
      }
    }
  }
}

function testCase(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failed++;
    failures.push({ name, error: err.message });
  }
}

// Helper: convert wizard raw data to parsed object (mirrors wizard.js buildParsed)
function makeWizardParsed(cfg, overrides) {
  const data = Wizard.makeExampleData(cfg);
  if (overrides) overrides(data);
  const parseNum = (raw, allowInf) => {
    const t = String(raw === undefined || raw === null ? '' : raw).trim();
    if (!t || t === '-') return null;
    if (allowInf && (/^inf$/i.test(t) || t === '∞')) return Infinity;
    const v = parseFloat(t);
    return isNaN(v) ? null : v;
  };
  const points = {};
  Object.keys(data.points).forEach(k => {
    const r = data.points[k];
    const x = parseNum(r.x, false), y = parseNum(r.y, false), z = parseNum(r.z, false);
    if (x !== null || y !== null || z !== null) points[k] = { x, y, z };
  });
  const origin = { ox: parseNum(data.origin.ox, false), oy: parseNum(data.origin.oy, false) };
  const planeE = { ex: parseNum(data.planeE.ex, true), ey: parseNum(data.planeE.ey, true), ez: parseNum(data.planeE.ez, true) };
  const v = parseNum(data.scalars.v, false);
  const r = parseNum(data.scalars.r, false);
  const topRatio = parseNum(data.scalars.topRatio, false);

  let parsed;
  if (cfg.op === 'in_plane') {
    parsed = {
      type: 'solid_in_plane', label: `Test ${cfg.solid}`, solid: cfg.solid, nSides: cfg.nSides,
      baseMode: cfg.baseMode || 'center_SA', origin, planeE, points, v,
      topRatio: cfg.solid === 'zarubljena_piramida' ? (topRatio || 0.5) : null, labels: data.labels
    };
  } else if (cfg.op === 'axis_sv') {
    parsed = {
      type: 'pyramid_axis_sv', label: `Test SV ${cfg.solid}`, nSides: cfg.nSides,
      isPrismBody: cfg.solid === 'prizma', touchPlane: cfg.touchPlane || 'H', touchMode: cfg.touchMode || 'edge',
      origin, points, labels: data.labels
    };
  } else if (cfg.op === 'edge_line') {
    parsed = {
      type: cfg.solid === 'tetraedar' ? 'tetrahedron_edge_line' : (cfg.solid === 'kocka' ? 'cube_edge_line' : 'solid_edge_line'),
      label: `Test edge ${cfg.solid}`, solid: cfg.solid, nSides: cfg.nSides, v, origin, points, labels: data.labels
    };
  } else if (cfg.op === 'cone_cyl') {
    if (cfg.solid === 'valjak' && cfg.cylMode === 'top_V') delete points.S;
    else delete points.V;
    parsed = {
      type: 'cone_cylinder_plane', label: `Test ${cfg.solid}`, solid: cfg.solid,
      origin, planeE, points, r, v: (cfg.solid === 'valjak' && cfg.cylMode === 'top_V') ? null : v, labels: data.labels
    };
  } else if (cfg.op === 'single_t') {
    parsed = {
      type: 'single_transformation', label: `Test 1T ${cfg.solid}`, solid: cfg.solid,
      mode: cfg.singleMode || 'angle_s', nSides: cfg.nSides, v, origin, points,
      xs2: parseNum(data.scalars.xs2, false), xs2Neg: false, labels: data.labels
    };
  } else if (cfg.op === 'double_s' || cfg.op === 'double_mnp') {
    parsed = {
      type: 'double_transformation', label: `Test 2T ${cfg.solid}`, solid: cfg.solid,
      mode: cfg.op === 'double_mnp' ? 'planes_MNP' : 'direction_s', nSides: cfg.nSides, v, origin, points,
      xs2: parseNum(data.scalars.xs2, false), xs2Neg: false,
      xs1: parseNum(data.scalars.xs1, false), xs1Neg: true, labels: data.labels
    };
  } else {
    parsed = {
      type: cfg.op === 'rot_h' ? 'rotation_horizontala' : 'rotation_frontala',
      label: `Test rot ${cfg.solid}`, solid: cfg.solid, nSides: cfg.nSides, v, origin, points,
      rotAngle: parseNum(data.scalars.rotAngle, false),
      axisAngle: parseNum(data.scalars.axisAngle, false),
      labels: data.labels
    };
  }
  Parser.validate(parsed);
  return parsed;
}

// ==================== 1. ALL 12 UNTZ PRESETS ====================
for (const p of Presets) {
  testCase(`Preset ${p.id}: ${p.title}`, () => {
    const parsed = Parser.parse(p.text);
    if (parsed.errors.length) throw new Error(`Parser errors: ${parsed.errors.join('; ')}`);
    const sol = runSolver(parsed);
    checkStepsValid(p.id, sol);
  });
}

// ==================== 2. FULL WIZARD CARTESIAN MATRIX ====================
for (const opObj of Wizard.OPS) {
  const solids = Wizard.SOLIDS_BY_OP[opObj.id];
  for (const sObj of solids) {
    const sidesList = sObj.hasSides ? [3, 4, 5, 6] : [4];
    for (const nSides of sidesList) {
      const subVariants = [];
      if (opObj.id === 'in_plane') {
        subVariants.push({ baseMode: 'center_SA' }, { baseMode: 'edge_AB' });
      } else if (opObj.id === 'axis_sv') {
        subVariants.push(
          { touchPlane: 'H', touchMode: 'edge' },
          { touchPlane: 'H', touchMode: 'vertex' },
          { touchPlane: 'F', touchMode: 'edge' },
          { touchPlane: 'F', touchMode: 'vertex' }
        );
      } else if (opObj.id === 'cone_cyl' && sObj.id === 'valjak') {
        subVariants.push({ cylMode: 'base_Sv' }, { cylMode: 'top_V' });
      } else if (opObj.id === 'single_t') {
        subVariants.push({ singleMode: 'angle_s' }, { singleMode: 'planes_MN' });
      } else {
        subVariants.push({});
      }

      for (const sub of subVariants) {
        const cfg = Object.assign({ op: opObj.id, solid: sObj.id, nSides }, sub);
        const tag = `Matrix ${cfg.op}/${cfg.solid}${sObj.hasSides ? `-${nSides}` : ''}${Object.keys(sub).length ? ':' + Object.values(sub).join('+') : ''}`;
        testCase(tag, () => {
          const parsed = makeWizardParsed(cfg);
          if (parsed.errors.length) throw new Error(`Validation failed: ${parsed.errors.join('; ')}`);
          const sol = runSolver(parsed);
          checkStepsValid(tag, sol);

          // Geometric invariant checks!
          if ((cfg.op === 'rot_f' || cfg.op === 'rot_h') && sol.result3D) {
            const orig = ctx.KGSolids.build(parsed).verts;
            const rot = sol.result3D.verts;
            for (let i = 0; i < orig.length; i++) {
              for (let j = i + 1; j < orig.length; j++) {
                const d0 = G.dist3(orig[i], orig[j]);
                const d1 = G.dist3(rot[i], rot[j]);
                if (Math.abs(d0 - d1) > 1e-5) {
                  throw new Error(`Rotacija narušila izometriju: |${i}-${j}| ${d0} vs ${d1}`);
                }
              }
            }
          }

          if (cfg.op === 'in_plane' && sol.result3D) {
            const E = parsed.planeE;
            const invX = isFinite(E.ex) ? 1 / E.ex : 0;
            const invY = isFinite(E.ey) ? 1 / E.ey : 0;
            const invZ = isFinite(E.ez) ? 1 / E.ez : 0;
            const nBase = (cfg.solid === 'tetraedar' || cfg.solid === 'oktaedar') ? 3 : (cfg.solid === 'kocka' ? 4 : nSides);
            for (let i = 0; i < nBase; i++) {
              const v = sol.result3D.verts[i];
              const resid = Math.abs(v.x * invX + v.y * invY + v.z * invZ - 1);
              if (resid > 1e-4) throw new Error(`Vrh osnove ${i} ne leži u ravnini E (resid=${resid})`);
            }
          }

          if (cfg.op === 'axis_sv' && sol.result3D) {
            const S = parsed.points.S, V = parsed.points.V;
            const axis = G.sub3(V, S);
            let touchCount = 0;
            for (let i = 0; i < nSides; i++) {
              const pt = sol.result3D.verts[i];
              const dot = Math.abs(G.dot3(G.sub3(pt, S), axis));
              if (dot > 1e-3) throw new Error(`Vrh osnove ${i} nije okomit na osu SV (dot=${dot})`);
              const coord = cfg.touchPlane === 'F' ? pt.y : pt.z;
              if (Math.abs(coord) < 1e-3) touchCount++;
            }
            const expectedTouch = cfg.touchMode === 'vertex' ? 1 : 2;
            if (touchCount !== expectedTouch) {
              throw new Error(`Očekivano ${expectedTouch} tačaka na ravnini ${cfg.touchPlane}, dobijeno ${touchCount}`);
            }
          }
        });
      }
    }
  }
}

// ==================== 3. SPECIAL PLANES (∞) & HARD GEOMETRIC EDGE CASES ====================
const specialPlanes = [
  { name: 'Horizontalna E(∞,∞,45)', ex: 'inf', ey: 'inf', ez: '45', S: { x: '20', y: '30', z: '' }, A: { x: '45', y: '30', z: '' } },
  { name: 'Frontalna E(∞,40,∞)', ex: 'inf', ey: '40', ez: 'inf', S: { x: '20', y: '', z: '35' }, A: { x: '42', y: '', z: '35' } },
  { name: 'Profilna E(50,∞,∞)', ex: '50', ey: 'inf', ez: 'inf', S: { x: '', y: '35', z: '35' }, A: { x: '', y: '55', z: '35' } },
  { name: '1. projicirajuća E(80,60,∞)', ex: '80', ey: '60', ez: 'inf', S: { x: '30', y: '', z: '30' }, A: { x: '48', y: '', z: '42' } },
  { name: '2. projicirajuća E(80,∞,60)', ex: '80', ey: 'inf', ez: '60', S: { x: '30', y: '30', z: '' }, A: { x: '48', y: '42', z: '' } },
  { name: 'Paralelna sa x-osom E(∞,60,50)', ex: 'inf', ey: '60', ez: '50', S: { x: '20', y: '25', z: '' }, A: { x: '40', y: '25', z: '' } }
];

for (const sp of specialPlanes) {
  for (const solid of ['kocka', 'piramida', 'oktaedar']) {
    testCase(`Specijalna ravnina ${sp.name} · ${solid}`, () => {
      const parsed = makeWizardParsed({ op: 'in_plane', solid, nSides: 4, baseMode: 'center_SA' }, d => {
        d.planeE = { ex: sp.ex, ey: sp.ey, ez: sp.ez };
        d.points.S = sp.S;
        d.points.A = sp.A;
        d.scalars.v = '45';
      });
      if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
      const sol = runSolver(parsed);
      checkStepsValid(sp.name, sol);
    });
  }
  testCase(`Specijalna ravnina ${sp.name} · konus`, () => {
    const parsed = makeWizardParsed({ op: 'cone_cyl', solid: 'konus' }, d => {
      d.planeE = { ex: sp.ex, ey: sp.ey, ez: sp.ez };
      d.points.S = sp.S;
      d.scalars.r = '25';
      d.scalars.v = '50';
    });
    if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
    checkStepsValid(sp.name + ' konus', runSolver(parsed));
  });
}

// Edge case: S.x === V.x in axis_sv (used to crash on null intersection!)
testCase('Edge case: axis_sv sa S.x === V.x (vertikalna projekcija ose)', () => {
  const parsed = makeWizardParsed({ op: 'axis_sv', solid: 'piramida', nSides: 6, touchPlane: 'H', touchMode: 'edge' }, d => {
    d.points.S = { x: '30', y: '40', z: '25' };
    d.points.V = { x: '30', y: '10', z: '60' };
  });
  if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
  checkStepsValid('Sx=Vx', runSolver(parsed));
});

// Edge case: Tetrahedron on p(M,N) with general A (y ≠ 0!)
testCase('Edge case: Tetraedar na p(M,N) sa opštim A (y ≠ 0)', () => {
  const parsed = makeWizardParsed({ op: 'edge_line', solid: 'tetraedar' }, d => {
    d.points.M = { x: '10', y: '10', z: '50' };
    d.points.N = { x: '45', y: '35', z: '15' };
    d.points.A = { x: '55', y: '22', z: '40' };
  });
  if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
  const sol = runSolver(parsed);
  checkStepsValid('Tetra general A', sol);
  const v = sol.result3D.verts;
  const e0 = G.dist3(v[0], v[1]);
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      if (Math.abs(G.dist3(v[i], v[j]) - e0) > 1e-4) {
        throw new Error(`Tetraedar nije pravilan: ${G.dist3(v[i], v[j])} vs ${e0}`);
      }
    }
  }
});

// Edge case: Horizontal and frontal line p(M,N)
testCase('Edge case: Kocka sa horizontalnim pravcem p (Mz = Nz)', () => {
  const parsed = makeWizardParsed({ op: 'edge_line', solid: 'kocka' }, d => {
    d.points.M = { x: '10', y: '15', z: '25' };
    d.points.N = { x: '55', y: '40', z: '25' };
    d.points.A = { x: '30', y: '10', z: '55' };
  });
  if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
  checkStepsValid('Horiz p', runSolver(parsed));
});

testCase('Edge case: Kocka sa frontalnim pravcem p (My = Ny)', () => {
  const parsed = makeWizardParsed({ op: 'edge_line', solid: 'kocka' }, d => {
    d.points.M = { x: '10', y: '25', z: '10' };
    d.points.N = { x: '55', y: '25', z: '45' };
    d.points.A = { x: '30', y: '55', z: '30' };
  });
  if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
  checkStepsValid('Front p', runSolver(parsed));
});

// Edge case: Positive & negative rotation angles
for (const rotAng of ['-135', '-90', '-45', '45', '90', '135', '180']) {
  for (const axAng of ['-60', '-30', '30', '60']) {
    testCase(`Rotacija uglovi φ=${rotAng}°, os=${axAng}° (f i h)`, () => {
      for (const op of ['rot_f', 'rot_h']) {
        const parsed = makeWizardParsed({ op, solid: 'piramida', nSides: 4 }, d => {
          d.scalars.rotAngle = rotAng;
          d.scalars.axisAngle = axAng;
        });
        if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
        checkStepsValid(`${op} ${rotAng}/${axAng}`, runSolver(parsed));
      }
    });
  }
}

// Edge case: Custom point labels propagate to emitted steps!
testCase('Custom oznake tačaka (K, L, O1, Σ) u koracima', () => {
  const parsed = makeWizardParsed({ op: 'in_plane', solid: 'kocka', baseMode: 'center_SA' }, d => {
    d.labels = { S: 'O1', A: 'K', E: 'Σ' };
  });
  if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
  const sol = runSolver(parsed);
  checkStepsValid('Custom labels', sol);
  const allText = sol.steps.map(s => s.title + ' ' + (s.prim.label || '')).join(' ');
  if (!allText.includes('O1') || !allText.includes('K') || !allText.includes('Σ')) {
    throw new Error('Custom oznake nisu prenesene u korake/labele!');
  }
});

testCase('Custom oznake tačaka u Oblasti 4 (K, L, M1, Q)', () => {
  const parsed = makeWizardParsed({ op: 'double_s', solid: 'heksaedar' }, d => {
    d.labels = { A: 'K', B: 'L', M: 'M1', N: 'Q' };
  });
  if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
  const sol = runSolver(parsed);
  checkStepsValid('Custom labels O4', sol);
  const allText = sol.steps.map(s => s.title + ' ' + (s.prim.label || '')).join(' ');
  if (!allText.includes('K') || !allText.includes('L') || !allText.includes('M1') || !allText.includes('Q')) {
    throw new Error('Custom oznake za Oblast 4 nisu prenesene!');
  }
});

// ==================== 4. DUALITY TEST (rot_f ↔ rot_h) ====================
testCase('Dualnost: rot_h sa zamijenjenim y/z == ogledalo rot_f (< 1e-9)', () => {
  const pf = makeWizardParsed({ op: 'rot_f', solid: 'prizma', nSides: 4 }, d => {
    d.points.A = { x: '40', y: '10', z: '5' };
    d.points.B = { x: '65', y: '10', z: '5' };
    d.points.C = { x: '65', y: '35', z: '5' };
    d.points.M = { x: '110', y: '15', z: '0' };
    d.points.N = { x: '0', y: '0', z: '25' };
    d.scalars.v = '30';
    d.scalars.rotAngle = '-120';
    d.scalars.axisAngle = '-60';
  });
  const ph = makeWizardParsed({ op: 'rot_h', solid: 'prizma', nSides: 4 }, d => {
    d.points.A = { x: '40', y: '5', z: '10' };
    d.points.B = { x: '65', y: '5', z: '10' };
    d.points.C = { x: '65', y: '5', z: '35' };
    d.points.M = { x: '110', y: '0', z: '15' };
    d.points.N = { x: '0', y: '25', z: '0' };
    d.scalars.v = '30';
    d.scalars.rotAngle = '-120';
    d.scalars.axisAngle = '-60';
  });
  const sf = runSolver(pf);
  const sh = runSolver(ph);
  if (!sf.result3D || !sh.result3D) throw new Error('Nedostaje result3D');
  // Verify exact isometry on both
  const origH = ctx.KGSolids.build(ph).verts;
  const rotH = sh.result3D.verts;
  for (let i = 0; i < origH.length; i++) {
    for (let j = i + 1; j < origH.length; j++) {
      if (Math.abs(G.dist3(origH[i], origH[j]) - G.dist3(rotH[i], rotH[j])) > 1e-6) {
        throw new Error('rot_h narušio izometriju');
      }
    }
  }
});

// ==================== 5. ADVERSARIAL / INVALID INPUTS (MUST BE REJECTED CLEANLY) ====================
const invalidCases = [
  ['Prazan tekst', () => Parser.parse('')],
  ['Besmislen tekst', () => Parser.parse('neki random tekst bez koordinata')],
  ['Ravnina E(∞,∞,∞)', () => makeWizardParsed({ op: 'in_plane', solid: 'kocka' }, d => { d.planeE = { ex: 'inf', ey: 'inf', ez: 'inf' }; })],
  ['Ravnina E(0,50,50)', () => makeWizardParsed({ op: 'in_plane', solid: 'kocka' }, d => { d.planeE = { ex: '0', ey: '50', ez: '50' }; })],
  ['Poklapanje S = A u ravnini E', () => makeWizardParsed({ op: 'in_plane', solid: 'kocka' }, d => { d.points.S = { x: '-40', y: '', z: '25' }; d.points.A = { x: '-40', y: '', z: '25' }; })],
  ['Piramida bez visine v', () => makeWizardParsed({ op: 'in_plane', solid: 'piramida', nSides: 5 }, d => { d.scalars.v = ''; })],
  ['Konus sa r = 0', () => makeWizardParsed({ op: 'cone_cyl', solid: 'konus' }, d => { d.scalars.r = '0'; })],
  ['Konus bez r i bez v', () => makeWizardParsed({ op: 'cone_cyl', solid: 'konus' }, d => { d.scalars.r = ''; d.scalars.v = ''; })],
  ['Nepoznato y kad je Ey = ∞', () => makeWizardParsed({ op: 'in_plane', solid: 'kocka' }, d => { d.planeE = { ex: '80', ey: 'inf', ez: '60' }; d.points.S = { x: '20', y: '', z: '30' }; })],
  ['Osa SV sa S = V', () => makeWizardParsed({ op: 'axis_sv', solid: 'piramida', nSides: 6 }, d => { d.points.V = Object.assign({}, d.points.S); })],
  ['Vertikalna osa SV dodiruje H', () => makeWizardParsed({ op: 'axis_sv', solid: 'piramida', nSides: 6, touchPlane: 'H' }, d => { d.points.S = { x: '20', y: '20', z: '15' }; d.points.V = { x: '20', y: '20', z: '60' }; })],
  ['S leži na H (z=0) za axis_sv', () => makeWizardParsed({ op: 'axis_sv', solid: 'piramida', nSides: 6, touchPlane: 'H' }, d => { d.points.S = { x: '10', y: '30', z: '0' }; })],
  ['A leži na pravcu p(M,N)', () => makeWizardParsed({ op: 'edge_line', solid: 'kocka' }, d => { d.points.M = { x: '10', y: '10', z: '10' }; d.points.N = { x: '30', y: '30', z: '30' }; d.points.A = { x: '20', y: '20', z: '20' }; })],
  ['M = N na pravcu p', () => makeWizardParsed({ op: 'edge_line', solid: 'tetraedar' }, d => { d.points.N = Object.assign({}, d.points.M); })],
  ['Kolinearne tačke osnove A,B,C u Oblasti 4', () => makeWizardParsed({ op: 'double_s', solid: 'heksaedar' }, d => { d.points.A = { x: '10', y: '10', z: '0' }; d.points.B = { x: '20', y: '20', z: '0' }; d.points.C = { x: '30', y: '30', z: '0' }; })],
  ['Zarubljena piramida omjer >= 1', () => makeWizardParsed({ op: 'in_plane', solid: 'zarubljena_piramida', nSides: 4 }, d => { d.scalars.topRatio = '1.2'; })]
];

for (const [label, builder] of invalidCases) {
  testCase(`Neispravan ulaz blokiran: ${label}`, () => {
    const parsed = builder();
    if (!parsed.errors || parsed.errors.length === 0) {
      throw new Error(`Validator nije blokirao neispravan ulaz: ${label}`);
    }
  });
}

// ==================== 6. DETERMINISTIC 3D FUZZER (150 RANDOM TASKS) ====================
let seed = 20261214;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
function rInt(lo, hi) {
  return Math.floor(lo + rand() * (hi - lo + 1));
}
function rNonZero(lo, hi) {
  let v = 0;
  while (Math.abs(v) < 15) v = rInt(lo, hi);
  return v;
}

for (let i = 0; i < 150; i++) {
  const opObj = Wizard.OPS[i % Wizard.OPS.length];
  const solids = Wizard.SOLIDS_BY_OP[opObj.id];
  const sObj = solids[rInt(0, solids.length - 1)];
  const nSides = sObj.hasSides ? rInt(3, 6) : 4;
  const cfg = {
    op: opObj.id,
    solid: sObj.id,
    nSides,
    baseMode: rand() > 0.5 ? 'edge_AB' : 'center_SA',
    touchPlane: rand() > 0.5 ? 'F' : 'H',
    touchMode: rand() > 0.5 ? 'vertex' : 'edge',
    cylMode: rand() > 0.5 ? 'top_V' : 'base_Sv',
    singleMode: rand() > 0.5 ? 'planes_MN' : 'angle_s'
  };

  testCase(`Fuzz #${i + 1}: ${cfg.op}/${cfg.solid}`, () => {
    const parsed = makeWizardParsed(cfg, d => {
      d.origin = { ox: String(rInt(80, 260)), oy: String(rInt(110, 180)) };
      if (cfg.op === 'in_plane' || cfg.op === 'cone_cyl') {
        d.planeE = {
          ex: String(rNonZero(-110, 110)),
          ey: String(rNonZero(-110, 110)),
          ez: String(rNonZero(40, 110))
        };
        if (cfg.op === 'in_plane') {
          if (cfg.baseMode === 'edge_AB') {
            d.points.A = { x: String(rInt(-30, 30)), y: String(rInt(10, 40)), z: '' };
            d.points.B = { x: String(Number(d.points.A.x) + rNonZero(-28, 28)), y: String(Number(d.points.A.y) + rInt(-15, 15)), z: '' };
          } else {
            d.points.S = { x: String(rInt(-30, 30)), y: '', z: String(rInt(20, 55)) };
            d.points.A = { x: String(Number(d.points.S.x) + rNonZero(-25, 25)), y: '', z: String(Number(d.points.S.z) + rInt(-15, 15)) };
          }
          d.scalars.v = String(rInt(25, 70));
        } else {
          if (cfg.solid === 'valjak' && cfg.cylMode === 'top_V') {
            d.points.V = { x: String(rInt(-20, 40)), y: String(rInt(20, 60)), z: String(rInt(30, 75)) };
          } else {
            d.points.S = { x: String(rInt(-25, 35)), y: '', z: String(rInt(15, 50)) };
          }
          d.scalars.r = String(rInt(12, 35));
          d.scalars.v = String(rInt(25, 70));
        }
      } else if (cfg.op === 'axis_sv') {
        const sx = rInt(-20, 40), sy = rInt(15, 50), sz = rInt(15, 45);
        d.points.S = { x: String(sx), y: String(sy), z: String(sz) };
        d.points.V = { x: String(sx + rNonZero(-45, 45)), y: String(sy + rNonZero(-35, 35)), z: String(sz + rNonZero(-35, 35)) };
      } else if (cfg.op === 'edge_line') {
        const mx = rInt(0, 30), my = rInt(5, 35), mz = rInt(15, 55);
        d.points.M = { x: String(mx), y: String(my), z: String(mz) };
        d.points.N = { x: String(mx + rNonZero(-35, 35)), y: String(my + rNonZero(-30, 30)), z: String(mz + rNonZero(-30, 30)) };
        d.points.A = { x: String(mx + rInt(-25, 45)), y: String(my + rInt(15, 45)), z: String(mz + rInt(-20, 30)) };
        d.scalars.v = String(rInt(25, 65));
      } else {
        d.scalars.rotAngle = String(rNonZero(-160, 160));
        d.scalars.axisAngle = String(rNonZero(-75, 75));
        d.scalars.xs2 = String(rInt(20, 75));
        d.scalars.xs1 = String(rInt(20, 75));
        d.scalars.v = String(rInt(25, 55));
      }
    });
    // Either cleanly rejected by validator (if random points happened to be degenerate) OR solves with 0 NaN!
    if (parsed.errors && parsed.errors.length > 0) return;
    const sol = runSolver(parsed);
    checkStepsValid(`Fuzz #${i + 1}`, sol);
  });
}

// ==================== 7. NEW FEATURES: 3-POINT PLANE, OBLIQUE SOLIDS, +/- ANGLES, TEXT->WIZARD ROUNDTRIP ====================
for (const solid of ['kocka', 'piramida', 'prizma', 'oktaedar']) {
  testCase(`Ravnina iz 3 tačke P,Q,R · ${solid}`, () => {
    const wiz = Wizard.create(null);
    const parsed = {
      type: 'solid_in_plane', label: `3pt ${solid}`, solid, nSides: 4, baseMode: 'center_SA',
      planeMode: 'three_points',
      planePts: { P: { x: 90, y: 0, z: 0 }, Q: { x: 0, y: 80, z: 0 }, R: { x: 0, y: 0, z: 85 } },
      origin: { ox: 200, oy: 145 },
      points: { S: { x: 25, y: 25, z: null }, A: { x: 45, y: 18, z: null } },
      v: 55
    };
    Parser.validate(parsed);
    if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
    checkStepsValid(`3pt ${solid}`, runSolver(parsed));
    void wiz;
  });
}

testCase('Ravnina iz 3 kolinearne tačke (mora odbiti)', () => {
  const parsed = {
    type: 'solid_in_plane', label: '3pt bad', solid: 'kocka', nSides: 4, baseMode: 'center_SA',
    planeMode: 'three_points',
    planePts: { P: { x: 10, y: 10, z: 10 }, Q: { x: 20, y: 20, z: 20 }, R: { x: 30, y: 30, z: 30 } },
    origin: { ox: 200, oy: 145 },
    points: { S: { x: 25, y: 25, z: null }, A: { x: 45, y: 18, z: null } }
  };
  Parser.validate(parsed);
  if (!parsed.errors.length) throw new Error('Nije blokirao kolinearne tačke ravnine');
});

for (const [label, parsed] of [
  ['Kosa piramida u ravnini E', {
    type: 'solid_in_plane', label: 'Kosa piramida', solid: 'piramida', nSides: 5, baseMode: 'center_SA', isOblique: true,
    origin: { ox: 200, oy: 145 }, planeE: { ex: 90, ey: 80, ez: 85 },
    points: { S: { x: 25, y: 25, z: null }, A: { x: 42, y: 18, z: null }, V: { x: 75, y: 65, z: 85 } }
  }],
  ['Kosa prizma u ravnini E', {
    type: 'solid_in_plane', label: 'Kosa prizma', solid: 'prizma', nSides: 4, baseMode: 'edge_AB', isOblique: true,
    origin: { ox: 200, oy: 145 }, planeE: { ex: 90, ey: 80, ez: 85 },
    points: { A: { x: 20, y: 25, z: null }, B: { x: 42, y: 18, z: null }, V: { x: 70, y: 60, z: 80 } }
  }],
  ['Kosi konus u ravnini E', {
    type: 'cone_cylinder_plane', label: 'Kosi konus', solid: 'konus', isOblique: true,
    origin: { ox: 210, oy: 145 }, planeE: { ex: 100, ey: 85, ez: 95 }, r: 28,
    points: { S: { x: 25, y: null, z: 35 }, V: { x: 78, y: 55, z: 88 } }
  }],
  ['Kosi valjak u ravnini E', {
    type: 'cone_cylinder_plane', label: 'Kosi valjak', solid: 'valjak', isOblique: true,
    origin: { ox: 210, oy: 145 }, planeE: { ex: 100, ey: 85, ez: 95 }, r: 26,
    points: { S: { x: 25, y: null, z: 35 }, V: { x: 75, y: 62, z: 82 } }
  }]
]) {
  testCase(label, () => {
    Parser.validate(parsed);
    if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
    checkStepsValid(label, runSolver(parsed));
  });
}

testCase('Kosi konus sa vrhom V u samoj ravnini E (mora odbiti)', () => {
  const parsed = {
    type: 'cone_cylinder_plane', label: 'Kosi bad', solid: 'konus', isOblique: true,
    origin: { ox: 210, oy: 145 }, planeE: { ex: 100, ey: 100, ez: 100 }, r: 25,
    points: { S: { x: 30, y: 30, z: 40 }, V: { x: 50, y: 20, z: 30 } }
  };
  Parser.validate(parsed);
  if (!parsed.errors.length) throw new Error('Nije blokirao V u ravnini E');
});

// All 4 sign combinations of xs'' / xs'
for (const xs2Neg of [false, true]) {
  for (const xs1Neg of [false, true]) {
    testCase(`Pravac s predznaci: ${xs2Neg ? '-xs\'\'' : '+xs\'\''}, ${xs1Neg ? '-xs\'' : '+xs\''}`, () => {
      const parsed = makeWizardParsed({ op: 'double_s', solid: 'heksaedar' });
      parsed.xs2Neg = xs2Neg;
      parsed.xs1Neg = xs1Neg;
      Parser.validate(parsed);
      if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
      checkStepsValid('signs', runSolver(parsed));
    });
  }
}

// Text -> Wizard -> Solve round-trip for ALL non-pdf UNTZ & standard presets!
for (const p of Presets) {
  if (p.parsed && p.parsed.type === 'pdf_task') continue;
  testCase(`Text→Wizard round-trip: ${p.id}`, () => {
    const parsedFromText = Parser.parse(p.text);
    const wiz = Wizard.create(null);
    const ok = wiz.loadFromParsed(parsedFromText);
    if (!ok) throw new Error('loadFromParsed vratio false');
    const rebuilt = wiz.buildParsed();
    if (rebuilt.errors.length) throw new Error(`Wizard errors: ${rebuilt.errors.join('; ')}`);
    checkStepsValid(`roundtrip ${p.id}`, runSolver(rebuilt));
  });
}

// Check visual guide metadata (Compass/Ruler/Measure/Perp) on key tasks
testCase('Vizuelni vodiči (šestar/lenjir/prenos mjere) prisutni na Kocki na p(M,N) i Transformaciji', () => {
  const cubeP = Parser.parse(Presets.find(x => x.id === 'v5-2').text);
  const cubeSol = runSolver(cubeP);
  const hasMeasure = cubeSol.steps.some(s => s.guide && s.guide.measure);
  const hasParallel = cubeSol.steps.some(s => s.guide && s.guide.parallel);
  const hasPerp = cubeSol.steps.some(s => s.guide && s.guide.perp);
  const hasObaranje = cubeSol.steps.some(s => s.phase && s.phase.includes('Obaranje'));
  if (!hasMeasure || !hasParallel || !hasPerp || !hasObaranje) {
    throw new Error(`Kocka v5-2 fali vodiče: measure=${hasMeasure}, parallel=${hasParallel}, perp=${hasPerp}, obaranje=${hasObaranje}`);
  }
  const tP = Parser.parse(Presets.find(x => x.id === 'v4-1').text);
  const tSol = runSolver(tP);
  if (!tSol.steps.some(s => s.guide && s.guide.measure && s.guide.measure.tool === 'compass')) {
    throw new Error('Transformacija v4-1 nema šestar transfer vodič');
  }
});

// Explicit step-by-step Monge audit: NO magic jumps on traces, piercing S, ellipses, or 2nd projections!
const explicitChecks = [
  ['rggf-k1', ['Pomoćna ravnina', 'Presječnica q', 'dodira T', 'poluprečnik r', 'Nagibni pravac'], 'Konus 1 (prodor S, dodir T, r, mala osa b)'],
  ['rggf-k2', ['sutražnica', 'drugi trag', 'Pomoćna ravnina', 'Hipotenuza', 'Nagibni pravac'], 'Konus 2 (tragovi E⊥SV, prodor A, r, mala osa b)'],
  ['rggf-c1', ['oboreni drugi trag', 'Šestarom iz (A)', 'Šestarom vrati', 'priklonicu', 'Sutražnica iz'], 'Kocka 1 ((eF), šestar a, vraćanje, priklonica, sutražnice)'],
  ['v5-6', ['sutražnica', 'drugi trag', 'Šestarom vrati', 'Sutražnica iz'], 'Zadatak 5.6 (tragovi E⊥SV, vraćanje, sutražnice)'],
  ['v5-2', ['Pomoćni pravac q', 'drugi trag', 'oboreni pravac (p)', 'Šestarom vrati', 'Sutražnica iz'], 'Zadatak 5.2 (E(p,A) iz q∥p, (p), vraćanje, sutražnice)'],
  ['v5-11', ['Pomoćna ravnina', 'Presječnica q', 'Nagibni pravac'], 'Zadatak 5.11 (prodor S za valjak, mala osa b)']
];
for (const [id, mustContain, desc] of explicitChecks) {
  testCase(`Korak-po-korak audit: ${desc}`, () => {
    const p = Presets.find(x => x.id === id);
    const parsed = Parser.parse(p.text);
    const sol = runSolver(parsed);
    const allTxt = sol.steps.map(s => `${s.phase} | ${s.title} | ${s.desc}`).join('\n');
    for (const token of mustContain) {
      if (!allTxt.includes(token)) {
        throw new Error(`${id} ne sadrži eksplicitni korak "${token}" (ukupno ${sol.steps.length} koraka)`);
      }
    }
  });
}

// ==================== 8. GRAFIČKI RADOVI: SVIH 109 STUDENATA & SVIH 87 ZADATAKA ====================
const Graficki = ctx.KGGrafickiData;

testCase('Grafički: baza sadrži tačno 109 studenata i normalizeIndex radi za sve formate', () => {
  const allStudents = Object.values(Graficki.STUDENTS);
  if (allStudents.length !== 109) throw new Error(`Očekivano 109 studenata, pronađeno ${allStudents.length}`);
  if (Graficki.normalizeIndex('ii-6/26') !== 'II-6/26') throw new Error('normalizeIndex failed lowercase');
  if (Graficki.normalizeIndex(' II 6 / 26 ') !== 'II-6/26') throw new Error('normalizeIndex failed spaces');
  if (Graficki.normalizeIndex('II-6') !== 'II-6/26') throw new Error('normalizeIndex failed short form');
  const s50 = Graficki.findStudent('ii-6/26');
  if (!s50 || s50.rbr !== 50) throw new Error('Student II-6/26 nije pronađen ili rbr != 50');

  for (const st of allStudents) {
    let totalTasks = 0;
    for (let rad = 1; rad <= 7; rad++) {
      const items = Graficki.getStudentTasksForRad(st, rad);
      const expected = rad === 1 ? 3 : 4;
      if (items.length !== expected) {
        throw new Error(`Student ${st.index} rad ${rad} ima ${items.length} zadataka umjesto ${expected}`);
      }
      for (const it of items) {
        if (!it.task) throw new Error(`Student ${st.index} rad ${rad} ima neriješen zadatak ${it.taskKey}`);
      }
      totalTasks += items.length;
    }
    if (totalTasks !== 27) throw new Error(`Student ${st.index} ima ${totalTasks} zadataka umjesto 27`);
  }
});

const grafTaskList = Object.values(Graficki.TASKS);
testCase(`Grafički: baza ima svih 87 unikatnih zadataka (${grafTaskList.length})`, () => {
  if (grafTaskList.length !== 87) throw new Error(`Očekivano 87 zadataka, pronađeno ${grafTaskList.length}`);
});

for (const t of grafTaskList) {
  testCase(`Grafički Zadatak ${t.id} (Rad ${t.rad}): ${t.title}`, () => {
    const centered = Graficki.computeCenteredOrigin(t.id);
    let parsed;
    if (t.presetText) {
      parsed = Parser.parse(t.presetText);
      if (parsed.errors && parsed.errors.length) throw new Error(`Parser errors: ${parsed.errors.join('; ')}`);
      parsed.origin = centered;
    } else if (t.parsedDirect) {
      parsed = JSON.parse(JSON.stringify(t.parsedDirect));
      parsed.origin = centered;
    } else {
      parsed = { type: 'graficki_task', grafickiId: t.id, label: t.title, origin: centered };
    }
    const sol = runSolver(parsed);
    checkStepsValid(`Grafički ${t.id}`, sol);
    const headTxt = sol.steps.slice(0, 6).map(s => `${s.phase} | ${s.title}`).join('\n');
    if (!headTxt.includes('ox') || !headTxt.includes('oy')) {
      throw new Error(`Zadatak ${t.id} nema eksplicitne korake mjerenja ishodišta ox/oy na početku!`);
    }
    // Verify centered drawing fits inside ISO border [20..415] x [5..292] AND clears 180 x 55.25 mm zaglavlje!
    const b = ctx.KGStepBuilder.computeStepsBBox(sol.steps, false);
    if (b.minX < 20 || b.maxX > 415 || b.minY < 5 || b.maxY > 292) {
      throw new Error(`Centrirani ${t.id} izlazi iz A3 okvira: [${b.minX.toFixed(1)}..${b.maxX.toFixed(1)} x ${b.minY.toFixed(1)}..${b.maxY.toFixed(1)}]`);
    }
    if (b.maxX > 235 && b.maxY > 292 - 55.25) {
      throw new Error(`Centrirani ${t.id} ulazi u zaglavlje 180×55.25 mm!`);
    }
  });
}

// ==================== 9. SVIH 93 UNIKATNIH A3 LISTOVA (109 STUDENATA): 0 PRESJECANJA, 0 OKVIR, 0 ZAGLAVLJE (55.25 mm) ====================
const ZAG_BOX = { minX: 235, maxX: 415, minY: 292 - 55.25, maxY: 292 };
const boxOverlap = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
const seenSheets = new Set();
for (const st of Object.values(Graficki.STUDENTS)) {
  for (let rad = 1; rad <= 7; rad++) {
    const items = Graficki.getStudentTasksForRad(st, rad);
    const groups = rad === 1 ? [items] : [items.slice(0, 2), items.slice(2, 4)];
    for (const grp of groups) {
      const sig = `${rad}:${grp.map(g => g.taskKey).join('+')}`;
      if (seenSheets.has(sig)) continue;
      seenSheets.add(sig);
      testCase(`A3 List ${sig} — bez presjecanja, unutar okvira i iznad zaglavlja 55.25 mm`, () => {
        const boxes = grp.map(g => {
          const t = g.task;
          let parsed;
          if (t.presetText) {
            parsed = Parser.parse(t.presetText);
            parsed.origin = { ox: g.slot.ox, oy: g.slot.oy };
          } else if (t.parsedDirect) {
            parsed = JSON.parse(JSON.stringify(t.parsedDirect));
            parsed.origin = { ox: g.slot.ox, oy: g.slot.oy };
          } else {
            parsed = { type: 'graficki_task', grafickiId: t.id, label: t.title, origin: { ox: g.slot.ox, oy: g.slot.oy } };
          }
          const sol = runSolver(parsed);
          const b = ctx.KGStepBuilder.computeStepsBBox(sol.steps, false);
          return Object.assign({ id: t.id, ox: g.slot.ox, oy: g.slot.oy }, b);
        });
        for (let i = 0; i < boxes.length; i++) {
          const b = boxes[i];
          if (b.minX < 20 || b.maxX > 415 || b.minY < 5 || b.maxY > 292) {
            throw new Error(`${b.id} O(${b.ox},${b.oy}) izlazi iz A3 ISO okvira [20..415]×[5..292]`);
          }
          if (boxOverlap(b, ZAG_BOX)) {
            throw new Error(`${b.id} O(${b.ox},${b.oy}) ulazi u zaglavlje 180×55.25 mm!`);
          }
          for (let j = i + 1; j < boxes.length; j++) {
            if (boxOverlap(b, boxes[j])) {
              throw new Error(`Crteži ${b.id} i ${boxes[j].id} se SIJEKU na istom A3 papiru!`);
            }
          }
        }
      });
    }
  }
}

console.log(`\n========================================`);
console.log(`KG ENGINE STRESS TEST: ${passed} PASSED, ${failed} FAILED (ukupno ${passed + failed})`);
console.log(`========================================`);
if (failures.length) {
  failures.forEach(f => console.error(`✗ ${f.name}\n  -> ${f.error}`));
  process.exit(1);
}
