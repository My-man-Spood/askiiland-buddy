// ==UserScript==
// @name         Askiiland Buddy
// @namespace    askiiland-buddy
// @version      3.5.1
// @description  XP/hour and time to next level, right-click menus, and a layout for phones
// @match        https://*.trycloudflare.com/*
// @updateURL    https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/askiiland-buddy.user.js
// @downloadURL  https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/askiiland-buddy.user.js
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==

// Each feature is self-contained, so one breaking doesn't stop the others.
// The exceptions are the stack caps, patch notes, skill icons, item, terminal and
// settings helpers, and notifications, which are shared.

// ===== Stack caps: EDIT HERE when the game changes them =====

// The game doesn't send these, they come from its patch notes (up to v0.5.0).
// First match wins. Match by name, or by the game's item tag, for example:
//   { tag: 'armor', cap: 5 },    cap: null means never full
const STACK_CAPS = [
  { name: /^blank glyph$/i, cap: 50 },
  { name: /^(wind|ember|tide|stone|void|astral) glyph$/i, cap: 10_000 },
  { name: /\bglyph$/i, cap: 100 }, // any other glyph: a guess
  { name: /\bsnowflakes?$/i, cap: 10_000 },
  { name: /^surge crystal$/i, cap: 1_000 },
  { name: /^ectoplasm$/i, cap: 25 },
  { name: /\bscroll\b|^waypoint\b/i, cap: 100 },
  { name: /\b(whetstone|lure|pick oil|axe wax|lantern|cocoa)$/i, cap: 100 }, // not "lure base"
  { name: /\b(elixir|tonic|draught|overdrive)\b/i, cap: 100 },
];
const DEFAULT_STACK_CAP = 10; // everything else, gear included

function stackCap(name) {
  const tags = itemTags(name) ?? [];
  const rule = STACK_CAPS.find((c) => (c.name ? c.name.test(name) : tags.includes(c.tag)));
  return rule ? rule.cap : DEFAULT_STACK_CAP;
}

// Up to one stack, out of how many there are.
function upToStack(name, have) {
  // You may have a bigger stack than our number, if that's out of date.
  const biggest = Math.max(0, ...currentState.player.inventory.map((item) => (item.name === name ? item.qty : 0)));
  return Math.min(have, Math.max(stackCap(name) ?? Infinity, biggest));
}

// How many more of an item fit in the bag as it is now: free slots, plus room on
// the stacks you have.
function roomFor(name) {
  const { inventory, maxSlots } = currentState.player;
  const cap = stackCap(name) ?? Infinity;
  const free = Math.max(0, maxSlots - inventory.length);
  const onStacks = inventory.reduce((sum, item) => sum + (item.name === name ? Math.max(0, cap - item.qty) : 0), 0);
  return onStacks + (free ? free * cap : 0);
}

// ===== Buddy patch notes =====

// Newest first. The top version must match @version above.
const BUDDY_NOTES = [
  {
    version: '3.5.1',
    date: '2026-12-28',
    title: 'Fine Print',
    changes: [
      'Bigger, brighter text in the bag\'s Quest tab.',
      'With a theme on, the bag\'s Scrolls tab is no longer cut off on computers.',
    ],
  },
  {
    version: '3.5.0',
    date: '2026-12-27',
    title: 'Quick Deposit',
    changes: [
      'Wherever there is a bank, your bag gets two big tabs: Bag and Bank. In the bag, every item has buttons to deposit 1, X (any amount), S (up to a stack), and A (all) when your stacks are collapsed.',
      'The Bank tab lists what you have stored, with a search and the same buttons to withdraw as much as fits. Full bank opens the game\'s own window.',
      'Talking to someone opens in the middle of the screen, with bigger text and more room to grow.',
      'Everywhere you pick an amount, it\'s now 1, X, Stack or All: the bank, the market and the right-click menus. Stack is up to one full stack, or a stack of what you make when crafting. It replaces 5 and 10.',
    ],
  },
  {
    version: '3.4.0',
    date: '2026-12-27',
    title: 'Small Talk',
    changes: [
      'Works with the game\'s v0.6.1.',
      'The people around you are back in the quick bar and Adventure, now by their full name. Right-click them, or hold them on a phone, for the game\'s shortcuts, like barter.',
      'On phones, talking to someone opens over the bottom of the screen, on any tab, with choices big enough to tap.',
      'Teleporting also finds the scrolls in your scroll case: the teleport menu, the zones on the map and the right-click menus. Those in your bag go first.',
      'Quest puzzles show up at the top of Adventure on phones.',
      'The Inspect button in Adventure has a magnifying glass.',
      'The market has the bank\'s buttons: BUY 5, BUY 1, X for any amount, and ALL for as many as you can carry and pay for. BUY 5 only shows when there are more than 5.',
      'Clicking a zone on the map always takes you there, also when you have a scroll for it. To teleport, right-click it, or hold it on a phone: that choice is purple. You can turn this off in the options, under Always travel on left click.',
      'Ghosts: the game\'s ghost debuff now tells you how to come back when you click it. Once it runs out, a ghost that says you are ready to revive stays with your buffs for as long as you are dead.',
      'The quick bar and Adventure have a button to resurrect at the Sunlit Well and in the tavern, where it is greyed out until the 10 minutes are up.',
      'The quest log is now the game\'s own, as it has tabs too. It opens on your ongoing quests, followed by those not started and those done. It also takes the full height of the screen, on every tab. On phones, the list is at the top and the quest you pick below it, half and half, and the clues scroll.',
      'With all skills shown in the crafting window, a skill no longer disappears when you fold all of its categories.',
    ],
  },
  {
    version: '3.3.0',
    date: '2026-12-27',
    title: 'Archaeology',
    changes: [
      'In a sandstorm, the button to dig for relics counts down until you can dig again. The first time, press it once more after digging: the game then says how long the wait is, and the button remembers it.',
      'On phones, Adventure starts with the crafting stations: the anvil, hearth and alembic, greyed out when the place doesn\'t have them. Press one to see its recipes. A kiln or crucible shows up where there is one.',
      'The button to brew elixirs is gone from the quick bar and Adventure, as it only opened the crafting window. Same for the kiln button in Adventure.',
      'In Adventure, everything to gather or fight has the icon of its skill again.',
      'Alchemy and farming have a seedling as their icon.',
    ],
  },
  {
    version: '3.2.2',
    date: '2026-12-27',
    title: 'Room for More',
    changes: [
      'On phones, new boxes the game adds for special rooms, like the ones for the garden and the wells, will show up in Adventure by themselves.',
    ],
  },
  {
    version: '3.2.1',
    date: '2026-12-27',
    title: 'Clockwise',
    changes: [
      'On phones, the rings around your buffs now empty clockwise.',
      'The menu on phones has the game\'s icons again: the star for buffs, the cog for options and the ladybug for bugs.',
    ],
  },
  {
    version: '3.2.0',
    date: '2026-12-27',
    title: 'Closer Look',
    changes: [
      'On phones, long answers open in a window of their own: inspecting a place, analyzing an item, and so on. Inspect no longer opens the console. Short answers still pop up at the bottom.',
      'The Bag button on phones shows how many slots you\'ve used, in red when it\'s full.',
      'The progress bar on phones moves quickly to where you are, instead of trailing a second behind. When you finish something it fills up, clears, and climbs to what carried over. While walking it runs steadily until you arrive.',
    ],
  },
  {
    version: '3.1.0',
    date: '2026-12-27',
    title: 'Look Around',
    changes: [
      'An Inspect button for the place you\'re in, everywhere: next to Stop on a computer, and under Places on a phone.',
      'Clicking grab while you\'re walking somewhere asks first, as it cancels your trip.',
      'On phones, tap the messages at the bottom to open them up: everything so far, in full, with a box to type commands. Inspect opens it for you. Scroll up to read and new messages won\'t pull you back down.',
      'The bank opens with an empty search, instead of what you last looked for.',
      'Quests moved out of the phone\'s menu, next to Map, Notes and Teleport.',
    ],
  },
  {
    version: '3.0.0',
    date: '2026-12-27',
    title: 'Pocket Edition',
    changes: [
      'A new layout for phones and small windows. The Adventure tab has everything you can do on one screen, sorted under Gather, Fight, Places, People, Food, Buffs and so on. A category with nothing in it isn\'t there.',
      'Your health, the time of day and your buffs stay at the top of every tab, and a little house in front of the name of the place you recall to. Buffs are circles that run down and turn red in the last minute: tap one to see the time left and renew it.',
      'What you\'re doing has its own bar on every tab, with your roll and bonuses, XP per hour and a Stop button, or Resume for the last thing you gathered or fought.',
      'Players, on the People line, opens a list of everyone here and what they\'re doing. Tap someone to trade and so on.',
      'Cook, Smelt and Smith show up next to a fire or anvil, with the items you can use there.',
      'Map, Notes and Teleport are always at hand at the bottom. The map replaces the direction buttons: tap a place to go there. Purple places can also be reached with a scroll.',
      'Your last command and the latest messages are at the bottom, instead of in popups. New messages push the older ones up until they fade out. Conversations and anything too long to fit there still pop up.',
      'Tap an item in your bag for everything you can do with it. The terminal, chat and everything else are in the menu at the bottom right, with a dot when someone says something.',
      'It takes the place of the Player, Terminal and Location tabs. The layout on a computer is the same as ever.',
      'Logs have a Fletch menu, on every screen: rods and bows, by 1, 5, 10, X or all.',
    ],
  },
  {
    version: '2.20.1',
    date: '2026-12-27',
    title: 'Room to Cook',
    changes: ['All for cooking, smelting and smithing counts the slots that free up on the way, so it no longer stops at 10 with one free slot.'],
  },
  {
    version: '2.20.0',
    date: '2026-12-27',
    title: 'Craft X',
    changes: [
      'The crafting window has an X button to craft any amount.',
      'It also opens on all skills from an anvil or fire now, with no skill selected.',
      'Back from the background and disconnected? Buddy reconnects by itself, without refreshing the page. If you lose the connection any other way, a Reconnect button appears at the top.',
      'The teleport button is a deeper purple.',
      'Removed Inspect from the right-click menu of items, as the game\'s Analyze is right there.',
    ],
  },
  {
    version: '2.19.0',
    date: '2026-12-27',
    title: 'One Menu',
    changes: [
      'Buddy\'s right-click options are now part of the game\'s own menu (v0.5.4), instead of a second menu on top of it.',
      'Smith, Smelt, Cook, Give, Offer, Deposit and Drop keep their amounts, next to the game\'s Analyze, Check Market Price, Quick-List and notepad options.',
      'Drop and Offer all still ask first, and Withdraw ALL takes what fits. Withdraw X... is new there.',
      'Right-click monsters, nodes and people in the quick actions bar for the game\'s options: gather 5, queue next...',
      'The crafting window can show all skills at once: click the selected skill again to turn it off. It opens that way from the Craft button at the top, while anvils and fires still open on their own skill.',
      'Craft... searches all skills too.',
      'The whetstone reminder is now for every buff that comes from an item: pick oils, axe waxes, lures, cocoa, lanterns, scrolls, elixirs and food. Each gets its own notification, and a click uses the right item.',
      'Buddy remembers which item gave you a buff, for the ones it can\'t tell by name.',
      'Reminders work again, now that the game redraws its lists less often.',
      'Right-click a bar to smith sickles or pick oils. One bar makes three oils, like whetstones.',
      'Solarite and heliosite bars no longer offer whetstones, as those don\'t exist.',
    ],
  },
  {
    version: '2.18.0',
    date: '2026-12-27',
    title: 'Quest Helper',
    changes: [
      'Ready for the game\'s new crafting window and bank (v0.5.3). Its crafting search, filters and favorites replace Buddy\'s, and the tabs work again.',
      'Right-click an item and pick Craft... to look it up there, in the skill that uses it most.',
      'The new bank has the X button, and withdrawing ALL still takes what fits.',
      'The quest journal has tabs for active and completed quests, and opens on the active ones.',
      'Each quest shows just its name and reward. Click it for its clues.',
      'Right-click an item to give it to someone in the room: Give, who, then how many.',
      'The map button next to the d-pad opens the world map window, on any tab.',
      'A notepad button at the top left of the d-pad, on any tab. The notepad opens above the bar instead of over it.',
      'Select text in the terminal and right-click it to add it to your notepad.',
      'New item colors: pink for charms, and blue for weapons, armor and tools.',
      'Ores and bars, logs, fish and food, and alchemy items have the bank\'s colors everywhere.',
      'Everything now works with the game\'s Console Timestamps option on: the teleport effect, the map\'s purple zones and right-click travel, and notifications on small screens.',
    ],
  },
  {
    version: '2.17.0',
    date: '2026-12-26',
    title: 'Alchemy & Farming',
    changes: [
      'The new Alch/Farm skill has its icon.',
      'On the map, the recall scroll now follows the town you bound it to.',
      'A compass button next to the d-pad opens the quest log.',
      'Buddy\'s settings moved to a tab in the game\'s new options window, so the cog is gone.',
      'Brew Elixirs opens the crafting window with the alchemy filter on.',
      'Updated stack sizes for glyphs, scrolls, whetstones, lures, oils, waxes, elixirs, surge crystals, snowflakes and ectoplasm. All and the yellow full-stack counts use them.',
    ],
  },
  {
    version: '2.16.0',
    date: '2026-12-24',
    title: 'Every Room Action',
    changes: [
      'The quick actions bar now has everything from the game\'s own room buttons: monsters, events, surges, barter, the ferry and crafting.',
      'Click an item in the inventory to use, eat, equip or burn it. The line below says what a click will do. On a phone, tap once to select and again to do it.',
      'The buttons on each item are gone, and inspect is in the right-click menu.',
      'The quick actions bar has your food too, and anything else you can use.',
      'Recall and waypoint scrolls moved to a new teleport menu, next to the d-pad.',
      'A map button next to the d-pad shows the world map in the terminal.',
      'The skills can be collapsed too: just the icon, progress bar and level on one line each, plus the XP per hour of the one you are training.',
      'Items have their colors in the bank, the market and your stall too.',
      'Smelting or smithing All now makes as many as you have the ingredients and bag space for, instead of failing.',
      'Right-click raw fish to cook it: 1, 5, 10, any amount or All.',
      'Withdrawing ALL from the bank takes as many as fit in your bag, instead of failing.',
      'The bank has an X button to withdraw or deposit any amount, and its buttons now line up.',
      'The crafting window has a search field, for items or ingredients, and its tabs are now filters you can combine.',
      'Craft\u2026 in the right-click menu of an item opens that window with the item searched for.',
      'On the map, zones you have a waypoint or recall scroll for are purple, and right-clicking them offers to teleport.',
      'Using a recall or waypoint scroll clears the terminal first, so you arrive to a clean one.',
      'New settings window, behind the cog above the terminal. Choose the teleportation effect (none, name only or animated), and whether teleporting clears the terminal.',
      'The whetstone reminder knows aetherium and celestite whetstones.',
      'The right-click menu can eat, burn, use or equip anything the game has a button for, cloaks included.',
      'Fixed: the inventory no longer gets squeezed out in short windows.',
      'Fixed: the right column is no longer cut off in narrower windows.',
    ],
  },
  {
    version: '2.15.0',
    date: '2026-12-24',
    title: 'Quick Actions, Buff Reminders & Teleports',
    changes: [
      'Quick actions bar at the bottom of the screen, on every tab: stop, gather any node in the room, and move with a d-pad.',
      'The bar also has a button for each usable item in your bag, and the market, bank and stall buttons in the plaza.',
      'Whetstone reminder: with 30 seconds left on the buff, the screen flashes cyan and a notification lets you renew it with one click.',
      'Teleporting with a scroll of recall or waypoint plays a purple swirl and shows the name of the place.',
      'The gold event notification fills up to show how long you have left to grab it.',
      'Setting out on a trip also shows a travel notification that fills up.',
      'With the inventory collapsed, a count only turns yellow when every stack is full and your bag has no free slot.',
      'Fixed: full stacks of armor, weapons and tools now turn yellow too.',
    ],
  },
  {
    version: '2.14.0',
    date: '2026-12-24',
    title: 'Inventory Overhaul, Smelting & Smithing',
    changes: [
      'Inventory: sorted by name, with the biggest stacks first.',
      'Inventory: a collapse button combines stacks of the same item into one row.',
      'Inventory: item colors. Purple scrolls, cyan whetstones and glowing white glyphs.',
      'Inventory: the count turns yellow when a stack is full.',
      'Inventory: rows flash green when you gain items and red when you lose some.',
      'Right-click an ore to smelt it into bars.',
      'Right-click a bar to smith a sword, axe, pickaxe, armor or whetstones. The menu shows the bars needed.',
      'Whatever you right-click stays highlighted while its menu is open.',
      'Click an unlock in the skill guide to inspect it.',
      'Travel notifications fill up as you get closer.',
    ],
  },
  {
    version: '2.13.0',
    date: '2026-12-24',
    title: 'Submenus, New Notifications & Patch Notes',
    changes: [
      'Right-click submenus: Drop, Offer and Deposit now open to 1, 5, 10, X... and All.',
      'Use added to the right-click menu of whetstones and other buff items.',
      'Notifications moved to the bottom center: they rise in, then rise and fade away.',
      'Spark events show a gold notification. Click it to `grab`.',
      'Shorter gathering and crafting notifications: +2 mithril ore. +155 ⛏️ XP',
      'Icons in the skills list.',
      'The welcome message shows which Buddy version you are using.',
      'This patch notes tab.',
    ],
  },
  {
    version: '2.12.1',
    date: '2026-12-24',
    title: 'First Public Release',
    changes: [
      'XP per hour and time to next level under the skill you are training.',
      'Right-click menus on items, equipment, players, NPCs, nodes, foes and map exits.',
      'Right-click a zone in the `map` output to travel there.',
      'Offer items from the right-click menu at the Sunlit Well and Astral Well.',
      'Drop all and Offer all ask first, with a "don\'t ask me again" checkbox.',
      'Small screens show one panel at a time, with tabs to switch between them.',
      'Terminal messages pop up as notifications while you are on another tab.',
      'The screen flashes white when a spark event starts.',
    ],
  },
];

// ===== Skill icon lookup =====

// Matched against the skill's name, e.g. "Fish/Cook".
const SKILL_ICONS = [
  [/fish/i, '🎣'],
  [/mining|mine/i, '⛏️'],
  [/wood/i, '🪓'],
  [/combat/i, '⚔️'],
  [/glyph/i, '🔮'],
  [/alch|farm/i, '🌱'],
];
const skillIcon = (name) => SKILL_ICONS.find(([re]) => re.test(name))?.[1];

// ===== Item tag lookup =====

// The game's own tags for an item in your bag, bank, stall or the market, or undefined if they can't be read.
function itemTags(name) {
  const state = typeof currentState === 'undefined' ? null : currentState;
  const { player, room } = state ?? {};
  return [player?.inventory, player?.bank, player?.myShop?.items, room?.marketListings]
    .flatMap((items) => items ?? []).find((it) => it.name === name && it.tags)?.tags;
}

// What the game's own button for an item does: 'use', 'equip', 'eat', 'burn', or null.
// undefined if the game doesn't say.
function itemAction(name) {
  const inventory = typeof currentState === 'undefined' ? null : currentState?.player?.inventory;
  const item = inventory?.find((i) => i.name === name);
  if (!item || !inventory.some((i) => i.actionType)) return undefined;
  return item.reqLocked ? null : item.actionType ?? null; // reqLocked: level too low to equip
}

// A zone row from the "map" command: " @ Old Quarry     Lv 1-5     ( 2p)  E→PLAZA ..."
const MAP_ROW_RE = /^\s*(?:@\s*)?(\S.*?)\s{2,}.*\(\s*\d+p\)/;

// Where the scroll of recall takes you: the town you bound it to, or else the plaza.
// Only the town's id is sent, so its name comes from the game's world map.
function recallZone() {
  const { player, room } = currentState;
  const id = player.homeTown || 'plaza';
  const name = room?.worldAtlas?.tiles?.find((tile) => tile.id === id)?.name;
  return (name ?? (id === 'plaza' ? 'Askiiland Plaza' : '')).toLowerCase();
}

// Scrolls that take you somewhere. Waypoints are named after their zone: "waypoint: obsidian depths".
const TELEPORTS = [/^scroll of recall$/i, /^(?:scroll of )?waypoint\b/i];

// All of them, in your bag or in the scroll case a quest gives: [{ name, qty }], in lower case.
function teleportScrolls() {
  const player = typeof currentState === 'undefined' ? null : currentState?.player;
  const found = new Map();
  for (const { name, qty } of [...player?.inventory ?? [], ...inScrollCase(player)]) {
    const key = name.toLowerCase();
    if (qty > 0 && TELEPORTS.some((re) => re.test(name))) found.set(key, (found.get(key) ?? 0) + qty);
  }
  return [...found].map(([name, qty]) => ({ name, qty })).sort((a, b) => a.name.localeCompare(b.name)); // "scroll..." first
}

const inScrollCase = (player) => (player?.hasScrollCase && typeof window.sendScrollCaseAction === 'function' ? player.scrollCase ?? [] : []);

// From the bag first, which frees up a slot.
function useTeleport(name) {
  const { player } = currentState;
  const stored = inScrollCase(player).find((item) => item.name.toLowerCase() === name && item.qty > 0);
  if (stored && !player.inventory.some((item) => item.name.toLowerCase() === name)) window.sendScrollCaseAction('use', stored.itemId);
  else document.dispatchEvent(new CustomEvent('buddy:send', { detail: `use ${name}` }));
}

// Your scrolls that go to a zone: [{ name, kind, qty }], kind being "waypoint" or "recall".
function teleportsTo(zone) {
  if (typeof currentState === 'undefined' || !currentState?.player) return [];
  const key = zone.toLowerCase();
  const kinds = { [`waypoint: ${key}`]: 'waypoint', ...(key === recallZone() ? { 'scroll of recall': 'recall' } : {}) };
  return teleportScrolls().filter(({ name }) => kinds[name]).map((scroll) => ({ ...scroll, kind: kinds[scroll.name] }))
    .sort((a, b) => (a.kind === 'recall') - (b.kind === 'recall'));
}

// Losing a fight turns you into a ghost. For the first 10 minutes there's a debuff, and only the Sunlit Well
// brings you back. After that the tavern does too, but nothing says you're still dead, except the mark by
// your name in the list of players.
function isGhost() {
  const { player, room } = currentState ?? {};
  return Boolean(player?.isGhost || room?.players?.find((p) => p.username === player?.username)?.isGhost);
}
const isGhostDebuff = ({ id, label }) => /ghost|spirit|spectral|ethereal|tether|\bdead\b|\bdeath\b|\u2620/i.test(`${id} ${label}`) && isGhost();
// Seconds left, which may only be in its name: "Ghost (9:12)".
function secondsLeft({ remSec, label }) {
  const [, min, sec] = label.match(/(\d+):(\d\d)\b/) ?? [];
  return remSec ?? (min ? min * 60 + Number(sec) : 0);
}
// Only while it's running: the game can leave it in the list after that.
const ghostDebuff = () => currentState.player.buffs?.find((b) => isGhostDebuff(b) && secondsLeft(b) > 0);

function debuffTime() {
  const debuff = ghostDebuff();
  const sec = debuff ? secondsLeft(debuff) : 0;
  return sec ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '';
}

// By the game's own message for when you die.
function ghostTip() {
  const debuff = ghostDebuff();
  const how = debuff ? `You are dead! Revive early at the Sunlit Well, or wait ${debuffTime()} to revive at the tavern (The Cozy Tankard).`
    : 'Ready to revive! You are still dead: go to the tavern (The Cozy Tankard) or the Sunlit Well.';
  return `${how} Only ghosts can harvest ectoplasm: gather wisp in the Ruins, Crypts or Sanctum.`;
}

const atSunlitWell = ({ player, room }) => /\bsunlit well\b/i.test(`${room.id.replace(/_/g, ' ')} ${room.name} ${player.well?.inWell ? player.well.wellName : ''}`);
const canRevive = () => isGhost() && (atSunlitWell(currentState) || /tavern|tankard/i.test(`${currentState.room.id} ${currentState.room.name}`));

// In the tavern, the button to resurrect is off until the game's debuff has run out.
function labelRevive() {
  const tooEarly = isGhost() && !atSunlitWell(currentState) && Boolean(ghostDebuff());
  const wait = tooEarly ? debuffTime() : '';
  for (const btn of document.querySelectorAll('#buddy-quick button.revive')) {
    const text = `\u{1F47B} ${btn.closest('#buddy-play') ? 'Resurrect' : 'resurrect'}${wait ? ` (wait ${wait})` : ''}`;
    if (btn.textContent !== text) btn.textContent = text;
    btn.setAttribute('aria-disabled', tooEarly);
    btn.tabIndex = tooEarly ? -1 : 0;
  }
}

// Items with one of these tags can be used. buff: whetstones, lures
const USE_TAGS = ['scroll', 'buff'];

// Things you wear or wield. Not all of it is known to have one of these tags, so the names count too.
const GEAR_TAGS = ['weapon', 'armor', 'tool', 'cloak'];
const GEAR_RE = /\b(\w*sword|\w*axe|\w*blade|rod|bow|sickle|scepter|dagger|armou?r|cloak|mantle|helm|helmet|shield|\w*mail|platebody|platelegs|boots|gloves)$/i;
const isCharm = (name) => /\b(charm|hearthstone|glyphfinder|tidecaller)\b/i.test(name) || Boolean(itemTags(name)?.includes('charm'));
const isGear = (name) => GEAR_RE.test(name) || GEAR_TAGS.some((tag) => itemTags(name)?.includes(tag));

// By tag, or by name if the tags can't be read.
const hasTag = (tag, re) => (name) => itemTags(name)?.includes(tag) ?? re.test(name);

// The same groups as the game's bank: by tag, or by a word in the name.
const inGroup = (tags, re) => (name) => re.test(name) || tags.some((tag) => itemTags(name)?.includes(tag));

// [which items, color, glow]. First match wins.
const ITEM_COLORS = [
  [isCharm, '#ff8ac4'],                                  // pink
  [hasTag('scroll', /\bscroll\b/i), '#d0a2f7'],          // purple
  [hasTag('buff', /\b(whetstone|lure)\b/i), '#5fe3f0'],  // cyan
  [hasTag('glyph', /\bglyph\b/i), '#fff', '0 0 1px silver'], // white with a silver glow
  [isGear, '#7fa8ff'],                                   // blue
  // The game's own colors in the bank, for the bag, market and stall to match.
  [inGroup(['ore', 'bar'], /\b(ore|bar)$/i), '#f0be8e'],         // pale orange
  [inGroup(['log', 'fish', 'food'], /\blog$/i), '#b2ecc0'],      // pale green
  [inGroup(['seed', 'herb', 'elixir'], /\b(seeds?|elixir|vial|ash)\b/i), '#96f0d8'], // mint
];
function paintItem(el, name) {
  const match = ITEM_COLORS.find(([matches]) => matches(name));
  if (!match) return;
  el.style.color = match[1];
  el.style.textShadow = match[2] ?? '';
}

// Name and stack size of an inventory row. The size is remembered on the row, as
// collapsing replaces the number shown.
function readInvRow(row) {
  const name = row.querySelector('span')?.textContent.replace(/^·\s*/, '').trim() ?? '';
  row.dataset.qty ??= row.querySelector('.inv-qty')?.textContent.match(/\d+/)?.[0] ?? 0;
  return { row, name, qty: Number(row.dataset.qty) };
}

// ===== "How many?" =====

// Asks for a number, then calls onOk with it. max is only shown as a hint.
function askHowMany(question, okLabel, max, onOk) {
  if (!document.getElementById('buddy-amount-style')) {
    const style = document.createElement('style');
    style.id = 'buddy-amount-style';
    style.textContent = `
    .buddy-amount p { margin-top: 0; }
    .buddy-amount input { box-sizing: border-box; width: 100%; margin-bottom: 14px; padding: 7px 10px;
      border: 1px solid #3c7a50; background: #060a08; color: #6cf08b; font: inherit; }
    .buddy-amount .yes { border-color: #6cf08b; color: #6cf08b; }`;
    document.head.append(style);
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'buddy-confirm buddy-amount';
  dialog.innerHTML = `
    <form>
      <p></p>
      <input type="number" inputmode="numeric" min="1" step="1" required autofocus>
      <div><button type="button" class="no">Cancel</button><button type="submit" class="yes"></button></div>
    </form>`;
  const input = dialog.querySelector('input');
  dialog.querySelector('p').textContent = question;
  dialog.querySelector('.yes').textContent = okLabel;
  input.placeholder = `up to ${max}`;
  input.setAttribute('aria-label', 'Amount');
  const dismiss = () => { dialog.close(); dialog.remove(); };
  dialog.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Number(input.value);
    dismiss();
    onOk(amount);
  });
  dialog.querySelector('.no').addEventListener('click', dismiss);
  dialog.addEventListener('keydown', (e) => e.stopPropagation()); // Esc closes only this, not the window behind it
  dialog.addEventListener('cancel', dismiss); // Esc
  document.body.append(dialog);
  dialog.showModal();
}

// ===== Recipes =====

// The game's own list: [{ name, outputQty, outputDesc, inputs: [{ name, qty }] }], or null until it's there.
let buddyRecipes = null;
fetch('/recipes.json').then((res) => res.json()).then((list) => { buddyRecipes = list; }).catch(() => {});

// ===== Reading the terminal =====

// The time in front of a terminal line, if the game's Console Timestamps option is on.
const lineTime = (line) => line.querySelector(':scope > .log-time');

// What a terminal line says, without that time.
const lineText = (line) => line.textContent.slice(lineTime(line)?.textContent.length ?? 0);

