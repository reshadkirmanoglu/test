import { db } from '../server/db.js';

console.log('=== Checking Hacıvar students in MinistryExamResults ===');
const hacivarStudents = db.prepare("SELECT id, utis_code, student_name, student_surname, school_name, district, exam_id FROM MinistryExamResults WHERE school_name LIKE '%Hacıvar%'").all();
console.log('Hacıvar students count:', hacivarStudents.length);
console.log('First 3 Hacıvar:', hacivarStudents.slice(0, 3));

console.log('=== Checking Cəhri 2 students in MinistryExamResults ===');
const cehri2Students = db.prepare("SELECT id, utis_code, student_name, student_surname, school_name, district, exam_id FROM MinistryExamResults WHERE school_name LIKE '%Cəhri%2%'").all();
console.log('Cəhri 2 students count:', cehri2Students.length);
console.log('Cəhri 2 students exams:', [...new Set(cehri2Students.map(s => s.exam_id))]);

// Check if any Hacivar student has same UTIS or name in Students table
console.log('=== Checking Students table for Hacivar students ===');
const hacivarUtis = hacivarStudents.map(s => s.utis_code).filter(Boolean);
if (hacivarUtis.length > 0) {
  const placeholders = hacivarUtis.map(() => '?').join(',');
  const inStudents = db.prepare(`SELECT id, utis_code, first_name, last_name, school_name, district, school_id FROM Students WHERE utis_code IN (${placeholders})`).all(...hacivarUtis);
  console.log('Hacivar students in Students table:', inStudents);
}

// Check if any student in MinistryExamResults has school_name like Hacıvar but in Students table is Cəhri
const joinCheck = db.prepare(`
  SELECT mer.id, mer.student_name, mer.student_surname, mer.school_name as mer_school, mer.district as mer_district,
         st.school_name as st_school, st.district as st_district, st.school_id
  FROM MinistryExamResults mer
  LEFT JOIN Students st ON (mer.student_id = st.id OR mer.utis_code = st.utis_code)
  WHERE mer.school_name LIKE '%Hacıvar%' AND st.school_name IS NOT NULL
`).all();
console.log('Hacivar in mer with join to Students:', joinCheck);
