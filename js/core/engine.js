/* ==========================================================================
   engine.js — jedini ulaz u rješavanje: zadatak -> solver -> koraci sa porijeklom
   Koriste ga aplikacija i testovi, da oboje gledaju potpuno iste korake.
   ========================================================================== */

window.KGEngine = (function () {
  // Zadatak iz zbirke (grafickiData) -> ulaz za solve()
  function fromTask(task, origin) {
    let parsed;
    if (task.presetText) {
      parsed = window.KGParser.parse(task.presetText);
      if (parsed.errors && parsed.errors.length) throw new Error(parsed.errors.join('; '));
    } else if (task.parsedDirect) {
      parsed = JSON.parse(JSON.stringify(task.parsedDirect));
    } else {
      parsed = { type: 'graficki_task', grafickiId: task.id };
    }
    const o = origin || task.origin;
    if (o) parsed.origin = { ox: o.ox, oy: o.oy };
    parsed.label = task.title;
    return parsed;
  }

  function pick(parsed) {
    switch (parsed.type) {
      case 'graficki_task': {
        const base = window.KGGrafickiData.TASKS[parsed.grafickiId];
        if (!base) throw new Error(`Grafički zadatak ${parsed.grafickiId} nije pronađen.`);
        const task = Object.assign({}, base, { origin: parsed.origin || base.origin });
        const solver = {
          planar: window.KGSolverOsnovne, ch3: window.KGSolverTackaPravac, ch4_extra: window.KGSolverDodatni,
          ch5_extra: window.KGSolverDodatni, ch6: window.KGSolverPresjeci, ch7: window.KGSolverProdori
        }[task.spec.solver];
        return { solver, input: task, given: task.spec };
      }
      case 'pdf_task':
        return { solver: window.KGSolverPDF, input: parsed, given: parsed };
      case 'double_transformation':
      case 'single_transformation':
      case 'rotation_frontala':
      case 'rotation_horizontala':
        return { solver: window.KGSolverTransformacija, input: parsed, given: parsed };
      case 'solid_in_plane':
      case 'cube_edge_line':
      case 'solid_edge_line':
      case 'pyramid_axis_sv':
      case 'tetrahedron_edge_line':
      case 'cone_cylinder_plane':
        return { solver: window.KGSolverProjiciranje, input: parsed, given: parsed };
      default:
        throw new Error('Nisam prepoznao tip zadatka. Provjeri podatke ili koristi "Brzi unos".');
    }
  }

  function solve(parsed) {
    const { solver, input, given } = pick(parsed);
    const sol = window.KGStepBuilder.trimAxesToContent(solver.solve(input), 5);
    window.KGSources.analyze(sol.steps, sol.given || given);
    sol.steps.forEach(st => { st.metrics = window.KGStepBuilder.metricsOf(st.prim); });
    return sol;
  }

  return { solve, fromTask };
})();
