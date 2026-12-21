import { getCssFilter } from '../data/seedData';
import type { VisualFilter } from '../types/social';

export interface DetectedFaceBox {
  xPct: number;
  yPct: number;
  widthPct: number;
}

interface NativeFaceDetector {
  detect: (source: ImageBitmapSource) => Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
}

declare global {
  interface Window {
    FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => NativeFaceDetector;
  }
}

export async function tryDetectPrimaryFace(
  source: HTMLVideoElement | HTMLImageElement
): Promise<DetectedFaceBox | null> {
  if (typeof window === 'undefined' || !window.FaceDetector) {
    return null;
  }
  try {
    const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
    const faces = await detector.detect(source);
    const first = faces[0];
    if (!first) return null;

    const naturalW =
      source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
    const naturalH =
      source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
    if (!naturalW || !naturalH) return null;

    const box = first.boundingBox;
    return {
      xPct: ((box.x + box.width / 2) / naturalW) * 100,
      yPct: ((box.y + box.height / 2) / naturalH) * 100,
      widthPct: (box.width / naturalW) * 100,
    };
  } catch {
    return null;
  }
}

export async function captureFilteredPhotoBlob(
  video: HTMLVideoElement,
  filter: VisualFilter,
  intensity: number
): Promise<Blob | null> {
  const width = video.videoWidth || 720;
  const height = video.videoHeight || 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.filter = getCssFilter(filter, intensity);
  ctx.drawImage(video, 0, 0, width, height);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.92);
  });
}
