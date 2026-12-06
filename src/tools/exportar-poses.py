"""Nomeia as poses oficiais e gera as versões leves (WebP 320 e 640 px, fundo transparente) em assets/mascotes/.
Os desenhos NÃO são alterados: só renomeados, recortados da folha e reduzidos. Uso: python tools/exportar-poses.py (depois de separar-poses.py)"""
from PIL import Image
import os
M = {  # nome da pose -> arquivo bruto
 "acenando": "folha-1-1", "lendo": "folha-1-2", "comemorando": "folha-1-3", "dormindo-nuvem": "folha-1-4",
 "estudando-mesa": "folha-2-1", "festa": "folha-2-2", "livro-rosa": "folha-2-3", "dormindo-lua": "folha-2-4",
 "pensativo": "folha-3-1", "anotando": "folha-3-2", "cafe": "folha-3-3", "joinha": "folha-3-4",
 "boas-vindas": "folha-4-1", "lendo-2": "folha-4-2", "trofeu": "folha-4-3", "dormindo-cobertor": "folha-4-4"}
for nome, raw in M.items():
    im = Image.open(f"assets/mascotes/originais/poses/{raw}.png").convert("RGBA")
    for t in (320, 640):
        r = im.copy(); r.thumbnail((t, t), Image.LANCZOS); r.save(f"assets/mascotes/{nome}-{t}.webp", quality=88, method=6)
# original (barriga com livro, lápis e livros): identidade/boas-vindas grande
o = Image.open("assets/mascotes/originais/estudinho-recortado.png")
for t in (320, 640):
    r = o.copy(); r.thumbnail((t, t), Image.LANCZOS); r.save(f"assets/mascotes/estudinho-{t}.webp", quality=88, method=6)
# rosto: recorte quadrado da cabeça (logo compacto e favicon)
a = Image.open("assets/mascotes/originais/poses/folha-4-1.png").convert("RGBA")
w, h = a.size; s = int(min(w, h) * 0.62)
rosto = a.crop((int(w * .5 - s / 2), 0, int(w * .5 + s / 2), s)); rosto.save("assets/mascotes/originais/rosto.png", optimize=True)
for t in (320, 160): r = rosto.copy(); r.thumbnail((t, t), Image.LANCZOS); r.save(f"assets/mascotes/rosto-{t}.webp", quality=88, method=6)
for f in os.listdir("assets/mascotes"):
    if f.startswith("estudinho-") and f.endswith(".png") and f != "estudinho-original.png": os.remove(f"assets/mascotes/{f}")
print("ok", rosto.size)
