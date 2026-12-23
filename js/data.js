// All tunable numbers and all mission scripts live here.
const D = Math.PI / 180;
export const lance = (dmg, dir = 0, cd = 1.25) => ({ kind: 'lance', dmg, cd, arc: 125 * D, dir: dir * D, range: 1000 });
export const cannon = (dmg, cd = 0.55) => ({ kind: 'cannon', dmg, cd, arc: 40 * D, dir: 0, range: 850 });
export const nova = (dmg, cd = 6) => ({ kind: 'nova', dmg, cd, arc: 50 * D, dir: 0, range: 1200 });

// speed: units/s at full throttle. turn: radians/s. shield: strength of each of the four facings.
export const FLEET = {
  antisolar: { name: 'USS Anti Solar', cls: 'Prototype explorer', file: 'USS_Anti_Solar', hull: 1050, shield: 480, speed: 84, turn: 0.52,
    weapons: [lance(44), lance(44), lance(44, 180), nova(260)], sig: 'collapse', blurb: 'Drinks the light out of a target, then gives it all back at once.' },
  scout: { name: 'Solar Wind', cls: 'Scout', file: 'Blue_Solar_Wind_Scout', hull: 720, shield: 360, speed: 122, turn: 0.98,
    weapons: [cannon(23), cannon(23), lance(32), nova(210, 5)], sig: 'ghost', blurb: 'Fast and fragile. Vanish, get behind them, strike.' },
  frigate: { name: 'Corona', cls: 'Frigate', file: 'Blue_Corona_Frigate', hull: 900, shield: 410, speed: 104, turn: 0.78,
    weapons: [cannon(27), cannon(27), cannon(27), lance(34, 180), nova(230, 5.5)], sig: 'barrage', blurb: 'All guns forward. Keep your nose on the enemy.' },
  cruiser: { name: 'Eclipse', cls: 'Cruiser', file: 'Blue_Eclipse_Cruiser', hull: 1250, shield: 560, speed: 78, turn: 0.46,
    weapons: [lance(42), lance(42), lance(42, 180), lance(42, 180), nova(240)], sig: 'aegis', blurb: 'The broadside ship. Turn side-on and all four lances bear.' },
  carrier: { name: 'Perihelion', cls: 'Carrier', file: 'Blue_Perihelion_Carrier', hull: 1350, shield: 520, speed: 70, turn: 0.40,
    weapons: [lance(40), lance(40), lance(40, 180), nova(220)], sig: 'wing', blurb: 'Launches a flight of interceptors to hunt for you.' },
  battleship: { name: 'Supernova', cls: 'Battleship', file: 'Blue_Supernova_Battleship', hull: 1700, shield: 640, speed: 60, turn: 0.33,
    weapons: [lance(50), lance(50), lance(50, 180), lance(50, 180), nova(300, 7)], sig: 'supernova', blurb: 'Slow to turn. Whatever is ahead of the main gun stops existing.' },
};

