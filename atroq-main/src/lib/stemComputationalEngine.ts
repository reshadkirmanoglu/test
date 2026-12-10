// src/lib/stemComputationalEngine.ts
// ============================================================================
// ATROQ EDUCATION - BÖLMƏ 17: RİYAZİYYAT, FİZİKA VƏ KİMYA FƏNLƏRİ ÜZRƏ
// DÜSTUR, HESABLAMA VƏ TƏNLİK ƏSASLI AĞILLI TEST YARATMA VƏ YOXLAMA SİSTEMİ
//
// 17.1. Riyaziyyat: Kvadrat və xətti tənliklər, Viyet teoremi, bərabərsizliklər,
//       2 dəyişənli tənliklər sistemi, funksiyalar, silsilələr, həndəsə (Pifaqor,
//       çevrə, fəza fiqurları), faiz. Köklər tənlikdə yoxlanılır.
// 17.2. Fizika: Kinematika, dinamika (Nyuton), güc/enerji/FİƏ, sıxlıq/təzyiq,
//       Om qanunu, rezistor birləşmələri, istilik, optika və dalğalar.
//       Dinamik düstur çevrilməsi (I = U/R <=> U = IR <=> R = U/I) və SI vahidləri.
// 17.3. Kimya: Reaksiya tənlikləri və əmsallaşdırma (birləşmə, parçalanma,
//       əvəzetmə, dəyişmə, yanma), molyar kütlə, n = m/M = V/Vm, stexiometriya,
//       məhlulların kütlə payı (w%) və qarışdırma qaydası.
// 17.4. LaTeX / KaTeX vizual formatı ($...$ və $$...$$).
// 17.5. Avtomatlaşdırılmış hesablama və 5 unikal variantlı yoxlama mühərriki.
// 17.6. 6 mərhələli addım-addım həll izahı (Verilənlər, Tapılmalı, Düstur, Çevrilmə, Hesablama, Yekun).
// ============================================================================

export interface StemGeneratedQuestion {
  subject: 'math' | 'physics' | 'chemistry';
  subtopic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  skill: 'calculation' | 'analysis' | 'knowledge' | 'logic';
  qText: string;
  correct: string;
  wrongs: string[]; // 4 plausible distractors
  options: { id: string; text: string; is_correct: boolean }[];
  correctLetter: string;
  given: string[];
  target: string;
  formula: string;
  transformation: string;
  steps: string[];
  finalAnswer: string;
  explanation: string;
}

// Helper: Seeded pseudo-randomizer to produce consistent variation
function pseudoRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function randInt(seed: number, min: number, max: number): number {
  return Math.floor(pseudoRandom(seed) * (max - min + 1)) + min;
}

