import cv2, numpy as np
I8 = cv2.imread('/mnt/user-data/uploads/af2688a9-image.jpg')
I = I8.astype(np.float32)
m = (cv2.imread('m0.png', 0) > 127).astype(np.uint8)
H, W = m.shape

# 1) limpa: abertura só na faixa do chão (tira o rabicho do reflexo embaixo do tênis) e fica só com o maior pedaço
floor = np.zeros_like(m); floor[770:] = 1
opened = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
m = np.where(floor == 1, opened, m)
n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
m = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
# reflexo do chão embaixo da ponta do tênis esquerdo (a sola termina em y≈806 nessa região)
m[808:, :300] = 0
# fecha buracos internos (o espaço entre cabelo e cabeça é ligado ao fundo, então não é afetado)
inv = 1 - m; n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, 4)
for k in range(1, n2):
    x, y, w, h, a = st2[k]
    if a < 400 and x > 0 and y > 0 and x + w < W and y + h < H: m[lab2 == k] = 1

# 2) fundo estimado por convolução normalizada (fundo liso: gradiente roxo + brilho do chão)
def nconv(img, w, s):
    num = cv2.GaussianBlur(img * w[..., None], (0, 0), s)
    den = cv2.GaussianBlur(w, (0, 0), s)[..., None]
    return num / np.maximum(den, 1e-4)
bgw = (cv2.dilate(m, np.ones((9, 9), np.uint8)) == 0).astype(np.float32)
B = nconv(I, bgw, 14)
# 3) cor local do Fiki perto da borda
fgw = cv2.erode(m, np.ones((5, 5), np.uint8)).astype(np.float32)
F = nconv(I, fgw, 3.5)

# 4) alfa na faixa da borda: projeção (I−B) sobre (F−B), com confiança pelo contraste
soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.9)
band = (cv2.dilate(m, np.ones((5, 5), np.uint8)) - cv2.erode(m, np.ones((5, 5), np.uint8))) > 0
d = F - B
den = np.maximum((d * d).sum(2), 1e-3)
ap = np.clip(((I - B) * d).sum(2) / den, 0, 1)
conf = np.clip((np.sqrt(den) - 25) / 45, 0, 1)
alpha = soft.copy()
alpha[band] = (conf * ap + (1 - conf) * soft)[band]
# não deixa alfa vazar longe da máscara nem furar o miolo
alpha[cv2.dilate(m, np.ones((5, 5), np.uint8)) == 0] = 0
alpha[cv2.erode(m, np.ones((5, 5), np.uint8)) == 1] = 1
# leve suavização guiada (filtro guiado simples)
def guided(Ig, p, r=2, eps=1e-3):
    Ig = cv2.cvtColor(Ig.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    bf = lambda x: cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1))
    mI, mp = bf(Ig), bf(p); cIp = bf(Ig * p) - mI * mp; vI = bf(Ig * Ig) - mI * mI
    a = cIp / (vI + eps); b = mp - a * mI
    return bf(a) * Ig + bf(b)
alpha = np.clip(guided(I, alpha), 0, 1)
alpha[cv2.dilate(m, np.ones((7, 7), np.uint8)) == 0] = 0
alpha[809:, :300] = 0
# remove pontinhos soltos (qualquer pedaço de alfa que não encosta no Fiki)
_n, _lab, _st, _ = cv2.connectedComponentsWithStats((alpha > 0.004).astype(np.uint8), 8)
alpha[_lab != 1 + np.argmax(_st[1:, cv2.CC_STAT_AREA])] = 0
# sob a sola esquerda, apaga o brilho fraco do chão que ficou colado na borda
ys_, xs_ = np.mgrid[0:H, 0:W]
alpha[(ys_ > 800) & (xs_ < 300) & (alpha < 0.5)] = 0

# 5) descontamina a cor da borda (tira o roxo do fundo que vazou)
a3 = alpha[..., None]
Fc = np.clip(B + (I - B) / np.maximum(a3, 0.12), 0, 255)
wmix = np.clip((alpha - 0.6) / 0.35, 0, 1)[..., None]       # miolo usa a foto original
col = Fc * (1 - wmix) + I * wmix

rgba = np.dstack([col, alpha * 255]).astype(np.float32)
ys, xs = np.where(alpha > 0.02)
pad = 14
y0, y1, x0, x1 = max(0, ys.min() - pad), min(H, ys.max() + pad), max(0, xs.min() - pad), min(W, xs.max() + pad)
rgba = rgba[y0:y1, x0:x1]
# 6) amplia 1,45x com alfa pré-multiplicado (sem halo) e nitidez leve
S = 1.45
pm = rgba.copy(); pm[..., :3] *= pm[..., 3:4] / 255
up = cv2.resize(pm, None, fx=S, fy=S, interpolation=cv2.INTER_LANCZOS4)
up[..., 3] = np.clip(up[..., 3], 0, 255)
up[up[..., 3] < 4] = 0   # o Lanczos cria ondinhas de alfa quase zero em volta: zera
_n2, _l2, _s2, _ = cv2.connectedComponentsWithStats((up[..., 3] > 0).astype(np.uint8), 8)
up[_l2 != 1 + np.argmax(_s2[1:, cv2.CC_STAT_AREA])] = 0
blur = cv2.GaussianBlur(up[..., :3], (0, 0), 1.2)
up[..., :3] = np.clip(up[..., :3] + 0.35 * (up[..., :3] - blur), 0, 255)
aa = np.maximum(up[..., 3:4], 1e-3) / 255
rgb = np.clip(up[..., :3] / aa, 0, 255)
rgb[up[..., 3] < 1] = 0
out = np.dstack([rgb, up[..., 3]]).astype(np.uint8)
cv2.imwrite('fiki-cover.png', out)
print('size', out.shape, 'bbox', (x0, y0, x1, y1))
