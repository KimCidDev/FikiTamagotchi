"""Ícones de app do The Fiki (Tela de Início do iPhone/iPad e Android).

Uso: python3 tools/icon/make_icons.py
Gera em assets/icons/: apple-touch-icon.png (180), icon-192.png, icon-512.png,
icon-maskable-512.png (busto menor: o rosto cabe no círculo seguro do Android) e favicon-32.png.
Fonte: o recorte da capa (assets/images/fiki-cover.webp), busto do Fiki sobre o
fundo da página inicial (roxo-escuro com brilho violeta/ciano).
"""
import numpy as np, cv2
from PIL import Image
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets' / 'icons'; OUT.mkdir(parents=True, exist_ok=True)
cover = Image.open(ROOT / 'assets/images/fiki-cover.webp').convert('RGBA')

# busto: cabeça + gola, sem a mão que acena (fica à direita, abaixo de y≈370)
a = np.array(cover)
a[370:, 640:, 3] = 0
bust = Image.fromarray(a).crop((10, 0, 650, 640))

def background(S):
    yy, xx = np.mgrid[:S, :S].astype(np.float32) / S
    d = np.sqrt((xx - .5) ** 2 + (yy - .42) ** 2) / .75
    c0, c1 = np.array([60, 36, 120], np.float32), np.array([9, 8, 24], np.float32)
    t = np.clip(d, 0, 1)[..., None] ** 0.9
    img = c0 * (1 - t) + c1 * t
    # brilho atrás da cabeça (violeta à esquerda, ciano à direita), como na página inicial
    q = S // 4
    glow = np.zeros((q, q, 3), np.float32)
    cv2.circle(glow, (int(q * .38), int(q * .40)), int(q * .26), (168, 85, 247), -1)
    cv2.circle(glow, (int(q * .64), int(q * .48)), int(q * .22), (34, 211, 238), -1)
    glow = cv2.GaussianBlur(glow, (0, 0), q * .12)
    glow = cv2.resize(glow, (S, S), interpolation=cv2.INTER_CUBIC)
    img = img + glow * .38
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert('RGBA')

def icon(S, frac, bottom):
    """frac: largura do busto em fração do ícone; bottom: onde a base do busto fica (1 = encostada)."""
    bg = background(S)
    w = round(S * frac); h = round(bust.height * w / bust.width)
    b = bust.resize((w, h), Image.LANCZOS)
    x = (S - w) // 2 + round(S * .01); y = round(S * bottom) - h
    bg.alpha_composite(b, (x, y))
    return bg.convert('RGB')

big = icon(1024, .92, 1.0)
for name, size in [('apple-touch-icon.png', 180), ('icon-192.png', 192), ('icon-512.png', 512), ('favicon-32.png', 32)]:
    big.resize((size, size), Image.LANCZOS).save(OUT / name)
icon(1024, .74, 1.0).resize((512, 512), Image.LANCZOS).save(OUT / 'icon-maskable-512.png')
print('ok', sorted(p.name for p in OUT.iterdir()))
