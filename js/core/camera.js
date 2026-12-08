// SOULSHARD — 2D camera: smooth follow, dynamic zoom, trauma-based shake, cinematic tweens, punch zoom.
(function () {
  const SS = window.SS;
  const U = SS.U;

  class Camera {
    constructor(vw, vh) {
      this.vw = vw; this.vh = vh;
      this.x = vw / 2; this.y = vh / 2; this.zoom = 1; this.rot = 0;
      this.tx = this.x; this.ty = this.y; this.tzoom = 1;
      this.followRate = 4; this.zoomRate = 3;
      this.trauma = 0; this.shakeX = 0; this.shakeY = 0; this.shakeEnabled = true;
      this.punch = 0; // extra zoom impulse, decays
      this.tween = null; this.t = 0;
      this.bounds = null; // {minX, maxX}
    }
    setTarget(x, y, zoom) { this.tx = x; this.ty = y; if (zoom !== undefined) this.tzoom = zoom; }
    snap() { this.x = this.tx; this.y = this.ty; this.zoom = this.tzoom; }
    shake(amount) { if (this.shakeEnabled) this.trauma = Math.min(1, this.trauma + amount); }
    kick(amount) { this.punch = Math.min(0.25, this.punch + amount); }
    // Cinematic move: overrides follow until done
    cinematic(x, y, zoom, dur, ease = U.ease.inOutCubic) {
      this.tween = { fx: this.x, fy: this.y, fz: this.zoom, x, y, zoom, dur, t: 0, ease };
    }
    update(dt) {
      this.t += dt;
      if (this.tween) {
        const tw = this.tween; tw.t += dt;
        const k = tw.ease(U.clamp(tw.t / tw.dur, 0, 1));
        this.x = U.lerp(tw.fx, tw.x, k); this.y = U.lerp(tw.fy, tw.y, k); this.zoom = U.lerp(tw.fz, tw.zoom, k);
        if (tw.t >= tw.dur) { this.tween = null; this.tx = this.x; this.ty = this.y; this.tzoom = this.zoom; }
      } else {
        this.x = U.damp(this.x, this.tx, this.followRate, dt);
        this.y = U.damp(this.y, this.ty, this.followRate, dt);
        this.zoom = U.damp(this.zoom, this.tzoom, this.zoomRate, dt);
      }
      if (this.bounds) {
        const half = this.vw / 2 / this.zoom;
        this.x = U.clamp(this.x, this.bounds.minX + half, this.bounds.maxX - half);
      }
      this.trauma = Math.max(0, this.trauma - dt * 1.6);
      const s = this.trauma * this.trauma;
      this.shakeX = (Math.sin(this.t * 71.3) + Math.sin(this.t * 43.7) * 0.6) * 7 * s;
      this.shakeY = (Math.cos(this.t * 63.1) + Math.sin(this.t * 37.9) * 0.6) * 5 * s;
      this.rot = Math.sin(this.t * 29.1) * 0.012 * s;
      this.punch = Math.max(0, this.punch - dt * 0.9);
    }
    get z() { return this.zoom * (1 + this.punch); }
    apply(ctx) {
      const z = this.z;
      ctx.translate(this.vw / 2, this.vh / 2);
      ctx.rotate(this.rot);
      ctx.scale(z, z);
      ctx.translate(-Math.round((this.x + this.shakeX) * 2) / 2, -Math.round((this.y + this.shakeY) * 2) / 2);
    }
    // parallax helper: returns x offset for a layer with factor f (0 = static, 1 = world)
    left(f = 1) { return (this.x - this.vw / 2 / this.z) * f; }
    toScreen(wx, wy) {
      const z = this.z;
      return { x: (wx - this.x - this.shakeX) * z + this.vw / 2, y: (wy - this.y - this.shakeY) * z + this.vh / 2 };
    }
  }
  SS.Camera = Camera;
})();
