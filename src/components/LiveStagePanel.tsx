import {
  Gamepad2,
  Headphones,
  Mic,
  MicOff,
  MonitorUp,
  Plus,
  StopCircle,
  Volume2,
} from 'lucide-react';
import type { AudioSeat, Creator, LiveRoom, UserProfile } from '../types/social';
import { Avatar } from './Avatar';
import { KineticCanvas } from './KineticCanvas';

interface AudioLiveStageProps {
  room: LiveRoom;
  host: Creator | UserProfile;
  currentUserId: string;
  onToggleJoinSeat: (seatId: string) => void;
  onToggleSeatMute: (seatId: string) => void;
  onOpenCreatorProfile: (creatorId: string) => void;
}

export function AudioLiveStage({
  room,
  host,
  currentUserId,
  onToggleJoinSeat,
  onToggleSeatMute,
  onOpenCreatorProfile,
}: AudioLiveStageProps) {
  const seats: AudioSeat[] = room.audioSeats ?? [
    {
      id: 'seat_1',
      label: 'المضيف',
      userId: host.id,
      name: host.name,
      avatarMonogram: host.avatarMonogram,
      avatarUrl: host.avatarUrl,
      avatarAccent: host.avatarAccent,
      isHost: true,
      isMuted: false,
      isSpeaking: true,
    },
    { id: 'seat_2', label: 'مقعد متاح' },
    { id: 'seat_3', label: 'مقعد متاح' },
    { id: 'seat_4', label: 'مقعد متاح' },
    { id: 'seat_5', label: 'مقعد متاح' },
    { id: 'seat_6', label: 'مقعد متاح' },
  ];

  const mySeat = seats.find((s) => s.userId === currentUserId);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#07080C] flex flex-col justify-between px-4 pt-20 pb-24 sm:px-8 sm:pt-24 sm:pb-24">
      <img
        src={room.mediaUrl || '/src/assets/images/live_audio_backdrop_1797615793178.jpg'}
        alt="خلفية استوديو البث الصوتي"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07080C]/85 via-[#0B0C10]/60 to-[#07080C]/92" />

      {/* Topic Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pl-14 sm:pl-16">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Headphones className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>غرفة صوتية</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="tabular-nums">
              {seats.filter((s) => s.userId).length} / {seats.length} متحدثين
            </span>
          </p>
          <h3 className="text-base sm:text-xl font-bold text-white max-w-2xl">
            {room.audioTopic || room.title}
          </h3>
        </div>

        <div className="flex items-center gap-2.5">
          {mySeat && (
            <button
              type="button"
              onClick={() => onToggleSeatMute(mySeat.id)}
              className={`flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium backdrop-blur-md transition-colors ${
                mySeat.isMuted
                  ? 'border-white/20 bg-black/55 text-slate-300'
                  : 'border-white/25 bg-white/15 text-white'
              }`}
            >
              {mySeat.isMuted ? (
                <>
                  <MicOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>مكتوم</span>
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>المايك مفتوح</span>
                </>
              )}
            </button>
          )}
          <div className="flex items-end gap-1 h-5 px-1.5 opacity-85" aria-hidden="true">
            <span className="w-0.5 h-3.5 rounded-full bg-white animate-voice-bar" />
            <span
              style={{ animationDelay: '0.18s' }}
              className="w-0.5 h-5 rounded-full bg-[#FF2D55] animate-voice-bar"
            />
            <span
              style={{ animationDelay: '0.35s' }}
              className="w-0.5 h-2.5 rounded-full bg-white/75 animate-voice-bar"
            />
            <span
              style={{ animationDelay: '0.52s' }}
              className="w-0.5 h-4 rounded-full bg-white/90 animate-voice-bar"
            />
          </div>
        </div>
      </div>

      {/* 6 Voice Seats Grid — Centered spacious studio layout */}
      <div className="relative z-10 mx-auto my-auto grid w-full max-w-4xl grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5 py-4 pl-14 sm:pl-16">
        {seats.map((seat) => {
          const occupied = Boolean(seat.userId);
          const isMe = seat.userId === currentUserId;
          const speaking = occupied && !seat.isMuted && seat.isSpeaking;

          return (
            <div
              key={seat.id}
              className={`relative flex flex-col items-center justify-center rounded-3xl border px-4 py-6 sm:py-8 text-center transition-colors ${
                occupied
                  ? 'border-white/15 bg-[#12141C]/80 backdrop-blur-md shadow-[0_12px_36px_rgba(0,0,0,0.45)]'
                  : 'border-dashed border-white/25 bg-white/[0.04] hover:bg-white/[0.09]'
              }`}
            >
              {occupied ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (seat.userId && seat.userId !== currentUserId) {
                        onOpenCreatorProfile(seat.userId);
                      }
                    }}
                    className="relative flex items-center justify-center"
                  >
                    {speaking && (
                      <span
                        aria-hidden="true"
                        className="absolute -inset-2 rounded-full border-2 border-amber-300/85 animate-voice-ring"
                      />
                    )}
                    <Avatar
                      name={seat.name || 'مشارك'}
                      monogram={seat.avatarMonogram || 'م'}
                      avatarUrl={seat.avatarUrl}
                      accent={seat.avatarAccent || '#8B5CF6'}
                      size="xl"
                    />
                    <span
                      className={`absolute -bottom-1 -left-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0B0C10] ${
                        seat.isMuted
                          ? 'bg-slate-700 text-slate-300'
                          : 'bg-emerald-500 text-white'
                      }`}
                    >
                      {seat.isMuted ? (
                        <MicOff className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>
                  <p className="mt-3 text-sm font-bold text-white truncate max-w-full">
                    {seat.name}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {seat.isHost ? 'مضيف الغرفة' : isMe ? 'أنت على المايك' : 'متحدث'}
                  </p>

                  {isMe && !seat.isHost && (
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleSeatMute(seat.id)}
                        className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                      >
                        {seat.isMuted ? 'فتح' : 'كتم'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleJoinSeat(seat.id)}
                        className="rounded-lg bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/35"
                      >
                        نزول
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleJoinSeat(seat.id)}
                  aria-label={`الصعود إلى ${seat.label}`}
                  className="flex flex-col items-center justify-center gap-2.5 py-3 text-slate-300 hover:text-white"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-white/35 bg-white/5">
                    <Plus className="h-6 w-6" />
                  </span>
                  <span className="text-xs font-bold">انضم للمايك</span>
                  <span className="text-[11px] text-slate-400">مقعد متاح</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Subtle footer tip kept high above bottom action bar */}
      <div className="relative z-10 hidden sm:flex items-center justify-center text-xs text-slate-300/80">
        <span>اضغط على أي مقعد متاح للصعود والتحدث مباشرة في الغرفة الصوتية</span>
      </div>
    </div>
  );
}

interface GamingLiveStageProps {
  room: LiveRoom;
  host: Creator | UserProfile;
  currentUserId: string;
  screenStream: MediaStream | null;
  screenVideoRef: React.RefObject<HTMLVideoElement | null>;
  onStartScreenShare: () => void;
  onStopScreenShare: () => void;
  onOpenCreatorProfile: (creatorId: string) => void;
}

export function GamingLiveStage({
  room,
  host,
  currentUserId,
  screenStream,
  screenVideoRef,
  onStartScreenShare,
  onStopScreenShare,
  onOpenCreatorProfile,
}: GamingLiveStageProps) {
  const isOwner = room.hostId === currentUserId;

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {isOwner && screenStream ? (
        <video
          ref={screenVideoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-contain bg-black"
        />
      ) : room.mediaUrl ? (
        <img
          src={room.mediaUrl}
          alt={room.gameTitle || room.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover animate-ken-burns"
        />
      ) : (
        <KineticCanvas theme={room.kineticTheme} isPlaying />
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60" />

      {/* Game HUD cleanly aligned below top bar */}
      <div className="absolute top-[68px] right-4 left-4 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded-full bg-black/50 px-3.5 py-1.5 backdrop-blur-md border border-white/15">
          <Gamepad2 className="h-3.5 w-3.5 text-slate-200" strokeWidth={1.75} />
          <span className="text-xs font-semibold text-white">
            {room.gameTitle || 'بث ألعاب مباشر'}
          </span>
          <span aria-hidden="true" className="text-white/35">·</span>
          <span dir="ltr" className="font-mono text-[11px] font-medium text-slate-300 tabular-nums">
            {room.resolutionLabel || '1080p · 60fps'}
          </span>
        </div>

        <button
          type="button"
          onClick={screenStream ? onStopScreenShare : onStartScreenShare}
          className={`flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium backdrop-blur-md transition-colors whitespace-nowrap ${
            screenStream
              ? 'border-[#FF2D55] bg-[#FF2D55] text-white hover:bg-[#e6264b]'
              : 'border-white/15 bg-black/50 text-white hover:bg-white/15'
          }`}
        >
          {screenStream ? (
            <>
              <StopCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>إيقاف الشاشة</span>
            </>
          ) : (
            <>
              <MonitorUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>مشاركة الشاشة</span>
            </>
          )}
        </button>
      </div>

      {/* Subtle host caption clear of bottom composer */}
      <button
        type="button"
        onClick={() => {
          if (host.id !== currentUserId) onOpenCreatorProfile(host.id);
        }}
        className="hidden sm:flex absolute bottom-6 right-4 z-10 items-center gap-2.5 rounded-full border border-white/12 bg-black/50 py-1.5 pl-4 pr-1.5 backdrop-blur-md hover:bg-black/70 transition-colors text-right"
      >
        <Avatar
          name={host.name}
          monogram={host.avatarMonogram}
          avatarUrl={host.avatarUrl}
          accent={host.avatarAccent}
          size="sm"
        />
        <span className="text-xs font-semibold text-white">
          {host.name}
        </span>
      </button>
    </div>
  );
}
