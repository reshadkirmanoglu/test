import { db } from '../server/db.js';

console.log('=== TestSessions for Cehri / resd ===');
const cehriTestSessions = db.prepare("SELECT id, student_name, student_surname, school, score, grade FROM TestSessions WHERE school LIKE '%Cəhri%' OR student_name LIKE '%resd%'").all();
console.log('Cehri / resd test sessions:', cehriTestSessions);

console.log('=== Schools for Cehri and Hacivar ===');
const schools = db.prepare("SELECT * FROM Schools WHERE name LIKE '%Cəhri%' OR name LIKE '%Hacıvar%'").all();
console.log('Schools:', schools);

console.log('=== MinistryExamResults for Cehri & Hacivar in 9th grade Excel ===');
const cehri9 = db.prepare("SELECT school_name, COUNT(*) as cnt FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler' AND school_name LIKE '%Cəhri%' GROUP BY school_name").all();
console.log('Cehri count in 9th grade excel:', cehri9);

const hacivar9 = db.prepare("SELECT school_name, COUNT(*) as cnt FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler' AND school_name LIKE '%Hacıvar%' GROUP BY school_name").all();
console.log('Hacivar count in 9th grade excel:', hacivar9);

const cehriAllExams = db.prepare("SELECT exam_id, school_name, COUNT(*) as cnt FROM MinistryExamResults WHERE school_name LIKE '%Cəhri%' GROUP BY exam_id, school_name").all();
console.log('Cehri all exams:', cehriAllExams);

const hacivarAllExams = db.prepare("SELECT exam_id, school_name, COUNT(*) as cnt FROM MinistryExamResults WHERE school_name LIKE '%Hacıvar%' GROUP BY exam_id, school_name").all();
console.log('Hacivar all exams:', hacivarAllExams);
