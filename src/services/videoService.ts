export type MediaProviderId = 'local' | 'cloudinary' | 'r2';

export interface MediaConstraints {
  maxSizeBytes: number;
  maxSizeMb: number;
  maxDurationSeconds: number;
  maxAudioSizeBytes: number;
  maxAudioSizeMb: number;
  maxAudioDurationSeconds: number;
  allowedImageTypes: readonly string[];
  allowedVideoTypes: readonly string[];
  allowedAudioTypes: readonly string[];
  allowedMimeTypes: readonly string[];
  thumbnailMaxWidth: number;
  thumbnailQuality: number;
  thumbnailSeekSeconds: number;
}

export const MEDIA_CONSTRAINTS: MediaConstraints = {
  maxSizeBytes: 20 * 1024 * 1024,
  maxSizeMb: 20,
  maxDurationSeconds: 30,
  maxAudioSizeBytes: 5 * 1024 * 1024,
  maxAudioSizeMb: 5,
  maxAudioDurationSeconds: 30,
  allowedImageTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  allowedVideoTypes: ['video/mp4', 'video/webm'],
  allowedAudioTypes: [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/ogg',
    'audio/mp4',
    'audio/aac',
    'audio/webm',
  ],
  allowedMimeTypes: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/webm',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/ogg',
    'audio/mp4',
    'audio/aac',
    'audio/webm',
  ],
  thumbnailMaxWidth: 640,
  thumbnailQuality: 0.78,
  thumbnailSeekSeconds: 0.6,
};

export interface MediaEnvConfig {
  provider?: string;
  cloudinaryCloudName?: string;
  cloudinaryUploadPreset?: string;
  r2UploadEndpoint?: string;
  r2PublicBaseUrl?: string;
}

export interface MediaValidationInput {
  mimeType: string;
  sizeBytes: number;
  durationSeconds?: number | null;
}

export type MediaValidationResult =
  | { ok: true; kind: 'image' | 'video' | 'audio'; normalizedMime: string }
  | {
      ok: false;
      reason: 'empty' | 'unsupported_type' | 'file_too_large' | 'duration_too_long';
      error: string;
    };

export interface MediaTransformOptions {
  width?: number;
  height?: number;
  quality?: 'auto' | number;
  asThumbnail?: boolean;
  seekSeconds?: number;
}

export interface MediaUploadOptions {
  authToken?: string | null;
  folder?: string;
  generateThumbnail?: boolean;
  skipValidation?: boolean;
  fallbackToObjectUrl?: boolean;
}

export interface MediaUploadResult {
  mediaUrl: string;
  thumbnailUrl?: string;
  provider: MediaProviderId | 'local_preview';
  mimeType: string;
  sizeBytes: number;
  durationSeconds?: number;
  optimizedUrl: string;
}

export interface MediaProvider {
  readonly id: MediaProviderId;
  upload(
    blob: Blob,
    contentType: string,
    options?: MediaUploadOptions
  ): Promise<Omit<MediaUploadResult, 'optimizedUrl'>>;
  getOptimizedUrl(url: string, options?: MediaTransformOptions): string;
}

export interface GeneratedThumbnail {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
}

export function normalizeMimeType(raw?: string): string {
  return String(raw ?? '').split(';')[0].trim().toLowerCase();
}

export function isSupportedMediaMime(mimeType: string): boolean {
  const norm = normalizeMimeType(mimeType);
  return MEDIA_CONSTRAINTS.allowedMimeTypes.includes(norm);
}

export function readMediaEnvConfig(): MediaEnvConfig {
  const metaEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : {};
  return {
    provider: metaEnv.VITE_MEDIA_PROVIDER,
    cloudinaryCloudName: metaEnv.VITE_CLOUDINARY_CLOUD_NAME,
    cloudinaryUploadPreset: metaEnv.VITE_CLOUDINARY_UPLOAD_PRESET,
    r2UploadEndpoint: metaEnv.VITE_R2_UPLOAD_ENDPOINT,
    r2PublicBaseUrl: metaEnv.VITE_R2_PUBLIC_BASE_URL,
  };
}

