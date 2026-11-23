// modules/survey-builder/components/inspector/VariablePipingDropdown.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Braces, Calculator, Search, X, ChevronDown } from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import { getAvailablePipingQuestions } from '@/lib/expression-engine/textPiping';

interface VariablePipingDropdownProps {
  currentElementId?: string;
  onSelectVariable: (variableToken: string) => void;
  size?: 'sm' | 'xs';
}

export const VariablePipingDropdown: React.FC<VariablePipingDropdownProps> = ({
  currentElementId,
  onSelectVariable,
  size = 'xs',
}) => {
  const { survey } = useBuilderStore();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  const availableQuestions = getAvailablePipingQuestions(survey, currentElementId);
  const calculatedValues = survey.calculatedValues || [];

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const filteredQuestions = availableQuestions.filter((q) => {
    const term = search.toLowerCase();
    return q.name.toLowerCase().includes(term) || q.title.toLowerCase().includes(term);
  });

  const filteredCalculations = calculatedValues.filter((c) => {
    const term = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(term) ||
      (c.expression && c.expression.toLowerCase().includes(term))
    );
  });

  if (availableQuestions.length === 0 && calculatedValues.length === 0) return null;

  return (
    <div className="relative inline-block" ref={menuRef}>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          setSearch('');
        }}
        title="Sisipkan jawaban dari pertanyaan lain secara dinamis (Text Piping)"
        className={`inline-flex items-center gap-2 font-semibold rounded-md transition-all border shrink-0 cursor-pointer pl-2.5 pr-2.5 py-1.5 text-xs ${
          isOpen
            ? 'bg-[#e86f32] text-white border-[#e86f32] shadow-xs'
            : 'bg-zinc-100 dark:bg-zinc-800/80 hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 text-zinc-600 dark:text-zinc-300 hover:text-[#e86f32] border-zinc-200 dark:border-zinc-700/80 shadow-2xs'
        }`}
      >
        <Braces className="w-3.5 h-3.5 text-[#e86f32] shrink-0" />
        <span className="shrink-0 leading-none whitespace-nowrap">Sisipkan Jawaban</span>
        <ChevronDown className={`w-3.5 h-3.5 ml-1 shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180 text-white' : 'text-zinc-400'}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 w-72 max-w-[90vw] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          <div className="p-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Braces className="w-3.5 h-3.5 text-[#e86f32]" />
              <span>Pilih Variabel Jawaban</span>
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* Search box */}
          <div className="p-2 border-b border-zinc-100 dark:border-zinc-800">
            <div className="relative">
              <Search className="w-3 h-3 text-zinc-400 absolute left-2 top-2" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari pertanyaan..."
                className="w-full text-xs pl-7 pr-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
            </div>
          </div>

          {/* Options list */}
          <div className="max-h-56 overflow-y-auto p-1.5 space-y-1">
            {/* Global Calculated Values */}
            {filteredCalculations.length > 0 && (
              <div className="mb-1">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1">
                  <Calculator className="w-3 h-3 text-[#e86f32]" />
                  <span>Nilai Kalkulasi Global ({filteredCalculations.length})</span>
                </div>
                {filteredCalculations.map((c) => (
                  <button
                    key={`calc_${c.name}`}
                    type="button"
                    onClick={() => {
                      onSelectVariable(`{${c.name}}`);
                      setIsOpen(false);
                    }}
                    className="w-full text-left p-1.5 rounded-lg hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 transition-colors group flex items-start justify-between gap-2"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate group-hover:text-[#e86f32]">
                        {c.name}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <code className="text-[10px] font-mono text-[#e86f32] font-semibold">
                          {`{${c.name}}`}
                        </code>
                        <span className="text-[10px] font-mono text-zinc-400 truncate">
                          = {c.expression}
                        </span>
                      </div>
                    </div>
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 shrink-0 font-medium border border-amber-200/60 dark:border-amber-900/40">
                      Kalkulasi
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Questions */}
            {filteredQuestions.length > 0 && (
              <div>
                {filteredCalculations.length > 0 && (
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                    Pertanyaan Survei ({filteredQuestions.length})
                  </div>
                )}
                {filteredQuestions.map((q) => (
                  <button
                    key={q.name}
                    type="button"
                    onClick={() => {
                      onSelectVariable(`{${q.name}}`);
                      setIsOpen(false);
                    }}
                    className="w-full text-left p-1.5 rounded-lg hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 transition-colors group flex items-start justify-between gap-2"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate group-hover:text-[#e86f32]">
                        {q.title}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <code className="text-[10px] font-mono text-[#e86f32] font-semibold">
                          {`{${q.name}}`}
                        </code>
                        {q.pageTitle && (
                          <span className="text-[10px] text-zinc-400 truncate">
                            • {q.pageTitle}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 shrink-0 font-medium">
                      {q.type}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {filteredQuestions.length === 0 && filteredCalculations.length === 0 && (
              <div className="p-3 text-center text-xs text-zinc-400 italic">
                Tidak ada pertanyaan atau nilai kalkulasi yang cocok.
              </div>
            )}
          </div>

          <div className="p-2 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 text-[10px] text-zinc-500 leading-tight">
            💡 Teks <code className="text-[#e86f32] font-mono">{`{nama}`}</code> akan otomatis diganti dengan jawaban responden saat survei dijalankan.
          </div>
        </div>
      )}
    </div>
  );
};
