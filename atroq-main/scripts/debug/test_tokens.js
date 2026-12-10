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

console.log('Hacıvar tokens:', cleanSchoolTokens('Hacıvar kənd tam orta məktəbi'));
console.log('Cəhri 2 tokens:', cleanSchoolTokens('Q.Sadiqov adına Cəhri 2 nömrəli tam orta məktəb'));
console.log('Cəhri 2 (nmr.edu.az) tokens:', cleanSchoolTokens('Cəhri qəsəbə 2 nömrəli tam orta məktəb'));
