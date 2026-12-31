"""Fatia uma captura alta em pedaços para conferência: python ver.py <arquivo.png> [altura-do-pedaco] [largura-final]"""
import sys, os
from PIL import Image
f = sys.argv[1]; h = int(sys.argv[2]) if len(sys.argv) > 2 else 2700; lf = int(sys.argv[3]) if len(sys.argv) > 3 else 0
im = Image.open(f); base = os.path.splitext(f)[0]
for i, y in enumerate(range(0, im.height, h)):
    p = im.crop((0, y, im.width, min(y + h, im.height)))
    if lf: p = p.resize((lf, round(p.height * lf / p.width)))
    p.save(f"{base}_p{i}.png")
print(im.size, i + 1)
