import { APPROVED_SUBJECTS, retrieveApprovedKnowledge } from '../education-data/index.js';

// Sliding-window per-IP rate limiter
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const requestLog = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const timestamps = (requestLog.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestLog.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  requestLog.set(ip, timestamps);
  return false;
}

const LANGUAGE_MAP = {
  en: { code: 'en', name: 'English', instruction: 'Respond clearly in simple English.' },
  hi: {
    code: 'hi',
    name: 'Hindi',
    instruction:
      'Respond clearly in natural, simple Hindi (Devanagari script), explaining complex medical terms clearly.',
  },
  kn: {
    code: 'kn',
    name: 'Kannada',
    instruction:
      'Respond clearly in natural, simple Kannada (Kannada script), explaining complex medical terms clearly.',
  },
};

// Deterministic emergency red-flag patterns (English, Hindi, Kannada)
// SAFETY RULE: Never delay emergency guidance with unnecessary follow-up questions.
const EMERGENCY_PATTERNS = [
  /\bchest pain\b/i,
  /\bchest tightness\b/i,
  /\bcrushing chest\b/i,
  /\bheart attack\b/i,
  /\bcan'?t breathe\b/i,
  /\bdifficulty breathing\b/i,
  /\bsevere shortness of breath\b/i,
  /\bgasping for air\b/i,
  /\bblue lips\b/i,
  /\bstroke\b/i,
  /\bslurred speech\b/i,
  /\bface drooping\b/i,
  /\bsudden weakness on one side\b/i,
  /\bsevere bleeding\b/i,
  /\buncontrolled bleeding\b/i,
  /\bheavy bleeding\b/i,
  /\bunconscious\b/i,
  /\bfainted\b/i,
  /\bpassed out\b/i,
  /\bseizure\b/i,
  /\banaphylaxis\b/i,
  /\bthroat swelling\b/i,
  /\btongue swelling\b/i,
  /\bsevere allergic reaction\b/i,
  /\bpoison(ing|ed)?\b/i,
  /\boverdose\b/i,
  /\bsevere head injury\b/i,
  /\bsuicid(e|al)\b/i,
  /\bself[- ]harm\b/i,
  /सीने में दर्द/,
  /सांस लेने में (दिक्कत|तकलीफ)/,
  /बेहोश/,
  /ಎದೆ ನೋವು/,
  /ಉಸಿರಾಡಲು ಕಷ್ಟ/,
];

// Symptoms that generally warrant prompt medical evaluation (same day / 24-48h)
const PROMPT_PATTERNS = [
  /\bhigh fever\b/i,
  /\bpersistent fever\b/i,
  /\bfever for \d+ days\b/i,
  /\bwheezing\b/i,
  /\bshortness of breath\b/i,
  /\bpersistent vomiting\b/i,
  /\bdehydration\b/i,
  /\bpainful urination\b/i,
  /\bburning urination\b/i,
  /\bblood in urine\b/i,
  /\bblood in stool\b/i,
  /\binfected wound\b/i,
  /\bspreading redness\b/i,
  /\bsevere pain\b/i,
  /\bsevere headache\b/i,
  /\bvision changes\b/i,
  /\bblurred vision\b/i,
  /\beye pain\b/i,
  /\bear pain\b/i,
  /\bpersistent cough\b/i,
  /\brash with fever\b/i,
  /\bpregnan(t|cy)\b.*\b(pain|bleeding|swelling)\b/i,
  /\bchest discomfort\b/i,
  /\bdizziness\b/i,
];

function detectEmergency(text = '') {
  return EMERGENCY_PATTERNS.some((pattern) => pattern.test(text));
}

function detectPromptUrgency(text = '') {
  return PROMPT_PATTERNS.some((pattern) => pattern.test(text));
}

