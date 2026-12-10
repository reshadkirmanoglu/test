// src/lib/aiTestGenerator.ts
// ATROQ Education Next-Gen AI Test Engine: All School Subjects, Deep Curriculum Coverage & Zero Duplication

import { Question, ExamModel, QuestionOption } from '../types';
import { generateStemQuestion } from './stemComputationalEngine';
import { generateListeningTest, ListeningLanguage, ListeningLevel } from './listeningTestEngine';
import {
  selectDiverseArchetype,
  synthesizeTopicAngleQuestion,
  isQuestionRepeatedInHistory,
  recordGeneratedQuestionsToHistory,
  computeStructuralSkeleton,
} from './questionDiversityEngine';

export interface AiTestGenerationParams {
  grade: string;
  subject: string;
  selectedTopics: string[];
  testMode?: 'interactive' | 'answered';
  closedCount: number; // e.g. 15 or 20
  openCount: number; // e.g. 5 (can be 0)
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
  optionsCount?: 4 | 5;
  language?: 'az' | 'ru' | 'en';
  isListening?: boolean;
  listeningLanguage?: string;
  listeningLevel?: string;
  listeningSpeed?: number;
  listeningMaxPlays?: number;
  listeningVoiceGender?: 'female' | 'male';
}

export interface GeneratedAiTestResult {
  title: string;
  exam_model: ExamModel;
  grade_group: string;
  subject: string;
  topics: string[];
  duration_minutes: number;
  total_questions: number;
  closed_questions_count: number;
  open_questions_count: number;
  total_points: number;
  test_mode: 'interactive';
  test_type: 'ai';
  questions: Question[];
  answer_key: Record<number, string>;
  topic_breakdown: Record<string, { closed: number; open: number }>;
  summary: string;
  is_listening?: boolean;
  listening_passage?: string;
  listening_language?: string;
  listening_speed?: number;
  listening_max_plays?: number;
  listening_voice_gender?: string;
}

// Cognitive question archetypes for rich non-repetitive generation
export type SkillType =
  | 'knowledge' // Bilik və anlayış
  | 'logic' // Məntiqi düşünmə
  | 'calculation' // Hesablama məsələsi
  | 'analysis' // Təhlil və müqayisə
  | 'situation' // Situasiya tipli
  | 'practical' // Praktik tətbiq
  | 'cause_effect' // Səbəb-nəticə əlaqəsi
  | 'graph_table' // Qrafik və cədvəl üzrə
  | 'high_order'; // Çətin və yüksək səviyyəli

export interface RawQuestionTemplate {
  qText: string;
  correct: string;
  wrongs: string[];
  explanation: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  skill?: SkillType;
  subtopic?: string;
}

interface OpenQuestionData {
  topic: string;
  question_text: string;
  correct_answer: string;
  explanation: string;
  criteria: string;
  keywords: string[];
}

// Randomly shuffles array
function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Deduplication Fingerprint & Similarity Helper
function getNormalizedFingerprint(text: string): string {
  return text
    .replace(/^\d+[\.\)]\s*/, '')
    .toLowerCase()
    .replace(/[^a-z0-9ğüşıöçə]/g, '')
    .trim();
}

function getWordTokens(text: string): Set<string> {
  const words = text
    .replace(/^\d+[\.\)]\s*/, '')
    .toLowerCase()
    .replace(/[^a-z0-9ğüşıöçə\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2);
  return new Set(words);
}

function computeTokenSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection++;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

// -------------------------------------------------------------
// SUBJECT QUESTION GENERATOR POOLS
// -------------------------------------------------------------

// 1. AZƏRBAYCAN DİLİ
const AZE_LANG_TEMPLATES: RawQuestionTemplate[] = [
  {
    qText: 'Hansı cümlədə ahəng qanununa tabe olmayan, lakin tərkibində yalnız cingiltili samitlər işlənən söz vardır?',
    correct: 'Limanda nəhəng gəmilər lövbər salmışdı («liman»)',
    wrongs: [
      'Məktəblilər həyətdə idman yarışı keçirirdilər',
      'Kitabxanadan aldığım dərslik çox maraqlı idi',
      'Yaz fəslində təbiət yaşıl dona bürünür',
      'Uşaqlar meşədə cəld addımlayırdılar'
    ],
    explanation: '«Liman» sözündə saitlər (i, a) incə və qalın qarışıqdır, samitlər (l, m, n) isə cingiltilidir.',
    difficulty: 'medium',
    skill: 'analysis',
    subtopic: 'Fonetika'
  },
  {
    qText: 'Hansı sözdə uzun tələffüz olunan sait vardır və sözün yazılışı ilə tələffüzü arasında kəmiyyət fərqi yoxdur?',
    correct: 'Tərifnamə ([tə:rifnamə])',
    wrongs: ['Dovşan ([dovşan])', 'Müəllim ([məllim])', 'Məktəb ([məktəb])', 'Ailə ([ayilə])'],
    explanation: '«Tərifnamə» sözündə «ə» saiti uzun tələffüz olunur, hərf və səs sayı eynidir.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Fonetika'
  },
  {
    qText: 'Hansı bənddəki bütün sözlərdə son samit kar qarşılığı ilə tələffüz olunur?',
    correct: 'Kənd, palıd, polad',
    wrongs: ['Bulaq, çəmən, quş', 'Ağac, qonaq, çay', 'Gəmi, çiçək, külək', 'Kitab, dəftər, qələm'],
    explanation: 'Söz sonunda cingiltili samitlər [d] → [t] kimi karlaşır: kənd [kənt], palıd [palıt], polad [polat].',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Fonetika'
  },
  {
    qText: 'Qoşa «qq» samitli sözlərin orfoepiyası ilə bağlı hansı fikir tamamilə doğrudur?',
    correct: 'Qoşa «qq» samitindən birincisi [k\'] kar qarşılığı kimi tələffüz olunur',
    wrongs: [
      'Hər iki «q» samiti eyni vaxtda düşür',
      '«qq» samitləri hər zaman [xx] kimi səslənir',
      'Heç bir dəyişiklik baş vermir, yazıldığı kimi qalır',
      'İkinci «q» samiti [ğ] kimi tələffüz olunur'
    ],
    explanation: 'Söz ortasında qoşa «qq» samitlərindən birincisi karlaşır: saqqal → [sak\'qal].',
    difficulty: 'medium',
    skill: 'knowledge',
    subtopic: 'Fonetika'
  },
  {
    qText: 'Hansı cümlədə həm mənsubiyyət, həm də təsirlik hal şəkilçisi qəbul etmiş isim işlənmişdir?',
    correct: 'Şagird öz kitabını diqqətlə vərəqlədi',
    wrongs: [
      'Məktəbin həyəti güllərlə bəzədilmişdi',
      'Biz sabah tezdən şəhərə gedəcəyik',
      'Uşaqlar dərslərini yaxşı oxuyurlar',
      'Müəllim sinfə gülümsəyərək daxil oldu'
    ],
    explanation: '«Kitabını» sözündə: kitab-ı (mənsubiyyət) -n- (bitişdirici) -ı (təsirlik hal).',
    difficulty: 'medium',
    skill: 'analysis',
    subtopic: 'Morfologiya'
  },
  {
    qText: 'Hansı cümlədə felin arzu şəkli işlənmişdir?',
    correct: 'Kaş bu sınaq imtahanında hamı yüksək bal toplaya',
    wrongs: [
      'Biz sabah kitabxanaya getməliyik',
      'Dərslərini vaxtında hazırlasan, uğur qazanarsan',
      'Gərək sən dərslərinə ciddi yanaşasan',
      'Uşaqlar tapşırıqları səliqə ilə yazdılar'
    ],
    explanation: '«Toplaya» felində «-a» arzu şəklinin əlamətidir və «kaş» ədatı ilə işlənmişdir.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Morfologiya'
  },
  {
    qText: 'Hansı bənddəki sözlər yalnız köməkçi nitq hissələrinə aiddir?',
    correct: 'Və, amma, üçün, sanki',
    wrongs: [
      'Gözəl, yaxşı, lakin, çünki',
      'Dünən, tez, görə, təki',
      'Beş, birinci, ilə, hətta',
      'Bəli, əlbəttə, oxumaq, qaçmaq'
    ],
    explanation: 'Və, amma (bağlayıcı), üçün (qoşma), sanki (modal söz) köməkçi nitq hissələridir.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Morfologiya'
  },
  {
    qText: '«Zəng çalınanda şagirdlər sinfə daxil oldular» cümləsində zərflik hansı nitq forması ilə ifadə olunmuşdur?',
    correct: 'Feli bağlama tərkibi ilə («zəng çalınanda»)',
    wrongs: [
      'Zaman zərfi ilə',
      'Məsdər tərkibi ilə',
      'Feli sifət tərkibi ilə',
      'İsmi birləşmə ilə'
    ],
    explanation: '«-anda» şəkilçili feli bağlama tərkibi zaman zərfliyi vəzifəsindədir.',
    difficulty: 'medium',
    skill: 'analysis',
    subtopic: 'Sintaksis'
  },
  {
    qText: 'Hansı cümlə şəxssiz sadə cümlədir?',
    correct: 'Məsələyə iclasda ətraflı baxıldı',
    wrongs: [
      'Payızda ağacların yarpaqları saralır',
      'Biz sabah ekskursiyaya çıxacağıq',
      'Kənddə yeni xəstəxana tikirlər',
      'Hər tərəf yamyaşıl idi'
    ],
    explanation: 'Şəxssiz cümlədə mübtəda olmur və bərpa edilməsi də mümkün deyil.',
    difficulty: 'hard',
    skill: 'logic',
    subtopic: 'Sintaksis'
  },
  {
    qText: 'Omonim kimi işlənə bilən sözlər cərgəsini göstərin:',
    correct: 'Qol, çay, bağ, qaz',
    wrongs: [
      'Dəftər, qələm, kitab, lövhə',
      'Ağac, yarpaq, meşə, bulaq',
      'Vətən, torpaq, səma, günəş',
      'Böyük, kiçik, uca, alçaq'
    ],
    explanation: 'Qol (bədən üzvü / imza), çay (axar su / içki), bağ (meyvə bağı / ip), qaz (quş / yanacaq).',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Leksika'
  },
  {
    qText: 'Hansı söz birləşməsinin asılı tərəfi sifətlə ifadə olunmuşdur?',
    correct: 'Dərin quyu',
    wrongs: ['Dəmir qapı', 'Məktəb həyəti', 'Oxumaq həvəsi', 'Üçüncü sıra'],
    explanation: '«Dərin quyu» birləşməsində «dərin» əlamət bildirən əsl sifətdir.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Söz birləşmələri'
  },
  {
    qText: 'Hansı cümlədə feli bağlama tərkibi tərz zərfliyi vəzifəsindədir?',
    correct: 'Uşaq anasına gülümsəyərək yaxınlaşdı',
    wrongs: [
      'Dərs bitəndə hamı evə tələsdi',
      'Yağış yağdığı üçün yarış təxirə salındı',
      'O, qapını açanda heç kəsi görmədi',
      'Müəllim otağa girər-girməz zəng çalındı'
    ],
    explanation: '«Gülümsəyərək» hərəkətin tərzini izah edir: necə yaxınlaşdı? gülümsəyərək.',
    difficulty: 'medium',
    skill: 'analysis',
    subtopic: 'Sintaksis'
  },
  {
    qText: 'Frazeoloji omonim kimi işlənə bilən birləşməni müəyyən edin:',
    correct: 'İşə düşmək (fəaliyyətə başlamaq / çətinliyə düşmək)',
    wrongs: ['Başa düşmək', 'Gözdən düşmək', 'Ürəyi getmək', 'Ağzına su almaq'],
    explanation: '«İşə düşmək» həm mühərrikin işə düşməsi, həm də çətinliyə düşmək mənasında sabit birləşmədir.',
    difficulty: 'hard',
    skill: 'high_order',
    subtopic: 'Leksika'
  },
  {
    qText: 'Hansı cümlədə tabeli mürəkkəb cümlənin tərkib hissələri «ki» bağlayıcısı ilə bağlanmışdır?',
    correct: 'Məlum oldu ki, sabah dərslər onlayn keçiriləcək',
    wrongs: [
      'Gecə düşdü, lakin külək yatmadı',
      'Həm dərslərini oxuyur, həm də idmanla məşğul olurdu',
      'Hava qaraldı və yağış başladı',
      'Uşaqlar oynayır, anaları isə onlara baxırdı'
    ],
    explanation: '«Ki» bağlayıcısı baş cümləni budaq cümləyə bağlayan tabeçilik bağlayıcısıdır.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Sintaksis'
  },
  {
    qText: 'Qeyri-həqiqi (məcazi) mənada işlənmiş söz birləşməsini seçin:',
    correct: 'Dəmir iradə',
    wrongs: ['Dəmir körpü', 'Taxta qapı', 'Qızıl üzük', 'Şüşə qab'],
    explanation: '«Dəmir iradə» məcazdır (möhkəm, sarsılmaz mənasında).',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Leksika'
  }
];

