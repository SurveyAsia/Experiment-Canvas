// modules/survey-components/ExpressionInput.tsx
'use client';

import React, { useMemo, useEffect } from 'react';
import { Calculator } from 'lucide-react';
import { ExpressionQuestionElement } from '@/types/survey';
import { evaluateCalculation } from '@/lib/expression-engine/evaluator';

interface ExpressionInputProps {
  element: ExpressionQuestionElement;
  answers: Record<string, unknown>;
  value?: string | number;
  onChange: (value: string | number | undefined) => void;
  primaryColor?: string;
}

export const ExpressionInput: React.FC<ExpressionInputProps> = ({
  element,
  answers,
  value,
  onChange,
  primaryColor = '#e86f32',
}) => {
  const {
    expression,
    displayStyle = 'text',
    currencyPrefix = 'Rp ',
    decimalPlaces = 0,
  } = element;

  // Calculate expression result against current answers
  const calculatedResult = useMemo(() => {
    if (!expression || !expression.trim()) return undefined;
    try {
      const res = evaluateCalculation(expression, answers);
      if (typeof res === 'number' && isNaN(res)) return undefined;
      return res;
    } catch {
      return undefined;
    }
  }, [expression, answers]);

  // Sync calculated result to answer store when it changes and differs from current value
  useEffect(() => {
    const nextVal =
      typeof calculatedResult === 'string' ||
      (typeof calculatedResult === 'number' && !isNaN(calculatedResult))
        ? calculatedResult
        : undefined;

    if (!Object.is(nextVal, value)) {
      onChange(nextVal);
    }
  }, [calculatedResult, value, onChange]);

  // Format the display
  const formattedDisplay = useMemo(() => {
    if (calculatedResult === undefined || calculatedResult === null || calculatedResult === '') {
      return '-';
    }

    if (displayStyle === 'currency') {
      const num = typeof calculatedResult === 'number' ? calculatedResult : Number(calculatedResult);
      if (isNaN(num)) return String(calculatedResult);
      return `${currencyPrefix}${num.toLocaleString('id-ID', {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      })}`;
    }

    if (displayStyle === 'percent') {
      const num = typeof calculatedResult === 'number' ? calculatedResult : Number(calculatedResult);
      if (isNaN(num)) return String(calculatedResult);
      return `${num.toLocaleString('id-ID', {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      })}%`;
    }

    if (typeof calculatedResult === 'number') {
      return calculatedResult.toLocaleString('id-ID', {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      });
    }

    return String(calculatedResult);
  }, [calculatedResult, displayStyle, currencyPrefix, decimalPlaces]);

  if (displayStyle === 'badge') {
    return (
      <div className="flex items-center gap-2">
        <span
          style={{
            backgroundColor: `${primaryColor}18`,
            color: primaryColor,
            borderColor: `${primaryColor}38`,
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono font-semibold text-sm"
        >
          <Calculator className="w-3.5 h-3.5" style={{ color: primaryColor }} />
          <span>{formattedDisplay}</span>
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/75 dark:bg-zinc-850/50 text-zinc-800 dark:text-zinc-100">
      <Calculator className="w-4 h-4 shrink-0" style={{ color: primaryColor }} />
      <span className="font-semibold text-sm font-mono tracking-tight">{formattedDisplay}</span>
    </div>
  );
};
