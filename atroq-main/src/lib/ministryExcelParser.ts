// src/lib/ministryExcelParser.ts
// EDUNEX – 9-cu Sinif Nazirlik Monitorinq Nəticələrinin Excel Parser və Təhlil Mühərriki
// Dəstəklənən formatlar: .xlsx, .xls
// Sütunların avtomatik tanınması, məktəblərin ayrılması, fənlər üzrə bal hesablanması və rəsmi məktəb bazası ilə uzlaşdırma

import * as XLSX from 'xlsx';
import { getAllSchools, SchoolRecordItem } from './nakhchivanData';
import { isMatchingSchool, cleanSchoolTokens } from './regionalAnalytics';

export interface ParsedSubjectScore {
  subject: string;
  score: number | null;
  net?: number | null;
  correct?: number | null;
  incorrect?: number | null;
}

export interface ParsedStudentRecord {
  id?: string;
  student_name: string;
  student_surname: string;
  father_name: string;
  full_name: string;
  utis_code: string;
  fin_code: string;
  grade: string;
  school_id?: string;
  school_name: string;
  official_school_name: string;
  district: string;
  score: number | null;
  total_net: number | null;
  subjects: ParsedSubjectScore[];
  status: 'found' | 'absent' | 'not_found';
  has_warning: boolean;
  warning_message?: string;
  row_number?: number;
}

export interface ParsedSchoolGroup {
  school_id?: string;
  school_name: string;
  official_school_name: string;
  district: string;
  is_official_matched: boolean;
  total_students: number;
  participated_students: number;
  absent_students: number;
  avg_score: number;
  max_score: number;
  min_score: number;
  quality_rate: number; // Balı >= 150 (və ya >= 50%) olanların faizi
  subject_averages: Record<string, { avg_score: number; count: number }>;
  students: ParsedStudentRecord[];
}

export interface ExcelParseResult {
  success: boolean;
  filename: string;
  total_rows: number;
  valid_records_count: number;
  schools_count: number;
  detected_columns: Record<string, string>;
  detected_subjects: string[];
  schools: ParsedSchoolGroup[];
  all_students: ParsedStudentRecord[];
  warnings: string[];
  errors: string[];
}

// -------------------------------------------------------------
// RƏSMİ RAYONLAR, RAYON KODLARI VƏ KƏND TOPONİMLƏRİ BAZASI
// Məktəb adı tək yazılsa belə, kəndə görə dəqiq rayona salınır
// -------------------------------------------------------------
export const NAKHCHIVAN_DISTRICT_NAMES = [
  'Naxçıvan şəhəri',
  'Babək rayonu',
  'Şərur rayonu',
  'Ordubad rayonu',
  'Culfa rayonu',
  'Kəngərli rayonu',
  'Şahbuz rayonu',
  'Sədərək rayonu'
];

export const DISTRICT_CODE_MAP: Record<string, string> = {
  // Rəsmi 4 rəqəmli UTİS rayon/şəhər kodları
  '7001': 'Naxçıvan şəhəri',
  '7002': 'Babək rayonu',
  '7003': 'Şərur rayonu',
  '7004': 'Ordubad rayonu',
  '7005': 'Culfa rayonu',
  '7006': 'Kəngərli rayonu',
  '7007': 'Şahbuz rayonu',
  '7008': 'Sədərək rayonu',
  // İnzibati 2 rəqəmli kodlar
  '01': 'Naxçıvan şəhəri',
  '02': 'Babək rayonu',
  '03': 'Şərur rayonu',
  '04': 'Ordubad rayonu',
  '05': 'Culfa rayonu',
  '06': 'Kəngərli rayonu',
  '07': 'Şahbuz rayonu',
  '08': 'Sədərək rayonu',
  // Hərfi qısaltmalar
  'nx': 'Naxçıvan şəhəri',
  'bbk': 'Babək rayonu',
  'srr': 'Şərur rayonu',
  'ord': 'Ordubad rayonu',
  'clf': 'Culfa rayonu',
  'kng': 'Kəngərli rayonu',
  'shb': 'Şahbuz rayonu',
  'sdr': 'Sədərək rayonu'
};

