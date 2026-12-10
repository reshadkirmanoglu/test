// src/lib/admissionsAnalytics.ts
// EDUNEX Abituriyent Qəbul Statistikası Hesablama Mühərriki
// 11 illik təhsil (Ali məktəb, Kollec, Ümumi Unikal) və 9 illik təhsil (Kollec)
// Real Nazirlik bazası (MinistryExamResults və Məktəblər) əsasında hesablanır

import { Admissions11Record, Admissions9Record } from '../types/ratings';
import { REAL_ADMISSIONS_DATA } from './admissionsRealData';

/**
 * 11 illik təhsil üzrə məktəblərin qəbul statistikası (Tələb 7.1)
 * Real məlumat bazası göstəriciləri (2026 və 2025 illəri)
 */
export function getAdmissions11Stats(
  year: string = '2026',
  filterDistrict: string = 'all',
  searchQuery: string = ''
): Admissions11Record[] {
  // 1. İlə uyğun real məlumat toplusunu seçirik
  const source = year === '2025' ? REAL_ADMISSIONS_DATA.stats11_2025 : REAL_ADMISSIONS_DATA.stats11_2026;
  const prevMap = new Map<string, typeof REAL_ADMISSIONS_DATA.stats11_2025[0]>();
  
  if (year === '2026') {
    REAL_ADMISSIONS_DATA.stats11_2025.forEach(r => prevMap.set(r.schoolId, r));
  }

  // 2. Klonlayırıq və dinamikanı hesablayırıq
  let list: Admissions11Record[] = source.map((item, idx) => {
    let diffRate: number | undefined = undefined;
    let prevYearRate: number | undefined = undefined;

    if (year === '2026' && prevMap.has(item.schoolId)) {
      const prev = prevMap.get(item.schoolId)!;
      prevYearRate = prev.totalAdmitRate;
      diffRate = parseFloat((item.totalAdmitRate - prev.totalAdmitRate).toFixed(1));
    }

    return {
      ...item,
      rank: idx + 1,
      diffRate,
      prevYearRate
    };
  });

  // 3. Rayon filtri
  if (filterDistrict && filterDistrict !== 'all') {
    const fDist = filterDistrict.toLowerCase();
    list = list.filter(r => r.district.toLowerCase().includes(fDist));
  }

  // 4. Axtarış filtri
  if (searchQuery && searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    list = list.filter(r => 
      r.schoolName.toLowerCase().includes(q) || 
      r.district.toLowerCase().includes(q)
    );
  }

  // 5. Sıralama: Ən yüksək ümumi qəbul faizinə görə
  list.sort((a, b) => b.totalAdmitRate - a.totalAdmitRate || b.uniqueTotalAdmittedCount - a.uniqueTotalAdmittedCount);

  // 6. Sıra nömrələməsi
  return list.map((r, idx) => ({
    ...r,
    rank: idx + 1
  }));
}

/**
 * 9 illik təhsil üzrə kollec qəbul statistikası (Tələb 7.2)
 * 9-cu sinif və 11-ci sinif QƏTİYYƏN bir-birinə qarışdırılmır.
 * 4,442 real şagirdin rəsmi imtahan nəticələri əsasında hesablanmışdır.
 */
export function getAdmissions9Stats(
  year: string = '2026',
  filterDistrict: string = 'all',
  searchQuery: string = ''
): Admissions9Record[] {
  // 1. İlə uyğun real 9-cu sinif nəticələrini seçirik
  const source = year === '2025' ? REAL_ADMISSIONS_DATA.stats9_2025 : REAL_ADMISSIONS_DATA.stats9_2026;
  const prevMap = new Map<string, typeof REAL_ADMISSIONS_DATA.stats9_2025[0]>();

  if (year === '2026') {
    REAL_ADMISSIONS_DATA.stats9_2025.forEach(r => prevMap.set(r.schoolId, r));
  }

  // 2. Klonlayırıq və dinamikanı hesablayırıq
  let list: Admissions9Record[] = source.map((item, idx) => {
    let diffRate: number | undefined = undefined;
    let prevYearRate: number | undefined = undefined;

    if (year === '2026' && prevMap.has(item.schoolId)) {
      const prev = prevMap.get(item.schoolId)!;
      prevYearRate = prev.collegeAdmitRate;
      diffRate = parseFloat((item.collegeAdmitRate - prev.collegeAdmitRate).toFixed(1));
    }

    return {
      ...item,
      rank: idx + 1,
      diffRate,
      prevYearRate
    };
  });

  // 3. Rayon filtri
  if (filterDistrict && filterDistrict !== 'all') {
    const fDist = filterDistrict.toLowerCase();
    list = list.filter(r => r.district.toLowerCase().includes(fDist));
  }

  // 4. Axtarış filtri
  if (searchQuery && searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    list = list.filter(r => 
      r.schoolName.toLowerCase().includes(q) || 
      r.district.toLowerCase().includes(q)
    );
  }

  // 5. Sıralama: Ən yüksək kollec qəbul faizinə görə
  list.sort((a, b) => b.collegeAdmitRate - a.collegeAdmitRate || b.collegeAdmittedCount - a.collegeAdmittedCount);

  // 6. Sıra nömrələməsi
  return list.map((r, idx) => ({
    ...r,
    rank: idx + 1
  }));
}

/**
 * Canlı API sorğusu (Server aktiv olduqda dinamik yeniləmə üçün)
 */
export async function fetchAdmissionsStatsFromApi(
  year: string = '2026',
  grade: '11' | '9' = '11',
  district: string = 'all',
  search: string = ''
): Promise<(Admissions11Record | Admissions9Record)[]> {
  try {
    const url = `/api/admissions-stats?year=${encodeURIComponent(year)}&grade=${encodeURIComponent(grade)}&district=${encodeURIComponent(district)}&search=${encodeURIComponent(search)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('API request failed');
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      return json.data.map((r: any, idx: number) => ({ ...r, rank: idx + 1 }));
    }
  } catch {
    // API əlçatan olmadıqda yerli real bazadan dərhal oxuyur
  }
  return grade === '9' 
    ? getAdmissions9Stats(year, district, search)
    : getAdmissions11Stats(year, district, search);
}
