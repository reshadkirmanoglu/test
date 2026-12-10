import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./server/data/edunex.sqlite');

const rows = db.prepare(`SELECT school_name, district, COUNT(*) as c FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler' GROUP BY school_name, district ORDER BY c DESC`).all();
console.log('Total schools in user uploaded Excel:', rows.length);
console.log('Total students in user uploaded Excel:', rows.reduce((acc, r) => acc + r.c, 0));

// Check Hacıvar and Cəhri 2 in the user's Excel results:
const hacivarInExcel = db.prepare(`SELECT student_name, student_surname, utis_code, school_name, details_json FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler' AND school_name LIKE '%Hacıvar%'`).all();
console.log('\nHacıvar students in user Excel:', hacivarInExcel.length);

const cehri2InExcel = db.prepare(`SELECT student_name, student_surname, utis_code, school_name, details_json FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler' AND school_name LIKE '%Cəhri%2%'`).all();
console.log('Cəhri 2 students in user Excel:', cehri2InExcel.length);

// Let's inspect details_json of first 3 Hacıvar students:
console.log('\nSample Hacıvar student details_json:');
hacivarInExcel.slice(0, 3).forEach(h => {
  console.log(h.student_name, h.student_surname, h.utis_code, h.details_json);
});

// Let's inspect details_json of first 3 Cəhri 2 students:
console.log('\nSample Cəhri 2 student details_json:');
cehri2InExcel.slice(0, 3).forEach(c => {
  console.log(c.student_name, c.student_surname, c.utis_code, c.details_json);
});
