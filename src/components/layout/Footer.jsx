import { Link } from 'react-router-dom';
import { PhoneCall, ShieldCheck } from 'lucide-react';
import Logo from '../common/Logo';

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-300 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <Logo to="/" dark />
            <p className="text-sm text-slate-400 leading-relaxed">
              The verified clinical network connecting doctors, nurses, medical students, hospitals, and emergency care seekers across India.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-200">
              <PhoneCall className="h-4 w-4 text-rose-400 shrink-0" />
              <span>
                National Emergency Helpline (India):{' '}
                <a href="tel:112" className="font-bold text-white underline">
                  112
                </a>
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/dashboard" className="hover:text-teal-400 transition-colors">
                  Clinical Dashboard
                </Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-teal-400 transition-colors">
                  Specialty Community
                </Link>
              </li>
              <li>
                <Link to="/resources" className="hover:text-teal-400 transition-colors">
                  Medical Resources
                </Link>
              </li>
              <li>
                <Link to="/doctors" className="hover:text-teal-400 transition-colors">
                  Find Doctors &amp; Appointments
                </Link>
              </li>
              <li>
                <Link to="/emergency" className="hover:text-teal-400 transition-colors">
                  Emergency Support Hub
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              AI &amp; Community
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/healthcare-ai" className="hover:text-teal-400 transition-colors">
                  Healthcare AI Assistant
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-teal-400 transition-colors">
                  Join as Doctor or Nurse
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-teal-400 transition-colors">
                  Medical Student Network
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-teal-400 transition-colors">
                  Hospital Partnerships
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Clinical Trust &amp; Safety
            </h3>
            <div className="rounded-xl bg-navy-900 border border-navy-800 p-4 space-y-2.5 text-xs text-slate-400">
              <div className="flex items-center gap-2 text-teal-400 font-semibold">
                <ShieldCheck className="h-4 w-4" />
                Zero Patient PII Policy
              </div>
              <p className="leading-relaxed">
                All case discussions use de-identified or fictional educational scenarios. Healthcare AI and emergency hospital discovery are open to everyone.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-navy-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} MediConnect Health Technologies. For educational &amp; professional networking use.</p>
          <p>Not a substitute for direct emergency medical dispatch — dial 112 in life-threatening emergencies.</p>
        </div>
      </div>
    </footer>
  );
}
