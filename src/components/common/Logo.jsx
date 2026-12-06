import { Link } from 'react-router-dom';

export default function Logo({ to = '/', dark = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <span
        className={`${iconSize} rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center shadow-sm shadow-teal-700/25 group-hover:scale-[1.03] transition-transform`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="h-5 w-5 text-white"
          aria-hidden="true"
        >
          <path
            d="M14 6h4v8h8v4h-8v8h-4v-8H6v-4h8V6z"
            fill="currentColor"
            opacity="0.95"
          />
          <circle cx="24" cy="8" r="2.5" fill="#99F6E4" />
          <circle cx="8" cy="24" r="2.5" fill="#99F6E4" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`${textSize} font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-navy-900'
          }`}
        >
          Medi<span className="text-teal-600">Connect</span>
        </span>
        <span
          className={`text-[10px] font-semibold uppercase tracking-[0.14em] mt-0.5 ${
            dark ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          Clinical Network
        </span>
      </span>
    </Link>
  );
}