function shuffle<T>(array: T[], seed: number): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(pseudoRandom(seed + i * 3) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Format 6-step solution into standard Markdown with KaTeX
function buildExplanation(
  given: string[],
  target: string,
  formula: string,
  transformation: string,
  steps: string[],
  finalAnswer: string
): string {
  const givenLines = given.map(g => `• ${g}`).join('\n');
  const stepLines = steps.map((s, idx) => `  ${idx + 1}) ${s}`).join('\n');

  return `### Addım-addım Həll Yolu (Elmi İzah)

**1. Verilənlər:**
${givenLines}

**2. Tapılmalı kəmiyyət:**
• ${target}

**3. İstifadə edilən əsas düstur / tənlik:**
$$${formula}$$

**4. Düsturun çevrilməsi / Məntiqi gedişat:**
$$${transformation}$$

**5. Hesablama mərhələləri:**
${stepLines}

**6. Yekun cavab:**
Doğru cavab: **${finalAnswer}**`;
}

// Assemble question with verified unique 5 choices (A, B, C, D, E)
function assembleQuestion(
  subject: 'math' | 'physics' | 'chemistry',
  subtopic: string,
  difficulty: 'easy' | 'medium' | 'hard',
  skill: 'calculation' | 'analysis' | 'knowledge' | 'logic',
  qText: string,
  correct: string,
  rawWrongs: string[],
  given: string[],
  target: string,
  formula: string,
  transformation: string,
  steps: string[],
  finalAnswer: string,
  seed: number
): StemGeneratedQuestion {
  // Ensure all wrongs are strictly unique and distinct from correct
  const uniqueWrongs: string[] = [];
  const seen = new Set<string>([correct.trim()]);

  for (const w of rawWrongs) {
    const trimmed = w.trim();
    if (!seen.has(trimmed) && trimmed.length > 0) {
      seen.add(trimmed);
      uniqueWrongs.push(trimmed);
    }
    if (uniqueWrongs.length === 4) break;
  }

  // Fallback if not enough unique wrongs
  let padCount = 1;
  while (uniqueWrongs.length < 4) {
    const fallback = `${correct} (${padCount + 1})`;
    if (!seen.has(fallback)) {
      seen.add(fallback);
      uniqueWrongs.push(fallback);
    }
    padCount++;
  }

  const allItems = [
    { text: correct, is_correct: true },
    ...uniqueWrongs.slice(0, 4).map(w => ({ text: w, is_correct: false }))
  ];

  const shuffled = shuffle(allItems, seed);
  const letters = ['A', 'B', 'C', 'D', 'E'];
  let correctLetter = 'A';

  const options = shuffled.map((item, idx) => {
    const isCorr = Boolean(item?.is_correct);
    if (isCorr) correctLetter = letters[idx] || 'A';
    return {
      id: letters[idx] || 'A',
      text: item?.text || `${correct} (${idx + 1})`,
      is_correct: isCorr
    };
  });

  const explanation = buildExplanation(given, target, formula, transformation, steps, finalAnswer);

  return {
    subject,
    subtopic,
    difficulty,
    skill,
    qText,
    correct,
    wrongs: uniqueWrongs.slice(0, 4),
    options,
    correctLetter,
    given,
    target,
    formula,
    transformation,
    steps,
    finalAnswer,
    explanation
  };
}

// ============================================================================
// 17.1. RİYAZİYYAT HESABLAMA MÜHƏRRİKİ (MATH ENGINE - SİNİF VƏ MÖVZUYƏ UYĞUN)
// ============================================================================

function parseGradeNumber(grade?: string): number {
  if (!grade) return 9;
  const num = parseInt(grade.replace(/\D/g, ''), 10);
  return !isNaN(num) && num >= 1 && num <= 11 ? num : 9;
}

function generateElementary12Math(seed: number, topicHint?: string): StemGeneratedQuestion {
  const hint = (topicHint || '').toLowerCase();
  let cat = Math.abs(seed) % 5;
  if (hint.includes('vurma') || hint.includes('cədvəl')) cat = 1;
  else if (hint.includes('bölmə')) cat = 2;
  else if (hint.includes('perimetr') || hint.includes('fiqur') || hint.includes('uzunluq')) cat = 3;
  else if (hint.includes('saat') || hint.includes('zaman') || hint.includes('məsələ')) cat = 4;

  if (cat === 0) {
    const a = randInt(seed, 25, 65);
    const b = randInt(seed + 1, 12, 34);
    const c = randInt(seed + 2, 5, 19);
    const ans = a + b - c;
    return assembleQuestion(
      'math', 'Toplama və çıxma', 'easy', 'calculation',
      `Hesablayın: $${a} + ${b} - ${c} = ?$`,
      `${ans}`, [`${ans + 2}`, `${ans - 2}`, `${a + b + c}`, `${ans + 10}`],
      [`$a = ${a}$, $b = ${b}$, $c = ${c}$`], 'İfadənin qiyməti', 'a + b - c', `${a} + ${b} - ${c}`,
      [`Əvvəlcə toplayırıq: $${a} + ${b} = ${a + b}$`, `Sonra çıxırıq: $${a + b} - ${c} = ${ans}$`],
      `${ans}`
    );
  }
  if (cat === 1) {
    const a = randInt(seed, 3, 9);
    const b = randInt(seed + 1, 4, 9);
    const c = randInt(seed + 2, 5, 25);
    const ans = a * b + c;
    return assembleQuestion(
      'math', 'Vurma əməli', 'easy', 'calculation',
      `Hesablayın: $${a} \\cdot ${b} + ${c} = ?$`,
      `${ans}`, [`${ans + a}`, `${ans - b}`, `${a * (b + c)}`, `${ans + 4}`],
      [`Vuruqlar: $${a}$ və $${b}$`, `Toplanan: $${c}$`], 'Cəm', 'a \\cdot b + c', `${a} \\cdot ${b} + ${c}`,
      [`Əvvəlcə vurma: $${a} \\cdot ${b} = ${a * b}$`, `Sonra toplama: $${a * b} + ${c} = ${ans}$`],
      `${ans}`
    );
  }
  if (cat === 2) {
    const b = randInt(seed, 2, 9);
    const q = randInt(seed + 1, 3, 9);
    const a = b * q;
    const add = randInt(seed + 2, 4, 15);
    const ans = q + add;
    return assembleQuestion(
      'math', 'Bölmə əməli', 'easy', 'calculation',
      `Hesablayın: $${a} : ${b} + ${add} = ?$`,
      `${ans}`, [`${ans + 2}`, `${ans - 1}`, `${q * add}`, `${b + add}`],
      [`Bölünən: $${a}$, Bölən: $${b}$`], 'İfadənin qiyməti', 'a : b + c', `${a} : ${b} + ${add}`,
      [`Əvvəlcə bölmə: $${a} : ${b} = ${q}$`, `Sonra toplama: $${q} + ${add} = ${ans}$`],
      `${ans}`
    );
  }
  if (cat === 3) {
    const a = randInt(seed, 5, 14);
    const b = randInt(seed + 1, 3, 9);
    const p = 2 * (a + b);
    return assembleQuestion(
      'math', 'Həndəsi fiqurlar və perimetr', 'easy', 'calculation',
      `Uzunluğu $${a}$ sm, eni $${b}$ sm olan düzbucaqlının perimetrini tapın.`,
      `${p} sm`, [`${a + b} sm`, `${a * b} sm`, `${p + 4} sm`, `${p - 2} sm`],
      [`Uzunluq: $a = ${a}$ sm`, `En: $b = ${b}$ sm`], 'Perimetr $P$', 'P = 2(a + b)', `P = 2 \\cdot (${a} + ${b})`,
      [`Tərəflərin cəmi: $${a} + ${b} = ${a + b}$ sm`, `Perimetr: $2 \\cdot ${a + b} = ${p}$ sm`],
      `${p} sm`
    );
  }
  const boxes = randInt(seed, 3, 7);
  const perBox = randInt(seed + 1, 4, 9);
  const givenAway = randInt(seed + 2, 3, 8);
  const ans = boxes * perBox - givenAway;
  return assembleQuestion(
    'math', 'Mətnli məsələlər', 'medium', 'logic',
    `Hər qutuda $${perBox}$ karandaş olmaqla $${boxes}$ qutu karandaş alındı. Bunlardan $${givenAway}$ karandaş şagirdlərə paylandı. Neçə karandaş qaldı?`,
    `${ans}`, [`${boxes * perBox}`, `${ans + givenAway}`, `${ans + 3}`, `${Math.max(1, ans - 2)}`],
    [`Qutu sayı: $${boxes}$`, `Hər qutuda: $${perBox}$`, `Paylanan: $${givenAway}$`], 'Qalan karandaş sayı', 'N = n \\cdot k - m', `${boxes} \\cdot ${perBox} - ${givenAway}`,
    [`Ümumi karandaş: $${boxes} \\cdot ${perBox} = ${boxes * perBox}$`, `Qalan: $${boxes * perBox} - ${givenAway} = ${ans}$`],
    `${ans}`
  );
}

function generateElementary34Math(seed: number, topicHint?: string): StemGeneratedQuestion {
  const hint = (topicHint || '').toLowerCase();
  let cat = Math.abs(seed) % 8;
  if (hint.includes('sahə') || hint.includes('perimetr') || hint.includes('düzbucaqlı') || hint.includes('kvadrat')) cat = 5;
  else if (hint.includes('kəsr') || hint.includes('hissə')) cat = 3;
  else if (hint.includes('sürət') || hint.includes('zaman') || hint.includes('məsafə') || hint.includes('hərəkət')) cat = 6;
  else if (hint.includes('tənlik') || hint.includes('məchul')) cat = 7;
  else if (hint.includes('qalıq')) cat = 1;
  else if (hint.includes('vahid') || hint.includes('kütlə') || hint.includes('uzunluq')) cat = 4;

  if (cat === 0) {
    const a = randInt(seed, 1200, 4800);
    const b = randInt(seed + 1, 350, 950);
    const c = randInt(seed + 2, 150, 500);
    const ans = a + b - c;
    return assembleQuestion(
      'math', 'Çoxrəqəmli ədədlər üzərində əməllər', 'easy', 'calculation',
      `Hesablayın: $${a} + ${b} - ${c} = ?$`,
      `${ans}`, [`${ans + 10}`, `${ans - 10}`, `${a + b + c}`, `${ans + 100}`],
      [`Ədədlər: $${a}$, $${b}$, $${c}$`], 'İfadənin qiyməti', 'a + b - c', `${a} + ${b} - ${c}`,
      [`Toplama: $${a} + ${b} = ${a + b}$`, `Çıxma: $${a + b} - ${c} = ${ans}$`],
      `${ans}`
    );
  }
  if (cat === 1) {
    const d = randInt(seed, 6, 9);
    const q = randInt(seed + 1, 14, 38);
    const r = randInt(seed + 2, 2, d - 1);
    const n = d * q + r;
    return assembleQuestion(
      'math', 'Qalıqlı bölmə', 'medium', 'calculation',
      `$${n}$ ədədini $${d}$-ə böldükdə alınan natamam qisməti və qalığı tapın.`,
      `${q} (qalıq ${r})`, [`${q + 1} (qalıq ${r})`, `${q} (qalıq ${r - 1})`, `${q - 1} (qalıq ${r + 1})`, `${q} (qalıq 0)`],
      [`Bölünən: $${n}$`, `Bölən: $${d}$`], 'Qismət və qalıq', 'n = d \\cdot q + r', `${n} = ${d} \\cdot ${q} + ${r}`,
      [`$${d} \\cdot ${q} = ${d * q}$`, `Qalıq: $${n} - ${d * q} = ${r}$ (yəni $q = ${q}$, qalıq $= ${r}$)`],
      `${q} (qalıq ${r})`
    );
  }
  if (cat === 2) {
    const a = randInt(seed, 12, 35);
    const b = randInt(seed + 1, 8, 22);
    const c = randInt(seed + 2, 3, 7);
    const d = randInt(seed + 3, 15, 45);
    const ans = (a + b) * c - d;
    return assembleQuestion(
      'math', 'Əməllər sırası', 'medium', 'calculation',
      `İfadənin qiymətini hesablayın: $(${a} + ${b}) \\cdot ${c} - ${d}$`,
      `${ans}`, [`${a + b * c - d}`, `${ans + c}`, `${ans - 5}`, `${(a + b) * c + d}`],
      [`İfadə: $(${a} + ${b}) \\cdot ${c} - ${d}$`], 'İfadənin qiyməti', '(a+b)\\cdot c - d', `${a + b} \\cdot ${c} - ${d}`,
      [`Mötərizə içi: $${a} + ${b} = ${a + b}$`, `Vurma: $${a + b} \\cdot ${c} = ${(a + b) * c}$`, `Çıxma: $${(a + b) * c} - ${d} = ${ans}$`],
      `${ans}`
    );
  }
  if (cat === 3) {
    const den = randInt(seed, 4, 8);
    const num = randInt(seed + 1, 2, den - 1);
    const mult = randInt(seed + 2, 6, 15);
    const total = den * mult;
    const ans = num * mult;
    return assembleQuestion(
      'math', 'Kəsrlər və ədədin hissəsi', 'medium', 'calculation',
      `$${total}$ ədədinin $\\frac{${num}}{${den}}$ hissəsini tapın.`,
      `${ans}`, [`${ans + mult}`, `${ans - num}`, `${total - ans}`, `${num * den}`],
      [`Ədəd: $${total}$`, `Hissə: $\\frac{${num}}{${den}}$`], 'Ədədin hissəsi', `N \\cdot \\frac{${num}}{${den}}`, `(${total} : ${den}) \\cdot ${num}`,
      [`1 hissəni tapırıq: $${total} : ${den} = ${mult}$`, `$${num}$ hissəni tapırıq: $${mult} \\cdot ${num} = ${ans}$`],
      `${ans}`
    );
  }
  if (cat === 4) {
    const km1 = randInt(seed, 2, 6);
    const m1 = randInt(seed + 1, 250, 750);
    const km2 = randInt(seed + 2, 1, 4);
    const m2 = randInt(seed + 3, 300, 650);
    const totalM = (km1 + km2) * 1000 + m1 + m2;
    const resKm = Math.floor(totalM / 1000);
    const resM = totalM % 1000;
    const correct = `${resKm} km ${resM} m`;
    return assembleQuestion(
      'math', 'Ölçü vahidləri', 'medium', 'calculation',
      `Hesablayın: $${km1}\\text{ km } ${m1}\\text{ m} + ${km2}\\text{ km } ${m2}\\text{ m} = ?$`,
      correct, [`${resKm - 1} km ${resM} m`, `${resKm + 1} km ${resM} m`, `${km1 + km2} km ${m1 + m2} m`, `${resKm} km ${resM + 100} m`],
      [`$1\\text{ km} = 1000\\text{ m}$`], 'Cəm (km və m)', '1\\text{ km} = 1000\\text{ m}', `${km1 * 1000 + m1} + ${km2 * 1000 + m2}`,
      [`Metrləri toplayırıq: $${m1} + ${m2} = ${m1 + m2}$ m`, `Kilometrləri toplayırıq: $${km1} + ${km2} = ${km1 + km2}$ km`, `Cəm: $${totalM}$ m $= ${correct}$`],
      correct
    );
  }
  if (cat === 5) {
    const a = randInt(seed, 8, 18);
    const b = randInt(seed + 1, 4, a - 1);
    const s = a * b;
    const p = 2 * (a + b);
    return assembleQuestion(
      'math', 'Sahə və perimetr', 'easy', 'calculation',
      `Uzunluğu $${a}$ sm, eni $${b}$ sm olan düzbucaqlının sahəsini ($S$) və perimetrini ($P$) tapın.`,
      `S = ${s} sm², P = ${p} sm`, [`S = ${p} sm², P = ${s} sm`, `S = ${s + a} sm², P = ${p} sm`, `S = ${s} sm², P = ${a + b} sm`, `S = ${s - b} sm², P = ${p + 2} sm`],
      [`Uzunluq: $a = ${a}$ sm`, `En: $b = ${b}$ sm`], 'Sahə və perimetr', 'S = a \\cdot b, \\; P = 2(a + b)', `S = ${a} \\cdot ${b}, \\; P = 2(${a} + ${b})`,
      [`Sahə: $S = ${a} \\cdot ${b} = ${s}\\text{ sm}^2$`, `Perimetr: $P = 2(${a} + ${b}) = ${p}\\text{ sm}$`],
      `S = ${s} sm², P = ${p} sm`
    );
  }
  if (cat === 6) {
    const v = randInt(seed, 45, 85);
    const t = randInt(seed + 1, 3, 6);
    const s = v * t;
    return assembleQuestion(
      'math', 'Sürət, zaman, məsafə məsələləri', 'medium', 'calculation',
      `Avtomobil $${v}$ km/saat sürətlə $${t}$ saat yol getdi. Avtomobil cəmi neçə kilometr məsafə qət etmişdir?`,
      `${s} km`, [`${s + v} km`, `${s - t * 5} km`, `${v + t} km`, `${v * (t + 1)} km`],
      [`Sürət: $v = ${v}$ km/saat`, `Zaman: $t = ${t}$ saat`], 'Məsafə $S$', 'S = v \\cdot t', `S = ${v} \\cdot ${t}`,
      [`Yol düsturuna görə: $S = v \\cdot t = ${v} \\cdot ${t} = ${s}$ km`],
      `${s} km`
    );
  }
  const k = randInt(seed, 3, 8);
  const x = randInt(seed + 1, 4, 15);
  const m = randInt(seed + 2, 10, 35);
  const n = k * x + m;
  return assembleQuestion(
    'math', 'Sadə tənliklər', 'medium', 'calculation',
    `Tənliyi həll edin: $${k} \\cdot x + ${m} = ${n}$`,
    `x = ${x}`, [`x = ${x + 2}`, `x = ${x - 1}`, `x = ${x + k}`, `x = ${n - m}`],
    [`Tənlik: $${k}x + ${m} = ${n}$`], 'Məchul $x$', `${k}x = ${n} - ${m}`, `x = ${n - m} : ${k}`,
    [`Əvvəlcə məchul toplananı tapırıq: $${k}x = ${n} - ${m} = ${n - m}$`, `Sonra bölürük: $x = ${n - m} : ${k} = ${x}$`],
    `x = ${x}`
  );
}

function generateMiddle56Math(seed: number, topicHint?: string): StemGeneratedQuestion {
  const hint = (topicHint || '').toLowerCase();
  let cat = Math.abs(seed) % 6;
  if (hint.includes('əbob') || hint.includes('əkob') || hint.includes('bölün')) cat = 0;
  else if (hint.includes('kəsr')) cat = 1;
  else if (hint.includes('faiz') || hint.includes('nisbət') || hint.includes('tənasüb')) cat = 2;
  else if (hint.includes('həcm') || hint.includes('paralelepiped')) cat = 3;
  else if (hint.includes('tam ədəd') || hint.includes('mənfi')) cat = 4;
  else if (hint.includes('orta') || hint.includes('bucaq')) cat = 5;

  if (cat === 0) {
    const g = randInt(seed, 4, 12);
    const a = g * randInt(seed + 1, 2, 4);
    const b = g * randInt(seed + 2, 3, 5);
    const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
    const ebob = gcd(a, b);
    const ekob = (a * b) / ebob;
    return assembleQuestion(
      'math', 'ƏBOB və ƏKOB', 'medium', 'calculation',
      `$\\text{ƏKOB}(${a}; ${b}) + \\text{ƏBOB}(${a}; ${b})$ cəmini tapın.`,
      `${ekob + ebob}`, [`${ekob}`, `${ebob}`, `${a + b}`, `${ekob - ebob}`],
      [`Ədədlər: $${a}$ və $${b}$`], 'Cəm', '\\text{ƏKOB}(a,b) + \\text{ƏBOB}(a,b)', `${ekob} + ${ebob}`,
      [`$\\text{ƏBOB}(${a}; ${b}) = ${ebob}$`, `$\\text{ƏKOB}(${a}; ${b}) = ${ekob}$`, `Cəm: $${ekob} + ${ebob} = ${ekob + ebob}$`],
      `${ekob + ebob}`
    );
  }
  if (cat === 1) {
    const d1 = randInt(seed, 3, 6);
    const d2 = randInt(seed + 1, 4, 7);
    const n1 = randInt(seed + 2, 1, d1 - 1);
    const n2 = randInt(seed + 3, 1, d2 - 1);
    const num = n1 * d2 + n2 * d1;
    const den = d1 * d2;
    const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
    const g = gcd(num, den);
    const fn = num / g;
    const fd = den / g;
    return assembleQuestion(
      'math', 'Adi kəsrlər', 'medium', 'calculation',
      `Kəsrləri toplayın: $\\frac{${n1}}{${d1}} + \\frac{${n2}}{${d2}}$`,
      `${fn}/${fd}`, [`${n1 + n2}/${d1 + d2}`, `${fn + 1}/${fd}`, `${fn}/${fd + 1}`, `${num + 1}/${den}`],
      [`Kəsrlər: $\\frac{${n1}}{${d1}}$ və $\\frac{${n2}}{${d2}}$`], 'Cəm', '\\frac{a}{b} + \\frac{c}{d} = \\frac{ad+bc}{bd}', `\\frac{${n1}\\cdot${d2} + ${n2}\\cdot${d1}}{${d1}\\cdot${d2}}`,
      [`Ortaq məxrəcə gətiririk: $\\frac{${n1 * d2} + ${n2 * d1}}{${den}} = \\frac{${num}}{${den}}$`, `İxtisardan sonra: $\\frac{${fn}}{${fd}}$`],
      `${fn}/${fd}`
    );
  }
  if (cat === 2) {
    const base = randInt(seed, 4, 15) * 20;
    const pct = randInt(seed + 1, 2, 7) * 5;
    const ans = (base * pct) / 100;
    return assembleQuestion(
      'math', 'Faiz məsələləri', 'medium', 'calculation',
      `$${base}$ manatlıq malın qiyməti $${pct}\\%$ artırıldı. Malın yeni qiyməti neçə manat oldu?`,
      `${base + ans} manat`, [`${ans} manat`, `${base - ans} manat`, `${base + pct} manat`, `${base + ans + 10} manat`],
      [`İlkin qiymət: $${base}$ manat`, `Artım: $${pct}\\%$`], 'Yeni qiymət', 'Q_{yeni} = Q + Q \\cdot \\frac{p}{100}', `${base} + \\frac{${base} \\cdot ${pct}}{100}`,
      [`Artım məbləği: $${base} \\cdot ${pct}\\% = ${ans}$ manat`, `Yeni qiymət: $${base} + ${ans} = ${base + ans}$ manat`],
      `${base + ans} manat`
    );
  }
  if (cat === 3) {
    const a = randInt(seed, 4, 10);
    const b = randInt(seed + 1, 3, 8);
    const c = randInt(seed + 2, 2, 6);
    const vol = a * b * c;
    return assembleQuestion(
      'math', 'Düzbucaqlı paralelepipedin həcmi', 'easy', 'calculation',
      `Ölçüləri $${a}$ sm, $${b}$ sm və $${c}$ sm olan düzbucaqlı paralelepipedin həcmini tapın.`,
      `${vol} sm³`, [`${2 * (a * b + b * c + a * c)} sm³`, `${a + b + c} sm³`, `${vol + a} sm³`, `${a * b} sm³`],
      [`$a = ${a}$ sm, $b = ${b}$ sm, $c = ${c}$ sm`], 'Həcm $V$', 'V = a \\cdot b \\cdot c', `V = ${a} \\cdot ${b} \\cdot ${c}`,
      [`Həcm düsturu: $V = ${a} \\cdot ${b} \\cdot ${c} = ${vol}\\text{ sm}^3$`],
      `${vol} sm³`
    );
  }
  if (cat === 4) {
    const a = -randInt(seed, 8, 25);
    const b = randInt(seed + 1, 10, 30);
    const c = -randInt(seed + 2, 4, 14);
    const ans = a + b - c;
    return assembleQuestion(
      'math', 'Tam ədədlər üzərində əməllər', 'medium', 'calculation',
      `Hesablayın: $(${a}) + ${b} - (${c}) = ?$`,
      `${ans}`, [`${a + b + c}`, `${-ans}`, `${ans + 4}`, `${ans - 6}`],
      [`Ədədlər: $${a}$, $${b}$, $${c}$`], 'İfadənin qiyməti', 'a + b - c', `${a} + ${b} + ${Math.abs(c)}`,
      [`İki mənfi müsbət verir: $-(${c}) = +${Math.abs(c)}$`, `Hesablama: $${a} + ${b} + ${Math.abs(c)} = ${ans}$`],
      `${ans}`
    );
  }
  const x1 = randInt(seed, 10, 22);
  const x2 = randInt(seed + 1, 14, 28);
  const x3 = randInt(seed + 2, 18, 34);
  const sum = x1 + x2 + x3;
  const rem = sum % 3;
  const adj3 = x3 + (rem === 0 ? 0 : 3 - rem);
  const avg = (x1 + x2 + adj3) / 3;
  return assembleQuestion(
    'math', 'Ədədi orta', 'easy', 'calculation',
    `$${x1}$, $${x2}$ və $${adj3}$ ədədlərinin ədədi ortasını tapın.`,
    `${avg}`, [`${avg + 2}`, `${avg - 1}`, `${x1 + x2 + adj3}`, `${avg + 3}`],
    [`Ədədlər: $${x1}, ${x2}, ${adj3}$`, `Say: $3$`], 'Ədədi orta', '\\bar{x} = \\frac{x_1+x_2+x_3}{3}', `\\frac{${x1 + x2 + adj3}}{3}`,
    [`Cəm: $${x1} + ${x2} + ${adj3} = ${x1 + x2 + adj3}$`, `Ədədi orta: $${x1 + x2 + adj3} : 3 = ${avg}$`],
    `${avg}`
  );
}

function generateGrade7Math(seed: number, topicHint?: string): StemGeneratedQuestion {
  const hint = (topicHint || '').toLowerCase();
  let cat = Math.abs(seed) % 4;
  if (hint.includes('müxtəsər') || hint.includes('çoxhədli') || hint.includes('kvadratlar fərqi')) cat = 0;
  else if (hint.includes('funksiya') || hint.includes('xətti')) cat = 1;
  else if (hint.includes('üçbucaq') || hint.includes('bucaq')) cat = 2;
  else if (hint.includes('sistem') || hint.includes('tənlik')) cat = 3;

  if (cat === 0) {
    const a = randInt(seed, 24, 48);
    const b = randInt(seed + 1, 12, a - 4);
    const ans = (a - b) * (a + b);
    return assembleQuestion(
      'math', 'Müxtəsər vurma düsturları', 'medium', 'calculation',
      `$a^2 - b^2$ düsturundan istifadə edərək $${a}^2 - ${b}^2$ ifadəsinin qiymətini hesablayın.`,
      `${ans}`, [`${(a - b) * (a - b)}`, `${ans + 20}`, `${ans - 10}`, `${a * a + b * b}`],
      [`$a = ${a}$, $b = ${b}$`], 'Qiymət', 'a^2 - b^2 = (a - b)(a + b)', `(${a} - ${b})(${a} + ${b})`,
      [`Fərq: $${a} - ${b} = ${a - b}$`, `Cəm: $${a} + ${b} = ${a + b}$`, `Hasil: $${a - b} \\cdot ${a + b} = ${ans}$`],
      `${ans}`
    );
  }
  if (cat === 1) {
    const k = randInt(seed, 2, 6);
    const b = randInt(seed + 1, 1, 12);
    const x = randInt(seed + 2, 2, 7);
    const y = k * x + b;
    return assembleQuestion(
      'math', 'Xətti funksiya', 'easy', 'calculation',
      `$y = ${k}x + ${b}$ xətti funksiyasının $x = ${x}$ nöqtəsindəki qiymətini tapın.`,
      `${y}`, [`${y + k}`, `${y - b}`, `${k * x - b}`, `${x + b}`],
      [`Funksiya: $y = ${k}x + ${b}$`, `Arqument: $x = ${x}$`], 'Funksiyanın qiyməti $y$', 'y = kx + b', `${k} \\cdot ${x} + ${b}`,
      [`Hesablama: $y = ${k} \\cdot ${x} + ${b} = ${k * x} + ${b} = ${y}$`],
      `${y}`
    );
  }
  if (cat === 2) {
    const a1 = randInt(seed, 35, 65);
    const a2 = randInt(seed + 1, 40, 75);
    const a3 = 180 - a1 - a2;
    return assembleQuestion(
      'math', 'Üçbucağın daxili bucaqları', 'easy', 'calculation',
      `Üçbucağın iki daxili bucağı $${a1}^\\circ$ və $${a2}^\\circ$-dir. Üçüncü bucağı tapın.`,
      `${a3}°`, [`${180 - a1}°`, `${a1 + a2}°`, `${a3 + 10}°`, `${Math.max(10, a3 - 10)}°`],
      [`$\\alpha = ${a1}^\\circ$, $\\beta = ${a2}^\\circ$`], 'Üçüncü bucaq $\\gamma$', '\\alpha + \\beta + \\gamma = 180^\\circ', `180^\\circ - (${a1}^\\circ + ${a2}^\\circ)`,
      [`Məlum bucaqların cəmi: $${a1}^\\circ + ${a2}^\\circ = ${a1 + a2}^\\circ$`, `Üçüncü bucaq: $180^\\circ - ${a1 + a2}^\\circ = ${a3}^\\circ$`],
      `${a3}°`
    );
  }
  const x = randInt(seed, 3, 9);
  const y = randInt(seed + 1, 2, 8);
  const sum = x + y;
  const diff = x - y;
  return assembleQuestion(
    'math', 'İkidəyişənli xətti tənliklər sistemi', 'medium', 'calculation',
    `Tənliklər sistemini həll edin: $\\begin{cases} x + y = ${sum} \\\\ x - y = ${diff} \\end{cases}$ ($x \\cdot y$ hasilini tapın)`,
    `${x * y}`, [`${x + y}`, `${x * y + 2}`, `${x * y - 3}`, `${x * x}`],
    [`$x + y = ${sum}$`, `$x - y = ${diff}$`], '$x \\cdot y$ hasili', '2x = (x+y)+(x-y)', `2x = ${sum + diff}`,
    [`Tənlikləri toplayırıq: $2x = ${sum + diff} \\Rightarrow x = ${x}$`, `$y = ${sum} - ${x} = ${y}$`, `Hasil: $x \\cdot y = ${x} \\cdot ${y} = ${x * y}$`],
    `${x * y}`
  );
}

export function generateMathStemQuestion(seed: number, topicHint?: string, grade?: string): StemGeneratedQuestion {
  const gradeNum = parseGradeNumber(grade);
  if (gradeNum <= 2) {
    return generateElementary12Math(seed, topicHint);
  }
  if (gradeNum <= 4) {
    return generateElementary34Math(seed, topicHint);
  }
  if (gradeNum <= 6) {
    return generateMiddle56Math(seed, topicHint);
  }
  if (gradeNum === 7) {
    return generateGrade7Math(seed, topicHint);
  }

  const categoryIndex = Math.abs(seed) % 8;

  // 1. Kvadrat tənliklər və Viyet teoremi (Kvadratlar cəmi x1^2 + x2^2)
  if (categoryIndex === 0 || (topicHint && (topicHint.includes('kvadrat') || topicHint.includes('viyet')))) {
    const r1 = randInt(seed, 2, 6);
    const r2 = randInt(seed + 1, 3, 7);
    const b = -(r1 + r2);
    const c = r1 * r2;
    const sum = r1 + r2;
    const sumSq = r1 * r1 + r2 * r2;
    const bSign = b < 0 ? `- ${Math.abs(b)}x` : `+ ${b}x`;

    const qText = `$x^2 ${bSign} + ${c} = 0$ kvadrat tənliyinin köklərinin kvadratları cəmini ($x_1^2 + x_2^2$) hesablayın.`;
    const correct = `${sumSq}`;
    const wrongs = [
      `${sum * sum}`, // common mistake: (x1+x2)^2 without subtracting 2x1x2
      `${sumSq + 2 * c}`,
      `${sumSq - 4}`,
      `${c * 2 + sum}`
    ];

    const given = [
      `Kvadrat tənlik: $x^2 ${bSign} + ${c} = 0$`,
      `Əmsallar: $a = 1$, $b = ${b}$, $c = ${c}$`
    ];
    const target = `Köklərin kvadratları cəmi: $x_1^2 + x_2^2 = ?$`;
    const formula = `x_1 + x_2 = -\\frac{b}{a}, \\quad x_1 x_2 = \\frac{c}{a}, \\quad x_1^2 + x_2^2 = (x_1+x_2)^2 - 2x_1 x_2`;
    const transformation = `x_1^2 + x_2^2 = (-(${b}))^2 - 2(${c})`;
    const steps = [
      `Viyet teoreminə əsasən köklərin cəmi: $x_1 + x_2 = ${sum}$`,
      `Köklərin hasili: $x_1 x_2 = ${c}$`,
      `Kvadratlar cəmi düsturunun tətbiqi: $x_1^2 + x_2^2 = (x_1+x_2)^2 - 2x_1 x_2$`,
      `Ədədi qiymətlərin yerinə qoyulması: $${sum}^2 - 2 \\cdot ${c} = ${sum * sum} - ${2 * c} = ${sumSq}$`,
      `Yoxlama: Köklər $x_1 = ${r1}$ və $x_2 = ${r2}$ tənliyi tam ödəyir: $${r1}^2 + ${r2}^2 = ${r1 * r1} + ${r2 * r2} = ${sumSq}$.`
    ];

    return assembleQuestion(
      'math',
      'Kvadrat tənliklər və Viyet teoremi',
      'medium',
      'calculation',
      qText,
      correct,
      wrongs,
      given,
      target,
      formula,
      transformation,
      steps,
      correct,
      seed
    );
  }

  // 2. 2 məchullu xətti tənliklər sistemi
  if (categoryIndex === 1 || (topicHint && topicHint.includes('sistem'))) {
    const x = randInt(seed, 2, 5);
    const y = randInt(seed + 2, 1, 4);
    const a1 = 2;
    const b1 = 3;
    const c1 = a1 * x + b1 * y;
    const a2 = 3;
    const b2 = -1;
    const c2 = a2 * x + b2 * y;
    const targetSum = x + y;

    const qText = `$\\begin{cases} ${a1}x + ${b1}y = ${c1} \\\\ ${a2}x - y = ${c2} \\end{cases}$ tənliklər sistemindən $x + y$ cəmini tapın.`;
    const correct = `${targetSum}`;
    const wrongs = [
      `${targetSum + 2}`,
      `${x * y}`,
      `${Math.abs(x - y)}`,
      `${targetSum - 1}`
    ];

    const given = [
      `I tənlik: $${a1}x + ${b1}y = ${c1}$`,
      `II tənlik: $${a2}x - y = ${c2}$`
    ];
    const target = `$x + y$ cəmi`;
    const formula = `\\text{Əvəzetmə və ya cəbri toplama üsulu: } y = ${a2}x - ${c2}`;
    const transformation = `${a1}x + ${b1}(${a2}x - ${c2}) = ${c1} \\implies (${a1} + ${b1 * a2})x = ${c1 + b1 * c2}`;
    const steps = [
      `II tənlikdən $y$-i $x$ ilə ifadə edirik: $y = ${a2}x - ${c2}$`,
      `I tənlikdə $y$-in yerinə yazırıq: $${a1}x + ${b1}(${a2}x - ${c2}) = ${c1}$`,
      `Mötərizəni açırıq: $${a1}x + ${b1 * a2}x - ${b1 * c2} = ${c1} \\implies ${a1 + b1 * a2}x = ${c1 + b1 * c2}$`,
      `$x$-i tapırıq: $x = \\frac{${c1 + b1 * c2}}{${a1 + b1 * a2}} = ${x}$`,
      `$y$-i hesablayırıq: $y = ${a2}(${x}) - ${c2} = ${y}$`,
      `Kökləri sistemdə yerinə qoyaraq yoxlayırıq: $${a1}(${x}) + ${b1}(${y}) = ${c1}$ (doğrudur).`,
      `Tələb olunan cəm: $x + y = ${x} + ${y} = ${targetSum}$.`
    ];

    return assembleQuestion(
      'math',
      'Xətti tənliklər sistemi',
      'medium',
      'calculation',
      qText,
      correct,
      wrongs,
      given,
      target,
      formula,
      transformation,
      steps,
      correct,
      seed
    );
  }

  // 3. Pifaqor teoremi və Düzbucaqlı üçbucaqda daxilə çəkilmiş çevrənin radiusu
  if (categoryIndex === 2 || (topicHint && (topicHint.includes('həndəsə') || topicHint.includes('üçbucaq') || topicHint.includes('pifaqor')))) {
    const triplets = [
      { a: 6, b: 8, c: 10 },
      { a: 5, b: 12, c: 13 },
      { a: 9, b: 12, c: 15 },
      { a: 8, b: 15, c: 17 }
    ];
    const trip = triplets[randInt(seed, 0, triplets.length - 1)];
    const r = (trip.a + trip.b - trip.c) / 2;

    const qText = `Düzbucaqlı üçbucağın katetləri $a = ${trip.a}\\text{ sm}$ və $b = ${trip.b}\\text{ sm}$-dir. Bu üçbucağın daxilinə çəkilmiş çevrənin radiusunu ($r$) tapın.`;
    const correct = `$r = ${r}\\text{ sm}$`;
    const wrongs = [
      `$r = ${r + 1}\\text{ sm}$`,
      `$r = ${(trip.c / 2).toFixed(1)}\\text{ sm}$`, // common mistake: outer radius R = c/2
      `$r = ${r + 2}\\text{ sm}$`,
      `$r = ${Math.max(1, r - 1)}\\text{ sm}$`
    ];

    const given = [
      `Katet $a = ${trip.a}\\text{ sm}$`,
      `Katet $b = ${trip.b}\\text{ sm}$`
    ];
    const target = `Daxilə çəkilmiş çevrənin radiusu $r$`;
    const formula = `c = \\sqrt{a^2 + b^2}, \\quad r = \\frac{a + b - c}{2}`;
    const transformation = `r = \\frac{${trip.a} + ${trip.b} - \\sqrt{${trip.a}^2 + ${trip.b}^2}}{2}`;
    const steps = [
      `Pifaqor teoreminə görə hipotenuzu tapırıq: $c = \\sqrt{${trip.a}^2 + ${trip.b}^2} = \\sqrt{${trip.a * trip.a} + ${trip.b * trip.b}} = \\sqrt{${trip.c * trip.c}} = ${trip.c}\\text{ sm}$`,
      `Düzbucaqlı üçbucağın daxilinə çəkilmiş çevrənin radius düsturunu tətbiq edirik: $r = \\frac{a + b - c}{2}$`,
      `Ədədləri yerinə qoyuruq: $r = \\frac{${trip.a} + ${trip.b} - ${trip.c}}{2} = \\frac{${trip.a + trip.b - trip.c}}{2} = ${r}\\text{ sm}$`
    ];

    return assembleQuestion(
      'math',
      'Pifaqor teoremi və Həndəsə',
      'medium',
      'calculation',
      qText,
      correct,
      wrongs,
      given,
      target,
      formula,
      transformation,
      steps,
      correct,
      seed
    );
  }

  // 4. Parabolanın təpə nöqtəsi və ən kiçik qiyməti
  if (categoryIndex === 3 || (topicHint && topicHint.includes('funksiya'))) {
    const a = 1;
    const m = randInt(seed, 2, 5);
    const n = randInt(seed + 1, 1, 6);
    // y = a*(x-m)^2 + n = x^2 - 2mx + m^2 + n
    const b = -2 * m;
    const c = m * m + n;

    const qText = `$y = x^2 - ${2 * m}x + ${c}$ kvadratik funksiyasının ən kiçik qiymətini (təpə nöqtəsinin ordinatını) tapın.`;
    const correct = `${n}`;
    const wrongs = [
      `${m}`, // common confusion: x-coordinate instead of y
      `${n + 3}`,
      `${c}`,
      `${Math.max(0, n - 2)}`
    ];

    const given = [
      `Kvadratik funksiya: $y = x^2 - ${2 * m}x + ${c}$`,
      `Əmsallar: $a = 1$, $b = -${2 * m}$, $c = ${c}$`
    ];
    const target = `Funksiyanın ən kiçik qiyməti $y_\\text{min} = n$`;
    const formula = `m = -\\frac{b}{2a}, \\quad n = y(m) = c - \\frac{b^2}{4a}`;
    const transformation = `n = ${c} - \\frac{(-${2 * m})^2}{4 \\cdot 1}`;
    const steps = [
      `$a = 1 > 0$ olduğu üçün parabolanın qolları yuxarı yönəlir və ən kiçik qiymət təpə nöqtəsində alınır.`,
      `Təpə nöqtəsinin absisi: $m = -\\frac{b}{2a} = -\\frac{-${2 * m}}{2 \\cdot 1} = ${m}$`,
      `Təpə nöqtəsinin ordinatı: $n = y(${m}) = (${m})^2 - ${2 * m}(${m}) + ${c} = ${m * m} - ${2 * m * m} + ${c} = ${c - m * m} = ${n}$`,
      `Həmçinin tam kvadrat ayırmaqla yoxlayırıq: $y = (x - ${m})^2 + ${n} \\ge ${n}$ (ən kiçik qiymət: ${n}).`
    ];

    return assembleQuestion(
      'math',
      'Funksiyalar və Parabola',
      'medium',
      'analysis',
      qText,
      correct,
      wrongs,
      given,
      target,
      formula,
      transformation,
      steps,
      correct,
      seed
    );
  }

  // 5. Ədədi silsilə (Cəm Sn və n-ci hədd an)
  if (categoryIndex === 4 || (topicHint && topicHint.includes('silsilə'))) {
    const a1 = randInt(seed, 2, 5);
    const d = randInt(seed + 1, 3, 6);
    const n = randInt(seed + 2, 8, 12);
    const an = a1 + (n - 1) * d;
    const Sn = Math.round(((a1 + an) / 2) * n);

    const qText = `İlk həddi $a_1 = ${a1}$ və silsilə fərqi $d = ${d}$ olan ədədi silsilənin ilk $${n}$ həddinin cəmini ($S_{${n}}$) hesablayın.`;
    const correct = `${Sn}`;
    const wrongs = [
      `${Sn + d * 2}`,
      `${an * n}`, // forgot division by 2
      `${Sn - 15}`,
      `${Sn + 20}`
    ];

    const given = [
      `İlk hədd: $a_1 = ${a1}$`,
      `Silsilə fərqi: $d = ${d}$`,
      `Hədlərin sayı: $n = ${n}$`
    ];
    const target = `İlk $${n}$ həddin cəmi $S_{${n}}$`;
    const formula = `a_n = a_1 + (n-1)d, \\quad S_n = \\frac{a_1 + a_n}{2} \\cdot n = \\frac{2a_1 + (n-1)d}{2} \\cdot n`;
    const transformation = `S_{${n}} = \\frac{2(${a1}) + (${n}-1)(${d})}{2} \\cdot ${n}`;
    const steps = [
      `$${n}$-ci həddi tapırıq: $a_{${n}} = ${a1} + (${n}-1) \\cdot ${d} = ${a1} + ${(n-1) * d} = ${an}$`,
      `Ədədi silsilənin cəm düsturunu tətbiq edirik: $S_{${n}} = \\frac{a_1 + a_{${n}}}{2} \\cdot ${n}$`,
      `Hesablayırıq: $S_{${n}} = \\frac{${a1} + ${an}}{2} \\cdot ${n} = \\frac{${a1 + an}}{2} \\cdot ${n} = ${Sn}$`
    ];

    return assembleQuestion(
      'math',
      'Ədədi silsilə',
      'easy',
      'calculation',
      qText,
      correct,
      wrongs,
      given,
      target,
      formula,
      transformation,
      steps,
      correct,
      seed
    );
  }

  // 6. Faiz və Mürəkkəb Faiz (Ardıcıl artım və ya qiymət dəyişməsi)
  if (categoryIndex === 5 || (topicHint && topicHint.includes('faiz'))) {
    const initial = randInt(seed, 2, 5) * 100; // 200, 300, 400, 500
    const p1 = 20;
    const p2 = 10;
    const afterFirst = initial * (1 + p1 / 100);
    const finalVal = Math.round(afterFirst * (1 - p2 / 100));

    const qText = `Məhsulun ilkin qiyməti $${initial}\\text{ AZN}$ idi. Qiymət əvvəlcə $${p1}\\%$ artırıldı, daha sonra yeni qiymət $${p2}\\%$ endirildi. Məhsulun son qiymətini tapın.`;
    const correct = `${finalVal} AZN`;
    const wrongs = [
      `${initial * (1 + (p1 - p2) / 100)} AZN`, // common error: simply adding 20 - 10 = 10%
      `${finalVal + 12} AZN`,
      `${afterFirst} AZN`,
      `${finalVal - 8} AZN`
    ];

    const given = [
      `İlkin qiymət: $P_0 = ${initial}\\text{ AZN}$`,
      `I mərhələ artım: $p_1 = ${p1}\\%$`,
      `II mərhələ endirim: $p_2 = ${p2}\\%$`
    ];
    const target = `Son qiymət: $P_\\text{son} = ?$`;
    const formula = `P_1 = P_0 \\cdot \\left(1 + \\frac{p_1}{100}\\right), \\quad P_\\text{son} = P_1 \\cdot \\left(1 - \\frac{p_2}{100}\\right)`;
    const transformation = `P_\\text{son} = ${initial} \\cdot 1.${p1} \\cdot 0.${100 - p2}`;
    const steps = [
      `I mərhələdəki artım: $P_1 = ${initial} + \\frac{${p1}}{100} \\cdot ${initial} = ${initial} + ${initial * p1 / 100} = ${afterFirst}\\text{ AZN}$`,
      `II mərhələdə yeni qiymətdən $${p2}\\%$ endirim: $\\Delta P = \\frac{${p2}}{100} \\cdot ${afterFirst} = ${afterFirst * p2 / 100}\\text{ AZN}$`,
      `Son qiymət: $P_\\text{son} = ${afterFirst} - ${afterFirst * p2 / 100} = ${finalVal}\\text{ AZN}$`,
      `Qeyd: Ardıcıl faiz dəyişikliyində faizləri birbaşa toplamaq (${p1}% - ${p2}% = 10%) qətiyyən doğru deyil!`
    ];

    return assembleQuestion(
      'math',
      'Faiz və Məntiqi Hesablamalar',
      'easy',
      'calculation',
      qText,
      correct,
      wrongs,
      given,
      target,
      formula,
      transformation,
      steps,
      correct,
      seed
    );
  }

  // 7. Bərabərsizliklər və intervallar üsulu
  if (categoryIndex === 6 || (topicHint && topicHint.includes('bərabərsizlik'))) {
    const a = randInt(seed, 2, 4);
    const b = a + randInt(seed + 1, 4, 7);
    const intCount = b - a - 1;

    const qText = `$(x - ${a})(x - ${b}) < 0$ bərabərsizliyini ödəyən neçə tam ədəd vardır?`;
    const correct = `${intCount} sayda`;
    const wrongs = [
      `${intCount + 1} sayda`,
      `${b - a} sayda`,
      `${Math.max(1, intCount - 1)} sayda`,
      `${intCount + 2} sayda`
    ];

    const given = [
      `Bərabərsizlik: $(x - ${a})(x - ${b}) < 0$`,
      `Sıfırlar: $x_1 = ${a}$, $x_2 = ${b}$`
    ];
    const target = `Ödəyən tam həllərin sayı`;
    const formula = `(x - x_1)(x - x_2) < 0 \\implies x \\in (x_1; x_2)`;
    const transformation = `x \\in (${a}; ${b}) \\implies N = ${b} - ${a} - 1`;
    const steps = [
      `İntervallar üsuluna əsasən köklər ədəd oxuna qeyd edilir: $x = ${a}$ və $x = ${b}$.`,
      `İşarə bölgüsü: $(-\\infty; ${a}) \\to +$, $(${a}; ${b}) \\to -$, $(${b}; +\\infty) \\to +$.`,
      `Bərabərsizlik mənfi ($< 0$) aralığı tələb etdiyi üçün həll aralığı $(${a}; ${b})$-dir.`,
      `Aralığa daxil olan tam ədədlər: $${a + 1}, ${a + 2}, \\dots, ${b - 1}$.`,
      `Tam həllərin sayı: $${b} - ${a} - 1 = ${intCount}$ sayda.`
    ];

    return assembleQuestion(
      'math',
      'Bərabərsizliklər və İntervallar',
      'easy',
      'logic',
      qText,
      correct,
      wrongs,
      given,
      target,
      formula,
      transformation,
      steps,
      correct,
      seed
    );
  }

  // 8. Fəza fiqurları: Silindrin həcmi və səthi
  const R = randInt(seed, 3, 6);
  const H = randInt(seed + 1, 4, 8);
  const V_coeff = R * R * H;

  const qText = `Oturacağının radiusu $R = ${R}\\text{ sm}$ və hündürlüyü $H = ${H}\\text{ sm}$ olan silindrin həcmini hesablayın. (Cavabı $\\pi$ ilə ifadə edin)`;
  const correct = `$V = ${V_coeff}\\pi\\text{ sm}^3$`;
  const wrongs = [
    `$V = ${2 * R * H}\\pi\\text{ sm}^3$`, // Yan səth sahəsi ilə səhv salmaq
    `$V = ${V_coeff * 2}\\pi\\text{ sm}^3$`,
    `$V = ${Math.round(V_coeff / 3)}\\pi\\text{ sm}^3$`, // Konusun həcmi ilə səhv salmaq
    `$V = ${V_coeff - 12}\\pi\\text{ sm}^3$`
  ];

  const given = [
    `Silindrin oturacağının radiusu: $R = ${R}\\text{ sm}$`,
    `Silindrin hündürlüyü: $H = ${H}\\text{ sm}$`
  ];
  const target = `Silindrin həcmi $V$`;
  const formula = `V = S_\\text{ot} \\cdot H = \\pi R^2 H`;
  const transformation = `V = \\pi \\cdot (${R})^2 \\cdot ${H}`;
  const steps = [
    `Oturacağın sahəsini tapırıq: $S_\\text{ot} = \\pi R^2 = \\pi \\cdot ${R}^2 = ${R * R}\\pi\\text{ sm}^2$`,
    `Həcm düsturunu tətbiq edirik: $V = S_\\text{ot} \\cdot H = ${R * R}\\pi \\cdot ${H} = ${V_coeff}\\pi\\text{ sm}^3$`
  ];

  return assembleQuestion(
    'math',
    'Fəza fiqurları və Silindr',
    'easy',
    'calculation',
    qText,
    correct,
    wrongs,
    given,
    target,
    formula,
    transformation,
    steps,
    correct,
    seed
  );
}

// ============================================================================
// 17.2. FİZİKA DÜSTUR VƏ ÇEVRİLMƏ MÜHƏRRİKİ (PHYSICS ENGINE)
// ============================================================================

export function generatePhysicsStemQuestion(seed: number, topicHint?: string): StemGeneratedQuestion {
  const cat = Math.abs(seed) % 8;

  // 1. Om qanunu və Düstur Çevrilməsi (Dynamic Inversion: I = U/R <=> U = IR <=> R = U/I)
  if (cat === 0 || (topicHint && (topicHint.includes('om') || topicHint.includes('cərəyan') || topicHint.includes('müqavimət')))) {
    const mode = Math.abs(seed) % 3; // 0: find I, 1: find U, 2: find R
    const R = randInt(seed, 2, 8) * 5; // 10, 15, 20, 25, 30, 35, 40 Om
    const I = randInt(seed + 1, 2, 6); // 2 to 6 A
    const U = I * R;

    if (mode === 0) {
      // Find I
      const qText = `Müqaviməti $R = ${R}\\text{ Om}$ olan naqilin uclarındakı gərginlik $U = ${U}\\text{ V}$-dur. Naqildən axan cərəyan şiddətini ($I$) hesablayın.`;
      const correct = `$I = ${I}\\text{ A}$`;
      const wrongs = [
        `$I = ${I + 2}\\text{ A}$`,
        `$I = ${(U * R).toFixed(0)}\\text{ A}$`, // U * R mistake
        `$I = ${(R / U).toFixed(2)}\\text{ A}$`, // R / U inverted mistake
        `$I = ${Math.max(1, I - 1)}\\text{ A}$`
      ];

      const given = [`Gərginlik: $U = ${U}\\text{ V}$`, `Müqavimət: $R = ${R}\\text{ Om}$`];
      const target = `Cərəyan şiddəti: $I = ?$`;
      const formula = `I = \\frac{U}{R}`;
      const transformation = `I = \\frac{U}{R}`;
      const steps = [
        `Dövrə hissəsi üçün Om qanununu tətbiq edirik: $I = \\frac{U}{R}$`,
        `Kəmiyyətləri yerinə qoyuruq: $I = \\frac{${U}\\text{ V}}{${R}\\text{ Om}} = ${I}\\text{ A}$`
      ];
      return assembleQuestion('physics', 'Om qanunu', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    } else if (mode === 1) {
      // Find U
      const qText = `Müqaviməti $R = ${R}\\text{ Om}$ olan naqildən $I = ${I}\\text{ A}$ cərəyan axır. Naqilin uclarındakı gərginliyi ($U$) hesablayın.`;
      const correct = `$U = ${U}\\text{ V}$`;
      const wrongs = [
        `$U = ${(R / I).toFixed(1)}\\text{ V}$`,
        `$U = ${U + 20}\\text{ V}$`,
        `$U = ${(I / R).toFixed(2)}\\text{ V}$`,
        `$U = ${U - 15}\\text{ V}$`
      ];
      const given = [`Cərəyan şiddəti: $I = ${I}\\text{ A}$`, `Müqavimət: $R = ${R}\\text{ Om}$`];
      const target = `Gərginlik: $U = ?$`;
      const formula = `I = \\frac{U}{R}`;
      const transformation = `U = I \\cdot R`;
      const steps = [
        `Om qanunu düsturundan gərginliyi ($U$) təcrid edirik: $I = \\frac{U}{R} \\implies U = I \\cdot R$`,
        `Hesablayırıq: $U = ${I}\\text{ A} \\cdot ${R}\\text{ Om} = ${U}\\text{ V}$`
      ];
      return assembleQuestion('physics', 'Om qanunu və Düstur Çevrilməsi', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    } else {
      // Find R
      const qText = `Naqilin uclarındakı gərginlik $U = ${U}\\text{ V}$ olduqda ondan $I = ${I}\\text{ A}$ cərəyan keçir. Naqilin müqavimətini ($R$) tapın.`;
      const correct = `$R = ${R}\\text{ Om}$`;
      const wrongs = [
        `$R = ${U * I}\\text{ Om}$`,
        `$R = ${(I / U).toFixed(2)}\\text{ Om}$`,
        `$R = ${R + 10}\\text{ Om}$`,
        `$R = ${Math.max(5, R - 10)}\\text{ Om}$`
      ];
      const given = [`Gərginlik: $U = ${U}\\text{ V}$`, `Cərəyan şiddəti: $I = ${I}\\text{ A}$`];
      const target = `Müqavimət: $R = ?$`;
      const formula = `I = \\frac{U}{R}`;
      const transformation = `R = \\frac{U}{I}`;
      const steps = [
        `Om qanunundan müqaviməti ($R$) təcrid edirik: $I = \\frac{U}{R} \\implies R = \\frac{U}{I}$`,
        `Hesablayırıq: $R = \\frac{${U}\\text{ V}}{${I}\\text{ A}} = ${R}\\text{ Om}$`
      ];
      return assembleQuestion('physics', 'Om qanunu və Müqavimət', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    }
  }

  // 2. Rezistorların paralel və ardıcıl birləşdirilməsi
  if (cat === 1 || (topicHint && topicHint.includes('rezistor'))) {
    const isParallel = seed % 2 === 0;
    if (isParallel) {
      const R1 = 6;
      const R2 = 12;
      const R_eq = (R1 * R2) / (R1 + R2); // 4 Om
      const qText = `Müqavimətləri $R_1 = ${R1}\\text{ Om}$ və $R_2 = ${R2}\\text{ Om}$ olan iki rezistor paralel birləşdirilmişdir. Dövrənin ümumi ekvivalent müqavimətini ($R_\\text{üm}$) hesablayın.`;
      const correct = `$R_\\text{üm} = ${R_eq}\\text{ Om}$`;
      const wrongs = [
        `$R_\\text{üm} = ${R1 + R2}\\text{ Om}$`, // series sum mistake
        `$R_\\text{üm} = ${(R1 + R2) / 2}\\text{ Om}$`,
        `$R_\\text{üm} = ${R_eq + 2}\\text{ Om}$`,
        `$R_\\text{üm} = 2\\text{ Om}$`
      ];
      const given = [`$R_1 = ${R1}\\text{ Om}$`, `$R_2 = ${R2}\\text{ Om}$`, `Birləşmə növü: Paralel`];
      const target = `Ekvivalent müqavimət: $R_\\text{üm} = ?$`;
      const formula = `\\frac{1}{R_\\text{üm}} = \\frac{1}{R_1} + \\frac{1}{R_2} \\implies R_\\text{üm} = \\frac{R_1 R_2}{R_1 + R_2}`;
      const transformation = `R_\\text{üm} = \\frac{${R1} \\cdot ${R2}}{${R1} + ${R2}}`;
      const steps = [
        `İki rezistorun paralel birləşməsində ümumi müqavimət düsturu: $R_\\text{üm} = \\frac{R_1 \\cdot R_2}{R_1 + R_2}$`,
        `Hesablayırıq: $R_\\text{üm} = \\frac{${R1} \\cdot ${R2}}{${R1 + R2}} = \\frac{${R1 * R2}}{${R1 + R2}} = ${R_eq}\\text{ Om}$`
      ];
      return assembleQuestion('physics', 'Paralel birləşmə', 'medium', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    } else {
      const R1 = randInt(seed, 3, 8);
      const R2 = randInt(seed + 1, 4, 10);
      const R_eq = R1 + R2;
      const qText = `Müqavimətləri $R_1 = ${R1}\\text{ Om}$ və $R_2 = ${R2}\\text{ Om}$ olan iki rezistor ardıcıl birləşdirilmişdir. Ümumi müqaviməti tapın.`;
      const correct = `$R_\\text{üm} = ${R_eq}\\text{ Om}$`;
      const wrongs = [
        `$R_\\text{üm} = ${((R1 * R2) / (R1 + R2)).toFixed(1)}\\text{ Om}$`,
        `$R_\\text{üm} = ${R_eq + 3}\\text{ Om}$`,
        `$R_\\text{üm} = ${R2}\\text{ Om}$`,
        `$R_\\text{üm} = ${R_eq - 2}\\text{ Om}$`
      ];
      const given = [`$R_1 = ${R1}\\text{ Om}$`, `$R_2 = ${R2}\\text{ Om}$`, `Birləşmə növü: Ardıcıl`];
      const target = `Ümumi müqavimət $R_\\text{üm}$`;
      const formula = `R_\\text{üm} = R_1 + R_2`;
      const transformation = `R_\\text{üm} = ${R1} + ${R2}`;
      const steps = [
        `Ardıcıl birləşmədə müqavimətlər cəmlənir: $R_\\text{üm} = R_1 + R_2$`,
        `Hesablayırıq: $R_\\text{üm} = ${R1} + ${R2} = ${R_eq}\\text{ Om}$`
      ];
      return assembleQuestion('physics', 'Ardıcıl birləşmə', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    }
  }

  // 3. Nyutonun II qanunu və Təcil / Qüvvə / Kütlə çevrilməsi (F = ma <=> a = F/m <=> m = F/a)
  if (cat === 2 || (topicHint && (topicHint.includes('nyuton') || topicHint.includes('qüvvə')))) {
    const m = randInt(seed, 2, 6);
    const a = randInt(seed + 1, 2, 5);
    const F = m * a;

    const qText = `Kütləsi $m = ${m}\\text{ kq}$ olan cismə təsir edən əvəzləyici qüvvə $F = ${F}\\text{ N}$-dur. Cismin aldığı təcili ($a$) hesablayın.`;
    const correct = `$a = ${a}\\text{ m/san}^2$`;
    const wrongs = [
      `$a = ${a + 2}\\text{ m/san}^2$`,
      `$a = ${F * m}\\text{ m/san}^2$`,
      `$a = ${(m / F).toFixed(2)}\\text{ m/san}^2$`,
      `$a = ${Math.max(1, a - 1)}\\text{ m/san}^2$`
    ];
    const given = [`Cismin kütləsi: $m = ${m}\\text{ kq}$`, `Əvəzləyici qüvvə: $F = ${F}\\text{ N}$`];
    const target = `Təcil: $a = ?$`;
    const formula = `F = m \\cdot a`;
    const transformation = `a = \\frac{F}{m}`;
    const steps = [
      `Nyutonun II qanununa əsasən: $F = m \\cdot a$`,
      `Düsturdan təcili ($a$) təcrid edirik: $a = \\frac{F}{m}$`,
      `Ədədi qiymətləri qoyuruq: $a = \\frac{${F}\\text{ N}}{${m}\\text{ kq}} = ${a}\\text{ m/san}^2$`
    ];
    return assembleQuestion('physics', 'Nyutonun II qanunu', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
  }

  // 4. Kinematika: Bərabərtəcilli hərəkətdə gedilən yol (s = v0*t + at^2/2) və ya sürət düsturu
  if (cat === 3 || (topicHint && (topicHint.includes('kinematika') || topicHint.includes('hərəkət') || topicHint.includes('sürət')))) {
    const a = 2;
    const t = randInt(seed, 3, 6);
    const v0 = 0; // sükunət vəziyyətindən
    const s = Math.round(v0 * t + 0.5 * a * t * t);
    const v_son = a * t;

    const qText = `Sükunət vəziyyətindən ($v_0 = 0$) hərəkətə başlayan avtomobil $a = ${a}\\text{ m/san}^2$ sabit təcillə $t = ${t}\\text{ san}$ hərəkət edir. Avtomobilin getdiyi yolu ($s$) və son sürətini ($v$) tapın.`;
    const correct = `$s = ${s}\\text{ m}, \\; v = ${v_son}\\text{ m/san}$`;
    const wrongs = [
      `$s = ${a * t * t}\\text{ m}, \\; v = ${v_son}\\text{ m/san}$`, // forgot 1/2 factor
      `$s = ${s + 5}\\text{ m}, \\; v = ${v_son + 2}\\text{ m/san}$`,
      `$s = ${s}\\text{ m}, \\; v = ${a * t * 2}\\text{ m/san}$`,
      `$s = ${s - 4}\\text{ m}, \\; v = ${v_son - 2}\\text{ m/san}$`
    ];
    const given = [
      `Başlanğıc sürət: $v_0 = 0\\text{ m/san}$`,
      `Təcil: $a = ${a}\\text{ m/san}^2$`,
      `Zaman: $t = ${t}\\text{ san}$`
    ];
    const target = `Gedilən yol $s$ və son sürət $v$`;
    const formula = `v = v_0 + at, \\quad s = v_0 t + \\frac{at^2}{2}`;
    const transformation = `v = ${a} \\cdot ${t}, \\quad s = \\frac{${a} \\cdot (${t})^2}{2}`;
    const steps = [
      `Son sürətin tapılması: $v = at = ${a} \\cdot ${t} = ${v_son}\\text{ m/san}$`,
      `Gedilən yolun tapılması: $s = \\frac{at^2}{2} = \\frac{${a} \\cdot ${t * t}}{2} = ${s}\\text{ m}$`
    ];
    return assembleQuestion('physics', 'Kinematika və Bərabərtəcilli hərəkət', 'medium', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
  }

  // 5. Hidrostatik təzyiq və Arximed qüvvəsi (p = rho * g * h, F_A = rho * g * V)
  if (cat === 4 || (topicHint && (topicHint.includes('təzyiq') || topicHint.includes('arximed') || topicHint.includes('sıxlıq')))) {
    const h = randInt(seed, 2, 8); // m
    const rho = 1000; // suyun sıxlığı kq/m^3
    const g = 10;
    const p = (rho * g * h) / 1000; // kPa

    const qText = `Dərinliyi $h = ${h}\\text{ m}$ olan su hovuzunun dibindəki hidrostatik təzyiqi hesablayın. (Suyun sıxlığı $\\rho = 1000\\text{ kq/m}^3$, $g = 10\\text{ m/san}^2$)`;
    const correct = `$p = ${p}\\text{ kPa}$`;
    const wrongs = [
      `$p = ${p * 10}\\text{ kPa}$`,
      `$p = ${(p / 2).toFixed(1)}\\text{ kPa}$`,
      `$p = ${p + 20}\\text{ kPa}$`,
      `$p = ${Math.max(10, p - 15)}\\text{ kPa}$`
    ];
    const given = [
      `Dərinlik: $h = ${h}\\text{ m}$`,
      `Mayenin sıxlığı: $\\rho = 1000\\text{ kq/m}^3$`,
      `Sərbəstdüşmə təcili: $g = 10\\text{ N/kq}$`
    ];
    const target = `Hidrostatik təzyiq: $p = ?$`;
    const formula = `p = \\rho g h`;
    const transformation = `p = 1000 \\cdot 10 \\cdot ${h}`;
    const steps = [
      `Maye sütununun yaratdığı hidrostatik təzyiq düsturu: $p = \\rho g h$`,
      `Hesablayırıq: $p = 1000\\text{ kq/m}^3 \\cdot 10\\text{ m/san}^2 \\cdot ${h}\\text{ m} = ${p * 1000}\\text{ Pa}$`,
      `KiloPaskala (kPa) çeviririk: $p = \\frac{${p * 1000}}{1000} = ${p}\\text{ kPa}$`
    ];
    return assembleQuestion('physics', 'Hidrostatik təzyiq', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
  }

  // 6. Kinetik və Potensial Enerji (E_k = m*v^2 / 2, E_p = m*g*h)
  if (cat === 5 || (topicHint && (topicHint.includes('enerji') || topicHint.includes('iş') || topicHint.includes('güc')))) {
    const m = randInt(seed, 2, 5);
    const v = randInt(seed + 1, 4, 10);
    const Ek = Math.round(0.5 * m * v * v);

    const qText = `Kütləsi $m = ${m}\\text{ kq}$ olan cisim $v = ${v}\\text{ m/san}$ sürətlə hərəkət edir. Cismin kinetik enerjisini ($E_k$) hesablayın.`;
    const correct = `$E_k = ${Ek}\\text{ C}$`;
    const wrongs = [
      `$E_k = ${m * v * v}\\text{ C}$`, // forgot factor 1/2
      `$E_k = ${m * v}\\text{ C}$`, // momentum instead of energy
      `$E_k = ${Ek + 25}\\text{ C}$`,
      `$E_k = ${Math.max(10, Ek - 20)}\\text{ C}$`
    ];
    const given = [`Kütlə: $m = ${m}\\text{ kq}$`, `Sürət: $v = ${v}\\text{ m/san}$`];
    const target = `Kinetik enerji: $E_k = ?$`;
    const formula = `E_k = \\frac{m v^2}{2}`;
    const transformation = `E_k = \\frac{${m} \\cdot (${v})^2}{2}`;
    const steps = [
      `Kinetik enerji düsturunu yazırıq: $E_k = \\frac{m v^2}{2}$`,
      `Kəmiyyətləri yerinə qoyuruq: $E_k = \\frac{${m} \\cdot ${v * v}}{2} = \\frac{${m * v * v}}{2} = ${Ek}\\text{ C}$`
    ];
    return assembleQuestion('physics', 'Kinetik enerji', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
  }

  // 7. İstilik hadisələri: Q = c*m*dt
  if (cat === 6 || (topicHint && (topicHint.includes('istilik') || topicHint.includes('qızdırma')))) {
    const m = randInt(seed, 1, 4);
    const dt = randInt(seed + 1, 2, 5) * 10; // 20, 30, 40, 50 °C
    const c = 4200; // C/(kq*°C) su üçün
    const Q_kJ = (c * m * dt) / 1000;

    const qText = `Kütləsi $m = ${m}\\text{ kq}$ olan suyu $${dt}^\\circ\\text{C}$ qızdırmaq üçün neçə $\\text{kC}$ istilik miqdarı tələb olunur? (Suyun xüsusi istilik tutumu $c = 4200\\text{ C/(kq}\\cdot^\\circ\\text{C)}$)`;
    const correct = `$Q = ${Q_kJ}\\text{ kC}$`;
    const wrongs = [
      `$Q = ${Q_kJ * 2}\\text{ kC}$`,
      `$Q = ${(Q_kJ / 2).toFixed(1)}\\text{ kC}$`,
      `$Q = ${Q_kJ + 42}\\text{ kC}$`,
      `$Q = ${Math.max(20, Q_kJ - 40)}\\text{ kC}$`
    ];
    const given = [
      `Suyun kütləsi: $m = ${m}\\text{ kq}$`,
      `Temperatur dəyişməsi: $\\Delta t = ${dt}^\\circ\\text{C}$`,
      `Xüsusi istilik tutumu: $c = 4200\\text{ C/(kq}\\cdot^\\circ\\text{C)}$`
    ];
    const target = `İstilik miqdarı: $Q = ?$`;
    const formula = `Q = c \\cdot m \\cdot \\Delta t`;
    const transformation = `Q = 4200 \\cdot ${m} \\cdot ${dt}`;
    const steps = [
      `Qızma zamanı udulan istilik miqdarı düsturu: $Q = c m \\Delta t$`,
      `Hesablayırıq: $Q = 4200 \\cdot ${m} \\cdot ${dt} = ${Q_kJ * 1000}\\text{ C}$`,
      `KiloCoul-a (kC) çeviririk: $Q = \\frac{${Q_kJ * 1000}}{1000} = ${Q_kJ}\\text{ kC}$`
    ];
    return assembleQuestion('physics', 'İstilik hadisələri', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
  }

  // 8. Dalğalar və Linza optikası (v = lambda * nu, D = 1/F)
  const F_cm = randInt(seed, 2, 5) * 10; // 20, 30, 40, 50 sm
  const F_m = F_cm / 100;
  const D = 1 / F_m; // dptr

  const qText = `Fokus məsafəsi $F = ${F_cm}\\text{ sm}$ olan qabarıq (toplayıcı) nazik linzanın optik qüvvəsini ($D$) hesablayın.`;
  const correct = `$D = ${D.toFixed(1)}\\text{ dptr}$`;
  const wrongs = [
    `$D = ${(1 / F_cm).toFixed(2)}\\text{ dptr}$`, // forgot cm to m conversion
    `$D = ${(D + 2).toFixed(1)}\\text{ dptr}$`,
    `$D = ${(D / 2).toFixed(1)}\\text{ dptr}$`,
    `$D = ${(D - 1.5).toFixed(1)}\\text{ dptr}$`
  ];
  const given = [`Fokus məsafəsi: $F = ${F_cm}\\text{ sm} = ${F_m}\\text{ m}$`];
  const target = `Optik qüvvə: $D = ?$`;
  const formula = `D = \\frac{1}{F}`;
  const transformation = `D = \\frac{1}{${F_m}\\text{ m}}`;
  const steps = [
    `SI sisteminə uyğun olaraq fokus məsafəsini metrə çeviririk: $F = ${F_cm}\\text{ sm} = ${F_m}\\text{ m}$`,
    `Linzanın optik qüvvə düsturunu tətbiq edirik: $D = \\frac{1}{F}$`,
    `Hesablayırıq: $D = \\frac{1}{${F_m}} = ${D.toFixed(1)}\\text{ dptr}$ (dioptriya)`
  ];
  return assembleQuestion('physics', 'Həndəsi optika və Linza', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
}

// ============================================================================
// 17.3. KİMYA TƏNLİKLƏR, HESABLAMA VƏ MƏHLULLAR MÜHƏRRİKİ (CHEMISTRY ENGINE)
// ============================================================================

export function generateChemistryStemQuestion(seed: number, topicHint?: string): StemGeneratedQuestion {
  const cat = Math.abs(seed) % 6;

  // 1. Qazların normal şəraitdə həcmi və Avoqadro qanunu (V = n * 22.4 l)
  if (cat === 0 || (topicHint && (topicHint.includes('mol') || topicHint.includes('qaz') || topicHint.includes('avoqadro')))) {
    const moles = [0.5, 1.5, 2, 2.5, 3, 4][randInt(seed, 0, 5)];
    const V = +(moles * 22.4).toFixed(1);
    const gasNames = ['Oksigen ($O_2$)', 'Karbon qazı ($CO_2$)', 'Metan ($CH_4$)', 'Azot ($N_2$)'];
    const gas = gasNames[randInt(seed, 0, gasNames.length - 1)];

    const qText = `Normal şəraitdə (n.ş.) $${moles}\\text{ mol}$ ${gas} qazı neçə litr həcm tutur? ($V_m = 22.4\\text{ l/mol}$)`;
    const correct = `$${V}\\text{ litr}$`;
    const wrongs = [
      `$${(V + 11.2).toFixed(1)}\\text{ litr}$`,
      `$${(V / 2).toFixed(1)}\\text{ litr}$`,
      `$22.4\\text{ litr}$`,
      `$${(V - 5.6).toFixed(1)}\\text{ litr}$`
    ];
    const given = [
      `Qaz: ${gas}`,
      `Maddə miqdarı: $n = ${moles}\\text{ mol}$`,
      `Molyar həcm: $V_m = 22.4\\text{ l/mol}$`
    ];
    const target = `Qazın həcmi $V$`;
    const formula = `V = n \\cdot V_m`;
    const transformation = `V = ${moles} \\cdot 22.4`;
    const steps = [
      `Avoqadro qanununun nəticəsinə görə normal şəraitdə $1\\text{ mol}$ istənilən qaz $22.4\\text{ l}$ həcm tutur.`,
      `Həcm düsturunu tətbiq edirik: $V = n \\cdot V_m$`,
      `Hesablayırıq: $V = ${moles}\\text{ mol} \\cdot 22.4\\text{ l/mol} = ${V}\\text{ litr}$`
    ];
    return assembleQuestion('chemistry', 'Avoqadro qanunu və Qazlar', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
  }

  // 2. Məhlullar: Həll olan maddənin kütlə payı (w%)
  if (cat === 1 || (topicHint && (topicHint.includes('məhlul') || topicHint.includes('qatılıq') || topicHint.includes('kütlə payı')))) {
    const saltMass = randInt(seed, 2, 6) * 10; // 20, 30, 40, 50, 60 q
    const waterMass = randInt(seed + 1, 3, 6) * 50; // 150, 200, 250, 300 q
    const totalSolution = saltMass + waterMass;
    const omega = +((saltMass / totalSolution) * 100).toFixed(1);

    const qText = `$${waterMass}\\text{ q}$ suda $${saltMass}\\text{ q}$ xörək duzu ($NaCl$) həll edildi. Alınan məhlulda duzun kütlə payını ($\\omega$) faizlə hesablayın.`;
    const correct = `$\\omega = ${omega}\\%$`;
    const wrongs = [
      `$\\omega = ${+((saltMass / waterMass) * 100).toFixed(1)}\\%$`, // forgot to add salt to water
      `$\\omega = ${(omega + 5).toFixed(1)}\\%$`,
      `$\\omega = ${(omega / 2).toFixed(1)}\\%$`,
      `$\\omega = ${Math.max(5, +(omega - 4).toFixed(1))}\\%$`
    ];
    const given = [
      `Həll olan maddənin (duzun) kütləsi: $m_h = ${saltMass}\\text{ q}$`,
      `Həlledicinin (suyun) kütləsi: $m_\\text{su} = ${waterMass}\\text{ q}$`
    ];
    const target = `Kütlə payı: $\\omega = ?$`;
    const formula = `\\omega = \\frac{m_h}{m_\\text{məhlul}} \\cdot 100\\% = \\frac{m_h}{m_h + m_\\text{su}} \\cdot 100\\%`;
    const transformation = `\\omega = \\frac{${saltMass}}{${saltMass} + ${waterMass}} \\cdot 100\\%`;
    const steps = [
      `Məhlulun ümumi kütləsini tapırıq: $m_\\text{məhlul} = m_h + m_\\text{su} = ${saltMass} + ${waterMass} = ${totalSolution}\\text{ q}$`,
      `Kütlə payı düsturunu tətbiq edirik: $\\omega = \\frac{m_h}{m_\\text{məhlul}} \\cdot 100\\%$`,
      `Hesablayırıq: $\\omega = \\frac{${saltMass}}{${totalSolution}} \\cdot 100\\% \\approx ${omega}\\%$`
    ];
    return assembleQuestion('chemistry', 'Məhlullar və Qatılıq', 'easy', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
  }

  // 3. Kimyəvi tənlik üzrə stexiometriya: CaCO3 parçalanması və ya Zn + HCl
  if (cat === 2 || (topicHint && (topicHint.includes('stexiometriya') || topicHint.includes('reaksiya') || topicHint.includes('parçalanma')))) {
    const isCaCO3 = seed % 2 === 0;
    if (isCaCO3) {
      const mult = randInt(seed, 1, 3);
      const mCaCO3 = 100 * mult;
      const mCaO = 56 * mult;
      const VCO2 = +(22.4 * mult).toFixed(1);

      const qText = `$${mCaCO3}\\text{ q}$ əhəngdaşının ($CaCO_3$) tam parçalanmasından n.ş.-də neçə litr karbon qazı ($CO_2$) ayrılar? ($M_r(CaCO_3) = 100\\text{ q/mol}$, $V_m = 22.4\\text{ l/mol}$)`;
      const correct = `$${VCO2}\\text{ litr}$`;
      const wrongs = [
        `$${(VCO2 * 2).toFixed(1)}\\text{ litr}$`,
        `$${(VCO2 / 2).toFixed(1)}\\text{ litr}$`,
        `$${mCaO}\\text{ litr}$`, // mass of CaO confusion
        `$${(VCO2 + 11.2).toFixed(1)}\\text{ litr}$`
      ];
      const given = [
        `Reaksiya: $CaCO_3 \\xrightarrow{t} CaO + CO_2 \\uparrow$`,
        `Reaksiyaya girən $CaCO_3$ kütləsi: $m = ${mCaCO3}\\text{ q}$`,
        `$M_r(CaCO_3) = 100\\text{ q/mol}$`,
        `$V_m = 22.4\\text{ l/mol}$`
      ];
      const target = `Ayrılan $CO_2$ qazının həcmi $V(CO_2)$`;
      const formula = `n = \\frac{m}{M}, \\quad V = n \\cdot V_m`;
      const transformation = `V(CO_2) = \\frac{${mCaCO3}\\text{ q}}{100\\text{ q/mol}} \\cdot 22.4\\text{ l/mol}`;
      const steps = [
        `Reaksiyanın bərabərliyi: $1\\text{ mol } CaCO_3 (100\\text{ q}) \\to 1\\text{ mol } CaO + 1\\text{ mol } CO_2 (22.4\\text{ l})$`,
        `$CaCO_3$-ün maddə miqdarını tapırıq: $n = \\frac{m}{M} = \\frac{${mCaCO3}}{100} = ${mult}\\text{ mol}$`,
        `Tənliyə görə $1\\text{ mol } CaCO_3$-dən $1\\text{ mol } CO_2$ ayrılır: $n(CO_2) = ${mult}\\text{ mol}$`,
        `$CO_2$-nin həcmini hesablayırıq: $V = ${mult} \\cdot 22.4 = ${VCO2}\\text{ litr}$`
      ];
      return assembleQuestion('chemistry', 'Kimyəvi Tənliklər və Stexiometriya', 'medium', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    } else {
      const mult = randInt(seed, 1, 3);
      const mZn = 65 * mult;
      const VH2 = +(22.4 * mult).toFixed(1);

      const qText = `$${mZn}\\text{ q}$ sink ($Zn$) xlorid turşusu ilə tam reaksiyaya girdikdə n.ş.-də neçə litr hidrogen qazı ($H_2$) ayrılar? ($M_r(Zn) = 65\\text{ q/mol}$, $V_m = 22.4\\text{ l/mol}$)`;
      const correct = `$${VH2}\\text{ litr}$`;
      const wrongs = [
        `$${(VH2 * 2).toFixed(1)}\\text{ litr}$`,
        `$${(VH2 / 2).toFixed(1)}\\text{ litr}$`,
        `$44.8\\text{ litr}$`,
        `$${(VH2 + 5.6).toFixed(1)}\\text{ litr}$`
      ];
      const given = [
        `Reaksiya: $Zn + 2HCl \\to ZnCl_2 + H_2 \\uparrow$`,
        `Sinkin kütləsi: $m(Zn) = ${mZn}\\text{ q}$`,
        `$M_r(Zn) = 65\\text{ q/mol}$`,
        `$V_m = 22.4\\text{ l/mol}$`
      ];
      const target = `Ayrılan $H_2$ qazının həcmi $V(H_2)$`;
      const formula = `Zn + 2HCl \\to ZnCl_2 + H_2 \\uparrow`;
      const transformation = `V(H_2) = \\frac{${mZn}}{65} \\cdot 22.4`;
      const steps = [
        `Reaksiyaya əsasən $1\\text{ mol } Zn (65\\text{ q}) \\to 1\\text{ mol } H_2 (22.4\\text{ l})$ ayrılır.`,
        `$Zn$-in mol miqdarı: $n = \\frac{${mZn}}{65} = ${mult}\\text{ mol}$`,
        `Ayrılan $H_2$ qazının həcmi: $V = ${mult} \\cdot 22.4 = ${VH2}\\text{ litr}$`
      ];
      return assembleQuestion('chemistry', 'Kimyəvi Tənliklər və Qaz Çıxımı', 'medium', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    }
  }

  // 4. Karbohidrogenlərin yanması və Əmsallaşdırma
  if (cat === 3 || (topicHint && (topicHint.includes('yanma') || topicHint.includes('əmsal') || topicHint.includes('karbohidrogen')))) {
    const rxnType = seed % 3;
    if (rxnType === 0) {
      // Methane combustion
      const qText = `Metanın yanma reaksiyasını tərtib edin və tənlikdəki bütün stexiometrik əmsalların cəmini tapın:\n$$CH_4 + O_2 \\to CO_2 + H_2O$$`;
      const correct = `6`;
      const wrongs = [`5`, `7`, `8`, `4`];
      const given = [`Yanma reaksiyası: $CH_4 + O_2 \\to CO_2 + H_2O$`];
      const target = `Əmsalların cəmi: $\\sum = ?$`;
      const formula = `1 CH_4 + 2 O_2 \\to 1 CO_2 + 2 H_2O`;
      const transformation = `1 + 2 + 1 + 2 = 6`;
      const steps = [
        `Karbon atomlarını bərabərləşdiririk: Sol tərəfdə $1\\text{ C}$, sağ tərəfdə $1\\text{ C}$ (əmsal $1$).`,
        `Hidrogen atomlarını bərabərləşdiririk: Sol tərəfdə $4\\text{ H}$, sağ tərəfdə $H_2O$-nun qarşısına $2$ yazılır ($2 \\times 2 = 4\\text{ H}$).`,
        `Oksigen atomlarını bərabərləşdiririk: Sağ tərəfdə $CO_2$-də $2\\text{ O}$, $2H_2O$-da $2\\text{ O}$, cəmi $4\\text{ O}$. Sol tərəfdə $O_2$-nin qarşısına $2$ yazılır.`,
        `Tam bərabərləşmiş tənlik: $1CH_4 + 2O_2 \\to 1CO_2 + 2H_2O$`,
        `Əmsalların cəmi: $1 + 2 + 1 + 2 = 6$.`
      ];
      return assembleQuestion('chemistry', 'Tənliklərin Əmsallaşdırılması', 'easy', 'logic', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    } else if (rxnType === 1) {
      // Ethane combustion
      const qText = `Etanın ($C_2H_6$) yanma tənliyində stexiometrik əmsalların cəmini müəyyən edin:\n$$C_2H_6 + O_2 \\to CO_2 + H_2O$$`;
      const correct = `19`;
      const wrongs = [`15`, `17`, `21`, `18`];
      const given = [`Reaksiya: $C_2H_6 + O_2 \\to CO_2 + H_2O$`];
      const target = `Əmsalların cəmi`;
      const formula = `2 C_2H_6 + 7 O_2 \\to 4 CO_2 + 6 H_2O`;
      const transformation = `2 + 7 + 4 + 6 = 19`;
      const steps = [
        `Tam bərabərləşdirilmiş tənlik: $2C_2H_6 + 7O_2 \\to 4CO_2 + 6H_2O$`,
        `Sol tərəf: $4\\text{ C}$, $12\\text{ H}$, $14\\text{ O}$.`,
        `Sağ tərəf: $4\\text{ C}$, $12\\text{ H}$, $4 \\times 2 + 6 = 14\\text{ O}$. Atomlar bərabərdir.`,
        `Əmsalların cəmi: $2 + 7 + 4 + 6 = 19$.`
      ];
      return assembleQuestion('chemistry', 'Etanın yanması və Əmsallaşdırma', 'medium', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    } else {
      // Propane combustion
      const qText = `Propanın ($C_3H_8$) yanma reaksiyasında $1\\text{ mol } C_3H_8$ tam yandıqda neçə mol oksigen ($O_2$) sərf olunar?\n$$C_3H_8 + O_2 \\to CO_2 + H_2O$$`;
      const correct = `$5\\text{ mol } O_2$`;
      const wrongs = [`$3\\text{ mol } O_2$`, `$4\\text{ mol } O_2$`, `$6\\text{ mol } O_2$`, `$10\\text{ mol } O_2$`];
      const given = [`Reaksiya: $C_3H_8 + O_2 \\to CO_2 + H_2O$`];
      const target = `Sərf olunan $O_2$ mol miqdarı`;
      const formula = `1 C_3H_8 + 5 O_2 \\to 3 CO_2 + 4 H_2O`;
      const transformation = `n(O_2) = 5 \\cdot n(C_3H_8)`;
      const steps = [
        `Tənliyi əmsallaşdırırıq: $C_3H_8 + 5O_2 \\to 3CO_2 + 4H_2O$`,
        `Sağ tərəfdəki oksigen atomları: $3 \\times 2 + 4 \\times 1 = 10\\text{ O}$ atomu.`,
        `Sol tərəfdəki $O_2$ əmsalı: $10 / 2 = 5$.`,
        `Deməli, $1\\text{ mol } C_3H_8$ tam yanması üçün $5\\text{ mol } O_2$ tələb olunur.`
      ];
      return assembleQuestion('chemistry', 'Karbohidrogenlərin yanması', 'medium', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
    }
  }

  // 5. Məhlulların qarışdırılması qaydası (w1*m1 + w2*m2 = w3*(m1+m2))
  if (cat === 4 || (topicHint && (topicHint.includes('qarışdır') || topicHint.includes('durulaşdırma')))) {
    const m1 = 100;
    const w1 = 10;
    const m2 = 200;
    const w2 = 25;
    const mTotal = m1 + m2; // 300
    const wTotal = +((m1 * w1 + m2 * w2) / mTotal).toFixed(1); // 20%

    const qText = `$${m1}\\text{ q } ${w1}\\%$-li duz məhlulu ilə $${m2}\\text{ q } ${w2}\\%$-li eyni maddənin məhlulu qarışdırıldı. Alınan yeni məhlulun qatılığını ($\\omega_\\text{son}$) hesablayın.`;
    const correct = `$\\omega_\\text{son} = ${wTotal}\\%$`;
    const wrongs = [
      `$\\omega_\\text{son} = ${((w1 + w2) / 2).toFixed(1)}\\%$`, // common mistake: arithmetic average (10+25)/2 = 17.5%
      `$\\omega_\\text{son} = ${(wTotal + 3).toFixed(1)}\\%$`,
      `$\\omega_\\text{son} = ${(wTotal - 4).toFixed(1)}\\%$`,
      `$\\omega_\\text{son} = ${w2}\\%$`
    ];
    const given = [
      `I məhlul: $m_1 = ${m1}\\text{ q}$, $\\omega_1 = ${w1}\\%$`,
      `II məhlul: $m_2 = ${m2}\\text{ q}$, $\\omega_2 = ${w2}\\%$`
    ];
    const target = `Qarışıq məhlulun qatılığı $\\omega_\\text{son}$`;
    const formula = `\\omega_1 m_1 + \\omega_2 m_2 = \\omega_\\text{son} (m_1 + m_2) \\implies \\omega_\\text{son} = \\frac{\\omega_1 m_1 + \\omega_2 m_2}{m_1 + m_2}`;
    const transformation = `\\omega_\\text{son} = \\frac{${w1} \\cdot ${m1} + ${w2} \\cdot ${m2}}{${m1} + ${m2}}`;
    const steps = [
      `I məhluldakı xalis maddə: $m_{h1} = \\frac{${w1}}{100} \\cdot ${m1} = ${m1 * w1 / 100}\\text{ q}$`,
      `II məhluldakı xalis maddə: $m_{h2} = \\frac{${w2}}{100} \\cdot ${m2} = ${m2 * w2 / 100}\\text{ q}$`,
      `Qarışıqdakı cəmi xalis maddə: $m_h = ${m1 * w1 / 100} + ${m2 * w2 / 100} = ${(m1 * w1 + m2 * w2) / 100}\\text{ q}$`,
      `Məhlulun ümumi kütləsi: $m_\\text{üm} = ${m1} + ${m2} = ${mTotal}\\text{ q}$`,
      `Yeni qatılıq: $\\omega_\\text{son} = \\frac{${(m1 * w1 + m2 * w2) / 100}}{${mTotal}} \\cdot 100\\% = ${wTotal}\\%$`
    ];
    return assembleQuestion('chemistry', 'Məhlulların Qarışdırılması', 'medium', 'calculation', qText, correct, wrongs, given, target, formula, transformation, steps, correct, seed);
  }

  // 6. Oksidləşmə dərəcəsinin tapılması
  const cmpList = [
    { formula: 'H_2SO_4', element: 'Kükürdün ($S$)', correct: '+6', wrongs: ['+4', '+2', '-2', '0'], calc: '2(+1) + x + 4(-2) = 0 \\implies x = +6' },
    { formula: 'HNO_3', element: 'Azotun ($N$)', correct: '+5', wrongs: ['+3', '+4', '-3', '+1'], calc: '1(+1) + x + 3(-2) = 0 \\implies x = +5' },
    { formula: 'KMnO_4', element: 'Manqanın ($Mn$)', correct: '+7', wrongs: ['+6', '+4', '+2', '-1'], calc: '1(+1) + x + 4(-2) = 0 \\implies x = +7' },
    { formula: 'K_2Cr_2O_7', element: 'Xromun ($Cr$)', correct: '+6', wrongs: ['+3', '+7', '+4', '+2'], calc: '2(+1) + 2x + 7(-2) = 0 \\implies 2x = 12 \\implies x = +6' }
  ];
  const cmp = cmpList[randInt(seed, 0, cmpList.length - 1)];

  const qText = `$${cmp.formula}$ birləşməsində ${cmp.element} oksidləşmə dərəcəsini müəyyən edin.`;
  const given = [`Birləşmə: $${cmp.formula}$`, `Neytral molekulda oksidləşmə dərəcələrinin cəmi $0$-a bərabərdir.`];
  const target = `${cmp.element} oksidləşmə dərəcəsi`;
  const formula = `\\sum \\text{O.D.} = 0`;
  const transformation = cmp.calc;
  const steps = [
    `Birləşmədə sabit oksidləşmə dərəcəsi göstərən elementlər: hidrogen $+1$, qələvi metallar $+1$, oksigen isə əksər hallarda $-2$.`,
    `Tənliyi qururuq: $${cmp.calc}$`,
    `Deməli, elementin oksidləşmə dərəcəsi: **${cmp.correct}**`
  ];
  return assembleQuestion('chemistry', 'Oksidləşmə dərəcəsi', 'medium', 'calculation', qText, cmp.correct, cmp.wrongs, given, target, formula, transformation, steps, cmp.correct, seed);
}

// ============================================================================
// ƏSAS STEM ÇAĞIRIŞ FUNKSİYASI (DISPATCHER)
// ============================================================================

export function generateStemQuestion(
  subject: string,
  topic: string,
  index: number,
  difficulty: 'easy' | 'medium' | 'hard' = 'medium',
  grade?: string
): StemGeneratedQuestion {
  const sLower = subject.toLowerCase();
  const seed = index * 17 + 23;

  if (sLower.includes('fizik')) {
    return generatePhysicsStemQuestion(seed, topic.toLowerCase());
  } else if (sLower.includes('kimya')) {
    return generateChemistryStemQuestion(seed, topic.toLowerCase());
  } else {
    // Default to Math (Riyaziyyat, Cəbr, Həndəsə) with strict grade & topic awareness
    return generateMathStemQuestion(seed, topic.toLowerCase(), grade);
  }
}
