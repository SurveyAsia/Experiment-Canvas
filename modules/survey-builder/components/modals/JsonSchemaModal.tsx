// modules/survey-builder/components/modals/JsonSchemaModal.tsx
'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Download, Upload, AlertCircle, FileCode, Sparkles } from 'lucide-react';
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
    loadSurvey(DEMO_SURVEY_SCENARIO);
    setImportSuccess(true);
    setTimeout(() => {
      setImportSuccess(false);
      onClose();
    }, 600);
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
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/70 dark:bg-zinc-800/40">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <FileCode className="w-4 h-4 text-[#e86f32]" />
                <span>JSON Schema Survei</span>
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              Salin skema untuk disimpan, muat skenario demo otomatis, atau tempel skema kustom.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* View / Edit Mode Switcher */}
            <div className="flex rounded-lg bg-zinc-200/80 dark:bg-zinc-800 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTab('view')}
                className={`px-3 py-1 rounded-md font-medium transition-all ${
                  tab === 'view'
                    ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-2xs font-semibold'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                Lihat Schema
              </button>
              <button
                type="button"
                onClick={() => setTab('edit')}
                className={`px-3 py-1 rounded-md font-medium transition-all flex items-center gap-1 ${
                  tab === 'edit'
                    ? 'bg-white dark:bg-zinc-700 text-[#e86f32] shadow-2xs font-semibold'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                <Upload className="w-3 h-3" />
                <span>Edit / Tempel JSON</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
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
              <div className="flex items-center justify-between">
                <div className="text-[11px] text-zinc-400 font-sans">
                  Tempelkan skema JSON kuesioner Anda di bawah ini, atau gunakan tombol template skenario:
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditableJson(JSON.stringify(DEMO_SURVEY_SCENARIO, null, 2));
                    setParseError(null);
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-[#e86f32]/20 text-[#e86f32] border border-[#f7d3c2]/40 hover:bg-[#e86f32]/30 flex items-center gap-1.5 transition-colors font-sans"
                >
                  <Sparkles className="w-3 h-3 text-[#e86f32]" />
                  <span>Tempel Skenario Demo</span>
                </button>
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
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 flex items-center gap-1.5 transition-colors"
              title="Langsung memuat 4 halaman dan 22 pertanyaan lengkap dengan skenario logika Part A & B ke canvas"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>1-Klik: Muat Skenario Demo</span>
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
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Unduh .json
            </button>

            <button
              onClick={handleCopy}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Tersalin!' : 'Salin JSON'}
            </button>

            {tab === 'edit' && (
              <button
                type="button"
                onClick={handleApplyJson}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#e86f32] hover:bg-[#d35e23] text-white flex items-center gap-1.5 transition-colors shadow-xs"
              >
                {importSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Terapkan Berhasil!</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Terapkan ke Canvas</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
