import { CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';

const STATUS_STYLE = {
  pending: {
    label: 'Pending',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: Clock,
  },
  confirmed: {
    label: 'Confirmed',
    classes: 'bg-teal-50 text-teal-800 border-teal-200',
    Icon: ShieldCheck,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: XCircle,
  },
};

export default function AppointmentStatusBadge({ status = 'pending' }) {
  const cfg = STATUS_STYLE[status] || STATUS_STYLE.pending;
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </span>
  );
}
