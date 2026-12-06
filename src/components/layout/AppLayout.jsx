import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Ambulance,
  Bell,
  BookOpen,
  Bot,
  CalendarCheck,
  CheckCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  PhoneCall,
  Search,
  ShieldCheck,
  Stethoscope,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import Logo from '../common/Logo';
import DemoBanner from '../common/DemoBanner';
import RoleBadge from '../common/RoleBadge';
import VerificationBadge from '../common/VerificationBadge';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

const NAV_GROUPS = [
  {
    heading: 'Clinical Care',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/healthcare-ai', label: 'Healthcare AI', icon: Bot, badge: 'AI', ai: true },
      { to: '/doctors', label: 'Find Doctors', icon: Stethoscope },
      { to: '/appointments', label: 'Appointments', icon: CalendarCheck },
      { to: '/emergency', label: 'Emergency Hub', icon: Ambulance, badge: '112', emergency: true },
    ],
  },
  {
    heading: 'Network & Learning',
    items: [
      { to: '/community', label: 'Community', icon: Users },
      { to: '/resources', label: 'Medical Resources', icon: BookOpen },
      { to: '/profile', label: 'My Profile', icon: UserCircle2 },
    ],
  },
];

const MOBILE_BOTTOM_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/healthcare-ai', label: 'AI Chat', icon: Bot },
  { to: '/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/community', label: 'Feed', icon: Users },
  { to: '/emergency', label: '112', icon: Ambulance, emergency: true },
];

