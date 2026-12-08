// SOULSHARD — animated canvas scene behind menu screens: a slowly panning world with parallax,
// weather and lighting, plus a lineup of heroes (or a single featured hero) idling and sparring.
(function () {
  const SS = window.SS;
  const U = SS.U;

  class MenuScene {
    // opts: { world: index, heroes: [ids], featured: heroId, pan: speed, zoom }
    constructor(opts = {}) {
      this.opts = opts;
      this.wi = opts.world ?? 0;
      this.world = SS.WORLDS[this.wi];
      this.bg = new SS.Background(this.world.theme, 999 + this.wi);
      this.cam = new SS.Camera(SS.VW, SS.VH);
      this.cam.x = 240; this.cam.y = 146; this.cam.zoom = opts.zoom || 1.05; this.cam.tzoom = this.cam.zoom; this.cam.tx = 240; this.cam.ty = 146;
      this.fx = new SS.Particles();
      this.t = 0; this.actors = [];
      const ids = opts.featured ? [opts.featured] : (opts.heroes || []);
      ids.forEach((id, i) => {
        const H = SS.HERO_BY_ID[id];
        const a = new SS.Actor({ spriteKey: 'char/' + id, team: 'hero', scale: (H.scale || 1) * (opts.featured ? 1.5 : 1), nativeFacing: 1 });
        a.heroId = id; a.def0 = H; a.style = H.style;
        if (opts.featured) { a.x = 240 + (opts.featuredX || -60); a.y = 222; }
        else { a.x = 240 + (opts.lineX || 0) - (ids.length - 1) * 17 + i * 34 + (i % 2) * 4; a.y = 205 + (i % 2) * 14; }
        a.homeX = a.x; a.homeY = a.y; a.nextAct = U.rand(1, 5); a.facing = 1;
        this.actors.push(a);
      });
      this.flash = 0;
    }
    update(dt) {
      this.t += dt;
      const pan = this.opts.pan ?? 8;
      this.cam.tx = 240 + this.t * pan;
      // keep actors in frame when panning: they walk along
      for (const a of this.actors) {
        a.animT += dt; a.flash = Math.max(0, a.flash - dt * 4);
        if (a.animDur && a.animT > a.animDur && a.anim !== 'run') a.setAnim('idle');
        a.homeX += pan * dt;
        if (pan > 0) { a.x = a.homeX; if (a.anim === 'idle') a.setAnim('run'); a.runRate = 9; }
        else if (a.anim === 'run' && Math.abs(a.x - a.homeX) < 1) a.setAnim('idle');
        a.nextAct -= dt;
        if (a.nextAct <= 0 && pan === 0) {
          a.nextAct = U.rand(this.opts.featured ? 1.6 : 3, this.opts.featured ? 3 : 8);
          const r = Math.random();
          if (r < 0.55) this.showOff(a);
          else a.setAnim('cast', 0.8);
        }
      }
      this.cam.update(dt);
      this.bg.update(dt, this.cam);
      this.fx.update(dt);
      this.flash = Math.max(0, this.flash - dt * 2);
    }
    // a hero performs its signature move in place, with effects
    showOff(a) {
      const H = a.def0; const sk = U.pick(H.skills);
      a.setAnim('attack', 0.45); a.style = H.style;
      const x = a.x + 14 * a.facing, y = a.y - a.height * 0.45;
      setTimeout(() => {
        if (H.range > 60) {
          this.fx.add({ type: 'glow', x, y, vx: 260, color: U.rgba(H.trail, 0.9), size: 6, life: 0.45, add: true });
        } else {
          this.fx.slash(x, y, a.facing, H.trail, { r: 16 * (a.scale > 1.2 ? 1.6 : 1), size: 4, life: 0.25 });
        }
        if (this.opts.featured) {
          this.fx.sprite(sk.icon, x + 20, y, { scale: 1.2, life: 0.4, grow: 0.5 });
          this.fx.burst(x + 10, y, { n: 14, color: [sk.color, '#fff'], speed: 100, life: 0.5 });
        }
      }, 160);
    }
    render(R) {
      const ctx = R.ctx; const cam = this.cam; const th = this.world.theme;
      R.begin();
      this.bg.drawFar(ctx, cam);
      ctx.save(); cam.apply(ctx);
      this.bg.drawGround(ctx, cam);
      this.fx.draw(ctx, 0, cam);
      const list = this.actors.slice().sort((a, b) => a.y - b.y);
      for (const a of list) SS.Sprite.shadow(ctx, a);
      for (const a of list) SS.Sprite.draw(ctx, a, this.t);
      this.fx.draw(ctx, 1, cam);
      this.bg.drawFore(ctx, cam);
      this.fx.draw(ctx, 2, cam);
      ctx.restore();
      if (th.ambient) {
        this.bg.addLights(R, cam);
        for (const a of this.actors) R.addLight(a.x, a.y - 16, 80, 'rgba(255,235,200,0.9)', 0.8);
      }
      R.compositeLights(cam, th.ambient);
      R.bloom(cam, 0.3);
      this.bg.drawWeather(ctx);
      if (th.grade) R.grade(th.grade.color, th.grade.alpha);
      R.vignetteFx(0.6);
      if (this.opts.dim) { ctx.fillStyle = `rgba(6,4,14,${this.opts.dim})`; ctx.fillRect(0, 0, SS.VW, SS.VH); }
    }
  }
  SS.MenuScene = MenuScene;
})();
