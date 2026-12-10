import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./server/data/edunex.sqlite');

// Check all rows in MinistryExamResults where student_name/student_surname or utis_code appears in both Hacıvar and Cəhri
const hacivarRows = db.prepare(`SELECT * FROM MinistryExamResults WHERE school_name LIKE '%Hacıvar%'`).all();
const cehriRows = db.prepare(`SELECT * FROM MinistryExamResults WHERE school_name LIKE '%Cəhri%' OR school_name LIKE '%Cehri%'`).all();

console.log('Hacıvar rows count:', hacivarRows.length);
console.log('Cəhri rows count:', cehriRows.length);

// Compare by utis_code
for (const h of hacivarRows) {
  const matchUtis = cehriRows.filter(c => c.utis_code && c.utis_code === h.utis_code);
  if (matchUtis.length > 0) {
    console.log(`UTIS MATCH: Hacıvar ${h.student_name} ${h.student_surname} (${h.utis_code}) in exam ${h.exam_id} ALSO in Cəhri in exam ${matchUtis[0].exam_id}!`);
  }
}

// Compare by name
for (const h of hacivarRows) {
  const matchName = cehriRows.filter(c => 
    c.student_name && h.student_name && 
    c.student_surname && h.student_surname &&
    c.student_name.trim().toLowerCase() === h.student_name.trim().toLowerCase() &&
    c.student_surname.trim().toLowerCase() === h.student_surname.trim().toLowerCase()
  );
  if (matchName.length > 0) {
    console.log(`NAME MATCH: Hacıvar ${h.student_name} ${h.student_surname} in exam ${h.exam_id} (school: ${h.school_name}) matches Cəhri in exam ${matchName[0].exam_id} (school: ${matchName[0].school_name})!`);
  }
}
