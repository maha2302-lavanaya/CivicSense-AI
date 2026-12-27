import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  UserCheck,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import Logo from '../components/ui/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { INDIAN_CITIES } from '../utils/constants.js';

export default function AuthPage() {
  const [params] = useSearchParams();
  const initialMode = params.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [state, setState] = useState('Maharashtra');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, register, isAuthenticated, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin' : '/citizen', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  const handleCitySelect = (val) => {
    setCity(val);
    const match = INDIAN_CITIES.find((c) => c.city === val);
    if (match) setState(match.state);
  };

  const quickFill = (role) => {
    setMode('login');
    setError('');
    if (role === 'admin') {
      setEmail('admin@civicsense.in');
      setPassword('Admin@1234');
    } else {
      setEmail('aarav.sharma@example.in');
      setPassword('Citizen@1234');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        toast.success(`Welcome back, ${user.fullName}!`);
        navigate(user.role === 'admin' ? '/admin' : '/citizen');
      } else {
        const user = await register({ fullName, email, password, phone, city, state });
        toast.success(`Account created! Welcome, ${user.fullName}.`);
        navigate('/citizen');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-navy-950 text-slate-100">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between p-12 border-r border-teal-400/10 bg-navy-900/60 relative overflow-hidden grid-bg">
        <div className="absolute -left-24 -bottom-24 w-96 h-96 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <Link to="/">
          <Logo size="lg" showTagline />
        </Link>

        <div className="space-y-6 relative max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 border border-teal-400/30 px-3 py-1 text-xs font-semibold text-teal-200">
            <Sparkles className="w-3.5 h-3.5" />
            Secure Role-Based Access
          </span>
          <h2 className="text-3xl font-extrabold text-white leading-tight">
            Turn neighborhood infrastructure issues into resolved action.
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Whether you are a citizen reporting a pothole or a municipal commissioner tracking
            state-wide SLA resolution, CivicSense AI gives you real-time clarity.
          </p>
          <ul className="space-y-3 text-sm text-slate-300">
            {[
              'Salted scrypt password hashing & signed JWT sessions',
              'Strict separation of citizen PII from public analytics',
              'AI category triage, priority rules & duplicate detection',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link to="/public-dashboard" className="text-xs text-teal-300 hover:text-teal-200 inline-flex items-center gap-1.5 relative">
          Browse anonymized public dashboard without signing in
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6 animate-fade-in">
          <div className="lg:hidden flex justify-center">
            <Link to="/">
              <Logo size="md" showTagline />
            </Link>
          </div>

          <div className="cs-card p-7 border-teal-400/20 space-y-5">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-navy-950/90 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 rounded-lg text-sm font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-teal-500/20 text-teal-200 border border-teal-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2 rounded-lg text-sm font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-teal-500/20 text-teal-200 border border-teal-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Citizen Register
              </button>
            </div>

            <div>
              <h1 className="text-xl font-bold text-white">
                {mode === 'login' ? 'Sign in to CivicSense AI' : 'Create a Citizen Account'}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {mode === 'login'
                  ? 'Access your Citizen or Administrator workspace.'
                  : 'Register in seconds to submit and track local civic complaints.'}
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 flex items-center gap-2 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="cs-label">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="cs-input"
                  />
                </div>
              )}

              <div>
                <label className="cs-label">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.in"
                  className="cs-input"
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="cs-label">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                    className="cs-input pr-10"
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="cs-label">City</label>
                    <select
                      value={city}
                      onChange={(e) => handleCitySelect(e.target.value)}
                      className="cs-select"
                    >
                      {INDIAN_CITIES.map((c) => (
                        <option key={c.city} value={c.city}>
                          {c.city}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="cs-label">Phone (optional)</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98xxx xxxxx"
                      className="cs-input"
                    />
                  </div>
                </div>
              )}

              <button type="submit" disabled={submitting} className="cs-btn-primary w-full py-2.5">
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Demo Quick-Fill Credentials */}
            <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 text-center">
                Quick Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => quickFill('citizen')}
                  className="flex flex-col items-start rounded-xl border border-teal-400/25 bg-navy-900/80 hover:border-teal-400/50 hover:bg-teal-500/10 p-2.5 text-left transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-200">
                    <UserCheck className="w-3.5 h-3.5" /> Citizen Demo
                  </span>
                  <span className="text-[10px] text-slate-400 truncate w-full mt-0.5">
                    aarav.sharma@example.in
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('admin')}
                  className="flex flex-col items-start rounded-xl border border-sky-400/25 bg-navy-900/80 hover:border-sky-400/50 hover:bg-sky-500/10 p-2.5 text-left transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-200">
                    <ShieldCheck className="w-3.5 h-3.5" /> Admin Demo
                  </span>
                  <span className="text-[10px] text-slate-400 truncate w-full mt-0.5">
                    admin@civicsense.in
                  </span>
                </button>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500">
            <Link to="/" className="hover:text-teal-300 transition-colors">
              ← Back to CivicSense AI Home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
