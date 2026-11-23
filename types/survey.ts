// types/survey.ts

export type NavigationMode = 'wizard' | 'scroll';

export type QuestionType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'multipletext'
  | 'slider'
  | 'radio'
  | 'checkbox'
  | 'dropdown'
  | 'tagbox'
  | 'imagepicker'
  | 'rating'
  | 'region_hierarchy'
  | 'matrix'
  | 'matrixdropdown'
  | 'matrixdynamic'
  | 'file'
  | 'ranking'
  | 'boolean'
  | 'signaturepad'
  | 'expression'
  | 'html'
  | 'image'
  | 'panel'
  | 'paneldynamic';

export interface ChoiceOption {
  id: string;
  label: string;
  value: string;
  visibleIf?: string; // Conditional visibility for this specific choice item
  enableIf?: string; // Conditional enable/disable for this specific choice item
}

export interface ImagePickerChoice {
  id: string;
  value: string;
  text: string;
  imageLink: string;
  visibleIf?: string;
  enableIf?: string;
}

export type RegionLevel = 'province' | 'regency' | 'district' | 'village';

export interface RegionHierarchyConfig {
  levels: RegionLevel[];
  labels: {
    province: string;
    regency: string;
    district: string;
    village: string;
  };
  saveFormat: 'id_only' | 'composite';
}

export interface RatingConfig {
  maxRate: number; // default 5
  minRateDescription?: string;
  maxRateDescription?: string;
}

export interface MatrixRow {
  id: string;
  text: string;
  value: string;
}

export interface MatrixColumn {
  id: string;
  text: string;
  value: string;
}

export type MatrixCellType = 'text' | 'number' | 'dropdown' | 'checkbox' | 'rating';

export interface MatrixDropdownColumn {
  id: string;
  name: string; // key of the column inside the row object
  title: string;
  cellType: MatrixCellType;
  placeholder?: string;
  choices?: ChoiceOption[]; // for dropdown or checkbox cell
}

export interface MultipleTextItem {
  id: string;
  name: string; // key inside the parent object: e.g. "firstName"
  title: string;
  placeholder?: string;
  inputType?: 'text' | 'email' | 'number' | 'tel' | 'date';
  isRequired?: boolean;
}

// ==========================================
// Survey Logic & Conditional Rules Types
// ==========================================

export type LogicOperator =
  | '='
  | '!='
  | '<'
  | '<='
  | '>'
  | '>='
  | 'empty'
  | 'notempty'
  | 'contains'
  | 'notcontains';

export type LogicConjunction = 'and' | 'or';

export interface LogicConditionRule {
  id: string;
  field: string; // Question name identifier, e.g. "umur", "pekerjaan"
  operator: LogicOperator;
  value?: string | number | boolean;
}

export interface LogicConditionGroup {
  id: string;
  conjunction: LogicConjunction; // 'and' | 'or'
  conditions: (LogicConditionRule | LogicConditionGroup)[];
}

// ==========================================
// Page Branching & Skip Logic Types
// ==========================================

export type PageBranchAction = 'skipToPage' | 'completeSurvey' | 'skipToQuestion';

export interface PageBranchRule {
  id: string;
  action: PageBranchAction;
  targetPageId?: string; // target page to jump to if action is 'skipToPage'
  targetQuestionName?: string; // target question to jump to if action is 'skipToQuestion'
  expression?: string; // SurveyJS string expression: e.g. "{usia} < 18"
  expressionGroup?: LogicConditionGroup;
}

export type MaskType = 'none' | 'currency' | 'nik' | 'phone' | 'pattern';

export interface BaseQuestionElement {
  id: string;
  name: string; // Unique key identifier (used in answers object & logic expression: {name})
  type: QuestionType;
  title: string;
  description?: string;
  placeholder?: string;
  isRequired: boolean;
  startWithNewLine?: boolean; // Layout: true = new row, false = same row with previous question (multi-column)
  width?: string; // Optional custom width (e.g. '50%', '33%')
  visibleIf?: string; // String expression: e.g. "{pekerjaan} = 'PNS' and {umur} >= 25"
  enableIf?: string; // Read-only / active expression
  requiredIf?: string; // Dynamic mandatory expression
  resetValueIf?: string; // Expression to clear/reset answer if condition met
  setValueIf?: string; // Expression to conditionally set answer
  setValueExpression?: string; // Formula or static value expression when setValueIf is met
  visibleIfGroup?: LogicConditionGroup;
  enableIfGroup?: LogicConditionGroup;
  requiredIfGroup?: LogicConditionGroup;
  resetValueIfGroup?: LogicConditionGroup;
  setValueIfGroup?: LogicConditionGroup;
}

export interface TextQuestionElement extends BaseQuestionElement {
  type: 'text' | 'textarea';
  inputType?: 'text' | 'email' | 'tel' | 'date' | 'time' | 'password';
  maxLength?: number;
  maskType?: MaskType;
  maskPattern?: string;
  currencyPrefix?: string;
  saveMaskedValue?: boolean;
}

