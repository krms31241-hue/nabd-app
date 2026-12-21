import assert from 'node:assert/strict';
import test from 'node:test';
import { moderateTextContent } from './contentModeration';

test('moderateTextContent blocks insults against Islam as permanent_10y red line', () => {
  const ar = moderateTextContent('يلعن الإسلام والدين');
  assert.equal(ar.allowed, false);
  assert.equal(ar.category, 'islamic_insult');
  assert.equal(ar.severity, 'permanent_10y');

  const en = moderateTextContent('fuck islam and quran');
  assert.equal(en.allowed, false);
  assert.equal(en.category, 'islamic_insult');
  assert.equal(en.severity, 'permanent_10y');
});

test('moderateTextContent blocks profanity, nudity, weapons/drugs, and scam links', () => {
  const prof = moderateTextContent('أنت asshole كبير');
  assert.equal(prof.allowed, false);
  assert.equal(prof.category, 'profanity');
  assert.equal(prof.severity, 'temp_ban');

  const nude = moderateTextContent('صور عارية و video xxx');
  assert.equal(nude.allowed, false);
  assert.equal(nude.category, 'sexual_nudity');

  const weapon = moderateTextContent('بيع سلاح مسدس توصيل فوري');
  assert.equal(weapon.allowed, false);
  assert.equal(weapon.category, 'weapons_drugs');

  const scam = moderateTextContent('اضغط الرابط https://bit.ly/fake-gift');
  assert.equal(scam.allowed, false);
  assert.equal(scam.category, 'scam_link');
});

test('moderateTextContent allows respectful politics, religion, Palestine opinions, and official relief URLs', () => {
  const palestine = moderateTextContent('رأي شخصي محترم حول دعم فلسطين وغزة والعمل الإنساني');
  assert.equal(palestine.allowed, true);
  assert.equal(palestine.isRespectfulOpinion, true);
  assert.equal(palestine.category, null);

  const official = moderateTextContent('التبرع الرسمي عبر https://www.palestinercs.org');
  assert.equal(official.allowed, true);
  assert.equal(official.category, null);

  const normal = moderateTextContent('وصفة رامن لذيذة جداً في 15 دقيقة!');
  assert.equal(normal.allowed, true);
  assert.equal(normal.isRespectfulOpinion, false);
});
