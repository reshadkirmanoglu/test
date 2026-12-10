// src/lib/lessonPlanExporter.ts
// ATROQ Education — Dərs İcmalının Peşəkar A4 PDF (jsPDF + NotoSans Unicode) və Word (.doc) İxracı

import { jsPDF } from 'jspdf';
import type { LessonPlanData } from '../types/lessonPlan';
import { MATERIAL_TYPE_DEFINITIONS, STAGE_DEFINITIONS } from './lessonPlanConstants';

let cachedFontBase64: { regular: string; bold: string; italic: string } | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(''));
}

async function loadUnicodeFonts(): Promise<{ regular: string; bold: string; italic: string }> {
  if (cachedFontBase64) return cachedFontBase64;
  const base = (import.meta as any).env?.BASE_URL || './';
  const resolveFont = (file: string) => {
    if (base === './' || base === '') return `/fonts/${file}`;
    return `${base.replace(/\/$/, '')}/fonts/${file}`;
  };
  const fetchFont = async (file: string) => {
    const urls = [resolveFont(file), `./fonts/${file}`, `/fonts/${file}`];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          return arrayBufferToBase64(await res.arrayBuffer());
        }
      } catch {}
    }
    throw new Error(`Şrift faylı yüklənə bilmədi: ${file}`);
  };
  const [regular, bold, italic] = await Promise.all([
    fetchFont('NotoSans-Regular.ttf'),
    fetchFont('NotoSans-Bold.ttf'),
    fetchFont('NotoSans-Italic.ttf'),
  ]);
  cachedFontBase64 = { regular, bold, italic };
  return cachedFontBase64;
}

function safeFileName(meta: LessonPlanData['meta'], ext: string): string {
  const raw = `${meta.grade || 'sinif'}_${meta.subject || 'fenn'}_${meta.topic || 'ders_icmali'}`
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, '_')
    .slice(0, 80);
  return `Ders_Icmali_${raw || 'ATROQ'}.${ext}`;
}

