/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { CalculatorView } from './components/CalculatorView.tsx';
import { EstimatorChatDrawer } from './components/EstimatorChatDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { HomeView } from './components/HomeView.tsx';
import { HubView } from './components/HubView.tsx';
import { PhotoTakeoffView } from './components/PhotoTakeoffView.tsx';
import { PolicyPages } from './components/PolicyPages.tsx';
import { PresetsDirectoryView } from './components/PresetsDirectoryView.tsx';
import { TakeoffSheetView } from './components/TakeoffSheetView.tsx';
import { getCalculator, getHub } from './lib/calculators.ts';
import { getPreset } from './lib/presets.ts';
import { getRouteSeo } from './lib/seo.ts';
import type { UnitSystem } from './lib/types.ts';

function syncClientSeo(pathname: string) {
  const siteUrl = window.location.origin;
  const seo = getRouteSeo(pathname, siteUrl);
  document.title = seo.title;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', seo.description);
  setMeta('meta[property="og:title"]', seo.title);
  setMeta('meta[property="og:description"]', seo.description);
  setMeta('meta[property="og:image"]', `${siteUrl}/og-image.jpg`);
  setMeta('meta[name="twitter:title"]', seo.title);
  setMeta('meta[name="twitter:description"]', seo.description);
  setMeta('meta[name="twitter:image"]', `${siteUrl}/og-image.jpg`);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', `${siteUrl}${seo.canonicalPath === '/' ? '/' : seo.canonicalPath}`);
}

export default function App() {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [unit, setUnit] = useState<UnitSystem>(() => {
    try {
      const saved = localStorage.getItem('btc-unit');
      return saved === 'metric' ? 'metric' : 'imperial';
    } catch {
      return 'imperial';
    }
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('btc-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [chatOpen, setChatOpen] = useState(false);
  const [chatContext, setChatContext] = useState('');
  const [chatPrompt, setChatPrompt] = useState<string | undefined>(undefined);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('btc-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('btc-unit', unit);
    } catch {
      // ignore
    }
  }, [unit]);

  useEffect(() => {
    const onPopState = () => {
      setPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    syncClientSeo(path);
  }, [path]);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenChatWithContext = useCallback((summary: string) => {
    setChatContext(summary);
    setChatPrompt('Review my current calculation and tell me any practical tips or waste allowances to double check.');
    setChatOpen(true);
  }, []);

  const renderMain = () => {
    const parts = path.split('/').filter(Boolean);

    if (parts.length === 0) {
      return <HomeView onNavigate={navigate} />;
    }

    if (parts[0] === 'hub' && parts[1]) {
      const hub = getHub(parts[1]);
      if (hub) return <HubView hub={hub} onNavigate={navigate} />;
    }

    if (parts[0] === 'calculators' && parts[1]) {
      const calc = getCalculator(parts[1]);
      if (calc) {
        if (parts[2]) {
          const preset = getPreset(calc.slug, parts[2]);
          if (preset) {
            return (
              <CalculatorView
                calc={calc}
                preset={preset}
                unit={unit}
                onUnitChange={setUnit}
                onNavigate={navigate}
                onOpenChatWithContext={handleOpenChatWithContext}
                onContextUpdate={setChatContext}
              />
            );
          }
        } else {
          return (
            <CalculatorView
              calc={calc}
              unit={unit}
              onUnitChange={setUnit}
              onNavigate={navigate}
              onOpenChatWithContext={handleOpenChatWithContext}
              onContextUpdate={setChatContext}
            />
          );
        }
      }
    }

    if (parts[0] === 'photo-takeoff' && parts.length === 1) {
      return <PhotoTakeoffView unit={unit} onNavigate={navigate} />;
    }

    if (parts[0] === 'presets' && parts.length === 1) {
      return <PresetsDirectoryView onNavigate={navigate} />;
    }

    if (parts[0] === 'takeoff-list' && parts.length === 1) {
      return <TakeoffSheetView onNavigate={navigate} />;
    }

    if (
      parts.length === 1 &&
      (parts[0] === 'about' || parts[0] === 'contact' || parts[0] === 'privacy-policy' || parts[0] === 'terms')
    ) {
      return <PolicyPages page={parts[0]} onNavigate={navigate} />;
    }

    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <p className="font-mono text-sm font-semibold text-[#EA580C] dark:text-[#F59E0B]">404</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#0F172A] dark:text-white">
          Page not found
        </h1>
        <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
          The calculator or dimension guide you requested does not exist. Jump back to all 15 tools below.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] text-white dark:text-[#0B1120] cursor-pointer"
          >
            Back to Home
          </button>
          <button
            type="button"
            onClick={() => navigate('/calculators/concrete-slab')}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-600 text-[#0F172A] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Concrete Calculator
          </button>
        </div>
      </section>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]">
      <Header
        currentPath={path}
        unit={unit}
        onUnitChange={setUnit}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onNavigate={navigate}
        onOpenChat={() => {
          setChatPrompt(undefined);
          setChatOpen(true);
        }}
      />

      <main className="flex-1">{renderMain()}</main>

      <Footer onNavigate={navigate} />

      <EstimatorChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        contextSummary={chatContext}
        initialPrompt={chatPrompt}
      />
    </div>
  );
}
