import {
  Room,
  RoomEvent,
  Track,
  type RemoteParticipant,
  type RemotePublication,
  type RemoteTrack,
  type RemoteTrackPublication,
} from 'livekit-client';

export interface LiveTokenResponse {
  token: string;
  wsUrl: string;
}

export interface LiveConnectionCallbacks {
  onRemoteVideoTrack?: (track: RemoteTrack, participant: RemoteParticipant) => void;
  onRemoteTrackUnsubscribed?: (track: RemoteTrack, participant: RemoteParticipant) => void;
  onDisconnected?: () => void;
}

export async function requestLiveToken(params: {
  roomName: string;
  identity: string;
  role: 'host' | 'viewer';
}): Promise<LiveTokenResponse> {
  const res = await fetch('/api/live-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || `Token request failed (${res.status})`);
  }

  return res.json();
}

export async function connectLiveRoom(params: {
  roomName: string;
  identity: string;
  role: 'host' | 'viewer';
  mode: 'camera' | 'gaming' | 'audio';
  callbacks?: LiveConnectionCallbacks;
}): Promise<Room> {
  const { token, wsUrl } = await requestLiveToken({
    roomName: params.roomName,
    identity: params.identity,
    role: params.role,
  });

  const room = new Room({
    adaptiveStream: true,
    dynacast: true,
  });

  room.on(
    RoomEvent.TrackSubscribed,
    (
      track: RemoteTrack,
      _publication: RemoteTrackPublication,
      participant: RemoteParticipant,
    ) => {
      if (track.kind === Track.Kind.Audio) {
        const el = track.attach();
        el.autoplay = true;
        document.body.appendChild(el);
      } else if (track.kind === Track.Kind.Video) {
        params.callbacks?.onRemoteVideoTrack?.(track, participant);
      }
    },
  );

  room.on(
    RoomEvent.TrackUnsubscribed,
    (
      track: RemoteTrack,
      _publication: RemotePublication | RemoteTrackPublication,
      participant: RemoteParticipant,
    ) => {
      track.detach().forEach((el) => el.remove());
      if (track.kind === Track.Kind.Video) {
        params.callbacks?.onRemoteTrackUnsubscribed?.(track, participant);
      }
    },
  );

  room.on(RoomEvent.Disconnected, () => {
    params.callbacks?.onDisconnected?.();
  });

  await room.connect(wsUrl, token);

  if (params.role === 'host') {
    await room.localParticipant.setMicrophoneEnabled(true);
    if (params.mode === 'camera') {
      await room.localParticipant.setCameraEnabled(true);
    } else if (params.mode === 'gaming') {
      await room.localParticipant.setScreenShareEnabled(true, { audio: true });
    }
  }

  return room;
}
