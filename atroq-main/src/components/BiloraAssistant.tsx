import { useIsDark } from '../lib/useIsDark';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, Sparkles, ArrowUp, AudioLines, Mic, RotateCcw } from 'lucide-react';
import { AssistantOrb, type OrbMood, AssistantGreeting, VoiceWave, ASSISTANT_BG, ASSISTANT_BG_DARK, ASSISTANT_CSS } from './assistant/AssistantOrb';
import { executeAiGatewayGeneration } from '../lib/aiGatewayClient';

// Köməkçinin adı bir yerdən idarə olunur.
export const ASSISTANT_NAME = 'Bilgin';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  text: string;
}

interface BiloraAssistantProps {
  userName?: string;
  role?: string;
  context?: string; // hazırda açıq olan səhifə / tab (məs. "imtahan", "statistika")
}

const SYSTEM_PROMPT = `Sən "${ASSISTANT_NAME}"san — Bilora təhsil platformasının mehriban, səbirli və şən köməkçisisən.
Qaydaların:
- Həmişə Azərbaycan dilində, sadə və isti tonda yaz.
- Şagirdə dərsi və imtahanı anlamağa kömək et: addım-addım izah et, cavabı birbaşa vermək əvəzinə düşünməyə istiqamət də ver, amma şagird açıq şəkildə istəyirsə cavabı da de.
- İmtahan zamanı şagird cavab tələb edirsə, qısa ipucu ver, tam həll etmə.
- Bilmədiyin və ya platformada olmayan məlumatı uydurma; bunu açıq de.
- Cavabları qısa və oxunaqlı yaz. Lazım gələrsə siyahı və ya qısa başlıqlardan istifadə et.
- Ruhdan düşmüş şagirdə dəstək ol, təşviqedici ol, amma həddindən artıq danışma.`;

const WELCOME = `Salam! Mən ${ASSISTANT_NAME}. Dərsdə, imtahanda və ya platformada sualın olsa, yaz. Birlikdə anlayaq!`;
const QUICK_PROMPTS = ['Bu mövzunu sadə izah et', 'İmtahana necə hazırlaşım?', 'Bir ipucu ver'];
const PERCH_LINES = [
  'Bura maraqlı görünür!',
  'Sualın var? Məni klikləyin.',
  'Bu bölməyə birlikdə baxaq?',
  'Kömək lazım olsa, buradayam.',
  'Hm, burada nə var görəsən...',
];

// Avatarın ölçüsü (px) və küncdəki "ev" mövqeyi
const SIZE = 60;
const HOME_GAP = 20;
// Agentin üstünə qalxa biləcəyi bloklar: kartlar və ağ, yuvarlaq künclü bölmələr
// Maye keçid: əriyir (melt) → damcılarla axır (flow) → yenidən formalaşır (form)
const MELT_MS = 380;
const FORM_MS = 560;
// Cin kimi: yerində fırlanıb dumana dönür, duman qövslə uçur, orada başqa formadan kürəyə morf olur
const POOF_MS = 560;
// Bu qədər boş qalandan sonra agent özü kiçik bir hərəkət edir
const IDLE_MS = 10000;
const MORPH_MS = 900;
type Travel = 'smoke' | 'goo';
type Trail = { from: Pos; to: Pos; ms: number; key: number };
type Liquid = 'idle' | 'melt' | 'flow' | 'form';
const PERCH_SELECTOR = [
  '.atroq-card',
  '[data-agent-perch]',
  'main section',
  'main [class*="rounded-2xl"][class*="bg-white"]',
  'main [class*="rounded-3xl"][class*="bg-white"]',
  'main [class*="rounded-[2"][class*="bg-white"]',
].join(', ');

// ── Yer şüuru: agent qonduğu blokun başlığını və məzmununu oxuyub ona uyğun danışır ──
interface Spot { title: string; line: string; prompts: string[]; at: number; kind?: ItemKind; meta?: string; offered?: boolean }

// ── Konkret element: agent bir testin, şagirdin, sinfin üstünə atılanda onunla bağlı kömək təklif edir ──
type ItemKind = 'test' | 'result' | 'class' | 'student' | 'item';
interface Item { el: Element; kind: ItemKind; title: string; meta: string }
const KIND_LABEL: Record<ItemKind, string> = { test: 'test', result: 'nəticə', class: 'sinif', student: 'şagird', item: 'element' };

function itemFrom(el: Element | null): Item | null {
  if (!el) return null;
  const tagged = el.closest('[data-agent-item]');
  if (tagged) {
    return {
      el: tagged,
      kind: (tagged.getAttribute('data-agent-item') as ItemKind) || 'item',
      title: tagged.getAttribute('data-agent-title') || blockTitle(tagged),
      meta: tagged.getAttribute('data-agent-meta') || '',
    };
  }
  // Etiketsiz sətirlər: siyahı elementi, cədvəl sətri və ya kart düyməsi
  const row = el.closest('li, tr, [role="button"], a[href], article');
  if (!row || !row.closest('main')) return null;
  const r = row.getBoundingClientRect();
  if (r.height > 160 || r.width < 160) return null;
  const text = (row.textContent || '').replace(/\s+/g, ' ').trim();
  if (text.length < 3) return null;
  const head = row.querySelector('h3, h4, h5, strong, [class*="font-semibold"], [class*="font-bold"], td');
  const title = clip((head?.textContent || text).replace(/\s+/g, ' ').trim(), 60);
  const low = text.toLocaleLowerCase('az');
  const kind: ItemKind = /sual|dəq|test|sınaq/.test(low)
    ? (/bal\b|düz|%/.test(low) ? 'result' : 'test')
    : /şagird|utis/.test(low)
      ? 'student'
      : /sinif/.test(low)
        ? 'class'
        : 'item';
  return { el: row, kind, title, meta: clip(text, 120) };
}

function itemSpot(item: Item, role?: string): Spot {
  const student = role === 'student';
  const t = `«${clip(item.title, 30)}»`;
  const byKind: Record<ItemKind, { line: string; prompts: string[] }> = {
    test: student
      ? { line: `${t} testi. Hazırlaşmağa kömək edim?`, prompts: ['Bu testə necə hazırlaşım?', 'Mövzunu sadə izah et', 'Bir ipucu ver'] }
      : { line: `${t} testi. Nə edək?`, prompts: ['Bu test haqqında izah et', 'Şagirdlərlə necə paylaşım?', 'Nəticələrini necə təhlil edim?', 'Testi necə yaxşılaşdırım?'] },
    result: { line: `${t} nəticəsi. Birlikdə oxuyaq?`, prompts: ['Bu nəticəni izah et', 'Zəif mövzular hansılardır?', 'Növbəti addım nə olsun?'] },
    class: { line: `${t} sinfi. Nə lazımdır?`, prompts: ['Bu sinfə test necə göndərim?', 'Sinfin nəticələrini harada görüm?', 'Şagird necə əlavə olunur?'] },
    student: { line: `${t}. Bu şagirdlə bağlı kömək edim?`, prompts: ['Bu şagirdin nəticələrini necə görüm?', 'Ona necə kömək edə bilərəm?'] },
    item: { line: `${t} — bu barədə izah edim?`, prompts: ['Bu nədir?', 'Bunu necə istifadə edim?'] },
  };
  const k = byKind[item.kind];
  return { title: item.title, line: k.line, prompts: k.prompts, at: Date.now(), kind: item.kind, meta: item.meta };
}
const clip = (t: string, n = 34) => (t.length > n ? `${t.slice(0, n - 1).trim()}…` : t);

