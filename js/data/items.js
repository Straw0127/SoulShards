// SOULSHARD — items: rarities, weapon classes, armor/charm templates, affixes, generation & upgrade rules.
(function () {
  const SS = window.SS;
  const U = SS.U;

  SS.RARITIES = [
    { id: 0, name: 'Common', color: '#b9bccb', mult: 1.0, maxPlus: 5, affixes: 0, costMult: 1 },
    { id: 1, name: 'Uncommon', color: '#5fd35f', mult: 1.25, maxPlus: 10, affixes: 0, costMult: 1.3 },
    { id: 2, name: 'Rare', color: '#4aa3ff', mult: 1.55, maxPlus: 15, affixes: 1, costMult: 1.7 },
    { id: 3, name: 'Epic', color: '#b35cff', mult: 1.95, maxPlus: 20, affixes: 1, costMult: 2.3 },
    { id: 4, name: 'Legendary', color: '#ffae2b', mult: 2.45, maxPlus: 25, affixes: 2, costMult: 3.2 },
    { id: 5, name: 'Mythic', color: '#ff4d5e', mult: 3.1, maxPlus: 30, affixes: 3, costMult: 4.5 },
  ];

  // Weapon classes: stat profile + icon pool + attack feel
  SS.WEAPON_CLASSES = {
    sword: { name: 'Sword', atk: 1.0, aspd: 1.0, crit: 0.08, critDmg: 0, icons: ['sword_01', 'sword_02', 'sword_03', 'sword_04', 'sword_05', 'sword_06', 'sword_07', 'sword_08'] },
    greatsword: { name: 'Greatsword', atk: 1.38, aspd: 0.8, crit: 0.06, critDmg: 0.15, icons: ['greatsword_01', 'greatsword_02', 'greatsword_03'] },
    axe: { name: 'Axe', atk: 1.3, aspd: 0.86, crit: 0.1, critDmg: 0.25, icons: ['axe_01', 'axe_02', 'halberd_01', 'halberd_02'] },
    dagger: { name: 'Dagger', atk: 0.78, aspd: 1.3, crit: 0.18, critDmg: 0.2, icons: ['dagger_01', 'dagger_02', 'dagger_03', 'dagger_04', 'dagger_05', 'dagger_06', 'dagger_07', 'dagger_08'] },
    blades: { name: 'Twin Blades', atk: 0.82, aspd: 1.25, crit: 0.12, critDmg: 0.1, icons: ['blade_01', 'blade_02', 'blade_03'] },
    spear: { name: 'Spear', atk: 1.1, aspd: 0.95, crit: 0.08, critDmg: 0.1, icons: ['spear_01', 'spear_02', 'spear_03', 'spear_04', 'spear_05', 'spear_06', 'spear_07', 'spear_08', 'spear_09', 'spear_10'] },
    bow: { name: 'Bow', atk: 0.96, aspd: 1.05, crit: 0.1, critDmg: 0.1, icons: ['bow_01', 'bow_02', 'bow_03'] },
    crossbow: { name: 'Crossbow', atk: 1.25, aspd: 0.82, crit: 0.1, critDmg: 0.15, icons: ['crossbow_01', 'crossbow_02'] },
    staff: { name: 'Staff', atk: 1.12, aspd: 0.92, crit: 0.06, critDmg: 0, skill: 0.1, icons: ['staff_01', 'staff_02', 'staff_03', 'staff_04', 'staff_05', 'staff_06', 'staff_07', 'staff_08', 'staff_09', 'staff_10', 'staff_11', 'staff_12'] },
    knuckle: { name: 'Knuckles', atk: 0.82, aspd: 1.3, crit: 0.1, critDmg: 0.1, icons: ['knuckle_01', 'knuckle_02', 'knuckle_03', 'knuckle_04'] },
    gun: { name: 'Gun', atk: 0.92, aspd: 1.15, crit: 0.1, critDmg: 0.1, icons: ['gun_01', 'gun_02'] },
    mace: { name: 'Mace', atk: 1.15, aspd: 0.9, crit: 0.07, critDmg: 0.1, icons: ['mace_01', 'mace_02', 'mace_03'] },
  };

  const NOUNS = {
    sword: ['Blade', 'Longsword', 'Saber', 'Edge'], greatsword: ['Greatsword', 'Claymore', 'Zweihander'], axe: ['Axe', 'Cleaver', 'Halberd'],
    dagger: ['Dagger', 'Dirk', 'Stiletto', 'Kris'], blades: ['Twinfangs', 'Kodachi Pair', 'Twin Sabers'], spear: ['Spear', 'Lance', 'Glaive', 'Pike'],
    bow: ['Longbow', 'Shortbow', 'Warbow'], crossbow: ['Crossbow', 'Arbalest', 'Repeater'], staff: ['Staff', 'Rod', 'Scepter', 'Wand'],
    knuckle: ['Knuckles', 'Fists', 'Gauntlets'], gun: ['Pistol', 'Hand-cannon', 'Blunderbuss'], mace: ['Mace', 'Warhammer', 'Morningstar'],
  };
  const ADJ = [
    ['Mossy', 'Thornwood', 'Verdant', 'Sylvan'], ['Aurelian', 'Royal', 'Sentinel\'s', 'Gilded'], ['Sunscar', 'Dune', 'Pharaoh\'s', 'Sandglass'],
    ['Emberforged', 'Molten', 'Cinder', 'Magmaheart'], ['Frostbitten', 'Rimefang', 'Glacial', 'Snowfall'], ['Gravebound', 'Haunted', 'Wailing', 'Tombward'],
    ['Prismatic', 'Crystalline', 'Shardlight', 'Geode'], ['Voidtouched', 'Abyssal', 'Umbral', 'Starless'], ['Seraphic', 'Halo', 'Celestial', 'Dawnsworn'],
    ['Infernal', 'Doombrand', 'Hellforged', 'Soulreaver'],
  ];
  const RARE_PREFIX = ['', '', '', 'Exalted ', 'Ancient ', 'Mythic '];

  // Affixes (rolled on Rare+). value scales with rarity.
  SS.AFFIXES = {
    burn: { name: 'Ignite', desc: (v) => `${U.pct(v)} chance to burn on hit`, base: 0.08, color: '#ff8040' },
    frost: { name: 'Frostbite', desc: (v) => `${U.pct(v)} chance to chill (slow) on hit`, base: 0.1, color: '#9fe6ff' },
    shock: { name: 'Arc', desc: (v) => `${U.pct(v)} chance to chain lightning on hit`, base: 0.07, color: '#c0f0ff' },
    vamp: { name: 'Vampiric', desc: (v) => `${U.pct(v, 1)} lifesteal`, base: 0.02, color: '#ff4060' },
    swift: { name: 'Swift', desc: (v) => `+${U.pct(v)} attack speed`, base: 0.06, color: '#a0ffa0' },
    keen: { name: 'Keen', desc: (v) => `+${U.pct(v)} crit chance`, base: 0.04, color: '#ffe060' },
    brutal: { name: 'Brutal', desc: (v) => `+${U.pct(v)} crit damage`, base: 0.12, color: '#ff9060' },
    arcane: { name: 'Arcane', desc: (v) => `+${U.pct(v)} skill damage`, base: 0.07, color: '#c080ff' },
    haste: { name: 'Hasted', desc: (v) => `-${U.pct(v)} skill cooldowns`, base: 0.04, color: '#80d0ff' },
    giant: { name: 'Giantslayer', desc: (v) => `+${U.pct(v)} damage to bosses`, base: 0.08, color: '#ffb0b0' },
    echo: { name: 'Echo', desc: (v) => `${U.pct(v)} chance to strike twice`, base: 0.06, color: '#e0e0ff' },
    fortune: { name: 'Fortune', desc: (v) => `+${U.pct(v)} gold found`, base: 0.1, color: '#ffd040' },
    stout: { name: 'Stout', desc: (v) => `+${U.pct(v)} max HP`, base: 0.06, color: '#80ff80' },
  };
  const WEAPON_AFFIXES = ['burn', 'frost', 'shock', 'vamp', 'swift', 'keen', 'brutal', 'arcane', 'echo', 'giant'];
  const ARMOR_AFFIXES = ['stout', 'vamp', 'haste', 'fortune'];
  const CHARM_AFFIXES = ['keen', 'brutal', 'arcane', 'haste', 'giant', 'fortune', 'swift'];

  SS.ARMOR_NAMES = ['Mail', 'Cuirass', 'Robes', 'Brigandine', 'Plate', 'Vestments', 'Hauberk'];
  SS.CHARM_TYPES = [
    { id: 'ring', name: 'Ring', icon: 'item/medal', stat: 'crit', base: 0.03 },
    { id: 'amulet', name: 'Amulet', icon: 'item/gem_green', stat: 'critDmg', base: 0.12 },
    { id: 'sigil', name: 'Sigil', icon: 'item/gem_cube', stat: 'skillDmg', base: 0.08 },
    { id: 'heart', name: 'Heartstone', icon: 'item/heart', stat: 'hpPct', base: 0.06 },
    { id: 'tome', name: 'Grimoire', icon: 'item/tome', stat: 'cdr', base: 0.04 },
  ];
  const ARMOR_ICONS = ['icon/icon_01', 'icon/icon_10', 'icon/icon_13', 'icon/icon_16'];

  // Level scale shared with enemies: item power tracks the stage it dropped on.
  SS.levelScale = (L) => Math.pow(1.036, L - 1) * (1 + 0.02 * (L - 1));
  SS.itemScale = (ilvl) => Math.pow(1.033, ilvl - 1) * (1 + 0.016 * (ilvl - 1));

  const Items = (SS.Items = {
    rollRarity(luck = 0, floor = 0) {
      const w = [52, 28, 13, 5.2, 1.5, 0.3].map((v, i) => (i >= 3 ? v * (1 + luck) : v));
      for (let i = 0; i < floor; i++) w[i] = 0;
      return U.weighted(w.map((v, i) => [i, v]));
    },
    weapon(cls, rarity, ilvl, worldIdx = 0) {
      const C = SS.WEAPON_CLASSES[cls];
      const R = SS.RARITIES[rarity];
      const icon = 'weap/' + U.pick(C.icons);
      const name = `${RARE_PREFIX[rarity]}${U.pick(ADJ[worldIdx % ADJ.length])} ${U.pick(NOUNS[cls])}`;
      const it = { uid: U.uid(), type: 'weapon', cls, name, icon, rarity, ilvl, plus: 0, world: worldIdx,
        atk: Math.round(10 * C.atk * R.mult * U.rand(0.95, 1.08) * 100) / 100, aspd: C.aspd, crit: C.crit, critDmg: C.critDmg, skill: C.skill || 0, affixes: [] };
      this._rollAffixes(it, WEAPON_AFFIXES, R.affixes);
      return it;
    },
    armor(rarity, ilvl, worldIdx = 0) {
      const R = SS.RARITIES[rarity];
      const it = { uid: U.uid(), type: 'armor', name: `${RARE_PREFIX[rarity]}${U.pick(ADJ[worldIdx % ADJ.length])} ${U.pick(SS.ARMOR_NAMES)}`,
        icon: U.pick(ARMOR_ICONS), rarity, ilvl, plus: 0, world: worldIdx,
        hp: Math.round(120 * R.mult * U.rand(0.95, 1.08)), def: Math.round(6 * R.mult * U.rand(0.95, 1.08) * 10) / 10, affixes: [] };
      this._rollAffixes(it, ARMOR_AFFIXES, R.affixes);
      return it;
    },
    charm(rarity, ilvl, worldIdx = 0) {
      const R = SS.RARITIES[rarity]; const T = U.pick(SS.CHARM_TYPES);
      const it = { uid: U.uid(), type: 'charm', charm: T.id, name: `${RARE_PREFIX[rarity]}${U.pick(ADJ[worldIdx % ADJ.length])} ${T.name}`,
        icon: T.icon, rarity, ilvl, plus: 0, world: worldIdx, stat: T.stat, value: Math.round(T.base * R.mult * 1000) / 1000, affixes: [] };
      this._rollAffixes(it, CHARM_AFFIXES, R.affixes);
      return it;
    },
    _rollAffixes(it, pool, n) {
      const bag = pool.slice();
      for (let i = 0; i < n && bag.length; i++) {
        const k = bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
        const A = SS.AFFIXES[k];
        it.affixes.push({ k, v: Math.round(A.base * (1 + (it.rarity - 2) * 0.45) * U.rand(0.85, 1.15) * 1000) / 1000 });
      }
    },
    // Upgrades: +7% of base per level, multiplicative with ilvl scaling
    plusMult: (plus) => 1 + 0.07 * plus + 0.0012 * plus * plus,
    // Final stat values of an item (for stat calc + UI)
    stats(it) {
      const sc = SS.itemScale(it.ilvl) * this.plusMult(it.plus);
      if (it.type === 'weapon') return { atk: it.atk * sc, aspd: it.aspd, crit: it.crit, critDmg: it.critDmg, skill: it.skill };
      if (it.type === 'armor') return { hp: it.hp * sc, def: it.def * sc };
      return { [it.stat]: it.value * (1 + 0.04 * it.plus) };
    },
    // Rough single-number power for sorting/compare
    power(it) {
      const s = this.stats(it);
      if (it.type === 'weapon') return s.atk * s.aspd * (1 + s.crit * 0.6) * (1 + it.affixes.length * 0.08);
      if (it.type === 'armor') return s.hp / 10 + s.def * 2;
      return Object.values(s)[0] * 1000 * SS.itemScale(it.ilvl) ** 0.3 + it.affixes.length * 20;
    },
    upgradeCost(it) {
      const R = SS.RARITIES[it.rarity]; const p = it.plus + 1;
      return {
        gold: Math.round(40 * Math.pow(p, 1.55) * R.costMult * Math.pow(SS.itemScale(it.ilvl), 0.55)),
        ore: Math.ceil(p * 0.9 * (1 + it.rarity * 0.35)),
        shards: p > 10 ? Math.ceil((p - 10) * (1 + it.rarity * 0.25)) : 0,
      };
    },
    salvageValue(it) {
      return { gold: Math.round(15 * SS.RARITIES[it.rarity].costMult * Math.pow(SS.itemScale(it.ilvl), 0.5) * (1 + it.plus * 0.3)), ore: 1 + it.rarity * 2 + Math.floor(it.plus / 2) };
    },
    canEquip(hero, it) {
      if (it.type !== 'weapon') return true;
      return hero.weapons.includes(it.cls);
    },
    affixSum(items, key) {
      let s = 0;
      for (const it of items) if (it) for (const a of it.affixes) if (a.k === key) s += a.v * (1 + it.plus * 0.02);
      return s;
    },
  });
})();
