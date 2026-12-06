import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, PhoneCall, X, ArrowRight, Bot } from 'lucide-react';
import Logo from '../common/Logo';
import DemoBanner from '../common/DemoBanner';
import { useAuth } from '../../context/AuthContext';

export default function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <header className="sticky top-0 z-40">
      <DemoBanner />
      <nav className="bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <Logo to="/" />

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            {isHome ? (
              <>
                <a href="#about" className="hover:text-teal-700 transition-colors">
                  About
                </a>
                <a href="#features" className="hover:text-teal-700 transition-colors">
                  Features
                </a>
                <a href="#how-it-works" className="hover:text-teal-700 transition-colors">
                  How It Works
                </a>
                <Link
                  to="/doctors"
                  className="hover:text-teal-700 transition-colors"
                >
                  Find Doctors
                </Link>
                <Link
                  to="/healthcare-ai"
                  className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1.5 text-xs font-semibold hover:bg-teal-100 transition-colors"
                >
                  <Bot className="h-3.5 w-3.5 text-teal-600" />
                  Healthcare AI
                </Link>
              </>
            ) : (
              <>
                <Link to="/" className="hover:text-teal-700 transition-colors">
                  Home
                </Link>
                <Link
                  to="/doctors"
                  className="hover:text-teal-700 transition-colors"
                >
                  Find Doctors
                </Link>
                <Link
                  to="/healthcare-ai"
                  className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1.5 text-xs font-semibold hover:bg-teal-100 transition-colors"
                >
                  <Bot className="h-3.5 w-3.5 text-teal-600" />
                  Healthcare AI
                </Link>
              </>
            )}
            <Link
              to="/emergency"
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 text-xs font-semibold hover:bg-rose-100 transition-colors"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Emergency 112
            </Link>
          </div>

          {/* Auth Actions */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 shadow-sm transition-colors"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-100 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 shadow-sm shadow-teal-600/20 transition-colors"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-lg">
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
              {isHome ? (
                <>
                  <a href="#about" onClick={() => setMobileOpen(false)} className="py-2 px-2 rounded-lg hover:bg-slate-50">
                    About
                  </a>
                  <a href="#features" onClick={() => setMobileOpen(false)} className="py-2 px-2 rounded-lg hover:bg-slate-50">
                    Features
                  </a>
                  <a href="#how-it-works" onClick={() => setMobileOpen(false)} className="py-2 px-2 rounded-lg hover:bg-slate-50">
                    How It Works
                  </a>
                </>
              ) : (
                <>
                  <Link to="/" onClick={() => setMobileOpen(false)} className="py-2 px-2 rounded-lg hover:bg-slate-50">
                    Home
                  </Link>
                </>
              )}
              <Link
                to="/doctors"
                onClick={() => setMobileOpen(false)}
                className="py-2 px-2 rounded-lg hover:bg-slate-50"
              >
                Find Doctors &amp; Book
              </Link>
              <Link
                to="/healthcare-ai"
                onClick={() => setMobileOpen(false)}
                className="py-2 px-3 rounded-lg bg-teal-50 text-teal-800 font-semibold inline-flex items-center gap-2"
              >
                <Bot className="h-4 w-4 text-teal-600" />
                Healthcare AI Assistant
              </Link>
              <Link
                to="/emergency"
                onClick={() => setMobileOpen(false)}
                className="py-2 px-3 rounded-lg bg-rose-50 text-rose-700 font-semibold inline-flex items-center gap-2"
              >
                <PhoneCall className="h-4 w-4" />
                Emergency Assistance (112)
              </Link>
            </div>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              {user ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-navy-900"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Get Started Free
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