export async function exportLessonPlanToPdf(
  plan: LessonPlanData,
  options?: { returnBlob?: boolean }
): Promise<Blob | void> {
  const fonts = await loadUnicodeFonts();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.addFileToVFS('NotoSans-Regular.ttf', fonts.regular);
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  doc.addFileToVFS('NotoSans-Bold.ttf', fonts.bold);
  doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
  doc.addFileToVFS('NotoSans-Italic.ttf', fonts.italic);
  doc.addFont('NotoSans-Italic.ttf', 'NotoSans', 'italic');

  const PAGE_W = 210;
  const PAGE_H = 297;
  const MARGIN_X = 16;
  const MARGIN_TOP = 16;
  const MARGIN_BOTTOM = 18;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const MAX_Y = PAGE_H - MARGIN_BOTTOM;

  let y = MARGIN_TOP;

  const setFont = (style: 'normal' | 'bold' | 'italic' = 'normal', size = 10) => {
    doc.setFont('NotoSans', style);
    doc.setFontSize(size);
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > MAX_Y) {
      doc.addPage();
      y = MARGIN_TOP;
    }
  };

  const drawSectionHeading = (num: string, title: string) => {
    ensureSpace(14);
    y += 2;
    doc.setFillColor(238, 245, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, 8, 1.5, 1.5, 'FD');
    setFont('bold', 10.5);
    doc.setTextColor(15, 52, 115);
    doc.text(`${num}. ${title.toUpperCase()}`, MARGIN_X + 3, y + 5.5);
    doc.setTextColor(15, 23, 42);
    y += 10.5;
  };

  const drawSubHeading = (title: string) => {
    ensureSpace(9);
    setFont('bold', 9.5);
    doc.setTextColor(30, 58, 138);
    doc.text(title, MARGIN_X, y + 3.5);
    doc.setTextColor(15, 23, 42);
    y += 5.5;
  };

  const drawParagraph = (text: string, opts?: { indent?: number; size?: number; style?: 'normal' | 'italic' | 'bold'; color?: [number, number, number] }) => {
    const clean = (text || '').trim();
    if (!clean) return;
    const indent = opts?.indent ?? 0;
    const size = opts?.size ?? 9.5;
    const lineH = size * 0.48;
    setFont(opts?.style || 'normal', size);
    if (opts?.color) {
      doc.setTextColor(...opts.color);
    } else {
      doc.setTextColor(15, 23, 42);
    }

    const paragraphs = clean.split('\n');
    for (const para of paragraphs) {
      if (!para.trim()) {
        y += 2;
        continue;
      }
      const lines = doc.splitTextToSize(para, CONTENT_W - indent);
      for (const line of lines) {
        if (y + lineH > MAX_Y) {
          doc.addPage();
          y = MARGIN_TOP;
          setFont(opts?.style || 'normal', size);
          if (opts?.color) doc.setTextColor(...opts.color);
          else doc.setTextColor(15, 23, 42);
        }
        doc.text(line, MARGIN_X + indent, y + lineH * 0.78);
        y += lineH;
      }
    }
    y += 1.5;
  };

  const drawKeyValueRow = (label: string, value: string) => {
    const clean = (value || '').trim();
    if (!clean) return;
    drawSubHeading(label);
    drawParagraph(clean, { indent: 2 });
  };

  const drawTable = (headers: string[], rows: string[][], colWidths: number[]) => {
    const padX = 2;
    const padY = 2;
    const lineH = 4.2;

    const drawHeaderRow = () => {
      ensureSpace(9);
      doc.setFillColor(22, 119, 255);
      doc.setDrawColor(22, 119, 255);
      doc.rect(MARGIN_X, y, CONTENT_W, 7.5, 'FD');
      setFont('bold', 8.8);
      doc.setTextColor(255, 255, 255);
      let x = MARGIN_X;
      headers.forEach((h, idx) => {
        doc.text(h, x + padX, y + 5.1);
        x += colWidths[idx];
      });
      doc.setTextColor(15, 23, 42);
      y += 7.5;
    };

    drawHeaderRow();

    rows.forEach((row, rIdx) => {
      setFont('normal', 8.6);
      const cellLines = row.map((cell, idx) =>
        doc.splitTextToSize(String(cell || '—'), Math.max(10, colWidths[idx] - padX * 2))
      );
      const maxLines = Math.max(1, ...cellLines.map((l) => l.length));
      const rowH = maxLines * lineH + padY * 2;

      if (y + rowH > MAX_Y) {
        doc.addPage();
        y = MARGIN_TOP;
        drawHeaderRow();
        setFont('normal', 8.6);
      }

      if (rIdx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
      }
      doc.setDrawColor(203, 213, 225);
      doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'S');

      let x = MARGIN_X;
      cellLines.forEach((lines, idx) => {
        if (idx > 0) {
          doc.line(x, y, x, y + rowH);
        }
        lines.forEach((ln: string, li: number) => {
          doc.text(ln, x + padX, y + padY + (li + 1) * lineH - 0.8);
        });
        x += colWidths[idx];
      });
      y += rowH;
    });

    y += 3;
  };

  // ==========================================
  // 1. RƏSMİ MƏKTƏB SƏNƏDİ BAŞLIĞI
  // ==========================================
  const { meta, standards } = plan;

  setFont('bold', 9.5);
  doc.setTextColor(71, 85, 105);
  const schoolLine = (meta.schoolName || 'Ümumtəhsil Məktəbi').toUpperCase();
  doc.text(schoolLine, PAGE_W / 2, y + 3, { align: 'center', maxWidth: CONTENT_W });
  y += 6.5;

  setFont('bold', 14);
  doc.setTextColor(15, 23, 42);
  doc.text('GÜNDƏLİK DƏRS İCMALI', PAGE_W / 2, y + 4, { align: 'center' });
  y += 7;

  doc.setDrawColor(22, 119, 255);
  doc.setLineWidth(0.6);
  doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
  doc.setLineWidth(0.2);
  y += 4;

  // İlkin Məlumatlar Cədvəli (2 sütun cütlükləri)
  const metaRows: string[][] = [
    ['Məktəb:', meta.schoolName || '—', 'Tədris ili:', meta.academicYear || '—'],
    ['Müəllim:', meta.teacherName || '—', 'Tarix:', meta.lessonDate || '—'],
    ['Sinif:', meta.grade || '—', 'Dərsin № / Müddəti:', `№ ${meta.lessonNumber || '1'} / ${meta.durationMinutes || 45} dəq.`],
    ['Fənn:', meta.subject || '—', 'Şagird sayı / Dil:', `${meta.studentCount || '—'} / ${meta.language || 'Azərbaycan dili'}`],
    ['Dərsin tipi:', meta.lessonType || '—', 'Keçirilmə forması:', meta.lessonForm || '—'],
  ];

  drawTable(
    ['Göstərici', 'Məlumat', 'Göstərici', 'Məlumat'],
    metaRows,
    [28, 61, 32, 57]
  );

  // Mövzu qutusu
  ensureSpace(14);
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  const topicLines = doc.splitTextToSize(`MÖVZU: ${meta.topic || '—'}`, CONTENT_W - 6);
  const topicBoxH = Math.max(9, topicLines.length * 5 + 4);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, topicBoxH, 1.5, 1.5, 'FD');
  setFont('bold', 10.5);
  doc.setTextColor(15, 23, 42);
  topicLines.forEach((ln: string, i: number) => {
    doc.text(ln, MARGIN_X + 3, y + 5.5 + i * 5);
  });
  y += topicBoxH + 4;

  // ==========================================
  // 2. TƏDRİS STANDARTLARI
  // ==========================================
  let secNum = 1;
  const hasStandards =
    standards.contentStandard ||
    standards.subStandard ||
    standards.learningObjective ||
    standards.learningOutcomes ||
    standards.keyCompetencies ||
    standards.interdisciplinary ||
    standards.skills;

  if (hasStandards) {
    drawSectionHeading(String(secNum++), 'Dərsin Tədris Standartları');
    if (standards.isAiSuggested) {
      drawParagraph(
        'Qeyd: Aşağıdakı standartlar AI təklifidir və rəsmi təsdiqlənmiş dövlət standartı deyil — istifadədən əvvəl fənn kurikulumu ilə yoxlanılmalıdır.',
        { size: 8.5, style: 'italic', color: [180, 83, 9] }
      );
    }
    drawKeyValueRow('Məzmun standartı:', standards.contentStandard);
    drawKeyValueRow('Alt standart:', standards.subStandard);
    drawKeyValueRow('Təlim məqsədi:', standards.learningObjective);
    drawKeyValueRow('Təlim nəticələri:', standards.learningOutcomes);
    drawKeyValueRow('Əsas kompetensiyalar:', standards.keyCompetencies);
    drawKeyValueRow('Fənlərarası inteqrasiya:', standards.interdisciplinary);
    drawKeyValueRow('Formalaşdırılacaq bacarıqlar:', standards.skills);
  }

  // ==========================================
  // 3. METODİKİ STRUKTUR
  // ==========================================
  drawSectionHeading(String(secNum++), 'Dərsin Metodiki Strukturu');
  if (plan.concept) {
    drawKeyValueRow('Dərsin metodiki ideyası:', plan.concept);
  }
  drawKeyValueRow('Ümumi məqsəd:', plan.goals.general);
  drawKeyValueRow('Biliklərin mənimsənilməsi:', plan.goals.knowledge);
  drawKeyValueRow('Bacarıqların inkişafı:', plan.goals.skills);
  drawKeyValueRow('Praktik tətbiq:', plan.goals.practical);
  drawKeyValueRow('Tərbiyəvi məqsəd:', plan.goals.upbringing);

  drawSubHeading('Gözlənilən təlim nəticələri (Dərsin sonunda şagird):');
  drawKeyValueRow('Nəyi bilməlidir?', plan.outcomes.know);
  drawKeyValueRow('Nəyi izah etməlidir?', plan.outcomes.explain);
  drawKeyValueRow('Hansı tapşırıqları yerinə yetirməlidir?', plan.outcomes.perform);
  drawKeyValueRow('Hansı bacarıqları nümayiş etdirməlidir?', plan.outcomes.demonstrate);

  if (plan.methods.length > 0) {
    drawKeyValueRow('Təlim metodları:', plan.methods.join(', '));
  }
  if (plan.methodsRationale) {
    drawParagraph(plan.methodsRationale, { indent: 2, style: 'italic', size: 9 });
  }
  if (plan.resources.length > 0) {
    drawKeyValueRow('Resurslar:', plan.resources.join(', '));
  }
  if (plan.extraResources) {
    drawKeyValueRow('Əlavə resurslar:', plan.extraResources);
  }

  // ==========================================
  // 4. DƏRSİN ZAMAN BÖLGÜSÜ CƏDVƏLİ
  // ==========================================
  const hiddenSet = new Set(plan.hiddenStages || []);
  const activeStages = STAGE_DEFINITIONS.filter((s) => !hiddenSet.has(s.key));
  const totalMinutes = activeStages.reduce((acc, s) => acc + (Number(plan.stages[s.key]?.minutes) || 0), 0);

  drawSectionHeading(String(secNum++), 'Dərsin Zaman Bölgüsü');
  drawTable(
    ['№', 'Dərsin mərhələsi', 'Müddət'],
    [
      ...activeStages.map((s, idx) => [
        String(idx + 1),
        s.title,
        `${plan.stages[s.key]?.minutes || 0} dəq.`,
      ]),
      ['', 'CƏMİ', `${totalMinutes} dəq.`],
    ],
    [14, 134, 30]
  );

  // ==========================================
  // 5. DƏRSİN GEDİŞATI – ƏSAS HİSSƏ
  // ==========================================
  drawSectionHeading(String(secNum++), 'Dərsin Gedişatı');
  activeStages.forEach((def, idx) => {
    const st = plan.stages[def.key];
    if (!st) return;
    ensureSpace(16);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, 7, 1, 1, 'FD');
    setFont('bold', 9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${idx + 1}. ${def.title}`, MARGIN_X + 2.5, y + 4.9);
    doc.setTextColor(22, 119, 255);
    doc.text(`${st.minutes} dəq.`, MARGIN_X + CONTENT_W - 2.5, y + 4.9, { align: 'right' });
    doc.setTextColor(15, 23, 42);
    y += 9;

    if (st.content) drawParagraph(st.content, { indent: 1 });
    if (st.teacher) {
      drawSubHeading('Müəllimin fəaliyyəti:');
      drawParagraph(st.teacher, { indent: 3 });
    }
    if (st.student) {
      drawSubHeading('Şagirdlərin fəaliyyəti:');
      drawParagraph(st.student, { indent: 3 });
    }
    if (def.key === 'assessment' && st.rubric && st.rubric.length > 0) {
      drawSubHeading('Qiymətləndirmə meyarları və nailiyyət səviyyələri:');
      drawTable(
        ['Meyar', 'I səviyyə', 'II səviyyə', 'III səviyyə', 'IV səviyyə'],
        st.rubric.map((r) => [r.criterion, r.levels[0], r.levels[1], r.levels[2], r.levels[3]]),
        [46, 33, 33, 33, 33]
      );
    }
    y += 1.5;
  });

  // ==========================================
  // 6. DİFERENSİALLAŞDIRMA
  // ==========================================
  const diff = plan.differentiation;
  if (diff.support || diff.core || diff.advanced) {
    drawSectionHeading(String(secNum++), 'Diferensiallaşdırma və Fərqli Səviyyəli Tapşırıqlar');
    drawKeyValueRow('Dəstəyə ehtiyacı olan şagirdlər üçün:', diff.support);
    drawKeyValueRow('Orta səviyyəli şagirdlər üçün:', diff.core);
    drawKeyValueRow('Yüksək nailiyyətli şagirdlər üçün yaradıcı tapşırıqlar:', diff.advanced);
  }

  // ==========================================
  // 7. ƏLAVƏ BÖLMƏLƏR (MÜƏLLİMİN ƏLAVƏ ETDİKLƏRİ)
  // ==========================================
  if (plan.customSections && plan.customSections.length > 0) {
    for (const cs of plan.customSections) {
      if (!cs.title && !cs.content) continue;
      drawSectionHeading(String(secNum++), cs.title || 'Əlavə bölmə');
      drawParagraph(cs.content);
    }
  }

  // ==========================================
  // 8. MÜƏLLİM ÜÇÜN ƏLAVƏ MATERİALLAR
  // ==========================================
  const pdfMaterials = (plan.materials || []).filter((m) => m.includeInPdf !== false && m.content.trim());
  if (pdfMaterials.length > 0) {
    drawSectionHeading(String(secNum++), 'Müəllim üçün Əlavə Materiallar');
    for (const mat of pdfMaterials) {
      const def = MATERIAL_TYPE_DEFINITIONS.find((d) => d.key === mat.type);
      drawSubHeading(`${mat.title || def?.label || 'Əlavə material'}`);
      drawParagraph(mat.content, { indent: 2 });
    }
  }

  // ==========================================
  // 9. MÜƏLLİMİN QEYDLƏRİ VƏ İMZA SAHƏSİ
  // ==========================================
  ensureSpace(36);
  drawSectionHeading(String(secNum++), 'Müəllimin Qeydləri və Təsdiq');
  if (plan.teacherNotes && plan.teacherNotes.trim()) {
    drawParagraph(plan.teacherNotes, { indent: 1 });
  } else {
    doc.setDrawColor(203, 213, 225);
    for (let i = 0; i < 3; i++) {
      y += 6;
      doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
    }
    y += 4;
  }

  ensureSpace(22);
  y += 4;
  setFont('bold', 9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Müəllim: ${meta.teacherName || '___________________________'}`, MARGIN_X, y);
  doc.text('İmza: _____________________', PAGE_W - MARGIN_X, y, { align: 'right' });
  y += 7;
  setFont('normal', 9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Tarix: ${meta.lessonDate || '____.___.20___'}`, MARGIN_X, y);
  doc.text('Metodbirləşmə rəhbəri / Direktor müavini: _________________', PAGE_W - MARGIN_X, y, {
    align: 'right',
  });

  // ==========================================
  // SƏHİFƏ NÖMRƏLƏRİ VƏ ALT SƏTİR
  // ==========================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(MARGIN_X, PAGE_H - 13, PAGE_W - MARGIN_X, PAGE_H - 13);
    setFont('normal', 8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `ATROQ Education • Dərs İcmalı • ${meta.subject || ''} (${meta.grade || ''})`,
      MARGIN_X,
      PAGE_H - 8.5
    );
    doc.text(`Səhifə ${p} / ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 8.5, { align: 'right' });
  }

  if (options?.returnBlob) {
    return doc.output('blob');
  }
  doc.save(safeFileName(meta, 'pdf'));
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');
}