export interface NumberQuestionElement extends BaseQuestionElement {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
}

export interface MultipleTextQuestionElement extends BaseQuestionElement {
  type: 'multipletext';
  items: MultipleTextItem[];
  colCount?: 1 | 2 | 3;
}

export interface SliderQuestionElement extends BaseQuestionElement {
  type: 'slider';
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  minLabel?: string;
  maxLabel?: string;
}

export interface ChoiceQuestionElement extends BaseQuestionElement {
  type: 'radio' | 'checkbox' | 'dropdown';
  choices: ChoiceOption[];
  choicesVisibleIf?: string; // Global choice visibility expression with {item} variable
  choicesEnableIf?: string;
  hasOther?: boolean; // allow respondent to type custom "Other" answer
}

export interface TagboxQuestionElement extends BaseQuestionElement {
  type: 'tagbox';
  choices: ChoiceOption[];
  choicesVisibleIf?: string;
  choicesEnableIf?: string;
  maxSelectedChoices?: number;
}

export interface ImagePickerQuestionElement extends BaseQuestionElement {
  type: 'imagepicker';
  multiSelect?: boolean;
  choices: ImagePickerChoice[];
  choicesVisibleIf?: string;
  choicesEnableIf?: string;
  colCount?: 2 | 3 | 4;
}

export interface RatingQuestionElement extends BaseQuestionElement {
  type: 'rating';
  ratingConfig: RatingConfig;
}

export interface RegionQuestionElement extends BaseQuestionElement {
  type: 'region_hierarchy';
  regionConfig: RegionHierarchyConfig;
}

export interface MatrixQuestionElement extends BaseQuestionElement {
  type: 'matrix';
  matrixType: 'single' | 'multiple'; // single (radio grid) or multiple (checkbox grid)
  rows: MatrixRow[];
  columns: MatrixColumn[];
  isAllRowsRequired?: boolean;
}

export interface MatrixDropdownQuestionElement extends BaseQuestionElement {
  type: 'matrixdropdown';
  rows: MatrixRow[];
  columns: MatrixDropdownColumn[];
}

export interface MatrixDynamicQuestionElement extends BaseQuestionElement {
  type: 'matrixdynamic';
  columns: MatrixDropdownColumn[];
  minRowCount?: number;
  maxRowCount?: number;
  addRowText?: string;
  defaultRowCount?: number;
}

export interface FileQuestionElement extends BaseQuestionElement {
  type: 'file';
  maxFileSizeMB: number; // e.g. 5, 10, 20 MB
  maxFiles: number; // 1 for single file, or e.g. 5
  allowedExtensions: string[]; // e.g. ['.pdf', '.jpg', '.png', '.docx']
}

export interface RankingQuestionElement extends BaseQuestionElement {
  type: 'ranking';
  choices: ChoiceOption[];
  choicesVisibleIf?: string;
  choicesEnableIf?: string;
  randomizeChoices?: boolean;
}

export interface BooleanQuestionElement extends BaseQuestionElement {
  type: 'boolean';
  labelTrue?: string; // default: "Ya"
  labelFalse?: string; // default: "Tidak"
  renderAs?: 'switch' | 'buttons'; // toggle switch vs segmented buttons
}

export interface SignatureQuestionElement extends BaseQuestionElement {
  type: 'signaturepad';
  penColor?: string; // default "#1e293b"
  backgroundColor?: string;
  clearButtonText?: string;
  canvasHeight?: number; // default 150
}

export interface ExpressionQuestionElement extends BaseQuestionElement {
  type: 'expression';
  expression: string; // e.g. "{harga} * {jumlah}" or "{nilai_1} + {nilai_2}"
  displayStyle?: 'text' | 'badge' | 'currency' | 'percent';
  currencyPrefix?: string; // default "Rp "
  decimalPlaces?: number;
}

export interface HtmlQuestionElement extends BaseQuestionElement {
  type: 'html';
  htmlContent: string;
}

export interface ImagePresentationElement extends BaseQuestionElement {
  type: 'image';
  imageLink: string;
  altText?: string;
  imageFit?: 'contain' | 'cover' | 'fill';
  imageWidth?: string; // e.g. "100%", "400px"
  imageHeight?: string; // e.g. "250px", "auto"
}

export interface PanelElement extends BaseQuestionElement {
  type: 'panel';
  elements: SurveyElement[];
  isCollapsed?: boolean;
  allowCollapse?: boolean;
}

export interface PanelDynamicElement extends BaseQuestionElement {
  type: 'paneldynamic';
  templateElements: SurveyElement[];
  minPanelCount?: number;
  maxPanelCount?: number;
  panelAddText?: string;
  panelRemoveText?: string;
  defaultPanelCount?: number;
  panelPrevText?: string;
  panelNextText?: string;
}

