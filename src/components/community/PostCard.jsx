import { useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Flame,
  MessageSquare,
  Send,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import RoleBadge from '../common/RoleBadge';
import VerificationBadge from '../common/VerificationBadge';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

function formatTimeAgo(isoDate) {
  if (!isoDate) return 'Just now';
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const LEGACY_DEMO_PDF_MAP = {
  '#demo-pdf-sepsis-bundle': '/demo-pdfs/ICU_Sepsis_Hour1_Nursing_Checklist_v2.pdf',
  '#demo-pdf-antibiotics': '/demo-pdfs/Antimicrobial_Spectrum_QuickGuide_MBBS.pdf',
};

function resolvePdfUrl(url) {
  if (!url) return '';
  return LEGACY_DEMO_PDF_MAP[url] || url;
}

function openPdfInNewTab(rawUrl) {
  const url = resolvePdfUrl(rawUrl);
  if (!url) return;

  // Browsers block top-level navigation to data:application/pdf; convert to a Blob URL first.
  if (url.startsWith('data:application/pdf')) {
    try {
      const base64 = url.split(',')[1];
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      return;
    } catch {
      // Fall through to direct open
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export default function PostCard({ post, isTopHyped = false }) {
  const { user } = useAuth();
  const { toggleLike, addComment, deletePost, followedIds, toggleFollow } = useData();

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');

  const author = post.author || {
    full_name: 'MediConnect Clinician',
    role: 'doctor',
    specialization: post.specialty,
    institution: '',
    verification_status: 'pending',
    avatar_initials: 'MC',
    avatar_color: 'bg-teal-600',
  };

  const likeCount = post.likes?.length || 0;
  const hasLiked = user ? post.likes?.includes(user.id) : false;
  const isOwnPost = user?.id === post.author_id;
  const isFollowing = followedIds.includes(post.author_id);

  async function handleCommentSubmit(e) {
    e.preventDefault();
    setCommentError('');
    const { error } = await addComment(post.id, commentText);
    if (error) {
      setCommentError(error);
      return;
    }
    setCommentText('');
  }

  return (
    <article
      className={`rounded-2xl bg-white border shadow-xs transition-shadow hover:shadow-md p-5 space-y-4 ${
        isTopHyped ? 'border-amber-300 ring-1 ring-amber-200/70' : 'border-slate-200/90'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`h-11 w-11 rounded-full ${
              author.avatar_color || 'bg-teal-600'
            } text-white font-bold text-sm flex items-center justify-center shrink-0`}
          >
            {author.avatar_initials || author.full_name?.slice(0, 2).toUpperCase() || 'MC'}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-sm font-bold text-navy-900 truncate">{author.full_name}</h3>
              <VerificationBadge status={author.verification_status} compact />
              <RoleBadge role={author.role} size="xs" />
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {author.specialization || post.specialty}
              {author.institution ? ` • ${author.institution}` : ''} • {formatTimeAgo(post.created_at)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isOwnPost && user && (
            <button
              type="button"
              onClick={() => toggleFollow(post.author_id)}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                isFollowing
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100'
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  Following
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  Follow
                </>
              )}
            </button>
          )}

          {isOwnPost && (
            <button
              type="button"
              onClick={() => deletePost(post.id)}
              title="Delete your post"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-navy-900/5 text-navy-800 px-2.5 py-0.5 text-[11px] font-semibold">
          {post.specialty}
        </span>
        {post.is_fictional_case && (
          <span className="rounded-full bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-0.5 text-[11px] font-semibold">
            Fictional Educational Case • No Real Patient Data
          </span>
        )}
        {isTopHyped && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold">
            <Flame className="h-3 w-3 text-amber-600" />
            #1 Most Hyped Post
          </span>
        )}
      </div>

      {/* Content */}
      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{post.content}</p>

      {/* Attachments: Image or PDF */}
      {post.attachment_url && post.attachment_type === 'image' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <img
            src={post.attachment_url}
            alt={post.attachment_name || 'Clinical post attachment'}
            className="w-full max-h-80 object-cover"
            loading="lazy"
          />
        </div>
      )}

      {post.attachment_url && post.attachment_type === 'pdf' && (
        <div className="rounded-xl bg-slate-50 border border-slate-200 hover:border-teal-300 p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors">
          <button
            type="button"
            onClick={() => openPdfInNewTab(post.attachment_url)}
            className="flex items-center gap-3 min-w-0 text-left flex-1 group"
          >
            <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 group-hover:bg-rose-100 transition-colors">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-navy-900 group-hover:text-teal-700 truncate transition-colors">
                {post.attachment_name || 'Medical_Document.pdf'}
              </p>
              <p className="text-[11px] text-slate-500">PDF Medical Document Attachment • Click to open</p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openPdfInNewTab(post.attachment_url)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 text-xs font-semibold transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open PDF
            </button>
            <a
              href={resolvePdfUrl(post.attachment_url)}
              download={post.attachment_name || 'document.pdf'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
          </div>
        </div>
      )}

      {/* Actions Footer */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleLike(post.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
              hasLiked
                ? 'bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs'
                : 'bg-slate-50 text-slate-600 hover:bg-amber-50/70 hover:text-amber-700 border border-slate-200/80'
            }`}
          >
            <Flame className={`h-4 w-4 ${hasLiked ? 'fill-amber-500 text-amber-600' : ''}`} />
            <span>{hasLiked ? 'Hyped' : 'Hype / Like'}</span>
            <span className="ml-0.5 font-bold">{likeCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Comments</span>
            <span className="ml-0.5 font-bold">{post.comments?.length || 0}</span>
          </button>
        </div>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="pt-3 border-t border-slate-100 space-y-3">
          {post.comments?.length > 0 ? (
            <div className="space-y-2.5">
              {post.comments.map((c) => (
                <div key={c.id} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-navy-900">
                        {c.author?.full_name || 'Clinician'}
                      </span>
                      <VerificationBadge status={c.author?.verification_status} compact />
                      <RoleBadge role={c.author?.role} size="xs" />
                    </div>
                    <span className="text-[11px] text-slate-400">{formatTimeAgo(c.created_at)}</span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{c.content}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No comments yet. Start the clinical discussion below.</p>
          )}

          {user && (
            <form onSubmit={handleCommentSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a peer comment..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-teal-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-navy-900 hover:bg-navy-800 text-white px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                Reply
              </button>
            </form>
          )}
          {commentError && <p className="text-xs text-rose-600">{commentError}</p>}
        </div>
      )}
    </article>
  );
}
