import { CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface PolicyPageProps {
  page: 'about' | 'contact' | 'privacy-policy' | 'terms';
  onNavigate: (path: string) => void;
}

export function PolicyPages({ page, onNavigate }: PolicyPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  const breadcrumbLabel =
    page === 'about'
      ? 'About'
      : page === 'contact'
      ? 'Contact'
      : page === 'privacy-policy'
      ? 'Privacy Policy'
      : 'Terms of Use';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-5">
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
        <span className="text-[#0F172A] dark:text-slate-200 font-medium">{breadcrumbLabel}</span>
      </nav>

      <article className="bg-white dark:bg-[#1E293B] rounded-xl border border-slate-200 dark:border-slate-700 p-6 sm:p-10 space-y-6 text-slate-700 dark:text-slate-300 leading-relaxed">
        {page === 'about' && (
          <>
            <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white">About QuantifyBuilt</h1>
            <p>
              QuantifyBuilt is a fast, browser-based suite of 15 construction and material takeoff calculators built for residential contractors, estimators, remodelers, landscapers, and hands-on homeowners.
            </p>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white pt-2">Why We Built It</h2>
            <p>
              Too many estimating sites bury simple slab, gravel, stair, or drywall formulas behind pop-ups, broken unit toggles, and vague bag counts. We built every calculator around transparent equations, real-world bag yields (60lb, 80lb, and 50kg metric), live 2D SVG blueprint diagrams, and one-click switching between US Imperial and global Metric units.
            </p>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white pt-2">Our Estimation Methodology</h2>
            <p>
              Every formula references standard industry coverage rates: 45 × 80 lb concrete bags per cubic yard, 1.125 standard 8×8×16 CMU blocks per square foot, compacted bulk densities for aggregate and asphalt, IRC stair riser/tread limits (7.75 in max riser, 10 in min tread), and 3 bundles per roofing square. Waste selectors (0%, 5%, 10%, 15%) let you tailor orders cleanly to site conditions.
            </p>
          </>
        )}

        {page === 'contact' && (
          <>
            <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white">Contact QuantifyBuilt</h1>
            <p>
              Have a suggestion for a new construction calculator, regional material bag size, or formula correction? Send us a note below and our editorial engineering team will review it.
            </p>

            {submitted ? (
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-emerald-900 dark:text-emerald-100">
                    Message received
                  </p>
                  <p className="text-sm text-emerald-800 dark:text-emerald-200 mt-1">
                    Thank you, {name}. We appreciate your feedback on QuantifyBuilt.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 pt-2 max-w-xl">
                <div>
                  <label htmlFor="c-name" className="block text-sm font-medium text-[#0F172A] dark:text-slate-100 mb-1">
                    Name
                  </label>
                  <input
                    id="c-name"
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                  />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-sm font-medium text-[#0F172A] dark:text-slate-100 mb-1">
                    Email
                  </label>
                  <input
                    id="c-email"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                  />
                </div>
                <div>
                  <label htmlFor="c-msg" className="block text-sm font-medium text-[#0F172A] dark:text-slate-100 mb-1">
                    Message
                  </label>
                  <textarea
                    id="c-msg"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share a calculator idea, bag size specification, or formula note..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] text-white dark:text-[#0B1120] transition-colors cursor-pointer"
                >
                  Send Message
                </button>
              </form>
            )}
          </>
        )}

        {page === 'privacy-policy' && (
          <>
            <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white">Privacy Policy</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Effective Date: January 1, {new Date().getFullYear()}
            </p>
            <p>
              QuantifyBuilt values user privacy. Our 15 material takeoff calculators execute directly inside your browser without requiring user accounts or storing personal project histories on remote databases.
            </p>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white pt-2">Local Browser Preferences</h2>
            <p>
              We use browser local storage solely to remember your preferred measurement system (Imperial US vs. Metric Global) and display theme (Light vs. Dark Mode) between visits. You may clear these preferences at any time in your browser settings.
            </p>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white pt-2">Advertising & Cookies (Google AdSense)</h2>
            <p>
              Third-party vendors, including Google, may use cookies to serve ads based on a user&apos;s prior visits to this website or other websites. Google&apos;s use of advertising cookies enables it and its partners to serve ads to users based on their visits to QuantifyBuilt and/or other sites on the Internet. Users may opt out of personalized advertising by visiting Google Ads Settings.
            </p>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white pt-2">Estimator Chat & Photo Analysis</h2>
            <p>
              When you voluntarily submit text questions in Estimator Chat or upload a jobsite photo in Photo Takeoff, the submitted payload is sent securely through our server route to generate a response and is not stored permanently by QuantifyBuilt. Please avoid uploading personally identifiable documents or sensitive private data.
            </p>
          </>
        )}

        {page === 'terms' && (
          <>
            <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white">Terms of Use & Construction Disclaimer</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Effective Date: January 1, {new Date().getFullYear()}
            </p>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white pt-2">Estimation Purposes Only</h2>
            <p>
              All calculations, blueprint diagrams, bag yields, tonnage estimates, and chat/photo recommendations provided by QuantifyBuilt are strictly for preliminary planning and educational reference. Actual field quantities vary based on subgrade uniformity, moisture content, supplier product tolerances, compaction, and cutting waste.
            </p>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white pt-2">Building Codes & Structural Safety</h2>
            <p>
              QuantifyBuilt is not an engineering firm and does not provide stamped structural, geotechnical, or architectural advice. Code references (such as IRC stair riser and tread limits) are general guidelines only—always verify requirements with your local building department, licensed contractor, or structural engineer prior to excavation or construction.
            </p>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white pt-2">Limitation of Liability</h2>
            <p>
              By using this website, you agree that QuantifyBuilt and its operators shall not be liable for over-ordered materials, shortages, construction delays, structural defects, or project costs resulting from reliance on calculator outputs.
            </p>
          </>
        )}
      </article>
    </div>
  );
}
