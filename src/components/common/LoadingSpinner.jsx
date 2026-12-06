export default function LoadingSpinner({ label = 'Loading MediConnect...' }) {
  return (
    <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3 p-8">
      <div className="h-10 w-10 rounded-full border-4 border-teal-100 border-t-teal-600 animate-spin" />
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}
