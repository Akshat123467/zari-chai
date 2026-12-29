import { ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { HUBS, getCalculatorsByHub } from '../lib/calculators.ts';
import { ALL_PRESETS } from '../lib/presets.ts';
import type { HubSlug } from '../lib/types.ts';

interface PresetsDirectoryViewProps {
  onNavigate: (path: string) => void;
}

export function PresetsDirectoryView({ onNavigate }: PresetsDirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [hubFilter, setHubFilter] = useState<'all' | HubSlug>('all');
  const [unitFilter, setUnitFilter] = useState<'all' | 'imperial' | 'metric'>('all');

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_PRESETS.filter((p) => {
      if (unitFilter === 'metric' && p.defaultUnit !== 'metric') return false;
      if (unitFilter === 'imperial' && p.defaultUnit === 'metric') return false;
      if (q) {
        const hay = `${p.label} ${p.seoHeading} ${p.description} ${p.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, unitFilter]);

  const hubsToRender = hubFilter === 'all' ? HUBS : HUBS.filter((h) => h.slug === hubFilter);

  const metricCount = ALL_PRESETS.filter((p) => p.defaultUnit === 'metric').length;
  const imperialCount = ALL_PRESETS.length - metricCount;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-4">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="hover:text-[#0F172A] dark:hover:text-white"
        >
          Home
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#0F172A] dark:text-slate-200 font-medium">Project Size Guides</span>
      </nav>

      <header className="mb-8">
        <p className="font-mono text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B]">
          {ALL_PRESETS.length} Pre-Filled Guides · {imperialCount} US Imperial · {metricCount} Global Metric
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-white">
          Construction Project Size Guides
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          Jump straight into pre-calculated takeoffs for the most common slab, driveway, garage, stair, roof, deck, fence, drywall, tile, and paint dimensions.
        </p>
      </header>

      {/* Search & Filter Controls */}
      <div className="bg-white dark:bg-[#1E293B] rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter sizes (e.g., 24x24, 3x4m, driveway, ceiling, bathroom)..."
              aria-label="Filter size guides"
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by unit standard"
            className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 self-start"
          >
            {(['all', 'imperial', 'metric'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setUnitFilter(mode)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  unitFilter === mode
                    ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {mode === 'all' ? 'All Units' : mode === 'imperial' ? 'US Imperial' : 'Metric (m/cm)'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setHubFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
              hubFilter === 'all'
                ? 'bg-[#0F172A] dark:bg-[#F59E0B] text-white dark:text-[#0B1120] border-[#0F172A] dark:border-[#F59E0B]'
                : 'bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            All Hubs
          </button>
          {HUBS.map((hub) => (
            <button
              key={hub.slug}
              type="button"
              onClick={() => setHubFilter(hub.slug)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                hubFilter === hub.slug
                  ? 'bg-[#0F172A] dark:bg-[#F59E0B] text-white dark:text-[#0B1120] border-[#0F172A] dark:border-[#F59E0B]'
                  : 'bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {hub.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped Directory */}
      <div className="space-y-10">
        {hubsToRender.map((hub) => {
          const calcs = getCalculatorsByHub(hub.slug);
          const hubHasAny = calcs.some((c) => filteredPresets.some((p) => p.slug === c.slug));
          if (!hubHasAny) return null;

          return (
            <section key={hub.slug} className="space-y-5">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-2 flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">
                  {hub.name}
                </h2>
                <a
                  href={`/hub/${hub.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/hub/${hub.slug}`);
                  }}
                  className="text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B] hover:underline whitespace-nowrap"
                >
                  Open Hub
                </a>
              </div>

              <div className="space-y-6">
                {calcs.map((calc) => {
                  const list = filteredPresets.filter((p) => p.slug === calc.slug);
                  if (list.length === 0) return null;
                  return (
                    <div key={calc.slug}>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-slate-100">
                          {calc.name}
                        </h3>
                        <a
                          href={`/calculators/${calc.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/calculators/${calc.slug}`);
                          }}
                          className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#EA580C] dark:hover:text-[#F59E0B] whitespace-nowrap"
                        >
                          Custom calculator →
                        </a>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {list.map((p) => (
                          <a
                            key={`${p.slug}-${p.presetId}`}
                            href={`/calculators/${p.slug}/${p.presetId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(`/calculators/${p.slug}/${p.presetId}`);
                            }}
                            className="group p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] hover:border-[#EA580C] dark:hover:border-[#F59E0B] transition-colors flex flex-col justify-between gap-2"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-[#0F172A] dark:text-white group-hover:text-[#EA580C] dark:group-hover:text-[#F59E0B] truncate">
                                  {p.shortTitle}
                                </span>
                                {p.defaultUnit === 'metric' && (
                                  <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                                    METRIC
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                                {p.description}
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#EA580C] dark:text-[#F59E0B]">
                              View estimate <ArrowRight className="w-3 h-3" />
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
