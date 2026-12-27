// ==UserScript==
// @name         Themes of Askiiland
// @namespace    themes-of-askiiland
// @version      0.8.1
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
      version: '0.8.1',
      date: '2026-12-27',
      title: 'Chevrons',
      changes: ['Norse: buttons are black glass in a silver line with pointed sides, like the ends of the health bar, instead of between two lines that fade out, so you can tell them apart side by side. What\'s chosen glows, and grab events are the same in gold.',
        'Catacomb and Punky: grab events look like the other buttons too, as gilded stone and a yellow-lined plate.'],
    },
    {
      version: '0.8.0',
      date: '2026-12-27',
      title: 'Ready for Buddy 3',
      changes: ['All themes fit askiiland-buddy\'s new phone layout: its round buffs sit between the orb and the sun in Catacomb, and beside the sun or moon in Norse and Punky.',
        'Punky: buttons and text are a warm off-white, so the cyan of buff items stands out. Titles and accents are still cyan.'],
    },
    {
      version: '0.7.3',
      date: '2026-12-27',
      title: 'Small Touches',
      changes: ['The teleport button is a deeper purple in all themes.', 'Catacomb: the skill XP bars are white instead of red.'],
    },
    {
      version: '0.7.2',
      date: '2026-12-27',
      title: 'Right-Click Menu',
      changes: ['All themes now cover the game\'s new right-click menu (v0.5.4).'],
    },
    {
      version: '0.7.1',
      date: '2026-12-27',
      title: 'New Windows',
      changes: ['All themes now cover the game\'s new crafting window, bank and notepad (v0.5.3).',
        'Punky: the teleport button still looks like a button when you have no scrolls, just dimmed.'],
    },
    {
      version: '0.7.0',
      date: '2026-12-26',
      title: 'Norse and Punky',
      changes: [
        'Norse: a second theme, with fine pale lines and knotwork over dark glass, and snowy mountains behind the game.',
        'In Norse, your health is a bar that empties from both ends towards the middle, and at night an aurora hangs over the mountains.',
        'Punky: a third theme, with red outlines, cut corners, cyan readouts and a city behind the game. At night its neon comes on.',
        'What the other players are doing no longer looks like a button in Catacomb.',
      ],
    },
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

  // Random numbers that are the same every time, for scenery.
  const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // For a theme's start: what CSS can't do. Passes on how much health is left, from the number the game
  // prints, as --life (62%) and --share (.62), and drops the small sun or moon from the time.
  function followVitals() {
    const bar = document.querySelector('.vitals-bar');
    const life = document.getElementById('player-hp');
    if (!bar || !life) return () => {};
    const set = (name, value) => { if (bar.style.getPropertyValue(name) !== value) bar.style.setProperty(name, value); };
    const update = () => {
      const [, hp, max] = life.textContent.replaceAll(',', '').match(/(\d+)\s*\/\s*(\d+)/) ?? [];
      if (!Number(max)) return;
      const share = Math.min(1, hp / max);
      set('--life', `${Math.round(share * 100)}%`);
      set('--share', share.toFixed(2));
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
      bar.style.removeProperty('--share');
    };
  }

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
  const CARVED_FONT = 'data:font/woff2;base64,d09GMgABAAAAADUoABAAAAAAegQAADTGAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGoE4G8AeHCoGYD9TVEFUHACEEBEICoGZFPsmATYCJAOGSAuDKAAEIAWGOAcgDAcbWmhFB+Kmrd7AiKJscqav/r8lJ4dt9pLBwUxSNgVh0lqGo6BubUPQiprsc5eszrTyk+9hFhr3Kp7K+xU+k39g/ji8I2PX/blZRQ6LueGZHKHJKVp53mfs/23n5P4SoEJCRaxIVqFrhSJVh6gAeNyslwOas2Y3IclujAQiBEkgCgQICRY0YpAQAgRIEQ0UsQJVKKWKtqVUVE9p76jeUdHz1k+0dv73FRBpuXD0S3+wp0YJn5/ezZoH7cl75TSCrKn8ThIgpVOnNOeS+c38UhHZdUplRfRuak5vdn6dmpsQfraziS7yUwA/QC0nBXqgCm7zF0mAHkkAtgXw7/OuZZWur7ZCn9Cn2J0ChjLQ0GaA08nfDKmo81FS11GgQAPga3v3+3P5m7k200fUwwGyK2ysxvFzliwAHNID/nn/5md3Dz/TX1qLLI2oeQ1IHarw721apf91tyx5+BtWHh/2kuX1kS+IRotwxxkAff8vqfvrq1cjySS3FzQeAmk8W2tYEFjeFgywxwdMGpZ32T4iDBKiDEPAyi8IJ7y7LLoNDzMMkuyC8JLoIGTY5JI++lMzF1tkDGN3+/ya6JY24Ns2LDKIBAkSJIQgIu6V/nXDmDMQ+sdbgVCiXFGsnQkoYBUAIghyAxSMwDGChhEMcsX+uDhQMBeCEaEYISPgSNE8DoxIIOAkWq4DIwwYYcIICwE7OHGBQu4BI4oxooKAvWrxVPW8FYxox4hOQF4fsBIJNfTwIx1uYFx/SVcrMBAB42zwdVd0tAIFiGciQlUUvqxQ/ITc5qZzOJeFsspTT9wHd7Caq7cG7vmyKJMQW+p5Mdufk5GM5Viu50WjnELUMpeFslP7QBLxU2lLuxfpEN/lvaiXLVO+jUM7gN/vS86b/aDpT/1mQSMKdq5cqBdJi/SFafHhYmLb+aXF1WXpUL4QmMaNQ2BCKd5VEaJIaOgpmDglcqlkUKNTvllm8ZqjW60Bg6YaNqLBKLjJGG62Fre48bdXK6L+7hio21oKH/UbQX/nxoCXo4go84+uz/ph1nYO1d+xsQChzyeHDdAGGAPMAd8B1gB7wG+AM8Ad4A3wBwIGBANBA8EDwgHFQPhA5IA+MAWWwBrYgswgK7AH2YEzcAW5QV6QHxQEhUFVUB14A9QAmrUkiKKmvFWx2yYQ+XzJaZcHK84gwCN+W8Wx4xJLuL1IUtAzDBqBVHgeEj1B3gVf9KelK38D/A3GjeFb22lu0U2pU9CHK8DnvgANr6LAO+g0HhcDmzrw9es1Q0g1UASxLqWDV1ALV0EAbKAIgVE04PNc+tFAs2WVEaHUThY44SLIBepeKFTsJBMxWmBfg/1gfzgADoSD4GDKIYCaYSYFollggJJLdW8S1FJEWpVAO650wGyFJjqiPECSI4PXnPAtBZKfxt9B2IYiBQR5WBvB4gr/OODXdoRMJqsYK4gQJoPUpG+SEUEcgSJoZHKCARF8gARkoIwdQkAznng0CSNITKqWSDKkQCqkQTpkgG7sInxTO9eSog1X+w4+DegYfAMfYmYaI3BEd5VFyCxCBQhABB8gARkoVywKhYZCHKV4YRLwJSZVO5OSIQVSIQ3SIQN0Y7fw04qjDbgZy7QEHVSDJSsGgiBvU3T9NYAI1j92g2c5OtGADfrQaMEooAmQ58INktKS2cDLrNWwEN1nD2YmXYjcKurDm6D0ADCC4bNxEh4Jg5dVGdfoZWoGr5M/qVww4FO0wGP0I0ijllTcRexVoKzltrvVzY867Wcb0IOy52oFAKQz+Y4Z52PFl9w3mMBYRpvyIbq11cj3dFZ/BLCm0THBQtj6vzq/pX26cddV+u1w1TSLmcxilWR5gQPUd/g3YesQaHrJPH+bKyHr5jZtsGyq9vKoe83X/n18vfUvLHg3dnL91UlR/G3WSlUzM72sefrBObiGTkd4kKx0qxfWTTFjRrVYqnmLSaMYpMjIaDRB4AsGkJlYMMMK5vK06RGx/O2pVa79oyDJpvuPLre0XblbMf3azaPqmE9LbdqweX0DF4r/TFzdKvRg7mnV2YOdnw8qN+4w3phIFoogkDxtWGiWwyXN4vaRAsBuzKxW1qow/CFiRGpGRF32hIg8acxGoHHckHvyQAtNkyTL6Sd9Pt+7A5HaYG7z5cd/ZBnKRsx6w7F7OGIQNMMbspeJzTKsPTDrF1aDMjwjqwd1bFWIpJV6Ad2zkdG1qcRwjo82i/+Dw3CS5q6fIxgFZz68iFUP47WRHi7N2494i2Kzcchh8sV2ts8ekkURx/o6cQMuRO7gLF0/DmCVlE0fB22dnHz9lMfhm5wnwdS4eTs3G4fbs047mUxjJjD4ITfMDBuENZwu6dtqLlQwiKHkmuptB+CB1zU4deLbPrPATE/ZmS0+owBJ30qj+eLw3FrghG+7Sc5oEqTzZWc75+VM4UVrvumqT9StKspQg4Q0U1IKI6HIsstGFOTM3qGBLkCO0rrukp23+TAcbEvd5vmyJWbpbWt0JQGm2MDNu6Wr8sw0t8QIT5253YeVOeFr24sSzq12Sh1JjGOWC+QT8PiyQFmvsWCMaRqmwCjLB1Ma8eHXFJEt9udX74HpAm9/7DFX9rdW6C+egIpp2lvchtY4pQgssNqcTYMx3Nask1gMlU3n/LaFZ9iNe3e6jNOu8MNKL7HLohd0lhZcWI2tKZ8cCXyBI+jtBTfZMwuf99CCyd3JZv2TI7kskKjPxcZ6oxMrt3HCGMMQxO8NDQDYucFoWDaK/0GbCPvgzsbGEjNDDukCdn5UTnrc76irwur0wwjOu/UHo0Fbs6t7NSrrdvMmqK5iaQdsxqoRiSCCdeuKTlOeC6zcFDtSDTjrVDQB+m2CttZctgTLKZsABQm3TTdDZnUXTXxxbv8fr9l4xy+84RB8ObDN9bqDreCmvdWwvuDWxCea681Y0SXOz2pxttBS8fGFq9XpWDMsOWjTQnPdB8ctms6yRW+ukcmD9Eululm4dASMusnbzXE99W/sXGCTgdFk/6WZR8XJ2ZrjxEckBe8cXbquvpCqQIE11Yazs8GJ94UUaIVHIHf8snimMo6cPscCN8MTsp5d6/cHVr4Dj3qMhQ3413QdnqaFIhbt5bxL2lH/+yoVsjfJ6ub58LI6qeTICCIY8cKYPWLrVn4hBQVQsgSTu3fomm1CwRb6IQcz1BBcA5le2zKU2If3In92Trc58/FLMIigMAgncLK5nIaM6DFq1DyrrNFnqz0WOuKIYe94x4gbblgKgbiBdFGJorABsRNvMZoANN+WDFUMujsSlVNw9kAMZBg0VvETy/+UQSiqDzUOEOw+qkYI1AnSOBKNBNOd0DxJMoJQvk4evGkavnQBOwuTIVGqFPE/ksBaEcUA4B1xJdAOviY3KBzYNjWFRHl3KHbr+IgrvI1CBIG2nSoOS6R4ORTC0smlITkVTXCmiwhuYTQc+eIxwgoEKKAJdwSkVHlOEzeihuV0nH6wppH8KXG+SQWIIhchnISYiIKQzJXYzKIMtIOvttygEGBbz+Th592h2I3iI+5L3RgCrERG8asBdn5S2N4i++PhA/Kw14DjnnpdSF1KcIv3gUb//6TvI5gg2raoby6NgH6/uoAC1H85DWwBhUBQIKNwsNx6VX0XgkLUA3TGICBMYr0q+0lEhAjsTqvXW9FBFCAKE8mkII10FekmUte27m2LJoUtqCTb/u5F/KcfGw4H8NVj51Mf1d29fffm3Ut33z1acNR7txsQImB/F6pP+IfWc5ZaZbkDTnnPaptt0e8dw7YbtdaQNY476pgx70NgcDQMfvxxcAUKEiyEUCiFCJGUokTTiBMvQZLbBtw2YZ2LtPQMTCzsHLI5uRUoVMSjWJUaXrWmqteiVZt2ndb7wAaHLbPPQfsd8qGPXTBusZ1O2OEjl5z2roUWOeuGM1Y4Z4Eldukzz3wr+UARkBGRUFCxMfliEeDhC0AnIhVGTE7iJBm1GCqxEoWrkyZZigyp0ukYZbGyyZTPJVcesynKlShVqcwRFZo1aNRkmmodttkKgUxqDZQ7gHoW1P/BekvApreA3glkFwCWzRayMHNELF0RfFDTeIB4cb0kAkpzFG+0FJr3TKrLYR+oRsukEGSspUsRsqiW8pRxP5YZQmE7uzXQMQYE7eLFsYghAqQUe+lu0OHGPgJoMsNFQwICQLkIlD89fMXMFB46bZgD2Qc+nAVpTPvoxduIivBagoxQgJnkRHuH6mqBjBZAhP1zzDMO6RUYGgVxdNCbFXyCdEH65eoMjDqki4Q0bXXOp2MKitnT/s3/Q/zFmo6JBVpunSFAeH6KRYSIdAydQfWtU8TOXGdadSeZB4yMEWLAzRz2bVQvAiSxSWed8PBPHtIVzYT77zj4qeqhlSjQiFARxp/Yb+/GcXFq/1H0ywNCjpBCtm1OTEtaWkTJFdYdZBN3uYjUtfstbFyWC6QE/T2jl0cOLREfU9D6eWh5E6db83z7vr4/6npBzpju95EN71XG/tHyDOFnkRPjaHx7OaxItnaGiBiQKqizx7PK0WvpXegxUyyooq5SkSqwgJTxdLk/1FW4yMFNkveBABR1kBQeiZw8g/h8rVeCpZmrZEZxoqrkuF02C39krWtAr6OLCDmOB5Xssili2QpwLtUjOeCeDC/sUMcXQYqjUBTU+6PXnoGMsieBlGRJihLJoOjcFZD2Exllt53eeYVAqaTyhMD2DAMFgX60Jin1/zKJke/IPy58wML/iDRcBI66Ot30FPfwArUNwIoMplQCBowvaxoDSJL2iyUY5EZY2ZLQTtdc4HBuvVpmgGwE6tTRyh7sjrVy05u3gY8CRh2PgqmyxzfDLz1DbSlJlZgf2aekMAZxCr7IcpMjPxGICf5KsLTstQ98kGTKS4kTXwWCJJojkhQCSdpRAfkRQmLZcRxewrK2Niwo1mGsHHv+7ZT4LJ+vF4qSpVKLKmhV4ZrZurFw+UQD/0Eu1qzfof9ryNYeyzpMcIrYNrxxKnO3oVWTGduoMXKhyioHLdKd/Go1SHIxinY1c4Docb/ubczHLkOQVY4ixxu/zWDaeReJAjF/7PUvfrZ+KUeISEP3+34l45cDKqwMlkohfV3iT7oA7dLGLkNAYq6peUMgsIXAFtCWWT207sg5O07m7p/2tPNOXx/LJWkQ5KL49GdhS88IZG7VsrQaMk5ygApSgry+Y7Ux/iJbRZqzQaxqQYFvByw8RuYxvVOYTuMJsTrbDaDCi+LjMaaHnrYm7fafbSydIUYcK7U269tdGe3ZClALc+Qcr9kjPTvsBl1WMKOxgZ7aJ590jnI+yNmarrZmuFOQVyIXa58NJKiX49xDlqS9x54Vnh7JevQEXnwNG/iarXaBrPMIktdNpJH9CWN1QZN3X+Ei5HPsX08PU6jGZNPDSOSgIqLEFYAhRArsVLaqkTLc9qgh3+7s1ERH18DxWU7Oat5dMdBN5QSluLDKZb83irbQ94QrauLAcvnimJ9g7xw2ZvKdsYpTR7+Ie5O7P4k1VttVIVbdWo0KYXbYqtvtNxnh0+QB1xBLLxHe0hV3zyLF03UhDGcpucPNYwSt1koaTyMtxKqCZEsX+ausQwOCVwYRRYsl8zx6dsIcw2a9GnsUyMZn93KYTrbCQTEcJwIrcit6preFuTiATooTKFUBQApWSS2ozr5RRllZVn/P5vqfXNV8pBY07DjHq+0bD9CF/AJEMbj69YAj81syUUSGtONVjISL7ZGqh4F8VtyTjLA6UTE/aLIDU0GbjEPrioXdSHmwmFUhNGQOlbadFrEjhnYZQZ8D0lo8VNTCfmV0KeocJg2ER/zw0X4jJWhKnMn54RD5YTfVHTCUPYJgThJBeqdFtLnU5rRnmKAthMFwABIaR4hClA5K2A1WYQC8XGmglCqwDRPTxmI0Igy7bSGbCpJV/9/jNte9BWQkTtR1FiWhZmAGYb7XqJZKzTHSCpAColerlWASJIqj+c7yqbJ0vzpeD6EEsDg80psGk8333aWwKoRhFIK2jrD1Vk3NnEGGGWY4A36UT3b/tIeIeehTcfUxoMVwZO33xlTb9Q0NlW1wPmnoBk4ygCHPKdLqlPX4ss92bX67WGJFWYu5zsqa4GgbglkW/OBvcqV76fXVY7CAUIwiJRJUtIXd+uzUCl0Pmxs3C8nQJySpko7iJD+h10oXp98ZWw4DvVgOoc4ZysP64dBrQY+dAva1OFEBJJULNGKIIoaU9sNJchSlbrBLye4gWubcqWB2UoYYIFtHuobs0GOs727aTPuGawNfR6uGZsQJB+xDLWeT2ABVz9fJLY4fPgIr79DnpKHNpWCWCFKnql6kIARKZtDBoox7fiA2oRLc4HL+vTdXD5iQ6WsmRSNgEEEpjp4SCZWRgqzEB4iaa0+EFY8FloQIqfjmRuJlcDOxiT5Nly7+fzjffJYJfWwRmbdo3mcXfeObSrK/237SfQ90tCfksUMlKBbXRtTKJP4JVPkhEWOSisGr5P9jrvS+U6nXHJIDAgOCNMN1eqiwpxdPUOBVRb3Z3S++VwyfIsbEnbHY2nRtDpPZRgbsUEdMEd5KrFsLyibmcCvFnda5h7Xp6V4xsQ1tg6YegvV8YMbPvOh180jn5tN8ePs0E+FM4f4AUr/xpHdW1Eg3Gv5a1OTgAeL8a/nQuUkfvQCVSPqP2fxfBmXCu709LmCAIIx5NwtNrlLIwU6KmG+GCurcn0DiAkrMtl0tfEIhPRnMkfIL8VlE25L+5NS/8Ha3R8uuJvPH5zvvpNDm+c4HyuJVwrWS3zLxHabFgDXIC7ChnrCAwNrQHg4SiX6GfmW32UvM0xbf4JzVF3F7o7VfO2Y72/km3GJb8/gJ46DDdV3TmhUwwDRFblejk68NL8fb483fHb2JkZUtX0OLsbZYU11rbY8OOi10JtbFfjO9xojRHW/u9lhBBjInlTI/sdFOU1IkBBZuzyIrha6gcvQOqsuCqpQSVjcKiQvyo06nX8sXuioP/Jg2u/F0GDdvXoH+jnGkWIY0UjPZZ3RK56aWWtvS64mbM2tnK/kycnG+B4w0qEKMSxFO2/jdr2r0zAYcx48lF+3K292wh0VYbsv0y2sM/WoBArucXjYUXno/m3t2fbum4nNdGM1LA1pWst/Vqd600Fl+ruUnhlhkFPOB/yeJD3Mrh6Pz/80u93+vILZLLMb7AMEptcGbZqC/z3UD2hOaYfzHsTlh3s+GRKBr3pizOtJe3PA5+6yF2mkkFi2Lu5ZpOwY/Nc3amsV15+UWeXc2fl7G8z36IOla3TTo/LODzsTOaSq2pnnY899MOhTufwGCB12+9PbyHe5NiSPXOQxfYzR6Q/CS00w9j92UCWCstVbVHdSyNc7qrFX8YOo+XUYx8iJNA/OV4jkOlIGJ2tt/2/EtH2QQmhIpNT8f1BAmJKtgZfMhRjn29C1UPcTiPpcV+Uzh8pTrqo7MK/s1Mac+wnqW10RvHgf7nZdhVRbfaCjuiVMfy8hBVcqFhhM3wrICBBL7Nhms6QR9wKykBFSxC2rmZysXvtA9x/2UDdOdunX76iO1B7JCcc0nhdkpk4LgLxrzq7y5wxs8hYarnBpX3szM8qHzh7k8+ayyIClWjViYQs4FHLB1LxjORuVtlDQ3kbFrNXqdY49+ldHo+Kv0veKNgZeXebePfWMwL9nh3NPw6jyY7I318Sp/xO2t7Z/Osfav71EE9qGhG2uAXS9k/Jceh3aR4R2pez3e5Eh8waRFRLHuq4IIWrY7XItioqoNUqCC1uWPheNuCtOCPkCHQvjhIcMXD1OJ51OHVYSFlQ3TmoUGL38Rze5RxAn1FB71Y78k+R75T3Qcnt5Kppdhic9++40JZwDS7bTvgGSF1GqON13Gk6uMjtGAUqHKO+abhl7lHqTzVOthuz/It5Auh/ksZ1blMffFaE1Qb2roDANkNDeXcS2zpSZ/Hys3YW3wEALXuCX5Oi6WX13R/HJ8dnZq2WD/3G0ceY/K63NVfHcnWhYzeUBh5YQg4w3Zebw2yRBXXusc5wVJvnU5/s8dciyyUUxs601DWmyUV0atoUMttDAW9S/Qayo6kZBoaplsgtA/BDPZMa2UWOppw6L0t9AzpboTYf35b3JfQS14RB8KZxhHfKEnjnkwuGI4msUgmOwU2uty5/PG0oGMO5ZV0fj+9Xon11xL+WTVF/K933Vu7KVh+G0cMDzaS/4iYv2/VSbE5XedfAqbe0cWJTMfG31J4wEFvjmO+d2EmsmU8/tukHjvI+hDZYrjMG78/Y6dD5LFhQqtMqlVKLTo2CN8/jDbb5jPH4ENpq1ZFQwM/wIHsoDHka86T89ZhuQnp2OA8b+K9rPlLPnjNBnJHF0oL9zd1ZS7b3Hfl75E/DGuOnaApJ+S5SxfXojjwvWP0LyZhfnoo/VCPPFBFU4nXJUSiuODZ+Ncn7WwaXyNrVmSmpWsjDF+F++MVebEpekKZypz64C4LlhjzGEya4JKqDPrmWEY71XvkgjVmzMRXYjeWHx6zmm0I9OFozgiMGFoOAEzCRAcxV1wTYzsqbOnN0syO+FoUeWOaW0VO456Zju7w/aSt2H88t7CgrwZTt1oTU36WIfLgdhb1Zbp9GoYG+/Y5y7Z3NRUsmlfQccPPn7atPhQyG51pA1XVKQNtzkcIE7UpfjLCt5cA3SuArcAaLBxx7QXygq97Z173MWbm5qKN+0p6Pzex0+byga3O9KJEX9C2RCWlAFZHTDQKvT3+IPvhwWrSMHy702yH2T+OXKOPPd17JnxBE2mJNb0qmqwEKcK1wtVu5ukL+txhuxFO1o12uC8Pr7T6NpLc1hu5PtONvfxKpwuuSollKzT2SHqh8UT3u4WT8pcmasF9npKd7S3luzc75mWWM3ME9wgb8NYOouzSqrN73KljdVWJ4+2Ou2gsHIO0GFblMYXf4Uz4+BmpXjl4VnzxCHrlDVLX8g7H05CaG3V4bF2t8AMFFo6ymiMWMOZurPlPPzPf39ELK/7Wi/QhU70nyjNY/8N/47v08jyDMkFwU+wNo0hoCBqN2pjELSxfTtD5xZaWfEvj3Az9fbI5hLJT9+odHt3Qo03srKT7V1DwoihgwlZyLHX/jh291KVnAgVaUkMBSTb0jq5ayxo4+NdtbLYSn3KvJkklwf4AptFwkOcKmpmG44wIXA07QaCor6NvkwsTRswigcX6jp01ZPa+KjdYn7LuZLJxZr/518z93Gz+wKBWXhbUxJZm4YxWcW+KArTLjfW4F2N1SS6NR8HNhKgCWg7vNEQNuCnWZsXts6C3DZnAm6BuYwsyRQ9YDf2ZJ/BgQ0BaoxgHQ/EUCxMAEvAO5OdhzxlO9vahPhpnV0HE+hgn+P21pzUFV6vELHa4ZAppjraiFgd8AoWv6j7SR+oE51de6LUGPojnJjsPOApLUNMP0Bb1/6oyP3lf8hXjwvKb1Dh1/HunDqVpoCCSHJ08S5+ET6Aw/Z3iVv2pMYwQG90pheAwUDXq0PgPgWOYGF4qU0d+ag+BwdaFxKOGv+aNMBP6qLuT2Oi8yGXGq9vVo/Lq1IV8hBJzl8ufgG+Dofj7/754jomojdA4TsB9tN/P5dLy/X3BHtln/67gNdNapHtMsbH20oTe3nruZ5wrTe1JqkqXHG/84CnfGdbm80/6OnoSuQ7oPQKB2r7jeCv44ujXJz7YZZYpbQgMyl/H/wD1Sz9zSm60UA8P87FGXd53JuHENmr/Fwcdd3cVnVsIz+FgZr11lDRqJCAGA10i2c1rkSoH+VAfcNPY1nTSe7FNbaU5GRTCs5nnJxYNiR1CNGS3qYWqYP2X1g+/94qTB2e54quvJWljwt54Xdq4L7MHRUT4yyM+hUj1nNgwfsfzPlgGkHWJGsMaxily99WdmVcVzi9dn5wJnpXM9YTKt+G6aMN8Sv7OZzZOPw0/r5V1TBFm6orSVBXmy5mnHUZZ/Tqi6qHdNYZrnOEVAL3Vy74Ar7AwRcSZ6CpGwvsb7wu0MYyfrLyoTx6q089UmXGXX4P/jmFfb74zEP/MP/UuUEv34FRCOpv/BsQ9U7/vj+ibj28yyi9xoTjOzCM1/yste8rsuz2L7HnVo4XwsoFfIxbfbiarZ+71f+Grg+m4JVue79/IpWLvO5n1vXxsx+u+PjD5s6lPdV0oMP/whkiDemafMaXJucOywrC33lCBh6HAw1n78lBHGjolzbPHUX/NooYeN/zas8n2jGcITSSHOjSnjwG0OA+/nByWrP/r0sqZxnmGESzbP+MfH0qZW6P4RH/mXRcNT+0oSPoF/kiBh6DAx23Pi1D4pNopVn32xbck4DZONGPzVvaITvof166veCO7PXKsA/2HP4yw53L0n96r/JtmIE3VFXGmeT/JGFqFdUPn7s5OnbwDIuCX8SBgvPhAyQCrbtHtPzyL+HKX+ewhi0SgiR4eODBh/5Aga+AU1hnYDhlrkVJo+ATOJBxhv+5HeDpikXeqONxoGAtgal0yT+S60zp4ziiWJayNZuRPV8x9wKDgL37gWLzmpPabD3P1WHHyEHmYDSr2WFHg82BmOqdwlEsdFYomqcJqKcE/wfDRavF2bg+ZFgV9lfIqXO28AiDUqXQGWWFrOhaQNYCm+zXbLXinRf3xVjAL1llYQZdfMJMJFZV6OnyoPwMK47gCP8NF/2awHvNR3AEt8Ki/wgr8mxx3uCMJtic6R6urs4f3pzVYpgZuIS8lsIr6cpy2euMcd357vger9GM2OqiUr2YC2YVNay2uhaXl7sWr7Y23PXLKo+C2q6R7u7OkTqIqXZK8jwzPAhXb8OBjv/CB/kCJdP5QIMfXXIKT4fe2r/8sDIEZEgy4EmRZ7qnUf0dWXqTJ70lfSOQvl0edzhy/54/o3Wi8S+L25w4FsR5hGa1ZNtRIScISzxcTqVKuqWEolhBExasx6vFrU7eDt4b169R0mse0AMnso0zC6R3pPDzCBDp7TQ2UFHfIyN4mvqdstZLW3MEQ6qCDnqdVM9Hfd6I+04+Ebq80R5qNmeCvJbyOt1WJEy01RriezxudXe53ij+I5EOPX41XAb2M0aPIkOf3Z3YJbF6V9pzh6urbM7qLOir0msa4Znh2RcoSZPUv8qw4EAt3htuJ4HL4AEVfmRAQR0enVfPe81DWrfy8QD+M58Ogs8bniiRowDotBi8ric95UMIfuRP7cOf3YxoQDqXuE+0AKiFZwc0XDGgEkSRXHhpAQgN2uDBHJlKUnHfcDtRn2dcwBMyImM9Vtyn4ddc3h+Rh8O3RcYoSdafroDjePZ/PLvcQNQRSNECKkbGafx0EqqDksbflAGDE5gO3+5wTJGsqFzpbIYMNRad/1I9QsKIwRKCDY58xcawTzd4pnuQOuwRLx7Dp4PAZfARTAKTsOyPkug88BjzPA3qP8nS+EVK6+jY1Gj4nmlfZ1gV5C0DCOHK5IyXMgXeBeZqHCwki0/Se3FgCCjVbqH+X8fAUmL5akpwfrpverlX9FnkNvz9pNNTvH0JG/InTWJ/bSkfmPAr6mNJsSkYo/IuVNZm+GDNGSTS6bQsHHyB94rb6EPjAAvwY9OmKhpmPG98qcH0kEd/GmbOAeza7p/rUtPsOLCAS3tyyituSVjodcyLLMtVd9hsRpwU3JGxlUJpKXu2vsaY1OMuSOoWrocuid0F7sSeL9fQ1k31m0OV19h7I8tzNfRvkS+K6hy1EWo7U6B2u6PqCHQMptXumLJTqaRRzPp0Hej1NLM4WrMttFY1A6Ei1BdCz/ixNxuWDZ/fa7BXRajsEKAqyIusJryiwDTTWNaqFCU12aRLMYFez5jTWZm8Cjsf/TnoK/HUensdN5VH4D6PLT6exG913Kd3SnV77T2RxbmqDpvNiJMiard3ZyAWYgmlsrIzKowJPe6ChG4tkZFeaYzvLnDH96RPpfPCHZm4hWXnFwhNi9r8G4hlomx1WLTBFdvqv9jfLvmiMMGtzpfA3aIOpYO1h66UCi0v/uoXfyGpDuFq30RxcUNCpl+4s7F2Vlz403kiDFE9qvy1aL1czkBKA7p9J475QKwa98zwoMIyrxXPJHM9T7koFfDjG1RSMAfwj2L4zcsL+8tSTZ6GKe+kqt4QWJfXCg52+UktNL8EZ0VEhsxKLWTm+l1cgCslVptCve2LcMEkuq1tn9iRrIwyOCRfUqCCBTXugpkFRQSpVpoUWk6loUO6Ps/V/5TVKcswS9RwJ7HnAPyd+P8Egm5ITMPL1R2Jp/waMbhVNKdsSmOOu9zrWZzS17Rg9sz+4VmNC9A4FFnnB0zYnxgwsfexa71yJs4Aev6aDH77kLcfGGnC8pGPL0WuJdbce2356Rn76p8nBCeEhw6zyfgFHCj8P3w+e+D5gcET+b67o3IXLF+huDw5je557xgcPUrGeHVf4X1n90sv3bm6cvmuP2F0OQnjlq572zTSyKLgH+JAJjgzVA19sGFzIBvwv8kGuFA4UjA0VFDDP7uCDVT4pzgt+P7vH/9PcolhQTqTh9Db9GAaHoIDDXvamBIHKvb844PoHVoQHTcid2Ju7n0zgOD0INpnNnRHlR/Q4E4Wjlvq/B+UOO3UmTjNYfmu4oPdvB16f6DBP8Hpga/vFCID6PffBNFwHg5UnNCE3zKsOEIFHoPb1fO+c0O8QNFcOoQVRWZJ5vmfl6LpNQclTxZH7z/g90gvvPsVbWQKqhuWUKmjCywXRC0YpE7mz/Ck72hvS9/pJfLzp3sydra1Z+xI8XlSg23f5s0WNRitgPCfKpCJc7gM7jCukjkUsXiI4MMQMvetycGg7B/p8HRzSI6v3NYakz4lQx1RYfbk5mQbvv4iZHs44Htd/ASv91QVNdpaIhti7JnuJwbUXgi58PITE1Ilj7Oq5G+SJ94VGf3PiK1qraq0wNgq7SE8DphoEuVnxHgSkxNsnrD4gKi88FiH2Pdxlu5sah5qw0N77lXIwZHQOoZPzm79dKWhoTWoZSkeUEfFTx7gMrlU/A2G8xg82JdFZofNs7P7aGVJqvIYNNNYX6efHtIE2QF9mb45YktSjDPMabX3MnKCF+WkPmOLUnbjcPN+QoGguSBlGnfI5eRNK4uKFHPz6ESu+cLvO8RovfPvTJrV9yNpbiAtvrHFkAM50GXMGICaYvU275z1VuDy8MPBIeG2d65LciPKIstkuQ9aewPcIRWissDsJZ2S8wi4WYma3NKoidEyRaIjLlppygr/59OXRQxdULxaH3WTqRQuKFurzpYZYxWWuPR0T0dMtqqIa1BKzEzxkgG6tI7zRYbbAmZz7tnRbT+KQkoWtDIRXXid0AJLJQkF/CZ3SgdvMCeX12mPiozl5KkIXMuFlyf8WNaMvzOpmawbYlcymJPqW1LtMBsZ3LDOE7utdu56C8Rz7l0iwV0Nmc5Q09tIk1E2/2MkX5avfxAjjEkjQ5pRUNJl40qjLEErpTKJvnZ/y6zAiDeksMWhpFsmc2qmPEuquB+r/wKFNZ+mZsYqg5JY08d2LZWqYvROcQXC9PF1BdGiRH/rRD7HPlOEdI/GYkwS18U6Dx9+sj1rSvVz29W2l7gPsYMIRLR7p43IUct0n8g+Knv/IVLi3YBlAavshfPbqPCw3JNEH+wlXPkkPidCadeoIRqNj3MlHGoN4UpUk6LUuPRGTY4yZBdPFxXJ0+8C8debIvPerwnUG++GLdAZI/P3RebVXhhzK9bwVpcyN23eTCvtwrz00ks11BLmat6a/PDenDAikg8oI8oRgfpa/YU99Zfg3Dd//rn2adj1wYqKweuhT9f99de6p6wHgwpm8qz77N8gpfpBV/Xax2RDfDMavi4v8+Whj0TQSxaYBIFGQaAmUBBHmRQHTzCT+3yToe9ioW+/kHIlLPgj9HlcE+6MK+cIwyzx2YuImxE7n6L1YCqTbcArSr4ZqTfXl8Sk17UV54UVlH1wEDvCCLtQi8azsQ1JypkyeqJJk5jqtOPbWIE05MBA1bEsT+P2ktyw2uzJq75BPpteNnWmT7rWpE5Ic0IWvpUlmOi7IK48pI+X09GlXN2SV6euHCQtF5fT/OauD/H3/thA+7Vd9Zf2QOqfsj9hcb5jPc0mTlFWlmsdvLszsFyNhmQV0vfuYbJJRqUcMX4Xp+A5ipMVlVoJ1TpY6nhvAr95HkLvZZdrIytTxDTbekfWtxP4sU8cjtlUq0QrryxOzuYp4r5DjHIlycgWrlkbLCRZNRosd8ZdmHnrCT5V+FWjEP8eaB8ov8cbT2jqGw9a7nxmbpFugSqkXn7AMGuz5/sqt7lLPAA2yJQsMjfUWF9B8J2i35wUpHqfZYFNMmDuqnJ/7tlsmKU4APVQJdtiaoEUkUoEKX+q/gS5TtkzVzkX5OJzlxfXXaid6MIunl/GwVnx+YtdA9nOW4xdPgdfNdhtvXFx1z4fSuacG2GR788sJZw5GwaEb/1uXty9rsil8YY68oMZl+vwbTHIYohzD7UkuUqgX5c1y+024m+80iQvn+WziPy5wxagLC+f09Za3l2EprmlajfZ/NGITntBDTP+Xt8suEQH1wvmzdcPNAc2B64bDGx+R80r45VqNKVkSOCWcsvUmvRA3lyxyWop4PiDQy43Wyxuf/83F7wtLTWWGQvJvZjGlpIm7X5NpdJPTCxrlGX5oqVzGxshoznkYM2/GzsWy3NdUUl9D/1Dgx9LRteXHxOqznZH/vLfOlT5LqJxdh5kvBu15U0200rY8Y6BtenPynXDZhwvUlYEryBUISa/WZqSkkSTzwW3ODOsFRcOYqELE+y0hYRCNM+3WWz858hcD8N9rpido931+oP+/y/+Zf+uDI9+KHu44ZzsXIZ0q2wrTPkivm955YvAkbo3fjrO5TMJZwP118MCSwvprm04yHPG4sc+PcQeYLH72az9yAHflDjpwiY+5xAP8tvaFac1WkI78xQdPrg96yT95cmWB/koHo9/Fhd/PR7yvwgMLBBhmJWG+5MmfRk1j5pbU5a5xlfQ8umu6pJOaZHKiZtxE8cpBFW2E3lLcHMyxukVG7Ys/P2PLN7ZKaH3/UVVZ9nv/30FrTUayqh5eK6XHtPzaUv/L4pxUpEjNLbSjHnqETl8WEx/cwzmhJ88yfzpVzkpszKvk4MXYdFBWZui4oyWhNSChhxLbs6K1T+6zLYYHoYUI17+71+cXf6vcGxKmaYmJVKs/38ut3G6mVkb7sk0NElt6kqmO1QXL8lSS+ubfiOYiB/0JBwLAYn9Tq4gJt4ZqTHz3YQ8dM8PHCb+AGfwfoXWo030FY3mreQKUpF127zuY4b7+KIE7VTF+6QNydNbLevIJVhxzLK6YjtNh83nTNdVNYfaOznVBNcLUaARu67oPQRzd2lJNwbPRxsyS0wx7TfNKpkHnR5oENqbZ4w6D4T4f7LxzEFWo6KAiZCA+xGJTPuJI1upv+gNKYaa8fj2eKjZH19+IVYS9k7aFybV1CQttNsTgRT57JnSWRGGrtiiothOoyG2S4hEDcZOSCBKGgSiZfvKibVfe1XpRmjUpnkzdHb5mrRG5RSun08TiedOT4/Ux0gKtEmprCFmm60ym5IHPWvDB8LDBwe0fv91y7j3uHD1lYM3P9Tmbl99s3eNjOaYt7D+9PZeFepI9Cg1uVoKr6snMmE/9awqTxgke79H0//TAQgNgTmnhdFPhMIn0cLLxwm23xcFFHXlQCoOBOga6MxZgbMISioVUOj+7D5fBpytJNnYmxagzICoXkkiEQXygrBbwPHhuiaAD3aZSQY/KSDi0oU/1NZH12/9HWmuyUmdHrI22VhosCSsxoZ0rVNNOuJ5A2thw4uHE9zs2gXOz+nmvFqb5UDibGSGfKrFVaxu7kmi5fjlJObT86wlIe4BM+7guhILnl/RGqmHIOx41o71w0dR5pULGTD5XPBPqLHs3IwJXahO8DMIIGL0giu5BwsV2Oh2jHP6AYVzZwUPMgGGLxTN1w/ri4aXUuHAYe4zLu8pl3efx31wIeHgPh34DHz+rPtZL3iJ/r7J56SRRYbtf+GJOLDvlEZtlIgPK5WnxeIz73BuBAZe53CuBwbegCV7qaWS0y+n7f08gOfnWsKiatUf+E5771QAl6hfB1cbsitJa9yO1d6Prt5lfzWFxDRZyQwXw8ggk/eTyUwDE0jbAQKAbBKGgL2vILniSHLOqza783qTH76VUyTj+HL3PzKjerKGzUgkmcKQQhWGZA5w0dIThSvtUrjSViHkpt6CMSgSoXHDJDwAfsMV2A7pDVdhI7jUW7ATyuTohkm4C+yGK7AFkhquwnqwq9fhNPgZCUXyjoCWbUfDkch5RfmZ86r8R+d1+1HnTf/7+FbMH7IBX87+K2AhlLIVi+SrWCSqYpFiAjlo6aqSIy1XcqQhJUc6HPBUlaYaxa2ED78tVYqlNqUYmryYhuuw7O1t3a2OP4iidldrkZcARj2VvEGpl0qVevB4I3y9+6jRjpeXBNoxM0w/Ei98AQVABr1OALKFyIE3VxMySK7qa4gbFiF5NwzDLeqtI8lhdA5yL5AOPzHWvwHAgRyhnnGVhhnO8QQJthPE2Tf5nHxevoAuksAkKJoMn7ytPgVIYz2e+AB5nMF69KJ8waxKZEKBgggAoHsCJunbX0C+6Y2HbdhWY9tUrpN68trNXKYCOTLsBduwrUba1Fq3ZCvrWJUD6tz+4vE6oTslURvX220rbPV4tgiSjY1gG7bVxG8aAvKmhsag9plOVORT8nZqJ9m05Zggn9w2mFrhIOvt8oIin5K3BAqhOq+rBoLaA4GjjnCkf1TWFv0F4+f3ZoKC2sedqMin5O3U1s5ggiqh30ktIXxP2OMUOcF7Ekki6493PUfJvM35j9NM9DpJqswZCIYfDxk+sPf+mpkCM97Uv50Yi6hISGnpXc7PtbwH/Tz5syGIkZ2pPZ1vxo7UePPpQaTPrYnH7vrUupjxWtWl+re7PuigQ/8IybAszQpLyNx+d3/P0piM355OOvMQKCDgtu/TDy5ipv6vCISfAG9duCUK8OOZiR9Xll4aY+8AloMCFPhnAfybCxKNAhFeWB/Un9S5MtrLTvudMbOYqn1AvVXFUx1XapE+1EkBlL1+dQBwEsnVDM9nISjsfWLSThHDDa6SFCg5xsgM6tSL7Bpx+azgIp7eIb4dLsJfZO6N1jdGyfkxc3zIdpcao87QGAldNE5yd5onyKH6BcUNjhYOfs0fkOep8CqxZ0IggpJjVRY0K0QklEHtnbipIIAbiQKK7SRDeKLENFr0HRBdL6n6CfdyXGj5mPCylozR7WNlwTiZO9rWv4Iic8TVLF3kpo7QG1dghy+sf0LYeMkSpR85sYnn34mU+Yok/wn2J0kNCi2X4Jo9Sa0lqEWktROlaqW4KdyXItMrvAAOPoBDpuafnOhlsjqDVp+LqBIRPhLqS+E+8U9QNygwVVSLzVIVNWzKkpAWgax5FxHgnynUVN+Sji/SfyAnkySYOr6ikydC0fPVU0H1mALQz45MCdXmwOm3BSR3mJeC+hsRXvO6V/lxSfU/gvhS+wseDFQREte/Lsfj5wQjfEYFetgBFzv7QdcBHKASrDyGDRyibg/wyg71/H2kDFU7epe9bA0FVrUDAbLAADwNooMQXFsOQjGcshKSViIc5EPgnJUEgNnuHUQj8/dB9AqroIMYEpJ+YABuul5DBAVahhi1aTdbhwZT1esioqZ6iYq4a6hNNGrQao7y5rmxS4c2jaIGHdWb7ry+0btDJxEFCZl33q5TshgxpmrIf++nqxatRpsWMZxMMuUzylHILE9MncRwep2aajJPzKhKhxlqeeWpNdV0zRsU0qpLGrRp5W5GU124s8u7DFo9vLl15S0iZt4MjtbKq0EnH0osOsh9/GjrNGeKWIhpozx/hTo+UyjWEOV5s/OaymzVSRAVmV6AFzqMLhEX5cvkUJyjPbeVNtdRDsq0bUEsfWGqZKyqcYlWmaGiQR6zWnPamKkAzdGqpl5uRBqQnE4vKggzRLRdl/Joo1QiWmE+tfsUyGHhKEl1Ik9mqhAU+QwYIQi3bjZRW/mle/vmXywFAAAA';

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
      .quest-header, .craft-cat-hdr, .bank-pane-head-row, .notepad-hdr, .guide-tooltip-title, .atlas-hc-title { font-family: var(--carved); color: #c9ad6d; letter-spacing: .06em;
        text-shadow: 0 1px 0 #000, 0 0 8px rgba(0, 0, 0, .9); }
      .box-title, .box-title span { color: #d6bd80; font-weight: 700; }
      .rule-fill { height: 2px; border: 0; background: linear-gradient(90deg, #6d6e70, transparent); opacity: 1; }
      .rule-fill, .rule-fill::before { color: transparent; }

      /* Stone buttons, pushed in while pressed or active */
      .tab-btn, .ascii-btn, .mini-btn, .tag-pill, .login-submit-btn, .inv-act-btn, .garden-btn, .garden-tab, .garden-pill-btn,
      .well-btn, .well-pill, .qa-chip, .we-btn, #buddy-tabs button, .buddy-confirm button {
        border: 1px solid #050506; border-radius: 0; color: #f0ece0; font-family: var(--carved);
        background: var(--button);
        box-shadow: inset 1px 1px 0 #96979a, inset -1px -1px 0 #202122, 0 1px 2px #000;
        text-shadow: 0 1px 1px #000; }
      .tab-btn, .ascii-btn, .tag-pill, .login-submit-btn { padding: 4px 9px; }
      .tab-btn:hover, .ascii-btn:hover, .mini-btn:hover, .tag-pill:hover, .login-submit-btn:hover, .inv-act-btn:hover,
      .garden-btn:hover, .garden-tab:hover, .garden-pill-btn:hover, .well-btn:hover, .well-pill:hover, .qa-chip:hover,
      .we-btn:hover, #buddy-tabs button:hover, .buddy-confirm button:hover { color: #fff0c4; filter: brightness(1.2); }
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
      .skill-bar { color: #e8e6e0; }
      .activity-bar { color: #c9574a; }
      .skill-row, .inv-row, .equip-row, .player-row, .online-row { border-color: rgba(98, 99, 100, .28); }
      .skill-row:hover, .inv-row:hover, .player-row:hover, .bank-row-v2:hover, .craft-row-v2:hover, .clickable-row:hover, .buddy-marked {
        background: linear-gradient(90deg, rgba(140, 30, 18, .4), rgba(140, 30, 18, .08)); }
      .equip-item:not(.muted) { color: #8f96f0; } /* magic blue */
      .buff-pill, .status-pill, .spark-pill { border-color: #4e4f51; border-radius: 0; background-color: rgba(4, 4, 5, .6); }

      .quest-card, .trade-col, .bank-pane-v2, .bank-unified-bar, .craft-station-bar, .garden-auto-box, .garden-plot-soil, .guide-tooltip, .patch-section {
        border-color: #4e4f51; border-radius: 0; background-color: rgba(7, 7, 8, .85); }
      .ascii-table th { color: #c9ad6d; border-color: #4e4f51; }
      .ascii-table td { border-color: rgba(98, 99, 100, .28); }

      /* The game's notepad */
      .notepad-panel { border: 1px solid #88898b; border-radius: 0; background: var(--shade), var(--rock) #404041;
        box-shadow: 0 0 0 2px #050506, 0 0 0 3px #626364, 0 6px 18px #000; }
      .notepad-text, .notepad-text:focus { background: var(--well); color: #d2d1cd; }

      /* World map: faded, so it sits with the stone */
      .wmap-bg-canvas { filter: saturate(.5) brightness(.85); }
      body.world-night:not(.opt-no-tint) .wmap-bg-canvas { filter: saturate(.5) hue-rotate(16deg) brightness(.72); }
      .wmap-route-line { stroke: #c8402f; }

      /* Buddy's menu and dialogs, whose colours are fixed */
      .actx, .actx-sub, .ctx-menu, .ctx-menu .actx-sub, .buddy-confirm { border: 1px solid #88898b; background: rgba(7, 7, 8, .97); color: var(--text);
        box-shadow: 0 0 0 2px #050506, 0 0 0 3px #626364, 0 6px 18px #000; }
      .actx-title, .ctx-hdr { color: #d6bd80; font-family: var(--carved); border-color: #4e4f51; }
      .actx button:not(:disabled):hover, .actx button:focus, .actx-row.open > button, .ctx-item:not(:disabled):hover { background: #4a130c; color: #ffd97a; }
      .actx button:disabled, .ctx-menu .ctx-item:disabled { color: #5f6061; }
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
      #buddy-quick button.shop { color: #ffd27f; }
      #buddy-quick button.teleport { color: #c48aff; }
      #buddy-quick button.qa-npc { color: #a9e8f2; }
      #buddy-quick button.qa-combat { color: #ffb0a3; }
      #buddy-quick button .level, #buddy-quick button .count { color: #cfcfcf; }
      #buddy-quick button .players { color: #c6cbff; }
      #buddy-quick button:not(:disabled) { border: 1px solid #050506;
        box-shadow: inset 1px 1px 0 #96979a, inset -1px -1px 0 #202122, 0 1px 2px #000; }
      #buddy-quick button:not(:disabled):hover { color: #fff0c4; filter: brightness(1.2); }
      /* Events: the same stone, gilded. !important as Buddy fills this one in on phones. */
      #buddy-quick button.qa-grab { background: linear-gradient(rgba(255, 222, 135, .66), rgba(190, 132, 36, .62)), var(--rock) #b8924a !important; font-weight: 700;
        color: #140c02 !important; text-shadow: 0 1px 0 rgba(255, 236, 180, .55) !important;
        box-shadow: inset 1px 1px 0 #ffeab0, inset -1px -1px 0 #5a3c0c, 0 1px 2px #000, 0 0 9px rgba(255, 200, 80, .4) !important; }

      @media (max-width: 980px) {
        .panel, .modal-box, .login-box, #buddy-quick { border-width: 8px; border-image-width: 9px; }
        /* Buddy's phone layout: the buffs between the orb and the sun */
        .buddy-phone { --buddy-font: var(--carved); }
        #buddy-top .vitals-bar { min-height: 0; padding: 4px; }
        #buddy-top .vitals:has(#buddy-buffs:not(:empty)) .vitals-bar > .cold-pill:not(#time-pill) { margin-top: 2px; }
        #buddy-top #time-pill { margin-left: auto; }
        #buddy-buffs { position: absolute; top: 0; left: 92px; right: 74px; height: 88px; align-content: center; justify-content: center; padding: 0; }
      }`,

    start: followVitals,
  };

  // ===== Norse: pale lines and knotwork over smoked glass, in front of snowy mountains =====

  // The view behind the game: three ridges lost in mist. At night, stars and an aurora.
  const mountains = (night) => {
    const random = seeded(11);
    // A jagged line: keep splitting it in half, moving each new point a bit less than the last.
    const ridge = (heights, roughness) => {
      let line = heights;
      for (let shift = roughness; line.length < 200; shift *= 0.52) {
        line = line.flatMap((y, i) => (i ? [(line[i - 1] + y) / 2 + (random() - 0.5) * shift, y] : [y]));
      }
      const step = 1600 / (line.length - 1);
      return `M0 900L${line.map((y, i) => `${(i * step).toFixed(1)} ${y.toFixed(1)}`).join('L')}L1600 900Z`;
    };
    // Drawn up before anything else random, so it's the same mountains day and night.
    const ridges = [
      ridge([430, 300, 390, 210, 330, 250, 400, 290, 420], 110),
      ridge([470, 560, 420, 540, 590, 500, 380, 520, 460], 120),
      ridge([600, 700, 740, 690, 760, 730, 640, 700, 580], 90),
    ];
    const [skyTop, skyLow, mist, far, middle, near] = night
      ? ['#04070d', '#16222f', '#24333f', '#7f93a8', '#566779', '#2a343f']
      : ['#39434c', '#8b969d', '#8d989f', '#c3ccd2', '#98a4ac', '#566069'];
    const layer = (path, light, fog) => `<path d="${path}" fill="${light}" filter="url(#rock)"/><path d="${path}" fill="url(#${fog})"/>`;
    const stars = Array.from({ length: 170 }, () =>
      `<circle cx="${(random() * 1600).toFixed()}" cy="${(random() * 480).toFixed()}" r="${(0.4 + random() ** 4 * 1.3).toFixed(2)}" opacity="${(0.3 + random() * 0.7).toFixed(2)}"/>`).join('');
    // Rays standing on a winding line, some taller and brighter than others.
    const curtain = (base, swing, height, strength) => Array.from({ length: 230 }, (_, i) => {
      const x = i * 7.2 - 25;
      const foot = base + Math.sin(x / 210 + base) * swing + Math.sin(x / 83) * swing * 0.35;
      const glow = 0.55 + 0.45 * Math.sin(x / 135 + base * 2);
      const tall = height * (0.55 + 0.3 * glow + random() * 0.35);
      return `<rect x="${x.toFixed()}" y="${(foot - tall).toFixed()}" width="9" height="${tall.toFixed()}" opacity="${(strength * glow * (0.45 + random() * 0.55)).toFixed(2)}"/>`;
    }).join('');
    const fog = (id, from, to) => `<linearGradient id="${id}" x2="0" y2="1"><stop offset=".08" stop-color="${mist}" stop-opacity="${from}"/>
      <stop offset=".55" stop-color="${mist}" stop-opacity="${to}"/></linearGradient>`;
    return svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${skyTop}"/><stop offset=".65" stop-color="${skyLow}"/></linearGradient>
      ${fog('f1', 0.25, 1)}${fog('f2', 0, 0.95)}${fog('f3', 0, 0.35)}
      <linearGradient id="a" x2="0" y2="1"><stop stop-color="#7a5fc0" stop-opacity="0"/><stop offset=".45" stop-color="#3f9fb0" stop-opacity=".35"/>
        <stop offset=".86" stop-color="#58e6a8" stop-opacity=".9"/><stop offset="1" stop-color="#a5ffd8" stop-opacity="0"/></linearGradient>
      <filter id="blur" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="5 9"/></filter>
      <filter id="rock" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".011 .007" numOctaves="6" seed="8"/>
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .7 .5 0 0 0"/>
        <feDiffuseLighting surfaceScale="70" lighting-color="#fff"><feDistantLight azimuth="215" elevation="38"/></feDiffuseLighting>
        <feComposite in2="SourceGraphic" operator="arithmetic" k1="1.25"/>
        <feComposite in2="SourceAlpha" operator="in"/>
      </filter>
      <rect width="1600" height="900" fill="url(#sky)"/>
      ${night ? `<g fill="#dfe9f5">${stars}</g><g filter="url(#blur)" fill="url(#a)">${curtain(170, 34, 190, 0.45)}${curtain(300, 60, 300, 0.95)}</g>` : ''}
      ${layer(ridges[0], far, 'f1')}
      ${layer(ridges[1], middle, 'f2')}
      ${layer(ridges[2], near, 'f3')}
    </svg>`);
  };

  // A double line that ties a loop around itself in each corner.
  const knotFrame = (() => {
    const corner = (turn) => {
      const strand = (path) => `<path d="${path}" stroke="#07090b" stroke-width="6"/><path d="${path}" stroke="#b9bdbf" stroke-width="4"/>
        <path d="${path}" stroke="#0b0d10" stroke-width="2"/>`;
      return `<g transform="rotate(${turn} 36 36)">${strand('M37 14H9C1 14 1 3 8 3S14 9 14 14V37')}${strand('M24 14H10')}
        <path d="M22 18.5l3.5 3.5-3.5 3.5-3.5-3.5z" fill="#b9bdbf"/></g>`;
    };
    return svg(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" fill="none">${[0, 90, 180, 270].map(corner).join('')}</svg>`);
  })();

  // Ends of the health bar: a pointed plate with a knot in it. The right one is the same, mirrored.
  const barEnd = (flip) => svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 26"><g fill="none" ${flip ? 'transform="matrix(-1 0 0 1 34 0)"' : ''}>
      <path d="M1 13L12 3H25L33 1V25L25 23H12Z" fill="#14171a" stroke="#c3c7c9" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M8 13C12 5 18 21 24 13C18 5 12 21 8 13Z" stroke="#c3c7c9" stroke-width="1.5"/><path d="M29 5V21" stroke="#c3c7c9" stroke-opacity=".5"/></g></svg>`);

  const diamond = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 17 9"><path d="M8.5 .8l3.7 3.7-3.7 3.7-3.7-3.7z" fill="none" stroke="#dfe2e3"/></svg>`);

  // Engraved in white, like the marks on a map.
  const etchedSun = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 40 40" fill="none" stroke="#eef0f0" stroke-width="1.5" stroke-linejoin="round">
      <circle r="7"/><circle r="3" fill="#eef0f0" stroke="none"/>${Array.from({ length: 8 }, (_, i) =>
      `<path d="M-2.6 -10L0 ${i % 2 ? -15 : -19}L2.6 -10" transform="rotate(${i * 45})"/>`).join('')}</svg>`);
  const etchedMoon = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 40 40" fill="none" stroke="#eef0f0" stroke-width="1.5" stroke-linejoin="round">
      <path d="M5 -16A16.5 16.5 0 1 0 15.500 6A13 13 0 1 1 5 -16Z"/><path d="M-3 -11A12 12 0 0 0 4 12" stroke-opacity=".55"/>
      <path d="M9 -8l1.300 3.200 3.200 1.300-3.200 1.300L9 1l-1.300-3.200L4.500 -3.500l3.200-1.300z" fill="#eef0f0" stroke="none"/></svg>`);

  // Constellations for the skill list.
  const constellations = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="260" height="220">
      <g stroke="#9fc4e6" stroke-opacity=".14" fill="none"><path d="M22 40L66 22L104 58L90 104L44 92L22 40M104 58L150 44L188 74M150 150L196 132L236 164L214 202L160 194L150 150M196 132L188 74"/></g>
      <g fill="#dcebfa" fill-opacity=".55"><circle cx="22" cy="40" r="1.600"/><circle cx="66" cy="22" r="1.200"/><circle cx="104" cy="58" r="1.900"/><circle cx="90" cy="104" r="1.200"/>
        <circle cx="44" cy="92" r="1.500"/><circle cx="150" cy="44" r="1.300"/><circle cx="188" cy="74" r="1.800"/><circle cx="150" cy="150" r="1.300"/><circle cx="196" cy="132" r="1.700"/>
        <circle cx="236" cy="164" r="1.300"/><circle cx="214" cy="202" r="1.600"/><circle cx="160" cy="194" r="1.100"/></g>
      <g fill="#dcebfa" fill-opacity=".3"><circle cx="130" cy="14" r=".8"/><circle cx="232" cy="28" r="1"/><circle cx="18" cy="140" r="1"/><circle cx="72" cy="168" r=".8"/>
        <circle cx="110" cy="206" r="1"/><circle cx="246" cy="104" r=".8"/><circle cx="130" cy="110" r=".7"/><circle cx="38" cy="200" r=".8"/></g></svg>`);

  // Jost (c) 2020 The Jost Project Authors, github.com/indestructible-type, under the SIL Open Font
  // License 1.1 (openfontlicense.org). Cut down and prepared like the one above, and made narrower.
  const NARROW_FONT = 'data:font/woff2;base64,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';

  // Black glass with pointed sides and a second, fainter line inside. border-image cuts it halfway down,
  // so the points fit any height. glow: how bright the middle is, when chosen.
  const chevron = (line, inner, fill, glow = 0) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40" preserveAspectRatio="none">
      <linearGradient id="g"><stop stop-color="#dfe8ee" stop-opacity="0"/><stop offset=".5" stop-color="#dfe8ee" stop-opacity="${glow}"/><stop offset="1" stop-color="#dfe8ee" stop-opacity="0"/></linearGradient>
      <path d="M.7 20L8 .5H52L59.300 20L52 39.500H8Z" fill="${fill}" stroke="${line}"/><path d="M8 1H52V39H8Z" fill="url(#g)"/>
      <path d="M4.200 20L10 3.500H50L55.800 20L50 36.500H10Z" fill="none" stroke="${inner}"/></svg>`);

  const norse = {
    id: 'norse',
    name: 'Norse',
    fonts: `@font-face { font-family: AskiiNarrow; src: url("${NARROW_FONT}") format("woff2"); font-weight: 400 700; }`,
    css: `
      --bg: #07090b; --panel: #0c0f12; --border: #3b4146; --border-bright: #8b9296;
      --text: #dcdfe0; --muted: #9ba2a6; --green: #dfe3e4; --amber: #e3c98c; --cyan: #9cc7e8; --red: #e0675a;
      --narrow: AskiiNarrow, "Futura Condensed", "Avenir Next Condensed", "Arial Narrow", sans-serif;
      --knot: ${knotFrame};
      --chevron: ${chevron('#a9b0b4', '#4b5256', 'rgba(5,7,9,.86)')};
      --chevron-hot: ${chevron('#e6eaec', '#737b80', 'rgba(32,38,43,.92)')};
      --chevron-on: ${chevron('#fff', '#9aa3a8', 'rgba(20,25,30,.92)', 0.38)};
      --chevron-gold: ${chevron('#ffd45c', '#8a6f2c', 'rgba(5,7,9,.86)')};
      --chevron-off: ${chevron('#43494d', 'none', 'rgba(5,7,9,.6)')};
      --chevron-small: ${chevron('#7d8589', 'none', 'rgba(5,7,9,.86)')};
      color-scheme: dark;
      scrollbar-color: #7b8286 transparent;

      /* The view gets a layer of its own, so the browser only draws it once. */
      body { --bg: #07090b; --panel: #0c0f12; --panel-2: #14181c; --border: #3b4146; --border-bright: #8b9296;
        --view: ${mountains(false)};
        --glass: linear-gradient(rgba(9, 11, 14, .74), rgba(6, 8, 10, .84));
        background: none !important; color: var(--text); }
      body.world-night:not(.opt-no-tint) { --view: ${mountains(true)};
        --glass: linear-gradient(rgba(7, 10, 15, .66), rgba(5, 7, 11, .8)); }
      body::after { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; will-change: transform;
        background: linear-gradient(rgba(5, 7, 9, .15), rgba(5, 7, 9, .5)), var(--view) center / cover; }

      /* Smoked glass with a knotwork edge */
      .panel, .modal-box, .login-box { border: 13px solid transparent; border-image: var(--knot) 28 / 26px stretch; border-radius: 0;
        background: var(--glass) border-box; box-shadow: 0 4px 24px rgba(0, 0, 0, .6); }
      .modal-box { background: linear-gradient(rgba(10, 12, 15, .95), rgba(6, 8, 10, .97)) border-box; }
      .modal-backdrop { background-color: rgba(3, 5, 7, .62); }
      .overlay { background-color: transparent; }

      .panel-header { border: 0; padding-bottom: 14px; background: ${diamond} center bottom 2px / 17px 9px no-repeat,
        linear-gradient(90deg, transparent, #cfd3d5 calc(50% - 9px), transparent 0 calc(50% + 9px), #cfd3d5 0, transparent) center bottom 6px / 100% 1px no-repeat; }
      .box-title, .sub-title, .login-hint, .stall-section-title, .buffs-sec-title, .garden-title, .well-title,
      .quest-header, .craft-cat-hdr, .bank-pane-head-row, .notepad-hdr, .guide-tooltip-title, .atlas-hc-title { font-family: var(--narrow); color: #c4c9cb; letter-spacing: .12em;
        text-transform: uppercase; text-shadow: 0 1px 3px #000; }
      .box-title, .box-title span { color: #fff; font-size: 17px; font-weight: 400; }
      .sub-title { font-size: 13.5px; }
      .rule-fill { height: 1px; border: 0; background: linear-gradient(90deg, #8b9296, transparent); }
      .rule-fill, .rule-fill::before { color: transparent; }

      /* Buttons: black glass with pointed sides, glowing when chosen */
      .tab-btn, .ascii-btn, .mini-btn, .tag-pill, .login-submit-btn, .inv-act-btn, .garden-btn, .garden-tab, .garden-pill-btn,
      .well-btn, .well-pill, .qa-chip, .we-btn, #buddy-tabs button, .buddy-confirm button, #buddy-quick button {
        border: 1px solid transparent; border-image: var(--chevron) 50% 12 fill / 50% 10px stretch; border-radius: 0; background: none;
        color: #dfe2e3; font-family: var(--narrow); letter-spacing: .06em; text-shadow: 0 1px 2px #000; }
      .mini-btn, .inv-act-btn { border-image-source: var(--chevron-small); border-image-width: 50% 6px; } /* too small for two lines */
      .tab-btn, .ascii-btn, .tag-pill, .login-submit-btn, #buddy-quick button { font-size: 13.5px; text-transform: uppercase; }
      .tab-btn, .ascii-btn, .tag-pill, .login-submit-btn { padding: 2px 9px; }
      .tab-btn:hover, .ascii-btn:hover, .mini-btn:hover, .tag-pill:hover, .login-submit-btn:hover, .inv-act-btn:hover,
      .garden-btn:hover, .garden-tab:hover, .garden-pill-btn:hover, .well-btn:hover, .well-pill:hover, .qa-chip:hover,
      .we-btn:hover, #buddy-tabs button:hover, .buddy-confirm button:hover, #buddy-quick button:not(:disabled):hover {
        border-image-source: var(--chevron-hot); background: none; color: #fff; }
      .tab-btn.active, .tag-pill.active, .garden-tab.active, .garden-pill-btn.active, .well-pill.active, #buddy-tabs button.active {
        border-image-source: var(--chevron-on); background: none; color: #fff; text-shadow: 0 0 8px rgba(255, 255, 255, .6), 0 1px 2px #000;
        filter: drop-shadow(0 0 4px rgba(220, 232, 240, .4)); }
      button:active { filter: brightness(.8); }
      button:disabled { border-image-source: var(--chevron-off); color: #6c7377; }
      button:focus-visible, input:focus-visible, select:focus-visible { outline: 1px solid #dfe3e4; outline-offset: 1px; }

      /* Health: a bar that empties from both ends towards the middle */
      .vitals-bar { flex: none; flex-wrap: wrap; justify-content: space-between; gap: 6px 8px; padding: 10px 12px 4px;
        border: 0; background: none; }
      #player-hp { flex: 0 0 100%; box-sizing: border-box; height: 26px; padding: 0 30px; color: #fff; text-align: center;
        font: 700 14px/26px var(--narrow); letter-spacing: .08em; text-shadow: 0 0 3px #000, 0 1px 2px #000;
        background: ${barEnd(false)} left / 34px 26px no-repeat, ${barEnd(true)} right / 34px 26px no-repeat,
          linear-gradient(rgba(255, 255, 255, .28), transparent 45%, rgba(0, 0, 0, .4)) center / calc((100% - 64px) * var(--share, 1)) 14px no-repeat,
          linear-gradient(90deg, #6d120d, #c22a20 25% 75%, #6d120d) center / calc((100% - 64px) * var(--share, 1)) 14px no-repeat,
          linear-gradient(#aeb3b6, #aeb3b6) center 5px / calc(100% - 62px) 1px no-repeat,
          linear-gradient(#aeb3b6, #aeb3b6) center 20px / calc(100% - 62px) 1px no-repeat,
          linear-gradient(#08090b, #08090b) center / calc(100% - 62px) 16px no-repeat; }
      #player-hp.hp-low { filter: drop-shadow(0 0 5px #e2382b); }
      .vitals-sep { visibility: hidden; width: 0; font-size: 0; margin: 0 -8px 0 0; }
      #player-gold { color: #f0e2b8; font: 400 17px var(--narrow); letter-spacing: .06em; text-transform: uppercase; }
      .cold-pill { order: 2; margin: 0; }
      #time-pill { order: 1; margin: 0 0 0 auto; padding: 0 0 0 40px; border: 0; color: #e6e9ea; white-space: nowrap;
        font: 400 15px/34px var(--narrow); letter-spacing: .08em; background: ${etchedSun} left center / 34px no-repeat;
        filter: drop-shadow(0 0 5px rgba(255, 225, 170, .5)); }
      body.world-night #time-pill { background-image: ${etchedMoon}; filter: drop-shadow(0 0 5px rgba(150, 200, 255, .65)); }

      /* Lists and logs lie straight on the glass */
      .terminal-log, .chat-log, .inv-list, .players-list, .activity-box, .cmd-bar, .modal-body,
      .modal-search-row, .login-row { border: 0; border-radius: 0; background-color: rgba(0, 0, 0, .22); background-image: none; }
      .cmd-bar, .modal-search-row, .login-row { border-top: 1px solid rgba(205, 211, 214, .3); }
      .skills-list { padding: 5px 6px; background: ${constellations}, radial-gradient(ellipse at 30% 25%, rgba(62, 104, 150, .38), transparent 65%),
        radial-gradient(ellipse at 80% 85%, rgba(96, 76, 150, .3), transparent 60%), rgba(4, 7, 13, .6); }
      .terminal-log, .chat-log { color: #d5d9da; }
      input, select, textarea { color: #f0f2f2; caret-color: #fff; accent-color: #8fa3b0; }
      input::placeholder { color: #7d8488; }
      select, select option { background-color: #0c0f12; }
      .prompt-glyph { color: #fff; }

      .skill-row > .skill-top > span:first-child, .equip-slot { font-family: var(--narrow); letter-spacing: .08em; text-transform: uppercase; }
      .skill-lvl { color: #fff; }
      .skill-bar, .activity-bar { color: #8fb6d6; }
      .skill-row, .inv-row, .equip-row, .player-row, .online-row { border-color: rgba(205, 211, 214, .14); }
      .skill-row:hover, .inv-row:hover, .player-row:hover, .bank-row-v2:hover, .craft-row-v2:hover, .clickable-row:hover, .buddy-marked {
        background: linear-gradient(90deg, rgba(214, 224, 230, .3), rgba(214, 224, 230, .03)); }
      .equip-item:not(.muted) { color: #9cc7e8; }
      .buff-pill, .status-pill, .spark-pill { border-color: #596065; border-radius: 0; background-color: rgba(0, 0, 0, .4); }

      .quest-card, .trade-col, .bank-pane-v2, .bank-unified-bar, .craft-station-bar, .garden-auto-box, .garden-plot-soil, .guide-tooltip, .patch-section {
        border: 1px solid rgba(205, 211, 214, .24); border-radius: 0; background-color: rgba(10, 13, 16, .8); }
      .guide-tooltip { background-color: #0a0d10; }
      .ascii-table th { color: #fff; border-color: #596065; font-family: var(--narrow); letter-spacing: .1em; }
      .ascii-table td { border-color: rgba(205, 211, 214, .14); }

      /* The game's notepad */
      .notepad-panel { border: 1px solid #8b9296; background: rgba(9, 11, 14, .94);
        box-shadow: 0 0 0 3px #080a0d, 0 0 0 4px #4a5156, 0 6px 18px #000; }
      .notepad-text, .notepad-text:focus { background: rgba(0, 0, 0, .25); color: #dcdfe0; }

      /* World map: washed out, like an old chart under snow */
      .wmap-bg-canvas { filter: saturate(.45) brightness(.95) contrast(1.05); }
      body.world-night:not(.opt-no-tint) .wmap-bg-canvas { filter: saturate(.45) hue-rotate(14deg) brightness(.78); }
      .wmap-route-line { stroke: #f0f2f2; }

      /* Buddy's menu, dialogs and bar, whose colours are fixed */
      .actx, .actx-sub, .ctx-menu, .ctx-menu .actx-sub, .buddy-confirm { border: 1px solid #8b9296; background: rgba(8, 10, 13, .96); color: var(--text);
        box-shadow: 0 0 0 3px #080a0d, 0 0 0 4px #4a5156, 0 6px 18px #000; }
      .actx-title, .ctx-hdr { color: #fff; font-family: var(--narrow); font-size: 15px; letter-spacing: .1em; text-transform: uppercase; border-color: #596065; }
      .actx button:not(:disabled):hover, .actx button:focus, .actx-row.open > button, .ctx-item:not(:disabled):hover { color: #fff;
        background: linear-gradient(90deg, rgba(214, 224, 230, .34), rgba(214, 224, 230, .06)); }
      .actx button:disabled, .ctx-menu .ctx-item:disabled { color: #6c7377; }
      .buddy-confirm label { color: var(--muted); }
      .buddy-confirm .yes { color: #ff9c8d; }
      .buddy-amount input { border-color: #596065; background: #07090b; color: #f0f2f2; }

      .buddy-pill { --pill: #aab1b5; border-radius: 0; background-color: rgba(0, 0, 0, .4); font-family: var(--narrow); letter-spacing: .06em; }
      .buddy-pill[aria-pressed="true"] { background-color: #aab1b5; }
      #buddy-options .choices label:has(:checked) { border-color: #eef1f2; background: rgba(214, 224, 230, .2); }
      #buddy-item-line { border-color: rgba(205, 211, 214, .4); background-color: #0d1013; }
      #buddy-quick { border: 13px solid transparent; border-image: var(--knot) 28 / 26px stretch; outline: 0;
        background: var(--glass) border-box; box-shadow: 0 4px 24px rgba(0, 0, 0, .6); }
      #buddy-quick button:disabled { border: 1px solid transparent; background: none; color: #858c90; }
      #buddy-quick button.stop, #buddy-quick button.qa-combat { color: #ffb0a5; }
      #buddy-quick button.shop { color: #f0d79c; }
      /* Events: the same glass, in gold. !important as Buddy fills this one in on phones. */
      #buddy-quick button.qa-grab { border-image: var(--chevron-gold) 50% 12 fill / 50% 10px stretch !important; background: none !important;
        color: #ffd45c !important; text-shadow: 0 0 8px rgba(255, 212, 92, .5), 0 1px 2px #000 !important; filter: drop-shadow(0 0 5px rgba(255, 200, 61, .55)); }
      #buddy-quick button.teleport { color: #ab6cf7; }
      #buddy-quick .pad .teleport { font-size: 12px; letter-spacing: 0; } /* clear of the points */
      #buddy-quick button.qa-npc { color: #b3dcf5; }
      #buddy-quick button .level, #buddy-quick button .count { color: #b9bfc2; }
      #buddy-quick button .players { color: #b3dcf5; }

      @media (max-width: 980px) {
        .panel, .modal-box, .login-box, #buddy-quick { border-width: 8px; border-image-width: 18px; }
        /* Buddy's phone layout: the buffs on the sun's line */
        .buddy-phone { --buddy-font: var(--narrow); }
        #buddy-play h2, #buddy-activity b { font-size: 16px; }
        #buddy-top .vitals-bar { padding-bottom: 8px; }
        #buddy-buffs { position: absolute; top: 42px; left: 12px; gap: 6px; padding: 0; }
        #buddy-quick .pad button { font-size: 11.5px; letter-spacing: 0; }
        #buddy-quick .pad .north, #buddy-quick .pad .teleport { font-size: 10.5px; }
      }`,
    start: followVitals,
  };

  // ===== Punky: red outlines, cut corners and cyan readouts, in front of a neon city =====

  // The view behind the game: three rows of towers in smog. At night, the lights come on.
  const city = (night) => {
    const random = seeded(77);
    const between = (from, to) => from + random() * (to - from);
    // A row of towers side by side, some with a narrower top and a mast.
    const row = (top, low, narrow, wide) => {
      const towers = [];
      for (let x = -20; x < 1620;) {
        const w = Math.round(between(narrow, wide));
        towers.push({ x: Math.round(x), w, y: Math.round(between(top, low)), step: random() < 0.55, mast: random() < 0.4 });
        x += w + between(-6, 14);
      }
      return towers;
    };
    const rows = [row(250, 470, 45, 100), row(330, 620, 70, 140), row(520, 780, 110, 210)];
    const outline = ({ x, w, y, step, mast }) => {
      const cut = Math.round(w * 0.2);
      return `M${x} 900V${y}${step ? `h${cut}v-46h${w - cut * 2}v46h${cut}` : `h${w - cut}l${cut} ${cut}`}V900Z`
        + (mast ? `M${x + (w >> 1)} ${y}v-${step ? 100 : 60}h3v${step ? 100 : 60}z` : '');
    };
    // Lit windows, as a tile that repeats over a whole row.
    const windows = (id, size, share, colors) => `<pattern id="${id}" width="${size * 12}" height="${size * 16}" patternUnits="userSpaceOnUse">${
      Array.from({ length: 192 }, (_, i) => (random() < share
        ? `<rect x="${(i % 12) * size}" y="${Math.floor(i / 12) * size}" width="${(size * 0.6).toFixed(1)}" height="${(size * 0.35).toFixed(1)}" fill="${colors[Math.floor(random() * colors.length)]}" opacity="${between(0.35, 1).toFixed(2)}"/>`
        : '')).join('')}</pattern>`;
    // Signs hang on the nearer towers.
    const signs = [...rows[1], ...rows[2]].filter(() => random() < 0.62).map(({ x, w, y }) => {
      const color = ['#ff2e63', '#5ef6ff', '#fcee0a', '#ff5a3c', '#c04dff'][Math.floor(random() * 5)];
      const tall = random() < 0.65;
      const [sw, sh] = tall ? [10, between(60, 130)] : [w * 0.55, 16];
      const left = x + (tall ? w * 0.72 : w * 0.2);
      const at = y + between(50, 110);
      const bars = tall
        ? Array.from({ length: Math.floor(sh / 14) }, (_, i) => `<path d="M${left.toFixed()} ${(at + i * 14).toFixed()}h${sw}v${random() < 0.5 ? 9 : 5}h-${sw}z"/>`).join('')
        : `<path d="M${left.toFixed()} ${at.toFixed()}h${sw.toFixed()}v3h-${sw.toFixed()}zm0 7h${(sw * 0.6).toFixed()}v8h-${(sw * 0.6).toFixed()}z"/>`;
      return `<g fill="${color}">${bars}</g>`;
    }).join('');
    const traffic = Array.from({ length: 26 }, () => {
      const x = between(0, 1600);
      const y = between(300, 640);
      return `<path d="M${x.toFixed()} ${y.toFixed()}l${between(14, 44).toFixed()} ${between(-3, 3).toFixed()}" stroke="${random() < 0.5 ? '#ff5148' : '#ffe9b0'}"/>`;
    }).join('');
    const [skyTop, skyMiddle, skyLow, far, middle, near, smog] = night
      ? ['#05040c', '#1b0d2b', '#5a1740', '#1d1230', '#120b20', '#090611', '#a01f50']
      : ['#2b2a33', '#6b4a45', '#c97a4c', '#6e4a48', '#40302f', '#1f191c', '#d08850'];
    const layer = (towers, color, tile, lights, haze) => {
      const path = towers.map(outline).join('');
      return `<path d="${path}" fill="${color}"/><path d="${path}" fill="url(#${tile})" opacity="${lights}"/>
        <rect y="250" width="1600" height="650" fill="url(#smog)" opacity="${haze}"/>`;
    };
    return svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${skyTop}"/><stop offset=".4" stop-color="${skyMiddle}"/><stop offset=".8" stop-color="${skyLow}"/></linearGradient>
      <linearGradient id="smog" x2="0" y2="1"><stop stop-color="${smog}" stop-opacity="0"/><stop offset="1" stop-color="${smog}"/></linearGradient>
      <filter id="glow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="9"/></filter>
      ${windows('w1', 6, 0.3, ['#ffc78a', '#ff8fa8', '#8fe9ff'])}${windows('w2', 9, 0.24, ['#ffd9a0', '#5ef6ff', '#ff7a90'])}${windows('w3', 14, 0.13, ['#ffe3b0', '#5ef6ff', '#fcee0a'])}
      <rect width="1600" height="900" fill="url(#sky)"/>
      ${night ? '' : '<circle cx="1130" cy="330" r="95" fill="#ffd9a0" opacity=".5" filter="url(#glow)"/>'}
      ${layer(rows[0], far, 'w1', night ? 0.75 : 0.2, night ? 0.5 : 0.75)}
      ${layer(rows[1], middle, 'w2', night ? 0.85 : 0.25, night ? 0.35 : 0.5)}
      <g fill="none" stroke-width="2" opacity="${night ? 0.9 : 0.35}">${traffic}</g>
      ${layer(rows[2], near, 'w3', night ? 0.8 : 0.3, night ? 0.12 : 0.15)}
      ${night ? `<g filter="url(#glow)">${signs}${signs}</g>` : ''}<g opacity="${night ? 0.95 : 0.45}">${signs}</g>
    </svg>`);
  };

  // Outlined plates with two corners cut off. border-image draws the inside too ("fill"), so nothing pokes out of the cuts.
  const plate = (line, fill, extra = '') => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80">
      <path d="M.5 .5H79.500V60.500L60.500 79.500H.500Z" fill="${fill}" stroke="${line}"/>${extra}</svg>`);
  const panelPlate = (fill) => plate('#d8433d', fill, `<path d="M0 0H26V3H3V26H0Z" fill="#ff5a50"/><path d="M80 66V80H66Z" fill="#ff5a50"/>
      <path d="M5 70h2v6H5zM9 70h1v6H9zM12 70h3v6h-3zM17 70h1v6h-1zM20 70h2v6h-2z" fill="#d8433d" fill-opacity=".8"/>`);

  // Sun and moon, sliced like a bad signal.
  const slices = '<clipPath id="s"><path d="M-20 -20H20V2H-20ZM-20 4H20V7.500H-20ZM-20 10H20V12.500H-20ZM-20 15.500H20V17H-20Z"/></clipPath>';
  const neonSun = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 40 40">${slices}
      <linearGradient id="g" x2="0" y2="1"><stop stop-color="#fcee0a"/><stop offset="1" stop-color="#ff3d5a"/></linearGradient>
      <circle r="17" fill="url(#g)" clip-path="url(#s)"/></svg>`);
  const neonMoon = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 40 40">${slices}
      <linearGradient id="g" x2="0" y2="1"><stop stop-color="#b8fbff"/><stop offset="1" stop-color="#4c7dff"/></linearGradient>
      <path d="M5 -16.500A17 17 0 1 0 16.500 6A14 14 0 1 1 5 -16.500Z" fill="url(#g)" clip-path="url(#s)"/></svg>`);

  // Rajdhani (c) 2014 Indian Type Foundry, github.com/itfoundry/rajdhani, under the SIL Open Font
  // License 1.1 (openfontlicense.org). Cut down and prepared like the ones above.
  const TECH_FONT = 'data:font/woff2;base64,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';
  const TECH_FONT_BOLD = 'data:font/woff2;base64,d09GMgABAAAAACBkAA4AAAAAWfAAACANAAEzdQAAAAAAAAAAAAAAAAAAAAAAAAAAGhYbEBwaBmAAgVwRCAqBnXT+TwE2AiQDhWQLgnQABCAFhxIHIBviR0VGho0DAGneOURRN/ckc/D/JblDLL+CbVAoCBZVudRQQRiRqdF7GhOILpZldJM/VN5H80zGk4LrdOevVZaDC0eTb+IjNPZJLg/Ffu3t3oFH02ZaEkOVSIJQLFSN7UoiZPNm6e8RzdmmhAayFyM7lxBobjEJGjQJEEgClAiSIBXECoEApVT8i1f+K56WGm3/Sd+E9h/6orxK37RibzZvTn1pY2m+JbxxkhGRKFVblb3tMyVX+yrz1lOAPjDH+fTuHyR2bbtAAww4wp7xc1sbXN3mGUfYdx9ifjVUQSzJAOj/APDeZsUmbcE3S6Y5guWkYv60VxtwQWD2/Os01y/7wE7pgGC7YbtO17kdu3VZIn1LP///yBiU40O2j8hf+sqTdLKf4gOiIjkpUS6FpAgj0Ai8A484dxjG2ljTsWoDHmrj2a9tr76HMgcWhmAFBAjMG7PtV4+xSR2vP+pEaIl0ownIoGDUxMMzDUdxf/aLVfh9sijhHR2vakIBrh65HV/5FH8ob1JAdvWMOJRm2tTZMGHLA+7sWRzoBHpq/E41DSQqYyjgmqLJIcjcWk0CPOQpb9OZ7+X/nmtQ+MSWWGqTSVPOecijpj3p/0ZoMA2n0VEoqqjBqKmo8igSxf8HmWOpeiedcc79HvW4J12ck1Ol35S6qy/oX4YXzZrxpPOmPe6Rn3ji/e+hlysF7eonP37yHeLZjhN4VSRox4BPHNgPTO26uYugZAySCq41Hv+TvrLOOwnziJ8XQiEGhTSiQG4GLk7I1ZFHzdK4492w7pCjykeZIKrfDeCz7JHOujrxHOw8GuCHUA7l6Bcgm/dsP/Zud45T7/fuv7aCk0eU+C4EqJrOv7bqjayT6lqIWhSWm2s4eaF3yXRO7pfbfcTO9kHcWoy6CL7T2rS/W3n3LWYQJ70UZl5VNghSAu6baiFn66Or3bRfa5zizDG7eH0BxkfAuar7cKUKaoNkZHeciHdnYKBFARegzj7v/sl+GtX2gX1BJwPSV+saouqAgRoF3GLRhkMJV9wCCFlw9SxOBwy0OBDvqoo7Tt8k0wKLAUBcoyZ2kVxMS6P2F5ESnAbtyq7tlh6dKsvcCpA2r4DdUXOMubfmG/MkrOKwAfp3ffAjWrlqOJsblEEFUXjCUo2xsLJ/hvgY0x6zgXMlwbpEUpXnSlZI0eiiKCzGybjNTGQNYCy4bXEXpndKjcE3G34Bqb9wWM3MjgE33OGk5ZdRrMffr/85iUGIwEPYR2pANidk2P4d499u4T+s588ZNyG61A4Yqcv/9V+kawz7HNsrWO155TTa5F97v4jNMKbK48fFqKWO9tNSJ+5+Vz7BBQmgOoMq2OmOa0QLoOCU5ipuIWrqBSJLbqLlqiLFNunTy5d4Nd0928wuCwpvoV+KjzuJfTr1BXwZf50uHWjku91m00v3L6Rq6Sui4vfXk66dH4ap0HxmJWICyjEUBL/oJbrtqDZW3g+OWKZUF6IQasUCUJLIkLCa5s0lXZmXhg1I7SDsq/zT8skhUGnnXyMaIKcmS4bh8kiQuPrGsygEqcm5os+EjpaXUUypNqhevQBt0h6/VBWnEX+U8wkR/iQ7SDvEkrRSgPEBXOmmi+nLxFIhGtPBThIvLwf28kGyiX5hVXqF3cLpIQl8NLvw2TWzzsF0qmyd6wDMIoWx8TpAaaKhLVg72ZTGXNVkuZ3iRPEyaWnRs2thrFb6gHWSOMyw3Xx149UmzjlEWg99i/HgwH0biYvJlkF04AMPes08GVRhXlnKc5OotZYdCV41nzLFENFaCTxUeDHYJTpRzK/2U+Xbn9/0SA23Gkd5JF+Q/SQ7BMSgEtDywc2QBd39Ia4FcawBzItrXiB4URFLhgUBAWUEdbEIgRO1LKOT+wxqfNg9qEJOC0dbg36akxDl7LZijhFQMYQo7z9y36ZJIFFKFg2hORX9ebXJMpYeXlXniqmQmEopCgTyD13HGgIVyjGwA09RRwOmCKDeYwismwZiHwxOfHVgFo3p27mJGtnFijIBRfeM+f3oGDA650bDGdkylqlW7xKLEzJhhfCTjjbkemgFKbZcHBGwwtAQbxZUDsJOm3C31RmRhIHSsvE/epIEkeuUzxkvI7LewwRbUc/SHMeIP74EeIFCVooJ0DDA8QxZHoj873hcs9ErR9jxgKIfvQBMejWChMsIKJtb6vss3jUPVxhx45mMIPKAnsl2c1jWUdVSgSnaMpTgyGQWzkEp6Ch96+8nO4w9vWkklGhQKyCu6rzjA1VnEMLDNop86GOkX/y1BAGtCfT3+W6eR2JTaBwnvGaD3hPHv9QPI5Luoh9zSqBn5kJ9VvwA3Ti09Ul+yKHhSNgndacSDoyTHV+TBdozkhIYuezAA+yHL46QGFbcT7//HJDuQvkRYTNHRMmgugGtLKJjZ5Wx204kQuMfw+geT+yf5yx82i5D6EOYWj3x6RqmLLPrs9/fCHujjPAsf031dn2vHEps8A80A1M5iMSWHpiyLifI+MUfnIX+N/3/gfWd0ef9aMf2j9QNCm/1ljdHsJ2tBPeycYPggWcoYJt/oY7cj3q4Sm4opVhN5sKTpRF9vIe+EJW6YwFqfImkU8b/eY9KSHu2dc9uVJd1X2Z1zzd7gN1xUbyfDHZnD0tTYkrspn7OBK+Vr4VN5rix4FoL13vKm8DMtCJuyd+njHCf8wGS9V5Ova+MPqRcpU9Klb1TzHV7r+Wec+oCoXVyMakQsHs5iRPpjmzO6XWpHUiGgu7S8M0WSBLQep+LkbtxO05pHbE9iN0HBF3p4GnEqh9t7qP1cy9VSUwsUq2BlVU39GFdEhHTAFPKSGEPNQk1mzabvomvyZaWpHVB6hJEm2PXrMEuWqWNwmBt/966S63WQGdqOOAo795X99wN96i252R09zQ6BIW38TSHvnJJ6twKq0QnaXyi7X2pAnTDbu51PaG4PJOT0n6ftQtcwY+c9BgPgPv4emTkBbczIj6fi4TZjE9FPLSw8Z+c7nC0mWYtlOtIq87aKtdnCI2sZpoflxXMQzDSWWnWZqVgEDaidmslaG5Gd8WwYmYgnd2FipMVlVI0H0EvlToleHuZjV34wDkj6ISWmYGB1YApIiPHcZKaV8cUGy6rm6JvhUnr6w75JUZ07kgnzVm49mg3S3l3/eF2+WNt5roH1ulSqZHfOnvX+P6NUbFYz2y6NwZkCJ8sQ3FCxprV7fXBRMebeAmMzOl2JRmXNvJCRXLzzFyjN0MwszE7QfpNZHTRZycMSqY5pm9Hvq1zIM0ONbb7hDdNaGRQ0+TuVAG4YS2d6aE9AsXno2YheFp0lpKMtgHZBcN6jJd9ssH2nPjs+gTbYHq2v9njdeSSle1jO0m8aq4haKVg8DywA6XObT2NiazN64veyPH1BcJlvXpjxXo3O2Syh5jFMNg9i8dVTlhkYsYlO7O36m5gRKe2uGl+o7PxYHP9dd5Mbg4ShL4cE2d5RRlvVyVjpz8foBH4p1PdeOYfVfUtzE9kpCEzpGZkMg9i7An89OPx7Os2EXYZWWrdI+tqqZSbPxrCNnl4o5dMOolDwRjgBeZyKCS5DU/IrIZNkhl9miTm0lN9CpnD01O3Tv2RHelinm9wCsa/ldV0lSD9FVsWmriVe8zs6sQfSOyPfiri2YgvxgYzNdMSjyT2Sk8pLvMvZygsHRaU+s4RgAaAI7EBzfkGnlaeI9fyDI4Q/4qRqPVAagm7lojvjlomJHJWdSEcbCQ8+CnT/lOrUNtvBHQsaY46VkNYHZC+0FXaoHyFK3TlcjDISXSsOVYOvQHoDNZDAFYPN8nyFOZOuUpX9DR/qGz51AvFNOnffJvA6qy2yQFcAILoS7GxMdfiJMGXtPKOwLyTKzqjHE6nTeAA0AM45hVX1Fgfaf2rcTTuDQ1hP4qo6ggo2G1ujrZXu8rm2QBlXlawN6GGNo9VAA9q4Ga+Rad1pTemu7S69DZZ20aEg53YGhAtgII8g1r5zJBWMcBV3PcofRWHZRmKgWu1A+iznvj4mu7NfZrIBG5uYY/B4aqy56Zprb82F2LbEmd5mOF9Hs6CC1jKrVMFLPByopiHvvscWBPA4KlnzDpBl/K+R07dhdqelsnDFRuSYSHks5sK0I9xfq4Bx0AND68WZge2MX61ze7+5P4Wd60fbgvMFq5G8dXZQXJejXVUHhSGrMS82lbQ+rbz8Ep0sD1QTtKIPDBWFVPvLpl34tXzEv7yG5VRiZG7RmyqmAcu7/hz5s/y5LkRzYRqY9xbvb/ZlC/udSkqBv0r8ysQ/eCi9KCSdT19LXFVyDEwLvKKshWK8W1KpU6p3DauUGQ3EuNbty1DZ3baQ5pNrZ2MjHxPSJ0c/YVnq09mt2LfkutBXkdg3bboBptygKuYfISrHA6qFfumdgBd9+iol6ZSWV+tx9PqcFU5DNvRWu0up93wGiL2zUrZj4uyPdJygDpmHFcD/NCUVYK+bcgRPHHk+QQ1NxcWQb0cLXws3P4IsVai2bH2h588fkEkvQFgAegA9MnK9LA5LvmakBIMhhII8dVtkOa0K+3SJekGGko7R0UP05TrQup7JR1AzyLD1xkntfyv7QCNf8jSZTHqPS8u383IlsuKZOtLCClSkJJGZhxJLcmqKUkVEAPAEgArwO29vKL4I0d6MiS1uVISqDlyzscl00+4RfGz6Konh/qoma644g7q9XiaZWn0NQAzgWnOR4vGcVzBXgk0VR/oLn3nzysACwHqAZzk7Wfe6kdXu030MJdEJ6jJR5M4RARbEE+oBYh/R1cNuMuddlvSEmOoUdWQYHPayt0Op82WkBxhfLkguFFjc9rRt5UDY9RHc6iX2jhvd+W7LJgJe7FO9LEE7XURB9MkOnO57SWKNbQHK2HX6s8Ya8kDTxBd+6VQGZloT7RHBBvZVSvX3MNlcvfwVdegpR+sF3lFmUXWCzHPG1ZAlocLFWsenbuKNQZHEB4QiehOHi3tVQE4AELCavdt/EM9n5sLC+KmKDSBKNru030yxKkvFmUeRClHbxlnc8p0uTOVi5a4Tjqbl1Y9CqAGeKTvri3uJ9pHti97vaa33fFGbllpbm5IZzCfv6rMYLVbdbZyV9F9LIiZtoZWhtFTLy3mvNTPjIYbg5wTta2KkWATX9kZ1IjXhIR4njuPGjI+GlhM9706aK6zL2yOy+U+Du/B+CAWytvpJ1wMN0eXYTyCN3XUAdzkumqcy65c+Uuq3o4W/QWo1NMnD+yxVzvtySzrBDaO+qiJo3NSqY8zufQ4Fpwsm9w5D815PNSiUerBeDfeVFsH8DsBMdyl/w5oohig9SDFBExA3mbwIGbOAQrAObA9+DZJonMua38+eKXkCFNSxC56H5DFzY64e56qC75ASb3UCNiIpuVjrA8w5QGF4u5+hVwUG17BzBTGVwBGPtVljKcYfBnQ8546cyZqGXQCeS0UfANJrwdwAdTugs77Akz9QhfMW9128PPnVc3YunZm/rtlXTvEpRGPHvolr/QcoOOl66bhF8y8S1gToCuD+8ZA5cN/wm+zV8md8qplDv4lZo2o8tLkfrGts3G+u1GDpqrOa5eB55V1/AGA9b2WsntfWsFfAeiGp7j05cXvdj3Xe/oQosRMfkmKNN4V3cTgGRCWuamXcy7X1o3xIxj9Memt+uB2acijBb0hxOsV5lV483vKJqZ/Ta/ba1x2+/LaSL778zFVRdDv1pYPixj8Oggrm+knajt3iTZjfC9GKZOkIOcXEH0pNjnmWhyz4LrZv1xqViXZ8yImi7U6WOgjePD8mEuxMYvLkyvmO+cbe6cmWfXhK+zxa6IAJwu/YtzfarpOa7Sfwb8C2jroZMlrfUd6ONNXKae8QH3c/ydV7wGKh0DrrW4PqSfajiv88/+qltQHW7zVJsTtYCPdtZHKDgU/56qg4UZYUJ+cNt0MyL7ir+hQRnXVRJI7IbLuPf6i97RoW4twQ7Y3bX9E1kZhY/BA/Qf8pR/sY5uFd2UdDPemlm7ArbCi+UN+y4dDSOMC+ODxLdk7At3SgZbbgqbbrTK3cHvp41s+APSLPuzNgFH+DQArQAuBavV3f3Ty/yNyq4JsBqQZtAcNc5WTj3AVA0qb/PPtQXTWBIA0zEQwOA0APdGdBC6wZCegrZ021enV324JlS2ShW4pi59W2WR76x4ma+xF9b0LgVW9oZ+nikXfG4zSe8sbli3GLfJTCbWn0WWlZGT6rrk/sPAesE6AML5vneX8q5ipp156bygSZUZPe9qpj95P10g0W1/Hm2r3lznjK75vPUdJyIW7+7kJaH2tGY8z+8nFcckQ3cK90Ni91MdtAXQ7zma3KmVL2uK4dT7+14SQVo6h/zarWQM01Q98diaOuzZsBvibwSzno3PAFuJxfsg4xin0MI0PD5uC0Y1/y5lxbAYox7gvsVejDzNJAGZmjElisNxRWeXIYdZgM5Ao6qYijC6zYbGpJ8VY6pq9usr+NNU9naM+zsr3rbecf1SWLvvp4cjJ2Nf4mu+y0olJS8DzKaA+Gmm2JgPSVdUQUkPktdrnlvAekGqA90RjuNomGf1dUS/PD9VINO+9W0nd/kIW/dvEbHQPf8LfdrXumKha9sOGTZ/vvGP1e5On/mUgaV50dhByU98r5+pP3BkVWtPAVS1IkFqMGxRQLw0225IiFjjWmyOj6oS6NpC6VxmeZul7u9PpFH0wlB7C4Q0OoxNjLiBLq+nEVTvDR0y/JtJegJ10NdusyHFhrtNOiLS0exQdGVxK9ifn+Kt4kvBZ9/JEEjAz4yfMZrsG0B+zBArwGubuVLW/cqQ5M+7vZEup0XF3UzA+h+2pwf7s2Vadzpsyiow7Y5kxxgwQi3FDptMbMGOfpWvZGfwZd4HGovdhcFRX2b/B6EaYhFCUEi6qAThfLS8/ov/WEq1rtaBqtRZqwbnxnQzFZnBteMeJ/PrlppZ3tfJGliS6AiyuSFILWhMAGg0aiU0rST/R6isCdBWRaGub6tGN1zd+u49tV7bmHeRnHmyV7z/V86u/veN6SZdwGQznHeLnHWpFW+8pIGwRSyD/2Ycy5M6BaSfUEZOrj+/s04Iz2Lz2B6hc7ELfhoXHvBvKfwXYQgALgJ7+/JyAPzf8HBYBujwYQCAZiB/nppviZlVvVWyibs5vrIUB+yfbMuKBLWIhPqNtEh3z1AGb8J6/ZgKLXv6ibUEWG0sNm7Wgr/aAAC4/HPip3XRTxVvvOjZRt9rP1CzBAVTHG1PrX/cXi3MlF832Yc6MWibSqS6I0eQXtYSsZUktgfXypQU/GRfkq+YXx/6WrFkk3ZReOFIvzSdkoaDEUW2dtjqqSwQ2QvLlcnuyaJvQTNjt7yxt3M4SM7D5ZXI01Z5CWD2Q+wH0LAhiCyqTAWuQvOU7mc9Ig2vYhIJOUUXYHLe5x6NlPcawI3KU6wIY3q5QRCsVo4KproFWFPX+NMx2B6ZHdDF8j6ha2MUO9/xkFHlF0et095RgBGly2zCgCc/3AIkAmnUce1iUlRjxlEdPoz81S2OS8N1fu89jIjlMujvGFVRPeu4rqLSUnyYdmI5PxHKSvVn6g7Nd9xmripG2spYQB5HXgfDOkMEngH7aEyoSZYhF4nBJpH+EJHyEdorwjywTl1EzROIF6aPaOQfST2n3y3sbkW+QRy2I7IpcEKWvjLMtukJj7vbcEtGdHggd2p+FHxvd1z+9QRIHBrfS6GM4S6Zrs5Ld098ntfkEoT8WqVPVGIcKXWPH8GpGl5EUrS5dOq0SiqxjkI7bsYBZpRjipuhuzscNUS+3mx6+P/mIpjBhKqFQcyQpNXEqMRWJK18ANhHgBYBEFl36Ny81tSk5NU9xD9ukmLouGhNli7c5YvFqcTbSkON85ChJMoZHvzliXvebVrqduF6hyFQqxL9FmalAQ7MtwsU1FQ33yvJhX2LtHsTTA8RpS/PyFhY6dYb/IS0C0AP4Y8bEYH9AZ9fPmu/g1siFZUGWeg1uxwQvw2EhSvE8iTIkOOiDN+PtJvSJOwufGd3fb4A4yYbp/f2jZ3CWLLHd2m5N+D4ulEdDD95aD6ROzq4l8jrSN1IEaF3wd+6K0CC65CGkfbZQerSa32HNZE9i7b7nnx0IGpenm1rw4mXlDfdKCoku9izwORPxD+fws3pRGWekRp1IJ+k2dKwTG8Xr8jq6xXz/jH0/U2KNEaQLYjBm2KVi377wEluUSBgrFAlZTwCj2js2A1Vk/Ye1RF4ul9eB8M6QxRwf28kfX+rFnMzMAm1mTvAlZYHq0mdSkVeskmwTSUU+iUrsXX/t6fbuW8KOkJp9ip2zy/c4KQbofTitZ+DqbQV/E4s+9A5Mv1o7bw1/YVlQZHhCEl6G5cwyHB6iFPlJlCGqoA++2ETHLw9S2DwIg1vc9+xAVSV97jsgNd7ACbWnhEUmetx2jKGjRs5Y1i4PGHKP5U7r3SaQdgQt5r4Zpu7Ms0aVE8IW/24Q6JzNCgmLVGuQ/j7a/FvP6pkyGSbMldpzmbkje7WH4Ns+mmsf8C6MrQBaACvGO/EOT1gFfsZYxYwzLaCadRvg97kr85eZYmsMFsaAWPpIj2+O7Ixj8A2wVLZoaPnMeBdOt/wFwpYtr3GOe9GgycUnrDgqjfMtj3qf3s3wXR5ObU++CXcvxkoLxR2FWx7sYOdubcTnoViclR3GllYJmrop4aO2tv5/cwr9P2pL802JF90sPa2OUChBaM4XhkG4ybX5RwQX4x34oSfeTrxv09qCHYKnQ+z45MdvFab8MCN8PLacep8r//apgMdiQBJlPTs8datZLMzhzXkzLq+ySbCmImiEPRjsfJrw4GPP6kQ+DPLM8HO3UXtbYMsHSMieExSGVBBO7/a8ItPMuvRHt/LpYRp3yjJrHJNb5yBT2zBTxY9k/GlZFYNbAClXSMIucSncKzSHm+Lm7sir+ylrcm+Jy5FRaWFHYgqSUr1n9Mw4NgLE0jkuXlegZNbgQkB5BpPDMNganYZBtSJx9r3LvbKCvTGomWWwGesMn3k5JsCTOLQ1WqAVxAgZDD1i31BEibXgfY0EKjyS1d/siSopB9ysNZWOzYuVlYNjfXPaPPQPpL5TLb0gkUouSNUyn0Qmn9QDpqTU3LQkU0pabip65nEx9dHpuahlrzvHA7qltpryMnzkTI8gQMSdV08m9IzjDd9/X5sYW6sMA/zAHG5Mu/2SIugFLh3jIUbRloAZV/QcDQy/FBUa/Q1q33k1IMShTof4DZaP6bj6WqmCXnxzvvgsYX0UZjBKj1Y01JSJrbnacEKwf/BsM/aVvbnnnllGu+4y6PqivKYL5K6lwc/rDpbY+zlM3Wi4Ivaag8NR1XccLJtCc/NjEDhcANssdWX5dGgm0F7Q7vELUq4Acf754CjpXz7+0Liz3lH4yY13j81ZCzZFNB3TyBZXmET3fffsFbuxvuNpKN30Qla0Kzq0SFdCvTSGetHI1mgGxwi0Aswulaoji63VJRCouIEWD0aXqAxXLywRCeWGJ3sSak+LDOcZZaGrDydfkxRkyC2ns+RuusyZBzt3txuVPvL+mJJ7wXgPVx4CGK0+czyVQAJLUkf/5OPbgk8bQXBaAswdToWBzpBKNPT+Iph7ttfZz/vUs9f//bJ9W+QWbXH4fDeu//d/0749Inb9xMTdcSnUO/nquqMTZ2PBgSjaUNjobWmZ4azFIXSG29NB5Sxxos8wwUC3wFtNUiC5zXknZ3cd6TjnLDZOgnSz5/MnO67eNPzbc1KWyD7Ljar+IV+frUXoPaZ281BlcG756PcbF7GHBAEbz0IQwRK1KCa15kNtIAhQ5Fl1RJe2tRMHkZcIKSFoX6+a61UuYmR3f7neEF4VHhZRFG4Ic8oDwquYE535J5n3p6DB8b52B65I3L6p2+dHNw4cUKX/GQa2XiFunwX/QbwcWDb8P8l+IS03ngDzvOX/SIDnh7QvW+oTe/XadVJY41PItzSbRDUhIomkvpOWWzRPiTFNwu3D3SW2DBaviTZbrF78MC6lDO0UXhtt7r+iWiDMv2gS0foAeWoZiCT4SbfjlM6cWYpj8Q5u3mU5aShLYEyVrOIY4wuLn7VCmFCwKmbJQLQkhJ9p4w+8UIpjx0BQWubIL8IVC5Hik5jcoL9XXDoxJDklOH8MnpsCgnsRi+j9X5IDtuklmc2nSSzLI3onjdefpM0UCSSFZfE7Pb/XTH9j0VFbabzCf/0lmqBLX63HRdjEPwek+Z6gpoFvYP0Q8RmcOgp+ULqQJIXyz7mfJg1+NThKvlcSl+k9IaOL8n2RxkvyrJPheh7fh414OYVL400xCmW5SnLuMpHyduqICOSF0jKg4foFEBtKor8+MhOALmQGqkqTdGCVaFeLf47kZEthDNrP4kD8Wham8Xtdgfv6zXy/1VfxNw3oQ+ZbijMAAKNW8yMkiWx9MbeLba3tw3lRRY2WW4NoeBBOlfN/dRhcPVqvdn547T7IBYQN55EyOnyeAAeG+0nh2HB/N70xfD6Vs8NFMRcfvX/EtP2hSK8+a/XrtEyHAZRYWsRBSSOFVLRQSvVo1alJD4rTWn3aUCx6rXRJ9ltLgMd3QtzeJAUI8lUH1vb2dW1SC17VE1fZ5F79HbWdhW3c7VKpSWywLl17p8Wh84poNunVbf0rPOllzNKkyqtGcArEHYPJgRb3yKrxh0vKytZ5mrraXHH7mt7d2ZxmhQyceSuZk06n0QEQ73VeOUA68pfFpKvIaaqktZpuQbMQ2i8xzcaE4q4ZKcKarqnpgmlOd9PAJuFC+9itbauahNVuiwWhTkbqilaFmOEqILTj1bdIfxtDjjBL3IJxT8Jtb6i0VeKXwjxph8+cqlJr1hx9ig1gtxKBRMOGwFsrZciGR6xoU660U4Rkc7eDtrqTj+QEw2vGCkxsCbm0oxW4z+Fkoq1o6WoR4wFEk7jgbol7m3jZ2Nl3WKy+Cb+rq/J2GgAA';

  const punky = {
    id: 'punky',
    name: 'Punky',
    fonts: `@font-face { font-family: AskiiTech; src: url("${TECH_FONT}") format("woff2"); font-weight: 100 500; }
      @font-face { font-family: AskiiTech; src: url("${TECH_FONT_BOLD}") format("woff2"); font-weight: 600 900; }`,
    css: `
      --bg: #08060a; --panel: #100a0e; --border: #6b2a2b; --border-bright: #d8433d;
      --text: #f1dfda; --muted: #b98582; --green: #5ef6ff; --amber: #fcee0a; --cyan: #5ef6ff; --red: #ff5f55;
      --tech: AskiiTech, "Bahnschrift", "Arial Narrow", sans-serif;
      --plate: ${plate('#a8393a', 'rgba(60,16,20,.62)')};
      --plate-hot: ${plate('#5ef6ff', 'rgba(20,74,82,.75)')};
      --plate-on: ${plate('#fcee0a', '#fcee0a')};
      --plate-off: ${plate('#4a2426', 'rgba(20,10,13,.5)')};
      color-scheme: dark;
      scrollbar-color: #d8433d transparent;

      /* The view gets a layer of its own, so the browser only draws it once. */
      body { --bg: #08060a; --panel: #100a0e; --panel-2: #180d12; --border: #6b2a2b; --border-bright: #d8433d;
        --view: ${city(false)};
        --glass: ${panelPlate('rgba(11,7,11,.86)')};
        background: none !important; color: var(--text); }
      body.world-night:not(.opt-no-tint) { --view: ${city(true)};
        --glass: ${panelPlate('rgba(8,5,12,.8)')}; }
      body::after { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; will-change: transform;
        background: repeating-linear-gradient(rgba(0, 0, 0, .22) 0 1px, transparent 1px 3px), var(--view) center / cover; }

      /* Dark plates, outlined in red */
      .panel, .modal-box, .login-box { border: 13px solid transparent; border-image: var(--glass) 32 fill / 32px stretch; border-radius: 0;
        background: none; box-shadow: none; }
      .modal-box, .login-box { border-image-source: ${panelPlate('rgba(12,7,11,.97)')}; }
      .modal-backdrop { background-color: rgba(8, 2, 6, .72); }
      .overlay { background-color: transparent; }

      .panel-header { border: 0; border-bottom: 1px solid #6b2a2b; background: linear-gradient(90deg, rgba(216, 67, 61, .22), transparent 70%); }
      .box-title, .sub-title, .login-hint, .stall-section-title, .buffs-sec-title, .garden-title, .well-title,
      .quest-header, .craft-cat-hdr, .bank-pane-head-row, .notepad-hdr, .guide-tooltip-title, .atlas-hc-title { font-family: var(--tech); font-weight: 700; color: #ff5f55; letter-spacing: .08em; text-transform: uppercase; }
      .box-title, .box-title span { color: #5ef6ff; font-size: 18px; line-height: 1.2; text-shadow: 1px 0 rgba(255, 46, 99, .75), 0 0 12px rgba(94, 246, 255, .4); }
      .sub-title { font-size: 14px; }
      .rule-fill { height: 5px; border: 0; background: linear-gradient(#6b2a2b, #6b2a2b) 0 2px / 100% 1px no-repeat, linear-gradient(#d8433d, #d8433d) right / 18px 3px no-repeat; }
      .rule-fill, .rule-fill::before { color: transparent; }

      /* Buttons: small cut plates, off-white as cyan is for buffs, cyan edges under the mouse, yellow when chosen */
      .tab-btn, .ascii-btn, .mini-btn, .tag-pill, .login-submit-btn, .inv-act-btn, .garden-btn, .garden-tab, .garden-pill-btn,
      .well-btn, .well-pill, .qa-chip, .we-btn, #buddy-tabs button, .buddy-confirm button, #buddy-quick button {
        border: 1px solid transparent; border-image: var(--plate) 24 fill / 8px stretch; border-radius: 0; background: none;
        color: #f7dcd4; font-family: var(--tech); font-weight: 700; letter-spacing: .04em; text-shadow: none; }
      .tab-btn, .ascii-btn, .tag-pill, .login-submit-btn, #buddy-quick button { font-size: 14px; line-height: 1.3; text-transform: uppercase; }
      .tab-btn, .ascii-btn, .tag-pill, .login-submit-btn { padding: 3px 10px; }
      .tab-btn:hover, .ascii-btn:hover, .mini-btn:hover, .tag-pill:hover, .login-submit-btn:hover, .inv-act-btn:hover,
      .garden-btn:hover, .garden-tab:hover, .garden-pill-btn:hover, .well-btn:hover, .well-pill:hover, .qa-chip:hover,
      .we-btn:hover, #buddy-tabs button:hover, .buddy-confirm button:hover, #buddy-quick button:not(:disabled):hover {
        border-image-source: var(--plate-hot); background: none; color: #fff; }
      .tab-btn.active, .tag-pill.active, .garden-tab.active, .garden-pill-btn.active, .well-pill.active, #buddy-tabs button.active {
        border-image-source: var(--plate-on); background: none; color: #120c02; text-decoration: none; }
      button:active { filter: brightness(.8); }
      button:disabled { border-image-source: var(--plate-off); color: #8a6462; }
      button:focus-visible, input:focus-visible, select:focus-visible { outline: 1px solid #5ef6ff; outline-offset: 1px; }

      /* Health: a number over a strip of slanted cells */
      .vitals-bar { flex: none; flex-wrap: wrap; justify-content: space-between; gap: 6px 8px; padding: 8px 12px 4px; border: 0; background: none; }
      #player-hp { flex: 0 0 100%; box-sizing: border-box; height: 36px; color: #ff6f66; font: 700 18px/20px var(--tech); letter-spacing: .06em;
        background: repeating-linear-gradient(115deg, transparent 0 11px, #0c070b 11px 13px) 0 100% / 100% 12px no-repeat,
          linear-gradient(90deg, #ff3b45, #ff7a5c) 0 100% / var(--life, 100%) 12px no-repeat,
          linear-gradient(#43181c, #43181c) 0 100% / 100% 12px no-repeat; }
      #player-hp.hp-low { color: #fcee0a; filter: drop-shadow(0 0 6px #ff2e3e); }
      .vitals-sep { visibility: hidden; width: 0; font-size: 0; margin: 0 -8px 0 0; }
      #player-gold { color: #fcee0a; font: 700 18px var(--tech); letter-spacing: .04em; text-transform: uppercase; }
      .cold-pill { order: 2; margin: 0; }
      #time-pill { order: 1; margin: 0 0 0 auto; padding: 0 0 0 38px; border: 0; color: #ffc861; white-space: nowrap;
        font: 700 16px/34px var(--tech); letter-spacing: .06em; background: ${neonSun} left center / 32px no-repeat;
        filter: drop-shadow(0 0 6px rgba(255, 110, 60, .55)); }
      body.world-night #time-pill { color: #a9ecff; background-image: ${neonMoon}; filter: drop-shadow(0 0 6px rgba(80, 170, 255, .7)); }

      /* Lists and logs */
      .terminal-log, .chat-log, .skills-list, .inv-list, .players-list, .activity-box, .cmd-bar, .modal-body,
      .modal-search-row, .login-row { border: 0; border-radius: 0; background-color: rgba(4, 2, 6, .35); background-image: none; }
      .skills-list, .activity-box { padding: 5px 4px 5px 6px; border-left: 2px solid #d8433d;
        background-image: linear-gradient(rgba(216, 67, 61, .07) 1px, transparent 1px), linear-gradient(90deg, rgba(216, 67, 61, .07) 1px, transparent 1px); background-size: 14px 14px; }
      .cmd-bar { border-top: 1px solid #6b2a2b; }
      .modal-search-row, .login-row { border: 1px solid #6b2a2b; border-left: 3px solid #d8433d; }
      .terminal-log, .chat-log { color: #f1dfda; }
      input, select, textarea { color: #fff3ef; caret-color: #fcee0a; accent-color: #fcee0a; }
      input::placeholder { color: #96696a; }
      select, select option { background-color: #160b10; }
      .prompt-glyph { color: #fcee0a; }

      .skill-row > .skill-top > span:first-child, .equip-slot { font-family: var(--tech); font-weight: 700; letter-spacing: .05em; text-transform: uppercase; }
      .skill-lvl { color: #fcee0a; }
      .skill-bar, .activity-bar { color: #3cc7d2; }
      .skill-row, .inv-row, .equip-row, .player-row, .online-row { border-color: rgba(216, 67, 61, .25); }
      .skill-row:hover, .inv-row:hover, .player-row:hover, .bank-row-v2:hover, .craft-row-v2:hover, .clickable-row:hover, .buddy-marked {
        background: linear-gradient(90deg, rgba(216, 67, 61, .5), rgba(216, 67, 61, .1)); }
      .equip-item:not(.muted) { color: #f7dcd4; }
      .buff-pill, .status-pill, .spark-pill { border-color: #6b2a2b; border-radius: 0; background-color: rgba(4, 2, 6, .5); }

      .quest-card, .trade-col, .bank-pane-v2, .bank-unified-bar, .craft-station-bar, .garden-auto-box, .garden-plot-soil, .guide-tooltip, .patch-section {
        border: 1px solid #6b2a2b; border-radius: 0; background-color: rgba(24, 11, 16, .8); }
      .quest-card { border-left: 3px solid #d8433d; }
      .guide-tooltip { background-color: #120a0e; }
      .ascii-table th { color: #ff5f55; border-color: #6b2a2b; font-family: var(--tech); letter-spacing: .06em; }
      .ascii-table td { border-color: rgba(216, 67, 61, .25); }

      /* The game's notepad */
      .notepad-panel { border: 1px solid #d8433d; border-left-width: 3px; background: rgba(12, 7, 11, .95);
        box-shadow: 0 0 18px rgba(216, 67, 61, .3), 0 6px 18px #000; }
      .notepad-text, .notepad-text:focus { background: rgba(4, 2, 6, .35); color: #f1dfda; }

      /* World map: a satellite feed */
      .wmap-bg-canvas { filter: saturate(.7) contrast(1.15) brightness(.85); }
      body.world-night:not(.opt-no-tint) .wmap-bg-canvas { filter: saturate(.7) hue-rotate(20deg) contrast(1.15) brightness(.7); }
      .wmap-route-line { stroke: #fcee0a; }

      /* Buddy's menu, dialogs and bar, whose colours are fixed */
      .actx, .actx-sub, .ctx-menu, .ctx-menu .actx-sub, .buddy-confirm { border: 1px solid #d8433d; border-left-width: 3px; background: rgba(12, 7, 11, .97); color: var(--text);
        box-shadow: 0 0 18px rgba(216, 67, 61, .3), 0 6px 18px #000; }
      .actx-title, .ctx-hdr { color: #ff5f55; font-family: var(--tech); font-weight: 700; font-size: 15px; letter-spacing: .06em; text-transform: uppercase; border-color: #6b2a2b; }
      .actx button:not(:disabled):hover, .actx button:focus, .actx-row.open > button, .ctx-item:not(:disabled):hover { background: #fcee0a; color: #120c02; }
      .actx button:disabled, .ctx-menu .ctx-item:disabled { color: #8a6462; }
      .buddy-confirm label { color: var(--muted); }
      .buddy-confirm .yes { color: #ff8a80; }
      .buddy-amount input { border-color: #6b2a2b; background: #08060a; color: #fff3ef; }

      .buddy-pill { --pill: #d8433d; border-radius: 0; background-color: rgba(4, 2, 6, .5); color: #ff8a80; font-family: var(--tech); font-weight: 700; }
      .buddy-pill[aria-pressed="true"] { background-color: #d8433d; color: #0c070b; }
      #buddy-options .choices label:has(:checked) { border-color: #fcee0a; background: rgba(252, 238, 10, .14); }
      #buddy-item-line { border-color: #6b2a2b; background-color: #150a0f; }
      #buddy-quick { border: 13px solid transparent; border-image: var(--glass) 32 fill / 32px stretch; outline: 0; background: none; }
      #buddy-quick button:disabled { border: 1px solid transparent; background: none; color: #8a6462; }
      #buddy-quick button.stop, #buddy-quick button.qa-combat { color: #ff8a80; }
      #buddy-quick button.shop { color: #fcee0a; }
      /* Events: the same plate, in yellow. !important as Buddy fills this one in on phones. */
      #buddy-quick button.qa-grab { border-image: ${plate('#fcee0a', 'rgba(252,238,10,.09)')} 24 fill / 8px stretch !important; background: none !important;
        color: #fcee0a !important; text-shadow: 0 0 8px rgba(252, 238, 10, .45) !important; filter: drop-shadow(0 0 4px rgba(252, 238, 10, .35)); }
      #buddy-quick button.teleport { color: #b05cff; }
      /* No scrolls: still a button, just switched off. Only the empty directions go bare. */
      #buddy-quick button.teleport:disabled { border-image: ${plate('#8f4a4d', 'rgba(30,12,18,.6)')} 24 fill / 8px stretch; color: #94779f; }
      #buddy-quick button .level, #buddy-quick button .count { color: #d5a5a2; }
      #buddy-quick button .players { color: #fcee0a; }

      @media (max-width: 980px) {
        .panel, .modal-box, .login-box, #buddy-quick { border-width: 8px; border-image-width: 22px; }
        /* Buddy's phone layout: the buffs on the sun's line */
        .buddy-phone { --buddy-font: var(--tech); }
        #buddy-play h2, #buddy-activity b { font-size: 16px; }
        #buddy-top .vitals-bar { padding-bottom: 8px; }
        #buddy-buffs { position: absolute; top: 48px; left: 12px; gap: 6px; padding: 0; }
        #buddy-quick .pad button { font-size: 11.5px; line-height: 1.15; letter-spacing: 0; }
        #buddy-quick .pad .north, #buddy-quick .pad .teleport { font-size: 10.5px; }
      }`,
    start: followVitals,
  };

  const THEMES = [catacomb, norse, punky];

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
