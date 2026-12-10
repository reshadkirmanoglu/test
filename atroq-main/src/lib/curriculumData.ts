// src/lib/curriculumData.ts
// EDUNEX Rəsmi Dərslik Proqramlarına Uyğun Tam Mövzu Bazası (I-XI Siniflər)
// Bütün ümumtəhsil məktəb fənləri üzrə rəsmi tədris mündəricatı

export type SubjectCategory = 'exact' | 'humanitarian' | 'social' | 'applied';

export interface SubjectMetadata {
  id: string;
  name: string;
  category: SubjectCategory;
  iconName: string;
  grades: string[];
  description: string;
}

export const ALL_SCHOOL_SUBJECTS: SubjectMetadata[] = [
  // 1. ƏSAS FƏNLƏR (Azərbaycan dili -> Riyaziyyat -> Xarici dillər)
  {
    id: 'azerbaycan_dili',
    name: 'Azərbaycan dili',
    category: 'humanitarian',
    iconName: 'BookMarked',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Fonetika, leksikologiya, morfologiya, sintaksis və nitq inkişafı'
  },
  {
    id: 'riyaziyyat',
    name: 'Riyaziyyat',
    category: 'exact',
    iconName: 'Calculator',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Baza riyazi biliklər, hesab əməlləri, məntiq və kəmiyyətlər'
  },
  {
    id: 'ingilis_dili',
    name: 'İngilis dili',
    category: 'humanitarian',
    iconName: 'Languages',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Vocabulary, Grammar, Reading comprehension, Listening & Writing'
  },
  {
    id: 'alman_dili',
    name: 'Alman dili',
    category: 'humanitarian',
    iconName: 'Languages',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Alman dili qrammatikası, leksika, oxu və dinləmə (Hörverstehen)'
  },
  {
    id: 'fransiz_dili',
    name: 'Fransız dili',
    category: 'humanitarian',
    iconName: 'Flag',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Fransız dili qrammatikası, lüğət ehtiyatı, oxu və dinləmə bacarıqları'
  },
  {
    id: 'rus_dili',
    name: 'Rus dili',
    category: 'humanitarian',
    iconName: 'Globe',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Русский язык: фонетика, грамматика, лексика и речевая деятельность'
  },
  {
    id: 'ereb_dili',
    name: 'Ərəb dili',
    category: 'humanitarian',
    iconName: 'Languages',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Ərəb dili əlifbası, sərf və nəhv (morfologiya və sintaksis), leksika və mətn təhlili'
  },
  {
    id: 'fars_dili',
    name: 'Fars dili',
    category: 'humanitarian',
    iconName: 'Languages',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Fars dili fonetikası, leksikologiya, izafət tərkibi, qrammatika və mətn təhlili'
  },

  // 2. DƏQİQ VƏ TƏBİƏT FƏNLƏRİ
  {
    id: 'cebr',
    name: 'Cəbr',
    category: 'exact',
    iconName: 'Binary',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Tənliklər, bərabərsizliklər, funksiyalar, triqonometriya və riyazi analiz'
  },
  {
    id: 'hendese',
    name: 'Həndəsə',
    category: 'exact',
    iconName: 'Shapes',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Planimetriya, fiqurların sahəsi, fəza fiqurları və stereometriya'
  },
  {
    id: 'fizika',
    name: 'Fizika',
    category: 'exact',
    iconName: 'Atom',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Mexanika, termodinamika, elektrodinamika, optika və atom fizikası'
  },
  {
    id: 'kimya',
    name: 'Kimya',
    category: 'exact',
    iconName: 'FlaskConical',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Maddələrin quruluşu, qeyri-üzvi və üzvi kimya, kimyəvi reaksiyalar'
  },
  {
    id: 'biologiya',
    name: 'Biologiya',
    category: 'exact',
    iconName: 'Dna',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Botanika, zoologiya, insan anatomiyası, sitologiya və genetika'
  },
  {
    id: 'tebiet',
    name: 'Təbiət',
    category: 'exact',
    iconName: 'Leaf',
    grades: ['5-ci sinif'],
    description: 'Təbiət hadisələri, canlılar aləmi və yer kürəsinin əsasları'
  },
  {
    id: 'informatika',
    name: 'İnformatika',
    category: 'exact',
    iconName: 'Cpu',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'İnformasiya prosesləri, alqoritmlər, proqramlaşdırma və şəbəkələr'
  },
  {
    id: 'edebiyyat',
    name: 'Ədəbiyyat',
    category: 'humanitarian',
    iconName: 'Feather',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Şifahi xalq ədəbiyyatı, klassik və müasir Azərbaycan ədəbiyyatı'
  },

  // 3. İCTİMAİ VƏ TARİX
  {
    id: 'azerbaycan_tarixi',
    name: 'Azərbaycan tarixi',
    category: 'social',
    iconName: 'Landmark',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Qədim dövrlərdən müasir dövrə qədər Azərbaycan dövlətçilik tarixi'
  },
  {
    id: 'umumi_tarix',
    name: 'Ümumi tarix',
    category: 'social',
    iconName: 'Hourglass',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Qədim Şərq, Antik dövr, Orta əsrlər, Yeni və Ən yeni dünya tarixi'
  },
  {
    id: 'cografiya',
    name: 'Coğrafiya',
    category: 'social',
    iconName: 'Compass',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Fiziki, iqtisadi və sosial coğrafiya, xəritəşünaslıq və qlobal proseslər'
  },
  {
    id: 'heyat_bilgisi',
    name: 'Həyat bilgisi',
    category: 'social',
    iconName: 'HeartHandshake',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif'],
    description: 'İnsan və cəmiyyət, təhlükəsizlik qaydaları, mənəvi dəyərlər və hüquq'
  },

  // 4. TƏTBİQİ VƏ XÜSUSİ FƏNLƏR
  {
    id: 'texnologiya',
    name: 'Texnologiya',
    category: 'applied',
    iconName: 'Wrench',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif'],
    description: 'Materialşünaslıq, qrafika, konstruksiya, emal və məişət mədəniyyəti'
  },
  {
    id: 'musiqi',
    name: 'Musiqi',
    category: 'applied',
    iconName: 'Music',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif'],
    description: 'Musiqi savadı, notlar, Azərbaycan xalq musiqisi, bəstəkarlar və janrlar'
  },
  {
    id: 'tesviri_incesenet',
    name: 'Təsviri incəsənət',
    category: 'applied',
    iconName: 'Palette',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif'],
    description: 'Rəngkarlıq, qrafika, heykəltəraşlıq, dekorativ sənət və memarlıq'
  },
  {
    id: 'fiziki_terbiye',
    name: 'Fiziki tərbiyə',
    category: 'applied',
    iconName: 'Activity',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Gimnastika, hərəkətli oyunlar, atletika, idman oyunları və sağlamlıq'
  },
  {
    id: 'cagirisaqedərki_hazirliq',
    name: 'Çağırışaqədərki hazırlıq',
    category: 'applied',
    iconName: 'ShieldAlert',
    grades: ['10-cu sinif', '11-ci sinif'],
    description: 'Hərbi nizamnamələr, sıra hazırlığı, mülki müdafiə və ilk tibbi yardım'
  },
  {
    id: 'mentiq',
    name: 'Məntiq',
    category: 'applied',
    iconName: 'BrainCircuit',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    description: 'Məntiqi mühakimə, fiqur əlaqələri, riyazi qanunauyğunluqlar və verbal testlər'
  }
];