export const VILLAGE_TO_DISTRICT_MAP: Record<string, string> = {
  // Naxçıvan şəhəri
  "naxcivan seher": "Naxçıvan şəhəri",
  "naxcivan mektebi": "Naxçıvan şəhəri",
  "eliabad": "Naxçıvan şəhəri",
  "qaracuq": "Naxçıvan şəhəri",
  "qaraxanbeyli": "Naxçıvan şəhəri",
  "bulqan": "Naxçıvan şəhəri",
  "tumbul": "Naxçıvan şəhəri",
  "haciniyyet": "Naxçıvan şəhəri",
  "gimnaziya": "Naxçıvan şəhəri",
  "internat": "Naxçıvan şəhəri",
  "qizlar liseyi": "Naxçıvan şəhəri",
  "herbi lisey": "Naxçıvan şəhəri",
  "kimya biologiya": "Naxçıvan şəhəri",
  "qarnizon": "Naxçıvan şəhəri",

  // Babək rayonu
  "babek": "Babək rayonu",
  "araz kend": "Babək rayonu",
  "araz": "Babək rayonu",
  "asagi buzqov": "Babək rayonu",
  "yuxari buzqov": "Babək rayonu",
  "buzqov": "Babək rayonu",
  "cehri": "Babək rayonu",
  "cesmebasar": "Babək rayonu",
  "didivar": "Babək rayonu",
  "germecataq": "Babək rayonu",
  "goynuk": "Babək rayonu",
  "gulsenabad": "Babək rayonu",
  "guznut": "Babək rayonu",
  "hacivar": "Babək rayonu",
  "kultepe": "Babək rayonu",
  "memmedrza dize": "Babək rayonu",
  "mezre": "Babək rayonu",
  "naxisnergiz": "Babək rayonu",
  "necefalidize": "Babək rayonu",
  "necefelidize": "Babək rayonu",
  "nehecir": "Babək rayonu",
  "nehacir": "Babək rayonu",
  "nehrem": "Babək rayonu",
  "nezerabad": "Babək rayonu",
  "payiz": "Babək rayonu",
  "qahab": "Babək rayonu",
  "qaraqala": "Babək rayonu",
  "sekerabad": "Babək rayonu",
  "sirab": "Babək rayonu",
  "sixmahmud": "Babək rayonu",
  "asagi uzunoba": "Babək rayonu",
  "yuxari uzunoba": "Babək rayonu",
  "uzunoba": "Babək rayonu",
  "vayxir": "Babək rayonu",
  "xal xal": "Babək rayonu",
  "xalxal": "Babək rayonu",
  "xelilli": "Babək rayonu",
  "yarimca": "Babək rayonu",
  "zeyneddin": "Babək rayonu",

  // Culfa rayonu
  "culfa": "Culfa rayonu",
  "beneniyar": "Culfa rayonu",
  "boyehmed": "Culfa rayonu",
  "camaldin": "Culfa rayonu",
  "dize kend tam orta mektebi": "Culfa rayonu",
  "dize": "Culfa rayonu",
  "ebrequnus": "Culfa rayonu",
  "elince": "Culfa rayonu",
  "erefse": "Culfa rayonu",
  "erezin": "Culfa rayonu",
  "gal": "Culfa rayonu",
  "goydere": "Culfa rayonu",
  "gulustan": "Culfa rayonu",
  "kirna": "Culfa rayonu",
  "leketag": "Culfa rayonu",
  "milax": "Culfa rayonu",
  "qazanci": "Culfa rayonu",
  "qizilca": "Culfa rayonu",
  "saltaq": "Culfa rayonu",
  "surud": "Culfa rayonu",
  "teyvaz": "Culfa rayonu",
  "xanegah": "Culfa rayonu",
  "xaneqah": "Culfa rayonu",
  "xanagah": "Culfa rayonu",
  "xoskesin": "Culfa rayonu",
  "yayci": "Culfa rayonu",

  // Kəngərli rayonu
  "kengerli": "Kəngərli rayonu",
  "boyukduz": "Kəngərli rayonu",
  "calxanqala": "Kəngərli rayonu",
  "qabilli": "Kəngərli rayonu",
  "qarabaglar": "Kəngərli rayonu",
  "qivraq": "Kəngərli rayonu",
  "sahtaxti": "Kəngərli rayonu",
  "xincab": "Kəngərli rayonu",
  "xok": "Kəngərli rayonu",
  "yeni kerki": "Kəngərli rayonu",
  "yurdcu": "Kəngərli rayonu",

  // Ordubad rayonu
  "ordubad": "Ordubad rayonu",
  "anabad": "Ordubad rayonu",
  "anagut": "Ordubad rayonu",
  "anaqut": "Ordubad rayonu",
  "asagi eylis": "Ordubad rayonu",
  "yuxari eylis": "Ordubad rayonu",
  "eylis": "Ordubad rayonu",
  "aza": "Ordubad rayonu",
  "azadkend": "Ordubad rayonu",
  "bas dize": "Ordubad rayonu",
  "behrud": "Ordubad rayonu",
  "bilev": "Ordubad rayonu",
  "bist": "Ordubad rayonu",
  "cenneb": "Ordubad rayonu",
  "deste": "Ordubad rayonu",
  "dirnis": "Ordubad rayonu",
  "duylun": "Ordubad rayonu",
  "elehi": "Ordubad rayonu",
  "asagi endemic": "Ordubad rayonu",
  "yuxari endemic": "Ordubad rayonu",
  "endemic": "Ordubad rayonu",
  "genze": "Ordubad rayonu",
  "gilancay": "Ordubad rayonu",
  "keleki": "Ordubad rayonu",
  "kilit": "Ordubad rayonu",
  "kotam": "Ordubad rayonu",
  "nesirvaz": "Ordubad rayonu",
  "nurgut": "Ordubad rayonu",
  "nusnus": "Ordubad rayonu",
  "paraga": "Ordubad rayonu",
  "paraqa": "Ordubad rayonu",
  "paragas": "Ordubad rayonu",
  "pezmeri": "Ordubad rayonu",
  "pazmari": "Ordubad rayonu",
  "sabirkend": "Ordubad rayonu",
  "tivi": "Ordubad rayonu",
  "unus": "Ordubad rayonu",
  "ustupu": "Ordubad rayonu",
  "velever": "Ordubad rayonu",
  "venend": "Ordubad rayonu",
  "xanaga": "Ordubad rayonu",
  "xanaqa": "Ordubad rayonu",
  "xurs": "Ordubad rayonu",

  // Sədərək rayonu
  "sederek": "Sədərək rayonu",
  "demirci": "Sədərək rayonu",
  "heyderabad": "Sədərək rayonu",
  "heyder eliyev": "Sədərək rayonu",
  "qaraagac": "Sədərək rayonu",

  // Şahbuz rayonu
  "sahbuz": "Şahbuz rayonu",
  "agbulaq": "Şahbuz rayonu",
  "asagi qislaq": "Şahbuz rayonu",
  "yuxari qislaq": "Şahbuz rayonu",
  "guney qislaq": "Şahbuz rayonu",
  "qizil qislaq": "Şahbuz rayonu",
  "ayrinc": "Şahbuz rayonu",
  "badamli": "Şahbuz rayonu",
  "bicenek": "Şahbuz rayonu",
  "daylaqli": "Şahbuz rayonu",
  "gomur": "Şahbuz rayonu",
  "kecili": "Şahbuz rayonu",
  "kolani": "Şahbuz rayonu",
  "kuku": "Şahbuz rayonu",
  "kulus": "Şahbuz rayonu",
  "mahmudoba": "Şahbuz rayonu",
  "merelik": "Şahbuz rayonu",
  "nursu": "Şahbuz rayonu",
  "sada": "Şahbuz rayonu",
  "sahbuzkend": "Şahbuz rayonu",
  "selesuz": "Şahbuz rayonu",
  "turkes": "Şahbuz rayonu",

  // Şərur rayonu
  "serur": "Şərur rayonu",
  "serur turk liseyi": "Şərur rayonu",
  "alisar": "Şərur rayonu",
  "araliq": "Şərur rayonu",
  "arbatan": "Şərur rayonu",
  "arpacay": "Şərur rayonu",
  "asagi dasarx": "Şərur rayonu",
  "yuxari dasarx": "Şərur rayonu",
  "dasarx": "Şərur rayonu",
  "asagi yayci": "Şərur rayonu",
  "yuxari yayci": "Şərur rayonu",
  "axamed": "Şərur rayonu",
  "axura": "Şərur rayonu",
  "celilkend": "Şərur rayonu",
  "cemenli": "Şərur rayonu",
  "cercibogan": "Şərur rayonu",
  "comaxtur": "Şərur rayonu",
  "danyeri": "Şərur rayonu",
  "derekend": "Şərur rayonu",
  "dervisler": "Şərur rayonu",
  "diyadin": "Şərur rayonu",
  "dize kend tam orta mekteb": "Şərur rayonu",
  "dudenge": "Şərur rayonu",
  "elekli": "Şərur rayonu",
  "erebyengice": "Şərur rayonu",
  "gumuslu": "Şərur rayonu",
  "havus": "Şərur rayonu",
  "yeni havus": "Şərur rayonu",
  "hemzeli": "Şərur rayonu",
  "ibadulla": "Şərur rayonu",
  "kosacan": "Şərur rayonu",
  "kurculu": "Şərur rayonu",
  "kurdend": "Şərur rayonu",
  "kurkend": "Şərur rayonu",
  "mahmudkend": "Şərur rayonu",
  "maxta": "Şərur rayonu",
  "muganciq": "Şərur rayonu",
  "muganli": "Şərur rayonu",
  "oglanqala": "Şərur rayonu",
  "oguzkend": "Şərur rayonu",
  "pusyan": "Şərur rayonu",
  "qaraburc": "Şərur rayonu",
  "qarahesenli": "Şərur rayonu",
  "qaraxanli": "Şərur rayonu",
  "qarxun": "Şərur rayonu",
  "qorculu": "Şərur rayonu",
  "sahbulaq": "Şərur rayonu",
  "sarxanli": "Şərur rayonu",
  "serxanli": "Şərur rayonu",
  "sehriyar": "Şərur rayonu",
  "siyaqut": "Şərur rayonu",
  "tenenem": "Şərur rayonu",
  "tumasli": "Şərur rayonu",
  "vermeziyar": "Şərur rayonu",
  "xanliqlar": "Şərur rayonu",
  "xelec": "Şərur rayonu",
  "yengice": "Şərur rayonu",
  "zeyve": "Şərur rayonu"
};

