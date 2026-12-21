import { AccessToken } from 'livekit-server-sdk';

interface ApiRequest {
  method?: string;
  body?: {
    roomName?: string;
    identity?: string;
    role?: 'host' | 'viewer' | string;
  };
}

interface ApiResponse {
  status: (code: number) => {
    json: (payload: unknown) => void;
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { roomName, identity, role } = req.body ?? {};
  if (!roomName || !identity) {
    return res.status(400).json({ error: 'roomName and identity are required' });
  }

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const wsUrl = process.env.LIVEKIT_URL;

  if (!apiKey || !apiSecret || !wsUrl) {
    return res.status(500).json({ error: 'LiveKit env vars missing' });
  }

  const isHost = role === 'host';
  const at = new AccessToken(apiKey, apiSecret, {
    identity: String(identity),
    ttl: isHost ? '4h' : '2h',
  });

  at.addGrant({
    room: String(roomName),
    roomJoin: true,
    canPublish: isHost,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await at.toJwt();
  return res.status(200).json({ token, wsUrl });
}
