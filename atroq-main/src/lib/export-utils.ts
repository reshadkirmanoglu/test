// src/lib/export-utils.ts
// Bilora Çoxfənli və Ətraflı İmtahan Nəticələrinin Excel-ə İxracı (2 Vərəqli .xlsx)
import * as XLSX from 'xlsx';
import { Test, TestSession, Question } from '../types';

export interface StudentDetailedResult {
  session: TestSession;
  subjectBreakdown?: Array<{
    subject: string;
    total: number;
    correct: number;
    incorrect: number;
    blank: number;
    score: number;
    percentage: number;
  }>;
  answers?: Array<{
    question_number: number;
    subject: string;
    question_text: string;
    selected_answer: string;
    correct_answer: string;
    is_correct: boolean | number;
    points: number;
  }>;
}

/**
 * Format duration in seconds to "X dəq Y san"
 */
export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0 san';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} san`;
  return `${mins} dəq ${secs} san`;
}

/**
 * Enhanced Excel Export for Multi-Subject Results (User Specification 5)
 * Sheet 1: Fənlər Üzrə Hesabat (Subject breakdown + Overall score)
 * Sheet 2: Sual-Cavab Detalları (Detailed itemized question log)
 */
export function exportMultiSubjectResultsToExcel(
  detailedResults: StudentDetailedResult[],
  testTitle: string = 'BILORA_Imtahan_Netice'
) {
  const workbook = XLSX.utils.book_new();

  // 1. VƏRƏQ 1: FƏNLƏR ÜZRƏ HESABAT (Subject Breakdown Sheet)
  const sheet1Data: any[] = [];

  detailedResults.forEach((item, sIdx) => {
    const s = item.session;
    const studentName = `${s.student_name} ${s.student_surname}`;
    const tTitle = s.test_title || testTitle;

    if (item.subjectBreakdown && item.subjectBreakdown.length > 0) {
      item.subjectBreakdown.forEach((sub) => {
        sheet1Data.push({
          '№': sIdx + 1,
          'Şagirdin Adı və Soyadı': studentName,
          'Sinif / Qrup': s.class_name || 'Standart',
          'Testin Adı': tTitle,
          'Fənnin Adı': sub.subject,
          'Sual Sayı': sub.total,
          'Düzgün Cavab': sub.correct,
          'Səhv Cavab': sub.incorrect,
          'Boş Cavab': sub.blank,
          'Fənn Balı': sub.score,
          'Fənn Faizi (%)': `${sub.percentage}%`,
          'Ümumi Yekun Bal': s.score,
          'Ümumi Yekun Faiz': `${s.percentage}%`,
          'Tarix': s.completed_at ? new Date(s.completed_at).toLocaleString('az-AZ') : '-'
        });
      });
    } else {
      // Single subject or standard row
      sheet1Data.push({
        '№': sIdx + 1,
        'Şagirdin Adı və Soyadı': studentName,
        'Sinif / Qrup': s.class_name || 'Standart',
        'Testin Adı': tTitle,
        'Fənnin Adı': s.subject || 'Ümumi',
        'Sual Sayı': s.total_questions || (s.correct_count + s.incorrect_count + s.blank_count),
        'Düzgün Cavab': s.correct_count,
        'Səhv Cavab': s.incorrect_count,
        'Boş Cavab': s.blank_count,
        'Fənn Balı': s.score,
        'Fənn Faizi (%)': `${s.percentage}%`,
        'Ümumi Yekun Bal': s.score,
        'Ümumi Yekun Faiz': `${s.percentage}%`,
        'Tarix': s.completed_at ? new Date(s.completed_at).toLocaleString('az-AZ') : '-'
      });
    }
  });

  const worksheet1 = XLSX.utils.json_to_sheet(sheet1Data);
  worksheet1['!cols'] = [
    { wch: 5 },  // №
    { wch: 24 }, // Şagird
    { wch: 14 }, // Sinif
    { wch: 26 }, // Test adı
    { wch: 18 }, // Fənn
    { wch: 11 }, // Sual sayı
    { wch: 14 }, // Düz
    { wch: 14 }, // Səhv
    { wch: 12 }, // Boş
    { wch: 12 }, // Bal
    { wch: 14 }, // Faiz
    { wch: 16 }, // Ümumi bal
    { wch: 16 }, // Ümumi faiz
    { wch: 20 }, // Tarix
  ];
  XLSX.utils.book_append_sheet(workbook, worksheet1, 'Fənlər üzrə Hesabat');

  // 2. VƏRƏQ 2: SUAL-CAVAB DETALLARI (Question Itemized Sheet)
  const sheet2Data: any[] = [];

  detailedResults.forEach((item) => {
    const s = item.session;
    const studentName = `${s.student_name} ${s.student_surname}`;

    if (item.answers && item.answers.length > 0) {
      item.answers.forEach((ans) => {
        const isCorr = ans?.is_correct === true || ans?.is_correct === 1;
        const resultLabel = isCorr ? 'Düzgün' : !ans.selected_answer ? 'Boş' : 'Səhv';

        sheet2Data.push({
          'Şagird': studentName,
          'Sual №': ans.question_number,
          'Fənn': ans.subject || 'Ümumi',
          'Sual Mətni': (ans.question_text || '').replace(/\$([^\$]+)\$/g, '$1'),
          'Şagirdin Cavabı': ans.selected_answer || '(Boş)',
          'Düzgün Cavab': ans.correct_answer,
          'Nəticə': resultLabel,
          'Bal': isCorr ? (ans.points || 1) : 0
        });
      });
    }
  });

  if (sheet2Data.length > 0) {
    const worksheet2 = XLSX.utils.json_to_sheet(sheet2Data);
    worksheet2['!cols'] = [
      { wch: 24 }, // Şagird
      { wch: 8 },  // Sual №
      { wch: 16 }, // Fənn
      { wch: 45 }, // Sual mətni
      { wch: 16 }, // Şagird cavabı
      { wch: 16 }, // Düzgün cavab
      { wch: 12 }, // Nəticə
      { wch: 8 },  // Bal
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet2, 'Sual-Cavab Detalları');
  }

  const cleanTitle = (testTitle || 'BILORA_Imtahan_Netice').replace(/[^a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ\-]/g, '_');
  XLSX.writeFile(workbook, `${cleanTitle}_Fənlər_Üzrə_Nəticə.xlsx`);
}

