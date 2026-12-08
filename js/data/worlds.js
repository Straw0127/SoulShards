// SOULSHARD — the 10 worlds: lore, visual theme (backgrounds, palette, weather, lighting, grading),
// music, enemy rosters and boss line-ups. js/game/stages.js turns these into 20 levels each.
(function () {
  const SS = window.SS;

  const W = (o) => Object.assign({ levels: 20 }, o);
  SS.WORLDS = [
    W({
      id: 'verdant', name: 'Verdant Hollow', subtitle: 'World I', element: 'nature', color: '#6fdc6a',
      lore: 'An ancient forest where the first Soulshard fell. Its roots have begun to drink the shard\'s corruption.',
      theme: {
        sky: ['#6fb8f0', '#a8dcff', '#e4fbe6'], sun: { x: 380, y: 40, r: 10, color: '#fff8d0', glow: 'rgba(255,240,180,0.7)' },
        vista: 'bg/forest', vistaAlpha: 0.95, haze: '#cfeede', hazeBottom: 0.45, fog: '#cfe8d0',
        layers: [
          { type: 'mountains', y: 128, amp: 40, color: '#7aa6c0', rim: '#a8c8dc', f: 0.1 },
          { type: 'trees', y: 150, h: [22, 40], kinds: ['pine', 'pine', 'round'], color: '#3f7a5a', rim: '#5a9a70', f: 0.28 },
          { type: 'trees', y: 160, h: [30, 54], kinds: ['round', 'pine'], color: '#24502f', rim: '#3d7a48', f: 0.5, fill: true },
        ],
        ground: { tile: 'grass', tint: '#b4e89a', tintAmt: 0.2, base: '#3b6a2a', decals: 60, decalColors: ['rgba(255,255,200,0.18)', 'rgba(20,50,10,0.25)', 'rgba(255,150,200,0.35)'] },
        props: ['prop/tree_green', 'prop/bush_green', 'prop/rock_moss', 'prop/shrub', 'tile/tree_round', 'tile/bush', 'prop/tree_green'],
        weather: { kind: 'leaf', count: 30, colors: ['#8fd16a', '#c8e070', '#f0a050'], vx: [-20, 10], vy: [12, 26], size: [2, 3], sway: 18 },
        ambient: null, grade: { color: '#ffe8a0', alpha: 0.18 }, edge: '#e8ffd0',
      },
      music: { tempo: 104, root: 62, scale: 'major', prog: [0, 3, 4, 0], lead: 'triangle', pad: 'square', drums: 0.5 },
      roster: ['slime_green', 'slime_blue', 'goblin', 'hornet_imp', 'mushroom', 'bog_toad'], elites: ['treant', 'bog_toad'],
      bosses: { signature: 'thornheart', lieutenants: ['mycelia', 'elder_treant'] },
    }),
    W({
      id: 'skyreach', name: 'Skyreach Citadel', subtitle: 'World II', element: 'storm', color: '#8fb0ff',
      lore: 'The floating capital of fallen Aurel. Its guardians still patrol, loyal to a king who died a century ago.',
      theme: {
        sky: ['#5a7fd6', '#9cbcff', '#ffe4f0'], sun: { x: 90, y: 50, r: 8, color: '#fffbe8', glow: 'rgba(255,230,240,0.6)' },
        vista: 'bg/sky', vistaAlpha: 0.95, haze: '#d8e0ff', fog: '#dfe4ff',
        layers: [
          { type: 'clouds', y: 110, color: '#ffffff', rim: '#fff', n: 10, f: 0.06 },
          { type: 'castle', y: 152, h: [28, 64], color: '#7f86b8', rim: '#d6d8ff', window: '#ffe08a', f: 0.22 },
          { type: 'islands', y: 130, color: '#6a70a8', rim: '#9fe08a', f: 0.4, temple: true },
        ],
        ground: { tile: 'stone', tint: '#c8c8ff', tintAmt: 0.25, base: '#6a6a8a', decals: 40 },
        props: ['tile/pillar', 'tile/lamp_post', 'tile/banner_post', 'prop/tree_pink', 'tile/vase', 'tile/fence', 'tile/pillar'],
        weather: { kind: 'leaf', count: 26, colors: ['#ffb0d8', '#ffd0e8', '#fff'], vx: [10, 30], vy: [10, 20], size: [2, 3], sway: 14 },
        ambient: null, grade: { color: '#ffd0f0', alpha: 0.14 }, edge: '#ffffff', propLights: { 'tile/lamp_post': { r: 24, color: 'rgba(255,230,150,0.8)', i: 0.6 } },
      },
      music: { tempo: 112, root: 65, scale: 'lydian', prog: [0, 4, 5, 3], lead: 'square', pad: 'triangle', drums: 0.6 },
      roster: ['skeleton', 'harpy', 'skeleton_lancer', 'dark_sorcerer', 'bone_knight'], elites: ['dark_armor', 'bone_knight'],
      bosses: { signature: 'brass_sentinel', lieutenants: ['warden_bones', 'clockwork_warden'] },
    }),
    W({
      id: 'sunscar', name: 'Sunscar Ruins', subtitle: 'World III', element: 'fire', color: '#ffc060',
      lore: 'A buried empire that worshipped the sun until the sun answered. Its titans still guard the sand-choked halls.',
      theme: {
        sky: ['#f0a45e', '#ffd08a', '#fff0c8'], sun: { x: 330, y: 52, r: 16, color: '#fff6d0', glow: 'rgba(255,200,120,0.8)' },
        vista: 'bg/desert', vistaAlpha: 0.9, haze: '#ffd8a0', fog: '#f6d6a0',
        layers: [
          { type: 'dunes', y: 140, amp: 14, color: '#d9a066', rim: '#f6cd90', n: 3, f: 0.12 },
          { type: 'ruins', y: 152, h: [20, 50], color: '#a66e45', rim: '#d39a6a', f: 0.3 },
          { type: 'hills', y: 160, amp: 8, color: '#b97d4a', rim: '#d9a066', f: 0.5 },
        ],
        ground: { tile: 'sand', tint: '#ffe0a0', tintAmt: 0.2, base: '#c49560', decals: 50, decalColors: ['rgba(255,240,200,0.25)', 'rgba(120,70,30,0.2)'] },
        props: ['tile/rubble', 'tile/pillar', 'tile/totem', 'prop/boulder', 'prop/rocks_grey', 'tile/torch_a', 'tile/vase'],
        weather: { kind: 'streak', count: 40, colors: ['rgba(255,220,160,0.6)', 'rgba(230,180,120,0.5)'], vx: [140, 220], vy: [4, 14], size: [1, 3], sway: 4 },
        ambient: null, grade: { color: '#ff9a40', alpha: 0.2 }, edge: '#fff0c8', propLights: { 'tile/torch_a': { r: 22, color: 'rgba(255,170,80,0.8)', i: 0.6 } },
      },
      music: { tempo: 96, root: 62, scale: 'harmonic', prog: [0, 5, 4, 0], lead: 'sawtooth', pad: 'square', drums: 0.55 },
      roster: ['scuttler', 'raptor', 'lizardman', 'hooded_cultist', 'hobgoblin'], elites: ['rock_golem'],
      bosses: { signature: 'obelisk_titan', lieutenants: ['raptor_alpha', 'sand_wyrm'] },
    }),
    W({
      id: 'emberfall', name: 'Emberfall Wastes', subtitle: 'World IV', element: 'fire', color: '#ff6a3a',
      lore: 'A land of rivers of fire, where the Molten King forges an army from obsidian and rage.',
      theme: {
        sky: ['#1c060c', '#5a1418', '#ff6a2a'], vista: 'bg/volcanic', vistaAlpha: 0.92, haze: '#ff6a30', hazeTop: 0.05, hazeBottom: 0.35, fog: '#6a2018', fogAmt: 0.5,
        layers: [
          { type: 'volcano', y: 130, color: '#341216', rim: '#ff6a2a', glow: '#ffb040', f: 0.1 },
          { type: 'spikes', y: 155, h: [10, 34], color: '#220a0e', rim: '#ff5020', f: 0.32 },
        ],
        ground: { tile: 'stone', tint: '#ff7050', tintAmt: 0.5, base: '#3a1a18', decals: 40, cracks: '#ff8a30', decalColors: ['rgba(255,120,40,0.35)', 'rgba(0,0,0,0.3)'] },
        props: ['prop/rocks_grey', 'prop/boulder', 'tile/brazier', 'tile/torch_b', 'tile/rubble', 'tile/brazier'],
        weather: { kind: 'glow', count: 40, colors: ['rgba(255,140,40,0.8)', 'rgba(255,200,80,0.8)'], vx: [-10, 10], vy: [-40, -16], size: [1, 2], sway: 10, add: true },
        ambient: '#a07070', grade: { color: '#ff4010', alpha: 0.18 }, edge: '#ff9050',
        propLights: { 'tile/brazier': { r: 40, color: 'rgba(255,140,60,0.9)', i: 0.9 }, 'tile/torch_b': { r: 26, color: 'rgba(255,150,60,0.9)', i: 0.8 } },
      },
      music: { tempo: 128, root: 57, scale: 'phrygian', prog: [0, 1, 0, 5], lead: 'sawtooth', pad: 'square', drums: 0.85 },
      roster: ['fire_imp', 'ember_goblin', 'flame_spirit', 'magma_lizard', 'lesser_demon'], elites: ['obsidian_golem'],
      bosses: { signature: 'pyrexis', lieutenants: ['flame_lord', 'cinderwing'] },
    }),
    W({
      id: 'frostfang', name: 'Frostfang Peaks', subtitle: 'World V', element: 'ice', color: '#9fdcff',
      lore: 'The roof of the world, where a sleeping wyrm dreams in blizzards and the wolves hunt in silence.',
      theme: {
        sky: ['#7ea2d8', '#c4d8ff', '#f2f8ff'], aurora: ['#80ffd0', '#a080ff'], vista: 'bg/frost', vistaAlpha: 0.95, haze: '#e8f2ff', fog: '#e8f0ff',
        layers: [
          { type: 'mountains', y: 125, amp: 50, color: '#a9bfe4', rim: '#ffffff', snow: '#ffffff', f: 0.1 },
          { type: 'mountains', y: 145, amp: 30, color: '#8299c6', rim: '#e8f0ff', snow: '#f4f8ff', f: 0.25 },
          { type: 'trees', y: 160, h: [20, 40], kinds: ['pine'], color: '#4f6390', rim: '#ffffff', f: 0.48, fill: true },
        ],
        ground: { tile: 'stone_violet', tint: '#e6f0ff', tintAmt: 0.6, tintMode: 'screen', base: '#c8d8f0', decals: 50, decalColors: ['rgba(255,255,255,0.5)', 'rgba(120,150,200,0.2)'] },
        props: ['prop/tree_frost', 'prop/bush_snow', 'prop/rocks_grey', 'prop/crystal_small', 'prop/tree_frost', 'prop/boulder'],
        weather: { kind: 'dot', count: 70, colors: ['#ffffff', '#e0f0ff'], vx: [-30, -8], vy: [22, 48], size: [1, 2], sway: 12 },
        ambient: null, grade: { color: '#a0c8ff', alpha: 0.2 }, edge: '#ffffff',
      },
      music: { tempo: 92, root: 64, scale: 'dorian', prog: [0, 5, 3, 4], lead: 'triangle', pad: 'sine', drums: 0.4 },
      roster: ['slime_blue_b', 'gloom_wolf', 'frost_wisp', 'dire_wolf', 'frost_golem'], elites: ['ice_golem', 'frost_golem'],
      bosses: { signature: 'glacivar', lieutenants: ['frost_brute', 'rimeclaw'] },
    }),
    W({
      id: 'gravemoor', name: 'Gravemoor', subtitle: 'World VI', element: 'dark', color: '#a080ff',
      lore: 'A marsh of endless graves under an eternal moon. The Hollow King counts every soul that sinks here.',
      theme: {
        sky: ['#0b0a1c', '#25203e', '#463f66'], stars: true, sun: { x: 360, y: 42, r: 13, color: '#e8e8ff', glow: 'rgba(200,200,255,0.6)' },
        vista: 'bg/graveyard', vistaAlpha: 0.9, haze: '#2a2648', hazeBottom: 0.4, fog: '#4a4670', fogAmt: 0.6,
        layers: [
          { type: 'hills', y: 140, amp: 12, color: '#1c1a32', rim: '#3a3658', f: 0.1 },
          { type: 'tombs', y: 152, color: '#16142a', rim: '#3a3656', f: 0.3 },
          { type: 'trees', y: 162, h: [26, 50], kinds: ['dead'], color: '#0e0c1c', f: 0.5, gap: [20, 50] },
        ],
        ground: { tile: 'stone', tint: '#6a6090', tintAmt: 0.55, base: '#2a2640', decals: 40, decalColors: ['rgba(200,200,255,0.15)', 'rgba(0,0,0,0.3)'] },
        props: ['prop/lantern', 'prop/post', 'prop/rocks_grey', 'tile/totem', 'tile/lamp_post', 'tile/stone_pile', 'prop/lantern'],
        weather: { kind: 'fog', count: 18, colors: ['rgba(180,180,255,0.9)'], vx: [6, 16], vy: [0, 0], size: [40, 80], sway: 2 },
        ambient: '#5a5684', grade: { color: '#6040a0', alpha: 0.2 }, edge: '#8a86c0',
        propLights: { 'prop/lantern': { r: 34, color: 'rgba(160,255,200,0.9)', i: 0.9 }, 'tile/lamp_post': { r: 30, color: 'rgba(255,220,140,0.9)', i: 0.8 } },
      },
      music: { tempo: 84, root: 57, scale: 'harmonic', prog: [0, 5, 3, 4], lead: 'triangle', pad: 'sine', drums: 0.35, arp: true },
      roster: ['skeleton_b', 'zombie', 'wraith', 'banshee', 'reaper'], elites: ['bone_beast'],
      bosses: { signature: 'hollow_king', lieutenants: ['tomb_reaper', 'ossuary'] },
    }),
    W({
      id: 'prismdeep', name: 'Prismdeep Caverns', subtitle: 'World VII', element: 'arcane', color: '#b07aff',
      lore: 'Caverns grown from Soulshard crystal. Every surface reflects you — and some reflections move on their own.',
      theme: {
        sky: ['#080620', '#191450', '#3a2a80'], vista: 'bg/crystal', vistaAlpha: 0.95, haze: '#2a2060', hazeBottom: 0.3, fog: '#3a2a80', fogAmt: 0.5,
        layers: [
          { type: 'spires', y: 145, h: [40, 100], color: '#1c1440', rim: '#8a6aff', f: 0.12 },
          { type: 'spires', y: 158, h: [16, 56], color: '#120c2c', rim: '#d090ff', f: 0.34 },
        ],
        ground: { tile: 'stone_violet', tint: '#8070ff', tintAmt: 0.5, base: '#2a2050', decals: 40, cracks: '#b090ff', decalColors: ['rgba(180,140,255,0.35)', 'rgba(0,0,0,0.3)'] },
        props: ['prop/crystal_big', 'prop/crystal_cluster', 'prop/crystal_small', 'prop/rocks_purple', 'prop/crystal_cluster'],
        weather: { kind: 'glow', count: 34, colors: ['rgba(180,140,255,0.9)', 'rgba(120,220,255,0.9)'], vx: [-6, 6], vy: [-8, 8], size: [1, 2], sway: 6, add: true },
        ambient: '#6a5aa8', grade: { color: '#8060ff', alpha: 0.2 }, edge: '#c0a0ff',
        propLights: { 'prop/crystal_big': { r: 44, color: 'rgba(190,140,255,0.9)', i: 0.9 }, 'prop/crystal_cluster': { r: 30, color: 'rgba(140,200,255,0.9)', i: 0.8 }, 'prop/crystal_small': { r: 20, color: 'rgba(200,160,255,0.9)', i: 0.7 } },
      },
      music: { tempo: 100, root: 61, scale: 'lydian', prog: [0, 2, 5, 4], lead: 'sine', pad: 'triangle', drums: 0.45 },
      roster: ['cave_spider', 'bat', 'shadow_mite', 'tomb_spider', 'void_beetle'], elites: ['golem_mini'],
      bosses: { signature: 'oculith', lieutenants: ['prism_eye', 'geode_golem'] },
    }),
    W({
      id: 'abyss', name: 'The Hollow Abyss', subtitle: 'World VIII', element: 'dark', color: '#8a40d0',
      lore: 'The wound beneath the world, held shut by chains older than the gods. Something below is pulling.',
      theme: {
        sky: ['#04020a', '#170a2a', '#3a1050'], stars: true, vista: 'bg/abyss', vistaAlpha: 0.9, haze: '#20083a', hazeBottom: 0.35, fog: '#2a0c44', fogAmt: 0.55,
        layers: [
          { type: 'chains', y: 0, color: '#120820', rim: '#6a30a0', f: 0.08 },
          { type: 'spires', y: 156, h: [20, 70], color: '#0c0618', rim: '#8a40e0', f: 0.28 },
        ],
        ground: { tile: 'stone', tint: '#5030a0', tintAmt: 0.6, base: '#1a1030', decals: 40, cracks: '#c050ff', decalColors: ['rgba(180,80,255,0.3)', 'rgba(0,0,0,0.4)'] },
        props: ['prop/rocks_purple', 'prop/crystal_cluster', 'prop/post', 'tile/totem', 'prop/crystal_small'],
        weather: { kind: 'glow', count: 40, colors: ['rgba(170,80,255,0.9)', 'rgba(255,80,200,0.7)'], vx: [-8, 8], vy: [-30, -10], size: [1, 2], sway: 8, add: true },
        ambient: '#4a3a6a', grade: { color: '#6020a0', alpha: 0.24 }, edge: '#a060ff',
        propLights: { 'prop/crystal_cluster': { r: 30, color: 'rgba(190,90,255,0.9)', i: 0.8 }, 'prop/crystal_small': { r: 18, color: 'rgba(190,90,255,0.9)', i: 0.6 } },
      },
      music: { tempo: 116, root: 55, scale: 'phrygian', prog: [0, 1, 6, 0], lead: 'sawtooth', pad: 'square', drums: 0.75 },
      roster: ['shade_ninja', 'succubus', 'dark_sorcerer_b', 'abyss_bat'], elites: ['shadow_knight', 'bone_crawler'],
      bosses: { signature: 'vorrath', lieutenants: ['abyss_knight', 'rift_horror'] },
    }),
    W({
      id: 'aether', name: 'Aether Sanctum', subtitle: 'World IX', element: 'holy', color: '#ffe680',
      lore: 'The floating sanctum of the Choir. Its angels decided long ago that mortals with Soulshards must be purged.',
      theme: {
        sky: ['#ffd49a', '#fff2d6', '#e6f2ff'], rays: '#fff6c0', sun: { x: 240, y: 30, r: 14, color: '#fffbe8', glow: 'rgba(255,240,190,0.9)' },
        vista: 'bg/celestial', vistaAlpha: 0.95, haze: '#fff4e0', fog: '#fff4e0',
        layers: [
          { type: 'clouds', y: 120, color: '#ffffff', n: 12, f: 0.05 },
          { type: 'islands', y: 128, color: '#c8cce8', rim: '#ffffff', temple: true, f: 0.2 },
          { type: 'clouds', y: 165, color: '#f4f6ff', rim: '#fff', n: 16, spread: 6, f: 0.42 },
        ],
        ground: { tile: 'stone', tint: '#fff4d8', tintAmt: 0.45, tintMode: 'screen', base: '#d8d4e8', decals: 40, decalColors: ['rgba(255,240,180,0.35)', 'rgba(150,140,190,0.2)'] },
        props: ['tile/pillar', 'tile/altar', 'tile/lamp_post', 'tile/vase', 'prop/tree_pink', 'tile/pillar'],
        weather: { kind: 'glow', count: 30, colors: ['rgba(255,240,170,0.9)', 'rgba(255,255,255,0.9)'], vx: [-6, 6], vy: [-14, -4], size: [1, 2], sway: 10, add: true },
        ambient: null, grade: { color: '#fff0c0', alpha: 0.22 }, edge: '#ffffff',
      },
      music: { tempo: 108, root: 67, scale: 'major', prog: [0, 4, 5, 3], lead: 'sine', pad: 'triangle', drums: 0.5 },
      roster: ['harpy_b', 'skeleton_c', 'frost_wisp_b', 'banshee_b'], elites: ['bone_golem'],
      bosses: { signature: 'aurelion', lieutenants: ['choir_warden', 'sanctum_guardian'] },
    }),
    W({
      id: 'pandemonium', name: 'Pandemonium', subtitle: 'World X', element: 'fire', color: '#ff3a3a',
      lore: 'The throne of Malzeroth, who shattered the Soul Crystal to feed on what spilled. All shards lead here.',
      theme: {
        sky: ['#140204', '#4a080e', '#c02818'], vista: 'bg/demon', vistaAlpha: 0.92, haze: '#ff3020', hazeTop: 0.05, hazeBottom: 0.3, fog: '#5a1010', fogAmt: 0.55,
        layers: [
          { type: 'spikes', y: 140, h: [30, 84], color: '#2a0508', rim: '#ff3020', f: 0.1 },
          { type: 'castle', y: 152, h: [30, 70], color: '#1c0306', window: '#ff6030', rim: '#ff3020', f: 0.26 },
          { type: 'spikes', y: 162, h: [8, 28], color: '#140204', rim: '#ff2010', f: 0.48 },
        ],
        ground: { tile: 'brick', tint: '#ff3828', tintAmt: 0.5, base: '#2a0a0a', decals: 40, cracks: '#ff5020', decalColors: ['rgba(255,80,30,0.3)', 'rgba(0,0,0,0.4)'] },
        props: ['tile/brazier', 'tile/torch_b', 'tile/totem', 'prop/rocks_grey', 'tile/banner_post', 'tile/brazier'],
        weather: { kind: 'glow', count: 46, colors: ['rgba(255,90,40,0.9)', 'rgba(255,180,80,0.8)', 'rgba(120,120,120,0.6)'], vx: [-10, 14], vy: [-36, -10], size: [1, 2], sway: 12, add: true },
        ambient: '#8a4a4a', grade: { color: '#ff2000', alpha: 0.2 }, edge: '#ff6040',
        propLights: { 'tile/brazier': { r: 44, color: 'rgba(255,110,50,0.95)', i: 1 }, 'tile/torch_b': { r: 28, color: 'rgba(255,130,60,0.9)', i: 0.8 } },
      },
      music: { tempo: 138, root: 52, scale: 'harmonic', prog: [0, 1, 4, 0], lead: 'sawtooth', pad: 'square', drums: 0.95 },
      roster: ['lesser_demon_b', 'fire_imp_b', 'succubus_b', 'reaper_b', 'swamp_orc'], elites: ['ogre'],
      bosses: { signature: 'malzeroth', lieutenants: ['hell_commander', 'hellwyrm', 'abyss_tyrant'] },
    }),
  ];
  // each theme pulls its generated environment set (trees, rocks, plants...) from js/core/propgen.js
  SS.WORLDS.forEach((w) => { w.theme.gen = w.theme.gen || w.id; });

  SS.MUSIC = {
    menu: { tempo: 84, root: 62, scale: 'dorian', prog: [0, 5, 3, 4], lead: 'triangle', pad: 'sine', drums: 0.25 },
    boss: { tempo: 150, root: 57, scale: 'harmonic', prog: [0, 5, 1, 4], lead: 'sawtooth', pad: 'square', drums: 1 },
    final: { tempo: 160, root: 52, scale: 'phrygian', prog: [0, 1, 0, 6], lead: 'sawtooth', pad: 'sawtooth', drums: 1 },
    victory: { tempo: 120, root: 64, scale: 'major', prog: [0, 3, 4, 0], lead: 'square', pad: 'triangle', drums: 0.5 },
  };
})();
