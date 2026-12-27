import { CopyCheck, MapPin, Link2 } from 'lucide-react';
import { StatusBadge } from '../ui/Badge.jsx';
import { formatRelativeTime } from '../../utils/format.js';

export default function DuplicateWarning({
  matches = [],
  selectedDuplicateId = null,
  onSelectDuplicate = null,
}) {
  if (!matches || matches.length === 0) return null;

  return (
    <div className="rounded-xl border border-amber-400/35 bg-amber-500/[0.06] p-4 space-y-3 animate-fade-in">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-200">
          <CopyCheck className="w-4 h-4 shrink-0" />
          <p className="text-xs font-bold uppercase tracking-wider">
            Potential Duplicate Reports Detected ({matches.length})
          </p>
        </div>
      </div>
      <p className="text-xs text-slate-300 leading-relaxed">
        We found similar civic issues reported nearby. Linking yours helps municipal teams avoid duplicate dispatches and prioritize faster.
      </p>

      <div className="space-y-2">
        {matches.map((m) => {
          const isLinked = selectedDuplicateId === m.id;
          return (
            <div
              key={m.id}
              className={`rounded-xl border p-3 transition-all ${
                isLinked
                  ? 'border-teal-400/60 bg-teal-500/10'
                  : 'border-slate-700/70 bg-navy-900/80 hover:border-amber-400/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-teal-300">
                    {m.ticketCode}
                  </span>
                  <StatusBadge status={m.status} />
                </div>
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/35">
                  {m.similarity}% match
                </span>
              </div>
              <p className="text-xs font-semibold text-white mt-1.5">{m.title}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-500" />
                  {m.locality ? `${m.locality}, ` : ''}{m.city}
                </span>
                <span>·</span>
                <span>{formatRelativeTime(m.createdAt)}</span>
                {m.reasons?.map((r) => (
                  <span
                    key={r}
                    className="rounded-md bg-navy-800 border border-slate-700/70 px-1.5 py-0.5 text-[10px] text-slate-300"
                  >
                    {r}
                  </span>
                ))}
              </div>
              {onSelectDuplicate && (
                <div className="mt-2.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onSelectDuplicate(isLinked ? null : m)}
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors ${
                      isLinked
                        ? 'border-teal-400/60 bg-teal-500/20 text-teal-200'
                        : 'border-slate-600/70 text-slate-200 hover:border-teal-400/50 hover:text-teal-200'
                    }`}
                  >
                    <Link2 className="w-3 h-3" />
                    {isLinked ? 'Linked as Duplicate' : 'Link to this report'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
