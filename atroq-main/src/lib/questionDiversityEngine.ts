// src/lib/questionDiversityEngine.ts
// EDUNEX - Universal Subject Topic Analyzer, Multi-Angle Question Synthesizer & Cross-Test Deduplication Engine

import { Question } from '../types';

export interface QuestionArchetype {
  archetypeId: string;
  qText: string;
  correct: string;
  wrongs: [string, string, string, string];
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  skill: string;
  subtopic: string;
  keywords?: string[];
  gradeMin?: number;
  gradeMax?: number;
}

export interface HistoryRecord {
  exactFp: string;
  skeletonFp: string;
  archetypeId?: string;
  tokens: string[];
  qText: string;
  subject: string;
  topic: string;
  createdAt: number;
}

const HISTORY_STORAGE_KEY = 'edunex_ai_question_history_v1';
const MAX_HISTORY_PER_SUBJECT = 300;
const inMemoryHistory: HistoryRecord[] = [];

/** Normalizes text for exact comparison */
export function normalizeExact(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/\$[^$]*\$/g, (m) => m.replace(/\s+/g, ''))
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Computes structural skeleton by masking numbers, variables, and option letters
 * so "2x + 3 = 11" and "5x + 7 = 22" share the SAME structural skeleton.
 */
export function computeStructuralSkeleton(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/\d+(?:[.,]\d+)?/g, '#')
    .replace(/\$[^$]+\$/g, (m) => m.replace(/\d+/g, '#').replace(/\b[a-z]\b/g, 'v'))
    .replace(/\b[a-z]\b/g, 'v')
    .replace(/[^\p{L}#]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Extracts meaningful content tokens (length >= 3) for semantic/lexical overlap */
export function extractContentTokens(text: string): string[] {
  const stop = new Set([
    'və', 'ilə', 'üçün', 'hansı', 'hansıdır', 'nədir', 'tapın', 'hesablayın',
    'müəyyən', 'edin', 'aşağıdakılardan', 'biridir', 'doğrudur', 'yanlışdır',
    'olan', 'görə', 'kimi', 'daha', 'çox', 'ən', 'hər', 'bir', 'neçə', 'nə',
    'ifadəsinin', 'qiymətini', 'cəmini', 'fərqini', 'hasilini', 'nisbətini'
  ]);
  const words = normalizeExact(text).split(' ');
  return Array.from(new Set(words.filter((w) => w.length >= 3 && !stop.has(w))));
}

export function tokenSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setB = new Set(b);
  let inter = 0;
  for (const t of a) {
    if (setB.has(t)) inter++;
  }
  const union = a.length + b.length - inter;
  return union === 0 ? 0 : inter / union;
}

function loadHistory(): HistoryRecord[] {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
  }
  return inMemoryHistory;
}

function saveHistory(records: HistoryRecord[]): void {
  inMemoryHistory.length = 0;
  inMemoryHistory.push(...records);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records));
    } catch {}
  }
}

export function clearQuestionHistory(subject?: string): void {
  if (!subject) {
    saveHistory([]);
    return;
  }
  const sLower = subject.toLowerCase();
  const kept = loadHistory().filter((r) => r.subject.toLowerCase() !== sLower);
  saveHistory(kept);
}

/**
 * Checks whether a candidate question duplicates or structurally clones
 * any previously generated question for the same subject.
 */
export function isQuestionRepeatedInHistory(
  qText: string,
  subject: string,
  archetypeId?: string
): boolean {
  const exactFp = normalizeExact(qText);
  const skeletonFp = computeStructuralSkeleton(qText);
  const tokens = extractContentTokens(qText);
  const sLower = (subject || '').toLowerCase();

  const history = loadHistory().filter((r) => r.subject.toLowerCase() === sLower);

  for (const rec of history) {
    if (archetypeId && rec.archetypeId && rec.archetypeId === archetypeId) return true;
    if (rec.exactFp === exactFp) return true;
    if (skeletonFp.length >= 12 && rec.skeletonFp === skeletonFp) return true;
    if (tokens.length >= 4 && tokenSimilarity(tokens, rec.tokens) >= 0.62) return true;
  }
  return false;
}

/**
 * Persists newly generated questions into the cross-test history store.
 */
export function recordGeneratedQuestionsToHistory(
  questions: Array<{ question_text: string; topic?: string; archetypeId?: string }>,
  subject: string,
  defaultTopic: string = ''
): void {
  const existing = loadHistory();
  const sLower = (subject || '').toLowerCase();
  const now = Date.now();

  const additions: HistoryRecord[] = questions
    .filter((q) => q.question_text && q.question_text.trim().length > 5)
    .map((q) => ({
      exactFp: normalizeExact(q.question_text),
      skeletonFp: computeStructuralSkeleton(q.question_text),
      archetypeId: q.archetypeId,
      tokens: extractContentTokens(q.question_text),
      qText: q.question_text,
      subject,
      topic: q.topic || defaultTopic,
      createdAt: now,
    }));

  const subjectRecords = [...existing.filter((r) => r.subject.toLowerCase() === sLower), ...additions].slice(
    -MAX_HISTORY_PER_SUBJECT
  );
  const otherRecords = existing.filter((r) => r.subject.toLowerCase() !== sLower);
  saveHistory([...otherRecords, ...subjectRecords]);
}

/**
 * Returns recent question stems as negative context for live AI prompts (Gemini / Gateway).
 */
export function getRecentNegativeContextForPrompt(subject: string, limit: number = 25): string {
  const sLower = (subject || '').toLowerCase();
  const recent = loadHistory()
    .filter((r) => r.subject.toLowerCase() === sLower)
    .slice(-limit);
  if (recent.length === 0) return '';
  return recent.map((r, i) => `${i + 1}. ${r.qText.slice(0, 140)}`).join('\n');
}

/**
 * Returns raw recent question stems for a subject to seed negative context arrays.
 */
export function getRecentNegativeStems(subject: string, limit: number = 30): string[] {
  const sLower = (subject || '').toLowerCase();
  return loadHistory()
    .filter((r) => r.subject.toLowerCase() === sLower)
    .slice(-limit)
    .map((r) => r.qText);
}

/**
 * Checks whether a candidate question duplicates or structurally clones
 * any question already accepted in the current test batch.
 */
export function isQuestionRepeatedInBatch(
  qText: string,
  batch: Array<{ question_text: string }>
): boolean {
  const exactFp = normalizeExact(qText);
  const skeletonFp = computeStructuralSkeleton(qText);
  const tokens = extractContentTokens(qText);

  for (const existing of batch) {
    const eExact = normalizeExact(existing.question_text);
    const eSkel = computeStructuralSkeleton(existing.question_text);
    const eTokens = extractContentTokens(existing.question_text);
    if (eExact === exactFp) return true;
    if (skeletonFp.length >= 10 && eSkel === skeletonFp) return true;
    if (tokens.length >= 4 && tokenSimilarity(tokens, eTokens) >= 0.6) return true;
  }
  return false;
}

/**
 * Quality control check for a generated question before showing to the teacher.
 */
export function validateQuestionQuality(q: Question): { ok: boolean; reason?: string } {
  if (!q.question_text || q.question_text.trim().length < 8) {
    return { ok: false, reason: 'Sual mətni çox qısadır' };
  }
  if (q.question_type === 'single_choice') {
    if (!Array.isArray(q.options) || q.options.length < 4) {
      return { ok: false, reason: 'Variant sayı kifayət deyil' };
    }
    const cleanTexts = q.options.map((o) => normalizeExact(o.text || ''));
    if (cleanTexts.some((t) => !t)) {
      return { ok: false, reason: 'Boş cavab variantı var' };
    }
    if (new Set(cleanTexts).size < q.options.length) {
      return { ok: false, reason: 'Təkrarlanan cavab variantları var' };
    }
    const correctCount = q.options.filter((o) => o.is_correct).length;
    if (correctCount !== 1) {
      return { ok: false, reason: 'Düzgün cavab sayı 1 olmalıdır' };
    }
  } else if (!q.correct_answer || !String(q.correct_answer).trim()) {
    return { ok: false, reason: 'Açıq sualın cavabı boşdur' };
  }
  return { ok: true };
}

let angleCounter = 0;
export function getNextPedagogicalAngle(subject: string): string {
  angleCounter = (angleCounter + 1) % 1000;
  const s = (subject || '').toLowerCase();
  const mathAngles = [
    'Hesablama, tənliklər və ədədi ifadələr',
    'Məntiqi mühakimə, kəmiyyətlərin müqayisəsi və tərs məsələlər',
    'Real-həyat situasiyası və mətn məsələləri',
    'Qrafik, funksiya, həndəsi xassə və diaqram təhlili'
  ];
  const historyAngles = [
    'Xronologiya, əsas hadisələr və tarixi dövrlər',
    'Səbəb-nəticə əlaqələri, siyasi və iqtisadi islahatlar',
    'Tarixi şəxsiyyətlər, beynəlxalq müqavilələr və diplomatiya',
    'Tarixi mənbələrin təhlili, mədəniyyət və müqayisəli suallar'
  ];
  const generalAngles = [
    'Əsas anlayışlar və nəzəri biliklər',
    'Praktiki tətbiqetmə və situasiya sualları',
    'Səbəb-nəticə, müqayisə və analitik təhlil',
    'Məntiqi nəticə çıxarma və xüsusi hallar'
  ];
  const pool = /riyaziyyat|cəbr|həndəsə/i.test(s)
    ? mathAngles
    : /tarix/i.test(s)
      ? historyAngles
      : generalAngles;
  return pool[angleCounter % pool.length];
}

export interface TopicAnalysis {
  subjectFamily: string;
  angles: string[];
}

export function analyzeSubjectAndTopic(subject: string, topic: string): TopicAnalysis {
  const s = (subject || '').toLowerCase();
  if (s.includes('azərbaycan dili') || s.includes('ana dili')) {
    return {
      subjectFamily: 'azerbaijani',
      angles: ['orfoepiya', 'orfoqrafiya', 'leksika', 'morfologiya', 'sintaksis', 'durğu işarələri', 'üslubiyyat', 'mətn təhlili'],
    };
  }
  if (s.includes('riyaz') || s.includes('cəbr') || s.includes('həndəsə')) {
    return {
      subjectFamily: 'math',
      angles: ['hesablama', 'tənlik', 'mətnli məsələ', 'müqayisə', 'məntiq', 'həndəsə', 'bərabərsizlik', 'tətbiq'],
    };
  }
  if (s.includes('fizik')) {
    return {
      subjectFamily: 'physics',
      angles: ['düstur', 'hesablama', 'fiziki hadisə', 'qrafik təhlili', 'ölçü vahidi', 'qanunauyğunluq', 'praktik məsələ', 'müqayisə'],
    };
  }
  if (s.includes('kimya')) {
    return {
      subjectFamily: 'chemistry',
      angles: ['reaksiya tənliyi', 'maddə xassəsi', 'hesablama', 'rabitə tipi', 'oksidləşmə dərəcəsi', 'məhlul', 'təsnifat', 'tətbiq'],
    };
  }
  if (s.includes('biologiya')) {
    return {
      subjectFamily: 'biology',
      angles: ['hüceyrə və orqanoid', 'fizioloji proses', 'səbəb-nəticə', 'müqayisə', 'təkamül və ekologiya', 'genetika', 'anatomiya', 'sxem təhlili'],
    };
  }
  if (s.includes('tarix')) {
    return {
      subjectFamily: 'history',
      angles: ['xronologiya', 'tarixi şəxsiyyət', 'səbəb-nəticə', 'müqavilə və sənəd', 'dövlət quruluşu', 'mədəniyyət', 'müqayisə', 'ardıcıllıq'],
    };
  }
  if (s.includes('coğrafiya')) {
    return {
      subjectFamily: 'geography',
      angles: ['koordinat və miqyas', 'iqlim və atmosfer', 'hidrosfer', 'relyef və litosfer', 'iqtisadi coğrafiya', 'Azərbaycan coğrafiyası', 'statistik təhlil', 'müqayisə'],
    };
  }
  if (s.includes('informatika') || s.includes('rəqəmsal')) {
    return {
      subjectFamily: 'informatics',
      angles: ['say sistemləri', 'alqoritm', 'proqramlaşdırma', 'məntiq qapıları', 'şəbəkə', 'verilənlər bazası', 'informasiya ölçüsü', 'kibertəhlükəsizlik'],
    };
  }
  if (s.includes('ingilis') || s.includes('english')) {
    return {
      subjectFamily: 'english',
      angles: ['tense', 'modal verbs', 'passive voice', 'conditionals', 'prepositions', 'vocabulary', 'word formation', 'reading logic'],
    };
  }
  if (s.includes('ədəbiyyat')) {
    return {
      subjectFamily: 'literature',
      angles: ['janr və növ', 'bədii təsvir vasitəsi', 'əsər və müəllif', 'obraz təhlili', 'əruz və heca', 'ideya-məzmun', 'tarixi mərhələ', 'müqayisə'],
    };
  }
  return {
    subjectFamily: 'general',
    angles: ['anlayış', 'təhlil', 'müqayisə', 'səbəb-nəticə', 'praktik tətbiq', 'ardıcıllıq', 'təsnifat', 'nəticə çıxarma'],
  };
}

