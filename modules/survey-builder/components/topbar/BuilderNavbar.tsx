// modules/survey-builder/components/topbar/BuilderNavbar.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Undo2,
  Redo2,
  Eye,
  SlidersHorizontal,
  RotateCcw,
  Layout,
  GitBranch,
  Palette,
  FileCode2,
  Printer,
  Menu,
  X,
} from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import { JsonSchemaModal } from '../modals/JsonSchemaModal';
import { PreviewModal } from '../modals/PreviewModal';
import { PrintSurveyModal } from '../modals/PrintSurveyModal';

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
    selectedElementId,
    isInspectorOpen,
    toggleInspector,
  } = useBuilderStore();

  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const primaryColor = survey.theme?.primaryColor || '#e86f32';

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
      <header className="h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3 select-none shrink-0 z-20 overflow-x-auto no-scrollbar">
        {/* Left Side: Editable Survey Title */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-center h-8 px-2 sm:px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent gap-1.5 sm:gap-2 hover:border-zinc-300 dark:hover:border-zinc-700 focus-within:border-[#e86f32] dark:focus-within:border-[#e86f32] transition-colors">
            <input
              type="text"
              value={survey.title}
              onChange={(e) => updateSurveyMeta(e.target.value, survey.description)}
              placeholder="Judul Survei..."
              className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 bg-transparent focus:outline-none w-20 xs:w-32 sm:w-48 md:w-56 truncate cursor-text"
            />
            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 shrink-0 hidden xs:inline">
              Draft
            </span>
          </div>
        </div>

        {/* Center: Studio View Switcher & Undo/Redo (Desktop) */}
        <div className="hidden md:flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Main Studio View Switcher */}
          <div className="flex items-center h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5">
            <button
              onClick={() => setActiveStudioTab('designer')}
              title="Perancang Studio"
              className={`h-full px-2 sm:px-2.5 rounded-md border transition-all flex items-center gap-1.5 cursor-pointer ${
                activeStudioTab === 'designer'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <Layout className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Perancang</span>
            </button>
            <button
              onClick={() => setActiveStudioTab('logic')}
              title="Ikhtisar Logika Bersyarat"
              className={`h-full px-2 sm:px-2.5 rounded-md border transition-all flex items-center gap-1.5 cursor-pointer ${
                activeStudioTab === 'logic'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logika</span>
              {totalLogicRules > 0 && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-[#fcf4f2] text-[#e86f32] border border-[#f7d3c2] dark:bg-[#e86f32]/10 dark:text-[#f2854b] dark:border-[#e86f32]/30">
                  {totalLogicRules}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveStudioTab('theme')}
              title="Kustomisasi Tema & Tampilan"
              className={`h-full px-2 sm:px-2.5 rounded-md border transition-all flex items-center gap-1.5 cursor-pointer ${
                activeStudioTab === 'theme'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tema</span>
            </button>
          </div>

          {/* Undo / Redo */}
          <div className="flex items-center h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo()}
              title="Batal (Undo) • Ctrl+Z"
              className="h-full px-2 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer flex items-center justify-center"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo()}
              title="Ulangi (Redo) • Ctrl+Y"
              className="h-full px-2 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer flex items-center justify-center"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mode Switcher: Scroll & Wizard (Hidden on small viewports to save space) */}
          <div className="hidden lg:flex items-center h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium whitespace-nowrap shrink-0 gap-0.5">
            <button
              type="button"
              onClick={() => setNavigationMode('scroll')}
              className={`h-full px-2.5 rounded-md border transition-all cursor-pointer flex items-center justify-center ${
                survey.navigationMode === 'scroll'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <span>Satu Halaman</span>
            </button>
            <button
              type="button"
              onClick={() => setNavigationMode('wizard')}
              className={`h-full px-2.5 rounded-md border transition-all cursor-pointer flex items-center justify-center ${
                survey.navigationMode === 'wizard'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <span>Multi Halaman</span>
            </button>
          </div>
        </div>

        {/* Right Side: Actions (Component Palette, Settings, JSON, Print, Preview) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            onClick={() => {
              if (isInspectorOpen && selectedElementId === null) {
                toggleInspector(false);
              } else {
                selectElement(null);
                toggleInspector(true);
              }
            }}
            title={
              isInspectorOpen && selectedElementId === null
                ? 'Tutup Pengaturan Survei & Halaman'
                : 'Buka Pengaturan Survei & Halaman'
            }
            className={`hidden md:flex w-8 h-8 rounded-lg border items-center justify-center transition-all cursor-pointer shrink-0 ${
              isInspectorOpen && selectedElementId === null
                ? 'border-[#e86f32] bg-[#e86f32]/10 text-[#e86f32]'
                : 'border-zinc-200 dark:border-zinc-800 bg-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsJsonModalOpen(true)}
            title="Lihat & Ekspor JSON Schema"
            className="hidden md:flex h-8 px-2 sm:px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPrintModalOpen(true)}
            title="Cetak Formulir ke Kertas atau Simpan sebagai PDF"
            className="hidden md:flex h-8 px-2 sm:px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Cetak</span>
          </button>

          <button
            onClick={() => setIsPreviewModalOpen(true)}
            style={{ backgroundColor: primaryColor, color: '#ffffff' }}
            className="h-8 px-2.5 sm:px-3 rounded-lg text-white text-xs font-semibold transition-opacity hover:opacity-90 shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Pratinjau</span>
          </button>

          {/* Mobile Hamburger Menu Toggle ("Garis Tiga") */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            title={isMobileMenuOpen ? 'Tutup Menu' : 'Menu Navigasi'}
            className="md:hidden w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
          >
            {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-14 inset-x-0 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 shadow-xl z-50 p-3 space-y-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5 block">
                Tampilan Studio
              </span>
              <div className="grid grid-cols-3 gap-1.5 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setActiveStudioTab('designer');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeStudioTab === 'designer'
                      ? 'bg-white dark:bg-zinc-900 text-[#e86f32] shadow-xs font-bold'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  <Layout className="w-3.5 h-3.5" />
                  <span>Perancang</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStudioTab('logic');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeStudioTab === 'logic'
                      ? 'bg-white dark:bg-zinc-900 text-[#e86f32] shadow-xs font-bold'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>Logika</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStudioTab('theme');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeStudioTab === 'theme'
                      ? 'bg-white dark:bg-zinc-900 text-[#e86f32] shadow-xs font-bold'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Tema</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-1 border-t border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    undo();
                    setIsMobileMenuOpen(false);
                  }}
                  disabled={!canUndo()}
                  className="flex-1 h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Batal (Undo)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    redo();
                    setIsMobileMenuOpen(false);
                  }}
                  disabled={!canRedo()}
                  className="flex-1 h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                  <span>Ulangi (Redo)</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsJsonModalOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium flex items-center justify-center gap-1.5 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Lihat JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPrintModalOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium flex items-center justify-center gap-1.5 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / PDF</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  selectElement(null);
                  toggleInspector(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium flex items-center justify-center gap-1.5 text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Pengaturan Survei & Halaman</span>
              </button>
            </div>
          </div>
        )}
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
      <PrintSurveyModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
      />
    </>
  );
};
