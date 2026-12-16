import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../js/stats.js';
import { METHODS, methodById } from '../js/methods.js';
import { simulate } from '../js/simulate.js';
import { analyze, verdict } from '../js/trial.js';

const base = { age: 24, mood: 1, acne: 0, pcos: 0, irr: 0, mig: 0 };

test('verdict: a big, consistent shift is a real change', () => {
  const r = rng(1);
  const pre = Array.from({ length: 50 }, () => 6.5 + (r() - 0.5));
  const post = Array.from({ length: 50 }, () => 5.0 + (r() - 0.5));
  assert.equal(verdict(pre, post, 0.5, rng(2)).v, 'real');
});

test('verdict: no shift is "no real change"', () => {
  const r = rng(3);
  const pre = Array.from({ length: 60 }, () => 6.5 + (r() - 0.5) * 0.4);
  const post = Array.from({ length: 60 }, () => 6.5 + (r() - 0.5) * 0.4);
  assert.equal(verdict(pre, post, 0.5, rng(4)).v, 'none');
});

test('copper IUD (no hormones) is not blamed for mood, across many simulated women', () => {
  const cu = methodById('cu');
  let real = 0;
  for (let seed = 1; seed <= 30; seed++) if (analyze(simulate(base, cu, { seed }), { seed }).mood.v === 'real') real++;
  assert.ok(real <= 2, `copper IUD flagged as changing mood in ${real}/30 women`);
});

test('combined pill mood drop is detected in a sensitive woman', () => {
  const coc = methodById('coc');
  let real = 0;
  for (let seed = 1; seed <= 20; seed++) if (analyze(simulate(base, coc, { seed }), { seed }).mood.v === 'real') real++;
  assert.ok(real >= 16, `detected in only ${real}/20`);
});

test('setting stressful days aside stops exam week being blamed on a method', () => {
  const cu = methodById('cu');
  let blamedCounted = 0, blamedAdjusted = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const days = simulate(base, cu, { seed, stress: true });
    if (analyze(days, { seed, adjust: false }).mood.diff < -0.3) blamedCounted++;
    if (analyze(days, { seed, adjust: true }).mood.v === 'real') blamedAdjusted++;
  }
  assert.ok(blamedCounted > blamedAdjusted, 'adjusting should reduce false blame');
  assert.ok(blamedAdjusted <= 2);
});

test('temperature rhythm flattens on the combined pill but not on copper', () => {
  assert.ok(analyze(simulate(base, methodById('coc'), { seed: 5 }), { seed: 5 }).flat < 0.75);
  assert.ok(analyze(simulate(base, methodById('cu'), { seed: 5 }), { seed: 5 }).flat > 0.75);
});

test('same seed gives the same result (reproducible)', () => {
  const a = analyze(simulate(base, METHODS[0], { seed: 9 }), { seed: 9 });
  const b = analyze(simulate(base, METHODS[0], { seed: 9 }), { seed: 9 });
  assert.deepEqual(a, b);
});
