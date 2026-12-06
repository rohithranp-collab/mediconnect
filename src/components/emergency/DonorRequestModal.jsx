import { useState } from 'react';
import { CheckCircle2, Droplets, Loader2, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { isSupabaseConfigured } from '../../lib/supabase';

export default function DonorRequestModal({ donor, onClose }) {
  const { user } = useAuth();
  const { submitDonorContactRequest } = useData();

  const [requesterName, setRequesterName] = useState(user?.full_name || '');
  const [hospitalName, setHospitalName] = useState(user?.institution || '');
  const [urgency, setUrgency] = useState('Urgent');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!donor) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!requesterName.trim() || !hospitalName.trim() || message.trim().length < 5) {
      setError('Please complete your name, hospital name, and a brief clinical note.');
      return;
    }

    setSubmitting(true);
    const { error: reqErr } = await submitDonorContactRequest({
      donor,
      requesterName,
      hospitalName,
      urgency,
      message,
    });
    setSubmitting(false);

    if (reqErr) {
      setError(reqErr);
      return;
    }
    setSubmitted(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-navy-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-rose-600 font-extrabold text-sm flex items-center justify-center">
              {donor.blood_group}
            </span>
            <div>
              <h3 className="text-sm font-bold">Consent-Based Blood Donor Request</h3>
              <p className="text-xs text-slate-300">
                {donor.display_alias} • {donor.city} ({donor.area})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="space-y-4 text-center py-4">
              <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h4 className="text-lg font-extrabold text-navy-900">
                Consent Request Recorded
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your request for <strong>{donor.blood_group}</strong> at{' '}
                <strong>{hospitalName}</strong> has been logged with status{' '}
                <span className="font-semibold text-amber-700">Pending Donor Consent</span>. The donor’s private phone number is never disclosed until they explicitly approve contact.
              </p>
              {!isSupabaseConfigured && (
                <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  Demo Mode notice: Real SMS/push alerts are not dispatched in local preview. Connect Supabase &amp; a messaging edge function for live donor notifications.
                </p>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-semibold px-5 py-2.5 text-sm"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 flex items-start gap-2.5 text-xs text-teal-900">
                <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
                <p>
                  <strong>Privacy Protected:</strong> Donor contact details remain hidden. Only non-PII hospital &amp; urgency details should be shared—never include patient names or medical IDs.
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Name / Coordinator Name *
                </label>
                <input
                  type="text"
                  required
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="e.g., Dr. Rohan Kulkarni / Blood Bank Desk"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital / Blood Bank *
                  </label>
                  <input
                    type="text"
                    required
                    value={hospitalName}
                    onChange={(e) => setHospitalName(e.target.value)}
                    placeholder="Hospital name & city"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Urgency Level
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:border-teal-500 focus:outline-none"
                  >
                    <option value="Critical">Critical (Immediate)</option>
                    <option value="Urgent">Urgent (Within 6 hrs)</option>
                    <option value="Scheduled">Scheduled Procedure</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Request Note (No Patient PII) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Units needed, blood bank desk timings, and how the donor can verify the request..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-semibold px-4 py-2 text-xs"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Sending Request...
                    </>
                  ) : (
                    <>
                      <Droplets className="h-3.5 w-3.5" />
                      Send Consent Request
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
