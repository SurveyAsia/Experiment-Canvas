// modules/survey-builder/components/logic-overview/SurveyLogicOverview.tsx
'use client';

import React, { useState, useMemo } from 'react';
import {
  Eye,
  Lock,
  Asterisk,
  GitBranch,
  Search,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  HelpCircle,
  FileText,
  Filter,
  X,
  Code2,
  Sparkles,
  Zap,
  RotateCcw,
  Calculator,
} from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import {
  SurveySchema,
  SurveyElement,
  PageBranchRule,
  LogicConditionGroup,
} from '@/types/survey';
import { StandaloneConditionEditor } from '@/modules/survey-builder/components/inspector/VisualLogicBuilder';

export type LogicRuleCategory =
  | 'all'
  | 'question_visible'
  | 'question_enable'
  | 'question_required'
  | 'question_reset'
  | 'page_logic'
  | 'triggers'
  | 'calculated_values';

export interface LogicOverviewItem {
  id: string;
  category:
    | 'question_visible'
    | 'question_enable'
    | 'question_required'
    | 'question_reset'
    | 'page_visible'
    | 'page_branch'
    | 'trigger'
    | 'calculated_value';
  triggerType?: 'setvalue' | 'copyvalue' | 'complete' | 'runexpression' | 'resetvalue' | 'skiptrigger' | 'skip';
  pageId: string;
  pageTitle: string;
  targetId: string;
  targetName: string;
  targetTitle: string;
  targetKind: 'question' | 'page' | 'survey' | 'trigger' | 'choice';
  expression: string;
  expressionGroup?: LogicConditionGroup;
  branchAction?: 'skipToPage' | 'completeSurvey' | 'skipToQuestion';
  targetPageId?: string;
  targetQuestionName?: string;
  ruleId?: string; // for branchRules or triggers
  choiceId?: string;
  isQuestionFormula?: boolean;
  triggerData?: {
    setValue?: unknown;
    fromName?: string;
    setToName?: string;
    runExpression?: string;
    gotoName?: string;
  };
  calcData?: {
    id: string;
    name: string;
    expression: string;
    includeIntoResult?: boolean;
  };
}

let logicItemCounter = 1;

/**
 * Extracts all logic rules across pages and questions in the survey.
 */
