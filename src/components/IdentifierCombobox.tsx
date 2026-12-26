import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

interface IdentifierComboboxProps {
  id: string;
  value: string;
  options: string[];
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}

export const IdentifierCombobox: React.FC<IdentifierComboboxProps> = ({
  id,
  value,
  options,
  error,
  disabled = false,
  onChange,
  onBlur,
}) => {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  const filteredOptions = useMemo(() => {
    const query = value.trim().toLowerCase();
    if (!query) return options;
    return options.filter((opt) => opt.toLowerCase().includes(query));
  }, [options, value]);

  const exactMatchExists = useMemo(() => {
    const query = value.trim().toLowerCase();
    if (!query) return true;
    return options.some((opt) => opt.trim().toLowerCase() === query);
  }, [options, value]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (isOpen) {
          setIsOpen(false);
          onBlur();
        }
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen, onBlur]);

  const selectOption = (selected: string) => {
    onChange(selected);
    setIsOpen(false);
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(0);
      } else {
        setHighlightedIndex((prev) =>
          filteredOptions.length === 0 ? -1 : (prev + 1) % filteredOptions.length
        );
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(Math.max(filteredOptions.length - 1, 0));
      } else {
        setHighlightedIndex((prev) =>
          filteredOptions.length === 0
            ? -1
            : (prev - 1 + filteredOptions.length) % filteredOptions.length
        );
      }
    } else if (e.key === 'Enter' && isOpen) {
      if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
        e.preventDefault();
        selectOption(filteredOptions[highlightedIndex]);
      } else {
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute right-3 h-4 w-4 text-[#64748B]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-invalid={Boolean(error)}
          autoComplete="off"
          disabled={disabled}
          value={value}
          placeholder="ابحث أو اكتب اسم المعرف..."
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          onChange={(e) => {
            onChange(e.target.value);
            if (!isOpen) setIsOpen(true);
            setHighlightedIndex(-1);
          }}
          className={`min-h-[44px] w-full rounded-lg border bg-[#FAF9F6] py-2.5 pr-9 pl-14 text-sm text-[#0F172A] placeholder-[#94A3B8] transition-colors focus:bg-white focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            error
              ? 'border-[#DC2626]/70 focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/15'
              : 'border-[#D8D3C8] hover:border-[#B8B0A0] focus-visible:border-[#0F2544] focus-visible:ring-[#B8913E]/20'
          }`}
        />
        <div className="absolute left-1.5 flex items-center gap-0.5">
          {value && !disabled && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
              aria-label="مسح المعرف"
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F1EFEA] hover:text-[#0F172A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setIsOpen((prev) => !prev);
              inputRef.current?.focus();
            }}
            aria-label={isOpen ? 'إغلاق قائمة المعرفين' : 'فتح قائمة المعرفين'}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F1EFEA] hover:text-[#0F2544]"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {isOpen && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute right-0 left-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-lg border border-[#DFDBD2] bg-white p-1 shadow-[0_14px_34px_-10px_rgba(15,37,68,0.18)]"
        >
          {filteredOptions.length > 0 ? (
            <ul className="space-y-0.5">
              {filteredOptions.map((option, index) => {
                const isSelected = value.trim() === option.trim();
                const isHighlighted = index === highlightedIndex;
                return (
                  <li key={option}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectOption(option);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-right text-sm transition-colors ${
                        isSelected
                          ? 'bg-[#0F2544]/8 font-medium text-[#0F2544]'
                          : isHighlighted
                            ? 'bg-[#F5F3EE] text-[#0F172A]'
                            : 'text-[#334155] hover:bg-[#F7F5F0] hover:text-[#0F172A]'
                      }`}
                    >
                      <span className="truncate">{option}</span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#B8913E]" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-3 py-2 text-xs text-[#64748B]">
              لا يوجد تطابق في القائمة — يمكنك اعتماد الاسم المكتوب مباشرة.
            </div>
          )}

          {value.trim() && !exactMatchExists && (
            <div className="mt-1 border-t border-[#ECE9E2] pt-1">
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectOption(value.trim());
                }}
                className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-right text-xs font-medium text-[#0F2544] transition-colors hover:bg-[#0F2544]/6"
              >
                <span className="truncate">اعتماد: {value.trim()}</span>
                <span className="shrink-0 text-[#9A7A32]">إدخال مخصص</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
