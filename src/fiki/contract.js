/**
 * Contrato comum dos renderers do Fiki (2D hoje, 3D depois).
 * O resto do app só conversa com isto — trocar 2D por 3D não muda actions.js.
 *
 * @typedef {'happy'|'curious'|'hungry'|'eating'|'playing'|'pet'|'idea'|'victory'|'sleepy'|'sleep'|'wake'} Expression
 * @typedef {'pet'|'jump'|'spin'|'dance'|'chew'|'straighten'|'victory'|'hop'|'yawn'|'wobble'|'tilt'|'wake'} Move
 *
 * @typedef {Object} FikiRenderer
 * @property {'2d'|'3d'} kind
 * @property {HTMLElement} el
 * @property {(e: Expression) => void} setExpression
 * @property {() => Expression} getExpression
 * @property {(m: 'smile'|'open'|'o'|'tiny'|'none'|null) => void} setMouth
 * @property {(m: Move) => Promise<void>} play         resolve quando o gesto termina
 * @property {(on: boolean) => void} setSleeping
 * @property {(x: number, y: number) => void} lookAt    coordenadas de tela
 * @property {() => void} lookReset
 * @property {(p: 'mouth'|'head'|'top'|'belly'|'face') => {x:number,y:number}} point
 * @property {(fn: (e: PointerEvent) => void) => void} onTap
 * @property {() => void} destroy
 *
 * Mapeamento 3D (clipes do GLB, ver docs/pipeline-3d.md):
 *  pet→pet, jump→play_jump, dance→play_jump(variação), chew→eat, straighten→idea,
 *  victory/hop→victory, yawn→sleepy, setSleeping(true)→sleep, wake→wake, tilt→look_curious.
 *  Expressões 3D: troca de textura/material dos olhos e boca no visor, nunca recarregar modelo.
 */
export {};
