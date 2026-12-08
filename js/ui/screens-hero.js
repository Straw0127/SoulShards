// SOULSHARD — Hero hub: Character Status, Equipment and Talent Tree tabs.
(function () {
  const SS = window.SS;
  const U = SS.U;
  const S = SS.Screens;
  const SLOTS = [['weapon', 'WEAPON', 'weap/sword_01'], ['armor', 'ARMOR', 'item/armor'], ['charm', 'CHARM', 'item/medal']];

  S.hero = {
    cls: 'herohub',
    scene: () => ({ world: 1, heroes: [], pan: 4, dim: 0.55 }),
    build(el, p, inst, game) {
      const UI = SS.UI; const P = SS.Profile;
      const hid = p.heroId || P.data.selectedHero || SS.HEROES[0].id;
      const tab = p.tab || 'status';
      const H = SS.HERO_BY_ID[hid]; const hs = P.hero(hid);
      UI.topbar(el, { back: true, title: H.name.toUpperCase() });
      const tabs = U.el('div', 'tabs');
      for (const [id, label] of [['status', 'Status'], ['equip', 'Equipment'], ['talents', 'Talents' + (P.talentPoints(hid).free ? ` (${P.talentPoints(hid).free})` : '')]]) {
        const t = U.el('div', 'tab' + (id === tab ? ' on' : ''), label);
        t.onclick = () => UI.show('hero', { heroId: hid, tab: id }, { noHistory: true });
        tabs.appendChild(t);
      }
      el.appendChild(tabs);
      const body = U.el('div', 'body'); el.appendChild(body);

      // left column: portrait / level / hero switcher
      const idx = SS.HEROES.findIndex((h) => h.id === hid);
      const art = U.el('div', 'col-art panel gold');
      const need = P.expToNext(hs.level);
      art.innerHTML = `<div class="panel-title">${H.cls}</div>
        <div class="frame"><img src="${UI.imgSrc('portrait/' + hid)}" alt=""></div>
        <div class="nm" style="color:${H.color}">${H.name}</div><div class="cl">${H.title}</div>
        <div class="power">${UI.money('power', P.power(hid))}</div>
        <div class="bar exp" style="width:100%"><i style="transform:scaleX(${hs.level >= P.MAX_LEVEL ? 1 : hs.exp / need})"></i><span>Lv ${hs.level}${hs.level >= P.MAX_LEVEL ? ' MAX' : ` · ${U.fmt(hs.exp)}/${U.fmt(need)}`}</span></div>
        <div class="switch"><button class="btn small ghost" data-d="-1">◀</button><button class="btn small ${P.data.selectedHero === hid ? 'ghost' : 'primary'}" data-sel="1">${P.data.selectedHero === hid ? 'Active' : 'Make active'}</button><button class="btn small ghost" data-d="1">▶</button></div>`;
      art.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => {
        // cycle through owned heroes only
        const owned = SS.HEROES.filter((h) => P.isHeroUnlocked(h.id));
        const oi = Math.max(0, owned.findIndex((h) => h.id === hid));
        const n = owned[(oi + +b.dataset.d + owned.length) % owned.length];
        if (n) UI.show('hero', { heroId: n.id, tab }, { noHistory: true });
      });
      art.querySelector('[data-sel]').onclick = () => { P.data.selectedHero = hid; P.save(); SS.Audio.sfx('equip'); UI.refresh(); };
      body.appendChild(art);

      if (tab === 'status') this.status(body, hid);
      else if (tab === 'equip') this.equip(body, hid, p);
      else this.talents(body, hid, p);
    },

    // ---------------- STATUS
    status(body, hid) {
      const UI = SS.UI; const H = SS.HERO_BY_ID[hid]; const s = SS.Profile.stats(hid); const tp = SS.Profile.talentPoints(hid);
      const main = U.el('div', 'col-main panel scroll');
      main.innerHTML = `<div class="panel-title">Character Status</div>
        <div class="stat-grid">${UI.heroStatRows(hid).map(([l, v]) => UI.statRow(l, v)).join('')}</div>
        <div class="stat-row"><span>Talent points</span><b>${tp.free} free / ${tp.total} earned</b></div>
        <div class="stat-row"><span>Weapon proficiency</span><b>${H.weapons.map((w, i) => SS.WEAPON_CLASSES[w].name + (i === 0 ? ' ★' : '')).join(', ')}</b></div>
        <div class="skill-list">${H.skills.map((sk, i) => {
          const dmg = sk.power ? Math.round(s.atk * sk.power * (1 + s.skillDmg) * (sk.hits || 1)) : 0;
          const need = SS.SKILL_UNLOCK[i]; const locked = s.level < need;
          return `<div class="skill-row${locked ? ' locked' : ''}"><div class="skill-ico" style="outline-color:${sk.color}"><img src="${UI.imgSrc(sk.icon)}" alt=""></div>
            <div><div class="t">${i + 1}. ${sk.name}<i>${(sk.cd * (1 - s.cdr)).toFixed(1)}s${dmg ? ' · ~' + U.fmt(dmg) + ' dmg' : ''}</i>${locked ? `<i class="lockt">🔒 Unlocks at Lv ${need}</i>` : ''}${SS.KEYBINDS.chip(SS.KEYBINDS.skills[i])}</div><div class="d">${sk.desc}</div></div></div>`;
        }).join('')}</div>`;
      body.appendChild(main);
    },

    // ---------------- EQUIPMENT
    equip(body, hid, p) {
      const UI = SS.UI; const P = SS.Profile; const H = SS.HERO_BY_ID[hid];
      let slot = p.slot || 'weapon'; let selUid = p.uid || null;
      const main = U.el('div', 'col-main panel');
      main.innerHTML = '<div class="panel-title">Equipment</div>';
      const row = U.el('div'); row.style.cssText = 'display:flex;gap:.8em;flex:1;min-height:0';
      const left = U.el('div'); left.style.cssText = 'flex:1;display:flex;flex-direction:column;min-width:0';
      const slots = U.el('div', 'slots'); const grid = U.el('div', 'item-grid scroll'); grid.style.flex = '1';
      left.appendChild(slots); left.appendChild(grid);
      const right = U.el('div'); right.style.cssText = 'width:15em;display:flex;flex-direction:column';
      row.appendChild(left); row.appendChild(right); main.appendChild(row); body.appendChild(main);
      const render = () => {
        const eq = P.equipped(hid);
        slots.innerHTML = '';
        for (const [k, label, ph] of SLOTS) {
          const w = U.el('div', 'slot-wrap');
          const s = UI.itemSlot(eq[k], { heroId: hid, emptyIcon: ph, showEq: false, onClick: () => { slot = k; selUid = eq[k] ? eq[k].uid : null; render(); } });
          if (!eq[k]) s.onclick = () => { slot = k; selUid = null; render(); };
          if (slot === k) s.classList.add('sel');
          w.appendChild(s); w.insertAdjacentHTML('beforeend', `<div class="lbl">${label}</div>`);
          slots.appendChild(w);
        }
        const list = P.data.inventory.filter((it) => it.type === slot && (slot !== 'weapon' || SS.Items.canEquip(H, it)))
          .sort((a, b) => SS.Items.power(b) - SS.Items.power(a));
        grid.innerHTML = '';
        if (!list.length) grid.innerHTML = `<div class="muted" style="font-size:.55em;grid-column:1/-1">No ${slot}s yet. Defeat elites and bosses to find gear.</div>`;
        for (const it of list) {
          const s = UI.itemSlot(it, { heroId: hid, onClick: () => { selUid = it.uid; render(); } });
          if (it.uid === selUid) s.classList.add('sel');
          const cur = eq[slot];
          if (!cur || SS.Items.power(it) > SS.Items.power(cur) * 1.001) s.insertAdjacentHTML('beforeend', '<span class="plus up" style="left:.2em;right:auto">▲</span>');
          grid.appendChild(s);
        }
        right.innerHTML = '';
        const it = selUid ? P.item(selUid) : eq[slot];
        const card = UI.itemCard(it, eq[slot], hid); card.style.flex = '1'; right.appendChild(card);
        if (it) {
          const acts = U.el('div', 'acts');
          const isEq = eq[slot] && eq[slot].uid === it.uid;
          const owner = P.equippedBy(it.uid);
          if (!isEq) {
            const lockedW = owner && owner !== hid && it.type === 'weapon';
            const b = U.el('button', 'btn small primary', lockedW ? `Wielded by ${SS.HERO_BY_ID[owner].name.split(' ')[0]}` : owner ? 'Take & equip' : 'Equip');
            b.disabled = !!lockedW;
            b.onclick = () => {
              if (lockedW) return;
              const r = P.equip(hid, it);
              if (!r.ok) UI.toast(r.msg); else { SS.Audio.sfx('equip'); UI.toast(`Equipped ${it.name}`); render(); }
            };
            acts.appendChild(b);
          } else if (slot !== 'weapon') {
            const b = U.el('button', 'btn small ghost', 'Unequip'); b.onclick = () => { P.unequip(hid, slot); render(); }; acts.appendChild(b);
          }
          const up = U.el('button', 'btn small', 'Upgrade ⚒'); up.onclick = () => UI.show('forge', { uid: it.uid, heroId: hid });
          acts.appendChild(up);
          card.appendChild(acts);
        }
      };
      render();
    },

    // ---------------- TALENTS
    talents(body, hid, p) {
      const UI = SS.UI; const P = SS.Profile;
      let sel = p.node || null;
      const main = U.el('div', 'col-main panel');
      main.innerHTML = '<div class="panel-title">Talent Tree</div>';
      const wrap = U.el('div', 'talent-wrap');
      const detail = U.el('div', 'talent-detail panel');
      main.appendChild(wrap);
      body.appendChild(main); body.appendChild(detail);
      const render = () => {
        const hs = P.hero(hid); const tp = P.talentPoints(hid);
        wrap.innerHTML = '';
        for (const B of SS.TALENT_TREE) {
          const bp = P.branchPoints(hid, B.id);
          const col = U.el('div', 'branch'); col.style.setProperty('--bc', B.color);
          col.innerHTML = `<div class="bh" style="color:${B.color}">${B.name} <span class="muted">(${bp})</span></div><div class="bd">${B.desc}</div>`;
          for (let tier = 0; tier < 4; tier++) {
            const row = U.el('div', 'tier');
            if (tier) row.insertAdjacentHTML('beforeend', `<span class="req">${SS.TIER_REQ[tier]}</span>`);
            for (const n of B.nodes.filter((x) => x.tier === tier)) {
              const r = hs.talents[n.id] || 0; const can = P.canLearn(hid, n.id).ok; const locked = bp < SS.TIER_REQ[tier];
              const t = U.el('div', 'tnode' + (r >= n.max ? ' max' : r ? ' some' : '') + (locked ? ' lock' : '') + (can ? ' can' : '') + (n.special ? ' special' : ''));
              t.style.setProperty('--bc', B.color);
              t.innerHTML = `<img src="${UI.imgSrc(n.icon)}" alt=""><b>${r}/${n.max}</b>`;
              if (n.id === sel) t.style.boxShadow = '0 0 0 .18em #fff';
              t.onclick = () => { sel = n.id; render(); };
              row.appendChild(t);
            }
            col.appendChild(row);
          }
          wrap.appendChild(col);
        }
        // detail
        const n = sel && SS.TALENT_BY_ID[sel];
        detail.innerHTML = `<div class="panel-title">Points: ${tp.free}</div>`;
        if (!n) {
          detail.insertAdjacentHTML('beforeend', `<p>Earn 1 talent point per hero level. Deeper tiers need points spent in the same branch (5 / 12 / 20).</p><p>Each hero has a separate tree, so builds can differ.</p>`);
        } else {
          const r = hs.talents[n.id] || 0; const c = P.canLearn(hid, n.id);
          detail.insertAdjacentHTML('beforeend', `<h4>${n.name}</h4><p>Rank ${r} / ${n.max}</p>
            <p>Current: <b class="gold-t">${r ? n.desc(n.per * r) : '—'}</b></p>
            ${r < n.max ? `<p>Next: <b class="up">${n.desc(n.per * (r + 1))}</b></p>` : ''}
            ${!c.ok && r < n.max ? `<p class="down">${c.why}</p>` : ''}`);
          const b = U.el('button', 'btn primary', 'Learn'); b.disabled = !c.ok;
          b.onclick = () => { if (P.learn(hid, n.id)) { SS.Audio.sfx('upgrade'); render(); } };
          detail.appendChild(b);
        }
        const rc = P.resetCost(hid);
        const rb = U.el('button', 'btn small danger', `Reset (${rc} shards)`); rb.style.marginTop = 'auto';
        rb.disabled = tp.spent === 0;
        rb.onclick = () => UI.confirm('Reset talents?', `Refund all ${tp.spent} talent points for ${rc} soulshards.`, () => {
          if (!P.resetTalents(hid)) { UI.toast('Not enough soulshards'); return; }
          UI.toast('Talents reset'); render();
        }, 'Reset', 'danger');
        detail.appendChild(rb);
      };
      render();
    },
  };
})();