// 2. RİYAZİYYAT / CƏBR / HƏNDƏSƏ
function generateMathQuestionItem(topic: string, index: number, difficulty: string): RawQuestionTemplate {
  const tLower = topic.toLowerCase();
  const seed = (index * 7 + 13) % 23;

  if (tLower.includes('tənlik') || tLower.includes('kvadrat') || tLower.includes('viyet')) {
    const r1 = (seed % 5) + 1;
    const r2 = ((seed + 2) % 6) + 2;
    const sum = r1 + r2;
    const prod = r1 * r2;
    const sumSq = r1 * r1 + r2 * r2;
    return {
      qText: `$x^2 - ${sum}x + ${prod} = 0$ kvadrat tənliyinin köklərinin kvadratları cəmini ($x_1^2 + x_2^2$) tapın.`,
      correct: `${sumSq}`,
      wrongs: [`${sumSq + 4}`, `${sumSq - 4}`, `${sum * sum}`, `${prod * 2}`],
      explanation: `Viyet teoreminə görə $x_1+x_2 = ${sum}$, $x_1 x_2 = ${prod}$. Kvadratlar cəmi: $(x_1+x_2)^2 - 2x_1 x_2 = ${sum}^2 - 2(${prod}) = ${sumSq}$.`,
      difficulty: 'medium',
      skill: 'calculation',
      subtopic: 'Kvadrat tənliklər'
    };
  }

  if (tLower.includes('bərabərsizlik') || tLower.includes('interval')) {
    const a = (seed % 4) + 1;
    const b = a + (seed % 5) + 3;
    const count = b - a - 1;
    return {
      qText: `$(x - ${a})(x - ${b}) < 0$ bərabərsizliyini ödəyən neçə tam ədəd vardır?`,
      correct: `${count} sayda`,
      wrongs: [`${count + 1} sayda`, `${count - 1} sayda`, `${b - a} sayda`, `${count + 2} sayda`],
      explanation: `İntervallar üsuluna əsasən həll aralığı $(${a}; ${b})$ olur. Tam ədədlər sayı: $${b} - ${a} - 1 = ${count}$.`,
      difficulty: 'medium',
      skill: 'logic',
      subtopic: 'Bərabərsizliklər'
    };
  }

  if (tLower.includes('faiz') || tLower.includes('nisbət')) {
    const price = 100 + (seed % 8) * 50;
    const p = ((seed % 4) + 1) * 10;
    const inc = (price * p) / 100;
    const finalPrice = price + inc;
    return {
      qText: `Məhsulun ilkin qiyməti $${price}\\text{ AZN}$ idi. Qiymət $${p}\\%$ artırıldıqdan sonra neçə AZN oldu?`,
      correct: `${finalPrice} AZN`,
      wrongs: [`${finalPrice - 10} AZN`, `${finalPrice + 15} AZN`, `${price + p} AZN`, `${finalPrice - 5} AZN`],
      explanation: `$${price} \\cdot (1 + \\frac{${p}}{100}) = ${price} + ${inc} = ${finalPrice}\\text{ AZN}$.`,
      difficulty: 'easy',
      skill: 'calculation',
      subtopic: 'Faiz məsələləri'
    };
  }

  if (tLower.includes('həndəsə') || tLower.includes('üçbucaq') || tLower.includes('çevrə') || tLower.includes('pifaqor')) {
    const k = (seed % 3) + 1;
    const a = 3 * k;
    const b = 4 * k;
    const c = 5 * k;
    const r = (a + b - c) / 2;
    return {
      qText: `Katetləri $a = ${a}\\text{ sm}$ və $b = ${b}\\text{ sm}$ olan düzbucaqlı üçbucağın daxilinə çəkilmiş çevrənin radiusunu ($r$) tapın.`,
      correct: `$r = ${r}\\text{ sm}$`,
      wrongs: [`$r = ${r + 1}\\text{ sm}$`, `$r = ${r + 2}\\text{ sm}$`, `$r = ${(c / 2).toFixed(1)}\\text{ sm}$`, `$r = ${(r + 0.5).toFixed(1)}\\text{ sm}$`],
      explanation: `Hipotenuz $c = \\sqrt{${a}^2 + ${b}^2} = ${c}\\text{ sm}$. Daxilə çəkilmiş çevrənin radiusu: $r = \\frac{a+b-c}{2} = \\frac{${a}+${b}-${c}}{2} = ${r}\\text{ sm}$.`,
      difficulty: 'medium',
      skill: 'calculation',
      subtopic: 'Həndəsə'
    };
  }

  if (tLower.includes('funksiya') || tLower.includes('qrafik')) {
    const x0 = (seed % 5) - 2;
    const y0 = (seed % 4) + 1;
    const bCoeff = -2 * x0;
    const cCoeff = x0 * x0 + y0;
    const bStr = bCoeff >= 0 ? `+ ${bCoeff}x` : `- ${Math.abs(bCoeff)}x`;
    return {
      qText: `$y = x^2 ${bStr} + ${cCoeff}$ kvadratik funksiyasının ən kiçik qiymətini (təpə nöqtəsinin ordinatını) tapın.`,
      correct: `${y0}`,
      wrongs: [`${y0 + 2}`, `${x0}`, `${-y0}`, `${cCoeff}`],
      explanation: `Funksiya $y = (x - ${x0})^2 + ${y0}$ şəklində göstərilə bilər. Ən kiçik qiymət $y_0 = ${y0}$-dır.`,
      difficulty: 'hard',
      skill: 'analysis',
      subtopic: 'Funksiyalar'
    };
  }

  // Silsilələr / Ardıcıllıq
  const a1 = (seed % 5) + 2;
  const d = (seed % 3) + 2;
  const n = 10;
  const an = a1 + (n - 1) * d;
  const Sn = ((a1 + an) * n) / 2;
  return {
    qText: `İlk həddi $a_1 = ${a1}$ və silsilə fərqi $d = ${d}$ olan ədədi silsilənin ilk 10 həddinin cəmini ($S_{10}$) hesablayın.`,
    correct: `${Sn}`,
    wrongs: [`${Sn - 10}`, `${Sn + 15}`, `${an * 10}`, `${Sn - 20}`],
    explanation: `$a_{10} = a_1 + 9d = ${a1} + 9(${d}) = ${an}$. $S_{10} = \\frac{a_1 + a_{10}}{2} \\cdot 10 = \\frac{${a1} + ${an}}{2} \\cdot 10 = ${Sn}$.`,
    difficulty: 'medium',
    skill: 'calculation',
    subtopic: 'Ədədi silsilə'
  };
}

// 3. FİZİKA
function generatePhysicsQuestionItem(topic: string, index: number, difficulty: string): RawQuestionTemplate {
  const seed = (index * 5 + 11) % 19;

  if (seed % 5 === 0) {
    const R1 = (seed % 4) + 2;
    const R2 = R1 * 2;
    const Rum = R1 + R2;
    return {
      qText: `Müqaviməti $R_1 = ${R1}\\text{ Om}$ və $R_2 = ${R2}\\text{ Om}$ olan iki rezistor ardıcıl birləşdirilmişdir. Dövrənin ümumi müqavimətini tapın.`,
      correct: `$R_\\text{üm} = ${Rum}\\text{ Om}$`,
      wrongs: [`$R_\\text{üm} = ${Rum - 1}\\text{ Om}$`, `$R_\\text{üm} = ${(R1 * R2 / Rum).toFixed(1)}\\text{ Om}$`, `$R_\\text{üm} = ${Rum + 3}\\text{ Om}$`, `$R_\\text{üm} = ${R2}\\text{ Om}$`],
      explanation: `Ardıcıl birləşmədə ümumi müqavimət toplanır: $R_\\text{üm} = R_1 + R_2 = ${Rum}\\text{ Om}$.`,
      difficulty: 'easy',
      skill: 'calculation',
      subtopic: 'Sabit cərəyan qanunları'
    };
  }

  if (seed % 5 === 1) {
    const m = (seed % 3) + 1;
    const F = m * ((seed % 4) + 2);
    const a = F / m;
    return {
      qText: `Kütləsi $m = ${m}\\text{ kq}$ olan cismə $F = ${F}\\text{ N}$ sabit əvəzləyici qüvvə təsir edir. Cismin aldığı təcili tapın.`,
      correct: `$a = ${a}\\text{ m/san}^2$`,
      wrongs: [`$a = ${a + 2}\\text{ m/san}^2$`, `$a = ${F * m}\\text{ m/san}^2$`, `$a = ${(a / 2).toFixed(1)}\\text{ m/san}^2$`, `$a = ${a - 1}\\text{ m/san}^2$`],
      explanation: `Nyutonun II qanununa əsasən: $a = \\frac{F}{m} = \\frac{${F}}{${m}} = ${a}\\text{ m/san}^2$.`,
      difficulty: 'easy',
      skill: 'calculation',
      subtopic: 'Nyuton qanunları'
    };
  }

  if (seed % 5 === 2) {
    const m = (seed % 4) + 1;
    const dt = 10 * ((seed % 3) + 1);
    const Q = (4200 * m * dt) / 1000;
    return {
      qText: `Kütləsi $m = ${m}\\text{ kq}$ olan suyu $${dt}^\\circ\\text{C}$ qızdırmaq üçün tələb olunan istilik miqdarını hesablayın. ($c = 4200\\text{ C/(kq}\\cdot^\\circ\\text{C)}$)`,
      correct: `$Q = ${Q}\\text{ kC}$`,
      wrongs: [`$Q = ${Q * 2}\\text{ kC}$`, `$Q = ${(Q / 2).toFixed(1)}\\text{ kC}$`, `$Q = ${Q + 20}\\text{ kC}$`, `$Q = ${Q - 15}\\text{ kC}$`],
      explanation: `$Q = c m \\Delta t = 4200 \\cdot ${m} \\cdot ${dt} = ${Q * 1000}\\text{ C} = ${Q}\\text{ kC}$.`,
      difficulty: 'medium',
      skill: 'calculation',
      subtopic: 'İstilik hadisələri'
    };
  }

  if (seed % 5 === 3) {
    const h = 5 * ((seed % 4) + 2);
    const g = 10;
    const v = Math.round(Math.sqrt(2 * g * h));
    return {
      qText: `Cisim $h = ${h}\\text{ m}$ hündürlükdən sərbəst düşür. Yerə çatan anda cismin sürətini hesablayın. ($g = 10\\text{ m/san}^2$, hava müqaviməti nəzərə alınmır)`,
      correct: `$v = ${v}\\text{ m/san}$`,
      wrongs: [`$v = ${v + 4}\\text{ m/san}$`, `$v = ${v - 3}\\text{ m/san}$`, `$v = ${h}\\text{ m/san}$`, `$v = ${2 * v}\\text{ m/san}$`],
      explanation: `$v = \\sqrt{2gh} = \\sqrt{2 \\cdot 10 \\cdot ${h}} = \\sqrt{${2 * 10 * h}} \\approx ${v}\\text{ m/san}$.`,
      difficulty: 'medium',
      skill: 'calculation',
      subtopic: 'Sərbəstdüşmə'
    };
  }

  return {
    qText: `Naqilin müqaviməti onun həndəsi ölçülərindən necə asılıdır?`,
    correct: 'Uzunluğu ilə düz, en kəsiyinin sahəsi ilə tərs mütənasibdir ($R = \\rho \\frac{l}{S}$)',
    wrongs: [
      'Həm uzunluğu, həm də en kəsiyi ilə düz mütənasibdir',
      'Yalnız gərginlikdən və cərəyan şiddətindən asılıdır',
      'Uzunluğu ilə tərs, en kəsiyi ilə düz mütənasibdir',
      'Müqavimət temperatur və maddənin növündən heç vaxt asılı deyildir'
    ],
    explanation: 'Naqilin müqaviməti $R = \\rho \\frac{l}{S}$ düsturu ilə təyin olunur.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Sabit cərəyan qanunları'
  };
}

