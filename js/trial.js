// The "trial of one": compare weeks 3–12 on a method with the same woman's own baseline.
import { rng, mean, sd } from './stats.js';
import { SIGNALS } from './methods.js';
import { START } from './simulate.js';

const BOOT = 500;

/**
 * Bootstrap the difference in means and turn it into a verdict.
 * real   = 90% interval excludes 0, change is at least `thr`, and >=80% of resamples agree
 * none   = whole interval sits inside ±thr
 * unsure = anything else (keep logging)
 */
export function verdict(pre, post, thr, r) {
  const diff = mean(post) - mean(pre);
  const boots = [];
  for (let j = 0; j < BOOT; j++) {
    let x = 0, y = 0;
    for (let q = 0; q < pre.length; q++) x += pre[Math.floor(r() * pre.length)];
    for (let q = 0; q < post.length; q++) y += post[Math.floor(r() * post.length)];
    boots.push(y / post.length - x / pre.length);
  }
  boots.sort((a, b) => a - b);
  const lo = boots[Math.floor(BOOT * 0.05)], hi = boots[Math.floor(BOOT * 0.95) - 1];
  const p = boots.filter((x) => Math.sign(x) === Math.sign(diff) && Math.abs(x) >= thr).length / BOOT;
  let v = 'unsure';
  if (lo * hi > 0 && Math.abs(diff) >= thr && p >= 0.8) v = 'real';
  else if (lo > -thr && hi < thr) v = 'none';
  return { diff, lo, hi, p, v, base: mean(pre), bsd: sd(pre) };
}

/** First week on the method where mood sits below baseline−0.5 for two weeks running. */
export function moodOnset(days, baseMood, use) {
  const weeks = [];
  for (let w = 0; w < 12; w++) weeks.push(mean(days.filter((d) => d.i >= START + w * 7 && d.i < START + w * 7 + 7 && use(d)).map((d) => d.mood)));
  for (let w = 0; w < 11; w++) if (weeks[w] < baseMood - 0.5 && weeks[w + 1] < baseMood - 0.5) return w + 1;
  return null;
}

/** @param {{seed:number, adjust:boolean}} opts  adjust = set self-reported stressful days aside */
export function analyze(days, { seed = 11, adjust = true } = {}) {
  const r = rng(seed * 7 + 3);
  const use = (d) => !(adjust && d.st);
  const pre = days.filter((d) => !d.post && use(d));
  const post = days.filter((d) => d.i >= START + 21 && use(d));
  const out = {};
  for (const s of SIGNALS.slice(0, 4)) out[s.k] = verdict(pre.map((d) => d[s.k]), post.map((d) => d[s.k]), s.thr, r);
  out.onset = moodOnset(days, out.mood.base, use);
  // Temperature rhythm: a much smaller day-to-day spread after starting suggests ovulation is paused.
  out.flat = sd(days.filter((d) => d.i >= START + 21).map((d) => d.temp)) / sd(days.filter((d) => !d.post).map((d) => d.temp));
  out.stressN = days.filter((d) => d.post && d.st).length;
  return out;
}
