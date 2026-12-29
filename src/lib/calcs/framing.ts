import type { CalculatorDef } from '../types.ts';
import {
  BF_TO_CUM,
  CUFT_TO_CUM,
  FT_TO_M,
  IN_TO_CM,
  IN_TO_MM,
  fmt,
  fmtInt,
  num,
  str,
} from '../units.ts';

export const FRAMING_CALCULATORS: CalculatorDef[] = [
  {
    slug: 'stair-stringer',
    hub: 'framing-roofing',
    name: 'Stair Stringer & Step Calculator',
    shortName: 'Stair Stringer',
    tagline: 'Compute exact step count, riser height, total run, and stringer board length.',
    description:
      'Layout code-compliant interior or deck stairs with instant IRC riser checks, tread counts, diagonal stringer length, and live side-profile blueprint.',
    metaTitleBase: 'Stair Stringer Calculator',
    supportsWaste: false,
    defaultWaste: 0,
    fields: [
      {
        id: 'totalRise',
        labelImperial: 'Total Rise (Floor to Floor)',
        labelMetric: 'Total Rise (Floor to Floor)',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 108,
        dimensionType: 'in_cm',
        min: 14,
        max: 240,
        step: 1,
      },
      {
        id: 'targetRiser',
        labelImperial: 'Target Riser Height',
        labelMetric: 'Target Riser Height',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 7.5,
        dimensionType: 'in_cm',
        min: 5,
        max: 8.5,
        step: 0.25,
      },
      {
        id: 'treadDepth',
        labelImperial: 'Tread Depth (Going)',
        labelMetric: 'Tread Depth (Going)',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 10.5,
        dimensionType: 'in_cm',
        min: 8,
        max: 14,
        step: 0.25,
      },
      {
        id: 'stairWidth',
        labelImperial: 'Stair Width',
        labelMetric: 'Stair Width',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 36,
        dimensionType: 'in_cm',
        min: 24,
        max: 72,
        step: 2,
      },
    ],
    calculate: (values, unit) => {
      const riseIn = unit === 'imperial' ? num(values.totalRise, 108) : num(values.totalRise, 274) / IN_TO_CM;
      const targetRiserIn = unit === 'imperial' ? num(values.targetRiser, 7.5) : num(values.targetRiser, 19) / IN_TO_CM;
      const treadIn = unit === 'imperial' ? num(values.treadDepth, 10.5) : num(values.treadDepth, 26.7) / IN_TO_CM;
      const widthIn = unit === 'imperial' ? num(values.stairWidth, 36) : num(values.stairWidth, 91.4) / IN_TO_CM;

      const risers = Math.max(2, Math.round(riseIn / Math.max(4, targetRiserIn)));
      const actualRiserIn = riseIn / risers;
      const treads = risers - 1;
      const totalRunIn = treads * treadIn;
      const stringerDiagIn = Math.sqrt(Math.pow(riseIn, 2) + Math.pow(totalRunIn, 2));
      const stringerLenFt = stringerDiagIn / 12;
      const stringerAngleDeg = (Math.atan2(actualRiserIn, treadIn) * 180) / Math.PI;
      const stringerQty = widthIn <= 36 ? 3 : widthIn <= 48 ? 4 : Math.ceil(widthIn / 16) + 1;

      const stockLenFt = stringerLenFt <= 8 ? 8 : stringerLenFt <= 10 ? 10 : stringerLenFt <= 12 ? 12 : stringerLenFt <= 14 ? 14 : stringerLenFt <= 16 ? 16 : 20;
      const comfortSum = 2 * actualRiserIn + treadIn; // Blondel ideal: 24–25.5 in
      const riserOk = actualRiserIn <= 7.75 && actualRiserIn >= 4;
      const treadOk = treadIn >= 10;

      return {
        headlineValue: `${risers}`,
        headlineUnit: 'risers',
        headlineLabel: `Exact Step Count (${treads} treads)`,
        metrics: [
          {
            label: 'Riser Height',
            value: unit === 'imperial' ? `${fmt(actualRiserIn, 2)} in` : `${fmt(actualRiserIn * IN_TO_CM, 1)} cm`,
            sublabel: unit === 'imperial' ? 'Max IRC 7.75 in' : 'Max IRC 19.7 cm',
            primary: true,
          },
          {
            label: 'Total Run',
            value: unit === 'imperial' ? `${fmt(totalRunIn / 12, 2)} ft` : `${fmt((totalRunIn * IN_TO_CM) / 100, 2)} m`,
            sublabel: unit === 'imperial' ? `${fmt(totalRunIn, 1)} in horizontal` : `${fmt(totalRunIn * IN_TO_CM, 0)} cm horizontal`,
          },
          {
            label: 'Stringer Length',
            value: unit === 'imperial' ? `${fmt(stringerLenFt, 2)} ft` : `${fmt(stringerLenFt * FT_TO_M, 2)} m`,
            sublabel: `Buy ${stockLenFt} ft 2×12 stock`,
          },
          {
            label: 'Stair Angle',
            value: `${fmt(stringerAngleDeg, 1)}°`,
            sublabel: `${stringerQty} stringers rec.`,
          },
        ],
        breakdown: [
          { item: 'Total rise', quantity: unit === 'imperial' ? `${fmt(riseIn, 2)} in (${fmt(riseIn / 12, 2)} ft)` : `${fmt(riseIn * IN_TO_CM, 1)} cm` },
          { item: 'Tread depth per step', quantity: unit === 'imperial' ? `${fmt(treadIn, 2)} in` : `${fmt(treadIn * IN_TO_CM, 1)} cm` },
          {
            item: 'Blondel comfort rule (2R + T)',
            quantity:
              unit === 'imperial'
                ? `${fmt(comfortSum, 1)} in (ideal 24–25.5″)`
                : `${fmt(comfortSum * IN_TO_CM, 1)} cm (ideal 61–65 cm)`,
          },
          {
            item: 'Recommended lumber stock',
            quantity:
              unit === 'imperial'
                ? `${stringerQty}× 2×12 @ ${stockLenFt} ft`
                : `${stringerQty}× 50×300 mm @ ${fmt(stockLenFt * FT_TO_M, 1)} m`,
          },
        ],
        seoSnippet: `${risers} risers at ${fmt(actualRiserIn, 2)}" · ${fmt(stringerLenFt, 1)}ft stringer`,
        codeAlert:
          !riserOk || !treadOk
            ? {
                status: 'warning',
                text: `IRC guideline check: ${!riserOk ? 'Riser exceeds 7.75 in max. ' : ''}${!treadOk ? 'Tread depth is below 10 in min.' : ''} Adjust target riser or tread depth.`,
              }
            : {
                status: 'ok',
                text: `Matches IRC residential guideline (riser ≤ 7.75 in, tread ≥ 10 in, slope ${fmt(stringerAngleDeg, 1)}°). Verify local building code.`,
              },
        diagramData: {
          risers: Math.min(risers, 20),
          actualRisers: risers,
          actualRiserIn,
          treadIn,
          totalRiseIn: riseIn,
          totalRunIn,
          stringerLenFt,
          angleDeg: stringerAngleDeg,
          unit,
        },
      };
    },
    formulaTitle: 'Stair Geometry & IRC Code Formulas',
    formulaEquations: [
      'Number of Risers = round(Total Rise ÷ Target Riser Height)',
      'Exact Riser Height = Total Rise ÷ Number of Risers',
      'Total Run = (Number of Risers − 1) × Tread Depth',
      'Stringer Diagonal Length = √(Total Rise² + Total Run²)',
    ],
    referenceText: [
      'Every safe staircase starts with an exact vertical measurement from finished lower floor to finished upper floor (including subfloor and finished flooring thickness). Dividing this total rise evenly ensures no step differs by more than 3/8 inch—the primary cause of stair trips.',
      'Standard 2×12 framing lumber is used for notched stringers because at least 3.5 inches of solid wood must remain behind the inner notch throat after cutting risers and treads. On decks wider than 36 inches, install stringers at 12 to 16 inches on center for rigid composite or wood decking support.',
    ],
    referenceTable: {
      title: 'Common Residential Stair Dimensions (IRC)',
      headers: ['Total Rise', 'Risers', 'Exact Riser Height', 'Total Run (@ 10.5″ tread)'],
      rows: [
        ['48 in (4 ft Deck)', '7', '6.86 in (17.4 cm)', '63 in (5 ft 3 in)'],
        ['96 in (8 ft Ceiling)', '13', '7.38 in (18.8 cm)', '126 in (10 ft 6 in)'],
        ['108 in (9 ft Ceiling)', '15', '7.20 in (18.3 cm)', '147 in (12 ft 3 in)'],
        ['120 in (10 ft Ceiling)', '16', '7.50 in (19.1 cm)', '157.5 in (13 ft 1.5 in)'],
      ],
    },
    faqs: [
      {
        question: 'What is the standard stair riser height by code?',
        answer:
          'Under the International Residential Code (IRC), the maximum stair riser height is 7.75 inches (197 mm) and the minimum tread depth is 10 inches (254 mm) without nosing.',
      },
      {
        question: 'Why does a staircase have one fewer tread than risers?',
        answer:
          'The upper landing or finished second floor acts as the top tread surface, so a 14-riser staircase mounted flush below the upper floor uses 13 cut treads.',
      },
      {
        question: 'How many stringers do I need for a 36-inch stair?',
        answer:
          'Use at least 3 stringers (two outer, one center) for 36-inch wide pressure-treated stairs. For composite decking or stairs 48 inches wide, space stringers every 12 inches.',
      },
      {
        question: 'What size board should I buy to cut stair stringers?',
        answer:
          'Always use straight, knot-free 2×12 lumber so at least 3.5 inches of uncut structural throat remains beneath each step cutout.',
      },
    ],
    nextSteps: [
      {
        slug: 'deck-boards',
        label: 'Deck Board Calculator',
        reason: 'Size decking lumber & joists for the connected deck.',
      },
      {
        slug: 'board-feet',
        label: 'Lumber Volume Calculator',
        reason: 'Estimate board feet & pricing for custom treads and risers.',
      },
    ],
  },
  {
    slug: 'roof-pitch',
    hub: 'framing-roofing',
    name: 'Roof Pitch, Rafter & Shingle Calculator',
    shortName: 'Roof Pitch',
    tagline: 'Calculate rafter length, slope angle, total roof area, squares, and shingle bundles.',
    description:
      'Convert building span and pitch (4/12 to 12/12) into exact rafter lengths, gable roof surface area, roofing squares, shingle bundles, and underlayment rolls.',
    metaTitleBase: 'Roof Pitch & Shingle Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'buildingWidth',
        labelImperial: 'Building Span (Width)',
        labelMetric: 'Building Span (Width)',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 24,
        dimensionType: 'ft_m',
        min: 4,
        step: 1,
      },
      {
        id: 'ridgeLength',
        labelImperial: 'Roof / Ridge Length',
        labelMetric: 'Roof / Ridge Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 36,
        dimensionType: 'ft_m',
        min: 4,
        step: 1,
      },
      {
        id: 'pitch',
        labelImperial: 'Roof Pitch (Rise / 12)',
        type: 'select',
        defaultValue: '6',
        dimensionType: 'none',
        options: [
          { value: '3', labelImperial: '3 / 12 (Low slope · 14.0°)' },
          { value: '4', labelImperial: '4 / 12 (Standard · 18.4°)' },
          { value: '5', labelImperial: '5 / 12 (Moderate · 22.6°)' },
          { value: '6', labelImperial: '6 / 12 (Common · 26.6°)' },
          { value: '8', labelImperial: '8 / 12 (Steep · 33.7°)' },
          { value: '10', labelImperial: '10 / 12 (Very steep · 39.8°)' },
          { value: '12', labelImperial: '12 / 12 (45° pitch)' },
        ],
      },
      {
        id: 'overhang',
        labelImperial: 'Eave Overhang (each side)',
        labelMetric: 'Eave Overhang (each side)',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'in_cm',
        min: 0,
        max: 48,
        step: 2,
      },
      {
        id: 'rafterSpacing',
        labelImperial: 'Rafter Spacing (O.C.)',
        type: 'select',
        defaultValue: '24',
        dimensionType: 'none',
        options: [
          { value: '16', labelImperial: '16 in O.C.', labelMetric: '400 mm O.C.' },
          { value: '24', labelImperial: '24 in O.C.', labelMetric: '600 mm O.C.' },
        ],
      },
    ],
    calculate: (values, unit, wastePct) => {
      const spanFt = unit === 'imperial' ? num(values.buildingWidth, 24) : num(values.buildingWidth, 7.3) / FT_TO_M;
      const ridgeFt = unit === 'imperial' ? num(values.ridgeLength, 36) : num(values.ridgeLength, 11) / FT_TO_M;
      const pitchRise = num(values.pitch, 6);
      const overhangFt = (unit === 'imperial' ? num(values.overhang, 12) : num(values.overhang, 30) / IN_TO_CM) / 12;
      const rafterSpacingIn = num(values.rafterSpacing, 24);

      const halfRunFt = spanFt / 2;
      const slopeFactor = Math.sqrt(1 + Math.pow(pitchRise / 12, 2));
      const angleDeg = (Math.atan2(pitchRise, 12) * 180) / Math.PI;
      const ridgeRiseFt = halfRunFt * (pitchRise / 12);

      const rafterRunTotalFt = halfRunFt + overhangFt;
      const rafterLenFt = rafterRunTotalFt * slopeFactor;
      const gableSidesAreaSqFt = 2 * rafterLenFt * ridgeFt;
      const totalRoofAreaSqFt = gableSidesAreaSqFt * (1 + wastePct / 100);
      const totalRoofAreaSqM = totalRoofAreaSqFt * 0.092903;

      const roofingSquares = totalRoofAreaSqFt / 100;
      const shingleBundles = Math.ceil(roofingSquares * 3); // 3 bundles = 1 square (100 sq ft)
      const underlayRolls = Math.ceil(totalRoofAreaSqFt / 1000); // synthetic roll ~1000 sq ft
      const raftersPerSide = Math.ceil((ridgeFt * 12) / rafterSpacingIn) + 1;
      const totalRafters = raftersPerSide * 2;
      const stockRafterFt = rafterLenFt <= 10 ? 10 : rafterLenFt <= 12 ? 12 : rafterLenFt <= 14 ? 14 : rafterLenFt <= 16 ? 16 : rafterLenFt <= 20 ? 20 : 24;

      return {
        headlineValue: unit === 'imperial' ? fmt(rafterLenFt, 2) : fmt(rafterLenFt * FT_TO_M, 2),
        headlineUnit: unit === 'imperial' ? 'ft rafter' : 'm rafter',
        headlineLabel: `Rafter Length (incl. overhang, ${pitchRise}/12 pitch)`,
        metrics: [
          {
            label: 'Roof Area',
            value: unit === 'imperial' ? `${fmt(totalRoofAreaSqFt, 0)} ft²` : `${fmt(totalRoofAreaSqM, 1)} m²`,
            sublabel: `${fmt(roofingSquares, 1)} squares (+${wastePct}%)`,
            primary: true,
          },
          {
            label: 'Shingle Bundles',
            value: fmtInt(shingleBundles),
            sublabel: '3 bundles / square',
          },
          {
            label: 'Total Rafters',
            value: fmtInt(totalRafters),
            sublabel: `${stockRafterFt} ft stock (${rafterSpacingIn}″ O.C.)`,
          },
          {
            label: 'Slope Angle',
            value: `${fmt(angleDeg, 1)}°`,
            sublabel: `Factor ${fmt(slopeFactor, 3)}×`,
          },
        ],
        breakdown: [
          { item: 'Rise to ridge peak', quantity: unit === 'imperial' ? `${fmt(ridgeRiseFt, 2)} ft` : `${fmt(ridgeRiseFt * FT_TO_M, 2)} m` },
          { item: 'Horizontal run (incl. overhang)', quantity: unit === 'imperial' ? `${fmt(rafterRunTotalFt, 2)} ft` : `${fmt(rafterRunTotalFt * FT_TO_M, 2)} m` },
          { item: 'Synthetic underlayment rolls', quantity: `${fmtInt(underlayRolls)} rolls (1,000 ft²/roll)` },
          { item: 'Drip edge perimeter (approx.)', quantity: unit === 'imperial' ? `${fmt(ridgeFt * 2 + rafterLenFt * 4, 0)} lin ft` : `${fmt((ridgeFt * 2 + rafterLenFt * 4) * FT_TO_M, 1)} lin m` },
        ],
        seoSnippet: `${fmt(rafterLenFt, 1)}ft rafter · ${fmtInt(shingleBundles)} shingle bundles`,
        diagramData: {
          spanFt,
          pitchRise,
          ridgeRiseFt,
          overhangFt,
          rafterLenFt,
          angleDeg,
          unit,
        },
      };
    },
    formulaTitle: 'Roof Pitch, Rafter & Area Formulas',
    formulaEquations: [
      'Slope Multiplier = √(1 + (Pitch Rise ÷ 12)²)',
      'Rafter Length = (Building Span ÷ 2 + Overhang) × Slope Multiplier',
      'Total Gable Roof Area = 2 × Rafter Length × Ridge Length × (1 + Waste %)',
      'Shingle Bundles = ceil((Total Area ÷ 100) × 3)',
    ],
    referenceText: [
      'Roof pitch expresses vertical rise in inches for every 12 inches of horizontal run. Because roof slopes incline upward, flat footprint measurements always underestimate actual shingle and sheathing area—multiplying by the pitch slope factor converts horizontal plan area to true surface area.',
      'Simple gable roofs typically require 10% waste for starter strips, ridge caps, and eaves. Complex roofs with valleys, dormers, or hips should be bumped to 15% waste.',
    ],
    referenceTable: {
      title: 'Roof Pitch Angle & Area Multiplier Table',
      headers: ['Pitch', 'Slope Angle', 'Multiplier', 'Bundles / 100 ft² Plan'],
      rows: [
        ['4 / 12', '18.4°', '1.054', '3.16 bundles'],
        ['6 / 12', '26.6°', '1.118', '3.35 bundles'],
        ['8 / 12', '33.7°', '1.202', '3.61 bundles'],
        ['10 / 12', '39.8°', '1.302', '3.91 bundles'],
        ['12 / 12', '45.0°', '1.414', '4.24 bundles'],
      ],
    },
    faqs: [
      {
        question: 'How many bundles of architectural shingles are in a roofing square?',
        answer:
          'Standard architectural and 3-tab shingles require 3 bundles per roofing square (100 square feet). Heavyweight designer shingles occasionally require 4 to 5 bundles per square.',
      },
      {
        question: 'How do I calculate roof area from ground footprint?',
        answer:
          'Measure length times width including overhangs, then multiply by your pitch factor (for example, 1.118 for a 6/12 roof or 1.202 for an 8/12 roof) and add 10%–15% waste.',
      },
      {
        question: 'Does ridge beam thickness affect rafter cut length?',
        answer:
          'Yes. Deduct half the actual thickness of your ridge board (typically 3/4 inch for a 2× ridge) measured horizontally from the theoretical centerline run before marking the plumb cut.',
      },
      {
        question: 'What pitch is the minimum for asphalt shingles?',
        answer:
          'Most shingle manufacturers specify a minimum slope of 2/12 with double underlayment, and 4/12 or steeper for standard single-layer synthetic underlayment installation.',
      },
    ],
    nextSteps: [
      {
        slug: 'board-feet',
        label: 'Lumber Volume Calculator',
        reason: 'Compute total board feet for rafters and fascia stock.',
      },
      {
        slug: 'cubic-yards',
        label: 'Area & Volume Converter',
        reason: 'Convert roofing squares to square meters or sq ft.',
      },
    ],
  },
  {
    slug: 'deck-boards',
    hub: 'framing-roofing',
    name: 'Deck Board & Joist Calculator',
    shortName: 'Deck Boards',
    tagline: 'Calculate decking boards, framing joists, rim boards, and fastener screw counts.',
    description:
      'Estimate total deck surface boards, linear footage, joists at 12″/16″/24″ O.C., rim joists, and screws or hidden fasteners for wood and composite decks.',
    metaTitleBase: 'Deck Board & Joist Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'length',
        labelImperial: 'Deck Length (parallel to boards)',
        labelMetric: 'Deck Length (parallel to boards)',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 16,
        dimensionType: 'ft_m',
        min: 4,
        step: 1,
      },
      {
        id: 'width',
        labelImperial: 'Deck Width (joist span)',
        labelMetric: 'Deck Width (joist span)',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'ft_m',
        min: 4,
        step: 1,
      },
      {
        id: 'boardWidth',
        labelImperial: 'Board Actual Width',
        type: 'select',
        defaultValue: '5.5',
        dimensionType: 'none',
        options: [
          { value: '5.5', labelImperial: '5.5 in (5/4×6 or 2×6 Nominal)', labelMetric: '140 mm Standard Decking' },
          { value: '3.5', labelImperial: '3.5 in (2×4 Nominal)', labelMetric: '90 mm Narrow Board' },
        ],
      },
      {
        id: 'gap',
        labelImperial: 'Board Gap Spacing',
        type: 'select',
        defaultValue: '0.125',
        dimensionType: 'none',
        options: [
          { value: '0.125', labelImperial: '1/8 in (Composite / Kiln-Dried)', labelMetric: '3 mm Gap' },
          { value: '0.25', labelImperial: '1/4 in (Drainage / Standard)', labelMetric: '6 mm Gap' },
        ],
      },
      {
        id: 'joistSpacing',
        labelImperial: 'Joist Spacing (O.C.)',
        type: 'select',
        defaultValue: '16',
        dimensionType: 'none',
        options: [
          { value: '12', labelImperial: '12 in O.C. (Composite / Diagonal)', labelMetric: '300 mm O.C.' },
          { value: '16', labelImperial: '16 in O.C. (Standard Wood)', labelMetric: '400 mm O.C.' },
          { value: '24', labelImperial: '24 in O.C. (2×6 Decking only)', labelMetric: '600 mm O.C.' },
        ],
      },
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === 'imperial' ? num(values.length, 16) : num(values.length, 4.88) / FT_TO_M;
      const widFt = unit === 'imperial' ? num(values.width, 12) : num(values.width, 3.66) / FT_TO_M;
      const boardIn = num(values.boardWidth, 5.5);
      const gapIn = num(values.gap, 0.125);
      const joistIn = num(values.joistSpacing, 16);

      const areaSqFt = lenFt * widFt;
      const moduleIn = boardIn + gapIn;
      const rowsNeeded = Math.ceil((widFt * 12) / moduleIn);
      const rawLinearFt = rowsNeeded * lenFt;
      const totalLinearFt = rawLinearFt * (1 + wastePct / 100);

      // Use small epsilon tolerance so Imperial<->Metric rounding (e.g. 16ft -> 4.88m -> 16.01ft) never bumps stock tier or adds a phantom joist
      const stockLenFt =
        lenFt <= 8.05 ? 8 : lenFt <= 10.05 ? 10 : lenFt <= 12.05 ? 12 : lenFt <= 16.05 ? 16 : 20;
      const boardsCount = Math.ceil(totalLinearFt / stockLenFt - 0.01);

      const joistsCount = Math.ceil((lenFt * 12) / joistIn - 0.05) + 1;
      const rimJoistLinearFt = 2 * lenFt + 2 * widFt;

      // Fasteners: 2 screws per board-joist crossing (plus ~10% buffer)
      const fasteners = Math.ceil(rowsNeeded * joistsCount * 2 * 1.1);
      const screwBoxes = Math.ceil(fasteners / 350); // approx 350 deck screws per 5lb box

      return {
        headlineValue: fmtInt(boardsCount),
        headlineUnit: unit === 'imperial' ? `${stockLenFt}ft boards` : `${fmt(stockLenFt * FT_TO_M, 1)}m boards`,
        headlineLabel: `Deck Boards Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: unit === 'imperial' ? 'Total Linear Ft' : 'Total Linear M',
            value: unit === 'imperial' ? fmt(totalLinearFt, 0) : `${fmt(totalLinearFt * FT_TO_M, 1)} m`,
            sublabel: `${rowsNeeded} board rows wide`,
            primary: true,
          },
          {
            label: 'Framing Joists',
            value: fmtInt(joistsCount),
            sublabel:
              unit === 'imperial'
                ? `${fmt(widFt, 0)} ft @ ${joistIn}″ O.C.`
                : `${fmt(widFt * FT_TO_M, 1)} m @ ${Math.round(joistIn * IN_TO_MM)} mm O.C.`,
          },
          {
            label: 'Screws / Clips',
            value: fmtInt(fasteners),
            sublabel: `~${fmtInt(screwBoxes)} boxes (350 ct)`,
          },
          {
            label: 'Deck Area',
            value: unit === 'imperial' ? `${fmt(areaSqFt, 0)} ft²` : `${fmt(areaSqFt * 0.092903, 1)} m²`,
            sublabel: 'Net footprint',
          },
        ],
        breakdown: [
          { item: 'Effective board + gap module', quantity: unit === 'imperial' ? `${fmt(moduleIn, 3)} in` : `${fmt(moduleIn * IN_TO_MM, 1)} mm` },
          { item: 'Rim / ledger board perimeter', quantity: unit === 'imperial' ? `${fmt(rimJoistLinearFt, 0)} lin ft` : `${fmt(rimJoistLinearFt * FT_TO_M, 1)} lin m` },
          { item: 'Joist hangers (if flush framed)', quantity: `${fmtInt((joistsCount - 2) * 2)} hangers` },
        ],
        seoSnippet: `${fmtInt(boardsCount)} deck boards & ${fmtInt(joistsCount)} joists`,
        diagramData: {
          length: num(values.length, unit === 'imperial' ? 16 : 4.88),
          width: num(values.width, unit === 'imperial' ? 12 : 3.66),
          rows: Math.min(rowsNeeded, 24),
          joists: Math.min(joistsCount, 18),
          actualRows: rowsNeeded,
          actualJoists: joistsCount,
          unit,
        },
      };
    },
    formulaTitle: 'Deck Board & Joist Spacing Formulas',
    formulaEquations: [
      'Board Rows = ceil((Deck Width × 12) ÷ (Actual Board Width + Gap))',
      'Total Linear Ft = Board Rows × Deck Length × (1 + Waste %)',
      'Joist Count = ceil((Deck Length × 12) ÷ Joist Spacing O.C.) + 1',
      'Fasteners ≈ Board Rows × Joists × 2 Screws × 1.10',
    ],
    referenceText: [
      'Nominal 2×6 and 5/4×6 decking actually measures 5.5 inches (140 mm) wide. Including a 1/8-inch to 1/4-inch drainage gap prevents trapped leaves and moisture rot while allowing seasonal expansion.',
      'For composite or PVC decking laid perpendicular to joists, check manufacturer guidelines—many brands require 12-inch joist spacing for diagonal layouts and 16-inch maximum for straight runs.',
    ],
    referenceTable: {
      title: 'Standard Decking Widths & Fastener Benchmarks',
      headers: ['Board Profile', 'Actual Width', 'Linear Ft / 100 ft²', 'Screws / 100 ft² (16″ O.C.)'],
      rows: [
        ['5/4×6 or 2×6 Wood', '5.5 in (140 mm)', '~213 lin ft', '~350 screws'],
        ['Composite Grooved', '5.5 in (140 mm)', '~213 lin ft', '~175 hidden clips'],
        ['2×4 Narrow Board', '3.5 in (90 mm)', '~331 lin ft', '~530 screws'],
      ],
    },
    faqs: [
      {
        question: 'How many 5/4×6 deck boards do I need for a 12×16 deck?',
        answer:
          'A 12×16 deck (192 sq ft) with boards running along the 16 ft edge requires roughly 26 rows across 12 ft, plus 10% waste—about 29 boards of 16 ft length.',
      },
      {
        question: 'What gap should I leave between deck boards?',
        answer:
          'Leave 1/8 inch (3 mm) for composite decking or dry cedar. For wet pressure-treated lumber, install boards nearly tight because shrinkage will open a 1/8–1/4 inch gap as they dry.',
      },
      {
        question: 'Should joists be 12 or 16 inches on center?',
        answer:
          '16 inches on center is standard for perpendicular wood decking. Switch to 12 inches on center if using composite boards diagonally or for extra rigidity.',
      },
      {
        question: 'How many hidden fasteners come per 100 sq ft?',
        answer:
          'Expect roughly 175 hidden clip fasteners per 100 sq ft of 5.5-inch decking over 16-inch joist centers.',
      },
    ],
    nextSteps: [
      {
        slug: 'stair-stringer',
        label: 'Stair Stringer Calculator',
        reason: 'Design deck access stairs down to grade level.',
      },
      {
        slug: 'concrete-slab',
        label: 'Concrete Footing Piers',
        reason: 'Calculate concrete for deck Sonotube support piers.',
      },
    ],
  },
  {
    slug: 'fence-post',
    hub: 'framing-roofing',
    name: 'Fence Post, Rail & Picket Calculator',
    shortName: 'Fence Posts',
    tagline: 'Estimate posts, rails, pickets, and concrete bags for post-hole footings.',
    description:
      'Build privacy, cedar, or picket fences with instant post counts, rail quantities, picket counts, and exact 50lb/80lb concrete bags per hole.',
    metaTitleBase: 'Fence Post & Material Calculator',
    supportsWaste: true,
    defaultWaste: 5,
    fields: [
      {
        id: 'fenceLength',
        labelImperial: 'Total Fence Length',
        labelMetric: 'Total Fence Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 100,
        dimensionType: 'ft_m',
        min: 8,
        step: 2,
      },
      {
        id: 'postSpacing',
        labelImperial: 'Post Spacing',
        type: 'select',
        defaultValue: '8',
        dimensionType: 'none',
        options: [
          { value: '6', labelImperial: '6 ft Sections (High wind / heavy)', labelMetric: '1.8 m Sections' },
          { value: '8', labelImperial: '8 ft Sections (Standard)', labelMetric: '2.4 m Sections' },
        ],
      },
      {
        id: 'railsPerBay',
        labelImperial: 'Horizontal Rails per Section',
        type: 'select',
        defaultValue: '3',
        dimensionType: 'none',
        options: [
          { value: '2', labelImperial: '2 Rails (4 ft fence)' },
          { value: '3', labelImperial: '3 Rails (6 ft privacy fence)' },
          { value: '4', labelImperial: '4 Rails (8 ft tall fence)' },
        ],
      },
      {
        id: 'picketWidth',
        labelImperial: 'Picket Actual Width',
        labelMetric: 'Picket Actual Width',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 5.5,
        dimensionType: 'in_cm',
        min: 2.5,
        max: 8,
        step: 0.5,
      },
      {
        id: 'picketGap',
        labelImperial: 'Gap Between Pickets',
        labelMetric: 'Gap Between Pickets',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 0,
        dimensionType: 'in_cm',
        min: 0,
        max: 4,
        step: 0.25,
      },
      {
        id: 'bagsPerHole',
        labelImperial: 'Concrete Bags per Post Hole',
        type: 'select',
        defaultValue: '2',
        dimensionType: 'none',
        options: [
          { value: '1.5', labelImperial: '1.5 bags (50lb · shallow)' },
          { value: '2', labelImperial: '2 bags (50–60lb · standard)' },
          { value: '3', labelImperial: '3 bags (80lb · deep frost line)' },
        ],
      },
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === 'imperial' ? num(values.fenceLength, 100) : num(values.fenceLength, 30.5) / FT_TO_M;
      const bayFt = num(values.postSpacing, 8);
      const railsPerBay = num(values.railsPerBay, 3);
      const picketIn = unit === 'imperial' ? num(values.picketWidth, 5.5) : num(values.picketWidth, 14) / IN_TO_CM;
      const gapIn = unit === 'imperial' ? num(values.picketGap, 0) : num(values.picketGap, 0) / IN_TO_CM;
      const bagsPerHole = num(values.bagsPerHole, 2);

      const bays = Math.ceil(lenFt / bayFt);
      const posts = bays + 1;
      const totalRails = bays * railsPerBay;

      const moduleIn = picketIn + gapIn;
      const rawPickets = Math.ceil((lenFt * 12) / Math.max(1, moduleIn));
      const pickets = Math.ceil(rawPickets * (1 + wastePct / 100));
      const concreteBags = Math.ceil(posts * bagsPerHole);

      return {
        headlineValue: fmtInt(posts),
        headlineUnit: 'posts',
        headlineLabel: `Fence Posts Needed (${bays} bays)`,
        metrics: [
          {
            label: 'Pickets Needed',
            value: fmtInt(pickets),
            sublabel: `+${wastePct}% allowance`,
            primary: true,
          },
          {
            label: 'Horizontal Rails',
            value: fmtInt(totalRails),
            sublabel: `${railsPerBay} rails × ${bayFt} ft bay`,
          },
          {
            label: 'Concrete Bags',
            value: fmtInt(concreteBags),
            sublabel: `${bagsPerHole} bags per post hole`,
          },
          {
            label: 'Fastener Count',
            value: fmtInt(pickets * railsPerBay * 2),
            sublabel: '2 nails/screws per rail',
          },
        ],
        breakdown: [
          { item: 'Total linear run', quantity: unit === 'imperial' ? `${fmt(lenFt, 0)} ft` : `${fmt(lenFt * FT_TO_M, 1)} m` },
          { item: 'End / gate posts (reminder)', quantity: 'Order +1 extra if adding a walk gate' },
          { item: 'Gravel for post drainage (optional)', quantity: `${fmtInt(posts * 0.5)} bags (0.5 ft³)` },
        ],
        seoSnippet: `${fmtInt(posts)} posts, ${fmtInt(totalRails)} rails & ${fmtInt(pickets)} pickets`,
        diagramData: {
          bays: Math.min(bays, 8),
          actualBays: bays,
          railsPerBay,
          picketGapIn: gapIn,
          bayFt,
          unit,
        },
      };
    },
    formulaTitle: 'Fence Layout & Post Concrete Formulas',
    formulaEquations: [
      'Sections (Bays) = ceil(Total Fence Length ÷ Post Spacing)',
      'Total Posts = Sections + 1  (Add +1 extra post per gate opening)',
      'Pickets = ceil((Fence Length × 12) ÷ (Picket Width + Gap)) × (1 + Waste %)',
      'Concrete Bags = Total Posts × Bags per Hole',
    ],
    referenceText: [
      'Proper fence depth equals roughly one-third of the total above-ground height—for a 6-foot privacy fence, use 8-foot or 9-foot 4×4 posts buried 24 to 36 inches deep (or below the local frost line).',
      'Pour 4 to 6 inches of pea gravel into the bottom of each post hole before setting the post so water drains away from the cut end grain instead of pooling against the wood.',
    ],
    referenceTable: {
      title: 'Quick Fence Material Count Reference (8 ft Bays, 5.5″ Pickets)',
      headers: ['Fence Length', 'Posts', 'Rails (3/bay)', 'Pickets (+5%)', 'Concrete Bags'],
      rows: [
        ['50 ft', '7', '21', '115', '14 bags'],
        ['100 ft', '14', '39', '230', '28 bags'],
        ['150 ft', '20', '57', '344', '40 bags'],
        ['200 ft', '26', '75', '459', '52 bags'],
      ],
    },
    faqs: [
      {
        question: 'How many concrete bags do I need per fence post?',
        answer:
          'Standard 4×4 posts set 24 inches deep in an 8- to 10-inch hole need about 1.5 to 2 bags of 50lb or 60lb concrete mix (or 1.5 bags of 80lb mix). Deep 36-inch holes require 2 to 3 bags.',
      },
      {
        question: 'Should posts be spaced 6 feet or 8 feet apart?',
        answer:
          '8-foot centers are standard for residential wood fences. Switch to 6-foot centers in high-wind coastal regions or when building heavy 8-foot privacy fences.',
      },
      {
        question: 'How deep should fence posts be buried?',
        answer:
          'Bury at least one-third of the post length—typically 24 inches for a 4 ft fence and 30–36 inches for a 6 ft privacy fence.',
      },
      {
        question: 'Do I add extra posts for corners or gates?',
        answer:
          'One post serves each 90° corner if panels butt together, though adding 1 extra post per walk gate or double drive gate ensures proper hinge clearance.',
      },
    ],
    nextSteps: [
      {
        slug: 'concrete-slab',
        label: 'Concrete Column Calculator',
        reason: 'Verify exact cubic yards for deep or wide post holes.',
      },
      {
        slug: 'gravel-mulch',
        label: 'Post Drainage Gravel',
        reason: 'Size pea gravel for the base of every hole.',
      },
    ],
  },
  {
    slug: 'board-feet',
    hub: 'framing-roofing',
    name: 'Board Feet & Lumber Volume Calculator',
    shortName: 'Board Feet',
    tagline: 'Calculate exact board feet, cubic volume, linear footage, and lumber cost.',
    description:
      'Price hardwoods, framing lumber, and custom millwork accurately with instant board foot (BF), cubic meter (m³), and linear foot calculations.',
    metaTitleBase: 'Board Feet Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'thickness',
        labelImperial: 'Thickness',
        labelMetric: 'Thickness',
        unitImperial: 'in',
        unitMetric: 'mm',
        type: 'number',
        defaultValue: 2,
        dimensionType: 'in_mm',
        min: 0.25,
        step: 0.25,
      },
      {
        id: 'width',
        labelImperial: 'Width',
        labelMetric: 'Width',
        unitImperial: 'in',
        unitMetric: 'mm',
        type: 'number',
        defaultValue: 6,
        dimensionType: 'in_mm',
        min: 1,
        step: 0.5,
      },
      {
        id: 'length',
        labelImperial: 'Board Length',
        labelMetric: 'Board Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'ft_m',
        min: 1,
        step: 1,
      },
      {
        id: 'quantity',
        labelImperial: 'Number of Boards',
        type: 'number',
        defaultValue: 10,
        dimensionType: 'none',
        min: 1,
        step: 1,
      },
      {
        id: 'pricePerUnit',
        labelImperial: 'Price per Board Foot',
        labelMetric: 'Price per m³',
        unitImperial: '$/BF',
        unitMetric: '$/m³',
        type: 'number',
        defaultValue: 4.5,
        dimensionType: 'price_bf_cum',
        min: 0,
        step: 0.25,
      },
    ],
    calculate: (values, unit, wastePct) => {
      const thickIn = unit === 'imperial' ? num(values.thickness, 2) : num(values.thickness, 50) / IN_TO_MM;
      const widIn = unit === 'imperial' ? num(values.width, 6) : num(values.width, 150) / IN_TO_MM;
      const lenFt = unit === 'imperial' ? num(values.length, 12) : num(values.length, 3.66) / FT_TO_M;
      const qty = Math.max(1, num(values.quantity, 10));
      const priceInput = Math.max(0, num(values.pricePerUnit, 4.5));

      const bfPerBoard = (thickIn * widIn * lenFt) / 12;
      const rawTotalBf = bfPerBoard * qty;
      const totalBf = rawTotalBf * (1 + wastePct / 100);
      const totalCuM = totalBf * BF_TO_CUM;
      const totalCuFt = totalBf / 12;
      const totalLinearFt = lenFt * qty;

      const estCost = unit === 'imperial' ? totalBf * priceInput : totalCuM * priceInput;

      return {
        headlineValue: unit === 'imperial' ? fmt(totalBf, 2) : fmt(totalCuM, 3),
        headlineUnit: unit === 'imperial' ? 'board ft' : 'm³',
        headlineLabel: `Total Lumber Volume (+${wastePct}% allowance)`,
        metrics: [
          {
            label: 'Per Board',
            value: unit === 'imperial' ? `${fmt(bfPerBoard, 2)} BF` : `${fmt(bfPerBoard * BF_TO_CUM, 4)} m³`,
            sublabel: `${qty} pieces`,
            primary: true,
          },
          {
            label: 'Est. Cost',
            value: `$${fmt(estCost, 2)}`,
            sublabel: unit === 'imperial' ? `@ $${fmt(priceInput, 2)}/BF` : `@ $${fmt(priceInput, 0)}/m³`,
          },
          {
            label: 'Cubic Feet',
            value: fmt(totalCuFt, 2),
            sublabel: `${fmt(totalCuM, 3)} m³`,
          },
          {
            label: 'Total Linear Ft',
            value: unit === 'imperial' ? fmt(totalLinearFt, 0) : `${fmt(totalLinearFt * FT_TO_M, 1)} m`,
            sublabel: 'Net combined length',
          },
        ],
        breakdown: [
          { item: 'Net volume (before waste)', quantity: unit === 'imperial' ? `${fmt(rawTotalBf, 2)} BF` : `${fmt(rawTotalBf * BF_TO_CUM, 3)} m³` },
          { item: 'Quarters notation (hardwood)', quantity: `${Math.round(thickIn * 4)}/4 lumber` },
          { item: 'Est. kiln-dried weight (~35 lb/ft³)', quantity: `${fmt(totalCuFt * 35, 0)} lb` },
        ],
        seoSnippet: `${fmt(totalBf, 1)} board feet ($${fmt(estCost, 0)})`,
        diagramData: {
          thickIn,
          widIn,
          lenFt,
          qty,
          unit,
          bfPerBoard,
        },
      };
    },
    formulaTitle: 'Board Foot & Timber Volume Formulas',
    formulaEquations: [
      'Board Feet (BF) = (Thickness (in) × Width (in) × Length (ft)) ÷ 12',
      'Board Feet (All Inches) = (Thickness (in) × Width (in) × Length (in)) ÷ 144',
      'Metric Volume (m³) = Board Feet × 0.0023597  |  1 m³ = 423.776 BF',
    ],
    referenceText: [
      'One board foot equals a volume of 144 cubic inches—for example, a board measuring 1 inch thick, 12 inches wide, and 12 inches long. Hardwood lumberyards quote rough-sawn species by thickness in quarters of an inch (4/4 = 1 in, 8/4 = 2 in) using nominal dimensions before planing.',
      'Always order 10% to 15% extra board footage on furniture or trim builds to allow for trimming end checks, cutting around knots, and squaring edges.',
    ],
    referenceTable: {
      title: 'Common Nominal Lumber Board Feet Reference',
      headers: ['Board Size', '8 ft Piece', '10 ft Piece', '12 ft Piece', '16 ft Piece'],
      rows: [
        ['1 × 6', '4.00 BF', '5.00 BF', '6.00 BF', '8.00 BF'],
        ['2 × 4', '5.33 BF', '6.67 BF', '8.00 BF', '10.67 BF'],
        ['2 × 6', '8.00 BF', '10.00 BF', '12.00 BF', '16.00 BF'],
        ['2 × 8', '10.67 BF', '13.33 BF', '16.00 BF', '21.33 BF'],
        ['2 × 12', '16.00 BF', '20.00 BF', '24.00 BF', '32.00 BF'],
      ],
    },
    faqs: [
      {
        question: 'How many board feet are in a 2×6×12 board?',
        answer:
          '(2 × 6 × 12) ÷ 12 = exactly 12 board feet using standard nominal lumber pricing dimensions.',
      },
      {
        question: 'What does 4/4, 6/4, and 8/4 hardwood mean?',
        answer:
          'Hardwood lumber yards describe rough-sawn thickness in quarters of an inch: 4/4 equals 1 inch, 6/4 equals 1.5 inches, and 8/4 equals 2 inches nominal before surfacing.',
      },
      {
        question: 'How many board feet are in 1 cubic meter?',
        answer:
          'One cubic meter (m³) equals approximately 423.78 board feet.',
      },
      {
        question: 'Should I use nominal or actual dimensions?',
        answer:
          'Lumberyards price framing and rough hardwood using nominal sizes (e.g., 2×6 instead of 1.5×5.5). Use nominal numbers when verifying lumber invoices.',
      },
    ],
    nextSteps: [
      {
        slug: 'deck-boards',
        label: 'Deck Board Calculator',
        reason: 'Convert total area directly into deck board and joist counts.',
      },
      {
        slug: 'stair-stringer',
        label: 'Stair Stringer Calculator',
        reason: 'Size 2×12 stringer lengths for stair builds.',
      },
    ],
  },
];
