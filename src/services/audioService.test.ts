import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  DEMO_AUDIO_TRACKS,
  filterAudioTracks,
  getLicenseMeta,
  isSafeAudioUrl,
  sanitizeAudioTrack,
  toggleFavoriteTrackId,
} from './audioService';
import { MEDIA_CONSTRAINTS, validateMediaConstraints } from './videoService';

describe('audioService catalog filtering and favorites', () => {
  test('filters tracks by trending, original, favorites, tag, and search query', () => {
    const trending = filterAudioTracks(DEMO_AUDIO_TRACKS, { category: 'trending' });
    assert.ok(trending.length >= 3);
    assert.ok(trending[0].usesCount >= trending[1].usesCount);

    const originals = filterAudioTracks(DEMO_AUDIO_TRACKS, { category: 'original' });
    assert.ok(originals.every((t) => t.license === 'original' || t.tags.includes('صوت أصلي')));

    const favs = toggleFavoriteTrackId([], DEMO_AUDIO_TRACKS[0].id);
    assert.deepEqual(favs, [DEMO_AUDIO_TRACKS[0].id]);
    const favFiltered = filterAudioTracks(DEMO_AUDIO_TRACKS, {
      category: 'favorites',
      favoriteIds: favs,
    });
    assert.equal(favFiltered.length, 1);
    assert.equal(favFiltered[0].id, DEMO_AUDIO_TRACKS[0].id);

    assert.deepEqual(toggleFavoriteTrackId(favs, DEMO_AUDIO_TRACKS[0].id), []);

    const rapOnly = filterAudioTracks(DEMO_AUDIO_TRACKS, { category: 'all', tag: 'راب' });
    assert.ok(rapOnly.length >= 1);
    assert.ok(rapOnly.every((t) => t.tags.includes('راب')));

    const searched = filterAudioTracks(DEMO_AUDIO_TRACKS, {
      category: 'all',
      query: 'القاهرة',
    });
    assert.equal(searched.length, 1);
    assert.equal(searched[0].id, 'snd_cairo_rap_beat');
  });

  test('validates safe audio URLs and sanitizes untrusted catalog items', () => {
    assert.equal(isSafeAudioUrl('https://cdn.example.com/beat.mp3'), true);
    assert.equal(isSafeAudioUrl('/api/media/abc-123.mp3'), true);
    assert.equal(isSafeAudioUrl('javascript:alert(1)'), false);
    assert.equal(isSafeAudioUrl('data:text/html,<script>'), false);

    const sanitized = sanitizeAudioTrack({
      id: 'snd_test',
      title: 'مقطع اختبار',
      mood: 'invalid_mood',
      license: 'invalid_license',
      durationSeconds: 999,
      audioUrl: 'javascript:evil()',
      tags: ['ترند', 'not_a_real_tag'],
    });
    assert.ok(sanitized);
    assert.equal(sanitized.mood, 'electronic');
    assert.equal(sanitized.license, 'demo');
    assert.equal(sanitized.durationSeconds, MEDIA_CONSTRAINTS.maxAudioDurationSeconds);
    assert.equal(sanitized.audioUrl, undefined);
    assert.deepEqual(sanitized.tags, ['ترند']);

    assert.equal(getLicenseMeta('royalty_free').shortLabel, 'Royalty-Free');
    assert.equal(getLicenseMeta('original').shortLabel, 'Original');
    assert.equal(getLicenseMeta('demo').shortLabel, 'Demo');
  });
});

describe('videoService short audio upload constraints', () => {
  test('enforces 5MB size limit, 30s duration cap, and supported audio MIME types', () => {
    const valid = validateMediaConstraints({
      mimeType: 'audio/mpeg',
      sizeBytes: 2 * 1024 * 1024,
      durationSeconds: 20,
    });
    assert.equal(valid.ok, true);
    if (valid.ok) assert.equal(valid.kind, 'audio');

    const tooLarge = validateMediaConstraints({
      mimeType: 'audio/mpeg',
      sizeBytes: 6 * 1024 * 1024,
      durationSeconds: 15,
    });
    assert.equal(tooLarge.ok, false);
    if (!tooLarge.ok) assert.equal(tooLarge.reason, 'file_too_large');

    const tooLong = validateMediaConstraints({
      mimeType: 'audio/wav',
      sizeBytes: 1 * 1024 * 1024,
      durationSeconds: 45,
    });
    assert.equal(tooLong.ok, false);
    if (!tooLong.ok) assert.equal(tooLong.reason, 'duration_too_long');

    const badMime = validateMediaConstraints({
      mimeType: 'application/x-msdownload',
      sizeBytes: 1024,
    });
    assert.equal(badMime.ok, false);
    if (!badMime.ok) assert.equal(badMime.reason, 'unsupported_type');
  });
});
