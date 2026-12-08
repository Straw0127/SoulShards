// SOULSHARD — interactive boss quick-time events (DOM overlay, pointer + keyboard).
// Kinds: mash (tap N times), hold (hold to brace), rhythm (tap on beat), swipe (directional),
//        target (tap appearing targets), timing (stop the needle in the zone), sequence (repeat runes).
// Keyboard: Space/Enter = tap/hold, Arrow keys = swipe, 1-4 = runes.
(function () {
  const SS = window.SS;
  const U = SS.U;
  const ARROWS = { up: '▲', down: '▼', left: '◀', right: '▶' };
  const RUNES = [{ s: '✦', c: '#ff6a6a' }, { s: '◆', c: '#6ad0ff' }, { s: '✶', c: '#ffd860' }, { s: '❖', c: '#b07aff' }];

  class QTE {
    constructor(root) { this.root = root; this.active = null; }

    // cfg: {kind, ...params, prompt, name}, opts: {timeMult, onDone(success, score)}
    start(cfg, opts) {
      this.stop();
      const tm = opts.timeMult || 1;
      const el = U.el('div', 'qte qte-' + cfg.kind);
      el.innerHTML = `<div class="qte-head"><div class="qte-name">${U.esc(cfg.name || '')}</div><div class="qte-prompt">${U.esc(cfg.prompt || '')}</div>
        <div class="qte-timer"><i></i></div></div><div class="qte-body"></div><div class="qte-result"></div>`;
      this.root.appendChild(el);
      const st = this.active = { cfg, el, body: el.querySelector('.qte-body'), timerBar: el.querySelector('.qte-timer i'), t: 0, done: false, onDone: opts.onDone, tm,
        total: (cfg.time || 3) * tm, handlers: [] };
      const on = (target, ev, fn, o) => { target.addEventListener(ev, fn, o); st.handlers.push([target, ev, fn, o]); };
      st.on = on;
      this['_' + cfg.kind](st);
      on(window, 'keydown', (e) => { if (st.key) { st.key(e); if (['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); } });
      on(window, 'keyup', (e) => { if (st.keyUp) st.keyUp(e); });
      requestAnimationFrame(() => el.classList.add('in'));
      SS.Audio.sfx('warn');
      return st;
    }
    stop() {
      const st = this.active; if (!st) return;
      st.handlers.forEach(([t, ev, fn, o]) => t.removeEventListener(ev, fn, o));
      const el = st.el; setTimeout(() => el.remove(), 450);
      el.classList.add('out');
      this.active = null;
    }
    finish(success, score = success ? 1 : 0) {
      const st = this.active; if (!st || st.done) return;
      st.done = true;
      const r = st.el.querySelector('.qte-result');
      r.textContent = success ? (score >= 0.99 ? 'PERFECT!' : 'SUCCESS!') : 'FAILED!';
      r.className = 'qte-result show ' + (success ? 'ok' : 'fail');
      SS.Audio.sfx(success ? 'qte_ok' : 'qte_fail');
      if (navigator.vibrate) try { navigator.vibrate(success ? 30 : [60, 40, 60]); } catch (e) {}
      const cb = st.onDone;
      setTimeout(() => { if (this.active === st) this.stop(); cb(success, score); }, 520);
    }
    // real-time update (unaffected by battle slow-mo)
    update(dt) {
      const st = this.active; if (!st || st.done) return;
      st.t += dt;
      const k = U.clamp(1 - st.t / st.total, 0, 1);
      st.timerBar.style.transform = `scaleX(${k})`;
      if (st.tick) st.tick(dt);
      if (!st.done && st.t >= st.total && !st.noTimeout) (st.timeout ? st.timeout() : this.finish(false));
    }
    _tapArea(st, fn) {
      const pad = U.el('div', 'qte-pad');
      st.el.appendChild(pad);
      st.on(pad, 'pointerdown', (e) => { e.preventDefault(); fn(e); });
      return pad;
    }

    // ---------------- MASH ----------------
    _mash(st) {
      const need = st.cfg.taps || 12; let n = 0;
      st.body.innerHTML = `<div class="mash-btn"><span>TAP!</span><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="bg"/><circle cx="50" cy="50" r="44" class="fg" pathLength="100"/></svg><b>0/${need}</b></div>`;
      const btn = st.body.querySelector('.mash-btn'); const fg = btn.querySelector('.fg'); const lbl = btn.querySelector('b');
      const tap = () => {
        if (st.done) return; n++;
        fg.style.strokeDashoffset = 100 - (n / need) * 100; lbl.textContent = `${n}/${need}`;
        btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
        SS.Audio.sfx('qte_hit', { gap: 0, pitch: 1 + n / need });
        if (st.onTap) st.onTap(n / need);
        if (n >= need) this.finish(true, U.clamp(1.2 - st.t / st.total, 0.5, 1));
      };
      this._tapArea(st, tap);
      st.key = (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) tap(); };
    }

    // ---------------- HOLD ----------------
    _hold(st) {
      const need = (st.cfg.time || 2.2); st.total = need * 1.9 * st.tm; let prog = 0, holding = false;
      st.body.innerHTML = `<div class="hold-ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="bg"/><circle cx="50" cy="50" r="42" class="fg" pathLength="100"/></svg><span>HOLD</span></div>`;
      const ring = st.body.querySelector('.hold-ring'); const fg = ring.querySelector('.fg');
      const pad = this._tapArea(st, () => { holding = true; ring.classList.add('on'); });
      const rel = () => { holding = false; ring.classList.remove('on'); };
      st.on(window, 'pointerup', rel); st.on(window, 'pointercancel', rel); st.on(pad, 'pointerleave', rel);
      st.key = (e) => { if (e.code === 'Space' || e.code === 'Enter') { holding = true; ring.classList.add('on'); } };
      st.keyUp = (e) => { if (e.code === 'Space' || e.code === 'Enter') rel(); };
      st.tick = (dt) => {
        prog = U.clamp(prog + (holding ? dt / need : -dt / need * 1.4), 0, 1);
        fg.style.strokeDashoffset = 100 - prog * 100;
        ring.classList.toggle('warn', !holding && prog > 0);
        if (holding && Math.random() < dt * 8) SS.Audio.sfx('qte_tick', { gap: 90 });
        if (prog >= 1) this.finish(true, U.clamp(1.3 - st.t / st.total, 0.5, 1));
      };
    }

    // ---------------- RHYTHM ----------------
    _rhythm(st) {
      const beats = st.cfg.beats || 6; const spb = 60 / (st.cfg.bpm || 110) / Math.min(1.25, st.tm); const travel = 1.3;
      st.total = travel + beats * spb + 0.6; st.noTimeout = true;
      st.body.innerHTML = `<div class="rhythm-track"><div class="rhythm-hit"></div><div class="rhythm-notes"></div><div class="rhythm-judge"></div></div><div class="rhythm-score"></div>`;
      const notesEl = st.body.querySelector('.rhythm-notes'); const judge = st.body.querySelector('.rhythm-judge'); const score = st.body.querySelector('.rhythm-score');
      const notes = []; let hits = 0, judged = 0;
      for (let i = 0; i < beats; i++) {
        const n = { at: travel + i * spb * (i % 3 === 2 ? 1 : 1) + (i > 3 && i % 2 ? spb * 0.5 : 0), el: U.el('i', 'note'), state: 0 };
        notesEl.appendChild(n.el); notes.push(n);
      }
      const win = 0.16 * Math.min(1.4, st.tm);
      const show = (txt, cls) => { judge.textContent = txt; judge.className = 'rhythm-judge ' + cls; void judge.offsetWidth; judge.classList.add('pop'); };
      const tap = () => {
        if (st.done) return;
        const cand = notes.filter((n) => n.state === 0).sort((a, b) => Math.abs(a.at - st.t) - Math.abs(b.at - st.t))[0];
        if (!cand) return;
        const d = Math.abs(cand.at - st.t);
        if (d <= win) { cand.state = 1; hits += d < win * 0.45 ? 1 : 0.75; judged++; cand.el.classList.add('hit'); show(d < win * 0.45 ? 'PERFECT' : 'GOOD', 'good'); SS.Audio.sfx('qte_hit', { gap: 0 }); }
        else if (d < win * 2.5) { cand.state = 2; judged++; cand.el.classList.add('miss'); show('MISS', 'bad'); SS.Audio.sfx('qte_tick'); }
      };
      this._tapArea(st, tap);
      st.key = (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) tap(); };
      st.tick = () => {
        for (const n of notes) {
          const p = (n.at - st.t) / travel; // 1 -> right edge, 0 -> hit line
          n.el.style.left = `calc(12% + ${U.clamp(p, -0.2, 1.05) * 86}%)`;
          if (n.state === 0 && st.t > n.at + win) { n.state = 2; judged++; n.el.classList.add('miss'); show('MISS', 'bad'); }
        }
        score.textContent = `${Math.floor(hits)} / ${beats}`;
        if (judged >= beats) { const acc = hits / beats; this.finish(acc >= 0.65, acc); }
      };
    }

    // ---------------- SWIPE ----------------
    _swipe(st) {
      const dirs = st.cfg.dirs || ['up']; let idx = 0; const per = st.total / dirs.length;
      st.body.innerHTML = `<div class="swipe-row">${dirs.map((d, i) => `<div class="swipe-arrow ${i === 0 ? 'cur' : ''}" data-i="${i}">${ARROWS[d]}</div>`).join('')}</div><div class="swipe-hint">SWIPE</div>`;
      const arrows = [...st.body.querySelectorAll('.swipe-arrow')];
      let sx = 0, sy = 0, down = false;
      const input = (dir) => {
        if (st.done) return;
        if (dir === dirs[idx]) {
          arrows[idx].classList.add('ok'); arrows[idx].classList.remove('cur'); idx++; SS.Audio.sfx('dodge', { gap: 0 });
          if (st.onTap) st.onTap(idx / dirs.length);
          if (idx >= dirs.length) this.finish(true, U.clamp(1.25 - st.t / st.total, 0.5, 1)); else arrows[idx].classList.add('cur');
        } else { arrows[idx].classList.add('bad'); this.finish(false); }
      };
      const pad = this._tapArea(st, (e) => { down = true; sx = e.clientX; sy = e.clientY; });
      const up = (e) => {
        if (!down) return; down = false;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.hypot(dx, dy) < 24) return;
        input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      };
      st.on(window, 'pointerup', up);
      st.key = (e) => { const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' }[e.code]; if (m && !e.repeat) input(m); };
      void per; void pad;
    }

    // ---------------- TARGET ----------------
    _target(st) {
      const count = st.cfg.count || 5; const life = (st.cfg.life || 1.3) * st.tm; let spawned = 0, hits = 0, missed = 0;
      st.total = (count * (st.cfg.time / count || 0.7) + life) * st.tm; st.noTimeout = true;
      st.body.innerHTML = `<div class="target-field"></div><div class="target-score">0 / ${count}</div>`;
      const field = st.body.querySelector('.target-field'); const sc = st.body.querySelector('.target-score');
      const interval = (st.cfg.time || 3.5) / count * st.tm; let next = 0.2;
      const allowMiss = count >= 6 ? 1 : 0;
      const end = () => { if (spawned >= count && hits + missed >= count) this.finish(missed <= allowMiss, hits / count); };
      st.tick = (dt) => {
        if (spawned < count && st.t >= next) {
          next += interval; spawned++;
          const t = U.el('button', 'target');
          t.style.left = U.rand(10, 84) + '%'; t.style.top = U.rand(14, 72) + '%';
          t.style.setProperty('--life', life + 's');
          t.innerHTML = '<i></i>';
          let gone = false;
          const kill = (ok) => { if (gone) return; gone = true; t.classList.add(ok ? 'hit' : 'miss'); setTimeout(() => t.remove(), 300); if (ok) { hits++; SS.Audio.sfx('qte_hit', { gap: 0 }); } else missed++; sc.textContent = `${hits} / ${count}`; end(); };
          st.on(t, 'pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); kill(true); });
          field.appendChild(t);
          setTimeout(() => kill(false), life * 1000);
        }
      };
    }

    // ---------------- TIMING ----------------
    _timing(st) {
      const need = st.cfg.sweeps || 1; let done = 0; let pos = 0, dir = 1;
      const zoneW = U.clamp((st.cfg.zone || 0.2) * Math.min(1.5, st.tm), 0.08, 0.4);
      let zoneX = U.rand(0.25, 0.75 - zoneW);
      const speed0 = st.cfg.speed || 1.3;
      st.total = (2.6 + need * 1.6) * st.tm;
      st.body.innerHTML = `<div class="timing-bar"><div class="timing-zone"></div><div class="timing-needle"></div></div><div class="timing-count">${need > 1 ? `0 / ${need}` : ''}</div>`;
      const zone = st.body.querySelector('.timing-zone'); const needle = st.body.querySelector('.timing-needle'); const cnt = st.body.querySelector('.timing-count');
      const place = () => { zone.style.left = zoneX * 100 + '%'; zone.style.width = zoneW * 100 + '%'; };
      place();
      const tap = () => {
        if (st.done) return;
        if (pos >= zoneX && pos <= zoneX + zoneW) {
          done++; SS.Audio.sfx('qte_hit', { gap: 0 }); zone.classList.remove('flash'); void zone.offsetWidth; zone.classList.add('flash');
          if (need > 1) cnt.textContent = `${done} / ${need}`;
          if (done >= need) this.finish(true, 1 - Math.abs(pos - (zoneX + zoneW / 2)) / zoneW);
          else { zoneX = U.rand(0.1, 0.9 - zoneW); place(); }
        } else { needle.classList.add('bad'); this.finish(false); }
      };
      this._tapArea(st, tap);
      st.key = (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) tap(); };
      st.tick = (dt) => {
        pos += dir * dt * speed0 * (1 + done * 0.25) / Math.max(0.8, st.tm);
        if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; }
        needle.style.left = pos * 100 + '%';
      };
    }

    // ---------------- SEQUENCE ----------------
    _sequence(st) {
      const len = st.cfg.len || 4; const show = (st.cfg.show || 0.55); const seq = Array.from({ length: len }, () => U.randi(0, 3));
      let phase = 'show', idx = -1, inputIdx = 0;
      st.total = len * show + (st.cfg.time || 4) * st.tm; st.noTimeout = false;
      st.body.innerHTML = `<div class="seq-display">${seq.map(() => '<i></i>').join('')}</div><div class="seq-pads">${RUNES.map((r, i) => `<button class="seq-pad" data-i="${i}" style="--c:${r.c}"><span>${r.s}</span><em>${i + 1}</em></button>`).join('')}</div>`;
      const slots = [...st.body.querySelectorAll('.seq-display i')]; const pads = [...st.body.querySelectorAll('.seq-pad')];
      st.el.querySelector('.qte-prompt').textContent = 'Memorize the runes...';
      let showT = 0;
      const press = (i) => {
        if (st.done || phase !== 'input') return;
        pads[i].classList.remove('flash'); void pads[i].offsetWidth; pads[i].classList.add('flash');
        if (i === seq[inputIdx]) {
          slots[inputIdx].textContent = RUNES[i].s; slots[inputIdx].style.color = RUNES[i].c; slots[inputIdx].classList.add('ok');
          inputIdx++; SS.Audio.sfx('qte_hit', { gap: 0, pitch: 1 + inputIdx * 0.1 });
          if (inputIdx >= len) this.finish(true, 1);
        } else { slots[inputIdx].classList.add('bad'); this.finish(false); }
      };
      pads.forEach((p, i) => st.on(p, 'pointerdown', (e) => { e.preventDefault(); press(i); }));
      st.key = (e) => { const m = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[e.code]; if (m !== undefined && !e.repeat) press(m); };
      st.tick = (dt) => {
        if (phase !== 'show') return;
        showT += dt;
        const cur = Math.floor(showT / show);
        if (showT - cur * show > show * 0.72) pads.forEach((p) => p.classList.remove('lit')); // short gap so repeated runes read as two
        if (cur !== idx && cur <= len) {
          pads.forEach((p) => p.classList.remove('lit'));
          if (cur < len) { pads[seq[cur]].classList.add('lit'); slots[cur].textContent = RUNES[seq[cur]].s; slots[cur].style.color = RUNES[seq[cur]].c; SS.Audio.sfx('qte_tick', { gap: 0 }); }
          idx = cur;
        }
        if (showT >= len * show) {
          phase = 'input'; pads.forEach((p) => p.classList.remove('lit'));
          slots.forEach((s) => { s.textContent = '?'; s.style.color = ''; });
          st.el.querySelector('.qte-prompt').textContent = st.cfg.prompt || 'Repeat the sequence!';
          st.el.classList.add('input');
        }
      };
    }
  }
  SS.QTE = QTE;
})();
