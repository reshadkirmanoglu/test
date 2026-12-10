// server/ai/lessonPlanPedagogy.js
// ATROQ Education — Dərs İcmalı Studiyası: AI prompt qurucuları, cavab normallaşdırıcısı,
// zaman bölgüsü və AI provayderi olmadıqda istifadə olunan metodiki şablon mühərriki.

export const STAGE_KEYS = [
  'org',
  'motivation',
  'research_question',
  'research',
  'exchange',
  'discussion',
  'creative',
  'assessment',
  'reflection',
  'homework',
];

export const STAGE_TITLES = {
  org: 'Təşkilati mərhələ',
  motivation: 'Motivasiya',
  research_question: 'Tədqiqat sualı',
  research: 'Tədqiqatın aparılması',
  exchange: 'Məlumat mübadiləsi',
  discussion: 'Müzakirə və ümumiləşdirmə',
  creative: 'Yaradıcı tətbiqetmə',
  assessment: 'Qiymətləndirmə',
  reflection: 'Refleksiya',
  homework: 'Ev tapşırığı',
};

// 45 dəqiqəlik standart bölgü (cəmi 45)
export const DEFAULT_STAGE_WEIGHTS = {
  org: 2,
  motivation: 5,
  research_question: 3,
  research: 12,
  exchange: 7,
  discussion: 5,
  creative: 5,
  assessment: 2,
  reflection: 2,
  homework: 2,
};

export const METHOD_OPTIONS = [
  'Beyin həmləsi',
  'Müzakirə',
  'Problemli təlim',
  'Klaster',
  'Venn diaqramı',
  'Qruplarla iş',
  'Cütlərlə iş',
  'Fərdi iş',
  'Sual-cavab',
  'Tədqiqat',
  'Praktik fəaliyyət',
  'İnteraktiv təlim',
];

export const RESOURCE_OPTIONS = [
  'Dərslik',
  'İş vərəqləri',
  'Elektron təqdimatlar',
  'Kompüter',
  'Proyektor',
  'İnteraktiv lövhə',
  'Şəkillər',
  'Video materiallar',
  'Əyani vəsaitlər',
  'Rəqəmsal tədris resursları',
];

export const MATERIAL_TYPES = {
  worksheet: 'İş vərəqi',
  group_task: 'Qrup tapşırıqları',
  individual_task: 'Fərdi tapşırıqlar',
  qa_cards: 'Sual-cavab kartları',
  assessment_table: 'Qiymətləndirmə cədvəli',
  images: 'Mövzuya aid şəkillər (təsvir və mənbə təklifləri)',
  presentation_plan: 'Təqdimat planı',
  homework_sheet: 'Ev tapşırığı vərəqi',
  extra_explanations: 'Dərs üçün əlavə izahlar',
};

// ------------------------------------------------------------------
// Köməkçi funksiyalar
// ------------------------------------------------------------------

export function toText(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) {
    return value
      .map((v) => {
        const t = toText(v);
        if (!t) return '';
        return /^[-•\d]/.test(t) ? t : `- ${t}`;
      })
      .filter(Boolean)
      .join('\n');
  }
  if (typeof value === 'object') {
    return Object.entries(value)
      .map(([k, v]) => {
        const t = toText(v);
        return t ? `${k}: ${t}` : '';
      })
      .filter(Boolean)
      .join('\n');
  }
  return String(value);
}

function toStringArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => toText(v)).filter(Boolean);
  if (typeof value === 'string') {
    return value
      .split(/[\n,;]+/)
      .map((s) => s.replace(/^[-•\s]+/, '').trim())
      .filter(Boolean);
  }
  return [];
}

function parseGradeNumber(grade) {
  const n = parseInt(String(grade || '').replace(/\D/g, ''), 10);
  return Number.isFinite(n) ? n : 9;
}

/**
 * Mərhələ dəqiqələrini seçilmiş dərs müddətinə tam bərabər edir (ən böyük qalıq üsulu, min 1 dəq).
 */
export function normalizeTiming(timing, durationMinutes) {
  const total = Math.max(STAGE_KEYS.length, Math.round(Number(durationMinutes) || 45));
  const weights = STAGE_KEYS.map((k) => {
    const v = Number(timing?.[k]);
    return Number.isFinite(v) && v > 0 ? v : DEFAULT_STAGE_WEIGHTS[k];
  });
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / sum) * total);
  const result = raw.map((r) => Math.max(1, Math.floor(r)));
  let diff = total - result.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac);
  let guard = 0;
  while (diff !== 0 && guard < 1000) {
    for (const { i } of order) {
      if (diff === 0) break;
      if (diff > 0) {
        result[i] += 1;
        diff -= 1;
      } else if (result[i] > 1) {
        result[i] -= 1;
        diff += 1;
      }
    }
    guard += 1;
  }
  const out = {};
  STAGE_KEYS.forEach((k, i) => {
    out[k] = result[i];
  });
  return out;
}

// ------------------------------------------------------------------
// AI prompt qurucuları
// ------------------------------------------------------------------

