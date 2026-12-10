// src/components/AdminAuthModal.tsx
import React, { useState } from 'react';
import { User } from '../types';
import { api } from '../lib/api';
import { ShieldCheck, Mail, Lock, X, AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';

interface AdminAuthModalProps {
  onSuccess: (adminUser: User) => void;
  onClose: () => void;
}

const field =
  'w-full h-11 pl-10 pr-3 text-sm rounded-xl bg-[#F3F7FD] dark:bg-[#0D1526] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.18)] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1677FF] dark:focus:border-[#60A9FF] focus:ring-4 focus:ring-[#1677FF]/10 transition-[border-color,box-shadow]';

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({ onSuccess, onClose }) => {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [show, setShow] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('E-poçt və şifrəni daxil edin');
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await api.login(email.trim(), password, 'admin');
      if (res.user.role === 'admin') {
        onSuccess(res.user);
        onClose();
      } else {
        setErrorMsg('Bu hesabın administrator səlahiyyəti yoxdur');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'E-poçt və ya şifrə yanlışdır');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="admin-login-title">
      <div className="fixed inset-0 bg-[#0D1526]/45 dark:bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-[400px] rounded-[28px] bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] shadow-[0_30px_80px_-30px_rgba(22,119,255,0.45)] p-7 text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Bağla"
          className="absolute top-4 right-4 w-9 h-9 grid place-items-center rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-[#F3F7FD] dark:hover:bg-white/5 transition-[background-color,color] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-12 h-12 rounded-2xl grid place-items-center bg-[#1677FF]/10 dark:bg-[#60A9FF]/15 text-[#1677FF] dark:text-[#60A9FF] mb-5">
          <ShieldCheck className="w-6 h-6" strokeWidth={1.8} />
        </div>
        <h3 id="admin-login-title" className="text-[22px] font-extrabold tracking-tight">Administrator girişi</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-6">Platformanı idarə etmək üçün admin hesabınızla daxil olun.</p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleAdminLogin} className="flex flex-col gap-3">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300" htmlFor="admin-email">E-poçt</label>
          <div className="relative -mt-1.5">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input id="admin-email" type="email" autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@bilora.az" className={field} />
          </div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1" htmlFor="admin-pass">Şifrə</label>
          <div className="relative -mt-1.5">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input id="admin-pass" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Şifrə" className={`${field} pr-11`} />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-[color]"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-3 h-11 w-full rounded-full bg-[#1677FF] hover:bg-[#0F66E6] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_10px_24px_-10px_rgba(22,119,255,0.7)] active:scale-[.975] transition-[background-color,transform] cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Yoxlanılır…' : 'Daxil ol'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
};
