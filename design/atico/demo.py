"""Monta design/atico/demo.html a partir de demo.liquid, com os includes de verdade (_includes/figura.html e
anfora.html) e o Liquid mínimo da prévia (design/ferramentas/previa.py). A página fica fora da publicação.

  python design/atico/demo.py
  python -m http.server 8765 --bind 127.0.0.1     (na raiz do repositório)
  abrir http://127.0.0.1:8765/design/atico/demo.html"""
import pathlib, sys
import yaml

AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent / 'ferramentas'))
import previa

s = previa.Site(base='../..')          # a página mora em design/atico: os endereços sobem duas pastas
figs = s.cfg['data']['figuras']
s.cfg['data']['demo'] = {
    'secoes': [k for k, v in figs.items() if v.get('secao')],
    'cenas': [k for k, v in figs.items() if v.get('area')],
    'atuacao': yaml.safe_load(previa.ler(AQUI / 'demo-cenas.yml')),
}
saida = s.render(s.parse(previa.ler(AQUI / 'demo.liquid')), {'site': s.cfg, 'page': {}})
(AQUI / 'demo.html').write_text(saida, encoding='utf-8')
print('demo.html:', len(saida) // 1024, 'kB,', len(figs), 'figuras')
