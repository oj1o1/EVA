// Wires the page together: state, rendering and events. All logic lives in the other modules.
import { mean } from './stats.js';
import { METHODS, SIGNALS, methodById, isBlocked } from './methods.js';
import { simulate, START } from './simulate.js';
import { analyze } from './trial.js';
import { makeCohort, knn, isSplit } from './preview.js';
import { understand } from './checkin.js';
import { getVoice } from './voice.js';

const $ = (id) => document.getElementById(id);
const probe = document.createElement('i');
probe.style.display = 'none';
document.body.appendChild(probe);
const css = (name) => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const S = { m: 'coc', sig1: 'temp', sig2: 'mood', seed: 11, stress: true, adj: true };
const COHORT = makeCohort();
let DAYS, ST, REPLY = { text: '', lang: 'en' };

const traits = () => ({ age: +$('age').value, mood: +$('moodh').checked, acne: +$('acne').checked, pcos: +$('pcos').checked, irr: +$('irr').checked, mig: +$('mig').checked });
const M = () => methodById(S.m);

const face = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="36" rx="22" ry="20" fill="#f7c6d4"/><path d="M32 16c-2-9 6-13 10-12-1 6-5 10-10 12z" fill="#7fd3b0"/><circle cx="25" cy="35" r="3" fill="#4a1d5c"/><circle cx="39" cy="35" r="3" fill="#4a1d5c"/><circle cx="20" cy="42" r="3.5" fill="#ff8f9c" opacity=".7"/><circle cx="44" cy="42" r="3.5" fill="#ff8f9c" opacity=".7"/><path d="M28 43q4 4 8 0" stroke="#4a1d5c" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;

/* ---------- charts ---------- */
function draw(svg, days, key, mode, stats) {
  const W = svg.clientWidth || 600, H = 260, pl = 44, pr = 10, pt = 10, pb = 26, s = SIGNALS.find((x) => x.k === key);
  const ds = mode === 'base' ? days.filter((d) => !d.post) : days;
  const v = ds.map((d) => d[key]), mn = Math.min(...v), mx = Math.max(...v), pad = (mx - mn) * 0.12 || 1, lo = mn - pad, hi = mx + pad;
  const X = (i) => pl + ((i - ds[0].i) / (ds.length - 1)) * (W - pl - pr), Y = (y) => pt + (1 - (y - lo) / (hi - lo)) * (H - pt - pb), bw = (W - pl - pr) / ds.length;
  let g = '';
  if (mode === 'base') ds.forEach((d) => { if (d.lut > 0.5) g += `<rect x="${X(d.i) - bw / 2}" y="${pt}" width="${bw + 0.5}" height="${H - pt - pb}" fill="${css('--rose')}" opacity=".55"/>`; });
  if (mode === 'trial' && stats && stats[key]) {
    const st = stats[key];
    g += `<rect x="${pl}" width="${W - pl - pr}" y="${Y(st.base + st.bsd)}" height="${Math.max(1, Y(st.base - st.bsd) - Y(st.base + st.bsd))}" fill="${css('--rose')}" opacity=".6"/>`;
    g += `<line x1="${X(START)}" x2="${X(START)}" y1="${pt}" y2="${H - pb}" stroke="${css('--ink')}" stroke-dasharray="4 4" opacity=".6"/><text x="${X(START) + 6}" y="${pt + 14}" font-size="13" fill="${css('--ink')}">Started ${esc(M().name.toLowerCase())}</text>`;
  }
  for (let k = 0; k < 4; k++) { const y = lo + ((hi - lo) * k) / 3; g += `<text x="${pl - 6}" y="${Y(y) + 4}" font-size="12" text-anchor="end" fill="${css('--soft')}">${y.toFixed(s.d)}</text>`; }
  const smooth = (arr) => arr.map((d, j) => ({ ...d, [key]: mean(arr.slice(Math.max(0, j - 2), j + 3).map((z) => z[key])) }));
  const path = (arr) => arr.map((d, j) => (j ? 'L' : 'M') + X(d.i).toFixed(1) + ' ' + Y(d[key]).toFixed(1)).join('');
  if (mode === 'base') g += `<path d="${path(smooth(ds))}" fill="none" stroke="${css('--fill')}" stroke-width="2.5"/>`;
  else g += `<path d="${path(smooth(ds.filter((d) => !d.post)))}" fill="none" stroke="${css('--soft')}" stroke-width="2.5"/><path d="${path(smooth(ds.filter((d) => d.post)))}" fill="none" stroke="${css('--fill')}" stroke-width="2.5"/>`;
  ds.forEach((d) => { if (d.st) g += `<circle cx="${X(d.i)}" cy="${Y(d[key])}" r="4" fill="${css('--acc')}"/>`; });
  (mode === 'base' ? [0, 14, 28, 42] : [0, 28, 56, 84, 112]).forEach((w) => { if (w < ds.length) g += `<text x="${X(ds[0].i + w)}" y="${H - 6}" font-size="12" fill="${css('--soft')}">Day ${w + 1}</text>`; });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = g;
}

