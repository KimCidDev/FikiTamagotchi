// Cantinho do Fiki: parede clara, janela, tomada de recarga, tapete. Sem poluição.
export function paintRoom(el) {
  el.innerHTML = `
  <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f7f2ff"/><stop offset="1" stop-color="#ece2ff"/>
      </linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e2d4fb"/><stop offset="1" stop-color="#d6c5f7"/>
      </linearGradient>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#bfe9ff" class="sky-a"/><stop offset="1" stop-color="#e8f8ff" class="sky-b"/>
      </linearGradient>
    </defs>
    <rect width="400" height="520" fill="url(#wall)"/>
    <g opacity=".5" fill="#e4d8ff">
      <circle cx="40" cy="70" r="5"/><circle cx="360" cy="140" r="4"/><circle cx="320" cy="40" r="6"/><circle cx="90" cy="230" r="4"/>
    </g>
    <!-- janela -->
    <g transform="translate(36 70)">
      <rect x="-6" y="-6" width="112" height="122" rx="18" fill="#fff" stroke="#d6c7ff" stroke-width="3"/>
      <rect width="100" height="110" rx="13" fill="url(#sky)" class="window-sky"/>
      <g class="sun"><circle cx="72" cy="28" r="12" fill="#fff3b0"/></g>
      <g class="moon" opacity="0"><path d="M74 18a12 12 0 1 0 10 18 10 10 0 0 1-10-18z" fill="#fff6c8"/><circle cx="24" cy="24" r="1.6" fill="#fff"/><circle cx="40" cy="44" r="1.2" fill="#fff"/><circle cx="16" cy="60" r="1.4" fill="#fff"/></g>
      <path d="M18 78c4-8 14-8 18 0 6-1 10 3 10 8H10c0-5 3-8 8-8z" fill="#fff" opacity=".9"/>
      <path d="M50 0v110M0 55h100" stroke="#fff" stroke-width="5"/>
    </g>
    <!-- prateleira -->
    <g transform="translate(270 120)">
      <rect x="0" y="40" width="96" height="8" rx="4" fill="#cdb9ff"/>
      <rect x="10" y="12" width="16" height="28" rx="4" fill="#33d9ec"/><rect x="30" y="20" width="14" height="20" rx="4" fill="#ff8fc9"/>
      <circle cx="68" cy="28" r="12" fill="#9b6bf2"/><circle cx="64" cy="24" r="3" fill="#fff" opacity=".6"/>
    </g>
    <!-- tomada de recarga -->
    <g transform="translate(336 300)">
      <rect x="-18" y="-24" width="36" height="48" rx="10" fill="#fff" stroke="#d6c7ff" stroke-width="3"/>
      <circle cx="-6" cy="-6" r="3.2" fill="#8b78c4"/><circle cx="6" cy="-6" r="3.2" fill="#8b78c4"/>
      <path d="M2 4l-6 9h5l-2 8 7-10h-5l2-7z" fill="#33d9ec"/>
    </g>
    <!-- chão e tapete -->
    <rect y="372" width="400" height="148" fill="url(#floor)"/>
    <path d="M0 372h400" stroke="#cdb9ff" stroke-width="3"/>
    <ellipse cx="200" cy="452" rx="150" ry="40" fill="#cfb8ff"/>
    <ellipse cx="200" cy="452" rx="134" ry="32" fill="#bfa2ff" opacity=".55"/>
    <ellipse cx="200" cy="452" rx="150" ry="40" fill="none" stroke="#79f2ff" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
  </svg>`;
  return {
    setNight(on) {
      el.querySelector('.sun').style.opacity = on ? 0 : 1;
      el.querySelector('.moon').style.opacity = on ? 1 : 0;
      el.querySelector('.window-sky').style.filter = on ? 'brightness(.55) saturate(1.4) hue-rotate(35deg)' : '';
    },
  };
}