export type SurveyElement =
  | TextQuestionElement
  | NumberQuestionElement
  | MultipleTextQuestionElement
  | SliderQuestionElement
  | ChoiceQuestionElement
  | TagboxQuestionElement
  | ImagePickerQuestionElement
  | RatingQuestionElement
  | RegionQuestionElement
  | MatrixQuestionElement
  | MatrixDropdownQuestionElement
  | MatrixDynamicQuestionElement
  | FileQuestionElement
  | RankingQuestionElement
  | BooleanQuestionElement
  | SignatureQuestionElement
  | ExpressionQuestionElement
  | HtmlQuestionElement
  | ImagePresentationElement
  | PanelElement
  | PanelDynamicElement;

// ==========================================
// Survey Triggers & Calculated Values Types (SurveyJS Standard)
// ==========================================

export type SurveyTriggerType =
  | 'setvalue'
  | 'copyvalue'
  | 'complete'
  | 'runexpression'
  | 'resetvalue'
  | 'skiptrigger'
  | 'skip';

export interface BaseSurveyTrigger {
  id: string;
  type: SurveyTriggerType;
  expression: string; // SurveyJS expression, e.g. "{usia} < 17"
  expressionGroup?: LogicConditionGroup;
}

export interface SetValueTrigger extends BaseSurveyTrigger {
  type: 'setvalue';
  setToName: string; // Target question name
  setValue: unknown; // Static value to set
}

export interface CopyValueTrigger extends BaseSurveyTrigger {
  type: 'copyvalue';
  fromName: string; // Question to copy value from
  setToName: string; // Target question to paste value into
}

export interface CompleteTrigger extends BaseSurveyTrigger {
  type: 'complete';
}

export interface RunExpressionTrigger extends BaseSurveyTrigger {
  type: 'runexpression';
  setToName: string; // Target question name
  runExpression: string; // Expression to evaluate, e.g. "{gaji} * 12"
}

export interface ResetValueTrigger extends BaseSurveyTrigger {
  type: 'resetvalue';
  setToName: string; // Target question name to reset/clear
}

export interface SkipTrigger extends BaseSurveyTrigger {
  type: 'skiptrigger' | 'skip';
  gotoName: string; // Target question name to jump/skip to
}

export type SurveyTrigger =
  | SetValueTrigger
  | CopyValueTrigger
  | CompleteTrigger
  | RunExpressionTrigger
  | ResetValueTrigger
  | SkipTrigger;

export interface SurveyCalculatedValue {
  id: string;
  name: string; // Variable name, referenced as {name}
  expression: string; // e.g. "iif({age} >= 18, 'Dewasa', 'Anak')" or "sum({score1}, {score2})"
  includeIntoResult?: boolean; // Whether to include in submitted payload (default: true)
}

// ==========================================
// Survey Theme & Branding Types (SurveyJS Standard)
// ==========================================

export type SurveyThemeName =
  | 'orange'
  | 'blue'
  | 'indigo'
  | 'emerald'
  | 'violet'
  | 'rose'
  | 'amber'
  | 'slate'
  | 'cyan'
  | 'custom';

export type SurveyThemeMode = 'light' | 'dark' | 'auto';
export type SurveyLogoPosition = 'left' | 'center' | 'right';
export type SurveyBorderRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type SurveyHeaderView = 'basic' | 'card' | 'banner';

export interface ConditionalCompletedHtml {
  id: string;
  expression: string;
  expressionGroup?: LogicConditionGroup;
  html: string;
}

export interface SurveyThemeConfig {
  themeName?: SurveyThemeName;
  primaryColor?: string; // hex code, default '#4f46e5'
  backgroundColor?: string;
  surfaceColor?: string;
  fontFamily?: 'Inter' | 'Plus Jakarta Sans' | 'Roboto' | 'Poppins' | 'Merriweather';
  borderRadius?: SurveyBorderRadius;
  headerView?: SurveyHeaderView;
  logo?: string;
  logoPosition?: SurveyLogoPosition;
  logoWidth?: number;
  logoHeight?: number;
}

export interface SurveyPage {
  id: string;
  name?: string;
  title: string;
  description?: string;
  elements: SurveyElement[];
  visibleIf?: string; // String expression: e.g. "{status_kerja} = 'bekerja'"
  visibleIfGroup?: LogicConditionGroup;
  branchRules?: PageBranchRule[]; // Rules evaluated when clicking "Next" on wizard navigation
}

export interface SurveySchema {
  id: string;
  title: string;
  description?: string;
  navigationMode: NavigationMode;
  pages: SurveyPage[];
  triggers?: SurveyTrigger[];
  calculatedValues?: SurveyCalculatedValue[];
  theme?: SurveyThemeConfig;
  showCompletedPage?: boolean;
  completedHtml?: string;
  completedHtmlOnCondition?: ConditionalCompletedHtml[];
  navigateToUrl?: string;
}
