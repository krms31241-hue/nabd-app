import { useState } from 'react';
import { Check, Copy, Repeat2, Send, X } from 'lucide-react';
import type { Creator, ReelPost } from '../types/social';
import { Avatar } from './Avatar';

interface ShareModalProps {
  post: ReelPost | null;
  creators: Creator[];
  onClose: () => void;
  onToggleRepost: (postId: string) => void;
  onSendPostToCreator: (creatorId: string, postId: string) => void;
}

export function ShareModal({
  post,
  creators,
  onClose,
  onToggleRepost,
  onSendPostToCreator,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [sentToIds, setSentToIds] = useState<string[]>([]);

  if (!post) return null;

  const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/?reel=${post.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSendToFriend = (creatorId: string) => {
    onSendPostToCreator(creatorId, post.id);
    setSentToIds((prev) => (prev.includes(creatorId) ? prev : [...prev, creatorId]));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مشاركة المقطع"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#14161D] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="text-base font-bold text-white">مشاركة وإرسال لصديق</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المشاركة"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-300 line-clamp-2">{post.caption}</p>

        {/* Send directly to DM */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-400">إرسال مباشر في الرسائل الخاصة</p>
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {creators.map((c) => {
              const sent = sentToIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSendToFriend(c.id)}
                  className="flex shrink-0 flex-col items-center gap-1.5 rounded-xl p-1.5 hover:bg-white/5"
                >
                  <div className="relative">
                    <Avatar
                      name={c.name}
                      monogram={c.avatarMonogram}
                      avatarUrl={c.avatarUrl}
                      accent={c.avatarAccent}
                      size="md"
                    />
                    <span
                      className={`absolute -bottom-0.5 -left-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-[#14161D] ${
                        sent ? 'bg-emerald-500 text-[#0B0C10]' : 'bg-[#FF2D55] text-white'
                      }`}
                    >
                      {sent ? <Check className="h-3 w-3" /> : <Send className="h-2.5 w-2.5" />}
                    </span>
                  </div>
                  <span className="max-w-[56px] truncate text-[11px] font-medium text-slate-200">
                    {sent ? 'تم الإرسال' : c.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-2.5 pt-1">
          <button
            type="button"
            disabled={post.allowRepost === false}
            onClick={() => onToggleRepost(post.id)}
            className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
              post.isReposted
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-[#1B1E28] text-white hover:bg-white/10'
            }`}
          >
            <Repeat2 className="h-4 w-4" />
            <span>
              {post.allowRepost === false
                ? 'إعادة النشر غير متاحة لهذا المقطع'
                : post.isReposted
                  ? 'تمت إعادة النشر'
                  : 'إعادة النشر لمتابعيك'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FF2D55] text-sm font-semibold text-white hover:bg-[#e6264b] transition-colors"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'تم نسخ الرابط' : 'نسخ رابط المقطع'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
