// SOULSHARD — Weapon Inventory (armory: browse, compare, equip, salvage) and the Forge (upgrades).
(function () {
  const SS = window.SS;
  const U = SS.U;
  const S = SS.Screens;
  const TYPE_ICON = { weapon: 'weap/sword_01', armor: 'item/armor', charm: 'item/medal' };

  // ---------------------------------------------------------------- INVENTORY
  S.inventory = {
    cls: 'inventory',
    scene: () => ({ world: 2, heroes: [], pan: 4, dim: 0.55 }),
    build(el, p, inst, game) {
      const UI = SS.UI; const P = SS.Profile;
      const hid = P.data.selectedHero || SS.HEROES[0].id; const H = SS.HERO_BY_ID[hid];
      let filter = p.filter || 'all', sort = p.sort || 'power', selUid = p.uid || null;
      UI.topbar(el, { back: true, title: 'ARMORY' });
      const tabs = U.el('div', 'tabs'); el.appendChild(tabs);
      const body = U.el('div', 'body'); el.appendChild(body);
      const list = U.el('div', 'list panel'); list.innerHTML = '<div class="panel-title">Inventory</div>';
      const bar = U.el('div', 'sortbar'); const grid = U.el('div', 'item-grid scroll');
      list.appendChild(bar); list.appendChild(grid);
      const side = U.el('div', 'side');
      body.appendChild(list); body.appendChild(side);

      const items = () => {
        let l = P.data.inventory.filter((it) => filter === 'all' || it.type === filter);
        const key = sort === 'power' ? (it) => -SS.Items.power(it) - it.rarity * 1e-3 : sort === 'rarity' ? (it) => -(it.rarity * 1e6 + it.plus * 1e3 + it.ilvl) : (it) => -P.data.inventory.indexOf(it);
        return l.sort((a, b) => key(a) - key(b));
      };
      const render = () => {
        tabs.innerHTML = '';
        for (const [id, label] of [['all', 'All'], ['weapon', 'Weapons'], ['armor', 'Armor'], ['charm', 'Charms']]) {
          const t = U.el('div', 'tab' + (filter === id ? ' on' : ''), label); t.onclick = () => { filter = id; render(); }; tabs.appendChild(t);
        }
        bar.innerHTML = `<span class="cnt">${P.data.inventory.length} items · equipping for <b class="gold-t">${H.name}</b></span><span class="sp"></span>`;
        for (const [id, label] of [['power', 'Power'], ['rarity', 'Rarity'], ['new', 'Newest']]) {
          const b = U.el('button', 'btn small ' + (sort === id ? 'primary' : 'ghost'), label); b.onclick = () => { sort = id; render(); }; bar.appendChild(b);
        }
        const bulk = U.el('button', 'btn small danger', 'Salvage junk');
        bulk.title = 'Salvage every unequipped Common and Uncommon item';
        bulk.onclick = () => {
          const junk = P.data.inventory.filter((it) => it.rarity <= 1 && !P.equippedBy(it.uid) && it.plus === 0);
          if (!junk.length) { UI.toast('No unequipped Common/Uncommon items'); return; }
          const g = junk.reduce((a, it) => a + SS.Items.salvageValue(it).gold, 0), o = junk.reduce((a, it) => a + SS.Items.salvageValue(it).ore, 0);
          UI.confirm('Salvage junk?', `Break down ${junk.length} unequipped Common/Uncommon items (+0) into ${U.fmt(g)} gold and ${o} ore. They are destroyed.`, () => {
            junk.forEach((it) => P.removeItem(it.uid)); P.data.gold += g; P.data.ore += o; P.save(); SS.Audio.sfx('coin'); selUid = null; UI.refresh();
          }, 'Salvage', 'danger');
        };
        bar.appendChild(bulk);
        grid.innerHTML = '';
        const l = items();
        if (!l.length) grid.innerHTML = '<div class="muted" style="font-size:.55em;grid-column:1/-1">Nothing here yet.</div>';
        for (const it of l) {
          const s = UI.itemSlot(it, { heroId: hid, onClick: () => { selUid = it.uid; render(); } });
          if (it.uid === selUid) s.classList.add('sel');
          grid.appendChild(s);
        }
        // side card
        side.innerHTML = '';
        const it = selUid && P.item(selUid);
        const cur = it ? P.equipped(hid)[it.type] : null;
        const card = UI.itemCard(it, cur, hid); side.appendChild(card);
        if (it) {
          if (cur && cur.uid !== it.uid) card.insertAdjacentHTML('beforeend', `<div class="cmp muted">Compared with equipped: <span class="rar${cur.rarity}">${U.esc(cur.name)}${cur.plus ? ' +' + cur.plus : ''}</span></div>`);
          const acts = U.el('div', 'acts');
          const owner = P.equippedBy(it.uid);
          if (owner !== hid) {
            const can = SS.Items.canEquip(H, it) && !(owner && it.type === 'weapon');
            const b = U.el('button', 'btn small primary', 'Equip'); b.disabled = !can;
            b.onclick = () => { const r = P.equip(hid, it); if (!r.ok) UI.toast(r.msg); else { SS.Audio.sfx('equip'); render(); } };
            acts.appendChild(b);
          }
          const f = U.el('button', 'btn small', 'Forge ⚒'); f.onclick = () => UI.show('forge', { uid: it.uid, heroId: hid }); acts.appendChild(f);
          const sv = SS.Items.salvageValue(it);
          const sb = U.el('button', 'btn small danger', 'Salvage'); sb.disabled = !!owner;
          sb.title = owner ? 'Unequip first' : '';
          sb.onclick = () => UI.confirm('Salvage item?', `Destroy ${U.esc(it.name)} for ${U.fmt(sv.gold)} gold and ${sv.ore} ore.`, () => {
            P.removeItem(it.uid); P.data.gold += sv.gold; P.data.ore += sv.ore; P.save(); SS.Audio.sfx('coin'); selUid = null; UI.refresh();
          }, 'Salvage', 'danger');
          acts.appendChild(sb);
          card.appendChild(acts);
        }
        // equipped summary
        const eqp = U.el('div', 'panel'); eqp.style.padding = '.9em .6em .5em';
        eqp.innerHTML = `<div class="panel-title">${H.name.split(' ')[0]}'s gear</div>`;
        const row = U.el('div', 'slots'); row.style.margin = '0';
        const eq = P.equipped(hid);
        for (const k of ['weapon', 'armor', 'charm']) row.appendChild(UI.itemSlot(eq[k], { heroId: hid, showEq: false, emptyIcon: TYPE_ICON[k], onClick: (x) => { selUid = x.uid; render(); } }));
        eqp.appendChild(row);
        side.appendChild(eqp);
        UI.curParams = { filter, sort, uid: selUid };
      };
      render();
    },
  };

  // ---------------------------------------------------------------- FORGE (weapon upgrade)
  S.forge = {
    cls: 'forge',
    scene: () => ({ world: 3, heroes: [], pan: 3, dim: 0.5 }),
    build(el, p, inst, game) {
      const UI = SS.UI; const P = SS.Profile;
      const hid = p.heroId || P.data.selectedHero;
      let selUid = p.uid || (P.equipped(hid).weapon || {}).uid;
      UI.topbar(el, { back: true, title: 'THE SOULFORGE' });
      const pick = U.el('div', 'panel'); pick.style.cssText = 'position:absolute;left:.8em;top:4.2em;bottom:.8em;width:12.5em;padding:.9em .4em .4em;display:flex;flex-direction:column';
      pick.innerHTML = '<div class="panel-title">Choose item</div>';
      const grid = U.el('div', 'item-grid scroll'); grid.style.flex = '1'; pick.appendChild(grid);
      const col = U.el('div', 'center-col'); col.style.cssText = 'left:14em;right:.8em;width:auto;transform:none';
      el.appendChild(pick); el.appendChild(col);
      const sparks = U.el('div', 'sparks'); el.appendChild(sparks);

      const render = (hit) => {
        const rank = (it) => { const o = P.equippedBy(it.uid); return o === hid ? 2 : o ? 0 : 1; };
        const list = P.data.inventory.slice().sort((a, b) => rank(b) - rank(a) || b.rarity - a.rarity || b.plus - a.plus);
        grid.innerHTML = '';
        for (const it of list) {
          const s = UI.itemSlot(it, { heroId: hid, onClick: () => { selUid = it.uid; render(); } });
          if (it.uid === selUid) s.classList.add('sel');
          grid.appendChild(s);
        }
        const it = selUid && P.item(selUid);
        col.innerHTML = '';
        if (!it) { col.innerHTML = '<div class="panel" style="padding:1em;font-size:.7em">Select an item to upgrade.</div>'; return; }
        const R = SS.RARITIES[it.rarity]; const maxed = it.plus >= R.maxPlus;
        const anvil = U.el('div', 'anvil' + (hit ? ' hit' : ''));
        anvil.appendChild(UI.itemSlot(it, { heroId: hid }));
        col.appendChild(anvil);
        col.insertAdjacentHTML('beforeend', `<div class="rar${it.rarity}" style="font-size:.85em;font-weight:700;text-shadow:0 .1em 0 #000">${U.esc(it.name)} +${it.plus}</div>`);
        const table = U.el('div', 'cmp-table panel');
        table.innerHTML = `<div class="panel-title">${maxed ? 'Maximum level' : `+${it.plus} → +${it.plus + 1}`}</div>`;
        const now = UI.itemLines(it);
        const nxt = maxed ? null : UI.itemLines(Object.assign({}, it, { plus: it.plus + 1 }));
        now.forEach(([label, v, k], i) => {
          const nv = nxt ? nxt[i][1] : v; const changed = Math.abs(nv - v) > 1e-6;
          table.insertAdjacentHTML('beforeend', `<div class="stat-row"><span>${label}</span><span>${UI.fmtStat(k, v)}</span><b class="${changed ? 'up' : ''}">${changed ? '→ ' + UI.fmtStat(k, nv) : ''}</b></div>`);
        });
        if (it.affixes.length) table.insertAdjacentHTML('beforeend', `<div class="stat-row"><span>Affix power</span><span>+${it.plus * 2}%</span><b class="up">${maxed ? '' : '→ +' + (it.plus + 1) * 2 + '%'}</b></div>`);
        const milestone = [5, 10, 15, 20, 25, 30].find((m) => m > it.plus && m <= R.maxPlus);
        if (milestone) table.insertAdjacentHTML('beforeend', `<div class="note">${milestone >= 10 ? 'At +10 and above the weapon glows in battle and its trail takes on its rarity colour.' : 'Every level raises the item\'s core stats by about 7%.'} Next milestone: +${milestone}.</div>`);
        col.appendChild(table);
        if (!maxed) {
          const c = SS.Items.upgradeCost(it); const d = P.data;
          const ok = d.gold >= c.gold && d.ore >= c.ore && d.shards >= c.shards;
          col.insertAdjacentHTML('beforeend', `<div class="cost"><span class="${d.gold < c.gold ? 'no' : ''}">${UI.money('gold', c.gold)}</span><span class="${d.ore < c.ore ? 'no' : ''}">${UI.money('ore', c.ore)}</span>${c.shards ? `<span class="${d.shards < c.shards ? 'no' : ''}">${UI.money('shards', c.shards)}</span>` : ''}</div>`);
          const b = U.el('button', 'btn primary big', 'Upgrade'); b.disabled = !ok;
          b.onclick = () => {
            const c2 = SS.Items.upgradeCost(it);
            if (d.gold < c2.gold || d.ore < c2.ore || d.shards < c2.shards) { UI.toast('Not enough materials'); return; }
            d.gold -= c2.gold; d.ore -= c2.ore; d.shards -= c2.shards; it.plus++;
            P.save(); SS.Audio.sfx('upgrade');
            this.burst(sparks, it.rarity);
            if (it.plus % 5 === 0) UI.toast(`${it.name} reached +${it.plus}!`, 'r' + it.rarity);
            render(true);
            // refresh top bar currencies
            const tb = el.querySelector('.topbar'); if (tb) { tb.remove(); UI.topbar(el, { back: true, title: 'THE SOULFORGE' }); }
          };
          col.appendChild(b);
          col.insertAdjacentHTML('beforeend', `<div class="note">${R.name} items can reach +${R.maxPlus}. Upgrades past +10 also cost soulshards. Upgrades always succeed.</div>`);
        } else col.insertAdjacentHTML('beforeend', `<div class="note">This ${R.name} item is fully upgraded. Higher-rarity items can go further.</div>`);
      };
      render();
    },
    burst(host, rarity) {
      const col = SS.RARITIES[rarity].color;
      for (let i = 0; i < 26; i++) {
        const s = U.el('i'); const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 7;
        s.style.left = 'calc(14em + (100% - 14.8em) / 2)'; s.style.top = '8.2em';
        s.style.setProperty('--dx', Math.cos(a) * r + 'em'); s.style.setProperty('--dy', Math.sin(a) * r + 'em');
        if (i % 3 === 0) s.style.background = col;
        host.appendChild(s); setTimeout(() => s.remove(), 750);
      }
    },
  };
})();
