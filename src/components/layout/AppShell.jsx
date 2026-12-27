import { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  BarChart3,
  Globe2,
  ShieldCheck,
  Bell,
  LogOut,
  Menu,
  X,
  CheckCheck,
  Home,
  ChevronRight,
  LogIn,
} from 'lucide-react';
import Logo from '../ui/Logo.jsx';
import AiBadge from '../ui/AiBadge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../api/client.js';
import { formatRelativeTime } from '../../utils/format.js';

export default function AppShell({ children, title, subtitle = '', headerAction = null }) {
  const { user, isAuthenticated, isAdmin, logout, aiStatus } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    const loadNotifs = () => {
      api
        .getNotifications()
        .then((res) => {
          if (!active) return;
          setNotifications(res.items || []);
          setUnreadCount(res.unreadCount || 0);
        })
        .catch(() => {});
    };
    loadNotifs();
    const timer = setInterval(loadNotifs, 45000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [isAuthenticated, location.pathname]);

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navItems = isAdmin
    ? [
        { to: '/admin', label: 'Command Center', icon: ShieldCheck, end: true },
        { to: '/admin/complaints', label: 'Manage Complaints', icon: ClipboardList },
        { to: '/admin/analytics', label: 'AI Analytics & Map', icon: BarChart3 },
        { to: '/public-dashboard', label: 'Public Portal', icon: Globe2 },
      ]
    : isAuthenticated
    ? [
        { to: '/citizen', label: 'My Dashboard', icon: LayoutDashboard, end: true },
        { to: '/citizen/submit', label: 'Report an Issue', icon: FilePlus2 },
        { to: '/citizen/complaints', label: 'My Complaints', icon: ClipboardList },
        { to: '/public-dashboard', label: 'Public Dashboard', icon: Globe2 },
      ]
    : [
        { to: '/', label: 'Home', icon: Home, end: true },
        { to: '/public-dashboard', label: 'Public Dashboard', icon: Globe2 },
        { to: '/login', label: 'Sign In / Register', icon: LogIn },
      ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-navy-900/95 border-r border-teal-400/10">
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between">
        <Link to="/" className="hover:opacity-95 transition-opacity">
          <Logo showTagline />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-3 py-4 flex-1 overflow-y-auto space-y-6">
        <div>
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 mb-2">
            {isAdmin ? 'Administration' : isAuthenticated ? 'Citizen Workspace' : 'Explore'}
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-gradient-to-r from-teal-500/20 to-teal-400/5 text-teal-200 border border-teal-400/25 shadow-sm'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-navy-800/70 border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <item.icon className={`w-4 h-4 ${isActive ? 'text-teal-300' : 'text-slate-500'}`} />
                      {item.label}
                    </span>
                    {isActive && <ChevronRight className="w-3.5 h-3.5 text-teal-400/80" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="px-3">
          <div className="rounded-xl bg-navy-850/90 border border-slate-800/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                AI Triage Engine
              </span>
            </div>
            <AiBadge provider={aiStatus?.provider} modeLabel={aiStatus?.modeLabel} />
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {aiStatus?.geminiConfigured
                ? 'Live Gemini classification, priority scoring & insights active via backend.'
                : 'Running transparent rule-based NLP triage, duplicate scoring & insights.'}
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-slate-800/80 space-y-3">
        {isAuthenticated ? (
          <>
            <div className="flex items-center gap-3 px-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500/30 to-sky-500/20 border border-teal-400/30 flex items-center justify-center text-sm font-bold text-teal-200 shrink-0">
                {user?.fullName
                  ?.split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">{user?.fullName}</p>
                <p className="text-[11px] text-teal-300 capitalize truncate">
                  {user?.role === 'admin' ? 'Administrator' : 'Citizen'}
                  {user?.city ? ` · ${user.city}` : ''}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-700/70 bg-navy-800/70 hover:bg-rose-500/10 hover:border-rose-400/30 hover:text-rose-200 py-2 text-xs font-semibold text-slate-300 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </>
        ) : (
          <Link to="/login" className="cs-btn-primary w-full text-xs py-2.5">
            Sign In / Register
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-navy-950 text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-navy-950/70 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        >
          <aside className="w-72 max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 border-b border-slate-800/80 bg-navy-950/80 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-navy-850 border border-slate-700/70 text-slate-200 hover:border-teal-400/40"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-white truncate">{title}</h1>
              {subtitle && <p className="text-xs text-slate-400 truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerAction}

            {isAuthenticated && (
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative p-2.5 rounded-xl bg-navy-850 border border-slate-700/70 text-slate-300 hover:text-teal-300 hover:border-teal-400/40 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-teal-400 text-navy-950 text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 cs-card border-teal-400/25 overflow-hidden z-40 animate-fade-in">
                    <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">Updates & Alerts</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-medium text-teal-300 hover:text-teal-200"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-xs text-slate-400">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`px-4 py-3 text-xs transition-colors ${
                              n.isRead ? 'opacity-70' : 'bg-teal-500/[0.06]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-slate-100">{n.title}</p>
                              <span className="text-[10px] text-slate-500 whitespace-nowrap">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-slate-400 mt-1 leading-relaxed">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
