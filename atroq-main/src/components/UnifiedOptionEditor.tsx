// src/components/UnifiedOptionEditor.tsx
import React, { useRef } from 'react';
import {
  Scissors,
  Image as ImageIcon,
  Calculator,
  Trash2,
  Upload
} from 'lucide-react';
import { MathRenderer } from './MathRenderer';

export type OptionBlockSize = 'sm' | 'md' | 'lg';

export interface OptionBlock {
  type: 'text' | 'math' | 'image';
  content: string;
  size?: OptionBlockSize;
}

const TOKEN_REGEX =
  /(!\[img:(sm|md|lg)?\]\((data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+)\)|data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+|\$[^$]+\$)/gi;

/**
 * Parses an option's serialized string (`opt.text`) into ordered text, math, and image blocks.
 * Backward-compatible with plain text, `$...$`, and bare `data:image/...` strings.
 */
export function parseOptionBlocks(raw: string): OptionBlock[] {
  if (!raw) return [{ type: 'text', content: '' }];

  const blocks: OptionBlock[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const between = raw.slice(lastIndex, match.index);
      if (between.replace(/\n/g, '') !== '' || between.includes(' ')) {
        blocks.push({ type: 'text', content: between.replace(/^\n+|\n+$/g, '') });
      }
    }

    const token = match[0];
    if (token.startsWith('![img:')) {
      const size = (match[2] as OptionBlockSize) || 'md';
      const url = match[3];
      blocks.push({ type: 'image', content: url, size });
    } else if (token.startsWith('data:image/')) {
      blocks.push({ type: 'image', content: token, size: 'md' });
    } else if (token.startsWith('$') && token.endsWith('$')) {
      blocks.push({ type: 'math', content: token });
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < raw.length) {
    const tail = raw.slice(lastIndex);
    if (tail.replace(/\n/g, '') !== '' || tail.includes(' ')) {
      blocks.push({ type: 'text', content: tail.replace(/^\n+/, '') });
    }
  }

  if (blocks.length === 0) {
    return [{ type: 'text', content: '' }];
  }
  return blocks;
}

/**
 * Serializes ordered OptionBlock[] back into `opt.text` for seamless DB persistence.
 */
export function serializeOptionBlocks(blocks: OptionBlock[]): string {
  if (blocks.length === 0) return '';
  return blocks
    .map((b) => {
      if (b.type === 'image') {
        return `![img:${b.size || 'md'}](${b.content})`;
      }
      if (b.type === 'math') {
        const trimmed = b.content.trim();
        return trimmed.startsWith('$') ? trimmed : `$${trimmed}$`;
      }
      return b.content;
    })
    .filter((part, idx) => part !== '' || blocks.length === 1 || blocks[idx].type === 'text')
    .join('\n')
    .replace(/^\n+/, '');
}

const IMG_EXTRACT_REGEX =
  /(!\[img:(?:sm|md|lg)?\]\((data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+)\)|data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+)/i;

/**
 * Splits `opt.text` into the text+equation string (for the single left editor)
 * and the optional image URL (for the single right image box).
 */
function splitOptionTextAndImage(raw: string): {
  plainText: string;
  formulas: string[];
  imageUrl: string;
} {
  if (!raw) return { plainText: '', formulas: [], imageUrl: '' };

  let working = raw;
  let imageUrl = '';
  const imgMatch = working.match(IMG_EXTRACT_REGEX);
  if (imgMatch) {
    imageUrl = imgMatch[2] || imgMatch[1];
    working = working.replace(imgMatch[0], '').replace(/^\n+|\n+$/g, '');
  }

  const formulas: string[] = [];
  const plainText = working
    .replace(/\$[^$]+\$/g, (m) => {
      formulas.push(m);
      return '';
    })
    .replace(/\n{2,}/g, '\n')
    .replace(/^[ \t]+/, '');

  return { plainText, formulas, imageUrl };
}

function combineOptionParts(plainText: string, formulas: string[], imageUrl: string): string {
  const parts: string[] = [];
  const textAndMath: string[] = [];
  if (formulas.length > 0) textAndMath.push(formulas.join(' '));
  if (plainText !== '') textAndMath.push(plainText);
  if (textAndMath.length > 0) parts.push(textAndMath.join(' '));
  if (imageUrl) parts.push(`![img:md](${imageUrl})`);
  return parts.join('\n');
}

interface UnifiedOptionEditorProps {
  optId: string;
  value: string;
  onChange: (newValue: string) => void;
  onOpenPdfCrop: () => void;
  onOpenWordEquation: (blockIndex?: number, initialLatex?: string) => void;
  onPaste?: (e: React.ClipboardEvent<HTMLTextAreaElement | HTMLInputElement>) => void;
}

