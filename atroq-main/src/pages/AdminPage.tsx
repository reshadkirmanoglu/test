// src/pages/AdminPage.tsx
import React, { useState, useEffect } from 'react';
import { User, ActivationCode, AuditLog } from '../types';
import { api } from '../lib/api';
import { PRO_PACKAGES } from '../lib/constants';
import * as XLSX from 'xlsx';
import {
  Shield,
  Key,
  Users,
  CreditCard,
  History,
  TrendingUp,
  Search,
  Plus,
  CheckCircle,
  XCircle,
  Clock,
  Power,
  RefreshCw,
  Copy,
  Check,
  AlertCircle,
  BarChart3,
  Trash2,
} from 'lucide-react';

interface AdminPageProps {
  currentUser: User;
  externalTab?: string;
  onNavigateTab?: (tab: string) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({ currentUser, externalTab, onNavigateTab }) => {
  const [activeTab, setActiveTab] = useState<'users' | 'pending' | 'paid_tests' | 'payments' | 'sales' | 'codes' | 'stats' | 'audit'>('users');
  const [paidRequests, setPaidRequests] = useState<any[]>([]);

  useEffect(() => {
    if (!externalTab) return;
    const map: Record<string, 'users' | 'pending' | 'payments' | 'sales' | 'codes' | 'stats' | 'audit'> = {
      users: 'users',
      pending: 'pending',
      packages: 'payments',
      subscriptions: 'sales',
      activation_codes: 'codes',
      stats: 'stats',
      audit: 'audit',
    };
    if (map[externalTab]) {
      setActiveTab(map[externalTab]);
    }
  }, [externalTab]);
  const [salesData, setSalesData] = useState<any | null>(null);
  const [salesSearch, setSalesSearch] = useState<string>('');
  const [salesFrom, setSalesFrom] = useState<string>('');
  const [salesTo, setSalesTo] = useState<string>('');
  const [salesStatus, setSalesStatus] = useState<string>('all');
  const [users, setUsers] = useState<User[]>([]);
  const [codes, setCodes] = useState<ActivationCode[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchUser, setSearchUser] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'inactive'>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'teacher' | 'student' | 'admin'>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Modal: Generate Codes
  const [showGenModal, setShowGenModal] = useState<boolean>(false);
  const [genDuration, setGenDuration] = useState<number>(1);
  const [genCount, setGenCount] = useState<number>(5);

  // Modal: Add User
  const [showAddUser, setShowAddUser] = useState<boolean>(false);
  const [newEmail, setNewEmail] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [newFullName, setNewFullName] = useState<string>('');
  const [newPhone, setNewPhone] = useState<string>('');
  const [newRole, setNewRole] = useState<'teacher' | 'student' | 'admin'>('teacher');
  const [newIsPro, setNewIsPro] = useState<boolean>(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersData, codesData, logsData, statsData, paymentsData, packagesData, paidData] = await Promise.all([
        api.getUsers().catch(() => []),
        api.getActivationCodes().catch(() => []),
        api.getAuditLogs().catch(() => []),
        api.getAdminStats().catch(() => null),
        api.getAdminPayments().catch(() => []),
        api.getPackages().catch(() => []),
        api.getPaidRequests().catch(() => [])
      ]);
      setUsers(usersData || []);
      setCodes(codesData || []);
      setAuditLogs(logsData || []);
      setStats(statsData || null);
      setPayments(paymentsData || []);
      setPackages(packagesData || []);
      setPaidRequests(paidData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadSales = async () => {
    try {
      const data = await api.getAdminSales({
        search: salesSearch,
        from: salesFrom,
        to: salesTo,
        status: salesStatus
      });
      setSalesData(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
    loadSales();
  }, []);

  useEffect(() => {
    if (activeTab === 'sales') loadSales();
  }, [activeTab, salesSearch, salesFrom, salesTo, salesStatus]);

  const handleExportSalesExcel = () => {
    const rows = salesData?.purchases || [];
    if (rows.length === 0) {
      alert('İxrac etmək üçün satış qeydi yoxdur');
      return;
    }
    const formatted = rows.map((p: any, i: number) => ({
      '№': i + 1,
      'Əməliyyat ID': p.transaction_id,
      'Şagird': p.student_name,
      'E-poçt': p.student_email,
      'Test': p.test_title,
      'Məbləğ (AZN)': p.amount_azn,
      'Ödəniş Üsulu': p.payment_method,
      'Status': p.status,
      'Tarix': p.created_at ? new Date(p.created_at).toLocaleString('az-AZ') : ''
    }));
    const ws = XLSX.utils.json_to_sheet(formatted);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Satışlar');
    XLSX.writeFile(wb, `BILORA_Satislar_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleApproveTeacher = async (userId: string, action: 'approve' | 'reject' | 'deactivate') => {
    try {
      await api.approveTeacher(userId, action);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Əməliyyat uğursuz oldu');
    }
  };

  const handlePaidReview = async (testId: string, action: 'approve' | 'reject') => {
    try {
      await api.reviewPaidTest(testId, action);
      setPaidRequests(await api.getPaidRequests());
    } catch (err: any) {
      alert(err.message || 'Əməliyyat uğursuz oldu');
    }
  };

  const handleDeleteUser = async (u: User) => {
    if (!window.confirm(`${u.full_name} hesabı silinsin? Bu əməliyyat geri qaytarılmır.`)) return;
    try {
      await api.deleteUser(u.id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Silinmədi');
    }
  };

  const handleApprovePayment = async (paymentId: string, action: 'approve' | 'reject') => {
    try {
      await api.approveAdminPayment(paymentId, action);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Ödəniş əməliyyatı uğursuz oldu');
    }
  };

  const handleToggleUserStatus = async (user: User) => {
    try {
      const nextStatus = user.status === 'active' ? 'inactive' : 'active';
      await api.updateUser(user.id, {
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
        school: user.school,
        status: nextStatus,
        is_pro: user.is_pro,
        pro_expires_at: user.pro_expires_at
      });
      loadData();
    } catch {
      alert('Status dəyişdirilərkən xəta');
    }
  };

  const handleExtendUserPro = async (user: User, months: number) => {
    try {
      const now = new Date();
      let baseDate = now;
      if (user.is_pro && user.pro_expires_at && new Date(user.pro_expires_at) > now) {
        baseDate = new Date(user.pro_expires_at);
      }
      const newExp = new Date(baseDate);
      newExp.setMonth(newExp.getMonth() + months);

      await api.updateUser(user.id, {
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
        school: user.school,
        status: user.status,
        is_pro: true,
        pro_expires_at: newExp.toISOString()
      });
      alert(`${user.full_name} üçün PRO müddəti ${months} ay uzadıldı`);
      loadData();
    } catch {
      alert('Xəta baş verdi');
    }
  };

  const handleGenerateCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.generateActivationCodes(genDuration, genCount);
      setShowGenModal(false);
      loadData();
    } catch (err) {
      alert('Kod yaradılarkən xəta');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createUser({
        email: newEmail.trim(),
        password: newPassword.trim(),
        full_name: newFullName.trim(),
        phone: newPhone.trim(),
        role: newRole,
        is_pro: newIsPro,
        duration_months: 12
      });
      setShowAddUser(false);
      setNewEmail('');
      setNewPassword('');
      setNewFullName('');
      setNewPhone('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'İstifadəçi yaradılarkən xəta');
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const pendingTeachers = users.filter(u => u.status === 'pending');
  const pendingPayments = payments.filter(p => p.status === 'pending');
  const pendingPaid = paidRequests.filter((r) => r.paid_review === 'pending').length;

  const filteredUsers = users.filter(u => {
    const matchesSearch =
      u.full_name.toLowerCase().includes(searchUser.toLowerCase()) ||
      u.email.toLowerCase().includes(searchUser.toLowerCase()) ||
      (u.phone && u.phone.includes(searchUser));
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesStatus && matchesRole;
  });

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 pb-2">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 grid place-items-center rounded-2xl bg-[#1677FF]/10 dark:bg-[#60A9FF]/15 text-[#1677FF] dark:text-[#60A9FF]">
            <Shield className="w-6 h-6" strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Administrator paneli</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              İstifadəçilər, müəllim təsdiqi, ödənişli testlər, ödənişlər və audit jurnalı
            </p>
          </div>
        </div>

        {/* Tab switch */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#111B2E] rounded-full border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] text-xs font-semibold text-slate-600 dark:text-slate-300" role="tablist">
          {([
            ['users', `İstifadəçilər (${users.length})`, 0],
            ['pending', 'Təsdiq gözləyənlər', pendingTeachers.length],
            ['paid_tests', 'Ödənişli testlər', pendingPaid],
            ['payments', 'Paket ödənişləri', pendingPayments.length],
            ['sales', 'Satışlar', 0],
            ['codes', 'Aktivasiya kodları', 0],
            ['stats', 'Statistika', 0],
            ['audit', 'Audit jurnalı', 0],
          ] as const).map(([key, label, badge]) => (
            <button
              key={key}
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => setActiveTab(key)}
              className={`h-8 px-3.5 rounded-full flex items-center gap-1.5 cursor-pointer transition-[background-color,color] active:scale-[.975] ${
                activeTab === key ? 'bg-[#1677FF] text-white shadow-[0_6px_16px_-8px_rgba(22,119,255,0.8)]' : 'hover:bg-[#F3F7FD] dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{label}</span>
              {badge > 0 && (
                <span className={`min-w-[18px] h-[18px] px-1 grid place-items-center rounded-full text-[10px] font-bold ${activeTab === key ? 'bg-white text-[#1677FF]' : 'bg-amber-500 text-white'}`}>{badge}</span>
              )}
            </button>
          ))}
          <button
            onClick={() => onNavigateTab ? onNavigateTab('admin_statistical_upload') : null}
            className="h-8 px-3.5 rounded-full text-[#1677FF] dark:text-[#60A9FF] hover:bg-[#1677FF]/10 transition-[background-color] flex items-center gap-1.5 cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            <span>Statistik Excel idxalı</span>
          </button>
        </div>
      </div>

      {/* TAB: PAID TEST REQUESTS */}
      {activeTab === 'paid_tests' && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Müəllimlər testi ödənişli (5 AZN) etmək istəyəndə istək buraya düşür. Təsdiqləməyincə test pulsuz qalır və mağazada satılmır.
          </p>
          {paidRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E6EFFA] dark:border-[rgba(148,184,238,0.2)] bg-white dark:bg-[#111B2E] p-10 text-center text-sm text-slate-500">
              Hələ ödənişli test istəyi yoxdur.
            </div>
          ) : (
            paidRequests.map((r) => (
              <div key={r.id} className="rounded-2xl border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] bg-white dark:bg-[#111B2E] p-4 flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-[220px]">
                  <div className="font-bold text-slate-900 dark:text-white">{r.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {r.teacher_name || 'Naməlum müəllim'} · {r.subject || 'Fənn yoxdur'} · {r.total_questions || 0} sual
                  </div>
                  {r.description && <div className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">{r.description}</div>}
                </div>
                <span className={`px-2.5 h-6 grid place-items-center rounded-full text-[11px] font-bold ${
                  r.paid_review === 'pending' ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                  : r.paid_review === 'approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                }`}>
                  {r.paid_review === 'pending' ? 'Gözləyir' : r.paid_review === 'approved' ? 'Satışda · 5 AZN' : 'Rədd edilib'}
                </span>
                <div className="flex gap-2">
                  {r.paid_review !== 'approved' && (
                    <button onClick={() => handlePaidReview(r.id, 'approve')} className="h-9 px-4 rounded-full bg-[#1677FF] hover:bg-[#0F66E6] text-white text-xs font-bold cursor-pointer active:scale-[.975] transition-[background-color,transform]">
                      Təsdiqlə
                    </button>
                  )}
                  {r.paid_review !== 'rejected' && (
                    <button onClick={() => handlePaidReview(r.id, 'reject')} className="h-9 px-4 rounded-full border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.2)] text-slate-700 dark:text-slate-200 hover:bg-[#F3F7FD] dark:hover:bg-white/5 text-xs font-bold cursor-pointer active:scale-[.975] transition-[background-color,transform]">
                      {r.paid_review === 'approved' ? 'Satışdan çıxar' : 'Rədd et'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: TEST SALES & PAYMENTS */}
      {activeTab === 'sales' && (
        <div className="flex flex-col gap-5">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="atroq-card p-4">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Ümumi Satılmış Test</span>
              <strong className="text-2xl font-black text-slate-900 dark:text-white mt-1 block">
                {salesData?.summary?.total_sold_count || 0}
              </strong>
            </div>
            <div className="atroq-card p-4">
              <span className="text-[10px] font-bold uppercase text-emerald-600 block">Ümumi Ödəniş Məbləği</span>
              <strong className="text-2xl font-black text-emerald-600 mt-1 block">
                {salesData?.summary?.total_revenue_azn || 0} AZN
              </strong>
            </div>
            <div className="atroq-card p-4">
              <span className="text-[10px] font-bold uppercase text-sky-600 block">Günlük Satış</span>
              <strong className="text-2xl font-black text-sky-600 mt-1 block">
                {salesData?.summary?.today_sales_count || 0} ({salesData?.summary?.today_revenue_azn || 0} AZN)
              </strong>
            </div>
            <div className="atroq-card p-4">
              <span className="text-[10px] font-bold uppercase text-indigo-600 block">Aylıq Satış</span>
              <strong className="text-2xl font-black text-indigo-600 mt-1 block">
                {salesData?.summary?.monthly_sales_count || 0} ({salesData?.summary?.monthly_revenue_azn || 0} AZN)
              </strong>
            </div>
          </div>

          {/* Sales by Test */}
          {(salesData?.sales_by_test || []).length > 0 && (
            <div className="atroq-card p-4">
              <h3 className="text-xs font-black uppercase text-slate-600 dark:text-slate-300 mb-2">Testlər üzrə Satış Sayı</h3>
              <div className="flex flex-wrap gap-2">
                {salesData.sales_by_test.map((t: any) => (
                  <div key={t.test_id} className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs">
                    <strong className="text-slate-900 dark:text-white">{t.test_title}</strong>:{' '}
                    <span className="text-emerald-600 font-bold">{t.count} ədəd ({t.revenue_azn} AZN)</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filters & Excel Export */}
          <div className="atroq-card p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={salesSearch}
                onChange={(e) => setSalesSearch(e.target.value)}
                placeholder="Şagird, test və ya TXN ID..."
                className="atroq-input text-xs w-48"
              />
              <input type="date" value={salesFrom} onChange={(e) => setSalesFrom(e.target.value)} className="atroq-input text-xs w-auto" />
              <input type="date" value={salesTo} onChange={(e) => setSalesTo(e.target.value)} className="atroq-input text-xs w-auto" />
              <select value={salesStatus} onChange={(e) => setSalesStatus(e.target.value)} className="atroq-input text-xs w-auto">
                <option value="all">Bütün statuslar</option>
                <option value="paid">Ödənilib (paid)</option>
                <option value="pending">Gözləmədə (pending)</option>
                <option value="failed">Uğursuz (failed)</option>
              </select>
            </div>
            <button onClick={handleExportSalesExcel} className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer">
              Excel-ə İxrac Et (.xlsx)
            </button>
          </div>

          {/* Purchases Table */}
          <div className="atroq-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-white/10 text-slate-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Əməliyyat ID</th>
                    <th className="py-3 px-4">Şagird</th>
                    <th className="py-3 px-4">Test</th>
                    <th className="py-3 px-4">Məbləğ</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Tarix</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {(salesData?.purchases || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">Satış / ödəniş qeydi tapılmadı.</td>
                    </tr>
                  ) : (
                    salesData.purchases.map((p: any) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-mono text-[11px] text-indigo-600 dark:text-[#60A9FF] font-bold">{p.transaction_id}</td>
                        <td className="py-3 px-4">
                          <strong className="block">{p.student_name}</strong>
                          <span className="text-[10px] text-slate-400">{p.student_email}</span>
                        </td>
                        <td className="py-3 px-4 font-medium">{p.test_title}</td>
                        <td className="py-3 px-4 font-bold text-emerald-600">{p.amount_azn} AZN</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                            p.status === 'failed' ? 'bg-rose-100 text-rose-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {p.created_at ? new Date(p.created_at).toLocaleString('az-AZ') : '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PENDING TEACHERS */}
      {activeTab === 'pending' && (
        <div className="atroq-card overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Təsdiq Gözləyən Müəllimlər</h3>
              <p className="text-xs text-slate-500">Yeni qeydiyyatdan keçmiş müəllim hesablarını yoxlayın və aktivləşdirin</p>
            </div>
            <button onClick={loadData} className="px-3 py-1.5 text-xs font-bold bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer">
              Yenilə
            </button>
          </div>
          {pendingTeachers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">Hazırda təsdiq gözləyən müəllim yoxdur.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-white/10 text-slate-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Ad Soyad</th>
                    <th className="py-3 px-4">E-poçt / Telefon</th>
                    <th className="py-3 px-4">Rayon / Məktəb</th>
                    <th className="py-3 px-4 text-right">Əməliyyat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {pendingTeachers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{u.full_name}</td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-[11px]">{u.email}</div>
                        <div className="text-slate-500">{u.phone || '-'}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{u.school || '-'}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleApproveTeacher(u.id, 'approve')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] cursor-pointer"
                        >
                          Təsdiqlə (Aktiv et)
                        </button>
                        <button
                          onClick={() => handleApproveTeacher(u.id, 'reject')}
                          className="px-3 py-1.5 bg-rose-600/15 hover:bg-rose-600/25 text-rose-600 rounded-lg font-bold text-[11px] cursor-pointer"
                        >
                          Rədd et
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: PAYMENTS & PACKAGES */}
      {activeTab === 'payments' && (
        <div className="flex flex-col gap-6">
          {/* Packages Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(packages.length > 0 ? packages : PRO_PACKAGES.map(p => ({ id: `pkg-${p.months}`, name: p.label, duration_months: p.months, price_azn: p.price }))).map((pkg: any) => (
              <div key={pkg.id} className="atroq-card p-4 flex flex-col gap-1 border border-slate-200 dark:border-white/10">
                <span className="text-[10px] font-bold uppercase text-[#1677FF] dark:text-[#60A9FF]">Premium Paket</span>
                <strong className="text-base text-slate-900 dark:text-white">{pkg.name}</strong>
                <span className="text-xl font-black text-emerald-600">{pkg.price_azn} AZN</span>
                <span className="text-[11px] text-slate-500">Müddət: {pkg.duration_months} ay • Limitsiz AI, PDF, OMR</span>
              </div>
            ))}
          </div>

          {/* Payments List */}
          <div className="atroq-card overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-white/10">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Ödəniş Sorğuları</h3>
            </div>
            {payments.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">Hələ heç bir ödəniş sorğusu yoxdur.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-white/10 text-slate-500 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-3 px-4">İstifadəçi</th>
                      <th className="py-3 px-4">Paket</th>
                      <th className="py-3 px-4">Məbləğ</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Əməliyyat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {payments.map((p: any) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <strong className="block">{p.user_name}</strong>
                          <span className="text-[10px] text-slate-400">{p.user_email}</span>
                        </td>
                        <td className="py-3 px-4">{p.package_name} ({p.duration_months} ay)</td>
                        <td className="py-3 px-4 font-bold text-emerald-600">{p.amount_azn} AZN</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                            p.status === 'rejected' ? 'bg-rose-100 text-rose-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {p.status === 'approved' ? 'Təsdiqlənib' : p.status === 'rejected' ? 'Rədd edilib' : 'Gözləmədə'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5">
                          {p.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApprovePayment(p.id, 'approve')}
                                className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-bold text-[11px] cursor-pointer"
                              >
                                Təsdiqlə (PRO Aktiv et)
                              </button>
                              <button
                                onClick={() => handleApprovePayment(p.id, 'reject')}
                                className="px-2.5 py-1 bg-rose-600/15 text-rose-600 rounded-lg font-bold text-[11px] cursor-pointer"
                              >
                                Rədd et
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: USERS */}
      {activeTab === 'users' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  placeholder="İstifadəçi adı, email və ya telefon..."
                  className="atroq-input pl-9 text-xs"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as any)}
                className="atroq-input text-xs w-auto"
              >
                <option value="all">Bütün rollar</option>
                <option value="teacher">Müəllimlər</option>
                <option value="student">Şagirdlər</option>
                <option value="admin">Administratorlar</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="atroq-input text-xs w-auto"
              >
                <option value="all">Bütün statuslar</option>
                <option value="pending">Gözləmədə</option>
                <option value="active">Aktiv</option>
                <option value="inactive">Deaktiv</option>
              </select>
            </div>

            <button
              onClick={() => setShowAddUser(true)}
              className="atroq-btn-primary text-xs"
            >
              <Plus className="w-4 h-4" />
              Yeni İstifadəçi Əlavə Et
            </button>
          </div>

          <div className="atroq-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">İstifadəçi</th>
                    <th className="py-3 px-4">Rol</th>
                    <th className="py-3 px-4">Telefon</th>
                    <th className="py-3 px-4">PRO Statusu</th>
                    <th className="py-3 px-4">Bitmə Tarixi</th>
                    <th className="py-3 px-4 text-center">Hesab Statusu</th>
                    <th className="py-3 px-4 text-right">Əməliyyatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {filteredUsers.map((u) => {
                    const isPro = u.is_pro;
                    const isActive = u.status === 'active';
                    const isPending = u.status === 'pending';
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4">
                          <strong className="text-slate-900 dark:text-white block">{u.full_name}</strong>
                          <span className="text-[10px] text-slate-400 font-mono">{u.email}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="capitalize font-semibold text-slate-700 dark:text-slate-300">
                            {u.role === 'admin' ? 'Administrator' : u.role === 'teacher' ? 'Müəllim' : 'Şagird'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{u.phone || '-'}</td>
                        <td className="py-3 px-4">
                          {isPro ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                              PRO Aktiv
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                              Standart (Demo)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-[11px]">
                          {u.pro_expires_at ? new Date(u.pro_expires_at).toLocaleDateString('az-AZ') : '-'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            isPending
                              ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                              : isActive
                                ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                : 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                          }`}>
                            {isPending ? 'Gözləmədə' : isActive ? 'Aktiv' : 'Deaktiv'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {isPending && (
                              <button
                                onClick={() => handleApproveTeacher(u.id, 'approve')}
                                className="px-2 py-1 bg-emerald-600 text-white rounded font-bold text-[11px] cursor-pointer"
                              >
                                Təsdiqlə
                              </button>
                            )}
                            <button
                              onClick={() => handleExtendUserPro(u, 3)}
                              className="px-2 py-1 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 rounded font-bold text-[11px] border border-amber-200 dark:border-amber-800 cursor-pointer"
                              title="+3 Ay PRO Uzat"
                            >
                              +3 Ay
                            </button>
                            <button
                              onClick={() => handleToggleUserStatus(u)}
                              className={`p-1.5 rounded transition-colors cursor-pointer ${
                                isActive ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50' : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                              }`}
                              title={isActive ? 'Hesabı Deaktiv Et' : 'Hesabı Aktivləşdir'}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            {u.role !== 'admin' && (
                              <button
                                onClick={() => handleDeleteUser(u)}
                                className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                                title="Hesabı sil"
                                aria-label={`${u.full_name} hesabını sil`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ACTIVATION CODES (Section XV & XVI) */}
      {activeTab === 'codes' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">PRO Aktivasiya Kodları</h3>
              <p className="text-xs text-slate-400">Yaradılmış bütün unikal kodlar və istifadə vəziyyətləri</p>
            </div>

            <button
              onClick={() => setShowGenModal(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-[background-color,color,border-color,box-shadow,transform]"
            >
              <Key className="w-4 h-4" />
              Yeni Kodlar Generasiya Et
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Kod</th>
                    <th className="py-3 px-4">Müddət</th>
                    <th className="py-3 px-4">Məbləğ</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4">İstifadəçi</th>
                    <th className="py-3 px-4">İstifadə Tarixi</th>
                    <th className="py-3 px-4 text-right">Kopyala</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {codes.map((c) => {
                    const isUsed = c.is_used === 1;
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 font-bold text-indigo-700 font-mono">{c.code}</td>
                        <td className="py-3 px-4 font-sans font-semibold text-slate-700">{c.duration_months} ay</td>
                        <td className="py-3 px-4 font-sans font-bold text-slate-900">{c.amount_azn} AZN</td>
                        <td className="py-3 px-4 text-center font-sans">
                          <span className={`inline-block px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            isUsed ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {isUsed ? 'İstifadə olunub' : 'Aktiv (İstifadəsiz)'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-sans text-slate-600">{c.used_by_name || '-'}</td>
                        <td className="py-3 px-4 font-sans text-slate-400 text-[11px]">
                          {c.used_at ? new Date(c.used_at).toLocaleDateString('az-AZ') : '-'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleCopy(c.code)}
                            className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800"
                            title="Kopyala"
                          >
                            {copiedCode === c.code ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PLATFORM STATS */}
      {activeTab === 'stats' && stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Ümumi İstifadəçi</span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">{stats.total_users}</span>
            <span className="text-[11px] text-amber-600 font-semibold mt-0.5 block">{stats.pro_users} PRO abunəçi</span>
          </div>

          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Yaradılmış Testlər</span>
            <span className="text-2xl font-black text-indigo-700 mt-1 block">{stats.total_tests}</span>
            <span className="text-[11px] text-slate-500 mt-0.5 block">Sistemdə aktiv</span>
          </div>

          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sual Bankında Cəmi</span>
            <span className="text-2xl font-black text-violet-700 mt-1 block">{stats.total_questions}</span>
            <span className="text-[11px] text-slate-500 mt-0.5 block">Sual mövcuddur</span>
          </div>

          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Keçirilən İmtahanlar</span>
            <span className="text-2xl font-black text-emerald-600 mt-1 block">{stats.completed_exams}</span>
            <span className="text-[11px] text-slate-500 mt-0.5 block">Şagird sessiyası</span>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS (Section XVIII & XV) */}
      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm">Təhlükəsizlik və Əməliyyat Jurnalı</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Tarix</th>
                  <th className="py-3 px-4">İstifadəçi</th>
                  <th className="py-3 px-4">Əməliyyat</th>
                  <th className="py-3 px-4">Təfərrüat</th>
                  <th className="py-3 px-4">IP Ünvan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {new Date(log.created_at).toLocaleString('az-AZ')}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800">{log.user_name}</td>
                    <td className="py-3 px-4 font-semibold text-indigo-700">{log.action}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{log.details}</td>
                    <td className="py-3 px-4 text-slate-400 font-mono text-[10px]">{log.ip_address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Generate Codes */}
      {showGenModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="font-bold text-slate-900 text-base mb-3">Yeni Aktivasiya Kodları Generasiyası</h3>
            <form onSubmit={handleGenerateCodes} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Paket Müddəti:</label>
                <select
                  value={genDuration}
                  onChange={(e) => setGenDuration(parseInt(e.target.value))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-bold"
                >
                  <option value={1}>1 Aylıq Paket (7 AZN)</option>
                  <option value={3}>3 Aylıq Paket (20 AZN)</option>
                  <option value={6}>6 Aylıq Paket (40 AZN)</option>
                  <option value={12}>12 Aylıq Paket (60 AZN)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Yaradılacaq Kod Sayı:</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={genCount}
                  onChange={(e) => setGenCount(parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-bold"
                />
              </div>

              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setShowGenModal(false)}
                  className="w-1/2 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold text-xs"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs shadow"
                >
                  Generasiya Et
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add User */}
      {showAddUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="font-bold text-slate-900 text-base mb-3">Yeni İstifadəçi Əlavə Et</h3>
            <form onSubmit={handleCreateUser} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Ad və Soyad:</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Məsələn: Rəşad Əliyev"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Email:</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="email@atroq.edu.az"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Şifrə:</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 simvol"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Rol:</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as any)}
                    className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    <option value="teacher">Müəllim</option>
                    <option value="student">Şagird</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">PRO Hesab:</label>
                  <label className="flex items-center gap-2 mt-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={newIsPro}
                      onChange={(e) => setNewIsPro(e.target.checked)}
                      className="rounded text-indigo-600 w-4 h-4"
                    />
                    <span>1 İllik PRO verilsin</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUser(false)}
                  className="w-1/2 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold text-xs"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs shadow"
                >
                  Əlavə Et
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