/**
 * Mətndən, kənd toponimindən və ya UTİS kodundan rayonu dərindən analiz edib müəyyən edir
 */
export function inferDistrictFromText(cellValue?: string, utisCode?: string): string | null {
  if (!cellValue && !utisCode) return null;

  const raw = String(cellValue || '').trim();
  const norm = normalizeHeaderStr(raw);

  // 1. Birbaşa Rayon adı yoxlanışı
  for (const d of NAKHCHIVAN_DISTRICT_NAMES) {
    const dNorm = normalizeHeaderStr(d).replace(' rayonu', '').replace(' seheri', '');
    if (norm.includes(dNorm)) {
      return d;
    }
  }

  // 2. Rayon kodu yoxlanışı (7001..7008, 1..8, 01..08, ORD, SRR, BBK...)
  if (DISTRICT_CODE_MAP[norm]) {
    return DISTRICT_CODE_MAP[norm];
  }

  // 3. UTİS prefiksi yoxlanışı (7001... ilə 7008...)
  const utisStr = String(utisCode || '').trim();
  if (utisStr.length >= 4) {
    const prefix4 = utisStr.substring(0, 4);
    if (DISTRICT_CODE_MAP[prefix4]) {
      return DISTRICT_CODE_MAP[prefix4];
    }
  }

  // 4. Kənd toponimi yoxlanışı (Ən uzun toponimdən başlayaraq dəqiq uyğunlaşdırır)
  const keys = Object.keys(VILLAGE_TO_DISTRICT_MAP).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (norm.includes(k)) {
      return VILLAGE_TO_DISTRICT_MAP[k];
    }
  }

  return null;
}

/**
 * Normalizes text for case and diacritics insensitive comparison
 */
function normalizeHeaderStr(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .trim()
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/\u0130/g, 'i')
    .replace(/\u0131/g, 'i')
    .toLowerCase()
    .replace(/\u0307/g, '')
    .replace(/ı/g, 'i')
    .replace(/ə/g, 'e')
    .replace(/ç/g, 'c')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Safely parses numeric score from various string formats (e.g. "185,5", "210.0", "i/e", "-")
 */
export function parseScoreValue(val: any): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') {
    return isNaN(val) ? null : val;
  }
  const str = String(val).trim();
  if (!str || str === '-' || str.toLowerCase() === 'i/e' || str.toLowerCase().includes('istirak')) {
    return null;
  }
  const clean = str.replace(',', '.').replace(/[^0-9.]/g, '');
  const num = parseFloat(clean);
  return isNaN(num) ? null : Math.min(300, Math.max(0, Math.round(num * 100) / 100));
}

/**
 * Dynamic Header Detection: Scans the first 15 rows of the sheet and picks the row with highest keyword count.
 */
function findHeaderRow(rows: any[][]): { headerIndex: number; headers: string[] } {
  const keywords = [
    'mekteb', 'sagird', 'ad', 'soyad', 'ata', 'utis', 'utus', 'fin',
    'bal', 'riyaziyyat', 'dil', 'ingilis', 'xarici', 'ana',
    'sinif', 'rayon', 'seher', 'net', 'duz', 'sehv', 'yekun', 'umumi', 'cemi',
    'erazi', 'bolge', 'sektor', 'qurum', 'rts', 'kod'
  ];

  let bestIndex = 0;
  let maxScore = -1;

  const limit = Math.min(rows.length, 15);
  for (let i = 0; i < limit; i++) {
    const row = rows[i];
    if (!Array.isArray(row)) continue;

    let score = 0;
    for (const cell of row) {
      const norm = normalizeHeaderStr(cell);
      if (!norm) continue;
      for (const kw of keywords) {
        if (norm.includes(kw)) {
          score += 2;
        }
      }
    }

    if (score > maxScore) {
      maxScore = score;
      bestIndex = i;
    }
  }

  const rawHeaders = (rows[bestIndex] || []).map((h) => String(h || '').trim());
  return { headerIndex: bestIndex, headers: rawHeaders };
}

/**
 * Map header names to structured column indices.
 * Əgər başlıqda rayon adı yoxdursa, məktəb sütunundan əvvəlki sütunları və sətir dəyərlərini avtomatik yoxlayır.
 */
