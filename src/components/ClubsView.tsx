import { useState, type FormEvent } from 'react';
import { BarChart3, CheckCircle2, Heart, MessageSquarePlus } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { ClubPost, Creator, UserProfile } from '../types/social';
import { Avatar } from './Avatar';

interface ClubsViewProps {
  clubPosts: ClubPost[];
  creators: Creator[];
  currentUser: UserProfile;
  onVotePoll: (postId: string, optionId: string) => void;
  onToggleLikeClub: (postId: string) => void;
  onCreateClubPost: (
    text: string,
    pollQuestion: string,
    pollOptions: string[]
  ) => string | undefined;
  onOpenCreatorProfile: (creatorId: string) => void;
}

export function ClubsView({
  clubPosts,
  creators,
  currentUser,
  onVotePoll,
  onToggleLikeClub,
  onCreateClubPost,
  onOpenCreatorProfile,
}: ClubsViewProps) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [includePoll, setIncludePoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [error, setError] = useState<string | null>(null);

  const creatorMap = new Map<string, Creator | UserProfile>([
    [currentUser.id, currentUser],
    ...creators.map((c) => [c.id, c] as const),
  ]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = onCreateClubPost(
      text,
      includePoll ? pollQuestion : '',
      includePoll ? [opt1, opt2] : []
    );
    if (err) {
      setError(err);
      return;
    }
    setText('');
    setPollQuestion('');
    setOpt1('');
    setOpt2('');
    setIncludePoll(false);
    setError(null);
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 pb-24 lg:px-8 lg:pb-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">{t('clubsTitle')}</h1>
        <p className="mt-1 text-sm text-slate-400">
          {t('clubsSubtitle')}
        </p>
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-white/10 bg-[#14161D] p-5 space-y-4"
      >
        {error && (
          <p role="alert" className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}
        <div className="flex items-start gap-3">
          <Avatar
            name={currentUser.name}
            monogram={currentUser.avatarMonogram}
            avatarUrl={currentUser.avatarUrl}
            accent={currentUser.avatarAccent}
            size="md"
          />
          <textarea
            rows={2}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t('clubsComposerPlaceholder')}
            aria-label={t('clubsComposerPlaceholder')}
            className="flex-1 rounded-xl border border-white/10 bg-[#0B0C10] p-3 text-sm text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
          />
        </div>

        {includePoll && (
          <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#0B0C10] p-4">
            <input
              type="text"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder={t('clubsPollQuestion')}
              aria-label={t('clubsPollQuestion')}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#14161D] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={opt1}
                onChange={(e) => setOpt1(e.target.value)}
                placeholder={t('clubsPollOpt1')}
                aria-label={t('clubsPollOpt1')}
                className="h-10 rounded-xl border border-white/10 bg-[#14161D] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
              />
              <input
                type="text"
                value={opt2}
                onChange={(e) => setOpt2(e.target.value)}
                placeholder={t('clubsPollOpt2')}
                aria-label={t('clubsPollOpt2')}
                className="h-10 rounded-xl border border-white/10 bg-[#14161D] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setIncludePoll((p) => !p)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              includePoll
                ? 'border-[#FF2D55] bg-[#FF2D55]/15 text-white'
                : 'border-white/10 bg-[#0B0C10] text-slate-300 hover:text-white'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>{includePoll ? t('clubsRemovePoll') : t('clubsAddPoll')}</span>
          </button>

          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl bg-[#FF2D55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#e6264b]"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>{t('clubsPublish')}</span>
          </button>
        </div>
      </form>

      {/* Club Feed */}
      <div className="space-y-4">
        {clubPosts.map((cp) => {
          const author = creatorMap.get(cp.creatorId) ?? currentUser;
          const totalVotes =
            cp.poll?.options.reduce((sum, o) => sum + o.votes, 0) ?? 0;

          return (
            <article
              key={cp.id}
              className="rounded-3xl border border-white/10 bg-[#14161D] p-5 space-y-4"
            >
              <button
                type="button"
                onClick={() => {
                  if (author.id !== currentUser.id) onOpenCreatorProfile(author.id);
                }}
                className="flex items-center gap-3 text-right group"
              >
                <Avatar
                  name={author.name}
                  monogram={author.avatarMonogram}
                  avatarUrl={author.avatarUrl}
                  accent={author.avatarAccent}
                  size="md"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white group-hover:underline">
                      {author.name}
                    </span>
                    {author.isVerified && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    <bdi dir="ltr">@{author.handle}</bdi> · {cp.createdAtLabel}
                  </p>
                </div>
              </button>

              <p className="text-sm leading-relaxed text-slate-100">{cp.text}</p>

              {cp.poll && (
                <div className="rounded-2xl border border-white/10 bg-[#0B0C10] p-4 space-y-2.5">
                  <p className="text-xs font-bold text-white">{cp.poll.question}</p>
                  <div className="space-y-2">
                    {cp.poll.options.map((opt) => {
                      const pct =
                        totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                      const chosen = cp.poll?.votedOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onVotePoll(cp.id, opt.id)}
                          className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-right text-xs transition-colors ${
                            chosen
                              ? 'border-[#FF2D55] text-white'
                              : 'border-white/10 text-slate-200 hover:border-white/25'
                          }`}
                        >
                          <span
                            style={{ width: `${pct}%` }}
                            className={`pointer-events-none absolute inset-y-0 right-0 transition-all duration-300 ${
                              chosen ? 'bg-[#FF2D55]/25' : 'bg-white/[0.06]'
                            }`}
                          />
                          <span className="relative z-10 flex items-center justify-between gap-2">
                            <span className="font-semibold">{opt.label}</span>
                            <span className="tabular-nums text-slate-300">{pct}%</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    {t('clubsTotalVotes')}: {totalVotes}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onToggleLikeClub(cp.id)}
                  className={`flex items-center gap-1.5 text-xs font-semibold ${
                    cp.isLiked ? 'text-[#FF2D55]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${cp.isLiked ? 'fill-[#FF2D55]' : ''}`} />
                  <span className="tabular-nums">{cp.likesCount}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
