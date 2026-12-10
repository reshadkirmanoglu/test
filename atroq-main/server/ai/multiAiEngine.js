// server/ai/multiAiEngine.js
// ATROQ Education - Multi-AI Engine (Free-First, Language-Aware, Honest Status)
import { db } from '../db.js';
import { keyVault } from './keyVault.js';

const DEFAULT_PROVIDERS = [
  { id: 'gemini', name: 'Google Gemini API', category: 'text', is_free_tier: 1, free_limit: '15 RPM / 1M token/gün', languages_json: '["az-AZ","en","fr","ru","de"]' },
  { id: 'deepseek', name: 'DeepSeek API', category: 'text', is_free_tier: 0, free_limit: 'Ödənişli (aşağı tarif)', languages_json: '["az-AZ","en","fr","ru","de"]' },
  { id: 'openai', name: 'OpenAI API', category: 'text', is_free_tier: 0, free_limit: 'Ödənişli', languages_json: '["az-AZ","en","fr","ru","de"]' },
  { id: 'claude', name: 'Anthropic Claude', category: 'text', is_free_tier: 0, free_limit: 'Ödənişli', languages_json: '["az-AZ","en","fr","ru","de"]' },
  { id: 'huggingface', name: 'Hugging Face Inference', category: 'image', is_free_tier: 1, free_limit: 'Pulsuz limit (rate-limited)', languages_json: '["az-AZ","en","fr","ru","de"]' },
  { id: 'fal', name: 'fal.ai', category: 'image', is_free_tier: 0, free_limit: 'Ödənişli', languages_json: '["en"]' },
  { id: 'azure_tts', name: 'Microsoft Azure Speech', category: 'voice', is_free_tier: 1, free_limit: '500,000 simvol/ay pulsuz', languages_json: '["az-AZ","en","fr","ru","de"]' },
  { id: 'google_tts', name: 'Google Cloud TTS', category: 'voice', is_free_tier: 1, free_limit: '1M simvol/ay pulsuz', languages_json: '["en","fr","ru","de"]' },
  { id: 'elevenlabs', name: 'ElevenLabs', category: 'voice', is_free_tier: 1, free_limit: '10,000 simvol/ay pulsuz', languages_json: '["en","fr","ru","de"]' },
  { id: 'veo', name: 'Google Veo API', category: 'video', is_free_tier: 0, free_limit: 'Ödənişli', languages_json: '["az-AZ","en"]' },
  { id: 'runway', name: 'Runway Gen-3', category: 'video', is_free_tier: 0, free_limit: 'Ödənişli', languages_json: '["en"]' },
  { id: 'replicate', name: 'Replicate', category: 'video', is_free_tier: 0, free_limit: 'Ödənişli', languages_json: '["en"]' },
  { id: 'ffmpeg_local', name: 'FFmpeg Local Montage', category: 'montage', is_free_tier: 1, free_limit: 'Limitsiz (Lokal)', languages_json: '["az-AZ","en","fr","ru","de"]' },
];

export function ensureProvidersSeeded() {
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO ai_providers_config
    (id, name, category, is_free_tier, free_limit, credits_used, estimated_cost_usd, enabled, languages_json, last_status, last_error, updated_at)
    VALUES (?, ?, ?, ?, ?, 0, 0, 1, ?, 'not_configured', '', ?)
  `);
  for (const p of DEFAULT_PROVIDERS) {
    stmt.run(p.id, p.name, p.category, p.is_free_tier, p.free_limit, p.languages_json, now);
  }
}

export function getProviderConnectionStatus(providerId) {
  if (providerId === 'ffmpeg_local') return true; // ffmpeg-static is installed
  try {
    const status = typeof keyVault?.getStatus === 'function' ? keyVault.getStatus() : {};
    if (status && status[providerId]?.configured) return true;
  } catch {
    // ignore
  }
  const envMap = {
    gemini: process.env.GEMINI_API_KEY,
    openai: process.env.OPENAI_API_KEY,
    claude: process.env.ANTHROPIC_API_KEY,
    deepseek: process.env.DEEPSEEK_API_KEY,
    huggingface: process.env.HUGGINGFACE_API_KEY,
    fal: process.env.FAL_KEY,
    azure_tts: process.env.AZURE_SPEECH_KEY,
    google_tts: process.env.GOOGLE_TTS_KEY,
    elevenlabs: process.env.ELEVENLABS_API_KEY,
    veo: process.env.VEO_API_KEY,
    runway: process.env.RUNWAY_API_KEY,
    replicate: process.env.REPLICATE_API_TOKEN,
  };
  return Boolean(envMap[providerId]);
}

export function listProvidersWithStatus() {
  ensureProvidersSeeded();
  const rows = db.prepare('SELECT * FROM ai_providers_config ORDER BY category, is_free_tier DESC').all();
  return rows.map((r) => ({
    ...r,
    is_free_tier: Boolean(r.is_free_tier),
    enabled: Boolean(r.enabled),
    connected: getProviderConnectionStatus(r.id),
    languages: JSON.parse(r.languages_json || '[]'),
  }));
}

export function selectPipelineForLanguage(language = 'az-AZ', allowPaid = false) {
  const providers = listProvidersWithStatus();
  const pick = (category) => {
    const candidates = providers.filter(
      (p) => p.category === category && p.enabled && p.languages.includes(language)
    );
    const freeConnected = candidates.find((p) => p.is_free_tier && p.connected);
    if (freeConnected) return { ...freeConnected, selectedReason: 'Pulsuz və qoşuludur' };

    if (allowPaid) {
      const paidConnected = candidates.find((p) => !p.is_free_tier && p.connected);
      if (paidConnected) return { ...paidConnected, selectedReason: 'Ödənişli (icazəli)' };
    }

    const firstCandidate = candidates[0];
    return firstCandidate
      ? { ...firstCandidate, selectedReason: firstCandidate.connected ? 'Ödənişli (icazə tələb olunur)' : 'API açarı qoşulmayıb' }
      : null;
  };

  return {
    language,
    script: pick('text'),
    image: pick('image'),
    voice: pick('voice'),
    video: pick('video'),
    montage: pick('montage'),
  };
}
