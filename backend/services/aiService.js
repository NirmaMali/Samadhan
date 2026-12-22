let GoogleGenAI;
try {
  ({ GoogleGenAI } = require('@google/genai'));
} catch (_) {
  GoogleGenAI = null;
}

const CATEGORIES = ['water', 'roads', 'electricity', 'sanitation', 'parks', 'other'];
const SEVERITIES = ['low', 'medium', 'high', 'critical'];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function parseJson(text) {
  if (!text) throw new Error('Empty Gemini response');
  const cleaned = text.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
  return JSON.parse(cleaned);
}

function withTimeout(promise, ms = 8000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Gemini timeout')), ms))
  ]);
}

function getClient() {
  if (!GoogleGenAI || !process.env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

function keywordFallback(text = '') {
  const normalized = String(text).toLowerCase();
  const keywords = {
    water: ['water', 'pipe', 'leak', 'tap', 'नीरु', 'नीरू', 'నీరు', 'पानी'],
    roads: ['road', 'pothole', 'roadside', 'ರಸ್ತೆ', 'सड़क', 'गड्ढा'],
    electricity: ['light', 'power', 'current', 'electric', 'voltage', 'ವಿದ್ಯುತ್', 'बिजली'],
    sanitation: ['garbage', 'drain', 'waste', 'sewage', 'trash', 'ಕಸ', 'कचरा']
  };

  for (const [category, terms] of Object.entries(keywords)) {
    if (terms.some(term => normalized.includes(term))) {
      return { category, severity: 'medium', confidence: 0.72, source: 'keyword' };
    }
  }
  return { category: 'other', severity: 'medium', confidence: 0.4, source: 'keyword' };
}

async function classifyText({ title = '', description = '' }) {
  const fallback = keywordFallback(`${title} ${description}`);
  const client = getClient();
  if (!client) return fallback;

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const prompt = `Classify this civic complaint. Respond with strict JSON only. Categories: water, roads, electricity, sanitation, parks, other. Severities: low, medium, high, critical. Use English, Hindi, and Kannada text correctly. Return keys: category, severity, confidence.\nTitle: ${String(title).slice(0, 300)}\nDescription: ${String(description).slice(0, 1500)}`;
    const response = await withTimeout(client.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    }), 8000);

    const result = parseJson(response.text);
    const category = CATEGORIES.includes(result.category) ? result.category : 'other';
    const severity = SEVERITIES.includes(result.severity) ? result.severity : 'medium';
    const confidence = Number.isFinite(Number(result.confidence)) ? clamp(Number(result.confidence), 0, 1) : fallback.confidence;
    return { category, severity, confidence, source: 'gemini' };
  } catch (_) {
    return fallback;
  }
}

async function analyzeImage(buffer, mimeType) {
  const client = getClient();
  if (!client || !Buffer.isBuffer(buffer)) return null;

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const prompt = 'Analyze this civic complaint image. Return strict JSON with label, category, isCivicIssue, description, confidence. category must be water, roads, electricity, sanitation, parks, or other. confidence must be 0 to 1.';
    const response = await withTimeout(client.models.generateContent({
      model,
      contents: [
        { text: prompt },
        { inlineData: { mimeType, data: buffer.toString('base64') } }
      ],
      config: { responseMimeType: 'application/json' }
    }), 8000);

    const result = parseJson(response.text);
    const category = CATEGORIES.includes(result.category) ? result.category : 'other';
    return {
      label: String(result.label || 'unknown').slice(0, 80),
      category,
      isCivicIssue: Boolean(result.isCivicIssue),
      description: String(result.description || '').slice(0, 300),
      confidence: Number.isFinite(Number(result.confidence)) ? clamp(Number(result.confidence), 0, 1) : 0
    };
  } catch (_) {
    return null;
  }
}

module.exports = { classifyText, keywordFallback, analyzeImage };
