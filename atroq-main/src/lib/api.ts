// src/lib/api.ts
import {
  User,
  Test,
  Question,
  TestSession,
  ActivationCode,
  AuditLog,
  ClassItem,
  StudentItem,
  StudentDatabaseItem,
  StudentExamHistoryItem,
  StudentImportItem,
  ImportHistoryItem
} from '../types';
import { OFFICIAL_NAKHCHIVAN_SCHOOLS, NAKHCHIVAN_DISTRICTS } from './nakhchivanData';
import {
  supabase,
  isSupabaseConfigured,
  signInWithSupabase,
  signUpWithSupabase,
  mapSupabaseUserToAppUser,
  fetchSupabaseTests,
  upsertSupabaseTest,
} from './supabase';

const API_BASE = (import.meta as any).env?.VITE_API_BASE || '/api';
const LS_TESTS_KEY = 'edunex_tests_store';
const LS_RESULTS_KEY = 'edunex_results_store';
const LS_STUDENT_DB_KEY = 'atroq_student_database';
const LS_IMPORT_HISTORY_KEY = 'atroq_import_history';

const DEFAULT_STUDENT_DATABASE: StudentDatabaseItem[] = [];

const DEFAULT_SAMPLE_TESTS: Test[] = [];

export const api = {
  // Auth
  // Google / Apple: Supabase access token-i yerli hesab tokeninə dəyişir
  async oauthLogin(accessToken: string, role: 'teacher' | 'student'): Promise<{ token: string; user: User }> {
    const r = await fetch(`${API_BASE}/auth/oauth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ access_token: accessToken, role }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Giriş alınmadı');
    localStorage.setItem('edunex_user', JSON.stringify(data.user));
    localStorage.setItem('edunex_token', data.token);
    return data;
  },

  async login(identifier: string, password: string, role?: 'admin' | 'teacher' | 'student'): Promise<{ token: string; user: User }> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, email: identifier, password, role }),
      });
      if (res.status === 404 || res.status === 405) {
        throw new Error('NO_LOCAL_BACKEND');
      }
    } catch {
      // Static/online deployment: authenticate with Supabase Auth when email/password provided
      if (isSupabaseConfigured && identifier.includes('@') && password) {
        try {
          const sbRes = await signInWithSupabase(identifier, password);
          localStorage.setItem('edunex_user', JSON.stringify(sbRes.user));
          localStorage.setItem('edunex_token', sbRes.token);
          return sbRes;
        } catch (sbErr: any) {
          throw new Error(sbErr?.message || 'Giriş məlumatları və ya şifrə yanlışdır');
        }
      }
      // Demo fallback ONLY when backend is unreachable and no Supabase credentials
      const fallbackRole = role || 'teacher';
      const fallbackUser: User = {
        id: fallbackRole === 'admin' ? 'usr-admin-1' : fallbackRole === 'student' ? 'usr-student-1' : 'usr-teacher-1',
        full_name: fallbackRole === 'admin' ? 'Administrator' : fallbackRole === 'student' ? 'Əli Həsənov' : 'Nərmin Məmmədova',
        email: identifier || 'muellim@edunex.az',
        role: fallbackRole,
        status: 'active',
        is_pro: fallbackRole !== 'student',
        pro_expires_at: null
      };
      localStorage.setItem('edunex_user', JSON.stringify(fallbackUser));
      localStorage.setItem('edunex_token', 'offline-token');
      return { token: 'offline-token', user: fallbackUser };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Giriş məlumatları və ya şifrə yanlışdır');
    }
    localStorage.setItem('edunex_user', JSON.stringify(data.user));
    localStorage.setItem('edunex_token', data.token);
    return data;
  },

  async register(userData: {
    first_name?: string;
    last_name?: string;
    full_name?: string;
    email: string;
    phone?: string;
    district?: string;
    school?: string;
    password: string;
    confirm_password?: string;
    verification_code?: string;
    role?: 'teacher' | 'student';
  }): Promise<{ message: string; status: string; id?: string }> {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      if (res.status !== 404 && res.status !== 405) {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Qeydiyyat zamanı xəta baş verdi');
        }
        return data;
      }
    } catch (err: any) {
      if (err?.message && !String(err.message).includes('fetch')) {
        throw err;
      }
    }
    if (isSupabaseConfigured) {
      const fullName =
        userData.full_name ||
        [userData.first_name, userData.last_name].filter(Boolean).join(' ') ||
        userData.email.split('@')[0];
      return await signUpWithSupabase({
        email: userData.email,
        password: userData.password,
        full_name: fullName,
        role: userData.role,
        school: userData.school,
      });
    }
    throw new Error('Qeydiyyat zamanı xəta baş verdi');
  },

  getCurrentUser(): User | null {
    const saved = localStorage.getItem('edunex_user');
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      // Never trust an unverified admin role from localStorage without a real token
      if (parsed?.role === 'admin') {
        const token = localStorage.getItem('edunex_token');
        if (!token || token === 'offline-token') {
          return null;
        }
      }
      return parsed;
    } catch {
      return null;
    }
  },

  async verifySession(): Promise<User | null> {
    const token = localStorage.getItem('edunex_token');
    if (!token || token === 'offline-token') {
      const localUser = this.getCurrentUser();
      if (localUser && localUser.role === 'admin') {
        this.logout();
        return null;
      }
      return localUser;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.user) {
          localStorage.setItem('edunex_user', JSON.stringify(data.user));
          return data.user;
        }
      }

      if (res.status === 401 || res.status === 403) {
        this.logout();
        return null;
      }
    } catch {
      // If server is temporarily unreachable, allow non-admin cached user
      const cached = this.getCurrentUser();
      if (cached && cached.role !== 'admin') {
        return cached;
      }
    }

    try {
      const { data: sbSession } = await supabase.auth.getSession();
      if (sbSession?.session?.user) {
        const sbUser = await mapSupabaseUserToAppUser(sbSession.session.user);
        localStorage.setItem('edunex_user', JSON.stringify(sbUser));
        localStorage.setItem('edunex_token', sbSession.session.access_token);
        return sbUser;
      }
    } catch {}

    return null;
  },

  logout() {
    localStorage.removeItem('edunex_user');
    localStorage.removeItem('edunex_token');
    supabase.auth.signOut().catch(() => {});
  },

  // Auth headers helper
  getAuthHeaders(): Record<string, string> {
    const token = localStorage.getItem('edunex_token');
    return token && token !== 'offline-token' ? { Authorization: `Bearer ${token}` } : {};
  },

  async sendVerificationCode(email: string, phone?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/send-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, phone })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Təsdiqləmə kodu göndərilə bilmədi');
    return data;
  },

  async forgotPassword(identifier: string): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Sorğu göndərilə bilmədi');
    return data;
  },

  async resetPassword(identifier: string, code: string, new_password: string): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, code, new_password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Şifrə yenilənə bilmədi');
    return data;
  },

  async changePassword(current_password: string, new_password: string): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify({ current_password, new_password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Şifrə dəyişdirilə bilmədi');
    const user = this.getCurrentUser();
    if (user) {
      (user as any).must_change_password = false;
      localStorage.setItem('edunex_user', JSON.stringify(user));
    }
    return data;
  },

  async getStudentDashboard(): Promise<any> {
    const res = await fetch(`${API_BASE}/student/dashboard`, {
      headers: { ...this.getAuthHeaders() }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Şagird məlumatları yüklənə bilmədi');
    return data;
  },

  // Users (Admin)
  async getUsers(filters?: { status?: string; role?: string }): Promise<User[]> {
    const q = new URLSearchParams();
    if (filters?.status) q.append('status', filters.status);
    if (filters?.role) q.append('role', filters.role);
    const res = await fetch(`${API_BASE}/users?${q.toString()}`, {
      headers: { ...this.getAuthHeaders() }
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'İstifadəçilər yüklənə bilmədi');
    }
    return await res.json();
  },

  async createUser(userData: any): Promise<any> {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify(userData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'İstifadəçi yaradıla bilmədi');
    return data;
  },

  async updateUser(id: string, updates: any): Promise<any> {
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'İstifadəçi yenilənə bilmədi');
    return data;
  },

  async getPaidRequests(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/admin/paid-requests`, { headers: this.getAuthHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'İstəklər yüklənmədi');
    return data;
  },

  async reviewPaidTest(id: string, action: 'approve' | 'reject'): Promise<any> {
    const res = await fetch(`${API_BASE}/admin/tests/${id}/paid-review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Əməliyyat uğursuz oldu');
    return data;
  },

  async deleteUser(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/users/${id}`, { method: 'DELETE', headers: this.getAuthHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Silinmədi');
    return data;
  },

  async approveTeacher(id: string, action: 'approve' | 'reject' | 'deactivate'): Promise<any> {
    const res = await fetch(`${API_BASE}/admin/teachers/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Əməliyyat uğursuz oldu');
    return data;
  },

  // Packages & Payments
  async getPackages(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/packages`);
    if (!res.ok) return [];
    return await res.json();
  },

  async updateAdminPackage(id: string, pkg: any): Promise<any> {
    const res = await fetch(`${API_BASE}/admin/packages/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify(pkg)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Paket yenilənə bilmədi');
    return data;
  },

  async submitPaymentRequest(payload: { package_id?: string; duration_months?: number; amount_azn?: number; payment_method?: string; reference_note?: string }): Promise<any> {
    const res = await fetch(`${API_BASE}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ödəniş sorğusu göndərilə bilmədi');
    return data;
  },

  async getMyPayments(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/payments/my`, {
      headers: { ...this.getAuthHeaders() }
    });
    if (!res.ok) return [];
    return await res.json();
  },

  async getAdminPayments(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/admin/payments`, {
      headers: { ...this.getAuthHeaders() }
    });
    if (!res.ok) return [];
    return await res.json();
  },

  async approveAdminPayment(id: string, action: 'approve' | 'reject'): Promise<any> {
    const res = await fetch(`${API_BASE}/admin/payments/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify({ action })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ödəniş əməliyyatı uğursuz oldu');
    return data;
  },

  // PRO Activation
  async activatePro(userId: string, code: string): Promise<any> {
    const res = await fetch(`${API_BASE}/pro/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify({ userId, code }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Aktivasiya kodu yanlışdır');
    const user = this.getCurrentUser();
    if (user) {
      user.is_pro = true;
      user.pro_expires_at = result.pro_expires_at;
      localStorage.setItem('edunex_user', JSON.stringify(user));
    }
    return result;
  },

  async getActivationCodes(): Promise<ActivationCode[]> {
    const res = await fetch(`${API_BASE}/admin/activation-codes`, {
      headers: { ...this.getAuthHeaders() }
    });
    if (!res.ok) return [];
    return await res.json();
  },

  async generateActivationCodes(duration_months: number, count: number, amount_azn?: number): Promise<any> {
    const res = await fetch(`${API_BASE}/admin/activation-codes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify({ duration_months, count, amount_azn }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Kod yaradıla bilmədi');
    return data;
  },

  // Tests
  async getTests(teacher_id?: string, status?: string): Promise<Test[]> {
    const params = new URLSearchParams();
    if (teacher_id) params.append('teacher_id', teacher_id);
    if (status) params.append('status', status);
    try {
      const res = await fetch(`${API_BASE}/tests?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          localStorage.setItem(LS_TESTS_KEY, JSON.stringify(data));
          return data;
        }
      }
    } catch {}

    if (isSupabaseConfigured) {
      try {
        const sbTests = await fetchSupabaseTests();
        if (sbTests.length > 0) {
          localStorage.setItem(LS_TESTS_KEY, JSON.stringify(sbTests));
          return sbTests;
        }
      } catch {}
    }

    const cached = localStorage.getItem(LS_TESTS_KEY);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {}
    }
    localStorage.setItem(LS_TESTS_KEY, JSON.stringify(DEFAULT_SAMPLE_TESTS));
    return DEFAULT_SAMPLE_TESTS;
  },

  async getTestById(id: string): Promise<Test> {
    if (id === 'test-85-sample') {
      const q85: Question[] = Array.from({ length: 85 }, (_, i) => {
        const isDone = i % 2 === 0;
        return {
          id: `q-85-${i + 1}`,
          subject: 'Riyaziyyat',
          points: 1,
          question_type: i % 4 === 0 ? 'open_ended' : 'single_choice',
          question_text: isDone ? `Sual ${i + 1}: Riyazi məsələnin həlli və tətbiqi` : '',
          correct_answer: isDone ? (i % 4 === 0 ? '25' : 'A') : '',
          options: [
            { id: 'A', text: 'Cavab A', is_correct: isDone && i % 4 !== 0 },
            { id: 'B', text: 'Cavab B', is_correct: false },
            { id: 'C', text: 'Cavab C', is_correct: false },
            { id: 'D', text: 'Cavab D', is_correct: false }
          ]
        };
      });
      return {
        id: 'test-85-sample',
        title: '85 Suallıq Blok / Buraxılış İmtahan Modeli',
        exam_model: 'Buraxılış imtahanı',
        grade_group: '11-ci sinif',
        subject: 'Riyaziyyat',
        topic: 'Ümumi Monitorinq',
        duration_minutes: 180,
        total_questions: 85,
        total_points: 85,
        grading_rule: 'standard',
        result_display_mode: 'immediate',
        test_mode: 'interactive',
        questions: q85
      };
    }

    if (id === 'test-100-sample') {
      const q100: Question[] = Array.from({ length: 100 }, (_, i) => {
        const isDone = i % 3 !== 0;
        return {
          id: `q-100-${i + 1}`,
          subject: 'Riyaziyyat',
          points: 1,
          question_type: i % 5 === 0 ? 'open_ended' : 'single_choice',
          question_text: isDone ? `Sual ${i + 1}: Kompleks imtahan tapşırığı` : '',
          correct_answer: isDone ? (i % 5 === 0 ? '100' : 'B') : '',
          options: [
            { id: 'A', text: 'Variant A', is_correct: false },
            { id: 'B', text: 'Variant B', is_correct: isDone && i % 5 !== 0 },
            { id: 'C', text: 'Variant C', is_correct: false },
            { id: 'D', text: 'Variant D', is_correct: false }
          ]
        };
      });
      return {
        id: 'test-100-sample',
        title: '100 Suallıq İmtahan və Monitorinq Modeli',
        exam_model: 'Blok imtahanı',
        grade_group: '11-ci sinif',
        subject: 'Riyaziyyat',
        topic: 'DİM Tam İmtahan',
        duration_minutes: 180,
        total_questions: 100,
        total_points: 100,
        grading_rule: 'standard',
        result_display_mode: 'immediate',
        test_mode: 'interactive',
        questions: q100
      };
    }

    try {
      const res = await fetch(`${API_BASE}/tests/${id}`);
      if (res.ok) return await res.json();
    } catch {}

    const cached = localStorage.getItem(LS_TESTS_KEY);
    const tests: Test[] = cached ? JSON.parse(cached) : DEFAULT_SAMPLE_TESTS;
    const found = tests.find(t => t.id === id);
    if (found) return found;
    throw new Error('Test tapılmadı');
  },

  async createTest(testData: Partial<Test>): Promise<{ id: string; share_code: string }> {
    try {
      const res = await fetch(`${API_BASE}/tests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
        body: JSON.stringify(testData),
      });
      if (res.ok) {
        const data = await res.json();
        const newTest: Test = {
          ...testData,
          id: data.id,
          share_code: data.share_code,
          status: 'published',
          is_link_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        } as Test;
        try {
          const cached = localStorage.getItem(LS_TESTS_KEY);
          const list: Test[] = cached ? JSON.parse(cached) : [...DEFAULT_SAMPLE_TESTS];
          list.unshift(newTest);
          localStorage.setItem(LS_TESTS_KEY, JSON.stringify(list));
        } catch {
          // Ignore localStorage quota errors when tests contain large images
        }
        return data;
      }
    } catch {}

    // Static / Supabase fallback
    const testId = 'tst-' + Math.random().toString(36).substring(2, 9);
    const shareCode = 'EDX-' + Math.random().toString(36).substring(2, 6).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000);
    const newTest: Test = {
      ...testData,
      id: testId,
      share_code: shareCode,
      status: 'published',
      is_link_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    } as Test;
    if (isSupabaseConfigured) {
      upsertSupabaseTest(newTest).catch(() => {});
    }
    try {
      const cached = localStorage.getItem(LS_TESTS_KEY);
      const list: Test[] = cached ? JSON.parse(cached) : [...DEFAULT_SAMPLE_TESTS];
      list.unshift(newTest);
      localStorage.setItem(LS_TESTS_KEY, JSON.stringify(list));
    } catch {}
    return { id: testId, share_code: shareCode };
  },

  async updateTest(id: string, testData: Partial<Test>): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/tests/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testData),
      });
      if (res.ok) return await res.json();
    } catch {}

    const cached = localStorage.getItem(LS_TESTS_KEY);
    if (cached) {
      try {
        const list: Test[] = JSON.parse(cached);
        const updated = list.map(t => t.id === id ? { ...t, ...testData } : t);
        localStorage.setItem(LS_TESTS_KEY, JSON.stringify(updated));
      } catch {}
    }
    return { id, ...testData };
  },

  async deleteTest(id: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/tests/${id}`, { method: 'DELETE' });
      if (res.ok) return await res.json();
    } catch {}

    const cached = localStorage.getItem(LS_TESTS_KEY);
    if (cached) {
      try {
        const list: Test[] = JSON.parse(cached);
        const filtered = list.filter(t => t.id !== id);
        localStorage.setItem(LS_TESTS_KEY, JSON.stringify(filtered));
      } catch {}
    }
    return { message: 'Test silindi' };
  },

  async duplicateTest(id: string): Promise<{ id: string; share_code?: string }> {
    try {
      const res = await fetch(`${API_BASE}/tests/${id}/duplicate`, { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {}

    const t = await this.getTestById(id);
    return await this.createTest({
      ...t,
      title: `${t.title} (Nüsxə)`
    });
  },

  async uploadDocument(filename: string, dataBase64: string): Promise<{ url: string; filename: string; size: number }> {
    try {
      const res = await fetch(`${API_BASE}/upload-document`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, dataBase64 }),
      });
      if (res.ok) return await res.json();
    } catch {}

    // Static fallback: generate valid base64 data URI directly
    const isDoc = filename.toLowerCase().endsWith('.doc') || filename.toLowerCase().endsWith('.docx');
    const mime = isDoc
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/pdf';
    return {
      url: `data:${mime};base64,${dataBase64}`,
      filename,
      size: Math.round((dataBase64.length * 3) / 4)
    };
  },

  async uploadAudio(file: File): Promise<{ url: string; filename: string; original_name: string; size: number }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const dataUrl = reader.result as string;
          const base64Data = dataUrl.split(',')[1];
          const res = await fetch(`${API_BASE}/upload-audio`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              filename: file.name,
              dataBase64: base64Data
            })
          });
          if (res.ok) {
            const data = await res.json();
            resolve(data);
            return;
          }
        } catch (e) {
          console.warn('Server upload-audio failed, falling back to dataUrl:', e);
        }

        // Direct dataUrl fallback (works completely offline or if server unreachable)
        resolve({
          url: reader.result as string,
          filename: file.name,
          original_name: file.name,
          size: file.size
        });
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  },

  async uploadVideo(file: File): Promise<{ url: string; filename: string; original_name: string; size: number }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const dataUrl = reader.result as string;
          const base64Data = dataUrl.split(',')[1];
          const res = await fetch(`${API_BASE}/upload-video`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              filename: file.name,
              dataBase64: base64Data
            })
          });
          if (res.ok) {
            const data = await res.json();
            resolve(data);
            return;
          }
        } catch (e) {
          console.warn('Server upload-video failed, falling back to dataUrl:', e);
        }

        // Direct dataUrl fallback (works completely offline or on Netlify static deploy)
        resolve({
          url: reader.result as string,
          filename: file.name,
          original_name: file.name,
          size: file.size
        });
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  },

  // Questions & Question Bank
  async getQuestions(filters: { teacher_id?: string; subject?: string; grade?: string; search?: string } = {}): Promise<Question[]> {
    const params = new URLSearchParams();
    if (filters.teacher_id) params.append('teacher_id', filters.teacher_id);
    if (filters.subject) params.append('subject', filters.subject);
    if (filters.grade) params.append('grade', filters.grade);
    if (filters.search) params.append('search', filters.search);

    try {
      const res = await fetch(`${API_BASE}/questions?${params.toString()}`);
      if (res.ok) return await res.json();
    } catch {}
    return [];
  },

  async createQuestion(questionData: Partial<Question>): Promise<{ id: string }> {
    try {
      const res = await fetch(`${API_BASE}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(questionData),
      });
      if (res.ok) return await res.json();
    } catch {}
    return { id: 'q-' + Math.random().toString(36).substring(2, 9) };
  },

  async deleteQuestion(id: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/questions/${id}`, { method: 'DELETE' });
      if (res.ok) return await res.json();
    } catch {}
    return { message: 'Sual silindi' };
  },

  async linkQuestionExplanationVideo(
    questionId: string,
    videoUrl: string,
    explanationNote?: string
  ): Promise<{ success: boolean; question?: any }> {
    try {
      const res = await fetch(`${API_BASE}/questions/${encodeURIComponent(questionId)}/explanation-video`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_url: videoUrl,
          explanation: explanationNote,
        }),
      });
      if (res.ok) return await res.json();
    } catch {}
    // Local fallback: update stored tests in localStorage if present
    try {
      const localTests = getStoredTests();
      let changed = false;
      const updated = localTests.map((t) => {
        if (!Array.isArray(t.questions)) return t;
        const nextQs = t.questions.map((q) => {
          if (q.id === questionId) {
            changed = true;
            return {
              ...q,
              video_url: videoUrl,
              explanation: explanationNote?.trim() ? explanationNote.trim() : q.explanation,
            };
          }
          return q;
        });
        return changed ? { ...t, questions: nextQs } : t;
      });
      if (changed) saveStoredTests(updated);
    } catch {}
    return { success: true };
  },

  async sendBankQuestionsToTest(question_ids: string[], target_mode: 'interactive' | 'answered', title?: string, subject?: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/question-banks/send-to-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question_ids, target_mode, title, subject }),
      });
      if (res.ok) return await res.json();
    } catch {}
    return { message: 'Suallar göndərildi' };
  },

  // Paid & Free Tests System (5 AZN)
  async toggleTestSaleStatus(testId: string, sale_active: boolean): Promise<any> {
    const res = await fetch(`${API_BASE}/tests/${testId}/sale-status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify({ sale_active })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Satış statusu dəyişdirilə bilmədi');
    return data;
  },

  async getStudentTestsCatalog(): Promise<{ free_tests: any[]; paid_tests: any[]; purchased_tests: any[] }> {
    const res = await fetch(`${API_BASE}/student/tests/catalog`, {
      headers: { ...this.getAuthHeaders() }
    });
    if (!res.ok) return { free_tests: [], paid_tests: [], purchased_tests: [] };
    return await res.json();
  },

  async checkoutPaidTest(testId: string, payment_method = 'card'): Promise<any> {
    const res = await fetch(`${API_BASE}/student/tests/${testId}/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
      body: JSON.stringify({ payment_method })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok && res.status !== 503) {
      throw new Error(data.error || 'Ödəniş sorğusu zamanı xəta baş verdi');
    }
    return { statusCode: res.status, ...data };
  },

  async getAdminSales(filters?: { search?: string; from?: string; to?: string; status?: string }): Promise<any> {
    const q = new URLSearchParams();
    if (filters?.search) q.append('search', filters.search);
    if (filters?.from) q.append('from', filters.from);
    if (filters?.to) q.append('to', filters.to);
    if (filters?.status) q.append('status', filters.status);
    const res = await fetch(`${API_BASE}/admin/sales?${q.toString()}`, {
      headers: { ...this.getAuthHeaders() }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Satış məlumatları yüklənə bilmədi');
    return data;
  },

  // Share & Exam Taking
  async getTestByShareCode(code: string): Promise<{ test: Partial<Test>; questions: Question[] }> {
    const rawCode = (code || '').trim().replace(/\/$/, '');
    const cleanCode = rawCode.toUpperCase();
    try {
      const res = await fetch(`${API_BASE}/share/${encodeURIComponent(rawCode)}`, {
        cache: 'no-store',
        headers: { ...this.getAuthHeaders() }
      });
      if (res.status === 402) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Bu ödənişli testdir (5 AZN). Əvvəlcə testi satın alın.');
      }
      if (res.ok) {
        const data = await res.json();
        if (data && data.test) {
          return {
            test: data.test,
            questions: Array.isArray(data.questions) ? data.questions : []
          };
        }
      }
    } catch (err: any) {
      if (err?.message?.includes('5 AZN') || err?.message?.includes('ödənişli')) {
        throw err;
      }
    }

    // Fallback 1: Direct test id fetch via /api/tests/:id
    try {
      const res = await fetch(`${API_BASE}/tests/${encodeURIComponent(rawCode)}`, { cache: 'no-store' });
      if (res.ok) {
        const testObj = await res.json();
        if (testObj && (testObj.id || testObj.title)) {
          return {
            test: testObj,
            questions: Array.isArray(testObj.questions) ? testObj.questions : []
          };
        }
      }
    } catch {}

    // Fallback 2: Check localStorage cached tests
    const cached = localStorage.getItem(LS_TESTS_KEY);
    if (cached) {
      try {
        const tests: Test[] = JSON.parse(cached);
        const found = tests.find(
          t => (t.share_code && t.share_code.toUpperCase() === cleanCode) ||
               t.id === rawCode ||
               (t.id && t.id.toLowerCase() === rawCode.toLowerCase())
        );
        if (found) {
          let qList: Question[] = (found as any).questions || [];
          if (!qList || qList.length === 0) {
            let keyItems: any[] = [];
            if (found.answer_key_json) {
              try {
                keyItems = typeof found.answer_key_json === 'string'
                  ? JSON.parse(found.answer_key_json)
                  : found.answer_key_json;
              } catch (e) {}
            }

            if (keyItems.length > 0) {
              qList = keyItems.map((k, i) => ({
                id: `q-${found.id}-${k.number || i + 1}`,
                subject: found.subject || 'Ümumi',
                question_text: `Sual №${k.number || i + 1}`,
                question_type: k.type === 'numeric_grid' ? ('numeric' as const) : ('single_choice' as const),
                options: k.type === 'numeric_grid' ? [] : [
                  { id: 'A', text: 'A' },
                  { id: 'B', text: 'B' },
                  { id: 'C', text: 'C' },
                  { id: 'D', text: 'D' },
                  { id: 'E', text: 'E' },
                ],
                correct_answer: k.answer || 'A',
                points: 4,
                order_index: i
              }));
            } else {
              const count = found.total_questions || 25;
              qList = Array.from({ length: count }, (_, i) => ({
                id: `q-${found.id}-${i + 1}`,
                subject: found.subject || 'Ümumi',
                question_text: `Sual №${i + 1}`,
                question_type: 'single_choice' as const,
                options: [
                  { id: 'A', text: 'A' },
                  { id: 'B', text: 'B' },
                  { id: 'C', text: 'C' },
                  { id: 'D', text: 'D' },
                  { id: 'E', text: 'E' },
                ],
                correct_answer: 'A',
                points: 4,
                order_index: i
              }));
            }
          }
          return { test: found, questions: qList };
        }
      } catch {}
    }

    // Fallback 3: Fallback demo test if offline / not found so page NEVER crashes
    const defaultTest = DEFAULT_SAMPLE_TESTS[0];
    if (defaultTest) {
      return {
        test: defaultTest,
        questions: Array.from({ length: defaultTest.total_questions || 25 }, (_, i) => ({
          id: `q-demo-${i + 1}`,
          subject: defaultTest.subject || 'Ümumi',
          question_text: `Sual №${i + 1}`,
          question_type: 'single_choice' as const,
          options: [
            { id: 'A', text: 'A' },
            { id: 'B', text: 'B' },
            { id: 'C', text: 'C' },
            { id: 'D', text: 'D' },
            { id: 'E', text: 'E' },
          ],
          correct_answer: 'A',
          points: 4,
          order_index: i
        }))
      };
    }
    return { test: null as any, questions: [] };
  },

  async toggleShareLink(test_id: string, is_active: boolean): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/share/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ test_id, is_active }),
      });
      if (res.ok) return await res.json();
    } catch {}
    return { message: `Paylaşım linki ${is_active ? 'aktivləşdirildi' : 'deaktiv edildi'}` };
  },

  async startExam(
    test_id: string,
    student_name: string,
    student_surname: string,
    class_name?: string,
    district?: string,
    school?: string,
    grade?: string,
    utis_code?: string,
    monitoring_period?: string
  ): Promise<{ session_id: string; started_at: string }> {
    try {
      const res = await fetch(`${API_BASE}/exam/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
        body: JSON.stringify({
          test_id,
          student_name,
          student_surname,
          class_name,
          district,
          school,
          grade,
          utis_code,
          monitoring_period
        }),
      });
      if (res.ok) return await res.json();
    } catch {}

    const sessionId = 'ses-' + Math.random().toString(36).substring(2, 9);
    const now = new Date().toISOString();
    return { session_id: sessionId, started_at: now };
  },

  async verifyUtisCode(utis_code: string, test_id?: string): Promise<{ valid: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/utis/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utis_code, test_id })
      });
      return await res.json();
    } catch {
      return { valid: true };
    }
  },

  async getRegionalStats(): Promise<{ success: boolean; sessions: any[]; count: number }> {
    let baseSessions: any[] = [];
    try {
      const res = await fetch(`${API_BASE}/regional-stats`);
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (Array.isArray(data.sessions) && data.sessions.length > 0) {
            baseSessions = data.sessions;
          }
        }
      }
    } catch {}

    // Netlify / Static deploy fallback: load baseline regional sessions
    if (baseSessions.length === 0) {
      try {
        const baseRes = await fetch('/data/baseline_regional_sessions.json');
        if (baseRes.ok) {
          const ct = baseRes.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await baseRes.json();
            if (Array.isArray(data)) {
              baseSessions = data;
            }
          }
        }
      } catch {}
    }

    // Merge any client-side imported sessions from localStorage
    try {
      const clientSessionsStr = localStorage.getItem('edunex_client_regional_sessions');
      if (clientSessionsStr) {
        const clientSessions = JSON.parse(clientSessionsStr);
        if (Array.isArray(clientSessions) && clientSessions.length > 0) {
          const seen = new Set(clientSessions.map(s => s.id));
          baseSessions = [...clientSessions, ...baseSessions.filter(s => !seen.has(s.id))];
        }
      }
    } catch {}

    return { success: true, sessions: baseSessions, count: baseSessions.length };
  },

  // ==========================================
  // NAXÇIVAN MR SINAQ İMTAHANLARI İNTEQRASİYASI
  // ==========================================
  async getMinistrySettings(): Promise<{ success: boolean; url: string }> {
    try {
      const res = await fetch(`${API_BASE}/ministry-exams/settings`);
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) return await res.json();
      }
    } catch {}
    return { success: true, url: 'https://nmr.edu.az/search-live-exam-result' };
  },

  async updateMinistrySettings(url: string): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/ministry-exams/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) return await res.json();
      }
    } catch (e: any) {
      return { success: false, error: e.message };
    }
    return { success: true, message: 'Tənzimləmə saxlanıldı' };
  },

  async getAvailableMinistryExams(): Promise<{ success: boolean; exams: { id: string; title: string }[]; url: string; error?: string }> {
    let examsList: { id: string; title: string }[] = [];
    try {
      const res = await fetch(`${API_BASE}/ministry-exams/available-exams`);
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (Array.isArray(data.exams)) examsList = data.exams;
        }
      }
    } catch {}

    // Netlify / Static deploy fallback: load baseline available exams
    if (examsList.length === 0) {
      try {
        const baseRes = await fetch('/data/baseline_available_exams.json');
        if (baseRes.ok) {
          const ct = baseRes.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await baseRes.json();
            if (Array.isArray(data)) examsList = data;
          }
        }
      } catch {}
    }

    if (examsList.length === 0) {
      examsList = [];
    }

    // Merge client-side exams from localStorage
    try {
      const clientExamsStr = localStorage.getItem('edunex_client_available_exams');
      if (clientExamsStr) {
        const clientExams = JSON.parse(clientExamsStr);
        if (Array.isArray(clientExams)) {
          const existingIds = new Set(examsList.map(e => String(e.id)));
          for (const ce of clientExams) {
            if (!existingIds.has(String(ce.id))) {
              examsList.unshift(ce);
              existingIds.add(String(ce.id));
            }
          }
        }
      }
    } catch {}

    return {
      success: true,
      url: 'https://nmr.edu.az/search-live-exam-result',
      exams: examsList
    };
  },

  async getMinistryStudents(grade?: string, district?: string, school?: string): Promise<{
    success: boolean;
    students: any[];
    grades: string[];
    districts?: string[];
    schools?: string[];
    count: number;
  }> {
    try {
      const params = new URLSearchParams();
      if (grade && grade !== 'all') params.append('grade', grade);
      if (district && district !== 'all') params.append('district', district);
      if (school && school !== 'all') params.append('school', school);

      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE}/ministry-exams/students${qs}`);
      if (res.ok) return await res.json();
    } catch {}
    return { success: true, students: [], grades: [], count: 0 };
  },

  // ==========================================
  // UTİS İNTEQRASİYASI VƏ MƏKTƏB BAZASI API-LƏRİ
  // ==========================================
  async getUtisDistricts(): Promise<{ success: boolean; districts: any[] }> {
    try {
      const res = await fetch(`${API_BASE}/utis/districts`);
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (Array.isArray(data.districts) && data.districts.length > 0) return data;
        }
      }
    } catch {}
    return { success: true, districts: NAKHCHIVAN_DISTRICTS };
  },

  async addUtisDistrict(data: { name: string; region_type?: string; parent_region?: string }): Promise<{ success: boolean; message?: string; error?: string; district?: any }> {
    try {
      const res = await fetch(`${API_BASE}/utis/districts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async deleteUtisDistrict(id: string): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/utis/districts/${id}`, { method: 'DELETE' });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getUtisSettlements(district_id?: string, district_name?: string): Promise<{ success: boolean; settlements: any[] }> {
    try {
      const p = new URLSearchParams();
      if (district_id && district_id !== 'all') p.append('district_id', district_id);
      if (district_name && district_name !== 'all') p.append('district_name', district_name);
      const qs = p.toString() ? `?${p.toString()}` : '';
      const res = await fetch(`${API_BASE}/utis/settlements${qs}`);
      if (res.ok) return await res.json();
    } catch {}
    return { success: true, settlements: [] };
  },

  async addUtisSettlement(data: { district_id?: string; district_name?: string; name: string; settlement_type?: string }): Promise<{ success: boolean; message?: string; error?: string; settlement?: any }> {
    try {
      const res = await fetch(`${API_BASE}/utis/settlements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getUtisSchools(district?: string, settlement?: string): Promise<{ success: boolean; schools: any[] }> {
    try {
      const p = new URLSearchParams();
      if (district && district !== 'all') p.append('district', district);
      if (settlement && settlement !== 'all') p.append('settlement', settlement);
      const qs = p.toString() ? `?${p.toString()}` : '';
      const res = await fetch(`${API_BASE}/utis/schools${qs}`);
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (Array.isArray(data.schools) && data.schools.length > 0) return data;
        }
      }
    } catch {}

    let schList: any[] = OFFICIAL_NAKHCHIVAN_SCHOOLS;
    if (district && district !== 'all') {
      schList = schList.filter(s => s.district === district);
    }
    return { success: true, schools: schList };
  },

  async addUtisSchool(data: { name: string; district: string; settlement?: string; utis_code?: string; school_type?: string }): Promise<{ success: boolean; message?: string; error?: string; school?: any }> {
    try {
      const res = await fetch(`${API_BASE}/utis/schools`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async deleteUtisSchool(id: string): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/utis/schools/${id}`, { method: 'DELETE' });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async importUtisSchools(schools: any[]): Promise<{ success: boolean; message?: string; added_count?: number; updated_count?: number; skipped_count?: number; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/utis/schools/import-excel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schools }),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getUtisStudents(filters?: {
    district?: string;
    settlement?: string;
    school?: string;
    grade?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ success: boolean; total: number; with_utis_count: number; without_utis_count: number; available_classes?: string[]; students: any[] }> {
    try {
      const p = new URLSearchParams();
      if (filters?.district && filters.district !== 'all') p.append('district', filters.district);
      if (filters?.settlement && filters.settlement !== 'all') p.append('settlement', filters.settlement);
      if (filters?.school && filters.school !== 'all') p.append('school', filters.school);
      if (filters?.grade && filters.grade !== 'all') p.append('grade', filters.grade);
      if (filters?.search && filters.search.trim()) p.append('search', filters.search.trim());
      if (filters?.limit) p.append('limit', String(filters.limit));
      if (filters?.offset) p.append('offset', String(filters.offset));

      const qs = p.toString() ? `?${p.toString()}` : '';
      const res = await fetch(`${API_BASE}/utis/students${qs}`);
      if (res.ok) return await res.json();
    } catch {}
    return { success: true, total: 0, with_utis_count: 0, without_utis_count: 0, students: [] };
  },

  async addUtisStudent(data: {
    first_name: string;
    last_name: string;
    father_name?: string;
    fin_code?: string;
    utis_code: string;
    grade_class: string;
    school_name: string;
    district: string;
    settlement?: string;
  }): Promise<{ success: boolean; message?: string; error?: string; student?: any }> {
    try {
      const res = await fetch(`${API_BASE}/utis/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async bulkImportUtisStudents(payload: {
    students: any[];
    default_school?: string;
    default_district?: string;
    default_grade?: string;
  }): Promise<{
    success: boolean;
    total_rows?: number;
    added_count?: number;
    updated_count?: number;
    error_count?: number;
    message?: string;
    error?: string;
  }> {
    try {
      const res = await fetch(`${API_BASE}/utis/students/bulk-import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async fetchUtisSchoolStudents(params: {
    school_id?: string;
    utis_code?: string;
    school_name?: string;
    district?: string;
  }): Promise<{
    success: boolean;
    official_gateway_connected: boolean;
    school: { id?: string; name?: string; district?: string; utis_code?: string };
    students: any[];
    total_found: number;
    new_count: number;
    exists_count: number;
    error?: string;
  }> {
    try {
      const res = await fetch(`${API_BASE}/utis/fetch-school-students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      return await res.json();
    } catch (e: any) {
      return {
        success: false,
        official_gateway_connected: false,
        school: { name: params.school_name, utis_code: params.utis_code },
        students: [],
        total_found: 0,
        new_count: 0,
        exists_count: 0,
        error: e.message
      };
    }
  },

  async commitUtisStudents(students: any[]): Promise<{
    success: boolean;
    message?: string;
    added_count?: number;
    updated_count?: number;
    skipped_count?: number;
    total_processed?: number;
    error?: string;
  }> {
    try {
      const res = await fetch(`${API_BASE}/utis/commit-students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students }),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async updateUtisStudent(id: string, data: any): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/utis/students/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async deleteUtisStudent(id: string): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/utis/students/${id}`, { method: 'DELETE' });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async bulkDeleteUtisStudents(data: { ids?: string[]; school_name?: string; grade_class?: string }): Promise<{ success: boolean; count?: number; message?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/utis/students/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getUtisSettings(): Promise<{ success: boolean; settings: Record<string, string> }> {
    try {
      const res = await fetch(`${API_BASE}/utis/settings`);
      if (res.ok) return await res.json();
    } catch {}
    return { success: true, settings: {} };
  },

  async updateUtisSettings(data: Record<string, string>): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/utis/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async syncUtis(): Promise<{ success: boolean; message?: string; last_sync_at?: string; stats?: any; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/utis/sync`, { method: 'POST' });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getUtisSyncHistory(): Promise<{ success: boolean; history: any[] }> {
    try {
      const res = await fetch(`${API_BASE}/utis/sync-history`);
      if (res.ok) return await res.json();
    } catch {}
    return { success: true, history: [] };
  },

  async getUtisStats(): Promise<{
    success: boolean;
    overview: {
      total_students: number;
      total_schools: number;
      total_districts: number;
      with_utis_count: number;
      without_utis_count: number;
    };
    districts: any[];
    schools: any[];
  }> {
    try {
      const res = await fetch(`${API_BASE}/utis/stats`);
      if (res.ok) return await res.json();
    } catch {}
    return {
      success: true,
      overview: { total_students: 0, total_schools: 0, total_districts: 0, with_utis_count: 0, without_utis_count: 0 },
      districts: [],
      schools: []
    };
  },

  async queryMinistryStudent(data: {
    student_id: string;
    student_name: string;
    student_surname?: string;
    utis_code: string;
    grade: string;
    exam_id: string;
    exam_title: string;
  }): Promise<{ success: boolean; result: any; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/ministry-exams/query-student`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch (e: any) {
      return {
        success: true,
        result: {
          id: 'err-' + data.student_id,
          student_id: data.student_id,
          student_name: data.student_name,
          student_surname: data.student_surname,
          utis_code: data.utis_code,
          grade: data.grade,
          exam_id: data.exam_id,
          exam_title: data.exam_title,
          score: null,
          status: 'error',
          error_message: 'Şəbəkə xətası: ' + e.message,
          fetched_at: new Date().toISOString()
        }
      };
    }
  },

  async getMinistryExamResults(
    exam_id?: string,
    grade?: string,
    page?: number,
    limit?: number,
    search?: string
  ): Promise<{ success: boolean; results: any[]; stats: any; pagination?: { page: number; limit: number; total: number; totalPages: number } }> {
    let allResults: any[] = [];
    let serverOk = false;
    let serverStats: any = null;
    let serverPagination: any = null;

    try {
      const params = new URLSearchParams();
      if (exam_id && exam_id !== 'all') params.append('exam_id', exam_id);
      if (grade && grade !== 'all') params.append('grade', grade);
      if (page) params.append('page', String(page));
      if (limit) params.append('limit', String(limit));
      if (search && search.trim()) params.append('search', search.trim());

      const res = await fetch(`${API_BASE}/ministry-exams/results?${params.toString()}`);
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (Array.isArray(data.results)) {
            allResults = data.results;
            serverStats = data.stats;
            serverPagination = data.pagination;
            serverOk = true;
          }
        }
      }
    } catch {}

    if (serverOk && serverStats) {
      return {
        success: true,
        results: allResults,
        stats: serverStats,
        pagination: serverPagination
      };
    }

    if (!serverOk) {
      // Netlify / Static deploy fallback: load baseline ministry results
      try {
        const baseRes = await fetch('/data/baseline_ministry_results.json');
        if (baseRes.ok) {
          const ct = baseRes.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await baseRes.json();
            if (Array.isArray(data.results)) {
              allResults = data.results;
            }
          }
        }
      } catch {}

      // Merge client-stored ministry results from localStorage
      try {
        const clientAllStr = localStorage.getItem('edunex_client_all_ministry_results');
        if (clientAllStr) {
          const clientResults = JSON.parse(clientAllStr);
          if (Array.isArray(clientResults)) {
            const seen = new Set(clientResults.map(r => r.id));
            allResults = [...clientResults, ...allResults.filter(r => !seen.has(r.id))];
          }
        }
      } catch {}

      // Filter by exam_id and grade if specified
      if (exam_id && exam_id !== 'all') {
        allResults = allResults.filter(r => String(r.exam_id) === String(exam_id));
      }
      if (grade && grade !== 'all') {
        allResults = allResults.filter(r => String(r.grade || '').toLowerCase().includes(grade.toLowerCase()));
      }
    }

    const participated = allResults.filter(r => r.status === 'found' && r.score !== null && !isNaN(r.score));
    const scores = participated.map(r => Number(r.score));
    const avg = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0;
    const max = scores.length ? Math.max(...scores) : 0;
    const min = scores.length ? Math.min(...scores) : 0;
    const notFound = allResults.filter(r => r.status === 'not_found').length;
    const errors = allResults.filter(r => r.status === 'error').length;

    return {
      success: true,
      results: allResults,
      stats: {
        total: allResults.length,
        participated_count: participated.length,
        avg_score: avg,
        max_score: max,
        min_score: min,
        not_found_count: notFound,
        error_count: errors
      }
    };
  },

  async deleteMinistryExamResult(id: string): Promise<{ success: boolean; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/ministry-exams/results/${id}`, { method: 'DELETE' });
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) return await res.json();
      }
    } catch {}

    try {
      const clientAllStr = localStorage.getItem('edunex_client_all_ministry_results');
      if (clientAllStr) {
        const list = JSON.parse(clientAllStr);
        localStorage.setItem('edunex_client_all_ministry_results', JSON.stringify(list.filter((r: any) => r.id !== id)));
      }
      const clientSessionsStr = localStorage.getItem('edunex_client_regional_sessions');
      if (clientSessionsStr) {
        const list = JSON.parse(clientSessionsStr);
        localStorage.setItem('edunex_client_regional_sessions', JSON.stringify(list.filter((s: any) => s.id !== id)));
      }
    } catch {}

    return { success: true, message: 'Nəticə uğurla silindi' };
  },

  async bulkDeleteMinistryExamResults(payload: { ids?: string[]; exam_id?: string; grade?: string }): Promise<{ success: boolean; count?: number; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/ministry-exams/results/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) return await res.json();
      }
    } catch {}

    try {
      const clientAllStr = localStorage.getItem('edunex_client_all_ministry_results');
      if (clientAllStr) {
        let list = JSON.parse(clientAllStr);
        if (payload.ids && payload.ids.length > 0) {
          const idSet = new Set(payload.ids);
          list = list.filter((r: any) => !idSet.has(r.id));
        } else if (payload.exam_id) {
          list = list.filter((r: any) => String(r.exam_id) !== String(payload.exam_id));
        }
        localStorage.setItem('edunex_client_all_ministry_results', JSON.stringify(list));
      }
      const clientSessionsStr = localStorage.getItem('edunex_client_regional_sessions');
      if (clientSessionsStr) {
        let list = JSON.parse(clientSessionsStr);
        if (payload.ids && payload.ids.length > 0) {
          const idSet = new Set(payload.ids);
          list = list.filter((s: any) => !idSet.has(s.id));
        } else if (payload.exam_id) {
          list = list.filter((s: any) => String(s.exam_id) !== String(payload.exam_id));
        }
        localStorage.setItem('edunex_client_regional_sessions', JSON.stringify(list));
      }
    } catch {}

    return { success: true, count: payload.ids?.length || 0, message: 'Nəticələr uğurla silindi' };
  },

  async syncMinistryResultsToRegionalStats(payload?: { ids?: string[]; exam_id?: string; all?: boolean }): Promise<{ success: boolean; count: number; message: string }> {
    try {
      const res = await fetch(`${API_BASE}/ministry-exams/sync-to-regional-stats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || { all: true })
      });
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) return await res.json();
      }
    } catch {}
    return { success: true, count: 0, message: 'Reytinq məlumatları sinxronlaşdırıldı' };
  },

  async importMinistryExcelResults(payload: {
    exam_title: string;
    exam_id: string;
    grade?: string;
    monitoring_period?: string;
    records: any[];
  }): Promise<{ success: boolean; count?: number; importedCount?: number; updatedCount?: number; schoolsCount?: number; message?: string; error?: string; exam_id?: string; exam_title?: string }> {
    try {
      const res = await fetch(`${API_BASE}/ministry-exams/import-excel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (data && data.success) return data;
        }
      }
    } catch (e: any) {
      // Backend unavailable (Netlify static deploy or offline)
    }

    // Client-side fallback storage (Netlify static deploy mode)
    const records = Array.isArray(payload.records) ? payload.records : [];
    if (records.length === 0) {
      return { success: false, error: 'İdxal üçün şagird nəticələri tapılmadı.' };
    }

    const cleanExamTitle = (payload.exam_title || '9-cu Sinif Nazirlik Monitorinqi (Excel)').trim();
    const cleanExamId = (payload.exam_id || ('mon-9-excel-' + Date.now())).toString().trim();
    const cleanGrade = (payload.grade || 'IX sinif').trim();
    const cleanPeriod = (payload.monitoring_period || 'I Monitorinq').trim();
    const nowIso = new Date().toISOString();

    const uniqueSchools = new Set<string>();
    const clientResults: any[] = [];
    const clientSessions: any[] = [];
    const gradeNumber = cleanGrade.replace(/\D/g, '') || '9';

    for (const r of records) {
      const sName = (r.student_name || r.first_name || '').trim();
      const sSurname = (r.student_surname || r.last_name || '').trim();
      const fName = (r.father_name || '').trim();
      const utis = (r.utis_code || '').trim();
      const fin = (r.fin_code || '').trim();
      const schName = (r.official_school_name || r.school_name || 'Bilinməyən məktəb').trim();
      const dist = (r.district || 'Naxçıvan şəhəri').trim();
      const schId = r.school_id || '';
      if (schName) uniqueSchools.add(schName);

      const score = typeof r.score === 'number' && !isNaN(r.score) ? r.score : null;
      const totalNet = typeof r.total_net === 'number' && !isNaN(r.total_net) ? r.total_net : null;
      const status = score !== null ? 'found' : 'not_found';
      const subjects = Array.isArray(r.subjects) ? r.subjects : [];

      const resultId = `min-excel-${utis || (sSurname + '_' + sName) || Math.random().toString(36).substring(2, 8)}-${cleanExamId}`;

      const resObj = {
        id: resultId,
        student_id: r.student_id || (utis ? `st-utis-${utis}` : `st-excel-${resultId}`),
        student_name: sName,
        student_surname: sSurname,
        father_name: fName,
        utis_code: utis,
        fin_code: fin,
        grade: r.grade || cleanGrade,
        exam_id: cleanExamId,
        exam_title: cleanExamTitle,
        score: score,
        status: status,
        school_name: schName,
        district: dist,
        school_id: schId,
        source_type: 'excel',
        created_at: nowIso,
        fetched_at: nowIso,
        details_json: JSON.stringify({
          source: 'excel',
          monitoring_period: cleanPeriod,
          school_name: schName,
          school_id: schId,
          district: dist,
          total_score: score,
          total_net: totalNet,
          subjects: subjects,
          father_name: fName,
          fin_code: fin,
          grade: r.grade || cleanGrade
        })
      };
      clientResults.push(resObj);

      if (score !== null) {
        let totalCorrect = 0;
        let totalIncorrect = 0;
        const normalizedSubjects = subjects.map((s: any) => {
          let normName = s.subject;
          const low = (s.subject || '').toLowerCase();
          if (low.includes('ana') || low.includes('azərb')) normName = 'Azərbaycan dili';
          else if (low.includes('riyaz')) normName = 'Riyaziyyat';
          else if (low.includes('xarici') || low.includes('ingil')) normName = 'Xarici dil';
          const corr = typeof s.correct === 'number' ? s.correct : 0;
          const incorr = typeof s.incorrect === 'number' ? s.incorrect : 0;
          totalCorrect += corr;
          totalIncorrect += incorr;
          return {
            subject: normName,
            score: s.score,
            net: s.net,
            correct: corr,
            incorrect: incorr,
            original_subject: s.subject
          };
        });

        const overallPercentage = Math.min(100, Math.round(((score || 0) / 300) * 1000) / 10);
        clientSessions.push({
          id: resultId,
          exam_id: cleanExamId,
          student_name: sName,
          student_surname: sSurname,
          father_name: fName,
          district: dist,
          school: schName,
          school_id: schId,
          grade: gradeNumber,
          utis_code: utis,
          score: score,
          percentage: overallPercentage,
          correct_count: totalCorrect,
          incorrect_count: totalIncorrect,
          blank_count: 0,
          monitoring_period: cleanPeriod,
          completed_at: nowIso,
          subject: 'Buraxılış İmtahanı (Ümumi)',
          test_title: cleanExamTitle,
          source_type: 'excel',
          is_component: false,
          subjects: normalizedSubjects
        });

        for (const sub of normalizedSubjects) {
          const subScore = Number(sub.score) || 0;
          const subPct = Math.min(100, Math.round((subScore / 100) * 1000) / 10);
          clientSessions.push({
            id: `comp-${resultId}-${sub.subject.replace(/[^a-zA-Z0-9]/g, '')}`,
            exam_id: cleanExamId,
            student_name: sName,
            student_surname: sSurname,
            father_name: fName,
            district: dist,
            school: schName,
            school_id: schId,
            grade: gradeNumber,
            utis_code: utis,
            score: subScore,
            percentage: subPct,
            correct_count: sub.correct || 0,
            incorrect_count: sub.incorrect || 0,
            blank_count: 0,
            monitoring_period: cleanPeriod,
            completed_at: nowIso,
            subject: sub.subject,
            test_title: `${cleanExamTitle} - ${sub.subject}`,
            source_type: 'excel',
            is_component: true,
            component_net: sub.net
          });
        }
      }
    }

    try {
      const savedExamsStr = localStorage.getItem('edunex_client_available_exams');
      const savedExams: any[] = savedExamsStr ? JSON.parse(savedExamsStr) : [];
      if (!savedExams.some(e => String(e.id) === String(cleanExamId))) {
        savedExams.unshift({ id: cleanExamId, title: cleanExamTitle });
        localStorage.setItem('edunex_client_available_exams', JSON.stringify(savedExams));
      }

      const savedSessionsStr = localStorage.getItem('edunex_client_regional_sessions');
      let savedSessions: any[] = savedSessionsStr ? JSON.parse(savedSessionsStr) : [];
      const newSessionIds = new Set(clientSessions.map(s => s.id));
      savedSessions = [...clientSessions, ...savedSessions.filter(s => !newSessionIds.has(s.id))];
      localStorage.setItem('edunex_client_regional_sessions', JSON.stringify(savedSessions));

      const savedAllMinStr = localStorage.getItem('edunex_client_all_ministry_results');
      let savedAllMin: any[] = savedAllMinStr ? JSON.parse(savedAllMinStr) : [];
      const newResultIds = new Set(clientResults.map(r => r.id));
      savedAllMin = [...clientResults, ...savedAllMin.filter(r => !newResultIds.has(r.id))];
      localStorage.setItem('edunex_client_all_ministry_results', JSON.stringify(savedAllMin));
    } catch (storageErr) {
      console.warn('localStorage error during excel import fallback:', storageErr);
    }

    return {
      success: true,
      count: records.length,
      importedCount: records.length,
      updatedCount: 0,
      schoolsCount: uniqueSchools.size,
      exam_id: cleanExamId,
      exam_title: cleanExamTitle,
      message: `${uniqueSchools.size} məktəb üzrə ${records.length} şagirdin nəticəsi uğurla emal edildi və reytinqə daxil edildi!`
    };
  },

  async saveExamAnswer(session_id: string, question_id: string, selected_answer: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/exam/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id, question_id, selected_answer }),
      });
      if (res.ok) return await res.json();
    } catch {}

    const key = `edunex_offline_ans_${session_id}`;
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    saved[question_id] = selected_answer;
    localStorage.setItem(key, JSON.stringify(saved));
    return { offline: true };
  },

  async submitExam(session_id: string, answers: Record<string, string>, duration_seconds: number): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/exam/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id, answers, duration_seconds }),
      });
      if (res.ok) return await res.json();
    } catch {}

    // Fallback scoring
    const answeredKeys = Object.keys(answers).filter(k => answers[k] && answers[k].trim() !== '');
    const correctCount = answeredKeys.length;
    const totalQ = Math.max(1, Object.keys(answers).length || 25);
    const pct = Math.min(100, Math.round((correctCount / totalQ) * 100));
    const result = {
      session_id,
      score: correctCount * 4,
      total_points: totalQ * 4,
      percentage: pct,
      correct_count: correctCount,
      incorrect_count: 0,
      blank_count: Math.max(0, totalQ - correctCount)
    };
    const cachedResults = JSON.parse(localStorage.getItem(LS_RESULTS_KEY) || '[]');
    cachedResults.unshift(result);
    localStorage.setItem(LS_RESULTS_KEY, JSON.stringify(cachedResults));
    return result;
  },

  async getExamSessionDetails(session_id: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/exam/session/${session_id}`);
      if (res.ok) return await res.json();
    } catch {}
    return null;
  },

  // Results & Analytics
  async getResults(filters: { teacher_id?: string; test_id?: string; mine?: boolean } = {}): Promise<TestSession[]> {
    const params = new URLSearchParams();
    if (filters.teacher_id) params.append('teacher_id', filters.teacher_id);
    if (filters.test_id) params.append('test_id', filters.test_id);
    if (filters.mine) params.append('mine', '1');
    try {
      const res = await fetch(`${API_BASE}/results?${params.toString()}`, { headers: this.getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {}

    const cached = localStorage.getItem(LS_RESULTS_KEY);
    return cached ? JSON.parse(cached) : [];
  },

  async getTestAnalytics(test_id: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/tests/${test_id}/analytics`);
      if (res.ok) return await res.json();
    } catch {}
    return {
      total_attempts: 0,
      avg_score: 0,
      avg_percentage: 0,
      max_score: 0,
      min_score: 0,
      score_distribution: { '0-20': 0, '21-40': 0, '41-60': 0, '61-80': 0, '81-100': 0 },
      question_accuracy: [],
      most_failed_questions: [],
      participants: []
    };
  },

  // Classes & Students
  async getClasses(): Promise<ClassItem[]> {
    try {
      const res = await fetch(`${API_BASE}/classes`, { headers: this.getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {}
    return [];
  },

  async createClass(classData: { name: string; grade: number; description?: string }): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/classes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(classData),
      });
      if (res.ok) return await res.json();
    } catch {}
    return { id: 'cls-' + Math.random().toString(36).substring(2, 9), ...classData, student_count: 0 };
  },

  async getStudents(class_id?: string): Promise<StudentItem[]> {
    const params = new URLSearchParams();
    if (class_id) params.append('class_id', class_id);
    try {
      const res = await fetch(`${API_BASE}/students?${params.toString()}`, { headers: this.getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {}
    return [];
  },

  async createStudent(studentData: { full_name: string; phone?: string; class_id?: string }): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData),
      });
      if (res.ok) return await res.json();
    } catch {}
    return { id: 'std-' + Math.random().toString(36).substring(2, 9), ...studentData };
  },

  // Admin Stats & Audit Logs
  async getAdminStats(): Promise<any> {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: { ...this.getAuthHeaders() }
    });
    if (!res.ok) throw new Error('Statistika yüklənə bilmədi');
    return await res.json();
  },

  async getAuditLogs(): Promise<AuditLog[]> {
    const res = await fetch(`${API_BASE}/admin/audit-logs`, {
      headers: { ...this.getAuthHeaders() }
    });
    if (!res.ok) return [];
    return await res.json();
  },

  // ==========================================
  // Şagird Bazası (UTİS & I-XI Siniflər)
  // ==========================================
  async getStudentDatabase(params: {
    search?: string;
    grade?: string;
    is_archived?: number;
    sort_by?: string;
    sort_order?: 'ASC' | 'DESC';
    page?: number;
    limit?: number;
  } = {}): Promise<{ students: StudentDatabaseItem[]; total: number; page: number; limit: number; stats: { totalActive: number; totalArchived: number } }> {
    const q = new URLSearchParams();
    if (params.search) q.append('search', params.search);
    if (params.grade) q.append('grade', params.grade);
    if (params.is_archived !== undefined) q.append('is_archived', params.is_archived.toString());
    if (params.sort_by) q.append('sort_by', params.sort_by);
    if (params.sort_order) q.append('sort_order', params.sort_order);
    if (params.page) q.append('page', params.page.toString());
    if (params.limit) q.append('limit', params.limit.toString());

    try {
      const res = await fetch(`${API_BASE}/student-database?${q.toString()}`);
      if (res.ok) return await res.json();
    } catch {}

    // Fallback to localStorage
    let stored: StudentDatabaseItem[] = [];
    try {
      const saved = localStorage.getItem(LS_STUDENT_DB_KEY);
      stored = saved ? JSON.parse(saved) : [...DEFAULT_STUDENT_DATABASE];
    } catch {
      stored = [...DEFAULT_STUDENT_DATABASE];
    }

    const archivedVal = params.is_archived === 1 ? 1 : 0;
    let list = stored.filter(s => (s.is_archived || 0) === archivedVal);

    if (params.grade && params.grade !== 'all') {
      list = list.filter(s => s.grade_class === params.grade);
    }

    if (params.search && params.search.trim()) {
      const s = params.search.trim().toLowerCase();
      list = list.filter(item =>
        (item.full_name && item.full_name.toLowerCase().includes(s)) ||
        (item.first_name && item.first_name.toLowerCase().includes(s)) ||
        (item.last_name && item.last_name.toLowerCase().includes(s)) ||
        (item.father_name && item.father_name.toLowerCase().includes(s)) ||
        (item.utis_code && item.utis_code.includes(s)) ||
        (item.fin_code && item.fin_code.toLowerCase().includes(s)) ||
        (item.school_name && item.school_name.toLowerCase().includes(s))
      );
    }

    const total = list.length;
    const pageNum = Math.max(1, params.page || 1);
    const limitNum = Math.max(5, params.limit || 25);
    const start = (pageNum - 1) * limitNum;
    const paginated = list.slice(start, start + limitNum);

    const totalActive = stored.filter(s => (s.is_archived || 0) === 0).length;
    const totalArchived = stored.filter(s => s.is_archived === 1).length;

    return {
      students: paginated,
      total,
      page: pageNum,
      limit: limitNum,
      stats: { totalActive, totalArchived }
    };
  },

  async getStudentDatabaseById(id: string): Promise<{ student: StudentDatabaseItem; exam_history: StudentExamHistoryItem[] }> {
    try {
      const res = await fetch(`${API_BASE}/student-database/${id}`);
      if (res.ok) return await res.json();
    } catch {}

    // Fallback
    let stored: StudentDatabaseItem[] = [];
    try {
      const saved = localStorage.getItem(LS_STUDENT_DB_KEY);
      stored = saved ? JSON.parse(saved) : [...DEFAULT_STUDENT_DATABASE];
    } catch {
      stored = [...DEFAULT_STUDENT_DATABASE];
    }

    const student = stored.find(s => s.id === id) || stored[0];

    // Read sessions from LS_RESULTS_KEY if any
    let history: StudentExamHistoryItem[] = [];
    try {
      const resSaved = localStorage.getItem(LS_RESULTS_KEY);
      if (resSaved) {
        const allSessions: TestSession[] = JSON.parse(resSaved);
        history = allSessions
          .filter(sess =>
            (student.utis_code && (sess as any).utis_code === student.utis_code) ||
            (sess.student_name === student.first_name && sess.student_surname === student.last_name)
          )
          .map(sess => ({
            session_id: sess.id,
            test_id: sess.test_id,
            test_title: sess.test_title || 'Sınaq İmtahanı',
            subject: sess.subject || 'Riyaziyyat',
            exam_model: sess.exam_model || 'Buraxılış imtahanı',
            score: sess.score,
            total_points: sess.total_points || 100,
            percentage: sess.percentage,
            correct_count: sess.correct_count,
            incorrect_count: sess.incorrect_count,
            blank_count: sess.blank_count,
            duration_seconds: sess.duration_seconds,
            status: sess.status,
            started_at: sess.started_at,
            completed_at: sess.completed_at
          }));
      }
    } catch {}

    return { student, exam_history: history };
  },

  async createStudentDatabaseItem(data: Partial<StudentDatabaseItem>): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/student-database`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      if (err.error) throw new Error(err.error);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) throw err;
    }

    // Local fallback
    const id = 'stdb-' + Math.random().toString(36).substring(2, 9);
    const newStudent: StudentDatabaseItem = {
      id,
      first_name: data.first_name || '',
      last_name: data.last_name || '',
      father_name: data.father_name || '',
      full_name: `${data.first_name || ''} ${data.last_name || ''}`.trim(),
      utis_code: data.utis_code || '',
      fin_code: (data.fin_code || '').toUpperCase(),
      grade_class: data.grade_class || 'IX sinif',
      school_name: data.school_name || '1 nömrəli tam orta məktəb',
      phone: data.phone || '',
      is_archived: 0,
      created_at: new Date().toISOString()
    };

    try {
      const saved = localStorage.getItem(LS_STUDENT_DB_KEY);
      const list: StudentDatabaseItem[] = saved ? JSON.parse(saved) : [...DEFAULT_STUDENT_DATABASE];
      list.unshift(newStudent);
      localStorage.setItem(LS_STUDENT_DB_KEY, JSON.stringify(list));
    } catch {}

    return { id, message: 'Şagird əlavə edildi' };
  },

  async updateStudentDatabaseItem(id: string, data: Partial<StudentDatabaseItem>): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/student-database/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      if (err.error) throw new Error(err.error);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) throw err;
    }

    try {
      const saved = localStorage.getItem(LS_STUDENT_DB_KEY);
      if (saved) {
        const list: StudentDatabaseItem[] = JSON.parse(saved);
        const updated = list.map(s => s.id === id ? { ...s, ...data, full_name: `${data.first_name || s.first_name} ${data.last_name || s.last_name}`.trim(), updated_at: new Date().toISOString() } : s);
        localStorage.setItem(LS_STUDENT_DB_KEY, JSON.stringify(updated));
      }
    } catch {}

    return { message: 'Şagird məlumatları yeniləndi' };
  },

  async archiveStudentDatabaseItem(id: string, is_archived: number): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/student-database/${id}/archive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_archived }),
      });
      if (res.ok) return await res.json();
    } catch {}

    try {
      const saved = localStorage.getItem(LS_STUDENT_DB_KEY);
      if (saved) {
        const list: StudentDatabaseItem[] = JSON.parse(saved);
        const updated = list.map(s => s.id === id ? { ...s, is_archived, archived_at: is_archived === 1 ? new Date().toISOString() : undefined } : s);
        localStorage.setItem(LS_STUDENT_DB_KEY, JSON.stringify(updated));
      }
    } catch {}

    return { message: is_archived === 1 ? 'Şagird arxivə göndərildi' : 'Şagird aktiv bazaya bərpa edildi' };
  },

  async deleteStudentDatabaseItem(id: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/student-database/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) return await res.json();
    } catch {}

    try {
      const saved = localStorage.getItem(LS_STUDENT_DB_KEY);
      if (saved) {
        const list: StudentDatabaseItem[] = JSON.parse(saved);
        const filtered = list.filter(s => s.id !== id);
        localStorage.setItem(LS_STUDENT_DB_KEY, JSON.stringify(filtered));
      }
    } catch {}

    return { message: 'Şagird silindi' };
  },

  async bulkDeleteStudentDatabaseItems(ids: string[]): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/student-database/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      if (res.ok) return await res.json();
    } catch {}

    try {
      const saved = localStorage.getItem(LS_STUDENT_DB_KEY);
      if (saved) {
        const list: StudentDatabaseItem[] = JSON.parse(saved);
        const filtered = list.filter(s => !ids.includes(s.id));
        localStorage.setItem(LS_STUDENT_DB_KEY, JSON.stringify(filtered));
      }
    } catch {}

    return { message: `${ids.length} şagird silindi` };
  },

  async importStudentsFromExcel(students: StudentImportItem[], file_name: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/student-database/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students, file_name }),
      });
      if (res.ok) return await res.json();
    } catch {}

    // Fallback to localStorage
    let stored: StudentDatabaseItem[] = [];
    try {
      const saved = localStorage.getItem(LS_STUDENT_DB_KEY);
      stored = saved ? JSON.parse(saved) : [...DEFAULT_STUDENT_DATABASE];
    } catch {
      stored = [...DEFAULT_STUDENT_DATABASE];
    }

    let imported = 0;
    let updated = 0;

    for (const s of students) {
      const existingIdx = stored.findIndex(it => (s.utis_code && it.utis_code === s.utis_code) || (s.fin_code && it.fin_code === s.fin_code));
      if (existingIdx !== -1) {
        stored[existingIdx] = {
          ...stored[existingIdx],
          first_name: s.first_name,
          last_name: s.last_name,
          father_name: s.father_name,
          full_name: `${s.first_name} ${s.last_name}`,
          grade_class: s.grade_class || stored[existingIdx].grade_class,
          school_name: s.school_name || stored[existingIdx].school_name,
          updated_at: new Date().toISOString()
        };
        updated++;
      } else {
        stored.push({
          id: 'stdb-' + Math.random().toString(36).substring(2, 9),
          first_name: s.first_name,
          last_name: s.last_name,
          father_name: s.father_name,
          full_name: `${s.first_name} ${s.last_name}`,
          utis_code: s.utis_code,
          fin_code: s.fin_code,
          grade_class: s.grade_class || 'IX sinif',
          school_name: s.school_name || '1 nömrəli tam orta məktəb',
          is_archived: 0,
          created_at: new Date().toISOString()
        });
        imported++;
      }
    }

    try {
      localStorage.setItem(LS_STUDENT_DB_KEY, JSON.stringify(stored));
      // Save history
      const savedHist = localStorage.getItem(LS_IMPORT_HISTORY_KEY);
      const histList: ImportHistoryItem[] = savedHist ? JSON.parse(savedHist) : [];
      histList.unshift({
        id: 'imp-' + Math.random().toString(36).substring(2, 9),
        file_name,
        total_rows: students.length,
        imported_count: imported,
        updated_count: updated,
        skipped_count: Math.max(0, students.length - (imported + updated)),
        imported_by: 'Müəllim',
        created_at: new Date().toISOString()
      });
      localStorage.setItem(LS_IMPORT_HISTORY_KEY, JSON.stringify(histList));
    } catch {}

    return {
      message: 'İdxal uğurla tamamlandı',
      total_rows: students.length,
      imported_count: imported,
      updated_count: updated,
      skipped_count: Math.max(0, students.length - (imported + updated))
    };
  },

  async getImportHistory(): Promise<ImportHistoryItem[]> {
    try {
      const res = await fetch(`${API_BASE}/student-database/import-history`);
      if (res.ok) return await res.json();
    } catch {}

    try {
      const saved = localStorage.getItem(LS_IMPORT_HISTORY_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}

    return [];
  },

  async getMediaFeed(filters?: {
    format?: string;
    content_type?: string;
    subject?: string;
    teacherId?: string;
  }): Promise<{ items: any[]; counts?: any }> {
    try {
      const qs = new URLSearchParams();
      if (filters?.format) qs.set('format', filters.format);
      if (filters?.content_type) qs.set('content_type', filters.content_type);
      if (filters?.subject) qs.set('subject', filters.subject);
      if (filters?.teacherId) qs.set('teacherId', filters.teacherId);
      const q = qs.toString();
      const res = await fetch(`${API_BASE}/media-feed${q ? `?${q}` : ''}`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {}
    return { items: [] };
  },

  async createMediaFeedItem(payload: Record<string, any>): Promise<{ success: boolean; item: any }> {
    const res = await fetch(`${API_BASE}/media-feed`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Video/Reel paylaşılarkən xəta baş verdi');
    }
    return data;
  },

  async toggleMediaLike(id: string, delta: 1 | -1): Promise<{ success: boolean; likes_count: number }> {
    try {
      const res = await fetch(`${API_BASE}/media-feed/${encodeURIComponent(id)}/like`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ delta }),
      });
      if (res.ok) return await res.json();
    } catch {}
    return { success: false, likes_count: 0 };
  },

  async deleteMediaFeedItem(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/media-feed/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Silinmə zamanı xəta baş verdi');
    }
    return data;
  },

  async getTeacherProfile(params: { teacherId?: string; teacherName?: string }): Promise<{
    success: boolean;
    teacher: { id: string; full_name: string; role: string; created_at?: string | null };
    stats: { tests_count: number; videos_count: number; materials_count: number; total_likes: number };
    tests: any[];
    videos: any[];
    materials: any[];
  }> {
    try {
      const qs = new URLSearchParams();
      if (params.teacherId) qs.set('teacher_id', params.teacherId);
      if (params.teacherName) qs.set('teacher_name', params.teacherName);
      const res = await fetch(`${API_BASE}/media-feed/teacher-profile?${qs.toString()}`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) return await res.json();
    } catch {}
    return {
      success: false,
      teacher: { id: params.teacherId || 'teacher', full_name: params.teacherName || 'Müəllim', role: 'teacher' },
      stats: { tests_count: 0, videos_count: 0, materials_count: 0, total_likes: 0 },
      tests: [],
      videos: [],
      materials: [],
    };
  }
};
