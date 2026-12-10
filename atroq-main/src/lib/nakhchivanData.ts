// src/lib/nakhchivanData.ts
// Naxçıvan Muxtar Respublikası Regional Təhsil Məlumat Bazası və Sabitləri

export interface DistrictInfo {
  id: string;
  name: string;
  shortName: string;
  center: string;
}

export interface SchoolRecordItem {
  id: string;
  name: string;
  district: string;
  utis_code: string;
  type: 'tam_orta' | 'lisey' | 'esas_orta';
  status: 'active' | 'inactive';
}

export const NAKHCHIVAN_DISTRICTS: DistrictInfo[] = [
  { id: 'naxcivan_seher', name: 'Naxçıvan şəhəri', shortName: 'Naxçıvan ş.', center: 'Naxçıvan şəhəri' },
  { id: 'babek', name: 'Babək rayonu', shortName: 'Babək ray.', center: 'Babək şəhəri' },
  { id: 'serur', name: 'Şərur rayonu', shortName: 'Şərur ray.', center: 'Şərur şəhəri' },
  { id: 'ordubad', name: 'Ordubad rayonu', shortName: 'Ordubad ray.', center: 'Ordubad şəhəri' },
  { id: 'culfa', name: 'Culfa rayonu', shortName: 'Culfa ray.', center: 'Culfa şəhəri' },
  { id: 'kengerli', name: 'Kəngərli rayonu', shortName: 'Kəngərli ray.', center: 'Qıvraq qəsəbəsi' },
  { id: 'sahbuz', name: 'Şahbuz rayonu', shortName: 'Şahbuz ray.', center: 'Şahbuz şəhəri' },
  { id: 'sederek', name: 'Sədərək rayonu', shortName: 'Sədərək ray.', center: 'Heydərabad qəsəbəsi' },
];

export const MONITORING_GRADES = ['IV sinif', 'VI sinif', 'IX sinif', 'XI sinif'] as const;
export type MonitoringGrade = typeof MONITORING_GRADES[number];

export const ALL_GRADES = [
  'Bütün siniflər',
  'I sinif',
  'II sinif',
  'III sinif',
  'IV sinif',
  'V sinif',
  'VI sinif',
  'VII sinif',
  'VIII sinif',
  'IX sinif',
  'X sinif',
  'XI sinif'
] as const;
export type GradeLevel = typeof ALL_GRADES[number];

export const MONITORING_SUBJECTS = [
  'Azərbaycan dili',
  'Riyaziyyat',
  'Xarici dil',
  'Təbiət / Həyat bilgisi',
  'Tarix',
  'Fizika',
  'Kimya',
  'Biologiya',
  'Coğrafiya'
] as const;
export type MonitoringSubject = typeof MONITORING_SUBJECTS[number];

export const MONITORING_PERIODS = [
  { id: 'mon_1', title: 'I Monitorinq', date: 'Oktyabr 2025' },
  { id: 'mon_2', title: 'II Monitorinq', date: 'Yanvar 2026' },
  { id: 'mon_3', title: 'III Monitorinq', date: 'Aprel 2026' },
] as const;

