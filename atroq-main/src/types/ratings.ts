// src/types/ratings.ts
// EDUNEX Vahid Reytinq və Qəbul Statistikası Tipləri

export type RatingCategoryType =
  | 'schools'
  | 'students'
  | 'teachers'
  | 'districts'
  | 'cities'
  | 'exams'
  | 'monitorings'
  | 'other'
  | 'admissions';

export interface RatingNavigationState {
  tab: string;
  category?: RatingCategoryType;
  params?: Record<string, string>;
  searchQuery?: string;
  selectedYear?: string;
  selectedDistrict?: string;
  selectedSchool?: string;
  selectedGrade?: string;
  selectedSubject?: string;
  page?: number;
}

// 1. Məktəblər Üzrə Reytinq
export interface SchoolRankingRow {
  rank: number;
  schoolId: string;
  schoolName: string;
  district: string;
  isCity: boolean;
  type: string;
  participantCount: number;
  avgScore: number;
  successRate: number; // Müvəffəqiyyət faizi
  qualityRate: number; // Keyfiyyət faizi
  examCount: number;
  bestSubject: string;
}

// 2. Şagirdlər Üzrə Reytinq
export interface StudentRankingRow {
  rank: number;
  studentId: string;
  utisCode: string;
  fullName: string;
  schoolName: string;
  district: string;
  grade: string;
  examTitle: string;
  subject?: string;
  score: number;
  maxScore: number;
  percentage: number;
  correctCount?: number;
  incorrectCount?: number;
  category: 'olympiad' | 'monitoring' | 'entrance' | 'internal';
}

// 3. Müəllimlər Üzrə Reytinq
export interface TeacherRankingRow {
  rank: number;
  teacherId: string;
  fullName: string;
  subject: string;
  schoolName: string;
  district: string;
  studentCount: number;
  avgScore: number;
  successRate: number;
  topScore: number;
}

// 4. Rayonlar Üzrə Reytinq
export interface DistrictRankingRow {
  rank: number;
  districtId: string;
  districtName: string;
  center: string;
  schoolCount: number;
  studentCount: number;
  avgScore: number;
  successRate: number;
  qualityRate: number;
}

// 5. Şəhərlər Üzrə Reytinq
export interface CityRankingRow {
  rank: number;
  cityId: string;
  cityName: string;
  region: string;
  schoolCount: number;
  studentCount: number;
  avgScore: number;
  successRate: number;
  qualityRate: number;
}

// 6. İmtahanlar Üzrə Reytinq
export interface ExamRankingSummary {
  examId: string;
  title: string;
  examType: string;
  date: string;
  grade: string;
  subject: string;
  participantCount: number;
  avgScore: number;
  maxPossibleScore: number;
  topScore: number;
  participatingSchoolsCount: number;
}

// 7. Monitorinqlər Üzrə Reytinq
export interface MonitoringRankingSummary {
  monitoringId: string;
  title: string;
  stageIndex: 1 | 2 | 3;
  date: string;
  grade: string;
  subject: string;
  participantCount: number;
  avgScore: number;
  maxPossibleScore: number;
  topScore: number;
  avgPercentage: number;
  participatingSchoolsCount: number;
  participatingDistrictsCount: number;
}

// 8. Digər Reytinqlər (Olimpiada, Lisey qəbul)
export interface OtherRankingRow {
  rank: number;
  id: string;
  fullName: string;
  schoolName: string;
  district: string;
  competitionName: string;
  category: string;
  award: 'Qızıl' | 'Gümüş' | 'Bürünc' | 'Həvəsləndirici' | 'Qəbul oldu';
  score: number;
  percentage: number;
}

// 9. Abituriyent Qəbul Statistikası (11-ci sinif)
export interface Admissions11Record {
  rank: number;
  schoolId: string;
  schoolName: string;
  district: string;
  graduatesCount: number;          // 11-ci sinif məzunların sayı
  examParticipantsCount: number;   // İmtahan iştirakçılarının sayı
  heAdmittedCount: number;         // Ali məktəbə qəbul olanlar
  collegeAdmittedCount: number;    // Kollecə qəbul olanlar
  dualAdmittedCount: number;       // Həm ali, həm kollecə qəbul olanlar (ortaq)
  uniqueTotalAdmittedCount: number;// Unikal qəbul olanlar (Eyni şagird 2 dəfə sayılmır)
  heAdmitRate: number;             // Ali məktəbə qəbul faizi (%)
  collegeAdmitRate: number;        // Kollecə qəbul faizi (%)
  totalAdmitRate: number;          // Ümumi unikal qəbul faizi (%) = unikal / məzunlar * 100
  year: string;
  diffRate?: number;               // Əvvəlki ilə müqayisədə artım/azalma faizi
  prevYearRate?: number;           // Əvvəlki ilin qəbul faizi
}

// 10. Abituriyent Qəbul Statistikası (9-cu sinif kollec)
export interface Admissions9Record {
  rank: number;
  schoolId: string;
  schoolName: string;
  district: string;
  graduatesCount: number;          // 9-cu sinif məzunların sayı
  examParticipantsCount: number;   // İmtahan iştirakçılarının sayı
  collegeAdmittedCount: number;    // Kollecə qəbul olanlar
  collegeAdmitRate: number;        // Kollecə qəbul faizi (%) = kollec / məzunlar * 100
  year: string;
  diffRate?: number;               // Əvvəlki ilə müqayisədə artım/azalma faizi
  prevYearRate?: number;           // Əvvəlki ilin qəbul faizi
}
