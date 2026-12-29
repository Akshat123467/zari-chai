import { Menu, MessageSquareText, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { HUBS } from '../lib/calculators.ts';
import type { UnitSystem } from '../lib/types.ts';

interface HeaderProps {
  currentPath: string;
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onNavigate: (path: string) => void;
  onOpenChat: () => void;
}

export function Header({
  currentPath,
  unit,
  onUnitChange,
  darkMode,
  onToggleDark,
  onNavigate,
  onOpenChat,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const go = (path: string) => {
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  return (
    <div className="sticky top-0 z-40 no-print bg-[#FFFFFF]/95 dark:bg-[#0B1120]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
      {/* Main Top Bar: 3 clean zones */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 h-[52px] sm:h-[60px] flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#EA580C] rounded-sm"
        >
          QuantifyBuilt
        </a>

        {/* Zone 2: Clean single-line nav links */}
        <nav
          aria-label="Primary categories"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {HUBS.map((hub) => {
            const active = currentPath === `/hub/${hub.slug}`;
            return (
              <a
                key={hub.slug}
                href={`/hub/${hub.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(`/hub/${hub.slug}`);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors border-b-2 py-1 ${
                  active
                    ? 'text-[#0F172A] dark:text-white border-[#EA580C] dark:border-[#F59E0B]'
                    : 'border-transparent hover:text-[#0F172A] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {hub.shortName}
              </a>
            );
          })}
          <a
            href="/photo-takeoff"
            onClick={(e) => {
              e.preventDefault();
              go('/photo-takeoff');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors border-b-2 py-1 ${
              currentPath === '/photo-takeoff'
                ? 'text-[#0F172A] dark:text-white border-[#EA580C] dark:border-[#F59E0B]'
                : 'border-transparent hover:text-[#0F172A] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            Photo Takeoff
          </a>
        </nav>

        {/* Zone 3: Primary Action + Mobile menu button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] text-white dark:text-[#0B1120] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
          >
            <MessageSquareText className="w-4 h-4 shrink-0" />
            <span>Estimator Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Slim Global Unit Switcher & Theme Bar (36px height) */}
      <div className="border-t border-slate-100 dark:border-slate-800/80 bg-[#F8FAFC] dark:bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[36px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
              Units:
            </span>
            <div
              role="group"
              aria-label="Global measurement system"
              className="inline-flex items-center p-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800"
            >
              <button
                type="button"
                onClick={() => onUnitChange('imperial')}
                className={`px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold rounded-[5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  unit === 'imperial'
                    ? 'bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                Imperial (US)
              </button>
              <button
                type="button"
                onClick={() => onUnitChange('metric')}
                className={`px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold rounded-[5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  unit === 'metric'
                    ? 'bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                Metric (Global)
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 text-[#F59E0B]" /> : <Moon className="w-3.5 h-3.5 text-slate-500" />}
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] px-4 py-3 space-y-1"
        >
          {HUBS.map((hub) => (
            <a
              key={hub.slug}
              href={`/hub/${hub.slug}`}
              onClick={(e) => {
                e.preventDefault();
                go(`/hub/${hub.slug}`);
              }}
              className="block px-3 py-2.5 rounded-md text-sm font-medium text-[#0F172A] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {hub.name}
            </a>
          ))}
          <a
            href="/photo-takeoff"
            onClick={(e) => {
              e.preventDefault();
              go('/photo-takeoff');
            }}
            className="block px-3 py-2.5 rounded-md text-sm font-semibold text-[#EA580C] dark:text-[#F59E0B] hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Jobsite Photo Takeoff
          </a>
        </nav>
      )}
    </div>
  );
}
