import { useRef, useState } from 'react';
import {
  AlertCircle,
  FileText,
  ImagePlus,
  Loader2,
  Paperclip,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { SPECIALTIES } from '../../data/demoData';

export default function PostComposer({ defaultSpecialty = 'Cardiology' }) {
  const { user } = useAuth();
  const { createPost } = useData();
  const { toast } = useToast();
  const fileInputRef = useRef(null);

  const [content, setContent] = useState('');
  const [specialty, setSpecialty] = useState(
    defaultSpecialty === 'All Specialties' ? user?.specialization || 'Cardiology' : defaultSpecialty
  );
  const [file, setFile] = useState(null);
  const [isFictionalCase, setIsFictionalCase] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handleFileChange(e) {
    setError('');
    const picked = e.target.files?.[0];
    if (!picked) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!validTypes.includes(picked.type)) {
      setError('Unsupported file format. Upload a JPG, PNG, WebP image or a PDF document.');
      return;
    }
    if (picked.size > 10 * 1024 * 1024) {
      setError('File exceeds 10 MB maximum size.');
      return;
    }
    setFile(picked);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (content.trim().length < 3) {
      setError('Please write a clinical insight, question, or educational note before publishing.');
      return;
    }

    setSubmitting(true);
    const { error: postError } = await createPost({
      content,
      specialty,
      file,
      isFictionalCase,
    });
    setSubmitting(false);

    if (postError) {
      setError(postError);
      toast.error('Could not publish post', postError);
      return;
    }

    setContent('');
    setFile(null);
    setIsFictionalCase(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.success('Post published', `Shared in ${specialty} clinical community.`);
  }

  if (!user) return null;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 space-y-4"
    >
      <div className="flex items-start gap-3">
        <div
          className={`h-10 w-10 rounded-full ${
            user.avatar_color || 'bg-teal-600'
          } text-white font-bold text-xs flex items-center justify-center shrink-0`}
        >
          {user.avatar_initials || 'MC'}
        </div>
        <div className="flex-1 space-y-3">
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share a clinical pearl, research summary, nursing checklist, or fictional teaching case..."
            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 resize-none focus:outline-none transition-all"
          />

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {file && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-2 text-xs text-teal-900">
              <div className="flex items-center gap-2 min-w-0">
                {file.type === 'application/pdf' ? (
                  <FileText className="h-4 w-4 text-teal-700 shrink-0" />
                ) : (
                  <ImagePlus className="h-4 w-4 text-teal-700 shrink-0" />
                )}
                <span className="truncate font-medium">{file.name}</span>
                <span className="text-teal-700/70 shrink-0">
                  ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="p-1 rounded-md hover:bg-teal-100 text-teal-700"
                aria-label="Remove attachment"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                aria-label="Select specialty"
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-teal-500 focus:outline-none"
              >
                {SPECIALTIES.filter((s) => s !== 'All Specialties').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors"
              >
                <Paperclip className="h-3.5 w-3.5 text-teal-600" />
                Image / PDF
              </button>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none pl-1">
                <input
                  type="checkbox"
                  checked={isFictionalCase}
                  onChange={(e) => setIsFictionalCase(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Fictional case study
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold px-4 py-2 text-xs shadow-xs transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Publish Post
                </>
              )}
            </button>
          </div>

          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-600 shrink-0" />
            Privacy reminder: Never share identifiable patient names, MRNs, or unmasked photos.
          </p>
        </div>
      </div>
    </form>
  );
}
