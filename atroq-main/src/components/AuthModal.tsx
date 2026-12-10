// src/components/AuthModal.tsx
import { BiloraMark } from './BiloraMark';
import React, { useEffect, useState } from 'react';
import { User } from '../types';
import { api } from '../lib/api';
import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../lib/supabase';
import { NAKHCHIVAN_DISTRICTS, DISTRICT_SCHOOLS } from '../lib/nakhchivanData';
import { X, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowLeft, ArrowRight, GraduationCap, BookOpen, Sparkles, ShieldCheck, Calculator, FlaskConical, Globe2, Atom, Languages, Landmark, Check, Loader2, BarChart3, Plus, Mic, SendHorizontal, Settings2, UserPlus, Quote } from 'lucide-react';
import './authModal.css';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  initialMode?: 'login' | 'register';
  onOpenAdminLogin?: () => void;
  /** false: full-screen sign-in gate that cannot be closed (no X, no backdrop close). */
  dismissible?: boolean;
}

// Şifrə qaydası: yalnız rəqəmlər, ən azı 6 rəqəm (telefon PIN-i kimi)
const MIN_PASSWORD_DIGITS = 6;
const digitsOnly = (v: string) => v.replace(/\D/g, '');
const isValidPassword = (v: string) => new RegExp(`^\\d{${MIN_PASSWORD_DIGITS},}$`).test(v);
const ROLE_OPTIONS = [
  { id: 'teacher' as const, label: 'Müəllim', Icon: GraduationCap },
  { id: 'student' as const, label: 'Şagird', Icon: BookOpen },
];
const OAUTH_ROLE_KEY = 'bilora_oauth_role';
const OAUTH_RETURN_FLAG = 'oauth';

// Rəsmi brend nişanları (Lucide-də brend ikonları yoxdur)
const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
  </svg>
);
const AppleMark = () => (
  <svg width="17" height="17" viewBox="0 0 384 512" aria-hidden="true" fill="currentColor">
    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/>
  </svg>
);

// Sağ panel: platformanın real imkanları (uydurma rəy və ad yoxdur)
const SHOWCASE = [
  { text: 'Riyaziyyatdan ədəbiyyata qədər bütün fənlər üzrə testlər, DİM və ARTİ formatında, bir platformada.', caption: 'Fənlər və formatlar' },
  { text: 'Mövzunu yazın, AI köməkçisi sualları, cavabları və izahları bir neçə saniyədə hazırlasın.', caption: 'AI test yaradıcısı' },
  { text: 'Sual bankından testə, testdən nəticəyə: hər addım avtomatik, hər şagirdin inkişafı qrafikdə.', caption: 'Test və nəticə axını' },
];

const FLOW_STEPS = ['Mövzu seçilir', 'Sual bankı', 'Test hazırlanır', 'Şagirdlər yazır', 'Avto-yoxlama', 'Nəticələr'];

