// server/routes/aiPortalRoutes.js
// ATROQ Education - AI Tədris Portalı Backend Routes
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '../db.js';
import { keyVault } from '../ai/keyVault.js';
import { renderLessonMp4 } from '../ai/videoMontage.js';

export const aiPortalRouter = express.Router();

const PRIMARY_CURRICULUM = [
  {
    grade: 'I',
    subjects: [
      {
        subject: 'Azərbaycan dili',
        units: [
          { unit: 'Bölmə 1: Məktəb və Dostluq', topics: ['Səslər və hərflər', 'Söz və cümlə', 'Nitq etiketləri'] },
          { unit: 'Bölmə 2: Təbiət və Fəsillər', topics: ['Payız əlamətləri', 'Canlılar aləmi', 'Nağıl dinləmə'] },
        ],
      },
      {
        subject: 'Riyaziyyat',
        units: [
          { unit: 'Bölmə 1: 10-a qədər ədədlər', topics: ['Sayma və müqayisə', 'Toplama və çıxma', 'Həndəsi fiqurlar'] },
          { unit: 'Bölmə 2: 20-yə qədər ədədlər', topics: ['Onluq və təklik', 'Məsələ həlli'] },
        ],
      },
    ],
  },
  {
    grade: 'II',
    subjects: [
      {
        subject: 'Riyaziyyat',
        units: [
          { unit: 'Bölmə 1: 100-ə qədər ədədlər', topics: ['İkirəqəmli ədədlər', 'Vurma cədvəlinə giriş', 'Uzunluq vahidləri'] },
        ],
      },
      {
        subject: 'Həyat bilgisi',
        units: [
          { unit: 'Bölmə 1: Sağlamlıq və Təhlükəsizlik', topics: ['Yol hərəkəti qaydaları', 'Sağlam qidalanma'] },
        ],
      },
    ],
  },
  {
    grade: 'III',
    subjects: [
      {
        subject: 'Riyaziyyat',
        units: [
          { unit: 'Bölmə 1: 1000-ə qədər ədədlər', topics: ['Üçrəqəmli ədədlər', 'Vurma və bölmə', 'Perimetr və sahə'] },
        ],
      },
      {
        subject: 'Azərbaycan dili',
        units: [
          { unit: 'Bölmə 1: Sözün tərkibi', topics: ['Kök və şəkilçi', 'Ad bildirən sözlər', 'Hərəkət bildirən sözlər'] },
        ],
      },
    ],
  },
  {
    grade: 'IV',
    subjects: [
      {
        subject: 'Riyaziyyat',
        units: [
          { unit: 'Bölmə 1: Çoxrəqəmli ədədlər', topics: ['Mərtəbə və siniflər', 'Kəsrlər', 'Sürət, zaman, məsafə'] },
        ],
      },
      {
        subject: 'İnformatika',
        units: [
          { unit: 'Bölmə 1: Alqoritmlər', topics: ['Ardıcıl alqoritmlər', 'Blok-sxemlər', 'Təhlükəsiz internet'] },
        ],
      },
    ],
  },
];

// 1. 1-4-cü siniflər kontekst naviqatoru və mövzu bazası
aiPortalRouter.get('/curriculum', (_req, res) => {
  res.json({ grades: PRIMARY_CURRICULUM });
});

