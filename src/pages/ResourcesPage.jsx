import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Presentation,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import EmptyState from '../components/common/EmptyState';
import { CardSkeleton } from '../components/common/SkeletonLoader';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';

const CATEGORIES = [
  'All Resources',
  'Educational Document',
  'Research Paper',
  'Medical Presentation',
];

const CATEGORY_ICON = {
  'Educational Document': FileText,
  'Research Paper': GraduationCap,
  'Medical Presentation': Presentation,
};

export default function ResourcesPage() {
  const { resources, bookmarkedIds, toggleBookmark, dataLoading } = useData();
  const { toast } = useToast();

  function handleToggleBookmark(res) {
    const already = bookmarkedIds.includes(res.id);
    toggleBookmark(res.id);
    toast.info(
      already ? 'Bookmark removed' : 'Resource bookmarked',
      already ? `Removed "${res.title}" from bookmarks.` : `Saved "${res.title}" for quick access.`
    );
  }

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All Resources');
  const [specialty, setSpecialty] = useState('All');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [selectedResource, setSelectedResource] = useState(null);

  const specialties = useMemo(() => {
    const unique = Array.from(new Set(resources.map((r) => r.specialty)));
    return ['All', ...unique];
  }, [resources]);

  const filteredResources = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((res) => {
      const catOk = category === 'All Resources' || res.category === category;
      const specOk = specialty === 'All' || res.specialty === specialty;
      const bmOk = !onlyBookmarked || bookmarkedIds.includes(res.id);
      const qOk =
        !q ||
        res.title.toLowerCase().includes(q) ||
        res.summary.toLowerCase().includes(q) ||
        res.author_name.toLowerCase().includes(q) ||
        res.specialty.toLowerCase().includes(q);
      return catOk && specOk && bmOk && qOk;
    });
  }, [resources, search, category, specialty, onlyBookmarked, bookmarkedIds]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
              Medical Resources &amp; Knowledge Library
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Explore educational documents, peer-reviewed research papers, and clinical presentations. Bookmark essentials for rounds and exams.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setOnlyBookmarked((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border self-start transition-colors ${
              onlyBookmarked
                ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                : 'bg-white text-navy-900 border-slate-200 hover:border-teal-400'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${onlyBookmarked ? 'fill-white' : 'text-teal-600'}`} />
            My Bookmarks ({bookmarkedIds.length})
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ECG, sepsis, trauma, author, or institution..."
                className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-500 pl-10 pr-4 py-2.5 text-sm focus:outline-none"
              />
            </div>

            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              aria-label="Filter by specialty"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
            >
              {specialties.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Specialties' : s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                  category === cat
                    ? 'bg-navy-900 text-white border-navy-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-teal-400 hover:text-teal-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Resource Cards Grid */}
        {dataLoading ? (
          <CardSkeleton count={6} />
        ) : filteredResources.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredResources.map((res) => {
              const Icon = CATEGORY_ICON[res.category] || BookOpen;
              const isBookmarked = bookmarkedIds.includes(res.id);

              return (
                <article
                  key={res.id}
                  className="rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md p-5 flex flex-col justify-between gap-4 transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 px-2.5 py-1 text-[11px] font-bold">
                        <Icon className="h-3.5 w-3.5" />
                        {res.category}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(res)}
                        aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark resource'}
                        className={`p-2 rounded-xl border transition-colors ${
                          isBookmarked
                            ? 'bg-teal-50 border-teal-300 text-teal-700'
                            : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-teal-700'
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-teal-600' : ''}`} />
                      </button>
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {res.specialty} • {res.published_year}
                      </span>
                      <h2 className="text-base font-extrabold text-navy-900 mt-1 leading-snug">
                        {res.title}
                      </h2>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-3">
                        {res.summary}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="truncate font-medium">
                        {res.author_name} • {res.institution}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-teal-600" />
                        {res.read_time}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedResource(res)}
                        className="rounded-xl bg-navy-900 hover:bg-navy-800 text-white px-3.5 py-2 text-xs font-semibold transition-colors"
                      >
                        Preview Study Brief
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={BookOpen}
            title="No medical resources matched your search"
            description="Adjust your keyword, category, specialty, or bookmark filter to view curated educational documents, research papers, and presentations."
            actionLabel="Show All Resources"
            onAction={() => {
              setSearch('');
              setCategory('All Resources');
              setSpecialty('All');
              setOnlyBookmarked(false);
            }}
          />
        )}

        {/* Study Brief Preview Modal */}
        {selectedResource && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
            <div className="w-full max-w-2xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-navy-900 text-white flex items-start justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                    {selectedResource.category} • {selectedResource.specialty}
                  </span>
                  <h3 className="text-lg font-extrabold mt-1">{selectedResource.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedResource(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="p-6 space-y-5">
                <p className="text-sm text-slate-700 leading-relaxed">{selectedResource.summary}</p>

                {selectedResource.highlights && (
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                      Key Clinical Takeaways
                    </p>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {selectedResource.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
                  <span>
                    Authored by <strong className="text-navy-900">{selectedResource.author_name}</strong> ({selectedResource.institution})
                  </span>
                  <span>{selectedResource.format || 'Clinical Reference'}</span>
                </div>

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(selectedResource.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 font-semibold px-4 py-2 text-xs"
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        bookmarkedIds.includes(selectedResource.id) ? 'fill-teal-600' : ''
                      }`}
                    />
                    {bookmarkedIds.includes(selectedResource.id) ? 'Bookmarked' : 'Bookmark Resource'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedResource(null)}
                    className="rounded-xl bg-navy-900 text-white font-semibold px-4 py-2 text-xs"
                  >
                    Close Preview
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
