// src/components/PdfJsReaderModal.tsx
import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.js?url';
import { ChevronLeft, ChevronRight, ExternalLink, Search, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { TextbookItem } from '../lib/lessonsStore';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface PdfJsReaderModalProps {
  book: TextbookItem;
  onClose: () => void;
}

export const PdfJsReaderModal: React.FC<PdfJsReaderModalProps> = ({ book, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(book.pages || 1);
  const [scale, setScale] = useState(1.15);
  const [topicSearch, setTopicSearch] = useState('');
  const [activeTopicIdx, setActiveTopicIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setPdfDoc(null);
    setPageNum(1);

    const loadingTask = pdfjsLib.getDocument(book.pdfUrl);
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError('PDF faylı birbaşa oxuyucuda açıla bilmədi (CORS və ya şəbəkə məhdudiyyəti).');
        setLoading(false);
      });

    return () => {
      cancelled = true;
      loadingTask.destroy().catch(() => {});
    };
  }, [book.pdfUrl]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    pdfDoc.getPage(pageNum).then((page) => {
      if (cancelled || !canvasRef.current) return;
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.height = viewport.height;
      canvas.width = viewport.width;

      const renderTask = page.render({ canvasContext: ctx, viewport });
      renderTask.promise.catch(() => {});
    });

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, scale]);

  const filteredTopics = book.topics.filter((t) =>
    t.toLowerCase().includes(topicSearch.trim().toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5">
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-white/95 dark:bg-[#0F1B33]/95 backdrop-blur-md border border-slate-500/25 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Toolbar */}
        <div className="p-3 border-b border-slate-500/20 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{book.title}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-300">
              {book.grade} sinif • {book.subject} • {book.section || 'Azərbaycan'} bölməsi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Page controls */}
            <div className="flex items-center gap-1 bg-slate-500/10 rounded-xl px-2 py-1 text-xs">
              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                className="p-0.5 disabled:opacity-40 cursor-pointer text-slate-700 dark:text-slate-200"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-slate-800 dark:text-slate-100 px-1">
                {pageNum} / {numPages}
              </span>
              <button
                type="button"
                disabled={pageNum >= numPages}
                onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                className="p-0.5 disabled:opacity-40 cursor-pointer text-slate-700 dark:text-slate-200"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Zoom controls */}
            <div className="flex items-center gap-1 bg-slate-500/10 rounded-xl px-2 py-1 text-xs">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.75, +(s - 0.15).toFixed(2)))}
                className="p-0.5 cursor-pointer text-slate-700 dark:text-slate-200"
                title="Kiçilt"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="font-semibold text-slate-800 dark:text-slate-100 px-1">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.25, +(s + 0.15).toFixed(2)))}
                className="p-0.5 cursor-pointer text-slate-700 dark:text-slate-200"
                title="Böyüt"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            <a
              href={book.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#1677FF]/12 text-[#0050B3] dark:text-[#7CC0FF]"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Yeni pəncərə
            </a>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-500/15 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Left Topics + Right PDF Canvas */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-4 min-h-[440px] overflow-hidden">
          <div className="p-3 border-b md:border-b-0 md:border-r border-slate-500/20 flex flex-col gap-2 overflow-y-auto">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={topicSearch}
                onChange={(e) => setTopicSearch(e.target.value)}
                placeholder="Mövzu axtar..."
                className="w-full pl-8 pr-2 py-1.5 rounded-lg text-xs bg-slate-500/10 text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <div className="text-[10.5px] font-bold uppercase text-slate-500 dark:text-slate-400">
              Fəsillər və Mövzular
            </div>
            {filteredTopics.map((t, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setActiveTopicIdx(i);
                  if (numPages > 1) {
                    setPageNum(Math.min(numPages, Math.max(1, i + 1)));
                  }
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                  activeTopicIdx === i
                    ? 'bg-[#1677FF]/15 text-[#0050B3] dark:text-[#7CC0FF] font-bold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-500/10'
                }`}
              >
                {i + 1}. {t}
              </button>
            ))}
          </div>

          <div className="md:col-span-3 bg-slate-100 dark:bg-slate-900/90 overflow-auto flex items-start justify-center p-4">
            {loading && <div className="text-xs text-slate-500 dark:text-slate-300 mt-10">PDF yüklənir...</div>}
            {loadError && (
              <div className="text-center space-y-3 mt-10 max-w-md">
                <p className="text-xs text-rose-500 font-semibold">{loadError}</p>
                <a
                  href={book.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#1677FF] text-white"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> PDF-i yeni pəncərədə aç
                </a>
              </div>
            )}
            {!loading && !loadError && <canvas ref={canvasRef} className="shadow-lg rounded-lg max-w-full" />}
          </div>
        </div>
      </div>
    </div>
  );
};
