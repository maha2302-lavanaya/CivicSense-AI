import { useEffect, useState, useCallback } from 'react';
import {
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Info,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../api/client.js';
import AiBadge from '../ui/AiBadge.jsx';

export default function AiInsightsPanel({ filters = {} }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getInsights({
        state: filters.state,
        city: filters.city,
        category: filters.category,
        days: filters.days,
      });
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load AI insights.');
    } finally {
      setLoading(false);
    }
  }, [filters.state, filters.city, filters.category, filters.days]);

  useEffect(() => {
    load();
  }, [load]);

  const severityStyles = {
    critical: {
      border: 'border-rose-400/30',
      bg: 'bg-rose-500/[0.06]',
      icon: AlertTriangle,
      iconCls: 'text-rose-300',
      chip: 'bg-rose-500/15 text-rose-200 border-rose-400/30',
    },
    warning: {
      border: 'border-amber-400/30',
      bg: 'bg-amber-500/[0.05]',
      icon: TrendingUp,
      iconCls: 'text-amber-300',
      chip: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
    },
    positive: {
      border: 'border-emerald-400/30',
      bg: 'bg-emerald-500/[0.06]',
      icon: CheckCircle2,
      iconCls: 'text-emerald-300',
      chip: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
    },
    info: {
      border: 'border-teal-400/25',
      bg: 'bg-teal-500/[0.05]',
      icon: Info,
      iconCls: 'text-teal-300',
      chip: 'bg-teal-500/15 text-teal-200 border-teal-400/30',
    },
  };

  return (
    <div className="cs-card p-6 border-teal-400/20 relative overflow-hidden">
      <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-teal-400/[0.06] blur-2xl pointer-events-none" />

      <div className="flex flex-wrap items-start justify-between gap-3 mb-4 relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-400/30 flex items-center justify-center text-teal-300">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-white">AI Aggregated Insights</h2>
              {data?.aiMeta && (
                <AiBadge provider={data.aiMeta.provider} modeLabel={data.aiMeta.modeLabel} />
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Automated executive takeaways synthesized from anonymized national trends
            </p>
          </div>
        </div>

        <button
          onClick={load}
          disabled={loading}
          className="cs-btn-secondary text-xs py-2 px-3"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Insights
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-3">
          <div className="cs-skeleton h-12 w-full rounded-xl" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="cs-skeleton h-32 rounded-xl" />
            ))}
          </div>
        </div>
      ) : data ? (
        <div className="space-y-4 relative">
          <div className="rounded-xl bg-navy-900/80 border border-teal-400/15 px-4 py-3 text-sm text-slate-200 leading-relaxed">
            {data.executiveSummary}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {data.insights.map((ins) => {
              const s = severityStyles[ins.severity] || severityStyles.info;
              const Icon = s.icon;
              return (
                <div
                  key={ins.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${s.border} ${s.bg} hover:brightness-110 transition-all`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        <Icon className={`w-3.5 h-3.5 ${s.iconCls}`} />
                        {ins.tag}
                      </span>
                      {ins.metric && (
                        <span className={`text-[10px] font-mono font-semibold border rounded-full px-2 py-0.5 ${s.chip}`}>
                          {ins.metric}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-white leading-snug">{ins.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{ins.detail}</p>
                  </div>

                  {ins.recommendation && (
                    <div className="pt-2.5 border-t border-slate-700/50 flex items-start gap-2 text-[11px] text-teal-200/90">
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 mt-0.5 text-teal-400" />
                      <span>{ins.recommendation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
