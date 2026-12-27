import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title, description, action = null }) {
  return (
    <div className="cs-card px-6 py-14 text-center flex flex-col items-center justify-center">
      <div className="w-14 h-14 rounded-2xl bg-navy-800 border border-teal-400/20 flex items-center justify-center text-teal-300 mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="text-sm text-slate-400 max-w-md mt-1.5 leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
