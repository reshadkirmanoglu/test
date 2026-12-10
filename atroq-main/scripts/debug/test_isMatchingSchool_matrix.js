import fs from 'node:fs';

const content = fs.readFileSync('src/lib/nakhchivanData.ts', 'utf8');
const match = content.match(/export const OFFICIAL_NAKHCHIVAN_SCHOOLS[^=]*=\s*(\[[\s\S]*?\]);/);
const tsSchools = eval(match[1]);

function cleanSchoolTokens(str) {
  if (!str) return [];
  return str
    .toLowerCase()
    .replace(/№-li|№li|№|no\.?|nömrəli|nomreli|nöm\b/gi, ' ')
    .replace(/tam|orta|məktəbi|məktəb|mektebi|mekteb|ümumi|umumi|əsas|esas|liseyi|lisey/gi, ' ')
    .replace(/qəsəbə|qesebe|kənd|kend|şəhər|seher|adına|adina/gi, ' ')
    .replace(/\(babək\)|\(culfa\)|\(ordubad\)|\(şərur\)|\(şahbuz\)|\(kəngərli\)|\(sədərək\)|\(naxçıvan\)/gi, ' ')
    .replace(/\(babek\)|\(serur\)|\(sahbuz\)|\(kengerli\)|\(sederek\)|\(naxcivan\)/gi, ' ')
    .replace(/ı/g, 'i')
    .replace(/ə/g, 'e')
    .replace(/ç/g, 'c')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['qes', 'nom', 'tam', 'ort', 'mek'].includes(w));
}

function isMatchingSchool(name1, name2) {
  if (!name1 || !name2) return false;
  const s1 = name1.trim();
  const s2 = name2.trim();
  if (s1 === s2) return true;
  if (s1.toLowerCase() === s2.toLowerCase()) return true;

  const num1 = s1.match(/\b\d+\b/)?.[0] || '';
  const num2 = s2.match(/\b\d+\b/)?.[0] || '';
  if (num1 !== num2) return false;

  const tokens1 = cleanSchoolTokens(s1);
  const tokens2 = cleanSchoolTokens(s2);

  const common = tokens1.filter((t) => tokens2.includes(t));
  if (common.length === 0) return false;

  const distinctKeywords = [
    'cehri', 'nehrem', 'babek', 'sirab', 'sixmahmud', 'vayxir', 'zeyneddin',
    'qahab', 'kultepe', 'badamli', 'deste', 'yayci', 'unus', 'venend',
    'yengice', 'sahtaxti', 'cercibogan', 'demirci', 'kulus', 'kecili',
    'nursu', 'comarti', 'ebrequnus', 'eliabad', 'gulsanabad', 'mahmudkend',
    'heyderabad', 'qarabaglar', 'qivraq', 'sahbuz', 'sederek', 'serur'
  ];

  for (const kw of distinctKeywords) {
    const has1 = tokens1.includes(kw);
    const has2 = tokens2.includes(kw);
    if (has1 !== has2 && (has1 || has2)) {
      return false;
    }
  }

  return true;
}

// Test every school against every other school
console.log('Testing false positive matches among all 211 schools:');
let falseMatches = 0;
for (let i = 0; i < tsSchools.length; i++) {
  for (let j = i + 1; j < tsSchools.length; j++) {
    const s1 = tsSchools[i];
    const s2 = tsSchools[j];
    if (isMatchingSchool(s1.name, s2.name)) {
      falseMatches++;
      console.log(`[FALSE MATCH #${falseMatches}] "${s1.name}" (${s1.district}) == "${s2.name}" (${s2.district})`);
    }
  }
}

console.log('\nTotal false positive matches between distinct official schools:', falseMatches);