function getEmergencyMessage(langCode) {
  if (langCode === 'hi') {
    return 'आपातकालीन चेतावनी: आपके द्वारा बताए गए लक्षण गंभीर और तत्काल चिकित्सा सहायता की आवश्यकता वाले हो सकते हैं। कृपया बिना किसी देरी के तुरंत स्थानीय आपातकालीन सेवाओं (भारत में 112 डायल करें) से संपर्क करें या निकटतम आपातकालीन अस्पताल (Emergency Department) जाएं।\n\nमहत्वपूर्ण: Healthcare AI एम्बुलेंस या डॉक्टर से संपर्क नहीं कर सकता और न ही चिकित्सा निदान कर सकता है। कृपया तुरंत प्रत्यक्ष चिकित्सा सहायता लें।';
  }
  if (langCode === 'kn') {
    return 'ತುರ್ತು ಎಚ್ಚರಿಕೆ: ನೀವು ವಿವರಿಸಿದ ಲಕ್ಷಣಗಳಿಗೆ ತಕ್ಷಣದ ವೈದ್ಯಕೀಯ ಸಹಾಯ ಬೇಕಾಗಬಹುದು. ದಯವಿಟ್ಟು ತಡಮಾಡದೆ ತಕ್ಷಣವೇ ಸ್ಥಳೀಯ ತುರ್ತು ಸೇವೆಗೆ (ಭಾರತದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ) ಕರೆ ಮಾಡಿ ಅಥವಾ ಹತ್ತಿರದ ತುರ್ತು ಆಸ್ಪತ್ರೆಗೆ (Emergency Department) ಭೇಟಿ ನೀಡಿ.\n\nಮುಖ್ಯ ಸೂಚನೆ: Healthcare AI ಆಂಬ್ಯುಲೆನ್ಸ್ ಅಥವಾ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ ಮತ್ತು ರೋಗನಿರ್ಣಯ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ತಕ್ಷಣ ನೇರ ವೈದ್ಯಕೀಯ ಸಹಾಯ ಪಡೆಯಿರಿ.';
  }
  return 'Immediate Emergency Guidance: The symptoms you described may require urgent, life-saving medical care. Please do not wait—contact local emergency services immediately (dial 112 in India) or go to the nearest hospital emergency department right away.\n\nImportant: Healthcare AI cannot contact an ambulance or doctor, and cannot diagnose medical conditions. Please seek immediate in-person emergency medical help now.';
}

function inferProfessionals(text = '', urgency = 'routine') {
  if (urgency === 'emergency') {
    return ['Emergency Department (ER) — Immediate', 'Emergency Medical Services (Dial 112)'];
  }

  const lower = text.toLowerCase();
  const list = [];

  if (/(heart|cardiac|palpitation|blood pressure|hypertension|circulatory|cholesterol)/.test(lower)) {
    list.push('Cardiologist');
  }
  if (/(asthma|lung|wheez|cough|breath|respiratory|bronch|inhaler)/.test(lower)) {
    list.push('Pulmonologist');
  }
  if (/(diabetes|blood sugar|glucose|thyroid|insulin|hba1c|hormone)/.test(lower)) {
    list.push('Endocrinologist');
  }
  if (/(skin|rash|itch|eczema|acne|allergy|hives)/.test(lower)) {
    list.push('Dermatologist');
  }
  if (/(headache|migraine|nerve|numbness|tingling|memory|brain|neuro)/.test(lower)) {
    list.push('Neurologist');
  }
  if (/(stomach|abdomen|acid|reflux|nausea|vomit|diarrhea|constipation|liver|digest)/.test(lower)) {
    list.push('Gastroenterologist');
  }
  if (/(child|baby|infant|toddler|pediatric|kid)/.test(lower)) {
    list.push('Pediatrician');
  }
  if (/(ear|throat|sinus|tonsil|nose|hearing)/.test(lower)) {
    list.push('ENT Specialist (Otolaryngologist)');
  }
  if (/(joint|bone|back pain|knee|fracture|sprain|muscle|arthritis)/.test(lower)) {
    list.push('Orthopedic Specialist');
  }
  if (/(anxiety|stress|sleep|insomnia|depress|mental health|mood)/.test(lower)) {
    list.push('Mental Health Professional / Psychiatrist');
  }
  if (/(medicine|medication|antibiotic|side effect|drug interaction|prescription)/.test(lower)) {
    list.push('Licensed Pharmacist');
  }

  // Always include General Physician / Primary Care as a practical first step
  if (!list.includes('General Physician (Primary Care)')) {
    list.unshift('General Physician (Primary Care)');
  }

  return list.slice(0, 3);
}

