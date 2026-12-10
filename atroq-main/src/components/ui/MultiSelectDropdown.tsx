import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search, X } from 'lucide-react';

interface MultiSelectDropdownProps {
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  onToggleAll: () => void;
  placeholder?: string;
  searchPlaceholder?: string;
  unitLabel?: string;
  searchable?: boolean;
  size?: 'sm' | 'md';
  ariaLabel?: string;
  className?: string;
}

export const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  options,
  selected,
  onToggle,
  onToggleAll,
  placeholder = 'Mövzu seçin',
  searchPlaceholder = 'Mövzularda axtar...',
  unitLabel = 'mövzu',
  searchable = true,
  size = 'md',
  ariaLabel,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, query]);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const minW = searchable ? 320 : 220;
    const width = Math.max(rect.width, minW);
    const spaceBelow = window.innerHeight - rect.bottom;
    const estHeight = searchable ? 320 : 280;
    const openUpward = spaceBelow < estHeight && rect.top > estHeight;

    setMenuStyle({
      position: 'fixed',
      left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
      width: Math.min(width, window.innerWidth - 16),
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
      transformOrigin: openUpward ? 'bottom center' : 'top center',
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePosition]);

  const allSelected = options.length > 0 && selected.length === options.length;
  const triggerLabel =
    selected.length === 0
      ? placeholder
      : allSelected
      ? `Hamısı (${options.length} ${unitLabel})`
      : selected.length === 1
      ? selected[0]
      : `${selected.length} / ${options.length} ${unitLabel}`;

  const heightClass = size === 'sm' ? 'h-9 px-3 text-xs' : 'h-10 px-3.5 text-xs sm:text-[13px]';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel || placeholder}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full ${heightClass} rounded-xl border text-slate-800 dark:text-slate-100 font-medium flex items-center justify-between gap-2 transition-[background-color,border-color,box-shadow,color] duration-150 cursor-pointer focus:outline-none ${
          open
            ? 'bg-white dark:bg-slate-900 border-[#155EEF]/70 ring-2 ring-[#155EEF]/12'
            : 'bg-slate-50/70 hover:bg-slate-100/70 dark:bg-slate-800/50 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
        }`}
      >
        <span className={`truncate text-left ${selected.length > 0 ? '' : 'text-slate-400 dark:text-slate-500'}`}>
          {triggerLabel}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#155EEF]' : 'text-slate-400 dark:text-slate-500'
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            role="listbox"
            style={menuStyle}
            className="animate-popover rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-2xl shadow-slate-900/15 dark:shadow-black/50 p-2.5 flex flex-col gap-2"
          >
            {/* Axtarış + Hamısını seç */}
            {searchable ? (
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    autoFocus
                    className="w-full h-8 pl-8 pr-6 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#155EEF]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onToggleAll}
                  className="h-8 px-2.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-[#155EEF] dark:text-sky-300 text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                >
                  {allSelected ? 'Təmizlə' : 'Hamısı'}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {selected.length} / {options.length} seçilib
                </span>
                <button
                  type="button"
                  onClick={onToggleAll}
                  className="text-[11px] font-semibold text-[#1677FF] dark:text-[#60A9FF] hover:underline cursor-pointer"
                >
                  {allSelected ? 'Təmizlə' : 'Hamısını seç'}
                </button>
              </div>
            )}

            {/* Mövzu siyahısı */}
            <div className="max-h-60 overflow-y-auto flex flex-col gap-1 pr-0.5 scrollbar-thin">
              {filtered.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-400">
                  Axtarışa uyğun mövzu tapılmadı
                </div>
              ) : (
                filtered.map((topic) => {
                  const isChecked = selected.includes(topic);
                  const idx = options.indexOf(topic) + 1;
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => onToggle(topic)}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2 text-left transition-colors cursor-pointer ${
                        isChecked
                          ? 'bg-[#155EEF]/10 dark:bg-[#155EEF]/25 text-[#155EEF] dark:text-sky-200 font-medium'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                          isChecked
                            ? 'bg-[#155EEF] border-[#155EEF] text-white'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                        }`}
                      >
                        {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <span className="flex-1 leading-snug">
                        {searchable ? `${idx}. ${topic}` : topic}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
