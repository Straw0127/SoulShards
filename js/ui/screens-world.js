// SOULSHARD — World Selection and Level Selection screens.
(function () {
  const SS = window.SS;
  const U = SS.U;
  const S = SS.Screens;

  const imgOf = (key, D) => {
    const im = D && (D.hue || D.tint) ? SS.Assets.recolor(key, D.hue || 0, D.tint || null, D.tintAmt ?? 0.35, D.sat ?? 1) : SS.Assets.get(key);
    return im.toDataURL ? im.toDataURL() : im.src;
  };
  SS.UI.bossImg = imgOf;
  const QTE_LABEL = { mash: 'Tap', hold: 'Hold', rhythm: 'Rhythm', swipe: 'Swipe', target: 'Targets', timing: 'Timing', sequence: 'Sequence' };

  // ---------------------------------------------------------------- WORLD SELECT
  S.worlds = {
    cls: 'worldselect',
    scene: () => ({ world: SS.Profile.data.progress.unlockedWorld, heroes: [], pan: 10, dim: 0.45 }),
    build(el, p, inst, game) {
      const UI = SS.UI; const P = SS.Profile;
      if (!P.data.selectedHero) { UI.show('heroes', { first: true }, { noHistory: true }); return; }
      UI.topbar(el, { title: 'WORLD MAP', back: true, onBack: () => UI.show('menu', {}, { noHistory: true }) });
      const strip = U.el('div', 'world-strip');
      SS.WORLDS.forEach((W, wi) => {
        const locked = !P.worldUnlocked(wi);
        const sig = SS.BOSSES[W.bosses.signature];
        const c = U.el('div', 'world-card panel' + (locked ? ' locked' : ''));
        c.style.setProperty('--wc', W.color);
        c.innerHTML = `<div class="pic"><img src="${UI.imgSrc(W.theme.vista)}" alt=""><span class="num">${W.subtitle}</span></div>
          <h3>${W.name}</h3><p>${W.lore}</p>
          <div class="bossline">Guardian: ${locked ? '???' : sig.name}</div>
          <div class="prog"><span>${P.worldCleared(wi)}/20 cleared</span><span class="gold-t">★ ${P.worldStars(wi)}/60</span></div>`;
        c.onclick = () => {
          if (locked) { UI.toast(`Defeat ${SS.BOSSES[SS.WORLDS[wi - 1].bosses.signature].name} in ${SS.WORLDS[wi - 1].name} to unlock`); return; }
          UI.show('levels', { wi });
        };
        strip.appendChild(c);
      });
      el.appendChild(strip);
      // scroll to the frontier world
      const front = P.data.progress.unlockedWorld;
      requestAnimationFrame(() => { const card = strip.children[front]; if (card) strip.scrollLeft = card.offsetLeft - strip.clientWidth / 2 + card.clientWidth / 2; });
      // vertical wheel → horizontal scroll
      strip.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { strip.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      const acts = U.el('div', 'hub-actions');
      acts.innerHTML = `<button class="btn" data-go="heroes">Change Hero</button><button class="btn" data-go="hero">Gear &amp; Talents</button><button class="btn" data-go="forge">Forge</button>`;
      acts.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => UI.show(b.dataset.go, { heroId: P.data.selectedHero }));
      el.appendChild(acts);
      SS.Audio.playMusic('menu', SS.MUSIC.menu);
    },
  };

  // ---------------------------------------------------------------- LEVEL SELECT
  S.levels = {
    cls: 'levelselect',
    scene: (p) => ({ world: p.wi, heroes: [], pan: 6, dim: 0.3 }),
    build(el, p, inst, game) {
      const UI = SS.UI; const P = SS.Profile; const wi = p.wi; const W = SS.WORLDS[wi];
      const hid = P.data.selectedHero;
      UI.topbar(el, { back: true, title: `${W.subtitle} · ${W.name.toUpperCase()}` });
      // default selection: first uncleared unlocked stage
      let sel = p.li;
      if (sel === undefined) { sel = 0; for (let l = 0; l < 20; l++) if (P.isUnlocked(wi, l)) sel = l; }
      const path = U.el('div', 'path');
      const pos = [];
      for (let i = 0; i < 20; i++) {
        const row = Math.floor(i / 5), col = i % 5; const c = row % 2 ? 4 - col : col;
        pos.push([8 + c * 21 + (row % 2 ? -2 : 2), 13 + row * 24 + (c % 2 ? 4 : 0)]);
      }
      path.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${pos.map((q) => q.join(',')).join(' ')}" fill="none" stroke="rgba(255,231,160,.35)" stroke-width=".8" stroke-dasharray="2 1.5" vector-effect="non-scaling-stroke"/></svg>`;
      const nodes = [];
      for (let l = 0; l < 20; l++) {
        const rec = P.data.progress.levels[P.levelKey(wi, l)];
        const open = P.isUnlocked(wi, l);
        const n = U.el('div', 'node' + (rec ? ' done' : open ? ' open' : ' locked') + ((l + 1) % 5 === 0 ? ' boss' : '') + (l === 19 ? ' sig' : ''));
        n.style.left = pos[l][0] + '%'; n.style.top = pos[l][1] + '%';
        n.innerHTML = `${l === 19 ? '☠' : (l + 1) % 5 === 0 ? '♛' : l + 1}${rec ? `<span class="stars">${'★'.repeat(rec.stars)}${'☆'.repeat(3 - rec.stars)}</span>` : ''}`;
        if (rec) n.classList.remove('open');
        n.onclick = () => { sel = l; render(); };
        path.appendChild(n); nodes.push(n);
      }
      el.appendChild(path);
      const info = U.el('div', 'level-info panel gold');
      el.appendChild(info);
      const render = () => {
        nodes.forEach((n, i) => n.classList.toggle('sel', i === sel));
        const st = SS.Stages.build(wi, sel); const b = st.boss; const D = b.def;
        const R = SS.Stages.rewards(st);
        const open = P.isUnlocked(wi, sel);
        const rec = P.data.progress.levels[P.levelKey(wi, sel)];
        const recPow = Math.round(380 * Math.pow(st.scale, 1.05));
        const myPow = P.power(hid);
        const qtes = [...new Set(D.moves.filter((m) => m.type === 'qte').map((m) => m.qte.kind))];
        const tier = b.tier === 'signature' ? 'World Guardian' : b.tier === 'lieutenant' ? 'Lieutenant' : 'Champion';
        info.innerHTML = `<div class="panel-title">Stage ${wi + 1}-${sel + 1}</div>
          <div class="boss-pic"><img src="${imgOf(D.sprite, D)}" alt="" style="${D.nf === 1 ? 'transform:scaleX(-1)' : ''}"></div>
          <div class="bname">${U.esc(D.name)}</div>
          <div class="btier">${tier}${D.title ? ' · ' + U.esc(D.title) : ''} · ${D.range || 'melee'}${D.weakness ? ' · weak to ' + D.weakness : ''}</div>
          ${qtes.length ? `<div class="qte-tags">${qtes.map((k) => `<span class="chip" style="color:#ff9ab0">${QTE_LABEL[k] || k} QTE</span>`).join('')}</div>` : ''}
          <div class="row2"><span>Waves</span><b>${st.waves.length} + boss</b></div>
          <div class="row2"><span>Recommended</span><b class="${myPow >= recPow ? 'up' : 'down'}">${U.fmt(recPow)}</b></div>
          <div class="row2"><span>Your power</span><b>${U.fmt(myPow)}</b></div>
          <div class="row2"><span>Rewards</span><span>${UI.money('gold', R.gold)} ${UI.money('ore', R.ore)} ${R.shards ? UI.money('shards', R.shards) : ''}</span></div>
          <div class="row2"><span>Boss loot</span><b>${R.drops} item${R.drops > 1 ? 's' : ''} · ${SS.RARITIES[R.rarityFloor].name}+</b></div>
          ${rec ? `<div class="row2"><span>Best</span><b class="gold-t">${'★'.repeat(rec.stars)}${'☆'.repeat(3 - rec.stars)} · ${Math.round(rec.best)}s</b></div>` : ''}
          <button class="btn primary big go" ${open ? '' : 'disabled'}>${open ? (rec ? 'Replay' : 'Fight!') : 'Locked'}</button>`;
        const go = info.querySelector('.go');
        go.onclick = () => {
          if (!open) { UI.toast('Clear the previous stage first'); return; }
          SS.Audio.sfx('wave');
          game.startBattle(hid, wi, sel);
        };
      };
      render();
    },
  };
})();