// RƏSMİ DƏRSLİK MÜNDƏRİCATI ÜZRƏ MÖVZU BAZASI
export const CURRICULUM_DATA: Record<string, Record<string, string[]>> = {
  // -------------------------------------------------------------
  // AZƏRBAYCAN DİLİ (1 - 11)
  // -------------------------------------------------------------
  'Azərbaycan dili': {
    '1-ci sinif': [
      'Səslər və hərflər: Sait və samit səslər',
      'Heca və sözün hecalara bölünməsi',
      'Böyük və kiçik hərflərin yazılışı',
      'Cümlə və cümlənin sonunda nöqtə, sual, nida işarələri',
      'Ad, əlamət və hərəkət bildirən sadə sözlər'
    ],
    '2-ci sinif': [
      'Əlifba sırası və lüğətlə iş',
      'Qalın və incə saitlər, ahəng qanununa ilkin baxış',
      'Sözlərin sətirdən sətrə keçirilməsi qaydaları',
      'Ad bildirən sözlər (Kim? Nə? Hara?)',
      'Əlamət bildirən sözlər (Necə? Nə cür? Hansı?)',
      'Hərəkət bildirən sözlər (Nə edir? Nə etdi? Nə edəcək?)'
    ],
    '3-cü sinif': [
      'Sözün tərkibi: Kök və leksik/qrammatik şəkilçilər',
      'Sözönü və sözsonu şəkilçilər',
      'Eyniköklü sözlər',
      'Yaxınmənalı və əksmənalı sözlər (Sinonimlər və antonimlər)',
      'İsim: Tək və cəm isimlər, xüsusi və ümumi isimlər',
      'Cümlənin məqsəd və intonasiyaya görə növləri'
    ],
    '4-cü sinif': [
      'Ahəng qanunu və onun söz yaradıcılığında rolu',
      'İsmin halları və şəkilçiləri',
      'Sifət və onun cümlədə rolu',
      'Say: Miqdar və sıra sayları',
      'Əvəzlik: Şəxs əvəzlikləri',
      'Feil: İndiki, keçmiş və gələcək zamanlar',
      'Mətnin quruluşu: Giriş, əsas hissə və nəticə'
    ],
    '5-ci sinif': [
      'Oxu: Mətnin tərkib hissələri (giriş, əsas hissə, nəticə), məzmun və struktur',
      'Oxu: Həqiqi və məcazi mənalı sözlər, kontekstə uyğun mənanın dəqiqləşdirilməsi',
      'Yazı: Rabitəli yazı vərdişləri, plan tərtib etmək və hissələrin əlaqələndirilməsi',
      'Fonetika: Danışıq səsləri, saitlərin növləri (qalın/incə, açıq/qapalı, dodaqlanan/dodaqlanmayan)',
      'Fonetika: Samitlərin növləri (kar və cingiltili samitlər)',
      'Fonetika: Sözün hərf və səs tərkibi, «o» saitinin [a] kimi tələffüzü',
      'Fonetika: Söz sonunda b, c, d, g samitlərinin tələffüzü və yazılışı',
      'Fonetika: «K» və «Q» samitlərinin yazılışı və tələffüzü',
      'Fonetika: Qoşa samitlə bitən təkhecalı sözlər (eynicinsli və müxtəlifcinsli)',
      'Fonetika: Söz ortasında yanaşı gələn tt, kk, pp, qq samitlərinin tələffüzü',
      'Fonetika: Ahəng qanunu, heca, sözün yazılışı və deyilişinə görə fonetik təhlili',
      'Leksika: Sözün leksik və qrammatik mənası, əsas və köməkçi nitq hissələrinin fərqi',
      'Leksika: Sözün ilkin (həqiqi) və məcazi mənası, çoxmənalı sözlər',
      'Leksika: Omonimlər, omonim sözlərlə çoxmənalı sözlərin müqayisəsi',
      'Leksika: Sinonimlər və antonimlər, frazeoloji birləşmələr (sabit söz birləşmələri), terminlər',
      'Leksika: Sözün leksik təhlili',
      'Sözün tərkibi: Kök və şəkilçi, leksik və qrammatik şəkilçilər (1, 2 və 4 variantlı)',
      'Söz yaradıcılığı: Bitişdirici samitlər (n, y, s), sadə, düzəltmə və mürəkkəb sözlər (bitişik, defislə, ayrı)',
      'Sözün tərkibinə görə təhlili'
    ],
    '6-cı sinif': [
      'Morfologiya: Əsas və köməkçi nitq hissələri',
      'İsim: Əşya adı bildirməsi, konkret və mücərrəd isimlər, ümumi və xüsusi isimlər',
      'İsim: Quruluşca növləri (sadə, düzəltmə və mürəkkəb isimlər)',
      'İsim: Tək və cəm formaları, toplu isimlər və cəm isimlərdən fərqi',
      'İsim: İsmin halları (adlıq, yiyəlik, yönlük, təsirlik, yerlik, çıxışlıq)',
      'İsim: Qeyri-müəyyənlik bildirən yiyəlik və qeyri-müəyyənlik bildirən təsirlik hal',
      'İsim: Adlıq, qeyri-müəyyən yiyəlik və qeyri-müəyyən təsirlik halların fərqləndirilməsi',
      'İsim: Yönlük və çıxışlıq halda olan bəzi sözlərin tələffüzü',
      'İsim: Mənsubiyyətə görə dəyişmə (mənbə, mövqe, mənafe, tale, mənşə, su, nə sözləri)',
      'İsim: İkihecalı isimlərin kökündə qapalı saitin düşməsi və xəbərlik şəkilçiləri',
      'Sifət: Əşyaya aid əlamət və keyfiyyət bildirməsi, quruluşca növləri (sadə, düzəltmə, mürəkkəb - bitişik və defislə)',
      'Sifət: Sifətin dərəcələri (adi, azaltma, çoxaltma) və yaranma üsulları',
      'Say: Miqdar və sıra bildirməsi, quruluşca növləri (sadə, düzəltmə, mürəkkəb)',
      'Say: Miqdar saylarının növləri (müəyyən, qeyri-müəyyən, kəsr sayları) və sıra sayları',
      'Say: Numerativ sözlər və onların işlənmə məqamları',
      'Say: Sayların yazılışı (sözlə, ərəb və Roma rəqəmləri ilə, defislə), şəkilçilərin yazılışı',
      'Say: Saylarla işlənən isimlərin təkdə və cəmdə olması'
    ],
    '7-ci sinif': [
      'Əvəzlik: Əsas nitq hissələrinin yerində işlənməsi, quruluşca növləri (sadə, düzəltmə, mürəkkəb)',
      'Əvəzlik: Mənaca növləri (şəxs - I, II, III şəxs təkdə və cəmdə, işarə, sual, qeyri-müəyyən, təyini)',
      'Əvəzlik: «O», «bu» əvəzliklərindən sonra vergülün işlənməsi qaydaları',
      'Feil: Əşyanın hərəkətini bildirməsi, təsdiq və inkar, şəxsə görə dəyişmə',
      'Feil: Quruluşca növləri (sadə, düzəltmə, mürəkkəb - defislə və ayrı yazılan feillər)',
      'Təsriflənən feillər: Feilin şəkilləri (xəbər, əmr, arzu, vacib, lazım, şərt)',
      'Feil: Xəbər şəkli, zamanlar (indiki, keçmiş, gələcək) və yazılışı/tələffüzü',
      'Feil: Hərəkətin subyekti və obyekti, qrammatik məna növləri (məlum, məchul, şəxssiz, qayıdış, qarşılıq-birgəlik, icbar)',
      'Feil: İdi, imiş, isə köməkçi sözləri (hissəcikləri), keçmiş zaman və şərt şəkli ilə fərqləri',
      'Feil: Cümlədə «isə» hissəciyinin qoşulduğu sözdən sonra vergülün işlənməsi',
      'Təsriflənməyən feillər: Məsdər (feil və ismin xüsusiyyətləri)',
      'Təsriflənməyən feillər: Feili sifət (feil və sifətin xüsusiyyətləri, feildən düzələn sifətlərdən fərqi)',
      'Təsriflənməyən feillər: Feili bağlama (feil və zərfin xüsusiyyətləri, yerinə görə zərflə fərqi)',
      'Zərf: Hərəkəti izah etməsi, quruluşca növləri (sadə, düzəltmə, mürəkkəb - bitişik, defislə, ayrı)',
      'Zərf: Mənaca növləri (tərzi-hərəkət, zaman, yer, kəmiyyət zərfləri)',
      'Zərf: Həm zərf, həm də digər nitq hissələri kimi işlənə bilən sözlər',
      'Köməkçi nitq hissələri: Qoşma (məna çalarları, çoxhecalı ayrı, təkhecalı bitişik)',
      'Köməkçi nitq hissələri: Bağlayıcı (əlaqələndirmə, vergülün işlənməsi, mürəkkəb bağlayıcılar)',
      'Köməkçi nitq hissələri: Ədat (fikrin təsirliliyi, bitişik və ayrı yazılan ədatlar, təsdiq/inkar ədatlarında vergül)',
      'Köməkçi nitq hissələri: Modal sözlər (münasibət bildirməsi, vergülün işlənməsi)',
      'Köməkçi nitq hissələri: Nida (hiss-həyəcan, vergül və nida işarəsinin işlənməsi)',
      'Əsas və köməkçi nitq hissələrinin omonimliyi, sinonimliyi, şəkilçilərdən fərqləndirilməsi',
      'Sözün morfoloji təhlili'
    ],
    '8-ci sinif': [
      'Sintaksis: Söz birləşməsi (sərbəst söz birləşmələri), əsas və asılı tərəflər',
      'Söz birləşməsi: Əsas tərəfə görə növləri (ismi və feili birləşmələr)',
      'Mürəkkəb adlar və onların yazılışı (baş hərflər, mirzə, hacı, şah və s.)',
      'Feili birləşmələr və tərkiblər: Məsdər tərkibləri, feili sifət tərkibləri, feili bağlama tərkibləri',
      'Sintaktik əlaqələr: Tabesizlik əlaqəsi və Tabelilik əlaqəsi (hal, mənsubiyyət, xəbərlik şəkilçilərinin rolu)',
      'Sintaktik əlaqələr: Uzlaşma əlaqəsi (xəbərin mübtəda ilə şəxsə və kəmiyyətə görə uzlaşması)',
      'Cümlənin baş üzvləri: Qrammatik əsas, Mübtəda və ifadə vasitələri (obyektin mübtəda yerində çıxış etməsi)',
      'Cümlənin baş üzvləri: Xəbər, feili və ismi xəbər (var, yox, lazım, mümkün, deyil sözləri)',
      'Cümlənin ikincidərəcəli üzvləri: Tamamlıq və onun ifadə vasitələri',
      'Cümlənin ikincidərəcəli üzvləri: Təyin və ifadə vasitələri (bütün cümlə üzvlərinə aid olması)',
      'Cümlənin ikincidərəcəli üzvləri: Zərflik və mənaca növləri (tərzi-hərəkət, zaman, yer, səbəb, məqsəd, kəmiyyət)',
      'Həmcins üzvlər: Tabesizlik əlaqəsi, bağlayan vasitələr, qrammatik şəkilçi/köməkçi söz ixtisarı',
      'Həmcins üzvlərdə ümumiləşdirici sözlər və durğu işarələrinin işlənməsi',
      'Cümlədə söz sırası və söz sırasının pozulması halları',
      'Əlavələr: Cümlə üzvlərinin əlavəsi və durğu işarələri',
      'Ara sözlər: Fikrə münasibət bildirməsi və durğu işarələri',
      'Xitab: Müraciət olunanı bildirməsi və xitabla bağlı durğu işarələri'
    ],
    '9-cu sinif': [
      'Cümlə: Məqsəd və intonasiyaya görə növləri (nəqli, sual, əmr, nida cümlələri)',
      'Baş üzvlərin iştirakına görə sadə cümlə növləri: Müəyyən şəxsli və Qeyri-müəyyən şəxsli cümlə',
      'Sadə cümlə növləri: Ümumi şəxsli cümlə və Şəxssiz cümlə',
      'Sadə cümlə növləri: Adlıq cümlə və Söz-cümlə (ifadə vasitələri)',
      'Cümlənin quruluşca növləri: Sadə cümlə və Mürəkkəb cümlə (qrammatik əsasların sayı)',
      'Mürəkkəb cümlə: Tabesiz mürəkkəb cümlə və tərkib hissələri bağlayan vasitələr (intonasiya, tabesizlik bağlayıcıları)',
      'Mürəkkəb cümlə: Tabeli mürəkkəb cümlə, baş və budaq cümlə, bağlanma vasitələri və budaq cümlə növləri',
      'Cümlənin və mətndəki cümlələrin sintaktik təhlili',
      'Dialoqlarda durğu işarələri',
      'Durğu işarələri: Nöqtə, sual, nida, vergül, qoşa (iki) nöqtə, dırnaqlar, tire qaydaları',
      'Oxu: Mətndəki əsas fikir, fakt və dəlillərlə əsaslandırma, zəngin söz ehtiyatı',
      'Yazı: Dil qaydalarını yazılı nitqə tətbiq etmə, sitatlardan istifadə etməklə mülahizələri qüvvətləndirmə'
    ],
    '10-cu sinif': [
      'Dil və nitq mədəniyyəti, ədəbi dilin normaları',
      'Fonetika və orfoepiya normaları, sözlərin düzgün vurğulanması',
      'Leksik norma və sözün yerində işlədilməsi',
      'Qrammatik norma: Morfoloji və sintaktik normalar',
      'Üslubiyyat: Funksional üslublar (Bədii, elmi, publisistik, rəsmi-işgüzar, məişət)',
      'Mətnşünaslıq: Mətnin mövzusu, ideyası, abzas və kompozisiya quruluşu'
    ],
    '11-ci sinif': [
      'Mətn üzərində kompleks təhlil və situasiya tapşırıqları',
      'Mətnin məntiqi ardıcıllığı və semantik bütövlüyü',
      'Etimologiya və lüğətlər, neologizmlər və arxaizmlər',
      'Dövlət İmtahan Mərkəzi (DİM) Buraxılış və Qəbul modelinə uyğun qrammatik inteqrasiya',
      'Mürəkkəb sintaktik konstruksiyalar və çoxbudaqlı tabeli mürəkkəb cümlələr'
    ]
  },

  // -------------------------------------------------------------
  // ƏDƏBİYYAT (5 - 11)
  // -------------------------------------------------------------
  'Ədəbiyyat': {
    '5-ci sinif': [
      'Şifahi xalq ədəbiyyatı: Nağıllar, atalar sözləri və tapmacalar',
      'Bədii əsərlərdə təbiət təsvirləri və mənzərə',
      'Nizami Gəncəvi: «Kərpickəsən kişinin dastanı»',
      'Məhəmməd Füzuli: «Meyvələrin söhbəti»',
      'Cəlil Məmmədquluzadə: «Qurbanəli bəy» hekayəsi',
      'Səməd Vurğun: «Azərbaycan» şeri və vətənpərvərlik motivləri'
    ],
    '6-cı sinif': [
      'Əfsanələr və rəvayətlər, xalq dastanları',
      '«Kitabi-Dədə Qorqud» dastanı: «Basatın Təpəgözü öldürdüyü boy»',
      'Xaqani Şirvani: «Gənclərə nəsihət»',
      'Şah İsmayıl Xətayi: «Dəhnamə» poemasından parçalar',
      'Mirzə Ələkbər Sabir: Satirik şeirlər və uşaq mənzumələri',
      'Abdulla Şaiq: İbrətamiz mənzum hekayələr'
    ],
    '7-ci sinif': [
      'Qəhrəmanlıq dastanları: «Koroğlu» dastanı («Koroğlu ilə Dəli Həsən»)',
      'Nizami Gəncəvi: «Sirlər xəzinəsi» və «Xosrov və Şirin» poemaları',
      'İmadəddin Nəsimi: Fəlsəfi qəzəlləri və ana dili sevgisi',
      'Molla Pənah Vaqif: Qoşmalar və realizmin başlanğıcı',
      'Mirzə Fətəli Axundzadə: «Hekayəti-Müsyö Jordan və Dərviş Məstəli Şah»',
      'Bədii təsvir və ifadə vasitələri: Epitet, təşbeh, metafora, mübaliğə'
    ],
    '8-ci sinif': [
      'Klassik lirika: Qəzəl, qəsidə, qitə, rübai janrları',
      'Məhəmməd Füzuli: «Leyli və Məcnun» poeması (məzmun və ideya)',
      'Qasım bəy Zakir: Təmsillər və ictimai satiralar',
      'Nəcəf bəy Vəzirov: «Müsibəti-Fəxrəddin» dramı',
      'Cəlil Məmmədquluzadə: «Anamın kitabı» pyesi',
      'Hüseyn Cavid: «Ana» dramı və romantizm cərəyanı'
    ],
    '9-cu sinif': [
      '«Kitabi-Dədə Qorqud» dastanının tam ideya-bədii xüsusiyyətləri',
      'Nizami Gəncəvi: «İsgəndərnamə» poeması («Şərəfnamə» və «İqbalnamə»)',
      'Məhəmməd Füzuli: «Şikayətnamə» bədii nəsri',
      'Mirzə Fətəli Axundzadə: «Aldanmış kəvakib» povesti',
      'Mirzə Ələkbər Sabir: «Hophopnamə» əsərləri və ictimai tənqid',
      'Əhməd Cavad: «Səsli qız» poeması və istiqlal poeziyası',
      'Cəfər Cabbarlı: «Oqtay Eloğlu» və «Almaz» pyesləri'
    ],
    '10-cu sinif': [
      'Azərbaycan ədəbiyyatının qədim və orta əsrlər mərhələsi',
      'İmadəddin Nəsimi poeziyasında insan konsepsiyası',
      'Şah İsmayıl Xətayi: Həm hökmdar, həm şair kimi yaradıcılığı',
      'Molla Vəli Vidadi və Molla Pənah Vaqif dostluğu və yaradıcılığı',
      'Xurşidbanu Natəvan və Aşıq Ələsgər yaradıcılığı',
      'XX əsr ədəbiyyatı: Məhəmmədhüseyn Şəhriyar: «Heydərbabaya salam»',
      'Bəxtiyar Vahabzadə: «Gülüstan» poeması'
    ],
    '11-ci sinif': [
      'Müasir Azərbaycan ədəbiyyatı və istiqlal dövrü',
      'İsmayıl Şıxlı: «Dəli Kür» romanı (obrazlar sistemi və kolorit)',
      'İlyas Əfəndiyev: «Xurşidbanu Natəvan» tarixi dramı',
      'Anar və Elçin yaradıcılığı: Hekayə və povestlər',
      'Qarabağ müharibəsi və Zəfər dövrü ədəbiyyatı',
      'DİM Qəbul imtahanı üzrə ədəbi nəzəriyyə, şeir quruluşu və vəznlər (Heca və Əruz)'
    ]
  },

  // -------------------------------------------------------------
  // RİYAZİYYAT (1 - 11 RƏSMİ DƏRSLİK MÜNDƏRİCATI ÜZRƏ BÜTÜN MÖVZULAR)
  // -------------------------------------------------------------
  'Riyaziyyat': {
    '1-ci sinif': [
      '1-dən 10-a qədər ədədlər və sayma',
      'Əşyaların müqayisəsi: Çox, az, bərabər',
      '10 dairəsində toplama və çıxma əməlləri',
      'Sıfır (0) rəqəmi və onun mənası',
      '11-dən 20-yə qədər ədədlər və mərtəbə anlayışı (onluq və təklik)',
      '20 dairəsində toplama və çıxma',
      'Həndəsi fiqurlar: Nöqtə, düz xətt, əyri xətt, parça',
      'Müstəvi fiqurları: Dairə, kvadrat, üçbucaq, düzbucaqlı',
      'Fəza fiqurları: Kub, silindr, kürə, konus',
      'Ölçmə: Uzunluğun addım və santimetrlə ölçülməsi',
      'Kütlə anlayışı: Kiloqram (ağır və yüngül)',
      'Tutum anlayışı: Litr',
      'Zaman anlayışı: Saat, günün hissələri, həftənin günləri',
      'Pulumuz: Qəpiklər və manat',
      'Sadə birəməlli mətnli məsələlərin həlli'
    ],
    '2-ci sinif': [
      '100 dairəsində ədədlərin oxunuşu, yazılışı və mərtəbə qiymətləri',
      'Tək və cüt ədədlər',
      'Ədədlərin müqayisəsi və ədəd oxunda təsviri',
      'İkirəqəmli ədədlərin onluq keçməklə və onluq keçmədən toplanması',
      'İkirəqəmli ədədlərin onluq ayırmaqla və onluq ayırmadan çıxılması',
      'Toplama və çıxmanın qarşılıqlı əlaqəsi və yoxlanılması',
      'Məchul toplananın, azalanın və çıxılanın tapılması (Sadə tənliklər)',
      'Vurma anlayışı: Eyni toplananların cəmi',
      'Bölmə anlayışı: Bərabər hissələrə bölmə',
      '2, 3, 4 və 5-ə vurma və bölmə cədvəli',
      '0 və 1-in vurma və bölmədə xassələri',
      'Uzunluq vahidləri: Santimetr, desimetr, metr',
      'Kütlə vahidləri: Qram və kiloqram',
      'Tutum: Litr və qabların tutumu',
      'Vaxt: Saat və dəqiqə, sutka, ay, il',
      'Bucağın növləri və çoxbucaqlılar (üçbucaq, dördbucaqlı, beşbucaqlı)',
      'Fiqurların perimetrinin tapılması',
      'Simmetriya anlayışı və simmetriya oxu',
      'Məlumatın toplanması və piktoqramlar',
      'İkiəməlli mətnli məsələlərin həlli'
    ],
    '3-cü sinif': [
      '1000 dairəsində ədədlər: Yüzlük, onluq və təkliklər',
      'Üçrəqəmli ədədlərin müqayisəsi və yuvarlaqlaşdırılması',
      'Üçrəqəmli ədədlərin mərtəbə keçməklə sütun şəklində toplanması',
      'Üçrəqəmli ədədlərin sütun şəklində çıxılması',
      '6, 7, 8 və 9-a vurma və bölmə cədvəli (Tam vurma cədvəli)',
      'Qalıqlı bölmə və onun xassəsi',
      'İkirəqəmli və üçrəqəmli ədədin birrəqəmli ədədə vurulması',
      'İkirəqəmli və üçrəqəmli ədədin birrəqəmli ədədə bölünməsi',
      'Əməllər sırası və mötərizəli ifadələrin qiymətinin hesablanması',
      'Dəyişənli ifadələr və sadə tənliklər',
      'Kəsrlərə giriş: Bütöv və hissə, pay və məxrəc',
      'Ədədin hissəsinin və hissəsinə görə ədədin tapılması',
      'Uzunluq vahidləri: Millimetr, santimetr, desimetr, metr, kilometr',
      'Kütlə vahidləri: Qram, kiloqram, ton',
      'Vaxt vahidləri: Saniyə, dəqiqə, saat, əsr',
      'Düzbucaqlı və kvadratın perimetri və sahəsi ($S = a \\cdot b$)',
      'Dairə və çevrə: Mərkəz, radius və diametr',
      'Məlumatın təqdimatı: Cədvəllər və sütunlu qrafiklər (barqraflar)',
      'Mürəkkəb mətnli məsələlərin model qurmaqla həlli'
    ],
    '4-cü sinif': [
      'Milyon dairəsində çoxrəqəmli ədədlər: Siniflər və mərtəbələr',
      'Çoxrəqəmli ədədlərin oxunuşu, yazılışı, müqayisəsi və yuvarlaqlaşdırılması',
      'Çoxrəqəmli ədədlərin yazılı toplanması və çıxılması',
      'Çoxrəqəmli ədədin ikirəqəmli və üçrəqəmli ədədə vurulması',
      'Çoxrəqəmli ədədin ikirəqəmli ədədə bölünməsi (qalıqlı və qalıqsız)',
      'Hesab əməllərinin xassələri: Yerdəyişmə, qruplaşdırma və paylama',
      'Kəsrlər: Düzgün və düzgün olmayan kəsrlər, qarışıq ədədlər',
      'Məxrəcləri eyni olan kəsrlərin toplanması və çıxılması',
      'Sürət, zaman və gedilən yol məsələləri ($v = s / t, s = v \\cdot t$)',
      'Qarşı-qarşıya və eyni istiqamətdə hərəkət məsələləri',
      'İş və məhsuldarlıq məsələləri',
      'Bucağın növləri və dərəcə ölçüsü, transportirlə ölçmə',
      'Üçbucaqların bucaqlarına və tərəflərinə görə növləri',
      'Dördbucaqlılar: Düzbucaqlı, kvadrat, romb, trapesiya',
      'Mürəkkəb fiqurların perimetri və sahəsi',
      'Düzbucaqlı paralelepiped və kub, onların həcmi ($V = a \\cdot b \\cdot c$)',
      'Statistik məlumatların təhlili: Orta qiymət, mod və median',
      'Ehtimal anlayışına ilkin baxış'
    ],
    '5-ci sinif': [
      'Həqiqi ədədlər: Natural ədədlər və onların onluq say sistemində yazılışı',
      'Natural ədədlər: Bölünən və bölən, tam və qalıqlı bölmə',
      'Bölünmə əlamətləri (2, 3, 5, 9 və 10-a bölünmə)',
      'Sadə və mürəkkəb ədədlər, ədədin sadə vuruqlara ayrılması',
      'Ən böyük ortaq bölən (ƏBOB) və ən kiçik ortaq bölünən (ƏKOB)',
      'Natural ədədlər üzərində hesab əməlləri və əməllərin xassələri',
      'Adi kəsrlər: Kəsrin əsas xassəsi, kəsrlərin ixtisarı və müqayisəsi',
      'Düzgün və düzgün olmayan kəsrlər, qarışıq ədədlər',
      'Məxrəcləri eyni və müxtəlif olan adi kəsrlərin toplanması və çıxılması',
      'Adi kəsrlərin vurulması və bölünməsi, qarşılıqlı tərs ədədlər',
      'Ədədin hissəsinin və hissəsinə görə ədədin tapılması',
      'Onluq kəsrlər və onların onluq kəsr şəklində yazılışı',
      'Onluq kəsrlər üzərində hesab əməlləri (toplama, çıxma, vurma, bölmə)',
      'Adi kəsrin onluq kəsrə və onluq kəsrin adi kəsrə çevrilməsi',
      'Ölçmə: Kəmiyyətlərin ölçü vahidləri və onlar arasındakı əlaqə',
      'Ən sadə həndəsi fiqurlar: Parça, şüa, bucaq və dərəcə ölçüsü',
      'Çoxbucaqlılar: Düzbucaqlı, kvadrat, perimetr və sahə düsturları',
      'Fəza fiqurları: Düzbucaqlı paralelepipedin və kubun həcmi, səthinin sahəsi'
    ],
    '6-cı sinif': [
      'Nisbət və tənasüb: Tənasüb və onun əsas xassəsi',
      'Düz mütənasib və tərs mütənasib kəmiyyətlər, onların xassələri',
      'Ədədin verilmiş ədədlərlə düz və tərs mütənasib hissələrə bölünməsi',
      'Faiz: Ədədin faizinin tapılması və faizinə görə ədədin tapılması',
      'İki ədədin faiz nisbəti və kəmiyyətlərin dəyişməsinin faizlə ifadəsi',
      'Statistika və diaqramlar: Dairəvi və sütunlu diaqramlar',
      'Tam və rasional ədədlər: Müsbət və mənfi ədədlər, koordinat oxu',
      'Rasional ədədlərin koordinat oxu üzərində təsviri',
      'Ədədin modulu (mütləq qiyməti) və rasional ədədlərin müqayisəsi',
      'Rasional ədədlər üzərində əməllər (toplama, çıxma, vurma, bölmə)',
      'Əməllər sırası və mötərizələrin açılması qaydaları',
      'Birdəyişənli xətti tənliklər və tənlik qurmaqla məsələlər həlli',
      'Bərabərsizliklər və koordinat oxunda ədədi aralıqlar',
      'Koordinat müstəvisi: Düzbucaqlı Dekart koordinat sistemi və nöqtənin koordinatları',
      'Çevrə və dairə: Çevrənin uzunluğu ($C = 2\\pi R$) və dairənin sahəsi ($S = \\pi R^2$)',
      'Silindr və onun səthinin sahəsi, həcmi',
      'Məlumatların toplanması və statistik təhlili: Ədədi orta, median, moda və ən böyük fərq',
      'Ehtimal nəzəriyyəsinin elementləri: Təsadüfi hadisə və ehtimalın klassik tərifi'
    ],
    '7-ci sinif': [
      'Rasional ədədlər və dövri onluq kəsrlər, saf və qarışıq dövri kəsrlər',
      'Adi, onluq və dövri kəsrlər üzərində birgə əməllər',
      'Həqiqi ədədlər və onların onluq kəsr şəklində yazılışı',
      'Natural üstlü qüvvət və onun xassələri',
      'Birhədlilər və çoxhədlilər, onların standart şəkli və qüvvəti',
      'Birhədlilər və çoxhədlilər üzərində əməllər (toplama, çıxma, vurma)',
      'Eyniliklər və eynilik çevrilmələri',
      'Müxtəsər vurma düsturları: İki ifadənin cəminin və fərqinin kvadratı',
      'Müxtəsər vurma düsturları: Kvadratlar fərqi, kublar cəmi və kublar fərqi',
      'Çoxhədlinin vuruqlara ayrılması (ortaq vuruq, qruplaşdırma, düsturlar)',
      'Birdəyişənli xətti tənliklər, ona gətirilən tənliklər və məsələlər',
      'Funksiyalar və qrafiklər: Funksiya anlayışı, $y = kx$ və $y = kx + b$ xətti funksiyaları',
      'İkidəyişənli xətti tənliklər sistemi və həlli üsulları (əvəzetmə, cəbri toplama, qrafik)',
      'Tənliklər sistemi qurmaqla məsələlər həlli',
      'Ən sadə həndəsi fiqurlar: Parça, parçaların müqayisəsi və üzərində əməllər',
      'Bucaq: Bucaqların növləri, müqayisəsi, tənböləni, dərəcə ölçüsü',
      'Qonşu və qarşılıqlı bucaqlar və onların xassələri',
      'Perpendikulyar düz xətlər, perpendikulyar və maillər, mailin proyeksiyası',
      'Kəsişən və paralel düz xətlər, iki düz xəttin üçüncü ilə kəsişməsindən alınan bucaqlar',
      'Düz xətlərin paralellik əlamətləri, uyğun tərəfləri paralel və perpendikulyar olan bucaqlar',
      'Üçbucaqlar: Elementləri (median, tənbölən, hündürlük), perimetri',
      'Bərabəryanlı və bərabərtərəfli üçbucağın xassələri',
      'Üçbucağın daxili bucaqlarının cəmi və xarici bucağının xassəsi',
      'Düzbucaqlı üçbucaq və $30^\\circ$-li bucaq qarşısındakı katetin xassəsi',
      'Üçbucaqların konqruyentlik əlamətləri (TBT, BTB, TTT) və üçbucaq bərabərsizliyi',
      'Çevrə və dairə: Toxunan, vətər, mərkəzi bucaq, daxilə və xaricə çəkilmiş çevrələr'
    ],
    '8-ci sinif': [
      'Rasional ifadələr və onlar üzərində hesab əməlləri',
      'Rasional kəsrlərin əsas xassəsi, ixtisarı və eynilik çevrilmələri',
      'İrrasional ifadələr və həqiqi ədədlər: Kvadrat kök, hesabi kvadrat kök və xassələri',
      '$\\sqrt{x^2} = |x|$ eyniliyi, vuruğun kök işarəsi altından çıxarılması və daxil edilməsi',
      'Kvadrat köklər daxil olan ifadələrin çevrilməsi və məxrəcin irrasionallıqdan azad edilməsi',
      'Tam üstlü qüvvət və onun xassələri, ədədin standart şəkli',
      'Dördbucaqlılar və çoxbucaqlılar: Qabarıq çoxbucaqlı və daxili/xarici bucaqların cəmi',
      'Paraleloqram, onun xassələri və əlamətləri',
      'Düzbucaqlı, romb və kvadrat, onların xassələri və əlamətləri',
      'Fales teoremi, üçbucağın və trapesiyanın orta xətti',
      'Trapesiyanın növləri (bərabəryanlı, düzbucaqlı) və xassələri',
      'Birdəyişənli kvadrat tənliklər və kökləri düsturu (Diskriminant)',
      'Viyet teoremi və onun tərsi olan teorem',
      'Kvadrat üçhədlinin vuruqlara ayrılması və kvadrat üçhədlidən tam kvadratın ayrılması',
      'Kvadrat tənliyə gətirilən tənliklər və kəsr-rasional tənliklər',
      'Tənlik qurmaqla məsələlər həlli',
      'Fiqurların sahəsi: Kvadratın, düzbucaqlının, paraleloqramın, üçbucağın, rombun və trapesiyanın sahəsi',
      'Pifaqor teoremi və onun tərsi olan teorem, düzbucaqlı üçbucaqda metrik münasibətlər',
      'Oxşarlıq: Fiqurların oxşarlığı, üçbucaqların oxşarlıq əlamətləri, oxşar fiqurların perimetr və sahələri nisbəti',
      'Düzbucaqlı üçbucaqda iti bucağın triqonometrik funksiyaları (sin, cos, tg, ctg)',
      'Bərabərsizliklər: Ədədi bərabərsizliklər və xassələri, toplanması və vurulması',
      'Birdəyişənli xətti bərabərsizliklər, ikiqat bərabərsizliklər və bərabərsizliklər sistemi',
      'Dəyişəni modul işarəsi daxilində olan tənliklər və bərabərsizliklər',
      'Vektorlar: Müstəvidə vektorlar, uzunluğu, toplanması, çıxılması və ədədə vurulması'
    ],
    '9-cu sinif': [
      'Kvadratik funksiya: $y = ax^2 + bx + c$ funksiyasının xassələri və qrafiki (parabola)',
      'Funksiyanın sıfırları, artma və azalma aralıqları, təpə nöqtəsi və simmetriya oxu',
      'Kvadrat bərabərsizliklər və bərabərsizliklərin intervallar üsulu ilə həlli',
      'Rasional bərabərsizliklər və modullu bərabərsizliklər',
      'Tənliklər sistemi: Biri xətti, digəri ikidərəcəli olan ikidəyişənli tənliklər sistemi',
      'Hər iki tənliyi ikidərəcəli olan ikidəyişənli tənliklər sistemi və məsələlər',
      'Ədədi ardıcıllıqlar: Ardıcıllığın limiti, monoton ardıcıllıq',
      'Ədədi silsilə: Xassələri, $n$-ci hədd və ilk $n$ həddinin cəmi düsturları',
      'Həndəsi silsilə: Xassələri, $n$-ci hədd və ilk $n$ həddinin cəmi düsturları',
      'Sonsuz azalan həndəsi silsilənin cəmi ($|q| < 1$)',
      'Müstəvidə koordinatlar üsulu: Dekart koordinat sistemi, iki nöqtə arasında məsafə, parçanın orta nöqtəsi',
      'Düz xəttin tənliyi, bucaq əmsalı və çevrənin tənliyi',
      'Hərəkət, ox simmetriyası, mərkəzi simmetriya, paralel köçürmə və homotetiya',
      'Vektorlar: Komponentləri, komponentlərinə görə uzunluğu, vektorlar üzərində əməllər, iki vektorun skalyar hasili',
      'Çevrə və dairə: Mərkəzi və daxilə çəkilmiş bucaqlar, çevrədə mütənasib parçalar',
      'Çevrəyə toxunan və kəsənlərin xassələri, daxilə və xaricə çəkilmiş çevrələr',
      'Sinuslar teoremi və Kosinuslar teoremi, üçbucaqların həlli',
      'Düzgün çoxbucaqlılar: Daxilə və xaricə çəkilmiş çevrələrin radiusları düsturları',
      'Çevrənin və qövsün uzunluğu, dairənin və hissələrinin sahəsi, $\\pi$ ədədi',
      'Ölçmə və statistika: Ədədi orta, median, moda və ən böyük fərq',
      'Çoxluqlar və onlar üzərində əməllər, Eyler-Venn diaqramı, sonlu çoxluqların birləşməsi',
      'Birləşmələr nəzəriyyəsi: Toplama və vurma prinsipləri, permutasiyalar, kombinezonlar',
      'Ehtimal nəzəriyyəsi: Yəqin, mümkün olmayan, təsadüfi hadisələr, ehtimalın klassik tərifi',
      'Ehtimalların toplanması və hasili qaydaları, asılı və asılı olmayan hadisələr',
      'Fəza fiqurlarının ilkin təsnifatı: Prizma, silindr, konus, piramida və kürənin səthi və həcmi'
    ],
    '10-cu sinif': [
      'Həqiqi üstlü qüvvət və onun xassələri, həqiqi ədədlərin $n$-ci dərəcədən kökü və xassələri',
      'Qüvvətlərin müqayisəsi, kəsrin məxrəcinin irrasionallıqdan azad edilməsi',
      'İrrasional ifadələrin eynilik çevrilmələri və sadə irrasional tənliklər',
      'Funksiyalar və qrafiklər: Təyin oblastı, qiymətlər çoxluğu, verilmə üsulları, sıfırları',
      'Funksiyanın artması, azalması, dövriliyi, təkliyi, cütlüyü, ekstremumları',
      'Qüvvət funksiyası, mürəkkəb funksiya və tərs funksiya',
      '$y = k/x, y = \\sqrt{x}, y = |x|$ funksiyalarının xassələri və qrafikləri',
      'Triqonometrik funksiyalar: Bucağın dərəcə və radian ölçüsü, qarşılıqlı çevirmə',
      'İxtiyari bucağın sinusu, kosinusu, tangensi və kotangensinin tərifi, xassələri və qrafikləri',
      'Eyni arqumentin triqonometrik funksiyaları arasındakı asılılıqlar və çevirmə düsturları',
      'İki bucağın cəmi və fərqinin triqonometrik funksiyaları (toplama düsturları)',
      'İkiqat və yarımarqumentin triqonometrik funksiyaları, $\\sin$ və $\\cos$-un $\\tan(\\alpha/2)$ ilə ifadəsi',
      'Triqonometrik funksiyaların cəminin hasilə və hasilinin cəmə çevrilməsi',
      'Tərs triqonometrik funksiyalar: $\\arcsin, \\arccos, \\text{arctg}, \\text{arcctg}$, xassələri və qrafikləri',
      'Triqonometrik tənliklər və onların həlli üsulları',
      'Fəzada düz xətlərin və müstəvilərin qarşılıqlı vəziyyəti: Stereometriyanın aksiomları',
      'Fəzada düz xətlərin paralellik və perpendikulyarlıq əlamətləri',
      'Düz xətlə müstəvinin paralellik və perpendikulyarlıq əlamətləri',
      'Paralel müstəvilərin xassələri, perpendikulyar və maillər, mailin proyeksiyası',
      'Üç perpendikulyar haqqında teorem, nöqtədən müstəviyə qədər olan məsafə',
      'Çarpaz düz xətlər arasındakı bucaq və məsafə, düz xətlə müstəvi arasındakı bucaq',
      'İkiüzlü bucaqlar və müstəvilərin perpendikulyarlıq əlaməti',
      'Çoxüzlülər: Prizma, paralelepiped, yan və tam səthi, həcmi ($V = S_\\text{ot} H$)',
      'Piramida, düzgün piramida və kəsik piramida, yan və tam səthi, həcmi ($V = \\frac{1}{3} S_\\text{ot} H$)'
    ],
    '11-ci sinif': [
      'Üstlü funksiya, onun xassələri və qrafiki ($y = a^x$)',
      'Ədədin loqarifmi və onun xassələri, natural və onluq loqarifmlər, əsası dəyişmə',
      'Loqarifmik funksiyanın xassələri və qrafiki ($y = \\log_a x$)',
      'Üstlü və loqarifmik ifadələrin çevrilmələri',
      'Üstlü tənliklər və onların həll üsulları, üstlü bərabərsizliklərin həlli',
      'Loqarifmik tənliklər və loqarifmik bərabərsizliklərin həlli',
      'Fırlanma fiqurları: Silindr, konus, müstəvi kəsikləri, yan və tam səthinin sahəsi, həcmi',
      'Kəsik konus: Yan və tam səthi, həcmi düsturları',
      'Sfera və kürə: Radius, vətər, kəsiklər, sferanın sahəsi ($S = 4\\pi R^2$), kürənin həcmi ($V = \\frac{4}{3}\\pi R^3$)',
      'Çoxüzlülərlə fırlanma fiqurlarının müxtəlif kombinasiyaları və oxşarlıq nisbətləri',
      'Funksiyanın limiti, kəsilməzliyi və $e$ ədədi',
      'Törəmə: Törəmənin tərifi, həndəsi və fiziki mənası, toxunanın tənliyi',
      'Diferensiallama qaydaları və elementar funksiyaların törəməsi, mürəkkəb funksiyanın törəməsi',
      'Törəmənin tətbiqi: Funksiyanın artma/azalma aralıqları, böhran nöqtələri, ekstremumları',
      'Funksiyanın parçada ən böyük və ən kiçik qiymətlərinin tapılması, qrafikin qurulması',
      'İbtidai funksiya və inteqral: Qeyri-müəyyən və müəyyən inteqral, Nyuton-Leybnits düsturu',
      'Müəyyən inteqralın köməyi ilə müstəvi fiqurların sahəsinin hesablanması',
      'Kompleks ədədlər: Kompleks ədədin tərifi, cəbri şəkli, qoşma kompleks ədədlər və cəbri əməllər',
      'Fəzada koordinatlar sistemi, iki nöqtə arası məsafə, vektorların ayrılışı və skalyar hasili',
      'Mənfi olmayan iki ədədin ədədi ortası ilə həndəsi ortası arasında əlaqə (Koşi bərabərsizliyi)',
      'DİM Buraxılış və Ali Məktəblərə Qəbul modelinə uyğun inteqrasiya olunmuş test tapşırıqları'
    ]
  },

  // -------------------------------------------------------------
  // CƏBR (7 - 11)
  // -------------------------------------------------------------
  'Cəbr': {
    '7-ci sinif': [
      'Həqiqi ədədlər və rasional ədədlər çoxluğu',
      'Natural üstlü qüvvət və onun xassələri',
      'Birlədhədlilər və çoxhədlilər',
      'Müxtəsər vurma düsturları: Kvadratlar cəmi, fərqi və kublar düsturu',
      'Çoxhədlinin vuruqlara ayrılması üsulları',
      'Birdəyişənli xətti tənliklər və onların tətbiqi ilə məsələ həlli',
      'İkidəyişənli xətti tənliklər sistemi (əvəzetmə və toplama üsulu)'
    ],
    '8-ci sinif': [
      'Rasional kəsrlər və onlar üzərində əməllər',
      'Həqiqi ədədlər və hesab kvadrat kökü',
      'Kvadrat kök daxil olan ifadələrin çevrilməsi',
      'Kvadrat tənliklər: Diskriminant düsturu',
      'Viyet teoremi və onun tətbiqləri',
      'Kvadrat tənliyə gətirilən tənliklər (Bikvadrat tənliklər)',
      'Birdəyişənli xətti bərabərsizliklər və bərabərsizliklər sistemi'
    ],
    '9-cu sinif': [
      'Kvadratik funksiya və onun qrafiki (Parabola)',
      'İkincidərəcəli bərabərsizliklər və intervallar üsulu',
      'Kəsrlə ifadə olunmuş rasional bərabərsizliklər',
      'Ədədi ardıcıllıqlar: Ədədi silsilə və n-ci hədd düsturu',
      'Həndəsi silsilə və sonsuz azalan həndəsi silsilənin cəmi',
      'Kombinatorikanın əsasları: Permutasiya, kombinazon və qruplaşdırma',
      'Hadisənin ehtimalı və statistik orta göstəricilər'
    ],
    '10-cu sinif': [
      'Funksiyalar və onların xassələri: Tək və cüt, artan və azalan funksiyalar',
      'Mürəkkəb və tərs funksiya anlayışı',
      'İxtiyari bucağın triqonometrik funksiyaları (Sinus, Kosinus, Tangens, Kotangens)',
      'Əsas triqonometrik eyniliklər və çevirmə düsturları',
      'Toplama düsturları, ikiqat və üçqat bucaq düsturları',
      'Ən sadə triqonometrik tənliklər və onların həlli üsulları',
      'Üstlü funksiya, üstlü tənliklər və bərabərsizliklər'
    ],
    '11-ci sinif': [
      'Loqarifm anlayışı və loqarifmin xassələri',
      'Loqarifmik tənliklər və loqarifmik bərabərsizliklər',
      'Funksiyanın limiti və kəsilməzliyi',
      'Törəmə anlayışı, törəmənin həndəsi və fiziki mənası',
      'Funksiyanın böhran nöqtələri, ekstremumları və qrafikinin qurulması',
      'İbtidai funksiya və inteqral, Nyuton-Leybnits düsturu',
      'Əyrixətli trapesiyanın sahəsi və inteqralın tətbiqi',
      'Kompleks ədədlər və onlar üzərində əməllər'
    ]
  },

  // -------------------------------------------------------------
  // HƏNDƏSƏ (7 - 11)
  // -------------------------------------------------------------
  'Həndəsə': {
    '7-ci sinif': [
      'Həndəsənin ilkin anlayışları: Nöqtə, düz xətt, şüa və parça',
      'Bucağın növləri: Qonşu və qarşılıqlı bucaqlar',
      'Paralel düz xətlər və üçüncü düz xətlə kəsişməsindən alınan bucaqlar',
      'Üçbucaq və onun elementləri: Median, tənbölən, hündürlük',
      'Üçbucaqların konqruyentlik əlamətləri (I, II və III əlamət)',
      'Bərabəryanlı və bərabərtərəfli üçbucaqlar',
      'Üçbucağın daxili bucaqlarının cəmi haqqında teorem'
    ],
    '8-ci sinif': [
      'Dördbucaqlılar: Paraleloqram və onun xassələri',
      'Romb, Düzbucaqlı və Kvadrat, onların diaqonallarının xassələri',
      'Fales teoremi və parçanın bərabər hissələrə bölünməsi',
      'Trapesiya və onun orta xətti, bərabəryanlı trapesiya',
      'Pifaqor teoremi və düzbucaqlı üçbucaqda metrik münasibətlər',
      'Fiqurların sahələri: Üçbucağın, paraleloqramın, rombun və trapesiyanın sahəsi',
      'Üçbucaqların oxşarlıq əlamətləri'
    ],
    '9-cu sinif': [
      'Çevrə və dairə, mərkəzi və daxilə çəkilmiş bucaqlar',
      'Çevrədə vətər, toxunan və kəsən xassələri',
      'Üçbucağın daxilinə və xaricinə çəkilmiş çevrələr ($r$ və $R$ düsturları)',
      'Sinuslar və Kosinuslar teoremi',
      'Düzgün çoxbucaqlılar və onların sahəsi',
      'Çevrənin uzunluğu və dairə sektorunun sahəsi',
      'Müstəvidə vektorlar, vektorların toplanması və skalyar hasili'
    ],
    '10-cu sinif': [
      'Fəzada həndəsənin əsas anlayışları və aksiomları',
      'Fəzada düz xətlərin və müstəvilərin qarşılıqlı vəziyyəti',
      'Düz xətlə müstəvinin paralellik və perpendikulyarlıq əlamətləri',
      'Üç perpendikulyar haqqında teorem',
      'Fəzada bucaqlar: İkiüzlü bucaqlar və xətti bucaq',
      'Çoxüzlülər: Prizma, düz prizma və paralelepiped',
      'Prizmanın yan və tam səthinin sahəsi, həcmi ($V = S_\\text{ot} \\cdot h$)'
    ],
    '11-ci sinif': [
      'Piramida, düzgün piramida və kəsik piramida',
      'Pirramidanın səthinin sahəsi və həcmi ($V = \\frac{1}{3} S_\\text{ot} h$)',
      'Fırlanma cisimləri: Silindr, onun səthinin sahəsi və həcmi',
      'Konus və kəsik konus, onların səthinin sahəsi və həcmi',
      'Kürə və sfera, sferanın səthinin sahəsi və kürənin həcmi',
      'Fəzada düzbucaqlı koordinat sistemi və fəzada vektorlar',
      'Fəza fiqurlarının müstəvi kəsikləri və kombinasiyaları'
    ]
  },

  // -------------------------------------------------------------
  // FİZİKA (7 - 11)
  // -------------------------------------------------------------
  'Fizika': {
    '7-ci sinif': [
      'Mexaniki hərəkət, trayektoriya, yol və yerdəyişmə',
      'Düzxətli bərabərsürətli hərəkət və sürət',
      'Maddənin quruluşu, atom və molekullar, diffuziya',
      'Kütlə və sıxlıq, sıxlığın təyini',
      'Qüvvə: Cazibə və ağırlıq qüvvəsi, çəki',
      'Elastiklik qüvvəsi və Huk qanunu',
      'Sürtünmə qüvvəsi və onun növləri',
      'Təzyiq, bərk cisimlərin və qazların təzyiqi',
      'Paskal qanunu və hidravlik pres',
      'Mayelərdə hidrostatik təzyiq və birləşmiş qablar',
      'Atmosfer təzyiqi və Torriçelli təcrübəsi',
      'Arximed qanunu və cisimlərin üzmə şərtləri',
      'Mexaniki iş və güc',
      'Sadə mexanizmlər: Ling, blok və mail müstəvi',
      'Mexanikanın «qızıl qaydası» və F.İ.Ə.'
    ],
    '8-ci sinif': [
      'İstilik hərəkəti, daxili enerji və onun dəyişməsi üsulları',
      'İstilikvermənin növləri: İstilikkeçirmə, konveksiya, şüalanma',
      'İstilik miqdarı və xüsusi istilik tutumu ($Q = c m \\Delta t$)',
      'Yanacağın yanma istiliyi və istilik balansı tənliyi',
      'Maddənin aqreqat halları: Ərimə və bərkimə prosesləri',
      'Buxarlanma, qaynama və kondensasiya',
      'Havanın rütubəti və psixrometr',
      'Elektrik yükü və cisimlərin elektriklənməsi',
      'Kulon qanunu və nöqtəvi yüklərin qarşılıqlı təsiri',
      'Elektrik sahəsi və intensivlik',
      'Elektrik cərəyanı və cərəyan şiddəti',
      'Elektrik gərginliyi və dövrə hissəsi üçün Om qanunu',
      'Naqilin müqaviməti və xüsusi müqavimət ($R = \\rho \\frac{l}{S}$)',
      'Naqillərin ardıcıl və paralel birləşdirilməsi',
      'Elektrik cərəyanının işi, gücü və Coul-Lens qanunu',
      'Daimi maqnitlər və maqnit sahəsi'
    ],
    '9-cu sinif': [
      'Kinematika: Bərabərtəcilli hərəkətdə sürət və yerdəyişmə',
      'Çevrə üzrə bərabərsürətli hərəkət, dövretmə periodu və tezliyi',
      'Nyutonun hərəkət qanunları (I, II və III qanun)',
      'Ümumdünya cazibə qanunu və sərbəstdüşmə təcili',
      'Süni peyklər və birinci kosmik sürət',
      'Cismin impulsu və impulsun saxlanması qanunu',
      'Kinetik və potensial enerji, enerjinin saxlanması qanunu',
      'Mexaniki rəqslər, period, tezlik və amplitud',
      'Riyazi və yaylı rəqqaslar',
      'Mexaniki dalğalar, eninə və uzununa dalğalar, dalğa uzunluğu',
      'Səs dalğaları, səsin ucalığı və tonu',
      'Həndəsi optika: İşığın düzxətli yayılması və qayıtması',
      'Müstəvi və sferik güzgülərdə xəyal',
      'İşığın sınması və tam daxili qayıtma',
      'Linzalar, nazik linza düsturu və optik qüvvə ($D = \\frac{1}{F}$)',
      'Atomun quruluşu, Rezerford təcrübəsi və planetar model',
      'Atom nüvəsinin quruluşu, radioaktivlik və zəncirvari nüvə reaksiyaları'
    ],
    '10-cu sinif': [
      'Molekulyar-kinetik nəzəriyyənin əsas müddəaları',
      'İdeal qaz və MKT-nin əsas tənliyi',
      'Mütləq temperatur və istilik tarazlığı',
      'İzoproseslər: Boyl-Mariott, Şarl və Gey-Lüssak qanunları',
      'Mendeleyev-Klapeyron tənliyi ($PV = \\frac{m}{M}RT$)',
      'Doymuş və doymamış buxarlar, böhran temperaturu',
      'Mayelərin səthi gərilməsi və kapillyarlıq hadisəsi',
      'Bərk cisimlərin xassələri, kristal və amorf cisimlər',
      'Deformasiya növləri və Mexaniki gərginlik',
      'Termodinamikanın I qanunu və izoproseslərə tətbiqi',
      'İstilik mühərrikləri və Karno tsikli, F.İ.Ə.',
      'Elektrostatik sahənin potensialı və potensiallar fərqi',
      'Elektrik tutumu və müstəvi kondensator',
      'Müxtəlif mühitlərdə elektrik cərəyanı (metallarda, yarımkeçiricilərdə, elektrolitlərdə)'
    ],
    '11-ci sinif': [
      'Maqnit sahəsinin induksiya vektoru və Amper qüvvəsi',
      'Lorens qüvvəsi və yüklü zərrəciklərin hərəkəti',
      'Maddələrin maqnit xassələri: Dia-, para- və ferromaqnitlər',
      'Elektromaqnit induksiyası və Faradey qanunu, Lens qaydası',
      'Öz-özünə induksiya hadisəsi və induktivlik',
      'Elektromaqnit rəqsləri və rəqs konturu, Tomson düsturu',
      'Dəyişən elektrik cərəyanı, transformatorlar və elektrik enerjisinin ötürülməsi',
      'Elektromaqnit dalğaları şkalası',
      'Dalğa optikası: İşığın interferensiyası və difraksiyası',
      'İşığın dispersiyası və polyarizasiyası',
      'Fotoeffekt hadisəsi və Eynşteyn tənliyi',
      'İşığın kvant təbiəti və fotonun impulsu',
      'Bor postulatları və hidrogen atomunun spektrləri',
      'Nüvə rabitə enerjisi, kütlə defekti və radioaktiv çevrilmələr'
    ]
  },

  // -------------------------------------------------------------
  // KİMYA (7 - 11)
  // -------------------------------------------------------------
  'Kimya': {
    '7-ci sinif': [
      'Kimyanın ilkin anlayışları: Maddə və cisim, fiziki və kimyəvi hadisələr',
      'Saf maddələr və qarışıqlar, qarışıqların ayrılması üsulları',
      'Atom və molekullar, kimyəvi element anlayışı',
      'Kimyəvi işarələr və nisbi atom kütləsi',
      'Bəsit və mürəkkəb maddələr, valentlik anlayışı',
      'Kimyəvi formul üzrə hesablamalar və nisbi molekul kütləsi',
      'Kimyəvi reaksiyalar və maddə kütləsinin saxlanması qanunu',
      'Oksigen: Təbiətdə tapılması, alınması və xassələri',
      'Yanma və oksidləşmə prosesləri',
      'Hidrogen: Alınması və tətbiqi, suyun kimyəvi tərkibi'
    ],
    '8-ci sinif': [
      'Maddə miqdarı: Mol, Avoqadro qanunu və qazların molyar həcmi',
      'Kimyəvi formullar üzrə kəmiyyət hesablamaları',
      'Qeyri-üzvi birləşmələrin əsas sinifləri: Oksidlər və onların təsnifatı',
      'Əsaslar: Təsnifatı, alınması və kimyəvi xassələri',
      'Turşular: Növləri, dissosiasiyası və xassələri',
      'Duzlar: Təsnifatı, adlandırılması və genetik əlaqə',
      'D.İ.Mendeleyevin Dövri qanunu və Dövri sistemi',
      'Atomun quruluşu, energetik səviyyələr və elektron konfiqurasiyası',
      'Kimyəvi rabitə növləri: İon, kovalent (polyar və qeyri-polyar), metal rabitəsi'
    ],
    '9-cu sinif': [
      'Elektrolitik dissosiasiya nəzəriyyəsi və ion mübadiləsi reaksiyaları',
      'Oksidləşmə-dərəcəsi və Oksidləşmə-reduksiya reaksiyaları',
      'Kimyəvi reaksiyaların sürəti və kimyəvi tarazlıq, Le Şatelye prinsipi',
      'Qeyri-metallar: VII qrup (Halogenlər - Xlor, Brom, Yod)',
      'VI qrup: Kükürd və onun birləşmələri, sulfat turşusu',
      'V qrup: Azot, ammonyak və nitrat turşusu, Fosfor',
      'IV qrup: Karbon, karbon dioksid, Dəm qazı və Silisium',
      'Metalların ümumi xassələri və elektrokimyəvi gərginlik sırası',
      'Qələvi və qələvi-torpaq metalları (Natrium, Kalium, Kalsium)',
      'Alüminium və Dəmir, onların ərintiləri'
    ],
    '10-cu sinif': [
      'Üzvi kimyaya giriş: A.M.Butlerovun kimyəvi quruluş nəzəriyyəsi',
      'Karbohidrogenlər: Doymuş karbohidrogenlər (Alkanlar, Metan və homoloqları)',
      'Doymamış karbohidrogenlər: Alkenlər (Etilen sırası)',
      'Alkadienlər və təbii kauçuk, Alkinlər (Asetilen)',
      'Tsikloalkanlar və Aromatik karbohidrogenlər (Arenlər, Benzol)',
      'Karbohidrogenlərin təbii mənbələri: Neft, təbii qaz və daş kömür',
      'Spirtlər: Biraşqarlı və çoxaşqarlı spirtlər (Etanol, Qliserin)',
      'Fenollar və onların xassələri'
    ],
    '11-ci sinif': [
      'Aldehidlər və ketonlar, onların oksidləşməsi',
      'Karbon turşuları: Birəsaslı doymuş turşular (Sirkə turşusu)',
      'Mürəkkəb efirlər və yağlar, sabun və yuyucu vasitələr',
      'Karbohidratlar: Monosaxaridlər (Qlukoza), Disaxaridlər (Saxaroza) və Polisaxaridlər (Nişasta, Sellüloza)',
      'Azotlu üzvi birləşmələr: Aminlər və Aminoturşular',
      'Zülallar: Quruluşu, denaturasiyası və bioloji rolu',
      'İrilhəcmli molekullar və polimerlər (Plastmasslar və liflər)',
      'Kimya və ətraf mühit, ekoloji problemlər və qlobal inteqrasiya'
    ]
  },

  // -------------------------------------------------------------
  // BİOLOGİYA (6 - 11)
  // -------------------------------------------------------------
  'Biologiya': {
    '6-cı sinif': [
      'Canlı orqanizmlərin əsas xüsusiyyətləri və biologiya elmi',
      'Böyüdücü cihazlar: Lupa və Mikroskop',
      'Hüceyrənin quruluşu: Qılaf, sitoplazma, nüvə və vakuol',
      'Bitki toxumaları: Törədici, örtük, ötürücü, əsas və mexaniki toxuma',
      'Çiçəkli bitkilərin orqanları: Kök və kök sistemləri',
      'Göv də və yarpaq, onların daxili quruluşu',
      'Çiçək, toxum və meyvə, tozlanma və mayalanma',
      'Fotosintez və tənəffüs prosesləri'
    ],
    '7-ci sinif': [
      'Bakteriyalar və göbələklər aləmi, onların təbiətdə və insan həyatında rolu',
      'Bitkilər aləminin təsnifatı: Yosunlar, mamırlar, qıjıkimilər',
      'Çılpaqtoxumlular (Şam, Küknar) və Örtülütoxumlular',
      'Heyvanlar aləminə giriş: Birhüceyrəli ibtidailər (Amyob, İnfuzor-tərlik)',
      'Bağırsaqboşluqlular və Qurdlar (Yastı, dairəvi, həlqəvi qurdlar)',
      'Molyusklar və Buğumayaqlılar (Xərçəngkimilər, hörümçəkkimilər, həşəratlar)'
    ],
    '8-ci sinif': [
      'Xordalılar tipi: Balıqlar sinfi, onların quruluşu və çoxalması',
      'Suda-quruda yaşayanlar (Amfibiyalar) və Sürünənlər',
      'Quşlar sinfi: Uçmağa uyğunlaşma xüsusiyyətləri',
      'Məməlilər sinfi və onların ekologiyası',
      'İnsan anatomiyası: İnsanın orqanlar sistemi və toxumaları',
      'Dayanacaq-hərəkət sistemi: Skelet və əzələlər',
      'Qan və qan dövranı sistemi, ürəyin quruluşu və işi',
      'İmmunitet və qan qrupları',
      'Tənəffüs, həzm və ifrazat sistemləri'
    ],
    '9-cu sinif': [
      'İnsanın sinir sistemi: Baş beyin və onurğa beyni',
      'Ali sinir fəaliyyəti, reflektor qövs və yaddaş',
      'Analizatorlar və duyğu orqanları (Göz, qulaq və dərinin quruluşu)',
      'Endokrin sistem: Daxili sekresiya vəziləri və hormonlar',
      'Orqanizmin fərdi inkişafı (Ontogenez)',
      'Sitologiyanın əsasları: Hüceyrə nəzəriyyəsi və hüceyrə orqanoidləri',
      'Hüceyrənin bölünməsi: Mitoz və meyoz bölünmə',
      'Metabolizm: Assimilyasiya və dissimilyasiya'
    ],
    '10-cu sinif': [
      'Hüceyrənin kimyəvi tərkibi: Qeyri-üzvi və üzvi maddələr',
      'Zülallar, nuklein turşuları (DNT, RNT) və genetik kod',
      'Genetikanın əsasları: Q.Mendelin qanunları (Monohibrid və dihibrid çarpazlaşma)',
      'Genlərin ilişikli irsiyyəti və T.Morqan qanunu',
      'Cinsiyyətin genetikası və cinsiyyətlə ilişikli irsiyyət',
      'Dəyişkənlik: Modifikasiya və mutasiya dəyişkənliyi',
      'Seleksiyanın əsasları və biotexnologiya'
    ],
    '11-ci sinif': [
      'Təkamül təlimi: Ç.Darvin nəzəriyyəsi və hərəkətverici qüvvələri',
      'Növ və onun meyarları, mikrotəkamül və makrotəkamül',
      'Həyatın əmələ gəlməsi və Yerin geoloji eraları',
      'Antropogenez: İnsanın mənşəyi və insan irqləri',
      'Ekologiyanın əsasları: Ekoloji amillər (Abiotik, biotik, antropogen)',
      'Ekosistemlər, qida zənciri və ekoloji piramida qaydası',
      'Biosfer və onun sərhədləri, V.İ.Vernadski təlimi',
      'Təbiətin mühafizəsi və qlobal ekoloji problemlər'
    ]
  },

  // -------------------------------------------------------------
  // COĞRAFİYA (6 - 11)
  // -------------------------------------------------------------
  'Coğrafiya': {
    '6-cı sinif': [
      'Coğrafiya elminin inkişaf tarixi və böyük coğrafi kəşflər',
      'Yer səthinin təsviri: Plan, miqyas və şərti işarələr',
      'Qlobus və coğrafi xəritə, dərəcə şəbəkəsi',
      'Coğrafi koordinatlar: Enlik və uzunluq',
      'Yerin forma və ölçüləri, Günəş ətrafında hərəkəti',
      'Litosfer: Yerin daxili quruluşu, süxurlar və relyef',
      'Atmosfer: Havanın temperaturu, atmosfer təzyiqi və küləklər',
      'Hidrosfer: Dünya okeanı və quru suları'
    ],
    '7-ci sinif': [
      'Materiklər və okeanların coğrafiyası',
      'Litosfer tavaları nəzəriyyəsi və seysmik qurşaqlar',
      'İqlim qurşaqları və təbii zonalar',
      'Afrika materiki: Relyefi, iqlimi, daxili suları və əhalisi',
      'Avstraliya və Okeaniya materiki',
      'Cənubi Amerika və Antarktida materikləri',
      'Şimali Amerika materiki',
      'Dünya okeanının hissələri və ekoloji vəziyyəti'
    ],
    '8-ci sinif': [
      'Avrasiya materiki: Fiziki-coğrafi xarakteristikası',
      'Azərbaycanın coğrafi mövqeyi, sərhədləri və sahəsi',
      'Azərbaycanın geoloji quruluşu və relyefi (Böyük Qafqaz, Kiçik Qafqaz, Kür-Araz)',
      'Azərbaycanın faydalı qazıntıları',
      'Azərbaycanın iqlimi və iqlim tipləri',
      'Azərbaycanın daxili suları: Çaylar, göllər və su anbarları',
      'Azərbaycanın torpaq və bitki örtüyü, qoruqlar və milli parklar'
    ],
    '9-cu sinif': [
      'Azərbaycanın əhalisi: Sayı, təbii artımı, sıxlığı və miqrasiyası',
      'Azərbaycanın iqtisadiyyatının ümumi səciyyəsi',
      'Yanacaq-energetika kompleksi və neft sənayesi',
      'Metallurgiya və maşınqayırma sənayesi',
      'Kənd təsərrüfatı: Əkinçilik və heyvandarlıq sahələri',
      'Nəqliyyat sistemi və xarici iqtisadi əlaqələr',
      'Azərbaycanın iqtisadi-coğrafi rayonları (Abşeron, Qarabağ, Şərqi Zəngəzur və s.)'
    ],
    '10-cu sinif': [
      'Dünyanın siyasi xəritəsinin formalaşması mərhələləri',
      'Dövlətlərin idarəetmə və ərazi-quruluş formaları',
      'Dünyanın təbii ehtiyatları və resurs təminatı',
      'Dünya əhalisinin demoqrafiyası, urbanizasiya və milli tərkibi',
      'Dünya təsərrüfatının coğrafiyası və elmi-texniki tərəqqi',
      'Qlobal sənaye qurşaqları və kənd təsərrüfatı'
    ],
    '11-ci sinif': [
      'Dünya regionları və aparıcı dövlətləri (ABŞ, Çin, Yaponiya, Almaniya və s.)',
      'Beynəlxalq təşkilatlar (BMT, Avropa İttifaqı, Qoşulmama Hərəkatı)',
      'Qlobal problemlər: Ərzaq, demoqrafik, xammal və hərbi-siyasi problemlər',
      'Qlobal ekoloji problemlər və dayanıqlı inkişaf konsepsiyası',
      'Geopolitika və geo-iqtisadiyyatın müasir xüsusiyyətləri'
    ]
  },

  // -------------------------------------------------------------
  // AZƏRBAYCAN TARİXİ (5 - 11)
  // -------------------------------------------------------------
  'Azərbaycan tarixi': {
    '5-ci sinif': [
      'Tarix nədir və tarixi mənbələr',
      'Qədim insanların ilk məskənləri: Azıx mağarası',
      'Qobustan qayaüstü rəsmləri',
      'Qədim dövlətlərimiz: Manna, Midiya və Atropatena',
      'Albaniya dövləti və Cavanşir',
      'Babək və Xürrəmilər hərəkatı',
      'Şah İsmayıl Xətai və Səfəvilər dövləti',
      'Qarabağ xanlığı və Pənahəli xan',
      'Azərbaycan Xalq Cümhuriyyəti (1918-1920)',
      'Heydər Əliyev və Müstəqil Azərbaycan',
      '44 günlük Vətən müharibəsi və Şanlı Zəfər'
    ],
    '6-cı sinif': [
      'İbtidai icma quruluşu: Daş dövrü (Paleolit, Mezolit, Neolit, Eneolit)',
      'Tunc və Dəmir dövrləri, qəbilə və tayfa ittifaqları',
      'Qədim tayfa birləşmələri: Lullubi və Kuti dövlət qurumları',
      'Manna dövləti: Yaranması, yüksəlişi və süqutu',
      'Skif-Sak padşahlığı',
      'Atropatena dövləti: Yaranması, idarəçiliyi və mədəniyyəti',
      'Qafqaz Albaniyası: Ərazisi, əhalisi, Roma və Parfiya ilə münasibətləri'
    ],
    '7-ci sinif': [
      'Azərbaycan Sasani imperiyasının tərkibində',
      'Albaniyada Mehranilər sülaləsi və Cavanşirin fəaliyyəti',
      'Ərəb xilafətinin Azərbaycanı işğalı və İslam dininin yayılması',
      'Xürrəmilər hərəkatı və Babəkin mübarizəsi',
      'Feodal dövlətlərinin yaranması: Şirvanşahlar, Sacilər, Salarilər, Şəddadilər, Rəvvadilər',
      'Böyük Səlcuq imperiyası və oğuz-türk tayfalarının rolu',
      'Azərbaycan Atabəylər dövləti (Eldəgizlər)',
      'Şərq intibahı dövründə Azərbaycan mədəniyyəti'
    ],
    '8-ci sinif': [
      'Monqolların Azərbaycana yürüşləri və Hülakülər (Elxanilər) dövləti',
      'Teymurilərin yürüşləri və Şirvanşahlar dövləti',
      'Qaraqoyunlu və Ağqoyunlu dövlətləri, Uzun Həsən',
      'Vahid Azərbaycan dövlətinin yaranması: Qüdrətli Səfəvilər dövləti',
      'Şah İsmayıl Xətainin daxili və xarici siyasəti',
      'Səfəvi-Osmanlı müharibələri və Çaldıran döyüşü',
      'Şah I Abbasın islahatları və paytaxtın İsfahana köçürülməsi',
      'Nadir şah Əfşar və Əfşarlar imperiyası'
    ],
    '9-cu sinif': [
      'Azərbaycan xanlıqları: Qarabağ, Şəki, Quba, Urmiya, Təbriz və Naxçıvan xanlıqları',
      'Xanlıqların birləşdirilməsi cəhdləri (Fətəli xan Qubalı)',
      'Rusiya və Qacarlar dövlətinin Azərbaycan uğrunda müharibələri',
      'Gülüstan (1813) və Türkmənçay (1828) müqavilələri, Azərbaycanın parçalanması',
      'Çar Rusiyasının müstəmləkə rejimi və komendant idarə üsulu',
      'XIX əsr kəndli çıxışları və aqrar islahatlar',
      'Şimali Azərbaycanda kapitalist münasibətlərinin və neft sənayesinin inkişafı',
      'Milli oyanış və maarifçilik hərəkatı (H.Zərdabi, M.F.Axundzadə)'
    ],
    '10-cu sinif': [
      'XX əsrin əvvəllərində Şimali Azərbaycanda ictimai-siyasi vəziyyət',
      'Milli siyasi təşkilatlar və partiyalar (Müsavat, Difai və s.)',
      '1918-ci il 31 Mart soyqırımı və erməni təcavüzü',
      '28 May 1918: Azərbaycan Xalq Cümhuriyyətinin yaranması və İstiqlal Bəyannaməsi',
      'AXC-nin ordu quruculuğu, dövlət dili, sərhədləri və xarici siyasəti',
      '27 Aprel 1920: XI Qırmızı Ordunun işğalı və Sovet rejiminin qurulması',
      'Sovet dövründə irtica və repressiyalar (1937-ci il)',
      'İkinci Dünya müharibəsində Azərbaycan xalqının və Bakı neftinin rolu'
    ],
    '11-ci sinif': [
      'XX əsrin ikinci yarısında Azərbaycan: Heydər Əliyevin birinci rəhbərlik dövrü (1969-1982)',
      'Milli Azadlıq hərəkatı və 20 Yanvar 1990-cı il faciəsi',
      '18 Oktyabr 1991: Dövlət müstəqilliyinin bərpası',
      'Birinci Qarabağ müharibəsi və torpaqlarımızın işğalı',
      '1993-cü il: Heydər Əliyevin xilaskarlıq missiyası və «Əsrin müqaviləsi» (1994)',
      'Prezident İlham Əliyevin rəhbərliyi ilə həyata keçirilən strateji siyasət',
      '27 Sentyabr - 10 Noyabr 2020: 44 günlük Vətən müharibəsi və Şuşa Zəfəri',
      '2023-cü il 19-20 Sentyabr: Antiterror əməliyyatı və suverenliyin tam bərpası'
    ]
  },

  // -------------------------------------------------------------
  // ÜMUMİ TARİX (6 - 11)
  // -------------------------------------------------------------
  'Ümumi tarix': {
    '6-cı sinif': [
      'İbtidai icma quruluşu və insan cəmiyyətinin formalaşması',
      'Qədim Misir sivilizasiyası: Fironlar, piramidalar və mədəniyyət',
      'Qədim Şumer və Babil dövləti, Hammurapi qanunları',
      'Qədim Çin və Hindistan sivilizasiyaları',
      'Qədim Yunanıstan: Afinada demokratiya və Sparta dövləti',
      'Böyük İsgəndər və onun imperiyası',
      'Qədim Roma: Respublika dövrü və Roma imperiyasının yüksəlişi'
    ],
    '7-ci sinif': [
      'Böyük xalqlar köçü və Qərbi Roma imperiyasının süqutu',
      'Bizans imperiyası və onun Şərqi Avropaya təsiri',
      'Frank dövləti və Böyük Karl',
      'Ərəb xilafəti və İslam sivilizasiyasının qızıl dövrü',
      'Səlib yürüşləri və onların nəticələri',
      'Qərbi Avropada feodalizm və mərkəzləşdirilmiş dövlətlərin yaranması (İngiltərə, Fransa)',
      'Slavyan dövlətləri və Kiyev Rus dövləti'
    ],
    '8-ci sinif': [
      'Böyük coğrafi kəşflər və müstəmləkə işğallarının başlanması',
      'İntibah dövrü mədəniyyəti (Humanizm) və Elm inqilabı',
      'Reformasiya hərəkatı və Martin Lüter',
      'Osmanlı imperiyasının yüksəlişi və Qanuni Sultan Süleyman dövrü',
      'İngiltərə burjua inqilabı və parlamentli monarxiyanın bərqərar olması',
      'ABŞ-ın yaranması və İstiqlaliyyət Bəyannaməsi (1776)',
      'Böyük Fransa burjua inqilabı (1789-1794)'
    ],
    '9-cu sinif': [
      'Napoleon Bonapart dövrü və Vyana konqresi (1815)',
      'Sənaye çevrilişi və kapitalist cəmiyyətinin bərqərar olması',
      'Almaniya və İtaliyanın vahid dövlətdə birləşdirilməsi',
      'ABŞ-da vətəndaş müharibəsi və quldarlığın ləğvi',
      'Osmanlı imperiyasında Tənzimat dövrü',
      'Hərbi-siyasi blokların yaranması: Üçlər İttifaqı və Antanta',
      'Birinci Dünya müharibəsi (1914-1918) və Versal-Vaşinqton sistemi'
    ],
    '10-cu sinif': [
      'İki dünya müharibəsi arasında dünya: Böyük İqtisadi böhran (1929-1933)',
      'Faşizm və nasizmin yüksəlişi: İtaliya və Almaniyada totalitar rejimlər',
      'Sovet İttifaqı: Stalinizm və sənayeləşmə',
      'İkinci Dünya müharibəsinin səbəbləri, gedişi və nəticələri (1939-1945)',
      'Nürnberq və Tokio beynəlxalq məhkəmələri',
      'BMT-nin yaranması və müharibədən sonrakı yeni dünya nizamı'
    ],
    '11-ci sinif': [
      'Soyuq müharibə dövrü: İkiqütblü dünya və bloklararası qarşıdurma',
      'NATO və Varşava Müqaviləsi Təşkilatı',
      'Müstəmləkə sisteminin dağılması və Asiya-Afrika ölkələrinin müstəqilliyi',
      'SSRİ-nin süqutu və sosialist düşərgəsinin iflası (1991)',
      'Müasir dünyada inteqrasiya prosesləri: Avropa İttifaqı',
      'Yaxın Şərq münaqişələri və beynəlxalq terrorizmlə mübarizə',
      'Qloballaşma və XXI əsrin beynəlxalq münasibətlər sistemi'
    ]
  },

  // -------------------------------------------------------------
  // İNFORMATİKA (1 - 11)
  // -------------------------------------------------------------
  'İnformatika': {
    '1-ci sinif': [
      'Kompüterlə tanışlıq: Monitor, sistem bloku, siçan və klaviatura',
      'Kompüterdə təhlükəsizlik və davranış qaydaları',
      'İnformasiya və duyğu orqanları ilə qəbul edilən məlumatlar',
      'Sadə hərəkətli proqramlar və öyrədici oyunlar'
    ],
    '2-ci sinif': [
      'İnformasiyanın növləri: Mətn, qrafik, səs və video',
      'Klaviatura ilə iş: Hərflər, rəqəmlər və boşluq düyməsi',
      'Sadə rəsm proqramı (Paint) və rəsm alətləri',
      'Kompüterdə fayl və qovluq anlayışı'
    ],
    '3-cü sinif': [
      'İnformasiyanın saxlanması, ötürülməsi və emalı',
      'Mətn redaktorunda sadə mətnlərin yığılması',
      'Alqoritm anlayışı: Addım-addım hərəkətlər ardıcıllığı',
      'Sadə xətti alqoritmlər və gündəlik həyat nümunələri'
    ],
    '4-cü sinif': [
      'Kompüterin əlavə qurğuları: Printer, skaner, kolonka və mikrofon',
      'İnternetlə ilkin tanışlıq və veb-brauzerlər',
      'Budaqlanan alqoritm anlayışı (Əgər... Əks halda)',
      'Vizual blok proqramlaşdırma (Scratch mühitinə giriş)'
    ],
    '5-ci sinif': [
      'İnformasiya prosesləri və kompüter texnologiyaları',
      'Fərdi kompüterin arxitekturası və əsas blokları',
      'Əməliyyat sistemi və iş masası pəncərələri',
      'Fayl sistemi: Faylın adı, genişlənməsi və fayl ünvanı',
      'Qrafik redaktorda vektor və rastr təsvirlər',
      'Mətn prosessoru: Mətnin formatlanması və cədvəllər'
    ],
    '6-cı sinif': [
      'İnformasiyanın ölçü vahidləri: Bayt, Kilobayt, Meqabayt, Qiqabayt',
      'Kompüterin yaddaş növləri: Əməli yaddaş (RAM) və Daimi yaddaş (ROM/SSD/HDD)',
      'Təqdimat proqramı (MS PowerPoint): Slaydlar, animasiya və keçidlər',
      'Alqoritmin təsvir üsulları: Blok-sxemlər',
      'Scratch mühitində personajların idarə edilməsi və dəyişənlər'
    ],
    '7-ci sinif': [
      'Elektron cədvəllər (MS Excel): Xanalar, verilənlər və düsturlar',
      'Cədvəllərdə sadə riyazi funksiyalar (SUM, AVERAGE, MAX, MIN)',
      'Dioqramların qurulması və verilənlərin vizuallaşdırılması',
      'Kompüter şəbəkələri: Lokal və qlobal şəbəkələr',
      'İnternetdə axtarış sistemləri və e-poçt xidmətləri',
      'Python proqramlaşdırma dili: Sintaksis, `print()` və `input()` əmrləri'
    ],
    '8-ci sinif': [
      'Say sistemləri: İkilik, səkkizlik, onluq və onaltılıq say sistemləri',
      'Bir say sistemindən digərinə keçid alqoritmləri',
      'Kompüterdə mətn, qrafik və səs informasiyasının kodlaşdırılması',
      'Python: Şərt operatorları (`if`, `elif`, `else`)',
      'Dövr operatorları: `for` və `while` dövrləri',
      'İnformasiya təhlükəsizliyi, zərərli proqramlar və antiviruslar'
    ],
    '9-cu sinif': [
      'Məntiq cəbrinin əsasları: Məntiqi mülahizələr, konyunksiya, dizyunksiya və inkar',
      'Məntiqi sxemlər və həqiqilik cədvəlləri',
      'Python-da siyahılar (Lists) və sətirlər (Strings) üzərində əməllər',
      'Funksiyalar (`def`) və modulların qoşulması',
      'Verilənlər bazası anlayışı və relyasiya cədvəlləri (MS Access)',
      'Kiber gigiyena və müəllif hüquqları'
    ],
    '10-cu sinif': [
      'Kompüterin aparat təminatı (Hardware) və arxitekturası (fon Neyman prinsipləri)',
      'Prosessorun (CPU) quruluşu, takt tezliyi və keş yaddaş',
      'Kompüterin proqram təminatı (Software): Sistem, tətbiqi və instrumental proqramlar',
      'Python: İkiölçülü massivlər, lüğətlər (Dictionaries) və çoxluqlar',
      'Alqoritmlərin effektivliyi və zaman mürəkkəbliyi ($O(n)$)',
      'Veb-proqramlaşdırmanın əsasları: HTML5 və CSS teqləri'
    ],
    '11-ci sinif': [
      'Veb-dizayn və müasir internet protokolları (TCP/IP, HTTP, HTTPS, DNS)',
      'Kriptoqrafiyanın əsasları, simmetrik və asimmetrik şifrələmə',
      'Süni intellekt, maşın öyrənməsi və böyük verilənlər (Big Data)',
      'Bulud texnologiyaları (Cloud Computing) və paylanmış sistemlər',
      'DİM Buraxılış və Blok imtahanı (I Qrup Rİ) modelinə uyğun kompleks testlər'
    ]
  },

  // -------------------------------------------------------------
  // İNGİLİS DİLİ (1 - 11)
  // -------------------------------------------------------------
  'İngilis dili': {
    '1-ci sinif': ['Dinləmə və anlama (Listening Comprehension)', 'Alphabet & Phonics', 'Numbers 1-10', 'Colours & Shapes', 'Family & Animals', 'Simple Greetings'],
    '2-ci sinif': ['Dinləmə və anlama (Listening Comprehension)', 'Numbers 1-20', 'School Objects', 'Parts of the Body', 'Clothes & Seasons', 'Simple Questions (What is this?)'],
    '3-cü sinif': ['Dinləmə və anlama (Listening Comprehension)', 'Present Simple (to be: am/is/are)', 'Have got / Has got', 'Singular and Plural Nouns', 'Daily Routine & Telling Time', 'Food & Drinks'],
    '4-cü sinif': ['Dinləmə və anlama (Listening Comprehension)', 'Present Continuous Tense', 'Can / Can’t for abilities', 'Prepositions of place (in, on, under, behind)', 'Comparative Adjectives', 'My Town & Occupations'],
    '5-ci sinif': ['Dinləmə və anlama (Listening Comprehension)', 'Nouns: Countable and Uncountable', 'Some / Any / Much / Many', 'Present Simple: Positive, Negative, Questions', 'Adverbs of Frequency', 'Reading Short Stories'],
    '6-cı sinif': ['Dinləmə və anlama (Listening Comprehension)', 'Past Simple Tense (Regular and Irregular Verbs)', 'Pronouns: Object and Possessive Pronouns', 'Future Simple (will) & be going to', 'Modal Verbs: Must, Should, May', 'Travel & Holidays'],
    '7-ci sinif': ['Dinləmə və anlama (Listening Comprehension)', 'Present Perfect Tense (ever, never, just, already, yet)', 'Past Continuous Tense', 'Degrees of Adjectives & Adverbs', 'Reflexive Pronouns (myself, himself)', 'Ecology & Environment'],
    '8-ci sinif': ['Dinləmə və anlama (Listening Comprehension)', 'Passive Voice (Present and Past Simple)', 'Past Perfect Tense', 'Conditionals: Zero & First Conditional', 'Gerund and Infinitive', 'Famous People & Inventions'],
    '9-cu sinif': ['Dinləmə və anlama (Listening Comprehension - DİM)', 'Second Conditional (If I had... I would...)', 'Reported Speech (Statements and Commands)', 'Relative Clauses (who, which, that, where)', 'Modal Verbs in the Past', 'DİM Examination Reading & Dialogue Tasks'],
    '10-cu sinif': ['Dinləmə və anlama (Listening Comprehension)', 'Third Conditional & Mixed Conditionals', 'Complex Object (see, hear, make, let)', 'Conjunctions and Linking Words', 'Phrasal Verbs and Collocations', 'Academic Essay Writing'],
    '11-ci sinif': ['Dinləmə və anlama (Listening Comprehension - DİM)', 'Inversion and Emphatic Structures', 'Subjunctive Mood', 'Advanced Reading & Text Synthesis', 'SEC (DİM) Admission Model Tests & Situations', 'Listening Comprehension & Lexical Nuances']
  },

  // -------------------------------------------------------------
  // HƏYAT BİLGİSİ (1 - 9)
  // -------------------------------------------------------------
  'Həyat bilgisi': {
    '1-ci sinif': [
      'Mən və mənim ailəm',
      'Məktəb və sinif yoldaşlarım',
      'Gündəlik rejim və şəxsi gigiyena',
      'Yol hərəkəti qaydaları: İşıqforun rəngləri',
      'Canlı və cansız təbiət'
    ],
    '2-ci sinif': [
      'Sağlam qidalanma və bədən tərbiyəsi',
      'Evdə və məktəbdə təhlükəsizlik qaydaları',
      'Vətənimiz Azərbaycan və dövlət rəmzlərimiz',
      'Mövsümlər və təbiətin qorunması',
      'Dostluq və qarşılıqlı hörmət'
    ],
    '3-cü sinif': [
      'İnsanın orqanizmi və onun qorunması',
      'Təbii fəlakətlər zamanı davranış qaydaları (zəlzələ, yanğın)',
      'Təbiətdə suyun dövranı',
      'Cəmiyyət və peşələr aləmi',
      'Hüquq və vəzifələrimiz'
    ],
    '4-cü sinif': [
      'Azərbaycanın zəngin təbii sərvətləri',
      'Ekoloji mədəniyyət və tullantıların çeşidlənməsi',
      'İlk tibbi yardım qaydaları',
      'Milli adət-ənənələrimiz və bayramlarımız',
      'İstehlakçı hüquqları və ailə büdcəsi'
    ],
    '5-ci sinif': [
      'İnsan və cəmiyyət münasibətləri',
      'Şəxsiyyətin mənəvi dəyərləri: Ədalət, dürüstlük, xeyirxahlıq',
      'Fövqəladə hallarda həyat təhlükəsizliyi',
      'Zərərli vərdişlər və onların sağlamlığa fəsadları',
      'Bioloji və sosial varlıq kimi insan'
    ],
    '6-cı sinif': [
      'İnsan hüquqları və Uşaq Hüquqları Konvensiyası',
      'Milli və ümumbəşəri dəyərlər',
      'Yeniyetməlik dövrü və psixoloji sağlamlıq',
      'Ətraf mühitin qorunmasında vətəndaş məsuliyyəti',
      'Konfliktlərin sülh yolu ilə həlli bacarıqları'
    ],
    '7-ci sinif': [
      'Azərbaycan Respublikasının Konstitusiyası və dövlət quruluşu',
      'Vətəndaş cəmiyyəti və hüquqi dövlət anlayışı',
      'Məişətdə və texnogen qəzalarda təhlükəsizlik',
      'İnformasiya təhlükəsizliyi və kiber təhdidlərdən qorunma',
      'Sağlam həyat tərzi və idmanın əhəmiyyəti'
    ],
    '8-ci sinif': [
      'Ailə cəmiyyətin əsasıdır: Ailə hüququ və vəzifələri',
      'Əmək hüququ və peşə seçimi',
      'İqtisadi münasibətlər, sahibkarlıq və vergilər',
      'Mənəvi kamillik və dini tolerantlıq',
      'Qlobal ekoloji böhran və beynəlxalq əməkdaşlıq'
    ],
    '9-cu sinif': [
      'Dövlət orqanları və məhkəmə hakimiyyəti',
      'İnzibati və cinayət məsuliyyəti',
      'Demokratiya və seçki hüququ',
      'Fövqəladə hallar zamanı mülki müdafiə sistemi',
      'Azərbaycanın beynəlxalq arenada rolu və sülhsevər siyasəti'
    ]
  },

  // -------------------------------------------------------------
  // TƏBİƏT (5)
  // -------------------------------------------------------------
  'Təbiət': {
    '5-ci sinif': [
      'Təbiət elmləri və tədqiqat metodları',
      'Yerin quruluşu və Günəş sistemində yeri',
      'Maddələr və onların xassələri, fiziki və kimyəvi çevrilmələr',
      'Hava və atmosfer hadisələri',
      'Su və suyun təbiətdə əhəmiyyəti',
      'Torpaq və onun münbitliyi',
      'Canlılar aləmi: Canlıların xassələri və yaşayış mühiti',
      'Orqanizmlərin bir-biri ilə və təbiətlə əlaqəsi (Ekosistem)',
      'Təbiətdən səmərəli istifadə və təbiətin mühafizəsi'
    ]
  },

  // -------------------------------------------------------------
  // MƏNTİQ (1 - 11)
  // -------------------------------------------------------------
  'Məntiq': {
    '1-ci sinif': [
      'Fiqurların fərqi və oxşarlığı: Rəng, forma və ölçü üzrə müqayisə',
      'Məntiqi sıralar və ardıcıllıqlar',
      'Əşyaların qruplaşdırılması və artıq olanın tapılması',
      'Sadə labirintlər və fəza istiqamətləri (sağ, sol, yuxarı, aşağı)',
      'Hissə və bütöv əlaqəsi: Fiqurların tamamlanması',
      'Sadə məntiqi suallar və tapmacalar'
    ],
    '2-ci sinif': [
      'Qanunauyğunluqların tapılması və sıranın davam etdirilməsi',
      'Riyazi şifrələr və simvollarla kodlaşdırma',
      'Şəkilli tərəzilər və tarazlıq prinsipi',
      'Hissə-bütöv əlaqəsi və fiqurların kəsilməsi',
      'Sadə anaqramlar və söz oyunları',
      'Məntiqi cədvəllər və çatışmayan elementin tapılması'
    ],
    '3-cü sinif': [
      'Ədəd ardıcıllıqları və artma/azalma qaydası',
      'Şifrəli sözlər və rəqəmli kodlar',
      'Məntiqi tənliklər və simvolların qiyməti',
      'Fəza təsəvvürü: Fiqurların fırladılması və güzgü simmetriyası',
      'Məntiqi mətnlər və mühakimə yolu ilə cavabın tapılması',
      'Tərəzilərdə əvəzetmə qaydaları'
    ],
    '4-cü sinif': [
      'Məntiqi məsələlər və əlaqə cədvəlləri',
      'Mürəkkəb tərəzilər və kütlələrin bərabərləşdirilməsi',
      'Riyazi operatorlar və gizli əməllər ($\u2295, \u2297$)',
      'Kubların açılışı və qarşı üzlərin müəyyən edilməsi',
      'Çoxluqlar və Venn dioqramı ilə məntiq məsələləri',
      'Məntiqi ardıcıllıqlar və ziddiyyətlər'
    ],
    '5-ci sinif': [
      'Qanunauyğunluqların bərpası və matrislər',
      'Şəkil-cədvəl əlaqələri və 3x3 matrislərdə sual işarəsi',
      'Qeyri-aşkar riyazi operatorlar və düsturlar',
      'Məntiqi mətnlər və tənqidi nəticə çıxarma',
      'Fəzada həndəsi fiqurların kəsikləri',
      'Saat və bucaq məntiqi məsələləri'
    ],
    '6-cı sinif': [
      'Ədəd-şəkil əlaqələri və dairəvi dioqramlar',
      'Fiqur ardıcıllıqları və analoqlar',
      'Mürəkkəb şifrələr və kriptoqrafik əlaqələr',
      'Sübut və inkar məntiqi, doğru və yalan mülahizələr',
      'Hissələrdən fiqur quraşdırma (Tangram məntiqi)',
      'Kombinator məntiq və mümkün halların sayılması'
    ],
    '7-ci sinif': [
      'Riyazi məntiq məsələləri və qanunauyğunluqlar',
      'Mürəkkəb tərəzilər sistemi və əvəzetmə metodları',
      'Cədvəl operatorları və sətir-sütun asılılıqları',
      'Həndəsi məntiq və fəza fiqurlarının proyeksiyaları',
      'Ardıcıllıqlar və rekurrent məntiqi silsilələr',
      'Situasiya əsaslı məntiqi mühakimə testləri'
    ],
    '8-ci sinif': [
      'Söz analoqları və anaqramların həlli metodikası',
      'Sillogizmlər və deduktiv məntiqi mühakimə',
      'Çoxluqlar üzərində məntiqi əməllər və Eyler-Venn dairələri',
      'Qrafik məntiq və istiqamətləndirilmiş qraflar',
      'Kriptoqrafiya və riyazi rebuslar',
      'Alqoritmik məntiq və blok-sxemlərin analizi'
    ],
    '9-cu sinif': [
      'Verbal məntiq testləri: Mətnin məntiqi təhlili və nəticə',
      'Məntiqi tənliklər sistemi və simvolik modellər',
      'Kriptoqrafik məntiq və kodlaşdırma sistemləri',
      'DİM və lisey qəbul imtahanları tipli məntiq tapşırıqları',
      'Fəzada fırlanmalar, laylar və simmetriya',
      'Dövr və təqvim məntiqi məsələləri'
    ],
    '10-cu sinif': [
      'Mürəkkəb riyazi qanunauyğunluqlar və funksional asılılıqlar',
      'Fəzada fırlanmalar, aksonometriya və ortoqonal proyeksiya',
      'Formal məntiq: Mühakimə və ziddiyyət qanunları',
      'Tənqidi təfəkkür, arqumentasiya və zəif bəndin tapılması',
      'Böyük verilənlər cədvəllərinin məntiqi təhlili'
    ],
    '11-ci sinif': [
      'Magistratura, olimpiada və dövlət qulluğu tipli məntiq sualları',
      'Kompleks verbal və riyazi modelləşdirmə',
      'Məntiqi eskalasiya və abstrakt təfəkkür məsələləri',
      'Fəza təxəyyülü və 3D fiqurların açılışları/kəsikləri',
      'Mürəkkəb analitik situasiya məsələlərinin həlli'
    ]
  },

  // -------------------------------------------------------------
  // DİGƏR MƏKTƏB FƏNLƏRİ (Rəsmi fənn proqramları)
  // -------------------------------------------------------------
  'Texnologiya': {
    '1-ci sinif': ['Əmək alətləri və təhlükəsizlik qaydaları', 'Kağız və kartonla iş: qatlama və kəsmə', 'Plastilinlə yapma və modelləşdirmə', 'Təbii materiallarla iş (yarpaq, qoz, tum)'],
    '2-ci sinif': ['Kağızdan applikasiyalar və mozaika', 'Parça və iplərlə ilkin tanışlıq', 'Konstruksiya materialları və yapışqanla iş', 'Məişət mədəniyyəti və səliqə-sahman'],
    '3-cü sinif': ['Sadə çertyoj və qrafik savad', 'Parçanın biçilməsi və sadə tikiş növləri', 'Məmulatların bəzədilməsi texnologiyası', 'Məişət texnikası ilə təhlükəsiz davranış'],
    '4-cü sinif': ['Texniki modelləşdirmə və konstruksiya elementləri', 'Ağac və oduncaq materialları ilə tanışlıq', 'Toxuma və tikmə elementləri', 'Tullantı materiallardan faydalı əşyaların hazırlanması'],
    '5-ci sinif': ['Ağac və oduncaq emalı texnologiyası', 'Metal emalı alətləri və texnoloji xəritə', 'Qrafik savad: Texniki rəsm və çertyojlar', 'Kulinariya və süfrə mədəniyyəti', 'Məişət elektrotexnikası'],
    '6-cı sinif': ['Nazik təbəqə metal və məftillə iş texnologiyası', 'Tikiş maşınının quruluşu və istismarı', 'Qida məhsullarının saxlanması və emalı', 'Təmir-tikinti işlərinin əsasları'],
    '7-ci sinif': ['Konstruksiya materialları və onların mexaniki xassələri', 'Torna və burğu dəzgahları ilə iş', 'Elektrotexnika işləri və sadə elektrik dövrələri', 'Geyim layihələndirilməsi və dizayn'],
    '8-ci sinif': ['Metalkəsmə dəzgahlarında emal texnologiyası', 'Müasir elektron cihazlar və avtomatika', 'Dekorativ-tətbiqi sənət məmulatlarının istehsalı', 'Məişət iqtisadiyyatı və ailə büdcəsi'],
    '9-cu sinif': ['Avtomatlaşdırma və robototexnikanın əsasları', 'Müasir istehsalat texnologiyaları və 3D çap', 'Peşəyönümü və müasir əmək bazarı', 'Biznes-planın tərtibi və sahibkarlıq fəaliyyəti']
  },

  'Musiqi': {
    '1-ci sinif': ['Musiqi səsləri və səs yüksəkliyi', 'Marş, rəqs və mahnı janrları', 'Azərbaycan Dövlət Himni', 'Uşaq mahnıları və ritm hissi'],
    '2-ci sinif': ['Notlar və not yazısı (Not sətri və açarlar)', 'Musiqidə temp və dinamik işarələr', 'Xalq oyun havaları və yallılar', 'Sadə musiqi alətləri'],
    '3-cü sinif': ['Musiqi forması: Bənd və nəqərat', 'Azərbaycan xalq çalğı alətləri (Tar, kamança, qaval, nağara)', 'Bəstəkar və xalq mahnıları', 'Mahnıların xorla ifası'],
    '4-cü sinif': ['Musiqi dili: Melodiya, ritm, lad və harmoniya', 'Aşıq sənəti və saz havaları', 'Klassik uşaq musiqisi albomları', 'Musiqi teatrına giriş'],
    '5-ci sinif': ['Azərbaycan xalq musiqisi və muğam sənətinin dəstgahları', 'Milli musiqi alətlərimizin təsnifatı', 'Dahi bəstəkar Üzeyir Hacıbəylinin yaradıcılığı', 'Qara Qarayev və Fikrət Əmirovun musiqi irsi', 'Musiqi janrları: Romans, kantata, simfoniya'],
    '6-cı sinif': ['Xalq mahnıları və aşıq dastan yaradıcılığı', 'Simfonik muğam janrı («Şur», «Kürd-ovşarı»)', 'Xor sənəti, partitura və çoxsəslilik', 'Dünya bəstəkarlarının məşhur əsərləri (Bax, Motsart)'],
    '7-ci sinif': ['Milli opera və balet sənəti («Leyli və Məcnun», «Yeddi gözəl»)', 'Dünya klassik simfonizminin inciləri (Bethoven, Çaykovski)', 'Xor və simfonik orkestr növləri', 'Müasir musiqi cərəyanları və caz musiqisi (Vaqif Mustafazadə)'],
    '8-ci sinif': ['Müasir estrada, pop və caz-muğam musiqisi', 'Azərbaycan kinofilmlərinə yazılmış musiqilər', 'Musiqi formaları: Sonatalar və polifoniya', 'Milli musiqi irsimizin UNESCO siyahısında yeri'],
    '9-cu sinif': ['Azərbaycan musiqi mədəniyyətinin inkişaf yolu və tarixi mərhələləri', 'Müasir bəstəkarlıq məktəbi və qlobal inteqrasiya', 'Dünya musiqi teatrları və festivalları', 'Musiqidə milli kolorit və müasir sintez']
  },

  'Təsviri incəsənət': {
    '1-ci sinif': ['Rənglər aləmi: Əsas və qarışıq rənglər', 'Fırça və boyalarla iş qaydaları', 'Təbiətin rəsmi: Payız və yaz rəngləri', 'Sadə həndəsi fiqurların təsviri'],
    '2-ci sinif': ['Xətt və ləkə: Rəsmdə ifadə vasitələri', 'Naturadan sadə əşyaların rəsmi', 'Nağıl qəhrəmanlarının illüstrasiyası', 'Dekorativ naxışlar və ornamentlər'],
    '3-cü sinif': ['İsti və soyuq rəng çalarları', 'Simmetriya və ritm təsviri sənətdə', 'Heyvanların təsviri (Animalist janr)', 'Gildən və plastilindən relyeflər'],
    '4-cü sinif': ['Mənzərə janrının əsasları', 'Perspektiva anlayışı: Yaxın və uzaq plan', 'Milli geyimlərimiz və xalça kompozisiyaları', 'Xalq sənətkarlığı nümunələri'],
    '5-ci sinif': ['Rəngkarlıq növləri və rəng dairəsi nəzəriyyəsi', 'Qrafika və xətti rəsm texnikası', 'Naturadan rəsm: Natürmort kompozisiyası', 'Azərbaycanın qədim xalçaçılıq məktəbləri (Təbriz, Quba, Şirvan, Qarabağ)'],
    '6-cı sinif': ['Heykəltəraşlıq sənəti və plastika növləri', 'Bəzək sənəti, milli ornamentlər və şəbəkə sənəti', 'Kitab qrafikası və illüstrasiya', 'Perspektiva qanunları və fəza dərinliyi'],
    '7-ci sinif': ['Portret janrı və insan başının proporsiyaları', 'Mənzərə janrında hava perspektivası', 'Dekorativ-tətbiqi sənət və tarixi memarlıq abidələri', 'Tarixi və bədii süjetli kompozisiyalar'],
    '8-ci sinif': ['Dəzgah və plakat qrafikası sənəti', 'Rəngkarlıq janrları və kompozisiyanın qızıl bölgüsü', 'Azərbaycan memarlıq inciləri (Qız qalası, Şirvanşahlar sarayı)', 'Monumental heykəltəraşlıq və dizayn'],
    '9-cu sinif': ['Müasir təsviri sənət cərəyanları (İmpressionizm, kubizm, modern)', 'Qrafik dizayn, loqo və reklam tərtibatı', 'Görkəmli Azərbaycan rəssamlarının yaradıcılığı (Səttar Bəhlulzadə, Tahir Salahov, Toğrul Nərimanbəyov)', 'Sənətşünaslıq təhlili və sərgi mədəniyyəti']
  },

  'Fiziki tərbiyə': {
    '1-ci sinif': ['Sağlamlıq və gigiyena qaydaları', 'Sıra hazırlığı və yeriş hərəkətləri', 'Hərəkətli uşaq oyunları', 'Düzgün qamətin formalaşdırılması'],
    '2-ci sinif': ['Qaçış və istiqamətin dəyişdirilməsi', 'Topla hərəkətlər və hədəfə atış', 'Gimnastika hərəkətləri və elastiklik', 'Milli xalq oyunları'],
    '3-cü sinif': ['Qısa məsafəyə sürətli qaçış', 'Hündürlüyə və uzunluğa tullanma', 'Topun ötürülməsi və tutulması texnikası', 'Səhər gimnastikasının əhəmiyyəti'],
    '4-cü sinif': ['Kross qaçışı və dözümlülük', 'Maneələri dəf etmə hərəkətləri', 'Mini-futbol və top sürmə', 'Fiziki tərbiyə dərslərində təhlükəsizlik'],
    '5-ci sinif': ['Şəxsi gigiyena və orqanizmin möhkəmləndirilməsi', 'Sıra hərəkətləri və gimnastika alətləri', 'Qaçış və tullanma texnikası', 'Hərəkətli və milli oyunlar'],
    '6-cı sinif': ['Gimnastika alətlərində hərəkətlər (turnik, dayaqlı tullanma)', 'Qaçış sürəti və dözümlülük məşqləri', 'Həndbol oyununun əsas qaydaları və texnikası', 'Sağlam həyat tərzi və düzgün qidalanma rejimi'],
    '7-ci sinif': ['Voleybol: Topun qəbulu, ötürmələr və hücum zərbələri', 'Basketbol: Topun aparılması, paslar və səbətə atış', 'Uzunluğa və hündürlüyə tullanma növləri', 'Fiziki keyfiyyətlərin (çeviklik, qüvvə, dözümlülük) inkişafı'],
    '8-ci sinif': ['Futbol: Fərdi və komanda taktiki kombinasiyaları', 'Çeviklik və hərəkət koordinasiyası məşqləri', 'Fiziki güc və dözümlülük normativləri', 'İdman yarışlarında qaydalar və hakimlik'],
    '9-cu sinif': ['Yüngül atletika növləri: Estafet qaçışları və tullanmalar', 'Basketbol və voleybolda müdafiə/hücum taktikaları', 'Futbolda taktiki gedişlər və standart vəziyyətlər', 'Fiziki hazırlıq testləri və dövlət normativləri'],
    '10-cu sinif': ['Mürəkkəb gimnastika hərəkətləri və akrobatika', 'Hərbi-tətbiqi fiziki hazırlıq və dözümlülük', 'Komanda idman oyunlarında strateji planlaşdırma', 'İdman zədələrinin profilaktikası və ilk yardım'],
    '11-ci sinif': ['Ümumi fiziki hazırlıq və peşə-tətbiqi idman normativləri', 'Yüksək dözümlülük məşqləri və kross hazırlığı', 'Müstəqil bədən tərbiyəsi və sağlam ömür tərzi', 'Gənclərin hərbi xidmətə fiziki hazırlığı']
  },

  'Çağırışaqədərki hazırlıq': {
    '10-cu sinif': ['Azərbaycan Respublikasının Silahlı Qüvvələri və hərbi and', 'Ümumqoşun nizamnamələri', 'Sıra hazırlığı və hərbi intizam', 'Atıcı silahlar: Kalaşnikov avtomatının quruluşu və sökülüb-yığılması', 'Mülki müdafiə və fövqəladə hallar'],
    '11-ci sinif': ['Taktiki hazırlıq və döyüş növləri', 'Hərbi topoqrafiya və kompasla istiqamətin təyini', 'Kütləvi qırğın silahlarından mühafizə', 'Döyüş meydanında ilk tibbi yardım və yaralıların təxliyəsi', 'Vətənə sədaqət və hərbi vətənpərvərlik']
  },

  'Fransız dili': {
    '5-ci sinif': ['Dinləmə və anlama (Compréhension orale)', 'Alphabet français et prononciation', 'Salutations et présentations (Je m’appelle...)', 'Nombres de 1 à 50', 'La famille, l’école et les animaux', 'Les articles définis et indéfinis'],
    '6-cı sinif': ['Dinləmə və anlama (Compréhension orale)', 'Les verbes du 1er groupe au Présent', 'Les couleurs, les vêtements et les saisons', 'La négation (ne... pas) et l’interrogation', 'La journée quotidienne et l’heure'],
    '7-ci sinif': ['Dinləmə və anlama (Compréhension orale)', 'Les verbes du 2e et 3e groupe', 'Les adjectifs qualificatifs et leur accord', 'Le Futur Proche et le Passé Récent', 'Les prépositions de lieu et la ville'],
    '8-ci sinif': ['Dinləmə və anlama (Compréhension orale)', 'Le Présent de l’indicatif et l’Impératif', 'Le Passé Composé avec avoir et être', 'Les adjectifs possessifs et démonstratifs', 'La France: culture, fêtes et géographie'],
    '9-cu sinif': ['Dinləmə və anlama (Compréhension orale - DİM)', 'L’Imparfait et son emploi avec le Passé Composé', 'Le Futur Simple', 'Les pronoms COD et COI', 'La francophonie et les voyages'],
    '10-cu sinif': ['Dinləmə və anlama (Compréhension orale)', 'Le Plus-que-parfait', 'Le Conditionnel Présent', 'La voix passive en français', 'Textes littéraires et compréhension écrite'],
    '11-ci sinif': ['Dinləmə və anlama (Compréhension orale - DİM)', 'Le Subjonctif Présent et ses valeurs', 'Le Discours Rapporté (au présent et au passé)', 'L’expression de la condition (Si clauses)', 'Préparation complète aux examens d’admission DİM (SEC)']
  },

  'Alman dili': {
    '5-ci sinif': ['Dinləmə və anlama (Hörverstehen)', 'Deutsches Alphabet und Aussprache', 'Begrüßung und Vorstellung (Ich heiße...)', 'Zahlen von 1 bis 50', 'Familie, Haustiere und Schulsachen', 'Bestimmte und unbestimmte Artikel'],
    '6-cı sinif': ['Dinləmə və anlama (Hörverstehen)', 'Präsens regelmäßiger Verben', 'Farben, Kleidung und Jahreszeiten', 'Verneinung (nicht / kein) und Fragesätze', 'Tagesablauf und Uhrzeit'],
    '7-ci sinif': ['Dinləmə və anlama (Hörverstehen)', 'Unregelmäßige Verben im Präsens', 'Modalverben (können, müssen, wollen)', 'Akkusativ und Dativ Ergänzungen', 'Freizeit, Sport und Hobbys'],
    '8-ci sinif': ['Dinləmə və anlama (Hörverstehen)', 'Perfekt mit haben und sein', 'Präteritum von sein und haben', 'Possessivartikel und Personalpronomen', 'Deutschland: Städte, Kultur und Geografie'],
    '9-cu sinif': ['Dinləmə və anlama (Hörverstehen - DİM)', 'Präteritum der unregelmäßigen Verben', 'Wechselpräpositionen mit Akkusativ und Dativ', 'Nebensätze mit weil, dass, wenn', 'DİM Buraxılış İmtahanına Hazırlıq'],
    '10-cu sinif': ['Dinləmə və anlama (Hörverstehen)', 'Plusquamperfekt und Futur I', 'Passiv im Präsens und Präteritum', 'Infinitiv mit zu', 'Leseverstehen und Textanalyse'],
    '11-ci sinif': ['Dinləmə və anlama (Hörverstehen - DİM)', 'Konjunktiv II (Wünsche und Höflichkeit)', 'Relativsätze und Relativpronomen', 'Konnektoren und Textkohärenz', 'DİM Qəbul və Buraxılış İmtahanı Modelləri']
  },

  'Rus dili': {
    '1-ci sinif': ['Dinləmə və anlama (Аудирование)', 'Русский алфавит: гласные и согласные звуки', 'Слова приветствия и вежливости', 'Семья, школа, игрушки', 'Счет от 1 до 10'],
    '2-ci sinif': ['Dinləmə və anlama (Аудирование)', 'Слоги и ударение в слове', 'Твердые и мягкие согласные', 'Названия предметов, цвета и формы', 'Простые диалоги: знакомство и школа'],
    '3-cü sinif': ['Dinləmə və anlama (Аудирование)', 'Имя существительное: одушевленные и неодушевленные (Кто? Что?)', 'Единственное и множественное число существительных', 'Имя прилагательное (Какой? Какая? Какое?)', 'Составление простых предложений'],
    '4-cü sinif': ['Dinləmə və anlama (Аудирование)', 'Род имен существительных (мужской, женский, средний род)', 'Глагол: настоящее, прошедшее и будущее время', 'Личные местоимения', 'Текст и его тема, пересказ текста'],
    '5-ci sinif': ['Dinləmə və anlama (Аудирование)', 'Фонетика и графика: звуки и буквы', 'Состав слова: корень, приставка, суффикс, окончание', 'Однокоренные слова и чередование гласных/согласных', 'Имя существительное: падежи и склонения', 'Имя прилагательное и согласование с существительным'],
    '6-cı sinif': ['Dinləmə və anlama (Аудирование)', 'Имя числительное: количественные и порядковые числительные', 'Местоимение: разряды местоимений', 'Глагол: спряжение глаголов (I и II спряжение)', 'Правописание приставок ПРЕ- и ПРИ-'],
    '7-ci sinif': ['Dinləmə və anlama (Аудирование)', 'Причастие и причастный оборот, знаки препинания', 'Деепричастие и деепричастный оборот', 'Наречие: степени сравнения наречий', 'Служебные части речи: предлоги, союзы, частицы'],
    '8-ci sinif': ['Dinləmə və anlama (Аудирование)', 'Словосочетание: типы подчинительной связи (согласование, управление, примыкание)', 'Простое двусоставное предложение: главные и второстепенные члены', 'Односоставные предложения: определенно-личные, неопределенно-личные, безличные', 'Однородные члены предложения и знаки препинания', 'Обособленные члены предложения (определения, приложения, обстоятельства)'],
    '9-cu sinif': ['Dinləmə və anlama (Аудирование - DİM)', 'Сложное предложение: союзные и бессоюзные сложные предложения', 'Сложносочиненное предложение (ССП) и знаки препинания', 'Сложноподчиненное предложение (СПП) с различными видами придаточных', 'Бессоюзное сложное предложение (БСП): запятая, точка с запятой, двоеточие, тире', 'Прямая и косвенная речь, цитирование'],
    '10-cu sinif': ['Dinləmə və anlama (Аудирование)', 'Лексикология и фразеология: синонимы, антонимы, омонимы, паронимы', 'Морфологические нормы современного русского языка', 'Стилистика: функциональные стили речи (научный, официально-деловой, публицистический, художественный)', 'Комплексный лингвистический анализ текста'],
    '11-ci sinif': ['Dinləmə və anlama (Аудирование - DİM)', 'Синтаксические нормы и культура речи', 'Трудные случаи орфографии и пунктуации', 'Смысловой и композиционный анализ текста', 'Подготовка к вступительным и выпускным экзаменам DİM (ГКПС)']
  }
};

