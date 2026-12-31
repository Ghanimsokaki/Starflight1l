# Heliopause

A 3D starship combat game for the browser. You captain one of thirty-two starships against the Ember Tithe, who cage dying stars and burn them.

It is an original game in the tactical starship genre: its story, enemy fleet, interface, sounds and missions were made for this project.

## Play

The game is plain HTML and JavaScript with no build step, but it must be served over HTTP:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. It also runs as it is on GitHub Pages.

**Controls set themselves.** Touch, keyboard and mouse, or a gamepad: the game follows whatever you last used. Auto helm flies the ship until you steer, and takes over again when you let go. Press T to switch it off.

**Explore the Reach** is an open world: sixteen star systems, fifty-nine worlds and the open space between them. Fly anywhere, dock at stations for contracts, ships and refits, scan what you find, survey worlds, and pick your own fights. Set out from the title screen; there is no mission to choose. Story battles are offered at docks.

Every ship has its own colours, surface pattern, gun power and special ability. Anti Solar siphons shields, Corona burns, Eclipse freezes, Equinox throws lightning, Cetus swallows small ships whole, and so on. The eight ships of the Menagerie are alive: the snake slithers, the phoenix beats its wings, the dragon breathes fire.

**All ships** on the title screen and at docks opens the whole fleet, with what each ship does and what it costs.

**Walk your ship.** Press L to leave the captain's chair and explore in first person: bridge, cabin, garden, workshop, cargo hold and engine room. The crew flies and fights while you are away. Heavy hits break things inside; go and fix them.

**Ring races.** Find a race course, press F, and fly the eight hoops as fast as you can.

**Call in ships.** Press K to bring in any enemies you like, or friends to fly with you. Distress calls and wanted ships also turn up on their own.

**Paint shop.** Press Paint on any ship to pick a texture (the original look, 38 patterns, or a picture of your own), your own colours, light colour and finish.

**Shipyard.** Press Build a ship to design your own from hulls, wings, engines, noses, bridges and fittings. Choose its guns, gun power, special ability and strengths, then fly it. Share codes let friends load your design.

Paint, pictures and designs are kept in the browser on your device.

**First steps.** A short guide in the corner teaches one thing at a time: steering, docking, contracts, fighting, walking your ship and warping. Hide it at any time, or bring it back in Settings.

**Settings** (on the title screen, in the top bar and in the pause menu) hold enemy strength, music and effects volume, look speed, camera shake, slow motion, damage numbers and graphics. Graphics are chosen for your device unless you pick a level. You can also copy your progress as a save code and load it in another browser.

| Key | Action |
| --- | --- |
| T | Auto helm on/off |
| F | Dock, scan, survey, enter or leave (whatever the prompt says) |
| L | Leave the captain's chair, or sit back down |
| K | Call in enemies or friends |
| N | Set course for the next place |
| J | Star chart and warp |
| W A S D or arrows | Steer |
| Q / E | Throttle down / up |
| R | Cruise speed (guns offline) |
| Tab or click | Pick a target |
| Space | Nova torpedo |
| 1 to 7 | Abilities (7 is unique to each ship) |
| Z X C V B | Power to weapons, shields, engines, systems, or balanced |
| Y, left Ctrl | Autofire on/off, fire by hand |
| G, drag, wheel | Camera mode, look, zoom |
| M, Esc, H | Mute, pause, how to play |

**How to win:** turn side-on so all lances bear, wear down one shield facing, then put a Nova through the gap.

## Files

- `js/data.js`: every ship, weapon, ability, upgrade and mission. Change balance or add missions here.
- `js/foes.js`: the enemy ships, built in code
- `js/structures.js`: stations, shipyard, habitat ring, gate and freighters
- `js/ships.js`: eighteen fleet ships built in code, scavengers and civilian traffic
- `js/beasts.js`, `js/motion.js`: the eight living ships, and how wings, necks and tails move
- `js/liveries.js`: each ship's paint, pattern, glow and gun power
- `js/deck.js`: the inside of the ship, its crew and walking
- `js/builder.js`: shipyard parts and the code that turns a design into a ship
- `js/skins.js`, `js/studio.js`: materials for a paint job, and the studio screen
- `js/gfx.js`: picks the graphics level
- `js/materials.js`: hull plating, rock, wear and windows, read from the baked sheets in `assets/fx/`
- `js/warp.js`: the warp corridor
- `js/sim.js`: flight, weapons, shields, AI and the mission runner
- `js/fx.js`: explosions, smoke, sparks, beams, shields and shockwaves
- `js/world.js`, `js/audio.js`: skies, suns, planets and asteroids; synthesised sound
- `js/prefs.js`: settings, save codes, the first steps guide
- `js/hud.js`, `js/main.js`: interface, input, camera, hangar
- `assets/ships/`: the six fleet models, after `tools/polish.py`
- `assets/sky/`, `assets/world/`, `assets/ui/`: skies, planets and ship pictures, painted ahead of time by `tools/bake.mjs` and `tools/portraits.mjs`
- `assets/fx/`: explosion sheets from a fluid simulation (`tools/fire.py`), and hull, rock and effect sheets (`tools/surfaces.py`)
- `tools/pack.py`, `tools/pack-ui.py`: compress what those tools draw
- `tools/polish.py`: adds surface detail and baked shading to a ship model
- `vendor/three/`: three.js r170 (MIT licence)