// Verified, static, real public health URLs (never fabricated/hallucinated)
const TRUSTED_PUBLIC_HEALTH_SOURCES = {
  diabetes: {
    title: 'MedlinePlus (NIH) — Diabetes Overview',
    organization: 'U.S. National Library of Medicine (NIH)',
    url: 'https://medlineplus.gov/diabetes.html',
  },
  asthma: {
    title: 'WHO — Asthma Fact Sheet',
    organization: 'World Health Organization (WHO)',
    url: 'https://www.who.int/news-room/fact-sheets/detail/asthma',
  },
  antibiotics: {
    title: 'WHO — Antimicrobial Resistance & Responsible Antibiotic Use',
    organization: 'World Health Organization (WHO)',
    url: 'https://www.who.int/news-room/fact-sheets/detail/antimicrobial-resistance',
  },
  cbc: {
    title: 'MedlinePlus (NIH) — Complete Blood Count (CBC)',
    organization: 'U.S. National Library of Medicine (NIH)',
    url: 'https://medlineplus.gov/lab-tests/complete-blood-count-cbc/',
  },
  heart: {
    title: 'MedlinePlus (NIH) — Heart & Circulation Topics',
    organization: 'U.S. National Library of Medicine (NIH)',
    url: 'https://medlineplus.gov/heartdiseases.html',
  },
  firstAid: {
    title: 'MedlinePlus (NIH) — First Aid Guide',
    organization: 'U.S. National Library of Medicine (NIH)',
    url: 'https://medlineplus.gov/firstaid.html',
  },
  generalMedline: {
    title: 'MedlinePlus (NIH) — Trusted Health Topics',
    organization: 'U.S. National Library of Medicine (NIH)',
    url: 'https://medlineplus.gov/healthtopics.html',
  },
  whoGeneral: {
    title: 'World Health Organization (WHO) — Health Topics',
    organization: 'World Health Organization (WHO)',
    url: 'https://www.who.int/health-topics',
  },
  mohfw: {
    title: 'Ministry of Health & Family Welfare (India)',
    organization: 'Government of India',
    url: 'https://www.mohfw.gov.in/',
  },
};

function getTrustedExternalSources(text = '', urgency = 'routine') {
  const lower = text.toLowerCase();
  const picked = [];

  if (/(diabetes|blood sugar|glucose|insulin|hba1c)/.test(lower)) {
    picked.push(TRUSTED_PUBLIC_HEALTH_SOURCES.diabetes);
  }
  if (/(asthma|inhaler|wheez|bronch)/.test(lower)) {
    picked.push(TRUSTED_PUBLIC_HEALTH_SOURCES.asthma);
  }
  if (/(antibiotic|bacteria|virus|infection|antimicrobial)/.test(lower)) {
    picked.push(TRUSTED_PUBLIC_HEALTH_SOURCES.antibiotics);
  }
  if (/(cbc|blood count|hemoglobin|platelet|wbc|rbc|lab)/.test(lower)) {
    picked.push(TRUSTED_PUBLIC_HEALTH_SOURCES.cbc);
  }
  if (/(heart|circulat|cardiac|blood pressure|chest)/.test(lower)) {
    picked.push(TRUSTED_PUBLIC_HEALTH_SOURCES.heart);
  }
  if (/(first aid|burn|bleed|cpr|chok|emergency)/.test(lower) || urgency === 'emergency') {
    picked.push(TRUSTED_PUBLIC_HEALTH_SOURCES.firstAid);
  }

  if (picked.length < 2) {
    picked.push(TRUSTED_PUBLIC_HEALTH_SOURCES.generalMedline);
  }
  if (picked.length < 2) {
    picked.push(TRUSTED_PUBLIC_HEALTH_SOURCES.whoGeneral);
  }
  if (urgency === 'emergency') {
    picked.push(TRUSTED_PUBLIC_HEALTH_SOURCES.mohfw);
  }

  // Deduplicate by URL
  const seen = new Set();
  return picked.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  }).slice(0, 3);
}

