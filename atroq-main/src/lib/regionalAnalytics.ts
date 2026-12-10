// src/lib/regionalAnalytics.ts
// Naxçıvan Muxtar Respublikası Regional Təhsil Statistikası və Reytinq Hesablama Mühərriki
// YALNIZ VƏ YALNIZ EDUNEX PLATFORMASINDAN VƏ RƏSMİ NAXÇIVAN TƏHSİL NAZİRLİYİ İMTAHAN NƏTİCƏLƏRİNƏ ƏSASLANIR
import {
  NAKHCHIVAN_DISTRICTS,
  MONITORING_GRADES,
  MONITORING_SUBJECTS,
  DistrictRecord,
  SchoolRecord,
  StudentRankingItem,
  NmrOverviewStats,
  getAllSchools,
  SchoolRecordItem
} from './nakhchivanData';

export interface RegionalAnalyticsResult {
  districts: DistrictRecord[];
  schools: SchoolRecord[];
  students: StudentRankingItem[];
  overview: NmrOverviewStats;
  participatingSchoolsCount: number;
  participatingDistrictsCount: number;
  participatingStudentsCount: number;
}

/**
 * Fənn adlarını dəqiq uyğunlaşdıran köməkçi funksiya (Ana dili <-> Azərbaycan dili, Xarici dil <-> İngilis dili və s.)
 */
export function isMatchingSubject(sessionSubject?: string, targetSubject?: string): boolean {
  if (!sessionSubject || !targetSubject) return false;
  const s = sessionSubject.toLowerCase().trim();
  const t = targetSubject.toLowerCase().trim();
  if (s === t || s.includes(t) || t.includes(s)) return true;
  if ((s.includes('ana') || s.includes('azərb') || s.includes('azerb')) && (t.includes('ana') || t.includes('azərb') || t.includes('azerb'))) return true;
  if ((s.includes('riyaz') || s.includes('math')) && (t.includes('riyaz') || t.includes('math'))) return true;
  if ((s.includes('xarici') || s.includes('ingilis') || s.includes('english')) && (t.includes('xarici') || t.includes('ingilis') || t.includes('english'))) return true;
  if (s.includes('rus') && t.includes('rus')) return true;
  if (s.includes('frans') && t.includes('frans')) return true;
  if ((s.includes('informatika') || s.includes('rəqəmsal')) && (t.includes('informatika') || t.includes('rəqəmsal'))) return true;
  if (s.includes('məntiq') && t.includes('məntiq')) return true;
  if ((s.includes('təbiət') || s.includes('həyat')) && (t.includes('təbiət') || t.includes('həyat'))) return true;
  if (s.includes('tarix') && t.includes('tarix')) return true;
  if (s.includes('fizika') && t.includes('fizika')) return true;
  if (s.includes('kimya') && t.includes('kimya')) return true;
  if (s.includes('biologiya') && t.includes('biologiya')) return true;
  if (s.includes('coğrafiya') && t.includes('coğrafiya')) return true;
  if (s.includes('ədəbiyyat') && t.includes('ədəbiyyat')) return true;
  return false;
}

/**
 * Sessiyanın aid olduğu Monitorinq Mərhələsini (1, 2 və ya 3) təyin edir
 */
export function getSessionMonitoringIndex(s: any): 1 | 2 | 3 {
  if (!s) return 1;
  const p = String(s.monitoring_period || '').toLowerCase();
  const t = String(s.test_title || s.exam_title || s.title || '').toLowerCase();
  const text = `${p} ${t}`;

  if (
    text.includes('iii monitorinq') ||
    text.includes('monitorinqi-3') ||
    text.includes('monitorinq-3') ||
    text.includes('monitorinq 3') ||
    text.includes('3-cü monitorinq') ||
    text.includes('mərhələ 3') ||
    text.includes('mərhələ-3') ||
    text.includes('aprel')
  ) {
    return 3;
  }

  if (
    text.includes('ii monitorinq') ||
    text.includes('monitorinqi-2') ||
    text.includes('monitorinq-2') ||
    text.includes('monitorinq 2') ||
    text.includes('2-ci monitorinq') ||
    text.includes('mərhələ 2') ||
    text.includes('mərhələ-2') ||
    text.includes('yanvar')
  ) {
    return 2;
  }

  return 1;
}

/**
 * Məktəb adlarını müasir və etibarlı şəkildə eyniləşdirən funksiya.
 * Yalnız və yalnız eyni məktəbin fərqli yazılış variantlarını (məs: Cəhri 2 nömrəli) bərabər tutur.
 * Fərqli məktəbləri (məs: Babək 2, Nehrəm 2, Cəhri 2) QƏTİYYƏN bir-birinə qarışdırmır!
 */
const cleanTokensCache = new Map<string, string[]>();

