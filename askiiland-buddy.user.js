// ==UserScript==
// @name         Askiiland Buddy
// @namespace    askiiland-buddy
// @version      2.15.0
// @description  XP/hour and time to next level, right-click menus, and tabs with toasts on small screens
// @match        https://*.trycloudflare.com/*
// @updateURL    https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/askiiland-buddy.user.js
// @downloadURL  https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/askiiland-buddy.user.js
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==

// Each feature is self-contained, so one breaking doesn't stop the others.
// The exceptions are the stack caps, patch notes, skill icons, item and settings
// helpers, and notifications, which are shared.

// ===== Stack caps: EDIT HERE when the game changes them =====

// The game doesn't send these, they come from its patch notes (v0.2.2).
// First match wins. Match by name, or by the game's item tag, for example:
//   { tag: 'armor', cap: 5 },    cap: null means never full
const STACK_CAPS = [
  { name: /^blank glyph$/i, cap: 50 },
  { name: /\bglyph\b/i, cap: 100 }, // infused glyphs
];
const DEFAULT_STACK_CAP = 10; // everything else, gear included

function stackCap(name) {
  const tags = itemTags(name) ?? [];
  const rule = STACK_CAPS.find((c) => (c.name ? c.name.test(name) : tags.includes(c.tag)));
  return rule ? rule.cap : DEFAULT_STACK_CAP;
}

// ===== Buddy patch notes =====

// Newest first. The top version must match @version above.
const BUDDY_NOTES = [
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
];
const skillIcon = (name) => SKILL_ICONS.find(([re]) => re.test(name))?.[1];

// ===== Item tag lookup =====

// The game's own tags for an item in your bag, or undefined if they can't be read.
function itemTags(name) {
  const state = typeof currentState === 'undefined' ? null : currentState;
  return state?.player?.inventory?.find((it) => it.name === name)?.tags;
}

// Items with one of these tags can be used. buff: whetstones, lures
const USE_TAGS = ['scroll', 'buff'];

// [tag, color, name to go by if the tags can't be read, glow]. First match wins.
const ITEM_COLORS = [
  ['scroll', '#d0a2f7', /\bscroll\b/i],          // purple
  ['buff', '#5fe3f0', /\b(whetstone|lure)\b/i],  // cyan
  ['glyph', '#fff', /\bglyph\b/i, '0 0 1px silver'], // white with a silver glow
];
function paintItem(el, name) {
  const tags = itemTags(name);
  const match = ITEM_COLORS.find(([tag, , re]) => (tags ? tags.includes(tag) : re.test(name)));
  if (!match) return;
  el.style.color = match[1];
  el.style.textShadow = match[3] ?? '';
}

// Name and stack size of an inventory row. The size is remembered on the row, as
// collapsing replaces the number shown.
function readInvRow(row) {
  const name = row.querySelector('span')?.textContent.replace(/^·\s*/, '').trim() ?? '';
  row.dataset.qty ??= row.querySelector('.inv-qty')?.textContent.match(/\d+/)?.[0] ?? 0;
  return { row, name, qty: Number(row.dataset.qty) };
}

// ===== Saved settings =====

