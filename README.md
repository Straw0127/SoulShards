# SOULSHARD

A 2D pixel-art action RPG for the browser, built with plain HTML, CSS and JavaScript on Canvas 2D.
There is no build step and no dependencies.

Fight through waves of monsters that come at you from the front and from behind. Move with a
joystick or the keyboard, hold the attack button, and time your skills, evades and the
health potions you find in treasure chests. Prefer to focus on tactics? Switch on **AUTO** and the hero moves and
attacks on their own. Every stage ends in a cinematic side-view boss duel with interactive
quick-time attacks.

## Play

- **Local:** run `node tools/dev-server.js` and open http://localhost:5173. Opening `index.html` directly also works in most browsers.
- **Controls (desktop):**
  - `W` `A` `S` `D` or arrow keys: move
  - `J` or `Space` (hold): basic attack
  - `1` `2` `3` or `U` `I` `O`: skills
  - `K` or `Shift`: evade
  - `R`: health potion (start with 1; a chest mid-stage and one before the boss give 1 more each)
  - `T`: toggle auto battle
  - `Esc`: pause
  - During QTEs: `Space`, arrow keys or `1`–`4`
- **Controls (mobile):** drag the floating joystick on the lower left, hold the big attack button, and tap the skill buttons around it. QTEs take taps, holds and swipes. Play in landscape.

## Progression at a glance

- **Heroes:** your first hero is free. The other 15 are bought in the Heroes screen with gold (Classic 2,000 · Specialist 5,000 · Rare 12,000 + 15 soulshards · Legendary 30,000 + 40 soulshards).
- **Skills:** every hero starts with one skill. The second unlocks at hero Lv 5 and the third at Lv 10.
- **Weapons:** upgrade them in the Soulforge with gold, ore and (past +10) soulshards.

## What's in the game

| System | Status |
|---|---|
| Worlds | 10 themed worlds, each with its own palette, parallax layers, weather, lighting, music, monster roster and bosses |
| Stages | 20 per world (200 total), generated from data; 6 to 20 waves each, then a boss |
| Heroes | 16 heroes with distinct stats, weapon proficiencies, attack styles and 3 unique skills each (48 skills) |
| Combat | Joystick / keyboard movement and a hold-to-attack button with attack assist, or full auto battle; enemies flank from both sides; telegraphed enemy specials; perfect evades; status effects (burn, chill, shock, poison, bleed, stun, freeze) |
| Environments | Supplied vista art plus procedurally painted pixel-art props per world (oaks, pines, birches, willows, palms, cacti, dead trees, crystal growths, giant mushrooms, boulders, logs, graves, grass, flowers, ferns...) in a detailed parallax tree-line, back props, ground details and foreground silhouettes |
| Bosses | 10 signature world guardians, lieutenants on stages 5, 10 and 15 (an "Ascended" variant on 15), and a uniquely named champion on every other stage; phases, weaknesses and melee/ranged/hybrid ranges |
| Boss duels | Side-view duel with the hero on the left and the boss on the right. Spacing follows the weapon's range. Letterbox framing and cinematic camera |
| QTEs | Tap (mash), hold, rhythm, swipe, target, timing and sequence. Each signature boss has its own set. Success counters, parries, breaks or dodges; failure costs heavy damage |
| Gear | 12 weapon classes, armor and charms; 6 rarities (Common to Mythic); random affixes; compare, equip, salvage |
| Forge | Upgrade levels capped by rarity (+5 to +30), rising gold and ore costs, soulshards past +10 |
| Progression | Hero levels to 120, EXP, level-up rewards, a 3-branch talent tree per hero (21 talents), refundable for shards |
| Screens | Main menu, hero select, world map, stage select, battle HUD, boss duel, status, equipment, talents, armory, forge, rewards and defeat, settings, pause |
| Saving | Progress and settings saved to `localStorage`, with autosave |
| Audio | Synthesized chiptune music per world and WebAudio SFX; recorded files can override any cue |

## Project layout

```
index.html            page shell, loads scripts in order
css/                  main.css (UI kit), screens.css (menus), hud.css (battle HUD + QTEs)
js/core/              engine: util, assets, audio, save, camera, particles, renderer, sprite, propgen, background
js/data/              content: manifest, characters, items, monsters, bosses, worlds, talents
js/game/              systems: stages, profile, actors, skills, qte, battle, menuscene
js/ui/                ui (screen manager + widgets), hud, screens-*.js
js/main.js            boot, game loop, battle lifecycle
assets/               art (see assets/README.md)
tools/                dev server, sprite slicer, contact-sheet viewer, asset organizer, balance simulator
```

All content is data. To add a world, hero, monster or boss, add an entry in `js/data/`. The
engine needs no changes. See `assets/README.md` for adding art and spritesheets.

## Balance testing

`tools/balance-sim.js` plays stages headlessly as a simulated player. To use it, open the game,
then in the browser console run:

```js
var s = document.createElement('script'); s.src = 'tools/balance-sim.js'; document.head.appendChild(s);
SIM.campaignAsync('swordsman', 0, 2);   // later: SIM.log, SIM.done
```

It plays on the live save, so use **Settings → Reset progress** afterwards (or stub
`SS.Profile.save` and start from `SS.Profile.fresh()` to keep your save untouched).

## Known limits

- The supplied character art is one frame per hero. Animation is procedural (squash, stretch, lunges, recoil, casting, knockback, death), and real spritesheets are picked up automatically once added to the manifest.
- Stage-by-stage balance was tuned with the simulator for the early and middle worlds. Late worlds are deliberately steep and need more hand tuning with real play.
