// src/components/AuthModal.tsx
import React, { useState } from 'react';
import { User } from '../types';
import { api } from '../lib/api';
import { NAKHCHIVAN_DISTRICTS, DISTRICT_SCHOOLS } from '../lib/nakhchivanData';
import { X, Eye, EyeOff, AlertCircle, CheckCircle2, BookOpen, Cpu } from 'lucide-react';
import './authModal.css';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  initialMode?: 'login' | 'register';
  onOpenAdminLogin?: () => void;
}

// Şifrə qaydası: yalnız rəqəmlər, ən azı 6 rəqəm (telefon PIN-i kimi)
const MIN_PASSWORD_DIGITS = 6;
const digitsOnly = (v: string) => v.replace(/\D/g, '');
const isValidPassword = (v: string) => new RegExp(`^\\d{${MIN_PASSWORD_DIGITS},}$`).test(v);
const PASSWORD_RULE_MSG = `Şifrə yalnız rəqəmlərdən ibarət olmalı və ən azı ${MIN_PASSWORD_DIGITS} rəqəm olmalıdır`;

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login',
  onOpenAdminLogin,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'change_password'>(initialMode);
  const [loginRole, setLoginRole] = useState<'teacher' | 'student' | 'admin'>('teacher');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  // Form Fields
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Naxçıvan şəhəri');
  const [school, setSchool] = useState<string>('1 nömrəli tam orta məktəb');
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [demoCodeHint, setDemoCodeHint] = useState<string>('');

  // Forgot Password / First-Login Password Change
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [resetIdentifier, setResetIdentifier] = useState<string>('');
  const [resetCode, setResetCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [pendingStudentUser, setPendingStudentUser] = useState<User | null>(null);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Giriş məlumatı və şifrə daxil edilməlidir');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const res = await api.login(email.trim(), password, loginRole);
      if ((res.user as any).must_change_password) {
        setPendingStudentUser(res.user);
        setSuccessMsg('İlk giriş olduğu üçün zəhmət olmasa yeni şifrə təyin edin.');
        setMode('change_password');
        return;
      }
      setSuccessMsg('Giriş təsdiqləndi! Sistemə qoşulur...');
      setTimeout(() => {
        onSuccess(res.user);
        onClose();
      }, 500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Giriş məlumatları və ya şifrə yanlışdır');
    } finally {
      setLoading(false);
    }
  };

  const handleSendVerification = async () => {
    if (!email.trim() && !phone.trim()) {
      setErrorMsg('Təsdiqləmə kodu üçün əvvəlcə e-poçt və ya telefon daxil edin');
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await api.sendVerificationCode(email.trim(), phone.trim());
      if (res.demo_code) {
        setDemoCodeHint(res.demo_code);
        setVerificationCode(res.demo_code);
      }
      setSuccessMsg(res.message || 'Təsdiqləmə kodu göndərildi');
    } catch (err: any) {
      setErrorMsg(err.message || 'Kod göndərilə bilmədi');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !phone.trim() || !email.trim() || !password) {
      setErrorMsg('Ad, soyad, telefon, e-poçt və şifrə mütləq doldurulmalıdır');
      return;
    }
    if (!isValidPassword(password)) {
      setErrorMsg(PASSWORD_RULE_MSG);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Şifrə və şifrənin təkrarı uyğun gəlmir');
      return;
    }
    if (!verificationCode.trim() || verificationCode.trim().length < 4) {
      setErrorMsg('Təsdiqləmə kodu daxil edilməlidir ("Kod göndər" düyməsini sıxın)');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const res = await api.register({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        full_name: `${firstName.trim()} ${lastName.trim()}`,
        phone: phone.trim(),
        email: email.trim(),
        district: selectedDistrict,
        school: school.trim(),
        password,
        confirm_password: confirmPassword,
        verification_code: verificationCode.trim(),
        role: 'teacher',
      });
      setSuccessMsg(res.message || 'Qeydiyyat tamamlandı! Hesabınız administrator təsdiqinə göndərildi.');
      setPassword('');
      setConfirmPassword('');
      setVerificationCode('');
      setDemoCodeHint('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Qeydiyyat zamanı xəta baş verdi');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setErrorMsg('');
      if (forgotStep === 1) {
        const res = await api.forgotPassword(resetIdentifier.trim());
        if (res.demo_code) {
          setDemoCodeHint(res.demo_code);
        }
        setSuccessMsg(res.message);
        setForgotStep(2);
      } else {
        if (!isValidPassword(newPassword)) {
          setErrorMsg(PASSWORD_RULE_MSG);
          return;
        }
        const res = await api.resetPassword(resetIdentifier.trim(), resetCode.trim(), newPassword);
        setSuccessMsg(res.message);
        setTimeout(() => {
          setMode('login');
          setForgotStep(1);
          setDemoCodeHint('');
          setResetCode('');
          setNewPassword('');
        }, 1200);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Əməliyyat zamanı xəta baş verdi');
    } finally {
      setLoading(false);
    }
  };

  const handleChangeFirstPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPassword(newPassword)) {
      setErrorMsg(PASSWORD_RULE_MSG);
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');
      await api.changePassword(password, newPassword);
      setSuccessMsg('Yeni şifrəniz yadda saxlanıldı! Şəxsi kabinetə yönləndirilir...');
      const updatedUser = pendingStudentUser ? { ...pendingStudentUser, must_change_password: false } : api.getCurrentUser();
      setTimeout(() => {
        if (updatedUser) onSuccess(updatedUser);
        onClose();
      }, 700);
    } catch (err: any) {
      setErrorMsg(err.message || 'Şifrə dəyişdirilə bilmədi');
    } finally {
      setLoading(false);
    }
  };

  // Demo Quick-Logins
  const handleDemoLogin = async (demoEmail: string, demoPass: string, demoRole: 'teacher' | 'student' | 'admin') => {
    setLoginRole(demoRole);
    setEmail(demoEmail);
    setPassword(demoPass);
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await api.login(demoEmail, demoPass, demoRole);
      setSuccessMsg('Sürətli demo girişi təsdiqləndi!');
      setTimeout(() => {
        onSuccess(res.user);
        onClose();
      }, 500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Demo girişi xətası');
    } finally {
      setLoading(false);
    }
  };

  const title =
    mode === 'login' ? 'Sistemə giriş'
    : mode === 'register' ? 'Müəllim qeydiyyatı'
    : mode === 'forgot' ? 'Şifrənin bərpası'
    : 'İlkin şifrəni dəyişin';
  const sub =
    mode === 'login' ? 'Rolunuzu seçin və daxil olun'
    : mode === 'register' ? 'Hesab administrator təsdiqinə göndərilir'
    : mode === 'forgot' ? 'E-poçt və ya telefon ilə bərpa'
    : 'Təhlükəsizlik üçün şəxsi şifrə təyin edin';
  const switchMode = (m: 'login' | 'register') => {
    setMode(m);
    setErrorMsg('');
    setSuccessMsg('');
    setDemoCodeHint('');
  };
  const pwdProps = {
    inputMode: 'numeric' as const,
    pattern: '[0-9]*',
    autoComplete: 'new-password',
    minLength: MIN_PASSWORD_DIGITS,
  };
  const eyeBtn = (
    <button type="button" className="auth-eye" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Şifrəni gizlət' : 'Şifrəni göstər'}>
      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
    </button>
  );

  return (
    <div className="auth-backdrop" onClick={onClose}>
      <div
        className="flex flex-col md:flex-row w-full max-w-[900px] mx-3 rounded-3xl overflow-hidden shadow-2xl border border-white/20 bg-white dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {/* Sol Tərəf: Müəllif Haqqında Təqdimat + Kiber Test İmtahanı */}
        <div className="hidden md:flex md:w-[48%] relative bg-slate-950 shrink-0 flex-col justify-between overflow-hidden">
          <img
            src="/cyber-exam-hero.jpg"
            alt="ATROQ EDUNEXT Platforması"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-slate-950/40" />
          <div className="relative z-10 p-6 flex flex-col justify-end h-full gap-3 text-white">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-lg flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                Müəllif haqqında
              </span>
              <h3 className="text-base font-black text-white leading-snug">
                Rüstəmli Rəşad Kirman oğlu
              </h3>
              <p className="text-[11.5px] font-semibold text-sky-200">
                ATROQ EDUNEXT Platformasının tərtibatçısı və müəllifi.
              </p>
              <p className="text-[11px] text-slate-200/90 leading-relaxed">
                Təhsildə rəqəmsal texnologiyaların, süni intellektin və innovativ qiymətləndirmə sistemlərinin tətbiqi istiqamətində hazırlanmış platforma.
              </p>
              <p className="text-[11px] text-slate-300/90 leading-relaxed">
                Məqsədimiz tədris və qiymətləndirmə prosesini daha rahat, çevik və səmərəli etməkdir.
              </p>
            </div>
          </div>
        </div>

        {/* Sağ Tərəf: Giriş və Qeydiyyat Paneli */}
        <div className="auth flex-1 !w-full !max-w-none !rounded-none !shadow-none !border-0" data-role={loginRole}>
        <div className="auth-head">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0877BD] to-[#0A59F7] text-white flex items-center justify-center shrink-0 shadow-sm relative">
            <BookOpen className="w-4.5 h-4.5" />
            <Cpu className="w-2.5 h-2.5 absolute -bottom-0.5 -right-0.5 bg-slate-900 text-cyan-300 rounded-full p-0.5" />
          </div>
          <div>
            <b>ATROQ EDUNEXT PLATFORMASI</b>
            <small>{title} — {sub}</small>
          </div>
          <button type="button" className="auth-x" onClick={onClose} aria-label="Bağla"><X size={16} /></button>
        </div>

        <div className="auth-body">
          {mode !== 'change_password' && (
            <div className="auth-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'login' || mode === 'forgot'} onClick={() => switchMode('login')}>Daxil ol</button>
              <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => switchMode('register')}>Qeydiyyat</button>
            </div>
          )}

          {errorMsg && <div className="auth-alert err" role="alert"><AlertCircle size={14} /><span>{errorMsg}</span></div>}
          {successMsg && <div className="auth-alert ok" role="status"><CheckCircle2 size={14} /><span>{successMsg}</span></div>}
          {demoCodeHint && <div className="auth-alert">Təsdiqləmə / bərpa kodu: <strong className="auth-code">{demoCodeHint}</strong></div>}

          {mode === 'login' && (
            <form className="auth-form" onSubmit={handleLogin}>
              <div className="auth-seg c2" role="group" aria-label="Hesab növü">
                {([['teacher', 'Müəllim'], ['student', 'Şagird']] as const).map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={loginRole === id} onClick={() => { setLoginRole(id); setErrorMsg(''); }}>{label}</button>
                ))}
              </div>
              <div className="auth-f">
                <label htmlFor="auth-id">{loginRole === 'student' ? 'UTİS kodu və ya e-poçt' : 'E-poçt və ya telefon'}</label>
                <div className="auth-in">
                  <input id="auth-id" type="text" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <div className="auth-f">
                <label htmlFor="auth-pw">Şifrə</label>
                <div className="auth-in">
                  <input id="auth-pw" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                  {eyeBtn}
                </div>
              </div>
              <div className="auth-row">
                <span />
                <button type="button" className="auth-link" onClick={() => { setMode('forgot'); setForgotStep(1); setResetIdentifier(email); setErrorMsg(''); setSuccessMsg(''); }}>Şifrəni unutmusunuz?</button>
              </div>
              <div className="auth-demo">
                <span>Demo:</span>
                <button type="button" className="auth-link" onClick={() => handleDemoLogin('muellim@edunex.az', 'muellim123', 'teacher')}>Müəllim</button>
                <button type="button" className="auth-link" onClick={() => handleDemoLogin('sagird@edunex.az', 'sagird123', 'student')}>Şagird</button>
                <button type="button" className="auth-link" onClick={() => handleDemoLogin('admin@edunex.az', 'admin123', 'admin')}>Admin</button>
              </div>
              <button type="submit" className="auth-btn" disabled={loading}>{loading ? 'Yoxlanılır…' : 'Daxil ol'}</button>
            </form>
          )}

          {mode === 'register' && (
            <form className="auth-form" onSubmit={handleRegister}>
              <div className="auth-grid">
                <div className="auth-f"><label htmlFor="r-fn">Ad</label><div className="auth-in"><input id="r-fn" type="text" required autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div></div>
                <div className="auth-f"><label htmlFor="r-ln">Soyad</label><div className="auth-in"><input id="r-ln" type="text" required autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} /></div></div>
              </div>
              <div className="auth-grid">
                <div className="auth-f"><label htmlFor="r-ph">Telefon</label><div className="auth-in"><input id="r-ph" type="tel" required autoComplete="tel" placeholder="+994 50 123 45 67" value={phone} onChange={(e) => setPhone(e.target.value)} /></div></div>
                <div className="auth-f"><label htmlFor="r-em">E-poçt</label><div className="auth-in"><input id="r-em" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div></div>
              </div>
              <div className="auth-grid">
                <div className="auth-f">
                  <label htmlFor="r-di">Rayon / şəhər</label>
                  <select id="r-di" className="auth-sel" value={selectedDistrict} onChange={(e) => {
                    const d = e.target.value;
                    setSelectedDistrict(d);
                    const list = DISTRICT_SCHOOLS[d];
                    if (list && list.length > 0) setSchool(list[0]);
                  }}>
                    {NAKHCHIVAN_DISTRICTS.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </select>
                </div>
                <div className="auth-f">
                  <label htmlFor="r-sc">Məktəb</label>
                  <select id="r-sc" className="auth-sel" value={school} onChange={(e) => setSchool(e.target.value)}>
                    {(DISTRICT_SCHOOLS[selectedDistrict] || []).map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="auth-grid">
                <div className="auth-f"><label htmlFor="r-pw">Şifrə</label><div className="auth-in"><input id="r-pw" type={showPassword ? 'text' : 'password'} required {...pwdProps} value={password} onChange={(e) => setPassword(digitsOnly(e.target.value))} />{eyeBtn}</div></div>
                <div className="auth-f"><label htmlFor="r-pw2">Şifrənin təkrarı</label><div className="auth-in"><input id="r-pw2" type={showPassword ? 'text' : 'password'} required {...pwdProps} value={confirmPassword} onChange={(e) => setConfirmPassword(digitsOnly(e.target.value))} /></div></div>
              </div>
              <p className="auth-hint">Şifrə: yalnız rəqəmlər, ən azı {MIN_PASSWORD_DIGITS} rəqəm.</p>
              <div className="auth-f">
                <label htmlFor="r-vc">Təsdiqləmə kodu</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <div className="auth-in" style={{ flex: 1 }}><input id="r-vc" className="auth-code" type="text" required value={verificationCode} onChange={(e) => setVerificationCode(e.target.value)} /></div>
                  <button type="button" className="auth-btn sec" onClick={handleSendVerification} disabled={loading}>Kod göndər</button>
                </div>
              </div>
              <button type="submit" className="auth-btn" disabled={loading}>{loading ? 'Göndərilir…' : 'Qeydiyyatdan keç'}</button>
            </form>
          )}

          {mode === 'forgot' && (
            <form className="auth-form" onSubmit={handleForgotSubmit}>
              <div className="auth-f">
                <label htmlFor="f-id">E-poçt və ya telefon</label>
                <div className="auth-in"><input id="f-id" type="text" required value={resetIdentifier} onChange={(e) => setResetIdentifier(e.target.value)} /></div>
              </div>
              {forgotStep === 2 && (
                <>
                  <div className="auth-f">
                    <label htmlFor="f-code">Bərpa kodu</label>
                    <div className="auth-in"><input id="f-code" className="auth-code" type="text" required value={resetCode} onChange={(e) => setResetCode(e.target.value)} /></div>
                  </div>
                  <div className="auth-f">
                    <label htmlFor="f-pw">Yeni şifrə (ən azı {MIN_PASSWORD_DIGITS} rəqəm)</label>
                    <div className="auth-in"><input id="f-pw" type={showPassword ? 'text' : 'password'} required {...pwdProps} value={newPassword} onChange={(e) => setNewPassword(digitsOnly(e.target.value))} />{eyeBtn}</div>
                  </div>
                </>
              )}
              <button type="button" className="auth-link" style={{ alignSelf: 'flex-start' }} onClick={() => { setMode('login'); setForgotStep(1); setDemoCodeHint(''); setErrorMsg(''); }}>← Giriş səhifəsinə qayıt</button>
              <button type="submit" className="auth-btn" disabled={loading}>{loading ? 'Gözləyin…' : forgotStep === 1 ? 'Bərpa kodu göndər' : 'Şifrəni yenilə'}</button>
            </form>
          )}

          {mode === 'change_password' && (
            <form className="auth-form" onSubmit={handleChangeFirstPassword}>
              <div className="auth-f">
                <label htmlFor="c-pw">Yeni şifrə (ən azı {MIN_PASSWORD_DIGITS} rəqəm)</label>
                <div className="auth-in"><input id="c-pw" type={showPassword ? 'text' : 'password'} required {...pwdProps} value={newPassword} onChange={(e) => setNewPassword(digitsOnly(e.target.value))} />{eyeBtn}</div>
              </div>
              <p className="auth-hint">Yalnız rəqəmlər, məsələn: 482916</p>
              <button type="submit" className="auth-btn" disabled={loading}>{loading ? 'Saxlanılır…' : 'Şifrəni saxla və daxil ol'}</button>
            </form>
          )}
        </div>

        <div className="auth-foot flex items-center justify-between gap-2">
          <span>© 2026 ATROQ EDUNEXT PLATFORMASI</span>
          {onOpenAdminLogin && (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="text-[11px] font-semibold text-[#0877BD] dark:text-sky-400 hover:underline cursor-pointer"
            >
              Administrator girişi
            </button>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};
