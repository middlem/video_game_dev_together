// All the jokes that need the server: genres, topics, titles, reviews, events.
const pick = a => a[Math.floor(Math.random() * a.length)];
export { pick };

// weights: how much code / art / sound matter. good/bad tags are matched against topic tags.
export const GENRES = {
  'Dating Sim':      { w: [.6, 1.5, .9], good: ['romance', 'weird'], bad: ['war'], t: ['{T} Hearts', 'Kiss the {T}', 'My {T} Boyfriend', '{T} University: First Love'] },
  'Battle Royale':   { w: [1.4, .9, .7], good: ['war', 'chaos'], bad: ['cozy'], t: ['{T} Royale', '100 {T}, 1 Toilet', 'Last {T} Standing', '{T}: Battlegrounded'] },
  'Farming Sim':     { w: [.9, 1.1, 1], good: ['cozy', 'animal'], bad: ['war', 'spooky'], t: ['{T} Valley', 'Harvest {T}', '{T} Acres', 'My Little {T} Farm'] },
  'Survival Horror': { w: [.8, 1, 1.4], good: ['spooky', 'office'], bad: ['cozy'], t: ['{T} Hill', 'Resident {T}', 'Do Not Look at the {T}', 'Five Nights With {T}'] },
  'Soulslike':       { w: [1.3, 1, .7], good: ['war', 'spooky', 'office'], bad: ['romance'], t: ['Dark {T}', '{T}borne', '{T} Souls: Prepare to Cry', 'Elden {T}'] },
  'Kart Racer':      { w: [1.2, 1, .8], good: ['chaos', 'animal'], bad: ['office'], t: ['{T} Kart', 'Super {T} Drift', '{T} & Furious', 'Mario-Adjacent {T} Racing'] },
  'Deckbuilder':     { w: [1.4, 1, .6], good: ['office', 'food'], bad: ['chaos'], t: ['Slay the {T}', '{T} Roguelike Deckbuilder Roguelite', 'Magic: The {T}ing', '{T}latro'] },
  'Rhythm Game':     { w: [.6, .7, 1.7], good: ['chaos', 'romance'], bad: ['office'], t: ['{T} {T} Revolution', 'Guitar {T}', '{T} Beats', 'Just {T}'] },
  'Walking Sim':     { w: [.5, 1.4, 1.1], good: ['weird', 'spooky'], bad: ['chaos'], t: ['Dear {T}', 'What Remains of {T}', 'Everybody\'s Gone to the {T}', '{T}: A Meditation on Loss'] },
  'MMORPG':          { w: [1.5, .9, .6], good: ['war', 'food'], bad: ['romance'], t: ['World of {T}', '{T} Online: A Realm Refunded', 'Ever{T}', '{T}scape'] },
  'Cooking Game':    { w: [.8, 1.1, 1.1], good: ['food', 'chaos', 'cozy'], bad: ['office'], t: ['Over{T}ed', '{T} Mama', 'Cooking With {T}', 'Hell\'s {T}'] },
  'Hero Shooter':    { w: [1.2, 1.1, .7], good: ['chaos', 'war', 'animal'], bad: ['cozy'], t: ['Over{T}', '{T} Fortress', '{T}corded', 'Marvelously {T}'] },
};
export const TOPICS = {
  'Taxes':         { tags: ['office'], n: ['Tax', 'Audit', 'Deduction'] },
  'Geese':         { tags: ['animal', 'chaos'], n: ['Goose', 'Honk', 'Gander'] },
  'Divorce':       { tags: ['romance', 'spooky'], n: ['Divorce', 'Custody', 'Alimony'] },
  'Hot Dogs':      { tags: ['food', 'chaos'], n: ['Hot Dog', 'Wiener', 'Glizzy'] },
  'Medieval War':  { tags: ['war'], n: ['Knight', 'Peasant', 'Trebuchet'] },
  'Ghosts':        { tags: ['spooky', 'romance'], n: ['Ghost', 'Boo', 'Haunting'] },
  'Middle Management': { tags: ['office', 'spooky'], n: ['Manager', 'Synergy', 'KPI'] },
  'Frogs':         { tags: ['animal', 'cozy'], n: ['Frog', 'Toad', 'Ribbit'] },
  'Laundry':       { tags: ['cozy', 'weird'], n: ['Laundry', 'Sock', 'Tumble Dry'] },
  'Vampires':      { tags: ['spooky', 'romance'], n: ['Vampire', 'Blood', 'Fang'] },
  'Dads':          { tags: ['cozy', 'chaos'], n: ['Dad', 'Grill', 'Thermostat'] },
  'Parallel Parking': { tags: ['chaos', 'office'], n: ['Parking', 'Bumper', 'Curb'] },
  'Soup':          { tags: ['food', 'cozy', 'weird'], n: ['Soup', 'Broth', 'Ladle'] },
  'Space Marines': { tags: ['war'], n: ['Marine', 'Space', 'Bolter'] },
  'Raccoons':      { tags: ['animal', 'chaos', 'food'], n: ['Raccoon', 'Trash', 'Bin'] },
  'Wizards':       { tags: ['war', 'weird'], n: ['Wizard', 'Spell', 'Beard'] },
  'IKEA Furniture': { tags: ['office', 'cozy', 'weird'], n: ['Allen Key', 'Shelf', 'Flatpack'] },
  'Clowns':        { tags: ['spooky', 'chaos'], n: ['Clown', 'Honk Nose', 'Tiny Car'] },
  'Existential Dread': { tags: ['weird', 'spooky'], n: ['Dread', 'Void', 'Tuesday'] },
  'Retirement Homes': { tags: ['cozy', 'romance'], n: ['Grandma', 'Bingo', 'Pudding'] },
};
const SUFFIX = ['', '', '', ': Definitive Edition', ' 2 (There Is No 1)', ': Origins', ' HD', ': Reloaded', ' (Early Access)', ': Remastered', ' 64', ': The Movie: The Game', ': Season Pass'];
export const makeTitle = (g, t) => { const s = pick(GENRES[g].t).replaceAll('{T}', pick(TOPICS[t].n)), x = pick(SUFFIX); return s.length + x.length <= 36 ? s + x : s; };

