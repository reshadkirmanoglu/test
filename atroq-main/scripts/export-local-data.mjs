// Lokal bazadan canlıya köçürüləcək məlumatı JSON-a çıxarır.
// İstifadə: node scripts/export-local-data.mjs [baza yolu]
// Nəticə: server/import/local-data.json (server ilk açılışda bir dəfə idxal edir)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';

const TABLES = ['Users', 'Questions', 'Tests', 'TestQuestions', 'ShareLinks', 'TestSessions', 'StudentAnswers'];
const src = process.argv[2] || 'server/data/edunex.sqlite';
const db = new DatabaseSync(src, { readOnly: true });
const out = { exportedAt: new Date().toISOString(), tables: {} };
for (const t of TABLES) out.tables[t] = db.prepare(`SELECT * FROM ${t}`).all().map((r) => ({ ...r }));
fs.mkdirSync('server/import', { recursive: true });
fs.writeFileSync('server/import/local-data.json', JSON.stringify(out));
console.log(Object.entries(out.tables).map(([t, r]) => `${t}: ${r.length}`).join(', '));
