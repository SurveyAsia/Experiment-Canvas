// modules/survey-builder/components/inspector/PageLogicPanel.tsx
'use client';

import React, { useState } from 'react';
import {
  GitBranch,
  Plus,
  Trash2,
  Info,
  ArrowRight,
  CheckCircle2,
  SkipForward,
  ChevronDown,
} from 'lucide-react';
import {
  SurveyPage,
  SurveyElement,
  PageBranchRule,
} from '@/types/survey';
import {
  StandaloneConditionEditor,
} from '@/modules/survey-builder/components/inspector/VisualLogicBuilder';

interface PageLogicPanelProps {
  page: SurveyPage;
  allPages: SurveyPage[];
  allElements: SurveyElement[];
  onUpdatePage: (partial: Partial<SurveyPage>) => void;
}

let branchCounter = 1;

export const PageLogicPanel: React.FC<PageLogicPanelProps> = ({
  page,
  allPages,
  allElements,
  onUpdatePage,
}) => {
  const [activeSection, setActiveSection] = useState<'visibility' | 'branching'>('branching');

  const otherPages = allPages.filter((p) => p.id !== page.id);
  const branchRules = page.branchRules || [];

  const handleAddBranchRule = () => {
    const nextTargetPage = otherPages[0]?.id || '';
    const newRule: PageBranchRule = {
      id: `rule_branch_${branchCounter++}`,
      action: 'skipToPage',
      targetPageId: nextTargetPage,
      expression: '',
    };
    onUpdatePage({
      branchRules: [...branchRules, newRule],
    });
  };

  const handleUpdateBranchRule = (index: number, partial: Partial<PageBranchRule>) => {
    const nextRules = [...branchRules];
    nextRules[index] = { ...nextRules[index], ...partial };
    onUpdatePage({
      branchRules: nextRules,
    });
  };

  const handleRemoveBranchRule = (index: number) => {
    const nextRules = branchRules.filter((_, i) => i !== index);
    onUpdatePage({
      branchRules: nextRules,
    });
  };

  const hasVisibilityRule = Boolean(page.visibleIf?.trim());
  const hasBranchRules = branchRules.length > 0;

  return (
    <div className="space-y-4">
      {/* Section Switcher Tabs */}
      <div className="grid grid-cols-2 h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5 w-full">
        <button
          type="button"
          onClick={() => setActiveSection('branching')}
          className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
            activeSection === 'branching'
              ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
              : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
          }`}
        >
          <span className="truncate">Percabangan</span>
          {hasBranchRules && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#e86f32] ml-1 shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('visibility')}
          className={`h-full px-2.5 rounded-md border transition-all flex items-center justify-center cursor-pointer min-w-0 ${
            activeSection === 'visibility'
              ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
              : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
          }`}
        >
          <span className="truncate">Visibilitas</span>
          {hasVisibilityRule && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#e86f32] ml-1 shrink-0" />
          )}
        </button>
      </div>

      {/* Tab 1: Percabangan & Skip Logic */}
      {activeSection === 'branching' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Aturan Navigasi & Lompat Halaman
              </h4>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Tentukan ke mana responden diarahkan saat menekan tombol &apos;Selanjutnya&apos; di halaman ini.
              </p>
            </div>
          </div>

          {/* List of Branch Rules */}
          {branchRules.length === 0 ? (
            <div className="text-center py-6 px-3 border border-dashed rounded-xl border-zinc-200 dark:border-zinc-800 text-zinc-400 space-y-2">
              <GitBranch className="w-6 h-6 mx-auto opacity-40 text-[#e86f32]" />
              <p className="text-xs font-medium">Belum ada aturan percabangan</p>
              <p className="text-[11px] max-w-xs mx-auto">
                Secara default responden akan maju ke halaman berikutnya secara berurutan.
              </p>
              <button
                type="button"
                onClick={handleAddBranchRule}
                className="mt-2 h-8 px-3.5 rounded-lg bg-[#e86f32] hover:bg-[#d35e23] text-white text-xs font-semibold transition-colors shadow-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Aturan Percabangan</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {branchRules.map((rule, idx) => {
                return (
                  <div
                    key={rule.id || `rule_${idx}`}
                    className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 shadow-xs space-y-3 overflow-hidden max-w-full"
                  >
                    {/* Rule Header */}
                    <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-[#fcf4f2] dark:bg-[#e86f32]/20 text-[#e86f32] shrink-0">
                          Aturan #{idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 truncate">
                          Aksi Navigasi:
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveBranchRule(idx)}
                        className="p-1 rounded text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
                        title="Hapus aturan percabangan ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Action Selector: Compact, balanced, centered, with icons beside text and zero overflow */}
                    <div className="space-y-1.5 w-full max-w-full overflow-hidden">
                      <div className="grid grid-cols-3 gap-1.5 w-full max-w-full min-w-0">
                        <button
                          type="button"
                          onClick={() => handleUpdateBranchRule(idx, { action: 'skipToPage' })}
                          className={`min-h-[58px] py-2 px-1.5 rounded-lg border text-center transition-all cursor-pointer min-w-0 overflow-hidden flex flex-col items-center justify-center ${
                            rule.action === 'skipToPage'
                              ? 'border-[#e86f32] bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-semibold shadow-xs'
                              : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-800'
                          }`}
                          title="Lompat ke halaman (skipToPage)"
                        >
                          <div className="inline-flex items-center justify-center gap-1.5 max-w-full">
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-[11px] font-semibold leading-none truncate">
                              Lompat Hal
                            </span>
                          </div>
                          <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-mono leading-none mt-1.5 block text-center truncate max-w-full">
                            skipToPage
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateBranchRule(idx, { action: 'skipToQuestion' })}
                          className={`min-h-[58px] py-2 px-1.5 rounded-lg border text-center transition-all cursor-pointer min-w-0 overflow-hidden flex flex-col items-center justify-center ${
                            rule.action === 'skipToQuestion'
                              ? 'border-[#e86f32] bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-semibold shadow-xs'
                              : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-800'
                          }`}
                          title="Lompat ke soal (skipToQuestion)"
                        >
                          <div className="inline-flex items-center justify-center gap-1.5 max-w-full">
                            <SkipForward className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-[11px] font-semibold leading-none truncate">
                              Lompat Soal
                            </span>
                          </div>
                          <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-mono leading-none mt-1.5 block text-center truncate max-w-full">
                            skipToQuestion
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateBranchRule(idx, { action: 'completeSurvey' })}
                          className={`min-h-[58px] py-2 px-1.5 rounded-lg border text-center transition-all cursor-pointer min-w-0 overflow-hidden flex flex-col items-center justify-center ${
                            rule.action === 'completeSurvey'
                              ? 'border-[#e86f32] bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-semibold shadow-xs'
                              : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-800'
                          }`}
                          title="Selesaikan survei (completeSurvey)"
                        >
                          <div className="inline-flex items-center justify-center gap-1.5 max-w-full">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-[11px] font-semibold leading-none truncate">
                              Selesai
                            </span>
                          </div>
                          <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-mono leading-none mt-1.5 block text-center truncate max-w-full">
                            completeSurvey
                          </span>
                        </button>
                      </div>

                      {/* Target Page Selector if skipToPage */}
                      {rule.action === 'skipToPage' && (
                        <div className="pt-1">
                          <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
                            Pilih Halaman Tujuan Lompatan:
                          </label>
                          <div className="relative">
                            <select
                              value={rule.targetPageId || ''}
                              onChange={(e) =>
                                handleUpdateBranchRule(idx, { targetPageId: e.target.value })
                              }
                              className="w-full max-w-full text-xs pl-2.5 pr-8 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32] truncate appearance-none cursor-pointer"
                            >
                              {otherPages.map((p) => {
                                const pageIdx = allPages.findIndex((item) => item.id === p.id);
                                return (
                                  <option key={p.id} value={p.id}>
                                    Halaman {pageIdx + 1}: {p.title || 'Tanpa Judul'}
                                  </option>
                                );
                              })}
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>
                      )}

                      {/* Target Question Selector if skipToQuestion */}
                      {rule.action === 'skipToQuestion' && (
                        <div className="pt-1">
                          <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
                            Pilih Pertanyaan Tujuan Lompatan:
                          </label>
                          <div className="relative">
                            <select
                              value={rule.targetQuestionName || ''}
                              onChange={(e) =>
                                handleUpdateBranchRule(idx, { targetQuestionName: e.target.value })
                              }
                              className="w-full max-w-full text-xs pl-2.5 pr-8 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32] truncate appearance-none cursor-pointer"
                            >
                              <option value="">-- Pilih Pertanyaan Sasaran --</option>
                              {allElements.map((el) => (
                                <option key={el.id} value={el.name}>
                                  #{el.name} - {el.title || el.name}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Condition Builder for this rule */}
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <StandaloneConditionEditor
                        key={`${rule.id}_condition`}
                        title="Kondisi Pemicu Aksi:"
                        description="Aksi percabangan di atas hanya dijalankan jika kondisi berikut BENAR:"
                        expression={rule.expression || ''}
                        expressionGroup={rule.expressionGroup}
                        availableElements={allElements}
                        onChange={(expr, grp) =>
                          handleUpdateBranchRule(idx, {
                            expression: expr,
                            expressionGroup: grp,
                          })
                        }
                        activeColor="text-[#e86f32]"
                        placeholder="{kriteria_lolos} = false"
                      />
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleAddBranchRule}
                className="w-full h-8 px-3 rounded-lg bg-[#e86f32] hover:bg-[#d35e23] text-white text-xs font-semibold transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Aturan Percabangan Berikutnya</span>
              </button>

              <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60 text-[11px] text-zinc-500 flex items-start gap-2">
                <Info className="w-3.5 h-3.5 text-[#e86f32] shrink-0 mt-0.5" />
                <span>
                  <strong>Urutan Prioritas:</strong> Aturan percabangan dievaluasi dari atas ke bawah.
                  Aksi pertama yang kondisinya terpenuhi akan langsung dieksekusi.
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Visibilitas Halaman (visibleIf) */}
      {activeSection === 'visibility' && (
        <div className="space-y-3">
          <StandaloneConditionEditor
            key={`${page.id}_page_visibility`}
            title="Logika Tampil Halaman (visibleIf)"
            description="Tampilkan halaman ini hanya jika kondisi terpenuhi. Jika salah, seluruh halaman akan dilewati (skip) dan isinya otomatis dihapus."
            expression={page.visibleIf || ''}
            expressionGroup={page.visibleIfGroup}
            availableElements={allElements}
            onChange={(expr, grp) =>
              onUpdatePage({
                visibleIf: expr,
                visibleIfGroup: grp,
              })
            }
            activeColor="text-[#e86f32]"
            placeholder="{pekerjaan} = 'PNS' and {usia} >= 21"
          />
        </div>
      )}
    </div>
  );
};
