import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('./server/data/edunex.sqlite');

// Let's get all sessions from /api/regional-stats:
const response = await fetch('http://localhost:5000/api/regional-stats');
const statsData = await response.json();
const allSessions = statsData.sessions;

// Now let's implement the EXACT logic that RegionalStatsPage does:
// 1. filteredSessions:
// If sourceFilter === 'all', monitoringGradeFilter === 'all', monitoringPeriodFilter === 'all', selectedExamFilter === 'all':
const filteredSessions = allSessions.filter(s => {
  if (s.score === undefined || s.score === null || isNaN(Number(s.score))) return false;
  return true;
});

// 2. studentMap in calculateRegionalAnalytics:
const studentMap = {};
filteredSessions.forEach((sess) => {
  const rawUtis = (sess.utis_code || '').trim();
  const rawName = (sess.student_name || '').trim();
  const rawSurname = (sess.student_surname || '').trim();
  const rawSch = (sess.school || '').trim();
  const key = rawUtis ? `utis_${rawUtis}` : `name_${rawName}_${rawSurname}_${rawSch}`;

  if (!studentMap[key]) {
    studentMap[key] = [];
  }
  studentMap[key].push(sess);
});

console.log('Total aggregated students in regional analytics:', Object.keys(studentMap).length);

// 3. For each student, what is their school:
const students = Object.entries(studentMap).map(([key, sList]) => {
  const first = sList[0];
  const sName = (first.student_name || '').trim();
  const sSurname = (first.student_surname || '').trim();
  const sFather = (first.father_name || '').trim();
  const fullName = `${sName} ${sSurname} ${sFather}`.trim();
  const school = (first.school || '').trim();
  const district = (first.district || '').trim();
  const utis = first.utis_code || '';
  return { key, fullName, school, district, utis, sessionsCount: sList.length, exams: sList.map(s => s.test_title) };
});

// 4. In RegionalStatsPage:
// filterStudentRankings with school = 'Q.Sadiqov adına Cəhri qəsəbə 2 №-li tam orta məktəb'
// How does isMatchingSchool match?
function cleanSchoolTokens(str) {
  if (!str) return [];
  return str.toLowerCase()
    .replace(/№-li|№li|№|no\.?|nömrəli|nomreli|nöm\b/gi, ' ')
    .replace(/tam|orta|məktəbi|məktəb|mektebi|mekteb|ümumi|umumi|əsas|esas|liseyi|lisey/gi, ' ')
    .replace(/qəsəbə|qesebe|kənd|kend|şəhər|seher|adına|adina/gi, ' ')
    .replace(/ı/g, 'i').replace(/ə/g, 'e').replace(/ç/g, 'c')
    .replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

function isMatchingSchool(name1, name2) {
  if (!name1 || !name2) return false;
  const s1 = name1.trim();
  const s2 = name2.trim();
  if (s1 === s2 || s1.toLowerCase() === s2.toLowerCase()) return true;

  const num1 = s1.match(/\b\d+\b/)?.[0] || '';
  const num2 = s2.match(/\b\d+\b/)?.[0] || '';
  if (num1 !== num2) return false;

  const tokens1 = cleanSchoolTokens(s1);
  const tokens2 = cleanSchoolTokens(s2);
  const common = tokens1.filter((t) => tokens2.includes(t));
  return common.length > 0;
}

const targetSchool = 'Q.Sadiqov adına Cəhri qəsəbə 2 №-li tam orta məktəb';
const cehriRankingStudents = students.filter(s => isMatchingSchool(s.school, targetSchool));
console.log(`\n=== STUDENTS APPEARING UNDER "${targetSchool}" (${cehriRankingStudents.length}) ===`);
cehriRankingStudents.forEach((st, idx) => {
  console.log(`${idx + 1}. "${st.fullName}" | UTIS: ${st.utis} | Actual School in session: "${st.school}" | Exams: ${st.exams.slice(0, 2).join(', ')}`);
});
