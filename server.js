// server.ts
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// src/lib/units.ts
var FT_TO_M = 0.3048;
var IN_TO_CM = 2.54;
var IN_TO_MM = 25.4;
var SQFT_TO_SQM = 0.09290304;
var CUFT_TO_CUM = 0.0283168466;
var CUYD_TO_CUM = 0.764554858;
var GAL_TO_L = 3.78541178;
var US_TON_TO_METRIC_TONNE = 0.90718474;
var BF_TO_CUM = 2359737e-9;
function fmt(val, decimals = 2) {
  if (!Number.isFinite(val)) return "0";
  return val.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}
function fmtInt(val) {
  if (!Number.isFinite(val)) return "0";
  return Math.ceil(val).toLocaleString("en-US");
}
function num(value, fallback = 0) {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? ""));
  return Number.isFinite(n) ? n : fallback;
}
function str(value, fallback = "") {
  return value === void 0 || value === null ? fallback : String(value);
}
function convertDimensionValue(value, dimensionType, from, to) {
  if (from === to || !dimensionType || dimensionType === "none") return value;
  if (from === "imperial" && to === "metric") {
    switch (dimensionType) {
      case "ft_m":
        return roundTo(value * FT_TO_M, 2);
      case "in_cm":
        return roundTo(value * IN_TO_CM, 1);
      case "in_mm":
        return roundTo(value * IN_TO_MM, 0);
      case "sqft_sqm":
        return roundTo(value * SQFT_TO_SQM, 2);
      case "cuyd_cum":
        return roundTo(value * CUYD_TO_CUM, 2);
      case "price_bf_cum":
        return roundTo(value / BF_TO_CUM, 0);
      case "price_cuyd_cum":
        return roundTo(value / CUYD_TO_CUM, 0);
      case "price_ton_tonne":
        return roundTo(value / US_TON_TO_METRIC_TONNE, 0);
      default:
        return value;
    }
  } else {
    switch (dimensionType) {
      case "ft_m":
        return roundTo(value / FT_TO_M, 2);
      case "in_cm":
        return roundTo(value / IN_TO_CM, 1);
      case "in_mm":
        return roundTo(value / IN_TO_MM, 2);
      case "sqft_sqm":
        return roundTo(value / SQFT_TO_SQM, 1);
      case "cuyd_cum":
        return roundTo(value / CUYD_TO_CUM, 2);
      case "price_bf_cum":
        return roundTo(value * BF_TO_CUM, 2);
      case "price_cuyd_cum":
        return roundTo(value * CUYD_TO_CUM, 0);
      case "price_ton_tonne":
        return roundTo(value * US_TON_TO_METRIC_TONNE, 0);
      default:
        return value;
    }
  }
}
function roundTo(n, decimals) {
  const f = Math.pow(10, decimals);
  return Math.round(n * f) / f;
}
function getFieldDefaults(fields) {
  const out = {};
  for (const f of fields) {
    out[f.id] = f.defaultValue;
  }
  return out;
}
function convertValuesObject(values, fields, from, to) {
  if (from === to) return { ...values };
  const next = { ...values };
  for (const field of fields) {
    if (field.type === "number" && field.dimensionType && field.dimensionType !== "none") {
      next[field.id] = convertDimensionValue(num(values[field.id], Number(field.defaultValue)), field.dimensionType, from, to);
    }
  }
  return next;
}

