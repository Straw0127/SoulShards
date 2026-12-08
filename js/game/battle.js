// SOULSHARD — the battle scene. Runs wave combat (auto-moving hero, dynamic camera, advancing between
// waves) and transitions into the cinematic side-view boss duel with interactive QTE attacks.
(function () {
  const SS = window.SS;
  const U = SS.U;

  class Battle {
    constructor(game, heroId, wi, li) {
      this.game = game; this.heroId = heroId;
      this.stage = SS.Stages.build(wi, li);
      this.world = this.stage.world;
      this.fx = new SS.Particles();
      this.fx.lowQuality = game.settings.quality === 'low';
      this.cam = new SS.Camera(SS.VW, SS.VH);
      this.cam.shakeEnabled = game.settings.shake;
      this.bg = new SS.Background(this.world.theme, wi * 20 + li + 1);
      this.skills = new SS.Skills(this);
      const stats = SS.Profile.stats(heroId);
      this.hero = new SS.Hero(heroId, stats);
      this.hero.x = 140; this.hero.y = 210;
      const eq = SS.Profile.equipped(heroId);
      this.weapon = eq.weapon;
      this.weaponColor = this.weapon ? SS.RARITIES[this.weapon.rarity].color : '#fff';
      if (this.weapon && (this.weapon.rarity >= 3 || this.weapon.plus >= 10)) this.hero.weaponAura = this.weaponColor;
      this.enemyList = []; this.allies = []; this.projectiles = []; this.zones = []; this.telegraphs = []; this.timers = []; this.lights = [];
      this.mode = 'intro'; this.modeT = 0; this.time = 0; this.realTime = 0; this.timeScale = 1; this.hitstopT = 0; this.flashA = 0; this.flashC = '#fff';
      this.waveIdx = -1; this.arenaMin = -9999; this.arenaMax = 9999; this.laneY = 214; this.letter = 0; this.letterTarget = 0;
      this.boss = null; this.qteActive = false; this.bossTime = 0; this.paused = false;
      // player input written by the HUD (joystick / keys / attack button); auto = classic auto-battle
      this.ctl = { mx: 0, my: 0, attack: false, attackTap: 0 };
      this.chests = [];
      this.auto = game.settings.autoBattle !== false;
      this.loot = { gold: 0, ore: 0, shards: 0, items: [] };
      this.tally = { kills: 0, qteOk: 0, qteTotal: 0, qteFail: 0, damageTaken: 0, perfectEvades: 0 };
      this.levelUps = [];
      this.cam.x = this.hero.x + 60; this.cam.y = 150; this.cam.zoom = 1.3; this.cam.tzoom = 1.05; this.cam.tx = this.hero.x + 60; this.cam.ty = 145;
      this.ended = false;
      this.later(0.4, () => this.game.hud.banner(`${this.world.subtitle} · ${this.world.name}`, `Stage ${li + 1}`, 1.8));
      this.later(2.2, () => this.startWave(0));
      SS.Audio.playMusic('world' + wi, this.world.music);
    }

    // ------------------------------------------------ queries
    enemies() { return this.boss && !this.boss.dead ? this.enemyList.concat([this.boss]) : this.enemyList; }
    anyEnemy() { return this.enemies().some((e) => !e.dead); }
    heroSide() { return [this.hero, ...this.allies].filter((a) => !a.dead); }
    nearestEnemy(x, y) {
      let best = null, bd = 1e9;
      for (const e of this.enemies()) { if (e.dead || e.anim === 'spawn') continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.6); if (d < bd) { bd = d; best = e; } }
      return best;
    }
    strongestEnemy(range = 9999) {
      let best = null;
      for (const e of this.enemies()) if (!e.dead && U.dist(e.x, e.y, this.hero.x, this.hero.y) < range && (!best || e.hp > best.hp)) best = e;
      return best || this.nearestEnemy(this.hero.x, this.hero.y);
    }
    densest(r) {
      let best = null, bn = 0;
      for (const e of this.enemies()) {
        if (e.dead) continue; let n = 0;
        for (const o of this.enemies()) if (!o.dead && U.dist(e.x, e.y, o.x, o.y) < r) n++;
        if (n > bn) { bn = n; best = e; }
      }
      return best;
    }
    enemiesIn(x, y, r, facing, arc) {
      const out = [];
      for (const e of this.enemies()) {
        if (e.dead) continue;
        const dx = e.x - x, dy = (e.y - y) * 1.5;
        const d = Math.hypot(dx, dy);
        if (d > r + e.rad * 0.7) continue;
        if (facing && arc && d > 8) { const ang = Math.atan2(dy, dx * facing); if (Math.abs(ang) > arc / 2) continue; }
        out.push(e);
      }
      return out;
    }
    pickHeroTarget(h) {
      if (this.mode === 'boss' || this.mode === 'bossIntro') {
        const adds = this.enemyList.filter((e) => !e.dead && Math.abs(e.x - h.x) < 70);
        if (adds.length) return adds[0];
        return this.boss && !this.boss.dead && this.mode === 'boss' ? this.boss : null;
      }
      return this.nearestEnemy(h.x, h.y);
    }
    pickEnemyTarget(e) {
      if (this.hero.stealthT > 0) { const m = this.allies.filter((a) => !a.dead); return m.length ? m[0] : null; }
      if (e.tauntT > 0) return this.hero.dead ? null : this.hero;
      let best = this.hero.dead ? null : this.hero, bd = best ? U.dist(e.x, e.y, best.x, best.y) : 1e9;
      for (const a of this.allies) if (!a.dead) { const d = U.dist(e.x, e.y, a.x, a.y); if (d < bd - 20) { bd = d; best = a; } }
      return best;
    }

    // ------------------------------------------------ timers / fx helpers
    later(t, fn) { this.timers.push({ t, fn }); }
    hitstop(t) { this.hitstopT = Math.max(this.hitstopT, t); }
    flashScreen(c, a) { if (!this.game.settings.flashes) a *= 0.3; this.flashC = c; this.flashA = Math.max(this.flashA, a); }
    addLight(x, y, r, color, i = 1, dur = 0.3) { this.lights.push({ x, y, r, color: color.startsWith('#') ? U.rgba(color, 0.9) : color, i, t: dur, dur }); }
    toast(m) { this.game.hud.toast(m); }
    telegraph(cfg) { cfg.t = 0; this.telegraphs.push(cfg); return cfg; }
    addZone(z) { z.t = 0; z.tickT = 0; z.tickEvery = z.dur / Math.max(1, z.ticks); this.zones.push(z); }

    // ------------------------------------------------ waves
    startWave(i) {
      this.waveIdx = i; this.mode = 'wave'; this.modeT = 0;
      const W = this.stage.waves[i];
      const anchor = this.hero.x + 70;
      this.arenaMin = anchor - 240; this.arenaMax = anchor + 240;
      const left = this.cam.x - SS.VW / 2 / this.cam.z, right = this.cam.x + SS.VW / 2 / this.cam.z;
      // from wave 2 on, part of every wave flanks the hero from behind (more in later waves)
      const pool = W.spawns.map((s, k) => k).filter((k) => !W.spawns[k].elite);
      for (let a = pool.length - 1; a > 0; a--) { const j = Math.floor(Math.random() * (a + 1)); [pool[a], pool[j]] = [pool[j], pool[a]]; }
      const nBehind = i === 0 ? 0 : Math.round(pool.length * U.clamp(0.25 + i * 0.03, 0.25, 0.45));
      const behind = new Set(pool.slice(0, nBehind));
      if (nBehind) this.later(0.5, () => this.game.hud.toast(`⚠ ${nBehind} enem${nBehind === 1 ? 'y' : 'ies'} from behind!`));
      W.spawns.forEach((s, k) => {
        this.later(0.15 + k * 0.18, () => {
          const fromLeft = behind.has(k);
          const x = fromLeft ? left + U.rand(10, 40) : right - U.rand(10, 60);
          const y = U.rand(SS.GROUND_TOP + 16, SS.GROUND_BOTTOM - 4);
          this.spawnEnemy(s.id, { x, y, elite: s.elite, waveMult: W.mult });
        });
      });
      this.game.hud.wave(i + 1, this.stage.waves.length);
      SS.Audio.sfx('wave');
    }
    spawnEnemy(id, o) {
      const e = new SS.Monster(id, this.stage, o);
      this.enemyList.push(e);
      this.fx.sprite(e.elite ? 'fx/circle_pink' : 'fx/circle_violet', e.x, e.y, { scale: e.elite ? 1.2 : 0.8, life: 0.6, layer: 0, add: true });
      this.fx.burst(e.x, e.y - 8, { n: 8, color: e.M.colors, speed: 50, life: 0.4, grav: -40 });
      if (e.elite) { this.game.hud.toast(`${e.name} appears!`, 'elite'); this.addLight(e.x, e.y, 60, '#ff4060', 1, 0.6); }
      return e;
    }
    waveCleared() {
      const h = this.hero;
      const heal = h.maxHp * h.stats.waveHeal;
      this.heal(h, heal);
      const gold = Math.round(6 * Math.pow(this.stage.scale, 0.75) * (1 + this.waveIdx * 0.1));
      this.loot.gold += gold;
      this.game.hud.waveClear(this.waveIdx + 1, gold);
      const n = this.stage.waves.length;
      if (this.waveIdx >= n - 1) { // last wave: a chest with a potion, then the boss
        this.dropChest(h.x + 34 * (h.facing || 1));
        this.later(2.8, () => this.startBossIntro()); this.mode = 'cleared'; return;
      }
      if (this.waveIdx === Math.floor((n - 1) / 2)) this.dropChest(h.x + 80); // mid-stage chest, on the hero's path
      this.mode = 'cleared';
      this.later(0.9, () => { this.mode = 'advance'; this.modeT = 0; this.arenaMin = -1e9; this.arenaMax = 1e9; });
    }

    // ------------------------------------------------ treasure chests (health potions)
    dropChest(x) {
      const y = U.clamp(this.hero.y, SS.GROUND_TOP + 14, SS.GROUND_BOTTOM - 6);
      const c = { x, y, t: 0, opened: false, openT: 0, z: 40 };
      this.chests.push(c);
      this.fx.burst(x, y - 8, { n: 14, color: ['#ffe680', '#fff', '#e8b84a'], speed: 70, life: 0.5, grav: -30 });
      this.game.hud.toast('A treasure chest appeared!');
      SS.Audio.sfx('coin', { gap: 0 });
    }
    updateChests(dt) {
      const h = this.hero;
      for (const c of this.chests) {
        c.t += dt;
        if (c.z > 0) { c.z = Math.max(0, c.z - 160 * dt); if (c.z === 0) this.fx.dust(c.x, c.y, 4); }
        if (!c.opened) {
          // opens when the hero walks over it, or by itself after a moment (so AUTO mode gets it too)
          if ((c.z === 0 && Math.hypot(h.x - c.x, (h.y - c.y) * 1.4) < 22) || c.t > 2.4) this.openChest(c);
        } else c.openT += dt;
      }
      this.chests = this.chests.filter((c) => c.openT < 1.6);
    }
    openChest(c) {
      const h = this.hero; c.opened = true;
      h.potions = Math.min(h.potions + 1, 9);
      this.fx.burst(c.x, c.y - 10, { n: 26, color: ['#ffe680', '#fff', '#ff8a8a'], speed: 120, life: 0.7, grav: 60 });
      this.fx.sprite('item/potion_red', c.x, c.y - 18, { scale: 1, life: 1.0, vy: -30, layer: 2, add: false });
      this.fx.glow(c.x, c.y - 8, 'rgba(255,220,120,0.9)', 26, 0.5);
      this.game.hud.toast(`+1 Health Potion! (${h.potions} in bag)`, 'gold');
      this.game.hud.potionGain && this.game.hud.potionGain();
      SS.Audio.sfx('levelup', { gap: 0 });
    }
    drawChests(ctx, t) {
      for (const c of this.chests) {
        const img = SS.Assets.get(c.opened ? 'gen/chest.verdant.1' : 'gen/chest.verdant.0');
        ctx.globalAlpha = c.opened ? Math.max(0, 1 - Math.max(0, c.openT - 0.8) / 0.8) : 1;
        ctx.fillStyle = 'rgba(10,6,18,0.35)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
        if (!c.opened) { // pulsing glow so it reads as a pickup
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 6);
          ctx.drawImage(SS.glowTex('rgba(255,220,120,0.9)'), c.x - 18, c.y - 26 - c.z, 36, 32);
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        }
        ctx.drawImage(img, Math.round(c.x - img.width / 2), Math.round(c.y - img.height + 1 - c.z));
        ctx.globalAlpha = 1;
      }
    }

    // ------------------------------------------------ boss
    startBossIntro() {
      this.mode = 'bossIntro'; this.modeT = 0; this.bossTime = 0;
      for (const a of this.allies) if (!a.dead && a.kind === 'turret') a.life = Math.min(a.life, 0.1);
      const X0 = this.hero.x + 130;
      this.arenaMin = X0 - 220; this.arenaMax = X0 + 215;
      const info = this.stage.boss;
      const boss = (this.boss = new SS.Boss(info, this.stage, this.hero));
      boss.x = this.arenaMax - 30; boss.y = this.laneY; boss.facing = -1; boss.alpha = 0;
      boss.state = 'intro'; boss.stateT = 3.4; boss.setAnim('idle');
      this.letterTarget = 1;
      this.game.hud.bossWarning(boss);
      SS.Audio.stopMusic();
      SS.Audio.sfx('warn');
      this.flashScreen('#ff2040', 0.35);
      // cinematic: pan to boss, roar, then frame both fighters
      this.later(0.9, () => {
        boss.alpha = 1;
        this.fx.sprite('fx/circle_pink', boss.x, boss.y, { scale: 2.6, life: 1.2, layer: 0 });
        this.fx.burst(boss.x, boss.y - 30, { n: 40, color: boss.D.colors.concat(['#fff']), speed: 180, life: 0.9 });
        boss.setAnim('spawn', 0.7);
        this.cam.cinematic(boss.x - 10, 150, 1.7, 0.7);
        this.cam.shake(0.6);
        SS.Audio.sfx('roar');
        this.game.hud.bossTitle(boss);
      });
      this.later(1.7, () => boss.setAnim('charge', 1.1));
      this.later(3.0, () => {
        this.cam.cinematic((this.hero.x + boss.x) / 2, 152, 1.15, 0.8);
        const pal = boss.info.tier === 'signature' ? (this.stage.wi === 9 ? SS.MUSIC.final : SS.MUSIC.boss) : Object.assign({}, SS.MUSIC.boss, { root: this.world.music.root });
        SS.Audio.playMusic('boss' + this.stage.wi + boss.info.tier, pal);
      });
      this.later(3.8, () => { this.mode = 'boss'; this.letterTarget = 0.35; this.game.hud.bossBar(boss); boss.state = 'idle'; boss.stateT = 1; });
    }
    bossTelegraph(boss, m) {
      this.game.hud.bossMove(m.name, m.type === 'qte');
      if (m.type === 'qte') {
        this.fx.sprite('fx/mark_alert', boss.x, boss.y - boss.height - 8, { life: 1.0, scale: 1.4, add: false, pop: true });
        this.addLight(boss.x, boss.y - 20, 90, '#ff3050', 1.2, 1.0);
        SS.Audio.sfx('warn');
      } else if (m.type === 'shockwave') {
        this.telegraph({ shape: 'line', x: boss.x, y: boss.y, angle: Math.PI, len: boss.x - this.arenaMin, width: 12, dur: m.windup / boss.diff, owner: boss });
        this.game.hud.hint('evade', 'JUMP!');
      } else if (m.type === 'melee') {
        boss.flash = 0.6; this.game.hud.hint('evade', 'EVADE!');
      }
    }
    bossExecute(boss, m) {
      const h = this.hero;
      const dmgBase = boss.atk * (m.power || 1);
      switch (m.type) {
        case 'melee': {
          boss.setAnim('attack', 0.45); boss.style = m.anim || 'lunge'; boss.stateT = 0.5;
          this.later(0.18, () => {
            const fxX = boss.x - boss.rad - 6;
            this.fx.sprite(m.fx || 'fx/b_39', fxX, boss.y - 20, { scale: 1.6, life: 0.3, flip: true });
            if (Math.abs(h.x - boss.x) < boss.reach + boss.rad + 20 && h.z < 8) this.damageHero(dmgBase * 3, { knock: 140, from: boss, crushing: m.anim === 'slam' });
            this.cam.shake(m.shake || 0.35); SS.Audio.sfx('heavy');
          });
          break;
        }
        case 'projectile': {
          boss.setAnim('attack', 0.5); boss.style = 'cast'; boss.stateT = (m.count || 1) * (m.interval || 0.2) + 0.3;
          for (let i = 0; i < (m.count || 1); i++) this.later(i * (m.interval || 0.2), () => {
            if (boss.dead) return;
            const sy = boss.y - boss.height * 0.55;
            const ang = Math.atan2((h.y - 16) - sy, h.x - boss.x) + U.rand(-0.08, 0.08);
            this.spawnProjectile({ team: 'enemy', owner: boss, x: boss.x - boss.rad, y: boss.y, z: boss.height * 0.55, angle: ang, speed: m.speed || 230, dmg: dmgBase * 2.2, sprite: m.proj, size: 1.1, range: 500, color: boss.D.colors[0] });
            SS.Audio.sfx('magic', { gap: 60 });
          });
          break;
        }
        case 'shockwave': {
          boss.setAnim('attack', 0.5); boss.style = 'slam'; boss.stateT = 0.8;
          this.later(0.2, () => {
            this.cam.shake(0.5); SS.Audio.sfx('explosion');
            this.spawnProjectile({ team: 'enemy', owner: boss, x: boss.x - boss.rad, y: this.laneY, z: 0, angle: Math.PI, speed: m.speed || 260, dmg: dmgBase * 2.6, ground: true, color: m.color || '#ffcf8a', range: 500, size: 1.4 });
          });
          break;
        }
        case 'rain': {
          boss.setAnim('cast', 0.8); boss.stateT = (m.count || 5) * (m.interval || 0.25) + 0.8;
          for (let i = 0; i < (m.count || 5); i++) this.later(i * (m.interval || 0.25), () => {
            const tx = h.x + U.rand(-30, 30), ty = this.laneY;
            this.telegraph({ shape: 'circle', x: tx, y: ty, r: 22, dur: 0.75, owner: boss, onDone: () => {
              this.fx.sprite(m.drop || 'fx/b_21', tx, ty - 10, { scale: 1.2, life: 0.4, grow: 0.3 });
              this.fx.burst(tx, ty, { n: 10, color: boss.D.colors, speed: 120, life: 0.4 });
              if (Math.abs(h.x - tx) < 24 && h.z < 6) this.damageHero(dmgBase * 1.8, { knock: 40, fromX: tx });
              SS.Audio.sfx('explosion', { gap: 80 }); this.cam.shake(0.12);
            } });
          });
          break;
        }
        case 'summon': {
          boss.setAnim('cast', 0.8); boss.stateT = 1;
          for (let i = 0; i < (m.count || 2); i++) this.later(0.2 + i * 0.25, () => this.spawnEnemy(m.monster, { x: boss.x - 30 - i * 16, y: this.laneY + U.rand(-20, 20), waveMult: 0.8 }));
          SS.Audio.sfx('summon');
          break;
        }
        case 'qte': this.startQTE(boss, m); break;
      }
    }
    startQTE(boss, m) {
      boss.state = 'qte'; boss.setAnim('charge', 99);
      this.qteActive = true; this.timeScale = 0.12; this.letterTarget = 1;
      const h = this.hero;
      this.cam.cinematic((h.x + boss.x) / 2 + 10, 148, 1.45, 0.4);
      this.tally.qteTotal++;
      this.flashScreen('#ff2040', 0.25);
      SS.Audio.sfx('roar', { gap: 0 });
      const tm = (1 + h.stats.qteTime) * U.clamp(1.12 - this.stage.wi * 0.025, 0.85, 1.12);
      // Some grab-type attacks physically pull the hero to the boss while the QTE runs
      if (m.qte.kind === 'mash' && !h.ranged) { h.x = boss.x - boss.rad - 14; }
      this.game.qte.start(Object.assign({ name: m.name }, m.qte), {
        timeMult: tm,
        onDone: (ok, score) => {
          this.qteActive = false; this.timeScale = 1; this.letterTarget = 0.35;
          this.cam.cinematic((h.x + boss.x) / 2, 152, 1.15, 0.5);
          if (ok) { this.tally.qteOk++; this.qteSuccess(boss, m, score); } else { this.tally.qteFail++; this.qteFail(boss, m); }
          boss.state = 'recover'; boss.stateT = ok ? 1.2 : 0.8;
        },
      });
    }
    qteSuccess(boss, m, score) {
      const h = this.hero;
      const base = Math.max(h.effAtk() * 9 * (1 + h.stats.counterDmg), boss.maxHp * 0.05) * (0.7 + 0.3 * score);
      this.game.hud.bigText(m.result === 'break' ? 'GUARD BREAK!' : m.result === 'parry' ? 'PARRY!' : m.result === 'dodge' ? 'DODGED!' : 'COUNTER!', '#ffe680');
      if (m.result === 'dodge') {
        h.invulnT = 0.8; h.vz = 160; SS.Sprite.ghost(this.fx, h, '#9ff', 0.4);
        h.addBuff('focus', { crit: 0.3, aspd: 0.3 }, 5, { aura: '#9ff' });
        this.later(0.5, () => this.dealHit(h, boss, base * 0.6, { source: h, forceCrit: true, color: '#fff', counter: true }));
      } else if (m.result === 'break') {
        boss.breakT = 3.2; boss.vulnerable = 3.2; boss.setAnim('stun');
        this.later(0.1, () => this.dealHit(h, boss, base * 0.5, { source: h, forceCrit: true, counter: true }));
        this.fx.text(boss.x, boss.y - boss.height - 10, 'VULNERABLE', '#ff80ff', { size: 9, life: 1.4, vy: -10 });
      } else { // counter / parry: cinematic strike
        this.letterTarget = 1; this.timeScale = 0.35;
        const sx = h.x;
        if (!h.ranged) { h.x = boss.x - boss.rad - 10; SS.Sprite.ghost(this.fx, Object.assign({}, h, { x: sx }), h.def0.trail, 0.4); }
        h.setAnim('attack', 0.4); h.style = h.def0.style === 'cast' ? 'cast' : h.def0.style === 'ranged' || h.def0.style === 'gun' ? h.def0.style : 'heavy';
        this.cam.cinematic(boss.x - 20, 146, 1.75, 0.25);
        if (h.ranged) this.spawnProjectile({ team: 'hero', owner: h, x: h.x + 8, y: h.y, z: 16, angle: 0, speed: 520, dmg: 0, sprite: h.def0.skills[0].proj || 'fx/a_00', size: 2, range: 600, color: h.def0.color, dummy: true });
        for (let i = 0; i < 3; i++) this.later(0.15 + i * 0.12, () => {
          this.dealHit(h, boss, base / 3, { source: h, forceCrit: true, counter: true, knock: 0 });
          this.fx.slash(boss.x - 6, boss.y - boss.height * 0.5, 1, h.def0.trail, { r: 26, size: 8, life: 0.3, rot: i - 1 });
          this.fx.sprite('fx/a_10', boss.x, boss.y - boss.height * 0.5, { scale: 1.4, life: 0.3, grow: 0.5 });
          this.cam.shake(0.4); this.hitstop(0.06);
        });
        this.later(0.7, () => { this.timeScale = 1; this.letterTarget = 0.35; this.cam.cinematic((h.x + boss.x) / 2, 152, 1.15, 0.5); });
        if (m.result === 'parry') boss.vx = 160;
      }
      SS.Audio.sfx('crit', { gap: 0 });
    }
    qteFail(boss, m) {
      const h = this.hero;
      this.game.hud.bigText('FAILED', '#ff5060');
      boss.setAnim('attack', 0.5); boss.style = 'slam';
      this.fx.sprite('fx/b_43', h.x, h.y - 16, { scale: 2.2, life: 0.5, grow: 0.4 });
      this.damageHero(boss.atk * m.power * 3.2, { knock: 160, from: boss, crushing: true, unavoidable: true });
      if (m.status === 'burn') { h.burning = 4; h.burnDps = boss.atk * 0.6; }
      if (m.status === 'freeze') { h.frozen = 1.2; }
      this.cam.shake(0.8); this.flashScreen('#ff0020', 0.4);
    }
    bossPhase(boss, p) {
      this.game.hud.bigText(p.line || 'ENRAGED!', '#ff4060', 2.2);
      this.cam.cinematic(boss.x, 146, 1.6, 0.35);
      this.later(1.3, () => this.cam.cinematic((this.hero.x + boss.x) / 2, 152, 1.15, 0.5));
      this.cam.shake(0.8); this.flashScreen('#ff3040', 0.4);
      this.fx.ring(boss.x, boss.y, '#ff4060', 10, 140, 0.8, { size: 6, layer: 0 });
      this.fx.burst(boss.x, boss.y - 30, { n: 40, color: ['#ff4060', '#fff', boss.D.colors[0]], speed: 200, life: 1 });
      SS.Audio.sfx('roar', { gap: 0 });
    }

    // ------------------------------------------------ combat resolution
    heroBasicHit(h, t) {
      if (t && t.dead) { // target died mid-swing: hit the next enemy if it is in reach, otherwise whiff
        const n = this.pickHeroTarget(h);
        t = n && Math.hypot(n.x - h.x, (n.y - h.y) * 1.6) <= h.range + n.rad + 10 ? n : null;
      }
      const H = h.def0;
      const atk = h.effAtk();
      if (!t && !h.ranged) { // manual swing with no target: anything in the arc in front still gets hit
        const hits = this.enemiesIn(h.x, h.y, h.range + 14, h.facing, h.cleaveAttacks ? 3.2 : 1.6);
        if (hits.length) t = hits[0];
        else {
          this.fx.slash(h.x + h.facing * 12, h.y - 14, h.facing, H.trail, { r: 14, size: 4, life: 0.2, rot: U.rand(-0.4, 0.4) });
          SS.Audio.sfx('dodge', { gap: 60 });
          return;
        }
      }
      if (h.ranged) {
        const shots = Math.max(1, h.multishot || 1);
        const base = t ? Math.atan2((t.y - 10) - h.y, t.x - h.x) : (h.facing > 0 ? 0 : Math.PI);
        for (let i = 0; i < shots; i++) {
          const a = base + (shots > 1 ? (i / (shots - 1) - 0.5) * 0.35 : 0);
          this.spawnProjectile({ team: 'hero', owner: h, x: h.x + h.facing * 8, y: h.y, z: 15, angle: a, speed: H.proj === 'bullet' ? 420 : H.proj === 'arrow' || H.proj === 'bolt' ? 360 : 260,
            dmg: atk, kind: H.proj, sprite: H.proj && H.proj.startsWith('fx') ? H.proj : null, size: 0.8, range: 320, basic: true, color: H.trail, element: H.element });
        }
        SS.Audio.sfx(H.proj === 'bullet' ? 'gun' : H.proj === 'arrow' || H.proj === 'bolt' ? 'arrow' : 'magic', { gap: 50 });
        this.fx.glow(h.x + h.facing * 10, h.y - 14, U.rgba(H.trail, 0.8), 8, 0.12);
        return;
      }
      // melee: primary target full, nearby enemies in the swing arc take splash
      const reach = h.range + 14;
      const targets = this.enemiesIn(h.x, h.y, reach + t.rad, h.facing, h.cleaveAttacks ? 3.2 : 1.6);
      if (!targets.includes(t)) targets.unshift(t);
      const trail = this.weapon && this.weapon.rarity >= 2 ? U.mixHex(H.trail, this.weaponColor, 0.6) : H.trail;
      this.fx.slash(h.x + h.facing * 12, h.y - 14, h.facing, trail, { r: 14 + (h.cleaveAttacks ? 8 : 0), size: 4, life: 0.2, rot: U.rand(-0.4, 0.4) });
      targets.forEach((e, i) => this.dealHit(h, e, atk * (i === 0 || e === t ? 1 : h.cleaveAttacks ? 0.8 : 0.5), { source: h, basic: true, knock: 18, color: null }));
      SS.Audio.sfx(H.style === 'heavy' ? 'heavy' : H.style === 'fist' ? 'hit' : 'slash', { gap: 40 });
    }
    // attacker deals raw damage to target with crit/bonus resolution. Returns dealt amount.
    dealHit(att, target, raw, o = {}) {
      if (!target || target.dead) return 0;
      const isHeroSide = att.team === 'hero';
      const hero = this.hero;
      let dmg = raw * U.rand(0.93, 1.07);
      const critCh = att === hero ? hero.effCrit() : att.crit || 0.05;
      const crit = o.forceCrit || Math.random() < critCh;
      if (crit) dmg *= att === hero ? hero.effCritDmg() : att.critDmg || 1.5;
      let weak = false;
      if (isHeroSide) {
        const st = hero.stats;
        if (target.isBoss) {
          dmg *= 1 + st.bossDmg;
          const el = o.element || hero.def0.element;
          if (target.D.weakness && target.D.weakness === el) { dmg *= 1.25 + st.weakDmg; weak = true; }
          if (target.vulnerable > 0 || target.breakT > 0) dmg *= 1.5;
        }
        if (target.hp / target.maxHp < 0.3) dmg *= 1 + st.execute;
        if (att.minion && att.empower) dmg *= 1 + att.empower;
      }
      const dealt = this.damage(target, dmg, Object.assign({ crit, weak }, o));
      if (isHeroSide && att === hero && dealt > 0) {
        const ls = hero.stats.lifesteal + hero.buffVal('lifesteal');
        if (ls > 0) this.heal(hero, Math.min(dealt * ls, hero.maxHp * 0.05), true);
        if (o.basic) this.weaponProcs(hero, target, dealt);
        if (o.heal) this.heal(hero, dealt * o.heal, true);
      }
      return dealt;
    }
    weaponProcs(hero, target, dealt) {
      const st = hero.stats; const el = 1 + st.elemDmg;
      if (st.burn && Math.random() < st.burn) { target.burning = 3; target.burnDps = hero.effAtk() * 0.35 * el; this.fx.burst(target.x, target.y - 12, { n: 6, color: ['#f80', '#fc4'], speed: 50, grav: -60 }); }
      if (st.frost && Math.random() < st.frost) { target.slowT = 2; target.slowAmt = 0.45; this.fx.burst(target.x, target.y - 12, { n: 6, color: ['#9ef', '#fff'], speed: 50 }); }
      if (st.shock && Math.random() < st.shock) {
        const o = this.enemies().filter((e) => !e.dead && e !== target && U.dist(e.x, e.y, target.x, target.y) < 70)[0];
        if (o) { this.fx.bolt(target.x, target.y - 12, o.x, o.y - 12, '#bff', 1.5); this.damage(o, hero.effAtk() * 0.8 * el, { color: '#bff', quiet: true }); }
      }
      if (st.echo && Math.random() < st.echo && !target.dead) this.later(0.08, () => this.damage(target, dealt * 0.7, { color: '#e0e0ff', quiet: true, text: 'ECHO' }));
    }
    damage(target, amount, o = {}) {
      if (target.dead || amount <= 0) return 0;
      if (target.team === 'hero') return this.damageAlly(target, amount, o);
      amount = Math.max(1, Math.round(amount));
      target.hp -= amount;
      target.flash = 1; target.hpShowT = 3;
      const hy = target.y - target.height * 0.55;
      if (!o.noKnock && o.knock && !target.isBoss && !target.elite) {
        const dir = Math.sign(target.x - (o.fromX ?? this.hero.x)) || 1; target.vx += dir * o.knock;
      } else if (!o.noKnock && o.knock && target.elite) { const dir = Math.sign(target.x - (o.fromX ?? this.hero.x)) || 1; target.vx += dir * o.knock * 0.3; }
      if (o.cc) this.applyCc(target, o.cc);
      if (o.poison) { target.poisoned = 4; target.poisonDps = amount * o.poison; }
      if (!target.isBoss && target.anim !== 'attack' && target.anim !== 'charge' && !target.cc && !o.dot && !target.elite) target.setAnim('hurt', 0.22);
      if (this.game.settings.dmgNumbers) {
        const txt = (o.text ? o.text + ' ' : '') + U.fmt(amount) + (o.crit ? '!' : '');
        const col = o.dot ? o.color : o.crit ? '#ffe040' : o.counter ? '#ff9adf' : o.color || '#ffffff';
        this.fx.text(target.x, hy - 8, txt, col, { size: o.crit ? 11 : o.dot ? 6 : 8, big: o.crit, life: o.crit ? 1 : 0.8 });
        if (o.weak && Math.random() < 0.3) this.fx.text(target.x + 12, hy - 22, 'WEAK!', '#80ffb0', { size: 6 });
      }
      if (!o.dot) {
        this.fx.burst(target.x, hy, { n: o.crit ? 10 : 5, color: o.crit ? ['#fff', '#ffe060', '#ff9040'] : ['#fff', target.isBoss ? target.D.colors[0] : target.M.colors[0]], speed: o.crit ? 140 : 90, life: 0.3, type: 'spark', size: 1.5 });
        if (!o.quiet) this.fx.sprite(o.crit ? 'fx/a_10' : 'fx/a_06', target.x + U.rand(-4, 4), hy + U.rand(-4, 4), { scale: o.crit ? 0.8 : 0.45, life: 0.16, rot: U.rand(0, 3) });
        if (!o.quiet) SS.Audio.sfx(o.crit ? 'crit' : 'hit', { gap: 45 });
        if (o.crit) { this.cam.shake(0.08); this.addLight(target.x, hy, 40, '#ffd060', 0.9, 0.12); }
      }
      if (target.hp <= 0) this.kill(target);
      return amount;
    }
    damageAlly(target, amount, o) {
      const h = this.hero;
      if (target.invulnT > 0 && !o.unavoidable) { this.fx.text(target.x, target.y - 40, 'IMMUNE', '#9ff', { size: 6 }); return 0; }
      if (target === h) {
        const mit = h.def / (h.def + 40 * this.stage.scale);
        amount *= (1 - Math.min(0.75, mit)) * (1 - Math.min(0.8, h.buffVal('dmgReduce')));
        if (h.shield > 0) { const ab = Math.min(h.shield, amount); h.shield -= ab; amount -= ab; this.fx.text(h.x, h.y - 44, 'BLOCK', '#ffe9a0', { size: 6 }); if (amount <= 0) return 0; }
        this.tally.damageTaken += amount;
      }
      amount = Math.max(1, Math.round(amount));
      target.hp -= amount; target.flash = 1;
      if (o.knock && !target.dashing) target.vx += (Math.sign(target.x - (o.fromX ?? (o.from ? o.from.x : target.x + 1))) || -1) * o.knock * 0.6;
      if (target === h) {
        if (this.game.settings.dmgNumbers) this.fx.text(h.x, h.y - 40, '-' + U.fmt(amount), '#ff4a4a', { size: o.crushing ? 11 : 8 });
        this.flashScreen('#ff0000', o.crushing ? 0.3 : 0.12);
        this.cam.shake(o.crushing ? 0.5 : 0.18);
        if (!h.busy && !h.dashing && h.anim !== 'attack') h.setAnim('hurt', 0.25);
        SS.Audio.sfx('hurt', { gap: 80 });
        this.game.hud.hurt();
        if (h.hp <= 0 && h.stats.lastStand && !h.lastStandUsed) {
          h.lastStandUsed = true; h.hp = 1; h.invulnT = 2; this.game.hud.bigText('LAST STAND!', '#ffe680'); this.flashScreen('#fff', 0.5);
          return amount;
        }
      }
      if (target.hp <= 0) this.kill(target);
      return amount;
    }
    damageHero(amount, o = {}) { return this.damage(this.hero, amount, o); }
    heal(a, amt, quiet) {
      if (a.dead || amt <= 0) return;
      const before = a.hp; a.hp = Math.min(a.maxHp, a.hp + amt);
      const got = a.hp - before;
      if (!quiet && got > 0) { this.fx.text(a.x, a.y - 44, '+' + U.fmt(got), '#60ff80', { size: 8 }); this.fx.burst(a.x, a.y - 14, { n: 10, color: ['#8f8', '#fff'], speed: 50, grav: -60, life: 0.6 }); SS.Audio.sfx('heal', { gap: 200 }); }
    }
    applyCc(e, cc) {
      if (e.dead) return;
      const res = e.isBoss ? 0.35 : e.elite ? 0.6 : 1;
      if (cc.stun) { e.stunT = Math.max(e.stunT, cc.stun * res); this.fx.text(e.x, e.y - e.height - 4, 'STUN', '#ffe060', { size: 6, vy: -10 }); }
      if (cc.freeze) { e.frozen = Math.max(e.frozen, cc.freeze * res); this.fx.burst(e.x, e.y - 10, { n: 8, color: ['#bff', '#fff'], speed: 50 }); }
      if (cc.root) e.rootT = Math.max(e.rootT, cc.root * res);
      if (cc.slow) { e.slowT = cc.dur || 2; e.slowAmt = cc.slow; }
    }
    kill(a, silent) {
      if (a.dead) return;
      a.dead = true; a.deathT = 0; a.hp = 0;
      a.setAnim('die', a.isBoss ? 2.4 : 0.8);
      if (a.team === 'enemy') {
        if (a.isBoss) return this.bossDefeated(a);
        this.tally.kills++;
        const colors = a.M.colors;
        this.fx.burst(a.x, a.y - a.height * 0.4, { n: a.elite ? 30 : 14, color: colors.concat(['#fff']), speed: 120, life: 0.7, type: 'shard', gz: 260, size: 3 });
        this.fx.sprite('fx/a_11', a.x, a.y - a.height * 0.4, { scale: a.elite ? 1.2 : 0.6, life: 0.3, grow: 0.4 });
        SS.Audio.sfx('death', { gap: 60 });
        const sc = Math.pow(this.stage.scale, 0.75);
        const gold = Math.round(a.goldValue * 3 * sc * (1 + this.hero.stats.goldFind) * U.rand(0.8, 1.2));
        this.loot.gold += gold;
        this.coinBurst(a.x, a.y - 10, a.elite ? 8 : 2);
        const exp = a.expValue * 5 * Math.pow(this.stage.scale, 0.8);
        this.giveExp(exp);
        if (a.elite) {
          this.loot.ore += 1 + Math.floor(Math.random() * 2);
          if (Math.random() < 0.22) this.dropItem(a.x, a.y, 0);
          this.cam.shake(0.3); this.hitstop(0.08);
        }
        if (this.hero.stats.killHaste) { this.hero.killStacks = Math.min(3, this.hero.killStacks + 1); this.hero.killStackT = 3; }
        SS.Profile.data.stats.kills++;
      } else if (a === this.hero) {
        this.heroDefeated();
      } else if (!silent) {
        this.fx.burst(a.x, a.y - 10, { n: 10, color: ['#c8b0ff', '#fff'], speed: 60, life: 0.5 });
      }
    }
    giveExp(exp) {
      const ups = SS.Profile.addExp(this.heroId, exp);
      this.expGained = (this.expGained || 0) + exp;
      for (const u of ups) this.onLevelUp(u);
    }
    onLevelUp(u) {
      const h = this.hero;
      const ns = SS.Profile.stats(this.heroId);
      const ratio = h.hp / h.maxHp;
      h.stats = Object.assign(h.stats, ns, { potions: h.stats.potions });
      h.maxHp = ns.hp; h.hp = Math.min(h.maxHp, h.maxHp * ratio + h.maxHp * 0.25); h.atk = ns.atk; h.def = ns.def; h.aspd = ns.aspd; h.crit = ns.crit; h.critDmg = ns.critDmg;
      this.levelUps.push(u);
      this.game.hud.bigText(`LEVEL ${u.level}!`, '#80ffb0', 1.4);
      this.fx.sprite('fx/pillar_blue', h.x, h.y, { ay: 1, scale: 1.4, life: 0.9 });
      this.fx.burst(h.x, h.y - 20, { n: 30, color: ['#8f8', '#ff8', '#fff'], speed: 120, grav: -80, life: 0.9 });
      SS.Audio.sfx('levelup');
    }
    coinBurst(x, y, n) {
      for (let i = 0; i < n; i++) this.fx.add({ type: 'sprite', key: 'item/gold', x, y, vx: U.rand(-60, 60), vy: U.rand(-20, 10), gz: 400, vz: U.rand(100, 180), bounce: 0.4, life: 0.9, scale: 0.4, add: false, layer: 1, drag: 1.5, noFade: false, fadePow: 6 });
      SS.Audio.sfx('coin', { gap: 90 });
    }
    dropItem(x, y, floor) {
      const L = this.stage.L; const H = SS.HERO_BY_ID[this.heroId];
      const r = SS.Items.rollRarity(this.stage.wi * 0.08, floor);
      const roll = Math.random();
      const cls = Math.random() < 0.7 ? U.pick(H.weapons) : U.pick(Object.keys(SS.WEAPON_CLASSES));
      const it = roll < 0.6 ? SS.Items.weapon(cls, r, L, this.stage.wi) : roll < 0.82 ? SS.Items.armor(r, L, this.stage.wi) : SS.Items.charm(r, L, this.stage.wi);
      this.loot.items.push(it);
      const col = SS.RARITIES[r].color;
      this.fx.add({ type: 'sprite', key: it.icon, x, y: y - 8, gz: 300, vz: 160, vx: U.rand(-30, 30), life: 1.6, scale: 0.9, add: false, fadePow: 8, bounce: 0.3 });
      this.fx.add({ type: 'beam', x, y: y - 70, x2: x, y2: y, color: col, size: 6, life: 1.2, add: true });
      this.game.hud.toast(`${SS.RARITIES[r].name} ${it.name}!`, 'r' + r);
      SS.Audio.sfx('pickup');
      return it;
    }

    // ------------------------------------------------ enemy actions
    enemyHit(e, tgt, mult, o = {}) {
      if (tgt.dead) return;
      this.fx.slash(tgt.x, tgt.y - 14, -e.facing, e.elite ? '#ff6080' : '#ffd0d0', { r: 10, size: 3, life: 0.15 });
      this.damage(tgt, e.atk * mult, Object.assign({ from: e, knock: 30 }, o));
    }
    enemyShoot(e, tgt) {
      const sy = e.height * 0.55;
      const ang = Math.atan2((tgt.y - 14) - (e.y - sy), tgt.x - e.x);
      this.spawnProjectile({ team: 'enemy', owner: e, x: e.x + e.facing * 6, y: e.y, z: sy, angle: ang, speed: 170, dmg: e.atk, sprite: e.M.proj || 'fx/b_45', size: 0.7, range: 260, color: e.M.colors[0] });
    }
    areaHit(e, x, y, r, mult, fx, big) {
      if (e.dead) return;
      this.fx.sprite(fx, x, y - 8, { scale: r / 20, life: 0.4, grow: 0.3 });
      this.fx.burst(x, y, { n: 12, color: e.M.colors, speed: 120, life: 0.4 });
      for (const t of this.heroSide()) if (Math.hypot(t.x - x, (t.y - y) * 1.5) < r + t.rad * 0.5 && t.z < 6) this.damage(t, e.atk * mult, { from: e, knock: 60, fromX: x, crushing: big });
      this.cam.shake(big ? 0.35 : 0.15); SS.Audio.sfx(big ? 'heavy' : 'magic', { gap: 60 });
    }
    explodeBomber(e) {
      if (e.dead) return;
      this.fx.sprite('fx/a_11', e.x, e.y - 10, { scale: 1.8, life: 0.4, grow: 0.4 });
      this.fx.burst(e.x, e.y - 10, { n: 24, color: ['#ff8', '#f80', '#f30'], speed: 160, life: 0.5 });
      for (const t of this.heroSide()) if (Math.hypot(t.x - e.x, (t.y - e.y) * 1.5) < 36 && t.z < 6) this.damage(t, e.atk * 2.4, { from: e, knock: 90, fromX: e.x, crushing: true });
      this.cam.shake(0.35); SS.Audio.sfx('explosion');
      this.addLight(e.x, e.y - 10, 80, '#ff9040', 1.3, 0.3);
      e.expValue *= 0.5; this.kill(e);
    }
    enemyHeal(e) {
      for (const o of this.enemyList) if (!o.dead && U.dist(o.x, o.y, e.x, e.y) < 120) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.15); this.fx.burst(o.x, o.y - 12, { n: 6, color: ['#8f8', '#ffe'], speed: 40, grav: -60 }); }
      e.setAnim('cast', 0.6);
    }
    enemySummon(e) {
      e.setAnim('cast', 0.7);
      for (let i = 0; i < 2; i++) this.later(0.3 + i * 0.2, () => !e.dead && this.spawnEnemy(this.world.roster[0], { x: e.x + U.rand(-30, 30), y: U.clamp(e.y + U.rand(-20, 20), SS.GROUND_TOP + 14, SS.GROUND_BOTTOM), waveMult: 0.7 }));
    }

    // ------------------------------------------------ projectiles / zones
    shoot(att, tgt, o) {
      const ang = Math.atan2((tgt.y - 10) - att.y, tgt.x - att.x);
      this.spawnProjectile(Object.assign({ team: att.team, owner: att, x: att.x, y: att.y, z: 12, angle: ang, dmg: att.atk * (1 + (att.empower || 0)), range: 300 }, o));
    }
    spawnProjectile(p) {
      p.vx = Math.cos(p.angle) * p.speed; p.vy = Math.sin(p.angle) * p.speed * (p.ground ? 0 : 0.8);
      p.t = 0; p.dist = 0; p.hit = new Set(); p.tickT = 0;
      if (p.z === undefined) p.z = 12;
      this.projectiles.push(p);
    }
    updateProjectiles(dt) {
      for (const p of this.projectiles) {
        p.t += dt;
        if (p.homing) {
          const t = p.team === 'hero' ? (this.mode === 'boss' && this.boss && !this.boss.dead ? this.boss : this.nearestEnemy(p.x, p.y)) : this.hero;
          if (t && !t.dead) {
            const want = Math.atan2(t.y - p.y, t.x - p.x); const cur = Math.atan2(p.vy, p.vx);
            let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
            const na = cur + U.clamp(d, -p.homing * dt, p.homing * dt);
            p.vx = Math.cos(na) * p.speed; p.vy = Math.sin(na) * p.speed;
          }
        }
        p.x += p.vx * dt; p.y += p.vy * dt; p.dist += p.speed * dt;
        if (!p.ground) p.y = U.clamp(p.y, SS.GROUND_TOP + 4, SS.GROUND_BOTTOM + 6);
        if (p.dist > p.range) { p.dead = true; if (p.explode) this.projExplode(p); continue; }
        // trail
        if (Math.random() < 0.6) this.fx.add({ type: 'dot', x: p.x - p.vx * 0.01, y: p.y - p.z, vx: -p.vx * 0.05, vy: -p.vy * 0.05, color: p.color || '#fff', size: p.ground ? 3 : 1.6 * (p.size || 1), life: 0.25, add: true, shrink: true });
        if (p.ground && Math.random() < 0.5) this.fx.burst(p.x, p.y, { n: 2, color: [p.color, '#fff'], speed: 60, angle: -Math.PI / 2, spread: 1.2, life: 0.4, gz: 200, type: 'shard' });
        if (p.dummy) continue;
        if (p.team === 'hero') {
          if (p.tick) { // orb: periodic area damage while travelling
            p.tickT -= dt;
            if (p.tickT <= 0) { p.tickT = p.tick; for (const e of this.enemiesIn(p.x, p.y, 22 * (p.size || 1))) this.dealHit(p.owner, e, p.dmg * 0.4, { source: p.owner, skill: true, quiet: true, noKnock: true, element: p.element }); }
          }
          for (const e of this.enemies()) {
            if (e.dead || p.hit.has(e)) continue;
            const rr = e.rad + 5 * (p.size || 1);
            if (Math.abs(e.x - p.x) < rr && Math.abs(e.y - p.y) < (e.isBoss ? 40 : 14)) {
              p.hit.add(e);
              this.dealHit(p.owner, e, p.dmg, { source: p.owner, basic: p.basic, skill: p.skill, knock: p.knock || (p.basic ? 8 : 0), fromX: p.x - p.vx, cc: p.cc, poison: p.poison, heal: p.heal, element: p.element, quiet: p.pierce > 2 });
              if (p.explode) this.projExplode(p);
              if (p.pierce > 0) p.pierce--; else { p.dead = true; break; }
            }
          }
        } else {
          for (const t of this.heroSide()) {
            if (p.hit.has(t)) continue;
            const hitY = p.ground ? t.z < 4 : true;
            if (Math.abs(t.x - p.x) < t.rad + 4 && Math.abs(t.y - p.y) < 16 && hitY) {
              p.hit.add(t);
              this.fx.sprite('fx/a_11', t.x, t.y - 14, { scale: 0.6, life: 0.2 });
              this.damage(t, p.dmg, { from: p.owner, knock: p.ground ? 90 : 25, fromX: p.x - p.vx, crushing: p.ground });
              if (!p.ground) { p.dead = true; break; }
            }
          }
        }
      }
      this.projectiles = this.projectiles.filter((p) => !p.dead);
    }
    projExplode(p) {
      if (p.exploded) return; p.exploded = true; p.dead = true;
      this.fx.sprite('fx/a_11', p.x, p.y - p.z * 0.5, { scale: p.explode / 22, life: 0.35, grow: 0.4 });
      this.fx.burst(p.x, p.y - 6, { n: 16, color: ['#ff8', '#f80', '#fff'], speed: 140, life: 0.4 });
      this.addLight(p.x, p.y - 6, p.explode * 2.5, '#ff9040', 1.2, 0.25);
      for (const e of this.enemiesIn(p.x, p.y, p.explode)) if (!p.hit.has(e) || true) this.dealHit(p.owner, e, p.dmg * 0.7, { source: p.owner, skill: true, knock: p.knock || 30, fromX: p.x, quiet: true });
      this.cam.shake(0.15); SS.Audio.sfx('explosion', { gap: 70 });
    }
    updateZones(dt) {
      for (const z of this.zones) {
        z.t += dt; z.tickT -= dt;
        if (z.follow) { z.x = z.follow.x; z.y = z.follow.y; }
        if (z.onUpdate) z.onUpdate(z, dt);
        if (z.tickT <= 0 && z.t < z.dur + 0.01) { z.tickT = z.tickEvery; z.onTick && z.onTick(z); this.fx.ring(z.x, z.y, z.color, z.r * 0.3, z.r, 0.35, { layer: 0, size: 2 }); }
        if (z.t >= z.dur) { z.dead = true; z.onEnd && z.onEnd(z); }
        if (Math.random() < 0.5) {
          const a = U.rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * z.r;
          this.fx.add({ type: 'dot', x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r * 0.45, vy: -20, color: z.color, size: 2, life: 0.5, add: true, layer: 1 });
        }
        this.addLight(z.x, z.y - 6, z.r * 1.6, z.color, 0.7, 0.05);
      }
      this.zones = this.zones.filter((z) => !z.dead);
    }
    updateTelegraphs(dt) {
      for (const t of this.telegraphs) {
        t.t += dt;
        if (t.follow) { t.x = t.follow.x; t.y = t.follow.y; }
        if (t.owner && t.owner.dead && t.owner.team === 'enemy' && !t.owner.isBoss) { t.done = true; continue; }
        if (t.t >= t.dur) { t.done = true; if (t.onDone) t.onDone(); }
      }
      this.telegraphs = this.telegraphs.filter((t) => !t.done);
    }

    // ------------------------------------------------ player actions
    useSkill(i) { return this.skills.cast(this.hero, i); }
    evade() {
      const h = this.hero;
      if (h.dead || h.evadeCd > 0 || h.cc || this.qteActive || this.paused || this.mode === 'intro' || this.mode === 'bossIntro') return false;
      h.evadeCd = h.evadeMax;
      // perfect evade: a hit was about to land
      const danger = this.telegraphs.some((t) => t.dur - t.t < 0.4 && this.telegraphNearHero(t)) ||
        this.enemies().some((e) => !e.dead && (e.pendingHit || (e.isBoss && e.state === 'windup' && e.stateT < 0.45)) && U.dist(e.x, e.y, h.x, h.y) < 90) ||
        this.projectiles.some((p) => p.team === 'enemy' && U.dist(p.x, p.y, h.x, h.y) < 50);
      let dir = -h.facing;
      const jx = this.ctl ? this.ctl.mx : 0;
      if (Math.abs(jx) > 0.2) dir = Math.sign(jx); // dodge the way the stick / keys point
      else if (this.mode !== 'boss') {
        const n = this.nearestEnemy(h.x, h.y);
        if (n) dir = Math.sign(h.x - n.x) || -1;
      }
      if (this.mode !== 'boss' && (h.x + dir * 60 < this.arenaMin + 10 || h.x + dir * 60 > this.arenaMax - 10)) dir = -dir;
      const dist = this.mode === 'boss' ? 46 : 64;
      h.dashing = { sx: h.x, ex: U.clamp(h.x + dir * dist, this.arenaMin + 10, this.arenaMax - 10), sy: h.y, ey: h.y, t: 0, dur: 0.24, hit: new Set(), sk: { color: '#9fe6ff', width: 0, power: 0 }, repeats: 0, dir, evade: true };
      h.invulnT = 0.5; h.vz = this.mode === 'boss' ? 190 : 90; h.setAnim('dodge', 0.3);
      SS.Audio.sfx('dodge');
      if (danger) {
        this.tally.perfectEvades++;
        h.addBuff('perfect', { crit: 0.5, aspd: 0.3 }, 3, { aura: '#9ff' });
        h.invulnT = 0.9; this.slowmo(0.35, 0.7);
        this.game.hud.bigText('PERFECT EVADE', '#9fffff', 1.1);
        this.fx.ring(h.x, h.y, '#9ff', 4, 50, 0.5, { layer: 0 });
      }
      return true;
    }
    telegraphNearHero(t) {
      const h = this.hero;
      if (t.shape === 'circle') return Math.hypot(h.x - t.x, (h.y - t.y) * 1.5) < t.r + 10;
      const dx = h.x - t.x, dy = h.y - t.y; const ca = Math.cos(t.angle), sa = Math.sin(t.angle);
      const along = dx * ca + dy * sa, perp = Math.abs(-dx * sa + dy * ca);
      return along > -10 && along < t.len + 10 && perp < t.width + 8;
    }
    usePotion() {
      const h = this.hero;
      if (h.dead || h.potions <= 0 || h.hp >= h.maxHp || this.qteActive || this.paused) return false;
      h.potions--; this.heal(h, h.maxHp * h.stats.potionHeal);
      this.fx.sprite('item/potion_red', h.x, h.y - 40, { life: 0.6, scale: 1, add: false, vy: -20 });
      return true;
    }
    onSkillCast(hero, sk, i) {
      this.game.hud.skillFlash(i);
      this.addLight(hero.x, hero.y - 14, 70, sk.color, 1, 0.3);
      if (this.mode === 'wave' || this.mode === 'boss') this.cam.kick(0.03);
    }
    slowmo(scale, dur) { this.timeScale = scale; this.slowT = dur; }

    // ------------------------------------------------ end states
    bossDefeated(b) {
      this.mode = 'victory'; this.letterTarget = 1;
      SS.Profile.data.stats.bossKills++;
      this.slowmo(0.25, 2.0);
      this.cam.cinematic(b.x, 146, 1.6, 0.5);
      this.game.hud.bigText('VICTORY', '#ffe680', 2.5);
      this.game.qte.stop();
      SS.Audio.stopMusic();
      for (let i = 0; i < 8; i++) this.later(i * 0.12, () => {
        const x = b.x + U.rand(-30, 30), y = b.y - U.rand(10, b.height);
        this.fx.sprite(U.pick(['fx/a_11', 'fx/b_21', 'fx/b_42']), x, y, { scale: U.rand(1, 2), life: 0.5, grow: 0.5 });
        this.fx.burst(x, y, { n: 20, color: b.D.colors.concat(['#fff', '#ffe680']), speed: 200, life: 0.8, type: 'shard', gz: 200, size: 3 });
        this.cam.shake(0.4); SS.Audio.sfx('explosion', { gap: 0 });
        this.addLight(x, y, 100, '#ffd080', 1.5, 0.3);
      });
      this.later(1.0, () => { this.flashScreen('#ffffff', 0.9); SS.Audio.sfx('victory'); });
      for (const e of this.enemyList) if (!e.dead) this.kill(e);
      // drops rain out of the boss
      const R = SS.Stages.rewards(this.stage);
      this.later(1.1, () => { for (let i = 0; i < R.drops; i++) this.dropItem(b.x + (i - 1) * 20, b.y, R.rarityFloor); this.coinBurst(b.x, b.y - 20, 14); });
      this.later(2.8, () => this.finish(true));
    }
    heroDefeated() {
      if (this.mode === 'defeat' || this.mode === 'victory') return;
      this.mode = 'defeat'; this.slowmo(0.3, 1.5); this.letterTarget = 1;
      this.cam.cinematic(this.hero.x, 150, 1.5, 0.8);
      this.game.hud.bigText('DEFEATED', '#ff5060', 2.5);
      this.game.qte.stop(); this.qteActive = false;
      SS.Audio.stopMusic(); SS.Audio.sfx('defeat');
      this.later(2.4, () => this.finish(false));
    }
    finish(win) {
      if (this.ended) return; this.ended = true;
      const P = SS.Profile; const d = P.data;
      const R = SS.Stages.rewards(this.stage);
      const result = { win, stage: this.stage, heroId: this.heroId, tally: this.tally, time: this.time, levelUps: this.levelUps, exp: Math.round(this.expGained || 0) };
      if (win) {
        const gold = this.loot.gold + R.gold, ore = this.loot.ore + R.ore, shards = R.shards;
        d.gold += gold; d.ore += ore; d.shards += shards;
        const ups = P.addExp(this.heroId, R.exp); ups.forEach((u) => this.levelUps.push(u));
        result.exp += R.exp;
        this.loot.items.forEach((it) => P.addItem(it));
        const hpPct = this.hero.hp / this.hero.maxHp;
        const stars = 1 + (hpPct >= 0.5 ? 1 : 0) + (this.tally.qteFail === 0 ? 1 : 0);
        result.first = P.recordClear(this.stage.wi, this.stage.li, stars, this.time);
        Object.assign(result, { gold, ore, shards, items: this.loot.items, stars, hpPct });
      } else {
        const gold = Math.round(this.loot.gold * 0.5), ore = Math.floor(this.loot.ore * 0.5);
        d.gold += gold; d.ore += ore;
        Object.assign(result, { gold, ore, shards: 0, items: [], stars: 0 });
      }
      d.stats.qteOk += this.tally.qteOk; d.stats.qteTotal += this.tally.qteTotal;
      P.save();
      this.game.endBattle(result);
    }

    // ------------------------------------------------ main update
    update(rdt) {
      if (this.paused) return;
      this.realTime += rdt;
      this.game.qte.update(rdt);
      if (this.slowT > 0) { this.slowT -= rdt; if (this.slowT <= 0 && !this.qteActive) this.timeScale = 1; }
      if (this.hitstopT > 0) { this.hitstopT -= rdt; this.cam.update(rdt); return; }
      const dt = Math.min(0.05, rdt) * this.timeScale;
      this.time += dt; this.modeT += dt;
      if (this.ctl.attackTap > 0) this.ctl.attackTap -= dt;
      if (this.chests.length) this.updateChests(dt);
      if (this.mode === 'boss') this.bossTime += dt;
      for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); t.fn(); } }

      const h = this.hero;
      h.update(dt, this);
      // regen buffs
      for (const b of h.buffs) if (b.regen) { b.regenT = (b.regenT || 0) - dt; if (b.regenT <= 0) { b.regenT = 1; this.heal(h, h.maxHp * b.regen, true); } }
      if (h.dead && h.deathT !== undefined) h.deathT += dt;
      for (const e of this.enemyList) e.update(dt, this);
      if (this.boss) this.boss.update(dt, this);
      for (const a of this.allies) a.update(dt, this);
      this.separate(dt);
      this.updateProjectiles(dt);
      this.updateZones(dt);
      this.updateTelegraphs(dt);
      this.fx.update(dt);
      this.bg.update(rdt, this.cam);
      for (const L of this.lights) L.t -= dt;
      this.lights = this.lights.filter((L) => L.t > 0);
      // cleanup dead
      for (const e of this.enemyList) if (e.dead) e.deathT += dt;
      this.enemyList = this.enemyList.filter((e) => !(e.dead && e.deathT > 1));
      this.allies = this.allies.filter((a) => !(a.dead && a.animT > 0.9));
      // ambient aura particles for buffs / rarity weapon
      const aura = h.buffs.find((b) => b.aura);
      if ((aura || h.weaponAura) && Math.random() < 0.5 && !h.dead) {
        const c = aura ? aura.aura : h.weaponAura;
        this.fx.add({ type: 'dot', x: h.x + U.rand(-8, 8), y: h.y - U.rand(0, 30), vy: -30, color: c, size: 2, life: 0.6, add: true });
      }
      if (h.stealthT > 0) h.alpha = 0.35; else h.alpha = 1;

      // mode logic
      if (this.mode === 'wave' && this.modeT > 1.2 && !this.enemyList.some((e) => !e.dead) && !this.timers.some((t) => t.wave)) {
        const pendingSpawns = this.modeT < 0.2 + this.stage.waves[this.waveIdx].spawns.length * 0.18 + 0.2;
        if (!pendingSpawns) this.waveCleared();
      }
      if (this.mode === 'advance' && this.modeT > 1.6) this.startWave(this.waveIdx + 1);
      this.letter = U.damp(this.letter, this.letterTarget, 5, rdt);
      if (this.mode === 'boss' && this.boss && !this.boss.dead && !this.qteActive) this.letterTarget = 0.35;
      this.updateCamera(rdt);
      this.flashA = Math.max(0, this.flashA - rdt * 2.2);
      this.game.hud.update(this);
    }
    separate(dt) {
      const list = this.enemyList.filter((e) => !e.dead).concat(this.allies.filter((a) => !a.dead));
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j]; const dx = b.x - a.x, dy = (b.y - a.y) * 1.4; const d = Math.hypot(dx, dy) || 0.01;
        const min = (a.rad + b.rad) * 0.7;
        if (d < min) { const push = (min - d) * 0.5 * Math.min(1, dt * 12); a.x -= (dx / d) * push; b.x += (dx / d) * push; a.y -= (dy / d) * push * 0.5; b.y += (dy / d) * push * 0.5; }
      }
      // hero vs enemies: no overlap
      const h = this.hero;
      if (!h.dashing) for (const e of list) {
        if (e.team !== 'enemy') continue;
        const dx = h.x - e.x, dy = (h.y - e.y) * 1.4; const d = Math.hypot(dx, dy) || 0.01; const min = (h.rad + e.rad) * 0.6;
        if (d < min) { h.x += (dx / d) * (min - d) * 0.5; e.x -= (dx / d) * (min - d) * 0.5; }
      }
      if (this.boss && !this.boss.dead && !h.dashing) { const b = this.boss; const min = b.rad + h.rad * 0.5; if (h.x > b.x - min) h.x = b.x - min; }
    }
    updateCamera(dt) {
      const c = this.cam; const h = this.hero;
      if (c.tween) { c.update(dt); return; }
      if (this.mode === 'boss' && this.boss) {
        const b = this.boss; const dist = Math.abs(b.x - h.x);
        const z = U.clamp(330 / (dist + 150), 1.0, 1.45);
        c.setTarget((h.x + b.x) / 2 + 6, 150 - (z - 1) * 10, z);
        c.followRate = 3;
      } else if (this.mode === 'advance' || this.mode === 'cleared') {
        c.setTarget(h.x + 70, 148, 1.0); c.followRate = 3;
      } else {
        const live = this.enemyList.filter((e) => !e.dead);
        let cx = h.x, minX = h.x, maxX = h.x;
        for (const e of live) { if (Math.abs(e.x - h.x) < 260) { minX = Math.min(minX, e.x); maxX = Math.max(maxX, e.x); } }
        cx = (minX + maxX) / 2 * 0.6 + h.x * 0.4;
        const spread = maxX - minX;
        const z = U.clamp(1.28 - spread / 600, 1.0, 1.22);
        c.setTarget(cx, 150 - (z - 1) * 14, z); c.followRate = 2.6;
      }
      c.update(dt);
    }

    // ------------------------------------------------ render
    render(R) {
      const ctx = R.ctx; const cam = this.cam; const th = this.world.theme; const t = this.realTime;
      R.begin();
      this.bg.drawFar(ctx, cam);
      ctx.save(); cam.apply(ctx);
      this.bg.drawGround(ctx, cam);
      // telegraphs (ground decals)
      for (const tg of this.telegraphs) this.drawTelegraph(ctx, tg, t);
      for (const z of this.zones) {
        ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 8); ctx.fillStyle = z.color;
        ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
        if (z.fx) { ctx.globalAlpha = 0.7; ctx.globalCompositeOperation = 'lighter'; const img = SS.Assets.get(z.fx); ctx.save(); ctx.translate(z.x, z.y); ctx.scale(z.r / img.width * 2, z.r / img.width); if (z.vortex) ctx.rotate(t * 4); ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore(); ctx.globalCompositeOperation = 'source-over'; }
        ctx.globalAlpha = 1;
      }
      this.fx.draw(ctx, 0, cam);
      this.drawChests(ctx, t);
      // actors sorted by depth
      const actors = [this.hero, ...this.allies, ...this.enemyList];
      if (this.boss) actors.push(this.boss);
      actors.sort((a, b) => a.y - b.y);
      for (const a of actors) SS.Sprite.shadow(ctx, a);
      for (const a of actors) {
        if (a === this.hero && (a.weaponAura || a.buffs.some((b) => b.aura)) && !a.dead) {
          const c = (a.buffs.find((b) => b.aura) || {}).aura || a.weaponAura;
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6);
          ctx.drawImage(SS.glowTex(U.rgba(c, 0.8)), a.x - 22, a.y - a.height - 4, 44, a.height + 10);
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        }
        SS.Sprite.draw(ctx, a, t);
        if (a.shield > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(a.x, a.y - a.height / 2, a.rad + 6, a.height / 2 + 4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
        if (a.stunT > 0 && !a.dead) this.drawStars(ctx, a, t);
        if (a.team === 'enemy' && !a.isBoss && !a.dead && (a.elite || a.hpShowT > 0)) this.drawHpBar(ctx, a);
        if (a.minion && !a.dead) this.drawHpBar(ctx, a, '#9fe080');
      }
      this.drawProjectiles(ctx, t);
      this.fx.draw(ctx, 1, cam);
      this.bg.drawFore(ctx, cam);
      this.fx.draw(ctx, 2, cam);
      ctx.restore();
      // lighting
      if (th.ambient) {
        this.bg.addLights(R, cam);
        R.addLight(this.hero.x, this.hero.y - 16, 90, 'rgba(255,235,200,0.9)', 0.9);
        if (this.boss && !this.boss.dead) R.addLight(this.boss.x, this.boss.y - this.boss.height * 0.5, 110, U.rgba(this.boss.D.colors[0], 0.8), 0.6);
        for (const p of this.projectiles) R.addLight(p.x, p.y - p.z, 30 * (p.size || 1), U.rgba(p.color && p.color.length === 7 ? p.color : '#ffffff', 0.9), 0.8);
      }
      for (const L of this.lights) R.addLight(L.x, L.y, L.r, L.color, L.i * (L.t / L.dur));
      R.compositeLights(cam, th.ambient);
      R.bloom(cam, th.ambient ? 0.5 : 0.3);
      this.bg.drawWeather(ctx);
      if (th.grade) R.grade(th.grade.color, th.grade.alpha);
      if (this.mode === 'defeat') R.grade('#300010', U.clamp(this.modeT * 0.5, 0, 0.5), 'multiply');
      if (this.qteActive) R.grade('#200818', 0.35, 'multiply');
      R.vignetteFx(this.hero.hp / this.hero.maxHp < 0.3 && !this.hero.dead ? 0.75 : 0.5, this.hero.hp / this.hero.maxHp < 0.3 ? '90,0,10' : '0,0,0');
      R.flash(this.flashC, this.flashA);
      R.letterbox(this.letter);
    }
    drawTelegraph(ctx, tg, t) {
      const k = tg.t / tg.dur;
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.25 * Math.abs(Math.sin(t * 14));
      ctx.fillStyle = '#ff2040'; ctx.strokeStyle = '#ff6070'; ctx.lineWidth = 1;
      if (tg.shape === 'circle') {
        ctx.beginPath(); ctx.ellipse(tg.x, tg.y, tg.r, tg.r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(tg.x, tg.y, tg.r * k, tg.r * 0.45 * k, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.translate(tg.x, tg.y); ctx.rotate(tg.angle);
        ctx.strokeRect(0, -tg.width / 2, tg.len, tg.width);
        ctx.fillRect(0, -tg.width / 2, tg.len * k, tg.width);
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    drawHpBar(ctx, a, col) {
      const w = a.elite ? 30 : 18; const x = Math.round(a.x - w / 2), y = Math.round(a.y - a.height - 6 - (a.floaty ? 4 : 0));
      ctx.fillStyle = '#100818'; ctx.fillRect(x - 1, y - 1, w + 2, 4);
      ctx.fillStyle = col || (a.elite ? '#ff3a5a' : '#ff6a4a'); ctx.fillRect(x, y, Math.max(0, w * a.hp / a.maxHp), 2);
      if (a.elite) { ctx.font = `bold 6px ${SS.FONT_PIXEL}`; ctx.textAlign = 'center'; ctx.lineWidth = 2; ctx.strokeStyle = '#100818'; ctx.strokeText(a.name, a.x, y - 3); ctx.fillStyle = '#ffb0c0'; ctx.fillText(a.name, a.x, y - 3); }
    }
    drawStars(ctx, a, t) {
      for (let i = 0; i < 3; i++) { const ang = t * 5 + i * 2.1; ctx.fillStyle = '#ffe060'; ctx.fillRect(Math.round(a.x + Math.cos(ang) * 8), Math.round(a.y - a.height - 2 + Math.sin(ang) * 2), 2, 2); }
    }
    drawProjectiles(ctx, t) {
      for (const p of this.projectiles) {
        const x = p.x, y = p.y - p.z;
        const ang = Math.atan2(p.vy, p.vx);
        if (p.ground) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(SS.glowTex(U.rgba(p.color, 0.8)), x - 18, y - 22, 36, 30);
          ctx.fillStyle = p.color; for (let i = 0; i < 5; i++) ctx.fillRect(Math.round(x - 8 + i * 4), Math.round(y - 4 - Math.abs(Math.sin(t * 20 + i)) * 10), 2, 6);
          ctx.globalCompositeOperation = 'source-over';
          continue;
        }
        if (p.sprite) {
          const img = SS.Assets.get(p.sprite);
          ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang + (p.vx < 0 ? 0 : 0)); const s = (p.size || 1) * 0.8;
          ctx.scale(s, s); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore(); ctx.globalCompositeOperation = 'source-over';
          continue;
        }
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang);
        if (p.kind === 'arrow') { ctx.fillStyle = '#e8d8b0'; ctx.fillRect(-7, 0, 10, 1); ctx.fillStyle = '#fff'; ctx.fillRect(3, -1, 2, 3); ctx.fillStyle = p.color || '#9f9'; ctx.fillRect(-8, -1, 2, 3); }
        else if (p.kind === 'bolt') { ctx.fillStyle = '#c8a070'; ctx.fillRect(-6, 0, 9, 2); ctx.fillStyle = '#fff'; ctx.fillRect(3, -1, 3, 4); }
        else if (p.kind === 'bullet') { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffe080'; ctx.fillRect(-5, 0, 6, 1); ctx.fillStyle = '#fff'; ctx.fillRect(0, -1, 2, 2); }
        else { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SS.glowTex(U.rgba(p.color || '#ffffff', 0.9)), -6, -6, 12, 12); }
        ctx.restore(); ctx.globalCompositeOperation = 'source-over';
      }
    }
  }
  SS.Battle = Battle;
})();
