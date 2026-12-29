import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  Download,
  Link2,
  MessageSquareText,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getCalculator, getCalculatorsByHub, getHub } from '../lib/calculators.ts';
import { getPresetsForCalculator, getSiblingPresets } from '../lib/presets.ts';
import { saveTakeoff } from '../lib/savedEstimates.ts';
import type { CalculatorDef, PresetDef, UnitSystem } from '../lib/types.ts';
import { convertValuesObject, getFieldDefaults } from '../lib/units.ts';
import { AdSlot } from './AdSlot.tsx';
import { BlueprintDiagram } from './BlueprintDiagram.tsx';

interface CalculatorViewProps {
  calc: CalculatorDef;
  preset?: PresetDef;
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  onNavigate: (path: string) => void;
  onOpenChatWithContext: (contextSummary: string) => void;
  onContextUpdate: (contextSummary: string) => void;
}

const WASTE_OPTIONS = [0, 5, 10, 15];

const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)' },
] as const;

type CurrencyCode = (typeof CURRENCIES)[number]['code'];

function applyCurrencySymbol(text: string, symbol: string): string {
  if (symbol === '$') return text;
  return text.replace(/\$/g, symbol);
}

function parseQueryParamsForCalc(
  calc: CalculatorDef,
  fallbackValues: Record<string, number | string | boolean>,
  fallbackWaste: number
): { values: Record<string, number | string | boolean>; waste: number; unitFromUrl?: UnitSystem } {
  try {
    const params = new URLSearchParams(window.location.search);
    if (!params.toString()) {
      return { values: fallbackValues, waste: fallbackWaste };
    }
    const nextVals: Record<string, number | string | boolean> = { ...fallbackValues };
    for (const f of calc.fields) {
      const raw = params.get(f.id);
      if (raw === null) continue;
      if (f.type === 'number') {
        const parsed = parseFloat(raw);
        if (Number.isFinite(parsed) && parsed >= 0) {
          nextVals[f.id] = parsed;
        }
      } else if (f.type === 'toggle') {
        nextVals[f.id] = raw === '1' || raw === 'true';
      } else if (f.type === 'select' && f.options?.some((o) => o.value === raw)) {
        nextVals[f.id] = raw;
      }
    }
    const wasteParam = params.get('waste');
    const parsedWaste = wasteParam !== null ? parseInt(wasteParam, 10) : fallbackWaste;
    const validWaste = WASTE_OPTIONS.includes(parsedWaste) ? parsedWaste : fallbackWaste;

    const u = params.get('u');
    const unitFromUrl: UnitSystem | undefined = u === 'metric' || u === 'imperial' ? u : undefined;
    return { values: nextVals, waste: validWaste, unitFromUrl };
  } catch {
    return { values: fallbackValues, waste: fallbackWaste };
  }
}

