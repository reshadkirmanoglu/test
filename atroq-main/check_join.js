import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./server/data/edunex.sqlite');

const emptyUtisStudents = db.prepare(`SELECT COUNT(*) as c FROM Students WHERE utis_code IS NULL OR utis_code = ''`).get();
console.log('Students with NULL or empty utis_code:', emptyUtisStudents.c);

const emptyUtisMer = db.prepare(`SELECT COUNT(*) as c FROM MinistryExamResults WHERE utis_code IS NULL OR utis_code = ''`).get();
console.log('MinistryExamResults with NULL or empty utis_code:', emptyUtisMer.c);

const hacivarRow = db.prepare(`SELECT * FROM MinistryExamResults WHERE school_name LIKE '%Hacıvar%' LIMIT 5`).all();
console.log('Sample Hacıvar rows in MinistryExamResults:');
hacivarRow.forEach(h => {
  console.log(`id: ${h.id}, name: ${h.student_name} ${h.student_surname}, utis: ${h.utis_code}, school: ${h.school_name}, dist: ${h.district}`);
});

const joinedCheck = db.prepare(`
  SELECT mer.id, mer.student_name, mer.student_surname, mer.school_name as mer_school, 
         st.id as st_id, st.full_name as st_name, st.school_name as st_school, st.district as st_district
  FROM MinistryExamResults mer
  LEFT JOIN Students st ON (mer.student_id = st.id OR (mer.utis_code IS NOT NULL AND mer.utis_code != '' AND mer.utis_code = st.utis_code))
  WHERE mer.school_name LIKE '%Hacıvar%'
  LIMIT 5
`).all();
console.log('\nJoined check for Hacıvar with proper non-empty UTIS join:');
joinedCheck.forEach(j => console.log(j));

const badJoinedCheck = db.prepare(`
  SELECT mer.id, mer.student_name, mer.school_name as mer_school, 
         st.full_name as st_name, st.school_name as st_school
  FROM MinistryExamResults mer
  LEFT JOIN Students st ON (mer.student_id = st.id OR mer.utis_code = st.utis_code)
  WHERE mer.school_name LIKE '%Hacıvar%'
  LIMIT 5
`).all();
console.log('\nJoined check with original join (mer.utis_code = st.utis_code):');
badJoinedCheck.forEach(j => console.log(j));
