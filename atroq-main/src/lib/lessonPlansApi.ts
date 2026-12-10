// src/lib/lessonPlansApi.ts
// ATROQ Education — Dərs İcmalı Backend API Client (with localStorage fallback)

import { api } from './api';
import type {
  LessonPlanData,
  LessonPlanMeta,
  LessonPlanRecord,
  LessonPlanStandards,
  LessonPlanStatus,
  MaterialTypeKey,
} from '../types/lessonPlan';

const API_BASE = ((import.meta as any).env?.VITE_API_BASE || '/api') + '/lesson-plans';
const LS_CACHE_KEY = 'atroq_lesson_plans_v1';

function buildHeaders(teacherId: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'X-Teacher-Id': teacherId,
    ...api.getAuthHeaders(),
  };
}

function loadLocalPlans(teacherId: string): LessonPlanRecord[] {
  try {
    const raw = localStorage.getItem(`${LS_CACHE_KEY}_${teacherId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalPlans(teacherId: string, plans: LessonPlanRecord[]) {
  try {
    localStorage.setItem(`${LS_CACHE_KEY}_${teacherId}`, JSON.stringify(plans));
  } catch {}
}

function upsertLocalPlan(teacherId: string, plan: LessonPlanRecord) {
  const list = loadLocalPlans(teacherId).filter((p) => p.id !== plan.id);
  saveLocalPlans(teacherId, [plan, ...list]);
}

export const lessonPlansApi = {
  async list(
    teacherId: string,
    params?: {
      status?: LessonPlanStatus;
      isTemplate?: boolean;
      recent?: boolean;
      search?: string;
      grade?: string;
      subject?: string;
    }
  ): Promise<LessonPlanRecord[]> {
    const q = new URLSearchParams();
    q.set('teacherId', teacherId);
    if (params?.status) q.set('status', params.status);
    if (typeof params?.isTemplate === 'boolean') q.set('isTemplate', params.isTemplate ? '1' : '0');
    if (params?.recent) q.set('recent', '1');
    if (params?.search) q.set('search', params.search);
    if (params?.grade) q.set('grade', params.grade);
    if (params?.subject) q.set('subject', params.subject);

    try {
      const res = await fetch(`${API_BASE}?${q.toString()}`, {
        headers: buildHeaders(teacherId),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const plans: LessonPlanRecord[] = Array.isArray(json.plans) ? json.plans : [];
      return plans;
    } catch {
      let local = loadLocalPlans(teacherId);
      if (params?.status) local = local.filter((p) => p.status === params.status);
      if (typeof params?.isTemplate === 'boolean') local = local.filter((p) => p.is_template === params.isTemplate);
      if (params?.search) {
        const s = params.search.toLowerCase();
        local = local.filter(
          (p) =>
            p.title.toLowerCase().includes(s) ||
            p.topic.toLowerCase().includes(s) ||
            p.subject.toLowerCase().includes(s) ||
            p.grade.toLowerCase().includes(s)
        );
      }
      return local;
    }
  },

  async getById(teacherId: string, id: string): Promise<LessonPlanRecord | null> {
    try {
      const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}?teacherId=${encodeURIComponent(teacherId)}`, {
        headers: buildHeaders(teacherId),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.plan) {
        upsertLocalPlan(teacherId, json.plan);
        return json.plan;
      }
      return null;
    } catch {
      return loadLocalPlans(teacherId).find((p) => p.id === id) || null;
    }
  },

  async save(
    teacherId: string,
    payload: {
      id?: string;
      title?: string;
      status: LessonPlanStatus;
      is_template?: boolean;
      data: LessonPlanData;
    }
  ): Promise<LessonPlanRecord> {
    const now = new Date().toISOString();
    const meta = payload.data.meta;
    const body = {
      id: payload.id,
      teacherId,
      title: payload.title || meta.topic || `${meta.subject} — ${meta.grade}`,
      teacher_name: meta.teacherName,
      school_name: meta.schoolName,
      grade: meta.grade,
      subject: meta.subject,
      topic: meta.topic,
      academic_year: meta.academicYear,
      lesson_date: meta.lessonDate,
      duration_minutes: meta.durationMinutes,
      status: payload.status,
      is_template: Boolean(payload.is_template),
      data: payload.data,
    };

    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: buildHeaders(teacherId),
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'İcmal saxlanıla bilmədi.');
      }
      upsertLocalPlan(teacherId, json.plan);
      return json.plan;
    } catch {
      const fallbackRecord: LessonPlanRecord = {
        id: payload.id || `lp-local-${Date.now()}`,
        teacher_id: teacherId,
        teacher_name: meta.teacherName,
        school_name: meta.schoolName,
        title: body.title,
        grade: meta.grade,
        subject: meta.subject,
        topic: meta.topic,
        academic_year: meta.academicYear,
        lesson_date: meta.lessonDate,
        duration_minutes: meta.durationMinutes,
        status: payload.status,
        is_template: Boolean(payload.is_template),
        data: payload.data,
        created_at: now,
        updated_at: now,
        last_opened_at: now,
      };
      upsertLocalPlan(teacherId, fallbackRecord);
      return fallbackRecord;
    }
  },

  async duplicate(teacherId: string, id: string): Promise<LessonPlanRecord> {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
      headers: buildHeaders(teacherId),
      body: JSON.stringify({ teacherId }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'İcmal kopyalana bilmədi.');
    }
    upsertLocalPlan(teacherId, json.plan);
    return json.plan;
  },

  async remove(teacherId: string, id: string): Promise<void> {
    try {
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(id)}?teacherId=${encodeURIComponent(teacherId)}`,
        {
          method: 'DELETE',
          headers: buildHeaders(teacherId),
        }
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || 'İcmal silinə bilmədi.');
      }
    } finally {
      const remaining = loadLocalPlans(teacherId).filter((p) => p.id !== id);
      saveLocalPlans(teacherId, remaining);
    }
  },

  // AI Endpoints (all executed on backend)
  async generateFullPlan(
    teacherId: string,
    params: {
      meta: LessonPlanMeta;
      standards: LessonPlanStandards;
      prefs?: { methods?: string[]; resources?: string[]; extraInstruction?: string };
      preferredProvider?: string;
    }
  ): Promise<{
    success: boolean;
    usedFallback: boolean;
    provider?: string;
    model?: string;
    notice?: string;
    plan: any;
  }> {
    const res = await fetch(`${API_BASE}/ai/generate`, {
      method: 'POST',
      headers: buildHeaders(teacherId),
      body: JSON.stringify(params),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'AI icmal generasiyasında xəta baş verdi.');
    }
    return json;
  },

  async transformSection(
    teacherId: string,
    params: {
      context: { meta: LessonPlanMeta; standards: LessonPlanStandards; researchQuestion?: string; concept?: string };
      section: {
        title: string;
        kind: 'text' | 'fields' | 'tags' | 'stage' | 'levels';
        minutes?: number;
        content?: string;
        teacher?: string;
        student?: string;
        items?: Array<{ label: string; text: string }>;
        tags?: string[];
        levels?: { support: string; core: string; advanced: string };
        rubric?: Array<{ criterion: string; levels: string[] }>;
      };
      action: 'regenerate' | 'expand' | 'shorten';
      instruction?: string;
      preferredProvider?: string;
    }
  ): Promise<{ success: boolean; usedFallback?: boolean; notice?: string; result: any }> {
    const res = await fetch(`${API_BASE}/ai/section`, {
      method: 'POST',
      headers: buildHeaders(teacherId),
      body: JSON.stringify(params),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Bölmə yenilənə bilmədi.');
    }
    return json;
  },

  async suggestStandards(
    teacherId: string,
    meta: LessonPlanMeta,
    preferredProvider?: string
  ): Promise<{
    success: boolean;
    usedFallback?: boolean;
    isOfficial: false;
    disclaimer: string;
    suggestion: {
      contentStandard: string;
      subStandard: string;
      learningObjective: string;
      learningOutcomes: string;
      keyCompetencies: string;
      interdisciplinary: string;
      skills: string;
      note: string;
    };
  }> {
    const res = await fetch(`${API_BASE}/ai/standards`, {
      method: 'POST',
      headers: buildHeaders(teacherId),
      body: JSON.stringify({ meta, preferredProvider }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Standart təklifi alına bilmədi.');
    }
    return json;
  },

  async generateMaterial(
    teacherId: string,
    params: {
      context: { meta: LessonPlanMeta; standards: LessonPlanStandards; researchQuestion?: string };
      type: MaterialTypeKey;
      instruction?: string;
      preferredProvider?: string;
    }
  ): Promise<{
    success: boolean;
    usedFallback?: boolean;
    notice?: string;
    material: { type: MaterialTypeKey; title: string; content: string };
  }> {
    const res = await fetch(`${API_BASE}/ai/material`, {
      method: 'POST',
      headers: buildHeaders(teacherId),
      body: JSON.stringify(params),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Əlavə material yaradıla bilmədi.');
    }
    return json;
  },
};