function extractAllLogicItems(survey: SurveySchema): LogicOverviewItem[] {
  const items: LogicOverviewItem[] = [];

  for (const page of survey.pages) {
    // 1. Page visibleIf
    if (page.visibleIf && page.visibleIf.trim()) {
      items.push({
        id: `page_vis_${page.id}`,
        category: 'page_visible',
        pageId: page.id,
        pageTitle: page.title || 'Halaman Tanpa Judul',
        targetId: page.id,
        targetName: page.id,
        targetTitle: page.title || 'Halaman Tanpa Judul',
        targetKind: 'page',
        expression: page.visibleIf,
        expressionGroup: page.visibleIfGroup,
      });
    }

    // 2. Page branchRules
    if (Array.isArray(page.branchRules)) {
      page.branchRules.forEach((rule, idx) => {
        if (rule.expression && rule.expression.trim()) {
          items.push({
            id: `page_branch_${page.id}_${rule.id || idx}`,
            category: 'page_branch',
            pageId: page.id,
            pageTitle: page.title || 'Halaman Tanpa Judul',
            targetId: page.id,
            targetName: rule.targetPageId || 'complete',
            targetTitle:
              rule.action === 'completeSurvey'
                ? 'Selesaikan Kuesioner (completeSurvey)'
                : rule.action === 'skipToQuestion'
                ? `Lompat ke Pertanyaan #${rule.targetQuestionName}`
                : `Lompat ke ${survey.pages.find((p) => p.id === rule.targetPageId)?.title || rule.targetPageId}`,
            targetKind: 'page',
            expression: rule.expression,
            expressionGroup: rule.expressionGroup,
            branchAction: rule.action,
            targetPageId: rule.targetPageId,
            targetQuestionName: rule.targetQuestionName,
            ruleId: rule.id,
          });
        }
      });
    }

    // 3. Question-level rules
    const collectFromElements = (elements: SurveyElement[]) => {
      for (const el of elements) {
        if (el.visibleIf && el.visibleIf.trim()) {
          items.push({
            id: `el_vis_${el.id}`,
            category: 'question_visible',
            pageId: page.id,
            pageTitle: page.title || 'Halaman Tanpa Judul',
            targetId: el.id,
            targetName: el.name,
            targetTitle: el.title || el.name,
            targetKind: 'question',
            expression: el.visibleIf,
            expressionGroup: el.visibleIfGroup,
          });
        }

        if (el.enableIf && el.enableIf.trim()) {
          items.push({
            id: `el_en_${el.id}`,
            category: 'question_enable',
            pageId: page.id,
            pageTitle: page.title || 'Halaman Tanpa Judul',
            targetId: el.id,
            targetName: el.name,
            targetTitle: el.title || el.name,
            targetKind: 'question',
            expression: el.enableIf,
            expressionGroup: el.enableIfGroup,
          });
        }

        if (el.requiredIf && el.requiredIf.trim()) {
          items.push({
            id: `el_req_${el.id}`,
            category: 'question_required',
            pageId: page.id,
            pageTitle: page.title || 'Halaman Tanpa Judul',
            targetId: el.id,
            targetName: el.name,
            targetTitle: el.title || el.name,
            targetKind: 'question',
            expression: el.requiredIf,
            expressionGroup: el.requiredIfGroup,
          });
        }

        if (el.resetValueIf && el.resetValueIf.trim()) {
          items.push({
            id: `el_reset_${el.id}`,
            category: 'question_reset',
            pageId: page.id,
            pageTitle: page.title || 'Halaman Tanpa Judul',
            targetId: el.id,
            targetName: el.name,
            targetTitle: el.title || el.name,
            targetKind: 'question',
            expression: el.resetValueIf,
            expressionGroup: el.resetValueIfGroup,
          });
        }

        // Choice-level visibility rules
        if ('choicesVisibleIf' in el && typeof (el as { choicesVisibleIf?: string }).choicesVisibleIf === 'string' && (el as { choicesVisibleIf?: string }).choicesVisibleIf!.trim()) {
          items.push({
            id: `el_choices_vis_${el.id}`,
            category: 'question_visible',
            pageId: page.id,
            pageTitle: page.title || 'Halaman Tanpa Judul',
            targetId: el.id,
            targetName: el.name,
            targetTitle: `${el.title || el.name} (Formula Pilihan)`,
            targetKind: 'choice',
            expression: (el as { choicesVisibleIf: string }).choicesVisibleIf,
            isQuestionFormula: true,
          });
        }

        if ('choices' in el && Array.isArray((el as { choices?: unknown[] }).choices)) {
          const choiceList = (el as { choices: Array<{ id: string; label?: string; text?: string; value: string; visibleIf?: string }> }).choices;
          for (const choice of choiceList) {
            if (choice.visibleIf && choice.visibleIf.trim()) {
              items.push({
                id: `el_choice_${el.id}_${choice.id}_vis`,
                category: 'question_visible',
                pageId: page.id,
                pageTitle: page.title || 'Halaman Tanpa Judul',
                targetId: el.id,
                targetName: el.name,
                targetTitle: `${el.title || el.name} → Opsi "${choice.label || choice.text || choice.value}"`,
                targetKind: 'choice',
                expression: choice.visibleIf,
                choiceId: choice.id,
              });
            }
          }
        }

        if (el.type === 'panel' && Array.isArray(el.elements)) {
          collectFromElements(el.elements);
        }
        if (el.type === 'paneldynamic' && Array.isArray(el.templateElements)) {
          collectFromElements(el.templateElements);
        }
      }
    };

    if (Array.isArray(page.elements)) {
      collectFromElements(page.elements);
    }
  }

  // 4. Survey Triggers (setvalue, copyvalue, runexpression, complete, resetvalue)
  if (Array.isArray(survey.triggers)) {
    survey.triggers.forEach((tr, idx) => {
      let desc = '';
      if (tr.type === 'setvalue') {
        desc = `Isi otomatis #${tr.setToName} = ${JSON.stringify(tr.setValue)}`;
      } else if (tr.type === 'copyvalue') {
        desc = `Salin nilai dari #${tr.fromName} ke #${tr.setToName}`;
      } else if (tr.type === 'runexpression') {
        desc = `Hitung ekspresi ${tr.runExpression} -> #${tr.setToName}`;
      } else if (tr.type === 'resetvalue') {
        desc = `Hapus/kosongkan nilai #${tr.setToName}`;
      } else if (tr.type === 'complete') {
        desc = 'Selesaikan kuesioner secara otomatis';
      } else if (tr.type === 'skiptrigger' || tr.type === 'skip') {
        desc = `Lompat langsung ke pertanyaan #${tr.gotoName}`;
      }

      items.push({
        id: `tr_${tr.id || idx}`,
        category: 'trigger',
        triggerType: tr.type,
        pageId: 'global',
        pageTitle: 'Tingkat Global Survei',
        targetId: tr.id,
        targetName: 'setToName' in tr ? tr.setToName : 'gotoName' in tr ? tr.gotoName : 'survey',
        targetTitle: desc,
        targetKind: 'trigger',
        expression: tr.expression,
        expressionGroup: tr.expressionGroup,
        ruleId: tr.id,
        triggerData: {
          setValue: 'setValue' in tr ? tr.setValue : undefined,
          fromName: 'fromName' in tr ? tr.fromName : undefined,
          setToName: 'setToName' in tr ? tr.setToName : undefined,
          runExpression: 'runExpression' in tr ? tr.runExpression : undefined,
          gotoName: 'gotoName' in tr ? tr.gotoName : undefined,
        },
      });
    });
  }

  // 5. Global Calculated Values (SurveyJS Standard)
  if (Array.isArray(survey.calculatedValues)) {
    survey.calculatedValues.forEach((cv, idx) => {
      items.push({
        id: `cv_${cv.id || idx}`,
        category: 'calculated_value',
        pageId: 'global',
        pageTitle: 'Tingkat Global Survei',
        targetId: cv.id,
        targetName: cv.name,
        targetTitle: `Kalkulasi ${cv.name} = ${cv.expression}`,
        targetKind: 'survey',
        expression: cv.expression,
        ruleId: cv.id,
        calcData: {
          id: cv.id,
          name: cv.name,
          expression: cv.expression,
          includeIntoResult: cv.includeIntoResult,
        },
      });
    });
  }

  return items;
}