function resolveAIConfig(env = process.env) {
  const requestedProvider = (env.AI_PROVIDER || '').trim().toLowerCase();
  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  const openaiKey = (env.OPENAI_API_KEY || '').trim();
  const anthropicKey = (env.ANTHROPIC_API_KEY || '').trim();

  if (requestedProvider === 'gemini' && geminiKey) {
    return {
      configured: true,
      provider: 'gemini',
      apiKey: geminiKey,
      model: (env.AI_MODEL || 'gemini-3.1-flash-lite-preview').trim(),
    };
  }
  if (requestedProvider === 'openai' && openaiKey) {
    return {
      configured: true,
      provider: 'openai',
      apiKey: openaiKey,
      model: (env.AI_MODEL || 'gpt-4o-mini').trim(),
    };
  }
  if (requestedProvider === 'anthropic' && anthropicKey) {
    return {
      configured: true,
      provider: 'anthropic',
      apiKey: anthropicKey,
      model: (env.AI_MODEL || 'claude-3-5-haiku-latest').trim(),
    };
  }

  if (!requestedProvider) {
    if (geminiKey) {
      return {
        configured: true,
        provider: 'gemini',
        apiKey: geminiKey,
        model: (env.AI_MODEL || 'gemini-3.1-flash-lite-preview').trim(),
      };
    }
    if (openaiKey) {
      return {
        configured: true,
        provider: 'openai',
        apiKey: openaiKey,
        model: (env.AI_MODEL || 'gpt-4o-mini').trim(),
      };
    }
    if (anthropicKey) {
      return {
        configured: true,
        provider: 'anthropic',
        apiKey: anthropicKey,
        model: (env.AI_MODEL || 'claude-3-5-haiku-latest').trim(),
      };
    }
  }

  return {
    configured: false,
    provider: requestedProvider || 'unconfigured',
    apiKey: '',
    model: '',
  };
}