export function CalculatorView({
  calc,
  preset,
  unit,
  onUnitChange,
  onNavigate,
  onOpenChatWithContext,
  onContextUpdate,
}: CalculatorViewProps) {
  const hub = getHub(calc.hub);
  const hubCalcs = hub ? getCalculatorsByHub(hub.slug) : [];
  const prevUnitRef = useRef<UnitSystem>(unit);
  const resultRef = useRef<HTMLDivElement>(null);

  const buildInitialValues = (targetUnit: UnitSystem) => {
    const baseImperial = {
      ...getFieldDefaults(calc.fields),
      ...(preset?.imperialValues ?? {}),
    };
    return targetUnit === 'metric'
      ? convertValuesObject(baseImperial, calc.fields, 'imperial', 'metric')
      : baseImperial;
  };

  const hasPriceField = useMemo(
    () =>
      calc.fields.some(
        (f) =>
          (f.unitImperial && f.unitImperial.includes('$')) ||
          (f.unitMetric && f.unitMetric.includes('$'))
      ),
    [calc.fields]
  );

  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem('qb-currency');
      return CURRENCIES.some((c) => c.code === saved) ? (saved as CurrencyCode) : 'USD';
    } catch {
      return 'USD';
    }
  });
  const currencySymbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? '$';

  useEffect(() => {
    try {
      localStorage.setItem('qb-currency', currency);
    } catch {
      // ignore
    }
  }, [currency]);

  const initialEffectiveUnit: UnitSystem = (() => {
    try {
      const u = new URLSearchParams(window.location.search).get('u');
      if (u === 'metric' || u === 'imperial') return u;
    } catch {
      // ignore
    }
    return preset?.defaultUnit ?? unit;
  })();

  const [values, setValues] = useState<Record<string, number | string | boolean>>(() => {
    const base = buildInitialValues(initialEffectiveUnit);
    return parseQueryParamsForCalc(calc, base, preset?.wastePct ?? calc.defaultWaste).values;
  });
  const [wastePct, setWastePct] = useState<number>(() => {
    const base = buildInitialValues(initialEffectiveUnit);
    return parseQueryParamsForCalc(calc, base, preset?.wastePct ?? calc.defaultWaste).waste;
  });
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [embedOpen, setEmbedOpen] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);

  // Close embed modal on Escape
  useEffect(() => {
    if (!embedOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEmbedOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [embedOpen]);

  // Reset form when calculator or preset route changes, hydrating URL query params or preset defaultUnit
  useEffect(() => {
    const probeBase = buildInitialValues(unit);
    const probe = parseQueryParamsForCalc(calc, probeBase, preset?.wastePct ?? calc.defaultWaste);
    const targetUnit = probe.unitFromUrl ?? preset?.defaultUnit ?? unit;
    const base = buildInitialValues(targetUnit);
    const hydrated = parseQueryParamsForCalc(calc, base, preset?.wastePct ?? calc.defaultWaste);

    if (targetUnit !== unit) {
      prevUnitRef.current = targetUnit;
      onUnitChange(targetUnit);
    } else {
      prevUnitRef.current = unit;
    }
    setValues(hydrated.values);
    setWastePct(hydrated.waste);
    setOpenFaq(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calc.slug, preset?.presetId]);

  // Dynamically convert live numeric values whenever global Imperial/Metric toggle changes
  useEffect(() => {
    if (prevUnitRef.current !== unit) {
      const from = prevUnitRef.current;
      setValues((curr) => convertValuesObject(curr, calc.fields, from, unit));
      prevUnitRef.current = unit;
    }
  }, [unit, calc.fields]);

  const result = useMemo(
    () => calc.calculate(values, unit, calc.supportsWaste ? wastePct : 0),
    [calc, values, unit, wastePct]
  );

  const contextSummary = useMemo(() => {
    const heading = preset ? preset.seoHeading : calc.name;
    const inputsStr = calc.fields
      .filter((f) => !f.showWhen || f.showWhen(values))
      .map((f) => {
        const label = unit === 'metric' && f.labelMetric ? f.labelMetric : f.labelImperial;
        const unitLabel = unit === 'metric' ? f.unitMetric ?? '' : f.unitImperial ?? '';
        return `${label}: ${values[f.id]} ${unitLabel}`.trim();
      })
      .join(', ');
    return `${heading} (${unit === 'imperial' ? 'Imperial US' : 'Metric Global'}) | Waste: ${wastePct}% | Inputs: ${inputsStr} | Headline Output: ${result.headlineValue} ${result.headlineUnit} | Summary: ${result.seoSnippet}`;
  }, [calc, preset, unit, wastePct, values, result]);

  useEffect(() => {
    onContextUpdate(contextSummary);
  }, [contextSummary, onContextUpdate]);

  const buildSharePath = () => {
    const params = new URLSearchParams();
    params.set('u', unit);
    if (calc.supportsWaste) params.set('waste', String(wastePct));
    for (const f of calc.fields) {
      if (f.showWhen && !f.showWhen(values)) continue;
      params.set(f.id, String(values[f.id] ?? f.defaultValue));
    }
    const basePath = preset
      ? `/calculators/${calc.slug}/${preset.presetId}`
      : `/calculators/${calc.slug}`;
    return `${basePath}?${params.toString()}`;
  };

  const handleFieldChange = (id: string, nextVal: number | string | boolean) => {
    setValues((prev) => ({ ...prev, [id]: nextVal }));
  };

  const handleReset = () => {
    setValues(buildInitialValues(unit));
    setWastePct(preset?.wastePct ?? calc.defaultWaste);
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const fmtMoney = (val: string) => applyCurrencySymbol(val, currencySymbol);

  const handleCopySummary = async () => {
    const lines = [
      `${preset ? preset.seoHeading : calc.name} — QuantifyBuilt`,
      `System: ${unit === 'imperial' ? 'Imperial (US)' : 'Metric (Global)'}${calc.supportsWaste ? ` · Waste: ${wastePct}%` : ''}`,
      `${result.headlineLabel}: ${result.headlineValue} ${result.headlineUnit}`,
      ...result.metrics.map(
        (m) => `${m.label}: ${fmtMoney(m.value)}${m.sublabel ? ` (${fmtMoney(m.sublabel)})` : ''}`
      ),
      `Link: ${window.location.origin}${buildSharePath()}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyShareLink = async () => {
    const fullUrl = `${window.location.origin}${buildSharePath()}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      setLinkCopied(false);
    }
  };

  const handleSaveTakeoff = () => {
    saveTakeoff({
      slug: calc.slug,
      title: preset ? preset.seoHeading : calc.shortName,
      headline: `${result.headlineValue} ${result.headlineUnit}`,
      url: buildSharePath(),
      unit,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 4500);
  };

  const embedOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://quantifybuilt.vercel.app';
  const embedUrl = `${embedOrigin}/calculators/${calc.slug}${preset ? `/${preset.presetId}` : ''}`;
  const embedSnippet = `<iframe src="${embedUrl}" title="${preset ? preset.seoHeading : calc.name} – QuantifyBuilt" width="100%" height="760" style="border:1px solid #e2e8f0;border-radius:12px;" loading="lazy"></iframe>\n<p style="font-size:12px;color:#64748b;margin-top:6px;">Powered by <a href="${embedUrl}" target="_blank" rel="noopener">QuantifyBuilt ${calc.shortName} Calculator</a></p>`;

  const handleCopyEmbed = async () => {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setEmbedCopied(true);
      setTimeout(() => setEmbedCopied(false), 1800);
    } catch {
      setEmbedCopied(false);
    }
  };

  const handleExportCsv = () => {
    const escapeCsv = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows: string[][] = [
      ['QuantifyBuilt Material Takeoff', preset ? preset.seoHeading : calc.name],
      ['Unit System', unit === 'imperial' ? 'Imperial (US)' : 'Metric (Global)'],
      ['Waste Allowance', calc.supportsWaste ? `${wastePct}%` : 'N/A'],
      [],
      ['Section', 'Item', 'Value', 'Note'],
      ['Headline', result.headlineLabel, `${result.headlineValue} ${result.headlineUnit}`, ''],
      ...result.metrics.map((m) => ['Metric', m.label, fmtMoney(m.value), fmtMoney(m.sublabel ?? '')]),
      ...result.breakdown.map((b) => ['Breakdown', b.item, fmtMoney(b.quantity), fmtMoney(b.note ?? '')]),
    ];
    const csv = rows.map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quantifybuilt-${calc.slug}${preset ? `-${preset.presetId}` : ''}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const relatedPresets = preset
    ? getSiblingPresets(calc.slug, preset.presetId, 4)
    : getPresetsForCalculator(calc.slug).slice(0, 6);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="no-print flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-3">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="hover:text-[#0F172A] dark:hover:text-white transition-colors"
        >
          Home
        </a>
        <span aria-hidden="true">/</span>
        {hub && (
          <>
            <a
              href={`/hub/${hub.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/hub/${hub.slug}`);
              }}
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              {hub.name}
            </a>
            <span aria-hidden="true">/</span>
          </>
        )}
        {preset ? (
          <>
            <a
              href={`/calculators/${calc.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/calculators/${calc.slug}`);
              }}
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              {calc.shortName}
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-[#0F172A] dark:text-slate-200 font-medium">{preset.label}</span>
          </>
        ) : (
          <span className="text-[#0F172A] dark:text-slate-200 font-medium">{calc.shortName}</span>
        )}
      </nav>

      {/* Quick Hub Tool Switcher Strip */}
      {hubCalcs.length > 1 && (
        <div className="no-print flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-4">
          {hubCalcs.map((hc) => {
            const active = hc.slug === calc.slug;
            return (
              <a
                key={hc.slug}
                href={`/calculators/${hc.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/calculators/${hc.slug}`);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-[#0F172A] dark:bg-[#F59E0B] text-white dark:text-[#0B1120] border-[#0F172A] dark:border-[#F59E0B]'
                    : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#EA580C] dark:hover:border-[#F59E0B]'
                }`}
              >
                {hc.shortName}
              </a>
            );
          })}
        </div>
      )}

      {/* Page Title */}
      <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {preset ? preset.seoHeading : calc.name}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
            {preset ? preset.description : calc.tagline}
          </p>
        </div>
        {preset && (
          <a
            href={`/calculators/${calc.slug}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/calculators/${calc.slug}`);
            }}
            className="no-print inline-flex items-center gap-1.5 text-sm font-semibold text-[#EA580C] dark:text-[#F59E0B] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Open custom {calc.shortName}</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        )}
      </header>

      {/* Above-the-Fold Split View: Inputs (Left) | Result Card + 2D SVG Blueprint (Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Card */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] rounded-xl border border-slate-200 dark:border-slate-700/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              Project Dimensions & Specs
            </h2>
            <div className="flex items-center gap-3">
              {hasPriceField && (
                <select
                  aria-label="Currency symbol"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="no-print h-7 px-1.5 rounded border border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] font-mono text-[11px] font-semibold text-[#0F172A] dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#EA580C]"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="lg:hidden no-print inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B] cursor-pointer"
              >
                <span>Results</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="no-print inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {calc.fields.map((field) => {
              if (field.showWhen && !field.showWhen(values)) return null;
              const label = unit === 'metric' && field.labelMetric ? field.labelMetric : field.labelImperial;
              const rawSuffix = unit === 'metric' ? field.unitMetric : field.unitImperial;
              const unitSuffix = rawSuffix ? fmtMoney(rawSuffix) : rawSuffix;

              if (field.type === 'toggle') {
                const checked = Boolean(values[field.id]);
                return (
                  <label
                    key={field.id}
                    className="flex items-center justify-between gap-3 py-2 cursor-pointer"
                  >
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {label}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      onClick={() => handleFieldChange(field.id, !checked)}
                      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                        checked ? 'bg-[#EA580C] dark:bg-[#F59E0B]' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          checked ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </label>
                );
              }

              if (field.type === 'select' && field.options) {
                return (
                  <div key={field.id}>
                    <label
                      htmlFor={`field-${field.id}`}
                      className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                    >
                      {label}
                    </label>
                    <select
                      id={`field-${field.id}`}
                      value={String(values[field.id] ?? field.defaultValue)}
                      onChange={(e) => handleFieldChange(field.id, e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] text-sm font-medium text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#EA580C] dark:focus:ring-[#F59E0B]"
                    >
                      {field.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {unit === 'metric' && opt.labelMetric ? opt.labelMetric : opt.labelImperial}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              return (
                <div key={field.id}>
                  <label
                    htmlFor={`field-${field.id}`}
                    className="flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    <span>{label}</span>
                    {unitSuffix && (
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {unitSuffix}
                      </span>
                    )}
                  </label>
                  <input
                    id={`field-${field.id}`}
                    type="number"
                    inputMode="decimal"
                    min={field.min}
                    max={field.max}
                    step={field.step ?? 'any'}
                    value={values[field.id] as number}
                    onChange={(e) =>
                      handleFieldChange(field.id, e.target.value === '' ? 0 : Math.max(0, parseFloat(e.target.value)))
                    }
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] font-mono text-sm font-semibold tabular-nums text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#EA580C] dark:focus:ring-[#F59E0B]"
                  />
                </div>
              );
            })}

            {/* Waste Factor Selector */}
            {calc.supportsWaste && (
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Waste / Overage Allowance
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B]">
                    +{wastePct}%
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Waste factor percentage"
                  className="grid grid-cols-4 gap-2"
                >
                  {WASTE_OPTIONS.map((pct) => {
                    const active = wastePct === pct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setWastePct(pct)}
                        className={`h-11 rounded-lg font-mono text-sm font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EA580C] dark:bg-[#F59E0B] text-white dark:text-[#0B1120] border-[#EA580C] dark:border-[#F59E0B]'
                            : 'bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:border-[#EA580C] dark:hover:border-[#F59E0B]'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Instant Result Card + Live 2D SVG Blueprint */}
        <div ref={resultRef} className="lg:col-span-7 space-y-5 scroll-mt-24">
          {/* Primary Result Card */}
          <div className="bg-white dark:bg-[#1E293B] rounded-xl border border-slate-200 dark:border-slate-700/80 overflow-hidden">
            <div className="p-5 sm:p-6 bg-[#0F172A] dark:bg-[#0B1120] text-white flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-300">{result.headlineLabel}</p>
                  <div className="mt-1 flex items-baseline gap-2.5 flex-wrap">
                    <span className="font-mono text-4xl sm:text-5xl font-bold tracking-tight tabular-nums text-[#F59E0B]">
                      {result.headlineValue}
                    </span>
                    <span className="font-display text-xl font-semibold text-slate-200">
                      {result.headlineUnit}
                    </span>
                  </div>
                </div>

                {/* Action Toolbar: Copy, Share Link, Save, CSV, Print */}
                <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
                  >
                    {linkCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>{linkCopied ? 'Link Copied' : 'Share'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveTakeoff}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
                  >
                    {savedToast ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Bookmark className="w-3.5 h-3.5" />}
                    <span>{savedToast ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmbedOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Embed</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print</span>
                  </button>
                </div>
              </div>
              {savedToast && (
                <div className="no-print flex items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs text-emerald-300">
                  <span>Saved to your project takeoff sheet.</span>
                  <a
                    href="/takeoff-list"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/takeoff-list');
                    }}
                    className="font-semibold text-[#F59E0B] hover:underline whitespace-nowrap"
                  >
                    View Takeoff Sheet →
                  </a>
                </div>
              )}
            </div>

            {/* Key Secondary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700/80 border-b border-slate-200 dark:border-slate-700/80">
              {result.metrics.map((metric) => (
                <div key={metric.label} className="p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{metric.label}</p>
                  <p className="mt-1 font-mono text-lg sm:text-xl font-bold tabular-nums text-[#0F172A] dark:text-white">
                    {fmtMoney(metric.value)}
                  </p>
                  {metric.sublabel && (
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {fmtMoney(metric.sublabel)}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Live Blueprint Diagram */}
            <div className="p-4 sm:p-5">
              <BlueprintDiagram slug={calc.slug} data={result.diagramData} unit={unit} />
            </div>

            {/* Code / Practical Alert */}
            {result.codeAlert && (
              <div
                className={`mx-4 sm:mx-5 mb-5 p-3.5 rounded-lg border flex items-start gap-2.5 text-xs sm:text-sm ${
                  result.codeAlert.status === 'warning'
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                    : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {result.codeAlert.status === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                )}
                <span>{result.codeAlert.text}</span>
              </div>
            )}

            {/* Detailed Line Breakdown */}
            <div className="border-t border-slate-200 dark:border-slate-700/80 px-5 py-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Material Takeoff Breakdown
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenChatWithContext(contextSummary)}
                  className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B] hover:underline cursor-pointer"
                >
                  <MessageSquareText className="w-3.5 h-3.5" />
                  <span>Ask Estimator</span>
                </button>
              </div>
              <dl className="divide-y divide-slate-100 dark:divide-slate-800">
                {result.breakdown.map((row) => (
                  <div key={row.item} className="py-2 flex items-center justify-between gap-4 text-xs sm:text-sm">
                    <dt className="text-slate-600 dark:text-slate-400">{row.item}</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-slate-100 text-right">
                      {fmtMoney(row.quantity)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* CLS-Safe Horizontal Leaderboard Ad Slot (safely spaced away from inputs) */}
      <div className="mt-8">
        <AdSlot format="leaderboard" />
      </div>

      {/* Popular Presets / Sibling Preset Links */}
      {relatedPresets.length > 0 && (
        <section className="cv-auto mt-10">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              {preset ? 'Other Popular Preset Sizes' : `Common ${calc.shortName} Sizes`}
            </h2>
            <a
              href="/presets"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/presets');
              }}
              className="text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B] hover:underline whitespace-nowrap"
            >
              All size guides →
            </a>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {relatedPresets.map((p) => (
              <a
                key={`${p.slug}-${p.presetId}`}
                href={`/calculators/${p.slug}/${p.presetId}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/calculators/${p.slug}/${p.presetId}`);
                }}
                className="group flex items-center justify-between gap-2 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] hover:border-[#EA580C] dark:hover:border-[#F59E0B] transition-colors"
              >
                <span className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 group-hover:text-[#EA580C] dark:group-hover:text-[#F59E0B] truncate">
                  {p.shortTitle}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#EA580C] dark:group-hover:text-[#F59E0B]" />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Next-Step Project Tools Action Bar */}
      <section className="cv-auto mt-10">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white mb-3">
          Next-Step Project Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {calc.nextSteps.map((step) => {
            const target = getCalculator(step.slug);
            if (!target) return null;
            return (
              <a
                key={step.slug}
                href={`/calculators/${step.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/calculators/${step.slug}`);
                }}
                className="group p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] hover:border-[#EA580C] dark:hover:border-[#F59E0B] transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white group-hover:text-[#EA580C] dark:group-hover:text-[#F59E0B]">
                    {step.label}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    {step.reason}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B]">
                  Open calculator <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* Formula & Semantic Reference Table */}
      <section className="cv-auto mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">
              How It&apos;s Calculated: {calc.formulaTitle}
            </h2>
            <div className="mt-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] p-4 space-y-2">
              {calc.formulaEquations.map((eq) => (
                <p key={eq} className="font-mono text-xs sm:text-sm text-[#0F172A] dark:text-slate-200 leading-relaxed">
                  {eq}
                </p>
              ))}
            </div>
          </div>

          <div className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300 max-w-[70ch]">
            {calc.referenceText.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A]">
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                {calc.referenceTable.title}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                    {calc.referenceTable.headers.map((h) => (
                      <th key={h} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {calc.referenceTable.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className={`px-3.5 py-2.5 ${
                            ci === 0
                              ? 'font-medium text-[#0F172A] dark:text-slate-100'
                              : 'font-mono tabular-nums text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* CLS-Safe Rectangle Ad Slot Below Formula Table */}
      <div className="mt-10 max-w-md mx-auto lg:mx-0">
        <AdSlot format="rectangle" />
      </div>

      {/* Interactive FAQ Accordion */}
      <section className="cv-auto mt-12 max-w-4xl">
        <h2 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white mb-4">
          Frequently Asked Builder Questions
        </h2>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] divide-y divide-slate-200 dark:divide-slate-700/80 overflow-hidden">
          {calc.faqs.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <span className="font-display text-sm sm:text-base font-semibold text-[#0F172A] dark:text-white">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${
                      open ? 'rotate-180 text-[#EA580C] dark:text-[#F59E0B]' : ''
                    }`}
                  />
                </button>
                {open && (
                  <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Embed Calculator Widget Modal */}
      {embedOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Embed calculator widget"
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          onClick={() => setEmbedOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] p-5 sm:p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                  Embed This Calculator
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Add this free {calc.shortName} tool to your contractor site, blog, or project portal.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close embed modal"
                onClick={() => setEmbedOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              readOnly
              rows={5}
              value={embedSnippet}
              aria-label="Embed HTML code"
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] font-mono text-xs text-[#0F172A] dark:text-slate-200 focus:outline-none"
            />
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEmbedOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCopyEmbed}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] text-white dark:text-[#0B1120] cursor-pointer"
              >
                {embedCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{embedCopied ? 'Code Copied' : 'Copy Embed Code'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
