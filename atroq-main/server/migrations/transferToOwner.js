// Birdəfəlik miqrasiya: bütün demo / test hesablarının məzmunu sahibin hesabına keçir,
// demo və test müəllim/şagird hesabları silinir. Admin hesabı qalır.
// Server hər başlayanda yoxlanılır, amma yalnız bir dəfə işləyir (AppMigrations cədvəli).
// Sahibin hesabı hələ yoxdursa, heç nə etmir və növbəti başlanğıcda yenidən yoxlayır.
import path from 'node:path';
import { db } from '../db.js';
import { dataDir } from '../dataPaths.js';

const MIGRATION_ID = 'transfer-to-owner-2026-12';
const OWNER_EMAIL = 'tresadoglu@gmail.com';
const DEMO_EMAIL_SQL = "(LOWER(email) LIKE '%@edunex.az' OR LOWER(email) LIKE '%@demo.bilora.az')";

// Sahibliyi göstərən sütunlar: bunlar sahibin hesabına keçir
const OWNED = [
  ['Tests', 'teacher_id'],
  ['Questions', 'teacher_id'],
  ['QuestionBanks', 'teacher_id'],
  ['Classes', 'teacher_id'],
  ['Students', 'teacher_id'],
  ['EducationalMedia', 'teacher_id'],
  ['VideoLessons', 'teacher_id'],
  ['SteamProjects', 'teacher_id'],
  ['SteamCompetitions', 'created_by'],
  ['RfoTests', 'created_by'],
];

const hasColumn = (table, col) => {
  try {
    return db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === col);
  } catch {
    return false;
  }
};

export function transferToOwnerDone() {
  try {
    return Boolean(db.prepare('SELECT id FROM AppMigrations WHERE id = ?').get(MIGRATION_ID));
  } catch {
    return false;
  }
}

export function runTransferToOwner() {
  db.exec('CREATE TABLE IF NOT EXISTS AppMigrations (id TEXT PRIMARY KEY, ran_at TEXT NOT NULL, summary TEXT)');
  if (transferToOwnerDone()) return;

  const owner = db.prepare('SELECT id, role FROM Users WHERE LOWER(email) = ?').get(OWNER_EMAIL);
  if (!owner) {
    console.log(`[Miqrasiya] ${MIGRATION_ID}: sahib hesabı hələ yoxdur, gözlənilir.`);
    return;
  }

  // 1) Ehtiyat nüsxə
  const backup = path.join(dataDir, `backup-before-transfer-${Date.now()}.sqlite`);
  db.exec(`VACUUM INTO '${backup.replace(/'/g, "''")}'`);

  const demo = db.prepare(`SELECT id, role FROM Users WHERE ${DEMO_EMAIL_SQL} AND id <> ?`).all(owner.id);
  const demoIds = demo.map((u) => u.id);
  const removeIds = demo.filter((u) => u.role === 'teacher' || u.role === 'student').map((u) => u.id);
  const summary = { backup: path.basename(backup), moved: {}, deleted_users: 0 };

  db.exec('BEGIN');
  try {
    // Testlərin sahibi müəllim olmalıdır
    if (owner.role === 'student') db.prepare("UPDATE Users SET role = 'teacher' WHERE id = ?").run(owner.id);

    if (demoIds.length) {
      const ph = demoIds.map(() => '?').join(',');
      for (const [table, col] of OWNED) {
        if (!hasColumn(table, col)) continue;
        const r = db.prepare(`UPDATE ${table} SET ${col} = ? WHERE ${col} IN (${ph})`).run(owner.id, ...demoIds);
        if (r.changes) summary.moved[table] = r.changes;
      }
    }
    if (removeIds.length) {
      const ph = removeIds.map(() => '?').join(',');
      // Nəticələr qalır, yalnız silinən hesabla əlaqə kəsilir
      if (hasColumn('TestSessions', 'student_id')) db.prepare(`UPDATE TestSessions SET student_id = NULL WHERE student_id IN (${ph})`).run(...removeIds);
      summary.deleted_users = db.prepare(`DELETE FROM Users WHERE id IN (${ph})`).run(...removeIds).changes;
    }
    db.prepare('INSERT INTO AppMigrations (id, ran_at, summary) VALUES (?, ?, ?)').run(MIGRATION_ID, new Date().toISOString(), JSON.stringify(summary));
    db.exec('COMMIT');
    console.log(`[Miqrasiya] ${MIGRATION_ID} tamamlandı: ${JSON.stringify(summary)}`);
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(`[Miqrasiya] ${MIGRATION_ID} alınmadı, dəyişiklik edilmədi: ${err.message}`);
  }
}
