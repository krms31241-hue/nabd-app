import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Room, Track } from 'livekit-client';
import { connectLiveRoom } from '../lib/livekitClient';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Coins,
  Crown,
  Eye,
  Flag,
  Gamepad2,
  Gift,
  Headphones,
  Heart,
  HeartHandshake,
  LayoutGrid,
  Maximize2,
  MessageCircle,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  Swords,
  Trophy,
  Users,
  VideoOff,
  X,
} from 'lucide-react';
import { AR_LENSES, GIFT_CATALOG, GIFT_TIERS } from '../data/seedData';
import { INITIATIVE_CONTENT } from '../i18n/initiativeContent';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  ArLensId,
  Creator,
  GiftAnimationLevel,
  GiftItem,
  GiftTierId,
  LiveMode,
  LiveRoom,
  UserProfile,
} from '../types/social';
import {
  calculateGiftSplit,
  computeTopSupporters,
  formatCompactCount,
  summarizePkBattle,
  type CreateLiveRoomInput,
} from '../utils/socialEngine';
import { Avatar } from './Avatar';
import { CreatorAgreementInlineLine } from './CreatorAgreementModal';
import { GiftArtwork } from './GiftArtwork';
import { KineticCanvas } from './KineticCanvas';
import { LiveGiftStageOverlay, type ActiveStageGift } from './LiveGiftStageOverlay';
import { AudioLiveStage, GamingLiveStage } from './LiveStagePanel';
import { FreeLaunchBanner } from './PalestineInitiativeCard';
import { ArLensIcon, SnapLensOverlay } from './SnapLensOverlay';

interface LiveViewProps {
  rooms: LiveRoom[];
  creators: Creator[];
  currentUser: UserProfile;
  viewerCoins: number;
  onSendLiveGift: (
    roomId: string,
    side: 'host' | 'opponent',
    gift: GiftItem,
    recipientName: string
  ) => string | undefined;
  onSendChat: (roomId: string, text: string) => string | undefined;
  onStartOwnLive: (input: CreateLiveRoomInput) => string;
  onToggleJoinAudioSeat: (roomId: string, seatId: string) => void;
  onToggleAudioSeatMute: (roomId: string, seatId: string) => void;
  onOpenCreatorProfile: (creatorId: string) => void;
  onOpenStudio: () => void;
  initialLaunchMode?: LiveMode | null;
  onClearLaunchMode?: () => void;
  onReportLive?: (room: LiveRoom, hostName: string) => void;
  livePaused?: boolean;
  maintenanceNotice?: string;
  freeLaunchMode?: boolean;
  onOpenInitiative?: () => void;
  onOpenAgreement?: () => void;
  onActiveRoomChange?: (roomId: string) => void;
}

interface FloatingHeart {
  id: number;
  leftPct: number;
}

type StageDrawer = 'none' | 'gifts' | 'lenses' | 'rooms';

const ANIMATION_DURATION_MS: Record<GiftAnimationLevel, number> = {
  combo: 2600,
  spotlight: 3000,
  showcase: 3400,
  epic_takeover: 4200,
  legendary_finale: 4800,
};

const LIVE_MODE_TABS: Array<{ id: 'all' | LiveMode; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'camera', label: 'لايف كاميرا' },
  { id: 'audio', label: 'لايف صوتي' },
  { id: 'gaming', label: 'لايف ألعاب' },
];

const LIVE_MODE_META: Record<
  LiveMode,
  { label: string; hint: string; icon: typeof Camera; activeClass: string }
> = {
  camera: {
    label: 'لايف كاميرا',
    hint: 'بث فردي أو تحدي PK بالكاميرا',
    icon: Camera,
    activeClass: 'border-[#FF2D55] bg-[#FF2D55]/15 text-white',
  },
  audio: {
    label: 'لايف صوتي',
    hint: '6 مقاعد صوتية تفاعلية وبودكاست',
    icon: Headphones,
    activeClass: 'border-amber-400 bg-amber-500/15 text-white',
  },
  gaming: {
    label: 'لايف ألعاب',
    hint: 'بث شاشة كاملة ومشاركة الشاشة',
    icon: Gamepad2,
    activeClass: 'border-sky-400 bg-sky-500/15 text-white',
  },
};