// Helper to build compact QuestionArchetype entries
function mk(
  archetypeId: string,
  qText: string,
  correct: string,
  wrongs: [string, string, string, string],
  explanation: string,
  difficulty: 'easy' | 'medium' | 'hard',
  skill: string,
  subtopic: string,
  keywords: string[] = []
): QuestionArchetype {
  return { archetypeId, qText, correct, wrongs, explanation, difficulty, skill, subtopic, keywords };
}

// Rich, non-repetitive archetype pools (50+ structurally distinct archetypes per major subject)
const PHYSICS_BANK: QuestionArchetype[] = [
  mk('phy-01', 'Cismin təcili ilə ona təsir edən əvəzləyici qüvvə arasındakı asılılıq hansıdır?', 'Düz mütənasibdir ($a = F/m$)', ['Tərs mütənasibdir', 'Kvadratik asılıdır', 'Asılı deyildir', 'Yalnız sürətdən asılıdır'], 'Nyutonun II qanununa görə $a = F/m$.', 'easy', 'knowledge', 'Nyuton qanunları', ['nyuton', 'qüvvə', 'təcil', 'mexanika']),
  mk('phy-02', 'Beynəlxalq Sistemdə (BS) işin və enerjinin ölçü vahidi hansıdır?', 'Coul (C)', ['Vatt (Vt)', 'Nyuton (N)', 'Paskal (Pa)', 'Volt (V)'], 'İş və enerji BS-də Coul (1 C = 1 N·m) ilə ölçülür.', 'easy', 'knowledge', 'İş və enerji', ['iş', 'enerji', 'vahid']),
  mk('phy-03', 'Düzxətli bərabərsürətli hərəkətdə sürətin zamandan asılılıq qrafiki ($v(t)$) necə görünür?', 'Zaman oxuna paralel düz xətt', ['Koordinat başlanğıcından keçən maili xətt', 'Parabola', 'Hiperbola', 'Şaquli düz xətt'], 'Bərabərsürətli hərəkətdə $v = \\text{const}$ olduğu üçün qrafik zaman oxuna paraleldir.', 'easy', 'graph', 'Kinematika', ['hərəkət', 'sürət', 'qrafik', 'kinematika']),
  mk('phy-04', 'Sərbəstdüşmə təcilinin ($g$) Yer səthindəki təqribi qiyməti nəyə bərabərdir?', '$9{,}8\\text{ m/san}^2$', ['$6{,}67\\text{ m/san}^2$', '$1{,}6\\text{ m/san}^2$', '$3{,}14\\text{ m/san}^2$', '$12{,}5\\text{ m/san}^2$'], 'Yer səthi yaxınlığında $g \\approx 9{,}8\\text{ m/san}^2$ (məsələlərdə $10\\text{ m/san}^2$).', 'easy', 'knowledge', 'Sərbəstdüşmə', ['düşmə', 'təcil', 'qravitasiya']),
  mk('phy-05', 'Cismin kinetik enerjisi sürəti 2 dəfə artdıqda necə dəyişər?', '4 dəfə artar', ['2 dəfə artar', '2 dəfə azalar', '4 dəfə azalar', 'Dəyişməz'], '$E_k = \\frac{mv^2}{2}$ olduğundan sürət 2 dəfə artanda $E_k$ $2^2 = 4$ dəfə artır.', 'medium', 'analysis', 'İş və enerji', ['enerji', 'kinetik', 'sürət']),
  mk('phy-06', 'Qapalı konturda naqildən keçən cərəyan şiddətinin gərginlikdən asılılığını hansı qanun ifadə edir?', 'Om qanunu ($I = U/R$)', ['Kulon qanunu', 'Arximed qanunu', 'Faradey qanunu', 'Paskal qanunu'], 'Dövrə hissəsi üçün Om qanunu $I = U/R$ şəklindədir.', 'easy', 'knowledge', 'Elektrik cərəyanı', ['cərəyan', 'om', 'gərginlik', 'müqavimət']),
  mk('phy-07', 'İki eyni $10\\text{ Om}$ rezistor paralel birləşdirildikdə ümumi müqavimət neçə Om olar?', '$5\\text{ Om}$', ['$20\\text{ Om}$', '$10\\text{ Om}$', '$2{,}5\\text{ Om}$', '$100\\text{ Om}$'], 'Paralel birləşmədə eyni iki müqavimət üçün $R_{\\text{üm}} = R/2 = 5\\text{ Om}$.', 'medium', 'calculation', 'Elektrik cərəyanı', ['rezistor', 'müqavimət', 'paralel']),
  mk('phy-08', 'Maye və ya qazların təzyiqi bütün istiqamətlərə dəyişmədən ötürməsi hansı qanundur?', 'Paskal qanunu', ['Bernulli qanunu', 'Boyl-Mariott qanunu', 'Huk qanunu', 'Nyutonun III qanunu'], 'Paskal qanununa əsasən maye və qazlar xarici təzyiqi hər tərəfə bərabər ötürür.', 'easy', 'knowledge', 'Hidrostatika', ['təzyiq', 'maye', 'paskal']),
  mk('phy-09', 'Elastik yayı $x$ qədər uzatdıqda yaranan elastiklik qüvvəsi hansı düsturla tapılır?', '$F = kx$', ['$F = ma$', '$F = \\mu N$', '$F = \\rho g V$', '$F = qE$'], 'Huk qanununa görə $F_{\\text{el}} = kx$.', 'easy', 'knowledge', 'Qüvvələr', ['yay', 'huk', 'elastiklik']),
  mk('phy-10', 'Cismin impulsu hansı fiziki kəmiyyətlərin hasilinə bərabərdir?', 'Kütlə ilə sürətin ($p = mv$)', ['Qüvvə ilə yolun', 'Kütlə ilə təcilin', 'Sürət ilə zamanın', 'Təzyiq ilə sahənin'], 'Cismin impulsu $\\vec{p} = m\\vec{v}$ düsturu ilə təyin olunur.', 'easy', 'knowledge', 'İmpuls', ['impuls', 'kütlə', 'sürət']),
  mk('phy-11', 'İzotermik prosesdə ideal qazın hansı parametri sabit qalır?', 'Temperatur ($T = \\text{const}$)', ['Həcm ($V = \\text{const}$)', 'Təzyiq ($p = \\text{const}$)', 'Sıxlıq ($\\rho = \\text{const}$)', 'Kütlə sıfıra bərabər olur'], 'İzotermik proses sabit temperaturda baş verir.', 'easy', 'knowledge', 'Termodinamika', ['qaz', 'temperatur', 'izotermik']),
  mk('phy-12', 'İşığın vakuumdakı sürəti təqribən nə qədərdir?', '$3 \\cdot 10^8\\text{ m/san}$', ['$3 \\cdot 10^5\\text{ m/san}$', '$340\\text{ m/san}$', '$1{,}5 \\cdot 10^8\\text{ m/san}$', '$9{,}8 \\cdot 10^6\\text{ m/san}$'], 'Vakuumda işığın yayılma sürəti $c \\approx 3 \\cdot 10^8\\text{ m/san}$-dir.', 'easy', 'knowledge', 'Optika', ['işıq', 'optika', 'sürət']),
  mk('phy-13', 'Riyazi rəqqasın rəqs periodu hansı kəmiyyətdən asılıdır?', 'Rəqqasın uzunluğundan və $g$-dən ($T = 2\\pi\\sqrt{l/g}$)', ['Rəqqasın kütləsindən', 'Rəqs amplitudundan', 'Kürəciyin materialından', 'Yalnız rəqs tezliyinin kvadratından'], 'Riyazi rəqqasın periodu kütlədən asılı deyil, $T = 2\\pi\\sqrt{l/g}$.', 'medium', 'analysis', 'Rəqslər və dalğalar', ['rəqqas', 'period', 'rəqs']),
  mk('phy-14', 'Elektrik yükünün ölçü vahidi hansıdır?', 'Kulon (Kl)', ['Amper (A)', 'Volt (V)', 'Om', 'Tesla (Tl)'], 'Elektrik yükü BS-də Kulon (Kl) ilə ölçülür.', 'easy', 'knowledge', 'Elektrostatika', ['yük', 'elektrik', 'kulon']),
  mk('phy-15', 'Səs dalğaları vakuumda niyə yayıla bilmir?', 'Mexaniki dalğa olduğu üçün elastik mühit tələb edir', ['Tezliyi çox yüksəkdir', 'Dalğa uzunluğu sıfırdır', 'Eninə elektromaqnit dalğasıdır', 'Yalnız işıq sürəti ilə yayılır'], 'Səs mexaniki dalğadır və yayılması üçün maddə mühiti (qaz, maye, bərk) vacibdir.', 'medium', 'reasoning', 'Rəqslər və dalğalar', ['səs', 'dalğa', 'vakuum']),
  mk('phy-16', 'İstilik mühərrikinin Faydalı İş Əmsalı (FİƏ) hansı ifadə ilə hesablanır?', '$\\eta = \\frac{Q_1 - Q_2}{Q_1} \\cdot 100\\%$', ['$\\eta = \\frac{Q_1}{Q_2} \\cdot 100\\%$', '$\\eta = (Q_1 + Q_2) \\cdot 100\\%$', '$\\eta = \\frac{Q_2}{Q_1 - Q_2}$', '$\\eta = A \\cdot Q_1$'], 'Qızdırıcıdan alınan $Q_1$ və soyuducuya verilən $Q_2$ ilə $\\eta = \\frac{Q_1 - Q_2}{Q_1}\\cdot 100\\%$.', 'medium', 'knowledge', 'Termodinamika', ['istilik', 'fİə', 'mühərrik']),
  mk('phy-17', 'Maqnit induksiya vektorunun BS-də vahidi hansıdır?', 'Tesla (Tl)', ['Veber (Vb)', 'Henri (Hn)', 'Farad (F)', 'Hers (Hs)'], 'Maqnit induksiyası Tesla (Tl) ilə ölçülür.', 'easy', 'knowledge', 'Maqnetizm', ['maqnit', 'induksiya', 'tesla']),
  mk('phy-18', 'İki nöqtəvi yük arasındakı məsafə 3 dəfə artırıldıqda Kulon qüvvəsi necə dəyişər?', '9 dəfə azalar', ['3 dəfə azalar', '3 dəfə artar', '9 dəfə artar', 'Dəyişməz'], '$F = k\\frac{|q_1 q_2|}{r^2}$ olduğundan $r$ 3 dəfə artanda $F$ $3^2 = 9$ dəfə azalır.', 'medium', 'analysis', 'Elektrostatika', ['kulon', 'yük', 'məsafə']),
  mk('phy-19', 'İşığın bir mühitdən digərinə keçərkən istiqamətini dəyişməsi hadisəsi necə adlanır?', 'İşığın sınması', ['İşığın dispersiyası', 'İşığın interferensiyası', 'Fotoeffekt', 'Polyarlaşma'], 'İki mühit sərhədində sürət dəyişdiyi üçün işıq şüası sınır.', 'easy', 'knowledge', 'Optika', ['işıq', 'sınma', 'optika']),
  mk('phy-20', 'Kütləsi $2\\text{ kq}$ olan cisim $3\\text{ m/san}$ sürətlə hərəkət edir. Onun kinetik enerjisi neçə Couldur?', '$9\\text{ C}$', ['$6\\text{ C}$', '$18\\text{ C}$', '$3\\text{ C}$', '$12\\text{ C}$'], '$E_k = \\frac{2 \\cdot 3^2}{2} = 9\\text{ C}$.', 'easy', 'calculation', 'İş və enerji', ['kinetik', 'enerji', 'hesablama']),
  mk('phy-21', 'Atom nüvəsi hansı zərrəciklərdən təşkil olunmuşdur?', 'Protonlardan və neytronlardan', ['Elektronlardan və protonlardan', 'Yalnız elektronlardan', 'Fotonlardan və elektronlardan', 'Yalnız neytronlardan'], 'Atomun nüvəsi müsbət protonlar və yüksüz neytronlardan ibarətdir.', 'easy', 'knowledge', 'Atom və nüvə fizikası', ['atom', 'nüvə', 'proton', 'neytron']),
  mk('phy-22', 'Güc ($P$) ilə iş ($A$) və zaman ($t$) arasındakı düzgün əlaqə hansıdır?', '$P = \\frac{A}{t}$', ['$P = A \\cdot t$', '$P = \\frac{t}{A}$', '$P = A^2 \\cdot t$', '$P = m \\cdot t$'], 'Güc vahid zamanda görülən işə bərabərdir: $P = A/t$.', 'easy', 'knowledge', 'İş və enerji', ['güc', 'iş', 'zaman']),
  mk('phy-23', 'Arximed qüvvəsi hansı amildən asılı DEYİLDİR?', 'Cismin hazırlandığı maddənin sıxlığından', ['Mayenin sıxlığından', 'Cismin mayeyə batan hissəsinin həcmindən', 'Sərbəstdüşmə təcilindən', 'Mayenin növündən'], '$F_A = \\rho_{\\text{maye}} g V_{\\text{batan}}$ — cismin öz sıxlığından asılı deyil.', 'medium', 'reasoning', 'Hidrostatika', ['arximed', 'maye', 'sıxlıq']),
  mk('phy-24', 'Sabit cərəyanlı naqilin ətrafında hansı sahə yaranır?', 'Maqnit sahəsi', ['Yalnız qravitasiya sahəsi', 'Yalnız səs sahəsi', 'Heç bir sahə yaranmır', 'Nüvə sahəsi'], 'Hərəkət edən yüklər (elektrik cərəyanı) ətrafında maqnit sahəsi yaradır.', 'easy', 'knowledge', 'Maqnetizm', ['cərəyan', 'maqnit', 'sahə']),
  mk('phy-25', 'Suyun normal atmosfer təzyiqində qaynama temperaturu nə qədərdir?', '$100^\\circ\\text{C}$ ($373\\text{ K}$)', ['$0^\\circ\\text{C}$', '$50^\\circ\\text{C}$', '$273\\text{ K}$', '$120^\\circ\\text{C}$'], 'Normal təzyiqdə təmiz su $100^\\circ\\text{C}$-də qaynayır.', 'easy', 'knowledge', 'İstilik hadisələri', ['su', 'qaynama', 'temperatur']),
];