const METHODICAL_ANGLES = [
  'real həyat situasiyası və gündəlik məişətdən götürülmüş problem üzərində qurulmuş yanaşma',
  'kiçik tədqiqat-layihə yanaşması (fərziyyə → yoxlama → nəticə)',
  'oyunlaşdırma və rəqabət elementləri olan yanaşma',
  'vizual düşüncə (sxem, klaster, diaqram, xəritə) üzərində qurulmuş yanaşma',
  'tarixi və ya elmi kəşf hekayəsi ilə başlanan yanaşma',
  'səhv nümunənin təhlili ("səhvi tap") üzərində qurulmuş yanaşma',
  'rol oyunu və ya situasiya modelləşdirməsi yanaşması',
  'fənlərarası layihə və STEAM elementləri olan yanaşma',
];

function pickAngle(seed) {
  const s = String(seed || '');
  let h = Date.now() % 997;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
  return METHODICAL_ANGLES[h % METHODICAL_ANGLES.length];
}

export const LESSON_PLAN_SYSTEM_PROMPT = `Sən Azərbaycan Respublikasının ümumtəhsil məktəbləri üçün dərs icmalları hazırlayan, kurikulum (nəticəyönümlü təlim) metodikasını mükəmməl bilən təcrübəli metodist-müəllimsən.
QAYDALAR:
1. Məzmun səthi olmamalıdır: hər mərhələ müəllimin sinifdə birbaşa istifadə edə biləcəyi qədər konkret yazılır — müəllimin deyəcəyi suallar, tapşırıqların tam mətni, gözlənilən şagird cavabları, nümunələr, rəqəmlər, faktlar.
2. Yalnız verilən mövzuya və sinif səviyyəsinə aid məzmun yaz. Ümumi, istənilən mövzuya uyğun gələ biləcək şablon cümlələrdən ("mövzu izah olunur", "şagirdlər fəal iştirak edir") qaç.
3. Elmi və faktiki dəqiqliyə əməl et; əmin olmadığın rəsmi sənəd nömrəsi, standart kodu və ya statistik rəqəm uydurma.
4. Müəllim və şagird fəaliyyətlərini ayrı yaz.
5. Siyahıları hər bəndi yeni sətirdə "- " ilə başlayaraq yaz. Markdown başlıqları (#), cədvəl işarələri və ya HTML istifadə etmə.
6. Cavabı YALNIZ etibarlı JSON obyekti kimi qaytar, JSON-dan kənarda heç bir mətn yazma.`;

function describeContext(meta = {}, standards = {}, prefs = {}) {
  const lines = [
    `Sinif: ${meta.grade || '-'}`,
    `Fənn: ${meta.subject || '-'}`,
    `Mövzu: ${meta.topic || '-'}`,
    `Dərsin müddəti: ${meta.durationMinutes || 45} dəqiqə`,
    meta.lessonType ? `Dərsin tipi: ${meta.lessonType}` : '',
    meta.lessonForm ? `Keçirilmə forması: ${meta.lessonForm}` : '',
    meta.language ? `Tədris dili: ${meta.language}` : '',
    meta.studentCount ? `Şagirdlərin sayı: ${meta.studentCount}` : '',
  ];
  const std = [
    standards.contentStandard ? `Məzmun standartı: ${standards.contentStandard}` : '',
    standards.subStandard ? `Alt standart: ${standards.subStandard}` : '',
    standards.learningObjective ? `Təlim məqsədi: ${standards.learningObjective}` : '',
    standards.learningOutcomes ? `Təlim nəticələri: ${standards.learningOutcomes}` : '',
    standards.keyCompetencies ? `Əsas kompetensiyalar: ${standards.keyCompetencies}` : '',
    standards.interdisciplinary ? `Fənlərarası inteqrasiya: ${standards.interdisciplinary}` : '',
    standards.skills ? `Formalaşdırılacaq bacarıqlar: ${standards.skills}` : '',
  ].filter(Boolean);
  const pref = [
    prefs.methods?.length ? `Müəllimin üstünlük verdiyi metodlar: ${prefs.methods.join(', ')}` : '',
    prefs.resources?.length ? `Mövcud resurslar: ${prefs.resources.join(', ')}` : '',
    prefs.extraInstruction ? `Müəllimin əlavə istəyi: ${prefs.extraInstruction}` : '',
  ].filter(Boolean);
  return [
    lines.filter(Boolean).join('\n'),
    std.length ? `\nTƏDRİS STANDARTLARI (müəllim tərəfindən daxil edilib):\n${std.join('\n')}` : '',
    pref.length ? `\nMÜƏLLİMİN SEÇİMLƏRİ:\n${pref.join('\n')}` : '',
  ].join('\n');
}

function languageRule(meta = {}) {
  const lang = String(meta.language || 'Azərbaycan dili');
  if (/rus/i.test(lang)) return 'Bütün məzmunu rus dilində yaz (JSON açarları dəyişmir).';
  if (/ingilis|english/i.test(lang)) return 'Bütün məzmunu ingilis dilində yaz (JSON açarları dəyişmir).';
  return 'Bütün məzmunu düzgün Azərbaycan ədəbi dilində, Azərbaycan əlifbası hərfləri (ə, ğ, ı, ö, ü, ş, ç) ilə yaz.';
}