// ===== Saved settings =====

const buddySettings = {
  KEY: 'askiiland-buddy', // { skipConfirm: { drop: true }, collapsed: true, skillsCollapsed: true, teleportEffect: 'name' }
  load() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) ?? {}; } catch { return {}; }
  },
  save(changes) {
    try { localStorage.setItem(this.KEY, JSON.stringify({ ...this.load(), ...changes })); } catch { /* storage blocked */ }
  },
};

// What's in Buddy's tab of the options window. initial: what it is until you change it.
// With choices ([value, label]) you pick one of them; without, it's on or off.
const SETTINGS = [
  { key: 'teleportEffect', initial: 'animated', label: 'Teleportation effect',
    about: 'What you see when a scroll teleports you.',
    choices: [['none', 'None'], ['name', 'Name only'], ['animated', 'Animated']] },
  { key: 'clearOnTeleport', initial: true, label: 'Clear terminal when teleporting',
    about: 'Empties the terminal just before you use a recall or waypoint scroll.' },
  { key: 'clickTravels', initial: true, label: 'Always travel on left click',
    about: 'Clicking a zone on the map takes you there right away. To teleport, right-click it, or hold it on a phone. Turn this off to choose each time you have a scroll for the zone.' },
];

function settingValue(key) {
  const { initial, choices } = SETTINGS.find((setting) => setting.key === key);
  const saved = buddySettings.load()[key];
  const valid = choices ? choices.some(([value]) => value === saved) : typeof saved === 'boolean';
  return valid ? saved : initial;
}

// ===== Small screens =====

// 980px is where the game itself switches to its small layout.
const smallScreen = matchMedia('(max-width: 980px)');

// Filled in by the features below, for the phone layout.
let buddyTrip = null;            // { to, start, ms } while you're walking
let buddyXpRate = () => '';      // "1,240 XP/h" for what you're training
let buddyMakes = () => [];       // what you can make from an item here: [{ kind: 'Cook', actions }]
let buddyMessage = null;         // shows a message on the phone layout's console

// ===== Tabs in one of the game's windows: "Askiiland" and "askiiland-buddy" =====

function addBuddyTab(gameBody, buddyBody) {
  const tabs = [['Askiiland', gameBody], ['askiiland-buddy', buddyBody]].map(([label, body]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-pill';
    btn.textContent = `[${label}]`;
    btn.addEventListener('click', () => select(body));
    return { btn, body };
  });
  function select(body) {
    for (const tab of tabs) {
      tab.btn.classList.toggle('active', tab.body === body);
      tab.body.classList.toggle('hidden', tab.body !== body);
    }
  }
  const row = document.createElement('div');
  row.className = 'tag-row';
  row.append(...tabs.map((tab) => tab.btn));
  const controls = document.createElement('div');
  controls.className = 'modal-controls';
  controls.append(row);
  gameBody.before(controls);
  gameBody.after(buddyBody);
  select(gameBody);
}

// ===== Buddy's settings, in a tab of the game's options window =====

(function settingsTab() {
  'use strict';

  const gameBody = document.getElementById('options-body');
  if (!gameBody) return;

  const style = document.createElement('style');
  style.textContent = `
    #buddy-options .opt-row:has(.choices) { flex-wrap: wrap; cursor: default; }
    #buddy-options .choices { display: flex; flex: 1 0 100%; gap: 6px; }
    #buddy-options .choices label { position: relative; flex: 1; padding: 5px 4px; border: 1px solid var(--border);
      color: var(--muted); text-align: center; cursor: pointer; }
    #buddy-options .choices label:hover { border-color: var(--border-bright); color: var(--text); }
    #buddy-options .choices input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
    #buddy-options .choices label:has(:checked) { border-color: var(--green); background: rgba(108, 240, 139, .12);
      color: var(--green); font-weight: 700; }
    #buddy-options .choices label:has(:focus-visible) { outline: 1px solid var(--green); outline-offset: 2px; }`;
  document.head.append(style);

  // Same markup as the game's own options, so it gets the same look.
  function makeRow(tag, { label, about }, control) {
    const row = document.createElement(tag);
    row.className = 'opt-row';
    const text = document.createElement('div');
    const name = document.createElement('b');
    name.textContent = label;
    const note = document.createElement('div');
    note.className = 'muted';
    note.textContent = about;
    text.append(name, note);
    row.append(text, control);
    return row;
  }

  function switchRow(setting) {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = settingValue(setting.key);
    input.addEventListener('change', () => buddySettings.save({ [setting.key]: input.checked }));
    return makeRow('label', setting, input);
  }

  // Radio buttons, so the browser keeps just one on.
  function choiceRow(setting) {
    const group = document.createElement('div');
    group.className = 'choices';
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', setting.label);
    for (const [value, name] of setting.choices) {
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `buddy-${setting.key}`;
      input.value = value;
      input.checked = value === settingValue(setting.key);
      input.addEventListener('change', () => buddySettings.save({ [setting.key]: value }));
      const button = document.createElement('label');
      button.append(input, name);
      group.append(button);
    }
    return makeRow('div', setting, group);
  }

  const body = document.createElement('div');
  body.id = 'buddy-options';
  body.className = 'modal-body options-grid';
  body.append(...SETTINGS.map((setting) => (setting.choices ? choiceRow : switchRow)(setting)));
  addBuddyTab(gameBody, body);
})();

// ===== "collapse" button: a small pill, filled while it's on =====

function collapseButton(title, on, onToggle) {
  if (!document.getElementById('buddy-pill-style')) {
    const style = document.createElement('style');
    style.id = 'buddy-pill-style';
    style.textContent = `
      .buddy-pill { --pill: #4fae69; flex: none; padding: 0 5px; border: 1px solid var(--pill); border-radius: 5px;
        background: none; color: var(--pill); font: inherit; font-size: 11.5px; line-height: 1.4; letter-spacing: normal;
        cursor: pointer; }
      .buddy-pill[aria-pressed="true"] { background: var(--pill); color: var(--bg); }`;
    document.head.append(style);
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'buddy-pill';
  button.textContent = 'collapse';
  button.title = title;
  button.setAttribute('aria-pressed', on);
  button.addEventListener('click', () => {
    on = !on;
    button.setAttribute('aria-pressed', on);
    onToggle(on);
  });
  return button;
}

// ===== Whole screen flash with a quick fade =====

function screenFlash(color) {
  const FADE_MS = 350;
  const el = document.createElement('div');
  el.className = 'buddy-flash';
  el.style.cssText = `position:fixed;inset:0;z-index:100000;background:${color};pointer-events:none;`;
  document.body.append(el);
  el.animate({ opacity: [1, 0] }, { duration: FADE_MS, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), FADE_MS);
}

// ===== Notifications: rise in at the bottom, rise and fade away =====

const buddyToasts = (function toasts() {
  'use strict';

  const app = document.getElementById('app');
  if (!app) return null;

  const MAX_TOASTS = 5;
  const FADE_MS = 300; // matches the CSS below

  const style = document.createElement('style');
  style.textContent = `
    /* Above the game's windows (50) and the command bar. Only the toasts take clicks. */
    #buddy-toasts { position: fixed; left: 0; right: 0; bottom: calc(82px + var(--buddy-bar, 0px)); z-index: 60; display: flex;
      flex-direction: column; align-items: center; gap: 6px; pointer-events: none; }
    @media (max-width: 980px) {
      #buddy-toasts { bottom: calc(68px + var(--buddy-bar, 0px)); } /* above the tab bar */
    }
    #buddy-toasts button { flex: none; display: flex; justify-content: space-between; gap: 10px;
      max-width: min(340px, 86vw); max-height: 30vh; overflow: hidden; padding: 8px 12px;
      border: 1px solid var(--border-bright); background: var(--panel); box-shadow: 0 2px 10px #000;
      color: var(--text); font: inherit; font-size: 12.5px; text-align: left; cursor: pointer;
      pointer-events: auto; animation: buddy-in .3s ease-out; }
    #buddy-toasts button.leaving { animation: buddy-out .3s ease-in forwards; pointer-events: none; }
    #buddy-toasts .log-line { margin: 0; min-width: 0; }
    #buddy-toasts .count { color: var(--muted); }
    #buddy-toasts .fill { position: absolute; inset: 0; background: rgba(108, 240, 139, .2);
      transform-origin: left; animation: buddy-fill linear both; }
    @keyframes buddy-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    /* Action: does something when clicked. Stays lowest so new toasts don't move it. */
    #buddy-toasts button.action { order: 2; display: block; position: relative; isolation: isolate; padding: 12px 18px;
      border: 2px solid rgb(var(--accent)); box-shadow: 0 0 18px rgba(var(--accent), .45); text-align: center; }
    #buddy-toasts .gold { --accent: 255, 200, 61; }
    #buddy-toasts .cyan { --accent: 95, 227, 240; }
    #buddy-toasts .action .fill { z-index: -1; background: rgba(var(--accent), .22); } /* behind the text */
    #buddy-toasts .action strong { display: block; margin-top: 6px; color: rgb(var(--accent)); text-decoration: underline; }
    @keyframes buddy-in { from { opacity: 0; transform: translateY(18px); } }
    @keyframes buddy-out { to { opacity: 0; transform: translateY(-18px); } }`;
  document.head.append(style);

  const box = document.createElement('div');
  box.id = 'buddy-toasts';
  box.addEventListener('mousedown', (e) => e.preventDefault()); // keep the cursor in the command box
  app.append(box);

  // Centre on the terminal column, or on the screen when that's hidden.
  function place() {
    const panel = app.querySelector('.col-center');
    const { left, right } = panel?.offsetWidth ? panel.getBoundingClientRect() : { left: 0, right: document.documentElement.clientWidth };
    box.style.left = `${left}px`;
    box.style.right = `${document.documentElement.clientWidth - right}px`;
  }
  window.addEventListener('resize', place);

  let newest = null; // last plain toast: { el, text, count, countEl, timer }

  function dismiss(toast) {
    clearTimeout(toast.timer);
    if (newest === toast) newest = null; // a repeat now starts a fresh toast
    toast.el.classList.add('leaving');
    setTimeout(() => toast.el.remove(), FADE_MS);
  }

  function restartTimer(toast, ms) {
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => dismiss(toast), ms);
  }

  function add(className, onClick, ...content) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.append(...content);
    const toast = { el, timer: 0 };
    el.addEventListener('click', () => { dismiss(toast); onClick?.(); });
    place();
    box.append(el);
    return toast;
  }

  // A plain message. className is the terminal line's, to keep its colour.
  // boldStart: how many characters to bold at the start.
  function show(text, className, boldStart = 0) {
    // Longer messages stay longer: 5 to 15 seconds.
    const ms = Math.min(15_000, Math.max(5000, text.length * 70));
    // The same message again bumps a counter instead of stacking.
    if (newest?.el.isConnected && newest.text === text) {
      newest.countEl.textContent = `x${++newest.count}`;
      restartTimer(newest, ms);
      return;
    }
    const message = document.createElement('span');
    message.className = className;
    if (boldStart) {
      const bold = document.createElement('strong');
      bold.textContent = text.slice(0, boldStart);
      message.append(bold);
    }
    message.append(text.slice(boldStart));
    const countEl = document.createElement('span');
    countEl.className = 'count';
    newest = Object.assign(add('plain', null, message, countEl), { text, count: 1, countEl });
    restartTimer(newest, ms);

    // Over the limit: drop the oldest at once, so a burst can't pile up.
    const active = box.querySelectorAll('.plain:not(.leaving)');
    if (active.length > MAX_TOASTS) active[0].remove();
  }

  function makeFill(ms, elapsed = 0) {
    const fill = document.createElement('span');
    fill.className = 'fill';
    fill.style.animationDuration = `${ms}ms`;
    fill.style.animationDelay = `${-elapsed}ms`;
    return fill;
  }

  // One that runs onClick. color: gold or cyan. Returns a function that closes it.
  // Fills up over fillMs, starting elapsed ms in, and closes after ms.
  function showAction(color, text, linkText, onClick, ms, fillMs, elapsed = 0) {
    const link = document.createElement('strong');
    link.textContent = linkText;
    const toast = add(`action ${color}`, onClick, makeFill(fillMs, elapsed), text, link);
    restartTimer(toast, ms);
    return () => dismiss(toast);
  }

  // Everything but the action ones.
  const clear = () => box.querySelectorAll('.plain').forEach((el) => el.remove());

  return { show, showAction, clear };
})();

// ===== XP per hour, under each skill =====

