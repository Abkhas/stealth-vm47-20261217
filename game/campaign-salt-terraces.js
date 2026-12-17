// The campaign map: forty-two salt terraces, each played at eight
// turns of the noon sun. Every number the cover prints is summed
// from this data, never typed twice, so the sheet cannot lie
// about scale: 42 x 8 = 336 levels, three medals a level.

export const NOON_TURNS = [
  'First Pan', 'Mirror Steps', 'Brine Gate', 'Long Shadow',
  'Bell Turn', 'White Glare', 'East Slide', 'Last Shade',
];

export const TERRACES = [
  'First Pan', 'Mirror Steps', 'Brine Gate', 'Salt Chapel',
  'Warden Stair', 'Pearl Yard', 'Crunch Field', 'Bell Terrace',
  'Teal Basin', 'Amber Shelf', 'Quiet Cistern', 'Gate of Keys',
  'Pan Walker Row', 'Glare Gallery', 'Shade Arcade', 'Noon Court',
  'Rake Yard', 'Visor Walk', 'Hooded Steps', 'Crystal Pan',
  'Evaporator Row', 'Salt Widow', 'Dry Fountain', 'Sun Dial Court',
  'Pebble Yard', 'Decoy Steps', 'Sail Loft', 'Mirror Court',
  'Brine Splash', 'White Stair', 'Teal Vault', 'Amber Vault',
  'Wary Corner', 'Ghost Pan', 'Forecast Steps', 'Almanac Row',
  'Grade Court', 'Unseen Gate', 'Pearl Stair', 'Final Terrace',
  'East Shade', 'Noon Summit',
];

// Twenty kinds of cover the terraces mix: shade pools and salt
// stacks first, then the furniture a noon thief actually uses.
export const COVER_KINDS = [
  'teal shade pool', 'salt stack', 'brine channel', 'evaporator wall',
  'shade sail', 'crystal crust', 'rake cart', 'bell shadow',
  'cistern lip', 'mirror screen', 'pan divider', 'dry fountain',
  'sundial blade', 'chapel awning', 'gate pillar', 'stair shadow',
  'vault arch', 'sail loft', 'crunch-free lane', 'long shadow',
];

// Sixteen warden kinds rotate through the terraces; the cover
// shows four named people, the campaign fields all sixteen.
export const WARDEN_KINDS = [
  'gate warden', 'pan walker', 'glare spotter', 'bell keeper',
  'key carrier', 'rake hand', 'visor guard', 'hooded watcher',
  'cistern keeper', 'stair sentry', 'mirror tender', 'sail rigger',
  'brine bailiff', 'dial reader', 'vault porter', 'summit warden',
];

const MEDALS_PER_LEVEL = 3;

export function campaignLevels() {
  const levels = [];
  TERRACES.forEach((terrace, t) => {
    NOON_TURNS.forEach((turn, n) => {
      levels.push({
        id: t * NOON_TURNS.length + n + 1,
        terrace,
        turn,
        medals: MEDALS_PER_LEVEL,
        // Later turns widen the glare; later terraces add wardens.
        glarePans: 2 + Math.floor(n / 3),
        wardens: 3 + Math.floor(t / 14),
      });
    });
  });
  return levels;
}

export function campaignTotals() {
  const levels = campaignLevels();
  return {
    terraces: TERRACES.length,
    turns: NOON_TURNS.length,
    levels: levels.length,
    medals: levels.reduce((sum, l) => sum + l.medals, 0),
    coverKinds: COVER_KINDS.length,
    wardenKinds: WARDEN_KINDS.length,
  };
}
