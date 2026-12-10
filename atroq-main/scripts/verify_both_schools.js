import { DatabaseSync } from 'node:sqlite';

const res = await fetch('http://localhost:5000/api/regional-stats');
const data = await res.json();

function cleanSchoolTokens(str) {
  if (!str) return [];
  return str.toLowerCase()
    .replace(/№-li|№li|№|no\.?|nömrəli|nomreli|nöm\b/gi, ' ')
    .replace(/tam|orta|məktəbi|məktəb|mektebi|mekteb|ümumi|umumi|əsas|esas|liseyi|lisey/gi, ' ')
    .replace(/qəsəbə|qesebe|kənd|kend|şəhər|seher|adına|adina/gi, ' ')
    .replace(/\(babək\)|\(culfa\)|\(ordubad\)|\(şərur\)|\(şahbuz\)|\(kəngərli\)|\(sədərək\)|\(naxçıvan\)/gi, ' ')
    .replace(/ı/g, 'i').replace(/ə/g, 'e').replace(/ç/g, 'c')
    .replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['qes', 'nom', 'tam', 'ort', 'mek', 'kend', 'umumi', 'esas', 'lisey', 'seher', 'adina', 'sayli', 'nomreli', 'nomre', 'internat', 'gimnaziya', 'asagi', 'yuxari', 'bas', 'yeni', 'dize', 'qislaq', 'mekteb', 'mektebi'].includes(w));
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
  if (tokens1.length === 0 || tokens2.length === 0) return num1 !== '' && num1 === num2;
  const common = tokens1.filter(t => tokens2.includes(t));
  return common.length > 0;
}

const studentMap = {};
data.sessions.filter(s => !s.is_component).forEach(sess => {
  const rawUtis = (sess.utis_code || '').trim();
  const rawName = (sess.student_name || '').trim();
  const rawSurname = (sess.student_surname || '').trim();
  const rawSch = (sess.school || '').trim();
  const rawSchId = (sess.school_id || '').trim();
  const examScope = sess.exam_id ? `${sess.exam_id}_` : '';
  const key = rawUtis ? `${examScope}utis_${rawUtis}` : `${examScope}name_${rawName}_${rawSurname}_${rawSchId || rawSch}`;
  if (!studentMap[key]) studentMap[key] = [];
  studentMap[key].push(sess);
});

const allStudents = Object.entries(studentMap).map(([key, sList]) => {
  const first = sList[0];
  return {
    fullName: `${first.student_name} ${first.student_surname}`.trim(),
    utis: first.utis_code,
    school: first.school,
    school_id: first.school_id,
    district: first.district
  };
});

const cehriStudents = allStudents.filter(s => isMatchingSchool(s.school, 'Cəhri qəsəbə 2 nömrəli tam orta məktəb'));
const hacivarStudents = allStudents.filter(s => isMatchingSchool(s.school, 'Hacıvar kənd tam orta məktəbi'));

console.log(`Cəhri 2 students count: ${cehriStudents.length}`);
console.log(`Hacıvar students count: ${hacivarStudents.length}`);

// Check intersection by UTIS
const cehriUtis = new Set(cehriStudents.map(s => s.utis).filter(Boolean));
const overlap = hacivarStudents.filter(h => h.utis && cehriUtis.has(h.utis));
console.log(`Overlap between Cəhri 2 and Hacıvar by UTIS: ${overlap.length}`);

// Check student INCI MƏMMƏDLI in both
console.log('Inci in Cəhri 2:', cehriStudents.filter(s => s.fullName.includes('INCI')));
console.log('Inci in Hacıvar:', hacivarStudents.filter(s => s.fullName.includes('INCI')));