const PASSWORD_RULE_MSG = `Şifrə yalnız rəqəmlərdən ibarət olmalı və ən azı ${MIN_PASSWORD_DIGITS} rəqəm olmalıdır`;

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login',
  onOpenAdminLogin,
  dismissible = true,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'change_password'>(initialMode);
  const [loginRole, setLoginRole] = useState<'teacher' | 'student' | 'admin'>('teacher');
  const [registerRole, setRegisterRole] = useState<'teacher' | 'student'>('teacher');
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
  // Addım: əvvəl hesab növü, sonra giriş üsulu və məlumatlar
  const [step, setStep] = useState<'role' | 'details'>('role');
  // Sağ paneldəki slaydlar avtomatik dəyişir
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setSlide((v) => (v + 1) % SHOWCASE.length), 7000);
    return () => window.clearInterval(t);
  }, []);
  // Test axını slaydında addımlar dövr edir (loop)
  const [flowStep, setFlowStep] = useState(0);
  useEffect(() => {
    if (slide !== 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    setFlowStep(0);
    const t = window.setInterval(() => setFlowStep((v) => (v + 1) % FLOW_STEPS.length), 1300);
    return () => window.clearInterval(t);
  }, [slide]);

  // Google / Apple-dan qayıdış: Supabase sessiyasını yerli hesaba çeviririk
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has(OAUTH_RETURN_FLAG)) return;
    const role = localStorage.getItem(OAUTH_ROLE_KEY) === 'student' ? 'student' : 'teacher';
    setLoginRole(role);
    setRegisterRole(role);
    setStep('details');
    let cancelled = false;
    (async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        let session = (await supabase.auth.getSession()).data.session;
        for (let i = 0; !session && i < 10; i++) {
          await new Promise((r) => setTimeout(r, 300));
          session = (await supabase.auth.getSession()).data.session;
        }
        if (!session) throw new Error('Google / Apple girişi tamamlanmadı. Yenidən cəhd edin.');
        const res = await api.oauthLogin(session.access_token, role);
        await supabase.auth.signOut().catch(() => {});
        if (cancelled) return;
        setSuccessMsg('Giriş təsdiqləndi! Sistemə qoşulur...');
        setTimeout(() => {
          onSuccess(res.user);
          onClose();
        }, 400);
      } catch (err: any) {
        if (!cancelled) setErrorMsg(err.message || 'Giriş alınmadı');
      } finally {
        localStorage.removeItem(OAUTH_ROLE_KEY);
        params.delete(OAUTH_RETURN_FLAG);
        const qs = params.toString();
        window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isOpen) return null;

  const chosenRole: 'teacher' | 'student' = mode === 'register' ? registerRole : loginRole === 'student' ? 'student' : 'teacher';
  const chooseRole = (r: 'teacher' | 'student') => {
    setLoginRole(r);
    setRegisterRole(r);
    setErrorMsg('');
  };
  const startOAuth = async (provider: 'google' | 'apple') => {
    try {
      setLoading(true);
      setErrorMsg('');
      // Supabase-də bu üsul aktiv deyilsə, xəta səhifəsinə getmədən izah edirik
      const settings = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY } })
        .then((r) => r.json())
        .catch(() => null);
      if (settings && !settings.external?.[provider]) {
        throw new Error(`${provider === 'google' ? 'Google' : 'Apple'} ilə giriş hələ qoşulmayıb. Hələlik e-poçt ilə davam edin.`);
      }
      localStorage.setItem(OAUTH_ROLE_KEY, chosenRole);
      const redirectTo = `${window.location.origin}${window.location.pathname}?${OAUTH_RETURN_FLAG}=1`;
      const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
      if (error) throw error;
    } catch (err: any) {
      localStorage.removeItem(OAUTH_ROLE_KEY);
      setErrorMsg(err.message || 'Bu giriş üsulu hələ aktiv deyil');
      setLoading(false);
    }
  };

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
        role: registerRole,
      });
      setPassword('');
      setConfirmPassword('');
      setVerificationCode('');
      setDemoCodeHint('');
      if (registerRole === 'student') {
        // Students are active right away: move to sign-in with the e-mail filled in.
        setLoginRole('student');
        setMode('login');
        setStep('details');
        setSuccessMsg(res.message || 'Qeydiyyat tamamlandı! İndi daxil ola bilərsiniz.');
      } else {
        setSuccessMsg(res.message || 'Qeydiyyat tamamlandı! Hesabınız administrator təsdiqinə göndərildi.');
      }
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
    (mode === 'login' || mode === 'register') && step === 'role'
      ? (mode === 'login' ? 'Bilora-ya yenidən xoş gəlmisiniz' : 'Bilora ilə başlayın')
      : mode === 'login' ? (chosenRole === 'student' ? 'Şagird girişi' : 'Müəllim girişi')
    : mode === 'register' ? (registerRole === 'student' ? 'Şagird qeydiyyatı' : 'Müəllim qeydiyyatı')
    : mode === 'forgot' ? 'Şifrənin bərpası'
    : 'İlkin şifrəni dəyişin';
  const sub =
    (mode === 'login' || mode === 'register') && step === 'role' ? 'Əvvəlcə hesab növünü seçin'
    : mode === 'login' ? 'Google, Apple və ya e-poçt ilə daxil olun'
    : mode === 'register'
      ? (registerRole === 'student' ? 'Hesab dərhal aktiv olur' : 'Hesab administrator təsdiqinə göndərilir')
    : mode === 'forgot' ? 'E-poçt və ya telefon ilə bərpa'
    : 'Təhlükəsizlik üçün şəxsi şifrə təyin edin';
  const switchMode = (m: 'login' | 'register') => {
    setMode(m);
    setStep('role');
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

  const isAuthMode = mode === 'login' || mode === 'register';
  const switchLine = isAuthMode && (
    <p className="auth-switch">
      {mode === 'login' ? 'Hesabınız yoxdur?' : 'Hesabınız var?'}{' '}
      <button type="button" className="auth-link" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'Qeydiyyatdan keçin' : 'Daxil olun'}
      </button>
    </p>
  );

  const roleStep = (
    <div className="auth-form">
      <div className="auth-roles" role="radiogroup" aria-label="Hesab növü">
        {ROLE_OPTIONS.map((r) => (
          <button key={r.id} type="button" role="radio" data-tone={r.id} aria-checked={chosenRole === r.id} onClick={() => chooseRole(r.id)}>
            <span className="ic"><r.Icon size={20} strokeWidth={1.65} /></span>
            <b>{r.label}</b>
            <small>{r.id === 'teacher' ? 'Test hazırlayın, sinifləri idarə edin' : 'Sınaqlara qoşulun, nəticələri izləyin'}</small>
          </button>
        ))}
      </div>
      <button type="button" className="auth-btn" onClick={() => { setStep('details'); setErrorMsg(''); }}>
        Növbəti <ArrowRight size={16} strokeWidth={1.8} />
      </button>
      {switchLine}
    </div>
  );

  const oauthVerb = mode === 'register' ? 'qeydiyyat' : 'daxil ol';
  const detailsHead = (
    <>
      <div className="auth-chosen">
        <button type="button" className="auth-link auth-back" onClick={() => { setStep('role'); setErrorMsg(''); }}>
          <ArrowLeft size={14} strokeWidth={1.8} /> Geri
        </button>
        <span className="auth-chip" data-tone={chosenRole}>{chosenRole === 'student' ? 'Şagird' : 'Müəllim'}</span>
      </div>
      <div className="auth-oauth">
        <button type="button" onClick={() => startOAuth('google')} disabled={loading}><GoogleMark /> Google ilə {oauthVerb}</button>
        <button type="button" onClick={() => startOAuth('apple')} disabled={loading}><AppleMark /> Apple ilə {oauthVerb}</button>
      </div>
      <div className="auth-or"><span>və ya</span></div>
    </>
  );

  const current = SHOWCASE[slide];

  return (
    <div className={`auth-backdrop${dismissible ? '' : ' is-gate'}`} onClick={dismissible ? onClose : undefined}>
      <div className="auth-shell" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        {/* Sol: forma */}
        <div className="auth" data-role={chosenRole}>
          {dismissible && (
            <button type="button" className="auth-x" onClick={onClose} aria-label="Bağla"><X size={16} /></button>
          )}
          <div className="auth-center">
            <div className="auth-head">
              <BiloraMark className="size-11 shrink-0" title="Bilora" />
              <h1>{title}</h1>
              <p>{sub}</p>
            </div>

            {errorMsg && <div className="auth-alert err" role="alert"><AlertCircle size={14} /><span>{errorMsg}</span></div>}
            {successMsg && <div className="auth-alert ok" role="status"><CheckCircle2 size={14} /><span>{successMsg}</span></div>}
            {demoCodeHint && <div className="auth-alert">Təsdiqləmə / bərpa kodu: <strong className="auth-code">{demoCodeHint}</strong></div>}

            {isAuthMode && step === 'role' && roleStep}

            {mode === 'login' && step === 'details' && (
              <form className="auth-form" onSubmit={handleLogin}>
                {detailsHead}
                <div className="auth-f">
                  <label htmlFor="auth-id">{loginRole === 'student' ? 'UTİS kodu və ya e-poçt' : 'E-poçt və ya telefon'}</label>
                  <div className="auth-in">
                    <input id="auth-id" type="text" required autoComplete="username" placeholder={loginRole === 'student' ? 'UTİS kodu və ya ad@mail.az' : 'ad@mail.az'} value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                </div>
                <div className="auth-f">
                  <label htmlFor="auth-pw">Şifrə</label>
                  <div className="auth-in">
                    <input id="auth-pw" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="Şifrənizi daxil edin" value={password} onChange={(e) => setPassword(e.target.value)} />
                    {eyeBtn}
                  </div>
                  <div className="auth-row">
                    <span />
                    <button type="button" className="auth-link" onClick={() => { setMode('forgot'); setForgotStep(1); setResetIdentifier(email); setErrorMsg(''); setSuccessMsg(''); }}>Şifrəni unutmusunuz?</button>
                  </div>
                </div>
                {import.meta.env.DEV && (
                  <div className="auth-demo">
                    <span>Demo:</span>
                    <button type="button" className="auth-link" onClick={() => handleDemoLogin('muellim@edunex.az', 'muellim123', 'teacher')}>Müəllim</button>
                    <button type="button" className="auth-link" onClick={() => handleDemoLogin('sagird@edunex.az', 'sagird123', 'student')}>Şagird</button>
                    <button type="button" className="auth-link" onClick={() => handleDemoLogin('admin@edunex.az', 'admin123', 'admin')}>Admin</button>
                  </div>
                )}
                <button type="submit" className="auth-btn" disabled={loading}>{loading ? 'Yoxlanılır…' : 'Bilora-ya daxil ol'}</button>
                {switchLine}
              </form>
            )}

            {mode === 'register' && step === 'details' && (
              <form className="auth-form" onSubmit={handleRegister}>
                {detailsHead}
                <div className="auth-grid">
                  <div className="auth-f"><label htmlFor="r-fn">Ad</label><div className="auth-in"><input id="r-fn" type="text" required autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div></div>
                  <div className="auth-f"><label htmlFor="r-ln">Soyad</label><div className="auth-in"><input id="r-ln" type="text" required autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} /></div></div>
                </div>
                <div className="auth-f"><label htmlFor="r-em">E-poçt</label><div className="auth-in"><input id="r-em" type="email" required autoComplete="email" placeholder="ad@mail.az" value={email} onChange={(e) => setEmail(e.target.value)} /></div></div>
                <div className="auth-f"><label htmlFor="r-ph">Telefon</label><div className="auth-in"><input id="r-ph" type="tel" required autoComplete="tel" placeholder="+994 50 123 45 67" value={phone} onChange={(e) => setPhone(e.target.value)} /></div></div>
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
                      {(DISTRICT_SCHOOLS[selectedDistrict] || []).map((sc) => <option key={sc} value={sc}>{sc}</option>)}
                    </select>
                  </div>
                </div>
                <div className="auth-grid">
                  <div className="auth-f"><label htmlFor="r-pw">Şifrə</label><div className="auth-in"><input id="r-pw" type={showPassword ? 'text' : 'password'} required {...pwdProps} placeholder="Ən azı 6 rəqəm" value={password} onChange={(e) => setPassword(digitsOnly(e.target.value))} />{eyeBtn}</div></div>
                  <div className="auth-f"><label htmlFor="r-pw2">Şifrənin təkrarı</label><div className="auth-in"><input id="r-pw2" type={showPassword ? 'text' : 'password'} required {...pwdProps} value={confirmPassword} onChange={(e) => setConfirmPassword(digitsOnly(e.target.value))} /></div></div>
                </div>
                {confirmPassword && password !== confirmPassword && <p className="auth-hint err">Şifrələr uyğun gəlmir, yenidən yoxlayın</p>}
                <div className="auth-f">
                  <label htmlFor="r-vc">Təsdiqləmə kodu</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div className="auth-in" style={{ flex: 1 }}><input id="r-vc" className="auth-code" type="text" required value={verificationCode} onChange={(e) => setVerificationCode(e.target.value)} /></div>
                    <button type="button" className="auth-btn sec" onClick={handleSendVerification} disabled={loading}>Kod göndər</button>
                  </div>
                </div>
                {registerRole === 'teacher' && <p className="auth-hint">Müəllim hesabı administrator təsdiqindən sonra aktivləşir.</p>}
                <button type="submit" className="auth-btn" disabled={loading}>{loading ? 'Göndərilir…' : 'Bilora-da hesab yarat'}</button>
                {switchLine}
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
                <button type="submit" className="auth-btn" disabled={loading}>{loading ? 'Gözləyin…' : forgotStep === 1 ? 'Bərpa kodu göndər' : 'Yeni şifrəni saxla'}</button>
                <p className="auth-switch">
                  Şifrəni xatırladınız?{' '}
                  <button type="button" className="auth-link" onClick={() => { setMode('login'); setForgotStep(1); setDemoCodeHint(''); setErrorMsg(''); }}>Daxil olun</button>
                </p>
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

          <div className="auth-foot">
            <span>Davam etməklə Bilora-nın istifadə şərtləri və məxfilik siyasəti ilə razılaşırsınız.</span>
            {onOpenAdminLogin && (
              <button type="button" onClick={onOpenAdminLogin} className="auth-admin-link">
                <ShieldCheck size={13} strokeWidth={1.65} /> Administrator girişi
              </button>
            )}
          </div>
        </div>

        {/* Sağ: platforma vitrini — dəyişən bloklar və imkanlar */}
        <section className="auth-aside" aria-label="Bilora imkanları">
          <div className="sc-stage">
            <div className={`sc-slide${slide === 0 ? ' on' : ''}`} aria-hidden={slide !== 0}>
              <div className="sc-orbit">
                <span className="sc-track" aria-hidden="true" />
                <span className="sc-track t2" aria-hidden="true" />
                <div className="sc-ring">
                  {[Calculator, FlaskConical, Globe2, Atom, Languages, Landmark].map((Ic, i) => (
                    <span key={i} className={`sc-node n${i}`} style={{ '--a': `${i * 60}deg` } as React.CSSProperties}>
                      <span className="sc-upright"><Ic size={18} strokeWidth={1.65} /></span>
                    </span>
                  ))}
                </div>
                <div className="sc-brand"><BiloraMark className="size-6 shrink-0" />BILORA</div>
              </div>
            </div>

            <div className={`sc-slide${slide === 1 ? ' on' : ''}`} aria-hidden={slide !== 1}>
              <div className="sc-window">
                <div className="sc-bar">
                  <span className="sc-pill"><Settings2 size={12} strokeWidth={1.8} /> Parametrlər</span>
                  <span className="sc-pill"><UserPlus size={12} strokeWidth={1.8} /> Sinfə dəvət</span>
                </div>
                <div className="sc-orb" />
                <b className="sc-title">Yeni test yaradın</b>
                <p className="sc-sub">Fənni və mövzunu yazın, Bilora sualları hazırlasın.</p>
                <div className="sc-gen" aria-hidden="true">
                  {['x² − 5x + 6 = 0 tənliyinin kökləri', 'Diskriminant mənfi olduqda…', 'Viyet teoremi ilə hesablayın'].map((q, i) => (
                    <span key={q} className="sc-q" style={{ animationDelay: `${2.6 + i * 0.35}s` }}><b>{i + 1}</b>{q}</span>
                  ))}
                </div>
                <div className="sc-prompt">
                  <span className="sc-ph"><span className="sc-typed">9-cu sinif, riyaziyyat: kvadrat tənliklər, 20 sual</span></span>
                  <div className="sc-tools">
                    <span className="sc-icon"><Plus size={13} /></span>
                    <span className="sc-pill"><Sparkles size={12} strokeWidth={1.8} /> DİM formatı</span>
                    <span className="sc-grow" />
                    <span className="sc-icon"><Mic size={13} /></span>
                    <span className="sc-go">Yarat <SendHorizontal size={12} /></span>
                  </div>
                </div>
              </div>
            </div>

            <div className={`sc-slide${slide === 2 ? ' on' : ''}`} aria-hidden={slide !== 2}>
              <div className="sc-flow">
                <div className="sc-orb" />
                <span className="sc-line" />
                <div className="sc-steps">
                  <div className="sc-belt" style={{ transform: `translateX(-${flowStep * 184 + 86}px)` }}>
                    {FLOW_STEPS.map((label, i) => (
                      <span key={label} className={`sc-step ${i < flowStep ? 'done' : i === flowStep ? 'active' : 'next'}`}>
                        {i < flowStep ? <Check size={15} strokeWidth={2} /> : i === flowStep ? <span className="sc-spark"><Loader2 size={15} strokeWidth={2} /></span> : <BarChart3 size={15} strokeWidth={1.8} />}
                        {label}{i === flowStep ? '…' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <figure className="sc-quote" key={slide}>
            <Quote className="sc-mark" size={34} strokeWidth={0} fill="currentColor" aria-hidden="true" />
            <blockquote>{current.text}</blockquote>
            <figcaption>{current.caption}</figcaption>
          </figure>
          <div className="sc-dots" role="tablist" aria-label="Slaydlar">
            {SHOWCASE.map((_, i) => (
              <button key={i} type="button" role="tab" aria-selected={slide === i} aria-label={`Slayd ${i + 1}`} onClick={() => setSlide(i)} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
