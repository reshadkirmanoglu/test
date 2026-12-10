const stopWords = new Set([
  'tam', 'orta', 'mektebi', 'mekteb', 'umumi', 'esas', 'liseyi', 'lisey',
  'qesebe', 'kend', 'seher', 'adina', 'sayli', 'nomreli', 'nomre',
  'internat', 'gimnaziya', 'asagi', 'yuxari', 'bas', 'yeni', 'dize', 'qislaq'
]);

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
    .filter(w => w.length >= 3 && !stopWords.has(w));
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
  if (tokens1.length === 0 || tokens2.length === 0) {
    // If only numbers were present or generic
    return num1 !== '' && num1 === num2;
  }

  // To match, at least one non-stopword core toponym token must match
  const common = tokens1.filter(t => tokens2.includes(t));
  return common.length > 0;
}

// Test with tricky pairs
console.log('Aşağı Buzqov vs Aşağı Daşarx:', isMatchingSchool('Aşağı Buzqov kənd tam orta məktəbi', 'Aşağı Daşarx kənd tam orta məktəbi')); // MUST BE FALSE
console.log('Baş Dizə vs Məmmədrza Dizə:', isMatchingSchool('Baş Dizə kənd tam orta məktəbi', 'Məmmədrza Dizə kənd tam orta məktəbi')); // MUST BE FALSE
console.log('Cəhri 1 vs Cəhri 2:', isMatchingSchool('Cəhri qəsəbə 1 nömrəli tam orta məktəb', 'Cəhri qəsəbə 2 nömrəli tam orta məktəb')); // MUST BE FALSE
console.log('Hacıvar vs Cəhri 2:', isMatchingSchool('Hacıvar kənd tam orta məktəbi', 'Cəhri qəsəbə 2 nömrəli tam orta məktəb')); // MUST BE FALSE
console.log('Hacıvar vs Hacıvar:', isMatchingSchool('Hacıvar kənd tam orta məktəbi', 'Hacıvar kənd tam orta məktəbi')); // MUST BE TRUE
console.log('Q.Sadiqov Cəhri 2 vs Cəhri 2:', isMatchingSchool('Q.Sadiqov adına Cəhri qəsəbə 2 nömrəli tam orta məktəb', 'Cəhri qəsəbə 2 nömrəli tam orta məktəb')); // MUST BE TRUE