const CHEMISTRY_BANK: QuestionArchetype[] = [
  mk('chm-01', 'Aşağıdakı maddələrdən hansı kovalent polyar rabitəli mürəkkəb maddədir?', 'Su ($\text{H}_2\text{O}$)', ['Oksigen qazı ($\text{O}_2$)', 'Natrium-xlorid ($\text{NaCl}$)', 'Dəmir ($\text{Fe}$)', 'Azot qazı ($\text{N}_2$)'], 'Müxtəlif qeyri-metallar (H və O) arasında kovalent polyar rabitə yaranır.', 'easy', 'knowledge', 'Kimyəvi rabitə', ['rabitə', 'kovalent', 'molekul']),
  mk('chm-02', 'Kimyəvi reaksiyanın sürətinə katalizatorun təsiri necədir?', 'Aktivləşmə enerjisini azaldaraq reaksiyanı sürətləndirir', ['Reaksiyanın istilik effektini dəyişir', 'Reaksiya məhsulunun kütləsini artırır', 'Reaksiyanı tamamilə dayandırır', 'Kimyəvi tarazlığı sağa yönəldir'], 'Katalizator reaksiya yolunu dəyişib aktivləşmə enerjisini azaldır, özü sərf olunmur.', 'medium', 'reasoning', 'Reaksiya sürəti', ['katalizator', 'reaksiya', 'sürət']),
  mk('chm-03', 'Kalium-permanqanat ($\text{KMnO}_4$) birləşməsində manqanın (Mn) oksidləşmə dərəcəsi neçədir?', '$+7$', ['$+4$', '$+6$', '$+2$', '$-1$'], '$+1 + x + 4(-2) = 0 \\Rightarrow x = +7$.', 'medium', 'calculation', 'Oksidləşmə dərəcəsi', ['oksidləşmə', 'valentlik', 'birləşmə']),
  mk('chm-04', 'Normal şəraitdə (n.ş.) $1\\text{ mol}$ istənilən qazın tutduğu həcm nə qədərdir?', '$22{,}4\\text{ litr}$', ['$11{,}2\\text{ litr}$', '$44{,}8\\text{ litr}$', '$6{,}02\\text{ litr}$', '$18\\text{ litr}$'], 'Avoqadro qanununa görə 1 mol qaz n.ş.-də $22{,}4\\text{ l}$ həcm tutur.', 'easy', 'knowledge', 'Mol və qaz qanunları', ['mol', 'həcm', 'qaz']),
  mk('chm-05', 'pH şkalasında turş mühiti hansı qiymətlər göstərir?', '$\\text{pH} < 7$', ['$\\text{pH} = 7$', '$\\text{pH} > 7$', '$\\text{pH} = 14$'], 'Neytral mühit pH=7, turş mühit pH<7, qələvi mühit pH>7 olur.', 'easy', 'knowledge', 'Turşular və əsaslar', ['turşu', 'ph', 'mühit']),
  mk('chm-06', 'Alkanların ümumi formulu hansıdır?', '$\\text{C}_n\\text{H}_{2n+2}$', ['$\\text{C}_n\\text{H}_{2n}$', '$\\text{C}_n\\text{H}_{2n-2}$', '$\\text{C}_n\\text{H}_{2n-6}$', '$\\text{C}_n\\text{H}_n$'], 'Doymuş karbohidrogenlər (alkanlar) $\\text{C}_n\\text{H}_{2n+2}$ formuluna malikdir.', 'easy', 'knowledge', 'Üzvi kimya', ['alkan', 'üzvi', 'karbohidrogen']),
  mk('chm-07', 'Dövrü sistemdə eyni qrupda yuxarıdan aşağıya doğru atom radiusu necə dəyişir?', 'Artır', ['Azalır', 'Dəyişmir', 'Əvvəl artır, sonra sıfır olur', 'Yalnız qeyri-metallarda azalır'], 'Qrup üzrə aşağı getdikcə elektron təbəqələrinin sayı artdığı üçün radius böyüyür.', 'medium', 'analysis', 'Dövrü qanun', ['dövrü', 'atom', 'radius']),
  mk('chm-08', 'Hansı reaksiya neytrallaşma reaksiyasıdır?', '$\\text{HCl} + \\text{NaOH} \\rightarrow \\text{NaCl} + \\text{H}_2\\text{O}$', ['$\\text{C} + \\text{O}_2 \\rightarrow \\text{CO}_2$', '$\\text{CaCO}_3 \\rightarrow \\text{CaO} + \\text{CO}_2$', '$\\text{Zn} + 2\\text{HCl} \\rightarrow \\text{ZnCl}_2 + \\text{H}_2$', '$2\\text{H}_2 + \\text{O}_2 \\rightarrow 2\\text{H}_2\\text{O}$'], 'Turşu ilə əsasın duz və su əmələ gətirməsi neytrallaşma reaksiyasıdır.', 'easy', 'knowledge', 'Reaksiya tipləri', ['reaksiya', 'neytrallaşma', 'turşu']),
  mk('chm-09', '$200\\text{ q}$ $15\\%$-li duz məhlulunda neçə qram duz həll olmuşdur?', '$30\\text{ q}$', ['$15\\text{ q}$', '$45\\text{ q}$', '$60\\text{ q}$', '$20\\text{ q}$'], '$m_{\\text{duz}} = 200 \\cdot 0{,}15 = 30\\text{ q}$.', 'easy', 'calculation', 'Məhlullar', ['məhlul', 'faiz', 'duz']),
  mk('chm-10', 'Hansı metal adi şəraitdə su ilə şiddətli reaksiya verib hidrogen ayırır?', 'Natrium ($\text{Na}$)', ['Mis ($\text{Cu}$)', 'Qızıl ($\text{Au}$)', 'Gümüş ($\text{Ag}$)', 'Platin ($\text{Pt}$)'], 'Qələvi metallar (Na, K) su ilə adi şəraitdə aktiv reaksiya verir.', 'easy', 'knowledge', 'Metallar', ['metal', 'natrium', 'reaksiya']),
  mk('chm-11', 'İon rabitəsi hansı atomlar arasında yaranır?', 'Tipik metal və tipik qeyri-metal arasında', ['İki eyni qeyri-metal arasında', 'Yalnız təsirsiz qazlar arasında', 'İki metal atomu arasında', 'Yalnız hidrogen atomları arasında'], 'Elektron vermə və alma nəticəsində əks yüklü ionlar arasında ion rabitəsi yaranır.', 'easy', 'knowledge', 'Kimyəvi rabitə', ['ion', 'rabitə', 'metal']),
  mk('chm-12', 'Avoqadro sabiti ($N_A$) nəyə bərabərdir?', '$6{,}02 \\cdot 10^{23}\\text{ mol}^{-1}$', ['$22{,}4\\text{ mol}^{-1}$', '$3{,}14 \\cdot 10^{23}$', '$1{,}6 \\cdot 10^{-19}$', '$6{,}02 \\cdot 10^{12}$'], '1 mol maddədə $6{,}02 \\cdot 10^{23}$ sayda hissəcik var.', 'easy', 'knowledge', 'Mol və qaz qanunları', ['avoqadro', 'mol']),
  mk('chm-13', 'Oksidləşmə-reduksiya reaksiyasında elektron verən hissəcik necə adlanır?', 'Reduksiyaedici', ['Oksidləşdirici', 'Katalizator', 'İndikator', 'Elektrolit'], 'Elektron verən atom/ion oksidləşir və reduksiyaedici adlanır.', 'medium', 'knowledge', 'Oksidləşmə-reduksiya', ['reduksiya', 'elektron']),
  mk('chm-14', 'Etilen ($\text{C}_2\text{H}_4$) molekulunda karbon atomları hansı hibridləşmə halındadır?', '$sp^2$', ['$sp^3$', '$sp$', '$sp^3d$', 'Hibridləşmə yoxdur'], 'İkiqat rabitəli karbon atomları $sp^2$ hibridləşməsindədir.', 'medium', 'knowledge', 'Üzvi kimya', ['hibridləşmə', 'etilen', 'üzvi']),
  mk('chm-15', 'Suyun ($\\text{H}_2\\text{O}$) nisbi molekul kütləsi ($M_r$) neçədir? ($A_r(\\text{H})=1, A_r(\\text{O})=16$)', '$18$', ['$17$', '$16$', '$20$', '$34$'], '$M_r(\\text{H}_2\\text{O}) = 2 \\cdot 1 + 16 = 18$.', 'easy', 'calculation', 'Atom və molekul', ['molekul', 'kütlə', 'hesablama']),
  mk('chm-16', 'Fenolftalein indikatoru qələvi mühitdə hansı rəngə boyanır?', 'Moruğu (tünd çəhrayı)', ['Rəngsiz qalır', 'Göy rəngə', 'Sarı rəngə', 'Yaşıl rəngə'], 'Fenolftalein qələvi mühitdə moruğu rəng alır.', 'easy', 'knowledge', 'Turşular və əsaslar', ['indikator', 'qələvi', 'fenolftalein']),
  mk('chm-17', 'Hansı qaz havadan yüngüldür və şarların doldurulmasında istifadə olunur?', 'Helium ($\text{He}$)', ['Karbon dioksid ($\text{CO}_2$)', 'Xlor ($\text{Cl}_2$)', 'Kükürd dioksid ($\text{SO}_2$)', 'Ozon ($\text{O}_3$)'], 'Heliumun molyar kütləsi 4 q/mol, havanınkı 29 q/mol olduğu üçün havadan yüngüldür.', 'easy', 'application', 'Qazlar', ['qaz', 'helium']),
  mk('chm-18', 'Alüminium-oksidin ($\text{Al}_2\text{O}_3$) xarakteri necədir?', 'Amfoter oksiddir', ['Turşu oksididir', 'Yalnız əsasi oksiddir', 'Duz əmələ gətirməyən oksiddir', 'Peroksiddir'], 'Alüminium oksidi həm turşularla, həm də qələvilərlə reaksiya verdiyi üçün amfoterdir.', 'medium', 'knowledge', 'Oksidlər', ['oksid', 'amfoter']),
  mk('chm-19', 'İkiqat rabitəyə xarakterik olan əsas reaksiya növü hansıdır?', 'Birləşmə reaksiyası', ['Əvəzetmə reaksiyası', 'Parçalanma reaksiyası', 'Neytrallaşma', 'Hidroliz'], 'Doymamış karbohidrogenlər $\\pi$-rabitə hesabına birləşmə reaksiyasına daxil olur.', 'medium', 'analysis', 'Üzvi kimya', ['rabitə', 'birləşmə']),
  mk('chm-20', 'Kükürd turşusunun ($\text{H}_2\text{SO}_4$) duzları necə adlanır?', 'Sulfatlar', ['Nitratlar', 'Karbonatlar', 'Xloridlər', 'Fosfatlar'], '$\\text{H}_2\\text{SO}_4$ turşusunun duzları sulfatlar adlanır.', 'easy', 'knowledge', 'Duzlar', ['duz', 'turşu', 'sulfat']),
];

