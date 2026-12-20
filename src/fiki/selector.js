import { createFiki2D } from './fiki2d.js';

// O Fiki 2D aparece SEMPRE na hora. O 3D carrega por trás e só assume se:
//  - houver WebGL2,
//  - o usuário não pedir menos movimento,
//  - não tiver ?2d=1 na URL,
//  - e a cena rodar com FPS aceitável nos primeiros segundos.
// Qualquer falha: fica no 2D, sem mensagem para a criança.
export const FLAG_3D = true;

const want3D = () => FLAG_3D && new URLSearchParams(location.search).get('2d') !== '1';

function hasWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

export function create2D({ mount, reducedMotion }) {
  return createFiki2D({ mount, reducedMotion });
}

export async function try3D({ mount, reducedMotion, worldState }) {
  if (!want3D() || !hasWebGL2() || reducedMotion) return null;
  try {
    const { createFiki3D } = await import('./fiki3d.js');
    const r3d = await createFiki3D({ mount, reducedMotion, worldState });
    // espera a cena estabilizar e mede
    await new Promise((res) => setTimeout(res, 1800));
    const force = new URLSearchParams(location.search).get('3d') === '1'; // teste: força o 3D
    if (!force && r3d.getFps() < 22) { r3d.destroy(); throw new Error(`fps baixo (${r3d.getFps().toFixed(0)})`); }
    return r3d;
  } catch (err) {
    console.info('[Fiki] ficando no 2D:', err.message);
    return null;
  }
}
