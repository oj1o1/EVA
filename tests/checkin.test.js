import { test } from 'node:test';
import assert from 'node:assert/strict';
import { understand, detectLanguage } from '../js/checkin.js';

test('Hindi: tiredness and exam stress are tagged and the reply is in Hindi', () => {
  const r = understand('आज थकान हो रही है, exam tension bhi hai');
  assert.ok(r.tags.includes('tired'));
  assert.ok(r.tags.includes('stress'));
  assert.equal(r.lang, 'hi');
  assert.equal(r.stressful, true);
  assert.ok(r.score < 6.5);
});

test('Marathi is detected before Hindi (same script)', () => {
  assert.equal(detectLanguage('आज थकवा आहे आणि ताण आहे'), 'mr');
  assert.equal(understand('आज थकवा आहे आणि ताण आहे').lang, 'mr');
});

test('Hinglish in Latin script is treated as Hindi', () => {
  assert.equal(detectLanguage('Aaj bahut khush hoon'), 'hi');
});

test('English good day raises the mood score', () => {
  const r = understand('I feel great and full of energy today');
  assert.equal(r.lang, 'en');
  assert.ok(r.score > 6.5);
  assert.equal(r.stressful, false);
});

test('Nothing recognised asks for more, in the right language', () => {
  assert.match(understand('hello').reply, /Tell me a little more/);
});

test('score always stays between 1 and 10', () => {
  const r = understand('tired stress headache cramps sad anxious bloated acne sleep');
  assert.ok(r.score >= 1 && r.score <= 10);
});
