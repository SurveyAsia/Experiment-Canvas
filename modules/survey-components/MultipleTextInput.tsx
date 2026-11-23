// modules/survey-components/MultipleTextInput.tsx
'use client';

import React from 'react';
import { MultipleTextQuestionElement } from '@/types/survey';

export type MultipleTextValue = Record<string, string> | undefined;

interface MultipleTextInputProps {
  element: MultipleTextQuestionElement;
  value: MultipleTextValue;
  onChange: (value: Record<string, string>) => void;
  disabled?: boolean;
  primaryColor?: string;
}

export const MultipleTextInput: React.FC<MultipleTextInputProps> = ({
  element,
  value = {},
  onChange,
  disabled = false,
  primaryColor = '#e86f32',
}) => {
  const { items, colCount = 2 } = element;
  const currentVal = value || {};

  const handleItemChange = (name: string, val: string) => {
    onChange({
      ...currentVal,
      [name]: val,
    });
  };

  const getGridClass = () => {
    if (colCount === 1) return 'grid-cols-1';
    if (colCount === 3) return 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3';
    return 'grid-cols-1 sm:grid-cols-2';
  };

  return (
    <div className={`grid gap-3.5 ${getGridClass()}`}>
      {items.map((item, idx) => (
        <div key={item.id || item.name || `mitem-${idx}`} className="space-y-1">
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <span>{item.title}</span>
            {item.isRequired && <span className="text-red-500 font-bold ml-0.5">*</span>}
          </label>
          <input
            type={item.inputType || 'text'}
            value={currentVal[item.name] || ''}
            disabled={disabled}
            placeholder={item.placeholder || 'Isi jawaban...'}
            onChange={(e) => handleItemChange(item.name, e.target.value)}
            className="w-full text-xs px-3 py-2 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:border-transparent disabled:opacity-50"
          />
        </div>
      ))}
    </div>
  );
};
