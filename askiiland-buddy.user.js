// ==UserScript==
// @name         Askiiland Buddy
// @namespace    askiiland-buddy
// @version      2.13.0
// @description  XP/hour and time to next level, right-click menus, and tabs with toasts on small screens
// @match        https://*.trycloudflare.com/*
// @updateURL    https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/askiiland-buddy.user.js
// @downloadURL  https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/askiiland-buddy.user.js
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==

// Each feature is self-contained, so one breaking doesn't stop the others.
// The exceptions are the patch notes, skill icons and notifications, which are shared.

// ===== Buddy patch notes =====

// Newest first. The top version must match @version above.
const BUDDY_NOTES = [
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
    #buddy-toasts { position: fixed; left: 0; right: 0; bottom: 82px; z-index: 60; display: flex;
      flex-direction: column; align-items: center; gap: 6px; pointer-events: none; }
    @media (max-width: 980px) {
      #buddy-toasts { bottom: 68px; } /* above the tab bar */
      #app[data-tab="terminal"] #buddy-toasts { bottom: 122px; }
    }
    #buddy-toasts button { flex: none; display: flex; justify-content: space-between; gap: 10px;
      max-width: min(340px, 86vw); max-height: 30vh; overflow: hidden; padding: 8px 12px;
      border: 1px solid var(--border-bright); background: var(--panel); box-shadow: 0 2px 10px #000;
      color: var(--text); font: inherit; font-size: 12.5px; text-align: left; cursor: pointer;
      pointer-events: auto; animation: buddy-in .3s ease-out; }
    #buddy-toasts button.leaving { animation: buddy-out .3s ease-in forwards; pointer-events: none; }
    #buddy-toasts .log-line { margin: 0; min-width: 0; }
    #buddy-toasts .count { color: var(--muted); }
    /* Gold: does something when clicked. Stays lowest so new toasts don't move it. */
    #buddy-toasts button.gold { order: 1; display: block; padding: 12px 18px; border: 2px solid #ffc83d;
      box-shadow: 0 0 18px rgba(255, 200, 61, .45); color: #f4e7c3; text-align: center; }
    #buddy-toasts .gold strong { display: block; margin-top: 6px; color: #ffc83d; text-decoration: underline; }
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

  // A gold one that runs onClick. Returns a function that closes it.
  function showAction(text, linkText, onClick, ms) {
    const link = document.createElement('strong');
    link.textContent = linkText;
    const toast = add('gold', onClick, text, link);
    restartTimer(toast, ms);
    return () => dismiss(toast);
  }

  const clearPlain = () => box.querySelectorAll('.plain').forEach((el) => el.remove());

  return { show, showAction, clearPlain };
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
  const USE_TAGS = ['scroll', 'buff']; // buff: whetstones, lures
  const EQUIP_TAGS = ['weapon', 'armor', 'tool'];
  // Charms: tag unknown, so go by name.
  const CHARM_RE = /\b(charm|hearthstone|glyphfinder|tidecaller)\b/i;
  // Only used if the tags can't be read.
  const USE_RE = /\b(scroll|whetstone|lure)\b/i;
  const EQUIP_RE = /\b(\w*sword|\w*axe|rod|dagger|bow|armou?r|helm|helmet|shield|\w*mail|platebody|platelegs|boots|gloves)\b/i;

  function tagsOf(name) {
    const state = typeof currentState === 'undefined' ? null : currentState;
    return state?.player?.inventory?.find((it) => it.name === name)?.tags;
  }

  function primaryActions(name) {
    const tags = tagsOf(name);
    const is = (list, re) => (tags ? tags.some((t) => list.includes(t)) : re.test(name));
    if (is(USE_TAGS, USE_RE)) return [run('Use', `use ${name}`)];
    if (is(EQUIP_TAGS, EQUIP_RE) || CHARM_RE.test(name)) return [run('Equip', `equip ${name}`)];
    return [];
  }

  // ---- "Are you sure?" for things you can't undo ----

  const CONFIRM_ALL = ['drop', 'offer'];
  const STORE_KEY = 'askiiland-buddy'; // { skipConfirm: { drop: true } }

  function loadSettings() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) ?? {}; } catch { return {}; }
  }
  function skipConfirmFor(verb) {
    const settings = loadSettings();
    settings.skipConfirm = { ...settings.skipConfirm, [verb]: true };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch { /* storage blocked: keep asking */ }
  }

  function confirmAll(label, verb, name) {
    const cmd = `${verb} ${name} all`;
    if (!CONFIRM_ALL.includes(verb) || loadSettings().skipConfirm?.[verb]) { send(cmd); return; }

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
      const inTown = !plaza.classList.contains('hidden');
      return {
        title: name,
        actions: [
          ...primaryActions(name),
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
    .actx-row { position: relative; }
    .actx-row.has-sub > button::after { content: '\\25B8'; float: right; margin-left: 16px; }
    .actx-sub { display: none; min-width: 90px; padding: 4px 0; background: #0a110d; border: 1px solid #3c7a50; }
    .actx-row.open > .actx-sub { display: block; position: absolute; left: 100%; top: -5px; }
    .actx-row.open > .actx-sub.left { left: auto; right: 100%; }
    .actx.inline .actx-row.open > .actx-sub { position: static; border: 0; padding: 0 0 4px 16px; }
    .actx-row.open > button { background: #1c3a28; color: #6cf08b; }
    .actx button:hover, .actx button:focus { background: #1c3a28; color: #6cf08b; outline: none; }`;
  document.head.append(style);

  let menu = null;
  let hoverTimer = 0;
  const close = () => { clearTimeout(hoverTimer); menu?.remove(); menu = null; };

  const SUB_WIDTH = 110; // room a submenu needs beside the menu
  const HOVER_MS = 150;  // lets the mouse cut across a neighbouring row

  function clampToScreen() {
    const { left, top } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(0, Math.min(left, innerWidth - menu.offsetWidth))}px`;
    menu.style.top = `${Math.max(0, Math.min(top, innerHeight - menu.offsetHeight))}px`;
  }

  // Opens this row's submenu, if it has one, and closes any other.
  function openRow(row) {
    menu.querySelector('.actx-row.open')?.classList.remove('open');
    const sub = row?.querySelector('.actx-sub');
    if (!sub) return;
    row.classList.add('open');
    if (menu.classList.contains('inline')) { clampToScreen(); return; }
    sub.classList.toggle('left', menu.getBoundingClientRect().right + SUB_WIDTH > innerWidth);
    sub.style.top = '';
    const below = sub.getBoundingClientRect().bottom - innerHeight;
    if (below > 0) sub.style.top = `${-5 - below}px`;
  }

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
        const collapse = menu.classList.contains('inline') && row.classList.contains('open');
        openRow(collapse ? null : row);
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
    const rows = actions.map(makeRow);
    menu.append(head, ...rows);
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    document.body.append(menu);
    clampToScreen();

    // No room on either side (phones): submenus unfold inside the menu, on tap.
    const box = menu.getBoundingClientRect();
    if (box.right + SUB_WIDTH > innerWidth && box.left < SUB_WIDTH) {
      menu.classList.add('inline');
      return;
    }
    for (const row of rows) {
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

      #buddy-tabs { display: flex; flex: none; order: 1; gap: 6px; }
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
    if (!smallScreen.matches || app.dataset.tab === 'terminal' || app.classList.contains('hidden')) return;
    for (const { addedNodes } of records) {
      for (const line of addedNodes) {
        // Skip blank lines and the echo of your own commands.
        if (line.nodeType !== 1 || line.classList.contains('log-echo') || !line.textContent.trim()) continue;
        handleLine(line.textContent.trim(), line.className);
      }
    }
  }).observe(log, { childList: true });

  // ---- Switching ----

  function show(key) {
    if (app.dataset.tab === key) return;
    app.dataset.tab = key;
    if (key === 'terminal') buddyToasts?.clearPlain();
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
    buddyToasts?.clearPlain();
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

  const FADE_MS = 350;

  function flash() {
    const el = document.createElement('div');
    el.className = 'buddy-flash';
    el.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#fff;pointer-events:none;';
    document.body.append(el);
    el.animate({ opacity: [1, 0] }, { duration: FADE_MS, easing: 'ease-out', fill: 'forwards' });
    setTimeout(() => el.remove(), FADE_MS);
  }

  // "\u2726 A crystal geode splits wide! Type `grab` for bonus ore!"
  // ---- Gold notification: the event's message, click to grab ----

  const POPUP_MAX_MS = 60_000; // in case we never learn that the event ended
  const roomMeta = document.getElementById('room-meta');
  const roomName = () => document.getElementById('room-name')?.textContent;
  let popup = null; // { close, room, sawPill }

  function closePopup() {
    popup?.close();
    popup = null;
  }

  function showPopup(message) {
    closePopup();
    const close = buddyToasts?.showAction(message, 'Click here to grab', () => {
      popup = null;
      document.dispatchEvent(new CustomEvent('buddy:send', { detail: 'grab' }));
    }, POPUP_MAX_MS);
    if (close) popup = { close, room: roomName(), sawPill: false };
  }

  // The game lists an active event in the room panel, redrawn every second.
  // Close once that entry goes away, or when you leave the room.
  if (roomMeta) {
    new MutationObserver(() => {
      if (!popup) return;
      const active = roomMeta.querySelector('.spark-pill.clickable-row') !== null;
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
    flash();
    showPopup(message);
  }).observe(chat, { childList: true });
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
