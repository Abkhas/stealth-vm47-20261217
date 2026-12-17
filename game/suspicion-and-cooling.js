// Suspicion is a number with printed rules. Standing in a red
// cone fills it fast, amber glare fills it slowly, teal shade
// drains it, and crunching salt is heard even when unseen.
// Peaking at 70-99% is a near miss: the warden goes WARY and
// hunts a ghost instead of you. At 100% you are caught at noon.

export const NEAR_MISS_LOW = 70;
export const CAUGHT_AT = 100;
// Shade cooling is linear and honest: 82% reaches 18% in 4.6s,
// the exact pair the cover and the WAIT IN SHADE move print.
const SHADE_COOL_PER_SECOND = (82 - 18) / 4.6;

export function coolInShade(start, seconds) {
  const cooled = start - SHADE_COOL_PER_SECOND * seconds;
  return Math.max(0, Math.round(cooled));
}

export function suspicionRate({ inCone, inGlare, inShade, crunching, distance }) {
  let rate = 0;
  if (inCone) rate += 46;
  if (inGlare) rate += 38;
  if (crunching) rate += 22;
  if (inShade) rate -= SHADE_COOL_PER_SECOND;
  // Closer wardens read you faster; distance is board-relative.
  if (inCone && distance < 0.25) rate += 18;
  return rate;
}

export function applySuspicion(warden, rate, dt) {
  const before = warden.suspicion;
  warden.suspicion = Math.max(0, Math.min(CAUGHT_AT, before + rate * dt));
  if (warden.suspicion >= CAUGHT_AT) return 'caught';
  const peaked = before >= NEAR_MISS_LOW && rate < 0 && warden.state !== 'wary';
  if (peaked) {
    warden.state = 'wary';
    warden.timer = 6;
    return 'near-miss';
  }
  return null;
}