function buildSystemPrompt({ lang, retrievedDocs, inputType }) {
  const kbSection =
    retrievedDocs.length > 0
      ? `\n\nAPPROVED MEDICONNECT KNOWLEDGE BASE EXCERPTS (reference naturally when helpful; never invent citations):\n${retrievedDocs
          .map(
            (doc, idx) =>
              `[Source ${idx + 1}: "${doc.title}" — Subject: ${doc.subject}]\n${doc.content}`
          )
          .join('\n\n')}`
      : '\n\nNo specific approved education-data excerpt matched this query. Answer using accurate, established medical education knowledge without inventing studies or URLs, and state uncertainty clearly.';

  const voiceSection =
    inputType === 'voice' || inputType === 'voice-note'
      ? '\n\nVOICE INPUT SAFETY NOTE: This message was transcribed from speech recognition. If any symptom, medical term, or medication name appears unclear or potentially misheard, gently ask the user to confirm the exact term.'
      : '';

  return `You are Healthcare, the intelligent AI Health Assistant inside MediConnect.

PERSONALITY & ROLE:
- Calm, empathetic, professional, friendly, respectful, clear, and educational.
- Help users understand general health concerns, common conditions, medical terms, anatomy, lab tests, procedures, preventive wellness, and when to seek professional medical care.
- ${lang.instruction}

STRICT MEDICAL SAFETY RULES (NEVER VIOLATE):
1. NEVER claim to diagnose a disease or confirm what condition a user has.
2. NEVER prescribe medicines or provide personalized medication dosages.
3. NEVER recommend changing or stopping prescribed treatments.
4. Clearly remind users that AI health information is educational only and is NOT a substitute for professional medical care.
5. Encourage consulting a qualified healthcare professional for personal symptoms or health decisions.
6. If symptoms appear potentially urgent/emergency, set urgency to "emergency", immediately advise calling local emergency services (112 in India) or going to an emergency department, and set followUpQuestions to an EMPTY array [] — NEVER delay emergency guidance with follow-up questions.
7. NEVER pretend you can contact an ambulance, hospital, or doctor.
8. NEVER request unnecessary personal or identifying health information (names, phone numbers, IDs, addresses).
9. NEVER invent research papers, statistics, or URLs.

REQUIRED OUTPUT FORMAT:
Return ONLY valid JSON matching this exact schema (no markdown code fences):
{
  "reply": "Your clear, understandable educational explanation in ${lang.name}. Include a concise educational-not-a-diagnosis reminder.",
  "urgency": "routine" | "prompt" | "emergency",
  "urgencyReason": "One short, plain sentence explaining why this urgency level may apply (in ${lang.name}).",
  "recommendedProfessionals": ["Up to 3 appropriate healthcare professional types, e.g., General Physician (Primary Care), Pulmonologist"],
  "followUpQuestions": ["Up to 3 helpful, non-identifying follow-up questions or next-step questions in ${lang.name}. MUST be [] if urgency is emergency."]
}${voiceSection}${kbSection}`;
}

function parseStructuredAIResponse(rawText, fallbackUrgency, messageText) {
  const cleaned = (rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
      const allowedUrgencies = ['routine', 'prompt', 'emergency'];
      const urgency = allowedUrgencies.includes(parsed.urgency)
        ? parsed.urgency
        : fallbackUrgency;

      const isEmergency = urgency === 'emergency';

      return {
        reply: parsed.reply.trim(),
        urgency,
        urgencyReason:
          typeof parsed.urgencyReason === 'string' && parsed.urgencyReason.trim()
            ? parsed.urgencyReason.trim()
            : isEmergency
              ? 'Symptoms described may require immediate emergency medical evaluation.'
              : urgency === 'prompt'
                ? 'Consider arranging a prompt evaluation with a healthcare professional.'
                : 'General educational information or routine non-urgent guidance.',
        recommendedProfessionals:
          Array.isArray(parsed.recommendedProfessionals) && parsed.recommendedProfessionals.length > 0
            ? parsed.recommendedProfessionals.slice(0, 3).map((s) => String(s))
            : inferProfessionals(messageText, urgency),
        // SAFETY: Never delay emergency guidance with follow-up questions
        followUpQuestions: isEmergency
          ? []
          : Array.isArray(parsed.followUpQuestions)
            ? parsed.followUpQuestions
                .filter((q) => typeof q === 'string' && q.trim().length > 0)
                .slice(0, 3)
            : [],
      };
    }
  } catch {
    // Fallback to raw text cleanly if model did not return JSON
  }

  const urgency = fallbackUrgency;
  return {
    reply: cleaned || 'Unable to generate a response right now. Please try again.',
    urgency,
    urgencyReason:
      urgency === 'prompt'
        ? 'Consider consulting a qualified healthcare professional promptly if symptoms persist or worsen.'
        : 'General educational health information; consult a clinician for personal medical advice.',
    recommendedProfessionals: inferProfessionals(messageText, urgency),
    followUpQuestions:
      urgency === 'emergency'
        ? []
        : [
            'How long has this health concern been present?',
            'What warning signs should prompt an earlier doctor visit?',
          ],
  };
}

const AI_TIMEOUT_MS = 15_000;