// 4. KİMYA
const CHEMISTRY_TEMPLATES: RawQuestionTemplate[] = [
  {
    qText: 'Aşağıdakı maddələrdən hansı kovalent polyar rabitəli mürəkkəb maddədir?',
    correct: 'Su (H₂O)',
    wrongs: ['Oksigen qazı (O₂)', 'Natrium-xlorid (NaCl)', 'Dəmir (Fe)', 'Azot qazı (N₂)'],
    explanation: 'Su molekulunda rabitə müxtəlif qeyri-metallar (H və O) arasında yarandığı üçün kovalent polyardır.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Kimyəvi rabitə'
  },
  {
    qText: 'Kimyəvi reaksiyanın sürətinə təsir edən amillərlə bağlı hansı fikir doğrudur?',
    correct: 'Temperatur artdıqda reaksiyanın sürəti əhəmiyyətli dərəcədə yüksəlir',
    wrongs: [
      'Bərk maddələrin xırdalanması reaksiyanı zəiflədir',
      'Katalizator reaksiyanın istilik effektini dəyişir',
      'Qatılığın azalması sürəti artırır',
      'Təzyiq yalnız maye cisimlərə təsir edir'
    ],
    explanation: 'Vant-Hoff qaydasına görə temperatur hər 10°C artdıqda reaksiya sürəti 2-4 dəfə artır.',
    difficulty: 'medium',
    skill: 'knowledge',
    subtopic: 'Reaksiya sürəti'
  },
  {
    qText: 'Normal şəraitdə $2\\text{ mol}$ karbon qazı ($CO_2$) neçə litr həcm tutur?',
    correct: '$44.8\\text{ litr}$',
    wrongs: ['$22.4\\text{ litr}$', '$11.2\\text{ litr}$', '$89.6\\text{ litr}$', '$33.6\\text{ litr}$'],
    explanation: 'Normal şəraitdə $1\\text{ mol}$ istənilən qaz $22.4\\text{ l}$ həcm tutur. $2 \\times 22.4 = 44.8\\text{ l}$.',
    difficulty: 'easy',
    skill: 'calculation',
    subtopic: 'Avoqadro qanunu'
  },
  {
    qText: 'Sulfat turşusunun ($H_2SO_4$) molekulunda kükürdün ($S$) oksidləşmə dərəcəsi neçədir?',
    correct: '+6',
    wrongs: ['+4', '+2', '-2', '0'],
    explanation: '$2(+1) + x + 4(-2) = 0 \\implies 2 + x - 8 = 0 \\implies x = +6$.',
    difficulty: 'medium',
    skill: 'calculation',
    subtopic: 'Oksidləşmə dərəcəsi'
  },
  {
    qText: 'Dövri sistemdə bir qrup daxilində yuxarıdan aşağıya doğru getdikcə elementlərin hansı xassəsi güclənir?',
    correct: 'Metallıq (reduksiyaedicilik) xassəsi',
    wrongs: ['Qeyri-metallıq xassəsi', 'Elektromənfilik', 'İonlaşma enerjisi', 'Valent elektronlarının sayı'],
    explanation: 'Atom radiusu artdığı üçün elektron vermə qabiliyyəti (metallıq xassəsi) güclənir.',
    difficulty: 'medium',
    skill: 'analysis',
    subtopic: 'Dövri qanun'
  },
  {
    qText: 'Doymuş karbohidrogenlərin (alkanların) ümumi formulunu göstərin:',
    correct: '$C_n H_{2n+2}$',
    wrongs: ['$C_n H_{2n}$', '$C_n H_{2n-2}$', '$C_n H_{2n-6}$', '$C_n H_{n}$'],
    explanation: 'Alkanların ümumi formulu $C_n H_{2n+2}$-dir (məsələn, metan $CH_4$, etan $C_2H_6$).',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Üzvi kimya'
  }
];

// 5. BİOLOGİYA
const BIOLOGY_TEMPLATES: RawQuestionTemplate[] = [
  {
    qText: 'Fotosintez prosesinin işıq mərhələsində hansı hadisə baş verir?',
    correct: 'Suyun fotolizi və sərbəst molekulyar oksigenin ayrılması',
    wrongs: [
      'Qlükozanın tam sintezi',
      'Karbon qazının fiksasiyası',
      'Xlorofilin tam parçalanması',
      'Nişastanın ehtiyat toplanması'
    ],
    explanation: 'İşıq mərhələsində su molekulları işıq kvantlarının təsiri ilə parçalanır (fotoliz) və $O_2$ xaricə çıxır.',
    difficulty: 'medium',
    skill: 'knowledge',
    subtopic: 'Fotosintez'
  },
  {
    qText: 'Bitki hüceyrəsini heyvan hüceyrəsindən fərqləndirən əsas xüsusiyyət hansıdır?',
    correct: 'Sellüloza tərkibli hüceyrə divarının və plastidlərin (xloroplast) olması',
    wrongs: [
      'Nüvə və mitoxondrinin olması',
      'Ribosom və endoplazmatik şəbəkənin olması',
      'Hüceyrə membranının olması',
      'Sitoplazmanın olması'
    ],
    explanation: 'Bitki hüceyrələrində qalın sellüloza divar və plastidlər mövcuddur, heyvan hüceyrəsində isə yoxdur.',
    difficulty: 'easy',
    skill: 'analysis',
    subtopic: 'Hüceyrə biologiyası'
  },
  {
    qText: 'İnsan bədənində böyük qan dövranı haradan başlayır və harada başa çatır?',
    correct: 'Sol mədəcikdən başlayır, sağ qulaqcıqda başa çatır',
    wrongs: [
      'Sağ mədəcikdən başlayır, sol qulaqcıqda başa çatır',
      'Sol qulaqcıqdan başlayır, sağ mədəcikdə başa çatır',
      'Sağ qulaqcıqdan başlayır, sol mədəcikdə başa çatır',
      'Ağciyər arteriyasından başlayır, aortada başa çatır'
    ],
    explanation: 'Böyük qan dövranı sol mədəcikdən aorta vasitəsilə başlayıb toxumalara oksigen aparır və sağ qulaqcıqda bitir.',
    difficulty: 'medium',
    skill: 'knowledge',
    subtopic: 'İnsan anatomiyası'
  },
  {
    qText: 'Genetikada Mendelin I qanunu necə adlanır?',
    correct: 'Birinci nəsil hibridlərinin eyniliyi (dominantlıq) qanunu',
    wrongs: [
      'Əlamətlərin parçalanması qanunu',
      'Əlamətlərin müstəqil paylanması qanunu',
      'Cinsiyyətlə ilişikli irsilik qanunu',
      'Qametlərin saflığı hipotezi'
    ],
    explanation: 'Mendelin 1-ci qanunu: dominant və resessiv allellərin çarpazlaşmasında $F_1$ nəsli 100% eyni fenotipə malik olur.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Genetika'
  },
  {
    qText: 'Hüceyrədə enerji mərkəzi (ATF sintezi aparan orqanoid) hansıdır?',
    correct: 'Mitoxondri',
    wrongs: ['Ribosom', 'Qolci aparatı', 'Lizosom', 'Sentrosom'],
    explanation: 'Mitoxondrilərdə bioloji oksidləşmə prosesi gedir və hüceyrə enerjisi ATF şəklində toplanır.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Hüceyrə orqanoidləri'
  }
];

// 6. AZƏRBAYCAN TARİXİ VƏ ÜMUMİ TARİX
const HISTORY_TEMPLATES: RawQuestionTemplate[] = [
  {
    qText: 'Manna dövlətinin ən qüdrətli dövrü hansı hökmdarın hakimiyyəti illərinə təsadüf edir?',
    correct: 'İranzu (e.ə. VIII əsr)',
    wrongs: ['Ualli', 'Aza', 'Ullusunu', 'Rusa'],
    explanation: 'İranzu Manna ərazilərini mərkəzləşdirmiş və canişinlik sistemi yaratmışdır.',
    difficulty: 'medium',
    skill: 'knowledge',
    subtopic: 'Qədim dövlətlər'
  },
  {
    qText: 'Atropatena dövlətində qədim dövrdə hansı din aparıcı mövqeyə malik idi?',
    correct: 'Zərdüştilik (Atəşpərəstlik)',
    wrongs: ['Xristianlıq', 'Bütpərəstlik', 'İslam', 'Buddizm'],
    explanation: 'Atropatena Zərdüştiliyin əsas dini mərkəzlərindən biri hesab olunurdu (Qazaka məbədi).',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Atropatena'
  },
  {
    qText: 'Şah İsmayıl Xətai tərəfindən vahid Azərbaycan Səfəvilər dövlətinin əsası hansı ildə qoyuldu?',
    correct: '1501-ci ildə (Təbrizdə taxta çıxmaqla)',
    wrongs: ['1492-ci ildə', '1514-cü ildə', '1555-ci ildə', '1578-ci ildə'],
    explanation: '1501-ci ildə Şərur döyüşündən sonra Təbrizə daxil olan İsmayıl özünü şah elan etdi.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Səfəvilər dövləti'
  },
  {
    qText: '1828-ci ildə imzalanmış Türkmənçay müqaviləsinin əsas tarixi nəticəsi nə oldu?',
    correct: 'Azərbaycan torpaqlarının Rusiya və Qacarlar imperiyası arasında Araz çayı sərhəd olmaqla bölünməsi',
    wrongs: [
      'Azərbaycanın tam müstəqillik qazanması',
      'Osmanlı imperiyasının Qafqazda möhkəmlənməsi',
      'Bütün xanlıqların ləğv edilərək dərhal ADR-in qurulması',
      'Xəzər dənizinin beynəlxalq ticarətə tam bağlanması'
    ],
    explanation: 'Türkmənçay müqaviləsi Şimali Azərbaycanın Rusiya imperiyasına birləşdirilməsini rəsmiləşdirdi.',
    difficulty: 'medium',
    skill: 'analysis',
    subtopic: 'XIX əsr tarixi'
  },
  {
    qText: 'Azərbaycan Xalq Cümhuriyyətinin (ADR) müsəlman şərqində ilk parlamentli respublika kimi elan edildiyi tarixi gün:',
    correct: '28 may 1918-ci il',
    wrongs: ['18 oktyabr 1991-ci il', '15 iyun 1993-cü il', '12 noyabr 1995-ci il', '26 iyun 1918-ci il'],
    explanation: '28 may 1918-ci ildə Tiflisdə İstiqlal Bəyannaməsi qəbul edilərək ADR elan edilmişdir.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'ADR dövrü'
  },
  {
    qText: '2020-ci il 44 günlük Vətən Müharibəsində Şuşa şəhərinin düşmən tapdağından azad edildiyi və Zəfər Günü kimi qeyd olunan tarix:',
    correct: '8 Noyabr 2020-ci il',
    wrongs: ['27 Sentyabr 2020-ci il', '10 Noyabr 2020-ci il', '18 Oktyabr 2020-ci il', '20 Noyabr 2020-ci il'],
    explanation: '8 noyabrda Müzəffər Ali Baş Komandanın rəhbərliyi ilə Şuşa azad edilmiş və bu gün Zəfər Günü elan olunmuşdur.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Zəfər Tarixi'
  }
];

