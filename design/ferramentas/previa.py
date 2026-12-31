"""Prévia local do site sem Ruby: monta as páginas com um Liquid mínimo, só com o que este repositório usa.
Serve para ver o layout e rodar a auditoria. Não substitui o Jekyll: Markdown e {% seo %} são aproximações.
Uso, na raiz: python design/ferramentas/previa.py <pasta-de-saida> [--base /caminho] [--url https://dominio]
Precisa de PyYAML."""
import datetime, html, json, pathlib, re, shutil, sys, unicodedata, urllib.parse
import yaml

RAIZ = pathlib.Path(__file__).resolve().parents[2]
TOK = re.compile(r'(\{%-?.*?-?%\}|\{\{-?.*?-?\}\})', re.S)
FORA = {'design', 'CLAUDE.md', 'README.md', '_data', '_includes', '_layouts', '_posts', '_config.yml', '.git', '.gitignore'}


def ler(p):
    return p.read_text(encoding='utf-8-sig').replace('\r\n', '\n')


def frente(texto):
    m = re.match(r'---\n(.*?)\n---\n?', texto, re.S)
    return ((yaml.safe_load(m[1]) or {}), texto[m.end():]) if m else (None, texto)


def tokens(src):
    src = re.sub(r'\{%-?\s*comment\s*-?%\}.*?\{%-?\s*endcomment\s*-?%\}', lambda m: ('{%- x' if m[0].startswith('{%-') else '{% x') + (' -%}' if m[0].endswith('-%}') else ' %}'), src, flags=re.S)
    t = TOK.split(src)
    for i in range(1, len(t), 2):
        if t[i][2] == '-': t[i - 1] = t[i - 1].rstrip()
        if t[i][-3] == '-': t[i + 1] = t[i + 1].lstrip()
    return t


def montar(t, i=0, fim=()):
    """Devolve (nós, posição, etiqueta que fechou)."""
    nos = []
    while i < len(t):
        x = t[i]; i += 1
        if x.startswith('{{'): nos.append(('v', x[2:-2].strip('-').strip())); continue
        if not x.startswith('{%'):
            if x: nos.append(('t', x))
            continue
        c = x[2:-2].strip('-').strip(); nome = c.split()[0]
        if nome in fim: return nos, i, c
        if nome == 'if':
            ramos, cond = [], c[2:]
            while True:
                corpo, i, f = montar(t, i, ('elsif', 'else', 'endif')); ramos.append((cond, corpo))
                if f == 'endif': break
                cond = f[5:] if f.startswith('elsif') else None
            nos.append(('if', ramos))
        elif nome == 'for':
            corpo, i, _ = montar(t, i, ('endfor',)); nos.append(('for', c[3:].strip(), corpo))
        elif nome in ('assign', 'include', 'seo'): nos.append((nome, c[len(nome):].strip()))
        elif nome != 'x': raise SystemExit('etiqueta sem suporte: ' + c)
    if fim: raise SystemExit('faltou fechar: ' + str(fim))
    return nos, i, None


