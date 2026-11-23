// modules/survey-builder/components/inspector/InspectorPanel.tsx
'use client';

import React, { useState } from 'react';
import {
  Trash2,
  Copy,
  Plus,
  X,
  Eye,
  SlidersHorizontal,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  useBuilderStore,
  generateId,
  createDefaultElement,
} from '@/modules/survey-builder/store/useBuilderStore';
import {
  SurveyElement,
  MaskType,
  TextQuestionElement,
  ChoiceOption,
  ChoiceQuestionElement,
  RatingQuestionElement,
  RegionQuestionElement,
  MatrixQuestionElement,
  MatrixDropdownQuestionElement,
  MatrixDynamicQuestionElement,
  MatrixDropdownColumn,
  MatrixCellType,
  FileQuestionElement,
  RankingQuestionElement,
  BooleanQuestionElement,
  MultipleTextQuestionElement,
  SliderQuestionElement,
  ImagePickerQuestionElement,
  ImagePickerChoice,
  RegionLevel,
  SignatureQuestionElement,
  ExpressionQuestionElement,
  HtmlQuestionElement,
  ImagePresentationElement,
  PanelElement,
  PanelDynamicElement,
} from '@/types/survey';
import { QuestionLogicPanel } from './VisualLogicBuilder';
import { PageLogicPanel } from './PageLogicPanel';
import { VariablePipingDropdown } from './VariablePipingDropdown';
import { formatCustomPattern } from '@/lib/survey/inputMasking';

const QUESTION_TYPE_LABELS: Record<string, string> = {
  text: 'Teks Singkat',
  textarea: 'Paragraf',
  number: 'Angka',
  multipletext: 'Teks Ganda',
  slider: 'Slider',
  radio: 'Pilihan Tunggal',
  checkbox: 'Kotak Centang',
  dropdown: 'Dropdown',
  tagbox: 'Tagbox',
  boolean: 'Ya / Tidak',
  rating: 'Rating',
  imagepicker: 'Pemilih Gambar',
  ranking: 'Peringkat',
  matrix: 'Matriks Tunggal',
  matrixdropdown: 'Matriks Ganda',
  matrixdynamic: 'Matriks Dinamis',
  panel: 'Panel Grup',
  paneldynamic: 'Panel Dinamis',
  file: 'Unggah Berkas',
  signaturepad: 'Tanda Tangan',
  expression: 'Hasil Rumus',
  html: 'Teks HTML',
  image: 'Gambar Statis',
  region_hierarchy: 'Pilih Wilayah',
};

