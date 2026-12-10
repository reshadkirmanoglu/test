import { db } from '../server/db.js';

console.log('--- Step 2: Database Migration & Cleanup ---');

// 1. Ensure school_id in MinistryExamResults
try {
  db.exec("ALTER TABLE MinistryExamResults ADD COLUMN school_id TEXT;");
  console.log('Added school_id to MinistryExamResults');
} catch (e) {
  console.log('school_id already in MinistryExamResults or table altered');
}

// Ensure school_id in TestSessions
try {
  db.exec("ALTER TABLE TestSessions ADD COLUMN school_id TEXT;");
  console.log('Added school_id to TestSessions');
} catch (e) {
  console.log('school_id already in TestSessions or table altered');
}

// 2. Load all canonical schools
const allSchools = db.prepare("SELECT id, name, district, settlement FROM Schools").all();
console.log(`Loaded ${allSchools.length} canonical schools from Schools table.`);

// Helper to normalize school string for matching
function normalizeStr(s) {
  if (!s) return '';
  return s.toLowerCase()
    .replace(/№-li|№li|№|no\.?|nömrəli|nomreli|nöm\b/gi, ' ')
    .replace(/tam|orta|məktəbi|məktəb|mektebi|mekteb|ümumi|umumi|əsas|esas|liseyi|lisey/gi, ' ')
    .replace(/qəsəbə|qesebe|kənd|kend|şəhər|seher|adına|adina/gi, ' ')
    .replace(/ı/g, 'i').replace(/ə/g, 'e').replace(/ç/g, 'c')
    .replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findCanonicalSchool(schoolName, districtName) {
  if (!schoolName) return null;
  const sTrim = schoolName.trim();
  
  // 1. Exact name match
  let found = allSchools.find(s => s.name.trim().toLowerCase() === sTrim.toLowerCase());
  if (found) return found;

  // 2. Exact match with district
  if (districtName) {
    const dTrim = districtName.trim().toLowerCase();
    found = allSchools.find(s => s.name.trim().toLowerCase() === sTrim.toLowerCase() && s.district.toLowerCase() === dTrim);
    if (found) return found;
  }

  // 3. Match by normalized name and district
  const normInput = normalizeStr(schoolName);
  const numInput = schoolName.match(/\b\d+\b/)?.[0] || '';

  const candidates = allSchools.filter(s => {
    if (districtName && s.district.toLowerCase() !== districtName.toLowerCase()) {
      return false;
    }
    const numSchool = s.name.match(/\b\d+\b/)?.[0] || '';
    if (numInput !== numSchool) return false;

    const normS = normalizeStr(s.name);
    return normS === normInput || normS.includes(normInput) || normInput.includes(normS);
  });

  if (candidates.length === 1) return candidates[0];

  // If district was not filtered, check with district
  if (!districtName && candidates.length > 0) return candidates[0];

  return null;
}

// 3. Map school_id for all rows in MinistryExamResults
const merRows = db.prepare("SELECT id, school_name, district FROM MinistryExamResults").all();
console.log(`Processing ${merRows.length} rows in MinistryExamResults...`);

const updateMer = db.prepare("UPDATE MinistryExamResults SET school_id = ?, school_name = ?, district = ? WHERE id = ?");
let matchedCount = 0;
let unmatchedCount = 0;
const unmatchedSchools = new Set();

for (const row of merRows) {
  const canonical = findCanonicalSchool(row.school_name, row.district);
  if (canonical) {
    updateMer.run(canonical.id, canonical.name, canonical.district, row.id);
    matchedCount++;
  } else {
    unmatchedCount++;
    unmatchedSchools.add(`${row.school_name} (${row.district})`);
  }
}

console.log(`Matched ${matchedCount} / ${merRows.length} rows to canonical schools.`);
if (unmatchedCount > 0) {
  console.log(`Unmatched count: ${unmatchedCount}. Unique unmatched:`, Array.from(unmatchedSchools).slice(0, 10));
}

// 4. Delete mock audit exam results
const delAudit = db.prepare("DELETE FROM MinistryExamResults WHERE exam_id IN ('mon-9-audit-2025', 'mon-9-district-audit-2026')").run();
console.log(`Deleted ${delAudit.changes} mock audit records from MinistryExamResults.`);

// 5. Clean up mock TestSessions
const delMockTestSessions = db.prepare("DELETE FROM TestSessions WHERE student_name = 'resd' OR student_surname = 'rr'").run();
console.log(`Deleted ${delMockTestSessions.changes} mock sessions for 'resd rr' from TestSessions.`);

console.log('Step 2 completed successfully.');
