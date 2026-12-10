// server/routes/statisticsRoutes.js
// Bilora Statistical Datasets, Excel Import, and District Comparison Router

import express from 'express';
import { db } from '../db.js';
import * as XLSX from 'xlsx';

export const statisticsRouter = express.Router();

// Helper: Normalize district name
function normalizeDistrict(name) {
  if (!name) return '';
  const low = name.trim().toLowerCase();
  if (low.includes('naxçıvan') || low.includes('naxcivan')) return 'Naxçıvan şəhəri';
  if (low.includes('babək') || low.includes('babek')) return 'Babək rayonu';
  if (low.includes('şərur') || low.includes('serur')) return 'Şərur rayonu';
  if (low.includes('ordubad')) return 'Ordubad rayonu';
  if (low.includes('culfa')) return 'Culfa rayonu';
  if (low.includes('kəngərli') || low.includes('kengerli')) return 'Kəngərli rayonu';
  if (low.includes('şahbuz') || low.includes('sahbuz')) return 'Şahbuz rayonu';
  if (low.includes('sədərək') || low.includes('sederek')) return 'Sədərək rayonu';
  return name.trim();
}

// =========================================================================
// 1. GET /api/statistics/datasets
// =========================================================================
statisticsRouter.get('/datasets', (req, res) => {
  try {
    const year = (req.query.year || '2026').toString();
    const type = (req.query.type || 'orta').toString(); // 'orta' | 'ali'
    const metric = (req.query.metric || 'qebul_faizi').toString();
    const district = (req.query.district || 'all').toString();
    const search = (req.query.search || '').toString().toLowerCase().trim();

    let query = `
      SELECT * FROM StatisticalDatasets
      WHERE year = ? AND institution_type = ?
    `;
    const params = [year, type];

    if (metric && metric !== 'all') {
      query += ` AND metric_type = ?`;
      params.push(metric);
    }

    if (district && district !== 'all') {
      query += ` AND district LIKE ?`;
      params.push(`%${district}%`);
    }

    if (search) {
      query += ` AND (LOWER(institution_name) LIKE ? OR LOWER(district) LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY calculated_rate DESC, total_count DESC`;

    const rows = db.prepare(query).all(...params);

    // Calculate true weighted summary
    let totalCountSum = 0;
    let subCount1Sum = 0;
    let subCount2Sum = 0;
    rows.forEach(r => {
      totalCountSum += (r.total_count || 0);
      subCount1Sum += (r.sub_count_1 || 0);
      subCount2Sum += (r.sub_count_2 || 0);
    });

    const weightedRate = totalCountSum > 0 
      ? parseFloat(((subCount1Sum / totalCountSum) * 100).toFixed(1)) 
      : 0;

    res.json({
      success: true,
      year,
      type,
      metric,
      count: rows.length,
      summary: {
        totalInstitutions: rows.length,
        totalCount: totalCountSum,
        subCount1: subCount1Sum,
        subCount2: subCount2Sum,
        weightedRate
      },
      data: rows
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 2. GET /api/statistics/district/:districtName
// =========================================================================
statisticsRouter.get('/district/:districtName', (req, res) => {
  try {
    const rawDistrict = req.params.districtName;
    const district = normalizeDistrict(rawDistrict);
    const year = (req.query.year || '2026').toString();
    const type = (req.query.type || 'orta').toString();
    const metric = (req.query.metric || 'qebul_faizi').toString();
    const search = (req.query.search || '').toString().toLowerCase().trim();

    // 1. Query all schools belonging strictly to this district
    let q = `
      SELECT * FROM StatisticalDatasets
      WHERE year = ? AND institution_type = ? AND district = ?
    `;
    const params = [year, type, district];
    if (metric && metric !== 'all') {
      q += ` AND metric_type = ?`;
      params.push(metric);
    }
    if (search) {
      q += ` AND LOWER(institution_name) LIKE ?`;
      params.push(`%${search}%`);
    }
    q += ` ORDER BY calculated_rate DESC, total_count DESC`;

    const records = db.prepare(q).all(...params);

    // 2. Summary for this district
    let totalInst = records.length;
    let sumTotal = 0;
    let sumSub1 = 0;
    let sumSub2 = 0;

    records.forEach(r => {
      sumTotal += (r.total_count || 0);
      sumSub1 += (r.sub_count_1 || 0);
      sumSub2 += (r.sub_count_2 || 0);
    });

    const districtWeightedRate = sumTotal > 0
      ? parseFloat(((sumSub1 / sumTotal) * 100).toFixed(1))
      : 0;

    // 3. Pre-format chart data
    const maxRate = records.length > 0 ? Math.max(...records.map(r => r.calculated_rate)) : 0;
    const minRate = records.length > 0 ? Math.min(...records.map(r => r.calculated_rate)) : 0;

    const chartData = records.map((r, idx) => {
      const isTop = r.calculated_rate === maxRate && maxRate > 0;
      const isBottom = r.calculated_rate === minRate && minRate < maxRate;
      let colorClass = 'bg-blue-600 dark:bg-blue-500';
      if (isTop) colorClass = 'bg-emerald-600 dark:bg-emerald-500';
      else if (isBottom) colorClass = 'bg-amber-600 dark:bg-amber-500';

      return {
        rank: idx + 1,
        id: r.institution_id,
        name: r.institution_name,
        shortName: r.institution_name.replace(/tam orta məktəb(i)?/i, 'm.').replace(/ümumi orta məktəb(i)?/i, 'ü.o.m.'),
        totalCount: r.total_count,
        subCount1: r.sub_count_1,
        calculatedRate: r.calculated_rate,
        isTop,
        isBottom,
        colorClass
      };
    });

    // 4. All districts ranking for context
    const allDistrictsRaw = db.prepare(`
      SELECT district, 
             count(*) as inst_count,
             sum(total_count) as total_c,
             sum(sub_count_1) as sub1_c
      FROM StatisticalDatasets
      WHERE year = ? AND institution_type = ? AND metric_type = ?
      GROUP BY district
    `).all(year, type, metric);

    const allDistricts = allDistrictsRaw.map(d => {
      const wRate = d.total_c > 0 ? parseFloat(((d.sub1_c / d.total_c) * 100).toFixed(1)) : 0;
      return {
        district: d.district,
        institutionsCount: d.inst_count,
        totalCount: d.total_c,
        subCount1: d.sub1_c,
        weightedRate: wRate
      };
    }).sort((a, b) => b.weightedRate - a.weightedRate);

    const districtRank = allDistricts.findIndex(d => d.district === district) + 1;

    res.json({
      success: true,
      district,
      year,
      type,
      metric,
      summary: {
        institutionsCount: totalInst,
        totalCount: sumTotal,
        subCount1: sumSub1,
        subCount2: sumSub2,
        weightedRate: districtWeightedRate,
        rankAcrossRepublic: districtRank || 1,
        totalDistricts: allDistricts.length
      },
      chartData,
      records: records.map((r, i) => ({ ...r, rank: i + 1 })),
      allDistrictsComparison: allDistricts
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 3. GET /api/statistics/district-comparison
// =========================================================================
statisticsRouter.get('/district-comparison', (req, res) => {
  try {
    const year = (req.query.year || '2026').toString();
    const type = (req.query.type || 'orta').toString();
    const metric = (req.query.metric || 'qebul_faizi').toString();
    const rawDistricts = (req.query.districts || '').toString();

    let targetDistricts = [];
    if (rawDistricts) {
      targetDistricts = rawDistricts.split(',').map(d => normalizeDistrict(d)).filter(Boolean);
    }

    // If none provided, default to top 4 districts
    let query = `
      SELECT district,
             count(*) as inst_count,
             sum(total_count) as total_c,
             sum(sub_count_1) as sub1_c,
             sum(sub_count_2) as sub2_c
      FROM StatisticalDatasets
      WHERE year = ? AND institution_type = ? AND metric_type = ?
    `;
    const params = [year, type, metric];

    if (targetDistricts.length > 0) {
      const placeholders = targetDistricts.map(() => '?').join(',');
      query += ` AND district IN (${placeholders})`;
      params.push(...targetDistricts);
    }

    query += ` GROUP BY district`;

    const rawRows = db.prepare(query).all(...params);

    const comparisonList = rawRows.map(r => {
      const wRate = r.total_c > 0 ? parseFloat(((r.sub1_c / r.total_c) * 100).toFixed(1)) : 0;
      return {
        district: r.district,
        institutionsCount: r.inst_count,
        totalCount: r.total_c,
        subCount1: r.sub1_c,
        subCount2: r.sub2_c,
        weightedRate: wRate
      };
    }).sort((a, b) => b.weightedRate - a.weightedRate);

    // Number with rank
    const rankedComparison = comparisonList.map((c, i) => ({ ...c, rank: i + 1 }));

    // Get school-level breakdown for selected districts
    let schoolsQuery = `
      SELECT * FROM StatisticalDatasets
      WHERE year = ? AND institution_type = ? AND metric_type = ?
    `;
    const sParams = [year, type, metric];
    if (targetDistricts.length > 0) {
      const placeholders = targetDistricts.map(() => '?').join(',');
      schoolsQuery += ` AND district IN (${placeholders})`;
      sParams.push(...targetDistricts);
    }
    schoolsQuery += ` ORDER BY district, calculated_rate DESC`;

    const schools = db.prepare(schoolsQuery).all(...sParams);

    res.json({
      success: true,
      year,
      type,
      metric,
      districts: rankedComparison,
      schoolsBreakdown: schools
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 4. GET /api/statistics/import-history
// =========================================================================
statisticsRouter.get('/import-history', (req, res) => {
  try {
    const logs = db.prepare(`SELECT * FROM StatisticalImportLogs ORDER BY created_at DESC LIMIT 50`).all();
    res.json({ success: true, count: logs.length, history: logs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 5. POST /api/statistics/upload-excel (Preview & Validation)
// =========================================================================
statisticsRouter.post('/upload-excel', (req, res) => {
  try {
    const { fileBase64, fileName, institutionType, year } = req.body;
    if (!fileBase64) {
      return res.status(400).json({ success: false, error: 'Fayl məlumatı boşdur' });
    }

    const buffer = Buffer.from(fileBase64, 'base64');
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

    if (!Array.isArray(rawRows) || rawRows.length === 0) {
      return res.status(400).json({ success: false, error: 'Excel faylında heç bir məlumat sətiri tapılmadı' });
    }

    // Validation engine
    const issues = [];
    const validRows = [];
    const seenKeys = new Set();

    rawRows.forEach((row, index) => {
      const rowNum = index + 2; // Row in Excel (1 is header)
      
      // Look for standard column variants
      const instName = (row['Təhsil müəssisəsinin adı'] || row['Müəssisə adı'] || row['Məktəb adı'] || row['institution_name'] || '').toString().trim();
      const instId = (row['Müəssisə ID-si'] || row['Məktəb ID'] || row['UTİS kodu'] || row['institution_id'] || '').toString().trim();
      const rawDist = (row['Rayon və ya şəhər'] || row['Rayon'] || row['Şəhər'] || row['district'] || '').toString().trim();
      const rowType = (row['Təhsil növü'] || row['Növ'] || row['institution_type'] || institutionType || 'orta').toString().trim().toLowerCase();
      const rowYear = (row['İl'] || row['Statistik il'] || row['year'] || year || '2026').toString().trim();
      const metricLabel = (row['Statistik məlumatın növü'] || row['Göstərici növü'] || row['metric_label'] || 'Qəbul Faizi').toString().trim();
      const totalCountRaw = row['Ümumi say'] || row['Cəmi say'] || row['Məzun sayı'] || row['total_count'];
      const sub1Raw = row['Qəbul olanlar'] || row['İştirakçı sayı'] || row['sub_count_1'] || 0;
      const sub2Raw = row['Kollecə qəbul'] || row['Əlavə say'] || row['sub_count_2'] || 0;
      const rateRaw = row['Qəbul faizi'] || row['Faiz'] || row['Orta bal'] || row['calculated_rate'];

      // Checks
      if (!instName) {
        issues.push({ row: rowNum, column: 'Təhsil müəssisəsinin adı', level: 'error', message: 'Müəssisə adı boş ola bilməz' });
      }

      if (!rawDist) {
        issues.push({ row: rowNum, column: 'Rayon və ya şəhər', level: 'error', message: 'Rayon və ya şəhər qeyd edilməyib' });
      }

      const normDist = normalizeDistrict(rawDist);
      const totalCount = Number(totalCountRaw);
      if (isNaN(totalCount) || totalCount < 0) {
        issues.push({ row: rowNum, column: 'Ümumi say', level: 'error', message: `Ümumi say müsbət ədəd olmalıdır (daxil edilən: "${totalCountRaw}")` });
      }

      const sub1 = Number(sub1Raw) || 0;
      const sub2 = Number(sub2Raw) || 0;

      // Duplicate check
      const dupKey = `${instName.toLowerCase()}_${rowYear}_${metricLabel.toLowerCase()}`;
      if (seenKeys.has(dupKey)) {
        issues.push({ row: rowNum, column: 'Təhsil müəssisəsinin adı', level: 'warning', message: `Təkrar qeyd: "${instName}" üçün ${rowYear}-ci il üzrə ${metricLabel} artıq mövcuddur` });
      } else {
        seenKeys.add(dupKey);
      }

      // Calculate or parse rate
      let calculatedRate = Number(rateRaw);
      if (isNaN(calculatedRate) || calculatedRate === 0) {
        calculatedRate = totalCount > 0 ? parseFloat(((sub1 / totalCount) * 100).toFixed(1)) : 0;
      }

      // Metric Type code
      let metricType = 'qebul_faizi';
      const mLow = metricLabel.toLowerCase();
      if (mLow.includes('məzun') || mLow.includes('mezun')) metricType = 'mezun_sayi';
      else if (mLow.includes('şagird') || mLow.includes('tələbə') || mLow.includes('sagird')) metricType = 'sagird_sayi';
      else if (mLow.includes('iştirak') || mLow.includes('istirak')) metricType = 'istirakci_sayi';
      else if (mLow.includes('bal')) metricType = 'orta_bal';

      validRows.push({
        rowNum,
        institution_id: instId || `inst-gen-${index + 1}`,
        institution_name: instName,
        institution_type: rowType.includes('ali') ? 'ali' : 'orta',
        district: normDist,
        year: rowYear,
        metric_type: metricType,
        metric_label: metricLabel,
        total_count: isNaN(totalCount) ? 0 : totalCount,
        sub_count_1: sub1,
        sub_count_2: sub2,
        calculated_rate: calculatedRate,
        details_json: JSON.stringify({ sourceFile: fileName })
      });
    });

    const errorCount = issues.filter(i => i.level === 'error').length;
    const warningCount = issues.filter(i => i.level === 'warning').length;

    res.json({
      success: true,
      fileName,
      totalRows: rawRows.length,
      validRowsCount: validRows.length - errorCount,
      errorCount,
      warningCount,
      issues,
      previewRows: validRows.slice(0, 50),
      allValidRows: validRows
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message || 'Excel oxunarkən xəta baş verdi' });
  }
});

// =========================================================================
// 6. POST /api/statistics/confirm-import (Commit to DB)
// =========================================================================
statisticsRouter.post('/confirm-import', (req, res) => {
  try {
    const { rows, fileName, institutionType, year, mode, adminName } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ success: false, error: 'Təsdiq üçün sətir tapılmadı' });
    }

    const targetType = institutionType || 'orta';
    const targetYear = year || '2026';
    const importMode = mode === 'replace' ? 'replace' : 'append';
    const now = new Date().toISOString();

    // If replace mode, purge existing records for this type and year
    if (importMode === 'replace') {
      db.prepare(`
        DELETE FROM StatisticalDatasets 
        WHERE institution_type = ? AND year = ?
      `).run(targetType, targetYear);
    }

    const insertStmt = db.prepare(`
      INSERT OR REPLACE INTO StatisticalDatasets (
        id, institution_id, institution_name, institution_type, district, year,
        metric_type, metric_label, total_count, sub_count_1, sub_count_2,
        calculated_rate, details_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let insertedCount = 0;
    for (const r of rows) {
      const rowId = `stat-${targetType}-${(r.institution_id || r.institution_name).replace(/[^a-zA-Z0-9]/g, '_')}-${targetYear}-${r.metric_type}`;
      insertStmt.run(
        rowId,
        r.institution_id || rowId,
        r.institution_name,
        targetType,
        r.district,
        targetYear,
        r.metric_type || 'qebul_faizi',
        r.metric_label || 'Qəbul Faizi',
        r.total_count || 0,
        r.sub_count_1 || 0,
        r.sub_count_2 || 0,
        r.calculated_rate || 0,
        r.details_json || '{}',
        now,
        now
      );
      insertedCount++;
    }

    // Insert history log
    db.prepare(`
      INSERT INTO StatisticalImportLogs (
        id, file_name, institution_type, year, total_rows, valid_rows, error_rows, mode, imported_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-stat-${Date.now()}`,
      fileName || 'imported_file.xlsx',
      targetType,
      targetYear,
      rows.length,
      insertedCount,
      0,
      importMode,
      adminName || 'Admin',
      now
    );

    res.json({
      success: true,
      message: `${insertedCount} sətir statistik məlumat uğurla sistemə əlavə edildi`,
      insertedCount,
      mode: importMode,
      year: targetYear,
      type: targetType
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message || 'Məlumat bazaya yazıla bilmədi' });
  }
});

// =========================================================================
// 7. GET /api/statistics/export-template (Excel template download)
// =========================================================================
statisticsRouter.get('/export-template', (req, res) => {
  try {
    const type = (req.query.type || 'orta').toString(); // 'orta' | 'ali'

    let sampleData = [];
    if (type === 'ali') {
      sampleData = [
        {
          'Təhsil müəssisəsinin adı': 'Naxçıvan Dövlət Universiteti',
          'Müəssisə ID-si': 'ali-ndu',
          'Təhsil növü': 'ali',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 1850,
          'Qəbul olanlar': 1782,
          'Kollecə qəbul': 0,
          'Qəbul faizi': 96.3
        },
        {
          'Təhsil müəssisəsinin adı': 'Naxçıvan Müəllimlər İnstitutu',
          'Müəssisə ID-si': 'ali-nmi',
          'Təhsil növü': 'ali',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 520,
          'Qəbul olanlar': 494,
          'Kollecə qəbul': 0,
          'Qəbul faizi': 95.0
        },
        {
          'Təhsil müəssisəsinin adı': 'Naxçıvan Tibb Kolleci',
          'Müəssisə ID-si': 'ali-tibbkol',
          'Təhsil növü': 'ali',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 350,
          'Qəbul olanlar': 350,
          'Kollecə qəbul': 0,
          'Qəbul faizi': 100.0
        }
      ];
    } else {
      sampleData = [
        {
          'Təhsil müəssisəsinin adı': 'Naxçıvan şəhər 14 nömrəli tam orta məktəb',
          'Müəssisə ID-si': 'sch-nax-010',
          'Təhsil növü': 'orta',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 110,
          'Qəbul olanlar': 85,
          'Kollecə qəbul': 15,
          'Qəbul faizi': 90.9
        },
        {
          'Təhsil müəssisəsinin adı': 'Cəhri qəsəbə 1 nömrəli tam orta məktəb',
          'Müəssisə ID-si': 'sch-bab-005',
          'Təhsil növü': 'orta',
          'Rayon və ya şəhər': 'Babək rayonu',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 88,
          'Qəbul olanlar': 72,
          'Kollecə qəbul': 12,
          'Qəbul faizi': 95.5
        },
        {
          'Təhsil müəssisəsinin adı': 'Heydər Əliyev adına Hərbi Lisey',
          'Müəssisə ID-si': 'sch-nax-022',
          'Təhsil növü': 'orta',
          'Rayon və ya şəhər': 'Naxçıvan şəhəri',
          'Statistik il': '2026',
          'Statistik məlumatın növü': 'Qəbul Faizi',
          'Ümumi say': 96,
          'Qəbul olanlar': 92,
          'Kollecə qəbul': 2,
          'Qəbul faizi': 97.9
        }
      ];
    }

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Statistika');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `BILORA_Statistika_Sablon_${type === 'ali' ? 'Ali_Tehsil' : 'Orta_Mekteb'}.xlsx`;

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
