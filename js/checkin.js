// Understands a short spoken/typed check-in in English, Hindi, Hinglish or Marathi.
// A keyword lexicon stands in for a real multilingual speech/NLU model.

const LEX = [
  [/thak|थक|tired|exhaust|थकवा/i, -1.2, 'tired'],
  [/tension|stress|exam|ताण|तनाव|pressure/i, -1.3, 'stress'],
  [/sar ?dard|सिरदर्द|headache|डोकेदुखी/i, -0.6, 'headache'],
  [/pet ?dard|cramp|पेट दर्द|पोटदुखी/i, -0.8, 'cramps'],
  [/udaas|उदास|sad|\blow\b|down|dukhi/i, -1.6, 'low mood'],
  [/anxious|ghabrahat|घबराहट|chinta/i, -1.2, 'anxious'],
  [/bloat|फूला|gas/i, -0.4, 'bloating'],
  [/khush|खुश|happy|great|achha|अच्छा|आनंदी|mast/i, 1.6, 'good mood'],
  [/energ|fresh|ताज/i, 1.2, 'energetic'],
  [/acne|pimple|मुंहासे/i, -0.3, 'acne'],
  [/neend|नींद|sleep|झोप/i, -0.5, 'sleep'],
];

const REPLIES = {
  stress: { en: "Got it. I'll mark today as a stressful day, so it won't be blamed on your contraception later.", hi: 'समझ गई। आज को तनाव वाला दिन मार्क कर रही हूँ, ताकि बाद में इसे आपकी गर्भनिरोधक दवा का असर न समझा जाए।', mr: 'समजलं. आजचा दिवस तणावाचा म्हणून नोंदवते, म्हणजे नंतर तो तुमच्या गर्भनिरोधकाचा परिणाम समजला जाणार नाही.' },
  low: { en: "I'm sorry today feels heavy. I've logged it. If low days keep coming in a row, I'll tell you, and we can show your doctor.", hi: 'आज का दिन भारी लग रहा है, मुझे अफ़सोस है। मैंने नोट कर लिया। अगर ऐसे दिन लगातार आए, तो मैं आपको बताऊँगी, और हम डॉक्टर को दिखा सकते हैं।', mr: 'आजचा दिवस जड वाटतोय, मला वाईट वाटलं. मी नोंद केली. असे दिवस सलग आले तर मी सांगेन, आणि आपण डॉक्टरांना दाखवू.' },
  ok: { en: 'Logged. This becomes part of your baseline.', hi: 'नोट कर लिया। यह आपकी बेसलाइन का हिस्सा बनेगा।', mr: 'नोंद केली. हे तुमच्या बेसलाइनचा भाग बनेल.' },
  none: { en: 'Tell me a little more: energy, mood, pain, sleep?', hi: 'थोड़ा और बताइए: एनर्जी, मूड, दर्द, नींद?', mr: 'थोडं अजून सांगा: ऊर्जा, मूड, दुखणं, झोप?' },
};

/** Marathi first (it shares the Devanagari script with Hindi), then Hindi/Hinglish, else English. */
export function detectLanguage(text) {
  if (/आहे|थकवा|ताण|झोप|आनंदी|नाही/.test(text)) return 'mr';
  if (/[ऀ-ॿ]/.test(text) || /\b(hai|hoon|thoda|bahut|aaj|nahi|bhi|ho rahi)\b/i.test(text)) return 'hi';
  return 'en';
}

/** @returns {{score:number, tags:string[], lang:string, reply:string, stressful:boolean}} */
export function understand(text) {
  let score = 6.5;
  const tags = [];
  for (const [re, w, tag] of LEX) if (re.test(text)) { score += w; tags.push(tag); }
  score = Math.max(1, Math.min(10, score));
  const lang = detectLanguage(text);
  const key = tags.includes('stress') ? 'stress' : tags.includes('low mood') || tags.includes('anxious') ? 'low' : tags.length ? 'ok' : 'none';
  return { score, tags, lang, reply: REPLIES[key][lang], stressful: tags.includes('stress') };
}