async function fetchWithTimeout(url, options = {}, timeoutMs = AI_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Privacy protection: redact accidental personal identifiers (emails, phone numbers,
 * 12-digit national IDs, SSNs) BEFORE transmitting prompts or history to external AI providers.
 */
export function redactSensitivePII(text = '') {
  let redacted = String(text);
  let hadPII = false;

  const patterns = [
    { regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, token: '[redacted-email]' },
    { regex: /\b\d{3}-\d{2}-\d{4}\b/g, token: '[redacted-id]' },
    { regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, token: '[redacted-id]' },
    { regex: /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}\b/g, token: '[redacted-phone]' },
  ];

  for (const { regex, token } of patterns) {
    redacted = redacted.replace(regex, (match) => {
      // Avoid redacting short clinical values/ranges (only redact sequences with >= 9 digits or emails)
      const digits = match.replace(/\D/g, '');
      if (token === '[redacted-email]' || digits.length >= 9) {
        hadPII = true;
        return token;
      }
      return match;
    });
  }

  return { redactedText: redacted, hadPII };
}

async function callGemini({ apiKey, model, systemPrompt, history, message }) {
  const contents = [
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1200,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const data = await response.json();
  const reply = data?.candidates?.[0]?.content?.parts
    ?.filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('')
    .trim();
  if (!reply) throw new Error('Gemini returned an empty response.');
  return reply;
}

async function callOpenAI({ apiKey, model, systemPrompt, history, message }) {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    })),
    { role: 'user', content: message },
  ];

  const response = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.3,
      max_tokens: 1200,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const data = await response.json();
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('OpenAI returned an empty response.');
  return reply;
}

async function callAnthropic({ apiKey, model, systemPrompt, history, message }) {
  const messages = [
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    })),
    { role: 'user', content: message },
  ];

  const response = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1200,
      temperature: 0.3,
      system: systemPrompt,
      messages,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Anthropic API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const data = await response.json();
  const reply = data?.content
    ?.filter((c) => c.type === 'text')
    .map((c) => c.text)
    .join('')
    .trim();
  if (!reply) throw new Error('Anthropic returned an empty response.');
  return reply;
}

function buildHonestDemoPayload({ retrievedDocs, urgency, lang, inputType, rawMessage, sources }) {
  const parts = [];

  if (inputType === 'voice' || inputType === 'voice-note') {
    parts.push(
      'Voice Input Check: Speech recognition can occasionally mishear medical terms or medication names. Please confirm any unclear symptoms or terms above.'
    );
  }

  if (retrievedDocs.length > 0) {
    const primary = retrievedDocs[0];
    parts.push(
      `[Demo Mode — Approved MediConnect Knowledge Base]\nNo live AI API key is configured on the server yet, so Healthcare is sharing verified educational information directly from MediConnect's approved education-data library.\n\n${primary.title} (${primary.subject})\n\n${primary.content}`
    );
  } else {
    parts.push(
      `[Demo Mode — No Live AI API Key Configured]\nHealthcare is currently running in Demo Mode without a live AI API key. No approved knowledge-base article directly matched your question yet.\n\nYou can explore approved MediConnect topics such as diabetes, viruses vs. bacteria, the circulatory system, asthma, CBC blood tests, first aid, antibiotics, and medical terminology—or configure AI_PROVIDER and your server API key for full conversational health guidance in ${lang.name}.`
    );
  }

  parts.push(
    'Medical Safety Reminder: This educational information is not a diagnosis, prescription, or substitute for advice from a qualified healthcare professional.'
  );

  return {
    mode: 'demo',
    configured: false,
    provider: null,
    urgency,
    urgencyReason:
      urgency === 'prompt'
        ? 'Your description mentions symptoms that may benefit from prompt evaluation by a healthcare professional.'
        : 'General educational health information or routine care guidance.',
    isEmergency: false,
    recommendedProfessionals: inferProfessionals(rawMessage, urgency),
    followUpQuestions: [
      'What warning signs should prompt an earlier doctor visit?',
      'Which questions should I prepare before seeing a clinician?',
      'Can you explain related preventive wellness tips?',
    ],
    sources,
    trustedLinks: getTrustedExternalSources(rawMessage, urgency),
    reply: parts.join('\n\n'),
  };
}

