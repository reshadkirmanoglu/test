import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./server/data/edunex.sqlite');

console.log('Students columns:', db.prepare(`PRAGMA table_info(Students)`).all().map(c => c.name));
console.log('MinistryExamResults columns:', db.prepare(`PRAGMA table_info(MinistryExamResults)`).all().map(c => c.name));
console.log('ExamSessions columns:', db.prepare(`PRAGMA table_info(ExamSessions)`).all().map(c => c.name));
