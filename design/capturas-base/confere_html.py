"""Conferência de HTML sem instalar nada: etiqueta sem fechar ou fechada fora de ordem, atributo repetido,
bloco dentro de <p>, link dentro de link, botão dentro de link, id repetido e JSON-LD que não abre.
Uso: python design/capturas-base/confere_html.py <pasta-da-previa>"""
import json, pathlib, sys
from html.parser import HTMLParser
VAZIAS = set('area base br col embed hr img input link meta source track wbr'.split())
BLOCOS = set('div p ul ol li section article header footer nav main aside figure table form h1 h2 h3 h4 h5 h6 blockquote pre fieldset details dl'.split())
OPCIONAIS = set('p li dt dd option tr td th thead tbody tfoot colgroup caption'.split())
FRASE_SO = set('span b i em strong a small label button h1 h2 h3 h4 h5 h6 p summary output time cite q'.split())

class C(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.pilha = []; s.erros = []; s.ids = {}; s.ld = None; s.lds = []; s.svg = 0
    def e(s, m): s.erros.append((s.getpos()[0], m))
    def handle_starttag(s, t, attrs):
        nomes = [a for a, _ in attrs]
        for a in set(nomes):
            if nomes.count(a) > 1: s.e(f'atributo repetido {a} em <{t}>')
        for a, v in attrs:
            if a == 'id': s.ids[v] = s.ids.get(v, 0) + 1
        if t == 'svg': s.svg += 1
        if s.svg and t != 'svg':
            return  # dentro de svg as etiquetas podem fechar em si mesmas; handle_startendtag cuida
        if t in VAZIAS: return
        ab = [x for x, _ in s.pilha]
        if t in BLOCOS and ab and ab[-1] == 'p' and t != 'p': s.e(f'<{t}> dentro de <p> (o navegador fecha o parágrafo antes)')
        if t in BLOCOS - {'p'}:
            for x in reversed(ab):
                if x in BLOCOS: break
                if x in ('span', 'b', 'em', 'strong', 'small', 'label', 'i') and t not in ('p',): s.e(f'<{t}> dentro de <{x}>'); break
        if t == 'a' and 'a' in ab: s.e('<a> dentro de <a>')
        if t in ('button', 'a', 'input', 'select') and ('button' in ab or (t != 'a' and 'a' in ab)): s.e(f'<{t}> interativo dentro de {"<button>" if "button" in ab else "<a>"}')
        if t == 'p' and ab and ab[-1] == 'p': s.pilha.pop()
        if t == 'li' and ab and ab[-1] == 'li': s.pilha.pop()
        if t == 'script' and dict(attrs).get('type') == 'application/ld+json': s.ld = ''
        s.pilha.append((t, s.getpos()[0]))
    def handle_startendtag(s, t, attrs):
        if not s.svg and t not in VAZIAS: s.e(f'<{t}/> fechada em si mesma fora de svg')
        for a, v in attrs:
            if a == 'id': s.ids[v] = s.ids.get(v, 0) + 1
    def handle_endtag(s, t):
        if t == 'svg': s.svg -= 1
        if s.svg and t != 'svg': return
        if t in VAZIAS: return
        if t == 'script' and s.ld is not None:
            try: json.loads(s.ld)
            except Exception as x: s.e('JSON-LD inválido: ' + str(x))
            s.lds.append(s.ld); s.ld = None
        ab = [x for x, _ in s.pilha]
        if t not in ab: s.e(f'</{t}> sem abertura'); return
        while s.pilha:
            x, l = s.pilha.pop()
            if x == t: break
            if x not in OPCIONAIS: s.e(f'<{x}> da linha {l} não foi fechada antes de </{t}>')
    def handle_data(s, d):
        if s.ld is not None: s.ld += d

ruim = 0; paginas = 0
for f in sorted(pathlib.Path(sys.argv[1]).rglob('*.html')):
    if f.name.startswith('google'): continue
    paginas += 1; c = C(); c.feed(f.read_text(encoding='utf-8')); c.close()
    for x, l in c.pilha:
        if x not in OPCIONAIS: c.erros.append((l, f'<{x}> ficou aberta até o fim'))
    for k, n in c.ids.items():
        if n > 1: c.erros.append((0, f'id repetido: {k} ({n} vezes)'))
    if not c.lds: c.erros.append((0, 'sem JSON-LD'))
    if c.erros:
        ruim += 1; print(f.relative_to(sys.argv[1]).as_posix())
        vistos = set()
        for l, m in c.erros:
            if m in vistos: continue
            vistos.add(m); print(f'   linha {l}: {m}')
print(f'{paginas} páginas, {ruim} com achado')
