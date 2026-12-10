// Dev-only: 8 sample marketplace tests in the LOCAL database, one per cover image.
// Owned by the demo teacher created by scripts/seed-sample-accounts.mjs.
// Run: node scripts/seed-sample-tests.mjs
import { db } from '../server/db.js';

const TEACHER_ID = 'usr-demo-t1';
const now = new Date().toISOString();

const SAMPLES = [
  { key: 'fizika', title: 'Fizika sınaq imtahanı', subject: 'Fizika', grade: '11-ci sinif' },
  { key: 'kimya', title: 'Kimya sınaq imtahanı', subject: 'Kimya', grade: '11-ci sinif' },
  { key: 'edebiyyat', title: 'Ədəbiyyat sınaq imtahanı', subject: 'Ədəbiyyat', grade: '11-ci sinif' },
  { key: 'cografiya', title: 'Coğrafiya sınaq imtahanı', subject: 'Coğrafiya', grade: '11-ci sinif' },
  { key: 'buraxilis-9', title: '9-cu sinif buraxılış', subject: 'Ana dili & Riyaziyyat', grade: '9-cu sinif' },
  { key: 'riyaziyyat-9', title: 'Riyaziyyat — 9-cu sinif sınağı', subject: 'Riyaziyyat', grade: '9-cu sinif' },
  { key: 'tarix-cografiya-11', title: '11-ci sinif blok sınağı', subject: 'Tarix və Coğrafiya', grade: '11-ci sinif' },
  { key: 'azerbaycan-dili-9', title: 'Azərbaycan dili — 9-cu sinif sınağı', subject: 'Azərbaycan dili', grade: '9-cu sinif' },
];

const insert = db.prepare(`
  INSERT OR IGNORE INTO Tests (
    id, teacher_id, title, exam_model, grade_group, subject, topic,
    duration_minutes, total_questions, total_points, status, test_type,
    is_paid, price_azn, created_at, updated_at
  ) VALUES (?, ?, ?, 'DİM', ?, ?, NULL, 45, 0, 100, 'published', 'standard', 1, 5, ?, ?)
`);

// Hər mövzu üçün 3 növ sınaq: buraxılış, blok sınağı, DİM model imtahanı
const VARIANTS = [
  { key: 'buraxilis', suffix: 'buraxılış' },
  { key: 'blok', suffix: 'blok sınağı' },
  { key: 'dim', suffix: 'DİM model imtahanı' },
];

for (const s of SAMPLES) {
  for (const v of VARIANTS) {
    const id = `sample-test-${s.key}-${v.key}`;
    const title = `${s.subject} — ${s.grade} ${v.suffix}`;
    insert.run(id, TEACHER_ID, title, s.grade, s.subject, now, now);
    console.log(`${title}  ->  ${id}`);
  }
}