export function fit(g, t) {
  const G = GENRES[g], T = TOPICS[t];
  const good = T.tags.some(x => G.good.includes(x)), bad = T.tags.some(x => G.bad.includes(x));
  return good && !bad ? 2 : bad && !good ? 0 : 1;
}

export const STUDIO = () => `${pick(['Moist', 'Unpaid', 'Haunted', 'Legally Distinct', 'Damp', 'Three Raccoon', 'Sleep Deprived', 'Mostly Finished', 'Loud', 'Beige', 'Refundable', 'Emergency'])} ${pick(['Pixel', 'Spreadsheet', 'Lasagna', 'Goose', 'Polygon', 'Intern', 'Toaster', 'Deadline', 'Sandwich', 'Basement'])} ${pick(['Studios', 'Interactive', 'Games', 'Entertainment', 'Softworks', '& Sons'])}`;

const CRITICS = ['Kotakoo', 'IGM', 'GameSpotted', 'Eurogrumper', 'PC Grampa', 'Rock Paper Lawsuit', 'Polygone', 'Dad Who Games', 'The Guardian (of the Galaxy, no relation)', 'Edgy Magazine'];
const LINES = {
  bugs: ['I fell through the floor, then the menu, then my chair.', 'The final boss is the save system.', 'My character has no face. I have grown to prefer it.', 'Crashed so hard my neighbour\'s game closed.', 'I clipped into the credits after four minutes. Best part.', 'There is a spider in the tutorial. It is not a feature. It knows my name.'],
  code: ['Runs at a buttery 9 frames per second.', 'Pressing jump uninstalls my printer.', 'Load times let me reconnect with my family.', 'The physics engine appears to be a rumour.'],
  codeUp: ['Technically flawless. I hate how good it runs.', 'Runs at 240 fps on my fridge.'],
  art: ['Looks like it was drawn on a bus, by the bus.', 'Every texture is a photo of the same wet towel.', 'The box art made my son ask questions.', 'I have seen better graphics on a parking ticket.'],
  artUp: ['Visually stunning. I licked my monitor.', 'I paused every three seconds to weep at the lighting.'],
  sound: ['Every sound effect is clearly one man going "pew".', 'I muted it and could still hear it.', 'The soundtrack is a burp with reverb.', 'Footsteps sound like someone eating a salad angrily.'],
  soundUp: ['I played the soundtrack at my wedding. She left. Worth it.', 'The mouth noises are unbelievable. Give that mouth an award.'],
  combo: ['{G} and {T}. Finally, somebody was brave enough.', 'I did not know I needed a {G} about {T}. I needed it.', '{T} was always meant to be a {G}. Shakespeare knew it.'],
  comboBad: ['Who asked for a {G} about {T}? Name them.', 'A {G} about {T} is a cry for help.', 'I explained the premise to my wife. She is staying with her sister.'],
  great: ['I have quit my job and my marriage. 10/10.', 'Move over, cinema.', 'My children will be named after this game.', 'It made me feel something in my left arm. Masterpiece.'],
  ok: ['It is certainly software.', 'A 7. You know exactly what I mean by a 7.', 'Better than the dentist, longer than the dentist.', 'I finished it, which is more than the developers did.'],
  bad: ['I would like my electricity back.', 'I got a refund and then an apology.', 'My disc drive filed a complaint, and I bought it digitally.', 'Less a game, more an incident.'],
  hype: ['The trailer was better. The trailer was a different game.', 'I pre-ordered it eleven times.'],
};
const USERS = ['xX_goose_Xx', 'brenda_1961', 'GamerDad420', 'NotARobot7', 'refund_steve', 'soup.enjoyer', 'todd (verified)', 'YourLandlord', 'pixel_pope', 'sad_keith'];
const USERLINES = {
  good: ['Recommended. 847 hours on record. Please call my family.', 'game good', 'made me cry at work (I work at the bank)', 'Bought it for my dog. He is better than me.', 'Would let this game watch my kids.'],
  mid: ['its alright. my cat stepped on the keyboard and won', 'Recommended if you enjoy being recommended things', '0.2 hours on record. I get the idea.', 'I respect it but I do not like it'],
  bad: ['Not recommended. 2,300 hours on record.', 'refunded so fast I made a profit', 'uninstalled my mouse', 'worst day of my life (also my wedding)', 'day one patch broke the box'],
};
// g: { title, genre, topic, score, parts: [{ track, q }], bugs }
export function makeReview(g) {
  const pool = [g.score >= 80 ? 'great' : g.score >= 50 ? 'ok' : 'bad'], f = fit(g.genre, g.topic);
  for (const p of g.parts) if (LINES[p.track + 'Up']) { if (p.q < .5) pool.push(p.track, p.track); if (p.q > .9) pool.push(p.track + 'Up'); }
  if (g.bugs >= 4) pool.push('bugs', 'bugs'); if (f === 2) pool.push('combo'); if (f === 0) pool.push('comboBad');
  if (g.parts.some(p => p.track === 'hype')) pool.push('hype');
  if (Math.random() < .25) return { title: g.title, who: pick(USERS), text: pick(USERLINES[g.score >= 72 ? 'good' : g.score >= 45 ? 'mid' : 'bad']), score: Math.max(1, Math.round(g.score / 10)) };
  return { title: g.title, who: pick(CRITICS), text: pick(LINES[pick(pool)]).replaceAll('{G}', g.genre).replaceAll('{T}', g.topic), score: Math.max(1, Math.min(10, Math.round(g.score / 10))) };
}

