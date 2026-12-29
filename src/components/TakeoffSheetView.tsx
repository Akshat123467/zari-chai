import { ArrowRight, ClipboardList, Download, Printer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { deleteSavedTakeoff, loadSavedTakeoffs, type SavedTakeoff } from '../lib/savedEstimates.ts';

interface TakeoffSheetViewProps {
  onNavigate: (path: string) => void;
}

export function TakeoffSheetView({ onNavigate }: TakeoffSheetViewProps) {
  const [items, setItems] = useState<SavedTakeoff[]>([]);
  const [projectTitle, setProjectTitle] = useState('Backyard & Site Material Takeoff');

  useEffect(() => {
    setItems(loadSavedTakeoffs());
  }, []);

  const handleExportAllCsv = () => {
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ['QuantifyBuilt Project Takeoff Sheet', projectTitle],
      ['Generated', new Date().toLocaleDateString('en-US')],
      [],
      ['Item / Estimate', 'Result', 'Unit System', 'Link'],
      ...items.map((item) => [
        item.title,
        item.headline,
        item.unit === 'metric' ? 'Metric' : 'Imperial',
        `${window.location.origin}${item.url}`,
      ]),
    ];
    const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quantifybuilt-project-takeoff.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="no-print flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-4">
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
        <span className="text-[#0F172A] dark:text-slate-200 font-medium">Project Takeoff Sheet</span>
      </nav>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div className="flex-1 max-w-xl">
          <label
            htmlFor="project-title"
            className="no-print block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Project Sheet Name (editable for print / CSV)
          </label>
          <input
            id="project-title"
            type="text"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            className="w-full font-display text-2xl sm:text-3xl font-bold bg-transparent text-[#0F172A] dark:text-white border-b border-dashed border-slate-300 dark:border-slate-700 focus:border-[#EA580C] focus:outline-none pb-1"
          />
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            All saved estimates stay privately in your browser. Click any row to reopen and tweak exact dimensions.
          </p>
        </div>

        {items.length > 0 && (
          <div className="no-print flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportAllCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-600 text-[#0F172A] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] text-white dark:text-[#0B1120] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Sheet</span>
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="blueprint-grid rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-[#1E293B]/60 p-10 text-center">
          <ClipboardList className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
            No saved estimates yet
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Open any calculator and click <strong>Save</strong> in the result card to bundle multiple materials (like a concrete slab, rebar grid, and gravel sub-base) into one printable project list.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/calculators/concrete-slab')}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] text-white dark:text-[#0B1120] cursor-pointer"
          >
            <span>Start with Concrete Slab</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="px-4 py-3">Estimate</th>
                  <th className="px-4 py-3">Primary Quantity</th>
                  <th className="px-4 py-3">System</th>
                  <th className="px-4 py-3">Saved</th>
                  <th className="no-print px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-semibold text-[#0F172A] dark:text-white">
                      <a
                        href={item.url}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(item.url);
                        }}
                        className="hover:text-[#EA580C] dark:hover:text-[#F59E0B] transition-colors"
                      >
                        {item.title}
                      </a>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold tabular-nums text-[#EA580C] dark:text-[#F59E0B]">
                      {item.headline}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {item.unit === 'metric' ? 'Metric' : 'Imperial'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(item.savedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="no-print px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate(item.url)}
                        className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:text-[#EA580C] dark:hover:text-[#F59E0B] mr-3 cursor-pointer"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => setItems(deleteSavedTakeoff(item.id))}
                        className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 align-middle cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
