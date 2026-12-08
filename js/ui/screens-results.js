// SOULSHARD — Rewards / defeat screen after a stage, and the in-battle pause overlay.
(function () {
  const SS = window.SS;
  const U = SS.U;
  const S = SS.Screens;

  const TIPS = [
    'Upgrade your weapon in the Forge. It is the biggest single power boost.',
    'Spend talent points: Bulwark keeps you alive, Might ends fights faster.',
    'Evade just before a red marking fills for a Perfect Evade and bonus crits.',
    'Save your strongest skill for the boss duel. Counters after a QTE hit hard.',
    'Replay earlier stages to farm gold, ore and gear drops.',
    'Equip armor and a charm. Empty slots are wasted power.',
    'Battle Instinct in the Mastery tree gives you more time on quick-time events.',
    'Elites drop ore and sometimes gear. Focus them with your skills.',
  ];

  S.results = {
    cls: 'results',
    scene: (p) => ({ world: p.result.stage.wi, featured: p.result.heroId, featuredX: -150, pan: 0, dim: 0.35 }),
    build(el, p, inst, game) {
      const UI = SS.UI; const P = SS.Profile; const r = p.result; const st = r.stage;
      const box = U.el('div', 'box panel gold');
      const time = `${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, '0')}`;
      box.innerHTML = `<div class="panel-title">Stage ${st.wi + 1}-${st.li + 1} · ${st.world.name}</div>
        <h1 class="${r.win ? 'win' : 'lose'}">${r.win ? 'VICTORY' : 'DEFEAT'}</h1>
        ${r.win ? `<div class="starsrow">${[0, 1, 2].map((i) => `<span class="${i < r.stars ? 'on' : ''}" style="animation-delay:${0.3 + i * 0.25}s">★</span>`).join('')}</div>` : ''}
        ${r.win && r.first ? '<div class="gold-t" style="font-size:.6em">First clear!</div>' : ''}
        <div class="rew">${UI.money('gold', r.gold)} ${UI.money('ore', r.ore)} ${r.shards ? UI.money('shards', r.shards) : ''} <span class="cur" style="color:#80ffb0">+${U.fmt(r.exp)} EXP</span></div>
        <div class="drops"></div>
        ${r.levelUps.length ? `<div class="lvup">LEVEL UP! ${SS.HERO_BY_ID[r.heroId].name} is now Lv ${r.levelUps[r.levelUps.length - 1].level} (+${r.levelUps.length} talent point${r.levelUps.length > 1 ? 's' : ''})</div>` : ''}
        ${r.levelUps.map((u) => SS.SKILL_UNLOCK.indexOf(u.level)).filter((i) => i > 0).map((i) => { const sk = SS.HERO_BY_ID[r.heroId].skills[i]; return `<div class="lvup" style="color:${sk.color}">NEW SKILL: ${sk.name}</div>`; }).join('')}
        <div class="tally"><span>⚔ ${r.tally.kills} kills</span><span>QTE ${r.tally.qteOk}/${r.tally.qteTotal}</span><span>Perfect evades ${r.tally.perfectEvades}</span><span>⏱ ${time}</span>${r.win ? `<span>HP left ${Math.round(r.hpPct * 100)}%</span>` : ''}</div>
        ${r.win ? '' : `<div class="tip">${U.pick(TIPS)}</div>`}
        <div class="acts"></div>`;
      const drops = box.querySelector('.drops');
      (r.items || []).forEach((it, i) => {
        const s = UI.itemSlot(it, { heroId: r.heroId, onClick: () => {
          const card = UI.itemCard(it, P.equipped(r.heroId)[it.type], r.heroId);
          UI.modal('New item', card, [{ label: 'Close', cls: 'ghost' }, { label: 'Equip', cls: 'primary', onClick: () => { const q = P.equip(r.heroId, it); UI.toast(q.ok ? 'Equipped ' + it.name : q.msg); } }]);
        } });
        s.style.animationDelay = 0.6 + i * 0.15 + 's';
        drops.appendChild(s);
      });
      const acts = box.querySelector('.acts');
      const add = (label, cls, fn) => { const b = U.el('button', 'btn ' + cls, label); b.onclick = fn; acts.appendChild(b); return b; };
      add('World Map', 'ghost', () => UI.show('levels', { wi: st.wi, li: st.li }, { noHistory: true }));
      add('Gear', '', () => UI.show('hero', { heroId: r.heroId, tab: r.levelUps.length ? 'talents' : 'equip' }));
      add('Retry', '', () => game.startBattle(r.heroId, st.wi, st.li));
      if (r.win) {
        const nx = P.nextLevel(st.wi, st.li);
        if (nx && P.isUnlocked(nx[0], nx[1])) add('Next Stage ▶', 'primary', () => game.startBattle(r.heroId, nx[0], nx[1]));
        else if (!nx) box.insertAdjacentHTML('beforeend', '<div class="gold-t" style="font-size:.7em">You have conquered Pandemonium. The sky is whole again.</div>');
        if (st.li === 19 && nx) box.insertAdjacentHTML('beforeend', `<div class="lvup">New world unlocked: ${SS.WORLDS[nx[0]].name}!</div>`);
      }
      el.appendChild(box);
      if (r.win) setTimeout(() => SS.Audio.playMusic('victory', SS.MUSIC.victory), 300);
    },
  };

  // ---------------------------------------------------------------- PAUSE (overlay while in battle)
  S.pause = {
    open(game) {
      const UI = SS.UI; const b = game.battle; const st = b.stage;
      const ov = U.el('div', 'screen pause dim');
      const box = U.el('div', 'box panel gold');
      box.innerHTML = `<h2>PAUSED</h2>
        <div class="center muted" style="font-size:.55em;margin-bottom:.4em">${st.world.name} · Stage ${st.wi + 1}-${st.li + 1} · ${b.mode === 'boss' ? 'Boss duel' : 'Wave ' + (b.waveIdx + 1) + '/' + st.waves.length}</div>`;
      const add = (label, cls, fn) => { const x = U.el('button', 'btn ' + cls, label); x.onclick = fn; box.appendChild(x); };
      add('Resume', 'primary', () => game.resume());
      add('Restart stage', '', () => UI.confirm('Restart?', 'Progress in this stage will be lost.', () => { game.resume(); game.startBattle(b.heroId, st.wi, st.li); }));
      const s = game.settings;
      const tg = (label, key) => add(`${label}: ${s[key] ? 'On' : 'Off'}`, 'ghost small', function () { s[key] = !s[key]; game.applySettings(); SS.Save.saveSettings(s); this.textContent = `${label}: ${s[key] ? 'On' : 'Off'}`; });
      tg('Screen shake', 'shake'); tg('Damage numbers', 'dmgNumbers');
      add(`Music: ${Math.round(s.music * 100)}%`, 'ghost small', function () { s.music = s.music > 0 ? 0 : 0.5; game.applySettings(); SS.Save.saveSettings(s); this.textContent = `Music: ${Math.round(s.music * 100)}%`; });
      add('Abandon stage', 'danger', () => UI.confirm('Abandon stage?', 'You keep half of the gold and ore collected so far. EXP already earned is kept.', () => { game.resume(); b.finish(false); }, 'Abandon', 'danger'));
      box.insertAdjacentHTML('beforeend', '<div class="help-keys">1/2/3 or Q/W/E: skills · Space: evade · R: potion · Esc: pause</div>');
      ov.appendChild(box);
      game.ui.appendChild(ov);
      return ov;
    },
  };
})();