export const FOES = {
  splinter: { name: 'Splinter', cls: 'Tithe swarmer', hull: 120, shield: 30, speed: 150, turn: 1.5, style: 'swarm', pay: 8,
    weapons: [{ ...cannon(5, 0.7), range: 500 }] },
  thorn: { name: 'Thorn', cls: 'Tithe raider', hull: 430, shield: 170, speed: 98, turn: 0.8, style: 'broadside', pay: 25,
    weapons: [{ ...lance(17), range: 750 }, { ...cannon(8, 0.8), range: 650 }] },
  brand: { name: 'Brand', cls: 'Tithe torpedo hoop', hull: 520, shield: 210, speed: 62, turn: 0.5, style: 'sniper', pay: 35,
    weapons: [{ ...nova(150, 9), arc: 60 * D }, { ...lance(12, 0, 1.6) }] },
  scythe: { name: 'Scythe', cls: 'Tithe war-reaper', hull: 1350, shield: 430, speed: 66, turn: 0.38, style: 'broadside', pay: 70,
    weapons: [lance(26), lance(26), lance(26, 180), { ...nova(130, 11) }] },
  spire: { name: 'Siphon Spire', cls: 'Tithe star-tap', hull: 1500, shield: 380, speed: 0, turn: 0, style: 'static', pay: 60,
    weapons: [{ ...lance(24, 0, 1.5), arc: Math.PI }, { ...lance(24, 0, 1.9), arc: Math.PI }] },
  anchor: { name: 'Crown Anchor', cls: 'Shields the Throne', hull: 800, shield: 0, speed: 0, turn: 0, style: 'anchor', pay: 40,
    weapons: [{ ...lance(13, 0, 1.8), arc: Math.PI }] },
  throne: { name: 'The Pyre Throne', cls: 'Tithe flagship', hull: 8500, shield: 900, speed: 26, turn: 0.12, style: 'throne', pay: 400,
    weapons: [{ ...lance(30), arc: Math.PI }, { ...lance(30, 0, 1.6), arc: Math.PI }, { ...nova(150, 8), arc: Math.PI }] },
};
export const NEUTRAL = {
  hauler: { name: 'Hauler', cls: 'Civilian freighter', hull: 1500, shield: 260, speed: 46, turn: 0.3, style: 'haul', weapons: [] },
  relay: { name: 'Lantern Relay', cls: 'Beacon station', hull: 3600, shield: 420, speed: 0, turn: 0, style: 'static', weapons: [{ ...lance(16, 0, 1.6), arc: Math.PI }] },
  dart: { name: 'Interceptor', cls: 'Carrier wing', hull: 110, shield: 50, speed: 170, turn: 1.8, style: 'swarm', weapons: [{ ...cannon(9, 0.5), range: 550 }] },
};

