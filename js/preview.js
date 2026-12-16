// "Women like you": k-nearest-neighbour preview over a simulated cohort.
import { rng, mean, sigmoid } from './stats.js';
import { METHODS } from './methods.js';

/** Simulated cohort of 1,500 women with outcomes on every method. */
export function makeCohort(n = 1500, seed = 2026) {
  const r = rng(seed), cohort = [];
  for (let i = 0; i < n; i++) {
    const p = { age: 18 + Math.floor(r() * 28), mood: r() < 0.3 ? 1 : 0, acne: r() < 0.35 ? 1 : 0, pcos: r() < 0.15 ? 1 : 0, irr: r() < 0.22 ? 1 : 0, mig: r() < 0.08 ? 1 : 0, o: {} };
    for (const m of METHODS) {
      const low = r() < sigmoid(-2.1 + 1.7 * p.mood + m.k + 0.3 * p.pcos) ? 1 : 0;
      const acn = r() < sigmoid(-1.2 + m.acne * p.acne + (m.acne > 0 ? 0.4 : 0)) ? 1 : 0;
      const bl = r() < sigmoid(m.bleed - 0.3 * p.irr) ? 1 : 0;
      const kept = r() < sigmoid(1.1 - 1.6 * low + 0.6 * acn * p.acne + 0.4 * bl + (m.id === 'coc' ? 0.3 * p.pcos : 0) + (m.id === 'cu' ? -0.2 : 0)) ? 1 : 0;
      p.o[m.id] = { low, acn, bl, kept };
    }
    cohort.push(p);
  }
  return cohort;
}

const WEIGHTS = { age: 0.08, mood: 1.4, acne: 0.8, pcos: 1, irr: 0.6, mig: 0.5 };

/** Outcome rates among the k most similar women, with a 95% normal-approximation margin. */
export function knn(cohort, traits, methodId, k = 80) {
  const near = cohort
    .map((p) => ({ p, d: Object.keys(WEIGHTS).reduce((s, f) => s + WEIGHTS[f] * (p[f] - traits[f]) ** 2, 0) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, k);
  const rate = (key) => {
    const pr = mean(near.map((x) => x.p.o[methodId][key]));
    return { pr, e: 1.96 * Math.sqrt((pr * (1 - pr)) / k) };
  };
  return { low: rate('low'), acn: rate('acn'), bl: rate('bl'), kept: rate('kept'), k };
}

/** Women "split" on an outcome: EVA should say it is unsure rather than guess. */
export const isSplit = (rate) => Math.abs(rate.pr - 0.5) < 0.12;