/**
 * Standard simple results export fallback
 */
export function exportResultsToExcel(sessions: TestSession[], testTitle: string) {
  const detailed: StudentDetailedResult[] = sessions.map((s) => ({
    session: s
  }));
  exportMultiSubjectResultsToExcel(detailed, testTitle);
}

/**
 * Naxçıvan MR Regional Statistika və Reytinq Hesabatının 2 Vərəqli Excel (.xlsx) İxracı (Tələb 14)
 */
export function exportRegionalStatsToExcel(
  districts: any[],
  schools: any[],
  selectedPeriod: string = 'Bütün Monitorinqlər',
  students: any[] = []
) {
  const wb = XLSX.utils.book_new();

  // Vərəq 1: Rayonlararası Reytinq Cədvəli
  const districtsData = districts.map((d, idx) => ({
    'NMR Reytinqi': d.nmrRank > 0 ? d.nmrRank : idx + 1,
    'Rayon / Şəhər': d.name,
    'Məktəb Sayı': d.schoolsCount,
    'İştirakçı Məktəblər': d.participatingSchoolsCount || 0,
    'İştirakçı Şagird': d.studentsCount,
    'Test Sayı': d.totalTestsTaken || 0,
    'Orta Bal (%)': `${d.overallScore}%`,
    'Müvəffəqiyyət Faizi (%)': `${d.successRate || 0}%`,
    'IV sinif (%)': `${d.gradeScores?.['IV sinif'] || '-'}%`,
    'VI sinif (%)': `${d.gradeScores?.['VI sinif'] || '-'}%`,
    'IX sinif (%)': `${d.gradeScores?.['IX sinif'] || '-'}%`,
    'XI sinif (%)': `${d.gradeScores?.['XI sinif'] || '-'}%`,
    'Lider Məktəb': typeof d.topSchool === 'object' ? `${d.topSchool?.name || ''} (${d.topSchool?.score || 0}%)` : d.topSchool
  }));

  const wsDistricts = XLSX.utils.json_to_sheet(districtsData);
  XLSX.utils.book_append_sheet(wb, wsDistricts, 'Rayonlararası Reytinq');

  // Vərəq 2: Məktəblərin Reytinq Cədvəli
  const schoolsData = schools.map((s, idx) => ({
    'NMR Sırası': s.nmrRank || idx + 1,
    'Rayon Sırası': s.districtRank || '-',
    'Rayon': s.district,
    'Məktəb': s.name,
    'UTİS Kodu': s.utisCode || '-',
    'İştirakçı Şagird': s.studentsCount,
    'Test Sayı': s.totalTestsTaken || 0,
    'Orta Bal (%)': `${s.overallScore}%`,
    'Müvəffəqiyyət Faizi (%)': `${s.successRate || 0}%`,
    'IV sinif (%)': `${s.gradeScores?.['IV sinif'] || '-'}%`,
    'VI sinif (%)': `${s.gradeScores?.['VI sinif'] || '-'}%`,
    'IX sinif (%)': `${s.gradeScores?.['IX sinif'] || '-'}%`,
    'XI sinif (%)': `${s.gradeScores?.['XI sinif'] || '-'}%`
  }));

  const wsSchools = XLSX.utils.json_to_sheet(schoolsData);
  XLSX.utils.book_append_sheet(wb, wsSchools, 'Məktəblərin Reytinqi');

  // Vərəq 3: Şagirdlərin Reytinq Cədvəli (Əgər varsa)
  if (students && students.length > 0) {
    const studentsData = students.map((st, idx) => ({
      'NMR Sırası': st.nmrRank || idx + 1,
      'Rayon Sırası': st.districtRank || '-',
      'Məktəb Sırası': st.schoolRank || '-',
      'Şagirdin Adı və Soyadı': st.fullName,
      'Sinfi': st.grade,
      'UTİS Kodu': st.utisCode || '-',
      'Rayon': st.district,
      'Məktəb': st.school,
      'İştirak Test Sayı': st.testsCount,
      'Toplanan Bal': st.totalScore,
      'Orta Faiz (%)': `${st.avgPercentage}%`,
      'Düzgün Cavab Faizi (%)': `${st.accuracyPercentage}%`
    }));
    const wsStudents = XLSX.utils.json_to_sheet(studentsData);
    XLSX.utils.book_append_sheet(wb, wsStudents, 'Şagirdlərin Reytinqi');
  }

  const fileName = `Naxcivan_MR_Regional_Statistika_${selectedPeriod.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

/**
 * Naxçıvan MR Sınaq İmtahanı Nəticələrinin Excel-ə (.xlsx) İxracı (Tələb 11)
 */
export function exportMinistryExamResultsToExcel(
  results: any[],
  examTitle: string = 'Sınaq İmtahanı',
  grade: string = 'Bütün Siniflər'
) {
  if (!results || results.length === 0) {
    alert('İxrac etmək üçün heç bir nəticə mövcud deyil.');
    return;
  }

  const wb = XLSX.utils.book_new();

  const excelRows = results.map((r, idx) => {
    let netVal = r.total_net;
    let fatherName = r.father_name || '';
    let pctVal = r.percentage;
    let subs = Array.isArray(r.subjects) ? r.subjects : [];
    if (r.details_json) {
      try {
        const parsedDetails = typeof r.details_json === 'string' ? JSON.parse(r.details_json) : r.details_json;
        if (netVal === undefined || netVal === null) netVal = parsedDetails?.total_net;
        if (!fatherName && parsedDetails?.father_name) fatherName = parsedDetails.father_name;
        if (pctVal === undefined || pctVal === null) pctVal = parsedDetails?.percentage;
        if (!subs.length && Array.isArray(parsedDetails?.subjects)) subs = parsedDetails.subjects;
      } catch { }
    }
    if ((pctVal === undefined || pctVal === null) && typeof r.score === 'number') {
      pctVal = Math.round((r.score / 300) * 1000) / 10;
    }

    const anaDili = subs.find((s: any) => {
      const n = (s.subject || '').toLowerCase();
      return n.includes('ana') || n.includes('azərb') || n.includes('azerb');
    });
    const riyaz = subs.find((s: any) => {
      const n = (s.subject || '').toLowerCase();
      return n.includes('riyaz') || n.includes('math');
    });
    const xarici = subs.find((s: any) => {
      const n = (s.subject || '').toLowerCase();
      return n.includes('xarici') || n.includes('ingilis') || n.includes('rus') || n.includes('dil');
    });

    const isFound = r.status === 'found';
    const subVal = (sub: any, field: 'correct' | 'wrong' | 'score' | 'percentage') => {
      if (!isFound || !sub || sub[field] === null || sub[field] === undefined) return '—';
      return field === 'percentage' ? `${sub[field]}%` : sub[field];
    };

    return {
      '№': idx + 1,
      'Adı': r.student_name || '—',
      'Soyadı': r.student_surname || '—',
      'Ata adı': fatherName || '—',
      'UTİS kodu': r.utis_code || '—',
      'AZ Düz': subVal(anaDili, 'correct'),
      'AZ Səhv': subVal(anaDili, 'wrong'),
      'AZ Bal': subVal(anaDili, 'score'),
      'Riy Düz': subVal(riyaz, 'correct'),
      'Riy Səhv': subVal(riyaz, 'wrong'),
      'Riy Bal': subVal(riyaz, 'score'),
      'Xarici dil Düz': subVal(xarici, 'correct'),
      'Xarici dil Səhv': subVal(xarici, 'wrong'),
      'Xarici dil Bal': subVal(xarici, 'score'),
      'Ümumi bal': isFound && r.score !== null && r.score !== undefined ? r.score : '—',
      'Ümumi faiz': isFound && pctVal !== null && pctVal !== undefined ? `${pctVal}%` : '—',
      'Status': isFound ? 'Tapıldı' : r.status === 'not_found' ? 'Tapılmadı' : r.status === 'no_utis' ? 'UTİS yoxdur' : 'Xəta'
    };
  });

  const ws = XLSX.utils.json_to_sheet(excelRows);

  ws['!cols'] = [
    { wch: 5 },  // №
    { wch: 15 }, // Adı
    { wch: 17 }, // Soyadı
    { wch: 17 }, // Ata adı
    { wch: 13 }, // UTİS
    { wch: 8 }, { wch: 8 }, { wch: 8 }, // AZ
    { wch: 8 }, { wch: 8 }, { wch: 8 }, // Riy
    { wch: 13 }, { wch: 13 }, { wch: 13 }, // Xarici dil
    { wch: 11 }, // Ümumi bal
    { wch: 11 }, // Ümumi faiz
    { wch: 13 }, // Status
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Sınaq Nəticələri');

  const cleanExamName = (examTitle || 'Sinaq').replace(/[^a-zA-Z0-9_\u00C0-\u024F\u0400-\u04FF]/g, '_').slice(0, 30);
  const fileName = `Sinaq_Netice_${cleanExamName}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
