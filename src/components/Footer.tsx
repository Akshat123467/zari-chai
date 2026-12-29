import { HUBS, getCalculatorsByHub } from '../lib/calculators.ts';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const year = new Date().getFullYear();

  const link = (path: string, label: string) => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(path);
      }}
      className="text-sm text-slate-600 dark:text-slate-400 hover:text-[#EA580C] dark:hover:text-[#F59E0B] transition-colors"
    >
      {label}
    </a>
  );

  return (
    <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-10 border-b border-slate-200 dark:border-slate-800">
          {HUBS.map((hub) => {
            const calcs = getCalculatorsByHub(hub.slug);
            return (
              <div key={hub.slug}>
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-slate-100 mb-3">
                  <a
                    href={`/hub/${hub.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/hub/${hub.slug}`);
                    }}
                    className="hover:text-[#EA580C] dark:hover:text-[#F59E0B] transition-colors"
                  >
                    {hub.name}
                  </a>
                </h3>
                <ul className="space-y-2">
                  {calcs.map((c) => (
                    <li key={c.slug}>{link(`/calculators/${c.slug}`, c.shortName)}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="pt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display font-bold text-base text-[#0F172A] dark:text-white">
              QuantifyBuilt
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
              Material estimates are for planning purposes only. Always verify field measurements, structural specifications, and local building codes with a licensed professional before ordering materials.
            </p>
          </div>
          <nav aria-label="Legal and site links" className="flex flex-wrap items-center gap-x-5 gap-y-2 shrink-0">
            {link('/presets', 'Size Guides')}
            {link('/takeoff-list', 'Takeoff Sheet')}
            {link('/photo-takeoff', 'Photo Takeoff')}
            {link('/about', 'About')}
            {link('/contact', 'Contact')}
            {link('/privacy-policy', 'Privacy Policy')}
            {link('/terms', 'Terms')}
          </nav>
        </div>

        <p className="mt-6 text-xs text-slate-400 dark:text-slate-500">
          © {year} QuantifyBuilt. All calculations run directly in your browser.
        </p>
      </div>
    </footer>
  );
}
