// SOULSHARD — asset loader with placeholder fallback, tint/silhouette caches and spritesheet metadata.
// Every image is addressed by a key (e.g. 'char/swordsman'). Paths live in js/data/manifest.js.
// If a file is missing, a clearly-marked procedural placeholder is generated so the game still runs;
// dropping the real PNG into the folder replaces it with no code changes.
(function () {
  const SS = window.SS;

  const Assets = (SS.Assets = {
    images: {},      // key -> HTMLImageElement | HTMLCanvasElement
    meta: {},        // key -> manifest entry (src, frames, anims, anchor...)
    missing: [],
    _tint: new Map(),
    loaded: 0,
    total: 0,

    async loadAll(manifest, onProgress) {
      const entries = Object.entries(manifest);
      this.total = entries.length;
      this.loaded = 0;
      const jobs = entries.map(([key, entry]) => {
        const meta = typeof entry === 'string' ? { src: entry } : entry;
        this.meta[key] = meta;
        return this._load(key, meta).then(() => {
          this.loaded++;
          if (onProgress) onProgress(this.loaded / this.total, key);
        });
      });
      await Promise.all(jobs);
    },

    _load(key, meta) {
      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => { this.images[key] = img; resolve(); };
        img.onerror = () => {
          this.missing.push(key);
          this.images[key] = this.placeholder(key, meta);
          resolve();
        };
        img.src = meta.src;
      });
    },

    has(key) { return !!this.images[key]; },
    get(key) {
      if (!this.images[key] && key.startsWith('gen/') && SS.PropGen) {
        const c = SS.PropGen.make(key); // procedural pixel-art prop (see js/core/propgen.js)
        if (c) { this.images[key] = c; return c; }
      }
      if (!this.images[key]) {
        this.meta[key] = this.meta[key] || { src: '' };
        this.images[key] = this.placeholder(key, this.meta[key]);
      }
      return this.images[key];
    },
    src(key) { return (this.meta[key] && this.meta[key].src) || ''; },

    // Placeholder: chunky pixel silhouette with outline + category colour + initials.
    placeholder(key, meta) {
      const [cat, name = '?'] = key.split('/');
      const size = { char: [32, 40], mon: [30, 30], boss: [80, 70], weap: [16, 28], fx: [24, 24], portrait: [70, 116], bg: [112, 44] }[cat] || [24, 24];
      const [w, h] = meta && meta.w ? [meta.w, meta.h] : size;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      const hue = SS.U.hash(key) % 360;
      g.fillStyle = `hsl(${hue},45%,40%)`;
      g.strokeStyle = '#120c1c';
      g.lineWidth = 2;
      g.beginPath();
      if (cat === 'bg' || cat === 'portrait') g.rect(1, 1, w - 2, h - 2);
      else g.ellipse(w / 2, h / 2 + 1, w / 2 - 2, h / 2 - 2, 0, 0, Math.PI * 2);
      g.fill(); g.stroke();
      g.fillStyle = `hsl(${hue},60%,70%)`;
      g.fillRect(Math.floor(w * 0.3), Math.floor(h * 0.3), 3, 3);
      g.fillRect(Math.floor(w * 0.6), Math.floor(h * 0.3), 3, 3);
      g.fillStyle = '#fff';
      g.font = '7px monospace';
      g.textAlign = 'center';
      g.fillText(name.slice(0, 4).toUpperCase(), w / 2, h - 4);
      c._placeholder = true;
      return c;
    },

    // Cached colourised copy (used for elite/boss variants, hit flashes and silhouettes).
    // mode: 'flash' (solid colour silhouette), 'tint' (multiply-style recolour), 'hue' (ctx.filter hue-rotate)
    variant(key, mode, color, amount = 1) {
      const id = `${key}|${mode}|${color}|${amount}`;
      let c = this._tint.get(id);
      if (c) return c;
      const img = this.get(key);
      c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      if (mode === 'hue') {
        if ('filter' in g) g.filter = `hue-rotate(${color}deg) saturate(${amount})`;
        g.drawImage(img, 0, 0);
      } else if (mode === 'flash') {
        g.drawImage(img, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.globalAlpha = amount;
        g.fillStyle = color;
        g.fillRect(0, 0, c.width, c.height);
      } else { // tint
        g.drawImage(img, 0, 0);
        g.globalCompositeOperation = 'multiply';
        g.globalAlpha = amount;
        g.fillStyle = color;
        g.fillRect(0, 0, c.width, c.height);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'destination-in';
        g.drawImage(img, 0, 0);
      }
      this._tint.set(id, c);
      return c;
    },

    // Composite recolour used for variants: hue shift then optional tint, cached.
    recolor(key, hue = 0, tint = null, tintAmt = 0.35, sat = 1) {
      const id = `${key}|rc|${hue}|${tint}|${tintAmt}|${sat}`;
      let c = this._tint.get(id);
      if (c) return c;
      const base = hue || sat !== 1 ? this.variant(key, 'hue', hue, sat) : this.get(key);
      if (!tint) { this._tint.set(id, base); return base; }
      c = document.createElement('canvas');
      c.width = base.width; c.height = base.height;
      const g = c.getContext('2d');
      g.drawImage(base, 0, 0);
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = tintAmt;
      g.fillStyle = tint;
      g.fillRect(0, 0, c.width, c.height);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(base, 0, 0);
      this._tint.set(id, c);
      return c;
    },
  });
})();
