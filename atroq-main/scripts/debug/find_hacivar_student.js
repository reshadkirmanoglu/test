import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('./server/data/edunex.sqlite');

// 1. All Hacıvar students in MinistryExamResults
const hacivarStudents = db.prepare(`SELECT student_name, student_surname, utis_code, score, school_name, district FROM MinistryExamResults WHERE school_name LIKE '%Hacıvar%'`).all();
console.log('Total Hacıvar in MinistryExamResults:', hacivarStudents.length);
hacivarStudents.forEach(s => {
  console.log(`  HACIVAR: "${s.student_name} ${s.student_surname}" (UTIS: ${s.utis_code})`);
});

// 2. Check if any of these Hacıvar students exist in Students table
console.log('\n--- Checking if Hacıvar students are in Students table ---');
for (const h of hacivarStudents) {
  const inStudents = db.prepare(`SELECT * FROM Students WHERE utis_code = ? OR full_name LIKE ?`).all(h.utis_code, `%${h.student_name}%`);
  if (inStudents.length > 0) {
    console.log(`FOUND in Students: ${h.student_name} ${h.student_surname} ->`, inStudents.map(st => ({ name: st.full_name, school: st.school_name, dist: st.district, utis: st.utis_code })));
  }
}

// 3. All students in Students table
const allStudentsInDb = db.prepare(`SELECT id, full_name, school_name, district, utis_code FROM Students`).all();
console.log('\nTotal rows in Students table:', allStudentsInDb.length);
allStudentsInDb.forEach(s => {
  console.log(`  STUDENT: "${s.full_name}" | school: "${s.school_name}" | dist: "${s.district}" | utis: "${s.utis_code}"`);
});
