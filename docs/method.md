# How EVA decides

EVA answers one question for one woman: *after starting a contraceptive method, did my body change, or is it just life?* Everything below runs in the browser on simulated data.

## 1. Baseline (`js/simulate.js`)

Eight weeks before the method starts, EVA records four nightly wearable signals (mood from the daily check-in, HRV, resting heart rate, sleep) plus skin temperature. The simulation includes a natural cycle (temperature and resting heart rate rise and HRV falls in the luteal phase; mood dips in the last days before a period), random noise, and a few self-reported stressful days.

Hormonal methods are simulated as (a) gradually flattening the natural rhythm over three weeks and (b) a method-specific shift in each signal, scaled by the woman's own sensitivity. **The effect sizes are illustrative, not clinical estimates.**

## 2. Preview: women like you (`js/preview.js`)

A simulated cohort of 1,500 women, each with traits (age, history of low mood, acne, PCOS, irregular periods, migraine with aura) and outcomes on every method. For a new user, EVA takes the 80 nearest neighbours by weighted squared distance on the traits and reports the outcome rate with a 95% normal-approximation margin. When the rate is close to 50%, EVA says the women were split instead of guessing.

**A rule runs before the model** (`isBlocked` in `js/methods.js`): methods containing oestrogen are not previewed for women with migraine with aura, because this is clear clinical guidance, not something to learn from data.

## 3. Trial of one (`js/trial.js`)

- **Comparison:** weeks 3–12 on the method vs the 8-week baseline, for the same woman. Weeks 1–2 are skipped as an adjustment period.
- **Stressful days:** days she tagged as stressful in her check-in can be set aside from both periods, so exam week is not blamed on the method.
- **Uncertainty:** 500 bootstrap resamples of the difference in means give a 90% interval.
- **Verdict per signal:**
  - *Real change*: the interval excludes zero, the change is at least the minimum meaningful size (mood 0.5 points, HRV 3 ms, resting HR 1 bpm, sleep 0.3 h), and at least 80% of resamples agree.
  - *No real change*: the whole interval lies within that minimum size.
  - *Not sure yet*: anything else, and EVA asks her to keep logging.
- **When it started:** the first week on the method where weekly mood sits more than 0.5 below baseline for two weeks running.
- **Temperature rhythm:** the ratio of day-to-day temperature spread after vs before. Below 0.75 suggests ovulation is paused, which is expected on several hormonal methods.

## 4. Check-in understanding (`js/checkin.js`)

A keyword lexicon in English, Hindi (Devanagari and Latin script) and Marathi turns a sentence into a mood score and tags. Marathi is checked first because it shares the Devanagari script with Hindi. A production version would replace this with a multilingual speech and language model evaluated on a labelled golden set.

## Limits

- All data is synthetic. Nothing here is medical evidence.
- A before/after comparison in one person cannot rule out every confounder (seasons, new jobs, other medicines). EVA reduces one big one (self-reported stress) and is explicit about uncertainty.
- The doctor makes the decision. EVA never recommends stopping or switching a medicine.
