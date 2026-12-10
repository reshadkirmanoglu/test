// server/ai/dimArtiPedagogy.js
// EDUNEX - DİM / ARTİ Pedaqoji Metodologiyası və İmtahan Formatı Mühərriki
// Mərhələ 4: İxtisas Qrupları (I-IV), Buraxılış, Blum Taksonomiyası və Dərslik Standartında Riyazi Yazılış

/**
 * DİM İmtahan Profilləri və İxtisas Qrupları
 */
export const DIM_EXAM_PROFILES = {
  buraxilis: {
    id: 'buraxilis',
    name: 'Buraxılış İmtahanı (IX və XI sinif)',
    subjects: ['Azərbaycan dili', 'Riyaziyyat', 'Xarici dil'],
    description: 'Dövlət standartlarına əsaslanan baza fənn bilikləri, funksional savadlılıq və oxuyub-anlama.',
    defaultQuestionTypes: ['single_choice', 'open']
  },
  qrup_1: {
    id: 'qrup_1',
    name: 'I İxtisas Qrupu (Mühəndislik, Texnologiya və Dəqiq Elmlər)',
    subjects: ['Riyaziyyat', 'Fizika', 'Kimya', 'İnformatika'],
    description: 'Dərin riyazi aparat, fiziki qanunauyğunluqlar, analitik düşünmə və hesablama bacarığı.',
    defaultQuestionTypes: ['single_choice', 'open', 'situation']
  },
  qrup_2: {
    id: 'qrup_2',
    name: 'II İxtisas Qrupu (İqtisadiyyat, Biznes və İdarəetmə)',
    subjects: ['Riyaziyyat', 'Coğrafiya', 'Tarix'],
    description: 'Məntiqi-riyazi analiz, iqtisadi məsələlər, coğrafi xəritə/qrafik təhlili və tarixi hadisələr.',
    defaultQuestionTypes: ['single_choice', 'matching', 'chronology']
  },
  qrup_3: {
    id: 'qrup_3',
    name: 'III İxtisas Qrupu (Humanitar, Filologiya və Hüquq)',
    subjects: ['Azərbaycan dili', 'Tarix', 'Ədəbiyyat', 'Xarici dil'],
    description: 'Dil qaydalarının tətbiqi, xronoloji ardıcıllıq, səbəb-nəticə zənciri və mətn təhlili.',
    defaultQuestionTypes: ['single_choice', 'chronology', 'matching', 'situation']
  },
  qrup_4: {
    id: 'qrup_4',
    name: 'IV İxtisas Qrupu (Tibb, Biologiya və Təbiət Elmləri)',
    subjects: ['Biologiya', 'Kimya', 'Fizika'],
    description: 'Bioloji proseslər, kimyəvi tənliklər, genetik məsələlər və təbiət qanunlarının tətbiqi.',
    defaultQuestionTypes: ['single_choice', 'matching', 'open']
  }
};

/**
 * ARTİ Pedaqoji Metodologiyası: Blum Taksonomiyasının Yüksək Səviyyələri
 */
export const BLOOM_COGNITIVE_LEVELS = {
  application: {
    level: 'Tətbiq (Application)',
    instruction: 'Nəzəri qayda və ya düsturu tanış olmayan yeni bir məsələ və ya kontekstdə tətbiq etməyi tələb etsin.'
  },
  analysis: {
    level: 'Təhlil (Analysis)',
    instruction: 'Situasiyanı, mətni və ya mürəkkəb riyazi/fiziki sistemi tərkib hissələrinə ayırıb daxili əlaqələri, səbəb-nəticə zəncirini tapmağı tələb etsin.'
  },
  evaluation: {
    level: 'Dəyərləndirmə (Evaluation)',
    instruction: 'Verilmiş mühakimə, qanunauyğunluq və ya fərziyyələrin elmi dəqiqliyini qiymətləndirməyi, ziddiyyət və ya istisnaları əsaslandırmağı tələb etsin.'
  }
};

