// SOULSHARD — boss definitions for the cinematic side-view duels.
// Each boss: sprite, combat range, base stats (x stage scale), moveset, HP phases, weakness, and
// signature quick-time attacks. QTE kinds: mash | hold | rhythm | swipe | target | timing | sequence | charge
// QTE outcome on success: counter (cinematic counter-attack), parry (reflect), break (boss stunned & vulnerable), dodge.
(function () {
  const SS = window.SS;

  const mv = {
    claw: (o = {}) => Object.assign({ id: 'claw', type: 'melee', name: 'Rending Claw', power: 1.0, windup: 0.55, anim: 'lunge', fx: 'fx/b_39', w: 3 }, o),
    smash: (o = {}) => Object.assign({ id: 'smash', type: 'melee', name: 'Crushing Blow', power: 1.4, windup: 0.85, anim: 'slam', fx: 'fx/b_42', shake: 0.5, w: 2 }, o),
    bolt: (o = {}) => Object.assign({ id: 'bolt', type: 'projectile', name: 'Spell Bolt', power: 0.7, count: 3, interval: 0.22, speed: 230, proj: 'fx/b_15', windup: 0.5, w: 3 }, o),
    quake: (o = {}) => Object.assign({ id: 'quake', type: 'shockwave', name: 'Shockwave', power: 1.3, windup: 0.9, speed: 260, color: '#ffcf8a', w: 2 }, o),
    rain: (o = {}) => Object.assign({ id: 'rain', type: 'rain', name: 'Falling Doom', power: 0.8, count: 5, interval: 0.25, drop: 'fx/b_21', windup: 0.8, w: 1.5 }, o),
    summon: (monster, o = {}) => Object.assign({ id: 'summon', type: 'summon', name: 'Call Minions', monster, count: 2, windup: 0.8, w: 1, cd: 14 }, o),
    qte: (name, qte, o = {}) => Object.assign({ id: 'qte_' + name.replace(/\W/g, '').toLowerCase(), type: 'qte', name, qte, power: 2.2, windup: 1.1, result: 'counter', w: 2.2, cd: 9 }, o),
  };
  SS.BOSS_MOVES = mv;

  const B = (o) => Object.assign({ scale: 1, hp: 1, atk: 1, speed: 60, range: 'melee', reach: 46, phases: [], colors: ['#fff', '#888'], nf: -1 }, o);

  SS.BOSSES = {
    // ---------------- World 1: Verdant Hollow ----------------
    thornheart: B({ name: 'Thornheart Colossus', title: 'Heart of the Hollow', sprite: 'boss/golem_b', hue: 70, tint: '#7fdc70', tintAmt: 0.35, scale: 1.05,
      range: 'melee', reach: 52, speed: 40, weakness: 'fire', colors: ['#7c6', '#653'],
      intro: 'The forest itself rises to crush you.',
      moves: [mv.smash({ name: 'Bramble Fist' }), mv.quake({ name: 'Root Eruption', color: '#9f6' }),
        mv.qte('Root Bind', { kind: 'mash', taps: 12, time: 3.2, prompt: 'Roots grab you! TAP to break free!' }, { result: 'counter', anim: 'grab' }),
        mv.qte('Boulder Hurl', { kind: 'swipe', dirs: ['up'], time: 1.3, prompt: 'A boulder! SWIPE UP to leap!' }, { result: 'dodge', power: 1.8 })],
      phases: [{ at: 0.5, line: 'The Colossus blooms with thorns!', speed: 1.2, add: [mv.rain({ name: 'Thorn Rain', drop: 'fx/b_24' })] }] }),
    mycelia: B({ name: 'Queen Mycelia', title: 'Sporemother', sprite: 'mon/mushroom', scale: 2.4, range: 'ranged', reach: 40, speed: 30, weakness: 'fire', colors: ['#f8a', '#fff'],
      moves: [mv.bolt({ name: 'Spore Volley', proj: 'fx/b_24', count: 4 }), mv.summon('slime_green'),
        mv.qte('Choking Spores', { kind: 'hold', time: 2.2, prompt: 'HOLD to hold your breath!' }, { result: 'dodge', power: 1.6 })] }),
    elder_treant: B({ name: 'Old Gnarlbark', title: 'The Rooted Elder', sprite: 'mon/treant', scale: 2.3, range: 'melee', speed: 28, weakness: 'fire', colors: ['#6a4', '#432'],
      moves: [mv.smash({ name: 'Branch Slam' }), mv.claw({ name: 'Bark Swipe' }),
        mv.qte('Uprooting', { kind: 'timing', zone: 0.22, speed: 1.2, prompt: 'TAP in the zone to parry!' }, { result: 'parry' })] }),

    // ---------------- World 2: Skyreach Citadel ----------------
    brass_sentinel: B({ name: 'Brass Sentinel Ω', title: 'Last Guardian of Aurel', sprite: 'boss/clockwork_b', scale: 1.15, range: 'hybrid', reach: 50, speed: 46,
      weakness: 'storm', colors: ['#dc8', '#653'], intro: 'Ancient gears grind to life.',
      moves: [mv.smash({ name: 'Piston Hammer' }), mv.bolt({ name: 'Steam Cannon', proj: 'fx/b_41', count: 3, speed: 260 }),
        mv.qte('Gear Grinder', { kind: 'timing', zone: 0.2, speed: 1.3, sweeps: 2, prompt: 'TAP when the needle hits the gold zone!' }, { result: 'parry' }),
        mv.qte('Core Overload', { kind: 'sequence', len: 4, show: 0.6, time: 4, prompt: 'Repeat the rune sequence to jam the core!' }, { result: 'break', power: 2.6 })],
      phases: [{ at: 0.45, line: 'OVERDRIVE ENGAGED.', speed: 1.3, add: [mv.quake({ name: 'Steam Burst', color: '#ddd' })] }] }),
    warden_bones: B({ name: 'Sir Rattlebone', title: 'The Undying Captain', sprite: 'mon/bone_knight', scale: 2.3, range: 'melee', speed: 50, weakness: 'holy', colors: ['#aab', '#556'],
      moves: [mv.claw({ name: 'Rusted Cleave', fx: 'fx/b_39' }), mv.summon('skeleton'),
        mv.qte('Duel of Blades', { kind: 'swipe', dirs: ['left', 'right', 'left'], time: 2.6, prompt: 'SWIPE to match his strikes!' }, { result: 'parry' })] }),
    clockwork_warden: B({ name: 'Clockwork Warden', title: 'Gatekeeper', sprite: 'boss/clockwork_a', scale: 1.05, range: 'melee', speed: 40, weakness: 'storm', colors: ['#cb8', '#654'],
      moves: [mv.smash({ name: 'Gear Crusher' }), mv.quake({ name: 'Spring Stomp' }),
        mv.qte('Lockdown', { kind: 'mash', taps: 14, time: 3.2, prompt: 'Caught in the gears! TAP rapidly!' }, { result: 'counter' })] }),

    // ---------------- World 3: Sunscar Ruins ----------------
    obelisk_titan: B({ name: 'Obelisk Titan', title: 'Keeper of the Sunken Sun', sprite: 'boss/golem_a', hue: 15, tint: '#ffd080', tintAmt: 0.3, scale: 1.1, range: 'hybrid', speed: 36,
      weakness: 'ice', colors: ['#dc9', '#765'], intro: 'Sand pours from the cracks of a waking god.',
      moves: [mv.smash({ name: 'Monolith Crush' }), mv.rain({ name: 'Falling Pillars', drop: 'fx/b_27', power: 0.9 }),
        mv.qte('Sandstorm Glyphs', { kind: 'sequence', len: 4, show: 0.55, time: 4.2, prompt: 'Trace the glyphs to dispel the storm!' }, { result: 'break' }),
        mv.qte('Crushing Pillar', { kind: 'hold', time: 2.4, prompt: 'HOLD to brace against the pillar!' }, { result: 'parry', power: 2.0 })],
      phases: [{ at: 0.5, line: 'The Titan absorbs the desert sun!', speed: 1.25, add: [mv.bolt({ name: 'Sunbeam Shards', proj: 'fx/b_46', count: 5 })] }] }),
    sand_wyrm: B({ name: 'Dune Wyrm', title: 'Burrower of Ages', sprite: 'boss/dragon_violet', hue: 150, tint: '#ffcf70', tintAmt: 0.4, scale: 0.95, range: 'hybrid', speed: 60, weakness: 'ice', colors: ['#dc8', '#a74'],
      moves: [mv.claw({ name: 'Sand Maw' }), mv.quake({ name: 'Burrow Strike', color: '#dc9' }),
        mv.qte('Emerging Jaws', { kind: 'swipe', dirs: ['up', 'down'], time: 2.0, prompt: 'SWIPE to dodge the jaws!' }, { result: 'dodge', power: 2.0 })] }),
    raptor_alpha: B({ name: 'Sunscale Alpha', title: 'Pack Leader', sprite: 'mon/raptor', scale: 2.3, range: 'melee', speed: 80, weakness: 'ice', colors: ['#9c5', '#563'],
      moves: [mv.claw({ name: 'Pounce' }), mv.summon('scuttler'),
        mv.qte('Pinned', { kind: 'mash', taps: 12, time: 3, prompt: 'Pinned down! TAP to throw it off!' })] }),

    // ---------------- World 4: Emberfall Wastes ----------------
    pyrexis: B({ name: 'Pyrexis', title: 'The Molten King', sprite: 'boss/lava_demon', scale: 1.1, range: 'hybrid', reach: 54, speed: 44, weakness: 'ice', colors: ['#f63', '#fc4'],
      intro: 'The ground melts beneath a crown of fire.',
      moves: [mv.smash({ name: 'Magma Fist', fx: 'fx/b_22' }), mv.bolt({ name: 'Fireball Volley', proj: 'fx/b_14', count: 4 }),
        mv.qte('Infernal Breath', { kind: 'hold', time: 2.6, prompt: 'HOLD your guard through the flames!' }, { result: 'parry', power: 2.4, status: 'burn' }),
        mv.qte('Meteor Rain', { kind: 'target', count: 5, life: 1.4, time: 3.6, prompt: 'TAP the meteors before they land!' }, { result: 'counter' })],
      phases: [{ at: 0.6, line: 'Pyrexis erupts!', speed: 1.15, add: [mv.quake({ name: 'Lava Wave', color: '#ff7030' })] },
        { at: 0.3, line: 'The crown blazes white-hot!', speed: 1.35 }] }),
    cinderwing: B({ name: 'Cinderwing', title: 'Drake of Ash', sprite: 'boss/dragon_red', scale: 0.95, range: 'ranged', speed: 50, weakness: 'ice', colors: ['#f53', '#a21'],
      moves: [mv.bolt({ name: 'Ember Spit', proj: 'fx/b_22', count: 3 }), mv.rain({ name: 'Ash Fall', drop: 'fx/b_14' }),
        mv.qte('Dive Bomb', { kind: 'swipe', dirs: ['down'], time: 1.1, prompt: 'SWIPE DOWN to roll under!' }, { result: 'dodge', power: 2.2 })] }),
    flame_lord: B({ name: 'Ignis Wisp', title: 'Living Bonfire', sprite: 'mon/flame_spirit', scale: 2.2, range: 'ranged', speed: 40, weakness: 'ice', floaty: true, colors: ['#f83', '#fe6'],
      moves: [mv.bolt({ name: 'Flare', proj: 'fx/b_14' }), mv.summon('fire_imp'),
        mv.qte('Flashfire', { kind: 'target', count: 4, life: 1.5, time: 3.4, prompt: 'TAP the embers!' })] }),

    // ---------------- World 5: Frostfang Peaks ----------------
    glacivar: B({ name: 'Glacivar', title: 'Wyrm of the White Silence', sprite: 'boss/ice_dragon_b', scale: 1.05, range: 'hybrid', reach: 58, speed: 50, weakness: 'fire', colors: ['#adf', '#58c'],
      intro: 'The mountain exhales — and the air freezes.',
      moves: [mv.claw({ name: 'Glacier Claw', fx: 'fx/b_16' }), mv.bolt({ name: 'Ice Lances', proj: 'fx/b_35', count: 4 }),
        mv.qte('Frozen Prison', { kind: 'mash', taps: 16, time: 3.4, prompt: 'Encased in ice! TAP to shatter it!' }, { result: 'counter', status: 'freeze' }),
        mv.qte('Avalanche Dive', { kind: 'swipe', dirs: ['left', 'up', 'right'], time: 2.6, prompt: 'SWIPE in sequence to dodge!' }, { result: 'dodge' }),
        mv.qte('Frost Breath', { kind: 'hold', time: 2.6, prompt: 'HOLD to endure the breath!' }, { result: 'parry' })],
      phases: [{ at: 0.5, line: 'A blizzard engulfs the peak!', speed: 1.25, add: [mv.rain({ name: 'Hailstorm', drop: 'fx/a_04' })] }] }),
    rimeclaw: B({ name: 'Rimeclaw', title: 'Frost Drake', sprite: 'boss/ice_dragon_a', scale: 0.95, range: 'melee', speed: 64, weakness: 'fire', colors: ['#9df', '#468'],
      moves: [mv.claw({ name: 'Frost Bite' }), mv.quake({ name: 'Ice Spikes', color: '#9df' }),
        mv.qte('Glacial Lunge', { kind: 'timing', zone: 0.2, speed: 1.4, prompt: 'TAP in the zone to parry!' }, { result: 'parry' })] }),
    frost_brute: B({ name: 'Yeti Warlord', title: 'Avalanche-Born', sprite: 'mon/frost_golem', scale: 2.3, range: 'melee', speed: 38, weakness: 'fire', colors: ['#cdf', '#68a'],
      moves: [mv.smash({ name: 'Snowfist' }), mv.quake({ name: 'Avalanche Stomp' }),
        mv.qte('Bear Hug', { kind: 'mash', taps: 14, time: 3.2, prompt: 'TAP to escape the crushing grip!' })] }),

    // ---------------- World 6: Gravemoor ----------------
    hollow_king: B({ name: 'The Hollow King', title: 'Lord of the Unburied', sprite: 'boss/wraith_lord', scale: 1.1, range: 'ranged', reach: 50, speed: 54, weakness: 'holy', floaty: true, colors: ['#a6f', '#213'],
      intro: 'A thousand graves sing his name.',
      moves: [mv.bolt({ name: 'Soul Bolts', proj: 'fx/b_31', count: 5 }), mv.summon('skeleton_b', { count: 3 }),
        mv.qte('Soul Requiem', { kind: 'rhythm', beats: 6, bpm: 110, prompt: 'TAP to the beat of the requiem!' }, { result: 'counter', power: 2.4 }),
        mv.qte('Phantom Blades', { kind: 'swipe', dirs: ['right', 'left', 'up', 'down'], time: 3.0, prompt: 'SWIPE to deflect the phantom blades!' }, { result: 'parry' })],
      phases: [{ at: 0.5, line: 'The King tears open the veil!', speed: 1.2, add: [mv.rain({ name: 'Grave Hands', drop: 'fx/b_31' })] }] }),
    tomb_reaper: B({ name: 'Morrow the Reaper', title: 'Collector of Debts', sprite: 'mon/reaper', scale: 2.3, range: 'melee', speed: 70, weakness: 'holy', colors: ['#a6c', '#324'],
      moves: [mv.claw({ name: 'Scythe Sweep', fx: 'fx/b_43' }),
        mv.qte('Death\'s Toll', { kind: 'rhythm', beats: 4, bpm: 96, prompt: 'TAP on each toll of the bell!' })] }),
    ossuary: B({ name: 'Ossuary Horror', title: 'Many-Boned', sprite: 'mon/bone_crawler', scale: 2.0, range: 'melee', speed: 46, weakness: 'holy', colors: ['#cb9', '#423'],
      moves: [mv.smash({ name: 'Bone Crush' }), mv.summon('skeleton_b'),
        mv.qte('Bone Cage', { kind: 'mash', taps: 14, time: 3.2, prompt: 'TAP to smash the bone cage!' })] }),

    // ---------------- World 7: Prismdeep Caverns ----------------
    oculith: B({ name: 'Oculith', title: 'The Prism Eye', sprite: 'boss/kraken_b', scale: 1.1, range: 'ranged', speed: 34, weakness: 'physical', floaty: true, colors: ['#a6f', '#426'],
      intro: 'Something in the crystal is watching.',
      moves: [mv.bolt({ name: 'Prism Ray', proj: 'fx/a_02', count: 5, speed: 280 }), mv.claw({ name: 'Tentacle Lash', fx: 'fx/b_33' }),
        mv.qte('Prism Gaze', { kind: 'target', count: 6, life: 1.2, time: 3.6, prompt: 'TAP the crystals to break its gaze!' }, { result: 'break' }),
        mv.qte('Tentacle Snare', { kind: 'mash', taps: 15, time: 3.2, prompt: 'TAP to cut free!' }),
        mv.qte('Refraction', { kind: 'sequence', len: 5, show: 0.5, time: 4.6, prompt: 'Repeat the refraction pattern!' }, { result: 'parry' })],
      phases: [{ at: 0.5, line: 'The Eye splits into a thousand reflections!', speed: 1.3, add: [mv.rain({ name: 'Crystal Rain', drop: 'fx/b_35' })] }] }),
    prism_eye: B({ name: 'Glimmerwatch', title: 'Lesser Eye', sprite: 'boss/kraken_a', hue: 160, scale: 1.0, range: 'ranged', speed: 34, weakness: 'physical', floaty: true, colors: ['#6cf', '#246'],
      moves: [mv.bolt({ name: 'Glint', proj: 'fx/a_06' }),
        mv.qte('Blinding Flash', { kind: 'target', count: 5, life: 1.3, time: 3.2, prompt: 'TAP the light shards!' })] }),
    geode_golem: B({ name: 'Geode Behemoth', title: 'Living Vein', sprite: 'mon/obsidian_golem', hue: 200, scale: 2.2, range: 'melee', speed: 32, weakness: 'physical', colors: ['#9af', '#446'],
      moves: [mv.smash({ name: 'Crystal Fist' }), mv.quake({ name: 'Shard Quake', color: '#c9f' }),
        mv.qte('Crystallize', { kind: 'hold', time: 2.2, prompt: 'HOLD to resist crystallization!' })] }),

    // ---------------- World 8: The Hollow Abyss ----------------
    vorrath: B({ name: 'Vorrath', title: 'The Devourer Below', sprite: 'boss/shadow_beast', scale: 1.15, range: 'melee', reach: 56, speed: 56, weakness: 'holy', colors: ['#64a', '#213'],
      intro: 'The dark opens its mouth.',
      moves: [mv.claw({ name: 'Void Maw', fx: 'fx/b_43' }), mv.quake({ name: 'Abyss Pulse', color: '#a050ff' }),
        mv.qte('Devour', { kind: 'mash', taps: 18, time: 3.4, prompt: 'Being DEVOURED! TAP to escape!' }, { result: 'counter', power: 2.8 }),
        mv.qte('Void Pulse', { kind: 'rhythm', beats: 7, bpm: 120, prompt: 'TAP to the pulse of the void!' }, { result: 'parry' }),
        mv.qte('Shadow Pounce', { kind: 'timing', zone: 0.16, speed: 1.6, prompt: 'TAP in the zone to counter!' }, { result: 'counter' })],
      phases: [{ at: 0.6, line: 'Vorrath splits the abyss open!', speed: 1.2, add: [mv.summon('shade_ninja')] }, { at: 0.3, line: 'HUNGER.', speed: 1.4 }] }),
    abyss_knight: B({ name: 'Knight of the Rift', title: 'Oathbreaker', sprite: 'boss/demon_knight', hue: 220, scale: 1.0, range: 'melee', speed: 60, weakness: 'holy', colors: ['#538', '#213'],
      moves: [mv.claw({ name: 'Rift Slash' }), mv.bolt({ name: 'Void Lance', proj: 'fx/b_20', count: 2 }),
        mv.qte('Blade Lock', { kind: 'timing', zone: 0.18, speed: 1.5, sweeps: 2, prompt: 'TAP in the zone to win the blade lock!' }, { result: 'parry' })] }),
    rift_horror: B({ name: 'Rift Horror', title: 'Winged Hunger', sprite: 'mon/abyss_bat', scale: 2.0, range: 'ranged', speed: 60, floaty: true, weakness: 'holy', colors: ['#a4f', '#426'],
      moves: [mv.bolt({ name: 'Shriek', proj: 'fx/b_20' }), mv.summon('shadow_mite'),
        mv.qte('Swoop', { kind: 'swipe', dirs: ['down', 'up'], time: 1.8, prompt: 'SWIPE to evade the swoop!' }, { result: 'dodge' })] }),

    // ---------------- World 9: Aether Sanctum ----------------
    aurelion: B({ name: 'Archon Aurelion', title: 'The Fallen Choir', sprite: 'boss/angel_b', scale: 1.05, range: 'ranged', speed: 60, floaty: true, weakness: 'dark', colors: ['#ffe', '#fd8'],
      intro: 'Light without mercy descends.',
      moves: [mv.bolt({ name: 'Radiant Lances', proj: 'fx/b_46', count: 5 }), mv.rain({ name: 'Heaven\'s Edict', drop: 'fx/b_38' }),
        mv.qte('Judgment Choir', { kind: 'rhythm', beats: 8, bpm: 126, prompt: 'TAP in harmony with the choir!' }, { result: 'counter' }),
        mv.qte('Lance of Light', { kind: 'timing', zone: 0.15, speed: 1.7, sweeps: 2, prompt: 'TAP in the zone to parry the lance!' }, { result: 'parry', power: 2.6 }),
        mv.qte('Halo Seals', { kind: 'target', count: 7, life: 1.1, time: 3.6, prompt: 'TAP the seals before they close!' }, { result: 'break' })],
      phases: [{ at: 0.5, line: 'The Archon unveils six wings of judgment!', speed: 1.3, add: [mv.quake({ name: 'Holy Nova', color: '#ffe680' })] }] }),
    choir_warden: B({ name: 'Seraph Warden', title: 'Gate of Light', sprite: 'boss/angel_a', scale: 1.0, range: 'ranged', speed: 56, floaty: true, weakness: 'dark', colors: ['#fff', '#cbe'],
      moves: [mv.bolt({ name: 'Halo Shot', proj: 'fx/b_37' }), mv.qte('Blinding Hymn', { kind: 'rhythm', beats: 5, bpm: 104, prompt: 'TAP to the hymn!' })] }),
    sanctum_guardian: B({ name: 'Sanctum Engine', title: 'Marble Automaton', sprite: 'boss/clockwork_a', hue: 180, tint: '#fff4d0', tintAmt: 0.4, scale: 1.05, range: 'melee', speed: 40, weakness: 'dark', colors: ['#eee', '#998'],
      moves: [mv.smash({ name: 'Marble Hammer' }), mv.quake({ name: 'Sanctified Stomp', color: '#ffe680' }),
        mv.qte('Seal Lock', { kind: 'sequence', len: 5, show: 0.45, time: 4.2, prompt: 'Repeat the seal sequence!' }, { result: 'break' })] }),

    // ---------------- World 10: Pandemonium ----------------
    malzeroth: B({ name: 'Malzeroth', title: 'The Soul Devourer', sprite: 'boss/demon_lord', scale: 1.25, hp: 1.6, atk: 1.1, range: 'hybrid', reach: 60, speed: 58, weakness: 'holy', colors: ['#f33', '#400'],
      intro: 'Every shard you carry screams. He has come to collect them.', final: true,
      moves: [mv.claw({ name: 'Hellblade', fx: 'fx/b_39', power: 1.2 }), mv.bolt({ name: 'Hellfire Barrage', proj: 'fx/b_22', count: 6 }),
        mv.qte('Doom Swipe', { kind: 'swipe', dirs: ['left', 'up', 'right', 'down'], time: 2.8, prompt: 'SWIPE to evade the doom blades!' }, { result: 'dodge' }),
        mv.qte('Infernal Parry', { kind: 'timing', zone: 0.14, speed: 1.8, sweeps: 3, prompt: 'TAP in the zone — three times!' }, { result: 'parry', power: 2.6 })],
      phases: [
        { at: 0.7, line: 'Malzeroth: "You are only a vessel."', speed: 1.15, add: [mv.rain({ name: 'Meteor Storm', drop: 'fx/b_21', count: 7 }),
          mv.qte('Requiem of Ruin', { kind: 'rhythm', beats: 8, bpm: 132, prompt: 'TAP to the infernal rhythm!' }, { result: 'counter' }),
          mv.qte('Soulfire Sigils', { kind: 'target', count: 8, life: 1.0, time: 3.8, prompt: 'TAP the sigils!' }, { result: 'break' })] },
        { at: 0.35, line: 'Malzeroth: "Give me your SOUL!"', speed: 1.35, add: [mv.quake({ name: 'Abyssal Shockwave', color: '#ff3040', power: 1.6 }),
          mv.qte('Soul Devour', { kind: 'hold', time: 3.0, prompt: 'HOLD ON to your soul!' }, { result: 'parry', power: 3.0 }),
          mv.qte('Seal of Ending', { kind: 'sequence', len: 6, show: 0.42, time: 5, prompt: 'Repeat the sealing runes!' }, { result: 'break', power: 3.0 }),
          mv.qte('Shatter the Chains', { kind: 'mash', taps: 22, time: 3.6, prompt: 'TAP TAP TAP!' }, { result: 'counter', power: 3.0 })] },
      ] }),
    hellwyrm: B({ name: 'Hellwyrm', title: 'Fang of Pandemonium', sprite: 'boss/dragon_red', hue: -20, tint: '#ff4040', tintAmt: 0.3, scale: 1.05, range: 'hybrid', speed: 62, weakness: 'holy', colors: ['#f33', '#400'],
      moves: [mv.claw({ name: 'Infernal Bite' }), mv.bolt({ name: 'Brimstone', proj: 'fx/b_22', count: 4 }),
        mv.qte('Hellfire Breath', { kind: 'hold', time: 2.6, prompt: 'HOLD your guard!' }, { result: 'parry' }),
        mv.qte('Tail Sweep', { kind: 'swipe', dirs: ['up', 'down'], time: 1.6, prompt: 'SWIPE to evade!' }, { result: 'dodge' })] }),
    hell_commander: B({ name: 'Hellknight Commander', title: 'Malzeroth\'s Blade', sprite: 'boss/demon_knight', scale: 1.05, range: 'melee', speed: 66, weakness: 'holy', colors: ['#f44', '#311'],
      moves: [mv.claw({ name: 'Doom Edge' }), mv.quake({ name: 'Hellquake', color: '#ff4030' }), mv.summon('lesser_demon_b'),
        mv.qte('Execution', { kind: 'timing', zone: 0.15, speed: 1.7, sweeps: 2, prompt: 'TAP in the zone to parry the execution!' }, { result: 'counter' }),
        mv.qte('Chains of Hell', { kind: 'mash', taps: 18, time: 3.2, prompt: 'TAP to break the chains!' })] }),
    abyss_tyrant: B({ name: 'Ruin Tyrant', title: 'Molten Overlord', sprite: 'boss/lava_demon', hue: 260, scale: 1.1, range: 'hybrid', speed: 48, weakness: 'holy', colors: ['#c4f', '#312'],
      moves: [mv.smash({ name: 'Ruin Fist' }), mv.rain({ name: 'Void Meteors', drop: 'fx/b_20' }),
        mv.qte('Ruin Sigils', { kind: 'target', count: 7, life: 1.0, time: 3.4, prompt: 'TAP the sigils!' }, { result: 'break' })] }),
  };
  for (const [k, b] of Object.entries(SS.BOSSES)) b.id = k;
})();
