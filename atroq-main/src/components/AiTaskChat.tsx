import { useIsDark } from '../lib/useIsDark';
import React, { useEffect, useRef, useState } from 'react';
import { Plus, Mic, ArrowUp, FileUp, FileText, RotateCcw, Loader2, Check, Wand2, ListFilter, X, ArrowUpRight, Zap, BookOpenCheck, GraduationCap, AudioLines, Settings2 } from 'lucide-react';
import { AssistantOrb, AssistantGreeting, VoiceWave, ASSISTANT_BG, ASSISTANT_BG_DARK, ASSISTANT_CSS } from './assistant/AssistantOrb';
import { ALL_SCHOOL_SUBJECTS, getTopicsFor } from '../lib/curriculumData';

/**
 * AI tapşırıq sahəsi — chatbot.
 * Müəllim adi dildə yazır («9-cu sinif riyaziyyat, kvadrat tənliklər, 20 sual, çətin, 40 dəqiqə»),
 * köməkçi fənni, sinfi, sual sayını, çətinliyi, mövzuları, müddəti və izah seçimini anlayıb
 * formadakı ayarlara tətbiq edir, qalan tələbləri AI-yə tapşırıq kimi ötürür və testi yaradır.
 */

export type AiChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  changes?: string[];
  canGenerate?: boolean;
};

export type AiTaskSettings = {
  subject: string;
  grade: string;
  closedCount: number;
  openCount: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
  topicsCount: number;
  includeExplanations: boolean;
  durationMinutes: number;
};

export type AiTaskPatch = Partial<Omit<AiTaskSettings, 'topicsCount'>> & { topics?: string[] };

type Props = {
  messages: AiChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<AiChatMessage[]>>;
  settings: AiTaskSettings;
  grades: string[];
  customPrompt: string;
  setCustomPrompt: (v: string) => void;
  onApply: (patch: AiTaskPatch) => void;
  onGenerate: () => void;
  onAttachDocument: () => void;
  onPdfMode: () => void;
  generating: boolean;
  userName?: string;
};

const DIFFICULTY_LABEL: Record<AiTaskSettings['difficulty'], string> = {
  easy: 'asan',
  medium: 'orta',
  hard: 'çətin',
  mixed: 'qarışıq',
};

const TEMPLATES = [
  { label: 'DİM məntiqi və situasiya', text: 'DİM qəbul formatında məntiqi və situasiya sualları üstünlük təşkil etsin.' },
  { label: 'Praktiki hesablama', text: 'Hesablama və praktiki məsələlərə üstünlük ver, variantlar bir-birinə yaxın olsun.' },
  { label: 'Asandan çətinə diaqnostik', text: 'Mövzunu əhatə edən diaqnostik yoxlama testi hazırla, çətinlik asandan çətinə doğru getsin.' },
  { label: 'Olimpiada səviyyəsi', text: 'Olimpiada səviyyəsində, düşündürücü və qeyri-standart suallar hazırla.' },
  { label: 'Həyati nümunələr', text: 'Suallar gündəlik həyatdan götürülmüş nümunələrə əsaslansın.' },
];

const EXAMPLES = [
  '9-cu sinif riyaziyyat, kvadrat tənliklər, 20 sual, çətin',
  '7-ci sinif biologiya üzrə 15 qapalı və 5 açıq sual, izahlı',
  '11-ci sinif tarix, 30 dəqiqəlik qarışıq test hazırla',
];

const HELP_TEXT =
  'Mən test ayarlarını sizin yerinizə qura bilərəm. Bir cümlə ilə yazın:\n' +
  '• fənn və sinif — «8-ci sinif fizika»\n' +
  '• sual sayı — «20 sual» və ya «15 qapalı, 5 açıq»\n' +
  '• çətinlik — asan, orta, çətin, qarışıq\n' +
  '• mövzu — mövzunun adını yazın, siyahıdan tapıb seçirəm\n' +
  '• müddət — «40 dəqiqə»; izah — «izahlı» və ya «izahsız»\n' +
  '• üslub və xüsusi tələblər — nə yazsanız AI-yə tapşırıq kimi ötürülür\n' +
  '«yarat» yazsanız və ya düyməni bassanız test dərhal hazırlanır. Sənəddən və PDF-dən test üçün «+» düyməsini basın.';

