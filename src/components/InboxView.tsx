import { useEffect, useState, type FormEvent } from 'react';
import {
  Ban,
  Bell,
  CheckCheck,
  Flag,
  Gift,
  Heart,
  MessageCircle,
  Play,
  Repeat2,
  Send,
  UserPlus,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  Creator,
  DirectMessageThread,
  NotificationItem,
  ReelPost,
  UserProfile,
} from '../types/social';
import { Avatar } from './Avatar';

interface InboxViewProps {
  notifications: NotificationItem[];
  threads: DirectMessageThread[];
  creators: Creator[];
  posts: ReelPost[];
  currentUser: UserProfile;
  initialThreadId?: string | null;
  blockedUserIds?: string[];
  mutedUserIds?: string[];
  dmPermission?: 'everyone' | 'followers' | 'none';
  onMarkAllRead: () => void;
  onSendDm: (threadId: string, text: string) => string | undefined;
  onOpenPost: (postId: string) => void;
  onOpenCreatorProfile: (creatorId: string) => void;
  onReportMessage?: (payload: {
    messageId: string;
    messageText: string;
    senderId: string;
    senderName: string;
  }) => void;
  onToggleMuteUser?: (userId: string, userName: string) => void;
  onBlockUser?: (userId: string, userName: string) => void;
  onActiveThreadChange?: (threadId: string) => void;
}

