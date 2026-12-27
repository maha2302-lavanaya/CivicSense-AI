import { TrendingUp, TrendingDown } from 'lucide-react';

export default function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'teal',
  delta = null,
  deltaLabel = '',
}) {
  const accentMap = {
    teal: 'from-teal-500/20 to-teal-400/5 border-teal-400/25 text-teal-300',
    emerald: 'from-emerald-500/20 to-emerald-400/5 border-emerald-400/25 text-emerald-300',
    amber: 'from-amber-500/20 to-amber-400/5 border-amber-400/25 text-amber-300',
    rose: 'from-rose-500/20 to-rose-400/5 border-rose-400/25 text-rose-300',
    sky: 'from-sky-500/20 to-sky-400/5 border-sky-400/25 text-sky-300',
    indigo: 'from-indigo-500/20 to-indigo-400/5 border-indigo-400/25 text-indigo-300',
  };

  const iconBox = accentMap[accent] || accentMap.teal;

  return (
    <div className="cs-card-hover p-5 flex flex-col justify-between gap-3 relative overflow-hidden group">
      <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-teal-400/[0.04] group-hover:bg-teal-400/[0.08] transition-colors pointer-events-none" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
          <p className="text-3xl font-bold text-white tracking-tight mt-1.5 font-mono tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${iconBox}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-400 truncate">{subtext}</span>
        {delta !== null && delta !== undefined && (
          <span
            className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
              delta >= 0 ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {delta >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {delta >= 0 ? `+${delta}` : delta}
            {deltaLabel && <span className="text-slate-400 font-normal">{deltaLabel}</span>}
          </span>
        )}
      </div>
    </div>
  );
}
