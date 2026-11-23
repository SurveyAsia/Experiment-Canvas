// modules/survey-builder/components/modals/PreviewModal.tsx
'use client';

import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Star,
  RotateCcw,
  Check,
  CheckCircle2,
  AlertCircle,
  GitBranch,
  ExternalLink,
  Code,
  Monitor,
  Tablet,
  Smartphone,
} from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import { groupElementsByRows } from '@/lib/survey/layoutGrouping';
import { applyMask, getCleanValue } from '@/lib/survey/inputMasking';
import {
  SurveySchema,
  SurveyElement,
  SurveyPage,
  TextQuestionElement,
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
import {
  getBorderRadiusClass,
  getButtonRadiusClass,
  getFontFamilyStyle,
  applyThemeToHtml,
} from '@/modules/survey-builder/utils/themeStyles';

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
  const { survey, setNavigationMode } = useBuilderStore();
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [pageHistory, setPageHistory] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [completedByBranch, setCompletedByBranch] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showPayloadJson, setShowPayloadJson] = useState(false);
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const contentRef = useRef<HTMLDivElement>(null);

  const primaryColor = survey.theme?.primaryColor || '#e86f32';
  const headerView = survey.theme?.headerView || 'card';
  const radiusClass = getBorderRadiusClass(survey.theme?.borderRadius);
  const buttonRadiusClass = getButtonRadiusClass(survey.theme?.borderRadius);
  const fontFamilyStyle = getFontFamilyStyle(survey.theme?.fontFamily);

  const totalPages = survey.pages.length;
  const isWizard = survey.navigationMode === 'wizard';
  const safePageIndex = Math.min(currentPageIndex, Math.max(0, totalPages - 1));
  const currentPage = survey.pages[safePageIndex] || survey.pages[0];
  const allSurveyElements = useMemo(() => survey.pages.flatMap((p) => p.elements), [survey.pages]);

  // Reset errors & status when modal is opened
  useEffect(() => {
    if (isOpen) {
      setSubmitted(false);
      setCompletedByBranch(false);
      setErrors({});
    }
  }, [isOpen]);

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

  const defaultThankYouHtml = `<div style="text-align: center; padding: 32px 16px;">
  <div style="width: 56px; height: 56px; margin: 0 auto 16px; border-radius: 50%; background: #fcf4f2; color: #e86f32; border: 1px solid #f7d3c2; display: flex; align-items: center; justify-content: center;">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="display: block;"><polyline points="20 6 9 17 4 12"></polyline></svg>
  </div>
  <h2 style="font-size: 22px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">Terima Kasih!</h2>
  <p style="font-size: 14px; color: #64748b;">Tanggapan survei Anda telah berhasil kami simpan.</p>
</div>`;

  const activeCompletedHtml = thankYouHtml || survey.completedHtml || defaultThankYouHtml;
  const renderedCompletedHtml = interpolateText(
    activeCompletedHtml,
    combinedAnswers as Record<string, unknown>,
    survey
  );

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
              if (isWizard && targetPageIndex !== safePageIndex) {
                setPageHistory((prev) => [...prev, safePageIndex]);
                setCurrentPageIndex(targetPageIndex);
                contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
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
    [survey, isWizard, safePageIndex]
  );

  const handleReset = () => {
    setAnswers({});
    setErrors({});
    setCurrentPageIndex(0);
    setPageHistory([]);
    setCompletedByBranch(false);
    setSubmitted(false);
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleModeChange = (mode: 'scroll' | 'wizard') => {
    setNavigationMode(mode);
    setCurrentPageIndex(0);
    setPageHistory([]);
    setErrors({});
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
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
    setErrors({});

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
                setPageHistory((prev) => [...prev, safePageIndex]);
                setCurrentPageIndex(targetIndex);
                contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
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
              setPageHistory((prev) => [...prev, safePageIndex]);
              setCurrentPageIndex(targetPageIndex);
              contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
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

    // Normal progression: in preview mode, advance sequentially so all pages can be tested
    let nextIndex = safePageIndex + 1;
    if (nextIndex < totalPages) {
      setPageHistory((prev) => [...prev, safePageIndex]);
      setCurrentPageIndex(nextIndex);
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setSubmitted(true);
    }
  };

  const handlePrevPage = () => {
    setErrors({});
    if (pageHistory.length > 0) {
      const prevIndex = pageHistory[pageHistory.length - 1];
      setPageHistory((prev) => prev.slice(0, -1));
      setCurrentPageIndex(prevIndex);
    } else {
      setCurrentPageIndex((prev) => Math.max(0, prev - 1));
    }
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = () => {
    // In Preview Mode, reviewers can submit even without answering required questions to freely test the final thank you screen
    setErrors({});
    setSubmitted(true);
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 select-none survey-preview-scope">
      {/* Dynamic Focus & Accent Styling for All Inputs in Preview */}
      <style>{`
        .survey-preview-scope input:focus,
        .survey-preview-scope textarea:focus,
        .survey-preview-scope select:focus {
          border-color: ${primaryColor} !important;
          box-shadow: 0 0 0 2px ${primaryColor}35 !important;
          outline: none !important;
          caret-color: ${primaryColor} !important;
        }
        .survey-preview-scope input[type="radio"],
        .survey-preview-scope input[type="checkbox"],
        .survey-preview-scope input[type="range"] {
          accent-color: ${primaryColor} !important;
        }
      `}</style>
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-zinc-900 gap-2 flex-wrap sm:flex-nowrap">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                Pratinjau Kuesioner
              </h3>
              <span className="text-xs text-zinc-400 dark:text-zinc-500 whitespace-nowrap hidden sm:inline">
                • {totalPages} Halaman
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-xs sm:max-w-md mt-0.5">
              {survey.title || 'Tanpa Judul Survei'}
            </p>
          </div>

          {/* Device Viewport Selector Dropdown */}
          <div className="relative shrink-0">
            <select
              value={deviceMode}
              onChange={(e) => setDeviceMode(e.target.value as 'desktop' | 'tablet' | 'mobile')}
              className="h-8 w-[125px] pl-3.5 pr-8.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-300 dark:focus:ring-zinc-700 cursor-pointer appearance-none shadow-2xs transition-colors"
            >
              <option value="desktop">Desktop</option>
              <option value="tablet">Tablet</option>
              <option value="mobile">HP</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Mode Switcher: Satu Halaman vs Multi Halaman */}
          <div className="flex items-center h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium whitespace-nowrap shrink-0 gap-0.5">
            <button
              type="button"
              onClick={() => handleModeChange('scroll')}
              style={{
                borderColor: survey.navigationMode === 'scroll' ? `${primaryColor}80` : 'transparent',
                backgroundColor: survey.navigationMode === 'scroll' ? `${primaryColor}15` : 'transparent',
                color: survey.navigationMode === 'scroll' ? primaryColor : undefined,
              }}
              className={`h-full px-2 rounded-md border transition-all cursor-pointer flex items-center justify-center font-semibold ${
                survey.navigationMode !== 'scroll'
                  ? 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  : ''
              }`}
            >
              <span>Satu Halaman</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('wizard')}
              style={{
                borderColor: survey.navigationMode === 'wizard' ? `${primaryColor}80` : 'transparent',
                backgroundColor: survey.navigationMode === 'wizard' ? `${primaryColor}15` : 'transparent',
                color: survey.navigationMode === 'wizard' ? primaryColor : undefined,
              }}
              className={`h-full px-2 rounded-md border transition-all cursor-pointer flex items-center justify-center font-semibold ${
                survey.navigationMode !== 'wizard'
                  ? 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  : ''
              }`}
            >
              <span>Multi Halaman</span>
            </button>
          </div>

          {/* Action Buttons: Reset & Close */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              title="Reset Jawaban"
              className="h-8 w-8 rounded-lg border border-zinc-200/80 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Tutup Pratinjau"
              className="h-8 w-8 rounded-lg border border-zinc-200/80 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body with Viewport Emulation Frame */}
        <div
          ref={contentRef}
          className={`flex-1 overflow-y-auto transition-colors ${
            deviceMode === 'desktop'
              ? 'p-6 bg-white dark:bg-zinc-900'
              : 'p-4 sm:p-6 bg-zinc-100/90 dark:bg-zinc-950 flex justify-center items-start'
          }`}
          style={{ fontFamily: fontFamilyStyle }}
        >
          <div
            className={`transition-all duration-300 w-full flex flex-col ${
              deviceMode === 'desktop'
                ? 'max-w-2xl mx-auto'
                : deviceMode === 'tablet'
                ? 'max-w-[768px] mx-auto bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-2xl shadow-xl overflow-hidden'
                : 'max-w-[390px] mx-auto bg-white dark:bg-zinc-900 rounded-[44px] border-[10px] border-zinc-800 dark:border-zinc-700 shadow-2xl overflow-hidden ring-1 ring-black/20'
            }`}
          >
            {/* Mobile Dynamic Notch */}
            {deviceMode === 'mobile' && (
              <div className="w-full bg-zinc-800 dark:bg-zinc-700 py-1.5 flex justify-center shrink-0">
                <div className="w-22 h-4 bg-zinc-900 dark:bg-zinc-800 rounded-full flex items-center justify-center">
                  <div className="w-8 h-1 bg-zinc-700 rounded-full" />
                </div>
              </div>
            )}

            {/* Inner Content Area */}
            <div className={`flex-1 ${deviceMode === 'desktop' ? '' : deviceMode === 'tablet' ? 'p-6 sm:p-8' : 'p-4'}`}>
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
                <div className={`p-2 sm:p-4 ${radiusClass} bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-sm`}>
                  {renderedCompletedHtml ? (
                    <div
                      dangerouslySetInnerHTML={{
                        __html: applyThemeToHtml(renderedCompletedHtml, primaryColor),
                      }}
                    />
                  ) : (
                    <div className="text-center py-6 space-y-3">
                      <div
                        className="w-14 h-14 mx-auto rounded-full flex items-center justify-center"
                        style={{
                          backgroundColor: `${primaryColor}18`,
                          color: primaryColor,
                        }}
                      >
                        <Check className="w-7 h-7" strokeWidth={2.8} />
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
                        className={`inline-flex items-center gap-2 px-5 py-2.5 ${buttonRadiusClass} text-white text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity`}
                      >
                        <span>Lanjutkan ke Halaman Resmi</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Developer / Tester JSON Answer Payload Accordion */}
              <div className={`border border-zinc-200 dark:border-zinc-800 ${radiusClass} overflow-hidden bg-zinc-50/50 dark:bg-zinc-850/40`}>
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
                  className={`px-4 py-2 text-xs font-semibold ${buttonRadiusClass} bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors`}
                >
                  Isi Ulang Survei
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Survey Header according to headerView */}
              {headerView === 'banner' ? (
                <div
                  style={{ backgroundColor: primaryColor }}
                  className={`${radiusClass} p-5 sm:p-6 text-white shadow-xs border border-transparent`}
                >
                  <h1 className="text-lg sm:text-xl font-bold leading-tight text-white">
                    {survey.title}
                  </h1>
                  {survey.description && (
                    <p className="text-xs text-white/85 mt-1 leading-relaxed">
                      {survey.description}
                    </p>
                  )}
                </div>
              ) : headerView === 'basic' ? (
                <div className="pb-4 border-b border-zinc-200 dark:border-zinc-800">
                  <h1 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100">
                    {survey.title}
                  </h1>
                  {survey.description && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      {survey.description}
                    </p>
                  )}
                </div>
              ) : (
                <div className={`bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 ${radiusClass} p-5 shadow-xs`}>
                  <h1 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100">
                    {survey.title}
                  </h1>
                  {survey.description && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                      {survey.description}
                    </p>
                  )}
                </div>
              )}
              {/* Wizard Mode: Render current page only */}
              {isWizard && currentPage && (
                <div className="space-y-5">
                  {/* Page header */}
                  <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
                    <span
                      style={{ color: primaryColor }}
                      className="text-[11px] font-bold uppercase tracking-wider"
                    >
                      Halaman {safePageIndex + 1} dari {totalPages}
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

                  {/* Elements of current page grouped into responsive rows */}
                  <div className="space-y-4">
                    {groupElementsByRows(currentPage.elements).map((row) => {
                      const visibleRowElements = row.elements.filter((el) =>
                        evaluateExpression(el.visibleIf, combinedAnswers as Record<string, unknown>)
                      );
                      if (visibleRowElements.length === 0) return null;

                      return (
                        <div
                          key={row.id}
                          className={`grid gap-3 ${
                            deviceMode === 'mobile' || visibleRowElements.length === 1
                              ? 'grid-cols-1'
                              : visibleRowElements.length === 2
                              ? 'grid-cols-1 sm:grid-cols-2'
                              : visibleRowElements.length === 3
                              ? 'grid-cols-1 sm:grid-cols-3'
                              : 'grid-cols-1 sm:grid-cols-4'
                          }`}
                        >
                          {visibleRowElements.map((el) => {
                            const elIdx = currentPage.elements.findIndex((e) => e.id === el.id);
                            return (
                              <RunnerQuestionItem
                                key={el.id || el.name || `el-${elIdx}`}
                                element={el}
                                value={answers[el.name]}
                                answers={combinedAnswers}
                                survey={survey}
                                error={errors[el.name]}
                                qIndex={elIdx}
                                onAnswerChange={handleAnswerChange}
                                isMobile={deviceMode === 'mobile'}
                              />
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Scroll Mode: Render all pages with dividers */}
              {!isWizard && (
                <div className="space-y-8">
                  {survey.pages.map((page, pIdx) => {
                    return (
                      <div key={page.id || `page-${page.name || pIdx}`} className="space-y-4">
                        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-2">
                          <span
                            style={{ color: primaryColor }}
                            className="text-[10px] font-bold uppercase tracking-wider"
                          >
                            Halaman {pIdx + 1} dari {totalPages}
                          </span>
                          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                            {interpolateText(page.title, combinedAnswers as Record<string, unknown>, survey)}
                          </h3>
                          {page.description && (
                            <p className="text-xs text-zinc-500 mt-0.5">
                              {interpolateText(page.description, combinedAnswers as Record<string, unknown>, survey)}
                            </p>
                          )}
                        </div>

                        <div className="space-y-4">
                          {groupElementsByRows(page.elements).map((row) => {
                            const visibleRowElements = row.elements.filter((el) =>
                              evaluateExpression(el.visibleIf, combinedAnswers as Record<string, unknown>)
                            );
                            if (visibleRowElements.length === 0) return null;

                            return (
                              <div
                                key={row.id}
                                className={`grid gap-3 ${
                                  deviceMode === 'mobile' || visibleRowElements.length === 1
                                    ? 'grid-cols-1'
                                    : visibleRowElements.length === 2
                                    ? 'grid-cols-1 sm:grid-cols-2'
                                    : visibleRowElements.length === 3
                                    ? 'grid-cols-1 sm:grid-cols-3'
                                    : 'grid-cols-1 sm:grid-cols-4'
                                }`}
                              >
                                {visibleRowElements.map((el) => {
                                  const elIdx = page.elements.findIndex((e) => e.id === el.id);
                                  return (
                                    <RunnerQuestionItem
                                      key={el.id || el.name || `el-${elIdx}`}
                                      element={el}
                                      value={answers[el.name]}
                                      answers={combinedAnswers}
                                      survey={survey}
                                      error={errors[el.name]}
                                      qIndex={elIdx}
                                      onAnswerChange={handleAnswerChange}
                                      isMobile={deviceMode === 'mobile'}
                                    />
                                  );
                                })}
                              </div>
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

            {/* Footer Navigation INSIDE Device Frame */}
            {!submitted && (
              <div
                className={`border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-850/90 shrink-0 ${
                  deviceMode === 'desktop'
                    ? 'p-4 rounded-xl border mt-6 flex items-center justify-between'
                    : 'px-4 py-3 flex items-center justify-between gap-2'
                }`}
              >
                {isWizard ? (
                  <>
                    <button
                      type="button"
                      disabled={pageHistory.length === 0 && safePageIndex === 0}
                      onClick={handlePrevPage}
                      className={`h-8 px-2.5 sm:px-3 text-xs font-semibold ${buttonRadiusClass} border border-zinc-300 dark:border-zinc-700 disabled:opacity-30 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 transition-colors cursor-pointer shrink-0`}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Sebelumnya
                    </button>

                    <span className="text-[11px] text-zinc-400 font-medium px-2 text-center truncate">
                      {safePageIndex + 1} / {totalPages}
                    </span>

                    {safePageIndex < totalPages - 1 ? (
                      <button
                        type="button"
                        onClick={handleNextPage}
                        style={{ backgroundColor: primaryColor }}
                        className={`h-8 px-3.5 text-xs font-semibold ${buttonRadiusClass} text-white flex items-center gap-1 hover:opacity-90 transition-opacity shadow-xs cursor-pointer shrink-0`}
                      >
                        Selanjutnya <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSubmit}
                        style={{ backgroundColor: primaryColor }}
                        className={`h-8 px-4 text-xs font-semibold ${buttonRadiusClass} text-white flex items-center justify-center hover:opacity-90 transition-opacity shadow-xs cursor-pointer shrink-0`}
                      >
                        <span>Kirim Survei</span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="w-full flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-400 font-medium truncate">
                      Semua {totalPages} halaman
                    </span>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      style={{ backgroundColor: primaryColor }}
                      className={`h-8 px-4 text-xs font-semibold ${buttonRadiusClass} text-white flex items-center justify-center hover:opacity-90 transition-opacity shadow-xs cursor-pointer shrink-0`}
                    >
                      <span>Kirim Survei</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Mobile Home Bar */}
            {deviceMode === 'mobile' && (
              <div className="w-full py-1.5 bg-zinc-50 dark:bg-zinc-850/90 flex justify-center shrink-0">
                <div className="w-28 h-1 bg-zinc-300 dark:bg-zinc-600 rounded-full" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  </>
);
};

// Sub-component: Runner Question Renderer
const RunnerQuestionItem: React.FC<{
  element: SurveyElement;
  value: AnswerValue;
  answers: Record<string, AnswerValue>;
  survey?: SurveySchema;
  error?: string;
  qIndex?: number;
  onAnswerChange: (name: string, value: AnswerValue) => void;
  onChange?: (value: AnswerValue) => void;
  isMobile?: boolean;
}> = ({ element, value, answers, survey, error, qIndex, onAnswerChange, onChange: propOnChange, isMobile }) => {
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
          isMobile={isMobile}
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
        isMobile={isMobile}
      />
    );
  }

  return (
    <div
      id={`runner-q-${element.id}`}
      data-question-name={element.name}
      className={`space-y-2 p-3.5 ${getBorderRadiusClass(survey?.theme?.borderRadius)} border transition-all ${
        error
          ? 'border-red-400 dark:border-red-500 ring-2 ring-red-400/20 bg-red-50/10'
          : !isEnabled
          ? 'border-zinc-200 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-800/40 opacity-70'
          : 'border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 shadow-xs'
      }`}
    >
      <div>
        <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-baseline gap-1.5 flex-wrap">
          <span>
            {typeof qIndex === 'number' ? `${qIndex + 1}. ` : ''}
            {displayTitle}
          </span>
          {isRequired && (
            <span
              className="text-red-500 font-bold"
              title={isDynamicallyRequired ? 'Wajib diisi berdasarkan aturan logika' : 'Wajib diisi'}
            >
              *
            </span>
          )}
          {!isEnabled && (
            <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-900/50">
              Terkunci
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
          isMobile={isMobile}
        />
      </div>

      {error && (
        <div className="text-xs text-red-500 font-medium pt-1">
          {error}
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
  isMobile?: boolean;
}> = ({ element, value, answers, survey, onAnswerChange, onChange, isMobile }) => {
  const primaryColor = survey?.theme?.primaryColor || '#e86f32';

  switch (element.type) {
    case 'text': {
      const textEl = element as TextQuestionElement;
      const maskType = textEl.maskType;

      if (maskType && maskType !== 'none') {
        const rawValue = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
        const displayValue = applyMask(rawValue, maskType, textEl.maskPattern, textEl.currencyPrefix);

        const handleMaskedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
          const inputVal = e.target.value;
          const masked = applyMask(inputVal, maskType, textEl.maskPattern, textEl.currencyPrefix);
          if (textEl.saveMaskedValue) {
            onChange(masked);
          } else {
            const clean = getCleanValue(masked, maskType);
            onChange(clean);
          }
        };

        const getMaskPlaceholder = () => {
          if (textEl.placeholder) return textEl.placeholder;
          if (maskType === 'currency') return `${textEl.currencyPrefix || 'Rp '}0`;
          if (maskType === 'nik') return '320101-120595-0001 (16 Digit)';
          if (maskType === 'phone') return '0812-3456-7890';
          if (maskType === 'pattern') return textEl.maskPattern || 'Format Kustom';
          return 'Tuliskan jawaban Anda...';
        };

        const getMaskBadgeLabel = () => {
          if (maskType === 'currency') return 'Format Rupiah Otomatis';
          if (maskType === 'nik') return 'Format NIK 16 Digit';
          if (maskType === 'phone') return 'Format Telepon (+62)';
          if (maskType === 'pattern') return `Format Pola (${textEl.maskPattern || ''})`;
          return null;
        };

        return (
          <div className="space-y-1">
            <input
              type="text"
              value={displayValue}
              onChange={handleMaskedChange}
              placeholder={getMaskPlaceholder()}
              style={{ '--tw-ring-color': primaryColor } as React.CSSProperties}
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:border-transparent font-mono"
            />
            {getMaskBadgeLabel() && (
              <div className="text-[10px] text-[#e86f32] font-medium px-1">
                • {getMaskBadgeLabel()}
              </div>
            )}
          </div>
        );
      }

      return (
        <input
          type={textEl.inputType || 'text'}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={element.placeholder || 'Tuliskan jawaban Anda...'}
          style={{ '--tw-ring-color': primaryColor } as React.CSSProperties}
          className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:border-transparent"
        />
      );
    }

    case 'textarea':
      return (
        <textarea
          rows={3}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={element.placeholder || 'Tuliskan jawaban lengkap Anda...'}
          style={{ '--tw-ring-color': primaryColor } as React.CSSProperties}
          className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:border-transparent"
        />
      );

    case 'number':
      return (
        <input
          type="number"
          value={typeof value === 'number' ? value : ''}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
          placeholder="0"
          style={{ '--tw-ring-color': primaryColor } as React.CSSProperties}
          className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:border-transparent"
        />
      );

    case 'radio': {
      const choiceEl = element as ChoiceQuestionElement;
      const visibleChoices = choiceEl.choices.filter((choice) =>
        isChoiceVisible(choice, choiceEl.choicesVisibleIf, answers as Record<string, unknown>)
      );
      return (
        <div className="space-y-1.5">
          {visibleChoices.map((choice) => {
            const isEnabled = isChoiceEnabled(
              choice,
              choiceEl.choicesEnableIf,
              answers as Record<string, unknown>
            );
            const isSelected = value === choice.value;
            return (
              <label
                key={choice.id || choice.value}
                className={`p-2.5 rounded-lg border text-xs flex items-center justify-between transition-all ${
                  !isEnabled
                    ? 'border-zinc-200 dark:border-zinc-800 opacity-60 cursor-not-allowed'
                    : isSelected
                    ? 'font-medium shadow-2xs cursor-pointer'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 cursor-pointer'
                }`}
                style={{
                  backgroundColor: isSelected ? `${primaryColor}15` : undefined,
                  borderColor: isSelected ? primaryColor : undefined,
                  color: isSelected ? primaryColor : undefined,
                }}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name={element.name}
                    disabled={!isEnabled}
                    value={choice.value}
                    checked={isSelected}
                    onChange={() => onChange(choice.value)}
                    style={{ accentColor: primaryColor }}
                    className="h-3.5 w-3.5 disabled:opacity-50 cursor-pointer"
                  />
                  <span>{choice.label}</span>
                </div>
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
        <div className="space-y-1.5">
          {visibleChoices.map((choice) => {
            const isEnabled = isChoiceEnabled(
              choice,
              choiceEl.choicesEnableIf,
              answers as Record<string, unknown>
            );
            const isSelected = currentList.includes(choice.value);
            return (
              <label
                key={choice.id || choice.value}
                className={`p-2.5 rounded-lg border text-xs flex items-center justify-between transition-all ${
                  !isEnabled
                    ? 'border-zinc-200 dark:border-zinc-800 opacity-60 cursor-not-allowed'
                    : isSelected
                    ? 'font-medium shadow-2xs cursor-pointer'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 cursor-pointer'
                }`}
                style={{
                  backgroundColor: isSelected ? `${primaryColor}15` : undefined,
                  borderColor: isSelected ? primaryColor : undefined,
                  color: isSelected ? primaryColor : undefined,
                }}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    disabled={!isEnabled}
                    value={choice.value}
                    checked={isSelected}
                    onChange={() => handleToggle(choice.value)}
                    style={{ accentColor: primaryColor }}
                    className="rounded h-3.5 w-3.5 disabled:opacity-50 cursor-pointer"
                  />
                  <span>{choice.label}</span>
                </div>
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
        <div className="relative w-full">
          <select
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            style={{ '--tw-ring-color': primaryColor } as React.CSSProperties}
            className="w-full text-xs pl-3.5 pr-9 py-2 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:border-transparent appearance-none cursor-pointer"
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
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      );
    }

    case 'rating': {
      const ratingEl = element as RatingQuestionElement;
      const max = ratingEl.ratingConfig.maxRate || 5;
      const currentVal = Number(value) || 0;

      return (
        <div>
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-1">
            {Array.from({ length: max }).map((_, i) => {
              const starNum = i + 1;
              const isFilled = starNum <= currentVal;
              return (
                <button
                  key={starNum}
                  type="button"
                  onClick={() => onChange(starNum)}
                  style={{
                    borderColor: isFilled ? primaryColor : undefined,
                    backgroundColor: isFilled ? `${primaryColor}15` : undefined,
                    color: isFilled ? primaryColor : undefined,
                  }}
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                    !isFilled
                      ? 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 text-zinc-400'
                      : 'shadow-xs'
                  }`}
                >
                  <Star className={`w-5 h-5 ${isFilled ? 'fill-current' : ''}`} />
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
          primaryColor={primaryColor}
          isMobile={isMobile}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
          primaryColor={primaryColor}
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
        <PanelContainer element={panelEl} primaryColor={primaryColor}>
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
                    isMobile={isMobile}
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
          primaryColor={primaryColor}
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
