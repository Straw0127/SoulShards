// SOULSHARD — asset manifest. Maps asset keys to files.
// To add art: drop a PNG in the right folder and add its name to a list below.
// To use a real animation spritesheet instead of a single frame, replace the string entry with:
//   'char/swordsman': { src: 'assets/sprites/characters/swordsman_sheet.png', frameW: 48, frameH: 48,
//                       anims: { idle: { row: 0, frames: 4, fps: 6 }, run: { row: 1, frames: 6, fps: 12 },
//                                attack: { row: 2, frames: 5, fps: 14 }, cast: {...}, hurt: {...}, die: {...} } }
// Actors automatically switch from procedural (single-frame) animation to frame animation when anims exist.
(function () {
  const SS = window.SS;
  const M = {};
  const add = (prefix, dir, names) => names.forEach((n) => { M[`${prefix}/${n}`] = `assets/${dir}/${n}.png`; });
  const seq = (p, n) => Array.from({ length: n }, (_, i) => `${p}${String(i).padStart(2, '0')}`);

  const HEROES = ['swordsman', 'berserker', 'knight', 'assassin', 'archer', 'crossbowman', 'mage', 'elementalist',
    'summoner', 'spearman', 'dualblades', 'monk', 'gunner', 'darkwarrior', 'paladin', 'holyknight'];
  add('char', 'sprites/characters', [...HEROES, 'summon_skull']);
  add('portrait', 'portraits', HEROES);
  add('mon', 'sprites/monsters', ['slime_blue', 'bat', 'slime_green', 'goblin', 'dire_wolf', 'skeleton', 'bone_knight', 'hornet_imp',
    'bone_beast', 'fire_imp', 'hooded_cultist', 'rock_golem', 'cave_spider', 'bog_toad', 'raptor', 'frost_golem', 'flame_spirit',
    'shadow_knight', 'frost_wisp', 'mushroom', 'treant', 'slime_green_b', 'slime_blue_b', 'goblin_b', 'hobgoblin', 'gloom_wolf',
    'skeleton_b', 'dark_armor', 'dark_sorcerer', 'shade_ninja', 'ember_goblin', 'bone_golem', 'lesser_demon', 'swamp_orc',
    'skeleton_c', 'wraith', 'tomb_spider', 'banshee', 'zombie', 'shadow_mite', 'lizardman', 'skeleton_lancer', 'ogre', 'harpy',
    'succubus', 'reaper', 'abyss_bat', 'scuttler', 'magma_lizard', 'void_beetle', 'bone_crawler', 'obsidian_golem', 'ice_golem']);
  add('boss', 'sprites/bosses', ['dragon_violet', 'demon_knight', 'golem_a', 'kraken_a', 'angel_a', 'wraith_lord', 'lava_demon',
    'ice_dragon_a', 'clockwork_a', 'dragon_red', 'demon_lord', 'golem_b', 'angel_b', 'kraken_b', 'ice_dragon_b', 'shadow_beast', 'clockwork_b']);
  add('weap', 'sprites/weapons', [...seq('sword_0', 0), 'sword_01', 'sword_02', 'sword_03', 'sword_04', 'sword_05', 'sword_06', 'sword_07', 'sword_08',
    'dagger_01', 'dagger_02', 'dagger_03', 'dagger_04', 'dagger_05', 'dagger_06', 'dagger_07', 'dagger_08',
    'spear_01', 'spear_02', 'spear_03', 'spear_04', 'spear_05', 'spear_06', 'spear_07', 'spear_08', 'spear_09', 'spear_10',
    'bow_01', 'bow_02', 'bow_03', 'crossbow_01', 'crossbow_02', 'blade_01', 'blade_02', 'blade_03',
    'greatsword_01', 'greatsword_02', 'greatsword_03', 'mace_01', 'mace_02', 'mace_03',
    'staff_01', 'staff_02', 'staff_03', 'staff_04', 'staff_05', 'staff_06', 'staff_07', 'staff_08', 'staff_09', 'staff_10', 'staff_11', 'staff_12',
    'knuckle_01', 'knuckle_02', 'knuckle_03', 'knuckle_04', 'gun_01', 'gun_02', 'axe_01', 'axe_02', 'halberd_01', 'halberd_02']);
  add('fx', 'sprites/fx', [...seq('a_', 16), ...seq('b_', 47), 'circle_blue', 'circle_pink', 'circle_violet', 'circle_green', 'mark_alert', 'pillar_blue']);
  add('item', 'sprites/items', ['gear', 'potion_red', 'potion_blue', 'potion_purple', 'soulshard', 'scroll', 'gold', 'gem_green', 'card', 'tome',
    'chest_red', 'exp', 'potion_orange', 'potion_teal', 'potion_pink', 'chest_a', 'chest_b', 'chest_c', 'key', 'ore', 'medal', 'heart', 'pouch', 'gem_cube', 'crystal', 'map']);
  add('icon', 'sprites/icons', seq('icon_', 25));
  add('prop', 'sprites/props', ['tree_green', 'tree_pink', 'tree_frost', 'post', 'bush_snow', 'bush_green', 'rock_moss', 'shrub', 'rocks_purple',
    'boulder', 'rocks_grey', 'crystal_big', 'lantern', 'crystal_cluster', 'crystal_small']);
  add('tile', 'sprites/tiles', ['grass', 'sand', 'stone_violet', 'stone', 'brick', 'tree_round', 'tree_round_b', 'rubble', 'bush_grey', 'bush',
    'stone_pile', 'totem', 'crate', 'brazier', 'fence', 'vase', 'lamp_post', 'altar', 'pillar', 'barrel', 'banner_post', 'torch_a', 'torch_b']);
  add('bg', 'backgrounds', ['forest', 'desert', 'sky', 'crystal', 'volcanic', 'abyss', 'frost', 'celestial', 'graveyard', 'demon']);

  SS.MANIFEST = M;
  SS.HERO_IDS = HEROES;
})();
