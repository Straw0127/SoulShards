// SOULSHARD — stage generator. Turns world data into 20 deterministic levels per world:
// wave count (up to 20), wave composition, difficulty scaling and the level's unique boss.
(function () {
  const SS = window.SS;
  const U = SS.U;

  const CHAMP_TITLES = ['Alpha', 'Elder', 'Savage', 'Dread', 'Ancient', 'Frenzied', 'Hulking', 'Cursed', 'Brood', 'Shardborn', 'Ravenous', 'Grim', 'Vile', 'Iron', 'Bloodied'];
  const CHAMP_SUFFIX = ['the Unyielding', 'of the Deep', 'the Hungry', 'Shardeater', 'the Old', 'the Swift', 'the Cruel', 'Stonehide', 'the Watcher', 'the Bold'];

  SS.Stages = {
    globalIndex: (w, l) => w * 20 + l + 1, // 1..200
    waveCount(w, l) { return Math.min(20, 6 + Math.floor(l * 0.75)); },

    build(wi, li) {
      const world = SS.WORLDS[wi];
      const L = this.globalIndex(wi, li);
      const rng = U.rng(L * 977 + 31);
      const nWaves = this.waveCount(wi, li);
      const waves = [];
      for (let w = 0; w < nWaves; w++) {
        const prog = w / Math.max(1, nWaves - 1);
        const unlocked = Math.max(2, Math.min(world.roster.length, Math.ceil(world.roster.length * (0.35 + 0.65 * Math.min(1, (li + 1) / 12 + prog * 0.4)))));
        const count = Math.min(11, 2 + Math.floor(w * 0.45) + Math.floor(li / 5) + (wi > 5 ? 1 : 0));
        const spawns = [];
        for (let i = 0; i < count; i++) spawns.push({ id: world.roster[Math.floor(rng() * unlocked)] });
        // elites appear in later waves
        if (li >= 2 && prog > 0.35 && rng() < 0.25 + prog * 0.45 + li * 0.01) spawns.push({ id: rng.pick(world.elites), elite: true });
        if (w === nWaves - 1) spawns.push({ id: rng.pick(world.elites), elite: true });
        waves.push({ spawns, mult: 1 + w * 0.035 });
      }
      return { wi, li, L, world, waves, boss: this.boss(wi, li, rng), scale: SS.levelScale(L) };
    },

    boss(wi, li, rng) {
      const world = SS.WORLDS[wi];
      const lv = li + 1;
      const B = world.bosses;
      const tier = lv === 20 ? 'signature' : lv % 5 === 0 ? 'lieutenant' : 'champion';
      if (tier === 'signature') return { id: B.signature, def: SS.BOSSES[B.signature], tier, hpMult: 90 * (wi === 9 ? 1.6 : 1) };
      if (tier === 'lieutenant') {
        const id = B.lieutenants[(lv / 5 - 1) % B.lieutenants.length];
        const def = SS.BOSSES[id];
        if (lv === 15) { // ascended rematch variant: recoloured, extra phase
          return { id, tier, hpMult: 70, def: Object.assign({}, def, { name: 'Ascended ' + def.name, hue: (def.hue || 0) + 140, ascended: true,
            phases: (def.phases || []).concat([{ at: 0.4, line: `${def.name} ascends in fury!`, speed: 1.3 }]) }) };
        }
        return { id, def, tier, hpMult: 60 };
      }
      // champion: unique generated boss from the world's monsters
      const pool = world.roster.slice(Math.floor(world.roster.length / 3)).concat(world.elites);
      const mid = pool[Math.floor(rng() * pool.length)];
      const mon = SS.MONSTERS[mid];
      const name = `${CHAMP_TITLES[(li * 7 + wi * 3) % CHAMP_TITLES.length]} ${mon.name}`;
      const sig = SS.BOSSES[B.signature];
      const qtes = sig.moves.filter((m) => m.type === 'qte');
      const mv = SS.BOSS_MOVES;
      const moves = [];
      const ranged = ['ranged', 'caster', 'healer', 'summoner'].includes(mon.behavior);
      if (ranged) moves.push(mv.bolt({ name: 'Volley', proj: mon.proj || 'fx/b_15', count: 3 }), mv.claw({ name: 'Swipe', w: 1 }));
      else moves.push(mv.claw({ name: 'Savage Strike' }), mv.smash({ name: 'Heavy Blow', w: 1.4 }));
      if (mon.behavior === 'tank' || lv > 10) moves.push(mv.quake({ name: 'Ground Slam' }));
      if (lv > 6) moves.push(mv.summon(world.roster[0], { count: 2 }));
      const q1 = qtes[li % qtes.length];
      moves.push(Object.assign({}, q1, { power: q1.power * 0.85 }));
      if (lv > 10 && qtes.length > 1) moves.push(Object.assign({}, qtes[(li + 1) % qtes.length]));
      const def = {
        id: 'champ_' + mid, name, title: CHAMP_SUFFIX[(li + wi) % CHAMP_SUFFIX.length], sprite: mon.sprite, hue: (mon.hue || 0) + ((li * 47) % 360) * (rng() < 0.5 ? 0 : 1),
        scale: 2.1 * (mon.scale || 1), range: ranged ? 'ranged' : 'melee', reach: 44, speed: Math.max(40, mon.speed * 1.1), nf: mon.nf, floaty: mon.floaty,
        weakness: { fire: 'ice', ice: 'fire', dark: 'holy', holy: 'dark', nature: 'fire', arcane: 'physical' }[world.element] || 'fire', colors: mon.colors, moves,
        phases: lv > 8 ? [{ at: 0.4, line: `${name} is enraged!`, speed: 1.25 }] : [],
      };
      return { id: def.id, def, tier, hpMult: 38 + lv * 1.0 };
    },

    // Rewards baseline for clearing a level
    rewards(stage) {
      const s = Math.pow(stage.scale, 0.75);
      const tierMult = { champion: 1, lieutenant: 1.6, signature: 3 }[stage.boss.tier];
      return {
        gold: Math.round(60 * s * tierMult * (1 + stage.li * 0.03)),
        exp: Math.round(40 * Math.pow(stage.scale, 0.8) * tierMult),
        ore: Math.round((3 + stage.wi * 0.6) * tierMult),
        shards: stage.boss.tier === 'signature' ? 8 + stage.wi * 2 : stage.boss.tier === 'lieutenant' ? 3 + stage.wi : 1 + Math.floor(stage.wi / 3),
        drops: stage.boss.tier === 'signature' ? 3 : stage.boss.tier === 'lieutenant' ? 2 : 1,
        rarityFloor: stage.boss.tier === 'signature' ? 2 : stage.boss.tier === 'lieutenant' ? 1 : 0,
      };
    },
  };
})();