/* ---------- check-in ---------- */
function renderCheckin() {
  const r = understand($('say').value);
  REPLY = { text: r.reply, lang: r.lang };
  $('parsed').innerHTML = `<div class="chips">${['Mood ' + r.score.toFixed(1) + '/10', ...r.tags].map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div><div class="eva">${face(40)}<div id="evatxt"></div></div>`;
  $('evatxt').textContent = r.reply;
}

/* ---------- preview ---------- */
function renderPreview() {
  const t = traits(), m = M(), R = knn(COHORT, t, m.id), blocked = isBlocked(m, t);
  $('agev').textContent = t.age;
  $('meths').innerHTML = METHODS.map((x) => `<button aria-pressed="${x.id === S.m}" data-m="${x.id}">${x.name}</button>`).join('');
  $('alert').innerHTML = blocked ? `<div class="alert"><b>A rule comes before the model.</b> Methods with oestrogen, like the combined pill, are usually not advised for women who have migraine with aura. EVA won't preview it for you. Please talk to your doctor about the other options.</div>` : '';
  const bars = [['Kept using it after 6 months', R.kept], ['Lighter periods', R.bl], ['Low mood in the first months', R.low], ...(t.acne ? [['Acne got better', R.acn]] : [])];
  $('bars').innerHTML = blocked ? '' : bars.map(([n, v]) => `<div class="bar"><div class="t"><span>${n}</span><span>${Math.round(v.pr * 100)}%</span></div><div class="tr"><div class="f" style="width:${v.pr * 100}%"></div><div class="w" style="left:${Math.max(0, v.pr - v.e) * 100}%;width:${(Math.min(1, v.pr + v.e) - Math.max(0, v.pr - v.e)) * 100}%"></div></div></div>`).join('');
  $('cmp').innerHTML = METHODS.map((x) => `<div><b>${isBlocked(x, t) ? '—' : Math.round(knn(COHORT, t, x.id).low.pr * 100) + '%'}</b>${x.name}</div>`).join('');
  const msg = blocked ? 'Safety first: this one is off the table for you.'
    : isSplit(R.low) ? `Women like you were split on mood with the ${m.name.toLowerCase()}. I'm not sure, so a trial of one matters even more for you.`
    : `I found ${R.k} women most like you. ${Math.round(R.low.pr * 100)}% had low mood in the first months on the ${m.name.toLowerCase()}, give or take ${Math.round(R.low.e * 100)} points. Ready to see what it actually does to you?`;
  $('evasay').innerHTML = face(44) + `<div>${msg}</div>`;
}