const GENERIC_SCHOOL_TOKENS = new Set([
  'qes', 'nom', 'tam', 'ort', 'mek', 'kend', 'umumi', 'esas', 'lisey', 'seher',
  'adina', 'sayli', 'nomreli', 'nomre', 'internat', 'gimnaziya', 'asagi', 'yuxari',
  'bas', 'yeni', 'dize', 'qislaq', 'mekteb', 'mektebi'
]);

export function cleanSchoolTokens(str: string): string[] {
  if (!str) return [];
  const cached = cleanTokensCache.get(str);
  if (cached) return cached;
  const res = str
    .toLowerCase()
    .replace(/№-li|№li|№|no\.?|nömrəli|nomreli|nöm\b/gi, ' ')
    .replace(/tam|orta|məktəbi|məktəb|mektebi|mekteb|ümumi|umumi|əsas|esas|liseyi|lisey/gi, ' ')
    .replace(/qəsəbə|qesebe|kənd|kend|şəhər|seher|adına|adina/gi, ' ')
    .replace(/\(babək\)|\(culfa\)|\(ordubad\)|\(şərur\)|\(şahbuz\)|\(kəngərli\)|\(sədərək\)|\(naxçıvan\)/gi, ' ')
    .replace(/\(babek\)|\(serur\)|\(sahbuz\)|\(kengerli\)|\(sederek\)|\(naxcivan\)/gi, ' ')
    .replace(/ı/g, 'i')
    .replace(/ə/g, 'e')
    .replace(/ç/g, 'c')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !GENERIC_SCHOOL_TOKENS.has(w));
  cleanTokensCache.set(str, res);
  return res;
}

export function isMatchingSchool(name1?: string, name2?: string): boolean {
  if (!name1 || !name2) return false;
  const s1 = name1.trim();
  const s2 = name2.trim();
  if (s1 === s2) return true;
  if (s1.toLowerCase() === s2.toLowerCase()) return true;

  // Extract school number strictly (məktəb nömrəsi: 1, 2, 3...)
  const extractSchoolNum = (str: string): string => {
    const m = str.match(/(?:№|nömrəli|nomreli|saylı|sayli|no\.?|-li|-lu|-lü)\s*(\d+)/i) ||
              str.match(/\b(\d+)\s*(?:№|nömrəli|nomreli|saylı|sayli|-ci|-cu|-cü|-cı|-li|-lu|-lü)/i);
    return m ? m[1] : '';
  };
  const num1 = extractSchoolNum(s1);
  const num2 = extractSchoolNum(s2);
  if (num1 && num2 && num1 !== num2) return false;

  const tokens1 = cleanSchoolTokens(s1);
  const tokens2 = cleanSchoolTokens(s2);

  const common = tokens1.filter((t) => tokens2.includes(t));
  if (common.length === 0) return false;

  // Məktəbin əsas fərqləndirici toponim/ad sözləri
  const distinctKeywords = [
    'cehri', 'nehrem', 'babek', 'sirab', 'sixmahmud', 'vayxir', 'zeyneddin',
    'qahab', 'kultepe', 'badamli', 'deste', 'yayci', 'unus', 'venend',
    'yengice', 'sahtaxti', 'cercibogan', 'demirci', 'kulus', 'kecili',
    'nursu', 'comarti', 'ebrequnus', 'eliabad', 'gulsanabad', 'mahmudkend',
    'heyderabad', 'qarabaglar', 'qivraq', 'sahbuz', 'sederek', 'serur'
  ];

  for (const kw of distinctKeywords) {
    const has1 = tokens1.includes(kw);
    const has2 = tokens2.includes(kw);
    if (has1 !== has2 && (has1 || has2)) {
      return false;
    }
  }

  return true;
}

/**
 * Pure calculation function: Takes actual completed test sessions from EDUNEX database
 * and computes exact academic statistics and rankings without any fake or simulated data.
 * O(N) optimized with Map-based indexing and cached school resolution to prevent browser freeze.
 */
