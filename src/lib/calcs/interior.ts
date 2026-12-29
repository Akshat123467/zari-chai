import type { CalculatorDef } from '../types.ts';
import {
  CUFT_TO_CUM,
  CUYD_TO_CUM,
  FT_TO_M,
  GAL_TO_L,
  IN_TO_CM,
  SQFT_TO_SQM,
  fmt,
  fmtInt,
  num,
  str,
} from '../units.ts';

export const INTERIOR_CALCULATORS: CalculatorDef[] = [
  {
    slug: 'drywall',
    hub: 'interior-finishing',
    name: 'Drywall / Sheetrock Estimator',
    shortName: 'Drywall',
    tagline: 'Calculate 4×8 or 4×12 sheets, joint compound buckets, tape rolls, and screws.',
    description:
      'Estimate drywall boards, mud, paper tape, and fasteners for rooms or garages with automatic door/window deductions and optional ceiling coverage.',
    metaTitleBase: 'Drywall Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'roomLength',
        labelImperial: 'Room Length',
        labelMetric: 'Room Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 14,
        dimensionType: 'ft_m',
        min: 4,
        step: 0.5,
      },
      {
        id: 'roomWidth',
        labelImperial: 'Room Width',
        labelMetric: 'Room Width',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'ft_m',
        min: 4,
        step: 0.5,
      },
      {
        id: 'wallHeight',
        labelImperial: 'Ceiling Height',
        labelMetric: 'Ceiling Height',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 8,
        dimensionType: 'ft_m',
        min: 6,
        step: 0.5,
      },
      {
        id: 'includeCeiling',
        labelImperial: 'Include Ceiling Drywall',
        type: 'toggle',
        defaultValue: true,
        dimensionType: 'none',
      },
      {
        id: 'doors',
        labelImperial: 'Doors (deduct 21 ft² each)',
        type: 'number',
        defaultValue: 1,
        dimensionType: 'none',
        min: 0,
        step: 1,
      },
      {
        id: 'windows',
        labelImperial: 'Windows (deduct 15 ft² each)',
        type: 'number',
        defaultValue: 2,
        dimensionType: 'none',
        min: 0,
        step: 1,
      },
      {
        id: 'sheetSize',
        labelImperial: 'Drywall Sheet Size',
        type: 'select',
        defaultValue: '32',
        dimensionType: 'none',
        options: [
          { value: '32', labelImperial: '4 × 8 ft (32 sq ft)', labelMetric: '1220 × 2440 mm (2.97 m²)' },
          { value: '48', labelImperial: '4 × 12 ft (48 sq ft)', labelMetric: '1220 × 3660 mm (4.46 m²)' },
        ],
      },
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === 'imperial' ? num(values.roomLength, 14) : num(values.roomLength, 4.27) / FT_TO_M;
      const widFt = unit === 'imperial' ? num(values.roomWidth, 12) : num(values.roomWidth, 3.66) / FT_TO_M;
      const hgtFt = unit === 'imperial' ? num(values.wallHeight, 8) : num(values.wallHeight, 2.44) / FT_TO_M;
      const includeCeiling = Boolean(values.includeCeiling);
      const doors = Math.max(0, num(values.doors, 1));
      const windows = Math.max(0, num(values.windows, 2));
      const sheetSqFt = num(values.sheetSize, 32);

      const perimeterFt = 2 * (lenFt + widFt);
      const wallGrossSqFt = perimeterFt * hgtFt;
      const ceilingSqFt = includeCeiling ? lenFt * widFt : 0;
      const deductSqFt = doors * 21 + windows * 15;
      const netSqFt = Math.max(10, wallGrossSqFt + ceilingSqFt - deductSqFt);
      const totalSqFt = netSqFt * (1 + wastePct / 100);

      const sheets = Math.ceil(totalSqFt / sheetSqFt);
      const mudBuckets5Gal = Math.max(1, Math.ceil(totalSqFt / 450)); // ~450-500 ft² per 5 gal bucket
      const tapeRolls250 = Math.max(1, Math.ceil(totalSqFt / 375)); // 1 250ft roll per ~375 sq ft
      const screwsCount = Math.ceil(sheets * (sheetSqFt === 48 ? 48 : 32));
      const screwBoxesLb = Math.ceil(screwsCount / 280); // approx 280 1¼" screws per lb

      return {
        headlineValue: fmtInt(sheets),
        headlineUnit: sheetSqFt === 48 ? '4×12 sheets' : '4×8 sheets',
        headlineLabel: `Drywall Sheets Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: 'Total Area',
            value: unit === 'imperial' ? `${fmt(totalSqFt, 0)} ft²` : `${fmt(totalSqFt * SQFT_TO_SQM, 1)} m²`,
            sublabel: includeCeiling ? 'Walls + Ceiling' : 'Walls only',
            primary: true,
          },
          {
            label: 'Joint Compound',
            value: `${mudBuckets5Gal} bucket${mudBuckets5Gal > 1 ? 's' : ''}`,
            sublabel: '5-gal premix (~18.9 L)',
          },
          {
            label: 'Tape Rolls',
            value: `${tapeRolls250} roll${tapeRolls250 > 1 ? 's' : ''}`,
            sublabel: '250 ft paper tape',
          },
          {
            label: 'Drywall Screws',
            value: fmtInt(screwsCount),
            sublabel: `~${screwBoxesLb} lb (1¼″ coarse)`,
          },
        ],
        breakdown: [
          { item: 'Wall perimeter area', quantity: unit === 'imperial' ? `${fmt(wallGrossSqFt, 0)} sq ft` : `${fmt(wallGrossSqFt * SQFT_TO_SQM, 1)} m²` },
          { item: 'Ceiling area', quantity: includeCeiling ? (unit === 'imperial' ? `${fmt(ceilingSqFt, 0)} sq ft` : `${fmt(ceilingSqFt * SQFT_TO_SQM, 1)} m²`) : 'Excluded' },
          { item: 'Openings deducted', quantity: `-${deductSqFt} sq ft (${doors} doors, ${windows} windows)` },
          { item: 'Sheet module', quantity: sheetSqFt === 48 ? '4×12 ft (48 sq ft)' : '4×8 ft (32 sq ft)' },
        ],
        seoSnippet: `${fmtInt(sheets)} drywall sheets & ${mudBuckets5Gal} mud bucket${mudBuckets5Gal > 1 ? 's' : ''}`,
        diagramData: {
          roomLength: num(values.roomLength, unit === 'imperial' ? 14 : 4.27),
          roomWidth: num(values.roomWidth, unit === 'imperial' ? 12 : 3.66),
          wallHeight: num(values.wallHeight, unit === 'imperial' ? 8 : 2.44),
          includeCeiling,
          doors,
          windows,
          unit,
        },
      };
    },
    formulaTitle: 'Drywall Sheet & Finishing Formulas',
    formulaEquations: [
      'Total Surface Area = (2 × (L + W) × Height) + Ceiling Area − (Doors × 21 + Windows × 15)',
      'Sheets Needed = ceil((Total Area × (1 + Waste %)) ÷ Sheet Area)',
      '5-Gal Compound Buckets ≈ ceil(Total Area ÷ 450)  |  Screws ≈ Sheets × 32 (4×8) or 48 (4×12)',
    ],
    referenceText: [
      'Use 1/2-inch regular gypsum board for interior walls, 1/2-inch lightweight ceiling board or 5/8-inch Type X for garages and fire-rated ceilings, and moisture-resistant board for bathrooms.',
      '4×12 sheets reduce butt seams significantly across standard rooms, making taping faster and flatter, though 4×8 sheets are much easier to carry up tight stairwells alone.',
    ],
    referenceTable: {
      title: 'Room Drywall Quick-Reference (8 ft Ceiling, Incl. Ceiling)',
      headers: ['Room Size', 'Gross Area', '4×8 Sheets (+10%)', '5-Gal Mud Buckets'],
      rows: [
        ['10 × 12 Bedroom', '472 sq ft', '15 sheets', '1–2 buckets'],
        ['12 × 14 Bedroom', '584 sq ft', '19 sheets', '2 buckets'],
        ['16 × 20 Living Room', '896 sq ft', '29 sheets', '2–3 buckets'],
        ['20 × 20 Garage (9 ft)', '1,120 sq ft', '36 sheets', '3 buckets'],
      ],
    },
    faqs: [
      {
        question: 'How much joint compound do I need for 1,000 sq ft of drywall?',
        answer:
          'Plan on roughly two 4.5- to 5-gallon buckets of all-purpose joint compound (about 9–10 gallons total) to tape, bed, and skim-coat 1,000 square feet to a Level 4 finish.',
      },
      {
        question: 'How many screws go into one 4×8 sheet of drywall?',
        answer:
          'With framing studs at 16 inches on center, allow roughly 32 screws per 4×8 sheet (about 1 screw every 12 inches in the field and 8 inches along edges).',
      },
      {
        question: 'Should I hang drywall horizontally or vertically?',
        answer:
          'Hanging sheets horizontally across wall studs spans more framing members, reduces linear seam footage, and puts horizontal tapered joints at comfortable waist height.',
      },
      {
        question: 'Should I deduct small closets or narrow doors?',
        answer:
          'Typically deduct full doors (21 sq ft) and large windows (15+ sq ft), while ignoring electrical boxes and small HVAC registers since you cut through solid sheets.',
      },
    ],
    nextSteps: [
      {
        slug: 'paint-coverage',
        label: 'Paint & Primer Calculator',
        reason: 'Calculate PVA primer and finish coats for your new drywall.',
      },
      {
        slug: 'tile-grout',
        label: 'Tile & Grout Calculator',
        reason: 'Size floor or wall tile for your interior remodel.',
      },
    ],
  },
  {
    slug: 'tile-grout',
    hub: 'interior-finishing',
    name: 'Tile & Grout Coverage Calculator',
    shortName: 'Tile & Grout',
    tagline: 'Estimate tiles, boxes, grout bags, and thinset mortar with pattern waste.',
    description:
      'Calculate floor and wall tile quantities for kitchens, bathrooms, and entryways including grout joint width, thinset bags, and a live SVG layout grid.',
    metaTitleBase: 'Tile & Grout Calculator',
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: 'length',
        labelImperial: 'Room / Wall Length',
        labelMetric: 'Room / Wall Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'ft_m',
        min: 1,
        step: 0.5,
      },
      {
        id: 'width',
        labelImperial: 'Room / Wall Width',
        labelMetric: 'Room / Wall Width',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 10,
        dimensionType: 'ft_m',
        min: 1,
        step: 0.5,
      },
      {
        id: 'tileSize',
        labelImperial: 'Tile Dimensions',
        type: 'select',
        defaultValue: '12x12',
        dimensionType: 'none',
        options: [
          { value: '12x12', labelImperial: '12 × 12 in (1.0 ft²)', labelMetric: '300 × 300 mm' },
          { value: '12x24', labelImperial: '12 × 24 in (2.0 ft²)', labelMetric: '300 × 600 mm' },
          { value: '18x18', labelImperial: '18 × 18 in (2.25 ft²)', labelMetric: '450 × 450 mm' },
          { value: '24x24', labelImperial: '24 × 24 in (4.0 ft²)', labelMetric: '600 × 600 mm' },
          { value: '6x36', labelImperial: '6 × 36 in Plank (1.5 ft²)', labelMetric: '150 × 900 mm Plank' },
        ],
      },
      {
        id: 'sqFtPerBox',
        labelImperial: 'Coverage per Box',
        labelMetric: 'Coverage per Box',
        unitImperial: 'sq ft',
        unitMetric: 'm²',
        type: 'number',
        defaultValue: 15,
        dimensionType: 'sqft_sqm',
        min: 1,
        step: 0.5,
      },
      {
        id: 'groutJoint',
        labelImperial: 'Grout Joint Width',
        type: 'select',
        defaultValue: '0.125',
        dimensionType: 'none',
        options: [
          { value: '0.0625', labelImperial: '1/16 in (Rectified)', labelMetric: '1.5 mm' },
          { value: '0.125', labelImperial: '1/8 in (Standard)', labelMetric: '3 mm' },
          { value: '0.25', labelImperial: '1/4 in (Rustic / Quarry)', labelMetric: '6 mm' },
        ],
      },
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === 'imperial' ? num(values.length, 12) : num(values.length, 3.66) / FT_TO_M;
      const widFt = unit === 'imperial' ? num(values.width, 10) : num(values.width, 3.05) / FT_TO_M;
      const tileStr = str(values.tileSize, '12x12');
      const [twStr, tlStr] = tileStr.split('x');
      const tileWIn = Number(twStr) || 12;
      const tileLIn = Number(tlStr) || 12;
      const boxSqFt = unit === 'imperial' ? Math.max(1, num(values.sqFtPerBox, 15)) : Math.max(0.1, num(values.sqFtPerBox, 1.4)) / SQFT_TO_SQM;
      const jointIn = num(values.groutJoint, 0.125);

      const areaSqFt = lenFt * widFt;
      const totalAreaSqFt = areaSqFt * (1 + wastePct / 100);
      const tileAreaSqFt = (tileWIn * tileLIn) / 144;
      const totalTiles = Math.ceil(totalAreaSqFt / tileAreaSqFt);
      const totalBoxes = Math.ceil(totalAreaSqFt / boxSqFt);

      // Grout formula (lbs) assuming 3/8" tile depth
      const tileDepthIn = 0.375;
      const groutLbPerSqFt = ((tileLIn + tileWIn) / (tileLIn * tileWIn)) * jointIn * tileDepthIn * 10.4;
      const groutLbs = totalAreaSqFt * groutLbPerSqFt;
      const groutBags10lb = Math.max(1, Math.ceil(groutLbs / 10));

      // Thinset mortar: 50lb bag covers ~50-65 sq ft for medium-format tiles
      const thinsetCov = tileWIn >= 18 || tileLIn >= 24 ? 45 : 60;
      const thinsetBags = Math.max(1, Math.ceil(totalAreaSqFt / thinsetCov));

      return {
        headlineValue: fmtInt(totalBoxes),
        headlineUnit: totalBoxes === 1 ? 'box' : 'boxes',
        headlineLabel: `Tile Boxes Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: 'Total Tiles',
            value: fmtInt(totalTiles),
            sublabel: `${tileWIn}×${tileLIn} in format`,
            primary: true,
          },
          {
            label: 'Grout Needed',
            value: unit === 'imperial' ? `${fmt(groutLbs, 1)} lb` : `${fmt(groutLbs * 0.453592, 1)} kg`,
            sublabel:
              unit === 'imperial'
                ? `${groutBags10lb} × 10 lb bag${groutBags10lb > 1 ? 's' : ''}`
                : `${Math.max(1, Math.ceil((groutLbs * 0.453592) / 5))} × 5 kg bag${Math.ceil((groutLbs * 0.453592) / 5) > 1 ? 's' : ''}`,
          },
          {
            label: 'Thinset Mortar',
            value: `${thinsetBags} bag${thinsetBags > 1 ? 's' : ''}`,
            sublabel: `50 lb (~${thinsetCov} ft²/bag)`,
          },
          {
            label: 'Total Area',
            value: unit === 'imperial' ? `${fmt(totalAreaSqFt, 0)} ft²` : `${fmt(totalAreaSqFt * SQFT_TO_SQM, 1)} m²`,
            sublabel: 'With waste allowance',
          },
        ],
        breakdown: [
          { item: 'Net surface area', quantity: unit === 'imperial' ? `${fmt(areaSqFt, 1)} sq ft` : `${fmt(areaSqFt * SQFT_TO_SQM, 2)} m²` },
          { item: 'Single tile coverage', quantity: `${fmt(tileAreaSqFt, 2)} sq ft` },
          { item: 'Grout joint width', quantity: unit === 'imperial' ? `${jointIn} in` : `${fmt(jointIn * 25.4, 1)} mm` },
          { item: 'Grout weight (metric)', quantity: `${fmt(groutLbs * 0.453592, 1)} kg` },
        ],
        seoSnippet: `${fmtInt(totalTiles)} tiles (${fmtInt(totalBoxes)} boxes) & ${groutBags10lb} grout bag${groutBags10lb > 1 ? 's' : ''}`,
        diagramData: {
          length: num(values.length, unit === 'imperial' ? 12 : 3.66),
          width: num(values.width, unit === 'imperial' ? 10 : 3.05),
          cols: Math.min(Math.max(3, Math.round((lenFt * 12) / tileLIn)), 14),
          rows: Math.min(Math.max(3, Math.round((widFt * 12) / tileWIn)), 14),
          tileWIn,
          tileLIn,
          unit,
        },
      };
    },
    formulaTitle: 'Tile & Grout Consumption Formulas',
    formulaEquations: [
      'Tiles Needed = ceil((Area (ft²) × (1 + Waste %)) ÷ ((Tile W × Tile L) ÷ 144))',
      'Boxes = ceil(Total Area with Waste ÷ Coverage per Box)',
      'Grout (lbs) = Total Area × ((L + W) ÷ (L × W)) × Joint Width × Tile Depth × 10.4',
    ],
    referenceText: [
      'Always purchase all boxes of tile from the same dye lot / shade number so subtle kiln firing color variations stay invisible across open floors. Ordering 10% extra handles standard grid cuts; increase to 15% for diagonal, herringbone, or complex bathroom layouts.',
      'Large-format tiles (12×24 in and up) require a larger notched trowel (typically 1/2 × 1/2 inch square notch) and back-buttering for full mortar transfer, reducing coverage per 50 lb thinset bag to roughly 40–50 sq ft.',
    ],
    referenceTable: {
      title: 'Standard Tile Waste & Thinset Coverage Guide',
      headers: ['Layout Pattern', 'Waste Factor', 'Thinset Yield (50 lb)', 'Spacers Needed'],
      rows: [
        ['Straight Grid (12×12)', '10%', '60–70 sq ft', '2–3 bags / 100 ft²'],
        ['Running Bond (12×24)', '10–12%', '45–50 sq ft', '2 bags / 100 ft²'],
        ['Diagonal / Herringbone', '15%', '45–55 sq ft', '3 bags / 100 ft²'],
      ],
    },
    faqs: [
      {
        question: 'How much extra tile should I buy for cuts and spares?',
        answer:
          'Buy 10% extra for straight square layouts and 15% extra for diagonal patterns, herringbone, or small rooms with multiple doorways and tub cutouts. Keeping a few spare tiles helps match future repairs.',
      },
      {
        question: 'How much area does a 10 lb bag of grout cover?',
        answer:
          'Depending on tile size and joint width, a 10 lb bag of sanded grout typically covers 80 to 120 sq ft for 12×12 tiles at 1/8″ joints, and up to 200+ sq ft for large 24×24 tiles.',
      },
      {
        question: 'Sanded or unsanded grout—which should I pick?',
        answer:
          'Use unsanded grout for joints narrower than 1/8 inch (such as polished marble or glass wall tiles). Use sanded or high-performance polymer grout for joints 1/8 inch and wider.',
      },
      {
        question: 'Do I round up to full boxes?',
        answer:
          'Yes. Most tile distributors only sell full cartons, so always round calculated quantities up to the next complete box.',
      },
    ],
    nextSteps: [
      {
        slug: 'paint-coverage',
        label: 'Paint Coverage Calculator',
        reason: 'Finish walls & trim surrounding your new tile.',
      },
      {
        slug: 'drywall',
        label: 'Drywall / Board Estimator',
        reason: 'Size wall board backing before setting tile.',
      },
    ],
  },
  {
    slug: 'paint-coverage',
    hub: 'interior-finishing',
    name: 'Paint & Primer Coverage Calculator',
    shortName: 'Paint Coverage',
    tagline: 'Calculate exact gallons and liters of interior or exterior primer and finish paint.',
    description:
      'Estimate paint quantities by room dimensions or direct wall area, including coats, primer toggle, opening deductions, and surface texture coverage.',
    metaTitleBase: 'Paint & Primer Calculator',
    supportsWaste: false,
    defaultWaste: 0,
    fields: [
      {
        id: 'mode',
        labelImperial: 'Input Mode',
        type: 'select',
        defaultValue: 'room',
        dimensionType: 'none',
        options: [
          { value: 'room', labelImperial: 'Room Dimensions (L × W × H)' },
          { value: 'area', labelImperial: 'Direct Wall Area (sq ft / m²)' },
        ],
      },
      {
        id: 'length',
        labelImperial: 'Room Length',
        labelMetric: 'Room Length',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 14,
        dimensionType: 'ft_m',
        min: 4,
        step: 0.5,
        showWhen: (v) => v.mode === 'room',
      },
      {
        id: 'width',
        labelImperial: 'Room Width',
        labelMetric: 'Room Width',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 12,
        dimensionType: 'ft_m',
        min: 4,
        step: 0.5,
        showWhen: (v) => v.mode === 'room',
      },
      {
        id: 'height',
        labelImperial: 'Wall Height',
        labelMetric: 'Wall Height',
        unitImperial: 'ft',
        unitMetric: 'm',
        type: 'number',
        defaultValue: 8,
        dimensionType: 'ft_m',
        min: 6,
        step: 0.5,
        showWhen: (v) => v.mode === 'room',
      },
      {
        id: 'directArea',
        labelImperial: 'Total Paintable Area',
        labelMetric: 'Total Paintable Area',
        unitImperial: 'sq ft',
        unitMetric: 'm²',
        type: 'number',
        defaultValue: 500,
        dimensionType: 'sqft_sqm',
        min: 10,
        step: 10,
        showWhen: (v) => v.mode === 'area',
      },
      {
        id: 'coats',
        labelImperial: 'Finish Coats',
        type: 'select',
        defaultValue: '2',
        dimensionType: 'none',
        options: [
          { value: '1', labelImperial: '1 Coat (Refresh same color)' },
          { value: '2', labelImperial: '2 Coats (Standard color change)' },
          { value: '3', labelImperial: '3 Coats (Dark-to-light / bold)' },
        ],
      },
      {
        id: 'texture',
        labelImperial: 'Surface Texture',
        type: 'select',
        defaultValue: '350',
        dimensionType: 'none',
        options: [
          { value: '400', labelImperial: 'Smooth Painted Wall (400 ft²/gal)' },
          { value: '350', labelImperial: 'Lightly Textured Drywall (350 ft²/gal)' },
          { value: '275', labelImperial: 'Rough Stucco / Bare Block (275 ft²/gal)' },
        ],
      },
      {
        id: 'includePrimer',
        labelImperial: 'Include 1 Coat Primer',
        type: 'toggle',
        defaultValue: true,
        dimensionType: 'none',
      },
      {
        id: 'doors',
        labelImperial: 'Doors (deduct 21 ft²)',
        type: 'number',
        defaultValue: 1,
        dimensionType: 'none',
        min: 0,
        step: 1,
        showWhen: (v) => v.mode === 'room',
      },
      {
        id: 'windows',
        labelImperial: 'Windows (deduct 15 ft²)',
        type: 'number',
        defaultValue: 2,
        dimensionType: 'none',
        min: 0,
        step: 1,
        showWhen: (v) => v.mode === 'room',
      },
    ],
    calculate: (values, unit) => {
      const mode = str(values.mode, 'room');
      const coats = num(values.coats, 2);
      const coverageSqFtPerGal = num(values.texture, 350);
      const includePrimer = Boolean(values.includePrimer);

      let netSqFt = 0;
      let lengthDisplay = 14;
      let heightDisplay = 8;

      if (mode === 'area') {
        netSqFt = unit === 'imperial' ? num(values.directArea, 500) : num(values.directArea, 46.5) / SQFT_TO_SQM;
      } else {
        const lenFt = unit === 'imperial' ? num(values.length, 14) : num(values.length, 4.27) / FT_TO_M;
        const widFt = unit === 'imperial' ? num(values.width, 12) : num(values.width, 3.66) / FT_TO_M;
        const hgtFt = unit === 'imperial' ? num(values.height, 8) : num(values.height, 2.44) / FT_TO_M;
        const doors = Math.max(0, num(values.doors, 1));
        const windows = Math.max(0, num(values.windows, 2));
        netSqFt = Math.max(10, 2 * (lenFt + widFt) * hgtFt - doors * 21 - windows * 15);
        lengthDisplay = num(values.length, unit === 'imperial' ? 14 : 4.27);
        heightDisplay = num(values.height, unit === 'imperial' ? 8 : 2.44);
      }

      const paintGalExact = (netSqFt * coats) / coverageSqFtPerGal;
      const paintGalBuy = Math.ceil(paintGalExact);
      const paintLitersExact = paintGalExact * GAL_TO_L;

      const primerGalExact = includePrimer ? netSqFt / Math.min(coverageSqFtPerGal, 300) : 0;
      const primerGalBuy = includePrimer ? Math.ceil(primerGalExact) : 0;
      const primerLitersExact = primerGalExact * GAL_TO_L;

      return {
        headlineValue: unit === 'imperial' ? fmt(paintGalExact, 1) : fmt(paintLitersExact, 1),
        headlineUnit: unit === 'imperial' ? 'gallons paint' : 'liters paint',
        headlineLabel: `Finish Paint Needed (${coats} coat${coats > 1 ? 's' : ''})`,
        metrics: [
          {
            label: 'Buy Finish Paint',
            value: unit === 'imperial' ? `${paintGalBuy} gal` : `${Math.ceil(paintLitersExact)} L`,
            sublabel: 'Rounded to full containers',
            primary: true,
          },
          {
            label: 'Primer Needed',
            value: includePrimer
              ? unit === 'imperial'
                ? `${fmt(primerGalExact, 1)} gal (${primerGalBuy})`
                : `${fmt(primerLitersExact, 1)} L`
              : 'None',
            sublabel: includePrimer ? '1 base coat (~300 ft²/gal)' : 'Toggle on for bare walls',
          },
          {
            label: 'Paintable Area',
            value: unit === 'imperial' ? `${fmt(netSqFt, 0)} ft²` : `${fmt(netSqFt * SQFT_TO_SQM, 1)} m²`,
            sublabel: 'Per single coat',
          },
          {
            label: 'Coverage Rate',
            value: unit === 'imperial' ? `${coverageSqFtPerGal} ft²/gal` : `${fmt((coverageSqFtPerGal * SQFT_TO_SQM) / GAL_TO_L, 1)} m²/L`,
            sublabel: 'Based on wall texture',
          },
        ],
        breakdown: [
          { item: 'Total coated surface area', quantity: unit === 'imperial' ? `${fmt(netSqFt * coats, 0)} sq ft` : `${fmt(netSqFt * coats * SQFT_TO_SQM, 1)} m²` },
          { item: '5-gallon bucket option', quantity: paintGalBuy >= 5 ? `${Math.floor(paintGalBuy / 5)} × 5-gal + ${paintGalBuy % 5} × 1-gal` : '1-gallon cans recommended' },
          { item: 'Metric equivalent (finish)', quantity: `${fmt(paintLitersExact, 1)} liters` },
        ],
        seoSnippet: `${fmt(paintGalExact, 1)} gal paint (${paintGalBuy} to buy)`,
        diagramData: {
          mode,
          length: lengthDisplay,
          height: heightDisplay,
          netSqFt,
          coats,
          includePrimer,
          unit,
        },
      };
    },
    formulaTitle: 'Paint & Primer Coverage Formulas',
    formulaEquations: [
      'Room Wall Area = 2 × (Length + Width) × Height − (Doors × 21 + Windows × 15)',
      'Finish Gallons = (Paintable Area × Number of Coats) ÷ Coverage Rate (ft²/gal)',
      'Liters = Gallons × 3.785  |  Primer Gallons ≈ Area ÷ 300 ft²/gal',
    ],
    referenceText: [
      'Quality interior latex paints typically cover 350 to 400 square feet per gallon on previously painted smooth drywall. Fresh unpainted drywall, textured orange peel, plaster, or exterior stucco absorb more product, reducing real-world coverage to 250–300 sq ft per gallon.',
      'Always prime bare drywall, patched areas, and drastic dark-to-light color changes first so finish paint dries evenly without flashing or blotchy sheen differences.',
    ],
    referenceTable: {
      title: 'Paint Coverage by Surface Type',
      headers: ['Surface Condition', 'US Coverage', 'Metric Coverage', 'Primer Recommended?'],
      rows: [
        ['Smooth Painted Wall', '400 sq ft / gal', '9.8 m² / L', 'Spot prime patches'],
        ['Light Texture Drywall', '350 sq ft / gal', '8.6 m² / L', 'Yes for new drywall'],
        ['Brick / Stucco / Block', '250–275 sq ft / gal', '6.1–6.7 m² / L', 'Heavy masonry primer'],
      ],
    },
    faqs: [
      {
        question: 'How many gallons of paint do I need for a 10×12 bedroom?',
        answer:
          'A 10×12 bedroom with 8-foot ceilings has roughly 300 sq ft of paintable wall area after subtracting one door and two windows. Plan on 2 gallons of finish paint for two crisp coats.',
      },
      {
        question: 'Is 1 gallon of paint enough for two coats?',
        answer:
          'A single gallon covers 350–400 sq ft total—so it is only enough for two coats in small spaces like powder rooms or hallways under 180 sq ft of wall area.',
      },
      {
        question: 'How many liters are in a US gallon of paint?',
        answer:
          'One US gallon equals 3.785 liters (usually rounded up to a 4-liter can internationally).',
      },
      {
        question: 'Do paint-and-primer-in-one cans eliminate primer?',
        answer:
          'They work well for repainting similar shades over clean walls, but bare drywall mud, water stains, glossy trim, and dark color changes still benefit from a dedicated primer.',
      },
    ],
    nextSteps: [
      {
        slug: 'drywall',
        label: 'Drywall Sheet Estimator',
        reason: 'Measure rooms and calculate boards before priming.',
      },
      {
        slug: 'tile-grout',
        label: 'Tile & Grout Calculator',
        reason: 'Estimate kitchen or bath floor tile coverage.',
      },
    ],
  },
  {
    slug: 'cubic-yards',
    hub: 'interior-finishing',
    name: 'Cubic Yards & Square Footage Converter',
    shortName: 'Unit Converter',
    tagline: 'Instant multi-unit converter for volume, area, depth, and bulk material weight.',
    description:
      'Quickly convert between cubic yards, cubic meters, cubic feet, square feet, square meters, gallons, and approximate material tonnage.',
    metaTitleBase: 'Cubic Yards & Area Converter',
    supportsWaste: false,
    defaultWaste: 0,
    fields: [
      {
        id: 'mode',
        labelImperial: 'Conversion Mode',
        type: 'select',
        defaultValue: 'area_depth',
        dimensionType: 'none',
        options: [
          { value: 'area_depth', labelImperial: 'Area × Depth → Volume' },
          { value: 'direct_vol', labelImperial: 'Direct Volume Conversion' },
        ],
      },
      {
        id: 'areaSqFt',
        labelImperial: 'Surface Area',
        labelMetric: 'Surface Area',
        unitImperial: 'sq ft',
        unitMetric: 'm²',
        type: 'number',
        defaultValue: 200,
        dimensionType: 'sqft_sqm',
        min: 1,
        step: 10,
        showWhen: (v) => v.mode === 'area_depth',
      },
      {
        id: 'depth',
        labelImperial: 'Depth / Thickness',
        labelMetric: 'Depth / Thickness',
        unitImperial: 'in',
        unitMetric: 'cm',
        type: 'number',
        defaultValue: 4,
        dimensionType: 'in_cm',
        min: 0.25,
        step: 0.5,
        showWhen: (v) => v.mode === 'area_depth',
      },
      {
        id: 'volumeInput',
        labelImperial: 'Volume',
        labelMetric: 'Volume',
        unitImperial: 'yd³',
        unitMetric: 'm³',
        type: 'number',
        defaultValue: 5,
        dimensionType: 'cuyd_cum',
        min: 0.1,
        step: 0.25,
        showWhen: (v) => v.mode === 'direct_vol',
      },
    ],
    calculate: (values, unit) => {
      const mode = str(values.mode, 'area_depth');
      let cuYd = 0;
      let areaSqFt = 0;
      let depthIn = 0;

      if (mode === 'direct_vol') {
        cuYd = unit === 'imperial' ? num(values.volumeInput, 5) : num(values.volumeInput, 3.82) / CUYD_TO_CUM;
        areaSqFt = cuYd * 81; // equivalent coverage at 4"
        depthIn = 4;
      } else {
        areaSqFt = unit === 'imperial' ? num(values.areaSqFt, 200) : num(values.areaSqFt, 18.6) / SQFT_TO_SQM;
        depthIn = unit === 'imperial' ? num(values.depth, 4) : num(values.depth, 10) / IN_TO_CM;
        cuYd = (areaSqFt * (depthIn / 12)) / 27;
      }

      const cuFt = cuYd * 27;
      const cuM = cuYd * CUYD_TO_CUM;
      const areaSqM = areaSqFt * SQFT_TO_SQM;
      const liters = cuM * 1000;
      const gallons = liters / GAL_TO_L;

      return {
        headlineValue: unit === 'imperial' ? fmt(cuYd, 2) : fmt(cuM, 2),
        headlineUnit: unit === 'imperial' ? 'cu yd' : 'm³',
        headlineLabel: mode === 'area_depth' ? 'Calculated Bulk Volume' : 'Equivalent Volume',
        metrics: [
          {
            label: 'Cubic Feet',
            value: fmt(cuFt, 1),
            sublabel: '27 ft³ = 1 yd³',
            primary: true,
          },
          {
            label: unit === 'imperial' ? 'Cubic Meters' : 'Cubic Yards',
            value: unit === 'imperial' ? `${fmt(cuM, 2)} m³` : `${fmt(cuYd, 2)} yd³`,
            sublabel: 'Cross-system value',
          },
          {
            label: 'Liters / Gallons',
            value: unit === 'imperial' ? `${fmt(gallons, 0)} gal` : `${fmt(liters, 0)} L`,
            sublabel: unit === 'imperial' ? `${fmt(liters, 0)} L` : `${fmt(gallons, 0)} gal`,
          },
          {
            label: 'Equiv. Gravel Weight',
            value: unit === 'imperial' ? `${fmt(cuYd * 1.4, 2)} tons` : `${fmt(cuM * 1.66, 2)} t`,
            sublabel: unit === 'imperial' ? '~2,800 lb/yd³ stone' : '~1,660 kg/m³ stone',
          },
        ],
        breakdown: [
          { item: 'Surface area equivalent', quantity: `${fmt(areaSqFt, 1)} sq ft (${fmt(areaSqM, 2)} m²)` },
          { item: 'Square yards', quantity: `${fmt(areaSqFt / 9, 2)} sq yd` },
          { item: 'Concrete wet weight (~4,050 lb/yd³)', quantity: `${fmt(cuYd * 2.025, 2)} US tons` },
          { item: 'Topsoil weight (~2,100 lb/yd³)', quantity: `${fmt(cuYd * 1.05, 2)} US tons` },
          { item: 'Cubic inches', quantity: `${fmt(cuFt * 1728, 0)} in³` },
        ],
        seoSnippet: `${fmt(cuYd, 2)} yd³ (${fmt(cuM, 2)} m³ · ${fmt(cuFt, 1)} ft³)`,
        diagramData: {
          mode: 'cube',
          cuYd,
          cuM,
          areaSqFt,
          depthIn,
          unit,
        },
      };
    },
    formulaTitle: 'Multi-Unit Volume & Area Conversion Factors',
    formulaEquations: [
      '1 Cubic Yard = 27 Cubic Feet = 0.7646 Cubic Meters = 201.97 US Gallons',
      '1 Cubic Meter = 1.308 Cubic Yards = 35.315 Cubic Feet = 1,000 Liters',
      'Cubic Yards from Area & Depth = (sq ft × depth in inches) ÷ 324',
    ],
    referenceText: [
      'Quick jobsite conversions prevent ordering mix-ups when plans list metric dimensions while local quarries sell in cubic yards or US tons. Use 324 as a fast mental-math divisor whenever calculating cubic yards from square feet and inches of depth (27 × 12 = 324).',
      'For example, 100 square feet at 4 inches deep equals (100 × 4) ÷ 324 = 1.23 cubic yards.',
    ],
    referenceTable: {
      title: '1 Cubic Yard Coverage by Depth',
      headers: ['Depth', 'Coverage (sq ft)', 'Coverage (m²)', 'Rule of Thumb'],
      rows: [
        ['1 in (2.5 cm)', '324 sq ft', '30.1 m²', 'Light dressing'],
        ['2 in (5 cm)', '162 sq ft', '15.1 m²', 'Mulch / sand bed'],
        ['3 in (7.6 cm)', '108 sq ft', '10.0 m²', 'Walkway gravel'],
        ['4 in (10 cm)', '81 sq ft', '7.5 m²', 'Standard concrete slab'],
        ['6 in (15 cm)', '54 sq ft', '5.0 m²', 'Driveway sub-base'],
      ],
    },
    faqs: [
      {
        question: 'How do you convert square feet to cubic yards?',
        answer:
          'Multiply square feet by depth in inches, then divide by 324 (or divide by 12 to get feet, multiply by area for cubic feet, and divide by 27).',
      },
      {
        question: 'How many cubic feet are in a cubic yard?',
        answer:
          'There are exactly 27 cubic feet (3 ft × 3 ft × 3 ft) in one cubic yard.',
      },
      {
        question: 'How many cubic yards are in 1 cubic meter?',
        answer:
          'One cubic meter equals approximately 1.308 cubic yards.',
      },
      {
        question: 'Why does weight vary so much between materials?',
        answer:
          'One cubic yard of hardwood mulch weighs ~700 lbs, topsoil weighs ~2,100 lbs, crushed gravel weighs ~2,800 lbs, and wet concrete weighs ~4,050 lbs.',
      },
    ],
    nextSteps: [
      {
        slug: 'concrete-slab',
        label: 'Concrete Slab Calculator',
        reason: 'Convert dimensions straight into concrete bag counts.',
      },
      {
        slug: 'gravel-mulch',
        label: 'Gravel & Mulch Calculator',
        reason: 'Calculate exact tonnage using bulk material densities.',
      },
    ],
  },
];