export const EVENT_TEXT = {
  fire:     ['The server is on fire', 'Code desks are down. Grab an extinguisher and press E near the rack.'],
  outage:   ['Somebody microwaved a fork', 'Every desk is dead. Go rewire the breaker on the west wall.'],
  printer:  ['The printer has opinions', 'PR desks are down. Bonk the printer until it stops.'],
  investor: ['An investor is visiting', 'Look busy. Do not bonk the investor. Seriously.'],
  raccoon:  ['A raccoon is in the office', 'It steals parts. Bonk it until it drops them.'],
  standup:  ['Mandatory stand-up meeting', 'Everyone into the yellow circle. This could have been an email.'],
};
export const CREDITS = {
  parts: ['Actually Did Something', 'parts made'], ship: ['Closer', 'games shipped'], bench: ['Human Conveyor Belt', 'parts delivered'], bonks: ['HR File of the Month', 'coworkers bonked'], squash: ['Exterminator', 'bugs squashed'],
  fixes: ['Unofficial IT Department', 'desks fixed'], bugged: ['Bug Magnet', 'times bumped by bugs'], bumps: ['Traffic Hazard', 'coworkers walked into'], stared: ['Eye Contact Award', 'staring contests lost'], tangled: ['Cable Manager', 'tangles untangled'], falls: ['Lemming', 'times fallen in'], floor: ['Floor Inspector', 'times knocked down'], coffee: ['Barista Without Pay', 'coffees served'], throws: ['Interior Redecorator', 'objects thrown'],
};

export const FALLS = { pool: ['went for a swim.', 'has gone overboard, indoors.', 'found the deep end.', 'is wet and will be telling everyone.'], lava: ['tested the lava. It works.', 'is now a warm memory.', 'went down giving a thumbs up.', 'has been deprecated.'] };
export const CARTS = { forklift: ['was filed by the forklift.', 'has been relocated by forklift.', 'met the forklift. It was not certified either.'], piano: ['was hit by a piano. In C minor.', 'got flattened, musically.', 'should have watched for the piano.'], boulder: ['lost to a boulder.', 'was rolled out ahead of schedule.', 'could not outrun a rock.'], glove: ['took feedback on the chin.', 'was punched by the furniture.', 'ran into HR. HR is a glove.'] };
export const STARED = ['made eye contact with Customer Service.', 'smiled back. That was a mistake.', 'has been asked to rate their experience.', 'looked at the grin. The grin looked better.', 'lost a staring contest with a mouth.'];
