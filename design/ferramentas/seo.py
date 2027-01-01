"""Auditoria de busca do site montado. Só biblioteca padrão (o PyYAML é usado se existir, para ler a malha de links).

  python design/ferramentas/seo.py auditar <pasta com o site montado> [--md relatorio.md] [--json relatorio.json]

A pasta é a saída do Jekyll (bash design/ferramentas/montar.sh <pasta>) ou da prévia sem Ruby (previa.py). O sitemap só
é conferido na saída do Jekyll, porque a prévia sem Ruby não conhece site.pages.

Sai com código 1 se houver ERRO. É erro:
  título repetido ou com mais de 60 letras; descrição ausente, repetida ou com mais de 155 letras;
  nenhum H1 ou mais de um; imagem sem alt ou sem width e height; link interno quebrado; canonical errado;
  JSON-LD que não abre ou sem os blocos da casa; página fora do sitemap (e página noindex ou rascunho dentro dele);
  travessão no texto visível; palavra vetada pelo Provimento 205/2021 da OAB.
Link para página em rascunho (published: false ou rascunho: true no front matter) não é erro: sai em lista à parte.
Cada achado vem com a frente dona da página, para a correção ir a quem escreve aquele arquivo."""
import collections, datetime, html, json, pathlib, re, sys, urllib.parse
from html.parser import HTMLParser

try: sys.stdout.reconfigure(encoding='utf-8')
except AttributeError: pass
RAIZ = pathlib.Path(__file__).resolve().parents[2]
TITULO_MAX, DESCRICAO_MAX = 60, 155
VETADAS = re.compile(r'(?<![\wÀ-ÿ])(gr[áa]tis|gratuit[oa]s?|gratuitamente|especialistas?|agende|garantid[oa]s?)(?![\wÀ-ÿ])', re.I)
GARANTIA_DE_PROCESSO = re.compile(r'(d[íi]vida|d[ée]bito|execu[çc][ãa]o|cr[ée]dito|ju[íi]zo|inscri[çc]|penhora|seguro|fian[çc]a|dep[óo]sito)', re.I)
TRAVESSAO = re.compile(r'[\u2014\u2013\u2015]')
MUDOS = {'script', 'style', 'template', 'code', 'pre', 'kbd', 'samp'}
VAZIOS = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
ID_SITE, ID_PESSOA = '/#site', '/sobre/#rafael'


class Pagina(HTMLParser):
    """Uma página montada: o que a busca lê e o texto que a pessoa vê."""

    def __init__(s, texto):
        super().__init__(convert_charrefs=True)
        s.title = s.canonical = s.lang = ''; s.meta = collections.defaultdict(list); s.h1 = []; s.links = []; s.recursos = []
        s.imgs = []; s.ld = []; s.ids = set(); s.visivel = []; s.atributos = []; s.links_corpo = []; s.palavras = 0
        s._em = None; s._buf = ''; s._mudo = 0; s._pilha = []; s._main = 0
        s.feed(texto); s.close()

    def handle_starttag(s, t, a):
        a = dict(a)
        if t not in VAZIOS: s._pilha.append(t)
        if a.get('id'): s.ids.add(a['id'])
        if a.get('name') and t == 'a': s.ids.add(a['name'])
        if t == 'html': s.lang = a.get('lang', '')
        elif t == 'meta':
            s.meta[(a.get('name') or a.get('property') or a.get('http-equiv') or '').lower()].append(a.get('content') or '')
        elif t == 'link':
            rel = (a.get('rel') or '').lower().split()
            if 'canonical' in rel: s.canonical = a.get('href', '')
            if a.get('href') and not {'canonical', 'alternate'} & set(rel): s.recursos.append(a['href'])
        elif t == 'a' and a.get('href') is not None:
            s.links.append(a['href'])
            if s._main: s.links_corpo.append(a['href'])
        elif t == 'img': s.imgs.append(a)
        elif t == 'main': s._main += 1
        if t in ('img', 'script', 'source', 'iframe', 'video', 'audio') and a.get('src'): s.recursos.append(a['src'])
        for conj in (a.get('srcset'), a.get('imagesrcset')):
            if conj: s.recursos += [x.strip().split()[0] for x in conj.split(',') if x.strip()]
        for k in ('alt', 'title', 'aria-label', 'placeholder'):
            if a.get(k): s.atributos.append((k, a[k]))
        if (t == 'title' and not s.title and 'svg' not in s._pilha) or t == 'h1' or (t == 'script' and a.get('type') == 'application/ld+json'):
            s._em, s._buf = t, ''
        if t in MUDOS: s._mudo += 1

    def handle_endtag(s, t):
        if t in MUDOS and s._mudo: s._mudo -= 1
        if t == 'main' and s._main: s._main -= 1
        if t in s._pilha:
            while s._pilha and s._pilha.pop() != t: pass
        if t == s._em:
            b = re.sub(r'\s+', ' ', s._buf).strip()
            if t == 'title': s.title = b
            elif t == 'script': s.ld.append(s._buf)
            else: s.h1.append(b)
            s._em = None

    def handle_data(s, d):
        if s._em: s._buf += d
        if not s._mudo and 'head' not in s._pilha and d.strip():
            s.visivel.append(d)
            if s._main: s.palavras += len(d.split())


