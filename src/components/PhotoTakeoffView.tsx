import { AlertCircle, ArrowRight, Camera, CheckSquare, Loader2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { getCalculator } from '../lib/calculators.ts';
import type { CalculatorSlug, UnitSystem } from '../lib/types.ts';

interface PhotoAnalysis {
  projectTitle: string;
  summary: string;
  recommendedCalculator: CalculatorSlug;
  recommendedReason: string;
  suggestedWastePct: number;
  materialChecklist: Array<{ item: string; specification: string }>;
  siteObservations: string[];
  nextSteps: string[];
}

interface PhotoTakeoffViewProps {
  unit: UnitSystem;
  onNavigate: (path: string) => void;
}

export function PhotoTakeoffView({ unit, onNavigate }: PhotoTakeoffViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PhotoAnalysis | null>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image must be smaller than 8 MB.');
      return;
    }
    setError(null);
    setAnalysis(null);
    setMimeType(file.type);

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setPreviewUrl(result);
      setImageBase64(result);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!imageBase64 || loading) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          notes,
          unitSystem: unit,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not analyze the uploaded photo.');
      }
      setAnalysis(data.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const recommendedCalc = analysis ? getCalculator(analysis.recommendedCalculator) : undefined;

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
        <span className="text-[#0F172A] dark:text-slate-200 font-medium">Jobsite Photo Takeoff</span>
      </nav>

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-white">
          Jobsite Photo Takeoff Analyzer
        </h1>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
          Upload a photo of a concrete area, driveway, wall, roof framing, deck, or hand-drawn sketch to identify the right calculator, material checklist, waste allowance, and prep considerations.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload Column */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] rounded-xl border border-slate-200 dark:border-slate-700 p-5 sm:p-6 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) handleFile(file);
            }}
            className="w-full min-h-[210px] rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-[#EA580C] dark:hover:border-[#F59E0B] bg-[#F8FAFC] dark:bg-[#0F172A] flex flex-col items-center justify-center p-4 text-center transition-colors overflow-hidden cursor-pointer"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Uploaded jobsite preview"
                className="w-full max-h-72 object-contain rounded-lg"
              />
            ) : (
              <>
                <Upload className="w-8 h-8 text-[#EA580C] dark:text-[#F59E0B] mb-2" />
                <p className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Click or drop a jobsite photo
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  JPG, PNG, or WebP up to 8 MB
                </p>
              </>
            )}
          </button>

          <div>
            <label
              htmlFor="photo-notes"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Project notes (optional)
            </label>
            <textarea
              id="photo-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Planning a 4-inch backyard patio with gravel base, or replacing these deck boards..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-[#0F172A] px-3 py-2 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#EA580C] dark:focus:ring-[#F59E0B]"
            />
          </div>

          <button
            type="button"
            disabled={!imageBase64 || loading}
            onClick={handleAnalyze}
            className="w-full h-11 rounded-lg font-semibold text-sm bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] disabled:opacity-50 text-white dark:text-[#0B1120] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing Photo...</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" />
                <span>Analyze Jobsite Photo</span>
              </>
            )}
          </button>

          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3 flex items-start gap-2 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Visual photo analysis helps organize your scope and checklist. Always confirm exact tape-measure dimensions on site before ordering materials.
          </p>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-7">
          {!analysis && !loading && (
            <div className="blueprint-grid rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-[#1E293B]/60 min-h-[340px] flex flex-col items-center justify-center p-8 text-center">
              <Camera className="w-10 h-10 text-slate-400 mb-3" />
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                Ready for Site Triage
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md">
                Upload a photo of a room, driveway, framing layout, concrete slab, or sketch to receive a structured material checklist and direct link to the matching calculator.
              </p>
            </div>
          )}

          {loading && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] min-h-[340px] flex flex-col items-center justify-center p-8 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#EA580C] dark:text-[#F59E0B] mb-3" />
              <p className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                Inspecting surface conditions and materials...
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Using {unit === 'metric' ? 'Metric' : 'Imperial'} specs
              </p>
            </div>
          )}

          {analysis && !loading && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] overflow-hidden">
              <div className="p-6 bg-[#0F172A] dark:bg-[#0B1120] text-white">
                <p className="font-mono text-xs text-[#F59E0B]">
                  Suggested Waste Factor: +{analysis.suggestedWastePct}%
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold">{analysis.projectTitle}</h2>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">{analysis.summary}</p>
              </div>

              {recommendedCalc && (
                <div className="p-5 border-b border-slate-200 dark:border-slate-700 bg-amber-50/70 dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FBBF24]">
                      Recommended Calculator
                    </p>
                    <p className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                      {recommendedCalc.name}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {analysis.recommendedReason}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/calculators/${recommendedCalc.slug}`)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] text-white dark:text-[#0B1120] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Tool</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="p-6 space-y-6">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white mb-3 flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-[#EA580C] dark:text-[#F59E0B]" />
                    <span>Material Takeoff Checklist</span>
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-700/70 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                    {analysis.materialChecklist.map((row, idx) => (
                      <div key={idx} className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm">
                        <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                          {row.item}
                        </span>
                        <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 sm:text-right">
                          {row.specification}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white mb-2">
                      Site Observations
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                      {analysis.siteObservations.map((obs, i) => (
                        <li key={i}>{obs}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white mb-2">
                      Recommended Next Steps
                    </h3>
                    <ol className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5">
                      {analysis.nextSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