export function buildCorePrompt({ meta, standards, prefs }) {
  const timingTemplate = STAGE_KEYS.map((k) => `"${k}": <dəqiqə>`).join(', ');
  return `${describeContext(meta, standards, prefs)}

METODİKİ BUCAQ (təkrarçılığın qarşısını almaq üçün bu dərsdə əsas götür): ${pickAngle(meta?.topic)}.
${languageRule(meta)}

TAPŞIRIQ: Bu dərsin metodiki əsasını hazırla. Mövzunu təhlil et, ${meta?.grade || ''} şagirdlərinin yaş və bilik səviyyəsini nəzərə al.
- methods: aşağıdakı siyahıdan mövzuya ən uyğun 3-6 metodu seç: ${METHOD_OPTIONS.join(', ')}.
- resources: bu siyahıdan uyğun olanları seç: ${RESOURCE_OPTIONS.join(', ')}.
- extraResources: mövzuya xas əlavə resurslar (konkret əyani vəsait, təcrübə avadanlığı, sayt/rəqəmsal alət adları, dərslik hissəsi və s.), hər biri yeni sətirdə "- ".
- timing: mərhələlərin dəqiqələri; CƏMİ DƏQİQ ${meta?.durationMinutes || 45} olmalıdır.
- Hər məqsəd 2-4 cümlə, hər nəticə konkret fel ilə (sadalayır, izah edir, hesablayır, müqayisə edir...) ölçülə bilən olsun.

JSON FORMATI:
{
  "concept": "dərsin əsas metodiki ideyası və gedişatın qısa xülasəsi (3-4 cümlə)",
  "goals": {
    "general": "ümumi məqsəd",
    "knowledge": "biliklərin mənimsənilməsi",
    "skills": "bacarıqların inkişafı",
    "practical": "praktik tətbiq",
    "upbringing": "tərbiyəvi məqsəd"
  },
  "outcomes": {
    "know": "Dərsin sonunda şagird nəyi bilməlidir (siyahı)",
    "explain": "nəyi izah etməlidir (siyahı)",
    "perform": "hansı tapşırıqları yerinə yetirməlidir (siyahı)",
    "demonstrate": "hansı bacarıqları nümayiş etdirməlidir (siyahı)"
  },
  "methods": ["..."],
  "methodsRationale": "seçilmiş metodların bu mövzuda nə üçün və hansı mərhələdə istifadə olunduğu",
  "resources": ["..."],
  "extraResources": "- ...",
  "researchQuestion": "mövzunun mahiyyətini açan əsas tədqiqat sualı",
  "timing": { ${timingTemplate} }
}`;
}

