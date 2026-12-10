export interface GuideTopic {
  id: string;
  number: number;
  title: string;
  summary: string;
  purpose: string;
  startGuide: string;
  steps: string[];
  buttonsInfo: string[];
  savingInfo: string;
  resultsInfo: string;
  troubleshooting: string[];
}

export const ABOUT_GUIDE_TOPICS: GuideTopic[] = [
  {
    id: 'about-atroq',
    number: 1,
    title: 'ATROQ Education haqqında',
    summary: 'ATROQ Education təhsil prosesinin rəqəmsallaşdırılması, qiymətləndirmə sistemlərinin təkmilləşdirilməsi və süni intellekt texnologiyalarının tədrisdə tətbiqi üçün hazırlanmış platformadır.',
    purpose: 'Müəllimlərin test hazırlama, imtahanların təşkili, şagird nailiyyətlərinin qiymətləndirilməsi və nəticələrin təhlili proseslərini vahid məkanda toplamaq.',
    startGuide: 'Sistemə daxil olduqdan sonra sol yan menyudan istədiyiniz bölməni (İdarəetmə Paneli, Test Yarat, Sınaq İmtahanları, Şagirdlər və s.) seçərək işə başlaya bilərsiniz.',
    steps: [
      'Hesabınıza daxil olun və ya rolunuzu (Müəllim, Şagird, Admin) yoxlayın.',
      'Sol menyudan işləmək istədiyiniz modulu seçin.',
      'Yuxarı paneldən dil (AZ/EN/RU) və menyunun aşağısından tema (İşıqlı/Qaranlıq/Sistem) rejimini tənzimləyin.'
    ],
    buttonsInfo: [
      'İdarəetmə Paneli: Əsas statistik göstəricilərə və inzibati bölmələrə sürətli keçid.',
      'Test Yarat: İnteraktiv, AI və OMR test modullarını açır.',
      'İşıqlı / Qaranlıq / Sistem: İnterfeysin rəng rejimini dəyişir.'
    ],
    savingInfo: 'Yaradılan testlər, suallar və nəticələr avtomatik olaraq server bazasına və ya lokal yaddaşa (draft) yazılır.',
    resultsInfo: 'Bütün imtahan nəticələri "Nəticələr və Jurnal" bölməsində toplanır.',
    troubleshooting: [
      'Səhifə açılmırsa, internet bağlantınızı və ya backend serverin işlədiyini yoxlayın.',
      'Görünüşdə uyğunsuzluq olarsa, brauzeri yeniləyin (F5).'
    ]
  },
  {
    id: 'main-features',
    number: 2,
    title: 'Proqramın əsas imkanları',
    summary: 'Platforma interaktiv test redaktoru, OMR optik vərəq sistemi, AI test generatoru, PDF/Word idxalı, şagird bazası və elektron jurnalı özündə birləşdirir.',
    purpose: 'Müəllimlərin həm onlayn, həm də kağız əsaslı (OMR) imtahanları sürətli şəkildə hazırlayıb yoxlamasını təmin etmək.',
    startGuide: 'Sol menyudakı "Test Yarat" və "Sınaq İmtahanları" bölmələrindən bütün əsas funksiyalara çıxış əldə edə bilərsiniz.',
    steps: [
      'Test yaratmaq üçün İnteraktiv, AI və ya OMR rejimini seçin.',
      'Şagirdləri əlavə etmək üçün "Şagird Bazası (UTİS)" və ya "Sinif və Şagirdlər" bölməsindən istifadə edin.',
      'İmtahan bitdikdən sonra "Nəticələr və Jurnal" bölməsindən hesabatları izləyin.'
    ],
    buttonsInfo: [
      'İnteraktiv Test Yarat: Əl ilə və ya PDF/Word-dən kəsərək sual hazırlama.',
      'OMR / PDF Test Çapı: Optik cavab kartı və PDF kitabça ilə test hazırlama.',
      'AI ilə Test Yarat: Süni intellekt dəstəyi ilə avtomatik sual generasiyası.'
    ],
    savingInfo: 'Hər bir modulda "Yadda Saxla" düyməsi vasitəsilə məlumatlar bazaya ötürülür.',
    resultsInfo: 'Nəticələr avtomatik hesablanır, bal və faiz göstəriciləri ilə təqdim olunur.',
    troubleshooting: [
      'Bəzi funksiyalar abunəlik statusundan asılı ola bilər; "PRO" bölməsindən statusunuzu yoxlayın.'
    ]
  },
  {
    id: 'interactive-test',
    number: 3,
    title: 'İnteraktiv testdən istifadə qaydası',
    summary: 'İnteraktiv test modulu qapalı (A–E), çoxseçimli, açıq, situasiya, uyğunlaşdırma və dinləmə (audio) sualları yaratmağa imkan verir.',
    purpose: 'Şagirdlərin onlayn şəkildə cavablandıra biləcəyi zəngin məzmunlu testlər hazırlamaq.',
    startGuide: 'Sol menyudan "Test Yarat" -> "İnteraktiv Test Yarat" bölməsinə daxil olun.',
    steps: [
      'Yuxarı paneldən fənni (və ya + Çoxfənli rejimini), sinfi, müddəti və qiymətləndirmə qaydasını seçin.',
      'Testin adını daxil edin.',
      'Sual redaktorunda sual tipini (Qapalı, Açıq, Situasiya və s.) seçib sual mətnini və variantları yazın.',
      'Riyazi düsturlar üçün "Word Equation" və ya "Equation" düyməsindən istifadə edin.',
      'Hazır olduqda "Yadda Saxla" düyməsini sıxın.'
    ],
    buttonsInfo: [
      '+ Çoxfənli: Bir neçə fənni eyni testdə birləşdirir (Buraxılış və I–IV qrup şablonları ilə).',
      '+ Situasiya əlavə et: Başlanğıc sual nömrəsini və sayını seçərək situasiya sualları əlavə edir.',
      'PDF/Word-dən Kəs: Sənəddən şəkil/sual kəsib testə əlavə edir.',
      'Şagird Baxışı: Testin şagird ekranında necə görünəcəyini göstərir.'
    ],
    savingInfo: 'Test yaradılarkən qaralama avtomatik lokal yaddaşda saxlanılır, "Yadda Saxla" ilə serverə yazılır.',
    resultsInfo: 'Şagirdlər testi tamamladıqdan sonra nəticələr avtomatik hesablanıb jurnala düşür.',
    troubleshooting: [
      'Test yadda saxlanmırsa, "Testin Adı" sahəsinin boş olmadığını yoxlayın.',
      'Düsturlar düzgün görünmürsə, LaTeX/Equation redaktorundan istifadə edin.'
    ]
  },
  {
    id: 'omr-test',
    number: 4,
    title: 'OMR testdən istifadə qaydası',
    summary: 'OMR test modulu PDF/Word sual kitabçası ilə birlikdə 3 sütunlu A–E optik cavab kartı hazırlamaq və yoxlamaq üçündür.',
    purpose: 'Çap edilmiş və ya PDF formatlı sınaq imtahanlarının cavab açarını təyin etmək və şagird cavablarını yoxlamaq.',
    startGuide: 'Sol menyudan "Test Yarat" -> "OMR / PDF Test Çapı" bölməsinə keçin.',
    steps: [
      '"Fayl Seç (PDF/Word)" düyməsi ilə sual kitabçasını yükləyin.',
      'Sinif, müddət və sual sayını (və ya Çoxfənli rejimi) təyin edin.',
      '"Cavab açarı" rejimində düzgün cavabları qeyd edin.',
      'Lazım olduqda "+ Açıq sual", "+ Situasiya" və ya "Dinləmə Audio" əlavə edin.',
      '"Yadda Saxla" düyməsi ilə testi "Testlərim" siyahısına əlavə edin.'
    ],
    buttonsInfo: [
      'Fayl Seç (PDF/Word): Sol paneldə sənədi açır.',
      'Cavab açarı / Şagird: Müəllimin düzgün cavabları ilə şagird sınaq görünüşü arasında keçid edir.',
      'Sıfırla / Təmizlə: Seçilmiş cavabları sıfırlayır.',
      'Ön izləmə: Şagird interfeysindəki görünüşü yoxlayır.'
    ],
    savingInfo: 'Cavab açarı və yüklənmiş PDF/Word sənədi testlə birlikdə bazada saxlanılır.',
    resultsInfo: 'Şagird cavabları daxil edildikdə düzgün, səhv və boş cavablar avtomatik hesablanır.',
    troubleshooting: [
      'PDF görünmürsə, fayl formatının .pdf, .doc və ya .docx olduğunu yoxlayın.'
    ]
  },
  {
    id: 'ai-test',
    number: 5,
    title: 'AI testdən istifadə qaydası',
    summary: 'AI test modulu süni intellekt (Gemini və s.) vasitəsilə mövzu, fənn, sinif və çətinlik səviyyəsinə uyğun suallar yaradır.',
    purpose: 'Qısa müddətdə yeni, unikal və izahlı test tapşırıqları generasiya etmək.',
    startGuide: 'Sol menyudan "Test Yarat" -> "AI ilə Test Yarat" bölməsini açın.',
    steps: [
      'Fənni, sinfi, sual sayını və çətinlik dərəcəsini seçin.',
      'Mövzu adını və ya xüsusi təlimatı (prompt) daxil edin.',
      'İstəsəniz PDF/kitabça yükləyib həmin material əsasında sual yaradın.',
      'Generasiya edilmiş sualları yoxlayın, lazım gələrsə redaktə edin və yadda saxlayın.'
    ],
    buttonsInfo: [
      'AI ilə Yarat: Seçilmiş parametrlərə uyğun sualları generasiya edir.',
      'Redaktə et: Yaradılmış sualı dəyişməyə imkan verir.',
      'Yadda Saxla: Testi "Bütün Testlərim" bölməsinə əlavə edir.'
    ],
    savingInfo: 'Generasiya edilmiş suallar yadda saxlanıldıqdan sonra adi test kimi redaktə edilə bilər.',
    resultsInfo: 'Yaradılan testlər şagirdlərə göndərildikdə nəticələr standart qaydada hesablanır.',
    troubleshooting: [
      'AI cavab vermirsə, serverdə API açarının (GEMINI_API_KEY) düzgün konfiqurasiya olunduğunu yoxlayın.'
    ]
  },
  {
    id: 'pdf-word-import',
    number: 6,
    title: 'PDF və Word sənədlərindən test hazırlamaq',
    summary: 'Mövcud PDF və Word (.doc, .docx) fayllarından sualları kəsərək və ya avtomatik oxuyaraq testə əlavə etmək mümkündür.',
    purpose: 'Hazır sənədlərdəki sualları yenidən yazmadan rəqəmsal testə çevirmək.',
    startGuide: 'İnteraktiv testdə "PDF/Word-dən Kəs" və ya OMR testdə "Fayl Seç (PDF/Word)" düyməsini sıxın.',
    steps: [
      'Kompüterdən PDF və ya Word faylını seçin.',
      'Sənəd açıldıqdan sonra istədiyiniz sual sahəsini kəsin və ya sual nömrəsinə birləşdirin.',
      'Düzgün cavabı işarələyib sualı yadda saxlayın.'
    ],
    buttonsInfo: [
      'PDF/Word-dən Kəs: Sənəd kəsmə pəncərəsini açır.',
      'Böyüt / Kiçilt (+ / -): Sənədin oxunma miqyasını tənzimləyir.'
    ],
    savingInfo: 'Kəsilmiş sual şəkilləri suala əlavə olunur və testlə birlikdə saxlanılır.',
    resultsInfo: 'Şagirdlər sualı şəkil formatında aydın şəkildə görür və cavablandırır.',
    troubleshooting: [
      'Böyük həcmli PDF-lərin yüklənməsi bir neçə saniyə çəkə bilər.'
    ]
  },
  {
    id: 'test-parameters',
    number: 7,
    title: 'Test parametrləri',
    summary: 'Hər bir test üçün fənn, sinif (1–11), müddət (dəqiqə), qiymətləndirmə qaydası (standart və ya cəriməli), pulsuz/ödənişli status və dinləmə audiosu təyin edilə bilər.',
    purpose: 'İmtahanın keçirilmə qaydalarını real imtahan standartlarına uyğunlaşdırmaq.',
    startGuide: 'Test yaratma səhifələrinin yuxarı parametr zolağından bütün ayarları dəyişə bilərsiniz.',
    steps: [
      'Sinif siyahısından 1-ci sinifdən 11-ci sinfə qədər uyğun sinfi seçin.',
      'İmtahan müddətini dəqiqə ilə daxil edin.',
      'Qiymətləndirmə qaydasını (Cəriməsiz və ya Səhv düzü aparır) seçin.',
      'Testin növünü (Nümunə test – Pulsuz və ya Ödənişli) təyin edin.'
    ],
    buttonsInfo: [
      'Dinləmə Audio: Buraxılış imtahanlarında MP3 audio faylı və audio sual aralığını (məs: 1-6) qoşur.',
      'Şagird Baxışı: Parametrlərin və sualların yekun görünüşünü yoxlayır.'
    ],
    savingInfo: 'Bütün parametrlər testlə birlikdə saxlanılır.',
    resultsInfo: 'Müddət və cərimə qaydaları nəticə hesablanmasında avtomatik tətbiq olunur.',
    troubleshooting: [
      'Dinləmə Audio bölməsi yalnız "Buraxılış imtahanı" modeli seçildikdə aktiv görünür.'
    ]
  },
  {
    id: 'student-database',
    number: 8,
    title: 'Şagird bazasından istifadə',
    summary: 'Şagird Bazası (UTİS) və "Sinif və Şagirdlər" bölmələri şagirdlərin qeydiyyatı, UTİS kodları və Excel idxalı üçün nəzərdə tutulub.',
    purpose: 'Şagird məlumatlarını mərkəzləşdirilmiş bazada saxlamaq və siniflər üzrə qruplaşdırmaq.',
    startGuide: 'Sol menyudan "Tədris və Məktəb" -> "Şagird Bazası (UTİS)" və ya "Sinif və Şagirdlər" bölməsini açın.',
    steps: [
      'Yeni şagird əlavə etmək üçün ad, soyad, sinif və UTİS kodunu daxil edin.',
      'Toplu idxal üçün Excel faylından şagird siyahısını yükləyin.',
      'Mövcud şagird məlumatlarını axtarış vasitəsilə tapıb redaktə edin və ya silin.'
    ],
    buttonsInfo: [
      'Excel İdxalı: .xlsx/.xls fayllarından şagirdləri avtomatik bazaya köçürür.',
      'Axtarış: Ad, soyad və ya UTİS koduna görə sürətli filtrasiya.'
    ],
    savingInfo: 'Əlavə edilən və ya redaktə olunan şagirdlər bazada dərhal yenilənir.',
    resultsInfo: 'Şagirdlər testə daxil olduqda nəticələri onların profili ilə əlaqələndirilir.',
    troubleshooting: [
      'Excel idxalı zamanı sütun adlarının şablona uyğun olduğundan əmin olun.'
    ]
  },
  {
    id: 'teacher-cabinet',
    number: 9,
    title: 'Müəllim kabineti',
    summary: 'Müəllim kabineti müəllimin yaratdığı bütün testləri, sual bankını, sinifləri və nəticələri idarə etdiyi əsas iş mühitidir.',
    purpose: 'Müəllimin gündəlik tədris və qiymətləndirmə işlərini tək paneldən idarə etməsi.',
    startGuide: 'Müəllim hesabı ilə daxil olduqda sol menyuda bütün müəllim alətləri aktiv olur.',
    steps: [
      '"Bütün Testlərim" bölməsindən testləri paylaşın, redaktə edin, kopyalayın və ya arxivləşdirin.',
      '"Sual Bankı" bölməsində daimi suallarınızı saxlayın və yeni testlərə göndərin.',
      '"Şəxsi Məlumatlar" bölməsindən profil məlumatlarınıza baxın.'
    ],
    buttonsInfo: [
      'Linki Paylaş: Şagirdlərin testə qoşulması üçün xüsusi link yaradır.',
      'Çap et / PDF: Testi PDF kimi ixrac edir.',
      'Nəticələr: Həmin test üzrə şagird nəticələrini açır.'
    ],
    savingInfo: 'Müəllimin bütün test və sual bazası hesabına bağlı şəkildə saxlanılır.',
    resultsInfo: 'Hər bir testin altında iştirakçı sayı və nəticələrə keçid düyməsi mövcuddur.',
    troubleshooting: [
      'Test şagirdə açılmırsa, testin aktiv statusda olduğunu yoxlayın.'
    ]
  },
  {
    id: 'results-journal',
    number: 10,
    title: 'Nəticələr və elektron jurnal',
    summary: 'Bu bölmədə şagirdlərin imtahan nəticələri, düzgün/səhv/boş sual sayları, topladıqları bal və faiz göstəriciləri əks olunur.',
    purpose: 'Qiymətləndirmə nəticələrini şəffaf şəkildə izləmək və hesabatlar hazırlamaq.',
    startGuide: 'Sol menyudan "Analitika və Reytinq" -> "Nəticələr və Jurnal" bölməsinə daxil olun.',
    steps: [
      'İmtahanı və ya sinfi seçərək nəticə cədvəlini açın.',
      'Şagirdin adına klikləyərək suallar üzrə ətraflı təhlilə baxın.',
      'Lazım olduqda nəticələri Excel və ya PDF formatında ixrac edin.'
    ],
    buttonsInfo: [
      'Excel / PDF İxrac: Nəticə cədvəlini fayl kimi yükləyir.',
      'Filtr: Testə, sinfə və ya şagird adına görə süzgəc.'
    ],
    savingInfo: 'Şagird imtahanı bitirdiyi anda nəticə avtomatik jurnala yazılır.',
    resultsInfo: 'Ümumi bal, faiz, düzgün və səhv cavabların sayı dəqiq göstərilir.',
    troubleshooting: [
      'Nəticə görünmürsə, şagirdin testi "Bitir" düyməsi ilə tamamladığından əmin olun.'
    ]
  },
  {
    id: 'statistics',
    number: 11,
    title: 'Statistik hesabatlar',
    summary: 'Akademik Statistika bölməsi imtahanların orta balını, fənn üzrə göstəriciləri və müqayisəli dinamikanı təqdim edir.',
    purpose: 'Siniflərin və fənlərin ümumi bilik səviyyəsini qrafik və cədvəllərlə təhlil etmək.',
    startGuide: 'Sol menyudan "Akademik Statistika" bölməsinə keçin.',
    steps: [
      'Təhlil etmək istədiyiniz imtahan və ya fənn qrupunu seçin.',
      'Orta bal, iştirakçı sayı və müvəffəqiyyət faizini nəzərdən keçirin.'
    ],
    buttonsInfo: [
      'Dövr / Fənn Filtrləri: Statistik göstəriciləri fərdiləşdirir.'
    ],
    savingInfo: 'Statistika mövcud imtahan nəticələri əsasında real vaxtda hesablanır.',
    resultsInfo: 'Əyani göstəricilər zəif və güclü mövzuları müəyyən etməyə kömək edir.',
    troubleshooting: [
      'Statistika boş görünürsə, əvvəlcə ən azı bir imtahan nəticəsinin mövcud olduğunu yoxlayın.'
    ]
  },
  {
    id: 'admin-panel',
    number: 12,
    title: 'İdarəetmə paneli',
    summary: 'İdarəetmə Paneli sistemin ümumi göstəricilərinə və inzibati bölmələrə (Siniflər, Şagird Bazası, Testlərə Nəzarət, Nəticələr, Statistika, Parametrlər) sürətli çıxış verir.',
    purpose: 'Proqramın inzibati nəzarətini və əsas bölmələrin idarə olunmasını sadələşdirmək.',
    startGuide: 'Sol menyudan "İdarəetmə Paneli" bölməsini seçin.',
    steps: [
      'Yuxarıdakı inzibati kartlardan istədiyiniz bölməyə bir kliklə keçid edin.',
      'KPI göstəriciləri vasitəsilə aktiv test, sual və sessiya saylarını izləyin.'
    ],
    buttonsInfo: [
      'İnzibati Kartlar: Siniflər, Şagird Bazası, Testlərə Nəzarət, Nəticələr, Statistika və Sistem Parametrləri.'
    ],
    savingInfo: 'Paneldəki məlumatlar sistemdəki son dəyişikliklərə uyğun avtomatik yenilənir.',
    resultsInfo: 'Bütün əsas göstəricilər vahid ekranda cəmlənir.',
    troubleshooting: [
      'Admin funksiyaları yalnız Admin səlahiyyətli hesablar üçün aktivdir.'
    ]
  },
  {
    id: 'subscription-rights',
    number: 13,
    title: 'Abunəlik və istifadə hüquqları',
    summary: 'Platformada pulsuz (Demo) və PRO (Premium) istifadə imkanları, aktivasiya kodları və paketlər mövcuddur.',
    purpose: 'İstifadəçilərin abunəlik paketlərini aktivləşdirməsi və səlahiyyətlərini idarə etməsi.',
    startGuide: 'Yuxarı paneldəki "PRO" düyməsinə və ya Admin panelində "Paketlər" / "Aktivasiya Kodları" bölməsinə daxil olun.',
    steps: [
      'Mövcud paketləri və şərtləri nəzərdən keçirin.',
      'Aktivasiya kodunuz varsa, müvafiq sahəyə daxil edib təsdiqləyin.'
    ],
    buttonsInfo: [
      'PRO: Abunəlik statusu və paket məlumatları pəncərəsini açır.'
    ],
    savingInfo: 'Aktivləşdirilmiş paketlər istifadəçi hesabına bağlanır.',
    resultsInfo: 'Abunəlik müddəti və aktiv imkanlar hesabınızda göstərilir.',
    troubleshooting: [
      'Aktivasiya kodu işləmirsə, kodun düzgün yazıldığını və ya müddətinin bitmədiyini yoxlayın.'
    ]
  },
  {
    id: 'faq',
    number: 14,
    title: 'Tez-tez verilən suallar',
    summary: 'İstifadəçilərin platformadan istifadə zamanı ən çox qarşılaşdığı suallar və onların qısa cavabları.',
    purpose: 'Texniki dəstəyə ehtiyac olmadan əsas suallara dərhal cavab tapmaq.',
    startGuide: 'Aşağıdakı addımlarda əsas sualların cavabları ilə tanış ola bilərsiniz.',
    steps: [
      'Sual: Test hazırlayarkən səhifə yenilənsə məlumatlar itərmi? — Cavab: Yeni testlərdə qaralama avtomatik lokal yaddaşda saxlanılır, lakin iş bitdikdə "Yadda Saxla" düyməsini sıxmaq tövsiyə olunur.',
      'Sual: Riyazi düsturları necə yazım? — Cavab: Sual və variant redaktorlarında "Word Equation" / "Equation" düymələrindən istifadə edin.',
      'Sual: Situasiya suallarını istənilən nömrədən başlada bilərəmmi? — Cavab: Bəli, "+ Situasiya əlavə et" pəncərəsində "Başlanğıc sual nömrəsi" sahəsindən istədiyiniz nömrəni seçə bilərsiniz.'
    ],
    buttonsInfo: [
      'Axtarış sahəsi: Yuxarıdakı axtarış qutusu ilə istənilən mövzunu tez tapa bilərsiniz.'
    ],
    savingInfo: 'Təlimat məlumatları daim proqramın tərkibində saxlanılır.',
    resultsInfo: 'Əlavə suallar üçün Müəllif haqqında bölməsindəki WhatsApp nömrələri ilə əlaqə saxlaya bilərsiniz.',
    troubleshooting: [
      'Hər hansı texniki problem davam edərsə, brauzerin keşini təmizləyib yenidən cəhd edin.'
    ]
  },
  {
    id: 'author',
    number: 15,
    title: 'Müəllif haqqında',
    summary: 'Proqramın tərtibatçısı və müəllifi: Rüstəmli Rəşad Kirman oğlu.',
    purpose: 'ATROQ Education layihəsinin müəllifi, məqsədi və birbaşa əlaqə vasitələri haqqında məlumat vermək.',
    startGuide: 'Aşağıdakı "Müəllif Haqqında" kartında ətraflı məlumat və WhatsApp əlaqə düymələri yerləşir.',
    steps: [
      'Tərtibatçı və müəllif: Rüstəmli Rəşad Kirman oğlu.',
      'WhatsApp əlaqələri: 050 224 95 24 və 060 224 95 24.',
      'Nömrələrin üzərinə klikləyərək birbaşa WhatsApp yazışmasına keçid edə bilərsiniz.'
    ],
    buttonsInfo: [
      'WhatsApp 050 224 95 24: Yeni pəncərədə WhatsApp söhbətini açır.',
      'WhatsApp 060 224 95 24: Yeni pəncərədə WhatsApp söhbətini açır.'
    ],
    savingInfo: 'Əlaqə keçidləri birbaşa rəsmi wa.me ünvanlarına yönləndirilir.',
    resultsInfo: 'Təklif, irad və əməkdaşlıq üçün birbaşa əlaqə saxlaya bilərsiniz.',
    troubleshooting: [
      'Masaüstündə WhatsApp Web və ya tətbiqi quraşdırılmayıbsa, brauzer üzərindən açılacaqdır.'
    ]
  }
];
