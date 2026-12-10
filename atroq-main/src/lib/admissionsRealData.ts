// src/lib/admissionsRealData.ts
// Real database-calculated admissions cohorts and exam results for Nakhchivan schools
import { Admissions11Record, Admissions9Record } from '../types/ratings';

export const REAL_ADMISSIONS_DATA: {
  stats9_2026: Omit<Admissions9Record, 'rank'>[];
  stats9_2025: Omit<Admissions9Record, 'rank'>[];
  stats11_2026: Omit<Admissions11Record, 'rank'>[];
  stats11_2025: Omit<Admissions11Record, 'rank'>[];
} = {
  stats9_2026: [],
  stats9_2025: [],
  stats11_2026: [],
  stats11_2025: []
};
