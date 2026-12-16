# EVA — try your birth control on your body first

EVA is a concept prototype for women's health. It is **not another period tracker**. It answers the question women actually ask after starting contraception: *is this method changing my body, or is it just life?*

> Meera doesn't know whether her low mood is the pill or exam week, so EVA learns her body from her smart ring and a daily voice check-in, sets the stressful days aside, and tells her with evidence what the pill is really doing to her.

**All data in this prototype is simulated in the browser. EVA is not a diagnosis or medical advice.**

## What it does

1. **Baseline** – eight weeks of wearable signals (temperature, HRV, resting heart rate, sleep) plus a 10-second daily check-in by voice or text in English, Hindi, Hinglish or Marathi.
2. **Preview** – a k-nearest-neighbour model finds the 80 most similar women in a cohort and shows what happened to them on each method, with honest ranges. A medical rule (no oestrogen methods with migraine with aura) runs before any model.
3. **Trial of one** – after starting a method, every signal is compared with her own baseline (weeks 3–12 vs before), using bootstrap confidence intervals, a minimum meaningful change, change-point detection for when a mood drop began, and the option to set self-reported stressful days aside. Each signal gets a verdict: real change, no real change, or not sure yet.
4. **Doctor report** – a one-page, copyable summary. The decision stays with her and her doctor.

## How it is built

- One self-contained `index.html`: HTML, CSS and vanilla JavaScript. No build step, no backend, no external data.
- Synthetic data generator with a seeded random number generator (`simulate()`), so results are reproducible.
- ML / data science in plain JS: weighted kNN with normal-approximation error bars (`knn()`), bootstrap difference of means and verdict logic (`analyze()`), weekly change-point detection, temperature-rhythm flattening ratio.
- Multilingual check-in understanding with a small lexicon (`parse()`), replies in the user's language.
- Voice: inside Claude it uses Claude's dictation and text-to-speech; anywhere else it falls back to the browser's Web Speech API (Chrome or Edge for the mic).
- Light and dark themes, responsive down to 360 px.

## Run it

```bash
# any static server works; the mic needs http://localhost or https
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly also works, except the microphone (browsers block it on `file://`).

## Put it on GitHub Pages

```bash
git remote add origin https://github.com/oj1o1/eva.git
git branch -M main
git push -u origin main
```

Then in the repo: **Settings → Pages → Deploy from a branch → main / root**. Your demo will be at `https://oj1o1.github.io/eva/`.

## What a real version would need

- Real wearable data (e.g. a smart ring API) and consented users, never casual collection of health data.
- Effect estimates learned from clinical evidence and real outcomes, reviewed by gynaecologists.
- A proper speech model for Indian languages instead of a keyword lexicon.
- A golden set of check-ins and a clinician-labelled evaluation before any claim is made.

Built by Ojal Patil.
