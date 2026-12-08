// SOULSHARD — particle & effect system (pooled). Additive glows, sparks, debris, sprite FX, rings,
// slash arcs, afterimages and floating combat text. Layer 0 = ground decals, 1 = above actors.
(function () {
  const SS = window.SS;
  const U = SS.U;

  // Cached radial-gradient textures, one per colour (much cheaper than per-frame gradients)
  const glowCache = new Map();
  function glowTex(color) {
    let c = glowCache.get(color);
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color); gr.addColorStop(0.35, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    // soften core falloff
    glowCache.set(color, c);
    return c;
  }
  SS.glowTex = glowTex;

  class Particles {
    constructor() { this.list = []; this.max = 1400; this.lowQuality = false; }
    clear() { this.list.length = 0; }
    add(p) {
      if (this.list.length >= this.max) this.list.shift();
      p.t = 0;
      p.life = p.life || 0.6;
      p.layer = p.layer ?? 1;
      p.vx = p.vx || 0; p.vy = p.vy || 0; p.vz = p.vz || 0; p.z = p.z || 0;
      p.alpha = p.alpha ?? 1; p.size = p.size ?? 2;
      this.list.push(p);
      return p;
    }
    update(dt) {
      const L = this.list;
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i];
        p.t += dt;
        if (p.t >= p.life) { L.splice(i, 1); continue; }
        if (p.follow) { p.x = p.follow.x + (p.ox || 0); p.y = p.follow.y + (p.oy || 0); }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; }
        if (p.gz) { // pseudo-3D height with gravity & bounce
          p.vz -= p.gz * dt; p.z += p.vz * dt;
          if (p.z < 0) { p.z = 0; p.vz = -p.vz * (p.bounce || 0.35); p.vx *= 0.6; p.vy *= 0.6; }
        }
        if (p.grav) p.vy += p.grav * dt;
        if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
      }
    }
    draw(ctx, layer, cam) {
      for (const p of this.list) {
        if (p.layer !== layer) continue;
        const k = p.t / p.life;
        const fade = p.fadeIn ? Math.min(1, p.t / p.fadeIn) : 1;
        const a = p.alpha * fade * (p.noFade ? 1 : 1 - Math.pow(k, p.fadePow || 1.5));
        if (a <= 0.01) continue;
        ctx.globalAlpha = a;
        ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
        const y = p.y - p.z;
        switch (p.type) {
          case 'dot': {
            const s = p.shrink ? p.size * (1 - k) : p.size;
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x - s / 2), Math.round(y - s / 2), Math.max(1, Math.round(s)), Math.max(1, Math.round(s)));
            break;
          }
          case 'spark': {
            const sp = Math.hypot(p.vx, p.vy) || 1; const len = (p.len || 0.035) * sp;
            ctx.strokeStyle = p.color; ctx.lineWidth = p.size * (1 - k * 0.6);
            ctx.beginPath(); ctx.moveTo(p.x, y); ctx.lineTo(p.x - (p.vx / sp) * len, y - (p.vy / sp) * len); ctx.stroke();
            break;
          }
          case 'glow': {
            const r = p.size * (p.grow ? 1 + k * p.grow : 1);
            ctx.drawImage(glowTex(p.color), p.x - r, y - r, r * 2, r * 2);
            break;
          }
          case 'ring': {
            const r = p.r0 + (p.r1 - p.r0) * U.ease.outCubic(k);
            ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(0.5, p.size * (1 - k));
            ctx.beginPath(); ctx.ellipse(p.x, y, r, r * (p.flat || 1), 0, 0, Math.PI * 2); ctx.stroke();
            break;
          }
          case 'slash': { // crescent arc trail
            const r = p.r * (1 + k * 0.15); const sw = p.sweep * U.ease.outCubic(Math.min(1, k * 2.2));
            ctx.save(); ctx.translate(p.x, y); ctx.scale(p.dir || 1, p.flat || 0.6); ctx.rotate(p.rot || 0);
            ctx.strokeStyle = p.color; ctx.lineCap = 'round';
            for (let i = 0; i < 3; i++) {
              ctx.globalAlpha = a * (1 - i * 0.3);
              ctx.lineWidth = (p.size || 4) * (1 - i * 0.3) * (1 - k * 0.7);
              ctx.beginPath(); ctx.arc(0, 0, r - i * 2, p.a0, p.a0 + sw); ctx.stroke();
            }
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.globalAlpha = a;
            ctx.beginPath(); ctx.arc(0, 0, r, p.a0 + sw * 0.3, p.a0 + sw); ctx.stroke();
            ctx.restore();
            break;
          }
          case 'sprite': {
            const img = SS.Assets.get(p.key);
            const sc = (p.scale || 1) * (p.grow ? 1 + U.ease.outCubic(k) * p.grow : 1) * (p.pop ? U.ease.outBack(Math.min(1, p.t / 0.15)) : 1);
            ctx.save(); ctx.translate(Math.round(p.x), Math.round(y)); if (p.rot) ctx.rotate(p.rot);
            ctx.scale(sc * (p.flip ? -1 : 1), sc * (p.sy || 1));
            ctx.drawImage(img, -img.width * (p.ax ?? 0.5), -img.height * (p.ay ?? 0.5));
            ctx.restore();
            break;
          }
          case 'ghost': { // afterimage of an actor sprite
            ctx.save(); ctx.translate(Math.round(p.x), Math.round(y)); ctx.scale(p.sx, p.sy);
            ctx.drawImage(p.img, -p.img.width / 2, -p.img.height);
            ctx.restore();
            break;
          }
          case 'beam': {
            ctx.strokeStyle = p.color; ctx.lineCap = 'round';
            ctx.lineWidth = p.size * (1 - k);
            ctx.beginPath(); ctx.moveTo(p.x, y); ctx.lineTo(p.x2, p.y2); ctx.stroke();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, p.size * 0.35 * (1 - k));
            ctx.beginPath(); ctx.moveTo(p.x, y); ctx.lineTo(p.x2, p.y2); ctx.stroke();
            break;
          }
          case 'bolt': { // jagged lightning between points
            ctx.strokeStyle = p.color; ctx.lineWidth = p.size;
            ctx.beginPath(); ctx.moveTo(p.x, y);
            for (const pt of p.pts) ctx.lineTo(pt[0], pt[1]);
            ctx.stroke();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
            break;
          }
          case 'text': {
            const pop = p.big ? U.ease.outBack(Math.min(1, p.t / 0.18)) : U.ease.outBack(Math.min(1, p.t / 0.12));
            const s = (p.size || 8) * (0.6 + 0.4 * pop);
            ctx.font = `${p.weight || 'bold'} ${Math.round(s)}px ${SS.FONT_PIXEL}`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.lineWidth = 3; ctx.strokeStyle = p.stroke || '#140a1e';
            ctx.strokeText(p.text, Math.round(p.x), Math.round(y));
            ctx.fillStyle = p.color; ctx.fillText(p.text, Math.round(p.x), Math.round(y));
            break;
          }
          case 'shard': { // spinning pixel debris
            ctx.save(); ctx.translate(p.x, y); ctx.rotate(p.rot || 0); ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
            break;
          }
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    // ---------- emit helpers ----------
    burst(x, y, { n = 10, color = '#fff', speed = 80, life = 0.5, size = 2, type = 'dot', add = true, grav = 0, layer = 1, spread = Math.PI * 2, angle = 0, drag = 3, gz = 0, shrink = true } = {}) {
      if (this.lowQuality) n = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) {
        const a = angle + (Math.random() - 0.5) * spread;
        const sp = speed * U.rand(0.3, 1);
        this.add({ type, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, life: life * U.rand(0.6, 1.2), color: Array.isArray(color) ? U.pick(color) : color,
          size: size * U.rand(0.7, 1.3), add, grav, layer, drag, gz, vz: gz ? U.rand(40, 110) : 0, shrink, spin: type === 'shard' ? U.rand(-12, 12) : 0 });
      }
    }
    glow(x, y, color, size = 20, life = 0.3, opts = {}) { return this.add(Object.assign({ type: 'glow', x, y, color, size, life, add: true }, opts)); }
    ring(x, y, color, r0, r1, life = 0.4, opts = {}) { return this.add(Object.assign({ type: 'ring', x, y, color, r0, r1, life, size: 3, add: true, flat: 0.45 }, opts)); }
    sprite(key, x, y, opts = {}) { return this.add(Object.assign({ type: 'sprite', key, x, y, life: 0.45, add: true }, opts)); }
    text(x, y, text, color, opts = {}) {
      return this.add(Object.assign({ type: 'text', x: x + U.rand(-4, 4), y, text, color, life: 0.85, vy: -38, drag: 2.5, layer: 2, fadePow: 3 }, opts));
    }
    slash(x, y, dir, color, opts = {}) {
      return this.add(Object.assign({ type: 'slash', x, y, dir, color, r: 18, a0: -2.2, sweep: 2.8, life: 0.22, add: true, size: 5 }, opts));
    }
    dust(x, y, n = 4, color = 'rgba(200,190,170,0.7)') {
      for (let i = 0; i < n; i++) this.add({ type: 'dot', x: x + U.rand(-4, 4), y, vx: U.rand(-20, 20), vy: U.rand(-12, -2), life: U.rand(0.3, 0.6), color, size: U.rand(2, 4), drag: 3, layer: 0, shrink: true });
    }
    bolt(x1, y1, x2, y2, color = '#9ff', size = 2, life = 0.18) {
      const pts = []; const n = 7;
      for (let i = 1; i <= n; i++) {
        const t = i / n; const j = i === n ? 0 : 7;
        pts.push([U.lerp(x1, x2, t) + U.rand(-j, j), U.lerp(y1, y2, t) + U.rand(-j, j)]);
      }
      return this.add({ type: 'bolt', x: x1, y: y1, pts, color, size, life, add: true });
    }
  }
  SS.Particles = Particles;
})();