// Naxçıvan MR-in bütün 8 rayon və şəhəri üzrə rəsmi ümumtəhsil məktəblərinin vahid elektron siyahısı
export const OFFICIAL_NAKHCHIVAN_SCHOOLS: SchoolRecordItem[] = [

  // ==========================================
  // NAXÇIVAN ŞƏHƏRI
  // ==========================================
  { id: "sch-nax-001", name: "Gimnaziya", district: "Naxçıvan şəhəri", utis_code: "7001001", type: "lisey", status: 'active' },
  { id: "sch-nax-002", name: "Kimya-Biologiya Təmayüllü Lisey", district: "Naxçıvan şəhəri", utis_code: "7001002", type: "lisey", status: 'active' },
  { id: "sch-nax-003", name: "Naxçıvan Qarnizonu tam orta məktəbi", district: "Naxçıvan şəhəri", utis_code: "7001003", type: "tam_orta", status: 'active' },
  { id: "sch-nax-004", name: "Naxçıvan Qızlar Liseyi", district: "Naxçıvan şəhəri", utis_code: "7001004", type: "lisey", status: 'active' },
  { id: "sch-nax-005", name: "Naxçıvan şəhər 1 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001005", type: "tam_orta", status: 'active' },
  { id: "sch-nax-006", name: "Naxçıvan şəhər 10 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001006", type: "tam_orta", status: 'active' },
  { id: "sch-nax-007", name: "Naxçıvan şəhər 11 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001007", type: "tam_orta", status: 'active' },
  { id: "sch-nax-008", name: "Naxçıvan şəhər 12 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001008", type: "tam_orta", status: 'active' },
  { id: "sch-nax-009", name: "Naxçıvan şəhər 13 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001009", type: "tam_orta", status: 'active' },
  { id: "sch-nax-010", name: "Naxçıvan şəhər 14 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001010", type: "tam_orta", status: 'active' },
  { id: "sch-nax-011", name: "Naxçıvan şəhər 15 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001011", type: "tam_orta", status: 'active' },
  { id: "sch-nax-012", name: "Naxçıvan şəhər 16 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001012", type: "tam_orta", status: 'active' },
  { id: "sch-nax-013", name: "Naxçıvan şəhər 17 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001013", type: "tam_orta", status: 'active' },
  { id: "sch-nax-014", name: "Naxçıvan şəhər 2 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001014", type: "tam_orta", status: 'active' },
  { id: "sch-nax-015", name: "Naxçıvan şəhər 4 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001015", type: "tam_orta", status: 'active' },
  { id: "sch-nax-016", name: "Naxçıvan şəhər 5 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001016", type: "tam_orta", status: 'active' },
  { id: "sch-nax-017", name: "Naxçıvan şəhər 6 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001017", type: "tam_orta", status: 'active' },
  { id: "sch-nax-018", name: "Naxçıvan şəhər 7 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001018", type: "tam_orta", status: 'active' },
  { id: "sch-nax-019", name: "Naxçıvan şəhər 8 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001019", type: "tam_orta", status: 'active' },
  { id: "sch-nax-020", name: "Naxçıvan şəhər 9 nömrəli tam orta məktəb", district: "Naxçıvan şəhəri", utis_code: "7001020", type: "tam_orta", status: 'active' },
  { id: "sch-nax-021", name: "Tam orta İnternat məktəbi", district: "Naxçıvan şəhəri", utis_code: "7001021", type: "tam_orta", status: 'active' },
  { id: "sch-nax-022", name: "Heydər Əliyev adına Hərbi Lisey", district: "Naxçıvan şəhəri", utis_code: "7001022", type: "lisey", status: 'active' },

  // ==========================================
  // BABƏK RAYONU
  // ==========================================
  { id: "sch-bab-001", name: "Araz kənd ümumi orta məktəbi", district: "Babək rayonu", utis_code: "7002001", type: "esas_orta", status: 'active' },
  { id: "sch-bab-002", name: "Aşağı Buzqov kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002002", type: "tam_orta", status: 'active' },
  { id: "sch-bab-003", name: "Babək şəhər 1 nömrəli tam orta məktəb", district: "Babək rayonu", utis_code: "7002003", type: "tam_orta", status: 'active' },
  { id: "sch-bab-004", name: "Babək şəhər 2 nömrəli tam orta məktəb", district: "Babək rayonu", utis_code: "7002004", type: "tam_orta", status: 'active' },
  { id: "sch-bab-005", name: "Cəhri qəsəbə 1 nömrəli tam orta məktəb", district: "Babək rayonu", utis_code: "7002005", type: "tam_orta", status: 'active' },
  { id: "sch-bab-006", name: "Cəhri qəsəbə 2 nömrəli tam orta məktəb", district: "Babək rayonu", utis_code: "7002006", type: "tam_orta", status: 'active' },
  { id: "sch-bab-007", name: "Çeşməbasar kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002007", type: "tam_orta", status: 'active' },
  { id: "sch-bab-008", name: "Didivar kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002008", type: "tam_orta", status: 'active' },
  { id: "sch-bab-009", name: "Gərməçataq kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002009", type: "tam_orta", status: 'active' },
  { id: "sch-bab-010", name: "Göynük kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002010", type: "tam_orta", status: 'active' },
  { id: "sch-bab-011", name: "Gülşənabad kənd ümumi orta məktəbi", district: "Babək rayonu", utis_code: "7002011", type: "esas_orta", status: 'active' },
  { id: "sch-bab-012", name: "Güznüt kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002012", type: "tam_orta", status: 'active' },
  { id: "sch-bab-013", name: "Hacıvar kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002013", type: "tam_orta", status: 'active' },
  { id: "sch-bab-014", name: "Xal-xal kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002014", type: "tam_orta", status: 'active' },
  { id: "sch-bab-015", name: "Xəlilli kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002015", type: "tam_orta", status: 'active' },
  { id: "sch-bab-016", name: "Kərimbəyli kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002016", type: "tam_orta", status: 'active' },
  { id: "sch-bab-017", name: "Kültəpə kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002017", type: "tam_orta", status: 'active' },
  { id: "sch-bab-018", name: "Qahab kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002018", type: "tam_orta", status: 'active' },
  { id: "sch-bab-019", name: "Qaraqala kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002019", type: "tam_orta", status: 'active' },
  { id: "sch-bab-020", name: "Məmmədrza Dizə kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002020", type: "tam_orta", status: 'active' },
  { id: "sch-bab-021", name: "Məzrə kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002021", type: "tam_orta", status: 'active' },
  { id: "sch-bab-022", name: "Naxışnərgiz kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002022", type: "tam_orta", status: 'active' },
  { id: "sch-bab-023", name: "Nehrəm qəsəbə 1 nömrəli tam orta məktəb", district: "Babək rayonu", utis_code: "7002023", type: "tam_orta", status: 'active' },
  { id: "sch-bab-024", name: "Nehrəm qəsəbə 2 nömrəli tam orta məktəb", district: "Babək rayonu", utis_code: "7002024", type: "tam_orta", status: 'active' },
  { id: "sch-bab-025", name: "Nehrəm qəsəbə 3 nömrəli tam orta məktəb", district: "Babək rayonu", utis_code: "7002025", type: "tam_orta", status: 'active' },
  { id: "sch-bab-026", name: "Nəcəfalıdizə kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002026", type: "tam_orta", status: 'active' },
  { id: "sch-bab-027", name: "Nəhəcir kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002027", type: "tam_orta", status: 'active' },
  { id: "sch-bab-028", name: "Payız kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002028", type: "tam_orta", status: 'active' },
  { id: "sch-bab-029", name: "Sirab kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002029", type: "tam_orta", status: 'active' },
  { id: "sch-bab-030", name: "Şəkərabad kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002030", type: "tam_orta", status: 'active' },
  { id: "sch-bab-031", name: "Şıxmahmud kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002031", type: "tam_orta", status: 'active' },
  { id: "sch-bab-032", name: "Uzunoba kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002032", type: "tam_orta", status: 'active' },
  { id: "sch-bab-033", name: "Vayxır kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002033", type: "tam_orta", status: 'active' },
  { id: "sch-bab-034", name: "Yarımca kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002034", type: "tam_orta", status: 'active' },
  { id: "sch-bab-035", name: "Yuxarı Buzqov kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002035", type: "tam_orta", status: 'active' },
  { id: "sch-bab-036", name: "Zeynəddin kənd tam orta məktəbi", district: "Babək rayonu", utis_code: "7002036", type: "tam_orta", status: 'active' },

  // ==========================================
  // ŞƏRUR RAYONU
  // ==========================================
  { id: "sch-ser-001", name: "Axaməd kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003001", type: "tam_orta", status: 'active' },
  { id: "sch-ser-002", name: "Axura kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003002", type: "tam_orta", status: 'active' },
  { id: "sch-ser-003", name: "Alışar kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003003", type: "tam_orta", status: 'active' },
  { id: "sch-ser-004", name: "Aralıq kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003004", type: "tam_orta", status: 'active' },
  { id: "sch-ser-005", name: "Arbatan kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003005", type: "tam_orta", status: 'active' },
  { id: "sch-ser-006", name: "Aşağı Daşarx kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003006", type: "tam_orta", status: 'active' },
  { id: "sch-ser-007", name: "Aşağı Yaycı kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003007", type: "tam_orta", status: 'active' },
  { id: "sch-ser-008", name: "Cəlilkənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003008", type: "tam_orta", status: 'active' },
  { id: "sch-ser-009", name: "Çəmənli kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003009", type: "tam_orta", status: 'active' },
  { id: "sch-ser-010", name: "Çərçiboğan kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003010", type: "tam_orta", status: 'active' },
  { id: "sch-ser-011", name: "Çomaxtur kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003011", type: "tam_orta", status: 'active' },
  { id: "sch-ser-012", name: "Danyeri kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003012", type: "tam_orta", status: 'active' },
  { id: "sch-ser-013", name: "Dərəkənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003013", type: "tam_orta", status: 'active' },
  { id: "sch-ser-014", name: "Dərvişlər kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003014", type: "tam_orta", status: 'active' },
  { id: "sch-ser-015", name: "Diyadin kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003015", type: "tam_orta", status: 'active' },
  { id: "sch-ser-016", name: "Dizə kənd tam orta məktəb", district: "Şərur rayonu", utis_code: "7003016", type: "tam_orta", status: 'active' },
  { id: "sch-ser-017", name: "Düdəngə kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003017", type: "tam_orta", status: 'active' },
  { id: "sch-ser-018", name: "Ələkli kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003018", type: "tam_orta", status: 'active' },
  { id: "sch-ser-019", name: "Ərəbyengicə kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003019", type: "tam_orta", status: 'active' },
  { id: "sch-ser-020", name: "Gümüşlü kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003020", type: "tam_orta", status: 'active' },
  { id: "sch-ser-021", name: "Havuş kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003021", type: "tam_orta", status: 'active' },
  { id: "sch-ser-022", name: "Həmzəli kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003022", type: "tam_orta", status: 'active' },
  { id: "sch-ser-023", name: "Xanlıqlar kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003023", type: "tam_orta", status: 'active' },
  { id: "sch-ser-024", name: "Xələc kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003024", type: "tam_orta", status: 'active' },
  { id: "sch-ser-025", name: "İbadulla kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003025", type: "tam_orta", status: 'active' },
  { id: "sch-ser-026", name: "Kərimbəyli kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003026", type: "tam_orta", status: 'active' },
  { id: "sch-ser-027", name: "Kosacan kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003027", type: "tam_orta", status: 'active' },
  { id: "sch-ser-028", name: "Kürçülü kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003028", type: "tam_orta", status: 'active' },
  { id: "sch-ser-029", name: "Kürkənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003029", type: "tam_orta", status: 'active' },
  { id: "sch-ser-030", name: "Qaraburc kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003030", type: "tam_orta", status: 'active' },
  { id: "sch-ser-031", name: "Qarahəsənli kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003031", type: "tam_orta", status: 'active' },
  { id: "sch-ser-032", name: "Qarxun kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003032", type: "tam_orta", status: 'active' },
  { id: "sch-ser-033", name: "Qorçulu kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003033", type: "tam_orta", status: 'active' },
  { id: "sch-ser-034", name: "Mahmudkənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003034", type: "tam_orta", status: 'active' },
  { id: "sch-ser-035", name: "Maxta kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003035", type: "tam_orta", status: 'active' },
  { id: "sch-ser-036", name: "Muğancıq Mehrab kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003036", type: "tam_orta", status: 'active' },
  { id: "sch-ser-037", name: "Muğanlı kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003037", type: "tam_orta", status: 'active' },
  { id: "sch-ser-038", name: "Oğlanqala kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003038", type: "tam_orta", status: 'active' },
  { id: "sch-ser-039", name: "Püsyan kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003039", type: "tam_orta", status: 'active' },
  { id: "sch-ser-040", name: "Sərxanlı kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003040", type: "tam_orta", status: 'active' },
  { id: "sch-ser-041", name: "Siyaqut kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003041", type: "tam_orta", status: 'active' },
  { id: "sch-ser-042", name: "Şahbulaq kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003042", type: "tam_orta", status: 'active' },
  { id: "sch-ser-043", name: "Şəhriyar kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003043", type: "tam_orta", status: 'active' },
  { id: "sch-ser-044", name: "Şərur şəhər 1 nömrəli tam orta məktəb", district: "Şərur rayonu", utis_code: "7003044", type: "tam_orta", status: 'active' },
  { id: "sch-ser-045", name: "Şərur şəhər 2 nömrəli tam orta məktəb", district: "Şərur rayonu", utis_code: "7003045", type: "tam_orta", status: 'active' },
  { id: "sch-ser-046", name: "Şərur Şəhər Fizika-Riyaziyyat Təmayüllü Lisey", district: "Şərur rayonu", utis_code: "7003046", type: "lisey", status: 'active' },
  { id: "sch-ser-047", name: "Tənənəm kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003047", type: "tam_orta", status: 'active' },
  { id: "sch-ser-048", name: "Təzəkənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003048", type: "tam_orta", status: 'active' },
  { id: "sch-ser-049", name: "Tumaslı kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003049", type: "tam_orta", status: 'active' },
  { id: "sch-ser-050", name: "Vərməziyar kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003050", type: "tam_orta", status: 'active' },
  { id: "sch-ser-051", name: "Yengicə kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003051", type: "tam_orta", status: 'active' },
  { id: "sch-ser-052", name: "Yeni Havuş kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003052", type: "tam_orta", status: 'active' },
  { id: "sch-ser-053", name: "Yuxarı Daşarx kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003053", type: "tam_orta", status: 'active' },
  { id: "sch-ser-054", name: "Yuxarı Yaycı kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003054", type: "tam_orta", status: 'active' },
  { id: "sch-ser-055", name: "Zeyvə kənd tam orta məktəbi", district: "Şərur rayonu", utis_code: "7003055", type: "tam_orta", status: 'active' },
  { id: "sch-ser-056", name: "Şərur Türk Liseyi", district: "Şərur rayonu", utis_code: "7003056", type: "lisey", status: 'active' },

  // ==========================================
  // ORDUBAD RAYONU
  // ==========================================
  { id: "sch-ord-001", name: "Aşağı Əylis kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004001", type: "tam_orta", status: 'active' },
  { id: "sch-ord-002", name: "Aza kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004002", type: "tam_orta", status: 'active' },
  { id: "sch-ord-003", name: "Azadkənd kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004003", type: "tam_orta", status: 'active' },
  { id: "sch-ord-004", name: "Baş Dizə kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004004", type: "tam_orta", status: 'active' },
  { id: "sch-ord-005", name: "Behrud kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004005", type: "tam_orta", status: 'active' },
  { id: "sch-ord-006", name: "Biləv kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004006", type: "tam_orta", status: 'active' },
  { id: "sch-ord-007", name: "Bist kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004007", type: "tam_orta", status: 'active' },
  { id: "sch-ord-008", name: "Çənnəb kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004008", type: "tam_orta", status: 'active' },
  { id: "sch-ord-009", name: "Dəstə kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004009", type: "tam_orta", status: 'active' },
  { id: "sch-ord-010", name: "Dırnıs kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004010", type: "tam_orta", status: 'active' },
  { id: "sch-ord-011", name: "Düylün kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004011", type: "tam_orta", status: 'active' },
  { id: "sch-ord-012", name: "Ələhi kənd ümumi orta məktəbi", district: "Ordubad rayonu", utis_code: "7004012", type: "esas_orta", status: 'active' },
  { id: "sch-ord-013", name: "Əndəmic kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004013", type: "tam_orta", status: 'active' },
  { id: "sch-ord-014", name: "Gənzə kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004014", type: "tam_orta", status: 'active' },
  { id: "sch-ord-015", name: "Gilançay kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004015", type: "tam_orta", status: 'active' },
  { id: "sch-ord-016", name: "Xanağa kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004016", type: "tam_orta", status: 'active' },
  { id: "sch-ord-017", name: "Xurs kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004017", type: "tam_orta", status: 'active' },
  { id: "sch-ord-018", name: "Kələki kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004018", type: "tam_orta", status: 'active' },
  { id: "sch-ord-019", name: "Kotam kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004019", type: "tam_orta", status: 'active' },
  { id: "sch-ord-020", name: "Nəsirvaz kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004020", type: "tam_orta", status: 'active' },
  { id: "sch-ord-021", name: "Nürgüt kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004021", type: "tam_orta", status: 'active' },
  { id: "sch-ord-022", name: "Nüsnüs kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004022", type: "tam_orta", status: 'active' },
  { id: "sch-ord-023", name: "Ordubad şəhər 1 nömrəli tam orta məktəb", district: "Ordubad rayonu", utis_code: "7004023", type: "tam_orta", status: 'active' },
  { id: "sch-ord-024", name: "Ordubad şəhər 3 nömrəli tam orta məktəb", district: "Ordubad rayonu", utis_code: "7004024", type: "tam_orta", status: 'active' },
  { id: "sch-ord-025", name: "Parağa kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004025", type: "tam_orta", status: 'active' },
  { id: "sch-ord-026", name: "Pəzməri kənd ümumi orta məktəbi", district: "Ordubad rayonu", utis_code: "7004026", type: "esas_orta", status: 'active' },
  { id: "sch-ord-027", name: "Sabirkənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004027", type: "tam_orta", status: 'active' },
  { id: "sch-ord-028", name: "Tivi kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004028", type: "tam_orta", status: 'active' },
  { id: "sch-ord-029", name: "Unus kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004029", type: "tam_orta", status: 'active' },
  { id: "sch-ord-030", name: "Üstüpü kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004030", type: "tam_orta", status: 'active' },
  { id: "sch-ord-031", name: "Vələver kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004031", type: "tam_orta", status: 'active' },
  { id: "sch-ord-032", name: "Vənənd kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004032", type: "tam_orta", status: 'active' },
  { id: "sch-ord-033", name: "Yuxarı Əylis kənd tam orta məktəbi", district: "Ordubad rayonu", utis_code: "7004033", type: "tam_orta", status: 'active' },

  // ==========================================
  // CULFA RAYONU
  // ==========================================
  { id: "sch-cul-001", name: "Bənəniyar kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005001", type: "tam_orta", status: 'active' },
  { id: "sch-cul-002", name: "Boyəhməd kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005002", type: "tam_orta", status: 'active' },
  { id: "sch-cul-003", name: "Camaldın kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005003", type: "tam_orta", status: 'active' },
  { id: "sch-cul-004", name: "Culfa şəhər 2 nömrəli tam orta məktəb", district: "Culfa rayonu", utis_code: "7005004", type: "tam_orta", status: 'active' },
  { id: "sch-cul-005", name: "Culfa şəhər 3 nömrəli tam orta məktəb", district: "Culfa rayonu", utis_code: "7005005", type: "tam_orta", status: 'active' },
  { id: "sch-cul-006", name: "Dizə kənd tam orta məktəbi", district: "Culfa rayonu", utis_code: "7005006", type: "tam_orta", status: 'active' },
  { id: "sch-cul-007", name: "Əbrəqunus kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005007", type: "tam_orta", status: 'active' },
  { id: "sch-cul-008", name: "Əlincə kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005008", type: "tam_orta", status: 'active' },
  { id: "sch-cul-009", name: "Ərəfsə kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005009", type: "tam_orta", status: 'active' },
  { id: "sch-cul-010", name: "Ərəzin kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005010", type: "tam_orta", status: 'active' },
  { id: "sch-cul-011", name: "Gal kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005011", type: "tam_orta", status: 'active' },
  { id: "sch-cul-012", name: "Göydərə kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005012", type: "tam_orta", status: 'active' },
  { id: "sch-cul-013", name: "Gülüstan kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005013", type: "tam_orta", status: 'active' },
  { id: "sch-cul-014", name: "Xanəgah kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005014", type: "tam_orta", status: 'active' },
  { id: "sch-cul-015", name: "Xoşkeşin kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005015", type: "tam_orta", status: 'active' },
  { id: "sch-cul-016", name: "Kırna kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005016", type: "tam_orta", status: 'active' },
  { id: "sch-cul-017", name: "Qazançı kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005017", type: "tam_orta", status: 'active' },
  { id: "sch-cul-018", name: "Qızılca kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005018", type: "tam_orta", status: 'active' },
  { id: "sch-cul-019", name: "Ləkətağ kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005019", type: "tam_orta", status: 'active' },
  { id: "sch-cul-020", name: "Milax kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005020", type: "tam_orta", status: 'active' },
  { id: "sch-cul-021", name: "Saltaq kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005021", type: "tam_orta", status: 'active' },
  { id: "sch-cul-022", name: "Şurud kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005022", type: "tam_orta", status: 'active' },
  { id: "sch-cul-023", name: "Teyvaz kənd tam orta məktəb", district: "Culfa rayonu", utis_code: "7005023", type: "tam_orta", status: 'active' },
  { id: "sch-cul-024", name: "Yaycı kənd 1 nömrəli tam orta məktəb", district: "Culfa rayonu", utis_code: "7005024", type: "tam_orta", status: 'active' },
  { id: "sch-cul-025", name: "Yaycı kənd 2 nömrəli tam orta məktəb", district: "Culfa rayonu", utis_code: "7005025", type: "tam_orta", status: 'active' },

  // ==========================================
  // KƏNGƏRLI RAYONU
  // ==========================================
  { id: "sch-ken-001", name: "Böyükdüz kənd tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006001", type: "tam_orta", status: 'active' },
  { id: "sch-ken-002", name: "Çalxanqala kənd tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006002", type: "tam_orta", status: 'active' },
  { id: "sch-ken-003", name: "Xıncab kənd tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006003", type: "tam_orta", status: 'active' },
  { id: "sch-ken-004", name: "Xok kənd tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006004", type: "tam_orta", status: 'active' },
  { id: "sch-ken-005", name: "Qabıllı kənd tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006005", type: "tam_orta", status: 'active' },
  { id: "sch-ken-006", name: "Qarabağlar kənd 1 nömrəli tam orta məktəb", district: "Kəngərli rayonu", utis_code: "7006006", type: "tam_orta", status: 'active' },
  { id: "sch-ken-007", name: "Qarabağlar kənd 2 nömrəli tam orta məktəb", district: "Kəngərli rayonu", utis_code: "7006007", type: "tam_orta", status: 'active' },
  { id: "sch-ken-008", name: "Qıvraq qəsəbə tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006008", type: "tam_orta", status: 'active' },
  { id: "sch-ken-009", name: "Şahtaxtı kənd tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006009", type: "tam_orta", status: 'active' },
  { id: "sch-ken-010", name: "Təzəkənd tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006010", type: "tam_orta", status: 'active' },
  { id: "sch-ken-011", name: "Yeni Kərki kənd tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006011", type: "tam_orta", status: 'active' },
  { id: "sch-ken-012", name: "Yurdçu kənd tam orta məktəbi", district: "Kəngərli rayonu", utis_code: "7006012", type: "tam_orta", status: 'active' },

  // ==========================================
  // ŞAHBUZ RAYONU
  // ==========================================
  { id: "sch-sah-001", name: "Ağbulaq kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007001", type: "tam_orta", status: 'active' },
  { id: "sch-sah-002", name: "Aşağı Qışlaq kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007002", type: "tam_orta", status: 'active' },
  { id: "sch-sah-003", name: "Ayrınc kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007003", type: "tam_orta", status: 'active' },
  { id: "sch-sah-004", name: "Badamlı kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007004", type: "tam_orta", status: 'active' },
  { id: "sch-sah-005", name: "Badamlı qəsəbə tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007005", type: "tam_orta", status: 'active' },
  { id: "sch-sah-006", name: "Biçənək kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007006", type: "tam_orta", status: 'active' },
  { id: "sch-sah-007", name: "Daylaqlı kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007007", type: "tam_orta", status: 'active' },
  { id: "sch-sah-008", name: "Gömür kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007008", type: "tam_orta", status: 'active' },
  { id: "sch-sah-009", name: "Güney Qışlaq kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007009", type: "tam_orta", status: 'active' },
  { id: "sch-sah-010", name: "Keçili kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007010", type: "tam_orta", status: 'active' },
  { id: "sch-sah-011", name: "Kolanı kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007011", type: "tam_orta", status: 'active' },
  { id: "sch-sah-012", name: "Kükü kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007012", type: "tam_orta", status: 'active' },
  { id: "sch-sah-013", name: "Külüs kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007013", type: "tam_orta", status: 'active' },
  { id: "sch-sah-014", name: "Qızıl Qışlaq kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007014", type: "tam_orta", status: 'active' },
  { id: "sch-sah-015", name: "Mahmudoba kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007015", type: "tam_orta", status: 'active' },
  { id: "sch-sah-016", name: "Nursu kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007016", type: "tam_orta", status: 'active' },
  { id: "sch-sah-017", name: "Sələsüz kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007017", type: "tam_orta", status: 'active' },
  { id: "sch-sah-018", name: "Şada kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007018", type: "tam_orta", status: 'active' },
  { id: "sch-sah-019", name: "Şahbuz şəhər 1 nömrəli tam orta məktəb", district: "Şahbuz rayonu", utis_code: "7007019", type: "tam_orta", status: 'active' },
  { id: "sch-sah-020", name: "Şahbuz şəhər 2 nömrəli tam orta məktəb", district: "Şahbuz rayonu", utis_code: "7007020", type: "tam_orta", status: 'active' },
  { id: "sch-sah-021", name: "Şahbuzkənd kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007021", type: "tam_orta", status: 'active' },
  { id: "sch-sah-022", name: "Türkeş kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007022", type: "tam_orta", status: 'active' },
  { id: "sch-sah-023", name: "Yuxarı Qışlaq kənd tam orta məktəbi", district: "Şahbuz rayonu", utis_code: "7007023", type: "tam_orta", status: 'active' },

  // ==========================================
  // SƏDƏRƏK RAYONU
  // ==========================================
  { id: "sch-sed-001", name: "Dəmirçi kənd tam orta məktəbi", district: "Sədərək rayonu", utis_code: "7008001", type: "tam_orta", status: 'active' },
  { id: "sch-sed-002", name: "Heydər Əliyev adına tam orta məktəb", district: "Sədərək rayonu", utis_code: "7008002", type: "tam_orta", status: 'active' },
  { id: "sch-sed-003", name: "Heydərabad qəsəbə tam orta məktəbi", district: "Sədərək rayonu", utis_code: "7008003", type: "tam_orta", status: 'active' },
  { id: "sch-sed-004", name: "Qaraağac kənd tam orta məktəbi", district: "Sədərək rayonu", utis_code: "7008004", type: "tam_orta", status: 'active' },
  { id: "sch-sed-005", name: "Sədərək kənd 1 nömrəli tam orta məktəb", district: "Sədərək rayonu", utis_code: "7008005", type: "tam_orta", status: 'active' },
  { id: "sch-sed-006", name: "Sədərək kənd 2 nömrəli tam orta məktəb", district: "Sədərək rayonu", utis_code: "7008006", type: "tam_orta", status: 'active' },
];