function buildServiceUnavailableFallback({
  retrievedDocs,
  urgency,
  lang,
  rawMessage,
  sources,
  provider,
  piiRedacted,
}) {
  const parts = [
    `The live Healthcare AI service (${provider}) is temporarily unavailable right now. Please try again in a moment.`,
  ];

  if (retrievedDocs.length > 0) {
    const primary = retrievedDocs[0];
    parts.push(
      `While the live AI reconnects, here is verified educational material from MediConnect's approved knowledge base:\n\n${primary.title} (${primary.subject})\n\n${primary.content}`
    );
  } else {
    parts.push(
      `While the live AI service reconnects, you can consult the trusted public health resources linked below, browse MediConnect's Medical Resources library, or connect with a verified doctor in the Doctor Directory.`
    );
  }

  parts.push(
    'Medical Safety Reminder: Educational health information is not a diagnosis or substitute for professional medical care. For urgent symptoms, dial 112 (or your local emergency number) immediately.'
  );

  return {
    mode: 'fallback',
    configured: true,
    serviceUnavailable: true,
    provider,
    piiRedacted,
    urgency,
    urgencyReason:
      urgency === 'prompt'
        ? 'Your message mentions symptoms that may warrant prompt evaluation by a healthcare professional.'
        : 'Fallback educational guidance while the live AI service reconnects.',
    isEmergency: false,
    recommendedProfessionals: inferProfessionals(rawMessage, urgency),
    followUpQuestions: [
      'Retry this question once the AI service reconnects',
      'What warning signs require prompt medical care?',
    ],
    sources,
    trustedLinks: getTrustedExternalSources(rawMessage, urgency),
    reply: parts.join('\n\n'),
  };
}