export function resolveMediaProviderId(env: MediaEnvConfig = readMediaEnvConfig()): MediaProviderId {
  const raw = String(env.provider ?? 'local').trim().toLowerCase();
  if (
    raw === 'cloudinary' &&
    env.cloudinaryCloudName?.trim() &&
    env.cloudinaryUploadPreset?.trim()
  ) {
    return 'cloudinary';
  }
  if (raw === 'r2' && env.r2UploadEndpoint?.trim()) {
    return 'r2';
  }
  return 'local';
}

export function validateMediaConstraints(
  input: MediaValidationInput,
  constraints: MediaConstraints = MEDIA_CONSTRAINTS
): MediaValidationResult {
  const normalizedMime = normalizeMimeType(input.mimeType);

  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
    return {
      ok: false,
      reason: 'empty',
      error: 'الملف المحدد فارغ. اختر صورة أو مقطع فيديو صالح.',
    };
  }

  const isImage = constraints.allowedImageTypes.includes(normalizedMime);
  const isVideo = constraints.allowedVideoTypes.includes(normalizedMime);
  const isAudio = constraints.allowedAudioTypes.includes(normalizedMime);
  if (!isImage && !isVideo && !isAudio) {
    return {
      ok: false,
      reason: 'unsupported_type',
      error: 'صيغة الملف غير مدعومة. الصيغ المسموحة: JPG, PNG, WebP, MP4, WebM, MP3, WAV, OGG, M4A, AAC.',
    };
  }

  const maxBytes = isAudio ? constraints.maxAudioSizeBytes : constraints.maxSizeBytes;
  const maxMb = isAudio ? constraints.maxAudioSizeMb : constraints.maxSizeMb;
  if (input.sizeBytes > maxBytes) {
    const actualMb = (input.sizeBytes / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      reason: 'file_too_large',
      error: `حجم الملف (${actualMb}MB) يتجاوز الحد الأقصى المسموح (${maxMb}MB) للحفاظ على المساحة المجانية.`,
    };
  }

  const maxDur = isAudio ? constraints.maxAudioDurationSeconds : constraints.maxDurationSeconds;
  if (
    (isVideo || isAudio) &&
    typeof input.durationSeconds === 'number' &&
    Number.isFinite(input.durationSeconds) &&
    input.durationSeconds > maxDur + 0.5
  ) {
    const actualSec = Math.ceil(input.durationSeconds);
    return {
      ok: false,
      reason: 'duration_too_long',
      error: isAudio
        ? `مدة المقطع الصوتي (${actualSec} ثانية) أطول من الحد المسموح (${maxDur} ثانية). يرجى قصّ المقطع قبل الرفع.`
        : `مدة الفيديو (${actualSec} ثانية) أطول من الحد المسموح (${maxDur} ثانية). يرجى تقصير المقطع قبل الرفع.`,
    };
  }

  return {
    ok: true,
    kind: isVideo ? 'video' : isAudio ? 'audio' : 'image',
    normalizedMime,
  };
}

export function getOptimizedMediaUrl(
  url: string,
  options: MediaTransformOptions = {},
  env: MediaEnvConfig = readMediaEnvConfig()
): string {
  if (!url) return url;

  // Cloudinary URL transformation hook (auto format, quality, width, and video thumbnail frame)
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    const parts: string[] = ['f_auto'];
    if (options.quality === 'auto' || options.quality === undefined) {
      parts.push('q_auto');
    } else if (Number.isFinite(options.quality)) {
      parts.push(`q_${Math.min(100, Math.max(10, Math.round(options.quality)))}`);
    }
    if (options.width && options.width > 0) {
      parts.push(`w_${Math.round(options.width)}`);
    }
    if (options.height && options.height > 0) {
      parts.push(`h_${Math.round(options.height)}`);
      parts.push('c_fill');
    }
    if (options.asThumbnail) {
      const seek = Math.max(0, Number((options.seekSeconds ?? MEDIA_CONSTRAINTS.thumbnailSeekSeconds).toFixed(1)));
      parts.push(`so_${seek}`);
    }

    const transformed = url.replace('/upload/', `/upload/${parts.join(',')}/`);
    if (options.asThumbnail && /\.(mp4|webm|mov)(\?.*)?$/i.test(transformed)) {
      return transformed.replace(/\.(mp4|webm|mov)(\?.*)?$/i, '.jpg$2');
    }
    return transformed;
  }

  // Cloudflare R2 / Image Resizing hook when public base URL is configured
  const r2Base = env.r2PublicBaseUrl?.trim().replace(/\/+$/, '');
  if (r2Base && url.startsWith(r2Base) && options.width && !options.asThumbnail) {
    const quality =
      typeof options.quality === 'number'
        ? Math.min(100, Math.max(10, Math.round(options.quality)))
        : 80;
    const relative = url.slice(r2Base.length);
    return `${r2Base}/cdn-cgi/image/width=${Math.round(options.width)},quality=${quality},format=auto${relative}`;
  }

  return url;
}

