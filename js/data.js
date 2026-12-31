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
  // Built in js/ships.js. price in salvage; rank needed to buy.
  zenith: { name: 'Zenith', cls: 'Strike corvette', hull: 780, shield: 390, speed: 116, turn: 0.92, price: 0, rank: 0,
    weapons: [cannon(25), cannon(25), cannon(25), nova(220, 5)], sig: 'lock', blurb: 'A tuning fork around one long gun. Marks a target and everyone hits it harder.' },
  equinox: { name: 'Equinox', cls: 'Science vessel', hull: 980, shield: 620, speed: 86, turn: 0.58, price: 350, rank: 1,
    weapons: [lance(38), lance(38), lance(38, 180), nova(230)], sig: 'tide', blurb: 'Two hulls and one great hoop. Pushes a whole fleet away with a wave of gravity.' },
  solstice: { name: 'Solstice', cls: 'Heavy escort', hull: 1150, shield: 500, speed: 98, turn: 0.7, price: 600, rank: 2,
    weapons: [cannon(31), cannon(31), cannon(31), cannon(31), lance(36, 180), nova(260, 5.5)], sig: 'storm', blurb: 'Three raked engines and a hammer for a face.' },
  analemma: { name: 'Analemma', cls: 'Long-range explorer', hull: 1300, shield: 600, speed: 92, turn: 0.54, price: 800, rank: 3,
    weapons: [lance(43), lance(43), lance(43, 180), nova(240)], sig: 'mend', blurb: 'Bent into the path the sun draws in a year. Heals every friendly ship near it.' },
  umbra: { name: 'Umbra', cls: 'Shadow raider', hull: 860, shield: 420, speed: 112, turn: 0.86, price: 1000, rank: 4,
    weapons: [cannon(29), cannon(29), cannon(29), nova(320, 6)], sig: 'blink', blurb: 'Steps out of space and back in behind them, with triple damage.' },
  daybreak: { name: 'Daybreak', cls: 'Dreadnought', hull: 2200, shield: 780, speed: 56, turn: 0.3, price: 1800, rank: 5,
    weapons: [lance(56), lance(56), lance(56), lance(56, 180), lance(56, 180), nova(340, 7)], sig: 'muster', blurb: 'A cathedral under sail. Calls two warships to its side.' },
  // The Long Survey: ships built to go further than anyone has.
  almanac: { name: 'Almanac', cls: 'Survey flagship', hull: 1850, shield: 720, speed: 74, turn: 0.4, price: 1500, rank: 4,
    weapons: [lance(47), lance(47), lance(47, 180), lance(47, 180), nova(280)], sig: 'rewind', blurb: 'A tall ship for the long dark, with three glass masts. It remembers, and it can go back.' },
  vesperine: { name: 'Vesperine', cls: 'Fast courier', hull: 700, shield: 380, speed: 134, turn: 1.05, price: 300, rank: 1,
    weapons: [cannon(23), cannon(23), cannon(23), nova(200, 4.5)], sig: 'sling', blurb: 'A swallow with teeth. Nothing in the Reach is quicker.' },
  cartographer: { name: 'Cartographer', cls: 'Deep surveyor', hull: 1150, shield: 640, speed: 82, turn: 0.52, price: 700, rank: 2,
    weapons: [lance(41), lance(41), lance(41, 180), nova(240)], sig: 'starfall', blurb: 'An observatory with engines. It knows where the stars are and can drop a few.' },
  nightingale: { name: 'Nightingale', cls: 'Hospital ship', hull: 1400, shield: 700, speed: 78, turn: 0.46, price: 650, rank: 2,
    weapons: [lance(36), lance(36), lance(36, 180), nova(210)], sig: 'second', blurb: 'Five petals round a lit heart. Everyone near it gets a second wind.' },
  halcyon: { name: 'Halcyon', cls: 'Long-gun frigate', hull: 980, shield: 460, speed: 102, turn: 0.74, price: 900, rank: 3,
    weapons: [cannon(34), cannon(34), cannon(30), lance(36, 180), nova(270, 5.5)], sig: 'paper', blurb: 'Patient as a fisher bird. Sends out paper ships and waits for a bite.' },
  bastion: { name: 'Bastion', cls: 'Siege carrier', hull: 2400, shield: 820, speed: 52, turn: 0.28, price: 2200, rank: 5,
    weapons: [lance(52), lance(52), lance(52), lance(48, 180), cannon(40), nova(320, 7)], sig: 'bulwark', blurb: 'Three hulls behind one wall. Stand behind it and very little can happen to you.' },
  // The Almanac class: six ships named for tricks of the light.
  parhelion: { name: 'Parhelion', cls: 'Mirror frigate', hull: 860, shield: 520, speed: 106, turn: 0.8, price: 450, rank: 1,
    weapons: [cannon(28), cannon(28), lance(34), lance(34, 180), nova(235, 5.5)], sig: 'sundogs', blurb: 'A great dish of mirrors behind one bright lens. It never fights alone.' },
  gnomon: { name: 'Gnomon', cls: 'Lance destroyer', hull: 1180, shield: 480, speed: 90, turn: 0.6, price: 750, rank: 2,
    weapons: [lance(46), lance(46), lance(46), nova(255)], sig: 'noon', blurb: 'A sundial with a keel. When it calls noon, everyone stops to look.' },
  borealis: { name: 'Borealis', cls: 'Storm corvette', hull: 820, shield: 470, speed: 118, turn: 0.94, price: 950, rank: 3,
    weapons: [cannon(30), cannon(30), cannon(30), lance(30, 180), nova(240, 5)], sig: 'curtain', blurb: 'A harp strung with light. Fly it through the middle of a fight and play.' },
  penumbra: { name: 'Penumbra', cls: 'Eclipse cruiser', hull: 1320, shield: 600, speed: 84, turn: 0.52, price: 1100, rank: 3,
    weapons: [lance(46), lance(46), lance(46, 180), lance(40, 180), nova(265)], sig: 'totality', blurb: 'A crescent with its own small moon. It can put the lights out.' },
  syzygy: { name: 'Syzygy', cls: 'Line cruiser', hull: 1500, shield: 620, speed: 80, turn: 0.46, price: 1400, rank: 4,
    weapons: [lance(42), lance(42), lance(42, 180), cannon(34), cannon(34), nova(290)], sig: 'align', blurb: 'Three moons on one set of rails. When they line up, so does everything in front of them.' },
  cetus: { name: 'Cetus', cls: 'Leviathan carrier', hull: 2650, shield: 740, speed: 58, turn: 0.31, price: 2600, rank: 5,
    weapons: [lance(54), lance(54), lance(54), lance(54, 180), lance(50, 180), nova(350, 7)], sig: 'swallow', blurb: 'A whale among ships. Sings when it is happy. Eats when it is not.' },
  // The Menagerie, in js/beasts.js: living ships named for constellations. They move.
  volans: { name: 'Volans', cls: 'Skimmer', hull: 660, shield: 360, speed: 138, turn: 1.12, price: 400, rank: 1,
    weapons: [cannon(23), cannon(23), cannon(23), nova(205, 4.5)], sig: 'skim', blurb: 'A flying fish. Never where you just shot.' },
  libra: { name: 'Libra', cls: 'Arbiter', hull: 1180, shield: 540, speed: 88, turn: 0.56, price: 800, rank: 2,
    weapons: [lance(43), lance(43), lance(43, 180), nova(250)], sig: 'verdict', blurb: 'It weighs both sides, then trades their places.' },
  serpens: { name: 'Serpens', cls: 'Coiling raider', hull: 1020, shield: 460, speed: 110, turn: 0.86, price: 1000, rank: 2,
    weapons: [cannon(29), cannon(29), cannon(29), lance(30, 180), nova(235, 5)], sig: 'coil', blurb: 'Nine links and a hood. Once it is around you, that is that.' },
  scorpius: { name: 'Scorpius', cls: 'Ambush cruiser', hull: 1380, shield: 560, speed: 86, turn: 0.58, price: 1300, rank: 3,
    weapons: [cannon(33), cannon(33), lance(44), lance(44), nova(280)], sig: 'sting', blurb: 'Two claws to hold your attention. The tail does the rest.' },
  pavo: { name: 'Pavo', cls: 'Court cruiser', hull: 1240, shield: 680, speed: 90, turn: 0.6, price: 1350, rank: 3,
    weapons: [lance(42), lance(42), lance(42), lance(38, 180), nova(255)], sig: 'display', blurb: 'Eleven eyes and every one of them is looking at you.' },
  phoenix: { name: 'Phoenix', cls: 'Firebird', hull: 1160, shield: 520, speed: 112, turn: 0.8, price: 1700, rank: 4,
    weapons: [cannon(35), cannon(35), cannon(35), cannon(35), nova(300, 5.5)], sig: 'rebirth', blurb: 'Kill it if you like. It has a plan for that.' },
  hydra: { name: 'Hydra', cls: 'Many-headed dreadnought', hull: 2350, shield: 700, speed: 60, turn: 0.34, price: 2400, rank: 5,
    weapons: [lance(50), lance(50), lance(50), cannon(38), cannon(38), nova(330, 7)], sig: 'manyheads', blurb: 'Five opinions about everything, all of them loud.' },
  draco: { name: 'Draco', cls: 'Dragon', hull: 2900, shield: 860, speed: 74, turn: 0.42, price: 4200, rank: 6,
    weapons: [lance(58), lance(58), lance(58), lance(54, 180), cannon(44), cannon(44), nova(380, 6.5)], sig: 'breath', blurb: 'The Tithe tell their children stories about it. The stories are not exaggerated.' },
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
  maul: { name: 'Maul', cls: 'Tithe rammer', hull: 760, shield: 120, speed: 118, turn: 0.55, style: 'ram', pay: 40, weapons: [{ ...cannon(9, 0.9), range: 600 }] },
  cantor: { name: 'Cantor', cls: 'Tithe shield-singer', hull: 560, shield: 340, speed: 64, turn: 0.5, style: 'sniper', sing: true, pay: 45, weapons: [{ ...lance(13, 0, 1.6) }] },
  censer: { name: 'Censer', cls: 'Tithe hive-bell', hull: 1500, shield: 360, speed: 48, turn: 0.32, style: 'sniper', brood: true, pay: 85, weapons: [{ ...lance(20), arc: Math.PI }] },
  magpie: { name: 'Magpie', cls: 'Scavenger skiff', hull: 170, shield: 60, speed: 128, turn: 1.2, style: 'swarm', pay: 14, scav: true, weapons: [{ ...cannon(6, 0.6), range: 520 }] },
  rook: { name: 'Rook', cls: 'Scavenger gunship', hull: 760, shield: 200, speed: 74, turn: 0.5, style: 'broadside', pay: 38, scav: true, weapons: [{ ...lance(20), range: 800 }, { ...cannon(10, 0.8), range: 650 }, { ...nova(110, 11) }] },
  flail: { name: 'Flail', cls: 'Tithe star-breaker', hull: 980, shield: 260, speed: 84, turn: 0.5, style: 'grind', grind: 21, pay: 55, weapons: [{ ...cannon(8, 0.9), range: 700 }] },
  veil: { name: 'Veil', cls: 'Tithe stalker', hull: 420, shield: 240, speed: 112, turn: 0.95, style: 'stalker', pay: 48, weapons: [{ ...cannon(9, 0.5), range: 620 }, { ...cannon(9, 0.5), range: 620 }, { ...lance(15), range: 700 }] },
  jackdaw: { name: 'Jackdaw', cls: 'Scavenger missile boat', hull: 420, shield: 130, speed: 82, turn: 0.6, style: 'sniper', pay: 32, scav: true, weapons: [{ ...nova(58, 5.5), arc: 70 * D }, { ...nova(58, 7), arc: 70 * D }, { ...cannon(6, 0.8), range: 600 }] },
  moth: { name: 'Moth', cls: 'Tithe light-eater', hull: 100, shield: 20, speed: 142, turn: 1.7, style: 'swarm', drain: 5, pay: 9, weapons: [{ ...cannon(4, 0.55), range: 460 }] },
  basilica: { name: 'Basilica', cls: 'Tithe dreadnought', hull: 3900, shield: 620, speed: 32, turn: 0.17, style: 'broadside', brood: 'moth', pay: 210, weapons: [{ ...lance(26), arc: 150 * D }, { ...lance(26, 180), arc: 150 * D }, { ...lance(24, 0, 1.6), arc: Math.PI }, { ...nova(120, 9), arc: Math.PI }] },
  vulture: { name: 'Vulture', cls: 'Scavenger carrier', hull: 1450, shield: 260, speed: 56, turn: 0.34, style: 'sniper', brood: 'magpie', thief: true, pay: 80, scav: true, weapons: [{ ...lance(18), arc: 150 * D }, { ...cannon(9, 0.7), range: 700 }, { ...nova(100, 12) }] },
  spire: { name: 'Siphon Spire', cls: 'Tithe star-tap', hull: 1500, shield: 380, speed: 0, turn: 0, style: 'static', pay: 60,
    weapons: [{ ...lance(24, 0, 1.5), arc: Math.PI }, { ...lance(24, 0, 1.9), arc: Math.PI }] },
  anchor: { name: 'Crown Anchor', cls: 'Shields the Throne', hull: 800, shield: 0, speed: 0, turn: 0, style: 'anchor', pay: 40,
    weapons: [{ ...lance(13, 0, 1.8), arc: Math.PI }] },
  throne: { name: 'The Pyre Throne', cls: 'Tithe flagship', hull: 8500, shield: 900, speed: 26, turn: 0.12, style: 'throne', pay: 400,
    weapons: [{ ...lance(30), arc: Math.PI }, { ...lance(30, 0, 1.6), arc: Math.PI }, { ...nova(150, 8), arc: Math.PI }] },
};
export const NEUTRAL = {
  lantern: { name: 'Great Lantern', cls: 'Deep-space lighthouse', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
  dome: { name: 'Orchard Domes', cls: 'Farm station', hull: 5200, shield: 600, speed: 0, turn: 0, style: 'static', dock: true, weapons: [{ ...lance(16, 0, 1.5), arc: Math.PI }] },
  armillary: { name: 'Great Armillary', cls: 'Star observatory', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
  foundry: { name: 'Foundry', cls: 'Asteroid shipworks', hull: 7000, shield: 500, speed: 0, turn: 0, style: 'static', dock: true, weapons: [{ ...lance(22, 0, 1.5), arc: Math.PI }] },
  loom: { name: 'Sun Loom', cls: 'Light-weaving works', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
  fort: { name: 'Star Fort', cls: 'Frontier fortress', hull: 12000, shield: 1100, speed: 0, turn: 0, style: 'static', dock: true, weapons: [{ ...lance(38, 0, 1.1), arc: Math.PI }, { ...lance(38, 0, 1.4), arc: Math.PI }, { ...nova(160, 8), arc: Math.PI }] },
  race: { name: 'Race course', cls: 'Ring race', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
  hoop: { name: 'Racing hoop', cls: 'Race marker', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
  post: { name: 'Trade post', cls: 'Trade post', hull: 4500, shield: 500, speed: 0, turn: 0, style: 'static', dock: true, weapons: [{ ...lance(18, 0, 1.4), arc: Math.PI }] },
  anomaly: { name: 'Anomaly', cls: 'Unexplained', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
  cache: { name: 'Drifting cache', cls: 'Lost cargo', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
  star: { name: 'Star', cls: 'Star system', hull: 9999, shield: 0, speed: 0, turn: 0, style: 'static', inert: true, weapons: [] },
  courier: { name: 'Courier', cls: 'Civilian courier', hull: 300, shield: 120, speed: 90, turn: 0.7, style: 'haul', weapons: [] },
  liner: { name: 'Liner', cls: 'Passenger liner', hull: 1800, shield: 300, speed: 40, turn: 0.2, style: 'haul', weapons: [] },
  miner: { name: 'Miner', cls: 'Mining tug', hull: 700, shield: 150, speed: 34, turn: 0.3, style: 'haul', weapons: [] },
  tanker: { name: 'Tanker', cls: 'Star-gas tanker', hull: 1700, shield: 200, speed: 36, turn: 0.2, style: 'haul', weapons: [] },
  yacht: { name: 'Sun yacht', cls: 'Racing yacht', hull: 320, shield: 140, speed: 96, turn: 0.6, style: 'haul', weapons: [] },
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
  skim: { name: 'Skip', cd: 24, tip: 'Three quick skips ahead, each leaving a blast where you were' },
  verdict: { name: 'Verdict', cd: 48, tip: 'Your damage and your target\u2019s change places' },
  coil: { name: 'Constrict', cd: 36, tip: 'Winds round your target and crushes it for 6 seconds. It cannot move or fire' },
  sting: { name: 'Sting', cd: 34, tip: 'One terrible blow from above. The target\u2019s guns go dead for 8 seconds' },
  display: { name: 'Display', cd: 44, tip: 'The tail opens and every eye burns a different enemy for 5 seconds' },
  rebirth: { name: 'Rebirth', cd: 75, tip: 'For 25 seconds, dying only makes you explode and come back' },
  manyheads: { name: 'All together', cd: 42, tip: 'Every head fires a torpedo at once, and lost hull grows back' },
  breath: { name: 'Dragonfire', cd: 46, tip: 'Four seconds of fire over everything in front of you' },
  noon: { name: 'High noon', cd: 50, tip: 'Every enemy near you stops dead for 5 seconds while your guns speed up' },
  sundogs: { name: 'Sun dogs', cd: 42, tip: 'Two false suns circle you for 14 seconds and shoot what they see' },
  totality: { name: 'Totality', cd: 48, tip: 'The light goes out. Enemies lose you for 8 seconds and take 40% more damage' },
  align: { name: 'Alignment', cd: 44, tip: 'One beam through your target and everything behind it' },
  curtain: { name: 'Light curtain', cd: 46, tip: 'A ring of aurora burns and slows enemies and mends friends for 10 seconds' },
  swallow: { name: 'Swallow', cd: 38, tip: 'Swallows a small or broken ship whole, or bites a big one. Repairs your hull' },
  rewind: { name: 'Turn back', cd: 50, tip: 'Your hull and shields go back to how they were eight seconds ago' },
  sling: { name: 'Slingshot', cd: 26, tip: 'Dash far ahead, striking everything you pass' },
  starfall: { name: 'Starfall', cd: 44, tip: 'Fourteen falling stars burst around your target' },
  second: { name: 'Second wind', cd: 52, tip: 'Heals you and your friends over time and recharges your other abilities' },
  paper: { name: 'Paper fleet', cd: 40, tip: 'Three decoys draw every enemy away for 14 seconds' },
  bulwark: { name: 'Bulwark', cd: 46, tip: 'You and nearby friends take 80% less damage for 7 seconds' },
  lock: { name: 'Kill lock', cd: 34, tip: 'Your target takes 60% more damage for 10 seconds' },
  tide: { name: 'Gravity tide', cd: 40, tip: 'Hurls every nearby enemy away' },
  storm: { name: 'Sunstorm', cd: 44, tip: 'Eighteen seeking bolts, shared between every enemy in range' },
  mend: { name: 'Second sunrise', cd: 48, tip: 'Restores hull and shields for you and nearby friends' },
  blink: { name: 'Shadow step', cd: 32, tip: 'Appear behind your target with triple damage' },
  muster: { name: 'Muster', cd: 75, tip: 'Two warships join you for 50 seconds' },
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
Object.assign(SKY, {
  vesper: { a: 0x3a1f6a, b: 0xb0507a, sun: 0xffd0c0, dir: [-0.6, 0.35, 0.6], bodies: [B('terran', 520, [1500, -380, -2100], 0, 0, { air: 0x9f8fff }), B('gas', 360, [-1900, 500, -2300], 0x7a4a7a, 0xe0b0c0, { ring: true, air: 0x9060a0 }), B('moon', 90, [700, 260, -2200], 0x8a7f88, 0xb5a9b0)] },
  kettle: { a: 0x0f3a34, b: 0x7a7a2a, sun: 0xfff0b8, dir: [0.65, 0.4, 0.5], bodies: [B('gas', 900, [-1500, -700, -2300], 0x4f7a5a, 0xd8d6a0, { air: 0x7a9a60 }), B('lava', 150, [600, 280, -2300], 0x33251f, 0, { air: 0xa04018 }), B('ice', 110, [1500, -120, -2100], 0xa8c4c0, 0xe6f0ea, { air: 0x609080 })] },
  tamarisk: { a: 0x1f3f7a, b: 0xc07a3a, sun: 0xfff0dc, dir: [0.5, 0.55, 0.45], bodies: [B('desert', 700, [-1700, -500, -2200], 0x8a4a34, 0xd8a070, { air: 0xd89070, ring: true }), B('terran', 180, [1300, 380, -2400], 0, 0, { air: 0x70b0e0 })] },
  orison: { a: 0x101018, b: 0x6a1a10, sun: 0xff7a40, dir: [0.3, 0.2, 0.9], bodies: [B('moon', 620, [1600, -300, -2100], 0x2c2826, 0x54433c), B('lava', 240, [-1500, 420, -2300], 0x1c1614, 0, { air: 0xc03a10 })] },
  reach: { a: 0x12265e, b: 0x5a2a6e, sun: 0xdfe8ff, dir: [0.2, 0.8, 0.5], bodies: [] },
});
// More worlds under the old skies, and four new ones. New bodies go at the end: saved discoveries count by position.
const add = (id, ...b) => SKY[id].bodies.push(...b);
add('relay', B('ocean', 170, [1500, -260, -2300], 0, 0, { air: 0x60c0ff })); add('convoy', B('jungle', 190, [-2100, -260, -1500], 0x2f8a4a, 0xc9a86a, { air: 0x70d0a0, glow: 0x50ffb0 }));
add('slag', B('storm', 340, [-2400, -300, 1500], 0x3a2030, 0xa05a4a, { air: 0xa04a40, glow: 0xff9a70 })); add('line', B('crystal', 130, [2500, 420, -1200], 0x5a3aa0, 0xc8b0ff, { air: 0x7a5ad0, glow: 0xb080ff }));
add('throne', B('split', 300, [-1900, 380, -1900], 0x8fb0c0, 0xe0ecf4, { air: 0xb06040 })); add('pale', B('ocean', 220, [2500, 240, 900], 0, 0, { air: 0x70d0ff }));
add('saffron', B('toxic', 300, [2700, 420, 700], 0xa05a18, 0xf0d070, { air: 0xe0b050 })); add('dark', B('crystal', 150, [400, 120, -2500], 0x203a70, 0x90c0ff, { air: 0x4070d0, glow: 0x60b0ff }));
add('vesper', B('ocean', 170, [-500, -240, -2300], 0, 0, { air: 0xa0a0ff })); add('kettle', B('toxic', 210, [-400, 520, -2400], 0x5a7a20, 0xd8e890, { air: 0x90b040 }));
add('tamarisk', B('jungle', 170, [2300, -260, -900], 0x8a3a6a, 0xe0b080, { air: 0xd080c0, glow: 0xff70d0 })); add('orison', B('storm', 420, [2600, 500, 1100], 0x24141c, 0x7a3030, { air: 0x903020, glow: 0xff6040 }));
Object.assign(SKY, {
  opaline: { a: 0x0a5a52, b: 0x8a2f7a, sun: 0xfff0d0, dir: [0.6, 0.45, 0.45], bodies: [B('jungle', 720, [-1500, -480, -2100], 0x2a8a72, 0xe8a07a, { air: 0x60e0c0, glow: 0x40ffd0 }), B('ocean', 260, [1100, 300, -2400], 0, 0, { air: 0x60c8ff }), B('crystal', 120, [300, -200, -2200], 0x8a3a90, 0xffb0e8, { air: 0xc060d0, glow: 0xff80f0 }), B('gas', 420, [2800, -500, 1200], 0x3a8a80, 0xd8f0d0, { ring: true, air: 0x60b0a0 })] },
  carillon: { a: 0x24408a, b: 0xa8702a, sun: 0xffe2b0, dir: [-0.65, 0.35, 0.55], bodies: [B('city', 760, [1500, -520, -2100], 0, 0, { air: 0x80b0ff }), B('moon', 140, [-300, 360, -2400], 0x7a7670, 0xb0aaa0), B('city', 130, [-1300, -120, -2300], 0, 0, { air: 0x7090c0 }), B('gas', 520, [-2700, 300, 1100], 0x8a5a3a, 0xf0d8a8, { air: 0xc09060 })] },
  squall: { a: 0x141f5a, b: 0x2a6a7a, sun: 0xd8e4ff, dir: [0.35, 0.4, 0.8], bodies: [B('storm', 980, [1300, -900, -2400], 0x1c2a5a, 0x7088c8, { ring: true, air: 0x5070d0, glow: 0x90b0ff }), B('split', 230, [-1300, 420, -2300], 0x8fb8cc, 0xe8f4fa, { air: 0x80a0c0 }), B('toxic', 180, [-2300, -180, -1300], 0x3a6a5a, 0xb0e0b0, { air: 0x70c090 }), B('ice', 100, [2600, 420, 700], 0x90b8d0, 0xeaf6fc, { air: 0x70a8d0 })] },
  sunder: { a: 0x3a0f2a, b: 0xa03a10, sun: 0xffc890, dir: [0.55, 0.3, 0.75], bodies: [B('lava', 680, [1100, -260, -2200], 0x3a2c26, 0, { air: 0xd05020, broken: true }), B('moon', 150, [-900, 380, -2300], 0x5a4a44, 0x8a7468), B('split', 260, [-2200, -160, -1300], 0xa0a8b0, 0xe8e4e0, { air: 0xc07050 }), B('crystal', 110, [2600, 300, -300], 0x8a2a20, 0xffb080, { air: 0xd06030, glow: 0xff8040 })] },
});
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
  { id: 'voyage', name: 'Explore the Reach', brief: 'Fly anywhere. Dock, take contracts, survey worlds, pick your fights.', sky: SKY.relay, allies: [], open: true, steps: [] },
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
  { id: 'vesper', name: 'Vesper', xy: [14, 26], danger: 1, sky: SKY.vesper, info: 'Resort worlds and slow liners under a violet sky.', structures: [['ring', [1200, -60, 500]], G], traffic: 2, steps: [{ say: ['Vesper approach', 'Welcome to Vesper. Please admire the view at a safe speed.'] }] },
  { id: 'kettle', name: 'Kettle', xy: [55, 14], danger: 2, sky: SKY.kettle, info: 'Gas miners, bad coffee and worse scavengers.', structures: [['refinery', [1000, 40, -500]], G], traffic: 1, rocks: 90, steps: [{ say: ['Kettle miners', 'Scavengers again. They took the good drill this time.'] }] },
  { id: 'tamarisk', name: 'Tamarisk', xy: [30, 90], danger: 2, sky: SKY.tamarisk, info: 'The last trade post before the empty south.', structures: [['post', [900, -30, 300]], G], traffic: 2, steps: [{ say: ['Tamarisk post', 'Dock if you have something to sell. Dock if you do not. We are bored.'] }] },
  { id: 'orison', name: 'Orison', xy: [88, 88], danger: 5, sky: SKY.orison, info: 'A dying star the Tithe pray to. They do not like visitors.', structures: [['spire', [1500, 60, 300]], ['spire', [-1300, -40, 1400]]], rocks: 60, steps: [{ say: [SPK, 'Kneel, or be fuel.'] }] },
  { id: 'opaline', name: 'Opaline', xy: [7, 80], danger: 1, sky: SKY.opaline, info: 'A living world that glows after dark. Botanists never want to leave.', structures: [['dome', [950, -40, -420]], G], traffic: 2,
    steps: [{ say: ['Opaline gardens', 'Mind the spores, Captain. They like engines.'] }, { goal: 'Chase off the poachers' }, { wait: 3 }, { spawn: ['magpie', 4, 1400, 40] }, { spawn: ['jackdaw', 1, 1500, -30] }, { until: 'clear' }, { say: ['Opaline gardens', 'The whole forest just lit up. We think that means thank you.'] }] },
  { id: 'carillon', name: 'Carillon', xy: [76, 8], danger: 2, sky: SKY.carillon, info: 'The city world. Ninety billion people and one very good orchestra.', structures: [['station', [900, -40, -360]], ['ring', [1500, 120, 900]], G], traffic: 5,
    steps: [{ say: ['Carillon traffic', 'You are number four hundred and six in the queue. Only joking. Come in.'] }, { scan: 'station', time: 3, goal: 'Report to Carillon' }, { say: ['Carillon traffic', 'Unmarked ships in the approach lane. Could you?'] }, { goal: 'Clear the approach lane' }, { spawn: ['veil', 2, 1300, 30] }, { spawn: ['splinter', 5, 1400, -40] }, { until: 'clear' }, { say: ['Carillon traffic', 'The bells are ringing for you. Listen.'] }] },
  { id: 'squall', name: 'Squall', xy: [50, 90], danger: 4, sky: SKY.squall, info: 'A giant wrapped in lightning. The Tithe drink from its storms.', structures: [['spire', [1300, 40, -500]], ['post', [-1100, 40, 900]]], rocks: 50, traffic: 1,
    steps: [{ say: [OPS, 'Every sensor is singing. They are bottling the lightning down there.'] }, { goal: 'Break the storm harvest' }, { spawn: ['flail', 2, 1500, 20] }, { spawn: ['cantor', 1, 1600, -20] }, { until: 'spires', left: 0 }, { until: 'clear' }, { say: [ADM, 'Let it rain, Captain.'] }] },
  { id: 'sunder', name: 'The Sunder', xy: [95, 11], danger: 5, sky: SKY.sunder, info: 'A world the Tithe broke open to see if it burned. It does.', structures: [['spire', [1500, -60, 400]], ['wreck', [700, 60, -500]]], rocks: 120,
    steps: [{ say: [SPK, 'We only wanted to hold it.'] }, { goal: 'Avenge the Sunder' }, { spawn: ['flail', 1, 1500, 0] }, { spawn: ['veil', 2, 1300, 60] }, { until: 'clear' }, { wait: 5 }, { spawn: ['censer', 1, 1700, -40] }, { until: 'clear' }, { say: [ADM, 'There were cities here. We will write down every name.'] }] },
];
// Everything below is what makes a system worth wandering: named places, patrols and worlds.
const more = {
  meridian: { places: [['relay', [-2600, 120, -1500], 'Old Lantern'], ['cache', [2700, -200, 1900]], ['anomaly', [-1500, 260, 3100], 'The Whisper']], patrols: [['magpie', 2]], worlds: ['Meridian Prime', 'Tally', 'Old Brass'], extra: ['courier', 'liner'] },
  marigold: { places: [['post', [-2400, -60, 1700], 'Grainfall Post'], ['cache', [3300, 180, 700]], ['wreck', [1200, -260, -3300], 'The Long Reaper']], patrols: [['magpie', 3, 'rook', 1], ['thorn', 2, 'splinter', 3]], worlds: ['Harrow', 'Sweetwater', 'Chaff'], extra: ['courier'] },
  pale: { places: [['anomaly', [-2300, 60, -1900], 'Frost Choir'], ['cache', [2900, 240, -1500]], ['relay', [900, -180, 3000], 'Pale Lantern']], patrols: [['thorn', 2, 'cantor', 1], ['magpie', 3]], worlds: ['Palewater', 'Shiver', 'Thimble'], extra: ['courier'] },
  cinder: { places: [['yard', [-2300, 80, 1500], 'Cinder Yard'], ['wreck', [2600, -200, -2000], 'Ash Hulk'], ['anomaly', [500, 340, 3300], 'The Ember Eye']], patrols: [['thorn', 3, 'maul', 1], ['brand', 1, 'splinter', 4], ['rook', 1, 'magpie', 2]], worlds: ['Cinder', 'Clinker'], extra: ['miner'] },
  saffron: { places: [['post', [-2100, 40, -1700], 'Saffron Exchange'], ['cache', [2900, -120, 2300]], ['cache', [-2900, 220, 1600]]], patrols: [['rook', 2, 'magpie', 3], ['thorn', 3]], worlds: ['Big Sister', 'Little Sister', 'Pebble'], extra: ['liner', 'courier', 'miner'] },
  hollow: { places: [['wreck', [-2300, 160, -1600], 'The Drowned Bell'], ['anomaly', [3000, -100, -1800], 'Crownlight'], ['cache', [-900, 260, 3200]]], patrols: [['scythe', 1, 'splinter', 3], ['maul', 1, 'moth', 4], ['vulture', 1, 'magpie', 2]], worlds: ['Hollow', 'Regent', 'Page'] },
  dark: { places: [['anomaly', [-2600, 40, 1400], 'No Echo'], ['cache', [2800, 200, 1900]], ['wreck', [500, -260, -3100], 'Lamplighter']], patrols: [['veil', 1, 'moth', 5], ['censer', 1, 'splinter', 2], ['scythe', 1, 'cantor', 1]], worlds: ['Blindman', 'Nightjar'] },
  hearth: { places: [['anomaly', [-2700, 100, -2100], 'The Unlit'], ['cache', [3000, -200, -2300]]], patrols: [['basilica', 1], ['censer', 1, 'maul', 2], ['brand', 2, 'thorn', 3]], worlds: ['Hearthstone', 'Tinder'] },
  vesper: { places: [['post', [-2200, 60, -1500], 'Violet Market'], ['anomaly', [2600, 220, -2200], 'The Slow Bloom'], ['cache', [-1200, -200, 3000]]], patrols: [['magpie', 3], ['veil', 1, 'thorn', 1]], worlds: ['Evensong', 'Bishop', 'Cufflink'], extra: ['liner', 'liner', 'courier'] },
  kettle: { places: [['yard', [-2300, -80, 1600], 'Kettle Drydock'], ['cache', [2700, 160, 2100]], ['wreck', [2200, -220, -2700], 'Salted Hulk']], patrols: [['rook', 1, 'jackdaw', 1, 'magpie', 3], ['magpie', 5], ['thorn', 2, 'maul', 1]], worlds: ['Kettle', 'Stove', 'Saucer'], extra: ['miner', 'miner', 'miner'] },
  tamarisk: { places: [['relay', [-2500, 140, 1500], 'South Lantern'], ['anomaly', [2500, 80, -2500], 'Mirage'], ['cache', [600, -240, -3200]]], patrols: [['rook', 1, 'magpie', 3], ['maul', 2]], worlds: ['Tamarisk', 'Green Door'], extra: ['courier', 'miner'] },
  orison: { places: [['wreck', [2700, 160, -2200], 'The Kneeling Ship'], ['anomaly', [-2700, -80, -1700], 'Last Prayer'], ['cache', [900, 260, 3300]]], patrols: [['basilica', 1, 'cantor', 1], ['flail', 1, 'scythe', 1], ['maul', 3, 'brand', 1]], worlds: ['Orison', 'Censure'] },
  opaline: { places: [['anomaly', [-2400, 80, -1600], 'The Humming Reef'], ['cache', [2700, -180, 1700]], ['relay', [700, 160, 3100], 'Green Lantern']], patrols: [['magpie', 3], ['jackdaw', 1, 'magpie', 2], ['thorn', 2]], worlds: ['Opaline', 'Low Tide', 'Rosary', 'Celadon'], extra: ['courier', 'yacht'] },
  carillon: { places: [['yard', [-2300, -60, -1500], 'Bellfounder\u2019s Yard'], ['cache', [2900, 200, -1700]], ['relay', [-900, 160, 3000], 'Curfew Light']], patrols: [['veil', 2], ['vulture', 1, 'jackdaw', 1], ['magpie', 4]], worlds: ['Carillon', 'Clapper', 'Undertone', 'Bourdon'], extra: ['liner', 'tanker', 'courier', 'yacht'] },
  squall: { places: [['anomaly', [-2500, 120, -1700], 'Saint Elmo'], ['wreck', [2400, -180, 2100], 'The Weathervane'], ['cache', [600, 260, 3200]]], patrols: [['flail', 1, 'moth', 4], ['cantor', 1, 'veil', 2], ['jackdaw', 2, 'magpie', 3]], worlds: ['Squall', 'Fairweather', 'Mould', 'Hail'], extra: ['tanker'] },
  sunder: { places: [['anomaly', [-2500, -60, 1700], 'The Heart Stone'], ['wreck', [2600, 200, 2000], 'Second Ark'], ['cache', [-600, -260, -3100]]], patrols: [['flail', 1, 'maul', 1], ['veil', 2], ['scythe', 1, 'cantor', 1], ['thorn', 3]], worlds: ['The Sunder', 'Witness', 'Half Moon', 'Coal'] },
};
for (const [id, name] of Object.entries({ meridian: 'Dew', marigold: 'Thicket', cinder: 'Bluster', hollow: 'Diadem', hearth: 'Two Minds', pale: 'Deepwater', saffron: 'Mustard', dark: 'Coldlight', vesper: 'Slow Water', kettle: 'Pickle', tamarisk: 'Pink Door', orison: 'The Choir' })) more[id].worlds.push(name);
// Landmarks added by the Long Survey, and one racing course for every few systems.
const marks = {
  opaline: [['armillary', [2600, 100, -2200], 'Dewpoint Armillary'], ['race', [-900, 40, -2600], 'Pollen Run']], carillon: [['lantern', [2300, 60, 2500], 'The Tenor Light'], ['race', [-2700, 80, 900], 'Bell Ringers\u2019 Mile'], ['dome', [600, -100, 3200], 'Rooftop Gardens']], squall: [['fort', [-800, 40, -2700], 'Fort Rainshadow'], ['loom', [2800, 120, -900], 'Lightning Loom']], sunder: [['lantern', [-2400, 60, -1500], 'The Unbroken Light']],
  meridian: [['dome', [2300, 140, 2900], 'First Orchard'], ['race', [-900, 60, -2300], 'Meridian Mile']], marigold: [['dome', [-3200, 40, -1700], 'Marigold Domes'], ['loom', [2700, 200, 2500], 'Weaver\u2019s Rest']], pale: [['armillary', [-600, 120, -3300], 'Pale Armillary'], ['race', [2600, -60, 1900], 'The Ice Run']], cinder: [['foundry', [-1200, -80, -2700], 'Cinder Foundry'], ['fort', [2900, 60, 1700], 'Fort Ember']], saffron: [['loom', [400, 160, -3300], 'Saffron Loom'], ['race', [-900, 40, 2900], 'Dune Dash']], hollow: [['lantern', [2300, 60, 2500], 'The Mourning Light']], dark: [['lantern', [-900, 0, -2600], 'Last Lantern'], ['fort', [2700, -40, -1500], 'Fort Vigil']], vesper: [['dome', [3100, 80, 1300], 'Violet Orchard'], ['armillary', [-600, 100, 3300], 'Evening Armillary']], kettle: [['foundry', [900, -120, 3300], 'The Old Boiler'], ['race', [-3000, 60, -1500], 'Boilerman\u2019s Lap']], tamarisk: [['fort', [-900, 60, -2900], 'Fort Tamarisk'], ['loom', [2900, 120, 1500], 'South Loom']], orison: [['lantern', [-900, 40, -3100], 'The Defiant Light']], hearth: [['fort', [-2900, 80, 1700], 'Fort Lastlight']] };
for (const q of SYSTEMS) { Object.assign(q, more[q.id]); q.places = [...q.places, ...(marks[q.id] || [])]; }
// Open space between the stars. Every system is a sun you can fly to.
export const deepAt = q => [(q.xy[0] - 54) * 130, ((q.xy[0] * 7 + q.xy[1] * 3) % 9 - 4) * 40, (q.xy[1] - 52) * 105];
export const REACH = { id: 'reach', name: 'The Reach', deep: true, danger: 1, xy: [50, 50], sky: SKY.reach, info: 'Open space.', steps: [], rocks: 0,
  places: [...SYSTEMS.map(q => ['star', deepAt(q), q.name, q.id]), ['anomaly', [-1700, 60, 900], 'The Lost Hour'], ['wreck', [900, -80, -1500], 'Quiet Convoy'], ['cache', [2300, 60, 1300]], ['cache', [-3400, -60, -900]], ['post', [-300, -120, 2300], 'Halfway House'], ['lantern', [-1500, -60, -2300], 'The Crossroads Light'], ['armillary', [1500, 80, 3300], 'Wanderer\u2019s Armillary'], ['race', [2700, 60, -2900], 'The Long Lap'], ['anomaly', [3300, 120, -300], 'Blue Tangle']],
  patrols: [['magpie', 3, 'rook', 1], ['thorn', 3], ['scythe', 1, 'thorn', 1], ['maul', 2, 'splinter', 2], ['rook', 2]], extra: ['courier', 'liner', 'hauler'] };
export const RANKS = [[0, 'Lookout'], [120, 'Pathfinder'], [320, 'Lamplighter'], [650, 'Warden'], [1100, 'Lodestar'], [1700, 'Daybringer'], [2600, 'Keeper of the Reach']];
export const rankOf = xp => RANKS.findLastIndex(q => xp >= q[0]);
export const SCANS = ['anomaly', 'wreck', 'cache', 'array', 'relay', 'lantern', 'armillary', 'loom'];
const FACTS = {
  terran: ['Rain on both hemispheres. Someone has planted orchards.', 'Two moons of tide and one very old lighthouse.', 'Warm seas, and lights on the night side.'], gas: ['Storms older than the fleet. The miners have named each one.', 'The rings are ground-up moons. They chime on long-wave radio.'],
  lava: ['The crust turns over every nine years. Nobody holds land here for long.', 'Rivers of iron. The Tithe call it a font.'], ice: ['An ocean under forty kilometres of ice, and something in it is singing.', 'The glaciers glow faintly blue at dusk.'],
  desert: ['Dunes the height of mountains, all facing the same way.', 'Salt flats, wind farms, and one good bakery.'], moon: ['Craters with frost in them. Boot prints beside one.', 'A quiet rock with a perfect view.'],
  ocean: ['No land bigger than a village. Everyone here is related to a boat.', 'Whales, or something with the same idea.', 'The storm in the south has a name and a fan club.'], jungle: ['After dark the leaves talk to each other in light.', 'It rains upward in the afternoons. Nobody has explained this well.', 'The trees moved while we were scanning them.'],
  toxic: ['The rain never reaches the ground. The ground is grateful.', 'Prospectors come for the sulphur and leave without their eyebrows.'], storm: ['One bolt down there would light the Reach for a month.', 'The lightning keeps time. Three, three, two.'],
  crystal: ['It rings when the sun comes up. The note is a flat B.', 'Every facet is a century. Somebody counted.'], city: ['From here you can see the streets. From there they can see us waving.', 'One bakery per four thousand people. Civilised.'], split: ['Fire on one side, ice on the other, and a very long garden between.', 'Noon has lasted eleven million years. They have excellent hats.'],
  anomaly: ['It repeats the last thing you said, eleven seconds early.', 'Clocks on the near side of the ship are now a minute fast.', 'It is warm, it is humming, and it is not on any chart.'], wreck: ['The log ends mid-sentence. The crew quarters are neatly made.', 'The star in its cage went out long ago. Someone let it go.', 'Hull plates scratched with a map. We copied it.'],
  lantern: ['The keeper waves. There is a kettle on. There is always a kettle on.', 'It has not gone out in two hundred and six years.', 'Every captain who passes signs the wall. We signed it.'], armillary: ['It is showing the sky as it was the night it was built.', 'One hoop is a day slow. Nobody has the heart to fix it.'], loom: ['They weave sunlight into cable here. It hums in a major key.', 'A bolt of new light, cut to length, and still warm.'],
  cache: ['Tea, spare valves, and a birthday card forty years late.', 'Sealed cargo, no owner. The salvage law is on our side.', 'Seed-glass, still good. The Harbour Ring will be glad.'], array: ['It heard us coming two days ago.'], relay: ['Still lit. Somebody has been changing the bulbs.'],
};
export const factFor = (kind, key) => { const f = FACTS[kind] || ['Noted in the log.']; let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0; return f[h % f.length]; };
export const discoveries = SYSTEMS.reduce((n, q) => n + q.sky.bodies.length + q.places.concat(q.structures.map(p => [p[0]])).filter(p => SCANS.includes(p[0])).length, 0) + REACH.places.filter(p => SCANS.includes(p[0])).length;