/**
 * Word (.doc) formatında ixrac — UTF-8 BOM + A4 səhifə parametrləri
 */
export function exportLessonPlanToWord(plan: LessonPlanData): void {
  const { meta, standards } = plan;
  const hiddenSet = new Set(plan.hiddenStages || []);
  const activeStages = STAGE_DEFINITIONS.filter((s) => !hiddenSet.has(s.key));
  const totalMinutes = activeStages.reduce((acc, s) => acc + (Number(plan.stages[s.key]?.minutes) || 0), 0);

  const stagesHtml = activeStages
    .map((def, idx) => {
      const st = plan.stages[def.key];
      const rubricHtml =
        def.key === 'assessment' && st?.rubric?.length
          ? `<table><thead><tr><th>Meyar</th><th>I səviyyə</th><th>II səviyyə</th><th>III səviyyə</th><th>IV səviyyə</th></tr></thead><tbody>${st.rubric
              .map(
                (r) =>
                  `<tr><td><b>${escapeHtml(r.criterion)}</b></td><td>${escapeHtml(r.levels[0])}</td><td>${escapeHtml(r.levels[1])}</td><td>${escapeHtml(r.levels[2])}</td><td>${escapeHtml(r.levels[3])}</td></tr>`
              )
              .join('')}</tbody></table>`
          : '';
      return `
        <h3>${idx + 1}. ${escapeHtml(def.title)} (${st?.minutes || 0} dəq.)</h3>
        ${st?.content ? `<p>${escapeHtml(st.content)}</p>` : ''}
        ${st?.teacher ? `<p><b>Müəllimin fəaliyyəti:</b><br/>${escapeHtml(st.teacher)}</p>` : ''}
        ${st?.student ? `<p><b>Şagirdlərin fəaliyyəti:</b><br/>${escapeHtml(st.student)}</p>` : ''}
        ${rubricHtml}
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="az">
<head>
<meta charset="utf-8" />
<title>Dərs İcmalı — ${escapeHtml(meta.topic)}</title>
<style>
  @page { size: A4 portrait; margin: 18mm 16mm; }
  body { font-family: 'Calibri', 'Arial', sans-serif; font-size: 11pt; color: #0f172a; line-height: 1.45; }
  h1 { text-align: center; font-size: 15pt; margin: 4pt 0 10pt; color: #0f3473; }
  .school { text-align: center; font-size: 10pt; font-weight: bold; color: #475569; text-transform: uppercase; }
  h2 { font-size: 12pt; color: #0f3473; background: #eef5ff; padding: 4pt 8pt; border-left: 3pt solid #1677ff; margin-top: 14pt; }
  h3 { font-size: 11pt; color: #1e3a8a; margin: 10pt 0 4pt; }
  table { width: 100%; border-collapse: collapse; margin: 6pt 0 10pt; font-size: 10pt; }
  th, td { border: 1px solid #cbd5e1; padding: 5pt 6pt; text-align: left; vertical-align: top; }
  th { background: #1677ff; color: #ffffff; }
  .warn { color: #b45309; font-style: italic; font-size: 9.5pt; }
  .sign { margin-top: 24pt; width: 100%; border: none; }
  .sign td { border: none; padding: 6pt 0; }
</style>
</head>
<body>
  <div class="school">${escapeHtml(meta.schoolName || 'Ümumtəhsil Məktəbi')}</div>
  <h1>GÜNDƏLİK DƏRS İCMALI</h1>
  <table>
    <tr><td><b>Məktəb</b></td><td>${escapeHtml(meta.schoolName)}</td><td><b>Tədris ili</b></td><td>${escapeHtml(meta.academicYear)}</td></tr>
    <tr><td><b>Müəllim</b></td><td>${escapeHtml(meta.teacherName)}</td><td><b>Tarix</b></td><td>${escapeHtml(meta.lessonDate)}</td></tr>
    <tr><td><b>Sinif / Fənn</b></td><td>${escapeHtml(meta.grade)} — ${escapeHtml(meta.subject)}</td><td><b>Dərs № / Müddət</b></td><td>№ ${escapeHtml(meta.lessonNumber)} / ${meta.durationMinutes} dəq.</td></tr>
    <tr><td><b>Dərsin tipi</b></td><td>${escapeHtml(meta.lessonType)}</td><td><b>Forma / Dil / Şagird</b></td><td>${escapeHtml(meta.lessonForm)} / ${escapeHtml(meta.language)} / ${meta.studentCount} nəfər</td></tr>
    <tr><td><b>Mövzu</b></td><td colspan="3"><b>${escapeHtml(meta.topic)}</b></td></tr>
  </table>

  <h2>1. Tədris Standartları</h2>
  ${standards.isAiSuggested ? '<p class="warn">Qeyd: Bu standartlar AI təklifidir, rəsmi dövlət sənədi deyil.</p>' : ''}
  <p><b>Məzmun standartı:</b> ${escapeHtml(standards.contentStandard)}<br/>
  <b>Alt standart:</b> ${escapeHtml(standards.subStandard)}<br/>
  <b>Təlim məqsədi:</b> ${escapeHtml(standards.learningObjective)}<br/>
  <b>Təlim nəticələri:</b><br/>${escapeHtml(standards.learningOutcomes)}<br/>
  <b>Əsas kompetensiyalar:</b><br/>${escapeHtml(standards.keyCompetencies)}<br/>
  <b>Fənlərarası inteqrasiya:</b> ${escapeHtml(standards.interdisciplinary)}<br/>
  <b>Formalaşdırılacaq bacarıqlar:</b><br/>${escapeHtml(standards.skills)}</p>

  <h2>2. Dərsin Metodiki Strukturu</h2>
  <p><b>Ümumi məqsəd:</b> ${escapeHtml(plan.goals.general)}<br/>
  <b>Biliklərin mənimsənilməsi:</b> ${escapeHtml(plan.goals.knowledge)}<br/>
  <b>Bacarıqların inkişafı:</b> ${escapeHtml(plan.goals.skills)}<br/>
  <b>Praktik tətbiq:</b> ${escapeHtml(plan.goals.practical)}<br/>
  <b>Tərbiyəvi məqsəd:</b> ${escapeHtml(plan.goals.upbringing)}</p>
  <p><b>Gözlənilən nəticələr:</b><br/>
  <i>Nəyi bilməlidir:</i><br/>${escapeHtml(plan.outcomes.know)}<br/>
  <i>Nəyi izah etməlidir:</i><br/>${escapeHtml(plan.outcomes.explain)}<br/>
  <i>Hansı tapşırıqları yerinə yetirməlidir:</i><br/>${escapeHtml(plan.outcomes.perform)}<br/>
  <i>Hansı bacarıqları nümayiş etdirməlidir:</i><br/>${escapeHtml(plan.outcomes.demonstrate)}</p>
  <p><b>Təlim metodları:</b> ${escapeHtml(plan.methods.join(', '))}<br/>
  <b>Resurslar:</b> ${escapeHtml(plan.resources.join(', '))}<br/>
  ${plan.extraResources ? `<b>Əlavə resurslar:</b><br/>${escapeHtml(plan.extraResources)}` : ''}</p>

  <h2>3. Dərsin Zaman Bölgüsü</h2>
  <table>
    <thead><tr><th>№</th><th>Dərsin mərhələsi</th><th>Müddət</th></tr></thead>
    <tbody>
      ${activeStages.map((s, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(s.title)}</td><td>${plan.stages[s.key]?.minutes || 0} dəq.</td></tr>`).join('')}
      <tr><td colspan="2"><b>Cəmi</b></td><td><b>${totalMinutes} dəq.</b></td></tr>
    </tbody>
  </table>

  <h2>4. Dərsin Gedişatı</h2>
  ${stagesHtml}

  <h2>5. Diferensiallaşdırma</h2>
  <p><b>Dəstəyə ehtiyacı olan şagirdlər:</b><br/>${escapeHtml(plan.differentiation.support)}</p>
  <p><b>Orta səviyyəli şagirdlər:</b><br/>${escapeHtml(plan.differentiation.core)}</p>
  <p><b>Yüksək nailiyyətli şagirdlər:</b><br/>${escapeHtml(plan.differentiation.advanced)}</p>

  ${
    plan.materials?.length
      ? `<h2>6. Əlavə Materiallar</h2>${plan.materials
          .map((m) => `<h3>${escapeHtml(m.title)}</h3><p>${escapeHtml(m.content)}</p>`)
          .join('')}`
      : ''
  }

  <h2>Müəllimin Qeydləri və İmza</h2>
  <p>${escapeHtml(plan.teacherNotes || '')}</p>
  <table class="sign">
    <tr><td><b>Müəllim:</b> ${escapeHtml(meta.teacherName || '___________________')}</td><td style="text-align:right"><b>İmza:</b> ___________________</td></tr>
    <tr><td><b>Tarix:</b> ${escapeHtml(meta.lessonDate)}</td><td style="text-align:right"><b>Təsdiq:</b> ___________________</td></tr>
  </table>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeFileName(meta, 'doc');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
