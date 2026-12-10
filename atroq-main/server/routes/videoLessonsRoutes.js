// server/routes/videoLessonsRoutes.js
// ATROQ Education - AI Video Dərs Studio Backend Routes
import express from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { aiGateway } from '../ai/aiGateway.js';
import { keyVault } from '../ai/keyVault.js';

export const videoLessonsRouter = express.Router();

/**
 * Wrap raw 24kHz 16-bit mono PCM bytes in a standard RIFF WAV header
 */
function wrapPcmAsWavBase64(pcmBase64, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const pcmBuffer = Buffer.from(pcmBase64, 'base64');
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const wavHeader = Buffer.alloc(44);

  wavHeader.write('RIFF', 0);
  wavHeader.writeUInt32LE(36 + pcmBuffer.length, 4);
  wavHeader.write('WAVE', 8);
  wavHeader.write('fmt ', 12);
  wavHeader.writeUInt32LE(16, 16); // PCM chunk size
  wavHeader.writeUInt16LE(1, 20); // PCM format
  wavHeader.writeUInt16LE(numChannels, 22);
  wavHeader.writeUInt32LE(sampleRate, 24);
  wavHeader.writeUInt32LE(byteRate, 28);
  wavHeader.writeUInt16LE(blockAlign, 32);
  wavHeader.writeUInt16LE(bitsPerSample, 34);
  wavHeader.write('data', 36);
  wavHeader.writeUInt32LE(pcmBuffer.length, 40);

  const combined = Buffer.concat([wavHeader, pcmBuffer]);
  return `data:audio/wav;base64,${combined.toString('base64')}`;
}

/**
 * Determine internal narrative segment count based on video duration (60s, 90s, 120s, 180s)
 */
function getSceneCountForDuration(durationSeconds) {
  if (durationSeconds >= 180) return 12;
  if (durationSeconds >= 120) return 9;
  if (durationSeconds >= 90) return 7;
  return 5;
}

/**
 * Determine subject-specific visual domain guidance
 */
function getSubjectVisualGuidance(subject) {
  const s = (subject || '').toLowerCase();
  if (s.includes('fizika')) {
    return 'Fizika: Molekullar, atomlar, enerji axını, hərəkət vektorları, elektrik/maqnit sahələri, təcrübə sxemləri və düsturlar.';
  }
  if (s.includes('kimya')) {
    return 'Kimya: Atom modelləri, elektron təbəqələri, molekulyar rabitələr, kimyəvi reaksiyalar və maddələrin quruluşu.';
  }
  if (s.includes('biologiya')) {
    return 'Biologiya: Hüceyrə strukturu, orqanoidlər, DNA spiralı, bioloji proseslər və orqanizmlər.';
  }
  if (s.includes('riyaziyyat') || s.includes('həndəsə') || s.includes('cəbr')) {
    return 'Riyaziyyat: Həndəsi fiqurlar, koordinat qrafikləri, funksiyalar, düsturlar və mərhələli həll addımları.';
  }
  if (s.includes('coğrafiya')) {
    return 'Coğrafiya: Xəritələr, iqlim qurşaqları, relyef formaları, atmosfer və təbiət hadisələri.';
  }
  if (s.includes('tarix')) {
    return 'Tarix: Tarixi dövrlər, xronologiya xətti, tarixi məkanlar, mühüm hadisələr və xəritələr.';
  }
  return 'Fənnə uyğun elmi sxemlər, diaqramlar, əsas terminlər və vizual nümunələr.';
}

/**
 * 1. GET /api/video-lessons
 * List saved video lessons / draft projects for a teacher
 */