// HELPER FUNCTIONS
export const ALL_GRADES_1_TO_11: string[] = [
  '1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif',
  '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif',
  '9-cu sinif', '10-cu sinif', '11-ci sinif'
];

export function getSubjectsForGrade(grade: string): SubjectMetadata[] {
  if (!grade) return ALL_SCHOOL_SUBJECTS;
  const cleanG = grade.trim();
  const matched = ALL_SCHOOL_SUBJECTS.filter(s => {
    return s.grades.includes(cleanG) || (CURRICULUM_DATA[s.name] && CURRICULUM_DATA[s.name][cleanG]?.length > 0);
  });
  return matched.length > 0 ? matched : ALL_SCHOOL_SUBJECTS;
}

export function getSubjectMetadata(subjectName: string): SubjectMetadata | undefined {
  return ALL_SCHOOL_SUBJECTS.find(s => s.name.toLowerCase() === subjectName.toLowerCase());
}

export function getGradesForSubject(subjectName: string): string[] {
  // If defined in metadata, return valid grades
  const meta = getSubjectMetadata(subjectName);
  if (meta && meta.grades.length > 0) {
    return meta.grades;
  }
  // Otherwise check curriculum data keys
  const cur = CURRICULUM_DATA[subjectName];
  if (cur) {
    return Object.keys(cur);
  }
  return [
    '1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif',
    '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif',
    '9-cu sinif', '10-cu sinif', '11-ci sinif'
  ];
}