/* ---------- trial ---------- */
const WORD = { real: 'Real change', none: 'No real change', unsure: 'Not sure yet' };
function renderTrial() {
  const m = M(), t = traits();
  DAYS = simulate(t, m, { seed: S.seed, stress: S.stress });
  ST = analyze(DAYS, { seed: S.seed, adjust: S.adj });
  $('trialh').textContent = isBlocked(m, t) ? 'Pick another method to run a trial' : `Is it the ${m.name.toLowerCase()}, or is it just life?`;
  $('tabs2').innerHTML = SIGNALS.slice(0, 4).map((s) => `<button aria-pressed="${s.k === S.sig2}" data-s="${s.k}">${s.n}</button>`).join('');
  draw($('c2'), DAYS, S.sig2, 'trial', ST);
  $('verd').innerHTML = SIGNALS.slice(0, 4).map((s) => {
    const a = ST[s.k], shown = +a.diff.toFixed(s.d) === 0 ? (0).toFixed(s.d) : (a.diff >= 0 ? '+' : '') + a.diff.toFixed(s.d);
    const better = a.v === 'real' && Math.sign(a.diff) === s.good;
    const cls = a.v === 'real' ? (better ? 'none' : 'real') : a.v;
    const sure = a.v === 'unsure' ? (a.lo * a.hi > 0 ? 'A small change, maybe too small to matter. Keep logging.' : 'Keep logging; the range still crosses zero.') : `${Math.min(99, Math.round((a.v === 'none' ? 1 - a.p : a.p) * 100))}% sure`;
    return `<div class="v"><div class="lab">${s.n}</div><div class="big">${shown}${s.u}</div><span class="tag ${cls}">${WORD[a.v]}${better ? ' (better)' : ''}</span><div style="font-size:14px;color:var(--soft)">${sure} · range ${a.lo.toFixed(s.d)} to ${a.hi.toFixed(s.d)}</div></div>`;
  }).join('');
  const stressMsg = S.stress ? (S.adj ? `I set aside <b>${ST.stressN} stressful days</b> from weeks 6–7, so exam week isn't blamed on your contraception. Untick "Set stressful days aside" to see how the picture changes.` : 'Stressful days are counted right now, so exam week may look like a side effect.') : '';
  $('tempnote').innerHTML = face(44) + `<div>${ST.onset && ST.mood.v === 'real' ? `Your mood started dropping in <b>week ${ST.onset}</b> on the method. ` : ''}${stressMsg} ${ST.flat < 0.75 ? "Your temperature rhythm has flattened, which usually means ovulation is paused. That's expected on this method, not a problem." : 'Your temperature rhythm still looks like a natural cycle.'}</div>`;
  renderReport();
}

function renderReport() {
  const m = M();
  const line = (k) => { const a = ST[k], x = SIGNALS.find((z) => z.k === k); return `${x.n}: ${a.diff >= 0 ? '+' : ''}${a.diff.toFixed(x.d)}${x.u} vs her baseline (90% range ${a.lo.toFixed(x.d)} to ${a.hi.toFixed(x.d)}) — ${a.v === 'real' ? 'likely a real change' : a.v === 'none' ? 'no meaningful change' : 'not enough evidence yet'}`; };
  $('rep').textContent = `EVA personal trial summary (simulated)
Method: ${m.name}, started on day ${START + 1}
Baseline: 8 weeks of Luna ring data and daily check-ins
Compared: weeks 3–12 on the method vs her own baseline

${['mood', 'hrv', 'rhr', 'sleep'].map(line).join('\n')}
${ST.onset && ST.mood.v === 'real' ? `Mood drop began in week ${ST.onset}.` : 'No sustained mood drop detected.'}
${S.stress && S.adj ? `${ST.stressN} self-reported stressful days were excluded.` : ''}
Temperature rhythm: ${ST.flat < 0.75 ? 'flattened (ovulation likely paused, expected on this method)' : 'natural cycle pattern still present'}

Questions to discuss: Is this change worth acting on? Would a different dose or method suit her better?
EVA does not diagnose or recommend stopping a medicine.`;
}

