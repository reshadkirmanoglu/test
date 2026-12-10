// src/lib/supabase.ts
// Official Supabase client for ATROQ EDUNEX (Auth + Postgres Data API)
import { createClient } from '@supabase/supabase-js';
import type { User, Test } from '../types';

const DEFAULT_SUPABASE_URL = 'https://csgqtfxpkrrgbtvznztp.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ktqZw-8mSGO_wXGWAiTbbg_cuAzW0GA';

export const SUPABASE_URL: string =
  (import.meta as any).env?.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;

export const SUPABASE_PUBLISHABLE_KEY: string =
  (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY || DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export async function mapSupabaseUserToAppUser(sbUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, any>;
}): Promise<User> {
  let profileRole: 'teacher' | 'student' | 'admin' = 'teacher';
  let fullName =
    sbUser.user_metadata?.full_name ||
    (sbUser.email ? sbUser.email.split('@')[0] : 'İstifadəçi');
  let school = sbUser.user_metadata?.school || '';
  let isPro = true;

  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, role, school, is_pro')
      .eq('id', sbUser.id)
      .maybeSingle();

    if (profile) {
      if (profile.role === 'teacher' || profile.role === 'student' || profile.role === 'admin') {
        profileRole = profile.role;
      }
      if (profile.full_name) fullName = profile.full_name;
      if (profile.school) school = profile.school;
      isPro = Boolean(profile.is_pro);
    }
  } catch {
    // Profile table optional fallback
  }

  return {
    id: sbUser.id,
    email: sbUser.email || '',
    full_name: fullName,
    role: profileRole,
    school,
    status: 'active',
    is_pro: isPro,
    pro_expires_at: null,
  };
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<{ token: string; user: User }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error || !data.user || !data.session) {
    throw new Error(error?.message || 'Supabase girişi zamanı xəta baş verdi');
  }
  const appUser = await mapSupabaseUserToAppUser(data.user);
  return { token: data.session.access_token, user: appUser };
}

export async function signUpWithSupabase(params: {
  email: string;
  password: string;
  full_name: string;
  role?: 'teacher' | 'student';
  school?: string;
}): Promise<{ message: string; status: string; id?: string }> {
  const safeRole = params.role === 'student' ? 'student' : 'teacher';
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.full_name.trim(),
        role: safeRole,
        school: params.school || '',
      },
    },
  });
  if (error) {
    throw new Error(error.message || 'Qeydiyyat zamanı xəta baş verdi');
  }
  return {
    message: 'Qeydiyyat uğurla tamamlandı',
    status: 'active',
    id: data.user?.id,
  };
}

export async function fetchSupabaseTests(): Promise<Test[]> {
  const { data, error } = await supabase
    .from('tests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error || !Array.isArray(data)) return [];

  return data.map((row: any) => {
    const questions = Array.isArray(row.questions_json) ? row.questions_json : [];
    return {
      id: row.id,
      teacher_id: row.teacher_id || 'usr-teacher-1',
      teacher_name: row.teacher_name || 'Nərmin Məmmədova',
      title: row.title,
      subject: row.subject || 'Riyaziyyat',
      grade_group: row.grade_group || '9-cu sinif',
      exam_model: row.exam_model || 'Buraxılış imtahanı',
      duration_minutes: row.duration_minutes || 45,
      share_code: row.share_code || row.id,
      is_published: Boolean(row.is_published),
      is_paid: Boolean(row.is_paid),
      total_questions: questions.length,
      questions,
      completed_attempts: 0,
      created_at: row.created_at,
      ...(row.meta_json || {}),
    } as Test;
  });
}

export async function upsertSupabaseTest(test: Partial<Test> & { id: string }): Promise<void> {
  const { data: sessionData } = await supabase.auth.getSession();
  const authUid = sessionData?.session?.user?.id || null;

  await supabase.from('tests').upsert(
    {
      id: test.id,
      teacher_id: authUid,
      teacher_name: (test as any).teacher_name || 'Nərmin Məmmədova',
      title: test.title || 'Adsız test',
      subject: test.subject || 'Riyaziyyat',
      grade_group: (test as any).grade_group || '9-cu sinif',
      exam_model: (test as any).exam_model || 'Buraxılış imtahanı',
      duration_minutes: test.duration_minutes || 45,
      share_code: test.share_code || test.id,
      is_published: test.is_published ?? true,
      is_paid: Boolean((test as any).is_paid),
      questions_json: Array.isArray(test.questions) ? test.questions : [],
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
}
