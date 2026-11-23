// modules/survey-components/MatrixDropdownInput.tsx
'use client';

import React from 'react';
import { MatrixDropdownQuestionElement, MatrixDropdownColumn } from '@/types/survey';

export type MatrixDropdownCellValue = string | number | boolean | undefined;
export type MatrixDropdownValue = Record<string, Record<string, MatrixDropdownCellValue>> | undefined;

interface MatrixDropdownInputProps {
  element: MatrixDropdownQuestionElement;
  value: MatrixDropdownValue;
  onChange: (value: Record<string, Record<string, MatrixDropdownCellValue>>) => void;
  disabled?: boolean;
  primaryColor?: string;
}

export const MatrixDropdownInput: React.FC<MatrixDropdownInputProps> = ({
  element,
  value = {},
  onChange,
  disabled = false,
  primaryColor = '#e86f32',
}) => {
  const { rows, columns } = element;
  const currentVal = value || {};

  const handleCellChange = (rowKey: string, colKey: string, cellVal: MatrixDropdownCellValue) => {
    if (disabled) return;
    const currentRow = currentVal[rowKey] || {};
    onChange({
      ...currentVal,
      [rowKey]: {
        ...currentRow,
        [colKey]: cellVal,
      },
    });
  };

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
      <table className="w-full text-left border-collapse min-w-[550px]">
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/75 dark:bg-zinc-800/50">
            <th className="py-3 px-4 text-xs font-semibold text-zinc-600 dark:text-zinc-400 w-1/4">
              Kriteria / Aspek
            </th>
            {columns.map((col, cIdx) => (
              <th
                key={col.id || col.name || `col-${cIdx}`}
                className="py-3 px-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:border-zinc-800 text-xs">
          {rows.map((row, rIdx) => {
            const isEven = rIdx % 2 === 0;
            const rowValues = currentVal[row.value] || {};

            return (
              <tr
                key={row.id || row.value || `row-${rIdx}`}
                className={`transition-colors hover:bg-zinc-100/50 dark:hover:bg-zinc-800/50 ${
                  isEven ? 'bg-white dark:bg-zinc-900' : 'bg-zinc-50/40 dark:bg-zinc-850/40'
                }`}
              >
                <td className="py-3 px-4 font-medium text-zinc-800 dark:text-zinc-200">
                  {row.text}
                </td>
                {columns.map((col, cIdx) => (
                  <td key={col.id || col.name || `cell-${cIdx}`} className="py-2.5 px-3">
                    <MatrixCellComponent
                      column={col}
                      value={rowValues[col.name]}
                      disabled={disabled}
                      primaryColor={primaryColor}
                      onChange={(val) => handleCellChange(row.value, col.name, val)}
                    />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export const MatrixCellComponent: React.FC<{
  column: MatrixDropdownColumn;
  value: MatrixDropdownCellValue;
  disabled: boolean;
  primaryColor?: string;
  onChange: (val: MatrixDropdownCellValue) => void;
}> = ({ column, value, disabled, primaryColor = '#e86f32', onChange }) => {
  const { cellType, placeholder, choices = [] } = column;

  switch (cellType) {
    case 'dropdown':
      return (
        <select
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-xs px-2.5 py-1.5 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:border-transparent disabled:opacity-50"
        >
          <option value="">{placeholder || '-- Pilih opsi --'}</option>
          {choices.map((c) => (
            <option key={c.id} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      );

    case 'number':
      return (
        <input
          type="number"
          value={typeof value === 'number' ? value : ''}
          disabled={disabled}
          placeholder={placeholder || '0'}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
          className="w-full text-xs px-2.5 py-1.5 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:border-transparent disabled:opacity-50"
        />
      );

    case 'checkbox':
      return (
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(value)}
            disabled={disabled}
            onChange={(e) => onChange(e.target.checked)}
            style={{ accentColor: primaryColor }}
            className="rounded h-4 w-4"
          />
          <span className="text-xs text-zinc-600 dark:text-zinc-400">
            {placeholder || 'Ya'}
          </span>
        </label>
      );

    case 'rating':
      return (
        <select
          value={typeof value === 'number' || typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
          className="w-28 text-xs px-2 py-1.5 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:border-transparent disabled:opacity-50"
        >
          <option value="">-- Rating --</option>
          {[1, 2, 3, 4, 5].map((num) => (
            <option key={num} value={num}>
              {num} Bintang
            </option>
          ))}
        </select>
      );

    case 'text':
    default:
      return (
        <input
          type="text"
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          placeholder={placeholder || 'Ketik jawaban...'}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-xs px-2.5 py-1.5 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:border-transparent disabled:opacity-50"
        />
      );
  }
};
