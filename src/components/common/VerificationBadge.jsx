import { BadgeCheck, Clock, ShieldAlert, ShieldCheck } from 'lucide-react';

const STATUS_MAP = {
  verified: {
    label: 'Verified',
    title: 'Credentials verified by MediConnect Clinical Review',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Icon: BadgeCheck,
  },
  under_review: {
    label: 'Under Review',
    title: 'Submitted credentials are awaiting MediConnect reviewer approval',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: Clock,
  },
  pending: {
    label: 'Unverified',
    title: 'Submit institutional or council registration credentials for review',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    Icon: ShieldCheck,
  },
  rejected: {
    label: 'Action Needed',
    title: 'Verification could not be completed. Please resubmit valid documentation.',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: ShieldAlert,
  },
};

export default function VerificationBadge({ status = 'pending', compact = false }) {
  const info = STATUS_MAP[status] || STATUS_MAP.pending;
  const Icon = info.Icon;

  if (compact) {
    return (
      <span title={info.title} className="inline-flex items-center">
        <Icon
          className={`h-4 w-4 ${
            status === 'verified'
              ? 'text-teal-600'
              : status === 'under_review'
                ? 'text-amber-500'
                : 'text-slate-400'
          }`}
        />
      </span>
    );
  }

  return (
    <span
      title={info.title}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${info.classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {info.label}
    </span>
  );
}
