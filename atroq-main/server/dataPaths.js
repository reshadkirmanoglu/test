// server/dataPaths.js
// Where the app keeps data that must survive deploys (SQLite database, uploaded files).
//
// Hostinger builds every deploy into a new folder (.../hbuilds/versions/<id>/nodejs),
// so anything written next to the code is lost on the next deploy. Resolution order:
//   1. DATA_DIR env variable, if set.
//   2. On Hostinger (code under /hbuilds/): <domain folder>/bilora-data, outside the
//      deploy folder and outside public_html.
//   3. Local development: server/data (unchanged behaviour).
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HBUILDS_MARKER = `${path.sep}hbuilds${path.sep}`;

export const legacyDataDir = path.join(__dirname, 'data');
export const legacyUploadsDir = path.join(__dirname, '../public/uploads');

function resolveDataRoot() {
  const fromEnv = (process.env.DATA_DIR || '').trim();
  if (fromEnv) return { root: path.resolve(fromEnv), persistent: true, source: 'DATA_DIR' };

  const idx = __dirname.indexOf(HBUILDS_MARKER);
  if (idx !== -1) {
    return { root: path.join(__dirname.slice(0, idx), 'bilora-data'), persistent: true, source: 'hostinger' };
  }
  return { root: legacyDataDir, persistent: false, source: 'local' };
}

const resolved = resolveDataRoot();

export const dataDir = resolved.root;
export const dataDirSource = resolved.source;
export const uploadsDir = resolved.persistent ? path.join(resolved.root, 'uploads') : legacyUploadsDir;

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

// First boot with a persistent folder: carry over a database that still sits next to the
// code (e.g. local dev pointed at DATA_DIR), so nothing is lost when switching.
export function migrateLegacyDatabase(fileName) {
  const target = path.join(dataDir, fileName);
  if (!resolved.persistent || fs.existsSync(target)) return false;
  const legacy = path.join(legacyDataDir, fileName);
  if (!fs.existsSync(legacy)) return false;
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(legacy + suffix)) fs.copyFileSync(legacy + suffix, target + suffix);
  }
  return true;
}

// One-time recovery on Hostinger: before data lived in bilora-data, every deploy kept its own
// copy of the database and uploads inside .../hbuilds/versions/<id>/nodejs. Old version folders
// may still be on disk. On first boot this picks the old database with the most real rows,
// keeps a backup of the current one, and merges old upload files (covers, PDFs) that are missing.
// A marker file makes sure it runs only once.
function countRealRows(file) {
  const tmp = path.join(dataDir, `.probe-${process.pid}-${Date.now()}.sqlite`);
  try {
    for (const suffix of ['', '-wal', '-shm']) {
      if (fs.existsSync(file + suffix)) fs.copyFileSync(file + suffix, tmp + suffix);
    }
    const probe = new DatabaseSync(tmp);
    const count = (sql) => {
      try { return Number(probe.prepare(sql).get()?.n || 0); } catch { return 0; }
    };
    const rows = {
      users: count("SELECT COUNT(*) AS n FROM Users WHERE email NOT LIKE '%@demo.bilora.az' AND email NOT LIKE '%@edunex.az'"),
      students: count('SELECT COUNT(*) AS n FROM Students'),
      tests: count("SELECT COUNT(*) AS n FROM Tests WHERE teacher_id NOT LIKE 'usr-demo-%'"),
      questions: count('SELECT COUNT(*) AS n FROM Questions'),
    };
    probe.close();
    return { ...rows, score: rows.users + rows.students + rows.tests + rows.questions };
  } catch (err) {
    return { score: -1, error: String(err?.message || err) };
  } finally {
    for (const suffix of ['', '-wal', '-shm']) fs.rmSync(tmp + suffix, { force: true });
  }
}

function copyMissingFiles(fromDir, toDir) {
  let copied = 0;
  if (!fs.existsSync(fromDir)) return 0;
  for (const entry of fs.readdirSync(fromDir, { withFileTypes: true })) {
    const src = path.join(fromDir, entry.name);
    const dst = path.join(toDir, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(dst, { recursive: true });
      copied += copyMissingFiles(src, dst);
    } else if (entry.isFile() && !fs.existsSync(dst)) {
      fs.copyFileSync(src, dst);
      copied += 1;
    }
  }
  return copied;
}

export function recoverFromOldDeploys(fileName) {
  if (resolved.source !== 'hostinger') return null;
  const marker = path.join(dataDir, '.old-deploy-recovery.json');
  if (fs.existsSync(marker)) return null;

  const idx = __dirname.indexOf(HBUILDS_MARKER);
  const versionsDir = path.join(__dirname.slice(0, idx), 'hbuilds', 'versions');
  const currentVersion = __dirname.slice(idx + HBUILDS_MARKER.length).split(path.sep)[1];
  const report = { at: new Date().toISOString(), currentVersion, candidates: [], restored: null, uploadsCopied: 0 };

  try {
    const versions = fs.existsSync(versionsDir) ? fs.readdirSync(versionsDir) : [];
    for (const v of versions) {
      if (v === currentVersion) continue;
      const base = path.join(versionsDir, v, 'nodejs');
      const dbFile = path.join(base, 'server', 'data', fileName);
      if (fs.existsSync(dbFile)) {
        const stat = fs.statSync(dbFile);
        report.candidates.push({ version: v, file: dbFile, mtime: stat.mtime.toISOString(), ...countRealRows(dbFile) });
      }
      report.uploadsCopied += copyMissingFiles(path.join(base, 'public', 'uploads'), uploadsDir);
    }

    const target = path.join(dataDir, fileName);
    const current = fs.existsSync(target) ? countRealRows(target) : { score: 0 };
    report.current = current;
    const best = report.candidates
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score || b.mtime.localeCompare(a.mtime))[0];

    if (best && best.score > current.score) {
      if (fs.existsSync(target)) {
        const backup = `${target}.before-recovery-${Date.now()}`;
        for (const suffix of ['', '-wal', '-shm']) {
          if (fs.existsSync(target + suffix)) fs.renameSync(target + suffix, backup + suffix);
        }
        report.backup = backup;
      }
      for (const suffix of ['', '-wal', '-shm']) {
        if (fs.existsSync(best.file + suffix)) fs.copyFileSync(best.file + suffix, target + suffix);
      }
      report.restored = best.version;
    }
  } catch (err) {
    report.error = String(err?.message || err);
  }

  fs.writeFileSync(marker, JSON.stringify(report, null, 2));
  return report;
}
