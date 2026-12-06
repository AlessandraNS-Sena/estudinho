"""Recorta os quadros INTEIROS do GIF oficial (assets/mascotes/originais/cubinho-lumi-1.gif) e grava cada pose do Cubinho e da Lumi
como WebP transparente em assets/mascotes/. Não redesenha nada: só recorta, alinha na base e salva. Uso: python tools/exportar-turma.py"""
import os
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
gif = Image.open(os.path.join(raiz, "assets", "mascotes", "originais", "cubinho-lumi-1.gif"))
quadros = []
for i in range(gif.n_frames):
    gif.seek(i); quadros.append(gif.convert("RGBA"))
def recorta(q):
    a = np.array(q); m = a[..., 3] > 20
    lab, k = ndi.label(ndi.binary_dilation(m, iterations=9))
    tam = ndi.sum(m, lab, range(1, k + 1)); j = int(np.argmax(tam)) + 1   # maior peça (a pose); some fiapos soltos
    a[lab != j] = 0
    ys, xs = np.where(a[..., 3] > 0)
    return Image.fromarray(a).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
# quadro do GIF -> nome. Cubinho: inteiro, rindo, derretendo (dorme), derretido (dorme), poça sorridente, poça sonolenta. Lumi: acesa, piscando, derretida
POSES = {"cubinho": {"inteiro": 0, "rindo": 1, "derretendo": 3, "derretido": 4, "poca": 6, "poca-sonolenta": 7},
         "lumi": {"acesa": 2, "piscando": 5, "derretida": 8}}
for quem, d in POSES.items():
    cortes = {n: recorta(quadros[i]) for n, i in d.items()}
    W = max(c.width for c in cortes.values()) + 8; H = max(c.height for c in cortes.values()) + 8
    for n, c in cortes.items():           # mesma tela para todas as poses: o personagem fica apoiado na base e centralizado
        tela = Image.new("RGBA", (W, H), (0, 0, 0, 0)); tela.alpha_composite(c, ((W - c.width) // 2, H - c.height - 4))
        tela.save(os.path.join(raiz, "assets", "mascotes", f"{quem}-{n}.webp"), "WEBP", quality=90, method=6)
        print(quem, n, (W, H))
