// SOULSHARD — renderer: fixed virtual resolution (480x270 "game pixels") rendered at an integer backing
// scale with nearest-neighbour sampling, plus a lighting buffer (multiply), bloom (additive) and
// colour-grading / vignette post passes. The DOM UI layer is sized to the same box.
(function () {
  const SS = window.SS;
  SS.VW = 480; SS.VH = 270;
  SS.FONT_PIXEL = '"Pixelify Sans", "Silkscreen", "Press Start 2P", monospace';

  class Renderer {
    constructor(canvas, root) {
      this.canvas = canvas; this.root = root;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.light = document.createElement('canvas');
      this.lctx = this.light.getContext('2d');
      this.quality = 'high';
      this.lights = [];
      this.vignette = null;
      this.setQuality('high');
      window.addEventListener('resize', () => this.fit());
      window.addEventListener('orientationchange', () => setTimeout(() => this.fit(), 200));
      this.fit();
    }
    setQuality(q) {
      this.quality = q;
      this.scale = q === 'low' ? 1 : 2;
      this.canvas.width = SS.VW * this.scale; this.canvas.height = SS.VH * this.scale;
      // light buffer at half res is plenty (it is smooth by nature)
      this.light.width = SS.VW; this.light.height = SS.VH;
      this.ctx.imageSmoothingEnabled = false;
      this.vignette = null;
    }
    fit() {
      const w = window.innerWidth, h = window.innerHeight;
      const s = Math.min(w / SS.VW, h / SS.VH);
      const cw = Math.floor(SS.VW * s), ch = Math.floor(SS.VH * s);
      Object.assign(this.canvas.style, { width: cw + 'px', height: ch + 'px' });
      Object.assign(this.root.style, { width: cw + 'px', height: ch + 'px', fontSize: (cw / 48) + 'px' });
      this.cssScale = s;
      document.body.classList.toggle('portrait', h > w * 1.1);
    }
    begin() {
      const c = this.ctx;
      c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      c.imageSmoothingEnabled = false;
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      this.lights.length = 0;
    }
    // lights are in world coords; resolved with the camera at composite time
    addLight(x, y, r, color, intensity = 1) { this.lights.push({ x, y, r, color, intensity }); }

    // Multiply darkness with light holes. ambient: css colour of unlit areas (e.g. '#6a6080').
    compositeLights(cam, ambient) {
      if (this.quality === 'low' || !ambient) return;
      const l = this.lctx;
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1;
      l.fillStyle = ambient; l.fillRect(0, 0, SS.VW, SS.VH);
      l.globalCompositeOperation = 'lighter';
      l.save(); cam.apply(l);
      for (const L of this.lights) {
        l.globalAlpha = Math.min(1, L.intensity);
        l.drawImage(SS.glowTex(L.color), L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
      }
      l.restore();
      const c = this.ctx;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      c.imageSmoothingEnabled = true;
      c.globalCompositeOperation = 'multiply';
      c.drawImage(this.light, 0, 0, this.canvas.width, this.canvas.height);
      c.restore();
      c.imageSmoothingEnabled = false;
    }
    // Soft bloom: re-add light sources additively (cheap fake bloom)
    bloom(cam, strength = 0.35) {
      if (this.quality === 'low' || !this.lights.length) return;
      const c = this.ctx;
      c.save(); c.globalCompositeOperation = 'lighter';
      cam.apply(c);
      for (const L of this.lights) {
        if (L.intensity < 0.5) continue;
        c.globalAlpha = strength * Math.min(1, L.intensity) * 0.5;
        c.drawImage(SS.glowTex(L.color), L.x - L.r * 0.6, L.y - L.r * 0.6, L.r * 1.2, L.r * 1.2);
      }
      c.restore();
    }
    grade(color, alpha = 0.25, mode = 'soft-light') {
      const c = this.ctx;
      c.save(); c.globalCompositeOperation = mode; c.globalAlpha = alpha;
      c.fillStyle = color; c.fillRect(0, 0, SS.VW, SS.VH);
      c.restore();
    }
    vignetteFx(strength = 0.55, color = '0,0,0') {
      if (!this.vignette || this.vignette._s !== strength + color) {
        const v = document.createElement('canvas'); v.width = SS.VW; v.height = SS.VH;
        const g = v.getContext('2d');
        const gr = g.createRadialGradient(SS.VW / 2, SS.VH / 2, SS.VH * 0.35, SS.VW / 2, SS.VH / 2, SS.VW * 0.62);
        gr.addColorStop(0, `rgba(${color},0)`); gr.addColorStop(1, `rgba(${color},${strength})`);
        g.fillStyle = gr; g.fillRect(0, 0, SS.VW, SS.VH);
        v._s = strength + color; this.vignette = v;
      }
      this.ctx.drawImage(this.vignette, 0, 0);
    }
    flash(color, alpha) {
      if (alpha <= 0) return;
      const c = this.ctx;
      c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = 'lighter';
      c.fillStyle = color; c.fillRect(0, 0, SS.VW, SS.VH); c.restore();
    }
    letterbox(k) { // cinematic bars, k 0..1
      if (k <= 0) return;
      const h = Math.round(28 * k);
      const c = this.ctx; c.fillStyle = '#000';
      c.fillRect(0, 0, SS.VW, h); c.fillRect(0, SS.VH - h, SS.VW, h);
    }
  }
  SS.Renderer = Renderer;
})();