function blockTitle(el: Element): string {
  const own = el.getAttribute('data-agent-perch');
  if (own && own !== 'true') return own;
  const h = el.querySelector('h1, h2, h3, h4, [class*="font-black"], [class*="font-extrabold"], [class*="font-bold"]');
  return (h?.textContent || '').replace(/\s+/g, ' ').trim();
}

type Rule = { test: RegExp; line: (t: string, student: boolean) => string; prompts: string[] };
const RULES: Rule[] = [
  { test: /lider|1-ci yer|reyting|ən yaxşı/, line: (_, st) => (st ? 'Növbəti 1-ci yer sən ola bilərsən!' : 'Liderlər burada. Kim irəlidədir, baxaq?'), prompts: ['Bu siyahı necə hesablanır?', 'Nəticələri necə yaxşılaşdırmaq olar?'] },
  { test: /nəticə|jurnal|bal\b|qiymət/, line: (_, st) => (st ? 'Nəticələrinə baxaq? Zəif mövzunu taparam.' : 'Nəticələri birlikdə təhlil edək?'), prompts: ['Bu nəticələri necə oxuyum?', 'Hansı mövzunu təkrarlamalıyam?'] },
  { test: /statistika|analitika|qrafik|göstərici/, line: () => 'Bu qrafiki birlikdə oxuyaq?', prompts: ['Bu göstəricilər nə deməkdir?', 'Nəyə diqqət etməliyəm?'] },
  { test: /reels|video|dərs/, line: () => 'Dərsə baxdıqdan sonra mövzu üzrə test yazaq?', prompts: ['Bu mövzunu sadə izah et', 'Mövzu üzrə 3 sual ver'] },
  { test: /ai|süni|yarat|generator|tapşırıq/, line: (_, st) => (st ? 'Buradan AI ilə məşq edə bilərsən.' : 'AI-yə necə tapşırıq yazmağı göstərim?'), prompts: ['AI-yə tapşırığı necə yazım?', 'Yaxşı test sualı necə olur?'] },
  { test: /test|sınaq|imtahan|sual/, line: (_, st) => (st ? 'Bu testə hazırsan? İpucu verə bilərəm.' : 'Bu testlə bağlı kömək lazımdır?'), prompts: ['İmtahana necə hazırlaşım?', 'Bir ipucu ver'] },
  { test: /sinif|şagird|qrup/, line: () => 'Sinif və şagirdlər burada. Kömək edim?', prompts: ['Şagird necə əlavə olunur?', 'Sinfin nəticələrini haradan görüm?'] },
  { test: /ödəniş|azn|paket|tarif|pro\b|abunə/, line: () => 'Paketlər barədə sualın var?', prompts: ['PRO nə verir?', 'Ödəniş necə edilir?'] },
  { test: /parametr|ayar|profil|şəxsi/, line: () => 'Ayarlarda nəyi dəyişmək istəyirsən?', prompts: ['Parolu necə dəyişim?', 'Profil məlumatlarını harada yeniləyim?'] },
];

function describeSpot(el: Element, role?: string): Spot {
  const title = blockTitle(el);
  const hay = `${title} ${(el.textContent || '').slice(0, 400)}`.toLocaleLowerCase('az');
  const student = role === 'student';
  const rule = RULES.find((r) => r.test.test(hay));
  let line: string;
  if (rule) line = rule.line(title, student);
  else if (el.querySelector('form, input:not([type="hidden"]), textarea, select')) line = 'Bu formu doldurmağa kömək edim?';
  else if (el.querySelector('table')) line = 'Cədvəldə axtardığını tapaq?';
  else if (title) line = `«${clip(title, 26)}» — birlikdə baxaq?`;
  else line = pick(PERCH_LINES);
  return { title, line, prompts: rule?.prompts ?? QUICK_PROMPTS, at: Date.now() };
}

const getSpeechRec = (): any =>
  typeof window === 'undefined' ? null : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
const speechSupported = () => Boolean(getSpeechRec());

type Mode = 'home' | 'walking' | 'perched';
interface Pos { x: number; y: number } // avatarın sol-yuxarı küncü (viewport koordinatları)

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const canRoam = () => !prefersReducedMotion() && window.innerWidth >= 768;
const homePos = (): Pos => ({ x: window.innerWidth - SIZE - HOME_GAP, y: window.innerHeight - SIZE - HOME_GAP });
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

function findPerches(exclude?: Element | null): Element[] {
  if (document.querySelector('[aria-modal="true"]')) return [];
  return Array.from(document.querySelectorAll(PERCH_SELECTOR)).filter((el) => {
    if (el === exclude || el.closest('[role="dialog"]')) return false;
    const r = el.getBoundingClientRect();
    return (
      r.width >= 180 && r.width <= window.innerWidth * 0.85 && r.height >= 70 &&
      r.top >= 90 && r.top <= window.innerHeight - 120 && r.left >= 0 && r.right <= window.innerWidth
    );
  });
}

// Elementdən yuxarı qalxaraq agentin otura biləcəyi ilk uyğun bloku tapır
function perchFrom(el: Element | null): Element | null {
  const valid = findPerches();
  let c = el?.closest?.(PERCH_SELECTOR) ?? null;
  while (c) {
    if (valid.includes(c)) return c;
    c = c.parentElement?.closest(PERCH_SELECTOR) ?? null;
  }
  return null;
}

