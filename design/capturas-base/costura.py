"""Costura as telas de uma captura 'inteira' feita pelo captura.mjs:  python capturas/costura.py <nome>"""
import json, base64, io, os, sys
from PIL import Image
aqui = os.path.dirname(os.path.abspath(__file__)); nome = sys.argv[1]
d = json.load(open(os.path.join(aqui, f"_{nome}.json")))
out = Image.new("RGB", (d["l"], d["h"]), "white")
for p in d["partes"]: out.paste(Image.open(io.BytesIO(base64.b64decode(p["dados"]))).convert("RGB"), (0, p["y"]))
out.save(os.path.join(aqui, nome + ".png")); os.remove(os.path.join(aqui, f"_{nome}.json")); print(nome, out.size)
if len(sys.argv) > 2:   # fatias para revisão
    n = int(sys.argv[2])
    for i, y in enumerate(range(0, d["h"], n)): out.crop((0, y, d["l"], min(y + n, d["h"]))).save(os.path.join(aqui, f"_f{i}.png"))
