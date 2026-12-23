# Heliopause

A 3D starship combat game for the browser. You captain one of six capital ships against the Ember Tithe, who cage dying stars and burn them.

It is an original game in the tactical starship genre: its story, enemy fleet, interface, sounds and missions were made for this project.

## Play

The game is plain HTML and JavaScript with no build step, but it must be served over HTTP:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. It also runs as it is on GitHub Pages.

**Controls set themselves.** Touch, keyboard and mouse, or a gamepad: the game follows whatever you last used. Auto helm flies the ship until you steer, and takes over again when you let go. Press T to switch it off.

**Open voyage** has eight star systems. Open the star chart (J) and warp between them.

| Key | Action |
| --- | --- |
| T | Auto helm on/off |
| J | Star chart and warp |
| W A S D or arrows | Steer |
| Q / E | Throttle down / up |
| R | Cruise speed (guns offline) |
| Tab or click | Pick a target |
| Space | Nova torpedo |
| 1 to 7 | Abilities (7 is unique to each ship) |
| Z X C V B | Power to weapons, shields, engines, systems, or balanced |
| F, left Ctrl | Autofire on/off, fire by hand |
| G, drag, wheel | Camera mode, look, zoom |
| M, Esc | Mute, pause |

**How to win:** turn side-on so all lances bear, wear down one shield facing, then put a Nova through the gap.

## Files

- `js/data.js`: every ship, weapon, ability, upgrade and mission. Change balance or add missions here.
- `js/foes.js`: the enemy ships, built in code
- `js/structures.js`: stations, shipyard, habitat ring, gate and freighters
- `js/materials.js`: procedural hull plating, wear and windows
- `js/warp.js`: the warp corridor
- `js/sim.js`: flight, weapons, shields, AI and the mission runner
- `js/fx.js`, `js/world.js`, `js/audio.js`: effects, space backdrops, synthesised sound
- `js/hud.js`, `js/main.js`: interface, input, camera, hangar
- `assets/ships/`: the six fleet models, after `tools/polish.py`
- `tools/polish.py`: adds surface detail and baked shading to a ship model
- `vendor/three/`: three.js r170 (MIT licence)
