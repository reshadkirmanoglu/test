import { db } from '../server/db.js';

const hacivarRows = db.prepare("SELECT COUNT(*) as cnt, school_id, school_name FROM MinistryExamResults WHERE school_name LIKE '%Hacıvar%' GROUP BY school_id, school_name").all();
console.log('Hacıvar records:', hacivarRows);

const cehri2Rows = db.prepare("SELECT COUNT(*) as cnt, school_id, school_name FROM MinistryExamResults WHERE school_name LIKE '%Cəhri%2%' GROUP BY school_id, school_name").all();
console.log('Cəhri 2 records:', cehri2Rows);
