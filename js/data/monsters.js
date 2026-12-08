// SOULSHARD — monster bestiary. Values are level-1 baselines; js/game/battle.js scales them by stage.
// behavior: melee | ranged | charger (wind-up dash) | swarm (fast, weak) | tank | caster (AoE telegraph)
//           | bomber (explodes) | healer (heals allies) | flyer (hovering melee) | summoner (calls minions)
// nf: native facing of the art (1 = faces right, -1 = faces left). colors: death-burst palette.
(function () {
  const SS = window.SS;
  const M = (o) => Object.assign({ hp: 60, atk: 8, aspd: 0.8, speed: 38, range: 18, behavior: 'melee', scale: 1, nf: -1, colors: ['#888', '#bbb'], exp: 1, gold: 1 }, o);

  SS.MONSTERS = {
    // --- Verdant Hollow
    slime_green: M({ name: 'Moss Slime', sprite: 'mon/slime_green', hp: 50, atk: 6, speed: 30, behavior: 'swarm', colors: ['#6f6', '#3a3'], nf: 1 }),
    slime_blue: M({ name: 'Dew Slime', sprite: 'mon/slime_blue', hp: 55, atk: 6, speed: 32, behavior: 'swarm', colors: ['#6af', '#36c'], nf: 1 }),
    goblin: M({ name: 'Thicket Goblin', sprite: 'mon/goblin', hp: 70, atk: 9, speed: 46, colors: ['#7c4', '#552'] }),
    mushroom: M({ name: 'Sporecap', sprite: 'mon/mushroom', hp: 80, atk: 7, behavior: 'caster', range: 110, aspd: 0.4, proj: 'fx/b_24', element: 'nature', colors: ['#f8a', '#fff'] }),
    bog_toad: M({ name: 'Bog Toad', sprite: 'mon/bog_toad', hp: 90, atk: 9, behavior: 'charger', colors: ['#9c6', '#563'] }),
    hornet_imp: M({ name: 'Hornet Imp', sprite: 'mon/hornet_imp', hp: 45, atk: 8, speed: 60, behavior: 'flyer', floaty: true, colors: ['#fc4', '#842'] }),
    treant: M({ name: 'Elder Treant', sprite: 'mon/treant', hp: 240, atk: 14, speed: 24, behavior: 'tank', scale: 1.15, colors: ['#6a4', '#432'], exp: 3, gold: 3 }),
    // --- Skyreach Citadel (fallen kingdom)
    skeleton: M({ name: 'Castle Bones', sprite: 'mon/skeleton', hp: 70, atk: 9, colors: ['#ddd', '#999'] }),
    bone_knight: M({ name: 'Bone Sentinel', sprite: 'mon/bone_knight', hp: 150, atk: 12, speed: 30, behavior: 'tank', colors: ['#aab', '#556'], exp: 2, gold: 2 }),
    skeleton_lancer: M({ name: 'Bone Lancer', sprite: 'mon/skeleton_lancer', hp: 80, atk: 11, range: 34, behavior: 'charger', colors: ['#ccc', '#866'] }),
    dark_armor: M({ name: 'Hollow Armor', sprite: 'mon/dark_armor', hp: 180, atk: 13, speed: 28, behavior: 'tank', colors: ['#88a', '#334'], exp: 2, gold: 2 }),
    dark_sorcerer: M({ name: 'Court Sorcerer', sprite: 'mon/dark_sorcerer', hp: 70, atk: 11, behavior: 'ranged', range: 130, proj: 'fx/b_15', element: 'arcane', colors: ['#a6f', '#324'] }),
    harpy: M({ name: 'Spire Harpy', sprite: 'mon/harpy', hp: 60, atk: 9, speed: 62, behavior: 'flyer', floaty: true, colors: ['#f9c', '#a57'] }),
    // --- Sunscar Ruins
    raptor: M({ name: 'Dune Raptor', sprite: 'mon/raptor', hp: 75, atk: 10, speed: 64, behavior: 'charger', colors: ['#9c5', '#563'] }),
    lizardman: M({ name: 'Sand Stalker', sprite: 'mon/lizardman', hp: 90, atk: 11, colors: ['#8a5', '#453'] }),
    scuttler: M({ name: 'Sand Scuttler', sprite: 'mon/scuttler', hp: 50, atk: 8, speed: 58, behavior: 'swarm', colors: ['#cba', '#654'] }),
    hooded_cultist: M({ name: 'Sun Cultist', sprite: 'mon/hooded_cultist', hp: 70, atk: 10, behavior: 'caster', range: 120, aspd: 0.45, proj: 'fx/b_14', element: 'fire', colors: ['#a7f', '#435'] }),
    rock_golem: M({ name: 'Sandstone Golem', sprite: 'mon/rock_golem', hp: 220, atk: 15, speed: 22, behavior: 'tank', colors: ['#cb9', '#765'], exp: 3, gold: 3 }),
    hobgoblin: M({ name: 'Ruin Raider', sprite: 'mon/hobgoblin', hp: 100, atk: 12, colors: ['#8a5', '#542'] }),
    // --- Emberfall Wastes
    fire_imp: M({ name: 'Cinder Imp', sprite: 'mon/fire_imp', hp: 60, atk: 10, speed: 54, behavior: 'bomber', element: 'fire', colors: ['#f63', '#fc4'] }),
    flame_spirit: M({ name: 'Flame Wisp', sprite: 'mon/flame_spirit', hp: 65, atk: 11, behavior: 'ranged', range: 120, proj: 'fx/b_14', element: 'fire', floaty: true, colors: ['#f83', '#fe6'] }),
    ember_goblin: M({ name: 'Ember Goblin', sprite: 'mon/ember_goblin', hp: 80, atk: 11, speed: 48, colors: ['#f64', '#722'] }),
    magma_lizard: M({ name: 'Magma Drake', sprite: 'mon/magma_lizard', hp: 110, atk: 13, behavior: 'charger', element: 'fire', colors: ['#f53', '#a21'] }),
    lesser_demon: M({ name: 'Ash Fiend', sprite: 'mon/lesser_demon', hp: 120, atk: 13, colors: ['#e43', '#611'] }),
    obsidian_golem: M({ name: 'Obsidian Hulk', sprite: 'mon/obsidian_golem', hp: 260, atk: 16, speed: 22, behavior: 'tank', colors: ['#558', '#223'], exp: 3, gold: 3 }),
    // --- Frostfang Peaks
    frost_wisp: M({ name: 'Rime Wisp', sprite: 'mon/frost_wisp', hp: 60, atk: 10, behavior: 'ranged', range: 120, proj: 'fx/a_05', element: 'ice', floaty: true, colors: ['#9df', '#fff'] }),
    dire_wolf: M({ name: 'Frost Wolf', sprite: 'mon/dire_wolf', hp: 85, atk: 12, speed: 66, behavior: 'charger', colors: ['#99c', '#446'] }),
    gloom_wolf: M({ name: 'Howling Warg', sprite: 'mon/gloom_wolf', hp: 90, atk: 12, speed: 66, behavior: 'swarm', colors: ['#88b', '#334'] }),
    ice_golem: M({ name: 'Glacier Golem', sprite: 'mon/ice_golem', hp: 260, atk: 16, speed: 20, behavior: 'tank', element: 'ice', colors: ['#adf', '#58c'], exp: 3, gold: 3 }),
    frost_golem: M({ name: 'Frostbound Brute', sprite: 'mon/frost_golem', hp: 200, atk: 15, speed: 26, behavior: 'tank', colors: ['#cdf', '#68a'], exp: 2, gold: 2 }),
    slime_blue_b: M({ name: 'Slush Slime', sprite: 'mon/slime_blue_b', hp: 70, atk: 9, speed: 30, behavior: 'swarm', colors: ['#8cf', '#47a'], nf: 1 }),
    // --- Gravemoor
    zombie: M({ name: 'Moor Ghoul', sprite: 'mon/zombie', hp: 110, atk: 12, speed: 26, colors: ['#8a7', '#453'] }),
    skeleton_b: M({ name: 'Grave Rattler', sprite: 'mon/skeleton_b', hp: 80, atk: 11, speed: 44, behavior: 'swarm', colors: ['#ddd', '#777'] }),
    wraith: M({ name: 'Wailing Wraith', sprite: 'mon/wraith', hp: 80, atk: 12, behavior: 'caster', range: 120, aspd: 0.45, proj: 'fx/b_31', element: 'dark', floaty: true, colors: ['#a7f', '#435'] }),
    banshee: M({ name: 'Pale Banshee', sprite: 'mon/banshee', hp: 75, atk: 13, behavior: 'ranged', range: 125, proj: 'fx/b_45', element: 'dark', floaty: true, colors: ['#ccd', '#889'] }),
    reaper: M({ name: 'Tomb Reaper', sprite: 'mon/reaper', hp: 140, atk: 15, behavior: 'charger', colors: ['#a6c', '#324'] }),
    bone_beast: M({ name: 'Ossuary Beast', sprite: 'mon/bone_beast', hp: 280, atk: 17, speed: 24, behavior: 'tank', colors: ['#ddc', '#655'], exp: 3, gold: 3 }),
    // --- Prismdeep Caverns
    cave_spider: M({ name: 'Geode Spider', sprite: 'mon/cave_spider', hp: 70, atk: 11, speed: 60, behavior: 'swarm', colors: ['#77a', '#335'] }),
    tomb_spider: M({ name: 'Crystal Weaver', sprite: 'mon/tomb_spider', hp: 90, atk: 12, behavior: 'ranged', range: 110, proj: 'fx/a_02', colors: ['#88b', '#335'] }),
    void_beetle: M({ name: 'Prism Beetle', sprite: 'mon/void_beetle', hp: 120, atk: 13, behavior: 'charger', colors: ['#97c', '#435'] }),
    bat: M({ name: 'Shard Bat', sprite: 'mon/bat', hp: 55, atk: 10, speed: 70, behavior: 'flyer', floaty: true, colors: ['#86c', '#324'], nf: 1 }),
    golem_mini: M({ name: 'Geode Golem', sprite: 'mon/rock_golem', hp: 240, atk: 16, speed: 20, behavior: 'tank', hue: 220, colors: ['#9af', '#446'], exp: 3, gold: 3 }),
    shadow_mite: M({ name: 'Lumen Mite', sprite: 'mon/shadow_mite', hp: 50, atk: 10, speed: 62, behavior: 'bomber', colors: ['#a8f', '#fff'] }),
    // --- The Hollow Abyss
    shade_ninja: M({ name: 'Abyss Shade', sprite: 'mon/shade_ninja', hp: 90, atk: 14, speed: 70, behavior: 'charger', colors: ['#64a', '#213'] }),
    shadow_knight: M({ name: 'Void Templar', sprite: 'mon/shadow_knight', hp: 200, atk: 16, speed: 30, behavior: 'tank', colors: ['#538', '#213'], exp: 2, gold: 2 }),
    abyss_bat: M({ name: 'Rift Horror', sprite: 'mon/abyss_bat', hp: 160, atk: 15, behavior: 'flyer', floaty: true, scale: 0.9, colors: ['#a4f', '#426'], exp: 2, gold: 2 }),
    succubus: M({ name: 'Void Siren', sprite: 'mon/succubus', hp: 90, atk: 14, behavior: 'caster', range: 125, aspd: 0.45, proj: 'fx/b_20', element: 'dark', colors: ['#f6c', '#634'] }),
    dark_sorcerer_b: M({ name: 'Abyss Caller', sprite: 'mon/dark_sorcerer', hp: 90, atk: 13, behavior: 'summoner', range: 120, proj: 'fx/b_20', hue: 40, colors: ['#a6f', '#213'] }),
    bone_crawler: M({ name: 'Rift Crawler', sprite: 'mon/bone_crawler', hp: 300, atk: 18, speed: 26, behavior: 'tank', colors: ['#cb9', '#423'], exp: 3, gold: 3 }),
    // --- Aether Sanctum
    harpy_b: M({ name: 'Sky Warden', sprite: 'mon/harpy', hp: 90, atk: 14, speed: 64, behavior: 'flyer', floaty: true, hue: 180, colors: ['#ffe', '#cca'] }),
    skeleton_c: M({ name: 'Fallen Templar', sprite: 'mon/skeleton_c', hp: 110, atk: 15, colors: ['#eee', '#aa9'] }),
    bone_golem: M({ name: 'Marble Colossus', sprite: 'mon/bone_golem', hp: 300, atk: 18, speed: 22, behavior: 'tank', colors: ['#eee', '#998'], exp: 3, gold: 3 }),
    banshee_b: M({ name: 'Choir Spirit', sprite: 'mon/banshee', hp: 90, atk: 14, behavior: 'healer', range: 120, proj: 'fx/b_19', hue: 30, floaty: true, colors: ['#ffe', '#fd8'] }),
    frost_wisp_b: M({ name: 'Halo Wisp', sprite: 'mon/frost_wisp', hp: 80, atk: 14, behavior: 'ranged', range: 125, proj: 'fx/b_38', element: 'holy', hue: 200, floaty: true, colors: ['#ffd', '#fe8'] }),
    // --- Pandemonium
    lesser_demon_b: M({ name: 'Hellspawn', sprite: 'mon/lesser_demon', hp: 130, atk: 16, speed: 50, behavior: 'swarm', hue: -20, colors: ['#f33', '#400'] }),
    ogre: M({ name: 'Pit Brute', sprite: 'mon/ogre', hp: 340, atk: 20, speed: 24, behavior: 'tank', hue: 300, scale: 0.9, colors: ['#a64', '#422'], exp: 3, gold: 3 }),
    succubus_b: M({ name: 'Hell Siren', sprite: 'mon/succubus', hp: 110, atk: 16, behavior: 'caster', range: 125, aspd: 0.5, proj: 'fx/b_22', element: 'fire', hue: -30, colors: ['#f46', '#622'] }),
    reaper_b: M({ name: 'Soul Harvester', sprite: 'mon/reaper', hp: 160, atk: 18, behavior: 'charger', hue: 120, colors: ['#f44', '#311'] }),
    fire_imp_b: M({ name: 'Brimstone Imp', sprite: 'mon/fire_imp', hp: 80, atk: 15, speed: 56, behavior: 'bomber', hue: -15, colors: ['#f42', '#fc4'] }),
    swamp_orc: M({ name: 'Doom Orc', sprite: 'mon/swamp_orc', hp: 160, atk: 17, hue: 280, colors: ['#a55', '#422'] }),
  };
  for (const [k, m] of Object.entries(SS.MONSTERS)) m.id = k;
})();