function mapColumns(headers: string[], sampleRows: any[][] = []): {
  colMap: Record<string, number>;
  subjectCols: Array<{
    name: string;
    scoreCol: number;
    netCol?: number;
    correctCol?: number;
    incorrectCol?: number;
  }>;
} {
  const colMap: Record<string, number> = {};
  const normHeaders = headers.map(normalizeHeaderStr);

  headers.forEach((_, idx) => {
    const norm = normHeaders[idx];
    if (!norm) return;

    // School
    if (colMap.school === undefined && (
      norm.includes('mekteb') || norm.includes('muessise') || norm.includes('tahsil ocaqi') ||
      norm.includes('mektebler') || norm.includes('tedris ocaqi') ||
      (norm === 'ad' && normHeaders.some(h => h.includes('sagird')))
    )) {
      colMap.school = idx;
    }
    // District (Rayon / Şəhər / R-n / R/Ş / Bölgə / Ərazi / Qurum / Sektor)
    if (colMap.district === undefined && (
      norm.includes('rayon') || norm.includes('seher') || norm.includes('region') ||
      norm === 'r s' || norm === 's r' || norm === 'r n' || norm === 'rs' || norm === 'sr' ||
      norm.includes('erazi') || norm.includes('bolge') || norm.includes('sektor') ||
      norm.includes('qurum') || norm.includes('rts') || norm.includes('idare') ||
      norm.includes('inzibati')
    )) {
      colMap.district = idx;
    }
    // UTIS / UTUS code
    if (colMap.utis === undefined && !norm.includes('fin') && !norm.includes('pin') && (
      norm.includes('utis') || norm.includes('utus') || norm.includes('is nom') || norm.includes('is no') ||
      norm.includes('sagird kod') || norm.includes('sagirdin kod') || norm.includes('identifikasiya') ||
      norm.includes('qeydiyyat') || norm === 'kod' || norm.endsWith(' kodu') || norm.endsWith(' kod')
    )) {
      colMap.utis = idx;
    }
    // FIN code
    if (colMap.fin === undefined && (
      norm.includes('fin') || norm.includes('finkod') || norm.includes('pin') ||
      norm.includes('sexsiyyet') || norm === 's v' || norm === 'sv'
    )) {
      colMap.fin = idx;
    }
    // Grade / Class
    if (colMap.grade === undefined && (norm.includes('sinif') || norm.includes('qrup') || norm.includes('grade'))) {
      colMap.grade = idx;
    }
    // Student Full Name / SAA
    if (colMap.fullName === undefined && (
      norm.includes('saa') || norm.includes('s a a') || norm.includes('ad soyad') || norm.includes('soyad ad') ||
      norm.includes('tam ad') || norm.includes('sagird') || norm.includes('telebe') || norm.includes('istirakci') ||
      norm.includes('namized')
    )) {
      colMap.fullName = idx;
    }
    // Separate Last Name
    if (colMap.lastName === undefined && (norm === 'soyad' || norm === 'soyadi')) {
      colMap.lastName = idx;
    }
    // Separate First Name
    if (colMap.firstName === undefined && (norm === 'ad' || norm === 'adi')) {
      colMap.firstName = idx;
    }
    // Separate Father Name
    if (colMap.fatherName === undefined && (norm.includes('ata') || norm.includes('atasi'))) {
      colMap.fatherName = idx;
    }
    // Total / Yekun Score
    if (colMap.totalScore === undefined && (
      norm.includes('yekun bal') || norm.includes('umumi bal') || norm.includes('cemi bal') ||
      norm.includes('toplam bal') || norm.includes('total score') || norm === 'bal'
    )) {
      colMap.totalScore = idx;
    }
    // Total Net
    if (colMap.totalNet === undefined && (
      norm.includes('yekun net') || norm.includes('umumi net') || norm.includes('cemi net') || norm.includes('toplam net')
    )) {
      colMap.totalNet = idx;
    }
  });

  // Data-driven fallback: detect UTIS (6-9 digit numbers) & FIN (7-char alphanumeric with letter+digit)
  if ((colMap.utis === undefined || colMap.fin === undefined) && sampleRows.length > 0) {
    const checkRows = sampleRows.slice(0, 25);
    if (colMap.utis === undefined) {
      let bestUtisCol = -1;
      let bestUtisHits = 0;
      headers.forEach((_, cIdx) => {
        if (cIdx === colMap.school || cIdx === colMap.fullName || cIdx === colMap.totalScore || cIdx === colMap.grade) return;
        let hits = 0;
        for (const row of checkRows) {
          const v = String(row?.[cIdx] ?? '').trim();
          if (/^\d{6,9}$/.test(v)) hits++;
        }
        if (hits > bestUtisHits) {
          bestUtisHits = hits;
          bestUtisCol = cIdx;
        }
      });
      if (bestUtisCol !== -1 && bestUtisHits >= 2) {
        colMap.utis = bestUtisCol;
      }
    }
    if (colMap.fin === undefined) {
      let bestFinCol = -1;
      let bestFinHits = 0;
      headers.forEach((_, cIdx) => {
        if (cIdx === colMap.utis || cIdx === colMap.school || cIdx === colMap.fullName) return;
        let hits = 0;
        for (const row of checkRows) {
          const v = String(row?.[cIdx] ?? '').trim().toUpperCase();
          if (/^(?=.*[A-Z])(?=.*\d)[A-Z0-9]{7}$/.test(v)) hits++;
        }
        if (hits > bestFinHits) {
          bestFinHits = hits;
          bestFinCol = cIdx;
        }
      });
      if (bestFinCol !== -1 && bestFinHits >= 2) {
        colMap.fin = bestFinCol;
      }
    }
  }

  // Əgər Rayon sütunu başlıqdan tapılmayıbsa, məktəb sütunundan əvvəlki sütunu (schoolCol - 1) və ya sətirləri yoxlayırıq
  if (colMap.district === undefined && sampleRows.length > 0) {
    // 1-ci Prioritet: Məktəbdən dərhal əvvəlki sütun
    if (colMap.school !== undefined && colMap.school > 0) {
      let prevColHits = 0;
      for (let r = 0; r < Math.min(sampleRows.length, 25); r++) {
        const val = sampleRows[r]?.[colMap.school - 1];
        if (inferDistrictFromText(String(val || ''))) {
          prevColHits++;
        }
      }
      if (prevColHits > 0) {
        colMap.district = colMap.school - 1;
      }
    }

    // 2-ci Prioritet: İstənilən digər sütunda rayon adlarının/kodlarının ardıcıl olması
    if (colMap.district === undefined) {
      let bestCol = -1;
      let maxHits = 0;
      headers.forEach((_, cIdx) => {
        if (cIdx === colMap.school || cIdx === colMap.fullName) return;
        let hits = 0;
        for (let r = 0; r < Math.min(sampleRows.length, 25); r++) {
          const val = sampleRows[r]?.[cIdx];
          if (inferDistrictFromText(String(val || ''))) {
            hits++;
          }
        }
        if (hits > maxHits) {
          maxHits = hits;
          bestCol = cIdx;
        }
      });
      if (bestCol !== -1 && maxHits >= 1) {
        colMap.district = bestCol;
      }
    }
  }

  // Identify Subjects (Azərbaycan dili, Riyaziyyat, Xarici dil və s.)
  const subjectConfigs = [
    {
      name: 'Azərbaycan dili',
      keywords: ['azerbaycan dili', 'ana dili', 'tedris dili', 'az dili', 'azdili']
    },
    {
      name: 'Riyaziyyat',
      keywords: ['riyaziyyat', 'riyaz', 'math']
    },
    {
      name: 'Xarici dil',
      keywords: ['xarici dil', 'ingilis dili', 'rus dili', 'fransiz dili', 'ingilis']
    },
    {
      name: 'Təbiət',
      keywords: ['tebiet', 'heyat bilgisi']
    },
    {
      name: 'Tarix',
      keywords: ['tarix', 'zefer tarixi']
    }
  ];

  const subjectCols: Array<{
    name: string;
    scoreCol: number;
    netCol?: number;
    correctCol?: number;
    incorrectCol?: number;
  }> = [];

  for (const cfg of subjectConfigs) {
    let scoreCol = -1;
    let netCol = -1;
    let correctCol = -1;
    let incorrectCol = -1;

    headers.forEach((_, idx) => {
      const norm = normHeaders[idx];
      if (!norm) return;

      const matchesSubject = cfg.keywords.some((kw) => norm.includes(kw));
      if (!matchesSubject) return;

      if (norm.includes('bal') || norm.includes('xal')) {
        scoreCol = idx;
      } else if (norm.includes('net') || norm.includes('xalis')) {
        netCol = idx;
      } else if (norm.includes('duz') || norm.includes('dogru')) {
        correctCol = idx;
      } else if (norm.includes('sehv') || norm.includes('yanlis')) {
        incorrectCol = idx;
      } else if (scoreCol === -1) {
        // If simply the subject name (e.g. "Riyaziyyat") without qualifying "bal" or "net"
        scoreCol = idx;
      }
    });

    if (scoreCol !== -1) {
      subjectCols.push({
        name: cfg.name,
        scoreCol,
        netCol: netCol !== -1 ? netCol : undefined,
        correctCol: correctCol !== -1 ? correctCol : undefined,
        incorrectCol: incorrectCol !== -1 ? incorrectCol : undefined
      });
    }
  }

  return { colMap, subjectCols };
}

