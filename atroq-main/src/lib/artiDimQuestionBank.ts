// src/lib/artiDimQuestionBank.ts
// EDUNEX - ARTİ (Təhsil İnstitutu) və DİM (Dövlət İmtahan Mərkəzi) Rəsmi İmtahan Sual Bankı
// 1-11-ci siniflər üzrə kurikulum və qiymətləndirmə standartlarına uyğun zəngin baza

import { Question, QuestionOption, ExamModel } from '../types';

export interface ArtiDimQuestionTemplate {
  id: string;
  source: 'ARTİ' | 'DİM';
  subject: string;
  grade: number;
  exam_model: ExamModel;
  topic: string;
  question_text: string;
  question_type: 'single_choice' | 'open_numerical' | 'situation';
  options: { id: string; text: string; is_correct: boolean }[];
  correct_answer: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points?: number;
}

export const OFFICIAL_ARTI_DIM_QUESTIONS: ArtiDimQuestionTemplate[] = [
  // ==========================================
  // 1. AZƏRBAYCAN DİLİ (ARTİ & DİM Buraxılış / Blok)
  // ==========================================
  {
    id: 'art-aze-001',
    source: 'ARTİ',
    subject: 'Azərbaycan dili',
    grade: 9,
    exam_model: 'Buraxılış imtahanı',
    topic: 'Fonetika və Orfoepiya',
    question_text: 'Hansı cümlədə həm səsartımı, həm də səsdüşümü hadisəsinə uğramış söz işlənmişdir?',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: 'Tələbələr auditoriyaya daxil olduqda müəllim artıq mühazirəyə başlamışdı.', is_correct: false },
      { id: 'B', text: 'Kəndimizdəki füsunkar mənzərə şəhərdən gələnləri valeh etdi.', is_correct: false },
      { id: 'C', text: 'Mətbəə işçiləri qəzetin növbəti nömrəsini vaxtında çapa hazırladılar.', is_correct: true },
      { id: 'D', text: 'O, ailə üzvləri ilə birlikdə istirahətə yollandı.', is_correct: false },
      { id: 'E', text: 'Kitabxananın oxu zalında tam sükut hökm sürürdü.', is_correct: false }
    ],
    correct_answer: 'C',
    explanation: '«Mətbəə» sözünün tələffüzündə ([mətba:]) bir "ə" düşür (səsdüşümü), "a" səsi isə uzanır; «ailə» sözündə isə tələffüz zamanı y səsi artır ([ayilə]). C variantında «mətbəə» və «vaxtında» sözlərində fonetik hadisələr cəmləşib.',
    difficulty: 'medium'
  },
  {
    id: 'art-aze-002',
    source: 'DİM',
    subject: 'Azərbaycan dili',
    grade: 9,
    exam_model: 'Buraxılış imtahanı',
    topic: 'Morfologiya - Əvəzlik və Zərf',
    question_text: '«O, dünən axşam gələnləri böyük səmimiyyətlə qarşıladı» cümləsində hansı nitq hissələri ardıcıllıqla işlənmişdir?',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: 'Şəxs əvəzliyi, zaman zərfi, feli sifət, sifət, isim, fel', is_correct: true },
      { id: 'B', text: 'İşarə əvəzliyi, isim, feli bağlama, sifət, isim, fel', is_correct: false },
      { id: 'C', text: 'Şəxs əvəzliyi, isim, feli sifət, zərf, isim, fel', is_correct: false },
      { id: 'D', text: 'İşarə əvəzliyi, zaman zərfi, feli sifət, zərf, fel', is_correct: false },
      { id: 'E', text: 'Şəxs əvəzliyi, zaman zərfi, feli bağlama, sifət, fel', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: 'O (şəxs əvəzliyi), dünən axşam (zaman zərfi mürəkkəb), gələnləri (feli sifət isimləşib), böyük (sifət), səmimiyyətlə (zərflik mənasında isim+qoşma), qarşıladı (fel).',
    difficulty: 'medium'
  },
  {
    id: 'art-aze-003',
    source: 'ARTİ',
    subject: 'Azərbaycan dili',
    grade: 11,
    exam_model: 'Buraxılış imtahanı',
    topic: 'Mürəkkəb cümlə sintaksisi',
    question_text: 'Hansı cümlə tabeli mürəkkəb cümlədir və budaq cümlə baş cümlədən əvvəl gəlmişdir?',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: 'Məlumdur ki, zəhmət çəkməyən bəhrəsini görə bilməz.', is_correct: false },
      { id: 'B', text: 'Kim çox oxuyarsa, o, imtahanda yüksək nəticə əldə edər.', is_correct: true },
      { id: 'C', text: 'Hava çox soyuq idi, lakin heç kim şikayətlənmirdi.', is_correct: false },
      { id: 'D', text: 'Müəllim daxil olanda hamı ayağa qalxdı.', is_correct: false },
      { id: 'E', text: 'Biz inanırdıq ki, qələbə uzaqda deyil.', is_correct: false }
    ],
    correct_answer: 'B',
    explanation: '«Kim çox oxuyarsa (budaq), o, imtahanda yüksək nəticə əldə edər (baş cümlə)». «-sa,-sə» şərt şəkilçisi və bağlayıcı sözlə bağlanan tabeli cümlələrdə budaq cümlə baş cümlədən əvvəl gəlir.',
    difficulty: 'hard'
  },
  {
    id: 'art-aze-004',
    source: 'ARTİ',
    subject: 'Azərbaycan dili',
    grade: 5,
    exam_model: 'Məktəbdaxili test',
    topic: 'Söz yaradıcılığı - Kök və şəkilçi',
    question_text: 'Aşağıdakı sözlərdən hansı leksik şəkilçi vasitəsilə düzəlmişdir (düzəltmə sözdür)?',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: 'Dəftərlər', is_correct: false },
      { id: 'B', text: 'Bağban', is_correct: true },
      { id: 'C', text: 'Məktəbdə', is_correct: false },
      { id: 'D', text: 'Kitabımız', is_correct: false },
      { id: 'E', text: 'Qələmi', is_correct: false }
    ],
    correct_answer: 'B',
    explanation: '«Bağban» sözündə «-ban» leksik şəkilçidir və yeni söz («bağa baxan şəxs») yaratmışdır. Digər variantlardakı şəkilçilər (-lər, -də, -ımız, -i) qrammatik şəkilçilərdir.',
    difficulty: 'easy'
  },

  // ==========================================
  // 2. RİYAZİYYAT (ARTİ & DİM Standartları)
  // ==========================================
  {
    id: 'art-math-001',
    source: 'DİM',
    subject: 'Riyaziyyat',
    grade: 9,
    exam_model: 'Buraxılış imtahanı',
    topic: 'Həqiqi ədədlər və Kvadrat kök',
    question_text: 'İfadənin qiymətini hesablayın: $\\sqrt{(\\sqrt{7} - 3)^2} + \\sqrt{(\\sqrt{7} - 2)^2}$',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: '$1$', is_correct: true },
      { id: 'B', text: '$5$', is_correct: false },
      { id: 'C', text: '$2\\sqrt{7} - 5$', is_correct: false },
      { id: 'D', text: '$5 - 2\\sqrt{7}$', is_correct: false },
      { id: 'E', text: '$-1$', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: '$\\sqrt{a^2} = |a|$. $\\sqrt{7} \\approx 2.64$ olduğuna görə: $\\sqrt{7} - 3 < 0 \\implies |\\sqrt{7}-3| = 3-\\sqrt{7}$. $\\sqrt{7}-2 > 0 \\implies |\\sqrt{7}-2| = \\sqrt{7}-2$. Cəmi: $(3 - \\sqrt{7}) + (\\sqrt{7} - 2) = 1$.',
    difficulty: 'medium'
  },
  {
    id: 'art-math-002',
    source: 'ARTİ',
    subject: 'Riyaziyyat',
    grade: 9,
    exam_model: 'Buraxılış imtahanı',
    topic: 'Kvadrat tənliklər və Viyet teoremi',
    question_text: '$x^2 - 7x + 12 = 0$ tənliyinin kökləri $x_1$ və $x_2$ olarsa, $\\frac{1}{x_1} + \\frac{1}{x_2}$ ifadəsinin qiymətini tapın.',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: '$\\frac{7}{12}$', is_correct: true },
      { id: 'B', text: '$\\frac{12}{7}$', is_correct: false },
      { id: 'C', text: '$\\frac{5}{12}$', is_correct: false },
      { id: 'D', text: '$7$', is_correct: false },
      { id: 'E', text: '$12$', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: 'Viyet teoreminə görə: $x_1 + x_2 = 7$, $x_1 x_2 = 12$. $\\frac{1}{x_1} + \\frac{1}{x_2} = \\frac{x_1 + x_2}{x_1 x_2} = \\frac{7}{12}$.',
    difficulty: 'easy'
  },
  {
    id: 'art-math-003',
    source: 'DİM',
    subject: 'Riyaziyyat',
    grade: 11,
    exam_model: 'Blok imtahanı',
    topic: 'Triqonometriya',
    question_text: '$\\sin^4 \\alpha - \\cos^4 \\alpha$ ifadəsini sadələşdirin.',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: '$-\\cos 2\\alpha$', is_correct: true },
      { id: 'B', text: '$\\cos 2\\alpha$', is_correct: false },
      { id: 'C', text: '$\\sin 2\\alpha$', is_correct: false },
      { id: 'D', text: '$1$', is_correct: false },
      { id: 'E', text: '$-1$', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: '$\\sin^4 \\alpha - \\cos^4 \\alpha = (\\sin^2 \\alpha - \\cos^2 \\alpha)(\\sin^2 \\alpha + \\cos^2 \\alpha) = -(\\cos^2 \\alpha - \\sin^2 \\alpha) \\cdot 1 = -\\cos 2\\alpha$.',
    difficulty: 'medium'
  },
  {
    id: 'art-math-004',
    source: 'ARTİ',
    subject: 'Riyaziyyat',
    grade: 9,
    exam_model: 'Buraxılış imtahanı',
    topic: 'Həndəsə - Düzbucaqlı üçbucaq və Pifaqor',
    question_text: 'Katetləri $6\\text{ sm}$ və $8\\text{ sm}$ olan düzbucaqlı üçbucağın xaricinə çəkilmiş çevrənin radiusunu tapın.',
    question_type: 'open_numerical',
    options: [],
    correct_answer: '5',
    explanation: 'Pifaqor teoremi ilə hipotenuz: $c = \\sqrt{6^2 + 8^2} = \\sqrt{36+64} = 10\\text{ sm}$. Düzbucaqlı üçbucağın xaricinə çəkilmiş çevrənin mərkəzi hipotenuzun ortasındadır və radius $R = \\frac{c}{2} = \\frac{10}{2} = 5\\text{ sm}$.',
    difficulty: 'medium',
    points: 2
  },
  {
    id: 'art-math-005',
    source: 'ARTİ',
    subject: 'Riyaziyyat',
    grade: 6,
    exam_model: 'Məktəbdaxili test',
    topic: 'Adi və onluq kəsrlər',
    question_text: '$\\frac{3}{4} + \\frac{2}{5}$ cəmini tapın.',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: '$\\frac{23}{20}$ (və ya $1.15$)', is_correct: true },
      { id: 'B', text: '$\\frac{5}{9}$', is_correct: false },
      { id: 'C', text: '$\\frac{17}{20}$', is_correct: false },
      { id: 'D', text: '$\\frac{1}{2}$', is_correct: false },
      { id: 'E', text: '$\\frac{21}{20}$', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: 'ƏKOB(4, 5) = 20. $\\frac{3 \\cdot 5}{20} + \\frac{2 \\cdot 4}{20} = \\frac{15 + 8}{20} = \\frac{23}{20} = 1\\frac{3}{20} = 1.15$.',
    difficulty: 'easy'
  },

  // ==========================================
  // 3. İNGİLİS DİLİ (ARTİ & DİM Standartları)
  // ==========================================
  {
    id: 'art-eng-001',
    source: 'DİM',
    subject: 'İngilis dili',
    grade: 9,
    exam_model: 'Buraxılış imtahanı',
    topic: 'Tense Forms & Conditionals',
    question_text: 'Choose the correct tense form: "If the weather ... fine tomorrow, we ... for a picnic in the countryside."',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: 'is / will go', is_correct: true },
      { id: 'B', text: 'will be / go', is_correct: false },
      { id: 'C', text: 'was / would go', is_correct: false },
      { id: 'D', text: 'is / went', is_correct: false },
      { id: 'E', text: 'had been / will go', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: 'First Conditional qaydası: If + Present Simple (is), Future Simple (will go). Şərt budaq cümləsində gələcək zaman («will») işlənməz.',
    difficulty: 'medium'
  },
  {
    id: 'art-eng-002',
    source: 'ARTİ',
    subject: 'İngilis dili',
    grade: 11,
    exam_model: 'Buraxılış imtahanı',
    topic: 'Passive Voice',
    question_text: 'Choose the correct passive sentence: "They will build a modern digital library in the city center next year."',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: 'A modern digital library will be built in the city center next year.', is_correct: true },
      { id: 'B', text: 'A modern digital library was built in the city center next year.', is_correct: false },
      { id: 'C', text: 'A modern digital library is built in the city center next year.', is_correct: false },
      { id: 'D', text: 'A modern digital library will build in the city center next year.', is_correct: false },
      { id: 'E', text: 'A modern digital library would be built next year.', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: 'Gələcək qeyri-müəyyən zamanın məchul növü: will + be + V3 (Past Participle) -> «will be built».',
    difficulty: 'medium'
  },

  // ==========================================
  // 4. FİZİKA (DİM Blok I & ARTİ)
  // ==========================================
  {
    id: 'art-phy-001',
    source: 'DİM',
    subject: 'Fizika',
    grade: 9,
    exam_model: 'Blok imtahanı',
    topic: 'Nyuton qanunları və Dinamika',
    question_text: 'Kütləsi $4\\text{ kq}$ olan cismə $12\\text{ N}$ əvəzləyici qüvvə təsir edir. Cismin təcilini tapın.',
    question_type: 'open_numerical',
    options: [],
    correct_answer: '3',
    explanation: 'Nyutonun ikinci qanununa əsasən: $a = \\frac{F}{m} = \\frac{12\\text{ N}}{4\\text{ kq}} = 3\\text{ m/san}^2$.',
    difficulty: 'easy',
    points: 2
  },
  {
    id: 'art-phy-002',
    source: 'DİM',
    subject: 'Fizika',
    grade: 10,
    exam_model: 'Blok imtahanı',
    topic: 'Sabit cərəyan qanunları',
    question_text: 'Müqaviməti $20\\text{ Om}$ olan naqilin uclarındakı gərginlik $60\\text{ V}$-dur. Naqildən axan cərəyan şiddətini hesablayın.',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: '$3\\text{ A}$', is_correct: true },
      { id: 'B', text: '$0.33\\text{ A}$', is_correct: false },
      { id: 'C', text: '$1200\\text{ A}$', is_correct: false },
      { id: 'D', text: '$40\\text{ A}$', is_correct: false },
      { id: 'E', text: '$80\\text{ A}$', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: 'Dövrə hissəsi üçün Om qanunu: $I = \\frac{U}{R} = \\frac{60\\text{ V}}{20\\text{ Om}} = 3\\text{ A}$.',
    difficulty: 'easy'
  },

  // ==========================================
  // 5. KİMYA (DİM Blok I & IV)
  // ==========================================
  {
    id: 'art-chm-001',
    source: 'DİM',
    subject: 'Kimya',
    grade: 9,
    exam_model: 'Blok imtahanı',
    topic: 'Dövri qanun və Atom quruluşu',
    question_text: 'Sıra nömrəsi 17 olan xlor elementinin atomunun xarici energetik səviyyəsində neçə elektron var?',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: '$7$', is_correct: true },
      { id: 'B', text: '$5$', is_correct: false },
      { id: 'C', text: '$8$', is_correct: false },
      { id: 'D', text: '$2$', is_correct: false },
      { id: 'E', text: '$1$', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: 'Xlor ($_{17}\\text{Cl}$): $1s^2 2s^2 2p^6 3s^2 3p^5$. Xarici səviyyə $n=3$-dür və $2 + 5 = 7$ valent elektronu vardır.',
    difficulty: 'easy'
  },

  // ==========================================
  // 6. BİOLOGİYA (DİM Blok IV)
  // ==========================================
  {
    id: 'art-bio-001',
    source: 'ARTİ',
    subject: 'Biologiya',
    grade: 8,
    exam_model: 'Blok imtahanı',
    topic: 'İnsan anatomiyası - Qan dövranı',
    question_text: 'İnsanda böyük qan dövranı ürəyin hansı kamerasından başlayır və harada başa çatır?',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: 'Sol mədəcikdən başlayır, sağ qulaqcıqda başa çatır', is_correct: true },
      { id: 'B', text: 'Sağ mədəcikdən başlayır, sol qulaqcıqda başa çatır', is_correct: false },
      { id: 'C', text: 'Sol qulaqcıqdan başlayır, sağ mədəcikdə başa çatır', is_correct: false },
      { id: 'D', text: 'Sağ qulaqcıqdan başlayır, sol mədəcikdə başa çatır', is_correct: false },
      { id: 'E', text: 'Sol mədəcikdən başlayır, sol qulaqcıqda başa çatır', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: 'Böyük qan dövranı sol mədəcikdən aorta vasitəsilə başlayır, bütün toxuma və orqanları oksigenlə təmin edib yuxarı və aşağı boş venalarla sağ qulaqcığa qayıdır.',
    difficulty: 'medium'
  },

  // ==========================================
  // 7. TARİX (DİM Blok II & III)
  // ==========================================
  {
    id: 'art-his-001',
    source: 'DİM',
    subject: 'Azərbaycan tarixi',
    grade: 9,
    exam_model: 'Buraxılış imtahanı',
    topic: 'Azərbaycan Xalq Cümhuriyyəti (1918-1920)',
    question_text: 'Azərbaycan Xalq Cümhuriyyətinin İstiqlal Bəyannaməsi hansı şəhərdə qəbul edilmişdir?',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: 'Tiflis', is_correct: true },
      { id: 'B', text: 'Bakı', is_correct: false },
      { id: 'C', text: 'Gəncə', is_correct: false },
      { id: 'D', text: 'Şuşa', is_correct: false },
      { id: 'E', text: 'İrəvan', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: '1918-ci il mayın 28-də Tiflisdə keçmiş Qafqaz Canişininin sarayında Azərbaycan Milli Şurası tərəfindən İstiqlal Bəyannaməsi qəbul olunmuş və Cümhuriyyət elan edilmişdir.',
    difficulty: 'easy'
  },

  // ==========================================
  // 8. COĞRAFİYA (DİM Blok II)
  // ==========================================
  {
    id: 'art-geo-001',
    source: 'ARTİ',
    subject: 'Coğrafiya',
    grade: 9,
    exam_model: 'Blok imtahanı',
    topic: 'Azərbaycanın relyefi və faydalı qazıntıları',
    question_text: 'Azərbaycan Respublikasının ən uca zirvəsi hansıdır və hansı sıra dağlarda yerləşir?',
    question_type: 'single_choice',
    options: [
      { id: 'A', text: 'Bazardüzü zirvəsi (4466 m) – Baş Qafqaz silsiləsi', is_correct: true },
      { id: 'B', text: 'Şahdağ (4243 m) – Yan silsilə', is_correct: false },
      { id: 'C', text: 'Qapıcıq (3904 m) – Zəngəzur silsiləsi', is_correct: false },
      { id: 'D', text: 'Tufandağ (4191 m) – Baş Qafqaz silsiləsi', is_correct: false },
      { id: 'E', text: 'Dəlidağ (3616 m) – Qarabağ vulkanik yaylası', is_correct: false }
    ],
    correct_answer: 'A',
    explanation: 'Azərbaycanın ən hündür nöqtəsi Bazardüzü zirvəsidir (4466 metr) və Baş Qafqaz silsiləsində, Rusiya (Dağıstan) ilə sərhəddə yerləşir.',
    difficulty: 'easy'
  }
];

