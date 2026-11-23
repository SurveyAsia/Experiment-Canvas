// modules/survey-components/TagboxQuestionInput.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, ChevronDown, Check, Search } from 'lucide-react';
import { TagboxQuestionElement } from '@/types/survey';
import { isChoiceEnabled } from '@/lib/expression-engine/evaluator';

interface TagboxQuestionInputProps {
  element: TagboxQuestionElement;
  value: string[] | undefined;
  onChange: (value: string[]) => void;
  disabled?: boolean;
  evalContext?: Record<string, unknown>;
  primaryColor?: string;
}

export const TagboxQuestionInput: React.FC<TagboxQuestionInputProps> = ({
  element,
  value = [],
  onChange,
  disabled = false,
  evalContext,
  primaryColor = '#e86f32',
}) => {
  const { choices, placeholder = 'Pilih beberapa opsi...', maxSelectedChoices } = element;
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedValues = Array.isArray(value) ? value : [];

  // Close dropdown when clicked outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleOption = (val: string) => {
    if (disabled) return;
    if (selectedValues.includes(val)) {
      onChange(selectedValues.filter((v) => v !== val));
    } else {
      if (maxSelectedChoices && selectedValues.length >= maxSelectedChoices) {
        return; // limit reached
      }
      onChange([...selectedValues, val]);
    }
  };

  const handleRemoveTag = (val: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    onChange(selectedValues.filter((v) => v !== val));
  };

  const filteredChoices = choices.filter((c) =>
    c.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative w-full select-none">
      {/* Input / Tags display area */}
      <div
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        style={{
          borderColor: isOpen ? primaryColor : undefined,
          boxShadow: isOpen ? `0 0 0 2px ${primaryColor}25` : undefined,
        }}
        className={`min-h-10 w-full p-1.5 border rounded-xl flex items-center justify-between gap-2 bg-white dark:bg-zinc-800 transition-all cursor-pointer ${
          !isOpen ? 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-400' : ''
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <div className="flex-1 flex flex-wrap items-center gap-1.5 min-w-0">
          {selectedValues.length === 0 ? (
            <span className="text-xs text-zinc-400 px-2">{placeholder}</span>
          ) : (
            selectedValues.map((val) => {
              const choice = choices.find((c) => c.value === val);
              const label = choice ? choice.label : val;
              return (
                <span
                  key={val}
                  style={{
                    backgroundColor: `${primaryColor}18`,
                    color: primaryColor,
                    borderColor: `${primaryColor}38`,
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-xs font-medium"
                >
                  <span className="max-w-[150px] truncate">{label}</span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={(e) => handleRemoveTag(val, e)}
                      style={{ color: primaryColor }}
                      className="p-0.5 rounded hover:opacity-80 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </span>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-1.5 text-zinc-400 pr-2.5 shrink-0">
          {selectedValues.length > 0 && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange([]);
              }}
              className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-400 hover:text-zinc-600 transition-colors"
              title="Hapus semua"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown
            style={{ color: isOpen ? primaryColor : undefined }}
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </div>

      {/* Popover Dropdown List */}
      {isOpen && !disabled && (
        <div className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Search bar inside dropdown */}
          <div className="p-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/50 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari opsi..."
              onClick={(e) => e.stopPropagation()}
              className="w-full text-xs bg-transparent border-none focus:outline-none p-0 text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400"
            />
          </div>

          {/* Options list */}
          <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
            {filteredChoices.length === 0 ? (
              <div className="text-center py-4 text-xs text-zinc-400">
                Tidak ada opsi yang cocok
              </div>
            ) : (
              filteredChoices.map((choice) => {
                const isSelected = selectedValues.includes(choice.value);
                const isChoiceActive = !evalContext || isChoiceEnabled(choice, element.choicesEnableIf, evalContext);
                const isLimitReached =
                  Boolean(maxSelectedChoices && selectedValues.length >= maxSelectedChoices && !isSelected);
                const isOptionDisabled = !isChoiceActive || isLimitReached;

                return (
                  <div
                    key={choice.id || choice.value}
                    onClick={() => !isOptionDisabled && handleToggleOption(choice.value)}
                    style={{
                      backgroundColor: isSelected ? `${primaryColor}18` : undefined,
                      color: isSelected ? primaryColor : undefined,
                    }}
                    className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? 'font-medium'
                        : isOptionDisabled
                        ? 'opacity-40 cursor-not-allowed text-zinc-400'
                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <span>{choice.label}</span>
                    {isSelected && <Check className="w-4 h-4" style={{ color: primaryColor }} />}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
