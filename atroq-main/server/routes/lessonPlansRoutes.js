// server/routes/lessonPlansRoutes.js
// ATROQ Education — Dərs İcmalı Hazırlama Studiyası Backend API & AI Routes

import express from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { aiGateway } from '../ai/aiGateway.js';
import {
  LESSON_PLAN_SYSTEM_PROMPT,
  MATERIAL_TYPES,
  buildCorePrompt,
  buildStagesPromptA,
  buildStagesPromptB,
  buildSectionPrompt,
  buildStandardsPrompt,
  buildMaterialPrompt,
  normalizeCore,
  assemblePayload,
  normalizeSectionResult,
  normalizeStandards,
  normalizeTiming,
  buildTemplatePayload,
} from '../ai/lessonPlanPedagogy.js';

export const lessonPlansRouter = express.Router();

function resolveTeacherId(req) {
  if (req.user?.id) return String(req.user.id);
  const hdr = req.headers['x-teacher-id'];
  if (hdr && typeof hdr === 'string' && hdr.trim()) return hdr.trim();
  const q = req.query?.teacherId;
  if (q && typeof q === 'string' && q.trim()) return q.trim();
  const b = req.body?.teacherId || req.body?.teacher_id;
  if (b && typeof b === 'string' && b.trim()) return b.trim();
  return 'usr-teacher-1';
}

function mapRow(row, includeData = false) {
  if (!row) return null;
  const base = {
    id: row.id,
    teacher_id: row.teacher_id,
    teacher_name: row.teacher_name,
    school_name: row.school_name,
    title: row.title,
    grade: row.grade,
    subject: row.subject,
    topic: row.topic,
    academic_year: row.academic_year,
    lesson_date: row.lesson_date,
    duration_minutes: row.duration_minutes,
    status: row.status,
    is_template: Boolean(row.is_template),
    created_at: row.created_at,
    updated_at: row.updated_at,
    last_opened_at: row.last_opened_at,
  };
  if (includeData) {
    try {
      base.data = JSON.parse(row.data_json || '{}');
    } catch {
      base.data = {};
    }
  }
  return base;
}

// ==========================================
// 1. CRUD — MÜƏLLİMİN ŞƏXSİ İCMAL KİTABXANASI
// ==========================================

/**
 * GET /api/lesson-plans
 * Query: status=draft|ready, isTemplate=1|0, recent=1, search=..., grade=..., subject=..., includeData=1
 */
