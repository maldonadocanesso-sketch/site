# Gera o site de redirecionamento que fica em VEIGALAW/diario-tributario.
# Uso: python design/ferramentas/redireciona.py <prévia do domínio novo> <pasta de saída>
import pathlib, shutil, sys
NOVO = 'https://rafaelcanesso.com'
previa, saida = map(pathlib.Path, sys.argv[1:3])
raiz = pathlib.Path(__file__).resolve().parents[2]
MOLDE = '''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Diário Tributário mudou de endereço</title>
<link rel="canonical" href="{u}">
<script>location.replace({destino} + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0; url={u}">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body><p>O Diário Tributário agora está em <a href="{u}">{u}</a>.</p></body>
</html>
'''
paginas = []
for f in sorted(previa.rglob('index.html')):
    c = f.parent.relative_to(previa).as_posix()
    c = '/' if c == '.' else '/%s/' % c
    paginas.append(c)
    d = saida / c.strip('/'); d.mkdir(parents=True, exist_ok=True)
    (d / 'index.html').write_text(MOLDE.format(u=NOVO + c, destino='"%s"' % (NOVO + c)), 'utf-8', newline='\n')
(saida / '404.html').write_text(MOLDE.format(u=NOVO + '/', destino='"%s" + location.pathname.replace(/^\\/diario-tributario/, "")' % NOVO), 'utf-8', newline='\n')
(saida / '.nojekyll').write_text('')
(saida / 'README.md').write_text('O Diário Tributário mudou para %s/. Aqui ficam só os redirecionamentos dos links antigos.\n' % NOVO, 'utf-8', newline='\n')
for v in raiz.glob('google*.html'): shutil.copy(v, saida)
(saida / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join('<url><loc>https://veigalaw.github.io/diario-tributario%s</loc></url>\n' % c for c in paginas) + '</urlset>\n', 'utf-8', newline='\n')
print(len(paginas), 'redirecionamentos')
