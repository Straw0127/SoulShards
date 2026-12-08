// SOULSHARD — procedural pixel-art environment props (trees, rocks, plants, crystals, graves...).
// Every prop is painted pixel-by-pixel into a small buffer with a 5-step hue-shifted colour ramp
// (outline / shadow / mid / light / highlight), top-left lighting, ordered dither and a crisp outline,
// so they sit naturally next to the supplied sprite art. Generated lazily the first time the asset key
// is requested:  SS.Assets.get('gen/<kind>.<palette>.<variant>')  e.g. 'gen/oak.verdant.1'.
// Supplied art always wins: drop a PNG into the manifest under the same key to replace any of these.
(function () {
  const SS = window.SS;
  const U = SS.U;

  // ---------- colour ramps ----------
  const ramp = (b, cool = '#1c1440', warm = '#fff4c0') => [
    U.mixHex(b, '#0e0816', 0.72), U.mixHex(b, cool, 0.4), b, U.mixHex(b, warm, 0.3), U.mixHex(b, '#fffbe8', 0.58),
  ];

  // Per-world palettes. leaf2 = secondary foliage, accent = flowers / berries / glow colours.
  const PAL = {
    verdant: { leaf: '#4c9a3c', leaf2: '#7ab83a', bark: '#6b4a2e', birch: '#e8e4d8', rock: '#8c8a7c', moss: '#5aa83e', grass: '#5cae3a', flower: ['#ff7aa8', '#ffe066', '#ffffff', '#a8d4ff'], cap: '#d8483a' },
    skyreach: { leaf: '#f0a0c8', leaf2: '#ffc8e0', bark: '#6a4a52', birch: '#f0ecf4', rock: '#c8c4dc', moss: '#9ad08a', grass: '#7cc070', flower: ['#ffffff', '#ffd0ea', '#b8c8ff', '#fff0a0'], cap: '#a080ff' },
    sunscar: { leaf: '#6a9a38', leaf2: '#a8a848', bark: '#8a6440', birch: '#d8c8a0', rock: '#c89a62', moss: '#a8a050', grass: '#c8b060', flower: ['#ff9050', '#ffe080', '#e05040'], cap: '#e0a050', cactus: '#4f8a44' },
    emberfall: { leaf: '#5a3a30', leaf2: '#7a4a30', bark: '#2e2024', birch: '#4a3a3a', rock: '#3c3036', moss: '#ff7a30', grass: '#6a4a3a', flower: ['#ff8a30', '#ffd060'], cap: '#ff6a30', glow: '#ff8a30' },
    frostfang: { leaf: '#3c7a72', leaf2: '#5a9a90', bark: '#4a3c44', birch: '#e8f0ff', rock: '#8a9ab8', moss: '#f4f8ff', grass: '#a8c8d8', flower: ['#c8e8ff', '#ffffff'], cap: '#80b8ff', ice: '#9fdcff', snow: true },
    gravemoor: { leaf: '#3e4a46', leaf2: '#4e5a4a', bark: '#3a3040', birch: '#8a8498', rock: '#6a6880', moss: '#5a7a5a', grass: '#4e5a50', flower: ['#a080ff', '#d0c8ff'], cap: '#70e0c0', glow: '#80ffd0' },
    prismdeep: { leaf: '#5a48a8', leaf2: '#7a60d0', bark: '#3a3060', birch: '#b8a8e8', rock: '#4a4078', moss: '#8070e0', grass: '#5a50a0', flower: ['#80e8ff', '#e0a0ff'], cap: '#60d8ff', crystal: '#a070ff', crystal2: '#70d8ff', glow: '#a080ff' },
    abyss: { leaf: '#3a2050', leaf2: '#5a2a70', bark: '#24182e', birch: '#6a4a80', rock: '#2e2440', moss: '#9040c0', grass: '#3a2a50', flower: ['#ff60c0', '#c060ff'], cap: '#e050c0', crystal: '#b040ff', crystal2: '#ff50c0', glow: '#c050ff' },
    aether: { leaf: '#f0c850', leaf2: '#fff0a0', bark: '#a08868', birch: '#fffaf0', rock: '#e0dcec', moss: '#c8e0a0', grass: '#d8e8a0', flower: ['#ffffff', '#fff0a0', '#ffd0e8', '#c8e0ff'], cap: '#fff0a0', crystal: '#ffe680', crystal2: '#ffffff' },
    pandemonium: { leaf: '#4a1a1a', leaf2: '#6a2018', bark: '#24141a', birch: '#3a2020', rock: '#2c1a20', moss: '#ff5020', grass: '#4a2020', flower: ['#ff5020', '#ffb040'], cap: '#ff4020', glow: '#ff5020', crystal: '#ff4030', crystal2: '#ffa040' },
  };

  // ---------- pixel buffer ----------
  class Pix {
    constructor(w, h) { this.w = w; this.h = h; this.c = new Array(w * h).fill(null); this.ol = new Map(); }
    set(x, y, col) { x = Math.floor(x); y = Math.floor(y); if (!col || x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.c[y * this.w + x] = col; }
    get(x, y) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; return this.c[y * this.w + x]; }
    // register the outline colour used for pixels of a ramp
    group(R) { for (const c of R) this.ol.set(c, R[0]); }
    // inner outline: any opaque pixel touching transparency becomes its ramp's outline colour
    outline(def = '#120a18') {
      const edge = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const c = this.c[y * this.w + x]; if (!c) continue;
        if (!this.get(x - 1, y) || !this.get(x + 1, y) || !this.get(x, y - 1) || !this.get(x, y + 1)) edge.push([x, y, this.ol.get(c) || def]);
      }
      for (const [x, y, c] of edge) this.c[y * this.w + x] = c;
    }
    canvas() {
      const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
      const g = cv.getContext('2d'); const id = g.createImageData(this.w, this.h);
      const cache = {};
      for (let i = 0; i < this.c.length; i++) {
        const c = this.c[i]; if (!c) continue;
        const rgb = cache[c] || (cache[c] = U.hexToRgb(c));
        id.data[i * 4] = rgb[0]; id.data[i * 4 + 1] = rgb[1]; id.data[i * 4 + 2] = rgb[2]; id.data[i * 4 + 3] = 255;
      }
      g.putImageData(id, 0, 0);
      return cv;
    }
  }

  // shade index from a light value
  const lv = (l) => (l > 0.62 ? 4 : l > 0.28 ? 3 : l > -0.08 ? 2 : 1);
  const dith = (x, y) => (((x + y) & 1) ? 0.07 : -0.07);

  // shaded blob (foliage clump, boulder, cap...). o: lobes, lobeAmp, noise, facet, shift, bias, cut (max y)
  function ball(p, cx, cy, rx, ry, R, rng, o = {}) {
    const lobes = o.lobes || 0, ph = rng() * 6.283, la = o.lobeAmp ?? 0.12;
    for (let y = Math.floor(cy - ry * 1.3); y <= cy + ry * 1.3; y++) {
      if (o.cut !== undefined && y > o.cut) break;
      for (let x = Math.floor(cx - rx * 1.3); x <= cx + rx * 1.3; x++) {
        let dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        const d = Math.sqrt(dx * dx + dy * dy);
        const lim = 1 + (lobes ? Math.sin(Math.atan2(dy, dx) * lobes + ph) * la : 0);
        if (d > lim) continue;
        if (o.facet) { dx = Math.round(dx * o.facet) / o.facet; dy = Math.round(dy * o.facet) / o.facet; }
        let l = (-dx * 0.55 - dy * 0.8) * 0.7 + (1 - d / lim) * 0.42 + (o.bias || 0) + dith(x, y) + (rng() - 0.5) * (o.noise ?? 0.22);
        p.set(x, y, R[Math.max(1, lv(l) - (o.shift || 0))]);
      }
    }
  }
  // thick line with cylindrical shading (trunks, branches, stems)
  function limb(p, x0, y0, x1, y1, w0, w1, R) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t;
      const hw = w / 2;
      for (let k = Math.floor(-hw); k < hw; k++) {
        const f = (k + 0.5) / Math.max(0.5, hw); // -1 left .. 1 right
        p.set(x + k, y, R[f < -0.45 ? 3 : f > 0.4 ? 1 : 2]);
      }
    }
  }
  // sprinkle leaf texture: highlight flecks on lit pixels, dark holes in shadow
  function leafTex(p, R, rng, amt = 1) {
    for (let y = 1; y < p.h - 1; y++) for (let x = 1; x < p.w - 1; x++) {
      const c = p.get(x, y);
      if (c === R[3] && rng() < 0.09 * amt) { p.set(x, y, R[4]); if (rng() < 0.5) p.set(x + 1, y, R[4]); }
      else if (c === R[2] && rng() < 0.05 * amt && p.get(x, y - 1) === R[2]) { p.set(x, y, R[1]); }
      else if (c === R[1] && rng() < 0.04 * amt) p.set(x, y, R[0]);
    }
  }
  function snowCap(p, rng, depth = 2) {
    const S = ['#c8d8f0', '#e8f2ff', '#ffffff'];
    for (let x = 0; x < p.w; x++) {
      let run = 0;
      for (let y = 0; y < p.h; y++) {
        const c = p.get(x, y);
        if (!c) { run = 0; continue; }
        if (run < depth + (rng() < 0.4 ? 1 : 0)) { p.set(x, y, run === 0 ? S[2] : S[1]); run++; }
        else if (p.get(x, y - 1) && !p.get(x, y - 2) && rng() < 0.2) p.set(x, y, S[0]);
      }
    }
  }

  // ---------- generators: (rng, pal, v) -> Pix ----------
  const G = {
    // broad-leaf tree with clustered canopy
    oak(rng, pal, v, o = {}) {
      const s = (o.scale || 1) * rng.range(0.9, 1.1);
      const w = Math.round(64 * s), h = Math.round(80 * s); const p = new Pix(w, h);
      const LR = ramp(o.leaf || (v % 2 ? pal.leaf2 : pal.leaf)), BR = ramp(o.bark || pal.bark);
      p.group(LR); p.group(BR);
      const cx = w / 2 + rng.range(-2, 2), base = h - 1, top = h * (o.trunkTop || 0.56);
      // roots + trunk
      limb(p, cx, base, cx + rng.range(-2, 2), top, (o.trunkW || 7) * s, 4 * s, BR);
      for (const d of [-1, 1]) limb(p, cx + d * 2, base, cx + d * rng.range(5, 7) * s, base, 2, 1, BR);
      // bark texture
      for (let y = Math.floor(top); y < base; y++) if (rng() < 0.35) { const x = cx + rng.range(-2, 2); if (p.get(x, y)) p.set(x, y, BR[1]); }
      if (o.birch) for (let y = Math.floor(top); y < base - 2; y += rng.int(3, 6)) for (let k = -1; k < rng.int(1, 3); k++) if (p.get(cx + k, y)) p.set(cx + k, y, '#2a2428');
      // branches into the canopy
      const ccy = h * (o.canopyY || 0.38), R0 = w * (o.canopyR || 0.31);
      for (const d of [-1, 1]) limb(p, cx, top + 6 * s, cx + d * R0 * 0.75, ccy + R0 * 0.3, 3 * s, 1.5, BR);
      // canopy clusters: back (darker) then front
      const n = o.clusters || 7; const cl = [];
      for (let i = 0; i < n; i++) {
        const a = Math.PI + (i / (n - 1)) * Math.PI + rng.range(-0.2, 0.2);
        const rr = R0 * rng.range(0.42, 0.62);
        cl.push({ x: cx + Math.cos(a) * R0 * 0.72, y: ccy + Math.sin(a) * R0 * 0.62 * (o.flat || 1), r: rr, back: true });
      }
      cl.push({ x: cx, y: ccy, r: R0 * 0.78 });
      for (let i = 0; i < 3; i++) cl.push({ x: cx + (i - 1) * R0 * 0.62 + rng.range(-2, 2), y: ccy + R0 * rng.range(0.35, 0.5), r: R0 * rng.range(0.42, 0.55) });
      for (const c of cl) ball(p, c.x, c.y, c.r * 1.08, c.r * (o.squash || 0.92), LR, rng, { lobes: rng.int(6, 9), lobeAmp: 0.13, noise: 0.3, shift: c.back ? 1 : 0 });
      leafTex(p, LR, rng);
      if (o.blossom) for (let i = 0; i < 40; i++) { const x = rng.int(0, w), y = rng.int(0, Math.round(ccy + R0)); if (LR.includes(p.get(x, y))) { p.set(x, y, o.blossom); if (rng() < 0.4) p.set(x + 1, y, o.blossom); } }
      if (o.fruit) for (let i = 0; i < 6; i++) { const x = cx + rng.range(-R0, R0), y = ccy + rng.range(-R0 * 0.3, R0 * 0.6); if (LR.includes(p.get(x, y))) { p.set(x, y, o.fruit); p.set(x + 1, y, o.fruit); p.set(x, y + 1, U.mixHex(o.fruit, '#000000', 0.35)); } }
      if (o.willow) { // hanging strands
        for (let x = Math.floor(cx - R0 * 1.15); x < cx + R0 * 1.15; x += 2) {
          let y = 0; while (y < h && !LR.includes(p.get(x, y))) y++;
          let yb = y; while (yb < h && LR.includes(p.get(x, yb))) yb++;
          if (y >= h) continue;
          const len = rng.int(6, Math.round(26 * s));
          for (let k = 0; k < len; k++) p.set(x + (k > len * 0.6 && rng() < 0.3 ? 1 : 0), yb + k, k < len * 0.4 ? LR[2] : LR[1]);
        }
      }
      p.outline();
      if (pal.snow && !o.noSnow) snowCap(p, rng, 2);
      return p;
    },
    birch(rng, pal, v) { return G.oak(rng, pal, v, { birch: true, bark: pal.birch, leaf: pal.leaf2, scale: 0.85, trunkW: 5, canopyR: 0.24, canopyY: 0.3, trunkTop: 0.42, clusters: 6 }); },
    blossom(rng, pal, v) { return G.oak(rng, pal, v, { leaf: v % 2 ? pal.leaf : pal.leaf2, blossom: '#ffffff', scale: 0.95, flat: 0.8, squash: 0.8 }); },
    fruit(rng, pal, v) { return G.oak(rng, pal, v, { fruit: pal.flower[0], scale: 0.9 }); },
    willow(rng, pal, v) { return G.oak(rng, pal, v, { willow: true, leaf: pal.leaf, flat: 0.7, squash: 0.75, canopyR: 0.3, scale: 1.05 }); },
    golden(rng, pal, v) { return G.oak(rng, pal, v, { leaf: v % 2 ? pal.leaf : pal.leaf2, blossom: '#fffbe8', scale: 1.05 }); },

    // conifer with drooping tiers (snow-capped in snowy palettes)
    pine(rng, pal, v) {
      const s = rng.range(0.9, 1.15); const w = Math.round(44 * s), h = Math.round(84 * s); const p = new Pix(w, h);
      const LR = ramp(v % 2 ? pal.leaf : U.mixHex(pal.leaf, '#1a3020', 0.2)), BR = ramp(pal.bark); p.group(LR); p.group(BR);
      const cx = Math.floor(w / 2); const base = h - 1;
      limb(p, cx, base, cx, base - 14 * s, 4, 3, BR);
      const tiers = rng.int(5, 6); let by = base - 9 * s;
      for (let t = 0; t < tiers; t++) {
        const k = t / (tiers - 1); const hw = (w / 2 - 1) * (1 - k * 0.72); const th = (h - 12 * s) / tiers * 1.55;
        const ty = by - th;
        for (let y = Math.floor(ty); y <= by; y++) {
          const f = (y - ty) / th; let half = hw * Math.pow(f, 0.85);
          for (let x = Math.floor(cx - half); x <= cx + half; x++) {
            const lx = (x + 0.5 - cx) / Math.max(1, half);
            const l = -lx * 0.6 - (1 - f) * 0.15 + (f > 0.85 ? -0.35 : 0.12) + dith(x, y) + (rng() - 0.5) * 0.3;
            p.set(x, y, LR[lv(l)]);
          }
        }
        // drooping teeth on the tier's lower edge
        for (let x = Math.floor(cx - hw); x <= cx + hw; x += 3) { const d = rng.int(1, 2); for (let k2 = 1; k2 <= d; k2++) p.set(x, by + k2, LR[1]); }
        by -= th * 0.62;
      }
      p.set(cx, Math.max(0, by - 2), LR[3]);
      leafTex(p, LR, rng, 0.8);
      p.outline();
      if (pal.snow) snowCap(p, rng, 2);
      return p;
    },

    // gnarled leafless tree (recursive branches)
    dead(rng, pal, v) {
      const s = rng.range(0.85, 1.1); const w = Math.round(60 * s), h = Math.round(76 * s); const p = new Pix(w, h);
      const BR = ramp(v % 2 ? pal.bark : U.mixHex(pal.bark, pal.rock, 0.35)); p.group(BR);
      const branch = (x, y, a, len, wd, depth) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        limb(p, x, y, x2, y2, wd, Math.max(1, wd * 0.6), BR);
        if (depth <= 0 || wd < 1.2) return;
        const k = rng.int(2, 3);
        for (let i = 0; i < k; i++) branch(x2, y2, a + rng.range(-0.75, 0.75) + (i - (k - 1) / 2) * 0.35, len * rng.range(0.55, 0.75), wd * 0.62, depth - 1);
      };
      const cx = w / 2;
      for (const d of [-1, 1]) limb(p, cx, h - 1, cx + d * 7 * s, h - 1, 3, 1, BR);
      branch(cx, h - 1, -Math.PI / 2 + rng.range(-0.15, 0.15), h * 0.36, 7 * s, 4);
      p.outline();
      if (pal.glow && rng() < 0.6) for (let i = 0; i < 4; i++) { const x = rng.int(2, w - 2), y = rng.int(4, Math.round(h * 0.6)); if (p.get(x, y)) p.set(x, y, pal.glow); }
      if (pal.snow) snowCap(p, rng, 1);
      return p;
    },

    palm(rng, pal, v) {
      const s = rng.range(0.9, 1.1); const w = Math.round(62 * s), h = Math.round(80 * s); const p = new Pix(w, h);
      const LR = ramp(pal.leaf), BR = ramp(pal.bark); p.group(LR); p.group(BR);
      const dir = rng() < 0.5 ? -1 : 1, H = h * 0.72; let tx = w / 2, ty = h - 1;
      for (let i = 0; i < H; i++) {
        const t = i / H; const x = w / 2 + dir * t * t * 12 * s, y = h - 1 - i;
        for (let k = -2; k < 2; k++) p.set(x + k, y, (i % 5 === 0) ? BR[1] : BR[k < -1 ? 3 : k > 0 ? 1 : 2]);
        tx = x; ty = y;
      }
      const fr = rng.int(6, 8);
      for (let f = 0; f < fr; f++) {
        const a = -Math.PI + (f / (fr - 1)) * Math.PI + rng.range(-0.15, 0.15); const L = rng.range(18, 26) * s;
        for (let q = 0; q < L; q++) {
          const x = tx + Math.cos(a) * q, y = ty + Math.sin(a) * q * 0.55 + q * q * 0.03;
          p.set(x, y - 1, LR[3]); p.set(x, y, LR[q < L * 0.5 ? 3 : 2]); p.set(x, y + 1, LR[2]);
          if (q > 2) { // leaflets hang from both sides of the rib
            const lk = Math.max(2, Math.round((1 - q / L) * 6) + rng.int(0, 1));
            for (let k = 1; k <= lk; k++) { p.set(x - Math.sign(Math.cos(a) || 1) * k * 0.25, y + 1 + k, LR[k > lk - 2 ? 1 : 2]); if (q % 2) p.set(x, y - 1 - Math.min(k, 2), LR[3]); }
          }
        }
      }
      for (let i = 0; i < 3; i++) ball(p, tx + (i - 1) * 3, ty + 3, 2, 2, ramp('#7a5030'), rng, { noise: 0.1 });
      p.outline();
      return p;
    },

    cactus(rng, pal, v) {
      const w = 30, h = rng.int(34, 46); const p = new Pix(w, h);
      const CR = ramp(pal.cactus || '#4f8a44'); p.group(CR);
      const col = (cx, y0, y1, hw) => {
        for (let y = y0; y <= y1; y++) for (let x = cx - hw; x <= cx + hw; x++) {
          const lx = (x + 0.5 - cx) / hw; const top = y - y0 < hw ? Math.sqrt(Math.max(0, 1 - Math.pow((y0 + hw - y) / hw, 2))) : 1;
          if (Math.abs(lx) > top) continue;
          p.set(x, y, CR[lv(-lx * 0.7 + 0.1 + dith(x, y)) ]);
          if ((x - cx) % 3 === 0 && x !== cx - hw) p.set(x, y, CR[1]);
        }
      };
      const cx = 15; col(cx, 1, h - 1, 4);
      const ay = rng.int(12, h - 14); col(cx - 9, ay - rng.int(6, 10), ay, 2); for (let x = cx - 9; x < cx; x++) for (let k = 0; k < 4; k++) p.set(x, ay + k - 1, CR[k === 0 ? 3 : 2]);
      if (rng() < 0.7) { const by = rng.int(10, h - 16); col(cx + 9, by - rng.int(5, 9), by, 2); for (let x = cx; x <= cx + 9; x++) for (let k = 0; k < 4; k++) p.set(x, by + k - 1, CR[k === 0 ? 3 : 2]); }
      for (let i = 0; i < 18; i++) { const x = rng.int(0, w), y = rng.int(0, h); if (p.get(x, y)) p.set(x, y, CR[4]); }
      p.outline();
      if (rng() < 0.5) { p.set(cx, 0, pal.flower[0]); p.set(cx - 1, 1, pal.flower[0]); p.set(cx + 1, 1, pal.flower[0]); }
      return p;
    },

    // faceted crystal growths (prism trees / spike clusters)
    crystals(rng, pal, v, o = {}) {
      const s = o.scale || 1; const w = Math.round((o.w || 40) * s), h = Math.round((o.h || 56) * s); const p = new Pix(w, h);
      const ramps = [ramp(pal.crystal || pal.ice || '#a070ff', '#201060', '#ffffff'), ramp(pal.crystal2 || pal.crystal || pal.ice || '#70d8ff', '#102050', '#ffffff')];
      ramps.forEach((R) => p.group(R));
      const n = o.n || rng.int(4, 6);
      const shards = [];
      for (let i = 0; i < n; i++) shards.push({ a: -Math.PI / 2 + rng.range(-0.55, 0.55) * (i ? 1 : 0.3), len: (i ? rng.range(0.4, 0.75) : 0.95) * (h - 3), wd: (i ? rng.range(3, 5) : rng.range(5, 7)) * s, R: ramps[i % 2 && rng() < 0.6 ? 1 : 0] });
      shards.sort((a, b) => a.len - b.len).reverse();
      // draw tallest first so short ones sit in front
      for (const sh of shards) {
        const x0 = w / 2 + rng.range(-4, 4) * s, y0 = h - 1; const ux = Math.cos(sh.a), uy = Math.sin(sh.a);
        for (let q = 0; q < sh.len; q++) {
          const t = q / sh.len; const hw = sh.wd * (t > 0.78 ? (1 - t) / 0.22 : 1);
          for (let k = -hw; k <= hw; k += 0.5) {
            const x = x0 + ux * q - uy * k, y = y0 + uy * q + ux * k;
            const f = k / Math.max(0.5, hw);
            p.set(x, y, sh.R[f < -0.3 ? 4 - (t < 0.3 ? 1 : 0) : f < 0.25 ? 3 : f < 0.7 ? 2 : 1]);
          }
        }
      }
      p.outline();
      for (let i = 0; i < 6; i++) { const x = rng.int(1, w - 1), y = rng.int(1, h - 1); if (p.get(x, y) && p.get(x, y) !== ramps[0][0]) { p.set(x, y, '#ffffff'); } }
      return p;
    },
    prism(rng, pal, v) { return G.crystals(rng, pal, v, { w: 46, h: 72, n: rng.int(5, 7) }); },
    spikes(rng, pal, v) { return G.crystals(rng, pal, v, { w: 30, h: 26, n: rng.int(3, 5) }); },
    shard(rng, pal, v) { return G.crystals(rng, pal, v, { w: 12, h: 12, n: 2 }); },

    // mushrooms: v<2 small cluster, otherwise giant
    shroom(rng, pal, v, o = {}) {
      const giant = o.giant; const w = giant ? 48 : 20, h = giant ? 58 : 16; const p = new Pix(w, h);
      const CR = ramp(pal.cap), SR = ramp('#e8dcc8'); p.group(CR); p.group(SR);
      const one = (cx, by, sz) => {
        const sh = sz * (giant ? 1.4 : 1.1), cr = sz;
        limb(p, cx, by, cx + rng.range(-1, 1), by - sh, Math.max(2, sz * 0.45), Math.max(2, sz * 0.35), SR);
        ball(p, cx, by - sh, cr * 1.15, cr * 0.75, CR, rng, { noise: 0.12, cut: Math.floor(by - sh + cr * 0.15) });
        for (let x = Math.floor(cx - cr); x <= cx + cr; x++) if (p.get(x, by - sh + cr * 0.15)) p.set(x, by - sh + cr * 0.15 + 1, CR[1]);
        const spots = Math.round(cr * 0.8);
        for (let i = 0; i < spots; i++) { const x = cx + rng.range(-cr * 0.8, cr * 0.6), y = by - sh - rng.range(0, cr * 0.6); if (CR.includes(p.get(x, y))) { p.set(x, y, '#fff6e8'); if (sz > 5) p.set(x + 1, y, '#fff6e8'); } }
      };
      if (giant) { one(w / 2 + 6, h - 1, 9); one(w / 2 - 8, h - 1, 13); one(w / 2 + 12, h - 1, 5); }
      else { one(8, h - 1, 4); one(13, h - 1, 3); if (rng() < 0.6) one(4, h - 1, 2.5); }
      p.outline();
      return p;
    },
    bigshroom(rng, pal, v) { return G.shroom(rng, pal, v, { giant: true }); },

    // rocks ------------------------------------------------
    boulder(rng, pal, v, o = {}) {
      const sz = o.size || rng.range(0.85, 1.15); const w = Math.round(34 * sz), h = Math.round(26 * sz); const p = new Pix(w, h);
      const RR = ramp(o.rock || pal.rock); p.group(RR);
      ball(p, w / 2, h * 0.62, w * 0.44, h * 0.56, RR, rng, { facet: 3, noise: 0.08, lobes: 5, lobeAmp: 0.08, cut: h - 1 });
      if (o.pair !== false && rng() < 0.6) ball(p, w * 0.78, h * 0.8, w * 0.2, h * 0.24, RR, rng, { facet: 3, noise: 0.08, cut: h - 1, shift: 0 });
      // cracks
      for (let c = 0; c < 2; c++) { let x = rng.int(w * 0.3, w * 0.7), y = rng.int(h * 0.35, h * 0.6); for (let k = 0; k < rng.int(3, 7); k++) { if (RR.includes(p.get(x, y))) p.set(x, y, o.glow || RR[0]); x += rng.int(-1, 1); y += 1; } }
      p.outline();
      // moss / snow on top
      if (o.moss !== false && pal.moss) {
        const MR = ramp(pal.moss);
        for (let x = 0; x < w; x++) { let y = 0; while (y < h && !p.get(x, y)) y++; const d = rng.int(1, 3) + (Math.abs(x - w / 2) < w * 0.25 ? 1 : 0); for (let k = 0; k < d && y + k < h; k++) if (rng() < (pal.snow ? 1 : 0.8)) p.set(x, y + k, MR[k === 0 ? 3 : 2]); if (rng() < 0.3 && y + d < h) p.set(x, y + d, MR[1]); }
      }
      return p;
    },
    rocks(rng, pal, v) {
      const w = 36, h = 18; const p = new Pix(w, h); const RR = ramp(pal.rock); p.group(RR);
      ball(p, 12, 11, 10, 7, RR, rng, { facet: 3, noise: 0.08, cut: h - 1 });
      ball(p, 25, 13, 7, 5, RR, rng, { facet: 3, noise: 0.08, cut: h - 1 });
      ball(p, 31, 15, 3, 3, RR, rng, { facet: 2, noise: 0.08, cut: h - 1 });
      p.outline();
      return p;
    },
    lavarock(rng, pal, v) { return G.boulder(rng, pal, v, { glow: pal.glow || '#ff8a30', moss: false }); },
    pebbles(rng, pal, v) {
      const w = 14, h = 6; const p = new Pix(w, h); const RR = ramp(pal.rock); p.group(RR);
      for (let i = 0; i < rng.int(2, 4); i++) ball(p, rng.int(2, 11), rng.int(3, 4), rng.range(1.5, 2.6), rng.range(1.2, 1.8), RR, rng, { noise: 0.05 });
      p.outline();
      return p;
    },

    // plants ------------------------------------------------
    bush(rng, pal, v, o = {}) {
      const w = o.w || 34, h = o.h || 22; const p = new Pix(w, h);
      const LR = ramp(v % 2 ? pal.leaf2 : pal.leaf); p.group(LR);
      const n = rng.int(3, 5);
      for (let i = 0; i < n; i++) { const t = i / (n - 1); ball(p, 6 + t * (w - 12), h - 7 - Math.sin(t * Math.PI) * 5, rng.range(5, 8), rng.range(5, 7), LR, rng, { lobes: 7, lobeAmp: 0.15, noise: 0.3, shift: i % 2 ? 0 : 1, cut: h - 1 }); }
      ball(p, w / 2, h - 9, 9, 7, LR, rng, { lobes: 8, lobeAmp: 0.15, noise: 0.3, cut: h - 1 });
      leafTex(p, LR, rng);
      if (o.berries || v === 2) for (let i = 0; i < 7; i++) { const x = rng.int(3, w - 3), y = rng.int(3, h - 4); if (LR.includes(p.get(x, y))) { const fc = rng.pick(pal.flower); p.set(x, y, fc); p.set(x + 1, y, fc); p.set(x, y - 1, fc); p.set(x + 1, y - 1, '#ffffff'); } }
      p.outline();
      if (pal.snow) snowCap(p, rng, 2);
      return p;
    },
    grass(rng, pal, v, o = {}) {
      const w = o.w || 16, h = o.h || 13; const p = new Pix(w, h);
      const GR = ramp(o.color || pal.grass);
      const n = o.n || rng.int(8, 13);
      for (let i = 0; i < n; i++) {
        const bx = w / 2 + rng.range(-w * 0.32, w * 0.32), bh = rng.range(h * 0.4, h - 1), lean = rng.range(-0.5, 0.5) + (bx - w / 2) * 0.05;
        for (let k = 0; k < bh; k++) { const t = k / bh; p.set(bx + lean * k * t * 1.6, h - 1 - k, GR[t < 0.25 ? 1 : t < 0.6 ? 2 : t < 0.9 ? 3 : 4]); }
      }
      if (o.flowers) for (let i = 0; i < o.flowers; i++) {
        const fx = rng.range(3, w - 3), fh = rng.range(h * 0.5, h - 2), fc = rng.pick(pal.flower);
        for (let k = 0; k < fh; k++) p.set(fx, h - 1 - k, GR[2]);
        const fy = h - 1 - fh; p.set(fx, fy, '#ffe680'); p.set(fx - 1, fy, fc); p.set(fx + 1, fy, fc); p.set(fx, fy - 1, fc); p.set(fx, fy + 1, fc);
      }
      return p;
    },
    flowers(rng, pal, v) { return G.grass(rng, pal, v, { flowers: rng.int(2, 4), n: rng.int(5, 8), w: 18, h: 14 }); },
    tallgrass(rng, pal, v) { return G.grass(rng, pal, v, { w: 30, h: 26, n: rng.int(18, 26) }); },
    fern(rng, pal, v) {
      const w = 26, h = 16; const p = new Pix(w, h); const LR = ramp(pal.leaf); p.group(LR);
      for (let f = 0; f < 7; f++) {
        const a = -Math.PI + 0.35 + (f / 6) * (Math.PI - 0.7); const L = rng.range(9, 13);
        for (let q = 0; q < L; q++) {
          const x = w / 2 + Math.cos(a) * q, y = h - 1 + Math.sin(a) * q * 1.0 + q * q * 0.045;
          p.set(x, y, LR[q < L * 0.5 ? 3 : 2]);
          if (q % 2 === 1 && q < L - 1) { p.set(x, y + 1, LR[1]); p.set(x + (Math.cos(a) > 0 ? 1 : -1), y + 1, LR[2]); }
        }
      }
      p.outline();
      return p;
    },
    log(rng, pal, v) {
      const w = 40, h = 14; const p = new Pix(w, h); const BR = ramp(pal.bark), IR = ramp(U.mixHex(pal.bark, '#e8c890', 0.55)); p.group(BR); p.group(IR);
      for (let y = 2; y < h - 1; y++) for (let x = 2; x < w - 6; x++) { const f = (y - 2) / (h - 4); p.set(x, y, BR[f < 0.25 ? 3 : f < 0.65 ? 2 : 1]); if (rng() < 0.08) p.set(x, y, BR[1]); }
      ball(p, w - 6, h / 2 + 0.5, 4.2, 5.4, IR, rng, { noise: 0.05 });
      for (let a = 0; a < 6.28; a += 0.3) p.set(w - 6 + Math.cos(a) * 2.4, h / 2 + 0.5 + Math.sin(a) * 3, IR[1]);
      p.outline();
      if (pal.moss && !pal.snow) { const MR = ramp(pal.moss); for (let x = 3; x < w - 8; x++) if (rng() < 0.6) { p.set(x, 2, MR[3]); if (rng() < 0.4) p.set(x, 3, MR[2]); } }
      if (pal.snow) snowCap(p, rng, 1);
      return p;
    },
    stump(rng, pal, v) {
      const w = 20, h = 16; const p = new Pix(w, h); const BR = ramp(pal.bark), IR = ramp(U.mixHex(pal.bark, '#e8c890', 0.55)); p.group(BR); p.group(IR);
      limb(p, 10, h - 1, 10, 5, 11, 10, BR);
      for (const d of [-1, 1]) limb(p, 10 + d * 4, h - 1, 10 + d * 8, h - 1, 3, 1, BR);
      ball(p, 10, 5, 5.5, 2.4, IR, rng, { noise: 0.05 });
      p.set(10, 5, IR[1]); p.set(8, 5, IR[1]); p.set(12, 5, IR[1]);
      p.outline();
      return p;
    },

    // treasure chest (v 0 = closed, 1 = open) — holds a health potion mid-stage
    chest(rng, pal, v) {
      const w = 20, h = 18; const p = new Pix(w, h);
      const WR = ramp('#9a5e2c'), GR = ramp('#e8b84a', '#6a3a10', '#fff8c0'); p.group(WR); p.group(GR);
      const open = v === 1;
      // body
      for (let y = 8; y < h; y++) for (let x = 2; x < w - 2; x++) {
        const band = x === 4 || x === w - 5 || y === h - 2; const lit = x < 6 ? 3 : x > w - 7 ? 1 : 2;
        p.set(x, y, band ? GR[y === h - 2 ? 2 : x === 4 ? 3 : 2] : WR[(y - 8) % 4 === 0 ? 1 : lit]);
      }
      if (!open) {
        // domed lid
        for (let y = 2; y < 9; y++) for (let x = 2; x < w - 2; x++) {
          const dx = (x + 0.5 - w / 2) / (w / 2 - 2), top = 2 + Math.round((1 - Math.sqrt(Math.max(0, 1 - dx * dx))) * 3);
          if (y < top) continue;
          const band = x === 4 || x === w - 5 || y === 8;
          p.set(x, y, band ? GR[y === top ? 4 : 3] : WR[y === top ? 4 : y < 5 ? 3 : 2]);
        }
        p.set(w / 2 - 1, 8, GR[4]); p.set(w / 2, 8, GR[4]); p.set(w / 2 - 1, 9, GR[1]); p.set(w / 2, 9, GR[1]); // lock
      } else {
        // lid flipped back + glowing interior
        for (let y = 0; y < 5; y++) for (let x = 3; x < w - 3; x++) p.set(x, y, y === 0 ? GR[3] : WR[y < 2 ? 2 : 1]);
        for (let x = 3; x < w - 3; x++) { p.set(x, 7, '#fff3b0'); p.set(x, 8, x % 3 ? '#ffd860' : '#ffffff'); }
      }
      p.outline('#2a1408');
      return p;
    },

    // graves & bones --------------------------------------
    tomb(rng, pal, v) {
      const w = 18, h = 24; const p = new Pix(w, h); const RR = ramp(pal.rock); p.group(RR);
      const kind = v % 3;
      if (kind === 0) { // rounded headstone
        for (let y = 3; y < h; y++) for (let x = 3; x < w - 3; x++) { const dy = (y - 8) / 5, dx = (x + 0.5 - w / 2) / 6; if (y < 8 && dx * dx + dy * dy > 1) continue; p.set(x, y, RR[lv(-dx * 0.6 - (y < 9 ? 0.3 : 0) + 0.1 + dith(x, y))]); }
        for (let y = 9; y < 15; y++) p.set(w / 2, y, RR[0]); for (let x = w / 2 - 2; x <= w / 2 + 2; x++) p.set(x, 11, RR[0]);
      } else if (kind === 1) { // cross
        for (let y = 2; y < h; y++) for (let x = w / 2 - 2; x < w / 2 + 2; x++) p.set(x, y, RR[x < w / 2 - 1 ? 3 : x > w / 2 ? 1 : 2]);
        for (let y = 7; y < 11; y++) for (let x = 3; x < w - 3; x++) p.set(x, y, RR[y === 7 ? 3 : y === 10 ? 1 : 2]);
      } else { // slab + urn
        for (let y = 12; y < h; y++) for (let x = 1; x < w - 1; x++) p.set(x, y, RR[y === 12 ? 4 : x < 4 ? 3 : x > w - 4 ? 1 : 2]);
        ball(p, w / 2, 8, 4, 4, RR, rng, { noise: 0.05 });
      }
      for (let i = 0; i < 4; i++) { let x = rng.int(4, w - 4), y = rng.int(8, h - 4); for (let k = 0; k < 3; k++) { if (p.get(x, y)) p.set(x, y, RR[1]); x += rng.int(-1, 1); y++; } }
      p.outline();
      if (pal.moss) { const MR = ramp(pal.moss); for (let x = 0; x < w; x++) for (let y = h - 4; y < h; y++) if (p.get(x, y) && rng() < 0.4) p.set(x, y, MR[rng() < 0.5 ? 2 : 1]); }
      return p;
    },
    bones(rng, pal, v) {
      const w = 20, h = 10; const p = new Pix(w, h); const BR = ramp('#e8e0c8'); p.group(BR);
      ball(p, 6, 5, 4, 3.6, BR, rng, { noise: 0.05, cut: 7 });
      for (let x = 4; x < 9; x++) p.set(x, 8, BR[2]);
      p.set(4, 5, BR[0]); p.set(7, 5, BR[0]); p.set(5, 7, BR[1]);
      limb(p, 11, 8, 19, 6, 2, 2, BR); p.set(11, 7, BR[3]); p.set(19, 5, BR[3]);
      p.outline();
      return p;
    },
  };

  // per-world sets: back = tall props behind the action, decor = small ground details, fore = blurred
  // foreground silhouettes, layer = generated sprites stamped into a parallax tree-line.
  const g = (kind, pal, n = 3) => Array.from({ length: n }, (_, i) => `gen/${kind}.${pal}.${i}`);
  const SETS = {
    verdant: { back: [...g('oak', 'verdant'), ...g('oak', 'verdant'), ...g('pine', 'verdant', 2), ...g('birch', 'verdant', 2), ...g('bush', 'verdant'), ...g('boulder', 'verdant', 2), 'gen/log.verdant.0', 'gen/stump.verdant.0', ...g('fruit', 'verdant', 1)], decor: [...g('grass', 'verdant'), ...g('flowers', 'verdant'), ...g('fern', 'verdant', 2), 'gen/pebbles.verdant.0', ...g('shroom', 'verdant', 2)], fore: [...g('tallgrass', 'verdant', 2), ...g('bush', 'verdant', 2)], layer: { keys: [...g('oak', 'verdant'), ...g('pine', 'verdant', 2)], tint: '#2c5a3a', amt: 0.45 } },
    skyreach: { back: [...g('blossom', 'skyreach'), ...g('bush', 'skyreach'), ...g('boulder', 'skyreach', 2)], decor: [...g('flowers', 'skyreach'), ...g('grass', 'skyreach', 2), 'gen/pebbles.skyreach.0'], fore: [...g('bush', 'skyreach', 2)], layer: { keys: g('blossom', 'skyreach'), tint: '#8a7ab0', amt: 0.5 } },
    sunscar: { back: [...g('palm', 'sunscar'), ...g('cactus', 'sunscar'), ...g('dead', 'sunscar', 2), ...g('boulder', 'sunscar', 2), 'gen/rocks.sunscar.0', 'gen/bones.sunscar.0'], decor: [...g('grass', 'sunscar', 2), ...g('pebbles', 'sunscar', 2), 'gen/bones.sunscar.1'], fore: [...g('rocks', 'sunscar', 2), 'gen/cactus.sunscar.2'], layer: { keys: [...g('palm', 'sunscar'), ...g('cactus', 'sunscar', 2)], tint: '#a06a40', amt: 0.5 } },
    emberfall: { back: [...g('dead', 'emberfall'), ...g('lavarock', 'emberfall'), ...g('spikes', 'pandemonium', 2), 'gen/rocks.emberfall.0', 'gen/bones.emberfall.0'], decor: [...g('pebbles', 'emberfall', 2), 'gen/shard.pandemonium.0', 'gen/grass.emberfall.0'], fore: [...g('lavarock', 'emberfall', 2), 'gen/dead.emberfall.2'], layer: { keys: g('dead', 'emberfall'), tint: '#3a0e0e', amt: 0.55 } },
    frostfang: { back: [...g('pine', 'frostfang'), ...g('pine', 'frostfang'), ...g('boulder', 'frostfang', 2), ...g('spikes', 'frostfang', 2), ...g('bush', 'frostfang', 2), 'gen/dead.frostfang.0', 'gen/log.frostfang.0'], decor: [...g('grass', 'frostfang', 2), ...g('shard', 'frostfang', 2), 'gen/pebbles.frostfang.0'], fore: [...g('pine', 'frostfang', 2), 'gen/boulder.frostfang.2'], layer: { keys: g('pine', 'frostfang'), tint: '#6a88b8', amt: 0.5 } },
    gravemoor: { back: [...g('willow', 'gravemoor', 2), ...g('dead', 'gravemoor'), ...g('tomb', 'gravemoor'), ...g('tomb', 'gravemoor'), 'gen/bigshroom.gravemoor.0', 'gen/bones.gravemoor.0', 'gen/boulder.gravemoor.0'], decor: [...g('grass', 'gravemoor', 2), ...g('shroom', 'gravemoor', 2), 'gen/pebbles.gravemoor.0', 'gen/bones.gravemoor.1'], fore: [...g('dead', 'gravemoor', 2), 'gen/tomb.gravemoor.1'], layer: { keys: [...g('dead', 'gravemoor'), ...g('willow', 'gravemoor', 2)], tint: '#1e1a34', amt: 0.6 } },
    prismdeep: { back: [...g('prism', 'prismdeep'), ...g('spikes', 'prismdeep'), ...g('bigshroom', 'prismdeep', 2), ...g('boulder', 'prismdeep', 2)], decor: [...g('shard', 'prismdeep'), ...g('shroom', 'prismdeep', 2), 'gen/pebbles.prismdeep.0'], fore: [...g('spikes', 'prismdeep', 2), 'gen/prism.prismdeep.2'], layer: { keys: g('prism', 'prismdeep'), tint: '#1a1450', amt: 0.55 } },
    abyss: { back: [...g('dead', 'abyss'), ...g('spikes', 'abyss'), ...g('bigshroom', 'abyss', 2), ...g('boulder', 'abyss', 2), 'gen/prism.abyss.0'], decor: [...g('shard', 'abyss'), ...g('shroom', 'abyss', 2), 'gen/pebbles.abyss.0'], fore: [...g('dead', 'abyss', 2), 'gen/spikes.abyss.2'], layer: { keys: [...g('dead', 'abyss'), 'gen/prism.abyss.1'], tint: '#14082a', amt: 0.6 } },
    aether: { back: [...g('golden', 'aether'), ...g('blossom', 'aether', 2), ...g('bush', 'aether'), ...g('boulder', 'aether', 2), 'gen/prism.aether.0'], decor: [...g('flowers', 'aether'), ...g('grass', 'aether', 2), 'gen/shard.aether.0'], fore: [...g('bush', 'aether', 2)], layer: { keys: g('golden', 'aether'), tint: '#c8b8e0', amt: 0.5 } },
    pandemonium: { back: [...g('dead', 'pandemonium'), ...g('spikes', 'pandemonium'), ...g('lavarock', 'pandemonium'), 'gen/bones.pandemonium.0', 'gen/tomb.pandemonium.1', 'gen/prism.pandemonium.0'], decor: [...g('pebbles', 'pandemonium', 2), 'gen/bones.pandemonium.1', 'gen/shard.pandemonium.1'], fore: [...g('spikes', 'pandemonium', 2), 'gen/dead.pandemonium.2'], layer: { keys: [...g('dead', 'pandemonium'), ...g('spikes', 'pandemonium', 2)], tint: '#3a0808', amt: 0.6 } },
  };
  // props that emit light (merged into the theme's propLights)
  const LIGHTS = {
    lavarock: { r: 20, color: 'rgba(255,140,60,0.8)', i: 0.45, dy: 10 },
    prism: { r: 34, color: 'rgba(170,130,255,0.8)', i: 0.55, dy: 30 },
    spikes: { r: 18, color: 'rgba(170,130,255,0.7)', i: 0.35, dy: 12 },
    bigshroom: { r: 26, color: 'rgba(120,255,220,0.7)', i: 0.45, dy: 30 },
  };

  SS.PropGen = {
    PAL, SETS, G,
    make(key) {
      const [kind, pal = 'verdant', v = '0'] = key.slice(4).split('.');
      const gen = G[kind]; const P = PAL[pal] || PAL.verdant;
      if (!gen) return null;
      const pix = gen(U.rng(U.hash(key)), P, +v || 0);
      return pix.canvas();
    },
    light(key, theme) {
      const kind = key.slice(4).split('.')[0]; const pal = key.split('.')[1];
      const L = LIGHTS[kind]; if (!L) return null;
      const P = PAL[pal] || {};
      if (kind === 'spikes' || kind === 'prism') {
        const c = P.crystal || P.ice; if (!c) return null;
        const [r, g2, b] = U.hexToRgb(c); return Object.assign({}, L, { color: `rgba(${r},${g2},${b},0.8)` });
      }
      if (kind === 'bigshroom') { const [r, g2, b] = U.hexToRgb(P.cap || '#80ffd0'); return Object.assign({}, L, { color: `rgba(${r},${g2},${b},0.75)` }); }
      return L;
    },
  };
})();
