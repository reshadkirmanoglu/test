// server/routes/mediaFeedRoutes.js
// ATROQ Education - Unified Educational Media & Reels Feed (Reels 9:16 + Long Video Lessons 16:9 + Quiz Explanations)
import express from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';

export const mediaFeedRouter = express.Router();

function formatDurationLabel(seconds) {
  const s = Math.max(15, Number(seconds) || 60);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function safeJsonParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function normalizeEducationalMediaRow(row, currentUserId) {
  const slides = safeJsonParse(row.slides_json || '[]', []);
  return {
    id: row.id,
    source: 'media',
    can_delete: Boolean(currentUserId && (row.teacher_id === currentUserId)),
    teacher_id: row.teacher_id,
    teacher_name: row.teacher_name || 'Müəllim',
    title: row.title,
    subject: row.subject || 'Ümumi',
    grade: row.grade || 'Ümumi',
    format: row.format === 'long_video' ? 'long_video' : 'reel',
    content_type: row.content_type || 'lesson_explanation',
    summary: row.summary || '',
    slides: Array.isArray(slides) ? slides : [],
    video_url: row.video_url || null,
    thumbnail_url: row.thumbnail_url || null,
    duration_label: row.duration_label || (row.format === 'long_video' ? '15:00' : '01:00'),
    linked_test_id: row.linked_test_id || null,
    linked_test_title: row.linked_test_title || null,
    linked_share_code: row.linked_share_code || null,
    likes_count: Number(row.likes_count || 0),
    views_count: Number(row.views_count || 0),
    created_at: row.created_at,
  };
}

function normalizeVideoLessonRow(row) {
  const script = safeJsonParse(row.script_json || '{}', {});
  const rawScenes = Array.isArray(script.scenes) ? script.scenes : [];
  const slides = rawScenes
    .slice(0, 6)
    .map((sc, idx) => ({
      title: sc.title || `Bölmə ${idx + 1}`,
      formula: sc.onScreenText || sc.keyFormula || '',
      body: sc.narration || sc.visualPrompt || row.lesson_goal || row.topic || '',
    }))
    .filter((s) => s.body);

  if (slides.length === 0) {
    slides.push({
      title: row.topic || row.title,
      formula: row.subtopic || row.subject,
      body: row.lesson_goal || `${row.subject} fənni üzrə ${row.grade} video dərs izahı.`,
    });
  }

  return {
    id: `vlesson:${row.id}`,
    source: 'video_lesson',
    can_delete: false,
    teacher_id: row.teacher_id,
    teacher_name: row.teacher_name || 'Müəllim',
    title: row.title,
    subject: row.subject || 'Ümumi',
    grade: row.grade || 'Ümumi',
    format: row.aspect_ratio === '9:16' ? 'reel' : 'long_video',
    content_type: 'video_lesson',
    summary: row.lesson_goal || row.topic || '',
    slides,
    video_url: row.video_url || null,
    thumbnail_url: null,
    duration_label: formatDurationLabel(row.duration_seconds),
    linked_test_id: null,
    linked_test_title: null,
    linked_share_code: null,
    likes_count: 0,
    views_count: 0,
    created_at: row.updated_at || row.created_at,
  };
}

function normalizeQuestionExplanationRow(row) {
  const options = safeJsonParse(row.options_json || '[]', []);
  const correctOpt = Array.isArray(options)
    ? options.find((o) => o.is_correct || o.id === row.correct_answer)
    : null;
  const answerSummary = correctOpt
    ? `Düzgün cavab: ${correctOpt.id}) ${correctOpt.text || ''}`
    : row.correct_answer
      ? `Düzgün cavab: ${row.correct_answer}`
      : 'Həll mərhələsi';

  const slides = [
    {
      title: 'Sualın şərti',
      formula: row.topic || row.subject || 'Sual',
      body: row.question_text || '',
    },
    {
      title: 'Cavab və Məntiq',
      formula: answerSummary,
      body: row.explanation || 'Müəllim tərəfindən hazırlanmış sual-cavab izahı.',
    },
  ];

  return {
    id: `quiz:${row.question_id}`,
    source: 'quiz_question',
    can_delete: false,
    teacher_id: row.teacher_id || '',
    teacher_name: row.teacher_name || 'Müəllim',
    title: row.test_title ? `${row.test_title} — Sual İzahı` : (row.topic || 'Sual İzahı'),
    subject: row.subject || 'Ümumi',
    grade: row.grade_group || (row.grade ? `${row.grade}-ci sinif` : 'Ümumi'),
    format: 'reel',
    content_type: 'quiz_explanation',
    summary: row.explanation || row.question_text || '',
    slides,
    video_url: row.video_url || null,
    thumbnail_url: row.image_url || null,
    duration_label: '01:00',
    linked_test_id: row.test_id || null,
    linked_test_title: row.test_title || null,
    linked_share_code: row.share_code || null,
    likes_count: 0,
    views_count: 0,
    created_at: row.created_at,
  };
}

// 1. GET /api/media-feed
mediaFeedRouter.get('/', (req, res) => {
  try {
    const { format, content_type, subject, teacherId } = req.query;
    const currentUserId = req.user?.id || null;

    // A) EducationalMedia rows
    const mediaRows = db
      .prepare(`SELECT * FROM EducationalMedia WHERE status = 'published' ORDER BY created_at DESC LIMIT 100`)
      .all();
    const mediaItems = mediaRows.map((r) => normalizeEducationalMediaRow(r, currentUserId));

    // B) VideoLessons rows (published or having a video_url)
    const videoRows = db
      .prepare(`
        SELECT v.*, u.full_name AS teacher_name
        FROM VideoLessons v
        LEFT JOIN Users u ON u.id = v.teacher_id
        WHERE v.status = 'published' OR (v.video_url IS NOT NULL AND TRIM(v.video_url) != '')
        ORDER BY COALESCE(v.updated_at, v.created_at) DESC
        LIMIT 50
      `)
      .all();
    const videoItems = videoRows.map(normalizeVideoLessonRow);

    // C) Quiz / Question explanations (having video_url or non-trivial explanation)
    const quizRows = db
      .prepare(`
        SELECT
          q.id AS question_id,
          q.teacher_id,
          q.subject,
          q.topic,
          q.grade,
          q.question_text,
          q.options_json,
          q.correct_answer,
          q.explanation,
          q.image_url,
          q.video_url,
          q.created_at,
          t.id AS test_id,
          t.title AS test_title,
          t.grade_group,
          sl.unique_code AS share_code,
          u.full_name AS teacher_name
        FROM Questions q
        LEFT JOIN TestQuestions tq ON tq.question_id = q.id
        LEFT JOIN Tests t ON t.id = tq.test_id
        LEFT JOIN ShareLinks sl ON sl.test_id = t.id AND sl.is_active = 1
        LEFT JOIN Users u ON u.id = COALESCE(t.teacher_id, q.teacher_id)
        WHERE (q.video_url IS NOT NULL AND TRIM(q.video_url) != '')
           OR (q.explanation IS NOT NULL AND LENGTH(TRIM(q.explanation)) >= 12)
        GROUP BY q.id
        ORDER BY q.created_at DESC
        LIMIT 30
      `)
      .all();
    const quizItems = quizRows.map(normalizeQuestionExplanationRow);

    let allItems = [...mediaItems, ...videoItems, ...quizItems].sort((a, b) => {
      const da = new Date(a.created_at || 0).getTime();
      const dbTime = new Date(b.created_at || 0).getTime();
      return dbTime - da;
    });

    const counts = {
      total: allItems.length,
      reel: allItems.filter((i) => i.format === 'reel').length,
      long_video: allItems.filter((i) => i.format === 'long_video').length,
      quiz_explanation: allItems.filter((i) => i.content_type === 'quiz_explanation').length,
      lesson_explanation: allItems.filter((i) => i.content_type === 'lesson_explanation').length,
      video_lesson: allItems.filter((i) => i.content_type === 'video_lesson').length,
    };

    if (teacherId) {
      allItems = allItems.filter((i) => i.teacher_id === String(teacherId));
    }
    if (format && (format === 'reel' || format === 'long_video')) {
      allItems = allItems.filter((i) => i.format === format);
    }
    if (content_type && ['lesson_explanation', 'quiz_explanation', 'video_lesson'].includes(String(content_type))) {
      allItems = allItems.filter((i) => i.content_type === String(content_type));
    }
    if (subject && subject !== 'Hamısı') {
      const target = String(subject).toLowerCase();
      allItems = allItems.filter((i) => (i.subject || '').toLowerCase() === target);
    }

    res.json({ success: true, items: allItems, counts });
  } catch (err) {
    console.error('Error fetching media feed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. POST /api/media-feed
mediaFeedRouter.post('/', (req, res) => {
  try {
    const {
      teacher_id,
      teacher_name,
      title,
      subject,
      grade = 'Ümumi',
      format = 'reel',
      content_type = 'lesson_explanation',
      summary = '',
      slides = [],
      video_url = null,
      thumbnail_url = null,
      duration_label,
      linked_test_id = null,
      linked_test_title = null,
      linked_share_code = null,
    } = req.body;

    if (!title || !String(title).trim() || !subject || !String(subject).trim()) {
      return res.status(400).json({ success: false, error: 'Başlıq və fənn daxil edilməlidir.' });
    }

    const safeFormat = format === 'long_video' ? 'long_video' : 'reel';
    const safeContentType = ['lesson_explanation', 'quiz_explanation', 'video_lesson'].includes(content_type)
      ? content_type
      : 'lesson_explanation';

    const now = new Date().toISOString();
    const id = `media_${crypto.randomUUID().slice(0, 12)}`;
    const resolvedTeacherId = req.user?.id || teacher_id || 'usr-teacher-1';
    const resolvedTeacherName = req.user?.full_name || teacher_name || 'Müəllim';
    const normalizedSlides = Array.isArray(slides) ? slides : [];
    const safeDuration = duration_label || (safeFormat === 'long_video' ? '15:00' : '01:00');

    db.prepare(`
      INSERT INTO EducationalMedia (
        id, teacher_id, teacher_name, title, subject, grade,
        format, content_type, summary, slides_json, video_url, thumbnail_url,
        duration_label, linked_test_id, linked_test_title, linked_share_code,
        likes_count, views_count, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'published', ?, ?)
    `).run(
      id,
      resolvedTeacherId,
      resolvedTeacherName,
      String(title).trim(),
      String(subject).trim(),
      String(grade || 'Ümumi').trim(),
      safeFormat,
      safeContentType,
      String(summary || '').trim(),
      JSON.stringify(normalizedSlides),
      video_url || null,
      thumbnail_url || null,
      safeDuration,
      linked_test_id || null,
      linked_test_title || null,
      linked_share_code || null,
      now,
      now
    );

    const row = db.prepare('SELECT * FROM EducationalMedia WHERE id = ?').get(id);
    res.json({
      success: true,
      item: normalizeEducationalMediaRow(row, resolvedTeacherId),
    });
  } catch (err) {
    console.error('Error creating educational media item:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. POST /api/media-feed/:id/like
mediaFeedRouter.post('/:id/like', (req, res) => {
  try {
    const { id } = req.params;
    const delta = Number(req.body?.delta) < 0 ? -1 : 1;

    const existing = db.prepare('SELECT likes_count FROM EducationalMedia WHERE id = ?').get(id);
    if (!existing) {
      return res.json({ success: true, likes_count: 0 });
    }

    const nextLikes = Math.max(0, Number(existing.likes_count || 0) + delta);
    db.prepare('UPDATE EducationalMedia SET likes_count = ?, updated_at = ? WHERE id = ?').run(
      nextLikes,
      new Date().toISOString(),
      id
    );
    res.json({ success: true, likes_count: nextLikes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. DELETE /api/media-feed/:id
mediaFeedRouter.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM EducationalMedia WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. GET /api/media-feed/teacher-profile?teacher_id=...&teacher_name=...
mediaFeedRouter.get('/teacher-profile', (req, res) => {
  try {
    const teacherId = String(req.query.teacher_id || '').trim();
    const teacherName = String(req.query.teacher_name || '').trim();

    let userRow = null;
    if (teacherId) {
      userRow = db
        .prepare('SELECT id, full_name, email, role, created_at FROM Users WHERE id = ?')
        .get(teacherId);
    }
    if (!userRow && teacherName) {
      userRow = db
        .prepare('SELECT id, full_name, email, role, created_at FROM Users WHERE LOWER(full_name) = LOWER(?)')
        .get(teacherName);
    }

    const resolvedId = userRow?.id || teacherId || '';
    const resolvedName = userRow?.full_name || teacherName || 'Müəllim';

    // Teacher's published tests
    let testRows = [];
    if (resolvedId) {
      testRows = db
        .prepare(`
          SELECT
            t.id, t.title, t.subject, t.grade_group, t.exam_model,
            t.duration_minutes, t.status, t.created_at,
            (SELECT COUNT(*) FROM TestQuestions tq WHERE tq.test_id = t.id) AS question_count,
            (SELECT sl.unique_code FROM ShareLinks sl WHERE sl.test_id = t.id AND sl.is_active = 1 LIMIT 1) AS share_code
          FROM Tests t
          WHERE t.teacher_id = ? AND (t.status = 'published' OR t.status IS NULL)
          ORDER BY t.created_at DESC
          LIMIT 60
        `)
        .all(resolvedId);
    }

    // Teacher's EducationalMedia (Reels & Video Lessons)
    const mediaRows = db
      .prepare(`
        SELECT * FROM EducationalMedia
        WHERE (teacher_id = ? AND ? != '')
           OR (LOWER(teacher_name) = LOWER(?) AND ? != '')
        ORDER BY created_at DESC
        LIMIT 60
      `)
      .all(resolvedId, resolvedId, resolvedName, resolvedName);
    const mediaItems = mediaRows.map((r) => normalizeEducationalMediaRow(r, resolvedId));

    // Teacher's VideoLessons
    let videoLessonItems = [];
    if (resolvedId) {
      const vlRows = db
        .prepare(`
          SELECT v.*, u.full_name AS teacher_name
          FROM VideoLessons v
          LEFT JOIN Users u ON u.id = v.teacher_id
          WHERE v.teacher_id = ?
          ORDER BY COALESCE(v.updated_at, v.created_at) DESC
          LIMIT 40
        `)
        .all(resolvedId);
      videoLessonItems = vlRows.map(normalizeVideoLessonRow);
    }

    // Teacher's Question Explanations / Study Materials
    let materialItems = [];
    if (resolvedId) {
      const qRows = db
        .prepare(`
          SELECT
            q.id AS question_id, q.teacher_id, q.subject, q.topic, q.grade,
            q.question_text, q.options_json, q.correct_answer, q.explanation,
            q.image_url, q.video_url, q.created_at,
            t.id AS test_id, t.title AS test_title, t.grade_group,
            sl.unique_code AS share_code,
            u.full_name AS teacher_name
          FROM Questions q
          LEFT JOIN TestQuestions tq ON tq.question_id = q.id
          LEFT JOIN Tests t ON t.id = tq.test_id
          LEFT JOIN ShareLinks sl ON sl.test_id = t.id AND sl.is_active = 1
          LEFT JOIN Users u ON u.id = COALESCE(t.teacher_id, q.teacher_id)
          WHERE (t.teacher_id = ? OR q.teacher_id = ?)
            AND q.explanation IS NOT NULL AND LENGTH(TRIM(q.explanation)) >= 12
          GROUP BY q.id
          ORDER BY q.created_at DESC
          LIMIT 40
        `)
        .all(resolvedId, resolvedId);
      materialItems = qRows.map(normalizeQuestionExplanationRow);
    }

    const videos = [...mediaItems, ...videoLessonItems];
    const totalLikes = videos.reduce((sum, item) => sum + (Number(item.likes_count) || 0), 0);

    res.json({
      success: true,
      teacher: {
        id: resolvedId || `teacher:${resolvedName.toLowerCase().replace(/\s+/g, '-')}`,
        full_name: resolvedName,
        role: userRow?.role || 'teacher',
        created_at: userRow?.created_at || null,
      },
      stats: {
        tests_count: testRows.length,
        videos_count: videos.length,
        materials_count: materialItems.length,
        total_likes: totalLikes,
      },
      tests: testRows,
      videos,
      materials: materialItems,
    });
  } catch (err) {
    console.error('Error fetching teacher profile:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});