(function xpTracker() {
  'use strict';

  const log = document.getElementById('terminal-log');
  const skillsList = document.getElementById('skills-list');
  const activityBox = document.getElementById('activity-box');
  if (!log || !skillsList || !activityBox) return;

  const WINDOW_MS = 10 * 60_000; // the rate covers the last 10 minutes
  const IDLE_MS = 2 * 60_000;    // no XP for this long ends the session

  // "(+70 Mining/Smith XP)"
  const GAIN_RE = /[(,]\s*\+\s*([\d,]+)\s+([a-z][a-z\/ &-]*?)\s+XP\b/gi;
  const BEGIN_RE = /You begin ([^(.]+)/i;

  const num = (s) => Number(s.replace(/,/g, ''));

  // ---- XP tracking ----

  const sessions = new Map(); // skill name -> { start, last, gains: [{ t, xp }] }
  const countedLines = new WeakSet();
  let activity = null;
  let beganAt = 0;
  let activeSkill = null;

  function recordGain(skill, xp, now) {
    activeSkill = skill;
    let s = sessions.get(skill);
    if (!s || now - s.last > IDLE_MS) {
      const sawBegin = beganAt > (s?.last ?? 0) && now - beganAt < IDLE_MS;
      s = { start: sawBegin ? beganAt : now, last: now, gains: [] };
      sessions.set(skill, s);
      // Without a known start time, the first gain only starts the clock.
      if (!sawBegin) return;
    }
    s.last = now;
    s.gains.push({ t: now, xp });
    while (s.gains.length > 2 && now - s.gains[0].t > WINDOW_MS) s.start = s.gains.shift().t;
  }

  function xpPerHour(skill) {
    const s = sessions.get(skill);
    if (!s || Date.now() - s.last > IDLE_MS) return null; // not training
    const elapsed = s.last - s.start;
    if (s.gains.length < 2 || elapsed < 1000) return 0;   // still measuring
    return (s.gains.reduce((sum, g) => sum + g.xp, 0) * 3_600_000) / elapsed;
  }

  function readLine(line) {
    if (countedLines.has(line)) return;
    const text = line.textContent;
    const now = Date.now();

    const begin = text.match(BEGIN_RE);
    if (begin) {
      countedLines.add(line);
      const name = begin[1].trim().toLowerCase();
      // Restarting the same activity keeps the running average.
      if (name !== activity) sessions.clear();
      activity = name;
      beganAt = now;
      return;
    }
    for (const [, xp, skill] of text.matchAll(GAIN_RE)) {
      countedLines.add(line);
      recordGain(skill.trim(), num(xp), now);
    }
  }

  // ---- Display ----

  function fmtTime(hours) {
    const secs = Math.ceil(hours * 3600);
    if (secs < 60) return `${secs}s`;
    const mins = Math.ceil(secs / 60);
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  }

  function rateText(rate, remaining) {
    if (!rate) return '... xp/h';
    const eta = remaining > 0 ? `, ${fmtTime(remaining / rate)} to next` : '';
    return `${Math.round(rate).toLocaleString('en-US')} xp/h${eta}`;
  }

  function makeLine(text) {
    const el = document.createElement('div');
    el.className = 'axp-rate';
    el.style.cssText = 'color:#7fd18b;font-size:12px;white-space:nowrap;';
    el.textContent = text;
    return el;
  }

  function mentions(text, skill) {
    return [skill, ...skill.split('/')].some((name) => {
      const n = name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return n.length > 2 && new RegExp(`\\b${n}`, 'i').test(text);
    });
  }

  function render() {
    skillsObserver.disconnect(); // don't react to our own changes
    document.querySelectorAll('.axp-rate').forEach((el) => el.remove());

    // Each row is a .skill-top (name, level) and a .skill-bar ("[▓░] 1234 xp to next").
    const shown = new Set();
    for (const row of skillsList.querySelectorAll('.skill-row')) {
      const name = row.querySelector('.skill-top span')?.textContent ?? '';
      const bar = row.querySelector('.skill-bar');
      const skill = [...sessions.keys()].find((key) => mentions(name, key));
      const rate = skill ? xpPerHour(skill) : null;
      if (rate == null) continue; // not training this skill
      const left = bar?.textContent.match(/(\d[\d,]*) xp to next/i);
      row.append(makeLine(rateText(rate, left ? num(left[1]) : 0)));
      shown.add(skill);
    }

    // No row matches this skill's name: show the rate under ACTIVITY instead.
    const rate = activeSkill ? xpPerHour(activeSkill) : null;
    if (rate != null && !shown.has(activeSkill)) {
      activityBox.after(makeLine(`${activeSkill}: ${rateText(rate, 0)}`));
    }
    skillsObserver.observe(skillsList, { childList: true });
  }

  buddyXpRate = () => {
    const rate = activeSkill ? xpPerHour(activeSkill) : null;
    return rate ? `${Math.round(rate).toLocaleString('en-US')} XP/h` : '';
  };

  const skillsObserver = new MutationObserver(render);

  new MutationObserver((records) => {
    const lines = new Set();
    for (const { addedNodes } of records) {
      for (let node of addedNodes) {
        while (node && node.parentNode !== log) node = node.parentNode;
        if (node) lines.add(node);
      }
    }
    lines.forEach(readLine);
    render();
  }).observe(log, { childList: true, subtree: true });

  setInterval(render, 5000); // clears the readout once you go idle
  render();
  console.log('[Askiiland Buddy] XP tracker running');
})();

// ===== Right-click menus =====

(function rightClickMenu() {
  'use strict';

  const form = document.getElementById('cmd-form');
  const input = document.getElementById('cmd-input');
  const plaza = document.getElementById('plaza-actions');
  if (!form || !input || !plaza) return;

  // ---- Actions: [label, function], or [label, [actions]] for a submenu ----

  // Goes through the game's own command box, keeping anything half-typed.
  function send(cmd) {
    const draft = input.value;
    input.value = cmd;
    form.requestSubmit();
    input.value = draft;
  }
  const run = (label, cmd) => [label, () => send(cmd)];
  document.addEventListener('buddy:send', (e) => send(e.detail)); // for the other features

  // On small screens the command box may be on a hidden tab; bring it up.
  const showCommandBox = () => document.dispatchEvent(new Event('buddy:show-command-box'));

  // Puts the name in the command box with the cursor in front, ready for a verb.
  const fill = (name) => [`Type a command for ${name}...`, () => {
    showCommandBox();
    input.value = ` ${name}`;
    input.focus();
    input.setSelectionRange(0, 0);
  }];

  // Puts an unfinished command in the box with the cursor at the end.
  const pretype = (label, cmd) => [label, () => {
    showCommandBox();
    input.value = cmd;
    input.focus();
    input.setSelectionRange(cmd.length, cmd.length);
  }];

  // Only used if the tags can't be read.
  const USE_RE = /\b(scroll|whetstone|lure)\b/i;

  function primaryActions(name) {
    const action = itemAction(name);
    if (action) return [run(action[0].toUpperCase() + action.slice(1), `${action} ${name}`)];
    if (action === null) return [];
    const tags = itemTags(name);
    if (tags ? tags.some((tag) => USE_TAGS.includes(tag)) : USE_RE.test(name)) return [run('Use', `use ${name}`)];
    if (isGear(name) || isCharm(name)) return [run('Equip', `equip ${name}`)];
    return [];
  }

  // ---- "Are you sure?" for things you can't undo ----

  const CONFIRM_ALL = ['drop', 'offer', 'give'];

  function skipConfirmFor(verb) {
    buddySettings.save({ skipConfirm: { ...buddySettings.load().skipConfirm, [verb]: true } });
  }

  // npc: who to give it to, { id, name }
  function confirmAll(label, verb, name, npc = null) {
    // "all" isn't known to work for give, so that gets the number you have.
    const cmd = npc ? `${verb} ${npc.id} ${name} ${countOf(name)}` : `${verb} ${name} all`;
    if (!CONFIRM_ALL.includes(verb) || buddySettings.load().skipConfirm?.[verb]) { send(cmd); return; }

    const dialog = document.createElement('dialog');
    dialog.className = 'buddy-confirm';
    dialog.innerHTML = `
      <p></p>
      <label><input type="checkbox"> <span></span></label>
      <div><button type="button" class="no" autofocus>Cancel</button><button type="button" class="yes"></button></div>`;
    dialog.querySelector('p').textContent = `Are you sure you want to ${verb} all your ${name}${npc ? ` to ${npc.name}` : ''}?`;
    dialog.querySelector('label span').textContent = `Don't ask me again for ${label} all`;
    const dismiss = () => { dialog.close(); dialog.remove(); };
    const yes = dialog.querySelector('.yes');
    yes.textContent = `${label} all`;
    yes.addEventListener('click', () => {
      if (dialog.querySelector('input').checked) skipConfirmFor(verb);
      dismiss();
      send(cmd);
    });
    dialog.querySelector('.no').addEventListener('click', dismiss);
    dialog.addEventListener('keydown', (e) => e.stopPropagation()); // Esc closes only this
    dialog.addEventListener('cancel', dismiss); // Esc
    document.body.append(dialog);
    dialog.showModal();
  }

  // ---- "All" for crafting: the most that will work, given what's in the bag ----


  const inventory = () => (typeof currentState === 'undefined' ? null : currentState?.player?.inventory) ?? [];
  const countOf = (name) => inventory().reduce((sum, item) => sum + (item.name === name ? item.qty : 0), 0);

  // { max, why }, or null if the recipe isn't known. why: what's missing when max is 0.
  function maxCraft(name) {
    const recipe = buddyRecipes?.find((r) => r.name.toLowerCase() === name.toLowerCase());
    if (!recipe) return null;
    const short = recipe.inputs.find((i) => countOf(i.name) < i.qty);
    if (short) return { max: 0, why: `need ${short.qty} ${short.name}` };
    return { max: craftsThatFit(recipe), why: 'no bag space' };
  }

  // Goes through it one craft at a time, as used up stacks make room for what's made:
  // with one free slot you can still cook 40 fish.
  function craftsThatFit(recipe) {
    const { inventory: bag, maxSlots } = currentState.player;
    const stacksOf = (name) => bag.filter((item) => item.name === name).map((item) => item.qty).sort((a, b) => b - a);
    const inputs = recipe.inputs.map(({ name, qty }) => ({ qty, stacks: stacksOf(name) })); // biggest used first, to be safe
    const cap = stackCap(recipe.name) ?? Infinity;
    let free = maxSlots - bag.length;
    let room = stacksOf(recipe.name).reduce((sum, qty) => sum + Math.max(0, cap - qty), 0); // on stacks you have
    for (let made = 0; ; made++) {
      for (const { qty, stacks } of inputs) {
        for (let need = qty; need > 0;) {
          if (!stacks.length) return made; // out of ingredients
          const taken = Math.min(need, stacks[0]);
          need -= taken;
          stacks[0] -= taken;
          if (!stacks[0]) { stacks.shift(); free++; }
        }
      }
      for (let left = recipe.outputQty || 1; left > 0;) {
        if (!room) {
          if (free <= 0) return made;
          free--;
          room = cap;
        }
        const put = Math.min(left, room);
        left -= put;
        room -= put;
      }
    }
  }

  // For anything that's made from something, or used to make something.
  const inRecipes = (name) => buddyRecipes?.some((r) => r.name === name || r.inputs.some((i) => i.name === name));
  const craftSearchRow = (name) => ['Craft\u2026', () => document.dispatchEvent(new CustomEvent('buddy:craft', { detail: name }))];

  function craftAllRow(verb, name) {
    const limit = maxCraft(name);
    if (!limit) return ['All', () => send(`${verb} ${name} all`)];
    if (!limit.max) return [`All (${limit.why})`, null];
    // Worked out on click, as the bag may have changed since.
    return ['All', () => send(`${verb} ${name} ${maxCraft(name).max || 1}`)];
  }

  // A stack of what's made, if there's enough for that.
  function craftStack(name) {
    const outputQty = buddyRecipes?.find((r) => r.name.toLowerCase() === name.toLowerCase())?.outputQty || 1;
    return Math.max(1, Math.floor(upToStack(name, (maxCraft(name)?.max ?? Infinity) * outputQty) / outputQty));
  }

  // Drop > 1, X..., Stack, All. stack: works out how many that is.
  const amounts = (label, verb, name, allRow, stack = () => upToStack(name, countOf(name))) => [label, [
    run('1', `${verb} ${name} 1`),
    // The command box is on another tab in the phone layout, so that asks for the number.
    smallScreen.matches ? ['X...', () => askHowMany(`${label}: how many ${name}?`, label, countOf(name) || maxCraft(name)?.max || 1,
      (n) => send(`${verb} ${name} ${n}`))] : pretype('X...', `${verb} ${name} `),
    ['Stack', allRow[1] && (() => send(`${verb} ${name} ${stack()}`))], // off when All is
    allRow,
  ]];
  const amountMenu = (label, verb, name) => amounts(label, verb, name,
    ['All', () => confirmAll(label, verb, name)]);
  // Give > Warden Orin > 1, X..., Stack, All, sent as "give orin oak log 5"
  const giveMenu = (name) => ['Give', (currentState.room?.npcs ?? []).map((npc) => amounts(npc.name, `give ${npc.id}`, name,
    ['All', () => confirmAll('Give', 'give', name, npc)]))];
  const craftMenu = (label, verb, name) => amounts(label, verb, name, craftAllRow(verb, name), () => craftStack(name));

  // "iron ore" -> "iron bar". Ores whose bar has another name go in BAR_FOR.
  const BAR_FOR = { copper: 'bronze', tin: 'bronze' };
  function barFrom(name) {
    const metal = name.match(/^(.+) ore$/i)?.[1].toLowerCase();
    return metal && `${BAR_FOR[metal] ?? metal} bar`;
  }

  // "raw trout" -> "cooked trout", by the recipe that takes only that, as names can
  // differ ("raw abyssal eel" makes "cooked eel"). Dishes with more in them are under Craft.
  const cookedFrom = (name) => buddyRecipes?.find((r) => r.station === 'fire' && r.inputs.length === 1 && r.inputs[0].name === name)?.name;

  // Smith > Sword (3 bars ea.) > 1, X..., Stack, All
  // [label, item in the command, bars each], the same for every metal that can make it.
  const SMITHABLE = [
    ['Sword', 'sword', 3],
    ['Axe', 'axe', 2],
    ['Pickaxe', 'pickaxe', 2],
    ['Armor', 'armor', 4],
    ['Sickle', 'sickle', 2],
    ['3x Whetstone', 'whetstone', 1], // one bar always makes three
    ['3x Pick Oil', 'pick oil', 1],   // same
  ];
  function smithMenu(name) {
    const metal = name.match(/^(.+) bar$/i)?.[1].toLowerCase();
    if (!metal) return null;
    // Not every metal makes whetstones and oils. Without the game's recipes, show them all.
    const made = SMITHABLE.filter(([, item]) => !buddyRecipes || buddyRecipes.some((r) => r.name === `${metal} ${item}`));
    return made.length ? ['Smith', made.map(([label, item, bars]) => craftMenu(
      `${label} (${bars} bar${bars === 1 ? '' : 's'} ea.)`, 'smith', `${metal} ${item}`))] : null;
  }

  // Fletch > Rod (2 logs ea.) > 1, X..., Stack, All
  // By the recipes, as an oak log makes a "wooden rod", and some take more than logs.
  function fletchMenu(name) {
    if (!/ log$/i.test(name)) return null;
    const made = [['Rod', / rod$/i], ['Bow', / bow$/i]].flatMap(([label, re]) => {
      const recipe = buddyRecipes?.find((r) => r.skill === 'wood_fletching' && re.test(r.name) && r.inputs.some((i) => i.name === name));
      if (!recipe) return [];
      const cost = recipe.inputs.map((i) => (i.name === name ? `${i.qty} log${i.qty === 1 ? '' : 's'}` : `${i.qty} ${i.name}`)).join(' + ');
      return [craftMenu(`${label} (${cost} ea.)`, 'fletch', recipe.name)];
    });
    return made.length ? ['Fletch', made] : null;
  }

  buddyMakes = (name) => {
    const { room } = currentState;
    const can = (made) => maxCraft(made)?.max > 0;
    const makes = [];
    const cooked = cookedFrom(name);
    if (cooked && (room?.hasFire || room?.campfireActive) && can(cooked)) makes.push({ kind: 'Cook', actions: craftMenu('Cook', 'cook', cooked)[1] });
    if (room?.features?.includes('anvil')) {
      const bar = barFrom(name);
      if (bar && can(bar)) makes.push({ kind: 'Smelt', actions: craftMenu('Smelt', 'smith', bar)[1] });
      const metal = name.match(/^(.+) bar$/i)?.[1].toLowerCase();
      if (metal && SMITHABLE.some(([, item]) => can(`${metal} ${item}`))) makes.push({ kind: 'Smith', actions: smithMenu(name)[1] });
    }
    return makes;
  };

  const roomName = () => document.getElementById('room-name')?.textContent.trim().toLowerCase() ?? '';

  const itemActions = (name) => [
    ['Inspect', () => send(`inspect ${name}`)],
    fill(name),
  ];

  // The text line under the cursor, as one log entry may hold the whole map.
  function lineAt(el, x, y) {
    const text = el.textContent;
    if (!text.includes('\n')) return lineText(el);
    const pos = document.caretPositionFromPoint?.(x, y);
    const range = pos ? null : document.caretRangeFromPoint?.(x, y);
    const node = pos?.offsetNode ?? range?.startContainer;
    const offset = pos?.offset ?? range?.startOffset;
    if (node?.nodeType !== 3 || !el.contains(node)) return '';
    const before = document.createRange();
    before.setStart(el, 0);
    before.setEnd(node, offset);
    const at = before.toString().length;
    const start = at ? text.lastIndexOf('\n', at - 1) + 1 : 0;
    return (start ? text.slice(start) : lineText(el)).split('\n')[0];
  }

  // Splits the game's menu items up by label, { group: regex }. The others go in "rest".
  function sortItems(items, groups) {
    const sorted = { rest: [], ...Object.fromEntries(Object.keys(groups).map((key) => [key, []])) };
    for (const item of items) {
      if (item === 'sep') continue;
      sorted[Object.keys(groups).find((key) => groups[key].test(item.label)) ?? 'rest'].push(item);
    }
    return sorted;
  }

  // ---- What can be right-clicked: selector -> { title, actions, merge } ----

  // merge: puts the actions among the items the game has for it. Without it, they go on top.

  const TARGETS = {
    '#inv-list .inv-row': (row) => {
      const name = row.querySelector('span').textContent.replace(/^·\s*/, '').trim();
      const [inspect, typeCommand] = itemActions(name);
      const atWell = currentState.player.well?.inWell && !/glyph/i.test(name); // wells don't take glyphs
      const bar = barFrom(name);
      const smith = smithMenu(name);
      const fletch = fletchMenu(name);
      const cooked = cookedFrom(name);
      const atBank = currentState.player.hasBankAccess;
      const uses = primaryActions(name);
      const make = [
        ...(bar ? [craftMenu('Smelt', 'smith', bar)] : []), // the amount is in bars
        ...(smith ? [smith] : []),
        ...(fletch ? [fletch] : []),
        ...(cooked ? [craftMenu('Cook', 'cook', cooked)] : []),
        ...(inRecipes(name) ? [craftSearchRow(name)] : []),
      ];
      const move = [
        ...(currentState.room?.npcs?.length ? [giveMenu(name)] : []),
        ...(atWell ? [amountMenu('Offer', 'offer', name)] : []),
        ...(atBank ? [amountMenu('Deposit', 'deposit', name)] : []),
        amountMenu('Drop', 'drop', name),
      ];
      return {
        title: name,
        actions: [...uses, ...make, inspect, ...move, typeCommand],
        // Ours do any amount, and ask before dropping everything. The game's Analyze replaces our Inspect.
        merge(items) {
          const { use, about, replaced, rest } = sortItems(items, {
            use: /^\W*(use|equip|eat|burn)\b/i,
            about: /analyze|market price/i,
            replaced: /\b(drop|offer|deposit) (1|all)\b/i,
          });
          return [...(uses.length && use.length ? use : uses), ...make, 'sep', ...about, 'sep', ...move, 'sep', ...rest, typeCommand];
        },
      };
    },
    '#equip-list .equip-row': (row) => {
      const item = row.querySelector('.equip-item:not(.muted)');
      const name = item?.textContent.trim();
      return name && { title: name, actions: itemActions(name), merge: (items) => [...items, 'sep', fill(name)] };
    },
    '#players-list .player-row': (row) => {
      const label = row.querySelector('span');
      if (label.classList.contains('p-self')) return null;
      const name = label.textContent.replace(/^\S+\s+/, '').trim(); // drop the "o" / "$" marker
      return { title: name, actions: [run('Trade', `trade ${name}`), fill(name)], merge: (items) => [...items, fill(name)] };
    },
    '#room-meta .npc-meta': (btn) => {
      const id = btn.textContent.match(/\(talk (.+)\)$/)?.[1];
      return id && {
        title: btn.dataset.ctxName ?? btn.textContent,
        actions: [['Talk', () => send(`talk ${id}`)]],
        merge: (items) => items, // the game's menu has it all
      };
    },
    '#ascii-view .map-dir': (el) => ({
      title: el.dataset.dir,
      actions: [run(`Go ${el.dataset.dir}`, `go ${el.dataset.dir}`)],
    }),
    '#terminal-log > .log-line': (el, e) => {
      const zone = lineAt(el, e.clientX, e.clientY).match(MAP_ROW_RE)?.[1];
      if (!zone) return null;
      if (zone.toLowerCase() === roomName()) return { title: `${zone} (you are here)`, actions: [] };
      return { title: zone, actions: [
        ...teleportsTo(zone).map(({ name, kind, qty }) => [`Teleport (${kind} x${qty})`, () => useTeleport(name)]),
        run('Travel here', `move ${zone.toLowerCase()}`),
      ] };
    },
    // On the map. The game's menu can only take you there on foot.
    '.wmap-pin[data-tid]': (pin) => {
      const tile = currentState.room.worldAtlas?.tiles?.find((t) => t.id === pin.dataset.tid);
      const scrolls = tile?.visited && !tile.current ? teleportsTo(tile.name) : [];
      const leave = () => document.dispatchEvent(new CustomEvent('buddy:left-by-map'));
      const teleports = scrolls.map(({ name, kind, qty }) => [`Teleport (${kind} x${qty})`, () => { useTeleport(name); leave(); }]);
      return { title: tile?.name ?? pin.dataset.tid, actions: teleports, merge(items) {
        const walks = (item) => /travel here/i.test(item.label);
        const at = items.findIndex(walks) + 1; // or on top
        const own = items.map((item) => (walks(item) ? { ...item, onClick: () => { item.onClick(); leave(); } } : item));
        return [...own.slice(0, at), ...teleports, ...own.slice(at)];
      } };
    },
    // Only the game has a menu here. ALL becomes what fits in your bag, and X... is new.
    '.bank-row-v2[data-bank-item]': (row) => {
      const name = row.dataset.bankItem;
      const withdraw = (amount) => document.dispatchEvent(new CustomEvent('buddy:withdraw', { detail: { name, amount } }));
      return { title: name, actions: [], merge: (items) => items.filter((item) => item === 'sep' || !/withdraw (5|10)\b/i.test(item.label)).flatMap((item) => (
        /withdraw all\b/i.test(item.label) ? [['X...', 'ask'], ['Stack', 'stack'], ['ALL', 'all']].map(([label, amount]) => (
          { ...item, label: item.label.replace(/all\b/i, label), onClick: () => withdraw(amount) }))
          : [item])) };
    },
    // "Nodes: iron[Lv1], coal[Lv5:2]" or "Foes: ..."
    '#room-meta > div': (div) => {
      const [, kind, list] = div.textContent.match(/^(Nodes|Foes): (.*)$/) ?? [];
      const ids = [...(list ?? '').matchAll(/([^,[\]]+)\[Lv/g)].map((m) => m[1].trim());
      return ids.length ? { title: kind, actions: ids.map(fill) } : null;
    },
  };

  // ---- Menu ----

  // Our actions go in the game's own menu, which it always opens with showCtxMenu(x, y, title, items).
  // items: { label, hint, danger, onClick } or 'sep'. If that's ever gone, we open a menu of our own.
  const gameMenu = document.getElementById('ctx-menu');
  const gameShow = gameMenu && typeof window.showCtxMenu === 'function' ? window.showCtxMenu : null;

  // To match the game's.
  const ICONS = { Smelt: '\u{1F525}', Smith: '\u2692', Fletch: '\u{1F3F9}', Cook: '\u{1F373}', 'Craft\u2026': '\u{1F6E0}', Inspect: '\u{1F50D}', Give: '\u{1F381}',
    Offer: '\u2726', Deposit: '\u{1F3E6}', Drop: '\u{1F5D1}', Use: '\u25B6', Equip: '\u25B6', Talk: '\u{1F4AC}', Travel: '\u{1F9ED}', Go: '\u{1F9ED}',
    Teleport: '\u2728', Type: '\u2328' };
  const withIcon = ([label, action]) => {
    const icon = ICONS[label.split(' ')[0]];
    return [icon ? `${icon} ${label}` : label, action];
  };

  const style = document.createElement('style');
  style.textContent = `
    .actx { position: fixed; z-index: 99999; min-width: 150px; padding: 4px 0; background: #0a110d;
      border: 1px solid #3c7a50; color: #c8e6cf; font: 13px/1.5 monospace; }
    .actx-title { padding: 2px 12px 4px; color: #e0b050; border-bottom: 1px dashed #28503a; margin-bottom: 3px; }
    .actx button { display: block; width: 100%; padding: 3px 12px; border: 0; background: none;
      color: inherit; font: inherit; text-align: left; cursor: pointer; }
    .buddy-confirm { margin: auto; width: min(340px, 90vw); padding: 16px; background: #0a110d;
      border: 1px solid #3c7a50; color: #c8e6cf; font: 13px/1.5 monospace; }
    .buddy-confirm::backdrop { background: rgba(4, 7, 5, .7); }
    .buddy-confirm label { display: block; margin: 12px 0; color: #86a690; cursor: pointer; }
    .buddy-confirm input { vertical-align: middle; accent-color: #6cf08b; }
    .buddy-confirm div { display: flex; justify-content: flex-end; gap: 8px; }
    .buddy-grab p { margin: 0 0 14px; }
    .buddy-confirm button { padding: 6px 14px; border: 1px solid #3c7a50; background: none; color: inherit;
      font: inherit; cursor: pointer; }
    .buddy-confirm .yes { border-color: #eb7a7a; color: #eb7a7a; }
    .buddy-marked { background: rgba(108, 240, 139, .08); } /* the game's own hover colour */
    .actx-row { position: relative; }
    :is(.actx, .ctx-menu) .buddy-teleport:not(:hover, :focus) { color: var(--purple, #d0a2f7); } /* like zones you have a scroll for */
    .actx-row.has-sub > button::after { content: '\\25B8'; float: right; margin-left: 16px; }
    .actx-sub { display: none; min-width: 90px; padding: 4px 0; background: #0a110d; border: 1px solid #3c7a50; }
    .actx-sub button { white-space: nowrap; }
    .actx-row.open > .actx-sub { display: block; width: max-content; position: absolute; left: 100%; top: -5px; }
    :is(.actx, .ctx-menu).left .actx-row.open > .actx-sub { left: auto; right: 100%; }
    :is(.actx, .ctx-menu).inline { max-height: 100vh; overflow-y: auto; }
    .ctx-menu .actx-sub { background: #0c1116; border-color: var(--border-bright); box-shadow: 0 8px 26px rgba(0, 0, 0, .78); }
    .ctx-menu .actx-row.open > button { background: rgba(114, 214, 146, .14); color: #fff; }
    .ctx-menu .ctx-item:disabled { background: none; color: var(--muted); cursor: default; white-space: nowrap; }
    :is(.actx, .ctx-menu).inline .actx-sub { box-shadow: none; }
    :is(.actx, .ctx-menu).inline .actx-row.open > .actx-sub { position: static; width: auto; border: 0; padding: 0 0 4px 16px; }
    .actx-row.open > button { background: #1c3a28; color: #6cf08b; }
    .actx button:disabled { color: #5c7c66; cursor: default; white-space: nowrap; }
    .actx button:not(:disabled):hover, .actx button:focus { background: #1c3a28; color: #6cf08b; outline: none; }`;
  document.head.append(style);

  let menu = null;
  let hoverTimer = 0;
  const close = () => {
    clearTimeout(hoverTimer);
    unmark();
    if (menu === gameMenu) menu?.classList.add('hidden');
    else menu?.remove();
    menu?.classList.remove('left', 'inline');
    menu = null;
  };
  // The game closed it: tidy up after ours.
  if (gameShow) {
    new MutationObserver(() => {
      if (menu === gameMenu && gameMenu.classList.contains('hidden')) close();
    }).observe(gameMenu, { attributeFilter: ['class'] });
  }

  // ---- Keep the right-clicked thing highlighted while its menu is open ----

  let marked = null; // { el, find }

  function mark(el, selector, describe, title) {
    const inLog = el.closest('#terminal-log');
    if (inLog && el.textContent.includes('\n')) return; // a whole map in one message: too much to light up
    // Same title can appear twice (two stacks of ore), so remember which one it was.
    const same = () => [...document.querySelectorAll(selector)].filter((other) => describe(other)?.title === title);
    const index = inLog ? -1 : same().indexOf(el);
    marked = { el, find: () => (index < 0 ? null : same()[index]) };
    el.classList.add('buddy-marked');
  }

  function unmark() {
    marked?.el.classList.remove('buddy-marked');
    marked = null;
  }

  // The game replaces these rows every second, so mark the new one each time.
  const redraws = new MutationObserver(() => {
    if (!marked || marked.el.isConnected) return;
    const el = marked.find();
    if (!el) return;
    marked.el = el;
    el.classList.add('buddy-marked');
  });
  for (const id of ['inv-list', 'equip-list', 'players-list', 'room-meta', 'ascii-view']) {
    const list = document.getElementById(id);
    if (list) redraws.observe(list, { childList: true });
  }

  const SUB_WIDTH = 160; // room each level of submenu needs beside the menu
  const HOVER_MS = 150;  // lets the mouse cut across a neighbouring row

  function clampToScreen() {
    const { left, top } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(0, Math.min(left, innerWidth - menu.offsetWidth))}px`;
    menu.style.top = `${Math.max(0, Math.min(top, innerHeight - menu.offsetHeight))}px`;
  }

  // Closes everything open at this row's level, then opens its submenu if it has one.
  function openRow(row) {
    row.parentElement.querySelectorAll('.actx-row.open').forEach((el) => el.classList.remove('open'));
    const sub = row.querySelector('.actx-sub');
    if (!sub) return;
    row.classList.add('open');
    if (menu.classList.contains('inline')) { clampToScreen(); return; }
    sub.style.top = '';
    const below = sub.getBoundingClientRect().bottom - innerHeight;
    if (below > 0) sub.style.top = `${-5 - below}px`;
  }

  // How many levels of submenu hang off these actions.
  const depthOf = (actions) => Math.max(0, ...actions.map(([, a]) => (Array.isArray(a) ? 1 + depthOf(a) : 0)));

  function makeRow([label, action]) {
    const row = document.createElement('div');
    row.className = 'actx-row';
    const btn = document.createElement('button');
    btn.type = 'button';
    if (menu === gameMenu) btn.className = 'ctx-item';
    btn.textContent = label;
    btn.classList.toggle('buddy-teleport', /\bTeleport \(/.test(label));
    btn.disabled = action === null;
    row.append(btn);

    if (Array.isArray(action)) {
      row.classList.add('has-sub');
      const sub = document.createElement('div');
      sub.className = 'actx-sub';
      sub.append(...action.map(makeRow));
      row.append(sub);
      btn.addEventListener('click', () => {
        clearTimeout(hoverTimer);
        if (menu.classList.contains('inline') && row.classList.contains('open')) row.classList.remove('open');
        else openRow(row);
      });
    } else if (action) {
      btn.addEventListener('click', () => { close(); action(); });
    }
    return row;
  }

  function open({ title, actions }, x, y) {
    if (gameShow) { openInGame({ title, items: actions }, x, y); return; }
    menu = document.createElement('div');
    menu.className = 'actx';
    const head = document.createElement('div');
    head.className = 'actx-title';
    head.textContent = title;
    menu.append(head, ...actions.map(makeRow));
    document.body.append(menu);
    place(actions, x, y);
  }

  // items: the game's and our own [label, action], mixed.
  function openInGame({ title, items }, x, y) {
    close();
    const tidy = items.filter((item, i) => item !== 'sep' || (i > 0 && i < items.length - 1 && items[i - 1] !== 'sep'));
    if (!tidy.length) return;
    // The game draws a stand-in for each of ours, which then makes way for the real one.
    const standIn = (i) => `buddy#${i}`;
    gameShow(x, y, title, tidy.map((item, i) => (Array.isArray(item) ? { label: standIn(i), onClick() {} } : item)));
    menu = gameMenu;
    const drawn = [...menu.querySelectorAll('button')];
    tidy.forEach((item, i) => {
      if (Array.isArray(item)) drawn.find((btn) => btn.textContent === standIn(i))?.replaceWith(makeRow(withIcon(item)));
    });
    place(tidy.filter(Array.isArray), x, y);
  }

  function place(actions, x, y) {
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    clampToScreen();

    // Submenus go right, or left near the edge. With no room on either side
    // (phones) they unfold inside the menu, on tap.
    const { left, right } = menu.getBoundingClientRect();
    const room = SUB_WIDTH * depthOf(actions);
    if (!room) menu.classList.add('inline'); // lets a long list scroll
    if (right + room > innerWidth) {
      menu.classList.add(left >= room ? 'left' : 'inline');
      if (left < room) return;
    }
    for (const row of menu.querySelectorAll('.actx-row, :scope > .ctx-item')) {
      row.addEventListener('mouseenter', () => {
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => openRow(row), HOVER_MS);
      });
    }
  }

  // ---- Opening it ----

  let target = null; // what's being right-clicked, if we know it: { el, selector, describe, info }

  // A selection left behind elsewhere would make the game show its menu for selected text.
  function dropStraySelection(e) {
    const selection = getSelection();
    if (selection.isCollapsed || !selection.rangeCount || e.target.closest?.('input, textarea')) return false;
    const onIt = [...selection.getRangeAt(0).getClientRects()].some((box) => e.clientX >= box.left && e.clientX <= box.right
      && e.clientY >= box.top - 2 && e.clientY <= box.bottom + 2);
    if (!onIt) selection.removeAllRanges();
    return !onIt;
  }

  // Before the game's own listener, which then opens its menu if it has one.
  document.addEventListener('contextmenu', (e) => {
    target = null;
    if (menu?.contains(e.target)) { e.preventDefault(); e.stopPropagation(); return; }
    close();
    if (e.shiftKey) return; // Shift + right-click: normal browser menu
    dropStraySelection(e);
    if (!getSelection().isCollapsed) return; // selected text: the game's menu has what you need
    for (const [selector, describe] of Object.entries(TARGETS)) {
      const el = e.target.closest?.(selector);
      const info = el && describe(el, e);
      if (!info) continue;
      target = { el, selector, describe, info };
      return;
    }
  }, true);

  // Opens the game's menu for another element.
  document.addEventListener('buddy:menu-of', ({ detail: { el, x, y } }) => {
    el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
  });

  // The game's own actions that leave a command in the box to finish.
  const LEAVES_COMMAND = /quick-list|mention/i;
  const withCommandBox = (item) => (LEAVES_COMMAND.test(item.label)
    ? { ...item, onClick: () => { showCommandBox(); item.onClick(); } } : item);

  if (gameShow) {
    window.showCtxMenu = (x, y, title, gameItems) => {
      const now = target;
      target = null;
      try {
        const items = gameItems.map((item) => (item === 'sep' ? item : withCommandBox(item)));
        const { info } = now ?? {};
        const merged = !info ? items : info.merge ? info.merge(items) : [...info.actions, 'sep', ...items];
        openInGame({ title: info && !info.merge ? info.title : title, items: merged }, x, y);
        if (now) mark(now.el, now.selector, now.describe, info.title);
      } catch (err) {
        console.error('[Askiiland Buddy] right-click menu', err);
        gameShow(x, y, title, gameItems);
      }
    };
  }

  // After the game's listener: things it has no menu for.
  document.addEventListener('contextmenu', (e) => {
    const now = target;
    target = null;
    if (!now?.info.actions.length || (gameShow && e.defaultPrevented)) return;
    e.preventDefault();
    gameMenu?.classList.add('hidden'); // if we couldn't join it, ours replaces it
    open(now.info, e.clientX, e.clientY);
    mark(now.el, now.selector, now.describe, now.info.title);
  });

  // For the other features: { title, actions, above }, above being the button it belongs to. below: puts it under that.
  document.addEventListener('buddy:menu', ({ detail }) => setTimeout(() => { // the game closes its menu on any click
    close();
    const { left, right, top, bottom } = detail.above.getBoundingClientRect();
    open(detail, 0, 0);
    if (!menu) return;
    menu.style.left = `${detail.below ? left : right - menu.offsetWidth}px`;
    menu.style.top = `${detail.below ? bottom + 4 : top - menu.offsetHeight - 4}px`;
    clampToScreen();
  }));

  document.addEventListener('mousedown', (e) => { if (!menu?.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu) return;
    e.stopPropagation(); // don't also close a game window
    close();
  }, true);
  window.addEventListener('blur', close);

  console.log('[Askiiland Buddy] right-click menu running');
})();

// ===== Tabs on small screens =====

(function smallScreenTabs() {
  'use strict';

  const app = document.getElementById('app');
  const log = document.getElementById('terminal-log');
  const chat = document.getElementById('chat-log');
  if (!app || !log || !chat) return;

  // There are two more places to be, opened from the menu tab: "log" and "place".
  const TABS = { craft: 'Craft', bag: 'Bag', play: 'Adventure', skills: 'Skills', more: '' }; // more has an icon

  const style = document.createElement('style');
  style.textContent = `
    #buddy-tabs { display: none; }
    @media (max-width: 980px) {
      html, body { height: 100%; overflow: hidden; }
      #app { display: flex; flex-direction: column; height: 100vh; height: 100dvh; padding: 8px; gap: 8px; }
      #app > .panel { flex: 1; min-width: 0; min-height: 0; order: 0; }
      #app > .col-left, #app > .col-right { overflow-y: auto; }
      #app > .panel > * { flex-shrink: 0; }
      #app .inv-block { flex: none; }
      #app .chat-block { flex: 1 0 220px; }
      #app .chat-log { min-height: 0; }
      #app > .col-center > .terminal-log { flex: 1 1 0; min-height: 0; }
      #app .panel-header, #app .header-right { flex-wrap: wrap; }
      #app #cmd-input { min-width: 0; }

      #buddy-tabs { display: flex; flex: none; order: 2; gap: 6px; }
      #buddy-tabs button { flex: 1; min-height: 42px; border: 1px solid var(--border); background: var(--panel);
        color: var(--muted); font: inherit; font-size: 12px; cursor: pointer; }
      #buddy-tabs button.active { border-color: var(--border-bright); color: var(--green); }
    }`;
  document.head.append(style);

  const nav = document.createElement('nav');
  nav.id = 'buddy-tabs';
  nav.append(...Object.entries(TABS).map(([key, label]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.tab = key;
    btn.textContent = label;
    if (key === 'more') btn.setAttribute('aria-label', 'Menu');
    btn.addEventListener('click', () => {
      if (key === 'craft') document.getElementById('open-craft-btn')?.click(); // a window of the game's
      else show(key);
    });
    return btn;
  }));
  app.append(nav);

  const toBottom = (el) => { el.scrollTop = el.scrollHeight; };

  // ---- Terminal messages, shortened for the console at the bottom ----

  // "You gather 1 iron ore. (+70 Mining/Smith XP)" -> "+1 iron ore. +70 [icon] XP"
  // Same for "You craft 1x mithril bar. (+125 Mining/Smith XP)".
  // A "[Mastery x2!]" after the item is dropped; the amount already includes it.
  const GAINED_ITEM_RE = /^You (?:gather|catch|fish|chop|cut|mine|harvest|collect|craft|smelt|smith|forge|cook|fletch|make) (\d+)x? (.+?)(?: \[Mastery[^\]]*\])?\. \(\+([\d,]+) ([^()]+) XP\)$/i;

  function addMessage(text, className) {
    const m = text.match(GAINED_ITEM_RE);
    if (!m) { buddyMessage?.(text, className); return; }
    const [, qty, item, xp, skill] = m;
    const amount = `+${qty}`;
    const short = `${amount} ${item}. +${xp} ${skillIcon(skill) ?? skill} XP`;
    buddyMessage?.(short, className, qty === '1' ? 0 : amount.length); // bold anything but +1
  }

  // Entering a room logs "[Old Quarry] description", then "Exits: ...", then
  // "Nodes: ...". Show one "Arrived in" for the lot. The first line is held
  // until "Exits:" confirms it, so other [bracketed] messages still show in full.
  const ROOM_DETAIL_RE = /^(Exits|Nodes|Foes|Monsters|NPCs|Features|Players|Here)\b[^:]*:/i;
  const HOLD_MS = 400;
  let held = null; // { name, text, className, timer }
  let inRoomText = false;

  function releaseHeld() {
    if (!held) return;
    clearTimeout(held.timer);
    const { text, className } = held;
    held = null;
    addMessage(text, className);
  }

  // "Passed through Old Quarry. Continuing toward Crystal Cavern (30s)...", or
  // "You set out toward Misty Pier (30s)... Type 'stop' to cancel." The activity bar shows it.
  const TRAVEL_RE = /\b(?:toward|towards|to|for|into) ([^.(]+?) \((\d+)\s*s\)[.\u2026]*(?:\s*Type 'stop'.*)?$/i;

  function trackTrip(text) {
    const m = text.match(TRAVEL_RE);
    if (m) {
      buddyTrip = { to: m[1], start: Date.now(), ms: Number(m[2]) * 1000 };
      return;
    }
    const arrivedIn = text.match(/^\[([^\]]+)\]/)?.[1].toLowerCase();
    // Arrived, or started doing something else instead.
    if (buddyTrip && (arrivedIn === buddyTrip.to.toLowerCase() || /^You begin /i.test(text))) buddyTrip = null;
  }

  function handleLine(text, className) {
    const name = text.match(/^\[([^\]]+)\]/)?.[1];
    if (name) {
      releaseHeld();
      inRoomText = /\nExits:/i.test(text); // all in one message
      if (inRoomText) addMessage(`Arrived in: ${name}`, className);
      else held = { name, text, className, timer: setTimeout(releaseHeld, HOLD_MS) };
      return;
    }
    if (held && /^Exits:/i.test(text)) {
      clearTimeout(held.timer);
      addMessage(`Arrived in: ${held.name}`, held.className);
      held = null;
      inRoomText = true;
      return;
    }
    if (inRoomText && ROOM_DETAIL_RE.test(text)) return;
    releaseHeld();
    inRoomText = false;
    addMessage(text, className);
  }

  new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const line of addedNodes) {
        if (line.nodeType !== 1 || !line.classList.contains('log-line')) continue; // or a divider
        const text = lineText(line).trim();
        if (/^>?\s*stop$/i.test(text)) buddyTrip = null; // you cancelled it
        // Skip blank lines and the echo of your own commands.
        if (line.classList.contains('log-echo') || !text) continue;
        if (/^Disconnected from server/.test(text)) continue; // has its own box, with a button
        trackTrip(text);
        if (smallScreen.matches && !app.classList.contains('hidden')) handleLine(text, line.className);
      }
    }
  }).observe(log, { childList: true });

  // ---- Switching ----

  function show(key) {
    if (app.dataset.tab === key) return;
    app.dataset.tab = key;
    if (key === 'log') buddyToasts?.clear();
    const active = key === 'log' || key === 'place' ? 'more' : key;
    for (const btn of nav.children) btn.classList.toggle('active', btn.dataset.tab === active);
    // Hidden panels can't scroll, so catch up on what arrived meanwhile.
    toBottom(log);
    toBottom(chat);
  }

  document.addEventListener('buddy:tab', (e) => show(e.detail));
  document.addEventListener('buddy:show-command-box', () => { 
    if (smallScreen.matches && !app.classList.contains('buddy-console-open')) show('log'); // it's in the open console too
  });
  // Leaving the small layout brings hidden panels back: scroll those too.
  smallScreen.addEventListener('change', () => {
    buddyToasts?.clear();
    toBottom(log);
    toBottom(chat);
  });

  show('play');
  console.log('[Askiiland Buddy] small-screen tabs running');
})();

// ===== Small layout fixes =====

(function layoutFixes() {
  'use strict';

  if (!document.getElementById('inv-list')) return;
  const style = document.createElement('style');
  style.textContent = `
    /* Room for the scrollbar, which otherwise covers the item counts. */
    #inv-list, #equip-list { padding-right: 14px; }
    /* In a short window, scroll the panel rather than squeeze the inventory out. */
    @media (min-width: 981px) {
      .col-left { overflow-y: auto; }
      .col-left > .inv-block { flex: 1 0 250px; }
    }
    /* The terminal's header buttons wrap instead of pushing the right column off the screen. */
    .layout > .panel { min-width: 0; }
    .col-center .header-right { display: flex; flex-wrap: wrap; justify-content: flex-end; min-width: 0; }`;
  document.head.append(style);
})();

// ===== The bank opens with an empty search =====

(function freshBankSearch() {
  'use strict';

  const search = document.getElementById('modal-search'); // shared with the market
  const original = window.openPlazaModal;
  if (!search || typeof original !== 'function') return;
  window.openPlazaModal = function openPlazaModal(mode, ...rest) {
    if (mode === 'bank') search.value = '';
    return original.call(this, mode, ...rest);
  };
})();

// ===== "Grabbing will cancel your trip" =====

// Where you're walking to, or null. The game's own route also covers a page refreshed on the way.
function walkingTo() {
  if (buddyTrip && Date.now() - buddyTrip.start < buddyTrip.ms + 2000) return buddyTrip.to;
  const { travelRoute, tiles } = (typeof currentState === 'undefined' ? null : currentState?.room?.worldAtlas) ?? {};
  if (!(travelRoute?.length >= 2)) return null;
  return tiles?.find(({ id }) => id === travelRoute.at(-1))?.name ?? 'your destination';
}