class Site:
    def __init__(s, base=None, url=None):
        s.cfg = yaml.safe_load(ler(RAIZ / '_config.yml'))
        if base is not None: s.cfg['baseurl'] = base
        if url: s.cfg['url'] = url
        s.cfg['data'] = {p.stem: yaml.safe_load(ler(p)) for p in (RAIZ / '_data').glob('*.yml')}
        s.cfg['time'] = datetime.datetime.now().astimezone()
        s.cache = {}
        posts = []
        for p in sorted((RAIZ / '_posts').glob('*.md')):
            fm, corpo = frente(ler(p)); d = fm['date']
            if isinstance(d, str): d = datetime.datetime.strptime(d, '%Y-%m-%d %H:%M:%S %z')
            if not isinstance(d, datetime.datetime): d = datetime.datetime(d.year, d.month, d.day)
            d = d.replace(tzinfo=d.tzinfo or datetime.timezone(datetime.timedelta(hours=-3)))
            if d > s.cfg['time']: continue
            fm.update(date=d, layout='post', url='/diario/%s/' % p.stem[11:], content=markdown(s.render(s.parse(corpo), {'site': s.cfg, 'page': fm}))); posts.append(fm)
        posts.sort(key=lambda f: f['date'], reverse=True)
        for i, f in enumerate(posts):
            f['next'] = {k: posts[i - 1][k] for k in ('url', 'title')} if i else None
            f['previous'] = {k: posts[i + 1][k] for k in ('url', 'title')} if i + 1 < len(posts) else None
        s.cfg['posts'] = posts

    # expressões
    def atomo(s, e, a):
        e = e.strip()
        if re.fullmatch(r'"[^"]*"|\'[^\']*\'', e): return e[1:-1]
        if re.fullmatch(r'-?\d+', e): return int(e)
        if e in ('true', 'false', 'nil'): return {'true': True, 'false': False, 'nil': None}[e]
        v = a
        for p in re.findall(r'[\w-]+|\[[^\]]+\]', e):
            if p[0] == '[': p = s.atomo(p[1:-1], a)
            if isinstance(v, list): v = {'size': len(v), 'first': v[0] if v else None}[p] if isinstance(p, str) else v[p]
            elif isinstance(v, dict): v = v.get(p, len(v) if p == 'size' else None)
            elif isinstance(v, str) and p == 'size': v = len(v)
            else: return None
        return v

    def valor(s, e, a):
        ps = re.findall(r'(?:"[^"]*"|\'[^\']*\'|[^|"\'])+', e); v = s.atomo(ps[0], a)
        for p in ps[1:]:
            n, _, r = p.strip().partition(':')
            v = s.filtro(n.strip(), v, [s.atomo(x, a) for x in re.findall(r'(?:"[^"]*"|\'[^\']*\'|[^,"\'])+', r)] if r else [], a)
        return v

    def filtro(s, n, v, r, a):
        t = '' if v is None else str(v); c = s.cfg
        if n == 'relative_url': return c['baseurl'] + '/' + t.lstrip('/')
        if n == 'absolute_url': return t if t.startswith('http') else c['url'] + c['baseurl'] + '/' + t.lstrip('/')
        if n == 'default': return r[0] if v in (None, False, '') else v
        if n == 'append': return t + str(r[0])
        if n == 'remove': return t.replace(r[0], '')
        if n == 'remove_first': return t.replace(r[0], '', 1)
        if n == 'strip': return t.strip()
        if n == 'downcase': return t.lower()
        if n == 'upcase': return t.upper()
        if n == 'capitalize': return t[:1].upper() + t[1:].lower()
        if n == 'first': return (v[0] if v else None) if isinstance(v, list) else None
        if n == 'join': return str(r[0] if r else ' ').join(str(x) for x in (v or []))
        if n == 'at_most': return min(v, r[0])
        if n == 'times': return int(v or 0) * r[0]
        if n == 'strip_newlines': return t.replace('\n', '')
        if n == 'date_to_xmlschema' and isinstance(v, str): return v
        if n == 'replace': return t.replace(r[0], r[1])
        if n == 'split':  # como no Ruby: os vazios do fim caem
            ps = t.split(r[0]) if t else []
            while ps and ps[-1] == '': ps.pop()
            return ps
        if n == 'last': return v[-1] if v else None
        if n == 'size': return len(v or [])
        if n == 'plus': return int(v or 0) + r[0]
        if n == 'minus': return int(v or 0) - r[0]
        if n == 'divided_by': return v // r[0]
        if n == 'at_least': return max(v, r[0])
        if n == 'jsonify': return json.dumps(v, ensure_ascii=False)
        if n == 'url_encode': return urllib.parse.quote_plus(t)
        if n == 'number_of_words': return len(t.split())
        if n == 'slice': return t[r[0]:r[0] + (r[1] if len(r) > 1 else 1)]
        if n == 'escape': return html.escape(t)
        if n == 'strip_html': return re.sub(r'<[^>]+>', '', t)
        if n == 'truncatewords': p = t.split(); return ' '.join(p[:r[0]]) + ('...' if len(p) > r[0] else '')
        if n == 'where': return [x for x in (v or []) if x.get(r[0]) == r[1]]
        if n == 'group_by_exp':
            g = {}
            for x in v: g.setdefault(str(s.valor(r[1], {**a, r[0]: x})), []).append(x)
            return [{'name': k, 'items': i} for k, i in g.items()]
        if n == 'date':
            if isinstance(v, str): v = datetime.datetime.fromisoformat(v.replace('Z', '+00:00'))
            if isinstance(v, datetime.date) and not isinstance(v, datetime.datetime): v = datetime.datetime(v.year, v.month, v.day)
            return str(int(v.timestamp())) if r[0] == '%s' else v.strftime(r[0])
        if n == 'date_to_xmlschema': return v.isoformat()
        raise SystemExit('filtro sem suporte: ' + n)

    def cond(s, e, a):
        if ' or ' in e: return any(s.cond(x, a) for x in e.split(' or '))
        if ' and ' in e: return all(s.cond(x, a) for x in e.split(' and '))
        m = re.match(r'(.+?)\s*(==|!=|>=|<=|>|<|\bcontains\b)\s*(.+)$', e.strip())
        if not m: return s.atomo(e, a) not in (None, False)
        x, y = s.atomo(m[1], a), s.atomo(m[3], a)
        if m[2] == 'contains': return y in (x or '')
        return {'==': lambda: x == y, '!=': lambda: x != y, '>': lambda: x > y, '<': lambda: x < y, '>=': lambda: x >= y, '<=': lambda: x <= y}[m[2]]()

    def render(s, nos, a):
        o = []
        for n in nos:
            if n[0] == 't': o.append(n[1])
            elif n[0] == 'v': v = s.valor(n[1], a); o.append('' if v is None else str(v))
            elif n[0] == 'assign': k, _, e = n[1].partition('='); a[k.strip()] = s.valor(e.strip(), a)
            elif n[0] == 'seo': o.append(s.seo(a['page']))
            elif n[0] == 'if':
                for c, corpo in n[1]:
                    if c is None or s.cond(c, a): o.append(s.render(corpo, a)); break
            elif n[0] == 'for':
                m = re.match(r'(\w+) in ([\w.\[\]"-]+)(.*)', n[1]); l = s.atomo(m[2], a) or []
                if isinstance(l, dict): l = [[k, v] for k, v in l.items()]
                fora = a.get('forloop')
                op = dict(re.findall(r'(offset|limit):\s*(\d+)', m[3])); i0 = int(op.get('offset', 0)); l = l[i0:i0 + int(op.get('limit', len(l)))]
                for i, x in enumerate(l):
                    a[m[1]] = x; a['forloop'] = dict(index=i + 1, index0=i, first=i == 0, last=i == len(l) - 1, length=len(l)); o.append(s.render(n[2], a))
                a['forloop'] = fora
            elif n[0] == 'include':
                arq, _, r = n[1].partition(' ')
                par = {k: s.atomo(v, a) for k, v in re.findall(r'(\w+)=("[^"]*"|\'[^\']*\'|[\w.]+)', r)}
                antes = a.get('include'); a['include'] = par
                o.append(s.render(s.parse(ler(RAIZ / '_includes' / arq)), a)); a['include'] = antes
        return ''.join(o)

    def parse(s, src):
        if src not in s.cache: s.cache[src] = montar(tokens(src))[0]
        return s.cache[src]

    def seo(s, p):
        c, e = s.cfg, lambda t: html.escape(str(t)); t = p.get('title') or c['title']
        cheio = t if t == c['title'] else t + ' | ' + c['title']; u = s.filtro('absolute_url', p['url'], [], {})
        img = s.filtro('absolute_url', p.get('image') or '/assets/img/og-padrao.jpg', [], {})
        return (f'<title>{e(cheio)}</title>\n<meta name="description" content="{e(p.get("description") or c["description"])}">\n'
                f'<link rel="canonical" href="{e(u)}">\n<meta property="og:title" content="{e(t)}">\n<meta property="og:image" content="{e(img)}">')

    def pagina(s, fm, corpo):
        a = {'site': s.cfg, 'page': fm}
        fora = fm['content'] if fm.get('layout') == 'post' and 'content' in fm else s.render(s.parse(corpo), a)
        leiaute = fm.get('layout')
        while leiaute:
            lf, lc = frente(ler(RAIZ / '_layouts' / (leiaute + '.html')))
            fora = s.render(s.parse(lc), {'site': s.cfg, 'page': fm, 'content': fora}); leiaute = (lf or {}).get('layout')
        return fora