// src/lib/calcs/concrete.ts
var CONCRETE_CALCULATORS = [
  {
    slug: "concrete-slab",
    hub: "concrete-masonry",
    name: "Concrete Slab, Footing & Column Calculator",
    shortName: "Concrete Slab",
    tagline: "Calculate cubic yards, cubic meters, and exact 60lb, 80lb, and 50kg bag counts.",
    description: "Estimate concrete volume and bag quantities for slabs, patios, garage floors, strip footings, and round pier columns with customizable waste allowance.",
    metaTitleBase: "Concrete Slab Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "shape",
        labelImperial: "Pour Type",
        type: "select",
        defaultValue: "slab",
        dimensionType: "none",
        options: [
          { value: "slab", labelImperial: "Slab / Patio / Garage" },
          { value: "footing", labelImperial: "Strip Footing / Wall" },
          { value: "column", labelImperial: "Round Column / Sonotube" }
        ]
      },
      {
        id: "length",
        labelImperial: "Length",
        labelMetric: "Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 12,
        dimensionType: "ft_m",
        min: 0.5,
        step: 0.5,
        showWhen: (v) => v.shape !== "column"
      },
      {
        id: "width",
        labelImperial: "Width",
        labelMetric: "Width",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 10,
        dimensionType: "ft_m",
        min: 0.5,
        step: 0.5,
        showWhen: (v) => v.shape !== "column"
      },
      {
        id: "thickness",
        labelImperial: "Thickness / Depth",
        labelMetric: "Thickness / Depth",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 4,
        dimensionType: "in_cm",
        min: 1,
        step: 0.5,
        showWhen: (v) => v.shape !== "column"
      },
      {
        id: "diameter",
        labelImperial: "Column Diameter",
        labelMetric: "Column Diameter",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 12,
        dimensionType: "in_cm",
        min: 4,
        step: 1,
        showWhen: (v) => v.shape === "column"
      },
      {
        id: "height",
        labelImperial: "Column Height / Depth",
        labelMetric: "Column Height / Depth",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 4,
        dimensionType: "ft_m",
        min: 0.5,
        step: 0.5,
        showWhen: (v) => v.shape === "column"
      },
      {
        id: "quantity",
        labelImperial: "Quantity",
        type: "number",
        defaultValue: 1,
        dimensionType: "none",
        min: 1,
        step: 1
      },
      {
        id: "pricePerUnit",
        labelImperial: "Ready-Mix Price",
        labelMetric: "Ready-Mix Price",
        unitImperial: "$/yd\xB3",
        unitMetric: "$/m\xB3",
        type: "number",
        defaultValue: 165,
        dimensionType: "price_cuyd_cum",
        min: 0,
        step: 5
      }
    ],
    calculate: (values, unit, wastePct) => {
      const shape = str(values.shape, "slab");
      const qty = Math.max(1, num(values.quantity, 1));
      const price = Math.max(0, num(values.pricePerUnit, 165));
      const wasteMult = 1 + wastePct / 100;
      let rawCuFt = 0;
      let lengthFt = 0;
      let widthFt = 0;
      let thickIn = 0;
      let diameterIn = 0;
      let heightFt = 0;
      if (shape === "column") {
        diameterIn = unit === "imperial" ? num(values.diameter, 12) : num(values.diameter, 30) / IN_TO_CM;
        heightFt = unit === "imperial" ? num(values.height, 4) : num(values.height, 1.2) / FT_TO_M;
        const radiusFt = diameterIn / 24;
        rawCuFt = Math.PI * radiusFt * radiusFt * heightFt * qty;
      } else {
        lengthFt = unit === "imperial" ? num(values.length, 12) : num(values.length, 3.66) / FT_TO_M;
        widthFt = unit === "imperial" ? num(values.width, 10) : num(values.width, 3.05) / FT_TO_M;
        thickIn = unit === "imperial" ? num(values.thickness, 4) : num(values.thickness, 10) / IN_TO_CM;
        rawCuFt = lengthFt * widthFt * (thickIn / 12) * qty;
      }
      const totalCuFt = rawCuFt * wasteMult;
      const totalCuYd = totalCuFt / 27;
      const totalCuM = totalCuYd * CUYD_TO_CUM;
      const bags60 = Math.ceil(totalCuFt / 0.45);
      const bags80 = Math.ceil(totalCuFt / 0.6);
      const bags50kg = Math.ceil(totalCuM / 0.024);
      const estWeightLbs = totalCuYd * 4050;
      const estWeightKg = totalCuM * 2400;
      const estCost = unit === "imperial" ? totalCuYd * price : totalCuM * price;
      const headlineValue = unit === "imperial" ? fmt(totalCuYd, 2) : fmt(totalCuM, 2);
      const headlineUnit = unit === "imperial" ? "cu yd" : "m\xB3";
      const areaSqFt = shape === "column" ? Math.PI * Math.pow(diameterIn / 24, 2) * qty : lengthFt * widthFt * qty;
      const areaSqM = areaSqFt * 0.092903;
      return {
        headlineValue,
        headlineUnit,
        headlineLabel: `Total Concrete Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: "80 lb Bags",
            value: fmtInt(bags80),
            sublabel: "0.60 ft\xB3 yield/bag",
            primary: unit === "imperial"
          },
          {
            label: "60 lb Bags",
            value: fmtInt(bags60),
            sublabel: "0.45 ft\xB3 yield/bag"
          },
          {
            label: "50 kg Bags",
            value: fmtInt(bags50kg),
            sublabel: "0.024 m\xB3 yield/bag",
            primary: unit === "metric"
          },
          {
            label: "Est. Material Cost",
            value: `$${fmt(estCost, 0)}`,
            sublabel: unit === "imperial" ? `${fmt(totalCuFt, 1)} ft\xB3` : `${fmt(totalCuM / CUFT_TO_CUM, 1)} ft\xB3`
          }
        ],
        breakdown: [
          {
            item: "Net volume (before waste)",
            quantity: unit === "imperial" ? `${fmt(rawCuFt / 27, 2)} yd\xB3 (${fmt(rawCuFt, 1)} ft\xB3)` : `${fmt(rawCuFt * CUFT_TO_CUM, 2)} m\xB3`
          },
          {
            item: `Waste allowance (${wastePct}%)`,
            quantity: unit === "imperial" ? `${fmt((totalCuFt - rawCuFt) / 27, 2)} yd\xB3` : `${fmt((totalCuFt - rawCuFt) * CUFT_TO_CUM, 2)} m\xB3`
          },
          {
            item: "Surface / footprint area",
            quantity: unit === "imperial" ? `${fmt(areaSqFt, 1)} sq ft` : `${fmt(areaSqM, 2)} m\xB2`
          },
          {
            item: "Approximate wet weight",
            quantity: unit === "imperial" ? `${fmt(estWeightLbs, 0)} lbs` : `${fmt(estWeightKg, 0)} kg`
          },
          {
            item: "Delivery method note",
            quantity: totalCuYd >= 1.5 ? "Consider ready-mix truck" : "Bagged mix practical"
          }
        ],
        seoSnippet: `${fmt(totalCuYd, 2)} yd\xB3 (${fmtInt(bags80)} 80lb bags)`,
        codeAlert: shape === "slab" && thickIn < 3.5 ? {
          status: "warning",
          text: "Residential slabs are typically 4 in (10 cm) minimum; driveways require 4\u20136 in (10\u201315 cm) over compacted gravel."
        } : {
          status: "ok",
          text: totalCuYd >= 1 ? "Order ready-mix in 0.25 yd\xB3 increments; verify subgrade compaction and vapor barrier before placing." : "Under 1 yd\xB3: pre-bagged concrete mix is typically more economical than a short-load delivery fee."
        },
        diagramData: {
          shape,
          length: num(values.length, unit === "imperial" ? 12 : 3.66),
          width: num(values.width, unit === "imperial" ? 10 : 3.05),
          thickness: num(values.thickness, unit === "imperial" ? 4 : 10),
          diameter: num(values.diameter, unit === "imperial" ? 12 : 30),
          height: num(values.height, unit === "imperial" ? 4 : 1.2),
          qty,
          unit,
          totalLabel: `${headlineValue} ${headlineUnit}`
        }
      };
    },
    formulaTitle: "Concrete Volume & Bag Yield Formulas",
    formulaEquations: [
      "Slab / Footing Volume (ft\xB3) = Length (ft) \xD7 Width (ft) \xD7 (Thickness (in) \xF7 12) \xD7 Quantity",
      "Round Column Volume (ft\xB3) = \u03C0 \xD7 (Diameter (in) \xF7 24)\xB2 \xD7 Height (ft) \xD7 Quantity",
      "Cubic Yards = Total ft\xB3 \xF7 27  |  Cubic Meters = Length (m) \xD7 Width (m) \xD7 Thickness (m)",
      "Order Total = Net Volume \xD7 (1 + Waste % \xF7 100)"
    ],
    referenceText: [
      "Accurate concrete estimating prevents expensive short-load delays and cold joints during a pour. Always measure subgrade depth across multiple points\u2014low spots in gravel bases routinely consume 8% to 12% more concrete than flat drawings suggest.",
      "Pre-bagged mixes are rated by cured wet yield rather than dry weight. Standard 80 lb concrete bags yield approximately 0.60 cubic feet, meaning 45 bags produce one full cubic yard. Metric 50 kg dry concrete bags typically yield about 0.024 cubic meters (roughly 42 bags per cubic meter). For pours exceeding 1.5 cubic yards (1.1 m\xB3), ready-mix trucks usually cost less per yard and save hours of manual mixing.",
      "For driveways, garage slabs, and heavy equipment pads, pair your concrete slab takeoff with compacted crushed stone sub-base (4\u20136 inches) and properly chaired #4 rebar or welded wire mesh positioned in the upper-middle third of the slab thickness."
    ],
    referenceTable: {
      title: "Standard Concrete Bag Yields & Slab Thickness Guide",
      headers: ["Product / Application", "Typical Yield or Depth", "Units per yd\xB3 / m\xB3", "Recommended Use"],
      rows: [
        ["40 lb Bag (18 kg)", "0.30 ft\xB3 (0.0085 m\xB3)", "90 bags / yd\xB3", "Post patching & small repairs"],
        ["60 lb Bag (27 kg)", "0.45 ft\xB3 (0.0127 m\xB3)", "60 bags / yd\xB3", "Footings, steps & easier lifting"],
        ["80 lb Bag (36 kg)", "0.60 ft\xB3 (0.0170 m\xB3)", "45 bags / yd\xB3", "Slabs, curbs & fence posts"],
        ["50 kg Bag (Metric)", "0.024 m\xB3 (0.85 ft\xB3)", "42 bags / m\xB3", "Global residential & site mix"],
        ["Patio / Walkway", "4 in (10 cm)", "81 sq ft / yd\xB3", "Foot traffic & outdoor seating"],
        ["Garage / Driveway", "5\u20136 in (12.5\u201315 cm)", "54\u201365 sq ft / yd\xB3", "Passenger & light truck loads"]
      ]
    },
    faqs: [
      {
        question: "How many 80lb bags of concrete are in a cubic yard?",
        answer: "One cubic yard equals 27 cubic feet. Because each standard 80lb bag yields approximately 0.60 cubic feet of mixed concrete, you need exactly 45 bags per cubic yard before adding waste allowance."
      },
      {
        question: "How much extra concrete should I order for waste?",
        answer: "Add 5% to 10% for well-formed rectangular slabs over compacted gravel, and 10% to 15% for footings dug directly into soil, uneven subgrades, or pours with thickened edges."
      },
      {
        question: "When is ready-mix cheaper than buying bags?",
        answer: "Once a pour reaches about 1.25 to 1.5 cubic yards (around 60\u201370 bags of 80lb mix), ready-mix delivery is usually comparable in cost and eliminates the labor of hauling and mixing over two tons of dry concrete."
      },
      {
        question: "How thick should a concrete shed or garage slab be?",
        answer: "Light garden sheds typically perform well on a 4-inch (10 cm) slab. Garages, workshops, and residential driveways should be poured at 4 to 6 inches (10\u201315 cm) with rebar reinforcement and control joints spaced every 8 to 12 feet."
      }
    ],
    nextSteps: [
      {
        slug: "gravel-mulch",
        label: "Gravel Sub-Base Calculator",
        reason: "Calculate crushed stone base depth under your slab."
      },
      {
        slug: "rebar-grid",
        label: "Rebar Grid Calculator",
        reason: "Size steel bars, spacing, and tie wire for reinforcement."
      },
      {
        slug: "cubic-yards",
        label: "Unit & Volume Converter",
        reason: "Double-check cubic yards, cubic feet, and square meters."
      }
    ]
  },
  {
    slug: "rebar-grid",
    hub: "concrete-masonry",
    name: "Rebar Grid & Spacing Calculator",
    shortName: "Rebar Grid",
    tagline: "Compute linear feet, 20-ft bars, tie wire intersections, and support chairs.",
    description: "Plan concrete slab reinforcement grids with customizable bar spacing, perimeter clearance, lap splices, and rebar bar size weights.",
    metaTitleBase: "Rebar Grid Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "length",
        labelImperial: "Slab Length",
        labelMetric: "Slab Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 20,
        dimensionType: "ft_m",
        min: 1,
        step: 0.5
      },
      {
        id: "width",
        labelImperial: "Slab Width",
        labelMetric: "Slab Width",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 20,
        dimensionType: "ft_m",
        min: 1,
        step: 0.5
      },
      {
        id: "spacing",
        labelImperial: "Grid Spacing (O.C.)",
        labelMetric: "Grid Spacing (O.C.)",
        type: "select",
        defaultValue: "12",
        dimensionType: "none",
        options: [
          { value: "12", labelImperial: "12 in (High Strength)", labelMetric: "300 mm (High Strength)" },
          { value: "16", labelImperial: "16 in (Standard)", labelMetric: "400 mm (Standard)" },
          { value: "18", labelImperial: "18 in (Light Duty)", labelMetric: "450 mm (Light Duty)" },
          { value: "24", labelImperial: "24 in (Patio / Shed)", labelMetric: "600 mm (Patio / Shed)" }
        ]
      },
      {
        id: "barSize",
        labelImperial: "Rebar Size",
        type: "select",
        defaultValue: "4",
        dimensionType: "none",
        options: [
          { value: "3", labelImperial: "#3 (3/8 in \xB7 0.376 lb/ft)", labelMetric: "10 mm (0.56 kg/m)" },
          { value: "4", labelImperial: "#4 (1/2 in \xB7 0.668 lb/ft)", labelMetric: "12 mm (0.99 kg/m)" },
          { value: "5", labelImperial: "#5 (5/8 in \xB7 1.043 lb/ft)", labelMetric: "16 mm (1.55 kg/m)" }
        ]
      },
      {
        id: "edgeClearance",
        labelImperial: "Edge Clearance",
        labelMetric: "Edge Clearance",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 3,
        dimensionType: "in_cm",
        min: 1,
        max: 6,
        step: 0.5
      }
    ],
    calculate: (values, unit, wastePct) => {
      const lengthFt = unit === "imperial" ? num(values.length, 20) : num(values.length, 6.1) / FT_TO_M;
      const widthFt = unit === "imperial" ? num(values.width, 20) : num(values.width, 6.1) / FT_TO_M;
      const spacingIn = num(values.spacing, 12);
      const barSize = str(values.barSize, "4");
      const clearanceIn = unit === "imperial" ? num(values.edgeClearance, 3) : num(values.edgeClearance, 7.5) / IN_TO_CM;
      const spacingFt = spacingIn / 12;
      const effLenFt = Math.max(0.5, lengthFt - 2 * clearanceIn / 12);
      const effWidFt = Math.max(0.5, widthFt - 2 * clearanceIn / 12);
      const barsAlongLength = Math.floor(effWidFt / spacingFt) + 1;
      const barsAlongWidth = Math.floor(effLenFt / spacingFt) + 1;
      const rawLinearFt = barsAlongLength * effLenFt + barsAlongWidth * effWidFt;
      const totalLinearFt = rawLinearFt * (1 + wastePct / 100);
      const totalLinearM = totalLinearFt * FT_TO_M;
      const stockLenFt = unit === "imperial" ? 20 : 12 / FT_TO_M;
      const stockBars = unit === "imperial" ? Math.ceil(totalLinearFt / 20) : Math.ceil(totalLinearM / 6);
      const intersections = barsAlongLength * barsAlongWidth;
      const tieWires = intersections;
      const chairs = Math.ceil(lengthFt * widthFt / 9);
      const weightPerFt = barSize === "3" ? 0.376 : barSize === "5" ? 1.043 : 0.668;
      const totalWeightLbs = totalLinearFt * weightPerFt;
      const totalWeightKg = totalWeightLbs * 0.453592;
      return {
        headlineValue: unit === "imperial" ? fmt(totalLinearFt, 0) : fmt(totalLinearM, 1),
        headlineUnit: unit === "imperial" ? "linear ft" : "linear m",
        headlineLabel: `Total Rebar Length (+${wastePct}% lap/waste)`,
        metrics: [
          {
            label: unit === "imperial" ? "20 ft Stock Bars" : "6 m Stock Bars",
            value: fmtInt(stockBars),
            sublabel: unit === "imperial" ? "Standard US mill length" : "Standard metric length",
            primary: true
          },
          {
            label: "Tie Wire Count",
            value: fmtInt(tieWires),
            sublabel: "At grid intersections"
          },
          {
            label: "Rebar Chairs",
            value: fmtInt(chairs),
            sublabel: "~1 per 9 sq ft (0.8 m\xB2)"
          },
          {
            label: "Est. Steel Weight",
            value: unit === "imperial" ? `${fmt(totalWeightLbs, 0)} lb` : `${fmt(totalWeightKg, 0)} kg`,
            sublabel: unit === "imperial" ? `#${barSize} deformed bar` : `${barSize === "3" ? "10" : barSize === "5" ? "16" : "12"}mm bar`
          }
        ],
        breakdown: [
          {
            item: "Longitudinal runs (along length)",
            quantity: unit === "imperial" ? `${barsAlongLength} runs \xD7 ${fmt(effLenFt, 1)} ft` : `${barsAlongLength} runs \xD7 ${fmt(effLenFt * FT_TO_M, 2)} m`
          },
          {
            item: "Transverse runs (along width)",
            quantity: unit === "imperial" ? `${barsAlongWidth} runs \xD7 ${fmt(effWidFt, 1)} ft` : `${barsAlongWidth} runs \xD7 ${fmt(effWidFt * FT_TO_M, 2)} m`
          },
          { item: "Grid intersections", quantity: `${intersections} crossings` },
          { item: "Recommended splice overlap", quantity: barSize === "3" ? "15 in (38 cm)" : barSize === "5" ? "25 in (64 cm)" : "20 in (51 cm)" },
          { item: "Reference stock used", quantity: unit === "imperial" ? `20 ft (${stockLenFt.toFixed(0)} ft)` : "6 m stock bar" }
        ],
        seoSnippet: `${fmt(totalLinearFt, 0)} linear ft (${fmtInt(stockBars)} 20ft bars)`,
        codeAlert: {
          status: "ok",
          text: `Maintain ${fmt(clearanceIn, 1)} in (${fmt(clearanceIn * IN_TO_CM, 1)} cm) cover from concrete edges to prevent moisture corrosion and spalling.`
        },
        diagramData: {
          length: num(values.length, unit === "imperial" ? 20 : 6.1),
          width: num(values.width, unit === "imperial" ? 20 : 6.1),
          barsX: Math.min(barsAlongWidth, 24),
          barsY: Math.min(barsAlongLength, 24),
          actualBarsX: barsAlongWidth,
          actualBarsY: barsAlongLength,
          spacingIn,
          unit,
          barSize
        }
      };
    },
    formulaTitle: "Rebar Grid & Lap Allowance Formulas",
    formulaEquations: [
      "Effective Span = Slab Dimension \u2212 (2 \xD7 Edge Clearance)",
      "Bars Running Lengthwise = floor(Effective Width \xF7 Spacing) + 1",
      "Bars Running Widthwise = floor(Effective Length \xF7 Spacing) + 1",
      "Total Linear Length = (Longitudinal \xD7 Eff. Length + Transverse \xD7 Eff. Width) \xD7 (1 + Waste %)"
    ],
    referenceText: [
      "Reinforcing steel gives concrete tensile strength to resist cracking from ground settling, freeze-thaw heave, and vehicle loads. Proper edge clearance (typically 2 to 3 inches from slab perimeters) keeps steel fully encased in alkaline concrete so rust cannot split the surface.",
      "When joining bars that exceed stock lengths (20 ft in North America, 6 m or 12 m internationally), overlap bars by 40 bar diameters: roughly 15 inches for #3 rebar, 20 inches for #4 rebar, and 25 inches for #5 rebar. Always elevate the grid on chairs or dobies so steel sits near the center of a 4-inch slab rather than flat on the gravel."
    ],
    referenceTable: {
      title: "Standard Rebar Sizes, Weights & Lap Lengths",
      headers: ["Bar Size", "Diameter", "Unit Weight", "40d Lap Splice"],
      rows: [
        ["#3 (10M)", "0.375 in (9.5 mm)", "0.376 lb/ft (0.56 kg/m)", "15 in (38 cm)"],
        ["#4 (13M)", "0.500 in (12.7 mm)", "0.668 lb/ft (0.99 kg/m)", "20 in (51 cm)"],
        ["#5 (16M)", "0.625 in (15.9 mm)", "1.043 lb/ft (1.55 kg/m)", "25 in (64 cm)"],
        ["#6 (19M)", "0.750 in (19.1 mm)", "1.502 lb/ft (2.24 kg/m)", "30 in (76 cm)"]
      ]
    },
    faqs: [
      {
        question: "Should rebar be spaced 12, 16, or 18 inches apart?",
        answer: "Use 12-inch (300 mm) spacing for heavy driveways, shop slabs, and structural pads. Use 16- to 18-inch (400\u2013450 mm) centers for standard residential garages, and 24-inch spacing only for light-duty walkways or garden patios."
      },
      {
        question: "What size rebar is best for a garage floor?",
        answer: "#4 rebar (1/2 inch or 12 mm) spaced at 16 to 18 inches on center is the most common specification for residential 4- to 5-inch garage slabs."
      },
      {
        question: "How many tie wires do I need?",
        answer: "Plan for at least one wire tie at every bar intersection inside the grid and two ties at each lap splice. A 10% waste margin covers dropped ties and double-tied corners."
      },
      {
        question: "Why do I need rebar chairs instead of lifting steel as I pour?",
        answer: "Pulling rebar up with a hook during placement leaves uneven steel heights\u2014often sinking back onto the gravel within minutes. Chairs lock the mat at a consistent elevation before concrete arrives."
      }
    ],
    nextSteps: [
      {
        slug: "concrete-slab",
        label: "Concrete Slab Calculator",
        reason: "Calculate cubic yards and bags for the same pour."
      },
      {
        slug: "gravel-mulch",
        label: "Gravel Sub-Base Calculator",
        reason: "Size the compacted aggregate bed beneath your vapor barrier."
      }
    ]
  },
  {
    slug: "brick-block",
    hub: "concrete-masonry",
    name: "Brick, Cinder Block (CMU) & Mortar Calculator",
    shortName: "Brick & Block",
    tagline: "Estimate masonry units, mortar bags, and sand for walls with opening deductions.",
    description: "Compute standard bricks, modular bricks, or 8\xD78\xD716 cinder blocks (CMU) needed for walls, deducting doors and windows automatically.",
    metaTitleBase: "Brick & Block Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "unitType",
        labelImperial: "Masonry Unit",
        type: "select",
        defaultValue: "cmu_8",
        dimensionType: "none",
        options: [
          { value: "cmu_8", labelImperial: "Standard CMU Block (8\xD78\xD716 in)", labelMetric: "Hollow Block (200\xD7200\xD7400 mm)" },
          { value: "cmu_6", labelImperial: "6-in CMU Block (6\xD78\xD716 in)", labelMetric: "Partition Block (150\xD7200\xD7400 mm)" },
          { value: "brick_std", labelImperial: "Standard US Brick (3\u215D\xD72\xBC\xD78 in)", labelMetric: "Standard Brick (190\xD790\xD790 mm)" },
          { value: "brick_mod", labelImperial: "Modular Brick (7\u215D\xD72\xBC\xD73\u215D in)", labelMetric: "Modular Brick (194\xD757\xD792 mm)" }
        ]
      },
      {
        id: "wallLength",
        labelImperial: "Wall Length",
        labelMetric: "Wall Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 20,
        dimensionType: "ft_m",
        min: 1,
        step: 0.5
      },
      {
        id: "wallHeight",
        labelImperial: "Wall Height",
        labelMetric: "Wall Height",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 6,
        dimensionType: "ft_m",
        min: 1,
        step: 0.5
      },
      {
        id: "deductArea",
        labelImperial: "Doors / Windows Area",
        labelMetric: "Doors / Windows Area",
        unitImperial: "sq ft",
        unitMetric: "m\xB2",
        type: "number",
        defaultValue: 0,
        dimensionType: "sqft_sqm",
        min: 0,
        step: 1
      },
      {
        id: "wythes",
        labelImperial: "Wall Thickness (Wythes)",
        type: "select",
        defaultValue: "1",
        dimensionType: "none",
        options: [
          { value: "1", labelImperial: "Single Wythe (1 layer)" },
          { value: "2", labelImperial: "Double Wythe (2 layers)" }
        ]
      }
    ],
    calculate: (values, unit, wastePct) => {
      const unitType = str(values.unitType, "cmu_8");
      const lenFt = unit === "imperial" ? num(values.wallLength, 20) : num(values.wallLength, 6.1) / FT_TO_M;
      const hgtFt = unit === "imperial" ? num(values.wallHeight, 6) : num(values.wallHeight, 1.83) / FT_TO_M;
      const deductSqFt = unit === "imperial" ? num(values.deductArea, 0) : num(values.deductArea, 0) / 0.092903;
      const wythes = Math.max(1, num(values.wythes, 1));
      const grossSqFt = lenFt * hgtFt;
      const netSqFt = Math.max(0.5, grossSqFt - deductSqFt);
      const isCMU = unitType.startsWith("cmu");
      const unitsPerSqFt = isCMU ? 1.125 : unitType === "brick_mod" ? 6.75 : 6.55;
      const rawUnits = netSqFt * unitsPerSqFt * wythes;
      const totalUnits = Math.ceil(rawUnits * (1 + wastePct / 100));
      const unitsPer80Bag = isCMU ? 12 : 35;
      const mortarBags80 = Math.ceil(totalUnits / unitsPer80Bag);
      const mortarBags50kg = Math.ceil(mortarBags80 * 0.72);
      const sandCuFt = mortarBags80 * 1.1;
      const courses = isCMU ? Math.round(hgtFt * 12 / 8) : Math.round(hgtFt * 12 / 2.625);
      return {
        headlineValue: fmtInt(totalUnits),
        headlineUnit: isCMU ? "blocks" : "bricks",
        headlineLabel: `Total Units Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: "80 lb Mortar Bags",
            value: fmtInt(mortarBags80),
            sublabel: `~${unitsPer80Bag} units per bag`,
            primary: unit === "imperial"
          },
          {
            label: "50 kg Mortar Bags",
            value: fmtInt(mortarBags50kg),
            sublabel: "Metric premix equiv.",
            primary: unit === "metric"
          },
          {
            label: "Net Wall Area",
            value: unit === "imperial" ? `${fmt(netSqFt, 0)} ft\xB2` : `${fmt(netSqFt * 0.092903, 1)} m\xB2`,
            sublabel: `${wythes} wythe${wythes > 1 ? "s" : ""}`
          },
          {
            label: "Vertical Courses",
            value: fmtInt(courses),
            sublabel: isCMU ? "8 in course height" : "2\u215D in course height"
          }
        ],
        breakdown: [
          { item: "Gross wall area", quantity: unit === "imperial" ? `${fmt(grossSqFt, 1)} sq ft` : `${fmt(grossSqFt * 0.092903, 2)} m\xB2` },
          { item: "Opening deductions", quantity: unit === "imperial" ? `${fmt(deductSqFt, 1)} sq ft` : `${fmt(deductSqFt * 0.092903, 2)} m\xB2` },
          { item: "Coverage factor (with 3/8\u2033 joint)", quantity: `${unitsPerSqFt} units / sq ft` },
          { item: "Masonry sand (if blending site mortar)", quantity: unit === "imperial" ? `${fmt(sandCuFt / 27, 2)} yd\xB3` : `${fmt(sandCuFt * CUFT_TO_CUM, 2)} m\xB3` }
        ],
        seoSnippet: `${fmtInt(totalUnits)} ${isCMU ? "CMU blocks" : "bricks"} & ${fmtInt(mortarBags80)} mortar bags`,
        diagramData: {
          isCMU,
          wallLength: num(values.wallLength, unit === "imperial" ? 20 : 6.1),
          wallHeight: num(values.wallHeight, unit === "imperial" ? 6 : 1.83),
          courses: Math.min(courses, 14),
          actualCourses: courses,
          cols: isCMU ? Math.min(Math.max(4, Math.round(lenFt * 12 / 16)), 14) : Math.min(Math.max(6, Math.round(lenFt * 12 / 8)), 18),
          unit
        }
      };
    },
    formulaTitle: "Masonry Course & Mortar Formulas",
    formulaEquations: [
      "Net Wall Area = (Wall Length \xD7 Wall Height) \u2212 Opening Deductions",
      "Blocks / Bricks = Net Wall Area (sq ft) \xD7 Units per sq ft \xD7 Wythes \xD7 (1 + Waste %)",
      "Standard 8\xD78\xD716 CMU: 1.125 blocks/sq ft  |  Standard Brick: 6.55\u20136.75 bricks/sq ft",
      "80 lb Mortar Bags = Total Units \xF7 12 (CMU)  or  Total Units \xF7 35 (Brick)"
    ],
    referenceText: [
      "Nominal masonry dimensions include a standard 3/8-inch (10 mm) mortar joint. An 8\xD78\xD716 inch concrete masonry unit (CMU) actually measures 7\u215D \xD7 7\u215D \xD7 15\u215D inches so that each laid block occupies an exact 8 \xD7 16 inch grid module.",
      "Order 5% waste on straight, uninterrupted runs and 10% to 15% on walls with corners, piers, window returns, or angled cuts. Keep dry mortar bags elevated on pallets under plastic sheeting so moisture does not trigger premature clumping."
    ],
    referenceTable: {
      title: "Standard Masonry Coverage Reference (3/8\u2033 Mortar Joint)",
      headers: ["Unit Type", "Nominal Size", "Units per sq ft", "Units per m\xB2"],
      rows: [
        ["Standard CMU Block", "8 \xD7 8 \xD7 16 in", "1.125", "12.1"],
        ["Narrow CMU Block", "6 \xD7 8 \xD7 16 in", "1.125", "12.1"],
        ["Standard US Brick", "4 \xD7 2\u2154 \xD7 8 in", "6.55", "70.5"],
        ["Modular Brick", "4 \xD7 2\u2154 \xD7 8 in", "6.75", "72.6"]
      ]
    },
    faqs: [
      {
        question: "How many 8\xD78\xD716 cinder blocks do I need per square foot?",
        answer: "You need 1.125 standard CMU blocks per square foot (or 112.5 blocks per 100 square feet), which assumes a standard 3/8-inch horizontal and vertical mortar joint."
      },
      {
        question: "How many bricks does one 80 lb bag of mortar lay?",
        answer: "One 80 lb bag of Type N or Type S premixed mortar typically lays about 30 to 38 standard bricks or 12 to 13 standard 8\xD78\xD716 concrete blocks."
      },
      {
        question: "What mortar type should I use for exterior walls?",
        answer: "Use Type S mortar for load-bearing walls, below-grade CMU foundations, and high-wind exterior masonry. Use Type N mortar for general above-grade brick veneer and non-structural garden walls."
      },
      {
        question: "Do I need to account for half blocks and corners?",
        answer: "Yes. Running-bond block walls need half-blocks (8\xD78\xD78) at alternating courses around doors, windows, and wall ends. Adding a 10% waste factor covers cuts and specialty corner pieces."
      }
    ],
    nextSteps: [
      {
        slug: "concrete-slab",
        label: "Strip Footing Calculator",
        reason: "Size the concrete footing underneath your masonry wall."
      },
      {
        slug: "rebar-grid",
        label: "Rebar Reinforcement",
        reason: "Plan horizontal & vertical reinforcement steel."
      }
    ]
  }
];

// src/lib/calcs/framing.ts
var FRAMING_CALCULATORS = [
  {
    slug: "stair-stringer",
    hub: "framing-roofing",
    name: "Stair Stringer & Step Calculator",
    shortName: "Stair Stringer",
    tagline: "Compute exact step count, riser height, total run, and stringer board length.",
    description: "Layout code-compliant interior or deck stairs with instant IRC riser checks, tread counts, diagonal stringer length, and live side-profile blueprint.",
    metaTitleBase: "Stair Stringer Calculator",
    supportsWaste: false,
    defaultWaste: 0,
    fields: [
      {
        id: "totalRise",
        labelImperial: "Total Rise (Floor to Floor)",
        labelMetric: "Total Rise (Floor to Floor)",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 108,
        dimensionType: "in_cm",
        min: 14,
        max: 240,
        step: 1
      },
      {
        id: "targetRiser",
        labelImperial: "Target Riser Height",
        labelMetric: "Target Riser Height",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 7.5,
        dimensionType: "in_cm",
        min: 5,
        max: 8.5,
        step: 0.25
      },
      {
        id: "treadDepth",
        labelImperial: "Tread Depth (Going)",
        labelMetric: "Tread Depth (Going)",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 10.5,
        dimensionType: "in_cm",
        min: 8,
        max: 14,
        step: 0.25
      },
      {
        id: "stairWidth",
        labelImperial: "Stair Width",
        labelMetric: "Stair Width",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 36,
        dimensionType: "in_cm",
        min: 24,
        max: 72,
        step: 2
      }
    ],
    calculate: (values, unit) => {
      const riseIn = unit === "imperial" ? num(values.totalRise, 108) : num(values.totalRise, 274) / IN_TO_CM;
      const targetRiserIn = unit === "imperial" ? num(values.targetRiser, 7.5) : num(values.targetRiser, 19) / IN_TO_CM;
      const treadIn = unit === "imperial" ? num(values.treadDepth, 10.5) : num(values.treadDepth, 26.7) / IN_TO_CM;
      const widthIn = unit === "imperial" ? num(values.stairWidth, 36) : num(values.stairWidth, 91.4) / IN_TO_CM;
      const risers = Math.max(2, Math.round(riseIn / Math.max(4, targetRiserIn)));
      const actualRiserIn = riseIn / risers;
      const treads = risers - 1;
      const totalRunIn = treads * treadIn;
      const stringerDiagIn = Math.sqrt(Math.pow(riseIn, 2) + Math.pow(totalRunIn, 2));
      const stringerLenFt = stringerDiagIn / 12;
      const stringerAngleDeg = Math.atan2(actualRiserIn, treadIn) * 180 / Math.PI;
      const stringerQty = widthIn <= 36 ? 3 : widthIn <= 48 ? 4 : Math.ceil(widthIn / 16) + 1;
      const stockLenFt = stringerLenFt <= 8 ? 8 : stringerLenFt <= 10 ? 10 : stringerLenFt <= 12 ? 12 : stringerLenFt <= 14 ? 14 : stringerLenFt <= 16 ? 16 : 20;
      const comfortSum = 2 * actualRiserIn + treadIn;
      const riserOk = actualRiserIn <= 7.75 && actualRiserIn >= 4;
      const treadOk = treadIn >= 10;
      return {
        headlineValue: `${risers}`,
        headlineUnit: "risers",
        headlineLabel: `Exact Step Count (${treads} treads)`,
        metrics: [
          {
            label: "Riser Height",
            value: unit === "imperial" ? `${fmt(actualRiserIn, 2)} in` : `${fmt(actualRiserIn * IN_TO_CM, 1)} cm`,
            sublabel: unit === "imperial" ? "Max IRC 7.75 in" : "Max IRC 19.7 cm",
            primary: true
          },
          {
            label: "Total Run",
            value: unit === "imperial" ? `${fmt(totalRunIn / 12, 2)} ft` : `${fmt(totalRunIn * IN_TO_CM / 100, 2)} m`,
            sublabel: unit === "imperial" ? `${fmt(totalRunIn, 1)} in horizontal` : `${fmt(totalRunIn * IN_TO_CM, 0)} cm horizontal`
          },
          {
            label: "Stringer Length",
            value: unit === "imperial" ? `${fmt(stringerLenFt, 2)} ft` : `${fmt(stringerLenFt * FT_TO_M, 2)} m`,
            sublabel: `Buy ${stockLenFt} ft 2\xD712 stock`
          },
          {
            label: "Stair Angle",
            value: `${fmt(stringerAngleDeg, 1)}\xB0`,
            sublabel: `${stringerQty} stringers rec.`
          }
        ],
        breakdown: [
          { item: "Total rise", quantity: unit === "imperial" ? `${fmt(riseIn, 2)} in (${fmt(riseIn / 12, 2)} ft)` : `${fmt(riseIn * IN_TO_CM, 1)} cm` },
          { item: "Tread depth per step", quantity: unit === "imperial" ? `${fmt(treadIn, 2)} in` : `${fmt(treadIn * IN_TO_CM, 1)} cm` },
          {
            item: "Blondel comfort rule (2R + T)",
            quantity: unit === "imperial" ? `${fmt(comfortSum, 1)} in (ideal 24\u201325.5\u2033)` : `${fmt(comfortSum * IN_TO_CM, 1)} cm (ideal 61\u201365 cm)`
          },
          {
            item: "Recommended lumber stock",
            quantity: unit === "imperial" ? `${stringerQty}\xD7 2\xD712 @ ${stockLenFt} ft` : `${stringerQty}\xD7 50\xD7300 mm @ ${fmt(stockLenFt * FT_TO_M, 1)} m`
          }
        ],
        seoSnippet: `${risers} risers at ${fmt(actualRiserIn, 2)}" \xB7 ${fmt(stringerLenFt, 1)}ft stringer`,
        codeAlert: !riserOk || !treadOk ? {
          status: "warning",
          text: `IRC guideline check: ${!riserOk ? "Riser exceeds 7.75 in max. " : ""}${!treadOk ? "Tread depth is below 10 in min." : ""} Adjust target riser or tread depth.`
        } : {
          status: "ok",
          text: `Matches IRC residential guideline (riser \u2264 7.75 in, tread \u2265 10 in, slope ${fmt(stringerAngleDeg, 1)}\xB0). Verify local building code.`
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
          unit
        }
      };
    },
    formulaTitle: "Stair Geometry & IRC Code Formulas",
    formulaEquations: [
      "Number of Risers = round(Total Rise \xF7 Target Riser Height)",
      "Exact Riser Height = Total Rise \xF7 Number of Risers",
      "Total Run = (Number of Risers \u2212 1) \xD7 Tread Depth",
      "Stringer Diagonal Length = \u221A(Total Rise\xB2 + Total Run\xB2)"
    ],
    referenceText: [
      "Every safe staircase starts with an exact vertical measurement from finished lower floor to finished upper floor (including subfloor and finished flooring thickness). Dividing this total rise evenly ensures no step differs by more than 3/8 inch\u2014the primary cause of stair trips.",
      "Standard 2\xD712 framing lumber is used for notched stringers because at least 3.5 inches of solid wood must remain behind the inner notch throat after cutting risers and treads. On decks wider than 36 inches, install stringers at 12 to 16 inches on center for rigid composite or wood decking support."
    ],
    referenceTable: {
      title: "Common Residential Stair Dimensions (IRC)",
      headers: ["Total Rise", "Risers", "Exact Riser Height", "Total Run (@ 10.5\u2033 tread)"],
      rows: [
        ["48 in (4 ft Deck)", "7", "6.86 in (17.4 cm)", "63 in (5 ft 3 in)"],
        ["96 in (8 ft Ceiling)", "13", "7.38 in (18.8 cm)", "126 in (10 ft 6 in)"],
        ["108 in (9 ft Ceiling)", "15", "7.20 in (18.3 cm)", "147 in (12 ft 3 in)"],
        ["120 in (10 ft Ceiling)", "16", "7.50 in (19.1 cm)", "157.5 in (13 ft 1.5 in)"]
      ]
    },
    faqs: [
      {
        question: "What is the standard stair riser height by code?",
        answer: "Under the International Residential Code (IRC), the maximum stair riser height is 7.75 inches (197 mm) and the minimum tread depth is 10 inches (254 mm) without nosing."
      },
      {
        question: "Why does a staircase have one fewer tread than risers?",
        answer: "The upper landing or finished second floor acts as the top tread surface, so a 14-riser staircase mounted flush below the upper floor uses 13 cut treads."
      },
      {
        question: "How many stringers do I need for a 36-inch stair?",
        answer: "Use at least 3 stringers (two outer, one center) for 36-inch wide pressure-treated stairs. For composite decking or stairs 48 inches wide, space stringers every 12 inches."
      },
      {
        question: "What size board should I buy to cut stair stringers?",
        answer: "Always use straight, knot-free 2\xD712 lumber so at least 3.5 inches of uncut structural throat remains beneath each step cutout."
      }
    ],
    nextSteps: [
      {
        slug: "deck-boards",
        label: "Deck Board Calculator",
        reason: "Size decking lumber & joists for the connected deck."
      },
      {
        slug: "board-feet",
        label: "Lumber Volume Calculator",
        reason: "Estimate board feet & pricing for custom treads and risers."
      }
    ]
  },
  {
    slug: "roof-pitch",
    hub: "framing-roofing",
    name: "Roof Pitch, Rafter & Shingle Calculator",
    shortName: "Roof Pitch",
    tagline: "Calculate rafter length, slope angle, total roof area, squares, and shingle bundles.",
    description: "Convert building span and pitch (4/12 to 12/12) into exact rafter lengths, gable roof surface area, roofing squares, shingle bundles, and underlayment rolls.",
    metaTitleBase: "Roof Pitch & Shingle Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "buildingWidth",
        labelImperial: "Building Span (Width)",
        labelMetric: "Building Span (Width)",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 24,
        dimensionType: "ft_m",
        min: 4,
        step: 1
      },
      {
        id: "ridgeLength",
        labelImperial: "Roof / Ridge Length",
        labelMetric: "Roof / Ridge Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 36,
        dimensionType: "ft_m",
        min: 4,
        step: 1
      },
      {
        id: "pitch",
        labelImperial: "Roof Pitch (Rise / 12)",
        type: "select",
        defaultValue: "6",
        dimensionType: "none",
        options: [
          { value: "3", labelImperial: "3 / 12 (Low slope \xB7 14.0\xB0)" },
          { value: "4", labelImperial: "4 / 12 (Standard \xB7 18.4\xB0)" },
          { value: "5", labelImperial: "5 / 12 (Moderate \xB7 22.6\xB0)" },
          { value: "6", labelImperial: "6 / 12 (Common \xB7 26.6\xB0)" },
          { value: "8", labelImperial: "8 / 12 (Steep \xB7 33.7\xB0)" },
          { value: "10", labelImperial: "10 / 12 (Very steep \xB7 39.8\xB0)" },
          { value: "12", labelImperial: "12 / 12 (45\xB0 pitch)" }
        ]
      },
      {
        id: "overhang",
        labelImperial: "Eave Overhang (each side)",
        labelMetric: "Eave Overhang (each side)",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 12,
        dimensionType: "in_cm",
        min: 0,
        max: 48,
        step: 2
      },
      {
        id: "rafterSpacing",
        labelImperial: "Rafter Spacing (O.C.)",
        type: "select",
        defaultValue: "24",
        dimensionType: "none",
        options: [
          { value: "16", labelImperial: "16 in O.C.", labelMetric: "400 mm O.C." },
          { value: "24", labelImperial: "24 in O.C.", labelMetric: "600 mm O.C." }
        ]
      }
    ],
    calculate: (values, unit, wastePct) => {
      const spanFt = unit === "imperial" ? num(values.buildingWidth, 24) : num(values.buildingWidth, 7.3) / FT_TO_M;
      const ridgeFt = unit === "imperial" ? num(values.ridgeLength, 36) : num(values.ridgeLength, 11) / FT_TO_M;
      const pitchRise = num(values.pitch, 6);
      const overhangFt = (unit === "imperial" ? num(values.overhang, 12) : num(values.overhang, 30) / IN_TO_CM) / 12;
      const rafterSpacingIn = num(values.rafterSpacing, 24);
      const halfRunFt = spanFt / 2;
      const slopeFactor = Math.sqrt(1 + Math.pow(pitchRise / 12, 2));
      const angleDeg = Math.atan2(pitchRise, 12) * 180 / Math.PI;
      const ridgeRiseFt = halfRunFt * (pitchRise / 12);
      const rafterRunTotalFt = halfRunFt + overhangFt;
      const rafterLenFt = rafterRunTotalFt * slopeFactor;
      const gableSidesAreaSqFt = 2 * rafterLenFt * ridgeFt;
      const totalRoofAreaSqFt = gableSidesAreaSqFt * (1 + wastePct / 100);
      const totalRoofAreaSqM = totalRoofAreaSqFt * 0.092903;
      const roofingSquares = totalRoofAreaSqFt / 100;
      const shingleBundles = Math.ceil(roofingSquares * 3);
      const underlayRolls = Math.ceil(totalRoofAreaSqFt / 1e3);
      const raftersPerSide = Math.ceil(ridgeFt * 12 / rafterSpacingIn) + 1;
      const totalRafters = raftersPerSide * 2;
      const stockRafterFt = rafterLenFt <= 10 ? 10 : rafterLenFt <= 12 ? 12 : rafterLenFt <= 14 ? 14 : rafterLenFt <= 16 ? 16 : rafterLenFt <= 20 ? 20 : 24;
      return {
        headlineValue: unit === "imperial" ? fmt(rafterLenFt, 2) : fmt(rafterLenFt * FT_TO_M, 2),
        headlineUnit: unit === "imperial" ? "ft rafter" : "m rafter",
        headlineLabel: `Rafter Length (incl. overhang, ${pitchRise}/12 pitch)`,
        metrics: [
          {
            label: "Roof Area",
            value: unit === "imperial" ? `${fmt(totalRoofAreaSqFt, 0)} ft\xB2` : `${fmt(totalRoofAreaSqM, 1)} m\xB2`,
            sublabel: `${fmt(roofingSquares, 1)} squares (+${wastePct}%)`,
            primary: true
          },
          {
            label: "Shingle Bundles",
            value: fmtInt(shingleBundles),
            sublabel: "3 bundles / square"
          },
          {
            label: "Total Rafters",
            value: fmtInt(totalRafters),
            sublabel: `${stockRafterFt} ft stock (${rafterSpacingIn}\u2033 O.C.)`
          },
          {
            label: "Slope Angle",
            value: `${fmt(angleDeg, 1)}\xB0`,
            sublabel: `Factor ${fmt(slopeFactor, 3)}\xD7`
          }
        ],
        breakdown: [
          { item: "Rise to ridge peak", quantity: unit === "imperial" ? `${fmt(ridgeRiseFt, 2)} ft` : `${fmt(ridgeRiseFt * FT_TO_M, 2)} m` },
          { item: "Horizontal run (incl. overhang)", quantity: unit === "imperial" ? `${fmt(rafterRunTotalFt, 2)} ft` : `${fmt(rafterRunTotalFt * FT_TO_M, 2)} m` },
          { item: "Synthetic underlayment rolls", quantity: `${fmtInt(underlayRolls)} rolls (1,000 ft\xB2/roll)` },
          { item: "Drip edge perimeter (approx.)", quantity: unit === "imperial" ? `${fmt(ridgeFt * 2 + rafterLenFt * 4, 0)} lin ft` : `${fmt((ridgeFt * 2 + rafterLenFt * 4) * FT_TO_M, 1)} lin m` }
        ],
        seoSnippet: `${fmt(rafterLenFt, 1)}ft rafter \xB7 ${fmtInt(shingleBundles)} shingle bundles`,
        diagramData: {
          spanFt,
          pitchRise,
          ridgeRiseFt,
          overhangFt,
          rafterLenFt,
          angleDeg,
          unit
        }
      };
    },
    formulaTitle: "Roof Pitch, Rafter & Area Formulas",
    formulaEquations: [
      "Slope Multiplier = \u221A(1 + (Pitch Rise \xF7 12)\xB2)",
      "Rafter Length = (Building Span \xF7 2 + Overhang) \xD7 Slope Multiplier",
      "Total Gable Roof Area = 2 \xD7 Rafter Length \xD7 Ridge Length \xD7 (1 + Waste %)",
      "Shingle Bundles = ceil((Total Area \xF7 100) \xD7 3)"
    ],
    referenceText: [
      "Roof pitch expresses vertical rise in inches for every 12 inches of horizontal run. Because roof slopes incline upward, flat footprint measurements always underestimate actual shingle and sheathing area\u2014multiplying by the pitch slope factor converts horizontal plan area to true surface area.",
      "Simple gable roofs typically require 10% waste for starter strips, ridge caps, and eaves. Complex roofs with valleys, dormers, or hips should be bumped to 15% waste."
    ],
    referenceTable: {
      title: "Roof Pitch Angle & Area Multiplier Table",
      headers: ["Pitch", "Slope Angle", "Multiplier", "Bundles / 100 ft\xB2 Plan"],
      rows: [
        ["4 / 12", "18.4\xB0", "1.054", "3.16 bundles"],
        ["6 / 12", "26.6\xB0", "1.118", "3.35 bundles"],
        ["8 / 12", "33.7\xB0", "1.202", "3.61 bundles"],
        ["10 / 12", "39.8\xB0", "1.302", "3.91 bundles"],
        ["12 / 12", "45.0\xB0", "1.414", "4.24 bundles"]
      ]
    },
    faqs: [
      {
        question: "How many bundles of architectural shingles are in a roofing square?",
        answer: "Standard architectural and 3-tab shingles require 3 bundles per roofing square (100 square feet). Heavyweight designer shingles occasionally require 4 to 5 bundles per square."
      },
      {
        question: "How do I calculate roof area from ground footprint?",
        answer: "Measure length times width including overhangs, then multiply by your pitch factor (for example, 1.118 for a 6/12 roof or 1.202 for an 8/12 roof) and add 10%\u201315% waste."
      },
      {
        question: "Does ridge beam thickness affect rafter cut length?",
        answer: "Yes. Deduct half the actual thickness of your ridge board (typically 3/4 inch for a 2\xD7 ridge) measured horizontally from the theoretical centerline run before marking the plumb cut."
      },
      {
        question: "What pitch is the minimum for asphalt shingles?",
        answer: "Most shingle manufacturers specify a minimum slope of 2/12 with double underlayment, and 4/12 or steeper for standard single-layer synthetic underlayment installation."
      }
    ],
    nextSteps: [
      {
        slug: "board-feet",
        label: "Lumber Volume Calculator",
        reason: "Compute total board feet for rafters and fascia stock."
      },
      {
        slug: "cubic-yards",
        label: "Area & Volume Converter",
        reason: "Convert roofing squares to square meters or sq ft."
      }
    ]
  },
  {
    slug: "deck-boards",
    hub: "framing-roofing",
    name: "Deck Board & Joist Calculator",
    shortName: "Deck Boards",
    tagline: "Calculate decking boards, framing joists, rim boards, and fastener screw counts.",
    description: "Estimate total deck surface boards, linear footage, joists at 12\u2033/16\u2033/24\u2033 O.C., rim joists, and screws or hidden fasteners for wood and composite decks.",
    metaTitleBase: "Deck Board & Joist Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "length",
        labelImperial: "Deck Length (parallel to boards)",
        labelMetric: "Deck Length (parallel to boards)",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 16,
        dimensionType: "ft_m",
        min: 4,
        step: 1
      },
      {
        id: "width",
        labelImperial: "Deck Width (joist span)",
        labelMetric: "Deck Width (joist span)",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 12,
        dimensionType: "ft_m",
        min: 4,
        step: 1
      },
      {
        id: "boardWidth",
        labelImperial: "Board Actual Width",
        type: "select",
        defaultValue: "5.5",
        dimensionType: "none",
        options: [
          { value: "5.5", labelImperial: "5.5 in (5/4\xD76 or 2\xD76 Nominal)", labelMetric: "140 mm Standard Decking" },
          { value: "3.5", labelImperial: "3.5 in (2\xD74 Nominal)", labelMetric: "90 mm Narrow Board" }
        ]
      },
      {
        id: "gap",
        labelImperial: "Board Gap Spacing",
        type: "select",
        defaultValue: "0.125",
        dimensionType: "none",
        options: [
          { value: "0.125", labelImperial: "1/8 in (Composite / Kiln-Dried)", labelMetric: "3 mm Gap" },
          { value: "0.25", labelImperial: "1/4 in (Drainage / Standard)", labelMetric: "6 mm Gap" }
        ]
      },
      {
        id: "joistSpacing",
        labelImperial: "Joist Spacing (O.C.)",
        type: "select",
        defaultValue: "16",
        dimensionType: "none",
        options: [
          { value: "12", labelImperial: "12 in O.C. (Composite / Diagonal)", labelMetric: "300 mm O.C." },
          { value: "16", labelImperial: "16 in O.C. (Standard Wood)", labelMetric: "400 mm O.C." },
          { value: "24", labelImperial: "24 in O.C. (2\xD76 Decking only)", labelMetric: "600 mm O.C." }
        ]
      }
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === "imperial" ? num(values.length, 16) : num(values.length, 4.88) / FT_TO_M;
      const widFt = unit === "imperial" ? num(values.width, 12) : num(values.width, 3.66) / FT_TO_M;
      const boardIn = num(values.boardWidth, 5.5);
      const gapIn = num(values.gap, 0.125);
      const joistIn = num(values.joistSpacing, 16);
      const areaSqFt = lenFt * widFt;
      const moduleIn = boardIn + gapIn;
      const rowsNeeded = Math.ceil(widFt * 12 / moduleIn);
      const rawLinearFt = rowsNeeded * lenFt;
      const totalLinearFt = rawLinearFt * (1 + wastePct / 100);
      const stockLenFt = lenFt <= 8.05 ? 8 : lenFt <= 10.05 ? 10 : lenFt <= 12.05 ? 12 : lenFt <= 16.05 ? 16 : 20;
      const boardsCount = Math.ceil(totalLinearFt / stockLenFt - 0.01);
      const joistsCount = Math.ceil(lenFt * 12 / joistIn - 0.05) + 1;
      const rimJoistLinearFt = 2 * lenFt + 2 * widFt;
      const fasteners = Math.ceil(rowsNeeded * joistsCount * 2 * 1.1);
      const screwBoxes = Math.ceil(fasteners / 350);
      return {
        headlineValue: fmtInt(boardsCount),
        headlineUnit: unit === "imperial" ? `${stockLenFt}ft boards` : `${fmt(stockLenFt * FT_TO_M, 1)}m boards`,
        headlineLabel: `Deck Boards Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: unit === "imperial" ? "Total Linear Ft" : "Total Linear M",
            value: unit === "imperial" ? fmt(totalLinearFt, 0) : `${fmt(totalLinearFt * FT_TO_M, 1)} m`,
            sublabel: `${rowsNeeded} board rows wide`,
            primary: true
          },
          {
            label: "Framing Joists",
            value: fmtInt(joistsCount),
            sublabel: unit === "imperial" ? `${fmt(widFt, 0)} ft @ ${joistIn}\u2033 O.C.` : `${fmt(widFt * FT_TO_M, 1)} m @ ${Math.round(joistIn * IN_TO_MM)} mm O.C.`
          },
          {
            label: "Screws / Clips",
            value: fmtInt(fasteners),
            sublabel: `~${fmtInt(screwBoxes)} boxes (350 ct)`
          },
          {
            label: "Deck Area",
            value: unit === "imperial" ? `${fmt(areaSqFt, 0)} ft\xB2` : `${fmt(areaSqFt * 0.092903, 1)} m\xB2`,
            sublabel: "Net footprint"
          }
        ],
        breakdown: [
          { item: "Effective board + gap module", quantity: unit === "imperial" ? `${fmt(moduleIn, 3)} in` : `${fmt(moduleIn * IN_TO_MM, 1)} mm` },
          { item: "Rim / ledger board perimeter", quantity: unit === "imperial" ? `${fmt(rimJoistLinearFt, 0)} lin ft` : `${fmt(rimJoistLinearFt * FT_TO_M, 1)} lin m` },
          { item: "Joist hangers (if flush framed)", quantity: `${fmtInt((joistsCount - 2) * 2)} hangers` }
        ],
        seoSnippet: `${fmtInt(boardsCount)} deck boards & ${fmtInt(joistsCount)} joists`,
        diagramData: {
          length: num(values.length, unit === "imperial" ? 16 : 4.88),
          width: num(values.width, unit === "imperial" ? 12 : 3.66),
          rows: Math.min(rowsNeeded, 24),
          joists: Math.min(joistsCount, 18),
          actualRows: rowsNeeded,
          actualJoists: joistsCount,
          unit
        }
      };
    },
    formulaTitle: "Deck Board & Joist Spacing Formulas",
    formulaEquations: [
      "Board Rows = ceil((Deck Width \xD7 12) \xF7 (Actual Board Width + Gap))",
      "Total Linear Ft = Board Rows \xD7 Deck Length \xD7 (1 + Waste %)",
      "Joist Count = ceil((Deck Length \xD7 12) \xF7 Joist Spacing O.C.) + 1",
      "Fasteners \u2248 Board Rows \xD7 Joists \xD7 2 Screws \xD7 1.10"
    ],
    referenceText: [
      "Nominal 2\xD76 and 5/4\xD76 decking actually measures 5.5 inches (140 mm) wide. Including a 1/8-inch to 1/4-inch drainage gap prevents trapped leaves and moisture rot while allowing seasonal expansion.",
      "For composite or PVC decking laid perpendicular to joists, check manufacturer guidelines\u2014many brands require 12-inch joist spacing for diagonal layouts and 16-inch maximum for straight runs."
    ],
    referenceTable: {
      title: "Standard Decking Widths & Fastener Benchmarks",
      headers: ["Board Profile", "Actual Width", "Linear Ft / 100 ft\xB2", "Screws / 100 ft\xB2 (16\u2033 O.C.)"],
      rows: [
        ["5/4\xD76 or 2\xD76 Wood", "5.5 in (140 mm)", "~213 lin ft", "~350 screws"],
        ["Composite Grooved", "5.5 in (140 mm)", "~213 lin ft", "~175 hidden clips"],
        ["2\xD74 Narrow Board", "3.5 in (90 mm)", "~331 lin ft", "~530 screws"]
      ]
    },
    faqs: [
      {
        question: "How many 5/4\xD76 deck boards do I need for a 12\xD716 deck?",
        answer: "A 12\xD716 deck (192 sq ft) with boards running along the 16 ft edge requires roughly 26 rows across 12 ft, plus 10% waste\u2014about 29 boards of 16 ft length."
      },
      {
        question: "What gap should I leave between deck boards?",
        answer: "Leave 1/8 inch (3 mm) for composite decking or dry cedar. For wet pressure-treated lumber, install boards nearly tight because shrinkage will open a 1/8\u20131/4 inch gap as they dry."
      },
      {
        question: "Should joists be 12 or 16 inches on center?",
        answer: "16 inches on center is standard for perpendicular wood decking. Switch to 12 inches on center if using composite boards diagonally or for extra rigidity."
      },
      {
        question: "How many hidden fasteners come per 100 sq ft?",
        answer: "Expect roughly 175 hidden clip fasteners per 100 sq ft of 5.5-inch decking over 16-inch joist centers."
      }
    ],
    nextSteps: [
      {
        slug: "stair-stringer",
        label: "Stair Stringer Calculator",
        reason: "Design deck access stairs down to grade level."
      },
      {
        slug: "concrete-slab",
        label: "Concrete Footing Piers",
        reason: "Calculate concrete for deck Sonotube support piers."
      }
    ]
  },
  {
    slug: "fence-post",
    hub: "framing-roofing",
    name: "Fence Post, Rail & Picket Calculator",
    shortName: "Fence Posts",
    tagline: "Estimate posts, rails, pickets, and concrete bags for post-hole footings.",
    description: "Build privacy, cedar, or picket fences with instant post counts, rail quantities, picket counts, and exact 50lb/80lb concrete bags per hole.",
    metaTitleBase: "Fence Post & Material Calculator",
    supportsWaste: true,
    defaultWaste: 5,
    fields: [
      {
        id: "fenceLength",
        labelImperial: "Total Fence Length",
        labelMetric: "Total Fence Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 100,
        dimensionType: "ft_m",
        min: 8,
        step: 2
      },
      {
        id: "postSpacing",
        labelImperial: "Post Spacing",
        type: "select",
        defaultValue: "8",
        dimensionType: "none",
        options: [
          { value: "6", labelImperial: "6 ft Sections (High wind / heavy)", labelMetric: "1.8 m Sections" },
          { value: "8", labelImperial: "8 ft Sections (Standard)", labelMetric: "2.4 m Sections" }
        ]
      },
      {
        id: "railsPerBay",
        labelImperial: "Horizontal Rails per Section",
        type: "select",
        defaultValue: "3",
        dimensionType: "none",
        options: [
          { value: "2", labelImperial: "2 Rails (4 ft fence)" },
          { value: "3", labelImperial: "3 Rails (6 ft privacy fence)" },
          { value: "4", labelImperial: "4 Rails (8 ft tall fence)" }
        ]
      },
      {
        id: "picketWidth",
        labelImperial: "Picket Actual Width",
        labelMetric: "Picket Actual Width",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 5.5,
        dimensionType: "in_cm",
        min: 2.5,
        max: 8,
        step: 0.5
      },
      {
        id: "picketGap",
        labelImperial: "Gap Between Pickets",
        labelMetric: "Gap Between Pickets",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 0,
        dimensionType: "in_cm",
        min: 0,
        max: 4,
        step: 0.25
      },
      {
        id: "bagsPerHole",
        labelImperial: "Concrete Bags per Post Hole",
        type: "select",
        defaultValue: "2",
        dimensionType: "none",
        options: [
          { value: "1.5", labelImperial: "1.5 bags (50lb \xB7 shallow)" },
          { value: "2", labelImperial: "2 bags (50\u201360lb \xB7 standard)" },
          { value: "3", labelImperial: "3 bags (80lb \xB7 deep frost line)" }
        ]
      }
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === "imperial" ? num(values.fenceLength, 100) : num(values.fenceLength, 30.5) / FT_TO_M;
      const bayFt = num(values.postSpacing, 8);
      const railsPerBay = num(values.railsPerBay, 3);
      const picketIn = unit === "imperial" ? num(values.picketWidth, 5.5) : num(values.picketWidth, 14) / IN_TO_CM;
      const gapIn = unit === "imperial" ? num(values.picketGap, 0) : num(values.picketGap, 0) / IN_TO_CM;
      const bagsPerHole = num(values.bagsPerHole, 2);
      const bays = Math.ceil(lenFt / bayFt);
      const posts = bays + 1;
      const totalRails = bays * railsPerBay;
      const moduleIn = picketIn + gapIn;
      const rawPickets = Math.ceil(lenFt * 12 / Math.max(1, moduleIn));
      const pickets = Math.ceil(rawPickets * (1 + wastePct / 100));
      const concreteBags = Math.ceil(posts * bagsPerHole);
      return {
        headlineValue: fmtInt(posts),
        headlineUnit: "posts",
        headlineLabel: `Fence Posts Needed (${bays} bays)`,
        metrics: [
          {
            label: "Pickets Needed",
            value: fmtInt(pickets),
            sublabel: `+${wastePct}% allowance`,
            primary: true
          },
          {
            label: "Horizontal Rails",
            value: fmtInt(totalRails),
            sublabel: `${railsPerBay} rails \xD7 ${bayFt} ft bay`
          },
          {
            label: "Concrete Bags",
            value: fmtInt(concreteBags),
            sublabel: `${bagsPerHole} bags per post hole`
          },
          {
            label: "Fastener Count",
            value: fmtInt(pickets * railsPerBay * 2),
            sublabel: "2 nails/screws per rail"
          }
        ],
        breakdown: [
          { item: "Total linear run", quantity: unit === "imperial" ? `${fmt(lenFt, 0)} ft` : `${fmt(lenFt * FT_TO_M, 1)} m` },
          { item: "End / gate posts (reminder)", quantity: "Order +1 extra if adding a walk gate" },
          { item: "Gravel for post drainage (optional)", quantity: `${fmtInt(posts * 0.5)} bags (0.5 ft\xB3)` }
        ],
        seoSnippet: `${fmtInt(posts)} posts, ${fmtInt(totalRails)} rails & ${fmtInt(pickets)} pickets`,
        diagramData: {
          bays: Math.min(bays, 8),
          actualBays: bays,
          railsPerBay,
          picketGapIn: gapIn,
          bayFt,
          unit
        }
      };
    },
    formulaTitle: "Fence Layout & Post Concrete Formulas",
    formulaEquations: [
      "Sections (Bays) = ceil(Total Fence Length \xF7 Post Spacing)",
      "Total Posts = Sections + 1  (Add +1 extra post per gate opening)",
      "Pickets = ceil((Fence Length \xD7 12) \xF7 (Picket Width + Gap)) \xD7 (1 + Waste %)",
      "Concrete Bags = Total Posts \xD7 Bags per Hole"
    ],
    referenceText: [
      "Proper fence depth equals roughly one-third of the total above-ground height\u2014for a 6-foot privacy fence, use 8-foot or 9-foot 4\xD74 posts buried 24 to 36 inches deep (or below the local frost line).",
      "Pour 4 to 6 inches of pea gravel into the bottom of each post hole before setting the post so water drains away from the cut end grain instead of pooling against the wood."
    ],
    referenceTable: {
      title: "Quick Fence Material Count Reference (8 ft Bays, 5.5\u2033 Pickets)",
      headers: ["Fence Length", "Posts", "Rails (3/bay)", "Pickets (+5%)", "Concrete Bags"],
      rows: [
        ["50 ft", "7", "21", "115", "14 bags"],
        ["100 ft", "14", "39", "230", "28 bags"],
        ["150 ft", "20", "57", "344", "40 bags"],
        ["200 ft", "26", "75", "459", "52 bags"]
      ]
    },
    faqs: [
      {
        question: "How many concrete bags do I need per fence post?",
        answer: "Standard 4\xD74 posts set 24 inches deep in an 8- to 10-inch hole need about 1.5 to 2 bags of 50lb or 60lb concrete mix (or 1.5 bags of 80lb mix). Deep 36-inch holes require 2 to 3 bags."
      },
      {
        question: "Should posts be spaced 6 feet or 8 feet apart?",
        answer: "8-foot centers are standard for residential wood fences. Switch to 6-foot centers in high-wind coastal regions or when building heavy 8-foot privacy fences."
      },
      {
        question: "How deep should fence posts be buried?",
        answer: "Bury at least one-third of the post length\u2014typically 24 inches for a 4 ft fence and 30\u201336 inches for a 6 ft privacy fence."
      },
      {
        question: "Do I add extra posts for corners or gates?",
        answer: "One post serves each 90\xB0 corner if panels butt together, though adding 1 extra post per walk gate or double drive gate ensures proper hinge clearance."
      }
    ],
    nextSteps: [
      {
        slug: "concrete-slab",
        label: "Concrete Column Calculator",
        reason: "Verify exact cubic yards for deep or wide post holes."
      },
      {
        slug: "gravel-mulch",
        label: "Post Drainage Gravel",
        reason: "Size pea gravel for the base of every hole."
      }
    ]
  },
  {
    slug: "board-feet",
    hub: "framing-roofing",
    name: "Board Feet & Lumber Volume Calculator",
    shortName: "Board Feet",
    tagline: "Calculate exact board feet, cubic volume, linear footage, and lumber cost.",
    description: "Price hardwoods, framing lumber, and custom millwork accurately with instant board foot (BF), cubic meter (m\xB3), and linear foot calculations.",
    metaTitleBase: "Board Feet Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "thickness",
        labelImperial: "Thickness",
        labelMetric: "Thickness",
        unitImperial: "in",
        unitMetric: "mm",
        type: "number",
        defaultValue: 2,
        dimensionType: "in_mm",
        min: 0.25,
        step: 0.25
      },
      {
        id: "width",
        labelImperial: "Width",
        labelMetric: "Width",
        unitImperial: "in",
        unitMetric: "mm",
        type: "number",
        defaultValue: 6,
        dimensionType: "in_mm",
        min: 1,
        step: 0.5
      },
      {
        id: "length",
        labelImperial: "Board Length",
        labelMetric: "Board Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 12,
        dimensionType: "ft_m",
        min: 1,
        step: 1
      },
      {
        id: "quantity",
        labelImperial: "Number of Boards",
        type: "number",
        defaultValue: 10,
        dimensionType: "none",
        min: 1,
        step: 1
      },
      {
        id: "pricePerUnit",
        labelImperial: "Price per Board Foot",
        labelMetric: "Price per m\xB3",
        unitImperial: "$/BF",
        unitMetric: "$/m\xB3",
        type: "number",
        defaultValue: 4.5,
        dimensionType: "price_bf_cum",
        min: 0,
        step: 0.25
      }
    ],
    calculate: (values, unit, wastePct) => {
      const thickIn = unit === "imperial" ? num(values.thickness, 2) : num(values.thickness, 50) / IN_TO_MM;
      const widIn = unit === "imperial" ? num(values.width, 6) : num(values.width, 150) / IN_TO_MM;
      const lenFt = unit === "imperial" ? num(values.length, 12) : num(values.length, 3.66) / FT_TO_M;
      const qty = Math.max(1, num(values.quantity, 10));
      const priceInput = Math.max(0, num(values.pricePerUnit, 4.5));
      const bfPerBoard = thickIn * widIn * lenFt / 12;
      const rawTotalBf = bfPerBoard * qty;
      const totalBf = rawTotalBf * (1 + wastePct / 100);
      const totalCuM = totalBf * BF_TO_CUM;
      const totalCuFt = totalBf / 12;
      const totalLinearFt = lenFt * qty;
      const estCost = unit === "imperial" ? totalBf * priceInput : totalCuM * priceInput;
      return {
        headlineValue: unit === "imperial" ? fmt(totalBf, 2) : fmt(totalCuM, 3),
        headlineUnit: unit === "imperial" ? "board ft" : "m\xB3",
        headlineLabel: `Total Lumber Volume (+${wastePct}% allowance)`,
        metrics: [
          {
            label: "Per Board",
            value: unit === "imperial" ? `${fmt(bfPerBoard, 2)} BF` : `${fmt(bfPerBoard * BF_TO_CUM, 4)} m\xB3`,
            sublabel: `${qty} pieces`,
            primary: true
          },
          {
            label: "Est. Cost",
            value: `$${fmt(estCost, 2)}`,
            sublabel: unit === "imperial" ? `@ $${fmt(priceInput, 2)}/BF` : `@ $${fmt(priceInput, 0)}/m\xB3`
          },
          {
            label: "Cubic Feet",
            value: fmt(totalCuFt, 2),
            sublabel: `${fmt(totalCuM, 3)} m\xB3`
          },
          {
            label: "Total Linear Ft",
            value: unit === "imperial" ? fmt(totalLinearFt, 0) : `${fmt(totalLinearFt * FT_TO_M, 1)} m`,
            sublabel: "Net combined length"
          }
        ],
        breakdown: [
          { item: "Net volume (before waste)", quantity: unit === "imperial" ? `${fmt(rawTotalBf, 2)} BF` : `${fmt(rawTotalBf * BF_TO_CUM, 3)} m\xB3` },
          { item: "Quarters notation (hardwood)", quantity: `${Math.round(thickIn * 4)}/4 lumber` },
          { item: "Est. kiln-dried weight (~35 lb/ft\xB3)", quantity: `${fmt(totalCuFt * 35, 0)} lb` }
        ],
        seoSnippet: `${fmt(totalBf, 1)} board feet ($${fmt(estCost, 0)})`,
        diagramData: {
          thickIn,
          widIn,
          lenFt,
          qty,
          unit,
          bfPerBoard
        }
      };
    },
    formulaTitle: "Board Foot & Timber Volume Formulas",
    formulaEquations: [
      "Board Feet (BF) = (Thickness (in) \xD7 Width (in) \xD7 Length (ft)) \xF7 12",
      "Board Feet (All Inches) = (Thickness (in) \xD7 Width (in) \xD7 Length (in)) \xF7 144",
      "Metric Volume (m\xB3) = Board Feet \xD7 0.0023597  |  1 m\xB3 = 423.776 BF"
    ],
    referenceText: [
      "One board foot equals a volume of 144 cubic inches\u2014for example, a board measuring 1 inch thick, 12 inches wide, and 12 inches long. Hardwood lumberyards quote rough-sawn species by thickness in quarters of an inch (4/4 = 1 in, 8/4 = 2 in) using nominal dimensions before planing.",
      "Always order 10% to 15% extra board footage on furniture or trim builds to allow for trimming end checks, cutting around knots, and squaring edges."
    ],
    referenceTable: {
      title: "Common Nominal Lumber Board Feet Reference",
      headers: ["Board Size", "8 ft Piece", "10 ft Piece", "12 ft Piece", "16 ft Piece"],
      rows: [
        ["1 \xD7 6", "4.00 BF", "5.00 BF", "6.00 BF", "8.00 BF"],
        ["2 \xD7 4", "5.33 BF", "6.67 BF", "8.00 BF", "10.67 BF"],
        ["2 \xD7 6", "8.00 BF", "10.00 BF", "12.00 BF", "16.00 BF"],
        ["2 \xD7 8", "10.67 BF", "13.33 BF", "16.00 BF", "21.33 BF"],
        ["2 \xD7 12", "16.00 BF", "20.00 BF", "24.00 BF", "32.00 BF"]
      ]
    },
    faqs: [
      {
        question: "How many board feet are in a 2\xD76\xD712 board?",
        answer: "(2 \xD7 6 \xD7 12) \xF7 12 = exactly 12 board feet using standard nominal lumber pricing dimensions."
      },
      {
        question: "What does 4/4, 6/4, and 8/4 hardwood mean?",
        answer: "Hardwood lumber yards describe rough-sawn thickness in quarters of an inch: 4/4 equals 1 inch, 6/4 equals 1.5 inches, and 8/4 equals 2 inches nominal before surfacing."
      },
      {
        question: "How many board feet are in 1 cubic meter?",
        answer: "One cubic meter (m\xB3) equals approximately 423.78 board feet."
      },
      {
        question: "Should I use nominal or actual dimensions?",
        answer: "Lumberyards price framing and rough hardwood using nominal sizes (e.g., 2\xD76 instead of 1.5\xD75.5). Use nominal numbers when verifying lumber invoices."
      }
    ],
    nextSteps: [
      {
        slug: "deck-boards",
        label: "Deck Board Calculator",
        reason: "Convert total area directly into deck board and joist counts."
      },
      {
        slug: "stair-stringer",
        label: "Stair Stringer Calculator",
        reason: "Size 2\xD712 stringer lengths for stair builds."
      }
    ]
  }
];

// src/lib/calcs/interior.ts
var INTERIOR_CALCULATORS = [
  {
    slug: "drywall",
    hub: "interior-finishing",
    name: "Drywall / Sheetrock Estimator",
    shortName: "Drywall",
    tagline: "Calculate 4\xD78 or 4\xD712 sheets, joint compound buckets, tape rolls, and screws.",
    description: "Estimate drywall boards, mud, paper tape, and fasteners for rooms or garages with automatic door/window deductions and optional ceiling coverage.",
    metaTitleBase: "Drywall Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "roomLength",
        labelImperial: "Room Length",
        labelMetric: "Room Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 14,
        dimensionType: "ft_m",
        min: 4,
        step: 0.5
      },
      {
        id: "roomWidth",
        labelImperial: "Room Width",
        labelMetric: "Room Width",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 12,
        dimensionType: "ft_m",
        min: 4,
        step: 0.5
      },
      {
        id: "wallHeight",
        labelImperial: "Ceiling Height",
        labelMetric: "Ceiling Height",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 8,
        dimensionType: "ft_m",
        min: 6,
        step: 0.5
      },
      {
        id: "includeCeiling",
        labelImperial: "Include Ceiling Drywall",
        type: "toggle",
        defaultValue: true,
        dimensionType: "none"
      },
      {
        id: "doors",
        labelImperial: "Doors (deduct 21 ft\xB2 each)",
        type: "number",
        defaultValue: 1,
        dimensionType: "none",
        min: 0,
        step: 1
      },
      {
        id: "windows",
        labelImperial: "Windows (deduct 15 ft\xB2 each)",
        type: "number",
        defaultValue: 2,
        dimensionType: "none",
        min: 0,
        step: 1
      },
      {
        id: "sheetSize",
        labelImperial: "Drywall Sheet Size",
        type: "select",
        defaultValue: "32",
        dimensionType: "none",
        options: [
          { value: "32", labelImperial: "4 \xD7 8 ft (32 sq ft)", labelMetric: "1220 \xD7 2440 mm (2.97 m\xB2)" },
          { value: "48", labelImperial: "4 \xD7 12 ft (48 sq ft)", labelMetric: "1220 \xD7 3660 mm (4.46 m\xB2)" }
        ]
      }
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === "imperial" ? num(values.roomLength, 14) : num(values.roomLength, 4.27) / FT_TO_M;
      const widFt = unit === "imperial" ? num(values.roomWidth, 12) : num(values.roomWidth, 3.66) / FT_TO_M;
      const hgtFt = unit === "imperial" ? num(values.wallHeight, 8) : num(values.wallHeight, 2.44) / FT_TO_M;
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
      const mudBuckets5Gal = Math.max(1, Math.ceil(totalSqFt / 450));
      const tapeRolls250 = Math.max(1, Math.ceil(totalSqFt / 375));
      const screwsCount = Math.ceil(sheets * (sheetSqFt === 48 ? 48 : 32));
      const screwBoxesLb = Math.ceil(screwsCount / 280);
      return {
        headlineValue: fmtInt(sheets),
        headlineUnit: sheetSqFt === 48 ? "4\xD712 sheets" : "4\xD78 sheets",
        headlineLabel: `Drywall Sheets Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: "Total Area",
            value: unit === "imperial" ? `${fmt(totalSqFt, 0)} ft\xB2` : `${fmt(totalSqFt * SQFT_TO_SQM, 1)} m\xB2`,
            sublabel: includeCeiling ? "Walls + Ceiling" : "Walls only",
            primary: true
          },
          {
            label: "Joint Compound",
            value: `${mudBuckets5Gal} bucket${mudBuckets5Gal > 1 ? "s" : ""}`,
            sublabel: "5-gal premix (~18.9 L)"
          },
          {
            label: "Tape Rolls",
            value: `${tapeRolls250} roll${tapeRolls250 > 1 ? "s" : ""}`,
            sublabel: "250 ft paper tape"
          },
          {
            label: "Drywall Screws",
            value: fmtInt(screwsCount),
            sublabel: `~${screwBoxesLb} lb (1\xBC\u2033 coarse)`
          }
        ],
        breakdown: [
          { item: "Wall perimeter area", quantity: unit === "imperial" ? `${fmt(wallGrossSqFt, 0)} sq ft` : `${fmt(wallGrossSqFt * SQFT_TO_SQM, 1)} m\xB2` },
          { item: "Ceiling area", quantity: includeCeiling ? unit === "imperial" ? `${fmt(ceilingSqFt, 0)} sq ft` : `${fmt(ceilingSqFt * SQFT_TO_SQM, 1)} m\xB2` : "Excluded" },
          { item: "Openings deducted", quantity: `-${deductSqFt} sq ft (${doors} doors, ${windows} windows)` },
          { item: "Sheet module", quantity: sheetSqFt === 48 ? "4\xD712 ft (48 sq ft)" : "4\xD78 ft (32 sq ft)" }
        ],
        seoSnippet: `${fmtInt(sheets)} drywall sheets & ${mudBuckets5Gal} mud bucket${mudBuckets5Gal > 1 ? "s" : ""}`,
        diagramData: {
          roomLength: num(values.roomLength, unit === "imperial" ? 14 : 4.27),
          roomWidth: num(values.roomWidth, unit === "imperial" ? 12 : 3.66),
          wallHeight: num(values.wallHeight, unit === "imperial" ? 8 : 2.44),
          includeCeiling,
          doors,
          windows,
          unit
        }
      };
    },
    formulaTitle: "Drywall Sheet & Finishing Formulas",
    formulaEquations: [
      "Total Surface Area = (2 \xD7 (L + W) \xD7 Height) + Ceiling Area \u2212 (Doors \xD7 21 + Windows \xD7 15)",
      "Sheets Needed = ceil((Total Area \xD7 (1 + Waste %)) \xF7 Sheet Area)",
      "5-Gal Compound Buckets \u2248 ceil(Total Area \xF7 450)  |  Screws \u2248 Sheets \xD7 32 (4\xD78) or 48 (4\xD712)"
    ],
    referenceText: [
      "Use 1/2-inch regular gypsum board for interior walls, 1/2-inch lightweight ceiling board or 5/8-inch Type X for garages and fire-rated ceilings, and moisture-resistant board for bathrooms.",
      "4\xD712 sheets reduce butt seams significantly across standard rooms, making taping faster and flatter, though 4\xD78 sheets are much easier to carry up tight stairwells alone."
    ],
    referenceTable: {
      title: "Room Drywall Quick-Reference (8 ft Ceiling, Incl. Ceiling)",
      headers: ["Room Size", "Gross Area", "4\xD78 Sheets (+10%)", "5-Gal Mud Buckets"],
      rows: [
        ["10 \xD7 12 Bedroom", "472 sq ft", "15 sheets", "1\u20132 buckets"],
        ["12 \xD7 14 Bedroom", "584 sq ft", "19 sheets", "2 buckets"],
        ["16 \xD7 20 Living Room", "896 sq ft", "29 sheets", "2\u20133 buckets"],
        ["20 \xD7 20 Garage (9 ft)", "1,120 sq ft", "36 sheets", "3 buckets"]
      ]
    },
    faqs: [
      {
        question: "How much joint compound do I need for 1,000 sq ft of drywall?",
        answer: "Plan on roughly two 4.5- to 5-gallon buckets of all-purpose joint compound (about 9\u201310 gallons total) to tape, bed, and skim-coat 1,000 square feet to a Level 4 finish."
      },
      {
        question: "How many screws go into one 4\xD78 sheet of drywall?",
        answer: "With framing studs at 16 inches on center, allow roughly 32 screws per 4\xD78 sheet (about 1 screw every 12 inches in the field and 8 inches along edges)."
      },
      {
        question: "Should I hang drywall horizontally or vertically?",
        answer: "Hanging sheets horizontally across wall studs spans more framing members, reduces linear seam footage, and puts horizontal tapered joints at comfortable waist height."
      },
      {
        question: "Should I deduct small closets or narrow doors?",
        answer: "Typically deduct full doors (21 sq ft) and large windows (15+ sq ft), while ignoring electrical boxes and small HVAC registers since you cut through solid sheets."
      }
    ],
    nextSteps: [
      {
        slug: "paint-coverage",
        label: "Paint & Primer Calculator",
        reason: "Calculate PVA primer and finish coats for your new drywall."
      },
      {
        slug: "tile-grout",
        label: "Tile & Grout Calculator",
        reason: "Size floor or wall tile for your interior remodel."
      }
    ]
  },
  {
    slug: "tile-grout",
    hub: "interior-finishing",
    name: "Tile & Grout Coverage Calculator",
    shortName: "Tile & Grout",
    tagline: "Estimate tiles, boxes, grout bags, and thinset mortar with pattern waste.",
    description: "Calculate floor and wall tile quantities for kitchens, bathrooms, and entryways including grout joint width, thinset bags, and a live SVG layout grid.",
    metaTitleBase: "Tile & Grout Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "length",
        labelImperial: "Room / Wall Length",
        labelMetric: "Room / Wall Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 12,
        dimensionType: "ft_m",
        min: 1,
        step: 0.5
      },
      {
        id: "width",
        labelImperial: "Room / Wall Width",
        labelMetric: "Room / Wall Width",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 10,
        dimensionType: "ft_m",
        min: 1,
        step: 0.5
      },
      {
        id: "tileSize",
        labelImperial: "Tile Dimensions",
        type: "select",
        defaultValue: "12x12",
        dimensionType: "none",
        options: [
          { value: "12x12", labelImperial: "12 \xD7 12 in (1.0 ft\xB2)", labelMetric: "300 \xD7 300 mm" },
          { value: "12x24", labelImperial: "12 \xD7 24 in (2.0 ft\xB2)", labelMetric: "300 \xD7 600 mm" },
          { value: "18x18", labelImperial: "18 \xD7 18 in (2.25 ft\xB2)", labelMetric: "450 \xD7 450 mm" },
          { value: "24x24", labelImperial: "24 \xD7 24 in (4.0 ft\xB2)", labelMetric: "600 \xD7 600 mm" },
          { value: "6x36", labelImperial: "6 \xD7 36 in Plank (1.5 ft\xB2)", labelMetric: "150 \xD7 900 mm Plank" }
        ]
      },
      {
        id: "sqFtPerBox",
        labelImperial: "Coverage per Box",
        labelMetric: "Coverage per Box",
        unitImperial: "sq ft",
        unitMetric: "m\xB2",
        type: "number",
        defaultValue: 15,
        dimensionType: "sqft_sqm",
        min: 1,
        step: 0.5
      },
      {
        id: "groutJoint",
        labelImperial: "Grout Joint Width",
        type: "select",
        defaultValue: "0.125",
        dimensionType: "none",
        options: [
          { value: "0.0625", labelImperial: "1/16 in (Rectified)", labelMetric: "1.5 mm" },
          { value: "0.125", labelImperial: "1/8 in (Standard)", labelMetric: "3 mm" },
          { value: "0.25", labelImperial: "1/4 in (Rustic / Quarry)", labelMetric: "6 mm" }
        ]
      }
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === "imperial" ? num(values.length, 12) : num(values.length, 3.66) / FT_TO_M;
      const widFt = unit === "imperial" ? num(values.width, 10) : num(values.width, 3.05) / FT_TO_M;
      const tileStr = str(values.tileSize, "12x12");
      const [twStr, tlStr] = tileStr.split("x");
      const tileWIn = Number(twStr) || 12;
      const tileLIn = Number(tlStr) || 12;
      const boxSqFt = unit === "imperial" ? Math.max(1, num(values.sqFtPerBox, 15)) : Math.max(0.1, num(values.sqFtPerBox, 1.4)) / SQFT_TO_SQM;
      const jointIn = num(values.groutJoint, 0.125);
      const areaSqFt = lenFt * widFt;
      const totalAreaSqFt = areaSqFt * (1 + wastePct / 100);
      const tileAreaSqFt = tileWIn * tileLIn / 144;
      const totalTiles = Math.ceil(totalAreaSqFt / tileAreaSqFt);
      const totalBoxes = Math.ceil(totalAreaSqFt / boxSqFt);
      const tileDepthIn = 0.375;
      const groutLbPerSqFt = (tileLIn + tileWIn) / (tileLIn * tileWIn) * jointIn * tileDepthIn * 10.4;
      const groutLbs = totalAreaSqFt * groutLbPerSqFt;
      const groutBags10lb = Math.max(1, Math.ceil(groutLbs / 10));
      const thinsetCov = tileWIn >= 18 || tileLIn >= 24 ? 45 : 60;
      const thinsetBags = Math.max(1, Math.ceil(totalAreaSqFt / thinsetCov));
      return {
        headlineValue: fmtInt(totalBoxes),
        headlineUnit: totalBoxes === 1 ? "box" : "boxes",
        headlineLabel: `Tile Boxes Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: "Total Tiles",
            value: fmtInt(totalTiles),
            sublabel: `${tileWIn}\xD7${tileLIn} in format`,
            primary: true
          },
          {
            label: "Grout Needed",
            value: unit === "imperial" ? `${fmt(groutLbs, 1)} lb` : `${fmt(groutLbs * 0.453592, 1)} kg`,
            sublabel: unit === "imperial" ? `${groutBags10lb} \xD7 10 lb bag${groutBags10lb > 1 ? "s" : ""}` : `${Math.max(1, Math.ceil(groutLbs * 0.453592 / 5))} \xD7 5 kg bag${Math.ceil(groutLbs * 0.453592 / 5) > 1 ? "s" : ""}`
          },
          {
            label: "Thinset Mortar",
            value: `${thinsetBags} bag${thinsetBags > 1 ? "s" : ""}`,
            sublabel: `50 lb (~${thinsetCov} ft\xB2/bag)`
          },
          {
            label: "Total Area",
            value: unit === "imperial" ? `${fmt(totalAreaSqFt, 0)} ft\xB2` : `${fmt(totalAreaSqFt * SQFT_TO_SQM, 1)} m\xB2`,
            sublabel: "With waste allowance"
          }
        ],
        breakdown: [
          { item: "Net surface area", quantity: unit === "imperial" ? `${fmt(areaSqFt, 1)} sq ft` : `${fmt(areaSqFt * SQFT_TO_SQM, 2)} m\xB2` },
          { item: "Single tile coverage", quantity: `${fmt(tileAreaSqFt, 2)} sq ft` },
          { item: "Grout joint width", quantity: unit === "imperial" ? `${jointIn} in` : `${fmt(jointIn * 25.4, 1)} mm` },
          { item: "Grout weight (metric)", quantity: `${fmt(groutLbs * 0.453592, 1)} kg` }
        ],
        seoSnippet: `${fmtInt(totalTiles)} tiles (${fmtInt(totalBoxes)} boxes) & ${groutBags10lb} grout bag${groutBags10lb > 1 ? "s" : ""}`,
        diagramData: {
          length: num(values.length, unit === "imperial" ? 12 : 3.66),
          width: num(values.width, unit === "imperial" ? 10 : 3.05),
          cols: Math.min(Math.max(3, Math.round(lenFt * 12 / tileLIn)), 14),
          rows: Math.min(Math.max(3, Math.round(widFt * 12 / tileWIn)), 14),
          tileWIn,
          tileLIn,
          unit
        }
      };
    },
    formulaTitle: "Tile & Grout Consumption Formulas",
    formulaEquations: [
      "Tiles Needed = ceil((Area (ft\xB2) \xD7 (1 + Waste %)) \xF7 ((Tile W \xD7 Tile L) \xF7 144))",
      "Boxes = ceil(Total Area with Waste \xF7 Coverage per Box)",
      "Grout (lbs) = Total Area \xD7 ((L + W) \xF7 (L \xD7 W)) \xD7 Joint Width \xD7 Tile Depth \xD7 10.4"
    ],
    referenceText: [
      "Always purchase all boxes of tile from the same dye lot / shade number so subtle kiln firing color variations stay invisible across open floors. Ordering 10% extra handles standard grid cuts; increase to 15% for diagonal, herringbone, or complex bathroom layouts.",
      "Large-format tiles (12\xD724 in and up) require a larger notched trowel (typically 1/2 \xD7 1/2 inch square notch) and back-buttering for full mortar transfer, reducing coverage per 50 lb thinset bag to roughly 40\u201350 sq ft."
    ],
    referenceTable: {
      title: "Standard Tile Waste & Thinset Coverage Guide",
      headers: ["Layout Pattern", "Waste Factor", "Thinset Yield (50 lb)", "Spacers Needed"],
      rows: [
        ["Straight Grid (12\xD712)", "10%", "60\u201370 sq ft", "2\u20133 bags / 100 ft\xB2"],
        ["Running Bond (12\xD724)", "10\u201312%", "45\u201350 sq ft", "2 bags / 100 ft\xB2"],
        ["Diagonal / Herringbone", "15%", "45\u201355 sq ft", "3 bags / 100 ft\xB2"]
      ]
    },
    faqs: [
      {
        question: "How much extra tile should I buy for cuts and spares?",
        answer: "Buy 10% extra for straight square layouts and 15% extra for diagonal patterns, herringbone, or small rooms with multiple doorways and tub cutouts. Keeping a few spare tiles helps match future repairs."
      },
      {
        question: "How much area does a 10 lb bag of grout cover?",
        answer: "Depending on tile size and joint width, a 10 lb bag of sanded grout typically covers 80 to 120 sq ft for 12\xD712 tiles at 1/8\u2033 joints, and up to 200+ sq ft for large 24\xD724 tiles."
      },
      {
        question: "Sanded or unsanded grout\u2014which should I pick?",
        answer: "Use unsanded grout for joints narrower than 1/8 inch (such as polished marble or glass wall tiles). Use sanded or high-performance polymer grout for joints 1/8 inch and wider."
      },
      {
        question: "Do I round up to full boxes?",
        answer: "Yes. Most tile distributors only sell full cartons, so always round calculated quantities up to the next complete box."
      }
    ],
    nextSteps: [
      {
        slug: "paint-coverage",
        label: "Paint Coverage Calculator",
        reason: "Finish walls & trim surrounding your new tile."
      },
      {
        slug: "drywall",
        label: "Drywall / Board Estimator",
        reason: "Size wall board backing before setting tile."
      }
    ]
  },
  {
    slug: "paint-coverage",
    hub: "interior-finishing",
    name: "Paint & Primer Coverage Calculator",
    shortName: "Paint Coverage",
    tagline: "Calculate exact gallons and liters of interior or exterior primer and finish paint.",
    description: "Estimate paint quantities by room dimensions or direct wall area, including coats, primer toggle, opening deductions, and surface texture coverage.",
    metaTitleBase: "Paint & Primer Calculator",
    supportsWaste: false,
    defaultWaste: 0,
    fields: [
      {
        id: "mode",
        labelImperial: "Input Mode",
        type: "select",
        defaultValue: "room",
        dimensionType: "none",
        options: [
          { value: "room", labelImperial: "Room Dimensions (L \xD7 W \xD7 H)" },
          { value: "area", labelImperial: "Direct Wall Area (sq ft / m\xB2)" }
        ]
      },
      {
        id: "length",
        labelImperial: "Room Length",
        labelMetric: "Room Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 14,
        dimensionType: "ft_m",
        min: 4,
        step: 0.5,
        showWhen: (v) => v.mode === "room"
      },
      {
        id: "width",
        labelImperial: "Room Width",
        labelMetric: "Room Width",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 12,
        dimensionType: "ft_m",
        min: 4,
        step: 0.5,
        showWhen: (v) => v.mode === "room"
      },
      {
        id: "height",
        labelImperial: "Wall Height",
        labelMetric: "Wall Height",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 8,
        dimensionType: "ft_m",
        min: 6,
        step: 0.5,
        showWhen: (v) => v.mode === "room"
      },
      {
        id: "directArea",
        labelImperial: "Total Paintable Area",
        labelMetric: "Total Paintable Area",
        unitImperial: "sq ft",
        unitMetric: "m\xB2",
        type: "number",
        defaultValue: 500,
        dimensionType: "sqft_sqm",
        min: 10,
        step: 10,
        showWhen: (v) => v.mode === "area"
      },
      {
        id: "coats",
        labelImperial: "Finish Coats",
        type: "select",
        defaultValue: "2",
        dimensionType: "none",
        options: [
          { value: "1", labelImperial: "1 Coat (Refresh same color)" },
          { value: "2", labelImperial: "2 Coats (Standard color change)" },
          { value: "3", labelImperial: "3 Coats (Dark-to-light / bold)" }
        ]
      },
      {
        id: "texture",
        labelImperial: "Surface Texture",
        type: "select",
        defaultValue: "350",
        dimensionType: "none",
        options: [
          { value: "400", labelImperial: "Smooth Painted Wall (400 ft\xB2/gal)" },
          { value: "350", labelImperial: "Lightly Textured Drywall (350 ft\xB2/gal)" },
          { value: "275", labelImperial: "Rough Stucco / Bare Block (275 ft\xB2/gal)" }
        ]
      },
      {
        id: "includePrimer",
        labelImperial: "Include 1 Coat Primer",
        type: "toggle",
        defaultValue: true,
        dimensionType: "none"
      },
      {
        id: "doors",
        labelImperial: "Doors (deduct 21 ft\xB2)",
        type: "number",
        defaultValue: 1,
        dimensionType: "none",
        min: 0,
        step: 1,
        showWhen: (v) => v.mode === "room"
      },
      {
        id: "windows",
        labelImperial: "Windows (deduct 15 ft\xB2)",
        type: "number",
        defaultValue: 2,
        dimensionType: "none",
        min: 0,
        step: 1,
        showWhen: (v) => v.mode === "room"
      }
    ],
    calculate: (values, unit) => {
      const mode = str(values.mode, "room");
      const coats = num(values.coats, 2);
      const coverageSqFtPerGal = num(values.texture, 350);
      const includePrimer = Boolean(values.includePrimer);
      let netSqFt = 0;
      let lengthDisplay = 14;
      let heightDisplay = 8;
      if (mode === "area") {
        netSqFt = unit === "imperial" ? num(values.directArea, 500) : num(values.directArea, 46.5) / SQFT_TO_SQM;
      } else {
        const lenFt = unit === "imperial" ? num(values.length, 14) : num(values.length, 4.27) / FT_TO_M;
        const widFt = unit === "imperial" ? num(values.width, 12) : num(values.width, 3.66) / FT_TO_M;
        const hgtFt = unit === "imperial" ? num(values.height, 8) : num(values.height, 2.44) / FT_TO_M;
        const doors = Math.max(0, num(values.doors, 1));
        const windows = Math.max(0, num(values.windows, 2));
        netSqFt = Math.max(10, 2 * (lenFt + widFt) * hgtFt - doors * 21 - windows * 15);
        lengthDisplay = num(values.length, unit === "imperial" ? 14 : 4.27);
        heightDisplay = num(values.height, unit === "imperial" ? 8 : 2.44);
      }
      const paintGalExact = netSqFt * coats / coverageSqFtPerGal;
      const paintGalBuy = Math.ceil(paintGalExact);
      const paintLitersExact = paintGalExact * GAL_TO_L;
      const primerGalExact = includePrimer ? netSqFt / Math.min(coverageSqFtPerGal, 300) : 0;
      const primerGalBuy = includePrimer ? Math.ceil(primerGalExact) : 0;
      const primerLitersExact = primerGalExact * GAL_TO_L;
      return {
        headlineValue: unit === "imperial" ? fmt(paintGalExact, 1) : fmt(paintLitersExact, 1),
        headlineUnit: unit === "imperial" ? "gallons paint" : "liters paint",
        headlineLabel: `Finish Paint Needed (${coats} coat${coats > 1 ? "s" : ""})`,
        metrics: [
          {
            label: "Buy Finish Paint",
            value: unit === "imperial" ? `${paintGalBuy} gal` : `${Math.ceil(paintLitersExact)} L`,
            sublabel: "Rounded to full containers",
            primary: true
          },
          {
            label: "Primer Needed",
            value: includePrimer ? unit === "imperial" ? `${fmt(primerGalExact, 1)} gal (${primerGalBuy})` : `${fmt(primerLitersExact, 1)} L` : "None",
            sublabel: includePrimer ? "1 base coat (~300 ft\xB2/gal)" : "Toggle on for bare walls"
          },
          {
            label: "Paintable Area",
            value: unit === "imperial" ? `${fmt(netSqFt, 0)} ft\xB2` : `${fmt(netSqFt * SQFT_TO_SQM, 1)} m\xB2`,
            sublabel: "Per single coat"
          },
          {
            label: "Coverage Rate",
            value: unit === "imperial" ? `${coverageSqFtPerGal} ft\xB2/gal` : `${fmt(coverageSqFtPerGal * SQFT_TO_SQM / GAL_TO_L, 1)} m\xB2/L`,
            sublabel: "Based on wall texture"
          }
        ],
        breakdown: [
          { item: "Total coated surface area", quantity: unit === "imperial" ? `${fmt(netSqFt * coats, 0)} sq ft` : `${fmt(netSqFt * coats * SQFT_TO_SQM, 1)} m\xB2` },
          { item: "5-gallon bucket option", quantity: paintGalBuy >= 5 ? `${Math.floor(paintGalBuy / 5)} \xD7 5-gal + ${paintGalBuy % 5} \xD7 1-gal` : "1-gallon cans recommended" },
          { item: "Metric equivalent (finish)", quantity: `${fmt(paintLitersExact, 1)} liters` }
        ],
        seoSnippet: `${fmt(paintGalExact, 1)} gal paint (${paintGalBuy} to buy)`,
        diagramData: {
          mode,
          length: lengthDisplay,
          height: heightDisplay,
          netSqFt,
          coats,
          includePrimer,
          unit
        }
      };
    },
    formulaTitle: "Paint & Primer Coverage Formulas",
    formulaEquations: [
      "Room Wall Area = 2 \xD7 (Length + Width) \xD7 Height \u2212 (Doors \xD7 21 + Windows \xD7 15)",
      "Finish Gallons = (Paintable Area \xD7 Number of Coats) \xF7 Coverage Rate (ft\xB2/gal)",
      "Liters = Gallons \xD7 3.785  |  Primer Gallons \u2248 Area \xF7 300 ft\xB2/gal"
    ],
    referenceText: [
      "Quality interior latex paints typically cover 350 to 400 square feet per gallon on previously painted smooth drywall. Fresh unpainted drywall, textured orange peel, plaster, or exterior stucco absorb more product, reducing real-world coverage to 250\u2013300 sq ft per gallon.",
      "Always prime bare drywall, patched areas, and drastic dark-to-light color changes first so finish paint dries evenly without flashing or blotchy sheen differences."
    ],
    referenceTable: {
      title: "Paint Coverage by Surface Type",
      headers: ["Surface Condition", "US Coverage", "Metric Coverage", "Primer Recommended?"],
      rows: [
        ["Smooth Painted Wall", "400 sq ft / gal", "9.8 m\xB2 / L", "Spot prime patches"],
        ["Light Texture Drywall", "350 sq ft / gal", "8.6 m\xB2 / L", "Yes for new drywall"],
        ["Brick / Stucco / Block", "250\u2013275 sq ft / gal", "6.1\u20136.7 m\xB2 / L", "Heavy masonry primer"]
      ]
    },
    faqs: [
      {
        question: "How many gallons of paint do I need for a 10\xD712 bedroom?",
        answer: "A 10\xD712 bedroom with 8-foot ceilings has roughly 300 sq ft of paintable wall area after subtracting one door and two windows. Plan on 2 gallons of finish paint for two crisp coats."
      },
      {
        question: "Is 1 gallon of paint enough for two coats?",
        answer: "A single gallon covers 350\u2013400 sq ft total\u2014so it is only enough for two coats in small spaces like powder rooms or hallways under 180 sq ft of wall area."
      },
      {
        question: "How many liters are in a US gallon of paint?",
        answer: "One US gallon equals 3.785 liters (usually rounded up to a 4-liter can internationally)."
      },
      {
        question: "Do paint-and-primer-in-one cans eliminate primer?",
        answer: "They work well for repainting similar shades over clean walls, but bare drywall mud, water stains, glossy trim, and dark color changes still benefit from a dedicated primer."
      }
    ],
    nextSteps: [
      {
        slug: "drywall",
        label: "Drywall Sheet Estimator",
        reason: "Measure rooms and calculate boards before priming."
      },
      {
        slug: "tile-grout",
        label: "Tile & Grout Calculator",
        reason: "Estimate kitchen or bath floor tile coverage."
      }
    ]
  },
  {
    slug: "cubic-yards",
    hub: "interior-finishing",
    name: "Cubic Yards & Square Footage Converter",
    shortName: "Unit Converter",
    tagline: "Instant multi-unit converter for volume, area, depth, and bulk material weight.",
    description: "Quickly convert between cubic yards, cubic meters, cubic feet, square feet, square meters, gallons, and approximate material tonnage.",
    metaTitleBase: "Cubic Yards & Area Converter",
    supportsWaste: false,
    defaultWaste: 0,
    fields: [
      {
        id: "mode",
        labelImperial: "Conversion Mode",
        type: "select",
        defaultValue: "area_depth",
        dimensionType: "none",
        options: [
          { value: "area_depth", labelImperial: "Area \xD7 Depth \u2192 Volume" },
          { value: "direct_vol", labelImperial: "Direct Volume Conversion" }
        ]
      },
      {
        id: "areaSqFt",
        labelImperial: "Surface Area",
        labelMetric: "Surface Area",
        unitImperial: "sq ft",
        unitMetric: "m\xB2",
        type: "number",
        defaultValue: 200,
        dimensionType: "sqft_sqm",
        min: 1,
        step: 10,
        showWhen: (v) => v.mode === "area_depth"
      },
      {
        id: "depth",
        labelImperial: "Depth / Thickness",
        labelMetric: "Depth / Thickness",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 4,
        dimensionType: "in_cm",
        min: 0.25,
        step: 0.5,
        showWhen: (v) => v.mode === "area_depth"
      },
      {
        id: "volumeInput",
        labelImperial: "Volume",
        labelMetric: "Volume",
        unitImperial: "yd\xB3",
        unitMetric: "m\xB3",
        type: "number",
        defaultValue: 5,
        dimensionType: "cuyd_cum",
        min: 0.1,
        step: 0.25,
        showWhen: (v) => v.mode === "direct_vol"
      }
    ],
    calculate: (values, unit) => {
      const mode = str(values.mode, "area_depth");
      let cuYd = 0;
      let areaSqFt = 0;
      let depthIn = 0;
      if (mode === "direct_vol") {
        cuYd = unit === "imperial" ? num(values.volumeInput, 5) : num(values.volumeInput, 3.82) / CUYD_TO_CUM;
        areaSqFt = cuYd * 81;
        depthIn = 4;
      } else {
        areaSqFt = unit === "imperial" ? num(values.areaSqFt, 200) : num(values.areaSqFt, 18.6) / SQFT_TO_SQM;
        depthIn = unit === "imperial" ? num(values.depth, 4) : num(values.depth, 10) / IN_TO_CM;
        cuYd = areaSqFt * (depthIn / 12) / 27;
      }
      const cuFt = cuYd * 27;
      const cuM = cuYd * CUYD_TO_CUM;
      const areaSqM = areaSqFt * SQFT_TO_SQM;
      const liters = cuM * 1e3;
      const gallons = liters / GAL_TO_L;
      return {
        headlineValue: unit === "imperial" ? fmt(cuYd, 2) : fmt(cuM, 2),
        headlineUnit: unit === "imperial" ? "cu yd" : "m\xB3",
        headlineLabel: mode === "area_depth" ? "Calculated Bulk Volume" : "Equivalent Volume",
        metrics: [
          {
            label: "Cubic Feet",
            value: fmt(cuFt, 1),
            sublabel: "27 ft\xB3 = 1 yd\xB3",
            primary: true
          },
          {
            label: unit === "imperial" ? "Cubic Meters" : "Cubic Yards",
            value: unit === "imperial" ? `${fmt(cuM, 2)} m\xB3` : `${fmt(cuYd, 2)} yd\xB3`,
            sublabel: "Cross-system value"
          },
          {
            label: "Liters / Gallons",
            value: unit === "imperial" ? `${fmt(gallons, 0)} gal` : `${fmt(liters, 0)} L`,
            sublabel: unit === "imperial" ? `${fmt(liters, 0)} L` : `${fmt(gallons, 0)} gal`
          },
          {
            label: "Equiv. Gravel Weight",
            value: unit === "imperial" ? `${fmt(cuYd * 1.4, 2)} tons` : `${fmt(cuM * 1.66, 2)} t`,
            sublabel: unit === "imperial" ? "~2,800 lb/yd\xB3 stone" : "~1,660 kg/m\xB3 stone"
          }
        ],
        breakdown: [
          { item: "Surface area equivalent", quantity: `${fmt(areaSqFt, 1)} sq ft (${fmt(areaSqM, 2)} m\xB2)` },
          { item: "Square yards", quantity: `${fmt(areaSqFt / 9, 2)} sq yd` },
          { item: "Concrete wet weight (~4,050 lb/yd\xB3)", quantity: `${fmt(cuYd * 2.025, 2)} US tons` },
          { item: "Topsoil weight (~2,100 lb/yd\xB3)", quantity: `${fmt(cuYd * 1.05, 2)} US tons` },
          { item: "Cubic inches", quantity: `${fmt(cuFt * 1728, 0)} in\xB3` }
        ],
        seoSnippet: `${fmt(cuYd, 2)} yd\xB3 (${fmt(cuM, 2)} m\xB3 \xB7 ${fmt(cuFt, 1)} ft\xB3)`,
        diagramData: {
          mode: "cube",
          cuYd,
          cuM,
          areaSqFt,
          depthIn,
          unit
        }
      };
    },
    formulaTitle: "Multi-Unit Volume & Area Conversion Factors",
    formulaEquations: [
      "1 Cubic Yard = 27 Cubic Feet = 0.7646 Cubic Meters = 201.97 US Gallons",
      "1 Cubic Meter = 1.308 Cubic Yards = 35.315 Cubic Feet = 1,000 Liters",
      "Cubic Yards from Area & Depth = (sq ft \xD7 depth in inches) \xF7 324"
    ],
    referenceText: [
      "Quick jobsite conversions prevent ordering mix-ups when plans list metric dimensions while local quarries sell in cubic yards or US tons. Use 324 as a fast mental-math divisor whenever calculating cubic yards from square feet and inches of depth (27 \xD7 12 = 324).",
      "For example, 100 square feet at 4 inches deep equals (100 \xD7 4) \xF7 324 = 1.23 cubic yards."
    ],
    referenceTable: {
      title: "1 Cubic Yard Coverage by Depth",
      headers: ["Depth", "Coverage (sq ft)", "Coverage (m\xB2)", "Rule of Thumb"],
      rows: [
        ["1 in (2.5 cm)", "324 sq ft", "30.1 m\xB2", "Light dressing"],
        ["2 in (5 cm)", "162 sq ft", "15.1 m\xB2", "Mulch / sand bed"],
        ["3 in (7.6 cm)", "108 sq ft", "10.0 m\xB2", "Walkway gravel"],
        ["4 in (10 cm)", "81 sq ft", "7.5 m\xB2", "Standard concrete slab"],
        ["6 in (15 cm)", "54 sq ft", "5.0 m\xB2", "Driveway sub-base"]
      ]
    },
    faqs: [
      {
        question: "How do you convert square feet to cubic yards?",
        answer: "Multiply square feet by depth in inches, then divide by 324 (or divide by 12 to get feet, multiply by area for cubic feet, and divide by 27)."
      },
      {
        question: "How many cubic feet are in a cubic yard?",
        answer: "There are exactly 27 cubic feet (3 ft \xD7 3 ft \xD7 3 ft) in one cubic yard."
      },
      {
        question: "How many cubic yards are in 1 cubic meter?",
        answer: "One cubic meter equals approximately 1.308 cubic yards."
      },
      {
        question: "Why does weight vary so much between materials?",
        answer: "One cubic yard of hardwood mulch weighs ~700 lbs, topsoil weighs ~2,100 lbs, crushed gravel weighs ~2,800 lbs, and wet concrete weighs ~4,050 lbs."
      }
    ],
    nextSteps: [
      {
        slug: "concrete-slab",
        label: "Concrete Slab Calculator",
        reason: "Convert dimensions straight into concrete bag counts."
      },
      {
        slug: "gravel-mulch",
        label: "Gravel & Mulch Calculator",
        reason: "Calculate exact tonnage using bulk material densities."
      }
    ]
  }
];

// src/lib/calcs/landscaping.ts
var BULK_DENSITY_LBS_PER_YD = {
  crushed_stone: { label: "Crushed Stone (#57 / Base)", lbsPerYd: 2800, kgPerM3: 1660 },
  pea_gravel: { label: "Pea Gravel", lbsPerYd: 2700, kgPerM3: 1600 },
  river_rock: { label: "River Rock", lbsPerYd: 2600, kgPerM3: 1540 },
  decomposed_granite: { label: "Decomposed Granite", lbsPerYd: 3e3, kgPerM3: 1780 },
  hardwood_mulch: { label: "Hardwood Bark Mulch", lbsPerYd: 700, kgPerM3: 415 },
  play_sand: { label: "Washed Sand", lbsPerYd: 2700, kgPerM3: 1600 }
};
var LANDSCAPING_CALCULATORS = [
  {
    slug: "gravel-mulch",
    hub: "landscaping-earthwork",
    name: "Gravel, Crushed Stone & Mulch Calculator",
    shortName: "Gravel & Mulch",
    tagline: "Calculate cubic yards, cubic meters, weight in tons/tonnes, and bag counts.",
    description: "Estimate volume and exact delivery tonnage for driveways, slab sub-bases, French drains, pathways, and garden mulch beds using true material densities.",
    metaTitleBase: "Gravel & Mulch Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "material",
        labelImperial: "Material Type",
        type: "select",
        defaultValue: "crushed_stone",
        dimensionType: "none",
        options: [
          { value: "crushed_stone", labelImperial: "Crushed Stone / Driveway Base (2,800 lb/yd\xB3)", labelMetric: "Crushed Stone (1,660 kg/m\xB3)" },
          { value: "pea_gravel", labelImperial: "Pea Gravel (2,700 lb/yd\xB3)", labelMetric: "Pea Gravel (1,600 kg/m\xB3)" },
          { value: "river_rock", labelImperial: "River Rock (2,600 lb/yd\xB3)", labelMetric: "River Rock (1,540 kg/m\xB3)" },
          { value: "decomposed_granite", labelImperial: "Decomposed Granite (3,000 lb/yd\xB3)", labelMetric: "Decomposed Granite (1,780 kg/m\xB3)" },
          { value: "hardwood_mulch", labelImperial: "Hardwood Mulch (700 lb/yd\xB3)", labelMetric: "Hardwood Mulch (415 kg/m\xB3)" },
          { value: "play_sand", labelImperial: "Washed Sand (2,700 lb/yd\xB3)", labelMetric: "Washed Sand (1,600 kg/m\xB3)" }
        ]
      },
      {
        id: "length",
        labelImperial: "Area Length",
        labelMetric: "Area Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 20,
        dimensionType: "ft_m",
        min: 0.5,
        step: 0.5
      },
      {
        id: "width",
        labelImperial: "Area Width",
        labelMetric: "Area Width",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 12,
        dimensionType: "ft_m",
        min: 0.5,
        step: 0.5
      },
      {
        id: "depth",
        labelImperial: "Material Depth",
        labelMetric: "Material Depth",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 4,
        dimensionType: "in_cm",
        min: 0.5,
        step: 0.5
      },
      {
        id: "pricePerTon",
        labelImperial: "Price per Ton",
        labelMetric: "Price per Tonne",
        unitImperial: "$/ton",
        unitMetric: "$/t",
        type: "number",
        defaultValue: 45,
        dimensionType: "price_ton_tonne",
        min: 0,
        step: 5
      }
    ],
    calculate: (values, unit, wastePct) => {
      const materialKey = str(values.material, "crushed_stone");
      const mat = BULK_DENSITY_LBS_PER_YD[materialKey] ?? BULK_DENSITY_LBS_PER_YD.crushed_stone;
      const lenFt = unit === "imperial" ? num(values.length, 20) : num(values.length, 6.1) / FT_TO_M;
      const widFt = unit === "imperial" ? num(values.width, 12) : num(values.width, 3.66) / FT_TO_M;
      const depthIn = unit === "imperial" ? num(values.depth, 4) : num(values.depth, 10) / IN_TO_CM;
      const pricePerTon = Math.max(0, num(values.pricePerTon, 45));
      const rawCuFt = lenFt * widFt * (depthIn / 12);
      const totalCuFt = rawCuFt * (1 + wastePct / 100);
      const totalCuYd = totalCuFt / 27;
      const totalCuM = totalCuYd * CUYD_TO_CUM;
      const totalLbs = totalCuYd * mat.lbsPerYd;
      const totalUsTons = totalLbs / 2e3;
      const totalMetricTonnes = totalUsTons * US_TON_TO_METRIC_TONNE;
      const isMulch = materialKey === "hardwood_mulch";
      const bagVolCuFt = isMulch ? 2 : 0.5;
      const bagCount = Math.ceil(totalCuFt / bagVolCuFt);
      const estCost = (unit === "imperial" ? totalUsTons : totalMetricTonnes) * pricePerTon;
      return {
        headlineValue: unit === "imperial" ? fmt(totalUsTons, 2) : fmt(totalMetricTonnes, 2),
        headlineUnit: unit === "imperial" ? "US tons" : "tonnes",
        headlineLabel: `Estimated ${mat.label} Weight (+${wastePct}% waste)`,
        metrics: [
          {
            label: "Volume (cu yd)",
            value: fmt(totalCuYd, 2),
            sublabel: `${fmt(totalCuFt, 0)} cu ft`,
            primary: unit === "imperial"
          },
          {
            label: "Volume (m\xB3)",
            value: fmt(totalCuM, 2),
            sublabel: "Metric bulk volume",
            primary: unit === "metric"
          },
          {
            label: isMulch ? "2 cu ft Bags" : "0.5 cu ft Bags",
            value: fmtInt(bagCount),
            sublabel: isMulch ? "Standard mulch bag" : "Standard stone bag"
          },
          {
            label: "Est. Material Cost",
            value: `$${fmt(estCost, 0)}`,
            sublabel: "Excludes delivery fee"
          }
        ],
        breakdown: [
          { item: "Surface area", quantity: unit === "imperial" ? `${fmt(lenFt * widFt, 0)} sq ft` : `${fmt(lenFt * widFt * 0.092903, 1)} m\xB2` },
          { item: "Net volume (uncompacted)", quantity: unit === "imperial" ? `${fmt(rawCuFt / 27, 2)} yd\xB3` : `${fmt(rawCuFt * CUFT_TO_CUM, 2)} m\xB3` },
          { item: "Bulk density used", quantity: unit === "imperial" ? `${mat.lbsPerYd.toLocaleString()} lb/yd\xB3` : `${mat.kgPerM3.toLocaleString()} kg/m\xB3` },
          { item: "Approximate truck load", quantity: totalUsTons <= 1.2 ? "1 pickup bed load" : totalUsTons <= 12 ? "Single dump truck load" : "Multi-load / tandem dump" }
        ],
        seoSnippet: `${fmt(totalCuYd, 2)} yd\xB3 / ${fmt(totalUsTons, 2)} tons`,
        diagramData: {
          mode: "layer",
          length: num(values.length, unit === "imperial" ? 20 : 6.1),
          width: num(values.width, unit === "imperial" ? 12 : 3.66),
          depth: num(values.depth, unit === "imperial" ? 4 : 10),
          label: mat.label,
          unit
        }
      };
    },
    formulaTitle: "Aggregate Volume & Tonnage Formulas",
    formulaEquations: [
      "Cubic Yards = (Length (ft) \xD7 Width (ft) \xD7 Depth (in) \xF7 12) \xF7 27",
      "US Tons = Cubic Yards \xD7 Material Density (lb/yd\xB3) \xF7 2,000",
      "Metric Tonnes = Cubic Meters \xD7 Density (kg/m\xB3) \xF7 1,000",
      "Compaction Allowance = Multiply by 1.10 to 1.15 for driveways & sub-bases"
    ],
    referenceText: [
      "Bulk stone quarries sell aggregate by weight (short tons or metric tonnes), while landscape yards and mulch suppliers usually price by volume (cubic yards or cubic meters). Knowing both values lets you compare quotes accurately.",
      "For compacted gravel driveways and concrete slab sub-bases, add 10% to 15% over theoretical volume because angular crushed stone settles tightly when rolled with a plate compactor. A standard 1-ton dump trailer or full-size pickup holds roughly 0.7 to 1.0 cubic yards of stone safely without overloading suspension."
    ],
    referenceTable: {
      title: "Typical Bulk Material Densities & Depths",
      headers: ["Material", "Density (US)", "Density (Metric)", "Recommended Depth"],
      rows: [
        ["Crushed Stone (#57)", "2,800 lb/yd\xB3 (1.4 t/yd\xB3)", "1,660 kg/m\xB3", "4\u20136 in (Driveway / Sub-base)"],
        ["Pea Gravel", "2,700 lb/yd\xB3 (1.35 t/yd\xB3)", "1,600 kg/m\xB3", "2\u20133 in (Walkways & Patios)"],
        ["River Rock", "2,600 lb/yd\xB3 (1.3 t/yd\xB3)", "1,540 kg/m\xB3", "3\u20134 in (Drainage & Beds)"],
        ["Decomposed Granite", "3,000 lb/yd\xB3 (1.5 t/yd\xB3)", "1,780 kg/m\xB3", "3\u20134 in (Compacted Paths)"],
        ["Hardwood Mulch", "700 lb/yd\xB3 (0.35 t/yd\xB3)", "415 kg/m\xB3", "2\u20133 in (Garden Beds)"]
      ]
    },
    faqs: [
      {
        question: "How many tons is 1 cubic yard of gravel?",
        answer: "One cubic yard of standard crushed stone or driveway gravel weighs approximately 1.4 US tons (2,800 lbs), or about 1.27 metric tonnes."
      },
      {
        question: "How deep should gravel be for a driveway?",
        answer: "Install 4 to 6 inches (10\u201315 cm) of coarse base stone (#2 or road base) topped with 2 to 3 inches of smaller #57 crushed stone over geotextile fabric."
      },
      {
        question: "How many bags of mulch are in a cubic yard?",
        answer: "A cubic yard contains 27 cubic feet, which equals 13.5 standard 2-cubic-foot bags (or 9 bags of 3-cubic-foot mulch)."
      },
      {
        question: "Do I need extra material for compaction?",
        answer: "Yes. Angular crushed stone and decomposed granite compact by roughly 10% to 15% once watered and tamped, so order at least 10% extra."
      }
    ],
    nextSteps: [
      {
        slug: "concrete-slab",
        label: "Concrete Slab Calculator",
        reason: "Size concrete thickness directly over your gravel base."
      },
      {
        slug: "asphalt",
        label: "Asphalt Tonnage Calculator",
        reason: "Compare hot-mix paving tonnage on top of your base."
      }
    ]
  },
  {
    slug: "topsoil-sod",
    hub: "landscaping-earthwork",
    name: "Topsoil & Sod Roll Calculator",
    shortName: "Topsoil & Sod",
    tagline: "Calculate screened topsoil cubic yards and exact sod rolls or pallets needed.",
    description: "Plan lawn renovations and raised beds with instant topsoil volume, 40 lb bag equivalents, and exact turf sod roll and pallet counts.",
    metaTitleBase: "Topsoil & Sod Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "mode",
        labelImperial: "Calculation Mode",
        type: "select",
        defaultValue: "both",
        dimensionType: "none",
        options: [
          { value: "both", labelImperial: "Both Topsoil & Sod" },
          { value: "topsoil", labelImperial: "Topsoil Only" },
          { value: "sod", labelImperial: "Sod Rolls / Pallets Only" }
        ]
      },
      {
        id: "length",
        labelImperial: "Lawn Length",
        labelMetric: "Lawn Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 40,
        dimensionType: "ft_m",
        min: 1,
        step: 1
      },
      {
        id: "width",
        labelImperial: "Lawn Width",
        labelMetric: "Lawn Width",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 25,
        dimensionType: "ft_m",
        min: 1,
        step: 1
      },
      {
        id: "soilDepth",
        labelImperial: "Topsoil Depth",
        labelMetric: "Topsoil Depth",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 4,
        dimensionType: "in_cm",
        min: 1,
        step: 0.5,
        showWhen: (v) => v.mode !== "sod"
      },
      {
        id: "rollSize",
        labelImperial: "Sod Roll Coverage",
        type: "select",
        defaultValue: "10",
        dimensionType: "none",
        showWhen: (v) => v.mode !== "topsoil",
        options: [
          { value: "10", labelImperial: "10 sq ft / roll (2\xD75 ft)", labelMetric: "0.93 m\xB2 / roll" },
          { value: "9", labelImperial: "9 sq ft / roll (1 sq yd)", labelMetric: "0.84 m\xB2 / roll" },
          { value: "16", labelImperial: "16 sq ft / roll (2\xD78 ft)", labelMetric: "1.49 m\xB2 / roll" }
        ]
      }
    ],
    calculate: (values, unit, wastePct) => {
      const mode = str(values.mode, "both");
      const lenFt = unit === "imperial" ? num(values.length, 40) : num(values.length, 12.2) / FT_TO_M;
      const widFt = unit === "imperial" ? num(values.width, 25) : num(values.width, 7.6) / FT_TO_M;
      const depthIn = unit === "imperial" ? num(values.soilDepth, 4) : num(values.soilDepth, 10) / IN_TO_CM;
      const rollSqFt = num(values.rollSize, 10);
      const areaSqFt = lenFt * widFt;
      const areaSqM = areaSqFt * 0.092903;
      const totalAreaWithWaste = areaSqFt * (1 + wastePct / 100);
      const soilCuFt = totalAreaWithWaste * (depthIn / 12);
      const soilCuYd = soilCuFt / 27;
      const soilCuM = soilCuYd * CUYD_TO_CUM;
      const soilBags40 = Math.ceil(soilCuFt / 0.75);
      const sodRolls = Math.ceil(totalAreaWithWaste / rollSqFt);
      const sodPallets = totalAreaWithWaste / 450;
      const headlineValue = mode === "sod" ? fmtInt(sodRolls) : unit === "imperial" ? fmt(soilCuYd, 2) : fmt(soilCuM, 2);
      const headlineUnit = mode === "sod" ? "sod rolls" : unit === "imperial" ? "cu yd" : "m\xB3";
      return {
        headlineValue,
        headlineUnit,
        headlineLabel: mode === "sod" ? `Sod Rolls Needed (+${wastePct}% waste)` : `Screened Topsoil Needed (+${wastePct}% waste)`,
        metrics: [
          {
            label: "Sod Rolls",
            value: mode === "topsoil" ? "\u2014" : fmtInt(sodRolls),
            sublabel: `${rollSqFt} sq ft / roll`,
            primary: mode === "sod"
          },
          {
            label: "Sod Pallets",
            value: mode === "topsoil" ? "\u2014" : fmt(sodPallets, 2),
            sublabel: "450 sq ft / pallet"
          },
          {
            label: "40 lb Soil Bags",
            value: mode === "sod" ? "\u2014" : fmtInt(soilBags40),
            sublabel: "0.75 ft\xB3 / bag"
          },
          {
            label: "Lawn Area",
            value: unit === "imperial" ? `${fmt(areaSqFt, 0)} ft\xB2` : `${fmt(areaSqM, 1)} m\xB2`,
            sublabel: "Net footprint"
          }
        ],
        breakdown: [
          { item: "Lawn footprint (net)", quantity: unit === "imperial" ? `${fmt(areaSqFt, 0)} sq ft` : `${fmt(areaSqM, 1)} m\xB2` },
          { item: "Area with cutting / settling waste", quantity: unit === "imperial" ? `${fmt(totalAreaWithWaste, 0)} sq ft` : `${fmt(totalAreaWithWaste * 0.092903, 1)} m\xB2` },
          { item: "Topsoil weight (dry \u2248 2,100 lb/yd\xB3)", quantity: unit === "imperial" ? `${fmt(soilCuYd * 1.05, 2)} US tons` : `${fmt(soilCuM * 1.25, 2)} tonnes` },
          { item: "Full sod pallets (approx.)", quantity: `${Math.ceil(sodPallets)} pallets to deliver` }
        ],
        seoSnippet: mode === "sod" ? `${fmtInt(sodRolls)} sod rolls` : `${fmt(soilCuYd, 2)} yd\xB3 soil / ${fmtInt(sodRolls)} sod rolls`,
        diagramData: {
          mode: "lawn",
          length: num(values.length, unit === "imperial" ? 40 : 12.2),
          width: num(values.width, unit === "imperial" ? 25 : 7.6),
          depth: num(values.soilDepth, unit === "imperial" ? 4 : 10),
          unit,
          showSod: mode !== "topsoil"
        }
      };
    },
    formulaTitle: "Topsoil & Sod Coverage Formulas",
    formulaEquations: [
      "Topsoil (cu yd) = Length (ft) \xD7 Width (ft) \xD7 (Depth (in) \xF7 12) \xF7 27 \xD7 (1 + Waste %)",
      "Sod Rolls = (Area (sq ft) \xD7 (1 + Waste %)) \xF7 Roll Size (sq ft)",
      "Standard Sod Pallets \u2248 Area (sq ft) \xF7 450 sq ft per pallet"
    ],
    referenceText: [
      "Healthy turf roots need 4 to 6 inches (10\u201315 cm) of screened, loamy topsoil for deep drainage and drought resistance. Avoid spreading soil over compacted clay without tilling the top 2 inches first so roots can bond across layers.",
      "Order sod 5% to 10% over net area on square lawns and 10% to 15% around curved garden beds or trees. Keep pallets shaded and install rolls within 24 hours of delivery to prevent heat stress."
    ],
    referenceTable: {
      title: "Common Turf & Topsoil Coverage Benchmarks",
      headers: ["Application", "Recommended Depth", "1 yd\xB3 Covers", "Typical Pallet Yield"],
      rows: [
        ["Lawn Top-Dressing", "0.5 in (1.3 cm)", "648 sq ft (60 m\xB2)", "\u2014"],
        ["New Lawn Seed / Sod Bed", "4 in (10 cm)", "81 sq ft (7.5 m\xB2)", "450 sq ft (41.8 m\xB2)"],
        ["Raised Vegetable Bed", "8\u201312 in (20\u201330 cm)", "27\u201340 sq ft", "\u2014"]
      ]
    },
    faqs: [
      {
        question: "How many square feet are in a pallet of sod?",
        answer: "Most commercial sod farms cut standard pallets to 450 square feet (50 square yards or about 41.8 m\xB2), typically stacked as 45 rolls of 10 sq ft each."
      },
      {
        question: "How much topsoil do I need for 1,000 square feet?",
        answer: "At a 4-inch depth, 1,000 square feet requires about 12.3 cubic yards (9.4 m\xB3) of topsoil before waste. Add 10% for settling after rolling."
      },
      {
        question: "How much does a cubic yard of topsoil weigh?",
        answer: "Dry screened topsoil weighs roughly 2,000 to 2,200 pounds (about 1.0\u20131.1 US tons) per cubic yard. Wet topsoil can weigh over 2,800 lbs per yard."
      },
      {
        question: "Should I lay sod seams straight or staggered?",
        answer: "Stagger joints in a running-bond brick pattern so water cannot channel down long vertical seams and edges dry out less quickly."
      }
    ],
    nextSteps: [
      {
        slug: "gravel-mulch",
        label: "Mulch & Edging Rock",
        reason: "Calculate gravel or mulch borders surrounding your lawn."
      },
      {
        slug: "fence-post",
        label: "Fence Post Calculator",
        reason: "Estimate perimeter fencing posts, rails, and pickets."
      }
    ]
  },
  {
    slug: "asphalt",
    hub: "landscaping-earthwork",
    name: "Asphalt & Blacktop Tonnage Calculator",
    shortName: "Asphalt",
    tagline: "Estimate compacted hot-mix asphalt tonnage, volume, and sub-base stone.",
    description: "Calculate accurate asphalt paving quantities for residential driveways, parking pads, and commercial lots using hot-mix density and compaction allowance.",
    metaTitleBase: "Asphalt Tonnage Calculator",
    supportsWaste: true,
    defaultWaste: 10,
    fields: [
      {
        id: "length",
        labelImperial: "Driveway Length",
        labelMetric: "Driveway Length",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 40,
        dimensionType: "ft_m",
        min: 1,
        step: 1
      },
      {
        id: "width",
        labelImperial: "Driveway Width",
        labelMetric: "Driveway Width",
        unitImperial: "ft",
        unitMetric: "m",
        type: "number",
        defaultValue: 12,
        dimensionType: "ft_m",
        min: 1,
        step: 0.5
      },
      {
        id: "depth",
        labelImperial: "Compacted Thickness",
        labelMetric: "Compacted Thickness",
        unitImperial: "in",
        unitMetric: "cm",
        type: "number",
        defaultValue: 3,
        dimensionType: "in_cm",
        min: 1,
        max: 12,
        step: 0.5
      },
      {
        id: "pricePerTon",
        labelImperial: "Hot-Mix Price",
        labelMetric: "Hot-Mix Price",
        unitImperial: "$/ton",
        unitMetric: "$/t",
        type: "number",
        defaultValue: 125,
        dimensionType: "price_ton_tonne",
        min: 0,
        step: 5
      }
    ],
    calculate: (values, unit, wastePct) => {
      const lenFt = unit === "imperial" ? num(values.length, 40) : num(values.length, 12.2) / FT_TO_M;
      const widFt = unit === "imperial" ? num(values.width, 12) : num(values.width, 3.66) / FT_TO_M;
      const depthIn = unit === "imperial" ? num(values.depth, 3) : num(values.depth, 7.6) / IN_TO_CM;
      const price = Math.max(0, num(values.pricePerTon, 125));
      const areaSqFt = lenFt * widFt;
      const areaSqM = areaSqFt * 0.092903;
      const rawCuFt = areaSqFt * (depthIn / 12);
      const totalCuFt = rawCuFt * (1 + wastePct / 100);
      const totalCuYd = totalCuFt / 27;
      const totalCuM = totalCuYd * CUYD_TO_CUM;
      const tonsUS = totalCuFt * 145 / 2e3;
      const tonnesMetric = tonsUS * US_TON_TO_METRIC_TONNE;
      const estCost = (unit === "imperial" ? tonsUS : tonnesMetric) * price;
      const baseCuYd = areaSqFt * (6 / 12) / 27 * 1.1;
      return {
        headlineValue: unit === "imperial" ? fmt(tonsUS, 2) : fmt(tonnesMetric, 2),
        headlineUnit: unit === "imperial" ? "US tons" : "tonnes",
        headlineLabel: `Hot-Mix Asphalt Needed (+${wastePct}% allowance)`,
        metrics: [
          {
            label: "Compacted Volume",
            value: unit === "imperial" ? `${fmt(totalCuYd, 2)} yd\xB3` : `${fmt(totalCuM, 2)} m\xB3`,
            sublabel: `${fmt(depthIn, 1)} in (${fmt(depthIn * IN_TO_CM, 1)} cm) thick`,
            primary: true
          },
          {
            label: "Paving Area",
            value: unit === "imperial" ? `${fmt(areaSqFt, 0)} ft\xB2` : `${fmt(areaSqM, 1)} m\xB2`,
            sublabel: "Net footprint"
          },
          {
            label: "Est. Material Cost",
            value: `$${fmt(estCost, 0)}`,
            sublabel: "Hot-mix plant estimate"
          },
          {
            label: "Recommended Base",
            value: unit === "imperial" ? `${fmt(baseCuYd, 1)} yd\xB3` : `${fmt(baseCuYd * CUYD_TO_CUM, 1)} m\xB3`,
            sublabel: "6 in crushed stone base"
          }
        ],
        breakdown: [
          { item: "Hot-mix density basis", quantity: unit === "imperial" ? "145 lb/ft\xB3 (\u2248 110 lb/sq yd per inch)" : "2,322 kg/m\xB3 compacted" },
          {
            item: "Installed weight",
            quantity: unit === "imperial" ? `${fmt(depthIn / 12 * 145, 1)} lb/ft\xB2` : `${fmt(depthIn * IN_TO_CM * 23.22, 1)} kg/m\xB2`
          },
          {
            item: "Recommended tack coat",
            quantity: unit === "imperial" ? `${fmt(areaSqFt / 9 * 0.05, 1)} gal` : `${fmt(areaSqFt / 9 * 0.05 * 3.7854, 1)} L`
          }
        ],
        seoSnippet: `${fmt(tonsUS, 2)} tons hot-mix asphalt`,
        codeAlert: depthIn < 2.5 ? {
          status: "warning",
          text: "Driveways typically require 2.5\u20133 in compacted asphalt over a firm 6\u20138 in aggregate base to avoid rutting."
        } : {
          status: "ok",
          text: "Remember to pave in two lifts when total thickness exceeds 3 in so rollers achieve full bottom-up compaction."
        },
        diagramData: {
          mode: "asphalt",
          length: num(values.length, unit === "imperial" ? 40 : 12.2),
          width: num(values.width, unit === "imperial" ? 12 : 3.66),
          depth: num(values.depth, unit === "imperial" ? 3 : 7.6),
          unit
        }
      };
    },
    formulaTitle: "Hot-Mix Asphalt Tonnage Formulas",
    formulaEquations: [
      "Compacted Volume (ft\xB3) = Length (ft) \xD7 Width (ft) \xD7 (Depth (in) \xF7 12)",
      "US Tons = (Compacted ft\xB3 \xD7 145 lb/ft\xB3) \xF7 2,000 \xD7 (1 + Waste %)",
      "Metric Tonnes = Length (m) \xD7 Width (m) \xD7 Depth (m) \xD7 2.32 t/m\xB3"
    ],
    referenceText: [
      "Asphalt plant tonnage depends on compacted density rather than loose volume. Industry standard hot-mix asphalt compacts to approximately 145 pounds per cubic foot, or about 110 pounds per square yard per inch of thickness.",
      "Always order an extra 5% to 10% for irregular apron flares, low subgrade spots, and paver handwork at garage door thresholds. Sub-base preparation determines pavement lifespan\u2014a 6- to 8-inch compacted crushed stone base keeps frost heave and heavy delivery trucks from cracking the surface."
    ],
    referenceTable: {
      title: "Asphalt Coverage Rates by Compacted Depth",
      headers: ["Compacted Thickness", "Tons per 100 sq ft", "sq ft per US Ton", "Typical Use"],
      rows: [
        ["1.5 in (3.8 cm)", "0.91 tons", "110 sq ft", "Resurfacing overlay"],
        ["2.0 in (5.1 cm)", "1.21 tons", "83 sq ft", "Light residential walkway"],
        ["3.0 in (7.6 cm)", "1.81 tons", "55 sq ft", "Standard residential driveway"],
        ["4.0 in (10.2 cm)", "2.42 tons", "41 sq ft", "Heavy truck / commercial pad"]
      ]
    },
    faqs: [
      {
        question: "How much area does 1 ton of asphalt cover?",
        answer: "At a standard 2-inch compacted depth, 1 US ton covers roughly 83 square feet. At 3 inches thick, 1 ton covers approximately 55 square feet."
      },
      {
        question: "How thick should a residential asphalt driveway be?",
        answer: "Most residential driveways should be paved to 2.5 to 3 inches (6.5\u20137.5 cm) compacted asphalt laid over 6 to 8 inches of compacted crushed gravel base."
      },
      {
        question: "What is the weight of asphalt per cubic yard?",
        answer: "Compacted hot-mix asphalt weighs approximately 3,915 pounds per cubic yard (just under 2 US tons per cubic yard), while loose uncompacted mix is lighter."
      },
      {
        question: "Should asphalt be laid in one lift or two?",
        answer: "For thicknesses above 3 inches, paving in two lifts (a coarser binder course topped by a finer wearing course) produces denser compaction and a smoother finished surface."
      }
    ],
    nextSteps: [
      {
        slug: "gravel-mulch",
        label: "Gravel Sub-Base Calculator",
        reason: "Calculate the 6\u20138 in aggregate base beneath the asphalt."
      },
      {
        slug: "concrete-slab",
        label: "Concrete Driveway Comparison",
        reason: "Compare material quantities against a concrete slab."
      }
    ]
  }
];

// src/lib/calculators.ts
var HUBS = [
  {
    slug: "concrete-masonry",
    name: "Concrete & Masonry",
    shortName: "Concrete",
    description: "Slabs, footings, columns, rebar grids, bricks, CMU blocks, and mortar.",
    longDescription: "Precision estimators for structural concrete pours, reinforcing steel layouts, and block or brick wall assemblies with real-world bag yield tables and waste factors.",
    calculators: ["concrete-slab", "rebar-grid", "brick-block"]
  },
  {
    slug: "landscaping-earthwork",
    name: "Landscaping & Earthwork",
    shortName: "Earthwork",
    description: "Gravel, crushed stone, mulch, topsoil, sod rolls, and asphalt tonnage.",
    longDescription: "Convert area and depth straight into bulk cubic yards, cubic meters, and true delivery tonnage across driveways, patios, lawns, and garden beds.",
    calculators: ["gravel-mulch", "topsoil-sod", "asphalt"]
  },
  {
    slug: "framing-roofing",
    name: "Framing, Roofing & Wood",
    shortName: "Framing",
    description: "Stair stringers, roof pitch & shingles, deck boards, fences, and board feet.",
    longDescription: "Code-aware framing geometry calculators with live SVG diagrams for stair layouts, rafter slopes, decking joists, privacy fences, and lumber volume pricing.",
    calculators: ["stair-stringer", "roof-pitch", "deck-boards", "fence-post", "board-feet"]
  },
  {
    slug: "interior-finishing",
    name: "Interior & Finishing",
    shortName: "Interior",
    description: "Drywall sheets, tile & grout coverage, paint & primer, and unit conversions.",
    longDescription: "Fast finishing takeoffs for room remodels including automatic door/window deductions, tile carton sizing, paint coats, and cross-system unit converters.",
    calculators: ["drywall", "tile-grout", "paint-coverage", "cubic-yards"]
  }
];
var ALL_CALCULATORS = [
  ...CONCRETE_CALCULATORS,
  ...LANDSCAPING_CALCULATORS,
  ...FRAMING_CALCULATORS,
  ...INTERIOR_CALCULATORS
];
var CALCULATOR_MAP = ALL_CALCULATORS.reduce(
  (acc, calc) => {
    acc[calc.slug] = calc;
    return acc;
  },
  {}
);
var HUB_MAP = HUBS.reduce(
  (acc, hub) => {
    acc[hub.slug] = hub;
    return acc;
  },
  {}
);
function getCalculator(slug) {
  return CALCULATOR_MAP[slug];
}
function getHub(slug) {
  return HUB_MAP[slug];
}

// src/lib/morePresets.ts
var EXTRA_PRESETS = [
  // Extra Concrete Slab (US + Metric)
  {
    slug: "concrete-slab",
    presetId: "8x10-shed",
    label: "8\xD710 Shed Slab",
    shortTitle: "8\xD710 Shed (4 in)",
    seoHeading: "8\xD710 Shed Concrete Slab Calculator",
    description: "Concrete cubic yards and 60lb/80lb bag counts for an 8\xD710 ft garden shed or trash-bin pad at 4 in thickness.",
    imperialValues: { shape: "slab", length: 10, width: 8, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "14x14-patio",
    label: "14\xD714 Patio Slab",
    shortTitle: "14\xD714 Patio (4 in)",
    seoHeading: "14\xD714 Concrete Patio Slab Calculator",
    description: "Ready-mix volume, bag count, and estimated material cost for a square 14\xD714 ft backyard patio.",
    imperialValues: { shape: "slab", length: 14, width: 14, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "12x20-carport",
    label: "12\xD720 Carport Slab",
    shortTitle: "12\xD720 Carport (5 in)",
    seoHeading: "12\xD720 Carport Concrete Slab Calculator",
    description: "Single-car 12\xD720 ft \xD7 5 in reinforced parking pad or carport concrete takeoff with 10% overage.",
    imperialValues: { shape: "slab", length: 20, width: 12, thickness: 5, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "18x24-garage",
    label: "18\xD724 Garage Slab",
    shortTitle: "18\xD724 Garage (5 in)",
    seoHeading: "18\xD724 Garage Concrete Slab Calculator",
    description: "Concrete yards and cost estimate for a compact two-car 18\xD724 ft garage slab at 5 in depth.",
    imperialValues: { shape: "slab", length: 24, width: 18, thickness: 5, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "24x30-shop",
    label: "24\xD730 Shop Slab",
    shortTitle: "24\xD730 Shop (6 in)",
    seoHeading: "24\xD730 Workshop Concrete Slab Calculator",
    description: "Heavy-duty 24\xD730 ft \xD7 6 in workshop floor concrete volume for trucks, lifts, and welding equipment.",
    imperialValues: { shape: "slab", length: 30, width: 24, thickness: 6, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "12in-sonotube-pier",
    label: "12\u2033 Sonotube Deck Pier",
    shortTitle: "12\u2033 \xD7 4ft Pier (\xD76)",
    seoHeading: "12-Inch Sonotube Concrete Pier Calculator (6 Piers)",
    description: "Bag and yard count for six 12-inch diameter \xD7 4 ft deep round deck footings with 10% waste.",
    imperialValues: { shape: "column", diameter: 12, height: 4, quantity: 6, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "3x4m-slab",
    label: "3\xD74m Concrete Slab",
    shortTitle: "3\xD74m Slab (10 cm)",
    seoHeading: "3\xD74 Meter Concrete Slab Calculator (10 cm)",
    description: "Metric concrete takeoff in cubic meters and 50 kg bags for a 3m \xD7 4m \xD7 10cm residential patio or shed slab.",
    imperialValues: { shape: "slab", length: 13.12, width: 9.84, thickness: 3.94, quantity: 1, pricePerUnit: 165 },
    defaultUnit: "metric",
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "4x6m-patio",
    label: "4\xD76m Concrete Patio",
    shortTitle: "4\xD76m Patio (10 cm)",
    seoHeading: "4\xD76 Meter Concrete Patio Calculator (m\xB3 & 50kg Bags)",
    description: "Calculate cubic meters and 50 kg cement premix bags for a 24 m\xB2 concrete patio at 10 cm depth.",
    imperialValues: { shape: "slab", length: 19.69, width: 13.12, thickness: 3.94, quantity: 1, pricePerUnit: 165 },
    defaultUnit: "metric",
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "5x6m-garage",
    label: "5\xD76m Garage Slab",
    shortTitle: "5\xD76m Garage (12.5 cm)",
    seoHeading: "5\xD76 Meter Garage Concrete Calculator (m\xB3 & 50kg Bags)",
    description: "Metric garage slab volume for a 30 m\xB2 parking floor at 12.5 cm (5 in) structural depth.",
    imperialValues: { shape: "slab", length: 19.69, width: 16.4, thickness: 4.92, quantity: 1, pricePerUnit: 165 },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Rebar Grid
  {
    slug: "rebar-grid",
    presetId: "12x16-16in",
    label: "12\xD716 Rebar Grid (16\u2033)",
    shortTitle: "12\xD716 @ 16\u2033 O.C.",
    seoHeading: "12\xD716 Concrete Slab Rebar Calculator",
    description: "Linear feet, 20-ft bars, tie wires, and chairs for a 12\xD716 patio slab using #4 rebar at 16\u2033 centers.",
    imperialValues: { length: 16, width: 12, spacing: "16", barSize: "4", edgeClearance: 3 },
    wastePct: 10
  },
  {
    slug: "rebar-grid",
    presetId: "30x40-12in",
    label: "30\xD740 Shop Rebar Grid",
    shortTitle: "30\xD740 @ 12\u2033 O.C.",
    seoHeading: "30\xD740 Shop Slab Rebar Grid Calculator",
    description: "Full reinforcement steel schedule and estimated tonnage for a 30\xD740 workshop slab at 12\u2033 O.C.",
    imperialValues: { length: 40, width: 30, spacing: "12", barSize: "4", edgeClearance: 3 },
    wastePct: 10
  },
  {
    slug: "rebar-grid",
    presetId: "5x6m-300mm",
    label: "5\xD76m Rebar Grid (300mm)",
    shortTitle: "5\xD76m @ 300mm",
    seoHeading: "5\xD76 Meter Rebar Steel Calculator (12mm Bar)",
    description: "Metric rebar steel takeoff in linear meters, 6m stock bars, and kg weight for a 30 m\xB2 slab.",
    imperialValues: { length: 19.69, width: 16.4, spacing: "12", barSize: "4", edgeClearance: 3 },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Brick & Block
  {
    slug: "brick-block",
    presetId: "30x6-block-wall",
    label: "30\xD76 Block Wall",
    shortTitle: "30\xD76 CMU Wall",
    seoHeading: "30\xD76 Cinder Block Wall Calculator",
    description: "Exact 8\xD78\xD716 CMU blocks and 80 lb mortar bags for a 30 ft \xD7 6 ft retaining or boundary wall.",
    imperialValues: { unitType: "cmu_8", wallLength: 30, wallHeight: 6, deductArea: 0, wythes: "1" },
    wastePct: 10
  },
  {
    slug: "brick-block",
    presetId: "100ft-perimeter-cmu",
    label: "100 ft Boundary Block Wall",
    shortTitle: "100\xD76 CMU Wall",
    seoHeading: "100 ft Concrete Block Boundary Wall Calculator",
    description: "Full masonry takeoff for a 100 ft long \xD7 6 ft tall single-wythe cinder block perimeter wall.",
    imperialValues: { unitType: "cmu_8", wallLength: 100, wallHeight: 6, deductArea: 0, wythes: "1" },
    wastePct: 10
  },
  {
    slug: "brick-block",
    presetId: "10x3m-brick-wall",
    label: "10\xD73m Metric Brick Wall",
    shortTitle: "10\xD73m Brick Wall",
    seoHeading: "10\xD73 Meter Brick & Mortar Calculator (50kg Bags)",
    description: "Metric brick count and 50 kg mortar bag estimate for a 30 m\xB2 boundary or house wall.",
    imperialValues: { unitType: "brick_std", wallLength: 32.81, wallHeight: 9.84, deductArea: 0, wythes: "1" },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Gravel & Mulch
  {
    slug: "gravel-mulch",
    presetId: "20x30-gravel-pad",
    label: "20\xD730 Gravel Parking Pad",
    shortTitle: "Pad (20\xD730 \xD7 4\u2033)",
    seoHeading: "20\xD730 Crushed Stone Parking Pad Calculator",
    description: "Tons and cubic yards of #57 crushed stone needed for a 600 sq ft RV or vehicle parking pad.",
    imperialValues: { material: "crushed_stone", length: 30, width: 20, depth: 4, pricePerTon: 45 },
    wastePct: 10
  },
  {
    slug: "gravel-mulch",
    presetId: "50ft-walkway-gravel",
    label: "50\xD73 Gravel Walkway",
    shortTitle: "Walkway (50\xD73)",
    seoHeading: "50 ft Pea Gravel Walkway Calculator",
    description: "Calculate pea gravel volume, weight in tons, and 0.5 cu ft bag count for a 50\xD73 ft garden path.",
    imperialValues: { material: "pea_gravel", length: 50, width: 3, depth: 2.5, pricePerTon: 50 },
    wastePct: 10
  },
  {
    slug: "gravel-mulch",
    presetId: "500sqft-mulch",
    label: "500 Sq Ft Mulch Bed",
    shortTitle: "Mulch (500 ft\xB2)",
    seoHeading: "500 Sq Ft Hardwood Mulch Calculator (3 in Deep)",
    description: "Cubic yards and 2 cu ft bag count to mulch 500 sq ft of landscaping beds at 3 in depth.",
    imperialValues: { material: "hardwood_mulch", length: 25, width: 20, depth: 3, pricePerTon: 40 },
    wastePct: 10
  },
  {
    slug: "gravel-mulch",
    presetId: "4x10m-driveway",
    label: "4\xD710m Metric Gravel Driveway",
    shortTitle: "4\xD710m Stone (10cm)",
    seoHeading: "4\xD710 Meter Crushed Gravel Calculator (Tonnes & m\xB3)",
    description: "Calculate crushed stone volume in m\xB3 and metric tonnes for a 40 m\xB2 driveway base at 10 cm depth.",
    imperialValues: { material: "crushed_stone", length: 32.81, width: 13.12, depth: 3.94, pricePerTon: 45 },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Topsoil & Sod
  {
    slug: "topsoil-sod",
    presetId: "4x8-raised-bed",
    label: "4\xD78 Raised Garden Bed",
    shortTitle: "4\xD78 Raised Bed",
    seoHeading: "4\xD78 Raised Garden Bed Soil Calculator (12 in)",
    description: "Exact cubic yards and 40 lb bags of screened topsoil to fill a standard 4\xD78 ft \xD7 12 in raised bed.",
    imperialValues: { mode: "topsoil", length: 8, width: 4, soilDepth: 12, rollSize: "10" },
    wastePct: 5
  },
  {
    slug: "topsoil-sod",
    presetId: "5000sqft-sod",
    label: "5,000 Sq Ft Sod Yard",
    shortTitle: "5,000 ft\xB2 Lawn",
    seoHeading: "5,000 Sq Ft Sod Pallet & Topsoil Calculator",
    description: "Exact sod pallet count and topsoil volume required for turfing a large 100\xD750 ft lawn.",
    imperialValues: { mode: "sod", length: 100, width: 50, soilDepth: 4, rollSize: "10" },
    wastePct: 10
  },
  {
    slug: "topsoil-sod",
    presetId: "100sqm-lawn",
    label: "100 m\xB2 Metric Lawn",
    shortTitle: "100 m\xB2 Lawn",
    seoHeading: "100 Sq Meter Topsoil & Turf Calculator",
    description: "Cubic meters of topsoil and turf roll estimate for a 10m \xD7 10m residential lawn.",
    imperialValues: { mode: "both", length: 32.81, width: 32.81, soilDepth: 3.94, rollSize: "10" },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Asphalt
  {
    slug: "asphalt",
    presetId: "10x50-driveway",
    label: "10\xD750 Asphalt Driveway",
    shortTitle: "10\xD750 Driveway",
    seoHeading: "10\xD750 Asphalt Driveway Tonnage Calculator",
    description: "Hot-mix asphalt tonnage and recommended 6 in gravel base for a 500 sq ft residential driveway.",
    imperialValues: { length: 50, width: 10, depth: 3, pricePerTon: 125 },
    wastePct: 10
  },
  {
    slug: "asphalt",
    presetId: "20x20-asphalt",
    label: "20\xD720 Asphalt Pad",
    shortTitle: "20\xD720 Pad (3 in)",
    seoHeading: "20\xD720 Asphalt Parking Pad Calculator",
    description: "Calculate compacted blacktop tonnage and volume for a 400 sq ft two-car paving pad.",
    imperialValues: { length: 20, width: 20, depth: 3, pricePerTon: 125 },
    wastePct: 10
  },
  {
    slug: "asphalt",
    presetId: "4x15m-driveway",
    label: "4\xD715m Metric Asphalt",
    shortTitle: "4\xD715m (7.5 cm)",
    seoHeading: "4\xD715 Meter Asphalt Tonnage Calculator (Tonnes)",
    description: "Hot-mix asphalt metric tonnes for a 60 m\xB2 driveway paved at 7.5 cm compacted thickness.",
    imperialValues: { length: 49.21, width: 13.12, depth: 2.95, pricePerTon: 125 },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Stair Stringer
  {
    slug: "stair-stringer",
    presetId: "deck-3ft-rise",
    label: "3-Foot Deck Stairs",
    shortTitle: "3 ft Deck (36 in)",
    seoHeading: "3-Foot Deck Stair Stringer Calculator",
    description: "Step count, riser height, and stringer length for a low 36 in deck drop to grade.",
    imperialValues: { totalRise: 36, targetRiser: 7.25, treadDepth: 10.5, stairWidth: 36 }
  },
  {
    slug: "stair-stringer",
    presetId: "11-foot-ceiling",
    label: "11-Foot Ceiling Stairs",
    shortTitle: "11 ft Rise (132 in)",
    seoHeading: "11-Foot Ceiling Stair Stringer Calculator",
    description: "IRC-checked stair layout for tall 132 in floor-to-floor residential spaces.",
    imperialValues: { totalRise: 132, targetRiser: 7.5, treadDepth: 10.5, stairWidth: 36 }
  },
  {
    slug: "stair-stringer",
    presetId: "3m-ceiling-stairs",
    label: "3m Floor-to-Floor Stairs",
    shortTitle: "3.0m Rise (Metric)",
    seoHeading: "3 Meter Floor-to-Floor Staircase Calculator",
    description: "Metric stair risers, treads, going run, and stringer length for a standard 300 cm story height.",
    imperialValues: { totalRise: 118.11, targetRiser: 7.48, treadDepth: 10.63, stairWidth: 39.37 },
    defaultUnit: "metric"
  },
  // Extra Roof Pitch
  {
    slug: "roof-pitch",
    presetId: "10x16-shed-roof",
    label: "5/12 Shed Roof (10\xD716)",
    shortTitle: "5/12 Shed (10\xD716)",
    seoHeading: "10\xD716 Shed Roof Pitch & Shingle Calculator",
    description: "Rafter length, roof area, and shingle bundle count for a 10\xD716 backyard shed at 5/12 slope.",
    imperialValues: { buildingWidth: 10, ridgeLength: 16, pitch: "5", overhang: 8, rafterSpacing: "24" },
    wastePct: 10
  },
  {
    slug: "roof-pitch",
    presetId: "30x40-barn-roof",
    label: "6/12 Barn Roof (30\xD740)",
    shortTitle: "6/12 Barn (30\xD740)",
    seoHeading: "30\xD740 Pole Barn Roof & Shingle Calculator",
    description: "Full framing rafter length, roofing squares, and bundle count for a 30\xD740 structure at 6/12 pitch.",
    imperialValues: { buildingWidth: 30, ridgeLength: 40, pitch: "6", overhang: 12, rafterSpacing: "24" },
    wastePct: 10
  },
  {
    slug: "roof-pitch",
    presetId: "8x12m-gable-roof",
    label: "8\xD712m Metric Gable Roof",
    shortTitle: "8\xD712m (6/12)",
    seoHeading: "8\xD712 Meter Roof Area & Rafter Calculator",
    description: "Metric rafter length in meters and total pitched roof area in m\xB2 for an 8\xD712m house footprint.",
    imperialValues: { buildingWidth: 26.25, ridgeLength: 39.37, pitch: "6", overhang: 11.81, rafterSpacing: "24" },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Deck Boards
  {
    slug: "deck-boards",
    presetId: "14x16",
    label: "14\xD716 Deck Boards",
    shortTitle: "14\xD716 Deck",
    seoHeading: "14\xD716 Deck Board & Joist Calculator",
    description: "Complete 5/4\xD76 board count, framing joists, and screw quantities for a 224 sq ft deck.",
    imperialValues: { length: 16, width: 14, boardWidth: "5.5", gap: "0.125", joistSpacing: "16" },
    wastePct: 10
  },
  {
    slug: "deck-boards",
    presetId: "20x20",
    label: "20\xD720 Deck Boards",
    shortTitle: "20\xD720 Deck",
    seoHeading: "20\xD720 Deck Material & Joist Calculator",
    description: "Estimate lumber boards, 16\u2033 O.C. joists, and hidden fasteners for a large 400 sq ft deck.",
    imperialValues: { length: 20, width: 20, boardWidth: "5.5", gap: "0.125", joistSpacing: "16" },
    wastePct: 10
  },
  {
    slug: "deck-boards",
    presetId: "4x5m-deck",
    label: "4\xD75m Metric Timber Deck",
    shortTitle: "4\xD75m Deck (140mm)",
    seoHeading: "4\xD75 Meter Decking Board Calculator (140mm Boards)",
    description: "Metric decking board count, linear meters, joists, and screw estimate for a 20 m\xB2 timber deck.",
    imperialValues: { length: 16.4, width: 13.12, boardWidth: "5.5", gap: "0.125", joistSpacing: "16" },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Fence Post
  {
    slug: "fence-post",
    presetId: "60ft-side-yard",
    label: "60 ft Side-Yard Fence",
    shortTitle: "60 ft Fence",
    seoHeading: "60 ft Wood Privacy Fence Calculator",
    description: "Posts, rails, pickets, and concrete bag counts for a 60 linear ft side-yard fence section.",
    imperialValues: { fenceLength: 60, postSpacing: "8", railsPerBay: "3", picketWidth: 5.5, picketGap: 0, bagsPerHole: "2" },
    wastePct: 5
  },
  {
    slug: "fence-post",
    presetId: "250ft-backyard",
    label: "250 ft Backyard Fence",
    shortTitle: "250 ft Backyard",
    seoHeading: "250 ft Backyard Privacy Fence Calculator",
    description: "Full material list for enclosing a 250 ft residential yard using 8 ft bays and 5.5\u2033 pickets.",
    imperialValues: { fenceLength: 250, postSpacing: "8", railsPerBay: "3", picketWidth: 5.5, picketGap: 0, bagsPerHole: "2" },
    wastePct: 5
  },
  {
    slug: "fence-post",
    presetId: "30m-boundary-fence",
    label: "30m Metric Fence Run",
    shortTitle: "30m Fence (Metric)",
    seoHeading: "30 Meter Timber Fence Material Calculator",
    description: "Posts, rails, pickets, and post-hole concrete bags for a 30 m boundary fence.",
    imperialValues: { fenceLength: 98.43, postSpacing: "8", railsPerBay: "3", picketWidth: 5.5, picketGap: 0, bagsPerHole: "2" },
    defaultUnit: "metric",
    wastePct: 5
  },
  // Extra Board Feet
  {
    slug: "board-feet",
    presetId: "4x4x8-posts",
    label: "4\xD74\xD78 Fence / Deck Posts",
    shortTitle: "4\xD74\xD78 (12 pcs)",
    seoHeading: "4\xD74\xD78 Lumber Board Feet Calculator",
    description: "Exact board foot volume and cost estimate for twelve 4\xD74\xD78 treated timber posts.",
    imperialValues: { thickness: 4, width: 4, length: 8, quantity: 12, pricePerUnit: 2.2 },
    wastePct: 5
  },
  {
    slug: "board-feet",
    presetId: "2x8x16-joists",
    label: "2\xD78\xD716 Floor Joists",
    shortTitle: "2\xD78\xD716 (15 pcs)",
    seoHeading: "2\xD78\xD716 Joist Board Feet Calculator",
    description: "Calculate total board feet, cubic feet, and price for fifteen 2\xD78\xD716 framing joists.",
    imperialValues: { thickness: 2, width: 8, length: 16, quantity: 15, pricePerUnit: 1.65 },
    wastePct: 10
  },
  // Extra Drywall
  {
    slug: "drywall",
    presetId: "14x16-master",
    label: "14\xD716 Master Bedroom Drywall",
    shortTitle: "14\xD716 Bedroom",
    seoHeading: "14\xD716 Bedroom Drywall Sheet Calculator",
    description: "4\xD78 drywall sheet count, joint compound buckets, tape, and screws for a 14\xD716 room.",
    imperialValues: { roomLength: 16, roomWidth: 14, wallHeight: 8, includeCeiling: true, doors: 2, windows: 2, sheetSize: "32" },
    wastePct: 10
  },
  {
    slug: "drywall",
    presetId: "12x20-basement",
    label: "12\xD720 Basement Finish",
    shortTitle: "12\xD720 Basement",
    seoHeading: "12\xD720 Basement Drywall Estimator",
    description: "Complete drywall takeoff including ceiling coverage for finishing a 12\xD720 basement room.",
    imperialValues: { roomLength: 20, roomWidth: 12, wallHeight: 8, includeCeiling: true, doors: 1, windows: 1, sheetSize: "32" },
    wastePct: 10
  },
  {
    slug: "drywall",
    presetId: "4x5m-room-drywall",
    label: "4\xD75m Metric Room Drywall",
    shortTitle: "4\xD75m Room (m\xB2)",
    seoHeading: "4\xD75 Meter Drywall / Gypsum Board Calculator",
    description: "Gypsum board sheet count, joint compound, and screws for a 20 m\xB2 interior room with 2.6m ceiling.",
    imperialValues: { roomLength: 16.4, roomWidth: 13.12, wallHeight: 8.53, includeCeiling: true, doors: 1, windows: 1, sheetSize: "32" },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Tile & Grout
  {
    slug: "tile-grout",
    presetId: "8x10-bathroom",
    label: "8\xD710 Bathroom Tile",
    shortTitle: "8\xD710 Bath (12\xD724)",
    seoHeading: "8\xD710 Bathroom Tile & Grout Calculator",
    description: "12\xD724 porcelain tile boxes, grout weight, and thinset bags for an 80 sq ft bathroom remodel.",
    imperialValues: { length: 10, width: 8, tileSize: "12x24", sqFtPerBox: 15, groutJoint: "0.125" },
    wastePct: 15
  },
  {
    slug: "tile-grout",
    presetId: "12x16-living-tile",
    label: "12\xD716 Living Room Tile",
    shortTitle: "12\xD716 (24\xD724)",
    seoHeading: "12\xD716 Large-Format 24\xD724 Tile Calculator",
    description: "Boxes of 24\xD724 floor tile, grout bags, and thinset mortar for a 192 sq ft living area.",
    imperialValues: { length: 16, width: 12, tileSize: "24x24", sqFtPerBox: 16, groutJoint: "0.125" },
    wastePct: 10
  },
  {
    slug: "tile-grout",
    presetId: "100sqm-tile",
    label: "100 m\xB2 Floor Tile (600\xD7600mm)",
    shortTitle: "100 m\xB2 (600mm)",
    seoHeading: "100 Sq Meter Floor Tile & Grout Calculator (600\xD7600mm)",
    description: "Metric porcelain tile count, boxes, kg grout, and thinset mortar estimate for a 10\xD710m floor.",
    imperialValues: { length: 32.81, width: 32.81, tileSize: "24x24", sqFtPerBox: 15.5, groutJoint: "0.125" },
    defaultUnit: "metric",
    wastePct: 10
  },
  // Extra Paint Coverage
  {
    slug: "paint-coverage",
    presetId: "12x14-bedroom",
    label: "12\xD714 Bedroom Paint",
    shortTitle: "12\xD714 Bedroom",
    seoHeading: "12\xD714 Bedroom Paint & Primer Calculator",
    description: "Calculate gallons of interior wall paint and primer for two coats in a 12\xD714 bedroom.",
    imperialValues: { mode: "room", length: 14, width: 12, height: 8, coats: "2", texture: "350", includePrimer: true, doors: 1, windows: 2 }
  },
  {
    slug: "paint-coverage",
    presetId: "2000sqft-interior",
    label: "2,000 Sq Ft House Interior",
    shortTitle: "2,000 ft\xB2 Interior",
    seoHeading: "2,000 Sq Ft Interior House Paint Calculator",
    description: "Total finish paint and primer estimate for repainting 2,000 sq ft of wall area with two coats.",
    imperialValues: { mode: "area", directArea: 2e3, coats: "2", texture: "350", includePrimer: true }
  },
  {
    slug: "paint-coverage",
    presetId: "4x4m-room-paint",
    label: "4\xD74m Metric Room Paint",
    shortTitle: "4\xD74m Room (Liters)",
    seoHeading: "4\xD74 Meter Room Paint Calculator (Liters & Primer)",
    description: "Exact liters of primer and two-coat interior emulsion paint for a 4m \xD7 4m \xD7 2.8m room.",
    imperialValues: { mode: "room", length: 13.12, width: 13.12, height: 9.19, coats: "2", texture: "350", includePrimer: true, doors: 1, windows: 1 },
    defaultUnit: "metric"
  },
  // Extra Cubic Yards
  {
    slug: "cubic-yards",
    presetId: "250-sqft-3in",
    label: "250 Sq Ft @ 3\u2033 Deep",
    shortTitle: "250 ft\xB2 \xD7 3 in",
    seoHeading: "250 Sq Ft at 3 Inches to Cubic Yards Converter",
    description: "Convert 250 sq ft at 3 in depth into exact cubic yards, cubic meters, cubic feet, and gravel tons.",
    imperialValues: { mode: "area_depth", areaSqFt: 250, depth: 3, volumeInput: 2.31 }
  },
  {
    slug: "cubic-yards",
    presetId: "1000-sqft-4in",
    label: "1,000 Sq Ft @ 4\u2033 Deep",
    shortTitle: "1,000 ft\xB2 \xD7 4 in",
    seoHeading: "1,000 Sq Ft at 4 Inches to Cubic Yards Converter",
    description: "Instant conversion of 1,000 sq ft at 4 in thickness into cubic yards, m\xB3, and equivalent material weight.",
    imperialValues: { mode: "area_depth", areaSqFt: 1e3, depth: 4, volumeInput: 12.35 }
  }
];

// src/lib/presets.ts
var CORE_PRESETS = [
  // Concrete Slab (8 presets)
  {
    slug: "concrete-slab",
    presetId: "10x10",
    label: "10\xD710 Concrete Slab",
    shortTitle: "10\xD710 Slab (4 in)",
    seoHeading: "10\xD710 Concrete Slab Calculator",
    description: "Pre-filled estimate for a standard 10 ft \xD7 10 ft \xD7 4 in patio, shed base, or HVAC pad with 10% waste included.",
    imperialValues: { shape: "slab", length: 10, width: 10, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "10x12",
    label: "10\xD712 Concrete Slab",
    shortTitle: "10\xD712 Slab (4 in)",
    seoHeading: "10\xD712 Concrete Slab Calculator",
    description: "Exact cubic yards, 60lb/80lb bags, and 50kg metric bags for a 10\xD712 ft backyard patio or utility shed slab.",
    imperialValues: { shape: "slab", length: 10, width: 12, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "12x12",
    label: "12\xD712 Concrete Slab",
    shortTitle: "12\xD712 Patio (4 in)",
    seoHeading: "12\xD712 Concrete Slab Calculator",
    description: "Calculate ready-mix volume and bag counts for a square 12 ft \xD7 12 ft \xD7 4 in patio or pergola slab.",
    imperialValues: { shape: "slab", length: 12, width: 12, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "12x16",
    label: "12\xD716 Concrete Slab",
    shortTitle: "12\xD716 Slab (4 in)",
    seoHeading: "12\xD716 Concrete Slab Calculator",
    description: "Pre-calculated concrete takeoff for a 12\xD716 ft outdoor dining patio or workshop shed foundation.",
    imperialValues: { shape: "slab", length: 12, width: 16, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "16x20",
    label: "16\xD720 Concrete Slab",
    shortTitle: "16\xD720 Slab (4 in)",
    seoHeading: "16\xD720 Concrete Slab Calculator",
    description: "Concrete cubic yardage and cost estimate for a 16\xD720 ft detached studio or large patio.",
    imperialValues: { shape: "slab", length: 16, width: 20, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "20x20",
    label: "20\xD720 Concrete Slab",
    shortTitle: "20\xD720 Slab (4 in)",
    seoHeading: "20\xD720 Concrete Slab Calculator",
    description: "Material takeoff for a 20\xD720 ft two-car carport, patio, or light garage concrete slab at 4 in thickness.",
    imperialValues: { shape: "slab", length: 20, width: 20, thickness: 4, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "24x24-garage",
    label: "24\xD724 Garage Slab",
    shortTitle: "24\xD724 Garage (5 in)",
    seoHeading: "24\xD724 Garage Concrete Slab Calculator",
    description: "Heavy-duty 24\xD724 ft residential garage slab poured 5 in thick for passenger vehicles and tool storage.",
    imperialValues: { shape: "slab", length: 24, width: 24, thickness: 5, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  {
    slug: "concrete-slab",
    presetId: "30x40-shop",
    label: "30\xD740 Shop Slab",
    shortTitle: "30\xD740 Shop (6 in)",
    seoHeading: "30\xD740 Pole Barn / Shop Concrete Calculator",
    description: "Commercial-grade 30\xD740 ft \xD7 6 in workshop concrete volume for vehicle lifts and heavy equipment.",
    imperialValues: { shape: "slab", length: 30, width: 40, thickness: 6, quantity: 1, pricePerUnit: 165 },
    wastePct: 10
  },
  // Rebar Grid (3 presets)
  {
    slug: "rebar-grid",
    presetId: "10x10-12in",
    label: "10\xD710 Rebar Grid (12\u2033)",
    shortTitle: "10\xD710 @ 12\u2033 O.C.",
    seoHeading: "10\xD710 Rebar Grid Calculator (12\u2033 Spacing)",
    description: "Total #4 rebar linear footage, 20-ft bars, tie wires, and chairs for a 10\xD710 slab at 12 in on center.",
    imperialValues: { length: 10, width: 10, spacing: "12", barSize: "4", edgeClearance: 3 },
    wastePct: 10
  },
  {
    slug: "rebar-grid",
    presetId: "20x20-16in",
    label: "20\xD720 Rebar Grid (16\u2033)",
    shortTitle: "20\xD720 @ 16\u2033 O.C.",
    seoHeading: "20\xD720 Rebar Grid Calculator (16\u2033 Spacing)",
    description: "Reinforcement takeoff for a 20\xD720 residential slab using #4 rebar spaced 16 in on center.",
    imperialValues: { length: 20, width: 20, spacing: "16", barSize: "4", edgeClearance: 3 },
    wastePct: 10
  },
  {
    slug: "rebar-grid",
    presetId: "24x24-12in",
    label: "24\xD724 Garage Rebar",
    shortTitle: "24\xD724 @ 12\u2033 O.C.",
    seoHeading: "24\xD724 Garage Rebar Grid Calculator",
    description: "Steel reinforcement grid count for a 24\xD724 garage floor at 12 in centers with 3 in perimeter clearance.",
    imperialValues: { length: 24, width: 24, spacing: "12", barSize: "4", edgeClearance: 3 },
    wastePct: 10
  },
  // Brick & Block (3 presets)
  {
    slug: "brick-block",
    presetId: "10ft-wall",
    label: "10\xD76 Block Wall",
    shortTitle: "10\xD76 CMU Wall",
    seoHeading: "10\xD76 Cinder Block Wall Calculator",
    description: "Exact 8\xD78\xD716 CMU blocks and 80lb mortar bags for a 10 ft long \xD7 6 ft tall privacy or knee wall.",
    imperialValues: { unitType: "cmu_8", wallLength: 10, wallHeight: 6, deductArea: 0, wythes: "1" },
    wastePct: 10
  },
  {
    slug: "brick-block",
    presetId: "20x6-block-wall",
    label: "20\xD76 Block Wall",
    shortTitle: "20\xD76 CMU Wall",
    seoHeading: "20\xD76 Cinder Block Wall Calculator",
    description: "Calculate blocks, courses, and mortar bags for a 20 ft \xD7 6 ft single-wythe CMU wall.",
    imperialValues: { unitType: "cmu_8", wallLength: 20, wallHeight: 6, deductArea: 0, wythes: "1" },
    wastePct: 10
  },
  {
    slug: "brick-block",
    presetId: "50x6-brick-wall",
    label: "50\xD76 Brick Wall",
    shortTitle: "50\xD76 Brick Wall",
    seoHeading: "50\xD76 Standard Brick Wall Calculator",
    description: "Standard US brick and mortar estimate for a 50 ft long \xD7 6 ft high garden or perimeter wall.",
    imperialValues: { unitType: "brick_std", wallLength: 50, wallHeight: 6, deductArea: 0, wythes: "1" },
    wastePct: 10
  },
  // Gravel & Mulch (4 presets)
  {
    slug: "gravel-mulch",
    presetId: "driveway",
    label: "12\xD740 Gravel Driveway",
    shortTitle: "Driveway (12\xD740)",
    seoHeading: "Gravel Driveway Calculator (12\xD740 ft)",
    description: "Crushed stone tonnage and cubic yards for a standard 40 ft single-lane driveway at 4 in compacted depth.",
    imperialValues: { material: "crushed_stone", length: 40, width: 12, depth: 4, pricePerTon: 45 },
    wastePct: 10
  },
  {
    slug: "gravel-mulch",
    presetId: "12x24-patio",
    label: "12\xD724 Pea Gravel Patio",
    shortTitle: "Patio (12\xD724)",
    seoHeading: "12\xD724 Pea Gravel Patio Calculator",
    description: "Volume, tons, and 0.5 cu ft bag count for a 12\xD724 ft pea gravel seating area at 3 in depth.",
    imperialValues: { material: "pea_gravel", length: 24, width: 12, depth: 3, pricePerTon: 50 },
    wastePct: 10
  },
  {
    slug: "gravel-mulch",
    presetId: "garden-bed-100sqft",
    label: "10\xD710 Mulch Bed",
    shortTitle: "Mulch Bed (100 ft\xB2)",
    seoHeading: "100 Sq Ft Hardwood Mulch Calculator",
    description: "Cubic yards and 2 cu ft mulch bags for covering a 100 sq ft planting bed at 3 in depth.",
    imperialValues: { material: "hardwood_mulch", length: 10, width: 10, depth: 3, pricePerTon: 40 },
    wastePct: 10
  },
  {
    slug: "gravel-mulch",
    presetId: "french-drain",
    label: "50 ft French Drain Stone",
    shortTitle: "French Drain (50 ft)",
    seoHeading: "50 ft French Drain Gravel Calculator",
    description: "River rock or washed stone volume for a 50 ft long \xD7 1.5 ft wide \xD7 18 in deep drainage trench.",
    imperialValues: { material: "river_rock", length: 50, width: 1.5, depth: 18, pricePerTon: 55 },
    wastePct: 10
  },
  // Topsoil & Sod (3 presets)
  {
    slug: "topsoil-sod",
    presetId: "500sqft-lawn",
    label: "500 Sq Ft Lawn",
    shortTitle: "500 ft\xB2 Lawn",
    seoHeading: "500 Sq Ft Topsoil & Sod Calculator",
    description: "Soil cubic yards and exact sod rolls needed to renovate a 25\xD720 ft (500 sq ft) lawn.",
    imperialValues: { mode: "both", length: 25, width: 20, soilDepth: 4, rollSize: "10" },
    wastePct: 10
  },
  {
    slug: "topsoil-sod",
    presetId: "1000sqft-yard",
    label: "1,000 Sq Ft Yard",
    shortTitle: "1,000 ft\xB2 Yard",
    seoHeading: "1,000 Sq Ft Topsoil & Sod Calculator",
    description: "Bulk topsoil volume, 40lb bags, and sod pallets for a 40\xD725 ft backyard turf installation.",
    imperialValues: { mode: "both", length: 40, width: 25, soilDepth: 4, rollSize: "10" },
    wastePct: 10
  },
  {
    slug: "topsoil-sod",
    presetId: "2000sqft-lawn",
    label: "2,000 Sq Ft Lawn",
    shortTitle: "2,000 ft\xB2 Lawn",
    seoHeading: "2,000 Sq Ft Sod Pallet & Soil Calculator",
    description: "Sod pallet count and 4 in topsoil delivery estimate for a 50\xD740 ft lawn project.",
    imperialValues: { mode: "both", length: 50, width: 40, soilDepth: 4, rollSize: "10" },
    wastePct: 10
  },
  // Asphalt (3 presets)
  {
    slug: "asphalt",
    presetId: "single-driveway",
    label: "12\xD730 Single Driveway",
    shortTitle: "Single (12\xD730)",
    seoHeading: "Single Car Asphalt Driveway Calculator",
    description: "Hot-mix asphalt tonnage for a 12\xD730 ft driveway paved at 3 in compacted depth.",
    imperialValues: { length: 30, width: 12, depth: 3, pricePerTon: 125 },
    wastePct: 10
  },
  {
    slug: "asphalt",
    presetId: "double-driveway",
    label: "20\xD740 Double Driveway",
    shortTitle: "Double (20\xD740)",
    seoHeading: "Double Asphalt Driveway Tonnage Calculator",
    description: "Estimate compacted asphalt tons and 6 in stone sub-base for a 20\xD740 ft two-car driveway.",
    imperialValues: { length: 40, width: 20, depth: 3, pricePerTon: 125 },
    wastePct: 10
  },
  {
    slug: "asphalt",
    presetId: "40x12-driveway",
    label: "12\xD740 Driveway",
    shortTitle: "12\xD740 Driveway",
    seoHeading: "12\xD740 Asphalt Driveway Calculator",
    description: "Quick tonnage and cost estimate for paving a 480 sq ft driveway at 3 in thickness.",
    imperialValues: { length: 40, width: 12, depth: 3, pricePerTon: 125 },
    wastePct: 10
  },
  // Stair Stringer (4 presets)
  {
    slug: "stair-stringer",
    presetId: "8-foot-ceiling",
    label: "8-Foot Ceiling Stairs",
    shortTitle: "8 ft Rise (96 in)",
    seoHeading: "8-Foot Ceiling Stair Stringer Calculator",
    description: "Riser height, tread count, total run, and stringer board length for a 96 in total vertical rise.",
    imperialValues: { totalRise: 96, targetRiser: 7.5, treadDepth: 10.5, stairWidth: 36 }
  },
  {
    slug: "stair-stringer",
    presetId: "9-foot-ceiling",
    label: "9-Foot Ceiling Stairs",
    shortTitle: "9 ft Rise (108 in)",
    seoHeading: "9-Foot Ceiling Stair Stringer Calculator",
    description: "Code-checked stair layout for a standard 108 in floor-to-floor rise between residential levels.",
    imperialValues: { totalRise: 108, targetRiser: 7.5, treadDepth: 10.5, stairWidth: 36 }
  },
  {
    slug: "stair-stringer",
    presetId: "10-foot-ceiling",
    label: "10-Foot Ceiling Stairs",
    shortTitle: "10 ft Rise (120 in)",
    seoHeading: "10-Foot Ceiling Stair Stringer Calculator",
    description: "Exact risers, total horizontal run, and 2\xD712 stringer cut length for a 10 ft (120 in) rise.",
    imperialValues: { totalRise: 120, targetRiser: 7.5, treadDepth: 10.5, stairWidth: 36 }
  },
  {
    slug: "stair-stringer",
    presetId: "deck-4ft-rise",
    label: "4-Foot Deck Stairs",
    shortTitle: "4 ft Deck (48 in)",
    seoHeading: "4-Foot Deck Stair Stringer Calculator",
    description: "Exterior deck step layout for a 48 in rise from ground patio up to deck framing.",
    imperialValues: { totalRise: 48, targetRiser: 7, treadDepth: 10.5, stairWidth: 36 }
  },
  // Roof Pitch (4 presets)
  {
    slug: "roof-pitch",
    presetId: "6-12-gable",
    label: "6/12 Gable Roof (24\xD736)",
    shortTitle: "6/12 Gable",
    seoHeading: "6/12 Roof Pitch & Shingle Calculator",
    description: "Rafter length, surface area, and shingle bundle count for a 24\xD736 ft home with a 6/12 pitch.",
    imperialValues: { buildingWidth: 24, ridgeLength: 36, pitch: "6", overhang: 12, rafterSpacing: "24" },
    wastePct: 10
  },
  {
    slug: "roof-pitch",
    presetId: "8-12-garage",
    label: "8/12 Garage Roof (24\xD724)",
    shortTitle: "8/12 Garage",
    seoHeading: "8/12 Garage Roof Rafter & Shingle Calculator",
    description: "Framing rafters and roofing squares for a steep 8/12 gable roof on a 24\xD724 detached garage.",
    imperialValues: { buildingWidth: 24, ridgeLength: 24, pitch: "8", overhang: 12, rafterSpacing: "24" },
    wastePct: 10
  },
  {
    slug: "roof-pitch",
    presetId: "4-12-shed",
    label: "4/12 Shed Roof (12\xD716)",
    shortTitle: "4/12 Shed",
    seoHeading: "4/12 Shed Roof Pitch & Shingle Calculator",
    description: "Material takeoff for a low-slope 4/12 gable shed roof spanning 12 ft wide \xD7 16 ft long.",
    imperialValues: { buildingWidth: 12, ridgeLength: 16, pitch: "4", overhang: 6, rafterSpacing: "24" },
    wastePct: 10
  },
  {
    slug: "roof-pitch",
    presetId: "12-12-steep",
    label: "12/12 Steep Roof (28\xD740)",
    shortTitle: "12/12 (45\xB0)",
    seoHeading: "12/12 Steep Roof Rafter & Area Calculator",
    description: "Exact 45-degree rafter lengths and shingle bundle takeoff for a 28\xD740 ft steep gable structure.",
    imperialValues: { buildingWidth: 28, ridgeLength: 40, pitch: "12", overhang: 12, rafterSpacing: "16" },
    wastePct: 15
  },
  // Deck Boards (4 presets)
  {
    slug: "deck-boards",
    presetId: "10x12",
    label: "10\xD712 Deck Boards",
    shortTitle: "10\xD712 Deck",
    seoHeading: "10\xD712 Deck Board & Joist Calculator",
    description: "5/4\xD76 decking board count, joists, and screw quantities for a compact 10\xD712 backyard deck.",
    imperialValues: { length: 12, width: 10, boardWidth: "5.5", gap: "0.125", joistSpacing: "16" },
    wastePct: 10
  },
  {
    slug: "deck-boards",
    presetId: "12x16",
    label: "12\xD716 Deck Boards",
    shortTitle: "12\xD716 Deck",
    seoHeading: "12\xD716 Deck Board & Joist Calculator",
    description: "Complete surface board, framing joist, and fastener takeoff for a popular 12\xD716 ft deck.",
    imperialValues: { length: 16, width: 12, boardWidth: "5.5", gap: "0.125", joistSpacing: "16" },
    wastePct: 10
  },
  {
    slug: "deck-boards",
    presetId: "16x20",
    label: "16\xD720 Deck Boards",
    shortTitle: "16\xD720 Deck",
    seoHeading: "16\xD720 Deck Board & Joist Calculator",
    description: "Estimate lumber and screws for a spacious 320 sq ft outdoor entertaining deck.",
    imperialValues: { length: 20, width: 16, boardWidth: "5.5", gap: "0.125", joistSpacing: "16" },
    wastePct: 10
  },
  {
    slug: "deck-boards",
    presetId: "12x24",
    label: "12\xD724 Deck Boards",
    shortTitle: "12\xD724 Deck",
    seoHeading: "12\xD724 Deck Material & Joist Calculator",
    description: "Linear footage and fastener estimate for a wide 12\xD724 ft wrap-around patio deck.",
    imperialValues: { length: 24, width: 12, boardWidth: "5.5", gap: "0.125", joistSpacing: "16" },
    wastePct: 10
  },
  // Fence Post (3 presets)
  {
    slug: "fence-post",
    presetId: "100ft-privacy",
    label: "100 ft Privacy Fence",
    shortTitle: "100 ft Privacy",
    seoHeading: "100 ft Wood Privacy Fence Calculator",
    description: "Posts, 3-rail bays, 5.5\u2033 pickets, and post-hole concrete bags for 100 linear ft of 6 ft fence.",
    imperialValues: { fenceLength: 100, postSpacing: "8", railsPerBay: "3", picketWidth: 5.5, picketGap: 0, bagsPerHole: "2" },
    wastePct: 5
  },
  {
    slug: "fence-post",
    presetId: "150ft-cedar",
    label: "150 ft Cedar Fence",
    shortTitle: "150 ft Cedar",
    seoHeading: "150 ft Cedar Privacy Fence Calculator",
    description: "Material count for 150 ft of backyard cedar privacy fencing at 8 ft post spacing.",
    imperialValues: { fenceLength: 150, postSpacing: "8", railsPerBay: "3", picketWidth: 5.5, picketGap: 0, bagsPerHole: "2" },
    wastePct: 5
  },
  {
    slug: "fence-post",
    presetId: "200ft-perimeter",
    label: "200 ft Perimeter Fence",
    shortTitle: "200 ft Perimeter",
    seoHeading: "200 ft Perimeter Fence Material Calculator",
    description: "Full takeoff of posts, rails, pickets, and concrete bags for enclosing a 200 ft yard perimeter.",
    imperialValues: { fenceLength: 200, postSpacing: "8", railsPerBay: "3", picketWidth: 5.5, picketGap: 0, bagsPerHole: "2" },
    wastePct: 5
  },
  // Board Feet (3 presets)
  {
    slug: "board-feet",
    presetId: "2x6x12-lumber",
    label: "2\xD76\xD712 Lumber",
    shortTitle: "2\xD76\xD712 (10 pcs)",
    seoHeading: "2\xD76\xD712 Board Feet Calculator",
    description: "Calculate board feet and cost for a bundle of ten 2\xD76\xD712 framing or decking boards.",
    imperialValues: { thickness: 2, width: 6, length: 12, quantity: 10, pricePerUnit: 1.5 },
    wastePct: 10
  },
  {
    slug: "board-feet",
    presetId: "2x4x8-studs",
    label: "2\xD74\xD78 Framing Studs",
    shortTitle: "2\xD74\xD78 (50 pcs)",
    seoHeading: "2\xD74\xD78 Stud Board Feet Calculator",
    description: "Board foot volume and cubic meter equivalent for fifty standard 8 ft 2\xD74 framing studs.",
    imperialValues: { thickness: 2, width: 4, length: 8, quantity: 50, pricePerUnit: 0.9 },
    wastePct: 10
  },
  {
    slug: "board-feet",
    presetId: "1x6x10-cedar",
    label: "1\xD76\xD710 Hardwood / Cedar",
    shortTitle: "1\xD76\xD710 (20 pcs)",
    seoHeading: "1\xD76\xD710 Board Feet Calculator",
    description: "Hardwood and cedar trim lumber volume for twenty 1\xD76\xD710 boards with cost breakdown.",
    imperialValues: { thickness: 1, width: 6, length: 10, quantity: 20, pricePerUnit: 4.5 },
    wastePct: 10
  },
  // Drywall (3 presets)
  {
    slug: "drywall",
    presetId: "10x12-bedroom",
    label: "10\xD712 Bedroom Drywall",
    shortTitle: "10\xD712 Bedroom",
    seoHeading: "10\xD712 Bedroom Drywall Sheet Calculator",
    description: "4\xD78 drywall sheets, joint compound, tape, and screws for a 10\xD712 room with 8 ft ceilings.",
    imperialValues: { roomLength: 12, roomWidth: 10, wallHeight: 8, includeCeiling: true, doors: 1, windows: 2, sheetSize: "32" },
    wastePct: 10
  },
  {
    slug: "drywall",
    presetId: "12x14-room",
    label: "12\xD714 Living / Bedroom",
    shortTitle: "12\xD714 Room",
    seoHeading: "12\xD714 Room Drywall Estimator",
    description: "Complete sheetrock and finishing supply list for a 12\xD714 room with walls and ceiling.",
    imperialValues: { roomLength: 14, roomWidth: 12, wallHeight: 8, includeCeiling: true, doors: 1, windows: 2, sheetSize: "32" },
    wastePct: 10
  },
  {
    slug: "drywall",
    presetId: "20x20-garage",
    label: "20\xD720 Garage Drywall",
    shortTitle: "20\xD720 Garage",
    seoHeading: "20\xD720 Garage Drywall Calculator (4\xD712 Sheets)",
    description: "Fire-rated garage drywall takeoff using 4\xD712 sheets over 9 ft walls and ceiling.",
    imperialValues: { roomLength: 20, roomWidth: 20, wallHeight: 9, includeCeiling: true, doors: 2, windows: 1, sheetSize: "48" },
    wastePct: 10
  },
  // Tile & Grout (3 presets)
  {
    slug: "tile-grout",
    presetId: "5x8-bathroom",
    label: "5\xD78 Bathroom Tile",
    shortTitle: "5\xD78 Bath",
    seoHeading: "5\xD78 Bathroom Floor Tile Calculator",
    description: "Tile cartons, grout weight, and thinset bags for a standard 40 sq ft bathroom remodel.",
    imperialValues: { length: 8, width: 5, tileSize: "12x24", sqFtPerBox: 15, groutJoint: "0.125" },
    wastePct: 15
  },
  {
    slug: "tile-grout",
    presetId: "10x12-kitchen",
    label: "10\xD712 Kitchen Tile",
    shortTitle: "10\xD712 Kitchen",
    seoHeading: "10\xD712 Kitchen Tile & Grout Calculator",
    description: "Large-format 18\xD718 tile boxes and thinset mortar count for a 120 sq ft kitchen floor.",
    imperialValues: { length: 12, width: 10, tileSize: "18x18", sqFtPerBox: 15, groutJoint: "0.125" },
    wastePct: 10
  },
  {
    slug: "tile-grout",
    presetId: "12x12-100sqft",
    label: "100 Sq Ft (12\xD712 Tile)",
    shortTitle: "100 ft\xB2 Grid",
    seoHeading: "100 Sq Ft 12\xD712 Tile & Grout Calculator",
    description: "Quick 10\xD710 ft tile takeoff showing exact carton count and 10 lb grout bag requirement.",
    imperialValues: { length: 10, width: 10, tileSize: "12x12", sqFtPerBox: 15, groutJoint: "0.125" },
    wastePct: 10
  },
  // Paint Coverage (3 presets)
  {
    slug: "paint-coverage",
    presetId: "10x12-bedroom",
    label: "10\xD712 Bedroom Paint",
    shortTitle: "10\xD712 Bedroom",
    seoHeading: "10\xD712 Bedroom Paint Calculator",
    description: "Gallons and liters of finish paint and primer for two coats inside a standard 10\xD712 bedroom.",
    imperialValues: { mode: "room", length: 12, width: 10, height: 8, coats: "2", texture: "350", includePrimer: true, doors: 1, windows: 2 }
  },
  {
    slug: "paint-coverage",
    presetId: "14x18-living-room",
    label: "14\xD718 Living Room Paint",
    shortTitle: "14\xD718 Living",
    seoHeading: "14\xD718 Living Room Paint & Primer Calculator",
    description: "Estimate 2-coat wall paint and primer gallons for a spacious 14\xD718 ft living room.",
    imperialValues: { mode: "room", length: 18, width: 14, height: 9, coats: "2", texture: "350", includePrimer: true, doors: 2, windows: 3 }
  },
  {
    slug: "paint-coverage",
    presetId: "exterior-1500sqft",
    label: "1,500 Sq Ft Exterior Paint",
    shortTitle: "1,500 ft\xB2 Exterior",
    seoHeading: "1,500 Sq Ft Exterior Paint Calculator",
    description: "Calculate siding paint and masonry/stucco primer needed for a 1,500 sq ft home exterior.",
    imperialValues: { mode: "area", directArea: 1500, coats: "2", texture: "275", includePrimer: true }
  },
  // Cubic Yards (2 presets) -> Total 51 presets!
  {
    slug: "cubic-yards",
    presetId: "100-sqft-4in",
    label: "100 Sq Ft @ 4\u2033 Deep",
    shortTitle: "100 ft\xB2 \xD7 4 in",
    seoHeading: "100 Sq Ft at 4 Inches to Cubic Yards Converter",
    description: "Convert a 100 sq ft area at 4 in thickness directly into cubic yards, cubic meters, and cubic feet.",
    imperialValues: { mode: "area_depth", areaSqFt: 100, depth: 4, volumeInput: 1.23 }
  },
  {
    slug: "cubic-yards",
    presetId: "500-sqft-2in",
    label: "500 Sq Ft @ 2\u2033 Deep",
    shortTitle: "500 ft\xB2 \xD7 2 in",
    seoHeading: "500 Sq Ft at 2 Inches to Cubic Yards Converter",
    description: "Convert 500 sq ft of mulch, sand, or stone at 2 in depth into exact yards, meters, and liters.",
    imperialValues: { mode: "area_depth", areaSqFt: 500, depth: 2, volumeInput: 3.09 }
  }
];
var ALL_PRESETS = [...CORE_PRESETS, ...EXTRA_PRESETS];
function getPreset(slug, presetId) {
  return ALL_PRESETS.find((p) => p.slug === slug && p.presetId === presetId);
}
function computePresetSeoTitle(preset) {
  const calc = getCalculator(preset.slug);
  if (!calc) return preset.label;
  const unit = preset.defaultUnit ?? "imperial";
  const baseImperial = { ...getFieldDefaults(calc.fields), ...preset.imperialValues };
  const values = unit === "metric" ? convertValuesObject(baseImperial, calc.fields, "imperial", "metric") : baseImperial;
  const result = calc.calculate(values, unit, preset.wastePct ?? calc.defaultWaste);
  const year = (/* @__PURE__ */ new Date()).getFullYear();
  const shortLabel = preset.label.replace(/ Metric /g, " ").trim();
  const fullSnippet = unit === "metric" ? `${result.headlineValue} ${result.headlineUnit}` : result.seoSnippet;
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

// src/lib/seo.ts
var CTR_CALC_HOOKS = {
  "concrete-slab": "Yards, Bags & Cost",
  "rebar-grid": "Bars, Linear Ft & Wire",
  "brick-block": "Bricks, CMU & Mortar",
  "gravel-mulch": "Tons, Yards & Cost",
  "topsoil-sod": "Soil Yards & Sod Rolls",
  "asphalt": "Hot-Mix Tons & Base",
  "stair-stringer": "Steps, Rise & Run",
  "roof-pitch": "Rafter & Shingles",
  "deck-boards": "Boards, Joists & Screws",
  "fence-post": "Posts, Rails & Pickets",
  "board-feet": "BF, m\xB3 & Lumber Cost",
  "drywall": "Sheets, Mud & Screws",
  "tile-grout": "Boxes, Grout & Mortar",
  "paint-coverage": "Gallons, Liters & Primer",
  "cubic-yards": "yd\xB3, m\xB3 & Tonnage"
};
function trimOnWord(text, max = 158) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 90 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,.;:\s]+$/, "")}.`;
}
function fitTitle(candidates, max = 60) {
  for (const c of candidates) {
    if (c.length <= max) return c;
  }
  return trimOnWord(candidates[candidates.length - 1], max).replace(/\.$/, "");
}
function getRouteSeo(pathname, siteUrl) {
  const cleanUrl = siteUrl.replace(/\/+$/, "");
  const year = (/* @__PURE__ */ new Date()).getFullYear();
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) {
    const desc = trimOnWord(
      `Calculate concrete yards, rebar, brick, gravel, stairs, roof pitch, deck boards, drywall, tile & paint in seconds. ${ALL_PRESETS.length} free presets + live 2D blueprints.`,
      158
    );
    return {
      title: `QuantifyBuilt \u2013 15 Free Construction Calculators`,
      description: desc,
      canonicalPath: "/",
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "QuantifyBuilt",
          alternateName: "QuantifyBuilt Construction Calculators",
          url: `${cleanUrl}/`
        },
        {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "QuantifyBuilt",
          url: `${cleanUrl}/`,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "All",
          image: `${cleanUrl}/og-image.jpg`,
          description: desc,
          featureList: [
            "15 construction & material takeoff calculators",
            `${ALL_PRESETS.length} pre-filled Imperial & Metric dimension guides`,
            "Live 2D SVG blueprint diagrams",
            "Instant waste factor selector (0% to 15%)",
            "Printable takeoff sheets & CSV export"
          ],
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
        }
      ]
    };
  }
  if (parts[0] === "hub" && parts[1]) {
    const hub = getHub(parts[1]);
    if (hub) {
      return {
        title: fitTitle([
          `${hub.name} Calculators (${year}) | QuantifyBuilt`,
          `${hub.shortName} Calculators (${year}) | QuantifyBuilt`,
          `${hub.shortName} Material Estimators (${year})`
        ]),
        description: trimOnWord(
          `${hub.description} Includes instant waste toggles, live 2D SVG blueprints, Imperial/Metric switching, and free CSV takeoff export.`,
          158
        ),
        canonicalPath: `/hub/${hub.slug}`,
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${cleanUrl}/` },
              { "@type": "ListItem", position: 2, name: hub.name, item: `${cleanUrl}/hub/${hub.slug}` }
            ]
          }
        ]
      };
    }
  }
  if (parts[0] === "calculators" && parts[1]) {
    const calc = getCalculator(parts[1]);
    if (calc) {
      const hub = getHub(calc.hub);
      const preset = parts[2] ? getPreset(calc.slug, parts[2]) : void 0;
      if (preset) {
        const title2 = computePresetSeoTitle(preset);
        const targetUnit = preset.defaultUnit ?? "imperial";
        const baseImperial = { ...getFieldDefaults(calc.fields), ...preset.imperialValues };
        const defaultVals = targetUnit === "metric" ? convertValuesObject(baseImperial, calc.fields, "imperial", "metric") : baseImperial;
        const waste = preset.wastePct ?? calc.defaultWaste;
        const res = calc.calculate(defaultVals, targetUnit, waste);
        const topMetrics = res.metrics.slice(0, 2).map((m) => `${m.label}: ${m.value}`).join(", ");
        const wasteNote = calc.supportsWaste && waste > 0 ? ` incl. ${waste}% waste` : "";
        const description2 = trimOnWord(
          `${preset.label} estimate: ${res.headlineValue} ${res.headlineUnit}${wasteNote}${topMetrics ? ` (${topMetrics})` : ""}. Adjust sizes, toggle Metric & export CSV free.`,
          158
        );
        return {
          title: title2,
          description: description2,
          canonicalPath: `/calculators/${calc.slug}/${preset.presetId}`,
          schemas: [
            {
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: preset.seoHeading,
              url: `${cleanUrl}/calculators/${calc.slug}/${preset.presetId}`,
              applicationCategory: "UtilitiesApplication",
              operatingSystem: "All",
              image: `${cleanUrl}/og-image.jpg`,
              description: description2,
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${cleanUrl}/` },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: hub?.name ?? "Calculators",
                  item: `${cleanUrl}/hub/${calc.hub}`
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: calc.shortName,
                  item: `${cleanUrl}/calculators/${calc.slug}`
                },
                {
                  "@type": "ListItem",
                  position: 4,
                  name: preset.label,
                  item: `${cleanUrl}/calculators/${calc.slug}/${preset.presetId}`
                }
              ]
            },
            {
              "@context": "https://schema.org",
              "@type": "HowTo",
              name: `How to calculate ${preset.label}`,
              totalTime: "PT1M",
              step: calc.formulaEquations.map((eq, i) => ({
                "@type": "HowToStep",
                position: i + 1,
                name: `Step ${i + 1}`,
                text: eq
              }))
            },
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: calc.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: { "@type": "Answer", text: faq.answer }
              }))
            }
          ]
        };
      }
      const hook = CTR_CALC_HOOKS[calc.slug] ?? "Material & Cost";
      const title = fitTitle([
        `${calc.shortName} Calculator: ${hook} (${year})`,
        `${calc.shortName} Calculator \u2013 Free ${year} Estimator`,
        `${calc.shortName} Calculator (${year}) | QuantifyBuilt`
      ]);
      const description = trimOnWord(
        `Free ${calc.shortName} Calculator: get ${hook.toLowerCase()} with live 2D blueprints, 0\u201315% waste factor, US/Metric toggle, and instant CSV export.`,
        158
      );
      return {
        title,
        description,
        canonicalPath: `/calculators/${calc.slug}`,
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: calc.name,
            url: `${cleanUrl}/calculators/${calc.slug}`,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "All",
            image: `${cleanUrl}/og-image.jpg`,
            description,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${cleanUrl}/` },
              {
                "@type": "ListItem",
                position: 2,
                name: hub?.name ?? "Calculators",
                item: `${cleanUrl}/hub/${calc.hub}`
              },
              {
                "@type": "ListItem",
                position: 3,
                name: calc.name,
                item: `${cleanUrl}/calculators/${calc.slug}`
              }
            ]
          },
          {
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: `How to use the ${calc.shortName} Calculator`,
            totalTime: "PT1M",
            step: calc.formulaEquations.map((eq, i) => ({
              "@type": "HowToStep",
              position: i + 1,
              name: `Step ${i + 1}`,
              text: eq
            }))
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: calc.faqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: { "@type": "Answer", text: faq.answer }
            }))
          }
        ]
      };
    }
  }
  const staticMeta = {
    "/presets": {
      title: `${ALL_PRESETS.length} Construction Size Guides (US & Metric) [${year}]`,
      description: `Browse ${ALL_PRESETS.length} pre-filled concrete slab, driveway, rebar, stair, roof, deck, fence, drywall, tile & paint estimates in US Imperial and Metric sizes.`
    },
    "/takeoff-list": {
      title: `Project Takeoff Sheet \u2013 Print & CSV | QuantifyBuilt`,
      description: "Bundle multiple saved material calculations into one printable jobsite takeoff sheet and export a combined CSV for suppliers in seconds."
    },
    "/photo-takeoff": {
      title: `Jobsite Photo Takeoff Analyzer | QuantifyBuilt`,
      description: "Upload a room, slab, driveway, or sketch photo to get an instant material checklist and jump straight into the matching calculator."
    },
    "/about": {
      title: `About QuantifyBuilt \u2013 Construction Calculators`,
      description: "See how QuantifyBuilt builds transparent, unit-flexible construction and material takeoff formulas trusted by contractors and DIY builders."
    },
    "/contact": {
      title: `Contact QuantifyBuilt \u2013 Feedback & Requests`,
      description: "Send feedback, suggest formula improvements, or request new construction material calculators from the QuantifyBuilt team."
    },
    "/privacy-policy": {
      title: `Privacy Policy | QuantifyBuilt`,
      description: "Read QuantifyBuilt privacy practices, browser local storage usage, analytics transparency, and advertising cookie disclosures."
    },
    "/terms": {
      title: `Terms of Use & Disclaimer | QuantifyBuilt`,
      description: "Review QuantifyBuilt terms of service, material estimation disclaimers, and local building code verification guidelines."
    }
  };
  const info = staticMeta[pathname] ?? {
    title: `QuantifyBuilt \u2013 15 Free Construction Calculators`,
    description: "15 free construction and material takeoff calculators with live 2D SVG blueprints."
  };
  return {
    title: info.title,
    description: trimOnWord(info.description, 158),
    canonicalPath: pathname,
    schemas: [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "QuantifyBuilt",
        url: `${cleanUrl}${pathname}`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "All",
        image: `${cleanUrl}/og-image.jpg`,
        description: trimOnWord(info.description, 158),
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
      }
    ]
  };
}

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var isProd = process.env.NODE_ENV === "production";
function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.SITE_URL?.trim() || process.env.APP_URL?.trim();
  return (configured && configured.startsWith("http") ? configured : "https://quantifybuilt.vercel.app").replace(/\/+$/, "");
}
var ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } }
});
var ALLOWED_CHAT_MODELS = /* @__PURE__ */ new Set(["gemini-helium", "gemini-3.5-flash-lite"]);
var ALLOWED_SLUGS = ALL_CALCULATORS.map((c) => c.slug);
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function buildSsrHeadTags(pathname, siteUrl) {
  const seo = getRouteSeo(pathname, siteUrl);
  const canonicalUrl = `${siteUrl}${seo.canonicalPath === "/" ? "/" : seo.canonicalPath}`;
  const jsonLdBlocks = seo.schemas.map((schema) => `<script type="application/ld+json">${JSON.stringify(schema)}</script>`).join("\n    ");
  return `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    ${jsonLdBlocks}`;
}
function injectSeoIntoHtml(html, pathname, siteUrl) {
  const seo = getRouteSeo(pathname, siteUrl);
  const safeTitle = escapeHtml(seo.title);
  const safeDesc = escapeHtml(seo.description);
  const safeOgImage = escapeHtml(`${siteUrl}/og-image.jpg`);
  return html.replace(/<title>.*?<\/title>/s, `<title>${safeTitle}</title>`).replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${safeDesc}" />`).replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`).replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${safeDesc}" />`).replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${safeOgImage}" />`).replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}" />`).replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${safeDesc}" />`).replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${safeOgImage}" />`).replace("<!--SSR_HEAD_TAGS-->", buildSsrHeadTags(pathname, siteUrl));
}
function isKnownPageRoute(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return true;
  if (["presets", "takeoff-list", "photo-takeoff", "about", "contact", "privacy-policy", "terms"].includes(parts[0]) && parts.length === 1) {
    return true;
  }
  if (parts[0] === "hub" && parts[1] && parts.length === 2) {
    return Boolean(getHub(parts[1]));
  }
  if (parts[0] === "calculators" && parts[1]) {
    const calc = getCalculator(parts[1]);
    if (!calc) return false;
    if (parts.length === 2) return true;
    if (parts.length === 3) return Boolean(getPreset(calc.slug, parts[2]));
    return false;
  }
  return false;
}
async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });
  app.use(express.json({ limit: "12mb" }));
  app.get("/robots.txt", (_req, res) => {
    const siteUrl = getSiteUrl();
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
    res.type("text/plain").send(
      `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${siteUrl}/sitemap.xml
`
    );
  });
  app.get("/sitemap.xml", (_req, res) => {
    const siteUrl = getSiteUrl();
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
    const urls = [
      { loc: `${siteUrl}/`, priority: "1.0", freq: "weekly" },
      { loc: `${siteUrl}/presets`, priority: "0.9", freq: "weekly" },
      { loc: `${siteUrl}/photo-takeoff`, priority: "0.8", freq: "monthly" },
      ...HUBS.map((h) => ({ loc: `${siteUrl}/hub/${h.slug}`, priority: "0.9", freq: "weekly" })),
      ...ALL_CALCULATORS.map((c) => ({ loc: `${siteUrl}/calculators/${c.slug}`, priority: "0.9", freq: "weekly" })),
      ...ALL_PRESETS.map((p) => ({
        loc: `${siteUrl}/calculators/${p.slug}/${p.presetId}`,
        priority: "0.7",
        freq: "monthly"
      })),
      { loc: `${siteUrl}/about`, priority: "0.4", freq: "yearly" },
      { loc: `${siteUrl}/contact`, priority: "0.4", freq: "yearly" },
      { loc: `${siteUrl}/privacy-policy`, priority: "0.3", freq: "yearly" },
      { loc: `${siteUrl}/terms`, priority: "0.3", freq: "yearly" }
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(
      (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    ).join("\n")}
</urlset>`;
    res.type("application/xml").send(xml);
  });
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, model, contextSummary } = req.body;
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: "Messages array is required." });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Gemini API key is not configured. Please check Settings > Secrets."
        });
        return;
      }
      const selectedModel = model && ALLOWED_CHAT_MODELS.has(model) ? model : "gemini-helium";
      const systemInstruction = `You are a practical, experienced Senior Construction Estimator and Jobsite Material Planner for QuantifyBuilt.
Answer clearly, concisely, and directly for contractors, DIY builders, and project managers.
- Give exact formulas, bag yields, spacing guidelines, and realistic waste-factor advice (5%-15%).
- Respect the user's active unit system (Imperial US vs Metric Global).
- Remind users to verify structural dimensions, soil bearing, and local building codes (IRC/IBC/regional) with a licensed engineer or inspector when appropriate.
- Keep responses well-structured with crisp bullets or short paragraphs (under 220 words unless detailed breakdown is requested).
- Do not invent fake supplier prices as fixed facts; label cost figures as rough planning ranges.
${contextSummary ? `
Active Calculator Context:
${contextSummary}` : ""}`;
      const inputSteps = messages.slice(-16).map((msg) => ({
        type: msg.role === "user" ? "user_input" : "model_output",
        content: [{ type: "text", text: String(msg.text || "").slice(0, 4e3) }]
      }));
      const interaction = await ai.interactions.create({
        model: selectedModel,
        input: inputSteps,
        system_instruction: systemInstruction,
        store: false
      });
      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: "Empty response received from estimator assistant." });
        return;
      }
      res.json({ reply, model: selectedModel });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to reach estimator assistant.";
      console.error("/api/chat error:", err);
      const status = message.includes("429") || message.includes("RESOURCE_EXHAUSTED") ? 429 : message.includes("API_KEY") || message.includes("PERMISSION_DENIED") ? 403 : 500;
      res.status(status).json({ error: message });
    }
  });
  app.post("/api/analyze-image", async (req, res) => {
    try {
      const { imageBase64, mimeType, notes, unitSystem } = req.body;
      if (!imageBase64 || typeof imageBase64 !== "string") {
        res.status(400).json({ error: "An image upload is required." });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Gemini API key is not configured. Please check Settings > Secrets."
        });
        return;
      }
      const safeMime = mimeType && ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(mimeType) ? mimeType : "image/jpeg";
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");
      const prompt = `Analyze this construction jobsite, architectural sketch, room, slab, driveway, deck, roof, fence, or renovation photo.
Respond in strict JSON matching the requested schema.
Use ${unitSystem === "metric" ? "Metric (meters, cm, m\xB2, m\xB3, 50kg bags, tonnes)" : "Imperial (feet, inches, sq ft, cu yd, 60lb/80lb bags, US tons)"} units.
Choose recommendedCalculator strictly from this list: ${ALLOWED_SLUGS.join(", ")}.
Include realistic material takeoff checklist items, practical waste factor %, and surface/site preparation observations.
Never fabricate exact tape measurements you cannot see\u2014explicitly note visual estimation assumptions in siteObservations.
${notes ? `User notes: ${String(notes).slice(0, 600)}` : ""}`;
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: [
          {
            type: "image",
            mime_type: safeMime,
            data: cleanBase64
          },
          {
            type: "text",
            text: prompt
          }
        ],
        system_instruction: "You are a senior construction estimator performing visual site triage from uploaded jobsite photos and sketches. Be practical, honest about what can and cannot be measured visually, and map the work cleanly to the most relevant calculator.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              projectTitle: { type: "string" },
              summary: { type: "string" },
              recommendedCalculator: { type: "string", enum: ALLOWED_SLUGS },
              recommendedReason: { type: "string" },
              suggestedWastePct: { type: "integer" },
              materialChecklist: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    item: { type: "string" },
                    specification: { type: "string" }
                  },
                  required: ["item", "specification"]
                }
              },
              siteObservations: {
                type: "array",
                items: { type: "string" }
              },
              nextSteps: {
                type: "array",
                items: { type: "string" }
              }
            },
            required: [
              "projectTitle",
              "summary",
              "recommendedCalculator",
              "recommendedReason",
              "suggestedWastePct",
              "materialChecklist",
              "siteObservations",
              "nextSteps"
            ]
          }
        }
      });
      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: "Unable to parse image analysis response." });
        return;
      }
      const parsed = JSON.parse(rawJson);
      res.json({ analysis: parsed, model: "gemini-helium" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to analyze uploaded photo.";
      console.error("/api/analyze-image error:", err);
      const status = message.includes("429") || message.includes("RESOURCE_EXHAUSTED") ? 429 : message.includes("API_KEY") || message.includes("PERMISSION_DENIED") ? 403 : 500;
      res.status(status).json({ error: message });
    }
  });
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom"
    });
    app.use(vite.middlewares);
    app.use("*", async (req, res, next) => {
      try {
        const urlPath = req.originalUrl.split("?")[0];
        if (urlPath.startsWith("/api/")) {
          next();
          return;
        }
        const templatePath = path.resolve(__dirname, "index.html");
        let template = fs.readFileSync(templatePath, "utf-8");
        template = await vite.transformIndexHtml(req.originalUrl, template);
        const html = injectSeoIntoHtml(template, urlPath, getSiteUrl());
        const status = isKnownPageRoute(urlPath) ? 200 : 404;
        res.status(status).set({ "Content-Type": "text/html" }).end(html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: "1y",
        immutable: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "no-cache");
          }
        }
      })
    );
    app.get("*", (req, res) => {
      const urlPath = req.originalUrl.split("?")[0];
      const template = fs.readFileSync(path.resolve(distPath, "index.html"), "utf-8");
      const html = injectSeoIntoHtml(template, urlPath, getSiteUrl());
      const status = isKnownPageRoute(urlPath) ? 200 : 404;
      res.status(status).set({ "Content-Type": "text/html" }).end(html);
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`QuantifyBuilt server listening on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
