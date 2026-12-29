import { getCalculator } from './calculators.ts';
import { EXTRA_PRESETS } from './morePresets.ts';
import type { CalculatorSlug, PresetDef } from './types.ts';
import { convertValuesObject, getFieldDefaults } from './units.ts';

const CORE_PRESETS: PresetDef[] = [
  // Concrete Slab (8 presets)
  {
    slug: 'concrete-slab',
    presetId: '10x10',
    label: '10×10 Concrete Slab',
    shortTitle: '10×10 Slab (4 in)',
    seoHeading: '10×10 Concrete Slab Calculator',
    description: 'Pre-filled estimate for a standard 10 ft × 10 ft × 4 in patio, shed base, or HVAC pad with 10% waste included.',
    imperialValues: { shape: 'slab', length: 10, width: 10, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10,
  },
  {
    slug: 'concrete-slab',
    presetId: '10x12',
    label: '10×12 Concrete Slab',
    shortTitle: '10×12 Slab (4 in)',
    seoHeading: '10×12 Concrete Slab Calculator',
    description: 'Exact cubic yards, 60lb/80lb bags, and 50kg metric bags for a 10×12 ft backyard patio or utility shed slab.',
    imperialValues: { shape: 'slab', length: 10, width: 12, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10,
  },
  {
    slug: 'concrete-slab',
    presetId: '12x12',
    label: '12×12 Concrete Slab',
    shortTitle: '12×12 Patio (4 in)',
    seoHeading: '12×12 Concrete Slab Calculator',
    description: 'Calculate ready-mix volume and bag counts for a square 12 ft × 12 ft × 4 in patio or pergola slab.',
    imperialValues: { shape: 'slab', length: 12, width: 12, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10,
  },
  {
    slug: 'concrete-slab',
    presetId: '12x16',
    label: '12×16 Concrete Slab',
    shortTitle: '12×16 Slab (4 in)',
    seoHeading: '12×16 Concrete Slab Calculator',
    description: 'Pre-calculated concrete takeoff for a 12×16 ft outdoor dining patio or workshop shed foundation.',
    imperialValues: { shape: 'slab', length: 12, width: 16, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10,
  },
  {
    slug: 'concrete-slab',
    presetId: '16x20',
    label: '16×20 Concrete Slab',
    shortTitle: '16×20 Slab (4 in)',
    seoHeading: '16×20 Concrete Slab Calculator',
    description: 'Concrete cubic yardage and cost estimate for a 16×20 ft detached studio or large patio.',
    imperialValues: { shape: 'slab', length: 16, width: 20, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10,
  },
  {
    slug: 'concrete-slab',
    presetId: '20x20',
    label: '20×20 Concrete Slab',
    shortTitle: '20×20 Slab (4 in)',
    seoHeading: '20×20 Concrete Slab Calculator',
    description: 'Material takeoff for a 20×20 ft two-car carport, patio, or light garage concrete slab at 4 in thickness.',
    imperialValues: { shape: 'slab', length: 20, width: 20, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10,
  },
  {
    slug: 'concrete-slab',
    presetId: '24x24-garage',
    label: '24×24 Garage Slab',
    shortTitle: '24×24 Garage (5 in)',
    seoHeading: '24×24 Garage Concrete Slab Calculator',
    description: 'Heavy-duty 24×24 ft residential garage slab poured 5 in thick for passenger vehicles and tool storage.',
    imperialValues: { shape: 'slab', length: 24, width: 24, thickness: 5, quantity: 1, pricePerUnit: 165 },
    wastePct: 10,
  },
  {
    slug: 'concrete-slab',
    presetId: '30x40-shop',
    label: '30×40 Shop Slab',
    shortTitle: '30×40 Shop (6 in)',
    seoHeading: '30×40 Pole Barn / Shop Concrete Calculator',
    description: 'Commercial-grade 30×40 ft × 6 in workshop concrete volume for vehicle lifts and heavy equipment.',
    imperialValues: { shape: 'slab', length: 30, width: 40, thickness: 6, quantity: 1, pricePerUnit: 165 },
    wastePct: 10,
  },

  // Rebar Grid (3 presets)
  {
    slug: 'rebar-grid',
    presetId: '10x10-12in',
    label: '10×10 Rebar Grid (12″)',
    shortTitle: '10×10 @ 12″ O.C.',
    seoHeading: '10×10 Rebar Grid Calculator (12″ Spacing)',
    description: 'Total #4 rebar linear footage, 20-ft bars, tie wires, and chairs for a 10×10 slab at 12 in on center.',
    imperialValues: { length: 10, width: 10, spacing: '12', barSize: '4', edgeClearance: 3 },
    wastePct: 10,
  },
  {
    slug: 'rebar-grid',
    presetId: '20x20-16in',
    label: '20×20 Rebar Grid (16″)',
    shortTitle: '20×20 @ 16″ O.C.',
    seoHeading: '20×20 Rebar Grid Calculator (16″ Spacing)',
    description: 'Reinforcement takeoff for a 20×20 residential slab using #4 rebar spaced 16 in on center.',
    imperialValues: { length: 20, width: 20, spacing: '16', barSize: '4', edgeClearance: 3 },
    wastePct: 10,
  },
  {
    slug: 'rebar-grid',
    presetId: '24x24-12in',
    label: '24×24 Garage Rebar',
    shortTitle: '24×24 @ 12″ O.C.',
    seoHeading: '24×24 Garage Rebar Grid Calculator',
    description: 'Steel reinforcement grid count for a 24×24 garage floor at 12 in centers with 3 in perimeter clearance.',
    imperialValues: { length: 24, width: 24, spacing: '12', barSize: '4', edgeClearance: 3 },
    wastePct: 10,
  },

  // Brick & Block (3 presets)
  {
    slug: 'brick-block',
    presetId: '10ft-wall',
    label: '10×6 Block Wall',
    shortTitle: '10×6 CMU Wall',
    seoHeading: '10×6 Cinder Block Wall Calculator',
    description: 'Exact 8×8×16 CMU blocks and 80lb mortar bags for a 10 ft long × 6 ft tall privacy or knee wall.',
    imperialValues: { unitType: 'cmu_8', wallLength: 10, wallHeight: 6, deductArea: 0, wythes: '1' },
    wastePct: 10,
  },
  {
    slug: 'brick-block',
    presetId: '20x6-block-wall',
    label: '20×6 Block Wall',
    shortTitle: '20×6 CMU Wall',
    seoHeading: '20×6 Cinder Block Wall Calculator',
    description: 'Calculate blocks, courses, and mortar bags for a 20 ft × 6 ft single-wythe CMU wall.',
    imperialValues: { unitType: 'cmu_8', wallLength: 20, wallHeight: 6, deductArea: 0, wythes: '1' },
    wastePct: 10,
  },
  {
    slug: 'brick-block',
    presetId: '50x6-brick-wall',
    label: '50×6 Brick Wall',
    shortTitle: '50×6 Brick Wall',
    seoHeading: '50×6 Standard Brick Wall Calculator',
    description: 'Standard US brick and mortar estimate for a 50 ft long × 6 ft high garden or perimeter wall.',
    imperialValues: { unitType: 'brick_std', wallLength: 50, wallHeight: 6, deductArea: 0, wythes: '1' },
    wastePct: 10,
  },

  // Gravel & Mulch (4 presets)
  {
    slug: 'gravel-mulch',
    presetId: 'driveway',
    label: '12×40 Gravel Driveway',
    shortTitle: 'Driveway (12×40)',
    seoHeading: 'Gravel Driveway Calculator (12×40 ft)',
    description: 'Crushed stone tonnage and cubic yards for a standard 40 ft single-lane driveway at 4 in compacted depth.',
    imperialValues: { material: 'crushed_stone', length: 40, width: 12, depth: 4, pricePerTon: 45 },
    wastePct: 10,
  },
  {
    slug: 'gravel-mulch',
    presetId: '12x24-patio',
    label: '12×24 Pea Gravel Patio',
    shortTitle: 'Patio (12×24)',
    seoHeading: '12×24 Pea Gravel Patio Calculator',
    description: 'Volume, tons, and 0.5 cu ft bag count for a 12×24 ft pea gravel seating area at 3 in depth.',
    imperialValues: { material: 'pea_gravel', length: 24, width: 12, depth: 3, pricePerTon: 50 },
    wastePct: 10,
  },
  {
    slug: 'gravel-mulch',
    presetId: 'garden-bed-100sqft',
    label: '10×10 Mulch Bed',
    shortTitle: 'Mulch Bed (100 ft²)',
    seoHeading: '100 Sq Ft Hardwood Mulch Calculator',
    description: 'Cubic yards and 2 cu ft mulch bags for covering a 100 sq ft planting bed at 3 in depth.',
    imperialValues: { material: 'hardwood_mulch', length: 10, width: 10, depth: 3, pricePerTon: 40 },
    wastePct: 10,
  },
  {
    slug: 'gravel-mulch',
    presetId: 'french-drain',
    label: '50 ft French Drain Stone',
    shortTitle: 'French Drain (50 ft)',
    seoHeading: '50 ft French Drain Gravel Calculator',
    description: 'River rock or washed stone volume for a 50 ft long × 1.5 ft wide × 18 in deep drainage trench.',
    imperialValues: { material: 'river_rock', length: 50, width: 1.5, depth: 18, pricePerTon: 55 },
    wastePct: 10,
  },

  // Topsoil & Sod (3 presets)
  {
    slug: 'topsoil-sod',
    presetId: '500sqft-lawn',
    label: '500 Sq Ft Lawn',
    shortTitle: '500 ft² Lawn',
    seoHeading: '500 Sq Ft Topsoil & Sod Calculator',
    description: 'Soil cubic yards and exact sod rolls needed to renovate a 25×20 ft (500 sq ft) lawn.',
    imperialValues: { mode: 'both', length: 25, width: 20, soilDepth: 4, rollSize: '10' },
    wastePct: 10,
  },
  {
    slug: 'topsoil-sod',
    presetId: '1000sqft-yard',
    label: '1,000 Sq Ft Yard',
    shortTitle: '1,000 ft² Yard',
    seoHeading: '1,000 Sq Ft Topsoil & Sod Calculator',
    description: 'Bulk topsoil volume, 40lb bags, and sod pallets for a 40×25 ft backyard turf installation.',
    imperialValues: { mode: 'both', length: 40, width: 25, soilDepth: 4, rollSize: '10' },
    wastePct: 10,
  },
  {
    slug: 'topsoil-sod',
    presetId: '2000sqft-lawn',
    label: '2,000 Sq Ft Lawn',
    shortTitle: '2,000 ft² Lawn',
    seoHeading: '2,000 Sq Ft Sod Pallet & Soil Calculator',
    description: 'Sod pallet count and 4 in topsoil delivery estimate for a 50×40 ft lawn project.',
    imperialValues: { mode: 'both', length: 50, width: 40, soilDepth: 4, rollSize: '10' },
    wastePct: 10,
  },

  // Asphalt (3 presets)
  {
    slug: 'asphalt',
    presetId: 'single-driveway',
    label: '12×30 Single Driveway',
    shortTitle: 'Single (12×30)',
    seoHeading: 'Single Car Asphalt Driveway Calculator',
    description: 'Hot-mix asphalt tonnage for a 12×30 ft driveway paved at 3 in compacted depth.',
    imperialValues: { length: 30, width: 12, depth: 3, pricePerTon: 125 },
    wastePct: 10,
  },
  {
    slug: 'asphalt',
    presetId: 'double-driveway',
    label: '20×40 Double Driveway',
    shortTitle: 'Double (20×40)',
    seoHeading: 'Double Asphalt Driveway Tonnage Calculator',
    description: 'Estimate compacted asphalt tons and 6 in stone sub-base for a 20×40 ft two-car driveway.',
    imperialValues: { length: 40, width: 20, depth: 3, pricePerTon: 125 },
    wastePct: 10,
  },
  {
    slug: 'asphalt',
    presetId: '40x12-driveway',
    label: '12×40 Driveway',
    shortTitle: '12×40 Driveway',
    seoHeading: '12×40 Asphalt Driveway Calculator',
    description: 'Quick tonnage and cost estimate for paving a 480 sq ft driveway at 3 in thickness.',
    imperialValues: { length: 40, width: 12, depth: 3, pricePerTon: 125 },
    wastePct: 10,
  },

  // Stair Stringer (4 presets)
  {
    slug: 'stair-stringer',
    presetId: '8-foot-ceiling',
    label: '8-Foot Ceiling Stairs',
    shortTitle: '8 ft Rise (96 in)',
    seoHeading: '8-Foot Ceiling Stair Stringer Calculator',
    description: 'Riser height, tread count, total run, and stringer board length for a 96 in total vertical rise.',
    imperialValues: { totalRise: 96, targetRiser: 7.5, treadDepth: 10.5, stairWidth: 36 },
  },
  {
    slug: 'stair-stringer',
    presetId: '9-foot-ceiling',
    label: '9-Foot Ceiling Stairs',
    shortTitle: '9 ft Rise (108 in)',
    seoHeading: '9-Foot Ceiling Stair Stringer Calculator',
    description: 'Code-checked stair layout for a standard 108 in floor-to-floor rise between residential levels.',
    imperialValues: { totalRise: 108, targetRiser: 7.5, treadDepth: 10.5, stairWidth: 36 },
  },
  {
    slug: 'stair-stringer',
    presetId: '10-foot-ceiling',
    label: '10-Foot Ceiling Stairs',
    shortTitle: '10 ft Rise (120 in)',
    seoHeading: '10-Foot Ceiling Stair Stringer Calculator',
    description: 'Exact risers, total horizontal run, and 2×12 stringer cut length for a 10 ft (120 in) rise.',
    imperialValues: { totalRise: 120, targetRiser: 7.5, treadDepth: 10.5, stairWidth: 36 },
  },
  {
    slug: 'stair-stringer',
    presetId: 'deck-4ft-rise',
    label: '4-Foot Deck Stairs',
    shortTitle: '4 ft Deck (48 in)',
    seoHeading: '4-Foot Deck Stair Stringer Calculator',
    description: 'Exterior deck step layout for a 48 in rise from ground patio up to deck framing.',
    imperialValues: { totalRise: 48, targetRiser: 7.0, treadDepth: 10.5, stairWidth: 36 },
  },

  // Roof Pitch (4 presets)
  {
    slug: 'roof-pitch',
    presetId: '6-12-gable',
    label: '6/12 Gable Roof (24×36)',
    shortTitle: '6/12 Gable',
    seoHeading: '6/12 Roof Pitch & Shingle Calculator',
    description: 'Rafter length, surface area, and shingle bundle count for a 24×36 ft home with a 6/12 pitch.',
    imperialValues: { buildingWidth: 24, ridgeLength: 36, pitch: '6', overhang: 12, rafterSpacing: '24' },
    wastePct: 10,
  },
  {
    slug: 'roof-pitch',
    presetId: '8-12-garage',
    label: '8/12 Garage Roof (24×24)',
    shortTitle: '8/12 Garage',
    seoHeading: '8/12 Garage Roof Rafter & Shingle Calculator',
    description: 'Framing rafters and roofing squares for a steep 8/12 gable roof on a 24×24 detached garage.',
    imperialValues: { buildingWidth: 24, ridgeLength: 24, pitch: '8', overhang: 12, rafterSpacing: '24' },
    wastePct: 10,
  },
  {
    slug: 'roof-pitch',
    presetId: '4-12-shed',
    label: '4/12 Shed Roof (12×16)',
    shortTitle: '4/12 Shed',
    seoHeading: '4/12 Shed Roof Pitch & Shingle Calculator',
    description: 'Material takeoff for a low-slope 4/12 gable shed roof spanning 12 ft wide × 16 ft long.',
    imperialValues: { buildingWidth: 12, ridgeLength: 16, pitch: '4', overhang: 6, rafterSpacing: '24' },
    wastePct: 10,
  },
  {
    slug: 'roof-pitch',
    presetId: '12-12-steep',
    label: '12/12 Steep Roof (28×40)',
    shortTitle: '12/12 (45°)',
    seoHeading: '12/12 Steep Roof Rafter & Area Calculator',
    description: 'Exact 45-degree rafter lengths and shingle bundle takeoff for a 28×40 ft steep gable structure.',
    imperialValues: { buildingWidth: 28, ridgeLength: 40, pitch: '12', overhang: 12, rafterSpacing: '16' },
    wastePct: 15,
  },

  // Deck Boards (4 presets)
  {
    slug: 'deck-boards',
    presetId: '10x12',
    label: '10×12 Deck Boards',
    shortTitle: '10×12 Deck',
    seoHeading: '10×12 Deck Board & Joist Calculator',
    description: '5/4×6 decking board count, joists, and screw quantities for a compact 10×12 backyard deck.',
    imperialValues: { length: 12, width: 10, boardWidth: '5.5', gap: '0.125', joistSpacing: '16' },
    wastePct: 10,
  },
  {
    slug: 'deck-boards',
    presetId: '12x16',
    label: '12×16 Deck Boards',
    shortTitle: '12×16 Deck',
    seoHeading: '12×16 Deck Board & Joist Calculator',
    description: 'Complete surface board, framing joist, and fastener takeoff for a popular 12×16 ft deck.',
    imperialValues: { length: 16, width: 12, boardWidth: '5.5', gap: '0.125', joistSpacing: '16' },
    wastePct: 10,
  },
  {
    slug: 'deck-boards',
    presetId: '16x20',
    label: '16×20 Deck Boards',
    shortTitle: '16×20 Deck',
    seoHeading: '16×20 Deck Board & Joist Calculator',
    description: 'Estimate lumber and screws for a spacious 320 sq ft outdoor entertaining deck.',
    imperialValues: { length: 20, width: 16, boardWidth: '5.5', gap: '0.125', joistSpacing: '16' },
    wastePct: 10,
  },
  {
    slug: 'deck-boards',
    presetId: '12x24',
    label: '12×24 Deck Boards',
    shortTitle: '12×24 Deck',
    seoHeading: '12×24 Deck Material & Joist Calculator',
    description: 'Linear footage and fastener estimate for a wide 12×24 ft wrap-around patio deck.',
    imperialValues: { length: 24, width: 12, boardWidth: '5.5', gap: '0.125', joistSpacing: '16' },
    wastePct: 10,
  },

  // Fence Post (3 presets)
  {
    slug: 'fence-post',
    presetId: '100ft-privacy',
    label: '100 ft Privacy Fence',
    shortTitle: '100 ft Privacy',
    seoHeading: '100 ft Wood Privacy Fence Calculator',
    description: 'Posts, 3-rail bays, 5.5″ pickets, and post-hole concrete bags for 100 linear ft of 6 ft fence.',
    imperialValues: { fenceLength: 100, postSpacing: '8', railsPerBay: '3', picketWidth: 5.5, picketGap: 0, bagsPerHole: '2' },
    wastePct: 5,
  },
  {
    slug: 'fence-post',
    presetId: '150ft-cedar',
    label: '150 ft Cedar Fence',
    shortTitle: '150 ft Cedar',
    seoHeading: '150 ft Cedar Privacy Fence Calculator',
    description: 'Material count for 150 ft of backyard cedar privacy fencing at 8 ft post spacing.',
    imperialValues: { fenceLength: 150, postSpacing: '8', railsPerBay: '3', picketWidth: 5.5, picketGap: 0, bagsPerHole: '2' },
    wastePct: 5,
  },
  {
    slug: 'fence-post',
    presetId: '200ft-perimeter',
    label: '200 ft Perimeter Fence',
    shortTitle: '200 ft Perimeter',
    seoHeading: '200 ft Perimeter Fence Material Calculator',
    description: 'Full takeoff of posts, rails, pickets, and concrete bags for enclosing a 200 ft yard perimeter.',
    imperialValues: { fenceLength: 200, postSpacing: '8', railsPerBay: '3', picketWidth: 5.5, picketGap: 0, bagsPerHole: '2' },
    wastePct: 5,
  },

  // Board Feet (3 presets)
  {
    slug: 'board-feet',
    presetId: '2x6x12-lumber',
    label: '2×6×12 Lumber',
    shortTitle: '2×6×12 (10 pcs)',
    seoHeading: '2×6×12 Board Feet Calculator',
    description: 'Calculate board feet and cost for a bundle of ten 2×6×12 framing or decking boards.',
    imperialValues: { thickness: 2, width: 6, length: 12, quantity: 10, pricePerUnit: 1.5 },
    wastePct: 10,
  },
  {
    slug: 'board-feet',
    presetId: '2x4x8-studs',
    label: '2×4×8 Framing Studs',
    shortTitle: '2×4×8 (50 pcs)',
    seoHeading: '2×4×8 Stud Board Feet Calculator',
    description: 'Board foot volume and cubic meter equivalent for fifty standard 8 ft 2×4 framing studs.',
    imperialValues: { thickness: 2, width: 4, length: 8, quantity: 50, pricePerUnit: 0.9 },
    wastePct: 10,
  },
  {
    slug: 'board-feet',
    presetId: '1x6x10-cedar',
    label: '1×6×10 Hardwood / Cedar',
    shortTitle: '1×6×10 (20 pcs)',
    seoHeading: '1×6×10 Board Feet Calculator',
    description: 'Hardwood and cedar trim lumber volume for twenty 1×6×10 boards with cost breakdown.',
    imperialValues: { thickness: 1, width: 6, length: 10, quantity: 20, pricePerUnit: 4.5 },
    wastePct: 10,
  },

  // Drywall (3 presets)
  {
    slug: 'drywall',
    presetId: '10x12-bedroom',
    label: '10×12 Bedroom Drywall',
    shortTitle: '10×12 Bedroom',
    seoHeading: '10×12 Bedroom Drywall Sheet Calculator',
    description: '4×8 drywall sheets, joint compound, tape, and screws for a 10×12 room with 8 ft ceilings.',
    imperialValues: { roomLength: 12, roomWidth: 10, wallHeight: 8, includeCeiling: true, doors: 1, windows: 2, sheetSize: '32' },
    wastePct: 10,
  },
  {
    slug: 'drywall',
    presetId: '12x14-room',
    label: '12×14 Living / Bedroom',
    shortTitle: '12×14 Room',
    seoHeading: '12×14 Room Drywall Estimator',
    description: 'Complete sheetrock and finishing supply list for a 12×14 room with walls and ceiling.',
    imperialValues: { roomLength: 14, roomWidth: 12, wallHeight: 8, includeCeiling: true, doors: 1, windows: 2, sheetSize: '32' },
    wastePct: 10,
  },
  {
    slug: 'drywall',
    presetId: '20x20-garage',
    label: '20×20 Garage Drywall',
    shortTitle: '20×20 Garage',
    seoHeading: '20×20 Garage Drywall Calculator (4×12 Sheets)',
    description: 'Fire-rated garage drywall takeoff using 4×12 sheets over 9 ft walls and ceiling.',
    imperialValues: { roomLength: 20, roomWidth: 20, wallHeight: 9, includeCeiling: true, doors: 2, windows: 1, sheetSize: '48' },
    wastePct: 10,
  },

  // Tile & Grout (3 presets)
  {
    slug: 'tile-grout',
    presetId: '5x8-bathroom',
    label: '5×8 Bathroom Tile',
    shortTitle: '5×8 Bath',
    seoHeading: '5×8 Bathroom Floor Tile Calculator',
    description: 'Tile cartons, grout weight, and thinset bags for a standard 40 sq ft bathroom remodel.',
    imperialValues: { length: 8, width: 5, tileSize: '12x24', sqFtPerBox: 15, groutJoint: '0.125' },
    wastePct: 15,
  },
  {
    slug: 'tile-grout',
    presetId: '10x12-kitchen',
    label: '10×12 Kitchen Tile',
    shortTitle: '10×12 Kitchen',
    seoHeading: '10×12 Kitchen Tile & Grout Calculator',
    description: 'Large-format 18×18 tile boxes and thinset mortar count for a 120 sq ft kitchen floor.',
    imperialValues: { length: 12, width: 10, tileSize: '18x18', sqFtPerBox: 15, groutJoint: '0.125' },
    wastePct: 10,
  },
  {
    slug: 'tile-grout',
    presetId: '12x12-100sqft',
    label: '100 Sq Ft (12×12 Tile)',
    shortTitle: '100 ft² Grid',
    seoHeading: '100 Sq Ft 12×12 Tile & Grout Calculator',
    description: 'Quick 10×10 ft tile takeoff showing exact carton count and 10 lb grout bag requirement.',
    imperialValues: { length: 10, width: 10, tileSize: '12x12', sqFtPerBox: 15, groutJoint: '0.125' },
    wastePct: 10,
  },

  // Paint Coverage (3 presets)
  {
    slug: 'paint-coverage',
    presetId: '10x12-bedroom',
    label: '10×12 Bedroom Paint',
    shortTitle: '10×12 Bedroom',
    seoHeading: '10×12 Bedroom Paint Calculator',
    description: 'Gallons and liters of finish paint and primer for two coats inside a standard 10×12 bedroom.',
    imperialValues: { mode: 'room', length: 12, width: 10, height: 8, coats: '2', texture: '350', includePrimer: true, doors: 1, windows: 2 },
  },
  {
    slug: 'paint-coverage',
    presetId: '14x18-living-room',
    label: '14×18 Living Room Paint',
    shortTitle: '14×18 Living',
    seoHeading: '14×18 Living Room Paint & Primer Calculator',
    description: 'Estimate 2-coat wall paint and primer gallons for a spacious 14×18 ft living room.',
    imperialValues: { mode: 'room', length: 18, width: 14, height: 9, coats: '2', texture: '350', includePrimer: true, doors: 2, windows: 3 },
  },
  {
    slug: 'paint-coverage',
    presetId: 'exterior-1500sqft',
    label: '1,500 Sq Ft Exterior Paint',
    shortTitle: '1,500 ft² Exterior',
    seoHeading: '1,500 Sq Ft Exterior Paint Calculator',
    description: 'Calculate siding paint and masonry/stucco primer needed for a 1,500 sq ft home exterior.',
    imperialValues: { mode: 'area', directArea: 1500, coats: '2', texture: '275', includePrimer: true },
  },

  // Cubic Yards (2 presets) -> Total 51 presets!
  {
    slug: 'cubic-yards',
    presetId: '100-sqft-4in',
    label: '100 Sq Ft @ 4″ Deep',
    shortTitle: '100 ft² × 4 in',
    seoHeading: '100 Sq Ft at 4 Inches to Cubic Yards Converter',
    description: 'Convert a 100 sq ft area at 4 in thickness directly into cubic yards, cubic meters, and cubic feet.',
    imperialValues: { mode: 'area_depth', areaSqFt: 100, depth: 4, volumeInput: 1.23 },
  },
  {
    slug: 'cubic-yards',
    presetId: '500-sqft-2in',
    label: '500 Sq Ft @ 2″ Deep',
    shortTitle: '500 ft² × 2 in',
    seoHeading: '500 Sq Ft at 2 Inches to Cubic Yards Converter',
    description: 'Convert 500 sq ft of mulch, sand, or stone at 2 in depth into exact yards, meters, and liters.',
    imperialValues: { mode: 'area_depth', areaSqFt: 500, depth: 2, volumeInput: 3.09 },
  },
];

export const ALL_PRESETS: PresetDef[] = [...CORE_PRESETS, ...EXTRA_PRESETS];

export function getPreset(slug: string, presetId: string): PresetDef | undefined {
  return ALL_PRESETS.find((p) => p.slug === slug && p.presetId === presetId);
}

export function getPresetsForCalculator(slug: CalculatorSlug): PresetDef[] {
  return ALL_PRESETS.filter((p) => p.slug === slug);
}

export function getSiblingPresets(slug: CalculatorSlug, excludePresetId: string, limit = 4): PresetDef[] {
  const sameCalc = ALL_PRESETS.filter((p) => p.slug === slug && p.presetId !== excludePresetId);
  if (sameCalc.length >= limit) return sameCalc.slice(0, limit);
  const others = ALL_PRESETS.filter((p) => p.slug !== slug && p.presetId !== excludePresetId);
  return [...sameCalc, ...others].slice(0, limit);
}

export function computePresetSeoTitle(preset: PresetDef): string {
  const calc = getCalculator(preset.slug);
  if (!calc) return preset.label;
  const unit = preset.defaultUnit ?? 'imperial';
  const baseImperial = { ...getFieldDefaults(calc.fields), ...preset.imperialValues };
  const values =
    unit === 'metric'
      ? convertValuesObject(baseImperial, calc.fields, 'imperial', 'metric')
      : baseImperial;
  const result = calc.calculate(values, unit, preset.wastePct ?? calc.defaultWaste);
  const year = new Date().getFullYear();

  const shortLabel = preset.label.replace(/ Metric /g, ' ').trim();
  const fullSnippet = unit === 'metric' ? `${result.headlineValue} ${result.headlineUnit}` : result.seoSnippet;
  const compactSnippet = `${result.headlineValue} ${result.headlineUnit}`;

  const withBrandAndFull = `${shortLabel}: ${fullSnippet} (${year}) | QuantifyBuilt`;
  if (withBrandAndFull.length <= 60) return withBrandAndFull;

  const withYearAndFull = `${shortLabel}: ${fullSnippet} (${year})`;
  if (withYearAndFull.length <= 60) return withYearAndFull;

  const withBrandAndCompact = `${shortLabel}: ${compactSnippet} (${year}) | QuantifyBuilt`;
  if (withBrandAndCompact.length <= 60) return withBrandAndCompact;

  const withYearAndCompact = `${shortLabel}: ${compactSnippet} (${year})`;
  if (withYearAndCompact.length <= 60) return withYearAndCompact;

  const minimal = `${preset.shortTitle}: ${compactSnippet} (${year})`;
  return minimal.length <= 60 ? minimal : minimal.slice(0, 60).trim();
}
