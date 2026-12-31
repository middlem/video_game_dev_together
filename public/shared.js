// Shared by the server and the browser: layout, roles, and tuning numbers.
// Most balance changes can be made right here.

export const PLAYER_R = 0.45;
export const BUMP_SPEED = 3;                           // how fast you must run into someone for both to bounce off (running is 6.4)
// Bug sizes: how common, size range, speed, bonks to squash, how hard they shove. down: ms it knocks you flat.
export const BUG_SIZES = [
  { name: 'tiny',   odds: 35, size: [.55, .75], speed: 1.25, hits: 1, shove: 4.5 },
  { name: 'normal', odds: 40, size: [.9, 1.15], speed: 1,    hits: 1, shove: 6 },
  { name: 'big',    odds: 20, size: [1.45, 1.75], speed: .85, hits: 2, shove: 8.5 },
  { name: 'huge',   odds: 6,  size: [2.3, 2.6], speed: .7,   hits: 3, shove: 10, down: 1100, day: 3 },
];
export const BUG_CHARGE = d => .06 + d * .015;         // chance per second that a bug near you decides to charge, by day
export const BUG_LOOT = { see: 7, wait: 4000, most: d => Math.min(4, 1 + Math.floor(d / 2)) };   // bugs carry off loose parts: how far they spot one, ms a part is safe after landing, thieves at once by day
export const BUG_REST = 6000;                         // ms before bugs can bump the same person again
export const BUMP_REST = 900;                          // ms before the same person can be bumped again
export const MAX_PLAYERS = 8;

// Everyone is a developer. Sitting at a desk makes you that job until you sit somewhere else.
export const ROLES = {
  dev:        { name: 'Developer',      kind: null,      color: '#1f9c93', ability: 'Dive Tackle', cd: 6 },
  producer:   { name: 'Producer',       kind: 'produce', color: '#e8483f', ability: 'Megaphone', cd: 18 },
  programmer: { name: 'Programmer',     kind: 'code',    color: '#3f7de8', ability: 'Rubber Duck', cd: 22 },
  artist:     { name: 'Graphic Artist', kind: 'art',     color: '#e85fae', ability: 'Paint Splat', cd: 14 },
  sound:      { name: 'Sound Designer', kind: 'sound',   color: '#8a5be0', ability: 'Air Horn', cd: 16 },
  pr:         { name: 'PR Rep',         kind: 'pr',      color: '#f0a11f', ability: 'Press Release', cd: 25 },
  qa:         { name: 'QA / Intern',    kind: 'qa',      color: '#35a853', ability: 'Dive Tackle', cd: 6 },
};
export const roleFor = kind => Object.keys(ROLES).find(r => ROLES[r].kind === kind);