const BIOLOGY_BANK: QuestionArchetype[] = [
  mk('bio-01', 'Bitki hüceyrəsini heyvan hüceyrəsindən fərqləndirən əsas əlamətlər hansılardır?', 'Selüloz hüceyrə divarı, plastidlər və iri mərkəzi vakuol', ['Mitoxondri və ribosomların olması', 'Nüvə qılafının olmaması', 'Yalnız sentriolların olması', 'Xitin örtüyün olması'], 'Bitki hüceyrəsində selüloz divar, xloroplastlar və iri vakuol olur.', 'easy', 'comparison', 'Hüceyrə biologiyası', ['hüceyrə', 'bitki', 'plastid']),
  mk('bio-02', 'Hüceyrədə zülal sintezi hansı orqanoiddə baş verir?', 'Ribosomlarda', ['Lizosomlarda', 'Holci kompleksində', 'Vakuolda', 'Xromoplastlarda'], 'Ribosomlar mRNT əsasında amin turşularından zülal sintez edir.', 'easy', 'knowledge', 'Hüceyrə biologiyası', ['zülal', 'ribosom', 'orqanoid']),
  mk('bio-03', 'Fotosintez prosesinin işıq mərhələsi xloroplastın hansı hissəsində gedir?', 'Tilakoid membranlarında (qranlarda)', ['Stromada', 'Sitoplazmada', 'Mitoxondri kristalarında', 'Hüceyrə nüvəsində'], 'İşıq mərhələsi tilakoidlərdə, qaranlıq mərhələ isə stromada gedir.', 'medium', 'knowledge', 'Fotosintez', ['fotosintez', 'xloroplast']),
  mk('bio-04', 'DNT molekulunda Adenin (A) azot əsası həmişə hansı əsasla komplementar birləşir?', 'Timin (T)', ['Quaninin (Q)', 'Sitozinin (S)', 'Urasilin (U)', 'Fosfata'], 'Çarqaff qaydasına görə DNT-də A=T, Q≡S cütləri yaranır.', 'easy', 'knowledge', 'Genetika', ['dnt', 'genetika', 'adenin']),
  mk('bio-05', 'İnsanın qan dövranında oksigenlə zəngin arterial qanı ürəkdən bədənə daşıyan əsas damar hansıdır?', 'Aorta', ['Boş venalar', 'Ağciyər arteriyası', 'Kapilyarlar', 'Limfa damarı'], 'Sol mədəcikdən çıxan aorta arterial qanı böyük qan dövranına ötürür.', 'easy', 'knowledge', 'İnsan anatomiyası', ['qan', 'ürək', 'aorta']),
  mk('bio-06', 'Qanın laxtalanmasında iştirak edən formalı elementlər hansılardır?', 'Trombositlər', ['Eritrositlər', 'Leykositlər', 'Neytronlar', 'Hormonlar'], 'Trombositlər (qan lövhəcikləri) fibrin lifləri yaradaraq qanaxmanı dayandırır.', 'easy', 'knowledge', 'İnsan anatomiyası', ['qan', 'trombosit']),
  mk('bio-07', 'Meyoz bölünmə nəticəsində bir ana hüceyrədən neçə və hansı xromosom dəstli hüceyrə yaranır?', '4 ədəd haploid ($n$) hüceyrə', ['2 ədəd diploid ($2n$) hüceyrə', '2 ədəd haploid ($n$) hüceyrə', '4 ədəd diploid ($2n$) hüceyrə', '8 ədəd tetraploid hüceyrə'], 'Meyozda xromosom sayı iki dəfə azalır və 4 haploid qamet əmələ gəlir.', 'medium', 'analysis', 'Hüceyrə bölünməsi', ['meyoz', 'mitoz', 'xromosom']),
  mk('bio-08', 'Hüceyrənin enerji stansiyası sayılan və ATF sintez edən orqanoid hansıdır?', 'Mitoxondri', ['Lizosom', 'Sentriol', 'Endoplazmatik şəbəkə', 'Leykoplast'], 'Mitoxondrilərdə aerob tənəffüs nəticəsində ATF molekulları sintez olunur.', 'easy', 'knowledge', 'Hüceyrə biologiyası', ['mitoxondri', 'atf', 'enerji']),
  mk('bio-09', 'Qarışıq vəzi olan mədəaltı vəzinin daxili sekresiya funksiyası nədən ibarətdir?', 'İnsulin və qlükaqon hormonlarını qana ifraz etmək', ['Öd şirəsi hazırlamaq', 'Adrenalin ifraz etmək', 'Tüpürcək əmələ gətirmək', 'Hemoqlobin sintez etmək'], 'Mədəaltı vəzi həm həzm şirəsi (xarici), həm də insulin hormonu (daxili) ifraz edir.', 'medium', 'reasoning', 'Endokrin sistem', ['hormon', 'insulin', 'vəzi']),
  mk('bio-10', 'Ekosistemdə qeyri-üzvi maddələrdən üzvi maddə sintez edən orqanizmlər necə adlanır?', 'Produsentlər (avtotroflar)', ['Konsumentlər', 'Redusentlər', 'Parazitlər', 'Saprofitlər'], 'Yaşıl bitkilər və fotosintez edən bakteriyalar produsentlərdir.', 'easy', 'knowledge', 'Ekologiya', ['ekologiya', 'produsent']),
  mk('bio-11', 'Göbələklər aləmini bitkilərdən fərqləndirən əsas xüsusiyyət hansıdır?', 'Heterotrof qidalanma və xitinli hüceyrə divarı', ['Fotosintez etmələri', 'Selüloz hüceyrə divarı', 'Xlorofil piqmentinə malik olmaları', 'Bütün növlərinin təkhüceyrəli olması'], 'Göbələklərdə xloroplast yoxdur, heterotrof qidalanırlar və hüceyrə divarı xitindir.', 'medium', 'comparison', 'Canlılar aləmi', ['göbələk', 'xitin']),
  mk('bio-12', 'İnsanda tənəffüs mərkəzi beynin hansı şöbəsində yerləşir?', 'Uzunsov beyində', ['Beyincikdə', 'Böyük yarımkürələr qabığında', 'Orta beyində', 'Onurğa beyninin bel şöbəsində'], 'Nəfəsalma və nəfəsverməni tənzimləyən tənəffüs mərkəzi uzunsov beyindədir.', 'medium', 'knowledge', 'Sinir sistemi', ['beyin', 'tənəffüs']),
  mk('bio-13', 'Qametlərdə allel genlərdən yalnız birinin olması hansı Mendel qanununa əsaslanır?', 'Qametlərin saflığı hipotezinə (I və II qanun)', ['Asılı olmadan paylanma qanununa', 'İlişikli irsiyyət qanununa', 'Modifikasiya dəyişkənliyinə', 'Təbii seçməyə'], 'Meyoz zamanı homoloji xromosomlar ayrıldığından hər qametə bir allel düşür.', 'hard', 'reasoning', 'Genetika', ['mendel', 'genetika', 'qamet']),
  mk('bio-14', 'Ağciyərlərdə qazlar mübadiləsi hansı strukturda baş verir?', 'Alveollarda', ['Bronxiolların qığırdaqlarında', 'Nəfəs borusunda', 'Qırtlaqda', 'Plevra boşluğunda'], 'Təkqatlı epitel divarlı alveollarda O₂ qana, CO₂ isə havaya keçir.', 'easy', 'knowledge', 'Tənəffüs sistemi', ['ağciyər', 'alveol']),
  mk('bio-15', 'Böyrəklərin əsas struktur və funksional vahidi necə adlanır?', 'Nefron', ['Neyron', 'Alveol', 'Osteon', 'Sarkomer'], 'Hər böyrəkdə milyonlarla nefron sidiyin süzülməsini təmin edir.', 'easy', 'knowledge', 'İfrazat sistemi', ['böyrək', 'nefron']),
  mk('bio-16', 'Çarlz Darvinə görə təkamülün əsas hərəkətverici qüvvələri hansılardır?', 'İrsi dəyişkənlik, yaşamaq uğrunda mübarizə və təbii seçmə', ['Yalnız iqlim dəyişmələri', 'Orqanların məşq etdirilməsi', 'Süni çarpazlaşdırma', 'Qəfil yaranma'], 'Darvin təliminin əsasını irsi dəyişkənlik və təbii seçmə təşkil edir.', 'medium', 'knowledge', 'Təkamül', ['darvin', 'təkamül']),
  mk('bio-17', 'Bitkidə su və mineral duzlar kökdən yarpaqlara hansı toxuma ilə daşınır?', 'Ksilema (oduncaq boruları)', ['Floema (ələkvari borular)', 'Örtük toxuması', 'Mexaniki toxuma', 'Törədici toxuma'], 'Ksilema suyu yuxarı, floema isə üzvi maddələri aşağı daşıyır.', 'medium', 'knowledge', 'Bitki anatomiyası', ['bitki', 'ksilema', 'floema']),
  mk('bio-18', 'İnsanın normal somatik (bədən) hüceyrəsində neçə xromosom olur?', '46 (23 cüt)', ['23', '48', '44', '92'], 'İnsanın somatik hüceyrələri diploiddir ($2n = 46$).', 'easy', 'knowledge', 'Genetika', ['xromosom', 'insan']),
  mk('bio-19', 'Zəncirvari qida əlaqəsində enerji bir trofik səviyyədən digərinə təxminən neçə faiz ötürülür?', 'Təxminən 10%', ['100%', '50%', '75%', '1%'], 'Lindeman qaydasına (10% qaydası) görə enerjinin ~10%-i növbəti səviyyəyə keçir.', 'hard', 'analysis', 'Ekologiya', ['ekologiya', 'enerji']),
  mk('bio-20', 'Hansı vitaminin çatışmazlığı "gecə korluğu"na (toyugözlüyə) səbəb olur?', 'A vitamini', ['C vitamini', 'D vitamini', 'B₁ vitamini', 'K vitamini'], 'A vitamini çatışmadıqda torlu qişada rodopsin sintezi pozulur.', 'easy', 'knowledge', 'Vitaminlər', ['vitamin', 'sağlamlıq']),
];

