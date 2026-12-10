// src/lib/pdfMaterialExtractor.ts
// PDF dərs materialının səhifə-səhifə mətn çıxarışı və skan edilmiş səhifələr üçün OCR dəstəyi
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfExtractedPage {
  id: string;
  fileName: string;
  pageNumber: number;
  text: string;
  charCount: number;
  isScanned: boolean;
  imageDataUrl?: string;
  selected: boolean;
}

export interface PdfExtractionProgress {
  fileName: string;
  currentPage: number;
  totalPages: number;
  percent: number;
}

/**
 * Bir və ya bir neçə PDF faylından səhifə-səhifə mətn (və skan olunmuş səhifələr üçün şəkil) çıxarır.
 */
export async function extractPagesFromPdfFiles(
  files: File[],
  onProgress?: (p: PdfExtractionProgress) => void
): Promise<PdfExtractedPage[]> {
  const allPages: PdfExtractedPage[] = [];

  for (const file of files) {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    const totalPages = pdf.numPages;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      if (onProgress) {
        onProgress({
          fileName: file.name,
          currentPage: pageNum,
          totalPages,
          percent: Math.round((pageNum / totalPages) * 100),
        });
      }

      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const rawText = (textContent.items as any[])
        .map((item) => (typeof item.str === 'string' ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      const isScanned = rawText.length < 35;
      let imageDataUrl: string | undefined;

      if (isScanned) {
        try {
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (ctx) {
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvas, canvasContext: ctx, viewport }).promise;
            imageDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          }
        } catch (renderErr) {
          console.warn('Scanned PDF page render warning:', renderErr);
        }
      }

      allPages.push({
        id: `${file.name}::p${pageNum}`,
        fileName: file.name,
        pageNumber: pageNum,
        text: rawText,
        charCount: rawText.length,
        isScanned,
        imageDataUrl,
        selected: true,
      });
    }
  }

  return allPages;
}

/**
 * Skan edilmiş PDF səhifələri üçün Gemini Vision OCR (API açarı varsa).
 */
export async function runGeminiOcrForPage(
  imageDataUrl: string,
  apiKey: string,
  model: string = 'gemini-2.5-flash'
): Promise<string> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('OCR üçün Gemini API açarı daxil edilməyib.');
  }
  const base64Data = imageDataUrl.split(',')[1] || '';
  if (!base64Data) return '';

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: 'Bu dərs materialı səhifəsindəki bütün mətni, düsturları (LaTeX $...$ ilə) və cədvəl məlumatlarını dəqiq Azərbaycan dilində (və ya sənədin öz dilində) köçür. Şərh əlavə etmə, yalnız mətni qaytar.',
            },
            {
              inline_data: {
                mime_type: 'image/jpeg',
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.1, maxOutputTokens: 2048 },
    }),
  });

  if (!res.ok) {
    throw new Error(`OCR xətası (${res.status})`);
  }
  const json = await res.json();
  return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

/**
 * Seçilmiş səhifələrdən əsas mövzu və açar sözləri lokallaşdırılmış şəkildə çıxarır.
 */
export function extractKeyTopicsFromPages(pages: PdfExtractedPage[]): string[] {
  const selectedText = pages
    .filter((p) => p.selected && p.text.trim().length > 0)
    .map((p) => p.text)
    .join('\n');

  if (!selectedText.trim()) return [];

  // Başlıq tipli qısa cümlələri və ya tez-tez rast gəlinən terminləri seçirik
  const sentences = selectedText
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6 && s.length <= 75);

  const candidates = new Set<string>();
  for (const s of sentences) {
    if (/^[A-ZƏÖÜŞÇĞİI0-9]/.test(s) && s.split(/\s+/).length <= 7) {
      candidates.add(s);
    }
    if (candidates.size >= 8) break;
  }

  return Array.from(candidates);
}
