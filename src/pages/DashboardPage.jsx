import { Link, useNavigate } from 'react-router-dom';
import {
  Ambulance,
  ArrowRight,
  AudioLines,
  Bookmark,
  BookOpen,
  Bot,
  CalendarCheck,
  Flame,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  Users,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import RoleBadge from '../components/common/RoleBadge';
import VerificationBadge from '../components/common/VerificationBadge';
import { FeedSkeleton } from '../components/common/SkeletonLoader';
import EmptyState from '../components/common/EmptyState';
import PostComposer from '../components/community/PostComposer';
import PostCard from '../components/community/PostCard';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { TRENDING_TOPICS } from '../data/demoData';

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    posts,
    topHypedPost,
    followedIds,
    bookmarkedIds,
    appointments,
    dataLoading,
    setGlobalSearch,
  } = useData();
  const navigate = useNavigate();

  const activeAppointmentsCount = appointments.filter(
    (a) =>
      (a.requester_id === user?.id || a.doctor_id === user?.id) &&
      (a.status === 'pending' || a.status === 'confirmed')
  ).length;

  function handleTopicClick(topic) {
    setGlobalSearch(topic.specialty);
    navigate('/community');
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Modern Clinical Workspace Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-teal-900 text-white p-6 sm:p-8 shadow-lg border border-navy-800/80">
          <div className="absolute inset-0 bg-clinical-grid pointer-events-none opacity-60" />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <RoleBadge role={user?.role} />
                <VerificationBadge status={user?.verification_status} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Welcome back, {user?.full_name}
              </h1>
              <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
                {user?.specialization || 'Clinical Network'}
                {user?.institution ? ` • ${user.institution}` : ''} — Access Healthcare AI guidance, verified specialist bookings, clinical discussions, and emergency tools from one unified workspace.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to="/healthcare-ai"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-navy-950 font-extrabold px-4 py-2.5 text-xs sm:text-sm shadow-sm transition-colors"
              >
                <Bot className="h-4 w-4" />
                Ask Healthcare AI
              </Link>
              <Link
                to="/doctors"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold px-4 py-2.5 text-xs sm:text-sm transition-colors"
              >
                <Stethoscope className="h-4 w-4 text-teal-300" />
                Find Doctors
              </Link>
            </div>
          </div>
        </section>

        {/* KPI Metric Strip */}
        <section aria-label="Clinical overview metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Active Appointments',
              sub: 'Pending & confirmed',
              value: activeAppointmentsCount,
              icon: CalendarCheck,
              color: 'bg-teal-50 text-teal-700 border-teal-200/70',
              to: '/appointments',
            },
            {
              label: 'Community Posts',
              sub: 'Peer discussions',
              value: posts.length,
              icon: Flame,
              color: 'bg-amber-50 text-amber-700 border-amber-200/70',
              to: '/community',
            },
            {
              label: 'Saved Resources',
              sub: 'Bookmarked guides',
              value: bookmarkedIds.length,
              icon: Bookmark,
              color: 'bg-cyan-50 text-cyan-800 border-cyan-200/70',
              to: '/resources',
            },
            {
              label: 'Credential Status',
              sub: `${followedIds.length} peers followed`,
              value:
                user?.verification_status === 'verified'
                  ? 'Verified'
                  : user?.verification_status === 'under_review'
                    ? 'In Review'
                    : 'Pending',
              icon: ShieldCheck,
              color: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
              to: '/profile',
            },
          ].map(({ label, sub, value, icon: Icon, color, to }) => (
            <Link
              key={label}
              to={to}
              className="group rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs hover:shadow-md hover:border-teal-300 transition-all flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500 truncate">{label}</p>
                <p className="text-2xl font-extrabold text-navy-900 mt-1 tabular-nums">{value}</p>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">{sub}</p>
              </div>
              <div
                className={`h-10 w-10 rounded-xl border ${color} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </Link>
          ))}
        </section>

        {/* Main 2-Column Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Center: Medical Social Feed */}
          <div className="lg:col-span-8 space-y-5">
            <PostComposer />

            <div className="flex items-center justify-between pt-1">
              <h2 className="text-lg font-extrabold text-navy-900">Medical Social Feed</h2>
              <Link
                to="/community"
                className="text-xs font-bold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1"
              >
                View Hype Board &amp; All Posts
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {dataLoading ? (
              <FeedSkeleton count={2} />
            ) : posts.length > 0 ? (
              <div className="space-y-4">
                {posts.slice(0, 4).map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    isTopHyped={topHypedPost?.id === post.id}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Users}
                title="No clinical discussions yet"
                description="Share an educational pearl, anonymized teaching case, or clinical checklist above to kick off the feed."
              />
            )}
          </div>

          {/* Right Rail: Healthcare AI, Doctor Appointments, Emergency Hub & Trending */}
          <aside className="lg:col-span-4 space-y-5">
            {/* Healthcare AI Card */}
            <div className="rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-teal-900 text-white p-5 shadow-md border border-teal-500/30 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 font-extrabold text-sm">
                  <span className="h-8 w-8 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
                    <Bot className="h-4.5 w-4.5 text-teal-300" />
                  </span>
                  Healthcare AI
                </div>
                <span className="rounded-full bg-teal-400/20 border border-teal-300/30 px-2.5 py-0.5 text-[10px] font-bold text-teal-200">
                  TEXT &amp; VOICE
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                Explore urgency guidance, specialist recommendations, lab explanations, and medical learning in English, Hindi, or Kannada.
              </p>
              <Link
                to="/healthcare-ai"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-navy-950 font-extrabold py-2.5 text-xs shadow-sm transition-colors"
              >
                <AudioLines className="h-4 w-4" />
                Open Healthcare AI Assistant
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Doctor Connectivity & Appointments Card */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-navy-900 font-extrabold text-sm">
                  <Stethoscope className="h-4.5 w-4.5 text-teal-600" />
                  Doctor Appointments
                </div>
                <span className="rounded-full bg-teal-50 text-teal-800 border border-teal-200 px-2 py-0.5 text-[10px] font-bold tabular-nums">
                  {activeAppointmentsCount} active
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Browse verified clinicians by specialization and published slot availability with built-in double-booking protection.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/doctors"
                  className="text-center rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 text-xs transition-colors"
                >
                  Find Doctors
                </Link>
                <Link
                  to="/appointments"
                  className="text-center rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 font-bold py-2 text-xs transition-colors"
                >
                  My Schedule
                </Link>
              </div>
            </div>

            {/* Emergency Support Hub Card */}
            <div className="rounded-2xl bg-gradient-to-br from-rose-600 to-rose-700 text-white p-5 shadow-md space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 font-extrabold text-sm">
                  <Ambulance className="h-5 w-5" />
                  Emergency Support Hub
                </div>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold">
                  112 HUB
                </span>
              </div>
              <p className="text-xs text-rose-100 leading-relaxed">
                Locate nearby hospitals, clinics, and emergency contacts via GPS and OpenStreetMap. Informational directory — dial 112 directly in emergencies.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href="tel:112"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-rose-700 hover:bg-rose-50 font-extrabold py-2.5 text-xs shadow-xs transition-colors"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  Call 112
                </a>
                <Link
                  to="/emergency"
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-900/60 hover:bg-rose-900 text-white font-semibold py-2.5 text-xs transition-colors"
                >
                  Nearby Map →
                </Link>
              </div>
            </div>

            {/* Trending Medical Topics */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs space-y-3.5">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4.5 w-4.5 text-teal-600" />
                <h3 className="text-sm font-extrabold text-navy-900">Trending Medical Topics</h3>
              </div>
              <div className="space-y-2">
                {TRENDING_TOPICS.map((item) => (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => handleTopicClick(item)}
                    className="w-full text-left rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 p-2.5 transition-all flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-extrabold text-teal-700">{item.tag}</p>
                      <p className="text-[11px] text-slate-500">{item.specialty}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                      {item.discussions} posts
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Curated Resources Link */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs space-y-2.5">
              <div className="flex items-center gap-2 text-navy-900 font-extrabold text-sm">
                <BookOpen className="h-4.5 w-4.5 text-teal-600" />
                Medical Resource Library
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Explore ECG triage checklists, sepsis ICU studies, and clinical slide decks curated by verified clinicians.
              </p>
              <Link
                to="/resources"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
              >
                Browse Resources &amp; Bookmarks
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
