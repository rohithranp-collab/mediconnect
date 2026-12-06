import { Database, Info } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';

export default function DemoBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="bg-navy-900 text-slate-100 border-b border-navy-700/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-400/30 px-2 py-0.5 font-semibold">
            <Database className="h-3 w-3" />
            Local Demo Mode
          </span>
          <span className="text-slate-200">
            Supabase credentials are not configured in <code className="text-teal-300">.env</code>. Displaying realistic demonstration data stored locally in your browser.
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-slate-300">
          <Info className="h-3.5 w-3.5 text-teal-400" />
          Add <code className="text-teal-300">VITE_SUPABASE_URL</code> &amp; <code className="text-teal-300">VITE_SUPABASE_ANON_KEY</code> for live backend
        </span>
      </div>
    </div>
  );
}