export const SurveyLogicOverview: React.FC = () => {
  const {
    survey,
    setActiveStudioTab,
    setActivePage,
    selectElement,
    updateElement,
    updatePage,
    removeTrigger,
    updateTrigger,
    updateCalculatedValue,
    removeCalculatedValue,
  } = useBuilderStore();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<LogicRuleCategory>('all');
  const [selectedPageFilter, setSelectedPageFilter] = useState<string>('all');
  const [editingItem, setEditingItem] = useState<LogicOverviewItem | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Extract all rules
  const allItems = useMemo(() => extractAllLogicItems(survey), [survey]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: allItems.length,
      visible: allItems.filter((i) => i.category === 'question_visible').length,
      enable: allItems.filter((i) => i.category === 'question_enable').length,
      required: allItems.filter((i) => i.category === 'question_required').length,
      reset: allItems.filter((i) => i.category === 'question_reset').length,
      page: allItems.filter((i) => i.category === 'page_visible' || i.category === 'page_branch').length,
      triggers: allItems.filter((i) => i.category === 'trigger').length,
      calcValues: allItems.filter((i) => i.category === 'calculated_value').length,
    };
  }, [allItems]);

  // Flatten all elements for condition editor
  const allElements = useMemo(() => {
    return survey.pages.flatMap((p) => p.elements);
  }, [survey]);

  // Filtered rules
  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      // Category filter
      if (selectedCategory === 'question_visible' && item.category !== 'question_visible') return false;
      if (selectedCategory === 'question_enable' && item.category !== 'question_enable') return false;
      if (selectedCategory === 'question_required' && item.category !== 'question_required') return false;
      if (selectedCategory === 'question_reset' && item.category !== 'question_reset') return false;
      if (selectedCategory === 'page_logic' && item.category !== 'page_visible' && item.category !== 'page_branch') return false;
      if (selectedCategory === 'triggers' && item.category !== 'trigger') return false;
      if (selectedCategory === 'calculated_values' && item.category !== 'calculated_value') return false;

      // Page filter
      if (selectedPageFilter !== 'all' && item.pageId !== selectedPageFilter && item.pageId !== 'global') return false;

      // Search filter
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchTarget = item.targetTitle.toLowerCase().includes(query) || item.targetName.toLowerCase().includes(query);
        const matchExpr = item.expression.toLowerCase().includes(query);
        const matchPage = item.pageTitle.toLowerCase().includes(query);
        return matchTarget || matchExpr || matchPage;
      }

      return true;
    });
  }, [allItems, selectedCategory, selectedPageFilter, search]);

  // Jump to Canvas handler
  const handleJumpToCanvas = (item: LogicOverviewItem) => {
    if (item.targetKind === 'trigger') {
      const targetEl = allElements.find((e) => e.name === item.targetName);
      if (targetEl) {
        const parentPage = survey.pages.find((p) =>
          p.elements.some((el) => el.id === targetEl.id)
        );
        if (parentPage) setActivePage(parentPage.id);
        selectElement(targetEl.id);
      } else {
        selectElement(null);
      }
      setActiveStudioTab('designer');
      return;
    }

    setActivePage(item.pageId);
    if (item.targetKind === 'question' || item.targetKind === 'choice') {
      selectElement(item.targetId);
    } else {
      selectElement(null);
    }
    setActiveStudioTab('designer');
  };

  // Delete Rule handler
  const handleDeleteRule = (item: LogicOverviewItem) => {
    if (item.category === 'calculated_value') {
      removeCalculatedValue(item.targetId);
      if (editingItem?.id === item.id) {
        setEditingItem(null);
      }
      return;
    }

    if (item.category === 'trigger') {
      removeTrigger(item.targetId);
      if (editingItem?.id === item.id) {
        setEditingItem(null);
      }
      return;
    }

    if (item.targetKind === 'choice') {
      if (item.isQuestionFormula) {
        updateElement(item.targetId, { choicesVisibleIf: undefined } as Partial<SurveyElement>);
      } else if (item.choiceId) {
        let targetEl: SurveyElement | undefined;
        for (const p of survey.pages) {
          const found = p.elements.find((e) => e.id === item.targetId);
          if (found) {
            targetEl = found;
            break;
          }
        }
        if (targetEl && 'choices' in targetEl && Array.isArray((targetEl as { choices?: unknown[] }).choices)) {
          const updatedChoices = (targetEl as { choices: Array<{ id: string; visibleIf?: string }> }).choices.map((c) => {
            if (c.id === item.choiceId) {
              const copy = { ...c };
              delete copy.visibleIf;
              return copy;
            }
            return c;
          });
          updateElement(item.targetId, { choices: updatedChoices } as Partial<SurveyElement>);
        }
      }
      if (editingItem?.id === item.id) {
        setEditingItem(null);
      }
      return;
    }

    if (item.targetKind === 'question') {
      if (item.category === 'question_visible') {
        updateElement(item.targetId, { visibleIf: undefined, visibleIfGroup: undefined });
      } else if (item.category === 'question_enable') {
        updateElement(item.targetId, { enableIf: undefined, enableIfGroup: undefined });
      } else if (item.category === 'question_required') {
        updateElement(item.targetId, { requiredIf: undefined, requiredIfGroup: undefined });
      } else if (item.category === 'question_reset') {
        updateElement(item.targetId, { resetValueIf: undefined, resetValueIfGroup: undefined });
      }
    } else {
      // Page rule
      const page = survey.pages.find((p) => p.id === item.pageId);
      if (!page) return;

      if (item.category === 'page_visible') {
        updatePage(item.pageId, { visibleIf: undefined, visibleIfGroup: undefined });
      } else if (item.category === 'page_branch') {
        const updatedRules = (page.branchRules || []).filter((r) => r.id !== item.ruleId);
        updatePage(item.pageId, { branchRules: updatedRules });
      }
    }

    if (editingItem?.id === item.id) {
      setEditingItem(null);
    }
  };

  // Save rule edit
  const handleSaveEdit = (newExpr?: string, newGroup?: LogicConditionGroup) => {
    if (!editingItem) return;

    if (editingItem.category === 'calculated_value') {
      updateCalculatedValue(editingItem.targetId, {
        expression: newExpr || '',
      });
      setEditingItem(null);
      return;
    }

    if (editingItem.category === 'trigger') {
      updateTrigger(editingItem.targetId, {
        expression: newExpr || '',
        expressionGroup: newGroup,
      });
      setEditingItem(null);
      return;
    }

    if (editingItem.targetKind === 'choice') {
      if (editingItem.isQuestionFormula) {
        updateElement(editingItem.targetId, { choicesVisibleIf: newExpr || undefined } as Partial<SurveyElement>);
      } else if (editingItem.choiceId) {
        let targetEl: SurveyElement | undefined;
        for (const p of survey.pages) {
          const found = p.elements.find((e) => e.id === editingItem.targetId);
          if (found) {
            targetEl = found;
            break;
          }
        }
        if (targetEl && 'choices' in targetEl && Array.isArray((targetEl as { choices?: unknown[] }).choices)) {
          const updatedChoices = (targetEl as { choices: Array<{ id: string; visibleIf?: string }> }).choices.map((c) => {
            if (c.id === editingItem.choiceId) {
              return { ...c, visibleIf: newExpr || undefined };
            }
            return c;
          });
          updateElement(editingItem.targetId, { choices: updatedChoices } as Partial<SurveyElement>);
        }
      }
      setEditingItem(null);
      return;
    }

    if (editingItem.targetKind === 'question') {
      if (editingItem.category === 'question_visible') {
        updateElement(editingItem.targetId, { visibleIf: newExpr, visibleIfGroup: newGroup });
      } else if (editingItem.category === 'question_enable') {
        updateElement(editingItem.targetId, { enableIf: newExpr, enableIfGroup: newGroup });
      } else if (editingItem.category === 'question_required') {
        updateElement(editingItem.targetId, { requiredIf: newExpr, requiredIfGroup: newGroup });
      } else if (editingItem.category === 'question_reset') {
        updateElement(editingItem.targetId, { resetValueIf: newExpr, resetValueIfGroup: newGroup });
      }
    } else {
      const page = survey.pages.find((p) => p.id === editingItem.pageId);
      if (!page) return;

      if (editingItem.category === 'page_visible') {
        updatePage(editingItem.pageId, { visibleIf: newExpr, visibleIfGroup: newGroup });
      } else if (editingItem.category === 'page_branch') {
        const updatedRules = (page.branchRules || []).map((r) => {
          if (r.id === editingItem.ruleId) {
            return { ...r, expression: newExpr || '', expressionGroup: newGroup };
          }
          return r;
        });
        updatePage(editingItem.pageId, { branchRules: updatedRules });
      }
    }

    setEditingItem(null);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-zinc-50 dark:bg-zinc-950 overflow-hidden">
      {/* Top Banner / Dashboard Header */}
      <div className="p-4 sm:p-6 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shrink-0">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-[#fcf4f2] dark:bg-orange-950/70 text-[#e86f32] dark:text-[#f2854b] border border-[#f7d3c2] dark:border-orange-800/80">
                <GitBranch className="w-5 h-5" />
              </span>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <span>Ikhtisar & Manajemen Logika Survei</span>
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-[#fcf4f2] dark:bg-orange-900/60 text-[#e86f32] dark:text-[#f2854b] border border-[#f7d3c2]">
                    {stats.total} Aturan Aktif
                  </span>
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Semua aturan visibilitas, penguncian, kewajiban bersyarat, dan percabangan halaman di seluruh kuesioner.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#e86f32] hover:bg-[#d35e23] text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Aturan Logika Baru</span>
            </button>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2 mt-5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              selectedCategory === 'all'
                ? 'border-[#e86f32] bg-[#fcf4f2] dark:bg-orange-950/40 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 hover:border-zinc-300'
            }`}
          >
            <div className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Semua Aturan</div>
            <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.total}</div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('question_visible')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              selectedCategory === 'question_visible'
                ? 'border-[#e86f32] bg-[#fcf4f2] dark:bg-orange-950/40 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 hover:border-zinc-300'
            }`}
          >
            <div className="text-[10px] font-semibold text-[#e86f32] dark:text-[#f2854b] flex items-center gap-1 uppercase tracking-wider">
              <Eye className="w-3 h-3" /> Tampil
            </div>
            <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.visible}</div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('question_enable')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              selectedCategory === 'question_enable'
                ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/40 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 hover:border-zinc-300'
            }`}
          >
            <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 uppercase tracking-wider">
              <Lock className="w-3 h-3" /> Kunci
            </div>
            <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.enable}</div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('question_required')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              selectedCategory === 'question_required'
                ? 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/40 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 hover:border-zinc-300'
            }`}
          >
            <div className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1 uppercase tracking-wider">
              <Asterisk className="w-3 h-3" /> Wajib
            </div>
            <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.required}</div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('question_reset')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              selectedCategory === 'question_reset'
                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 hover:border-zinc-300'
            }`}
          >
            <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 uppercase tracking-wider">
              <RotateCcw className="w-3 h-3" /> Reset
            </div>
            <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.reset}</div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('page_logic')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              selectedCategory === 'page_logic'
                ? 'border-violet-500 bg-violet-50/50 dark:bg-violet-950/40 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 hover:border-zinc-300'
            }`}
          >
            <div className="text-[10px] font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1 uppercase tracking-wider">
              <GitBranch className="w-3 h-3" /> Cabang
            </div>
            <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.page}</div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('triggers')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              selectedCategory === 'triggers'
                ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/40 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 hover:border-zinc-300'
            }`}
          >
            <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 uppercase tracking-wider">
              <Zap className="w-3 h-3 text-amber-500 fill-amber-500" /> Pemicu
            </div>
            <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.triggers}</div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('calculated_values')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              selectedCategory === 'calculated_values'
                ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/40 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/40 hover:border-zinc-300'
            }`}
          >
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 uppercase tracking-wider">
              <Calculator className="w-3 h-3 text-emerald-500" /> Kalkulasi
            </div>
            <div className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.calcValues}</div>
          </button>
        </div>
      </div>

      {/* Main Content Area: Search, Filters & Cards List */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-6xl mx-auto space-y-4">
          {/* Search & Page Filter Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari target pertanyaan atau teks ekspresi..."
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32] shadow-2xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-zinc-400" />
              <select
                value={selectedPageFilter}
                onChange={(e) => setSelectedPageFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-[#e86f32] shadow-2xs cursor-pointer"
              >
                <option value="all">Semua Halaman ({survey.pages.length})</option>
                {survey.pages.map((p, idx) => (
                  <option key={p.id} value={p.id}>
                    Halaman {idx + 1}: {p.title || p.id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Rules List Cards */}
          {filteredItems.length === 0 ? (
            <div className="text-center py-16 px-4 border border-dashed rounded-2xl border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/40">
              <div className="w-12 h-12 rounded-full bg-[#fcf4f2] dark:bg-orange-950/60 text-[#e86f32] mx-auto flex items-center justify-center mb-3">
                <HelpCircle className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                {allItems.length === 0
                  ? 'Belum Ada Aturan Logika yang Dibuat'
                  : 'Tidak Ada Aturan yang Sesuai dengan Filter'}
              </h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto mt-1">
                {allItems.length === 0
                  ? 'Gunakan tombol di atas untuk menambahkan aturan visibilitas, penguncian pertanyaan, atau lompatan halaman.'
                  : 'Coba ubah kata kunci pencarian atau ganti filter kategori aturan.'}
              </p>
              {allItems.length === 0 && (
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="mt-4 px-4 py-2 text-xs font-semibold rounded-xl bg-[#e86f32] hover:bg-[#d35e23] text-white inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat Aturan Logika Pertama</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900 shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  {/* Left info */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Badge category */}
                      {item.category === 'question_visible' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#fcf4f2] dark:bg-orange-950/60 text-[#e86f32] dark:text-[#f2854b] border border-[#f7d3c2] dark:border-orange-900/50 flex items-center gap-1">
                          <Eye className="w-3 h-3 text-[#e86f32]" />
                          <span>
                            {item.targetKind === 'choice'
                              ? item.isQuestionFormula
                                ? 'Formula Visibilitas Pilihan'
                                : 'Tampilkan Pilihan Opsi'
                              : 'Tampilkan Pertanyaan'}
                          </span>
                        </span>
                      )}
                      {item.category === 'question_enable' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/50 flex items-center gap-1">
                          <Lock className="w-3 h-3 text-amber-500" />
                          <span>Kunci / Aktifkan Pertanyaan</span>
                        </span>
                      )}
                      {item.category === 'question_required' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/50 flex items-center gap-1">
                          <Asterisk className="w-3 h-3 text-rose-500" />
                          <span>Wajib Bersyarat</span>
                        </span>
                      )}
                      {item.category === 'question_reset' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-900/50 flex items-center gap-1">
                          <RotateCcw className="w-3 h-3 text-indigo-500" />
                          <span>Reset / Kosongkan Nilai</span>
                        </span>
                      )}
                      {item.category === 'page_visible' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-200/60 dark:border-teal-900/50 flex items-center gap-1">
                          <FileText className="w-3 h-3 text-teal-500" />
                          <span>Tampilkan Halaman</span>
                        </span>
                      )}
                      {item.category === 'page_branch' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-400 border border-violet-200/60 dark:border-violet-900/50 flex items-center gap-1">
                          <GitBranch className="w-3 h-3 text-violet-500" />
                          <span>
                            {item.branchAction === 'completeSurvey'
                              ? 'Selesaikan Survei (Screen-out)'
                              : item.branchAction === 'skipToQuestion'
                              ? 'Lompat ke Pertanyaan'
                              : 'Percabangan Lompat Halaman'}
                          </span>
                        </span>
                      )}
                      {item.category === 'trigger' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/50 flex items-center gap-1">
                          <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                          <span>
                            {item.triggerType === 'setvalue' && 'Pemicu: Isi Otomatis (SetValue)'}
                            {item.triggerType === 'copyvalue' && 'Pemicu: Salin Nilai (CopyValue)'}
                            {item.triggerType === 'runexpression' && 'Pemicu: Rumus Ekspresi (RunExpression)'}
                            {item.triggerType === 'resetvalue' && 'Pemicu: Hapus / Kosongkan Nilai (ResetValue)'}
                            {item.triggerType === 'complete' && 'Pemicu: Selesai Otomatis (Complete)'}
                            {item.triggerType === 'skiptrigger' && 'Pemicu: Lompat Pertanyaan (Skip)'}
                          </span>
                        </span>
                      )}
                      {item.category === 'calculated_value' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/50 flex items-center gap-1">
                          <Calculator className="w-3 h-3 text-emerald-500" />
                          <span>Kalkulasi Global (Calculated Value)</span>
                        </span>
                      )}

                      <span className="text-xs text-zinc-400">
                        di <strong>{item.pageTitle}</strong>
                      </span>
                    </div>

                    {/* Target details */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {item.targetKind === 'question'
                          ? 'Sasaran Pertanyaan:'
                          : item.targetKind === 'trigger'
                          ? 'Aksi Pemicu:'
                          : item.category === 'calculated_value'
                          ? 'Variabel Kalkulasi:'
                          : 'Sasaran Halaman:'}
                      </span>
                      <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        {item.targetTitle}
                      </span>
                      {item.targetName !== 'survey' && (
                        <code className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                          #{item.targetName}
                        </code>
                      )}
                    </div>

                    {/* Expression Box */}
                    <div className="pt-1">
                      <div className="inline-flex items-center gap-2 p-2 rounded-lg bg-zinc-950 text-emerald-400 font-mono text-xs max-w-full overflow-x-auto border border-zinc-800">
                        <Code2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        <span className="whitespace-pre">{item.expression}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-zinc-100 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => handleJumpToCanvas(item)}
                      title="Buka dan sorot elemen ini di Kanvas Designer"
                      className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Lihat di Kanvas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingItem(item)}
                      title="Edit aturan logika ini"
                      className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-[#fcf4f2] dark:hover:bg-orange-950/40 hover:text-[#e86f32] transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteRule(item)}
                      title="Hapus aturan logika ini"
                      className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Rule Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-800/40">
              <div className="flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#e86f32]" />
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Edit Aturan Logika: {editingItem.targetTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="text-xs text-zinc-500">
                Sesuaikan kondisi pemicu untuk aturan ini:
              </div>
              <StandaloneConditionEditor
                title="Kondisi Pemicu Logika"
                description="Tentukan kapan aturan ini akan dievaluasi true saat responden mengisi kuesioner."
                expression={editingItem.expression}
                expressionGroup={editingItem.expressionGroup}
                availableElements={allElements}
                onChange={(expr, grp) => {
                  setEditingItem({
                    ...editingItem,
                    expression: expr || '',
                    expressionGroup: grp,
                  });
                }}
              />
            </div>

            <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleSaveEdit(editingItem.expression, editingItem.expressionGroup)}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#e86f32] hover:bg-[#d35e23] text-white transition-colors"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Rule Modal */}
      {isCreateModalOpen && (
        <CreateLogicRuleModal
          survey={survey}
          allElements={allElements}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}
    </div>
  );
};