videoLessonsRouter.get('/', (req, res) => {
  try {
    const { teacherId, status } = req.query;
    let query = 'SELECT * FROM VideoLessons WHERE 1=1';
    const params = [];

    if (teacherId) {
      query += ' AND teacher_id = ?';
      params.push(String(teacherId));
    }
    if (status) {
      query += ' AND status = ?';
      params.push(String(status));
    }
    query += ' ORDER BY updated_at DESC';

    const rows = db.prepare(query).all(...params);
    const lessons = rows.map((row) => ({
      ...row,
      script: (() => {
        try {
          return JSON.parse(row.script_json || '{}');
        } catch {
          return {};
        }
      })()
    }));

    res.json({ success: true, lessons });
  } catch (err) {
    console.error('Error fetching video lessons:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 2. POST /api/video-lessons
 * Save or update a video lesson or draft project
 */
videoLessonsRouter.post('/', (req, res) => {
  try {
    const {
      id,
      teacherId,
      title,
      subject,
      grade,
      topic,
      subtopic = '',
      lessonGoal = '',
      extraPrompt = '',
      durationSeconds = 60,
      aspectRatio = '16:9',
      visualStyle = '3d_animation',
      voiceOption = 'female',
      status = 'draft',
      script = {},
      videoUrl = null
    } = req.body;

    if (!teacherId || !subject || !grade || !topic) {
      return res.status(400).json({ success: false, error: 'Fənn, sinif, mövzu və müəllim məlumatı mütləqdir.' });
    }

    const now = new Date().toISOString();
    const lessonId = id || `vlesson_${crypto.randomUUID().slice(0, 12)}`;
    const safeTitle = title || `${subject} (${grade}) – ${topic}`;
    const scriptJson = JSON.stringify(script);

    const existing = db.prepare('SELECT id FROM VideoLessons WHERE id = ?').get(lessonId);
    if (existing) {
      db.prepare(`
        UPDATE VideoLessons SET
          title = ?, subject = ?, grade = ?, topic = ?, subtopic = ?,
          lesson_goal = ?, extra_prompt = ?, duration_seconds = ?,
          aspect_ratio = ?, visual_style = ?, voice_option = ?,
          status = ?, script_json = ?, video_url = COALESCE(?, video_url),
          updated_at = ?
        WHERE id = ?
      `).run(
        safeTitle, subject, grade, topic, subtopic,
        lessonGoal, extraPrompt, Number(durationSeconds),
        aspectRatio, visualStyle, voiceOption,
        status, scriptJson, videoUrl,
        now, lessonId
      );
    } else {
      db.prepare(`
        INSERT INTO VideoLessons (
          id, teacher_id, title, subject, grade, topic, subtopic,
          lesson_goal, extra_prompt, duration_seconds, aspect_ratio,
          visual_style, voice_option, status, script_json, video_url,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        lessonId, teacherId, safeTitle, subject, grade, topic, subtopic,
        lessonGoal, extraPrompt, Number(durationSeconds), aspectRatio,
        visualStyle, voiceOption, status, scriptJson, videoUrl,
        now, now
      );
    }

    res.json({ success: true, id: lessonId, title: safeTitle });
  } catch (err) {
    console.error('Error saving video lesson:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 3. DELETE /api/video-lessons/:id
 */
videoLessonsRouter.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM VideoLessons WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 4. POST /api/video-lessons/generate-script
 * Real AI pedagogical analysis, script writing, and scene breakdown
 */
videoLessonsRouter.post('/generate-script', async (req, res) => {
  try {
    const {
      subject,
      grade,
      topic,
      subtopic = '',
      lessonGoal = '',
      extraPrompt = '',
      durationSeconds = 180,
      aspectRatio = '16:9',
      visualStyle = '3d_animation',
      voiceOption = 'female'
    } = req.body;

    if (!subject || !grade || !topic) {
      return res.status(400).json({ success: false, error: 'Fənn, sinif və mövzu daxil edilməlidir.' });
    }

    const targetDuration = Number(durationSeconds) || 180;
    const sceneCount = getSceneCountForDuration(targetDuration);
    const perSceneSec = Math.round(targetDuration / sceneCount);
    const targetWordsPerPart = Math.max(22, Math.round(perSceneSec * 2.4));
    const subjectGuidance = getSubjectVisualGuidance(subject);

    const styleNames = {
      '3d_animation': '3D Animasiya',
      'realistic_teacher': 'Realistik Müəllim Təqdimatı',
      'scientific_visual': 'Elmi Vizual Animasiya',
      'cinematic_explainer': 'Kinematoqrafik İzahlı Video',
      'infographic_animation': 'İnfoqrafik Animasiya'
    };

    const prompt = `Sən Azərbaycan Respublikası Elm və Təhsil Nazirliyinin kurikulumuna uyğun peşəkar pedaqoq, müəllim-natiq və elmi təcrübə rejissorsan.
Müəllim aşağıdakı parametrlərlə ${targetDuration} saniyəlik (${Math.round((targetDuration / 60) * 10) / 10} dəqiqəlik, ${aspectRatio} formatında, "${styleNames[visualStyle] || visualStyle}" üslubunda) VAHİD, FASİLƏSİZ video dərs hazırlamaq istəyir:

- Fənn: ${subject}
- Sinif: ${grade}
- Mövzu: ${topic}
${subtopic ? `- Alt mövzu: ${subtopic}` : ''}
${lessonGoal ? `- Dərsin məqsədi: ${lessonGoal}` : ''}
${extraPrompt ? `- Müəllimin xüsusi tapşırığı (BİRİNCİ DƏRƏCƏLİ PRIORİTET): ${extraPrompt}` : ''}
- Fənn üzrə vizual istiqamət: ${subjectGuidance}
- Vahid videonun ardıcıl hissə sayı: Dəqiq ${sceneCount} hissə (hər hissə ~${perSceneSec} saniyə, cəmi ${targetDuration} saniyə).

MÜTLƏQ PEDAQOJİ VƏ TEXNİKİ TƏLƏBLƏR:
1. Bütün mətnlər, izahlar, düsturlar və subtitrlər aydın, təbii müəllim nitqi üslubunda və səlis Azərbaycan dilində olmalıdır (ə, ö, ü, ğ, ç, ş, ı hərflərini düzgün işlət).
2. Video başdan-ayağa VAHİD dərsdir: Giriş (1–2-ci hissə) -> Əsas nəzəri izah -> Təcrübənin / Nümayişin hazırlanması -> Təcrübənin icrası -> Təcrübənin nəticəsi və elmi səbəbi -> Düstur / Məsələ həlli -> Gündəlik həyat nümunələri -> Yekun nəticə. Heç vaxt "1-ci səhnə", "2-ci səhnə" demə.
3. SƏSLƏNDİRMƏ UZUNLUĞU (ÇOX VACİB): Videonun bütün ${targetDuration} saniyəsi ərzində fasiləsiz nitq olmalıdır. Buna görə HƏR BİR hissənin "narration" mətni təxminən ${targetWordsPerPart}–${targetWordsPerPart + 10} söz uzunluğunda olsun (boşluq qalmasın!).
4. "subtitle" sahəsi "narration" mətninin qısa, ekranda rahat oxunan xülasəsi və ya tam cümləsi olsun.
5. TƏCRÜBƏ VƏ VİZUAL REJİM ("visualCategory"): Hər hissə üçün bunlardan ən uyğununu seç:
   - "physics_experiment" (porşenli qaz təcrübəsi, istilik, təzyiq, P·V=νRT)
   - "physics_electric" (elektrik dövrəsi, cərəyan, lampa, enerji axını)
   - "physics_molecules" (3D molekulların istilik hərəkəti və toqquşması)
   - "chemistry_reaction" (kolbalarda kimyəvi reaksiya, rəng dəyişməsi, qaz qabarcıqları)
   - "chemistry_atom" (3D atom modeli və elektron orbitləri)
   - "biology_cell" (hüceyrə quruluşu, orqanoidlər və DNA spiralı)
   - "math_geometry" (həndəsi fiqur qurma, koordinat qrafiki, mərhələli həll)
   - "geography_map" (xəritə, iqlim qurşaqları, relyef və külək axınları)
   - "history_timeline" (tarixi dövrlər, xəritə marşrutu və xronologiya)
   - "infographic" (müəllim lövhəsi və strukturlaşdırılmış açar məqamlar)
6. "experimentPhase" sahəsi: Təcrübə/nümayiş hissələrində "setup", "execution" və ya "result", digər hissələrdə "explain" yaz.
7. "formula" sahəsində dərsə aid düstur və ya əsas qanun varsa yaz (yoxdursa "").
8. "bulletPoints" sahəsində ekranda görünəcək 2–3 qısa açar məqam ver.
9. "svgPrompt" sahəsində bu hissəyə uyğun elmi SVG illüstrasiyanın təsvirini yaz.

Yalnız aşağıdakı JSON formatında cavab qaytar:
{
  "title": "Dərsin cəlbedici başlığı",
  "pedagogicalSummary": "Dərsin qısa pedaqoji xülasəsi",
  "scenes": [
    {
      "sceneNumber": 1,
      "title": "Hissənin mövzusu",
      "durationSec": ${perSceneSec},
      "experimentPhase": "explain",
      "narration": "Azərbaycan dilində ${targetWordsPerPart}-${targetWordsPerPart + 10} sözlük təbii müəllim nitqi...",
      "subtitle": "Ekranda göstəriləcək aydın subtitr",
      "onScreenTitle": "Ekranda böyük başlıq",
      "formula": "məs: P·V = ν·R·T",
      "bulletPoints": ["Açar məqam 1", "Açar məqam 2"],
      "visualCategory": "physics_experiment",
      "accentColor": "#38bdf8",
      "svgPrompt": "Bu hissənin elmi vizual təsviri"
    }
  ]
}`;

    const aiRes = await aiGateway.executeWithFailover({
      prompt,
      responseFormat: 'json',
      temperature: 0.7,
      maxTokens: 8192
    });

    let parsed = aiRes.parsedJson;
    if (!parsed && typeof aiRes.text === 'string') {
      const cleanedText = aiRes.text.replace(/```json|```/gi, '').trim();
      try {
        parsed = JSON.parse(cleanedText);
      } catch {
        const firstBrace = cleanedText.indexOf('{');
        const lastBrace = cleanedText.lastIndexOf('}');
        if (firstBrace >= 0 && lastBrace > firstBrace) {
          try {
            parsed = JSON.parse(cleanedText.slice(firstBrace, lastBrace + 1));
          } catch {
            parsed = {};
          }
        } else {
          parsed = {};
        }
      }
    }
    parsed = parsed || {};
    const scenes = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.scenes)
        ? parsed.scenes
        : Array.isArray(parsed.parts)
          ? parsed.parts
          : [];
    if (scenes.length === 0) {
      return res.status(500).json({ success: false, error: 'AI ssenari və səhnələri yarada bilmədi.' });
    }

    res.json({
      success: true,
      model: aiRes.model,
      provider: aiRes.provider,
      script: {
        title: parsed.title || `${subject} (${grade}) – ${topic}`,
        pedagogicalSummary: parsed.pedagogicalSummary || '',
        durationSeconds: Number(durationSeconds),
        aspectRatio,
        visualStyle,
        voiceOption,
        scenes
      }
    });
  } catch (err) {
    console.error('Error generating video script:', err);
    res.status(500).json({ success: false, error: err.message || 'Ssenari yaradılarkən xəta baş verdi.' });
  }
});

/**
 * 5. POST /api/video-lessons/generate-scene-visual
 * Real AI SVG scientific illustration generator for a scene
 */
videoLessonsRouter.post('/generate-scene-visual', async (req, res) => {
  try {
    const { subject, grade, topic, sceneTitle, svgPrompt, visualStyle, formula } = req.body;

    const prompt = `Sən elmi 3D/vektor illüstratoru və təhsil dizaynerisən.
Aşağıdakı video dərs səhnəsi üçün TƏMİZ, YÜKSƏK KEYFİYYƏTLİ, şəffaf/tünd fonda əla görünən SVG illüstrasiya yarat:
- Fənn: ${subject} (${grade})
- Mövzu: ${topic}
- Səhnə: ${sceneTitle}
- Üslub: ${visualStyle}
- Vizual təsvir: ${svgPrompt}
${formula ? `- Düstur: ${formula}` : ''}

TƏLƏBLƏR:
- viewBox="0 0 640 360" istifadə et.
- Qradiyentlər (<defs><linearGradient>, <radialGradient>), parıltı effektləri, oxlar, molekullar/fiqurlar/qrafiklər və Azərbaycan dilində aydın etiketlər istifadə et.
- Arxa fonu şəffaf saxla (böyük fon <rect> çəkmə ki, animasiyalı video səhnəsinin üzərinə otursun).
- Yalnız JSON qaytar: {"svg": "<svg viewBox=\\"0 0 640 360\\" xmlns=\\"http://www.w3.org/2000/svg\\">...</svg>"}`;

    const aiRes = await aiGateway.executeWithFailover({
      prompt,
      responseFormat: 'json',
      temperature: 0.65,
      maxTokens: 8192
    });

    let svgPayload = aiRes?.parsedJson;
    if (!svgPayload && typeof aiRes?.text === 'string') {
      try {
        svgPayload = JSON.parse(aiRes.text.replace(/```json|```/g, '').trim());
      } catch {
        svgPayload = null;
      }
    }
    const svgCode = svgPayload?.svg || '';
    if (!svgCode.includes('<svg')) {
      return res.status(500).json({ success: false, error: 'AI SVG vizualı qaytarmadı.' });
    }

    res.json({ success: true, svg: svgCode });
  } catch (err) {
    console.error('Error generating scene visual:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 6. POST /api/video-lessons/tts
 * Real Azerbaijani Neural TTS using Google Gemini 2.5 Flash TTS
 */
videoLessonsRouter.post('/tts', async (req, res) => {
  try {
    const { text, voiceOption = 'female' } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, error: 'Səsləndirmə mətni boşdur.' });
    }
    if (voiceOption === 'silent') {
      return res.json({ success: true, audioDataUrl: null });
    }

    const apiKey = keyVault.getRawKey('gemini');
    if (!apiKey) {
      return res.status(400).json({ success: false, error: 'Səsləndirmə üçün Google Gemini API açarı aktiv deyil.' });
    }

    const voiceName = voiceOption === 'male' ? 'Puck' : 'Kore';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey)}`;

    const ttsRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Aşağıdakı Azərbaycan dilindəki dərs izahını aydın, səlis və pedaqoji intonasiya ilə oxu:\n\n${text.trim()}`
              }
            ]
          }
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName
              }
            }
          }
        }
      })
    });

    const ttsJson = await ttsRes.json();
    if (!ttsRes.ok) {
      const msg = ttsJson?.error?.message || `TTS HTTP ${ttsRes.status}`;
      return res.status(ttsRes.status).json({ success: false, error: msg });
    }

    const inlineData = ttsJson?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData?.data) {
      return res.status(500).json({ success: false, error: 'TTS audio məlumatı alınmadı.' });
    }

    const audioDataUrl = wrapPcmAsWavBase64(inlineData.data, 24000, 1, 16);
    res.json({ success: true, audioDataUrl, voiceName });
  } catch (err) {
    console.error('Error generating TTS:', err);
    res.status(500).json({ success: false, error: err.message || 'Səsləndirmə xətası' });
  }
});
