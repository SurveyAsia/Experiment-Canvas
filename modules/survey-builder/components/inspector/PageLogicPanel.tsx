// modules/survey-builder/components/inspector/PageLogicPanel.tsx
'use client';

import React, { useState } from 'react';
import {
  Eye,
  GitBranch,
  Plus,
  Trash2,
  Info,
  ArrowRight,
  CheckCircle2,
  SkipForward,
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
      <div className="flex rounded-lg bg-zinc-100 dark:bg-zinc-800 p-1 gap-1 text-[11px]">
        <button
          type="button"
          onClick={() => setActiveSection('branching')}
          className={`flex-1 py-1.5 px-2 rounded-md font-medium transition-all flex items-center justify-center gap-1.5 ${
            activeSection === 'branching'
              ? 'bg-white dark:bg-zinc-700 text-[#e86f32] shadow-xs'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <GitBranch className="w-3.5 h-3.5" />
          <span>Percabangan & Lompat</span>
          {hasBranchRules && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#e86f32]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('visibility')}
          className={`flex-1 py-1.5 px-2 rounded-md font-medium transition-all flex items-center justify-center gap-1.5 ${
            activeSection === 'visibility'
              ? 'bg-white dark:bg-zinc-700 text-[#e86f32] shadow-xs'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Visibilitas Halaman</span>
          {hasVisibilityRule && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#e86f32]" />
          )}
        </button>
      </div>

      {/* Tab 1: Percabangan & Skip Logic */}
      {activeSection === 'branching' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-[#e86f32]" />
                <span>Aturan Navigasi & Lompat Halaman</span>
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
                className="mt-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#fcf4f2] dark:bg-[#e86f32]/20 text-[#e86f32] hover:bg-[#f7d3c2]/40 transition-colors inline-flex items-center gap-1"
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
                    className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 shadow-xs space-y-3"
                  >
                    {/* Rule Header */}
                    <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-[#fcf4f2] dark:bg-[#e86f32]/20 text-[#e86f32]">
                          Aturan #{idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                          Aksi Navigasi:
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveBranchRule(idx)}
                        className="p-1 rounded text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        title="Hapus aturan percabangan ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Action Selector */}
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateBranchRule(idx, { action: 'skipToPage' })}
                          className={`px-2 py-1.5 rounded-lg border text-xs font-medium transition-all text-left flex flex-col justify-between ${
                            rule.action === 'skipToPage'
                              ? 'border-[#e86f32] bg-[#fcf4f2] dark:bg-[#e86f32]/20 text-[#e86f32]'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50'
                          }`}
                        >
                          <div className="flex items-center gap-1 mb-1">
                            <ArrowRight className="w-3.5 h-3.5 text-[#e86f32] shrink-0" />
                            <span className="font-semibold text-[11px] truncate">Lompat Hal</span>
                          </div>
                          <div className="text-[9px] opacity-75">skipToPage</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateBranchRule(idx, { action: 'skipToQuestion' })}
                          className={`px-2 py-1.5 rounded-lg border text-xs font-medium transition-all text-left flex flex-col justify-between ${
                            rule.action === 'skipToQuestion'
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50'
                          }`}
                        >
                          <div className="flex items-center gap-1 mb-1">
                            <SkipForward className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                            <span className="font-semibold text-[11px] truncate">Lompat Soal</span>
                          </div>
                          <div className="text-[9px] opacity-75">skipToQuestion</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateBranchRule(idx, { action: 'completeSurvey' })}
                          className={`px-2 py-1.5 rounded-lg border text-xs font-medium transition-all text-left flex flex-col justify-between ${
                            rule.action === 'completeSurvey'
                              ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50'
                          }`}
                        >
                          <div className="flex items-center gap-1 mb-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span className="font-semibold text-[11px] truncate">Selesai</span>
                          </div>
                          <div className="text-[9px] opacity-75">completeSurvey</div>
                        </button>
                      </div>

                      {/* Target Page Selector if skipToPage */}
                      {rule.action === 'skipToPage' && (
                        <div className="pt-1">
                          <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
                            Pilih Halaman Tujuan Lompatan:
                          </label>
                          <select
                            value={rule.targetPageId || ''}
                            onChange={(e) =>
                              handleUpdateBranchRule(idx, { targetPageId: e.target.value })
                            }
                            className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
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
                        </div>
                      )}

                      {/* Target Question Selector if skipToQuestion */}
                      {rule.action === 'skipToQuestion' && (
                        <div className="pt-1">
                          <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
                            Pilih Pertanyaan Tujuan Lompatan:
                          </label>
                          <select
                            value={rule.targetQuestionName || ''}
                            onChange={(e) =>
                              handleUpdateBranchRule(idx, { targetQuestionName: e.target.value })
                            }
                            className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                          >
                            <option value="">-- Pilih Pertanyaan Sasaran --</option>
                            {allElements.map((el) => (
                              <option key={el.id} value={el.name}>
                                #{el.name} - {el.title || el.name}
                              </option>
                            ))}
                          </select>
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
                className="w-full py-2 border border-dashed rounded-xl border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:text-[#e86f32] hover:border-[#e86f32] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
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
