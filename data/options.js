/* LOADOUT OPTIONS per unit (weapon swaps, special weapons). Keyed by the unit id from data/units.js.
   A weapon row is [name, range, A, BS/WS, S, AP, D, keywords]. */
const OPTS = {
  termagants: {
    size: 10,
    pickLabel: 'Weapon (choose 1)',
    def: 'spinefist',
    picks: {
      fleshborer: ['Fleshborer', '18"', '1', '4+', '5', '0', '1', 'Assault'],
      devourer: ['Termagant devourer', '18"', '2', '4+', '4', '0', '1', ''],
      spinefist: ['Termagant spinefist', '12"', '2', '4+', '3', '0', '1', 'Assault, Pistol, Twin-linked']
    },
    specials: {
      Shardlauncher: ['Shardlauncher', '18"', 'D3', '4+', '5', '0', '1', 'Blast, Heavy'],
      'Spike rifle': ['Spike rifle', '24"', '1', '4+', '4', '-1', '1', 'Heavy'],
      Strangleweb: ['Strangleweb', '18"', 'D6', 'N/A', '2', '0', '1', 'Assault, Devastating Wounds, Torrent']
    }
  },

  tyrannofex: {
    size: 1,
    pickLabel: 'Primary Weapon (choose 1)',
    def: 'fleshborer_hive',
    replaceWeapon: 'Fleshborer hive',
    picks: {
      fleshborer_hive: ['Fleshborer hive', '24"', '20', '3+', '5', '0', '1', 'Heavy, Sustained Hits 1, Twin-linked'],
      rupture_cannon: ['Rupture cannon', '48"', '2', '3+', '18', '-4', 'D6+6', 'Heavy'],
      acid_spray: ['Acid spray', '18"', 'D6+6', 'N/A', '6', '-2', '2', 'Torrent']
    },
    pts: {
      fleshborer_hive: 0,
      rupture_cannon: 20,
      acid_spray: 10
    }
  }
};
