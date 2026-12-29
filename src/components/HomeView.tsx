import { ArrowRight, Bookmark, Camera, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HERO_IMAGE, HUB_IMAGES } from '../data/images.ts';
import { ALL_CALCULATORS, HUBS, getCalculatorsByHub } from '../lib/calculators.ts';
import { ALL_PRESETS } from '../lib/presets.ts';
import { deleteSavedTakeoff, loadSavedTakeoffs, type SavedTakeoff } from '../lib/savedEstimates.ts';

interface HomeViewProps {
  onNavigate: (path: string) => void;
}

const FEATURED_PRESETS = [
  '10x12',
  '24x24-garage',
  'driveway',
  '10-foot-ceiling',
  '12x16',
  '100ft-privacy',
  '6-12-gable',
  '10x12-kitchen',
];

export function HomeView({ onNavigate }: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState<SavedTakeoff[]>([]);

  useEffect(() => {
    setSaved(loadSavedTakeoffs());
  }, []);

  const filteredCalcs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_CALCULATORS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [query]);

  const popularPresets = ALL_PRESETS.filter((p) => FEATURED_PRESETS.includes(p.presetId)).slice(0, 8);

  return (
    <div>
      {/* Hero Split Section */}
      <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wide text-[#EA580C] dark:text-[#F59E0B]">
              15 Construction Calculators · Imperial & Metric
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0F172A] dark:text-white leading-[1.08]">
              Fast material takeoffs built for the real jobsite.
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Estimate concrete yards, rebar grids, brick walls, gravel tonnage, stair stringers, roof pitch, deck boards, drywall, tile, and paint with live 2D blueprint diagrams and instant waste-factor adjustments.
            </p>

            {/* Instant Search Bar */}
            <div className="relative mt-6 max-w-lg">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Jump to a tool (e.g., concrete, stair, roof, tile)..."
                  aria-label="Search calculators"
                  className="w-full h-12 pl-10 pr-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C] dark:focus:ring-[#F59E0B]"
                />
              </div>
              {filteredCalcs.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-lg overflow-hidden z-20 divide-y divide-slate-100 dark:divide-slate-700">
                  {filteredCalcs.map((calc) => (
                    <button
                      key={calc.slug}
                      type="button"
                      onClick={() => {
                        setQuery('');
                        onNavigate(`/calculators/${calc.slug}`);
                      }}
                      className="w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-[#0F172A] dark:text-white">
                        {calc.name}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#EA580C] dark:text-[#F59E0B] shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="/calculators/concrete-slab"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/calculators/concrete-slab');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] text-white dark:text-[#0B1120] transition-colors whitespace-nowrap"
              >
                <span>Open Concrete Calculator</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/photo-takeoff"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/photo-takeoff');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-600 text-[#0F172A] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Camera className="w-4 h-4 text-[#EA580C] dark:text-[#F59E0B]" />
                <span>Analyze Jobsite Photo</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800">
              <img
                src={HERO_IMAGE}
                alt="Architectural blueprints, concrete test cube, steel tape measure, and orange marking pencil on an estimator desk"
                referrerPolicy="no-referrer"
                fetchPriority="high"
                decoding="sync"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent flex items-end p-5">
                <p className="text-xs sm:text-sm font-medium text-white">
                  Instant waste allowance toggles · Live SVG diagrams · {ALL_PRESETS.length} pre-filled dimension guides
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Saved Takeoffs (only shown when user has saved estimates) */}
      {saved.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[#EA580C] dark:text-[#F59E0B]" />
              <span>Your Saved Takeoffs</span>
            </h2>
            <div className="flex items-center gap-4 shrink-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {saved.length} saved locally
              </span>
              <a
                href="/takeoff-list"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/takeoff-list');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B] hover:underline whitespace-nowrap"
              >
                <span>Open Full Takeoff Sheet</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {saved.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] p-3.5 flex items-start justify-between gap-2"
              >
                <a
                  href={item.url}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.url);
                  }}
                  className="min-w-0 flex-1 group"
                >
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white group-hover:text-[#EA580C] dark:group-hover:text-[#F59E0B] truncate">
                    {item.title}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B]">
                    {item.headline}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {item.unit === 'metric' ? 'Metric' : 'Imperial'}
                  </p>
                </a>
                <button
                  type="button"
                  aria-label={`Remove saved takeoff ${item.title}`}
                  onClick={() => setSaved(deleteSavedTakeoff(item.id))}
                  className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4 Semantic Category Hubs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              Browse All 15 Calculators by Trade
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Organized into four specialized estimating hubs with shared Imperial and Metric unit conversion.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {HUBS.map((hub) => {
            const calcs = getCalculatorsByHub(hub.slug);
            return (
              <div
                key={hub.slug}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] overflow-hidden flex flex-col"
              >
                <a
                  href={`/hub/${hub.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/hub/${hub.slug}`);
                  }}
                  className="block relative h-44 bg-slate-200 dark:bg-slate-800 overflow-hidden group"
                >
                  <img
                    src={HUB_IMAGES[hub.slug]}
                    alt={`${hub.name} construction site reference`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-end p-5">
                    <div>
                      <p className="text-xs font-mono text-[#F59E0B]">
                        {calcs.length} tools
                      </p>
                      <h3 className="font-display text-xl font-bold text-white">
                        {hub.name}
                      </h3>
                    </div>
                  </div>
                </a>

                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                    {hub.description}
                  </p>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-700/70 mt-auto">
                    {calcs.map((calc) => (
                      <li key={calc.slug}>
                        <a
                          href={`/calculators/${calc.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/calculators/${calc.slug}`);
                          }}
                          className="py-2.5 flex items-center justify-between gap-3 group text-sm"
                        >
                          <span className="font-semibold text-[#0F172A] dark:text-slate-100 group-hover:text-[#EA580C] dark:group-hover:text-[#F59E0B] transition-colors">
                            {calc.name}
                          </span>
                          <ArrowRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#EA580C] dark:group-hover:text-[#F59E0B]" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Popular Real-World Dimensions Strip */}
      <section className="cv-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">
                Popular Pre-Filled Project Dimensions
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Instant answers for the most common slab, driveway, stair, deck, fence, and room sizes.
              </p>
            </div>
            <a
              href="/presets"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/presets');
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EA580C] dark:text-[#F59E0B] hover:underline whitespace-nowrap shrink-0"
            >
              <span>Browse all {ALL_PRESETS.length} size guides</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {popularPresets.map((preset) => (
              <a
                key={`${preset.slug}-${preset.presetId}`}
                href={`/calculators/${preset.slug}/${preset.presetId}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/calculators/${preset.slug}/${preset.presetId}`);
                }}
                className="group p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#1E293B] hover:border-[#EA580C] dark:hover:border-[#F59E0B] transition-colors"
              >
                <p className="font-display text-sm font-bold text-[#0F172A] dark:text-white group-hover:text-[#EA580C] dark:group-hover:text-[#F59E0B]">
                  {preset.label}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {preset.description}
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
