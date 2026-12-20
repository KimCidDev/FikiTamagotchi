"""Recorta o fundo verde do vídeo da capa e gera o MP4 "alfa empilhado".

Uso:  python3 tools/cover/key_video.py entrada.mp4 assets/video/fiki-wave.mp4 [--fade 0.4] [--crf 24]

Saída: um H.264 (.mp4) e um VP9 (.webm) com o dobro da altura: em cima a cor (pré-multiplicada pelo alfa),
embaixo o alfa em cinza. A página junta as duas metades num <canvas> WebGL
(src/ui/coverVideo.js), então o Fiki fica sem fundo em qualquer navegador.

Passos por quadro (uint8 + OpenCV):
  1. cor de fundo = mediana da borda do 1º quadro;
  2. alfa pela "verdice" g - max(r, b), relativa à do fundo, com rampa suave;
  3. despill: g <= max(r, b) onde ainda sobra verde (não mexe no ciano: b alto);
     na faixa da borda a cor vem do interior vizinho (sem contorno cinza-azulado);
  4. só a maior ilha conta (some ruído e sombras soltas no fundo);
  5. recorte = união das caixas de todos os quadros + margem;
  6. loop: os últimos --fade segundos se fundem com o começo (sem pulo).
"""
import argparse, subprocess, sys, json
import numpy as np, cv2

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--fade', type=float, default=0.4)
ap.add_argument('--crf', type=int, default=24)
ap.add_argument('--lo', type=float, default=0.22, help='verdice (fração da do fundo) onde o alfa começa a cair')
ap.add_argument('--hi', type=float, default=0.55, help='verdice a partir da qual é fundo')
ap.add_argument('--max-h', type=int, default=900, help='altura máxima do recorte')
ap.add_argument('--trim', type=float, default=0.0, help='segundos a descartar no fim')
ap.add_argument('--preview', default='', help='PNG com quadros de amostra sobre fundo escuro')
ap.add_argument('--poster', default='', help='WebP (RGBA) do 1º quadro de saída: a imagem parada que vira o vídeo sem corte')
ap.add_argument('--edge', type=int, default=18, help='px de esmaecimento onde o Fiki encosta na borda do vídeo (ex.: mão cortada)')
ap.add_argument('--align', default='', help='imagem parada da capa (RGBA): calcula onde o vídeo cai sobre ela')
a = ap.parse_args()

cap = cv2.VideoCapture(a.src)
fps = cap.get(cv2.CAP_PROP_FPS) or 24
frames = []
while True:
    ok, f = cap.read()
    if not ok: break
    frames.append(f)
if a.trim > 0:
    frames = frames[: max(1, len(frames) - round(a.trim * fps))]
N = len(frames); H, W = frames[0].shape[:2]
print(f'{N} quadros {W}x{H} @ {fps:.2f} fps', file=sys.stderr)

b0 = frames[0]
border = np.concatenate([b0[:12].reshape(-1, 3), b0[-12:].reshape(-1, 3), b0[:, :12].reshape(-1, 3), b0[:, -12:].reshape(-1, 3)])
key = np.median(border, axis=0)  # BGR
kd = float(key[1] - max(key[0], key[2]))
print('fundo BGR', key.round(), 'verdice', kd, file=sys.stderr)
lo, hi = a.lo * kd, a.hi * kd

