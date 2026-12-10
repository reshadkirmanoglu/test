import { db } from '../server/db.js';

const r = db.prepare("SELECT COUNT(*) as total, COUNT(school_id) as with_id FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler'").get();
console.log('9th grade Excel rows:', r);

const missing = db.prepare("SELECT DISTINCT school_name, district FROM MinistryExamResults WHERE exam_id = 'excel-mon-9-9-sinif-monitorig-neticeler' AND school_id IS NULL").all();
console.log('Missing schools in 9th grade Excel:', missing);
