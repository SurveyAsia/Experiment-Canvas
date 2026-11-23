// modules/survey-components/MatrixQuestionInput.tsx
'use client';

import React from 'react';
import { MatrixQuestionElement } from '@/types/survey';

export type MatrixSingleValue = Record<string, string>;
export type MatrixMultipleValue = Record<string, string[]>;
export type MatrixValue = MatrixSingleValue | MatrixMultipleValue | undefined;

interface MatrixQuestionInputProps {
  element: MatrixQuestionElement;
  value: MatrixValue;
  onChange: (value: MatrixValue) => void;
  disabled?: boolean;
  primaryColor?: string;
}

export const MatrixQuestionInput: React.FC<MatrixQuestionInputProps> = ({
  element,
  value,
  onChange,
  disabled = false,
  primaryColor = '#e86f32',
}) => {
  const { rows, columns, matrixType, name } = element;
  const isMultiple = matrixType === 'multiple';

  // Handler for Single Choice (Radio)
  const handleSingleSelect = (rowValue: string, colValue: string) => {
    if (disabled) return;
    const current = (value as MatrixSingleValue) || {};
    onChange({
      ...current,
      [rowValue]: colValue,
    });
  };

  // Handler for Multiple Choice (Checkbox)
  const handleMultipleSelect = (rowValue: string, colValue: string) => {
    if (disabled) return;
    const current = (value as MatrixMultipleValue) || {};
    const currentRowList = current[rowValue] || [];

    let updatedList: string[];
    if (currentRowList.includes(colValue)) {
      updatedList = currentRowList.filter((v) => v !== colValue);
    } else {
      updatedList = [...currentRowList, colValue];
    }

    onChange({
      ...current,
      [rowValue]: updatedList,
    });
  };

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
      <table className="w-full text-left border-collapse min-w-[500px]">
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/75 dark:bg-zinc-800/50">
            <th className="py-3 px-4 text-xs font-semibold text-zinc-600 dark:text-zinc-400 w-1/3">
              Kriteria / Aspek
            </th>
            {columns.map((col, cIdx) => (
              <th
                key={col.id || col.value || `col-${cIdx}`}
                className="py-3 px-3 text-center text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {col.text}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
          {rows.map((row, rIdx) => {
            const isEven = rIdx % 2 === 0;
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
                {columns.map((col, cIdx) => {
                  const inputId = `${name}_${row.value}_${col.value}`;
                  const isChecked = isMultiple
                    ? ((value as MatrixMultipleValue)?.[row.value] || []).includes(col.value)
                    : (value as MatrixSingleValue)?.[row.value] === col.value;

                  return (
                    <td
                      key={col.id || col.value || `cell-${cIdx}`}
                      onClick={() =>
                        isMultiple
                          ? handleMultipleSelect(row.value, col.value)
                          : handleSingleSelect(row.value, col.value)
                      }
                      className="py-3 px-3 text-center cursor-pointer select-none"
                    >
                      <div className="flex items-center justify-center">
                        <input
                          type={isMultiple ? 'checkbox' : 'radio'}
                          id={inputId}
                          name={`${name}_${row.value}`}
                          value={col.value}
                          checked={isChecked}
                          disabled={disabled}
                          onChange={() => {
                            // Handled by td onClick for larger tap area
                          }}
                          style={{
                            accentColor: primaryColor,
                          }}
                          className={`h-4 w-4 cursor-pointer ${
                            isMultiple ? 'rounded' : 'rounded-full'
                          }`}
                        />
                      </div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