def matte(f):
    f16 = f.astype(np.int16)
    b, g, r = f16[..., 0], f16[..., 1], f16[..., 2]
    d = (g - np.maximum(r, b)).astype(np.float32)
    al = np.clip((hi - d) / (hi - lo), 0, 1)
    al = cv2.GaussianBlur(al, (3, 3), 0)
    m = (al > 0.5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 1:
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        keep = cv2.dilate((lab == big).astype(np.uint8), np.ones((9, 9), np.uint8))
        al *= keep
    if a.edge > 0:  # o que o quadro do vídeo cortou (dedo na borda) termina suave, não reto
        ramp = np.clip(np.arange(W, dtype=np.float32) / a.edge, 0, 1)
        ramp = np.minimum(ramp, ramp[::-1]) ** 0.7
        al *= ramp[None, :]
    g2 = np.minimum(g, np.maximum(r, b))  # despill
    out = f16.copy(); out[..., 1] = g2
    out = out.astype(np.float32)
    # borda: a mistura roxo + verde vira um contorno cinza-azulado; ali a cor vem do
    # interior vizinho (já opaco) e o alfa sozinho desenha o contorno
    solid = (al > 0.97).astype(np.float32)
    den = cv2.GaussianBlur(solid, (0, 0), 2.5)
    num = cv2.GaussianBlur(out * solid[..., None], (0, 0), 2.5)
    bleed = num / np.maximum(den, 1e-3)[..., None]
    band = ((al < 0.97) & (den > 0.02))[..., None]
    out = np.where(band, bleed, out)
    al = np.clip((al - 0.08) / 0.92, 0, 1)  # aperta 1 px a franja
    return np.clip(out, 0, 255).astype(np.uint8), al

keyed = [matte(f) for f in frames]
ys, xs = [], []
for _, al in keyed:
    yy, xx = np.where(al > 0.06)
    if len(yy): ys += [yy.min(), yy.max()]; xs += [xx.min(), xx.max()]
pad = 10
x0, x1 = max(0, min(xs) - pad), min(W, max(xs) + pad + 1)
y0, y1 = max(0, min(ys) - pad), min(H, max(ys) + pad + 1)
cw, ch = x1 - x0, y1 - y0
s = min(1.0, a.max_h / ch)
ow, oh = int(round(cw * s / 2) * 2), int(round(ch * s / 2) * 2)
print('recorte', (x0, y0, cw, ch), '->', (ow, oh), file=sys.stderr)

def prep(i):
    c, al = keyed[i]
    c = c[y0:y1, x0:x1].astype(np.float32); al = al[y0:y1, x0:x1]
    c = c * al[..., None]  # pré-multiplicado
    if s != 1.0:
        c = cv2.resize(c, (ow, oh), interpolation=cv2.INTER_AREA)
        al = cv2.resize(al, (ow, oh), interpolation=cv2.INTER_AREA)
    else:
        c = cv2.resize(c, (ow, oh)); al = cv2.resize(al, (ow, oh))
    return c, al

M = max(0, min(N // 3, round(a.fade * fps)))
L = N - M
proc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{ow}x{oh*2}', '-r', f'{fps}',
                         '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(a.crf), '-pix_fmt', 'yuv420p',
                         '-profile:v', 'main', '-movflags', '+faststart', '-an', a.out,
                         # a mesma coisa em VP9 para navegadores sem H.264 (Chromium puro, alguns Firefox no Linux)
                         '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', str(a.crf + 10), '-pix_fmt', 'yuv420p', '-row-mt', '1',
                         '-deadline', 'good', '-cpu-used', '4', '-an', a.out.rsplit('.', 1)[0] + '.webm'], stdin=subprocess.PIPE)
samples = []
for i in range(L):
    c, al = prep(i)
    if i < M:  # fundo do fim -> começo
        w = (i + 1) / (M + 1)
        c2, al2 = prep(L + i)
        c = c2 * (1 - w) + c * w; al = al2 * (1 - w) + al * w
    alu = np.clip(al * 255 + 0.5, 0, 255).astype(np.uint8)
    top = np.clip(c + 0.5, 0, 255).astype(np.uint8)
    bot = cv2.cvtColor(alu, cv2.COLOR_GRAY2BGR)
    proc.stdin.write(np.vstack([top, bot]).tobytes())
    if a.poster and i == 0:
        from PIL import Image
        al0 = alu.astype(np.float32)[..., None] / 255
        straight = np.where(al0 > 0.004, top.astype(np.float32) / np.maximum(al0, 0.004), 0)
        rgba = np.dstack([cv2.cvtColor(np.clip(straight + .5, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB), alu])
        Image.fromarray(rgba, 'RGBA').save(a.poster, 'WEBP', quality=90, method=6)
    if a.preview and i in (0, L // 4, L // 2, 3 * L // 4, L - 1):
        samples.append((top, alu))
proc.stdin.close(); proc.wait()

if a.preview and samples:
    tiles = []
    for top, alu in samples:
        bg = np.empty_like(top); bg[:] = (40, 14, 13)  # #0d0e28 aprox. (BGR)
        al = alu.astype(np.float32)[..., None] / 255
        tiles.append(np.clip(top + bg * (1 - al), 0, 255).astype(np.uint8))
    cv2.imwrite(a.preview, np.hstack(tiles))
info = {'width': ow, 'height': oh, 'frames': L, 'fps': fps, 'fade_frames': M}
if a.align:
    # encaixe por momentos (centro e área do alfa) do 1º quadro sobre a imagem parada,
    # em % da caixa da imagem: o canvas entra exatamente por cima dela
    ac = cv2.imread(a.align, cv2.IMREAD_UNCHANGED)[..., 3].astype(np.float32) / 255
    _, a0 = prep(0)
    def mom(al):
        m = (al > 0.5).astype(np.float32); ar = m.sum()
        yy, xx = np.mgrid[:m.shape[0], :m.shape[1]]
        return (xx * m).sum() / ar, (yy * m).sum() / ar, ar
    cxc, cyc, arc = mom(ac); cx0, cy0, ar0 = mom(a0)
    k = (arc / ar0) ** 0.5
    Hc, Wc = ac.shape
    info['align'] = {'left': round(float((cxc - k * cx0) / Wc * 100), 2), 'top': round(float((cyc - k * cy0) / Hc * 100), 2),
                     'width': round(float(ow * k / Wc * 100), 2)}
print(json.dumps(info))
