// src/types/statisticalData.ts
// EDUNEX Statistik Məlumatlar, Excel İdxalı və Rayon Müqayisəsi Tipləri

export type InstitutionType = 'orta' | 'ali';

export type MetricType = 
  | 'qebul_faizi' 
  | 'mezun_sayi' 
  | 'sagird_sayi' 
  | 'istirakci_sayi' 
  | 'orta_bal';

export interface StatisticalRecord {
  id: string;
  institution_id: string;
  institution_name: string;
  institution_type: InstitutionType;
  district: string;
  year: string;
  metric_type: MetricType;
  metric_label: string;
  total_count: number;
  sub_count_1: number;
  sub_count_2: number;
  calculated_rate: number;
  details_json?: string;
  created_at: string;
  updated_at: string;
  rank?: number;
}

export interface DistrictSummary {
  institutionsCount: number;
  totalCount: number;
  subCount1: number;
  subCount2: number;
  weightedRate: number;
  rankAcrossRepublic: number;
  totalDistricts: number;
}

export interface ChartBarItem {
  rank: number;
  id: string;
  name: string;
  shortName: string;
  totalCount: number;
  subCount1: number;
  calculatedRate: number;
  isTop: boolean;
  isBottom: boolean;
  colorClass: string;
}

export interface DistrictComparisonItem {
  rank: number;
  district: string;
  institutionsCount: number;
  totalCount: number;
  subCount1: number;
  subCount2: number;
  weightedRate: number;
}

export interface ValidationIssue {
  row: number;
  column: string;
  level: 'error' | 'warning';
  message: string;
}

export interface ExcelValidationResult {
  success: boolean;
  fileName: string;
  totalRows: number;
  validRowsCount: number;
  errorCount: number;
  warningCount: number;
  issues: ValidationIssue[];
  previewRows: any[];
  allValidRows: any[];
}

export interface ImportHistoryItem {
  id: string;
  file_name: string;
  institution_type: InstitutionType;
  year: string;
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  mode: 'replace' | 'append';
  imported_by: string;
  created_at: string;
}
