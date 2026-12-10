import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./server/data/edunex.sqlite');

const hacivarStudents = db.prepare(`SELECT student_name, student_surname, utis_code, score, details_json FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler' AND school_name LIKE '%Hacıvar%'`).all();
console.log('All 36 Hacıvar students in user Excel:');
hacivarStudents.forEach((h, idx) => {
  console.log(`${idx + 1}. ${h.student_name} ${h.student_surname} | UTIS: ${h.utis_code} | Score: ${h.score}`);
});
