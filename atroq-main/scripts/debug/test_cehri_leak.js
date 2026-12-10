import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';


// But wait, regionalAnalytics is TypeScript. Let's see what /api/regional-stats returns:
const res = await fetch('http://localhost:5000/api/regional-stats');
const data = await res.json();
console.log('Total sessions from API:', data.sessions.length);

// Let's filter sessions where school matches Cəhri 2
const cehriSessions = data.sessions.filter(s => s.school && (s.school.includes('Cəhri') || s.school.includes('Cehri')));
console.log('Total Cəhri sessions:', cehriSessions.length);

const cehriStudents = new Map();
cehriSessions.forEach(s => {
  const name = `${s.student_name} ${s.student_surname}`.trim();
  if (!cehriStudents.has(name)) {
    cehriStudents.set(name, {
      name,
      school: s.school,
      district: s.district,
      utis: s.utis_code,
      exam_title: s.test_title
    });
  }
});

console.log('Distinct students under Cəhri in API sessions:', cehriStudents.size);

// Check if ANY Hacıvar student is in cehriSessions!
const db = new DatabaseSync('./server/data/edunex.sqlite');
const hacivarStudents = db.prepare(`SELECT student_name, student_surname, utis_code, school_name FROM MinistryExamResults WHERE school_name LIKE '%Hacıvar%'`).all();

console.log('\n--- Checking if any Hacıvar student is in Cəhri sessions ---');
let foundOverlap = 0;
hacivarStudents.forEach(h => {
  const hFullName = `${h.student_name} ${h.student_surname}`.trim();
  if (cehriStudents.has(hFullName)) {
    foundOverlap++;
    console.log(`OVERLAP FOUND: Hacıvar student "${hFullName}" appears under Cəhri!`, cehriStudents.get(hFullName));
  }
});

if (foundOverlap === 0) {
  console.log('No direct name match between Hacıvar exam results and Cəhri sessions in current DB state.');
}

// Check how many students in Cəhri sessions are from Excel vs others
const bySource = {};
cehriSessions.forEach(s => {
  bySource[s.source_type] = (bySource[s.source_type] || 0) + 1;
});
console.log('Cəhri sessions by source_type:', bySource);

// Check distinct exam titles in Cəhri sessions
const byExam = {};
cehriSessions.forEach(s => {
  byExam[s.test_title] = (byExam[s.test_title] || 0) + 1;
});
console.log('Cəhri sessions by exam title:', byExam);
