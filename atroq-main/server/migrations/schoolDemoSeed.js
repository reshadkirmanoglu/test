// Birdəfəlik miqrasiya: nümunə məktəb məlumatları.
// 3 müəllim, hər birinə siniflər, hər sinfə şagirdlər, testlər (suallarla), nəticələr və cavablar.
// Əvvəlki təsadüfi adlı sınaq nəticələri və şagird qeydləri silinir. Əvvəlcə ehtiyat nüsxə götürülür.
// Parollar kodda saxlanılmır, yalnız scrypt hash-ləri.
import crypto from 'node:crypto';
import path from 'node:path';
import { db } from '../db.js';
import { dataDir } from '../dataPaths.js';

const MIGRATION_ID = 'school-demo-2026-12';
const DOMAIN = 'demo.bilora.az';
const SCHOOL = 'Bilora Nümunə Məktəbi';

const TEACHERS = [
  { id: 'usr-demo-aynur', email: `aynur.quliyeva@${DOMAIN}`, name: 'Aynur Quliyeva', subject: 'Riyaziyyat', match: ['riyaz', 'cəbr', 'həndəs'], classes: ['9A', '9B', '11A'], hash: 'scrypt$6ee74eca6419906c253354462d002dd6$95b25de06de12cd2307b5187793b8f606424c84e78c3660d2b6ef37107ba164f2d8ba1d4d340044a8b013a802f0d1183ae85de8a00fe4b1d734f0be8138227ac', studentHash: 'scrypt$828b294f8cdbb98b810bc9585965a209$76b740970c28aede518f28fa06f48a555917080c07f690946c9ee775b68ae7334ccbe62693424e18efcc5784b739008c42f2a3c3428f2a7725957335b26e4c75', code: 'AQ' },
  { id: 'usr-demo-elvin', email: `elvin.memmedov@${DOMAIN}`, name: 'Elvin Məmmədov', subject: 'Fizika', match: ['fizik', 'kimya', 'biolog'], classes: ['8A', '10A', '10B'], hash: 'scrypt$8a890468cbb62d665609c485d71f389e$f6ca1432512a6ac6e57bc0bf5013865ad9a1a46d03e89ed2c5cb7c7e16b39735dfdccdafbced4b91694ff53289b782329878f8bac0847aa2ae1262fb83dda3c1', studentHash: 'scrypt$bd16d21b9bdb048bb2075c25620a44ea$2d27800e17f8ea12aa1a85989e24ed66c9b42b6ef934973d2e25609ecebca5141310c8811e114ae3513677810760df196416b6b73c6c3b5b736286164ec17802', code: 'EM' },
  { id: 'usr-demo-sebine', email: `sebine.eliyeva@${DOMAIN}`, name: 'Səbinə Əliyeva', subject: 'Azərbaycan dili', match: ['azərbaycan', 'ədəbiyyat', 'dil'], classes: ['5A', '6B', '7A'], hash: 'scrypt$407877c288d271806e3f5ec7f2fecf7c$d99eca024910a81df0f969e23cf5f0165bcc4800b7fde56677ce4baf61e0007a7c498f5eb301a412cd2e5e0de5a8ebb406ddb81bf57ab15eb25920d156270bd1', studentHash: 'scrypt$8eb258750f78d6bb4dc79f993d0a750a$2f18737a95e3574124cfccff213647b8bd1b29eb3d9c6c89b35e442dc423973b217a06c33c9341934d5daf7ed022ac3df7db5a690347b2f10fda0f0208a3b6de', code: 'SE' },
];

const BOYS = ['Murad', 'Tural', 'Kənan', 'Orxan', 'Elvin', 'Ruslan', 'Fərid', 'Nihad', 'Rəşad', 'Əli', 'Hüseyn', 'Ayxan', 'Emil', 'Samir', 'Vüsal', 'Zaur', 'Toğrul', 'Cavid', 'Nicat', 'Ramil'];
const GIRLS = ['Aysel', 'Leyla', 'Nigar', 'Fidan', 'Zəhra', 'Aytən', 'Könül', 'Lalə', 'Günel', 'Nərmin', 'Səma', 'Aynur', 'Nurlana', 'Ülviyyə', 'Gülnar', 'Sevinc', 'Xədicə', 'Mələk', 'Aişə', 'Röya'];
const SURNAMES = ['Hüseynov', 'Abbasov', 'Kərimov', 'Rzayev', 'Babayev', 'Səfərov', 'Cəfərov', 'Nəbiyev', 'Mustafayev', 'Qasımov', 'Vəliyev', 'Əhmədov', 'Orucov', 'Bağırov', 'Hacıyev', 'İsmayılov', 'Quliyev', 'Məmmədov', 'Əliyev', 'Sultanov', 'Tağıyev', 'Novruzov'];
const FATHERS = ['Elçin', 'Rauf', 'Vüqar', 'Anar', 'Elşən', 'Rövşən', 'Namiq', 'Ilqar', 'Fuad', 'Mübariz', 'Rasim', 'Azər', 'Bəhruz', 'Zaur'];

