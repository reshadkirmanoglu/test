import fs from 'node:fs';
import { INITIAL_AZERBAIJAN_SCHOOLS } from '../../server/azerbaijanSchoolsSeed.js';

function cleanSchoolTokensServer(str) {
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
    .filter(w => w.length >= 3);
}

function isMatchingSchoolServer(name1, name2) {
  if (!name1 || !name2) return false;
  const s1 = name1.trim();
  const s2 = name2.trim();
  if (s1 === s2 || s1.toLowerCase() === s2.toLowerCase()) return true;

  const num1 = s1.match(/\b\d+\b/)?.[0] || '';
  const num2 = s2.match(/\b\d+\b/)?.[0] || '';
  if (num1 !== num2) return false;

  const tokens1 = cleanSchoolTokensServer(s1);
  const tokens2 = cleanSchoolTokensServer(s2);
  const common = tokens1.filter(t => tokens2.includes(t));
  return common.length > 0;
}

function resolveSchoolAndDistrictServer(rawSchool, rawDistrict) {
  let s = (rawSchool || '').trim();
  let d = (rawDistrict || '').trim();

  let matched = null;
  if (d && d !== 'Babək rayonu' && d !== 'Nazirliyə birbaşa tabe') {
    matched = INITIAL_AZERBAIJAN_SCHOOLS.find(sch => sch.district === d && isMatchingSchoolServer(sch.name, s));
  }
  if (!matched) {
    matched = INITIAL_AZERBAIJAN_SCHOOLS.find(sch => isMatchingSchoolServer(sch.name, s));
  }

  if (matched) {
    s = matched.name;
    d = matched.district;
  }
  return { school: s, district: d, matched: !!matched };
}

console.log('Resolve Hacıvar:', resolveSchoolAndDistrictServer('Hacıvar kənd tam orta məktəbi', 'Babək rayonu'));
console.log('Resolve Cəhri 2:', resolveSchoolAndDistrictServer('Q.Sadiqov adına Cəhri 2 nömrəli tam orta məktəb', 'Babək rayonu'));
