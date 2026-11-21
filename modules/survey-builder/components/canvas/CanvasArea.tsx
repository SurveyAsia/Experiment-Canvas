// modules/survey-builder/components/canvas/CanvasArea.tsx
'use client';

import React from 'react';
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
import { Plus, Trash2, Layers, MousePointerClick, GitBranch, Eye } from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import { SortableElement } from './SortableElement';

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
    reorderElements,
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

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id && currentPage) {
      reorderElements(currentPage.id, String(active.id), String(over.id));
    }
  };

  return (
    <main className="flex-1 bg-zinc-100/70 dark:bg-zinc-950 flex flex-col h-full overflow-hidden">
      {/* Top Page Navigation Tabs */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-6 py-2 flex items-center justify-between gap-4 overflow-x-auto select-none shadow-xs">
        <div className="flex items-center gap-1.5">
          {survey.pages.map((page, idx) => {
            const pageKey = page.id || `page-${page.name || idx}`;
            const isActive = page.id === currentPage?.id;
            return (
              <div
                key={pageKey}
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePage(page.id || pageKey);
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  isActive
                    ? 'bg-[#fcf4f2] dark:bg-[#e86f32]/10 text-[#e86f32] border border-[#f7d3c2] dark:border-[#e86f32]/30 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <span>{page.title || `Halaman ${idx + 1}`}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                  {page.elements.length}
                </span>

                {survey.pages.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removePage(page.id);
                    }}
                    className="p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-950/50 hover:text-red-600 transition-colors"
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
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-500 hover:text-[#e86f32] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="Tambah Halaman Baru"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Halaman</span>
          </button>
        </div>

        <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5" />
          <span>
            {survey.pages.length} Halaman | {survey.navigationMode === 'wizard' ? 'Multi-page Wizard' : 'Single Page Scroll'}
          </span>
        </div>
      </div>

      {/* Main Canvas Scrollable Canvas */}
      <div
        className="flex-1 overflow-y-auto p-6 md:p-8"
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
          {/* Page Header Card */}
          {currentPage && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-3"
            >
              <div>
                <input
                  type="text"
                  value={currentPage.title}
                  onChange={(e) => updatePage(currentPage.id, { title: e.target.value })}
                  placeholder="Judul Halaman..."
                  className="w-full text-lg font-bold text-zinc-900 dark:text-zinc-100 border-none bg-transparent focus:outline-none focus:ring-0 p-0"
                />
                <input
                  type="text"
                  value={currentPage.description || ''}
                  onChange={(e) => updatePage(currentPage.id, { description: e.target.value })}
                  placeholder="Deskripsi petunjuk halaman (opsional)..."
                  className="w-full text-xs text-zinc-500 dark:text-zinc-400 border-none bg-transparent focus:outline-none focus:ring-0 p-0 mt-1"
                />
              </div>

              {/* Page Logic Status Badges & Quick Action */}
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {currentPage.visibleIf && (
                    <span
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#fcf4f2] dark:bg-[#e86f32]/10 text-[#e86f32] flex items-center gap-1 border border-[#f7d3c2] dark:border-[#e86f32]/30"
                      title={`Visibilitas Halaman: ${currentPage.visibleIf}`}
                    >
                      <Eye className="w-3 h-3 text-[#e86f32]" />
                      <span className="max-w-[140px] truncate">{currentPage.visibleIf}</span>
                    </span>
                  )}

                  {currentPage.branchRules && currentPage.branchRules.length > 0 && (
                    <span
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center gap-1 border border-amber-200/60 dark:border-amber-900/40"
                      title={`${currentPage.branchRules.length} aturan percabangan & lompatan aktif`}
                    >
                      <GitBranch className="w-3 h-3 text-amber-500" />
                      <span>{currentPage.branchRules.length} Aturan Percabangan</span>
                    </span>
                  )}

                  {!currentPage.visibleIf && (!currentPage.branchRules || currentPage.branchRules.length === 0) && (
                    <span className="text-[11px] text-zinc-400">
                      Navigasi standar (maju berurutan)
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => selectElement(null)}
                  className="text-[11px] font-semibold text-[#e86f32] hover:text-[#d35e23] hover:underline flex items-center gap-1 transition-colors"
                >
                  <GitBranch className="w-3 h-3" />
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
                  {currentPage.elements.map((element, idx) => {
                    const elKey = element.id || `el-${element.name || idx}`;
                    return (
                      <SortableElement
                        key={elKey}
                        element={element}
                        index={idx}
                        isSelected={selectedElementId === element.id}
                        onSelect={() => selectElement(element.id || elKey)}
                      />
                    );
                  })}
                </div>
              </SortableContext>
            </DndContext>
          ) : (
            /* Empty State */
            <div className="border-2 border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl p-12 text-center bg-white/40 dark:bg-zinc-900/40">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#fcf4f2] dark:bg-[#e86f32]/10 text-[#e86f32] flex items-center justify-center mb-3">
                <MousePointerClick className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                Belum ada pertanyaan di halaman ini
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto mt-1">
                Pilih atau klik salah satu komponen input dari panel sebelah kiri untuk menambahkannya ke canvas.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};
