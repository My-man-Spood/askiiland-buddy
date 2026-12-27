// ==UserScript==
// @name         Themes of Askiiland
// @namespace    themes-of-askiiland
// @version      0.6.0
// @description  Themes for Askiiland's UI. Works on its own or alongside askiiland-buddy
// @match        https://*.trycloudflare.com/*
// @updateURL    https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/themes-of-askiiland.user.js
// @downloadURL  https://raw.githubusercontent.com/My-man-Spood/askiiland-buddy/master/themes-of-askiiland.user.js
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==

// Pick a theme in the game's options window (the cog), in the Themes of Askiiland tab.
//
// To add a theme, add an entry to THEMES:
//   id     used in the saved setting, so don't rename it later
//   name   what the picker shows
//   css    rules, nested under a selector that outranks the game's and Buddy's own
//          styles. Never set `display` or `position` on something the game hides or
//          places: this would outrank that too.
//   fonts  optional @font-face rules, which can't be nested
//   start  optional function for what CSS can't do. Returns a function that undoes it.

(function themesOfAskiiland() {
  'use strict';

  // Newest first. The top version must match @version above.
  const NOTES = [
    {
      version: '0.6.0',
      date: '2026-12-26',
      title: 'First Public Release',
      changes: [
        'Catacomb: a theme of cold grey stone, riveted iron frames, carved gold titles and stone buttons.',
        'Your health is a red orb that drains as you get hurt.',
        'A big sun or moon shows whether it is day or night, with the time left under it.',
        'At night the stone gets darker and colder, with a little moonlight from above. The game\'s Day / Night Theme Tint option turns this off.',
        'Pick a theme in the game\'s options window, in the Themes of Askiiland tab. None brings back the normal look.',
        'Works on its own or together with askiiland-buddy.',
      ],
    },
  ];

  const KEY = 'themes-of-askiiland';
  const root = document.documentElement;
  const svg = (markup) => `url("data:image/svg+xml,${encodeURIComponent(markup)}")`;

  // ===== Catacomb: cold grey stone, iron frames, blood and gold =====

  // Tileable rock: noise, lit from the top left.
  const rock = (size, seed, light, frequency) => svg(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
      <filter id="r" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="5" seed="${seed}" stitchTiles="stitch"/>
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .6 .6 0 0 0"/>
        <feDiffuseLighting surfaceScale="4" lighting-color="${light}">
          <feDistantLight azimuth="225" elevation="52"/>
        </feDiffuseLighting>
      </filter>
      <rect width="100%" height="100%" filter="url(#r)"/>
    </svg>`);

  // Bevelled iron bars with a riveted plate on each corner, cut into 9 by border-image.
  const ironFrame = (() => {
    const ring = (inset, light, dark) => {
      const a = inset + 0.5;
      const b = 48 - a;
      return `<path d="M${a} ${b}V${a}H${b}" stroke="${light}"/><path d="M${b} ${a}V${b}H${a}" stroke="${dark}"/>`;
    };
    const plate = (x, y) => `
      <rect x="${x}" y="${y}" width="15" height="15" fill="#050506"/>
      <rect x="${x + 1}" y="${y + 1}" width="13" height="13" fill="#444445"/>
      <path d="M${x + 1.5} ${y + 14}V${y + 1.5}H${x + 14}" stroke="#96979a"/>
      <path d="M${x + 13.5} ${y + 1}V${y + 13.5}H${x + 1}" stroke="#1a1a1a"/>
      <circle cx="${x + 8}" cy="${y + 8}" r="4" fill="#0e0e0f"/>
      <circle cx="${x + 7.5}" cy="${y + 7.5}" r="3.4" fill="#707173"/>
      <circle cx="${x + 6.6}" cy="${y + 6.6}" r="1.4" fill="#d5d6d8"/>`;
    return svg(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" shape-rendering="geometricPrecision">
      ${ring(0, '#050506', '#050506')}${ring(1, '#8b8c8d', '#232324')}${ring(2, '#626364', '#313233')}
      ${ring(3, '#4f5051', '#404041')}${ring(4, '#414142', '#4e4f51')}${ring(5, '#242526', '#6e6f71')}
      ${ring(6, '#050506', '#050506')}${ring(7, '#414244', '#414244')}${ring(8, '#88898b', '#4e4f51')}
      ${ring(9, '#222324', '#222324')}${ring(10, '#050506', '#050506')}
      ${plate(0, 0)}${plate(33, 0)}${plate(0, 33)}${plate(33, 33)}
    </svg>`);
  })();

  // The day/night emblems: a cast gold sun and a worn silver moon.
  const sun = (() => {
    const rays = Array.from({ length: 16 }, (_, i) => (i % 2
      ? `<path d="M-2.6 -17L0 -25L2.6 -17Z" fill="#c98a2b" transform="rotate(${i * 22.5})"/>`
      : `<path d="M-4.2 -16.5L0 -31L0 -16.5Z" fill="#ffe08a" transform="rotate(${i * 22.5})"/>
         <path d="M4.2 -16.5L0 -31L0 -16.5Z" fill="#a8661c" transform="rotate(${i * 22.5})"/>`)).join('');
    return svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -32 64 64">
      <radialGradient id="g" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff3bf"/>
        <stop offset=".45" stop-color="#eeb447"/><stop offset="1" stop-color="#8f4d12"/></radialGradient>
      <g stroke="#2a1505" stroke-width=".8" stroke-linejoin="round">${rays}<circle r="15.5" fill="url(#g)" stroke-width="1.2"/></g>
      <circle r="11.8" fill="none" stroke="#7a4310" stroke-opacity=".55"/>
      <circle r="11" fill="none" stroke="#ffeeb0" stroke-opacity=".45" stroke-width=".7"/></svg>`);
  })();
  const moon = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -32 64 64">
      <linearGradient id="g" x1=".1" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fafcff"/>
        <stop offset=".5" stop-color="#b9c3d6"/><stop offset="1" stop-color="#5d6780"/></linearGradient>
      <clipPath id="c"><path d="M9 -24A25 25 0 1 0 23 11A20 20 0 1 1 9 -24Z"/></clipPath>
      <path d="M9 -24A25 25 0 1 0 23 11A20 20 0 1 1 9 -24Z" fill="url(#g)" stroke="#0c0f18" stroke-width="1.4" stroke-linejoin="round"/>
      <g clip-path="url(#c)" fill="#6f7a93" fill-opacity=".5" stroke="#f4f7ff" stroke-opacity=".5" stroke-width=".6">
        <circle cx="-17" cy="-5" r="3.2"/><circle cx="-13" cy="8" r="4.2"/><circle cx="-9" cy="-15" r="2.2"/>
        <circle cx="-1" cy="18.5" r="2.8"/><circle cx="-19.5" cy="4" r="1.5"/><circle cx="8" cy="20.5" r="1.6"/></g></svg>`);

  // Cinzel (c) 2020 The Cinzel Project Authors, github.com/NDISCOVER/Cinzel, under the SIL Open
  // Font License 1.1 (openfontlicense.org). Cut down to Latin, and with the game's ASCII
  // decorations ([ ] and box lines) made invisible, so "[QUESTS]" shows as "QUESTS".
  const CARVED_FONT = 'data:font/woff2;base64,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';

  const catacomb = {
    id: 'catacomb',
    name: 'Catacomb',
    fonts: `@font-face { font-family: AskiiCarved; src: url("${CARVED_FONT}") format("woff2"); font-weight: 100 900; }`,
    css: `
      --bg: #09090a; --panel: #131314; --border: #3e3f40; --border-bright: #88898b;
      --text: #d2d1cd; --muted: #a3a4a6; --green: #c9ad6d; --amber: #e59a3c; --cyan: #8f96f0; --red: #e0493a;
      --carved: AskiiCarved, "Palatino Linotype", Palatino, Georgia, serif;
      --rock: ${rock(320, 7, '#616263', 0.022)};
      --rock-dark: ${rock(256, 3, '#232425', 0.03)};
      --iron: ${ironFrame};
      color-scheme: dark;
      scrollbar-color: #626364 #0a0a0b;

      /* Set on body, as the game sets its own night colours there. !important: so does its "no tint" option. */
      body { --bg: #09090a; --panel: #131314; --panel-2: #1b1c1d; --border: #3e3f40; --border-bright: #88898b;
        --sky: none; --shade: linear-gradient(rgba(9, 9, 10, .1), rgba(9, 9, 10, .4)); --well: rgba(10, 10, 11, .5);
        --button: linear-gradient(rgba(118, 120, 124, .45), rgba(52, 53, 56, .45)), var(--rock) #4c4d4f;
        background: radial-gradient(ellipse at 50% 0, transparent 30%, rgba(0, 0, 0, .75)), var(--rock-dark) #09090a !important;
        color: var(--text); }

      /* Day and night, unless the game's tint option is off. The light from the sky runs across all panels. */
      body.world-day:not(.opt-no-tint) {
        --sky: radial-gradient(ellipse at 50% -15%, rgba(255, 206, 145, .08), transparent 65%); }
      body.world-night:not(.opt-no-tint) { --border: #383b42; --border-bright: #7b808b;
        --rock: ${rock(320, 7, '#4f535d', 0.022)};
        --rock-dark: ${rock(256, 3, '#1b1d23', 0.03)};
        --sky: radial-gradient(ellipse at 72% -12%, rgba(165, 190, 245, .17), rgba(120, 145, 205, .04) 45%, transparent 72%);
        --shade: linear-gradient(rgba(6, 8, 13, .18), rgba(5, 7, 12, .55)); --well: rgba(7, 8, 11, .52); }

      /* Slabs in iron frames */
      .panel, .modal-box, .login-box { border: 13px solid #414142; border-image: var(--iron) 16 / 14px stretch; border-radius: 0;
        background: var(--sky) fixed, var(--shade), var(--rock) #404041;
        box-shadow: inset 0 0 40px rgba(0, 0, 0, .75), 0 6px 24px #000; }
      .modal-backdrop, .overlay { background-color: rgba(3, 3, 3, .82); }

      .panel-header { border: 0; border-bottom: 1px solid #050506; box-shadow: 0 1px 0 #626364;
        background: linear-gradient(rgba(98, 99, 102, .22), rgba(0, 0, 0, .35)); }
      .box-title, .sub-title, .login-hint, .stall-section-title, .buffs-sec-title, .garden-title, .well-title,
      .quest-header, .guide-tooltip-title, .atlas-hc-title { font-family: var(--carved); color: #c9ad6d; letter-spacing: .06em;
        text-shadow: 0 1px 0 #000, 0 0 8px rgba(0, 0, 0, .9); }
      .box-title, .box-title span { color: #d6bd80; font-weight: 700; }
      .rule-fill { height: 2px; border: 0; background: linear-gradient(90deg, #6d6e70, transparent); opacity: 1; }
      .rule-fill, .rule-fill::before { color: transparent; }

      /* Stone buttons, pushed in while pressed or active */
      .tab-btn, .ascii-btn, .mini-btn, .tag-pill, .login-submit-btn, .inv-act-btn, .garden-btn, .garden-tab, .garden-pill-btn,
      .well-btn, .well-pill, .qa-chip, .we-btn, .player-act, #buddy-tabs button, .buddy-confirm button {
        border: 1px solid #050506; border-radius: 0; color: #f0ece0; font-family: var(--carved);
        background: var(--button);
        box-shadow: inset 1px 1px 0 #96979a, inset -1px -1px 0 #202122, 0 1px 2px #000;
        text-shadow: 0 1px 1px #000; }
      .tab-btn, .ascii-btn, .tag-pill, .login-submit-btn { padding: 4px 9px; }
      .tab-btn:hover, .ascii-btn:hover, .mini-btn:hover, .tag-pill:hover, .login-submit-btn:hover, .inv-act-btn:hover,
      .garden-btn:hover, .garden-tab:hover, .garden-pill-btn:hover, .well-btn:hover, .well-pill:hover, .qa-chip:hover,
      .we-btn:hover, .player-act:hover, #buddy-tabs button:hover, .buddy-confirm button:hover { color: #fff0c4; filter: brightness(1.2); }
      .tab-btn.active, .tag-pill.active, .garden-tab.active, .garden-pill-btn.active, .well-pill.active,
      #buddy-tabs button.active, .tab-btn:active, .ascii-btn:active, .mini-btn:active, .login-submit-btn:active, .inv-act-btn:active {
        color: #ffd97a; background: linear-gradient(rgba(60, 14, 8, .75), rgba(17, 17, 18, .75)), var(--rock) #2a1712;
        box-shadow: inset 1px 1px 3px #000, inset -1px -1px 0 #626364; }
      button:disabled { color: #5f6061; filter: grayscale(.6); }
      button:focus-visible, input:focus-visible, select:focus-visible { outline: 1px solid #d6bd80; outline-offset: 1px; }

      /* Life, in an orb */
      .vitals-bar { --life: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;
        min-height: 84px; padding: 6px 4px; border: 0; background: none; }
      #player-hp { flex: none; box-sizing: border-box; width: 78px; height: 78px; border-radius: 50%;
        border: 4px solid #626364; border-color: #96979a #444445 #232324 #6e6f71; }
      #player-hp { display: grid; place-items: center; padding: 0 8px; color: #fff; font: 700 12px/1.15 var(--carved); text-align: center;
        text-shadow: 0 0 3px #000, 0 1px 2px #000, 0 0 6px #000;
        background: radial-gradient(circle at 34% 26%, rgba(255, 225, 210, .75), transparent 24%),
          radial-gradient(circle, transparent 45%, rgba(0, 0, 0, .65) 72%),
          linear-gradient(to top, #b3130c var(--life), #160504 calc(var(--life) + 2%));
        box-shadow: 0 0 0 2px #050506, inset 0 0 10px #000, 0 3px 8px #000; }
      #player-hp.hp-low { box-shadow: 0 0 0 2px #050506, inset 0 0 10px #000, 0 0 16px #e0261a; }
      .vitals-sep { visibility: hidden; width: 0; margin: 0; }
      /* Day or night: a big sun or moon, with the game's label under it. Other pills get their own line. */
      .vitals-bar { flex: none; flex-wrap: wrap; justify-content: flex-start; gap: 0 8px; }
      .vitals-bar::after { content: ""; order: 1; flex: 0 0 100%; }
      .cold-pill { order: 2; margin: 6px 0 0; }
      #player-gold { flex: 1 1 0; min-width: 0; text-align: center; }
      #time-pill { --emblem: ${sun}; order: 1; flex: none; min-width: 58px; box-sizing: border-box; margin: 56px 4px 0 0; padding: 1px 5px; position: relative; white-space: nowrap;
        text-align: center; border: 1px solid #050506; background: rgba(10, 10, 11, .6); box-shadow: 0 1px 0 #5a5b5c;
        font: 700 11px/1.4 var(--carved); color: #f0d58a; }
      body.world-night #time-pill { --emblem: ${moon}; color: #cdd8f0; }
      #time-pill::before { content: ""; position: absolute; left: 50%; bottom: calc(100% + 3px); width: 56px; height: 56px;
        margin-left: -28px; background: var(--emblem) center / contain no-repeat;
        filter: drop-shadow(0 0 7px rgba(255, 180, 70, .45)) drop-shadow(0 2px 2px #000); }
      body.world-night #time-pill::before { filter: drop-shadow(0 0 8px rgba(160, 190, 255, .5)) drop-shadow(0 2px 2px #000); }
      #player-gold { color: #e8c65a; font: 700 14px var(--carved); text-shadow: 0 1px 2px #000; }

      /* Sunken wells for lists and logs */
      .terminal-log, .chat-log, .skills-list, .inv-list, .players-list, .activity-box, .ascii-view, .cmd-bar, .modal-body,
      .modal-search-row, .login-row { border: 1px solid #050506; border-radius: 0; background-color: var(--well); background-image: none;
        box-shadow: inset 1px 1px 5px rgba(0, 0, 0, .8), 0 1px 0 #5a5b5c; }
      .terminal-log, .chat-log { color: #c8c8c6; }
      input, select, textarea { color: #e6e2d6; caret-color: #e0493a; accent-color: #a5271a; }
      input::placeholder { color: #6b6c6f; }
      select, select option { background-color: #131314; }
      .prompt-glyph { color: #c8402f; }

      .skill-row > .skill-top > span:first-child, .equip-slot { font-family: var(--carved); letter-spacing: .03em; }
      .skill-lvl { color: #e8c65a; }
      .skill-bar, .activity-bar { color: #c9574a; }
      .skill-row, .inv-row, .equip-row, .player-row, .bank-row, .craft-row, .online-row { border-color: rgba(98, 99, 100, .28); }
      .skill-row:hover, .inv-row:hover, .player-row:hover, .bank-row:hover, .craft-row:hover, .clickable-row:hover, .buddy-marked {
        background: linear-gradient(90deg, rgba(140, 30, 18, .4), rgba(140, 30, 18, .08)); }
      .equip-item:not(.muted) { color: #8f96f0; } /* magic blue */
      .buff-pill, .status-pill, .spark-pill { border-color: #4e4f51; border-radius: 0; background-color: rgba(4, 4, 5, .6); }

      .quest-card, .trade-col, .bank-pane, .garden-auto-box, .garden-plot-soil, .guide-tooltip, .patch-section {
        border-color: #4e4f51; border-radius: 0; background-color: rgba(7, 7, 8, .85); }
      .ascii-table th { color: #c9ad6d; border-color: #4e4f51; }
      .ascii-table td { border-color: rgba(98, 99, 100, .28); }

      /* World map: faded, so it sits with the stone */
      .wmap-bg-canvas { filter: saturate(.5) brightness(.85); }
      body.world-night:not(.opt-no-tint) .wmap-bg-canvas { filter: saturate(.5) hue-rotate(16deg) brightness(.72); }
      .wmap-route-line { stroke: #c8402f; }

      /* Buddy's menu and dialogs, whose colours are fixed */
      .actx, .actx-sub, .buddy-confirm { border: 1px solid #88898b; background: rgba(7, 7, 8, .97); color: var(--text);
        box-shadow: 0 0 0 2px #050506, 0 0 0 3px #626364, 0 6px 18px #000; }
      .actx-title { color: #d6bd80; font-family: var(--carved); border-color: #4e4f51; }
      .actx button:not(:disabled):hover, .actx button:focus, .actx-row.open > button { background: #4a130c; color: #ffd97a; }
      .actx button:disabled { color: #5f6061; }
      .buddy-confirm label { color: var(--muted); }
      .buddy-confirm .yes { color: #ff8a70; }
      .buddy-amount input { border-color: #4e4f51; background: #070708; color: #e6e2d6; }

      .buddy-pill { --pill: #9a9ca1; border-radius: 0; background-color: rgba(4, 4, 5, .6); font-family: var(--carved); }
      .buddy-pill[aria-pressed="true"] { background-color: #9a9ca1; }
      #buddy-options .choices label:has(:checked) { border-color: #c9ad6d; background: rgba(74, 19, 12, .7); }
      #buddy-item-line { border-color: #5a5b5d; background-color: #1b1b1d; }
      #buddy-quick { border: 13px solid #414142; border-image: var(--iron) 16 / 14px stretch; outline: 0;
        background: var(--sky) fixed, var(--shade), var(--rock) #404041;
        box-shadow: inset 0 0 40px rgba(0, 0, 0, .75); }
      #buddy-quick button { background: var(--button);
        font-family: var(--carved); text-shadow: 0 1px 1px #000; }
      #buddy-quick button:disabled { border-color: #4e4f51; background: rgba(4, 4, 5, .5); color: #868789; filter: none; }
      #buddy-quick button:not(:disabled) { color: #f0ece0; }
      #buddy-quick button.stop { color: #ffb0a3; }
      #buddy-quick button.shop, #buddy-quick button.qa-grab { color: #ffd27f; }
      #buddy-quick button.teleport { color: #e6cfff; }
      #buddy-quick button.qa-npc { color: #a9e8f2; }
      #buddy-quick button.qa-combat { color: #ffb0a3; }
      #buddy-quick button .level, #buddy-quick button .count { color: #cfcfcf; }
      #buddy-quick button .players { color: #c6cbff; }
      #buddy-quick button:not(:disabled) { border: 1px solid #050506;
        box-shadow: inset 1px 1px 0 #96979a, inset -1px -1px 0 #202122, 0 1px 2px #000; }
      #buddy-quick button:not(:disabled):hover { color: #fff0c4; filter: brightness(1.2); }

      @media (max-width: 980px) {
        .panel, .modal-box, .login-box, #buddy-quick { border-width: 8px; border-image-width: 9px; }
      }`,

    // What CSS can't do: fill the orb from the number the game prints, and drop the small sun or moon.
    start() {
      const bar = document.querySelector('.vitals-bar');
      const life = document.getElementById('player-hp');
      if (!bar || !life) return () => {};
      const set = (name, value) => { if (bar.style.getPropertyValue(name) !== value) bar.style.setProperty(name, value); };
      const update = () => {
        const [, hp, max] = life.textContent.replaceAll(',', '').match(/(\d+)\s*\/\s*(\d+)/) ?? [];
        if (Number(max)) set('--life', `${Math.min(100, Math.round((hp / max) * 100))}%`);
      };
      const observer = new MutationObserver(update);
      observer.observe(life, { childList: true, characterData: true, subtree: true });
      update();
      // "\u2600 DAY 12m": the emblem replaces the small icon. The game writes it again with every update.
      const time = document.getElementById('time-pill');
      const trim = () => {
        const text = time.textContent.replace(/^[^A-Za-z]+/, '');
        if (text !== time.textContent) time.textContent = text;
      };
      const timeObserver = new MutationObserver(trim);
      if (time) {
        timeObserver.observe(time, { childList: true });
        trim();
      }
      return () => {
        observer.disconnect();
        timeObserver.disconnect();
        bar.style.removeProperty('--life');
      };
    },
  };

  const THEMES = [catacomb];

  // ===== Applying a theme =====

  function savedTheme() {
    try { return localStorage.getItem(KEY) ?? 'none'; } catch { return 'none'; }
  }

  const style = document.createElement('style');
  style.id = 'themes-of-askiiland';
  let current = null;
  let stop = null;

  function apply(id) {
    stop?.();
    stop = null;
    current = THEMES.find((theme) => theme.id === id) ?? null;
    root.toggleAttribute('data-askii-theme', Boolean(current));
    // :not(#_) matches everything, and lends the selector the weight of an id.
    style.textContent = current ? `${current.fonts ?? ''}\n:root[data-askii-theme]:not(#_) {${current.css}}` : '';
    if (document.readyState !== 'loading') start();
  }

  function start() {
    if (!stop) stop = current?.start?.() ?? null;
  }

  // ===== The picker and the patch notes, in tabs of the game's own windows =====

  function makePicker() {
    // Same markup as the game's own options, so it gets the same look.
    const row = document.createElement('label');
    row.className = 'opt-row';
    const text = document.createElement('div');
    const name = document.createElement('b');
    name.textContent = 'Theme';
    const about = document.createElement('div');
    about.className = 'muted';
    about.textContent = 'How the whole game looks.';
    text.append(name, about);
    const select = document.createElement('select');
    select.id = 'askiiland-theme';
    select.append(new Option('None', 'none'), ...THEMES.map((theme) => new Option(theme.name, theme.id)));
    select.value = current?.id ?? 'none';
    select.addEventListener('change', () => {
      try { localStorage.setItem(KEY, select.value); } catch { /* storage blocked */ }
      apply(select.value);
    });
    row.append(text, select);
    const body = document.createElement('div');
    body.id = 'themes-options';
    body.className = 'modal-body options-grid hidden';
    body.append(row);
    return body;
  }

  function makeNotes() {
    // Same markup as the game's own notes.
    const make = (className, ...content) => {
      const el = document.createElement(className === 'p-self' || className === 'muted' ? 'span' : 'div');
      el.className = className;
      el.append(...content);
      return el;
    };
    const body = make('modal-body hidden', ...NOTES.map((note) =>
      make('quest-card',
        make('quest-header', make('p-self', `[v${note.version}] ${note.title}`), make('muted', note.date)),
        make('quest-clues-list', ...note.changes.map((change) => make('quest-clue', `\u00b7 ${change}`))))));
    body.id = 'themes-patch-body';
    return body;
  }

  function makeTab(label) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-pill';
    btn.textContent = `[${label}]`;
    return btn;
  }

  function addTab(gameBody, body) {
    const box = gameBody.parentElement;
    const tab = makeTab('Themes of Askiiland');
    gameBody.after(body);

    // Our own row of tabs, for when Buddy isn't there to share its row.
    const ownRow = document.createElement('div');
    ownRow.className = 'tag-row';
    const gameTab = makeTab('Askiiland');
    ownRow.append(gameTab);
    const ownControls = document.createElement('div');
    ownControls.className = 'modal-controls';
    ownControls.append(ownRow);

    function close() {
      body.classList.add('hidden');
      tab.classList.remove('active');
    }
    tab.addEventListener('click', () => {
      for (const other of box.querySelectorAll(':scope > .modal-body')) other.classList.toggle('hidden', other !== body);
      for (const other of tab.parentElement.children) other.classList.toggle('active', other === tab);
    });
    gameTab.addEventListener('click', () => {
      close();
      gameBody.classList.remove('hidden');
      gameTab.classList.add('active');
    });

    // Buddy may load before or after this, and its tabs only know about each other.
    let row = null;
    function place() {
      const buddyRow = [...box.querySelectorAll(':scope > .modal-controls > .tag-row')].find((el) => el !== ownRow);
      const wanted = buddyRow ?? ownRow;
      if (row === wanted) return;
      row = wanted;
      row.append(tab);
      if (buddyRow) {
        ownControls.remove();
        close();
        buddyRow.addEventListener('click', (e) => {
          const clicked = e.target.closest('button');
          if (clicked && clicked !== tab) close();
        });
      } else {
        gameBody.before(ownControls);
        gameTab.classList.add('active');
      }
    }
    place();
    new MutationObserver(place).observe(box, { childList: true });
  }

  root.append(style);
  apply(savedTheme());
  function addTabs() {
    const options = document.getElementById('options-body');
    const patchNotes = document.getElementById('patch-body');
    if (options) addTab(options, makePicker());
    else console.warn('[Themes of Askiiland] No options window found, so there is no theme picker.');
    if (patchNotes) addTab(patchNotes, makeNotes());
  }
  function ready() { start(); addTabs(); console.log('[Themes of Askiiland] running'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
