export type AudioLicenseKind = 'royalty_free' | 'original' | 'demo';

export type AudioCategoryId = 'all' | 'trending' | 'latest' | 'original' | 'favorites';

export type AudioTag =
  | 'ترند'
  | 'راب'
  | 'شعبي'
  | 'مؤثرات'
  | 'صوت أصلي'
  | 'هادئ'
  | 'إلكتروني'
  | 'أكوستيك';

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  mood: 'ambient' | 'lofi' | 'electronic' | 'acoustic';
  tags: AudioTag[];
  durationSeconds: number;
  usesCount: number;
  license: AudioLicenseKind;
  sourceLabel: string;
  audioUrl?: string;
  isTrending?: boolean;
  isUploadedOriginal?: boolean;
  createdAt: string;
  bpm?: number;
}

export interface AudioCatalogResponse {
  ok: true;
  mode: 'demo' | 'remote';
  updatedAt: string;
  tracks: AudioTrack[];
}

export interface AudioMixSettings {
  trackId?: string;
  soundTitle: string;
  soundArtist?: string;
  soundMood: 'ambient' | 'lofi' | 'electronic' | 'acoustic';
  soundAudioUrl?: string;
  soundLicense?: AudioLicenseKind;
  startSeconds: number;
  musicVolume: number;
  cameraVolume: number;
  muteCamera: boolean;
}

export interface SoundLibraryPersistedState {
  favoriteIds: string[];
  originalTracks: AudioTrack[];
}
