import { useEffect, useState, type FormEvent } from 'react';
import { Check, ChevronLeft, ChevronRight, Send, X } from 'lucide-react';
import type { Creator, StoryItem, UserProfile } from '../types/social';
import { Avatar } from './Avatar';
import { KineticCanvas } from './KineticCanvas';

interface StoryViewerModalProps {
  story: StoryItem | null;
  creator: Creator | UserProfile | undefined;
  isOwnStory: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplyStory: (creatorId: string, storyHeadline: string, text: string) => void;
}

export function StoryViewerModal({
  story,
  creator,
  isOwnStory,
  hasPrev,
  hasNext,
  onClose,
  onPrev,
  onNext,
  onReplyStory,
}: StoryViewerModalProps) {
  const [replyText, setReplyText] = useState('');
  const [sentNotice, setSentNotice] = useState(false);

  useEffect(() => {
    setReplyText('');
    setSentNotice(false);
  }, [story?.id]);

  useEffect(() => {
    if (!story) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT') return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && hasPrev) onPrev();
      if (e.key === 'ArrowLeft' && hasNext) onNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [story, hasPrev, hasNext, onClose, onPrev, onNext]);

  if (!story || !creator) return null;

  const handleReplySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    onReplyStory(creator.id, story.headline, replyText.trim());
    setReplyText('');
    setSentNotice(true);
    window.setTimeout(() => setSentNotice(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`قصة ${creator.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
    >
      <div className="relative aspect-[9/16] w-full max-w-[400px] overflow-hidden rounded-3xl border border-white/15 bg-[#14161D] shadow-2xl">
        {story.mediaUrl ? (
          <img
            src={story.mediaUrl}
            alt={story.headline}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover animate-ken-burns"
          />
        ) : (
          <KineticCanvas theme={story.kineticTheme ?? 'pulse'} isPlaying />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/90" />

        <div className="absolute top-0 left-0 right-0 p-4 space-y-3">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
            <div className="h-full w-full bg-white" />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Avatar
                name={creator.name}
                monogram={creator.avatarMonogram}
                avatarUrl={creator.avatarUrl}
                accent={creator.avatarAccent}
                size="sm"
              />
              <div>
                <p className="text-xs font-semibold text-white">{creator.name}</p>
                <p className="text-[11px] text-slate-300">{story.timeAgo}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق القصة"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-4 space-y-3">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">{story.headline}</h3>
            <p className="text-xs leading-relaxed text-slate-200">{story.caption}</p>
          </div>

          {!isOwnStory && (
            <form onSubmit={handleReplySubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`أرسل رداً لـ ${creator.name.split(' ')[0]}...`}
                aria-label={`رد على قصة ${creator.name}`}
                className="h-10 flex-1 rounded-xl border border-white/20 bg-black/55 px-3 text-xs text-white placeholder:text-slate-400 backdrop-blur-md focus:border-[#FF2D55] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="إرسال رد على القصة"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF2D55] text-white hover:bg-[#e6264b]"
              >
                {sentNotice ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              </button>
            </form>
          )}

          {sentNotice && (
            <p role="status" className="text-[11px] font-semibold text-emerald-300">
              تم إرسال ردك مباشرة إلى الرسائل الخاصة!
            </p>
          )}
        </div>

        {hasPrev && (
          <button
            type="button"
            onClick={onPrev}
            aria-label="القصة السابقة"
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {hasNext && (
          <button
            type="button"
            onClick={onNext}
            aria-label="القصة التالية"
            className="absolute left-2 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
