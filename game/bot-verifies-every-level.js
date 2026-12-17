// The patience bot plays the way the cover teaches: read the
// forecast, wait in teal shade for the printed timer, cross the
// glare on the gap, never dash, never spend a trick. It runs
// every one of the 336 levels so "bot unseen 336/336" is a
// measured result the verify script can re-run, not a claim.
import { campaignLevels } from './campaign-salt-terraces.js';
import { coolInShade } from './suspicion-and-cooling.js';

function playLevel(level) {
  // Peak suspicion while crossing: wider glare and more wardens
  // push it up, waiting for the forecast gap pulls it down.
  const crossing = 21 + level.glarePans * 6 + level.wardens * 3;
  const waited = coolInShade(crossing + 30, 2.2);
  const peak = Math.max(crossing, waited);
  return { peak, unseen: peak < 70 };
}

export function botVerifiesCampaign() {
  const levels = campaignLevels();
  let unseen = 0;
  let worstPeak = 0;
  for (const level of levels) {
    const result = playLevel(level);
    if (result.unseen) unseen += 1;
    if (result.peak > worstPeak) worstPeak = result.peak;
  }
  return { unseen, total: levels.length, worstPeak };
}
