import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing to show here yet',
  description = '',
  actionLabel = '',
  onAction,
  secondaryNode = null,
}) {
  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs px-6 py-12 text-center flex flex-col items-center justify-center max-w-full animate-fade-in">
      <div className="h-14 w-14 rounded-2xl bg-teal-50 border border-teal-200/80 text-teal-700 flex items-center justify-center mb-4">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-extrabold text-navy-900">{title}</h3>
      {description && (
        <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center justify-center rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2.5 text-xs shadow-xs transition-colors"
          >
            {actionLabel}
          </button>
        )}
        {secondaryNode}
      </div>
    </div>
  );
}
