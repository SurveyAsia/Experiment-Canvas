// lib/survey/schemaNormalizer.ts
import {
  SurveySchema,
  SurveyPage,
  SurveyElement,
  ChoiceOption,
  MatrixRow,
  MatrixColumn,
  MatrixDropdownColumn,
  MultipleTextItem,
  SurveyTrigger,
  SurveyCalculatedValue,
  ConditionalCompletedHtml,
  QuestionType,
  PageBranchRule,
  ImagePickerChoice,
} from '@/types/survey';

/**
 * Generates an ID with a given prefix if an existing ID is absent.
 */
function makeId(prefix: string, seed?: string | number): string {
  if (seed !== undefined && seed !== null && String(seed).trim() !== '') {
    const cleanSeed = String(seed).replace(/[^a-zA-Z0-9_-]/g, '_');
    return `${prefix}_${cleanSeed}`;
  }
  return `${prefix}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Extracts a plain string from either a primitive string or a SurveyJS localized object:
 * e.g. { "default": "Halo", "en": "Hello" } -> "Halo"
 */
export function extractString(val: unknown, fallback: string = ''): string {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (typeof obj.default === 'string' && obj.default.trim() !== '') return obj.default;
    if (typeof obj.id === 'string' && obj.id.trim() !== '') return obj.id;
    if (typeof obj.en === 'string' && obj.en.trim() !== '') return obj.en;
    const firstStr = Object.values(obj).find((v) => typeof v === 'string' && v.trim() !== '');
    if (firstStr) return firstStr as string;
  }
  return fallback;
}

/**
 * Normalizes choices from standard SurveyJS formats:
 * - array of strings: ["Option 1", "Option 2"]
 * - array of objects: [{ value: "opt1", text: "Option 1" }]
 * - array of standard ChoiceOption: [{ id: "...", value: "...", label: "..." }]
 */
export function normalizeChoices(rawChoices: unknown): ChoiceOption[] {
  if (!Array.isArray(rawChoices)) return [];

  return rawChoices.map((c, idx) => {
    if (typeof c === 'string' || typeof c === 'number') {
      const strVal = String(c);
      return {
        id: makeId('opt', strVal || idx),
        label: strVal,
        value: strVal,
      };
    }

    if (c && typeof c === 'object') {
      const obj = c as Record<string, unknown>;
      const val = obj.value !== undefined ? String(obj.value) : `option_${idx + 1}`;
      const label = extractString(obj.text || obj.label || obj.title || val, val);
      return {
        id: (obj.id as string) || makeId('opt', val || idx),
        label,
        value: val,
        visibleIf: typeof obj.visibleIf === 'string' ? obj.visibleIf : undefined,
        enableIf: typeof obj.enableIf === 'string' ? obj.enableIf : undefined,
      };
    }

    return {
      id: makeId('opt', idx),
      label: `Opsi ${idx + 1}`,
      value: `opsi_${idx + 1}`,
    };
  });
}

/**
 * Normalizes matrix rows:
 * - ["Row 1", "Row 2"] or [{ value: "row1", text: "Row 1" }]
 */
export function normalizeMatrixRows(rawRows: unknown): MatrixRow[] {
  if (!Array.isArray(rawRows)) return [];

  return rawRows.map((r, idx) => {
    if (typeof r === 'string' || typeof r === 'number') {
      const str = String(r);
      return {
        id: makeId('row', str || idx),
        text: str,
        value: str,
      };
    }
    if (r && typeof r === 'object') {
      const obj = r as Record<string, unknown>;
      const val = obj.value !== undefined ? String(obj.value) : `row_${idx + 1}`;
      const text = extractString(obj.text || obj.label || val, val);
      return {
        id: (obj.id as string) || makeId('row', val || idx),
        text,
        value: val,
      };
    }
    return {
      id: makeId('row', idx),
      text: `Baris ${idx + 1}`,
      value: `baris_${idx + 1}`,
    };
  });
}

/**
 * Normalizes matrix columns:
 * - ["Col 1", "Col 2"] or [{ value: "col1", text: "Col 1" }]
 */
export function normalizeMatrixColumns(rawCols: unknown): MatrixColumn[] {
  if (!Array.isArray(rawCols)) return [];

  return rawCols.map((c, idx) => {
    if (typeof c === 'string' || typeof c === 'number') {
      const str = String(c);
      return {
        id: makeId('col', str || idx),
        text: str,
        value: str,
      };
    }
    if (c && typeof c === 'object') {
      const obj = c as Record<string, unknown>;
      const val = obj.value !== undefined ? String(obj.value) : `col_${idx + 1}`;
      const text = extractString(obj.text || obj.label || obj.title || val, val);
      return {
        id: (obj.id as string) || makeId('col', val || idx),
        text,
        value: val,
      };
    }
    return {
      id: makeId('col', idx),
      text: `Kolom ${idx + 1}`,
      value: `kolom_${idx + 1}`,
    };
  });
}

/**
 * Normalizes matrix dropdown and matrix dynamic columns
 */
export function normalizeMatrixDropdownColumns(rawCols: unknown): MatrixDropdownColumn[] {
  if (!Array.isArray(rawCols)) return [];

  return rawCols.map((c, idx) => {
    if (c && typeof c === 'object') {
      const obj = c as Record<string, unknown>;
      const name = obj.name !== undefined ? String(obj.name) : `col_${idx + 1}`;
      const title = extractString(obj.title || obj.text || name, name);
      const cellType = (obj.cellType as MatrixDropdownColumn['cellType']) || 'text';
      return {
        id: (obj.id as string) || makeId('col', name || idx),
        name,
        title,
        cellType,
        placeholder: typeof obj.placeholder === 'string' ? obj.placeholder : undefined,
        choices: normalizeChoices(obj.choices),
      };
    }
    const name = `col_${idx + 1}`;
    return {
      id: makeId('col', idx),
      name,
      title: `Kolom ${idx + 1}`,
      cellType: 'text',
    };
  });
}

/**
 * Normalizes multipletext items
 */
export function normalizeMultipleTextItems(rawItems: unknown): MultipleTextItem[] {
  if (!Array.isArray(rawItems)) return [];

  return rawItems.map((item, idx) => {
    if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const name = obj.name !== undefined ? String(obj.name) : `item_${idx + 1}`;
      const title = extractString(obj.title || name, name);
      return {
        id: (obj.id as string) || makeId('item', name || idx),
        name,
        title,
        placeholder: typeof obj.placeholder === 'string' ? obj.placeholder : undefined,
        inputType: (obj.inputType as MultipleTextItem['inputType']) || 'text',
        isRequired: Boolean(obj.isRequired),
      };
    }
    const name = `item_${idx + 1}`;
    return {
      id: makeId('item', idx),
      name,
      title: `Field ${idx + 1}`,
      inputType: 'text',
      isRequired: false,
    };
  });
}

/**
 * Normalizes image picker choices
 */
export function normalizeImagePickerChoices(rawChoices: unknown): ImagePickerChoice[] {
  if (!Array.isArray(rawChoices)) return [];

  return rawChoices.map((c, idx) => {
    if (c && typeof c === 'object') {
      const obj = c as Record<string, unknown>;
      const val = obj.value !== undefined ? String(obj.value) : `img_${idx + 1}`;
      const text = extractString(obj.text || obj.label || val, val);
      return {
        id: (obj.id as string) || makeId('img', val || idx),
        value: val,
        text,
        imageLink: typeof obj.imageLink === 'string' ? obj.imageLink : '',
        visibleIf: typeof obj.visibleIf === 'string' ? obj.visibleIf : undefined,
        enableIf: typeof obj.enableIf === 'string' ? obj.enableIf : undefined,
      };
    }
    const val = `img_${idx + 1}`;
    return {
      id: makeId('img', idx),
      value: val,
      text: `Gambar ${idx + 1}`,
      imageLink: '',
    };
  });
}

/**
 * Normalizes a single survey question/element, mapping SurveyJS question types to our schema.
 */
export function normalizeSurveyElement(rawEl: unknown, idx: number): SurveyElement {
  const el = (rawEl && typeof rawEl === 'object' ? rawEl : {}) as Record<string, unknown>;

  // Map SurveyJS question types to our internal QuestionType
  let type: QuestionType = 'text';
  const rawType = String(el.type || 'text').toLowerCase();

  switch (rawType) {
    case 'comment':
      type = 'textarea';
      break;
    case 'radiogroup':
      type = 'radio';
      break;
    case 'checkbox':
    case 'dropdown':
    case 'tagbox':
    case 'imagepicker':
    case 'rating':
    case 'region_hierarchy':
    case 'matrix':
    case 'matrixdropdown':
    case 'matrixdynamic':
    case 'file':
    case 'ranking':
    case 'boolean':
    case 'signaturepad':
    case 'expression':
    case 'html':
    case 'image':
    case 'panel':
    case 'paneldynamic':
    case 'multipletext':
    case 'slider':
    case 'number':
    case 'textarea':
    case 'text':
      type = rawType as QuestionType;
      break;
    default:
      type = 'text';
  }

  // Base identifiers
  const name = typeof el.name === 'string' && el.name.trim() !== '' ? el.name : `question_${idx + 1}`;
  const id = (el.id as string) || makeId('el', name);
  const title = extractString(el.title, name);
  const description = extractString(el.description, undefined);
  const placeholder = extractString(el.placeholder, undefined);
  const isRequired = Boolean(el.isRequired);

  // Common logic expressions
  const visibleIf = typeof el.visibleIf === 'string' ? el.visibleIf : undefined;
  const enableIf = typeof el.enableIf === 'string' ? el.enableIf : undefined;
  const requiredIf = typeof el.requiredIf === 'string' ? el.requiredIf : undefined;
  const resetValueIf = typeof el.resetValueIf === 'string' ? el.resetValueIf : undefined;
  const setValueIf = typeof el.setValueIf === 'string' ? el.setValueIf : undefined;
  const setValueExpression = typeof el.setValueExpression === 'string' ? el.setValueExpression : undefined;

  const base = {
    id,
    name,
    title,
    description,
    placeholder,
    isRequired,
    visibleIf,
    enableIf,
    requiredIf,
    resetValueIf,
    setValueIf,
    setValueExpression,
  };

  switch (type) {
    case 'text':
    case 'textarea': {
      return {
        ...base,
        type,
        inputType: (el.inputType as 'text' | 'email' | 'tel' | 'date' | 'time' | 'password') || 'text',
        maxLength: typeof el.maxLength === 'number' ? el.maxLength : undefined,
      };
    }

    case 'number': {
      return {
        ...base,
        type: 'number',
        min: typeof el.min === 'number' ? el.min : undefined,
        max: typeof el.max === 'number' ? el.max : undefined,
        step: typeof el.step === 'number' ? el.step : undefined,
      };
    }

    case 'radio':
    case 'checkbox':
    case 'dropdown': {
      return {
        ...base,
        type,
        choices: normalizeChoices(el.choices),
        choicesVisibleIf: typeof el.choicesVisibleIf === 'string' ? el.choicesVisibleIf : undefined,
        choicesEnableIf: typeof el.choicesEnableIf === 'string' ? el.choicesEnableIf : undefined,
        hasOther: Boolean(el.hasOther),
      };
    }

    case 'tagbox': {
      return {
        ...base,
        type: 'tagbox',
        choices: normalizeChoices(el.choices),
        choicesVisibleIf: typeof el.choicesVisibleIf === 'string' ? el.choicesVisibleIf : undefined,
        choicesEnableIf: typeof el.choicesEnableIf === 'string' ? el.choicesEnableIf : undefined,
        maxSelectedChoices: typeof el.maxSelectedChoices === 'number' ? el.maxSelectedChoices : undefined,
      };
    }

    case 'imagepicker': {
      return {
        ...base,
        type: 'imagepicker',
        multiSelect: Boolean(el.multiSelect),
        choices: normalizeImagePickerChoices(el.choices),
        choicesVisibleIf: typeof el.choicesVisibleIf === 'string' ? el.choicesVisibleIf : undefined,
        choicesEnableIf: typeof el.choicesEnableIf === 'string' ? el.choicesEnableIf : undefined,
        colCount: (el.colCount as 2 | 3 | 4) || 3,
      };
    }

    case 'rating': {
      const ratingConfig = el.ratingConfig && typeof el.ratingConfig === 'object'
        ? (el.ratingConfig as Record<string, unknown>)
        : {};
      return {
        ...base,
        type: 'rating',
        ratingConfig: {
          maxRate: typeof el.rateMax === 'number' ? el.rateMax : (ratingConfig.maxRate as number) || 5,
          minRateDescription: extractString(el.minRateDescription || ratingConfig.minRateDescription, undefined),
          maxRateDescription: extractString(el.maxRateDescription || ratingConfig.maxRateDescription, undefined),
        },
      };
    }

    case 'region_hierarchy': {
      const regConfig = el.regionConfig && typeof el.regionConfig === 'object'
        ? (el.regionConfig as Record<string, unknown>)
        : {};
      return {
        ...base,
        type: 'region_hierarchy',
        regionConfig: {
          levels: (regConfig.levels as ('province' | 'regency' | 'district' | 'village')[]) || ['province', 'regency', 'district', 'village'],
          labels: (regConfig.labels as { province: string; regency: string; district: string; village: string }) || {
            province: 'Provinsi',
            regency: 'Kabupaten/Kota',
            district: 'Kecamatan',
            village: 'Kelurahan/Desa',
          },
          saveFormat: (regConfig.saveFormat as 'id_only' | 'composite') || 'id_only',
        },
      };
    }

    case 'matrix': {
      return {
        ...base,
        type: 'matrix',
        matrixType: el.matrixType === 'multiple' ? 'multiple' : 'single',
        rows: normalizeMatrixRows(el.rows),
        columns: normalizeMatrixColumns(el.columns),
        isAllRowsRequired: Boolean(el.isAllRowsRequired),
      };
    }

    case 'matrixdropdown': {
      return {
        ...base,
        type: 'matrixdropdown',
        rows: normalizeMatrixRows(el.rows),
        columns: normalizeMatrixDropdownColumns(el.columns),
      };
    }

    case 'matrixdynamic': {
      return {
        ...base,
        type: 'matrixdynamic',
        columns: normalizeMatrixDropdownColumns(el.columns),
        minRowCount: typeof el.minRowCount === 'number' ? el.minRowCount : undefined,
        maxRowCount: typeof el.maxRowCount === 'number' ? el.maxRowCount : undefined,
        addRowText: extractString(el.addRowText, 'Tambah Baris'),
        defaultRowCount: typeof el.defaultRowCount === 'number' ? el.defaultRowCount : undefined,
      };
    }

    case 'file': {
      return {
        ...base,
        type: 'file',
        maxFileSizeMB: typeof el.maxFileSizeMB === 'number' ? el.maxFileSizeMB : 5,
        maxFiles: typeof el.maxFiles === 'number' ? el.maxFiles : 1,
        allowedExtensions: Array.isArray(el.allowedExtensions) ? (el.allowedExtensions as string[]) : ['.pdf', '.jpg', '.png'],
      };
    }

    case 'ranking': {
      return {
        ...base,
        type: 'ranking',
        choices: normalizeChoices(el.choices),
        choicesVisibleIf: typeof el.choicesVisibleIf === 'string' ? el.choicesVisibleIf : undefined,
        choicesEnableIf: typeof el.choicesEnableIf === 'string' ? el.choicesEnableIf : undefined,
        randomizeChoices: Boolean(el.randomizeChoices),
      };
    }

    case 'boolean': {
      return {
        ...base,
        type: 'boolean',
        labelTrue: extractString(el.labelTrue, 'Ya'),
        labelFalse: extractString(el.labelFalse, 'Tidak'),
        renderAs: el.renderAs === 'buttons' ? 'buttons' : 'switch',
      };
    }

    case 'signaturepad': {
      return {
        ...base,
        type: 'signaturepad',
        penColor: typeof el.penColor === 'string' ? el.penColor : '#1e293b',
        backgroundColor: typeof el.backgroundColor === 'string' ? el.backgroundColor : undefined,
        clearButtonText: extractString(el.clearButtonText, 'Hapus'),
        canvasHeight: typeof el.canvasHeight === 'number' ? el.canvasHeight : 150,
      };
    }

    case 'expression': {
      return {
        ...base,
        type: 'expression',
        expression: typeof el.expression === 'string' ? el.expression : '',
        displayStyle: (el.displayStyle as 'text' | 'badge' | 'currency' | 'percent') || 'text',
        currencyPrefix: typeof el.currencyPrefix === 'string' ? el.currencyPrefix : 'Rp ',
        decimalPlaces: typeof el.decimalPlaces === 'number' ? el.decimalPlaces : 0,
      };
    }

    case 'html': {
      return {
        ...base,
        type: 'html',
        htmlContent: extractString(el.htmlContent || el.html, ''),
      };
    }

    case 'image': {
      return {
        ...base,
        type: 'image',
        imageLink: typeof el.imageLink === 'string' ? el.imageLink : (typeof el.image === 'string' ? el.image : ''),
        altText: extractString(el.altText, ''),
        imageFit: (el.imageFit as 'contain' | 'cover' | 'fill') || 'contain',
        imageWidth: typeof el.imageWidth === 'string' ? el.imageWidth : '100%',
        imageHeight: typeof el.imageHeight === 'string' ? el.imageHeight : 'auto',
      };
    }

    case 'panel': {
      const childElements = Array.isArray(el.elements)
        ? (el.elements as unknown[]).map((child, cIdx) => normalizeSurveyElement(child, cIdx))
        : [];
      return {
        ...base,
        type: 'panel',
        elements: childElements,
        isCollapsed: Boolean(el.isCollapsed),
        allowCollapse: Boolean(el.allowCollapse),
      };
    }

    case 'paneldynamic': {
      const templateElements = Array.isArray(el.templateElements)
        ? (el.templateElements as unknown[]).map((child, cIdx) => normalizeSurveyElement(child, cIdx))
        : [];
      return {
        ...base,
        type: 'paneldynamic',
        templateElements,
        minPanelCount: typeof el.minPanelCount === 'number' ? el.minPanelCount : 1,
        maxPanelCount: typeof el.maxPanelCount === 'number' ? el.maxPanelCount : 5,
        panelAddText: extractString(el.panelAddText, 'Tambah Panel'),
        panelRemoveText: extractString(el.panelRemoveText, 'Hapus'),
        defaultPanelCount: typeof el.defaultPanelCount === 'number' ? el.defaultPanelCount : 1,
      };
    }

    case 'multipletext': {
      return {
        ...base,
        type: 'multipletext',
        items: normalizeMultipleTextItems(el.items),
        colCount: (el.colCount as 1 | 2 | 3) || 2,
      };
    }

    case 'slider': {
      return {
        ...base,
        type: 'slider',
        min: typeof el.min === 'number' ? el.min : 0,
        max: typeof el.max === 'number' ? el.max : 100,
        step: typeof el.step === 'number' ? el.step : 1,
        prefix: typeof el.prefix === 'string' ? el.prefix : undefined,
        suffix: typeof el.suffix === 'string' ? el.suffix : undefined,
        minLabel: extractString(el.minLabel, undefined),
        maxLabel: extractString(el.maxLabel, undefined),
      };
    }
  }
}

/**
 * Normalizes page branch rules
 */
export function normalizeBranchRules(rawRules: unknown): PageBranchRule[] {
  if (!Array.isArray(rawRules)) return [];

  return rawRules.map((r, idx) => {
    const obj = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
    let action: PageBranchRule['action'] = 'skipToPage';
    if (obj.action === 'completeSurvey' || obj.action === 'complete') {
      action = 'completeSurvey';
    } else if (obj.action === 'skipToQuestion') {
      action = 'skipToQuestion';
    }

    return {
      id: (obj.id as string) || makeId('rule', idx),
      expression: typeof obj.expression === 'string' ? obj.expression : '',
      action,
      targetPageId: typeof obj.targetPageId === 'string' ? obj.targetPageId : undefined,
      targetQuestionName: typeof obj.targetQuestionName === 'string' ? obj.targetQuestionName : undefined,
    };
  });
}

/**
 * Normalizes a single survey page.
 */
export function normalizeSurveyPage(rawPage: unknown, idx: number): SurveyPage {
  const p = (rawPage && typeof rawPage === 'object' ? rawPage : {}) as Record<string, unknown>;
  const name = typeof p.name === 'string' && p.name.trim() !== '' ? p.name : `page_${idx + 1}`;
  const id = (p.id as string) || makeId('page', name);
  const title = extractString(p.title, `Halaman ${idx + 1}`);
  const description = extractString(p.description, undefined);
  const visibleIf = typeof p.visibleIf === 'string' ? p.visibleIf : undefined;

  const rawElements = Array.isArray(p.elements) ? p.elements : [];
  const elements = rawElements.map((el, elIdx) => normalizeSurveyElement(el, elIdx));

  return {
    id,
    title,
    description,
    elements,
    visibleIf,
    branchRules: normalizeBranchRules(p.branchRules),
  };
}

/**
 * Normalizes survey triggers (SurveyJS standard trigger types).
 */
export function normalizeSurveyTriggers(rawTriggers: unknown): SurveyTrigger[] {
  if (!Array.isArray(rawTriggers)) return [];

  return rawTriggers.map((t, idx) => {
    const obj = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
    let type = (obj.type as string) || 'complete';
    // Support SurveyJS "skip" trigger
    if (type === 'skip') {
      type = 'skiptrigger';
    }

    const id = (obj.id as string) || makeId('trig', idx);
    const expression = typeof obj.expression === 'string' ? obj.expression : '';

    return {
      id,
      type: type as SurveyTrigger['type'],
      expression,
      setToName: typeof obj.setToName === 'string' ? obj.setToName : undefined,
      setValue: obj.setValue,
      fromName: typeof obj.fromName === 'string' ? obj.fromName : undefined,
      runExpression: typeof obj.runExpression === 'string' ? obj.runExpression : undefined,
      gotoName: typeof obj.gotoName === 'string' ? obj.gotoName : undefined,
    } as SurveyTrigger;
  });
}

/**
 * Normalizes survey calculated values.
 */
export function normalizeCalculatedValues(rawCalcs: unknown): SurveyCalculatedValue[] {
  if (!Array.isArray(rawCalcs)) return [];

  return rawCalcs.map((c, idx) => {
    const obj = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name : `calc_${idx + 1}`;
    const id = (obj.id as string) || makeId('calc', name);
    const expression = typeof obj.expression === 'string' ? obj.expression : '';
    const includeIntoResult = obj.includeIntoResult !== false;

    return {
      id,
      name,
      expression,
      includeIntoResult,
    };
  });
}

/**
 * Normalizes conditional completed HTML settings.
 */
export function normalizeConditionalCompletedHtml(rawList: unknown): ConditionalCompletedHtml[] {
  if (!Array.isArray(rawList)) return [];

  return rawList.map((c, idx) => {
    const obj = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
    return {
      id: (obj.id as string) || makeId('cond', idx),
      expression: typeof obj.expression === 'string' ? obj.expression : '',
      html: extractString(obj.html, ''),
    };
  });
}

/**
 * Main Schema Normalizer:
 * Converts any standard SurveyJS or custom survey JSON schema into a completely safe,
 * conforming SurveySchema guaranteed to have valid unique IDs, normalized types,
 * flat strings, and all expected structures.
 */
export function normalizeSurveySchema(rawJson: unknown): SurveySchema {
  if (!rawJson || typeof rawJson !== 'object') {
    throw new Error('Skema kuesioner tidak valid atau bukan berupa objek.');
  }

  const raw = rawJson as Record<string, unknown>;

  const id = (raw.id as string) || makeId('survey');
  const title = extractString(raw.title, 'Survei Tanpa Judul');
  const description = extractString(raw.description, undefined);

  // Determine navigation mode (wizard by default or scroll if single page specified)
  let navigationMode: 'wizard' | 'scroll' = 'wizard';
  if (raw.navigationMode === 'scroll' || raw.navigationMode === 'wizard') {
    navigationMode = raw.navigationMode;
  } else if (raw.isSinglePage === true) {
    navigationMode = 'scroll';
  }

  // Normalize pages
  let pages: SurveyPage[] = [];
  if (Array.isArray(raw.pages) && raw.pages.length > 0) {
    pages = raw.pages.map((p, pIdx) => normalizeSurveyPage(p, pIdx));
  } else {
    // Default page if none provided
    pages = [
      {
        id: makeId('page', 'default'),
        title: 'Halaman 1',
        elements: [],
      },
    ];
  }

  // Normalize triggers & calculated values
  const triggers = normalizeSurveyTriggers(raw.triggers);
  const calculatedValues = normalizeCalculatedValues(raw.calculatedValues);
  const completedHtmlOnCondition = normalizeConditionalCompletedHtml(raw.completedHtmlOnCondition);

  return {
    id,
    title,
    description,
    navigationMode,
    pages,
    triggers,
    calculatedValues,
    theme: raw.theme && typeof raw.theme === 'object' ? (raw.theme as SurveySchema['theme']) : undefined,
    showCompletedPage: raw.showCompletedPage !== false,
    completedHtml: extractString(raw.completedHtml, undefined),
    completedHtmlOnCondition,
    navigateToUrl: typeof raw.navigateToUrl === 'string' ? raw.navigateToUrl : undefined,
  };
}
