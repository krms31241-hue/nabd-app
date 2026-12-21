import { useState, type FormEvent } from 'react';
import { Flag, Heart, Pin, Reply, Send, VolumeX, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { CommentItem, ReelPost } from '../types/social';
import { Avatar } from './Avatar';

interface CommentsDrawerProps {
  post: ReelPost | null;
  blockedUserIds?: string[];
  mutedUserIds?: string[];
  onClose: () => void;
  onAddComment: (postId: string, text: string) => string | undefined;
  onAddReply: (postId: string, commentId: string, text: string) => string | undefined;
  onTogglePinComment: (postId: string, commentId: string) => void;
  onToggleCommentLike: (postId: string, commentId: string) => void;
  onOpenCreatorProfile: (creatorId: string) => void;
  onReportComment?: (post: ReelPost, comment: CommentItem) => void;
}

export function CommentsDrawer({
  post,
  blockedUserIds = [],
  mutedUserIds = [],
  onClose,
  onAddComment,
  onAddReply,
  onTogglePinComment,
  onToggleCommentLike,
  onOpenCreatorProfile,
  onReportComment,
}: CommentsDrawerProps) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  if (!post) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationError = onAddComment(post.id, text);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setText('');
  };

  const handleReplySubmit = (e: FormEvent, commentId: string) => {
    e.preventDefault();
    const err = onAddReply(post.id, commentId, replyText);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setReplyText('');
    setReplyingToId(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('commentsTitle')}
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center lg:justify-end bg-black/60 backdrop-blur-sm"
    >
      <div className="flex h-[78dvh] lg:h-full w-full lg:max-w-md flex-col rounded-t-3xl lg:rounded-none border-t lg:border-t-0 lg:border-r border-white/10 bg-[#14161D] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-base font-bold text-white">
            {t('commentsTitle')}{' '}
            <span className="text-sm font-medium text-slate-400 tabular-nums">
              ({post.commentsCount})
            </span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('commentsClose')}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {post.comments.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-10">
              <p className="text-sm font-medium text-slate-300">{t('commentsEmptyTitle')}</p>
              <p className="mt-1 text-xs text-slate-400">
                {t('commentsEmptyDesc')}
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {post.comments
                .filter((cmt) => !blockedUserIds.includes(cmt.authorId))
                .map((cmt) => {
                  const isMutedAuthor = mutedUserIds.includes(cmt.authorId);
                  return (
                <li key={cmt.id} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenCreatorProfile(cmt.authorId)}
                        className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-[#FF2D55]"
                      >
                        <Avatar
                          name={cmt.authorName}
                          monogram={cmt.authorMonogram}
                          avatarUrl={cmt.authorAvatarUrl}
                          size="sm"
                        />
                      </button>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => onOpenCreatorProfile(cmt.authorId)}
                            className="font-semibold text-white hover:underline"
                          >
                            {cmt.authorName}
                          </button>
                          <span className="text-slate-400">{cmt.createdAtLabel}</span>
                          {cmt.isPinned && (
                            <span className="font-semibold text-amber-400">· {t('commentsPinned')}</span>
                          )}
                          {isMutedAuthor && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                              <VolumeX className="h-3 w-3" />
                              <span>{t('commentsMuted')}</span>
                            </span>
                          )}
                        </div>
                        <p className={`text-sm leading-relaxed break-words ${isMutedAuthor ? 'italic text-slate-500' : 'text-slate-200'}`}>
                          {isMutedAuthor ? t('commentsMutedBody') : cmt.text}
                        </p>
                        <div className="flex items-center gap-4 pt-0.5 text-xs text-slate-400">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingToId(replyingToId === cmt.id ? null : cmt.id);
                              setReplyText('');
                            }}
                            className="inline-flex items-center gap-1 hover:text-white"
                          >
                            <Reply className="h-3.5 w-3.5" />
                            <span>{t('commentsReply')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onTogglePinComment(post.id, cmt.id)}
                            className={`inline-flex items-center gap-1 hover:text-amber-300 ${
                              cmt.isPinned ? 'text-amber-400' : ''
                            }`}
                          >
                            <Pin className="h-3.5 w-3.5" />
                            <span>{cmt.isPinned ? t('commentsUnpin') : t('commentsPin')}</span>
                          </button>
                          {onReportComment && (
                            <button
                              type="button"
                              onClick={() => onReportComment(post, cmt)}
                              className="inline-flex items-center gap-1 hover:text-rose-300"
                            >
                              <Flag className="h-3.5 w-3.5" />
                              <span>{t('commentsReport')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleCommentLike(post.id, cmt.id)}
                      aria-label={`إعجاب بتعليق ${cmt.authorName}`}
                      className="flex shrink-0 flex-col items-center gap-0.5 pt-1 text-slate-400 hover:text-[#FF2D55]"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          cmt.isLiked ? 'fill-[#FF2D55] text-[#FF2D55]' : ''
                        }`}
                      />
                      <span className="text-[11px] tabular-nums">{cmt.likesCount}</span>
                    </button>
                  </div>

                  {/* Inline Reply Form */}
                  {replyingToId === cmt.id && (
                    <form
                      onSubmit={(e) => handleReplySubmit(e, cmt.id)}
                      className="mr-11 flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={t('commentsReplyPlaceholder')}
                        aria-label={t('commentsReplyPlaceholder')}
                        className="h-9 flex-1 rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-9 rounded-xl bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        {t('commentsSend')}
                      </button>
                    </form>
                  )}

                  {/* Threaded Replies */}
                  {cmt.replies && cmt.replies.length > 0 && (
                    <ul className="mr-11 space-y-2 border-r border-white/10 pr-3">
                      {cmt.replies.map((rep) => (
                        <li key={rep.id} className="flex items-start gap-2.5">
                          <Avatar
                            name={rep.authorName}
                            monogram={rep.authorMonogram}
                            avatarUrl={rep.authorAvatarUrl}
                            size="sm"
                            className="h-6 w-6 text-[10px]"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="font-semibold text-slate-200">
                                {rep.authorName}
                              </span>
                              <span className="text-slate-500">{rep.createdAtLabel}</span>
                            </div>
                            <p className="text-xs leading-relaxed text-slate-300">
                              {rep.text}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
                  );
                })}
            </ul>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-white/10 bg-[#0B0C10] p-4 space-y-2"
        >
          {error && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {error}
            </p>
          )}
          <div className="flex items-center gap-2">
            <label htmlFor="comment-input" className="sr-only">
              {t('commentsPlaceholder')}
            </label>
            <input
              id="comment-input"
              type="text"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t('commentsPlaceholder')}
              className="h-11 flex-1 rounded-xl border border-white/10 bg-[#14161D] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
            />
            <button
              type="submit"
              aria-label={t('commentsSend')}
              className="flex h-11 items-center gap-1.5 rounded-xl bg-[#FF2D55] px-4 text-sm font-semibold text-white hover:bg-[#e6264b] transition-colors whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              <span>{t('commentsSend')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