def config():
    """url e baseurl do _config.yml, sem depender do PyYAML."""
    t = (RAIZ / '_config.yml').read_text(encoding='utf-8')
    pega = lambda k: (re.search(r'(?m)^%s:\s*"?([^"\n#]*)"?' % k, t) or [None, ''])[1].strip()
    return pega('url').rstrip('/'), pega('baseurl').rstrip('/'), t


def frente_de(texto):
    m = re.match(r'---\r?\n(.*?)\r?\n---', texto, re.S)
    return m[1] if m else None


def rascunhos(cfg):
    """Endereços das páginas com published: false ou rascunho: true, lidos na fonte."""
    fora = {'design', '_site', 'node_modules', '_includes', '_layouts', '_data', '.git', '.github', 'assets'}
    achou = {}
    for p in RAIZ.rglob('*'):
        r = p.relative_to(RAIZ)
        if not p.is_file() or p.suffix not in ('.html', '.md') or r.parts[0] in fora: continue
        try: fm = frente_de(p.read_text(encoding='utf-8-sig'))
        except (UnicodeDecodeError, OSError): continue
        if fm is None or not re.search(r'(?m)^(published:\s*false|rascunho:\s*true)\s*$', fm): continue
        perma = re.search(r'(?m)^permalink:\s*"?([^"\n]+)"?', fm)
        if perma: u = perma[1].strip()
        elif r.parts[0] == '_posts': u = '/diario/%s/' % r.stem[11:]
        elif r.parts[0].startswith('_'):   # coleção: /nome/arquivo/, a não ser que o _config.yml diga outro permalink
            nome = r.parts[0][1:]; molde = re.search(r'(?ms)^collections:.*?^  %s:.*?permalink:\s*"?([^"\n]+)"?' % re.escape(nome), cfg)
            caminho = '/'.join(r.with_suffix('').parts[1:]); caminho = caminho.removesuffix('/index').removesuffix('index')
            u = (molde[1].strip() if molde else '/:collection/:path/').replace(':collection', nome).replace(':path', caminho).replace(':name', r.stem).replace(':title', r.stem)
        else:
            u = '/' + r.as_posix(); u = u.removesuffix('index.html').removesuffix('index.md')
            if u.endswith('.md'): u = u[:-3] + '.html'
        achou[u] = r.as_posix()
    return achou


def dona(u):
    """A frente que escreve a página, pelo endereço."""
    if u == '/': return 'página inicial'
    for pre, nome in (('/ferramentas/', 'ferramentas'), ('/guias/', 'guias'), ('/reforma-tributaria/', 'guias'), ('/atuacao/', 'atuação'),
                      ('/contadores/', 'atuação'), ('/videos/', 'vídeos e redes')):
        if u.startswith(pre): return nome
    if re.match(r'/diario/.+', u): return 'textos do diário (_posts)'
    return 'páginas da base'