def ident(t):
    """O id que o kramdown (input GFM) dá ao título."""
    t = re.sub(r'<[^>]+>', '', t).lower()
    return re.sub(r'[^\w\- ]', '', unicodedata.normalize('NFC', t)).replace(' ', '-')


def linha(t):
    t = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)(\{:[^}]*\})?', r'<a href="\2">\1</a>', t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    return re.sub(r'(?<![\w*])\*([^*\n]+)\*', r'<em>\1</em>', t)


def markdown(t):
    o = []
    for b in re.split(r'\n\s*\n', t.strip()):
        b = b.strip('\n')
        if m := re.match(r'(#+) (.+)', b): n = len(m[1]); o.append(f'<h{n} id="{ident(m[2])}">{linha(m[2])}</h{n}>')
        elif b.startswith('<'): o.append(b)
        elif b.startswith('>'): o.append('<blockquote><p>' + linha(re.sub(r'(?m)^> ?', '', b)) + '</p></blockquote>')
        elif re.match(r'[-*] |\d+\. ', b):
            tag = 'ol' if b[0].isdigit() else 'ul'
            o.append(f'<{tag}>' + ''.join('<li>' + linha(x) + '</li>' for x in re.split(r'(?m)^(?:[-*]|\d+\.) ', b)[1:]) + f'</{tag}>')
        elif b.startswith('|'):
            ls = [[linha(c.strip()) for c in x.strip().strip('|').split('|')] for x in b.split('\n') if not re.match(r'^[|\s:-]+$', x)]
            o.append('<table>' + ''.join('<tr>' + ''.join(f'<{"td" if i else "th"}>{c}</{"td" if i else "th"}>' for c in x) + '</tr>' for i, x in enumerate(ls)) + '</table>')
        else: o.append('<p>' + linha(b) + '</p>')
    return '\n'.join(o)