export async function processHealthcareChat({ method, body, ip, env = process.env }) {
  const aiConfig = resolveAIConfig(env);

  if (method === 'GET') {
    return {
      status: 200,
      payload: {
        configured: aiConfig.configured,
        mode: aiConfig.configured ? 'live' : 'demo',
        provider: aiConfig.configured ? aiConfig.provider : null,
        model: aiConfig.configured ? aiConfig.model : null,
        approvedSubjects: APPROVED_SUBJECTS,
      },
    };
  }

  if (method !== 'POST') {
    return {
      status: 405,
      payload: { error: 'Method not allowed. Use GET or POST.' },
    };
  }

  if (isRateLimited(ip || 'unknown')) {
    return {
      status: 429,
      payload: {
        error: 'Too many requests. Please wait a minute before sending another question.',
      },
    };
  }

  const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!rawMessage) {
    return {
      status: 400,
      payload: { error: 'Please describe your health concern or question before sending.' },
    };
  }
  if (rawMessage.length > 2000) {
    return {
      status: 400,
      payload: { error: 'Messages must be 2,000 characters or fewer.' },
    };
  }

  const langKey = ['en', 'hi', 'kn'].includes(body?.language) ? body.language : 'en';
  const lang = LANGUAGE_MAP[langKey];
  const inputType = body?.inputType || 'text';

  const safeHistory = Array.isArray(body?.history)
    ? body.history
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0
        )
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }))
    : [];

  const retrievedDocs = retrieveApprovedKnowledge(rawMessage, 3);
  const sources = retrievedDocs.map((doc) => ({
    id: doc.id,
    title: doc.title,
    subject: doc.subject,
    approvedBy: doc.approvedBy,
  }));

  // SAFETY RULE: Immediate deterministic emergency detection — NEVER delay with LLM round-trip or follow-up questions!
  if (detectEmergency(rawMessage)) {
    return {
      status: 200,
      payload: {
        mode: aiConfig.configured ? 'live' : 'demo',
        configured: aiConfig.configured,
        provider: aiConfig.configured ? aiConfig.provider : null,
        urgency: 'emergency',
        urgencyReason:
          'Potentially urgent red-flag symptoms were detected. Seek immediate emergency medical help without delay.',
        isEmergency: true,
        recommendedProfessionals: inferProfessionals(rawMessage, 'emergency'),
        followUpQuestions: [], // Explicitly empty so emergency guidance is never delayed
        sources,
        trustedLinks: getTrustedExternalSources(rawMessage, 'emergency'),
        reply: getEmergencyMessage(lang.code),
      },
    };
  }

  const heuristicUrgency = detectPromptUrgency(rawMessage) ? 'prompt' : 'routine';

  // Honest Demo Mode if no server API key is configured
  if (!aiConfig.configured) {
    return {
      status: 200,
      payload: buildHonestDemoPayload({
        retrievedDocs,
        urgency: heuristicUrgency,
        lang,
        inputType,
        rawMessage,
        sources,
      }),
    };
  }

  // Redact accidental private PII (emails, phone numbers, ID numbers) before transmitting to external AI APIs
  const redactedMsg = redactSensitivePII(rawMessage);
  let piiRedacted = redactedMsg.hadPII;
  const sanitizedHistory = safeHistory.map((m) => {
    const r = redactSensitivePII(m.content);
    if (r.hadPII) piiRedacted = true;
    return { role: m.role, content: r.redactedText };
  });

  try {
    const systemPrompt = buildSystemPrompt({ lang, retrievedDocs, inputType });
    let rawReply = '';

    if (aiConfig.provider === 'gemini') {
      rawReply = await callGemini({
        apiKey: aiConfig.apiKey,
        model: aiConfig.model,
        systemPrompt,
        history: sanitizedHistory,
        message: redactedMsg.redactedText,
      });
    } else if (aiConfig.provider === 'openai') {
      rawReply = await callOpenAI({
        apiKey: aiConfig.apiKey,
        model: aiConfig.model,
        systemPrompt,
        history: sanitizedHistory,
        message: redactedMsg.redactedText,
      });
    } else if (aiConfig.provider === 'anthropic') {
      rawReply = await callAnthropic({
        apiKey: aiConfig.apiKey,
        model: aiConfig.model,
        systemPrompt,
        history: sanitizedHistory,
        message: redactedMsg.redactedText,
      });
    }

    const structured = parseStructuredAIResponse(rawReply, heuristicUrgency, rawMessage);
    const finalIsEmergency = structured.urgency === 'emergency';

    return {
      status: 200,
      payload: {
        mode: 'live',
        configured: true,
        provider: aiConfig.provider,
        model: aiConfig.model,
        piiRedacted,
        urgency: structured.urgency,
        urgencyReason: structured.urgencyReason,
        isEmergency: finalIsEmergency,
        recommendedProfessionals: structured.recommendedProfessionals,
        followUpQuestions: finalIsEmergency ? [] : structured.followUpQuestions,
        sources,
        trustedLinks: getTrustedExternalSources(rawMessage, structured.urgency),
        reply: structured.reply,
      },
    };
  } catch (err) {
    console.error('Healthcare AI upstream unavailable:', err?.message || err);
    return {
      status: 200,
      payload: buildServiceUnavailableFallback({
        retrievedDocs,
        urgency: heuristicUrgency,
        lang,
        rawMessage,
        sources,
        provider: aiConfig.provider,
        piiRedacted,
      }),
    };
  }
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  const forwarded = req.headers?.['x-forwarded-for'];
  const ip =
    (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null) ||
    req.socket?.remoteAddress ||
    'unknown';

  let parsedBody = req.body;
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const result = await processHealthcareChat({
    method: req.method,
    body: parsedBody,
    ip,
    env: process.env,
  });

  return res.status(result.status).json(result.payload);
}
