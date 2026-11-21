// modules/survey-builder/components/canvas/SortableElement.tsx
'use client';

import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Copy,
  Trash2,
  UploadCloud,
  PenTool,
  FolderArchive,
  Layers,
  Plus,
  X,
  Asterisk,
  Eye,
  Lock,
  Braces,
  SkipForward,
} from 'lucide-react';
import {
  SurveyElement,
  QuestionType,
  ChoiceQuestionElement,
  RatingQuestionElement,
  MatrixQuestionElement,
  MatrixDropdownQuestionElement,
  MatrixDynamicQuestionElement,
  RankingQuestionElement,
  BooleanQuestionElement,
  MultipleTextQuestionElement,
  SliderQuestionElement,
  TagboxQuestionElement,
  ImagePickerQuestionElement,
  ExpressionQuestionElement,
  HtmlQuestionElement,
  ImagePresentationElement,
  MatrixCellType,
} from '@/types/survey';
import {
  useBuilderStore,
  generateId,
} from '@/modules/survey-builder/store/useBuilderStore';
import { VariablePipingDropdown } from '../inspector/VariablePipingDropdown';
import { extractPipedVariables } from '@/lib/expression-engine/textPiping';

interface SortableElementProps {
  element: SurveyElement;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
}

const QUESTION_TYPE_OPTIONS: { type: QuestionType; label: string }[] = [
  // Teks & Angka
  { type: 'text', label: 'Single-Line Input (Text)' },
  { type: 'textarea', label: 'Long Text (Comment)' },
  { type: 'number', label: 'Angka (Number)' },
  { type: 'multipletext', label: 'Multiple Textboxes' },
  { type: 'slider', label: 'Slider' },
  // Pilihan & Skala
  { type: 'radio', label: 'Radio Button Group' },
  { type: 'checkbox', label: 'Checkboxes' },
  { type: 'dropdown', label: 'Dropdown' },
  { type: 'tagbox', label: 'Tagbox (Multi-Select)' },
  { type: 'boolean', label: 'Yes/No (Boolean)' },
  { type: 'rating', label: 'Rating Scale' },
  { type: 'imagepicker', label: 'Image Picker' },
  { type: 'ranking', label: 'Ranking' },
  // Matriks
  { type: 'matrix', label: 'Single-Select Matrix' },
  { type: 'matrixdropdown', label: 'Multi-Select Matrix' },
  { type: 'matrixdynamic', label: 'Dynamic Matrix' },
  // Kontainer
  { type: 'panel', label: 'Panel (Grup)' },
  { type: 'paneldynamic', label: 'Dynamic Panel' },
  // Khusus & Presentasi
  { type: 'file', label: 'File Upload' },
  { type: 'signaturepad', label: 'Signature Pad' },
  { type: 'expression', label: 'Expression (Kalkulasi)' },
  { type: 'html', label: 'HTML (Teks Berformat)' },
  { type: 'image', label: 'Image (Gambar Statis)' },
  { type: 'region_hierarchy', label: 'Hierarki Wilayah (EMSIFA)' },
];