lessonPlansRouter.get('/', (req, res) => {
  try {
    const teacherId = resolveTeacherId(req);
    const { status, isTemplate, recent, search, grade, subject, includeData } = req.query;

    let sql = 'SELECT * FROM LessonPlans WHERE teacher_id = ?';
    const params = [teacherId];

    if (status === 'draft' || status === 'ready') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (isTemplate === '1' || isTemplate === 'true') {
      sql += ' AND is_template = 1';
    } else if (isTemplate === '0' || isTemplate === 'false') {
      sql += ' AND is_template = 0';
    }
    if (grade && String(grade).trim()) {
      sql += ' AND grade = ?';
      params.push(String(grade).trim());
    }
    if (subject && String(subject).trim()) {
      sql += ' AND subject = ?';
      params.push(String(subject).trim());
    }
    if (search && String(search).trim()) {
      const like = `%${String(search).trim()}%`;
      sql += ' AND (title LIKE ? OR topic LIKE ? OR subject LIKE ? OR grade LIKE ?)';
      params.push(like, like, like, like);
    }

    if (recent === '1' || recent === 'true') {
      sql += ' ORDER BY last_opened_at DESC, updated_at DESC LIMIT 20';
    } else {
      sql += ' ORDER BY updated_at DESC';
    }

    const rows = db.prepare(sql).all(...params);
    const withData = includeData === '1' || includeData === 'true';
    res.json({ success: true, plans: rows.map((r) => mapRow(r, withData)) });
  } catch (err) {
    console.error('[LessonPlans] GET / error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/lesson-plans/:id
 */
lessonPlansRouter.get('/:id', (req, res) => {
  try {
    const teacherId = resolveTeacherId(req);
    const { id } = req.params;
    const row = db
      .prepare('SELECT * FROM LessonPlans WHERE id = ? AND teacher_id = ?')
      .get(id, teacherId);

    if (!row) {
      return res.status(404).json({ success: false, error: 'Dərs icmalı tapılmadı.' });
    }

    const now = new Date().toISOString();
    try {
      db.prepare('UPDATE LessonPlans SET last_opened_at = ? WHERE id = ? AND teacher_id = ?').run(
        now,
        id,
        teacherId
      );
      row.last_opened_at = now;
    } catch {}

    res.json({ success: true, plan: mapRow(row, true) });
  } catch (err) {
    console.error('[LessonPlans] GET /:id error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/lesson-plans
 * Create or update a lesson plan (scoped strictly to teacherId)
 */
lessonPlansRouter.post('/', (req, res) => {
  try {
    const teacherId = resolveTeacherId(req);
    const body = req.body || {};
    const now = new Date().toISOString();

    const id =
      body.id && typeof body.id === 'string' && body.id.trim()
        ? body.id.trim()
        : `lp-${crypto.randomUUID().slice(0, 12)}`;

    const dataObj = body.data && typeof body.data === 'object' ? body.data : {};
    const meta = dataObj.meta || {};
    const title = String(
      body.title ||
        meta.topic ||
        `${meta.subject || 'Dərs'} — ${meta.grade || ''}`.trim() ||
        'Adsız dərs icmalı'
    ).trim();

    const teacherName = String(body.teacher_name ?? meta.teacherName ?? req.user?.full_name ?? '').trim();
    const schoolName = String(body.school_name ?? meta.schoolName ?? req.user?.school ?? '').trim();
    const grade = String(body.grade ?? meta.grade ?? '').trim();
    const subject = String(body.subject ?? meta.subject ?? '').trim();
    const topic = String(body.topic ?? meta.topic ?? '').trim();
    const academicYear = String(body.academic_year ?? meta.academicYear ?? '').trim();
    const lessonDate = String(body.lesson_date ?? meta.lessonDate ?? '').trim();
    const durationMinutes = Math.max(
      10,
      Math.min(180, Number(body.duration_minutes ?? meta.durationMinutes ?? 45) || 45)
    );
    const status = body.status === 'ready' ? 'ready' : 'draft';
    const isTemplate = body.is_template ? 1 : 0;
    const dataJson = JSON.stringify(dataObj);

    const existing = db.prepare('SELECT id, teacher_id, created_at FROM LessonPlans WHERE id = ?').get(id);

    if (existing) {
      if (existing.teacher_id !== teacherId) {
        return res.status(403).json({ success: false, error: 'Bu icmalı dəyişmək icazəniz yoxdur.' });
      }
      db.prepare(`
        UPDATE LessonPlans
        SET teacher_name = ?, school_name = ?, title = ?, grade = ?, subject = ?, topic = ?,
            academic_year = ?, lesson_date = ?, duration_minutes = ?, status = ?, is_template = ?,
            data_json = ?, updated_at = ?, last_opened_at = ?
        WHERE id = ? AND teacher_id = ?
      `).run(
        teacherName,
        schoolName,
        title,
        grade,
        subject,
        topic,
        academicYear,
        lessonDate,
        durationMinutes,
        status,
        isTemplate,
        dataJson,
        now,
        now,
        id,
        teacherId
      );
    } else {
      db.prepare(`
        INSERT INTO LessonPlans (
          id, teacher_id, teacher_name, school_name, title, grade, subject, topic,
          academic_year, lesson_date, duration_minutes, status, is_template,
          data_json, created_at, updated_at, last_opened_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        teacherId,
        teacherName,
        schoolName,
        title,
        grade,
        subject,
        topic,
        academicYear,
        lessonDate,
        durationMinutes,
        status,
        isTemplate,
        dataJson,
        now,
        now,
        now
      );
    }

    const saved = db
      .prepare('SELECT * FROM LessonPlans WHERE id = ? AND teacher_id = ?')
      .get(id, teacherId);

    res.json({ success: true, plan: mapRow(saved, true) });
  } catch (err) {
    console.error('[LessonPlans] POST / error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * PUT /api/lesson-plans/:id
 */
lessonPlansRouter.put('/:id', (req, res) => {
  req.body = { ...(req.body || {}), id: req.params.id };
  // Delegate to the same upsert logic with ownership check
  try {
    const teacherId = resolveTeacherId(req);
    const { id } = req.params;
    const existing = db
      .prepare('SELECT * FROM LessonPlans WHERE id = ? AND teacher_id = ?')
      .get(id, teacherId);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Dərs icmalı tapılmadı.' });
    }

    const body = req.body || {};
    const now = new Date().toISOString();
    const dataObj = body.data && typeof body.data === 'object' ? body.data : JSON.parse(existing.data_json || '{}');
    const meta = dataObj.meta || {};

    const title = String(body.title ?? meta.topic ?? existing.title).trim();
    const teacherName = String(body.teacher_name ?? meta.teacherName ?? existing.teacher_name).trim();
    const schoolName = String(body.school_name ?? meta.schoolName ?? existing.school_name).trim();
    const grade = String(body.grade ?? meta.grade ?? existing.grade).trim();
    const subject = String(body.subject ?? meta.subject ?? existing.subject).trim();
    const topic = String(body.topic ?? meta.topic ?? existing.topic).trim();
    const academicYear = String(body.academic_year ?? meta.academicYear ?? existing.academic_year).trim();
    const lessonDate = String(body.lesson_date ?? meta.lessonDate ?? existing.lesson_date).trim();
    const durationMinutes = Math.max(
      10,
      Math.min(180, Number(body.duration_minutes ?? meta.durationMinutes ?? existing.duration_minutes) || 45)
    );
    const status = body.status ? (body.status === 'ready' ? 'ready' : 'draft') : existing.status;
    const isTemplate = typeof body.is_template === 'boolean' ? (body.is_template ? 1 : 0) : existing.is_template;

    db.prepare(`
      UPDATE LessonPlans
      SET teacher_name = ?, school_name = ?, title = ?, grade = ?, subject = ?, topic = ?,
          academic_year = ?, lesson_date = ?, duration_minutes = ?, status = ?, is_template = ?,
          data_json = ?, updated_at = ?, last_opened_at = ?
      WHERE id = ? AND teacher_id = ?
    `).run(
      teacherName,
      schoolName,
      title,
      grade,
      subject,
      topic,
      academicYear,
      lessonDate,
      durationMinutes,
      status,
      isTemplate,
      JSON.stringify(dataObj),
      now,
      now,
      id,
      teacherId
    );

    const updated = db
      .prepare('SELECT * FROM LessonPlans WHERE id = ? AND teacher_id = ?')
      .get(id, teacherId);

    res.json({ success: true, plan: mapRow(updated, true) });
  } catch (err) {
    console.error('[LessonPlans] PUT /:id error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/lesson-plans/:id/duplicate
 */
lessonPlansRouter.post('/:id/duplicate', (req, res) => {
  try {
    const teacherId = resolveTeacherId(req);
    const { id } = req.params;
    const src = db
      .prepare('SELECT * FROM LessonPlans WHERE id = ? AND teacher_id = ?')
      .get(id, teacherId);
    if (!src) {
      return res.status(404).json({ success: false, error: 'Kopyalanacaq icmal tapılmadı.' });
    }

    const newId = `lp-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const newTitle = `${src.title} (Kopya)`;

    db.prepare(`
      INSERT INTO LessonPlans (
        id, teacher_id, teacher_name, school_name, title, grade, subject, topic,
        academic_year, lesson_date, duration_minutes, status, is_template,
        data_json, created_at, updated_at, last_opened_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 0, ?, ?, ?, ?)
    `).run(
      newId,
      teacherId,
      src.teacher_name,
      src.school_name,
      newTitle,
      src.grade,
      src.subject,
      src.topic,
      src.academic_year,
      src.lesson_date,
      src.duration_minutes,
      src.data_json,
      now,
      now,
      now
    );

    const copy = db
      .prepare('SELECT * FROM LessonPlans WHERE id = ? AND teacher_id = ?')
      .get(newId, teacherId);
    res.json({ success: true, plan: mapRow(copy, true) });
  } catch (err) {
    console.error('[LessonPlans] POST /:id/duplicate error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /api/lesson-plans/:id
 */
lessonPlansRouter.delete('/:id', (req, res) => {
  try {
    const teacherId = resolveTeacherId(req);
    const { id } = req.params;
    const info = db
      .prepare('DELETE FROM LessonPlans WHERE id = ? AND teacher_id = ?')
      .run(id, teacherId);

    if (!info || info.changes === 0) {
      return res.status(404).json({ success: false, error: 'Dərs icmalı tapılmadı.' });
    }
    res.json({ success: true, deletedId: id });
  } catch (err) {
    console.error('[LessonPlans] DELETE /:id error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// 2. AI DƏRS İCMALI GENERATORU (BACKEND-ONLY)
// ==========================================

async function runAiJson(prompt, { temperature = 0.72, maxTokens = 8192, preferredProvider } = {}) {
  const result = await aiGateway.executeWithFailover(
    {
      prompt,
      systemPrompt: LESSON_PLAN_SYSTEM_PROMPT,
      responseFormat: 'json',
      temperature,
      maxTokens,
      timeoutMs: 60000,
    },
    { preferredProvider }
  );
  if (result?.parsedJson && typeof result.parsedJson === 'object') {
    return { parsed: result.parsedJson, provider: result.provider, model: result.model };
  }
  throw new Error('AI cavabı düzgün JSON formatında oxunmadı.');
}

/**
 * POST /api/lesson-plans/ai/generate
 * Generates a full, detailed, methodology-grounded lesson plan via backend AI Gateway.
 * Falls back cleanly to structured methodological template if no AI key is configured.
 */
lessonPlansRouter.post('/ai/generate', async (req, res) => {
  try {
    const { meta = {}, standards = {}, prefs = {}, preferredProvider } = req.body || {};
    if (!meta.topic || !String(meta.topic).trim()) {
      return res.status(400).json({ success: false, error: 'Dərsin mövzusu daxil edilməlidir.' });
    }

    const durationMinutes = Math.max(15, Math.min(180, Number(meta.durationMinutes) || 45));
    const candidates = aiGateway.getCandidateProviders(preferredProvider);

    if (candidates.length === 0) {
      const fallback = buildTemplatePayload({
        meta: { ...meta, durationMinutes },
        standards,
        prefs,
      });
      return res.json({
        success: true,
        usedFallback: true,
        provider: 'template',
        model: 'methodical-template-v1',
        notice:
          'Serverdə aktiv AI provayder açarı konfiqurasiya edilmədiyi üçün metodiki şablon əsasında tam strukturlu qaralama hazırlandı. AI Tənzimləmələrindən açar əlavə etdikdə tam AI generasiyası aktivləşəcək.',
        plan: fallback,
      });
    }

    try {
      // Phase 1: Core pedagogical structure, goals, outcomes, methods, resources, timing
      const coreRes = await runAiJson(
        buildCorePrompt({ meta: { ...meta, durationMinutes }, standards, prefs }),
        { temperature: 0.72, maxTokens: 6144, preferredProvider }
      );
      const core = normalizeCore(coreRes.parsed);
      const timing = normalizeTiming(core.timing, durationMinutes);

      // Phase 2: Detailed 10-stage lesson flow + differentiation in parallel for depth without truncation
      const [partARes, partBRes] = await Promise.all([
        runAiJson(
          buildStagesPromptA({ meta: { ...meta, durationMinutes }, standards, prefs, core, timing }),
          { temperature: 0.72, maxTokens: 8192, preferredProvider }
        ),
        runAiJson(
          buildStagesPromptB({ meta: { ...meta, durationMinutes }, standards, prefs, core, timing }),
          { temperature: 0.72, maxTokens: 8192, preferredProvider }
        ),
      ]);

      const assembled = assemblePayload({
        core,
        stagesA: partARes.parsed,
        stagesB: partBRes.parsed,
        durationMinutes,
      });

      return res.json({
        success: true,
        usedFallback: false,
        provider: coreRes.provider,
        model: coreRes.model,
        plan: assembled,
      });
    } catch (aiErr) {
      console.warn('[LessonPlans] AI generate failed, returning template fallback:', aiErr.message);
      const fallback = buildTemplatePayload({
        meta: { ...meta, durationMinutes },
        standards,
        prefs,
      });
      return res.json({
        success: true,
        usedFallback: true,
        provider: 'template',
        model: 'methodical-template-v1',
        notice: `AI provayderi ilə bağlantı alınmadı (${aiErr.message}). Metodiki şablon qaralaması yaradıldı.`,
        plan: fallback,
      });
    }
  } catch (err) {
    console.error('[LessonPlans] POST /ai/generate error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/lesson-plans/ai/section
 * Regenerate, expand, or shorten a single section without rebuilding the whole plan
 */
lessonPlansRouter.post('/ai/section', async (req, res) => {
  try {
    const { context = {}, section = {}, action = 'regenerate', instruction = '', preferredProvider } = req.body || {};
    if (!section.title) {
      return res.status(400).json({ success: false, error: 'Bölmə məlumatı göndərilməyib.' });
    }

    const candidates = aiGateway.getCandidateProviders(preferredProvider);
    if (candidates.length === 0) {
      // Deterministic local transformation fallback when no AI provider key is set
      const topic = context.meta?.topic || 'mövzu';
      const baseContent = String(section.content || '').trim();
      let nextContent = baseContent;
      if (action === 'expand') {
        nextContent = `${baseContent}\n\n- Əlavə metodiki qeyd: "${topic}" mövzusu üzrə şagirdlərdən konkret nümunələr gətirmələri və cavablarını əsaslandırmaları istənilir.\n- Yoxlama sualı: Bu mərhələdə öyrənilən əsas qayda hansı praktik situasiyada tətbiq oluna bilər?`.trim();
      } else if (action === 'shorten') {
        const lines = baseContent.split('\n').filter((l) => l.trim());
        nextContent = lines.slice(0, Math.max(2, Math.ceil(lines.length / 2))).join('\n');
      } else {
        nextContent = `- "${topic}" mövzusu üzrə "${section.title}" mərhələsinin yenilənmiş variantı.\n- Müəllim şagirdlərə problemli sual ünvanlayır və cavabları lövhədə sistemləşdirir.\n- Şagirdlər cütlərlə işləyərək qısa nəticə çıxarırlar.`;
      }
      return res.json({
        success: true,
        usedFallback: true,
        notice: 'Aktiv AI açarı olmadığı üçün bölmə lokal metodiki qayda ilə yeniləndi.',
        result: {
          content: nextContent,
          ...(section.kind === 'stage'
            ? {
                teacher: section.teacher || 'Mərhələni istiqamətləndirir, suallar verir və müşahidə aparır.',
                student: section.student || 'Tapşırığı yerinə yetirir, fikirlərini əsaslandırırlar.',
              }
            : {}),
        },
      });
    }

    const aiRes = await runAiJson(
      buildSectionPrompt({ context, section, action, instruction }),
      { temperature: action === 'shorten' ? 0.45 : 0.78, maxTokens: 4096, preferredProvider }
    );
    res.json({
      success: true,
      usedFallback: false,
      provider: aiRes.provider,
      model: aiRes.model,
      result: normalizeSectionResult(aiRes.parsed, section.kind),
    });
  } catch (err) {
    console.error('[LessonPlans] POST /ai/section error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/lesson-plans/ai/standards
 * Suggests standards & learning outcomes via AI. Always marked as NON-OFFICIAL suggestion!
 */
lessonPlansRouter.post('/ai/standards', async (req, res) => {
  try {
    const { meta = {}, preferredProvider } = req.body || {};
    if (!meta.topic || !String(meta.topic).trim()) {
      return res.status(400).json({ success: false, error: 'Standart təklifi üçün mövzu daxil edilməlidir.' });
    }

    const disclaimer =
      'Diqqət: Bu standartlar süni intellekt / metodiki təklifdir və rəsmi təsdiqlənmiş dövlət kurikulum sənədi deyil. İstifadədən əvvəl rəsmi fənn kurikulumu ilə tutuşdurun.';

    const candidates = aiGateway.getCandidateProviders(preferredProvider);
    if (candidates.length === 0) {
      const topic = meta.topic;
      const subject = meta.subject || 'Fənn';
      return res.json({
        success: true,
        usedFallback: true,
        isOfficial: false,
        disclaimer,
        suggestion: {
          contentStandard: `${subject} fənni üzrə "${topic}" mövzusuna uyğun əsas məzmun xətti (rəsmi kodu fənn kurikulumundan dəqiqləşdirin)`,
          subStandard: `"${topic}" anlayışlarını izah edir, nümunələr gətirir və praktik tapşırıqlarda tətbiq edir`,
          learningObjective: `Şagirdlərdə "${topic}" mövzusu üzrə elmi-praktik bilik və tətbiq bacarıqları formalaşdırmaq`,
          learningOutcomes: `- "${topic}" mövzusunun əsas anlayışlarını izah edir\n- Mövzu üzrə sadə və orta səviyyəli tapşırıqları yerinə yetirir\n- Öyrəndiklərini real situasiyalarda tətbiq edir`,
          keyCompetencies: '- Tənqidi düşüncə\n- Problem həlletmə\n- Ünsiyyət və əməkdaşlıq\n- Məlumat savadlılığı',
          interdisciplinary: 'Azərbaycan dili (fikri aydın ifadə etmə), İnformatika (məlumatların sistemləşdirilməsi)',
          skills: '- Təhlil və müqayisə\n- Məntiqi nəticə çıxarma\n- Komanda işi\n- Özünüqiymətləndirmə',
          note: disclaimer,
        },
      });
    }

    const aiRes = await runAiJson(buildStandardsPrompt({ meta }), {
      temperature: 0.55,
      maxTokens: 3072,
      preferredProvider,
    });
    res.json({
      success: true,
      usedFallback: false,
      isOfficial: false,
      disclaimer,
      provider: aiRes.provider,
      model: aiRes.model,
      suggestion: normalizeStandards(aiRes.parsed),
    });
  } catch (err) {
    console.error('[LessonPlans] POST /ai/standards error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/lesson-plans/ai/material
 * Generates supplementary teacher materials (worksheets, group tasks, QA cards, rubrics, etc.)
 */
lessonPlansRouter.post('/ai/material', async (req, res) => {
  try {
    const { context = {}, type = 'worksheet', instruction = '', preferredProvider } = req.body || {};
    const label = MATERIAL_TYPES[type] || 'Əlavə material';
    const topic = context.meta?.topic || 'Dərs mövzusu';
    const grade = context.meta?.grade || '';

    const candidates = aiGateway.getCandidateProviders(preferredProvider);
    if (candidates.length === 0) {
      const contentByType = {
        worksheet: `Təlimat: Aşağıdakı tapşırıqları diqqətlə oxuyun və dəftərdə yerinə yetirin.\n\n1. "${topic}" mövzusunun əsas anlayışlarını öz sözlərinizlə qısa şəkildə yazın.\n2. Mövzuya aid 2 real həyat nümunəsi göstərin və əlaqəsini izah edin.\n3. Doğru / Yanlış tapşırığı: müəllimin lövhədə verdiyi 3 ifadəni qiymətləndirin və əsaslandırın.\n4. Praktik məsələ: mövzunun əsas qaydasını tətbiq edərək verilmiş situasiyanı həll edin.`,
        group_task: `1-ci qrup: "${topic}" mövzusunun əsas anlayışlarını klaster şəklində təqdim edin.\n2-ci qrup: Mövzuya aid praktik nümunə hazırlayıb izah edin.\n3-cü qrup: Mövzu ilə bağlı 3 düşündürücü sual və cavab açarı tərtib edin.\n4-cü qrup: Öyrənilən biliklərin gündəlik həyatda tətbiq sahələrini siyahılaşdırın.`,
        individual_task: `Fərdi iş vərəqi (${grade}):\n1. Mövzunun əsas terminlərini izah edin.\n2. Verilmiş nümunədə buraxılmış səhvi tapın və düzəldin.\n3. Qısa ümumiləşdirmə (3-4 cümlə) yazın.`,
        qa_cards: `Kart 1 — Sual: "${topic}" mövzusunun əsas mahiyyəti nədir? | Cavab: Əsas anlayışların qısa izahı.\nKart 2 — Sual: Bu mövzu əvvəlki dərslərlə necə əlaqələnir? | Cavab: Əlaqəli anlayışlar göstərilir.\nKart 3 — Sual: Gündəlik həyatda harada rast gəlinir? | Cavab: Konkret nümunə.\nKart 4 — Sual: Ən çox buraxılan səhv hansıdır? | Cavab: Tipik səhvin izahı.`,
        assessment_table: `Meyar 1: Mövzunun əsas anlayışlarını izah etmə (I–IV səviyyə)\nMeyar 2: Tapşırıqları düzgün yerinə yetirmə (I–IV səviyyə)\nMeyar 3: Qrup işində əməkdaşlıq və təqdimat (I–IV səviyyə)\nMeyar 4: Yeni situasiyada tətbiqetmə (I–IV səviyyə)`,
        images: `- Motivasiya şəkli: "${topic}" mövzusunu əks etdirən real həyat situasiyası (dərslikdən və ya açıq mənbədən).\n- İzah sxemi: Əsas anlayışların əlaqəsini göstərən struktur diaqram.\n- Müqayisə təsviri: İki nümunənin fərqini göstərən vizual kart.`,
        presentation_plan: `Slayd 1: Başlıq — ${topic} (${grade})\nSlayd 2: Motivasiya situasiyası və problemli sual\nSlayd 3: Tədqiqat sualı\nSlayd 4-5: Əsas anlayışlar və vizual sxem\nSlayd 6: Qrup tapşırıqları\nSlayd 7: Ümumiləşdirmə və əsas nəticələr\nSlayd 8: Refleksiya və ev tapşırığı`,
        homework_sheet: `Səviyyə A (Asan): Dərslikdə "${topic}" mövzusunu oxuyub əsas anlayışları qeyd edin.\nSəviyyə B (Orta): Mövzu üzrə 2 praktik çalışmanı yerinə yetirin.\nSəviyyə C (Çətin): Mövzunun real həyatda tətbiqinə dair 1 səhifəlik mini-tədqiqat hazırlayın.`,
        extra_explanations: `Müəllim üçün əlavə metodiki izah:\n- Çətin qavranılan anlayışları əyani nümunələrlə izah edin.\n- Şagirdlərin tipik səhvlərini əvvəlcədən qeyd edib müzakirə mərhələsində aydınlaşdırın.\n- Vaxt qalarsa, yaradıcı tətbiqetmə hissəsini genişləndirin.`,
      };
      return res.json({
        success: true,
        usedFallback: true,
        notice: 'Aktiv AI açarı olmadığı üçün hazır şablon material yaradıldı.',
        material: {
          type,
          title: `${label} — ${topic}`,
          content: contentByType[type] || contentByType.worksheet,
        },
      });
    }

    const aiRes = await runAiJson(buildMaterialPrompt({ context, type, instruction }), {
      temperature: 0.72,
      maxTokens: 4096,
      preferredProvider,
    });
    res.json({
      success: true,
      usedFallback: false,
      provider: aiRes.provider,
      model: aiRes.model,
      material: {
        type,
        title: String(aiRes.parsed?.title || `${label} — ${topic}`).trim(),
        content: String(aiRes.parsed?.content || '').trim(),
      },
    });
  } catch (err) {
    console.error('[LessonPlans] POST /ai/material error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});