// Calls grab right away, or after asking if you're on your way somewhere.
function confirmGrab(grab) {
  const to = walkingTo();
  if (!to) { grab(); return; }
  if (document.querySelector('.buddy-grab')) return; // already asking
  const dialog = document.createElement('dialog');
  dialog.className = 'buddy-confirm buddy-grab';
  dialog.innerHTML = `
    <p></p>
    <div><button type="button" class="no" autofocus>Keep walking</button><button type="button" class="yes">Grab</button></div>`;
  dialog.querySelector('p').textContent = `You're walking to ${to}. Grabbing will cancel your trip.`;
  // Once you've arrived or the event is over, there's nothing left to ask.
  const { id: room } = currentState.room;
  const watch = setInterval(() => {
    if (currentState?.room?.id !== room || !currentState.room.sparkActive) dismiss();
  }, 250);
  const dismiss = () => { clearInterval(watch); dialog.close(); dialog.remove(); };
  dialog.querySelector('.yes').addEventListener('click', () => { dismiss(); buddyTrip = null; grab(); });
  dialog.querySelector('.no').addEventListener('click', dismiss);
  dialog.addEventListener('keydown', (e) => e.stopPropagation()); // Esc closes only this
  dialog.addEventListener('cancel', dismiss); // Esc
  document.body.append(dialog);
  dialog.showModal();
}

(function grabButtons() {
  'use strict';

  // The game's grab buttons, and ours that press them. Typing it doesn't ask.
  const original = window.sendCmd;
  if (typeof original !== 'function') return;
  window.sendCmd = function sendCmd(text, ...rest) {
    if (/^grab$/i.test(String(text).trim())) confirmGrab(() => original.call(this, text, ...rest));
    else original.call(this, text, ...rest);
  };
})();

// ===== White flash and gold notification on room spark events =====

(function sparkFlash() {
  'use strict';

  const chat = document.getElementById('chat-log');
  if (!chat) return;

  // "\u2726 A crystal geode splits wide! Type `grab` for bonus ore!"
  // ---- Gold notification: the event's message, click to grab ----

  const SPARK_MS = 30_000; // how long an event lasts: timed in game, the game doesn't say
  const POPUP_MAX_MS = SPARK_MS + 2000; // the room panel can be a second late
  const roomMeta = document.getElementById('room-meta');
  const roomName = () => document.getElementById('room-name')?.textContent;
  let popup = null; // { close, room, sawPill }

  function closePopup() {
    popup?.close();
    popup = null;
  }

  function showPopup(message) {
    closePopup();
    const app = document.getElementById('app');
    if (smallScreen.matches && app.dataset.tab === 'play' && !app.classList.contains('buddy-console-open')) return; // it has a button there
    const close = buddyToasts?.showAction('gold', message, 'Click here to grab', () => {
      popup = null;
      confirmGrab(() => document.dispatchEvent(new CustomEvent('buddy:send', { detail: 'grab' })));
    }, POPUP_MAX_MS, SPARK_MS);
    if (close) popup = { close, room: roomName(), sawPill: false };
  }

  // The game lists an active event in the room panel, redrawn every second.
  // Close once that entry goes away, or when you leave the room.
  if (roomMeta) {
    new MutationObserver(() => {
      const active = roomMeta.querySelector('.spark-pill.clickable-row') !== null;
      if (!popup) return;
      if (roomName() !== popup.room || (popup.sawPill && !active)) closePopup();
      else if (active) popup.sawPill = true;
    }).observe(roomMeta, { childList: true });
  }

  // .chat-event is only used for the game's own messages, never for players.
  function sparkMessage(entry) {
    const text = entry.querySelector?.('.chat-event')?.textContent ?? '';
    return /\bgrab\b/i.test(text) ? text.replace(/^\W+/, '') : null;
  }

  new MutationObserver((records) => {
    const added = records.flatMap((r) => [...r.addedNodes]);
    // Several at once is old chat being loaded, not something happening now.
    const message = added.length === 1 && sparkMessage(added[0]);
    if (!message) return;
    screenFlash('#fff');
    showPopup(message);
  }).observe(chat, { childList: true });
})();

// ===== Renew a buff before it runs out =====

// Whetstones, pick oils, axe waxes, lures, cocoa, lanterns, scrolls, elixirs... anything with a
// time left that comes from an item. The game doesn't say which item, so that's worked out here.
(function buffReminder() {
  'use strict';

  const roomMeta = document.getElementById('room-meta');
  if (!roomMeta || !buddyToasts) return;

  const WARN_SEC = 30;

  const squash = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const labelBonus = (label) => label.match(/\+(\d+)/)?.[1];
  const recipeBonus = (desc) => desc.match(/\+(\d+)\/\+\d/)?.[1]; // "+5/+5", not "+195 HP"

  // "Whetstone +5 min" -> "Whetstone +5", "Well-Fed (12 HP)" -> "Well-Fed"
  const shortLabel = (label) => (label.match(/^[^(:]*?\+\d+(?![\d%])/)?.[0] ?? label.split(/\s*[(:\u2022]/)[0]).trim() || label;

  // ---- Which item gives a buff ----

  // Learned by watching: what left your bag when the buff started or got longer. { buff: item }
  const buffKey = ({ id, label }) => `${id} ${label.replace(/\d+:\d\d/g, '')}`;
  const learned = (buff) => buddySettings.load().buffItems?.[buffKey(buff)];

  let before = null; // { left: Map(buff key -> seconds), items: Map(name -> { qty, usable }) }

  function learn(player) {
    const items = new Map();
    for (const { name, qty, actionType } of player.inventory ?? []) {
      const usable = Boolean(actionType) && !['equip', 'burn'].includes(actionType);
      items.set(name, { qty: (items.get(name)?.qty ?? 0) + qty, usable });
    }
    const left = new Map((player.buffs ?? []).filter((b) => b.remSec && !isGhostDebuff(b)).map((b) => [buffKey(b), b.remSec]));
    if (before) {
      const longer = [...left].filter(([key, sec]) => sec > (before.left.get(key) ?? 0) + 2).map(([key]) => key);
      const used = [...before.items].filter(([name, { qty, usable }]) => usable && (items.get(name)?.qty ?? 0) < qty).map(([name]) => name);
      // Only when there's no doubt.
      if (longer.length === 1 && used.length === 1) {
        const buffItems = buddySettings.load().buffItems ?? {};
        if (buffItems[longer[0]] !== used[0]) buddySettings.save({ buffItems: { ...buffItems, [longer[0]]: used[0] } });
      }
    }
    before = { left, items };
  }

  const FILLER = /^(of|the|scroll|elixir|tonic|draught)$/;

  // Does this item give this buff, going by its name and its recipe's description?
  function fits(name, desc, buff) {
    const text = squash(`${buff.id} ${buff.label}`);
    const words = name.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word && !FILLER.test(word));
    if (words.length && words.every((word) => text.includes(word))) return true; // "Winter Cocoa"
    if (/^(cocoa|lantern)$/.test(words.at(-1)) && text.includes(words.at(-1))) return true;
    // One kind in many tiers: "+5/+5 Mining roll" on an obsidian pick oil, or "grants Well-Fed (+2/+2...".
    const kind = desc.match(/\bgrants ([a-z][\w-]*)/i)?.[1] ?? name.split(' ').slice(1).join(' ');
    return Boolean(kind) && text.includes(squash(kind)) && recipeBonus(desc) !== undefined
      && recipeBonus(desc) === labelBonus(buff.label);
  }

  // Every item that gives a buff, the one you used last first.
  function itemsFor(buff, inventory) {
    const known = new Map((buddyRecipes ?? []).filter((recipe) => /\b\d+m\b/.test(recipe.outputDesc ?? ''))
      .map((recipe) => [recipe.name, recipe.outputDesc]));
    for (const { name, actionType } of inventory) {
      if (actionType && !['equip', 'burn'].includes(actionType) && !known.has(name)) known.set(name, '');
    }
    const last = learned(buff);
    return [...new Set([...(last ? [last] : []), ...[...known].filter(([name, desc]) => fits(name, desc, buff)).map(([name]) => name)])];
  }

  // The phone layout's circles: how long is left, and a way to renew it.
  document.addEventListener('buddy:buff', ({ detail: { id, above } }) => {
    const { buffs, inventory } = currentState.player;
    const buff = buffs.find((b) => b.id === id);
    if (!buff) return;
    const items = itemsFor(buff, inventory).map((name) => inventory.filter((i) => i.name === name)).filter((stacks) => stacks.length);
    const time = `${Math.floor(buff.remSec / 60)}:${String(buff.remSec % 60).padStart(2, '0')}`;
    document.dispatchEvent(new CustomEvent('buddy:menu', { detail: {
      title: `${shortLabel(buff.label)}: ${time} left`,
      above,
      below: true,
      actions: items.length ? items.map((stacks) => {
        const [{ name, actionType }] = stacks;
        const verb = actionType || 'use';
        return [`${verb[0].toUpperCase()}${verb.slice(1)} ${name} x${stacks.reduce((sum, i) => sum + i.qty, 0)}`,
          () => document.dispatchEvent(new CustomEvent('buddy:send', { detail: `${verb} ${name}` }))];
      }) : [['Nothing in your bag to renew it', null]],
    } }));
  });

  // ---- The notifications ----

  const warned = new Map(); // buff id -> what closes its notification, once per countdown

  function warn(buff, inventory) {
    const names = itemsFor(buff, inventory);
    if (!names.length) return null; // not from an item, or not one we know
    const text = `${shortLabel(buff.label)} is running out!`;
    const item = names.map((name) => inventory.find((i) => i.name === name)).find(Boolean);
    if (!item) {
      buddyToasts.show(`${text} No ${names[0]} left.`, 'log-line');
      return () => {};
    }
    const verb = item.actionType || 'use';
    return buddyToasts.showAction('cyan', text, `Click here to ${verb} 1 ${item.name}`, () => {
      warned.set(buff.id, () => {});
      document.dispatchEvent(new CustomEvent('buddy:send', { detail: `${verb} ${item.name}` }));
    }, buff.remSec * 1000, WARN_SEC * 1000, (WARN_SEC - buff.remSec) * 1000);
  }

  function update() {
    const player = typeof currentState === 'undefined' ? null : currentState?.player;
    if (!player) return;
    learn(player);
    const ending = (player.buffs ?? []).filter((b) => b.remSec > 0 && b.remSec <= WARN_SEC && !isGhostDebuff(b));
    for (const [id, close] of warned) {
      if (ending.some((b) => b.id === id)) continue;
      close(); // renewed, or ran out
      warned.delete(id);
    }
    let flash = false;
    for (const buff of ending) {
      if (warned.has(buff.id)) continue;
      const close = warn(buff, player.inventory ?? []);
      warned.set(buff.id, close ?? (() => {}));
      flash ||= Boolean(close);
    }
    if (flash) screenFlash('#5fe3f0');
  }

  // The one list the game redraws with every update, changed or not.
  new MutationObserver(update).observe(roomMeta, { childList: true });
  update();
})();

// ===== Teleporting: start with a clear terminal, and a purple swirl on arrival =====

(function teleportSwirl() {
  'use strict';

  const log = document.getElementById('terminal-log');
  if (!log) return;

  // Every command goes through this form, typed or not. Runs before the game sends
  // it, and does the same as its "clear" command.
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'cmd-form' || !settingValue('clearOnTeleport')) return;
    const cmd = document.getElementById('cmd-input')?.value ?? '';
    if (/^\s*use\s.*\b(recall|waypoint)\b/i.test(cmd)) log.replaceChildren();
  }, true);

  const SWIRL_MS = 1000;
  const NAME_MS = 2000; // the place's name outlasts the swirl
  const SWIRL_OPACITY = 0.45;
  // The game only sends these once the scroll has worked. They end in the place's name.
  // \W* allows for a symbol in front.
  const TELEPORT_RES = [
    /^\W*You break the Scroll of Recall and snap\b.*?\bto ([^!\n]+)/i, // "... straight back to Askiiland Plaza!"
    /^\W*The imbued waypoint scroll pulls you\b.*?\bto ([^!\n]+)/i,    // "... straight to Obsidian Depths!"
  ];

  const style = document.createElement('style');
  style.textContent = `
    #buddy-swirl { position: fixed; inset: 0; z-index: 100000; overflow: hidden; pointer-events: none; }
    #buddy-swirl .vortex { position: absolute; inset: 0;
      background: radial-gradient(circle, rgba(76, 29, 149, .75), rgba(24, 6, 48, .95)); }
    #buddy-swirl canvas { position: absolute; top: 50%; left: 50%; width: 150vmax; height: 150vmax; margin: -75vmax 0 0 -75vmax; }
    #buddy-swirl .glow { position: absolute; inset: 0;
      background: radial-gradient(circle, rgba(216, 180, 254, .8), rgba(168, 85, 247, .4) 14%, transparent 34%); }
    #buddy-swirl .place { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      padding: 0 16px; color: #fff; font-size: clamp(34px, 8vw, 96px); font-weight: 800; line-height: 1.1;
      letter-spacing: .04em; text-align: center; text-transform: uppercase;
      text-shadow: 0 0 4px #2e1065, 0 0 12px #2e1065, 0 0 28px #2e1065, 0 0 50px #7e22ce; }`;
  document.head.append(style);

  // Spiral arms that get wider and fainter away from the centre.
  function drawSpiral(canvas, arms, turns, colors) {
    const size = canvas.width = canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.translate(size / 2, size / 2);
    ctx.lineCap = 'round';
    const STEPS = 90;
    const point = (arm, t) => {
      const angle = (arm / arms + t ** 0.6 * turns) * Math.PI * 2;
      return [Math.cos(angle) * t * size / 2, Math.sin(angle) * t * size / 2];
    };
    for (let arm = 0; arm < arms; arm++) {
      ctx.strokeStyle = colors[arm % colors.length];
      for (let i = 0; i < STEPS; i++) {
        const t = i / STEPS;
        ctx.lineWidth = 2 + t * 46;
        ctx.beginPath();
        ctx.moveTo(...point(arm, t));
        ctx.lineTo(...point(arm, (i + 1) / STEPS));
        ctx.stroke();
      }
    }
    // Fade the whole drawing at once: see-through segments would show where they overlap.
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, size / 2);
    fade.addColorStop(0, 'rgba(0, 0, 0, .95)');
    fade.addColorStop(1, 'rgba(0, 0, 0, .3)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(-size / 2, -size / 2, size, size);
  }

  function addSwirl(overlay, name) {
    const vortex = document.createElement('div');
    vortex.className = 'vortex';
    const back = document.createElement('canvas');
    const front = document.createElement('canvas');
    const glow = document.createElement('div');
    glow.className = 'glow';
    drawSpiral(back, 5, 1.1, ['#6d28d9', '#4c1d95']);
    drawSpiral(front, 4, 1.6, ['#a855f7', '#d0a2f7', '#9333ea', '#e9d5ff']);
    vortex.append(back, front, glow);
    overlay.prepend(vortex); // behind the name

    const timing = { duration: SWIRL_MS, fill: 'both' };
    const peak = SWIRL_OPACITY;
    vortex.animate({ opacity: [0, peak, peak, 0], offset: [0, 0.2, 0.45, 1] }, timing);
    // No spinning or zooming for people who turned motion off on their device.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const spin = (el, degrees, from, to) => el.animate(
      { transform: [`scale(${from}) rotate(0deg)`, `scale(${to}) rotate(${degrees}deg)`] },
      { ...timing, easing: 'ease-out' },
    );
    spin(back, -50, 0.95, 1.1);
    spin(front, -100, 0.85, 1.15);
    name.animate({ transform: ['scale(.92)', 'scale(1)'] }, { ...timing, duration: 300, easing: 'ease-out' });
  }

  function showArrival(place, animated) {
    document.getElementById('buddy-swirl')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'buddy-swirl';
    const name = document.createElement('div');
    name.className = 'place';
    name.textContent = place;
    overlay.append(name);
    document.body.append(overlay);

    name.animate({ opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.65, 1] }, { duration: NAME_MS, fill: 'both' });
    if (animated) addSwirl(overlay, name);
    setTimeout(() => overlay.remove(), NAME_MS);
  }

  new MutationObserver((records) => {
    for (const line of records.flatMap((r) => [...r.addedNodes])) {
      if (line.nodeType !== 1) continue;
      const text = lineText(line).trim();
      const place = TELEPORT_RES.map((re) => text.match(re)?.[1]).find(Boolean);
      const effect = settingValue('teleportEffect');
      if (place && effect !== 'none') showArrival(place, effect === 'animated');
    }
  }).observe(log, { childList: true });
})();

// ===== Zones you can teleport to, in purple on the map =====

(function mapTeleports() {
  'use strict';

  const log = document.getElementById('terminal-log');
  const roomMeta = document.getElementById('room-meta');
  if (!log || !roomMeta) return;

  const style = document.createElement('style');
  style.textContent = '.buddy-zone.can-teleport { color: #d0a2f7; font-weight: 700; }';
  document.head.append(style);

  const colorZone = (el) => el.classList.toggle('can-teleport', teleportsTo(el.textContent).length > 0);

  // Puts each zone name in its own element. The whole map may be one message.
  function wrapZones(entry) {
    const time = lineTime(entry);
    if (entry.childNodes.length !== (time ? 2 : 1) || entry.lastChild.nodeType !== 3) return;
    const parts = [];
    let found = false;
    for (const line of entry.lastChild.data.split(/(?<=\n)/)) {
      const zone = line.match(MAP_ROW_RE)?.[1];
      if (!zone) { parts.push(line); continue; }
      found = true;
      const at = line.indexOf(zone);
      const el = document.createElement('span');
      el.className = 'buddy-zone';
      el.textContent = zone;
      colorZone(el);
      parts.push(line.slice(0, at), el, line.slice(at + zone.length));
    }
    if (found) entry.lastChild.replaceWith(...parts);
  }

  new MutationObserver((records) => {
    records.flatMap((r) => [...r.addedNodes]).filter((node) => node.nodeType === 1).forEach(wrapZones);
  }).observe(log, { childList: true });
  [...log.children].forEach(wrapZones);

  // Follows your bag and the town you're bound to: the game redraws the room panel with every update.
  new MutationObserver(() => log.querySelectorAll('.buddy-zone').forEach(colorZone)).observe(roomMeta, { childList: true });
})();

// ===== Reconnect when the connection is lost =====

// Phones pause a tab in the background, which drops the connection. Coming back to it
// reconnects by itself. Otherwise a button does, so the page needn't be refreshed.
(function reconnect() {
  'use strict';

  const app = document.getElementById('app');
  if (!app) return;

  const QUIET_MS = 12_000;       // the game sends something every second, so this long means it's gone
  const QUIET_BACK_MS = 4000;    // the same, just after coming back to the tab
  const BACK_MS = 30_000;        // how long after coming back we may reconnect by ourselves
  const TRY_MS = 10_000;         // how long an attempt gets
  const MAX_TRIES = 3;

  const style = document.createElement('style');
  style.textContent = `
    #buddy-offline { position: fixed; z-index: 9500; top: calc(8px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%);
      display: flex; align-items: center; gap: 12px; padding: 8px 8px 8px 14px; border: 1px solid var(--red); background: var(--panel);
      color: var(--text); box-shadow: 0 6px 20px rgba(0, 0, 0, .7); white-space: nowrap; }
    #buddy-offline button { min-height: 38px; padding: 4px 14px; border: 1px solid var(--green); background: var(--bg); color: var(--green);
      font: inherit; cursor: pointer; }
    #buddy-offline:not(.shown), #buddy-offline.trying button { display: none; }
    #buddy-offline.trying { padding: 8px 14px; }`;
  document.head.append(style);

  const box = document.createElement('div');
  box.id = 'buddy-offline';
  box.setAttribute('role', 'status');
  const text = document.createElement('span');
  const button = document.createElement('button');
  button.type = 'button';
  box.append(text, button);
  document.body.append(box);

  let socket = null;       // the one we're listening to
  let heardAt = Date.now();
  let backAt = -Infinity;  // when you last came back to the tab
  let tries = 0;
  let triedAt = 0;         // when the running attempt began, 0 if there's none

  // The login the game saved for "remember me", which it also uses when the page loads.
  function savedLogin() {
    try {
      const saved = JSON.parse(localStorage.getItem('askiiland_session'));
      return saved?.username && saved?.token && typeof connectAndLogin === 'function' ? saved : null;
    } catch { return null; }
  }

  function listenTo(current) {
    if (current === socket) return;
    socket = current;
    heardAt = Date.now();
    socket.addEventListener('message', () => { if (socket === current) heardAt = Date.now(); });
  }

  // The game reports every connection that ends: also the old one, which can take a while to notice
  // it's dead, and each attempt that fails. Only the one you're playing on matters.
  const gameLog = window.appendLog;
  if (typeof gameLog === 'function') {
    window.appendLog = (line, kind) => {
      if (/^Disconnected from server/.test(line) && (triedAt || ws?.readyState <= 1)) {
        const pill = document.getElementById('conn-pill');
        if (pill && !triedAt) { pill.textContent = '\u25CF online'; pill.className = 'status-pill clickable-pill'; }
        return;
      }
      gameLog(line, kind);
    };
  }

  function connect() {
    const login = savedLogin();
    if (!login) { location.reload(); return; }
    triedAt = Date.now();
    ws?.close();
    connectAndLogin(login.username, '', 'login', true, login.token); // as the game does when the page loads
    listenTo(ws);
    show();
  }

  function show() {
    box.classList.add('shown');
    box.classList.toggle('trying', triedAt > 0);
    text.textContent = triedAt ? 'Reconnecting\u2026' : 'Disconnected';
    button.textContent = savedLogin() ? 'Reconnect' : 'Refresh page';
  }

  function check() {
    // Logged out, or not logged in yet: nothing to get back to.
    if (document.visibilityState !== 'visible' || typeof ws === 'undefined' || !ws || app.classList.contains('hidden')) return;
    listenTo(ws);
    const now = Date.now();

    if (triedAt) {
      if (ws.readyState === 1 && heardAt > triedAt) { // we're back
        triedAt = 0;
        box.classList.remove('shown');
        buddyToasts?.show('Reconnected.', 'log-line');
        return;
      }
      // Refused right away: the phone's connection may still be waking up, so wait a little longer each time.
      if (now - triedAt < (ws.readyState <= 1 ? TRY_MS : 2500 * tries)) return;
      triedAt = 0; // didn't work
    } else {
      const quiet = now - Math.max(heardAt, backAt);
      if (ws.readyState <= 1 && quiet < (heardAt < backAt ? QUIET_BACK_MS : QUIET_MS)) {
        box.classList.remove('shown');
        if (now - backAt > BACK_MS) tries = 0;
        return;
      }
    }

    // By itself only after coming back to the tab. If you were cut off while looking at it, you may
    // have logged in somewhere else, and the two would keep kicking each other out.
    if (now - backAt < BACK_MS && tries < MAX_TRIES && savedLogin()) {
      tries++;
      connect();
    } else {
      show();
    }
  }

  button.addEventListener('click', () => connect());

  function cameBack() {
    if (document.visibilityState !== 'visible') return;
    backAt = Date.now();
    tries = 0;
    check();
  }
  document.addEventListener('visibilitychange', cameBack);
  window.addEventListener('pageshow', (e) => { if (e.persisted) cameBack(); });
  window.addEventListener('online', cameBack);
  setInterval(check, 1000);
})();

// ===== Skill icons =====

(function skillIcons() {
  'use strict';

  const skillsList = document.getElementById('skills-list');
  if (!skillsList) return;

  function addIcons() {
    for (const name of skillsList.querySelectorAll('.skill-top > span:first-child')) {
      if (name.querySelector('.buddy-icon')) continue;
      const icon = skillIcon(name.textContent);
      if (!icon) continue;
      const el = document.createElement('span');
      el.className = 'buddy-icon';
      el.style.cssText = 'display:inline-block;width:1.8em;'; // lines the names up
      el.textContent = icon;
      name.prepend(el);
    }
  }

  // The game redraws the rows every second.
  new MutationObserver(addIcons).observe(skillsList, { childList: true });
  addIcons();
})();

// ===== Collapsed skills: icon, bar and level on one line, XP/h below =====

(function collapseSkills() {
  'use strict';

  const list = document.getElementById('skills-list');
  const title = list?.closest('.sub-block')?.querySelector('.sub-title > span');
  if (!title) return;

  const style = document.createElement('style');
  style.textContent = `
    .buddy-short-skills { gap: 6px; }
    .buddy-short-skills .skill-row { flex-flow: row wrap; align-items: center; gap: 0 4px; }
    .buddy-short-skills .skill-top { display: contents; }
    .buddy-short-skills .skill-lvl { order: 1; margin-left: auto; }
    .buddy-short-skills .buddy-to-next { display: none; }
    .buddy-short-skills .axp-rate { order: 2; flex-basis: 100%; padding-left: 29px; } /* own line, under the bar */
    /* Hides the name but not the icon. A skill without an icon keeps its name. */
    .buddy-short-skills .skill-top > span:has(.buddy-icon) { font-size: 0; }
    .buddy-short-skills .buddy-icon { font-size: 14px; }`;
  document.head.append(style);

  const apply = (on) => list.classList.toggle('buddy-short-skills', on);
  const collapsed = Boolean(buddySettings.load().skillsCollapsed);
  title.after(collapseButton('Show each skill on one line', collapsed, (on) => {
    buddySettings.save({ skillsCollapsed: on });
    apply(on);
  }));
  apply(collapsed);

  // "[bar] 7000 xp to next": put the end in its own element, so it can be hidden.
  function splitBars() {
    for (const bar of list.querySelectorAll('.skill-bar')) {
      const text = bar.textContent;
      const at = text.indexOf(']') + 1;
      if (!at || bar.querySelector('.buddy-to-next')) continue;
      const rest = document.createElement('span');
      rest.className = 'buddy-to-next';
      rest.textContent = text.slice(at);
      bar.replaceChildren(text.slice(0, at), rest);
    }
  }
  // The game redraws the rows every second.
  new MutationObserver(splitBars).observe(list, { childList: true });
  splitBars();
})();

// ===== Buddy version in the welcome message =====

(function welcomeMessage() {
  'use strict';

  const log = document.getElementById('terminal-log');
  if (!log) return;

  // "Welcome back to Askiiland Online, name. Type 'help' for commands ..."
  const WELCOME_RE = /^(Welcome (?:back )?to Askiiland Online, .+?)\.\s*(Type .*)$/s;

  function rewrite(line) {
    if (line.nodeType !== 1 || line.dataset.buddy) return;
    const m = lineText(line).match(WELCOME_RE);
    if (!m) return;
    line.dataset.buddy = 'welcome'; // only once per line
    const name = document.createElement('strong');
    name.textContent = `askiiland-buddy v${BUDDY_NOTES[0].version}`;
    line.replaceChildren(...[lineTime(line)].filter(Boolean), `${m[1]}, you're using `, name, `. ${m[2]}`);
    log.scrollTop = log.scrollHeight; // the longer line may wrap
  }

  // Auto-login can print it before this script has loaded.
  [...log.children].forEach(rewrite);
  new MutationObserver((records) => {
    for (const { addedNodes } of records) addedNodes.forEach(rewrite);
  }).observe(log, { childList: true });
})();

// ===== Ghost: shown with your buffs for as long as you're dead =====