export async function probeVideoDuration(blob: Blob): Promise<number | null> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return null;
  }
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(blob);
    const video = document.createElement('video');
    let settled = false;

    const finish = (duration: number | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      resolve(duration);
    };

    const timer = window.setTimeout(() => finish(null), 3500);
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.onloadedmetadata = () => {
      const dur = video.duration;
      finish(Number.isFinite(dur) && dur > 0 ? dur : null);
    };
    video.onerror = () => finish(null);
    video.src = objectUrl;
  });
}

export async function generateVideoThumbnail(
  blob: Blob,
  options?: { seekSeconds?: number; maxWidth?: number; quality?: number }
): Promise<GeneratedThumbnail | null> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return null;
  }
  const maxWidth = options?.maxWidth ?? MEDIA_CONSTRAINTS.thumbnailMaxWidth;
  const quality = options?.quality ?? MEDIA_CONSTRAINTS.thumbnailQuality;
  const desiredSeek = options?.seekSeconds ?? MEDIA_CONSTRAINTS.thumbnailSeekSeconds;

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(blob);
    const video = document.createElement('video');
    let settled = false;

    const finish = (thumb: GeneratedThumbnail | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      resolve(thumb);
    };

    const captureFrame = () => {
      try {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh) {
          finish(null);
          return;
        }
        const scale = Math.min(1, maxWidth / vw);
        const width = Math.max(1, Math.round(vw * scale));
        const height = Math.max(1, Math.round(vh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.drawImage(video, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        canvas.toBlob(
          (thumbBlob) => {
            if (!thumbBlob) {
              finish(null);
              return;
            }
            finish({ blob: thumbBlob, dataUrl, width, height });
          },
          'image/jpeg',
          quality
        );
      } catch {
        finish(null);
      }
    };

    const timer = window.setTimeout(() => finish(null), 4000);
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    video.onloadeddata = () => {
      const targetTime =
        Number.isFinite(video.duration) && video.duration > 0
          ? Math.min(desiredSeek, Math.max(0, video.duration * 0.25))
          : 0;
      if (targetTime <= 0.05) {
        captureFrame();
        return;
      }
      video.onseeked = captureFrame;
      try {
        video.currentTime = targetTime;
      } catch {
        captureFrame();
      }
    };
    video.onerror = () => finish(null);
    video.src = objectUrl;
  });
}

export async function validateMediaFile(
  blob: Blob,
  contentType?: string
): Promise<{
  ok: true;
  kind: 'image' | 'video' | 'audio';
  normalizedMime: string;
  durationSeconds?: number;
} | {
  ok: false;
  reason: 'empty' | 'unsupported_type' | 'file_too_large' | 'duration_too_long';
  error: string;
}> {
  const mime = normalizeMimeType(contentType || blob.type);
  const preCheck = validateMediaConstraints({
    mimeType: mime,
    sizeBytes: blob.size,
  });
  if (!preCheck.ok) {
    return preCheck;
  }

  if (preCheck.kind === 'video') {
    const duration = await probeVideoDuration(blob);
    const fullCheck = validateMediaConstraints({
      mimeType: mime,
      sizeBytes: blob.size,
      durationSeconds: duration,
    });
    if (!fullCheck.ok) {
      return fullCheck;
    }
    return {
      ok: true,
      kind: 'video',
      normalizedMime: fullCheck.normalizedMime,
      durationSeconds: duration ?? undefined,
    };
  }

  return {
    ok: true,
    kind: preCheck.kind,
    normalizedMime: preCheck.normalizedMime,
  };
}