const buddySettings = {
  KEY: 'askiiland-buddy', // { skipConfirm: { drop: true }, collapsed: true }
  load() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) ?? {}; } catch { return {}; }
  },
  save(changes) {
    try { localStorage.setItem(this.KEY, JSON.stringify({ ...this.load(), ...changes })); } catch { /* storage blocked */ }
  },
};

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

  // Which items get Use / Equip, by the game's own item tags.
  const EQUIP_TAGS = ['weapon', 'armor', 'tool'];
  // Charms: tag unknown, so go by name.
  const CHARM_RE = /\b(charm|hearthstone|glyphfinder|tidecaller)\b/i;
  // Only used if the tags can't be read.
  const USE_RE = /\b(scroll|whetstone|lure)\b/i;
  const EQUIP_RE = /\b(\w*sword|\w*axe|rod|dagger|bow|armou?r|helm|helmet|shield|\w*mail|platebody|platelegs|boots|gloves)\b/i;

  function primaryActions(name) {
    const tags = itemTags(name);
    const is = (list, re) => (tags ? tags.some((t) => list.includes(t)) : re.test(name));
    if (is(USE_TAGS, USE_RE)) return [run('Use', `use ${name}`)];
    if (is(EQUIP_TAGS, EQUIP_RE) || CHARM_RE.test(name)) return [run('Equip', `equip ${name}`)];
    return [];
  }

  // ---- "Are you sure?" for things you can't undo ----

  const CONFIRM_ALL = ['drop', 'offer'];

  function skipConfirmFor(verb) {
    buddySettings.save({ skipConfirm: { ...buddySettings.load().skipConfirm, [verb]: true } });
  }

  function confirmAll(label, verb, name) {
    const cmd = `${verb} ${name} all`;
    if (!CONFIRM_ALL.includes(verb) || buddySettings.load().skipConfirm?.[verb]) { send(cmd); return; }

    const dialog = document.createElement('dialog');
    dialog.className = 'buddy-confirm';
    dialog.innerHTML = `
      <p></p>
      <label><input type="checkbox"> <span></span></label>
      <div><button type="button" class="no" autofocus>Cancel</button><button type="button" class="yes"></button></div>`;
    dialog.querySelector('p').textContent = `Are you sure you want to ${verb} all your ${name}?`;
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

  // Drop > 1, 5, 10, X..., All
  const amountMenu = (label, verb, name) => [label, [
    ...[1, 5, 10].map((n) => run(String(n), `${verb} ${name} ${n}`)),
    pretype('X...', `${verb} ${name} `),
    ['All', () => confirmAll(label, verb, name)],
  ]];

  // "iron ore" -> "iron bar". Ores whose bar has another name go in BAR_FOR.
  const BAR_FOR = { copper: 'bronze', tin: 'bronze' };
  function barFrom(name) {
    const metal = name.match(/^(.+) ore$/i)?.[1].toLowerCase();
    return metal && `${BAR_FOR[metal] ?? metal} bar`;
  }

  // Smith > Sword (3 bars ea.) > 1, 5, 10, X..., All
  // [label, item in the command, bars each], the same for every metal.
  const SMITHABLE = [
    ['Sword', 'sword', 3],
    ['Axe', 'axe', 2],
    ['Pickaxe', 'pickaxe', 2],
    ['Armor', 'armor', 4],
    ['3x Whetstone', 'whetstone', 1], // one bar always makes three
  ];
  function smithMenu(name) {
    const metal = name.match(/^(.+) bar$/i)?.[1].toLowerCase();
    return metal && ['Smith', SMITHABLE.map(([label, item, bars]) => amountMenu(
      `${label} (${bars} bar${bars === 1 ? '' : 's'} ea.)`, 'smith', `${metal} ${item}`))];
  }

  // Glyph wells take item offerings, but not glyphs themselves.
  const WELLS = ['sunlit well', 'astral well'];
  const roomName = () => document.getElementById('room-name')?.textContent.trim().toLowerCase() ?? '';

  const itemActions = (name) => [
    ['Inspect', () => { send(`inspect ${name}`); showTerminal(); }],
    fill(name),
  ];

  // A zone row from the "map" command: " @ Old Quarry     Lv 1-5     ( 2p)  E→PLAZA ..."
  const MAP_ROW_RE = /^\s*(?:@\s*)?(\S.*?)\s{2,}.*\(\s*\d+p\)/;

  // The text line under the cursor, as one log entry may hold the whole map.
  function lineAt(el, x, y) {
    const text = el.textContent;
    if (!text.includes('\n')) return text;
    const pos = document.caretPositionFromPoint?.(x, y);
    const range = pos ? null : document.caretRangeFromPoint?.(x, y);
    const node = pos?.offsetNode ?? range?.startContainer;
    const offset = pos?.offset ?? range?.startOffset;
    if (node?.nodeType !== 3 || !el.contains(node)) return '';
    const start = offset ? node.data.lastIndexOf('\n', offset - 1) + 1 : 0;
    return node.data.slice(start).split('\n')[0];
  }

  // ---- What can be right-clicked: selector -> { title, actions } ----

  const TARGETS = {
    '#inv-list .inv-row': (row) => {
      const name = row.querySelector('span').textContent.replace(/^·\s*/, '').trim();
      const [inspect, typeCommand] = itemActions(name);
      const atWell = WELLS.includes(roomName()) && !/glyph/i.test(name);
      const bar = barFrom(name);
      const smith = smithMenu(name);
      const inTown = !plaza.classList.contains('hidden');
      return {
        title: name,
        actions: [
          ...primaryActions(name),
          ...(bar ? [amountMenu('Smelt', 'smith', bar)] : []), // the amount is in bars
          ...(smith ? [smith] : []),
          inspect,
          ...(atWell ? [amountMenu('Offer', 'offer', name)] : []),
          ...(inTown ? [amountMenu('Deposit', 'deposit', name)] : []),
          amountMenu('Drop', 'drop', name),
          typeCommand,
        ],
      };
    },
    '#equip-list .equip-row': (row) => {
      const item = row.querySelector('.equip-item:not(.muted)');
      const name = item?.textContent.trim();
      return name && { title: name, actions: itemActions(name) };
    },
    '#players-list .player-row': (row) => {
      const label = row.querySelector('span');
      if (label.classList.contains('p-self')) return null;
      const name = label.textContent.replace(/^\S+\s+/, '').trim(); // drop the "o" / "$" marker
      return { title: name, actions: [run('Trade', `trade ${name}`), fill(name)] };
    },
    '#room-meta .npc-meta': (btn) => ({
      title: btn.textContent,
      actions: [['Talk', () => {
        const id = btn.textContent.match(/\(talk (.+)\)$/)?.[1];
        if (id) { send(`talk ${id}`); showTerminal(); }
      }]],
    }),
    '#ascii-view .map-dir': (el) => ({
      title: el.dataset.dir,
      actions: [run(`Go ${el.dataset.dir}`, `go ${el.dataset.dir}`)],
    }),
    '#terminal-log > .log-line': (el, e) => {
      const zone = lineAt(el, e.clientX, e.clientY).match(MAP_ROW_RE)?.[1];
      if (!zone) return null;
      if (zone.toLowerCase() === roomName()) return { title: `${zone} (you are here)`, actions: [] };
      return { title: zone, actions: [run('Travel here', `move ${zone.toLowerCase()}`)] };
    },
    // "Nodes: iron[Lv1], coal[Lv5:2]" or "Foes: ..."
    '#room-meta > div': (div) => {
      const [, kind, list] = div.textContent.match(/^(Nodes|Foes): (.*)$/) ?? [];
      const ids = [...(list ?? '').matchAll(/([^,[\]]+)\[Lv/g)].map((m) => m[1].trim());
      return ids.length ? { title: kind, actions: ids.map(fill) } : null;
    },
  };

  // ---- Menu ----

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
    .actx.left .actx-row.open > .actx-sub { left: auto; right: 100%; }
    .actx.inline { max-height: 100vh; overflow-y: auto; }
    .actx.inline .actx-row.open > .actx-sub { position: static; width: auto; border: 0; padding: 0 0 4px 16px; }
    .actx-row.open > button { background: #1c3a28; color: #6cf08b; }
    .actx button:hover, .actx button:focus { background: #1c3a28; color: #6cf08b; outline: none; }`;
  document.head.append(style);

  let menu = null;
  let hoverTimer = 0;
  const close = () => {
    clearTimeout(hoverTimer);
    unmark();
    menu?.remove();
    menu = null;
  };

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
    btn.textContent = label;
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
    } else {
      btn.addEventListener('click', () => { close(); action(); });
    }
    return row;
  }

  function open({ title, actions }, x, y) {
    menu = document.createElement('div');
    menu.className = 'actx';
    const head = document.createElement('div');
    head.className = 'actx-title';
    head.textContent = title;
    menu.append(head, ...actions.map(makeRow));
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    document.body.append(menu);
    clampToScreen();

    // Submenus go right, or left near the edge. With no room on either side
    // (phones) they unfold inside the menu, on tap.
    const { left, right } = menu.getBoundingClientRect();
    const room = SUB_WIDTH * depthOf(actions);
    if (right + room > innerWidth) {
      menu.classList.add(left >= room ? 'left' : 'inline');
      if (left < room) return;
    }
    for (const row of menu.querySelectorAll('.actx-row')) {
      row.addEventListener('mouseenter', () => {
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => openRow(row), HOVER_MS);
      });
    }
  }

  document.addEventListener('contextmenu', (e) => {
    if (menu?.contains(e.target)) { e.preventDefault(); return; }
    close();
    if (e.shiftKey) return; // Shift + right-click: normal browser menu
    for (const [selector, describe] of Object.entries(TARGETS)) {
      const el = e.target.closest?.(selector);
      const info = el && describe(el, e);
      if (!info) continue;
      e.preventDefault();
      open(info, e.clientX, e.clientY);
      mark(el, selector, describe, info.title);
      return;
    }
  });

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
        const text = line.textContent.trim();
        if (line.nodeType === 1 && /^>?\s*stop$/i.test(text)) endTrip(); // you cancelled it
        // Skip blank lines and the echo of your own commands.
        if (line.nodeType !== 1 || line.classList.contains('log-echo') || !text) continue;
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
  // Room for the scrollbar, which otherwise covers the item counts.
  style.textContent = '#inv-list, #equip-list { padding-right: 14px; }';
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

// ===== Renew the whetstone buff before it runs out =====

(function whetstoneReminder() {
  'use strict';

  const skillsList = document.getElementById('skills-list');
  if (!skillsList || !buddyToasts) return;

  const WARN_SEC = 30;
  // Bronze only works up to +1, iron up to +2 and so on, so the bonus says
  // which one keeps it going: "Whetstone +5 min" -> obsidian
  const METALS = ['bronze', 'iron', 'mithril', 'adamant', 'obsidian', 'runite'];

  let close = null;  // closes the notification
  let warned = false; // once per countdown

  function whetstoneFor(label) {
    const metal = METALS[Number(label.match(/\+(\d+)/)?.[1]) - 1];
    return metal ? `${metal} whetstone` : null;
  }

  function warn(label, remSec, inventory) {
    const name = whetstoneFor(label);
    if (!name) return;
    screenFlash('#5fe3f0');
    const text = `${label.replace(/\s*min$/i, '')} is running out!`; // "Whetstone +5 min"
    if (!inventory.some((item) => item.name === name)) {
      buddyToasts.show(`${text} No ${name} left.`, 'log-line');
      return;
    }
    close = buddyToasts.showAction('cyan', text, `Click here to use 1 ${name}`, () => {
      close = null;
      document.dispatchEvent(new CustomEvent('buddy:send', { detail: `use ${name}` }));
    }, remSec * 1000, WARN_SEC * 1000, (WARN_SEC - remSec) * 1000);
  }

  function update() {
    const player = typeof currentState === 'undefined' ? null : currentState?.player;
    if (!player) return;
    const buff = (player.buffs ?? []).find((b) => b.id === 'whetstone');
    const remSec = buff?.remSec ?? 0;

    if (remSec > 0 && remSec <= WARN_SEC) {
      if (!warned) warn(buff.label, remSec, player.inventory ?? []);
      warned = true;
    } else { // renewed, or ran out
      close?.();
      close = null;
      warned = false;
    }
  }

  // The game redraws the skills with every update.
  new MutationObserver(update).observe(skillsList, { childList: true });
  update();
})();

// ===== Purple swirl when a scroll teleports you =====

(function teleportSwirl() {
  'use strict';

  const log = document.getElementById('terminal-log');
  if (!log) return;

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

  function swirl(place) {
    document.getElementById('buddy-swirl')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'buddy-swirl';
    const vortex = document.createElement('div');
    vortex.className = 'vortex';
    const back = document.createElement('canvas');
    const front = document.createElement('canvas');
    const glow = document.createElement('div');
    glow.className = 'glow';
    drawSpiral(back, 5, 1.1, ['#6d28d9', '#4c1d95']);
    drawSpiral(front, 4, 1.6, ['#a855f7', '#d0a2f7', '#9333ea', '#e9d5ff']);
    const name = document.createElement('div');
    name.className = 'place';
    name.textContent = place;
    vortex.append(back, front, glow);
    overlay.append(vortex, name);
    document.body.append(overlay);

    const timing = { duration: SWIRL_MS, fill: 'both' };
    const peak = SWIRL_OPACITY;
    vortex.animate({ opacity: [0, peak, peak, 0], offset: [0, 0.2, 0.45, 1] }, timing);
    name.animate({ opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.65, 1] }, { ...timing, duration: NAME_MS });
    // No spinning or zooming for people who turned motion off on their device.
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const spin = (el, degrees, from, to) => el.animate(
        { transform: [`scale(${from}) rotate(0deg)`, `scale(${to}) rotate(${degrees}deg)`] },
        { ...timing, easing: 'ease-out' },
      );
      spin(back, -50, 0.95, 1.1);
      spin(front, -100, 0.85, 1.15);
      name.animate({ transform: ['scale(.92)', 'scale(1)'] }, { ...timing, duration: 300, easing: 'ease-out' });
    }
    setTimeout(() => overlay.remove(), NAME_MS);
  }

  new MutationObserver((records) => {
    for (const line of records.flatMap((r) => [...r.addedNodes])) {
      const text = line.textContent.trim();
      const place = TELEPORT_RES.map((re) => text.match(re)?.[1]).find(Boolean);
      if (place) swirl(place);
    }
  }).observe(log, { childList: true });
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

// ===== Buddy version in the welcome message =====

(function welcomeMessage() {
  'use strict';

  const log = document.getElementById('terminal-log');
  if (!log) return;

  // "Welcome back to Askiiland Online, name. Type 'help' for commands ..."
  const WELCOME_RE = /^(Welcome (?:back )?to Askiiland Online, .+?)\.\s*(Type .*)$/s;

  function rewrite(line) {
    if (line.nodeType !== 1 || line.dataset.buddy) return;
    const m = line.textContent.match(WELCOME_RE);
    if (!m) return;
    line.dataset.buddy = 'welcome'; // only once per line
    const name = document.createElement('strong');
    name.textContent = `askiiland-buddy v${BUDDY_NOTES[0].version}`;
    line.replaceChildren(`${m[1]}, you're using `, name, `. ${m[2]}`);
    log.scrollTop = log.scrollHeight; // the longer line may wrap
  }

  // Auto-login can print it before this script has loaded.
  [...log.children].forEach(rewrite);
  new MutationObserver((records) => {
    for (const { addedNodes } of records) addedNodes.forEach(rewrite);
  }).observe(log, { childList: true });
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

  const tabs = [['Askiiland', gameBody], ['askiiland-buddy', buddyBody]].map(([label, body]) => {
    const btn = make('button', 'tag-pill', `[${label}]`);
    btn.type = 'button';
    btn.addEventListener('click', () => select(body));
    return { btn, body };
  });

  function select(body) {
    for (const tab of tabs) {
      tab.btn.classList.toggle('active', tab.body === body);
      tab.body.classList.toggle('hidden', tab.body !== body);
    }
  }

  gameBody.before(make('div', 'modal-controls', make('div', 'tag-row', ...tabs.map((tab) => tab.btn))));
  gameBody.after(buddyBody);
  select(gameBody);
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

// ===== Item colors in the inventory =====

(function itemColors() {
  'use strict';

  const list = document.getElementById('inv-list');
  if (!list) return;

  function colorItems() {
    for (const label of list.querySelectorAll('.inv-row > span:first-child')) {
      const name = label.textContent.replace(/^·\s*/, '').trim();
      paintItem(label, name);
    }
  }

  // The game redraws the list every second.
  new MutationObserver(colorItems).observe(list, { childList: true });
  colorItems();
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
    #buddy-collapse { --pill: #4fae69; align-self: flex-start; margin-bottom: 9px; padding: 0 5px;
      border: 1px solid var(--pill); border-radius: 5px; background: none; color: var(--pill);
      font: inherit; font-size: 11.5px; line-height: 1.4; cursor: pointer; }
    #buddy-collapse[aria-pressed="true"] { background: var(--pill); color: var(--bg); }`;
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

  const button = document.createElement('button');
  button.id = 'buddy-collapse';
  button.type = 'button';
  button.textContent = 'collapse';
  button.title = 'Combine stacks of the same item';
  button.setAttribute('aria-pressed', collapsed);
  button.addEventListener('click', () => {
    collapsed = !collapsed;
    button.setAttribute('aria-pressed', collapsed);
    buddySettings.save({ collapsed });
    render();
  });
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
    #buddy-quick .level { color: var(--muted); font-size: 11px; }
    #buddy-quick .pad { grid-area: pad; display: grid; grid-template-columns: 1fr 14px 1fr; gap: 4px; align-items: center;
      width: 330px; text-align: center; }
    #buddy-quick .pad > * { min-width: 0; padding: 2px 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #buddy-quick .north, #buddy-quick .south { grid-column: 1 / -1; justify-self: center; width: calc(50% - 9px); }
    #buddy-quick .here { padding: 0; color: var(--green); }
    #buddy-quick .pad button:disabled { border: 1px dashed var(--border); background: none; color: var(--border-bright); cursor: default; }
    @media (max-width: 980px) {
      /* Items get the full width, and scroll sideways when there are many. */
      #buddy-quick { grid-template-areas: 'items items' 'actions pad'; gap: 8px; padding: 6px 8px; }
      #buddy-quick .pad { width: 206px; }
      #buddy-quick .actions button { padding: 2px 6px; white-space: nowrap; }
      #buddy-quick .lv { display: none; } /* just the number, to fit on one line */
      #buddy-quick .pad button { min-height: 34px; padding: 2px 4px; font-size: 11px; line-height: 1.2; white-space: normal; }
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

  let drawnItems = '';
  function renderItems() {
    const player = typeof currentState === 'undefined' ? null : currentState?.player;
    const counts = new Map(); // name -> how many, over all stacks
    for (const { name, qty, tags } of player?.inventory ?? []) {
      if (tags?.some((t) => USE_TAGS.includes(t))) counts.set(name, (counts.get(name) ?? 0) + qty);
    }
    const usable = [...counts].sort(([a], [b]) => a.localeCompare(b));
    const now = JSON.stringify(usable);
    if (now === drawnItems) return;
    drawnItems = now;
    items.replaceChildren(...usable.map(([name, qty]) => {
      const count = document.createElement('span');
      count.className = 'level';
      count.textContent = ` x${qty}`;
      const btn = makeButton('item', `use ${name}`, name, count);
      btn.title = `Use ${name}`;
      paintItem(btn, name);
      return btn;
    }));
  }

  let drawn = '';
  function render() {
    renderItems();
    // The same nodes and exits as the "[Room] ... Exits: ... Nodes: ..." messages,
    // but sent with every update, so also there after a reload.
    const room = typeof currentState === 'undefined' ? null : currentState?.room;
    const nodes = (room?.nodes ?? []).map(({ id, name, level }) => ({ id, name, level, icon: nodeIcon(name) }));
    const exits = (room?.exits ?? []).map(({ dir, name }) => ({ dir, name }));
    // [MARKET], [BANK] and [MY STALL], shown by the game in the plaza.
    const plaza = document.getElementById('plaza-actions');
    const shops = plaza && !plaza.classList.contains('hidden') ? [...plaza.querySelectorAll('button')] : [];
    // Only redraw on a change, so a button can't be replaced mid-click.
    const now = JSON.stringify([nodes, exits, shops.map((b) => b.id)]);
    if (now === drawn) return;
    drawn = now;

    actions.replaceChildren(
      makeButton('stop', 'stop', 'stop'),
      ...nodes.map(({ id, name, level, icon }) => {
        const lvl = document.createElement('span');
        lvl.className = 'level';
        const lv = document.createElement('span');
        lv.className = 'lv';
        lv.textContent = 'Lv ';
        lvl.append(' ', lv, level);
        const btn = makeButton('node', `gather ${id}`, `${icon ? `${icon} ` : ''}${id.replace(/_/g, ' ')}`, lvl);
        btn.title = `Gather ${name ?? id}`;
        return btn;
      }),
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
    pad.replaceChildren(padButton('north', exits), padButton('west', exits), here, padButton('east', exits),
      padButton('south', exits));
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
