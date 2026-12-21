import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MEDIA_CONSTRAINTS,
  getOptimizedMediaUrl,
  resolveMediaProviderId,
  validateMediaConstraints,
} from './videoService.ts';

test('resolveMediaProviderId falls back to local when cloud vars are missing', () => {
  assert.equal(resolveMediaProviderId({}), 'local');
  assert.equal(resolveMediaProviderId({ provider: 'cloudinary' }), 'local');
  assert.equal(resolveMediaProviderId({ provider: 'r2' }), 'local');
  assert.equal(
    resolveMediaProviderId({
      provider: 'cloudinary',
      cloudinaryCloudName: 'demo-cloud',
      cloudinaryUploadPreset: 'nabd_unsigned',
    }),
    'cloudinary'
  );
  assert.equal(
    resolveMediaProviderId({
      provider: 'r2',
      r2UploadEndpoint: '/api/media/r2-presign',
    }),
    'r2'
  );
});

test('validateMediaConstraints rejects empty, unsupported, oversized, and overly long videos with Arabic errors', () => {
  const emptyRes = validateMediaConstraints({ mimeType: 'video/mp4', sizeBytes: 0 });
  assert.equal(emptyRes.ok, false);
  if (!emptyRes.ok) {
    assert.equal(emptyRes.reason, 'empty');
    assert.match(emptyRes.error, /فارغ/);
  }

  const badMimeRes = validateMediaConstraints({ mimeType: 'application/pdf', sizeBytes: 1024 });
  assert.equal(badMimeRes.ok, false);
  if (!badMimeRes.ok) {
    assert.equal(badMimeRes.reason, 'unsupported_type');
    assert.match(badMimeRes.error, /غير مدعومة/);
  }

  const tooBigRes = validateMediaConstraints({
    mimeType: 'video/mp4',
    sizeBytes: MEDIA_CONSTRAINTS.maxSizeBytes + 1024 * 1024,
    durationSeconds: 10,
  });
  assert.equal(tooBigRes.ok, false);
  if (!tooBigRes.ok) {
    assert.equal(tooBigRes.reason, 'file_too_large');
    assert.match(tooBigRes.error, /20MB/);
  }

  const tooLongRes = validateMediaConstraints({
    mimeType: 'video/mp4',
    sizeBytes: 2 * 1024 * 1024,
    durationSeconds: 45,
  });
  assert.equal(tooLongRes.ok, false);
  if (!tooLongRes.ok) {
    assert.equal(tooLongRes.reason, 'duration_too_long');
    assert.match(tooLongRes.error, /30 ثانية/);
  }

  const validVideo = validateMediaConstraints({
    mimeType: 'video/mp4; codecs="avc1"',
    sizeBytes: 5 * 1024 * 1024,
    durationSeconds: 29.8,
  });
  assert.equal(validVideo.ok, true);
  if (validVideo.ok) {
    assert.equal(validVideo.kind, 'video');
    assert.equal(validVideo.normalizedMime, 'video/mp4');
  }

  const validImage = validateMediaConstraints({
    mimeType: 'image/webp',
    sizeBytes: 500_000,
  });
  assert.equal(validImage.ok, true);
  if (validImage.ok) {
    assert.equal(validImage.kind, 'image');
  }
});

test('getOptimizedMediaUrl applies Cloudinary transforms, video thumbnails, R2 resizing hook, and preserves local URLs', () => {
  const localUrl = '/api/media/abc-123.mp4';
  assert.equal(getOptimizedMediaUrl(localUrl, { width: 640 }), localUrl);

  const cloudVideo = 'https://res.cloudinary.com/demo/video/upload/v123/nabd/clip.mp4';
  assert.equal(
    getOptimizedMediaUrl(cloudVideo, { asThumbnail: true, width: 640, seekSeconds: 1 }),
    'https://res.cloudinary.com/demo/video/upload/f_auto,q_auto,w_640,so_1/v123/nabd/clip.jpg'
  );

  const cloudImg = 'https://res.cloudinary.com/demo/image/upload/v123/nabd/photo.png';
  assert.equal(
    getOptimizedMediaUrl(cloudImg, { width: 720, height: 1280, quality: 82 }),
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_82,w_720,h_1280,c_fill/v123/nabd/photo.png'
  );

  const r2Url = 'https://media.nabd.example/reels/clip.jpg';
  assert.equal(
    getOptimizedMediaUrl(
      r2Url,
      { width: 800, quality: 75 },
      { r2PublicBaseUrl: 'https://media.nabd.example' }
    ),
    'https://media.nabd.example/cdn-cgi/image/width=800,quality=75,format=auto/reels/clip.jpg'
  );
});