def main():
    arg = sys.argv[1:]; op = {arg[i]: arg[i + 1] for i in range(1, len(arg) - 1, 2)}
    s = Site(op.get('--base'), op.get('--url')); saida = pathlib.Path(arg[0]) / s.cfg['baseurl'].strip('/'); n = 0
    saida.mkdir(parents=True, exist_ok=True)
    arquivos = [p for p in RAIZ.rglob('*') if p.is_file() and p.relative_to(RAIZ).parts[0] not in FORA and not p.relative_to(RAIZ).parts[0].startswith('.')]
    # site.static_files, para o layout poder perguntar se um arquivo existe (só o campo path)
    s.cfg['static_files'] = [{'path': '/' + p.relative_to(RAIZ).as_posix()} for p in arquivos if p.suffix not in ('.html', '.md', '.xml')]
    for p in arquivos:
        r = p.relative_to(RAIZ)
        d = saida / r; d.parent.mkdir(parents=True, exist_ok=True)
        fm, corpo = frente(ler(p)) if p.suffix in ('.html', '.xml', '.txt', '.json') else (None, '')
        if fm is None: shutil.copyfile(p, d); continue
        fm['url'] = fm.get('permalink') or '/' + r.as_posix().removesuffix('index.html')
        d.write_text(s.pagina(fm, corpo), encoding='utf-8'); n += 1
    for f in s.cfg['posts']:
        d = saida / f['url'].strip('/'); d.mkdir(parents=True, exist_ok=True)
        (d / 'index.html').write_text(s.pagina(f, ''), encoding='utf-8'); n += 1
    print(n, 'páginas em', saida)


if __name__ == '__main__': main()
