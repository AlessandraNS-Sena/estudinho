"""Tira só o fundo creme da imagem oficial do Estudinho (sem redesenhar nada) e gera PNG/WebP transparentes em assets/mascotes/.
Uso: python tools/recortar-mascote.py   (precisa de Pillow e numpy)"""
import numpy as np
from collections import deque
from PIL import Image, ImageFilter
src = Image.open("assets/mascotes/originais/estudinho-original.png").convert("RGB")
a = np.asarray(src).astype(int); h, w, _ = a.shape
bg = np.array([252, 251, 243])
dist = np.abs(a - bg).sum(axis=2)
cand = dist < 26                     # parecido com o fundo
vis = np.zeros((h, w), bool); q = deque()
for x in range(w):
    for y in (0, h - 1):
        if cand[y, x] and not vis[y, x]: vis[y, x] = True; q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if cand[y, x] and not vis[y, x]: vis[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny, nx = y+dy, x+dx
        if 0 <= ny < h and 0 <= nx < w and cand[ny, nx] and not vis[ny, nx]:
            vis[ny, nx] = True; q.append((ny, nx))
alpha = Image.fromarray(((~vis) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
out = src.convert("RGBA"); out.putalpha(alpha)
bbox = out.getbbox(); out = out.crop(bbox)
out.save("assets/mascotes/originais/estudinho-recortado.png", optimize=True)
for t in (640, 320, 160):
    r = out.copy(); r.thumbnail((t, t), Image.LANCZOS)
    r.save(f"assets/mascotes/estudinho-{t}.png", optimize=True); r.save(f"assets/mascotes/estudinho-{t}.webp", quality=88)
out.resize((out.width//2, out.height//2), Image.LANCZOS).save("assets/mascotes/estudinho-640.webp", quality=88) if False else None
print(bbox, out.size)
