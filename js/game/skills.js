// SOULSHARD — hero skill handlers. Each skill in js/data/characters.js names a `type` implemented here.
// All handlers work in both wave combat and the boss duel (melee skills close the distance to a boss).
(function () {
  const SS = window.SS;
  const U = SS.U;

  class Skills {
    constructor(battle) { this.b = battle; }

    // Try to cast hero skill index i. Returns true if cast.
    cast(hero, i) {
      const b = this.b;
      const sk = hero.def0.skills[i];
      if (!sk || hero.dead || hero.skillCd[i] > 0 || hero.cc || hero.dashing || hero.whirl) return false;
      if (SS.Profile.hero(hero.heroId).level < SS.SKILL_UNLOCK[i]) { b.toast(`${sk.name} unlocks at hero Lv ${SS.SKILL_UNLOCK[i]}`); return false; }
      if (b.mode === 'advance' || b.mode === 'intro' || b.qteActive || b.paused) return false;
      const needsTarget = !['buff', 'shield', 'heal', 'summon'].includes(sk.type);
      if (needsTarget && !b.anyEnemy()) { b.toast('No targets'); return false; }
      const fn = this[sk.type];
      if (!fn) return false;
      fn.call(this, hero, sk);
      const cd = sk.cd * (1 - hero.stats.cdr);
      hero.skillCd[i] = Math.random() < hero.stats.resetChance ? 0.5 : cd;
      if (hero.skillCd[i] === 0.5) b.fx.text(hero.x, hero.y - 50, 'OVERDRIVE!', '#c0a0ff', { size: 8 });
      SS.Audio.sfx(sk.sfx || 'magic');
      b.onSkillCast(hero, sk, i);
      return true;
    }
    dmg(hero, sk, mult = 1) { return hero.effAtk() * (sk.power || 1) * mult * (1 + hero.stats.skillDmg); }
    hitOpts(hero, sk, extra = {}) { return Object.assign({ source: hero, skill: true, element: hero.def0.element, color: sk.color }, extra); }

    // Move a melee hero next to the target before a close-range skill
    closeIn(hero, radius) {
      const b = this.b;
      const t = b.mode === 'boss' ? b.boss : b.nearestEnemy(hero.x, hero.y);
      if (!t) return;
      const d = Math.abs(t.x - hero.x);
      const want = radius * 0.6 + t.rad;
      if (d > want + 6) {
        const nx = t.x - Math.sign(t.x - hero.x) * want;
        for (let k = 0; k < 4; k++) SS.Sprite.ghost(b.fx, Object.assign({}, hero, { x: U.lerp(hero.x, nx, k / 4) }), hero.def0.trail, 0.25);
        hero.x = nx; hero.y = b.mode === 'boss' ? b.laneY : U.lerp(hero.y, t.y, 0.8);
        SS.Audio.sfx('whoosh');
      }
      hero.faceTo(t.x);
    }

    cleave(hero, sk) {
      const b = this.b;
      this.closeIn(hero, sk.radius);
      hero.setAnim('attack', 0.35); hero.style = hero.def0.style === 'thrust' ? 'thrust' : hero.def0.style === 'heavy' ? 'heavy' : 'melee';
      hero.busy = 0.3;
      b.later(0.12, () => {
        const f = hero.facing;
        b.fx.slash(hero.x + f * 10, hero.y - 14, f, sk.color, { r: sk.radius * 0.55, size: 7, life: 0.3, sweep: sk.arc + 0.6 });
        b.fx.sprite(sk.icon.startsWith('fx') ? sk.icon : 'fx/a_01', hero.x + f * sk.radius * 0.45, hero.y - 14, { flip: f < 0, scale: 1.4, life: 0.35, grow: 0.3 });
        let n = 0;
        for (const e of b.enemiesIn(hero.x, hero.y, sk.radius, f, sk.arc)) {
          const dealt = b.dealHit(hero, e, this.dmg(hero, sk), this.hitOpts(hero, sk, { knock: sk.knock, cc: sk.cc }));
          if (sk.bleed) { e.bleedT = 4; e.bleedDps = hero.effAtk() * sk.bleed * (1 + hero.stats.elemDmg); }
          if (sk.lifesteal) b.heal(hero, dealt * sk.lifesteal, true);
          n++;
        }
        b.cam.kick(0.04 + (sk.shake || 0) * 0.1); b.cam.shake(0.15 + (sk.shake || 0));
        if (n) b.hitstop(0.05);
      });
    }

    nova(hero, sk) {
      const b = this.b;
      if (!hero.ranged) this.closeIn(hero, sk.radius);
      hero.setAnim('cast', 0.5); hero.busy = 0.25 + (sk.hits || 1) * (sk.interval || 0);
      const hits = sk.hits || 1;
      for (let h = 0; h < hits; h++) {
        b.later(0.1 + h * (sk.interval || 0), () => {
          const fxKey = sk.fx || sk.icon;
          b.fx.sprite(fxKey, hero.x, hero.y - 10, { scale: (sk.radius / 30) * (hits > 1 ? 0.8 + h * 0.08 : 1), life: 0.45, grow: 0.4, rot: h * 0.7 });
          b.fx.ring(hero.x, hero.y, sk.color, 6, sk.radius, 0.4, { size: 4, layer: 0 });
          b.fx.burst(hero.x, hero.y - 8, { n: 18, color: [sk.color, '#fff'], speed: 150, life: 0.5 });
          for (const e of b.enemiesIn(hero.x, hero.y, sk.radius)) {
            b.dealHit(hero, e, this.dmg(hero, sk), this.hitOpts(hero, sk, { knock: sk.knock, cc: sk.cc, fromX: hero.x }));
            if (sk.launch && !e.isBoss) { e.vz = 170; }
          }
          b.cam.shake(0.2 + (sk.shake || 0) * 0.5); b.cam.kick(0.05);
        });
      }
      b.addLight(hero.x, hero.y - 10, sk.radius * 1.6, sk.color, 1.2, 0.5);
    }

    dash(hero, sk) {
      const b = this.b;
      const t = b.mode === 'boss' ? b.boss : (b.densest(80) || b.nearestEnemy(hero.x, hero.y));
      const dir = t ? Math.sign(t.x - hero.x) || hero.facing : hero.facing;
      hero.facing = dir;
      let endX = hero.x + dir * sk.dist;
      if (b.mode === 'boss') endX = Math.min(endX, b.boss.x + 40);
      endX = U.clamp(endX, b.arenaMin + 10, b.arenaMax - 10);
      hero.dashing = { sx: hero.x, ex: endX, sy: hero.y, ey: t && b.mode !== 'boss' ? U.lerp(hero.y, t.y, 0.7) : hero.y, t: 0, dur: 0.22, hit: new Set(), sk, repeats: (sk.repeats || 1) - 1, dir };
      hero.invulnT = Math.max(hero.invulnT, sk.invuln ? 0.3 * (sk.repeats || 1) + 0.1 : 0);
      hero.setAnim('dodge', 0.22 * (sk.repeats || 1));
    }
    updateDash(hero, dt) {
      const b = this.b; const D = hero.dashing; D.t += dt;
      const k = U.ease.outCubic(Math.min(1, D.t / D.dur));
      hero.x = U.lerp(D.sx, D.ex, k); hero.y = U.lerp(D.sy, D.ey, k);
      SS.Sprite.ghost(b.fx, hero, D.sk.color, 0.25);
      if (!D.evade && Math.random() < 0.5) b.fx.burst(hero.x, hero.y - 10, { n: 2, color: D.sk.color, speed: 40, life: 0.3 });
      if (!D.evade) for (const e of b.enemiesIn(hero.x, hero.y, D.sk.width || 24)) {
        if (D.hit.has(e)) continue; D.hit.add(e);
        b.dealHit(hero, e, this.dmg(hero, D.sk), this.hitOpts(hero, D.sk, { knock: D.sk.knockAll || 30, fromX: D.sx }));
        b.fx.slash(e.x, e.y - 14, D.dir, D.sk.color, { r: 14, life: 0.2, rot: U.rand(-1, 1) });
      }
      if (D.t >= D.dur) {
        if (D.repeats > 0) {
          const back = { sx: hero.x, ex: U.clamp(D.sx, b.arenaMin + 10, b.arenaMax - 10), sy: hero.y, ey: D.sy, t: 0, dur: D.dur, hit: new Set(), sk: D.sk, repeats: D.repeats - 1, dir: -D.dir };
          hero.facing = -D.dir; hero.dashing = back; SS.Audio.sfx('whoosh', { gap: 0 });
          return;
        }
        hero.dashing = null; hero.setAnim('idle');
        if (D.sk.endCc) for (const e of b.enemiesIn(hero.x, hero.y, 50)) b.applyCc(e, D.sk.endCc);
        b.cam.shake(0.2 + (D.sk.shake || 0));
      }
    }

    leap(hero, sk) {
      const b = this.b;
      const t = b.mode === 'boss' ? b.boss : (b.densest(sk.radius) || b.nearestEnemy(hero.x, hero.y));
      if (!t) return;
      const tx = b.mode === 'boss' ? t.x - t.rad - 8 : t.x, ty = b.mode === 'boss' ? b.laneY : t.y;
      const sx = hero.x, sy = hero.y; hero.busy = 0.55; hero.invulnT = 0.55; hero.vz = 210; hero.setAnim('attack', 0.55); hero.style = 'heavy';
      hero.faceTo(tx);
      let tt = 0;
      const step = () => {
        tt += 1 / 60; const k = Math.min(1, tt / 0.5);
        hero.x = U.lerp(sx, tx, k); hero.y = U.lerp(sy, ty, k);
        if (k < 1) b.later(1 / 60, step);
        else {
          hero.z = 0; hero.vz = 0;
          b.fx.sprite(sk.icon, tx, ty - 8, { scale: 2, life: 0.4, grow: 0.5 });
          b.fx.ring(tx, ty, sk.color, 4, sk.radius, 0.45, { size: 5, layer: 0 });
          b.fx.burst(tx, ty, { n: 22, color: ['#d8c8a0', sk.color], speed: 160, gz: 300, type: 'shard', size: 3, life: 0.8 });
          for (const e of b.enemiesIn(tx, ty, sk.radius)) b.dealHit(hero, e, this.dmg(hero, sk), this.hitOpts(hero, sk, { cc: sk.cc, knock: 60, fromX: tx }));
          b.cam.shake(0.45); b.cam.kick(0.08); b.hitstop(0.07);
          SS.Audio.sfx('explosion');
        }
      };
      b.later(0.02, step);
    }

    projectile(hero, sk) {
      const b = this.b;
      const t = b.mode === 'boss' ? b.boss : (b.nearestEnemy(hero.x, hero.y));
      hero.setAnim('attack', 0.3); hero.style = hero.def0.style; hero.busy = 0.18;
      if (t) hero.faceTo(t.x);
      const base = t ? Math.atan2((t.y - 12) - (hero.y - 14), t.x - hero.x) : (hero.facing > 0 ? 0 : Math.PI);
      const n = sk.count || 1;
      for (let i = 0; i < n; i++) {
        const a = base + (n > 1 ? (i / (n - 1) - 0.5) * (sk.spread || 0.4) : 0);
        b.later(i * 0.03, () => b.spawnProjectile({
          team: 'hero', owner: hero, x: hero.x + hero.facing * 8, y: hero.y, z: 14, angle: a, speed: sk.speed || 300,
          dmg: this.dmg(hero, sk), pierce: sk.pierce || 0, sprite: sk.proj && sk.proj.startsWith('fx') ? sk.proj : null, kind: sk.proj, size: sk.size || 1,
          homing: sk.homing || 0, explode: sk.explode || 0, knock: sk.knock || 0, color: sk.color, poison: sk.poison, heal: sk.heal, tick: sk.tick,
          range: sk.range || 320, skill: true, element: hero.def0.element, cc: sk.cc,
        }));
      }
      b.fx.glow(hero.x + hero.facing * 10, hero.y - 14, U.rgba(sk.color.length === 7 ? sk.color : '#ffffff', 0.8), 14, 0.2);
    }

    rain(hero, sk) {
      const b = this.b;
      hero.setAnim('cast', 0.45); hero.busy = 0.25;
      let cx, cy;
      if (b.mode === 'boss') { cx = b.boss.x; cy = b.laneY; }
      else if (sk.target === 'strongest') { const s = b.strongestEnemy(); cx = s.x; cy = s.y; }
      else { const d = b.densest(sk.radius) || b.nearestEnemy(hero.x, hero.y); cx = d.x; cy = d.y; }
      const n = sk.count;
      for (let i = 0; i < n; i++) {
        const delay = (sk.dur || 1) * (i / n) + 0.15;
        let px, py;
        if (sk.line) { px = hero.x + hero.facing * (30 + i * 30); py = b.mode === 'boss' ? b.laneY : hero.y + U.rand(-6, 6); if (b.mode === 'boss' && i >= 2) px = b.boss.x + U.rand(-12, 12); }
        else if (n === 1) { px = cx; py = cy; }
        else { const a = U.rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * sk.radius; px = cx + Math.cos(a) * r; py = U.clamp(cy + Math.sin(a) * r * 0.5, SS.GROUND_TOP + 10, SS.GROUND_BOTTOM); if (b.mode === 'boss') px = cx + U.rand(-18, 18); }
        b.later(delay, () => this._drop(hero, sk, px, py));
      }
    }
    _drop(hero, sk, x, y) {
      const b = this.b;
      const kind = sk.drop;
      const hitR = sk.explode || 16;
      const fall = 0.22;
      // falling visual
      if (kind === 'pillar') {
        b.fx.sprite('fx/b_38', x, y, { ay: 1, scale: 1.3, sy: 2.2, life: 0.45, grow: 0.2 });
        b.fx.add({ type: 'beam', x, y: y - 160, x2: x, y2: y, color: sk.color, size: 10, life: 0.25, add: true });
      } else {
        const sprite = kind === 'arrow' ? 'fx/a_07' : kind === 'bolt' ? 'fx/a_09' : 'fx/b_29';
        b.fx.add({ type: 'sprite', key: sprite, x: x + 40, y: y - 150, vx: -40 / fall, vy: 150 / fall, life: fall, rot: Math.atan2(150, -40) - Math.PI / 4 * 0, scale: kind === 'arrow' ? 0.8 : 1, add: true, noFade: true });
      }
      b.later(kind === 'pillar' ? 0.02 : fall, () => {
        b.fx.sprite(kind === 'star' ? 'fx/b_29' : kind === 'pillar' ? 'fx/b_19' : sk.explode ? 'fx/a_11' : 'fx/a_06', x, y - 6, { scale: sk.explode ? 1.3 : 0.7, life: 0.35, grow: 0.4 });
        b.fx.burst(x, y - 4, { n: 6, color: [sk.color, '#fff'], speed: 90, life: 0.35 });
        b.fx.ring(x, y, sk.color, 2, hitR, 0.3, { layer: 0 });
        for (const e of b.enemiesIn(x, y, hitR + 6)) b.dealHit(hero, e, this.dmg(hero, sk), this.hitOpts(hero, sk, { cc: sk.cc, knock: sk.explode ? 30 : 0, fromX: x, quiet: true }));
        if (sk.explode) { b.cam.shake(0.12 + (sk.shake || 0) * 0.3); SS.Audio.sfx(kind === 'pillar' ? 'holy' : 'explosion', { gap: 60 }); } else SS.Audio.sfx('hit', { gap: 50 });
        b.addLight(x, y - 8, hitR * 2.4, sk.color, 1, 0.3);
      });
    }

    trap(hero, sk) {
      const b = this.b;
      hero.setAnim('cast', 0.4); hero.busy = 0.2;
      let x = hero.x, y = hero.y;
      if (!sk.selfCenter) { const t = b.mode === 'boss' ? b.boss : (b.densest(sk.radius) || b.nearestEnemy(hero.x, hero.y)); x = t.x; y = b.mode === 'boss' ? b.laneY : t.y; }
      b.addZone({ x, y, r: sk.radius, dur: Math.max(sk.dur, 0.3), ticks: sk.ticks || 1, follow: sk.selfCenter ? hero : null, color: sk.color, fx: sk.fx,
        onTick: (z) => {
          for (const e of b.enemiesIn(z.x, z.y, z.r)) {
            b.dealHit(hero, e, this.dmg(hero, sk), this.hitOpts(hero, sk, { cc: sk.cc, quiet: (sk.ticks || 1) > 2, noKnock: true }));
            if (sk.burn) { e.burning = 3; e.burnDps = hero.effAtk() * sk.burn * (1 + hero.stats.elemDmg); }
          }
          if (sk.healTick) b.heal(hero, hero.maxHp * sk.healTick, true);
        } });
    }

    beam(hero, sk) {
      const b = this.b;
      const t = b.mode === 'boss' ? b.boss : b.nearestEnemy(hero.x, hero.y);
      if (t) hero.faceTo(t.x);
      hero.setAnim(sk.instant ? 'attack' : 'cast', sk.instant ? 0.3 : sk.dur); hero.style = sk.instant ? 'thrust' : 'cast';
      hero.busy = sk.dur + 0.1;
      const ticks = sk.ticks || 1;
      for (let i = 0; i < ticks; i++) {
        b.later(0.05 + (sk.dur * i) / ticks, () => {
          if (hero.dead) return;
          const x0 = hero.x + hero.facing * 8, y0 = hero.y;
          const x1 = x0 + hero.facing * sk.length;
          b.fx.add({ type: 'beam', x: x0, y: y0 - 14, x2: x1, y2: y0 - 14, color: sk.color, size: sk.width * 0.7, life: sk.instant ? 0.2 : sk.dur / ticks + 0.06, add: true });
          if (i % 2 === 0 || sk.instant) b.fx.sprite(sk.icon, x1 - hero.facing * 10, y0 - 14, { scale: 1, life: 0.25, flip: hero.facing < 0 });
          for (const e of b.enemies()) {
            if (e.dead) continue;
            const along = (e.x - x0) * hero.facing;
            if (along > -6 && along < sk.length + e.rad && Math.abs(e.y - y0) < sk.width + e.rad * 0.5 || (e.isBoss && along > -6 && along < sk.length + e.rad))
              b.dealHit(hero, e, this.dmg(hero, sk), this.hitOpts(hero, sk, { knock: sk.knock || 0, quiet: ticks > 2, noKnock: !sk.knock }));
          }
          b.addLight((x0 + x1) / 2, y0 - 14, sk.length * 0.6, sk.color, 0.8, 0.15);
          if (ticks > 2 && i % 3 === 0) SS.Audio.sfx('thunder', { gap: 120 });
          b.cam.shake(0.05);
        });
      }
    }

    chain(hero, sk) {
      const b = this.b;
      hero.setAnim('cast', 0.35); hero.busy = 0.2;
      let from = { x: hero.x + hero.facing * 8, y: hero.y - 16 };
      let cur = b.mode === 'boss' ? b.boss : b.nearestEnemy(hero.x, hero.y);
      const hit = new Set(); let mult = 1;
      for (let i = 0; i < sk.bounces && cur; i++) {
        const tgt = cur, f = from, m = mult;
        b.later(i * 0.07, () => {
          if (tgt.dead) return;
          b.fx.bolt(f.x, f.y, tgt.x, tgt.y - tgt.height * 0.5, sk.color, 2, 0.2);
          b.fx.sprite('fx/a_06', tgt.x, tgt.y - tgt.height * 0.5, { scale: 0.7, life: 0.2 });
          b.dealHit(hero, tgt, this.dmg(hero, sk, m), this.hitOpts(hero, sk, { quiet: i > 0 }));
          if (Math.random() < 0.3) b.applyCc(tgt, { stun: 0.4 });
          b.addLight(tgt.x, tgt.y - 10, 40, sk.color, 1, 0.15);
        });
        hit.add(cur); from = { x: cur.x, y: cur.y - cur.height * 0.5 }; mult *= sk.falloff;
        cur = b.enemies().filter((e) => !e.dead && !hit.has(e) && U.dist(e.x, e.y, cur.x, cur.y) < sk.range).sort((a, c) => U.dist(a.x, a.y, cur.x, cur.y) - U.dist(c.x, c.y, cur.x, cur.y))[0];
        if (!cur && b.mode === 'boss' && i < sk.bounces - 1 && !b.boss.dead) cur = b.boss; // re-strike boss in duel
      }
    }

    buff(hero, sk) {
      const b = this.b;
      if (sk.hpCost) { hero.hp = Math.max(1, hero.hp - hero.maxHp * sk.hpCost); b.fx.text(hero.x, hero.y - 40, '-' + U.fmt(hero.maxHp * sk.hpCost), '#ff5050'); }
      hero.addBuff(sk.id, sk.buffs || {}, sk.dur, { multishot: sk.multishot || 0, cleaveAttacks: !!sk.cleaveAttacks, aura: sk.aura || sk.color });
      if (sk.stealth) { hero.stealthT = sk.stealth; hero.invulnT = Math.max(hero.invulnT, 0.6); }
      hero.setAnim('cast', 0.5); hero.busy = 0.3;
      b.fx.sprite(sk.icon, hero.x, hero.y - 16, { scale: 1.6, life: 0.6, grow: 0.6 });
      b.fx.ring(hero.x, hero.y, sk.color, 4, 40, 0.5, { layer: 0 });
      b.fx.burst(hero.x, hero.y - 16, { n: 20, color: [sk.color, '#fff'], speed: 90, life: 0.6, grav: -60 });
      b.flashScreen(sk.color, 0.12);
      b.cam.kick(0.05);
    }

    shield(hero, sk) {
      const b = this.b;
      hero.shield = hero.maxHp * sk.absorb; hero.shieldT = sk.dur;
      if (sk.buffs) hero.addBuff(sk.id, sk.buffs, sk.dur, { aura: sk.color });
      if (sk.heal) b.heal(hero, hero.maxHp * sk.heal);
      if (sk.taunt) for (const e of b.enemiesIn(hero.x, hero.y, 140)) e.tauntT = sk.dur;
      hero.setAnim('cast', 0.4); hero.busy = 0.25;
      b.fx.sprite(sk.icon, hero.x, hero.y - 16, { scale: 1.8, life: 0.6, grow: 0.3 });
      b.fx.ring(hero.x, hero.y - 16, sk.color, 30, 6, 0.4, { flat: 1 });
    }

    heal(hero, sk) {
      const b = this.b;
      b.heal(hero, hero.maxHp * sk.heal);
      hero.addBuff(sk.id, sk.buffs || {}, sk.dur, { regen: sk.regen, aura: sk.aura || sk.color });
      hero.setAnim('cast', 0.5); hero.busy = 0.3;
      b.fx.sprite(sk.icon, hero.x, hero.y - 8, { scale: 1.4, life: 0.7, ay: 1 });
      b.fx.burst(hero.x, hero.y - 10, { n: 16, color: ['#8f8', '#fff'], speed: 60, grav: -80, life: 0.8 });
    }

    summon(hero, sk) {
      const b = this.b;
      hero.setAnim('cast', 0.6); hero.busy = 0.35;
      if (sk.empower) for (const m of b.allies) if (!m.dead) { m.empower += sk.empower; m.outline = '#ff9adf'; }
      for (let i = 0; i < sk.count; i++) {
        b.later(i * 0.08, () => {
          const m = new SS.Minion(sk.minion, hero, sk.dur, sk.power * (1 + hero.stats.skillDmg));
          if (b.mode === 'boss') { m.y = b.laneY + U.rand(-8, 8); m.x = hero.x + 20 + i * 12; }
          if (sk.empower) { m.empower = sk.empower; m.outline = '#ff9adf'; }
          b.allies.push(m);
          b.fx.sprite('fx/circle_violet', m.x, m.y, { scale: 1, life: 0.6, layer: 0 });
          b.fx.burst(m.x, m.y - 8, { n: 10, color: sk.color, speed: 60, life: 0.5, grav: -50 });
        });
      }
    }

    execute(hero, sk) {
      const b = this.b;
      const t = b.mode === 'boss' ? b.boss : b.strongestEnemy(170);
      if (!t) return;
      const side = b.mode === 'boss' ? -1 : (t.x > hero.x ? 1 : -1);
      SS.Sprite.ghost(b.fx, hero, sk.color, 0.35);
      b.fx.burst(hero.x, hero.y - 12, { n: 12, color: sk.color, speed: 60, life: 0.4 });
      hero.x = t.x + side * (t.rad + 8); hero.y = t.y; hero.faceTo(t.x);
      hero.setAnim('attack', 0.3); hero.style = 'dual'; hero.busy = 0.3; hero.invulnT = Math.max(hero.invulnT, 0.3);
      b.later(0.1, () => {
        const low = t.hp / t.maxHp < sk.execAt;
        b.dealHit(hero, t, this.dmg(hero, sk, low ? 1 + sk.execBonus : 1), this.hitOpts(hero, sk, { forceCrit: low, knock: 40 }));
        b.fx.slash(t.x, t.y - 14, -side, sk.color, { r: 18, size: 6, rot: 0.6, life: 0.3 });
        b.fx.slash(t.x, t.y - 14, side, '#fff', { r: 16, size: 3, rot: -0.6, life: 0.3 });
        b.hitstop(0.08); b.cam.kick(0.07);
      });
    }

    whirl(hero, sk) {
      hero.whirl = { t: 0, dur: sk.dur, tick: 0, sk };
      hero.setAnim('attack', sk.dur); hero.style = 'dual';
    }
    updateWhirl(hero, dt) {
      const b = this.b; const W = hero.whirl; W.t += dt; W.tick -= dt;
      const t = b.mode === 'boss' ? b.boss : b.nearestEnemy(hero.x, hero.y);
      if (t && Math.abs(t.x - hero.x) > W.sk.radius * 0.5) hero.moveToward(t.x - Math.sign(t.x - hero.x) * W.sk.radius * 0.4, b.mode === 'boss' ? b.laneY : t.y, dt, 0.9);
      hero.facing = Math.sin(W.t * 30) > 0 ? 1 : -1;
      hero.clampLane(b.arenaMin, b.arenaMax);
      if (W.tick <= 0) {
        W.tick = W.sk.interval;
        b.fx.slash(hero.x, hero.y - 12, hero.facing, W.sk.color, { r: W.sk.radius * 0.6, sweep: 5.5, life: 0.2, size: 4, rot: W.t * 9 });
        for (const e of b.enemiesIn(hero.x, hero.y, W.sk.radius)) b.dealHit(hero, e, this.dmg(hero, W.sk), this.hitOpts(hero, W.sk, { quiet: true, knock: 10, fromX: hero.x }));
        SS.Audio.sfx('slash', { gap: 90 });
      }
      if (W.t >= W.dur) { hero.whirl = null; hero.setAnim('idle'); }
    }

    barrage(hero, sk) {
      const b = this.b;
      this.closeIn(hero, sk.line ? 50 : sk.radius);
      hero.busy = sk.hits * sk.interval + 0.1;
      for (let i = 0; i < sk.hits; i++) {
        b.later(i * sk.interval, () => {
          if (hero.dead) return;
          hero.setAnim('attack', sk.interval * 1.8); hero.style = hero.def0.style;
          const f = hero.facing; const last = i === sk.hits - 1;
          const ox = hero.x + f * U.rand(8, sk.line ? sk.radius * 0.8 : 20), oy = hero.y - U.rand(6, 22);
          if (sk.line) b.fx.add({ type: 'beam', x: hero.x + f * 6, y: oy, x2: hero.x + f * sk.radius, y2: oy + U.rand(-4, 4), color: sk.color, size: 3, life: 0.1, add: true });
          else b.fx.slash(ox, oy, f, sk.color, { r: 10, size: 3, life: 0.15, rot: U.rand(-1.5, 1.5) });
          b.fx.sprite('fx/a_06', ox, oy, { scale: 0.45, life: 0.15 });
          for (const e of b.enemiesIn(hero.x, hero.y, sk.radius, f, sk.line ? 0.7 : 1.8)) {
            b.dealHit(hero, e, this.dmg(hero, sk), this.hitOpts(hero, sk, { quiet: !last, noKnock: !last, knock: last ? sk.finalKnock || 30 : 0 }));
          }
          SS.Audio.sfx(hero.def0.style === 'fist' ? 'hit' : 'slash', { gap: 40 });
          if (last) { b.cam.shake(0.25); b.hitstop(0.06); }
        });
      }
    }

    pull(hero, sk) {
      const b = this.b;
      const t = b.mode === 'boss' ? b.boss : (b.densest(sk.radius) || b.nearestEnemy(hero.x, hero.y));
      const x = t.x, y = b.mode === 'boss' ? b.laneY : t.y;
      hero.setAnim('cast', 0.5); hero.busy = 0.3;
      b.addZone({ x, y, r: sk.radius, dur: sk.dur, ticks: sk.ticks, color: sk.color, fx: sk.fx, vortex: true,
        onTick: (z) => { for (const e of b.enemiesIn(z.x, z.y, z.r)) b.dealHit(hero, e, this.dmg(hero, sk), this.hitOpts(hero, sk, { quiet: true, noKnock: true })); },
        onUpdate: (z, dt) => { for (const e of b.enemiesIn(z.x, z.y, z.r)) if (!e.isBoss) { e.x = U.damp(e.x, z.x, 3, dt); e.y = U.damp(e.y, z.y, 3, dt); } },
        onEnd: (z) => {
          b.fx.sprite('fx/b_20', z.x, z.y - 10, { scale: 2.2, life: 0.5, grow: 0.5 });
          b.fx.burst(z.x, z.y - 10, { n: 30, color: [sk.color, '#fff', '#f0f'], speed: 200, life: 0.6 });
          for (const e of b.enemiesIn(z.x, z.y, z.r * 0.7)) b.dealHit(hero, e, this.dmg(hero, sk, sk.burst / sk.power), this.hitOpts(hero, sk, { knock: 70, fromX: z.x }));
          b.cam.shake(0.4); SS.Audio.sfx('explosion');
        } });
    }
  }
  SS.Skills = Skills;
})();