/**
 * Təmizləyici: Bütün texniki qeydləri, mövzu/bölmə adlarını, sinif etiketlərini mətndən tam təmizləyir
 * Tələb 3: Sualın qarşısında yalnız sual nömrəsi və sualın mətni olmalıdır
 */
export function cleanQuestionExamText(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  let text = rawText.trim();
  let prev = '';

  // Dövr vasitəsilə mətndəki bütün daxili və ardıcıl prefiksləri təmizləyirik
  while (prev !== text) {
    prev = text;

    // 1. Kvadrat və yumru mötərizələrdəki bölmə, mövzu, fənn, sinif və metodoloji etiketləri sil:
    text = text.replace(/[\[\(]\s*(?:d[iIİı]m|art[iIİı]|hibrid|standart[iIİı]?|m[oöOÖ]vzu|b[oöOÖ]lm[oəeEƏ]|altm[oöOÖ]vzu|sinif|f[oəeEƏ]nn|qrup|s[oəeEƏ]viyy[oəeEƏ]|blum|taksonomiya)[^\]\)]*[\]\)]\s*:?/gi, '');
    text = text.replace(/[\[\(]\s*\d+-?[a-zç]*\s*sinif\s*[\]\)]\s*:?/gi, '');
    text = text.replace(/\s*[\[\(]\s*Aktiv qiymətləndirmə[^\]\)]*[\]\)]\s*/gi, '');

    text = text.trim();

    // 2. Mətnin əvvəlindəki mövzu/bölmə tipli başlıqları sil (məs: "Mövzu: Kvadrat tənliklər.", "**Bölmə:** Morfologiya.")
    text = text.replace(/^\s*\*{0,2}(?:Mövzu|Bölmə|Altmövzu|Fənn|Sinif|DİM|DIM|ARTİ|ARTI)\*{0,2}\s*[:\-–]\s*[^\n."“«]{1,80}[\.\n]+\s*/gi, '');

    text = text.trim();

    // 3. Əvvəldə gələn nömrələri sil ("2.5" və "1-ci" kimi ifadələrə toxunmadan):
    text = text.replace(/^\s*(?:sual\s*\d+\s*[\.\)\-:]\s*|\d+[\.\)]\s+)/i, '');
    text = text.replace(/^#\d+\s*:?\s*/i, '');

    text = text.trim();
  }

  return text.replace(/(^|[\s:'"(])\\n(?=[\s'"A-Z0-9\u00C0-\u02AF]|$)/g, '$1\n');
}

/**
 * DİM və ARTİ pedaqoji prompt generatoru
 */
export function buildDimArtiPrompt(params) {
  const {
    subject = 'Riyaziyyat',
    grade = 9,
    topics = [],
    count = 5,
    closedCount = null,
    openCount = 0,
    difficulty = 'medium',
    mode = 'dim', // 'dim' | 'arti' | 'hybrid'
    examProfile = 'buraxilis', // 'buraxilis' | 'qrup_1' | 'qrup_2' | 'qrup_3' | 'qrup_4'
    questionTypes = ['single_choice'], // 'single_choice' | 'open' | 'matching' | 'chronology' | 'situation'
    visualMode = 'none', // 'none' | 'mixed' | 'visual'
    visualStyle = '3d' // 'auto' | '3d' | 'technical'
  } = params;
  const resolvedClosed = closedCount !== null ? closedCount : Math.max(0, count - openCount);
  const resolvedOpen = Math.max(0, openCount);

  const profile = DIM_EXAM_PROFILES[examProfile] || DIM_EXAM_PROFILES.buraxilis;
  const isMathOrExact = /riyaziyyat|fizika|kimya|həndəsə|cəbr/i.test(subject);

  // Rejimə uyğun metodoloji çərçivə
  let methodologyDirective = '';
  if (mode === 'arti') {
    methodologyDirective = `
ARTİ PEDAQOJİ METODOLOGİYASI TƏLƏBİ:
1. Blum taksonomiyasının Tətbiq, Təhlil və Dəyərləndirmə mərhələlərindən istifadə et.
2. Əzbərçilik, tərif soruşmaq və sadə faktoloji yaddaş sualları QADAĞANDIR.
3. Hər sual şagirdin tənqidi təfəkkürünü, fərqləndirmə və məntiqi nəticə çıxarma qabiliyyətini yoxlamalıdır.
4. Suallar dərslik proqramına tam uyğun, lakin düşündürücü və orijinal olmalıdır.
`;
  } else if (mode === 'dim') {
    methodologyDirective = `
DÖVLƏT İMTAHAN MƏRKƏZİ (DİM) İMTAHAN FORMATI TƏLƏBİ:
İmtahan növü: ${profile.name}.
Profil spesifikası: ${profile.description}.
1. Sual dili rəsmi, aydın, birmənalı və qüsursuz Azərbaycan ədəbi dilində olmalıdır.
2. Suallar DİM qəbul və ya buraxılış imtahanları üslubunda tərtib edilməlidir.
3. Sual tipləri: ${questionTypes.join(', ')}.
4. Variantlar (A, B, C, D, E) məntiqlə seçilmiş, şagirdi çaşdırmayan, lakin tipik şagird xətalarını nəzərə alan cəlbedici çaşdırıcı variantlardan (distraktorlardan) ibarət olmalıdır.
`;
  } else {
    methodologyDirective = `
HİBRİD (DİM + ARTİ) METODOLOGİYA TƏLƏBİ:
1. Həm DİM-in rəsmi imtahan formatını, həm də ARTİ-nin kurrikulum/tətbiq yönümlü tənqidi təfəkkür standartlarını özündə birləşdir.
2. Suallar yüksək məntiqi dəqiqliklə tərtib edilməli, dərslik proqramına əsaslanmalıdır.
`;
  }

  // Riyaziyyat və dəqiq elmlər üçün dərslik formatında KaTeX qaydası
  const mathDirective = isMathOrExact ? `
RİYAZİYYAT VƏ FORMULLARIN DƏRSLİK FORMATINDA YAZILMASI (ÇOX VACİB):
1. Bütün riyazi ifadələr dərsliklərdəki kimi səliqəli görünməsi üçün $ ... $ (inline) və ya $$ ... $$ (display) delimitatorları arasında standart LaTeX sintaksisində yazılmalıdır.
2. Kəsrlər: mütləq \\frac{surət}{məxrəc} şəklində yazılmalıdır (məsələn: $\\frac{x^2 - 4}{x - 2}$, $\\frac{3}{4}$).
3. Qüvvətlər və dərəcələr: $x^2$, $a^n$, $(a+b)^2$.
4. Kök ifadələri: $\\sqrt{x}$, $\\sqrt[3]{8}$, $\\sqrt{a^2 + b^2}$.
5. İndekslər: $x_1$, $x_2$, $a_n$.
6. Bərabərsizliklər və simvollar: $\\le$, $\\ge$, $\\ne$, $\\pm$, $\\cdot$ (vurma üçün nöqtə).
7. Xam kod və ya təhrif olunmuş simvollar yazma! Mətn ilə düsturlar bir-biri ilə tam uyğunlaşmalıdır.
` : `
DƏQİQ ELMİ TERMİNOLOGİYA TƏLƏBİ:
1. Bütün fənn terminləri, tarixi tarixlər, coğrafi adlar və qrammatik anlayışlar rəsmi dərslik standartlarına uyğun olmalıdır.
2. Əgər hər hansı formul və ya indeks işlənirsə, $ ... $ daxilində verilməlidir (məsələn: $H_2SO_4$, $F = ma$).
`;

  const openFormatNote = resolvedOpen > 0
    ? `\n- AÇIQ SUALLAR (${resolvedOpen} ədəd): "question_type": "numeric" (və ya humanitar fəndə "open_ended"), "options": [], dəqiq "correct_answer", "points": 2.`
    : '';

  const visualDirective = visualMode !== 'none' ? `
ŞƏKİLLİ / 3D DİAQRAMLI TEST TƏLƏBİ (ÇOX VACİB):
${visualMode === 'visual'
  ? `- Bütün ${count} sualın HAMISINDA mütləq "needs_visual": true və ətraflı "visual_spec" sahəsi olmalıdır ("Verilmiş şəkilə/diaqrama/sxemə əsasən...").`
  : `- Sualların təxminən yarısında (ən azı ${Math.max(1, Math.ceil(count / 2))} ədəd) "needs_visual": true və "visual_spec" olmalıdır.`}
- Üslub: ${visualStyle === 'technical' ? 'Dəqiq texniki 2D çertyoj/qrafik' : '3D həcmli, kölgəli, realist təhsil illüstrasiyası (fəza fiqurları, 3D fizika/kimya/biologiya/coğrafiya qurğu və kəsikləri)'}.
- "visual_spec" sahəsində şəkildə çəkilməli BÜTÜN ədədləri, bucaqları, təpə hərflərini (A,B,C...), vektorları və obyektləri dəqiq təsvir et, lakin doğru cavabı açma ('?', 'x', '1', '2').
- Bu mərhələdə SVG yazmağa ehtiyac yoxdur — yalnız dəqiq "needs_visual" və "visual_spec" qaytar!
` : '';

  const svgFieldExample = visualMode !== 'none'
    ? `\n      "needs_visual": true,\n      "visual_spec": "3D kölgəli görüntü: ...",`
    : '';

  return `
SƏNİN ROLUN VƏ MİSSİYAN:
Sən Azərbaycan Respublikasının Təhsil İnstitutunun (ARTİ) və Dövlət İmtahan Mərkəzinin (DİM) fənn komissiyasının baş ekspertisən.
Məqsəd: «${subject}» fənni üzrə ${grade}-ci sinif üçün «${topics.join(', ') || subject}» mövzularını əhatə edən ${count} ədəd (${resolvedClosed} qapalı + ${resolvedOpen} açıq) peşəkar test sualı hazırlamaqdır.

${methodologyDirective}
${mathDirective}
${visualDirective}

QƏTİYYƏN YOLVERİLMƏZ TƏLƏBLƏR (ÇOX VACİB):
1. Sual mətninin içində QƏTİYYƏN [Mövzu], [Bölmə], [DİM], [ARTİ], [Sinif], "Aktiv qiymətləndirmə" və ya hər hansı texniki etiket YAZILMAZ!
2. Sual mətni dərhal sualın özü ilə başlamalıdır. Məsələn: "$x^2 - 5x + 6 = 0$ kvadrat tənliyinin kökləri hasilini tapın."
3. Sualın əvvəlinə nömrə (məs: "1.", "Sual 1:") YAZMA! Çünki sistem sualları özü avtomatik nömrələyir.
4. Cavab variantlarında A), B), C), D), E) hərflərini təkrar yazma, variant mətni təmiz olsun.
5. JSON daxilində LaTeX yazarkən backslash simvollarını HƏMİŞƏ ikili yaz (məs: "$\\\\frac{a}{b}$", "$\\\\sqrt{x}$", "$\\\\cdot$").${openFormatNote}

ÇIXIŞ STRUKTURU (YALNIZ AŞAĞIDAKI JSON STRUKTURUNDA CAVAB VER):
{
  "questions": [
    {
      "question_text": "Təmiz sual mətni (düsturlar $ ... $ arasında, heç bir mövzu/bölmə adı olmadan)",${svgFieldExample}
      "question_type": "single_choice",
      "explanation": "Dərslik metodikasına uyğun addım-addım elmi həll yolu (əvvəlcə dəqiq həll et)...",
      "options": [
        {"id": "A", "text": "Variant mətni və ya formul", "is_correct": true},
        {"id": "B", "text": "Variant mətni və ya formul", "is_correct": false},
        {"id": "C", "text": "Variant mətni və ya formul", "is_correct": false},
        {"id": "D", "text": "Variant mətni və ya formul", "is_correct": false},
        {"id": "E", "text": "Variant mətni və ya formul", "is_correct": false}
      ],
      "correct_answer": "A",
      "topic": "${topics[0] || subject}",
      "points": 1
    }
  ]
}
`;
}

/**
 * Yüksək keyfiyyətli 3D / 2D fərdi sual illüstrasiyası üçün backend prompt qurucusu
 */
export function buildDiagramArtistServerPrompt({
  questionText,
  options = [],
  visualSpec = '',
  visualStyle = '3d',
  subject = 'Ümumi',
  grade = '9-cu sinif'
}) {
  const optsBlock = Array.isArray(options) && options.length > 0
    ? `\nSUAL VARİANTLARI (bunlardakı düzgün cavabı şəkildə açıq YAZMA):\n${options.map(o => `${o.id}) ${o.text}`).join('\n')}`
    : '';

  const styleGuide = visualStyle === 'technical'
    ? 'DİM rəsmi dərslik üslubunda dəqiq 2D çertyoj, koordinat oxları, bucaq işarələri və ölçü xətləri çək.'
    : `**3D HƏCMLİ, KÖLGƏLİ VƏ REALİSTİK** elmi təsvir çək:
- <defs> daxilində ən azı 4 ədəd <linearGradient>, <radialGradient> və <filter id='ds'> (yumşaq kölgə) yarat!
- Fəza fiqurlarında (kub, prizma, piramida, silindr, konus, kürə) 3D perspektiv, işıq-kölgə üzləri, gizli arxa tillər (stroke-dasharray='5,5') və döşəmə kölgəsi çək.
- Fizika, Kimya, Biologiya, Coğrafiya suallarında real 3D cisimlər, kəsik qatları, şüşə/metal parıltısı, vektorlar və dəqiq ölçü oxları göstər.
- Sırf tənlik/funksiya suallarında koordinat qrafiki, tərəzi və ya sahə bölünməsi çək (sadə mətn qutusu çəkmə!).`;

  return `
Sən yüksək səviyyəli 3D elmi illüstrator və Azərbaycan DİM dərslik dizaynerisən.
Aşağıdakı ${grade} «${subject}» sualını TAM əhatə edən, sualda qeyd olunan BÜTÜN verilənləri 100% DƏQİQ əks etdirən SVG illüstrasiyası yarat:

SUAL: "${String(questionText || '').trim()}"
${visualSpec ? `\nVİZUAL SPESİFİKASİYA: ${String(visualSpec).trim()}` : ''}${optsBlock}

ÜSLUB TƏLƏBİ:
${styleGuide}

TEXNİKİ QAYDALAR:
1. Yalnız tək "svg_diagram" sahəsi olan JSON qaytar: {"svg_diagram": "<svg ...>...</svg>"}.
2. Kök: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 540 310'>" və ağ fon: "<rect width='540' height='310' fill='#ffffff'/>"; fiqur sahənin 85%-ni doldursun.
3. SVG atributlarında YALNIZ TƏK DIRNAQ (') istifadə et.
4. Sualdakı HƏR BİR ölçü, bucaq, təpə hərfi və qüvvə dəqiq yerində göstərilsin.
5. SVG <text> teqlərində LaTeX (\\frac, \\sqrt, ^2, _1) YAZMA — təmiz Unicode işlət (√48, x², x₁, 90°, α, ∠ABC, μ, π).
6. Düsturlu ipucu və ya axtarılan düzgün cavabı şəkildə açıq yazma ('?', 'x', yaxud '1', '2' yaz).
7. YAZI ÖLÇÜSÜ VƏ SƏLİQƏ (ÇOX VACİB): Yazılar incə, zərif, lakin net və oxunaqlı olsun: font-family='Segoe UI, Arial, sans-serif' font-size='13' - '15' font-weight='500' (kobud qalın yazı işlətmə). Qutuların/dairələrin ölçüsünü mətnə görə geniş çək ki, yazı kənara çıxmasın. Xətləri və oxları ƏVVƏLCƏ çək, qutuları və yazıları SONRA çək ki, xətt yazının üstündən keçməsin!
`;
}
