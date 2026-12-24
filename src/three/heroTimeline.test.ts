import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_SHOTS,
  getShotAtProgress,
  sampleBulbRingIntensities,
  sampleCarouselSpinFactor,
  sampleHeroCameraState,
  sampleHeroTitleVisibility,
  sampleTimeScale,
} from './heroTimeline';

test('HERO_SHOTS covers [0, 1] continuously with five shots', () => {
  assert.equal(HERO_SHOTS.length, 5);
  assert.equal(HERO_SHOTS[0].start, 0);
  assert.equal(HERO_SHOTS[4].end, 1);
  for (let i = 1; i < HERO_SHOTS.length; i++) {
    assert.equal(HERO_SHOTS[i].start, HERO_SHOTS[i - 1].end);
  }
  assert.equal(getShotAtProgress(0.02).id, 1);
  assert.equal(getShotAtProgress(0.25).id, 2);
  assert.equal(getShotAtProgress(0.5).id, 3);
  assert.equal(getShotAtProgress(0.74).id, 4);
  assert.equal(getShotAtProgress(0.99).id, 5);
});

test('sampleBulbRingIntensities ignites rings strictly in sequence from Shot 1 to Shot 3', () => {
  const s1 = sampleBulbRingIntensities(0.08, 1.2);
  assert.ok(s1.heroBulb > 0);
  assert.equal(s1.corniceRing, 0);
  assert.equal(s1.valancePlinthRing, 0);
  assert.equal(s1.domeCupolaRing, 0);

  const s3Early = sampleBulbRingIntensities(0.45, 2.0);
  assert.ok(s3Early.corniceRing > s3Early.valancePlinthRing);
  assert.equal(s3Early.domeCupolaRing, 0);

  const s5 = sampleBulbRingIntensities(1.0, 5.0);
  assert.equal(s5.heroBulb, 1);
  assert.equal(s5.corniceRing, 1);
  assert.equal(s5.valancePlinthRing, 1);
  assert.equal(s5.domeCupolaRing, 1);
  assert.equal(s5.starSpire, 1);
});

test('sampleTimeScale freezes mid-air during Shot 4 and resumes smoothly for Shot 5', () => {
  assert.equal(sampleTimeScale(0.2), 1);
  assert.equal(sampleTimeScale(0.55), 1);
  const frozen = sampleTimeScale(0.74);
  assert.ok(frozen <= 0.05, `expected near-freeze in Shot 4, got ${frozen}`);
  assert.equal(sampleTimeScale(0.95), 1);
});

test('sampleCarouselSpinFactor stays still during Shots 1-2 and turns from Shot 3 onward', () => {
  assert.equal(sampleCarouselSpinFactor(0.1), 0);
  assert.equal(sampleCarouselSpinFactor(0.35), 0);
  assert.ok(sampleCarouselSpinFactor(0.55) > 0.5);
  assert.equal(sampleCarouselSpinFactor(0.9), 1);
});

test('Shot 5 resolves ATHARVA UNIVERSITY above the carousel framing on desktop and mobile', () => {
  const titleHidden = sampleHeroTitleVisibility(0.5);
  assert.equal(titleHidden.opacity, 0);

  const titleShown = sampleHeroTitleVisibility(1.0);
  assert.equal(titleShown.opacity, 1);
  assert.equal(titleShown.controlsOpacity, 1);

  const desktop5 = sampleHeroCameraState(1.0, 1440 / 900);
  const mobile5 = sampleHeroCameraState(1.0, 390 / 844);
  // Look-at target sits well above carousel floor to reserve headroom for the headline above the spire
  assert.ok(desktop5.target.y >= 2.6);
  assert.ok(mobile5.position.z > desktop5.position.z);
  assert.equal(desktop5.campusReveal, 1);
  assert.equal(mobile5.campusReveal, 1);
});