export function InboxView({
  notifications,
  threads,
  creators,
  posts,
  currentUser,
  initialThreadId,
  blockedUserIds = [],
  mutedUserIds = [],
  dmPermission = 'everyone',
  onMarkAllRead,
  onSendDm,
  onOpenPost,
  onOpenCreatorProfile,
  onReportMessage,
  onToggleMuteUser,
  onBlockUser,
  onActiveThreadChange,
}: InboxViewProps) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<'messages' | 'notifications'>('messages');
  const [notifFilter, setNotifFilter] = useState<'all' | NotificationItem['type']>('all');
  const [activeThreadId, setActiveThreadId] = useState<string>(
    initialThreadId ?? threads[0]?.id ?? ''
  );
  const [dmText, setDmText] = useState('');
  const [dmError, setDmError] = useState<string | null>(null);

  useEffect(() => {
    if (initialThreadId) {
      setTab('messages');
      setActiveThreadId(initialThreadId);
    }
  }, [initialThreadId]);

  useEffect(() => {
    if (activeThreadId && onActiveThreadChange) {
      onActiveThreadChange(activeThreadId);
    }
  }, [activeThreadId, onActiveThreadChange]);

  const creatorMap = new Map(creators.map((c) => [c.id, c]));
  const postMap = new Map(posts.map((p) => [p.id, p]));
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0];

  const filteredNotifs =
    notifFilter === 'all'
      ? notifications
      : notifications.filter((n) => n.type === notifFilter);

  const handleSendDm = (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    const err = onSendDm(activeThread.id, dmText);
    if (err) {
      setDmError(err);
      return;
    }
    setDmText('');
    setDmError(null);
  };

  const renderNotifIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'like':
        return <Heart className="h-4 w-4 fill-[#FF2D55] text-[#FF2D55]" />;
      case 'comment':
        return <MessageCircle className="h-4 w-4 text-sky-400" />;
      case 'follow':
        return <UserPlus className="h-4 w-4 text-emerald-400" />;
      case 'repost':
        return <Repeat2 className="h-4 w-4 text-amber-400" />;
      case 'gift':
        return <Gift className="h-4 w-4 text-emerald-400" />;
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 pb-24 lg:px-8 lg:pb-10 space-y-6">
      {dmPermission !== 'everyone' && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-200"
        >
          {dmPermission === 'none'
            ? t('inboxDmDisabled')
            : t('inboxDmFollowersOnly')}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t('inboxTitle')}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {t('inboxSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#14161D] p-1 border border-white/10" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'messages'}
            onClick={() => setTab('messages')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'messages'
                ? 'bg-[#FF2D55] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t('inboxTabMessages')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'notifications'}
            onClick={() => setTab('notifications')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              tab === 'notifications'
                ? 'bg-[#FF2D55] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>{t('inboxTabNotifications')}</span>
            {unreadNotifs > 0 && (
              <span className="tabular-nums font-bold">({unreadNotifs})</span>
            )}
          </button>
        </div>
      </div>

      {tab === 'messages' ? (
        <div className="grid gap-4 md:grid-cols-[280px_1fr]">
          {/* Threads List */}
          <div className="rounded-2xl border border-white/10 bg-[#14161D] divide-y divide-white/10 overflow-hidden">
            {threads.map((thread) => {
              const creator = creatorMap.get(thread.participantCreatorId);
              if (!creator) return null;
              const active = thread.id === activeThread?.id;
              const lastMsg = thread.messages[thread.messages.length - 1];
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setActiveThreadId(thread.id)}
                  className={`flex w-full items-center gap-3 p-3.5 text-right transition-colors ${
                    active ? 'bg-[#1D212E]' : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <Avatar
                    name={creator.name}
                    monogram={creator.avatarMonogram}
                    avatarUrl={creator.avatarUrl}
                    accent={creator.avatarAccent}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-white">
                        {creator.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {mutedUserIds.includes(creator.id) && (
                          <VolumeX className="h-3.5 w-3.5 text-amber-400" aria-label="حساب مكتوم" />
                        )}
                        {blockedUserIds.includes(creator.id) && (
                          <Ban className="h-3.5 w-3.5 text-rose-400" aria-label="حساب محظور" />
                        )}
                        {thread.unreadCount > 0 && !mutedUserIds.includes(creator.id) && (
                          <span className="text-[11px] font-bold text-[#FF2D55] tabular-nums">
                            {thread.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="truncate text-xs text-slate-400">
                      {blockedUserIds.includes(creator.id)
                        ? t('inboxBlockedSubtitle')
                        : lastMsg?.text ?? t('inboxStartChat')}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Chat Pane */}
          {activeThread && (
            <div className="flex h-[460px] flex-col rounded-2xl border border-white/10 bg-[#14161D] overflow-hidden">
              {(() => {
                const participant = creatorMap.get(activeThread.participantCreatorId);
                const isParticipantMuted = participant ? mutedUserIds.includes(participant.id) : false;
                const isParticipantBlocked = participant ? blockedUserIds.includes(participant.id) : false;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 bg-[#0E1015]">
                    {participant && (
                      <button
                        type="button"
                        onClick={() => onOpenCreatorProfile(participant.id)}
                        className="flex items-center gap-3 text-right group min-w-0"
                      >
                        <Avatar
                          name={participant.name}
                          monogram={participant.avatarMonogram}
                          avatarUrl={participant.avatarUrl}
                          accent={participant.avatarAccent}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-white group-hover:underline">
                              {participant.name}
                            </p>
                            {isParticipantMuted && (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                                مكتوم
                              </span>
                            )}
                            {isParticipantBlocked && (
                              <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                                محظور
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            <bdi dir="ltr">@{participant.handle}</bdi>
                          </p>
                        </div>
                      </button>
                    )}

                    {participant && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {onToggleMuteUser && (
                          <button
                            type="button"
                            onClick={() => onToggleMuteUser(participant.id, participant.name)}
                            aria-label={isParticipantMuted ? 'إلغاء كتم المحادثة' : 'كتم المحادثة'}
                            title={isParticipantMuted ? 'إلغاء الكتم' : 'كتم'}
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                              isParticipantMuted
                                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                                : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                            }`}
                          >
                            <VolumeX className="h-3.5 w-3.5" />
                            <span>{isParticipantMuted ? t('inboxMuted') : t('inboxMute')}</span>
                          </button>
                        )}
                        {onReportMessage && (
                          <button
                            type="button"
                            onClick={() => {
                              const latestIncoming = [...activeThread.messages]
                                .reverse()
                                .find((m) => m.senderId !== currentUser.id);
                              onReportMessage({
                                messageId: latestIncoming?.id ?? activeThread.id,
                                messageText: latestIncoming?.text ?? `محادثة مع ${participant.name}`,
                                senderId: participant.id,
                                senderName: participant.name,
                              });
                            }}
                            aria-label={t('inboxReport')}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 text-[11px] font-semibold text-slate-300 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 transition-colors"
                          >
                            <Flag className="h-3.5 w-3.5" />
                            <span>{t('inboxReport')}</span>
                          </button>
                        )}
                        {onBlockUser && !isParticipantBlocked && (
                          <button
                            type="button"
                            onClick={() => onBlockUser(participant.id, participant.name)}
                            aria-label={`${t('inboxBlock')} ${participant.name}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20 transition-colors"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            <span>{t('inboxBlock')}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {(() => {
                  const participant = creatorMap.get(activeThread.participantCreatorId);
                  if (participant && blockedUserIds.includes(participant.id)) {
                    return (
                      <div className="flex h-full flex-col items-center justify-center text-center gap-2 py-8">
                        <Ban className="h-8 w-8 text-rose-400" />
                        <p className="text-sm font-bold text-white">{t('inboxBlockedSubtitle')}</p>
                        <p className="text-xs text-slate-400 max-w-xs">
                          {t('inboxBlockedHint')}
                        </p>
                      </div>
                    );
                  }
                  return activeThread.messages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    const sharedPost = msg.sharedPostId ? postMap.get(msg.sharedPostId) : undefined;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed space-y-2 ${
                            isMine
                              ? 'bg-[#FF2D55] text-white'
                              : 'border border-white/10 bg-[#0B0C10] text-slate-100'
                          }`}
                        >
                          {msg.storyHeadline && (
                            <p className="text-[11px] text-white/80 border-b border-white/15 pb-1">
                              رد على القصة: {msg.storyHeadline}
                            </p>
                          )}
                          <p>{msg.text}</p>
                          {sharedPost && (
                            <button
                              type="button"
                              onClick={() => onOpenPost(sharedPost.id)}
                              className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2 text-xs text-white hover:bg-black/50"
                            >
                              <Play className="h-3.5 w-3.5 fill-white" />
                              <span className="truncate max-w-[180px]">{sharedPost.caption}</span>
                            </button>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                          <span>{msg.timeLabel}</span>
                          {!isMine && onReportMessage && participant && (
                            <button
                              type="button"
                              onClick={() =>
                                onReportMessage({
                                  messageId: msg.id,
                                  messageText: msg.text,
                                  senderId: participant.id,
                                  senderName: participant.name,
                                })
                              }
                              className="inline-flex items-center gap-0.5 text-slate-400 hover:text-rose-300"
                            >
                              <Flag className="h-2.5 w-2.5" />
                              <span>إبلاغ</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>

              <form
                onSubmit={handleSendDm}
                className="border-t border-white/10 bg-[#0B0C10] p-3 space-y-1.5"
              >
                {dmError && <p className="text-xs text-rose-400">{dmError}</p>}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={dmText}
                    onChange={(e) => {
                      setDmText(e.target.value);
                      if (dmError) setDmError(null);
                    }}
                    placeholder={t('inboxPlaceholder')}
                    aria-label={t('inboxPlaceholder')}
                    className="h-10 flex-1 rounded-xl border border-white/10 bg-[#14161D] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label={t('inboxSend')}
                    className="flex h-10 items-center gap-1.5 rounded-xl bg-[#FF2D55] px-4 text-xs font-semibold text-white hover:bg-[#e6264b]"
                  >
                    <Send className="h-4 w-4" />
                    <span>{t('inboxSend')}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {(
                [
                  { id: 'all', label: t('inboxFilterAll') },
                  { id: 'gift', label: t('inboxFilterGifts') },
                  { id: 'comment', label: t('inboxFilterComments') },
                  { id: 'follow', label: t('inboxFilterFollows') },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setNotifFilter(f.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    notifFilter === f.id
                      ? 'bg-white text-[#0B0C10]'
                      : 'border border-white/10 bg-[#14161D] text-slate-300 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {unreadNotifs > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#14161D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E222D]"
              >
                <CheckCheck className="h-4 w-4 text-emerald-400" />
                <span>{t('inboxMarkAllRead')}</span>
              </button>
            )}
          </div>

          <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#14161D] overflow-hidden">
            {filteredNotifs.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (item.targetPostId) onOpenPost(item.targetPostId);
                  }}
                  className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-right transition-colors hover:bg-white/[0.04] ${
                    item.isRead ? 'opacity-80' : 'bg-[#191D28]/60'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Avatar
                      name={item.actorName}
                      monogram={item.actorMonogram}
                      avatarUrl={item.actorAvatarUrl}
                      size="md"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">
                          {item.actorName}
                        </span>
                        <span className="text-xs text-slate-400">
                          <bdi dir="ltr">@{item.actorHandle}</bdi>
                        </span>
                        {!item.isRead && (
                          <span className="text-[11px] font-semibold text-[#FF2D55]">{t('inboxNew')}</span>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-300">{item.snippet}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-xs text-slate-400">{item.timeAgo}</span>
                    {renderNotifIcon(item.type)}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
