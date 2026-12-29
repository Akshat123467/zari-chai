import { CONCRETE_CALCULATORS } from './calcs/concrete.ts';
import { FRAMING_CALCULATORS } from './calcs/framing.ts';
import { INTERIOR_CALCULATORS } from './calcs/interior.ts';
import { LANDSCAPING_CALCULATORS } from './calcs/landscaping.ts';
import type { CalculatorDef, CalculatorSlug, HubDef, HubSlug } from './types.ts';

export const HUBS: HubDef[] = [
  {
    slug: 'concrete-masonry',
    name: 'Concrete & Masonry',
    shortName: 'Concrete',
    description: 'Slabs, footings, columns, rebar grids, bricks, CMU blocks, and mortar.',
    longDescription:
      'Precision estimators for structural concrete pours, reinforcing steel layouts, and block or brick wall assemblies with real-world bag yield tables and waste factors.',
    calculators: ['concrete-slab', 'rebar-grid', 'brick-block'],
  },
  {
    slug: 'landscaping-earthwork',
    name: 'Landscaping & Earthwork',
    shortName: 'Earthwork',
    description: 'Gravel, crushed stone, mulch, topsoil, sod rolls, and asphalt tonnage.',
    longDescription:
      'Convert area and depth straight into bulk cubic yards, cubic meters, and true delivery tonnage across driveways, patios, lawns, and garden beds.',
    calculators: ['gravel-mulch', 'topsoil-sod', 'asphalt'],
  },
  {
    slug: 'framing-roofing',
    name: 'Framing, Roofing & Wood',
    shortName: 'Framing',
    description: 'Stair stringers, roof pitch & shingles, deck boards, fences, and board feet.',
    longDescription:
      'Code-aware framing geometry calculators with live SVG diagrams for stair layouts, rafter slopes, decking joists, privacy fences, and lumber volume pricing.',
    calculators: ['stair-stringer', 'roof-pitch', 'deck-boards', 'fence-post', 'board-feet'],
  },
  {
    slug: 'interior-finishing',
    name: 'Interior & Finishing',
    shortName: 'Interior',
    description: 'Drywall sheets, tile & grout coverage, paint & primer, and unit conversions.',
    longDescription:
      'Fast finishing takeoffs for room remodels including automatic door/window deductions, tile carton sizing, paint coats, and cross-system unit converters.',
    calculators: ['drywall', 'tile-grout', 'paint-coverage', 'cubic-yards'],
  },
];

export const ALL_CALCULATORS: CalculatorDef[] = [
  ...CONCRETE_CALCULATORS,
  ...LANDSCAPING_CALCULATORS,
  ...FRAMING_CALCULATORS,
  ...INTERIOR_CALCULATORS,
];

export const CALCULATOR_MAP: Record<CalculatorSlug, CalculatorDef> = ALL_CALCULATORS.reduce(
  (acc, calc) => {
    acc[calc.slug] = calc;
    return acc;
  },
  {} as Record<CalculatorSlug, CalculatorDef>
);

export const HUB_MAP: Record<HubSlug, HubDef> = HUBS.reduce(
  (acc, hub) => {
    acc[hub.slug] = hub;
    return acc;
  },
  {} as Record<HubSlug, HubDef>
);

export function getCalculator(slug: string): CalculatorDef | undefined {
  return CALCULATOR_MAP[slug as CalculatorSlug];
}

export function getHub(slug: string): HubDef | undefined {
  return HUB_MAP[slug as HubSlug];
}

export function getCalculatorsByHub(hubSlug: HubSlug): CalculatorDef[] {
  const hub = HUB_MAP[hubSlug];
  if (!hub) return [];
  return hub.calculators.map((slug) => CALCULATOR_MAP[slug]).filter(Boolean);
}