const lower = (s: string) => s.toLocaleLowerCase('az');
const uid = () => Math.random().toString(36).slice(2, 10);

// Mesajdan ayarları çıxarır
function parseMessage(text: string, settings: AiTaskSettings, grades: string[]) {
  const t = lower(text);
  const patch: AiTaskPatch = {};
  const changes: string[] = [];

  // Fənn: ən uzun ad əvvəl yoxlanılır («Azərbaycan dili» → «Azərbaycan» deyil)
  const subjects = [...ALL_SCHOOL_SUBJECTS].sort((a, b) => b.name.length - a.name.length);
  const subj = subjects.find((s) => {
    const n = lower(s.name);
    if (t.includes(n)) return true;
    // «riyaziyyatdan», «fizikadan» kimi şəkilçili formalar
    const stem = n.split(' ')[0];
    return stem.length >= 5 && n.split(' ').length === 1 && t.includes(stem.slice(0, Math.max(5, stem.length - 1)));
  });
  if (subj && subj.name !== settings.subject) {
    patch.subject = subj.name;
    changes.push(`Fənn: ${subj.name}`);
  }

  // Sinif
  const g = t.match(/(\d{1,2})\s*[-–]?\s*(?:ci|cı|cu|cü|nci|ncı|ncu|ncü|ıncı|inci)?\s*sinif/);
  if (g) {
    const n = Number(g[1]);
    const grade = grades.find((x) => x.startsWith(`${n}-`));
    if (grade && grade !== settings.grade) {
      patch.grade = grade;
      changes.push(`Sinif: ${grade}`);
    }
  }

  // Sual sayı
  const closed = t.match(/(\d{1,3})\s*(?:ədəd\s*)?qapal/);
  const open = t.match(/(\d{1,3})\s*(?:ədəd\s*)?açıq/);
  const total = t.match(/(\d{1,3})\s*(?:ədəd\s*)?(?:sual|tapşırıq)/);
  if (closed || open) {
    if (closed) patch.closedCount = Math.min(100, Number(closed[1]));
    if (open) patch.openCount = Math.min(50, Number(open[1]));
    if (closed && !open) patch.openCount = 0;
    if (open && !closed) patch.closedCount = settings.closedCount;
    changes.push(`Suallar: ${patch.closedCount ?? settings.closedCount} qapalı, ${patch.openCount ?? settings.openCount} açıq`);
  } else if (total) {
    patch.closedCount = Math.min(100, Number(total[1]));
    patch.openCount = 0;
    changes.push(`Suallar: ${patch.closedCount} qapalı`);
  }

  // Çətinlik
  const diff: AiTaskSettings['difficulty'] | null = /qarışıq/.test(t)
    ? 'mixed'
    : /çətin|ağır/.test(t)
      ? 'hard'
      : /\borta\b/.test(t)
        ? 'medium'
        : /asan|sadə/.test(t)
          ? 'easy'
          : null;
  if (diff && diff !== settings.difficulty) {
    patch.difficulty = diff;
    changes.push(`Çətinlik: ${DIFFICULTY_LABEL[diff]}`);
  }

  // İzah
  if (/izahsız|izah\s*olmasın|izah\s*lazım\s*deyil/.test(t)) {
    patch.includeExplanations = false;
    changes.push('İzahlar: yox');
  } else if (/izahlı|izah\s*ilə|izah\s*olsun|izahları/.test(t)) {
    patch.includeExplanations = true;
    changes.push('İzahlar: var');
  }

  // Müddət
  const dur = t.match(/(\d{1,3})\s*(?:dəq|dq|min)/);
  if (dur) {
    patch.durationMinutes = Math.min(240, Math.max(5, Number(dur[1])));
    changes.push(`Müddət: ${patch.durationMinutes} dəqiqə`);
  }

  // Mövzular: yeni fənn/sinif üzrə siyahıdan mesajda adı keçənlər
  const topicPool = getTopicsFor(patch.subject ?? settings.subject, patch.grade ?? settings.grade);
  const words = t.split(/[^a-zəığöşüç0-9]+/i).filter((w) => w.length >= 5);
  const topics = topicPool.filter((topic) => {
    const tl = lower(topic);
    if (t.includes(tl)) return true;
    // mövzunun açar sözlərindən biri mesajda keçirsə (şəkilçilərə dözümlü)
    return tl
      .split(/[^a-zəığöşüç0-9]+/i)
      .filter((w) => w.length >= 6)
      .some((w) => words.some((m) => m.startsWith(w.slice(0, 6))));
  });
  if (topics.length && topics.length < topicPool.length) {
    patch.topics = topics;
    const short = (x: string) => {
      const clean = x.replace(/\$[^$]*\$/g, '').split(/[:(]/)[0].trim();
      return clean.length > 32 ? `${clean.slice(0, 30)}…` : clean;
    };
    changes.push(`Mövzular (${topics.length}): ${topics.slice(0, 2).map(short).join(', ')}${topics.length > 2 ? '…' : ''}`);
  }

  const wantsGenerate = /\b(yarat|hazırla|başla|qur|generasiya)/.test(t);
  return { patch, changes, wantsGenerate };
}

export const AiTaskChat: React.FC<Props> = ({
  messages,
  setMessages,
  settings,
  grades,
  customPrompt,
  setCustomPrompt,
  onApply,
  onGenerate,
  onAttachDocument,
  onPdfMode,
  generating,
  userName,
}) => {
  const [draft, setDraft] = useState('');
  const [menu, setMenu] = useState<'none' | 'plus'>('none');
  const [sheet, setSheet] = useState(false);
  const [voice, setVoice] = useState(false);
  const [heard, setHeard] = useState('');
  const isDark = useIsDark();
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Ayarlar menyusu: kənara klik və ya Escape ilə bağlanır; düymələr özləri toggle edir
  useEffect(() => {
    if (!sheet) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Element;
      if (sheetRef.current?.contains(t) || t.closest?.('[data-sheet-trigger]')) return;
      setSheet(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [sheet]);

  const SpeechRec: any =
    typeof window !== 'undefined' ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => () => recRef.current?.stop?.(), []);

  const say = (m: Omit<AiChatMessage, 'id' | 'role'>) =>
    setMessages((prev) => [...prev, { id: uid(), role: 'assistant', ...m }]);

  const summary = (s: AiTaskSettings) =>
    `${s.subject}, ${s.grade}: ${s.closedCount} qapalı${s.openCount ? ` + ${s.openCount} açıq` : ''} sual, ${DIFFICULTY_LABEL[s.difficulty]} çətinlik, ${s.topicsCount} mövzu, ${s.durationMinutes} dəqiqə${s.includeExplanations ? ', izahlı' : ''}.`;

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || generating) return;
    setDraft('');
    setMenu('none');
    setMessages((prev) => [...prev, { id: uid(), role: 'user', text }]);
    const t = lower(text);

    if (/^(kömək|komek|help|\?|nə edə bilərsən|ne ede bilersen)/.test(t)) {
      say({ text: HELP_TEXT });
      return;
    }
    if (/^(sıfırla|sifirla|təmizlə|temizle|yenidən başla)/.test(t)) {
      setCustomPrompt('');
      setMessages([]);
      return;
    }
    if (/^(ayarlar|vəziyyət|xülasə|nə seçilib)/.test(t)) {
      say({ text: `Hazırkı ayarlar: ${summary(settings)}`, canGenerate: true });
      return;
    }

    const { patch, changes, wantsGenerate } = parseMessage(text, settings, grades);
    if (Object.keys(patch).length) onApply(patch);

    // Ayardan kənar tələblər də AI-yə tapşırıq kimi gedir (bütün mesaj saxlanılır ki, kontekst itməsin)
    const nextPrompt = customPrompt ? `${customPrompt}\n${text}` : text;
    setCustomPrompt(nextPrompt);

    const next: AiTaskSettings = {
      ...settings,
      ...patch,
      topicsCount: patch.topics ? patch.topics.length : patch.subject || patch.grade ? getTopicsFor(patch.subject ?? settings.subject, patch.grade ?? settings.grade).length : settings.topicsCount,
    } as AiTaskSettings;

    if (wantsGenerate) {
      say({ text: `Başladım. ${summary(next)}`, changes });
      // Ayarlar formaya düşsün, sonra yaradılsın
      window.setTimeout(onGenerate, 180);
      return;
    }
    say({
      text: changes.length
        ? `Ayarları yenilədim. ${summary(next)} Başqa tələb varsa yazın, hazırdırsa testi yaradım.`
        : `Tapşırığı qeyd etdim, test yaradılanda AI buna əməl edəcək. ${summary(next)}`,
      changes,
      canGenerate: true,
    });
  };

  const DIM_LINE = 'DİM qəbul formatında məntiqi və situasiya sualları üstünlük təşkil etsin.';
  const dimOn = customPrompt.includes(DIM_LINE);
  const toggleDim = () =>
    setCustomPrompt(dimOn ? customPrompt.replace(DIM_LINE, '').replace(/\n{2,}/g, '\n').trim() : customPrompt ? `${customPrompt}\n${DIM_LINE}` : DIM_LINE);

  const stopVoice = () => {
    recRef.current?.stop?.();
    setListening(false);
    setVoice(false);
  };
  const startVoice = () => {
    if (!SpeechRec) return;
    setVoice(true);
    setHeard('');
    const rec = new SpeechRec();
    rec.lang = 'az-AZ';
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = '';
    rec.onresult = (e: any) => {
      const parts = Array.from(e.results) as any[];
      finalText = parts.filter((r) => r.isFinal).map((r) => r[0].transcript).join(' ');
      setHeard(parts.map((r) => r[0].transcript).join(' '));
    };
    rec.onend = () => {
      setListening(false);
      setVoice(false);
      if (finalText.trim()) send(finalText);
    };
    rec.onerror = () => {
      setListening(false);
      setVoice(false);
    };
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const empty = messages.length === 0;
  const iconBtn =
    'size-10 rounded-full aglass grid place-items-center text-slate-700 dark:text-slate-200 shadow-[0_6px_16px_-10px_rgba(22,119,255,.5)] hover:text-[#1677FF] transition-colors cursor-pointer';
  const chip =
    'shrink-0 h-9 px-4 rounded-full aglass border border-white/70 dark:border-white/10 text-[12.5px] font-medium text-slate-700 dark:text-slate-200 hover:text-[#1677FF] dark:hover:text-[#60A9FF] transition-colors cursor-pointer whitespace-nowrap';

  const Toggle = ({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) => (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${on ? 'bg-gradient-to-r from-[#1677FF] to-[#8B7CFF]' : 'bg-slate-200 dark:bg-slate-700'}`}
    >
      <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-[left] ${on ? 'left-6' : 'left-1'}`} />
    </button>
  );

  return (
    <div
      className="relative overflow-hidden rounded-[28px] border border-white/80 dark:border-[rgba(148,184,238,0.14)] min-h-[560px] flex flex-col"
      style={{ background: isDark ? ASSISTANT_BG_DARK : ASSISTANT_BG }}
    >
      <style>{ASSISTANT_CSS}</style>

      {/* Başlıq: yeni söhbət · AI köməkçi · mənbələr */}
      <div className="flex items-center justify-between px-4 pt-4">
        <button type="button" onClick={() => { setMessages([]); setCustomPrompt(''); }} aria-label="Yeni söhbət" title="Yeni söhbət" className={iconBtn}>
          <RotateCcw className="size-4" />
        </button>
        {!empty && <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">AI köməkçi ilə test</span>}
        <button type="button" data-sheet-trigger onClick={() => setSheet((v) => !v)} aria-label="Mənbələr və ayarlar" aria-expanded={sheet} aria-haspopup="dialog" title="Mənbələr və ayarlar" className={`${iconBtn} ${sheet ? 'ring-2 ring-[#1677FF]/40 text-[#1677FF]' : ''}`}>
          <Settings2 className="size-4" />
        </button>
      </div>

      {empty ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-5 pt-2 pb-4">
          <AssistantGreeting name={userName} label="AI test köməkçisi" question={<>Hansı <b className="font-bold text-slate-900 dark:text-white">testi</b> hazırlayaq?</>} />
          <AssistantOrb size={150} />
        </div>
      ) : (
        <div ref={listRef} className="flex-1 max-h-[420px] overflow-y-auto px-4 py-4 flex flex-col gap-3">
          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="self-end max-w-[85%] rounded-[20px] rounded-br-md bg-gradient-to-br from-[#1677FF] to-[#5B8CFF] text-white px-4 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap shadow-[0_10px_24px_-14px_rgba(22,119,255,.8)]">
                {m.text}
              </div>
            ) : (
              <div key={m.id} className="self-start max-w-[92%] flex gap-2.5">
                <AssistantOrb size={30} className="mt-0.5" />
                <div className="rounded-[20px] rounded-tl-md aglass border border-white/80 dark:border-white/10 px-4 py-3 text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-200">
                  <p className="m-0 whitespace-pre-wrap">{m.text}</p>
                  {m.changes && m.changes.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.changes.map((c) => (
                        <span key={c} className="inline-flex items-center gap-1 min-h-6 py-0.5 px-2 rounded-full bg-[#EAF3FF] dark:bg-[#1677FF]/15 max-w-full text-[11px] font-semibold text-[#1677FF] dark:text-[#60A9FF]">
                          <Check className="size-3" /> {c}
                        </span>
                      ))}
                    </div>
                  )}
                  {m.canGenerate && (
                    <button
                      type="button"
                      onClick={onGenerate}
                      disabled={generating}
                      className="mt-2.5 inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-gradient-to-r from-[#1677FF] to-[#6F7DFF] text-white text-xs font-bold transition-[filter,transform] hover:brightness-110 active:scale-[.975] disabled:opacity-60 cursor-pointer"
                    >
                      {generating ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />} Testi yarat
                    </button>
                  )}
                </div>
              </div>
            ),
          )}
        </div>
      )}

      {/* Təklif sətirləri */}
      {empty && (
        <div className="flex flex-col gap-2 pb-3">
          <div className="achips flex gap-2 overflow-x-auto px-6">
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" className={chip} onClick={() => { setDraft(ex); inputRef.current?.focus(); }}>
                {ex}
              </button>
            ))}
          </div>
          <div className="achips flex gap-2 overflow-x-auto px-6">
            {TEMPLATES.map((tpl) => (
              <button key={tpl.label} type="button" title={tpl.text} className={chip} onClick={() => { setDraft((d) => (d ? `${d} ${tpl.text}` : tpl.text)); inputRef.current?.focus(); }}>
                {tpl.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Yazı sahəsi */}
      <div className="relative m-3 mt-1 rounded-[24px] bg-white dark:bg-[#111B2E] border border-white dark:border-[rgba(148,184,238,0.14)] shadow-[0_18px_40px_-24px_rgba(22,119,255,.55)] focus-within:ring-4 focus-within:ring-[#1677FF]/10 transition-shadow">
        <div className="flex items-start gap-2.5 px-4 pt-3.5">
          <AssistantOrb size={22} className="mt-0.5" />
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(draft);
              }
            }}
            rows={2}
            placeholder={empty ? 'Bilginə yazın: 9-cu sinif riyaziyyat, 20 sual…' : 'Dəyişiklik, tələb və ya «yarat»…'}
            aria-label="AI köməkçiyə mesaj"
            className="a-plain flex-1 resize-none bg-transparent text-[14px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        <div className="relative flex items-center gap-2 px-3 pb-3 pt-1">
          <button
            type="button"
            onClick={() => setMenu(menu === 'plus' ? 'none' : 'plus')}
            aria-label="Material əlavə et"
            aria-expanded={menu === 'plus'}
            className="size-9 rounded-full border border-slate-200 dark:border-slate-700 grid place-items-center text-slate-600 dark:text-slate-300 hover:text-[#1677FF] hover:border-[#1677FF] transition-colors cursor-pointer"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            data-sheet-trigger
            onClick={() => setSheet((v) => !v)}
            aria-expanded={sheet}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-slate-200 dark:border-slate-700 text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 hover:text-[#1677FF] hover:border-[#1677FF] transition-colors cursor-pointer"
          >
            <ListFilter className="size-4" /> Mənbələr
          </button>
          <span className="flex-1" />
          {SpeechRec && (
            <button
              type="button"
              onClick={startVoice}
              aria-label="Səslə danış"
              title="Səslə danış"
              className="a-dark-btn size-9 rounded-full grid place-items-center hover:opacity-90 transition-opacity cursor-pointer"
            >
              <AudioLines className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => send(draft || (empty ? '' : 'yarat'))}
            disabled={generating || (!draft.trim() && empty)}
            aria-label={draft.trim() || empty ? 'Göndər' : 'Testi yarat'}
            title={draft.trim() || empty ? 'Göndər' : 'Testi yarat'}
            className="a-send size-9 rounded-full grid place-items-center shadow-[0_8px_18px_-8px_rgba(22,119,255,.9)] transition-[transform,opacity] active:scale-[.94] disabled:opacity-45 cursor-pointer"
          >
            {generating ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
          </button>

          {menu === 'plus' && (
            <div className="absolute left-2 bottom-full mb-2 z-20 w-64 rounded-2xl border border-[#E6EFFA] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5">
              <button type="button" onClick={() => { setMenu('none'); onAttachDocument(); }} className="w-full flex items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-[#F4F8FE] dark:hover:bg-slate-800 cursor-pointer">
                <FileUp className="size-4 mt-0.5 text-[#1677FF]" />
                <span><b className="block text-xs text-slate-900 dark:text-white">Sənəddən sual idxal et</b><span className="text-[11px] text-slate-500">Word, PDF, şəkil</span></span>
              </button>
              <button type="button" onClick={() => { setMenu('none'); onPdfMode(); }} className="w-full flex items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-[#F4F8FE] dark:hover:bg-slate-800 cursor-pointer">
                <FileText className="size-4 mt-0.5 text-[#1677FF]" />
                <span><b className="block text-xs text-slate-900 dark:text-white">Dərs materialından test</b><span className="text-[11px] text-slate-500">PDF yükləyin, suallar ondan hazırlansın</span></span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mənbələr alt pəncərəsi */}
      {sheet && (
        <div className="absolute top-16 right-4 z-30 w-[min(360px,calc(100%-32px))]">
          <div
            ref={sheetRef}
            role="dialog"
            aria-label="Mənbələr"
            className="animate-popover origin-top-right rounded-[24px] border border-white dark:border-[rgba(148,184,238,0.14)] bg-[#F6F8FC]/95 dark:bg-[#0F1829]/95 backdrop-blur-xl px-3 pt-3 pb-3 shadow-[0_24px_48px_-20px_rgba(22,119,255,.45)]"
          >
            <div className="flex items-center justify-between mb-3 px-1">
              <b className="text-[15px] font-semibold text-slate-900 dark:text-white">Mənbələr</b>
              <button type="button" onClick={() => setSheet(false)} aria-label="Bağla" className="size-8 grid place-items-center rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer">
                <X className="size-4" />
              </button>
            </div>
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => { setSheet(false); onPdfMode(); }} className="flex items-center gap-3 rounded-[20px] bg-white dark:bg-[#111B2E] px-3.5 py-3 text-left cursor-pointer hover:shadow-md transition-shadow">
                <AssistantOrb size={36} />
                <span className="flex-1 text-[13.5px] font-medium text-slate-900 dark:text-white leading-snug">Dərs materialı yükləyin — suallar ondan hazırlansın.</span>
                <ArrowUpRight className="size-4 text-slate-500" />
              </button>
              <div className="flex items-center gap-3 rounded-[20px] bg-white dark:bg-[#111B2E] px-3.5 py-3">
                <GraduationCap className="size-5 text-slate-700 dark:text-slate-200" />
                <span className="flex-1 min-w-0">
                  <b className="block text-[13.5px] font-semibold text-slate-900 dark:text-white">DİM qəbul formatı</b>
                  <span className="block text-[12px] text-slate-500">Məntiqi və situasiya suallarına üstünlük ver.</span>
                </span>
                <Toggle on={dimOn} onClick={toggleDim} label="DİM qəbul formatı" />
              </div>
              <div className="flex items-center gap-3 rounded-[20px] bg-white dark:bg-[#111B2E] px-3.5 py-3">
                <BookOpenCheck className="size-5 text-slate-700 dark:text-slate-200" />
                <span className="flex-1 min-w-0">
                  <b className="block text-[13.5px] font-semibold text-slate-900 dark:text-white">İzahlı cavablar</b>
                  <span className="block text-[12px] text-slate-500">Hər sualın həlli və izahı yazılsın.</span>
                </span>
                <Toggle on={settings.includeExplanations} onClick={() => onApply({ includeExplanations: !settings.includeExplanations })} label="İzahlı cavablar" />
              </div>
              <button type="button" onClick={() => { setSheet(false); onAttachDocument(); }} className="flex items-center gap-3 rounded-[20px] bg-white dark:bg-[#111B2E] px-3.5 py-3.5 text-left cursor-pointer hover:shadow-md transition-shadow">
                <FileUp className="size-5 text-slate-700 dark:text-slate-200" />
                <span className="flex-1 text-[13.5px] font-medium text-slate-900 dark:text-white">Sənəddən sual idxal et</span>
                <Zap className="size-4 text-[#8B7CFF] fill-[#8B7CFF]" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Səs rejimi */}
      {voice && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-between py-6 px-5" style={{ background: isDark ? ASSISTANT_BG_DARK : ASSISTANT_BG }}>
          <span className="text-[12.5px] font-medium text-slate-500 dark:text-slate-400">AI test köməkçisi</span>
          <div className="flex flex-col items-center gap-6">
            <AssistantOrb size={150} listening={listening} />
            <VoiceWave active={listening} />
            <p className="m-0 text-center text-[clamp(18px,2.2vw,24px)] leading-snug font-light text-slate-500 dark:text-slate-400">
              {heard ? (
                <span className="text-slate-900 dark:text-white font-medium">{heard}</span>
              ) : (
                <>
                  Hazır olanda <b className="font-bold text-slate-900 dark:text-white">danışın</b>,<br />
                  <b className="font-bold text-slate-900 dark:text-white">dinləyirəm</b>.
                </>
              )}
            </p>
          </div>
          <div className="w-full flex items-center justify-between max-w-xs">
            <span className="size-11" />
            <span className="relative size-14 grid place-items-center">
              <span className="aripple" />
              <span className="aripple r2" />
              <span className="aripple r3" />
              <span className="relative size-14 rounded-full bg-white dark:bg-[#111B2E] grid place-items-center shadow-lg">
                <Mic className="size-5 text-[#1677FF]" />
              </span>
            </span>
            <button type="button" onClick={stopVoice} aria-label="Səs rejimini bağla" className="size-11 rounded-full bg-white dark:bg-[#111B2E] grid place-items-center shadow-md text-slate-700 dark:text-slate-200 cursor-pointer">
              <X className="size-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
