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
  station: { name: 'Meridian Station', cls: 'Fleet starbase', hull: 9000, shield: 900, speed: 0, turn: 0, style: 'static', dock: true, weapons: [{ ...lance(30, 0, 1.2), arc: Math.PI }, { ...lance(30, 0, 1.5), arc: Math.PI }] },
  yard: { name: 'Slipyard', cls: 'Shipyard', hull: 5000, shield: 500, speed: 0, turn: 0, style: 'static', dock: true, weapons: [] },
  refinery: { name: 'Refinery', cls: 'Star-gas refinery', hull: 3800, shield: 420, speed: 0, turn: 0, style: 'static', weapons: [{ ...lance(14, 0, 1.6), arc: Math.PI }] },
  ring: { name: 'Harbour Ring', cls: 'Orbital habitat', hull: 9000, shield: 800, speed: 0, turn: 0, style: 'static', dock: true, weapons: [{ ...lance(20, 0, 1.4), arc: Math.PI }] },
  gate: { name: 'Aperture', cls: 'Warp beacon', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
  array: { name: 'Listening Array', cls: 'Deep-sky telescope', hull: 3000, shield: 350, speed: 0, turn: 0, style: 'static', weapons: [{ ...lance(12, 0, 1.7), arc: Math.PI }] },
  wreck: { name: 'Dead reaper', cls: 'Derelict', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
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

// Skies: a, b nebula colours; sun colour and direction; bodies in the far distance.
const B = (kind, r, pos, c1, c2, o = {}) => ({ kind, r, pos, c1, c2, ...o });
export const SKY = {
  relay: { a: 0x0d2f6e, b: 0x7a2b5a, sun: 0xffe9cc, dir: [0.7, 0.35, 0.35], bodies: [B('terran', 640, [-1300, -520, -2100], 0, 0, { air: 0x5fa8ff }), B('moon', 120, [250, 320, -2300], 0x6d6a66, 0x9a958c), B('gas', 420, [3600, 500, 3000], 0xb98a5a, 0xe2c9a0, { air: 0x806040 })] },
  convoy: { a: 0x0b4a4f, b: 0x8a4a22, sun: 0xfff2d8, dir: [-0.6, 0.4, 0.5], bodies: [B('gas', 820, [1900, -300, -2300], 0xa8663a, 0xe6cda4, { ring: true, air: 0x8a6440 }), B('ice', 130, [300, 380, -2100], 0x9fc4d6, 0xe6f2f6, { air: 0x5080a0 }), B('moon', 80, [-900, 120, -2500], 0x7a5a48, 0xa89078)] },
  slag: { a: 0x3a1230, b: 0x8a3a1a, sun: 0xffb884, dir: [0.35, 0.3, 0.85], bodies: [B('lava', 560, [1900, -260, -2200], 0x2a2220, 0, { air: 0xb0401a }), B('moon', 150, [-1500, 520, -1800], 0x5a4a44, 0x7d6658)] },
  line: { a: 0x162a7a, b: 0x2b7f96, sun: 0xeef4ff, dir: [-0.7, 0.45, 0.5], bodies: [B('gas', 950, [900, -1100, -2500], 0x27509a, 0xb7d0e8, { ring: true, air: 0x4a80d0 }), B('terran', 210, [-1700, 500, -2200], 0, 0, { air: 0x6fb0ff }), B('moon', 90, [-1150, 330, -2300], 0x77756f, 0xa5a198)] },
  throne: { a: 0x4a0f1a, b: 0x9a4216, sun: 0xffb070, dir: [0.5, 0.25, 0.8], bodies: [B('lava', 700, [2100, 100, -1900], 0x1f1816, 0, { air: 0xd0501a, ring: true }), B('moon', 160, [2300, 420, 1500], 0x4a3a34, 0x6d5246)] },
  pale: { a: 0x1d4f6a, b: 0x5a6f9a, sun: 0xdfeeff, dir: [0.4, 0.5, 0.7], bodies: [B('ice', 780, [-1500, -500, -2100], 0xa9cfe0, 0xf0f7fa, { air: 0x80c8f0, ring: true }), B('ice', 150, [900, 260, -2400], 0x7fa6b8, 0xcfe0e6, { air: 0x6090b0 }), B('moon', 90, [1700, -200, -1900], 0x8a8f94, 0xb8bcc0)] },
  saffron: { a: 0x6a4a10, b: 0x7a2438, sun: 0xffe0a8, dir: [0.75, 0.3, 0.4], bodies: [B('desert', 640, [1500, -420, -2200], 0x9a5a2c, 0xe0b070, { air: 0xe0a060 }), B('desert', 230, [-900, 420, -2500], 0x7a3a24, 0xc08050, { air: 0xc07848 }), B('moon', 70, [250, 40, -2100], 0x8a7460, 0xb09a80)] },
  dark: { a: 0x141030, b: 0x26203c, sun: 0xb8c4ff, dir: [-0.4, 0.3, 0.7], bodies: [B('moon', 700, [-1700, -380, -2000], 0x3c4048, 0x666a72), B('gas', 330, [1900, 420, -2600], 0x2a2050, 0x5a4a8a, { air: 0x4030a0 })] },
};
for (const id in SKY) SKY[id].id = id;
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
  { id: 'voyage', name: 'Open voyage', brief: 'Eight star systems, one ship. Open the star chart and warp where you like.', sky: SKY.relay, allies: [], open: true, steps: [] },
  { id: 'watch', name: 'Last watch', brief: 'Endless waves, each worse than the last. How long can you hold?', sky: SKY.line, allies: [], endless: true, steps: [] },
];

// The open voyage. xy: place on the star chart. danger: size of later raids. Extra steps: scan {type, seconds}.
const G = ['gate', [-700, -40, 520]];
export const SYSTEMS = [
  { id: 'meridian', name: 'Meridian', xy: [18, 58], danger: 0, sky: SKY.relay, info: 'Home port. A starbase, the Slipyard and a blue world.', structures: [['station', [760, -60, -420]], ['yard', [980, 40, 620]], G], traffic: 2,
    steps: [{ say: [OPS, 'Meridian control has us. Fly close to any dock and the crews will patch the hull.'] }, { scan: 'station', time: 3, goal: 'Report to Meridian Station' }, { say: [ADM, 'You have the freedom of the Reach, Captain. Open the star chart and warp when ready.'] }] },
  { id: 'marigold', name: 'Marigold', xy: [35, 30], danger: 2, sky: SKY.convoy, info: 'The Harbour Ring farms under a ringed giant. Raiders come for the grain.', structures: [['ring', [980, -90, -240]], G], traffic: 3,
    steps: [{ say: ['Harbour Ring', 'Welcome to Marigold. You are just in time, sadly.'] }, { goal: 'Defend the Harbour Ring' }, { wait: 4 }, { spawn: ['splinter', 5, 1400, 30] }, { spawn: ['thorn', 2, 1500, -30] }, { until: 'clear' }, { say: ['Harbour Ring', 'Forty thousand people say thank you.'] }] },
  { id: 'pale', name: 'Palewater', xy: [40, 74], danger: 1, sky: SKY.pale, info: 'Ice worlds, and a telescope that has heard something.', structures: [['array', [800, 60, 260]], G], rocks: 30,
    steps: [{ say: ['Listening Array', 'We picked up a voice under the noise. Come close and take the recording.'] }, { scan: 'array', time: 6, goal: 'Take the recording' }, { say: [SPK, 'All light is a debt.'] }, { goal: 'Survive the ambush' }, { spawn: ['thorn', 3, 1300, 180] }, { until: 'clear' }, { say: [OPS, 'So they do sing. The recording is safe with us.'] }] },
  { id: 'cinder', name: 'Cinder Gap', xy: [55, 48], danger: 3, sky: SKY.slag, info: 'A refinery over a molten world. It is under siege.', structures: [['refinery', [900, -40, 0]], G], rocks: 60,
    steps: [{ say: ['Refinery', 'Any ship! They are cutting into the tanks!'] }, { goal: 'Break the siege' }, { spawn: ['brand', 2, 1500, 25] }, { spawn: ['splinter', 6, 1200, 0] }, { until: 'clear' }, { spawn: ['scythe', 1, 1600, -40] }, { say: [OPS, 'Scythe inbound!'] }, { until: 'clear' }, { say: ['Refinery', 'Fires are out. Drinks are on us.'] }] },
  { id: 'saffron', name: 'Saffron Drift', xy: [66, 78], danger: 2, sky: SKY.saffron, info: 'Twin desert worlds and the busiest freight lane in the Reach.', structures: [['refinery', [1100, 80, 520]], ['relay', [620, -120, -560]], G], traffic: 4,
    steps: [{ say: ['Freight control', 'Lane is full today. Mind the haulers.'] }, { scan: 'relay', time: 4, goal: 'Tune the relay' }, { goal: 'Protect the freight lane' }, { spawn: ['thorn', 3, 1400, 60] }, { spawn: ['splinter', 4, 1400, -60] }, { until: 'clear' }, { say: ['Freight control', 'Lane is moving again. Nicely done.'] }] },
  { id: 'hollow', name: 'Hollow Crown', xy: [74, 27], danger: 3, sky: SKY.line, info: 'An old battlefield. Some of the wrecks are not empty.', structures: [['wreck', [700, 30, -200]], ['wreck', [1300, -120, 500]], G], rocks: 110,
    steps: [{ say: [OPS, 'Dead reapers. Cold for years. Let us read their cores.'] }, { scan: 'wreck', time: 6, goal: 'Scan the wreck' }, { say: [OPS, 'Power spike! They were waiting inside the debris!'] }, { goal: 'Destroy the ambushers' }, { spawn: ['scythe', 2, 1300, 40] }, { spawn: ['splinter', 6, 1100, -40] }, { until: 'clear' }, { say: [ADM, 'That core has a map to their home. Good hunting.'] }] },
  { id: 'dark', name: 'The Long Dark', xy: [86, 60], danger: 4, sky: SKY.dark, info: 'A sunless moon and two Siphon Spires, still feeding.', structures: [['spire', [1100, 40, -420]], ['spire', [1600, -60, 520]], ['gate', [-700, -40, 420]]], rocks: 50,
    steps: [{ say: [OPS, 'No sun, no traffic, and two spires. I do not like it here.'] }, { goal: 'Destroy both Siphon Spires' }, { spawn: ['brand', 2, 1500, 0] }, { until: 'spires', left: 1 }, { spawn: ['scythe', 1, 1500, 150] }, { until: 'spires', left: 0 }, { until: 'clear' }, { say: [OPS, 'Quiet. The good kind, this time.'] }] },
  { id: 'hearth', name: 'The Hearth', xy: [93, 34], danger: 6, sky: SKY.throne, info: 'Where the Tithe keep their stolen stars. Bring everything.', structures: [['spire', [1500, 0, 700]]], rocks: 40,
    steps: [{ say: [SPK, 'You came all this way to be cold.'] }, { spawn: ['throne', 1, 1900, 0] }, { spawn: ['scythe', 2, 1600, -40] }, { goal: 'Destroy the Tithe hearth fleet' }, { until: 'clear' }, { until: 'spires', left: 0 }, { say: [ADM, 'Every lamp in the Reach is burning tonight, Captain. That is your doing.'] }] },
];