const ROUTE_TITLES = {
  '/dashboard': 'Clinical Dashboard',
  '/healthcare-ai': 'Healthcare AI Assistant',
  '/doctors': 'Doctor Directory',
  '/appointments': 'Appointments',
  '/community': 'Clinical Community',
  '/resources': 'Medical Resources',
  '/emergency': 'Emergency Support Hub',
  '/admin': 'Clinical Admin Console',
  '/profile': 'Professional Profile',
};

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const { notifications, markAllNotificationsRead, globalSearch, setGlobalSearch } = useData();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const currentTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/doctors/') ? 'Doctor Profile & Booking' : 'MediConnect');

  async function handleLogout() {
    await logout();
    toast.info('Signed out', 'You have securely signed out of MediConnect.');
    navigate('/');
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (globalSearch.trim()) {
      navigate('/community');
    }
  }

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
        <Logo to="/dashboard" size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Main workspace navigation" className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading} className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              {group.heading}
            </p>
            {group.items.map(({ to, label, icon: Icon, badge, emergency, ai }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                    isActive
                      ? emergency
                        ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/20 font-semibold'
                        : 'bg-teal-50/90 text-teal-900 font-bold border border-teal-200/80 shadow-2xs'
                      : emergency
                        ? 'text-rose-700 hover:bg-rose-50'
                        : ai
                          ? 'text-navy-900 hover:bg-teal-50/60'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-navy-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && !emergency && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-teal-600"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? emergency
                            ? 'text-white'
                            : 'text-teal-700'
                          : emergency
                            ? 'text-rose-600'
                            : ai
                              ? 'text-teal-600'
                              : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                    {badge && (
                      <span
                        className={`ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                          emergency
                            ? isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-rose-100 text-rose-700'
                            : 'bg-teal-100 text-teal-800'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}

        {/* Admin-Only Navigation Section */}
        {user?.role === 'admin' && (
          <div className="space-y-1 pt-2 border-t border-slate-100">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700">
              Governance
            </p>
            <NavLink
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                  isActive
                    ? 'bg-amber-50 text-amber-950 font-bold border border-amber-300 shadow-2xs'
                    : 'text-amber-900 hover:bg-amber-50/70'
                }`
              }
            >
              <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" />
              <span>Admin Console</span>
              <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900">
                ADMIN
              </span>
            </NavLink>
          </div>
        )}
      </nav>

      {/* Emergency Support Callout */}
      <div className="p-3">
        <div className="rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-4 text-white shadow-sm border border-navy-800">
          <div className="flex items-center gap-2 text-rose-300 text-[11px] font-bold uppercase tracking-wider">
            <PhoneCall className="h-3.5 w-3.5" />
            Emergency Support
          </div>
          <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
            Find nearby hospitals &amp; emergency numbers directly.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <a
              href="tel:112"
              className="flex-1 text-center rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-2 text-xs font-bold text-white transition-colors"
            >
              Call 112
            </a>
            <Link
              to="/emergency"
              onClick={() => setSidebarOpen(false)}
              className="flex-1 text-center rounded-lg bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-semibold text-white transition-colors"
            >
              Find ER
            </Link>
          </div>
        </div>
      </div>

      {/* Signed-in user mini card */}
      {user && (
        <div className="p-3 border-t border-slate-100">
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/70">
            <div
              className={`h-9 w-9 rounded-xl ${
                user.avatar_color || 'bg-teal-600'
              } text-white font-bold text-xs flex items-center justify-center shrink-0`}
            >
              {user.avatar_initials || 'MC'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-navy-900 truncate">{user.full_name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[11px] text-slate-500 capitalize truncate">{user.role}</span>
                <VerificationBadge status={user.verification_status} compact />
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out of MediConnect"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F9FC]">
      {/* Accessible Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:rounded-xl focus:bg-navy-900 focus:text-white focus:px-4 focus:py-2 focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      <DemoBanner />
      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {SidebarContent}
        </aside>

        {/* Mobile/Tablet Sidebar Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true">
            <div
              className="fixed inset-0 bg-navy-950/50 backdrop-blur-xs"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="relative w-72 max-w-[85vw] h-full z-10">{SidebarContent}</div>
          </div>
        )}

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Navigation Bar */}
          <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 max-w-2xl">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <span className="hidden xl:inline-flex items-center text-xs font-extrabold text-navy-900 bg-slate-100 border border-slate-200/80 rounded-lg px-2.5 py-1.5 shrink-0">
                {currentTitle}
              </span>

              <form onSubmit={handleSearchSubmit} className="relative flex-1" role="search">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Search specialties, clinical posts, doctors, and resources"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search specialties, clinical posts, doctors..."
                  className="w-full rounded-xl bg-slate-100/80 border border-slate-200/60 focus:border-teal-500 focus:bg-white pl-10 pr-4 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none transition-all"
                />
              </form>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-expanded={notifOpen}
                  aria-haspopup="menu"
                  aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                  className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-teal-500 ring-2 ring-white" />
                  )}
                </button>

                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden animate-fade-in">
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-sm font-extrabold text-navy-900">
                          Notifications {unreadCount > 0 && `(${unreadCount})`}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            markAllNotificationsRead();
                            toast.info('Notifications cleared', 'All notifications marked as read.');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Mark all read
                        </button>
                      </div>
                      <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                        {notifications.map((n) => (
                          <Link
                            key={n.id}
                            to={n.link}
                            onClick={() => setNotifOpen(false)}
                            className={`block px-4 py-3 hover:bg-slate-50 transition-colors ${
                              !n.read ? 'bg-teal-50/40' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-navy-900">{n.title}</p>
                              <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                                {n.time}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.body}</p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Profile Quick Link */}
              {user && (
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  <div
                    className={`h-8 w-8 rounded-xl ${
                      user.avatar_color || 'bg-teal-600'
                    } text-white font-bold text-xs flex items-center justify-center`}
                  >
                    {user.avatar_initials || 'MC'}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-bold text-navy-900 leading-tight">
                      {user.full_name}
                    </p>
                    <div className="mt-0.5">
                      <RoleBadge role={user.role} size="xs" />
                    </div>
                  </div>
                </Link>
              )}
            </div>
          </header>

          {/* Main Workspace Content */}
          <main
            id="main-content"
            className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 max-w-7xl w-full mx-auto animate-fade-in"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 shadow-[0_-4px_20px_rgba(11,31,58,0.06)]"
      >
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_BOTTOM_NAV.map(({ to, label, icon: Icon, emergency }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold transition-colors ${
                  isActive
                    ? emergency
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-teal-50 text-teal-800'
                    : emergency
                      ? 'text-rose-600'
                      : 'text-slate-500'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 mb-0.5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
