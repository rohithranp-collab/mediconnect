import { useMemo, useState } from 'react';
import { Clock, Flame, Search, UserCheck, UserPlus, Users } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PostComposer from '../components/community/PostComposer';
import PostCard from '../components/community/PostCard';
import HypeSpotlight from '../components/community/HypeSpotlight';
import RoleBadge from '../components/common/RoleBadge';
import VerificationBadge from '../components/common/VerificationBadge';
import EmptyState from '../components/common/EmptyState';
import { FeedSkeleton } from '../components/common/SkeletonLoader';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { SPECIALTIES } from '../data/demoData';

export default function CommunityPage() {
  const { user } = useAuth();
  const {
    posts,
    topHypedPost,
    professionals,
    followedIds,
    toggleFollow,
    globalSearch,
    setGlobalSearch,
    dataLoading,
  } = useData();

  const [selectedSpecialty, setSelectedSpecialty] = useState('All Specialties');
  const [sortBy, setSortBy] = useState('hyped'); // 'hyped' | 'latest' | 'following'

  const filteredPosts = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();

    const matches = posts.filter((post) => {
      const specOk =
        selectedSpecialty === 'All Specialties' || post.specialty === selectedSpecialty;
      const followOk = sortBy !== 'following' || followedIds.includes(post.author_id) || post.author_id === user?.id;
      const queryOk =
        !query ||
        post.content.toLowerCase().includes(query) ||
        post.specialty.toLowerCase().includes(query) ||
        post.author?.full_name?.toLowerCase().includes(query);

      return specOk && followOk && queryOk;
    });

    if (sortBy === 'hyped') {
      return [...matches].sort((a, b) => {
        const diff = (b.likes?.length || 0) - (a.likes?.length || 0);
        if (diff !== 0) return diff;
        return new Date(b.created_at) - new Date(a.created_at);
      });
    }

    return [...matches].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
  }, [posts, selectedSpecialty, sortBy, globalSearch, followedIds, user]);

  // Top hyped post within the active specialty filter (or overall)
  const featuredHypePost = useMemo(() => {
    if (!filteredPosts.length) return topHypedPost;
    return [...filteredPosts].sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0))[0];
  }, [filteredPosts, topHypedPost]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
              Clinical Community &amp; Hype Feed
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Collaborate across specialties, attach educational images or PDFs, and hype high-value clinical insights.
            </p>
          </div>

          {/* Sort Tabs */}
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-2xs self-start">
            {[
              { id: 'hyped', label: 'Most Hyped', icon: Flame },
              { id: 'latest', label: 'Latest', icon: Clock },
              { id: 'following', label: 'Following', icon: Users },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSortBy(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  sortBy === id
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* HYPE SPOTLIGHT — Most Liked Post Always Featured at Top */}
        {featuredHypePost && <HypeSpotlight post={featuredHypePost} />}

        {/* Specialty Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {SPECIALTIES.map((spec) => {
            const active = selectedSpecialty === spec;
            return (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpecialty(spec)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all ${
                  active
                    ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400 hover:text-teal-700'
                }`}
              >
                {spec}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Feed Column */}
          <div className="lg:col-span-8 space-y-5">
            <PostComposer defaultSpecialty={selectedSpecialty} />

            {globalSearch && (
              <div className="flex items-center justify-between rounded-xl bg-teal-50 border border-teal-200 px-4 py-2.5 text-xs text-teal-900">
                <span className="inline-flex items-center gap-2">
                  <Search className="h-3.5 w-3.5 text-teal-700" />
                  Showing results matching <strong>“{globalSearch}”</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="font-bold text-teal-700 hover:underline"
                >
                  Clear search
                </button>
              </div>
            )}

            {dataLoading ? (
              <FeedSkeleton count={3} />
            ) : filteredPosts.length > 0 ? (
              <div className="space-y-4">
                {filteredPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    isTopHyped={featuredHypePost?.id === post.id}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Users}
                title="No discussions match this filter yet"
                description="Start a specialty clinical discussion above or reset your active filters to browse all peer posts."
                actionLabel="Reset Filters"
                onAction={() => {
                  setSelectedSpecialty('All Specialties');
                  setSortBy('latest');
                  setGlobalSearch('');
                }}
              />
            )}
          </div>

          {/* Right Sidebar: Healthcare Professionals to Follow */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-navy-900">
                  Healthcare Professionals
                </h2>
                <span className="text-xs text-slate-400 font-medium">
                  {followedIds.length} following
                </span>
              </div>

              <div className="space-y-3.5">
                {professionals
                  .filter((p) => p.id !== user?.id)
                  .map((person) => {
                    const isFollowing = followedIds.includes(person.id);
                    return (
                      <div
                        key={person.id}
                        className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100 last:border-0 last:pb-0"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div
                            className={`h-9 w-9 rounded-full ${
                              person.avatar_color || 'bg-teal-600'
                            } text-white font-bold text-xs flex items-center justify-center shrink-0`}
                          >
                            {person.avatar_initials || person.full_name?.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <p className="text-xs font-bold text-navy-900 truncate">
                                {person.full_name}
                              </p>
                              <VerificationBadge status={person.verification_status} compact />
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">
                              {person.specialization} • {person.city}
                            </p>
                            <div className="mt-1">
                              <RoleBadge role={person.role} size="xs" />
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleFollow(person.id)}
                          className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            isFollowing
                              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              : 'bg-teal-600 text-white hover:bg-teal-700'
                          }`}
                        >
                          {isFollowing ? (
                            <>
                              <UserCheck className="h-3 w-3" />
                              Following
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3 w-3" />
                              Follow
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
