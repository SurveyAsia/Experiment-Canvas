// modules/survey-components/BooleanQuestionInput.tsx
'use client';

import React from 'react';
import { Check, X } from 'lucide-react';
import { BooleanQuestionElement } from '@/types/survey';

interface BooleanQuestionInputProps {
  element: BooleanQuestionElement;
  value: boolean | undefined;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  primaryColor?: string;
}

export const BooleanQuestionInput: React.FC<BooleanQuestionInputProps> = ({
  element,
  value,
  onChange,
  disabled = false,
  primaryColor = '#e86f32',
}) => {
  const { labelTrue = 'Ya', labelFalse = 'Tidak', renderAs = 'switch' } = element;
  const isChecked = Boolean(value);

  if (renderAs === 'buttons') {
    return (
      <div className="flex items-center gap-2">
        {/* False Button */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(false)}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
            value === false
              ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 shadow-xs'
              : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <X className="w-3.5 h-3.5" />
          <span>{labelFalse}</span>
        </button>

        {/* True Button */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(true)}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
            value === true
              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 shadow-xs'
              : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          <span>{labelTrue}</span>
        </button>
      </div>
    );
  }

  // Default: Toggle Switch style
  return (
    <div className="flex items-center gap-3 select-none">
      <button
        type="button"
        role="switch"
        aria-checked={isChecked}
        disabled={disabled}
        onClick={() => onChange(!isChecked)}
        style={{
          backgroundColor: isChecked ? primaryColor : undefined,
        }}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
          !isChecked ? 'bg-zinc-300 dark:bg-zinc-700' : ''
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
            isChecked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>

      <span
        onClick={() => !disabled && onChange(!isChecked)}
        className="text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
      >
        {isChecked ? labelTrue : labelFalse}
      </span>
    </div>
  );
};