// LocalStorage caching helper for persistent admin additions
const STORAGE_KEY_CUSTOM_SCHOOLS = 'edx_custom_nakhchivan_schools';

export function getAllSchools(): SchoolRecordItem[] {
  if (typeof window === 'undefined') return OFFICIAL_NAKHCHIVAN_SCHOOLS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_SCHOOLS);
    if (!raw) return OFFICIAL_NAKHCHIVAN_SCHOOLS;
    const custom: SchoolRecordItem[] = JSON.parse(raw);
    const existingIds = new Set(custom.map(s => s.id));
    const merged = [...custom, ...OFFICIAL_NAKHCHIVAN_SCHOOLS.filter(s => !existingIds.has(s.id))];
    return merged;
  } catch {
    return OFFICIAL_NAKHCHIVAN_SCHOOLS;
  }
}

export function saveSchool(school: SchoolRecordItem): SchoolRecordItem[] {
  const current = getAllSchools();
  const idx = current.findIndex(s => s.id === school.id || s.utis_code === school.utis_code);
  let updated: SchoolRecordItem[];
  if (idx >= 0) {
    updated = [...current];
    updated[idx] = { ...updated[idx], ...school };
  } else {
    updated = [school, ...current];
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_CUSTOM_SCHOOLS, JSON.stringify(updated));
  }
  return updated;
}

