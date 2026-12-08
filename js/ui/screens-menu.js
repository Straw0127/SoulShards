// SOULSHARD — Main Menu, Settings and Character Selection screens.
(function () {
  const SS = window.SS;
  const U = SS.U;
  const S = SS.Screens;

  // ---------------------------------------------------------------- MAIN MENU
  S.menu = {
    cls: 'mainmenu',
    scene: () => ({ world: SS.Profile.data.progress.unlockedWorld, heroes: ['knight', 'swordsman', 'mage', 'archer', 'berserker'], pan: 12, zoom: 1.12, lineX: 110 }),
    build(el, p, inst, game) {
      const UI = SS.UI; const d = SS.Profile.data;
      const hasRun = !!d.selectedHero;
      const cleared = d.stats.stagesCleared;
      el.innerHTML = `
        <div class="left">
          <div class="logo"><img class="shard" src="${UI.imgSrc('item/soulshard')}" alt=""><h1>SOULSHARD</h1><div class="sub">SHATTERED SKY CHRONICLE</div></div>
          <div class="menu-btns">
            <button class="btn primary big" data-a="play">${hasRun ? 'Continue' : 'New Journey'}</button>
            <button class="btn" data-a="heroes">Heroes</button>
            <button class="btn" data-a="inventory">Armory</button>
            <button class="btn" data-a="howto">How to Play</button>
            <button class="btn ghost" data-a="settings">Settings</button>
          </div>
          ${hasRun ? `<div class="save-info">${SS.HERO_BY_ID[d.selectedHero].name} · ${cleared} stages cleared · ${d.stats.bossKills} bosses slain</div>` : ''}
        </div>
        <div class="foot">v1.0 · ${SS.WORLDS.length} worlds · ${SS.WORLDS.length * 20} stages · ${SS.HEROES.length} heroes</div>`;
      el.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
        const a = b.dataset.a;
        SS.Audio.unlock();
        if (a === 'play') UI.show(hasRun ? 'worlds' : 'heroes', hasRun ? {} : { first: true });
        else if (a === 'howto') S.howto.open();
        else UI.show(a);
      });
      SS.Audio.playMusic('menu', SS.MUSIC.menu);
    },
  };

  S.howto = {
    open() {
      const body = U.el('div', 'scroll');
      body.style.maxHeight = '16em';
      body.innerHTML = `<p><b class="gold-t">Move:</b> drag the joystick (lower left of the screen) or use <b>WASD / arrow keys</b>. Enemies come from the front <b>and from behind</b>, so watch both sides.</p>
        <p><b class="gold-t">Basic attack (J / Space, or the big button):</b> hold it to keep attacking the nearest enemy. Melee heroes lunge a short way to reach targets, and ranged heroes fire at the closest one.</p>
        <p><b class="gold-t">AUTO (T):</b> switch on auto battle and your hero moves and attacks on their own, while you focus on skills. The joystick still overrides movement.</p>
        <p><b class="gold-t">Skills (1 / 2 / 3 or U / I / O):</b> every hero starts with one skill. The second unlocks at <b>hero Lv 5</b> and the third at <b>Lv 10</b>. Save burst skills for elites and bosses, and time defensive skills against telegraphed attacks.</p>
        <p><b class="gold-t">Evade (K / Shift):</b> a short invulnerable dash in the direction you are pushing. Evading just before a hit lands is a <b>Perfect Evade</b>, which gives bonus crit and attack speed. Red ground markings show where attacks will land.</p>
        <p><b class="gold-t">Heroes:</b> your first hero is free. Unlock more in the Heroes screen with gold (rare and legendary heroes also cost soulshards).</p>
        <p><b class="gold-t">Potions (R):</b> each restores 50% HP. You start every stage with <b>1</b>. A <b>treasure chest</b> appears halfway through the waves and another right before the boss, each holding one more potion, so you can carry up to <b>3</b>. Walk over a chest to open it (it also opens by itself after a moment). The number under the potion button shows how many you have left.</p>
        <p><b class="gold-t">Boss duels:</b> after the last wave the fight moves to a side-view duel. Signature boss attacks trigger quick-time events: tap rapidly, hold, hit the rhythm, swipe, tap targets, stop the needle or repeat a sequence. Succeed to counter, parry or break the boss. Fail and you take heavy damage.</p>
        <p><b class="gold-t">Progression:</b> earn gold, ore and soulshards. Upgrade weapons in the Forge, equip armor and charms, and spend talent points from level-ups. Each hero levels separately.</p>
        <p><b class="gold-t">Stars:</b> 1 for clearing, 1 for finishing above 50% HP, 1 for failing no QTEs.</p>`;
      SS.UI.modal('How to Play', body, [{ label: 'Got it', cls: 'primary' }]);
    },
  };

  // ---------------------------------------------------------------- SETTINGS
  S.settings = {
    cls: 'settings screen dim',
    scene: () => ({ world: 4, heroes: [], pan: 6, dim: 0.2 }),
    build(el, p, inst, game) {
      const UI = SS.UI; const st = game.settings;
      UI.topbar(el, { back: true, title: 'SETTINGS' });
      const box = U.el('div', 'panel box scroll');
      box.innerHTML = `<div class="panel-title">Options</div>`;
      const row = (label, ctl) => { const r = U.el('div', 'set-row', `<span>${label}</span>`); r.appendChild(ctl); box.appendChild(r); return r; };
      const slider = (key) => {
        const i = U.el('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = 0.05; i.value = st[key];
        i.oninput = () => { st[key] = +i.value; game.applySettings(); };
        i.onchange = () => { if (key === 'sfx') SS.Audio.sfx('coin'); };
        return i;
      };
      const toggle = (key, after) => {
        const t = U.el('div', 'toggle' + (st[key] ? ' on' : ''));
        t.onclick = () => { st[key] = !st[key]; t.classList.toggle('on', st[key]); game.applySettings(); after && after(); };
        return t;
      };
      row('Music volume', slider('music'));
      row('Sound effects', slider('sfx'));
      row('Auto battle (hero moves and attacks alone)', toggle('autoBattle'));
      row('Screen shake', toggle('shake'));
      row('Damage numbers', toggle('dmgNumbers'));
      row('Flashing effects', toggle('flashes'));
      row('Show FPS', toggle('showFps'));
      const seg = U.el('div', 'seg');
      for (const q of ['high', 'low']) {
        const b = U.el('button', 'btn small ' + (st.quality === q ? 'primary' : 'ghost'), q === 'high' ? 'High (lighting, 2x)' : 'Performance');
        b.onclick = () => { st.quality = q; game.applySettings(); seg.querySelectorAll('.btn').forEach((x) => x.className = 'btn small ghost'); b.className = 'btn small primary'; };
        seg.appendChild(b);
      }
      row('Graphics quality', seg);
      const acts = U.el('div', 'seg');
      const unlock = U.el('button', 'btn small shard', 'Unlock all worlds');
      unlock.onclick = () => UI.confirm('Unlock all worlds?', 'This is a testing option. It unlocks the first stage of every world without clearing the earlier ones. It does not give gear or levels, so later worlds will be very hard.', () => {
        SS.Profile.data.progress.unlockedWorld = SS.WORLDS.length - 1; SS.Profile.save(); UI.toast('All worlds unlocked');
      }, 'Unlock');
      const reset = U.el('button', 'btn small danger', 'Reset progress');
      reset.onclick = () => UI.confirm('Erase all progress?', 'This permanently deletes every hero level, item, currency and cleared stage on this device. It cannot be undone.', () => {
        SS.Save.wipe(); SS.Profile.fresh(); SS.Profile.save(); UI.history = []; UI.show('menu', {}, { noHistory: true }); UI.toast('Progress reset');
      }, 'Erase everything', 'danger');
      acts.appendChild(unlock); acts.appendChild(reset);
      row('Data', acts);
      const d = SS.Profile.data.stats;
      box.insertAdjacentHTML('beforeend', `<div class="set-row"><span>Statistics</span><span class="muted">${d.kills} kills · ${d.bossKills} bosses · QTE ${d.qteTotal ? Math.round(d.qteOk / d.qteTotal * 100) : 0}% · ${d.stagesCleared} clears</span></div>
        <div class="help-keys">Keys: WASD / arrows move · J / Space attack · 1/2/3 or U/I/O skills · K / Shift evade · R potion · T auto · Esc pause · QTE: Space / arrows / 1-4</div>`);
      el.appendChild(box);
      inst.onLeave = () => SS.Save.saveSettings(st);
    },
  };

  // ---------------------------------------------------------------- HERO SELECT
  S.heroes = {
    cls: 'heroselect',
    scene: () => ({ world: 0, heroes: [], pan: 4, dim: 0.5 }),
    build(el, p, inst, game) {
      const UI = SS.UI; const P = SS.Profile;
      let sel = p.sel || P.data.selectedHero || SS.HEROES[0].id;
      const firstPick = !(P.data.unlockedHeroes || []).length;
      UI.topbar(el, { back: !p.first && !firstPick, title: firstPick ? 'CHOOSE YOUR FIRST HERO' : 'HEROES' });
      const grid = U.el('div', 'hero-grid panel');
      grid.innerHTML = `<div class="panel-title">${firstPick ? 'Your first hero is free' : `Roster · ${P.data.unlockedHeroes.length}/${SS.HEROES.length} owned`}</div>`;
      const detail = U.el('div', 'hero-detail panel gold');
      el.appendChild(grid); el.appendChild(detail);
      const cards = {};
      for (const H of SS.HEROES) {
        const owned = P.isHeroUnlocked(H.id);
        const price = P.heroPrice(H.id);
        const tag = owned ? `<b class="lv">${P.hero(H.id).level}</b>` : firstPick ? '<b class="price free">FREE</b>'
          : `<b class="price">🔒 ${U.fmt(price.gold)}${price.shards ? ' +' + price.shards + '◆' : ''}</b>`;
        const c = U.el('div', 'hero-card' + (owned ? '' : ' locked') + ' tier' + H.tier, `<img src="${UI.imgSrc('portrait/' + H.id)}" alt=""><span style="color:${H.color}">${H.name.split(' ')[0]}</span>${tag}`);
        c.onclick = () => { sel = H.id; render(); };
        grid.appendChild(c); cards[H.id] = c;
      }
      const render = () => {
        for (const [id, c] of Object.entries(cards)) c.classList.toggle('sel', id === sel);
        const H = SS.HERO_BY_ID[sel]; const s = P.stats(sel); const hs = P.hero(sel);
        const owned = P.isHeroUnlocked(sel); const price = P.heroPrice(sel); const can = P.canUnlockHero(sel);
        const priceTxt = `${UI.money('gold', price.gold)}${price.shards ? ' ' + UI.money('shards', price.shards) : ''}`;
        const actions = owned
          ? `<button class="btn" data-a="gear">Gear &amp; Talents</button><button class="btn primary" data-a="go">${P.data.selectedHero === sel ? 'Fight with ' + H.name.split(' ')[0] : 'Select Hero'}</button>`
          : firstPick ? `<button class="btn primary" data-a="buy">Choose ${H.name.split(' ')[0]} (free)</button>`
          : `<span class="why">${can.ok ? '' : can.why}</span><button class="btn ${can.ok ? 'primary' : ''}" data-a="buy" ${can.ok ? '' : 'disabled'}>Unlock · ${priceTxt}</button>`;
        detail.innerHTML = `<div class="panel-title">${H.cls}</div>
          <div class="art"><div class="frame"><img src="${UI.imgSrc('portrait/' + H.id)}" alt=""></div><img class="sprite" src="${UI.imgSrc('char/' + H.id)}" alt=""></div>
          <div class="info scroll">
            <h2 style="color:${H.color}">${H.name}</h2>
            <div class="ttl">${H.title} · ${owned ? `Lv ${hs.level} · ${UI.money('power', P.power(sel))}` : `<span class="tier t${H.tier}">${SS.HERO_TIER_NAMES[H.tier]} hero</span>`}</div>
            <div class="tags"><span class="chip">${H.role}</span><span class="chip">${H.range > 60 ? 'Ranged' : 'Melee'}</span><span class="chip">${H.element}</span>
              ${H.weapons.map((w, i) => `<span class="chip" style="${i === 0 ? 'color:var(--gold2)' : ''}">${SS.WEAPON_CLASSES[w].name}${i === 0 ? ' ★' : ''}</span>`).join('')}</div>
            <div class="lore">${H.lore}</div>
            <div class="sw"><b>▲</b> ${H.strengths}<br><b class="w">▼</b> ${H.weaknesses}</div>
            <div class="stats-mini">${UI.statRow('ATK', U.fmt(s.atk))}${UI.statRow('HP', U.fmt(s.hp))}${UI.statRow('DEF', U.fmt(s.def))}${UI.statRow('SPD', s.aspd.toFixed(2))}${UI.statRow('CRIT', U.pct(s.crit))}${UI.statRow('RANGE', s.range)}</div>
            <div class="skill-list">${H.skills.map((sk, i) => { const need = SS.SKILL_UNLOCK[i]; const lk = hs.level < need; return `<div class="skill-row${lk ? ' locked' : ''}"><div class="skill-ico" style="outline-color:${sk.color}"><img src="${UI.imgSrc(sk.icon)}" alt=""></div>
              <div><div class="t">${i + 1}. ${sk.name}<i>${sk.cd}s cooldown${sk.power ? ' · ' + Math.round(sk.power * 100 * (sk.hits || 1)) + '% dmg' : ''}</i>${lk ? `<i class="lockt">🔒 Lv ${need}</i>` : ''}${SS.KEYBINDS.chip(SS.KEYBINDS.skills[i])}</div><div class="d">${sk.desc}</div></div></div>`; }).join('')}
              <div class="skill-row basic"><div class="skill-ico"><img src="${UI.imgSrc('fx/b_39')}" alt=""></div><div><div class="t">Basic attack<i>hold to keep attacking</i>${SS.KEYBINDS.chip(SS.KEYBINDS.attack)}</div><div class="d">Evade ${SS.KEYBINDS.chip(SS.KEYBINDS.evade)} · Potion ${SS.KEYBINDS.chip(SS.KEYBINDS.potion)} · Move ${SS.KEYBINDS.chip(SS.KEYBINDS.move)} · Auto ${SS.KEYBINDS.chip(SS.KEYBINDS.auto)}</div></div></div></div>
            <div class="actions">${actions}</div>
          </div>`;
        const go = detail.querySelector('[data-a=go]');
        if (go) go.onclick = () => {
          P.data.selectedHero = sel; P.save();
          SS.Audio.sfx('equip');
          UI.show('worlds');
        };
        const gear = detail.querySelector('[data-a=gear]');
        if (gear) gear.onclick = () => { P.data.selectedHero = sel; P.save(); UI.show('hero', { heroId: sel }); };
        const buy = detail.querySelector('[data-a=buy]');
        if (buy) buy.onclick = () => {
          const doBuy = () => {
            if (!P.unlockHero(sel)) { UI.toast(P.canUnlockHero(sel).why || 'Cannot unlock'); return; }
            P.data.selectedHero = sel; P.save();
            SS.Audio.sfx('levelup'); UI.toast(`${H.name} joined your party!`, 'gold');
            if (firstPick) UI.show('worlds', {}, { noHistory: true });
            else { p.sel = sel; UI.refresh(); }
          };
          if (firstPick) doBuy();
          else UI.confirm(`Unlock ${H.name}?`, `${H.name} joins your roster with a starter ${SS.WEAPON_CLASSES[H.weapons[0]].name}. Cost: ${U.fmt(price.gold)} gold${price.shards ? ' and ' + price.shards + ' soulshards' : ''}.`, doBuy, 'Unlock');
        };
      };
      render();
    },
  };
})();