export function LiveView({
  rooms,
  creators,
  currentUser,
  viewerCoins,
  onSendLiveGift,
  onSendChat,
  onStartOwnLive,
  onToggleJoinAudioSeat,
  onToggleAudioSeatMute,
  onOpenCreatorProfile,
  onOpenStudio,
  initialLaunchMode,
  onClearLaunchMode,
  onReportLive,
  livePaused = false,
  maintenanceNotice = '',
  freeLaunchMode = false,
  onOpenInitiative,
  onOpenAgreement,
  onActiveRoomChange,
}: LiveViewProps) {
  const { locale } = useLanguage();
  const initCopy = INITIATIVE_CONTENT[locale];
  const [modeFilter, setModeFilter] = useState<'all' | LiveMode>('all');
  const [activeRoomId, setActiveRoomId] = useState<string>(rooms[0]?.id ?? '');
  const [selectedTierId, setSelectedTierId] = useState<GiftTierId>('starter');
  const [giftSide, setGiftSide] = useState<'host' | 'opponent'>('host');
  const [chatText, setChatText] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [pkSeconds, setPkSeconds] = useState<number>(rooms[0]?.pkSecondsRemaining ?? 165);
  const [isHostingSelf, setIsHostingSelf] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<StageDrawer>('none');
  const [showChatRail, setShowChatRail] = useState(true);
  const [launchMode, setLaunchMode] = useState<LiveMode>('camera');
  const [newLiveTitle, setNewLiveTitle] = useState('');
  const [enablePkOpponentId, setEnablePkOpponentId] = useState('');
  const [newGameTitle, setNewGameTitle] = useState('سباق النيون الليلي');
  const [newResolution, setNewResolution] = useState('1080p · 60fps');
  const [newAudioTopic, setNewAudioTopic] = useState('');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [liveArLens, setLiveArLens] = useState<ArLensId>('none');
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);
  const [activeStageGift, setActiveStageGift] = useState<ActiveStageGift | null>(null);
  const [tapHeartsCount, setTapHeartsCount] = useState(1240);
  const selfVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const stageTimeoutRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const creatorMap = new Map<string, Creator | UserProfile>([
    [currentUser.id, currentUser],
    ...creators.map((c) => [c.id, c] as const),
  ]);

  const filteredRooms = rooms.filter((r) =>
    modeFilter === 'all' ? true : (r.mode ?? 'camera') === modeFilter
  );

  const activeRoomIndex = Math.max(
    0,
    filteredRooms.findIndex((r) => r.id === activeRoomId)
  );
  const activeRoom = filteredRooms[activeRoomIndex] ?? rooms[0];

  useEffect(() => {
    if (initialLaunchMode) {
      setLaunchMode(initialLaunchMode);
      setIsHostingSelf(true);
      onClearLaunchMode?.();
    }
  }, [initialLaunchMode, onClearLaunchMode]);

  useEffect(() => {
    if (filteredRooms.length > 0 && !filteredRooms.some((r) => r.id === activeRoomId)) {
      setActiveRoomId(filteredRooms[0].id);
      setGiftSide('host');
    }
  }, [filteredRooms, activeRoomId]);

  useEffect(() => {
    if (activeRoom?.id) {
      onActiveRoomChange?.(activeRoom.id);
    }
  }, [activeRoom?.id, onActiveRoomChange]);

  useEffect(() => {
    if (!activeRoom || !activeRoom.isPkBattle) return;
    setPkSeconds(activeRoom.pkSecondsRemaining);
    const timer = window.setInterval(() => {
      setPkSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeRoom?.id, activeRoom?.isPkBattle, activeRoom?.pkSecondsRemaining]);

  useEffect(() => {
    if (selfVideoRef.current && cameraStream) {
      selfVideoRef.current.srcObject = cameraStream;
    }
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraStream]);

  useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream;
    }
    return () => {
      if (screenStream) {
        screenStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [screenStream]);

  useEffect(() => {
    if (activeRoom?.mode !== 'camera' && activeDrawer === 'lenses') {
      setActiveDrawer('none');
    }
  }, [activeRoom?.mode, activeDrawer]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeRoom?.chatMessages.length]);

  const liveRoomRef = useRef<Room | null>(null);
  const remoteVideoContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeRoom?.id || !currentUser?.id) return;

    let cancelled = false;
    const isHost = Boolean(isHostingSelf) || activeRoom.hostId === currentUser.id;
    const mode: 'camera' | 'gaming' | 'audio' =
      activeRoom.mode === 'audio' || activeRoom.mode === 'gaming' ? activeRoom.mode : 'camera';

    (async () => {
      try {
        const room = await connectLiveRoom({
          roomName: activeRoom.id,
          identity: currentUser.id,
          role: isHost ? 'host' : 'viewer',
          mode,
          callbacks: {
            onRemoteVideoTrack: (track) => {
              if (!remoteVideoContainerRef.current) return;
              remoteVideoContainerRef.current.innerHTML = '';
              const el = track.attach();
              el.className = 'h-full w-full object-cover';
              remoteVideoContainerRef.current.appendChild(el);
            },
            onRemoteTrackUnsubscribed: () => {
              if (remoteVideoContainerRef.current) {
                remoteVideoContainerRef.current.innerHTML = '';
              }
            },
          },
        });

        if (cancelled) {
          await room.disconnect();
          return;
        }

        const localCam = room.localParticipant.getTrackPublication(Track.Source.Camera)?.videoTrack;
        if (isHost && localCam && remoteVideoContainerRef.current) {
          remoteVideoContainerRef.current.innerHTML = '';
          const el = localCam.attach();
          el.className = 'h-full w-full object-cover';
          remoteVideoContainerRef.current.appendChild(el);
        }

        liveRoomRef.current = room;
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'تعذر الاتصال بمحرك البث الحي';
        setFeedback({ type: 'err', msg });
      }
    })();

    return () => {
      cancelled = true;
      const currentRoom = liveRoomRef.current;
      liveRoomRef.current = null;
      if (currentRoom) {
        void currentRoom.disconnect();
      }
    };
  }, [activeRoom?.id, activeRoom?.hostId, activeRoom?.mode, currentUser?.id, isHostingSelf, setFeedback]);

  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const handleToggleMic = async () => {
    const nextMuted = !isMicMuted;
    setIsMicMuted(nextMuted);
    cameraStream?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    const room = liveRoomRef.current;
    if (room) {
      await room.localParticipant.setMicrophoneEnabled(!nextMuted).catch(() => {});
    }
    setFeedback({ type: 'ok', msg: nextMuted ? 'تم كتم المايك' : 'تم تشغيل المايك' });
  };

  const handleToggleCamera = async () => {
    const nextOff = !isCamOff;
    setIsCamOff(nextOff);
    cameraStream?.getVideoTracks().forEach((t) => {
      t.enabled = !nextOff;
    });
    const room = liveRoomRef.current;
    if (room) {
      await room.localParticipant.setCameraEnabled(!nextOff).catch(() => {});
    }
    setFeedback({ type: 'ok', msg: nextOff ? 'تم إيقاف الكاميرا' : 'تم تشغيل الكاميرا' });
  };

  const handleFlipCamera = async () => {
    const nextFacing: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    setIsCamOff(false);
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextFacing } },
        audio: !isMicMuted,
      });
      cameraStream?.getTracks().forEach((t) => t.stop());
      setCameraStream(nextStream);
      const room = liveRoomRef.current;
      if (room) {
        await room.localParticipant.setCameraEnabled(false).catch(() => {});
        await room.localParticipant.setCameraEnabled(true).catch(() => {});
      }
      setFeedback({
        type: 'ok',
        msg: nextFacing === 'environment' ? 'تم القلب للكاميرا الخلفية' : 'تم القلب للكاميرا الأمامية',
      });
    } catch {
      setFeedback({ type: 'err', msg: 'تعذر قلب الكاميرا على هذا الجهاز' });
    }
  };

  const handleExitLive = async () => {
    cameraStream?.getTracks().forEach((t) => t.stop());
    screenStream?.getTracks().forEach((t) => t.stop());
    setCameraStream(null);
    setScreenStream(null);
    setIsHostingSelf(false);
    const room = liveRoomRef.current;
    liveRoomRef.current = null;
    if (remoteVideoContainerRef.current) {
      remoteVideoContainerRef.current.innerHTML = '';
    }
    if (room) {
      await room.disconnect().catch(() => {});
    }
    setActiveDrawer('none');
  };

  if (!activeRoom) return null;

  const activeMode: LiveMode = activeRoom.mode ?? 'camera';
  const host = creatorMap.get(activeRoom.hostId) ?? currentUser;
  const opponent = activeRoom.opponentId ? creatorMap.get(activeRoom.opponentId) : undefined;
  const totalPk = Math.max(1, activeRoom.hostScore + activeRoom.opponentScore);
  const hostPct = Math.round((activeRoom.hostScore / totalPk) * 100);
  const oppPct = 100 - hostPct;
  const topSupporters = computeTopSupporters(activeRoom, 3);
  const pkSummary =
    activeRoom.isPkBattle && opponent && pkSeconds === 0
      ? summarizePkBattle(activeRoom, host.name, opponent.name)
      : null;

  const mm = String(Math.floor(pkSeconds / 60)).padStart(2, '0');
  const ss = String(pkSeconds % 60).padStart(2, '0');

  const handleRestartPk = () => {
    setPkSeconds(Math.max(60, activeRoom.pkSecondsRemaining || 165));
  };

  const canSwitchPrev = filteredRooms.length > 1;
  const switchRoomRelative = (delta: number) => {
    if (filteredRooms.length <= 1) return;
    const nextIdx = (activeRoomIndex + delta + filteredRooms.length) % filteredRooms.length;
    setActiveRoomId(filteredRooms[nextIdx].id);
    setGiftSide('host');
    setFeedback(null);
  };

  const triggerHeartBurst = () => {
    setTapHeartsCount((c) => c + 1);
    const id = Date.now() + Math.random();
    const leftPct = 8 + Math.floor(Math.random() * 24);
    setFloatingHearts((prev) => [...prev.slice(-12), { id, leftPct }]);
    window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
    }, 1500);
  };

  const playStageGiftEffect = (gift: GiftItem, recipient: string, isPreview = false) => {
    const split = calculateGiftSplit(gift.coins);
    const level: GiftAnimationLevel = gift.animationLevel ?? 'combo';
    const bannerId = Date.now() + Math.random();
    if (stageTimeoutRef.current) {
      window.clearTimeout(stageTimeoutRef.current);
    }
    setActiveStageGift({
      id: bannerId,
      gift,
      senderName: currentUser.name,
      recipientName: recipient,
      creatorShare: split.creatorShare,
      isPreview,
      isFreeSupport: freeLaunchMode,
    });
    stageTimeoutRef.current = window.setTimeout(() => {
      setActiveStageGift((curr) => (curr?.id === bannerId ? null : curr));
    }, ANIMATION_DURATION_MS[level]);
  };

  const handleGiftClick = (gift: GiftItem) => {
    const recipient =
      giftSide === 'opponent' && opponent ? opponent.name : host.name;
    const err = onSendLiveGift(activeRoom.id, giftSide, gift, recipient);
    if (err) {
      setFeedback({ type: 'err', msg: err });
      return;
    }
    const split = calculateGiftSplit(gift.coins);
    triggerHeartBurst();
    playStageGiftEffect(gift, recipient, false);
    setActiveDrawer('none');
    setFeedback({
      type: 'ok',
      msg: freeLaunchMode
        ? `أرسلت ${gift.name} (${gift.coins.toLocaleString('en-US')} ${initCopy.freeLaunchPointsUnit}) مجاناً إلى ${recipient} دون أي رسوم.`
        : `أرسلت ${gift.name} إلى ${recipient} — وصل ${split.creatorShare.toLocaleString('en-US')} عملة (70% صافي بعد الرسوم) للمذيع.`,
    });
  };

  const handlePreviewGift = (gift: GiftItem) => {
    const recipient =
      giftSide === 'opponent' && opponent ? opponent.name : host.name;
    playStageGiftEffect(gift, recipient, true);
    setActiveDrawer('none');
    setFeedback({
      type: 'ok',
      msg: `معاينة تفاعل «${gift.name}» (${gift.tierLabel ?? ''}) — بدون خصم من رصيدك.`,
    });
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = onSendChat(activeRoom.id, chatText);
    if (err) {
      setFeedback({ type: 'err', msg: err });
      return;
    }
    setChatText('');
  };

  const handleStartScreenShare = async () => {
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        setFeedback({
          type: 'err',
          msg: 'متصفحك الحالي لا يدعم مشاركة الشاشة مباشرة — يتم عرض خلفية اللعبة التفاعلية.',
        });
        return;
      }
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setScreenStream(null);
      });
      setScreenStream(stream);
      setFeedback({
        type: 'ok',
        msg: 'تم تفعيل مشاركة شاشة اللعبة مباشرة داخل الغرفة.',
      });
    } catch {
      setFeedback({
        type: 'err',
        msg: 'تم إلغاء مشاركة الشاشة أو لم يتم منح الإذن.',
      });
    }
  };

  const handleStopScreenShare = () => {
    screenStream?.getTracks().forEach((t) => t.stop());
    setScreenStream(null);
  };

  const handleGoLive = async (e: FormEvent) => {
    e.preventDefault();
    const createdId = onStartOwnLive({
      mode: launchMode,
      title: newLiveTitle,
      pkOpponentId: launchMode !== 'audio' ? enablePkOpponentId || undefined : undefined,
      gameTitle: launchMode === 'gaming' ? newGameTitle : undefined,
      resolutionLabel: launchMode === 'gaming' ? newResolution : undefined,
      audioTopic: launchMode === 'audio' ? newAudioTopic : undefined,
    });
    setModeFilter('all');
    setActiveRoomId(createdId);
    setIsHostingSelf(false);
    setActiveDrawer('none');
    setNewLiveTitle('');
    setEnablePkOpponentId('');
    setNewAudioTopic('');
    setFeedback({
      type: 'ok',
      msg: `تم تشغيل ${LIVE_MODE_META[launchMode].label} بنجاح.`,
    });

    if (launchMode === 'camera') {
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          setCameraStream(stream);
        }
      } catch {
        // Fallback gracefully to kinetic canvas stage
      }
    } else if (launchMode === 'gaming') {
      try {
        if (navigator.mediaDevices?.getDisplayMedia) {
          const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
          stream.getVideoTracks()[0]?.addEventListener('ended', () => setScreenStream(null));
          setScreenStream(stream);
        }
      } catch {
        // Fallback gracefully to gaming cockpit backdrop
      }
    }
  };

  const opponentVisualUrl = activeRoom.opponentMediaUrl ?? opponent?.avatarUrl;
  const ActiveModeIcon = LIVE_MODE_META[activeMode].icon;
  const recentMobileMessages = activeRoom.chatMessages.slice(-4);

  return (
    <div className="relative flex h-[calc(100dvh-3.5rem)] lg:h-dvh w-full overflow-hidden bg-black">
      {/* FULL-VIEWPORT TIKTOK LIVE STAGE */}
      <div className="relative flex-1 min-w-0 h-full overflow-hidden bg-black">
        {/* Live Broadcast Media Canvas (100% Full Height) */}
        <div className="relative h-full w-full">
          {activeMode === 'audio' ? (
            <AudioLiveStage
              room={activeRoom}
              host={host}
              currentUserId={currentUser.id}
              onToggleJoinSeat={(seatId) => onToggleJoinAudioSeat(activeRoom.id, seatId)}
              onToggleSeatMute={(seatId) => onToggleAudioSeatMute(activeRoom.id, seatId)}
              onOpenCreatorProfile={onOpenCreatorProfile}
            />
          ) : activeMode === 'gaming' ? (
            <GamingLiveStage
              room={activeRoom}
              host={host}
              currentUserId={currentUser.id}
              screenStream={screenStream}
              screenVideoRef={screenVideoRef}
              onStartScreenShare={() => void handleStartScreenShare()}
              onStopScreenShare={handleStopScreenShare}
              onOpenCreatorProfile={onOpenCreatorProfile}
            />
          ) : activeRoom.isPkBattle && opponent ? (
            <div className="grid h-full w-full grid-cols-2 gap-0.5 bg-black">
              {/* Host Vertical Split */}
              <div className="relative h-full w-full overflow-hidden bg-[#101218]">
                {activeRoom.hostId === currentUser.id && cameraStream ? (
                  <video
                    ref={selfVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                ) : activeRoom.mediaUrl ? (
                  <img
                    src={activeRoom.mediaUrl}
                    alt={host.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover animate-ken-burns"
                  />
                ) : (
                  <KineticCanvas theme={activeRoom.kineticTheme} isPlaying />
                )}
                <SnapLensOverlay lens={liveArLens} scale={1} offsetY={-4} />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/50" />
                <button
                  type="button"
                  onClick={() => {
                    if (host.id !== currentUser.id) onOpenCreatorProfile(host.id);
                  }}
                  className={`absolute ${
                    livePaused ? 'top-[158px]' : 'top-[104px]'
                  } right-3 z-10 flex items-center gap-2 rounded-full border border-white/12 bg-black/45 py-1 pl-3 pr-1 backdrop-blur-md hover:bg-black/65 transition-all`}
                >
                  <Avatar
                    name={host.name}
                    monogram={host.avatarMonogram}
                    avatarUrl={host.avatarUrl}
                    accent={host.avatarAccent}
                    size="sm"
                  />
                  <span className="text-[11px] sm:text-xs font-semibold text-white truncate max-w-[100px] sm:max-w-[130px]">
                    {host.name}
                  </span>
                </button>
              </div>

              {/* Opponent Vertical Split */}
              <div className="relative h-full w-full overflow-hidden bg-[#101218]">
                {opponentVisualUrl ? (
                  <img
                    src={opponentVisualUrl}
                    alt={opponent.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover animate-ken-burns"
                  />
                ) : (
                  <KineticCanvas theme="aurora" isPlaying />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/50" />
                <button
                  type="button"
                  onClick={() => onOpenCreatorProfile(opponent.id)}
                  className={`absolute ${
                    livePaused ? 'top-[158px]' : 'top-[104px]'
                  } left-3 z-10 flex items-center gap-2 rounded-full border border-white/12 bg-black/45 py-1 pl-3 pr-1 backdrop-blur-md hover:bg-black/65 transition-all`}
                >
                  <Avatar
                    name={opponent.name}
                    monogram={opponent.avatarMonogram}
                    avatarUrl={opponent.avatarUrl}
                    accent={opponent.avatarAccent}
                    size="sm"
                  />
                  <span className="text-[11px] sm:text-xs font-semibold text-white truncate max-w-[100px] sm:max-w-[130px]">
                    {opponent.name}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="relative h-full w-full overflow-hidden bg-black">
              {activeRoom.hostId === currentUser.id && cameraStream ? (
                <>
                  <video
                    ref={selfVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      cameraStream.getTracks().forEach((t) => t.stop());
                      setCameraStream(null);
                    }}
                    className="absolute top-20 left-4 z-20 flex items-center gap-1.5 rounded-xl bg-black/65 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-black/85"
                  >
                    <VideoOff className="h-3.5 w-3.5" />
                    <span>إيقاف الكاميرا</span>
                  </button>
                </>
              ) : activeRoom.mediaUrl ? (
                <img
                  src={activeRoom.mediaUrl}
                  alt={activeRoom.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover animate-ken-burns"
                />
              ) : (
                <KineticCanvas theme={activeRoom.kineticTheme} isPlaying />
              )}
              <SnapLensOverlay lens={liveArLens} scale={1.08} offsetY={-4} />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/55" />
            </div>
          )}
        </div>

        {/* TOP FLOATING TIKTOK HUD — Two Calm Aligned Clusters */}
        <header className="absolute top-0 inset-x-0 z-20 bg-gradient-to-b from-black/75 via-black/35 to-transparent px-3 pt-3 pb-7 sm:px-4 space-y-2.5 pointer-events-none">
          <div className="flex items-center justify-between gap-3 pointer-events-auto">
            {/* Host Identity (clean unboxed metadata) */}
            <button
              type="button"
              onClick={() => {
                if (host.id !== currentUser.id) onOpenCreatorProfile(host.id);
              }}
              className="flex items-center gap-2 rounded-full border border-white/12 bg-black/45 py-1 pl-3.5 pr-1 backdrop-blur-md hover:bg-black/65 transition-colors min-w-0"
            >
              <Avatar
                name={host.name}
                monogram={host.avatarMonogram}
                avatarUrl={host.avatarUrl}
                accent={host.avatarAccent}
                size="sm"
              />
              <div className="min-w-0 text-right leading-tight">
                <p className="truncate text-xs font-bold text-white max-w-[130px] sm:max-w-[190px]">
                  {host.name}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-300 truncate">
                  <span className="font-bold text-[#FF2D55]">مباشر</span>
                  <span aria-hidden="true" className="text-white/35">·</span>
                  <span className="tabular-nums">{formatCompactCount(activeRoom.viewerCount)}</span>
                  <span className="hidden sm:inline text-white/35" aria-hidden="true">·</span>
                  <span className="hidden sm:inline">{LIVE_MODE_META[activeMode].label}</span>
                </p>
              </div>
            </button>

            {/* Unified Action Group */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center rounded-full border border-white/12 bg-black/45 p-0.5 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setActiveDrawer((d) => (d === 'rooms' ? 'none' : 'rooms'))}
                  aria-label="تبديل غرف البث المباشر"
                  className={`flex h-8 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeDrawer === 'rooms'
                      ? 'bg-white text-[#0B0C10]'
                      : 'text-slate-100 hover:bg-white/10'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline">الغرف ({rooms.length})</span>
                </button>
                <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-white/15" />
                <button
                  type="button"
                  onClick={onOpenStudio}
                  aria-label="استوديو المبدعين"
                  className="hidden sm:flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-slate-100 hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  <Clapperboard className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="hidden md:inline">استوديو</span>
                </button>
              </div>

              <button
                type="button"
                disabled={livePaused}
                onClick={() => setIsHostingSelf(true)}
                className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors whitespace-nowrap ${
                  livePaused
                    ? 'cursor-not-allowed bg-amber-500/25 text-amber-200 border border-amber-400/35'
                    : 'bg-[#FF2D55] text-white hover:bg-[#e6264b]'
                }`}
              >
                <Camera className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{livePaused ? 'البث متوقف مؤقتاً' : 'ابدأ بثاً'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowChatRail((v) => !v)}
                aria-label={showChatRail ? 'توسيع شاشة البث' : 'إظهار الدردشة الجانبية'}
                title={showChatRail ? 'توسيع شاشة البث' : 'إظهار الدردشة'}
                className="hidden lg:flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-black/45 text-slate-100 backdrop-blur-md hover:bg-white/15 transition-colors"
              >
                {showChatRail ? (
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          {/* Floating PK Progress Bar */}
          {activeRoom.isPkBattle && opponent && (
            <div className="mx-auto max-w-2xl space-y-1 pointer-events-auto">
              <div className="flex items-center justify-between text-[11px] font-semibold drop-shadow">
                <span className="text-white tabular-nums">
                  {host.name.split(' ')[0]} · {activeRoom.hostScore.toLocaleString('en-US')}
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    dir="ltr"
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums backdrop-blur-sm"
                  >
                    <Swords className="h-3 w-3 text-[#FF2D55]" strokeWidth={1.75} />
                    {mm}:{ss}
                  </span>
                  {pkSeconds > 0 && (
                    <button
                      type="button"
                      onClick={() => setPkSeconds(0)}
                      aria-label="إنهاء جولة PK وعرض النتيجة"
                      className="rounded-full border border-white/15 bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-white/15 hover:text-white backdrop-blur-sm transition-colors"
                    >
                      ملخص الجولة
                    </button>
                  )}
                </div>
                <span className="text-white tabular-nums">
                  {activeRoom.opponentScore.toLocaleString('en-US')} · {opponent.name.split(' ')[0]}
                </span>
              </div>
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-black/55 ring-1 ring-white/15 backdrop-blur-sm">
                <div
                  style={{ width: `${hostPct}%` }}
                  className="bg-[#FF2D55] transition-all duration-300"
                />
                <div
                  style={{ width: `${oppPct}%` }}
                  className="bg-sky-400 transition-all duration-300"
                />
              </div>
            </div>
          )}

          {/* Compact Top 3 Supporters Strip (visible on mobile or cinema mode when chat rail is hidden) */}
          {topSupporters.length > 0 && (
            <div
              aria-label="أعلى 3 داعمين في الغرفة"
              className={`pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-0.5 ${
                showChatRail ? 'lg:hidden' : 'flex'
              }`}
            >
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/35 bg-black/60 px-2 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur-sm">
                <Crown className="h-3 w-3" />
                <span>أعلى الداعمين</span>
              </span>
              {topSupporters.map((sup, idx) => (
                <span
                  key={sup.userId}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm"
                >
                  <span
                    className={`font-bold tabular-nums ${
                      idx === 0
                        ? 'text-amber-300'
                        : idx === 1
                        ? 'text-slate-200'
                        : 'text-orange-300'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <span className="max-w-[90px] truncate">{sup.name}</span>
                  <span className="text-emerald-300 tabular-nums">
                    {formatCompactCount(sup.totalCoins)}
                  </span>
                </span>
              ))}
            </div>
          )}

          {livePaused && (
            <div
              role="status"
              className="pointer-events-auto mx-auto max-w-2xl rounded-2xl border border-amber-500/40 bg-amber-950/85 px-4 py-2 text-center text-xs font-semibold text-amber-100 backdrop-blur-md"
            >
              {maintenanceNotice.trim() ||
                'إنشاء غرف البث المباشر الجديدة متوقف مؤقتاً للصيانة. يمكنك متابعة الغرف الجارية حالياً.'}
            </div>
          )}
        </header>

        {/* PK Battle Summary Card (Shown automatically when countdown hits 00:00) */}
        {pkSummary && opponent && (
          <div
            role="dialog"
            aria-label="ملخص نتيجة تحدي PK"
            className="absolute inset-x-4 top-1/2 z-40 mx-auto max-w-md -translate-y-1/2 rounded-3xl border border-amber-400/40 bg-[#0E1015]/95 p-5 text-center shadow-[0_24px_60px_rgba(0,0,0,0.92)] backdrop-blur-xl space-y-4"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Trophy className="h-6 w-6" />
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-bold text-amber-300">
                انتهى تحدي PK
              </p>
              <h3 className="text-lg font-extrabold text-white">
                {pkSummary.winner === 'tie'
                  ? 'تعادل رائع بين المتنافسَين!'
                  : `الفائز: ${pkSummary.winnerName}`}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div
                className={`rounded-2xl border p-3 ${
                  pkSummary.winner === 'host'
                    ? 'border-amber-400/50 bg-amber-500/10'
                    : 'border-white/10 bg-[#0B0C10]'
                }`}
              >
                <p className="truncate font-bold text-white">{host.name}</p>
                <p className="mt-1 text-lg font-extrabold text-[#FF2D55] tabular-nums">
                  {pkSummary.hostScore.toLocaleString('en-US')}
                </p>
              </div>
              <div
                className={`rounded-2xl border p-3 ${
                  pkSummary.winner === 'opponent'
                    ? 'border-amber-400/50 bg-amber-500/10'
                    : 'border-white/10 bg-[#0B0C10]'
                }`}
              >
                <p className="truncate font-bold text-white">{opponent.name}</p>
                <p className="mt-1 text-lg font-extrabold text-sky-400 tabular-nums">
                  {pkSummary.opponentScore.toLocaleString('en-US')}
                </p>
              </div>
            </div>

            {pkSummary.topSupporter && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                  <Crown className="h-4 w-4 text-amber-300" />
                  <span>أعلى داعم (MVP)</span>
                </span>
                <span className="font-bold text-white truncate">
                  {pkSummary.topSupporter.name} ·{' '}
                  <span className="text-amber-300 tabular-nums">
                    {pkSummary.topSupporter.totalCoins.toLocaleString('en-US')}{' '}
                    {freeLaunchMode ? initCopy.freeLaunchPointsUnit : 'عملة'}
                  </span>
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleRestartPk}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#FF2D55] text-xs font-bold text-white hover:bg-[#e6264b] transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              <span>بدء جولة PK جديدة</span>
            </button>
          </div>
        )}

        {/* Escalating Live Gift Stage Animation Overlay */}
        <LiveGiftStageOverlay activeGift={activeStageGift} />

        {/* Floating Hearts Layer */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
          {floatingHearts.map((fh) => (
            <Heart
              key={fh.id}
              style={{ left: `${fh.leftPct}%` }}
              className="absolute bottom-24 h-7 w-7 fill-[#FF2D55] text-[#FF2D55] animate-float-up drop-shadow-[0_0_8px_rgba(255,45,85,0.6)]"
            />
          ))}
        </div>

        {/* ONE ORGANIZED TIKTOK-STYLE VERTICAL ACTION RAIL (Single Axis, Uniform Glass Icons) */}
        {activeDrawer === 'none' && (
          <aside
            aria-label="أدوات التفاعل السريع في البث"
            className="absolute left-3 sm:left-4 bottom-20 sm:bottom-6 z-20 flex flex-col items-center gap-3"
          >
            {/* Primary Action: Gifts */}
            <button
              type="button"
              onClick={() => setActiveDrawer('gifts')}
              aria-label="فتح قائمة الهدايا"
              className="group flex flex-col items-center gap-1"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FF2D55] text-white shadow-[0_6px_20px_rgba(255,45,85,0.45)] group-hover:bg-[#e6264b] group-active:scale-95 transition-transform">
                <Gift className="h-5 w-5" strokeWidth={1.85} />
              </span>
              <span className="text-[10px] font-semibold text-white drop-shadow">هدايا</span>
            </button>

            {/* AR Lenses (Camera Live only) */}
            {activeMode === 'camera' && (
              <button
                type="button"
                onClick={() => setActiveDrawer('lenses')}
                aria-label="فتح عدسات سناب المباشرة"
                className="group flex flex-col items-center gap-1"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-colors group-active:scale-95 ${
                    liveArLens !== 'none'
                      ? 'border-white/50 bg-white/25 text-white'
                      : 'border-white/15 bg-black/45 text-white group-hover:bg-white/15'
                  }`}
                >
                  <Sparkles className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="text-[10px] font-semibold text-white drop-shadow">عدسات</span>
              </button>
            )}

            {/* Heart Reaction + Live Counter */}
            <button
              type="button"
              onClick={triggerHeartBurst}
              aria-label="إرسال قلب تفاعلي في البث"
              className="group flex flex-col items-center gap-1"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md group-hover:bg-white/15 group-active:scale-90 transition-transform">
                <Heart className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="text-[10px] font-semibold text-white tabular-nums drop-shadow">
                {formatCompactCount(tapHeartsCount)}
              </span>
            </button>

            {/* Report / Block LIVE Room */}
            {onReportLive && (
              <button
                type="button"
                onClick={() => onReportLive(activeRoom, host.name)}
                aria-label="إبلاغ عن البث أو حظر المذيع"
                className="group flex flex-col items-center gap-1"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/45 text-slate-200 backdrop-blur-md group-hover:border-rose-500/45 group-hover:bg-rose-500/20 group-hover:text-rose-200 transition-colors">
                  <Flag className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <span className="text-[10px] font-semibold text-white drop-shadow">إبلاغ</span>
              </button>
            )}

            {/* Unified Room Switcher Capsule on the same axis */}
            {canSwitchPrev && (
              <div className="mt-1 flex flex-col items-center overflow-hidden rounded-full border border-white/15 bg-black/45 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => switchRoomRelative(-1)}
                  aria-label="البث السابق"
                  title="البث السابق"
                  className="flex h-9 w-9 items-center justify-center text-slate-200 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <ChevronUp className="h-4 w-4" strokeWidth={2} />
                </button>
                <span aria-hidden="true" className="h-px w-5 bg-white/15" />
                <button
                  type="button"
                  onClick={() => switchRoomRelative(1)}
                  aria-label="البث التالي"
                  title="البث التالي"
                  className="flex h-9 w-9 items-center justify-center text-slate-200 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <ChevronDown className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            )}
          </aside>
        )}

        {/* BOTTOM STRIP — Clean Comments & Single Composer (Clear of Vertical Rail) */}
        {activeDrawer === 'none' && (
          <div className="absolute bottom-0 inset-x-0 z-10 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3 pb-3 pt-12 sm:px-4 sm:pb-4 space-y-2.5 pointer-events-none">
            {/* Feedback Toast */}
            {feedback && (
              <div
                role={feedback.type === 'err' ? 'alert' : 'status'}
                className={`pointer-events-auto flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs font-medium backdrop-blur-md max-w-md ml-16 ${
                  feedback.type === 'err'
                    ? 'border-rose-400/35 bg-rose-950/85 text-rose-200'
                    : 'border-white/15 bg-black/75 text-white'
                }`}
              >
                <span>{feedback.msg}</span>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  aria-label="إغلاق التنبيه"
                  className="shrink-0 text-white/70 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Mobile Floating Translucent Live Comments */}
            <div className="lg:hidden pl-16 space-y-1.5 pointer-events-none">
              {recentMobileMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`w-fit max-w-full rounded-2xl px-3 py-1.5 text-[11px] leading-snug backdrop-blur-md ${
                    msg.isGiftEvent
                      ? 'border border-white/20 bg-black/60 text-emerald-200'
                      : 'bg-black/45 text-white'
                  }`}
                >
                  <span className="font-bold text-slate-200">{msg.senderName}: </span>
                  <span>{msg.text}</span>
                </div>
              ))}
            </div>

            {/* Single Clean Composer (Mobile always, Desktop only in Cinema Mode) */}
            <form
              onSubmit={handleChatSubmit}
              className={`pointer-events-auto max-w-sm items-center pl-16 sm:pl-0 ${
                showChatRail ? 'flex lg:hidden' : 'flex'
              }`}
            >
              <div className="relative flex w-full min-w-0 items-center">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="أضف تعليقاً..."
                  aria-label="رسالة في البث المباشر"
                  className="h-10 w-full min-w-0 rounded-full border border-white/15 bg-black/50 pr-4 pl-11 text-xs text-white placeholder:text-slate-300/80 backdrop-blur-md focus:border-white/40 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="إرسال رسالة في البث"
                  className="absolute left-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF2D55] text-white hover:bg-[#e6264b]"
                >
                  <Send className="h-3.5 w-3.5" strokeWidth={1.85} />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* FLOATING SNAPCHAT AR LENS DRAWER (Camera Live) */}
        {activeDrawer === 'lenses' && activeMode === 'camera' && (
          <div className="absolute bottom-0 inset-x-0 z-30 rounded-t-3xl border-t border-white/15 bg-[#0E1015]/92 backdrop-blur-xl px-4 pt-3.5 pb-5 space-y-3 shadow-[0_-16px_44px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>عدسات سناب المباشرة على الكاميرا</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveDrawer('none')}
                aria-label="إغلاق عدسات الكاميرا"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {AR_LENSES.map((item) => {
                const active = liveArLens === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLiveArLens(item.id)}
                    aria-label={`تفعيل عدسة ${item.label} في البث`}
                    aria-pressed={active}
                    className="flex shrink-0 flex-col items-center gap-1.5 w-16"
                  >
                    <span
                      style={{
                        borderColor: active ? item.accent : 'rgba(255,255,255,0.16)',
                        boxShadow: active ? `0 0 16px ${item.accent}70` : 'none',
                      }}
                      className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 bg-[#0B0C10]"
                    >
                      <ArLensIcon lens={item.id} />
                    </span>
                    <span
                      className={`text-[10px] font-semibold truncate max-w-full ${
                        active ? 'text-amber-300' : 'text-slate-300'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* FLOATING TIKTOK GIFT TRAY DRAWER */}
        {activeDrawer === 'gifts' && (
          <div className="absolute bottom-0 inset-x-0 z-30 flex max-h-[68%] flex-col rounded-t-3xl border-t border-white/15 bg-[#0E1015]/95 backdrop-blur-xl shadow-[0_-20px_54px_rgba(0,0,0,0.9)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <Gift className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-bold text-white">
                  {freeLaunchMode
                    ? initCopy.freeLaunchGiftsLabel
                    : 'هدايا البث المباشر (70% للمذيع من الصافي)'}
                </span>
                {!freeLaunchMode && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                    <Coins className="h-3 w-3" />
                    {viewerCoins.toLocaleString('en-US')}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {activeRoom.isPkBattle && opponent && (
                  <div className="flex items-center gap-1 rounded-lg bg-[#0B0C10] p-0.5 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setGiftSide('host')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                        giftSide === 'host'
                          ? 'bg-[#FF2D55] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      دعم {host.name.split(' ')[0]}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGiftSide('opponent')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                        giftSide === 'opponent'
                          ? 'bg-sky-500 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      دعم {opponent.name.split(' ')[0]}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setActiveDrawer('none')}
                  aria-label="إغلاق قائمة الهدايا"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Tier Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5" role="tablist" aria-label="فئات الهدايا">
              {GIFT_TIERS.map((tier) => {
                const active = tier.id === selectedTierId;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedTierId(tier.id)}
                    className={`shrink-0 rounded-xl border px-3 py-1.5 text-right transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#FF2D55] bg-[#FF2D55]/15 text-white'
                        : 'border-white/10 bg-[#0B0C10] text-slate-300 hover:text-white'
                    }`}
                  >
                    <span className="block text-[11px] font-bold">{tier.label}</span>
                    {!freeLaunchMode && (
                      <span className="block text-[10px] text-slate-400 tabular-nums">
                        {tier.rangeLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Gift Grid */}
            <div className="flex-1 overflow-y-auto px-4 py-3">
              {(() => {
                const activeTier =
                  GIFT_TIERS.find((t) => t.id === selectedTierId) ?? GIFT_TIERS[0];
                const tierGifts = GIFT_CATALOG.filter((g) => g.tierId === activeTier.id);
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {tierGifts.map((gift) => {
                      const egpText = (
                        gift.egpValue ?? Math.round(gift.coins / 2)
                      ).toLocaleString('en-US');
                      const split = calculateGiftSplit(gift.coins);
                      return (
                        <div
                          key={gift.id}
                          className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0C10] p-2.5 space-y-2 hover:border-white/25 transition-colors"
                        >
                          <div className="relative flex flex-col items-center text-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => handlePreviewGift(gift)}
                              aria-label={`معاينة أنيميشن ${gift.name}`}
                              title="معاينة التفاعل في البث بدون خصم رصيد"
                              className="absolute top-0 left-0 z-10 flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <GiftArtwork shape={gift.shape} className="h-14 w-14 shrink-0" />
                            <p className="text-[11px] font-bold text-white leading-tight truncate max-w-full">
                              {gift.name}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleGiftClick(gift)}
                            className="flex w-full items-center justify-between gap-1 rounded-xl border border-[#FF2D55]/35 bg-[#FF2D55]/15 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#FF2D55] transition-colors"
                          >
                            {freeLaunchMode ? (
                              <>
                                <span className="tabular-nums whitespace-nowrap">
                                  {gift.coins.toLocaleString('en-US')} {initCopy.freeLaunchPointsUnit}
                                </span>
                                <span className="text-[10px] text-sky-200 whitespace-nowrap">
                                  مجاني
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="tabular-nums whitespace-nowrap">{egpText} ج.م</span>
                                <span className="text-[10px] text-emerald-300 tabular-nums whitespace-nowrap">
                                  +{split.creatorShare.toLocaleString('en-US')}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {(freeLaunchMode || onOpenInitiative || onOpenAgreement) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 bg-[#0B0C10]/90">
                {freeLaunchMode ? (
                  <FreeLaunchBanner className="w-full py-2" />
                ) : onOpenAgreement ? (
                  <CreatorAgreementInlineLine
                    onOpenAgreement={onOpenAgreement}
                    className="py-1.5"
                  />
                ) : null}
                {onOpenInitiative && (
                  <button
                    type="button"
                    onClick={onOpenInitiative}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300/90 hover:text-emerald-200 hover:underline"
                  >
                    <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
                    <span>{initCopy.compactLinkLabel}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* FLOATING ROOM SWITCHER DRAWER */}
        {activeDrawer === 'rooms' && (
          <div className="absolute inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col border-l border-white/15 bg-[#0E1015]/95 backdrop-blur-xl shadow-[0_0_50px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <LayoutGrid className="h-4 w-4 text-[#FF2D55]" />
                <span>غرف البث المباشر</span>
              </h2>
              <button
                type="button"
                onClick={() => setActiveDrawer('none')}
                aria-label="إغلاق قائمة الغرف"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5" role="tablist" aria-label="أنواع البث المباشر">
              {LIVE_MODE_TABS.map((tab) => {
                const selected = modeFilter === tab.id;
                const count =
                  tab.id === 'all'
                    ? rooms.length
                    : rooms.filter((r) => (r.mode ?? 'camera') === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setModeFilter(tab.id)}
                    className={`shrink-0 flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-white/30 bg-white text-[#0B0C10]'
                        : 'border-white/10 bg-[#14161D] text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="tabular-nums opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {filteredRooms.map((room) => {
                const active = room.id === activeRoom.id;
                const mode: LiveMode = room.mode ?? 'camera';
                const roomHost = creatorMap.get(room.hostId) ?? currentUser;
                const RoomIcon =
                  mode === 'audio'
                    ? Headphones
                    : mode === 'gaming'
                    ? Gamepad2
                    : room.isPkBattle
                    ? Swords
                    : Camera;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      setActiveRoomId(room.id);
                      setGiftSide('host');
                      setFeedback(null);
                      setActiveDrawer('none');
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-right transition-colors ${
                      active
                        ? 'border-[#FF2D55] bg-[#FF2D55]/15'
                        : 'border-white/10 bg-[#14161D]/80 hover:border-white/25'
                    }`}
                  >
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-black">
                      {room.mediaUrl ? (
                        <img
                          src={room.mediaUrl}
                          alt={room.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#FF2D55]/40 to-sky-500/30">
                          <RoomIcon className="h-5 w-5 text-white" />
                        </div>
                      )}
                      <span className="absolute bottom-1 right-1 rounded bg-[#FF2D55] px-1 py-0.5 text-[9px] font-bold text-white leading-none">
                        مباشر
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-white">{room.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <RoomIcon className="h-3 w-3 shrink-0 text-amber-300" />
                        <span className="truncate">{roomHost.name}</span>
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-[10px] text-slate-300 tabular-nums">
                        <span className="inline-flex items-center gap-0.5">
                          <Users className="h-3 w-3 text-slate-400" />
                          {formatCompactCount(room.viewerCount)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{LIVE_MODE_META[mode].label}</span>
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* FLOATING GO-LIVE LAUNCH MODAL */}
        {isHostingSelf && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <form
              onSubmit={handleGoLive}
              role="dialog"
              aria-modal="true"
              aria-label="بدء بث مباشر جديد"
              className="w-full max-w-2xl space-y-4 rounded-3xl border border-white/15 bg-[#12141B] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Camera className="h-5 w-5 text-[#FF2D55]" />
                  <span>ابدأ بثك المباشر</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setIsHostingSelf(false)}
                  aria-label="إغلاق نافذة بدء البث"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="نوع البث المباشر">
                {(['camera', 'audio', 'gaming'] as LiveMode[]).map((mode) => {
                  const meta = LIVE_MODE_META[mode];
                  const Icon = meta.icon;
                  const selected = launchMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setLaunchMode(mode)}
                      className={`flex items-start gap-3 rounded-xl border p-3 text-right transition-colors ${
                        selected
                          ? meta.activeClass
                          : 'border-white/10 bg-[#0B0C10] text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold">{meta.label}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{meta.hint}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-3">
                <input
                  type="text"
                  value={newLiveTitle}
                  onChange={(e) => setNewLiveTitle(e.target.value)}
                  placeholder={
                    launchMode === 'audio'
                      ? 'عنوان الغرفة الصوتية'
                      : launchMode === 'gaming'
                      ? 'عنوان بث الألعاب'
                      : 'عنوان بثك المباشر'
                  }
                  aria-label="عنوان بثك المباشر"
                  className="h-10 rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                />

                {launchMode === 'audio' ? (
                  <input
                    type="text"
                    value={newAudioTopic}
                    onChange={(e) => setNewAudioTopic(e.target.value)}
                    placeholder="موضوع النقاش الصوتي"
                    aria-label="موضوع النقاش الصوتي"
                    className="h-10 rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                ) : launchMode === 'gaming' ? (
                  <select
                    value={newResolution}
                    onChange={(e) => setNewResolution(e.target.value)}
                    aria-label="جودة بث الألعاب"
                    className="h-10 rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white focus:border-sky-400 focus:outline-none"
                  >
                    <option value="1080p · 60fps">1080p · 60fps</option>
                    <option value="720p · 60fps">720p · 60fps</option>
                    <option value="1440p · 60fps">1440p · 60fps</option>
                  </select>
                ) : (
                  <select
                    value={enablePkOpponentId}
                    onChange={(e) => setEnablePkOpponentId(e.target.value)}
                    aria-label="اختيار منافس PK اختياري"
                    className="h-10 rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
                  >
                    <option value="">بث فردي مباشر</option>
                    {creators.map((c) => (
                      <option key={c.id} value={c.id}>
                        تحدي PK ضد {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {launchMode === 'gaming' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newGameTitle}
                    onChange={(e) => setNewGameTitle(e.target.value)}
                    placeholder="اسم اللعبة"
                    aria-label="اسم اللعبة"
                    className="h-10 rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <select
                    value={enablePkOpponentId}
                    onChange={(e) => setEnablePkOpponentId(e.target.value)}
                    aria-label="اختيار خصم PK للألعاب"
                    className="h-10 rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white focus:border-sky-400 focus:outline-none"
                  >
                    <option value="">بدون تحدي PK</option>
                    {creators.map((c) => (
                      <option key={c.id} value={c.id}>
                        تحدي ألعاب ضد {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsHostingSelf(false)}
                  className="h-10 rounded-xl border border-white/15 px-4 text-xs font-semibold text-slate-300 hover:bg-white/5"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-[#FF2D55] px-5 text-xs font-bold text-white hover:bg-[#e6264b]"
                >
                  تشغيل البث الآن
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* DESKTOP FULL-HEIGHT SIDE CHAT RAIL (Collapsible for Cinema Mode) */}
      {showChatRail && (
        <section
          aria-label="دردشة البث المباشر"
          className="hidden lg:flex w-[320px] xl:w-[350px] shrink-0 h-full flex-col border-r border-white/10 bg-[#0D0F14]"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">الدردشة الحية</h3>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-[11px] font-medium text-slate-300 tabular-nums">
                  {viewerCoins.toLocaleString('en-US')} عملة
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-400 mt-0.5">{activeRoom.title}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowChatRail(false)}
              aria-label="إخفاء الدردشة وتوسيع البث"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Top 3 Supporters Leaderboard inside Chat Rail */}
          <div
            aria-label="قائمة أعلى 3 داعمين"
            className="border-b border-white/10 bg-[#0A0C10]/90 px-3.5 py-2.5 space-y-2"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                <Crown className="h-3.5 w-3.5" />
                <span>أعلى 3 داعمين</span>
              </span>
              {!freeLaunchMode && onOpenAgreement && (
                <button
                  type="button"
                  onClick={onOpenAgreement}
                  className="text-[10px] font-medium text-emerald-300 hover:underline"
                >
                  70/30 صافي · الاتفاقية
                </button>
              )}
            </div>
            {topSupporters.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                كن أول داعم في هذه الغرفة لتتصدر القائمة.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {topSupporters.map((sup, idx) => {
                  const badgeClass =
                    idx === 0
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                      : idx === 1
                      ? 'border-slate-300/40 bg-slate-400/15 text-slate-200'
                      : 'border-orange-400/45 bg-orange-500/15 text-orange-300';
                  return (
                    <li
                      key={sup.userId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#151821] px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[10px] font-extrabold tabular-nums ${badgeClass}`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="truncate font-semibold text-white">
                          {sup.name}
                        </span>
                      </div>
                      <span className="shrink-0 font-bold text-amber-300 tabular-nums">
                        {sup.totalCoins.toLocaleString('en-US')}{' '}
                        <span className="text-[10px] font-medium text-slate-400">
                          {freeLaunchMode ? 'نقطة' : 'عملة'}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
            {activeRoom.chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                  msg.isGiftEvent
                    ? 'border border-emerald-500/25 bg-emerald-500/10 text-emerald-200'
                    : 'bg-[#151821] text-slate-200'
                }`}
              >
                <span className="font-bold text-white">{msg.senderName}: </span>
                <span>{msg.text}</span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="border-t border-white/10 bg-[#0A0C10] p-3 flex items-center gap-2"
          >
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="شارك في البث..."
              aria-label="رسالة في البث المباشر"
              className="h-10 flex-1 min-w-0 rounded-full border border-white/10 bg-[#151821] px-4 text-xs text-white placeholder:text-slate-500 focus:border-white/35 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="إرسال رسالة في البث"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF2D55] text-white hover:bg-[#e6264b]"
            >
              <Send className="h-4 w-4" strokeWidth={1.85} />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