// Modal: Create New Rule from Logic Dashboard
const CreateLogicRuleModal: React.FC<{
  survey: SurveySchema;
  allElements: SurveyElement[];
  onClose: () => void;
}> = ({ survey, allElements, onClose }) => {
  const { updateElement, updatePage, addTrigger, addCalculatedValue } = useBuilderStore();

  const [ruleType, setRuleType] = useState<
    | 'visibleIf'
    | 'enableIf'
    | 'requiredIf'
    | 'resetValueIf'
    | 'pageVisible'
    | 'skipToPage'
    | 'skipToQuestion'
    | 'completeSurvey'
    | 'triggerSetValue'
    | 'triggerCopyValue'
    | 'triggerRunExpression'
    | 'triggerResetValue'
    | 'triggerComplete'
    | 'triggerSkip'
    | 'calculatedValue'
  >('visibleIf');

  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(
    allElements[0]?.id || ''
  );
  const [selectedPageId, setSelectedPageId] = useState<string>(
    survey.pages[0]?.id || ''
  );
  const [targetBranchPageId, setTargetBranchPageId] = useState<string>(
    survey.pages[1]?.id || survey.pages[0]?.id || ''
  );
  const [targetBranchQuestionName, setTargetBranchQuestionName] = useState<string>(
    allElements[0]?.name || ''
  );

  // Trigger-specific state
  const [triggerTargetName, setTriggerTargetName] = useState<string>(
    allElements[0]?.name || ''
  );
  const [triggerSetValue, setTriggerSetValue] = useState<string>('');
  const [triggerFromName, setTriggerFromName] = useState<string>(
    allElements[1]?.name || allElements[0]?.name || ''
  );
  const [triggerRunExpression, setTriggerRunExpression] = useState<string>('');
  const [triggerGotoName, setTriggerGotoName] = useState<string>(
    allElements[0]?.name || ''
  );

  // Calculated-value specific state
  const [calcName, setCalcName] = useState<string>('');
  const [calcExpression, setCalcExpression] = useState<string>('');
  const [calcIncludeResult, setCalcIncludeResult] = useState<boolean>(true);

  const [expression, setExpression] = useState<string>('');
  const [expressionGroup, setExpressionGroup] = useState<LogicConditionGroup | undefined>(undefined);

  const handleCreate = () => {
    if (ruleType === 'calculatedValue') {
      if (!calcName.trim() || !calcExpression.trim()) return;
      addCalculatedValue({
        id: `cv_${Date.now()}_${logicItemCounter++}`,
        name: calcName.trim(),
        expression: calcExpression.trim(),
        includeIntoResult: calcIncludeResult,
      });
      onClose();
      return;
    }

    if (!expression || !expression.trim()) return;

    if (
      ruleType === 'visibleIf' ||
      ruleType === 'enableIf' ||
      ruleType === 'requiredIf' ||
      ruleType === 'resetValueIf'
    ) {
      if (!selectedQuestionId) return;
      if (ruleType === 'visibleIf') {
        updateElement(selectedQuestionId, { visibleIf: expression, visibleIfGroup: expressionGroup });
      } else if (ruleType === 'enableIf') {
        updateElement(selectedQuestionId, { enableIf: expression, enableIfGroup: expressionGroup });
      } else if (ruleType === 'requiredIf') {
        updateElement(selectedQuestionId, { requiredIf: expression, requiredIfGroup: expressionGroup });
      } else if (ruleType === 'resetValueIf') {
        updateElement(selectedQuestionId, { resetValueIf: expression, resetValueIfGroup: expressionGroup });
      }
    } else if (ruleType === 'pageVisible') {
      if (!selectedPageId) return;
      updatePage(selectedPageId, { visibleIf: expression, visibleIfGroup: expressionGroup });
    } else if (ruleType === 'skipToPage' || ruleType === 'completeSurvey' || ruleType === 'skipToQuestion') {
      if (!selectedPageId) return;
      const page = survey.pages.find((p) => p.id === selectedPageId);
      if (!page) return;

      const newRule: PageBranchRule = {
        id: `branch_${logicItemCounter++}`,
        action: ruleType,
        targetPageId: ruleType === 'skipToPage' ? targetBranchPageId : undefined,
        targetQuestionName: ruleType === 'skipToQuestion' ? targetBranchQuestionName : undefined,
        expression,
        expressionGroup,
      };

      const updatedBranchRules = [...(page.branchRules || []), newRule];
      updatePage(selectedPageId, { branchRules: updatedBranchRules });
    } else if (ruleType === 'triggerSetValue') {
      if (!triggerTargetName) return;
      addTrigger({
        id: `tr_${Date.now()}_${logicItemCounter++}`,
        type: 'setvalue',
        setToName: triggerTargetName,
        setValue: triggerSetValue,
        expression,
        expressionGroup,
      });
    } else if (ruleType === 'triggerCopyValue') {
      if (!triggerTargetName || !triggerFromName) return;
      addTrigger({
        id: `tr_${Date.now()}_${logicItemCounter++}`,
        type: 'copyvalue',
        fromName: triggerFromName,
        setToName: triggerTargetName,
        expression,
        expressionGroup,
      });
    } else if (ruleType === 'triggerRunExpression') {
      if (!triggerTargetName || !triggerRunExpression) return;
      addTrigger({
        id: `tr_${Date.now()}_${logicItemCounter++}`,
        type: 'runexpression',
        setToName: triggerTargetName,
        runExpression: triggerRunExpression,
        expression,
        expressionGroup,
      });
    } else if (ruleType === 'triggerResetValue') {
      if (!triggerTargetName) return;
      addTrigger({
        id: `tr_${Date.now()}_${logicItemCounter++}`,
        type: 'resetvalue',
        setToName: triggerTargetName,
        expression,
        expressionGroup,
      });
    } else if (ruleType === 'triggerComplete') {
      addTrigger({
        id: `tr_${Date.now()}_${logicItemCounter++}`,
        type: 'complete',
        expression,
        expressionGroup,
      });
    } else if (ruleType === 'triggerSkip') {
      if (!triggerGotoName) return;
      addTrigger({
        id: `tr_${Date.now()}_${logicItemCounter++}`,
        type: 'skiptrigger',
        gotoName: triggerGotoName,
        expression,
        expressionGroup,
      });
    }

    onClose();
  };

  const isQuestionRule =
    ruleType === 'visibleIf' ||
    ruleType === 'enableIf' ||
    ruleType === 'requiredIf' ||
    ruleType === 'resetValueIf';
  const isTriggerRule = ruleType.startsWith('trigger');
  const isCalcValueRule = ruleType === 'calculatedValue';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-800/40">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#e86f32]" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Buat Aturan Logika Baru
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Step 1: Pick Action */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
              1. Pilih Jenis Tindakan / Aturan
            </label>
            <select
              value={ruleType}
              onChange={(e) =>
                setRuleType(
                  e.target.value as
                    | 'visibleIf'
                    | 'enableIf'
                    | 'requiredIf'
                    | 'resetValueIf'
                    | 'pageVisible'
                    | 'skipToPage'
                    | 'completeSurvey'
                    | 'triggerSetValue'
                    | 'triggerCopyValue'
                    | 'triggerRunExpression'
                    | 'triggerResetValue'
                    | 'triggerComplete'
                    | 'calculatedValue'
                )
              }
              className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
            >
              <optgroup label="Aturan Tingkat Pertanyaan">
                <option value="visibleIf">Tampilkan Pertanyaan Secara Bersyarat (visibleIf)</option>
                <option value="enableIf">Kunci Pertanyaan / Jadikan Read-Only (enableIf)</option>
                <option value="requiredIf">Wajibkan Menjawab Secara Bersyarat (requiredIf)</option>
                <option value="resetValueIf">Kosongkan Jawaban Secara Bersyarat (resetValueIf)</option>
              </optgroup>
              <optgroup label="Aturan Percabangan Halaman">
                <option value="pageVisible">Tampilkan Halaman Secara Bersyarat (page.visibleIf)</option>
                <option value="skipToPage">Lompat ke Halaman Tertentu (skipToPage)</option>
                <option value="skipToQuestion">Lompat ke Pertanyaan Tertentu (skipToQuestion)</option>
                <option value="completeSurvey">Selesaikan Kuesioner Awal / Screen-out (completeSurvey)</option>
              </optgroup>
              <optgroup label="Pemicu Otomatis Survei (Survey Triggers)">
                <option value="triggerSetValue">Pemicu: Isi Otomatis Jawaban (SetValue)</option>
                <option value="triggerCopyValue">Pemicu: Salin Nilai Antar Pertanyaan (CopyValue)</option>
                <option value="triggerRunExpression">Pemicu: Hitung Rumus Matematika / Ekspresi (RunExpression)</option>
                <option value="triggerResetValue">Pemicu: Hapus / Kosongkan Jawaban (ResetValue)</option>
                <option value="triggerComplete">Pemicu: Selesaikan Kuesioner Otomatis (Complete)</option>
                <option value="triggerSkip">Pemicu: Lompat ke Pertanyaan Tertentu (skiptrigger)</option>
              </optgroup>
              <optgroup label="Variabel Kalkulasi Global">
                <option value="calculatedValue">Variabel Perhitungan Global (Calculated Value)</option>
              </optgroup>
            </select>
          </div>

          {/* Step 2: Target Question, Page, or Trigger Configuration */}
          {isQuestionRule && (
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                2. Pilih Pertanyaan Sasaran
              </label>
              <select
                value={selectedQuestionId}
                onChange={(e) => setSelectedQuestionId(e.target.value)}
                className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
              >
                {allElements.map((el) => (
                  <option key={el.id} value={el.id}>
                    #{el.name}: {el.title || 'Pertanyaan Tanpa Judul'} ({el.type})
                  </option>
                ))}
              </select>
            </div>
          )}

          {!isQuestionRule && !isTriggerRule && !isCalcValueRule && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  2. Pilih Halaman Tempat Aturan Berjalan
                </label>
                <select
                  value={selectedPageId}
                  onChange={(e) => setSelectedPageId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                >
                  {survey.pages.map((p, idx) => (
                    <option key={p.id} value={p.id}>
                      Halaman {idx + 1}: {p.title || p.id}
                    </option>
                  ))}
                </select>
              </div>

              {ruleType === 'skipToPage' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Halaman Tujuan Lompatan:
                  </label>
                  <select
                    value={targetBranchPageId}
                    onChange={(e) => setTargetBranchPageId(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                  >
                    {survey.pages
                      .filter((p) => p.id !== selectedPageId)
                      .map((p, idx) => (
                        <option key={p.id} value={p.id}>
                          {p.title || `Halaman ${idx + 1}`}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {ruleType === 'skipToQuestion' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Pertanyaan Tujuan Lompatan:
                  </label>
                  <select
                    value={targetBranchQuestionName}
                    onChange={(e) => setTargetBranchQuestionName(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                  >
                    {allElements.map((el) => (
                      <option key={el.id} value={el.name}>
                        #{el.name}: {el.title || el.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Calculated Value Configuration */}
          {isCalcValueRule && (
            <div className="space-y-3 p-3.5 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20">
              <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-emerald-500" />
                <span>Konfigurasi Variabel Kalkulasi Global (Calculated Value)</span>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Nama Variabel (Identifier):
                </label>
                <input
                  type="text"
                  value={calcName}
                  onChange={(e) => setCalcName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                  placeholder="Contoh: totalSkor, usiaResponden, statusKelayakan"
                  className="w-full text-xs px-3 py-2 font-mono border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
                <span className="text-[10px] text-zinc-400 mt-0.5 block">
                  Dapat dirujuk di seluruh survei menggunakan tanda kurung kurawal <code>&#123;{calcName || 'nama_variabel'}&#125;</code>.
                </span>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Rumus Formula Kalkulasi:
                </label>
                <input
                  type="text"
                  value={calcExpression}
                  onChange={(e) => setCalcExpression(e.target.value)}
                  placeholder="Contoh: sum({skor1}, {skor2}) atau iif({usia} >= 18, 'Dewasa', 'Remaja')"
                  className="w-full text-xs px-3 py-2 font-mono border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
                <span className="text-[10px] text-zinc-400 mt-0.5 block">
                  Mendukung fungsi bawaan: <code>iif()</code>, <code>sum()</code>, <code>avg()</code>, <code>min()</code>, <code>max()</code>, <code>count()</code>, <code>age()</code>, <code>today()</code>, <code>dateAdd()</code>, <code>diffDays()</code>.
                </span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="calcIncludeResult"
                  checked={calcIncludeResult}
                  onChange={(e) => setCalcIncludeResult(e.target.checked)}
                  className="rounded text-[#e86f32] focus:ring-[#e86f32]"
                />
                <label htmlFor="calcIncludeResult" className="text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  Sertakan nilai hasil kalkulasi ke dalam payload data jawaban survei (includeIntoResult)
                </label>
              </div>
            </div>
          )}

          {isTriggerRule && (
            <div className="space-y-3 p-3.5 rounded-xl border border-amber-200/60 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/20">
              <div className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>Konfigurasi Aksi Pemicu (Trigger Action)</span>
              </div>

              {ruleType === 'triggerSetValue' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Pertanyaan Sasaran yang Akan Diisi:
                    </label>
                    <select
                      value={triggerTargetName}
                      onChange={(e) => setTriggerTargetName(e.target.value)}
                      className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    >
                      {allElements.map((el) => (
                        <option key={el.id} value={el.name}>
                          #{el.name}: {el.title || el.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Nilai yang Diisikan Otomatis:
                    </label>
                    <input
                      type="text"
                      value={triggerSetValue}
                      onChange={(e) => setTriggerSetValue(e.target.value)}
                      placeholder="Contoh: ya, false, 0, atau teks tertentu"
                      className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    />
                  </div>
                </div>
              )}

              {ruleType === 'triggerCopyValue' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Salin Jawaban Dari Pertanyaan Sumber:
                    </label>
                    <select
                      value={triggerFromName}
                      onChange={(e) => setTriggerFromName(e.target.value)}
                      className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    >
                      {allElements.map((el) => (
                        <option key={el.id} value={el.name}>
                          #{el.name}: {el.title || el.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Tempelkan Jawaban Ke Pertanyaan Sasaran:
                    </label>
                    <select
                      value={triggerTargetName}
                      onChange={(e) => setTriggerTargetName(e.target.value)}
                      className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    >
                      {allElements
                        .filter((el) => el.name !== triggerFromName)
                        .map((el) => (
                          <option key={el.id} value={el.name}>
                            #{el.name}: {el.title || el.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              )}

              {ruleType === 'triggerRunExpression' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Pertanyaan Sasaran Penampung Hasil:
                    </label>
                    <select
                      value={triggerTargetName}
                      onChange={(e) => setTriggerTargetName(e.target.value)}
                      className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    >
                      {allElements.map((el) => (
                        <option key={el.id} value={el.name}>
                          #{el.name}: {el.title || el.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Rumus / Formula Ekspresi yang Dihitung:
                    </label>
                    <input
                      type="text"
                      value={triggerRunExpression}
                      onChange={(e) => setTriggerRunExpression(e.target.value)}
                      placeholder="Contoh: {biaya_transportasi} * 1.11 atau {q1} + {q2}"
                      className="w-full text-xs px-3 py-2 font-mono border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    />
                    <span className="text-[10px] text-zinc-400 mt-0.5 block">
                      Gunakan kurung kurawal nama variabel <code>{`{nama_pertanyaan}`}</code> untuk merujuk pada nilai isian.
                    </span>
                  </div>
                </div>
              )}

              {ruleType === 'triggerResetValue' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Pertanyaan Sasaran yang Akan Dihapus/Dikosongkan Jawabannya:
                    </label>
                    <select
                      value={triggerTargetName}
                      onChange={(e) => setTriggerTargetName(e.target.value)}
                      className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    >
                      {allElements.map((el) => (
                        <option key={el.id} value={el.name}>
                          #{el.name}: {el.title || el.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {ruleType === 'triggerComplete' && (
                <div className="text-xs text-amber-700 dark:text-amber-400">
                  Ketika kondisi di bawah terpenuhi, survei akan langsung diselesaikan (Submitted) otomatis tanpa harus mengklik tombol Selesai di halaman akhir.
                </div>
              )}

              {ruleType === 'triggerSkip' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Pertanyaan Sasaran yang Langsung Dituju:
                    </label>
                    <select
                      value={triggerGotoName}
                      onChange={(e) => setTriggerGotoName(e.target.value)}
                      className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                    >
                      {allElements.map((el) => (
                        <option key={el.id} value={el.name}>
                          #{el.name}: {el.title || el.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Condition Editor (Not shown for pure calculated value) */}
          {!isCalcValueRule && (
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                {isTriggerRule ? 'Kondisi Pemicu (Kapan aksi pemicu ini aktif):' : '3. Susun Kondisi Logika Pemicu:'}
              </label>
              <StandaloneConditionEditor
                title="Kondisi Pemicu"
                description="Aturan akan aktif saat kondisi di bawah ini bernilai true."
                expression={expression}
                expressionGroup={expressionGroup}
                availableElements={allElements}
                onChange={(expr, grp) => {
                  setExpression(expr || '');
                  setExpressionGroup(grp);
                }}
              />
            </div>
          )}
        </div>

        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={
              isCalcValueRule
                ? !calcName.trim() || !calcExpression.trim()
                : !expression.trim() ||
                  (ruleType === 'triggerRunExpression' && !triggerRunExpression.trim())
            }
            onClick={handleCreate}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#e86f32] hover:bg-[#d35e23] disabled:opacity-40 text-white transition-colors shadow-xs"
          >
            {isCalcValueRule ? 'Simpan Variabel Kalkulasi' : 'Terapkan Aturan'}
          </button>
        </div>
      </div>
    </div>
  );
};
