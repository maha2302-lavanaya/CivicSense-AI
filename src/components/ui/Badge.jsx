import { STATUS_COLORS, PRIORITY_COLORS } from '../../utils/constants.js';

export function StatusBadge({ status, className = '' }) {
  const cls = STATUS_COLORS[status] || 'bg-slate-500/15 text-slate-200 border-slate-500/30';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${cls} ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === 'Resolved'
            ? 'bg-emerald-400'
            : status === 'In Progress'
            ? 'bg-amber-400 animate-pulse'
            : status === 'Rejected'
            ? 'bg-rose-400'
            : status === 'Assigned'
            ? 'bg-indigo-400'
            : status === 'Under Review'
            ? 'bg-sky-400'
            : 'bg-slate-300'
        }`}
      />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority, score = null, className = '' }) {
  const cls = PRIORITY_COLORS[priority] || 'bg-slate-500/15 text-slate-200 border-slate-500/30';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cls} ${className}`}
    >
      {priority}
      {score !== null && score !== undefined && (
        <span className="font-mono text-[10px] opacity-80">·{score}</span>
      )}
    </span>
  );
}

export function CategoryChip({ category, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-lg bg-navy-800/90 border border-slate-700/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 whitespace-nowrap ${className}`}
    >
      {category}
    </span>
  );
}
