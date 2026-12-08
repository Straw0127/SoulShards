// SOULSHARD — UI core: screen manager, shared widgets (top bar, item slots, item cards, stat rows),
// modals, toasts and tooltips. Screens register themselves in SS.Screens and are pure DOM over the
// canvas; the canvas behind them shows the animated menu scene.
(function () {
  const SS = window.SS;
  const U = SS.U;
  SS.Screens = SS.Screens || {};

  const STAT_LABEL = {
    atk: 'Attack', hp: 'Max HP', def: 'Defense', aspd: 'Attack Speed', crit: 'Crit Chance', critDmg: 'Crit Damage',
    skillDmg: 'Skill Damage', cdr: 'Cooldown Reduction', hpPct: 'Max HP %', skill: 'Skill Damage',
  };
  const PCT = new Set(['crit', 'critDmg', 'skillDmg', 'cdr', 'hpPct', 'skill', 'lifesteal', 'execute', 'bossDmg', 'elemDmg', 'weakDmg', 'qteTime', 'counterDmg', 'resetChance', 'waveHeal', 'evadeCdr', 'killHaste', 'goldFind']);

  const UI = (SS.UI = {
    root: null, game: null, cur: null, curName: null, history: [],
    init(game, root) {
      this.root = root; this.game = game;
      this.toastBox = U.el('div', 'toastbox');
      root.appendChild(this.toastBox);
      // global click sound for buttons
      root.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.btn, .tab, .hero-card, .world-card, .node, .itemslot, .tnode, .toggle');
        if (b && !b.disabled) SS.Audio.sfx(b.classList.contains('ghost') || b.dataset.back ? 'back' : 'click', { gap: 40 });
      });
    },
    // Show a registered screen. params are passed to its build().
    show(name, params = {}, opts = {}) {
      const S = SS.Screens[name];
      if (!S) { console.warn('No screen', name); return; }
      if (this.cur) { this.cur.onLeave && this.cur.onLeave(); this.cur.el.remove(); }
      if (!opts.noHistory && this.curName && this.curName !== name) this.history.push({ name: this.curName, params: this.curParams });
      if (this.history.length > 12) this.history.shift();
      const el = U.el('div', 'screen ' + (S.cls || name));
      const inst = { el, name, params, onLeave: null, refresh: null };
      this.cur = inst; this.curName = name; this.curParams = params;
      S.build(el, params, inst, this.game);
      this.root.insertBefore(el, this.toastBox);
      if (S.scene) this.game.setMenuScene(S.scene(params));
      return inst;
    },
    back(fallback = 'worlds') {
      const h = this.history.pop();
      if (h) this.show(h.name, h.params, { noHistory: true }); else this.show(fallback, {}, { noHistory: true });
    },
    refresh() { if (this.cur) this.show(this.curName, this.curParams, { noHistory: true }); },
    hide() { if (this.cur) { this.cur.onLeave && this.cur.onLeave(); this.cur.el.remove(); this.cur = null; this.curName = null; } },

    toast(msg, cls = '') {
      const t = U.el('div', 'toast ' + cls, msg);
      if (/^r\d$/.test(cls)) t.classList.add('rar' + cls[1]), t.style.borderColor = SS.RARITIES[+cls[1]].color;
      this.toastBox.appendChild(t);
      while (this.toastBox.children.length > 4) this.toastBox.firstChild.remove();
      setTimeout(() => t.remove(), 2300);
    },
    modal(title, body, buttons = [{ label: 'OK' }]) {
      const bg = U.el('div', 'modal-bg');
      const m = U.el('div', 'modal panel gold');
      m.innerHTML = `<h3>${title}</h3>`;
      if (typeof body === 'string') m.appendChild(U.el('p', '', body)); else if (body) m.appendChild(body);
      const row = U.el('div', 'row');
      for (const b of buttons) {
        const btn = U.el('button', 'btn ' + (b.cls || ''), b.label);
        btn.onclick = () => { if (b.onClick && b.onClick() === false) return; bg.remove(); };
        row.appendChild(btn);
      }
      m.appendChild(row); bg.appendChild(m);
      bg.addEventListener('pointerdown', (e) => { if (e.target === bg && buttons.length === 1) bg.remove(); });
      this.root.appendChild(bg);
      return bg;
    },
    confirm(title, text, onYes, yesLabel = 'Confirm', cls = 'primary') {
      return this.modal(title, text, [{ label: 'Cancel', cls: 'ghost' }, { label: yesLabel, cls, onClick: onYes }]);
    },

    // ---------------- widgets ----------------
    money(kind, n) {
      const icon = { gold: 'item/gold', ore: 'item/ore', shards: 'item/soulshard', power: 'icon/icon_03' }[kind];
      return `<span class="cur ${kind}"><img src="${SS.Assets.src(icon)}" alt="">${U.fmt(n)}</span>`;
    },
    img(key, cls = '') { return `<img class="${cls}" src="${SS.Assets.src(key) || SS.Assets.get(key).toDataURL?.() || ''}" alt="">`; },
    imgSrc(key) {
      const s = SS.Assets.src(key);
      if (s) return s;
      const im = SS.Assets.get(key);
      return im.toDataURL ? im.toDataURL() : '';
    },
    // Hub top bar: selected hero, currencies, nav buttons
    topbar(el, opts = {}) {
      const P = SS.Profile; const d = P.data;
      const hid = d.selectedHero || SS.HEROES[0].id;
      const H = SS.HERO_BY_ID[hid]; const hs = P.hero(hid);
      const bar = U.el('div', 'topbar');
      bar.innerHTML = `
        <div class="who" data-go="hero"><img src="${this.imgSrc('portrait/' + hid)}" alt="">
          <div><div class="n">${H.name}</div><div class="l">Lv ${hs.level} · ${this.money('power', P.power(hid))}</div></div></div>
        ${opts.back ? '<button class="btn ghost small" data-back="1">◀ Back</button>' : ''}
        <div class="spacer"></div>
        ${this.money('gold', d.gold)} ${this.money('ore', d.ore)} ${this.money('shards', d.shards)}
        <button class="btn small" data-go="heroes" title="Heroes">Heroes</button>
        <button class="btn small" data-go="hero" title="Hero">Gear</button>
        <button class="btn small" data-go="inventory" title="Inventory">Bag</button>
        <button class="btn small iconbtn ghost" data-go="settings" title="Settings">⚙</button>
        <button class="btn small iconbtn ghost" data-go="menu" title="Main menu">⌂</button>`;
      bar.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => this.show(b.dataset.go, b.dataset.go === 'hero' ? { heroId: hid } : {}));
      const bk = bar.querySelector('[data-back]'); if (bk) bk.onclick = () => (opts.onBack ? opts.onBack() : this.back());
      el.appendChild(bar);
      if (opts.title) bar.insertBefore(U.el('div', 'screen-title', opts.title), bar.querySelector('.spacer'));
      return bar;
    },
    itemSlot(it, o = {}) {
      const s = U.el('div', 'itemslot');
      if (!it) { s.classList.add('empty'); s.innerHTML = o.emptyIcon ? `<img src="${this.imgSrc(o.emptyIcon)}" style="opacity:.3">` : ''; return s; }
      s.classList.add('rb' + it.rarity, 'r' + it.rarity);
      if (it.plus >= 10) s.classList.add('glow');
      s.innerHTML = `<img src="${this.imgSrc(it.icon)}" alt="">${it.plus ? `<span class="plus">+${it.plus}</span>` : ''}`;
      const owner = SS.Profile.equippedBy(it.uid);
      if (owner && o.showEq !== false) s.insertAdjacentHTML('beforeend', `<span class="eq">${owner === o.heroId ? 'E' : SS.HERO_BY_ID[owner].name.split(' ')[0]}</span>`);
      if (o.onClick) s.onclick = () => o.onClick(it, s);
      s.dataset.uid = it.uid;
      return s;
    },
    // Display-ready list of [label, valueNumber, key] for an item
    itemLines(it) {
      if (!it) return [];
      const s = SS.Items.stats(it); const out = [];
      if (it.type === 'weapon') {
        out.push(['Attack', s.atk * 2.2, 'atk'], ['Speed', s.aspd, 'aspd'], ['Crit', s.crit, 'crit']);
        if (s.critDmg) out.push(['Crit Dmg', s.critDmg, 'critDmg']);
        if (s.skill) out.push(['Skill Dmg', s.skill, 'skill']);
      } else if (it.type === 'armor') out.push(['Max HP', s.hp, 'hp'], ['Defense', s.def, 'def']);
      else for (const [k, v] of Object.entries(s)) out.push([STAT_LABEL[k] || k, v, k]);
      return out;
    },
    fmtStat(k, v) {
      if (PCT.has(k)) return (v >= 0 ? '' : '-') + U.pct(Math.abs(v), Math.abs(v) < 0.1 ? 1 : 0);
      if (k === 'aspd') return v.toFixed(2) + (v < 5 ? '/s' : '');
      return U.fmt(Math.round(v));
    },
    // Item card with optional comparison against another item of the same slot
    itemCard(it, cmp, heroId) {
      const card = U.el('div', 'item-card panel');
      if (!it) { card.innerHTML = '<div class="muted center" style="font-size:.6em;margin:auto">Select an item</div>'; return card; }
      const R = SS.RARITIES[it.rarity];
      const sub = it.type === 'weapon' ? SS.WEAPON_CLASSES[it.cls].name : it.type === 'armor' ? 'Armor' : 'Charm';
      const hd = U.el('div', 'hd'); hd.appendChild(this.itemSlot(it, { heroId }));
      hd.insertAdjacentHTML('beforeend', `<div><div class="nm rar${it.rarity}">${U.esc(it.name)}${it.plus ? ' +' + it.plus : ''}</div>
        <div class="sub">${R.name} ${sub} · iLv ${it.ilvl} · +${it.plus}/${R.maxPlus}</div></div>`);
      card.appendChild(hd);
      const cl = cmp && cmp.uid !== it.uid ? this.itemLines(cmp) : null;
      for (const [label, v, k] of this.itemLines(it)) {
        let diff = '';
        if (cl) {
          const o = cl.find((x) => x[2] === k); const ov = o ? o[1] : 0; const dv = v - ov;
          if (Math.abs(dv) > 1e-4) diff = ` <span class="${dv > 0 ? 'up' : 'down'}">${dv > 0 ? '▲' : '▼'}${this.fmtStat(k, Math.abs(dv))}</span>`;
        }
        card.insertAdjacentHTML('beforeend', `<div class="stat-row"><span>${label}</span><b>${this.fmtStat(k, v)}${diff}</b></div>`);
      }
      for (const a of it.affixes) { const A = SS.AFFIXES[a.k]; card.insertAdjacentHTML('beforeend', `<div class="affix" style="color:${A.color}">◆ ${A.name}: ${A.desc(a.v * (1 + it.plus * 0.02))}</div>`); }
      if (it.type === 'weapon' && heroId) {
        const H = SS.HERO_BY_ID[heroId];
        if (!H.weapons.includes(it.cls)) card.insertAdjacentHTML('beforeend', `<div class="affix" style="color:var(--red)">✖ ${H.name.split(' ')[0]} cannot wield ${sub}s</div>`);
        else if (H.weapons[0] === it.cls) card.insertAdjacentHTML('beforeend', `<div class="affix" style="color:var(--green)">★ Mastery: +15% weapon attack</div>`);
      }
      return card;
    },
    statRow(label, val, cls = '') { return `<div class="stat-row ${cls}"><span>${label}</span><b>${val}</b></div>`; },
    heroStatRows(heroId) {
      const s = SS.Profile.stats(heroId);
      return [
        ['Attack', U.fmt(s.atk)], ['Max HP', U.fmt(s.hp)], ['Defense', U.fmt(s.def)], ['Attack Speed', s.aspd.toFixed(2) + '/s'],
        ['Crit Chance', U.pct(s.crit)], ['Crit Damage', U.pct(s.critDmg)], ['Skill Damage', '+' + U.pct(s.skillDmg)], ['Cooldown Red.', U.pct(s.cdr)],
        ['Lifesteal', U.pct(s.lifesteal, 1)], ['Boss Damage', '+' + U.pct(s.bossDmg)], ['Wave Heal', U.pct(s.waveHeal)], ['Potion heal', U.pct(s.potionHeal) + ' (1 + chests)'],
        ['Range', s.range > 60 ? 'Long (' + s.range + ')' : 'Melee (' + s.range + ')'], ['QTE Time', '+' + U.pct(s.qteTime)],
      ];
    },
    STAT_LABEL, PCT,
  });
})();