export function calculateRegionalAnalytics(sessions: any[] = []): RegionalAnalyticsResult {
  const registeredSchools: SchoolRecordItem[] = getAllSchools();

  // Cache matched official schools to avoid repetitive regex comparisons
  const schoolMatchCache = new Map<string, SchoolRecordItem | null>();
  function getMatchedOfficialSchool(rawName: string): SchoolRecordItem | null {
    if (!rawName) return null;
    const trimmed = rawName.trim();
    if (schoolMatchCache.has(trimmed)) {
      return schoolMatchCache.get(trimmed)!;
    }
    const match = registeredSchools.find((rs) => isMatchingSchool(rs.name, trimmed)) || null;
    schoolMatchCache.set(trimmed, match);
    return match;
  }

  // Filter sessions strictly to valid sessions with a recorded percentage/score
  const validSessions = (sessions || []).filter((s) => {
    if (!s || s.percentage === undefined || s.percentage === null) return false;
    return true;
  });

  // Əsas imtahan sessiyaları (Ümumi bal olan əsas sessiyalar)
  const mainSessions = validSessions.filter((s) => !s.is_component);
  const activeSessions = mainSessions.length > 0 ? mainSessions : validSessions;

  // Index component sessions (Fənlər üzrə ayrılmış nəticələr) in O(1) maps
  const compByUtis = new Map<string, any[]>();
  const compByName = new Map<string, any[]>();
  for (const s of validSessions) {
    if (s.is_component) {
      if (s.utis_code) {
        if (!compByUtis.has(s.utis_code)) compByUtis.set(s.utis_code, []);
        compByUtis.get(s.utis_code)!.push(s);
      }
      const nKey = `${(s.student_name || '').trim()}_${(s.student_surname || '').trim()}`;
      if (!compByName.has(nKey)) compByName.set(nKey, []);
      compByName.get(nKey)!.push(s);
    }
  }

  // ==========================================
  // 1. PROCESS STUDENTS (Birinci Mərhələ: Şagird Reytinqi)
  // ==========================================
  const studentMap: Record<string, any[]> = {};
  activeSessions.forEach((sess) => {
    const rawUtis = (sess.utis_code || '').trim();
    const rawName = (sess.student_name || '').trim();
    const rawSurname = (sess.student_surname || '').trim();
    const rawSch = (sess.school || '').trim();
    const rawSchId = (sess.school_id || '').trim();
    const examScope = sess.exam_id ? `${sess.exam_id}_` : '';
    const key = rawUtis ? `${examScope}utis_${rawUtis}` : `${examScope}name_${rawName}_${rawSurname}_${rawSchId || rawSch}`;

    if (!studentMap[key]) {
      studentMap[key] = [];
    }
    studentMap[key].push(sess);
  });

  const allStudents: StudentRankingItem[] = Object.entries(studentMap).map(([key, sList]) => {
    const first = sList[0];
    const sName = (first.student_name || '').trim();
    const sSurname = (first.student_surname || '').trim();
    const sFather = (first.father_name || '').trim();

    let cleanFirst = sName;
    if (sSurname && cleanFirst.toLowerCase().endsWith(sSurname.toLowerCase())) {
      cleanFirst = cleanFirst.slice(0, cleanFirst.length - sSurname.length).trim();
    }

    let fullName = '';
    if (cleanFirst && sSurname && sFather) {
      fullName = `${cleanFirst} ${sSurname} ${sFather}`;
    } else if (cleanFirst && sSurname) {
      fullName = `${cleanFirst} ${sSurname}`;
    } else if (cleanFirst && sFather) {
      fullName = `${cleanFirst} ${sFather}`;
    } else {
      fullName = cleanFirst || sSurname || 'Adsız Şagird';
    }

    const utisCode = first.utis_code || '';
    const rawSch = (first.school || '').trim();
    const rawSchId = (first.school_id || '').trim();
    const matchedOfficial = (rawSchId ? registeredSchools.find((rs) => rs.id === rawSchId) : null) || getMatchedOfficialSchool(rawSch);
    const school = matchedOfficial ? matchedOfficial.name : rawSch;
    const schoolId = matchedOfficial ? matchedOfficial.id : rawSchId;
    const district = matchedOfficial ? matchedOfficial.district : (first.district || '');
    const grade = first.grade || '';
    const examId = first.exam_id || '';

    // Şagirdin təkrarlanan sessiyalarını təmizləyirik (Eyni imtahan iki dəfə sayılmasın)
    const uniqueExamMap = new Map<string, any>();
    sList.forEach((s) => {
      const examKey = s.exam_id || s.test_id || s.id;
      if (!uniqueExamMap.has(examKey)) {
        uniqueExamMap.set(examKey, s);
      }
    });
    const uniqueStudentSessions = Array.from(uniqueExamMap.values());
    const testsCount = uniqueStudentSessions.length;

    const totalScore = testsCount > 0
      ? Number((uniqueStudentSessions.reduce((acc, s) => acc + (Number(s.score) || 0), 0) / (testsCount > 1 ? testsCount : 1)).toFixed(1))
      : 0;

    const avgPercentage = testsCount > 0
      ? Number((uniqueStudentSessions.reduce((acc, s) => acc + (Number(s.percentage) || 0), 0) / testsCount).toFixed(1))
      : 0;
    
    const correctAnswersCount = uniqueStudentSessions.reduce((acc, s) => acc + (Number(s.correct_count) || 0), 0);
    const totalAnswersCount = uniqueStudentSessions.reduce(
      (acc, s) => acc + (Number(s.correct_count) || 0) + (Number(s.incorrect_count) || 0) + (Number(s.blank_count) || 0),
      0
    );
    const accuracyPercentage = avgPercentage;

    // Şagirdin fənn ballarını toplayırıq
    const studentSubjectScores: Record<string, number> = {};
    sList.forEach((s) => {
      if (Array.isArray(s.subjects)) {
        s.subjects.forEach((sub: any) => {
          let sSubName = sub.subject;
          const low = (sSubName || '').toLowerCase();
          if (low.includes('ana') || low.includes('azərb')) sSubName = 'Azərbaycan dili';
          else if (low.includes('riyaz')) sSubName = 'Riyaziyyat';
          else if (low.includes('xarici') || low.includes('ingilis')) sSubName = 'Xarici dil';
          if (sub.score !== null && !isNaN(Number(sub.score))) {
            studentSubjectScores[sSubName] = Number(sub.score);
          }
        });
      } else if (s.subject && s.score !== null && !isNaN(Number(s.score))) {
        let sSubName = s.subject;
        const low = (sSubName || '').toLowerCase();
        if (low.includes('ana') || low.includes('azərb')) sSubName = 'Azərbaycan dili';
        else if (low.includes('riyaz')) sSubName = 'Riyaziyyat';
        else if (low.includes('xarici') || low.includes('ingilis')) sSubName = 'Xarici dil';
        studentSubjectScores[sSubName] = Number(s.score);
      }
    });

    // Fast O(1) component lookup
    const comps = utisCode ? (compByUtis.get(utisCode) || []) : (compByName.get(`${sName}_${sSurname}`) || []);
    comps.forEach((s) => {
      let sSubName = s.subject;
      const low = (sSubName || '').toLowerCase();
      if (low.includes('ana') || low.includes('azərb')) sSubName = 'Azərbaycan dili';
      else if (low.includes('riyaz')) sSubName = 'Riyaziyyat';
      else if (low.includes('xarici') || low.includes('ingilis')) sSubName = 'Xarici dil';
      if (s.score !== null && !isNaN(Number(s.score)) && studentSubjectScores[sSubName] === undefined) {
        studentSubjectScores[sSubName] = Number(s.score);
      }
    });

    return {
      id: key,
      fullName,
      firstName: cleanFirst || first.student_name || '',
      lastName: sSurname,
      fatherName: sFather,
      utisCode,
      district,
      school,
      schoolId,
      examId,
      grade,
      testsCount,
      totalScore,
      avgPercentage,
      correctAnswersCount,
      totalAnswersCount,
      accuracyPercentage,
      schoolRank: 0,
      districtRank: 0,
      nmrRank: 0,
      lastCompletedAt: sList[sList.length - 1]?.completed_at,
      subjectScores: studentSubjectScores
    };
  });

  // Naxçıvan MR üzrə şagirdlərin reytinqi
  allStudents.sort((a, b) => (b.totalScore - a.totalScore) || (b.avgPercentage - a.avgPercentage));
  allStudents.forEach((st, idx) => {
    st.nmrRank = idx + 1;
  });

  // Rayon üzrə və Məktəb üzrə sürətli qruplaşdırma
  const studentsByDistrict = new Map<string, StudentRankingItem[]>();
  const studentsBySchool = new Map<string, StudentRankingItem[]>();
  for (const st of allStudents) {
    if (!studentsByDistrict.has(st.district)) studentsByDistrict.set(st.district, []);
    studentsByDistrict.get(st.district)!.push(st);

    if (!studentsBySchool.has(st.school)) studentsBySchool.set(st.school, []);
    studentsBySchool.get(st.school)!.push(st);
  }

  // Rayon daxili şagird reytinqi
  NAKHCHIVAN_DISTRICTS.forEach((d) => {
    const dStudents = studentsByDistrict.get(d.name) || [];
    dStudents.sort((a, b) => (b.totalScore - a.totalScore) || (b.avgPercentage - a.avgPercentage));
    dStudents.forEach((st, idx) => {
      st.districtRank = idx + 1;
    });
  });

  // Məktəb daxili şagird reytinqi
  registeredSchools.forEach((sch) => {
    const schStudents = studentsBySchool.get(sch.name) || [];
    schStudents.sort((a, b) => (b.totalScore - a.totalScore) || (b.avgPercentage - a.avgPercentage));
    schStudents.forEach((st, idx) => {
      st.schoolRank = idx + 1;
    });
  });

  // Map sessions by matched school name
  const sessionsBySchool = new Map<string, any[]>();
  for (const sess of activeSessions) {
    const matched = getMatchedOfficialSchool(sess.school)?.name || sess.school;
    if (!sessionsBySchool.has(matched)) sessionsBySchool.set(matched, []);
    sessionsBySchool.get(matched)!.push(sess);
  }

  // ==========================================
  // 2. PROCESS SCHOOLS (İkinci Mərhələ: Məktəblərarası Reytinq)
  // ==========================================
  const allSchools: SchoolRecord[] = registeredSchools.map((sch) => {
    const sList = sessionsBySchool.get(sch.name) || [];
    const count = sList.length;
    const schStudents = studentsBySchool.get(sch.name) || [];
    const uniqueStudentsCount = schStudents.length;

    if (count === 0 && uniqueStudentsCount === 0) {
      return {
        id: sch.id,
        name: sch.name,
        district: sch.district,
        utisCode: sch.utis_code,
        studentsCount: 0,
        totalTestsTaken: 0,
        totalScore: 0,
        overallScore: 0,
        successRate: 0,
        minScore: 0,
        maxScore: 0,
        gradeScores: {
          'IV sinif': 0,
          'VI sinif': 0,
          'IX sinif': 0,
          'XI sinif': 0
        },
        subjectScores: {},
        districtRank: 0,
        nmrRank: 0,
        dynamics: {
          mon1: 0,
          mon2: 0,
          mon3: 0,
          changePct: 0
        }
      };
    }

    const percentages: number[] = sList.map((s) => Number(s.percentage) || 0);
    const sumPct = percentages.reduce((a, b) => a + b, 0);
    const overallScore = count > 0 ? Number((sumPct / count).toFixed(1)) : 0;
    const totalScore = Number(sList.reduce((acc, s) => acc + (Number(s.score) || 0), 0).toFixed(1));
    const minScore = percentages.length > 0 ? Math.min(...percentages) : 0;
    const maxScore = percentages.length > 0 ? Math.max(...percentages) : 0;

    const successfulCount = percentages.filter((p) => p >= 60).length;
    const successRate = count > 0 ? Number(((successfulCount / count) * 100).toFixed(1)) : 0;

    // Siniflər üzrə göstəricilər
    const gradeScores: Record<string, number> = {
      'IV sinif': 0,
      'VI sinif': 0,
      'IX sinif': 0,
      'XI sinif': 0
    };
    MONITORING_GRADES.forEach((g) => {
      const gSessions = sList.filter((s) => String(s.grade || '').includes(g.split(' ')[0]));
      if (gSessions.length > 0) {
        const gSum = gSessions.reduce((a, b) => a + (Number(b.percentage) || 0), 0);
        gradeScores[g] = Number((gSum / gSessions.length).toFixed(1));
      }
    });

    // Fənlər üzrə məktəbin ortalaması
    const subjectScores: Record<string, number> = {};
    const schSubBuckets: Record<string, number[]> = {};
    for (const sub of MONITORING_SUBJECTS) schSubBuckets[sub] = [];
    
    schStudents.forEach((st) => {
      if (st.subjectScores) {
        Object.entries(st.subjectScores).forEach(([subName, val]) => {
          if (val !== null && !isNaN(val)) {
            for (const sub of MONITORING_SUBJECTS) {
              if (isMatchingSubject(subName, sub)) {
                schSubBuckets[sub].push(val);
                break;
              }
            }
          }
        });
      }
    });

    MONITORING_SUBJECTS.forEach((sub) => {
      const arr = schSubBuckets[sub];
      if (arr.length > 0) {
        subjectScores[sub] = Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));
      } else {
        subjectScores[sub] = 0;
      }
    });

    // Faktiki Monitorinq Mərhələləri üzrə dinamika
    const schMon1Sess = sList.filter((s) => getSessionMonitoringIndex(s) === 1);
    const schMon2Sess = sList.filter((s) => getSessionMonitoringIndex(s) === 2);
    const schMon3Sess = sList.filter((s) => getSessionMonitoringIndex(s) === 3);

    const mon1 = schMon1Sess.length > 0
      ? Number((schMon1Sess.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / schMon1Sess.length).toFixed(1))
      : 0;
    const mon2 = schMon2Sess.length > 0
      ? Number((schMon2Sess.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / schMon2Sess.length).toFixed(1))
      : 0;
    const mon3 = schMon3Sess.length > 0
      ? Number((schMon3Sess.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / schMon3Sess.length).toFixed(1))
      : 0;

    let changePct = 0;
    if (mon3 > 0 && mon1 > 0) {
      changePct = Number((mon3 - mon1).toFixed(1));
    } else if (mon2 > 0 && mon1 > 0) {
      changePct = Number((mon2 - mon1).toFixed(1));
    }

    return {
      id: sch.id,
      name: sch.name,
      district: sch.district,
      utisCode: sch.utis_code,
      studentsCount: uniqueStudentsCount || count,
      totalTestsTaken: count,
      totalScore,
      overallScore,
      successRate,
      minScore,
      maxScore,
      gradeScores,
      subjectScores,
      districtRank: 0,
      nmrRank: 0,
      dynamics: {
        mon1,
        mon2,
        mon3,
        changePct
      }
    };
  });

  // İştirak edən məktəbləri reytinqləşdiririk
  const participatingSchools = allSchools.filter((s) => s.studentsCount > 0);
  participatingSchools.sort((a, b) => b.overallScore - a.overallScore || b.successRate - a.successRate);
  participatingSchools.forEach((s, idx) => {
    s.nmrRank = idx + 1;
  });

  NAKHCHIVAN_DISTRICTS.forEach((d) => {
    const dSchools = allSchools.filter((s) => s.district === d.name && s.studentsCount > 0);
    dSchools.sort((a, b) => b.overallScore - a.overallScore || b.successRate - a.successRate);
    dSchools.forEach((s, idx) => {
      s.districtRank = idx + 1;
    });
  });

  // Map sessions by district
  const sessionsByDistrict = new Map<string, any[]>();
  for (const sess of activeSessions) {
    const rawDist = (sess.district || '').trim();
    if (rawDist) {
      if (!sessionsByDistrict.has(rawDist)) sessionsByDistrict.set(rawDist, []);
      sessionsByDistrict.get(rawDist)!.push(sess);
    }
  }

  // ==========================================
  // 3. PROCESS DISTRICTS (Üçüncü Mərhələ: Rayonlararası Reytinq)
  // ==========================================
  const districtRecords: DistrictRecord[] = NAKHCHIVAN_DISTRICTS.map((dist) => {
    const dDistrictBase = dist.name.replace(' rayonu', '').replace(' şəhəri', '').trim();
    const dSchools = allSchools.filter((s) => s.district === dist.name || s.district.includes(dDistrictBase));
    const dParticipatingSchools = dSchools.filter((s) => s.studentsCount > 0);
    const dSessions = sessionsByDistrict.get(dist.name) || [];
    const dStudents = studentsByDistrict.get(dist.name) || [];
    const dStudentsCount = dStudents.length;
    const totalTestsTaken = dSessions.length;

    if (totalTestsTaken === 0 && dStudentsCount === 0) {
      return {
        id: dist.id,
        name: dist.name,
        schoolsCount: dSchools.length,
        participatingSchoolsCount: 0,
        studentsCount: 0,
        totalTestsTaken: 0,
        totalScore: 0,
        overallScore: 0,
        successRate: 0,
        minScore: 0,
        maxScore: 0,
        gradeScores: { 'IV sinif': 0, 'VI sinif': 0, 'IX sinif': 0, 'XI sinif': 0 },
        subjectScores: {},
        topSchool: { name: 'İştirakçı yoxdur', score: 0 },
        lowestSchool: { name: 'İştirakçı yoxdur', score: 0 },
        nmrRank: 0,
        dynamics: { mon1: 0, mon2: 0, mon3: 0, changePct: 0 }
      };
    }

    const dPercentages = dSessions.map((s) => Number(s.percentage) || 0);
    const overallScore = totalTestsTaken > 0 ? Number((dPercentages.reduce((a, b) => a + b, 0) / totalTestsTaken).toFixed(1)) : 0;
    const totalScore = Number(dSessions.reduce((acc, s) => acc + (Number(s.score) || 0), 0).toFixed(1));
    const minScore = dPercentages.length > 0 ? Math.min(...dPercentages) : 0;
    const maxScore = dPercentages.length > 0 ? Math.max(...dPercentages) : 0;

    const dSuccessfulCount = dPercentages.filter((p) => p >= 60).length;
    const successRate = totalTestsTaken > 0 ? Number(((dSuccessfulCount / totalTestsTaken) * 100).toFixed(1)) : 0;

    const gScores: Record<string, number> = { 'IV sinif': 0, 'VI sinif': 0, 'IX sinif': 0, 'XI sinif': 0 };
    MONITORING_GRADES.forEach((g) => {
      const gSess = dSessions.filter((s) => String(s.grade || '').includes(g.split(' ')[0]));
      if (gSess.length > 0) {
        gScores[g] = Number((gSess.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / gSess.length).toFixed(1));
      }
    });

    const subScores: Record<string, number> = {};
    const dSubBuckets: Record<string, number[]> = {};
    for (const sub of MONITORING_SUBJECTS) dSubBuckets[sub] = [];

    dStudents.forEach((st) => {
      if (st.subjectScores) {
        Object.entries(st.subjectScores).forEach(([subName, val]) => {
          if (val !== null && !isNaN(val)) {
            for (const sub of MONITORING_SUBJECTS) {
              if (isMatchingSubject(subName, sub)) {
                dSubBuckets[sub].push(val);
                break;
              }
            }
          }
        });
      }
    });

    MONITORING_SUBJECTS.forEach((sub) => {
      const arr = dSubBuckets[sub];
      if (arr.length > 0) {
        subScores[sub] = Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));
      } else {
        subScores[sub] = 0;
      }
    });

    const topSchool = dParticipatingSchools[0]
      ? { name: dParticipatingSchools[0].name, score: dParticipatingSchools[0].overallScore }
      : { name: 'İştirakçı yoxdur', score: 0 };
    const lowestSchool = dParticipatingSchools[dParticipatingSchools.length - 1]
      ? { name: dParticipatingSchools[dParticipatingSchools.length - 1].name, score: dParticipatingSchools[dParticipatingSchools.length - 1].overallScore }
      : { name: 'İştirakçı yoxdur', score: 0 };

    const distMon1Sess = dSessions.filter((s) => getSessionMonitoringIndex(s) === 1);
    const distMon2Sess = dSessions.filter((s) => getSessionMonitoringIndex(s) === 2);
    const distMon3Sess = dSessions.filter((s) => getSessionMonitoringIndex(s) === 3);

    const dMon1 = distMon1Sess.length > 0
      ? Number((distMon1Sess.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / distMon1Sess.length).toFixed(1))
      : 0;
    const dMon2 = distMon2Sess.length > 0
      ? Number((distMon2Sess.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / distMon2Sess.length).toFixed(1))
      : 0;
    const dMon3 = distMon3Sess.length > 0
      ? Number((distMon3Sess.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / distMon3Sess.length).toFixed(1))
      : 0;

    let dChangePct = 0;
    if (dMon3 > 0 && dMon1 > 0) {
      dChangePct = Number((dMon3 - dMon1).toFixed(1));
    } else if (dMon2 > 0 && dMon1 > 0) {
      dChangePct = Number((dMon2 - dMon1).toFixed(1));
    }

    return {
      id: dist.id,
      name: dist.name,
      schoolsCount: dSchools.length,
      participatingSchoolsCount: dParticipatingSchools.length,
      studentsCount: dStudentsCount,
      totalTestsTaken,
      totalScore,
      overallScore,
      successRate,
      minScore,
      maxScore,
      gradeScores: gScores,
      subjectScores: subScores,
      topSchool,
      lowestSchool,
      nmrRank: 0,
      dynamics: {
        mon1: dMon1,
        mon2: dMon2,
        mon3: dMon3,
        changePct: dChangePct
      }
    };
  });

  const participatingDistricts = districtRecords.filter((d) => d.studentsCount > 0);
  participatingDistricts.sort((a, b) => b.overallScore - a.overallScore || b.successRate - a.successRate);
  participatingDistricts.forEach((d, idx) => {
    d.nmrRank = idx + 1;
  });

  // Calculate Muxtar Respublika Overview Stats
  const totalStudents = allStudents.length;
  const totalSchools = participatingSchools.length;
  const overallAverage = activeSessions.length > 0
    ? Number((activeSessions.reduce((acc, s) => acc + (Number(s.percentage) || 0), 0) / activeSessions.length).toFixed(1))
    : 0;

  const gradeAverages: Record<string, number> = {
    'IV sinif': 0,
    'VI sinif': 0,
    'IX sinif': 0,
    'XI sinif': 0
  };
  MONITORING_GRADES.forEach((g) => {
    const gSess = activeSessions.filter((s) => String(s.grade || '').includes(g.split(' ')[0]));
    if (gSess.length > 0) {
      gradeAverages[g] = Number((gSess.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / gSess.length).toFixed(1));
    }
  });

  const subjectAverages: Record<string, number> = {};
  const nmrSubBuckets: Record<string, number[]> = {};
  for (const sub of MONITORING_SUBJECTS) nmrSubBuckets[sub] = [];
  allStudents.forEach((st) => {
    if (st.subjectScores) {
      Object.entries(st.subjectScores).forEach(([subName, val]) => {
        if (val !== null && !isNaN(val)) {
          for (const sub of MONITORING_SUBJECTS) {
            if (isMatchingSubject(subName, sub)) {
              nmrSubBuckets[sub].push(val);
              break;
            }
          }
        }
      });
    }
  });

  MONITORING_SUBJECTS.forEach((sub) => {
    const arr = nmrSubBuckets[sub];
    if (arr.length > 0) {
      subjectAverages[sub] = Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));
    } else {
      subjectAverages[sub] = 0;
    }
  });

  const topDistrict = participatingDistricts.length > 0
    ? { name: participatingDistricts[0].name, score: participatingDistricts[0].overallScore }
    : { name: 'İştirakçı yoxdur', score: 0 };
  const lowestDistrict = participatingDistricts.length > 0
    ? { name: participatingDistricts[participatingDistricts.length - 1].name, score: participatingDistricts[participatingDistricts.length - 1].overallScore }
    : { name: 'İştirakçı yoxdur', score: 0 };

  const topSchool = participatingSchools.length > 0
    ? { name: participatingSchools[0].name, district: participatingSchools[0].district, score: participatingSchools[0].overallScore }
    : { name: 'İştirakçı yoxdur', district: '-', score: 0 };
  const lowestSchool = participatingSchools.length > 0
    ? { name: participatingSchools[participatingSchools.length - 1].name, district: participatingSchools[participatingSchools.length - 1].district, score: participatingSchools[participatingSchools.length - 1].overallScore }
    : { name: 'İştirakçı yoxdur', district: '-', score: 0 };

  const nmrSuccessfulCount = activeSessions.filter((s) => (Number(s.percentage) || 0) >= 60).length;
  const nmrSuccessRate = activeSessions.length > 0
    ? Number(((nmrSuccessfulCount / activeSessions.length) * 100).toFixed(1))
    : 0;

  const overview: NmrOverviewStats = {
    totalStudents,
    totalSchools,
    totalTests: activeSessions.length,
    overallAverage,
    overallNmrAverage: overallAverage,
    nmrSuccessRate,
    gradeAverages,
    subjectAverages,
    topSchool,
    lowestSchool,
    topDistrict,
    lowestDistrict
  };

  return {
    districts: districtRecords,
    schools: allSchools,
    students: allStudents,
    overview,
    participatingSchoolsCount: participatingSchools.length,
    participatingDistrictsCount: participatingDistricts.length,
    participatingStudentsCount: allStudents.length
  };
}