// 2. AI Dərs Studiyası — Dərsləri gətir
aiPortalRouter.get('/lessons', (req, res) => {
  try {
    const { grade, subject } = req.query;
    let sql = 'SELECT * FROM ai_lessons WHERE 1=1';
    const params = [];
    if (grade && grade !== 'Hamısı') {
      sql += ' AND grade = ?';
      params.push(grade);
    }
    if (subject && subject !== 'Hamısı') {
      sql += ' AND subject = ?';
      params.push(subject);
    }
    sql += ' ORDER BY created_at DESC';
    const rows = db.prepare(sql).all(...params);
    res.json(
      rows.map((r) => ({
        ...r,
        content: JSON.parse(r.content_json || '{}'),
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. AI Dərs Studiyası — Yeni dərs generasiya et və yadda saxla
aiPortalRouter.post('/lessons', (req, res) => {
  try {
    const { title, grade, subject, unit = '', topic, teacherId = 'usr-teacher-1' } = req.body || {};
    if (!topic || !grade || !subject) {
      return res.status(400).json({ error: 'Sinif, fənn və mövzu tələb olunur' });
    }
    const id = `ail-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const content = {
      objectives: [
        `${grade} sinif ${subject} fənni üzrə "${topic}" mövzusunun əsas anlayışlarını mənimsəmək`,
        'Praktik nümunələr üzərində bilikləri tətbiq etmək',
      ],
      explanation: `"${topic}" mövzusu ${grade} sinif şagirdləri üçün sadə və vizual nümunələrlə izah olunur. Əsas məqsəd anlayışı gündəlik həyatla əlaqələndirməkdir.`,
      examples: [
        `Nümunə 1: "${topic}" üzrə başlanğıc səviyyəli praktik tapşırıq.`,
        `Nümunə 2: Mövzunun tətbiqinə aid qısa sual-cavab.`,
      ],
      quiz: [
        { question: `"${topic}" mövzusunun əsas məqsədi nədir?`, answer: 'Əsas qaydanı başa düşmək və tətbiq etmək.' },
      ],
    };

    db.prepare(
      `INSERT INTO ai_lessons (id, title, grade, subject, unit, topic, content_json, teacher_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, title || topic, grade, subject, unit, topic, JSON.stringify(content), teacherId, now);

    res.json({ id, title: title || topic, grade, subject, unit, topic, content, teacher_id: teacherId, created_at: now });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. AI Video Studiyası — Video siyahısı
aiPortalRouter.get('/videos', (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM ai_video_jobs ORDER BY created_at DESC').all();
    res.json(
      rows.map((r) => ({
        ...r,
        script: JSON.parse(r.script_json || '[]'),
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. AI Video Studiyası — Real MP4 video yarat (FFmpeg) və bazaya yaz
aiPortalRouter.post('/videos/render', async (req, res) => {
  try {
    const { lessonId = null, title, grade, subject, durationSeconds = 10, createdBy = 'usr-teacher-1' } = req.body || {};
    if (!title || !grade || !subject) {
      return res.status(400).json({ error: 'Başlıq, sinif və fənn tələb olunur' });
    }
    const id = `vid-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const safeDuration = Math.min(30, Math.max(5, Number(durationSeconds) || 10));
    const narrationText = `Salam! Bu gün ${grade} sinif ${subject} dərsində "${title}" mövzusunu öyrənəcəyik.`;
    const scenes = [
      { scene: 1, duration: '0:00-0:05', narration: narrationText, subtitle: `${title} — Giriş` },
      { scene: 2, duration: `0:05-0:${String(safeDuration).padStart(2, '0')}`, narration: 'Əsas anlayışları addım-addım nəzərdən keçirək.', subtitle: 'Əsas izah' },
    ];

    const mp4Result = await renderLessonMp4({
      id,
      title,
      grade,
      subject,
      narrationText,
      durationSeconds: safeDuration,
    });

    db.prepare(
      `INSERT INTO ai_video_jobs (id, lesson_id, title, grade, subject, duration_seconds, status, script_json, video_url, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, lessonId, title, grade, subject, safeDuration, 'ready', JSON.stringify(scenes), mp4Result.videoUrl, createdBy, now);

    res.json({
      id,
      lesson_id: lessonId,
      title,
      grade,
      subject,
      duration_seconds: safeDuration,
      status: 'ready',
      video_url: mp4Result.videoUrl,
      srt_url: mp4Result.srtUrl,
      file_size_bytes: mp4Result.fileSizeBytes,
      tts_status: mp4Result.ttsStatus,
      script: scenes,
      created_at: now,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5b. Video silmə (həm bazadan, həm diskdən)
aiPortalRouter.delete('/videos/:id', (req, res) => {
  try {
    const { id } = req.params;
    const row = db.prepare('SELECT video_url FROM ai_video_jobs WHERE id = ?').get(id);
    db.prepare('DELETE FROM ai_video_jobs WHERE id = ?').run(id);
    if (row?.video_url) {
      const base = path.basename(row.video_url, '.mp4');
      const videosDir = path.resolve(process.cwd(), 'public', 'uploads', 'videos');
      for (const ext of ['.mp4', '.srt', '.mp3']) {
        const fp = path.join(videosDir, `${base}${ext}`);
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      }
    }
    res.json({ ok: true, id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5c. Bütün videoları silmə
aiPortalRouter.delete('/videos', (_req, res) => {
  try {
    db.prepare('DELETE FROM ai_video_jobs').run();
    const videosDir = path.resolve(process.cwd(), 'public', 'uploads', 'videos');
    if (fs.existsSync(videosDir)) {
      for (const f of fs.readdirSync(videosDir)) {
        fs.unlinkSync(path.join(videosDir, f));
      }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Müəllimdən şagirdə dərs təqdimetmə sistemi
aiPortalRouter.get('/assignments', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT a.*, l.title as lesson_title, l.topic as lesson_topic
         FROM lesson_assignments a
         LEFT JOIN ai_lessons l ON a.lesson_id = l.id
         ORDER BY a.created_at DESC`
      )
      .all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

aiPortalRouter.post('/assignments', (req, res) => {
  try {
    const { lessonId, grade, subject, teacherId = 'usr-teacher-1', teacherName = 'Müəllim', dueDate = '' } = req.body || {};
    if (!lessonId || !grade || !subject) {
      return res.status(400).json({ error: 'Dərs, sinif və fənn tələb olunur' });
    }
    const id = `asg-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO lesson_assignments (id, lesson_id, grade, subject, teacher_id, teacher_name, due_date, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, lessonId, grade, subject, teacherId, teacherName, dueDate, now);
    res.json({ id, lesson_id: lessonId, grade, subject, teacher_id: teacherId, teacher_name: teacherName, due_date: dueDate, created_at: now });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Administratorun AI və video xidmətlərini idarəetmə paneli
aiPortalRouter.get('/admin/overview', (_req, res) => {
  try {
    const lessonsCount = db.prepare('SELECT COUNT(*) as cnt FROM ai_lessons').get()?.cnt || 0;
    const videosCount = db.prepare('SELECT COUNT(*) as cnt FROM ai_video_jobs').get()?.cnt || 0;
    const assignmentsCount = db.prepare('SELECT COUNT(*) as cnt FROM lesson_assignments').get()?.cnt || 0;
    const providers = typeof keyVault?.getStatus === 'function' ? keyVault.getStatus() : {};
    res.json({
      lessonsCount,
      videosCount,
      assignmentsCount,
      providers,
      ffmpegAvailable: false,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
