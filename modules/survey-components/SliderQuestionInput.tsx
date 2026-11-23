// modules/survey-components/SliderQuestionInput.tsx
'use client';

import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { SliderQuestionElement } from '@/types/survey';

interface SliderQuestionInputProps {
  element: SliderQuestionElement;
  value: number | undefined;
  onChange: (value: number) => void;
  disabled?: boolean;
  primaryColor?: string;
}

export const SliderQuestionInput: React.FC<SliderQuestionInputProps> = ({
  element,
  value,
  onChange,
  disabled = false,
  primaryColor = '#e86f32',
}) => {
  const {
    min = 0,
    max = 100,
    step = 1,
    prefix = '',
    suffix = '',
    minLabel,
    maxLabel,
  } = element;

  const currentValue = typeof value === 'number' ? value : min;

  // Calculate percentage for progress fill
  const percentage = Math.max(
    0,
    Math.min(100, ((currentValue - min) / (max - min)) * 100)
  );

  const handleStep = (direction: 'prev' | 'next') => {
    if (disabled) return;
    const nextVal =
      direction === 'prev'
        ? Math.max(min, currentValue - step)
        : Math.min(max, currentValue + step);
    onChange(nextVal);
  };

  return (
    <div className="space-y-3.5 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
      {/* Current Value Display Badge */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-500 dark:text-zinc-400">Nilai Terpilih:</span>
        <div
          style={{
            backgroundColor: `${primaryColor}18`,
            color: primaryColor,
            borderColor: `${primaryColor}38`,
          }}
          className="px-3 py-1 rounded-lg font-bold font-mono text-sm border shadow-xs"
        >
          {prefix}
          {currentValue}
          {suffix}
        </div>
      </div>

      {/* Slider Track and Step Buttons */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={disabled || currentValue <= min}
          onClick={() => handleStep('prev')}
          className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 disabled:opacity-30 transition-colors"
          title="Kurangi nilai"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        {/* HTML5 Range with visual styled track */}
        <div className="relative flex-1 flex items-center">
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={currentValue}
            disabled={disabled}
            onChange={(e) => onChange(Number(e.target.value))}
            style={{
              accentColor: primaryColor,
              background: `linear-gradient(to right, ${primaryColor} ${percentage}%, rgb(228, 228, 231) ${percentage}%)`,
            }}
            className="w-full h-2 rounded-lg appearance-none cursor-pointer focus:outline-none"
          />
        </div>

        <button
          type="button"
          disabled={disabled || currentValue >= max}
          onClick={() => handleStep('next')}
          className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 disabled:opacity-30 transition-colors"
          title="Tambah nilai"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Endpoint Min / Max Labels */}
      <div className="flex items-center justify-between text-[11px] text-zinc-400 px-1 font-mono">
        <span>{minLabel || `${prefix}${min}${suffix}`}</span>
        <span>{maxLabel || `${prefix}${max}${suffix}`}</span>
      </div>
    </div>
  );
};
