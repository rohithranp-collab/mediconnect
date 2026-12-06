import { Building2, GraduationCap, HeartPulse, ShieldCheck, Stethoscope } from 'lucide-react';

const ROLE_STYLES = {
  admin: {
    label: 'Clinical Admin',
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: ShieldCheck,
  },
  doctor: {
    label: 'Doctor',
    classes: 'bg-teal-50 text-teal-700 border-teal-200',
    Icon: Stethoscope,
  },
  nurse: {
    label: 'Nurse',
    classes: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    Icon: HeartPulse,
  },
  student: {
    label: 'Medical Student',
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Icon: GraduationCap,
  },
  hospital: {
    label: 'Hospital',
    classes: 'bg-navy-900/5 text-navy-800 border-navy-900/15',
    Icon: Building2,
  },
};

export default function RoleBadge({ role = 'student', size = 'sm' }) {
  const config = ROLE_STYLES[role] || ROLE_STYLES.student;
  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold ${config.classes} ${
        size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      <Icon className={size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      {config.label}
    </span>
  );
}