function coreSummary(core = {}) {
  return [
    core.concept ? `Dərsin ideyası: ${core.concept}` : '',
    core.researchQuestion ? `Tədqiqat sualı: ${core.researchQuestion}` : '',
    core.methods?.length ? `Metodlar: ${core.methods.join(', ')}` : '',
    core.goals?.general ? `Ümumi məqsəd: ${core.goals.general}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildStagesPromptA({ meta, standards, prefs, core, timing }) {
  return `${describeContext(meta, standards, prefs)}

ARTIQ HAZIRLANMIŞ METODİKİ ƏSAS:
${coreSummary(core)}
Zaman bölgüsü: təşkilati ${timing.org} dəq., motivasiya ${timing.motivation} dəq., tədqiqat sualı ${timing.research_question} dəq., tədqiqatın aparılması ${timing.research} dəq., məlumat mübadiləsi ${timing.exchange} dəq.
${languageRule(meta)}

TAPŞIRIQ: Dərsin gedişatının İLK 5 mərhələsini çox ətraflı yaz. Hər mərhələdə:
- "content": mərhələnin gedişatı (5-12 sətir) — konkret situasiya, suallar, nümunələr, tapşırıqların tam mətni;
- "teacher": müəllimin fəaliyyəti (addım-addım, deyəcəyi suallarla);
- "student": şagirdlərin fəaliyyəti və gözlənilən cavablar.
Xüsusi tələblər:
- org: salamlaşma, davamiyyətin yoxlanılması, sinfin dərsə hazırlanması, qrupların təşkili (lazımdırsa).
- motivation: maraqlı giriş, mövzuya uyğun şəkil/situasiya təsviri, problemli sual, şagirdlərin ilkin fikirlərinin toplanması üsulu.
- research_question: əsas tədqiqat sualı və onun lövhədə necə qeyd ediləcəyi, fərziyyələrin toplanması.
- research: müəllimin qısa izahı (əsas anlayışlar, qaydalar, düsturlar, faktlar), ən azı 3-4 qrup və ya fərdi tapşırığın TAM mətni, praktik çalışmalar, istifadə olunan tədqiqat materialları.
- exchange: qrupların nəticələrini necə təqdim edəcəyi, təqdimat qaydası, digər qrupların sual/əlavələri.

JSON FORMATI:
{
  "org": { "content": "", "teacher": "", "student": "" },
  "motivation": { "content": "", "teacher": "", "student": "" },
  "research_question": { "content": "", "teacher": "", "student": "" },
  "research": { "content": "", "teacher": "", "student": "" },
  "exchange": { "content": "", "teacher": "", "student": "" }
}`;
}

export function buildStagesPromptB({ meta, standards, prefs, core, timing }) {
  return `${describeContext(meta, standards, prefs)}

ARTIQ HAZIRLANMIŞ METODİKİ ƏSAS:
${coreSummary(core)}
Zaman bölgüsü: müzakirə ${timing.discussion} dəq., yaradıcı tətbiqetmə ${timing.creative} dəq., qiymətləndirmə ${timing.assessment} dəq., refleksiya ${timing.reflection} dəq., ev tapşırığı ${timing.homework} dəq.
${languageRule(meta)}

TAPŞIRIQ: Dərsin gedişatının SON 5 mərhələsini və diferensiallaşdırılmış tapşırıqları çox ətraflı yaz.
- discussion: cavabların təhlili, müəllimin istiqamətləndirici sualları (ən azı 4 konkret sual), düzgün nəticələrin çıxarılması və ümumiləşdirmə (nəticənin mətni).
- creative: mövzunun mənimsənilməsini yoxlayan 2-3 yeni, praktik, həyati tapşırığın TAM mətni və gözlənilən cavablar.
- assessment: formativ qiymətləndirmə üsulu, meyarlar, müşahidə göstəriciləri, özünüqiymətləndirmə vərəqinin sualları; "rubric" sahəsində 3-5 meyar üzrə I-IV nailiyyət səviyyələrinin təsviri.
- reflection: ən azı 4-5 konkret refleksiya sualı və keçirilmə üsulu.
- homework: yaş səviyyəsinə uyğun, fərqli çətinlik dərəcəli (asan / orta / çətin) ev tapşırıqlarının tam mətni.
- differentiation: dəstəyə ehtiyacı olan, orta səviyyəli və yüksək nailiyyətli şagirdlər üçün AYRI-AYRI, fərqli tapşırıqlar (hər səviyyəyə 2-3 tapşırıq tam mətni ilə).

JSON FORMATI:
{
  "discussion": { "content": "", "teacher": "", "student": "" },
  "creative": { "content": "", "teacher": "", "student": "" },
  "assessment": {
    "content": "formativ qiymətləndirmə, meyarlar, müşahidə göstəriciləri, özünüqiymətləndirmə",
    "teacher": "", "student": "",
    "rubric": [ { "criterion": "meyar", "levels": ["I səviyyə", "II səviyyə", "III səviyyə", "IV səviyyə"] } ]
  },
  "reflection": { "content": "", "teacher": "", "student": "" },
  "homework": { "content": "", "teacher": "", "student": "" },
  "differentiation": { "support": "", "core": "", "advanced": "" }
}`;
}

const SECTION_SHAPES = {
  text: '{ "content": "mətn" }',
  fields: '{ "items": [ { "label": "mövcud etiket (dəyişmə)", "text": "mətn" } ] }',
  tags: '{ "tags": ["..."], "content": "izah / əlavə" }',
  stage: '{ "content": "gedişat", "teacher": "müəllimin fəaliyyəti", "student": "şagirdlərin fəaliyyəti", "rubric": [ { "criterion": "", "levels": ["I","II","III","IV"] } ] }',
  levels: '{ "levels": { "support": "", "core": "", "advanced": "" } }',
};

export function buildSectionPrompt({ context = {}, section = {}, action, instruction }) {
  const kind = SECTION_SHAPES[section.kind] ? section.kind : 'text';
  const actionText =
    action === 'expand'
      ? 'Bölməni GENİŞLƏNDİR: mövcud məzmunu saxla, daha çox konkret nümunə, sual, tapşırıq mətni və metodiki detal əlavə et (həcm təxminən 1.5-2 dəfə artsın).'
      : action === 'shorten'
        ? 'Bölməni QISALT: əsas fikirləri, tapşırıqları və sualları saxla, təkrarları və ikinci dərəcəli detalları çıxar (həcm təxminən yarıya qədər azalsın).'
        : 'Bölməni YENİDƏN HAZIRLA: eyni məqsədə xidmət edən, lakin fərqli metodiki həll və yeni nümunələrlə tamamilə yeni variant yaz.';
  return `${describeContext(context.meta || {}, context.standards || {}, {})}
${context.researchQuestion ? `Tədqiqat sualı: ${context.researchQuestion}` : ''}
${context.concept ? `Dərsin ideyası: ${context.concept}` : ''}
${languageRule(context.meta || {})}

DƏRS İCMALININ BÖLMƏSİ: "${section.title || ''}"${section.minutes ? ` (${section.minutes} dəq.)` : ''}
MÖVCUD MƏZMUN (JSON):
${JSON.stringify(
  {
    content: section.content || '',
    teacher: section.teacher || undefined,
    student: section.student || undefined,
    items: section.items || undefined,
    tags: section.tags || undefined,
    levels: section.levels || undefined,
    rubric: section.rubric || undefined,
  },
  null,
  1
)}

ƏMƏLİYYAT: ${actionText}
${instruction ? `Müəllimin əlavə göstərişi: ${instruction}` : ''}

Cavabı yalnız bu JSON formatında qaytar: ${SECTION_SHAPES[kind]}`;
}

export function buildStandardsPrompt({ meta }) {
  return `${describeContext(meta, {}, {})}
${languageRule(meta)}

TAPŞIRIQ: Bu dərs üçün Azərbaycan ümumi təhsil kurikulumunun ruhuna uyğun TƏDRİS STANDARTLARI TƏKLİFİ hazırla.
DİQQƏT: Rəsmi standart kodlarını (məs. "2.1.3") yalnız tam əmin olduqda yaz; əmin deyilsənsə kod yazma. Bu, rəsmi sənəd deyil, müəllimə təklifdir.

JSON FORMATI:
{
  "contentStandard": "məzmun standartı (kod əmin deyilsə kodsuz)",
  "subStandard": "alt standart",
  "learningObjective": "təlim məqsədi",
  "learningOutcomes": "- təlim nəticələri siyahısı",
  "keyCompetencies": "- əsas kompetensiyalar",
  "interdisciplinary": "fənlərarası inteqrasiya (fənn adı və alt standart/mövzu ilə)",
  "skills": "- şagirdlərdə formalaşdırılacaq bacarıqlar",
  "note": "müəllim üçün qısa qeyd: hansı hissələrin rəsmi kurikulum sənədi ilə yoxlanmalı olduğu"
}`;
}

export function buildMaterialPrompt({ context = {}, type, instruction }) {
  const label = MATERIAL_TYPES[type] || 'Əlavə material';
  return `${describeContext(context.meta || {}, context.standards || {}, {})}
${context.researchQuestion ? `Tədqiqat sualı: ${context.researchQuestion}` : ''}
${languageRule(context.meta || {})}

TAPŞIRIQ: Bu dərs üçün "${label}" hazırla. Material çap edilib birbaşa sinifdə istifadə oluna biləcək qədər tam olsun (başlıq, təlimat, tapşırıqların tam mətni, lazım olduqda cavab açarı müəllim üçün ayrıca).
${type === 'images' ? 'Real şəkil yarada bilmədiyin üçün dərsdə istifadə ediləcək hər şəklin nəyi təsvir etməli olduğunu, haradan tapıla biləcəyini (məs. dərslik səhifəsi, açıq mənbə kitabxanaları) və hansı mərhələdə göstəriləcəyini yaz.' : ''}
${instruction ? `Müəllimin əlavə göstərişi: ${instruction}` : ''}

JSON FORMATI: { "title": "materialın başlığı", "content": "materialın tam mətni (siyahılar \\"- \\" ilə)" }`;
}

// ------------------------------------------------------------------
// AI cavablarının normallaşdırılması
// ------------------------------------------------------------------

function normStage(raw) {
  const s = raw && typeof raw === 'object' ? raw : { content: raw };
  const stage = {
    content: toText(s.content ?? s.description ?? s.gedisat),
    teacher: toText(s.teacher ?? s.teacherActivity ?? s.muellim),
    student: toText(s.student ?? s.studentActivity ?? s.sagird),
  };
  if (Array.isArray(s.rubric)) {
    stage.rubric = s.rubric
      .map((r) => ({
        criterion: toText(r?.criterion ?? r?.meyar),
        levels: (Array.isArray(r?.levels) ? r.levels : []).map((l) => toText(l)).slice(0, 4),
      }))
      .filter((r) => r.criterion)
      .map((r) => ({ ...r, levels: [...r.levels, '', '', '', ''].slice(0, 4) }));
  }
  return stage;
}

export function normalizeCore(raw = {}) {
  const g = raw.goals || {};
  const o = raw.outcomes || {};
  return {
    concept: toText(raw.concept),
    goals: {
      general: toText(g.general),
      knowledge: toText(g.knowledge),
      skills: toText(g.skills),
      practical: toText(g.practical),
      upbringing: toText(g.upbringing),
    },
    outcomes: {
      know: toText(o.know),
      explain: toText(o.explain),
      perform: toText(o.perform),
      demonstrate: toText(o.demonstrate),
    },
    methods: toStringArray(raw.methods),
    methodsRationale: toText(raw.methodsRationale),
    resources: toStringArray(raw.resources),
    extraResources: toText(raw.extraResources),
    researchQuestion: toText(raw.researchQuestion),
    timing: raw.timing && typeof raw.timing === 'object' ? raw.timing : {},
  };
}

export function assemblePayload({ core, stagesA = {}, stagesB = {}, durationMinutes }) {
  const timing = normalizeTiming(core.timing, durationMinutes);
  const stages = {};
  for (const key of STAGE_KEYS) {
    const src = key in stagesA ? stagesA[key] : stagesB[key];
    stages[key] = { ...normStage(src || {}), minutes: timing[key] };
  }
  if (!stages.research_question.content && core.researchQuestion) {
    stages.research_question.content = core.researchQuestion;
  }
  const d = stagesB.differentiation || {};
  return {
    concept: core.concept,
    goals: core.goals,
    outcomes: core.outcomes,
    methods: core.methods,
    methodsRationale: core.methodsRationale,
    resources: core.resources,
    extraResources: core.extraResources,
    researchQuestion: core.researchQuestion,
    timing,
    stages,
    differentiation: {
      support: toText(d.support),
      core: toText(d.core),
      advanced: toText(d.advanced),
    },
  };
}

export function normalizeSectionResult(raw = {}, kind) {
  const out = {};
  if ('content' in raw) out.content = toText(raw.content);
  if ('teacher' in raw) out.teacher = toText(raw.teacher);
  if ('student' in raw) out.student = toText(raw.student);
  if (Array.isArray(raw.items)) {
    out.items = raw.items.map((it) => ({ label: toText(it?.label), text: toText(it?.text) }));
  }
  if (raw.tags) out.tags = toStringArray(raw.tags);
  if (raw.levels && typeof raw.levels === 'object') {
    out.levels = {
      support: toText(raw.levels.support),
      core: toText(raw.levels.core),
      advanced: toText(raw.levels.advanced),
    };
  }
  if (kind === 'stage' && Array.isArray(raw.rubric)) {
    out.rubric = normStage({ rubric: raw.rubric }).rubric;
  }
  return out;
}

export function normalizeStandards(raw = {}) {
  return {
    contentStandard: toText(raw.contentStandard),
    subStandard: toText(raw.subStandard),
    learningObjective: toText(raw.learningObjective),
    learningOutcomes: toText(raw.learningOutcomes),
    keyCompetencies: toText(raw.keyCompetencies),
    interdisciplinary: toText(raw.interdisciplinary),
    skills: toText(raw.skills),
    note: toText(raw.note),
  };
}

// ------------------------------------------------------------------
// AI provayderi olmadıqda: metodiki şablon mühərriki
// (açıq şəkildə "şablon qaralaması" kimi işarələnir, AI kimi təqdim edilmir)
// ------------------------------------------------------------------

function subjectProfile(subject = '', gradeNum = 9) {
  const s = subject.toLowerCase();
  if (gradeNum <= 4) return 'primary';
  if (/riyaz|cəbr|həndəsə|informatika/.test(s)) return 'exact';
  if (/fizika|kimya|biologiya|coğrafiya|həyat bilgisi|təbiət/.test(s)) return 'natural';
  if (/dil|ədəbiyyat|english|russian/.test(s)) return 'language';
  if (/tarix|vətəndaş|cəmiyyət/.test(s)) return 'social';
  return 'applied';
}

const PROFILE_DATA = {
  exact: {
    methods: ['Problemli təlim', 'Cütlərlə iş', 'Qruplarla iş', 'Fərdi iş', 'Sual-cavab'],
    resources: ['Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə', 'Elektron təqdimatlar'],
    activity: 'məsələ həlli, nümunələrin addım-addım təhlili və qaydanın şagirdlər tərəfindən "kəşf edilməsi"',
    evidence: 'həll addımları, hesablamalar və nəticənin yoxlanması',
  },
  natural: {
    methods: ['Tədqiqat', 'Praktik fəaliyyət', 'Qruplarla iş', 'Klaster', 'Müzakirə'],
    resources: ['Dərslik', 'Əyani vəsaitlər', 'Video materiallar', 'İş vərəqləri', 'Proyektor'],
    activity: 'müşahidə, sadə təcrübə və ya model üzərində iş, nəticələrin cədvəldə qeydə alınması',
    evidence: 'müşahidə cədvəli, təcrübənin nəticəsi və elmi izah',
  },
  language: {
    methods: ['Beyin həmləsi', 'Venn diaqramı', 'Cütlərlə iş', 'Qruplarla iş', 'Müzakirə'],
    resources: ['Dərslik', 'İş vərəqləri', 'Şəkillər', 'Elektron təqdimatlar'],
    activity: 'mətn üzərində iş, nümunələrin təhlili, qaydanın tətbiqi və şifahi/yazılı nitq çalışmaları',
    evidence: 'mətndən seçilmiş nümunələr, qaydanın izahı və şagirdin öz cümlələri',
  },
  social: {
    methods: ['Klaster', 'Müzakirə', 'Qruplarla iş', 'Tədqiqat', 'Venn diaqramı'],
    resources: ['Dərslik', 'Şəkillər', 'Video materiallar', 'Rəqəmsal tədris resursları', 'İş vərəqləri'],
    activity: 'mənbə (sənəd, xəritə, şəkil) təhlili, səbəb-nəticə əlaqələrinin qurulması',
    evidence: 'mənbədən çıxarılan faktlar, səbəb-nəticə sxemi və əsaslandırılmış fikir',
  },
  primary: {
    methods: ['İnteraktiv təlim', 'Cütlərlə iş', 'Praktik fəaliyyət', 'Sual-cavab', 'Beyin həmləsi'],
    resources: ['Dərslik', 'Şəkillər', 'Əyani vəsaitlər', 'İş vərəqləri'],
    activity: 'oyun elementləri, əyani vəsaitlərlə iş və kiçik praktik tapşırıqlar',
    evidence: 'şagirdin düzgün yerinə yetirdiyi praktik tapşırıq və sadə izahı',
  },
  applied: {
    methods: ['Praktik fəaliyyət', 'Qruplarla iş', 'İnteraktiv təlim', 'Müzakirə'],
    resources: ['Əyani vəsaitlər', 'Video materiallar', 'Kompüter', 'Proyektor'],
    activity: 'nümayiş, praktik iş və hazır məhsulun/nəticənin təqdimatı',
    evidence: 'hazırlanmış məhsul, nümayiş edilən bacarıq və şifahi izah',
  },
};

export function buildTemplatePayload({ meta = {}, standards = {}, prefs = {} }) {
  const topic = meta.topic || 'mövzu';
  const subject = meta.subject || 'fənn';
  const grade = meta.grade || '';
  const gradeNum = parseGradeNumber(grade);
  const profile = PROFILE_DATA[subjectProfile(subject, gradeNum)];
  const timing = normalizeTiming(DEFAULT_STAGE_WEIGHTS, meta.durationMinutes || 45);
  const groups = Math.max(2, Math.min(5, Math.round((Number(meta.studentCount) || 24) / 6)));
  const rq = `"${topic}" mövzusunda öyrəndiklərimizi real həyatda harada və necə tətbiq edə bilərik?`;
  const objective = standards.learningObjective || `${topic} mövzusu üzrə əsas anlayışları mənimsəmək və tətbiq etmək`;

  const stage = (content, teacher, student) => ({ content, teacher, student });

  const stages = {
    org: stage(
      `- Salamlaşma, sinfin psixoloji cəhətdən dərsə köklənməsi.\n- Davamiyyətin yoxlanılması, jurnalda qeyd.\n- Sinfin dərsə hazırlığı: dərslik, dəftər, iş vərəqləri.\n- Şagirdlərin ${groups} qrupa bölünməsi və qrup qaydalarının xatırladılması.`,
      'Şagirdləri salamlayır, davamiyyəti yoxlayır, qrupları təşkil edir və dərsin qaydalarını xatırladır.',
      'Salamlaşır, iş yerlərini hazırlayır, qruplar üzrə yerləşirlər.'
    ),
    motivation: stage(
      `- Müəllim "${topic}" mövzusu ilə bağlı gündəlik həyatdan bir situasiya və ya şəkil təqdim edir.\n- Problemli sual: "Bu situasiyada nə baş verir və bunu necə izah edə bilərik?"\n- Şagirdlərin ilkin fikirləri lövhədə klaster şəklində qeyd olunur.`,
      'Situasiyanı təqdim edir, problemli sual verir, fikirləri qiymətləndirmədən lövhəyə yazır.',
      'Situasiyanı müşahidə edir, ilkin fikir və fərziyyələrini söyləyirlər.'
    ),
    research_question: stage(
      `Tədqiqat sualı: ${rq}\n- Sual lövhənin mərkəzində yazılır.\n- Şagirdlərin fərziyyələri qeyd olunur və dərsin sonunda yoxlanılacaq.`,
      'Tədqiqat sualını formalaşdırır və fərziyyələri qeyd edir.',
      'Fərziyyələr irəli sürür, sualı dəftərlərinə yazırlar.'
    ),
    research: stage(
      `- Müəllimin qısa izahı: "${topic}" mövzusunun əsas anlayışları (5-7 dəqiqə).\n- Tədqiqat forması: ${profile.activity}.\n- Hər qrup iş vərəqi üzrə ayrıca tapşırıq yerinə yetirir:\n${Array.from({ length: groups }, (_, i) => `  ${i + 1}-ci qrup: "${topic}" mövzusunun ${i + 1}-ci aspekti üzrə tapşırıq (müəllim tərəfindən dəqiqləşdiriləcək).`).join('\n')}\n- Praktik çalışma: dərslikdəki uyğun çalışmanın yerinə yetirilməsi.`,
      'Əsas anlayışları izah edir, iş vərəqlərini paylayır, qrupların işini izləyir, ehtiyac olduqda istiqamətləndirir.',
      `Qruplarda tapşırıqları yerinə yetirir, ${profile.evidence} hazırlayırlar.`
    ),
    exchange: stage(
      '- Hər qrupun nümayəndəsi nəticələri 1-2 dəqiqə ərzində təqdim edir.\n- Digər qruplar sual verir və əlavələr edir.\n- Əsas nəticələr lövhədə qeyd olunur.',
      'Təqdimat ardıcıllığını müəyyən edir, vaxta nəzarət edir, əsas fikirləri lövhədə ümumiləşdirir.',
      'Nəticələrini təqdim edir, digər qrupları dinləyir, sual verirlər.'
    ),
    discussion: stage(
      `- Qrupların cavabları müqayisə edilir.\n- İstiqamətləndirici suallar:\n  - "${topic}" mövzusunun əsas qanunauyğunluğu nədir?\n  - Qrupların nəticələri arasında hansı oxşarlıq və fərqlər var?\n  - Başlanğıcdakı fərziyyələrimizdən hansı təsdiqləndi?\n  - Bu biliyi harada tətbiq edə bilərik?\n- Ümumi nəticə birlikdə formalaşdırılır və dəftərə yazılır.`,
      'Suallarla müzakirəni istiqamətləndirir, səhv fikirləri düzəldir, nəticəni ümumiləşdirir.',
      'Müzakirədə iştirak edir, nəticə çıxarır, ümumiləşdirməni dəftərə yazırlar.'
    ),
    creative: stage(
      `- Hər şagird "${topic}" mövzusuna aid yeni, həyati situasiya əsasında tapşırıq yerinə yetirir.\n- Tapşırıq yeni kontekstdə öyrənilən biliyin tətbiqini tələb edir.\n- Tez bitirən şagirdlər üçün əlavə yaradıcı tapşırıq.`,
      'Tapşırığı təqdim edir, fərdi işləri izləyir, çətinlik çəkənlərə dəstək olur.',
      'Tapşırığı fərdi şəkildə yerinə yetirir, nəticəni əsaslandırırlar.'
    ),
    assessment: {
      ...stage(
        `- Formativ qiymətləndirmə: müşahidə, şifahi sorğu və iş vərəqlərinin yoxlanılması.\n- Meyar: ${objective}.\n- Müşahidə göstəriciləri: tapşırığın düzgünlüyü, əsaslandırma, qrupda əməkdaşlıq.\n- Özünüqiymətləndirmə vərəqi: "Bacardım / Qismən bacardım / Çətinlik çəkdim".`,
        'Meyarlar əsasında şagirdlərin fəaliyyətini qiymətləndirir, rəy bildirir.',
        'Özünüqiymətləndirmə vərəqini doldurur, qrup yoldaşlarını qiymətləndirirlər.'
      ),
      rubric: [
        {
          criterion: `${topic} mövzusunun əsas anlayışlarını izah etmə`,
          levels: ['Müəllimin köməyi ilə izah edir', 'Qismən izah edir', 'Əsasən düzgün izah edir', 'Sərbəst və tam izah edir'],
        },
        {
          criterion: 'Tapşırıqları yerinə yetirmə',
          levels: ['Çətinlik çəkir', 'Bəzi səhvlərlə yerinə yetirir', 'Kiçik səhvlərlə yerinə yetirir', 'Səhvsiz yerinə yetirir'],
        },
        {
          criterion: 'Öyrəndiyini yeni situasiyada tətbiq etmə',
          levels: ['Tətbiq edə bilmir', 'Nümunə əsasında tətbiq edir', 'Əsasən düzgün tətbiq edir', 'Yaradıcı şəkildə tətbiq edir'],
        },
      ],
    },
    reflection: stage(
      '- Bu gün nə öyrəndim?\n- Ən maraqlı nə idi?\n- Hansı hissədə çətinlik çəkdim?\n- Öyrəndiklərimi harada istifadə edə bilərəm?\n- Tədqiqat sualına indi necə cavab verərdim?',
      'Refleksiya suallarını verir, şagirdlərin fikirlərini dinləyir.',
      'Suallara cavab verir, öyrəndiklərini dəyərləndirirlər.'
    ),
    homework: stage(
      `- Asan: dərslikdə "${topic}" mövzusunu oxumaq və əsas anlayışları dəftərə yazmaq.\n- Orta: mövzu üzrə 2-3 çalışmanı yerinə yetirmək.\n- Çətin: mövzunun gündəlik həyatda tətbiqinə aid qısa təqdimat və ya yaradıcı iş hazırlamaq.`,
      'Ev tapşırığını izah edir, çətinlik səviyyəsini seçməyə imkan verir.',
      'Tapşırığı qeyd edir, aydın olmayan məqamları soruşurlar.'
    ),
  };
  for (const k of STAGE_KEYS) stages[k].minutes = timing[k];

  return {
    concept: `Dərs "${topic}" mövzusunu ${profile.activity} vasitəsilə öyrənməyə yönəlib. (Metodiki şablon qaralaması — məzmunu mövzuya uyğun konkretləşdirin.)`,
    goals: {
      general: `Şagirdlərdə "${topic}" mövzusu üzrə sistemli bilik formalaşdırmaq və onu tətbiq etmə bacarığını inkişaf etdirmək.`,
      knowledge: `"${topic}" mövzusunun əsas anlayışlarını, qayda və qanunauyğunluqlarını mənimsəmək.`,
      skills: 'Təhlil etmə, müqayisə etmə, nəticə çıxarma və fikrini əsaslandırma bacarıqlarını inkişaf etdirmək.',
      practical: `Öyrənilən bilikləri ${subject} fənni üzrə praktik tapşırıqlarda və gündəlik həyat situasiyalarında tətbiq etmək.`,
      upbringing: 'Əməkdaşlıq, bir-birini dinləmə, məsuliyyət və elmi maraq hisslərini tərbiyə etmək.',
    },
    outcomes: {
      know: `- "${topic}" mövzusunun əsas anlayışlarını sadalayır.\n- Əsas qayda və qanunauyğunluqları bilir.`,
      explain: '- Anlayışların mahiyyətini öz sözləri ilə izah edir.\n- Nümunələr əsasında səbəb-nəticə əlaqələrini izah edir.',
      perform: '- Mövzuya aid tapşırıq və çalışmaları yerinə yetirir.\n- İş vərəqindəki suallara cavab verir.',
      demonstrate: '- Qrupda əməkdaşlıq edir.\n- Öyrəndiyini yeni situasiyada tətbiq edir və nəticəni təqdim edir.',
    },
    methods: prefs.methods?.length ? prefs.methods : profile.methods,
    methodsRationale: `Seçilmiş metodlar şagirdlərin fəal iştirakını, ${profile.activity} vasitəsilə biliyin müstəqil qazanılmasını təmin edir.`,
    resources: prefs.resources?.length ? prefs.resources : profile.resources,
    extraResources: `- "${topic}" mövzusuna aid iş vərəqləri (${groups} qrup üçün)\n- Mövzuya uyğun əyani vəsait və ya rəqəmsal resurs (müəllim tərəfindən seçiləcək)`,
    researchQuestion: rq,
    timing,
    stages,
    differentiation: {
      support: `- "${topic}" mövzusunun əsas anlayışlarını nümunə əsasında tapmaq və uyğunlaşdırmaq.\n- Müəllimin hazırladığı addım-addım göstərişli tapşırığı yerinə yetirmək.`,
      core: `- Mövzuya aid standart çalışmaları müstəqil yerinə yetirmək.\n- Nəticəni qısa şəkildə izah etmək.`,
      advanced: `- "${topic}" mövzusu üzrə qeyri-standart, yaradıcı tapşırıq yerinə yetirmək.\n- Öz tapşırığını tərtib edib sinif yoldaşlarına təqdim etmək.`,
    },
  };
}
