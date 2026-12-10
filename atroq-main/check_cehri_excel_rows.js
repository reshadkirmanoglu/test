import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./server/data/edunex.sqlite');

const rows = db.prepare(`SELECT * FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler'`).all();
console.log('Total rows in user excel exam:', rows.length);

const cehriRows = rows.filter(r => r.school_name && (r.school_name.includes('Cəhri') || r.school_name.includes('Cehri')));
console.log('Cəhri rows count:', cehriRows.length);
cehriRows.forEach((r, idx) => {
  console.log(`${idx + 1}. ${r.student_name} ${r.student_surname} (UTIS: ${r.utis_code}) | school: "${r.school_name}"`);
});