export const BiloraAssistant: React.FC<BiloraAssistantProps> = ({ userName, role, context }) => {
  const isDarkUiNow = useIsDark();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ id: 0, role: 'assistant', text: WELCOME }]);

  // Hərəkət vəziyyəti
  const [pos, setPos] = useState<Pos>(() => (typeof window === 'undefined' ? { x: 0, y: 0 } : homePos()));
  const [mode, setMode] = useState<Mode>('home');
  const [moveMs, setMoveMs] = useState(0);
  const [facing, setFacing] = useState<1 | -1>(-1);
  const [bubble, setBubble] = useState<string | null>(null);
  const [wave, setWave] = useState(false);
  const [look, setLook] = useState({ dx: 0, dy: 0 });
  // Maye uzanması: sürüklənəndə hərəkət istiqamətində uzanır, buraxanda jele kimi yerinə qayıdır
  const [stretch, setStretch] = useState({ k: 0, a: 0 });
  const lastPt = useRef<{ x: number; y: number; t: number } | null>(null);
  const [jiggle, setJiggle] = useState(false);
  const [liquid, setLiquid] = useState<Liquid>('idle');
  const [flowMs, setFlowMs] = useState(0);
  const [travel, setTravel] = useState<Travel>('smoke');
  const [trail, setTrail] = useState<Trail | null>(null);
  // Arabir başına papaq qoyur
  const [hat, setHat] = useState<null | 'papaq' | 'grad'>(null);
  // Arabir başının üstündə kiçik bulud qar yağdırır
  const [snow, setSnow] = useState(false);
  // Elementin üstünə atılanda çıxan kömək təklifi (düymələrlə)
  const [offer, setOffer] = useState<Spot | null>(null);
  // Əhval: bir anlıq rəng dəyişikliyi (sevinc, maraq və s.)
  const [moodFlash, setMoodFlash] = useState<OrbMood | null>(null);
  const moodTimer = useRef<number | undefined>(undefined);
  const flashMood = (m: OrbMood, ms = 2600) => {
    setMoodFlash(m);
    window.clearTimeout(moodTimer.current);
    moodTimer.current = window.setTimeout(() => setMoodFlash(null), ms);
  };

  const nextId = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLButtonElement>(null);
  const perchRef = useRef<{ el: Element; ratio: number } | null>(null);
  const spotRef = useRef<Spot | null>(null);
  const [quick, setQuick] = useState<string[]>(QUICK_PROMPTS);
  const [voice, setVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const recRef = useRef<any>(null);
  const posRef = useRef(pos);
  const modeRef = useRef<Mode>('home');
  const timers = useRef<number[]>([]);
  const lastHoverHop = useRef(0);
  const dragRef = useRef<{ dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [dragging, setDragging] = useState(false);
  posRef.current = pos;
  modeRef.current = mode;

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  };
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  // Su / slime kimi: olduğu yerdə əriyib gölməçəyə dönür, damcılarla hədəfə axır, orada yenidən formalaşır
  const walkTo = useCallback((target: Pos, onArrive: () => void) => {
    const cur = posRef.current;
    if (Math.abs(target.x - cur.x) > 4) setFacing(target.x > cur.x ? 1 : -1);
    setBubble(null);
    setOffer(null);
    setMode('walking');
    setMoveMs(0);
    if (prefersReducedMotion()) {
      setPos(target);
      onArrive();
      return;
    }
    const dist = Math.hypot(target.x - cur.x, target.y - cur.y);
    // Hədəf aşağıdakı blokdursa (və ya bəzən təsadüfən) yavaş-yavaş əriyib axır; əks halda cin dumanı olur
    const below = target.y - cur.y > 90 && Math.abs(target.x - cur.x) < window.innerWidth * 0.6;
    void below;
    const mode = 'smoke' as Travel;
    setTravel(mode);
    const arrive = () => {
      setLiquid('idle');
      setTrail(null);
      if (Math.random() < 0.3) setHat((h) => (h ? null : Math.random() < 0.5 ? 'papaq' : 'grad'));
      if (Math.random() < 0.18) {
        setSnow(true);
        later(() => setSnow(false), 4600);
      }
      onArrive();
    };
    if (mode === 'goo') {
      const ms = Math.round(Math.min(2600, Math.max(1300, dist * 1.9)));
      setLiquid('melt');
      later(() => {
        setFlowMs(ms);
        setLiquid('flow');
        later(() => setPos(target), 30);
        later(() => {
          setLiquid('form');
          later(arrive, FORM_MS);
        }, ms + 300);
      }, MELT_MS);
      return;
    }
    const ms = Math.round(Math.min(2400, Math.max(1300, dist * 1.6)));
    setLiquid('melt');
    later(() => {
      setTrail({ from: cur, to: target, ms, key: Date.now() });
      setPos(target);
      setLiquid('flow');
      later(() => {
        setLiquid('form');
        later(arrive, MORPH_MS);
      }, ms + 120);
    }, POOF_MS);
  }, []);

  const goHome = useCallback(() => {
    perchRef.current = null;
    walkTo(homePos(), () => {
      setMode('home');
      setFacing(-1);
    });
  }, [walkTo]);
  const goHomeRef = useRef(goHome);
  goHomeRef.current = goHome;

  const perchOn = useCallback(
    (el: Element, ratio = 0.15 + Math.random() * 0.7, item?: Item) => {
      const r = el.getBoundingClientRect();
      const target = { x: r.left + r.width * ratio - SIZE / 2, y: r.top - SIZE + 8 };
      perchRef.current = { el, ratio };
      walkTo(target, () => {
        setMode('perched');
        if (item) {
          // Konkret elementin üstündədir: düymələrlə kömək təklif edir və gözləyir
          const spot = itemSpot(item, role);
          spotRef.current = spot;
          setOffer(spot);
          later(() => {
            setOffer(null);
            if (modeRef.current === 'perched') goHome();
          }, 16000);
          return;
        }
        const spot = describeSpot(el, role);
        spotRef.current = spot;
        setBubble(spot.line);
        later(() => setBubble(null), 4200);
        // Bir müddət oturur, sonra ya başqa bloka keçir, ya evə qayıdır
        later(() => {
          if (modeRef.current !== 'perched') return;
          goHome();
        }, 6000 + Math.random() * 3000);
      });
    },
    [walkTo, goHome, role],
  );

  // Özü gəzmir: yalnız istifadəçi ~10 saniyə heç nə etməyəndə evdə kiçik bir şey edir
  const lastActive = useRef(Date.now());
  const lastIdleAct = useRef(0);
  useEffect(() => {
    const bump = () => {
      lastActive.current = Date.now();
    };
    const evs = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    evs.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));
    return () => evs.forEach((ev) => window.removeEventListener(ev, bump));
  }, []);
  useEffect(() => {
    if (open) return;
    const tick = window.setInterval(() => {
      if (prefersReducedMotion() || document.hidden || modeRef.current !== 'home') return;
      const now = Date.now();
      if (now - lastActive.current < IDLE_MS || now - lastIdleAct.current < IDLE_MS) return;
      lastIdleAct.current = now;
      const roll = Math.random();
      if (roll < 0.3) {
        flashMood('happy', 3000);
        setJiggle(true);
        later(() => setJiggle(false), 900);
        setBubble(pick(PERCH_LINES));
        later(() => setBubble(null), 3000);
      } else if (roll < 0.5) {
        flashMood(Math.random() < 0.5 ? 'curious' : 'happy');
        setHat((h) => (h ? null : Math.random() < 0.5 ? 'papaq' : 'grad'));
      } else if (roll < 0.7) {
        flashMood('watch', 4600);
        setSnow(true);
        later(() => setSnow(false), 4600);
      } else if (canRoam()) {
        // Arabir qısa bir baxış: bloka qonur və tezliklə evə qayıdır
        const perches = findPerches();
        if (perches.length) perchOn(pick(perches));
      }
    }, 2000);
    return () => window.clearInterval(tick);
  }, [open, perchOn]);

  // Səhifə sürüşəndə oturduğu blokla birlikdə hərəkət edir; blok görünməzsə evə qayıdır
  useEffect(() => {
    let raf = 0;
    const follow = () => {
      raf = 0;
      const p = perchRef.current;
      if (modeRef.current === 'home') {
        setPos(homePos());
        return;
      }
      if (!p || modeRef.current !== 'perched') return;
      const r = p.el.getBoundingClientRect();
      if (!p.el.isConnected || r.top < 70 || r.top > window.innerHeight - 90) {
        clearTimers();
        goHome();
        return;
      }
      setPos({ x: r.left + r.width * p.ratio - SIZE / 2, y: r.top - SIZE + 8 });
    };
    const onChange = () => {
      if (!raf) raf = requestAnimationFrame(follow);
    };
    window.addEventListener('scroll', onChange, true);
    window.addEventListener('resize', onChange);
    return () => {
      window.removeEventListener('scroll', onChange, true);
      window.removeEventListener('resize', onChange);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [goHome]);

  // Gözləri kursoru izləyir; istifadəçi bir bloka uzun baxanda ora tullanır
  useEffect(() => {
    let raf = 0;
    let hoverTimer = 0;
    let lastEvt: MouseEvent | null = null;
    const update = () => {
      raf = 0;
      if (!lastEvt || !avatarRef.current) return;
      const r = avatarRef.current.getBoundingClientRect();
      const ang = Math.atan2(lastEvt.clientY - (r.top + r.height / 2), lastEvt.clientX - (r.left + r.width / 2));
      setLook({ dx: Math.cos(ang) * 2.2, dy: Math.sin(ang) * 2 });
    };
    const onMove = (e: MouseEvent) => {
      lastEvt = e;
      if (!raf) raf = requestAnimationFrame(update);
      window.clearTimeout(hoverTimer);
      if (open || !canRoam() || modeRef.current === 'walking') return;
      if (dragRef.current) return;
      const card = perchFrom(e.target as Element | null);
      if (!card || card === perchRef.current?.el) return;
      hoverTimer = window.setTimeout(() => {
        if (Date.now() - lastHoverHop.current < 9000) return;
        lastHoverHop.current = Date.now();
        clearTimers();
        perchOn(card);
      }, 1400);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.clearTimeout(hoverTimer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [open, perchOn]);

  // Söhbət açılanda küncə qayıdır
  useEffect(() => {
    if (!open) return;
    // Blokun üstündə ikən açılıbsa, söhbətə o blokla başlayır
    const spot = spotRef.current;
    if (spot?.offered) {
      setQuick(spot.prompts);
    } else if (spot && Date.now() - spot.at < 20000 && spot.title) {
      setQuick(spot.prompts);
      setMessages((prev) =>
        prev[prev.length - 1]?.text.startsWith(`«${clip(spot.title)}»`)
          ? prev
          : [...prev, { id: nextId.current++, role: 'assistant', text: `«${clip(spot.title)}» blokundayam. ${spot.line} Nə soruşmaq istəyirsən?` }],
      );
    } else {
      setQuick(QUICK_PROMPTS);
    }
    clearTimers();
    perchRef.current = null;
    setBubble(null);
    setMoveMs(0);
    setLiquid('idle');
    setPos(homePos());
    setMode('home');
    setFacing(-1);
  }, [open]);

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || loading) return;

    const userMsg: Message = { id: nextId.current++, role: 'user', text };
    const history = [...messages, userMsg].slice(-8);
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const transcript = history.map((m) => `${m.role === 'user' ? 'Şagird' : ASSISTANT_NAME}: ${m.text}`).join('\n');
    const contextLine = [userName ? `İstifadəçi: ${userName}` : '', role ? `Rol: ${role}` : '', context ? `Açıq olan bölmə: ${context}` : '', spotRef.current?.title && Date.now() - spotRef.current.at < 120000
      ? spotRef.current.kind
        ? `İstifadəçi agenti bu ${KIND_LABEL[spotRef.current.kind]} üzərinə atıb: ${spotRef.current.title}${spotRef.current.meta ? ` (${spotRef.current.meta})` : ''}. Cavabı məhz bu ${KIND_LABEL[spotRef.current.kind]} haqqında ver.`
        : `Agentin qonduğu blok: ${spotRef.current.title}`
      : '']
      .filter(Boolean)
      .join('; ');

    try {
      const res = await executeAiGatewayGeneration({
        prompt: `${contextLine}\n\nSöhbət:\n${transcript}\n\n${ASSISTANT_NAME}:`,
        systemPrompt: SYSTEM_PROMPT,
        temperature: 0.6,
        maxTokens: 700,
      });
      setMessages((prev) => [...prev, { id: nextId.current++, role: 'assistant', text: res.text.trim() }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : `${ASSISTANT_NAME} indi cavab verə bilmir.`;
      setMessages((prev) => [
        ...prev,
        { id: nextId.current++, role: 'assistant', text: `Üzr istəyirəm, bir problem oldu: ${msg} Bir az sonra yenidən cəhd et.` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const walking = mode === 'walking';
  const mood: OrbMood = loading ? 'think' : offer ? 'curious' : moodFlash ?? (dragging ? 'happy' : 'calm');

  // Agenti tutub istənilən bloka atmaq
  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (open || e.button !== 0) return;
    const p = posRef.current;
    dragRef.current = { dx: e.clientX - p.x, dy: e.clientY - p.y, sx: e.clientX, sy: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
    if (!d.moved) {
      d.moved = true;
      clearTimers();
      perchRef.current = null;
      setBubble(null);
      setMoveMs(0);
      setMode('walking');
      setDragging(true);
    }
    const x = Math.min(window.innerWidth - SIZE, Math.max(0, e.clientX - d.dx));
    const y = Math.min(window.innerHeight - SIZE, Math.max(0, e.clientY - d.dy));
    const now = performance.now();
    const lp = lastPt.current;
    if (lp && now - lp.t > 0) {
      const vx = (e.clientX - lp.x) / (now - lp.t);
      const vy = (e.clientY - lp.y) / (now - lp.t);
      const v = Math.hypot(vx, vy);
      setStretch({ k: Math.min(0.42, v * 0.22), a: (Math.atan2(vy, vx) * 180) / Math.PI });
    }
    lastPt.current = { x: e.clientX, y: e.clientY, t: now };
    if (Math.abs(x - posRef.current.x) > 1) setFacing(x > posRef.current.x ? 1 : -1);
    setPos({ x, y });
  };
  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    lastPt.current = null;
    setStretch({ k: 0, a: 0 });
    if (!d?.moved) return;
    suppressClick.current = true;
    setDragging(false);
    const under = document.elementsFromPoint(e.clientX, e.clientY + SIZE / 2).find((el) => !avatarRef.current?.parentElement?.contains(el)) ?? null;
    const item = itemFrom(under);
    if (item) {
      const r = item.el.getBoundingClientRect();
      perchOn(item.el, Math.min(0.92, Math.max(0.08, (e.clientX - r.left) / r.width)), item);
      return;
    }
    const card = perchFrom(under);
    if (card) {
      const r = card.getBoundingClientRect();
      perchOn(card, Math.min(0.92, Math.max(0.08, (e.clientX - r.left) / r.width)));
    } else {
      setBubble('Məni bir blokun üstünə qoyun!');
      later(goHome, 1200);
    }
  };

  const stopVoice = () => {
    recRef.current?.stop?.();
    setListening(false);
    setVoice(false);
  };
  const startVoice = () => {
    const SR = getSpeechRec();
    if (!SR) return;
    setVoice(true);
    setHeard('');
    const rec = new SR();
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
  useEffect(() => () => recRef.current?.stop?.(), []);

  return (
    <>
      <style>{`
        @keyframes asst-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        @keyframes asst-wave { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(14deg); } 75% { transform: rotate(-8deg); } }
        @keyframes asst-blink { 0%,92%,100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
        @keyframes asst-pop { from { opacity: 0; transform: translateY(10px) scale(0.97); } to { opacity: 1; transform: none; } }
        @keyframes asst-dot { 0%,80%,100% { opacity: 0.25; } 40% { opacity: 1; } }
        .asst-idle { animation: asst-bob 3.2s ease-in-out infinite; }
        /* Maye kürə: boşda forması jele kimi dalğalanır */
        @keyframes asst-blob {
          0%,100% { border-radius: 50%; }
          25% { border-radius: 54% 46% 52% 48% / 47% 55% 45% 53%; }
          50% { border-radius: 47% 53% 46% 54% / 54% 46% 54% 46%; }
          75% { border-radius: 52% 48% 55% 45% / 49% 52% 48% 51%; }
        }
        .asst-blob .aorb { animation: asst-blob 5.5s ease-in-out infinite, aorbBreath 4.2s ease-in-out infinite; }
        .asst-blob .aorb-iris, .asst-blob .aorb-core { border-radius: inherit; }
        .asst-blob .aorb-iris { opacity: .5; }
        .asst-blob .aorb-iris-2 { opacity: .3; }
        .asst-blob .aorb-core { inset: 30%; opacity: .9; }
        @keyframes asst-jiggle {
          0% { transform: none; }
          20% { transform: scale(1.12, 0.88); }
          40% { transform: scale(0.92, 1.1); }
          60% { transform: scale(1.05, 0.96); }
          80% { transform: scale(0.98, 1.02); }
          100% { transform: none; }
        }
        .asst-jiggle { animation: asst-jiggle 760ms cubic-bezier(0.23, 1, 0.32, 1); }
        .asst-wave { transform-origin: 50% 90%; animation: asst-wave 0.6s ease-in-out 2; }
        .asst-eye { transform-origin: center; transform-box: fill-box; animation: asst-blink 4s infinite; }
        .asst-panel { animation: asst-pop 200ms cubic-bezier(0.23, 1, 0.32, 1); }
        .asst-bubble { animation: asst-pop 180ms cubic-bezier(0.23, 1, 0.32, 1); }
        .asst-dot { animation: asst-dot 1.2s infinite; }
        .asst-drop { background: radial-gradient(circle at 40% 35%, #FFFFFF 0%, #DCEBFF 30%, #9FD3F2 60%, #EBA9C0 100%); }
        .dark .asst-drop { background: radial-gradient(circle at 40% 35%, #CFE3FF 0%, #6FA8FF 50%, #EBA9C0 100%); }
        /* Əriyir: aşağı yayılıb gölməçəyə dönür, üz yox olur */
        @keyframes asst-melt {
          0% { transform: none; border-radius: 50%; }
          35% { transform: translateY(2px) scale(1.08, 0.9); border-radius: 46% 54% 42% 58% / 58% 52% 48% 42%; }
          100% { transform: translateY(22px) scale(1.35, 0.28); border-radius: 50% 50% 46% 54% / 70% 70% 30% 30%; opacity: 0.85; }
        }
        /* Yenidən formalaşır: gölməçədən qalxır, bir az yırğalanıb yerinə oturur */
        @keyframes asst-form {
          0% { transform: translateY(22px) scale(1.35, 0.28); border-radius: 50% 50% 46% 54% / 70% 70% 30% 30%; }
          45% { transform: translateY(-6px) scale(0.88, 1.16); border-radius: 48% 52% 50% 50% / 56% 56% 44% 44%; }
          70% { transform: translateY(1px) scale(1.06, 0.94); border-radius: 50%; }
          100% { transform: none; border-radius: 50%; }
        }
        .asst-melt, .asst-form { transform-origin: 50% 100%; }
        /* Rəng də mayeyə keçir: ağ üz → mavi damla → yenidən ağ üz */
        @keyframes asst-tint-in { 0% { background-color: var(--asst-skin); } 70%, 100% { background-color: #3E7BFA; } }
        @keyframes asst-tint-out { 0%, 25% { background-color: #3E7BFA; } 100% { background-color: var(--asst-skin); } }
        @keyframes asst-face-out { to { opacity: 0; } }
        @keyframes asst-face-in { from { opacity: 0; } to { opacity: 1; } }
        .asst-melt, .asst-form { --asst-skin: #fff; }
        .dark .asst-melt, .dark .asst-form { --asst-skin: #111B2E; }
        .asst-melt { animation: asst-melt ${MELT_MS}ms cubic-bezier(0.55, 0, 0.75, 0.3) forwards; }
        .asst-form { animation: asst-form ${FORM_MS}ms cubic-bezier(0.23, 1, 0.32, 1) both; }
        .asst-melt .asst-eyes { animation: asst-face-out ${Math.round(MELT_MS * 0.6)}ms ease-in forwards; }
        .asst-form .asst-eyes { animation: asst-face-in 320ms ease-out ${Math.round(FORM_MS * 0.35)}ms both; }
        /* Cin: fırlanıb kiçilir və dumana dönür */
        @keyframes asst-poof {
          0% { transform: none; filter: blur(0); opacity: 1; border-radius: 50%; }
          40% { transform: rotate(320deg) scale(1.08, 0.92); filter: blur(0.5px); border-radius: 42% 58% 60% 40% / 55% 40% 60% 45%; }
          100% { transform: rotate(900deg) scale(0.15); filter: blur(8px); opacity: 0; border-radius: 30% 70% 50% 50% / 60% 30% 70% 40%; }
        }
        /* Dumandan başqa formalardan keçərək kürəyə morf olur */
        @keyframes asst-morph {
          0% { transform: rotate(-260deg) scale(0.2); filter: blur(8px); opacity: 0; border-radius: 10% 90% 20% 80% / 80% 20% 90% 10%; }
          30% { transform: rotate(-120deg) scale(0.9, 1.25); filter: blur(2px); opacity: 1; border-radius: 50% 50% 18% 18% / 70% 70% 30% 30%; }
          55% { transform: rotate(-30deg) scale(1.22, 0.82); filter: blur(0); border-radius: 22% 78% 30% 70% / 60% 30% 70% 40%; }
          78% { transform: rotate(6deg) scale(0.95, 1.06); border-radius: 46% 54% 52% 48%; }
          100% { transform: none; filter: blur(0); opacity: 1; border-radius: 50%; }
        }
        .asst-poof { animation: asst-poof ${POOF_MS}ms cubic-bezier(0.55, 0, 0.8, 0.4) forwards; }
        .asst-morph { animation: asst-morph ${MORPH_MS}ms cubic-bezier(0.23, 1, 0.32, 1) both; }
        .asst-poof .asst-eyes { animation: asst-face-out 240ms ease-in forwards; }
        .asst-morph .asst-eyes { animation: asst-face-in 300ms ease-out ${Math.round(MORPH_MS * 0.55)}ms both; }
        .asst-dust { background: radial-gradient(circle, rgba(120,170,255,0.95) 0%, rgba(111,168,255,0.7) 30%, rgba(235,169,192,0.45) 58%, rgba(235,169,192,0) 74%); filter: blur(1.5px); will-change: transform, opacity; }
        .asst-head { background: radial-gradient(circle, #FFFFFF 0%, rgba(150,195,255,0.95) 22%, rgba(62,123,250,0.6) 48%, rgba(235,169,192,0.35) 66%, rgba(235,169,192,0) 78%); filter: blur(3px); will-change: transform, opacity; }
        .dark .asst-dust { background: radial-gradient(circle, rgba(214,230,255,0.75) 0%, rgba(111,168,255,0.45) 38%, rgba(235,169,192,0.18) 62%, rgba(235,169,192,0) 75%); }
        @keyframes asst-hat-in { 0% { transform: translateY(-14px) rotate(-18deg); opacity: 0; } 60% { transform: translateY(2px) rotate(6deg); opacity: 1; } 100% { transform: rotate(-8deg); } }
        .asst-hat { animation: asst-hat-in 520ms cubic-bezier(0.34, 1.56, 0.64, 1) both; transform: rotate(-8deg); }
        @keyframes asst-snow { 0% { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0; } 12% { opacity: 1; } 100% { transform: translate3d(var(--dx), 92px, 0) rotate(200deg); opacity: 0; } }
        .asst-flake { position: absolute; top: 0; width: 6px; height: 6px; border-radius: 50%; background: #fff; box-shadow: 0 0 4px rgba(143,182,255,0.9); animation: asst-snow 1.9s linear infinite; }
        .dark .asst-flake { background: #EAF3FF; }
        @keyframes asst-cloud-in { from { opacity: 0; transform: translateY(6px) scale(0.8); } to { opacity: 1; transform: none; } }
        .asst-cloud { animation: asst-cloud-in 420ms cubic-bezier(0.23, 1, 0.32, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .asst-idle, .asst-melt, .asst-form, .asst-poof, .asst-morph, .asst-hat, .asst-flake, .asst-cloud, .asst-melt .asst-eyes, .asst-form .asst-eyes, .asst-blob .aorb, .asst-jiggle, .asst-eye, .asst-wave, .asst-dot, .asst-panel, .asst-bubble { animation: none; }
        }
      `}</style>

      <style>{ASSISTANT_CSS}</style>
      {open && (
        <div
          className="asst-panel fixed bottom-24 right-4 sm:right-6 z-50 w-[min(92vw,380px)] h-[min(76vh,600px)] flex flex-col rounded-[28px] overflow-hidden border border-white/80 dark:border-[rgba(148,184,238,0.14)] shadow-[0_30px_70px_-24px_rgba(22,119,255,0.45)]"
          style={{ background: isDarkUiNow ? ASSISTANT_BG_DARK : ASSISTANT_BG }}
          role="dialog"
          aria-label={`${ASSISTANT_NAME} köməkçisi`}
        >
          <div className="flex items-center justify-between px-3.5 pt-3.5">
            <button
              type="button"
              onClick={() => { setMessages([{ id: 0, role: 'assistant', text: WELCOME }]); setQuick(QUICK_PROMPTS); spotRef.current = null; }}
              className="size-9 rounded-full aglass grid place-items-center text-slate-700 dark:text-slate-200 hover:text-[#1677FF] transition-colors cursor-pointer"
              aria-label="Yeni söhbət"
              title="Yeni söhbət"
            >
              <RotateCcw className="size-4" />
            </button>
            <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">{ASSISTANT_NAME}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="size-9 rounded-full aglass grid place-items-center text-slate-700 dark:text-slate-200 hover:text-[#1677FF] transition-colors cursor-pointer"
              aria-label="Bağla"
            >
              <X className="size-4" strokeWidth={1.8} />
            </button>
          </div>

          {!messages.some((m) => m.role === 'user') ? (
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center gap-5 px-5 py-3">
              <AssistantGreeting name={userName} label="Dərs və imtahan köməkçisi" />
              <AssistantOrb size={118} mood={mood} />
              {messages.length > 1 && (
                <p className="m-0 max-w-[30ch] text-center text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{messages[messages.length - 1].text}</p>
              )}
            </div>
          ) : (
            <div ref={listRef} className="flex-1 overflow-y-auto px-3.5 py-3 flex flex-col gap-2.5">
              {messages.map((m) =>
                m.role === 'user' ? (
                  <div key={m.id} className="self-end max-w-[85%] whitespace-pre-wrap rounded-[20px] rounded-br-md px-3.5 py-2 text-sm leading-relaxed text-white bg-gradient-to-br from-[#3E7BFA] to-[#6FA8FF] shadow-[0_10px_24px_-14px_rgba(62,123,250,.8)]">
                    {m.text}
                  </div>
                ) : (
                  <div key={m.id} className="self-start max-w-[90%] flex gap-2">
                    <AssistantOrb size={26} className="mt-0.5" />
                    <div className="whitespace-pre-wrap rounded-[20px] rounded-tl-md px-3.5 py-2 text-sm leading-relaxed aglass border border-white/80 dark:border-white/10 text-slate-800 dark:text-slate-100">
                      {m.text}
                    </div>
                  </div>
                ),
              )}
              {loading && (
                <div className="self-start flex gap-2 items-center">
                  <AssistantOrb size={26} listening mood="think" />
                  <div className="rounded-[18px] px-3.5 py-2.5 aglass flex gap-1">
                    <span className="asst-dot w-2 h-2 rounded-full bg-[#3E7BFA]" />
                    <span className="asst-dot w-2 h-2 rounded-full bg-[#3E7BFA]" style={{ animationDelay: '0.2s' }} />
                    <span className="asst-dot w-2 h-2 rounded-full bg-[#3E7BFA]" style={{ animationDelay: '0.4s' }} />
                  </div>
                </div>
              )}
            </div>
          )}

          {!messages.some((m) => m.role === 'user') && (
            <div className="achips flex gap-2 overflow-x-auto px-5 pb-2">
              {quick.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => send(q)}
                  className="shrink-0 h-9 px-3.5 rounded-full aglass border border-white/70 dark:border-white/10 text-[12.5px] font-medium text-slate-700 dark:text-slate-200 hover:text-[#1677FF] dark:hover:text-[#60A9FF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            className="m-3 mt-1 rounded-[22px] bg-white dark:bg-[#111B2E] border border-white dark:border-[rgba(148,184,238,0.14)] shadow-[0_18px_40px_-24px_rgba(22,119,255,.55)] px-3 pt-3 pb-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <div className="flex items-center gap-2">
              <AssistantOrb size={20} />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`${ASSISTANT_NAME}-dən soruş…`}
                maxLength={1000}
                aria-label="Sualını yaz"
                className="a-plain flex-1 h-8 text-sm outline-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div className="flex items-center justify-end gap-2 mt-1.5">
              {speechSupported() && (
                <button type="button" onClick={startVoice} aria-label="Səslə danış" title="Səslə danış" className="a-dark-btn size-9 rounded-full grid place-items-center hover:opacity-90 transition-opacity cursor-pointer">
                  <AudioLines className="size-4" />
                </button>
              )}
              <button type="submit" disabled={loading || !input.trim()} aria-label="Göndər" className="a-send size-9 rounded-full grid place-items-center shadow-[0_8px_18px_-8px_rgba(22,119,255,.9)] disabled:opacity-45 transition-opacity cursor-pointer">
                <ArrowUp className="size-4" />
              </button>
            </div>
          </form>

          {voice && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-between py-6 px-5" style={{ background: isDarkUiNow ? ASSISTANT_BG_DARK : ASSISTANT_BG }}>
              <span className="text-[12.5px] font-medium text-slate-500 dark:text-slate-400">{ASSISTANT_NAME}</span>
              <div className="flex flex-col items-center gap-5">
                <AssistantOrb size={130} listening={listening} />
                <VoiceWave active={listening} />
                <p className="m-0 text-center text-[20px] leading-snug font-light text-slate-500 dark:text-slate-400">
                  {heard ? (
                    <span className="text-slate-900 dark:text-white font-medium">{heard}</span>
                  ) : (
                    <>
                      Hazır olanda <b className="font-bold text-slate-900 dark:text-white">danış</b>,<br />
                      <b className="font-bold text-slate-900 dark:text-white">dinləyirəm</b>.
                    </>
                  )}
                </p>
              </div>
              <div className="w-full flex items-center justify-between max-w-[260px]">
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
      )}

      {/* Maye qatı: axarkən əsas damla və arxasınca gələn damcılar bir-birinə yapışır (gooey filtr) */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="asst-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>
      {trail && <GenieSmoke key={trail.key} trail={trail} />}
      {liquid === 'flow' && travel === 'goo' && (
        <div className="fixed inset-0 z-50 pointer-events-none" style={{ filter: 'url(#asst-goo)' }} aria-hidden="true">
          {[1, 0.62, 0.44, 0.3].map((k, i) => {
            const d = Math.round(SIZE * 0.86 * k);
            return (
              <span
                key={i}
                className="asst-drop absolute left-0 top-0 rounded-full"
                style={{
                  width: d,
                  height: d,
                  transform: `translate3d(${pos.x + (SIZE - d) / 2}px, ${pos.y + SIZE - d - 4}px, 0)`,
                  transition: `transform ${flowMs + i * 140}ms cubic-bezier(0.45, 0, 0.25, 1) ${i * 120}ms`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* Gəzən avatar: yalnız düymənin özü klik qəbul edir, səhifəni bloklamır */}
      <div
        className="fixed left-0 top-0 z-50 pointer-events-none"
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
          opacity: liquid === 'flow' ? 0 : 1,
          transition: moveMs ? `transform ${moveMs}ms cubic-bezier(0.23, 1, 0.32, 1), opacity 260ms ease` : 'opacity 260ms ease',
          width: SIZE,
          height: SIZE,
        }}
      >
        {snow && !open && <SnowCloud />}
        {offer && !open && (
          <div
            role="dialog"
            aria-label={`${ASSISTANT_NAME} təklifi`}
            className={`asst-bubble pointer-events-auto absolute bottom-full mb-2 ${pos.x > window.innerWidth / 2 ? 'right-0' : 'left-0'} w-[260px] rounded-2xl rounded-b-md p-3 bg-white dark:bg-[#141F36] text-slate-800 dark:text-slate-100 border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.2)] shadow-[0_14px_34px_-14px_rgba(22,119,255,0.55)]`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold leading-snug">{offer.line}</p>
              <button
                type="button"
                onClick={() => setOffer(null)}
                aria-label="Bağla"
                className="-mt-1 -mr-1 w-6 h-6 grid place-items-center rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-[#F3F7FD] dark:hover:bg-white/10 shrink-0 cursor-pointer transition-[background-color,color]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="mt-2.5 flex flex-col gap-1.5">
              {offer.prompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    spotRef.current = { ...offer, at: Date.now(), offered: true };
                    setOffer(null);
                    clearTimers();
                    setOpen(true);
                    send(q);
                  }}
                  className="text-left text-xs font-medium px-3 py-2 rounded-xl bg-[#F3F7FD] dark:bg-white/5 hover:bg-[#EAF3FF] dark:hover:bg-[#1677FF]/20 text-slate-700 dark:text-slate-200 hover:text-[#1677FF] dark:hover:text-[#60A9FF] active:scale-[.975] transition-[background-color,color,transform] cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {bubble && !offer && !open && (
          <div
            className={`asst-bubble absolute bottom-full mb-2 ${pos.x > window.innerWidth / 2 ? 'right-0' : 'left-0'} w-max max-w-[240px] rounded-2xl rounded-b-md px-3 py-1.5 text-xs leading-snug font-semibold bg-white dark:bg-[#141F36] text-slate-800 dark:text-slate-100 border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.2)] shadow-[0_8px_20px_-10px_rgba(22,119,255,0.45)]`}
          >
            {bubble}
          </div>
        )}
        <button
          ref={avatarRef}
          type="button"
          onClick={() => {
            if (suppressClick.current) {
              suppressClick.current = false;
              return;
            }
            setOpen((v) => !v);
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            dragRef.current = null;
            setDragging(false);
          }}
          onMouseEnter={() => {
            if (walking) return;
            setJiggle(true);
            flashMood('happy', 1800);
            window.setTimeout(() => setJiggle(false), 900);
          }}
          aria-label={open ? `${ASSISTANT_NAME} pəncərəsini bağla` : `${ASSISTANT_NAME} ilə söhbət et`}
          className={`pointer-events-auto relative w-full h-full rounded-full bg-transparent p-0 touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'} ${
            liquid === 'melt' ? (travel === 'smoke' ? 'asst-poof' : 'asst-melt') : liquid === 'form' ? (travel === 'smoke' ? 'asst-morph' : 'asst-form') : dragging || walking ? '' : 'asst-idle'
          }`}
        >
          <span
            className="asst-stretch block"
            style={{
              transform: stretch.k
                ? `rotate(${stretch.a}deg) scale(${1 + stretch.k}, ${1 - stretch.k * 0.55}) rotate(${-stretch.a}deg)`
                : 'none',
              transition: stretch.k ? 'transform 60ms linear' : 'transform 620ms cubic-bezier(0.34, 1.8, 0.5, 1)',
            }}
          >
            <span className={`asst-blob block relative ${jiggle || wave ? 'asst-jiggle' : ''}`}>
              <AssistantOrb size={SIZE} mood={mood} />
              <OrbEyes look={look} />
              {hat === 'papaq' && liquid !== 'flow' && <Papaq />}
              {hat === 'grad' && liquid !== 'flow' && <GradCap />}
            </span>
          </span>
          {!open && mode === 'home' && (
            <span className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#111B2E]" />
          )}
          {mode === 'perched' && !open && (
            <Sparkles className="absolute -top-2 -left-1 w-4 h-4 text-amber-400" strokeWidth={1.65} aria-hidden="true" />
          )}
        </button>
      </div>
    </>
  );
};

// Cin dumanı: qövs boyunca uçan yumşaq duman topaları və parıltılar (Web Animations API)
const DUST_COUNT = 90;
const GenieSmoke: React.FC<{ trail: Trail }> = ({ trail }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const { from, to, ms } = trail;
    const c = SIZE / 2;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const lift = Math.min(140, 50 + Math.hypot(dx, dy) * 0.2);
    const mid = { x: from.x + dx / 2 + dy * 0.12, y: Math.min(from.y, to.y) - lift };
    const at = (t: number) => ({
      x: (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * mid.x + t * t * to.x + c,
      y: (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * mid.y + t * t * to.y + c,
    });
    // Yumşaq sürət əyrisi: yavaş başlayır, ortada axır, yavaş dayanır
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const rnd = (n: number) => {
      const x = Math.sin(n * 127.1 + trail.key * 0.001) * 43758.5453;
      return x - Math.floor(x);
    };
    const anims: Animation[] = [];

    // 1. Baş: yolu hamar izləyən yumşaq parıltı (60 kadr)
    const head = root.querySelector<HTMLElement>('[data-head]');
    if (head) {
      const frames: Keyframe[] = [];
      const steps = 60;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const p = at(ease(t));
        const sc = 0.55 + Math.sin(t * Math.PI) * 0.35;
        frames.push({
          transform: `translate3d(${p.x - 28}px, ${p.y - 28}px, 0) scale(${sc})`,
          opacity: t < 0.06 ? t / 0.06 : t > 0.9 ? (1 - t) / 0.1 : 1,
        });
      }
      anims.push(head.animate(frames, { duration: ms, easing: 'linear', fill: 'both' }));
    }

    // 2. Toz: yol boyu buraxılır, yerində yavaşca yayılıb əriyir
    root.querySelectorAll<HTMLElement>('[data-dust]').forEach((el, i) => {
      const te = (i / DUST_COUNT) * 0.92;
      const p = at(ease(te));
      const size = Number(el.dataset.size);
      const jx = (rnd(i) - 0.5) * 26;
      const jy = (rnd(i + 50) - 0.5) * 26;
      const driftX = (rnd(i + 100) - 0.5) * 30;
      const driftY = -8 - rnd(i + 150) * 22;
      const life = 1100 + rnd(i + 200) * 900;
      const x0 = p.x - size / 2 + jx;
      const y0 = p.y - size / 2 + jy;
      anims.push(
        el.animate(
          [
            { transform: `translate3d(${x0}px, ${y0}px, 0) scale(0.4)`, opacity: 0 },
            { transform: `translate3d(${x0 + driftX * 0.2}px, ${y0 + driftY * 0.2}px, 0) scale(1)`, opacity: 0.7, offset: 0.15 },
            { transform: `translate3d(${x0 + driftX}px, ${y0 + driftY}px, 0) scale(1.8)`, opacity: 0 },
          ],
          { duration: life, delay: te * ms, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }
        )
      );
    });
    return () => anims.forEach((a) => a.cancel());
  }, [trail]);
  const sizes = Array.from({ length: DUST_COUNT }, (_, i) => 5 + ((i * 7) % 6) * 2);
  return (
    <div ref={ref} className="fixed inset-0 z-50 pointer-events-none" aria-hidden="true">
      {sizes.map((d, i) => (
        <span key={`d${i}`} data-dust="1" data-size={d} className="asst-dust absolute left-0 top-0 rounded-full" style={{ width: d, height: d, opacity: 0 }} />
      ))}
      <span data-head="1" className="asst-head absolute left-0 top-0 rounded-full" style={{ width: 56, height: 56, opacity: 0 }} />
    </div>
  );
};

// Başının üstündə kiçik bulud və yağan qar
const SnowCloud: React.FC = () => (
  <div className="absolute pointer-events-none" style={{ left: -10, top: -SIZE * 0.95, width: SIZE + 20, height: SIZE * 0.95 + SIZE }} aria-hidden="true">
    <svg className="asst-cloud absolute" style={{ left: 8, top: 0, width: SIZE + 4 }} viewBox="0 0 64 30">
      <path d="M14 27 C5 27 3 17 11 15 C11 7 22 4 27 10 C30 3 43 3 45 12 C54 11 60 19 54 26 Z" fill="#FFFFFF" stroke="#D6E6FF" strokeWidth="1.5" />
    </svg>
    {Array.from({ length: 12 }).map((_, i) => (
      <span
        key={i}
        className="asst-flake"
        style={{
          left: 14 + ((i * 37) % (SIZE - 4)),
          top: 22,
          width: 3 + (i % 3) * 1.5,
          height: 3 + (i % 3) * 1.5,
          animationDelay: `${(i * 0.17) % 1.9}s`,
          ['--dx' as string]: `${((i % 5) - 2) * 6}px`,
        }}
      />
    ))}
  </div>
);

// Məzun papağı: qara dördbucaq üst, altlıq və qızılı qotaz
const GradCap: React.FC = () => (
  <svg className="asst-hat absolute pointer-events-none" style={{ left: SIZE * 0.08, top: -SIZE * 0.34, width: SIZE * 0.84 }} viewBox="0 0 48 28" aria-hidden="true">
    <path d="M13 13 V20 C13 23 35 23 35 20 V13 Z" fill="#1E293B" />
    <path d="M24 3 L46 11 L24 19 L2 11 Z" fill="#0F172A" />
    <path d="M24 3 L46 11 L24 19 L2 11 Z" fill="none" stroke="#334155" strokeWidth="0.8" />
    <circle cx="24" cy="11" r="1.6" fill="#F59E0B" />
    <path d="M24 11 L40 14 V22" stroke="#F59E0B" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    <path d="M38.6 21 h2.8 l0.6 5 h-4 z" fill="#F59E0B" />
  </svg>
);

// Kiçik Azərbaycan papağı: yun teksturalı qara-qəhvəyi papaq
const Papaq: React.FC = () => (
  <svg className="asst-hat absolute pointer-events-none" style={{ left: SIZE * 0.17, top: -SIZE * 0.36, width: SIZE * 0.66 }} viewBox="0 0 40 26" aria-hidden="true">
    <path d="M3 22 C3 9 10 3 20 3 C30 3 37 9 37 22 Z" fill="#3B2A20" />
    <rect x="2" y="19" width="36" height="6" rx="3" fill="#2A1D16" />
    {[[9, 10], [15, 7], [22, 6], [29, 9], [12, 15], [19, 12], [26, 14], [33, 16], [7, 17]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="2.1" fill="#5A4232" />
    ))}
  </svg>
);

// Kürənin gözləri: kursoru izləyir, arabir mirtildəyir; maye axında yox olur
const OrbEyes: React.FC<{ look: { dx: number; dy: number } }> = ({ look }) => (
  <svg className="asst-eyes absolute inset-0 pointer-events-none" viewBox="0 0 64 64" aria-hidden="true">
    <g className="asst-eye">
      <ellipse cx={25 + look.dx} cy={31 + look.dy} rx="3.2" ry="4.2" fill="#0F2B5B" />
      <ellipse cx={39 + look.dx} cy={31 + look.dy} rx="3.2" ry="4.2" fill="#0F2B5B" />
      <circle cx={26.1 + look.dx} cy={29.6 + look.dy} r="1.1" fill="#fff" />
      <circle cx={40.1 + look.dx} cy={29.6 + look.dy} r="1.1" fill="#fff" />
    </g>
    <path d={`M${28 + look.dx * 0.5} 39 Q${32 + look.dx * 0.5} 42.5 ${36 + look.dx * 0.5} 39`} stroke="#0F2B5B" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.75" />
  </svg>
);

export default BiloraAssistant;
