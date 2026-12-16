<img width="1837" height="772" alt="image" src="https://github.com/user-attachments/assets/f0936abe-7ce5-4727-8c36-9f1d7061645a" />

# EVA — try your birth control on your body first

EVA is a concept prototype for women's health. It is **not another period tracker**. It answers the question women actually ask after starting contraception: *is this method changing my body, or is it just life?*

> Meera doesn't know whether her low mood is the pill or exam week, so EVA learns her body from her smart ring and a daily voice check-in, sets the stressful days aside, and tells her with evidence what the pill is really doing to her.

**All data in this prototype is simulated in the browser. EVA is not a diagnosis or medical advice.**
<img width="1637" height="902" alt="image" src="https://github.com/user-attachments/assets/31a3063a-92a2-4b43-be40-b310553b0ad9" />
<img width="1666" height="881" alt="image" src="https://github.com/user-attachments/assets/e7579e66-555b-4da5-9609-317fc9f83213" />
<img width="1643" height="917" alt="image" src="https://github.com/user-attachments/assets/c4492312-5633-4694-bdec-8d53c13fd796" />
<img width="1628" height="791" alt="image" src="https://github.com/user-attachments/assets/418943aa-7d8c-4400-a09a-f5d4ff626f11" />

## What it does

1. **Baseline** – eight weeks of wearable signals (temperature, HRV, resting heart rate, sleep) plus a 10-second daily check-in by voice or text in English, Hindi, Hinglish or Marathi.
2. **Preview** – a k-nearest-neighbour model finds the 80 most similar women in a cohort and shows what happened to them on each method, with honest ranges. A medical rule (no oestrogen methods with migraine with aura) runs before any model.
3. **Trial of one** – after starting a method, every signal is compared with her own baseline (weeks 3–12 vs before), using bootstrap confidence intervals, a minimum meaningful change, change-point detection for when a mood drop began, and the option to set self-reported stressful days aside. Each signal gets a verdict: real change, no real change, or not sure yet.
4. **Doctor report** – a one-page, copyable summary. The decision stays with her and her doctor.

## Project structure

```
eva/
├── index.html            page layout
├── css/styles.css        design (light + dark themes, responsive)
├── js/
│   ├── stats.js          seeded RNG, mean, sd, sigmoid
│   ├── methods.js        methods, signals, and the safety rule that runs before any model
│   ├── simulate.js       synthetic wearable + check-in data for one woman
│   ├── preview.js        kNN "women like you" model over a simulated cohort
│   ├── trial.js          n-of-1 analysis: bootstrap intervals, verdicts, onset, temperature rhythm
│   ├── checkin.js        English / Hindi / Hinglish / Marathi check-in understanding
│   ├── voice.js          mic + spoken replies (Claude, or the browser's Web Speech API)
│   └── app.js            rendering and events
├── tests/                18 unit tests (node:test, no dependencies)
├── docs/method.md        how the statistics work, assumptions and limits
└── .github/workflows/    runs the tests on every push
```

No framework, no build step, no dependencies. See [docs/method.md](docs/method.md) for the maths.

## Tests

```bash
npm test
```

They check what matters: the migraine rule always blocks the combined pill; a copper IUD is not blamed for mood changes; a real mood drop on the combined pill is detected; setting stressful days aside reduces false blame; the temperature rhythm flattens on the pill; Hindi and Marathi are told apart; results are reproducible from a seed.

## Run it

```bash
# any static server works; the mic needs http://localhost or https
npm start   # or: python3 -m http.server 8000
# open http://localhost:8000
```

It must be served over http (it uses JavaScript modules); double-clicking `index.html` will show a blank page.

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
