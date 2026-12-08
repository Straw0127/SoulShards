// SOULSHARD — talent tree. Three branches; deeper tiers unlock after investing points in the branch.
// Each hero has an independent tree, so builds can differ per hero.
(function () {
  const SS = window.SS;
  const T = (id, name, icon, max, per, stat, desc, tier, extra = {}) => Object.assign({ id, name, icon, max, per, stat, desc, tier }, extra);

  SS.TALENT_TREE = [
    {
      id: 'might', name: 'Might', color: '#ff6a4a', desc: 'Raw offense: attack, crits and speed.',
      nodes: [
        T('atk', 'Brute Force', 'icon/icon_00', 10, 0.05, 'atkPct', (v) => `+${(v * 100).toFixed(0)}% Attack Power`, 0),
        T('critdmg', 'Lethal Edge', 'icon/icon_02', 10, 0.08, 'critDmg', (v) => `+${(v * 100).toFixed(0)}% Critical Damage`, 0),
        T('aspd', 'Flurry', 'icon/icon_04', 8, 0.04, 'aspdPct', (v) => `+${(v * 100).toFixed(0)}% Attack Speed`, 1),
        T('crit', 'Precision', 'icon/icon_07', 8, 0.02, 'crit', (v) => `+${(v * 100).toFixed(0)}% Critical Chance`, 1),
        T('execute', 'Executioner', 'icon/icon_11', 5, 0.08, 'execute', (v) => `+${(v * 100).toFixed(0)}% damage to enemies under 30% HP`, 2),
        T('bossbane', 'Titanbane', 'icon/icon_16', 5, 0.08, 'bossDmg', (v) => `+${(v * 100).toFixed(0)}% damage to bosses`, 2),
        T('overkill', 'Bloodlust', 'icon/icon_20', 3, 0.05, 'killHaste', (v) => `On kill: +${(v * 100).toFixed(0)}% attack speed for 3s (stacks 3x)`, 3, { special: true }),
      ],
    },
    {
      id: 'bulwark', name: 'Bulwark', color: '#5ab0ff', desc: 'Survival: health, defense and recovery.',
      nodes: [
        T('hp', 'Vitality', 'icon/icon_14', 10, 0.06, 'hpPct', (v) => `+${(v * 100).toFixed(0)}% Maximum Health`, 0),
        T('def', 'Iron Skin', 'icon/icon_01', 10, 0.06, 'defPct', (v) => `+${(v * 100).toFixed(0)}% Defense`, 0),
        T('regen', 'Second Wind', 'icon/icon_12', 6, 0.03, 'waveHeal', (v) => `Heal ${(v * 100).toFixed(0)}% HP after each wave`, 1),
        T('lifesteal', 'Leech', 'icon/icon_21', 6, 0.01, 'lifesteal', (v) => `+${(v * 100).toFixed(0)}% Lifesteal`, 1),
        T('evade', 'Fleetfoot', 'icon/icon_17', 5, 0.08, 'evadeCdr', (v) => `-${(v * 100).toFixed(0)}% Evade cooldown`, 2),
        T('potion', 'Alchemist', 'icon/icon_05', 3, 0.1, 'potionHeal', (v) => `Your once-per-stage potion heals +${(v * 100).toFixed(0)}% more HP`, 2),
        T('guardian', 'Last Stand', 'icon/icon_24', 1, 1, 'lastStand', () => 'Once per stage, survive a fatal blow and become invulnerable for 2s', 3, { special: true }),
      ],
    },
    {
      id: 'mastery', name: 'Mastery', color: '#c07aff', desc: 'Skills: damage, cooldowns and elements.',
      nodes: [
        T('skill', 'Spellblade', 'icon/icon_09', 10, 0.06, 'skillDmg', (v) => `+${(v * 100).toFixed(0)}% Skill Damage`, 0),
        T('cdr', 'Quickening', 'icon/icon_18', 8, 0.025, 'cdr', (v) => `-${(v * 100).toFixed(0)}% Skill Cooldowns`, 0),
        T('elem', 'Elemental Attunement', 'icon/icon_06', 8, 0.06, 'elemDmg', (v) => `+${(v * 100).toFixed(0)}% Elemental Damage (burn, chill, shock, poison, bleed)`, 1),
        T('weak', 'Exploit Weakness', 'icon/icon_15', 5, 0.1, 'weakDmg', (v) => `+${(v * 100).toFixed(0)}% damage vs bosses weak to your element`, 1),
        T('qte', 'Battle Instinct', 'icon/icon_19', 5, 0.08, 'qteTime', (v) => `+${(v * 100).toFixed(0)}% time on boss quick-time events`, 2),
        T('counter', 'Riposte', 'icon/icon_23', 5, 0.15, 'counterDmg', (v) => `+${(v * 100).toFixed(0)}% counter-attack damage`, 2),
        T('overdrive', 'Overdrive', 'icon/icon_22', 3, 0.06, 'resetChance', (v) => `${(v * 100).toFixed(0)}% chance a skill instantly refreshes`, 3, { special: true }),
      ],
    },
  ];
  SS.TIER_REQ = [0, 5, 12, 20]; // points in branch needed per tier
  SS.TALENT_BY_ID = {};
  SS.TALENT_TREE.forEach((b) => b.nodes.forEach((n) => { n.branch = b.id; SS.TALENT_BY_ID[n.id] = n; }));
})();
