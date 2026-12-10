import { db } from '../server/db.js';

const rows = db.prepare(`SELECT id, utis_code, student_name, student_surname, school_name, district, exam_id FROM MinistryExamResults WHERE (student_name LIKE '%İNCİ%' OR student_name LIKE '%INCI%') AND (school_name LIKE '%Hacıvar%' OR school_name LIKE '%Cəhri%')`).all();
console.log('Inci in Hacivar and Cehri:', rows);
