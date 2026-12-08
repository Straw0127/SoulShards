// SOULSHARD — headless balance simulator (dev tool). Load it in the browser console while the game
// is open:   var s = document.createElement('script'); s.src = 'tools/balance-sim.js'; document.head.appendChild(s);
// Then e.g.  SIM.campaign('swordsman', 0, 2)  — plays worlds 0..2 stage by stage with a simulated
// "reasonable player" (uses skills on cooldown, drinks potions, evades some boss attacks, ~60% QTE
// success) who equips the best gear, upgrades it and spends talents between stages.
// WARNING: it plays on the live save. Use Settings → Reset progress afterwards.
(function () {
  const SS = window.SS;
  const SIM = (window.SIM = {
    qteRate: 0.6, evadeRate: 0.4,
    manage(hid) {
      const P = SS.Profile; const H = SS.HERO_BY_ID[hid];
      for (const slot of ['weapon', 'armor', 'charm']) {
        const best = P.data.inventory.filter((it) => it.type === slot && SS.Items.canEquip(H, it) && (!P.equippedBy(it.uid) || P.equippedBy(it.uid) === hid))
          .sort((a, b) => SS.Items.power(b) - SS.Items.power(a))[0];
        if (best) P.equip(hid, best);
      }
      let guard = 0;
      for (const slot of ['weapon', 'armor', 'charm', 'weapon']) {
        const it = P.equipped(hid)[slot]; if (!it) continue;
        while (it.plus < SS.RARITIES[it.rarity].maxPlus && guard++ < 300) {
          const c = SS.Items.upgradeCost(it); const d = P.data;
          if (d.gold < c.gold || d.ore < c.ore || d.shards < c.shards) break;
          d.gold -= c.gold; d.ore -= c.ore; d.shards -= c.shards; it.plus++;
        }
      }
      const order = ['atk', 'hp', 'critdmg', 'def', 'aspd', 'regen', 'crit', 'lifesteal', 'skill', 'cdr', 'execute', 'bossbane', 'qte', 'counter', 'evade', 'potion', 'guardian', 'overkill', 'overdrive', 'elem', 'weak'];
      let k = 0; while (P.talentPoints(hid).free > 0 && k++ < 200) { const n = order.find((id) => P.canLearn(hid, id).ok); if (!n) break; P.learn(hid, n); }
      P.save();
    },
    stage(hero, wi, li, maxSec = 600) {
      const g = SS.game; const q = g.qte; const realStart = q.start.bind(q);
      q.start = (cfg, o) => o.onDone(Math.random() < SIM.qteRate, 0.8);
      g.startBattle(hero, wi, li); const b = g.battle; let n = 0, potions = 0, lastWind = null, bossAt = null, dmg0 = 0;
      b.auto = true; // the simulated player uses auto battle (movement + basic attacks) and presses skills itself
      while (!b.ended && n < 60 * maxSec) {
        b.update(1 / 60); n++;
        if (b.mode === 'wave' || b.mode === 'boss') {
          for (let i = 0; i < 3; i++) if (b.hero.skillCd[i] <= 0 && b.nearestEnemy(b.hero.x, b.hero.y)) b.useSkill(i);
          if (b.hero.hp / b.hero.maxHp < 0.35 && b.usePotion()) potions++;
          if (b.boss && b.boss.state === 'windup' && lastWind !== b.boss.move) { lastWind = b.boss.move; if (Math.random() < SIM.evadeRate) b.evade(); }
          for (const tg of b.telegraphs) if (!tg._simSeen && tg.dur - tg.t < 0.35 && b.telegraphNearHero(tg)) { tg._simSeen = true; if (Math.random() < SIM.evadeRate) b.evade(); }
        }
        if (b.mode === 'boss' && bossAt === null) { bossAt = b.time; dmg0 = b.tally.damageTaken; }
      }
      q.start = realStart;
      return {
        stage: `${wi + 1}-${li + 1}`, win: b.mode === 'victory', time: Math.round(b.time), bossFight: bossAt === null ? '-' : Math.round(b.time - bossAt) + 's',
        bossLeft: b.boss ? Math.round(Math.max(0, b.boss.hp) / b.boss.maxHp * 100) + '%' : 'not reached', hp: Math.round(Math.max(0, b.hero.hp) / b.hero.maxHp * 100) + '%',
        bossDmg: bossAt === null ? '-' : Math.round((b.tally.damageTaken - dmg0) / b.hero.maxHp * 100) + '%', wave: b.waveIdx + 1 + '/' + b.stage.waves.length, potions,
        lvl: SS.Profile.hero(hero).level, power: SS.Profile.power(hero),
      };
    },
    // Non-blocking variant: results accumulate in SIM.log; SIM.done is set when finished.
    campaignAsync(hero, w0, w1, step = 1) {
      SIM.log = []; SIM.done = false;
      const stages = [];
      for (let wi = w0; wi <= w1; wi++) for (let li = 0; li < 20; li += step) stages.push([wi, li]);
      const next = () => {
        const s = stages.shift(); if (!s) { SIM.done = true; return; }
        const [wi, li] = s;
        SS.Profile.data.progress.unlockedWorld = Math.max(SS.Profile.data.progress.unlockedWorld, wi);
        let r, tries = 0;
        do {
          SIM.manage(hero); r = SIM.stage(hero, wi, li); tries++;
          if (!r.win && li > 0) { SIM.manage(hero); SIM.stage(hero, wi, li - 1); SIM.manage(hero); SIM.stage(hero, wi, li - 1); }
        } while (!r.win && tries < 4);
        SIM.log.push(`${r.stage} ${r.win ? 'WIN ' : 'LOSE'} ${r.time}s boss ${r.bossFight} left ${r.bossLeft} hp ${r.hp} bossDmg ${r.bossDmg} wave ${r.wave} lv ${r.lvl} pow ${r.power} tries ${tries} pots ${r.potions}`);
        if (!r.win) { SIM.done = true; return; }
        setTimeout(next, 0);
      };
      SS.Profile.data.selectedHero = hero;
      setTimeout(next, 0);
    },
    // Plays every stage in order. A failed stage is retried after farming the previous stage twice.
    campaign(hero, w0 = 0, w1 = 0, { log = true, step = 1 } = {}) {
      const out = [];
      SS.Profile.data.selectedHero = hero;
      for (let wi = w0; wi <= w1; wi++) {
        SS.Profile.data.progress.unlockedWorld = Math.max(SS.Profile.data.progress.unlockedWorld, wi);
        for (let li = 0; li < 20; li += step) {
          let r, tries = 0;
          do {
            SIM.manage(hero); r = SIM.stage(hero, wi, li); tries++;
            if (!r.win && li > 0) { SIM.manage(hero); SIM.stage(hero, wi, li - 1); SIM.manage(hero); SIM.stage(hero, wi, li - 1); }
          } while (!r.win && tries < 4);
          const line = `${r.stage} ${r.win ? 'WIN ' : 'LOSE'} ${r.time}s boss ${r.bossFight} left ${r.bossLeft} hp ${r.hp} bossDmg ${r.bossDmg} wave ${r.wave} lv ${r.lvl} pow ${r.power} tries ${tries} pots ${r.potions}`;
          out.push(line); if (log) console.log(line);
          if (!r.win) return out.join('\n');
        }
      }
      return out.join('\n');
    },
  });
})();
