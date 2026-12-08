// SOULSHARD — actor sprite rendering. Supports two animation paths:
//  1) Frame animation: if the manifest entry has `anims`, frames are pulled from the spritesheet.
//  2) Procedural "puppet" animation for single-frame art: squash/stretch, lean, lunges, recoil,
//     casting rise, hit flash, knockback, death fall, spawn rise — driven by actor.anim/animT.
// Bottom-centre anchor (feet) at (x, y); z lifts the actor off the ground.
(function () {
  const SS = window.SS;
  const U = SS.U;
  const A = () => SS.Assets;

  function baseImage(a) {
    if (a.hue || a.tint) return A().recolor(a.spriteKey, a.hue || 0, a.tint || null, a.tintAmt ?? 0.35, a.sat ?? 1);
    return A().get(a.spriteKey);
  }

  // Compute procedural pose offsets for the current animation state
  function pose(a, time) {
    const p = { ox: 0, oy: 0, rot: 0, sx: 1, sy: 1, alpha: a.alpha ?? 1 };
    const t = time + (a.seed || 0);
    const k = a.animDur ? U.clamp(a.animT / a.animDur, 0, 1) : 0;
    switch (a.anim) {
      case 'idle': {
        const b = Math.sin(t * 3.2) * 0.022;
        p.sy = 1 + b; p.sx = 1 - b * 0.6;
        if (a.floaty) p.oy = Math.sin(t * 2.4) * 2.5 - 3;
        break;
      }
      case 'run': {
        const ph = t * (a.runRate || 13);
        p.oy = -Math.abs(Math.sin(ph)) * 2.4 - (a.floaty ? 3 : 0);
        const sq = Math.cos(ph * 2) * 0.04;
        p.sy = 1 - sq; p.sx = 1 + sq;
        p.rot = 0.07;
        break;
      }
      case 'attack': {
        const st = a.style || 'melee';
        if (st === 'melee' || st === 'dual') {
          if (k < 0.32) { const q = k / 0.32; p.rot = -0.18 * q; p.ox = -2 * q; p.sy = 1 + 0.04 * q; }
          else if (k < 0.55) { const q = U.ease.outCubic((k - 0.32) / 0.23); p.rot = -0.18 + 0.42 * q; p.ox = -2 + 9 * q; p.sx = 1 + 0.08 * q; p.sy = 1 - 0.06 * q; }
          else { const q = U.ease.outCubic((k - 0.55) / 0.45); p.rot = 0.24 * (1 - q); p.ox = 7 * (1 - q); }
        } else if (st === 'heavy') {
          if (k < 0.45) { const q = U.ease.outCubic(k / 0.45); p.rot = -0.28 * q; p.oy = -5 * q; p.sy = 1 + 0.08 * q; p.ox = -3 * q; }
          else if (k < 0.6) { const q = (k - 0.45) / 0.15; p.rot = -0.28 + 0.6 * q; p.oy = -5 + 5 * q; p.ox = -3 + 11 * q; p.sy = 1.08 - 0.2 * q; p.sx = 1 + 0.15 * q; }
          else { const q = U.ease.outCubic((k - 0.6) / 0.4); p.rot = 0.32 * (1 - q); p.ox = 8 * (1 - q); p.sy = 0.88 + 0.12 * q; p.sx = 1.15 - 0.15 * q; }
        } else if (st === 'thrust') {
          if (k < 0.35) { const q = k / 0.35; p.ox = -4 * q; p.sx = 0.95; }
          else if (k < 0.55) { const q = U.ease.outCubic((k - 0.35) / 0.2); p.ox = -4 + 14 * q; p.sx = 1.12; p.sy = 0.94; p.rot = 0.06; }
          else { const q = U.ease.outCubic((k - 0.55) / 0.45); p.ox = 10 * (1 - q); }
        } else if (st === 'fist') {
          const jab = Math.sin(k * Math.PI * 3);
          p.ox = Math.max(0, jab) * 6; p.rot = jab * 0.08; p.sx = 1 + Math.max(0, jab) * 0.06;
        } else if (st === 'ranged' || st === 'gun') {
          if (k < 0.4) { const q = k / 0.4; p.ox = -1 * q; p.rot = -0.04 * q; }
          else { const q = U.ease.outCubic((k - 0.4) / 0.6); const r = (1 - q) * (st === 'gun' ? 5 : 3); p.ox = -1 - r; p.rot = -0.04 - r * 0.02; p.sx = 1 - r * 0.01; }
        } else if (st === 'cast') {
          const q = Math.sin(k * Math.PI);
          p.oy = -4 * q; p.sy = 1 + 0.07 * q; p.sx = 1 - 0.03 * q; p.rot = -0.05 * q;
        } else if (st === 'bite' || st === 'lunge') {
          const q = Math.sin(k * Math.PI);
          p.ox = 10 * q; p.rot = 0.12 * q; p.oy = -3 * q; p.sx = 1 + 0.1 * q;
        } else if (st === 'slam') {
          const q = k < 0.5 ? U.ease.outCubic(k / 0.5) : 1 - U.ease.outCubic((k - 0.5) / 0.5);
          p.oy = -10 * q; p.sy = k < 0.5 ? 1 + 0.1 * q : 0.85 + 0.15 * (1 - q);
        }
        break;
      }
      case 'cast': {
        const q = Math.sin(Math.min(1, k) * Math.PI);
        p.oy = -5 * q; p.sy = 1 + 0.08 * q; p.sx = 1 - 0.04 * q;
        break;
      }
      case 'hurt': {
        const q = 1 - k;
        p.ox = -4 * q; p.rot = -0.14 * q; p.sx = 1 - 0.06 * q; p.sy = 1 + 0.06 * q;
        p.ox += Math.sin(k * 40) * q;
        break;
      }
      case 'dodge': {
        p.sx = 1.15; p.sy = 0.88; p.rot = -0.18; p.oy = -Math.sin(k * Math.PI) * 6;
        break;
      }
      case 'stun': {
        p.rot = Math.sin(t * 9) * 0.09; p.sy = 0.96;
        break;
      }
      case 'die': {
        const q = U.ease.outCubic(Math.min(1, k * 1.6));
        p.rot = -1.35 * q; p.oy = -Math.sin(Math.min(1, k * 2) * Math.PI) * 6;
        p.ox = -6 * q; p.sy = 1 - 0.1 * q;
        p.alpha *= k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1;
        break;
      }
      case 'spawn': {
        const q = U.ease.outBack(Math.min(1, k));
        p.sy = q; p.sx = 2 - Math.min(1, q); p.alpha *= Math.min(1, k * 2);
        break;
      }
      case 'charge': { // boss wind-up shiver
        p.ox = Math.sin(t * 60) * 1.2; p.sy = 1 + 0.05 * Math.sin(k * Math.PI); p.rot = -0.08 * k;
        break;
      }
    }
    if (a.frozen > 0) { p.ox = 0; p.rot = 0; p.sx = 1; p.sy = 1; }
    return p;
  }

  function frameRect(a, img) {
    const meta = A().meta[a.spriteKey];
    if (!meta || !meta.anims) return null;
    const an = meta.anims[a.anim] || meta.anims.idle;
    if (!an) return null;
    const f = Math.floor((a.animT || 0) * (an.fps || 8)) % an.frames;
    return { sx: (an.col || 0) * meta.frameW + f * meta.frameW, sy: an.row * meta.frameH, w: meta.frameW, h: meta.frameH };
  }

  SS.Sprite = {
    pose,
    image: baseImage,
    shadow(ctx, a) {
      if (a.noShadow) return;
      const img = A().get(a.spriteKey);
      const w = (a.shadowW || Math.min(img.width, 60) * 0.42) * (a.scale || 1);
      const lift = U.clamp(1 - (a.z || 0) / 60, 0.3, 1);
      ctx.globalAlpha = 0.38 * lift * (a.alpha ?? 1);
      ctx.fillStyle = '#0a0612';
      ctx.beginPath(); ctx.ellipse(Math.round(a.x), Math.round(a.y), w * lift, w * 0.3 * lift, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    },
    draw(ctx, a, time) {
      const img = baseImage(a);
      const p = pose(a, time);
      if (p.alpha <= 0) return;
      const fr = frameRect(a, img);
      const w = fr ? fr.w : img.width, h = fr ? fr.h : img.height;
      const face = (a.facing || 1) * (a.nativeFacing || 1);
      const sc = a.scale || 1;
      const ay = a.anchorY ?? 1; // 1 = bottom
      ctx.save();
      ctx.translate(Math.round(a.x + p.ox * (a.facing || 1)), Math.round(a.y - (a.z || 0) + p.oy));
      ctx.rotate(p.rot * (a.facing || 1));
      ctx.scale(face * p.sx * sc, p.sy * sc);
      ctx.globalAlpha = p.alpha;
      // aura outline (elites / bosses / rarity glow)
      if (a.outline) {
        const o = A().variant(a.spriteKey, 'flash', a.outline, 1);
        ctx.globalAlpha = p.alpha * (0.55 + 0.35 * Math.sin(time * 5));
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          if (fr) ctx.drawImage(o, fr.sx, fr.sy, w, h, -w / 2 + dx, -h * ay + dy, w, h);
          else ctx.drawImage(o, -w / 2 + dx, -h * ay + dy);
        }
        ctx.globalAlpha = p.alpha;
      }
      if (fr) ctx.drawImage(img, fr.sx, fr.sy, w, h, -w / 2, -h * ay, w, h);
      else ctx.drawImage(img, -w / 2, -h * ay);
      // hit flash / status overlays
      const overlays = [];
      if (a.flash > 0) overlays.push(['#ffffff', Math.min(1, a.flash * 1.4)]);
      if (a.frozen > 0) overlays.push(['#8fd8ff', 0.55]);
      if (a.burning > 0) overlays.push(['#ff6a20', 0.22 + 0.12 * Math.sin(time * 20)]);
      if (a.poisoned > 0) overlays.push(['#7dff6a', 0.2]);
      if (a.shieldT > 0) overlays.push(['#ffe9a0', 0.15 + 0.1 * Math.sin(time * 8)]);
      if (a.enraged) overlays.push(['#ff2040', 0.18 + 0.1 * Math.sin(time * 10)]);
      for (const [col, al] of overlays) {
        const f = A().variant(a.spriteKey, 'flash', col, 1);
        ctx.globalAlpha = p.alpha * al;
        if (fr) ctx.drawImage(f, fr.sx, fr.sy, w, h, -w / 2, -h * ay, w, h);
        else ctx.drawImage(f, -w / 2, -h * ay);
      }
      ctx.restore();
      a._drawW = w * sc; a._drawH = h * sc;
    },
    // Snapshot for afterimage ghosts
    ghost(particles, a, color = '#88ccff', life = 0.25) {
      const img = A().variant(a.spriteKey, 'flash', color, 1);
      const face = (a.facing || 1) * (a.nativeFacing || 1);
      particles.add({ type: 'ghost', img, x: a.x, y: a.y - (a.z || 0), sx: face * (a.scale || 1), sy: a.scale || 1, life, alpha: 0.5, add: true, layer: 1 });
    },
  };
})();