(function ghostBuff() {
  'use strict';

  const bar = document.getElementById('buffs-bar');
  const roomMeta = document.getElementById('room-meta');
  if (!bar || !roomMeta) return;

  // For once the game's own debuff has run out.
  const pill = document.createElement('span');
  pill.className = 'buff-pill buddy-ghost';
  pill.textContent = '\u{1F47B} Ghost';
  const style = document.createElement('style');
  style.textContent = `
    #buffs-bar .buddy-ghost { cursor: pointer; }
    #buddy-ghost-tip { position: fixed; z-index: 99999; box-sizing: border-box; width: max-content; padding: 4px 9px;
      border: 1px solid var(--border-bright); background-color: #0c1116; color: var(--text); font-size: 12.5px; line-height: 1.45; pointer-events: none; }`;
  document.head.append(style);

  // A tooltip on ours. Our own, as the game replaces what's in the bar every second, which closes the browser's.
  // A click tells the rest, on the game's debuff as well.
  const tip = document.createElement('div');
  tip.id = 'buddy-ghost-tip';
  tip.className = 'guide-tooltip hidden'; // themed like the game's
  tip.setAttribute('role', 'tooltip');
  tip.textContent = 'Ready to revive';
  document.body.append(tip);
  let mouse = null; // [x, y] while over the bar

  function showTip() {
    const over = Boolean(mouse) && pill.contains(document.elementFromPoint(...mouse));
    tip.classList.toggle('hidden', !over);
    if (!over) return;
    const { left, top, bottom } = pill.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(left, innerWidth - tip.offsetWidth - 8))}px`;
    const below = bottom + 6;
    tip.style.top = `${below + tip.offsetHeight < innerHeight ? below : Math.max(8, top - tip.offsetHeight - 6)}px`;
  }

  // The game empties or hides the bar with every update.
  function mark() {
    const debuff = ghostDebuff();
    if (debuff) bar.children[currentState.player.buffs.indexOf(debuff)]?.classList.add('buddy-ghost');
    if (debuff || !isGhost()) { pill.remove(); return; }
    if (bar.firstChild !== pill) bar.prepend(pill);
    bar.classList.remove('hidden');
  }
  function update() {
    if (typeof currentState === 'undefined' || !currentState?.player) return;
    mark();
    showTip();
  }
  new MutationObserver(update).observe(roomMeta, { childList: true });
  update();

  // Wherever the mouse is, as the bar can come and go under it.
  document.addEventListener('mousemove', (e) => {
    const over = bar.contains(e.target);
    if (!over && !mouse) return;
    mouse = over ? [e.clientX, e.clientY] : null;
    showTip();
  });
  document.documentElement.addEventListener('mouseleave', () => { mouse = null; showTip(); });
  bar.addEventListener('click', (e) => { // by place, as it may have been replaced since you pressed
    if (document.elementFromPoint(e.clientX, e.clientY)?.closest('.buddy-ghost')) buddyToasts?.show(ghostTip(), 'log-line');
  });
})();

// ===== Quest log: ongoing quests first =====

(function questLog() {
  'use strict';

  const body = document.getElementById('quests-body');
  const openBtn = document.getElementById('open-quests-btn');
  if (!body || !openBtn || typeof questListFilter === 'undefined') return;

  // As tall as the screen whatever is in it, with the list and the quest each scrolling on their own.
  const style = document.createElement('style');
  style.textContent = `
    #quests-modal .modal-box { height: calc(100vh - 20px); height: calc(100dvh - 20px); max-height: none; }
    #quests-body { flex: 1 1 auto; min-height: 0; }
    #quests-body:has(> .q2-grid) { display: flex; overflow: hidden; }
    #quests-body > .q2-grid { flex: 1; min-width: 0; min-height: 0; grid-template-rows: minmax(0, 1fr); }
    #quests-body .q2-list { flex: 1; min-height: 0; max-height: none; }
    /* Of the quest you picked, only the objectives or clues scroll, not its title and tabs. */
    #quests-body .q2-detail { display: flex; flex-direction: column; min-height: 0; max-height: none; overflow: hidden; }
    #quests-body .q2-detail > * { flex: none; }
    #quests-body .q2-detail > :is(.q2-dossier-body, .q2-avail-card) { flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
    #quests-body .q2-dossier-body > * { flex: none; }
    @media (max-width: 800px) {
      /* Half for the list, half for the quest you picked. */
      #quests-body > .q2-grid { display: flex; flex-direction: column; gap: 10px; }
      #quests-body .q2-left-col { flex: 1 1 0; min-height: 0; }
      #quests-body .q2-list { border-right: 0; padding-right: 0; }
      #quests-body .q2-detail { flex: 1 1 0; padding: 8px 0 0; border-top: 1px dashed var(--border-bright); }
      #quests-body .q2-detail-tabs { margin-bottom: 6px; }
    }
    @media (max-width: 800px) and (max-height: 560px) { /* no room for that */
      #quests-body .q2-detail { overflow-y: auto; }
      #quests-body .q2-detail > :is(.q2-dossier-body, .q2-avail-card) { flex: none; }
    }
    #quests-body .q2-item { flex-shrink: 0; }`;
  document.head.append(style);

  // The game's tabs, in our order: [its label, ours]
  const TABS = [['ONGOING'], ['UNCOMPLETED', 'NOT STARTED'], ['DONE']];

  function arrange() {
    const row = body.querySelector('.q2-left-col > .q2-tab-row');
    if (!row) return;
    const tabs = [...row.children];
    const rank = (tab) => {
      const at = TABS.findIndex(([label]) => tab.textContent.startsWith(label));
      return at < 0 ? TABS.length : at; // ones we don't know go last
    };
    row.append(...tabs.sort((a, b) => rank(a) - rank(b)));
    for (const tab of tabs) {
      for (const [label, ours] of TABS) if (ours && tab.textContent.startsWith(label)) tab.textContent = tab.textContent.replace(label, ours);
    }
    const none = body.querySelector('.q2-list > .muted');
    if (none) none.textContent = none.textContent.replace(/No uncompleted quests.*/, 'No quests left to start right now.');
  }

  // The game starts at the top of the objectives or clues each time it redraws them. Go back to where you were.
  const readingNow = () => ['.q2-dossier-title', '.q2-detail-tabs .active']
    .map((part) => body.querySelector(part)?.textContent.replace(/\(\d+\)$/, '')).join();
  const drawGame = window.renderQuestsModal;
  if (typeof drawGame === 'function') {
    window.renderQuestsModal = (...args) => {
      const before = readingNow();
      const top = body.querySelector('.q2-dossier-body')?.scrollTop;
      drawGame(...args);
      if (top && readingNow() === before) body.querySelector('.q2-dossier-body').scrollTop = top;
    };
  }

  // A quest you just picked is shown whole in the list.
  let picked = null;
  function showPicked() {
    const list = body.querySelector('.q2-list');
    const item = list?.querySelector('.q2-item.active');
    const title = item?.querySelector('.q2-item-title')?.textContent;
    if (!title || title === picked) return; // you may have scrolled away from it since
    picked = title;
    const box = list.getBoundingClientRect();
    const { top, bottom } = item.getBoundingClientRect();
    if (bottom > box.bottom) list.scrollTop += bottom - box.bottom;
    else if (top < box.top) list.scrollTop -= box.top - top;
  }

  // Before the game's own click, which draws it.
  function startOnOngoing() {
    const { quests, availableQuests } = currentState?.player ?? {};
    const ongoing = quests?.some((q) => q.status === 'active');
    questListFilter = ongoing || !availableQuests?.length ? 'active' : 'uncompleted';
  }

  questListFilter = 'active';
  openBtn.addEventListener('click', startOnOngoing, true);
  new MutationObserver(() => { arrange(); showPicked(); }).observe(body, { childList: true }); // the game redraws it all at once
  arrange();
})();

// ===== Buddy tab in the game's patch notes window =====

(function patchNotesTab() {
  'use strict';

  const gameBody = document.getElementById('patch-body');
  if (!gameBody) return;

  // Same markup as the game's own notes, so it gets the same look.
  const make = (tag, className, ...content) => {
    const el = document.createElement(tag);
    el.className = className;
    el.append(...content);
    return el;
  };

  const buddyBody = make('div', 'modal-body hidden', ...BUDDY_NOTES.map((note) =>
    make('div', 'quest-card',
      make('div', 'quest-header',
        make('span', 'p-self', `[v${note.version}] ${note.title}`),
        make('span', 'muted', note.date)),
      make('div', 'quest-clues-list',
        ...note.changes.map((change) => make('div', 'quest-clue', `· ${change}`))))));
  buddyBody.id = 'buddy-patch-body';

  addBuddyTab(gameBody, buddyBody);
})();

// ===== Click an unlock in the skill guide to inspect it =====

(function guideInspect() {
  'use strict';

  const body = document.getElementById('guide-body');
  if (!body) return;

  // Columns: level, type, unlock name, details.
  const NAME_CELL = '.ascii-table tbody td:nth-child(3)';

  const style = document.createElement('style');
  style.textContent = `
    #guide-body ${NAME_CELL} { cursor: pointer; }
    #guide-body ${NAME_CELL}:hover { text-decoration: underline; text-underline-offset: 3px; }`;
  document.head.append(style);

  body.addEventListener('click', (e) => {
    const name = e.target.closest(NAME_CELL)?.textContent.trim().toLowerCase();
    if (!name) return;
    // This window would cover the answer.
    document.getElementById('guide-close-btn')?.click();
    document.dispatchEvent(new CustomEvent('buddy:send', { detail: `inspect ${name}` }));
  });
})();

// ===== Inventory sorted by name, then biggest stack first =====

(function sortInventory() {
  'use strict';

  const list = document.getElementById('inv-list');
  if (!list) return;

  function sort() {
    const rows = [...list.querySelectorAll('.inv-row')].map(readInvRow);
    rows.sort((a, b) => a.name.localeCompare(b.name) || b.qty - a.qty);
    // The list is a flex column, so this reorders it without moving the game's elements.
    rows.forEach(({ row }, i) => { row.style.order = i; });
  }

  // The game redraws the list every second.
  new MutationObserver(sort).observe(list, { childList: true });
  sort();
})();

// ===== Item colors in the inventory, bank, market and stall =====

(function itemColors() {
  'use strict';

  // The game redraws both every second.
  function colorItems(container, selector) {
    if (!container) return;
    const paint = () => {
      for (const label of container.querySelectorAll(selector)) {
        paintItem(label, label.textContent.replace(/^·\s*/, '').trim());
      }
    };
    new MutationObserver(paint).observe(container, { childList: true });
    paint();
  }

  colorItems(document.getElementById('inv-list'), '.inv-row > span:first-child');
  colorItems(document.getElementById('modal-body'), 
    '.bank-item-name, .ascii-table tbody td:first-child'); // bank and bag, market and stall
})();

// ===== Crafting window: all skills at once, and "Craft..." from the right-click menu =====

(function craftWindow() {
  'use strict';

  const modal = document.getElementById('craft-modal');
  const search = document.getElementById('craft-search');
  const tabs = document.getElementById('craft-tabs');
  const body = document.getElementById('craft-body');
  if (!modal || !search || !tabs || !body) return;

  // ---- No skill selected: show them all ----

  let all = true;
  const drawGame = window.renderCraftModal; // for the skill in craftSkillTab
  const openWindow = window.openCraftModal;

  // In the order of the game's tabs.
  const SKILLS = [['fishing', 'Cook'], ['mining_smithing', 'Smith'], ['wood_fletching', 'Fletch'], ['glyphcraft', 'Glyph'], ['alchemy', 'Alchemy']];

  // ---- X: craft any amount, between the game's x5 and ALL ----

  const VERBS = { fishing: 'cook', mining_smithing: 'smith', wood_fletching: 'fletch', glyphcraft: 'inscribe', alchemy: 'brew' };

  function addAmountButton(row, verb) {
    const all = [...row.querySelectorAll('.craft-btns-v2 button')].find((btn) => btn.textContent.startsWith('ALL'));
    const name = row.querySelector('.craft-name')?.textContent.replace(/ \(x\d+\)$/, ''); // "iron whetstone (x3)"
    if (!all || !name || !verb) return; // can't be crafted now
    const max = Number(all.textContent.match(/\d+/)?.[0]) || 1;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mini-btn';
    btn.textContent = 'X';
    btn.title = 'Craft any amount';
    btn.addEventListener('click', () => askHowMany(`${verb[0].toUpperCase()}${verb.slice(1)} how many ${name}?`, 'Craft', max, (wanted) => {
      document.dispatchEvent(new CustomEvent('buddy:send', { detail: `${verb} ${name} ${Math.min(wanted, max)}` }));
      modal.classList.add('hidden'); // like the game's buttons
    }));
    all.before(btn);
  }

  function drawOne() {
    drawGame();
    body.querySelectorAll('.craft-row-v2').forEach((row) => addAmountButton(row, VERBS[craftSkillTab]));
  }

  // Has the game draw each skill, and puts the lists together. The rows stay the game's own.
  function drawAll() {
    const before = craftSkillTab;
    const scroll = body.scrollTop;
    const drawn = [];
    let none = null;
    try {
      for (const [key, label] of SKILLS) {
        craftSkillTab = key;
        drawOne();
        if (!body.querySelector('.craft-name, .craft-cat-hdr')) { none ??= body.firstElementChild; continue; }
        for (const header of body.querySelectorAll('.craft-cat-hdr')) {
          header.textContent = header.textContent.replace(/^(\W*)/, `$1${label}: `);
        }
        drawn.push(...body.children);
        body.replaceChildren();
      }
    } finally {
      craftSkillTab = before;
    }
    if (none) none.textContent = none.textContent.replace(' in this skill', '');
    body.replaceChildren(...(drawn.length ? drawn : [none].filter(Boolean)));
    body.scrollTop = scroll;
    for (const tab of tabs.children) tab.classList.remove('active');
    const level = document.querySelector('#craft-station-bar b');
    if (level) level.textContent = 'ALL SKILLS';
  }

  if (typeof drawGame === 'function' && typeof openWindow === 'function' && typeof craftSkillTab !== 'undefined') {
    window.renderCraftModal = () => {
      if (all && recipesCache && currentState) drawAll();
      else drawOne();
      for (const tab of tabs.children) tab.title = tab.classList.contains('active') ? 'Click again to show all skills' : '';
    };
    // It opens on all skills, unless you picked one: [BREW ELIXIRS], or a skill's right-click menu.
    // The room's [CRAFT] button names a skill too, but only by what's in the room.
    let fromCraftButton = false;
    document.getElementById('room-quick-actions')?.addEventListener('click', (e) => {
      fromCraftButton = /CRAFT|KILN/.test(e.target.closest('button')?.textContent ?? '');
    }, true);
    window.openCraftModal = (skill = null) => {
      all = !skill || fromCraftButton;
      fromCraftButton = false;
      return openWindow(skill);
    };
    // Before the game's own click, which redraws.
    tabs.addEventListener('click', (e) => {
      const tab = e.target.closest('button');
      if (tab) all = tab.classList.contains('active');
    }, true);
  }

  // ---- "Craft..." ----

  function setSearch(text) {
    search.value = text;
    search.dispatchEvent(new Event('input', { bubbles: true }));
  }

  let ours = false; // whether we typed what's in the search field

  document.addEventListener('buddy:craft', ({ detail }) => {
    setSearch(detail);
    ours = true;
    // "All", as the item may not be a favorite, or craftable right now.
    document.querySelector('#craft-filters [data-cfilter="all"]')?.click();
    document.getElementById('open-craft-btn')?.click();
    body.scrollTop = 0;
  });

  // The game keeps the search after closing. Fine for your own, but not for one we typed.
  search.addEventListener('input', (e) => { if (e.isTrusted) ours = false; });
  new MutationObserver(() => {
    if (!modal.classList.contains('hidden') || !ours) return;
    ours = false;
    setSearch('');
  }).observe(modal, { attributeFilter: ['class'] });
})();

// ===== Bank buttons: 1, X, STACK, ALL, and withdrawing takes what fits =====

(function bankButtons() {
  'use strict';

  const body = document.getElementById('modal-body');
  if (!body) return;

  const style = document.createElement('style');
  style.textContent = `
    .bank-pane-v2 { min-width: 0; } /* a long name must not push the buttons off the screen */
    .bank-row-v2 .mini-btn { margin-left: 0; }
    .bank-col-hdr, .bank-row-v2 { grid-template-columns: 16px minmax(0, 1fr) 32px 58px 136px; }
    /* On phones the buttons go under the name, or there's no room left for it. */
    @media (max-width: 600px) {
      .bank-col-hdr, .bank-row-v2 { grid-template-columns: 16px minmax(0, 1fr) 40px 58px; }
      .bank-col-hdr > :last-child { display: none; }
      .bank-row-v2 .bank-item-name { white-space: normal; }
      .bank-row-v2 .bank-btn-group { grid-column: 2 / -1; gap: 6px; }
      .bank-row-v2 .mini-btn { padding: 4px 12px; font-size: 12px; }
    }`;
  document.head.append(style);

  const send = (cmd) => document.dispatchEvent(new CustomEvent('buddy:send', { detail: cmd }));
  const total = (items, name) => (items ?? []).reduce((sum, item) => sum + (item.name === name ? item.qty : 0), 0);
  const stored = (name) => total(currentState?.player?.bank, name);
  const noRoom = (name) => buddyToasts?.show(`No room for ${name} in your bag.`, 'log-line');

  // The most you can move right now.
  const most = (verb, name) => (verb === 'withdraw'
    ? Math.min(stored(name), roomFor(name))
    : total(currentState?.player?.inventory, name));

  function askAmount(verb, name) {
    const max = most(verb, name);
    if (!max) {
      if (verb === 'withdraw' && stored(name)) noRoom(name);
      return;
    }
    const label = verb === 'withdraw' ? 'Withdraw' : 'Deposit';
    askHowMany(`${label} how many ${name}?`, label, max, (wanted) => {
      const amount = Math.min(wanted, most(verb, name)); // things may have moved since
      if (amount > 0) send(`${verb} ${name} ${amount}`);
      else if (verb === 'withdraw' && stored(name)) noRoom(name);
    });
  }

  function moveStack(verb, name) {
    const amount = Math.min(most(verb, name), upToStack(name, Infinity));
    if (amount) send(`${verb} ${name} ${amount}`);
    else if (verb === 'withdraw' && stored(name)) noRoom(name);
  }

  // The game draws 1, 10, ALL, and leaves out 10 and ALL when there are too few.
  // Here there are always the same four, so every column lines up.
  function arrange(group) {
    const buttons = [...group.querySelectorAll('button')];
    const one = buttons.find((b) => /^[-+]1$/.test(b.textContent));
    const name = group.parentElement.querySelector('.bank-item-name')?.textContent.trim();
    if (!one || !name) return;
    const label = one.textContent === '-1' ? 'Withdraw' : 'Deposit';
    const verb = label.toLowerCase();
    const make = (text, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mini-btn';
      b.textContent = text;
      b.title = `${label} ${text} ${name}`;
      b.addEventListener('click', (e) => {
        e.stopPropagation(); // clicking the row itself moves some too
        onClick();
      });
      return b;
    };
    const all = buttons.find((b) => b.textContent === 'ALL') ?? make('ALL', () => send(`${verb} ${name} all`));
    group.replaceChildren(one, make('X', () => askAmount(verb, name)), make('STACK', () => moveStack(verb, name)), all);
  }

  const arrangeAll = () => body.querySelectorAll('.bank-btn-group').forEach(arrange);
  new MutationObserver(arrangeAll).observe(body, { childList: true }); // redrawn with every update
  arrangeAll();

  function withdrawAll(name) {
    const room = roomFor(name);
    if (room >= stored(name)) send(`withdraw ${name} all`);
    else if (room) send(`withdraw ${name} ${room}`);
    else noRoom(name);
  }

  document.addEventListener('buddy:deposit', ({ detail: name }) => askAmount('deposit', name));
  // From the right-click menu and the Bank tab.
  document.addEventListener('buddy:withdraw', ({ detail: { name, amount } }) => {
    if (amount === 'ask') askAmount('withdraw', name);
    else if (amount === 'stack') moveStack('withdraw', name);
    else withdrawAll(name);
  });

  // Withdrawing ALL: with the button, or by clicking the row while the game's Row-Click is on ALL.
  function withdrawsAll(target, row) {
    if (!row?.querySelector('.bank-btn-group')?.textContent.startsWith('-')) return false; // in your bag
    const btn = target.closest('button');
    return btn ? btn.textContent === 'ALL' : /^Click row to withdraw ALLx/.test(row.title);
  }

  // Runs before the game's own click, which sends "withdraw X all".
  body.addEventListener('click', (e) => {
    const row = e.target.closest('.bank-row-v2');
    if (!withdrawsAll(e.target, row)) return;
    const name = row.querySelector('.bank-item-name').textContent.trim();
    if (!name || !stored(name)) return;
    if (roomFor(name) >= stored(name)) return; // it all fits: the button's own click does it
    e.stopPropagation();
    withdrawAll(name);
  }, true);
})();

// ===== Market buttons: BUY 1, X, STACK, ALL =====

(function marketButtons() {
  'use strict';

  const body = document.getElementById('modal-body');
  if (!body) return;

  // On phones, only make the buttons fit: two by two within their own column.
  const style = document.createElement('style');
  style.textContent = `
    @media (max-width: 600px) {
      .buddy-market :is(th, td) { padding-left: 3px; padding-right: 3px; }
      .buddy-market .buys { display: inline-grid; grid-template-columns: 41px 41px; gap: 3px; }
      .buddy-market .buys .mini-btn { margin: 0; padding: 3px 0; }
    }`;
  document.head.append(style);

  const send = (cmd) => document.dispatchEvent(new CustomEvent('buddy:send', { detail: cmd }));

  // What's for sale changes all the time, so this looks it up again on every click.
  const find = ({ seller, name, price }) => currentState.room.marketListings?.find((l) => l.seller === seller && l.name === name && l.price === price);

  // The most you can buy right now: what's left, what fits in your bag and what you can pay for.
  function most(wanted) {
    const listing = find(wanted);
    if (!listing) return { max: 0, why: `${wanted.name} from ${wanted.seller} is no longer for sale at ${wanted.price} gp.` };
    const room = roomFor(listing.name);
    if (!room) return { max: 0, why: `No room for ${listing.name} in your bag.` };
    const paid = listing.price > 0 ? Math.floor(currentState.player.gold / listing.price) : Infinity;
    if (!paid) return { max: 0, why: `You can't afford ${listing.name}.` };
    return { max: Math.min(listing.qty, room, paid) };
  }

  function buy(wanted, amount) {
    const { max, why } = most(wanted);
    if (max) send(`buy ${wanted.seller} ${wanted.name} ${Math.min(amount, max)}`);
    else buddyToasts?.show(why, 'log-line');
  }

  function askAmount(wanted) {
    const { max, why } = most(wanted);
    if (max) askHowMany(`Buy how many ${wanted.name} at ${wanted.price} gp each?`, 'Buy', max, (amount) => buy(wanted, amount));
    else buddyToasts?.show(why, 'log-line');
  }

  // The game draws BUY 1, and BUY 5 from 5 up.
  function arrange(row) {
    const cell = row.querySelector('.action-cell');
    const buttons = [...cell.querySelectorAll('button')];
    const one = buttons.find((b) => b.textContent === 'BUY 1');
    if (!one) return; // your own
    const [name, seller, , price] = [...row.cells].map((c) => c.textContent.trim());
    const wanted = { name, seller, price: parseFloat(price) };
    const make = (text, title, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mini-btn';
      b.textContent = text;
      b.title = title;
      b.addEventListener('click', onClick);
      return b;
    };
    const buys = document.createElement('span');
    buys.className = 'buys';
    buys.append(one,
      make('X', `Buy any amount of ${name}`, () => askAmount(wanted)),
      make('STACK', `Buy up to one stack of ${name}`, () => buy(wanted, upToStack(name, Infinity))),
      make('ALL', `Buy as many ${name} as you can carry and pay for`, () => buy(wanted, Infinity)));
    cell.replaceChildren(buys);
  }

  function arrangeAll() {
    const table = body.querySelector(':scope > .ascii-table');
    // My Stall has tables too, with other columns.
    if (table?.rows[0]?.cells[1]?.textContent !== 'SELLER') return;
    table.classList.add('buddy-market');
    for (const row of table.tBodies[0].rows) arrange(row);
  }
  new MutationObserver(arrangeAll).observe(body, { childList: true }); // redrawn with every update
  arrangeAll();
})();

// ===== Full stacks in yellow, and a button to collapse stacks =====

(function inventoryStacks() {
  'use strict';

  const list = document.getElementById('inv-list');
  const header = list?.closest('.inv-block')?.querySelector('.sub-title');
  if (!header) return;

  const FULL_COLOR = '#ffd84a';
  let collapsed = Boolean(buddySettings.load().collapsed);

  const style = document.createElement('style');
  style.textContent = `
    .buddy-merged { display: none !important; }
    .buddy-stacks { color: var(--muted); font-size: 12px; }
    #buddy-collapse { align-self: flex-start; margin-bottom: 9px; }`;
  document.head.append(style);

  // [10, 10, 10, 10, 10, 3] -> "(5 * 10 + 3)"
  function describeStacks(sizes) {
    const counts = new Map();
    for (const size of [...sizes].sort((a, b) => b - a)) counts.set(size, (counts.get(size) ?? 0) + 1);
    return `(${[...counts].map(([size, n]) => (n > 1 ? `${n} * ${size}` : size)).join(' + ')})`;
  }

  function render() {
    list.classList.toggle('buddy-collapsed', collapsed);
    const items = new Map(); // name -> its rows, in the game's order
    for (const row of list.querySelectorAll('.inv-row')) {
      row.querySelector('.buddy-stacks')?.remove();
      const item = readInvRow(row);
      if (!items.has(item.name)) items.set(item.name, []);
      items.get(item.name).push(item);
    }
    const player = typeof currentState === 'undefined' ? null : currentState?.player;
    const bagFull = player ? player.inventory.length >= player.maxSlots : false;
    for (const [name, stacks] of items) {
      const cap = stackCap(name);
      const merge = collapsed && stacks.length > 1;
      stacks.forEach(({ row, qty }, i) => {
        row.classList.toggle('buddy-merged', merge && i > 0);
        const first = merge && i === 0;
        const qtyEl = row.querySelector('.inv-qty');
        qtyEl.textContent = `x${first ? stacks.reduce((sum, s) => sum + s.qty, 0) : qty}`;
        // Exactly the cap: a stack over it means our number is out of date.
        // Collapsed, the number stands for all you have, so it's only full when
        // there's no room for even one more: no free slot to start a new stack.
        const full = collapsed ? bagFull && stacks.every((s) => s.qty === cap) : qty === cap;
        qtyEl.style.color = full ? FULL_COLOR : '';
        if (!first) return;
        const detail = document.createElement('span');
        detail.className = 'buddy-stacks';
        detail.textContent = describeStacks(stacks.map((s) => s.qty));
        row.querySelector('span').after(detail);
      });
    }
  }

  const button = collapseButton('Combine stacks of the same item', collapsed, (on) => {
    collapsed = on;
    buddySettings.save({ collapsed });
    render();
  });
  button.id = 'buddy-collapse';
  header.after(button);

  // Only for the bag, not the EQUIP tab.
  const showButton = () => button.classList.toggle('hidden', list.classList.contains('hidden'));
  new MutationObserver(showButton).observe(list, { attributeFilter: ['class'] });
  showButton();

  // The game redraws the list every second.
  new MutationObserver(render).observe(list, { childList: true });
  render();
})();

// ===== Flash inventory rows that change =====

(function flashChanges() {
  'use strict';

  const list = document.getElementById('inv-list');
  if (!list) return;

  const FADE_MS = 900;
  const ADDED = 'rgba(108, 240, 139, .45)';
  const REMOVED = 'rgba(235, 122, 122, .45)';

  let before = null;         // name -> stack sizes, biggest first; null until the first draw
  const flashes = new Map(); // "name#index", or "name" when collapsed -> { color, start }

  // name -> [{ row, qty }], biggest stack first
  function readRows() {
    const items = new Map();
    for (const item of [...list.querySelectorAll('.inv-row')].map(readInvRow)) {
      if (!items.has(item.name)) items.set(item.name, []);
      items.get(item.name).push(item);
    }
    for (const stacks of items.values()) stacks.sort((a, b) => b.qty - a.qty);
    return items;
  }

  const total = (sizes) => sizes.reduce((sum, n) => sum + n, 0);

  // Flashes the row if it changed, or carries on a flash from before the redraw.
  function flashRow(row, key, change, now) {
    if (before && change) flashes.set(key, { color: change > 0 ? ADDED : REMOVED, start: now });
    const flash = flashes.get(key);
    if (!flash) return;
    const elapsed = now - flash.start;
    if (elapsed >= FADE_MS) { flashes.delete(key); return; }
    row.animate({ backgroundColor: [flash.color, 'transparent'] }, { duration: FADE_MS, easing: 'ease-out' })
      .currentTime = elapsed;
  }

  function update() {
    const items = readRows();
    const now = Date.now();
    for (const [name, stacks] of items) {
      const old = before?.get(name) ?? [];
      // Collapsed: one row stands for all the stacks.
      if (stacks.some(({ row }) => row.classList.contains('buddy-merged'))) {
        const { row } = stacks.find((s) => !s.row.classList.contains('buddy-merged'));
        flashRow(row, name, total(stacks.map((s) => s.qty)) - total(old), now);
        continue;
      }
      stacks.forEach(({ row, qty }, i) => {
        // A whole stack went away: show it on the last one that's left.
        const lostStack = i === stacks.length - 1 && old.length > stacks.length;
        flashRow(row, `${name}#${i}`, qty - (old[i] ?? 0) || (lostStack ? -1 : 0), now);
      });
    }
    before = new Map([...items].map(([name, stacks]) => [name, stacks.map((s) => s.qty)]));
  }

  new MutationObserver(update).observe(list, { childList: true });
})();

// ===== Click an item to use, eat, equip or burn it =====

