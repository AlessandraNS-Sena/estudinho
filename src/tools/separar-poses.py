"""Recorta cada pose das folhas oficiais (assets/mascotes/originais/folhas/folha-N.png) em um PNG transparente próprio, sem alterar o desenho.
Saída bruta: assets/mascotes/originais/poses/folha-N-K.png (K = ordem de leitura). Uso: python tools/separar-poses.py"""
import numpy as np, glob, os
from PIL import Image
from scipy import ndimage as ndi
os.makedirs("assets/mascotes/originais/poses", exist_ok=True)
for f in sorted(glob.glob("assets/mascotes/originais/folhas/folha-*.png")):
    n = os.path.basename(f)[6:-4]
    im = Image.open(f).convert("RGBA"); a = np.asarray(im)[..., 3] > 20
    lab, k = ndi.label(ndi.binary_dilation(a, iterations=10))
    objs = ndi.find_objects(lab); big = []; small = []
    for i, sl in enumerate(objs, 1):
        (big if (lab[sl] == i).sum() > 60000 else small).append(list((sl[0].start, sl[0].stop, sl[1].start, sl[1].stop)))
    # efeitos soltos (estrelinhas, faíscas, confete) entram na pose mais próxima
    for sm in small:
        cy, cx = (sm[0] + sm[1]) / 2, (sm[2] + sm[3]) / 2
        b = min(big, key=lambda g: ((g[0] + g[1]) / 2 - cy) ** 2 + ((g[2] + g[3]) / 2 - cx) ** 2)
        b[0], b[1], b[2], b[3] = min(b[0], sm[0]), max(b[1], sm[1]), min(b[2], sm[2]), max(b[3], sm[3])
    boxes = [(slice(g[0], g[1]), slice(g[2], g[3])) for g in big]
    boxes.sort(key=lambda s: (round((s[0].start + s[0].stop) / 2 / (im.height / 2)), s[1].start))
    for j, sl in enumerate(boxes, 1):
        m = (lab == lab[sl][lab[sl] > 0][0]) if False else None
        sub = im.crop((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
        bb = sub.getbbox(); sub = sub.crop(bb)
        sub.save(f"assets/mascotes/originais/poses/folha-{n}-{j}.png", optimize=True); print(n, j, sub.size)
