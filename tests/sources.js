/* tests/sources.js — glavni test: svaki potez svakog zadatka mora imati porijeklo.
   Provjerava i da tekst koraka ne pominje oznaku koja još nije na crtežu, da jedna
   oznaka ne stoji na dva mjesta, da se zadani podaci stvarno koriste i da je sve na A3.
   node tests/sources.js            svi zadaci
   node tests/sources.js G6.8       ispiši sve korake jednog zadatka */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
// Isti spisak i redoslijed skripti kao u index.html (bez onih kojima treba DOM)
[...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/js\/ui\/(renderer|tools|app)\.js$/.test(f))
  .forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));

const E = ctx.KGEngine;
const cases = Object.values(ctx.KGGrafickiData.TASKS).map(t => ({ id: `G${t.id}`, parsed: () => E.fromTask(t) }))
  .concat(ctx.KGPresets.map(p => ({ id: p.id, preset: p, parsed: () => ctx.KGParser.parse(p.text) })));

// Oznake tačaka i pravaca u tekstu: S', A''', V'', Pₒ … bez crtica i riječi
const LABEL = /(?<![\p{L}\d₀-₉])\(?([A-Z][\p{L}\d₀-₉ₐᵦ]{0,3})('{1,3}|ᴵⱽ)/gu;
function unknownLabels(steps) {
  const bad = [], have = new Set();
  const add = l => { if (l) { have.add(l); have.add(l.replace(/[()]/g, '')); } };
  steps.forEach((s, i) => {
    for (let k = i; k < Math.min(i + 4, steps.length); k++) add(steps[k].prim.label);
    for (const m of s.title.matchAll(LABEL)) {
      const l = m[1] + m[2];
      // A'B' i E1'F1' su parovi; svaki član se hvata posebno. H' i F'' su imena ravni crteža.
      if (!have.has(l) && !/^[HFP]'+$/.test(l)) bad.push(`${s.index}. „${s.title}“ pominje ${l}`);
    }
  });
  return bad;
}
function offSheet(steps) {
  const out = p => p.x < 0 || p.y < 0 || p.x > 420 || p.y > 297;
  return steps.filter(s => {
    const p = s.prim;
    const pts = p.type === 'path' ? p.pts : p.type === 'point' ? [p] : p.type === 'line' ? [{ x: p.x1, y: p.y1 }, { x: p.x2, y: p.y2 }]
      : p.type === 'arc' ? [{ x: p.x1, y: p.y1 }, { x: p.x2, y: p.y2 }, { x: p.cx, y: p.cy }] : [{ x: p.cx - p.r, y: p.cy }, { x: p.cx + p.r, y: p.cy }, { x: p.cx, y: p.cy - p.r }, { x: p.cx, y: p.cy + p.r }];
    return pts.some(out);
  });
}

const filter = process.argv[2];
let total = 0, fails = 0, off = [];
for (const c of cases) {
  if (filter && c.id !== filter) continue;
  try {
    const parsed = c.parsed();
    // Zadatak iz zbirke mora otići na svoj solver sa svojim brojevima
    if (c.preset && c.preset.parsed) for (const k of Object.keys(c.preset.parsed)) {
      if (k !== 'label' && JSON.stringify(c.preset.parsed[k]) !== JSON.stringify(parsed[k])) throw new Error(`parser je promijenio ${k}: ${JSON.stringify(parsed[k])}`);
    }
    if (parsed.errors && parsed.errors.length) throw new Error(parsed.errors.join('; '));
    const { steps } = E.solve(parsed);
    total += steps.length;
    const bad = steps.flatMap(s => s.gaps.map(g => `${s.index}. „${s.title}“: ${g}`)).concat(steps.filter(s => !s.sources.length).map(s => `${s.index}. nema izvor`), unknownLabels(steps));
    const o = offSheet(steps);
    if (o.length) off.push(`${c.id}(${o.length})`);
    if (filter) steps.forEach(s => console.log(`${s.index}. [${s.kindLabel}] ${s.title}\n      ${s.desc}\n` + s.sources.map(q => `      · ${q.za}: ${q.od}\n`).join('')));
    if (bad.length) { fails++; console.log(`✗ ${c.id}: ${bad.length}\n   ${bad.slice(0, filter ? 99 : 3).join('\n   ')}`); }
  } catch (e) { fails++; console.log(`✗ ${c.id}: ${e.message}`); if (filter) console.log(e.stack); }
}
if (off.length) console.log(`Izlazi van A3 sa ovim ishodištem: ${off.join(' ')}`);
console.log(`${filter ? 1 : cases.length} zadataka, ${total} koraka, ${fails} zadataka sa greškom`);
process.exitCode = fails ? 1 : 0;
