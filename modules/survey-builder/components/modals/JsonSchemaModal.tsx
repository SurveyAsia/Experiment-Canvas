// modules/survey-builder/components/modals/JsonSchemaModal.tsx
'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Download, AlertCircle } from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import { SurveySchema } from '@/types/survey';
import { normalizeSurveySchema } from '@/lib/survey/schemaNormalizer';
import demoSurveyJson from '@/data/demo-scenario-survey.json';

const DEMO_SURVEY_SCENARIO = demoSurveyJson as unknown as SurveySchema;

interface JsonSchemaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const JsonSchemaModal: React.FC<JsonSchemaModalProps> = ({ isOpen, onClose }) => {
  const { survey, loadSurvey } = useBuilderStore();
  const [tab, setTab] = useState<'view' | 'edit'>('view');
  const [copied, setCopied] = useState(false);
  const [editableJson, setEditableJson] = useState(() => JSON.stringify(survey, null, 2));
  const [prevSurvey, setPrevSurvey] = useState(survey);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);

  // Sync state during render when survey changes
  if (prevSurvey !== survey) {
    setPrevSurvey(survey);
    setEditableJson(JSON.stringify(survey, null, 2));
    setParseError(null);
    setImportSuccess(false);
  }

  if (!isOpen) return null;

  const currentJsonString = JSON.stringify(survey, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(tab === 'edit' ? editableJson : currentJsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const content = tab === 'edit' ? editableJson : currentJsonString;
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${survey.id || 'survey-schema'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadDemoScenario = () => {
    if (tab === 'edit') {
      setEditableJson(JSON.stringify(DEMO_SURVEY_SCENARIO, null, 2));
      setParseError(null);
    } else {
      loadSurvey(DEMO_SURVEY_SCENARIO);
      setImportSuccess(true);
      setTimeout(() => {
        setImportSuccess(false);
        onClose();
      }, 600);
    }
  };

  const handleApplyJson = () => {
    try {
      setParseError(null);
      const parsed = JSON.parse(editableJson);

      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Format JSON harus berupa objek kuesioner.');
      }
      if (!Array.isArray(parsed.pages)) {
        throw new Error('Skema harus memiliki array "pages" berisi halaman kuesioner.');
      }

      const normalized = normalizeSurveySchema(parsed);
      loadSurvey(normalized);
      setImportSuccess(true);
      setTimeout(() => {
        setImportSuccess(false);
        onClose();
      }, 700);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Sintaks JSON tidak valid.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 select-none">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/70 dark:bg-zinc-800/40 gap-4 sm:gap-6">
          <div className="min-w-0 pr-2 sm:pr-4">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              JSON Schema Survei
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5 truncate">
              Salin atau tempel skema JSON kuesioner.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* View / Edit Mode Switcher */}
            <div className="flex items-center h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5">
              <button
                type="button"
                onClick={() => setTab('view')}
                className={`h-full px-2.5 rounded-md border transition-all flex items-center gap-1.5 cursor-pointer ${
                  tab === 'view'
                    ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
                }`}
              >
                <span>Lihat Skema</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('edit')}
                className={`h-full px-2.5 rounded-md border transition-all flex items-center gap-1.5 cursor-pointer ${
                  tab === 'edit'
                    ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
                }`}
              >
                <span>Edit / Tempel JSON</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-zinc-200/80 dark:border-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body / Code View */}
        <div className="flex-1 overflow-y-auto p-4 bg-zinc-950 font-mono text-xs flex flex-col">
          {tab === 'view' ? (
            <pre className="whitespace-pre-wrap select-all text-emerald-400 flex-1">
              {currentJsonString}
            </pre>
          ) : (
            <div className="flex-1 flex flex-col space-y-2">
              <div className="text-[11px] text-zinc-400 font-sans pb-0.5">
                Tempelkan skema JSON kuesioner Anda di bawah ini:
              </div>
              <textarea
                value={editableJson}
                onChange={(e) => {
                  setEditableJson(e.target.value);
                  setParseError(null);
                }}
                placeholder='{ "title": "Survei Contoh", "pages": [...] }'
                className="w-full flex-1 min-h-[340px] p-3 rounded-lg bg-zinc-900 text-emerald-300 font-mono text-xs border border-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32] resize-none"
              />
              {parseError && (
                <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-900/60 text-red-400 text-xs flex items-center gap-2 font-sans">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{parseError}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLoadDemoScenario}
              className="h-8 px-3 text-xs font-medium rounded-lg border border-zinc-200/80 dark:border-zinc-700/80 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-[#e86f32] hover:text-[#e86f32] dark:hover:text-[#f2854b] flex items-center justify-center transition-all shadow-2xs cursor-pointer"
              title={tab === 'edit' ? 'Muat skenario demo ke editor JSON' : 'Muat skenario demo ke kanvas'}
            >
              <span>Muat Demo</span>
            </button>
            <span className="text-xs text-zinc-400">
              {tab === 'view' ? (
                `(${survey.pages.reduce((acc, p) => acc + p.elements.length, 0)} pertanyaan / ${survey.pages.length} halaman)`
              ) : null}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="h-8 px-3 text-xs font-medium rounded-lg border border-zinc-200/80 dark:border-zinc-700/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Unduh .json
            </button>

            <button
              onClick={handleCopy}
              className="h-8 px-3 text-xs font-medium rounded-lg border border-zinc-200/80 dark:border-zinc-700/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Tersalin!' : 'Salin JSON'}
            </button>

            {tab === 'edit' && (
              <button
                type="button"
                onClick={handleApplyJson}
                className="h-8 px-3.5 text-xs font-semibold rounded-lg bg-[#e86f32] hover:bg-[#d35e23] text-white transition-colors shadow-2xs cursor-pointer flex items-center justify-center"
              >
                {importSuccess ? (
                  <span>Terapkan Berhasil!</span>
                ) : (
                  <span>Terapkan ke Canvas</span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
