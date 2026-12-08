// SOULSHARD — hero roster. 16 original heroes, each with a combat identity, stats, weapon proficiencies
// and exactly three active skills. Skill `type` maps to a handler in js/game/skills.js; all numbers
// here are data so heroes can be tuned or added without touching engine code.
//
// Stat notes: atk/hp/def are level-1 values before gear. aspd = basic attacks per second.
// range = basic attack reach in game px. style = attack animation. proj = basic attack projectile.
(function () {
  const SS = window.SS;

  const H = (o) => Object.assign({
    def: 8, crit: 0.06, critDmg: 1.5, speed: 62, aspd: 1.0, range: 26, style: 'melee', element: 'physical',
    hitFx: 'slash', trail: '#cfe8ff', scale: 1, growth: { hp: 1, atk: 1 },
  }, o);

  SS.HEROES = [
    H({
      id: 'swordsman', name: 'Kael Ashford', title: 'The Dawnblade', cls: 'Swordsman', color: '#4a7dff',
      lore: 'A wandering swordsman who carries the last shard of a shattered sunrise. Calm, steady, and impossible to rattle.',
      role: 'Balanced melee', strengths: 'Reliable damage, mobility, strong AoE finisher', weaknesses: 'No sustain or defensive skill',
      hp: 420, atk: 22, def: 10, aspd: 1.15, range: 28, weapons: ['sword', 'greatsword'], trail: '#9fd0ff',
      skills: [
        { id: 'crescent', name: 'Crescent Slash', type: 'cleave', cd: 5, power: 2.4, radius: 52, arc: 2.6, knock: 50, icon: 'fx/a_01', color: '#5aa0ff', sfx: 'slash',
          desc: 'A wide crescent of steel that strikes every enemy in front and knocks them back.' },
        { id: 'galedash', name: 'Gale Dash', type: 'dash', cd: 9, power: 3.0, dist: 130, width: 26, icon: 'fx/a_07', color: '#7fd4ff', sfx: 'whoosh', invuln: true,
          desc: 'Dash through the enemy line, cutting everything in the path. Invulnerable while dashing.' },
        { id: 'dawnbreaker', name: 'Dawnbreaker', type: 'nova', cd: 18, power: 1.5, hits: 5, interval: 0.12, radius: 78, knock: 30, icon: 'fx/b_19', color: '#ffd36a', sfx: 'holy', fx: 'fx/b_19', shake: 0.5,
          desc: 'Unleash five radiant blade-storms around you in rapid succession.' },
      ],
    }),
    H({
      id: 'berserker', name: 'Ragna Emberfang', title: 'The Red Tempest', cls: 'Berserker', color: '#ff4a3a', style: 'heavy',
      lore: 'Raised in the ash-pits of the Emberfall, Ragna fights hotter the more she bleeds. Loud, fearless, grins at danger.',
      role: 'Glass-cannon bruiser', strengths: 'Huge damage, lifesteal frenzy, spin-to-win AoE', weaknesses: 'Low defense; frenzy costs health',
      hp: 460, atk: 27, def: 5, aspd: 0.9, range: 30, crit: 0.08, critDmg: 1.7, weapons: ['axe', 'greatsword'], trail: '#ff7a4a', element: 'fire',
      skills: [
        { id: 'rend', name: 'Rending Cleave', type: 'cleave', cd: 6, power: 3.0, radius: 50, arc: 2.2, knock: 40, bleed: 0.6, icon: 'fx/b_39', color: '#ff5040', sfx: 'heavy', shake: 0.35,
          desc: 'A brutal overhead cleave that makes enemies bleed for extra damage over time.' },
        { id: 'frenzy', name: 'Blood Frenzy', type: 'buff', cd: 20, dur: 8, hpCost: 0.1, buffs: { aspd: 0.6, atk: 0.25, lifesteal: 0.12 }, icon: 'fx/b_22', color: '#ff2a2a', sfx: 'buff', aura: '#ff3030',
          desc: 'Sacrifice 10% HP to enter a frenzy: +60% attack speed, +25% attack, 12% lifesteal for 8s.' },
        { id: 'cyclone', name: 'Cyclone of Ruin', type: 'whirl', cd: 16, dur: 3, power: 0.9, interval: 0.22, radius: 46, icon: 'fx/b_02', color: '#ff8a5a', sfx: 'whoosh',
          desc: 'Spin into a blade cyclone for 3s, shredding everything nearby while advancing.' },
      ],
    }),
    H({
      id: 'knight', name: 'Cedric Valemont', title: 'Shield of Aurel', cls: 'Knight', color: '#e8c25a',
      lore: 'The last sworn knight of the fallen kingdom of Aurel. Proper, protective, and quietly stubborn.',
      role: 'Tank / control', strengths: 'Highest defense, stuns, damage shield', weaknesses: 'Lower damage output',
      hp: 560, atk: 18, def: 18, aspd: 0.95, range: 26, weapons: ['sword', 'mace'], trail: '#ffe7a0',
      skills: [
        { id: 'bash', name: 'Shield Bash', type: 'cleave', cd: 7, power: 1.9, radius: 40, arc: 1.6, knock: 70, cc: { stun: 1.6 }, icon: 'icon/icon_01', color: '#ffd36a', sfx: 'heavy',
          desc: 'Slam your shield forward, stunning enemies in front for 1.6s.' },
        { id: 'bulwark', name: 'Bulwark', type: 'shield', cd: 18, dur: 6, absorb: 0.35, buffs: { dmgReduce: 0.4 }, taunt: true, icon: 'fx/b_34', color: '#ffe9a0', sfx: 'shield',
          desc: 'Raise a barrier absorbing 35% max HP and reduce damage taken by 40% for 6s. Taunts nearby foes.' },
        { id: 'charge', name: 'Judgment Charge', type: 'dash', cd: 14, power: 2.6, dist: 150, width: 30, knockAll: 90, endCc: { stun: 1.2 }, icon: 'fx/b_46', color: '#ffc04a', sfx: 'heavy', invuln: true, shake: 0.4,
          desc: 'Charge forward, bowling over every enemy in your path and stunning them on impact.' },
      ],
    }),
    H({
      id: 'assassin', name: 'Nyx', title: 'Veil of the Hollow Moon', cls: 'Assassin', color: '#9a5cff', style: 'dual',
      lore: 'Nobody knows Nyx\'s real name. A shadow for hire who only takes contracts on monsters. Dry humour, few words.',
      role: 'Single-target burst', strengths: 'Executes, crits, evasive', weaknesses: 'Fragile, weak vs large groups',
      hp: 360, atk: 24, def: 6, aspd: 1.45, range: 24, crit: 0.18, critDmg: 1.8, speed: 78, weapons: ['dagger', 'blades'], trail: '#c08aff', element: 'dark',
      skills: [
        { id: 'shadowstep', name: 'Shadowstep', type: 'execute', cd: 6, power: 4.2, execBonus: 1.0, execAt: 0.35, teleport: true, icon: 'fx/b_20', color: '#a060ff', sfx: 'dark',
          desc: 'Blink behind the strongest nearby enemy and strike for heavy damage (+100% vs targets under 35% HP).' },
        { id: 'venomfan', name: 'Venom Fan', type: 'projectile', cd: 8, power: 1.3, count: 5, spread: 0.7, speed: 260, pierce: 1, poison: 0.5, proj: 'fx/b_23', icon: 'fx/b_24', color: '#7dff6a', sfx: 'arrow',
          desc: 'Throw a fan of five poisoned knives that pierce and poison.' },
        { id: 'veil', name: 'Night Veil', type: 'buff', cd: 20, dur: 6, buffs: { crit: 0.4, critDmg: 0.5 }, stealth: 1.5, icon: 'fx/b_36', color: '#7a50ff', sfx: 'dark', aura: '#6a3aff',
          desc: 'Vanish for 1.5s (enemies lose you) and gain +40% crit chance and +50% crit damage for 6s.' },
      ],
    }),
    H({
      id: 'archer', name: 'Sylwen Leafwhisper', title: 'Warden of the Hollow', cls: 'Archer', color: '#5fd35f', style: 'ranged',
      lore: 'A forest warden who hears the trees speak. Gentle until her grove is threatened.',
      role: 'Long-range DPS', strengths: 'Longest range, kiting, piercing', weaknesses: 'Weak when swarmed',
      hp: 360, atk: 21, def: 6, aspd: 1.2, range: 150, weapons: ['bow'], proj: 'arrow', trail: '#b8ff9a', element: 'nature',
      skills: [
        { id: 'pierce', name: 'Piercing Arrow', type: 'projectile', cd: 5, power: 3.4, count: 1, speed: 420, pierce: 99, width: 10, proj: 'fx/a_07', icon: 'fx/a_00', color: '#9affb0', sfx: 'arrow',
          desc: 'A charged arrow that pierces every enemy in a line.' },
        { id: 'rain', name: 'Arrow Rain', type: 'rain', cd: 12, power: 0.75, count: 14, dur: 1.8, radius: 52, cc: { slow: 0.5, dur: 2 }, drop: 'arrow', icon: 'fx/b_32', color: '#c8ffa0', sfx: 'arrow',
          desc: 'Call down a storm of arrows on the largest group, slowing them.' },
        { id: 'barrage', name: 'Verdant Barrage', type: 'buff', cd: 16, dur: 5, buffs: { aspd: 1.0 }, multishot: 3, icon: 'fx/b_25', color: '#6aff8a', sfx: 'buff', aura: '#60ff80',
          desc: 'For 5s: +100% attack speed and every basic attack fires three arrows.' },
      ],
    }),
    H({
      id: 'crossbowman', name: 'Bram Hollister', title: 'The Siegebreaker', cls: 'Crossbow Hunter', color: '#c88a4a', style: 'ranged',
      lore: 'A monster-hunter with a crossbow bigger than his ego — which is saying something. Loves traps, hates paperwork.',
      role: 'Heavy ranged / control', strengths: 'Explosive bolts, traps, burst AoE', weaknesses: 'Slow attack speed',
      hp: 400, atk: 30, def: 8, aspd: 0.75, range: 140, weapons: ['crossbow', 'bow'], proj: 'bolt', trail: '#ffcf8a',
      skills: [
        { id: 'boombolt', name: 'Explosive Bolt', type: 'projectile', cd: 6, power: 3.0, count: 1, speed: 340, explode: 42, knock: 50, proj: 'fx/a_09', icon: 'fx/a_11', color: '#ff9a40', sfx: 'explosion', shake: 0.4,
          desc: 'Fire a bolt that explodes on impact, damaging and knocking back nearby enemies.' },
        { id: 'snare', name: 'Snare Trap', type: 'trap', cd: 10, power: 1.6, radius: 40, dur: 0.3, ticks: 1, cc: { root: 2.5 }, icon: 'fx/circle_green', color: '#8aff6a', sfx: 'equip', fx: 'fx/circle_green',
          desc: 'Spring a trap under the enemy pack, rooting them in place for 2.5s.' },
        { id: 'siege', name: 'Siege Barrage', type: 'rain', cd: 16, power: 2.4, count: 6, dur: 1.4, radius: 60, explode: 30, drop: 'bolt', icon: 'fx/b_21', color: '#ff7a30', sfx: 'explosion', shake: 0.3,
          desc: 'Launch six heavy bolts into the air that rain down as explosions.' },
      ],
    }),
    H({
      id: 'mage', name: 'Lumi Azuria', title: 'Starlit Prodigy', cls: 'Mage', color: '#4a9bff', style: 'cast',
      lore: 'An academy prodigy who skipped three grades and graduation. Cheerful, curious, slightly dangerous.',
      role: 'Arcane AoE caster', strengths: 'Massive AoE, freeze control', weaknesses: 'Fragile; slow casts',
      hp: 340, atk: 24, def: 5, aspd: 0.9, range: 135, weapons: ['staff'], proj: 'fx/a_12', trail: '#8ab8ff', element: 'arcane', hitFx: 'magic',
      skills: [
        { id: 'orb', name: 'Arcane Orb', type: 'projectile', cd: 5, power: 2.6, count: 1, speed: 150, pierce: 99, size: 1.4, tick: 0.25, explode: 40, proj: 'fx/a_12', icon: 'fx/b_45', color: '#7ab0ff', sfx: 'magic',
          desc: 'A slow orb of arcane force that damages everything it passes, then detonates.' },
        { id: 'frostnova', name: 'Frost Nova', type: 'nova', cd: 12, power: 1.6, radius: 76, cc: { freeze: 2.2 }, icon: 'fx/a_04', color: '#9fe6ff', sfx: 'ice', fx: 'fx/b_13',
          desc: 'Freeze every enemy around you solid for 2.2s.' },
        { id: 'starfall', name: 'Starfall', type: 'rain', cd: 20, power: 2.2, count: 10, dur: 2.0, radius: 90, explode: 28, drop: 'star', icon: 'fx/b_29', color: '#c8a0ff', sfx: 'magic', shake: 0.25,
          desc: 'Call ten falling stars down across the battlefield.' },
      ],
    }),
    H({
      id: 'elementalist', name: 'Vespera', title: 'Tempest Weaver', cls: 'Elementalist', color: '#b060ff', style: 'cast',
      lore: 'Vespera bargained with fire, ice and storm and somehow got the better deal. Proud, theatrical, brilliant.',
      role: 'Elemental damage over time', strengths: 'Chains, burning zones, sustained beam', weaknesses: 'Low burst on single targets',
      hp: 350, atk: 22, def: 6, aspd: 1.0, range: 130, weapons: ['staff'], proj: 'fx/b_15', trail: '#d08aff', element: 'storm', hitFx: 'magic',
      skills: [
        { id: 'chain', name: 'Chain Lightning', type: 'chain', cd: 5, power: 2.3, bounces: 6, falloff: 0.85, range: 90, icon: 'fx/b_23', color: '#9ff4ff', sfx: 'thunder',
          desc: 'Lightning arcs between up to six enemies.' },
        { id: 'inferno', name: 'Inferno Field', type: 'trap', cd: 12, power: 0.55, radius: 56, dur: 4, ticks: 13, burn: 0.4, icon: 'fx/b_10', color: '#ff7a30', sfx: 'fire', fx: 'fx/b_10',
          desc: 'Ignite the ground for 4s, burning everything standing in it.' },
        { id: 'tempest', name: 'Tempest Beam', type: 'beam', cd: 16, power: 0.55, dur: 1.6, ticks: 14, length: 220, width: 18, icon: 'fx/b_28', color: '#c070ff', sfx: 'thunder',
          desc: 'Channel a storm beam that tears through a whole line of enemies.' },
      ],
    }),
    H({
      id: 'summoner', name: 'Morrigan Pale', title: 'Keeper of Lost Souls', cls: 'Summoner', color: '#c0b0ff', style: 'cast',
      lore: 'She talks to the dead, and the dead talk back — usually to complain. Soft-spoken, unsettlingly kind.',
      role: 'Summoner / sustain', strengths: 'Army of minions, soul-drain healing', weaknesses: 'Weak personal damage',
      hp: 380, atk: 18, def: 7, aspd: 0.95, range: 120, weapons: ['staff'], proj: 'fx/b_31', trail: '#b6a0ff', element: 'dark', hitFx: 'magic',
      skills: [
        { id: 'bonecall', name: 'Raise Bonecallers', type: 'summon', cd: 10, count: 2, dur: 14, minion: 'skull', power: 0.7, icon: 'fx/circle_violet', color: '#c8b0ff', sfx: 'summon',
          desc: 'Raise two skeletal Bonecallers that fight for 14s.' },
        { id: 'siphon', name: 'Soul Siphon', type: 'projectile', cd: 6, power: 1.9, count: 3, spread: 0.5, speed: 200, homing: 4, heal: 0.3, proj: 'fx/b_31', icon: 'fx/b_31', color: '#a080ff', sfx: 'dark',
          desc: 'Release three homing souls; heal for 30% of the damage they deal.' },
        { id: 'legion', name: 'Legion of the Pale', type: 'summon', cd: 24, count: 5, dur: 10, minion: 'skull', power: 0.8, empower: 0.5, icon: 'fx/circle_pink', color: '#ff9adf', sfx: 'summon',
          desc: 'Summon five Bonecallers and empower all minions with +50% damage.' },
      ],
    }),
    H({
      id: 'spearman', name: 'Doran Steelwind', title: 'The Long Reach', cls: 'Spearman', color: '#e0a040', style: 'thrust',
      lore: 'A former border guard who held a mountain pass alone for three days. Patient and plain-spoken.',
      role: 'Reach & lines', strengths: 'Long melee reach, line attacks, leap engage', weaknesses: 'Weak in close swarms behind him',
      hp: 430, atk: 23, def: 10, aspd: 1.0, range: 46, weapons: ['spear'], trail: '#ffd08a',
      skills: [
        { id: 'thrust', name: 'Piercing Thrust', type: 'beam', cd: 5, power: 2.8, dur: 0.12, ticks: 1, length: 110, width: 16, knock: 50, icon: 'fx/b_16', color: '#ffe0a0', sfx: 'slash', instant: true,
          desc: 'A lightning-fast thrust that pierces every enemy in a long line.' },
        { id: 'dragonleap', name: 'Dragon Leap', type: 'leap', cd: 10, power: 3.4, radius: 52, cc: { stun: 1.0 }, icon: 'fx/b_46', color: '#ffb040', sfx: 'heavy', shake: 0.45,
          desc: 'Leap onto the enemy pack and crash down, stunning everyone nearby.' },
        { id: 'hundred', name: 'Hundred Spears', type: 'barrage', cd: 15, power: 0.55, hits: 14, interval: 0.07, radius: 70, line: true, icon: 'fx/b_23', color: '#fff0c0', sfx: 'slash',
          desc: 'Fourteen rapid thrusts that hit every enemy in front of you.' },
      ],
    }),
    H({
      id: 'dualblades', name: 'Shiro Vale', title: 'The Twin Fang', cls: 'Dual Blades', color: '#d0d0ff', style: 'dual',
      lore: 'Twin swords, twin personalities — polite, then terrifying. Trained by a sword-saint who vanished.',
      role: 'Rapid multi-hit', strengths: 'Highest attack speed, combo damage', weaknesses: 'Short reach; low single-hit damage',
      hp: 390, atk: 18, def: 8, aspd: 1.75, range: 24, crit: 0.12, speed: 72, weapons: ['blades', 'dagger'], trail: '#e6d0ff',
      skills: [
        { id: 'twinfang', name: 'Twin Fang', type: 'barrage', cd: 4, power: 0.9, hits: 6, interval: 0.07, radius: 36, icon: 'fx/b_39', color: '#ff70a0', sfx: 'slash',
          desc: 'A six-hit flurry on enemies in front.' },
        { id: 'phantom', name: 'Phantom Dance', type: 'dash', cd: 10, power: 1.6, dist: 110, width: 26, repeats: 3, icon: 'fx/b_33', color: '#a0c0ff', sfx: 'whoosh', invuln: true,
          desc: 'Dash back and forth three times through the enemy line, invulnerable.' },
        { id: 'tempest', name: 'Blade Tempest', type: 'whirl', cd: 16, dur: 2.5, power: 0.62, interval: 0.14, radius: 44, icon: 'fx/b_17', color: '#c0d8ff', sfx: 'whoosh',
          desc: 'Become a storm of blades for 2.5s, hitting rapidly all around you.' },
      ],
    }),
    H({
      id: 'monk', name: 'Tenzo', title: 'The Quiet Storm', cls: 'Monk', color: '#ffb060', style: 'fist',
      lore: 'A temple monk who left his mountain to see if his fists could beat a dragon. Still checking.',
      role: 'Combo brawler / self-sustain', strengths: 'Self-heal, launches, fast combos', weaknesses: 'Very short range',
      hp: 450, atk: 20, def: 11, aspd: 1.6, range: 20, speed: 74, weapons: ['knuckle', 'staff'], trail: '#ffd890',
      skills: [
        { id: 'palms', name: 'Thousand Palms', type: 'barrage', cd: 5, power: 0.65, hits: 10, interval: 0.06, radius: 34, finalKnock: 80, icon: 'fx/b_42', color: '#ffc060', sfx: 'hit',
          desc: 'A ten-hit palm flurry, the last blow blasting enemies away.' },
        { id: 'harmony', name: 'Inner Harmony', type: 'heal', cd: 16, heal: 0.25, regen: 0.03, dur: 5, buffs: { dmgReduce: 0.2 }, icon: 'fx/b_12', color: '#80ffa0', sfx: 'heal', aura: '#80ffb0',
          desc: 'Restore 25% HP, then 3% per second for 5s with 20% damage reduction.' },
        { id: 'risingdragon', name: 'Rising Dragon', type: 'nova', cd: 12, power: 3.2, radius: 56, knock: 20, launch: true, cc: { stun: 1.3 }, icon: 'fx/b_11', color: '#ff9a40', sfx: 'fire', fx: 'fx/b_11', shake: 0.4,
          desc: 'An uppercut of flame that launches and stuns all nearby enemies.' },
      ],
    }),
    H({
      id: 'gunner', name: 'Rook Gearheart', title: 'Brass Tinkerer', cls: 'Gunner', color: '#d4a64a', style: 'gun',
      lore: 'A tinkerer who builds weapons out of anything — including, once, a teapot. Chatty, optimistic, loud.',
      role: 'Rapid ranged / gadgets', strengths: 'Fast shots, homing rockets, turret', weaknesses: 'Mediocre defense',
      hp: 380, atk: 19, def: 7, aspd: 1.5, range: 130, weapons: ['gun', 'crossbow'], proj: 'bullet', trail: '#ffe08a',
      skills: [
        { id: 'scatter', name: 'Scatter Shot', type: 'projectile', cd: 4, power: 1.15, count: 7, spread: 0.9, speed: 380, range: 140, knock: 30, proj: 'bullet', icon: 'fx/b_41', color: '#ffd060', sfx: 'gun',
          desc: 'A shotgun blast of seven pellets that knocks enemies back.' },
        { id: 'rockets', name: 'Rocket Swarm', type: 'projectile', cd: 10, power: 2.0, count: 4, spread: 1.4, speed: 170, homing: 5, explode: 30, proj: 'fx/a_09', icon: 'fx/a_11', color: '#ff8a30', sfx: 'explosion', shake: 0.25,
          desc: 'Launch four homing rockets that explode on impact.' },
        { id: 'turret', name: 'Overclock Turret', type: 'summon', cd: 20, count: 1, dur: 12, minion: 'turret', power: 0.6, icon: 'item/gear', color: '#ffcf6a', sfx: 'equip',
          desc: 'Deploy a rapid-fire turret for 12s.' },
      ],
    }),
    H({
      id: 'darkwarrior', name: 'Valdris', title: 'The Eclipse Knight', cls: 'Dark Warrior', color: '#c02040', style: 'heavy',
      lore: 'Valdris made a pact with the Abyss to save his city. The city is gone; the pact remains. Grim, honourable.',
      role: 'Drain bruiser', strengths: 'Lifesteal, pulls groups, powerful transform', weaknesses: 'Slow attacks',
      hp: 500, atk: 25, def: 12, aspd: 0.85, range: 32, critDmg: 1.6, weapons: ['greatsword', 'axe'], trail: '#ff4060', element: 'dark',
      skills: [
        { id: 'abyssrend', name: 'Abyssal Rend', type: 'cleave', cd: 6, power: 2.7, radius: 56, arc: 2.4, lifesteal: 0.3, knock: 30, icon: 'fx/b_43', color: '#ff3060', sfx: 'dark', shake: 0.3,
          desc: 'A sweeping dark slash; heal for 30% of the damage dealt.' },
        { id: 'voidgrasp', name: 'Void Grasp', type: 'pull', cd: 12, power: 0.5, ticks: 6, dur: 1.2, radius: 90, burst: 2.2, icon: 'fx/b_30', color: '#b040ff', sfx: 'dark', fx: 'fx/b_30',
          desc: 'Open a void that drags enemies together, then detonates.' },
        { id: 'eclipse', name: 'Eclipse Form', type: 'buff', cd: 22, dur: 8, buffs: { atk: 0.4, dmgReduce: 0.15 }, cleaveAttacks: true, icon: 'fx/b_44', color: '#ff2050', sfx: 'roar', aura: '#a01040',
          desc: 'Transform for 8s: +40% attack, 15% damage reduction and basic attacks cleave.' },
      ],
    }),
    H({
      id: 'paladin', name: 'Aurelia Brightshield', title: 'Light of the Sanctum', cls: 'Paladin', color: '#ffd870',
      lore: 'A temple paladin with an unbreakable shield and an unbreakable smile. Believes everyone can be saved.',
      role: 'Holy sustain tank', strengths: 'Heals, shields, holy AoE', weaknesses: 'Low burst damage',
      hp: 520, atk: 19, def: 15, aspd: 0.95, range: 28, weapons: ['mace', 'sword'], trail: '#fff0a0', element: 'holy',
      skills: [
        { id: 'smite', name: 'Holy Smite', type: 'rain', cd: 6, power: 3.0, count: 1, dur: 0.1, radius: 30, explode: 32, drop: 'pillar', target: 'strongest', icon: 'fx/b_38', color: '#fff4a0', sfx: 'holy', shake: 0.25,
          desc: 'Call a pillar of light on the strongest enemy, damaging nearby foes.' },
        { id: 'aegis', name: 'Sacred Aegis', type: 'shield', cd: 16, dur: 6, absorb: 0.3, heal: 0.15, icon: 'fx/b_37', color: '#ffe9a0', sfx: 'shield',
          desc: 'Heal 15% HP and gain a shield absorbing 30% max HP for 6s.' },
        { id: 'consecrate', name: 'Consecration', type: 'trap', cd: 18, power: 0.6, radius: 72, dur: 5, ticks: 10, selfCenter: true, healTick: 0.015, icon: 'fx/circle_blue', color: '#ffe680', sfx: 'holy', fx: 'fx/a_14',
          desc: 'Sanctify the ground around you for 5s: damages enemies and heals you each pulse.' },
      ],
    }),
    H({
      id: 'holyknight', name: 'Celestine', title: 'The Winged Verdict', cls: 'Holy Knight', color: '#fff0b0', style: 'thrust',
      lore: 'A knight of the Celestial Sanctum who descended to the mortal realm against orders. Noble, fierce, a little reckless.',
      role: 'Holy burst lancer', strengths: 'Ranged lance skills, big buff, devastating ultimate', weaknesses: 'Long cooldowns',
      hp: 440, atk: 24, def: 11, aspd: 1.0, range: 40, crit: 0.1, weapons: ['spear', 'sword'], trail: '#fff6c0', element: 'holy',
      skills: [
        { id: 'radiantlance', name: 'Radiant Lance', type: 'projectile', cd: 6, power: 3.2, count: 1, speed: 360, pierce: 99, size: 1.3, proj: 'fx/b_46', icon: 'fx/b_46', color: '#fff0a0', sfx: 'holy',
          desc: 'Hurl a lance of light that pierces through all enemies.' },
        { id: 'wings', name: 'Seraph Wings', type: 'buff', cd: 18, dur: 8, buffs: { aspd: 0.4, crit: 0.2, speed: 0.4 }, icon: 'fx/b_19', color: '#fff6c0', sfx: 'holy', aura: '#ffe9a0',
          desc: 'Spread radiant wings: +40% attack speed, +20% crit chance and +40% speed for 8s.' },
        { id: 'judgment', name: 'Judgment of Heaven', type: 'rain', cd: 20, power: 3.4, count: 6, dur: 1.5, radius: 40, explode: 34, drop: 'pillar', line: true, icon: 'fx/b_27', color: '#ffe680', sfx: 'holy', shake: 0.35,
          desc: 'Six pillars of judgment strike in a line ahead of you.' },
      ],
    }),
  ];

  SS.HERO_BY_ID = Object.fromEntries(SS.HEROES.map((h) => [h.id, h]));

  // Hero shop. The first hero the player picks is free; the others are bought with gold
  // (and soulshards for the rarer tiers). tier 1 = classic, 2 = specialist, 3 = rare, 4 = legendary.
  const TIERS = { swordsman: 1, knight: 1, archer: 1, mage: 1, berserker: 1,
    crossbowman: 2, spearman: 2, monk: 2, assassin: 2, gunner: 2,
    elementalist: 3, dualblades: 3, summoner: 3, darkwarrior: 4, paladin: 4, holyknight: 4 };
  SS.HEROES.forEach((h) => { h.tier = TIERS[h.id] || 2; });
  SS.HERO_PRICES = { 1: { gold: 2000, shards: 0 }, 2: { gold: 5000, shards: 0 }, 3: { gold: 12000, shards: 15 }, 4: { gold: 30000, shards: 40 } };
  SS.HERO_TIER_NAMES = { 1: 'Classic', 2: 'Specialist', 3: 'Rare', 4: 'Legendary' };
  // hero level needed for each skill slot: one skill to start, more as the hero grows
  SS.SKILL_UNLOCK = [1, 5, 10];
  // Summoned minion templates
  SS.MINIONS = {
    skull: { sprite: 'char/summon_skull', hp: 0.35, range: 20, aspd: 1.2, speed: 70, style: 'bite', scale: 1 },
    turret: { sprite: 'tile/lamp_post', hp: 0.5, range: 140, aspd: 3, speed: 0, style: 'gun', proj: 'bullet', scale: 0.8, immobile: true },
  };
})();
