// Move data: every attack both fighters can throw, in frames at 60 fps.
// range is the reach in pixels from the attacker's front edge; damage is
// health points out of 100; knockback is the launch speed in px/s.
export const MOVES = {
  light: {
    name: 'light',
    startup: 5, active: 4, recovery: 9,
    damage: 5, range: 100, height: 120,
    hitstun: 11, blockstun: 8, knockback: 140,
    hitstop: 3, lunge: 60, meterGain: 8,
  },
  heavy: {
    name: 'heavy',
    startup: 11, active: 5, recovery: 17,
    damage: 11, range: 128, height: 130,
    hitstun: 17, blockstun: 12, knockback: 320,
    hitstop: 5, lunge: 120, meterGain: 12,
  },
  special: {
    name: 'special',
    startup: 14, active: 6, recovery: 21,
    damage: 20, range: 165, height: 140,
    hitstun: 25, blockstun: 16, knockback: 480,
    hitstop: 8, lunge: 260, meterCost: 100, meterGain: 0,
  },
};

// Per-fighter flavour: the same frame data, different names and colours for
// the attack arcs the renderer draws.
export const FIGHTER_DEFS = {
  kaito: {
    id: 'kaito',
    name: 'KAITO',
    title: 'Crimson Ronin',
    height: 158,
    primary: '#e33f3f',
    secondary: '#2b2f4a',
    accent: '#ffd166',
    skin: '#f2c9a0',
    weapon: 'katana',
  },
  mira: {
    id: 'mira',
    name: 'MIRA',
    title: 'Storm Dancer',
    height: 146,
    primary: '#17b8a6',
    secondary: '#12303a',
    accent: '#ffd166',
    skin: '#f0c49a',
    weapon: 'fans',
  },
};