/**
 * Split combined SAA into components (First name, Last name, Father name)
 */
function splitStudentName(fullNameStr: string): { first: string; last: string; father: string } {
  const parts = fullNameStr.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: '', last: '', father: '' };
  if (parts.length === 1) return { first: parts[0], last: '', father: '' };
  if (parts.length === 2) return { last: parts[0], first: parts[1], father: '' };

  // 3 or more parts: Usually "Soyad Ad Ata" or "Ad Soyad Ata"
  return {
    last: parts[0],
    first: parts[1],
    father: parts.slice(2).join(' ')
  };
}

/**
 * Smartly detect and normalize grade/class from cell value or entire row
 * Ensures 9-cu sinif -> 'IX sinif' and 11-ci sinif -> 'XI sinif'
 */
export function detectAndNormalizeGrade(rawGrade: any, rowCells: any[] = []): string {
  const check = (val: any): string | null => {
    if (val === null || val === undefined) return null;
    const s = String(val).trim().toLowerCase();
    if (!s) return null;

    // 11-ci sinif / XI sinif patterns
    if (
      s === '11' || s === 'xi' || s === '11-ci' || s === '11ci' || s === '11 ci' ||
      s.startsWith('11-') || s.startsWith('11ci') || s.startsWith('11 ci') ||
      /^11[a-zа-я]/i.test(s) || /xi[\s\-_]/i.test(s) || s.includes('11-ci sinif') || s.includes('11 sinif') || s.includes('xi sinif')
    ) {
      return 'XI sinif';
    }

    // 9-cu sinif / IX sinif patterns
    if (
      s === '9' || s === 'ix' || s === '9-cu' || s === '9cu' || s === '9 cu' ||
      s.startsWith('9-') || s.startsWith('9cu') || s.startsWith('9 cu') ||
      /^9[a-zа-я]/i.test(s) || /ix[\s\-_]/i.test(s) || s.includes('9-cu sinif') || s.includes('9 sinif') || s.includes('ix sinif')
    ) {
      return 'IX sinif';
    }

    // Other specific grades if present
    if (s.includes('11')) return 'XI sinif';
    if (s.includes('9')) return 'IX sinif';
    if (s === '10' || s === 'x' || s.includes('10-cu') || s.includes('10 sinif')) return 'X sinif';
    if (s === '8' || s === 'viii' || s.includes('8-ci') || s.includes('8 sinif')) return 'VIII sinif';
    if (s === '4' || s === 'iv' || s.includes('4-cü') || s.includes('4 sinif')) return 'IV sinif';

    return null;
  };

  // 1. Direct cell check
  if (rawGrade !== undefined && rawGrade !== null && String(rawGrade).trim() !== '') {
    const direct = check(rawGrade);
    if (direct) return direct;
  }

  // 2. Scan row cells if grade was not directly recognized
  for (const cell of rowCells) {
    if (cell === null || cell === undefined) continue;
    const cStr = String(cell).trim();
    if (cStr.length > 25) continue; // skip long sentences or descriptions
    const found = check(cStr);
    if (found) return found;
  }

  return rawGrade ? String(rawGrade).trim() : 'IX sinif';
}