export function getSchoolsByDistrict(districtName: string): SchoolRecordItem[] {
  return getAllSchools().filter(s => s.district === districtName && s.status === 'active');
}

// Generate DISTRICT_SCHOOLS name array map for quick dropdowns
export const DISTRICT_SCHOOLS: Record<string, string[]> = {
  'Naxçıvan şəhəri': OFFICIAL_NAKHCHIVAN_SCHOOLS.filter(s => s.district === 'Naxçıvan şəhəri').map(s => s.name),
  'Babək rayonu': OFFICIAL_NAKHCHIVAN_SCHOOLS.filter(s => s.district === 'Babək rayonu').map(s => s.name),
  'Şərur rayonu': OFFICIAL_NAKHCHIVAN_SCHOOLS.filter(s => s.district === 'Şərur rayonu').map(s => s.name),
  'Ordubad rayonu': OFFICIAL_NAKHCHIVAN_SCHOOLS.filter(s => s.district === 'Ordubad rayonu').map(s => s.name),
  'Culfa rayonu': OFFICIAL_NAKHCHIVAN_SCHOOLS.filter(s => s.district === 'Culfa rayonu').map(s => s.name),
  'Kəngərli rayonu': OFFICIAL_NAKHCHIVAN_SCHOOLS.filter(s => s.district === 'Kəngərli rayonu').map(s => s.name),
  'Şahbuz rayonu': OFFICIAL_NAKHCHIVAN_SCHOOLS.filter(s => s.district === 'Şahbuz rayonu').map(s => s.name),
  'Sədərək rayonu': OFFICIAL_NAKHCHIVAN_SCHOOLS.filter(s => s.district === 'Sədərək rayonu').map(s => s.name)
};

