import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeCohort, knn, isSplit } from '../js/preview.js';
import { METHODS, methodById, isBlocked } from '../js/methods.js';

const cohort = makeCohort();
const t = { age: 24, mood: 1, acne: 1, pcos: 0, irr: 0, mig: 0 };

test('safety rule: combined pill is blocked with migraine with aura, others are not', () => {
  const mig = { ...t, mig: 1 };
  assert.equal(isBlocked(methodById('coc'), mig), true);
  for (const m of METHODS.filter((x) => x.id !== 'coc')) assert.equal(isBlocked(m, mig), false);
  assert.equal(isBlocked(methodById('coc'), t), false);
});

test('kNN returns rates between 0 and 1 with a margin, for every method', () => {
  for (const m of METHODS) {
    const r = knn(cohort, t, m.id);
    for (const k of ['low', 'acn', 'bl', 'kept']) {
      assert.ok(r[k].pr >= 0 && r[k].pr <= 1);
      assert.ok(r[k].e >= 0);
    }
  }
});

test('women with a history of low mood show more low mood on hormonal methods than those without', () => {
  const withH = knn(cohort, { ...t, mood: 1 }, 'coc').low.pr;
  const without = knn(cohort, { ...t, mood: 0 }, 'coc').low.pr;
  assert.ok(withH > without);
});

test('copper IUD shows less low mood than the combined pill', () => {
  assert.ok(knn(cohort, t, 'cu').low.pr < knn(cohort, t, 'coc').low.pr);
});

test('isSplit flags rates near 50%', () => {
  assert.equal(isSplit({ pr: 0.5 }), true);
  assert.equal(isSplit({ pr: 0.9 }), false);
});
