export type AssessmentCategory = 'imtahan' | 'sinaq' | 'test';
export type DifficultyLevel = 'Asan' | 'Orta' | 'Çətin';

export const ASSESSMENT_CATEGORY_TABS: Array<{
  id: 'all' | AssessmentCategory;
  label: string;
  shortDesc: string;
}> = [
  { id: 'all', label: 'Hamısı', shortDesc: 'Bütün qiymətləndirmələr' },
  { id: 'imtahan', label: 'İmtahanlar', shortDesc: 'Buraxılış, Blok, RFO və rəsmi imtahanlar' },
  { id: 'sinaq', label: 'Sınaq İmtahanları', shortDesc: 'Ümumi və OMR sınaq imtahanları' },
  { id: 'test', label: 'Testlər', shortDesc: 'Mövzu, KSQ/BSQ və gündəlik testlər' },
];

export const DIFFICULTY_LEVELS: Array<'Hamısı' | DifficultyLevel> = [
  'Hamısı',
  'Asan',
  'Orta',
  'Çətin',
];

export function classifyAssessmentCategory(test: any): AssessmentCategory {
  if (test?.assessment_category === 'imtahan' || test?.assessment_category === 'sinaq' || test?.assessment_category === 'test') {
    return test.assessment_category;
  }
  const haystack = `${test?.title || ''} ${test?.exam_model || ''} ${test?.topic || ''}`.toLowerCase();
  if (
    haystack.includes('sınaq') ||
    haystack.includes('sinaq') ||
    test?.test_type === 'omr' ||
    test?.test_mode === 'answered'
  ) {
    return 'sinaq';
  }
  if (
    haystack.includes('buraxılış') ||
    haystack.includes('buraxilis') ||
    haystack.includes('blok') ||
    haystack.includes('qəbul') ||
    haystack.includes('qebul') ||
    haystack.includes('olimpiada') ||
    haystack.includes('rfo') ||
    haystack.includes('miq') ||
    haystack.includes('sertifikasiya') ||
    haystack.includes('imtahan')
  ) {
    return 'imtahan';
  }
  return 'test';
}

export function getAssessmentCategoryLabel(cat: AssessmentCategory): string {
  if (cat === 'imtahan') return 'İmtahan';
  if (cat === 'sinaq') return 'Sınaq imtahanı';
  return 'Test';
}

export function deriveTestDifficulty(test: any): DifficultyLevel {
  const explicit = String(test?.difficulty || '').trim();
  if (explicit === 'Asan' || explicit === 'Orta' || explicit === 'Çətin') {
    return explicit;
  }
  const haystack = `${test?.title || ''} ${test?.exam_model || ''} ${test?.topic || ''}`.toLowerCase();
  if (
    haystack.includes('çətin') ||
    haystack.includes('cetin') ||
    haystack.includes('olimpiada') ||
    haystack.includes('rfo') ||
    haystack.includes('blok') ||
    haystack.includes('qəbul')
  ) {
    return 'Çətin';
  }
  if (
    haystack.includes('asan') ||
    haystack.includes('başlanğıc') ||
    haystack.includes('ksq') ||
    Number(test?.total_questions || 0) <= 5
  ) {
    return 'Asan';
  }
  return 'Orta';
}

export function deriveTestTopic(test: any): string {
  const raw = String(test?.topic || '').trim();
  if (raw && raw.toLowerCase() !== 'ümumi') return raw;
  const model = String(test?.exam_model || '').trim();
  if (model) return model;
  return 'Ümumi mövzu';
}
