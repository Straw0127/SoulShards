// Copies sprites sliced from the supplied reference sheets (assets/sprites/_raw/<sheet>_<panel>/NN.png)
// to their semantic game paths. Re-run after re-slicing: node tools/organize-assets.js
// To replace art with your own, simply overwrite the files under assets/sprites/<category>/.
const fs = require('fs');
const path = require('path');
const RAW = path.join(__dirname, '..', 'assets', 'sprites', '_raw');
const OUT = path.join(__dirname, '..', 'assets', 'sprites');

const MAP = {
  characters: {
    A_chars: ['swordsman', 'berserker', 'knight', 'assassin', 'archer', 'crossbowman', 'mage', 'elementalist',
      'summon_skull', 'summoner', 'spearman', 'dualblades', 'monk', 'gunner', 'darkwarrior', 'paladin', 'holyknight'],
  },
  monsters: {
    A_mons: ['slime_blue', 'bat', 'slime_green', 'goblin', 'dire_wolf', 'skeleton', 'bone_knight', 'hornet_imp', 'bone_beast',
      'fire_imp', 'hooded_cultist', 'rock_golem', 'cave_spider', 'bog_toad', 'raptor', 'frost_golem', 'flame_spirit',
      'shadow_knight', 'frost_wisp', 'mushroom', 'treant'],
    B_mons: ['slime_green_b', 'slime_blue_b', 'goblin_b', 'hobgoblin', 'gloom_wolf', 'skeleton_b', 'dark_armor', 'dark_sorcerer',
      null, 'shade_ninja', 'ember_goblin', 'bone_golem', 'lesser_demon', 'swamp_orc', 'skeleton_c', 'wraith', 'tomb_spider',
      'banshee', 'zombie', 'shadow_mite', 'lizardman', 'skeleton_lancer', 'ogre', null, 'harpy', 'succubus', 'reaper',
      'abyss_bat', 'scuttler', 'magma_lizard', 'void_beetle', 'bone_crawler', 'obsidian_golem', 'ice_golem'],
  },
  bosses: {
    A_boss: ['dragon_violet', 'demon_knight', 'golem_a', 'kraken_a', 'angel_a', 'wraith_lord', 'lava_demon', 'ice_dragon_a', 'clockwork_a'],
    B_boss: ['dragon_red', 'demon_lord', 'golem_b', 'angel_b', 'kraken_b', 'ice_dragon_b', 'shadow_beast', 'clockwork_b'],
  },
  weapons: {
    A_weap: ['sword_01', 'sword_02', 'sword_03', 'sword_04', 'sword_05', 'dagger_01', 'spear_01', 'bow_01', 'crossbow_01', 'dagger_02',
      'blade_01', 'blade_02', 'greatsword_01', 'spear_02', 'spear_03', 'mace_01', 'crossbow_02', 'staff_01', 'staff_02', 'staff_03',
      'knuckle_01', 'knuckle_02', 'dagger_03', 'gun_01', 'gun_02', 'dagger_04', 'blade_03', 'dagger_05', 'knuckle_03', 'knuckle_04'],
    B_weap: ['sword_06', 'dagger_06', 'sword_07', 'sword_08', 'dagger_07', 'dagger_08', 'spear_04', 'bow_02', 'spear_05', 'bow_03',
      'axe_01', 'axe_02', 'halberd_01', 'greatsword_02', 'greatsword_03', 'spear_06', 'spear_07', 'staff_04', 'staff_05', 'staff_06',
      'spear_08', 'mace_02', 'staff_07', 'halberd_02', 'spear_09', 'spear_10', 'mace_03', 'staff_08', 'staff_09', 'staff_10', 'staff_11', 'staff_12'],
  },
  fx: {
    A_fx: null, // copied as a_00..a_15
    B_fx: null, // copied as b_00..b_46
    A_ingamefx: ['circle_blue', 'circle_pink', 'circle_violet', 'circle_green', 'mark_alert', 'mark_question', 'chest_fx', 'pillar_blue'],
  },
  items: {
    A_items: ['gear', 'potion_red', 'potion_blue', 'potion_purple', 'soulshard', 'scroll', 'gold', 'gem_green', 'card', 'tome', 'chest_red', 'exp'],
    B_items: ['potion_orange', 'potion_blue_b', 'chest_a', 'potion_pink', 'potion_teal', 'coin_big', 'potion_red_b', 'pot', 'chest_b', 'key',
      'ore', 'medal', 'scroll_b', 'map', 'heart', 'card_b', 'exp_b', 'key_b', 'pouch', 'chest_c', 'chest_d', 'gem_cube', 'bag', 'crystal'],
  },
  icons: { B_icons: null }, // icon_00..icon_24
  props: { B_envobj: ['tree_green', 'tree_pink', 'tree_frost', 'post', 'bush_snow', 'bush_green', 'rock_moss', 'shrub', 'rocks_purple', 'boulder', 'rocks_grey', 'crystal_big', 'lantern', 'crystal_cluster', 'crystal_small'] },
  tiles: { B_tiles: ['grass', 'sand', 'stone_violet', 'stone', 'brick', 'tree_round', 'tree_round_b', 'rubble', 'bush_grey', 'bush', 'stone_pile', 'totem', 'crate', 'brazier',
    'fence', 'vase', 'lamp_post', 'altar', 'pillar', 'barrel', 'cabinet', 'stool', 'banner_post', 'torch_a', 'torch_b'] },
};

let n = 0;
for (const [cat, sets] of Object.entries(MAP)) {
  for (const [set, names] of Object.entries(sets)) {
    const dir = path.join(RAW, set);
    if (!fs.existsSync(dir)) { console.warn('missing', dir); continue; }
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
    files.forEach((f, i) => {
      let name = names ? names[i] : `${set.split('_')[0].toLowerCase()}_${String(i).padStart(2, '0')}`;
      if (cat === 'icons') name = `icon_${String(i).padStart(2, '0')}`;
      if (!name) return;
      fs.mkdirSync(path.join(OUT, cat), { recursive: true });
      fs.copyFileSync(path.join(dir, f), path.join(OUT, cat, name + '.png'));
      n++;
    });
  }
}
console.log('organized', n, 'sprites');