// UTİS Code Validator (7 rəqəmli rəsmi şagird/müəllim UTİS kodu)
export function isValidUtisCode(code: string): { valid: boolean; message?: string } {
  const trimmed = (code || '').trim();
  if (!trimmed) {
    return { valid: false, message: 'UTİS kodu daxil edilməlidir' };
  }
  if (!/^\d{7}$/.test(trimmed)) {
    return { valid: false, message: 'UTİS kodu dəqiq 7 rəqəmdən ibarət olmalıdır (Məsələn: 1048291)' };
  }
  return { valid: true };
}

// Analytical Data Structures
export interface StudentRankingItem {
  id: string;
  fullName: string;
  firstName: string;
  lastName: string;
  fatherName?: string;
  utisCode: string;
  district: string;
  school: string;
  schoolId?: string;
  examId?: string;
  grade: string;
  testsCount: number;
  totalScore: number;
  avgPercentage: number;
  correctAnswersCount: number;
  totalAnswersCount: number;
  accuracyPercentage: number;
  schoolRank: number;
  districtRank: number;
  nmrRank: number;
  lastCompletedAt?: string;
  subjectScores?: Record<string, number>;
}

export interface SchoolRecord {
  id: string;
  name: string;
  district: string;
  utisCode?: string;
  studentsCount: number;
  totalTestsTaken: number;
  totalScore: number;
  overallScore: number;
  successRate: number;
  minScore: number;
  maxScore: number;
  gradeScores: Record<string, number>;
  subjectScores: Record<string, number>;
  districtRank: number;
  nmrRank: number;
  dynamics: {
    mon1: number;
    mon2: number;
    mon3: number;
    changePct: number;
  };
}

export interface DistrictRecord {
  id: string;
  name: string;
  schoolsCount: number;
  participatingSchoolsCount: number;
  studentsCount: number;
  totalTestsTaken: number;
  totalScore: number;
  overallScore: number;
  successRate: number;
  minScore: number;
  maxScore: number;
  gradeScores: Record<string, number>;
  subjectScores: Record<string, number>;
  topSchool: { name: string; score: number };
  lowestSchool: { name: string; score: number };
  nmrRank: number;
  dynamics: {
    mon1: number;
    mon2: number;
    mon3: number;
    changePct: number;
  };
}

export interface NmrOverviewStats {
  totalStudents: number;
  totalSchools: number;
  overallAverage: number;
  overallNmrAverage?: number;
  nmrSuccessRate?: number;
  totalTests?: number;
  gradeAverages: Record<string, number>;
  subjectAverages: Record<string, number>;
  topDistrict: { name: string; score: number };
  lowestDistrict: { name: string; score: number };
  topSchool: { name: string; district: string; score: number };
  lowestSchool: { name: string; district: string; score: number };
  minScore?: { score: number; school: string; district: string };
  avgScore?: number;
  maxScore?: { score: number; school: string; district: string };
}