export function getTopicsFor(subjectName: string, grade: string): string[] {
  // 1. Direct match
  const bySubject = CURRICULUM_DATA[subjectName];
  if (bySubject && bySubject[grade] && bySubject[grade].length > 0) {
    return bySubject[grade];
  }

  // 2. Case-insensitive / normalized lookup
  const cleanSubj = subjectName.trim().toLowerCase();
  for (const [key, gradeMap] of Object.entries(CURRICULUM_DATA)) {
    if (key.toLowerCase() === cleanSubj) {
      if (gradeMap[grade] && gradeMap[grade].length > 0) {
        return gradeMap[grade];
      }
    }
  }

  // 3. Riyaziyyat special handling: if grade is 7..11 and directly available
  if (cleanSubj.includes('riyaz')) {
    if (CURRICULUM_DATA['Riyaziyyat']?.[grade]?.length) {
      return CURRICULUM_DATA['Riyaziyyat'][grade];
    }
    const cebr = CURRICULUM_DATA['Cəbr']?.[grade] || [];
    const hendese = CURRICULUM_DATA['Həndəsə']?.[grade] || [];
    if (cebr.length > 0 || hendese.length > 0) {
      return [...cebr, ...hendese];
    }
  }

  // 4. Sub-aliases for Cəbr / Həndəsə
  if (cleanSubj === 'cəbr' || cleanSubj === 'cebr') {
    if (CURRICULUM_DATA['Cəbr']?.[grade]?.length) return CURRICULUM_DATA['Cəbr'][grade];
    if (CURRICULUM_DATA['Riyaziyyat']?.[grade]?.length) return CURRICULUM_DATA['Riyaziyyat'][grade];
  }
  if (cleanSubj === 'həndəsə' || cleanSubj === 'hendese') {
    if (CURRICULUM_DATA['Həndəsə']?.[grade]?.length) return CURRICULUM_DATA['Həndəsə'][grade];
    if (CURRICULUM_DATA['Riyaziyyat']?.[grade]?.length) return CURRICULUM_DATA['Riyaziyyat'][grade];
  }

  // 5. Tarix aliases
  if (cleanSubj === 'tarix') {
    const azeTar = CURRICULUM_DATA['Azərbaycan tarixi']?.[grade] || [];
    const umTar = CURRICULUM_DATA['Ümumi tarix']?.[grade] || [];
    if (azeTar.length > 0 || umTar.length > 0) {
      return [...azeTar, ...umTar];
    }
  }

  // 6. Closest grade fallback within the same subject if specific grade key is absent
  for (const [key, gradeMap] of Object.entries(CURRICULUM_DATA)) {
    if (key.toLowerCase().includes(cleanSubj) || cleanSubj.includes(key.toLowerCase())) {
      const availableGrades = Object.keys(gradeMap);
      if (availableGrades.length > 0) {
        // Pick nearest grade
        const cleanGradeNum = parseInt(grade.replace(/\D/g, ''), 10);
        let bestGrade = availableGrades[0];
        let minDiff = 999;
        for (const ag of availableGrades) {
          const agNum = parseInt(ag.replace(/\D/g, ''), 10);
          if (!isNaN(cleanGradeNum) && !isNaN(agNum)) {
            const diff = Math.abs(cleanGradeNum - agNum);
            if (diff < minDiff) {
              minDiff = diff;
              bestGrade = ag;
            }
          }
        }
        if (gradeMap[bestGrade]?.length > 0) {
          return gradeMap[bestGrade];
        }
      }
    }
  }

  return [
    'Əsas anlayışlar və nəzəri baza',
    'Praktiki tətbiq və qanunauyğunluqlar',
    'Məsələlər və situasiya təhlili',
    'Ümumiləşdirici təkrar və testlər'
  ];
}

export function searchTopics(subjectName: string, grade: string, query: string): string[] {
  const all = getTopicsFor(subjectName, grade);
  if (!query || !query.trim()) return all;
  const qClean = query.toLowerCase().trim();
  return all.filter(t => t.toLowerCase().includes(qClean));
}
