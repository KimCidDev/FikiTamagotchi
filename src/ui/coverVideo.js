// Capa animada: o Fiki acenando (vídeo do Canva sem o fundo verde).
// O vídeo é um MP4/WebM "alfa empilhado": em cima a cor pré-multiplicada, embaixo o alfa
// em cinza (tools/cover/key_video.py). Um <canvas> WebGL junta as metades.
//
// Ordem: a imagem parada vira o 1º quadro do vídeo (poster) e, quando o vídeo já tem
// quadro, o canvas entra por cima num fade; como é o mesmo quadro, não há corte.
// Sem animação (prefers-reduced-motion, economia de dados, sem WebGL) fica a capa
// original. Se algo falhar no meio, fica a imagem parada; nada de erro para a criança.

const VIDEO = 'assets/video/fiki-wave'; // .mp4 (H.264) ou .webm (VP9)
const POSTER = { src: 'assets/video/fiki-wave-poster.webp', w: 620, h: 1000 };

const VS = `attribute vec2 p; varying vec2 v;
void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FS = `precision mediump float; varying vec2 v; uniform sampler2D t;
void main(){
  vec3 c = texture2D(t, vec2(v.x, v.y * .5)).rgb;
  float a = texture2D(t, vec2(v.x, .5 + v.y * .5)).r;
  a = smoothstep(.03, .97, a);
  gl_FragColor = vec4(min(c, vec3(a)), a);
}`;

export function startCoverVideo(art) {
  const img = art?.querySelector('img');
  const noop = () => {};
  if (!img || art.dataset.cover) return noop;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return noop;
  if (navigator.connection?.saveData) return noop;

  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return noop;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return noop;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.clearColor(0, 0, 0, 0);
  canvas.className = 'cover-anim';
  canvas.setAttribute('aria-hidden', 'true'); // a <img> continua com o texto alternativo

  art.dataset.cover = 'on';
  const original = { src: img.getAttribute('src'), w: img.width, h: img.height };
  const still = (src, w, h) => { img.width = w; img.height = h; img.src = src; };

  const video = document.createElement('video');
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto' });
  video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
  video.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0';

  let stopped = false, shown = false, posterOk = false, rvfc = 0, raf = 0;

  // 1) a capa parada vira o poster (mesmo Fiki do vídeo); enquanto isso a imagem fica oculta
  art.classList.add('pending');
  const poster = new Image();
  poster.src = POSTER.src;
  poster.decode().then(() => {
    if (stopped) return;
    posterOk = true;
    still(POSTER.src, POSTER.w, POSTER.h);
  }).catch(() => {}).finally(() => art.classList.remove('pending'));
  setTimeout(() => { if (!posterOk) { art.classList.remove('pending'); fail(); } }, 1500);

  // 2) o vídeo
  const draw = () => {
    if (stopped || video.readyState < 2 || !posterOk) return;
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight / 2) {
      canvas.width = video.videoWidth; canvas.height = video.videoHeight / 2;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); }
    catch { return fail(); }
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!shown) {
      shown = true;
      img.after(canvas);
      requestAnimationFrame(() => requestAnimationFrame(() => art.classList.add('animated')));
    }
  };
  const loop = () => {
    if (stopped) return;
    draw();
    if (video.requestVideoFrameCallback) rvfc = video.requestVideoFrameCallback(loop);
    else raf = requestAnimationFrame(loop);
  };
  const halt = () => {
    stopped = true;
    if (rvfc && video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(rvfc);
    cancelAnimationFrame(raf);
    video.pause();
  };
  // falhou: some o canvas e fica uma imagem parada (o poster, se carregou; senão a capa original)
  function fail() {
    halt();
    art.classList.remove('animated');
    canvas.remove();
    if (!posterOk && img.getAttribute('src') !== original.src) still(original.src, original.w, original.h);
  }

  video.addEventListener('error', fail, { once: true });
  canvas.addEventListener('webglcontextlost', fail, { once: true });
  const onVis = () => { if (stopped) return; document.hidden ? video.pause() : video.play().catch(() => {}); };
  document.addEventListener('visibilitychange', onVis);

  video.src = VIDEO + (video.canPlayType('video/mp4; codecs="avc1.4D401F"') ? '.mp4' : '.webm');
  art.appendChild(video);
  video.play().then(loop).catch(fail); // autoplay recusado (modo economia etc.): fica a imagem parada
  setTimeout(() => { if (!shown) fail(); }, 6000);

  return () => {
    halt();
    document.removeEventListener('visibilitychange', onVis);
    video.removeAttribute('src'); video.load(); video.remove();
  };
}