// Replaces the game's buttons on each row. A line under the list says what a
// click will do. By touch, the first tap selects and the second one does it.
(function clickItems() {
  'use strict';

  const list = document.getElementById('inv-list');
  const block = list?.closest('.inv-block');
  if (!block) return;

  const DESELECT_MS = 8000; // so an old selection can't turn a tap into an action
  const SHIFT_MS = 500;     // ignore clicks this soon after another item slid under the mouse

  const style = document.createElement('style');
  style.textContent = `
    #inv-list .inv-act-btn, #inv-list .inv-req-lock { display: none; }
    #inv-list .buddy-selected { background: rgba(242, 190, 99, .16); }
    #buddy-item-line { flex: none; margin-top: 8px; padding: 4px 8px; border: 1px solid var(--border-bright);
      background: var(--bg); color: var(--text); font: inherit; font-size: 12.5px; line-height: 1.5; text-align: left;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #buddy-item-line strong { color: var(--amber); }
    #buddy-item-line .muted { color: var(--muted); }
    #buddy-item-line { position: sticky; bottom: 6px; z-index: 1; } /* for when the whole panel scrolls */`;
  document.head.append(style);

  const line = document.createElement('button');
  line.id = 'buddy-item-line';
  line.type = 'button';
  line.addEventListener('mousedown', (e) => e.preventDefault()); // keep the cursor in the command box
  block.append(line);

  let mouse = null;     // { x, y } while the mouse is over the list
  let hovered = null;   // name of the item under the mouse
  let shiftedAt = 0;    // when a redraw last put another item under the mouse
  let selected = null;  // tapped item: { name, index } among the rows with that name
  let deselectTimer = 0;
  let touch = matchMedia('(hover: none)').matches;

  const rowName = (row) => (row ? readInvRow(row).name : null);
  const rowsOf = (name) => [...list.querySelectorAll('.inv-row')].filter((row) => rowName(row) === name);
  const rowAt = ({ x, y }) => document.elementFromPoint(x, y)?.closest('#inv-list .inv-row');
  const actionFor = (name) => itemAction(name) ?? 'inspect';

  function drawLine() {
    const name = selected?.name ?? hovered;
    line.disabled = !name;
    if (!name) {
      const hint = document.createElement('span');
      hint.className = 'muted';
      hint.textContent = touch ? 'tap an item' : 'hover an item';
      line.replaceChildren(hint);
      return;
    }
    const verb = document.createElement('strong');
    verb.textContent = actionFor(name);
    line.replaceChildren(verb, ` ${name}`);
    const locked = currentState?.player?.inventory?.find((i) => i.name === name)?.reqLocked;
    if (locked) {
      const why = document.createElement('span');
      why.className = 'muted';
      why.textContent = ` (needs ${String(locked).replace(/[[\]]/g, '')})`;
      line.append(why);
    }
  }

  function select(name, index) {
    clearTimeout(deselectTimer);
    selected = name ? { name, index } : null;
    if (selected) deselectTimer = setTimeout(() => select(null), DESELECT_MS);
    refresh();
  }

  function act(name) {
    const action = actionFor(name);
    document.dispatchEvent(new CustomEvent('buddy:send', { detail: `${action} ${name}` }));
    if (action === 'inspect') select(null);
    else if (selected) select(selected.name, selected.index); // stays selected, to eat several
  }

  function refresh() {
    list.querySelectorAll('.buddy-selected').forEach((row) => row.classList.remove('buddy-selected'));
    if (selected) {
      const rows = rowsOf(selected.name);
      if (rows.length) (rows[selected.index] ?? rows[0]).classList.add('buddy-selected');
      else { clearTimeout(deselectTimer); selected = null; } // none left
    }
    drawLine();
  }

  // ---- Mouse: hover shows, click does ----

  list.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    touch = false;
    mouse = { x: e.clientX, y: e.clientY };
    const name = rowName(e.target.closest('.inv-row'));
    if (name === hovered && !selected) return;
    hovered = name;
    shiftedAt = 0; // you moved there yourself
    select(null);
  });
  list.addEventListener('pointerleave', () => { mouse = null; hovered = null; drawLine(); });

  // ---- Touch: tap to select, tap again to do it ----

  list.addEventListener('pointerdown', (e) => { touch = e.pointerType !== 'mouse'; }, true);

  // Runs before the game's own click, which would inspect.
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.inv-row');
    if (!row || e.target.closest('.buddy-deposit')) return;
    e.stopPropagation();
    const name = rowName(row);
    if (smallScreen.matches) { // everything you can do with it
      document.dispatchEvent(new CustomEvent('buddy:menu-of', { detail: { el: row, x: e.clientX, y: e.clientY } }));
    } else if (touch) {
      if (selected?.name === name) act(name);
      else select(name, rowsOf(name).indexOf(row));
    } else if (Date.now() - shiftedAt > SHIFT_MS) {
      act(name);
    }
  }, true);

  line.addEventListener('click', () => { if (selected) act(selected.name); });

  // The game redraws the list every second.
  function redrawn() {
    for (const row of list.querySelectorAll('.inv-row')) row.removeAttribute('title'); // "Click to inspect ..."
    if (mouse) {
      const name = rowName(rowAt(mouse));
      if (name !== hovered) shiftedAt = Date.now();
      hovered = name;
    }
    refresh();
  }
  new MutationObserver(redrawn).observe(list, { childList: true });

  // Only for the bag, not the EQUIP tab.
  const showLine = () => line.classList.toggle('hidden', list.classList.contains('hidden'));
  new MutationObserver(showLine).observe(list, { attributeFilter: ['class'] });
  showLine();
  redrawn();
})();

// ===== Talking to someone: a window in the middle of the screen =====

// The game has it under the terminal, where there's little room for it.
(function talkWindow() {
  'use strict';

  const app = document.getElementById('app');
  const talk = document.getElementById('dialogue-drawer');
  if (!app || !talk) return;

  const style = document.createElement('style');
  style.textContent = `
    #app > #dialogue-drawer { position: fixed; inset: 0; z-index: 40; box-sizing: border-box; width: min(700px, calc(100vw - 12px));
      height: fit-content; max-height: 86dvh; margin: auto; padding: 0 0 14px; gap: 12px; overflow-x: hidden; overscroll-behavior: contain; font-size: 16px; }
    /* The bag's tabs go on a second line when they don't fit, as with the wider buttons of themes. */
    #app .inv-block > .sub-title, #app .inv-block > .sub-title > .tab-group { flex-wrap: wrap; row-gap: 5px; }
    #app .inv-block > .sub-title > .tab-group { min-width: 0; }
    #app .sub-title :is(#tab-inv, #tab-equip, #tab-keys, #tab-scrolls) { white-space: nowrap; }
    /* The bag's Quest tab */
    #app .key-bag-row { padding: 8px 4px; }
    #app .key-bag-title { font-size: 15px; }
    #app#app .key-bag-desc { color: var(--text); font-size: 14.5px; line-height: 1.45; margin-top: 3px; }
    #app .muted:has(+ .key-bag-row) { font-size: 12px !important; } /* the game sets it on the element */
    /* The frame is that of the game's other windows, or the theme's. */
    .dialogue-drawer.modal-box { border: 1px solid var(--border-bright); background: var(--panel); }
    #app:not(.buddy-phone) > #dialogue-drawer { filter: drop-shadow(0 8px 24px rgba(0, 0, 0, .65)); }
    #app > #dialogue-drawer > :not(.dlg-header) { margin-left: 16px; margin-right: 16px; }
    #app > #dialogue-drawer .dlg-header { flex-wrap: nowrap; align-items: flex-start; }
    #app > #dialogue-drawer .dlg-header > :last-child { flex: none; }
    #app > #dialogue-drawer .dlg-title { font-size: 18px; }
    #app > #dialogue-drawer .dlg-badge { display: inline-block; font-size: 13px; }
    #app > #dialogue-drawer .dlg-speech { min-width: 0; gap: 8px; font-size: 16.5px; line-height: 1.5; }
    #app > #dialogue-drawer .dlg-options { gap: 6px; }
    #app > #dialogue-drawer .dlg-opt-btn { padding: 8px 12px; font-size: 15.5px; line-height: 1.3; }`;
  document.head.append(style);
  talk.classList.add('modal-box');
  app.append(talk); // the panels it was in would cut it off
  // The same for the title, which the game draws again every time.
  const dress = () => {
    talk.querySelector('.dlg-header')?.classList.add('panel-header');
    talk.querySelector('.dlg-title')?.classList.add('box-title');
  };
  new MutationObserver(dress).observe(talk, { childList: true });
  dress();
})();

// ===== Bag and Bank tabs, wherever there's a bank =====

(function bagAndBank() {
  'use strict';

  const list = document.getElementById('inv-list');
  const block = list?.closest('.inv-block');
  const ticks = document.getElementById('activity-box'); // redrawn with every update
  if (!block || !ticks) return;

  const style = document.createElement('style');
  style.textContent = `
    #buddy-bag-tabs { display: none; flex: none; gap: 6px; margin-bottom: 10px; }
    .buddy-at-bank > #buddy-bag-tabs { display: flex; }
    /* The arrows sit near the edge where the two tabs meet, the labels in the middle of the rest. */
    #buddy-bag-tabs svg { flex: none; width: 20px; height: 16px; margin: 0 5px; fill: currentColor; }
    #buddy-bag-tabs button:last-child svg { transform: scaleX(-1); }
    #buddy-bag-tabs span { flex: 1; white-space: nowrap; }
    #buddy-bag-tabs button { display: flex; align-items: center; flex: 1; text-align: center; padding: 6px 8px; border: 1px solid var(--border); font-size: 13px; }
    #buddy-bag-tabs button.active { border-color: var(--green); }
    #buddy-bank-page { display: none; flex: 1; flex-direction: column; min-height: 0; }
    .buddy-banking > #buddy-bank-page { display: flex; }
    .buddy-banking > :not(#buddy-bag-tabs, #buddy-bank-page) { display: none !important; }
    #buddy-bank-top { display: flex; flex: none; align-items: center; gap: 8px; margin-bottom: 8px; }
    #buddy-bank-top .modal-search-row { flex: 1; min-width: 0; margin: 0; }
    #buddy-bank-top input { flex: 1; width: 0; min-width: 0; padding: 0; border: 0; outline: 0; background: none; color: var(--text); font: inherit; }
    #buddy-bank-list { min-height: 0; gap: 0; }
    #buddy-bank-list > * { flex: none; }
    #buddy-bank-list .bank-row-v2 { grid-template-columns: 16px minmax(0, 1fr) auto auto; gap: 6px; padding: 4px 6px; cursor: default; }
    #buddy-bank-list .bank-item-name { white-space: normal; }
    .inv-block:not(.buddy-at-bank) .buddy-deposit { display: none; }
    .buddy-at-bank #inv-list { gap: 0; }
    .buddy-at-bank #inv-list .inv-row { align-items: center; padding: 3px 0; border-bottom: 1px solid rgba(128, 128, 128, .15); }
    .buddy-at-bank #inv-list :is(.inv-dots, .buddy-stacks) { display: none; } /* room for the buttons, on the same line */
    .buddy-at-bank #inv-list .inv-row > span:first-child { flex: 1; min-width: 0; }
    /* A label over the buttons. Not an element, as the game empties the list. */
    .buddy-at-bank #inv-list:has(> .inv-row)::before, #buddy-bank-list:has(> .bank-row-v2)::before { content: 'DEPOSIT'; order: -1; flex: none;
      align-self: flex-end; color: var(--muted); font-size: 11px; letter-spacing: .06em; }
    #buddy-bank-list:has(> .bank-row-v2)::before { content: 'WITHDRAW'; padding-right: 6px; }
    .buddy-deposit, #buddy-bank-list .bank-btn-group { display: flex; flex: none; grid-column: auto; gap: 3px; margin-left: 2px; }
    #inv-list:not(.buddy-collapsed) .buddy-deposit > :last-child { display: none; } /* every row is its own stack: no ALL */
    .buddy-deposit .mini-btn, #buddy-bank-list .mini-btn { box-sizing: border-box; width: 21px; margin: 0; padding: 0; font-size: 11px; line-height: 17px; text-align: center; }
    .buddy-phone #buddy-bank-top .buddy-pill { padding: 5px 8px; }
    .buddy-phone #buddy-bag-tabs svg { width: 24px; height: 19px; }
    .buddy-phone #buddy-bag-tabs button { padding: 10px 8px; font-size: 15px; }
    .buddy-phone :is(.buddy-deposit, #buddy-bank-list) .mini-btn { width: 28px; font-size: 13px; line-height: 26px; }`;
  document.head.append(style);

  const send = (cmd) => document.dispatchEvent(new CustomEvent('buddy:send', { detail: cmd }));

  function make(tag, className, text = '') {
    const el = document.createElement(tag);
    if (tag === 'button') el.type = 'button';
    el.className = className;
    el.textContent = text;
    return el;
  }

  // ---- The two tabs ----

  const tabs = make('div', '');
  tabs.id = 'buddy-bag-tabs';
  const bagTab = make('button', 'tab-btn');
  const bankTab = make('button', 'tab-btn');
  // The way things go: deposit, withdraw. Drawn, as the arrows in most fonts are tiny.
  const arrow = '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 5.5h9V1l9 7-9 7v-4.5H1z"/></svg>';
  bagTab.innerHTML = `<span>BAG</span>${arrow}`;
  bankTab.innerHTML = `${arrow}<span>\u{1F3E6} BANK</span>`;
  tabs.append(bagTab, bankTab);

  const page = make('div', '');
  page.id = 'buddy-bank-page';
  const searchRow = make('div', 'modal-search-row');
  const search = make('input', '');
  search.type = 'text';
  search.placeholder = 'search bank...';
  search.setAttribute('aria-label', 'Search your bank');
  search.addEventListener('keydown', (e) => e.stopPropagation()); // the game has shortcuts
  const full = make('button', 'buddy-pill', 'full bank');
  full.title = 'Open the bank window';
  full.addEventListener('click', () => document.getElementById('open-bank-btn')?.click());
  searchRow.append(search);
  const top = make('div', '');
  top.id = 'buddy-bank-top';
  top.append(searchRow, full);
  const items = make('div', 'inv-list'); // for the looks of the bag
  items.id = 'buddy-bank-list';
  page.append(top, items);
  block.prepend(tabs);
  block.append(page);

  let banking = false;
  function show(bank) {
    banking = bank;
    block.classList.toggle('buddy-banking', bank);
    bagTab.classList.toggle('active', !bank);
    bankTab.classList.toggle('active', bank);
    if (bank) drawBank();
  }
  bagTab.addEventListener('click', () => show(false));
  bankTab.addEventListener('click', () => { search.value = ''; show(true); });
  search.addEventListener('input', () => drawBank());

  // ---- What's in the bank ----

  // The game's own groups, and the class it gives their rows.
  const GROUPS = [
    ['glyph', 'Glyphs & Scrolls', (tags) => /\b(glyph|scroll)\b/.test(tags)],
    ['gear', 'Gear & Tools', (tags) => /\b(weapon|armor|tool|cloak|charm)\b/.test(tags)],
    ['ore', 'Ores & Bars', (tags, id) => /\b(ore|bar)\b/.test(tags) || /_(ore|bar)$/.test(id)],
    ['wood_fish', 'Logs, Fish & Food', (tags) => /\b(log|fish|food)\b/.test(tags)],
    ['alch', 'Alchemy & Farming', (tags, id) => /\b(seed|herb|elixir)\b/.test(tags) || /vial|ash/.test(id)],
    ['loot', 'Loot & Materials', () => true],
  ];
  const groupOf = ({ tags = [], itemId = '' }) => GROUPS.find(([, , test]) => test(tags.join(' '), itemId));

  function bankRow(item, pinned) {
    const { name, itemId, qty } = item;
    const row = make('div', `bank-row-v2 cat-${groupOf(item)[0]}${pinned ? ' is-pinned' : ''}`);
    Object.assign(row.dataset, { bankItem: name, bankItemId: itemId, bankQty: qty, bankPinned: pinned ? '1' : '' }); // for the right-click menu
    const pin = make('button', `bank-pin-btn${pinned ? ' pinned' : ''}`, pinned ? '\u2605' : '\u2606');
    pin.title = pinned ? 'Remove favorite' : 'Favorite (goes on top)';
    pin.addEventListener('click', () => window.sendBankAction?.({ action: 'toggle_pin', itemId }));
    const label = make('span', 'bank-item-name', name);
    paintItem(label, name);
    const buttons = make('div', 'bank-btn-group');
    const add = (text, what, onClick) => {
      const btn = make('button', 'mini-btn', text);
      btn.title = `Withdraw ${what} ${name}`;
      btn.setAttribute('aria-label', btn.title);
      btn.addEventListener('click', onClick);
      buttons.append(btn);
    };
    const withdraw = (amount) => document.dispatchEvent(new CustomEvent('buddy:withdraw', { detail: { name, amount } })); // what fits
    add('1', '1', () => send(`withdraw ${name} 1`));
    add('X', 'any amount of', () => withdraw('ask'));
    add('S', 'up to one stack of', () => withdraw('stack'));
    add('A', 'all', () => withdraw('all'));
    row.append(pin, label, make('span', 'bank-qty-pill', `x${qty.toLocaleString()}`), buttons);
    return row;
  }

  let drawn = '';
  function drawBank() {
    const { bank = [], bankConfig } = currentState.player;
    const pinned = new Set(bankConfig?.pinned ?? []);
    const wanted = search.value.trim().toLowerCase();
    const now = JSON.stringify([bank, [...pinned], wanted]);
    if (now === drawn) return; // so no click gets lost
    drawn = now;
    const found = bank.filter(({ name, tags = [] }) => name.toLowerCase().includes(wanted) || tags.some((tag) => tag.includes(wanted)))
      .sort((a, b) => a.name.localeCompare(b.name));
    const sections = [
      ['\u2605 Favorites', found.filter((item) => pinned.has(item.itemId))],
      ...GROUPS.map((group) => [group[1], found.filter((item) => !pinned.has(item.itemId) && groupOf(item) === group)]),
    ].filter(([, rows]) => rows.length);
    const scroll = items.scrollTop;
    items.replaceChildren(...sections.flatMap(([title, rows]) => [
      make('div', 'craft-cat-hdr', title), ...rows.map((item) => bankRow(item, pinned.has(item.itemId)))]));
    if (!found.length) items.append(make('div', 'muted bank-empty', bank.length ? 'Nothing found.' : 'Your bank is empty.'));
    items.scrollTop = scroll;
  }

  // ---- Deposit buttons in the bag ----

  function addDeposits() {
    for (const row of list.querySelectorAll('.inv-row')) {
      if (row.querySelector('.buddy-deposit')) continue;
      const { name, qty } = readInvRow(row);
      const buttons = make('div', 'buddy-deposit');
      const add = (text, what, onClick) => {
        const btn = make('button', 'mini-btn', text);
        btn.title = `Deposit ${what}`;
        btn.setAttribute('aria-label', btn.title);
        btn.addEventListener('click', onClick);
        buttons.append(btn);
      };
      // Collapsed, a row stands for all you have: then it's up to one full stack of that.
      const stack = () => {
        if (!list.classList.contains('buddy-collapsed')) return qty;
        return upToStack(name, currentState.player.inventory.reduce((sum, item) => sum + (item.name === name ? item.qty : 0), 0));
      };
      add('1', `1 ${name}`, () => send(`deposit ${name} 1`));
      add('X', `any amount of ${name}`, () => document.dispatchEvent(new CustomEvent('buddy:deposit', { detail: name })));
      add('S', `up to one stack of ${name}`, () => send(`deposit ${name} ${stack()}`));
      add('A', `all your ${name}`, () => send(`deposit ${name} all`));
      buttons.addEventListener('click', (e) => e.stopPropagation()); // the row does something else
      row.append(buttons);
    }
  }
  new MutationObserver(addDeposits).observe(list, { childList: true });
  addDeposits();

  // ---- Coming to a bank, and leaving it ----

  function update() {
    const player = typeof currentState === 'undefined' ? null : currentState?.player;
    const atBank = Boolean(player?.hasBankAccess);
    block.classList.toggle('buddy-at-bank', atBank);
    if (banking && !atBank) show(false);
    else if (banking) drawBank();
  }
  new MutationObserver(update).observe(ticks, { childList: true });
  show(false);
  update();
})();

// ===== Time left until you can dig for relics again =====

// In a sandstorm you can dig for relics, but not twice in a row: "The shifting dunes settle... wait
// 12 seconds before excavating another Sandstorm relic." The game only says so when you try too
// soon, so the first such answer also tells how long the whole wait is. From then on the button
// counts down after every dig. It can still be pressed, and the answer corrects the time.
(function digTimer() {
  'use strict';

  const roomPanel = document.getElementById('room-quick-actions');
  const log = document.getElementById('terminal-log');
  const original = window.sendCmd;
  if (!roomPanel || !log || typeof original !== 'function') return;

  const REPLY_MS = 3000; // the answer to a dig comes within this
  const LONGEST_MS = 15 * 60_000; // anything over this isn't a wait
  const TOO_SOON = /\bwait\s+(?:(\d+)\s*m(?:in(?:ute)?s?)?\b\s*(?:and\s+)?)?(?:(\d+)\s*s(?:ec(?:ond)?s?)?\b)?.*\brelics?\b/i;

  const style = document.createElement('style');
  style.textContent = `
    .buddy-waiting { opacity: .65; }
    .buddy-wait { margin-left: .5em; font-variant-numeric: tabular-nums; }`;
  document.head.append(style);

  // last: when you last dug something up. until: when you can again. Kept for when the page is refreshed.
  let { last = 0, until = 0 } = buddySettings.load().dig ?? {};
  let attempt = null; // a dig that may still be answered: { at, before }, before: last, if it counted as a success
  const save = () => buddySettings.save({ dig: { last, until } });
  const learn = (ms) => { if (ms > 0 && ms < LONGEST_MS) buddySettings.save({ digWaitMs: Math.round(ms / 1000) * 1000 }); };

  window.sendCmd = function sendCmd(text, ...rest) {
    if (/^dig$/i.test(String(text).trim())) attempt = { at: Date.now() };
    original.call(this, text, ...rest);
  };

  function readAnswer(line) {
    const now = Date.now();
    const [, min, sec] = line.textContent.match(TOO_SOON) ?? [];
    if (min || sec) {
      const left = ((Number(min) || 0) * 60 + (Number(sec) || 0)) * 1000;
      if (attempt?.before !== undefined) last = attempt.before; // it wasn't a success after all
      if (last) learn(now - last + left);
      until = now + left;
      attempt = null;
    } else if (attempt && attempt.before === undefined && !line.classList.contains('log-warn')) {
      if (last && attempt.at < until) learn(attempt.at - last); // sooner than expected
      attempt.before = last;
      last = attempt.at;
      until = last + (buddySettings.load().digWaitMs ?? 0);
    } else return;
    save();
    show();
  }

  new MutationObserver((records) => {
    if (!attempt) return;
    if (Date.now() - attempt.at > REPLY_MS) { attempt = null; return; }
    for (const line of records.flatMap((r) => [...r.addedNodes])) {
      if (attempt && line.nodeType === 1 && line.classList.contains('log-line') && !line.classList.contains('log-echo')) readAnswer(line);
    }
  }).observe(log, { childList: true });

  // The game's button, and the copies in the quick bar and on the phone screen.
  function show() {
    const left = Math.ceil((until - Date.now()) / 1000);
    const text = left <= 0 ? '' : left < 60 ? `${left}s` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    for (const btn of document.querySelectorAll('.qa-grab')) {
      if (!/^\W*dig relics/i.test(btn.textContent)) continue;
      let time = btn.querySelector('.buddy-wait');
      if (!text) { time?.remove(); btn.classList.remove('buddy-waiting'); continue; }
      if (!time) {
        btn.dataset.label = btn.textContent; // without the time, for the copies
        time = document.createElement('span');
        time.className = 'buddy-wait';
        btn.append(time);
        btn.classList.add('buddy-waiting');
      }
      if (time.textContent !== text) time.textContent = text;
    }
  }
  setInterval(show, 250);
})();

// ===== Quick actions bar: use items, stop, gather, move =====