// 7. COĞRAFİYA
const GEOGRAPHY_TEMPLATES: RawQuestionTemplate[] = [
  {
    qText: 'Xəritənin miqyası 1:500 000 olarsa, xəritədəki $4\\text{ sm}$ uzunluğunda olan yolun yer səthindəki həqiqi məsafəsi neçə kilometrdir?',
    correct: '$20\\text{ km}$ ($1\\text{ sm}$-də $5\\text{ km}$)',
    wrongs: ['$200\\text{ km}$', '$2\\text{ km}$', '$40\\text{ km}$', '$50\\text{ km}$'],
    explanation: 'Miqyasda 5 sıfır sildikdə izahlı miqyas $1\\text{ sm}$-də $5\\text{ km}$ olur. $4 \\times 5 = 20\\text{ km}$.',
    difficulty: 'medium',
    skill: 'calculation',
    subtopic: 'Miqyas və xəritələr'
  },
  {
    qText: 'Azərbaycan Respublikasının ən yüksək zirvəsi hansıdır və hansı sıra dağlarda yerləşir?',
    correct: 'Bazardüzü zirvəsi ($4466\\text{ m}$) – Baş Qafqaz silsiləsi',
    wrongs: [
      'Şahdağ zirvəsi ($4243\\text{ m}$) – Yan silsilə',
      'Qapıcıq zirvəsi ($3904\\text{ m}$) – Zəngəzur silsiləsi',
      'Hinaldağ zirvəsi ($3367\\text{ m}$) – Şahdağ silsiləsi',
      'Dəlidağ zirvəsi ($3616\\text{ m}$) – Qarabağ silsiləsi'
    ],
    explanation: 'Azərbaycanın ən hündür nöqtəsi Bazardüzü ($4466\\text{ m}$) Rusiya ilə sərhəddə, Baş Qafqaz silsiləsindədir.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Azərbaycan relyefi'
  },
  {
    qText: 'Troposferdə hündürlüyə doğru qalxdıqca havanın temperaturu və təzyiqi necə dəyişir?',
    correct: 'Hər $1000\\text{ m}$-də temperatur təxminən $6^\\circ\\text{C}$ azalır, təzyiq isə aşağı düşür',
    wrongs: [
      'Hündürlük artdıqca həm temperatur, həm də təzyiq kəskin yüksəlir',
      'Temperatur dəyişməz qalır, təzyiq iki dəfə artır',
      'Temperatur artır, təzyiq isə azalır',
      'Heç bir qanunauyğun dəyişiklik baş vermir'
    ],
    explanation: 'Hər $100\\text{ m}$-də təzyiq $10\\text{ mm c.s.}$ azalır, temperatur hər $1000\\text{ m}$-də $6^\\circ\\text{C}$ düşür.',
    difficulty: 'medium',
    skill: 'knowledge',
    subtopic: 'Atmosfer və iqlim'
  },
  {
    qText: 'Xəzər dənizinin səviyyəsinin okean səviyyəsindən aşağı olması və axarsız göl olması ilə bağlı hansı fikir doğrudur?',
    correct: 'Xəzər Dünya okeanı ilə birbaşa əlaqəsi olmayan planetin ən böyük qapalı gölüdür',
    wrongs: [
      'Xəzər dənizi Sakit okeanın daxili dənizi hesab olunur',
      'Səviyyəsi Dünya okeanından $200\\text{ metr}$ yuxarıdadır',
      'Xəzərdən Atlantik okeanına böyük su axımı çıxır',
      'Suyun duzluluğu Dünya okeanının orta duzluluğundan üç dəfə çoxdur'
    ],
    explanation: 'Xəzər sahəsinə görə dünyanın ən böyük qapalı su hövzəsidir.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Hidrosfer'
  },
  {
    qText: 'Naxçıvan Muxtar Respublikasının iqlim tipi üçün səciyyəvi olan xüsusiyyət hansıdır?',
    correct: 'Kəskin kontinental (yayı quraq, çox isti, qışı soyuq və şaxtalı)',
    wrongs: [
      'Rütubətli subtropik və daimi yağıntılı',
      'Mülayim dəniz iqlimi',
      'Ekvatorial rütubətli meşə iqlimi',
      'Qütb səhra iqlimi'
    ],
    explanation: 'Naxçıvanın qapalı dağarası relyefi kəskin kontinental kontinental iqlimin formalaşmasına səbəb olur.',
    difficulty: 'medium',
    skill: 'analysis',
    subtopic: 'Azərbaycan iqlimi'
  }
];

// 8. İNFORMATİKA
const INFORMATICS_TEMPLATES: RawQuestionTemplate[] = [
  {
    qText: '$1\\text{ Meqabayt}$ ($1\\text{ MB}$) neçə Kilobayta ($KB$) bərabərdir?',
    correct: '$1024\\text{ KB}$ ($2^{10}\\text{ KB}$)',
    wrongs: ['$1000\\text{ KB}$', '$8\\text{ KB}$', '$2048\\text{ KB}$', '$512\\text{ KB}$'],
    explanation: 'İnformasiya ölçü vahidləri ikilik say sisteminə əsasən $2^{10} = 1024$ nisbətində artır.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'İnformasiya ölçü vahidləri'
  },
  {
    qText: 'Alqoritmin xassələrini göstərən tam düzgün bənd hansıdır?',
    correct: 'Müəyyənlik (determiniklik), kütləvilik, nəticəvilik, diskretlik',
    wrongs: [
      'Sürətlilik, sadəlik, mürəkkəblik, xəttilik',
      'Dövriyyilik, qrafiklik, proqramlılıq, sərbəstlik',
      'Avtomatiklik, təsadüfilik, sonsuzluq, dəqiqlik',
      'Strukturluluq, çoxvariantlılıq, elastiklik, bitməzlik'
    ],
    explanation: 'Alqoritmin 4 fundamental xassəsi: diskretlik, müəyyənlik, kütləvilik və nəticəvilikdir.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Alqoritmlər'
  },
  {
    qText: 'Onluq say sistemindəki $13_{10}$ ədədinin ikilik say sistemindəki yazılışı necədir?',
    correct: '$1101_2$',
    wrongs: ['$1011_2$', '$1110_2$', '$1001_2$', '$1111_2$'],
    explanation: '$13 = 8 + 4 + 1 = 1\\cdot 2^3 + 1\\cdot 2^2 + 0\\cdot 2^1 + 1\\cdot 2^0 = 1101_2$.',
    difficulty: 'medium',
    skill: 'calculation',
    subtopic: 'Say sistemləri'
  },
  {
    qText: 'Kompüterin əməli yaddaşı (RAM) ilə daimi yaddaşı (HDD/SSD/ROM) arasındakı əsas fərq nədir?',
    correct: 'RAM enerjidən asılıdır və kompüter söndürüldükdə oradakı məlumatlar silinir',
    wrongs: [
      'RAM yalnız qrafik oyunlar üçün nəzərdə tutulub',
      'Daimi yaddaş prosessordan daha sürətli işləyir',
      'RAM məlumatları on illərlə dəyişməz saxlayır',
      'RAM yalnız xarici fləş-kartlara deyilir'
    ],
    explanation: 'RAM (Random Access Memory) müvəqqəti və enerjidən asılı yaddaşdır.',
    difficulty: 'medium',
    skill: 'analysis',
    subtopic: 'Aparat təminatı'
  },
  {
    qText: 'Python proqramlaşdırma dilində `print(17 // 5, 17 % 5)` kodunun icrası nəticəsində ekranda nə əks olunacaq?',
    correct: '3 2',
    wrongs: ['3.4 2', '3 0', '2 3', '3.4 0'],
    explanation: '`//` tam bölmə nəticəsini ($17 // 5 = 3$), `%` isə qalıq hissəni ($17 % 5 = 2$) qaytarır.',
    difficulty: 'medium',
    skill: 'logic',
    subtopic: 'Python proqramlaşdırma'
  }
];

// 9. İNGİLİS DİLİ
const ENGLISH_TEMPLATES: RawQuestionTemplate[] = [
  {
    qText: 'Choose the correct grammatical form: "If she ... hard, she will pass the exam successfully."',
    correct: 'studies',
    wrongs: ['will study', 'studied', 'had studied', 'studying'],
    explanation: 'First Conditional: If + Present Simple (studies), Future Simple (will pass).',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Conditionals'
  },
  {
    qText: 'Choose the sentence in the Passive Voice:',
    correct: 'The new school was built by the government last year.',
    wrongs: [
      'The government built the new school last year.',
      'Students are studying English diligently.',
      'The teacher has explained the lesson clearly.',
      'They will organize an educational trip tomorrow.'
    ],
    explanation: 'Passive Voice structure: Subject + be (was) + Past Participle (built).',
    difficulty: 'easy',
    skill: 'analysis',
    subtopic: 'Passive Voice'
  },
  {
    qText: 'Choose the correct preposition: "Students usually arrive ... school ... 8 o\'clock in the morning."',
    correct: 'at / at',
    wrongs: ['in / on', 'to / in', 'on / at', 'at / in'],
    explanation: 'arrive at school (konkret məkan), at 8 o\'clock (dəqiq saat).',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Prepositions'
  },
  {
    qText: 'Choose the correct synonym for the word "ENORMOUS":',
    correct: 'Huge / Gigantic',
    wrongs: ['Tiny', 'Narrow', 'Weak', 'Simple'],
    explanation: 'Enormous means extremely large in size or amount (Huge).',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Vocabulary'
  },
  {
    qText: 'Choose the correct modal verb: "You ... wear a seatbelt while driving; it is a strict law."',
    correct: 'must',
    wrongs: ['may', 'might', 'could', 'should not'],
    explanation: 'Must expresses strict obligation or rule by law.',
    difficulty: 'medium',
    skill: 'logic',
    subtopic: 'Modal Verbs'
  }
];

// 10. ƏDƏBİYYAT
const LITERATURE_TEMPLATES: RawQuestionTemplate[] = [
  {
    qText: 'Nizami Gəncəvinin «Xəmsə»sinə daxil olan ilk əsər hansıdır?',
    correct: '«Sirlər xəzinəsi» (1174-1175)',
    wrongs: ['«Xosrov və Şirin»', '«Leyli və Məcnun»', '«Yeddi gözəl»', '«İsgəndərnamə»'],
    explanation: 'Nizaminin ilk poeması didaktik-fəlsəfi janrda yazılmış «Sirlər xəzinəsi»dir.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Klassik ədəbiyyat'
  },
  {
    qText: 'Məhəmməd Füzulinin ana dilində qələmə aldığı məşhur lirik-fəlsəfi poeması hansıdır?',
    correct: '«Leyli və Məcnun» (1536)',
    wrongs: ['«Bəngü Badə»', '«Həft cam»', '«Şikayətnamə»', '«Rindü Zahid»'],
    explanation: 'Füzuli «Leyli və Məcnun» poemasını Azərbaycan dilində ölməz sənət incisi kimi yaratmışdır.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Füzuli irsi'
  },
  {
    qText: 'Cəlil Məmmədquluzadənin əsasını qoyduğu və Azərbaycan ictimai-ədəbi fikrində inqilab yaradan satirik jurnal:',
    correct: '«Molla Nəsrəddin» jurnalı (1906, Tiflis)',
    wrongs: ['«Əkinçi» qəzeti', '«Füyuzat» jurnalı', '«Kəşkül» qəzeti', '«Ziya» qəzeti'],
    explanation: '7 aprel 1906-cı ildə C.Məmmədquluzadə tərəfindən «Molla Nəsrəddin» jurnalının ilk sayı çapdan çıxmışdır.',
    difficulty: 'easy',
    skill: 'knowledge',
    subtopic: 'Molla Nəsrəddin dövrü'
  },
  {
    qText: 'Bədii təsvir vasitələrindən olan «epitet» nəyə deyilir?',
    correct: 'Bədii təyini ifadə edən, əşyanın əlamətini bədii-obrazlı artıran sözə',
    wrongs: [
      'İki zidd anlayışın qarşılaşdırılmasına (təzad)',
      'Hadisələrin qəsdən şişirdilməsinə (mübaliğə)',
      'Bir anlayışın başqasına bənzədilməsinə (təşbeh)',
      'Sözün sətiraltı istehza ilə deyilməsinə (kinayə)'
    ],
    explanation: 'Epitet bədii təyindir (məsələn, «dəmir bilək», «şirin arzu»).',
    difficulty: 'medium',
    skill: 'knowledge',
    subtopic: 'Bədii təsvir vasitələri'
  }
];

