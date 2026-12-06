import { Flame, MessageSquare, Sparkles } from 'lucide-react';
import RoleBadge from '../common/RoleBadge';
import VerificationBadge from '../common/VerificationBadge';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

export default function HypeSpotlight({ post }) {
  const { user } = useAuth();
  const { toggleLike } = useData();

  if (!post) return null;

  const author = post.author || {
    full_name: 'MediConnect Clinician',
    role: 'doctor',
    specialization: post.specialty,
    institution: '',
    qualifications: '',
    verification_status: 'pending',
    avatar_initials: 'MC',
    avatar_color: 'bg-teal-600',
  };

  const likeCount = post.likes?.length || 0;
  const hasLiked = user ? post.likes?.includes(user.id) : false;

  return (
    <section className="rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-teal-900 text-white p-6 shadow-lg border border-teal-500/30 relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-xs font-bold text-amber-200">
          <Flame className="h-4 w-4 text-amber-300 fill-amber-300" />
          HYPE SPOTLIGHT — Most Liked Clinical Post
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-teal-200 font-semibold">
          <Sparkles className="h-3.5 w-3.5" />
          {post.specialty}
        </span>
      </div>

      {/* Author full details */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3.5">
          <div
            className={`h-12 w-12 rounded-2xl ${
              author.avatar_color || 'bg-teal-500'
            } text-white font-extrabold text-sm flex items-center justify-center ring-2 ring-teal-300/40`}
          >
            {author.avatar_initials || 'MC'}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-white">{author.full_name}</h2>
              <VerificationBadge status={author.verification_status} />
              <RoleBadge role={author.role} size="xs" />
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {author.qualifications ? `${author.qualifications} • ` : ''}
              {author.specialization || post.specialty}
              {author.institution ? ` • ${author.institution}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleLike(post.id)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            hasLiked
              ? 'bg-amber-400 text-navy-950 shadow-md shadow-amber-500/20'
              : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
          }`}
        >
          <Flame className={`h-4 w-4 ${hasLiked ? 'fill-navy-950' : ''}`} />
          <span>{hasLiked ? 'Hyped' : 'Hype This'}</span>
          <span className="rounded-md bg-black/20 px-1.5 py-0.5">{likeCount}</span>
        </button>
      </div>

      <p className="mt-4 text-sm text-slate-100 leading-relaxed whitespace-pre-line line-clamp-4">
        {post.content}
      </p>

      <div className="mt-4 flex items-center gap-4 text-xs text-teal-200/90">
        <span className="inline-flex items-center gap-1 font-semibold">
          <Flame className="h-3.5 w-3.5 text-amber-300" />
          {likeCount} total hypes / likes
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3.5 w-3.5" />
          {post.comments?.length || 0} peer comments
        </span>
      </div>
    </section>
  );
}
