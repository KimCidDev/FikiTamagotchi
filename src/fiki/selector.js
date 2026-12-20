import { createFiki2D } from './fiki2d.js';

// O Fiki 2D aparece SEMPRE na hora. O 3D só tenta entrar se:
//  - a flag estiver ligada (?3d=1 ou FLAG_3D),
//  - houver WebGL2,
//  - o usuário não pedir menos movimento,
// e só troca se carregar e mantiver FPS. Qualquer falha: fica no 2D, sem mensagem.
export const FLAG_3D = false;

const want3D = () => FLAG_3D || new URLSearchParams(location.search).get('3d') === '1';

function hasWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

function measureFps(frames = 60) {
  return new Promise((res) => {
    let n = 0; const t0 = performance.now();
    const step = () => (++n >= frames ? res((n * 1000) / (performance.now() - t0)) : requestAnimationFrame(step));
    requestAnimationFrame(step);
  });
}

export async function chooseRenderer({ mount, reducedMotion }) {
  const fiki2d = createFiki2D({ mount, reducedMotion });
  const result = { renderer: fiki2d, upgrade: null };

  if (want3D() && hasWebGL2() && !reducedMotion) {
    result.upgrade = (async () => {
      try {
        const { createFiki3D } = await import('./fiki3d.js');
        const fiki3d = await createFiki3D({ mount, reducedMotion });
        const fps = await measureFps();
        if (fps < 45) throw new Error(`fps baixo (${fps.toFixed(0)})`);
        return fiki3d;
      } catch (err) {
        console.info('[Fiki] ficando no 2D:', err.message);
        return null;
      }
    })();
  }
  return result;
}