// The parts a game is made of (levels.js says when each level starts asking for one). icon is a 24x24 outline.
export const TRACKS = {
  code:   { name: 'Code',   item: 'Code disk',     color: '#3f7de8', icon: 'M8 6 2 12l6 6M16 6l6 6-6 6M13.500 4l-3 16' },
  art:    { name: 'Art',    item: 'Painting',      color: '#e85fae', icon: 'M21 3 11 13M11 13c-3 0-4 2-4 4s-2 3-4 3c4 2 11 2 11-4z' },
  sound:  { name: 'Sound',  item: 'Mouth tape',    color: '#8a5be0', icon: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z' },
  hype:   { name: 'Hype',   item: 'Bag of hype',   color: '#e08a00', icon: 'M3 10v4h4l9 5V5l-9 5zM19.500 9c1.500 2 1.500 4 0 6' },
  design: { name: 'Design', item: 'Design doc',    color: '#e8483f', icon: 'M5 2h10l4 4v16H5zM9 10h6M9 14h6M9 18h3' },
  qa:     { name: 'QA',     item: 'QA report',     color: '#2c9a4b', icon: 'M3 12l6 7L21 5' },
};

// pass: quality needed for a whole part, below that you get half, below `half` nothing.
// step: how much of one part a finished round makes. min: fastest a round can honestly be done (ms).
export const WORK = {
  code:    { track: 'code',   step: .5,  min: 1200 },
  art:     { track: 'art',    step: 1,   min: 4000 },
  sound:   { track: 'sound',  step: 1,   min: 4500, pass: .5,  half: .25 },
  pr:      { track: 'hype',   step: .5,  min: 1800 },
  produce: { track: 'design', step: 1,   min: 2500 },
  qa:      { track: 'qa',     step: 1,   min: 2200, pass: .35, half: .15 },
};

// After the minigame the desk compiles on its own for this long (ms, lowest to highest), then the part lands on its out-tray.
export const COMPILE = [10000, 15000], COMPILE_MIN = 3000, SLAPS = 4, TRAY_H = .82;   // however many upgrades, never quicker than COMPILE_MIN

export const DESK_GAMES = 4;   // mini games per kind of desk, matching the GAMES list in public/js/minigames.js

// Every desk has a reliability from 0 to 100. use: lost per second of someone working there, part: lost per finished part, slap: per bonk.
// Below `safe` it can crash; chance() is per second while in use (half that while compiling). fix: ms of holding E with the wrench. night: gained overnight, crew: the worst a desk opens at with the night repair crew.
// team: small teams use each desk less, so theirs wear faster to keep crashes about as common per person.
// day and start are per day of a level (1 to 5): desks are fairly calm for three days, begin to go on day 4, and day 5 is wrench day.
// start is the best shape a desk can be in that morning, so slow and careful teams get their share of trouble too.
export const WEAR = { use: .45, part: 7, slap: 5, day: d => [.9, 1, 1.1, 1.5, 1.9][d - 1] ?? 1, team: n => (3.4 / n) ** .8, safe: 70, chance: (r, d) => ((70 - r) / 70) ** 2 * ([.05, .05, .06, .1, .16][d - 1] ?? .05), fix: 4000, night: 25, crew: 90, start: d => [100, 100, 100, 62 + Math.random() * 25, 42 + Math.random() * 28][d - 1] ?? 100 };

// ---------- difficulty ----------
// h is the heat: 1 is a first day in the garage, about 6 is the last day in the volcano. Each level lists its five in levels.js.
// n = players in the room, k = how many different parts customers can ask for that day.
const SIZES = [[1, 2], [2, 2], [2, 3], [2, 3], [3, 4], [3, 4], [3, 5], [4, 5], [4, 6]];
const BUSY = 1.12;   // how many orders come in. 1.12 is 12% more than the original pace; PART_PAY went down to match
export const RULES = {
  dayMs: h => (h < 1.4 ? 180 : 210) * 1000,
  lastCall: 50000,                                                              // no new orders in the last part of the day
  size: h => SIZES[Math.min(SIZES.length, Math.floor(h)) - 1],                  // parts per order
  open: (h, n) => Math.min(8, 1 + Math.ceil(n * .6) + Math.floor((h - 1) / 4)), // most orders on the board at once
  every: (h, n, parts, k) => parts * Math.max(Math.max(15, 35 - h * 2) / n ** .97, 15 / k) * 1000 / BUSY, // time between orders. The second number is what two compiling desks per part can keep up with
  patience: (h, n, parts) => (80 + parts * 32) * Math.max(.65, 1.2 - h * .05) * (n === 1 ? 1.3 : 1) * 1000,
  disaster: h => Math.max(18, 60 - h * 5) * 1000,
  rent: (h, n, k) => { const [a, b] = RULES.size(h), p = (a + b) / 2, orders = (RULES.dayMs(h) - RULES.lastCall) / RULES.every(h, n, p, k) + 1; return Math.max(1000, Math.round(orders * p * PART_PAY * Math.min(.9, .16 + h * .055) * (n === 1 ? .8 : 1) / 500) * 500); },
};
export const PART_PAY = 900, EARLY_PAY = 20;   // EARLY_PAY: dollars for each second left when the last order ships

export const ITEMS = {
  chair:   { r: 0.5, mass: 1.5, ko: 1900 },
  plant:   { r: 0.35, mass: 1.1, ko: 1600 },
  duck:    { r: 0.35, mass: 0.6, ko: 1000 },
  bin:     { r: 0.35, mass: 1, ko: 1500 },
  monitor: { r: 0.45, mass: 1.6, ko: 2100 },
  fish:    { r: 0.35, mass: 0.7, ko: 1500 },
  wrench:  { r: 0.3, mass: 0.8, ko: 1500 },
  extinguisher: { r: 0.3, mass: 1.4, ko: 1900 },
  part:    { r: 0.28, mass: 0.6, ko: 900 },
  box:     { r: 0.35, mass: 0.8, ko: 1300 },
  coffee:  { r: 0.2, mass: 0.5, ko: 900 },
};

// kind, event and when: only sold in levels where they are any use.
// compile: how much faster every desk compiles. needs: only for sale once you own that one.
export const UPGRADES = {
  ram:       { name: 'More RAM',            cost: 6000, compile: 1.25, desc: 'All desks compile 25% faster. Downloaded legally.' },
  gpu:       { name: 'A graphics card',     cost: 14000, compile: 1.3, needs: 'ram', desc: 'All desks compile another 30% faster. Heats the office.' },
  mega:      { name: 'Borrowed supercomputer', cost: 28000, compile: 1.4, needs: 'gpu', desc: 'All desks compile another 40% faster. NASA has questions.' },
  slap:      { name: 'Percussive maintenance', cost: 5000, desc: 'Bonk a compiling desk to knock 1 second off, up to 4 times. It hates it.' },
  warranty:  { name: 'Extended warranty',  cost: 3000, max: 5, desc: 'Desks wear out 10% slower each time you extend it. Up to 50%. Read the small print. Do not.' },
  chairs:    { name: 'Chairs with backs',   cost: 8000, desc: 'Every desk compiles 15% faster.' },
  espresso:  { name: 'Industrial espresso', cost: 5000, desc: 'Coffee lasts twice as long.' },
  rgb:       { kind: 'code', name: 'RGB everything',      cost: 9000, desc: 'Code compiles 35% faster. It is the lights.' },
  tablet:    { kind: 'art', name: 'Huge drawing tablet', cost: 9000, desc: 'Art prints 35% faster. Nobody may touch it.' },
  mic:       { kind: 'sound', name: 'Expensive microphone', cost: 9000, desc: 'Sound renders 35% faster. Hears your thoughts.' },
  legal:     { kind: 'pr', name: 'A real lawyer',       cost: 8000, desc: 'Hype clears 35% faster. Bonked investors do not sue.' },
  ideas:     { kind: 'produce', name: 'Idea dispenser', cost: 9000, desc: 'Design compiles 35% faster. Every idea is a sequel.' },
  lens:      { kind: 'qa', name: 'Enormous magnifying glass', cost: 9000, desc: 'QA compiles 35% faster. The bugs are embarrassed.' },
  pizza:     { name: 'Pizza for customers', cost: 12000, desc: 'Orders wait 15% longer.' },
  sprinkler: { event: 'fire', name: 'Fire sprinklers',     cost: 12000, desc: 'Server fires put themselves out.' },
  goose:     { name: 'Office goose',        cost: 4000, max: 12, desc: 'Customers tip 25% more, and 10% more for every extra goose. They are not friendly.' },
  robot:     { name: 'Squashbot 9000',      cost: 9000, desc: 'A little robot that hunts down bugs. It enjoys this too much.' },
  boosters:  { name: 'Squashbot boosters',  cost: 8000, needs: 'robot', desc: 'The robot moves nearly twice as fast and hits sooner. It has started making engine noises.' },
  sneakers:  { name: 'Company sneakers',    cost: 7000, desc: 'Everybody runs 25% faster. They squeak.' },
  hats:      { name: 'Hard hats',           cost: 6000, desc: 'Whatever knocks you over, you get up almost twice as fast.' },
  crew:      { name: 'Night repair crew',   cost: 12000, desc: 'Every desk opens at 90% reliability or better, every single morning. Even day 5.' },
  refund:    { name: 'No refunds policy',   cost: 6000, desc: 'Cancelled orders stop costing you money.' },
  vest:      { name: 'Life vests',          cost: 5000, when: L => L.pits.length, desc: 'Fall in a pit and you keep what you were holding. Works in lava, somehow.' },
};
// Things with a max can be bought again and again, and each costs half as much again as the last. upgrades[id] is how many you have.
export const owned = (id, u) => (UPGRADES[id].max ? Math.min(UPGRADES[id].max, Number(u[id]) || 0) : u[id] ? 1 : 0), full = (id, u) => owned(id, u) >= (UPGRADES[id].max || 1);
export const MAX_GEESE = UPGRADES.goose.max, geese = u => owned('goose', u);
export const priceOf = (id, u) => (UPGRADES[id].max ? Math.round(UPGRADES[id].cost * 1.5 ** owned(id, u) / 100) * 100 : UPGRADES[id].cost);
export const gooseTip = u => (geese(u) ? 1.15 + geese(u) * .1 : 1);

export const PALETTE = ['#fffaf0', '#1d1a26', '#e8483f', '#f0a11f', '#ffe066', '#35a853', '#3f7de8', '#8a5be0', '#ff9ecb', '#8a5a3b'];
export const GRID = 14;

// ---------- dares ----------
// Before each day the team is offered three and may take one. bonus: extra pay on every game shipped that day. when: (level, day, players) it makes sense for.
export const DARES = {
  float:    { name: 'Gravity is on vacation', bonus: .2,  desc: 'Everything floats. Jumping is a commitment.' },
  opposite: { name: 'Opposite day',           bonus: .4,  desc: 'Forward is backward. Left is right. You are fine.' },
  ice:      { name: 'Somebody waxed the floor', bonus: .3, desc: 'The entire floor is slippery. Shoes were a mistake.' },
  geese:    { name: 'Take your goose to work', bonus: .35, desc: 'Three visiting geese, all in a mood.' },
  bugs:     { name: 'Bug convention',         bonus: .35, desc: 'More than twice as many bugs. They have lanyards.' },
  dark:     { name: 'Forgot the electric bill', bonus: .25, desc: 'The desks work. The lights do not.' },
  heads:    { name: 'Big head day',           bonus: .15, desc: 'Enormous heads. They block the view and each other.' },
  rush:     { name: 'Very hungry customers',  bonus: .4,  desc: 'Orders wait 30% less. They are chewing the furniture.' },
  legs:     { name: 'Yesterday was leg day',  bonus: .3,  desc: 'Everybody walks a quarter slower and complains about it.' },
  potato:   { name: 'Hot potato',             bonus: .3,  desc: 'Hold a part or a game for more than 7 seconds and it jumps out of your hands.' },
  cursed:   { name: 'Discount computers',     bonus: .35, desc: 'Desks wear out twice as fast. They came from a boat.' },
  chaos:    { name: 'Everything goes wrong',  bonus: .4,  desc: 'Disasters come twice as often.', when: (L, d) => Object.values(L.events).some(e => e <= d) },
  swap:     { name: 'Musical bodies',         bonus: .3,  desc: 'Every 25 seconds, everybody who is not sitting down swaps places.', when: (L, d, n) => n > 1 },
};
export const HOT = 7000, SWAP = 25000, VISITORS = 3, gravity = dare => (dare === 'float' ? 7 : 20);

// ---------- wardrobe: a look is five numbers, [colour, hat, face, eyes, outfit] ----------
export const WARDROBE = {
  colour: { name: 'Body', list: ['#ffd23f', '#ff7a4d', '#e8483f', '#ff8fc0', '#b07cf0', '#4d8df5', '#45c9d6', '#4cc26a', '#b6df57', '#fff4e0', '#a87350', '#5a5768'] },
  hat:    { name: 'Hat', list: ['Work hat', 'Nothing', 'Top hat', 'Traffic cone', 'Cowboy', 'Chef', 'Party hat', 'Fried egg', 'Plunger', 'Lampshade', 'Viking', 'Crown', 'Toupee', 'Mohawk', 'Whole fish', 'Pizza slice'] },
  face:   { name: 'Mustache', list: ['Clean shaven', 'Handlebar', 'Walrus', 'Pencil', 'The Dad', 'Goatee', 'Wizard beard', 'Mutton chops', 'Tiny on huge nose', 'Clown nose', 'Pacifier', 'Milk', 'GIANT handlebar', 'Horseshoe', 'The Dangler', 'Mustache twirler', 'Double decker', 'Push broom', 'Rainbow', 'Cat whiskers', 'Two squirrels'] },
  eyes:   { name: 'Eyes', list: ['Googly', 'Tiny', 'Exhausted', 'Furious', 'Shades', 'Monocle', 'Cyclops', '3D glasses', 'Lashes', 'Monobrow', 'Mismatched'] },
  outfit: { name: 'Outfit', list: ['Work tie', 'Nothing', 'Bow tie', 'Cape', 'Scarf', 'Gold chain', 'Pool float', 'Apron', 'Backpack', 'Tool belt', 'Tutu'] },
};
export const SLOTS = Object.keys(WARDROBE);
export const randomLook = () => SLOTS.map(s => Math.floor(Math.random() * WARDROBE[s].list.length));
export const cleanLook = l => SLOTS.map((s, i) => (Array.isArray(l) && Number.isInteger(l[i]) && l[i] >= 0 && l[i] < WARDROBE[s].list.length ? l[i] : 0));