const buddyQuick = (function quickActions() {
  'use strict';

  const app = document.getElementById('app');
  const roomMeta = document.getElementById('room-meta');
  if (!app || !roomMeta) return null;

  // The skill guide lists every node by skill: { mining_smithing: [{ kind: 'GATHER', name: 'Iron Vein' }] }.
  // The game only loads it when you open the guide, so ask for it the same way.
  let askedForGuide = false;
  function loadGuide() {
    if (typeof skillGuidesCache === 'undefined' || typeof ws === 'undefined') return null;
    if (!skillGuidesCache && !askedForGuide && ws?.readyState === 1) {
      askedForGuide = true;
      ws.send(JSON.stringify({ type: 'skill_guide' }));
    }
    return skillGuidesCache;
  }

  function nodeIcon(name) {
    const skill = Object.entries(loadGuide() ?? {})
      .find(([, rows]) => rows.some((row) => row.kind === 'GATHER' && row.name === name))?.[0];
    return skill ? skillIcon(skill) : null;
  }

  const ARROWS = { north: '↑', west: '←', east: '→', south: '↓' };

  const style = document.createElement('style');
  style.textContent = `
    @media (min-width: 981px) { #app { grid-template-rows: minmax(0, 1fr) auto; } }
    #buddy-quick { grid-column: 1 / -1; flex: none; order: 1; display: grid; gap: 8px 12px;
      grid-template: 'items pad' auto 'actions pad' auto / minmax(0, 1fr) auto; align-items: center; padding: 8px 12px; background: var(--panel);
      border: 1px solid var(--border-bright); box-shadow: 0 0 0 2px var(--bg), 0 0 0 3px var(--border); }
    #buddy-quick button { min-height: 28px; padding: 2px 10px; border: 1px solid var(--border-bright); background: var(--bg);
      color: var(--text); font: inherit; font-size: 12px; cursor: pointer; }
    #buddy-quick button:hover { background: var(--border); color: var(--green); }
    #buddy-quick .items { grid-area: items; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; }
    #buddy-quick .items:empty { display: none; }
    #buddy-quick .items button { flex: none; white-space: nowrap; }
    #buddy-quick .actions { grid-area: actions; display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
    #buddy-quick .stop { border-color: var(--red); color: var(--red); }
    #buddy-quick .shop { color: var(--amber); }
    #buddy-quick .qa-npc { color: var(--cyan); }
    #buddy-quick .qa-combat { border-color: rgba(235, 122, 122, .55); color: var(--red); }
    #buddy-quick .qa-grab { border-color: var(--amber); background: rgba(242, 190, 99, .12); color: var(--amber); }
    #buddy-quick .players { color: var(--cyan); font-size: 11px; }
    #buddy-quick .level { color: var(--muted); font-size: 11px; }
    #buddy-quick .pad { grid-area: pad; display: grid; grid-template-columns: 1fr 14px 1fr; gap: 4px; align-items: center;
      width: 330px; text-align: center; }
    #buddy-quick .pad > * { min-width: 0; padding: 2px 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #buddy-quick .north, #buddy-quick .south { grid-column: 1 / -1; justify-self: center; width: calc(50% - 9px); }
    #buddy-quick .north { grid-row: 1; }
    #buddy-quick .south { grid-row: 3; }
    #buddy-quick .map { grid-area: 3 / 3; justify-self: end; padding: 2px 10px; }
    #buddy-quick .quests { grid-area: 3 / 1; justify-self: start; min-width: 38px; padding: 2px 6px; }
    #buddy-quick .teleport { grid-area: 1 / 3; justify-self: end; padding: 2px 6px; color: #a865f5; }
    #buddy-quick .notes { grid-area: 1 / 1; justify-self: start; min-width: 38px; padding: 2px 6px; }
    /* The notepad opens above the bar rather than over it. Once dragged, it stays where you put it. */
    #notepad-panel { bottom: var(--buddy-bar-top, 18px); max-height: calc(100dvh - var(--buddy-bar-top, 18px) - 8px); }
    #buddy-quick .here { padding: 0; color: var(--green); }
    /* Not really disabled, as themes draw those as an empty slot: this is the same button with its
       text faded, and itself a little. */
    #buddy-quick button.revive[aria-disabled="true"] { opacity: .8; filter: grayscale(.5); pointer-events: none;
      -webkit-text-fill-color: color-mix(in srgb, currentColor 50%, transparent); }
    #buddy-quick .pad button:disabled { border: 1px dashed var(--border); background: none; color: var(--border-bright); cursor: default; }`;
  document.head.append(style);

  const send = (cmd) => document.dispatchEvent(new CustomEvent('buddy:send', { detail: cmd }));

  function makeButton(className, cmd, ...content) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.append(...content);
    btn.title = cmd;
    btn.addEventListener('click', () => send(cmd));
    return btn;
  }

  const items = document.createElement('div');
  items.className = 'items';
  const actions = document.createElement('div');
  actions.className = 'actions';
  const pad = document.createElement('div');
  pad.className = 'pad';
  const bar = document.createElement('div');
  bar.id = 'buddy-quick';
  bar.addEventListener('mousedown', (e) => {
    if (!e.target.closest('#buddy-terminal')) e.preventDefault(); // keep the cursor in the command box
  });
  bar.append(items, actions, pad);
  app.append(bar);

  function padButton(dir, exits) {
    const exit = exits.find((e) => e.dir === dir);
    const btn = makeButton(dir, `go ${dir}`, exit ? `${ARROWS[dir]} ${exit.name}` : ARROWS[dir]);
    btn.disabled = !exit;
    btn.title = exit ? `Go ${dir} to ${exit.name}` : '';
    return btn;
  }

  // ---- Teleport menu ----

  const isTeleport = (name) => TELEPORTS.some((re) => re.test(name));
  let teleports = []; // [{ name, qty }]

  const teleportBtn = document.createElement('button');
  teleportBtn.type = 'button';
  teleportBtn.className = 'teleport';
  teleportBtn.textContent = 'teleport\u2026';
  teleportBtn.addEventListener('click', () => openTeleports(teleportBtn));
  function openTeleports(above) {
    const label = (name) => name.replace(/^waypoint:\s*/i, '').replace(/^\w|(?<=\s)(?!of\b)\w/g, (c) => c.toUpperCase());
    document.dispatchEvent(new CustomEvent('buddy:menu', { detail: {
      title: 'Teleport',
      above,
      actions: teleports.map(({ name, qty }) => [`${label(name)} x${qty}`, () => useTeleport(name)]),
    } }));
  }

  const mapBtn = document.createElement('button');
  mapBtn.type = 'button';
  mapBtn.className = 'map';
  mapBtn.textContent = 'map';
  mapBtn.title = 'Open the world map';
  mapBtn.addEventListener('click', () => document.getElementById('map-expand-btn')?.click());

  const questsBtn = document.createElement('button');
  questsBtn.type = 'button';
  questsBtn.className = 'quests';
  questsBtn.textContent = '\u{1F9ED}'; // compass
  questsBtn.title = 'Open the quest log';
  questsBtn.setAttribute('aria-label', 'Quest log');
  questsBtn.addEventListener('click', () => document.getElementById('open-quests-btn')?.click());

  const notesBtn = document.createElement('button');
  notesBtn.type = 'button';
  notesBtn.className = 'notes';
  notesBtn.textContent = '\u{1F4DD}'; // memo
  notesBtn.title = 'Open or close the notepad';
  notesBtn.setAttribute('aria-label', 'Notepad');
  notesBtn.addEventListener('click', () => document.getElementById('open-notes-btn')?.click());

  // How far the bar's top edge is from the bottom of the screen, for the notepad.
  // In the phone layout, that's its floating buttons.
  function measureBar() {
    const { top, height } = (smallScreen.matches && document.querySelector('#buddy-float button') || bar).getBoundingClientRect();
    if (height) document.documentElement.style.setProperty('--buddy-bar-top', `${Math.round(innerHeight - top + 8)}px`);
  }
  new ResizeObserver(measureBar).observe(bar);
  window.addEventListener('resize', measureBar);

  let drawnItems = '';
  function readItems() {
    const player = typeof currentState === 'undefined' ? null : currentState?.player;
    const found = new Map(); // name -> { name, action, qty }, over all stacks
    for (const { name, qty, tags } of player?.inventory ?? []) {
      const action = itemAction(name) ?? (tags?.some((t) => USE_TAGS.includes(t)) ? 'use' : null);
      if (action !== 'use' && action !== 'eat') continue;
      if (!found.has(name)) found.set(name, { name, action, qty: 0 });
      found.get(name).qty += qty;
    }
    // Food first, to have it at hand in a fight.
    return [...found.values()].sort((a, b) => a.action.localeCompare(b.action) || a.name.localeCompare(b.name));
  }

  function renderItems() {
    const usable = readItems();
    teleports = teleportScrolls();
    teleportBtn.disabled = !teleports.length;
    teleportBtn.title = teleports.length ? 'Teleport with a scroll' : 'You have no teleport scrolls';
    const others = usable.filter(({ name }) => !isTeleport(name));
    const now = JSON.stringify(others);
    if (now === drawnItems) return;
    drawnItems = now;
    items.replaceChildren(...others.map(({ name, action, qty }) => {
      const count = document.createElement('span');
      count.className = 'level';
      count.textContent = ` x${qty}`;
      const btn = makeButton('item', `${action} ${name}`, name, count);
      paintItem(btn, name);
      return btn;
    }));
  }

  // ---- The game's own room buttons, like "[shrimp 1p]", "[\u2620 goblin]" or "[SAIL FERRY]" ----

  const roomPanel = document.getElementById('room-quick-actions');

  const labelOf = (original) => (original.dataset.label ?? original.textContent).replace(/[[\]]/g, '').trim(); // see digTimer

  // key: the label without the brackets and player count, "1p"
  function readChips(room) {
    // Not [BREW ELIXIRS], which only opens the crafting window.
    const chips = [...roomPanel?.querySelectorAll('button') ?? []].filter((b) => !/BREW ELIXIRS/i.test(b.textContent)).map((original) => {
      const label = labelOf(original);
      const [, key, players] = label.match(/^(.*?)(?: (\d+)p)?$/);
      const type = ['qa-grab', 'qa-combat', 'qa-npc'].find((c) => original.classList.contains(c)) ?? '';
      const node = room?.nodes?.find((n) => n.id === key);
      const monster = room?.monsters?.find((m) => key.endsWith(` ${m.id}`));
      return { key, players, type, level: (node ?? monster)?.level, icon: node && nodeIcon(node.name), kind: original.dataset.ctxKind, name: original.dataset.ctxName };
    });
    // People have no button of their own, only their name in the panel on the right.
    for (const { id, name } of room?.npcs ?? []) {
      chips.push({ key: `npc ${id}`, type: 'qa-npc', kind: 'npc', name, label: `\u{1F4AC} ${name.toLowerCase()}` });
    }
    // Events come and go: last, so they don't push the others around.
    return chips.sort((a, b) => (a.type === 'qa-grab') - (b.type === 'qa-grab'));
  }

  // label: what to call it, if not the game's own label with an icon
  function chipButton({ key, type, kind, level, icon, label }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip ${type}`;
    btn.dataset.key = key;
    const text = key.replace(/_/g, ' ').toLowerCase();
    btn.append(label ?? (icon ? `${icon} ${text}` : text));
    if (level) {
      const lvl = document.createElement('span');
      lvl.className = 'level';
      lvl.append(` Lv ${level}`);
      btn.append(lvl);
    }
    const players = document.createElement('span');
    players.className = 'players';
    btn.append(players);
    // Press the game's button. It's redrawn all the time, so look it up now.
    const original = () => (kind === 'npc' ? [...roomMeta.querySelectorAll('.npc-meta')].find((b) => key === `npc ${b.dataset.ctxId}`)
      : [...roomPanel.querySelectorAll('button')].find((b) => labelOf(b).replace(/ \d+p$/, '') === key));
    btn.addEventListener('click', () => original()?.click());
    // The game's menu for it too: gather 5, queue next...
    btn.addEventListener('contextmenu', (e) => {
      const el = original();
      if (e.shiftKey || !el?.dataset.ctxKind) return;
      e.preventDefault();
      e.stopPropagation();
      document.dispatchEvent(new CustomEvent('buddy:menu-of', { detail: { el, x: e.clientX, y: e.clientY } }));
    });
    return btn;
  }

  // Updated in place, as the counts change often.
  function showPlayers(chips, box = actions) {
    for (const { key, players } of chips) {
      const el = [...box.querySelectorAll('.chip')].find((b) => b.dataset.key === key)?.querySelector('.players');
      const text = players ? ` ${players}p` : '';
      if (el && el.textContent !== text) el.textContent = text;
    }
  }

  // [MARKET], [BANK] and [MY STALL], shown by the game in the plaza. Only the bank elsewhere.
  function readShops() {
    const plaza = document.getElementById('plaza-actions');
    if (!plaza || plaza.classList.contains('hidden')) return [];
    return [...plaza.querySelectorAll('button:not(.hidden)')];
  }
  const shopLabel = (original) => original.textContent.replace(/[[\]]/g, '').trim().toLowerCase();
  function shopButton(original) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shop';
    btn.textContent = shopLabel(original);
    btn.addEventListener('click', () => original.click());
    return btn;
  }

  let drawn = '';
  function render() {
    renderItems();
    const room = typeof currentState === 'undefined' ? null : currentState?.room;
    const chips = readChips(room);
    const exits = (room?.exits ?? []).map(({ dir, name }) => ({ dir, name }));
    const shops = readShops();
    // Only redraw on a change, so a button can't be replaced mid-click.
    const revive = Boolean(room) && canRevive();
    const now = JSON.stringify([chips.map(({ key, icon, level }) => [key, icon, level]), exits, shops.map((b) => b.id), revive]);
    if (now === drawn) { showPlayers(chips); labelRevive(); return; }
    drawn = now;

    actions.replaceChildren(
      ...(revive ? [makeButton('revive', 'revive', '\u{1F47B} resurrect')] : []),
      makeButton('stop', 'stop', 'stop'),
      makeButton('inspect', 'inspect', 'inspect'), // on its own, it's about the place
      ...chips.map(chipButton),
      ...shops.map(shopButton),
      // Anything that doesn't fit on a d-pad.
      ...exits.filter((e) => !ARROWS[e.dir]).map((e) => makeButton('exit', `go ${e.dir}`, `${e.dir}: ${e.name}`)),
    );
    const here = document.createElement('span');
    here.className = 'here';
    here.textContent = '@';
    pad.replaceChildren(notesBtn, padButton('north', exits), teleportBtn, padButton('west', exits), here, padButton('east', exits),
      questsBtn, padButton('south', exits), mapBtn);
    showPlayers(chips);
    labelRevive();
  }

  // The game redraws the room panel with every update.
  new MutationObserver(render).observe(roomMeta, { childList: true });
  render();

  // Notifications sit above the bar, whatever its height.
  new ResizeObserver(() => {
    const gap = parseFloat(getComputedStyle(app).rowGap) || 0;
    app.style.setProperty('--buddy-bar', `${bar.offsetHeight ? bar.offsetHeight + gap : 0}px`);
  }).observe(bar);

  return { bar, send, measureBar, makeButton, readItems, readChips, chipButton, showPlayers, readShops, shopLabel, shopButton,
    openTeleports, isTeleport, isStandardExit: (dir) => dir in ARROWS };
})();

// ===== Phone layout: everything you can do on one screen =====

// The Player, Terminal and Location columns make way for an Adventure tab ("play") with every action sorted by
// kind, under your health and what you're doing. The game's own elements are moved, not copied,
// so they keep working. They go back when the window gets wide.
(function phoneScreen() {
  'use strict';

  const app = document.getElementById('app');
  const roomMeta = document.getElementById('room-meta');
  const log = document.getElementById('terminal-log');
  const vitals = app?.querySelector('.vitals-bar');
  if (!app || !roomMeta || !log || !vitals || !buddyQuick) return;
  const { bar, send } = buddyQuick;

  const style = document.createElement('style');
  style.textContent = `
    #buddy-top, #buddy-activity, #buddy-more, #buddy-gold, #buddy-play, #buddy-float, #buddy-console, #buddy-terminal { display: none; }
    @media (max-width: 980px) {
      #app.buddy-phone { gap: 6px; padding: 6px; }
      .buddy-phone > .panel { display: none !important; }
      .buddy-phone > #buddy-top { display: block !important; flex: none; order: -2; }
      #buddy-top .panel-header { flex-wrap: nowrap; padding: 6px 12px; white-space: nowrap; }
      #buddy-top .box-title { font-size: 15px; }
      #buddy-top .recall { margin-right: 7px; font-size: .9em; text-shadow: none; cursor: help; }
      #buddy-top .vitals { position: relative; }
      #buddy-top .vitals-bar { flex-wrap: wrap; gap: 4px 8px; border-bottom: 0; background: none; }
      #buddy-top #player-gold, #buddy-top .vitals-sep { display: none !important; } /* the gold is with your bag */
      #buddy-top #time-pill { margin-left: auto; }

      #buddy-buffs { display: flex; flex-wrap: wrap; gap: 7px; padding: 0 14px 8px; }
      #buddy-buffs:empty { display: none; }
      #buddy-buffs button { --rim: var(--green); position: relative; flex: none; width: 36px; height: 36px; padding: 0; border: 0;
        border-radius: 50%; background: conic-gradient(rgba(0, 0, 0, .6) calc(100% - var(--left)), var(--rim) 0); color: var(--text);
        font: 16px/36px sans-serif; text-align: center; cursor: pointer; }
      #buddy-buffs button::before { content: ""; position: absolute; inset: 3px; border-radius: 50%; background: #101210; }
      #buddy-buffs button.low { --rim: #ff5a4a; box-shadow: 0 0 12px #ff5a4a; }
      #buddy-buffs span { position: relative; }
      #buddy-buffs .more { font-size: 13px; }
      #buddy-buffs button.ghost { --rim: #b9c7ff; order: -1; box-shadow: 0 0 10px #8fa4ff; }

      .buddy-phone > #buddy-activity { display: flex; flex: none; order: -1; gap: 6px; }
      #buddy-activity .state { position: relative; flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; min-height: 40px;
        padding: 2px 12px; border: 1px solid var(--border-bright); background: var(--panel); overflow: hidden; white-space: nowrap; }
      #buddy-activity .fill { position: absolute; inset: 0 auto 0 0; width: 0; background: var(--green); opacity: .25; }
      /* The bonuses go after the name, or under it when there's no room. */
      #buddy-activity .what { position: relative; flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; line-height: 17px; }
      #buddy-activity .what > * { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
      #buddy-activity .bonus { color: var(--text); opacity: .8; line-height: 15px; white-space: normal; font-family: var(--mono, monospace); font-size: 11.5px; }
      #buddy-activity .bonus:empty { display: none; }
      #buddy-activity .rate { position: relative; color: var(--muted); font-size: 12px; }
      #buddy-activity .state, #buddy-play h2, #buddy-gold { font-family: var(--buddy-font, inherit); }
      #buddy-activity button { min-width: 78px; font-size: 13px; }

      /* The other tabs: the game's panels, down to the part you came for. */
      .buddy-phone:is([data-tab="bag"], [data-tab="skills"]) > .col-left,
      .buddy-phone[data-tab="log"] > .col-center,
      .buddy-phone:is([data-tab="log"], [data-tab="place"]) > .col-right,
      .buddy-phone[data-tab="more"] > #buddy-more { display: flex !important; }
      .buddy-phone[data-tab="more"] > #buddy-more { flex-direction: column; overflow-y: auto; }
      .buddy-phone > .col-left > *, .buddy-phone[data-tab="log"] > :is(.col-center, .col-right) > .panel-header,
      .buddy-phone[data-tab="log"] > .col-right > :not(.chat-block) { display: none; }
      .buddy-phone[data-tab="bag"] > .col-left > .inv-block { display: flex; flex: 1 0 auto; }
      .buddy-phone[data-tab="skills"] > .col-left > :has(> #skills-list) { display: block; flex: none; }
      .buddy-phone[data-tab="log"] > .col-center { flex: 3; order: 0; }
      .buddy-phone[data-tab="log"] > .col-right { flex: 2; order: 0; }
      .buddy-phone #buddy-gold { display: inline; color: var(--amber); font-weight: 700; white-space: nowrap; }
      /* Tabs, collapse, gold and slots on one line, or two if you're that rich. */
      .buddy-phone .inv-block > .sub-title { flex-wrap: wrap; gap: 6px 8px; }
      .buddy-phone .inv-block .tab-group { flex-wrap: wrap; }
      .buddy-phone .inv-block .rule-fill { min-width: 0; }
      .buddy-phone .inv-block #buddy-gold { margin-left: auto; } /* on the right, also on a line of its own */
      .buddy-phone #buddy-collapse { align-self: center; margin: 0; }
      .buddy-phone #buddy-item-line { display: none; }
      .buddy-phone #inv-list .inv-row { min-height: 34px; align-items: center; }
      #buddy-more .choices { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 12px; }
      #buddy-more button { min-height: 46px; font-size: 13px; }

      .buddy-phone #buddy-quick { display: flex; flex-direction: column; align-items: stretch; gap: 0; padding: 0; min-height: 0; }
      .buddy-phone #buddy-quick > :is(.items, .actions, .pad) { display: none; }
      .buddy-phone[data-tab="play"] #buddy-quick { flex: 1; }
      .buddy-phone[data-tab="play"] #buddy-play { display: flex; flex: 1; flex-wrap: wrap; align-content: flex-start; gap: 9px 16px; min-height: 0;
        overflow-y: auto; padding: 10px 10px 72px; scrollbar-width: none;
        mask-image: linear-gradient(#000 calc(100% - 70px), transparent calc(100% - 52px)); }
      #buddy-play > .stations { flex: 1 0 100%; display: flex; margin: -8px -7px; }
      /* The padding makes them easier to tap. */
      #buddy-play .station { padding: 8px 7px; font-size: 15px; line-height: 18px; cursor: pointer; }
      #buddy-play .station.missing { filter: grayscale(1); opacity: .35; } /* can still be pressed, to see the recipes */
      #buddy-play .station:hover { opacity: 1; }
      #buddy-play > .own { flex: 1 0 100%; min-width: 0; }
      #buddy-play > .own:not(:has(> :not(.hidden))) { display: none; }
      #app.buddy-phone > #dialogue-drawer { outline: 100vmax solid rgba(0, 0, 0, .5); } /* the outline dims the rest */
      .buddy-phone > #dialogue-drawer .dlg-header .muted[style], .buddy-phone > #dialogue-drawer .dlg-opt-num { display: none; } /* about the keyboard */
      .buddy-phone > #dialogue-drawer .dlg-opt-btn { min-height: 44px; }
      #app.buddy-phone > #dialogue-drawer > :not(.dlg-header) { margin-left: 10px; margin-right: 10px; }
      .buddy-phone > #dialogue-drawer .tab-btn { min-width: 42px; min-height: 36px; }
      .buddy-phone .mirror-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
      .buddy-phone #buddy-quick .mirror-card { padding: 10px 2px; overflow: hidden; font-size: 11px; }
      .buddy-phone .mirror-art { font-size: 11px; }
      .buddy-phone .scroll-row { min-height: 40px; }
      .buddy-phone .scroll-row .scroll-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .buddy-phone .scroll-row :is(.scroll-acts, .scroll-qty) { flex: none; white-space: nowrap; }
      .buddy-phone .scroll-acts .inv-act-btn { min-height: 32px; }
      body:has(.buddy-phone) .q2-item { min-height: 42px; }
      #buddy-play > section { flex: 1 1 auto; max-width: 100%; min-width: 0; }
      #buddy-play > section.wide { flex-basis: 100%; }
      #buddy-play h2 { display: flex; align-items: center; gap: 10px; margin: 0 0 5px; color: var(--muted); font-size: 13px; font-weight: 400; line-height: 17px; }
      #buddy-play h2::after { content: ""; flex: 1; height: 1px; background: linear-gradient(90deg, var(--border-bright), transparent); }
      /* After the line. The padding makes it easier to tap. */
      #buddy-play h2 .crowd { order: 1; margin: -12px -10px; padding: 12px 10px; color: var(--green); cursor: pointer;
        text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
      #buddy-play h2 .crowd:active { color: var(--text); }
      body:has(.buddy-phone) .buddy-window .modal-box { width: min(320px, 84vw); max-height: 76dvh; }
      body:has(.buddy-phone) #buddy-answer .modal-box { width: min(440px, 92vw); }
      .buddy-window .panel-header { flex-wrap: nowrap; }
      #buddy-answer .box-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      #buddy-answer .tab-btn { flex: none; }
      #buddy-answer .modal-body { padding: 12px 14px; overflow-y: auto; overscroll-behavior: contain; font-size: 13.5px; line-height: 1.5; }
      #buddy-answer p { margin: 0 0 6px; white-space: pre-wrap; overflow-wrap: anywhere; }
      #buddy-answer hr { margin: 8px 0; border: 0; border-top: 1px solid var(--border-bright); opacity: .6; }
      #buddy-crowd .online-row { width: 100%; min-height: 42px; border-width: 0 0 1px; background: none; font-family: inherit; text-align: left; cursor: pointer; }
      #buddy-crowd .online-meta { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      #buddy-play .buttons { display: flex; flex-wrap: wrap; gap: 7px; }
      .buddy-phone #buddy-quick button { min-height: 42px; padding: 3px 10px; font-size: 13.5px; }
      #buddy-play .count { color: var(--muted); font-size: 12px; }
      #buddy-play .grow { flex: 1 1 auto; }
      #buddy-play .revive { flex: 1 1 100%; font-weight: 700; }
      #buddy-play .now { outline: 2px solid var(--green); outline-offset: 1px; }
      #buddy-play .buttons .qa-grab { flex: 1 1 100%; border-image: none !important; background: #ffd45c !important; color: #1a1200 !important;
        font-weight: 700; text-shadow: none !important; }

      .buddy-phone #buddy-float { display: flex; justify-content: flex-end; gap: 8px; flex: none; padding: 6px 8px; }
      /* Over the end of the list, which fades out behind it. */
      .buddy-phone[data-tab="play"] #buddy-float { position: relative; z-index: 1; height: 0; padding-block: 0; transform: translateY(-48px); }
      .buddy-phone #buddy-float button { flex: none; height: 42px; min-width: 68px; filter: drop-shadow(0 3px 5px #000); }
      @media (max-width: 400px) { /* all four on one line */
        .buddy-phone #buddy-float { gap: 5px; }
        .buddy-phone #buddy-float button { min-width: 0; padding-inline: min(10px, 2vw); font-size: min(13.5px, 3.6vw); }
      }
      .buddy-phone #buddy-float .teleport { color: #b980ff; }

      .buddy-phone:not([data-tab="log"]) #buddy-console { display: block; position: relative; flex: none; padding: 6px 12px 7px; border-top: 1px solid var(--border);
        background: rgba(0, 0, 0, .35); font-size: 12.5px; line-height: 18px; cursor: pointer; }
      #buddy-console::after { content: "\\2922"; position: absolute; top: 5px; right: 11px; color: var(--muted); font: 16px/18px sans-serif; }
      #buddy-console p { min-height: 18px; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      #buddy-console .cmd { padding-right: 24px; color: var(--muted); }
      /* Messages come in at the bottom and push the older ones up, until they fade out at the top. */
      #buddy-console .messages { position: relative; height: 54px; overflow: hidden; }
      #buddy-console .lines { position: absolute; inset: auto 0 0; }
      #buddy-console .lines p { padding-block: 0; border-block: 0; white-space: pre-line; overflow-wrap: anywhere; transition: opacity .3s; }
      #buddy-console .lines p:nth-last-child(2) { opacity: .7; }
      #buddy-console .lines p:nth-last-child(3) { opacity: .4; }
      #buddy-console .lines p:nth-last-child(n+4) { opacity: 0; }
      @media (max-height: 620px) {
        #buddy-console .messages { height: 36px; }
        #buddy-console .lines p:nth-last-child(2) { opacity: .5; }
        #buddy-console .lines p:nth-last-child(n+3) { opacity: 0; }
      }

      /* Opened up: the terminal and command box, in place of everything between the activity and the tabs. */
      #app.buddy-console-open { height: var(--buddy-seen, 100dvh); }
      #app.buddy-console-open > .panel:not(#buddy-top) { display: none !important; }
      #app.buddy-console-open > #buddy-quick { flex: 1; }
      #app.buddy-console-open > #buddy-quick > :not(#buddy-terminal) { display: none; }
      #app.buddy-console-open > #buddy-quick > #buddy-terminal { display: flex; flex: 1; flex-direction: column; min-height: 0; }
      #app.buddy-typing > :is(#buddy-activity, #buddy-tabs) { display: none; } /* the keyboard takes half the screen */
      #buddy-terminal > .panel-header { flex: none; flex-wrap: nowrap; padding: 5px 8px 5px 12px; }
      #app #buddy-quick #buddy-terminal .tab-btn { min-height: 34px; }
      #buddy-terminal .terminal-log { flex: 1 1 0; min-height: 0; padding: 10px 12px; overscroll-behavior: contain; }
      #buddy-terminal .cmd-bar { flex: none; padding: 8px 12px; }
      #buddy-terminal #cmd-input { min-height: 30px; font-size: 16px; } /* iPhones zoom in on anything smaller */

      .buddy-phone #buddy-tabs button { position: relative; flex: 1 1 0; min-width: 0; min-height: 50px; padding: 0; font-size: min(15px, 3.85vw); }
      #buddy-tabs .slots { display: block; margin-top: 1px; font-size: min(11.5px, 3vw); font-weight: 400; line-height: 1.1; letter-spacing: 0; opacity: .85; }
      #buddy-tabs .slots.full { color: #ff7a6b; font-weight: 700; opacity: 1; }
      #buddy-tabs .active .slots.full { color: inherit; } /* red doesn't show on every theme's open tab */
      /* The one you play in. */
      .buddy-phone #buddy-tabs [data-tab="play"] { flex-grow: 2; border-color: var(--border-bright); font-size: min(18.5px, 4.75vw); font-weight: 700; }
      .buddy-phone #buddy-tabs [data-tab="play"]:not(.active) { color: var(--text); }
      .buddy-phone #buddy-tabs [data-tab="more"] { flex: none; width: 46px; }
      .buddy-phone #buddy-tabs [data-tab="more"]::before { content: ""; position: absolute; top: calc(50% - 7px); left: calc(50% - 9px); width: 18px; height: 2px;
        background: currentColor; box-shadow: 0 6px, 0 12px; }
      .buddy-phone #buddy-tabs .news::after { content: ""; position: absolute; top: 7px; right: 7px; width: 8px; height: 8px;
        border-radius: 50%; background: var(--amber); }
      #app.buddy-phone #buddy-toasts { bottom: var(--buddy-bar-top, 130px); }
      body:has(.buddy-phone) .ctx-menu .ctx-item { min-height: 38px; }
      /* The game's windows get the whole screen. */
      body:has(.buddy-phone) .modal-box { width: 100vw; max-width: 100vw; max-height: 100dvh; }
      body:has(.buddy-phone) .modal-atlas { height: 100dvh; }
      body:has(.buddy-phone) .modal-atlas .box-title { font-size: 0; }
      body:has(.buddy-phone) #atlas-progress { font-size: 14px; }
    }`;
  document.head.append(style);

  function make(tag, props = {}, ...content) {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...content);
    return el;
  }
  const button = (className, label, onClick) => {
    const btn = make('button', { type: 'button', className }, label);
    btn.addEventListener('click', onClick);
    return btn;
  };
  const press = (id) => document.getElementById(id)?.click();
  const openTab = (tab) => document.dispatchEvent(new CustomEvent('buddy:tab', { detail: tab }));
  const capital = (text) => text.replace(/^\p{L}/u, (c) => c.toUpperCase());
  const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  // ---- The parts ----

  const place = make('span');
  const recall = make('span', { className: 'recall', title: 'Recall bound' }, '\u{1F3E0}');
  recall.addEventListener('click', () => buddyToasts?.show('Recall bound: scrolls of recall bring you here.', 'log-line')); // no hovering on a phone
  const level = make('span', { className: 'muted' });
  const buffs = make('div', { id: 'buddy-buffs' });
  const vitalsBox = make('div', { className: 'vitals' }, buffs);
  const top = make('section', { id: 'buddy-top', className: 'panel' },
    make('div', { className: 'panel-header' }, make('span', { className: 'box-title' }, '\u250C\u2500[ ', recall, place, ' ]'), level), vitalsBox);

  const activity = make('div', { id: 'buddy-activity' });
  const fill = make('span', { className: 'fill' });
  const doing = make('b');
  const bonus = make('span', { className: 'bonus' }); // your roll and what adds to it, in the game's words
  const rate = make('span', { className: 'rate' });
  const doButton = button('ascii-btn', '', () => send(doButton.dataset.cmd));
  activity.append(make('div', { className: 'state' }, fill, make('div', { className: 'what' }, doing, bonus), rate), doButton);

  const play = make('div', { id: 'buddy-play' });
  const own = make('div', { className: 'own' }); // the garden's, well's and world event's panels
  const stations = make('div', { className: 'stations' }); // what you can craft here
  play.append(stations, own);

  const teleport = button('teleport', '', () => buddyQuick.openTeleports(teleport));
  const questsBtn = button('quests', 'Quests', () => press('open-quests-btn'));
  const float = make('div', { id: 'buddy-float' }, questsBtn, button('map', 'Map', () => press('map-expand-btn')),
    button('notes', 'Notes', () => press('open-notes-btn')), teleport);

  const cmdLine = make('p', { className: 'cmd' });
  const lines = make('div', { className: 'lines' });
  const consoleBox = make('div', { id: 'buddy-console', role: 'button', tabIndex: 0, title: 'Open the console' }, cmdLine, make('div', { className: 'messages' }, lines));

  const gold = make('div', { id: 'buddy-gold' });
  const logBtn = button('ascii-btn', 'Log and chat', () => openTab('log'));
  const more = make('section', { id: 'buddy-more', className: 'panel' }, make('div', { className: 'choices' },
    logBtn,
    button('ascii-btn', 'This place', () => openTab('place')),
    button('ascii-btn', '\u2726 All buffs', () => press('open-buffs-btn')),
    button('ascii-btn', 'Rankings', () => press('open-ranks-btn')),
    button('ascii-btn', 'Players online', () => press('conn-pill')),
    button('ascii-btn', '\u2699\uFE0F Options', () => press('open-options-btn')),
    button('ascii-btn', 'Patch notes', () => press('open-patch-btn')),
    button('ascii-btn', '\u{1F41E} Report a bug', () => press('open-feedback-btn')),
    button('ascii-btn', 'Log out', () => press('logout-btn'))));

  app.append(top, activity, more);
  const terminal = make('div', { id: 'buddy-terminal' }, make('div', { className: 'panel-header' },
    make('span', { className: 'box-title' }, '\u250C\u2500[ Console ]'), button('tab-btn', '[X ESC]', () => closeConsole())));
  bar.append(play, float, consoleBox, terminal);
  document.getElementById('inv-count')?.before(gold);
  const slots = make('span', { className: 'slots' }); // under "Bag"
  document.querySelector('#buddy-tabs [data-tab="bag"]')?.append(slots);

  // ---- Buffs ----

  const BUFF_ICONS = [[/whetstone|attack|atk|combat/i, '\u2694\uFE0F'], [/pick|mining/i, '\u26CF\uFE0F'], [/axe|wax|wood/i, '\u{1FA93}'],
    [/lure|bait|fish/i, '\u{1F3A3}'], [/fed|food|feast/i, '\u{1F372}'], [/cocoa|warm|cold/i, '\u2615'], [/lantern|light/i, '\u{1F3EE}'],
    [/glyph|focus/i, '\u{1F52E}'], [/elixir|tonic|draught/i, '\u2697\uFE0F'], [/luck|fortune/i, '\u{1F340}'], [/aegis|def|ward/i, '\u{1F6E1}\uFE0F']];
  const LOW_SEC = 60;
  const MAX_BUFFS = 5;
  const GHOST_SEC = 600;
  const longest = new Map(); // buff id -> the most time it had, as the game only says what's left

  function drawBuffs(list) {
    const timed = list.filter((b) => b.remSec > 0);
    const debuff = ghostDebuff();
    for (const id of longest.keys()) if (!timed.some((b) => b.id === id)) longest.delete(id);
    for (const { id, remSec } of timed) longest.set(id, Math.max(longest.get(id) ?? (id === debuff?.id ? GHOST_SEC : 0), remSec));
    // More than fit: those that end first.
    const ghost = isGhost() && !timed.includes(debuff);
    const most = MAX_BUFFS - (ghost ? 1 : 0);
    const shown = timed.length > most ? [...timed].sort((a, b) => (b === debuff) - (a === debuff) || a.remSec - b.remSec).slice(0, most - 1) : timed;
    const key = JSON.stringify([ghost, debuff?.id, shown.map((b) => [b.id, b.label.replace(/\d+:\d\d/g, '')]), timed.length]);
    if (buffs.dataset.key !== key) { // kept otherwise, so a tap can't miss
      buffs.dataset.key = key;
      const ghostButton = () => {
        const btn = button('ghost', make('span', {}, '\u{1F47B}'), () => buddyToasts?.show(ghostTip(), 'log-line')); // no hovering on a phone
        btn.setAttribute('aria-label', 'Ghost');
        return btn;
      };
      buffs.replaceChildren(...shown.map(({ id, label }) => {
        if (id === debuff?.id) return ghostButton();
        const btn = button('', make('span', {}, BUFF_ICONS.find(([re]) => re.test(`${id} ${label}`))?.[1] ?? '\u2726'),
          () => document.dispatchEvent(new CustomEvent('buddy:buff', { detail: { id, above: btn } })));
        btn.title = label;
        btn.setAttribute('aria-label', label);
        return btn;
      }));
      if (shown.length < timed.length) {
        const rest = button('more', make('span', {}, `+${timed.length - shown.length}`), () => press('open-buffs-btn'));
        rest.style.setProperty('--left', '0%');
        buffs.append(rest);
      }
      if (ghost) {
        const btn = ghostButton();
        btn.style.setProperty('--left', '100%');
        buffs.append(btn);
      }
    }
    shown.forEach(({ id, remSec }, i) => {
      buffs.children[i].style.setProperty('--left', `${(remSec / longest.get(id)) * 100}%`);
      buffs.children[i].classList.toggle('low', remSec < LOW_SEC && id !== debuff?.id);
    });
  }

  // ---- What you're doing ----

  let lastJob = null; // the last "gather iron" or "fight rat", to pick up again

  // The game says how far along you are once a second, and every hit is random, so there's no telling
  // where you'll be next. The bar moves there quickly, by way of 100% and zero if you finished one.
  const STEP_MS = 250;
  const LAP_MS = 400;
  let filled = { job: '', share: 0 };
  let filling = null; // the animation

  function moveFill(job, share, trip) {
    const before = filled;
    if (job === before.job && (share === before.share || trip)) return; // there, or on its way
    filled = { job, share };
    const now = job === before.job ? (parseFloat(getComputedStyle(fill).width) / fill.parentElement.clientWidth) * 100 || 0 : 0;
    filling?.cancel();
    filling = null;
    if (!job) return; // stopped, or there
    const width = (percent, offset) => ({ width: `${percent}%`, offset });
    let frames = [width(now, 0), width(share, 1)];
    let timing = { duration: STEP_MS, easing: 'ease-out' };
    if (trip) { // the game says how long it takes
      frames = [width(share, 0), width(100, 1)];
      timing = { duration: Math.max(1, trip.start + trip.ms - Date.now()) };
    } else if (share < before.share && job === before.job || share < now - 0.5) {
      const turn = (100 - now) / (100 - now + share || 1); // same speed before and after
      frames = [width(now, 0), width(100, turn), width(0, turn), width(share, 1)];
      timing = { duration: LAP_MS };
    }
    filling = fill.animate(frames, { ...timing, fill: 'forwards' });
  }

  function drawActivity(player, room) {
    const trip = buddyTrip && Date.now() - buddyTrip.start < buddyTrip.ms + 2000 ? buddyTrip : null;
    const text = player.activity ?? '';
    const idle = !trip && (!text || /^\W*idle\b/i.test(text));
    const here = lastJob && [...room.nodes ?? [], ...room.monsters ?? []].some(({ id }) => id.toLowerCase() === lastJob.id);
    setText(doing, trip ? `Walking to ${trip.to}` : idle ? 'Idle'
      : capital(text) + (player.queuedAction ? `, then ${player.queuedAction}` : ''));
    const crew = player.crewBonus > 0 ? ` \u2022 Crew +${player.crewBonus} min` : '';
    setText(bonus, !idle && !trip && player.rollInfo ? player.rollInfo + crew : '');
    bonus.title = bonus.textContent;
    setText(rate, idle || trip ? '' : buddyXpRate());
    const share = trip ? Math.min(100, ((Date.now() - trip.start) / trip.ms) * 100) : idle ? 0 : player.activityPct ?? 0;
    moveFill(trip ? `trip ${trip.start}` : idle ? '' : text.replace(/\d+/g, ''), share, trip);
    const cmd = !idle ? 'stop' : here ? lastJob.cmd : '';
    doButton.classList.toggle('hidden', !cmd);
    doButton.dataset.cmd = cmd;
    setText(doButton, idle ? 'Resume' : 'Stop');
  }

  // ---- The categories ----

  // Bank, my stall, market. Anything new goes after.
  const SHOP_ORDER = ['open-bank-btn', 'open-stall-btn', 'open-market-btn'];
  const shopRank = ({ id }) => (SHOP_ORDER.includes(id) ? SHOP_ORDER.indexOf(id) : SHOP_ORDER.length);
  const isBound = ({ key }) => /recall bound/i.test(key);
  const plain = (key) => capital(key.replace(/^[^\p{L}\d]+/u, '').replace(/_/g, ' ').toLowerCase());

  function itemButton({ name, qty }, onClick) {
    const btn = button('item', name, () => onClick(btn));
    btn.append(make('span', { className: 'count' }, ` ${qty}`));
    paintItem(btn, name);
    return btn;
  }

  // A window like the game's, but smaller.
  function makeWindow(id) {
    const title = make('span', { className: 'box-title' });
    const body = make('div', { className: 'modal-body' });
    const modal = make('div', { id, className: 'modal-backdrop buddy-window hidden' });
    const close = () => modal.classList.add('hidden');
    modal.append(make('div', { className: 'modal-box' },
      make('div', { className: 'panel-header' }, title, button('tab-btn', '[X ESC]', close)), body));
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    window.addEventListener('keydown', (e) => {
      // The first Esc is for a menu over it. On window, to look before that closes.
      if (e.key === 'Escape' && document.getElementById('ctx-menu')?.classList.contains('hidden') !== false) close();
    }, true);
    document.body.append(modal);
    return { modal, title, body, close };
  }

  // Everyone here, however many.
  // Opened by a link on the divider. Not a <button>, which would look like the actions under it.
  const crowdLink = make('span', { className: 'crowd', role: 'button', tabIndex: 0 });
  crowdLink.addEventListener('click', () => { crowdModal.classList.remove('hidden'); drawCrowd(); });
  crowdLink.addEventListener('keydown', (e) => { if (e.key === 'Enter') crowdLink.click(); });
  const { modal: crowdModal, title: crowdTitle, body: crowdList, close: closeCrowd } = makeWindow('buddy-crowd');
  // Trading and so on goes on elsewhere.
  document.getElementById('ctx-menu')?.addEventListener('click', (e) => { if (e.target.closest('button:not(:disabled)')) closeCrowd(); }, true);

  const othersHere = ({ player, room }) => (room.players ?? []).filter((p) => p.username !== player.username);

  function drawCrowd() {
    if (crowdModal.classList.contains('hidden')) return;
    const others = othersHere(currentState).sort((a, b) => a.username.localeCompare(b.username, undefined, { sensitivity: 'base' }));
    const key = JSON.stringify(others);
    if (crowdList.dataset.key === key) return; // so a tap can't miss
    crowdList.dataset.key = key;
    crowdTitle.textContent = `\u2554\u2550[ PLAYERS HERE \u2014 ${others.length} ]\u2550\u2557`;
    const { scrollTop } = crowdList;
    crowdList.replaceChildren(...others.map(({ username, activity: doingWhat, shopOpen, isGhost }) => {
      const row = button('online-row', '', (e) => {
        const theirs = [...document.querySelectorAll('#players-list .player-row')].find((el) => el.dataset.playerName === username);
        const { clientX: x, clientY: y } = e;
        // After this click, as the game closes its menu on any.
        if (theirs) setTimeout(() => document.dispatchEvent(new CustomEvent('buddy:menu-of', { detail: { el: theirs, x, y } })));
      });
      row.append(make('span', { className: `online-name${isGhost ? ' is-ghost' : ''}` }, `${isGhost ? '\u2620 ' : ''}${username}`),
        make('span', { className: 'online-meta' }, shopOpen ? 'stall open' : doingWhat ?? ''));
      return row;
    }), ...(others.length ? [] : [make('div', { className: 'muted' }, 'Everyone left.')]));
    crowdList.scrollTop = scrollTop;
  }

  // [name, buttons, what they depend on], in order. Those with no buttons are left out.
  function categories(player, room) {
    // Crafting has its own tab, and being bound here is said next to the place's name. "Bind recall" stays.
    const chips = buddyQuick.readChips(room).filter((c) => !isBound(c) && !/^(craft|kiln\b.*)$/i.test(c.key));
    const iconOf = ({ kind, icon }) => (kind === 'monster' ? skillIcon('combat') : icon); // the others come a moment later, see nodeIcon
    const chipKey = (chip) => [chip.key, chip.level, iconOf(chip)];
    const chipsOf = (matches, className = '') => {
      const some = chips.filter(matches);
      return [() => some.map((chip) => {
        const label = chip.kind === 'npc' ? chip.name : plain(chip.key);
        const btn = buddyQuick.chipButton({ ...chip, label: iconOf(chip) ? `${iconOf(chip)} ${label}` : label });
        if (className) btn.classList.add(className);
        return btn;
      }), some.map(chipKey)];
    };
    const isEvent = (c) => c.type === 'qa-grab';
    const isPerson = (c) => c.kind === 'npc';
    const shops = buddyQuick.readShops().sort((a, b) => shopRank(a) - shopRank(b));
    const [places, placeKeys] = chipsOf((c) => !isEvent(c) && !isPerson(c) && !['node', 'monster'].includes(c.kind));

    const [people, peopleKeys] = chipsOf((c) => isPerson(c) && !isEvent(c));
    const crowd = othersHere({ player, room }).length;

    const exits = (room.exits ?? []).filter(({ dir }) => !buddyQuick.isStandardExit(dir)); // the others are on the map

    const usable = buddyQuick.readItems().filter(({ name }) => !buddyQuick.isTeleport(name));
    const isScroll = ({ name }) => /\bscroll\b/i.test(name) || itemTags(name)?.includes('scroll');
    const isElixir = ({ name }) => /\b(elixir|tonic|draught|potion)\b/i.test(name) || itemTags(name)?.includes('elixir');
    const isBuff = ({ name }) => itemTags(name)?.includes('buff') || /\b(whetstone|lure|oil|wax|cocoa|lantern)\b/i.test(name);
    const kindOf = (item) => (item.action === 'eat' ? 'Food' : isScroll(item) ? 'Scrolls' : isElixir(item) ? 'Elixirs' : isBuff(item) ? 'Buffs' : 'Use');
    const itemsOf = (kind) => {
      const some = usable.filter((item) => kindOf(item) === kind);
      return [() => some.map((item) => itemButton(item, () => send(`${item.action} ${item.name}`))), some];
    };

    const made = new Map(); // kind -> items
    const bag = new Map();
    for (const { name, qty } of player.inventory ?? []) bag.set(name, (bag.get(name) ?? 0) + qty);
    for (const [name, qty] of bag) {
      for (const { kind } of buddyMakes(name)) made.set(kind, [...made.get(kind) ?? [], { name, qty }]);
    }
    const makesOf = (kind) => {
      const some = made.get(kind) ?? [];
      return [() => some.map((item) => itemButton(item, (btn) => {
        const actions = buddyMakes(item.name).find((m) => m.kind === kind)?.actions; // the bag may have changed
        if (actions) document.dispatchEvent(new CustomEvent('buddy:menu', { detail: { title: `${kind} ${item.name}`, above: btn, actions } }));
      })), some];
    };

    const dead = canRevive() ? ['revive'] : [];
    return [
      ['Ghost', () => [button('revive', '\u{1F47B} Resurrect', () => send('revive'))], dead],
      ['Event', ...chipsOf(isEvent)],
      ['Gather', ...chipsOf((c) => c.kind === 'node', 'grow')],
      ['Fight', ...chipsOf((c) => c.kind === 'monster', 'grow')],
      ['Places', () => [...shops.map((shop) => {
        const btn = buddyQuick.shopButton(shop);
        btn.textContent = capital(buddyQuick.shopLabel(shop));
        if (shop.id === 'open-bank-btn') btn.prepend('\u{1F3E6} ');
        return btn;
      }), ...places(), button('inspect', '\u{1F50D} Inspect', () => send('inspect'))], [...shops.map((shop) => shop.id), ...placeKeys, 'inspect']],
      ['People', people, [...peopleKeys, ...(crowd ? ['players'] : [])]], // their button is on the divider
      ['Exits', () => exits.map(({ dir, name }) => button('exit', `${capital(dir)}: ${name}`, () => send(`go ${dir}`))), exits],
      ['Food', ...itemsOf('Food')],
      ['Buffs', ...itemsOf('Buffs')],
      ['Elixirs', ...itemsOf('Elixirs')],
      ['Scrolls', ...itemsOf('Scrolls')],
      ['Use', ...itemsOf('Use')],
      ['Cook', ...makesOf('Cook')],
      ['Smelt', ...makesOf('Smelt')],
      ['Smith', ...makesOf('Smith')],
    ].filter(([, , key]) => key.length);
  }

  // [icon, name, what it's for, tab of the crafting window, whether it's here, only shown when it is],
  // by the rules of that window.
  function drawStations(room) {
    const has = (feature) => Boolean(room.features?.includes(feature));
    const all = [
      ['\u2692\uFE0F', 'Anvil', 'smelt and smith', 'mining_smithing', has('anvil')],
      ['\u{1F525}', 'Hearth', 'cook', 'fishing', Boolean(room.hasFire || room.campfireActive || has('fire'))],
      ['\u2697\uFE0F', 'Alembic', 'brew elixirs', 'alchemy', has('alembic')],
      ['\u{1F3FA}', 'Kiln', 'smelt and smith faster', 'mining_smithing', has('kiln'), true],
      ['\u{1F3FA}', 'Crucible', 'smelt and smith faster', 'mining_smithing', has('solar_crucible'), true],
    ].filter(([, , , , here, onlyHere]) => here || !onlyHere);
    const key = JSON.stringify(all);
    if (stations.dataset.key === key) return;
    stations.dataset.key = key;
    stations.replaceChildren(...all.map(([icon, name, use, skill, here]) => {
      // Not a <button>, as they mostly tell what the place has.
      const el = make('span', { className: here ? 'station' : 'station missing', role: 'button', tabIndex: 0 }, icon);
      el.title = here ? `${name}: ${use} here` : `No ${name.toLowerCase()} here to ${use}`;
      el.setAttribute('aria-label', el.title);
      el.addEventListener('click', () => window.openCraftModal?.(skill));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.click(); });
      return el;
    }));
  }

  const sections = new Map(); // name -> { el, key }

  // Only what changed is redrawn, so a button can't be replaced while you tap it.
  function drawPlay(player, room) {
    drawStations(room);
    const now = categories(player, room);
    for (const [name, { el }] of sections) {
      if (now.some(([other]) => other === name)) continue;
      el.remove();
      sections.delete(name);
    }
    let before = own;
    for (const [name, buttons, dependsOn] of now) {
      const key = JSON.stringify(dependsOn);
      let section = sections.get(name);
      if (!section) {
        section = { el: make('section', { className: ['Ghost', 'Event', 'People'].includes(name) ? 'wide' : '' }, make('h2', {}, name), make('div', { className: 'buttons' })), key: null };
        section.el.dataset.name = name; // for themes
        if (name === 'People') section.el.firstChild.append(crowdLink);
        sections.set(name, section);
      }
      if (section.key !== key) {
        section.key = key;
        section.el.lastChild.replaceChildren(...buttons());
      }
      if (before.nextSibling !== section.el) before.after(section.el);
      before = section.el;
    }
    const crowd = othersHere({ player, room }).length;
    setText(crowdLink, `Players ${crowd}`);
    crowdLink.classList.toggle('hidden', !crowd);
    drawCrowd();
    buddyQuick.showPlayers(buddyQuick.readChips(room), play);
    labelRevive();
    // Lights up what you're gathering or fighting.
    const text = (player.activity ?? '').toLowerCase();
    const busy = [...room.nodes ?? [], ...room.monsters ?? []].find(({ id, name }) => (name && text.includes(name.toLowerCase()))
      || text.split(/[^a-z0-9_]+/).includes(id.toLowerCase()));
    for (const chip of play.querySelectorAll('.chip.grow')) {
      chip.classList.toggle('now', Boolean(busy) && chip.dataset.key.replace(/^[^\p{L}\d]+/u, '') === busy.id);
    }
  }

  // ---- The console: your last command, and the latest messages ----

  // Commands that answer with something to read, which gets a notification as well.
  const ASKS = /^(talk|inspect|analy[sz]e|examine|look|barter|browse|market|price|hand in|quests?|who|help|stats|revive)\b/i;
  const ANSWER_MS = 2500; // to wait for one
  const SETTLE_MS = 150; // it comes all at once, so after this much quiet that was it
  const MAX_MESSAGES = 4; // up to three to read, and the one on its way out
  let answer = null; // being received: { cmd, lines, timer }

  function sawCommand(text) {
    const cmd = text.replace(/^>\s*/, '');
    setText(cmdLine, `> ${cmd}`);
    const job = cmd.match(/^(?:gather|fight) (\S+)/i);
    if (job) lastJob = { id: job[1].toLowerCase(), cmd };
    finishAnswer(); // to the command before
    if (ASKS.test(cmd)) answer = { cmd, lines: [], timer: setTimeout(finishAnswer, ANSWER_MS) };
  }

  function sawLine(line) {
    const text = lineText(line);
    // What you're doing goes on meanwhile: "You gather 1 iron ore. (+70 Mining/Smith XP)"
    if (!answer || !text.trim() || /^You .*\(\+[\d,]+ [^()]+ XP\)/.test(text)) return;
    answer.lines.push({ text, className: line.className.replace(/\blog-unread\b/, '') });
    clearTimeout(answer.timer);
    answer.timer = setTimeout(finishAnswer, SETTLE_MS);
  }

  const answerWindow = makeWindow('buddy-answer');
  const isLong = (list) => list.length > 3 || list.some(({ className }) => /\blog-(header|sep)\b/.test(className))
    || list.reduce((sum, { text }) => sum + text.length + 40 * (text.split('\n').length - 1), 0) > 220;

  function finishAnswer() {
    if (!answer) return;
    const { cmd, lines: list, timer } = answer;
    clearTimeout(timer);
    answer = null;
    if (!list.length || app.dataset.tab === 'log' || consoleOpen()) return; // you're reading it there
    if (/^talk\b/i.test(cmd) && document.querySelector('#dialogue-drawer:not(.hidden)')) return; // it's all in there
    if (!isLong(list)) {
      for (const { text, className } of list) buddyToasts?.show(text.trim(), className);
      return;
    }
    const about = cmd.replace(/^\S+\s*/, '') || (/^(inspect|look|examine)$/i.test(cmd) ? currentState?.room?.name : '') || cmd;
    setText(answerWindow.title, `\u2554\u2550[ ${about.toUpperCase()} ]\u2550\u2557`);
    answerWindow.body.replaceChildren(...list.flatMap(({ text, className }) => text.split('\n').map((row) => drawRow(row, className))));
    answerWindow.modal.classList.remove('hidden');
    answerWindow.body.scrollTop = 0;
  }

  // Frames are drawn for a wide terminal. Here "\u2554\u2550\u2550\u2550 NAME \u2550\u2550\u2550\u2557" is just the name, and an edge is a line.
  function drawRow(row, className) {
    const inside = row.replace(/^\s*[\u2500-\u257F]+(?=\s|\[|$)/, '').replace(/\s*[\u2500-\u257F]+\s*$/, '');
    if (!inside.trim()) return make(row.trim() ? 'hr' : 'p');
    return make('p', { className }, inside === row ? row : inside.trim());
  }

  buddyMessage = (text, className, boldStart = 0) => {
    className = className.replace(/\blog-unread\b/, ''); // you're reading it here
    const line = make('p', { className }, ...(boldStart ? [make('strong', {}, text.slice(0, boldStart))] : []), text.slice(boldStart));
    lines.append(line);
    while (lines.children.length > MAX_MESSAGES) lines.firstChild.remove();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      lines.animate([{ transform: `translateY(${line.offsetHeight}px)` }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    }
    if (app.dataset.tab === 'log' || consoleOpen()) return;
    const tooTall = line.offsetHeight > lines.parentElement.clientHeight;
    if (answer && !/\blog-levelup\b/.test(className)) return; // shown when it's complete
    if (tooTall || /\blog-levelup\b/.test(className)) buddyToasts?.show(text, className, boldStart);
  };

  new MutationObserver((records) => {
    if (!smallScreen.matches) return;
    for (const line of records.flatMap((r) => [...r.addedNodes])) {
      if (line.nodeType !== 1 || !line.classList.contains('log-line')) continue; // or a divider
      if (line.classList.contains('log-echo')) sawCommand(lineText(line).trim());
      else sawLine(line);
    }
  }).observe(log, { childList: true });

  // Someone said something: on the console too, with a dot until you've looked.
  const chat = document.getElementById('chat-log');
  const setNews = (on) => {
    document.querySelector('#buddy-tabs [data-tab="more"]')?.classList.toggle('news', on);
    setText(logBtn, on ? 'Log and chat \u25CF' : 'Log and chat');
  };
  if (chat) {
    new MutationObserver((records) => {
      const added = records.flatMap((r) => [...r.addedNodes]);
      if (!smallScreen.matches || added.length !== 1) return; // several at once is old chat being loaded
      const sender = added[0].querySelector?.('.chat-sender');
      const me = currentState?.player?.username;
      if (!sender || sender.textContent === `${me}:`) return;
      const said = `${sender.textContent} ${sender.nextSibling?.textContent ?? ''}`;
      buddyMessage(said, 'log-line');
      if (consoleOpen()) buddyToasts?.show(said, 'log-line'); // chat isn't in the terminal
      if (!['log', 'place'].includes(app.dataset.tab)) setNews(true);
    }).observe(chat, { childList: true });
  }

  // ---- The console opened up: the game's terminal and command box ----

  const form = document.getElementById('cmd-form');
  const input = document.getElementById('cmd-input');
  const seen = window.visualViewport;
  const consoleOpen = () => app.classList.contains('buddy-console-open');
  let readingAt = null; // how far down you are, if you scrolled up to read

  function openConsole() {
    if (!on || consoleOpen()) return;
    for (const el of [log, form]) move(el, (it) => terminal.append(it));
    app.classList.add('buddy-console-open');
    buddyToasts?.clear();
    readingAt = null;
    log.scrollTop = log.scrollHeight;
    fitKeyboard();
    if (matchMedia('(pointer: fine)').matches) input?.focus(); // on a phone the keyboard would cover what you came to read
  }

  function closeConsole() {
    if (!consoleOpen()) return;
    input?.blur(); // puts the keyboard away
    app.classList.remove('buddy-console-open', 'buddy-typing');
    for (const el of [log, form]) putBack(el);
    log.scrollTop = log.scrollHeight; // moving it scrolled it to the top
    buddyQuick.measureBar();
  }

  consoleBox.addEventListener('click', openConsole);
  consoleBox.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    openConsole();
  });
  document.getElementById('buddy-tabs')?.addEventListener('click', (e) => {
    if (e.target.closest('button')) closeConsole();
  }, true);
  window.addEventListener('keydown', (e) => {
    // Menus, windows and questions over it go first. On window, to look before those close.
    if (e.key === 'Escape' && !document.querySelector('.actx, .ctx-menu:not(.hidden), .modal-backdrop:not(.hidden), dialog[open]')) closeConsole();
  }, true);

  // The game scrolls down for every message. Not while you're reading, unless it's your own command.
  log.addEventListener('scroll', () => {
    readingAt = consoleOpen() && log.scrollHeight - log.clientHeight - log.scrollTop > 30 ? log.scrollTop : null;
  });
  new MutationObserver((records) => {
    if (readingAt === null || !consoleOpen()) return;
    if (records.some((r) => [...r.addedNodes].some((el) => el.classList?.contains('log-echo')))) readingAt = null;
    else log.scrollTop = readingAt;
  }).observe(log, { childList: true });

  // The page doesn't shrink for the keyboard on most phones, it's just covered.
  function fitKeyboard() {
    if (!seen || !consoleOpen() || Math.abs(seen.scale - 1) > 0.01) return;
    app.style.setProperty('--buddy-seen', `${Math.round(seen.height)}px`);
    app.classList.toggle('buddy-typing', document.documentElement.clientHeight - seen.height > 120);
    window.scrollTo(0, 0);
    if (readingAt === null) log.scrollTop = log.scrollHeight;
  }
  seen?.addEventListener('resize', fitKeyboard);

  // ---- The map: closes once you're on your way, and can offer a scroll where one goes ----

  const atlas = document.getElementById('atlas-canvas');
  function closeMap() { // only on phones, as it doesn't cover everything elsewhere
    if (!on) return;
    press('atlas-close-btn');
    openTab('play');
  }
  document.addEventListener('buddy:left-by-map', closeMap);
  let pressedAt = null;
  // Both the big map and the small one beside the terminal.
  document.addEventListener('pointerdown', (e) => { pressedAt = [e.clientX, e.clientY]; }, true);
  document.addEventListener('click', (e) => {
    const pin = e.target.closest?.('.wmap-pin[data-tid]');
    if (!pin) return;
    if (pressedAt && Math.hypot(e.clientX - pressedAt[0], e.clientY - pressedAt[1]) > 5) return; // you moved the map
    const go = pin.dataset.go;
    const tile = currentState.room.worldAtlas?.tiles?.find((t) => t.id === pin.dataset.tid);
    const scrolls = tile?.visited && !tile.current ? teleportsTo(tile.name) : [];
    if (!scrolls.length || (go && settingValue('clickTravels'))) {
      if (go) setTimeout(closeMap); // the game sends you there first
      return;
    }
    e.stopPropagation();
    document.dispatchEvent(new CustomEvent('buddy:menu', { detail: { title: tile.name, above: pin, actions: [
      ...(go ? [['Travel here', () => { send(go); closeMap(); }]] : []),
      ...scrolls.map(({ name, kind, qty }) => [`Teleport (${kind} x${qty})`, () => { useTeleport(name); closeMap(); }]),
    ] } }));
  }, true);

  function markPins() {
    for (const pin of atlas?.querySelectorAll('.wmap-pin[data-tid]') ?? []) {
      const tile = currentState.room.worldAtlas?.tiles?.find((t) => t.id === pin.dataset.tid);
      const purple = Boolean(tile?.visited && !tile.current && teleportsTo(tile.name).length);
      pin.style.borderColor = purple ? '#b06cf5' : '';
      pin.style.boxShadow = purple ? '0 0 0 1px #b06cf5' : '';
    }
  }
  if (atlas) new MutationObserver(() => { if (on) markPins(); }).observe(atlas, { childList: true, subtree: true });

  // ---- Keeping up ----

  function update() {
    const state = typeof currentState === 'undefined' ? null : currentState;
    if (!on || !state?.player || !state.room) return;
    const { player, room } = state;
    setText(place, room.name ?? '');
    recall.classList.toggle('hidden', !buddyQuick.readChips(room).some(isBound));
    setText(level, `LV ${document.getElementById('player-total-lvl')?.textContent ?? ''}`);
    setText(gold, document.getElementById('player-gold')?.textContent ?? '');
    const used = player.inventory?.length ?? 0;
    setText(slots, player.maxSlots ? `${used}/${player.maxSlots}` : '');
    slots.classList.toggle('full', used >= player.maxSlots);
    drawBuffs(player.buffs ?? []);
    drawActivity(player, room);
    drawPlay(player, room);
    const scrolls = teleportScrolls().reduce((sum, { qty }) => sum + qty, 0);
    setText(teleport, scrolls ? `Teleport ${scrolls}` : 'Teleport');
    teleport.disabled = !scrolls;
    const quests = (player.quests ?? []).filter((q) => q.status === 'active').length;
    setText(questsBtn, quests ? `Quests ${quests}` : 'Quests');
  }

  // ---- Switching layouts ----

  let on = false;
  const homes = new Map(); // moved element -> the comment that keeps its place

  function move(el, to) {
    if (!el) return;
    const home = document.createComment(' moved by Askiiland Buddy ');
    el.before(home);
    homes.set(el, home);
    to(el);
  }

  function putBack(el) {
    homes.get(el)?.replaceWith(el);
    homes.delete(el);
  }

  // Talking to someone: see talkWindow.
  const talk = document.getElementById('dialogue-drawer');
  // The game puts the cursor in the command box after each choice, which would bring up the keyboard.
  talk?.addEventListener('click', () => { if (on) document.activeElement?.blur(); });

  function setLayout() {
    if (smallScreen.matches === on) return;
    on = !on;
    app.classList.toggle('buddy-phone', on);
    if (on) {
      move(vitals, (el) => vitalsBox.prepend(el));
      move(document.getElementById('buddy-collapse'), (el) => document.querySelector('.inv-block .tab-group')?.after(el));
      // The event banner, and the boxes some rooms have between the terminal's title and its log.
      const boxes = document.querySelectorAll('#world-event-banner, .col-center > div:not(.panel-header, .terminal-log, [id^="buddy"], [class^="buddy"])');
      for (const box of boxes) move(box, (el) => own.append(el));
      update();
    } else {
      setText(slots, '');
      closeCrowd();
      answerWindow.close();
      closeConsole();
      for (const [el, home] of homes) home.replaceWith(el);
      homes.clear();
    }
    buddyQuick.measureBar();
  }

  new MutationObserver((records) => {
    if (records.some((r) => r.attributeName === 'data-tab')) closeConsole();
    if (['log', 'place'].includes(app.dataset.tab)) setNews(false);
    buddyQuick.measureBar();
  }).observe(app, { attributeFilter: ['data-tab', 'class'] });
  // The one part the game redraws with every update.
  new MutationObserver(update).observe(roomMeta, { childList: true });
  smallScreen.addEventListener('change', setLayout);
  setLayout();
  console.log('[Askiiland Buddy] phone layout ready');
})();
