// ==UserScript==
// @name         Askiiland Buddy
// @namespace    askiiland-buddy
// @version      2.20.0
// @description  XP/hour and time to next level, right-click menus, and tabs with toasts on small screens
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

// How many more of an item fit in the bag as it is now: free slots, plus room on
// the stacks you have. For crafting, slots that free up on the way don't count,
// as the game may want the room up front.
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
  [/alch|farm/i, '⚗️'],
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

// The scrolls in your bag that go to a zone: [{ name, kind, qty }], kind being "waypoint" or "recall".
function teleportsTo(zone) {
  const inventory = typeof currentState === 'undefined' ? null : currentState?.player?.inventory;
  if (!inventory) return [];
  const key = zone.toLowerCase();
  const names = [[`waypoint: ${key}`, 'waypoint'], ...(key === recallZone() ? [['scroll of recall', 'recall']] : [])];
  return names.map(([wanted, kind]) => {
    const stacks = inventory.filter((item) => item.name.toLowerCase() === wanted);
    return { name: wanted, kind, qty: stacks.reduce((sum, item) => sum + item.qty, 0) };
  }).filter(({ qty }) => qty > 0);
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
];

function settingValue(key) {
  const { initial, choices } = SETTINGS.find((setting) => setting.key === key);
  const saved = buddySettings.load()[key];
  const valid = choices ? choices.some(([value]) => value === saved) : typeof saved === 'boolean';
  return valid ? saved : initial;
}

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
      #app[data-tab="terminal"] #buddy-toasts { bottom: calc(122px + var(--buddy-bar, 0px)); }
      #app[data-tab="player"] #buddy-toasts { bottom: calc(134px + var(--buddy-bar, 0px)); } /* above the item line */
    }
    #buddy-toasts button { flex: none; display: flex; justify-content: space-between; gap: 10px;
      max-width: min(340px, 86vw); max-height: 30vh; overflow: hidden; padding: 8px 12px;
      border: 1px solid var(--border-bright); background: var(--panel); box-shadow: 0 2px 10px #000;
      color: var(--text); font: inherit; font-size: 12.5px; text-align: left; cursor: pointer;
      pointer-events: auto; animation: buddy-in .3s ease-out; }
    #buddy-toasts button.leaving { animation: buddy-out .3s ease-in forwards; pointer-events: none; }
    #buddy-toasts .log-line { margin: 0; min-width: 0; }
    #buddy-toasts .count { color: var(--muted); }
    /* Timed: fills from left to right. Sits below the plain ones, above gold. */
    #buddy-toasts button.timed { order: 1; position: relative; }
    #buddy-toasts .timed .log-line { position: relative; }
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

  // Centre on the terminal column, or on whichever tab is open.
  function place() {
    const visible = [...app.querySelectorAll('.col-center, .col-left, .col-right')].filter((el) => el.offsetWidth);
    const panel = visible.find((el) => el.matches('.col-center')) ?? visible[0];
    if (!panel) return;
    const { left, right } = panel.getBoundingClientRect();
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

  // One that fills up over ms, starting elapsed ms in. Returns a function that closes it.
  function showTimed(text, className, ms, elapsed, onClick) {
    const message = document.createElement('span');
    message.className = className;
    message.textContent = text;
    const toast = add('timed', onClick, makeFill(ms, elapsed), message);
    restartTimer(toast, ms - elapsed);
    return () => dismiss(toast);
  }

  // Everything but the action ones.
  const clear = () => box.querySelectorAll('.plain, .timed').forEach((el) => el.remove());

  return { show, showAction, showTimed, clear };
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

  // On small screens the terminal may be on a hidden tab; bring it up.
  const showTerminal = () => document.dispatchEvent(new Event('buddy:show-terminal'));

  // Puts the name in the command box with the cursor in front, ready for a verb.
  const fill = (name) => [`Type a command for ${name}...`, () => {
    showTerminal();
    input.value = ` ${name}`;
    input.focus();
    input.setSelectionRange(0, 0);
  }];

  // Puts an unfinished command in the box with the cursor at the end.
  const pretype = (label, cmd) => [label, () => {
    showTerminal();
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
    const max = Math.min(
      ...recipe.inputs.map((i) => Math.floor(countOf(i.name) / i.qty)),
      Math.floor(roomFor(recipe.name) / (recipe.outputQty || 1)),
    );
    return { max, why: 'no bag space' };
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

  // Drop > 1, 5, 10, X..., All
  const amounts = (label, verb, name, allRow) => [label, [
    ...[1, 5, 10].map((n) => run(String(n), `${verb} ${name} ${n}`)),
    pretype('X...', `${verb} ${name} `),
    allRow,
  ]];
  const amountMenu = (label, verb, name) => amounts(label, verb, name,
    ['All', () => confirmAll(label, verb, name)]);
  // Give > Warden Orin > 1, 5, 10, X..., All, sent as "give orin oak log 5"
  const giveMenu = (name) => ['Give', (currentState.room?.npcs ?? []).map((npc) => amounts(npc.name, `give ${npc.id}`, name,
    ['All', () => confirmAll('Give', 'give', name, npc)]))];
  const craftMenu = (label, verb, name) => amounts(label, verb, name, craftAllRow(verb, name));

  // "iron ore" -> "iron bar". Ores whose bar has another name go in BAR_FOR.
  const BAR_FOR = { copper: 'bronze', tin: 'bronze' };
  function barFrom(name) {
    const metal = name.match(/^(.+) ore$/i)?.[1].toLowerCase();
    return metal && `${BAR_FOR[metal] ?? metal} bar`;
  }

  // "raw trout" -> "cooked trout", by the recipe that takes only that, as names can
  // differ ("raw abyssal eel" makes "cooked eel"). Dishes with more in them are under Craft.
  const cookedFrom = (name) => buddyRecipes?.find((r) => r.station === 'fire' && r.inputs.length === 1 && r.inputs[0].name === name)?.name;

  // Smith > Sword (3 bars ea.) > 1, 5, 10, X..., All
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

  const roomName = () => document.getElementById('room-name')?.textContent.trim().toLowerCase() ?? '';

  const itemActions = (name) => [
    ['Inspect', () => { send(`inspect ${name}`); showTerminal(); }],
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

  // ---- What can be right-clicked: selector -> { title, actions, merge, sameAs } ----

  // merge: puts the actions among the items the game has for it. Without it, they go on top.
  // sameAs: another element, whose menu in the game to open instead.

  const TARGETS = {
    '#inv-list .inv-row': (row) => {
      const name = row.querySelector('span').textContent.replace(/^·\s*/, '').trim();
      const [inspect, typeCommand] = itemActions(name);
      const atWell = currentState.player.well?.inWell && !/glyph/i.test(name); // wells don't take glyphs
      const bar = barFrom(name);
      const smith = smithMenu(name);
      const cooked = cookedFrom(name);
      const atBank = currentState.player.hasBankAccess;
      const uses = primaryActions(name);
      const make = [
        ...(bar ? [craftMenu('Smelt', 'smith', bar)] : []), // the amount is in bars
        ...(smith ? [smith] : []),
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
        title: btn.textContent,
        actions: [['Talk', () => { send(`talk ${id}`); showTerminal(); }]],
        // The game has a menu for them, but only on their button.
        sameAs: [...document.querySelectorAll('.qa-chip[data-ctx-kind="npc"]')].find((chip) => chip.dataset.ctxId === id),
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
        ...teleportsTo(zone).map(({ name, kind, qty }) => run(`Teleport (${kind} x${qty})`, `use ${name}`)),
        run('Travel here', `move ${zone.toLowerCase()}`),
      ] };
    },
    // Only the game has a menu here. ALL becomes what fits in your bag, and X... is new.
    '.bank-row-v2[data-bank-item]': (row) => {
      const name = row.dataset.bankItem;
      const withdraw = (ask) => document.dispatchEvent(new CustomEvent('buddy:withdraw', { detail: { name, ask } }));
      return { title: name, actions: [], merge: (items) => items.flatMap((item) => (
        /withdraw all\b/i.test(item.label) ? [
          { ...item, label: item.label.replace(/all\b/i, 'X...'), onClick: () => withdraw(true) },
          { ...item, onClick: () => withdraw(false) },
        ] : [item])) };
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
  const ICONS = { Smelt: '\u{1F525}', Smith: '\u2692', Cook: '\u{1F373}', 'Craft\u2026': '\u{1F6E0}', Inspect: '\u{1F50D}', Give: '\u{1F381}',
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
    .buddy-confirm button { padding: 6px 14px; border: 1px solid #3c7a50; background: none; color: inherit;
      font: inherit; cursor: pointer; }
    .buddy-confirm .yes { border-color: #eb7a7a; color: #eb7a7a; }
    .buddy-marked { background: rgba(108, 240, 139, .08); } /* the game's own hover colour */
    .actx-row { position: relative; }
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
      if (gameShow && info.sameAs) {
        e.preventDefault();
        e.stopPropagation();
        document.dispatchEvent(new CustomEvent('buddy:menu-of', { detail: { el: info.sameAs, x: e.clientX, y: e.clientY } }));
        return;
      }
      target = { el, selector, describe, info };
      return;
    }
  }, true);

  // Opens the game's menu for another element.
  document.addEventListener('buddy:menu-of', ({ detail: { el, x, y } }) => {
    el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
  });

  // The game's own actions that answer in the terminal, or type in it.
  const IN_TERMINAL = /analyze|inspect|market|talk|hand in|barter|browse|quick-list|mention/i;
  const bringUpTerminal = (item) => (IN_TERMINAL.test(item.label)
    ? { ...item, onClick: () => { showTerminal(); item.onClick(); } } : item);

  if (gameShow) {
    window.showCtxMenu = (x, y, title, gameItems) => {
      const now = target;
      target = null;
      try {
        const items = gameItems.map((item) => (item === 'sep' ? item : bringUpTerminal(item)));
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

  // For the other features: { title, actions, above }, above being the button it belongs to.
  document.addEventListener('buddy:menu', ({ detail }) => setTimeout(() => { // the game closes its menu on any click
    close();
    const { right, top } = detail.above.getBoundingClientRect();
    open(detail, 0, 0);
    menu.style.left = `${right - menu.offsetWidth}px`;
    menu.style.top = `${top - menu.offsetHeight - 4}px`;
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

  const TABS = { player: 'PLAYER', terminal: 'TERMINAL', location: 'LOCATION' };

  // 980px is where the game itself switches to its small layout.
  const style = document.createElement('style');
  style.textContent = `
    #buddy-tabs { display: none; }
    @media (max-width: 980px) {
      html, body { height: 100%; overflow: hidden; }
      #app { display: flex; flex-direction: column; height: 100vh; height: 100dvh; padding: 8px; gap: 8px; }
      #app > .panel { flex: 1; min-width: 0; min-height: 0; order: 0; }
      #app[data-tab="player"] > .panel:not(.col-left),
      #app[data-tab="terminal"] > .panel:not(.col-center),
      #app[data-tab="location"] > .panel:not(.col-right) { display: none; }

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
  for (const [key, label] of Object.entries(TABS)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.tab = key;
    btn.textContent = `[${label}]`;
    btn.addEventListener('click', () => show(key));
    nav.append(btn);
  }
  app.append(nav);

  const toBottom = (el) => { el.scrollTop = el.scrollHeight; };

  // ---- Toasts: terminal messages while the terminal tab is hidden ----

  const smallScreen = matchMedia('(max-width: 980px)');

  // "You gather 1 iron ore. (+70 Mining/Smith XP)" -> "+1 iron ore. +70 [icon] XP"
  // Same for "You craft 1x mithril bar. (+125 Mining/Smith XP)".
  // A "[Mastery x2!]" after the item is dropped; the amount already includes it.
  const GAINED_ITEM_RE = /^You (?:gather|catch|fish|chop|cut|mine|harvest|collect|craft|smelt|smith|forge|cook|fletch|make) (\d+)x? (.+?)(?: \[Mastery[^\]]*\])?\. \(\+([\d,]+) ([^()]+) XP\)$/i;

  function addToast(text, className) {
    const m = text.match(GAINED_ITEM_RE);
    if (!m) { buddyToasts?.show(text, className); return; }
    const [, qty, item, xp, skill] = m;
    const amount = `+${qty}`;
    const short = `${amount} ${item}. +${xp} ${skillIcon(skill) ?? skill} XP`;
    buddyToasts?.show(short, className, qty === '1' ? 0 : amount.length); // bold anything but +1
  }

  // Entering a room logs "[Old Quarry] description", then "Exits: ...", then
  // "Nodes: ...". Show one "Arrived in" toast for the lot. The first line is held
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
    if (app.dataset.tab !== 'terminal') addToast(text, className);
  }

  // "Passed through Old Quarry. Continuing toward Crystal Cavern (30s)..." fills up
  // over that time. So does "You set out toward Misty Pier (30s)... Type 'stop' to cancel."
  const TRAVEL_RE = /\b(?:toward|towards|to|for|into) ([^.(]+?) \((\d+)\s*s\)[.\u2026]*(\s*Type 'stop'.*)?$/i;
  let trip = null; // { text, className, to, start, ms, close }

  function endTrip() {
    trip?.close?.();
    trip = null;
  }

  function showTrip() {
    const elapsed = trip ? Date.now() - trip.start : 0;
    if (!trip || elapsed >= trip.ms) return;
    trip.close = buddyToasts?.showTimed(trip.text, trip.className, trip.ms, elapsed,
      () => { trip = null; }); // dismissed: don't bring it back on a tab switch
  }

  // Followed on every tab, so the bar is right when you leave the terminal mid-trip.
  // Returns true if the line started a trip.
  function trackTrip(text, className) {
    const m = text.match(TRAVEL_RE);
    if (m) {
      endTrip();
      // The "Type 'stop'" hint is left out of the notification.
      trip = { text: text.slice(0, text.length - (m[3]?.length ?? 0)), className, to: m[1].toLowerCase(), start: Date.now(), ms: Number(m[2]) * 1000 };
      return true;
    }
    const arrivedIn = text.match(/^\[([^\]]+)\]/)?.[1].toLowerCase();
    // Arrived, or started doing something else instead.
    if (trip && (arrivedIn === trip.to || /^You begin /i.test(text))) endTrip();
    return false;
  }

  function handleLine(text, className) {
    const name = text.match(/^\[([^\]]+)\]/)?.[1];
    if (name) {
      releaseHeld();
      inRoomText = /\nExits:/i.test(text); // all in one message
      if (inRoomText) addToast(`Arrived in: ${name}`, className);
      else held = { name, text, className, timer: setTimeout(releaseHeld, HOLD_MS) };
      return;
    }
    if (held && /^Exits:/i.test(text)) {
      clearTimeout(held.timer);
      addToast(`Arrived in: ${held.name}`, held.className);
      held = null;
      inRoomText = true;
      return;
    }
    if (inRoomText && ROOM_DETAIL_RE.test(text)) return;
    releaseHeld();
    inRoomText = false;
    addToast(text, className);
  }

  new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const line of addedNodes) {
        if (line.nodeType !== 1 || !line.classList.contains('log-line')) continue; // or a divider
        const text = lineText(line).trim();
        if (/^>?\s*stop$/i.test(text)) endTrip(); // you cancelled it
        // Skip blank lines and the echo of your own commands.
        if (line.classList.contains('log-echo') || !text) continue;
        if (/^Disconnected from server/.test(text)) continue; // has its own box, with a button
        const startsTrip = trackTrip(text, line.className);
        if (!smallScreen.matches || app.dataset.tab === 'terminal' || app.classList.contains('hidden')) continue;
        if (startsTrip) showTrip();
        else handleLine(text, line.className);
      }
    }
  }).observe(log, { childList: true });

  // ---- Switching ----

  function show(key) {
    if (app.dataset.tab === key) return;
    const fromTerminal = app.dataset.tab === 'terminal';
    app.dataset.tab = key;
    if (key === 'terminal') buddyToasts?.clear();
    else if (fromTerminal && smallScreen.matches) showTrip();
    for (const btn of nav.children) btn.classList.toggle('active', btn.dataset.tab === key);
    // Hidden panels can't scroll, so catch up on what arrived meanwhile.
    toBottom(log);
    toBottom(chat);
  }

  document.addEventListener('buddy:show-terminal', () => show('terminal'));
  // Tapping an item or NPC answers in the terminal.
  app.addEventListener('click', (e) => {
    if (e.target.closest('#inv-list .inv-row, #room-meta .npc-meta')) show('terminal');
  });
  // Leaving the small layout brings hidden panels back: scroll those too.
  smallScreen.addEventListener('change', () => {
    buddyToasts?.clear();
    toBottom(log);
    toBottom(chat);
  });

  show('terminal');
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
    const close = buddyToasts?.showAction('gold', message, 'Click here to grab', () => {
      popup = null;
      document.dispatchEvent(new CustomEvent('buddy:send', { detail: 'grab' }));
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
    const left = new Map((player.buffs ?? []).filter((b) => b.remSec).map((b) => [buffKey(b), b.remSec]));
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
    const ending = (player.buffs ?? []).filter((b) => b.remSec > 0 && b.remSec <= WARN_SEC);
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

// ===== Quest journal: active and completed tabs, and quests that fold open =====

(function questJournal() {
  'use strict';

  const body = document.getElementById('quests-body');
  const openBtn = document.getElementById('open-quests-btn');
  if (!body || !openBtn) return;

  const style = document.createElement('style');
  style.textContent = `
    #quests-body .quest-header { cursor: pointer; }
    #quests-body .quest-header > :first-child::before { content: '\\25B8'; display: inline-block; width: 1.3em; }
    #quests-body .quest-header[aria-expanded="true"] > :first-child::before { content: '\\25BE'; }
    #quests-body .quest-header[aria-expanded="false"] { margin-bottom: 0; }`;
  document.head.append(style);

  const row = document.createElement('div');
  row.className = 'tag-row';
  const controls = document.createElement('div');
  controls.className = 'modal-controls hidden';
  controls.append(row);
  body.before(controls);

  const none = document.createElement('div');
  none.className = 'muted';

  let shown = 'Active';
  const tabs = ['Active', 'Completed'].map((label) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-pill';
    btn.addEventListener('click', () => {
      shown = label;
      update();
      body.scrollTop = 0;
    });
    row.append(btn);
    return { label, btn };
  });

  const opened = new Set(); // names of the quests folded open
  let focused = null;       // name of the quest the keyboard is on

  // "[COMPLETED] The Silent Well": the tab says as much, so only the name is left.
  function prepare(card) {
    const title = card.querySelector('.quest-header > span');
    const [, status, name] = title.textContent.match(/^\s*\[(\w+)\]\s*(.*)$/s) ?? [null, '', title.textContent];
    title.textContent = name;
    card.dataset.tab = status === 'COMPLETED' ? 'Completed' : 'Active';
    card.dataset.quest = name;
    const header = title.parentElement;
    header.tabIndex = 0;
    header.setAttribute('role', 'button');
  }

  function update() {
    observer.disconnect(); // don't react to our own changes
    none.remove();
    const cards = [...body.querySelectorAll('.quest-card')];
    controls.classList.toggle('hidden', !cards.length); // the game has its own message for no quests at all
    for (const card of cards) {
      if (!card.dataset.tab) prepare(card);
      const { tab, quest } = card.dataset;
      const header = card.querySelector('.quest-header');
      card.classList.toggle('hidden', tab !== shown);
      header.setAttribute('aria-expanded', opened.has(quest));
      card.querySelector('.quest-clues-list').classList.toggle('hidden', !opened.has(quest));
      if (quest === focused && document.activeElement === document.body) header.focus({ preventScroll: true });
    }
    for (const { label, btn } of tabs) {
      const count = cards.filter((card) => card.dataset.tab === label).length;
      btn.textContent = `[${label} ${count}]`;
      btn.classList.toggle('active', label === shown);
      if (label === shown && cards.length && !count) {
        none.textContent = `No ${label.toLowerCase()} quests.`;
        body.append(none);
      }
    }
    observer.observe(body, { childList: true });
  }

  function toggle(quest) {
    if (!opened.delete(quest)) opened.add(quest);
    update();
  }

  // A redraw between pressing and letting go replaces the quest under the mouse, so go by
  // name and place instead of by element.
  const questAt = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('#quests-body .quest-header')?.parentElement.dataset.quest;
  let pressed;
  body.addEventListener('pointerdown', (e) => { pressed = questAt(e); });
  body.addEventListener('click', (e) => {
    const quest = questAt(e);
    if (quest !== undefined && quest === pressed) toggle(quest);
  });
  body.addEventListener('keydown', (e) => {
    if (!e.target.matches('.quest-header') || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    toggle(e.target.parentElement.dataset.quest);
  });
  body.addEventListener('focusin', (e) => { focused = e.target.closest('.quest-card')?.dataset.quest ?? null; });
  document.addEventListener('focusin', (e) => { if (!body.contains(e.target)) focused = null; });

  // The game redraws the journal with every update while it's open.
  const observer = new MutationObserver(update);
  update();
  openBtn.addEventListener('click', () => { shown = 'Active'; update(); });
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
    // The answer goes to the terminal, which this window covers.
    document.getElementById('guide-close-btn')?.click();
    document.dispatchEvent(new CustomEvent('buddy:send', { detail: `inspect ${name}` }));
    document.dispatchEvent(new Event('buddy:show-terminal'));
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
        if (!body.querySelector('.craft-name')) { none ??= body.firstElementChild; continue; }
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

// ===== Bank buttons: 10, 1, X, ALL, and withdrawing ALL takes what fits =====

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

  // The game draws 1, 10, ALL, and leaves out 10 and ALL when there are too few.
  // With 10 first and the others always there, every column lines up.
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
    const ten = buttons.find((b) => /^[-+]10$/.test(b.textContent));
    const all = buttons.find((b) => b.textContent === 'ALL') ?? make('ALL', () => send(`${verb} ${name} all`));
    group.replaceChildren(...(ten ? [ten] : []), one, make('X', () => askAmount(verb, name)), all);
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

  // From the right-click menu.
  document.addEventListener('buddy:withdraw', ({ detail: { name, ask } }) => (ask ? askAmount('withdraw', name) : withdrawAll(name)));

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
    #buddy-item-line { position: sticky; bottom: 6px; z-index: 1; } /* for when the whole panel scrolls */
    @media (max-width: 980px) { #buddy-item-line { min-height: 38px; } }`;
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
    if (action === 'inspect') {
      select(null);
      document.dispatchEvent(new CustomEvent('buddy:show-terminal')); // the answer is there
    } else if (selected) {
      select(selected.name, selected.index); // stays selected, to eat several
    }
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
    if (!row) return;
    e.stopPropagation();
    const name = rowName(row);
    if (touch) {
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

// ===== Quick actions bar: use items, stop, gather, move =====

(function quickActions() {
  'use strict';

  const app = document.getElementById('app');
  const roomMeta = document.getElementById('room-meta');
  if (!app || !roomMeta) return;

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
    #buddy-quick .pad button:disabled { border: 1px dashed var(--border); background: none; color: var(--border-bright); cursor: default; }
    @media (max-width: 980px) {
      /* Items get the full width, and scroll sideways when there are many. */
      #buddy-quick { grid-template-areas: 'items items' 'actions pad'; gap: 8px; padding: 6px 8px; }
      #buddy-quick .pad { width: 206px; }
      #buddy-quick .actions button { padding: 2px 6px; white-space: nowrap; }
      #buddy-quick .lv { display: none; } /* just the number, to fit on one line */
      #buddy-quick .pad button { min-height: 34px; padding: 2px 4px; font-size: 11px; line-height: 1.2; white-space: normal; }
      /* Narrower, to leave room for the teleport button beside it. */
      #buddy-quick .pad .north { width: 78px; padding: 2px 1px; font-size: 10px; }
      #buddy-quick .pad .teleport { padding: 2px 1px; font-size: 10px; white-space: nowrap; }
    }`;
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
  bar.addEventListener('mousedown', (e) => e.preventDefault()); // keep the cursor in the command box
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

  // Items that take you somewhere. Waypoints are named after their zone, so this
  // covers all of them: "waypoint: obsidian depths".
  const TELEPORTS = [/^scroll of recall$/i, /^(?:scroll of )?waypoint\b/i];
  const isTeleport = (name) => TELEPORTS.some((re) => re.test(name));
  let teleports = []; // [{ name, action, qty }]

  const teleportBtn = document.createElement('button');
  teleportBtn.type = 'button';
  teleportBtn.className = 'teleport';
  teleportBtn.textContent = 'teleport\u2026';
  teleportBtn.addEventListener('click', () => {
    const label = (name) => name.replace(/^waypoint:\s*/i, '').replace(/^\w|(?<=\s)(?!of\b)\w/g, (c) => c.toUpperCase());
    document.dispatchEvent(new CustomEvent('buddy:menu', { detail: {
      title: 'Teleport',
      above: teleportBtn,
      actions: teleports.map(({ name, action, qty }) => [`${label(name)} x${qty}`, () => send(`${action} ${name}`)]),
    } }));
  });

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
  function measureBar() {
    const { top, height } = bar.getBoundingClientRect();
    if (height) document.documentElement.style.setProperty('--buddy-bar-top', `${Math.round(innerHeight - top + 8)}px`);
  }
  new ResizeObserver(measureBar).observe(bar);
  window.addEventListener('resize', measureBar);

  let drawnItems = '';
  function renderItems() {
    const player = typeof currentState === 'undefined' ? null : currentState?.player;
    const found = new Map(); // name -> { name, action, qty }, over all stacks
    for (const { name, qty, tags } of player?.inventory ?? []) {
      const action = itemAction(name) ?? (tags?.some((t) => USE_TAGS.includes(t)) ? 'use' : null);
      if (action !== 'use' && action !== 'eat') continue;
      if (!found.has(name)) found.set(name, { name, action, qty: 0 });
      found.get(name).qty += qty;
    }
    // Food first, to have it at hand in a fight.
    const usable = [...found.values()].sort((a, b) => a.action.localeCompare(b.action) || a.name.localeCompare(b.name));
    teleports = usable.filter(({ name }) => isTeleport(name)); // "scroll..." sorts before "waypoint..."
    teleportBtn.disabled = !teleports.length;
    teleportBtn.title = teleports.length ? 'Teleport with a scroll' : 'No teleport scrolls in your bag';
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

  // key: the label without the brackets and player count, "1p"
  function readChips(room) {
    const chips = [...roomPanel?.querySelectorAll('button') ?? []].map((original) => {
      const label = original.textContent.replace(/[[\]]/g, '').trim();
      const [, key, players] = label.match(/^(.*?)(?: (\d+)p)?$/);
      const type = ['qa-grab', 'qa-combat', 'qa-npc'].find((c) => original.classList.contains(c)) ?? '';
      const node = room?.nodes?.find((n) => n.id === key);
      const monster = room?.monsters?.find((m) => key.endsWith(` ${m.id}`));
      return { key, players, type, level: (node ?? monster)?.level, icon: node && nodeIcon(node.name) };
    });
    // Events come and go: last, so they don't push the others around.
    return chips.sort((a, b) => (a.type === 'qa-grab') - (b.type === 'qa-grab'));
  }

  function chipButton({ key, type, level, icon }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip ${type}`;
    btn.dataset.key = key;
    const text = key.replace(/_/g, ' ').toLowerCase();
    btn.append(icon ? `${icon} ${text}` : text);
    if (level) {
      const lvl = document.createElement('span');
      lvl.className = 'level';
      const lv = document.createElement('span');
      lv.className = 'lv';
      lv.textContent = 'Lv ';
      lvl.append(' ', lv, level);
      btn.append(lvl);
    }
    const players = document.createElement('span');
    players.className = 'players';
    btn.append(players);
    // Press the game's button. It's redrawn all the time, so look it up now.
    const original = () => [...roomPanel.querySelectorAll('button')]
      .find((b) => b.textContent.replace(/[[\]]/g, '').trim().replace(/ \d+p$/, '') === key);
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
  function showPlayers(chips) {
    for (const { key, players } of chips) {
      const el = [...actions.children].find((b) => b.dataset.key === key)?.querySelector('.players');
      const text = players ? ` ${players}p` : '';
      if (el && el.textContent !== text) el.textContent = text;
    }
  }

  let drawn = '';
  function render() {
    renderItems();
    const room = typeof currentState === 'undefined' ? null : currentState?.room;
    const chips = readChips(room);
    const exits = (room?.exits ?? []).map(({ dir, name }) => ({ dir, name }));
    // [MARKET], [BANK] and [MY STALL], shown by the game in the plaza.
    const plaza = document.getElementById('plaza-actions');
    const shops = plaza && !plaza.classList.contains('hidden') ? [...plaza.querySelectorAll('button')] : [];
    // Only redraw on a change, so a button can't be replaced mid-click.
    const now = JSON.stringify([chips.map(({ key, icon, level }) => [key, icon, level]), exits, shops.map((b) => b.id)]);
    if (now === drawn) { showPlayers(chips); return; }
    drawn = now;

    actions.replaceChildren(
      makeButton('stop', 'stop', 'stop'),
      ...chips.map(chipButton),
      ...shops.map((original) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'shop';
        btn.textContent = original.textContent.replace(/[[\]]/g, '').trim().toLowerCase();
        btn.addEventListener('click', () => original.click());
        return btn;
      }),
      // Anything that doesn't fit on a d-pad.
      ...exits.filter((e) => !ARROWS[e.dir]).map((e) => makeButton('exit', `go ${e.dir}`, `${e.dir}: ${e.name}`)),
    );
    const here = document.createElement('span');
    here.className = 'here';
    here.textContent = '@';
    pad.replaceChildren(notesBtn, padButton('north', exits), teleportBtn, padButton('west', exits), here, padButton('east', exits),
      questsBtn, padButton('south', exits), mapBtn);
    showPlayers(chips);
  }

  // The game redraws the room panel with every update.
  new MutationObserver(render).observe(roomMeta, { childList: true });
  render();

  // Notifications sit above the bar, whatever its height.
  new ResizeObserver(() => {
    const gap = parseFloat(getComputedStyle(app).rowGap) || 0;
    app.style.setProperty('--buddy-bar', `${bar.offsetHeight ? bar.offsetHeight + gap : 0}px`);
  }).observe(bar);
})();