const HISTORY_BANK: QuestionArchetype[] = [
  mk('his-01', 'E.ə. IV əsrin sonlarında Azərbaycanın şimalında yaranmış qədim dövlət hansıdır?', 'Albaniya dövləti', ['Manna dövləti', 'Atropatena dövləti', 'Səfəvilər dövləti', 'Şirvanşahlar dövləti'], 'E.ə. IV əsrin sonu – III əsrin əvvəllərində şimalda Albaniya, cənubda Atropatena yaranmışdır.', 'easy', 'knowledge', 'Qədim Azərbaycan', ['qədim', 'albaniya', 'atropatena']),
  mk('his-02', '1501-ci ildə Təbrizdə özünü şah elan edərək Səfəvilər dövlətinin əsasını qoyan hökmdar kimdir?', 'Şah İsmayıl Xətai', ['Uzun Həsən', 'Şah Abbas', 'Nadir şah', 'Məhəmməd Cahan Pəhləvan'], '1501-ci ildə Şərur döyüşündən sonra Şah İsmayıl Təbrizdə Səfəvilər dövlətini qurdu.', 'easy', 'knowledge', 'Səfəvilər dövləti', ['səfəvi', 'ismayıl']),
  mk('his-03', '1813-cü il Gülüstan və 1828-ci il Türkmənçay müqavilələrinin əsas nəticəsi nə oldu?', 'Azərbaycan torpaqları Rusiya və Qacarlar (İran) arasında bölüşdürüldü', ['Azərbaycan tam müstəqillik qazandı', 'Osmanlı imperiyası bütün Qafqazı ələ keçirdi', 'Xanlıqlar vahid dövlətdə birləşdi', 'Şəki xanlığı ləğv edilmədi'], 'Bu müqavilələrlə Araz çayı boyunca Azərbaycan iki hissəyə parçalandı.', 'medium', 'reasoning', 'XIX əsr Azərbaycan tarixi', ['müqavilə', 'gülüstan', 'türkmənçay']),
  mk('his-04', '1918-ci il mayın 28-də hansı tarixi hadisə baş vermişdir?', 'Azərbaycan Xalq Cümhuriyyəti (AXC) elan edildi', ['Bakı Soveti yaradıldı', 'Gəncə xanlığı işğal olundu', 'Müstəqillik haqqında Konstitusiya Aktı qəbul edildi', 'Neft sənayesi milliləşdirildi'], '1918-ci il 28 mayda Tiflisdə İstiqlal Bəyannaməsi ilə Şərqdə ilk demokratik respublika – AXC quruldu.', 'easy', 'knowledge', 'AXC dövrü', ['axc', 'cümhuriyyət', '1918']),
  mk('his-05', 'Aşağıdakı hadisələrin düzgün xronoloji ardıcıllığını müəyyən edin: 1) Çaldıran döyüşü 2) Şərur döyüşü 3) Amasya sülhü', '2, 1, 3', ['1, 2, 3', '3, 1, 2', '2, 3, 1', '1, 3, 2'], 'Şərur (1501) -> Çaldıran (1514) -> Amasya sülhü (1555).', 'medium', 'chronology', 'Səfəvilər dövrü', ['xronologiya', 'döyüş', 'səfəvi']),
  mk('his-06', 'XII əsrdə Azərbaycan İntibah mədəniyyətinin mərkəzlərindən olan Eldənizlər (Atabəylər) dövlətinin banisi kim idi?', 'Şəmsəddin Eldəniz', ['Qızıl Arslan', 'Şirvanşah I Axsitan', 'Qara Yusif', 'Cavanşir'], '1136-cı ildə Şəmsəddin Eldəniz Atabəylər dövlətinin əsasını qoydu.', 'easy', 'knowledge', 'Orta əsrlər', ['atabəylər', 'eldəniz']),
  mk('his-07', 'Şərqdə ilk dəfə qadınlara seçki hüququ verən dövlət hansıdır?', 'Azərbaycan Xalq Cümhuriyyəti (1918)', ['Türkiyə Cümhuriyyəti (1934)', 'Böyük Britaniya (1928)', 'Fransa (1944)', 'ABŞ (1920)'], 'AXC 1918-ci ildə müsəlman Şərqində qadınlara bərabər seçki hüququ verən ilk ölkə oldu.', 'easy', 'knowledge', 'AXC dövrü', ['axc', 'qadın', 'hüquq']),
  mk('his-08', '1991-ci il oktyabrın 18-də qəbul edilmiş mühüm dövlət sənədi hansıdır?', 'Azərbaycanın Dövlət Müstəqilliyi haqqında Konstitusiya Aktı', ['Əsrin Müqaviləsi', 'BMT-yə qəbul aktı', 'Dağlıq Qarabağ sazişi', 'İlk Milli Məclis nizamnaməsi'], '18 oktyabr 1991-ci ildə Dövlət Müstəqilliyi haqqında Konstitusiya Aktı qəbul edildi.', 'easy', 'knowledge', 'Müasir Azərbaycan', ['müstəqillik', '1991']),
  mk('his-09', 'Qubalı Fətəli xanın XVIII əsrin ikinci yarısında həyata keçirdiyi əsas siyasət nə idi?', 'Şimal-Şərqi Azərbaycan torpaqlarını vahid dövlətdə birləşdirmək', ['Rusiya ilə Türkmənçay sülhünü imzalamaq', 'Xanlıqları Osmanlıya birləşdirmək', 'Paytaxtı Təbrizə köçürmək', 'Neft sənayesini xarici şirkətlərə satmaq'], 'Fətəli xan Quba xanlığı ətrafında Dərbənd, Bakı, Şamaxı və digər torpaqları birləşdirdi.', 'medium', 'analysis', 'Xanlıqlar dövrü', ['xanlıq', 'quba', 'fətəli']),
  mk('his-10', 'Manna dövlətinin ən qüdrətli dövrü hansı hökmdarın hakimiyyəti illərinə təsadüf edir?', 'İranzunun (e.ə. 740–719)', ['Aza', 'Ullusunu', 'Ahşeri', 'Tomyris'], 'İranzu mərkəzi hakimiyyəti gücləndirərək Mannanı qüdrətli dövlətə çevirdi.', 'medium', 'knowledge', 'Qədim Azərbaycan', ['manna', 'iranzu']),
  mk('his-11', '1994-cü il sentyabrın 20-də Bakıda imzalanmış "Əsrin müqaviləsi" nəyə həsr olunmuşdu?', 'Xəzər dənizinin Azərbaycan sektorundakı neft yataqlarının birgə işlənməsinə', ['Qafqazda dəmir yolu çəkilişinə', 'Xəzərin hüquqi statusuna', 'Azərbaycanın Avropa Şurasına üzvlüyünə', 'Yeni əlifbaya keçidə'], 'Azəri-Çıraq-Günəşli yataqlarının birgə işlənməsi üzrə beynəlxalq neft müqaviləsi imzalandı.', 'easy', 'knowledge', 'Müasir Azərbaycan', ['neft', 'əsrin müqaviləsi']),
  mk('his-12', '816–837-ci illərdə Azərbaycanda Xürrəmilər hərəkatına başçılıq etmiş sərkərdə kimdir?', 'Babək', ['Cavidan', 'Cavanşir', 'Tomris', 'Cavansir xan'], 'Babək 20 ildən artıq Ərəb xilafətinə qarşı azadlıq mübarizəsinə rəhbərlik etdi.', 'easy', 'knowledge', 'Orta əsrlər', ['xürrəmilər', 'babək']),
  mk('his-13', 'Azərbaycan tarixində "Qızılbaşlar" adı hansı dövlətlə bağlıdır?', 'Səfəvilər dövləti', ['Qaraqoyunlu dövləti', 'Şirvanşahlar dövləti', 'Səlcuq imperiyası', 'Manna dövləti'], 'Səfəvi ordusunun əsasını 12 zolaqlı qırmızı çalma geyinən Qızılbaş tayfaları təşkil edirdi.', 'easy', 'knowledge', 'Səfəvilər dövrü', ['səfəvi', 'qızılbaş']),
  mk('his-14', '44 günlük Vətən müharibəsi nəticəsində 2020-ci il noyabrın 8-də hansı strateji şəhər azad edildi?', 'Şuşa', ['Xankəndi', 'Qazax', 'Gəncə', 'Mingəçevir'], '8 noyabr 2020-ci ildə Azərbaycan Ordusu Şuşanı işğaldan azad etdi (Zəfər Günü).', 'easy', 'knowledge', 'Müasir Azərbaycan', ['şuşa', 'zəfər', '2020']),
  mk('his-15', '1875-ci ildə Həsən bəy Zərdabinin rəhbərliyi ilə nəşrə başlayan ilk milli qəzetimiz hansıdır?', '"Əkinçi"', ['"Molla Nəsrəddin"', '"Ziya"', '"Kəşkül"', '"İrşad"'], '22 iyul 1875-ci ildə "Əkinçi" qəzeti ilə Azərbaycan milli mətbuatının əsası qoyuldu.', 'easy', 'knowledge', 'Mədəniyyət tarixi', ['əkinçi', 'zərdabi', 'mətbuat']),
  mk('his-16', 'Nadir şah Əfşarın 1736-cı ildə şah elan olunduğu tarixi qurultay harada keçirilmişdi?', 'Muğanda (Suqovuşanda)', ['Təbrizdə', 'Gəncədə', 'Şamaxıda', 'Dərbənddə'], '1736-cı il Muğan qurultayında Nadir xan şah seçildi.', 'medium', 'knowledge', 'XVIII əsr', ['nadir', 'muğan']),
  mk('his-17', 'Cavanşir VII əsrdə hansı dövlətin hökmdarı olmuşdur?', 'Albaniyanın (Mehranilər sülaləsi)', ['Səfəvilərin', 'Ağqoyunluların', 'Sacilərin', 'Şəddadilərin'], 'Cavanşir Qafqaz Albaniyasının görkəmli dövlət xadimi və sərkərdəsi idi.', 'easy', 'knowledge', 'Erkən orta əsrlər', ['cavanşir', 'albaniya']),
  mk('his-18', '1468-ci ildə Uzun Həsən hansı dövləti yaratdı?', 'Ağqoyunlu dövlətini', ['Qaraqoyunlu dövlətini', 'Eldənizlər dövlətini', 'Rəvvadilər dövlətini', 'Səlcuq dövlətini'], 'Uzun Həsən 1468-ci ildə paytaxtı Təbriz olan Ağqoyunlu dövlətini qurdu.', 'easy', 'knowledge', 'XV əsr', ['ağqoyunlu', 'uzun həsən']),
  mk('his-19', 'İkinci Dünya müharibəsi illərində Bakı neftinin əhəmiyyəti nədən ibarət idi?', 'Sovet ordusunun yanacağının 70%-dən çoxunu təmin edirdi', ['Yalnız daxili istehlak üçün istifadə olunurdu', 'İstehsal tam dayandırılmışdı', 'Xaricə pulsuz göndərilirdi', 'Yalnız kömürlə əvəz edilmişdi'], 'Bakı neftçiləri cəbhənin əsas yanacaq təminatını həyata keçirirdilər.', 'medium', 'analysis', 'XX əsr', ['bakı', 'neft', 'müharibə']),
  mk('his-20', 'Azərbaycan ərazisində ən qədim insan məskənlərindən biri olan Azıx mağarası harada yerləşir?', 'Qarabağda (Xocavənd / Füzuli ərazisində)', ['Naxçıvanda', 'Lənkəranda', 'Qubada', 'Şirvanda'], 'Azıx mağarası Qarabağda yerləşir və Paleolit dövrünə aiddir.', 'easy', 'knowledge', 'Qədim dövr', ['azıx', 'paleolit']),
];