/**
 * Filter and fetch questions from Official ARTI / DIM repository
 */
export function getOfficialArtiDimQuestions(params: {
  subject: string;
  grade?: string | number;
  topics?: string[];
  count: number;
  difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
  source?: 'ARTİ' | 'DİM';
}): Question[] {
  const normSubject = params.subject.toLowerCase().trim();
  const gradeNum = params.grade ? parseInt(String(params.grade).replace(/[^0-9]/g, '')) : undefined;

  let pool = OFFICIAL_ARTI_DIM_QUESTIONS.filter(q => {
    if (params.source && q.source !== params.source) {
      return false;
    }

    const matchSub = q.subject.toLowerCase().includes(normSubject) || normSubject.includes(q.subject.toLowerCase());
    if (!matchSub) return false;

    if (gradeNum) {
      if (gradeNum <= 6) {
        if (q.grade !== gradeNum) return false;
      } else if (Math.abs(q.grade - gradeNum) > 1) {
        return false;
      }
    }

    if (params.difficulty && params.difficulty !== 'mixed' && q.difficulty !== params.difficulty) {
      return false;
    }

    return true;
  });

  // If pool is small and no specific grade was requested, broaden by difficulty only (never mix grades!)
  if (pool.length < params.count && !gradeNum) {
    const broader = OFFICIAL_ARTI_DIM_QUESTIONS.filter(q => {
      if (params.source && q.source !== params.source) return false;
      return q.subject.toLowerCase().includes(normSubject) || normSubject.includes(q.subject.toLowerCase());
    });
    pool = Array.from(new Set([...pool, ...broader]));
  }

  // Shuffle pool to ensure variety every time
  const shuffled = [...pool].sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, params.count);

  return selected.map((item, idx) => ({
    id: `artidim-${item.id}-${Math.random().toString(36).substring(2, 7)}`,
    subject: item.subject,
    topic: item.topic,
    grade: item.grade,
    exam_model: item.exam_model,
    question_text: item.question_text,
    question_type: item.question_type as any,
    options: item.options.map(opt => ({
      id: opt.id,
      text: opt.text,
      is_correct: opt.is_correct
    })),
    correct_answer: item.correct_answer,
    explanation: `Mənbə: ${item.source} Qiymətləndirmə Bazası. İzah: ${item.explanation}`,
    points: item.points || 1,
    order_index: idx
  }));
}
