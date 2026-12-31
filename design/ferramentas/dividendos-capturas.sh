#!/bin/sh
# Refaz as capturas da calculadora de dividendos. Antes: python design/ferramentas/previa.py design/_previa-dividendos
# e python -m http.server 8961 --bind 127.0.0.1 --directory design/_previa-dividendos (confira se a porta está livre).
SAIDA=design/_previa-dividendos/capturas BASE=${BASE:-http://127.0.0.1:8961/} node design/capturas-base/captura.mjs design/ferramentas/dividendos-plano.json 2>&1 | grep -v favicon
python - <<'PY'
import json, base64, io, os
from PIL import Image
aqui = 'design/_previa-dividendos/capturas'
for nome in ['dividendos-1440-inteira', 'dividendos-390-inteira']:
    d = json.load(open(os.path.join(aqui, f'_{nome}.json')))
    out = Image.new('RGB', (d['l'], d['h']), 'white')
    for p in d['partes']: out.paste(Image.open(io.BytesIO(base64.b64decode(p['dados']))).convert('RGB'), (0, p['y']))
    out.save(os.path.join(aqui, nome + '.png')); os.remove(os.path.join(aqui, f'_{nome}.json')); print(nome, out.size)
PY
