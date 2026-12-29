import type { CalculatorDef } from '../types.ts';
import {
  CUFT_TO_CUM,
  CUYD_TO_CUM,
  FT_TO_M,
  IN_TO_CM,
  fmt,
  fmtInt,
  num,
  str,
} from '../units.ts';

export const CONCRETE_CALCULATORS: CalculatorDef[] = [
  {
    slug: 'concrete-slab',
    hub: 'concrete-masonry',
    name: 'Concrete Slab, Footing & Column Calculator',
    shortName: 'Concrete Slab',
    tagline: 'Calculate cubic yards, cubic meters, and exact 60lb, 80lb, and 50kg bag counts.',
    description:
      'Estimate concrete volume and bag quantities for slabs, patios, garage floors, strip footings, and round pier columns with customizable waste allowance.',
    metaTitleBase: 'Concrete Slab Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'shape',
        labelImperial: 'Pour Type',
        type: 'select',
        defaultValue: 'slab',
        dimensionType: 'none',
        options: [
          { value: 'slab', labelImperial: 'Slab / Patio / Garage' },
          { value: 'footing', labelImperial: 'Strip Footing / Wall' },
          { value: 'column', labelImperial: 'Round Column / Sonotube' },
        ],
      },
      {
        id: 'length',
        labelImperial: 'Length',
        labelMetric: 'Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'ft_m',
        min: 0.5,
        step: 0.5,
        showWhen: (v) => v.shape !== 'column',
      },
      {
        id: 'width',
        labelImperial: 'Width',
        labelMetric: 'Width',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 10,
        dimensionType: 'ft_m',
        min: 0.5,
        step: 0.5,
        showWhen: (v) => v.shape !== 'column',
      },
      {
        id: 'thickness',
        labelImperial: 'Thickness / Depth',
        labelMetric: 'Thickness / Depth',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 4,
        dimensionType: 'in_cm',
        min: 1,
        step: 0.5,
        showWhen: (v) => v.shape !== 'column',
      },
      {
        id: 'diameter',
        labelImperial: 'Column Diameter',
        labelMetric: 'Column Diameter',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'in_cm',
        min: 4,
        step: 1,
        showWhen: (v) => v.shape === 'column',
      },
      {
        id: 'height',
        labelImperial: 'Column Height / Depth',
        labelMetric: 'Column Height / Depth',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 4,
        dimensionType: 'ft_m',
        min: 0.5,
        step: 0.5,
        showWhen: (v) => v.shape === 'column',
      },
      {
        id: 'quantity',
        labelImperial: 'Quantity',
        type: 'number',
        defaultValue: 1,
        dimensionType: 'none',
        min: 1,
        step: 1,
      },
      {
        id: 'pricePerUnit',
        labelImperial: 'Ready-Mix Price',
        labelMetric: 'Ready-Mix Price',
        unitImperial: '$/yd³',
        unitMetric: '$/m³',
        type: 'number',
        defaultValue: 165,
        dimensionType: 'price_cuyd_cum',
        min: 0,
        step: 5,
      },
    ],
    calculate: (values, unit, wastePct) => {
      const shape = str(values.shape, 'slab');
      const qty = Math.max(1, num(values.quantity, 1));
      const price = Math.max(0, num(values.pricePerUnit, 165));
      const wasteMult = 1 + wastePct / 100;

      let rawCuFt = 0;
      let lengthFt = 0;
      let widthFt = 0;
      let thickIn = 0;
      let diameterIn = 0;
      let heightFt = 0;

      if (shape === 'column') {
        diameterIn = unit === 'imperial' ? num(values.diameter, 12) : num(values.diameter, 30) / IN_TO_CM;
        heightFt = unit === 'imperial' ? num(values.height, 4) : num(values.height, 1.2) / FT_TO_M;
        const radiusFt = diameterIn / 24;
        rawCuFt = Math.PI * radiusFt * radiusFt * heightFt * qty;
      } else {
        lengthFt = unit === 'imperial' ? num(values.length, 12) : num(values.length, 3.66) / FT_TO_M;
        widthFt = unit === 'imperial' ? num(values.width, 10) : num(values.width, 3.05) / FT_TO_M;
        thickIn = unit === 'imperial' ? num(values.thickness, 4) : num(values.thickness, 10) / IN_TO_CM;
        rawCuFt = lengthFt * widthFt * (thickIn / 12) * qty;
      }

      const totalCuFt = rawCuFt * wasteMult;
      const totalCuYd = totalCuFt / 27;
      const totalCuM = totalCuYd * CUYD_TO_CUM;

      // Standard yields: 60lb = 0.45 ft³, 80lb = 0.60 ft³, 50kg (≈110lb dry premix ≈0.025 m³ wet) = 0.883 ft³
      const bags60 = Math.ceil(totalCuFt / 0.45);
      const bags80 = Math.ceil(totalCuFt / 0.6);
      const bags50kg = Math.ceil(totalCuM / 0.024);
      const estWeightLbs = totalCuYd * 4050;
      const estWeightKg = totalCuM * 2400;
      const estCost = unit === 'imperial' ? totalCuYd * price : totalCuM * price;

      const headlineValue = unit === 'imperial' ? fmt(totalCuYd, 2) : fmt(totalCuM, 2);
      const headlineUnit = unit === 'imperial' ? 'cu yd' : 'm³';

      const areaSqFt = shape === 'column' ? Math.PI * Math.pow(diameterIn / 24, 2) * qty : lengthFt * widthFt * qty;
      const areaSqM = areaSqFt * 0.092903;

      return {
        headlineValue,
        headlineUnit,
        headlineLabel: `Total Concrete Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: '80 lb Bags',
            value: fmtInt(bags80),
            sublabel: '0.60 ft³ yield/bag',
            primary: unit === 'imperial',
          },
          {
            label: '60 lb Bags',
            value: fmtInt(bags60),
            sublabel: '0.45 ft³ yield/bag',
          },
          {
            label: '50 kg Bags',
            value: fmtInt(bags50kg),
            sublabel: '0.024 m³ yield/bag',
            primary: unit === 'metric',
          },
          {
            label: 'Est. Material Cost',
            value: `$${fmt(estCost, 0)}`,
            sublabel: unit === 'imperial' ? `${fmt(totalCuFt, 1)} ft³` : `${fmt(totalCuM / CUFT_TO_CUM, 1)} ft³`,
          },
        ],
        breakdown: [
          {
            item: 'Net volume (before waste)',
            quantity: unit === 'imperial' ? `${fmt(rawCuFt / 27, 2)} yd³ (${fmt(rawCuFt, 1)} ft³)` : `${fmt(rawCuFt * CUFT_TO_CUM, 2)} m³`,
          },
          {
            item: `Waste allowance (${wastePct}%)`,
            quantity: unit === 'imperial' ? `${fmt((totalCuFt - rawCuFt) / 27, 2)} yd³` : `${fmt((totalCuFt - rawCuFt) * CUFT_TO_CUM, 2)} m³`,
          },
          {
            item: 'Surface / footprint area',
            quantity: unit === 'imperial' ? `${fmt(areaSqFt, 1)} sq ft` : `${fmt(areaSqM, 2)} m²`,
          },
          {
            item: 'Approximate wet weight',
            quantity: unit === 'imperial' ? `${fmt(estWeightLbs, 0)} lbs` : `${fmt(estWeightKg, 0)} kg`,
          },
          {
            item: 'Delivery method note',
            quantity: totalCuYd >= 1.5 ? 'Consider ready-mix truck' : 'Bagged mix practical',
          },
        ],
        seoSnippet: `${fmt(totalCuYd, 2)} yd³ (${fmtInt(bags80)} 80lb bags)`,
        codeAlert:
          shape === 'slab' && thickIn < 3.5
            ? {
                status: 'warning',
                text: 'Residential slabs are typically 4 in (10 cm) minimum; driveways require 4–6 in (10–15 cm) over compacted gravel.',
              }
            : {
                status: 'ok',
                text:
                  totalCuYd >= 1
                    ? 'Order ready-mix in 0.25 yd³ increments; verify subgrade compaction and vapor barrier before placing.'
                    : 'Under 1 yd³: pre-bagged concrete mix is typically more economical than a short-load delivery fee.',
              },
        diagramData: {
          shape,
          length: num(values.length, unit === 'imperial' ? 12 : 3.66),
          width: num(values.width, unit === 'imperial' ? 10 : 3.05),
          thickness: num(values.thickness, unit === 'imperial' ? 4 : 10),
          diameter: num(values.diameter, unit === 'imperial' ? 12 : 30),
          height: num(values.height, unit === 'imperial' ? 4 : 1.2),
          qty,
          unit,
          totalLabel: `${headlineValue} ${headlineUnit}`,
        },
      };
    },
    formulaTitle: 'Concrete Volume & Bag Yield Formulas',
    formulaEquations: [
      'Slab / Footing Volume (ft³) = Length (ft) × Width (ft) × (Thickness (in) ÷ 12) × Quantity',
      'Round Column Volume (ft³) = π × (Diameter (in) ÷ 24)² × Height (ft) × Quantity',
      'Cubic Yards = Total ft³ ÷ 27  |  Cubic Meters = Length (m) × Width (m) × Thickness (m)',
      'Order Total = Net Volume × (1 + Waste % ÷ 100)',
    ],
    referenceText: [
      'Accurate concrete estimating prevents expensive short-load delays and cold joints during a pour. Always measure subgrade depth across multiple points—low spots in gravel bases routinely consume 8% to 12% more concrete than flat drawings suggest.',
      'Pre-bagged mixes are rated by cured wet yield rather than dry weight. Standard 80 lb concrete bags yield approximately 0.60 cubic feet, meaning 45 bags produce one full cubic yard. Metric 50 kg dry concrete bags typically yield about 0.024 cubic meters (roughly 42 bags per cubic meter). For pours exceeding 1.5 cubic yards (1.1 m³), ready-mix trucks usually cost less per yard and save hours of manual mixing.',
      'For driveways, garage slabs, and heavy equipment pads, pair your concrete slab takeoff with compacted crushed stone sub-base (4–6 inches) and properly chaired #4 rebar or welded wire mesh positioned in the upper-middle third of the slab thickness.',
    ],
    referenceTable: {
      title: 'Standard Concrete Bag Yields & Slab Thickness Guide',
      headers: ['Product / Application', 'Typical Yield or Depth', 'Units per yd³ / m³', 'Recommended Use'],
      rows: [
        ['40 lb Bag (18 kg)', '0.30 ft³ (0.0085 m³)', '90 bags / yd³', 'Post patching & small repairs'],
        ['60 lb Bag (27 kg)', '0.45 ft³ (0.0127 m³)', '60 bags / yd³', 'Footings, steps & easier lifting'],
        ['80 lb Bag (36 kg)', '0.60 ft³ (0.0170 m³)', '45 bags / yd³', 'Slabs, curbs & fence posts'],
        ['50 kg Bag (Metric)', '0.024 m³ (0.85 ft³)', '42 bags / m³', 'Global residential & site mix'],
        ['Patio / Walkway', '4 in (10 cm)', '81 sq ft / yd³', 'Foot traffic & outdoor seating'],
        ['Garage / Driveway', '5–6 in (12.5–15 cm)', '54–65 sq ft / yd³', 'Passenger & light truck loads'],
      ],
    },
    faqs: [
      {
        question: 'How many 80lb bags of concrete are in a cubic yard?',
        answer:
          'One cubic yard equals 27 cubic feet. Because each standard 80lb bag yields approximately 0.60 cubic feet of mixed concrete, you need exactly 45 bags per cubic yard before adding waste allowance.',
      },
      {
        question: 'How much extra concrete should I order for waste?',
        answer:
          'Add 5% to 10% for well-formed rectangular slabs over compacted gravel, and 10% to 15% for footings dug directly into soil, uneven subgrades, or pours with thickened edges.',
      },
      {
        question: 'When is ready-mix cheaper than buying bags?',
        answer:
          'Once a pour reaches about 1.25 to 1.5 cubic yards (around 60–70 bags of 80lb mix), ready-mix delivery is usually comparable in cost and eliminates the labor of hauling and mixing over two tons of dry concrete.',
      },
      {
        question: 'How thick should a concrete shed or garage slab be?',
        answer:
          'Light garden sheds typically perform well on a 4-inch (10 cm) slab. Garages, workshops, and residential driveways should be poured at 4 to 6 inches (10–15 cm) with rebar reinforcement and control joints spaced every 8 to 12 feet.',
      },
    ],
    nextSteps: [
      {
        slug: 'gravel-mulch',
        label: 'Gravel Sub-Base Calculator',
        reason: 'Calculate crushed stone base depth under your slab.',
      },
      {
        slug: 'rebar-grid',
        label: 'Rebar Grid Calculator',
        reason: 'Size steel bars, spacing, and tie wire for reinforcement.',
      },
      {
        slug: 'cubic-yards',
        label: 'Unit & Volume Converter',
        reason: 'Double-check cubic yards, cubic feet, and square meters.',
      },
    ],
  },
  {
    slug: 'rebar-grid',
    hub: 'concrete-masonry',
    name: 'Rebar Grid & Spacing Calculator',
    shortName: 'Rebar Grid',
    tagline: 'Compute linear feet, 20-ft bars, tie wire intersections, and support chairs.',
    description:
      'Plan concrete slab reinforcement grids with customizable bar spacing, perimeter clearance, lap splices, and rebar bar size weights.',
    metaTitleBase: 'Rebar Grid Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'length',
        labelImperial: 'Slab Length',
        labelMetric: 'Slab Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 20,
        dimensionType: 'ft_m',
        min: 1,
        step: 0.5,
      },
      {
        id: 'width',
        labelImperial: 'Slab Width',
        labelMetric: 'Slab Width',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 20,
        dimensionType: 'ft_m',
        min: 1,
        step: 0.5,
      },
      {
        id: 'spacing',
        labelImperial: 'Grid Spacing (O.C.)',
        labelMetric: 'Grid Spacing (O.C.)',
        type: 'select',
        defaultValue: '12',
        dimensionType: 'none',
        options: [
          { value: '12', labelImperial: '12 in (High Strength)', labelMetric: '300 mm (High Strength)' },
          { value: '16', labelImperial: '16 in (Standard)', labelMetric: '400 mm (Standard)' },
          { value: '18', labelImperial: '18 in (Light Duty)', labelMetric: '450 mm (Light Duty)' },
          { value: '24', labelImperial: '24 in (Patio / Shed)', labelMetric: '600 mm (Patio / Shed)' },
        ],
      },
      {
        id: 'barSize',
        labelImperial: 'Rebar Size',
        type: 'select',
        defaultValue: '4',
        dimensionType: 'none',
        options: [
          { value: '3', labelImperial: '#3 (3/8 in · 0.376 lb/ft)', labelMetric: '10 mm (0.56 kg/m)' },
          { value: '4', labelImperial: '#4 (1/2 in · 0.668 lb/ft)', labelMetric: '12 mm (0.99 kg/m)' },
          { value: '5', labelImperial: '#5 (5/8 in · 1.043 lb/ft)', labelMetric: '16 mm (1.55 kg/m)' },
        ],
      },
      {
        id: 'edgeClearance',
        labelImperial: 'Edge Clearance',
        labelMetric: 'Edge Clearance',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 3,
        dimensionType: 'in_cm',
        min: 1,
        max: 6,
        step: 0.5,
      },
    ],
    calculate: (values, unit, wastePct) => {
      const lengthFt = unit === 'imperial' ? num(values.length, 20) : num(values.length, 6.1) / FT_TO_M;
      const widthFt = unit === 'imperial' ? num(values.width, 20) : num(values.width, 6.1) / FT_TO_M;
      const spacingIn = num(values.spacing, 12);
      const barSize = str(values.barSize, '4');
      const clearanceIn = unit === 'imperial' ? num(values.edgeClearance, 3) : num(values.edgeClearance, 7.5) / IN_TO_CM;

      const spacingFt = spacingIn / 12;
      const effLenFt = Math.max(0.5, lengthFt - (2 * clearanceIn) / 12);
      const effWidFt = Math.max(0.5, widthFt - (2 * clearanceIn) / 12);

      const barsAlongLength = Math.floor(effWidFt / spacingFt) + 1;
      const barsAlongWidth = Math.floor(effLenFt / spacingFt) + 1;

      const rawLinearFt = barsAlongLength * effLenFt + barsAlongWidth * effWidFt;
      const totalLinearFt = rawLinearFt * (1 + wastePct / 100);
      const totalLinearM = totalLinearFt * FT_TO_M;

      const stockLenFt = unit === 'imperial' ? 20 : 12 / FT_TO_M; // 20ft US stock, 12m Metric stock
      const stockBars = unit === 'imperial' ? Math.ceil(totalLinearFt / 20) : Math.ceil(totalLinearM / 6);

      const intersections = barsAlongLength * barsAlongWidth;
      const tieWires = intersections; // 1 tie per intersection (double tie corners/laps covered by waste)
      const chairs = Math.ceil((lengthFt * widthFt) / 9); // roughly 1 chair per 9 sq ft (3x3 grid)

      const weightPerFt = barSize === '3' ? 0.376 : barSize === '5' ? 1.043 : 0.668;
      const totalWeightLbs = totalLinearFt * weightPerFt;
      const totalWeightKg = totalWeightLbs * 0.453592;

      return {
        headlineValue: unit === 'imperial' ? fmt(totalLinearFt, 0) : fmt(totalLinearM, 1),
        headlineUnit: unit === 'imperial' ? 'linear ft' : 'linear m',
        headlineLabel: `Total Rebar Length (+${wastePct}% lap/waste)`,
        metrics: [
          {
            label: unit === 'imperial' ? '20 ft Stock Bars' : '6 m Stock Bars',
            value: fmtInt(stockBars),
            sublabel: unit === 'imperial' ? 'Standard US mill length' : 'Standard metric length',
            primary: true,
          },
          {
            label: 'Tie Wire Count',
            value: fmtInt(tieWires),
            sublabel: 'At grid intersections',
          },
          {
            label: 'Rebar Chairs',
            value: fmtInt(chairs),
            sublabel: '~1 per 9 sq ft (0.8 m²)',
          },
          {
            label: 'Est. Steel Weight',
            value: unit === 'imperial' ? `${fmt(totalWeightLbs, 0)} lb` : `${fmt(totalWeightKg, 0)} kg`,
            sublabel: unit === 'imperial' ? `#${barSize} deformed bar` : `${barSize === '3' ? '10' : barSize === '5' ? '16' : '12'}mm bar`,
          },
        ],
        breakdown: [
          {
            item: 'Longitudinal runs (along length)',
            quantity:
              unit === 'imperial'
                ? `${barsAlongLength} runs × ${fmt(effLenFt, 1)} ft`
                : `${barsAlongLength} runs × ${fmt(effLenFt * FT_TO_M, 2)} m`,
          },
          {
            item: 'Transverse runs (along width)',
            quantity:
              unit === 'imperial'
                ? `${barsAlongWidth} runs × ${fmt(effWidFt, 1)} ft`
                : `${barsAlongWidth} runs × ${fmt(effWidFt * FT_TO_M, 2)} m`,
          },
          { item: 'Grid intersections', quantity: `${intersections} crossings` },
          { item: 'Recommended splice overlap', quantity: barSize === '3' ? '15 in (38 cm)' : barSize === '5' ? '25 in (64 cm)' : '20 in (51 cm)' },
          { item: 'Reference stock used', quantity: unit === 'imperial' ? `20 ft (${stockLenFt.toFixed(0)} ft)` : '6 m stock bar' },
        ],
        seoSnippet: `${fmt(totalLinearFt, 0)} linear ft (${fmtInt(stockBars)} 20ft bars)`,
        codeAlert: {
          status: 'ok',
          text: `Maintain ${fmt(clearanceIn, 1)} in (${fmt(clearanceIn * IN_TO_CM, 1)} cm) cover from concrete edges to prevent moisture corrosion and spalling.`,
        },
        diagramData: {
          length: num(values.length, unit === 'imperial' ? 20 : 6.1),
          width: num(values.width, unit === 'imperial' ? 20 : 6.1),
          barsX: Math.min(barsAlongWidth, 24),
          barsY: Math.min(barsAlongLength, 24),
          actualBarsX: barsAlongWidth,
          actualBarsY: barsAlongLength,
          spacingIn,
          unit,
          barSize,
        },
      };
    },
    formulaTitle: 'Rebar Grid & Lap Allowance Formulas',
    formulaEquations: [
      'Effective Span = Slab Dimension − (2 × Edge Clearance)',
      'Bars Running Lengthwise = floor(Effective Width ÷ Spacing) + 1',
      'Bars Running Widthwise = floor(Effective Length ÷ Spacing) + 1',
      'Total Linear Length = (Longitudinal × Eff. Length + Transverse × Eff. Width) × (1 + Waste %)',
    ],
    referenceText: [
      'Reinforcing steel gives concrete tensile strength to resist cracking from ground settling, freeze-thaw heave, and vehicle loads. Proper edge clearance (typically 2 to 3 inches from slab perimeters) keeps steel fully encased in alkaline concrete so rust cannot split the surface.',
      'When joining bars that exceed stock lengths (20 ft in North America, 6 m or 12 m internationally), overlap bars by 40 bar diameters: roughly 15 inches for #3 rebar, 20 inches for #4 rebar, and 25 inches for #5 rebar. Always elevate the grid on chairs or dobies so steel sits near the center of a 4-inch slab rather than flat on the gravel.',
    ],
    referenceTable: {
      title: 'Standard Rebar Sizes, Weights & Lap Lengths',
      headers: ['Bar Size', 'Diameter', 'Unit Weight', '40d Lap Splice'],
      rows: [
        ['#3 (10M)', '0.375 in (9.5 mm)', '0.376 lb/ft (0.56 kg/m)', '15 in (38 cm)'],
        ['#4 (13M)', '0.500 in (12.7 mm)', '0.668 lb/ft (0.99 kg/m)', '20 in (51 cm)'],
        ['#5 (16M)', '0.625 in (15.9 mm)', '1.043 lb/ft (1.55 kg/m)', '25 in (64 cm)'],
        ['#6 (19M)', '0.750 in (19.1 mm)', '1.502 lb/ft (2.24 kg/m)', '30 in (76 cm)'],
      ],
    },
    faqs: [
      {
        question: 'Should rebar be spaced 12, 16, or 18 inches apart?',
        answer:
          'Use 12-inch (300 mm) spacing for heavy driveways, shop slabs, and structural pads. Use 16- to 18-inch (400–450 mm) centers for standard residential garages, and 24-inch spacing only for light-duty walkways or garden patios.',
      },
      {
        question: 'What size rebar is best for a garage floor?',
        answer:
          '#4 rebar (1/2 inch or 12 mm) spaced at 16 to 18 inches on center is the most common specification for residential 4- to 5-inch garage slabs.',
      },
      {
        question: 'How many tie wires do I need?',
        answer:
          'Plan for at least one wire tie at every bar intersection inside the grid and two ties at each lap splice. A 10% waste margin covers dropped ties and double-tied corners.',
      },
      {
        question: 'Why do I need rebar chairs instead of lifting steel as I pour?',
        answer:
          'Pulling rebar up with a hook during placement leaves uneven steel heights—often sinking back onto the gravel within minutes. Chairs lock the mat at a consistent elevation before concrete arrives.',
      },
    ],
    nextSteps: [
      {
        slug: 'concrete-slab',
        label: 'Concrete Slab Calculator',
        reason: 'Calculate cubic yards and bags for the same pour.',
      },
      {
        slug: 'gravel-mulch',
        label: 'Gravel Sub-Base Calculator',
        reason: 'Size the compacted aggregate bed beneath your vapor barrier.',
      },
    ],
  },
  {
    slug: 'brick-block',
    hub: 'concrete-masonry',
    name: 'Brick, Cinder Block (CMU) & Mortar Calculator',
    shortName: 'Brick & Block',
    tagline: 'Estimate masonry units, mortar bags, and sand for walls with opening deductions.',
    description:
      'Compute standard bricks, modular bricks, or 8×8×16 cinder blocks (CMU) needed for walls, deducting doors and windows automatically.',
    metaTitleBase: 'Brick & Block Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'unitType',
        labelImperial: 'Masonry Unit',
        type: 'select',
        defaultValue: 'cmu_8',
        dimensionType: 'none',
        options: [
          { value: 'cmu_8', labelImperial: 'Standard CMU Block (8×8×16 in)', labelMetric: 'Hollow Block (200×200×400 mm)' },
          { value: 'cmu_6', labelImperial: '6-in CMU Block (6×8×16 in)', labelMetric: 'Partition Block (150×200×400 mm)' },
          { value: 'brick_std', labelImperial: 'Standard US Brick (3⅝×2¼×8 in)', labelMetric: 'Standard Brick (190×90×90 mm)' },
          { value: 'brick_mod', labelImperial: 'Modular Brick (7⅝×2¼×3⅝ in)', labelMetric: 'Modular Brick (194×57×92 mm)' },
        ],
      },
      {
        id: 'wallLength',
        labelImperial: 'Wall Length',
        labelMetric: 'Wall Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 20,
        dimensionType: 'ft_m',
        min: 1,
        step: 0.5,
      },
      {
        id: 'wallHeight',
        labelImperial: 'Wall Height',
        labelMetric: 'Wall Height',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 6,
        dimensionType: 'ft_m',
        min: 1,
        step: 0.5,
      },
      {
        id: 'deductArea',
        labelImperial: 'Doors / Windows Area',
        labelMetric: 'Doors / Windows Area',
        unitImperial: 'sq ft',
        unitMetric: 'm²',
        type: 'number',
        defaultValue: 0,
        dimensionType: 'sqft_sqm',
        min: 0,
        step: 1,
      },
      {
        id: 'wythes',
        labelImperial: 'Wall Thickness (Wythes)',
        type: 'select',
        defaultValue: '1',
        dimensionType: 'none',
        options: [
          { value: '1', labelImperial: 'Single Wythe (1 layer)' },
          { value: '2', labelImperial: 'Double Wythe (2 layers)' },
        ],
      },
    ],
    calculate: (values, unit, wastePct) => {
      const unitType = str(values.unitType, 'cmu_8');
      const lenFt = unit === 'imperial' ? num(values.wallLength, 20) : num(values.wallLength, 6.1) / FT_TO_M;
      const hgtFt = unit === 'imperial' ? num(values.wallHeight, 6) : num(values.wallHeight, 1.83) / FT_TO_M;
      const deductSqFt = unit === 'imperial' ? num(values.deductArea, 0) : num(values.deductArea, 0) / 0.092903;
      const wythes = Math.max(1, num(values.wythes, 1));

      const grossSqFt = lenFt * hgtFt;
      const netSqFt = Math.max(0.5, grossSqFt - deductSqFt);

      // Standard nominal coverage with 3/8" mortar joint
      const isCMU = unitType.startsWith('cmu');
      const unitsPerSqFt = isCMU ? 1.125 : unitType === 'brick_mod' ? 6.75 : 6.55;
      const rawUnits = netSqFt * unitsPerSqFt * wythes;
      const totalUnits = Math.ceil(rawUnits * (1 + wastePct / 100));

      // Mortar yield: 80lb Type S/N bag lays ~12 CMU or ~35 bricks
      const unitsPer80Bag = isCMU ? 12 : 35;
      const mortarBags80 = Math.ceil(totalUnits / unitsPer80Bag);
      const mortarBags50kg = Math.ceil(mortarBags80 * 0.72);
      const sandCuFt = mortarBags80 * 1.1; // approx sand needed if site-mixing cement+sand

      const courses = isCMU ? Math.round((hgtFt * 12) / 8) : Math.round((hgtFt * 12) / 2.625);

      return {
        headlineValue: fmtInt(totalUnits),
        headlineUnit: isCMU ? 'blocks' : 'bricks',
        headlineLabel: `Total Units Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: '80 lb Mortar Bags',
            value: fmtInt(mortarBags80),
            sublabel: `~${unitsPer80Bag} units per bag`,
            primary: unit === 'imperial',
          },
          {
            label: '50 kg Mortar Bags',
            value: fmtInt(mortarBags50kg),
            sublabel: 'Metric premix equiv.',
            primary: unit === 'metric',
          },
          {
            label: 'Net Wall Area',
            value: unit === 'imperial' ? `${fmt(netSqFt, 0)} ft²` : `${fmt(netSqFt * 0.092903, 1)} m²`,
            sublabel: `${wythes} wythe${wythes > 1 ? 's' : ''}`,
          },
          {
            label: 'Vertical Courses',
            value: fmtInt(courses),
            sublabel: isCMU ? '8 in course height' : '2⅝ in course height',
          },
        ],
        breakdown: [
          { item: 'Gross wall area', quantity: unit === 'imperial' ? `${fmt(grossSqFt, 1)} sq ft` : `${fmt(grossSqFt * 0.092903, 2)} m²` },
          { item: 'Opening deductions', quantity: unit === 'imperial' ? `${fmt(deductSqFt, 1)} sq ft` : `${fmt(deductSqFt * 0.092903, 2)} m²` },
          { item: 'Coverage factor (with 3/8″ joint)', quantity: `${unitsPerSqFt} units / sq ft` },
          { item: 'Masonry sand (if blending site mortar)', quantity: unit === 'imperial' ? `${fmt(sandCuFt / 27, 2)} yd³` : `${fmt(sandCuFt * CUFT_TO_CUM, 2)} m³` },
        ],
        seoSnippet: `${fmtInt(totalUnits)} ${isCMU ? 'CMU blocks' : 'bricks'} & ${fmtInt(mortarBags80)} mortar bags`,
        diagramData: {
          isCMU,
          wallLength: num(values.wallLength, unit === 'imperial' ? 20 : 6.1),
          wallHeight: num(values.wallHeight, unit === 'imperial' ? 6 : 1.83),
          courses: Math.min(courses, 14),
          actualCourses: courses,
          cols: isCMU ? Math.min(Math.max(4, Math.round((lenFt * 12) / 16)), 14) : Math.min(Math.max(6, Math.round((lenFt * 12) / 8)), 18),
          unit,
        },
      };
    },
    formulaTitle: 'Masonry Course & Mortar Formulas',
    formulaEquations: [
      'Net Wall Area = (Wall Length × Wall Height) − Opening Deductions',
      'Blocks / Bricks = Net Wall Area (sq ft) × Units per sq ft × Wythes × (1 + Waste %)',
      'Standard 8×8×16 CMU: 1.125 blocks/sq ft  |  Standard Brick: 6.55–6.75 bricks/sq ft',
      '80 lb Mortar Bags = Total Units ÷ 12 (CMU)  or  Total Units ÷ 35 (Brick)',
    ],
    referenceText: [
      'Nominal masonry dimensions include a standard 3/8-inch (10 mm) mortar joint. An 8×8×16 inch concrete masonry unit (CMU) actually measures 7⅝ × 7⅝ × 15⅝ inches so that each laid block occupies an exact 8 × 16 inch grid module.',
      'Order 5% waste on straight, uninterrupted runs and 10% to 15% on walls with corners, piers, window returns, or angled cuts. Keep dry mortar bags elevated on pallets under plastic sheeting so moisture does not trigger premature clumping.',
    ],
    referenceTable: {
      title: 'Standard Masonry Coverage Reference (3/8″ Mortar Joint)',
      headers: ['Unit Type', 'Nominal Size', 'Units per sq ft', 'Units per m²'],
      rows: [
        ['Standard CMU Block', '8 × 8 × 16 in', '1.125', '12.1'],
        ['Narrow CMU Block', '6 × 8 × 16 in', '1.125', '12.1'],
        ['Standard US Brick', '4 × 2⅔ × 8 in', '6.55', '70.5'],
        ['Modular Brick', '4 × 2⅔ × 8 in', '6.75', '72.6'],
      ],
    },
    faqs: [
      {
        question: 'How many 8×8×16 cinder blocks do I need per square foot?',
        answer:
          'You need 1.125 standard CMU blocks per square foot (or 112.5 blocks per 100 square feet), which assumes a standard 3/8-inch horizontal and vertical mortar joint.',
      },
      {
        question: 'How many bricks does one 80 lb bag of mortar lay?',
        answer:
          'One 80 lb bag of Type N or Type S premixed mortar typically lays about 30 to 38 standard bricks or 12 to 13 standard 8×8×16 concrete blocks.',
      },
      {
        question: 'What mortar type should I use for exterior walls?',
        answer:
          'Use Type S mortar for load-bearing walls, below-grade CMU foundations, and high-wind exterior masonry. Use Type N mortar for general above-grade brick veneer and non-structural garden walls.',
      },
      {
        question: 'Do I need to account for half blocks and corners?',
        answer:
          'Yes. Running-bond block walls need half-blocks (8×8×8) at alternating courses around doors, windows, and wall ends. Adding a 10% waste factor covers cuts and specialty corner pieces.',
      },
    ],
    nextSteps: [
      {
        slug: 'concrete-slab',
        label: 'Strip Footing Calculator',
        reason: 'Size the concrete footing underneath your masonry wall.',
      },
      {
        slug: 'rebar-grid',
        label: 'Rebar Reinforcement',
        reason: 'Plan horizontal & vertical reinforcement steel.',
      },
    ],
  },
];