export function createLocalMediaProvider(): MediaProvider {
  return {
    id: 'local',
    async upload(blob, contentType, options) {
      const normType = normalizeMimeType(contentType || blob.type) || 'application/octet-stream';
      const headers: Record<string, string> = {
        'Content-Type': normType,
      };
      if (options?.authToken) {
        headers.Authorization = `Bearer ${options.authToken}`;
      }
      const res = await fetch('/api/media/upload', {
        method: 'POST',
        headers,
        body: blob,
      });
      if (!res.ok) {
        let serverMsg = 'تعذر رفع الملف إلى الخادم المحلي.';
        try {
          const errBody = (await res.json()) as { error?: string };
          if (errBody.error) serverMsg = errBody.error;
        } catch {
          // Keep default Arabic error message
        }
        throw new Error(serverMsg);
      }
      const data = (await res.json()) as { ok?: boolean; mediaUrl?: string };
      if (!data.ok || !data.mediaUrl) {
        throw new Error('استجابة الرفع غير مكتملة من الخادم المحلي.');
      }
      return {
        mediaUrl: data.mediaUrl,
        provider: 'local',
        mimeType: normType,
        sizeBytes: blob.size,
      };
    },
    getOptimizedUrl(url, options) {
      return getOptimizedMediaUrl(url, options);
    },
  };
}

