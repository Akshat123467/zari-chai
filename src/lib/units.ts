import type { InputFieldDef, UnitSystem } from './types.ts';

export const FT_TO_M = 0.3048;
export const IN_TO_CM = 2.54;
export const IN_TO_MM = 25.4;
export const SQFT_TO_SQM = 0.09290304;
export const CUFT_TO_CUM = 0.0283168466;
export const CUYD_TO_CUM = 0.764554858;
export const GAL_TO_L = 3.78541178;
export const LB_TO_KG = 0.45359237;
export const US_TON_TO_METRIC_TONNE = 0.90718474;
export const BF_TO_CUM = 0.002359737;

export function fmt(val: number, decimals = 2): string {
  if (!Number.isFinite(val)) return '0';
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtInt(val: number): string {
  if (!Number.isFinite(val)) return '0';
  return Math.ceil(val).toLocaleString('en-US');
}

export function fmtSmart(val: number, decimals = 2): string {
  if (!Number.isFinite(val)) return '0';
  if (Math.abs(val - Math.round(val)) < 0.005) {
    return Math.round(val).toLocaleString('en-US');
  }
  return fmt(val, decimals);
}

export function num(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : fallback;
}

export function str(value: unknown, fallback = ''): string {
  return value === undefined || value === null ? fallback : String(value);
}

export function bool(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

export function convertDimensionValue(
  value: number,
  dimensionType: InputFieldDef['dimensionType'],
  from: UnitSystem,
  to: UnitSystem
): number {
  if (from === to || !dimensionType || dimensionType === 'none') return value;
  if (from === 'imperial' && to === 'metric') {
    switch (dimensionType) {
      case 'ft_m':
        return roundTo(value * FT_TO_M, 2);
      case 'in_cm':
        return roundTo(value * IN_TO_CM, 1);
      case 'in_mm':
        return roundTo(value * IN_TO_MM, 0);
      case 'sqft_sqm':
        return roundTo(value * SQFT_TO_SQM, 2);
      case 'cuyd_cum':
        return roundTo(value * CUYD_TO_CUM, 2);
      case 'price_bf_cum':
        return roundTo(value / BF_TO_CUM, 0);
      case 'price_cuyd_cum':
        return roundTo(value / CUYD_TO_CUM, 0);
      case 'price_ton_tonne':
        return roundTo(value / US_TON_TO_METRIC_TONNE, 0);
      default:
        return value;
    }
  } else {
    switch (dimensionType) {
      case 'ft_m':
        return roundTo(value / FT_TO_M, 2);
      case 'in_cm':
        return roundTo(value / IN_TO_CM, 1);
      case 'in_mm':
        return roundTo(value / IN_TO_MM, 2);
      case 'sqft_sqm':
        return roundTo(value / SQFT_TO_SQM, 1);
      case 'cuyd_cum':
        return roundTo(value / CUYD_TO_CUM, 2);
      case 'price_bf_cum':
        return roundTo(value * BF_TO_CUM, 2);
      case 'price_cuyd_cum':
        return roundTo(value * CUYD_TO_CUM, 0);
      case 'price_ton_tonne':
        return roundTo(value * US_TON_TO_METRIC_TONNE, 0);
      default:
        return value;
    }
  }
}

export function roundTo(n: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(n * f) / f;
}

export function getFieldDefaults(fields: InputFieldDef[]): Record<string, number | string | boolean> {
  const out: Record<string, number | string | boolean> = {};
  for (const f of fields) {
    out[f.id] = f.defaultValue;
  }
  return out;
}

export function convertValuesObject(
  values: Record<string, number | string | boolean>,
  fields: InputFieldDef[],
  from: UnitSystem,
  to: UnitSystem
): Record<string, number | string | boolean> {
  if (from === to) return { ...values };
  const next: Record<string, number | string | boolean> = { ...values };
  for (const field of fields) {
    if (field.type === 'number' && field.dimensionType && field.dimensionType !== 'none') {
      next[field.id] = convertDimensionValue(num(values[field.id], Number(field.defaultValue)), field.dimensionType, from, to);
    }
  }
  return next;
}