/**
 * Main Excel Parser for monitoring results (supports both 9th and 11th grade)
 */
export function parseMinistryExcelBuffer(
  data: ArrayBuffer | Uint8Array,
  filename: string = 'monitorinq_9cu_sinif.xlsx',
  options?: { defaultDistrict?: string; defaultSchool?: string }
): ExcelParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(data, { type: 'array', cellDates: true });
  } catch (err: any) {
    return {
      success: false,
      filename,
      total_rows: 0,
      valid_records_count: 0,
      schools_count: 0,
      detected_columns: {},
      detected_subjects: [],
      schools: [],
      all_students: [],
      warnings: [],
      errors: ['Excel faylı oxuna bilmədi: ' + (err.message || 'Format xətası')]
    };
  }

  // Use the first non-empty sheet
  let activeSheet: XLSX.WorkSheet | null = null;
  let activeSheetName = '';

  for (const name of workbook.SheetNames) {
    const s = workbook.Sheets[name];
    if (s && s['!ref']) {
      activeSheet = s;
      activeSheetName = name;
      break;
    }
  }

  if (!activeSheet) {
    return {
      success: false,
      filename,
      total_rows: 0,
      valid_records_count: 0,
      schools_count: 0,
      detected_columns: {},
      detected_subjects: [],
      schools: [],
      all_students: [],
      warnings: [],
      errors: ['Excel faylında heç bir məlumat vərəqi tapılmadı']
    };
  }

  // Convert sheet to 2D array of rows
  const rawRows: any[][] = XLSX.utils.sheet_to_json(activeSheet, {
    header: 1,
    defval: '',
    blankrows: false
  });

  if (rawRows.length < 2) {
    return {
      success: false,
      filename,
      total_rows: rawRows.length,
      valid_records_count: 0,
      schools_count: 0,
      detected_columns: {},
      detected_subjects: [],
      schools: [],
      all_students: [],
      warnings: [],
      errors: ['Excel faylında kifayət qədər sətir yoxdur']
    };
  }

  // 1. Detect Header Row
  const { headerIndex, headers } = findHeaderRow(rawRows);
  const dataRows = rawRows.slice(headerIndex + 1);
  const { colMap, subjectCols } = mapColumns(headers, dataRows);

  const detectedColsDesc: Record<string, string> = {};
  if (colMap.school !== undefined) detectedColsDesc['Məktəb'] = headers[colMap.school];
  if (colMap.district !== undefined) detectedColsDesc['Rayon'] = headers[colMap.district];
  if (colMap.utis !== undefined) detectedColsDesc['UTİS'] = headers[colMap.utis];
  if (colMap.fullName !== undefined) detectedColsDesc['SAA'] = headers[colMap.fullName];
  if (colMap.totalScore !== undefined) detectedColsDesc['Yekun Bal'] = headers[colMap.totalScore];

  const detectedSubjectNames = subjectCols.map((s) => s.name);

  // If school column is not detected, issue warning or attempt row inference
  if (colMap.school === undefined) {
    warnings.push('Məktəb adı sütunu birbaşa tapılmadı. Məlumatlar cari məktəb qeydiyyatı ilə uzlaşdırılacaq.');
  }

  // Load registered official schools for matching
  const registeredSchools: SchoolRecordItem[] = getAllSchools();

  const allStudents: ParsedStudentRecord[] = [];
  const schoolGroupsMap = new Map<string, ParsedStudentRecord[]>();

  // 2. Parse Data Rows
  let emptyRowCount = 0;
  let lastSeenDistrict = '';
  let lastSeenSchool = '';

  for (let rIdx = 0; rIdx < dataRows.length; rIdx++) {
    const row = dataRows[rIdx];
    if (!row || row.length === 0 || row.every((c) => c === '' || c === null || c === undefined)) {
      emptyRowCount++;
      continue;
    }

    const rowNum = headerIndex + 2 + rIdx;

    // School Name
    let rawSchool = colMap.school !== undefined ? String(row[colMap.school] || '').trim() : '';
    if (rawSchool) {
      lastSeenSchool = rawSchool;
    } else if (lastSeenSchool) {
      rawSchool = lastSeenSchool;
    }
    // UTIS Code
    const utisCode = colMap.utis !== undefined ? String(row[colMap.utis] || '').trim() : '';
    // FIN Code
    const finCode = colMap.fin !== undefined ? String(row[colMap.fin] || '').trim() : '';
    // Grade / Class (avtomatik 9-cu və ya 11-ci sinif aşkarlanması)
    const rawGradeValue = colMap.grade !== undefined ? row[colMap.grade] : undefined;
    const grade = detectAndNormalizeGrade(rawGradeValue, row);

    // -----------------------------------------------------------------
    // DƏQİQ RAYON VƏ KƏND TƏHLİLİ (İSTİFADƏÇİNİN XÜSUSİ TƏLƏBİ):
    // 1. Rayon birbaşa həmin sütundan oxunur
    // 2. Əgər yoxdursa, məktəb sütunundan dərhal əvvəlki sütun yoxlanılır
    // 3. Əgər yoxdursa, sətirdəki istənilən xanada rayon kodu və ya adı yoxlanılır
    // 4. Kənd toponimi təhlili: "Düdəngə" -> Şərur, "Yaycı" -> Culfa, "Vənənd" -> Ordubad və s.
    // 5. Birləşdirilmiş (merged) xanalardan miras alma (lastSeenDistrict)
    // -----------------------------------------------------------------
    let rawDistrict = colMap.district !== undefined ? String(row[colMap.district] || '').trim() : '';

    // 2. Məktəb sütunundan dərhal əvvəlki sütunda rayon adı/kodu
    if (!rawDistrict && colMap.school !== undefined && colMap.school > 0) {
      const prevCell = String(row[colMap.school - 1] || '').trim();
      const inferred = inferDistrictFromText(prevCell);
      if (inferred) {
        rawDistrict = inferred;
      }
    }

    // 3. Sətirdəki digər xanaları skan edirik (yalnız mətn xanaları, sıra nömrəsi və ballar istisna olmaqla)
    if (!rawDistrict) {
      for (let c = 0; c < row.length; c++) {
        if (c === colMap.school || c === colMap.fullName || c === colMap.totalScore || c === colMap.grade) continue;
        const cellVal = String(row[c] || '').trim();
        // Sıra nömrəsi və ya kiçik rəqəmli xanaları ötürürük
        if (/^\d{1,2}$/.test(cellVal)) continue;
        const inferred = inferDistrictFromText(cellVal);
        if (inferred) {
          rawDistrict = inferred;
          break;
        }
      }
    }

    // 4. Kənd adına görə rayonun avtomatik analizi və təyini
    const inferredFromVillage = inferDistrictFromText(rawSchool || filename, utisCode);
    if (!rawDistrict && inferredFromVillage) {
      rawDistrict = inferredFromVillage;
    }

    // 5. UTİS prefiksindən analiz (7001... ilə 7008...)
    if (!rawDistrict && utisCode) {
      const inferredFromUtis = inferDistrictFromText('', utisCode);
      if (inferredFromUtis) {
        rawDistrict = inferredFromUtis;
      }
    }

    // 6. Birləşmiş xanalar üçün yaddaşdan bərpa və ya seçilmiş standart rayon
    if (rawDistrict) {
      const standardized = inferDistrictFromText(rawDistrict) || (options?.defaultDistrict || rawDistrict);
      rawDistrict = standardized;
      lastSeenDistrict = standardized;
    } else if (options?.defaultDistrict) {
      rawDistrict = options.defaultDistrict;
    } else if (lastSeenDistrict) {
      rawDistrict = lastSeenDistrict;
    }

    // Əgər məktəb xanası boşdursa: əvvəlcə istifadəçinin seçdiyi məktəb, yoxsa fayl adından axtarış
    const hasExplicitSchool = Boolean(rawSchool);
    if (!rawSchool && options?.defaultSchool) {
      rawSchool = options.defaultSchool;
    }

    // 7. Rəsmi məktəb reyestri ilə dəqiq uzlaşdırma
    let matchedOfficial: SchoolRecordItem | undefined;
    if (rawSchool) {
      matchedOfficial = rawDistrict
        ? registeredSchools.find((rs) => rs.district === rawDistrict && isMatchingSchool(rs.name, rawSchool))
        : undefined;
      if (!matchedOfficial) {
        matchedOfficial = registeredSchools.find((rs) => isMatchingSchool(rs.name, rawSchool));
      }
    } else if (!hasExplicitSchool && filename) {
      const cleanFname = filename.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      matchedOfficial = registeredSchools.find((rs) =>
        (!rawDistrict || rs.district === rawDistrict) && isMatchingSchool(rs.name, cleanFname)
      );
    }

    const officialSchoolName = options?.defaultSchool
      ? options.defaultSchool
      : (matchedOfficial ? matchedOfficial.name : (rawSchool || 'Məktəb seçilməyib'));
    const finalDistrict = options?.defaultDistrict || rawDistrict || (matchedOfficial ? matchedOfficial.district : (inferredFromVillage || 'Naxçıvan şəhəri'));

    // Student Names
    let firstName = '';
    let lastName = '';
    let fatherName = '';

    if (colMap.fullName !== undefined && row[colMap.fullName]) {
      const split = splitStudentName(String(row[colMap.fullName]));
      firstName = split.first;
      lastName = split.last;
      fatherName = split.father;
    } else {
      if (colMap.firstName !== undefined) firstName = String(row[colMap.firstName] || '').trim();
      if (colMap.lastName !== undefined) lastName = String(row[colMap.lastName] || '').trim();
      if (colMap.fatherName !== undefined) fatherName = String(row[colMap.fatherName] || '').trim();
    }

    const fullName = [lastName, firstName, fatherName].filter(Boolean).join(' ') || 'Adsız Şagird';

    // Parse Subject Scores
    const subjects: ParsedSubjectScore[] = [];
    let calculatedSum = 0;
    let hasValidSubjectScore = false;

    for (const sc of subjectCols) {
      const subScore = parseScoreValue(row[sc.scoreCol]);
      const subNet = sc.netCol !== undefined ? parseScoreValue(row[sc.netCol]) : null;
      const subCorrect = sc.correctCol !== undefined ? parseScoreValue(row[sc.correctCol]) : null;
      const subIncorrect = sc.incorrectCol !== undefined ? parseScoreValue(row[sc.incorrectCol]) : null;

      subjects.push({
        subject: sc.name,
        score: subScore,
        net: subNet,
        correct: subCorrect,
        incorrect: subIncorrect
      });

      if (subScore !== null) {
        calculatedSum += subScore;
        hasValidSubjectScore = true;
      }
    }

    // Total Score
    let totalScore = colMap.totalScore !== undefined ? parseScoreValue(row[colMap.totalScore]) : null;
    const totalNet = colMap.totalNet !== undefined ? parseScoreValue(row[colMap.totalNet]) : null;

    // If total score wasn't explicitly provided, calculate sum of subjects
    if (totalScore === null && hasValidSubjectScore) {
      totalScore = Math.round(calculatedSum * 100) / 100;
    }

    // Default fallback school if row was blank
    if (!rawSchool) {
      rawSchool = 'Naxçıvan Məktəbi';
    }

    // Warning Flags
    let hasWarning = false;
    const warningParts: string[] = [];

    if (!utisCode) {
      hasWarning = true;
      warningParts.push('UTİS kodu qeyd edilməyib');
    }
    if (totalScore === null) {
      hasWarning = true;
      warningParts.push('Bal göstərilməyib (iştirak etməyib və ya boşdur)');
    } else if (totalScore > 300) {
      hasWarning = true;
      warningParts.push(`Bal 300-dən böyükdür (${totalScore})`);
    }

    const studentRecord: ParsedStudentRecord = {
      student_name: firstName,
      student_surname: lastName,
      father_name: fatherName,
      full_name: fullName,
      utis_code: utisCode,
      fin_code: finCode,
      grade: grade || 'IX sinif',
      school_id: matchedOfficial ? matchedOfficial.id : undefined,
      school_name: officialSchoolName || rawSchool,
      official_school_name: officialSchoolName || rawSchool,
      district: finalDistrict,
      score: totalScore,
      total_net: totalNet,
      subjects,
      status: totalScore !== null ? 'found' : 'absent',
      has_warning: hasWarning,
      warning_message: warningParts.length > 0 ? warningParts.join('; ') : undefined,
      row_number: rowNum
    };

    allStudents.push(studentRecord);

    // Group by official school name
    const groupKey = officialSchoolName;
    if (!schoolGroupsMap.has(groupKey)) {
      schoolGroupsMap.set(groupKey, []);
    }
    schoolGroupsMap.get(groupKey)!.push(studentRecord);
  }

  // 3. Compute Per-School Aggregated Metrics
  const schoolGroups: ParsedSchoolGroup[] = [];

  for (const [schName, stList] of schoolGroupsMap.entries()) {
    const totalCount = stList.length;
    const participated = stList.filter((s) => s.score !== null);
    const participatedCount = participated.length;
    const absentCount = totalCount - participatedCount;

    let avgScore = 0;
    let maxScore = 0;
    let minScore = 300;
    let highQualityCount = 0; // >= 150 points

    if (participatedCount > 0) {
      const sum = participated.reduce((acc, s) => acc + (s.score || 0), 0);
      avgScore = Math.round((sum / participatedCount) * 10) / 10;
      maxScore = Math.max(...participated.map((s) => s.score || 0));
      minScore = Math.min(...participated.map((s) => s.score || 0));
      highQualityCount = participated.filter((s) => (s.score || 0) >= 150).length;
    } else {
      minScore = 0;
    }

    const qualityRate = participatedCount > 0 ? Math.round((highQualityCount / participatedCount) * 1000) / 10 : 0;

    // Subject averages for this school
    const subAvgs: Record<string, { avg_score: number; count: number }> = {};
    for (const subName of detectedSubjectNames) {
      const validSubScores = stList
        .map((s) => s.subjects.find((sub) => sub.subject === subName)?.score)
        .filter((sc): sc is number => typeof sc === 'number' && !isNaN(sc));

      if (validSubScores.length > 0) {
        const subSum = validSubScores.reduce((a, b) => a + b, 0);
        subAvgs[subName] = {
          avg_score: Math.round((subSum / validSubScores.length) * 10) / 10,
          count: validSubScores.length
        };
      }
    }

    const sample = stList[0];
    const isMatched = registeredSchools.some((rs) => isMatchingSchool(rs.name, schName));

    schoolGroups.push({
      school_id: sample.school_id || registeredSchools.find((rs) => isMatchingSchool(rs.name, schName))?.id,
      school_name: sample.school_name,
      official_school_name: schName,
      district: sample.district,
      is_official_matched: isMatched,
      total_students: totalCount,
      participated_students: participatedCount,
      absent_students: absentCount,
      avg_score: avgScore,
      max_score: maxScore,
      min_score: minScore,
      quality_rate: qualityRate,
      subject_averages: subAvgs,
      students: stList
    });
  }

  // Sort schools by highest average score (Exam Ranking Order)
  schoolGroups.sort((a, b) => b.avg_score - a.avg_score);

  return {
    success: true,
    filename,
    total_rows: dataRows.length,
    valid_records_count: allStudents.filter((s) => s.score !== null).length,
    schools_count: schoolGroups.length,
    detected_columns: detectedColsDesc,
    detected_subjects: detectedSubjectNames,
    schools: schoolGroups,
    all_students: allStudents,
    warnings,
    errors
  };
}

