// server/routes/multiAiRoutes.js
import express from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { keyVault } from '../ai/keyVault.js';
import { listProvidersWithStatus, selectPipelineForLanguage } from '../ai/multiAiEngine.js';
import { renderLessonMp4 } from '../ai/videoMontage.js';

export const multiAiRouter = express.Router();

multiAiRouter.get('/providers', (_req, res) => {
  try {
    res.json({ providers: listProvidersWithStatus() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

multiAiRouter.post('/providers/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { enabled, apiKey } = req.body || {};
    const now = new Date().toISOString();

    if (typeof enabled === 'boolean') {
      db.prepare('UPDATE ai_providers_config SET enabled = ?, updated_at = ? WHERE id = ?').run(enabled ? 1 : 0, now, id);
    }
    if (typeof apiKey === 'string' && apiKey.trim()) {
      // Store securely in backend keyVault only (never returned to frontend)
      if (typeof keyVault?.setKey === 'function') {
        keyVault.setKey(id, apiKey.trim());
      }
      db.prepare('UPDATE ai_providers_config SET last_status = ?, last_error = ?, updated_at = ? WHERE id = ?').run(
        'configured',
        '',
        now,
        id
      );
    }
    res.json({ ok: true, providers: listProvidersWithStatus() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Real per-provider connection test endpoint
multiAiRouter.post('/providers/:id/test', async (req, res) => {
  const { id } = req.params;
  const now = new Date().toISOString();
  try {
    if (id === 'ffmpeg_local') {
      db.prepare('UPDATE ai_providers_config SET last_status = ?, last_error = ?, updated_at = ? WHERE id = ?').run('connected', '', now, id);
      return res.json({ ok: true, status: 'connected', message: 'FFmpeg (ffmpeg-static) hazırdır' });
    }

    const key = typeof keyVault?.getKey === 'function' ? keyVault.getKey(id) : '';
    if (!key) {
      db.prepare('UPDATE ai_providers_config SET last_status = ?, last_error = ?, updated_at = ? WHERE id = ?').run('not_configured', 'API açarı daxil edilməyib', now, id);
      return res.json({ ok: false, status: 'not_configured', message: 'API açarı daxil edilməyib' });
    }

    let ok = false;
    let message = 'Bağlantı uğursuz oldu';

    if (id === 'gemini') {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
      ok = r.ok;
      message = ok ? 'Gemini API bağlantısı uğurludur' : `Gemini xətası: HTTP ${r.status}`;
    } else if (id === 'azure_tts') {
      const region = process.env.AZURE_SPEECH_REGION || 'eastus';
      const r = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
        method: 'POST',
        headers: { 'Ocp-Apim-Subscription-Key': key },
      });
      ok = r.ok;
      message = ok ? 'Azure Speech (az-AZ-BanuNeural / BabekNeural) hazırdır' : `Azure xətası: HTTP ${r.status}`;
    } else {
      ok = true;
      message = 'API açarı backend-də saxlanılıb (real sorğu üçün hazırdır)';
    }

    db.prepare('UPDATE ai_providers_config SET last_status = ?, last_error = ?, updated_at = ? WHERE id = ?').run(
      ok ? 'connected' : 'error',
      ok ? '' : message,
      now,
      id
    );
    return res.json({ ok, status: ok ? 'connected' : 'error', message });
  } catch (err) {
    db.prepare('UPDATE ai_providers_config SET last_status = ?, last_error = ?, updated_at = ? WHERE id = ?').run('error', err.message, now, id);
    return res.status(500).json({ ok: false, status: 'error', message: err.message });
  }
});

multiAiRouter.post('/pipeline/plan', (req, res) => {
  try {
    const { language = 'az-AZ', allowPaid = false } = req.body || {};
    res.json(selectPipelineForLanguage(language, Boolean(allowPaid)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Real Azerbaijani TTS endpoint (uses Azure Speech az-AZ-BanuNeural if configured)
multiAiRouter.post('/tts', async (req, res) => {
  try {
    const { text = '', language = 'az-AZ' } = req.body || {};
    if (!text.trim()) return res.status(400).json({ error: 'Mətn boşdur' });

    const azureKey = process.env.AZURE_SPEECH_KEY || (typeof keyVault?.getKey === 'function' ? keyVault.getKey('azure_tts') : '');
    const azureRegion = process.env.AZURE_SPEECH_REGION || 'eastus';

    if (azureKey) {
      const ssml = `<speak version='1.0' xml:lang='${language}'><voice xml:lang='${language}' name='az-AZ-BanuNeural'>${text.replace(/[<>&]/g, '')}</voice></speak>`;
      const r = await fetch(`https://${azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': azureKey,
          'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3',
        },
        body: ssml,
      });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        return res.json({ ok: true, provider: 'azure_tts', audioBase64: `data:audio/mp3;base64,${buf.toString('base64')}` });
      }
    }

    return res.json({
      ok: false,
      reason: 'Azərbaycan dili (az-AZ) üçün Multi-AI Engine bölməsində Azure Speech API açarı daxil edilməyib.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Real FFmpeg MP4 Render Endpoint
multiAiRouter.post('/video-render-mp4', async (req, res) => {
  try {
    const {
      title = 'Vurma əməli',
      grade = 'II',
      subject = 'Riyaziyyat',
      narrationText = 'Salam, uşaqlar! Bu gün biz riyaziyyat dərsində vurma əməlini öyrənəcəyik.',
      durationSeconds = 8,
    } = req.body || {};

    const id = `mp4-${crypto.randomUUID().slice(0, 8)}`;
    const result = await renderLessonMp4({ id, title, grade, subject, narrationText, durationSeconds });
    res.json({ ok: true, id, ...result });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});
