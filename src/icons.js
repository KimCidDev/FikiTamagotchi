// Ícones próprios em SVG (sem emoji, para ficar igual em todo aparelho).
const S = (body, vb = '0 0 48 48') =>
  `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;

export const ICONS = {
  battery: S(`<rect x="6" y="14" width="32" height="20" rx="6" fill="#fff" stroke="#5b33c9" stroke-width="3"/>
    <rect x="39" y="20" width="4" height="8" rx="2" fill="#5b33c9"/>
    <rect x="10" y="18" width="18" height="12" rx="3" fill="#33d9ec"/>`),
  bolt: S(`<path d="M27 4 10 27h11l-3 17 18-25H25z" fill="#ffd54a" stroke="#c98a00" stroke-width="2" stroke-linejoin="round"/>`),
  food: S(`<path d="M24 14c-4-4-14-3-15 7-1 9 6 19 11 19 2 0 3-1 4-1s2 1 4 1c5 0 12-10 11-19-1-10-11-11-15-7z" fill="#ff6b8e" stroke="#c23a63" stroke-width="2.5"/>
    <path d="M24 14c0-4 2-7 5-8" stroke="#6b4a2b" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M26 11c4-4 9-3 10-1-3 3-7 3-10 1z" fill="#56c271"/>
    <ellipse cx="17" cy="22" rx="3" ry="5" fill="#fff" opacity=".55"/>`),
  heart: S(`<path d="M24 41S7 30 7 18c0-6 4-10 9-10 4 0 7 2 8 5 1-3 4-5 8-5 5 0 9 4 9 10 0 12-17 23-17 23z" fill="#ff5fb8" stroke="#c1307f" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="16" cy="17" rx="3" ry="4" fill="#fff" opacity=".55"/>`),
  ball: S(`<circle cx="24" cy="24" r="17" fill="#33d9ec" stroke="#167f93" stroke-width="2.5"/>
    <path d="M8 21c10 4 22 4 32 0M10 31c9-3 19-3 28 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M24 7c-5 9-5 25 0 34" stroke="#7a4ae0" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  moon: S(`<path d="M30 6a18 18 0 1 0 12 28A15 15 0 0 1 30 6z" fill="#ffe27a" stroke="#c99a1a" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="20" cy="25" r="2.5" fill="#e2b93a"/><circle cx="27" cy="33" r="2" fill="#e2b93a"/>`),
  chat: S(`<path d="M8 12c0-3 3-5 6-5h20c3 0 6 2 6 5v14c0 3-3 5-6 5H22l-9 8v-8h1c-3 0-6-2-6-5z" fill="#fff" stroke="#5b33c9" stroke-width="2.8" stroke-linejoin="round"/>
    <circle cx="17" cy="19" r="2.6" fill="#5b33c9"/><circle cx="24" cy="19" r="2.6" fill="#5b33c9"/><circle cx="31" cy="19" r="2.6" fill="#5b33c9"/>`),
  bulb: S(`<path d="M24 5c-8 0-13 6-13 13 0 5 3 8 5 10 1 1 2 3 2 5h12c0-2 1-4 2-5 2-2 5-5 5-10 0-7-5-13-13-13z" fill="#ffe27a" stroke="#c99a1a" stroke-width="2.5"/>
    <rect x="18" y="35" width="12" height="4" rx="2" fill="#9b8cc4"/><rect x="19" y="40" width="10" height="4" rx="2" fill="#9b8cc4"/>
    <path d="M20 22l4 5 4-5" stroke="#c99a1a" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  soundOn: S(`<path d="M8 19h7l9-7v24l-9-7H8z" fill="#eeeaff"/><path d="M30 17c3 3 3 11 0 14M35 13c6 6 6 16 0 22" stroke="#22d3ee" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  soundOff: S(`<path d="M8 19h7l9-7v24l-9-7H8z" fill="#9b8cc4"/><path d="M31 19l10 10M41 19 31 29" stroke="#9b8cc4" stroke-width="3.5" stroke-linecap="round"/>`),
  star: S(`<path d="M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z" fill="#ffd54a" stroke="#d19a00" stroke-width="2.5" stroke-linejoin="round"/>`),
  note: S(`<path d="M18 34V10l20-5v24" stroke="#7a4ae0" stroke-width="3.5" fill="none" stroke-linejoin="round"/><ellipse cx="13" cy="35" rx="7" ry="5.5" fill="#7a4ae0"/><ellipse cx="33" cy="30" rx="7" ry="5.5" fill="#7a4ae0"/>`),
  sparkle: S(`<path d="M24 5l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#7ff3ff" stroke="#1aa9bd" stroke-width="2.2" stroke-linejoin="round"/><path d="M38 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ff9fd6"/><path d="M11 32l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#c3b2ff"/>`),
  sun: S(`<circle cx="24" cy="24" r="9" fill="#ffd36e" stroke="#e09a1a" stroke-width="2.2"/><g stroke="#ff9fd6" stroke-width="3.2" stroke-linecap="round"><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.5 10.5l3.5 3.5M34 34l3.5 3.5M10.5 37.5l3.5-3.5M34 14l3.5-3.5"/></g>`),
  moonDark: S(`<path d="M30 6a18 18 0 1 0 12 28A15 15 0 0 1 30 6z" fill="#c3b2ff" stroke="#6b3fd4" stroke-width="2.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.8" fill="#7ff3ff"/><circle cx="40" cy="8" r="1.4" fill="#ff9fd6"/>`),
  // Lixeira grande (desenho próprio, inspirada nos ícones de lixeira de computador)
  broom: S(`<defs><linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#f0a94b"/></linearGradient></defs>
    <path d="M42 6 L33 30" stroke="#a996ef" stroke-width="5" stroke-linecap="round"/>
    <path d="M28 28 L40 33 L35 47 C33 53 26 57 16 57 L12 55 C17 49 20 41 22 34 Z" fill="url(#bg1)" stroke="#2a175f" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M24 37 L18 52 M29 39 L24 55 M34 41 L31 54" stroke="#c9822e" stroke-width="2" stroke-linecap="round"/>
    <path d="M27 29 L40 34" stroke="#3ee6f2" stroke-width="3.5" stroke-linecap="round"/>`, '0 0 64 64'),
  trash: S(`<defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9e2ff"/><stop offset="1" stop-color="#a996ef"/></linearGradient></defs>
    <path d="M12 16h24l-2.6 26a3 3 0 0 1-3 2.7H17.6a3 3 0 0 1-3-2.7z" fill="url(#tg)" stroke="#4a2597" stroke-width="2"/>
    <path d="M18 21l1 19M24 21v19M30 21l-1 19" stroke="#6b3fd4" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <rect x="9" y="10" width="30" height="6" rx="3" fill="#7ff3ff" stroke="#1aa9bd" stroke-width="2"/>
    <rect x="19" y="5.5" width="10" height="5" rx="2" fill="#ff9fd6" stroke="#c1307f" stroke-width="1.6"/>`),
  // Comidinhas
  apple: S(`<path d="M24 14c-4-4-14-3-15 7-1 9 6 19 11 19 2 0 3-1 4-1s2 1 4 1c5 0 12-10 11-19-1-10-11-11-15-7z" fill="#ff6b8e" stroke="#c23a63" stroke-width="2.5"/><path d="M24 14c0-4 2-7 5-8" stroke="#6b4a2b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M26 11c4-4 9-3 10-1-3 3-7 3-10 1z" fill="#56c271"/><ellipse cx="17" cy="22" rx="3" ry="5" fill="#fff" opacity=".55"/>`),
  paoqueijo: S(`<ellipse cx="24" cy="30" rx="17" ry="11" fill="#f2c15a" stroke="#b9832a" stroke-width="2.5"/><ellipse cx="24" cy="25" rx="15" ry="11" fill="#f7d57e" stroke="#b9832a" stroke-width="2.5"/><circle cx="18" cy="23" r="1.8" fill="#d9a23f"/><circle cx="27" cy="21" r="1.6" fill="#d9a23f"/><circle cx="30" cy="27" r="1.8" fill="#d9a23f"/><ellipse cx="19" cy="20" rx="4" ry="2" fill="#fff" opacity=".5"/>`),
  grapes: S(`<path d="M24 10c2-4 6-5 9-4" stroke="#56c271" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#9b6bf2" stroke="#5b33c9" stroke-width="2"><circle cx="18" cy="17" r="5.5"/><circle cx="29" cy="17" r="5.5"/><circle cx="13" cy="26" r="5.5"/><circle cx="24" cy="26" r="5.5"/><circle cx="35" cy="26" r="5.5"/><circle cx="18" cy="35" r="5.5"/><circle cx="29" cy="35" r="5.5"/><circle cx="24" cy="43" r="4.5"/></g>`),
  pancake: S(`<ellipse cx="24" cy="36" rx="19" ry="6" fill="#e6b25c" stroke="#a87024" stroke-width="2.2"/><ellipse cx="24" cy="29" rx="18" ry="6" fill="#efc372" stroke="#a87024" stroke-width="2.2"/><ellipse cx="24" cy="22" rx="17" ry="6" fill="#f5d38e" stroke="#a87024" stroke-width="2.2"/><path d="M14 21c4 3 16 3 20 0 0 4-3 9-4 9-1-2-2-4-3-4s-2 3-4 3-2-3-4-4c-2 0-3 2-4 2s-1-4-1-6z" fill="#c4691f" opacity=".85"/><rect x="21" y="14" width="7" height="5" rx="1.5" fill="#fff4b8" stroke="#d1b14a" stroke-width="1.5"/>`),
};

export function paintIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    const name = el.dataset.icon;
    if (ICONS[name]) el.innerHTML = ICONS[name];
  });
}