export const InspectorPanel: React.FC = () => {
  const {
    survey,
    selectedElementId,
    activePageId,
    updateElement,
    removeElement,
    duplicateElement,
    setNavigationMode,
    updateSurveyMeta,
    updatePage,
    setActiveStudioTab,
    toggleInspector,
  } = useBuilderStore();

  const [globalTab, setGlobalTab] = useState<'page' | 'survey'>('page');

  // Find currently selected element across all pages
  let selectedElement: SurveyElement | null = null;
  for (const page of survey.pages) {
    const el = page.elements.find((e) => e.id === selectedElementId);
    if (el) {
      selectedElement = el;
      break;
    }
  }

  // Active page resolution
  const activePage =
    survey.pages.find((p) => p.id === activePageId) || survey.pages[0];

  // List of all elements for logic referencing
  const allElements = survey.pages.flatMap((p) => p.elements);
  const allOtherElements = allElements.filter((e) => e.id !== selectedElementId);

  if (!selectedElement) {
    return (
      <aside className="absolute md:relative inset-y-0 right-0 z-30 w-full sm:w-96 md:w-96 shrink-0 bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 flex flex-col h-full overflow-hidden shadow-2xl md:shadow-none transition-all duration-150">
        {/* Top Scope Switcher: Halaman Aktif vs Survei Global */}
        <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 shrink-0 bg-white dark:bg-zinc-900 flex items-center justify-between gap-2">
          <div className="grid grid-cols-2 h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5 flex-1">
            <button
              type="button"
              onClick={() => setGlobalTab('page')}
              className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
                globalTab === 'page'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <span className="truncate">Halaman Ini</span>
            </button>

            <button
              type="button"
              onClick={() => setGlobalTab('survey')}
              className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
                globalTab === 'survey'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <span className="truncate">Survei Global</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => toggleInspector(false)}
            title="Tutup Pengaturan (Esc)"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0 border border-zinc-200/80 dark:border-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4 max-w-full min-w-0">
          {globalTab === 'page' && activePage ? (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                Pengaturan Halaman
              </span>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Atur judul, petunjuk, serta logika percabangan untuk halaman ini.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Judul Halaman
              </label>
              <input
                type="text"
                value={activePage.title}
                onChange={(e) => updatePage(activePage.id, { title: e.target.value })}
                className="w-full text-xs px-3 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Deskripsi / Petunjuk Halaman
              </label>
              <textarea
                rows={2}
                value={activePage.description || ''}
                onChange={(e) => updatePage(activePage.id, { description: e.target.value })}
                placeholder="Petunjuk pengerjaan halaman ini..."
                className="w-full text-xs px-3 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
            </div>

            {/* Page Logic Panel (visibleIf & branchRules) */}
            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <PageLogicPanel
                page={activePage}
                allPages={survey.pages}
                allElements={allElements}
                onUpdatePage={(partial) => updatePage(activePage.id, partial)}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Pengaturan Survei Global
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 -mt-2">
              Pengaturan dasar yang berlaku untuk keseluruhan kuesioner.
            </p>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Judul Survei
              </label>
              <input
                type="text"
                value={survey.title}
                onChange={(e) => updateSurveyMeta(e.target.value, survey.description)}
                className="w-full text-xs px-3 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Deskripsi Pengantar
              </label>
              <textarea
                rows={3}
                value={survey.description || ''}
                onChange={(e) => updateSurveyMeta(survey.title, e.target.value)}
                className="w-full text-xs px-3 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
            </div>

            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Model Tampilan Responden
              </label>
              <div className="grid grid-cols-2 h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5 w-full">
                <button
                  type="button"
                  onClick={() => setNavigationMode('scroll')}
                  className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
                    survey.navigationMode === 'scroll'
                      ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                      : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
                  }`}
                >
                  <span className="truncate">Satu Halaman</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNavigationMode('wizard')}
                  className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
                    survey.navigationMode === 'wizard'
                      ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                      : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
                  }`}
                >
                  <span className="truncate">Multi Halaman</span>
                </button>
              </div>
            </div>

            {/* Quick Theme & Completed Page Card */}
            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Tema, Warna & Merek
              </label>
              <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-full border border-white/40 shadow-xs"
                      style={{ backgroundColor: survey.theme?.primaryColor || '#e86f32' }}
                    />
                    <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 capitalize">
                      {survey.theme?.themeName || 'orange'} ({survey.theme?.fontFamily || 'Inter'})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveStudioTab('theme')}
                  className="w-full h-8 px-3 rounded-lg bg-[#e86f32] hover:bg-[#d35e23] text-white text-xs font-semibold flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                >
                  <span>Kustomisasi Tema & Tampilan Lengkap</span>
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </aside>
    );
  }

  return (
    <aside className="absolute md:relative inset-y-0 right-0 z-30 w-full sm:w-96 md:w-96 shrink-0 bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 flex flex-col h-full overflow-hidden shadow-2xl md:shadow-none transition-all duration-150">
      {/* Header */}
      <div className="p-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-800/40">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#fcf4f2] dark:bg-[#e86f32]/20 text-[#e86f32]">
            {QUESTION_TYPE_LABELS[selectedElement.type] || selectedElement.type}
          </span>
          <span className="text-xs text-zinc-400 font-mono">#{selectedElement.name}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => duplicateElement(selectedElement.id)}
            title="Duplikasi Pertanyaan"
            className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => removeElement(selectedElement.id)}
            title="Hapus Pertanyaan"
            className="p-1.5 rounded hover:bg-red-50 text-zinc-500 hover:text-red-600 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <div className="w-[1px] h-4 bg-zinc-200 dark:bg-zinc-700 mx-0.5" />
          <button
            type="button"
            onClick={() => toggleInspector(false)}
            title="Tutup Pengaturan (Esc)"
            className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Settings Form Body */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4 max-w-full min-w-0">
        {/* Identifier / Key */}
        <div>
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
            Kunci Variabel (Nama Field)
          </label>
          <input
            type="text"
            value={selectedElement.name}
            onChange={(e) =>
              updateElement(selectedElement.id, {
                name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
              })
            }
            placeholder="misal: status_pekerjaan"
            className="w-full text-xs font-mono px-3 py-1.5 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
          />
          <p className="text-[10px] text-zinc-400 mt-1">
            Digunakan dalam string ekspresi: <code className="text-[#e86f32]">{`{${selectedElement.name}}`}</code>
          </p>
        </div>

        {/* Title */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Judul Pertanyaan
            </label>
            <VariablePipingDropdown
              currentElementId={selectedElement.id}
              onSelectVariable={(token) => {
                const current = selectedElement.title || '';
                updateElement(selectedElement.id, {
                  title: current ? `${current} ${token}` : token,
                });
              }}
            />
          </div>
          <textarea
            rows={2}
            value={selectedElement.title}
            onChange={(e) => updateElement(selectedElement.id, { title: e.target.value })}
            placeholder="Ketik teks pertanyaan..."
            className="w-full text-xs px-3 py-1.5 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
          />
        </div>

        {/* Required Toggle */}
        <div className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30">
          <div>
            <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Wajib Diisi
            </div>
            <div className="text-[10px] text-zinc-400">Responden wajib menjawab</div>
          </div>
          <input
            type="checkbox"
            checked={selectedElement.isRequired}
            onChange={(e) => updateElement(selectedElement.id, { isRequired: e.target.checked })}
            className="h-4 w-4 rounded text-[#e86f32] focus:ring-[#e86f32] accent-[#e86f32] cursor-pointer"
          />
        </div>

        {/* Layout & Multi-Column Settings */}
        <div className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30">
          <div>
            <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Mulai di Baris Baru
            </div>
            <div className="text-[10px] text-zinc-400">
              {selectedElement.startWithNewLine === false
                ? 'Sejajar berdampingan dengan pertanyaan sebelumnya (Multi-Kolom)'
                : 'Pertanyaan ini memulai baris baru tersendiri'}
            </div>
          </div>
          <input
            type="checkbox"
            checked={selectedElement.startWithNewLine !== false}
            onChange={(e) => updateElement(selectedElement.id, { startWithNewLine: e.target.checked })}
            className="h-4 w-4 rounded text-[#e86f32] focus:ring-[#e86f32] accent-[#e86f32] cursor-pointer"
          />
        </div>

        {/* Type-Specific: Text Question Input Masking */}
        {selectedElement.type === 'text' && (
          <TextMaskingEditor
            element={selectedElement as TextQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Choices (Radio / Checkbox / Dropdown / Tagbox) */}
        {(selectedElement.type === 'radio' ||
          selectedElement.type === 'checkbox' ||
          selectedElement.type === 'dropdown' ||
          selectedElement.type === 'tagbox') && (
          <ChoicesEditor
            element={selectedElement as ChoiceQuestionElement}
            onUpdate={(choices) => updateElement(selectedElement.id, { choices })}
            onUpdateQuestion={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Image Picker Config */}
        {selectedElement.type === 'imagepicker' && (
          <ImagePickerEditor
            element={selectedElement as ImagePickerQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Rating Config */}
        {selectedElement.type === 'rating' && (
          <RatingEditor
            element={selectedElement as RatingQuestionElement}
            onUpdate={(ratingConfig) => updateElement(selectedElement.id, { ratingConfig })}
          />
        )}

        {/* Type-Specific: Region Hierarchy Config */}
        {selectedElement.type === 'region_hierarchy' && (
          <RegionEditor
            element={selectedElement as RegionQuestionElement}
            onUpdate={(regionConfig) => updateElement(selectedElement.id, { regionConfig })}
          />
        )}

        {/* Type-Specific: Matrix Config */}
        {selectedElement.type === 'matrix' && (
          <MatrixEditor
            element={selectedElement as MatrixQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Matrix Dropdown Config */}
        {selectedElement.type === 'matrixdropdown' && (
          <MatrixDropdownEditor
            element={selectedElement as MatrixDropdownQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Matrix Dynamic Config */}
        {selectedElement.type === 'matrixdynamic' && (
          <MatrixDynamicEditor
            element={selectedElement as MatrixDynamicQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: File Upload Config */}
        {selectedElement.type === 'file' && (
          <FileEditor
            element={selectedElement as FileQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Ranking Config */}
        {selectedElement.type === 'ranking' && (
          <RankingEditor
            element={selectedElement as RankingQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Boolean Config */}
        {selectedElement.type === 'boolean' && (
          <BooleanEditor
            element={selectedElement as BooleanQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Multiple Textboxes Config */}
        {selectedElement.type === 'multipletext' && (
          <MultipleTextEditor
            element={selectedElement as MultipleTextQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Slider Config */}
        {selectedElement.type === 'slider' && (
          <SliderEditor
            element={selectedElement as SliderQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Signature Config */}
        {selectedElement.type === 'signaturepad' && (
          <SignatureEditor
            element={selectedElement as SignatureQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Expression Config */}
        {selectedElement.type === 'expression' && (
          <ExpressionEditor
            element={selectedElement as ExpressionQuestionElement}
            availableElements={allOtherElements}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: HTML Content Config */}
        {selectedElement.type === 'html' && (
          <HtmlEditor
            element={selectedElement as HtmlQuestionElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Static Image Presentation Config */}
        {selectedElement.type === 'image' && (
          <ImagePresentationEditor
            element={selectedElement as ImagePresentationElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Panel Group Config */}
        {selectedElement.type === 'panel' && (
          <PanelEditor
            element={selectedElement as PanelElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Type-Specific: Dynamic Panel Config */}
        {selectedElement.type === 'paneldynamic' && (
          <PanelDynamicEditor
            element={selectedElement as PanelDynamicElement}
            onUpdate={(partial) => updateElement(selectedElement.id, partial)}
          />
        )}

        {/* Advanced Question Logic: visibleIf, enableIf, requiredIf */}
        <QuestionLogicPanel
          element={selectedElement}
          availableElements={allOtherElements}
          onUpdate={(partial) => updateElement(selectedElement.id, partial)}
        />
      </div>
    </aside>
  );
};

// Sub-component: Choices Editor
const ChoicesEditor: React.FC<{
  element: ChoiceQuestionElement;
  onUpdate: (choices: ChoiceQuestionElement['choices']) => void;
  onUpdateQuestion?: (partial: Partial<ChoiceQuestionElement>) => void;
}> = ({ element, onUpdate, onUpdateQuestion }) => {
  const choices = element.choices || [];
  const [expandedOptionId, setExpandedOptionId] = useState<string | null>(null);
  const [showFormulaSettings, setShowFormulaSettings] = useState<boolean>(
    Boolean(element.choicesVisibleIf || element.choicesEnableIf)
  );

  const handleAddOption = () => {
    const nextIdx = choices.length + 1;
    onUpdate([
      ...choices,
      {
        id: generateId('opt'),
        label: `Opsi ${nextIdx}`,
        value: `opsi_${nextIdx}`,
      },
    ]);
  };

  const handleUpdateOption = (index: number, label: string) => {
    const updated = [...choices];
    updated[index] = {
      ...updated[index],
      label,
      value: label.toLowerCase().replace(/[^a-z0-9]/g, '_') || updated[index].value,
    };
    onUpdate(updated);
  };

  const handleUpdateOptionField = (index: number, partial: Partial<ChoiceOption>) => {
    const updated = [...choices];
    updated[index] = {
      ...updated[index],
      ...partial,
    };
    onUpdate(updated);
  };

  const handleRemoveOption = (index: number) => {
    if (choices.length <= 1) return;
    onUpdate(choices.filter((_, i) => i !== index));
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
      <div className="flex items-center justify-between mb-2">
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          Pilihan Jawaban ({choices.length})
        </label>
        <button
          type="button"
          onClick={handleAddOption}
          className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah
        </button>
      </div>

      <div className="space-y-2">
        {choices.map((choice, idx) => {
          const hasLogic = Boolean(choice.visibleIf || choice.enableIf);
          const isExpanded = expandedOptionId === choice.id;

          return (
            <div key={choice.id || choice.value || `opt-${idx}`} className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-zinc-400 w-4 text-right">{idx + 1}.</span>
                <input
                  type="text"
                  value={choice.label}
                  onChange={(e) => handleUpdateOption(idx, e.target.value)}
                  className="flex-1 text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
                <button
                  type="button"
                  onClick={() => setExpandedOptionId(isExpanded ? null : choice.id)}
                  className={`p-1 rounded transition-colors ${
                    hasLogic
                      ? 'text-[#e86f32] bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60'
                      : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                  title={
                    hasLogic
                      ? 'Opsi memiliki logika kondisional (Klik untuk edit)'
                      : 'Atur logika kondisional untuk opsi ini'
                  }
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>
                {choices.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(idx)}
                    className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {isExpanded && (
                <div className="ml-5 p-2 bg-zinc-50 dark:bg-zinc-800/70 rounded-md border border-zinc-200 dark:border-zinc-700/80 space-y-2 text-xs">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                        <Eye className="w-3 h-3 text-[#e86f32]" />
                        Tampilkan Opsi Jika (<code className="text-[10px] text-[#e86f32]">visibleIf</code>):
                      </label>
                      <VariablePipingDropdown
                        onSelectVariable={(token) => {
                          const current = choice.visibleIf || '';
                          handleUpdateOptionField(idx, { visibleIf: (current ? current + ' ' : '') + token });
                        }}
                        size="xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={choice.visibleIf || ''}
                      onChange={(e) => handleUpdateOptionField(idx, { visibleIf: e.target.value || undefined })}
                      placeholder="{umur} >= 18"
                      className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                        <SlidersHorizontal className="w-3 h-3 text-blue-500" />
                        Aktifkan Opsi Jika (<code className="text-[10px] text-blue-500">enableIf</code>):
                      </label>
                      <VariablePipingDropdown
                        onSelectVariable={(token) => {
                          const current = choice.enableIf || '';
                          handleUpdateOptionField(idx, { enableIf: (current ? current + ' ' : '') + token });
                        }}
                        size="xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={choice.enableIf || ''}
                      onChange={(e) => handleUpdateOptionField(idx, { enableIf: e.target.value || undefined })}
                      placeholder="{status} = 'aktif'"
                      className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {onUpdateQuestion && (
        <div className="mt-3 pt-2.5 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setShowFormulaSettings(!showFormulaSettings)}
            className="flex items-center justify-between w-full text-left text-xs font-medium px-2 py-1.5 rounded-lg text-zinc-700 dark:text-zinc-300 hover:text-[#e86f32] hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#e86f32]" />
              Formula Dinamis Semua Opsi
            </span>
            {showFormulaSettings ? (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
            )}
          </button>

          {showFormulaSettings && (
            <div className="mt-2 p-2 bg-zinc-50 dark:bg-zinc-800/60 rounded-md border border-zinc-200 dark:border-zinc-700/80 space-y-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                    <Eye className="w-3 h-3 text-[#e86f32]" />
                    Formula Visibilitas (<code className="text-[10px] text-[#e86f32]">choicesVisibleIf</code>):
                  </label>
                  <VariablePipingDropdown
                    onSelectVariable={(token) => {
                      const current = element.choicesVisibleIf || '';
                      onUpdateQuestion({ choicesVisibleIf: (current ? current + ' ' : '') + token });
                    }}
                    size="xs"
                  />
                </div>
                <input
                  type="text"
                  value={element.choicesVisibleIf || ''}
                  onChange={(e) => onUpdateQuestion({ choicesVisibleIf: e.target.value || undefined })}
                  placeholder="{item} != 'opsi_3' and {kategori} = 'VIP'"
                  className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
                <p className="text-[10px] text-zinc-400 mt-1">
                  Gunakan <code className="text-[#e86f32]">{'{item}'}</code> untuk merujuk pada nilai masing-masing opsi.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                    <SlidersHorizontal className="w-3 h-3 text-blue-500" />
                    Formula Opsi Aktif (<code className="text-[10px] text-blue-500">choicesEnableIf</code>):
                  </label>
                  <VariablePipingDropdown
                    onSelectVariable={(token) => {
                      const current = element.choicesEnableIf || '';
                      onUpdateQuestion({ choicesEnableIf: (current ? current + ' ' : '') + token });
                    }}
                    size="xs"
                  />
                </div>
                <input
                  type="text"
                  value={element.choicesEnableIf || ''}
                  onChange={(e) => onUpdateQuestion({ choicesEnableIf: e.target.value || undefined })}
                  placeholder="{item} != 'opsi_terkunci'"
                  className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Sub-component: Rating Editor
const RatingEditor: React.FC<{
  element: RatingQuestionElement;
  onUpdate: (config: RatingQuestionElement['ratingConfig']) => void;
}> = ({ element, onUpdate }) => {
  const config = element.ratingConfig;

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
        Konfigurasi Skala Rating
      </label>

      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Maksimum Nilai Bintang</label>
        <div className="relative">
          <select
            value={config.maxRate}
            onChange={(e) => onUpdate({ ...config, maxRate: Number(e.target.value) })}
            className="w-full text-xs pl-3 pr-9 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] cursor-pointer appearance-none shadow-2xs"
          >
            <option value={3}>3 Bintang</option>
            <option value={5}>5 Bintang (Standar)</option>
            <option value={7}>7 Bintang</option>
            <option value={10}>10 Poin (Skala 1-10)</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Label Terendah</label>
          <input
            type="text"
            value={config.minRateDescription || ''}
            onChange={(e) => onUpdate({ ...config, minRateDescription: e.target.value })}
            placeholder="Sangat Buruk"
            className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Label Tertinggi</label>
          <input
            type="text"
            value={config.maxRateDescription || ''}
            onChange={(e) => onUpdate({ ...config, maxRateDescription: e.target.value })}
            placeholder="Sangat Puas"
            className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>
    </div>
  );
};

// Sub-component: Region Hierarchy Editor
const RegionEditor: React.FC<{
  element: RegionQuestionElement;
  onUpdate: (config: RegionQuestionElement['regionConfig']) => void;
}> = ({ element, onUpdate }) => {
  const config = element.regionConfig;
  const allLevels: { key: RegionLevel; label: string }[] = [
    { key: 'province', label: 'Provinsi' },
    { key: 'regency', label: 'Kota / Kabupaten' },
    { key: 'district', label: 'Kecamatan' },
    { key: 'village', label: 'Kelurahan / Desa' },
  ];

  const toggleLevel = (level: RegionLevel) => {
    let nextLevels = [...config.levels];
    if (nextLevels.includes(level)) {
      if (nextLevels.length > 1) {
        nextLevels = nextLevels.filter((l) => l !== level);
      }
    } else {
      nextLevels.push(level);
    }
    onUpdate({ ...config, levels: nextLevels });
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          Tingkat Kedalaman Wilayah
        </label>
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-semibold">
          Indonesia
        </span>
      </div>

      <div className="space-y-1.5 bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
        {allLevels.map((lvl) => (
          <label key={lvl.key} className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={config.levels.includes(lvl.key)}
              onChange={() => toggleLevel(lvl.key)}
              className="rounded text-rose-600 focus:ring-rose-500 h-3.5 w-3.5"
            />
            <span>{lvl.label}</span>
          </label>
        ))}
      </div>

      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Format Penyimpanan Jawaban</label>
        <div className="relative">
          <select
            value={config.saveFormat}
            onChange={(e) => onUpdate({ ...config, saveFormat: e.target.value as 'id_only' | 'composite' })}
            className="w-full text-xs pl-3 pr-9 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] cursor-pointer appearance-none shadow-2xs"
          >
            <option value="composite">Lengkap (ID & Nama Wilayah)</option>
            <option value="id_only">Kode ID Kemendagri Saja</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>
    </div>
  );
};

// Sub-component: Matrix Editor
const MatrixEditor: React.FC<{
  element: MatrixQuestionElement;
  onUpdate: (partial: Partial<MatrixQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { rows, columns, matrixType, isAllRowsRequired } = element;

  const handleAddColumn = () => {
    const nextIdx = columns.length + 1;
    onUpdate({
      columns: [
        ...columns,
        {
          id: generateId('col'),
          text: `Skala ${nextIdx}`,
          value: `${nextIdx}`,
        },
      ],
    });
  };

  const handleUpdateColumn = (index: number, text: string) => {
    const updated = [...columns];
    updated[index] = {
      ...updated[index],
      text,
      value: text.toLowerCase().replace(/[^a-z0-9]/g, '_') || updated[index].value,
    };
    onUpdate({ columns: updated });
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
        {
          id: generateId('row'),
          text: `Kriteria ${nextIdx}`,
          value: `kriteria_${nextIdx}`,
        },
      ],
    });
  };

  const handleUpdateRow = (index: number, text: string) => {
    const updated = [...rows];
    updated[index] = {
      ...updated[index],
      text,
      value: text.toLowerCase().replace(/[^a-z0-9]/g, '_') || updated[index].value,
    };
    onUpdate({ rows: updated });
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) return;
    onUpdate({ rows: rows.filter((_, i) => i !== index) });
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
      <div>
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1.5">
          Tipe Pemilihan Matriks
        </label>
        <div className="grid grid-cols-2 h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5 w-full">
          <button
            type="button"
            onClick={() => onUpdate({ matrixType: 'single' })}
            className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
              matrixType === 'single'
                ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
            }`}
          >
            <span className="truncate">Pilihan Tunggal</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ matrixType: 'multiple' })}
            className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
              matrixType === 'multiple'
                ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
            }`}
          >
            <span className="truncate">Pilihan Ganda</span>
          </button>
        </div>
      </div>

      {/* Columns (Skala Penilaian) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Kolom / Skala ({columns.length})
          </label>
          <button
            type="button"
            onClick={handleAddColumn}
            className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah
          </button>
        </div>
        <div className="space-y-1.5">
          {columns.map((col, idx) => (
            <div key={col.id || col.value || `col-${idx}`} className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-400 w-4 text-right">{idx + 1}.</span>
              <input
                type="text"
                value={col.text}
                onChange={(e) => handleUpdateColumn(idx, e.target.value)}
                className="flex-1 text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
              {columns.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveColumn(idx)}
                  className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Rows (Kriteria / Aspek) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Baris / Kriteria ({rows.length})
          </label>
          <button
            type="button"
            onClick={handleAddRow}
            className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah
          </button>
        </div>
        <div className="space-y-1.5">
          {rows.map((row, idx) => (
            <div key={row.id || row.value || `row-${idx}`} className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-400 w-4 text-right">{idx + 1}.</span>
              <input
                type="text"
                value={row.text}
                onChange={(e) => handleUpdateRow(idx, e.target.value)}
                className="flex-1 text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
              {rows.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveRow(idx)}
                  className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Row requirement */}
      <div className="flex items-center justify-between p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30">
        <div>
          <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
            Wajibkan Semua Baris
          </div>
          <div className="text-[10px] text-zinc-400">Setiap baris wajib memiliki jawaban</div>
        </div>
        <input
          type="checkbox"
          checked={isAllRowsRequired ?? true}
          onChange={(e) => onUpdate({ isAllRowsRequired: e.target.checked })}
          className="h-4 w-4 rounded text-[#e86f32] focus:ring-[#e86f32] accent-[#e86f32] cursor-pointer"
        />
      </div>
    </div>
  );
};

// Sub-component: Matrix Dropdown Editor
const MatrixDropdownEditor: React.FC<{
  element: MatrixDropdownQuestionElement;
  onUpdate: (partial: Partial<MatrixDropdownQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { rows, columns } = element;

  const handleAddRow = () => {
    const nextIdx = rows.length + 1;
    onUpdate({
      rows: [
        ...rows,
        {
          id: generateId('row'),
          text: `Baris ${nextIdx}`,
          value: `baris_${nextIdx}`,
        },
      ],
    });
  };

  const handleUpdateRow = (index: number, text: string) => {
    const updated = [...rows];
    updated[index] = {
      ...updated[index],
      text,
      value: text.toLowerCase().replace(/[^a-z0-9]/g, '_') || updated[index].value,
    };
    onUpdate({ rows: updated });
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) return;
    onUpdate({ rows: rows.filter((_, i) => i !== index) });
  };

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
          placeholder: '-- Pilih Opsi --',
          choices: [
            { id: generateId('opt'), label: 'Sangat Baik', value: 'sangat_baik' },
            { id: generateId('opt'), label: 'Cukup', value: 'cukup' },
            { id: generateId('opt'), label: 'Kurang', value: 'kurang' },
          ],
        },
      ],
    });
  };

  const handleUpdateColumn = (index: number, partial: Partial<MatrixDropdownColumn>) => {
    const updated = [...columns];
    updated[index] = { ...updated[index], ...partial };
    onUpdate({ columns: updated });
  };

  const handleRemoveColumn = (index: number) => {
    if (columns.length <= 1) return;
    onUpdate({ columns: columns.filter((_, i) => i !== index) });
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
      {/* Kolom Editor */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Daftar Kolom ({columns.length})
          </label>
          <button
            type="button"
            onClick={handleAddColumn}
            className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kolom
          </button>
        </div>

        <div className="space-y-2">
          {columns.map((col, idx) => (
            <div
              key={col.id || col.name || `col-${idx}`}
              className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 space-y-2"
            >
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-zinc-400">#{idx + 1}</span>
                <input
                  type="text"
                  value={col.title}
                  placeholder="Judul Kolom"
                  onChange={(e) => {
                    const title = e.target.value;
                    const name = title.toLowerCase().replace(/[^a-z0-9]/g, '_') || col.name;
                    handleUpdateColumn(idx, { title, name });
                  }}
                  className="flex-1 text-xs px-2 py-1 font-medium border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
                {columns.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveColumn(idx)}
                    className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-500 mb-0.5">Tipe Input Sel</label>
                  <div className="relative">
                    <select
                      value={col.cellType}
                      onChange={(e) =>
                        handleUpdateColumn(idx, {
                          cellType: e.target.value as MatrixCellType,
                          choices:
                            e.target.value === 'dropdown' && (!col.choices || col.choices.length === 0)
                              ? [
                                  { id: generateId('opt'), label: 'Opsi 1', value: 'opsi_1' },
                                  { id: generateId('opt'), label: 'Opsi 2', value: 'opsi_2' },
                                ]
                              : col.choices,
                        })
                      }
                      className="w-full text-xs pl-2.5 pr-8 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 appearance-none cursor-pointer"
                    >
                      <option value="dropdown">Dropdown</option>
                      <option value="text">Teks Singkat</option>
                      <option value="number">Angka</option>
                      <option value="checkbox">Checkbox (Ya/Tidak)</option>
                      <option value="rating">Rating (1-5)</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-500 mb-0.5">Placeholder</label>
                  <input
                    type="text"
                    value={col.placeholder || ''}
                    placeholder="Contoh..."
                    onChange={(e) => handleUpdateColumn(idx, { placeholder: e.target.value })}
                    className="w-full text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                  />
                </div>
              </div>

              {/* Choices manager if dropdown */}
              {col.cellType === 'dropdown' && (
                <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-700/60 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-zinc-600 dark:text-zinc-400">
                      Opsi Dropdown
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = col.choices || [];
                        handleUpdateColumn(idx, {
                          choices: [
                            ...next,
                            {
                              id: generateId('opt'),
                              label: `Opsi ${next.length + 1}`,
                              value: `opsi_${next.length + 1}`,
                            },
                          ],
                        });
                      }}
                      className="text-[10px] text-[#e86f32] hover:text-[#d35e23] font-medium"
                    >
                      + Opsi
                    </button>
                  </div>
                  <div className="space-y-1">
                    {(col.choices || []).map((ch, cIdx) => (
                      <div key={ch.id} className="flex items-center gap-1">
                        <input
                          type="text"
                          value={ch.label}
                          onChange={(e) => {
                            const updatedChoices = [...(col.choices || [])];
                            updatedChoices[cIdx] = {
                              ...ch,
                              label: e.target.value,
                              value: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '_') || ch.value,
                            };
                            handleUpdateColumn(idx, { choices: updatedChoices });
                          }}
                          className="flex-1 text-[11px] px-2 py-0.5 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-850"
                        />
                        {(col.choices || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              handleUpdateColumn(idx, {
                                choices: (col.choices || []).filter((_, i) => i !== cIdx),
                              });
                            }}
                            className="text-zinc-400 hover:text-red-500 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Baris / Kriteria */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Daftar Baris ({rows.length})
          </label>
          <button
            type="button"
            onClick={handleAddRow}
            className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Baris
          </button>
        </div>

        <div className="space-y-1.5">
          {rows.map((row, idx) => (
            <div key={row.id || row.value || `row-${idx}`} className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-400 w-4 text-right">{idx + 1}.</span>
              <input
                type="text"
                value={row.text}
                onChange={(e) => handleUpdateRow(idx, e.target.value)}
                className="flex-1 text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
              {rows.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveRow(idx)}
                  className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Sub-component: Matrix Dynamic Editor
const MatrixDynamicEditor: React.FC<{
  element: MatrixDynamicQuestionElement;
  onUpdate: (partial: Partial<MatrixDynamicQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const {
    columns,
    minRowCount = 1,
    maxRowCount = 10,
    addRowText = '+ Tambah Baris Baru',
  } = element;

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
          placeholder: 'Ketik nilai...',
        },
      ],
    });
  };

  const handleUpdateColumn = (index: number, partial: Partial<MatrixDropdownColumn>) => {
    const updated = [...columns];
    updated[index] = { ...updated[index], ...partial };
    onUpdate({ columns: updated });
  };

  const handleRemoveColumn = (index: number) => {
    if (columns.length <= 1) return;
    onUpdate({ columns: columns.filter((_, i) => i !== index) });
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
      {/* Pengaturan Batasan Baris */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Min Baris</label>
          <input
            type="number"
            min={0}
            max={20}
            value={minRowCount}
            onChange={(e) => onUpdate({ minRowCount: Number(e.target.value) || 0 })}
            className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Maks Baris</label>
          <input
            type="number"
            min={1}
            max={50}
            value={maxRowCount}
            onChange={(e) => onUpdate({ maxRowCount: Number(e.target.value) || 10 })}
            className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Label Tombol Tambah Baris</label>
        <input
          type="text"
          value={addRowText}
          onChange={(e) => onUpdate({ addRowText: e.target.value })}
          className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>

      {/* Kolom Editor */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Daftar Kolom ({columns.length})
          </label>
          <button
            type="button"
            onClick={handleAddColumn}
            className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kolom
          </button>
        </div>

        <div className="space-y-2">
          {columns.map((col, idx) => (
            <div
              key={col.id || col.name || `col-${idx}`}
              className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 space-y-2"
            >
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-zinc-400">#{idx + 1}</span>
                <input
                  type="text"
                  value={col.title}
                  placeholder="Judul Kolom"
                  onChange={(e) => {
                    const title = e.target.value;
                    const name = title.toLowerCase().replace(/[^a-z0-9]/g, '_') || col.name;
                    handleUpdateColumn(idx, { title, name });
                  }}
                  className="flex-1 text-xs px-2 py-1 font-medium border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
                {columns.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveColumn(idx)}
                    className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-500 mb-0.5">Tipe Input Sel</label>
                  <div className="relative">
                    <select
                      value={col.cellType}
                      onChange={(e) =>
                        handleUpdateColumn(idx, {
                          cellType: e.target.value as MatrixCellType,
                          choices:
                            e.target.value === 'dropdown' && (!col.choices || col.choices.length === 0)
                              ? [
                                  { id: generateId('opt'), label: 'Opsi 1', value: 'opsi_1' },
                                  { id: generateId('opt'), label: 'Opsi 2', value: 'opsi_2' },
                                ]
                              : col.choices,
                        })
                      }
                      className="w-full text-xs pl-2.5 pr-8 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 appearance-none cursor-pointer"
                    >
                      <option value="text">Teks Singkat</option>
                      <option value="number">Angka</option>
                      <option value="dropdown">Dropdown</option>
                      <option value="checkbox">Checkbox (Ya/Tidak)</option>
                      <option value="rating">Rating (1-5)</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-500 mb-0.5">Placeholder</label>
                  <input
                    type="text"
                    value={col.placeholder || ''}
                    placeholder="Contoh..."
                    onChange={(e) => handleUpdateColumn(idx, { placeholder: e.target.value })}
                    className="w-full text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                  />
                </div>
              </div>

              {/* Choices manager if dropdown */}
              {col.cellType === 'dropdown' && (
                <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-700/60 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-zinc-600 dark:text-zinc-400">
                      Opsi Dropdown
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = col.choices || [];
                        handleUpdateColumn(idx, {
                          choices: [
                            ...next,
                            {
                              id: generateId('opt'),
                              label: `Opsi ${next.length + 1}`,
                              value: `opsi_${next.length + 1}`,
                            },
                          ],
                        });
                      }}
                      className="text-[10px] text-[#e86f32] hover:text-[#d35e23] font-medium"
                    >
                      + Opsi
                    </button>
                  </div>
                  <div className="space-y-1">
                    {(col.choices || []).map((ch, cIdx) => (
                      <div key={ch.id} className="flex items-center gap-1">
                        <input
                          type="text"
                          value={ch.label}
                          onChange={(e) => {
                            const updatedChoices = [...(col.choices || [])];
                            updatedChoices[cIdx] = {
                              ...ch,
                              label: e.target.value,
                              value: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '_') || ch.value,
                            };
                            handleUpdateColumn(idx, { choices: updatedChoices });
                          }}
                          className="flex-1 text-[11px] px-2 py-0.5 border rounded border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-850"
                        />
                        {(col.choices || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              handleUpdateColumn(idx, {
                                choices: (col.choices || []).filter((_, i) => i !== cIdx),
                              });
                            }}
                            className="text-zinc-400 hover:text-red-500 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Sub-component: File Upload Editor
const FileEditor: React.FC<{
  element: FileQuestionElement;
  onUpdate: (partial: Partial<FileQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { maxFileSizeMB, maxFiles, allowedExtensions } = element;

  const extensionGroups = [
    { label: 'PDF (.pdf)', ext: ['.pdf'] },
    { label: 'Gambar (.jpg, .jpeg, .png, .webp)', ext: ['.jpg', '.jpeg', '.png', '.webp'] },
    { label: 'Dokumen Word (.docx, .doc)', ext: ['.docx', '.doc'] },
    { label: 'Spreadsheet Excel (.xlsx, .xls)', ext: ['.xlsx', '.xls'] },
    { label: 'Arsip Zip / RAR (.zip, .rar)', ext: ['.zip', '.rar'] },
  ];

  const toggleGroup = (exts: string[]) => {
    const allIncluded = exts.every((e) => allowedExtensions.includes(e));
    let nextExts: string[];
    if (allIncluded) {
      nextExts = allowedExtensions.filter((e) => !exts.includes(e));
    } else {
      nextExts = Array.from(new Set([...allowedExtensions, ...exts]));
    }
    onUpdate({ allowedExtensions: nextExts });
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
        Konfigurasi Unggah Berkas
      </label>

      {/* Max size */}
      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Maksimum Ukuran per Berkas</label>
        <div className="relative">
          <select
            value={maxFileSizeMB}
            onChange={(e) => onUpdate({ maxFileSizeMB: Number(e.target.value) })}
            className="w-full text-xs pl-3 pr-9 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] appearance-none cursor-pointer shadow-2xs"
          >
            <option value={2}>2 MB</option>
            <option value={5}>5 MB</option>
            <option value={10}>10 MB (Standar)</option>
            <option value={25}>25 MB</option>
            <option value={50}>50 MB</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Max count */}
      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Jumlah Maksimal Berkas</label>
        <div className="relative">
          <select
            value={maxFiles}
            onChange={(e) => onUpdate({ maxFiles: Number(e.target.value) })}
            className="w-full text-xs pl-3 pr-9 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] appearance-none cursor-pointer shadow-2xs"
          >
            <option value={1}>1 Berkas Saja (Tunggal)</option>
            <option value={2}>Hingga 2 Berkas</option>
            <option value={3}>Hingga 3 Berkas</option>
            <option value={5}>Hingga 5 Berkas</option>
            <option value={10}>Hingga 10 Berkas</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Allowed file formats */}
      <div>
        <label className="block text-[11px] text-zinc-500 mb-1.5">Format yang Diperbolehkan</label>
        <div className="space-y-1.5 bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
          {extensionGroups.map((group, idx) => {
            const isChecked = group.ext.some((e) => allowedExtensions.includes(e));

            return (
              <label key={idx} className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleGroup(group.ext)}
                  className="rounded text-[#e86f32] focus:ring-[#e86f32] accent-[#e86f32] h-3.5 w-3.5"
                />
                <span>{group.label}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Sub-component: Ranking Question Editor
const RankingEditor: React.FC<{
  element: RankingQuestionElement;
  onUpdate: (partial: Partial<RankingQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { choices, randomizeChoices } = element;
  const [expandedOptionId, setExpandedOptionId] = useState<string | null>(null);
  const [showFormulaSettings, setShowFormulaSettings] = useState<boolean>(
    Boolean(element.choicesVisibleIf || element.choicesEnableIf)
  );

  const handleAddChoice = () => {
    const nextIdx = choices.length + 1;
    onUpdate({
      choices: [
        ...choices,
        {
          id: generateId('opt'),
          label: `Pilihan Item ${nextIdx}`,
          value: `item_${nextIdx}`,
        },
      ],
    });
  };

  const handleUpdateChoice = (index: number, label: string) => {
    const updated = [...choices];
    updated[index] = {
      ...updated[index],
      label,
      value: label.toLowerCase().replace(/[^a-z0-9]/g, '_') || updated[index].value,
    };
    onUpdate({ choices: updated });
  };

  const handleUpdateChoiceField = (index: number, partial: Partial<ChoiceOption>) => {
    const updated = [...choices];
    updated[index] = {
      ...updated[index],
      ...partial,
    };
    onUpdate({ choices: updated });
  };

  const handleRemoveChoice = (index: number) => {
    if (choices.length <= 2) return;
    onUpdate({ choices: choices.filter((_, i) => i !== index) });
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          Daftar Item untuk Diurutkan ({choices.length})
        </label>
        <button
          type="button"
          onClick={handleAddChoice}
          className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah
        </button>
      </div>

      <div className="space-y-2">
        {choices.map((choice, idx) => {
          const hasLogic = Boolean(choice.visibleIf || choice.enableIf);
          const isExpanded = expandedOptionId === choice.id;

          return (
            <div key={choice.id || choice.value || `opt-${idx}`} className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-zinc-400 w-4 text-right">#{idx + 1}</span>
                <input
                  type="text"
                  value={choice.label}
                  onChange={(e) => handleUpdateChoice(idx, e.target.value)}
                  className="flex-1 text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
                <button
                  type="button"
                  onClick={() => setExpandedOptionId(isExpanded ? null : choice.id)}
                  className={`p-1 rounded transition-colors ${
                    hasLogic
                      ? 'text-[#e86f32] bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60'
                      : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                  title={
                    hasLogic
                      ? 'Item memiliki logika kondisional (Klik untuk edit)'
                      : 'Atur logika kondisional untuk item ini'
                  }
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>
                {choices.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveChoice(idx)}
                    className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {isExpanded && (
                <div className="ml-5 p-2 bg-zinc-50 dark:bg-zinc-800/70 rounded-md border border-zinc-200 dark:border-zinc-700/80 space-y-2 text-xs">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                        <Eye className="w-3 h-3 text-[#e86f32]" />
                        Tampilkan Item Jika (<code className="text-[10px] text-[#e86f32]">visibleIf</code>):
                      </label>
                      <VariablePipingDropdown
                        onSelectVariable={(token) => {
                          const current = choice.visibleIf || '';
                          handleUpdateChoiceField(idx, { visibleIf: (current ? current + ' ' : '') + token });
                        }}
                        size="xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={choice.visibleIf || ''}
                      onChange={(e) => handleUpdateChoiceField(idx, { visibleIf: e.target.value || undefined })}
                      placeholder="{status} = 'lengkap'"
                      className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                        <SlidersHorizontal className="w-3 h-3 text-blue-500" />
                        Aktifkan Item Jika (<code className="text-[10px] text-blue-500">enableIf</code>):
                      </label>
                      <VariablePipingDropdown
                        onSelectVariable={(token) => {
                          const current = choice.enableIf || '';
                          handleUpdateChoiceField(idx, { enableIf: (current ? current + ' ' : '') + token });
                        }}
                        size="xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={choice.enableIf || ''}
                      onChange={(e) => handleUpdateChoiceField(idx, { enableIf: e.target.value || undefined })}
                      placeholder="{tipe} = 'prioritas'"
                      className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setShowFormulaSettings(!showFormulaSettings)}
          className="flex items-center justify-between w-full text-left text-xs font-medium px-2 py-1.5 rounded-lg text-zinc-700 dark:text-zinc-300 hover:text-[#e86f32] hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#e86f32]" />
            Formula Dinamis Semua Item
          </span>
          {showFormulaSettings ? (
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
          )}
        </button>

        {showFormulaSettings && (
          <div className="mt-2 p-2 bg-zinc-50 dark:bg-zinc-800/60 rounded-md border border-zinc-200 dark:border-zinc-700/80 space-y-2.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                  <Eye className="w-3 h-3 text-[#e86f32]" />
                  Formula Visibilitas (<code className="text-[10px] text-[#e86f32]">choicesVisibleIf</code>):
                </label>
                <VariablePipingDropdown
                  onSelectVariable={(token) => {
                    const current = element.choicesVisibleIf || '';
                    onUpdate({ choicesVisibleIf: (current ? current + ' ' : '') + token });
                  }}
                  size="xs"
                />
              </div>
              <input
                type="text"
                value={element.choicesVisibleIf || ''}
                onChange={(e) => onUpdate({ choicesVisibleIf: e.target.value || undefined })}
                placeholder="{item} != 'item_3'"
                className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
              <p className="text-[10px] text-zinc-400 mt-1">
                Gunakan <code className="text-[#e86f32]">{'{item}'}</code> untuk merujuk pada nilai masing-masing item ranking.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3 text-blue-500" />
                  Formula Item Aktif (<code className="text-[10px] text-blue-500">choicesEnableIf</code>):
                </label>
                <VariablePipingDropdown
                  onSelectVariable={(token) => {
                    const current = element.choicesEnableIf || '';
                    onUpdate({ choicesEnableIf: (current ? current + ' ' : '') + token });
                  }}
                  size="xs"
                />
              </div>
              <input
                type="text"
                value={element.choicesEnableIf || ''}
                onChange={(e) => onUpdate({ choicesEnableIf: e.target.value || undefined })}
                placeholder="{item} != 'item_terkunci'"
                className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Randomize order toggle */}
      <div className="flex items-center justify-between p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30">
        <div>
          <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
            Acak Posisi Awal
          </div>
          <div className="text-[10px] text-zinc-400">Hindari bias urutan bawaan pembuat survei</div>
        </div>
        <input
          type="checkbox"
          checked={randomizeChoices ?? false}
          onChange={(e) => onUpdate({ randomizeChoices: e.target.checked })}
          className="h-4 w-4 rounded text-[#e86f32] focus:ring-[#e86f32] accent-[#e86f32] cursor-pointer"
        />
      </div>
    </div>
  );
};

// Sub-component: Boolean Editor
const BooleanEditor: React.FC<{
  element: BooleanQuestionElement;
  onUpdate: (partial: Partial<BooleanQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { labelTrue = 'Ya', labelFalse = 'Tidak', renderAs = 'switch' } = element;

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
        Konfigurasi Sakelar Ya/Tidak
      </label>

      {/* Render Style */}
      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Gaya Tampilan Visual</label>
        <div className="grid grid-cols-2 h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5 w-full">
          <button
            type="button"
            onClick={() => onUpdate({ renderAs: 'switch' })}
            className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
              renderAs === 'switch'
                ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
            }`}
          >
            <span className="truncate">Sakelar Geser</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ renderAs: 'buttons' })}
            className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
              renderAs === 'buttons'
                ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
            }`}
          >
            <span className="truncate">Dua Tombol</span>
          </button>
        </div>
      </div>

      {/* Label True */}
      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Teks Nilai Benar (True)</label>
        <input
          type="text"
          value={labelTrue}
          onChange={(e) => onUpdate({ labelTrue: e.target.value })}
          placeholder="Ya / Setuju"
          className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>

      {/* Label False */}
      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Teks Nilai Salah (False)</label>
        <input
          type="text"
          value={labelFalse}
          onChange={(e) => onUpdate({ labelFalse: e.target.value })}
          placeholder="Tidak / Menolak"
          className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>
    </div>
  );
};

// Sub-component: Multiple Textboxes Editor
const MultipleTextEditor: React.FC<{
  element: MultipleTextQuestionElement;
  onUpdate: (partial: Partial<MultipleTextQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { items, colCount = 2 } = element;

  const handleAddItem = () => {
    const nextIdx = items.length + 1;
    onUpdate({
      items: [
        ...items,
        {
          id: generateId('item'),
          name: `field_${nextIdx}`,
          title: `Isian ${nextIdx}`,
          placeholder: '',
          inputType: 'text',
          isRequired: false,
        },
      ],
    });
  };

  const handleUpdateItem = (index: number, partial: Partial<MultipleTextQuestionElement['items'][0]>) => {
    const updated = [...items];
    updated[index] = { ...updated[index], ...partial };
    onUpdate({ items: updated });
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    onUpdate({ items: items.filter((_, i) => i !== index) });
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
      {/* Layout Columns */}
      <div>
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
          Tata Letak Kolom
        </label>
        <div className="grid grid-cols-3 h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5 w-full">
          {[1, 2, 3].map((cols) => (
            <button
              key={cols}
              type="button"
              onClick={() => onUpdate({ colCount: cols as 1 | 2 | 3 })}
              className={`h-full px-2 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
                colCount === cols
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <span className="truncate">{cols} Kolom</span>
            </button>
          ))}
        </div>
      </div>

      {/* Items List */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Daftar Kotak Isian ({items.length})
          </label>
          <button
            type="button"
            onClick={handleAddItem}
            className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Isian
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={item.id || item.name || `item-${idx}`}
              className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                  #{idx + 1}
                </span>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div>
                <label className="block text-[10px] text-zinc-500 mb-0.5">Label Isian</label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => handleUpdateItem(idx, { title: e.target.value })}
                  placeholder="Nama Lengkap"
                  className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-500 mb-0.5">Kunci Variabel</label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) =>
                      handleUpdateItem(idx, {
                        name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
                      })
                    }
                    placeholder="nama_field"
                    className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-500 mb-0.5">Tipe Input</label>
                  <div className="relative">
                    <select
                      value={item.inputType || 'text'}
                      onChange={(e) =>
                        handleUpdateItem(idx, {
                          inputType: e.target.value as
                            | 'text'
                            | 'email'
                            | 'number'
                            | 'tel'
                            | 'date',
                        })
                      }
                      className="w-full text-xs pl-2.5 pr-8 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 appearance-none cursor-pointer"
                    >
                      <option value="text">Teks</option>
                      <option value="email">Email</option>
                      <option value="number">Angka</option>
                      <option value="tel">Telepon</option>
                      <option value="date">Tanggal</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Sub-component: Slider Editor
const SliderEditor: React.FC<{
  element: SliderQuestionElement;
  onUpdate: (partial: Partial<SliderQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { min, max, step, prefix = '', suffix = '', minLabel = '', maxLabel = '' } = element;

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
        Konfigurasi Penggeser (Slider)
      </label>

      {/* Min, Max, Step */}
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Nilai Min</label>
          <input
            type="number"
            value={min}
            onChange={(e) => onUpdate({ min: Number(e.target.value) })}
            className="w-full text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Nilai Max</label>
          <input
            type="number"
            value={max}
            onChange={(e) => onUpdate({ max: Number(e.target.value) })}
            className="w-full text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Kelipatan (Step)</label>
          <input
            type="number"
            value={step}
            onChange={(e) => onUpdate({ step: Math.max(1, Number(e.target.value)) })}
            className="w-full text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>

      {/* Prefix & Suffix */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Awalan (Prefix)</label>
          <input
            type="text"
            value={prefix}
            onChange={(e) => onUpdate({ prefix: e.target.value })}
            placeholder="Rp "
            className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Akhiran (Suffix)</label>
          <input
            type="text"
            value={suffix}
            onChange={(e) => onUpdate({ suffix: e.target.value })}
            placeholder="% / kg / org"
            className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>

      {/* Endpoint Labels */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Label Ujung Kiri</label>
          <input
            type="text"
            value={minLabel}
            onChange={(e) => onUpdate({ minLabel: e.target.value })}
            placeholder="Minimum"
            className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Label Ujung Kanan</label>
          <input
            type="text"
            value={maxLabel}
            onChange={(e) => onUpdate({ maxLabel: e.target.value })}
            placeholder="Maksimum"
            className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>
    </div>
  );
};

// Sub-component: Image Picker Editor
const ImagePickerEditor: React.FC<{
  element: ImagePickerQuestionElement;
  onUpdate: (partial: Partial<ImagePickerQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { choices, multiSelect = false, colCount = 3 } = element;
  const [expandedOptionId, setExpandedOptionId] = useState<string | null>(null);
  const [showFormulaSettings, setShowFormulaSettings] = useState<boolean>(
    Boolean(element.choicesVisibleIf || element.choicesEnableIf)
  );

  const handleAddChoice = () => {
    const nextIdx = choices.length + 1;
    onUpdate({
      choices: [
        ...choices,
        {
          id: generateId('img'),
          value: `gambar_${nextIdx}`,
          text: `Pilihan Gambar ${nextIdx}`,
          imageLink: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=400&q=80',
        },
      ],
    });
  };

  const handleUpdateChoice = (index: number, partial: Partial<ImagePickerChoice>) => {
    const updated = [...choices];
    updated[index] = { ...updated[index], ...partial };
    onUpdate({ choices: updated });
  };

  const handleRemoveChoice = (index: number) => {
    if (choices.length <= 1) return;
    onUpdate({ choices: choices.filter((_, i) => i !== index) });
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
      {/* Selection Mode & Columns */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Mode Pilihan</label>
          <div className="relative">
            <select
              value={multiSelect ? 'multi' : 'single'}
              onChange={(e) => onUpdate({ multiSelect: e.target.value === 'multi' })}
              className="w-full text-xs pl-2.5 pr-8 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 appearance-none cursor-pointer"
            >
              <option value="single">Satu Gambar Saja</option>
              <option value="multi">Banyak Gambar (Multi)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Jumlah Kolom</label>
          <div className="relative">
            <select
              value={colCount}
              onChange={(e) => onUpdate({ colCount: Number(e.target.value) as 2 | 3 | 4 })}
              className="w-full text-xs pl-2.5 pr-8 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 appearance-none cursor-pointer"
            >
              <option value={2}>2 Kolom</option>
              <option value={3}>3 Kolom</option>
              <option value={4}>4 Kolom</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Choices List */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Daftar Gambar Pilihan ({choices.length})
          </label>
          <button
            type="button"
            onClick={handleAddChoice}
            className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Gambar
          </button>
        </div>

        <div className="space-y-3">
          {choices.map((choice, idx) => {
            const hasLogic = Boolean(choice.visibleIf || choice.enableIf);
            const isExpanded = expandedOptionId === choice.id;

            return (
              <div
                key={choice.id}
                className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                    Gambar #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setExpandedOptionId(isExpanded ? null : choice.id)}
                      className={`p-1 rounded text-xs transition-colors flex items-center gap-1 ${
                        hasLogic
                          ? 'text-[#e86f32] bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60 font-medium'
                          : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
                      }`}
                      title={
                        hasLogic
                          ? 'Gambar memiliki logika kondisional (Klik untuk edit)'
                          : 'Atur logika kondisional gambar ini'
                      }
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span className="text-[10px]">Logika</span>
                    </button>
                    {choices.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveChoice(idx)}
                        className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-500 mb-0.5">Teks Keterangan / Label</label>
                  <input
                    type="text"
                    value={choice.text}
                    onChange={(e) => handleUpdateChoice(idx, { text: e.target.value })}
                    placeholder="Label gambar..."
                    className="w-full text-xs px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-500 mb-0.5">Tautan URL Gambar</label>
                  <input
                    type="text"
                    value={choice.imageLink}
                    onChange={(e) => handleUpdateChoice(idx, { imageLink: e.target.value })}
                    placeholder="https://..."
                    className="w-full text-xs font-mono px-2.5 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                  />
                </div>

                {isExpanded && (
                  <div className="p-2 bg-white dark:bg-zinc-900 rounded-md border border-zinc-200 dark:border-zinc-700 space-y-2 text-xs">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                          <Eye className="w-3 h-3 text-[#e86f32]" />
                          Tampilkan Gambar Jika (<code className="text-[10px] text-[#e86f32]">visibleIf</code>):
                        </label>
                        <VariablePipingDropdown
                          onSelectVariable={(token) => {
                            const current = choice.visibleIf || '';
                            handleUpdateChoice(idx, { visibleIf: (current ? current + ' ' : '') + token });
                          }}
                          size="xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={choice.visibleIf || ''}
                        onChange={(e) => handleUpdateChoice(idx, { visibleIf: e.target.value || undefined })}
                        placeholder="{kategori} = 'elektronik'"
                        className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                          <SlidersHorizontal className="w-3 h-3 text-blue-500" />
                          Aktifkan Gambar Jika (<code className="text-[10px] text-blue-500">enableIf</code>):
                        </label>
                        <VariablePipingDropdown
                          onSelectVariable={(token) => {
                            const current = choice.enableIf || '';
                            handleUpdateChoice(idx, { enableIf: (current ? current + ' ' : '') + token });
                          }}
                          size="xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={choice.enableIf || ''}
                        onChange={(e) => handleUpdateChoice(idx, { enableIf: e.target.value || undefined })}
                        placeholder="{stok} > 0"
                        className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3 pt-2.5 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setShowFormulaSettings(!showFormulaSettings)}
            className="flex items-center justify-between w-full text-left text-xs font-medium px-2 py-1.5 rounded-lg text-zinc-700 dark:text-zinc-300 hover:text-[#e86f32] hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#e86f32]" />
              Formula Dinamis Semua Gambar
            </span>
            {showFormulaSettings ? (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
            )}
          </button>

          {showFormulaSettings && (
            <div className="mt-2 p-2 bg-zinc-50 dark:bg-zinc-800/60 rounded-md border border-zinc-200 dark:border-zinc-700/80 space-y-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                    <Eye className="w-3 h-3 text-[#e86f32]" />
                    Formula Visibilitas (<code className="text-[10px] text-[#e86f32]">choicesVisibleIf</code>):
                  </label>
                  <VariablePipingDropdown
                    onSelectVariable={(token) => {
                      const current = element.choicesVisibleIf || '';
                      onUpdate({ choicesVisibleIf: (current ? current + ' ' : '') + token });
                    }}
                    size="xs"
                  />
                </div>
                <input
                  type="text"
                  value={element.choicesVisibleIf || ''}
                  onChange={(e) => onUpdate({ choicesVisibleIf: e.target.value || undefined })}
                  placeholder="{item} != 'gambar_habis'"
                  className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
                <p className="text-[10px] text-zinc-400 mt-1">
                  Gunakan <code className="text-[#e86f32]">{'{item}'}</code> untuk merujuk pada nilai masing-masing gambar.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                    <SlidersHorizontal className="w-3 h-3 text-blue-500" />
                    Formula Gambar Aktif (<code className="text-[10px] text-blue-500">choicesEnableIf</code>):
                  </label>
                  <VariablePipingDropdown
                    onSelectVariable={(token) => {
                      const current = element.choicesEnableIf || '';
                      onUpdate({ choicesEnableIf: (current ? current + ' ' : '') + token });
                    }}
                    size="xs"
                  />
                </div>
                <input
                  type="text"
                  value={element.choicesEnableIf || ''}
                  onChange={(e) => onUpdate({ choicesEnableIf: e.target.value || undefined })}
                  placeholder="{item} != 'gambar_terkunci'"
                  className="w-full text-xs font-mono px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};



// Sub-component: Signature Editor
const SignatureEditor: React.FC<{
  element: SignatureQuestionElement;
  onUpdate: (partial: Partial<SignatureQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { penColor = '#0f172a', canvasHeight = 160, clearButtonText = 'Bersihkan Tanda Tangan' } = element;

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
        Konfigurasi Kanvas Tanda Tangan
      </label>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Tinggi Kanvas (px)</label>
          <input
            type="number"
            min={100}
            max={400}
            value={canvasHeight}
            onChange={(e) => onUpdate({ canvasHeight: Number(e.target.value) || 160 })}
            className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Warna Tinta Pena</label>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={penColor}
              onChange={(e) => onUpdate({ penColor: e.target.value })}
              className="w-7 h-7 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer p-0.5 bg-white dark:bg-zinc-800"
            />
            <input
              type="text"
              value={penColor}
              onChange={(e) => onUpdate({ penColor: e.target.value })}
              className="flex-1 text-xs px-2 py-1 font-mono border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Teks Tombol Bersihkan</label>
        <input
          type="text"
          value={clearButtonText}
          onChange={(e) => onUpdate({ clearButtonText: e.target.value })}
          className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>
    </div>
  );
};

// Sub-component: Expression Editor
const ExpressionEditor: React.FC<{
  element: ExpressionQuestionElement;
  availableElements: SurveyElement[];
  onUpdate: (partial: Partial<ExpressionQuestionElement>) => void;
}> = ({ element, availableElements, onUpdate }) => {
  const {
    expression,
    displayStyle = 'text',
    currencyPrefix = 'Rp ',
    decimalPlaces = 0,
  } = element;

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
        Konfigurasi Rumus Ekspresi
      </label>

      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Rumus Perhitungan</label>
        <input
          type="text"
          value={expression}
          placeholder="contoh: {harga} * {jumlah}"
          onChange={(e) => onUpdate({ expression: e.target.value })}
          className="w-full text-xs font-mono px-3 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
        />
        <p className="text-[10px] text-zinc-400 mt-1">
          Gunakan tanda kurung kurawal nama pertanyaan seperti {'{nama_pertanyaan}'}.
        </p>
      </div>

      {/* Available elements reference chips */}
      {availableElements.length > 0 && (
        <div>
          <span className="text-[10px] text-zinc-500 block mb-1">Sisipkan Variabel Cepat:</span>
          <div className="flex flex-wrap gap-1">
            {availableElements.slice(0, 8).map((el) => (
              <button
                key={el.id}
                type="button"
                onClick={() => onUpdate({ expression: `${expression || ''}{${el.name}}` })}
                className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-100 hover:bg-[#fcf4f2] dark:bg-zinc-800 dark:hover:bg-[#e86f32]/20 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 transition-colors"
              >
                {`{${el.name}}`}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Gaya Tampilan</label>
          <div className="relative">
            <select
              value={displayStyle}
              onChange={(e) =>
                onUpdate({
                  displayStyle: e.target.value as 'text' | 'badge' | 'currency' | 'percent',
                })
              }
              className="w-full text-xs pl-2.5 pr-8 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 appearance-none cursor-pointer"
            >
              <option value="text">Teks Standar</option>
              <option value="badge">Lencana Sorot (Badge)</option>
              <option value="currency">Format Mata Uang</option>
              <option value="percent">Persentase (%)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Jumlah Desimal</label>
          <input
            type="number"
            min={0}
            max={4}
            value={decimalPlaces}
            onChange={(e) => onUpdate({ decimalPlaces: Number(e.target.value) || 0 })}
            className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>

      {displayStyle === 'currency' && (
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Awalan Mata Uang</label>
          <input
            type="text"
            value={currencyPrefix}
            onChange={(e) => onUpdate({ currencyPrefix: e.target.value })}
            className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      )}
    </div>
  );
};

// Sub-component: HTML Content Editor
const HtmlEditor: React.FC<{
  element: HtmlQuestionElement;
  onUpdate: (partial: Partial<HtmlQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const { htmlContent = '' } = element;

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
          Konten Teks Berformat / HTML
        </label>
        <VariablePipingDropdown
          currentElementId={element.id}
          onSelectVariable={(token) => {
            onUpdate({ htmlContent: htmlContent ? `${htmlContent} ${token}` : token });
          }}
        />
      </div>

      <div>
        <textarea
          rows={6}
          value={htmlContent}
          onChange={(e) => onUpdate({ htmlContent: e.target.value })}
          placeholder="<h3>Judul Informasi</h3><p>Tulis teks instruksi di sini...</p>"
          className="w-full text-xs font-mono px-3 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
        />
        <p className="text-[10px] text-zinc-400 mt-1">
          Dapat menyertakan tag HTML seperti &lt;b&gt;, &lt;h3&gt;, &lt;p&gt;, &lt;ul&gt;, atau style inline dan variabel dinamis <code className="text-[#e86f32]">{`{nama}`}</code>.
        </p>
      </div>
    </div>
  );
};

// Sub-component: Image Presentation Editor
const ImagePresentationEditor: React.FC<{
  element: ImagePresentationElement;
  onUpdate: (partial: Partial<ImagePresentationElement>) => void;
}> = ({ element, onUpdate }) => {
  const {
    imageLink = '',
    altText = '',
    imageFit = 'cover',
    imageHeight = '220px',
  } = element;

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
        Pengaturan Gambar Statis
      </label>

      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">URL / Tautan Gambar</label>
        <input
          type="text"
          value={imageLink}
          onChange={(e) => onUpdate({ imageLink: e.target.value })}
          placeholder="https://example.com/banner.jpg"
          className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>

      <div>
        <label className="block text-[11px] text-zinc-500 mb-1">Teks Pengganti (Alt Text)</label>
        <input
          type="text"
          value={altText}
          onChange={(e) => onUpdate({ altText: e.target.value })}
          placeholder="Ilustrasi deskripsi gambar"
          className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Peregangan Gambar (Fit)</label>
          <div className="relative">
            <select
              value={imageFit}
              onChange={(e) =>
                onUpdate({ imageFit: e.target.value as 'cover' | 'contain' | 'fill' })
              }
              className="w-full text-xs pl-2.5 pr-8 py-1.5 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] cursor-pointer appearance-none shadow-2xs"
            >
              <option value="cover">Cover (Memenuhi Area)</option>
              <option value="contain">Contain (Proporsional Utuh)</option>
              <option value="fill">Fill (Rentangkan Penuh)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Tinggi Tampilan</label>
          <div className="relative">
            <select
              value={imageHeight}
              onChange={(e) => onUpdate({ imageHeight: e.target.value })}
              className="w-full text-xs pl-2.5 pr-8 py-1.5 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] cursor-pointer appearance-none shadow-2xs"
            >
              <option value="160px">Kecil (160px)</option>
              <option value="220px">Sedang (220px)</option>
              <option value="320px">Besar (320px)</option>
              <option value="auto">Ukuran Asli (Auto)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  );
};

// Sub-component: Panel Editor
const PanelEditor: React.FC<{
  element: PanelElement;
  onUpdate: (partial: Partial<PanelElement>) => void;
}> = ({ element, onUpdate }) => {
  const { allowCollapse = true, isCollapsed = false, elements = [] } = element;

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
        Konfigurasi Wadah Panel
      </label>

      <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 text-xs text-zinc-600 dark:text-zinc-400">
        Jumlah pertanyaan di dalam panel:{' '}
        <span className="font-bold text-zinc-900 dark:text-zinc-100">{elements.length}</span>
      </div>

      <div className="flex items-center justify-between p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30">
        <div>
          <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
            Izinkan Dilipat (Collapsible)
          </div>
          <div className="text-[10px] text-zinc-400">Responden dapat melipat atau membuka panel</div>
        </div>
        <input
          type="checkbox"
          checked={allowCollapse}
          onChange={(e) => onUpdate({ allowCollapse: e.target.checked })}
          className="h-4 w-4 rounded text-[#e86f32] focus:ring-[#e86f32] accent-[#e86f32] cursor-pointer"
        />
      </div>

      {allowCollapse && (
        <div className="flex items-center justify-between p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30">
          <div>
            <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
              Tertutup Saat Awal Dimuat
            </div>
            <div className="text-[10px] text-zinc-400">Kondisi default panel saat halaman dibuka</div>
          </div>
          <input
            type="checkbox"
            checked={isCollapsed}
            onChange={(e) => onUpdate({ isCollapsed: e.target.checked })}
            className="h-4 w-4 rounded text-[#e86f32] focus:ring-[#e86f32] accent-[#e86f32] cursor-pointer"
          />
        </div>
      )}
    </div>
  );
};

// Sub-component: Dynamic Panel Editor
const PanelDynamicEditor: React.FC<{
  element: PanelDynamicElement;
  onUpdate: (partial: Partial<PanelDynamicElement>) => void;
}> = ({ element, onUpdate }) => {
  const {
    minPanelCount = 1,
    maxPanelCount = 5,
    panelAddText = '+ Tambah Entri Riwayat',
    panelRemoveText = 'Hapus Entri Ini',
    templateElements = [],
  } = element;

  const handleAddTemplateQuestion = () => {
    const nextIdx = templateElements.length + 1;
    const newEl = createDefaultElement('text', nextIdx);
    newEl.title = `Kolom Entri ${nextIdx}`;
    newEl.name = `entri_${nextIdx}`;
    onUpdate({ templateElements: [...templateElements, newEl] });
  };

  const handleRemoveTemplateQuestion = (index: number) => {
    if (templateElements.length <= 1) return;
    onUpdate({ templateElements: templateElements.filter((_, i) => i !== index) });
  };

  return (
    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Min Entri Panel</label>
          <input
            type="number"
            min={1}
            max={10}
            value={minPanelCount}
            onChange={(e) => onUpdate({ minPanelCount: Number(e.target.value) || 1 })}
            className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Maks Entri Panel</label>
          <input
            type="number"
            min={1}
            max={20}
            value={maxPanelCount}
            onChange={(e) => onUpdate({ maxPanelCount: Number(e.target.value) || 5 })}
            className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Teks Tombol Tambah</label>
          <input
            type="text"
            value={panelAddText}
            onChange={(e) => onUpdate({ panelAddText: e.target.value })}
            className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-500 mb-1">Teks Tombol Hapus</label>
          <input
            type="text"
            value={panelRemoveText}
            onChange={(e) => onUpdate({ panelRemoveText: e.target.value })}
            className="w-full text-xs px-2.5 py-1.5 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>

      {/* Template elements */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Pertanyaan Templat ({templateElements.length})
          </label>
          <button
            type="button"
            onClick={handleAddTemplateQuestion}
            className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kolom
          </button>
        </div>

        <div className="space-y-1.5">
          {templateElements.map((tpl, idx) => (
            <div key={tpl.id || tpl.name || `tpl-${idx}`} className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-400 w-4 text-right">{idx + 1}.</span>
              <input
                type="text"
                value={tpl.title}
                onChange={(e) => {
                  const updated = [...templateElements];
                  updated[idx] = { ...tpl, title: e.target.value };
                  onUpdate({ templateElements: updated });
                }}
                className="flex-1 text-xs px-2 py-1 border rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              />
              {templateElements.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveTemplateQuestion(idx)}
                  className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Sub-component: Text Question Input Masking Editor
const TextMaskingEditor: React.FC<{
  element: TextQuestionElement;
  onUpdate: (partial: Partial<TextQuestionElement>) => void;
}> = ({ element, onUpdate }) => {
  const currentMask = element.maskType || 'none';
  const [testInput, setTestInput] = useState('');

  const PRESET_PATTERNS = [
    { label: 'Plat Nomor', pattern: 'AA-9999-AA' },
    { label: 'NPWP', pattern: '99.999.999.9-999.999' },
    { label: 'Kode Pos', pattern: '99999' },
    { label: 'No. Kartu', pattern: '9999-9999-9999' },
    { label: 'Waktu (HH:mm)', pattern: '99:99' },
    { label: 'Serial', pattern: 'AAA-9999' },
  ];

  const testedOutput = formatCustomPattern(testInput, element.maskPattern || '');

  return (
    <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 space-y-3">
      <div>
        <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
          Format Isian Otomatis (Input Masking)
        </div>
        <div className="text-[10px] text-zinc-400">
          Membantu responden mengisi format data secara benar & otomatis
        </div>
      </div>

      {/* Mask Type Selector */}
      <div>
        <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
          Tipe Format
        </label>
        <div className="relative">
          <select
            value={currentMask}
            onChange={(e) => onUpdate({ maskType: e.target.value as MaskType })}
            className="w-full text-xs pl-3 pr-9 py-2 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] cursor-pointer appearance-none shadow-2xs"
          >
            <option value="none">Tanpa Format (Teks Bebas)</option>
            <option value="currency">Mata Uang Rupiah (Rp 1.500.000)</option>
            <option value="nik">NIK KTP Indonesia (16 Digit)</option>
            <option value="phone">Nomor Telepon (+62 812-3456-7890)</option>
            <option value="pattern">Pola Format Kustom</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Currency Prefix */}
      {currentMask === 'currency' && (
        <div>
          <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
            Awalan Simbol Mata Uang
          </label>
          <input
            type="text"
            value={element.currencyPrefix ?? 'Rp '}
            onChange={(e) => onUpdate({ currencyPrefix: e.target.value })}
            placeholder="Rp "
            className="w-full text-xs px-2.5 py-1.5 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
          />
        </div>
      )}

      {/* Custom Pattern Section */}
      {currentMask === 'pattern' && (
        <div className="space-y-2.5 pt-1">
          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Rumus Pola Karakter:
            </label>
            <input
              type="text"
              value={element.maskPattern || ''}
              onChange={(e) => onUpdate({ maskPattern: e.target.value })}
              placeholder="Contoh: AA-9999-AA atau 99999"
              className="w-full text-xs px-2.5 py-1.5 border rounded-md border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] font-mono tracking-wider"
            />
          </div>

          {/* Quick Preset Buttons */}
          <div>
            <span className="text-[10px] text-zinc-400 block mb-1">Pilihan Pola Cepat:</span>
            <div className="flex flex-wrap gap-1">
              {PRESET_PATTERNS.map((preset) => (
                <button
                  key={preset.pattern}
                  type="button"
                  onClick={() => onUpdate({ maskPattern: preset.pattern })}
                  className={`text-[10px] px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                    element.maskPattern === preset.pattern
                      ? 'border-[#e86f32] bg-[#e86f32]/10 text-[#e86f32] font-bold'
                      : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Legend Explanation Guide */}
          <div className="p-2 rounded-md bg-zinc-100/70 dark:bg-zinc-800/60 text-[10px] space-y-1 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700/60">
            <div className="font-semibold text-zinc-700 dark:text-zinc-300">Cara Kerja Pola:</div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
              <div><code className="text-[#e86f32] font-bold">9</code> : Wajib Angka (0-9)</div>
              <div><code className="text-[#e86f32] font-bold">A</code> : Wajib Huruf (A-Z)</div>
              <div><code className="text-[#e86f32] font-bold">*</code> : Huruf / Angka</div>
              <div><code className="text-[#e86f32] font-bold">- . /</code> : Pemisah Otomatis</div>
            </div>
          </div>

          {/* Live Interactive Tester */}
          <div className="p-2 rounded-md border border-dashed border-[#e86f32]/40 bg-[#e86f32]/5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#e86f32]">Uji Coba Pola Langsung:</span>
              {testInput && (
                <button
                  type="button"
                  onClick={() => setTestInput('')}
                  className="text-[9px] text-zinc-400 hover:text-zinc-600 underline"
                >
                  Reset
                </button>
              )}
            </div>
            <input
              type="text"
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder="Ketik apa saja di sini..."
              className="w-full text-xs px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
            />
            <div className="flex items-center gap-1.5 text-[10px]">
              <span className="text-zinc-400">Hasil:</span>
              <span className="font-mono font-bold text-xs text-[#e86f32] px-1.5 py-0.5 rounded bg-white dark:bg-zinc-900 border border-[#e86f32]/30 truncate">
                {testedOutput || '(Ketik untuk melihat hasil format)'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
