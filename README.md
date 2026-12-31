# Works On My Machine

A co-op comedy for 1 to 8 players. Run around a 3D office, make terrible games, ship them before the money runs out, through five increasingly unsafe workplaces. Runs in the browser on a computer with a keyboard and mouse.

## Play on your computer

1. Install Node.js (LTS) from https://nodejs.org
2. Windows: double-click `start.bat`. Mac or Linux: run `npm install`, then `npm start`
3. Open http://localhost:3000

People on the same Wi-Fi can use the "On your network" address it prints. Voice chat will not work there, because browsers only allow microphones on https or localhost.

## Play with friends online

The server needs to live somewhere public. Render has a free option:

1. Put this folder in a GitHub repository
2. On https://render.com choose New > Blueprint and pick the repository. `render.yaml` has the settings
3. Send friends the address you get. Create a studio, press Tab, copy the invite link

Render's free plan sleeps after 15 minutes without traffic and takes about a minute to wake. It can also restart at any time, which closes open studios. Players can bring theirs back, see below.

## Dropping out and saved progress

If someone loses their connection, the game reconnects them by itself: same character, same spot, same item in hand. Refreshing or reopening the invite link works too. If everyone drops, the clock stops until somebody returns.

The studio is saved each time you beat a level, and every player's browser keeps a copy. If the server restarts, players land back in the same room at the start of the level they were on. Later on, use "Pick up where you left off" on the title screen, or the old invite link. Days within an unfinished level are not saved. Clearing browser data deletes the saves.

## Testing alone

Open the game in two browser windows side by side and join the second one with the room code. Keep both visible, because browsers pause hidden windows. You control whichever window you click.

## Testing the mini games

Press T and type `devroom` before a level starts. You get one desk for every mini game, each with its name over it. Z and X change the difficulty (1 to 6), your score and time show after each round, and nothing is saved. Press Enter to leave.

## Controls

WASD move, Space jump, click to bonk or throw, E pick up, use or place, R sit at a desk, Q drop, F job ability, 1-4 emotes, T chat, V voice, M music, Tab menu and wardrobe, Esc free the mouse or leave a desk.

## The five levels

Survive 5 days to beat a level and open the next one. Losing fewer orders earns more stars. Going broke means retrying that level with the money and upgrades you walked in with, not starting over.

1. **The Garage**: small and simple. Code and Art, then Sound from day 3.
2. **The Office**: more desks, half walls, wet floors that make you slide.
3. **The Warehouse**: a conveyor belt that carries games (and you) to SHIP IT, and a forklift that does not brake.
4. **The Cruise Ship**: the deck tilts, a loose piano slides back and forth, and there are two pools to fall into.
5. **The Volcano Lair**: lava pits, floating platforms, springs, boxing gloves on the bridges and a boulder on patrol.

**There is also a secret sixth level.** Spoilers: beat the volcano, or type `noclip` in the chat (T) before a level starts. It is a maze of yellow hallways. Colored signs on the walls tell the truth; the green EXIT signs do not. A walking knot of cables blocks hallways: go around, or bonk it three times. A grin fades in and out: look away, because staring at it for about two seconds makes you fall over. Both are set up at the end of `public/levels.js` under `entities` (the numbers are the days when each one arrives).

If you fall in a pit you drop back in through the ceiling a moment later. Whatever part or game you were holding is gone. The wrench and extinguishers always come back.

Before a level starts, press Z and X to change level. Your browser remembers how far you got and your stars. A room can play any level that someone in it has reached.

## How it plays

Everyone is a developer and can use any desk at any time. Your work hat and F ability follow the desk you last used.

1. **Orders** appear on the big monitor and along the top of your screen, each with a timer and a list of parts.
2. **Make parts** at the desks: Code, Art, Sound, Hype, Design, QA. Each desk has four games and gives you a random one per part. The desk sticks with it until the part is done, even if someone else sits down. When you finish a task the desk compiles by itself for 10 to 15 seconds, then the part lands on the tray beside it. Go start something else meanwhile. Upgrades make compiling faster.
3. **Combine them** on a yellow bench. Carry parts there, or click to throw them. Throws curve toward benches and free-handed teammates, who catch them.
   Running into a coworker bounces you both. Getting bonked, tackled or hit by a bug makes you drop things.
   Bugs carry off parts left on the floor. Bonk the bug, or grab the part straight off its back.
   Bugs squeak, charge at your shins, then run off giggling. Bonk them first. Big bugs take two bonks; huge ones (from partway through the office on) take three and knock you flat.
4. **Box it** when the bench says READY, then slam (or throw) the box on SHIP IT.
5. **Pay rent** when the day ends. Below zero, the level starts over.

Fast deliveries and streaks earn bigger tips. New orders stop 50 seconds before closing. Ship the last one after that and the day ends early, with $20 for every second left. Loose bugs cut your pay. Missed orders cost money.

Each day brings bigger orders, less patience and more disasters. Levels start with different parts, and some add new ones partway through. More players means more orders at once and a higher rent.

Desks wear out as you use them. Below 70% reliability they can crash, rarely in the first three days of a level, more on day 4 and a lot on day 5. A crash freezes whatever is compiling there. Carry the wrench over and hold E for 4 seconds to fix or service a desk. They recover a little overnight, and the shop tells you how they will be in the morning. When the power goes out, open the breaker box and connect the matching wires.

## Dares

Before each day the team is offered three dares and can take one, or none. A dare makes the whole day harder and sillier, and every game shipped that day pays extra (15% to 40%). For day 1, press C before the level starts. After that they are on the results screen. Anyone can pick or change it. The list is `DARES` in `public/shared.js`.

## Changing things

| What | Where |
| --- | --- |
| Levels: layouts, traps, starting money, and `heat` (how hard each of the 5 days is) | `public/levels.js` |
| Difficulty formulas (`RULES`), parts, upgrades, wardrobe names | `public/shared.js` |
| Game titles, reviews, event text | `server/content.js` |
| Orders, benches, disasters, pay | `server/room.js` |
| First game for each desk, and the `GAMES` list that picks one | `public/js/minigames.js` |
| More desk games: code, art, sound | `public/js/minigames2.js` |
| More desk games: hype, design, QA | `public/js/minigames3.js` |
| The fourth game for every desk: prompts, tracing, piano, chant, platformer, dodging | `public/js/minigames4.js` |
| Pictures to paint at the art desk | `public/js/pictures.js` |
| The breaker box wires | `public/js/wiring.js` |
| Blob physics for the design desk | `public/js/blobs.js` |
| Characters, hats, mustaches | `public/js/avatar.js` |
| Desks, benches, monitor, upgrades | `public/js/world.js` |
| Look of each level, the view outside, trap models | `public/js/places.js` |

To make a level easier, lower its five `heat` numbers or raise its `money`. After moving things around, run `node test/levels.js` to check that every desk and bench can still be reached.

`npm test` plays every level with simulated teams and prints how often each team beats it. It takes several minutes.

## Known limits

- Restarting the server loses the level in progress, but not the levels already beaten.
- Voice is a direct link between players. Some strict networks block it, and fixing that needs a paid relay (TURN) server.
- No phone or gamepad controls.

Fonts: Lilita One and Figtree (SIL Open Font License). 3D: three.js (MIT).