/**
 * Generates an official sample Excel template for monitoring results (9 and 11 grade)
 */
export function generateSampleMinistryExcel(): Uint8Array {
  const headers = [
    '№',
    'Rayon / Şəhər',
    'Məktəb',
    'Sinif',
    'UTİS kodu',
    'FİN',
    'Şagirdin S.A.A.',
    'Azərbaycan dili (bal)',
    'Riyaziyyat (bal)',
    'Xarici dil (bal)',
    'Ümumi Bal'
  ];

  const sampleData = [
    [1, 'Babək rayonu', 'Q.Sadiqov adına Cəhri qəsəbə 2 №-li tam orta məktəb', 'IX sinif', '1029384', '7A1B2C3', 'Əliyev Murad Rəşad', 85.0, 92.5, 78.0, 255.5],
    [2, 'Babək rayonu', 'Q.Sadiqov adına Cəhri qəsəbə 2 №-li tam orta məktəb', 'IX sinif', '1029385', '7A1B2C4', 'Məmmədova Aysel İlham', 90.0, 88.0, 82.5, 260.5],
    [3, 'Babək rayonu', 'Q.Sadiqov adına Cəhri qəsəbə 2 №-li tam orta məktəb', 'XI sinif', '1029386', '7A1B2C5', 'Hüseynov Elmir Vüqar', 72.5, 65.0, 70.0, 207.5],
    [4, 'Babək rayonu', 'Nehrəm qəsəbə 1 №-li tam orta məktəb', 'XI sinif', '2048591', '8B2C3D4', 'Quliyev Fərid Şahin', 88.0, 95.0, 84.0, 267.0],
    [5, 'Babək rayonu', 'Nehrəm qəsəbə 1 №-li tam orta məktəb', 'IX sinif', '2048592', '8B2C3D5', 'Rzayeva Leyla Samir', 79.5, 82.0, 75.0, 236.5],
    [6, 'Ordubad rayonu', 'Ordubad şəhər 1 №-li tam orta məktəb', 'XI sinif', '3059611', '9C3D4E5', 'Kazımov Toğrul Kamran', 92.0, 98.0, 91.0, 281.0],
    [7, 'Ordubad rayonu', 'Ordubad şəhər 1 №-li tam orta məktəb', 'IX sinif', '3059612', '9C3D4E6', 'Babayeva Nigar Eldar', 84.0, 89.5, 80.0, 253.5]
  ];

  const wsData = [
    ['NAXÇIVAN MUXTAR RESPUBLİKASI TƏHSİL NAZİRLİYİ'],
    ['Şagirdlərin Monitorinq və Buraxılış İmtahanı Nəticələri Cədvəli (9-cu və 11-ci Siniflər)'],
    [],
    headers,
    ...sampleData
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Set column widths
  ws['!cols'] = [
    { wch: 6 },  // №
    { wch: 18 }, // Rayon
    { wch: 45 }, // Məktəb
    { wch: 12 }, // Sinif
    { wch: 14 }, // UTİS
    { wch: 12 }, // FİN
    { wch: 30 }, // SAA
    { wch: 22 }, // Az dili
    { wch: 18 }, // Riyaziyyat
    { wch: 18 }, // Xarici dil
    { wch: 15 }  // Yekun Bal
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Monitorinq Nəticələri');
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Uint8Array(excelBuffer);
}
