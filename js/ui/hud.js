// SOULSHARD — in-battle HUD: hero vitals, stage/wave progress, resources, boss bar, the three skill
// buttons + evade + potion (touch, mouse and keyboard), banners, warnings and feedback overlays.
(function () {
  const SS = window.SS;
  const U = SS.U;

  // Keyboard bindings, shown on the buttons as keycaps and in skill descriptions. The first key in
  // each list is the one printed on the button; the others are alternates.
  const KB = (SS.KEYBINDS = {
    skills: [['1', 'U'], ['2', 'I'], ['3', 'O']],
    attack: ['J', 'Space'],
    evade: ['K', 'Shift'],
    potion: ['R'],
    auto: ['T'],
    move: ['W', 'A', 'S', 'D'],
    keyText: (keys) => keys.join(' / '),
    cap: (keys) => `<kbd class="key">${keys[0] === 'Space' ? 'SPC' : keys[0]}</kbd>`,
    // inline keycaps for menus, e.g. "[1] / [U]"
    chip: (keys) => '<span class="kchips">' + keys.map((k) => `<kbd class="kcap">${k}</kbd>`).join('') + '</span>',
  });

  class HUD {
    constructor(game) {
      this.game = game; this.el = null; this.battle = null;
      this.keys = this.keys.bind(this); this.keyUp = this.keyUp.bind(this); this.clearInput = this.clearInput.bind(this);
    }

    mount(battle) {
      this.unmount();
      this.battle = battle;
      const UI = SS.UI; const h = battle.hero; const H = h.def0; const st = battle.stage;
      const el = (this.el = U.el('div', 'hud'));
      const weap = battle.weapon;
      el.innerHTML = `
        <div class="hud-hero">
          <div class="hud-portrait"><img src="${UI.imgSrc('portrait/' + H.id)}" alt=""><b class="lv">Lv ${h.stats.level}</b></div>
          <div class="hud-bars">
            <div class="hud-name">${H.name}<span class="pw"></span></div>
            <div class="bar hp"><i class="lag"></i><i class="main"></i><i class="shield"></i><span class="hpt"></span></div>
            <div class="bar xp exp"><i></i></div>
            <div class="hud-buffs"></div>
          </div>
        </div>
        <div class="hud-stage">
          <div class="loc">${st.world.name} · Stage ${st.wi + 1}-${st.li + 1}</div>
          <div class="wv">WAVE 1/${st.waves.length}</div>
          <div class="pips">${st.waves.map(() => '<i></i>').join('')}<i class="boss"></i></div>
          <div class="left"></div>
        </div>
        <div class="hud-boss">
          <div><span class="bn"></span><span class="bt"></span></div>
          <div class="bar"><i class="lag"></i><i class="main"></i><span class="bhp"></span></div>
          <div class="weak"></div>
          <div class="move"></div>
        </div>
        <div class="hud-res">
          <span class="cur gold"><img src="${UI.imgSrc('item/gold')}" alt=""><b class="g">0</b></span>
          <button class="btn small autobtn tap" title="Auto battle: the hero moves and attacks on their own (T)">AUTO</button>
          <button class="btn small iconbtn ghost pausebtn tap" title="Pause (Esc)">❚❚</button>
        </div>
        <div class="hud-weapon"></div>
        <div class="joy tap"><div class="joy-base"><i class="joy-knob"></i><span class="joy-hint"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move</span></div></div>
        <div class="hud-skills">
          <div class="skillbtn attack tap" title="Basic attack: hold to keep attacking (${KB.keyText(KB.attack)})" style="--sc:${H.trail}"><img src="${UI.imgSrc(weap ? weap.icon : 'fx/b_39')}" alt="">${KB.cap(KB.attack)}</div>
          ${H.skills.map((sk, i) => `<div class="skillbtn s${i} tap" data-i="${i}" style="--sc:${sk.color}" title="${U.esc(sk.name)} (${KB.keyText(KB.skills[i])}): ${U.esc(sk.desc)}">
            <img src="${UI.imgSrc(sk.icon)}" alt=""><div class="cdmask"></div><div class="cdtxt"></div><b class="lk"></b>${KB.cap(KB.skills[i])}</div>`).join('')}
          <div class="skillbtn evade tap" title="Evade (${KB.keyText(KB.evade)})"><img src="${UI.imgSrc('fx/a_07')}" alt=""><div class="cdmask"></div><div class="cdtxt"></div>${KB.cap(KB.evade)}</div>
          <div class="skillbtn potion tap" title="Potion: heals 50% HP (${KB.keyText(KB.potion)})"><img src="${UI.imgSrc('item/potion_red')}" alt=""><div class="cdmask"></div><b class="pn"></b>${KB.cap(KB.potion)}</div>
        </div>
        <div class="hurtflash"></div>`;
      if (weap) {
        const w = el.querySelector('.hud-weapon');
        w.appendChild(UI.itemSlot(weap, { showEq: false }));
        w.insertAdjacentHTML('beforeend', `<div><div class="rar${weap.rarity}">${U.esc(weap.name)}${weap.plus ? ' +' + weap.plus : ''}</div><div class="muted">${SS.RARITIES[weap.rarity].name} ${SS.WEAPON_CLASSES[weap.cls].name}</div></div>`);
      }
      // refs
      const q = (s) => el.querySelector(s);
      this.r = {
        hp: q('.bar.hp .main'), lag: q('.bar.hp .lag'), sh: q('.bar.hp .shield'), hpt: q('.hpt'), xp: q('.bar.xp i'), lv: q('.hud-portrait .lv'),
        buffs: q('.hud-buffs'), wv: q('.wv'), pips: [...el.querySelectorAll('.pips i')], left: q('.hud-stage .left'), stage: q('.hud-stage'),
        boss: q('.hud-boss'), bn: q('.bn'), bt: q('.bt'), bhp: q('.hud-boss .main'), blag: q('.hud-boss .lag'), bhpt: q('.bhp'), bweak: q('.weak'), bmove: q('.move'), bbar: q('.hud-boss .bar'),
        gold: q('.g'), skills: [...el.querySelectorAll('.skillbtn[data-i]')], evade: q('.skillbtn.evade'), potion: q('.skillbtn.potion'), pn: q('.pn'),
        hurt: q('.hurtflash'), heroBlock: q('.hud-hero'), pw: q('.pw'),
      };
      this.lagV = 1; this.bossLag = 1; this.last = {};
      const press = (b, fn) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
      this.r.skills.forEach((b, i) => press(b, () => this.useSkill(i)));
      press(this.r.evade, () => this.doEvade());
      press(this.r.potion, () => this.doPotion());
      press(q('.pausebtn'), () => this.game.pause());
      // AUTO toggle (remembered in settings)
      this.r.auto = q('.autobtn');
      press(this.r.auto, () => this.toggleAuto());
      // basic attack: hold to keep swinging; a quick tap still buffers one attack
      this.input = { jx: 0, jy: 0, btnAtk: false, keyAtk: false, held: new Set() };
      const atk = (this.r.attack = q('.skillbtn.attack'));
      atk.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { atk.setPointerCapture(e.pointerId); } catch (_) {} this.input.btnAtk = true; battle.ctl.attackTap = 0.3; atk.classList.add('down'); this.sync(); });
      const atkUp = () => { this.input.btnAtk = false; atk.classList.remove('down'); this.sync(); };
      atk.addEventListener('pointerup', atkUp); atk.addEventListener('pointercancel', atkUp); atk.addEventListener('lostpointercapture', atkUp);
      this._joystick(q('.joy'), q('.joy-base'), q('.joy-knob'));
      this.game.ui.appendChild(el);
      window.addEventListener('keydown', this.keys);
      window.addEventListener('keyup', this.keyUp);
      window.addEventListener('blur', this.clearInput);
      this.refreshAuto();
    }
    // floating virtual joystick: touch anywhere in the lower-left zone, drag to move
    _joystick(zone, base, knob) {
      let id = null, cx = 0, cy = 0;
      const R = () => base.offsetWidth * 0.42;
      const move = (e) => {
        let dx = e.clientX - cx, dy = e.clientY - cy; const r = R(); const len = Math.hypot(dx, dy);
        if (len > r) { dx *= r / len; dy *= r / len; }
        knob.style.transform = `translate(${dx}px,${dy}px)`;
        this.input.jx = dx / r; this.input.jy = dy / r; this.sync();
      };
      const end = (e) => {
        if (e && e.pointerId !== id) return;
        id = null; zone.classList.remove('on'); knob.style.transform = ''; base.style.left = base.style.top = ''; base.style.bottom = '';
        this.input.jx = this.input.jy = 0; this.sync();
      };
      zone.addEventListener('pointerdown', (e) => {
        if (id !== null || !this.battle || this.battle.paused) return;
        e.preventDefault(); id = e.pointerId; try { zone.setPointerCapture(id); } catch (_) {}
        const zr = zone.getBoundingClientRect(); const bw = base.offsetWidth;
        const lx = U.clamp(e.clientX - zr.left, bw / 2, zr.width - bw / 2), ly = U.clamp(e.clientY - zr.top, bw / 2, zr.height - bw / 2);
        base.style.left = lx - bw / 2 + 'px'; base.style.top = ly - bw / 2 + 'px'; base.style.bottom = 'auto';
        cx = zr.left + lx; cy = zr.top + ly; zone.classList.add('on'); move(e);
      });
      zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
      zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    }
    // merge joystick + keyboard into the battle's control state
    sync() {
      const b = this.battle; if (!b) return; const I = this.input; const H = I.held;
      const kx = (H.has('d') || H.has('arrowright') ? 1 : 0) - (H.has('a') || H.has('arrowleft') ? 1 : 0);
      const ky = (H.has('s') || H.has('arrowdown') ? 1 : 0) - (H.has('w') || H.has('arrowup') ? 1 : 0);
      b.ctl.mx = U.clamp(I.jx + kx, -1, 1); b.ctl.my = U.clamp(I.jy + ky, -1, 1);
      b.ctl.attack = I.btnAtk || I.keyAtk;
    }
    clearInput() { if (!this.input) return; this.input.held.clear(); this.input.keyAtk = false; this.input.btnAtk = false; this.input.jx = this.input.jy = 0; this.sync(); }
    toggleAuto() {
      const b = this.battle; if (!b) return;
      b.auto = !b.auto; this.game.settings.autoBattle = b.auto; SS.Save.saveSettings(this.game.settings);
      this.refreshAuto(); this.toast(b.auto ? 'Auto battle ON: the hero fights on their own' : 'Auto battle OFF: move with the stick / WASD, attack with J');
      SS.Audio.sfx('click');
    }
    refreshAuto() { if (this.r && this.r.auto && this.battle) { this.r.auto.classList.toggle('on', this.battle.auto); this.el.classList.toggle('auto', this.battle.auto); } }
    unmount() {
      if (this.el) this.el.remove();
      this.el = null; this.battle = null;
      window.removeEventListener('keydown', this.keys);
      window.removeEventListener('keyup', this.keyUp);
      window.removeEventListener('blur', this.clearInput);
      this.game.ui.querySelectorAll('.banner,.bigtext,.wavebanner,.warning,.bosstitle').forEach((n) => n.remove());
    }
    keys(e) {
      if (!this.battle) return;
      const k = e.key.toLowerCase();
      const MOVE = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
      if (this.battle.qteActive) return; // QTE owns input
      if (MOVE.includes(k)) { e.preventDefault(); if (!this.battle.paused) { this.input.held.add(k); this.sync(); } return; }
      if (k === 'j' || k === ' ') { e.preventDefault(); if (!e.repeat && !this.battle.paused) { this.input.keyAtk = true; this.battle.ctl.attackTap = 0.3; this.r.attack.classList.add('down'); this.sync(); } return; }
      if (e.repeat) return;
      if (k === 'escape' || k === 'p') { this.battle.paused ? this.game.resume() : this.game.pause(); return; }
      if (this.battle.paused) return;
      const idx = { '1': 0, u: 0, '2': 1, i: 1, '3': 2, o: 2 }[k];
      if (idx !== undefined) { this.useSkill(idx); e.preventDefault(); }
      else if (k === 'k' || k === 'shift') { this.doEvade(); e.preventDefault(); }
      else if (k === 'r') this.doPotion();
      else if (k === 't') this.toggleAuto();
    }
    keyUp(e) {
      if (!this.battle) return;
      const k = e.key.toLowerCase();
      this.input.held.delete(k);
      if (k === 'j' || k === ' ') { this.input.keyAtk = false; this.r.attack.classList.remove('down'); }
      this.sync();
    }
    useSkill(i) {
      const b = this.battle; if (!b) return;
      if (!b.useSkill(i)) { const btn = this.r.skills[i]; btn.classList.remove('fire'); if (b.hero.skillCd[i] > 0) SS.Audio.sfx('back', { gap: 120 }); }
    }
    doEvade() { const b = this.battle; if (b && b.evade()) { this.r.evade.classList.remove('hint'); this.pop(this.r.evade); } }
    doPotion() {
      const b = this.battle; if (!b) return;
      if (b.usePotion()) { this.pop(this.r.potion); this.toast(b.hero.potions ? `Potion used (${b.hero.potions} left)` : 'Last potion used: find a chest for more'); }
      else if (b.hero.potions <= 0) { SS.Audio.sfx('back', { gap: 200 }); this.toast('No potions left: chests drop more mid-stage and before the boss'); }
    }
    potionGain() { if (this.el) { this.pop(this.r.potion); this.r.potion.classList.add('gain'); clearTimeout(this._pg); this._pg = setTimeout(() => this.r.potion.classList.remove('gain'), 900); } }
    pop(btn) { btn.classList.remove('fire'); void btn.offsetWidth; btn.classList.add('fire'); }

    // ---------------- called by battle ----------------
    banner(t1, t2, dur = 1.8) {
      const b = U.el('div', 'banner', `<div class="b1">${t1}</div>${t2 ? `<div class="b2">${t2}</div>` : ''}`);
      b.style.setProperty('--d', dur + 's');
      this.game.ui.appendChild(b); setTimeout(() => b.remove(), dur * 1000 + 50);
    }
    wave(i, n) {
      if (!this.el) return;
      this.r.wv.textContent = `WAVE ${i}/${n}`;
      this.r.pips.forEach((p, k) => { p.classList.toggle('on', k < i - 1); p.classList.toggle('cur', k === i - 1); });
      const wb = U.el('div', 'wavebanner', `WAVE ${i}${i === n ? ' <small>FINAL WAVE</small>' : ''}`);
      this.game.ui.appendChild(wb); setTimeout(() => wb.remove(), 1450);
    }
    waveClear(i, gold) {
      if (!this.el) return;
      this.r.pips[i - 1] && this.r.pips[i - 1].classList.add('on');
      this.toast(`Wave ${i} cleared! +${gold} gold`);
    }
    toast(msg, cls) { SS.UI.toast(msg, cls); }
    bossWarning(boss) {
      const w = U.el('div', 'warning', `<div class="stripe"></div><div class="w1">WARNING</div><div class="stripe"></div>`);
      this.game.ui.appendChild(w); setTimeout(() => w.remove(), 2300);
      if (this.el) { this.r.stage.style.display = 'none'; this.r.pips.forEach((p) => p.classList.add('on')); }
    }
    bossTitle(boss) {
      const tier = boss.info.tier === 'signature' ? 'World Guardian' : boss.info.tier === 'lieutenant' ? 'Lieutenant' : 'Champion';
      const t = U.el('div', 'bosstitle', `<div class="t1">${tier}</div><div class="t2">${U.esc(boss.name)}</div><div class="t3">${U.esc(boss.title || '')}${boss.D.intro ? ' — ' + U.esc(boss.D.intro) : ''}</div>`);
      this.game.ui.appendChild(t); setTimeout(() => t.remove(), 2700);
    }
    bossBar(boss) {
      if (!this.el) return;
      const r = this.r;
      r.boss.classList.add('on');
      r.bn.textContent = boss.name; r.bt.textContent = boss.title || '';
      r.bweak.textContent = boss.D.weakness ? `Weak to ${boss.D.weakness}${this.battle.hero.def0.element === boss.D.weakness ? ' — your element!' : ''}` : '';
      r.bbar.querySelectorAll('.tick').forEach((t) => t.remove());
      for (const p of boss.phases) { const t = U.el('div', 'tick'); t.style.left = p.at * 100 + '%'; r.bbar.appendChild(t); }
      this.bossLag = 1;
    }
    bossMove(name, isQte) {
      if (!this.el) return;
      const m = this.r.bmove;
      m.textContent = (isQte ? '⚠ ' : '') + name; m.className = 'move show' + (isQte ? ' qte' : '');
      clearTimeout(this._mt); this._mt = setTimeout(() => { m.textContent = ''; m.className = 'move'; }, 1800);
    }
    hint(kind, text) {
      if (!this.el || kind !== 'evade') return;
      const b = this.r.evade; if (this.battle.hero.evadeCd > 0) return;
      b.classList.add('hint');
      let t = b.querySelector('.hinttxt'); if (!t) { t = U.el('div', 'hinttxt'); b.appendChild(t); }
      t.textContent = text;
      clearTimeout(this._ht); this._ht = setTimeout(() => { b.classList.remove('hint'); t.remove(); }, 900);
    }
    bigText(text, color = '#fff', dur = 1.3) {
      const b = U.el('div', 'bigtext', text); b.style.color = color; b.style.setProperty('--d', dur + 's');
      this.game.ui.querySelectorAll('.bigtext').forEach((n) => n.remove());
      this.game.ui.appendChild(b); setTimeout(() => b.remove(), dur * 1000 + 50);
    }
    skillFlash(i) { if (this.el) this.pop(this.r.skills[i]); }
    hurt() {
      if (!this.el) return;
      const f = this.r.hurt; f.classList.add('on'); clearTimeout(this._hu); this._hu = setTimeout(() => f.classList.remove('on'), 60);
    }

    // per-frame refresh (cheap: only touches DOM when values change)
    update(b) {
      if (!this.el) return;
      const r = this.r; const h = b.hero; const L = this.last;
      const hpK = U.clamp(h.hp / h.maxHp, 0, 1);
      this.lagV = this.lagV > hpK ? Math.max(hpK, this.lagV - 0.006) : hpK;
      this.set('hp', hpK, () => { r.hp.style.transform = `scaleX(${hpK})`; r.hpt.textContent = `${U.fmt(Math.max(0, h.hp))} / ${U.fmt(h.maxHp)}`; r.heroBlock.classList.toggle('hpwarn', hpK < 0.3); });
      this.set('lag', Math.round(this.lagV * 200), () => r.lag.style.transform = `scaleX(${this.lagV})`);
      this.set('sh', Math.round(h.shield), () => r.sh.style.transform = `scaleX(${U.clamp(h.shield / h.maxHp, 0, 1)})`);
      const hs = SS.Profile.hero(b.heroId);
      const xk = hs.exp / SS.Profile.expToNext(hs.level);
      this.set('xp', Math.round(xk * 300), () => { r.xp.style.transform = `scaleX(${U.clamp(xk, 0, 1)})`; r.lv.textContent = 'Lv ' + hs.level; });
      this.set('gold', b.loot.gold, () => r.gold.textContent = U.fmt(b.loot.gold));
      // buffs
      const bk = h.buffs.map((x) => x.id + Math.ceil(x.t)).join(',');
      this.set('buffs', bk, () => {
        r.buffs.innerHTML = h.buffs.slice(0, 6).map((x) => `<i style="background-color:${x.aura || '#8af'};${x.icon ? `background-image:url(${SS.UI.imgSrc(x.icon)})` : ''}" data-t="${Math.ceil(x.t)}"></i>`).join('');
      });
      // skills
      const busy = b.mode === 'advance' || b.mode === 'intro' || b.mode === 'bossIntro' || b.qteActive;
      h.def0.skills.forEach((sk, i) => {
        const cd = h.skillCd[i]; const full = sk.cd * (1 - h.stats.cdr);
        const need = SS.SKILL_UNLOCK[i]; const lvLocked = hs.level < need;
        const key = Math.ceil(cd * 10) + (busy ? 'b' : '') + (lvLocked ? 'L' : '');
        this.set('sk' + i, key, () => {
          const btn = r.skills[i];
          btn.style.setProperty('--cd', cd > 0 && !lvLocked ? U.clamp(cd / full, 0, 1) : 0);
          btn.querySelector('.cdtxt').textContent = cd > 0 && !lvLocked ? (cd < 1 ? cd.toFixed(1) : Math.ceil(cd)) : '';
          btn.querySelector('.lk').textContent = lvLocked ? 'Lv ' + need : '';
          btn.title = lvLocked ? `${sk.name}: unlocks at hero Lv ${need}` : `${sk.name} (${KB.keyText(KB.skills[i])}): ${sk.desc}`;
          btn.classList.toggle('ready', cd <= 0 && !busy && !lvLocked);
          btn.classList.toggle('locked', busy || lvLocked);
          btn.classList.toggle('lvlock', lvLocked);
          if (!lvLocked && this.last['was' + i]) { this.pop(btn); this.toast(`New skill unlocked: ${sk.name}!`); }
          this.last['was' + i] = lvLocked;
        });
      });
      const ecd = Math.max(0, h.evadeCd);
      this.set('ev', Math.ceil(ecd * 10), () => {
        r.evade.style.setProperty('--cd', ecd > 0 ? ecd / h.evadeMax : 0);
        r.evade.querySelector('.cdtxt').textContent = ecd > 0 ? Math.ceil(ecd) : '';
      });
      this.set('pot', h.potions + (h.hp >= h.maxHp ? 'f' : ''), () => {
        r.pn.textContent = h.potions > 0 ? h.potions : '0'; r.potion.classList.toggle('locked', h.potions <= 0); r.potion.classList.toggle('empty', h.potions <= 0);
        r.potion.title = h.potions > 0 ? `Potion x${h.potions}: each heals ${U.pct(h.stats.potionHeal)} HP (${KB.keyText(KB.potion)})` : 'No potions left: chests drop more mid-stage and before the boss';
      });
      // enemies left
      if (b.mode === 'wave' || b.mode === 'cleared') {
        const n = b.enemyList.filter((e) => !e.dead).length;
        this.set('left', n, () => r.left.textContent = n ? `${n} enem${n === 1 ? 'y' : 'ies'} remaining` : 'Wave clear!');
      }
      // boss
      if (b.boss && r.boss.classList.contains('on')) {
        const bo = b.boss; const k = U.clamp(bo.hp / bo.maxHp, 0, 1);
        this.bossLag = this.bossLag > k ? Math.max(k, this.bossLag - 0.004) : k;
        this.set('bhp', Math.round(k * 1000), () => { r.bhp.style.transform = `scaleX(${k})`; r.bhpt.textContent = `${U.fmt(Math.max(0, bo.hp))} / ${U.fmt(bo.maxHp)}${bo.breakT > 0 ? ' · BROKEN' : ''}`; });
        this.set('blag', Math.round(this.bossLag * 500), () => r.blag.style.transform = `scaleX(${this.bossLag})`);
        if (bo.dead) r.boss.classList.remove('on');
      }
    }
    set(k, v, fn) { if (this.last[k] !== v) { this.last[k] = v; fn(); } }
  }
  SS.HUD = HUD;
})();
