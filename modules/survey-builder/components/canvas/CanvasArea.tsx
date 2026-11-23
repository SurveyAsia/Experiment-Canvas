// modules/survey-builder/components/canvas/CanvasArea.tsx
'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Plus, Trash2, MousePointerClick, GitBranch } from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import { SortableElement } from './SortableElement';
import { groupElementsByRows } from '@/lib/survey/layoutGrouping';
import {
  getBorderRadiusClass,
  getFontFamilyStyle,
} from '@/modules/survey-builder/utils/themeStyles';

export const CanvasArea: React.FC = () => {
  const {
    survey,
    activePageId,
    selectedElementId,
    setActivePage,
    selectElement,
    addPage,
    removePage,
    updatePage,
    updateSurveyMeta,
    reorderElements,
    isInspectorOpen,
    isToolboxOpen,
    isToolboxExpanded,
  } = useBuilderStore();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, // 5px movement required before drag starts, preserving click-to-select
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Active page resolution
  const currentPage =
    survey.pages.find((p) => p.id === activePageId) || survey.pages[0];

  // Theme properties resolution
  const radiusClass = getBorderRadiusClass(survey.theme?.borderRadius);
  const fontFamilyStyle = getFontFamilyStyle(survey.theme?.fontFamily);
  const headerView = survey.theme?.headerView || 'card';
  const primaryColor = survey.theme?.primaryColor || '#e86f32';

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id && currentPage) {
      reorderElements(currentPage.id, String(active.id), String(over.id));
    }
  };

  // Auto-hiding horizontal scrollbar: completely invisible until active scrolling
  const [isTopBarScrolling, setIsTopBarScrolling] = useState(false);
  const topBarScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleTopBarScroll = useCallback(() => {
    setIsTopBarScrolling(true);
    if (topBarScrollTimeoutRef.current) {
      clearTimeout(topBarScrollTimeoutRef.current);
    }
    topBarScrollTimeoutRef.current = setTimeout(() => {
      setIsTopBarScrolling(false);
    }, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (topBarScrollTimeoutRef.current) {
        clearTimeout(topBarScrollTimeoutRef.current);
      }
    };
  }, []);

  // Check if both component catalog/toolbox is expanded and side inspector (Pengaturan Halaman) is open
  const isPanelsExpanded = isToolboxOpen && isToolboxExpanded && isInspectorOpen;

  return (
    <main className="flex-1 bg-zinc-100/70 dark:bg-zinc-950 flex flex-col h-full overflow-hidden min-w-0">
      {/* Top Page Navigation Tabs */}
      <div
        onScroll={handleTopBarScroll}
        className={`bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto scroll-x-subtle ${
          isTopBarScrolling ? 'is-scrolling' : ''
        } select-none shadow-xs`}
      >
        <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
          {survey.pages.map((page, idx) => {
            const pageKey = page.id || `page-${page.name || idx}`;
            const isActive = page.id === currentPage?.id;
            const pageLabel = isPanelsExpanded
              ? `Halaman ${idx + 1}`
              : page.title || `Halaman ${idx + 1}`;

            return (
              <div
                key={pageKey}
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePage(page.id || pageKey);
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all shrink-0 whitespace-nowrap select-none ${
                  isActive
                    ? 'bg-[#e86f32]/10 text-[#e86f32] border border-[#e86f32]/30'
                    : 'bg-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100/60'
                }`}
              >
                <span className="whitespace-nowrap shrink-0">{pageLabel}</span>
                <span
                  className={`text-xs font-mono px-1.5 py-0.2 rounded-full shrink-0 ${
                    isActive
                      ? 'bg-[#e86f32]/20 text-[#e86f32] font-bold'
                      : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500 font-medium'
                  }`}
                >
                  {page.elements.length}
                </span>

                {survey.pages.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      removePage(page.id);
                    }}
                    className="p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-950/50 hover:text-red-600 transition-colors ml-0.5 shrink-0"
                    title="Hapus Halaman"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          <button
            onClick={(e) => {
              e.stopPropagation();
              addPage();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-500 hover:text-[#e86f32] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 whitespace-nowrap"
            title="Tambah Halaman Baru"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Halaman</span>
          </button>
        </div>

        <div className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500 whitespace-nowrap shrink-0 hidden sm:flex items-center pl-3">
          <span>
            {survey.pages.length} Halaman • {survey.navigationMode === 'wizard' ? 'Multi Halaman' : 'Satu Halaman'}
          </span>
        </div>
      </div>

      {/* Main Canvas Scrollable Canvas */}
      <div
        className="flex-1 overflow-y-auto no-scrollbar p-3 sm:p-6 md:p-8 bg-zinc-100/90 dark:bg-zinc-950"
        style={{ fontFamily: fontFamilyStyle }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            selectElement(null);
          }
        }}
      >
        <div
          className="max-w-3xl mx-auto space-y-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              selectElement(null);
            }
          }}
        >
          {/* Survey Title Card according to theme headerView */}
          {headerView === 'banner' ? (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ backgroundColor: primaryColor }}
              className={`${radiusClass} p-5 shadow-xs space-y-3 transition-all text-white border border-transparent`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-white bg-white/20 px-2 py-0.5 rounded-md border border-white/30">
                  Judul Kuesioner (Banner)
                </span>
                <span className="text-xs text-white/80">
                  Klik kotak untuk mengubah judul
                </span>
              </div>
              <div className="relative">
                <textarea
                  rows={Math.max(1, Math.ceil((survey.title?.length || 0) / 40))}
                  value={survey.title}
                  onChange={(e) => updateSurveyMeta(e.target.value, survey.description)}
                  placeholder="Masukkan Judul Survei..."
                  className="w-full text-xl font-bold text-white placeholder:text-white/60 border border-white/20 rounded-lg px-3.5 py-2.5 bg-white/15 focus:bg-white/25 focus:outline-none focus:border-white focus:ring-2 focus:ring-white/30 transition-all shadow-2xs resize-none leading-snug break-words whitespace-normal no-scrollbar overflow-hidden"
                />
              </div>
              <textarea
                rows={Math.max(1, Math.ceil((survey.description?.length || 0) / 60))}
                value={survey.description || ''}
                onChange={(e) => updateSurveyMeta(survey.title, e.target.value)}
                placeholder="Deskripsi survei (opsional)..."
                className="w-full text-sm text-white/90 placeholder:text-white/60 border border-white/15 rounded-md px-3 py-1.5 bg-white/10 focus:bg-white/20 focus:outline-none focus:border-white/40 transition-all resize-none leading-relaxed break-words whitespace-normal no-scrollbar overflow-hidden"
              />
            </div>
          ) : headerView === 'basic' ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-transparent border-b border-zinc-200 dark:border-zinc-800 pb-5 space-y-2.5 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#e86f32] bg-[#fcf4f2] dark:bg-[#e86f32]/10 px-2 py-0.5 rounded-md border border-[#f7d3c2] dark:border-[#e86f32]/20">
                  Judul Kuesioner (Minimalis)
                </span>
                <span className="text-xs text-zinc-400">
                  Klik kotak untuk mengubah judul
                </span>
              </div>
              <div className="relative">
                <textarea
                  rows={Math.max(1, Math.ceil((survey.title?.length || 0) / 40))}
                  value={survey.title}
                  onChange={(e) => updateSurveyMeta(e.target.value, survey.description)}
                  placeholder="Masukkan Judul Survei..."
                  className="w-full text-xl font-bold text-zinc-900 dark:text-zinc-100 border-none bg-transparent focus:outline-none focus:ring-0 p-0 resize-none leading-snug break-words whitespace-normal no-scrollbar overflow-hidden"
                />
              </div>
              <textarea
                rows={Math.max(1, Math.ceil((survey.description?.length || 0) / 60))}
                value={survey.description || ''}
                onChange={(e) => updateSurveyMeta(survey.title, e.target.value)}
                placeholder="Deskripsi survei (opsional)..."
                className="w-full text-sm text-zinc-600 dark:text-zinc-400 border-none bg-transparent focus:outline-none focus:ring-0 p-0 resize-none leading-relaxed break-words whitespace-normal no-scrollbar overflow-hidden"
              />
            </div>
          ) : (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 ${radiusClass} p-5 shadow-xs space-y-3 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#e86f32] bg-[#fcf4f2] dark:bg-[#e86f32]/10 px-2 py-0.5 rounded-md border border-[#f7d3c2] dark:border-[#e86f32]/20">
                  Judul Kuesioner
                </span>
                <span className="text-xs text-zinc-400">
                  Klik kotak untuk mengubah judul
                </span>
              </div>
              <div className="relative">
                <textarea
                  rows={Math.max(1, Math.ceil((survey.title?.length || 0) / 40))}
                  value={survey.title}
                  onChange={(e) => updateSurveyMeta(e.target.value, survey.description)}
                  placeholder="Masukkan Judul Survei..."
                  className="w-full text-xl font-bold text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3.5 py-2.5 bg-zinc-50/70 dark:bg-zinc-800/50 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-[#e86f32] focus:ring-2 focus:ring-[#e86f32]/15 transition-all shadow-2xs resize-none leading-snug break-words whitespace-normal no-scrollbar overflow-hidden"
                />
              </div>
              <textarea
                rows={Math.max(1, Math.ceil((survey.description?.length || 0) / 60))}
                value={survey.description || ''}
                onChange={(e) => updateSurveyMeta(survey.title, e.target.value)}
                placeholder="Deskripsi survei (opsional)..."
                className="w-full text-sm text-zinc-600 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-700/60 rounded-md px-3 py-1.5 bg-transparent focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-[#e86f32] transition-all resize-none leading-relaxed break-words whitespace-normal no-scrollbar overflow-hidden"
              />
            </div>
          )}

          {/* Page Header Card */}
          {currentPage && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 ${radiusClass} p-5 shadow-xs space-y-3`}
            >
              <div>
                <textarea
                  rows={Math.max(1, Math.ceil((currentPage.title?.length || 0) / 40))}
                  value={currentPage.title}
                  onChange={(e) => updatePage(currentPage.id, { title: e.target.value })}
                  placeholder="Judul Halaman..."
                  className="w-full text-lg font-bold text-zinc-900 dark:text-zinc-100 border-none bg-transparent focus:outline-none focus:ring-0 p-0 resize-none leading-snug break-words whitespace-normal no-scrollbar overflow-hidden"
                />
                <textarea
                  rows={Math.max(1, Math.ceil((currentPage.description?.length || 0) / 60))}
                  value={currentPage.description || ''}
                  onChange={(e) => updatePage(currentPage.id, { description: e.target.value })}
                  placeholder="Deskripsi petunjuk halaman (opsional)..."
                  className="w-full text-sm text-zinc-600 dark:text-zinc-400 border-none bg-transparent focus:outline-none focus:ring-0 p-0 mt-1 resize-none leading-relaxed break-words whitespace-normal no-scrollbar overflow-hidden"
                />
              </div>

              {/* Page Logic Status Badges & Quick Action */}
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {currentPage.visibleIf && (
                    <span
                      className="text-xs font-mono px-2 py-0.5 rounded bg-[#fcf4f2] dark:bg-[#e86f32]/10 text-[#e86f32] border border-[#f7d3c2] dark:border-[#e86f32]/30"
                      title={`Visibilitas Halaman: ${currentPage.visibleIf}`}
                    >
                      <span className="break-all whitespace-normal">Tampil: {currentPage.visibleIf}</span>
                    </span>
                  )}

                  {currentPage.branchRules && currentPage.branchRules.length > 0 && (
                    <span
                      className="text-xs font-mono px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/40"
                      title={`${currentPage.branchRules.length} aturan percabangan & lompatan aktif`}
                    >
                      <span>{currentPage.branchRules.length} Aturan Percabangan</span>
                    </span>
                  )}

                  {!currentPage.visibleIf && (!currentPage.branchRules || currentPage.branchRules.length === 0) && (
                    <span className="text-xs text-zinc-400">
                      Navigasi standar (maju berurutan)
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => selectElement(null)}
                  className="text-xs font-semibold text-[#e86f32] hover:text-[#d35e23] hover:underline flex items-center gap-1.5 transition-colors"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>Atur Logika Halaman</span>
                </button>
              </div>
            </div>
          )}

          {/* Question List (Sortable) */}
          {currentPage && currentPage.elements.length > 0 ? (
            <DndContext
              id="survey-canvas-dnd"
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={currentPage.elements.map((el, i) => el.id || `el-${el.name || i}`)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3">
                  {groupElementsByRows(currentPage.elements).map((row) => (
                    <div
                      key={row.id}
                      className={`grid gap-3 ${
                        row.elements.length === 1
                          ? 'grid-cols-1'
                          : row.elements.length === 2
                          ? 'grid-cols-1 md:grid-cols-2'
                          : row.elements.length === 3
                          ? 'grid-cols-1 md:grid-cols-3'
                          : 'grid-cols-1 md:grid-cols-4'
                      }`}
                    >
                      {row.elements.map((element) => {
                        const elIdx = currentPage.elements.findIndex(
                          (e) => e.id === element.id
                        );
                        const elKey = element.id || `el-${element.name || elIdx}`;
                        return (
                          <SortableElement
                            key={elKey}
                            element={element}
                            index={elIdx}
                            isSelected={selectedElementId === element.id}
                            onSelect={() => selectElement(element.id || elKey)}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          ) : (
            /* Empty State */
            <div className="border-2 border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl p-8 sm:p-12 text-center bg-white/40 dark:bg-zinc-900/40">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#fcf4f2] dark:bg-[#e86f32]/10 text-[#e86f32] flex items-center justify-center mb-3">
                <MousePointerClick className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                Belum ada pertanyaan di halaman ini
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto mt-1">
                Pilih atau klik salah satu komponen input untuk menambahkannya ke kanvas.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};
