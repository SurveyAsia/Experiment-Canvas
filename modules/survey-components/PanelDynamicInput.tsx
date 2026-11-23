// modules/survey-components/PanelDynamicInput.tsx
'use client';

import React from 'react';
import { Plus, Trash2, Layers } from 'lucide-react';
import { PanelDynamicElement, SurveyElement } from '@/types/survey';

export type PanelDynamicItemValue = Record<string, unknown>;
export type PanelDynamicValue = PanelDynamicItemValue[] | undefined;

interface PanelDynamicInputProps {
  element: PanelDynamicElement;
  value: PanelDynamicValue;
  onChange: (value: PanelDynamicItemValue[]) => void;
  renderElement: (
    element: SurveyElement,
    value: unknown,
    onChange: (val: unknown) => void
  ) => React.ReactNode;
  disabled?: boolean;
  primaryColor?: string;
}

export const PanelDynamicInput: React.FC<PanelDynamicInputProps> = ({
  element,
  value,
  onChange,
  renderElement,
  disabled = false,
  primaryColor = '#e86f32',
}) => {
  const {
    templateElements = [],
    minPanelCount = 1,
    maxPanelCount = 5,
    panelAddText = 'Tambah Entri Riwayat',
    panelRemoveText = 'Hapus Entri Ini',
  } = element;

  // Clean leading '+' so it does not duplicate the Plus icon
  const cleanAddText = (panelAddText || 'Tambah Entri').replace(/^\+\s*/, '');

  const panels: PanelDynamicItemValue[] =
    Array.isArray(value) && value.length > 0
      ? value
      : Array.from({ length: minPanelCount }, () => ({}));

  const handleAddPanel = () => {
    if (disabled || panels.length >= maxPanelCount) return;
    onChange([...panels, {}]);
  };

  const handleRemovePanel = (index: number) => {
    if (disabled || panels.length <= minPanelCount) return;
    onChange(panels.filter((_, i) => i !== index));
  };

  const handleFieldChange = (panelIndex: number, fieldName: string, fieldVal: unknown) => {
    if (disabled) return;
    const next = [...panels];
    next[panelIndex] = {
      ...next[panelIndex],
      [fieldName]: fieldVal,
    };
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {panels.map((panelData, pIdx) => (
        <div
          key={pIdx}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden"
        >
          {/* Header of repeated panel */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-50 dark:bg-zinc-850/60 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4" style={{ color: primaryColor }} />
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                Entri #{pIdx + 1}
              </span>
            </div>

            {panels.length > minPanelCount && !disabled && (
              <button
                type="button"
                onClick={() => handleRemovePanel(pIdx)}
                className="flex items-center gap-1 text-[11px] text-red-500 hover:text-red-700 transition-colors font-medium px-2 py-0.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-3 h-3" />
                <span>{panelRemoveText}</span>
              </button>
            )}
          </div>

          {/* Form fields in repeated panel */}
          <div className="p-4 space-y-4">
            {templateElements.map((tplEl, tIdx) => (
              <div key={tplEl.id || tplEl.name || `tpl-${tIdx}`} className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {tplEl.title || tplEl.name}
                  {tplEl.isRequired && <span className="text-red-500 ml-1">*</span>}
                </label>
                {tplEl.description && (
                  <p className="text-[11px] text-zinc-400">{tplEl.description}</p>
                )}
                {renderElement(tplEl, panelData[tplEl.name], (newVal) =>
                  handleFieldChange(pIdx, tplEl.name, newVal)
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Add panel button */}
      {panels.length < maxPanelCount && !disabled && (
        <button
          type="button"
          onClick={handleAddPanel}
          style={{
            borderColor: `${primaryColor}60`,
            backgroundColor: `${primaryColor}10`,
            color: primaryColor,
          }}
          className="w-full py-2.5 px-4 rounded-xl border border-dashed text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-xs hover:opacity-90 cursor-pointer"
        >
          <Plus className="w-4 h-4" style={{ color: primaryColor }} />
          <span>{cleanAddText}</span>
          <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-normal">
            ({panels.length}/{maxPanelCount})
          </span>
        </button>
      )}
    </div>
  );
};
