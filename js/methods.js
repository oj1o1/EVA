// Contraceptive methods and the signals EVA tracks.
// Effect sizes are ILLUSTRATIVE for the simulation, not medical facts.

export const METHODS = [
  { id: 'coc',  name: 'Combined pill',       estrogen: true,  eff: { mood: -0.9, hrv: -3.2, rhr: 1.7, sleep: 0 },     flat: 1,    k: 0.6,  acne: 1.4,  bleed: 0.5 },
  { id: 'pop',  name: 'Progestin-only pill', estrogen: false, eff: { mood: -0.5, hrv: -1.6, rhr: 0.7, sleep: -0.1 },  flat: 0.45, k: 0.35, acne: -0.3, bleed: -0.4 },
  { id: 'liud', name: 'Hormonal IUD',        estrogen: false, eff: { mood: -0.35, hrv: -1, rhr: 0.4, sleep: 0 },      flat: 0.2,  k: 0.1,  acne: -0.4, bleed: 1.1 },
  { id: 'imp',  name: 'Implant',             estrogen: false, eff: { mood: -0.6, hrv: -2, rhr: 0.8, sleep: -0.25 },   flat: 0.6,  k: 0.45, acne: -0.6, bleed: -0.2 },
  { id: 'cu',   name: 'Copper IUD',          estrogen: false, eff: { mood: 0, hrv: 0, rhr: 0, sleep: 0 },             flat: 0,    k: -0.9, acne: -1.8, bleed: -2 },
];

// thr = smallest change worth calling real; good = direction that is an improvement; d = decimals.
export const SIGNALS = [
  { k: 'mood',  n: 'Mood',               u: '/10',  thr: 0.5, good: 1,  d: 1 },
  { k: 'hrv',   n: 'HRV',                u: ' ms',  thr: 3,   good: 1,  d: 0 },
  { k: 'rhr',   n: 'Resting heart rate', u: ' bpm', thr: 1,   good: -1, d: 1 },
  { k: 'sleep', n: 'Sleep',              u: ' h',   thr: 0.3, good: 1,  d: 1 },
  { k: 'temp',  n: 'Temperature',        u: ' °C',  thr: 0.1, good: 0,  d: 2 },
];

export const methodById = (id) => METHODS.find((m) => m.id === id);

/** Medical rule that runs BEFORE any model: oestrogen methods are usually not advised with migraine with aura. */
export const isBlocked = (method, traits) => Boolean(method.estrogen && traits.mig);
