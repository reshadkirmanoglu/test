// server/importBundledData.js
// Bir dəfəlik idxal: server/import/local-data.json (lokal bazadan çıxarılmış testlər,
// suallar, hesablar və nəticələr) canlı bazaya əlavə olunur. Mövcud sətirlər dəyişdirilmir
// (INSERT OR IGNORE). Faylın hash-i SystemSettings-də saxlanılır, eyni fayl ikinci dəfə idxal olunmur.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, 'import', 'local-data.json');
const ORDER = ['Users', 'Questions', 'Tests', 'TestQuestions', 'ShareLinks', 'TestSessions', 'StudentAnswers'];

export function importBundledData() {
  if (!fs.existsSync(FILE)) return null;
  const raw = fs.readFileSync(FILE);
  const hash = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
  const key = `bundled_import_${hash}`;

  const done = db.prepare('SELECT value_json FROM SystemSettings WHERE key = ?').get(key);
  if (done) return null;

  const { tables } = JSON.parse(raw.toString('utf8'));
  const report = {};
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN');
  try {
    for (const table of ORDER) {
      const rows = tables[table] || [];
      if (!rows.length) continue;
      const liveCols = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name));
      let added = 0;
      for (const row of rows) {
        const cols = Object.keys(row).filter((c) => liveCols.has(c));
        const stmt = db.prepare(
          `INSERT OR IGNORE INTO ${table} (${cols.map((c) => `"${c}"`).join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
        );
        added += Number(stmt.run(...cols.map((c) => row[c])).changes || 0);
      }
      report[table] = `${added}/${rows.length}`;
    }
    db.prepare('INSERT OR REPLACE INTO SystemSettings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      key,
      JSON.stringify({ report }),
      new Date().toISOString(),
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    console.error('[Import] Xəta, heç nə dəyişdirilmədi:', err.message);
    return { error: err.message };
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
  console.log('[Import] Lokal məlumat idxal olundu:', report);
  return report;
}