export function createCloudinaryMediaProvider(env: MediaEnvConfig = readMediaEnvConfig()): MediaProvider {
  const cloudName = env.cloudinaryCloudName?.trim() ?? '';
  const uploadPreset = env.cloudinaryUploadPreset?.trim() ?? '';

  return {
    id: 'cloudinary',
    async upload(blob, contentType, options) {
      if (!cloudName || !uploadPreset) {
        throw new Error('إعدادات Cloudinary غير مكتملة.');
      }
      const normType = normalizeMimeType(contentType || blob.type);
      const resourceType =
        normType.startsWith('video/') || normType.startsWith('audio/')
          ? 'video'
          : 'image';
      const formData = new FormData();
      formData.append('file', blob);
      formData.append('upload_preset', uploadPreset);
      if (options?.folder) {
        formData.append('folder', options.folder);
      }

      const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`;
      const res = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        throw new Error('تعذر رفع الملف إلى Cloudinary.');
      }
      const data = (await res.json()) as { secure_url?: string; duration?: number };
      if (!data.secure_url) {
        throw new Error('لم يعُد Cloudinary برابط للملف.');
      }
      const thumbnailUrl =
        resourceType === 'video'
          ? getOptimizedMediaUrl(data.secure_url, {
              asThumbnail: true,
              width: MEDIA_CONSTRAINTS.thumbnailMaxWidth,
              quality: 'auto',
            })
          : undefined;
      return {
        mediaUrl: data.secure_url,
        thumbnailUrl,
        provider: 'cloudinary',
        mimeType: normType,
        sizeBytes: blob.size,
        durationSeconds: typeof data.duration === 'number' ? data.duration : undefined,
      };
    },
    getOptimizedUrl(url, options) {
      return getOptimizedMediaUrl(url, options, env);
    },
  };
}

export function createR2MediaProvider(env: MediaEnvConfig = readMediaEnvConfig()): MediaProvider {
  const presignEndpoint = env.r2UploadEndpoint?.trim() ?? '';
  const publicBaseUrl = env.r2PublicBaseUrl?.trim().replace(/\/+$/, '') ?? '';

  return {
    id: 'r2',
    async upload(blob, contentType, options) {
      if (!presignEndpoint) {
        throw new Error('مسار توقيع Cloudflare R2 غير مهيأ.');
      }
      const normType = normalizeMimeType(contentType || blob.type) || 'application/octet-stream';
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (options?.authToken) {
        headers.Authorization = `Bearer ${options.authToken}`;
      }

      // Server generates a short-lived presigned PUT URL so R2 secrets never leave the server.
      const signRes = await fetch(presignEndpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          contentType: normType,
          sizeBytes: blob.size,
          folder: options?.folder ?? 'nabd-media',
        }),
      });
      if (!signRes.ok) {
        throw new Error('تعذر الحصول على رابط رفع مؤقت من Cloudflare R2.');
      }
      const signData = (await signRes.json()) as {
        uploadUrl?: string;
        publicUrl?: string;
        objectKey?: string;
      };
      if (!signData.uploadUrl) {
        throw new Error('استجابة رابط الرفع لـ Cloudflare R2 غير مكتملة.');
      }

      const putRes = await fetch(signData.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': normType },
        body: blob,
      });
      if (!putRes.ok) {
        throw new Error('فشل رفع الملف إلى Cloudflare R2.');
      }

      const resolvedPublicUrl =
        signData.publicUrl ||
        (publicBaseUrl && signData.objectKey
          ? `${publicBaseUrl}/${signData.objectKey.replace(/^\/+/, '')}`
          : '');
      if (!resolvedPublicUrl) {
        throw new Error('رابط عرض الملف العام من R2 غير متاح.');
      }

      return {
        mediaUrl: resolvedPublicUrl,
        provider: 'r2',
        mimeType: normType,
        sizeBytes: blob.size,
      };
    },
    getOptimizedUrl(url, options) {
      return getOptimizedMediaUrl(url, options, env);
    },
  };
}

export function getActiveMediaProvider(env: MediaEnvConfig = readMediaEnvConfig()): MediaProvider {
  const providerId = resolveMediaProviderId(env);
  if (providerId === 'cloudinary') return createCloudinaryMediaProvider(env);
  if (providerId === 'r2') return createR2MediaProvider(env);
  return createLocalMediaProvider();
}

export async function uploadMedia(
  blob: Blob,
  contentType: string,
  options: MediaUploadOptions = {}
): Promise<MediaUploadResult> {
  const normType = normalizeMimeType(contentType || blob.type);
  let durationSeconds: number | undefined;
  let kind: 'image' | 'video' | 'audio' = normType.startsWith('video/')
    ? 'video'
    : normType.startsWith('audio/')
      ? 'audio'
      : 'image';

  if (!options.skipValidation) {
    const check = await validateMediaFile(blob, normType);
    if (!check.ok) {
      throw new Error((check as { error?: string }).error ?? 'فشل التحقق من ملف الفيديو');
    }
    kind = check.kind;
    durationSeconds = check.durationSeconds;
  }

  let localThumbDataUrl: string | undefined;
  if (kind === 'video' && options.generateThumbnail !== false) {
    const thumb = await generateVideoThumbnail(blob);
    localThumbDataUrl = thumb?.dataUrl;
  }

  const provider = getActiveMediaProvider();
  try {
    const uploaded = await provider.upload(blob, normType, options);
    return {
      ...uploaded,
      durationSeconds: uploaded.durationSeconds ?? durationSeconds,
      thumbnailUrl: uploaded.thumbnailUrl ?? localThumbDataUrl,
      optimizedUrl: provider.getOptimizedUrl(uploaded.mediaUrl, {
        quality: 'auto',
        width: kind === 'video' ? 1080 : 1280,
      }),
    };
  } catch (primaryErr) {
    // Graceful fallback to local dev upload endpoint when a cloud provider is unavailable
    if (provider.id !== 'local') {
      try {
        const localProvider = createLocalMediaProvider();
        const uploaded = await localProvider.upload(blob, normType, options);
        return {
          ...uploaded,
          durationSeconds,
          thumbnailUrl: localThumbDataUrl,
          optimizedUrl: uploaded.mediaUrl,
        };
      } catch {
        // Proceed to object URL preview fallback if explicitly permitted
      }
    }

    if (options.fallbackToObjectUrl !== false && typeof URL !== 'undefined') {
      const previewUrl = URL.createObjectURL(blob);
      return {
        mediaUrl: previewUrl,
        thumbnailUrl: localThumbDataUrl,
        provider: 'local_preview',
        mimeType: normType,
        sizeBytes: blob.size,
        durationSeconds,
        optimizedUrl: previewUrl,
      };
    }

    throw primaryErr;
  }
}

export async function uploadSharedMediaViaService(
  blob: Blob,
  contentType: string,
  authToken?: string | null
): Promise<string> {
  const result = await uploadMedia(blob, contentType, {
    authToken,
    generateThumbnail: false,
    fallbackToObjectUrl: true,
  });
  return result.mediaUrl;
}