const GEOGRAPHY_BANK: QuestionArchetype[] = [
  mk('geo-01', 'Azərbaycanın ən hündür zirvəsi hansıdır və hündürlüyü neçə metrdir?', 'Bazardüzü ($4466\\text{ m}$)', ['Şahdağ ($4243\\text{ m}$)', 'Tufandağ ($4191\\text{ m}$)', 'Babadağ ($3629\\text{ m}$)', 'Qapıcıq ($3904\\text{ m}$)'], 'Böyük Qafqazda yerləşən Bazardüzü ($4466\\text{ m}$) ölkəmizin ən hündür nöqtəsidir.', 'easy', 'knowledge', 'Azərbaycan relyefi', ['relyef', 'zirvə', 'dağ']),
  mk('geo-02', 'Xəzər dənizi sahilində yerləşən ən böyük yarımadamız hansıdır?', 'Abşeron yarımadası', ['Kür dili', 'Sara yarımadası', 'Pirallahı', 'Buzovna burnu'], 'Abşeron yarımadası Xəzərin qərb sahilində yerləşir və Bakı şəhərini əhatə edir.', 'easy', 'knowledge', 'Azərbaycan coğrafiyası', ['xəzər', 'yarımada']),
  mk('geo-03', 'Xəritənin miqyası $1:500\\,000$ olarsa, xəritədəki $4\\text{ sm}$ məsafə yer üzərində neçə kilometrə bərabərdir?', '$20\\text{ km}$', ['$2\\text{ km}$', '$200\\text{ km}$', '$5\\text{ km}$', '$40\\text{ km}$'], '$1\\text{ sm} = 5\\text{ km}$ olduğu üçün $4 \\cdot 5 = 20\\text{ km}$.', 'medium', 'calculation', 'Miqyas və xəritə', ['miqyas', 'xəritə', 'hesablama']),
  mk('geo-04', 'Atmosfer təzyiqini ölçən cihaz hansıdır?', 'Barometr', ['Termometr', 'Hiqrometr', 'Anemometr', 'Flüger'], 'Barometr atmosfer təzyiqini, anemometr küləyin sürətini ölçür.', 'easy', 'knowledge', 'Atmosfer', ['atmosfer', 'təzyiq', 'cihaz']),
  mk('geo-05', 'Azərbaycan ərazisinin əsas hissəsi hansı iqlim qurşağında yerləşir?', 'Subtropik iqlim qurşağında', ['Ekvatorial qurşaqda', 'Subarktik qurşaqda', 'Tropik səhra qurşağında', 'Antarktik qurşaqda'], 'Azərbaycan ərazisi əsasən subtropik (qismən mülayim) iqlim qurşağındadır.', 'easy', 'knowledge', 'İqlim', ['iqlim', 'subtropik']),
  mk('geo-06', 'Dünyanın ən uzun çayı (yaxud Afrika materikinin əsas su arteri) hansıdır?', 'Nil çayı', ['Kür çayı', 'Dunay çayı', 'Volqa çayı', 'Reyn çayı'], 'Nil çayı ($6650\\text{ km}$) dünyanın ən uzun çaylarından biridir.', 'easy', 'knowledge', 'Hidrosfer', ['çay', 'hidrosfer']),
  mk('geo-07', 'Litosfer tavalarının toqquşması zonasında əsasən hansı proseslər baş verir?', 'Dağəmələgəlmə, zəlzələlər və vulkanizm', ['Yalnız buzlaqların əriməsi', 'Okean cərəyanlarının dayanması', 'Gecə və gündüzün növbələşməsi', 'Qabarma və çəkilmələr'], 'Konvergent sərhədlərdə qırışıq dağlar, güclü zəlzələlər və vulkanlar yaranır.', 'medium', 'reasoning', 'Litosfer', ['litosfer', 'zəlzələ', 'vulkan']),
  mk('geo-08', 'Ekvatordan qütblərə doğru getdikcə günəş şüalarının düşmə bucağı və temperatur necə dəyişir?', 'Hər ikisi azalır', ['Hər ikisi artır', 'Bucaq artır, temperatur azalır', 'Dəyişməz qalır', 'Yalnız qışda artır'], 'Yerin kürəvi formasına görə ekvatordan uzaqlaşdıqca düşmə bucağı və temperatur azalır.', 'easy', 'analysis', 'İqlim', ['ekvator', 'temperatur']),
  mk('geo-09', 'Azərbaycanın ən böyük gölü hansıdır?', 'Sarısu gölü', ['Göygöl', 'Maralgöl', 'Batabat gölü', 'Masazır gölü'], 'Kür-Araz ovalığında yerləşən Sarısu sahəsinə görə Azərbaycanın ən böyük gölüdür.', 'easy', 'knowledge', 'Azərbaycan hidrosferi', ['göl', 'hidrosfer']),
  mk('geo-10', '0° meridian (Başlanğıc meridian) hansı şəhərdən keçir?', 'London (Qrinviç rəsədxanası)', ['Paris', 'Bakı', 'Roma', 'Tokio'], 'Coğrafi uzunluqların hesablandığı 0° meridian Qrinviçdən keçir.', 'easy', 'knowledge', 'Koordinatlar', ['meridian', 'koordinat']),
  mk('geo-11', 'Kür çayının ən böyük sağ qolu hansıdır?', 'Araz çayı', ['Qanıx çayı', 'Qabırrı çayı', 'Türyançay', 'Samur çayı'], 'Araz çayı Sabirabad yaxınlığında sağ tərəfdən Kür çayına tökülür.', 'easy', 'knowledge', 'Azərbaycan çayları', ['kür', 'araz', 'çay']),
  mk('geo-12', 'Havanın nisbi rütubətini ölçən cihaz hansıdır?', 'Hiqrometr (psixrometr)', ['Barometr', 'Nivelir', 'Kompas', 'Seysmograf'], 'Hiqrometr havadakı su buxarının miqdarını – rütubəti ölçür.', 'easy', 'knowledge', 'Atmosfer', ['rütubət', 'hiqrometr']),
  mk('geo-13', 'Yer kürəsində neçə materik və neçə okean vardır?', '6 materik, 4 okean (bəzən Cənub okeanı ilə 5)', ['5 materik, 3 okean', '7 materik, 2 okean', '4 materik, 6 okean', '8 materik, 4 okean'], 'Avrasiya, Afrika, Şimali Amerika, Cənubi Amerika, Avstraliya, Antarktida – 6 materik.', 'easy', 'knowledge', 'Materiklər və okeanlar', ['materik', 'okean']),
  mk('geo-14', 'Gündüz və gecənin növbələşməsinin əsas səbəbi nədir?', 'Yerin öz oxu ətrafında fırlanması', ['Yerin Günəş ətrafında fırlanması', 'Ayın Yer ətrafında fırlanması', 'Okean cərəyanları', 'Maqnit qütblərinin dəyişməsi'], 'Sutkalıq fırlanma nəticəsində Yerin bir tərəfi işıqlanır, digər tərəfi qaranlıq qalır.', 'easy', 'reasoning', 'Yerin hərəkəti', ['yer', 'gündüz', 'gecə']),
  mk('geo-15', 'Azərbaycanın hansı iqtisadi rayonu subtropik sitrus meyvəçiliyi və çayçılıqla məşhurdur?', 'Lənkəran-Astara iqtisadi rayonu', ['Quba-Xaçmaz', 'Şirvan-Salyan', 'Mil-Muğan', 'Dağlıq Şirvan'], 'Rütubətli subtropik iqlimə malik Lənkəran-Astara bölgəsi çay və sitrus meyvələri yetişdirir.', 'easy', 'knowledge', 'İqtisadi coğrafiya', ['iqtisadi', 'lənkəran']),
];

const INFORMATICS_BANK: QuestionArchetype[] = [
  mk('inf-01', 'İkilik say sistemində verilmiş $10110_2$ ədədinin onluq say sistemindəki qiyməti neçədir?', '$22$', ['$18$', '$20$', '$24$', '$26$'], '$1\\cdot 2^4 + 0\\cdot 2^3 + 1\\cdot 2^2 + 1\\cdot 2^1 + 0\\cdot 2^0 = 16 + 4 + 2 = 22$.', 'medium', 'calculation', 'Say sistemləri', ['say', 'ikilik', 'onluq']),
  mk('inf-02', '1 kilobayt (KB) informasiya neçə bayta bərabərdir?', '$1024\\text{ bayt}$', ['$1000\\text{ bayt}$', '$512\\text{ bayt}$', '$256\\text{ bayt}$', '$2048\\text{ bayt}$'], 'İkili ölçü sistemində $1\\text{ KB} = 2^{10} = 1024\\text{ bayt}$.', 'easy', 'knowledge', 'İnformasiya ölçüsü', ['bayt', 'kilobayt', 'informasiya']),
  mk('inf-03', 'Alqoritmin addım-addım sonlu sayda nəticəyə gəlməsi xassəsi necə adlanır?', 'Nəticəvilik (sonluluq)', ['Diskretlik', 'Müəyyənlik', 'Kütləvilik', 'Rekursiya'], 'Hər bir alqoritm sonlu sayda addımdan sonra konkret nəticə verməlidir.', 'easy', 'knowledge', 'Alqoritmlər', ['alqoritm', 'xassə']),
  mk('inf-04', 'Python dilində `len("EDUNEX")` ifadəsinin nəticəsi nə olacaq?', '$6$', ['$5$', '$7$', '$0$', 'Xəta verəcək'], '`"EDUNEX"` sətirində 6 simvol olduğu üçün `len()` 6 qaytarır.', 'easy', 'programming', 'Proqramlaşdırma', ['python', 'proqramlaşdırma']),
  mk('inf-05', 'Məntiqi "VƏ" (AND) əməliyyatında `1 AND 0` ifadəsinin nəticəsi nədir?', '$0$ (Yalan / False)', ['$1$ (Doğru / True)', '$-1$', 'Təyin olunmur', '$2$'], 'AND əməliyyatı yalnız bütün girişlər 1 olduqda 1 qaytarır.', 'easy', 'logic', 'Məntiq əməliyyatları', ['məntiq', 'and']),
  mk('inf-06', 'Kompüterin müvəqqəti (enerjidən asılı) əməli yaddaşı hansıdır?', 'RAM', ['ROM', 'SSD', 'HDD', 'CPU'], 'RAM elektrik enerjisi kəsildikdə məlumatları itirən operativ yaddaşdır.', 'easy', 'knowledge', 'Kompüter arxitekturası', ['ram', 'yaddaş']),
  mk('inf-07', 'Onluq say sistemindəki $25_{10}$ ədədinin ikilik say sistemində yazılışı hansıdır?', '$11001_2$', ['$10101_2$', '$11010_2$', '$10011_2$', '$11100_2$'], '$25 = 16 + 8 + 1 = 11001_2$.', 'medium', 'calculation', 'Say sistemləri', ['say', 'ikilik']),
  mk('inf-08', 'Şəbəkədə qurğuları unikal ünvanla tanıdan protokol/ünvan növü hansıdır?', 'IP ünvanı', ['URL', 'HTML', 'PDF', 'BIOS'], 'Hər bir şəbəkə qurğusuna məlumat mübadiləsi üçün IP ünvanı təyin edilir.', 'easy', 'knowledge', 'Şəbəkələr', ['şəbəkə', 'ip']),
  mk('inf-09', 'Python dilində `for i in range(1, 5):` dövrü neçə dəfə icra olunur?', '$4$ dəfə ($1, 2, 3, 4$)', ['$5$ dəfə', '$3$ dəfə', '$6$ dəfə', 'Sonsuz dəfə'], '`range(1, 5)` 1-dən 4-ə qədər (5 daxil deyil) 4 element yaradır.', 'medium', 'programming', 'Proqramlaşdırma', ['python', 'dövr']),
  mk('inf-10', 'Hansı məlumat tipi yalnız iki qiymət (`True` və ya `False`) ala bilər?', 'Boolean (məntiqi tip)', ['Integer', 'String', 'Float', 'Array'], 'Boolean tipi yalnız doğru (`True`) və ya yalan (`False`) qiymətlərini saxlayır.', 'easy', 'knowledge', 'Verilənlər tipi', ['tip', 'boolean']),
  mk('inf-11', 'Fişinq (Phishing) hücumunun əsas məqsədi nədir?', 'Saxta sayt/mesajlarla istifadəçinin şifrə və kart məlumatlarını ələ keçirmək', ['Prosessorun sürətini artırmaq', 'Faylları sıxlaşdırmaq', 'İnternet sürətini ölçmək', 'Monitorun parlaqlığını tənzimləmək'], 'Fişinq sosial mühəndislik üsulu ilə məxfi məlumatları oğurlamaq cəhdidir.', 'easy', 'knowledge', 'Kibertəhlükəsizlik', ['təhlükəsizlik', 'fişinq']),
  mk('inf-12', 'Relyasiya verilənlər bazasında sətirlər və sütunlar nəyi ifadə edir?', 'Sətirlər – yazıları (records), sütunlar – sahələri (fields)', ['Sətirlər – faylları, sütunlar – qovluqları', 'Yalnız qrafikləri', 'Yalnız şifrələri', 'Şəbəkə kabellərini'], 'Cədvəl əsaslı verilənlər bazasında hər sətir bir obyekti, hər sütun isə bir atributu göstərir.', 'medium', 'knowledge', 'Verilənlər bazası', ['baza', 'cədvəl']),
  mk('inf-13', '16-lıq (hexadecimal) say sistemində $15$ rəqəmi hansı hərflə göstərilir?', '$\\text{F}$', ['$\\text{A}$', '$\\text{C}$', '$\\text{D}$', '$\\text{E}$'], '16-lıq sistemdə A=10, B=11, C=12, D=13, E=14, F=15.', 'easy', 'knowledge', 'Say sistemləri', ['hex', '16-lıq']),
  mk('inf-14', 'Veb səhifələrin strukturunu yaratmaq üçün istifadə olunan işarələmə dili hansıdır?', 'HTML', ['SQL', 'Python', 'C++', 'TCP'], 'HTML (HyperText Markup Language) veb səhifələrin skeletini təşkil edir.', 'easy', 'knowledge', 'Veb texnologiyaları', ['html', 'veb']),
  mk('inf-15', 'Alqoritmin qrafik təsvir forması necə adlanır?', 'Blok-sxem', ['Təbii dil', 'Maşın kodu', 'Kompilyator', 'Arxiv'], 'Blok-sxemlərdə əməliyyatlar həndəsi fiqurlarla (oval, düzbucaqlı, romb) göstərilir.', 'easy', 'knowledge', 'Alqoritmlər', ['blok-sxem', 'alqoritm']),
];

