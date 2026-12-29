import { ArrowRight } from 'lucide-react';
import { HUB_IMAGES } from '../data/images.ts';
import { HUBS, getCalculatorsByHub } from '../lib/calculators.ts';
import { getPresetsForCalculator } from '../lib/presets.ts';
import type { HubDef } from '../lib/types.ts';

interface HubViewProps {
  hub: HubDef;
  onNavigate: (path: string) => void;
}

export function HubView({ hub, onNavigate }: HubViewProps) {
  const calcs = getCalculatorsByHub(hub.slug);
  const otherHubs = HUBS.filter((h) => h.slug !== hub.slug);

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
        <span className="text-[#0F172A] dark:text-slate-200 font-medium">{hub.name}</span>
      </nav>

      {/* Hub Header Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mb-10">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="font-mono text-xs font-semibold text-[#EA580C] dark:text-[#F59E0B]">
            Estimating Hub · {calcs.length} Calculators
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {hub.name} Calculators
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            {hub.longDescription}
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="h-48 lg:h-full min-h-[180px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800">
            <img
              src={HUB_IMAGES[hub.slug]}
              alt={`${hub.name} jobsite visual`}
              referrerPolicy="no-referrer"
              fetchPriority="high"
              decoding="sync"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Hub Calculator Cards */}
      <div className="space-y-6">
        {calcs.map((calc) => {
          const presets = getPresetsForCalculator(calc.slug);
          return (
            <article
              key={calc.slug}
              className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] p-5 sm:p-6"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-white">
                    <a
                      href={`/calculators/${calc.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/calculators/${calc.slug}`);
                      }}
                      className="hover:text-[#EA580C] dark:hover:text-[#F59E0B] transition-colors"
                    >
                      {calc.name}
                    </a>
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {calc.description}
                  </p>
                </div>

                <a
                  href={`/calculators/${calc.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/calculators/${calc.slug}`);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] text-white dark:text-[#0B1120] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open Tool</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              {presets.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700/70">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
                    Pre-filled quick estimates:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {presets.map((p) => (
                      <a
                        key={p.presetId}
                        href={`/calculators/${p.slug}/${p.presetId}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/calculators/${p.slug}/${p.presetId}`);
                        }}
                        className="px-3 py-1.5 rounded-md text-xs font-semibold border border-slate-200 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-700 dark:text-slate-200 hover:border-[#EA580C] dark:hover:border-[#F59E0B] hover:text-[#EA580C] dark:hover:text-[#F59E0B] transition-colors"
                      >
                        {p.shortTitle}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Other Trade Hubs */}
      <section className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white mb-4">
          Explore Other Estimating Hubs
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {otherHubs.map((oh) => (
            <a
              key={oh.slug}
              href={`/hub/${oh.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/hub/${oh.slug}`);
              }}
              className="group p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] hover:border-[#EA580C] dark:hover:border-[#F59E0B] transition-colors"
            >
              <p className="font-display text-base font-bold text-[#0F172A] dark:text-white group-hover:text-[#EA580C] dark:group-hover:text-[#F59E0B]">
                {oh.name}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {oh.description}
              </p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
