import { aiAuthHeaders } from '../lib/aiAuthHeaders';
// src/components/DocSnippetModal.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import { sanitizeMathClipboardText } from '../lib/mathClipboardSanitizer';
import { getStoredAiConfig } from '../lib/geminiAiService';
import { parseSingleCroppedQuestion, itemsToOrderedLines, PdfTextSpan } from '../lib/documentQuestionParser';
import {
  Scissors,
  X,
  FileText,
  Upload,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  Layers,
  Copy,
  Sparkles,
  RefreshCw,
  BookOpen,
  Hand
} from 'lucide-react';

interface DocSnippetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (target: string, content: string, type: 'text' | 'image') => void;
  onInsertStructured?: (parsed: {
    question_text: string;
    options: Array<{ id: string; text: string }>;
    correct_answer?: string;
  }) => void;
  initialTarget?: string; // 'question' | 'situation' | 'opt-A' | 'opt-B' | 'opt-C' | 'opt-D' | 'opt-E'
  defaultDocUrl?: string | null;
  allowSituation?: boolean;
}

interface CropRect {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  canvasIdx: number;
}

export const DocSnippetModal: React.FC<DocSnippetModalProps> = ({
  isOpen,
  onClose,
  onInsert,
  onInsertStructured,
  initialTarget = 'question',
  defaultDocUrl = '/sample_exam.pdf',
  allowSituation = false,
}) => {
  const [target, setTarget] = useState<string>(initialTarget);
  const [docUrl, setDocUrl] = useState<string>(defaultDocUrl || '/sample_exam.pdf');
  const [docName, setDocName] = useState<string>(defaultDocUrl || '/sample_exam.pdf');
  const [docType, setDocType] = useState<'pdf' | 'docx'>('pdf');
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [wordHtml, setWordHtml] = useState<string>('');
  const [scale, setScale] = useState<number>(1.15);
  const [loading, setLoading] = useState<boolean>(false);
  const [activeTool, setActiveTool] = useState<'crop' | 'select'>('crop');

  // Cropping & Panning State
  const [isMouseDown, setIsMouseDown] = useState<boolean>(false);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [previewSnippetUrl, setPreviewSnippetUrl] = useState<string | null>(null);
  const [extractedCropText, setExtractedCropText] = useState<string>('');
  const [extractingText, setExtractingText] = useState<boolean>(false);
  const [manualText, setManualText] = useState<string>('');
  const [actionSuccess, setActionSuccess] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const panStartRef = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number } | null>(null);
  const pageCanvasRefs = useRef<{ [key: number]: HTMLCanvasElement | null }>({});
  const renderTasksRef = useRef<{ [key: number]: pdfjsLib.RenderTask | null }>({});
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setTarget(initialTarget);
  }, [initialTarget]);

  // Load Document
  const loadDocument = useCallback(async (url: string, fileNameHint?: string) => {
    setLoading(true);
    const checkName = (fileNameHint || url).toLowerCase();
    const isDocx = checkName.endsWith('.docx') || checkName.endsWith('.doc');

    if (isDocx) {
      setDocType('docx');
      setPdfDoc(null);
      try {
        const res = await fetch(url);
        const buffer = await res.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
        setWordHtml(result.value);
      } catch (err) {
        console.warn('Could not load Word file, fallback to PDF', err);
        setDocType('pdf');
        const doc = await pdfjsLib.getDocument({ url: '/sample_exam.pdf' }).promise;
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
      } finally {
        setLoading(false);
      }
    } else {
      setDocType('pdf');
      setWordHtml('');
      try {
        const doc = await pdfjsLib.getDocument({ url }).promise;
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
      } catch (err) {
        console.warn('Could not load PDF, trying fallback', err);
        try {
          const fallback = await pdfjsLib.getDocument({ url: '/sample_exam.pdf' }).promise;
          setPdfDoc(fallback);
          setTotalPages(fallback.numPages);
        } catch (e) {}
      } finally {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadDocument(docUrl, docName);
      setPreviewSnippetUrl(null);
      setCropRect(null);
      setIsMouseDown(false);
    }
  }, [isOpen, docUrl, docName, loadDocument]);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  // File Upload Handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
    }
    const fileUrl = URL.createObjectURL(file);
    blobUrlRef.current = fileUrl;
    setDocName(file.name);
    setDocUrl(fileUrl);
    e.target.value = '';
  };

  // Render all PDF pages cleanly only when document/scale changes (never inside inline ref or mousemove!)
  useEffect(() => {
    if (!isOpen || docType !== 'pdf' || !pdfDoc || loading) return;

    let cancelled = false;
    const outputScale = Math.max(3, window.devicePixelRatio || 1);

    const renderAllPages = async () => {
      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        if (cancelled) break;
        const canvas = pageCanvasRefs.current[pageNum];
        if (!canvas) continue;

        try {
          if (renderTasksRef.current[pageNum]) {
            try {
              renderTasksRef.current[pageNum]?.cancel();
            } catch {}
            renderTasksRef.current[pageNum] = null;
          }

          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) break;

          const viewport = page.getViewport({ scale });
          const ctx = canvas.getContext('2d', { alpha: false });
          if (!ctx) continue;

          canvas.width = Math.floor(viewport.width * outputScale);
          canvas.height = Math.floor(viewport.height * outputScale);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;

          // Solid white base so transparent PDFs never invert or shift color
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const renderTask = page.render({
            canvas,
            canvasContext: ctx,
            viewport,
            transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
          });
          renderTasksRef.current[pageNum] = renderTask;

          await renderTask.promise;
          if (renderTasksRef.current[pageNum] === renderTask) {
            renderTasksRef.current[pageNum] = null;
          }
        } catch (err: any) {
          if (err?.name !== 'RenderingCancelledException') {
            console.error(`Error rendering page ${pageNum}:`, err);
          }
        }
      }
    };

    renderAllPages();

    return () => {
      cancelled = true;
      Object.keys(renderTasksRef.current).forEach((key) => {
        const num = Number(key);
        try {
          renderTasksRef.current[num]?.cancel();
        } catch {}
        renderTasksRef.current[num] = null;
      });
    };
  }, [isOpen, docType, pdfDoc, totalPages, scale, loading]);

  // Finalize Crop & Extract Snippet
  const finalizeCrop = useCallback((rectToCrop: CropRect) => {
    const pageNum = rectToCrop.canvasIdx;
    const canvas = pageCanvasRefs.current[pageNum];
    if (!canvas) return;

    const width = Math.abs(rectToCrop.currentX - rectToCrop.startX);
    const height = Math.abs(rectToCrop.currentY - rectToCrop.startY);

    if (width < 10 || height < 10) {
      setCropRect(null);
      return;
    }

    const clientRect = canvas.getBoundingClientRect();
    if (!clientRect.width || !clientRect.height) return;

    const scaleFactorX = canvas.width / clientRect.width;
    const scaleFactorY = canvas.height / clientRect.height;

    const sourceX = Math.max(0, Math.min(rectToCrop.startX, rectToCrop.currentX) * scaleFactorX);
    const sourceY = Math.max(0, Math.min(rectToCrop.startY, rectToCrop.currentY) * scaleFactorY);
    const sourceW = Math.min(canvas.width - sourceX, width * scaleFactorX);
    const sourceH = Math.min(canvas.height - sourceY, height * scaleFactorY);

    if (sourceW < 4 || sourceH < 4) {
      setCropRect(null);
      return;
    }

    const snippetCanvas = document.createElement('canvas');
    snippetCanvas.width = Math.round(sourceW);
    snippetCanvas.height = Math.round(sourceH);
    const ctx = snippetCanvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, snippetCanvas.width, snippetCanvas.height);
    ctx.drawImage(canvas, sourceX, sourceY, sourceW, sourceH, 0, 0, snippetCanvas.width, snippetCanvas.height);
    const dataUrl = snippetCanvas.toDataURL('image/png');
    setPreviewSnippetUrl(dataUrl);
    setExtractedCropText('');
    setExtractingText(true);

    // Prefer Vision OCR (/api/ai/ocr-image) first so fractions, powers (sin²α), roots (√) and 2D math are read accurately;
    // fall back to PDF text layer if Vision OCR is unavailable.
    (async () => {
      let foundText = '';

      try {
        const aiConfig = getStoredAiConfig();
        const base64Data = dataUrl.split(',')[1];
        const resp = await fetch('/api/ai/ocr-image', {
          method: 'POST',
          headers: aiAuthHeaders(),
          body: JSON.stringify({
            imageBase64: base64Data,
            mimeType: 'image/png',
            prompt:
              'Bu şəkildəki mətni, sualı, variantları (A, B, C, D, E) və riyazi ifadələri olduğu kimi dəqiq Azərbaycan dilində mətnə çevir. ÇOX VACİB: Bütün riyazi ifadələri, kökləri ($\\sqrt{x}$, $\\sqrt[n]{x}$), kəsrləri ($\\frac{a}{b}$), qüvvətləri ($x^2$, $\\sin^2\\alpha + \\cos^2\\alpha$), loqarifmləri ($\\log_a b$) və yunan hərflərini ($\\alpha, \\beta, \\pi$) mütləq $...$ LaTeX formatında yaz. Kəsrin surət və məxrəcini qarışdırma, hər variantı öz sətrində (A) ... B) ... C) ... D) ... E) ...) yaz. Əlavə izahat yazma.',
            clientApiKey: aiConfig.provider === 'gemini' ? aiConfig.apiKey : '',
          }),
        });
        if (resp.ok) {
          const json = await resp.json();
          if (json?.text) {
            foundText = sanitizeMathClipboardText(String(json.text).trim());
          }
        }
      } catch (ocrErr) {
        console.warn('Vision OCR failed, falling back to PDF text layer:', ocrErr);
      }

      if (!foundText.trim()) {
        try {
          if (pdfDoc) {
            const page = await pdfDoc.getPage(pageNum);
            const viewport = page.getViewport({ scale });
            const textContent = await page.getTextContent();

            const cssScaleX = viewport.width / clientRect.width;
            const cssScaleY = viewport.height / clientRect.height;
            const cropLeft = Math.min(rectToCrop.startX, rectToCrop.currentX) * cssScaleX;
            const cropTop = Math.min(rectToCrop.startY, rectToCrop.currentY) * cssScaleY;
            const cropRight = Math.max(rectToCrop.startX, rectToCrop.currentX) * cssScaleX;
            const cropBottom = Math.max(rectToCrop.startY, rectToCrop.currentY) * cssScaleY;

            const matched: PdfTextSpan[] = [];
            for (const rawItem of textContent.items as any[]) {
              if (!rawItem?.str || !rawItem.str.trim()) continue;
              const tx = pdfjsLib.Util.transform(viewport.transform, rawItem.transform);
              const x = tx[4];
              const y = tx[5];
              const h = Math.max(6, Math.hypot(tx[2], tx[3]) || (rawItem.height || 10) * scale);
              const w = Math.max(2, (rawItem.width || 0) * scale);
              const centerX = x + w / 2;
              const centerY = y - h / 2;

              if (
                centerX >= cropLeft - 6 &&
                centerX <= cropRight + 6 &&
                centerY >= cropTop - 6 &&
                centerY <= cropBottom + 6
              ) {
                // Convert CSS Y (downward) to PDF-like upward Y for itemsToOrderedLines
                matched.push({ str: rawItem.str, x, y: viewport.height - y, w, h });
              }
            }

            if (matched.length > 0) {
              foundText = sanitizeMathClipboardText(itemsToOrderedLines(matched).join('\n'));
            }
          }
        } catch (err) {
          console.warn('PDF text layer extraction failed:', err);
        }
      }

      setExtractedCropText(foundText);
      setExtractingText(false);
    })();
  }, [pdfDoc, scale]);

  // Start Crop
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>, pageNum: number) => {
    if (activeTool !== 'crop' || e.button !== 0) return;
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));

    setIsMouseDown(true);
    setCropRect({
      startX: x,
      startY: y,
      currentX: x,
      currentY: y,
      canvasIdx: pageNum,
    });
    setPreviewSnippetUrl(null);
  };

  // Track mouse globally while dragging so releasing outside the canvas still completes the crop
  useEffect(() => {
    if (!isMouseDown || !cropRect) return;

    const handleWindowMouseMove = (e: MouseEvent) => {
      const canvas = pageCanvasRefs.current[cropRect.canvasIdx];
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      setCropRect((prev) => (prev ? { ...prev, currentX: x, currentY: y } : null));
    };

    const handleWindowMouseUp = () => {
      setIsMouseDown(false);
      setCropRect((latest) => {
        if (latest) finalizeCrop(latest);
        return latest;
      });
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [isMouseDown, cropRect?.canvasIdx, finalizeCrop]);

  // Grab-to-pan scrolling when "Normal Sürüşdür" (select) tool is active
  const handlePanMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== 'select' || e.button !== 0) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop,
    };
  };

  useEffect(() => {
    if (!isPanning) return;

    const handlePanMove = (e: MouseEvent) => {
      const container = scrollContainerRef.current;
      const start = panStartRef.current;
      if (!container || !start) return;
      container.scrollLeft = start.scrollLeft - (e.clientX - start.x);
      container.scrollTop = start.scrollTop - (e.clientY - start.y);
    };

    const handlePanEnd = () => {
      setIsPanning(false);
      panStartRef.current = null;
    };

    window.addEventListener('mousemove', handlePanMove);
    window.addEventListener('mouseup', handlePanEnd);
    return () => {
      window.removeEventListener('mousemove', handlePanMove);
      window.removeEventListener('mouseup', handlePanEnd);
    };
  }, [isPanning]);

  // Insert Action
  const handleConfirmInsert = (type: 'image' | 'text', customVal?: string) => {
    const rawVal = customVal || (type === 'image' ? previewSnippetUrl : manualText);
    if (!rawVal) return;

    const val = type === 'text' ? sanitizeMathClipboardText(rawVal) : rawVal;

    onInsert(target, val, type);
    setActionSuccess(`Kəsilmiş hissə ${getTargetLabel(target)} sahəsinə əlavə edildi!`);
    setTimeout(() => {
      setActionSuccess('');
      onClose();
    }, 600);
  };

  const parsedStructuredCrop = React.useMemo(
    () => (extractedCropText.trim() ? parseSingleCroppedQuestion(extractedCropText) : null),
    [extractedCropText]
  );

  const handleConfirmStructuredInsert = () => {
    if (!parsedStructuredCrop || !onInsertStructured) return;
    onInsertStructured(parsedStructuredCrop);
    setActionSuccess('Sual və variantlar (A-E) müvafiq xanalara yerləşdirildi!');
    setTimeout(() => {
      setActionSuccess('');
      onClose();
    }, 600);
  };

  const getTargetLabel = (t: string) => {
    if (t === 'question') return 'Sual Mətni';
    if (t === 'situation') return 'Situasiya Mətni';
    if (t.startsWith('opt-')) return `Variant ${t.replace('opt-', '')}`;
    return t;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/80 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full h-[92vh] flex flex-col overflow-hidden border border-slate-200">
        
        {/* Header Bar */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                PDF / Word Sənədindən Kəs və Əlavə Et
              </h2>
              <span className="text-[10px] text-slate-500 font-medium">
                Sənəddən istənilən sual, düstur və ya variantı seçib birbaşa daxil edin
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Selector Toolbar */}
        <div className="px-5 py-2.5 bg-indigo-50/60 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700 shrink-0">Hədəf sahə:</span>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setTarget('question')}
                className={`px-3 py-1 rounded-lg font-bold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  target === 'question'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Sual Mətni</span>
              </button>

              {allowSituation && (
                <button
                  type="button"
                  onClick={() => setTarget('situation')}
                  className={`px-3 py-1 rounded-lg font-bold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    target === 'situation'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Situasiya</span>
                </button>
              )}

              {['A', 'B', 'C', 'D', 'E'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setTarget(`opt-${opt}`)}
                  className={`w-7 h-7 rounded-lg font-bold text-xs transition-all cursor-pointer flex items-center justify-center ${
                    target === `opt-${opt}`
                      ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-300'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                  title={`${opt} variantını hədəf seç`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Current Target Badge */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-indigo-900 bg-white px-2.5 py-1 rounded-lg border border-indigo-200 shadow-2xs">
              Seçilmiş Hədəf: <strong>{getTargetLabel(target)}</strong>
            </span>
          </div>
        </div>

        {/* Tools and Zoom Bar */}
        <div className="px-5 py-2 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTool('crop')}
              className={`px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTool === 'crop'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Sahəni Kəs (Snippet)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('select')}
              className={`px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTool === 'select'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>Normal Sürüşdür</span>
            </button>

            <div className="h-4 w-px bg-slate-200 mx-1" />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-3 h-3 text-slate-500" />
              <span>Başqa Sənəd Seç</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setCropRect(null);
                setScale(s => Math.max(0.8, Number((s - 0.15).toFixed(2))));
              }}
              className="p-1 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
              title="Uzaqlaşdır"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono font-bold text-[11px] w-9 text-center text-slate-700">
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={() => {
                setCropRect(null);
                setScale(s => Math.min(2.2, Number((s + 0.15).toFixed(2))));
              }}
              className="p-1 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
              title="Yaxınlaşdır"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {actionSuccess && (
          <div className="p-2.5 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Floating Snippet Insertion Card if crop made */}
        {previewSnippetUrl && (
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-3 px-4 flex flex-col gap-2.5 border-b border-slate-200 dark:border-slate-800 shadow-sm animate-in slide-in-from-top-2 z-20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={previewSnippetUrl}
                  alt="Kəsilmiş Şəkil"
                  className="h-10 max-w-[120px] rounded border border-slate-300 object-contain bg-white"
                />
                <div>
                  <span className="text-xs font-bold block">
                    Kəsilmiş Sahə Hazırdır!
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                    Hədəf: <strong>{getTargetLabel(target)}</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewSnippetUrl(null);
                    setExtractedCropText('');
                    setCropRect(null);
                  }}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  İmtina
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmInsert('image')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl border border-slate-300 dark:border-slate-600 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Şəkil kimi əlavə et</span>
                </button>
                {onInsertStructured && parsedStructuredCrop && (
                  <button
                    type="button"
                    onClick={handleConfirmStructuredInsert}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Sual + Variantları (A-E) Avtomatik Böl</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={extractingText || !extractedCropText.trim()}
                  onClick={() => handleConfirmInsert('text', extractedCropText)}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{getTargetLabel(target)} Sahəsinə Mətn Kimi Əlavə Et</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span>
                  {extractingText
                    ? 'Kəsilmiş hissədən mətn oxunur...'
                    : extractedCropText.trim()
                    ? 'Şəkildən çıxarılan mətn (istəsəniz düzəliş edə bilərsiniz):'
                    : 'Bu hissə skan edilmiş şəkil ola bilər (mətn tapılmadı). Aşağıya yaza və ya "Şəkil kimi əlavə et" seçə bilərsiniz:'}
                </span>
              </div>
              <textarea
                rows={2}
                value={extractedCropText}
                onChange={(e) => setExtractedCropText(e.target.value)}
                placeholder={extractingText ? 'Mətn çıxarılır...' : 'Çıxarılan mətn burada görünəcək...'}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {/* Main Document Scroll Viewport (Davamlı Multi-Page Sürüşdürmə) */}
        <div
          ref={scrollContainerRef}
          onMouseDown={handlePanMouseDown}
          className={`flex-1 overflow-auto p-4 sm:p-6 bg-slate-200/90 flex flex-col items-center select-none relative ${
            activeTool === 'select' ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : ''
          }`}
        >
          {loading ? (
            <div className="m-auto text-center text-xs text-slate-500">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
              Sənəd yüklənir...
            </div>
          ) : docType === 'docx' && wordHtml ? (
            <div className="bg-white shadow-xl rounded-xl p-8 max-w-3xl w-full border border-slate-200 font-serif leading-relaxed text-slate-800 prose prose-slate">
              <div dangerouslySetInnerHTML={{ __html: wordHtml }} />
            </div>
          ) : pdfDoc ? (
            <div className="flex flex-col items-center pb-10">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <div key={pageNum} className="flex flex-col items-center my-3 relative group">
                  <div className="w-full max-w-fit self-center flex items-center justify-between px-3 py-0.5 mb-1.5 rounded-full bg-white/90 border border-slate-300 text-[10.5px] font-bold text-slate-700 shadow-2xs">
                    <span>Səhifə {pageNum} / {totalPages}</span>
                  </div>

                  <div className="relative inline-block">
                    <canvas
                      ref={(el) => {
                        pageCanvasRefs.current[pageNum] = el;
                      }}
                      onMouseDown={(e) => handleCanvasMouseDown(e, pageNum)}
                      className={`shadow-xl border border-slate-300 rounded bg-white block ${
                        activeTool === 'crop' ? 'cursor-crosshair' : isPanning ? 'cursor-grabbing' : 'cursor-grab'
                      }`}
                    />

                    {/* Active or Completed Crop Rectangle Overlay */}
                    {cropRect && cropRect.canvasIdx === pageNum && (
                      <div
                        className="absolute border-2 border-indigo-600 bg-indigo-500/20 pointer-events-none rounded-xs shadow-[0_0_10px_rgba(99,102,241,0.4)]"
                        style={{
                          left: Math.min(cropRect.startX, cropRect.currentX),
                          top: Math.min(cropRect.startY, cropRect.currentY),
                          width: Math.abs(cropRect.currentX - cropRect.startX),
                          height: Math.abs(cropRect.currentY - cropRect.startY),
                        }}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="m-auto text-center p-6 bg-white rounded-2xl border border-slate-200 max-w-sm">
              <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs text-slate-600 font-bold">Sənəd tapılmadı</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold"
              >
                Fayl Seç
              </button>
            </div>
          )}
        </div>

        {/* Footer Quick Text Extractor */}
        <div className="p-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex-1 flex items-center gap-2 min-w-[280px]">
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Və ya sənəddən kopyaladığınız mətni bura yapışdırıb hədəfə əlavə edin..."
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800"
            />
            <button
              type="button"
              disabled={!manualText.trim()}
              onClick={() => handleConfirmInsert('text')}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shrink-0 transition-colors cursor-pointer"
            >
              Mətni Əlavə Et
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            Bağla
          </button>
        </div>
      </div>
    </div>
  );
};
