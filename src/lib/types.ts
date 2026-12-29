export type UnitSystem = 'imperial' | 'metric';

export type HubSlug =
  | 'concrete-masonry'
  | 'landscaping-earthwork'
  | 'framing-roofing'
  | 'interior-finishing';

export type CalculatorSlug =
  | 'concrete-slab'
  | 'rebar-grid'
  | 'brick-block'
  | 'gravel-mulch'
  | 'topsoil-sod'
  | 'asphalt'
  | 'stair-stringer'
  | 'roof-pitch'
  | 'deck-boards'
  | 'fence-post'
  | 'board-feet'
  | 'drywall'
  | 'tile-grout'
  | 'paint-coverage'
  | 'cubic-yards';

export type FieldType = 'number' | 'select' | 'toggle';

export interface SelectOption {
  value: string;
  labelImperial: string;
  labelMetric?: string;
}

export interface InputFieldDef {
  id: string;
  labelImperial: string;
  labelMetric?: string;
  unitImperial?: string;
  unitMetric?: string;
  type: FieldType;
  defaultValue: number | string | boolean;
  /** Used to convert imperial <-> metric values when unit system changes */
  dimensionType?:
    | 'ft_m'
    | 'in_cm'
    | 'in_mm'
    | 'sqft_sqm'
    | 'cuyd_cum'
    | 'price_bf_cum'
    | 'price_cuyd_cum'
    | 'price_ton_tonne'
    | 'none';
  min?: number;
  max?: number;
  step?: number;
  options?: SelectOption[];
  helpText?: string;
  showWhen?: (values: Record<string, number | string | boolean>) => boolean;
}

export interface ResultMetric {
  label: string;
  value: string;
  sublabel?: string;
  primary?: boolean;
}

export interface BreakdownRow {
  item: string;
  quantity: string;
  note?: string;
}

export interface CalculationOutput {
  headlineValue: string;
  headlineUnit: string;
  headlineLabel: string;
  metrics: ResultMetric[];
  breakdown: BreakdownRow[];
  seoSnippet: string;
  codeAlert?: {
    status: 'ok' | 'warning';
    text: string;
  };
  /** Structured numeric geometry passed to live 2D SVG blueprint */
  diagramData: Record<string, number | string | boolean>;
}

export interface ReferenceTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface NextStepLink {
  slug: CalculatorSlug;
  label: string;
  reason: string;
}

export interface CalculatorDef {
  slug: CalculatorSlug;
  hub: HubSlug;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  metaTitleBase: string;
  supportsWaste: boolean;
  defaultWaste: number;
  fields: InputFieldDef[];
  calculate: (
    values: Record<string, number | string | boolean>,
    unit: UnitSystem,
    wastePct: number
  ) => CalculationOutput;
  formulaTitle: string;
  formulaEquations: string[];
  referenceText: string[];
  referenceTable: ReferenceTable;
  faqs: FAQItem[];
  nextSteps: NextStepLink[];
}

export interface HubDef {
  slug: HubSlug;
  name: string;
  shortName: string;
  description: string;
  longDescription: string;
  calculators: CalculatorSlug[];
}

export interface PresetDef {
  slug: CalculatorSlug;
  presetId: string;
  label: string;
  shortTitle: string;
  seoHeading: string;
  description: string;
  /** Values stored in Imperial baseline; converted cleanly if user toggles Metric */
  imperialValues: Record<string, number | string | boolean>;
  /** Preferred default display unit for this preset URL (e.g. metric for 3x4m-slab) */
  defaultUnit?: UnitSystem;
  wastePct?: number;
}
