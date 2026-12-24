// ==UserScript==
// @name         Askiiland Buddy
// @namespace    askiiland-buddy
// @version      2.12.1
// @description  XP/hour and time to next level, right-click menus, and tabs with toasts on small screens
// @match        https://*.trycloudflare.com/*
// @updateURL    https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/askiiland-buddy.user.js
// @downloadURL  https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/askiiland-buddy.user.js
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==

// Each feature is self-contained, so one breaking doesn't stop the other.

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

  // ---- Actions: [label, function] ----

  // Goes through the game's own command box, keeping anything half-typed.
  function send(cmd) {
    const draft = input.value;
    input.value = cmd;
    form.requestSubmit();
    input.value = draft;
  }
  const run = (label, cmd) => [label, () => send(cmd)];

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
  const USE_TAGS = ['scroll'];
  const EQUIP_TAGS = ['weapon', 'armor', 'tool'];
  // Charms: tag unknown, so go by name.
  const CHARM_RE = /\b(charm|hearthstone|glyphfinder|tidecaller)\b/i;
  // Only used if the tags can't be read.
  const USE_RE = /\bscroll\b/i;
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

  // "Drop 1", "Drop X...", "Drop all"
  const amountActions = (label, verb, name) => [
    run(`${label} 1`, `${verb} ${name} 1`),
    pretype(`${label} X...`, `${verb} ${name} `),
    [`${label} all`, () => confirmAll(label, verb, name)],
  ];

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
          ...(atWell ? amountActions('Offer', 'offer', name) : []),
          ...(inTown ? amountActions('Deposit', 'deposit', name) : []),
          ...amountActions('Drop', 'drop', name),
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
    .actx button:hover, .actx button:focus { background: #1c3a28; color: #6cf08b; outline: none; }`;
  document.head.append(style);

  let menu = null;
  const close = () => { menu?.remove(); menu = null; };

  function open({ title, actions }, x, y) {
    menu = document.createElement('div');
    menu.className = 'actx';
    const head = document.createElement('div');
    head.className = 'actx-title';
    head.textContent = title;
    menu.append(head);
    for (const [label, action] of actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.addEventListener('click', () => { close(); action(); });
      menu.append(btn);
    }
    document.body.append(menu);
    // Keep it on screen.
    menu.style.left = `${Math.max(0, Math.min(x, innerWidth - menu.offsetWidth))}px`;
    menu.style.top = `${Math.max(0, Math.min(y, innerHeight - menu.offsetHeight))}px`;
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
    }
    /* Above the game's windows (50), just under the panel header. Only the toasts take taps. */
    #buddy-toasts { position: fixed; top: 54px; left: 16px; width: max-content; max-width: min(290px, 72vw); z-index: 60;
      display: flex; flex-direction: column; align-items: flex-start; gap: 6px; pointer-events: none; }
    #buddy-toasts button { display: flex; justify-content: space-between; gap: 10px; max-width: 100%;
      max-height: 30vh; overflow: hidden; padding: 8px 12px; border: 1px solid var(--border-bright);
      background: var(--panel); box-shadow: 0 2px 10px #000; color: var(--text); font: inherit;
      font-size: 12.5px; text-align: left; cursor: pointer; pointer-events: auto;
      animation: buddy-in .25s ease-out; }
    #buddy-toasts button.leaving { animation: buddy-out .25s ease-in forwards; pointer-events: none; }
    @keyframes buddy-in { from { opacity: 0; transform: translateX(-12px); } }
    @keyframes buddy-out { to { opacity: 0; transform: translateX(-12px); } }
    #buddy-toasts .log-line { margin: 0; min-width: 0; }
    #buddy-toasts .count { color: var(--muted); }`;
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

  const MAX_TOASTS = 5;
  const smallScreen = matchMedia('(max-width: 980px)');
  const toasts = document.createElement('div');
  toasts.id = 'buddy-toasts';
  app.append(toasts);
  let newest = null; // { el, text, count, countEl, timer }

  const FADE_MS = 250; // matches the CSS above

  function dismiss(toast) {
    clearTimeout(toast.timer);
    if (newest === toast) newest = null; // a repeat now starts a fresh toast
    toast.el.classList.add('leaving');
    setTimeout(() => toast.el.remove(), FADE_MS);
  }

  function restartTimer(toast) {
    clearTimeout(toast.timer);
    // Longer messages stay longer: 5 to 15 seconds.
    const ms = Math.min(15_000, Math.max(5000, toast.text.length * 70));
    toast.timer = setTimeout(() => dismiss(toast), ms);
  }

  function addToast(text, className) {
    // The same message again bumps a counter instead of stacking.
    if (newest?.el.isConnected && newest.text === text) {
      newest.countEl.textContent = `x${++newest.count}`;
      restartTimer(newest);
      return;
    }
    const el = document.createElement('button');
    el.type = 'button';
    const message = document.createElement('span');
    message.className = className; // keeps the terminal's colours
    message.textContent = text;
    const countEl = document.createElement('span');
    countEl.className = 'count';
    el.append(message, countEl);
    const toast = { el, text, count: 1, countEl, timer: 0 };
    el.addEventListener('click', () => dismiss(toast));
    toasts.append(el);
    const active = toasts.querySelectorAll('button:not(.leaving)');
    // Over the limit: drop the oldest at once, so a burst can't pile up.
    if (active.length > MAX_TOASTS) active[0].remove();
    newest = toast;
    restartTimer(toast);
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
    if (key === 'terminal') toasts.replaceChildren();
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
    toasts.replaceChildren();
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

// ===== White flash on room spark events =====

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
  // .chat-event is only used for the game's own messages, never for players.
  const isSpark = (entry) => /\bgrab\b/i.test(entry.querySelector?.('.chat-event')?.textContent ?? '');

  new MutationObserver((records) => {
    const added = records.flatMap((r) => [...r.addedNodes]);
    // Several at once is old chat being loaded, not something happening now.
    if (added.length === 1 && isSpark(added[0])) flash();
  }).observe(chat, { childList: true });
})();