export const ABILITIES = {
  overburn: { name: 'Overburn', cd: 24, icon: 'M4 12h9M4 7h6M4 17h6M13 5l8 7-8 7z', tip: 'Guns hit 80% harder for 8 seconds' },
  spread: { name: 'Nova spread', cd: 26, icon: 'M3 12h5M12 5l8-2M13 9l8-1M13 12h8M13 15l8 1M12 19l8 2', tip: 'Five torpedoes at once' },
  surge: { name: 'Shield surge', cd: 28, icon: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', tip: 'Restores all four shields' },
  crews: { name: 'Damage crews', cd: 34, icon: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', tip: 'Repairs the hull over 8 seconds' },
  kick: { name: 'Kick thrusters', cd: 18, icon: 'M3 6l7 6-7 6M11 6l7 6-7 6', tip: 'Fast, sharp turning for 6 seconds' },
  snare: { name: 'Gravity snare', cd: 32, icon: 'M12 12m-2 0a2 2 0 104 0 2 2 0 10-4 0M12 5a7 7 0 017 7M12 19a7 7 0 01-7-7M12 1a11 11 0 0111 11M12 23A11 11 0 011 12', tip: 'Drags enemies together and crushes them' },
};
export const SIGNATURES = {
  collapse: { name: 'Light collapse', cd: 55, tip: 'Drains everything near you, then detonates' },
  ghost: { name: 'Ghost wake', cd: 40, tip: 'Unseen for 8 seconds, triple damage on exit' },
  barrage: { name: 'Flare barrage', cd: 42, tip: 'Guns fire three times as fast for 6 seconds' },
  aegis: { name: 'Eclipse aegis', cd: 48, tip: 'You and your allies take 70% less damage for 8 seconds' },
  wing: { name: 'Launch wing', cd: 45, tip: 'Four interceptors join the fight' },
  supernova: { name: 'Main gun', cd: 50, tip: 'A colossal beam straight ahead for 3 seconds' },
};
export const SIG_ICON = 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3M12 9a3 3 0 100 6 3 3 0 000-6';

export const UPGRADES = {
  guns: { name: 'Lance focusing', per: 0.10, unit: 'damage' },
  shields: { name: 'Shield lattice', per: 0.12, unit: 'shields' },
  hull: { name: 'Hull bracing', per: 0.12, unit: 'hull' },
  engines: { name: 'Drive tuning', per: 0.07, unit: 'speed and turning' },
  crew: { name: 'Crew drills', per: 0.07, unit: 'faster abilities' },
};
export const upCost = lvl => 90 + lvl * 80;
export const DIFFS = { cadet: { name: 'Cadet', k: 0.6 }, captain: { name: 'Captain', k: 1 }, admiral: { name: 'Admiral', k: 1.5 } };

// Skies: a, b nebula colours; sun colour and direction; planet.
const SKY = {
  relay: { a: 0x0d2f6e, b: 0x7a2b5a, sun: 0xffe2b0, dir: [0.7, 0.35, -0.6], planet: { r: 520, pos: [-1500, -420, -1900], c1: 0x2f6f8f, c2: 0xd9c9a0, ring: false } },
  convoy: { a: 0x0b4a4f, b: 0xb0642a, sun: 0xfff2d8, dir: [-0.5, 0.4, -0.7], planet: { r: 760, pos: [1700, -300, -1900], c1: 0xb98a5a, c2: 0x6d3b2b, ring: true } },
  slag: { a: 0x3a1230, b: 0xa8471c, sun: 0xffb070, dir: [0.2, 0.25, 0.95], planet: { r: 420, pos: [-900, 500, 2200], c1: 0x40302c, c2: 0xc24a1c, ring: false } },
  line: { a: 0x162a7a, b: 0x2b7f96, sun: 0xe6f0ff, dir: [-0.8, 0.5, 0.2], planet: { r: 900, pos: [600, -1000, -2100], c1: 0x3b63a8, c2: 0xdfe8f2, ring: true } },
  throne: { a: 0x4a0f1a, b: 0xc2551a, sun: 0xffa050, dir: [0.9, 0.18, -0.1], planet: { r: 640, pos: [1900, 100, -1500], c1: 0x1a1210, c2: 0xff5a1e, ring: true } },
};
const OPS = 'Rhee, operations', ADM = 'Admiral Oduya', SPK = 'Tithe voice';

// Steps run in order. say: message. spawn: [type, count, distance, bearing in degrees]. until: 'clear' or seconds.
export const MISSIONS = [
  { id: 'relay', name: 'First light', brief: 'The Lantern Relay has gone quiet. Find out why, and keep it standing.', sky: SKY.relay, allies: ['scout'],
    protect: ['relay'], structures: [['relay', [700, -150, 0]]],
    steps: [
      { say: [OPS, 'Relay in sight, Captain. Steer with W A S D. Q and E set the throttle.'], touch: 'Relay in sight, Captain. Steer with the left stick. The slider sets the throttle.' }, { goal: 'Approach the relay' }, { reach: 420, of: 'relay' },
      { say: [OPS, 'Contacts! Small ones, burning hot. Lances fire by themselves once a target is in arc.'] }, { goal: 'Destroy the Splinters' }, { spawn: ['splinter', 4, 1300, 20] }, { until: 'clear' },
      { say: [ADM, 'Those are Tithe ships. They cage a piece of a dying star and call it worship.'] }, { wait: 4 },
      { say: [OPS, 'Two raiders inbound. Turn side-on so fore and aft lances both bear.'] }, { goal: 'Destroy the Thorns' }, { spawn: ['thorn', 2, 1400, -40] }, { until: 'clear' },
      { say: [OPS, 'More coming. When a shield facing drops, put a Nova into the gap.'], touch: 'More coming. When a shield facing drops, tap Nova.' }, { goal: 'Hold the relay' }, { spawn: ['thorn', 2, 1400, 100] }, { spawn: ['splinter', 4, 1500, 200] }, { until: 'clear' },
      { say: [ADM, 'The Lantern is lit again. Good work. Come home.'] }, { wait: 3 } ] },
  { id: 'convoy', name: 'Glass convoy', brief: 'Three haulers carry the last seed-glass out of the Reach. At least one must arrive.', sky: SKY.convoy, allies: ['frigate'],
    protect: ['hauler'], haulers: 3,
    steps: [
      { say: ['Hauler Marigold', 'We are slow and we are full of glass. Please stay close.'] }, { goal: 'Escort the haulers' }, { wait: 7 },
      { spawn: ['splinter', 6, 1300, 60] }, { say: [OPS, 'Swarm on the starboard bow!'] }, { until: 'clear' }, { wait: 3 },
      { spawn: ['thorn', 3, 1400, -70] }, { say: [OPS, 'Raiders to port. They are going for the haulers.'] }, { until: 'clear' }, { wait: 3 },
      { spawn: ['brand', 2, 1500, 15] }, { spawn: ['splinter', 4, 1300, 180] }, { say: [OPS, 'Torpedo hoops ahead. Close the distance before they range in.'] }, { until: 'clear' },
      { spawn: ['scythe', 1, 1500, -20] }, { spawn: ['thorn', 1, 1500, 30] }, { say: [SPK, 'What is carried is owed. What is owed is burned.'] }, { goal: 'Destroy the Scythe' }, { until: 'clear' },
      { say: ['Hauler Marigold', 'Clear sky ahead. We will name a ship after you.'] }, { wait: 3 } ] },
  { id: 'slag', name: 'The slag fields', brief: 'Siphon Spires are bleeding this star dry. Break all three.', sky: SKY.slag, allies: ['frigate', 'scout'], rocks: 130,
    structures: [['spire', [1100, 60, -500]], ['spire', [1500, -120, 900]], ['spire', [2500, 80, 100]]],
    steps: [
      { say: [OPS, 'Three spires in the debris. Rocks will scrape the hull, so mind your speed.'] }, { goal: 'Destroy the Siphon Spires' }, { spawn: ['splinter', 4, 900, 20] },
      { until: 'spires', left: 2 }, { spawn: ['thorn', 3, 1200, 90] }, { say: [SPK, 'You put out our lamps. We will light you instead.'] },
      { until: 'spires', left: 1 }, { spawn: ['brand', 2, 1300, -60] }, { spawn: ['splinter', 5, 1200, 60] }, { say: [OPS, 'One spire left, and they know it.'] },
      { until: 'spires', left: 0 }, { goal: 'Clear the field' }, { until: 'clear' }, { say: [ADM, 'The star is steady. Look at that. You did that.'] }, { wait: 3 } ] },
  { id: 'line', name: 'Line of battle', brief: 'The whole fleet against the Tithe vanguard. Hold the line.', sky: SKY.line, allies: ['cruiser', 'carrier', 'battleship', 'frigate'],
    steps: [
      { say: [ADM, 'All ships, form on the flag. Nobody passes this line.'] }, { goal: 'Break the vanguard' }, { wait: 3 },
      { spawn: ['thorn', 5, 1600, 0] }, { spawn: ['splinter', 8, 1500, 25] }, { until: 'clear' },
      { say: [OPS, 'Second wave. Heavies this time.'] }, { spawn: ['scythe', 2, 1700, -20] }, { spawn: ['brand', 3, 1800, 20] }, { until: 'clear' },
      { say: [SPK, 'The Throne turns its face to you.'] }, { spawn: ['scythe', 3, 1700, 10] }, { spawn: ['thorn', 3, 1600, 160] }, { spawn: ['splinter', 6, 1500, 200] }, { goal: 'Destroy the last wave' }, { until: 'clear' },
      { say: [ADM, 'They are running. Now we know where to follow.'] }, { wait: 3 } ] },
  { id: 'throne', name: 'The Pyre Throne', brief: 'Their flagship burns a stolen sun. Break its four anchors, then break it.', sky: SKY.throne, allies: ['cruiser', 'battleship', 'scout'], rocks: 40,
    steps: [
      { say: [OPS, 'That is not a ship. That is a cage around a star.'] }, { spawn: ['throne', 1, 1900, 0] }, { goal: 'Destroy the four Crown Anchors' }, { wait: 4 },
      { say: [ADM, 'The anchors feed its shield. Take them first. If you see a thin line of light, get off it.'] }, { spawn: ['thorn', 2, 1400, 40] }, { until: 'anchors' },
      { say: [SPK, 'You have opened the door. Come in. Be warm.'] }, { goal: 'Destroy the Pyre Throne' }, { spawn: ['splinter', 6, 1500, 180] }, { spawn: ['scythe', 1, 1700, 90] }, { until: 'clear' },
      { say: [ADM, 'It is only a star again. Let it shine. All ships, come home.'] }, { wait: 4 } ] },
  { id: 'watch', name: 'Last watch', brief: 'Endless waves, each worse than the last. How long can you hold?', sky: SKY.line, allies: [], endless: true, steps: [] },
];
