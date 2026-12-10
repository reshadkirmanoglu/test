// src/components/MathRenderer.tsx
// Microsoft Word Equation formatında yüksək dəqiqlikli riyazi render mühərriki
// LaTeX kodlarını daxildə emal edir, istifadəçiyə yalnız təmiz, vizual dərslik və Word tənlik görünüşü verir

import React, { useMemo, useState, useEffect } from 'react';
import { renderMathToHtml } from '../lib/mathRendererEngine';

interface MathRendererProps {
  content: string;
  className?: string;
  block?: boolean;
}

const IMAGE_TOKEN_REGEX =
  /(!\[img:(sm|md|lg)?\]\((data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+)\)|data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+)/gi;

const ZoomableInlineImage: React.FC<{ src: string; size?: 'sm' | 'md' | 'lg'; className?: string }> = ({
  src,
  size = 'md',
  className = '',
}) => {
  const [isImageZoomed, setIsImageZoomed] = useState(false);

  useEffect(() => {
    setIsImageZoomed(false);
  }, [src]);

  const unzoomedClass =
    size === 'sm' ? 'max-h-14 max-w-[200px]' : size === 'lg' ? 'max-h-36 max-w-sm' : 'max-h-24 max-w-xs';

  return (
    <img
      src={src}
      alt="Variant şəkli"
      onClick={(e) => {
        e.stopPropagation();
        setIsImageZoomed((prev) => !prev);
      }}
      title={isImageZoomed ? 'Əvvəlki ölçüyə qaytarmaq üçün klikləyin' : 'Şəkli 2-3 dəfə böyütmək üçün klikləyin'}
      className={`${isImageZoomed ? 'max-h-[340px] max-w-md cursor-zoom-out' : `${unzoomedClass} cursor-zoom-in`} w-auto object-contain rounded-lg bg-white p-1 border border-slate-200 inline-block transition-all duration-200 ${className}`}
    />
  );
};

export const MathRenderer: React.FC<MathRendererProps> = React.memo(({ content, className = '', block = false }) => {
  const segments = useMemo(() => {
    const raw = content || '';
    if (!raw) return [];
    const out: Array<{ type: 'text' | 'image'; value: string; size?: 'sm' | 'md' | 'lg' }> = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    IMAGE_TOKEN_REGEX.lastIndex = 0;

    while ((match = IMAGE_TOKEN_REGEX.exec(raw)) !== null) {
      if (match.index > lastIndex) {
        const txt = raw.slice(lastIndex, match.index).trim();
        if (txt) out.push({ type: 'text', value: txt });
      }
      if (match[3]) {
        out.push({ type: 'image', value: match[3], size: (match[2] as 'sm' | 'md' | 'lg') || 'md' });
      } else {
        out.push({ type: 'image', value: match[1], size: 'md' });
      }
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < raw.length) {
      const tail = raw.slice(lastIndex).trim();
      if (tail) out.push({ type: 'text', value: tail });
    }
    return out;
  }, [content]);

  const hasImages = segments.some((s) => s.type === 'image');

  const renderedContent = useMemo(() => {
    if (!content || hasImages) return '';
    return renderMathToHtml(content, { block, forPdf: false });
  }, [content, block, hasImages]);

  if (hasImages) {
    const textSegments = segments.filter((s) => s.type === 'text');
    const imageSegments = segments.filter((s) => s.type === 'image');
    return (
      <span className="flex w-full items-center justify-between gap-3 align-middle">
        <span className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          {textSegments.map((seg, idx) => (
            <span
              key={idx}
              className={`inline-math-container leading-relaxed select-text ${className}`}
              dangerouslySetInnerHTML={{ __html: renderMathToHtml(seg.value, { block, forPdf: false }) }}
            />
          ))}
        </span>
        <span className="flex items-center gap-2 shrink-0 ml-auto">
          {imageSegments.map((seg, idx) => (
            <ZoomableInlineImage key={idx} src={seg.value} size={seg.size} className={className} />
          ))}
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-math-container leading-relaxed select-text ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedContent }}
    />
  );
});