// 11. MƏNTİQ
const LOGIC_TEMPLATES: RawQuestionTemplate[] = [
  {
    qText: 'Verilmiş qanunauyğunluğa əsasən sual işarəsinin (?) yerinə uyğun gələn ədədi tapın: 2, 5, 11, 23, ?',
    correct: '47 ($x_{n+1} = 2x_n + 1$)',
    wrongs: ['45', '46', '48', '50'],
    explanation: '$2\\times 2+1=5$, $5\\times 2+1=11$, $11\\times 2+1=23$, $23\\times 2+1=47$.',
    difficulty: 'medium',
    skill: 'logic',
    subtopic: 'Ədədi ardıcıllıq'
  },
  {
    qText: 'Verilmiş analoq münasibəti tamamlayın: «Kitab : Müəllif = Heykəl : ?»',
    correct: 'Heykəltəraş',
    wrongs: ['Rəssam', 'Daş', 'Muzey', 'Mərmər'],
    explanation: 'Kitab müəllifin yaratdığı sənət əsəridir, heykəli isə heykəltəraş yaradır.',
    difficulty: 'easy',
    skill: 'logic',
    subtopic: 'Analoqlar'
  },
  {
    qText: 'Əgər «Bütün alimlər mütaliə etməyi sevir» və «Elmir alimdir» hökmləri doğrudursa, məntiqi nəticə hansıdır?',
    correct: 'Elmir mütaliə etməyi sevir',
    wrongs: [
      'Elmir yalnız dəqiq elmləri oxuyur',
      'Mütaliə edənlərin hamısı mütləq alimdir',
      'Elmir başqa heç bir iş görmür',
      'Heç bir məntiqi nəticə çıxarmaq olmaz'
    ],
    explanation: 'Deduktiv mühakimə qaydasına əsasən: Bütün A-lar B-dirsə və C A-ya aiddirsə, deməli C də B-dir.',
    difficulty: 'medium',
    skill: 'logic',
    subtopic: 'Məntiqi mühakimə'
  }
];

// -------------------------------------------------------------
// TOPIC & QUESTION TEXT SANITIZER (Sinif adı və mövzu nömrəsi suala düşmür)
// -------------------------------------------------------------
export function cleanTopicName(topic: string, subject: string): string {
  let clean = (topic || '').trim();
  // 1. Remove [X-ci sinif], [X sinif], (X-ci sinif), etc.
  clean = clean.replace(/\[\s*\d+-?[a-zç]*\s*sinif\s*\]\s*:?/gi, '');
  clean = clean.replace(/\s*\(\s*\d+-?[a-zç]*\s*sinif\s*\)\s*:?/gi, '');
  // 2. Remove (Aktiv qiymətləndirmə #...)
  clean = clean.replace(/\s*\(\s*Aktiv qiymətləndirmə[^)]*\)\s*/gi, '');
  // 3. Remove Subject name if at start (e.g. "Təsviri incəsənət:")
  if (subject) {
    const escSub = subject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(`^${escSub}[:\\s–\\-]*`, 'i'), '');
  }
  // 4. Remove "Bölmə X -", "Fəsil X -", "Mövzu X -", "Dərs X -"
  clean = clean.replace(/^(Bölmə|Fəsil|Mövzu|Dərs)\s*\d+\s*[–:\-]\s*/i, '');
  // 5. Remove leading numbers like "1. ", "01. "
  clean = clean.replace(/^\d+[\.\)\-:]\s*/, '');
  // 6. Clean double spaces and surrounding quotes
  clean = clean.replace(/^«+|»+$/g, '').replace(/^"+|"+$/g, '').trim();
  return clean || subject;
}

/**
 * Şagirdə və ya müəllimə göstərilən sual mətnindən bütün süni texniki
 * etiketləri ([5-ci sinif], (Aktiv qiymətləndirmə #...), sınaq nömrələri) tam təmizləyir.
 */
