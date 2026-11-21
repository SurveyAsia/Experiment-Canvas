// modules/survey-builder/components/modals/PreviewModal.tsx
'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Send,
  Star,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Lock,
  GitBranch,
  ExternalLink,
  Code,
} from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import {
  SurveySchema,
  SurveyElement,
  SurveyPage,
  ChoiceQuestionElement,
  RatingQuestionElement,
  RegionQuestionElement,
  MatrixQuestionElement,
  MatrixDropdownQuestionElement,
  MatrixDynamicQuestionElement,
  FileQuestionElement,
  RankingQuestionElement,
  BooleanQuestionElement,
  MultipleTextQuestionElement,
  SliderQuestionElement,
  TagboxQuestionElement,
  ImagePickerQuestionElement,
  SignatureQuestionElement,
  ExpressionQuestionElement,
  HtmlQuestionElement,
  ImagePresentationElement,
  PanelElement,
  PanelDynamicElement,
  SurveyCalculatedValue,
} from '@/types/survey';
import {
  evaluateExpression,
  evaluateCalculation,
  evaluateCalculatedValues,
  isChoiceVisible,
  isChoiceEnabled,
  isValueEmpty,
} from '@/lib/expression-engine/evaluator';
import { interpolateText } from '@/lib/expression-engine/textPiping';
import { evaluateSurveyTriggers } from '@/lib/expression-engine/triggerEngine';
import {
  RegionHierarchyInput,
  RegionSelectionValue,
} from '@/modules/survey-components/RegionHierarchyInput';
import {
  MatrixQuestionInput,
  MatrixValue,
} from '@/modules/survey-components/MatrixQuestionInput';
import {
  MatrixDropdownInput,
  MatrixDropdownValue,
} from '@/modules/survey-components/MatrixDropdownInput';
import {
  MatrixDynamicInput,
  MatrixDynamicValue,
} from '@/modules/survey-components/MatrixDynamicInput';
import {
  FileUploadInput,
  UploadedFileItem,
} from '@/modules/survey-components/FileUploadInput';
import { RankingQuestionInput } from '@/modules/survey-components/RankingQuestionInput';
import { BooleanQuestionInput } from '@/modules/survey-components/BooleanQuestionInput';
import {
  MultipleTextInput,
  MultipleTextValue,
} from '@/modules/survey-components/MultipleTextInput';
import { SliderQuestionInput } from '@/modules/survey-components/SliderQuestionInput';
import { TagboxQuestionInput } from '@/modules/survey-components/TagboxQuestionInput';
import {
  ImagePickerQuestionInput,
  ImagePickerValue,
} from '@/modules/survey-components/ImagePickerQuestionInput';
import { SignaturePadInput } from '@/modules/survey-components/SignaturePadInput';
import { ExpressionInput } from '@/modules/survey-components/ExpressionInput';
import { HtmlContentElement } from '@/modules/survey-components/HtmlContentElement';
import { ImagePresentationInput } from '@/modules/survey-components/ImagePresentationInput';
import { PanelContainer } from '@/modules/survey-components/PanelContainer';
import {
  PanelDynamicInput,
  PanelDynamicValue,
} from '@/modules/survey-components/PanelDynamicInput';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AnswerValue =
  | string
  | number
  | boolean
  | string[]
  | RegionSelectionValue
  | MatrixValue
  | MatrixDropdownValue
  | MatrixDynamicValue
  | PanelDynamicValue
  | UploadedFileItem[]
  | ImagePickerValue
  | Record<string, unknown>
  | Record<string, unknown>[]
  | undefined;

/**
 * Safely compares two values, handling primitives, NaN, and arrays to prevent infinite re-render loops.
 */
function isSameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, idx) => Object.is(item, b[idx]));
  }
  return false;
}

/**
 * Automatically purges answers of questions that have become invisible,
 * either by question-level visibleIf or by page-level visibleIf.
 * (SurveyJS clearInvisibleValues standard)
 */