const AZE_LANG_BANK: QuestionArchetype[] = [
  mk('aze-01', 'Hansı sözdə saitlərdən biri uzun tələffüz olunur?', 'Alim', ['Kitab', 'Dəftər', 'Məktəb', 'Qələm'], '"Alim" sözündə ilk "a" saiti [a:lim] şəklində uzun tələffüz edilir.', 'easy', 'orthoepy', 'Fonetika və Orfoepiya', ['fonetika', 'orfoepiya', 'sait']),
  mk('aze-02', 'Hansı sözün yazılışı orfoqrafiya qaydalarına uyğundur?', 'Təəssüf', ['Təsüf', 'Təəssüf', 'Təəsüf', 'Təssüf'], 'Doğru yazılış forması qoşa "ə" və qoşa "s" ilə "təəssüf"dür.', 'easy', 'orthography', 'Orfoqrafiya', ['orfoqrafiya', 'yazılış']),
  mk('aze-03', 'Yalnız qrammatik mənası olan köməkçi nitq hissəsi hansıdır?', 'Qoşma', ['İsim', 'Sifət', 'Feil', 'Say'], 'Qoşma, bağlayıcı, ədat, modal sözlər və nida köməkçi nitq hissələridir.', 'easy', 'morphology', 'Morfologiya', ['nitq', 'qoşma', 'morfologiya']),
  mk('aze-04', 'Hansı cümlədə mübtəda sifətlə ifadə olunmuşdur?', 'Yaxşılar həmişə xatırlanır.', ['Uşaqlar həyətdə oynayır.', 'Oxumaq insanı ucaldır.', 'O, məktəbə getdi.', 'Beşincilər yarışda qalib gəldi.'], '"Yaxşı" sifəti isimləşərək "kim?" sualına cavab verir və mübtəda olur.', 'medium', 'syntax', 'Sintaksis', ['sintaksis', 'mübtəda', 'sifət']),
  mk('aze-05', 'Hansı sözdə "k" samiti [x\'] (kar qarşılığı) kimi tələffüz olunur?', 'Çörək', ['Komanda', 'Klub', 'Kino', 'Kəmər'], 'Çoxhecalı milli sözlərin sonunda "k" samiti [çörəx\'] şəklində tələffüz olunur.', 'medium', 'orthoepy', 'Fonetika', ['fonetika', 'samit']),
  mk('aze-06', 'Hansı cümlədə frazeoloji birləşmə işlənmişdir?', 'Bu xəbəri eşidəndə qulaqlarına inanmadı.', ['O, səhər tezdən məktəbə getdi.', 'Kitabı rəfdən götürdü.', 'Havalar getdikcə istiləşir.', 'Müəllim dərsi izah etdi.'], '"Qulaqlarına inanmamaq" məcazi mənalı sabit söz birləşməsidir.', 'easy', 'lexics', 'Leksika', ['leksika', 'frazeologiya']),
  mk('aze-07', 'İsmin hansı halında olan sözlər heç vaxt təsirlik funksiyasında işlənmir?', 'Yiyəlik hal', ['Adlıq hal', 'Təsirlik hal', 'Müəyyən təsirlik', 'Qeyri-müəyyən təsirlik'], 'Yiyəlik hal sahiblik bildirir və III növ təyini söz birləşməsinin birinci tərəfi olur.', 'medium', 'morphology', 'İsim', ['isim', 'hal']),
  mk('aze-08', 'Hansı sözdə ahəng qanunu pozulmuşdur?', 'İldırım', ['Qarabağ', 'Azadlıq', 'Məktəblər', 'Dənizlər'], '"İldırım" sözündə incə "i" və qalın "ı" saitləri yanaşı gəldiyindən ahəng qanunu pozulub.', 'easy', 'phonetics', 'Fonetika', ['ahəng', 'fonetika']),
  mk('aze-09', 'Hansı durğu işarəsi cümlədə həmcins üzvlərdən əvvəl gələn ümumiləşdirici sözdən sonra qoyulur?', 'İki nöqtə (:)', ['Sual işarəsi (?)', 'Nida işarəsi (!)', 'Defis (-)', 'Mötərizə ()'], 'Ümumiləşdirici söz həmcins üzvlərdən əvvəl gələrsə, ondan sonra iki nöqtə qoyulur.', 'medium', 'punctuation', 'Durğu işarələri', ['durğu', 'sintaksis']),
  mk('aze-10', 'Feilin təsriflənməyən formaları hansılardır?', 'Məsdər, feili sifət, feili bağlama', ['Əmr, xəbər, arzu şəkilləri', 'Şühudi və nəqli keçmiş', 'Təsirli və təsirsiz feillər', 'Məlum və məchul növlər'], 'Məsdər, feili sifət və feili bağlama şəxsə və kəmiyyətə görə dəyişməyən formalardır.', 'easy', 'morphology', 'Feil', ['feil', 'məsdər']),
  mk('aze-11', 'Hansı sözlər omonimdir?', 'Bal (arı məhsulu) – bal (qiymət)', ['Almaq – vermək', 'Gözəl – göyçək', 'Kitab – dəftər', 'Yazmaq – yazdırılmaq'], 'Deyilişi və yazılışı eyni, mənaları tam fərqli olan sözlər omonimdir.', 'easy', 'lexics', 'Leksika', ['omonim', 'leksika']),
  mk('aze-12', 'Hansı söz düzəltmə söz DEYİL?', 'Kitablar', ['Dənizçi', 'Yazıçı', 'Səhərki', 'Dostluq'], '"-lar" cəm şəkilçisi qrammatik şəkilçidir, yeni söz yaratmır.', 'easy', 'morphology', 'Söz yaradıcılığı', ['şəkilçi', 'söz']),
  mk('aze-13', 'Tabeli mürəkkəb cümlənin tərkib hissələri bir-birinə necə bağlanır?', 'Tabelilik bağlayıcıları, bağlayıcı sözlər və intonasiya ilə', ['Yalnız tabesizlik bağlayıcıları ilə', 'Yalnız defis işarəsi ilə', 'Heç bir əlaqə olmadan', 'Yalnız nida ilə'], 'Baş və budaq cümlələr tabelilik vasitələri ilə birləşir.', 'medium', 'syntax', 'Mürəkkəb cümlə', ['cümlə', 'sintaksis']),
  mk('aze-14', 'Hansı say sıra sayıdır?', 'Beşinci', ['Beş', 'Beşdə bir', 'Beş-altı', 'Xeyli'], '"-ıncı⁴" şəkilçisi ilə düzələn "beşinci" əşyanın sırasını bildirir.', 'easy', 'morphology', 'Say', ['say', 'morfologiya']),
  mk('aze-15', 'Hansı cümlədə "ki" bağlayıcı kimi işlənmişdir?', 'Mən bilirəm ki, sən qalib gələcəksən.', ['Evdəki kitabları gətir.', 'Səninki daha maraqlıdır.', 'Dünənki görüş uğurlu oldu.', 'Onunku masanın üstündədir.'], 'Bağlayıcı olan "ki" sözlərdən ayrı yazılır və vergüllə ayrılır.', 'medium', 'morphology', 'Bağlayıcı', ['bağlayıcı', 'ki']),
];

const ENGLISH_BANK: QuestionArchetype[] = [
  mk('eng-01', 'Choose the correct tense form: "Look! It ___ outside right now."', 'is raining', ['rains', 'rained', 'will rain', 'has rained'], '"Look!" and "right now" indicate Present Continuous.', 'easy', 'grammar', 'Tenses', ['tense', 'present']),
  mk('eng-02', 'Choose the correct preposition: "She is very good ___ mathematics."', 'at', ['in', 'on', 'with', 'for'], 'The fixed collocation is "good at".', 'easy', 'grammar', 'Prepositions', ['preposition']),
  mk('eng-03', 'Choose the correct passive voice form: "They built this bridge in 2010."', 'This bridge was built in 2010.', ['This bridge is built in 2010.', 'This bridge built in 2010.', 'This bridge has built in 2010.', 'This bridge were built in 2010.'], 'Past Simple Passive: was/were + V3.', 'medium', 'grammar', 'Passive Voice', ['passive']),
  mk('eng-04', 'Choose the correct modal verb: "You ___ wear a seatbelt while driving. It is the law."', 'must', ['might', 'needn’t', 'can’t', 'would'], 'Obligation by law requires "must".', 'easy', 'grammar', 'Modal Verbs', ['modal']),
  mk('eng-05', 'Choose the synonym of the word "enormous".', 'huge', ['tiny', 'narrow', 'weak', 'ancient'], '"Enormous" means very large / huge.', 'easy', 'vocabulary', 'Synonyms', ['vocabulary']),
  mk('eng-06', 'Choose the correct conditional: "If it rains tomorrow, we ___ at home."', 'will stay', ['stayed', 'would stay', 'had stayed', 'staying'], 'First Conditional: If + Present Simple, will + V1.', 'medium', 'grammar', 'Conditionals', ['conditional']),
  mk('eng-07', 'Choose the correct article: "He plays ___ piano very well."', 'the', ['a', 'an', '—', 'some'], 'Musical instruments take the definite article "the" after "play".', 'easy', 'grammar', 'Articles', ['article']),
  mk('eng-08', 'Choose the correct comparative form: "This book is ___ than the previous one."', 'more interesting', ['most interesting', 'interestinger', 'interestingest', 'as interesting'], 'Multi-syllable adjectives form comparative with "more ... than".', 'easy', 'grammar', 'Adjectives', ['adjective']),
  mk('eng-09', 'Choose the correct pronoun: "Neither of the boys brought ___ notebook."', 'his', ['their', 'they', 'him', 'its'], 'In formal grammar, "neither of + plural noun" takes a singular verb/pronoun.', 'hard', 'grammar', 'Pronouns', ['pronoun']),
  mk('eng-10', 'Choose the correct question tag: "She has finished her homework, ___?"', 'hasn’t she', ['didn’t she', 'isn’t she', 'has she', 'doesn’t she'], 'Positive Present Perfect statement takes "hasn’t + subject".', 'medium', 'grammar', 'Question Tags', ['question tag']),
  mk('eng-11', 'Choose the antonym of "generous".', 'stingy', ['kind', 'brave', 'polite', 'honest'], '"Stingy" (xəsis) is the opposite of "generous" (səxavətli).', 'medium', 'vocabulary', 'Antonyms', ['vocabulary']),
  mk('eng-12', 'Choose the correct form: "I look forward to ___ you soon."', 'seeing', ['see', 'saw', 'seen', 'to see'], '"Look forward to" is followed by a gerund (V-ing).', 'medium', 'grammar', 'Gerund & Infinitive', ['gerund']),
];

