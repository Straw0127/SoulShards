// SOULSHARD — actors: the hero (auto-moving, auto-attacking), monsters (behaviour-driven AI),
// summoned minions, and bosses (move-set state machine for the cinematic duel).
(function () {
  const SS = window.SS;
  const U = SS.U;
  const LANE_TOP = () => SS.GROUND_TOP + 12;
  const LANE_BOT = () => SS.GROUND_BOTTOM;

  class Actor {
    constructor(o) {
      Object.assign(this, {
        x: 0, y: 210, z: 0, vx: 0, vy: 0, vz: 0, facing: 1, nativeFacing: 1, scale: 1, team: 'enemy',
        hp: 100, maxHp: 100, atk: 10, def: 0, aspd: 1, range: 20, speed: 40, crit: 0.05, critDmg: 1.5,
        anim: 'idle', animT: 0, animDur: 0, flash: 0, alpha: 1, seed: Math.random() * 10,
        attackCd: U.rand(0.2, 0.8), busy: 0, dead: false, deathT: 0, removed: false,
        stunT: 0, frozen: 0, rootT: 0, slowT: 0, slowAmt: 0, burning: 0, burnDps: 0, poisoned: 0, poisonDps: 0, bleedT: 0, bleedDps: 0,
        shield: 0, shieldT: 0, invulnT: 0, stealthT: 0, buffs: [], dotTick: 0,
      }, o);
      const img = SS.Assets.get(this.spriteKey);
      this.rad = Math.max(8, img.width * this.scale * 0.28);
      this.height = img.height * this.scale;
    }
    get alive() { return !this.dead; }
    setAnim(a, dur = 0) { if (this.anim === 'die') return; this.anim = a; this.animT = 0; this.animDur = dur; }
    buffVal(k) { let v = 0; for (const b of this.buffs) if (b.stats[k]) v += b.stats[k]; return v; }
    addBuff(id, stats, dur, extra = {}) {
      this.buffs = this.buffs.filter((b) => b.id !== id);
      this.buffs.push(Object.assign({ id, stats, t: dur, dur }, extra));
    }
    hasBuff(id) { return this.buffs.some((b) => b.id === id); }
    get cc() { return this.stunT > 0 || this.frozen > 0; }
    moveMul() { return (this.rootT > 0 || this.cc ? 0 : 1) * (this.slowT > 0 ? 1 - this.slowAmt : 1) * (1 + this.buffVal('speed')); }
    faceTo(x) { if (Math.abs(x - this.x) > 2) this.facing = x > this.x ? 1 : -1; }
    moveToward(tx, ty, dt, mul = 1) {
      const dx = tx - this.x, dy = ty - this.y; const d = Math.hypot(dx, dy);
      if (d < 1) return 0;
      const sp = this.speed * this.moveMul() * mul * dt;
      const k = Math.min(1, sp / d);
      this.x += dx * k; this.y += dy * k;
      return d;
    }
    clampLane(minX, maxX) {
      this.y = U.clamp(this.y, LANE_TOP(), LANE_BOT());
      if (minX !== undefined) this.x = U.clamp(this.x, minX, maxX);
    }
    // common per-frame status update
    updateStatus(dt, battle) {
      this.animT += dt;
      if (this.flash > 0) this.flash -= dt * 5;
      for (const k of ['stunT', 'frozen', 'rootT', 'slowT', 'invulnT', 'stealthT', 'burning', 'poisoned', 'bleedT', 'busy']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
      if (this.shieldT > 0) { this.shieldT -= dt; if (this.shieldT <= 0) this.shield = 0; }
      for (const b of this.buffs) b.t -= dt;
      if (this.buffs.length) this.buffs = this.buffs.filter((b) => b.t > 0);
      // knockback velocity
      if (this.vx || this.vy) {
        this.x += this.vx * dt; this.y += this.vy * dt;
        const d = Math.exp(-9 * dt); this.vx *= d; this.vy *= d;
        if (Math.abs(this.vx) < 2) this.vx = 0; if (Math.abs(this.vy) < 2) this.vy = 0;
      }
      if (this.z > 0 || this.vz) { this.vz -= 520 * dt; this.z += this.vz * dt; if (this.z <= 0) { this.z = 0; this.vz = 0; } }
      // damage over time (ticks every 0.5s)
      this.dotTick -= dt;
      if (this.dotTick <= 0 && !this.dead) {
        this.dotTick = 0.5;
        const dot = (this.burning > 0 ? this.burnDps : 0) + (this.poisoned > 0 ? this.poisonDps : 0) + (this.bleedT > 0 ? this.bleedDps : 0);
        if (dot > 0) battle.damage(this, dot * 0.5, { dot: true, color: this.burning > 0 ? '#ff9040' : this.poisoned > 0 ? '#8f6' : '#f44', noKnock: true });
      }
      if (this.anim === 'hurt' && this.animT > this.animDur) this.setAnim('idle');
      if (this.anim === 'spawn' && this.animT > this.animDur) this.setAnim('idle');
      if ((this.anim === 'attack' || this.anim === 'cast' || this.anim === 'dodge') && this.animT > this.animDur) this.setAnim('idle');
    }
  }

  // ===================================================== HERO
  class Hero extends Actor {
    constructor(heroId, stats) {
      const H = SS.HERO_BY_ID[heroId];
      super({ team: 'hero', spriteKey: 'char/' + heroId, scale: H.scale, nativeFacing: 1, speed: H.speed, range: H.range,
        hp: stats.hp, maxHp: stats.hp, atk: stats.atk, def: stats.def, aspd: stats.aspd, crit: stats.crit, critDmg: stats.critDmg, x: 120, y: 210 });
      this.def0 = H; this.stats = stats; this.heroId = heroId;
      this.style = H.style; this.ranged = H.range > 60;
      this.skillCd = [0, 0, 0]; this.evadeCd = 0; this.potions = stats.potions;
      this.lastStandUsed = false; this.killStacks = 0;
      this.pendingHit = false; this.attackTarget = null;
      this.multishot = 0; this.cleaveAttacks = false;
    }
    get evadeMax() { return 5 * (1 - this.stats.evadeCdr); }
    effAtk() { return this.atk * (1 + this.buffVal('atk')); }
    effAspd() { return this.aspd * (1 + this.buffVal('aspd') + this.killStacks * this.stats.killHaste); }
    effCrit() { return Math.min(0.95, this.crit + this.buffVal('crit')); }
    effCritDmg() { return this.critDmg + this.buffVal('critDmg'); }

    update(dt, battle) {
      this.updateStatus(dt, battle);
      for (let i = 0; i < 3; i++) if (this.skillCd[i] > 0) this.skillCd[i] = Math.max(0, this.skillCd[i] - dt);
      if (this.evadeCd > 0) this.evadeCd -= dt;
      if (this.killStackT > 0) { this.killStackT -= dt; if (this.killStackT <= 0) this.killStacks = 0; }
      this.multishot = this.buffs.reduce((m, b) => Math.max(m, b.multishot || 0), 0);
      this.cleaveAttacks = this.buffs.some((b) => b.cleaveAttacks);
      if (this.dead) return;
      if (this.whirl) { battle.skills.updateWhirl(this, dt); return; }
      if (this.dashing) { battle.skills.updateDash(this, dt); return; }
      if (this.busy > 0 || this.cc) { if (this.cc && this.anim !== 'hurt') this.setAnim('stun'); return; }
      if (this.anim === 'stun') this.setAnim('idle');
      this.attackCd -= dt;

      // pending hit resolution (mid-swing)
      if (this.pendingHit && this.animT >= this.animDur * 0.45) { this.pendingHit = false; battle.heroBasicHit(this, this.swingTarget); }

      if (battle.mode === 'advance') { // running to next battle zone
        this.facing = 1; if (this.anim !== 'run') this.setAnim('run');
        this.x += this.speed * 1.25 * dt; this.y = U.damp(this.y, 210, 2, dt);
        if (Math.random() < 0.15) battle.fx.dust(this.x - 4 * this.facing, this.y, 1);
        return;
      }
      // player input: joystick / WASD movement and the basic-attack button (see js/ui/hud.js).
      // AUTO mode keeps the original behaviour: the hero chases and attacks on its own; the joystick
      // still overrides movement while it is held.
      const ctl = battle.ctl || {};
      const mx = ctl.mx || 0, my = ctl.my || 0;
      const manual = Math.abs(mx) > 0.12 || Math.abs(my) > 0.12;
      const auto = battle.auto;
      const wantAttack = auto || ctl.attack || ctl.attackTap > 0;
      const boss = battle.mode === 'boss';
      let moving = false;
      if (manual) {
        const len = Math.hypot(mx, my), k = Math.min(1, len);
        const sp = this.speed * 1.1 * this.moveMul() * dt * k;
        this.x += (mx / len) * sp;
        if (boss) this.y = U.damp(this.y, battle.laneY, 4, dt); else this.y += (my / len) * sp * 0.75;
        if (Math.abs(mx) > 0.1 && this.anim !== 'attack') this.facing = mx > 0 ? 1 : -1;
        moving = true;
      }
      const t = battle.pickHeroTarget(this);
      this.attackTarget = t;
      if (!t) {
        if (!manual) { if (boss) this._bossIdle(dt, battle); else if (this.anim === 'run') this.setAnim('idle'); }
        this.clampLane(battle.arenaMin, battle.arenaMax);
        this._moveAnim(moving, battle);
        if (!auto && wantAttack && this.attackCd <= 0 && this.anim !== 'attack') this._swing(null);
        return;
      }
      const dx = t.x - this.x, dy = t.y - this.y;
      const d = Math.hypot(dx, dy * 1.6);
      const reach = this.range + t.rad;
      if (!manual && auto) {
        this.faceTo(t.x);
        if (boss) {
          moving = this._bossPosition(dt, battle, t, reach);
        } else if (this.ranged) {
          const near = battle.nearestEnemy(this.x, this.y);
          const nd = near ? U.dist(this.x, this.y, near.x, near.y) : 999;
          if (nd < 36 && this.x > battle.arenaMin + 30) { // kite away
            this.x -= this.speed * 0.85 * this.moveMul() * dt * U.sign(near.x - this.x); this.y += (this.y > 210 ? -1 : 1) * 10 * dt; moving = true; this.faceTo(near.x);
          } else if (d > reach * 0.95) { this.moveToward(t.x - Math.sign(dx) * reach * 0.8, t.y, dt); moving = true; }
        } else if (d > reach) {
          this.moveToward(t.x - Math.sign(dx || 1) * (reach - 4), t.y + (this.y < t.y ? -2 : 2), dt); moving = true;
        }
      } else if (!manual && wantAttack && !this.ranged) {
        // attack assist: a short lunge toward an enemy that is just out of reach
        // (in the boss duel, holding attack walks the hero into melee range)
        const gap = boss ? Math.abs(dx) - reach : d - reach;
        if (gap > 0 && (boss || gap < 70)) { this.faceTo(t.x); if (boss) this.x += Math.sign(dx) * Math.min(gap, this.speed * 1.2 * this.moveMul() * dt); else this.moveToward(t.x - Math.sign(dx || 1) * (reach - 4), t.y, dt, 1.2); moving = true; }
      } else if (!manual && boss) this.y = U.damp(this.y, battle.laneY, 4, dt);
      this.clampLane(battle.arenaMin, battle.arenaMax);
      this._moveAnim(moving, battle);
      // attack: always in auto; in manual mode only while the attack button is held / tapped
      const inReach = boss ? Math.abs(dx) <= reach + 6 : d <= reach + 4;
      if (wantAttack && this.attackCd <= 0 && this.anim !== 'attack') {
        if (inReach || (this.ranged && !auto && d < 300)) this._swing(t);
        else if (!auto) this._swing(null); // whiff: swing / fire where the hero is facing
      }
    }
    _moveAnim(moving, battle) {
      if (moving && this.anim !== 'attack') { if (this.anim !== 'run') this.setAnim('run'); if (Math.random() < 0.12) battle.fx.dust(this.x, this.y, 1); }
      else if (!moving && this.anim === 'run') this.setAnim('idle');
    }
    _swing(t) {
      const spd = this.effAspd();
      this.attackCd = 1 / spd;
      this.setAnim('attack', Math.min(0.5, 0.85 / spd));
      this.pendingHit = true; this.swingTarget = t;
      if (t) this.faceTo(t.x);
    }
    _bossPosition(dt, battle, boss, reach) {
      // melee heroes close in; ranged keep a believable distance from the boss
      let want = this.ranged ? boss.x - Math.min(this.range * 0.9, 165) : boss.x - reach + 2;
      want = U.clamp(want, battle.arenaMin + 12, battle.arenaMax - 40);
      if (boss.isBoss && boss.state === 'windup' && boss.move && boss.move.type === 'melee' && !this.ranged) want = Math.min(want, boss.x - reach - 18); // give ground
      const dx = want - this.x;
      this.y = U.damp(this.y, battle.laneY, 4, dt);
      if (Math.abs(dx) > 4) { this.x += Math.sign(dx) * Math.min(Math.abs(dx), this.speed * 1.2 * this.moveMul() * dt); return true; }
      return false;
    }
    _bossIdle(dt, battle) { if (this.anim === 'run') this.setAnim('idle'); }
  }

  // ===================================================== MONSTER
  class Monster extends Actor {
    constructor(id, stage, opts = {}) {
      const M = SS.MONSTERS[id];
      // early World 1 is softened while the hero has only their first skill (skill 2 at Lv 5, skill 3
      // at Lv 10): ~62% strength on stage 1-1, back to full strength by stage 1-11
      const early = stage.wi === 0 ? Math.min(1, 0.58 + stage.li * 0.042) : 1;
      const s = stage.scale * (opts.waveMult || 1) * early;
      const elite = !!opts.elite;
      super({ team: 'enemy', spriteKey: M.sprite, scale: (M.scale || 1) * (elite ? 1.35 : 1), nativeFacing: M.nf, hue: M.hue, floaty: M.floaty,
        // later worlds' monsters already have higher base stats; damp so it doesn't compound with level scaling
        hp: M.hp * 2.2 * s * (elite ? 3 : 1) * (1 - stage.wi * 0.015), atk: M.atk * s * (elite ? 1.25 : 1) * (1 - stage.wi * 0.03), aspd: M.aspd, range: M.range, speed: M.speed * U.rand(0.9, 1.1),
        x: opts.x, y: opts.y, facing: -1 });
      this.maxHp = this.hp; this.mid = id; this.M = M; this.elite = elite; this.behavior = M.behavior;
      this.name = (elite ? 'Elite ' : '') + M.name;
      if (elite) this.outline = '#ff4060';
      this.specialCd = U.rand(3, 6); this.state = 'idle';
      this.setAnim('spawn', 0.45);
      this.expValue = M.exp * (elite ? 8 : 1); this.goldValue = M.gold * (elite ? 6 : 1);
      this.style = { melee: 'bite', swarm: 'bite', charger: 'lunge', tank: 'slam', ranged: 'cast', caster: 'cast', bomber: 'bite', healer: 'cast', flyer: 'lunge', summoner: 'cast' }[M.behavior] || 'bite';
    }
    update(dt, battle) {
      this.updateStatus(dt, battle);
      if (this.dead) return;
      if (this.anim === 'spawn') return;
      if (this.cc) { if (this.anim !== 'hurt') this.setAnim('stun'); return; }
      if (this.anim === 'stun') this.setAnim('idle');
      this.attackCd -= dt; this.specialCd -= dt;
      const tgt = battle.pickEnemyTarget(this);
      if (!tgt) { this.setAnim('idle'); return; }
      this.faceTo(tgt.x);
      const dx = tgt.x - this.x, dy = tgt.y - this.y; const d = Math.hypot(dx, dy * 1.6);
      const reach = this.range + tgt.rad * 0.8;
      // pending melee hit
      if (this.pendingHit && this.animT >= this.animDur * 0.5) {
        this.pendingHit = false;
        if (this.state === 'bomb') { battle.explodeBomber(this); return; }
        if (!this.isRanged && U.dist(this.x, this.y, tgt.x, tgt.y) <= reach + 14) battle.enemyHit(this, tgt, 1);
        else if (this.isRanged) battle.enemyShoot(this, tgt);
      }
      if (this.state === 'telegraph' || this.state === 'charging' || this.anim === 'attack') { this._special(dt, battle, tgt); return; }

      const B = this.behavior;
      this.isRanged = ['ranged', 'caster', 'healer', 'summoner'].includes(B);
      let moving = false;
      if (this.isRanged) {
        if (d > this.range * 0.9) { this.moveToward(tgt.x + Math.sign(-dx) * this.range * 0.7, tgt.y, dt); moving = true; }
        else if (d < this.range * 0.4) { this.x -= Math.sign(dx) * this.speed * 0.7 * this.moveMul() * dt; moving = true; }
      } else if (d > reach) { this.moveToward(tgt.x - Math.sign(dx || 1) * (reach - 3), tgt.y, dt, B === 'swarm' || B === 'flyer' ? 1.1 : 1); moving = true; }
      this.clampLane(battle.arenaMin - 60, battle.arenaMax + 60);
      if (moving) { if (this.anim !== 'run') this.setAnim('run'); }
      else if (this.anim === 'run') this.setAnim('idle');

      // specials
      if (this.specialCd <= 0) {
        if (B === 'charger' && d < 110 && d > 30) return this._startCharge(battle, tgt);
        if (B === 'caster' && d < this.range + 20) return this._startCast(battle, tgt);
        if (B === 'bomber' && d < reach + 8) return this._startBomb(battle);
        if (B === 'healer') { this.specialCd = 5; battle.enemyHeal(this); }
        if (B === 'summoner') { this.specialCd = 9; battle.enemySummon(this); }
        if (this.elite && B === 'tank' && d < 60) return this._startSlam(battle, tgt);
      }
      const inReach = this.isRanged ? d <= this.range : d <= reach + 2;
      if (inReach && this.attackCd <= 0) {
        this.attackCd = 1 / this.aspd * U.rand(0.9, 1.2);
        this.setAnim('attack', this.isRanged ? 0.55 : 0.5);
        this.pendingHit = true;
      }
    }
    _startCharge(battle, tgt) {
      this.state = 'telegraph'; this.specialCd = U.rand(4, 6);
      const ang = Math.atan2(tgt.y - this.y, tgt.x - this.x);
      this.chargeDir = { x: Math.cos(ang), y: Math.sin(ang) };
      this.setAnim('charge', 0.7);
      battle.telegraph({ shape: 'line', x: this.x, y: this.y, angle: ang, len: 130, width: 18, dur: 0.7, owner: this, onDone: () => { this.state = 'charging'; this.chargeT = 0.38; this.hitSet = new Set(); } });
    }
    _startCast(battle, tgt) {
      this.state = 'telegraph'; this.specialCd = U.rand(5, 7); this.setAnim('cast', 1.0);
      const tx = tgt.x, ty = tgt.y;
      battle.telegraph({ shape: 'circle', x: tx, y: ty, r: 30, dur: 1.0, owner: this, onDone: () => {
        this.state = 'idle';
        battle.areaHit(this, tx, ty, 30, 1.6, this.M.proj || 'fx/b_14');
      } });
    }
    _startBomb(battle) {
      this.state = 'telegraph'; this.specialCd = 99; this.setAnim('charge', 0.6); this.outline = '#ff3020';
      battle.telegraph({ shape: 'circle', x: this.x, y: this.y, r: 34, dur: 0.6, follow: this, owner: this, onDone: () => battle.explodeBomber(this) });
    }
    _startSlam(battle, tgt) {
      this.state = 'telegraph'; this.specialCd = U.rand(6, 8); this.setAnim('charge', 0.9);
      battle.telegraph({ shape: 'circle', x: this.x + this.facing * 14, y: this.y, r: 44, dur: 0.9, owner: this, onDone: () => {
        this.state = 'idle'; this.setAnim('attack', 0.4); this.style = 'slam';
        battle.areaHit(this, this.x + this.facing * 14, this.y, 44, 1.8, 'fx/b_42', true);
      } });
    }
    _special(dt, battle, tgt) {
      if (this.state === 'charging') {
        this.chargeT -= dt;
        const sp = 330 * dt;
        this.x += this.chargeDir.x * sp; this.y += this.chargeDir.y * sp; this.clampLane();
        if (Math.random() < 0.6) SS.Sprite.ghost(battle.fx, this, '#ff6060', 0.2);
        for (const h of battle.heroSide()) {
          if (!this.hitSet.has(h) && U.dist(this.x, this.y, h.x, h.y) < this.rad + h.rad + 4) { this.hitSet.add(h); battle.enemyHit(this, h, 1.7, { knock: 120 }); }
        }
        if (this.chargeT <= 0) { this.state = 'idle'; this.setAnim('idle'); }
      }
    }
  }

  // ===================================================== MINION (summons)
  class Minion extends Actor {
    constructor(kind, owner, dur, power) {
      const T = SS.MINIONS[kind];
      super({ team: 'hero', spriteKey: T.sprite, scale: T.scale, nativeFacing: 1, hp: owner.maxHp * T.hp, atk: owner.atk * power, aspd: T.aspd,
        range: T.range, speed: T.speed, x: owner.x + U.rand(-20, 20), y: U.clamp(owner.y + U.rand(-24, 24), LANE_TOP(), LANE_BOT()), crit: owner.crit, critDmg: owner.critDmg });
      this.maxHp = this.hp; this.T = T; this.kind = kind; this.life = dur; this.owner = owner; this.minion = true;
      this.style = T.style; this.setAnim('spawn', 0.4); this.empower = 0;
    }
    update(dt, battle) {
      this.updateStatus(dt, battle);
      if (this.dead) return;
      this.life -= dt;
      if (this.life <= 0) { battle.kill(this, true); return; }
      if (this.anim === 'spawn') return;
      this.attackCd -= dt;
      if (this.pendingHit && this.animT >= this.animDur * 0.5) {
        this.pendingHit = false;
        const t = this.target;
        if (t && !t.dead) {
          if (this.T.proj) battle.shoot(this, t, { kind: 'bullet', power: 1, speed: 360 });
          else battle.dealHit(this, t, this.atk * (1 + this.empower), { source: this });
        }
      }
      const t = (this.target = battle.nearestEnemy(this.x, this.y));
      if (!t) { if (this.anim === 'run') this.setAnim('idle'); return; }
      this.faceTo(t.x);
      const d = Math.hypot(t.x - this.x, (t.y - this.y) * 1.6); const reach = this.range + t.rad;
      if (d > reach && !this.T.immobile) { this.moveToward(t.x - Math.sign(t.x - this.x) * (reach - 3), t.y, dt); if (this.anim !== 'run') this.setAnim('run'); }
      else if (this.anim === 'run') this.setAnim('idle');
      this.clampLane();
      if (d <= reach + 2 && this.attackCd <= 0) { this.attackCd = 1 / this.aspd; this.setAnim('attack', 0.35); this.pendingHit = true; }
    }
  }

  // ===================================================== BOSS
  class Boss extends Actor {
    constructor(info, stage, hero) {
      const D = info.def;
      // gentler bosses during the first ~18 stages while players learn evades and QTEs (and before
      // skills 2 and 3 unlock at hero Lv 5 / 10)
      const ease = Math.min(1, 0.46 + stage.L * 0.03);
      const s = stage.scale * ease;
      const baseHp = 100 * 2.2 * s * info.hpMult * (D.hp || 1);
      super({ team: 'enemy', spriteKey: D.sprite, scale: D.scale || 1, nativeFacing: D.nf ?? -1, hue: D.hue, tint: D.tint, tintAmt: D.tintAmt, floaty: D.floaty,
        hp: baseHp, atk: 13 * s * (D.atk || 1) * (1 + stage.wi * 0.04), speed: D.speed || 60, x: 0, y: 214, facing: -1 });
      this.maxHp = this.hp; this.D = D; this.info = info; this.isBoss = true; this.name = D.name; this.title = D.title;
      this.moves = D.moves.map((m) => Object.assign({ cdT: 0 }, m));
      this.phases = (D.phases || []).map((p) => Object.assign({ done: false }, p));
      this.phase = 0; this.speedMul = 1; this.state = 'intro'; this.stateT = 0; this.move = null;
      this.outline = info.tier === 'signature' ? '#ffcf40' : info.tier === 'lieutenant' ? '#c070ff' : null;
      this.breakT = 0; this.vulnerable = 0;
      this.reach = (D.reach || 46) * (this.scale > 1.6 ? 0.9 : 1);
      this.rangedPref = D.range === 'ranged';
      this.rad = Math.max(this.rad, 22);
      // difficulty scaling of windups / QTE strictness by world
      this.diff = 1 + stage.wi * 0.06 + (info.tier === 'signature' ? 0.08 : 0);
    }
    update(dt, battle) {
      this.updateStatus(dt, battle);
      if (this.dead) return;
      const hero = battle.hero;
      if (this.breakT > 0) { this.breakT -= dt; if (this.anim !== 'stun') this.setAnim('stun'); return; }
      if (this.cc) { this.setAnim('stun'); return; }
      if (this.anim === 'stun') this.setAnim('idle');
      // phase transitions
      for (const p of this.phases) {
        if (!p.done && this.hp / this.maxHp <= p.at) {
          p.done = true; this.phase++; this.speedMul *= p.speed || 1.15; this.enraged = true;
          if (p.add) for (const m of p.add) this.moves.push(Object.assign({ cdT: 2 }, m));
          battle.bossPhase(this, p);
          this.state = 'roar'; this.stateT = 1.4; this.setAnim('charge', 1.4);
          return;
        }
      }
      this.stateT -= dt * this.speedMul;
      for (const m of this.moves) if (m.cdT > 0) m.cdT -= dt;
      switch (this.state) {
        case 'intro': case 'roar': if (this.stateT <= 0) { this.state = 'idle'; this.stateT = 0.8; this.setAnim('idle'); } break;
        case 'idle': {
          // hold a preferred distance (ranged bosses keep away, melee bosses press in)
          const pref = this.rangedPref ? 170 : this.D.range === 'hybrid' ? 110 : this.reach + 50;
          const want = U.clamp(hero.x + pref, battle.arenaMin + 60, battle.arenaMax - 20);
          const dx = want - this.x;
          if (Math.abs(dx) > 6) { this.x += Math.sign(dx) * Math.min(Math.abs(dx), this.speed * 0.6 * this.speedMul * dt); if (this.anim !== 'run') this.setAnim('run'); }
          else if (this.anim === 'run') this.setAnim('idle');
          this.facing = hero.x < this.x ? -1 : 1;
          if (this.stateT <= 0 && !battle.qteActive) this._chooseMove(battle);
          break;
        }
        case 'approach': { // melee move: close the gap first
          const target = hero.x + this.reach * 0.75 + hero.rad;
          const dx = target - this.x;
          if (Math.abs(dx) > 5) { this.x += Math.sign(dx) * Math.min(Math.abs(dx), this.speed * 2.4 * this.speedMul * dt); this.setAnim('run'); if (Math.random() < 0.3) battle.fx.dust(this.x, this.y, 2); }
          else { this.state = 'windup'; this.stateT = this.move.windup / this.diff; this.setAnim('charge', this.stateT); battle.bossTelegraph(this, this.move); }
          break;
        }
        case 'windup': if (this.stateT <= 0) { this.state = 'execute'; battle.bossExecute(this, this.move); } break;
        case 'execute': if (this.stateT <= 0) { this.state = 'recover'; this.stateT = 0.6; } break;
        case 'recover': if (this.stateT <= 0) { this.state = 'idle'; this.stateT = U.rand(0.6, 1.3) / this.diff; this.setAnim('idle'); } break;
        case 'qte': break; // battle drives this
      }
      this.clampLane(battle.arenaMin, battle.arenaMax);
      this.y = U.damp(this.y, battle.laneY, 4, dt);
    }
    _chooseMove(battle) {
      const avail = this.moves.filter((m) => m.cdT <= 0);
      if (!avail.length) { this.stateT = 0.5; return; }
      // keep QTEs as highlights: rarer early in the fight
      const pool = avail.map((m) => [m, m.w * (m.type === 'qte' && battle.bossTime < 6 ? 0.2 : 1)]);
      const m = U.weighted(pool);
      m.cdT = m.cd || (m.type === 'qte' ? 9 : 3.5);
      this.move = m;
      if (m.type === 'melee') { this.state = 'approach'; return; }
      this.state = 'windup'; this.stateT = (m.windup || 0.7) / this.diff;
      this.setAnim('charge', this.stateT);
      battle.bossTelegraph(this, m);
    }
  }

  SS.Actor = Actor; SS.Hero = Hero; SS.Monster = Monster; SS.Minion = Minion; SS.Boss = Boss;
})();