/**
 * Filter schools and recalculate on the fly based on user filters
 */
export function filterRegionalData(
  allSchools: SchoolRecord[],
  filters: {
    district?: string;
    grade?: string;
    subject?: string;
    period?: string;
    searchQuery?: string;
  }
) {
  let filtered = [...allSchools];

  if (filters.district && filters.district !== 'all' && filters.district !== 'all_districts') {
    filtered = filtered.filter((s) => s.district === filters.district);
  }

  if (filters.searchQuery && filters.searchQuery.trim()) {
    const q = filters.searchQuery.toLowerCase().trim();
    filtered = filtered.filter(
      (s) => s.name.toLowerCase().includes(q) || s.district.toLowerCase().includes(q) || (s.utisCode && s.utisCode.includes(q))
    );
  }

  return filtered;
}

/**
 * Filter students on the fly for Student Leaderboard
 */
export function filterStudentRankings(
  allStudents: StudentRankingItem[],
  filters: {
    district?: string;
    school?: string;
    grade?: string;
    searchQuery?: string;
  }
) {
  let filtered = [...allStudents];

  if (filters.district && filters.district !== 'all') {
    const dLower = filters.district.toLowerCase().replace(' rayonu', '').replace(' şəhəri', '').trim();
    filtered = filtered.filter((s) => s.district === filters.district || (s.district && s.district.toLowerCase().includes(dLower)));
  }

  if (filters.school && filters.school !== 'all') {
    filtered = filtered.filter((s) => {
      if (s.schoolId && filters.school) {
        if (s.schoolId === filters.school) return true;
      }
      return isMatchingSchool(s.school, filters.school);
    });
  }

  if (filters.grade && filters.grade !== 'all') {
    const rawG = filters.grade.toLowerCase().trim();
    const gNum = rawG.replace(/[^0-9]/g, '');
    const is11 = rawG.includes('xi') || gNum === '11';
    const is9 = (rawG.includes('ix') && !rawG.includes('xix')) || gNum === '9';
    const is4 = rawG.includes('iv') || gNum === '4';
    const is6 = rawG.includes('vi') || gNum === '6';

    filtered = filtered.filter((s) => {
      const sg = (s.grade || '').toLowerCase().trim();
      if (is11 && (sg.includes('xi') || sg.includes('11'))) return true;
      if (is9 && (sg.includes('ix') || sg.includes('9'))) return true;
      if (is4 && (sg.includes('iv') || sg.includes('4'))) return true;
      if (is6 && (sg.includes('vi') || sg.includes('6'))) return true;
      return sg === rawG || sg.includes(rawG);
    });
  }

  if (filters.searchQuery && filters.searchQuery.trim()) {
    const q = filters.searchQuery.toLowerCase().trim();
    filtered = filtered.filter((s) => {
      const matchName = s.fullName.toLowerCase().includes(q);
      const matchUtis = s.utisCode.includes(q);
      const matchSchool = s.school.toLowerCase().includes(q);
      return matchName || matchUtis || matchSchool;
    });
  }

  return filtered;
}
