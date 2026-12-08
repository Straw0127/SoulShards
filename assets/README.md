# SOULSHARD asset guide

Every image the game uses is listed in `js/data/manifest.js` under a short **key**, for example
`char/swordsman` or `fx/a_07`. The code only refers to keys. To replace a piece of art, overwrite
the PNG at the same path, or point the key at a new file.

If a file is missing, the game still runs. `SS.Assets` draws a labelled placeholder in the
category's colour and lists it in `SS.Assets.missing`. Type that in the browser console to see
what still needs art.

## Folders

| Folder | Key prefix | Contents |
|---|---|---|
| `sprites/characters/` | `char/` | The 16 hero sprites (`swordsman.png` … `holyknight.png`) and summons (`summon_skull.png`) |
| `portraits/` | `portrait/` | Hero portraits, 70×116, used in menus and the HUD |
| `sprites/monsters/` | `mon/` | Regular and elite monsters |
| `sprites/bosses/` | `boss/` | Large boss sprites |
| `sprites/weapons/` | `weap/` | Weapon icons (sword_01, bow_02, staff_07 …), grouped by class in `js/data/items.js` |
| `sprites/fx/` | `fx/` | Skill and impact effects, magic circles, projectiles |
| `sprites/items/` | `item/` | Currencies (gold, ore, soulshard), potions, armor and charm icons |
| `sprites/icons/` | `icon/` | Talent and UI icons |
| `sprites/props/`, `sprites/tiles/` | `prop/`, `tile/` | World decoration and ground tiles |
| `backgrounds/` | `bg/` | Far-layer world vistas, one per world |
| `source/` | — | The original sheets you supplied, kept untouched |
| `sprites/_raw/` | — | Every sprite sliced from the source sheets, before naming (reference only) |
| `audio/` | — | Optional. See "Audio" below |

## Sprite conventions

- PNG with transparency. Keep native pixel size; the renderer scales with nearest-neighbour, so art stays crisp.
- Characters face **right**. Monsters and bosses can face either way. Set `nf: 1` (faces right) or `nf: -1` (faces left) on the monster or boss entry.
- The anchor is bottom-centre, at the feet.

## Adding animation spritesheets

Single images are animated procedurally: breathing, run bob, lunges, casting rise, hit flash,
knockback, death fall. Once you have real frames, change the manifest entry from a string to an
object:

```js
'char/swordsman': {
  src: 'assets/sprites/characters/swordsman_sheet.png', frameW: 48, frameH: 48,
  anims: {
    idle:   { row: 0, frames: 4, fps: 6 },
    run:    { row: 1, frames: 6, fps: 12 },
    attack: { row: 2, frames: 5, fps: 14 },
    cast:   { row: 3, frames: 4, fps: 10 },
    hurt:   { row: 4, frames: 2, fps: 10 },
    dodge:  { row: 5, frames: 3, fps: 12 },
    die:    { row: 6, frames: 5, fps: 8 },
  },
},
```

The actor switches to frame animation automatically. Any state that isn't listed falls back to `idle`.

## Adding content

- **Hero:** add an entry to `SS.HEROES` in `js/data/characters.js` (stats, weapons, 3 skills), then the sprite and portrait keys in the manifest.
- **Monster:** add to `SS.MONSTERS` in `js/data/monsters.js`, then put its id in a world's `roster` or `elites`.
- **Boss:** add to `SS.BOSSES` in `js/data/bosses.js` (moves, phases, QTE configs), then reference it from a world's `bosses`.
- **World:** add to `SS.WORLDS` in `js/data/worlds.js`. It gets 20 generated stages automatically.

## Audio

Music and SFX are synthesized at runtime, so no files are needed. To use recorded audio, place files
in `assets/audio/` and register them before the game starts, for example at the end of
`js/core/audio.js`:

```js
SS.Audio.files['sfx:hit'] = 'assets/audio/sfx/hit.ogg';
SS.Audio.files['music:menu'] = 'assets/audio/music/menu.ogg';
```

## Dev tools

`tools/dev-server.js` serves the game locally with `node tools/dev-server.js` at http://localhost:5173.

- `tools/slicer.html` cuts sprites out of a sheet.
- `tools/contact.html?dir=...` previews a folder of sprites.
- `tools/organize-assets.js` copies sliced sprites to their named files.
