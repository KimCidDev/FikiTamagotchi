// Rosto do Fiki: olhos e boca ciano luminosos, bochechas rosa.
// Formas tiradas das referências (vídeos), não inventadas:
//  - arcos ∩ felizes ........ imagens + todos os vídeos
//  - olhos redondos ......... vídeo do cereal / vídeo do banco
//  - meia-pálpebra (sono) ... vídeo do restaurante, início
//  - fechados ∪ ............. vídeo do banco (adaptado sem tristeza)
// Fora do v0 de propósito: olhos bravos e lágrimas (aparecem nos vídeos, mas
// não combinam com "nunca punir, nunca culpar").

// Coordenadas no espaço da imagem base (viewBox 528 × 971), medidas no frame g2 t=3.1s.
export const FACE = {
  center: { x: 287, y: 267 },
  tilt: -5, // a cabeça está levemente inclinada na foto
  visor: { rx: 186, ry: 119, n: 2.5, tilt: -3 },
  eyeL: { x: -83, y: 7 },
  eyeR: { x: 101, y: 6 },
  mouth: { x: 14, y: 48 },
  cheekL: { x: -127, y: 58 },
  cheekR: { x: 139, y: 61 },
};

export const POINTS = {
  mouth: { x: 305, y: 318 },
  head: { x: 290, y: 150 },
  top: { x: 250, y: 30 },
  belly: { x: 290, y: 640 },
  face: { x: 287, y: 267 },
};

const EYE = {
  happy: () => `<path d="M-58 20 Q0 -54 58 20 Q0 -16 -58 20Z" class="glow-fill"/>`,
  small: () => `<path d="M-40 14 Q0 -36 40 14 Q0 -10 -40 14Z" class="glow-fill"/>`,
  round: () => `<ellipse cx="0" cy="0" rx="31" ry="37" class="glow-fill"/>`,
  excited: () => `<ellipse cx="0" cy="-2" rx="36" ry="42" class="glow-fill"/><circle cx="-11" cy="-15" r="9" fill="#fff" opacity=".9"/>`,
  sleepy: () => `<path d="M-46 -2 L46 -2 A46 30 0 0 1 -46 -2Z" class="glow-fill"/>`,
  closed: () => `<path d="M-44 0 Q0 26 44 0" class="glow-stroke" stroke-width="11"/>`,
  sparkle: () => `<path d="M-58 20 Q0 -54 58 20 Q0 -16 -58 20Z" class="glow-fill"/><path d="M0 -70 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z" fill="#fff6a8"/>`,
};

const MOUTH = {
  smile: () => `<path d="M-22 -2 Q0 18 22 -2" class="glow-stroke" stroke-width="8"/>`,
  open: () => `<path d="M-22 -6 Q0 32 22 -6Z" fill="#ff74b9" stroke="#8ff7ff" stroke-width="6" stroke-linejoin="round"/>`,
  o: () => `<ellipse cx="0" cy="4" rx="9" ry="11" class="glow-stroke" stroke-width="6"/>`,
  tiny: () => `<path d="M-12 2 Q0 10 12 2" class="glow-stroke" stroke-width="6"/>`,
  none: () => ``,
};

export const EXPRESSIONS = {
  happy:   { eyes: 'happy',   mouth: 'smile', blush: 0.85 },
  curious: { eyes: 'round',   mouth: 'o',     blush: 0.7 },
  hungry:  { eyes: 'small',   mouth: 'o',     blush: 0.6 },
  eating:  { eyes: 'happy',   mouth: 'open',  blush: 1 },
  playing: { eyes: 'excited', mouth: 'open',  blush: 1 },
  pet:     { eyes: 'happy',   mouth: 'smile', blush: 1.6 },
  idea:    { eyes: 'sparkle', mouth: 'open',  blush: 1 },
  victory: { eyes: 'happy',   mouth: 'open',  blush: 1.2 },
  sleepy:  { eyes: 'sleepy',  mouth: 'tiny',  blush: 0.55 },
  sleep:   { eyes: 'closed',  mouth: 'none',  blush: 0.45 },
  wake:    { eyes: 'round',   mouth: 'o',     blush: 0.7 },
};

export const eyeSvg = (name) => (EYE[name] || EYE.happy)();
export const mouthSvg = (name) => (MOUTH[name] || MOUTH.smile)();

// Visor em superelipse, no formato de tela do Fiki.
export function visorPath({ rx, ry, n }, steps = 72) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    const x = rx * Math.sign(c) * Math.abs(c) ** (2 / n);
    // base um pouco mais reta que o topo, como na referência
    const y = ry * Math.sign(s) * Math.abs(s) ** (2 / (s > 0 ? n + 0.6 : n));
    pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M${pts.join(' L')}Z`;
}
