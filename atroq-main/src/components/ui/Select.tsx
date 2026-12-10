import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface UiSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: (SelectOption | string)[];
  placeholder?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  buttonClassName?: string;
  title?: string;
  ariaLabel?: string;
}

export const UiSelect: React.FC<UiSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Seçin',
  disabled = false,
  size = 'md',
  className = '',
  buttonClassName = '',
  title,
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const normalized: SelectOption[] = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );

  const selectedOption = normalized.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = normalized.findIndex((o) => o.value === value);
      setHighlightedIndex(idx >= 0 ? idx : 0);
    }
  }, [open, value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % normalized.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev - 1 + normalized.length) % normalized.length);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (open && highlightedIndex >= 0 && normalized[highlightedIndex]) {
        e.preventDefault();
        const opt = normalized[highlightedIndex];
        if (!opt.disabled) {
          onChange(opt.value);
          setOpen(false);
        }
      }
    }
  };

  const heightClass = size === 'sm' ? 'h-9 px-3 text-xs' : 'h-10 px-3.5 text-xs sm:text-[13px]';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        title={title}
        aria-label={ariaLabel || title}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full ${heightClass} rounded-xl border text-slate-800 dark:text-slate-100 font-medium flex items-center justify-between gap-2 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none ${
          open
            ? 'bg-white dark:bg-slate-900 border-[#155EEF]/70 ring-2 ring-[#155EEF]/12'
            : 'bg-slate-50/70 hover:bg-slate-100/70 dark:bg-slate-800/50 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
        } ${buttonClassName}`}
      >
        <span className={`truncate text-left ${selectedOption ? '' : 'text-slate-400 dark:text-slate-500'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#155EEF]' : 'text-slate-400 dark:text-slate-500'
          }`}
        />
      </button>

      {open && (
        <div
          ref={listRef}
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 z-[80] min-w-[176px] max-h-60 overflow-y-auto rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl shadow-slate-900/5 dark:shadow-black/30 p-1.5 scrollbar-thin"
        >
          {normalized.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={opt.disabled}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => {
                  if (opt.disabled) return;
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isSelected
                    ? 'bg-[#155EEF]/8 dark:bg-[#155EEF]/20 text-[#155EEF] dark:text-blue-400 font-medium'
                    : isHighlighted
                    ? 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-900 dark:text-white font-normal'
                    : 'text-slate-700 dark:text-slate-200 font-normal'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#155EEF] dark:text-blue-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