export const UnifiedOptionEditor: React.FC<UnifiedOptionEditorProps> = ({
  optId,
  value,
  onChange,
  onOpenPdfCrop,
  onOpenWordEquation,
  onPaste,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { plainText, formulas, imageUrl } = splitOptionTextAndImage(value);

  const handleTextChange = (nextText: string) => {
    onChange(combineOptionParts(nextText, formulas, imageUrl));
  };

  const handleRemoveFormula = (fIdx: number) => {
    const nextFormulas = formulas.filter((_, i) => i !== fIdx);
    onChange(combineOptionParts(plainText, nextFormulas, imageUrl));
  };

  const handleRemoveImage = () => {
    onChange(combineOptionParts(plainText, formulas, ''));
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      onChange(combineOptionParts(plainText, formulas, dataUrl));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex-1 flex flex-col gap-2 min-w-0">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadImage}
        className="hidden"
      />

      {/* Əsas Tək Sətirli Redaktor Zolağı: Düsturlar + Mətn + Sağda Kompakt Alətlər */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex-1 flex flex-wrap items-center gap-1.5 min-w-0">
          {/* 1. Əvvəlcə əlavə edilmiş Equation düsturları */}
          {formulas.map((f, fIdx) => (
            <div
              key={fIdx}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#CFE3FF] dark:border-[#1677FF]/30 bg-[#EEF5FF] dark:bg-[#1677FF]/15 text-xs text-slate-900 dark:text-white shrink-0"
            >
              <span
                onClick={() => onOpenWordEquation(fIdx, f.replace(/^\$+|\$+$/g, '').trim())}
                className="cursor-pointer hover:opacity-80"
                title="Düsturu redaktə etmək üçün klikləyin"
              >
                <MathRenderer content={f} />
              </span>
              <button
                type="button"
                onClick={() => handleRemoveFormula(fIdx)}
                className="text-slate-400 hover:text-rose-600 cursor-pointer p-0.5 transition-colors"
                title="Düsturu sil"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}

          {/* 2. Üfüqi mətn yazma sahəsi */}
          <input
            type="text"
            value={plainText}
            onChange={(e) => handleTextChange(e.target.value)}
            onPaste={onPaste}
            placeholder={`${optId} variantının mətnini yazın...`}
            className="flex-1 min-w-[120px] !bg-transparent !border-0 !shadow-none px-2.5 py-1.5 text-xs sm:text-[13px] font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-0"
          />
        </div>

        {/* 3. Sağ tərəfdə üfüqi kompakt alət ikonları */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onOpenWordEquation()}
            className="w-8 h-8 rounded-lg border border-[#DCE8F8] dark:border-white/10 bg-[#F8FBFF] dark:bg-white/5 text-[#1677FF] dark:text-[#60A9FF] hover:bg-[#EEF5FF] dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
            title="Word Equation ilə riyazi düstur əlavə et"
          >
            <Calculator className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenPdfCrop}
            className="w-8 h-8 rounded-lg border border-[#DCE8F8] dark:border-white/10 bg-[#F8FBFF] dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-[#EEF5FF] hover:text-[#1677FF] dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
            title="PDF-dən şəkil kəsib əlavə et"
          >
            <Scissors className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-8 h-8 rounded-lg border border-[#DCE8F8] dark:border-white/10 bg-[#F8FBFF] dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-[#EEF5FF] hover:text-[#1677FF] dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
            title="Kompüterdən şəkil yüklə"
          >
            <ImageIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Şəkil əlavə olunubsa altında səliqəli sətir */}
      {imageUrl && (
        <div className="flex items-center justify-between gap-3 p-2 rounded-xl bg-[#F8FBFF] dark:bg-white/[0.03] border border-[#E6EFFA] dark:border-white/10">
          <img
            src={imageUrl}
            alt={`Variant ${optId}`}
            className="max-h-14 max-w-[180px] w-auto object-contain rounded-lg bg-white p-1 border border-[#E6EFFA]"
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenPdfCrop}
              className="h-7 px-2.5 text-[11px] font-semibold rounded-lg bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-[#EEF5FF] hover:text-[#1677FF] border border-[#DCE8F8] dark:border-white/10 flex items-center gap-1 cursor-pointer transition-colors"
              title="PDF-dən yenidən kəs"
            >
              <Scissors className="w-3 h-3" />
              <span>PDF-dən kəs</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-7 px-2.5 text-[11px] font-semibold rounded-lg bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-[#EEF5FF] hover:text-[#1677FF] border border-[#DCE8F8] dark:border-white/10 flex items-center gap-1 cursor-pointer transition-colors"
              title="Kompüterdən başqa şəkil seç"
            >
              <Upload className="w-3 h-3" />
              <span>Dəyiş</span>
            </button>
            <button
              type="button"
              onClick={handleRemoveImage}
              className="h-7 px-2.5 text-[11px] font-semibold rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-100 border border-rose-200/80 dark:border-rose-500/30 flex items-center gap-1 cursor-pointer transition-colors"
              title="Şəkli sil"
            >
              <Trash2 className="w-3 h-3" />
              <span>Sil</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
