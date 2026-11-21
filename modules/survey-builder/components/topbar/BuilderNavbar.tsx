// modules/survey-builder/components/topbar/BuilderNavbar.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Undo2,
  Redo2,
  FileCode2,
  Eye,
  SlidersHorizontal,
  ScrollText,
  Layers,
  RotateCcw,
  Layout,
  GitBranch,
  Palette,
} from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import { JsonSchemaModal } from '../modals/JsonSchemaModal';
import { PreviewModal } from '../modals/PreviewModal';

export const BuilderNavbar: React.FC = () => {
  const {
    survey,
    updateSurveyMeta,
    setNavigationMode,
    undo,
    redo,
    canUndo,
    canRedo,
    activeStudioTab,
    setActiveStudioTab,
    historyPast,
    historyFuture,
    historyFeedback,
    setHistoryFeedback,
    selectElement,
  } = useBuilderStore();

  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  // Compute total active logic rules across survey for badge
  const totalLogicRules = useMemo(() => {
    let count = 0;
    for (const page of survey.pages) {
      if (page.visibleIf && page.visibleIf.trim()) count++;
      if (Array.isArray(page.branchRules)) {
        count += page.branchRules.filter((r) => r.expression && r.expression.trim()).length;
      }
      for (const el of page.elements) {
        if (el.visibleIf && el.visibleIf.trim()) count++;
        if (el.enableIf && el.enableIf.trim()) count++;
        if (el.requiredIf && el.requiredIf.trim()) count++;
      }
    }
    if (Array.isArray(survey.triggers)) {
      count += survey.triggers.filter((t) => t.expression && t.expression.trim()).length;
    }
    return count;
  }, [survey]);

  // Auto-dismiss undo/redo toast feedback
  useEffect(() => {
    if (historyFeedback) {
      const timer = setTimeout(() => {
        setHistoryFeedback(null);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [historyFeedback, setHistoryFeedback]);

  return (
    <>
      <header className="h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-4 flex items-center justify-between gap-4 select-none shrink-0 z-20">
        {/* Left Side: Brand & Survey Title */}
        <div className="flex items-center gap-3">
          <div className="pr-3 border-r border-zinc-200 dark:border-zinc-800">
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-none">
              SurveyCanvas
            </div>
            <div className="text-[10px] text-zinc-400 leading-none mt-0.5">Studio</div>
          </div>

          {/* Editable Survey Title */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={survey.title}
              onChange={(e) => updateSurveyMeta(e.target.value, survey.description)}
              placeholder="Judul Survei..."
              className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800 px-2 py-1 rounded border border-transparent hover:border-zinc-300 dark:hover:border-zinc-700 focus:border-[#e86f32] focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all w-48 sm:w-64 truncate"
            />
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50">
              Draft
            </span>
          </div>
        </div>

        {/* Center: Studio View Switcher (Designer vs Logic) & Undo/Redo */}
        <div className="flex items-center gap-2.5">
          {/* Main Studio View Switcher ala SurveyJS Creator */}
          <div className="flex items-center rounded-xl bg-zinc-100 dark:bg-zinc-800 p-0.5 text-xs font-semibold shadow-2xs">
            <button
              onClick={() => setActiveStudioTab('designer')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                activeStudioTab === 'designer'
                  ? 'bg-white dark:bg-zinc-700 text-[#e86f32] dark:text-[#f2854b] shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              <Layout className="w-3.5 h-3.5" />
              <span>Perancang (Designer)</span>
            </button>
            <button
              onClick={() => setActiveStudioTab('logic')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                activeStudioTab === 'logic'
                  ? 'bg-white dark:bg-zinc-700 text-[#e86f32] dark:text-[#f2854b] shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5 text-[#e86f32]" />
              <span>Logika</span>
              {totalLogicRules > 0 && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-[#fcf4f2] text-[#e86f32] border border-[#f7d3c2]">
                  {totalLogicRules}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveStudioTab('theme')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                activeStudioTab === 'theme'
                  ? 'bg-white dark:bg-zinc-700 text-[#e86f32] dark:text-[#f2854b] shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              <Palette className="w-3.5 h-3.5 text-[#e86f32]" />
              <span>Tema & Tampilan</span>
            </button>
          </div>

          {/* Undo / Redo with step counter & shortcuts */}
          <div className="flex items-center border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-zinc-50 dark:bg-zinc-800/40">
            <button
              onClick={undo}
              disabled={!canUndo()}
              title={`Batal (Undo) • Ctrl+Z ${historyPast.length > 0 ? `(${historyPast.length} langkah)` : ''}`}
              className="p-1.5 rounded text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors flex items-center gap-1 font-sans"
            >
              <Undo2 className="w-4 h-4" />
              {historyPast.length > 0 && (
                <span className="text-[10px] font-mono font-bold text-[#e86f32] pr-0.5">
                  {historyPast.length}
                </span>
              )}
            </button>
            <button
              onClick={redo}
              disabled={!canRedo()}
              title={`Ulangi (Redo) • Ctrl+Y ${historyFuture.length > 0 ? `(${historyFuture.length} langkah)` : ''}`}
              className="p-1.5 rounded text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors flex items-center gap-1 font-sans"
            >
              <Redo2 className="w-4 h-4" />
              {historyFuture.length > 0 && (
                <span className="text-[10px] font-mono font-bold text-[#e86f32] pr-0.5">
                  {historyFuture.length}
                </span>
              )}
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="hidden lg:flex items-center border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-zinc-50 dark:bg-zinc-800/40 text-xs">
            <button
              onClick={() => setNavigationMode('scroll')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-all ${
                survey.navigationMode === 'scroll'
                  ? 'bg-white dark:bg-zinc-900 text-[#e86f32] shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span>Single Scroll</span>
            </button>
            <button
              onClick={() => setNavigationMode('wizard')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-all ${
                survey.navigationMode === 'wizard'
                  ? 'bg-white dark:bg-zinc-900 text-[#e86f32] shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Multi Wizard</span>
            </button>
          </div>
        </div>

        {/* Right Side: Actions (Settings, JSON, Preview) */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => selectElement(null)}
            title="Pengaturan Global Survei"
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsJsonModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <FileCode2 className="w-3.5 h-3.5 text-zinc-500" />
            <span className="hidden sm:inline">Lihat JSON</span>
          </button>

          <button
            onClick={() => setIsPreviewModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#e86f32] hover:bg-[#d35e23] text-white text-xs font-semibold transition-colors shadow-xs"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Pratinjau Responden</span>
          </button>
        </div>
      </header>

      {/* Floating Undo/Redo Micro Toast */}
      {historyFeedback && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-zinc-900/90 dark:bg-zinc-100/90 text-white dark:text-zinc-900 text-xs font-medium px-4 py-1.5 rounded-full shadow-2xl backdrop-blur-xs border border-zinc-700/60 dark:border-zinc-300/60 flex items-center gap-2 animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-150">
          <RotateCcw className="w-3.5 h-3.5 text-[#e86f32]" />
          <span>{historyFeedback}</span>
        </div>
      )}

      {/* Modals */}
      <JsonSchemaModal
        isOpen={isJsonModalOpen}
        onClose={() => setIsJsonModalOpen(false)}
      />
      <PreviewModal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
      />
    </>
  );
};
