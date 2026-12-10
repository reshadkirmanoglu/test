import { db } from '../server/db.js';

const now = new Date().toISOString();
const ins = db.prepare(`
  INSERT INTO Schools (id, name, district, settlement, utis_code, school_type, status, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name = excluded.name, district = excluded.district
`);

ins.run('sch-nax-022', 'Heydər Əliyev adına Hərbi Lisey', 'Naxçıvan şəhəri', 'Naxçıvan', '7001022', 'lisey', 'active', now);
ins.run('sch-ser-056', 'Şərur Türk Liseyi', 'Şərur rayonu', 'Şərur', '7003056', 'lisey', 'active', now);

// Update MinistryExamResults for these two schools
const u1 = db.prepare("UPDATE MinistryExamResults SET school_id = 'sch-nax-022' WHERE school_name LIKE '%Hərbi Lisey%'").run();
console.log('Updated Hərbi Lisey count:', u1.changes);

const u2 = db.prepare("UPDATE MinistryExamResults SET school_id = 'sch-ser-056' WHERE school_name LIKE '%Türk Liseyi%'").run();
console.log('Updated Türk Liseyi count:', u2.changes);

const r = db.prepare("SELECT COUNT(*) as total, COUNT(school_id) as with_id FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler'").get();
console.log('9th grade Excel rows status after lisey insert:', r);