def malha():
    arq = RAIZ / '_data' / 'malha.yml'
    if not arq.exists(): return []
    try: import yaml
    except ImportError: return []
    return (yaml.safe_load(arq.read_text(encoding='utf-8')) or {}).get('links') or []


def nos_do_grafo(bloco):
    if isinstance(bloco, list): return [n for b in bloco for n in nos_do_grafo(b)]
    if isinstance(bloco, dict): return bloco['@graph'] if isinstance(bloco.get('@graph'), list) else [bloco]
    return []


def refs(no, achou):
    """Todo {"@id": x} sem mais nada é uma referência a outro nó."""
    if isinstance(no, dict):
        if set(no) == {'@id'}: achou.add(no['@id'])
        for v in no.values(): refs(v, achou)
    elif isinstance(no, list):
        for v in no: refs(v, achou)


def confere_ld(p, u, site, e):
    """O JSON-LD abre, traz os blocos da casa e segue o que a documentação do Google pede (lida em 31/12/2026)."""
    nos = []
    for bruto in p.ld:
        try: nos += nos_do_grafo(json.loads(bruto))
        except ValueError as x: e('json-ld', f'JSON-LD que não abre: {x}'); return
    if not nos: e('json-ld', 'página sem JSON-LD'); return
    tipos = collections.Counter(t for n in nos for t in ([n.get('@type')] if isinstance(n.get('@type'), str) else n.get('@type') or []))
    ids = {n.get('@id') for n in nos if n.get('@id')}
    if site + ID_SITE not in ids: e('json-ld', 'falta o WebSite com @id ' + site + ID_SITE)
    if site + ID_PESSOA not in ids: e('json-ld', 'falta o Person com @id ' + site + ID_PESSOA)
    pend = set(); refs(nos, pend)
    for r in sorted(pend - ids): e('json-ld', 'referência a @id que não está na página: ' + r)
    for t, n in tipos.items():
        if n > 1 and t in ('WebSite', 'BreadcrumbList', 'BlogPosting', 'ProfilePage', 'WebApplication', 'CollectionPage'): e('json-ld', f'{n} blocos {t} na mesma página: o _includes/schema.html já escreve esse bloco, e o da página sai')
    for n in nos:
        t = n.get('@type'); falta = lambda *cs: [c for c in cs if not n.get(c)]
        if t == 'WebSite' and (falta('name', 'url') or n['name'] != 'Rafael Maldonado Canesso'): e('json-ld', 'WebSite sem name e url, ou com outro nome de site')
        if t == 'Person':
            if falta('name', 'url', 'sameAs', 'identifier', 'alumniOf', 'knowsAbout'): e('json-ld', 'Person incompleto: ' + ', '.join(falta('name', 'url', 'sameAs', 'identifier', 'alumniOf', 'knowsAbout')))
            if 'address' in n: e('json-ld', 'Person com endereço')
        if t == 'ProfilePage':
            if falta('mainEntity'): e('json-ld', 'ProfilePage sem mainEntity')
            pessoa = next((x for x in nos if x.get('@id') == (n.get('mainEntity') or {}).get('@id')), {})
            if not pessoa.get('hasCredential'): e('json-ld', 'Person de /sobre/ sem hasCredential')
        if t in ('BlogPosting', 'Article'):
            if falta('headline', 'datePublished', 'dateModified', 'author', 'image'): e('json-ld', f'{t} sem ' + ', '.join(falta('headline', 'datePublished', 'dateModified', 'author', 'image')))
            a = n.get('author') or {}
            if a.get('@id') != site + ID_PESSOA: e('json-ld', f'{t} com autor fora do @id da casa')
            for c in ('datePublished', 'dateModified'):
                if n.get(c) and not re.match(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d([+-]\d\d:\d\d|Z)$', n[c]): e('json-ld', f'{t}: {c} fora do formato ISO 8601 com fuso: {n[c]}')
            if n.get('datePublished') and n.get('dateModified') and n['dateModified'][:10] < n['datePublished'][:10]: e('json-ld', f'{t}: dateModified antes de datePublished')
        if t == 'WebApplication' and tipos[t] == 1:
            if falta('name', 'offers', 'applicationCategory', 'operatingSystem'): e('json-ld', 'WebApplication sem ' + ', '.join(falta('name', 'offers', 'applicationCategory', 'operatingSystem')))
            if 'aggregateRating' in n or 'review' in n: e('json-ld', 'WebApplication com nota ou avaliação: só se for verdadeira')
        if t == 'BreadcrumbList':
            itens = n.get('itemListElement') or []
            if len(itens) < 2: e('json-ld', 'trilha com menos de dois itens')
            for i, it in enumerate(itens, 1):
                if it.get('position') != i or not it.get('name'): e('json-ld', f'trilha: item {i} sem nome ou fora de ordem')
                if i < len(itens) and not str(it.get('item', '')).startswith(site + '/'): e('json-ld', f'trilha: item {i} sem endereço do site')
        if t in ('LegalService', 'Attorney', 'FAQPage', 'HowTo'): e('json-ld', f'{t} não entra neste site')
    if u == '/' and 'WebPage' not in tipos: e('json-ld', 'página inicial sem WebPage')
    if u == '/sobre/' and 'ProfilePage' not in tipos: e('json-ld', '/sobre/ sem ProfilePage')
    if re.match(r'/diario/.+', u) and 'BlogPosting' not in tipos: e('json-ld', 'texto do diário sem BlogPosting')
    if re.match(r'/ferramentas/.+', u) and not u.endswith('/tabela/') and 'WebApplication' not in tipos: e('json-ld', 'calculadora sem WebApplication (falta ferramenta: "Nome" no front matter)')
    if u not in ('/', '/404.html') and 'BreadcrumbList' not in tipos: e('json-ld', 'página interna sem trilha (BreadcrumbList)')


def trecho(texto, m, n=38):
    a, b = max(m.start() - n, 0), min(m.end() + n, len(texto))
    return re.sub(r'\s+', ' ', texto[a:b]).strip()


def auditar(pasta):
    raiz = pathlib.Path(pasta); site, base, cfg = config(); site += base
    rasc = rascunhos(cfg); pags = {}
    for p in sorted(raiz.rglob('*.html')):
        rel = p.relative_to(raiz).as_posix()
        if rel.split('/')[0] in ('assets', 'capturas', 'design') or rel.startswith('google'): continue
        t = p.read_text(encoding='utf-8')
        if '<html' not in t or 'http-equiv="refresh"' in t: continue
        pags['/' + rel.removesuffix('index.html')] = Pagina(t)
    achados = []   # (nível, tipo, endereço, texto)
    para_rascunho = collections.defaultdict(set); recebe = collections.Counter(); recebe_corpo = collections.Counter()
    vistos = {'título': collections.defaultdict(list), 'descrição': collections.defaultdict(list)}
    existe = lambda alvo: alvo in pags or (raiz / alvo.lstrip('/')).is_file() or (raiz / alvo.lstrip('/') / 'index.html').is_file()

    for u, p in pags.items():
        def e(tipo, txt, nivel='ERRO'): achados.append((nivel, tipo, u, txt))
        oculta = u == '/404.html' or any('noindex' in x for x in p.meta.get('robots', []))
        d = (p.meta.get('description') or [''])[0].strip()
        if not oculta: vistos['título'][p.title].append(u); vistos['descrição'][d].append(u)
        if not p.title: e('título', 'sem <title>')
        elif len(p.title) > TITULO_MAX: e('título', f'título com {len(p.title)} letras (o teto é {TITULO_MAX}): {p.title}')
        if not d: e('descrição', 'sem descrição')
        elif len(d) > DESCRICAO_MAX: e('descrição', f'descrição com {len(d)} letras (o teto é {DESCRICAO_MAX})')
        if len(p.meta.get('description', [])) > 1: e('descrição', 'mais de uma meta description')
        if len(p.h1) != 1: e('h1', f'{len(p.h1)} H1 na página' + (': ' + ' | '.join(p.h1) if p.h1 else ''))
        if not p.canonical: e('canonical', 'sem canonical')
        elif p.canonical != site + u: e('canonical', f'canonical {p.canonical} no lugar de {site + u}')
        if p.lang != 'pt-BR': e('html', 'html sem lang="pt-BR"')
        if 'viewport' not in p.meta: e('html', 'sem viewport')
        if (p.meta.get('og:url') or [site + u])[0] != site + u: e('canonical', 'og:url diferente do canonical')
        for i in p.imgs:
            nome = (i.get('src') or '')[-70:]
            if 'alt' not in i: e('imagem', 'imagem sem alt: ' + nome)
            if not i.get('width') or not i.get('height'): e('imagem', 'imagem sem width e height: ' + nome)
        confere_ld(p, u, site, e)
        # links e arquivos internos
        for l, de_link in [(x, True) for x in dict.fromkeys(p.links)] + [(x, False) for x in dict.fromkeys(p.recursos)]:
            q = urllib.parse.urlparse(l.strip())
            if q.scheme in ('mailto', 'tel', 'data', 'javascript', 'blob', 'whatsapp'): continue
            if q.scheme or q.netloc:
                if l.startswith(site + '/') or l == site: q = urllib.parse.urlparse(l[len(site):] or '/')
                else: continue
            cam = urllib.parse.unquote(q.path)
            if base and cam.startswith(base + '/'): cam = cam[len(base):]
            alvo = u if not cam else cam if cam.startswith('/') else urllib.parse.urljoin(u, cam)
            if alvo in rasc and de_link: para_rascunho[alvo].add(u)
            if not existe(alvo):
                if alvo in rasc: continue
                e('link', ('link' if de_link else 'arquivo') + ' interno quebrado: ' + l)
                continue
            if not de_link: continue
            if alvo in pags and alvo != u: recebe[alvo] += 1
            if q.fragment and '=' not in q.fragment and alvo in pags and urllib.parse.unquote(q.fragment) not in pags[alvo].ids: e('link', 'âncora que não existe: ' + l, 'aviso')
        for l in dict.fromkeys(p.links_corpo):
            q = urllib.parse.urlparse(l)
            if not q.scheme and not q.netloc and q.path.startswith('/') and q.path != u and q.path in pags: recebe_corpo[q.path] += 1
        # texto que a pessoa lê: corpo, título, descrição e textos alternativos
        leitura = [('texto', x) for x in p.visivel] + [('título', p.title), ('descrição', d)] + p.atributos
        vistos_aqui = set()
        for onde, x in leitura:
            for m in TRAVESSAO.finditer(x):
                c = (onde, trecho(x, m))
                if c not in vistos_aqui: vistos_aqui.add(c); e('travessão', f'travessão em {onde}: "{c[1]}"')
            for m in VETADAS.finditer(x):
                c = (onde, m[0].lower(), trecho(x, m))
                if c in vistos_aqui: continue
                vistos_aqui.add(c)
                # "dívida garantida por seguro" é termo de processo, e não promessa: vira aviso, para alguém ler
                if m[0].lower().startswith('garantid') and GARANTIA_DE_PROCESSO.search(x[max(m.start() - 40, 0):m.end() + 30]): e('oab', f'"{m[0]}" parece termo de processo (garantia da dívida); confira: "{c[2]}"', 'aviso')
                else: e('oab', f'palavra vetada "{m[0]}" em {onde}: "{c[2]}"')
        if u in rasc: e('rascunho', 'página em rascunho montada nesta pasta (fonte: ' + rasc[u] + ')', 'nota')

    for campo, mapa in vistos.items():
        for v, us in mapa.items():
            if v and len(us) > 1: achados.append(('ERRO', campo, us[0], f'{campo} repetido em {", ".join(us)}: {v[:90]}'))

    # sitemap
    mapa = raiz / 'sitemap.xml'; no_mapa = []
    if mapa.exists():
        x = mapa.read_text(encoding='utf-8'); no_mapa = [html.unescape(l) for l in re.findall(r'<loc>([^<]+)</loc>', x)]
        try:
            import xml.dom.minidom; xml.dom.minidom.parseString(x.encode('utf-8'))
        except Exception as erro: achados.append(('ERRO', 'sitemap', '/sitemap.xml', f'sitemap.xml não é XML válido: {erro}'))
    if site + '/' not in no_mapa:
        achados.append(('aviso', 'sitemap', '/sitemap.xml', 'sitemap sem a página inicial: esta pasta não veio do Jekyll (ou não tem sitemap), e a conferência do sitemap foi pulada'))
    else:
        dentro = {l[len(site):] for l in no_mapa if l.startswith(site)}
        for l in no_mapa:
            if not l.startswith(site + '/'): achados.append(('ERRO', 'sitemap', '/sitemap.xml', 'endereço de outro domínio no sitemap: ' + l))
        for l, n in collections.Counter(no_mapa).items():
            if n > 1: achados.append(('ERRO', 'sitemap', '/sitemap.xml', 'endereço repetido no sitemap: ' + l))
        for u, p in pags.items():
            oculta = u == '/404.html' or any('noindex' in x for x in p.meta.get('robots', []))
            if oculta and u in dentro: achados.append(('ERRO', 'sitemap', u, 'página noindex dentro do sitemap'))
            elif u in rasc and u in dentro: achados.append(('ERRO', 'sitemap', u, 'página em rascunho dentro do sitemap'))
            elif not oculta and u not in rasc and u not in dentro: achados.append(('ERRO', 'sitemap', u, 'página fora do sitemap'))
        for u in sorted(dentro - set(pags)): achados.append(('ERRO', 'sitemap', u, 'o sitemap lista um endereço que não foi montado'))
        for m in re.finditer(r'<lastmod>([^<]+)</lastmod>', mapa.read_text(encoding='utf-8')):
            if not re.match(r'\d{4}-\d\d-\d\d(T[\d:]+([+-]\d\d:\d\d|Z))?$', m[1]) or m[1][:10] > datetime.date.today().isoformat(): achados.append(('ERRO', 'sitemap', '/sitemap.xml', 'lastmod inválido ou no futuro: ' + m[1]))
        for l in re.findall(r'<image:loc>([^<]+)</image:loc>', mapa.read_text(encoding='utf-8')):
            l = html.unescape(l)
            if l.startswith(site) and not existe(l[len(site):]): achados.append(('ERRO', 'sitemap', '/sitemap.xml', 'imagem do sitemap que não existe: ' + l))
    robos = raiz / 'robots.txt'
    if not robos.exists() or (site + '/sitemap.xml') not in robos.read_text(encoding='utf-8'): achados.append(('ERRO', 'sitemap', '/robots.txt', 'robots.txt sem a linha Sitemap: ' + site + '/sitemap.xml'))

    for u, p in pags.items():
        if u in ('/', '/404.html') or u in rasc: continue
        if recebe[u] == 0: achados.append(('aviso', 'malha', u, 'nenhuma página aponta para ela'))
        elif recebe_corpo[u] < 3: achados.append(('aviso', 'malha', u, f'{recebe_corpo[u]} link(s) de entrada vindos do corpo de outra página (a meta é três)'))

    # um achado igual em quase todas as páginas vem do layout ou de um include: sai uma vez só
    conta = collections.Counter((n, t, x) for n, t, _, x in achados)
    comuns = {k for k, v in conta.items() if v >= max(4, len(pags) * 0.6)}
    final = [(n, t, u, x, dona(u)) for n, t, u, x in achados if (n, t, x) not in comuns]
    final += [(n, t, '(todas as páginas)', f'{x} [em {conta[(n, t, x)]} páginas]', 'base (layout e includes)') for n, t, x in comuns]
    tecnico = {'canonical', 'json-ld', 'sitemap', 'html'}   # o que sai do layout e do schema.html; bloco repetido é da página que o escreveu
    final = [(n, t, u, x, 'SEO técnico' if t in tecnico and 'ferramenta: "Nome"' not in x and ' blocos ' not in x else d) for n, t, u, x, d in final]

    # malha de links: o que _data/malha.yml pede e a página ainda não tem
    falta_malha, espera_malha = [], []
    for l in malha():
        de, para = l.get('de'), (l.get('para') or '').split('#')[0]
        if de not in pags or de in rasc or para in rasc or not existe(para): espera_malha.append(l); continue
        if not any(urllib.parse.urlparse(h).path == para for h in pags[de].links_corpo): falta_malha.append(l)
    return dict(pasta=str(raiz), site=site, paginas=sorted(pags), achados=sorted(final, key=lambda a: (a[4], a[0] != 'ERRO', a[2], a[1])),
                para_rascunho={k: sorted(v) for k, v in sorted(para_rascunho.items())}, rascunhos=rasc,
                falta_malha=falta_malha, espera_malha=espera_malha)


def relatorio(r):
    o = []; ac = r['achados']; n = collections.Counter(a[0] for a in ac)
    o.append(f'# Auditoria de busca: {len(r["paginas"])} páginas em {r["pasta"]}')
    o.append(f'\nFeita em {datetime.date.today():%d/%m/%Y}. {n["ERRO"]} erros, {n["aviso"]} avisos.\n')
    por = collections.defaultdict(list)
    for a in ac: por[a[4]].append(a)
    for frente in sorted(por, key=lambda f: (f != 'SEO técnico', f)):
        erros = sum(1 for a in por[frente] if a[0] == 'ERRO')
        o.append(f'\n## {frente}: {erros} erros, {len(por[frente]) - erros} avisos e notas\n')
        for nivel, tipo, u, x, _ in por[frente]: o.append(f'- {nivel} [{tipo}] `{u}` {x}')
    o.append('\n## Links para página em rascunho (não contam como erro)\n')
    if not r['para_rascunho']: o.append('Nenhum.')
    for alvo, de in r['para_rascunho'].items(): o.append(f'- `{alvo}` ({r["rascunhos"][alvo]}) recebe link de {len(de)} página(s): {", ".join(de[:8])}{" e outras" if len(de) > 8 else ""}')
    o.append(f'\n## Rascunhos na fonte: {len(r["rascunhos"])}\n')
    for u, f in sorted(r['rascunhos'].items()): o.append(f'- `{u}` ({f})')
    if r['falta_malha'] or r['espera_malha']:
        o.append(f'\n## Malha de links (_data/malha.yml): {len(r["falta_malha"])} links a escrever, {len(r["espera_malha"])} à espera de página\n')
        por_pagina = collections.defaultdict(list)
        for l in r['falta_malha']: por_pagina[l['de']].append(l)
        for de, ls in sorted(por_pagina.items()):
            o.append(f'- `{de}` ({dona(de)}) ainda não aponta, no corpo, para:')
            for l in ls: o.append(f'  - `{l["para"]}`, com o texto "{l.get("texto", "")}"')
    return '\n'.join(o) + '\n'


def main():
    a = sys.argv[1:]; saidas = {}
    for chave in ('--md', '--json'):
        if chave in a: i = a.index(chave); saidas[chave] = a[i + 1]; del a[i:i + 2]
    if len(a) != 2 or a[0] != 'auditar': raise SystemExit(__doc__)
    r = auditar(a[1]); texto = relatorio(r); print(texto)
    if '--md' in saidas: pathlib.Path(saidas['--md']).write_text(texto, encoding='utf-8')
    if '--json' in saidas: pathlib.Path(saidas['--json']).write_text(json.dumps(r, ensure_ascii=False, indent=1), encoding='utf-8')
    sys.exit(1 if any(x[0] == 'ERRO' for x in r['achados']) else 0)


if __name__ == '__main__': main()
