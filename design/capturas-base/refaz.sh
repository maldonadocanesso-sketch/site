#!/bin/sh
# Refaz todas as capturas da frente base. Antes: python design/ferramentas/previa.py design/_previa-base
# e, dentro de design/_previa-base, python -m http.server 8763 --bind 127.0.0.1
cd "$(dirname "$0")/../.." || exit 1
BASE=http://127.0.0.1:8763/ GPU=1 node design/capturas-base/captura.mjs design/capturas-base/plano.json || exit 1
for f in design/capturas-base/_*.json; do n=$(basename "$f" .json); python design/capturas-base/costura.py "${n#_}"; done
