// SOULSHARD — entry point: boot, asset loading, the game object (scene switching, battle lifecycle,
// pause, settings) and the main loop.
(function () {
  const SS = window.SS;
  const U = SS.U;

  const canvas = document.getElementById('game');
  const uiRoot = document.getElementById('ui');

  const game = (SS.game = {
    settings: SS.Save.loadSettings(),
    ui: uiRoot,
    renderer: null, hud: null, qte: null,
    battle: null, menuScene: null, menuKey: '', pauseEl: null, lastMusic: null,

    setMenuScene(opts) {
      const key = JSON.stringify(opts);
      if (key === this.menuKey && this.menuScene) return;
      this.menuKey = key;
      this.menuScene = new SS.MenuScene(opts);
    },
    applySettings() {
      const s = this.settings;
      SS.Audio.setVolumes(s.music, s.sfx);
      if (this.renderer.quality !== s.quality) this.renderer.setQuality(s.quality);
      if (this.battle) { this.battle.cam.shakeEnabled = s.shake; this.battle.fx.lowQuality = s.quality === 'low'; }
      fpsEl.style.display = s.showFps ? 'block' : 'none';
      SS.Save.saveSettings(s);
    },

    // ---------------- battle lifecycle
    startBattle(heroId, wi, li) {
      SS.Audio.unlock();
      if (this.battle) { this.hud.unmount(); this.qte.stop(); }
      SS.UI.hide();
      SS.Profile.data.selectedHero = heroId;
      this.battle = new SS.Battle(this, heroId, wi, li);
      this.hud.mount(this.battle);
      if (!SS.Profile.data.tutorialSeen) {
        SS.Profile.data.tutorialSeen = true; SS.Profile.save();
        setTimeout(() => this.hud.banner('Your hero fights automatically', 'Use skills 1-2-3 · Evade with Space · Potion R', 3.2), 2600);
      }
    },
    endBattle(result) {
      // let the final frame of the battle settle, then show the results over the menu scene
      const b = this.battle;
      setTimeout(() => {
        if (this.battle !== b) return;
        this.hud.unmount(); this.qte.stop();
        this.battle = null;
        SS.UI.history = SS.UI.history.filter((h) => h.name !== 'results');
        SS.UI.show('results', { result }, { noHistory: true });
        SS.UI.history = [{ name: 'worlds', params: {} }, { name: 'levels', params: { wi: result.stage.wi, li: result.stage.li } }];
      }, 250);
    },
    pause() {
      const b = this.battle;
      if (!b || b.paused || b.ended || b.qteActive) return;
      b.paused = true;
      this.pauseEl = SS.Screens.pause.open(this);
      if (SS.Audio.ctx) SS.Audio.ctx.suspend();
    },
    resume() {
      if (!this.battle) return;
      this.battle.paused = false;
      if (this.pauseEl) { this.pauseEl.remove(); this.pauseEl = null; }
      this.ui.querySelectorAll('.modal-bg').forEach((m) => m.remove());
      if (SS.Audio.ctx) SS.Audio.ctx.resume();
    },
  });

  // remember the requested track so music can start as soon as audio is unlocked by a gesture
  const playMusic = SS.Audio.playMusic.bind(SS.Audio);
  SS.Audio.playMusic = (id, theme) => { game.lastMusic = [id, theme]; playMusic(id, theme); };
  const unlockAudio = () => {
    const was = !!SS.Audio.ctx;
    SS.Audio.unlock();
    SS.Audio.setVolumes(game.settings.music, game.settings.sfx);
    if (!was && game.lastMusic) playMusic(...game.lastMusic);
  };
  window.addEventListener('pointerdown', unlockAudio, true);
  window.addEventListener('keydown', unlockAudio, true);

  // pause automatically when the tab is hidden
  document.addEventListener('visibilitychange', () => { if (document.hidden) { game.pause(); SS.Profile.save(); } });
  window.addEventListener('beforeunload', () => SS.Profile.save());
  // block the context menu / long-press menu on the game surface
  document.getElementById('stage').addEventListener('contextmenu', (e) => e.preventDefault());

  const fpsEl = U.el('div', '', ''); fpsEl.style.cssText = 'position:absolute;left:.3em;bottom:.2em;font-size:.45em;color:#9f9;z-index:99;pointer-events:none;display:none;text-shadow:0 1px 0 #000';

  // ---------------- boot
  async function boot() {
    game.renderer = new SS.Renderer(canvas, uiRoot);
    game.renderer.setQuality(game.settings.quality);
    game.renderer.fit();
    uiRoot.appendChild(fpsEl);
    const loading = U.el('div', 'screen loading', `<img src="assets/sprites/items/soulshard.png" alt=""><div style="font-size:1.4em;font-weight:700;color:var(--gold2);letter-spacing:.1em">SOULSHARD</div><div class="bar shard"><i style="transform:scaleX(0)"></i></div><p>Loading assets…</p>`);
    uiRoot.appendChild(loading);
    const bar = loading.querySelector('.bar i'); const txt = loading.querySelector('p');
    await SS.Assets.loadAll(SS.MANIFEST, (k) => { bar.style.transform = `scaleX(${k})`; txt.textContent = `Loading assets… ${SS.Assets.loaded}/${SS.Assets.total}`; });
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    if (!SS.Profile.load()) { SS.Profile.fresh(); SS.Profile.save(); }
    game.hud = new SS.HUD(game);
    game.qte = new SS.QTE(uiRoot);
    SS.UI.init(game, uiRoot);
    game.applySettings();
    loading.remove();
    SS.UI.show('menu', {}, { noHistory: true });
    requestAnimationFrame(loop);
    // autosave every 30s
    setInterval(() => { if (!game.battle) SS.Profile.save(); }, 30000);
  }

  // ---------------- main loop
  let last = performance.now(), fpsT = 0, frames = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.25) dt = 0.25;
    if (SS.Profile.data) SS.Profile.data.stats.playTime += dt;
    try {
      if (game.battle) {
        game.battle.update(dt);
        if (game.battle) game.battle.render(game.renderer);
      } else if (game.menuScene) {
        game.menuScene.update(dt);
        game.menuScene.render(game.renderer);
      }
    } catch (err) {
      console.error(err);
    }
    frames++; fpsT += dt;
    if (fpsT >= 0.5) { if (game.settings.showFps) fpsEl.textContent = Math.round(frames / fpsT) + ' fps'; frames = 0; fpsT = 0; }
  }

  boot().catch((e) => { console.error(e); uiRoot.innerHTML = `<div style="padding:2em;color:#f88;font-size:.8em">Failed to start: ${U.esc(e.message)}</div>`; });
})();
