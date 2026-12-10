import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./server/data/edunex.sqlite');

const rows = db.prepare(`
  SELECT exam_id, exam_title, source_type, COUNT(*) as total, 
         SUM(CASE WHEN school_name IS NULL OR school_name = '' THEN 1 ELSE 0 END) as empty_school,
         SUM(CASE WHEN district IS NULL OR district = '' THEN 1 ELSE 0 END) as empty_dist
  FROM MinistryExamResults 
  GROUP BY exam_id, exam_title, source_type
`).all();
console.log(rows);