// Təkrarlana bilən təsadüfi ədədlər (hər yerdə eyni nəticə)
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const id = (p) => `${p}-${crypto.randomBytes(5).toString('hex')}`;
const hasTable = (t) => Boolean(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(t));
const cols = (t) => (hasTable(t) ? db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name) : []);
function insert(table, row) {
  const have = new Set(cols(table));
  const keys = Object.keys(row).filter((k) => have.has(k));
  db.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).run(...keys.map((k) => row[k]));
}

export function runSchoolDemoSeed() {
  db.exec('CREATE TABLE IF NOT EXISTS AppMigrations (id TEXT PRIMARY KEY, ran_at TEXT NOT NULL, summary TEXT)');
  if (db.prepare('SELECT id FROM AppMigrations WHERE id = ?').get(MIGRATION_ID)) return;

  const backup = path.join(dataDir, `backup-before-school-demo-${Date.now()}.sqlite`);
  db.exec(`VACUUM INTO '${backup.replace(/'/g, "''")}'`);

  const summary = { backup: path.basename(backup), deleted_sessions: 0, deleted_students: 0, teachers: 0, classes: 0, students: 0, tests: 0, questions: 0, sessions: 0 };
  const now = Date.now();
  const iso = (ms) => new Date(ms).toISOString();

  db.exec('BEGIN');
  try {
    // 1) Köhnə təsadüfi adlı sınaq nəticələri və şagird qeydləri
    if (hasTable('StudentAnswers')) db.prepare('DELETE FROM StudentAnswers').run();
    summary.deleted_sessions = db.prepare('DELETE FROM TestSessions').run().changes;
    summary.deleted_students = db.prepare('DELETE FROM Students').run().changes;

    // Mənbə testlər: dərc olunmuş, ən az 6 sualı olan testlər
    const sourceTests = db.prepare(`
      SELECT t.*, (SELECT COUNT(*) FROM TestQuestions tq WHERE tq.test_id = t.id) AS qn
      FROM Tests t WHERE t.status = 'published'
    `).all().filter((t) => t.qn >= 6);

    TEACHERS.forEach((T, ti) => {
      const r = rng(4242 + ti * 97);
      const pick = (arr) => arr[Math.floor(r() * arr.length)];

      // 2) Müəllim
      db.prepare('DELETE FROM Users WHERE id = ? OR LOWER(email) = ?').run(T.id, T.email);
      insert('Users', {
        id: T.id, email: T.email, password_hash: T.hash, full_name: T.name, phone: '', role: 'teacher', school: SCHOOL,
        status: 'active', is_pro: 1, pro_expires_at: iso(now + 365 * 864e5), created_at: iso(now - 120 * 864e5),
      });
      summary.teachers++;

      // 3) Testlər: fənnə uyğun olanlar, çatmasa digərləri; suallar müəllimin öz bankına kopyalanır
      const lower = (s) => String(s || '').toLocaleLowerCase('az');
      const fit = sourceTests.filter((t) => T.match.some((m) => lower(t.subject).includes(m) || lower(t.title).includes(m)));
      const rest = sourceTests.filter((t) => !fit.includes(t));
      const chosen = [...fit, ...rest].slice(0, 4);
      const myTests = [];
      chosen.forEach((src, k) => {
        const testId = id('tst');
        const created = now - (40 - k * 8) * 864e5;
        insert('Tests', { ...src, id: testId, teacher_id: T.id, is_paid: 0, price_azn: 0, status: 'published', created_at: iso(created), updated_at: iso(created) });
        const qs = db.prepare(`
          SELECT q.*, tq.order_index AS tq_order, tq.points AS tq_points
          FROM TestQuestions tq JOIN Questions q ON q.id = tq.question_id
          WHERE tq.test_id = ? ORDER BY tq.order_index
        `).all(src.id);
        const items = [];
        qs.forEach((q, qi) => {
          const qid = id('q');
          const { tq_order, tq_points, ...qrow } = q;
          insert('Questions', { ...qrow, id: qid, teacher_id: T.id, bank_id: null, created_at: iso(created), updated_at: iso(created) });
          insert('TestQuestions', { id: id('tq'), test_id: testId, question_id: qid, order_index: tq_order ?? qi, points: tq_points ?? q.points ?? 1 });
          items.push({ id: qid, type: q.question_type, correct: q.correct_answer, options: q.options_json, points: Number(tq_points ?? q.points ?? 1) });
          summary.questions++;
        });
        if (hasTable('ShareLinks')) insert('ShareLinks', { id: id('shr'), test_id: testId, unique_code: crypto.randomBytes(4).toString('hex').toUpperCase(), is_active: 1, created_at: iso(created) });
        myTests.push({ id: testId, title: src.title, created, items });
        summary.tests++;
      });

      // 4) Siniflər və şagirdlər
      T.classes.forEach((cname, ci) => {
        const grade = parseInt(cname, 10);
        const classId = id('cls');
        insert('Classes', { id: classId, teacher_id: T.id, name: cname, grade, description: `${T.subject} · ${SCHOOL}`, created_at: iso(now - 100 * 864e5) });
        summary.classes++;

        const count = 10 + Math.floor(r() * 4);
        const used = new Set();
        for (let n = 1; n <= count; n++) {
          const girl = r() < 0.5;
          let first, sur;
          do {
            first = pick(girl ? GIRLS : BOYS);
            sur = pick(SURNAMES) + (girl ? 'a' : '');
          } while (used.has(first + sur));
          used.add(first + sur);
          const father = pick(FATHERS);
          const code = `${T.code}-${cname}-${String(n).padStart(2, '0')}`;
          const studentId = id('std');
          insert('Students', {
            id: studentId, teacher_id: T.id, class_id: classId, full_name: `${first} ${sur}`, first_name: first, last_name: sur,
            father_name: father, student_number: String(n), utis_code: code, student_code: code, grade_class: cname,
            school_name: SCHOOL, district: 'Bakı', is_archived: 0, password_hash: T.studentHash, must_change_password: 0,
            created_at: iso(now - 90 * 864e5), updated_at: iso(now - 90 * 864e5),
          });
          summary.students++;

          // 5) Nəticələr: hər şagird müəllimin 2–4 testini yazıb; bacarıq səviyyəsi şagirdə görə dəyişir
          const skill = 0.35 + r() * 0.6;
          myTests.forEach((t, k) => {
            if (k >= 2 && r() < 0.35) return;
            const sesId = id('ses');
            const started = Math.min(now - 3600e3, t.created + (2 + Math.floor(r() * 25)) * 864e5 + Math.floor(r() * 8) * 3600e3);
            let score = 0, max = 0, correct = 0, wrong = 0, blank = 0;
            const answers = [];
            for (const q of t.items) {
              max += q.points;
              const roll = r();
              let opts = [];
              try { opts = JSON.parse(q.options || '[]'); } catch {}
              const letters = Array.isArray(opts) && opts.length ? opts.map((o, i) => (typeof o === 'object' && o && o.label) || String.fromCharCode(65 + i)) : ['A', 'B', 'C', 'D'];
              let sel = null, ok = 0;
              if (roll < 0.06) {
                blank++;
              } else if (roll < 0.06 + skill * 0.94) {
                sel = q.correct ?? letters[0];
                ok = 1; correct++; score += q.points;
              } else {
                sel = letters.find((l) => String(l) !== String(q.correct)) ?? 'B';
                wrong++;
              }
              answers.push({ q: q.id, sel, ok });
            }
            const pct = max ? Math.round((score / max) * 1000) / 10 : 0;
            const dur = Math.round((12 + r() * 30) * 60);
            insert('TestSessions', {
              id: sesId, test_id: t.id, student_id: studentId, student_name: first, student_surname: sur, class_name: cname,
              started_at: iso(started), completed_at: iso(started + dur * 1000), status: 'completed', score, percentage: pct,
              correct_count: correct, incorrect_count: wrong, blank_count: blank, duration_seconds: dur, district: 'Bakı',
              school: SCHOOL, grade: `${grade}-ci sinif`, monitoring_period: 'I Monitorinq', utis_code: code,
            });
            for (const a of answers) {
              if (hasTable('StudentAnswers')) insert('StudentAnswers', { id: id('ans'), session_id: sesId, question_id: a.q, selected_answer: a.sel, is_correct: a.ok, answered_at: iso(started + dur * 500) });
            }
            summary.sessions++;
          });
        }
      });
    });

    db.prepare('INSERT INTO AppMigrations (id, ran_at, summary) VALUES (?, ?, ?)').run(MIGRATION_ID, new Date().toISOString(), JSON.stringify(summary));
    db.exec('COMMIT');
    console.log(`[Miqrasiya] ${MIGRATION_ID} tamamlandı: ${JSON.stringify(summary)}`);
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(`[Miqrasiya] ${MIGRATION_ID} alınmadı, dəyişiklik edilmədi: ${err.message}`);
  }
}
