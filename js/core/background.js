// SOULSHARD — layered world backgrounds.
// Sky gradient + celestial bodies, the supplied world vista art (far layer), procedurally generated
// tileable pixel-art silhouette layers (mountains, castles, dunes, spires...) with parallax, a tiled
// ground built from the supplied tiles + decals, mid/foreground props, weather particles and static lights.
(function () {
  const SS = window.SS;
  const U = SS.U;
  const W = 960; // period of tileable layers (game px)
  const HORIZON = 150;
  SS.GROUND_TOP = 158; // top of the walkable band
  SS.GROUND_BOTTOM = 252;

  // ---------- silhouette painters (draw into an offscreen layer canvas) ----------
  const P = {
    ridge(rng, amp, base, octaves = [2, 3, 5, 8, 13, 21], rough = 1) {
      const ph = octaves.map(() => rng() * Math.PI * 2);
      const am = octaves.map((k, i) => amp / Math.pow(i + 1, 1.15 / rough) * rng.range(0.6, 1));
      const h = new Float32Array(W);
      for (let x = 0; x < W; x++) {
        let v = 0;
        octaves.forEach((k, i) => { v += Math.sin((x / W) * Math.PI * 2 * k + ph[i]) * am[i]; });
        h[x] = Math.round(base - Math.abs(v) * 0.6 - v * 0.4);
      }
      return h;
    },
    fillRidge(g, h, color, rim) {
      for (let x = 0; x < W; x++) {
        if (rim) { g.fillStyle = rim; g.fillRect(x, h[x], 1, 1); }
        g.fillStyle = color; g.fillRect(x, h[x] + (rim ? 1 : 0), 1, 270 - h[x]);
      }
    },
    mountains(g, rng, L) {
      const h = P.ridge(rng, L.amp || 50, L.y, [2, 3, 5, 9, 15, 27], 1.2);
      P.fillRidge(g, h, L.color, L.rim);
      if (L.snow) { // snow caps on peaks
        g.fillStyle = L.snow;
        let min = 999; for (let x = 0; x < W; x++) min = Math.min(min, h[x]);
        for (let x = 0; x < W; x++) { const d = h[x] - min; if (d < (L.amp || 50) * 0.35) { const sh = Math.max(1, Math.round(((L.amp || 50) * 0.35 - d) * 0.5)); g.fillRect(x, h[x], 1, sh); } }
      }
    },
    hills(g, rng, L) { P.fillRidge(g, P.ridge(rng, L.amp || 18, L.y, [2, 3, 4, 7], 0.7), L.color, L.rim); },
    dunes(g, rng, L) {
      P.hills(g, rng, L);
      for (let i = 0; i < (L.n || 3); i++) { // pyramids
        const cx = rng.int(40, W - 40), s = rng.int(18, 40), by = L.y - 2;
        for (let r = 0; r < s; r++) { g.fillStyle = r % 6 === 0 ? L.rim : L.color; g.fillRect(cx - (s - r), by - r, (s - r) * 2, 1); }
        g.fillStyle = L.rim; for (let r = 0; r < s; r++) g.fillRect(cx - (s - r), by - r, 1, 1);
      }
    },
    trees(g, rng, L) {
      const kinds = L.kinds || ['pine'];
      for (let x = -10; x < W + 10; x += rng.int(L.gap ? L.gap[0] : 6, L.gap ? L.gap[1] : 14)) {
        const kind = rng.pick(kinds); const hgt = rng.int(L.h[0], L.h[1]); const by = L.y + rng.int(-3, 3);
        const xx = ((x % W) + W) % W;
        const draw = (ox) => {
          if (kind === 'pine') {
            for (let r = 0; r < hgt; r++) { const w = Math.max(1, Math.round((r / hgt) * hgt * 0.38 + ((r % 5) < 2 ? 1 : 0))); g.fillStyle = L.color; g.fillRect(ox - w, by - hgt + r, w * 2 + 1, 1); }
            g.fillStyle = L.rim || L.color; g.fillRect(ox, by - hgt, 1, 2);
          } else if (kind === 'round') {
            const r = Math.round(hgt * 0.42);
            g.fillStyle = L.color; g.fillRect(ox - 1, by - hgt * 0.5, 3, hgt * 0.5);
            for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(ox + rng.int(-r / 2, r / 2), by - hgt + r + rng.int(-2, 3), r * rng.range(0.6, 1), 0, Math.PI * 2); g.fill(); }
            if (L.rim) { g.fillStyle = L.rim; g.fillRect(ox - r / 2, by - hgt + 1, r, 1); }
          } else if (kind === 'dead') {
            g.strokeStyle = L.color; g.lineWidth = 2;
            g.beginPath(); g.moveTo(ox, by); g.lineTo(ox + rng.int(-2, 2), by - hgt); g.stroke();
            g.lineWidth = 1;
            for (let b = 0; b < 4; b++) { const yy = by - hgt * rng.range(0.4, 0.95), d = rng.pick([-1, 1]); g.beginPath(); g.moveTo(ox, yy); g.lineTo(ox + d * rng.int(4, 10), yy - rng.int(3, 8)); g.stroke(); }
          } else if (kind === 'palm') {
            g.fillStyle = L.color; g.fillRect(ox, by - hgt, 2, hgt);
            for (let b = 0; b < 5; b++) { const ang = -Math.PI / 2 + (b - 2) * 0.6; for (let s = 0; s < 9; s++) g.fillRect(ox + Math.cos(ang) * s, by - hgt + Math.sin(ang) * s * 0.6 + s * s * 0.06, 2, 1); }
          }
        };
        draw(xx); if (xx < 30) draw(xx + W); if (xx > W - 30) draw(xx - W);
      }
      if (L.fill) { g.fillStyle = L.color; g.fillRect(0, L.y, W, 270 - L.y); }
    },
    castle(g, rng, L) {
      let x = rng.int(0, 60);
      while (x < W - 30) {
        const w = rng.int(14, 34), h = rng.int(L.h[0], L.h[1]); const by = L.y;
        g.fillStyle = L.color; g.fillRect(x, by - h, w, h + 40);
        for (let c = 0; c < w; c += 4) g.fillRect(x + c, by - h - 3, 2, 3); // crenels
        if (rng() < 0.6) { // spire
          const sh = rng.int(10, 26);
          for (let r = 0; r < sh; r++) { const ww = Math.round((r / sh) * (w / 2 + 2)); g.fillRect(x + w / 2 - ww, by - h - sh + r, ww * 2, 1); }
          if (L.rim) { g.fillStyle = L.rim; g.fillRect(Math.round(x + w / 2), by - h - sh - 3, 1, 3); }
        }
        if (L.window) { // lit windows
          g.fillStyle = L.window;
          for (let wy = by - h + 6; wy < by - 6; wy += rng.int(7, 12)) for (let wx = x + 3; wx < x + w - 3; wx += rng.int(5, 9)) if (rng() < 0.4) g.fillRect(wx, wy, 1, 2);
        }
        x += w + rng.int(-6, 30);
        // wall between towers
        g.fillStyle = L.color; g.fillRect(x - 20, by - h * 0.35, 30, 60);
      }
    },
    ruins(g, rng, L) {
      for (let x = rng.int(0, 30); x < W - 10; x += rng.int(18, 60)) {
        const h = rng.int(L.h[0], L.h[1]); const w = rng.int(5, 9);
        g.fillStyle = L.color; g.fillRect(x, L.y - h, w, h + 40);
        g.fillRect(x - 1, L.y - h, w + 2, 2);
        // broken top
        g.clearRect(x + rng.int(0, w - 2), L.y - h, rng.int(1, 3), rng.int(1, 4));
        if (L.rim) { g.fillStyle = L.rim; g.fillRect(x, L.y - h + 2, 1, h - 2); }
        if (rng() < 0.3) { // arch
          const aw = rng.int(18, 30); g.fillStyle = L.color;
          g.fillRect(x, L.y - h, aw, 4); g.fillRect(x + aw, L.y - h, w, h + 40);
          x += aw;
        }
      }
    },
    spires(g, rng, L) {
      for (let x = rng.int(0, 20); x < W; x += rng.int(8, 30)) {
        const h = rng.int(L.h[0], L.h[1]); const w = rng.int(3, 9); const lean = rng.range(-0.25, 0.25);
        for (let r = 0; r < h; r++) {
          const ww = Math.max(1, Math.round((r / h) * w)); const ox = Math.round(x + lean * (h - r));
          g.fillStyle = L.color; g.fillRect(ox - ww, L.y - h + r, ww * 2, 1);
          if (L.rim) { g.fillStyle = L.rim; g.fillRect(ox - ww, L.y - h + r, 1, 1); }
        }
      }
      g.fillStyle = L.color; g.fillRect(0, L.y, W, 270);
    },
    tombs(g, rng, L) {
      P.hills(g, rng, { y: L.y + 4, amp: 6, color: L.color, rim: L.rim });
      for (let x = rng.int(0, 10); x < W - 6; x += rng.int(10, 26)) {
        const by = L.y + rng.int(0, 4); g.fillStyle = L.color;
        const t = rng.int(0, 3);
        if (t === 0) { g.fillRect(x, by - 9, 6, 9); g.fillRect(x + 1, by - 10, 4, 1); }
        else if (t === 1) { g.fillRect(x + 2, by - 12, 2, 12); g.fillRect(x, by - 9, 6, 2); }
        else if (t === 2) { g.fillRect(x, by - 6, 8, 6); }
        else P.trees(g, rng, { y: by, h: [16, 30], kinds: ['dead'], color: L.color, gap: [400, 500] });
      }
    },
    clouds(g, rng, L) {
      for (let i = 0; i < (L.n || 14); i++) {
        const cx = rng.int(0, W), cy = L.y + rng.int(-L.spread || -20, L.spread || 20), s = rng.int(8, 22);
        for (let j = 0; j < 6; j++) {
          const px = cx + rng.int(-s, s), py = cy + rng.int(-s / 3, s / 4), r = rng.int(s / 3, s * 0.7);
          for (const ox of [0, W, -W]) { g.fillStyle = L.color; g.beginPath(); g.arc(px + ox, py, r, 0, Math.PI * 2); g.fill(); if (L.rim) { g.fillStyle = L.rim; g.fillRect(px + ox - r / 2, py - r, r, 1); } }
        }
      }
    },
    islands(g, rng, L) {
      for (let x = rng.int(0, 60); x < W - 40; x += rng.int(70, 150)) {
        const w = rng.int(24, 60), y = L.y + rng.int(-25, 15);
        for (let r = 0; r < w * 0.6; r++) { const ww = Math.round(w / 2 * (1 - r / (w * 0.6))); g.fillStyle = L.color; g.fillRect(x + w / 2 - ww, y + r, ww * 2, 1); }
        g.fillStyle = L.rim || L.color; g.fillRect(x, y - 2, w, 3);
        if (L.temple && rng() < 0.7) { g.fillStyle = L.color; const tx = x + w / 2 - 8; g.fillRect(tx, y - 14, 16, 12); for (let c = 0; c < 16; c += 4) g.fillRect(tx + c, y - 18, 2, 4); g.fillRect(tx - 2, y - 19, 20, 2); }
      }
    },
    volcano(g, rng, L) {
      P.mountains(g, rng, { y: L.y + 20, amp: 24, color: L.color, rim: L.rim });
      for (let i = 0; i < 2; i++) {
        const cx = rng.int(100, W - 100) + i * 200, h = rng.int(70, 100), base = L.y + 20;
        for (let r = 0; r < h; r++) { const ww = Math.round(8 + (r / h) * h * 1.1); g.fillStyle = L.color; g.fillRect(cx - ww, base - h + r, ww * 2, 1); }
        g.fillStyle = L.glow; g.fillRect(cx - 7, base - h, 14, 2);
        for (let s = 0; s < 4; s++) { let lx = cx + rng.int(-5, 5); for (let r = 0; r < h * rng.range(0.3, 0.8); r++) { lx += rng.int(-1, 1); g.fillRect(lx, base - h + r, 1, 1); } }
      }
    },
    chains(g, rng, L) {
      g.fillStyle = L.color;
      for (let x = rng.int(0, 40); x < W; x += rng.int(30, 90)) {
        const len = rng.int(40, 120);
        for (let y = 0; y < len; y += 4) { g.fillRect(x + (y % 8 === 0 ? 0 : 1), y, 2, 3); }
        if (rng() < 0.5) { const s = rng.int(6, 14); g.fillRect(x - s / 2, len, s, s * 0.7); }
      }
      for (let i = 0; i < 8; i++) { // floating rocks
        const x = rng.int(0, W), y = rng.int(40, 120), s = rng.int(5, 16);
        for (let r = 0; r < s; r++) { const ww = Math.round((1 - r / s) * s); g.fillRect(x - ww / 2, y + r, ww, 1); }
        if (L.rim) { g.fillStyle = L.rim; g.fillRect(x - s / 2, y - 1, s, 1); g.fillStyle = L.color; }
      }
    },
    spikes(g, rng, L) {
      for (let x = 0; x < W; x += rng.int(4, 14)) {
        const h = rng.int(L.h[0], L.h[1]);
        for (let r = 0; r < h; r++) { const ww = Math.max(1, Math.round((r / h) * rng.range(3, 6))); g.fillStyle = L.color; g.fillRect(x - ww, L.y - h + r, ww * 2, 1); }
        if (L.rim) { g.fillStyle = L.rim; g.fillRect(x, L.y - h, 1, 3); }
      }
      g.fillStyle = L.color; g.fillRect(0, L.y, W, 270);
    },
    // detailed tree-line: generated pixel-art props stamped along the horizon, then pushed back with
    // an atmospheric tint so they read as depth rather than as a flat silhouette
    sprites(g, rng, L) {
      const keys = L.keys || []; if (!keys.length) return;
      const stamp = (img, x, y, s, flip) => {
        g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(flip ? -s : s, s);
        g.drawImage(img, -Math.round(img.width / 2), -img.height); g.restore();
      };
      for (let x = rng.int(0, 10); x < W; x += rng.int(L.gap[0], L.gap[1])) {
        const img = SS.Assets.get(rng.pick(keys)); const s = rng.range(L.s[0], L.s[1]); const flip = rng() < 0.5; const y = L.y + rng.int(-3, 3);
        stamp(img, x, y, s, flip);
        const half = img.width * s / 2;
        if (x < half) stamp(img, x + W, y, s, flip); if (x > W - half) stamp(img, x - W, y, s, flip);
      }
      g.fillStyle = L.tint; g.fillRect(0, L.y - 1, W, 270);
      g.globalCompositeOperation = 'source-atop'; g.globalAlpha = L.amt;
      g.fillStyle = L.tint; g.fillRect(0, 0, W, 270);
      // soft rim light along the top of the tree-line
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    },
  };

  class Background {
    constructor(theme, seed = 1) {
      this.theme = theme; this.time = 0;
      const rng = U.rng(seed * 7919 + 13);
      this.set = (SS.PropGen && SS.PropGen.SETS[theme.gen]) || null;
      const layerDefs = (theme.layers || []).slice();
      if (this.set && this.set.layer) layerDefs.push(Object.assign({ type: 'sprites', y: 154, gap: [12, 26], s: [0.62, 0.86], f: 0.62 }, this.set.layer));
      this.layers = layerDefs.map((L, i) => {
        const c = document.createElement('canvas'); c.width = W; c.height = 270;
        const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
        (P[L.type] || P.hills)(g, U.rng(seed * 31 + i * 101), L);
        return { canvas: c, f: L.f ?? 0.2 + i * 0.15, glowLine: L.glowLine };
      });
      this.ground = this._buildGround(theme.ground || {}, rng);
      this.props = this._placeProps(theme, rng);
      this.weather = [];
      this.stars = Array.from({ length: theme.stars ? 70 : 0 }, () => ({ x: rng.range(0, SS.VW), y: rng.range(0, HORIZON - 30), s: rng() < 0.15 ? 2 : 1, tw: rng.range(0, 6) }));
    }

    _buildGround(G, rng) {
      const c = document.createElement('canvas'); c.width = 384; c.height = 96;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      const tile = SS.Assets.get('tile/' + (G.tile || 'grass'));
      // use only the tile's interior (supplied tiles have a bevelled border that reads as a grid)
      const inset = Math.max(3, Math.floor(Math.min(tile.width, tile.height) * 0.2));
      const tw = Math.max(6, tile.width - inset * 2), th = Math.max(6, tile.height - inset * 2);
      g.fillStyle = G.base || '#334'; g.fillRect(0, 0, c.width, c.height);
      const stamp = (x, y, a) => {
        g.save(); g.globalAlpha = a; g.translate(Math.round(x), Math.round(y));
        if (rng() < 0.5) { g.translate(tw, 0); g.scale(-1, 1); }
        if (rng() < 0.5) { g.translate(0, th); g.scale(1, -1); }
        g.drawImage(tile, inset, inset, tw, th, 0, 0, tw, th); g.restore();
      };
      // wrap-around stamping so the pattern tiles seamlessly
      const wrapStamp = (x, y, a) => { for (const dx of [0, -c.width]) for (const dy of [0, -c.height]) stamp(x + dx, y + dy, a); };
      for (let y = 0; y < c.height; y += th) for (let x = 0; x < c.width; x += tw) wrapStamp(x + (Math.floor(y / th) % 2 ? tw / 2 : 0), y, 1);
      for (let i = 0; i < (c.width * c.height) / (tw * th) * 1.2; i++) wrapStamp(rng.int(0, c.width), rng.int(0, c.height), 0.55);
      // large soft light/dark patches break up repetition
      for (let i = 0; i < 26; i++) {
        const x = rng.int(0, c.width), y = rng.int(0, c.height), rx = rng.int(14, 46), ry = rx * rng.range(0.3, 0.5);
        g.fillStyle = rng() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.06)';
        for (const dx of [0, -c.width, c.width]) for (const dy of [0, -c.height, c.height]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
      }
      if (G.tint) { g.globalCompositeOperation = G.tintMode || 'multiply'; g.globalAlpha = G.tintAmt ?? 0.6; g.fillStyle = G.tint; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      // decals
      for (let i = 0; i < (G.decals || 40); i++) {
        const x = rng.int(0, c.width - 2), y = rng.int(0, c.height - 2);
        g.fillStyle = rng.pick(G.decalColors || ['rgba(255,255,255,0.12)', 'rgba(0,0,0,0.18)']);
        const k = rng.int(0, 2);
        if (k === 0) g.fillRect(x, y, 1, 1); else if (k === 1) g.fillRect(x, y, 2, 1); else { g.fillRect(x, y, 1, 2); g.fillRect(x + 1, y + 1, 1, 1); }
      }
      if (G.cracks) { // glowing cracks (lava, crystal, void)
        g.strokeStyle = G.cracks; g.lineWidth = 1;
        for (let i = 0; i < 6; i++) { let x = rng.int(0, c.width), y = rng.int(0, c.height); g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += rng.int(-6, 6); y += rng.int(-3, 3); g.lineTo(x, y); } g.stroke(); }
      }
      return { canvas: c, pattern: null };
    }

    _placeProps(theme, rng) {
      const out = [];
      const list = theme.props || [];
      const set = this.set;
      const backList = set ? set.back : list, foreList = set ? set.fore.concat(list.slice(0, 2)) : list;
      if (!backList.length) return out;
      // tall props along the back edge of the arena (generated set mixed with the supplied props)
      for (let x = -200; x < 6000; x += rng.int(22, 58)) {
        const key = set && rng() < 0.3 && list.length ? rng.pick(list) : rng.pick(backList);
        out.push({ key, x: x + rng.int(-8, 8), y: SS.GROUND_TOP + rng.int(-7, 5), back: true, flip: rng() < 0.5, s: rng.range(0.82, 1.05) });
      }
      // foreground silhouettes (drawn dark, with extra parallax, in front of the action)
      for (let x = -200; x < 6000; x += rng.int(120, 260)) {
        out.push({ key: rng.pick(foreList), x, y: SS.GROUND_BOTTOM + rng.int(26, 38), back: false, flip: rng() < 0.5, s: rng.range(1.0, 1.3) });
      }
      // small ground details: grass tufts, flowers, pebbles, mushrooms, shards...
      if (set && set.decor.length) {
        for (let x = -200; x < 6000; x += rng.int(10, 24)) {
          const edge = rng() < 0.45; // denser along the far edge of the walkable band
          out.push({ key: rng.pick(set.decor), x: x + rng.int(-6, 6), y: edge ? SS.GROUND_TOP - rng.int(4, 9) : rng.int(SS.GROUND_TOP + 4, SS.GROUND_BOTTOM + 14), back: true, decor: true, flip: rng() < 0.5, s: 1 });
        }
      }
      out.sort((a, b) => a.y - b.y);
      // light-emitting props (lava rocks, crystals, glowing mushrooms)
      this.genLights = {};
      if (set) for (const p of out) if (p.key.startsWith('gen/') && !(p.key in this.genLights)) this.genLights[p.key] = SS.PropGen.light(p.key, theme);
      return out;
    }

    update(dt, cam) {
      this.time += dt;
      const th = this.theme; const w = th.weather;
      if (!w) return;
      const want = w.count || 40;
      while (this.weather.length < want) this.weather.push(this._spawnWeather(w, true));
      for (const p of this.weather) {
        p.x += (p.vx + Math.sin(this.time * p.sw + p.ph) * p.swa) * dt; p.y += p.vy * dt; p.t += dt;
        if (p.y > SS.VH + 8 || p.y < -10 || p.x < -20 || p.x > SS.VW + 20 || p.t > p.life) Object.assign(p, this._spawnWeather(w, false));
      }
    }
    _spawnWeather(w, init) {
      const p = { t: 0, life: U.rand(4, 10), ph: U.rand(0, 6), sw: U.rand(1, 3), swa: w.sway || 10, size: U.rand(w.size[0], w.size[1]), color: U.pick(w.colors), add: !!w.add };
      p.vx = U.rand(w.vx[0], w.vx[1]); p.vy = U.rand(w.vy[0], w.vy[1]);
      p.x = U.rand(-10, SS.VW + 10);
      if (init) p.y = U.rand(0, SS.VH);
      else if (p.vy > 0) p.y = -6; else if (p.vy < 0) p.y = SS.VH + 4; else p.y = U.rand(0, SS.VH);
      if (Math.abs(p.vx) > Math.abs(p.vy) * 2 && !init) { p.x = p.vx > 0 ? -10 : SS.VW + 10; p.y = U.rand(0, SS.VH); }
      p.kind = w.kind;
      return p;
    }

    // Sky + far layers in screen space (parallax), before the camera transform
    drawFar(ctx, cam) {
      const th = this.theme; const t = this.time;
      const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 20);
      th.sky.forEach((c, i) => g.addColorStop(i / (th.sky.length - 1), c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, SS.VW, SS.VH);
      for (const s of this.stars) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + s.tw)); ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, s.s, s.s); }
      ctx.globalAlpha = 1;
      if (th.sun) { // sun / moon with glow
        const S = th.sun; const sx = S.x - cam.x * 0.01 % 40;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(SS.glowTex(S.glow), sx - S.r * 4, S.y - S.r * 4, S.r * 8, S.r * 8);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = S.color; ctx.beginPath(); ctx.arc(sx, S.y, S.r, 0, Math.PI * 2); ctx.fill();
      }
      if (th.aurora) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          ctx.globalAlpha = 0.12;
          ctx.fillStyle = th.aurora[i % th.aurora.length];
          for (let x = 0; x < SS.VW; x += 2) { const y = 30 + i * 10 + Math.sin(x * 0.02 + t * 0.5 + i) * 10 + Math.sin(x * 0.05 - t * 0.3) * 5; ctx.fillRect(x, y, 2, 18 + Math.sin(x * 0.03 + t) * 6); }
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      // supplied vista art — far layer, mirrored tiling for seamless scroll
      if (th.vista) {
        const img = SS.Assets.get(th.vista);
        const sc = th.vistaScale || Math.ceil((HORIZON + 12) / img.height);
        const w = img.width * sc, h = img.height * sc;
        const y = HORIZON + 14 - h + (th.vistaY || 0);
        const off = ((cam.x * 0.06) % (w * 2) + w * 2) % (w * 2);
        ctx.globalAlpha = th.vistaAlpha ?? 0.9;
        for (let x = -off; x < SS.VW; x += w * 2) {
          ctx.drawImage(img, Math.round(x), y, w, h);
          ctx.save(); ctx.translate(Math.round(x + w * 2), y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, w, h); ctx.restore();
        }
        ctx.globalAlpha = 1;
        // atmospheric haze over vista to blend it into the scene palette
        const hz = ctx.createLinearGradient(0, 0, 0, HORIZON + 14);
        // kept light so the vista art stays crisp and readable
        hz.addColorStop(0, U.rgba(th.haze || th.fog, (th.hazeTop ?? 0.15) * 0.5));
        hz.addColorStop(1, U.rgba(th.haze || th.fog, (th.hazeBottom ?? 0.55) * 0.55));
        ctx.fillStyle = hz; ctx.fillRect(0, 0, SS.VW, HORIZON + 14);
      }
      // procedural silhouette layers
      const zl = cam.z;
      for (const L of this.layers) {
        const s = 1 + (zl - 1) * L.f;
        const off = (((cam.x * L.f) % W) + W) % W;
        ctx.save();
        ctx.translate(SS.VW / 2, HORIZON); ctx.scale(s, s); ctx.translate(-SS.VW / 2, -HORIZON);
        ctx.drawImage(L.canvas, -off, 0); ctx.drawImage(L.canvas, -off + W, 0);
        ctx.restore();
      }
      // fog band at horizon
      const fg = ctx.createLinearGradient(0, HORIZON - 30, 0, HORIZON + 20);
      fg.addColorStop(0, U.rgba(th.fog, 0)); fg.addColorStop(0.6, U.rgba(th.fog, (th.fogAmt ?? 0.45) * 0.6)); fg.addColorStop(1, U.rgba(th.fog, 0));
      ctx.fillStyle = fg; ctx.fillRect(0, HORIZON - 30, SS.VW, 50);
      if (th.rays) { // god rays
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 5; i++) {
          const x = ((i * 120 - cam.x * 0.03 + t * 4) % 600) - 60;
          ctx.globalAlpha = 0.05 + 0.03 * Math.sin(t + i);
          ctx.fillStyle = th.rays;
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x + 110, HORIZON + 40); ctx.lineTo(x + 50, HORIZON + 40); ctx.fill();
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
    }

    // Ground + back props in world space (inside camera transform)
    drawGround(ctx, cam) {
      const th = this.theme;
      const left = cam.x - SS.VW / 2 / cam.z - 40, right = cam.x + SS.VW / 2 / cam.z + 40;
      if (!this.ground.pattern) this.ground.pattern = ctx.createPattern(this.ground.canvas, 'repeat');
      ctx.fillStyle = this.ground.pattern;
      ctx.fillRect(Math.floor(left), SS.GROUND_TOP - 12, right - left, 200);
      // depth shading: far = fogged, near = darker vignette
      const gg = ctx.createLinearGradient(0, SS.GROUND_TOP - 12, 0, SS.VH + 40);
      gg.addColorStop(0, U.rgba(th.fog, 0.45)); gg.addColorStop(0.12, U.rgba(th.fog, 0.08)); gg.addColorStop(0.55, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(0,0,0,0.38)');
      ctx.fillStyle = gg; ctx.fillRect(Math.floor(left), SS.GROUND_TOP - 12, right - left, 200);
      // ground edge highlight
      ctx.fillStyle = U.rgba(th.edge || th.fog, 0.35); ctx.fillRect(Math.floor(left), SS.GROUND_TOP - 12, right - left, 1);
      for (const p of this.props) if (p.back && p.x > left - 60 && p.x < right + 60) this._drawProp(ctx, p);
    }
    _drawProp(ctx, p, dark) {
      const img = dark ? SS.Assets.variant(p.key, 'tint', this.theme.fgTint || '#1a1028', 0.85) : SS.Assets.get(p.key);
      ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.scale(p.flip ? -p.s : p.s, p.s);
      if (!dark && !p.decor) { ctx.fillStyle = 'rgba(10,6,18,0.3)'; ctx.beginPath(); ctx.ellipse(0, 0, img.width * 0.35, 3, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.drawImage(img, -img.width / 2, -img.height + 2);
      ctx.restore();
    }
    // Foreground silhouettes (inside camera transform, after actors) with extra parallax
    drawFore(ctx, cam) {
      const f = 1.25;
      const left = cam.x - SS.VW / 2 / cam.z - 80, right = cam.x + SS.VW / 2 / cam.z + 80;
      for (const p of this.props) {
        if (p.back) continue;
        const px = p.x - (cam.x * (f - 1));
        if (px < left || px > right) continue;
        this._drawProp(ctx, Object.assign({}, p, { x: px }), true);
      }
    }
    addLights(r, cam) {
      const th = this.theme; const gl = this.genLights || {};
      const left = cam.x - SS.VW, right = cam.x + SS.VW;
      for (const p of this.props) {
        if (!p.back || p.x < left || p.x > right) continue;
        const L = (th.propLights && th.propLights[p.key]) || gl[p.key];
        if (!L) continue;
        r.addLight(p.x, p.y - (L.dy ?? 16) * p.s, L.r, L.color, L.i * (0.85 + 0.15 * Math.sin(this.time * (L.dy ? 2 : 6) + p.x)));
      }
    }
    // Weather in screen space
    drawWeather(ctx) {
      for (const p of this.weather) {
        const a = Math.min(1, p.t * 2, (p.life - p.t) * 2);
        ctx.globalAlpha = Math.max(0, a) * (p.kind === 'fog' ? 0.12 : 0.85);
        ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
        if (p.kind === 'fog') ctx.drawImage(SS.glowTex(p.color), p.x - p.size, p.y - p.size * 0.4, p.size * 2, p.size * 0.8);
        else if (p.kind === 'streak') { ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size * 4), 1); }
        else if (p.kind === 'leaf') { // tumbling leaf: a 2-tone pixel leaf that flips as it spins
          const x = Math.round(p.x), y = Math.round(p.y), spin = Math.sin(p.t * p.sw * 2.4 + p.ph), s = Math.round(p.size);
          ctx.fillStyle = p.color;
          if (Math.abs(spin) > 0.35) { ctx.fillRect(x, y, s + 1, s - 1 || 1); ctx.fillRect(x + 1, y - 1, s - 1 || 1, 1); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + (spin > 0 ? s : 0), y, 1, 1); }
          else { ctx.fillRect(x, y - 1, 1, s + 1); }
        }
        else if (p.kind === 'glow') { ctx.drawImage(SS.glowTex(p.color), p.x - p.size * 2, p.y - p.size * 2, p.size * 4, p.size * 4); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
        else { ctx.fillStyle = p.color; const s = Math.max(1, Math.round(p.size)); ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s); }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
  SS.Background = Background;
})();
