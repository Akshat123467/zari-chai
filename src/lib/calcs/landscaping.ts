import type { CalculatorDef } from '../types.ts';
import {
  CUFT_TO_CUM,
  CUYD_TO_CUM,
  FT_TO_M,
  IN_TO_CM,
  US_TON_TO_METRIC_TONNE,
  fmt,
  fmtInt,
  num,
  str,
} from '../units.ts';

const BULK_DENSITY_LBS_PER_YD: Record<string, { label: string; lbsPerYd: number; kgPerM3: number }> = {
  crushed_stone: { label: 'Crushed Stone (#57 / Base)', lbsPerYd: 2800, kgPerM3: 1660 },
  pea_gravel: { label: 'Pea Gravel', lbsPerYd: 2700, kgPerM3: 1600 },
  river_rock: { label: 'River Rock', lbsPerYd: 2600, kgPerM3: 1540 },
  decomposed_granite: { label: 'Decomposed Granite', lbsPerYd: 3000, kgPerM3: 1780 },
  hardwood_mulch: { label: 'Hardwood Bark Mulch', lbsPerYd: 700, kgPerM3: 415 },
  play_sand: { label: 'Washed Sand', lbsPerYd: 2700, kgPerM3: 1600 },
};

export const LANDSCAPING_CALCULATORS: CalculatorDef[] = [
  {
    slug: 'gravel-mulch',
    hub: 'landscaping-earthwork',
    name: 'Gravel, Crushed Stone & Mulch Calculator',
    shortName: 'Gravel & Mulch',
    tagline: 'Calculate cubic yards, cubic meters, weight in tons/tonnes, and bag counts.',
    description:
      'Estimate volume and exact delivery tonnage for driveways, slab sub-bases, French drains, pathways, and garden mulch beds using true material densities.',
    metaTitleBase: 'Gravel & Mulch Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'material',
        labelImperial: 'Material Type',
        type: 'select',
        defaultValue: 'crushed_stone',
        dimensionType: 'none',
        options: [
          { value: 'crushed_stone', labelImperial: 'Crushed Stone / Driveway Base (2,800 lb/yd³)', labelMetric: 'Crushed Stone (1,660 kg/m³)' },
          { value: 'pea_gravel', labelImperial: 'Pea Gravel (2,700 lb/yd³)', labelMetric: 'Pea Gravel (1,600 kg/m³)' },
          { value: 'river_rock', labelImperial: 'River Rock (2,600 lb/yd³)', labelMetric: 'River Rock (1,540 kg/m³)' },
          { value: 'decomposed_granite', labelImperial: 'Decomposed Granite (3,000 lb/yd³)', labelMetric: 'Decomposed Granite (1,780 kg/m³)' },
          { value: 'hardwood_mulch', labelImperial: 'Hardwood Mulch (700 lb/yd³)', labelMetric: 'Hardwood Mulch (415 kg/m³)' },
          { value: 'play_sand', labelImperial: 'Washed Sand (2,700 lb/yd³)', labelMetric: 'Washed Sand (1,600 kg/m³)' },
        ],
      },
      {
        id: 'length',
        labelImperial: 'Area Length',
        labelMetric: 'Area Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 20,
        dimensionType: 'ft_m',
        min: 0.5,
        step: 0.5,
      },
      {
        id: 'width',
        labelImperial: 'Area Width',
        labelMetric: 'Area Width',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'ft_m',
        min: 0.5,
        step: 0.5,
      },
      {
        id: 'depth',
        labelImperial: 'Material Depth',
        labelMetric: 'Material Depth',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 4,
        dimensionType: 'in_cm',
        min: 0.5,
        step: 0.5,
      },
      {
        id: 'pricePerTon',
        labelImperial: 'Price per Ton',
        labelMetric: 'Price per Tonne',
        unitImperial: '$/ton',
        unitMetric: '$/t',
        type: 'number',
        defaultValue: 45,
        dimensionType: 'price_ton_tonne',
        min: 0,
        step: 5,
      },
    ],
    calculate: (values, unit, wastePct) => {
      const materialKey = str(values.material, 'crushed_stone');
      const mat = BULK_DENSITY_LBS_PER_YD[materialKey] ?? BULK_DENSITY_LBS_PER_YD.crushed_stone;
      const lenFt = unit === 'imperial' ? num(values.length, 20) : num(values.length, 6.1) / FT_TO_M;
      const widFt = unit === 'imperial' ? num(values.width, 12) : num(values.width, 3.66) / FT_TO_M;
      const depthIn = unit === 'imperial' ? num(values.depth, 4) : num(values.depth, 10) / IN_TO_CM;
      const pricePerTon = Math.max(0, num(values.pricePerTon, 45));

      const rawCuFt = lenFt * widFt * (depthIn / 12);
      const totalCuFt = rawCuFt * (1 + wastePct / 100);
      const totalCuYd = totalCuFt / 27;
      const totalCuM = totalCuYd * CUYD_TO_CUM;

      const totalLbs = totalCuYd * mat.lbsPerYd;
      const totalUsTons = totalLbs / 2000;
      const totalMetricTonnes = totalUsTons * US_TON_TO_METRIC_TONNE;

      // Mulch comes in 2 cu ft bags; gravel typically 0.5 cu ft bags
      const isMulch = materialKey === 'hardwood_mulch';
      const bagVolCuFt = isMulch ? 2 : 0.5;
      const bagCount = Math.ceil(totalCuFt / bagVolCuFt);
      const estCost = (unit === 'imperial' ? totalUsTons : totalMetricTonnes) * pricePerTon;

      return {
        headlineValue: unit === 'imperial' ? fmt(totalUsTons, 2) : fmt(totalMetricTonnes, 2),
        headlineUnit: unit === 'imperial' ? 'US tons' : 'tonnes',
        headlineLabel: `Estimated ${mat.label} Weight (+${wastePct}% waste)`,
        metrics: [
          {
            label: 'Volume (cu yd)',
            value: fmt(totalCuYd, 2),
            sublabel: `${fmt(totalCuFt, 0)} cu ft`,
            primary: unit === 'imperial',
          },
          {
            label: 'Volume (m³)',
            value: fmt(totalCuM, 2),
            sublabel: 'Metric bulk volume',
            primary: unit === 'metric',
          },
          {
            label: isMulch ? '2 cu ft Bags' : '0.5 cu ft Bags',
            value: fmtInt(bagCount),
            sublabel: isMulch ? 'Standard mulch bag' : 'Standard stone bag',
          },
          {
            label: 'Est. Material Cost',
            value: `$${fmt(estCost, 0)}`,
            sublabel: 'Excludes delivery fee',
          },
        ],
        breakdown: [
          { item: 'Surface area', quantity: unit === 'imperial' ? `${fmt(lenFt * widFt, 0)} sq ft` : `${fmt(lenFt * widFt * 0.092903, 1)} m²` },
          { item: 'Net volume (uncompacted)', quantity: unit === 'imperial' ? `${fmt(rawCuFt / 27, 2)} yd³` : `${fmt(rawCuFt * CUFT_TO_CUM, 2)} m³` },
          { item: 'Bulk density used', quantity: unit === 'imperial' ? `${mat.lbsPerYd.toLocaleString()} lb/yd³` : `${mat.kgPerM3.toLocaleString()} kg/m³` },
          { item: 'Approximate truck load', quantity: totalUsTons <= 1.2 ? '1 pickup bed load' : totalUsTons <= 12 ? 'Single dump truck load' : 'Multi-load / tandem dump' },
        ],
        seoSnippet: `${fmt(totalCuYd, 2)} yd³ / ${fmt(totalUsTons, 2)} tons`,
        diagramData: {
          mode: 'layer',
          length: num(values.length, unit === 'imperial' ? 20 : 6.1),
          width: num(values.width, unit === 'imperial' ? 12 : 3.66),
          depth: num(values.depth, unit === 'imperial' ? 4 : 10),
          label: mat.label,
          unit,
        },
      };
    },
    formulaTitle: 'Aggregate Volume & Tonnage Formulas',
    formulaEquations: [
      'Cubic Yards = (Length (ft) × Width (ft) × Depth (in) ÷ 12) ÷ 27',
      'US Tons = Cubic Yards × Material Density (lb/yd³) ÷ 2,000',
      'Metric Tonnes = Cubic Meters × Density (kg/m³) ÷ 1,000',
      'Compaction Allowance = Multiply by 1.10 to 1.15 for driveways & sub-bases',
    ],
    referenceText: [
      'Bulk stone quarries sell aggregate by weight (short tons or metric tonnes), while landscape yards and mulch suppliers usually price by volume (cubic yards or cubic meters). Knowing both values lets you compare quotes accurately.',
      'For compacted gravel driveways and concrete slab sub-bases, add 10% to 15% over theoretical volume because angular crushed stone settles tightly when rolled with a plate compactor. A standard 1-ton dump trailer or full-size pickup holds roughly 0.7 to 1.0 cubic yards of stone safely without overloading suspension.',
    ],
    referenceTable: {
      title: 'Typical Bulk Material Densities & Depths',
      headers: ['Material', 'Density (US)', 'Density (Metric)', 'Recommended Depth'],
      rows: [
        ['Crushed Stone (#57)', '2,800 lb/yd³ (1.4 t/yd³)', '1,660 kg/m³', '4–6 in (Driveway / Sub-base)'],
        ['Pea Gravel', '2,700 lb/yd³ (1.35 t/yd³)', '1,600 kg/m³', '2–3 in (Walkways & Patios)'],
        ['River Rock', '2,600 lb/yd³ (1.3 t/yd³)', '1,540 kg/m³', '3–4 in (Drainage & Beds)'],
        ['Decomposed Granite', '3,000 lb/yd³ (1.5 t/yd³)', '1,780 kg/m³', '3–4 in (Compacted Paths)'],
        ['Hardwood Mulch', '700 lb/yd³ (0.35 t/yd³)', '415 kg/m³', '2–3 in (Garden Beds)'],
      ],
    },
    faqs: [
      {
        question: 'How many tons is 1 cubic yard of gravel?',
        answer:
          'One cubic yard of standard crushed stone or driveway gravel weighs approximately 1.4 US tons (2,800 lbs), or about 1.27 metric tonnes.',
      },
      {
        question: 'How deep should gravel be for a driveway?',
        answer:
          'Install 4 to 6 inches (10–15 cm) of coarse base stone (#2 or road base) topped with 2 to 3 inches of smaller #57 crushed stone over geotextile fabric.',
      },
      {
        question: 'How many bags of mulch are in a cubic yard?',
        answer:
          'A cubic yard contains 27 cubic feet, which equals 13.5 standard 2-cubic-foot bags (or 9 bags of 3-cubic-foot mulch).',
      },
      {
        question: 'Do I need extra material for compaction?',
        answer:
          'Yes. Angular crushed stone and decomposed granite compact by roughly 10% to 15% once watered and tamped, so order at least 10% extra.',
      },
    ],
    nextSteps: [
      {
        slug: 'concrete-slab',
        label: 'Concrete Slab Calculator',
        reason: 'Size concrete thickness directly over your gravel base.',
      },
      {
        slug: 'asphalt',
        label: 'Asphalt Tonnage Calculator',
        reason: 'Compare hot-mix paving tonnage on top of your base.',
      },
    ],
  },
  {
    slug: 'topsoil-sod',
    hub: 'landscaping-earthwork',
    name: 'Topsoil & Sod Roll Calculator',
    shortName: 'Topsoil & Sod',
    tagline: 'Calculate screened topsoil cubic yards and exact sod rolls or pallets needed.',
    description:
      'Plan lawn renovations and raised beds with instant topsoil volume, 40 lb bag equivalents, and exact turf sod roll and pallet counts.',
    metaTitleBase: 'Topsoil & Sod Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'mode',
        labelImperial: 'Calculation Mode',
        type: 'select',
        defaultValue: 'both',
        dimensionType: 'none',
        options: [
          { value: 'both', labelImperial: 'Both Topsoil & Sod' },
          { value: 'topsoil', labelImperial: 'Topsoil Only' },
          { value: 'sod', labelImperial: 'Sod Rolls / Pallets Only' },
        ],
      },
      {
        id: 'length',
        labelImperial: 'Lawn Length',
        labelMetric: 'Lawn Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 40,
        dimensionType: 'ft_m',
        min: 1,
        step: 1,
      },
      {
        id: 'width',
        labelImperial: 'Lawn Width',
        labelMetric: 'Lawn Width',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 25,
        dimensionType: 'ft_m',
        min: 1,
        step: 1,
      },
      {
        id: 'soilDepth',
        labelImperial: 'Topsoil Depth',
        labelMetric: 'Topsoil Depth',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 4,
        dimensionType: 'in_cm',
        min: 1,
        step: 0.5,
        showWhen: (v) => v.mode !== 'sod',
      },
      {
        id: 'rollSize',
        labelImperial: 'Sod Roll Coverage',
        type: 'select',
        defaultValue: '10',
        dimensionType: 'none',
        showWhen: (v) => v.mode !== 'topsoil',
        options: [
          { value: '10', labelImperial: '10 sq ft / roll (2×5 ft)', labelMetric: '0.93 m² / roll' },
          { value: '9', labelImperial: '9 sq ft / roll (1 sq yd)', labelMetric: '0.84 m² / roll' },
          { value: '16', labelImperial: '16 sq ft / roll (2×8 ft)', labelMetric: '1.49 m² / roll' },
        ],
      },
    ],
    calculate: (values, unit, wastePct) => {
      const mode = str(values.mode, 'both');
      const lenFt = unit === 'imperial' ? num(values.length, 40) : num(values.length, 12.2) / FT_TO_M;
      const widFt = unit === 'imperial' ? num(values.width, 25) : num(values.width, 7.6) / FT_TO_M;
      const depthIn = unit === 'imperial' ? num(values.soilDepth, 4) : num(values.soilDepth, 10) / IN_TO_CM;
      const rollSqFt = num(values.rollSize, 10);

      const areaSqFt = lenFt * widFt;
      const areaSqM = areaSqFt * 0.092903;
      const totalAreaWithWaste = areaSqFt * (1 + wastePct / 100);

      const soilCuFt = totalAreaWithWaste * (depthIn / 12);
      const soilCuYd = soilCuFt / 27;
      const soilCuM = soilCuYd * CUYD_TO_CUM;
      const soilBags40 = Math.ceil(soilCuFt / 0.75); // standard 40lb topsoil ~0.75 cu ft

      const sodRolls = Math.ceil(totalAreaWithWaste / rollSqFt);
      const sodPallets = totalAreaWithWaste / 450; // standard 450 sq ft pallet

      const headlineValue =
        mode === 'sod'
          ? fmtInt(sodRolls)
          : unit === 'imperial'
          ? fmt(soilCuYd, 2)
          : fmt(soilCuM, 2);
      const headlineUnit = mode === 'sod' ? 'sod rolls' : unit === 'imperial' ? 'cu yd' : 'm³';

      return {
        headlineValue,
        headlineUnit,
        headlineLabel: mode === 'sod' ? `Sod Rolls Needed (+${wastePct}% waste)` : `Screened Topsoil Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: 'Sod Rolls',
            value: mode === 'topsoil' ? '—' : fmtInt(sodRolls),
            sublabel: `${rollSqFt} sq ft / roll`,
            primary: mode === 'sod',
          },
          {
            label: 'Sod Pallets',
            value: mode === 'topsoil' ? '—' : fmt(sodPallets, 2),
            sublabel: '450 sq ft / pallet',
          },
          {
            label: '40 lb Soil Bags',
            value: mode === 'sod' ? '—' : fmtInt(soilBags40),
            sublabel: '0.75 ft³ / bag',
          },
          {
            label: 'Lawn Area',
            value: unit === 'imperial' ? `${fmt(areaSqFt, 0)} ft²` : `${fmt(areaSqM, 1)} m²`,
            sublabel: 'Net footprint',
          },
        ],
        breakdown: [
          { item: 'Lawn footprint (net)', quantity: unit === 'imperial' ? `${fmt(areaSqFt, 0)} sq ft` : `${fmt(areaSqM, 1)} m²` },
          { item: 'Area with cutting / settling waste', quantity: unit === 'imperial' ? `${fmt(totalAreaWithWaste, 0)} sq ft` : `${fmt(totalAreaWithWaste * 0.092903, 1)} m²` },
          { item: 'Topsoil weight (dry ≈ 2,100 lb/yd³)', quantity: unit === 'imperial' ? `${fmt(soilCuYd * 1.05, 2)} US tons` : `${fmt(soilCuM * 1.25, 2)} tonnes` },
          { item: 'Full sod pallets (approx.)', quantity: `${Math.ceil(sodPallets)} pallets to deliver` },
        ],
        seoSnippet: mode === 'sod' ? `${fmtInt(sodRolls)} sod rolls` : `${fmt(soilCuYd, 2)} yd³ soil / ${fmtInt(sodRolls)} sod rolls`,
        diagramData: {
          mode: 'lawn',
          length: num(values.length, unit === 'imperial' ? 40 : 12.2),
          width: num(values.width, unit === 'imperial' ? 25 : 7.6),
          depth: num(values.soilDepth, unit === 'imperial' ? 4 : 10),
          unit,
          showSod: mode !== 'topsoil',
        },
      };
    },
    formulaTitle: 'Topsoil & Sod Coverage Formulas',
    formulaEquations: [
      'Topsoil (cu yd) = Length (ft) × Width (ft) × (Depth (in) ÷ 12) ÷ 27 × (1 + Waste %)',
      'Sod Rolls = (Area (sq ft) × (1 + Waste %)) ÷ Roll Size (sq ft)',
      'Standard Sod Pallets ≈ Area (sq ft) ÷ 450 sq ft per pallet',
    ],
    referenceText: [
      'Healthy turf roots need 4 to 6 inches (10–15 cm) of screened, loamy topsoil for deep drainage and drought resistance. Avoid spreading soil over compacted clay without tilling the top 2 inches first so roots can bond across layers.',
      'Order sod 5% to 10% over net area on square lawns and 10% to 15% around curved garden beds or trees. Keep pallets shaded and install rolls within 24 hours of delivery to prevent heat stress.',
    ],
    referenceTable: {
      title: 'Common Turf & Topsoil Coverage Benchmarks',
      headers: ['Application', 'Recommended Depth', '1 yd³ Covers', 'Typical Pallet Yield'],
      rows: [
        ['Lawn Top-Dressing', '0.5 in (1.3 cm)', '648 sq ft (60 m²)', '—'],
        ['New Lawn Seed / Sod Bed', '4 in (10 cm)', '81 sq ft (7.5 m²)', '450 sq ft (41.8 m²)'],
        ['Raised Vegetable Bed', '8–12 in (20–30 cm)', '27–40 sq ft', '—'],
      ],
    },
    faqs: [
      {
        question: 'How many square feet are in a pallet of sod?',
        answer:
          'Most commercial sod farms cut standard pallets to 450 square feet (50 square yards or about 41.8 m²), typically stacked as 45 rolls of 10 sq ft each.',
      },
      {
        question: 'How much topsoil do I need for 1,000 square feet?',
        answer:
          'At a 4-inch depth, 1,000 square feet requires about 12.3 cubic yards (9.4 m³) of topsoil before waste. Add 10% for settling after rolling.',
      },
      {
        question: 'How much does a cubic yard of topsoil weigh?',
        answer:
          'Dry screened topsoil weighs roughly 2,000 to 2,200 pounds (about 1.0–1.1 US tons) per cubic yard. Wet topsoil can weigh over 2,800 lbs per yard.',
      },
      {
        question: 'Should I lay sod seams straight or staggered?',
        answer:
          'Stagger joints in a running-bond brick pattern so water cannot channel down long vertical seams and edges dry out less quickly.',
      },
    ],
    nextSteps: [
      {
        slug: 'gravel-mulch',
        label: 'Mulch & Edging Rock',
        reason: 'Calculate gravel or mulch borders surrounding your lawn.',
      },
      {
        slug: 'fence-post',
        label: 'Fence Post Calculator',
        reason: 'Estimate perimeter fencing posts, rails, and pickets.',
      },
    ],
  },
  {
    slug: 'asphalt',
    hub: 'landscaping-earthwork',
    name: 'Asphalt & Blacktop Tonnage Calculator',
    shortName: 'Asphalt',
    tagline: 'Estimate compacted hot-mix asphalt tonnage, volume, and sub-base stone.',
    description:
      'Calculate accurate asphalt paving quantities for residential driveways, parking pads, and commercial lots using hot-mix density and compaction allowance.',
    metaTitleBase: 'Asphalt Tonnage Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'length',
        labelImperial: 'Driveway Length',
        labelMetric: 'Driveway Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 40,
        dimensionType: 'ft_m',
        min: 1,
        step: 1,
      },
      {
        id: 'width',
        labelImperial: 'Driveway Width',
        labelMetric: 'Driveway Width',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'ft_m',
        min: 1,
        step: 0.5,
      },
      {
        id: 'depth',
        labelImperial: 'Compacted Thickness',
        labelMetric: 'Compacted Thickness',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 3,
        dimensionType: 'in_cm',
        min: 1,
        max: 12,
        step: 0.5,
      },
      {
        id: 'pricePerTon',
        labelImperial: 'Hot-Mix Price',
        labelMetric: 'Hot-Mix Price',
        unitImperial: '$/ton',
        unitMetric: '$/t',
        type: 'number',
        defaultValue: 125,
        dimensionType: 'price_ton_tonne',
        min: 0,
        step: 5,
      },
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === 'imperial' ? num(values.length, 40) : num(values.length, 12.2) / FT_TO_M;
      const widFt = unit === 'imperial' ? num(values.width, 12) : num(values.width, 3.66) / FT_TO_M;
      const depthIn = unit === 'imperial' ? num(values.depth, 3) : num(values.depth, 7.6) / IN_TO_CM;
      const price = Math.max(0, num(values.pricePerTon, 125));

      const areaSqFt = lenFt * widFt;
      const areaSqM = areaSqFt * 0.092903;
      const rawCuFt = areaSqFt * (depthIn / 12);
      const totalCuFt = rawCuFt * (1 + wastePct / 100);
      const totalCuYd = totalCuFt / 27;
      const totalCuM = totalCuYd * CUYD_TO_CUM;

      // Compacted hot-mix asphalt standard density: ~145 lb/ft³ (≈ 3,915 lb/yd³ ≈ 2,320 kg/m³)
      const tonsUS = (totalCuFt * 145) / 2000;
      const tonnesMetric = tonsUS * US_TON_TO_METRIC_TONNE;
      const estCost = (unit === 'imperial' ? tonsUS : tonnesMetric) * price;

      // Recommended crushed stone base underneath: 6 in
      const baseCuYd = (areaSqFt * (6 / 12)) / 27 * 1.1;

      return {
        headlineValue: unit === 'imperial' ? fmt(tonsUS, 2) : fmt(tonnesMetric, 2),
        headlineUnit: unit === 'imperial' ? 'US tons' : 'tonnes',
        headlineLabel: `Hot-Mix Asphalt Needed (+${wastePct}% allowance)`,
        metrics: [
          {
            label: 'Compacted Volume',
            value: unit === 'imperial' ? `${fmt(totalCuYd, 2)} yd³` : `${fmt(totalCuM, 2)} m³`,
            sublabel: `${fmt(depthIn, 1)} in (${fmt(depthIn * IN_TO_CM, 1)} cm) thick`,
            primary: true,
          },
          {
            label: 'Paving Area',
            value: unit === 'imperial' ? `${fmt(areaSqFt, 0)} ft²` : `${fmt(areaSqM, 1)} m²`,
            sublabel: 'Net footprint',
          },
          {
            label: 'Est. Material Cost',
            value: `$${fmt(estCost, 0)}`,
            sublabel: 'Hot-mix plant estimate',
          },
          {
            label: 'Recommended Base',
            value: unit === 'imperial' ? `${fmt(baseCuYd, 1)} yd³` : `${fmt(baseCuYd * CUYD_TO_CUM, 1)} m³`,
            sublabel: '6 in crushed stone base',
          },
        ],
        breakdown: [
          { item: 'Hot-mix density basis', quantity: unit === 'imperial' ? '145 lb/ft³ (≈ 110 lb/sq yd per inch)' : '2,322 kg/m³ compacted' },
          {
            item: 'Installed weight',
            quantity:
              unit === 'imperial'
                ? `${fmt((depthIn / 12) * 145, 1)} lb/ft²`
                : `${fmt((depthIn * IN_TO_CM) * 23.22, 1)} kg/m²`,
          },
          {
            item: 'Recommended tack coat',
            quantity:
              unit === 'imperial'
                ? `${fmt((areaSqFt / 9) * 0.05, 1)} gal`
                : `${fmt((areaSqFt / 9) * 0.05 * 3.7854, 1)} L`,
          },
        ],
        seoSnippet: `${fmt(tonsUS, 2)} tons hot-mix asphalt`,
        codeAlert:
          depthIn < 2.5
            ? {
                status: 'warning',
                text: 'Driveways typically require 2.5–3 in compacted asphalt over a firm 6–8 in aggregate base to avoid rutting.',
              }
            : {
                status: 'ok',
                text: 'Remember to pave in two lifts when total thickness exceeds 3 in so rollers achieve full bottom-up compaction.',
              },
        diagramData: {
          mode: 'asphalt',
          length: num(values.length, unit === 'imperial' ? 40 : 12.2),
          width: num(values.width, unit === 'imperial' ? 12 : 3.66),
          depth: num(values.depth, unit === 'imperial' ? 3 : 7.6),
          unit,
        },
      };
    },
    formulaTitle: 'Hot-Mix Asphalt Tonnage Formulas',
    formulaEquations: [
      'Compacted Volume (ft³) = Length (ft) × Width (ft) × (Depth (in) ÷ 12)',
      'US Tons = (Compacted ft³ × 145 lb/ft³) ÷ 2,000 × (1 + Waste %)',
      'Metric Tonnes = Length (m) × Width (m) × Depth (m) × 2.32 t/m³',
    ],
    referenceText: [
      'Asphalt plant tonnage depends on compacted density rather than loose volume. Industry standard hot-mix asphalt compacts to approximately 145 pounds per cubic foot, or about 110 pounds per square yard per inch of thickness.',
      'Always order an extra 5% to 10% for irregular apron flares, low subgrade spots, and paver handwork at garage door thresholds. Sub-base preparation determines pavement lifespan—a 6- to 8-inch compacted crushed stone base keeps frost heave and heavy delivery trucks from cracking the surface.',
    ],
    referenceTable: {
      title: 'Asphalt Coverage Rates by Compacted Depth',
      headers: ['Compacted Thickness', 'Tons per 100 sq ft', 'sq ft per US Ton', 'Typical Use'],
      rows: [
        ['1.5 in (3.8 cm)', '0.91 tons', '110 sq ft', 'Resurfacing overlay'],
        ['2.0 in (5.1 cm)', '1.21 tons', '83 sq ft', 'Light residential walkway'],
        ['3.0 in (7.6 cm)', '1.81 tons', '55 sq ft', 'Standard residential driveway'],
        ['4.0 in (10.2 cm)', '2.42 tons', '41 sq ft', 'Heavy truck / commercial pad'],
      ],
    },
    faqs: [
      {
        question: 'How much area does 1 ton of asphalt cover?',
        answer:
          'At a standard 2-inch compacted depth, 1 US ton covers roughly 83 square feet. At 3 inches thick, 1 ton covers approximately 55 square feet.',
      },
      {
        question: 'How thick should a residential asphalt driveway be?',
        answer:
          'Most residential driveways should be paved to 2.5 to 3 inches (6.5–7.5 cm) compacted asphalt laid over 6 to 8 inches of compacted crushed gravel base.',
      },
      {
        question: 'What is the weight of asphalt per cubic yard?',
        answer:
          'Compacted hot-mix asphalt weighs approximately 3,915 pounds per cubic yard (just under 2 US tons per cubic yard), while loose uncompacted mix is lighter.',
      },
      {
        question: 'Should asphalt be laid in one lift or two?',
        answer:
          'For thicknesses above 3 inches, paving in two lifts (a coarser binder course topped by a finer wearing course) produces denser compaction and a smoother finished surface.',
      },
    ],
    nextSteps: [
      {
        slug: 'gravel-mulch',
        label: 'Gravel Sub-Base Calculator',
        reason: 'Calculate the 6–8 in aggregate base beneath the asphalt.',
      },
      {
        slug: 'concrete-slab',
        label: 'Concrete Driveway Comparison',
        reason: 'Compare material quantities against a concrete slab.',
      },
    ],
  },
];
