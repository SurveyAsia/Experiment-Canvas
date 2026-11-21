// modules/survey-components/ImagePickerQuestionInput.tsx
'use client';

import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { ImagePickerQuestionElement } from '@/types/survey';
import { isChoiceEnabled } from '@/lib/expression-engine/evaluator';

export type ImagePickerValue = string | string[] | undefined;

interface ImagePickerQuestionInputProps {
  element: ImagePickerQuestionElement;
  value: ImagePickerValue;
  onChange: (value: ImagePickerValue) => void;
  disabled?: boolean;
  evalContext?: Record<string, unknown>;
}

export const ImagePickerQuestionInput: React.FC<ImagePickerQuestionInputProps> = ({
  element,
  value,
  onChange,
  disabled = false,
  evalContext,
}) => {
  const { choices, multiSelect = false, colCount = 3 } = element;

  const selectedList: string[] = multiSelect
    ? Array.isArray(value)
      ? value
      : []
    : typeof value === 'string'
    ? [value]
    : [];

  const handleSelect = (choiceVal: string) => {
    if (disabled) return;

    if (multiSelect) {
      if (selectedList.includes(choiceVal)) {
        onChange(selectedList.filter((v) => v !== choiceVal));
      } else {
        onChange([...selectedList, choiceVal]);
      }
    } else {
      // Single choice
      onChange(choiceVal === value ? undefined : choiceVal);
    }
  };

  const getGridCols = () => {
    if (colCount === 2) return 'grid-cols-1 sm:grid-cols-2';
    if (colCount === 4) return 'grid-cols-2 sm:grid-cols-4';
    return 'grid-cols-1 sm:grid-cols-3';
  };

  return (
    <div className={`grid gap-3.5 ${getGridCols()} select-none`}>
      {choices.map((choice, cIdx) => {
        const isSelected = selectedList.includes(choice.value);
        const isChoiceActive = !evalContext || isChoiceEnabled(choice, element.choicesEnableIf, evalContext);
        const isItemDisabled = disabled || !isChoiceActive;

        return (
          <div
            key={choice.id || choice.value || `img-${cIdx}`}
            onClick={() => !isItemDisabled && handleSelect(choice.value)}
            className={`group relative rounded-xl border overflow-hidden transition-all duration-150 ${
              isItemDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
            } ${
              isSelected
                ? 'border-[#e86f32] ring-2 ring-[#e86f32]/20 shadow-md bg-[#fcf4f2]/40 dark:bg-[#e86f32]/10'
                : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xs'
            }`}
          >
            {/* Image Container */}
            <div className="relative aspect-4/3 w-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={choice.imageLink}
                alt={choice.text}
                className={`w-full h-full object-cover transition-transform duration-200 group-hover:scale-105 ${
                  isSelected ? 'brightness-95' : ''
                }`}
              />

              {/* Selection Badge Indicator Overlay */}
              <div className="absolute top-2.5 right-2.5 p-1 rounded-full bg-white/90 dark:bg-zinc-900/90 shadow-sm backdrop-blur-xs">
                {isSelected ? (
                  <CheckCircle2 className="w-5 h-5 text-[#e86f32] fill-[#fcf4f2] dark:fill-[#e86f32]/20" />
                ) : (
                  <Circle className="w-5 h-5 text-zinc-300 dark:text-zinc-600" />
                )}
              </div>
            </div>

            {/* Label Caption */}
            <div className="p-3 border-t border-zinc-100 dark:border-zinc-800/80">
              <span
                className={`text-xs font-semibold block truncate ${
                  isSelected
                    ? 'text-[#e86f32]'
                    : 'text-zinc-800 dark:text-zinc-200'
                }`}
              >
                {choice.text}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
