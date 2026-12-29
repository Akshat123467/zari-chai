interface AdSlotProps {
  format: 'leaderboard' | 'rectangle';
  label?: string;
}

export function AdSlot({ format, label = 'Advertisement' }: AdSlotProps) {
  const isLeaderboard = format === 'leaderboard';
  return (
    <aside
      aria-label={label}
      className={`no-print w-full rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 flex flex-col items-center justify-center text-center ${
        isLeaderboard ? 'min-h-[90px] px-4 py-3' : 'min-h-[250px] px-6 py-8'
      }`}
    >
      <span className="text-[11px] font-medium tracking-wide text-slate-400 dark:text-slate-500">
        {label}
      </span>
      <span className="mt-1 text-xs text-slate-400 dark:text-slate-500 font-mono">
        {isLeaderboard ? 'Reserved Responsive Banner · 728×90 / Mobile' : 'Reserved Display Slot · 300×250+'}
      </span>
    </aside>
  );
}