function cleanInvisibleAnswers(
  allPages: SurveyPage[],
  currentAnswers: Record<string, AnswerValue>,
  calculatedValues?: SurveyCalculatedValue[]
): Record<string, AnswerValue> {
  const flattenElements = (els: SurveyElement[]): SurveyElement[] => {
    const list: SurveyElement[] = [];
    for (const el of els) {
      list.push(el);
      if (el.type === 'panel') {
        list.push(...flattenElements((el as PanelElement).elements || []));
      }
    }
    return list;
  };

  const cleaned: Record<string, AnswerValue> = { ...currentAnswers };
  let hasChanged = true;
  let iterations = 0;
  let didChange = false;

  while (hasChanged && iterations < 10) {
    hasChanged = false;
    iterations++;

    const currentCalculations = evaluateCalculatedValues(
      calculatedValues,
      cleaned as Record<string, unknown>
    );
    const evalContext = { ...cleaned, ...currentCalculations } as Record<string, unknown>;

    for (const page of allPages) {
      const isPageVisible = page.visibleIf
        ? evaluateExpression(page.visibleIf, evalContext)
        : true;

      const elementsInPage = flattenElements(page.elements);

      for (const el of elementsInPage) {
        // If entire page is hidden, purge its answers
        if (!isPageVisible && cleaned[el.name] !== undefined) {
          delete cleaned[el.name];
          hasChanged = true;
          didChange = true;
          continue;
        }

        // If question itself has visibleIf and is hidden
        if (el.visibleIf && cleaned[el.name] !== undefined) {
          const isVisible = evaluateExpression(el.visibleIf, evalContext);
          if (!isVisible) {
            delete cleaned[el.name];
            hasChanged = true;
            didChange = true;
            continue;
          }
        }

        // SurveyJS resetValueIf: clear value if condition met
        if (el.resetValueIf && cleaned[el.name] !== undefined) {
          const shouldReset = evaluateExpression(el.resetValueIf, evalContext);
          if (shouldReset) {
            delete cleaned[el.name];
            hasChanged = true;
            didChange = true;
            continue;
          }
        }

        // SurveyJS setValueIf: set value if condition met
        if (el.setValueIf && el.setValueExpression) {
          const shouldSet = evaluateExpression(el.setValueIf, evalContext);
          if (shouldSet) {
            const computedVal = evaluateCalculation(el.setValueExpression, evalContext) as AnswerValue;
            if (computedVal !== undefined && !isSameValue(cleaned[el.name], computedVal)) {
              cleaned[el.name] = computedVal;
              hasChanged = true;
              didChange = true;
            }
          }
        }

        // SurveyJS choicesVisibleIf / choice.visibleIf: clean choices that have become invisible
        if (
          (el.type === 'radio' || el.type === 'dropdown') &&
          cleaned[el.name] !== undefined &&
          'choices' in el &&
          Array.isArray(el.choices)
        ) {
          const choiceEl = el as ChoiceQuestionElement;
          const matchingChoice = choiceEl.choices.find((c) => c.value === cleaned[el.name]);
          if (
            matchingChoice &&
            !isChoiceVisible(matchingChoice, choiceEl.choicesVisibleIf, evalContext)
          ) {
            delete cleaned[el.name];
            hasChanged = true;
            didChange = true;
          }
        }

        if (
          (el.type === 'checkbox' || el.type === 'tagbox' || el.type === 'ranking') &&
          Array.isArray(cleaned[el.name]) &&
          'choices' in el &&
          Array.isArray(el.choices)
        ) {
          const choiceEl = el as ChoiceQuestionElement | TagboxQuestionElement | RankingQuestionElement;
          const currentArr = cleaned[el.name] as string[];
          const filteredArr = currentArr.filter((val) => {
            const ch = choiceEl.choices.find((c) => c.value === val);
            return ch ? isChoiceVisible(ch, choiceEl.choicesVisibleIf, evalContext) : true;
          });
          if (filteredArr.length !== currentArr.length) {
            if (filteredArr.length === 0) {
              delete cleaned[el.name];
            } else {
              cleaned[el.name] = filteredArr;
            }
            hasChanged = true;
            didChange = true;
          }
        }

        if (
          el.type === 'imagepicker' &&
          cleaned[el.name] !== undefined &&
          'choices' in el &&
          Array.isArray(el.choices)
        ) {
          const imgEl = el as ImagePickerQuestionElement;
          if (imgEl.multiSelect && Array.isArray(cleaned[el.name])) {
            const currentArr = cleaned[el.name] as string[];
            const filteredArr = currentArr.filter((val) => {
              const ch = imgEl.choices.find((c) => c.value === val);
              return ch ? isChoiceVisible(ch, imgEl.choicesVisibleIf, evalContext) : true;
            });
            if (filteredArr.length !== currentArr.length) {
              if (filteredArr.length === 0) {
                delete cleaned[el.name];
              } else {
                cleaned[el.name] = filteredArr;
              }
              hasChanged = true;
              didChange = true;
            }
          } else {
            const matchingChoice = imgEl.choices.find((c) => c.value === cleaned[el.name]);
            if (
              matchingChoice &&
              !isChoiceVisible(matchingChoice, imgEl.choicesVisibleIf, evalContext)
            ) {
              delete cleaned[el.name];
              hasChanged = true;
              didChange = true;
            }
          }
        }
      }
    }
  }

  return didChange ? cleaned : currentAnswers;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({ isOpen, onClose }) => {
  const { survey } = useBuilderStore();
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [pageHistory, setPageHistory] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [completedByBranch, setCompletedByBranch] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showPayloadJson, setShowPayloadJson] = useState(false);

  const primaryColor = survey.theme?.primaryColor || '#e86f32';

  // Evaluate global calculated values (SurveyJS Standard)
  const calculatedMap = useMemo(() => {
    return evaluateCalculatedValues(survey.calculatedValues, answers as Record<string, unknown>);
  }, [survey.calculatedValues, answers]);

  const combinedAnswers = useMemo(() => {
    return { ...answers, ...calculatedMap } as Record<string, AnswerValue>;
  }, [answers, calculatedMap]);

  // Prepared final submission payload including calculated values
  const finalResults = useMemo(() => {
    const result: Record<string, unknown> = { ...answers };
    if (Array.isArray(survey.calculatedValues)) {
      for (const cv of survey.calculatedValues) {
        if (cv.includeIntoResult !== false && calculatedMap[cv.name] !== undefined) {
          result[cv.name] = calculatedMap[cv.name];
        }
      }
    }
    return result;
  }, [answers, survey.calculatedValues, calculatedMap]);

  // Determine completed HTML
  let thankYouHtml = survey.completedHtml;
  if (Array.isArray(survey.completedHtmlOnCondition)) {
    for (const cond of survey.completedHtmlOnCondition) {
      if (
        cond.expression &&
        evaluateExpression(cond.expression, combinedAnswers as Record<string, unknown>)
      ) {
        thankYouHtml = cond.html;
        break;
      }
    }
  }
  const renderedCompletedHtml = thankYouHtml
    ? interpolateText(thankYouHtml, combinedAnswers as Record<string, unknown>, survey)
    : null;

  const isWizard = survey.navigationMode === 'wizard';
  const totalPages = survey.pages.length;
  const currentPage = survey.pages[currentPageIndex] || survey.pages[0];
  const allSurveyElements = survey.pages.flatMap((p) => p.elements);

  const handleAnswerChange = useCallback(
    (name: string, value: AnswerValue) => {
      // Clear validation error if answered
      setErrors((prev) => {
        if (!prev[name]) return prev;
        const next = { ...prev };
        delete next[name];
        return next;
      });

      setAnswers((prev) => {
        if (isSameValue(prev[name], value)) return prev; // Avoid unnecessary re-render loop
        let updated: Record<string, AnswerValue> = {
          ...prev,
          [name]: value,
        };

        // 1. SurveyJS: clearInvisibleValues & resetValueIf / setValueIf
        updated = cleanInvisibleAnswers(survey.pages, updated, survey.calculatedValues);

        // 2. Evaluate SurveyJS Triggers (setvalue, copyvalue, resetvalue, runexpression, complete)
        if (survey.triggers && survey.triggers.length > 0) {
          const workingCalc = evaluateCalculatedValues(
            survey.calculatedValues,
            updated as Record<string, unknown>
          );
          const triggerContext = { ...updated, ...workingCalc };
          const triggerResult = evaluateSurveyTriggers(
            survey.triggers,
            triggerContext
          );
          if (triggerResult.hasChanged) {
            const updatedRaw: Record<string, AnswerValue> = {};
            for (const [k, v] of Object.entries(triggerResult.updatedAnswers)) {
              if (!(k in workingCalc)) {
                updatedRaw[k] = v as AnswerValue;
              }
            }
            updated = cleanInvisibleAnswers(
              survey.pages,
              updatedRaw,
              survey.calculatedValues
            );
          }
          if (triggerResult.shouldComplete) {
            setCompletedByBranch(true);
            setSubmitted(true);
          }
          if (triggerResult.skipToQuestion) {
            const targetQName = triggerResult.skipToQuestion;
            let targetPageIndex = -1;
            let targetQuestionId: string | undefined;
            for (let pi = 0; pi < survey.pages.length; pi++) {
              const p = survey.pages[pi];
              const foundEl = p.elements.find((el) => el.name === targetQName);
              if (foundEl) {
                targetPageIndex = pi;
                targetQuestionId = foundEl.id;
                break;
              }
            }
            if (targetPageIndex !== -1) {
              if (isWizard && targetPageIndex !== currentPageIndex) {
                setPageHistory((prev) => [...prev, currentPageIndex]);
                setCurrentPageIndex(targetPageIndex);
              }
              if (targetQuestionId) {
                setTimeout(() => {
                  const domEl = document.getElementById(`runner-q-${targetQuestionId}`);
                  if (domEl) {
                    domEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    domEl.classList.add('ring-2', 'ring-[#e86f32]', 'shadow-md');
                    setTimeout(() => domEl.classList.remove('ring-2', 'ring-[#e86f32]', 'shadow-md'), 2500);
                  }
                }, 120);
              }
            }
          }
        }

        return updated;
      });
    },
    [survey, isWizard, currentPageIndex]
  );

  const handleReset = () => {
    setAnswers({});
    setErrors({});
    setCurrentPageIndex(0);
    setPageHistory([]);
    setCompletedByBranch(false);
    setSubmitted(false);
  };

  const validateElements = (elements: SurveyElement[]): boolean => {
    const newErrors: Record<string, string> = {};

    const checkElement = (el: SurveyElement) => {
      const isVisible = evaluateExpression(el.visibleIf, combinedAnswers as Record<string, unknown>);
      if (!isVisible) return;

      const isRequired =
        el.isRequired ||
        (el.requiredIf ? evaluateExpression(el.requiredIf, combinedAnswers as Record<string, unknown>) : false);

      if (isRequired && el.type !== 'html' && el.type !== 'image' && el.type !== 'expression') {
        const val = combinedAnswers[el.name];
        if (isValueEmpty(val)) {
          newErrors[el.name] = 'Pertanyaan ini wajib dijawab.';
        }
      }

      if (el.type === 'panel') {
        const panelEl = el as PanelElement;
        panelEl.elements?.forEach(checkElement);
      }
    };

    elements.forEach(checkElement);

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextPage = () => {
    if (!currentPage) return;
    if (!validateElements(currentPage.elements)) return;

    // Check Page Branching Rules (Skip Logic)
    if (currentPage.branchRules && currentPage.branchRules.length > 0) {
      for (const rule of currentPage.branchRules) {
        const isMet = rule.expression
          ? evaluateExpression(rule.expression, combinedAnswers as Record<string, unknown>)
          : false;

        if (isMet) {
          if (rule.action === 'completeSurvey') {
            setCompletedByBranch(true);
            setSubmitted(true);
            return;
          }

          if (rule.action === 'skipToPage' && rule.targetPageId) {
            const targetIndex = survey.pages.findIndex((p) => p.id === rule.targetPageId);
            if (targetIndex !== -1) {
              const targetPage = survey.pages[targetIndex];
              const isTargetVisible = targetPage.visibleIf
                ? evaluateExpression(targetPage.visibleIf, combinedAnswers as Record<string, unknown>)
                : true;

              if (isTargetVisible) {
                setPageHistory((prev) => [...prev, currentPageIndex]);
                setCurrentPageIndex(targetIndex);
                return;
              }
            }
          }

          if (rule.action === 'skipToQuestion' && rule.targetQuestionName) {
            let targetPageIndex = -1;
            let targetQuestionId: string | undefined;
            for (let pi = 0; pi < survey.pages.length; pi++) {
              const p = survey.pages[pi];
              const foundEl = p.elements.find((el) => el.name === rule.targetQuestionName);
              if (foundEl) {
                targetPageIndex = pi;
                targetQuestionId = foundEl.id;
                break;
              }
            }
            if (targetPageIndex !== -1) {
              setPageHistory((prev) => [...prev, currentPageIndex]);
              setCurrentPageIndex(targetPageIndex);
              if (targetQuestionId) {
                setTimeout(() => {
                  const domEl = document.getElementById(`runner-q-${targetQuestionId}`);
                  if (domEl) {
                    domEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    domEl.classList.add('ring-2', 'ring-[#e86f32]', 'shadow-md');
                    setTimeout(() => domEl.classList.remove('ring-2', 'ring-[#e86f32]', 'shadow-md'), 2500);
                  }
                }, 120);
              }
              return;
            }
          }
        }
      }
    }

    // Normal progression: find next visible page
    let nextIndex = currentPageIndex + 1;
    while (
      nextIndex < totalPages &&
      survey.pages[nextIndex].visibleIf &&
      !evaluateExpression(survey.pages[nextIndex].visibleIf, combinedAnswers as Record<string, unknown>)
    ) {
      nextIndex++;
    }

    if (nextIndex < totalPages) {
      setPageHistory((prev) => [...prev, currentPageIndex]);
      setCurrentPageIndex(nextIndex);
    } else {
      setSubmitted(true);
    }
  };

  const handlePrevPage = () => {
    if (pageHistory.length > 0) {
      const prevIndex = pageHistory[pageHistory.length - 1];
      setPageHistory((prev) => prev.slice(0, -1));
      setCurrentPageIndex(prevIndex);
    } else {
      setCurrentPageIndex((prev) => Math.max(0, prev - 1));
    }
  };

  const handleSubmit = () => {
    const elementsToValidate = isWizard
      ? currentPage?.elements || []
      : allSurveyElements;

    if (validateElements(elementsToValidate)) {
      setSubmitted(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 select-none">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/70 dark:bg-zinc-800/40">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                Mode Preview Responden
              </span>
              <span className="text-xs text-zinc-400">
                ({isWizard ? 'Multi-page Wizard' : 'Single Page Scroll'})
              </span>
              <span
                className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/50 hidden sm:inline-block"
                title="Jawaban pada pertanyaan yang disembunyikan otomatis dihapus dari state jawaban (Standar SurveyJS)"
              >
                clearInvisibleValues: On
              </span>
            </div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {survey.title}
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleReset}
              title="Reset Jawaban"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div
          className="flex-1 overflow-y-auto p-6"
          style={{ fontFamily: survey.theme?.fontFamily || 'Inter' }}
        >
          {submitted ? (
            <div className="py-8 space-y-6 max-w-xl mx-auto">
              {completedByBranch && (
                <div className="text-center">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-xs font-semibold border border-amber-200 dark:border-amber-900/40">
                    <GitBranch className="w-3.5 h-3.5 text-amber-500" />
                    <span>Selesai Awal oleh Aturan Percabangan (completeSurvey)</span>
                  </span>
                </div>
              )}

              {/* Thank You Page HTML Rendering */}
              {survey.showCompletedPage !== false && (
                <div className="p-2 sm:p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
                  {renderedCompletedHtml ? (
                    <div
                      dangerouslySetInnerHTML={{
                        __html: renderedCompletedHtml,
                      }}
                    />
                  ) : (
                    <div className="text-center py-6 space-y-3">
                      <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <h4 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                        Survei Berhasil Dikirim!
                      </h4>
                      <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                        Terima kasih, tanggapan Anda telah berhasil tersimpan di sistem kami.
                      </p>
                    </div>
                  )}

                  {/* Optional Redirection Link Button */}
                  {survey.navigateToUrl && (
                    <div className="text-center pt-4 pb-2 border-t border-zinc-100 dark:border-zinc-800 mt-4">
                      <a
                        href={survey.navigateToUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ backgroundColor: primaryColor }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity"
                      >
                        <span>Lanjutkan ke Halaman Resmi</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Developer / Tester JSON Answer Payload Accordion */}
              <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-zinc-50/50 dark:bg-zinc-850/40">
                <button
                  type="button"
                  onClick={() => setShowPayloadJson(!showPayloadJson)}
                  className="w-full p-3 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <Code className="w-3.5 h-3.5 text-zinc-500" />
                    <span>Lihat Payload Data Jawaban Responden (JSON)</span>
                  </span>
                  <span>{showPayloadJson ? 'Sembunyikan ▲' : 'Buka ▼'}</span>
                </button>
                {showPayloadJson && (
                  <div className="p-3 bg-zinc-950 font-mono text-xs text-emerald-400 overflow-x-auto max-h-60 border-t border-zinc-800">
                    <pre>{JSON.stringify(finalResults, null, 2)}</pre>
                  </div>
                )}
              </div>

              <div className="text-center">
                <button
                  onClick={handleReset}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  Isi Ulang Survei
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Wizard Mode: Render current page only */}
              {isWizard && currentPage && (
                <div className="space-y-6">
                  {/* Page header */}
                  <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#e86f32]">
                      Halaman {currentPageIndex + 1} dari {totalPages}
                    </span>
                    <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-1">
                      {interpolateText(currentPage.title, combinedAnswers as Record<string, unknown>, survey)}
                    </h2>
                    {currentPage.description && (
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {interpolateText(currentPage.description, combinedAnswers as Record<string, unknown>, survey)}
                      </p>
                    )}
                  </div>

                  {/* Elements of current page */}
                  <div className="space-y-5">
                    {currentPage.elements.map((el, elIdx) => {
                      const isVisible = evaluateExpression(el.visibleIf, combinedAnswers as Record<string, unknown>);
                      if (!isVisible) return null;

                      return (
                        <RunnerQuestionItem
                          key={el.id || el.name || `el-${elIdx}`}
                          element={el}
                          value={answers[el.name]}
                          answers={combinedAnswers}
                          survey={survey}
                          error={errors[el.name]}
                          onAnswerChange={handleAnswerChange}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Scroll Mode: Render all visible pages with dividers */}
              {!isWizard && (
                <div className="space-y-8">
                  {survey.pages.map((page, pIdx) => {
                    const isPageVisible = page.visibleIf
                      ? evaluateExpression(page.visibleIf, combinedAnswers as Record<string, unknown>)
                      : true;
                    if (!isPageVisible) return null;

                    return (
                      <div key={page.id || `page-${page.name || pIdx}`} className="space-y-5">
                        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-2">
                          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                            {pIdx + 1}. {interpolateText(page.title, combinedAnswers as Record<string, unknown>, survey)}
                          </h3>
                          {page.description && (
                            <p className="text-xs text-zinc-500 mt-0.5">
                              {interpolateText(page.description, combinedAnswers as Record<string, unknown>, survey)}
                            </p>
                          )}
                        </div>

                        <div className="space-y-5">
                          {page.elements.map((el, elIdx) => {
                            const isVisible = evaluateExpression(el.visibleIf, combinedAnswers as Record<string, unknown>);
                            if (!isVisible) return null;

                            return (
                              <RunnerQuestionItem
                                key={el.id || el.name || `el-${elIdx}`}
                                element={el}
                                value={answers[el.name]}
                                answers={combinedAnswers}
                                survey={survey}
                                error={errors[el.name]}
                                onAnswerChange={handleAnswerChange}
                              />
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Validation Alert Banner */}
              {Object.keys(errors).length > 0 && (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span className="font-medium">
                    Terdapat pertanyaan wajib yang belum dijawab. Harap lengkapi pertanyaan yang bertanda merah.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        {!submitted && (
          <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900 flex items-center justify-between">
            {isWizard ? (
              <>
                <button
                  type="button"
                  disabled={pageHistory.length === 0 && currentPageIndex === 0}
                  onClick={handlePrevPage}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Sebelumnya
                </button>

                {currentPageIndex < totalPages - 1 ? (
                  <button
                    type="button"
                    onClick={handleNextPage}
                    style={{ backgroundColor: primaryColor }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg text-white flex items-center gap-1 hover:opacity-90 transition-opacity shadow-xs"
                  >
                    Selanjutnya <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    style={{ backgroundColor: primaryColor }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg text-white flex items-center gap-1.5 hover:opacity-90 transition-opacity shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" /> Kirim Survei
                  </button>
                )}
              </>
            ) : (
              <div className="w-full flex justify-end">
                <button
                  type="button"
                  onClick={handleSubmit}
                  style={{ backgroundColor: primaryColor }}
                  className="px-5 py-2 text-xs font-semibold rounded-lg text-white flex items-center gap-1.5 hover:opacity-90 transition-opacity shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" /> Kirim Survei
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Sub-component: Runner Question Renderer
const RunnerQuestionItem: React.FC<{
  element: SurveyElement;
  value: AnswerValue;
  answers: Record<string, AnswerValue>;
  survey?: SurveySchema;
  error?: string;
  onAnswerChange: (name: string, value: AnswerValue) => void;
  onChange?: (value: AnswerValue) => void;
}> = ({ element, value, answers, survey, error, onAnswerChange, onChange: propOnChange }) => {
  const handleChange = useCallback(
    (newVal: AnswerValue) => {
      onAnswerChange(element.name, newVal);
      if (propOnChange) propOnChange(newVal);
    },
    [element.name, onAnswerChange, propOnChange]
  );

  // Logic evaluation:
  // 1. Dynamic requirement (requiredIf)
  const isDynamicallyRequired = element.requiredIf
    ? evaluateExpression(element.requiredIf, answers as Record<string, unknown>)
    : false;
  const isRequired = element.isRequired || isDynamicallyRequired;

  // 2. Dynamic enablement (enableIf)
  const isEnabled = element.enableIf
    ? evaluateExpression(element.enableIf, answers as Record<string, unknown>)
    : true;

  // 3. Text Piping for title and description
  const displayTitle = interpolateText(element.title, answers as Record<string, unknown>, survey);
  const displayDesc = element.description
    ? interpolateText(element.description, answers as Record<string, unknown>, survey)
    : undefined;

  // Presentation components don't require standard question frame
  if (element.type === 'html' || element.type === 'image') {
    return (
      <div className="space-y-1">
        {displayTitle && (
          <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{displayTitle}</h4>
        )}
        <RunnerInputField
          element={element}
          value={value}
          answers={answers}
          survey={survey}
          onAnswerChange={onAnswerChange}
          onChange={handleChange}
        />
      </div>
    );
  }

  // Panel container has its own card frame and title
  if (element.type === 'panel') {
    return (
      <RunnerInputField
        element={element}
        value={value}
        answers={answers}
        survey={survey}
        onAnswerChange={onAnswerChange}
        onChange={handleChange}
      />
    );
  }

  return (
    <div
      id={`runner-q-${element.id}`}
      data-question-name={element.name}
      className={`space-y-2 p-3.5 rounded-xl border transition-all ${
        error
          ? 'border-red-400 dark:border-red-500 ring-2 ring-red-400/20 bg-red-50/10'
          : !isEnabled
          ? 'border-zinc-200 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-800/40 opacity-70'
          : 'border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 shadow-xs'
      }`}
    >
      <div>
        <label className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-baseline gap-1.5 flex-wrap">
          <span>{displayTitle}</span>
          {isRequired && (
            <span
              className="text-red-500 font-bold"
              title={isDynamicallyRequired ? 'Wajib diisi berdasarkan aturan logika' : 'Wajib diisi'}
            >
              *
            </span>
          )}
          {!isEnabled && (
            <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-900/50">
              <Lock className="w-2.5 h-2.5" />
              <span>Terkunci (Read-Only)</span>
            </span>
          )}
        </label>
        {displayDesc && (
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            {displayDesc}
          </p>
        )}
      </div>

      <div className={`pt-1 ${!isEnabled ? 'pointer-events-none select-none' : ''}`}>
        <RunnerInputField
          element={element}
          value={value}
          answers={answers}
          survey={survey}
          onAnswerChange={onAnswerChange}
          onChange={handleChange}
        />
      </div>

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-red-500 font-medium pt-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

// Sub-component: Actual Input Field in Runner
const RunnerInputField: React.FC<{
  element: SurveyElement;
  value: AnswerValue;
  answers: Record<string, AnswerValue>;
  survey?: SurveySchema;
  onAnswerChange?: (name: string, value: AnswerValue) => void;
  onChange: (value: AnswerValue) => void;
}> = ({ element, value, answers, survey, onAnswerChange, onChange }) => {
  switch (element.type) {
    case 'text':
      return (
        <input
          type="text"
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={element.placeholder || 'Tuliskan jawaban Anda...'}
          className="w-full text-xs px-3 py-2 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
        />
      );

    case 'textarea':
      return (
        <textarea
          rows={3}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={element.placeholder || 'Tuliskan jawaban lengkap Anda...'}
          className="w-full text-xs px-3 py-2 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
        />
      );

    case 'number':
      return (
        <input
          type="number"
          value={typeof value === 'number' ? value : ''}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
          placeholder="0"
          className="w-48 text-xs px-3 py-2 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
        />
      );

    case 'radio': {
      const choiceEl = element as ChoiceQuestionElement;
      const visibleChoices = choiceEl.choices.filter((choice) =>
        isChoiceVisible(choice, choiceEl.choicesVisibleIf, answers as Record<string, unknown>)
      );
      return (
        <div className="space-y-2">
          {visibleChoices.map((choice) => {
            const isEnabled = isChoiceEnabled(
              choice,
              choiceEl.choicesEnableIf,
              answers as Record<string, unknown>
            );
            return (
              <label
                key={choice.id || choice.value}
                className={`flex items-center gap-2.5 text-xs ${
                  isEnabled
                    ? 'text-zinc-800 dark:text-zinc-200 cursor-pointer'
                    : 'text-zinc-400 dark:text-zinc-600 cursor-not-allowed opacity-60'
                }`}
              >
                <input
                  type="radio"
                  name={element.name}
                  disabled={!isEnabled}
                  value={choice.value}
                  checked={value === choice.value}
                  onChange={() => onChange(choice.value)}
                  className="text-[#e86f32] focus:ring-[#e86f32] accent-[#e86f32] h-4 w-4 disabled:opacity-50"
                />
                <span>{choice.label}</span>
              </label>
            );
          })}
        </div>
      );
    }

    case 'checkbox': {
      const choiceEl = element as ChoiceQuestionElement;
      const currentList: string[] =
        Array.isArray(value) && (value.length === 0 || typeof value[0] === 'string')
          ? (value as string[])
          : [];

      const handleToggle = (choiceVal: string) => {
        if (currentList.includes(choiceVal)) {
          onChange(currentList.filter((v) => v !== choiceVal));
        } else {
          onChange([...currentList, choiceVal]);
        }
      };

      const visibleChoices = choiceEl.choices.filter((choice) =>
        isChoiceVisible(choice, choiceEl.choicesVisibleIf, answers as Record<string, unknown>)
      );

      return (
        <div className="space-y-2">
          {visibleChoices.map((choice) => {
            const isEnabled = isChoiceEnabled(
              choice,
              choiceEl.choicesEnableIf,
              answers as Record<string, unknown>
            );
            return (
              <label
                key={choice.id || choice.value}
                className={`flex items-center gap-2.5 text-xs ${
                  isEnabled
                    ? 'text-zinc-800 dark:text-zinc-200 cursor-pointer'
                    : 'text-zinc-400 dark:text-zinc-600 cursor-not-allowed opacity-60'
                }`}
              >
                <input
                  type="checkbox"
                  disabled={!isEnabled}
                  value={choice.value}
                  checked={currentList.includes(choice.value)}
                  onChange={() => handleToggle(choice.value)}
                  className="rounded text-[#e86f32] focus:ring-[#e86f32] accent-[#e86f32] h-4 w-4 disabled:opacity-50"
                />
                <span>{choice.label}</span>
              </label>
            );
          })}
        </div>
      );
    }

    case 'dropdown': {
      const choiceEl = element as ChoiceQuestionElement;
      const visibleChoices = choiceEl.choices.filter((choice) =>
        isChoiceVisible(choice, choiceEl.choicesVisibleIf, answers as Record<string, unknown>)
      );
      return (
        <select
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-full max-w-sm text-xs px-3 py-2 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
        >
          <option value="">-- Pilih salah satu --</option>
          {visibleChoices.map((choice) => {
            const isEnabled = isChoiceEnabled(
              choice,
              choiceEl.choicesEnableIf,
              answers as Record<string, unknown>
            );
            return (
              <option key={choice.id || choice.value} value={choice.value} disabled={!isEnabled}>
                {choice.label}
              </option>
            );
          })}
        </select>
      );
    }

    case 'rating': {
      const ratingEl = element as RatingQuestionElement;
      const max = ratingEl.ratingConfig.maxRate || 5;
      const currentVal = Number(value) || 0;

      return (
        <div>
          <div className="flex items-center gap-2">
            {Array.from({ length: max }).map((_, i) => {
              const starNum = i + 1;
              const isFilled = starNum <= currentVal;
              return (
                <button
                  key={starNum}
                  type="button"
                  onClick={() => onChange(starNum)}
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all ${
                    isFilled
                      ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-500 shadow-xs'
                      : 'border-zinc-200 dark:border-zinc-700 hover:border-amber-300 text-zinc-400'
                  }`}
                >
                  <Star className={`w-5 h-5 ${isFilled ? 'fill-amber-400' : ''}`} />
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between max-w-xs text-[10px] text-zinc-400 mt-1.5 px-1">
            <span>{ratingEl.ratingConfig.minRateDescription || '1'}</span>
            <span>{ratingEl.ratingConfig.maxRateDescription || `${max}`}</span>
          </div>
        </div>
      );
    }

    case 'region_hierarchy': {
      const regEl = element as RegionQuestionElement;
      return (
        <RegionHierarchyInput
          config={regEl.regionConfig}
          value={value as RegionSelectionValue}
          onChange={onChange}
        />
      );
    }

    case 'matrix': {
      const matrixEl = element as MatrixQuestionElement;
      return (
        <MatrixQuestionInput
          element={matrixEl}
          value={value as MatrixValue}
          onChange={onChange}
        />
      );
    }

    case 'matrixdropdown': {
      const matrixEl = element as MatrixDropdownQuestionElement;
      return (
        <MatrixDropdownInput
          element={matrixEl}
          value={value as MatrixDropdownValue}
          onChange={onChange}
        />
      );
    }

    case 'matrixdynamic': {
      const matrixEl = element as MatrixDynamicQuestionElement;
      return (
        <MatrixDynamicInput
          element={matrixEl}
          value={value as MatrixDynamicValue}
          onChange={onChange}
        />
      );
    }

    case 'file': {
      const fileEl = element as FileQuestionElement;
      return (
        <FileUploadInput
          element={fileEl}
          value={value as UploadedFileItem[] | undefined}
          onChange={onChange}
        />
      );
    }

    case 'ranking': {
      const rankEl = element as RankingQuestionElement;
      const visibleChoices = rankEl.choices.filter((c) =>
        isChoiceVisible(c, rankEl.choicesVisibleIf, answers as Record<string, unknown>)
      );
      return (
        <RankingQuestionInput
          element={{ ...rankEl, choices: visibleChoices }}
          value={value as string[] | undefined}
          onChange={onChange}
        />
      );
    }

    case 'boolean': {
      const boolEl = element as BooleanQuestionElement;
      return (
        <BooleanQuestionInput
          element={boolEl}
          value={typeof value === 'boolean' ? value : undefined}
          onChange={onChange}
        />
      );
    }

    case 'multipletext': {
      const multiEl = element as MultipleTextQuestionElement;
      return (
        <MultipleTextInput
          element={multiEl}
          value={value as MultipleTextValue}
          onChange={onChange}
        />
      );
    }

    case 'slider': {
      const sliderEl = element as SliderQuestionElement;
      return (
        <SliderQuestionInput
          element={sliderEl}
          value={typeof value === 'number' ? value : undefined}
          onChange={onChange}
        />
      );
    }

    case 'tagbox': {
      const tagEl = element as TagboxQuestionElement;
      const visibleChoices = tagEl.choices.filter((c) =>
        isChoiceVisible(c, tagEl.choicesVisibleIf, answers as Record<string, unknown>)
      );
      return (
        <TagboxQuestionInput
          element={{ ...tagEl, choices: visibleChoices }}
          value={
            Array.isArray(value) && (value.length === 0 || typeof value[0] === 'string')
              ? (value as string[])
              : []
          }
          onChange={onChange}
          evalContext={answers as Record<string, unknown>}
        />
      );
    }

    case 'imagepicker': {
      const imgEl = element as ImagePickerQuestionElement;
      const visibleChoices = imgEl.choices.filter((c) =>
        isChoiceVisible(c, imgEl.choicesVisibleIf, answers as Record<string, unknown>)
      );
      return (
        <ImagePickerQuestionInput
          element={{ ...imgEl, choices: visibleChoices }}
          value={value as ImagePickerValue}
          onChange={onChange}
          evalContext={answers as Record<string, unknown>}
        />
      );
    }

    case 'signaturepad': {
      const sigEl = element as SignatureQuestionElement;
      return (
        <SignaturePadInput
          element={sigEl}
          value={typeof value === 'string' ? value : undefined}
          onChange={onChange}
        />
      );
    }

    case 'expression': {
      const exprEl = element as ExpressionQuestionElement;
      return (
        <ExpressionInput
          element={exprEl}
          answers={answers as Record<string, unknown>}
          value={typeof value === 'string' || typeof value === 'number' ? value : undefined}
          onChange={onChange}
        />
      );
    }

    case 'html': {
      const htmlEl = element as HtmlQuestionElement;
      return <HtmlContentElement element={htmlEl} answers={answers as Record<string, unknown>} survey={survey} />;
    }

    case 'image': {
      const imgEl = element as ImagePresentationElement;
      return <ImagePresentationInput element={imgEl} />;
    }

    case 'panel': {
      const panelEl = element as PanelElement;
      return (
        <PanelContainer element={panelEl}>
          <div className="space-y-4">
            {panelEl.elements.map((childEl) => {
              if (childEl.visibleIf) {
                const isVisible = evaluateExpression(
                  childEl.visibleIf,
                  answers as Record<string, unknown>
                );
                if (!isVisible) return null;
              }

              const isChildRequired =
                childEl.isRequired ||
                (childEl.requiredIf
                  ? evaluateExpression(childEl.requiredIf, answers as Record<string, unknown>)
                  : false);

              const isChildEnabled = childEl.enableIf
                ? evaluateExpression(childEl.enableIf, answers as Record<string, unknown>)
                : true;

              const displayChildTitle = interpolateText(
                childEl.title || childEl.name,
                answers as Record<string, unknown>,
                survey
              );
              const displayChildDesc = childEl.description
                ? interpolateText(childEl.description, answers as Record<string, unknown>, survey)
                : undefined;

              return (
                <div
                  key={childEl.id || childEl.name}
                  className={`space-y-1.5 ${
                    !isChildEnabled ? 'opacity-60 pointer-events-none select-none' : ''
                  }`}
                >
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {displayChildTitle}
                    {isChildRequired && <span className="text-red-500 ml-1 font-bold">*</span>}
                    {!isChildEnabled && (
                      <span className="text-[10px] text-amber-500 ml-1.5 font-normal">
                        (Terkunci)
                      </span>
                    )}
                  </label>
                  {displayChildDesc && (
                    <p className="text-[11px] text-zinc-400">{displayChildDesc}</p>
                  )}
                  <RunnerInputField
                    element={childEl}
                    value={answers[childEl.name]}
                    answers={answers}
                    survey={survey}
                    onAnswerChange={onAnswerChange}
                    onChange={(newChildVal) => {
                      if (onAnswerChange) {
                        onAnswerChange(childEl.name, newChildVal);
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        </PanelContainer>
      );
    }

    case 'paneldynamic': {
      const panDyn = element as PanelDynamicElement;
      return (
        <PanelDynamicInput
          element={panDyn}
          value={value as PanelDynamicValue}
          onChange={(newVal) => onChange(newVal)}
          renderElement={(tplEl, childVal, onChildChange) => (
            <RunnerInputField
              element={tplEl}
              value={childVal as AnswerValue}
              answers={answers}
              survey={survey}
              onAnswerChange={onAnswerChange}
              onChange={onChildChange}
            />
          )}
        />
      );
    }
  }
};