export const SortableElement: React.FC<SortableElementProps> = ({
  element,
  index,
  isSelected,
  onSelect,
}) => {
  const {
    updateElement,
    changeElementType,
    duplicateElement,
    removeElement,
    survey,
  } = useBuilderStore();

  const [showDescInput, setShowDescInput] = useState(Boolean(element.description));
  const pipedVars = extractPipedVariables(`${element.title} ${element.description || ''}`);
  const skipTrigger = (survey.triggers || []).find(
    (t) => t.type === 'skiptrigger' && t.expression?.includes(`{${element.name}}`)
  );

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: element.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`relative group rounded-xl border transition-all cursor-pointer ${
        isDragging
          ? 'opacity-40 border-dashed border-[#e86f32] z-50 shadow-xl bg-white dark:bg-zinc-900'
          : isSelected
          ? 'border-[#e86f32] ring-4 ring-[#e86f32]/10 shadow-lg bg-white dark:bg-zinc-900 z-10'
          : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 shadow-xs bg-white dark:bg-zinc-900'
      }`}
    >
      <div className="p-4 sm:p-5">
        {/* Selected State: Interactive Top Toolbar ala SurveyJS Creator */}
        {isSelected ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-100 dark:border-zinc-800/80"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 flex-wrap">
              {/* Drag Handle */}
              <button
                type="button"
                {...attributes}
                {...listeners}
                className="p-1 rounded text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-grab active:cursor-grabbing transition-colors"
                title="Seret untuk memindahkan urutan pertanyaan"
              >
                <GripVertical className="w-4 h-4" />
              </button>

              <span className="text-xs font-bold text-[#e86f32] font-mono">
                Q{index + 1}.
              </span>

              {/* Type Switcher Dropdown */}
              <select
                value={element.type}
                onChange={(e) => changeElementType(element.id, e.target.value as QuestionType)}
                className="text-xs font-medium px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] cursor-pointer shadow-2xs"
              >
                {QUESTION_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.type} value={opt.type}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {/* Wajib Diisi (Required) Toggle */}
              {element.type !== 'html' && element.type !== 'image' && (
                <button
                  type="button"
                  onClick={() => updateElement(element.id, { isRequired: !element.isRequired })}
                  className={`flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md transition-all border ${
                    element.isRequired
                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50'
                      : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:text-zinc-600'
                  }`}
                  title="Wajibkan responden menjawab pertanyaan ini"
                >
                  <Asterisk className="w-3 h-3" />
                  <span>Wajib Diisi</span>
                </button>
              )}

              {/* Logic Badges (visibleIf, enableIf, requiredIf) */}
              {element.visibleIf && (
                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#fcf4f2] dark:bg-[#e86f32]/10 text-[#e86f32] flex items-center gap-1 border border-[#f7d3c2] dark:border-[#e86f32]/30"
                  title={`Logika Tampil (visibleIf): ${element.visibleIf}`}
                >
                  <Eye className="w-3 h-3 text-[#e86f32]" />
                  <span className="max-w-[110px] truncate">{element.visibleIf}</span>
                </span>
              )}

              {element.enableIf && (
                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center gap-1 border border-amber-200/60 dark:border-amber-900/40"
                  title={`Logika Aktif / Kunci (enableIf): ${element.enableIf}`}
                >
                  <Lock className="w-3 h-3 text-amber-500" />
                  <span className="max-w-[110px] truncate">{element.enableIf}</span>
                </span>
              )}

              {element.requiredIf && (
                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 flex items-center gap-1 border border-rose-200/60 dark:border-rose-900/40"
                  title={`Wajib Bersyarat (requiredIf): ${element.requiredIf}`}
                >
                  <Asterisk className="w-3 h-3 text-rose-500" />
                  <span className="max-w-[110px] truncate">{element.requiredIf}</span>
                </span>
              )}

              {pipedVars.length > 0 && (
                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-400 flex items-center gap-1 border border-violet-200/60 dark:border-violet-900/40"
                  title={`Piping dinamis aktif dari variabel: ${pipedVars.join(', ')}`}
                >
                  <Braces className="w-3 h-3 text-violet-500" />
                  <span className="max-w-[120px] truncate">{pipedVars.join(', ')}</span>
                </span>
              )}

              {skipTrigger && 'gotoName' in skipTrigger && (
                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 flex items-center gap-1 border border-blue-200/60 dark:border-blue-900/40"
                  title={`Lompat ke #${skipTrigger.gotoName} jika: ${skipTrigger.expression}`}
                >
                  <SkipForward className="w-3 h-3 text-blue-500" />
                  <span className="max-w-[120px] truncate">Lompat → #{skipTrigger.gotoName}</span>
                </span>
              )}
            </div>

            {/* Quick Actions (Duplicate & Delete) */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => duplicateElement(element.id)}
                className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                title="Duplikasi Pertanyaan"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => removeElement(element.id)}
                className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40 text-zinc-400 hover:text-red-600 transition-colors"
                title="Hapus Pertanyaan"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* Normal State: Minimal Top Bar */
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                {...attributes}
                {...listeners}
                className="p-1 rounded text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-grab active:cursor-grabbing transition-colors"
                title="Seret untuk mengubah urutan"
                onClick={(e) => e.stopPropagation()}
              >
                <GripVertical className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-zinc-400 font-mono">Q{index + 1}.</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-400">
                #{element.name}
              </span>
              {element.visibleIf && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#fcf4f2] dark:bg-[#e86f32]/10 text-[#e86f32] flex items-center gap-1 border border-[#f7d3c2] dark:border-[#e86f32]/30" title={`Logika Tampil: ${element.visibleIf}`}>
                  <Eye className="w-3 h-3 text-[#e86f32]" />
                  <span className="max-w-[100px] truncate">{element.visibleIf}</span>
                </span>
              )}
              {element.enableIf && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center gap-1 border border-amber-200/60 dark:border-amber-900/40" title={`Logika Kunci: ${element.enableIf}`}>
                  <Lock className="w-3 h-3 text-amber-500" />
                  <span className="max-w-[100px] truncate">{element.enableIf}</span>
                </span>
              )}
              {element.requiredIf && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 flex items-center gap-1 border border-rose-200/60 dark:border-rose-900/40" title={`Wajib Bersyarat: ${element.requiredIf}`}>
                  <Asterisk className="w-3 h-3 text-rose-500" />
                  <span className="max-w-[100px] truncate">{element.requiredIf}</span>
                </span>
              )}
              {pipedVars.length > 0 && (
                <span
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-400 flex items-center gap-1 border border-violet-200/60 dark:border-violet-900/40"
                  title={`Piping aktif dari: ${pipedVars.join(', ')}`}
                >
                  <Braces className="w-2.5 h-2.5 text-violet-500" />
                  <span className="max-w-[100px] truncate">{pipedVars.join(', ')}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  duplicateElement(element.id);
                }}
                className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                title="Duplikasi"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeElement(element.id);
                }}
                className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-zinc-400 hover:text-red-600 transition-colors"
                title="Hapus"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Question Title & Description (Directly Editable Always) */}
        <div className="mt-1 space-y-1.5" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={element.title}
              onFocus={onSelect}
              onChange={(e) => updateElement(element.id, { title: e.target.value })}
              placeholder="Ketik pertanyaan Anda di sini..."
              className={`w-full text-sm font-semibold px-2 py-1 -ml-1 rounded-md transition-all ${
                isSelected
                  ? 'border border-[#f7d3c2] dark:border-[#e86f32]/40 bg-[#fcf4f2]/30 dark:bg-[#e86f32]/10 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32] focus:bg-white dark:focus:bg-zinc-850'
                  : 'border border-transparent hover:border-zinc-300 dark:hover:border-zinc-700 bg-transparent text-zinc-900 dark:text-zinc-100'
              }`}
            />
            {isSelected && (
              <VariablePipingDropdown
                currentElementId={element.id}
                size="xs"
                onSelectVariable={(token) => {
                  const current = element.title || '';
                  updateElement(element.id, { title: current ? `${current} ${token}` : token });
                }}
              />
            )}
            {element.isRequired && (
              <span className="text-red-500 font-bold text-sm shrink-0" title="Wajib Diisi">
                *
              </span>
            )}
          </div>

          {(showDescInput || element.description || isSelected) && (
            <div className="flex items-start gap-1">
              <textarea
                rows={1}
                value={element.description || ''}
                onFocus={onSelect}
                onChange={(e) => updateElement(element.id, { description: e.target.value })}
                placeholder="Ketik deskripsi / petunjuk pengisian..."
                className={`flex-1 text-xs px-2 py-1 -ml-1 rounded-md transition-all ${
                  isSelected
                    ? 'border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/40 text-zinc-600 dark:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-[#e86f32]'
                    : 'border border-transparent hover:border-zinc-200 text-zinc-500 dark:text-zinc-400 bg-transparent'
                }`}
              />
              {isSelected && !element.description && (
                <button
                  type="button"
                  onClick={() => setShowDescInput(false)}
                  className="p-1 text-zinc-400 hover:text-red-500"
                  title="Batalkan deskripsi"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {!showDescInput && !element.description && isSelected && (
            <button
              type="button"
              onClick={() => setShowDescInput(true)}
              className="text-[11px] text-zinc-400 hover:text-[#e86f32] dark:hover:text-[#e86f32] font-medium py-0.5 flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Tambah Deskripsi / Sub-judul
            </button>
          )}
        </div>

        {/* Question Body: Always interactive and directly editable on canvas */}
        <div className="mt-3.5" onClick={(e) => e.stopPropagation()}>
          <ElementCanvasEditor
            element={element}
            onUpdate={(partial) => updateElement(element.id, partial)}
          />
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CANVAS IN-PLACE INTERACTIVE EDITORS (ACTIVE WHEN SELECTED)
// ============================================================================

const ElementCanvasEditor: React.FC<{
  element: SurveyElement;
  onUpdate: (partial: Partial<SurveyElement>) => void;
}> = ({ element, onUpdate }) => {
  switch (element.type) {
    case 'radio':
    case 'checkbox':
    case 'dropdown':
    case 'tagbox':
    case 'ranking':
      return (
        <ChoiceCanvasEditor
          element={element as ChoiceQuestionElement | RankingQuestionElement | TagboxQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'boolean':
      return (
        <BooleanCanvasEditor
          element={element as BooleanQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'multipletext':
      return (
        <MultipleTextCanvasEditor
          element={element as MultipleTextQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'rating':
      return (
        <RatingCanvasEditor
          element={element as RatingQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'slider':
      return (
        <SliderCanvasEditor
          element={element as SliderQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'imagepicker':
      return (
        <ImagePickerCanvasEditor
          element={element as ImagePickerQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'matrix':
      return (
        <MatrixCanvasEditor
          element={element as MatrixQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'matrixdropdown':
      return (
        <MatrixDropdownCanvasEditor
          element={element as MatrixDropdownQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'matrixdynamic':
      return (
        <MatrixDynamicCanvasEditor
          element={element as MatrixDynamicQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'html':
      return (
        <HtmlCanvasEditor
          element={element as HtmlQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'image':
      return (
        <ImageCanvasEditor
          element={element as ImagePresentationElement}
          onUpdate={onUpdate}
        />
      );

    case 'expression':
      return (
        <ExpressionCanvasEditor
          element={element as ExpressionQuestionElement}
          onUpdate={onUpdate}
        />
      );

    case 'signaturepad':
      return (
        <div className="p-3 rounded-lg border border-dashed border-sky-300 dark:border-sky-800 bg-sky-50/30 dark:bg-sky-950/20 text-xs text-sky-800 dark:text-sky-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PenTool className="w-4 h-4 text-sky-500" />
            <span>Kanvas Tanda Tangan Aktif (DPI scaling otomatis)</span>
          </div>
          <span className="text-[10px] text-zinc-400">Atur warna tinta & ukuran di panel kanan</span>
        </div>
      );

    case 'file':
      return (
        <div className="p-3 rounded-lg border border-dashed border-cyan-300 dark:border-cyan-800 bg-cyan-50/30 dark:bg-cyan-950/20 text-xs text-cyan-800 dark:text-cyan-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-cyan-500" />
            <span>Area Unggah Berkas (PDF, Gambar, Dokumen)</span>
          </div>
          <span className="text-[10px] text-zinc-400">Atur batas MB & ekstensi di panel kanan</span>
        </div>
      );

    case 'panel':
      return (
        <div className="p-3 rounded-lg border border-[#f7d3c2] dark:border-[#e86f32]/30 bg-[#fcf4f2]/70 dark:bg-[#e86f32]/10 text-xs text-[#e86f32] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderArchive className="w-4 h-4 text-[#e86f32]" />
            <span>Wadah Grup Panel (Pertanyaan di dalamnya ditata serempak)</span>
          </div>
        </div>
      );

    case 'paneldynamic':
      return (
        <div className="p-3 rounded-lg border border-purple-200 dark:border-purple-900 bg-purple-50/30 dark:bg-purple-950/20 text-xs text-purple-800 dark:text-purple-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-500" />
            <span>Dynamic Panel (Responden dapat menambah / menghapus formulir entri)</span>
          </div>
        </div>
      );

    default:
      return (
        <input
          type="text"
          value={element.placeholder || ''}
          onChange={(e) => onUpdate({ placeholder: e.target.value })}
          placeholder="Placeholder / Petunjuk isian (misal: 'Ketik jawaban...')"
          className="w-full text-xs px-3 py-2 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
        />
      );
  }
};

// Sub-editor: Choices (Radio, Checkbox, Dropdown, Tagbox, Ranking)
const ChoiceCanvasEditor: React.FC<{
  element: ChoiceQuestionElement | RankingQuestionElement | TagboxQuestionElement;
  onUpdate: (partial: Partial<SurveyElement>) => void;
}> = ({ element, onUpdate }) => {
  const choices = element.choices || [];

  const handleUpdateChoice = (index: number, newLabel: string) => {
    const next = [...choices];
    next[index] = {
      ...next[index],
      label: newLabel,
      value: newLabel.toLowerCase().replace(/[^a-z0-9]/g, '_') || next[index].value,
    };
    onUpdate({ choices: next } as Partial<SurveyElement>);
  };

  const handleAddChoice = () => {
    const nextIdx = choices.length + 1;
    onUpdate({
      choices: [
        ...choices,
        {
          id: generateId('opt'),
          label: `Opsi ${nextIdx}`,
          value: `opsi_${nextIdx}`,
        },
      ],
    } as Partial<SurveyElement>);
  };

  const handleRemoveChoice = (index: number) => {
    if (choices.length <= 1) return;
    onUpdate({
      choices: choices.filter((_, i) => i !== index),
    } as Partial<SurveyElement>);
  };

  return (
    <div className="space-y-2">
      <div className="space-y-1.5">
        {choices.map((choice, idx) => (
          <div key={choice.id || choice.value || `opt-${idx}`} className="flex items-center gap-2 group/opt">
            <div className="w-4 flex items-center justify-center shrink-0">
              {element.type === 'radio' ? (
                <div className="w-3.5 h-3.5 rounded-full border-2 border-zinc-300 dark:border-zinc-600" />
              ) : element.type === 'checkbox' ? (
                <div className="w-3.5 h-3.5 rounded-xs border-2 border-zinc-300 dark:border-zinc-600" />
              ) : element.type === 'ranking' ? (
                <span className="text-[10px] font-mono text-zinc-400 font-bold">#{idx + 1}</span>
              ) : (
                <span className="text-[10px] text-zinc-400">{idx + 1}.</span>
              )}
            </div>

            <input
              type="text"
              value={choice.label}
              onChange={(e) => handleUpdateChoice(idx, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddChoice();
                }
              }}
              placeholder={`Pilihan ${idx + 1}`}
              className="flex-1 text-xs px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] focus:border-[#e86f32]"
            />

            {choice.visibleIf && (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 rounded font-mono shrink-0"
                title={`Tampil jika: ${choice.visibleIf}`}
              >
                <Eye className="w-3 h-3 text-[#e86f32]" />
                <span className="truncate max-w-[100px]">{choice.visibleIf}</span>
              </span>
            )}

            {choices.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveChoice(idx)}
                className="p-1 text-zinc-400 hover:text-red-500 transition-colors opacity-70 hover:opacity-100"
                title="Hapus opsi ini"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {element.choicesVisibleIf && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 rounded border border-amber-200 dark:border-amber-800/60">
          <Eye className="w-3.5 h-3.5 shrink-0 text-[#e86f32]" />
          <span className="truncate">
            Formula Pilihan: <code className="font-mono">{element.choicesVisibleIf}</code>
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleAddChoice}
        className="text-xs text-[#e86f32] hover:text-[#d35e23] font-medium flex items-center gap-1.5 py-1 px-2 rounded-md hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> Tambah Pilihan Jawaban
      </button>
    </div>
  );
};

// Sub-editor: Boolean
const BooleanCanvasEditor: React.FC<{
  element: BooleanQuestionElement;
  onUpdate: (partial: Partial<BooleanQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1">
        <label className="block text-[10px] text-zinc-400 mb-0.5">Label Benar / Ya</label>
        <input
          type="text"
          value={element.labelTrue || 'Ya'}
          onChange={(e) => onUpdate({ labelTrue: e.target.value })}
          className="w-full text-xs px-2.5 py-1.5 border rounded-md border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>
      <div className="flex-1">
        <label className="block text-[10px] text-zinc-400 mb-0.5">Label Salah / Tidak</label>
        <input
          type="text"
          value={element.labelFalse || 'Tidak'}
          onChange={(e) => onUpdate({ labelFalse: e.target.value })}
          className="w-full text-xs px-2.5 py-1.5 border rounded-md border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>
    </div>
  );
};

// Sub-editor: Multiple Text
const MultipleTextCanvasEditor: React.FC<{
  element: MultipleTextQuestionElement;
  onUpdate: (partial: Partial<MultipleTextQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const items = element.items || [];

  const handleUpdateItem = (index: number, title: string) => {
    const next = [...items];
    next[index] = { ...next[index], title };
    onUpdate({ items: next });
  };

  const handleAddItem = () => {
    const nextIdx = items.length + 1;
    onUpdate({
      items: [
        ...items,
        {
          id: generateId('item'),
          name: `field_${nextIdx}`,
          title: `Isian ${nextIdx}`,
          placeholder: '...',
          isRequired: false,
        },
      ],
    });
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    onUpdate({ items: items.filter((_, i) => i !== index) });
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {items.map((item, idx) => (
          <div
            key={item.id || item.name || `item-${idx}`}
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/40 flex items-center gap-2"
          >
            <input
              type="text"
              value={item.title}
              onChange={(e) => handleUpdateItem(idx, e.target.value)}
              placeholder="Judul kotak isian..."
              className="flex-1 text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 font-medium"
            />
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveItem(idx)}
                className="p-1 text-zinc-400 hover:text-red-500"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={handleAddItem}
        className="text-xs text-[#e86f32] hover:text-[#d35e23] font-medium flex items-center gap-1.5 py-1 px-2 rounded-md hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> Tambah Kotak Isian
      </button>
    </div>
  );
};

// Sub-editor: Rating Scale
const RatingCanvasEditor: React.FC<{
  element: RatingQuestionElement;
  onUpdate: (partial: Partial<RatingQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const config = element.ratingConfig;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="text-xs text-zinc-500 font-medium">Maksimal Bintang:</span>
        {[3, 5, 7, 10].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onUpdate({ ratingConfig: { ...config, maxRate: num } })}
            className={`px-2.5 py-1 text-xs rounded-md font-semibold border transition-all ${
              config.maxRate === num
                ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100'
            }`}
          >
            {num}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[10px] text-zinc-400 mb-0.5">Label Nilai Terendah</label>
          <input
            type="text"
            value={config.minRateDescription || ''}
            placeholder="misal: Sangat Buruk"
            onChange={(e) =>
              onUpdate({ ratingConfig: { ...config, minRateDescription: e.target.value } })
            }
            className="w-full text-xs px-2 py-1 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[10px] text-zinc-400 mb-0.5">Label Nilai Tertinggi</label>
          <input
            type="text"
            value={config.maxRateDescription || ''}
            placeholder="misal: Sangat Baik"
            onChange={(e) =>
              onUpdate({ ratingConfig: { ...config, maxRateDescription: e.target.value } })
            }
            className="w-full text-xs px-2 py-1 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>
    </div>
  );
};

// Sub-editor: Slider
const SliderCanvasEditor: React.FC<{
  element: SliderQuestionElement;
  onUpdate: (partial: Partial<SliderQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  return (
    <div className="grid grid-cols-3 gap-2">
      <div>
        <label className="block text-[10px] text-zinc-400 mb-0.5">Nilai Minimum</label>
        <input
          type="number"
          value={element.min}
          onChange={(e) => onUpdate({ min: Number(e.target.value) || 0 })}
          className="w-full text-xs px-2 py-1 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 font-mono"
        />
      </div>
      <div>
        <label className="block text-[10px] text-zinc-400 mb-0.5">Nilai Maksimum</label>
        <input
          type="number"
          value={element.max}
          onChange={(e) => onUpdate({ max: Number(e.target.value) || 100 })}
          className="w-full text-xs px-2 py-1 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 font-mono"
        />
      </div>
      <div>
        <label className="block text-[10px] text-zinc-400 mb-0.5">Langkah (Step)</label>
        <input
          type="number"
          value={element.step}
          onChange={(e) => onUpdate({ step: Number(e.target.value) || 1 })}
          className="w-full text-xs px-2 py-1 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 font-mono"
        />
      </div>
    </div>
  );
};

// Sub-editor: Image Picker
const ImagePickerCanvasEditor: React.FC<{
  element: ImagePickerQuestionElement;
  onUpdate: (partial: Partial<ImagePickerQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const choices = element.choices || [];

  const handleAddChoice = () => {
    const nextIdx = choices.length + 1;
    onUpdate({
      choices: [
        ...choices,
        {
          id: generateId('img'),
          value: `konsep_${nextIdx}`,
          text: `Konsep ${nextIdx}`,
          imageLink: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=400&q=80',
        },
      ],
    });
  };

  const handleUpdateChoice = (index: number, text: string, imageLink: string) => {
    const next = [...choices];
    next[index] = { ...next[index], text, imageLink };
    onUpdate({ choices: next });
  };

  const handleRemoveChoice = (index: number) => {
    if (choices.length <= 1) return;
    onUpdate({ choices: choices.filter((_, i) => i !== index) });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {choices.map((choice, idx) => (
          <div
            key={choice.id || choice.value || `img-${idx}`}
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-850 space-y-1.5"
          >
            <div className="h-20 bg-zinc-100 dark:bg-zinc-800 rounded overflow-hidden relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={choice.imageLink} alt={choice.text} className="w-full h-full object-cover" />
              {choice.visibleIf && (
                <span
                  className="absolute top-1 left-1 inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] bg-amber-500/90 text-white rounded font-mono shadow-xs"
                  title={`Tampil jika: ${choice.visibleIf}`}
                >
                  <Eye className="w-2.5 h-2.5" />
                  <span className="truncate max-w-[80px]">{choice.visibleIf}</span>
                </span>
              )}
            </div>
            <input
              type="text"
              value={choice.text}
              onChange={(e) => handleUpdateChoice(idx, e.target.value, choice.imageLink)}
              placeholder="Label opsi..."
              className="w-full text-[11px] px-1.5 py-1 border rounded border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 font-medium"
            />
            <input
              type="text"
              value={choice.imageLink}
              onChange={(e) => handleUpdateChoice(idx, choice.text, e.target.value)}
              placeholder="URL Gambar..."
              className="w-full text-[10px] px-1.5 py-0.5 border rounded border-zinc-200 dark:border-zinc-700 font-mono text-zinc-500"
            />
            {choices.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveChoice(idx)}
                className="text-[10px] text-red-500 hover:underline block text-right w-full"
              >
                Hapus
              </button>
            )}
          </div>
        ))}
      </div>

      {element.choicesVisibleIf && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 rounded border border-amber-200 dark:border-amber-800/60">
          <Eye className="w-3.5 h-3.5 shrink-0 text-[#e86f32]" />
          <span className="truncate">
            Formula Pilihan Gambar: <code className="font-mono">{element.choicesVisibleIf}</code>
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleAddChoice}
        className="text-xs text-[#e86f32] hover:text-[#d35e23] font-medium flex items-center gap-1.5 py-1 px-2 rounded-md hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> Tambah Pilihan Gambar
      </button>
    </div>
  );
};

// Sub-editor: Matrix (Single / Multi)
const MatrixCanvasEditor: React.FC<{
  element: MatrixQuestionElement;
  onUpdate: (partial: Partial<MatrixQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { rows, columns } = element;

  const handleAddColumn = () => {
    const nextIdx = columns.length + 1;
    onUpdate({
      columns: [
        ...columns,
        { id: generateId('col'), text: `Skala ${nextIdx}`, value: `${nextIdx}` },
      ],
    });
  };

  const handleUpdateColumn = (index: number, text: string) => {
    const next = [...columns];
    next[index] = { ...next[index], text };
    onUpdate({ columns: next });
  };

  const handleRemoveColumn = (index: number) => {
    if (columns.length <= 1) return;
    onUpdate({ columns: columns.filter((_, i) => i !== index) });
  };

  const handleAddRow = () => {
    const nextIdx = rows.length + 1;
    onUpdate({
      rows: [
        ...rows,
        { id: generateId('row'), text: `Kriteria ${nextIdx}`, value: `kriteria_${nextIdx}` },
      ],
    });
  };

  const handleUpdateRow = (index: number, text: string) => {
    const next = [...rows];
    next[index] = { ...next[index], text };
    onUpdate({ rows: next });
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) return;
    onUpdate({ rows: rows.filter((_, i) => i !== index) });
  };

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-850">
              <th className="py-2 px-3 text-zinc-500 font-medium">Kriteria / Aspek</th>
              {columns.map((col, cIdx) => (
                <th key={col.id || col.value || `col-${cIdx}`} className="py-2 px-2 text-center min-w-[100px]">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={col.text}
                      onChange={(e) => handleUpdateColumn(cIdx, e.target.value)}
                      className="w-full text-xs font-semibold px-1.5 py-0.5 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center"
                    />
                    {columns.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveColumn(cIdx)}
                        className="text-zinc-400 hover:text-red-500 p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {rows.map((row, rIdx) => (
              <tr key={row.id || row.value || `row-${rIdx}`}>
                <td className="py-2 px-3">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={row.text}
                      onChange={(e) => handleUpdateRow(rIdx, e.target.value)}
                      className="w-full text-xs font-medium px-2 py-1 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                    />
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(rIdx)}
                        className="text-zinc-400 hover:text-red-500 p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </td>
                {columns.map((col, cIdx) => (
                  <td key={col.id || col.value || `cell-${cIdx}`} className="py-2 px-2 text-center">
                    <span className="w-4 h-4 inline-block rounded-full border border-zinc-300 dark:border-zinc-600" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleAddRow}
          className="text-xs text-[#e86f32] hover:text-[#d35e23] font-medium flex items-center gap-1 py-1 px-2 rounded-md hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah Baris
        </button>
        <button
          type="button"
          onClick={handleAddColumn}
          className="text-xs text-[#e86f32] hover:text-[#d35e23] font-medium flex items-center gap-1 py-1 px-2 rounded-md hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah Kolom Skala
        </button>
      </div>
    </div>
  );
};

// Sub-editor: Matrix Dropdown
const MatrixDropdownCanvasEditor: React.FC<{
  element: MatrixDropdownQuestionElement;
  onUpdate: (partial: Partial<MatrixDropdownQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { rows, columns } = element;

  const handleAddColumn = () => {
    const nextIdx = columns.length + 1;
    onUpdate({
      columns: [
        ...columns,
        {
          id: generateId('col'),
          name: `kolom_${nextIdx}`,
          title: `Kolom ${nextIdx}`,
          cellType: 'dropdown',
          choices: [
            { id: generateId('opt'), label: 'Baik', value: 'baik' },
            { id: generateId('opt'), label: 'Cukup', value: 'cukup' },
          ],
        },
      ],
    });
  };

  const handleUpdateColumn = (index: number, title: string, cellType: MatrixCellType) => {
    const next = [...columns];
    next[index] = { ...next[index], title, cellType };
    onUpdate({ columns: next });
  };

  const handleRemoveColumn = (index: number) => {
    if (columns.length <= 1) return;
    onUpdate({ columns: columns.filter((_, i) => i !== index) });
  };

  const handleAddRow = () => {
    const nextIdx = rows.length + 1;
    onUpdate({
      rows: [
        ...rows,
        { id: generateId('row'), text: `Kriteria ${nextIdx}`, value: `kriteria_${nextIdx}` },
      ],
    });
  };

  const handleUpdateRow = (index: number, text: string) => {
    const next = [...rows];
    next[index] = { ...next[index], text };
    onUpdate({ rows: next });
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) return;
    onUpdate({ rows: rows.filter((_, i) => i !== index) });
  };

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-850">
              <th className="py-2 px-3 text-zinc-500 font-medium">Kriteria</th>
              {columns.map((col, cIdx) => (
                <th key={col.id || col.name || `col-${cIdx}`} className="py-2 px-2 min-w-[130px]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={col.title}
                        onChange={(e) => handleUpdateColumn(cIdx, e.target.value, col.cellType)}
                        className="w-full text-xs font-semibold px-1.5 py-0.5 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                      />
                      {columns.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveColumn(cIdx)}
                          className="text-zinc-400 hover:text-red-500 p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <select
                      value={col.cellType}
                      onChange={(e) =>
                        handleUpdateColumn(cIdx, col.title, e.target.value as MatrixCellType)
                      }
                      className="w-full text-[10px] px-1 py-0.5 border rounded border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800"
                    >
                      <option value="dropdown">Dropdown</option>
                      <option value="text">Teks Singkat</option>
                      <option value="number">Angka</option>
                      <option value="checkbox">Checkbox</option>
                      <option value="rating">Rating</option>
                    </select>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {rows.map((row, rIdx) => (
              <tr key={row.id || row.value || `row-${rIdx}`}>
                <td className="py-2 px-3">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={row.text}
                      onChange={(e) => handleUpdateRow(rIdx, e.target.value)}
                      className="w-full text-xs font-medium px-2 py-1 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                    />
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(rIdx)}
                        className="text-zinc-400 hover:text-red-500 p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </td>
                {columns.map((col, cIdx) => (
                  <td key={col.id || col.name || `cell-${cIdx}`} className="py-2 px-2">
                    <div className="px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] text-zinc-400 text-center font-mono">
                      {col.cellType}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleAddRow}
          className="text-xs text-[#e86f32] hover:text-[#d35e23] font-medium flex items-center gap-1 py-1 px-2 rounded-md hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah Baris
        </button>
        <button
          type="button"
          onClick={handleAddColumn}
          className="text-xs text-[#e86f32] hover:text-[#d35e23] font-medium flex items-center gap-1 py-1 px-2 rounded-md hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah Kolom
        </button>
      </div>
    </div>
  );
};

// Sub-editor: Matrix Dynamic
const MatrixDynamicCanvasEditor: React.FC<{
  element: MatrixDynamicQuestionElement;
  onUpdate: (partial: Partial<MatrixDynamicQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { columns } = element;

  const handleAddColumn = () => {
    const nextIdx = columns.length + 1;
    onUpdate({
      columns: [
        ...columns,
        {
          id: generateId('col'),
          name: `kolom_${nextIdx}`,
          title: `Kolom ${nextIdx}`,
          cellType: 'text',
        },
      ],
    });
  };

  const handleUpdateColumn = (index: number, title: string) => {
    const next = [...columns];
    next[index] = { ...next[index], title };
    onUpdate({ columns: next });
  };

  const handleRemoveColumn = (index: number) => {
    if (columns.length <= 1) return;
    onUpdate({ columns: columns.filter((_, i) => i !== index) });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {columns.map((col, idx) => (
          <div
            key={col.id || col.name || `col-${idx}`}
            className="p-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 flex items-center gap-1.5"
          >
            <input
              type="text"
              value={col.title}
              onChange={(e) => handleUpdateColumn(idx, e.target.value)}
              className="text-xs font-medium px-1.5 py-0.5 border rounded border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 w-28"
            />
            {columns.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveColumn(idx)}
                className="text-zinc-400 hover:text-red-500"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={handleAddColumn}
        className="text-xs text-[#e86f32] hover:text-[#d35e23] font-medium flex items-center gap-1 py-1 px-2 rounded-md hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10"
      >
        <Plus className="w-3.5 h-3.5" /> Tambah Kolom
      </button>
    </div>
  );
};

// Sub-editor: HTML
const HtmlCanvasEditor: React.FC<{
  element: HtmlQuestionElement;
  onUpdate: (partial: Partial<HtmlQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] text-zinc-400 font-medium">Kode Konten HTML</label>
      <textarea
        rows={4}
        value={element.htmlContent || ''}
        onChange={(e) => onUpdate({ htmlContent: e.target.value })}
        placeholder="<div><h3>Judul</h3><p>Teks...</p></div>"
        className="w-full text-xs font-mono px-3 py-2 border rounded-lg border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
      />
    </div>
  );
};

// Sub-editor: Image
const ImageCanvasEditor: React.FC<{
  element: ImagePresentationElement;
  onUpdate: (partial: Partial<ImagePresentationElement>) => void;
}> = ({ element, onUpdate }) => {
  return (
    <div className="space-y-2">
      <div>
        <label className="block text-[10px] text-zinc-400 mb-0.5">Tautan / URL Gambar</label>
        <input
          type="text"
          value={element.imageLink || ''}
          onChange={(e) => onUpdate({ imageLink: e.target.value })}
          placeholder="https://images.unsplash.com/..."
          className="w-full text-xs px-2.5 py-1.5 border rounded-md border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>
      {element.imageLink && (
        <div className="h-28 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={element.imageLink} alt={element.altText || ''} className="w-full h-full object-cover" />
        </div>
      )}
    </div>
  );
};

// Sub-editor: Expression
const ExpressionCanvasEditor: React.FC<{
  element: ExpressionQuestionElement;
  onUpdate: (partial: Partial<ExpressionQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] text-zinc-400 font-medium">Rumus Perhitungan Ekspresi</label>
      <input
        type="text"
        value={element.expression || ''}
        onChange={(e) => onUpdate({ expression: e.target.value })}
        placeholder="misal: {harga} * {jumlah}"
        className="w-full text-xs font-mono px-3 py-2 border rounded-lg border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
      />
    </div>
  );
};
