// Synthetic wearable + check-in data for one woman: 8 weeks before a method, 12 weeks on it.
import { rng, gauss } from './stats.js';

export const START = 56; // day the method starts
export const DAYS = 140;

/**
 * @param {object} traits  {age, mood, acne, pcos, irr, mig} (0/1 flags)
 * @param {object} method  entry from METHODS
 * @param {object} opts    {seed, stress}: stress adds an exam fortnight in weeks 6–7 on the method
 */
export function simulate(traits, method, { seed = 11, stress = true } = {}) {
  const r = rng(seed);
  const sens = 0.55 + 0.9 * traits.mood + 0.25 * traits.pcos; // personal mood sensitivity
  const days = [];
  let cycleLen = 28, cycleDay = 0;
  const preStress = new Set();
  while (preStress.size < 4) preStress.add(3 + Math.floor(r() * 50));

  for (let i = 0; i < DAYS; i++) {
    if (cycleDay >= cycleLen) { cycleDay = 0; cycleLen = Math.round(28 + gauss(r) * (traits.irr ? 5 : 1.5)); }
    const post = i >= START;
    const ramp = post ? Math.min(1, (i - START) / 21) : 0; // effects build over 3 weeks
    const keep = 1 - method.flat * ramp;                   // hormonal methods flatten the natural rhythm
    const luteal = cycleDay >= cycleLen - 13 ? 1 : 0;
    const late = cycleDay >= cycleLen - 5 ? 1 : 0;
    const st = post ? (stress && i >= START + 35 && i < START + 49) : preStress.has(i);
    const eff = (k) => method.eff[k] * ramp * (k === 'mood' ? sens : 1);
    days.push({
      i, post, st, lut: luteal * keep,
      mood: Math.max(1, Math.min(10, 6.6 - 1.3 * late * keep + eff('mood') + gauss(r) * 0.7 - (st ? 2 : 0))),
      hrv: 52 - 5 * luteal * keep + eff('hrv') + gauss(r) * 4 - (st ? 9 : 0),
      rhr: 61 + 2 * luteal * keep + eff('rhr') + gauss(r) * 1.3 + (st ? 3 : 0),
      sleep: 7.1 + eff('sleep') + gauss(r) * 0.55 - (st ? 0.9 : 0),
      temp: 36.35 + 0.3 * luteal * keep + gauss(r) * 0.07,
    });
    cycleDay++;
  }
  return days;
}
