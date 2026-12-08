// SOULSHARD — shared helpers (math, random, easing, formatting)
(function () {
  const SS = (window.SS = window.SS || {});

  const U = (SS.U = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    damp: (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)),
    dist: (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay),
    rand: (a = 0, b = 1) => a + Math.random() * (b - a),
    randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    chance: (p) => Math.random() < p,
    sign: (v) => (v < 0 ? -1 : 1),
    // Weighted pick: items [{w:number,...}] or [[item, weight]]
    weighted(list, key = 'w') {
      let total = 0;
      for (const it of list) total += Array.isArray(it) ? it[1] : it[key];
      let r = Math.random() * total;
      for (const it of list) {
        r -= Array.isArray(it) ? it[1] : it[key];
        if (r <= 0) return Array.isArray(it) ? it[0] : it;
      }
      return Array.isArray(list[0]) ? list[0][0] : list[0];
    },
    // Deterministic PRNG (mulberry32) for procedural content
    rng(seed) {
      let a = seed >>> 0;
      const f = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      f.range = (a1, b1) => a1 + f() * (b1 - a1);
      f.int = (a1, b1) => Math.floor(a1 + f() * (b1 - a1 + 1));
      f.pick = (arr) => arr[Math.floor(f() * arr.length)];
      return f;
    },
    hash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return h >>> 0;
    },
    ease: {
      outCubic: (t) => 1 - Math.pow(1 - t, 3),
      inCubic: (t) => t * t * t,
      inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
      outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
      outQuad: (t) => 1 - (1 - t) * (1 - t),
    },
    fmt(n) {
      n = Math.floor(n);
      if (n < 10000) return String(n);
      const units = ['K', 'M', 'B', 'T', 'Qa'];
      let u = -1;
      let v = n;
      while (v >= 1000 && u < units.length - 1) { v /= 1000; u++; }
      return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + units[u];
    },
    pct: (v, d = 0) => (v * 100).toFixed(d) + '%',
    hexToRgb(hex) {
      const h = hex.replace('#', '');
      const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    rgba(hex, a) { const [r, g, b] = U.hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; },
    mixHex(a, b, t) {
      const A = U.hexToRgb(a), B = U.hexToRgb(b);
      const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
      return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
    },
    uid: () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4),
    el(tag, cls, html) {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (html !== undefined) e.innerHTML = html;
      return e;
    },
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  });
})();