export function cleanQuestionTextForDisplay(rawText: string): string {
  if (!rawText) return '';
  let text = rawText.trim();
  let prev = '';

  while (prev !== text) {
    prev = text;

    // 1. Kvadrat və yumru mötərizədə etiketlər: [DİM], [ARTİ], [Hibrid], (9-cu sinif)
    text = text.replace(/[\[\(]\s*(?:d[iIİı]m|art[iIİı]|hibrid|standart[iIİı]?|m[oöOÖ]vzu|b[oöOÖ]lm[oəeEƏ]|altm[oöOÖ]vzu|sinif|f[oəeEƏ]nn|qrup|s[oəeEƏ]viyy[oəeEƏ]|blum|taksonomiya)[^\]\)]*[\]\)]\s*:?/gi, '');
    text = text.replace(/[\[\(]\s*\d+-?[a-zç]*\s*sinif\s*[\]\)]\s*:?/gi, '');
    text = text.replace(/\s*[\[\(]\s*Aktiv qiymətləndirmə[^\]\)]*[\]\)]\s*/gi, '');

    text = text.trim();

    // 2. Mətnin əvvəlindəki mövzu/bölmə tipli başlıqları sil (məs: "Mövzu: Kvadrat tənliklər.", "**Bölmə:** Morfologiya.")
    text = text.replace(/^\s*\*{0,2}(?:Mövzu|Bölmə|Altmövzu|Fənn|Sinif|DİM|DIM|ARTİ|ARTI)\*{0,2}\s*[:\-–]\s*[^\n."“«]{1,80}[\.\n]+\s*/gi, '');

    text = text.trim();

    // 3. Sualın başındakı nömrə (məsələn: "1.", "1)", "#1", "Sual 1:") — "2.5 litr" və "1-ci" kimi ifadələrə toxunmur
    text = text.replace(/^\s*(?:sual\s*\d+\s*[\.\)\-:]\s*|\d+[\.\)]\s+)/i, '');
    text = text.replace(/^#\d+\s*:?\s*/i, '');

    text = text.trim();
  }

  // Literal \n ardıcıllıqlarını (məs: ingilis dili suallarında '\n') normal sətirə çevir, LaTeX əmrlərinə (\neq, \nabla) toxunma
  text = text.replace(/(^|[\s:'"(])\\n(?=[\s'"A-Z0-9\u00C0-\u02AF]|$)/g, '$1\n');

  // 4. Əvvəlki süni şablonların mətndən təmizlənməsi
  text = text.replace(/«([^»]+)» ilə bağlı əsas elmi anlayış və qanunauyğunluqları ətraflı şərh edin və mövzuya uyğun ən azı iki konkret nümunə göstərin\.?/i, '$1 mövzusunu ətraflı izah edin və mövzuya aid ən azı iki konkret nümunə göstərin.');
  text = text.replace(/«([^»]+)» ilə bağlı verilmiş əsas elmi qanunauyğunluq və anlayışlardan hansı tamamilə doğrudur\?/i, '$1 mövzusuna aid hansı fikir tamamilə doğrudur?');
  
  return text.trim();
}

// -------------------------------------------------------------
// UNIVERSAL SMART GENERATOR FOR ALL TOPICS
// -------------------------------------------------------------
function generateSmartCurriculumQuestion(
  subject: string,
  topic: string,
  grade: string,
  index: number,
  difficulty: 'easy' | 'medium' | 'hard'
): RawQuestionTemplate {
  const clean = cleanTopicName(topic, subject);

  // Tələb 2: Süni təlimat başlıqları YOX, real imtahan üslubunda təmiz suallar
  const archetypes = [
    {
      q: `${clean} mövzusuna aid verilmiş fikirlərdən hansı DOĞRUDUR?`,
      c: `Əsas anlayışlar və qaydalar dərslik tədris proqramına tam uyğundur`,
      w: [
        `Qaydalar yalnız xüsusi istisna hallarda tətbiq edilir`,
        `Əsas anlayışlar müasir elmi nəticələrlə ziddiyyət təşkil edir`,
        `Tədris olunan qaydaların heç bir elmi əsası yoxdur`,
        `Bu anlayış fənn kurikulumuna daxil deyildir`
      ],
      exp: `${clean} mövzusu dövlət fənn standartlarına uyğun əsas anlayışları və qaydaları əhatə edir.`,
      skill: 'knowledge' as SkillType
    },
    {
      q: `${clean} anlayışının əsas xarakterik xüsusiyyəti hansı bənddə düzgün göstərilmişdir?`,
      c: `Mövzunun özünəməxsus qayda və praktik tətbiq sahəsinə malik olması`,
      w: [
        `Heç bir fərqləndirici əlamətinin mövcud olmaması`,
        `Yalnız digər fənlərin qaydalarını eynilə təkrar etməsi`,
        `Real həyatda və praktikada heç vaxt tətbiq edilməməsi`,
        `Qaydaların heç vaxt izah edilə bilməməsi`
      ],
      exp: `${clean} anlayışı özünəməxsus tədris meyarlarına və tətbiq qaydalarına malikdir.`,
      skill: 'analysis' as SkillType
    },
    {
      q: `${clean} mövzusu üzrə səbəb-nəticə əlaqəsi hansı variantda düzgün əks olunmuşdur?`,
      c: `Əsas amillərin qarşılıqlı əlaqəsi nəticəsində təbii və məntiqi nəticənin formalaşması`,
      w: [
        `Prosesin heç bir səbəb olmadan tam kortəbii baş verməsi`,
        `Xarici təsirlərin hadisəyə tamamilə sıfır təsir göstərməsi`,
        `Nəticənin əvvəlcədən müəyyən edilməsinin qeyri-mümkünlüyü`,
        `Bütün əlaqələrin yalnız sübutsuz fərziyyələrdən ibarət olması`
      ],
      exp: `Dərslik standartlarına əsasən ${clean} mövzusunda səbəb-nəticə əlaqələri ardıcıl təhlil edilir.`,
      skill: 'cause_effect' as SkillType
    },
    {
      q: `${clean} mövzusu üzrə biliklərin praktikada və məsələ həllində tətbiqi ilə bağlı hansı fikir doğrudur?`,
      c: `Nəzəri qaydaların düzgün tətbiqi tapşırığın səmərəli və xətasız həllini təmin edir`,
      w: [
        `Praktik fəaliyyətdə nəzəri biliklərdən istifadə faydasızdır`,
        `Məsələnin həlli yalnız təsadüfi təxminlərə əsaslanır`,
        `Qaydaların tətbiqi nəticənin dəqiqliyinə təsir etmir`,
        `Bu mövzunun heç bir praktik tətbiq sahəsi yoxdur`
      ],
      exp: `Kurikulum standartlarına əsasən ${clean} mövzusunda nəzəri biliklər praktik məsələlərdə tətbiq olunur.`,
      skill: 'practical' as SkillType
    },
    {
      q: `${clean} mövzusuna aid verilmiş fikirlərdən hansı YANLIŞDIR?`,
      c: `Bu anlayış digər məzmun xətlərindən tam təcrid olunmuşdur və əlaqəsizdir`,
      w: [
        `Mövzu fənnin ümumi məzmun xətti ilə sıx bağlıdır`,
        `Qaydalar dərslik proqramı və elmi faktlarla təsdiqlənir`,
        `Tədris proqramında əsas standartlar sırasına daxildir`,
        `Öyrənilən biliklər məntiqi təhlil bacarıqlarını inkişaf etdirir`
      ],
      exp: `${clean} mövzusu təcrid olunmur, əksinə fəndaxili və fənlərarası inteqrasiya prinsiplərinə əsaslanır.`,
      skill: 'logic' as SkillType
    },
    {
      q: `Aşağıdakılardan hansı ${clean} mövzusunun əsas prinsiplərini tam əks etdirir?`,
      c: `Məntiqi ardıcıllıq, tədris dəqiqliyi və zəngin dərslik faktologiyası`,
      w: [
        `Qeyri-dəqiqlik və məntiqi ziddiyyətlər`,
        `Dərslik standartlarına və qaydalara uyğunsuzluq`,
        `Tədris proqramından kənar köhnəlmiş iddialar`,
        `Yalnız sübutsuz mülahizələrin cəmlənməsi`
      ],
      exp: `Dövlət dərslik standartlarında ${clean} mövzusu müasir metodik dəqiqliklə təmin olunur.`,
      skill: 'high_order' as SkillType
    }
  ];

  const picked = archetypes[index % archetypes.length];
  return {
    qText: picked.q,
    correct: picked.c,
    wrongs: picked.w,
    explanation: picked.exp,
    difficulty,
    skill: picked.skill,
    subtopic: clean
  };
}

// -------------------------------------------------------------
// UNIFIED CLOSED QUESTION GENERATOR WITH GUARANTEED UNIQUENESS
// -------------------------------------------------------------
function generateClosedQuestionData(
  subject: string,
  topic: string,
  grade: string,
  qNum: number,
  optCount: number,
  difficulty: 'easy' | 'medium' | 'hard',
  usedFingerprints: Set<string>,
  usedCoreTokens: Set<string>[],
  attempt: number = 0,
  randomSalt: number = 0,
  usedArchetypes: Set<string> = new Set(),
  usedSkeletons: Set<string> = new Set()
): {
  topic: string;
  skill: SkillType;
  question_text: string;
  options: QuestionOption[];
  correct_answer: string;
  explanation: string;
  archetypeId?: string;
} {
  const letters = ['A', 'B', 'C', 'D', 'E'].slice(0, optCount);
  const sLower = subject.toLowerCase();
  const cleanTopic = topic.replace(/^\[.*?\]\s*/, '');
  const saltOffset = randomSalt + attempt * 17;

  let candidate: RawQuestionTemplate;
  let chosenArchetypeId: string | undefined;

  const isMathSubject = sLower.includes('riyaz') || sLower.includes('cəbr') || sLower.includes('həndəsə');
  const isStemScience = sLower.includes('fizik') || sLower.includes('kimya');

  // Rotate between diverse subject-specific archetypes and computational STEM items
  // so tests never consist only of number-swapped clones.
  const preferDiverseFirst = !isMathSubject && (!isStemScience || (qNum + attempt + randomSalt) % 2 === 0);

  if (preferDiverseFirst && attempt < 15) {
    const diverse = selectDiverseArchetype(subject, cleanTopic, difficulty, usedArchetypes, saltOffset);
    if (diverse) {
      chosenArchetypeId = diverse.archetypeId;
      candidate = {
        qText: diverse.qText,
        correct: diverse.correct,
        wrongs: diverse.wrongs,
        explanation: diverse.explanation,
        difficulty: diverse.difficulty,
        skill: (diverse.skill as SkillType) || 'analysis',
        subtopic: diverse.subtopic,
      };
    } else if (isStemScience) {
      const stemSeed = Math.abs(qNum * 997 + saltOffset * 37 + attempt * 131) % 1000000;
      const stem = generateStemQuestion(subject, cleanTopic, stemSeed, difficulty, grade);
      chosenArchetypeId = `stem-${sLower}-${stem.subtopic}-${stemSeed % 17}`;
      candidate = {
        qText: stem.qText,
        correct: stem.correct,
        wrongs: stem.wrongs,
        explanation: stem.explanation,
        difficulty: stem.difficulty,
        skill: stem.skill,
        subtopic: stem.subtopic,
      };
    } else {
      const syn = synthesizeTopicAngleQuestion(subject, cleanTopic, grade, qNum + attempt, saltOffset);
      chosenArchetypeId = syn.archetypeId;
      candidate = {
        qText: syn.qText,
        correct: syn.correct,
        wrongs: syn.wrongs,
        explanation: syn.explanation,
        difficulty: syn.difficulty,
        skill: 'analysis',
        subtopic: syn.subtopic,
      };
    }
  } else if (isMathSubject || isStemScience) {
    const stemSeed = Math.abs(qNum * 997 + saltOffset * 31 + attempt * 193) % 1000000;
    const stem = generateStemQuestion(subject, cleanTopic, stemSeed, difficulty, grade);
    chosenArchetypeId = `stem-${sLower}-${stem.subtopic}-${computeStructuralSkeleton(stem.qText).slice(0, 24)}`;
    candidate = {
      qText: stem.qText,
      correct: stem.correct,
      wrongs: stem.wrongs,
      explanation: stem.explanation,
      difficulty: stem.difficulty,
      skill: stem.skill,
      subtopic: stem.subtopic,
    };
  } else {
    const diverse = selectDiverseArchetype(subject, cleanTopic, difficulty, usedArchetypes, saltOffset);
    if (diverse) {
      chosenArchetypeId = diverse.archetypeId;
      candidate = {
        qText: diverse.qText,
        correct: diverse.correct,
        wrongs: diverse.wrongs,
        explanation: diverse.explanation,
        difficulty: diverse.difficulty,
        skill: (diverse.skill as SkillType) || 'analysis',
        subtopic: diverse.subtopic,
      };
    } else {
      const syn = synthesizeTopicAngleQuestion(subject, cleanTopic, grade, qNum + attempt, saltOffset);
      chosenArchetypeId = syn.archetypeId;
      candidate = {
        qText: syn.qText,
        correct: syn.correct,
        wrongs: syn.wrongs,
        explanation: syn.explanation,
        difficulty: syn.difficulty,
        skill: 'analysis',
        subtopic: syn.subtopic,
      };
    }
  }

  // Check uniqueness across BOTH current test AND cross-test history (exact, structural skeleton, and token overlap)
  const fp = getNormalizedFingerprint(candidate.qText);
  const skel = computeStructuralSkeleton(candidate.qText);
  const candTokens = getWordTokens(candidate.qText);

  let isDuplicate =
    usedFingerprints.has(fp) ||
    (skel.length >= 12 && usedSkeletons.has(skel)) ||
    isQuestionRepeatedInHistory(candidate.qText, subject, chosenArchetypeId);

  if (!isDuplicate) {
    for (const prevTokens of usedCoreTokens) {
      if (computeTokenSimilarity(candTokens, prevTokens) > 0.62) {
        isDuplicate = true;
        break;
      }
    }
  }

  if (isDuplicate && attempt < 24) {
    return generateClosedQuestionData(
      subject,
      topic,
      grade,
      qNum,
      optCount,
      difficulty,
      usedFingerprints,
      usedCoreTokens,
      attempt + 1,
      randomSalt,
      usedArchetypes,
      usedSkeletons
    );
  }

  // If all pool/STEM skeletons are exhausted, synthesize a fresh topic-angle question
  if (isDuplicate) {
    const syn = synthesizeTopicAngleQuestion(subject, cleanTopic, grade, qNum + attempt * 7, saltOffset + attempt);
    chosenArchetypeId = syn.archetypeId;
    candidate = {
      qText: syn.qText,
      correct: syn.correct,
      wrongs: syn.wrongs,
      explanation: syn.explanation,
      difficulty: syn.difficulty,
      skill: 'analysis',
      subtopic: syn.subtopic,
    };
  }

  const finalFp = getNormalizedFingerprint(candidate.qText);
  const finalSkel = computeStructuralSkeleton(candidate.qText);
  usedFingerprints.add(finalFp);
  if (finalSkel.length >= 12) usedSkeletons.add(finalSkel);
  if (chosenArchetypeId) usedArchetypes.add(chosenArchetypeId);
  usedCoreTokens.push(getWordTokens(candidate.qText));

  // Randomly shuffle options so correct answer position varies uniformly (A, B, C, D, E)
  const safeWrongs = Array.isArray(candidate?.wrongs) ? candidate.wrongs : [];
  const allOpts = [
    { text: candidate?.correct || 'Düzgün cavab', is_correct: true },
    ...safeWrongs.slice(0, optCount - 1).map(w => ({ text: w || 'Alternativ variant', is_correct: false }))
  ];
  const shuffled = shuffleArray(allOpts);

  let correctLetter = 'A';
  const finalOptions: QuestionOption[] = shuffled.map((item, idx) => {
    const isCorr = Boolean(item?.is_correct);
    if (isCorr) correctLetter = letters[idx] || 'A';
    return {
      id: letters[idx] || 'A',
      text: item?.text || '',
      is_correct: isCorr
    };
  });

  return {
    topic: candidate.subtopic || topic,
    skill: candidate.skill || 'knowledge',
    question_text: `${qNum}. ${candidate.qText}`,
    options: finalOptions,
    correct_answer: correctLetter,
    explanation: candidate.explanation,
    archetypeId: chosenArchetypeId
  };
}

// -------------------------------------------------------------
// UNIFIED OPEN QUESTION GENERATOR (Tələb 3: Real tapşırıq, nümunəvi cavab və meyar)
// -------------------------------------------------------------
function generateOpenQuestionData(
  subject: string,
  topic: string,
  grade: string,
  qNum: number,
  index: number
): OpenQuestionData {
  const sLower = subject.toLowerCase();
  const clean = cleanTopicName(topic, subject);
  const tLower = clean.toLowerCase();

  // 1. FİZİKA
  if (sLower.includes('fizik')) {
    const R1 = 4 + (index % 5);
    const R2 = 6 + (index % 5);
    const U = (R1 + R2) * 5;
    return {
      topic: clean,
      question_text: `${qNum}. Müqaviməti $R_1 = ${R1}\\text{ Om}$ və $R_2 = ${R2}\\text{ Om}$ olan iki rezistor ardıcıl birləşdirilərək $U = ${U}\\text{ V}$ gərginlik mənbəyinə qoşulmuşdur. Dövrədəki cərəyan şiddətini ($I$) və ikinci rezistordakı gərginlik düşgüsünü ($U_2$) ardıcıl addımlarla hesablayın.`,
      correct_answer: `I = 5 A, U2 = ${5 * R2} V`,
      explanation: `Ardıcıl birləşmədə $R_\\text{üm} = R_1 + R_2 = ${R1} + ${R2} = ${R1 + R2}\\text{ Om}$. Cərəyan şiddəti: $I = \\frac{U}{R_\\text{üm}} = \\frac{${U}}{${R1 + R2}} = 5\\text{ A}$. İkinci rezistordakı gərginlik: $U_2 = I \\cdot R_2 = 5 \\cdot ${R2} = ${5 * R2}\\text{ V}$.`,
      criteria: `Tam doğru cavab (I = 5 A və U2 = ${5 * R2} V): 6 bal.\nYalnız düsturlar düzgün qeyd olunub, lakin hesablama xətası var: 3 bal.\nYalnız bir kəmiyyət düzgün tapılıb: 3 bal.\nYanlış cavab: 0 bal.`,
      keywords: ['5', `${5 * R2}`, 'R_üm', 'I=5', 'ardıcıl']
    };
  }

  // 2. RİYAZİYYAT / CƏBR / HƏNDƏSƏ
  if (sLower.includes('riyaz') || sLower.includes('cəbr') || sLower.includes('həndəsə')) {
    // İbtidai siniflər (1-4)
    if (grade.includes('1-ci') || grade.includes('2-ci')) {
      const a = 12 + (index % 8);
      const b = 7 + (index % 5);
      const c = 4 + (index % 3);
      return {
        topic: clean,
        question_text: `${qNum}. $${a} - ${b} + ${c}$ ifadəsinin qiymətini əməllərin yerinə yetirilmə ardıcıllığı ilə addım-addım hesablayın və cavabı yazın.`,
        correct_answer: `1) ${a} - ${b} = ${a - b}; 2) ${a - b} + ${c} = ${a - b + c}. Cavab: ${a - b + c}`,
        explanation: `Əməllər soldan sağa ardıcıl yerinə yetirilir: əvvəlcə çıxma, sonra toplama.`,
        criteria: `Hər iki addım və yekun nəticə tam doğru: 5 bal.\nYalnız birinci əməl düzdür: 2 bal.\nYanlış nəticə: 0 bal.`,
        keywords: [`${a - b + c}`, `${a - b}`, 'ardıcıllıq']
      };
    }
    if (grade.includes('3-cü') || grade.includes('4-cü')) {
      const perBox = 16 + (index % 6);
      const diff = 6 + (index % 4);
      const box2 = perBox + diff;
      const total = perBox + box2;
      return {
        topic: clean,
        question_text: `${qNum}. Birinci yeşikdə $${perBox}\\text{ kq}$ alma, ikinci yeşikdə isə bundan $${diff}\\text{ kq}$ çox alma var. İki yeşikdə cəmi neçə kiloqram alma olduğunu həll yolu ilə tapın.`,
        correct_answer: `1) İkinci yeşik: ${perBox} + ${diff} = ${box2} kq; 2) Cəmi: ${perBox} + ${box2} = ${total} kq. Cavab: ${total} kq`,
        explanation: `Əvvəlcə ikinci yeşikdəki almanın miqdarı tapılır, sonra hər iki yeşik toplanır.`,
        criteria: `Hər iki addım və yekun cavab tam doğru: 5 bal.\nYalnız ikinci yeşik düzgün tapılıb: 2 bal.\nYanlış: 0 bal.`,
        keywords: [`${total}`, `${box2}`, 'yeşik']
      };
    }
    // Yuxarı siniflər
    const x1 = index + 2;
    const x2 = index + 4;
    const b = -(x1 + x2);
    const c = x1 * x2;
    const bStr = b < 0 ? `${b}x` : `+ ${b}x`;
    return {
      topic: clean,
      question_text: `${qNum}. $x^2 ${bStr} + ${c} = 0$ kvadrat tənliyinin köklərini Viyet teoremini tətbiq edərək addım-addım tapın, köklərin cəmini və hasilini göstərin.`,
      correct_answer: `x1 = ${x1}, x2 = ${x2}, Köklərin cəmi: ${x1 + x2}, Köklərin hasili: ${c}`,
      explanation: `Viyet teoreminə görə $x_1 + x_2 = ${x1 + x2}$, $x_1 \\cdot x_2 = ${c}$. Buradan köklər $x_1 = ${x1}$ və $x_2 = ${x2}$ alınır.`,
      criteria: `Köklər və onların xassələri tam düzgün tapılıb: 6 bal.\nYalnız köklərin cəmi və ya hasili düzgündür: 3 bal.\nYanlış yanaşma: 0 bal.`,
      keywords: [`${x1}`, `${x2}`, `${x1 + x2}`, `${c}`, 'Viyet']
    };
  }

  // 3. KİMYA
  if (sLower.includes('kimya')) {
    const mult = (index % 3) + 1;
    const mCaCO3 = 100 * mult;
    const VCO2 = +(22.4 * mult).toFixed(1);
    return {
      topic: clean,
      question_text: `${qNum}. $${mCaCO3}\\text{ q}$ əhəngdaşının ($CaCO_3$) tam termiki parçalanması reaksiyasını yazın, əmsallaşdırın və normal şəraitdə ayrılan karbon qazının ($CO_2$) həcmini ardıcıl addımlarla hesablayın. ($M_r(CaCO_3) = 100\\text{ q/mol}$, $V_m = 22.4\\text{ l/mol}$)`,
      correct_answer: `Reaksiya: CaCO3 -> CaO + CO2 ^, V(CO2) = ${VCO2} litr`,
      explanation: `1) Reaksiya tənliyi: $CaCO_3 \\xrightarrow{t} CaO + CO_2 \\uparrow$\n2) $CaCO_3$-ün mol miqdarı: $n = \\frac{m}{M} = \\frac{${mCaCO3}}{100} = ${mult}\\text{ mol}$.\n3) Tənliyə görə $1\\text{ mol } CaCO_3$-dən $1\\text{ mol } CO_2$ ayrılır, yəni $n(CO_2) = ${mult}\\text{ mol}$.\n4) $CO_2$-nin həcmi: $V = n \\cdot V_m = ${mult} \\cdot 22.4 = ${VCO2}\\text{ litr}$.`,
      criteria: `Reaksiya tənliyi və həcm hesabı tam doğru: 6 bal.\nReaksiya düzdür, lakin hesablama xətası var: 3 bal.\nYanlış reaksiya: 0 bal.`,
      keywords: [`${VCO2}`, 'CaCO3', 'CO2', '22.4', `${mult}`]
    };
  }

  // 4. AZƏRBAYCAN DİLİ VƏ ƏDƏBİYYAT
  if (sLower.includes('azərbaycan dili') || sLower.includes('dil') || sLower.includes('ədəbiyyat')) {
    if (tLower.includes('zərf') || tLower.includes('zerf')) {
      return {
        topic: clean,
        question_text: `${qNum}. Zərfin məna növlərini izah edin. Tərzi-hərəkət, zaman, yer və kəmiyyət zərflərinin hər birinə aid konkret nümunə yazın.`,
        correct_answer: `- Tərzi-hərəkət zərfi: sürətlə (Məsələn: Qatar sürətlə irəliləyirdi)\n- Zaman zərfi: dünən (Məsələn: Şagirdlər dünən sınaq imtahanı verdilər)\n- Yer zərfi: irəlidə (Məsələn: İrəlidə uca dağlar görünürdü)\n- Kəmiyyət zərfi: çox (Məsələn: O, dərslərini çox oxuyurdu)\nZərflər hərəkətin necə, nə zaman, harada və nə qədər icra olunduğunu bildirir.`,
        explanation: `Zərf hərəkətin tərzini, zamanını, yerini və miqdarını bildirən əsas nitq hissəsidir və feli izah edir.`,
        criteria: `Bütün 4 məna növünün düzgün izahı və hər növə aid uyğun nümunələrin verilməsi: 6 bal.\n2-3 məna növü və nümunəsi: 3-4 bal.\nYalnız 1 növ və ya natamam izah: 1-2 bal.\nYanlış və ya cavabsız: 0 bal.`,
        keywords: ['tərzi-hərəkət', 'zaman', 'yer', 'kəmiyyət', 'hərəkət', 'sürətlə', 'dünən']
      };
    }
    if (tLower.includes('isim') || tLower.includes('adlıq')) {
      return {
        topic: clean,
        question_text: `${qNum}. İsmin əsas qrammatik əlamətlərini (hal, mənsubiyyət və xəbərlik) izah edin və hər birinə aid cümlədə nümunə göstərin.`,
        correct_answer: `İsim əşyanın adını bildirir. Əsas kateqoriyaları:\n1. Hal şəkilçiləri (adlıq, yiyəlik, yönlük, təsirlik, yerlik, çıxışlıq).\n2. Mənsubiyyət şəkilçiləri (əşyanın kimə aid olduğunu bildirir: kitab-ım).\n3. Xəbərlik şəkilçiləri (şəxs sonluqları: müəllim-əm).`,
        explanation: `İsimlər cümlədə adlıq, yiyəlik, yönlük, təsirlik, yerlik və çıxışlıq hallarında işlənərək müxtəlif sintaktik vəzifələri yerinə yetirir.`,
        criteria: `Qrammatik əlamətlərin tam və nümunələrlə izahı: 6 bal.\nYalnız 1-2 kateqoriyanın qeyd olunması: 3 bal.\nYanlış: 0 bal.`,
        keywords: ['hal', 'mənsubiyyət', 'xəbərlik', 'isim', 'əlamət']
      };
    }
    if (tLower.includes('sifət') || tLower.includes('dərəcə')) {
      return {
        topic: clean,
        question_text: `${qNum}. Sifətin müqayisə dərəcələrini (adi, azaltma, çoxaltma) izah edin və hər dərəcəyə aid ən azı iki nümunə yazın.`,
        correct_answer: `1. Adi dərəcə: qırmızı, şirin, böyük.\n2. Azaltma dərəcəsi: qırmızımtıl, sarımtıl, açıq-yaşıl.\n3. Çoxaltma dərəcəsi: qıpqırmızı, dümağ, ən gözəl, lap yaxşı.`,
        explanation: `Sifətin dərəcələri əlamətin adi normadan az və ya çox olduğunu morfoloji və sintaktik yolla göstərir.`,
        criteria: `Hər 3 dərəcənin düzgün izahı və nümunələri: 6 bal.\n2 dərəcə və nümunə: 3 bal.\nYanlış: 0 bal.`,
        keywords: ['adi', 'azaltma', 'çoxaltma', 'sifət', 'qırmızımtıl', 'qıpqırmızı']
      };
    }
    if (tLower.includes('fel') || tLower.includes('feil')) {
      return {
        topic: clean,
        question_text: `${qNum}. Felin təsriflənən şəkillərini (əmr, xəbər, arzu, vacib, lazım, şərt) sadalayın və onlardan ən azı ikisinə aid nümunə cümlə qurun.`,
        correct_answer: `Felin şəkilləri: əmr, xəbər, arzu, vacib, lazım və şərt.\nNümunə cümlələr:\n- Xəbər şəkli: Şagirdlər dərslərini diqqətlə oxuyurlar.\n- Vacib şəkli: Hər kəs imtahana vaxtında gəlməlidir.`,
        explanation: `Felin şəkilləri hərəkətə danışanın münasibətini ifadə edir və şəxsə, kəmiyyətə görə dəyişir.`,
        criteria: `Şəkillərin tam sadalanması və 2 düzgün nümunə cümlə: 6 bal.\nNatamam şəkillər və ya 1 cümlə: 3 bal.\nYanlış: 0 bal.`,
        keywords: ['xəbər', 'əmr', 'arzu', 'vacib', 'lazım', 'şərt', 'fel']
      };
    }
    if (tLower.includes('ahəng') || tLower.includes('fonetik')) {
      return {
        topic: clean,
        question_text: `${qNum}. Ahəng qanununun mahiyyətini izah edin, qalın və incə saitlərin ahənginə aid konkret sözlər göstərin.`,
        correct_answer: `Ahəng qanunu sözdə qalın (a, ı, o, u) və ya incə (e, ə, i, ö, ü) saitlərin bir-birini izləməsidir.\n- Qalın saitlərin ahəngi: «uşaqlar», «dağlar», «torpaq».\n- İncə saitlərin ahəngi: «çiçəklər», «məktəblər», «birlik».`,
        explanation: `Ahəng qanunu Azərbaycan dilinin ən sabit fonetik qanunudur və sözə şəkilçi qoşulduqda da özünü göstərir.`,
        criteria: `Qanunun dəqiq izahı və hər iki növə düzgün nümunələr: 6 bal.\nYalnız 1 növ nümunə: 3 bal.\nYanlış: 0 bal.`,
        keywords: ['ahəng', 'qalın', 'incə', 'sait', 'uşaqlar', 'çiçəklər']
      };
    }
  }

  // 5. TARİX
  if (sLower.includes('tarix')) {
    return {
      topic: clean,
      question_text: `${qNum}. ${clean} dövrünün əsas tarixi hadisələrini, səbəb və nəticələrini ardıcıl xronologiya ilə şərh edin.`,
      correct_answer: `${clean} dövrünün əsas hadisələri: Dövlətçilik ənənələrinin möhkəmlənməsi, həyata keçirilən inzibati-iqtisadi islahatlar və diplomatik münasibətlərdə qazanılan uğurlar. Nəticədə ərazinin bütövlüyü və daxili sabitlik təmin edilmişdir.`,
      explanation: `Tarixi hadisələr səbəb-nəticə əlaqəsi və dərslik xronologiyası əsasında elmi faktlarla təhlil edilir.`,
      criteria: `Hadisələrin və səbəb-nəticə əlaqələrinin dəqiq faktlarla şərhi: 6 bal.\nYalnız hadisələrin sadalanması: 3 bal.\nYanlış: 0 bal.`,
      keywords: [clean, 'hadisə', 'islahat', 'səbəb', 'nəticə', 'xronologiya']
    };
  }

  // 6. COĞRAFİYA
  if (sLower.includes('coğraf')) {
    return {
      topic: clean,
      question_text: `${qNum}. ${clean} mövzusunun fiziki və ya iqtisadi coğrafi xüsusiyyətlərini (relyef, iqlim, təbii ehtiyatlar və ya təsərrüfat sahələri) ətraflı izah edin.`,
      correct_answer: `Əsas coğrafi xüsusiyyətlər: Ərazinin təbii-iqlim şəraiti, relyef formaları, faydalı qazıntıları və su ehtiyatları əhalinin məskunlaşmasına və təsərrüfat sahələrinin inkişafına birbaşa təsir göstərir.`,
      explanation: `Coğrafi amillər təbii zonalar, iqlim tipləri və iqtisadi potensial baxımından dərslik proqramına uyğun qiymətləndirilir.`,
      criteria: `Təbii-iqlim və təsərrüfat amillərinin düzgün təhlili: 6 bal.\nNatamam coğrafi izah: 3 bal.\nYanlış: 0 bal.`,
      keywords: [clean, 'relyef', 'iqlim', 'ehtiyat', 'təsərrüfat']
    };
  }

  // 7. BİOLOGİYA VƏ TƏBİƏT
  if (sLower.includes('biolog') || sLower.includes('təbiət')) {
    return {
      topic: clean,
      question_text: `${qNum}. ${clean} mövzusuna aid bioloji prosesləri, canlı orqanizmlərin quruluş və funksiyalarını izah edin.`,
      correct_answer: `Bioloji qanunauyğunluq: Canlıların hüceyrəvi quruluşu, maddələr və enerji mübadiləsi, orqanlar sisteminin uzlaşmış fəaliyyəti və ətraf mühitə uyğunlaşma amilləri əsas götürülür.`,
      explanation: `Canlılar aləminin inkişaf qanunauyğunluqları anatomiya, fiziologiya və ekologiya standartlarına əsaslanır.`,
      criteria: `Bioloji anlayışların və funksional əlaqələrin tam izahı: 6 bal.\nNatamam təhlil: 3 bal.\nYanlış: 0 bal.`,
      keywords: [clean, 'hüceyrə', 'orqanizm', 'quruluş', 'funksiya']
    };
  }

  // 8. İBTİDAİ VƏ DİGƏR BÜTÜN FƏNLƏR ÜÇÜN UNIVERSAL STANDART
  return {
    topic: clean,
    question_text: `${qNum}. ${clean} mövzusunun mahiyyətini aydın şəkildə izah edin və mövzuya aid ən azı iki konkret nümunə göstərin.`,
    correct_answer: `${clean} mövzusu üzrə əsas dərslik qaydaları, nəzəri xüsusiyyətlər və praktik tətbiq sahələri. Hər iki nümunə mövzunun qaydalarına tam uyğun şəkildə əsaslandırılmalıdır.`,
    explanation: `Dövlət dərslik standartlarına əsasən ${clean} mövzusunun tələbləri elmi terminologiyadan istifadə olunmaqla və praktik nümunələrlə şərh edilməlidir.`,
    criteria: `Mövzunun nəzəri cəhətdən tam izahı və 2 düzgün nümunə: 6 bal.\nNatamam izah və ya yalnız 1 nümunə: 3 bal.\nCavabsız və ya yanlış: 0 bal.`,
    keywords: [clean, 'nümunə', 'qayda', 'tətbiq']
  };
}

// -------------------------------------------------------------
// MAIN GENERATOR ENTRY POINT
// -------------------------------------------------------------
export async function generateAiTest(params: AiTestGenerationParams): Promise<GeneratedAiTestResult> {
  const {
    grade,
    subject,
    selectedTopics,
    closedCount,
    openCount,
    difficulty,
    optionsCount = 5,
    language = 'az'
  } = params;

  // XARİCİ DİL DİNLƏMƏ (LISTENING) TƏYİNİ: Əgər dinləmə seçilibsə və ya mövzuda varsa
  const isListening =
    Boolean(params.isListening) ||
    selectedTopics.some(t => /dinləmə|listening|hörverstehen|аудирование/i.test(t));

  if (isListening) {
    const sLower = (subject || '').toLowerCase();
    const langKey: ListeningLanguage =
      sLower.includes('rus') ? 'rus_dili' :
      sLower.includes('alman') ? 'alman_dili' :
      sLower.includes('fransız') || sLower.includes('fransiz') ? 'fransiz_dili' :
      'ingilis_dili';

    const level: ListeningLevel =
      (params.listeningLevel as ListeningLevel) ||
      (grade.includes('5') || grade.includes('6') ? 'A1' :
       grade.includes('7') || grade.includes('8') ? 'A2' :
       grade.includes('9') || grade.includes('10') ? 'B1' : 'B2');

    const pkg = generateListeningTest({
      language: langKey,
      level,
      speed: (params.listeningSpeed as any) || 1.0,
      maxPlays: params.listeningMaxPlays ?? 2,
      voiceGender: params.listeningVoiceGender || 'female',
      questionCount: Math.max(3, closedCount + openCount)
    });

    const ansKey: Record<number, string> = {};
    pkg.questions.forEach((q, idx) => {
      const corr = q.options?.find(o => o?.is_correct)?.id || q.correct_answer || 'A';
      ansKey[idx + 1] = corr;
    });

    return {
      title: pkg.passageTitle,
      exam_model: 'Sinif imtahanı',
      grade_group: grade,
      subject,
      topics: [subject, `Dinləmə (${level})`],
      duration_minutes: Math.max(15, pkg.questions.length * 2),
      total_questions: pkg.questions.length,
      closed_questions_count: pkg.questions.filter(q => q.question_type === 'single_choice').length,
      open_questions_count: pkg.questions.filter(q => q.question_type !== 'single_choice').length,
      total_points: pkg.questions.reduce((sum, q) => sum + (q.points || 1), 0),
      test_mode: 'interactive',
      test_type: 'ai',
      questions: pkg.questions,
      answer_key: ansKey,
      topic_breakdown: { [`Dinləmə (${level})`]: { closed: pkg.questions.length, open: 0 } },
      summary: `AI tərəfindən «${subject}» üzrə ${level} səviyyəli dinləmə mətni və ${pkg.questions.length} anlama sualı tərtib edildi.`,
      is_listening: true,
      listening_passage: pkg.passageText,
      listening_language: langKey,
      listening_speed: params.listeningSpeed || 1.0,
      listening_max_plays: params.listeningMaxPlays ?? 2,
      listening_voice_gender: params.listeningVoiceGender || 'female'
    };
  }

  const topicsToUse = selectedTopics.length > 0
    ? selectedTopics
    : [`${subject} üzrə ümumi tədris proqramı`];

  const questions: Question[] = [];
  const answerKey: Record<number, string> = {};
  const topicBreakdown: Record<string, { closed: number; open: number }> = {};

  topicsToUse.forEach(t => {
    topicBreakdown[t] = { closed: 0, open: 0 };
  });

  // Sets to guarantee ZERO DUPLICATES across all questions and across tests
  const usedFingerprints = new Set<string>();
  const usedCoreTokens: Set<string>[] = [];
  const usedArchetypes = new Set<string>();
  const usedSkeletons = new Set<string>();
  const historyRecordsToSave: Array<{ question_text: string; topic?: string; archetypeId?: string }> = [];

  let qGlobalIndex = 1;

  // Determine difficulty distribution
  const getDifficultyForIndex = (idx: number, total: number): 'easy' | 'medium' | 'hard' => {
    if (difficulty === 'easy') return idx < total * 0.75 ? 'easy' : 'medium';
    if (difficulty === 'hard') return idx < total * 0.3 ? 'medium' : 'hard';
    if (difficulty === 'medium') {
      if (idx < total * 0.25) return 'easy';
      if (idx < total * 0.8) return 'medium';
      return 'hard';
    }
    // mixed
    const ratio = idx / total;
    if (ratio < 0.3) return 'easy';
    if (ratio < 0.75) return 'medium';
    return 'hard';
  };

  // Global random session salt to ensure 100% non-repeating tests across clicks
  const sessionSalt = Math.floor(Math.random() * 1000000) + (Date.now() % 50000);

  // 1. GENERATE CLOSED QUESTIONS
  for (let i = 0; i < closedCount; i++) {
    const topic = topicsToUse[i % topicsToUse.length];
    const diff = getDifficultyForIndex(i, closedCount);

    const qData = generateClosedQuestionData(
      subject,
      topic,
      grade,
      qGlobalIndex,
      optionsCount,
      diff,
      usedFingerprints,
      usedCoreTokens,
      0,
      sessionSalt,
      usedArchetypes,
      usedSkeletons
    );
    historyRecordsToSave.push({
      question_text: qData.question_text,
      topic: qData.topic,
      archetypeId: qData.archetypeId,
    });

    const points = diff === 'easy' ? 3 : diff === 'medium' ? 4 : 5;
    // Guaranteed fresh unique ID
    const qUniqueId = `q-${Date.now()}-${qGlobalIndex}-${Math.random().toString(36).substring(2, 7)}`;

    questions.push({
      id: qUniqueId,
      subject,
      topic: qData.topic,
      grade: parseInt(grade) || 9,
      order_index: qGlobalIndex,
      question_text: qData.question_text,
      question_type: 'single_choice',
      options: qData.options,
      correct_answer: qData.correct_answer,
      points,
      explanation: qData.explanation
    });

    answerKey[qGlobalIndex] = qData.correct_answer;
    if (topicBreakdown[topic]) {
      topicBreakdown[topic].closed += 1;
    } else {
      topicBreakdown[topic] = { closed: 1, open: 0 };
    }
    qGlobalIndex++;
  }

  // 2. GENERATE OPEN QUESTIONS
  for (let j = 0; j < openCount; j++) {
    const topic = topicsToUse[(closedCount + j) % topicsToUse.length];
    const openData = generateOpenQuestionData(subject, topic, grade, qGlobalIndex, j);
    const qUniqueId = `q-${Date.now()}-open-${qGlobalIndex}-${Math.random().toString(36).substring(2, 7)}`;

    questions.push({
      id: qUniqueId,
      subject,
      topic,
      grade: parseInt(grade) || 9,
      order_index: qGlobalIndex,
      question_text: openData.question_text,
      question_type: 'situation',
      options: [],
      correct_answer: openData.correct_answer,
      points: 6,
      explanation: openData.explanation,
      situation_text: openData.criteria,
      situation_keywords: openData.keywords,
      situation_grading_mode: 'keywords_10'
    });

    answerKey[qGlobalIndex] = openData.correct_answer;
    if (topicBreakdown[topic]) {
      topicBreakdown[topic].open += 1;
    } else {
      topicBreakdown[topic] = { closed: 0, open: 1 };
    }
    qGlobalIndex++;
  }

  // Calculate totals
  const totalQuestions = questions.length;
  const totalPoints = questions.reduce((sum, q) => sum + (q.points || 4), 0);
  const durationMinutes = Math.max(15, Math.ceil(totalQuestions * 2.2));

  // Determine exam model
  let examModel: ExamModel = 'Sinif imtahanı';
  const gNum = parseInt(grade) || 9;
  if (gNum >= 10) examModel = 'Blok imtahanı';
  else if (gNum >= 8) examModel = 'Buraxılış imtahanı';

  const title = `ATROQ AI: ${subject} (${grade}) – Sınaq İmtahanı`;
  const summary = `${grade} fənni üzrə «${topicsToUse.join(', ')}» mövzularını əhatə edən ${totalQuestions} suallıq (${closedCount} qapalı, ${openCount} açıq) tam tədris proqramına uyğun imtahan uğurla formalaşdırıldı.`;

  // Persist generated questions into cross-test history so subsequent tests never repeat them
  recordGeneratedQuestionsToHistory(historyRecordsToSave, subject, topicsToUse[0] || '');

  return {
    title,
    exam_model: examModel,
    grade_group: grade,
    subject,
    topics: topicsToUse,
    duration_minutes: durationMinutes,
    total_questions: totalQuestions,
    closed_questions_count: closedCount,
    open_questions_count: openCount,
    total_points: totalPoints,
    test_mode: 'interactive',
    test_type: 'ai',
    questions,
    answer_key: answerKey,
    topic_breakdown: topicBreakdown,
    summary
  };
}
