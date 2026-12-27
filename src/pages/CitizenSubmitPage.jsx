import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, FilePlus2, Sparkles } from 'lucide-react';
import AppShell from '../components/layout/AppShell.jsx';
import SubmitComplaintForm from '../components/complaints/SubmitComplaintForm.jsx';
import { StatusBadge, PriorityBadge } from '../components/ui/Badge.jsx';
import AiBadge from '../components/ui/AiBadge.jsx';

export default function CitizenSubmitPage() {
  const [submitted, setSubmitted] = useState(null);

  return (
    <AppShell
      title="Report a Civic Issue"
      subtitle="Submit infrastructure complaints with photo proof, location & live AI triage"
    >
      {submitted ? (
        <div className="max-w-2xl mx-auto cs-card p-8 border-emerald-400/30 text-center space-y-5 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="space-y-1.5">
            <p className="font-mono text-sm font-bold text-teal-300">
              Ticket ID: {submitted.complaint.ticketCode}
            </p>
            <h2 className="text-2xl font-bold text-white">Complaint Registered Successfully</h2>
            <p className="text-sm text-slate-400 max-w-lg mx-auto">
              Your report has been triaged and routed to{' '}
              <strong className="text-slate-200">
                {submitted.complaint.departmentName || 'the municipal review queue'}
              </strong>
              .
            </p>
          </div>

          <div className="rounded-xl bg-navy-900/90 border border-slate-800 p-4 text-left space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge status={submitted.complaint.status} />
                <PriorityBadge
                  priority={submitted.complaint.priority}
                  score={submitted.complaint.aiPriorityScore}
                />
              </div>
              <AiBadge
                provider={submitted.complaint.aiProvider}
                modeLabel={submitted.complaint.aiModeLabel}
                compact
              />
            </div>
            <p className="text-sm font-semibold text-white">{submitted.complaint.title}</p>
            {submitted.complaint.aiSummary && (
              <p className="text-xs text-teal-200/90 flex items-start gap-2">
                <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-teal-400" />
                <span>{submitted.complaint.aiSummary}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/citizen/complaints" className="cs-btn-primary">
              Track My Complaints
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button onClick={() => setSubmitted(null)} className="cs-btn-secondary">
              <FilePlus2 className="w-4 h-4" />
              Report Another Issue
            </button>
          </div>
        </div>
      ) : (
        <SubmitComplaintForm onSuccess={setSubmitted} />
      )}
    </AppShell>
  );
}
