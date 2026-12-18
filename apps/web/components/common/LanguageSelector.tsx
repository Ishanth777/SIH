'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export interface LanguageSelectorProps {
  variant?: 'default' | 'compact' | 'header';
}

export function LanguageSelector({ variant = 'default' }: LanguageSelectorProps) {
  const { language, setLanguage, languages } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const currentLang = languages.find((l) => l.code === language) || languages[0];
  const isCompact = variant === 'compact';

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef} data-no-translate>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-1.5 ${
          isCompact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'
        } rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold shadow-sm transition focus:outline-none focus:ring-2 focus:ring-[#0E2150]/20`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Select interface language (current: ${currentLang.name})`}
        title="Select Interface Language"
      >
        <span className="text-sm leading-none" aria-hidden="true">
          {currentLang.flag}
        </span>
        {!isCompact && (
          <span className="font-heading text-slate-800">{currentLang.nativeName}</span>
        )}
        <span
          className={`${
            isCompact ? 'text-[11px] font-bold text-slate-700' : 'text-[10px] text-slate-600'
          } font-mono`}
        >
          {isCompact ? currentLang.code.toUpperCase() : `(${currentLang.code.toUpperCase()})`}
        </span>
        <svg
          className={`w-3.5 h-3.5 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Supported languages"
          className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white shadow-xl border border-slate-200 py-1.5 z-50 transition duration-150"
        >
          <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
              Language / भाषा
            </span>
            <span className="text-[9px] font-bold text-[#047857] bg-[#D1FAE5] px-1.5 py-0.5 rounded border border-emerald-200">
              8 Languages
            </span>
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {languages.map((item) => {
              const isSelected = item.code === language;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setLanguage(item.code);
                    setIsOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between transition ${
                    isSelected
                      ? 'bg-slate-100 text-[#0E2150] font-bold'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm" aria-hidden="true">
                      {item.flag}
                    </span>
                    <span className="font-heading">{item.nativeName}</span>
                    <span className="text-slate-600 text-[11px]">({item.name})</span>
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-[#059669]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="px-3 pt-1.5 pb-1 border-t border-slate-100 text-[10px] text-slate-600 text-center font-mono">
            Instant UI Localization • 8 Indian Languages
          </div>
        </div>
      )}
    </div>
  );
}