const LITERATURE_BANK: QuestionArchetype[] = [
  mk('lit-01', '"Kitabi-Dədə Qorqud" dastanında hadisələr hansı xalqın qəhrəmanlıq tarixini əks etdirir?', 'Oğuz türklərinin', ['Qıpçaqların', 'Sasanilərin', 'Yunanların', 'Slavyanların'], 'Dastan Oğuz elinin igidliyini, ailə və dövlət dəyərlərini əks etdirir.', 'easy', 'knowledge', 'Şifahi xalq ədəbiyyatı', ['dastan', 'qorqud']),
  mk('lit-02', 'Nizami Gəncəvinin "Xəmsə"sinə daxil olan ilk poema hansıdır?', '"Sirlər xəzinəsi"', ['"Xosrov və Şirin"', '"Leyli və Məcnun"', '"Yeddi gözəl"', '"İsgəndərnamə"'], '1174-cü ildə yazılmış "Sirlər xəzinəsi" Xəmsənin ilk əsəridir.', 'easy', 'knowledge', 'Klassik ədəbiyyat', ['nizami', 'xəmsə']),
  mk('lit-03', 'Bədii əsərdə əşyanın və ya hadisənin əlamətinin başqa bir əşya üzərinə köçürülməsi necə adlanır?', 'Metafora (köçürmə)', ['Təşbeh', 'Mübaliğə', 'Təkrir', 'Kinayə'], 'Metafora bənzətmə sözləri olmadan əlamətin köçürülməsidir.', 'medium', 'analysis', 'Ədəbiyyat nəzəriyyəsi', ['metafora', 'bədii']),
  mk('lit-04', 'Azərbaycan ədəbiyyatında ilk mənzum dram ("Şeyx Sənan") əsərinin müəllifi kimdir?', 'Hüseyn Cavid', ['Cəfər Cabbarlı', 'Mirzə Fətəli Axundzadə', 'Səməd Vurğun', 'Cəlil Məmmədquluzadə'], 'Hüseyn Cavid milli mənzum dramaturgiyanın banisidir.', 'easy', 'knowledge', 'XX əsr ədəbiyyatı', ['cavid', 'dram']),
  mk('lit-05', '"Hekayəti-Müsyö Jordan və Dərviş Məstəli şah" komediyasının müəllifi kimdir?', 'Mirzə Fətəli Axundzadə', ['Nəcəf bəy Vəzirov', 'Əbdürrəhim bəy Haqverdiyev', 'Üzeyir Hacıbəyli', 'Sabit Rəhman'], 'M.F.Axundzadə 1850-ci illərdə 6 komediyası ilə dramaturgiyamızın əsasını qoydu.', 'easy', 'knowledge', 'XIX əsr ədəbiyyatı', ['axundzadə', 'komediya']),
  mk('lit-06', 'Heca vəzninin əsas ölçüsü nəyə əsaslanır?', 'Misralardakı hecaların sayının bərabərliyinə', ['Uzun və qısa hecaların növbələşməsinə', 'Qafiyələrin olmamasına', 'Yalnız sərbəst ritmə', 'Sətirlərin əlifba sırasına'], 'Heca vəzni türk şeirinin milli vəzni olub heca sayına əsaslanır.', 'easy', 'knowledge', 'Şeir quruluşu', ['vəzn', 'heca']),
  mk('lit-07', '"Molla Nəsrəddin" jurnalının redaktoru və "Ölülər" əsərinin müəllifi kimdir?', 'Cəlil Məmmədquluzadə', ['Mirzə Ələkbər Sabir', 'Nəriman Nərimanov', 'Ömər Faiq Nemanzadə', 'Süleyman Sani Axundov'], 'Cəlil Məmmədquluzadə "Molla Nəsrəddin"in redaktoru və "Ölülər"in müəllifidir.', 'easy', 'knowledge', 'Tənqidi realizm', ['məmmədquluzadə']),
  mk('lit-08', 'Məhəmməd Füzulinin məhəbbət mövzusunda yazdığı məşhur poeması hansıdır?', '"Leyli və Məcnun"', ['"Bəngü-Badə"', '"Söhbətül-əsmar"', '"Şikayətnamə"', '"Həft cam"'], '1537-ci ildə Füzuli ana dilində "Leyli və Məcnun" poemasını yaratdı.', 'easy', 'knowledge', 'XVI əsr ədəbiyyatı', ['füzuli']),
  mk('lit-09', 'Aşağıdakılardan hansı lirik növün janrıdır?', 'Qəzəl', ['Hekayə', 'Roman', 'Tragediya', 'Komediya'], 'Qəzəl, qoşma, gəraylı, rübai lirik növün janrlarıdır.', 'easy', 'knowledge', 'Ədəbi növlər', ['janr', 'qəzəl']),
  mk('lit-10', 'Səməd Vurğunun "Azərbaycan" şeiri hansı ədəbi növə aiddir?', 'Lirik növə', ['Epik növə', 'Dramatik növə', 'Epik-lirik növə', 'Publisistik növə'], '"Azərbaycan" şeiri vətənə məhəbbət hisslərini ifadə edən lirik şeirdir.', 'easy', 'knowledge', 'Müasir ədəbiyyat', ['vurğun', 'lirik']),
];

const SUBJECT_BANKS: Record<string, QuestionArchetype[]> = {
  physics: PHYSICS_BANK,
  chemistry: CHEMISTRY_BANK,
  biology: BIOLOGY_BANK,
  history: HISTORY_BANK,
  geography: GEOGRAPHY_BANK,
  informatics: INFORMATICS_BANK,
  azerbaijani: AZE_LANG_BANK,
  english: ENGLISH_BANK,
  literature: LITERATURE_BANK,
};

/**
 * Generates diverse, non-repeating questions for non-STEM or supplemental STEM angles
 * by matching the topic keywords first, then rotating across unused archetypes in history.
 */
export function selectDiverseArchetype(
  subject: string,
  topic: string,
  difficulty: string,
  usedInCurrentTest: Set<string>,
  seed: number
): QuestionArchetype | null {
  const analysis = analyzeSubjectAndTopic(subject, topic);
  const bank = SUBJECT_BANKS[analysis.subjectFamily];
  if (!bank || bank.length === 0) return null;

  const topicWords = extractContentTokens(topic);

  // Score candidates: prefer topic keyword match, matching difficulty, and NOT repeated in history or current test
  const scored = bank
    .filter((item) => !usedInCurrentTest.has(item.archetypeId))
    .filter((item) => !isQuestionRepeatedInHistory(item.qText, subject, item.archetypeId))
    .map((item, idx) => {
      let score = 0;
      const itemText = `${item.subtopic} ${item.qText} ${(item.keywords || []).join(' ')}`.toLowerCase();
      for (const tw of topicWords) {
        if (itemText.includes(tw)) score += 10;
      }
      if (item.difficulty === difficulty) score += 3;
      // Deterministic yet varied tie-breaker per seed
      const tie = ((idx * 37 + seed) % 97) / 100;
      return { item, score: score + tie };
    });

  if (scored.length === 0) return null;
  scored.sort((a, b) => b.score - a.score);
  return scored[0].item;
}

/**
 * Generates a topic-aware, angle-varied synthetic question when static bank items are exhausted,
 * ensuring each new test uses a fresh pedagogical angle rather than repeating old stems.
 */
export function synthesizeTopicAngleQuestion(
  subject: string,
  topic: string,
  grade: string,
  qIndex: number,
  seed: number
): QuestionArchetype {
  const analysis = analyzeSubjectAndTopic(subject, topic);
  const cleanTopic = topic.replace(/^\[.*?\]\s*/, '').trim() || subject;
  const angle = analysis.angles[(qIndex + seed) % analysis.angles.length];
  const uid = `syn-${analysis.subjectFamily}-${angle}-${(qIndex + seed) % 997}`;

  const anglePrompts: Array<() => QuestionArchetype> = [
    () => mk(`${uid}-1`, `${grade} «${subject}» kursunda «${cleanTopic}» bölməsi üzrə ${angle} mərhələsində əsas diqqət nəyə yönəldilir?`, `«${cleanTopic}» üzrə ${angle} qanunauyğunluqlarını dəqiq tətbiq etməyə`, ['Yalnız anlayışları mexaniki əzbərləməyə', 'Şərti nəzərə almadan təsadüfi cavab seçməyə', 'Elmi terminləri mənasız əvəzləməyə', 'Yoxlama addımlarını tam ləğv etməyə'], `«${cleanTopic}» bölməsində ${angle} bacarığı elmi qanunauyğunluqların tətbiqinə əsaslanır.`, 'medium', angle, cleanTopic),
    () => mk(`${uid}-2`, `«${cleanTopic}» mövzusuna (${subject}) dair ${angle} tapşırıqlarında hansı üsul ən etibarlı nəticə verir?`, `Verilən fakt və şərtləri əlaqələndirib mərhələli əsaslandırma aparmaq`, ['Yalnız son rəqəmə baxıb qərar vermək', 'Əks fərziyyəni yoxlamadan qəbul etmək', 'Vahid və qrammatik qaydaları buraxmaq', 'Mövzudan kənar düsturlardan istifadə etmək'], `${angle} tapşırıqlarında mərhələli əsaslandırma səhvlərin qarşısını alır.`, 'medium', angle, cleanTopic),
    () => mk(`${uid}-3`, `Müəllim «${cleanTopic}» mövzusunda ${angle} bacarığını yoxlayarkən şagirddən ilk növbədə nə tələb edir?`, `Əsas anlayışı müəyyən edib uyğun qayda ilə əlaqələndirməyi`, ['Mətni oxumadan cavabı işarələməyi', 'Yalnız əzbər tərif yazmağı', 'Şərtin yarısını ixtisar etməyi', 'İstənilən fərqli mövzudan nümunə gətirməyi'], `${angle} bacarığı anlayışla qayda arasında düzgün əlaqə qurmağı tələb edir.`, 'easy', angle, cleanTopic),
    () => mk(`${uid}-4`, `«${cleanTopic}» mövzusunda (${grade}) buraxılan tipik metodiki səhvlərdən biri hansıdır?`, `Şərtlərdəki əsas məhdudiyyəti və ya vahidi nəzərə almadan nəticə çıxarmaq`, ['Həlli addım-addım yoxlamaq', 'Mövzunun əsas qaydasını tətbiq etmək', 'Verilənləri düzgün təsnif etmək', 'Nəticəni məntiqi cəhətdən əsaslandırmaq'], `${angle} zamanı şərtlərin və məhdudiyyətlərin unudulması əsas səhv mənbəyidir.`, 'medium', angle, cleanTopic),
    () => mk(`${uid}-5`, `«${cleanTopic}» (${subject}) mövzusunun praktik tətbiqi baxımından ${angle} nəyə imkan yaradır?`, `Nəzəri bilikləri real situasiya və məsələlərin həllinə köçürməyə`, ['Yalnız nəzəriyyəni təcrid etməyə', 'Praktik əhəmiyyəti tam azaltmağa', 'Eyni səhvi təkrarlamağa', 'Faktları sübutsuz qəbul etməyə'], `${angle} nəzəriyyə ilə praktikanı birləşdirən əsas idraki fəaliyyətdir.`, 'medium', angle, cleanTopic),
    () => mk(`${uid}-6`, `Aşağıdakı fikirlərdən hansı «${cleanTopic}» mövzusunun ${angle} aspektini düzgün xarakterizə edir?`, `Qanunauyğunluqların səbəb-nəticə zəncirini ardıcıl şəkildə izah edir`, ['Yalnız təsadüfi müşahidələrə əsaslanır', 'Elmi dəqiqlik tələb etmir', 'Sinif proqramı ilə əlaqəsizdir', 'Yalnız bir hal üçün keçərlidir'], `Hər bir mövzuda ${angle} aspekti səbəb-nəticə əlaqəsinin ardıcıl izahına söykənir.`, 'hard', angle, cleanTopic),
    () => mk(`${uid}-7`, `«${cleanTopic}» mövzusunu (${grade}) mənimsəyən şagird ${angle} üzrə hansı nəticəyə gəlməlidir?`, `Doğru və yanlış mülahizələri elmi meyarlarla fərqləndirə bilməlidir`, ['Bütün variantları eyni hesab etməlidir', 'Meyarları tətbiq etmədən seçim etməlidir', 'Mövzunun əsas terminlərini qarışdırmalıdır', 'Yoxlama aparmamalıdır'], `Mövzunun mənimsənilməsi meyarlarla düzgün fərqləndirmə bacarığı ilə ölçülür.`, 'easy', angle, cleanTopic),
    () => mk(`${uid}-8`, `«${cleanTopic}» (${subject}) üzrə ${angle} təhlilində nəticənin doğruluğunu necə yoxlamaq olar?`, `Alınan cavabı ilkin şərtlə və əks əməliyyatla müqayisə etməklə`, ['Yoxlama aparmadan növbəti suala keçməklə', 'Yalnız başqa variantın uzunluğuna baxmaqla', 'Şərti tərsinə dəyişməklə', 'Təxmini rəqəm yazmaqla'], `İlkin şərtlə müqayisə ${angle} nəticəsinin düzgünlüyünü təsdiqləyir.`, 'medium', angle, cleanTopic),
  ];

  const totalCombos = analysis.angles.length * anglePrompts.length;
  for (let offset = 0; offset < totalCombos; offset++) {
    const combo = (qIndex * 5 + seed * 3 + offset) % totalCombos;
    const angle = analysis.angles[combo % analysis.angles.length];
    const promptIdx = Math.floor(combo / analysis.angles.length) % anglePrompts.length;
    const uid = `syn-${analysis.subjectFamily}-${angle}-${promptIdx}`;
    const candidate = anglePrompts[promptIdx]();
    // Inject the specific angle for this combo
    const fixedText = candidate.qText.replace(
      analysis.angles[(qIndex + seed) % analysis.angles.length],
      angle
    );
    const fixedItem: QuestionArchetype = {
      ...candidate,
      archetypeId: uid,
      qText: fixedText,
      skill: angle,
    };
    if (!isQuestionRepeatedInHistory(fixedItem.qText, subject, fixedItem.archetypeId)) {
      return fixedItem;
    }
  }

  const idx = Math.abs(qIndex * 11 + seed * 7) % anglePrompts.length;
  return anglePrompts[idx]();
}
