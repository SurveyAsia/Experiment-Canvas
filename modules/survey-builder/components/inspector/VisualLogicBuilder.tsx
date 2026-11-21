// modules/survey-builder/components/inspector/VisualLogicBuilder.tsx
'use client';

import React, { useState } from 'react';
import {
  Eye,
  Lock,
  Asterisk,
  Plus,
  Trash2,
  Code2,
  SlidersHorizontal,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Layers,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import {
  SurveyElement,
  ChoiceQuestionElement,
  BooleanQuestionElement,
  LogicConditionGroup,
  LogicConditionRule,
  LogicOperator,
  LogicConjunction,
  SkipTrigger,
} from '@/types/survey';
import {
  buildExpressionFromGroup,
  parseExpressionToGroup,
  validateExpressionSyntax,
  createDefaultConditionGroup,
  createDefaultConditionRule,
} from '@/lib/expression-engine/evaluator';

interface LogicConfigProps {
  type: 'visibleIf' | 'enableIf' | 'requiredIf' | 'resetValueIf';
  element: SurveyElement;
  availableElements: SurveyElement[];
  onUpdate: (
    field: 'visibleIf' | 'enableIf' | 'requiredIf' | 'resetValueIf',
    expr?: string,
    group?: LogicConditionGroup
  ) => void;
}

const OPERATOR_LABELS: { op: LogicOperator; label: string; desc: string }[] = [
  { op: '=', label: '= (Sama dengan)', desc: 'Nilai sama persis dengan jawaban' },
  { op: '!=', label: '!= (Tidak sama)', desc: 'Nilai berbeda dari jawaban' },
  { op: 'contains', label: 'contains (Mengandung / Dipilih)', desc: 'Berisi teks atau pilihan dicentang (untuk checkbox/tagbox)' },
  { op: 'notcontains', label: 'notcontains (Tidak mengandung)', desc: 'Tidak berisi teks atau pilihan tidak dicentang' },
  { op: '>', label: '> (Lebih besar dari)', desc: 'Nilai angka lebih besar' },
  { op: '>=', label: '>= (Lebih besar atau sama)', desc: 'Nilai angka lebih besar atau sama' },
  { op: '<', label: '< (Lebih kecil dari)', desc: 'Nilai angka lebih kecil' },
  { op: '<=', label: '<= (Lebih kecil atau sama)', desc: 'Nilai angka lebih kecil atau sama' },
  { op: 'empty', label: 'empty (Kosong / Belum diisi)', desc: 'Pertanyaan belum memiliki jawaban' },
  { op: 'notempty', label: 'notempty (Terisi / Ada jawaban)', desc: 'Pertanyaan sudah dijawab responden' },
];

export const QuestionLogicPanel: React.FC<{
  element: SurveyElement;
  availableElements: SurveyElement[];
  onUpdate: (updates: Partial<SurveyElement>) => void;
}> = ({ element, availableElements, onUpdate }) => {
  const { survey, addTrigger, updateTrigger, removeTrigger } = useBuilderStore();
  const [activeTab, setActiveTab] = useState<'visible' | 'enable' | 'required' | 'reset' | 'skip'>('visible');

  const visibleExpr = element.visibleIf || '';
  const enableExpr = element.enableIf || '';
  const requiredExpr = element.requiredIf || '';
  const resetExpr = element.resetValueIf || '';

  const hasVisibleLogic = Boolean(visibleExpr.trim());
  const hasEnableLogic = Boolean(enableExpr.trim());
  const hasRequiredLogic = Boolean(requiredExpr.trim());
  const hasResetLogic = Boolean(resetExpr.trim());

  // Find any skip trigger linked to this question
  const skipTrigger = (survey.triggers || []).find(
    (t): t is SkipTrigger => t.type === 'skiptrigger' && Boolean(t.expression?.includes(`{${element.name}}`))
  );
  const hasSkipLogic = Boolean(skipTrigger);

  return (
    <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#e86f32]" />
          <span>Pengaturan Logika Bersyarat</span>
        </label>
        <span className="text-[10px] text-zinc-400 font-mono">SurveyJS Logic</span>
      </div>
      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 -mt-1 leading-relaxed">
        Atur kapan pertanyaan ini ditampilkan, dikunci (read-only), diwajibkan, dikosongkan, atau melompati pertanyaan.
      </p>

      {/* Logic Sub-Tabs */}
      <div className="flex rounded-lg bg-zinc-100 dark:bg-zinc-800 p-1 gap-1 text-[11px]">
        <button
          type="button"
          onClick={() => setActiveTab('visible')}
          className={`flex-1 py-1.5 px-1.5 rounded-md font-medium transition-all flex items-center justify-center gap-1 ${
            activeTab === 'visible'
              ? 'bg-white dark:bg-zinc-700 text-[#e86f32] shadow-xs'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Tampil</span>
          {hasVisibleLogic && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#e86f32]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('enable')}
          className={`flex-1 py-1.5 px-1.5 rounded-md font-medium transition-all flex items-center justify-center gap-1 ${
            activeTab === 'enable'
              ? 'bg-white dark:bg-zinc-700 text-amber-600 dark:text-amber-300 shadow-xs'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Kunci</span>
          {hasEnableLogic && (
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('required')}
          className={`flex-1 py-1.5 px-1.5 rounded-md font-medium transition-all flex items-center justify-center gap-1 ${
            activeTab === 'required'
              ? 'bg-white dark:bg-zinc-700 text-rose-600 dark:text-rose-300 shadow-xs'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Asterisk className="w-3.5 h-3.5" />
          <span>Wajib</span>
          {hasRequiredLogic && (
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reset')}
          className={`flex-1 py-1.5 px-1.5 rounded-md font-medium transition-all flex items-center justify-center gap-1 ${
            activeTab === 'reset'
              ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
          {hasResetLogic && (
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('skip')}
          className={`flex-1 py-1.5 px-1.5 rounded-md font-medium transition-all flex items-center justify-center gap-1 ${
            activeTab === 'skip'
              ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <SkipForward className="w-3.5 h-3.5" />
          <span>Lompat</span>
          {hasSkipLogic && (
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          )}
        </button>
      </div>

      {/* Active Tab Logic Editor */}
      {activeTab === 'visible' && (
        <LogicBlockEditor
          key={`${element.id}_visibleIf`}
          type="visibleIf"
          element={element}
          availableElements={availableElements}
          onUpdate={(field, expr, group) => {
            onUpdate({
              [field]: expr,
              [`${field}Group`]: group,
            });
          }}
        />
      )}

      {activeTab === 'enable' && (
        <LogicBlockEditor
          key={`${element.id}_enableIf`}
          type="enableIf"
          element={element}
          availableElements={availableElements}
          onUpdate={(field, expr, group) => {
            onUpdate({
              [field]: expr,
              [`${field}Group`]: group,
            });
          }}
        />
      )}

      {activeTab === 'required' && (
        <LogicBlockEditor
          key={`${element.id}_requiredIf`}
          type="requiredIf"
          element={element}
          availableElements={availableElements}
          onUpdate={(field, expr, group) => {
            onUpdate({
              [field]: expr,
              [`${field}Group`]: group,
            });
          }}
        />
      )}

      {activeTab === 'reset' && (
        <LogicBlockEditor
          key={`${element.id}_resetValueIf`}
          type="resetValueIf"
          element={element}
          availableElements={availableElements}
          onUpdate={(field, expr, group) => {
            onUpdate({
              [field]: expr,
              [`${field}Group`]: group,
            });
          }}
        />
      )}

      {activeTab === 'skip' && (
        <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
              Pertanyaan Sasaran Lompatan:
            </label>
            <select
              value={skipTrigger?.gotoName || ''}
              onChange={(e) => {
                const targetName = e.target.value;
                if (!targetName) {
                  if (skipTrigger) removeTrigger(skipTrigger.id);
                  return;
                }
                if (skipTrigger) {
                  updateTrigger(skipTrigger.id, { gotoName: targetName });
                } else {
                  addTrigger({
                    id: `tr_${Date.now()}`,
                    type: 'skiptrigger',
                    gotoName: targetName,
                    expression: `{${element.name}} notempty`,
                  });
                }
              }}
              className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
            >
              <option value="">-- Pilih Pertanyaan Sasaran (Aktifkan Lompatan) --</option>
              {availableElements.map((el) => (
                <option key={el.id} value={el.name}>
                  #{el.name}: {el.title || el.name}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-zinc-400 mt-1">
              Responden akan langsung melompat ke pertanyaan sasaran saat kondisi terpenuhi.
            </p>
          </div>

          {skipTrigger && (
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <StandaloneConditionEditor
                key={`${element.id}_skipCondition`}
                title="Kondisi Pemicu Lompatan (skiptrigger):"
                description={`Lompat ke #${skipTrigger.gotoName} jika:`}
                expression={skipTrigger.expression || ''}
                expressionGroup={skipTrigger.expressionGroup}
                availableElements={[element, ...availableElements]}
                onChange={(expr, grp) => {
                  if (!expr || !expr.trim()) {
                    removeTrigger(skipTrigger.id);
                  } else {
                    updateTrigger(skipTrigger.id, {
                      expression: expr,
                      expressionGroup: grp,
                    });
                  }
                }}
                activeColor="text-blue-500"
                placeholder={`{${element.name}} notempty`}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export interface StandaloneConditionEditorProps {
  title?: string;
  description?: string;
  expression?: string;
  expressionGroup?: LogicConditionGroup;
  availableElements: SurveyElement[];
  onChange: (expression?: string, group?: LogicConditionGroup) => void;
  activeColor?: string;
  placeholder?: string;
}

export const StandaloneConditionEditor: React.FC<StandaloneConditionEditorProps> = ({
  title,
  description,
  expression = '',
  expressionGroup,
  availableElements,
  onChange,
  activeColor = 'text-[#e86f32]',
  placeholder = "{umur} >= 18 and {pekerjaan} = 'PNS'",
}) => {
  const [mode, setMode] = useState<'visual' | 'code'>('visual');
  const [rawCode, setRawCode] = useState(expression);
  const [rootGroup, setRootGroup] = useState<LogicConditionGroup>(() => {
    if (expressionGroup && expressionGroup.conditions && expressionGroup.conditions.length > 0) {
      return expressionGroup;
    }
    const parsed = parseExpressionToGroup(expression);
    if (parsed) return parsed;
    return createDefaultConditionGroup();
  });

  const [prevExpr, setPrevExpr] = useState(expression);
  const [prevGroup, setPrevGroup] = useState(expressionGroup);

  // Sync state during render when props change externally
  if (prevExpr !== expression || prevGroup !== expressionGroup) {
    setPrevExpr(expression);
    setPrevGroup(expressionGroup);
    setRawCode(expression);
    if (expressionGroup && expressionGroup.conditions && expressionGroup.conditions.length > 0) {
      setRootGroup(expressionGroup);
    } else {
      const parsed = parseExpressionToGroup(expression);
      if (parsed) setRootGroup(parsed);
      else if (!expression.trim()) {
        setRootGroup(createDefaultConditionGroup());
      }
    }
  }

  const hasRule = Boolean(expression.trim());
  const syntaxValidation = validateExpressionSyntax(mode === 'code' ? rawCode : expression);

  const handleGroupChange = (newGroup: LogicConditionGroup) => {
    setRootGroup(newGroup);
    const expr = buildExpressionFromGroup(newGroup);
    onChange(expr, newGroup);
  };

  const handleRawCodeChange = (text: string) => {
    setRawCode(text);
    const parsedGroup = parseExpressionToGroup(text);
    if (parsedGroup) {
      setRootGroup(parsedGroup);
      onChange(text, parsedGroup);
    } else {
      onChange(text, undefined);
    }
  };

  const handleClearRule = () => {
    const emptyGroup = createDefaultConditionGroup();
    setRootGroup(emptyGroup);
    setRawCode('');
    onChange('', emptyGroup);
  };

  return (
    <div className="space-y-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/60">
      {/* Title & Clear Action */}
      {(title || hasRule) && (
        <div className="flex items-center justify-between">
          <div>
            {title && (
              <span className={`text-xs font-bold ${activeColor}`}>
                {title}
              </span>
            )}
            {description && (
              <p className="text-[10px] text-zinc-500 mt-0.5 leading-tight">
                {description}
              </p>
            )}
          </div>

          {hasRule && (
            <button
              type="button"
              onClick={handleClearRule}
              className="text-[10px] text-zinc-400 hover:text-red-500 flex items-center gap-1 transition-colors px-1.5 py-0.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40"
              title="Hapus aturan kondisi ini"
            >
              <Trash2 className="w-3 h-3" />
              <span>Hapus</span>
            </button>
          )}
        </div>
      )}

      {/* Mode Switcher: Visual vs Code */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex rounded-md bg-zinc-200/80 dark:bg-zinc-800 p-0.5 text-[10px]">
          <button
            type="button"
            onClick={() => setMode('visual')}
            className={`px-2.5 py-1 rounded font-medium flex items-center gap-1 transition-all ${
              mode === 'visual'
                ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-2xs font-semibold'
                : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Visual Builder</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('code')}
            className={`px-2.5 py-1 rounded font-medium flex items-center gap-1 transition-all ${
              mode === 'code'
                ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-2xs font-semibold'
                : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <Code2 className="w-3 h-3" />
            <span>Ekspresi Teks</span>
          </button>
        </div>

        {/* Syntax status */}
        {hasRule && (
          <span
            className={`text-[10px] flex items-center gap-1 px-1.5 py-0.5 rounded font-mono ${
              syntaxValidation.isValid
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
            }`}
          >
            {syntaxValidation.isValid ? (
              <>
                <CheckCircle2 className="w-3 h-3" />
                <span>Valid</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-3 h-3" />
                <span>Error</span>
              </>
            )}
          </span>
        )}
      </div>

      {/* Body: Visual Builder Mode */}
      {mode === 'visual' ? (
        <div className="space-y-3 pt-1">
          {availableElements.length === 0 ? (
            <div className="text-center py-4 px-2 border border-dashed rounded-lg border-zinc-300 dark:border-zinc-700 text-xs text-zinc-400">
              Belum ada pertanyaan di survei sebagai pemicu logika.
            </div>
          ) : (
            <ConditionGroupTree
              group={rootGroup}
              depth={0}
              availableElements={availableElements}
              onChange={handleGroupChange}
            />
          )}

          {/* Generated Expression Preview */}
          {expression.trim() && (
            <div className="p-2 rounded-lg bg-zinc-900 text-zinc-200 dark:bg-black/60 font-mono text-[11px] overflow-x-auto border border-zinc-800">
              <div className="text-[9px] uppercase tracking-wider text-zinc-500 mb-1 flex items-center gap-1 font-sans font-semibold">
                <Code2 className="w-3 h-3 text-[#e86f32]" />
                <span>Ekspresi Dihasilkan:</span>
              </div>
              <code className="text-emerald-400 break-all">{expression}</code>
            </div>
          )}
        </div>
      ) : (
        /* Body: Direct Code Editor Mode */
        <div className="space-y-2 pt-1">
          <textarea
            rows={4}
            value={rawCode}
            onChange={(e) => handleRawCodeChange(e.target.value)}
            placeholder={placeholder}
            className="w-full text-xs font-mono p-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
          />

          {syntaxValidation.error && (
            <div className="text-[11px] text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{syntaxValidation.error}</span>
            </div>
          )}

          {/* Fast variable inserter */}
          <div>
            <span className="text-[10px] text-zinc-400 block mb-1">
              Klik untuk menyisipkan variabel pertanyaan:
            </span>
            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
              {availableElements.map((el) => (
                <button
                  key={el.id}
                  type="button"
                  onClick={() => {
                    const toInsert = `{${el.name}}`;
                    handleRawCodeChange(rawCode ? `${rawCode} ${toInsert}` : toInsert);
                  }}
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-[#fcf4f2] hover:text-[#e86f32] dark:hover:bg-[#e86f32]/20 transition-colors"
                  title={`${el.title || el.name}`}
                >
                  &#123;{el.name}&#125;
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Sub-component for a specific logic type (visibleIf, enableIf, requiredIf)
const LogicBlockEditor: React.FC<LogicConfigProps> = ({
  type,
  element,
  availableElements,
  onUpdate,
}) => {
  const currentExpr = element[type] || '';
  const currentGroup = element[`${type}Group` as keyof SurveyElement] as LogicConditionGroup | undefined;

  const configMeta = {
    visibleIf: {
      title: 'Tampilkan Pertanyaan Jika:',
      desc: 'Jika kondisi salah, pertanyaan disembunyikan dan nilainya otomatis dihapus.',
      activeColor: 'text-[#e86f32]',
    },
    enableIf: {
      title: 'Aktifkan Pertanyaan Jika:',
      desc: 'Jika kondisi salah, pertanyaan terkunci (read-only/disabled) sehingga tidak dapat diubah.',
      activeColor: 'text-amber-600 dark:text-amber-400',
    },
    requiredIf: {
      title: 'Wajibkan Pertanyaan Jika:',
      desc: 'Jika kondisi benar, pertanyaan bertanda bintang (*) dan wajib diisi sebelum lanjut.',
      activeColor: 'text-rose-600 dark:text-rose-400',
    },
    resetValueIf: {
      title: 'Kosongkan Jawaban Jika (resetValueIf):',
      desc: 'Jika kondisi ini terpenuhi, jawaban pertanyaan ini otomatis dihapus/dikosongkan.',
      activeColor: 'text-indigo-600 dark:text-indigo-400',
    },
  }[type];

  return (
    <StandaloneConditionEditor
      title={configMeta.title}
      description={configMeta.desc}
      expression={currentExpr}
      expressionGroup={currentGroup}
      availableElements={availableElements}
      activeColor={configMeta.activeColor}
      onChange={(expr, group) => onUpdate(type, expr, group)}
    />
  );
};

// Recursive Condition Group Tree Renderer
const ConditionGroupTree: React.FC<{
  group: LogicConditionGroup;
  depth: number;
  availableElements: SurveyElement[];
  onChange: (group: LogicConditionGroup) => void;
  onDeleteGroup?: () => void;
}> = ({ group, depth, availableElements, onChange, onDeleteGroup }) => {
  const isNested = depth > 0;

  const handleConjunctionChange = (conjunction: LogicConjunction) => {
    onChange({
      ...group,
      conjunction,
    });
  };

  const handleUpdateRule = (index: number, updatedRule: LogicConditionRule) => {
    const nextConditions = [...group.conditions];
    nextConditions[index] = updatedRule;
    onChange({
      ...group,
      conditions: nextConditions,
    });
  };

  const handleUpdateNestedGroup = (index: number, updatedNested: LogicConditionGroup) => {
    const nextConditions = [...group.conditions];
    nextConditions[index] = updatedNested;
    onChange({
      ...group,
      conditions: nextConditions,
    });
  };

  const handleRemoveCondition = (index: number) => {
    const nextConditions = group.conditions.filter((_, idx) => idx !== index);
    // If root group becomes completely empty, add a default empty rule
    if (nextConditions.length === 0 && !isNested) {
      nextConditions.push(createDefaultConditionRule());
    }
    onChange({
      ...group,
      conditions: nextConditions,
    });
  };

  const handleAddRule = () => {
    const firstAvailableField = availableElements[0]?.name || '';
    onChange({
      ...group,
      conditions: [...group.conditions, createDefaultConditionRule(firstAvailableField)],
    });
  };

  const handleAddNestedGroup = () => {
    const newGroup = createDefaultConditionGroup(group.conjunction === 'and' ? 'or' : 'and');
    onChange({
      ...group,
      conditions: [...group.conditions, newGroup],
    });
  };

  return (
    <div
      className={`rounded-lg p-2.5 transition-all ${
        isNested
          ? 'bg-zinc-100/80 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 pl-3 border-l-4 border-l-[#e86f32] shadow-2xs'
          : 'bg-white dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700/60 shadow-2xs'
      } space-y-2.5`}
    >
      {/* Group Header: Conjunction Selector */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {isNested && (
            <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#fcf4f2] dark:bg-[#e86f32]/20 text-[#e86f32] flex items-center gap-1">
              <Layers className="w-2.5 h-2.5" />
              <span>Grup Bersarang</span>
            </span>
          )}

          <div className="flex items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-300">
            <span className="text-zinc-400">Hubungkan dengan:</span>
            <div className="inline-flex rounded-md bg-zinc-200/90 dark:bg-zinc-700 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => handleConjunctionChange('and')}
                className={`px-2 py-0.5 rounded font-bold transition-all ${
                  group.conjunction === 'and'
                    ? 'bg-[#e86f32] text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900'
                }`}
                title="Semua kondisi dalam grup ini harus bernilai BENAR"
              >
                AND (Semua)
              </button>
              <button
                type="button"
                onClick={() => handleConjunctionChange('or')}
                className={`px-2 py-0.5 rounded font-bold transition-all ${
                  group.conjunction === 'or'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900'
                }`}
                title="Cukup salah satu kondisi dalam grup ini bernilai BENAR"
              >
                OR (Salah Satu)
              </button>
            </div>
          </div>
        </div>

        {/* Delete Group button if nested */}
        {isNested && onDeleteGroup && (
          <button
            type="button"
            onClick={onDeleteGroup}
            className="text-[10px] text-zinc-400 hover:text-red-500 p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
            title="Hapus grup kondisi bersarang ini"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Conditions list */}
      <div className="space-y-2">
        {group.conditions.map((item, idx) => {
          const isConditionGroup = 'conjunction' in item;

          if (isConditionGroup) {
            return (
              <ConditionGroupTree
                key={item.id || `grp_${idx}`}
                group={item as LogicConditionGroup}
                depth={depth + 1}
                availableElements={availableElements}
                onChange={(updated) => handleUpdateNestedGroup(idx, updated)}
                onDeleteGroup={() => handleRemoveCondition(idx)}
              />
            );
          }

          return (
            <ConditionRuleRow
              key={item.id || `rule_${idx}`}
              rule={item as LogicConditionRule}
              availableElements={availableElements}
              onChange={(updated) => handleUpdateRule(idx, updated)}
              onDelete={() => handleRemoveCondition(idx)}
            />
          );
        })}
      </div>

      {/* Group Action Buttons */}
      <div className="flex items-center gap-2 pt-1 border-t border-zinc-200/60 dark:border-zinc-700/60">
        <button
          type="button"
          onClick={handleAddRule}
          className="text-[10px] font-semibold px-2 py-1 rounded bg-[#fcf4f2] dark:bg-[#e86f32]/20 text-[#e86f32] hover:bg-[#f7d3c2]/40 flex items-center gap-1 transition-colors"
        >
          <Plus className="w-3 h-3" />
          <span>Tambah Kondisi</span>
        </button>

        {depth < 2 && (
          <button
            type="button"
            onClick={handleAddNestedGroup}
            className="text-[10px] font-semibold px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-600 flex items-center gap-1 transition-colors"
            title="Buat grup bertingkat dengan operator AND / OR terpisah"
          >
            <Layers className="w-3 h-3 text-amber-500" />
            <span>Tambah Sub-Grup</span>
          </button>
        )}
      </div>
    </div>
  );
};

// Single Condition Rule Row Editor
const ConditionRuleRow: React.FC<{
  rule: LogicConditionRule;
  availableElements: SurveyElement[];
  onChange: (rule: LogicConditionRule) => void;
  onDelete: () => void;
}> = ({ rule, availableElements, onChange, onDelete }) => {
  // Find referenced question
  const targetElement = availableElements.find((e) => e.name === rule.field);

  // If question is choice/radio/dropdown/tagbox/ranking, extract choices
  let targetChoices: { id: string; label: string; value: string }[] = [];
  if (targetElement) {
    if (
      targetElement.type === 'radio' ||
      targetElement.type === 'checkbox' ||
      targetElement.type === 'dropdown' ||
      targetElement.type === 'tagbox' ||
      targetElement.type === 'ranking'
    ) {
      targetChoices = (targetElement as ChoiceQuestionElement).choices || [];
    }
  }

  const isBooleanTarget = targetElement?.type === 'boolean';
  const isNumericTarget =
    targetElement?.type === 'number' ||
    targetElement?.type === 'slider' ||
    targetElement?.type === 'rating';

  const isUnaryOperator = rule.operator === 'empty' || rule.operator === 'notempty';

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700/80 shadow-2xs">
      {/* 1. Target Question Selector */}
      <div className="flex-1 min-w-[110px]">
        <select
          value={rule.field}
          onChange={(e) => {
            const nextField = e.target.value;
            const newTarget = availableElements.find((el) => el.name === nextField);
            // Default value adjustment
            let nextVal: string | number | boolean = '';
            if (newTarget?.type === 'boolean') nextVal = true;
            onChange({
              ...rule,
              field: nextField,
              value: nextVal,
            });
          }}
          className="w-full text-xs px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
        >
          <option value="" disabled>
            -- Pilih Pertanyaan --
          </option>
          {availableElements.map((el) => (
            <option key={el.id} value={el.name}>
              {el.title ? `${el.title} (#${el.name})` : `#${el.name}`}
            </option>
          ))}
        </select>
      </div>

      {/* 2. Operator Selector */}
      <div className="w-full sm:w-36">
        <select
          value={rule.operator}
          onChange={(e) => {
            const op = e.target.value as LogicOperator;
            onChange({
              ...rule,
              operator: op,
            });
          }}
          className="w-full text-xs px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
        >
          {OPERATOR_LABELS.map((item) => (
            <option key={item.op} value={item.op} title={item.desc}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {/* 3. Comparison Value Input */}
      <div className="flex-1 min-w-[100px]">
        {isUnaryOperator ? (
          <div className="px-2 py-1.5 text-[11px] text-zinc-400 italic bg-zinc-50 dark:bg-zinc-800/40 rounded border border-dashed border-zinc-200 dark:border-zinc-700">
            (Tanpa nilai pembanding)
          </div>
        ) : isBooleanTarget ? (
          <select
            value={String(rule.value)}
            onChange={(e) => onChange({ ...rule, value: e.target.value === 'true' })}
            className="w-full text-xs px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
          >
            <option value="true">
              {(targetElement as BooleanQuestionElement).labelTrue || 'Ya (True)'}
            </option>
            <option value="false">
              {(targetElement as BooleanQuestionElement).labelFalse || 'Tidak (False)'}
            </option>
          </select>
        ) : targetChoices.length > 0 ? (
          <select
            value={String(rule.value || '')}
            onChange={(e) => onChange({ ...rule, value: e.target.value })}
            className="w-full text-xs px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
          >
            <option value="">-- Pilih Pilihan Jawaban --</option>
            {targetChoices.map((c) => (
              <option key={c.id || c.value} value={c.value}>
                {c.label || c.value}
              </option>
            ))}
          </select>
        ) : isNumericTarget ? (
          <input
            type="number"
            value={rule.value !== undefined ? String(rule.value) : ''}
            onChange={(e) =>
              onChange({
                ...rule,
                value: e.target.value === '' ? '' : Number(e.target.value),
              })
            }
            placeholder="Nilai angka..."
            className="w-full text-xs px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
          />
        ) : (
          <input
            type="text"
            value={rule.value !== undefined ? String(rule.value) : ''}
            onChange={(e) => onChange({ ...rule, value: e.target.value })}
            placeholder="Tuliskan nilai jawaban..."
            className="w-full text-xs px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
          />
        )}
      </div>

      {/* 4. Delete Action */}
      <button
        type="button"
        onClick={onDelete}
        className="p-1.5 text-zinc-400 hover:text-red-500 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 self-end sm:self-auto"
        title="Hapus baris kondisi ini"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
