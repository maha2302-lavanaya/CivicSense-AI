import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Users,
  Globe2,
  MapPin,
  BarChart3,
  CopyCheck,
  Clock,
  CheckCircle2,
  Zap,
  Lock,
} from 'lucide-react';
import Logo from '../components/ui/Logo.jsx';
import AiBadge from '../components/ui/AiBadge.jsx';
import IndiaMap from '../components/map/IndiaMap.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function LandingPage() {
  const { isAuthenticated, isAdmin, aiStatus } = useAuth();
  const [publicStats, setPublicStats] = useState(null);

  useEffect(() => {
    api
      .getPublicAnalytics()
      .then((res) => setPublicStats(res))
      .catch(() => {});
  }, []);

  const kpis = publicStats?.kpis;
  const portalPath = isAdmin ? '/admin' : isAuthenticated ? '/citizen' : '/login';

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-teal-400/10 bg-navy-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300 font-medium">
            <a href="#features" className="hover:text-teal-300 transition-colors">
              AI Capabilities
            </a>
            <a href="#roles" className="hover:text-teal-300 transition-colors">
              Portals
            </a>
            <a href="#map-preview" className="hover:text-teal-300 transition-colors">
              Live Map
            </a>
            <Link to="/public-dashboard" className="hover:text-teal-300 transition-colors">
              Public Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/public-dashboard" className="cs-btn-ghost text-xs hidden sm:inline-flex">
              Open Data
            </Link>
            <Link to={portalPath} className="cs-btn-primary text-xs sm:text-sm py-2 px-4">
              {isAuthenticated ? (isAdmin ? 'Admin Console' : 'My Dashboard') : 'Sign In'}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-14 pb-20 lg:pt-20 lg:pb-24 grid-bg">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(20,184,166,0.18),transparent_70%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 animate-fade-in">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 border border-teal-400/35 px-3 py-1 text-xs font-semibold text-teal-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  India-Wide Smart Civic Intelligence
                </span>
                <AiBadge provider={aiStatus?.provider} modeLabel={aiStatus?.modeLabel} />
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
                Smarter civic reporting for{' '}
                <span className="text-gradient">faster, safer Indian cities.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                CivicSense AI connects citizens and municipal administrators on a single intelligent
                platform—automatically classifying public infrastructure issues, scoring priority with
                explainable rules, detecting duplicates, and turning ground reports into actionable
                analytics.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to={isAuthenticated ? (isAdmin ? '/admin' : '/citizen/submit') : '/login?mode=register'}
                  className="cs-btn-primary px-6 py-3 text-sm"
                >
                  Report a Civic Issue
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/public-dashboard" className="cs-btn-secondary px-6 py-3 text-sm">
                  <Globe2 className="w-4 h-4 text-teal-300" />
                  Explore Public Dashboard
                </Link>
              </div>

              {/* Live Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 max-w-2xl">
                {[
                  { label: 'Total Reports', value: kpis ? kpis.total : '64+' },
                  { label: 'Resolution Rate', value: kpis ? `${kpis.resolutionRate}%` : '—' },
                  { label: 'States Covered', value: kpis ? kpis.statesCovered : '14+' },
                  { label: 'Active Cities', value: kpis ? kpis.citiesCovered : '20+' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl bg-navy-900/80 border border-teal-400/15 px-3.5 py-3 backdrop-blur-md"
                  >
                    <p className="font-mono text-2xl font-bold text-white">{stat.value}</p>
                    <p className="text-[11px] font-medium text-slate-400 mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Hero Interactive Map Preview */}
            <div id="map-preview" className="lg:col-span-5 animate-fade-in">
              <div className="cs-card p-3 border-teal-400/25 shadow-glow">
                <IndiaMap
                  cities={publicStats?.byCity || []}
                  heightClass="h-[440px]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Capabilities Section */}
      <section id="features" className="py-20 border-t border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-400 mb-2">
              Explainable AI Engine
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Built for operational clarity, not black-box guesses.
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-3 leading-relaxed">
              Powered securely on the backend by Google Gemini API when configured, with an automatic,
              transparent rule-based fallback engine so every triage workflow always works reliably.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: Zap,
                title: 'Auto-Classification',
                desc: 'Instantly maps natural-language complaints into 10 municipal infrastructure categories and recommends the responsible department.',
              },
              {
                icon: ShieldCheck,
                title: 'Explainable Priority Scoring',
                desc: 'Assigns Critical, High, Medium, or Low severity with itemized factor breakdowns—hazards, nearby schools/hospitals, duration, and impact.',
              },
              {
                icon: CopyCheck,
                title: 'Duplicate Detection',
                desc: 'Compares text similarity, category, locality, and geographic distance to flag nearby duplicate tickets before redundant dispatch.',
              },
              {
                icon: Sparkles,
                title: 'Concise Ticket Summaries',
                desc: 'Condenses lengthy citizen descriptions into crisp executive one-liners so field officers triage queues in seconds.',
              },
              {
                icon: BarChart3,
                title: 'AI Analytics Insights',
                desc: 'Synthesizes hotspots, SLA risks, surging categories, and department performance benchmarks with actionable recommendations.',
              },
              {
                icon: Lock,
                title: 'Privacy-First Public Data',
                desc: 'Role-based access ensures citizen emails, phone numbers, and identities stay strictly protected while aggregated statistics stay open.',
              },
            ].map((f) => (
              <div key={f.title} className="cs-card-hover p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-teal-500/15 border border-teal-400/25 flex items-center justify-center text-teal-300">
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three Portals Section */}
      <section id="roles" className="py-20 border-t border-slate-800/70 bg-navy-900/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-400 mb-2">
              Three Purpose-Built Modules
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              One platform for every civic stakeholder.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Users,
                badge: 'Citizen Portal',
                title: 'Report, attach proof & track transparently',
                items: [
                  'Self-register & securely sign in',
                  'Submit complaints with GPS & photo uploads',
                  'Live AI category, priority & duplicate check',
                  'Real-time status timeline & notifications',
                ],
                cta: 'Open Citizen Portal',
                to: isAuthenticated && !isAdmin ? '/citizen' : '/login?mode=register',
                accent: 'border-teal-400/25',
              },
              {
                icon: ShieldCheck,
                badge: 'Administrator Console',
                title: 'Triage, assign & resolve at city scale',
                items: [
                  'Filter all complaints by state, city, status & priority',
                  'Assign tickets to municipal departments & officers',
                  'Monitor SLA turnaround & department benchmarks',
                  'Export CSV reports & trigger AI insights',
                ],
                cta: 'Admin Sign In',
                to: isAdmin ? '/admin' : '/login?role=admin',
                accent: 'border-sky-400/25',
              },
              {
                icon: Globe2,
                badge: 'Public Dashboard',
                title: 'Open civic transparency across India',
                items: [
                  'Aggregated KPIs & 6-month trend curves',
                  'Interactive India hotspot density map',
                  'Resolution rates by state & category',
                  'Zero personal citizen information exposed',
                ],
                cta: 'View Public Data',
                to: '/public-dashboard',
                accent: 'border-emerald-400/25',
              },
            ].map((card) => (
              <div
                key={card.badge}
                className={`cs-card-hover p-7 flex flex-col justify-between gap-6 ${card.accent}`}
              >
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full bg-navy-800 border border-slate-700/80 px-3 py-1 text-xs font-semibold text-teal-200">
                    <card.icon className="w-3.5 h-3.5 text-teal-400" />
                    {card.badge}
                  </div>
                  <h3 className="text-xl font-bold text-white leading-snug">{card.title}</h3>
                  <ul className="space-y-2.5 text-sm text-slate-300">
                    {card.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link to={card.to} className="cs-btn-secondary w-full">
                  {card.cta}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Steps */}
      <section className="py-16 border-t border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { step: '01', icon: MapPin, title: 'Pinpoint & Document', desc: 'Citizens describe an issue, attach photo evidence, and pin their Indian city & locality.' },
              { step: '02', icon: Sparkles, title: 'AI Triage & Routing', desc: 'CivicSense AI classifies the category, scores severity with explainable rules, and checks duplicates.' },
              { step: '03', icon: Clock, title: 'Resolve & Measure', desc: 'Departments receive assigned tickets, update progress live, and feed anonymized national analytics.' },
            ].map((s) => (
              <div key={s.step} className="flex items-start gap-4 p-5 rounded-2xl bg-navy-900/50 border border-slate-800/80">
                <span className="font-mono text-2xl font-extrabold text-teal-400/80">{s.step}</span>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <s.icon className="w-4 h-4 text-teal-400" />
                    {s.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1.5 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-navy-950 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" showTagline />
          <p className="text-xs text-slate-500 text-center">
            CivicSense AI — Smart Community Problem Reporting & Analytics Platform · Demo Edition
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <Link to="/public-dashboard" className="hover:text-teal-300">Public Data</Link>
            <Link to="/login" className="hover:text-teal-300">Citizen Sign In</Link>
            <Link to="/login?role=admin" className="hover:text-teal-300">Admin</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
