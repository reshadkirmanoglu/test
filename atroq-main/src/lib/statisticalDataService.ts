// src/lib/statisticalDataService.ts
// EDUNEX Statistik Məlumat və İdxal Müştəri Xidməti

import {
  StatisticalRecord,
  DistrictSummary,
  ChartBarItem,
  DistrictComparisonItem,
  ExcelValidationResult,
  ImportHistoryItem,
  InstitutionType,
  MetricType
} from '../types/statisticalData';
import * as XLSX from 'xlsx';

export const statisticalService = {
  /**
   * Bütün statistik məlumatları və ümumi xülasəni əldə edir
   */
  async getDatasets(
    year: string = '2026',
    type: InstitutionType = 'orta',
    metric: MetricType | 'all' = 'qebul_faizi',
    district: string = 'all',
    search: string = ''
  ): Promise<{
    records: StatisticalRecord[];
    summary: DistrictSummary;
  }> {
    try {
      const url = `/api/statistics/datasets?year=${encodeURIComponent(year)}&type=${encodeURIComponent(type)}&metric=${encodeURIComponent(metric)}&district=${encodeURIComponent(district)}&search=${encodeURIComponent(search)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Məlumat yüklənmədi');
      const data = await res.json();
      return {
        records: (data.data || []).map((r: any, idx: number) => ({ ...r, rank: idx + 1 })),
        summary: data.summary || {
          institutionsCount: 0,
          totalCount: 0,
          subCount1: 0,
          subCount2: 0,
          weightedRate: 0,
          rankAcrossRepublic: 1,
          totalDistricts: 8
        }
      };
    } catch (err) {
      console.warn('API xətası, yerli ehtiyat çağırılır:', err);
      return {
        records: [],
        summary: {
          institutionsCount: 0,
          totalCount: 0,
          subCount1: 0,
          subCount2: 0,
          weightedRate: 0,
          rankAcrossRepublic: 1,
          totalDistricts: 8
        }
      };
    }
  },

  /**
   * Tək bir rayona aid dəqiq statistika, məktəblərin cədvəli və diaqram məlumatları
   * (Tələb 4: Hər rayon üçün ayrıca reytinq və diaqram səhifəsi)
   */
  async getDistrictStats(
    districtName: string,
    year: string = '2026',
    type: InstitutionType = 'orta',
    metric: MetricType | 'all' = 'qebul_faizi',
    search: string = ''
  ): Promise<{
    district: string;
    summary: DistrictSummary;
    chartData: ChartBarItem[];
    records: StatisticalRecord[];
    allDistrictsComparison: DistrictComparisonItem[];
  }> {
    const url = `/api/statistics/district/${encodeURIComponent(districtName)}?year=${encodeURIComponent(year)}&type=${encodeURIComponent(type)}&metric=${encodeURIComponent(metric)}&search=${encodeURIComponent(search)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Rayon statistikası yüklənə bilmədi');
    const json = await res.json();
    return {
      district: json.district,
      summary: json.summary,
      chartData: json.chartData || [],
      records: json.records || [],
      allDistrictsComparison: json.allDistrictsComparison || []
    };
  },

  /**
   * Rayonlararası Çoxlu Müqayisə (Tələb 6)
   */
  async getDistrictComparison(
    districts: string[],
    year: string = '2026',
    type: InstitutionType = 'orta',
    metric: MetricType | 'all' = 'qebul_faizi'
  ): Promise<{
    districts: DistrictComparisonItem[];
    schoolsBreakdown: StatisticalRecord[];
  }> {
    const dStr = districts.join(',');
    const url = `/api/statistics/district-comparison?districts=${encodeURIComponent(dStr)}&year=${encodeURIComponent(year)}&type=${encodeURIComponent(type)}&metric=${encodeURIComponent(metric)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Rayon müqayisəsi yüklənə bilmədi');
    const json = await res.json();
    return {
      districts: json.districts || [],
      schoolsBreakdown: json.schoolsBreakdown || []
    };
  },

  /**
   * Yüklənmiş faylların tarixçəsi (Tələb 1)
   */
  async getImportHistory(): Promise<ImportHistoryItem[]> {
    const res = await fetch('/api/statistics/import-history');
    if (!res.ok) throw new Error('Tarixçə yüklənə bilmədi');
    const json = await res.json();
    return json.history || [];
  },

  /**
   * Excel faylını yoxlama və ilkin baxış üçün göndərir (Tələb 1 & 9)
   */
  async uploadAndValidateExcel(
    fileBase64: string,
    fileName: string,
    institutionType: InstitutionType,
    year: string
  ): Promise<ExcelValidationResult> {
    const res = await fetch('/api/statistics/upload-excel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileBase64, fileName, institutionType, year })
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Excel faylı yoxlanıla bilmədi');
    return json;
  },

  /**
   * Yoxlanmış məlumatları bazaya təsdiq edir (Tələb 1 & 9)
   */
  async confirmImport(
    rows: any[],
    fileName: string,
    institutionType: InstitutionType,
    year: string,
    mode: 'replace' | 'append',
    adminName: string
  ): Promise<{ success: boolean; insertedCount: number; message: string }> {
    const res = await fetch('/api/statistics/confirm-import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows, fileName, institutionType, year, mode, adminName })
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Məlumatlar təsdiqlənə bilmədi');
    return json;
  },

  /**
   * Nümunəvi Excel Şablonunu Brauzerdə Yüklə (Tələb 2)
   */
  downloadTemplate(type: InstitutionType = 'orta') {
    let sampleData = [];
    if (type === 'ali') {
      sampleData = [
        {
          'Təhsil müəssisəsinin adı': 'Naxçıvan Dövlət Universiteti',
          'Müəssisə ID-si': 'ali-ndu',
          'Təhsil növü': 'ali',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 1850,
          'Qəbul olanlar': 1782,
          'Kollecə qəbul': 0,
          'Qəbul faizi': 96.3
        },
        {
          'Təhsil müəssisəsinin adı': 'Naxçıvan Müəllimlər İnstitutu',
          'Müəssisə ID-si': 'ali-nmi',
          'Təhsil növü': 'ali',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 520,
          'Qəbul olanlar': 494,
          'Kollecə qəbul': 0,
          'Qəbul faizi': 95.0
        },
        {
          'Təhsil müəssisəsinin adı': 'Naxçıvan Tibb Kolleci',
          'Müəssisə ID-si': 'ali-tibbkol',
          'Təhsil növü': 'ali',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 350,
          'Qəbul olanlar': 350,
          'Kollecə qəbul': 0,
          'Qəbul faizi': 100.0
        }
      ];
    } else {
      sampleData = [
        {
          'Təhsil müəssisəsinin adı': 'Naxçıvan şəhər 14 nömrəli tam orta məktəb',
          'Müəssisə ID-si': 'sch-nax-010',
          'Təhsil növü': 'orta',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 110,
          'Qəbul olanlar': 85,
          'Kollecə qəbul': 15,
          'Qəbul faizi': 90.9
        },
        {
          'Təhsil müəssisəsinin adı': 'Cəhri qəsəbə 1 nömrəli tam orta məktəb',
          'Müəssisə ID-si': 'sch-bab-005',
          'Təhsil növü': 'orta',
          'Rayon və ya şəhər': 'Babək rayonu',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 88,
          'Qəbul olanlar': 72,
          'Kollecə qəbul': 12,
          'Qəbul faizi': 95.5
        },
        {
          'Təhsil müəssisəsinin adı': 'Heydər Əliyev adına Hərbi Lisey',
          'Müəssisə ID-si': 'sch-nax-022',
          'Təhsil növü': 'orta',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 96,
          'Qəbul olanlar': 92,
          'Kollecə qəbul': 2,
          'Qəbul faizi': 97.9
        }
      ];
    }

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Statistika');
    const fileName = `BILORA_Statistika_Sablon_${type === 'ali' ? 'Ali_Tehsil' : 'Orta_Mekteb'}.xlsx`;
    XLSX.writeFile(wb, fileName);
  }
};
