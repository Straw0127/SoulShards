// SOULSHARD — player profile: currencies, per-hero progression (level, exp, talents, equipment),
// shared inventory, world progress, and final stat computation for combat.
(function () {
  const SS = window.SS;
  const U = SS.U;
  const MAX_LEVEL = 120;

  const Profile = (SS.Profile = {
    data: null,
    MAX_LEVEL,

    fresh() {
      const p = {
        version: 1, created: Date.now(), gold: 300, ore: 10, shards: 5, selectedHero: null,
        heroes: {}, inventory: [], unlockedHeroes: [],
        progress: { unlockedWorld: 0, levels: {} },
        stats: { kills: 0, bossKills: 0, qteOk: 0, qteTotal: 0, playTime: 0, stagesCleared: 0 },
        tutorialSeen: false,
      };
      this.data = p;
      for (const h of SS.HEROES) this._initHero(h.id);
      return p;
    },
    _initHero(id) {
      const p = this.data;
      if (!p.heroes[id]) p.heroes[id] = { level: 1, exp: 0, talents: {}, equip: { weapon: null, armor: null, charm: null }, kills: 0 };
      if (this.isHeroUnlocked(id)) this._giveStarter(id);
    },
    // every hero arrives with a basic weapon of their favoured class
    _giveStarter(id) {
      const p = this.data; const h = SS.HERO_BY_ID[id]; const hs = p.heroes[id];
      if (hs.equip.weapon && this.item(hs.equip.weapon)) return;
      const w = SS.Items.weapon(h.weapons[0], 0, 1, 0);
      w.name = 'Trusty ' + SS.WEAPON_CLASSES[h.weapons[0]].name;
      p.inventory.push(w);
      hs.equip.weapon = w.uid;
    },
    load() {
      const d = SS.Save.load();
      if (!d) return false;
      this.data = d;
      if (!d.unlockedHeroes) { // saves from before the hero shop: keep every hero that was actually played
        d.unlockedHeroes = Object.entries(d.heroes || {}).filter(([id, hs]) => id === d.selectedHero || hs.level > 1 || hs.exp > 0).map(([id]) => id);
      }
      for (const h of SS.HEROES) this._initHero(h.id); // new heroes added in updates
      return true;
    },

    // ---------- hero roster: the first hero is free, the rest are bought ----------
    isHeroUnlocked(id) { return (this.data.unlockedHeroes || []).includes(id); },
    heroPrice(id) {
      if (!(this.data.unlockedHeroes || []).length) return { gold: 0, shards: 0 }; // first pick is free
      return SS.HERO_PRICES[SS.HERO_BY_ID[id].tier || 1];
    },
    canUnlockHero(id) {
      if (this.isHeroUnlocked(id)) return { ok: false, why: 'Already unlocked' };
      const c = this.heroPrice(id);
      if (this.data.gold < c.gold) return { ok: false, why: `Need ${U.fmt(c.gold - this.data.gold)} more gold` };
      if (this.data.shards < c.shards) return { ok: false, why: `Need ${c.shards - this.data.shards} more soulshards` };
      return { ok: true };
    },
    unlockHero(id) {
      if (!this.canUnlockHero(id).ok) return false;
      const c = this.heroPrice(id);
      this.data.gold -= c.gold; this.data.shards -= c.shards;
      this.data.unlockedHeroes.push(id);
      this._giveStarter(id);
      this.save();
      return true;
    },
    // skills unlock as the hero levels up: skill 1 at Lv 1, skill 2 at Lv 5, skill 3 at Lv 10
    skillUnlocked(heroId, i) { return this.hero(heroId).level >= SS.SKILL_UNLOCK[i]; },
    save() { if (this.data) SS.Save.write(this.data); },

    hero(id) { return this.data.heroes[id || this.data.selectedHero]; },
    item(uid) { return this.data.inventory.find((i) => i.uid === uid) || null; },
    equipped(id) {
      const hs = this.hero(id);
      return { weapon: this.item(hs.equip.weapon), armor: this.item(hs.equip.armor), charm: this.item(hs.equip.charm) };
    },
    equippedBy(uid) {
      for (const [hid, hs] of Object.entries(this.data.heroes)) for (const slot of ['weapon', 'armor', 'charm']) if (hs.equip[slot] === uid) return hid;
      return null;
    },
    equip(heroId, item) {
      const hs = this.hero(heroId);
      const slot = item.type;
      // unequip from previous owner
      const owner = this.equippedBy(item.uid);
      if (owner && owner !== heroId) {
        if (slot === 'weapon') return { ok: false, msg: 'Equipped by ' + SS.HERO_BY_ID[owner].name };
        this.hero(owner).equip[slot] = null;
      }
      if (!SS.Items.canEquip(SS.HERO_BY_ID[heroId], item)) return { ok: false, msg: 'This hero cannot use ' + SS.WEAPON_CLASSES[item.cls].name + 's' };
      hs.equip[slot] = item.uid;
      this.save();
      return { ok: true };
    },
    unequip(heroId, slot) {
      if (slot === 'weapon') return;
      this.hero(heroId).equip[slot] = null; this.save();
    },
    addItem(it) { this.data.inventory.push(it); },
    removeItem(uid) { this.data.inventory = this.data.inventory.filter((i) => i.uid !== uid); },

    expToNext(lvl) { return Math.round(55 * Math.pow(lvl, 1.6) * Math.pow(1.028, lvl)); },
    // Returns list of level-up events
    addExp(heroId, amount) {
      const hs = this.hero(heroId); const ups = [];
      if (hs.level >= MAX_LEVEL) return ups;
      hs.exp += Math.round(amount);
      while (hs.level < MAX_LEVEL && hs.exp >= this.expToNext(hs.level)) {
        hs.exp -= this.expToNext(hs.level); hs.level++;
        const reward = { level: hs.level, points: 1, gold: 40 * hs.level, shards: hs.level % 5 === 0 ? 2 : 0 };
        this.data.gold += reward.gold; this.data.shards += reward.shards;
        ups.push(reward);
      }
      return ups;
    },
    talentPoints(heroId) {
      const hs = this.hero(heroId);
      const spent = Object.values(hs.talents).reduce((a, b) => a + b, 0);
      return { total: hs.level - 1, spent, free: hs.level - 1 - spent };
    },
    branchPoints(heroId, branchId) {
      const hs = this.hero(heroId);
      return SS.TALENT_TREE.find((b) => b.id === branchId).nodes.reduce((a, n) => a + (hs.talents[n.id] || 0), 0);
    },
    canLearn(heroId, nodeId) {
      const n = SS.TALENT_BY_ID[nodeId]; const hs = this.hero(heroId);
      if ((hs.talents[nodeId] || 0) >= n.max) return { ok: false, why: 'Maxed' };
      if (this.talentPoints(heroId).free <= 0) return { ok: false, why: 'No talent points' };
      const need = SS.TIER_REQ[n.tier];
      if (this.branchPoints(heroId, n.branch) < need) return { ok: false, why: `Requires ${need} points in branch` };
      return { ok: true };
    },
    learn(heroId, nodeId) {
      if (!this.canLearn(heroId, nodeId).ok) return false;
      const hs = this.hero(heroId); hs.talents[nodeId] = (hs.talents[nodeId] || 0) + 1; this.save(); return true;
    },
    resetCost(heroId) { return 5 + Math.floor(this.talentPoints(heroId).spent / 4); },
    resetTalents(heroId) {
      const cost = this.resetCost(heroId);
      if (this.data.shards < cost) return false;
      this.data.shards -= cost; this.hero(heroId).talents = {}; this.save(); return true;
    },
    talent(heroId, stat) {
      const hs = this.hero(heroId); let v = 0;
      for (const [id, r] of Object.entries(hs.talents)) { const n = SS.TALENT_BY_ID[id]; if (n && n.stat === stat) v += n.per * r; }
      return v;
    },

    // ---------- final combat stats ----------
    stats(heroId) {
      const H = SS.HERO_BY_ID[heroId]; const hs = this.hero(heroId); const lv = hs.level;
      const eq = this.equipped(heroId); const items = [eq.weapon, eq.armor, eq.charm];
      const T = (k) => this.talent(heroId, k);
      const A = (k) => SS.Items.affixSum(items, k);
      const lvA = (1 + 0.055 * (lv - 1)) * Math.pow(1.012, lv - 1);
      const lvH = (1 + 0.06 * (lv - 1)) * Math.pow(1.012, lv - 1);
      let atk = H.atk * lvA, hp = H.hp * lvH, def = H.def * (1 + 0.05 * (lv - 1)) * Math.pow(1.01, lv - 1);
      let aspd = H.aspd, crit = H.crit, critDmg = H.critDmg, skillDmg = 0, cdr = 0;
      const w = eq.weapon ? SS.Items.stats(eq.weapon) : null;
      if (w) {
        const mastery = eq.weapon.cls === H.weapons[0] ? 1.15 : 1;
        atk += w.atk * 2.2 * mastery; aspd *= w.aspd; crit += w.crit; critDmg += w.critDmg; skillDmg += w.skill || 0;
      }
      if (eq.armor) { const a = SS.Items.stats(eq.armor); hp += a.hp; def += a.def; }
      let hpPct = T('hpPct') + A('stout'), extra = {};
      if (eq.charm) {
        const c = SS.Items.stats(eq.charm);
        for (const [k, v] of Object.entries(c)) {
          if (k === 'hpPct') hpPct += v; else if (k === 'crit') crit += v; else if (k === 'critDmg') critDmg += v; else if (k === 'skillDmg') skillDmg += v; else if (k === 'cdr') cdr += v;
        }
      }
      atk *= 1 + T('atkPct');
      hp *= 1 + hpPct;
      def *= 1 + T('defPct');
      aspd *= 1 + T('aspdPct') + A('swift');
      crit += T('crit') + A('keen');
      critDmg += T('critDmg') + A('brutal');
      skillDmg += T('skillDmg') + A('arcane');
      cdr += T('cdr') + A('haste');
      extra = {
        lifesteal: T('lifesteal') + A('vamp'), execute: T('execute'), bossDmg: T('bossDmg') + A('giant'), elemDmg: T('elemDmg'),
        weakDmg: T('weakDmg'), qteTime: T('qteTime'), counterDmg: T('counterDmg'), resetChance: T('resetChance'),
        waveHeal: 0.08 + T('waveHeal'), evadeCdr: T('evadeCdr'), potions: 1, potionHeal: 0.5 + T('potionHeal'), lastStand: T('lastStand') > 0, killHaste: T('killHaste'),
        burn: A('burn'), frost: A('frost'), shock: A('shock'), echo: A('echo'), goldFind: A('fortune'),
      };
      return Object.assign({
        atk: Math.round(atk), hp: Math.round(hp), def: Math.round(def), aspd: Math.min(4, aspd), crit: Math.min(0.95, crit), critDmg, skillDmg,
        cdr: Math.min(0.5, cdr), range: H.range, speed: H.speed, level: lv,
      }, extra);
    },
    power(heroId) {
      const s = this.stats(heroId);
      return Math.round(s.atk * s.aspd * (1 + s.crit * (s.critDmg - 1)) * 4 + s.hp * 0.25 + s.def * 6);
    },

    // ---------- progress ----------
    levelKey: (w, l) => `${w}-${l}`,
    isUnlocked(w, l) {
      const p = this.data.progress;
      if (w > p.unlockedWorld) return false;
      if (l === 0) return true;
      return !!p.levels[this.levelKey(w, l - 1)];
    },
    worldUnlocked(w) { return w <= this.data.progress.unlockedWorld; },
    worldStars(w) { let s = 0; for (let l = 0; l < 20; l++) s += (this.data.progress.levels[this.levelKey(w, l)] || {}).stars || 0; return s; },
    worldCleared(w) { let c = 0; for (let l = 0; l < 20; l++) if (this.data.progress.levels[this.levelKey(w, l)]) c++; return c; },
    recordClear(w, l, stars, time) {
      const k = this.levelKey(w, l); const prev = this.data.progress.levels[k];
      const first = !prev;
      this.data.progress.levels[k] = { stars: Math.max(stars, prev ? prev.stars : 0), best: Math.min(time, prev ? prev.best : 1e9) };
      if (l === 19 && w + 1 > this.data.progress.unlockedWorld && w + 1 < SS.WORLDS.length) this.data.progress.unlockedWorld = w + 1;
      this.data.stats.stagesCleared++;
      return first;
    },
    nextLevel(w, l) {
      if (l < 19) return [w, l + 1];
      if (w < SS.WORLDS.length - 1) return [w + 1, 0];
      return null;
    },
  });
})();