function renderBaseline() {
  $('tabs1').innerHTML = SIGNALS.filter((s) => s.k !== 'sleep').map((s) => `<button aria-pressed="${s.k === S.sig1}" data-s="${s.k}">${s.n}</button>`).join('');
  draw($('c1'), DAYS, S.sig1, 'base');
}

/* ---------- events ---------- */
const onBtn = (id, fn) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) fn(b); });
onBtn('tabs1', (b) => { S.sig1 = b.dataset.s; renderBaseline(); });
onBtn('tabs2', (b) => { S.sig2 = b.dataset.s; renderTrial(); });
onBtn('meths', (b) => { S.m = b.dataset.m; renderPreview(); renderTrial(); });
$('form').addEventListener('input', () => { renderPreview(); renderTrial(); renderBaseline(); });
$('stress').addEventListener('change', (e) => { S.stress = e.target.checked; renderTrial(); });
$('adj').addEventListener('change', (e) => { S.adj = e.target.checked; renderTrial(); });
$('reseed').addEventListener('click', () => { S.seed = Math.floor(Math.random() * 1e6); renderTrial(); renderBaseline(); });
$('say').addEventListener('input', renderCheckin);
const EXAMPLES = ['Aaj bahut khush hoon, full energy', 'I feel low and bloated, cramps since morning', 'आज थकवा आहे आणि ताण आहे'];
$('ex').innerHTML = EXAMPLES.map((x, i) => `<button class="ex" data-i="${i}">${x}</button>`).join('');
onBtn('ex', (b) => { $('say').value = EXAMPLES[b.dataset.i]; renderCheckin(); });
$('copy').addEventListener('click', async (e) => {
  try { await navigator.clipboard.writeText($('rep').textContent); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Select and copy'; }
  setTimeout(() => (e.target.textContent = 'Copy'), 1800);
});

renderPreview(); renderTrial(); renderBaseline(); renderCheckin();
const ro = new ResizeObserver(() => { renderBaseline(); draw($('c2'), DAYS, S.sig2, 'trial', ST); });
ro.observe($('c1'));
new MutationObserver(() => { renderBaseline(); renderTrial(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* ---------- voice ---------- */
(async () => {
  const { dictation: d, tts: t } = await getVoice(() => REPLY.lang);
  const mic = $('mic'), hear = $('hear'), st = $('micst'), say = $('say');
  const speak = () => { if (t && REPLY.text) t.speak(REPLY.text, { language: REPLY.lang }).catch(() => {}); };
  if (t) { hear.hidden = false; hear.addEventListener('click', speak); }
  if (!d) { st.textContent = 'Voice input needs Chrome or Edge. Type instead; Eva still understands Hindi, Hinglish and Marathi.'; return; }
  mic.hidden = false;
  st.textContent = 'Tap the mic and speak in English, Hindi or Marathi.';
  let txt = '', on = false, spoke = false;
  mic.addEventListener('click', () => {
    if (on) { d.stop().catch(() => {}); return; }
    txt = ''; say.value = ''; spoke = false;
    try { d.start().catch((e) => { st.textContent = e && e.code === 'not_granted' ? 'Microphone is off for this page. You can still type.' : 'Could not start the mic. Try again, or type.'; }); }
    catch { st.textContent = 'Could not start the mic. Try again, or type.'; }
  });
  d.onPartial(({ text }) => { say.value = (txt + ' ' + text).trim(); renderCheckin(); });
  d.onFinal(({ text }) => { txt = (txt + ' ' + text).trim(); say.value = txt; renderCheckin(); spoke = true; });
  d.onState(({ state }) => {
    on = state === 'listening';
    mic.setAttribute('aria-pressed', on);
    st.textContent = on ? 'Listening… tap again when you are done.' : 'Tap the mic and speak in English, Hindi or Marathi.';
    if (!on && spoke) { spoke = false; setTimeout(speak, 300); }
  });
})();
