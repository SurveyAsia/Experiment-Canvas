// modules/survey-components/MatrixDynamicInput.tsx
'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { MatrixDynamicQuestionElement } from '@/types/survey';
import { MatrixCellComponent, MatrixDropdownCellValue } from './MatrixDropdownInput';

export type MatrixDynamicRow = Record<string, MatrixDropdownCellValue>;
export type MatrixDynamicValue = MatrixDynamicRow[] | undefined;

interface MatrixDynamicInputProps {
  element: MatrixDynamicQuestionElement;
  value: MatrixDynamicValue;
  onChange: (value: MatrixDynamicRow[]) => void;
  disabled?: boolean;
  primaryColor?: string;
}

export const MatrixDynamicInput: React.FC<MatrixDynamicInputProps> = ({
  element,
  value,
  onChange,
  disabled = false,
  primaryColor = '#e86f32',
}) => {
  const {
    columns,
    minRowCount = 1,
    maxRowCount = 10,
    addRowText = 'Tambah Baris Baru',
  } = element;

  // Clean leading '+' so it does not duplicate the Plus icon
  const cleanAddRowText = (addRowText || 'Tambah Baris').replace(/^\+\s*/, '');

  // Initialize with at least minRowCount rows if value is empty
  const rows: MatrixDynamicRow[] =
    Array.isArray(value) && value.length > 0
      ? value
      : Array.from({ length: minRowCount }, () => ({}));

  const handleCellChange = (
    rowIndex: number,
    colName: string,
    cellVal: MatrixDropdownCellValue
  ) => {
    if (disabled) return;
    const next = [...rows];
    next[rowIndex] = {
      ...next[rowIndex],
      [colName]: cellVal,
    };
    onChange(next);
  };

  const handleAddRow = () => {
    if (disabled || rows.length >= maxRowCount) return;
    onChange([...rows, {}]);
  };

  const handleRemoveRow = (rowIndex: number) => {
    if (disabled || rows.length <= minRowCount) return;
    const next = rows.filter((_, idx) => idx !== rowIndex);
    onChange(next);
  };

  const isMaxReached = rows.length >= maxRowCount;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
        <table className="w-full text-left border-collapse min-w-[550px]">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/75 dark:bg-zinc-800/50">
              <th className="py-3 px-3 text-xs font-semibold text-zinc-500 w-12 text-center">
                #
              </th>
              {columns.map((col, cIdx) => (
                <th
                  key={col.id || col.name || `col-${cIdx}`}
                  className="py-3 px-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {col.title}
                </th>
              ))}
              <th className="py-3 px-3 text-xs font-semibold text-zinc-500 w-12 text-center">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
            {rows.map((rowObj, rIdx) => (
              <tr
                key={rIdx}
                className="transition-colors hover:bg-zinc-50/50 dark:hover:bg-zinc-850/50"
              >
                <td className="py-2.5 px-3 font-mono font-bold text-zinc-400 text-center">
                  {rIdx + 1}
                </td>
                {columns.map((col, cIdx) => (
                  <td key={col.id || col.name || `cell-${cIdx}`} className="py-2.5 px-3">
                    <MatrixCellComponent
                      column={col}
                      value={rowObj[col.name]}
                      disabled={disabled}
                      onChange={(val) => handleCellChange(rIdx, col.name, val)}
                    />
                  </td>
                ))}
                <td className="py-2.5 px-3 text-center">
                  <button
                    type="button"
                    disabled={disabled || rows.length <= minRowCount}
                    onClick={() => handleRemoveRow(rIdx)}
                    className="p-1 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-20 transition-colors"
                    title="Hapus baris ini"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Row Button */}
      {!disabled && !isMaxReached && (
        <button
          type="button"
          onClick={handleAddRow}
          style={{
            borderColor: `${primaryColor}60`,
            backgroundColor: `${primaryColor}10`,
            color: primaryColor,
          }}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-semibold hover:opacity-90 transition-opacity shadow-xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" style={{ color: primaryColor }} />
          <span>{cleanAddRowText}</span>
        </button>
      )}
    </div>
  );
};
