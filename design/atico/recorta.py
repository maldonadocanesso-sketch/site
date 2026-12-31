"""Figuras do Ático: do mestre (verniz preto sobre terracota chapada) para a máscara de alfa, em duas larguras.

  python design/atico/recorta.py            todas
  python design/atico/recorta.py temis ...  só as chaves citadas

Entrada: design/atico/mestres/<fonte>.png (gerado pelo Codex, ver LEIA-ME.md) ou um WebP de alfa que o protótipo
já tinha recortado (design/prototipos/atico/img). Saída: assets/img/atico/<chave>-<largura>.webp, preto puro com alfa.
A cor da figura é dada depois, por CSS (mask-image + background: currentColor). Precisa de Pillow e numpy.
No fim imprime largura e altura de cada figura, que vão para _data/figuras.yml."""
import pathlib, sys
import numpy as np
from PIL import Image

RAIZ = pathlib.Path(__file__).resolve().parents[2]
MESTRES = RAIZ / 'design' / 'atico' / 'mestres'
PROTO = RAIZ / 'design' / 'prototipos' / 'atico' / 'img'
SAIDA = RAIZ / 'assets' / 'img' / 'atico'

# chave: (fonte, largura grande, largura pequena). Fonte "proto:" vem do protótipo, já em alfa.
FIGURAS = {
    'hefesto':        ('proto:hefesto-1400.webp', 1200, 600),
    'escriba':        ('escriba.png', 800, 400),
    'ator':           ('mascara.png', 800, 400),
    'atena':          ('atena+coruja', 760, 380),
    'hermes':         ('hermes.png', 960, 480),
    'assembleia':     ('assembleia.png', 1200, 600),
    'leitor':         ('leitor.png', 800, 400),
    'filosofo':       ('filosofo.png', 960, 480),
    'temis':          ('temis.png', 720, 360),
    'prometeu':       ('prometeu.png', 800, 400),
    'sisifo':         ('sisifo-2.png', 960, 480),   # refeita na revisão: a primeira (sisifo.png) tinha pedra em disco e rampa de régua
    'coruja':         ('proto:coruja-420.webp', 420, 210),
    # as seis cenas da ânfora, na ordem das áreas de atuação
    'cena-execucao':  ('proto:cena-1.webp', 452, 226),
    'cena-acordo':    ('proto:cena-2.webp', 562, 281),
    'cena-autuacao':  ('proto:cena-3.webp', 324, 162),
    'cena-lucros':    ('proto:cena-4.webp', 581, 290),
    'cena-sucessao':  ('proto:cena-5.webp', 921, 460),
    'cena-reforma':   ('oleiro.png', 640, 320),
}


def alfa_do_mestre(caminho):
    """O fundo é a terracota (cor da borda); quanto mais escuro o pixel, mais opaco."""
    im = np.asarray(Image.open(caminho).convert('RGB'), dtype=np.float32)
    lum = im @ np.array([.299, .587, .114], dtype=np.float32)
    borda = np.concatenate([lum[:12].ravel(), lum[-12:].ravel(), lum[:, :12].ravel(), lum[:, -12:].ravel()])
    fundo, preto = float(np.median(borda)), float(np.percentile(lum, 1))
    t = np.clip((fundo - lum) / (fundo - preto), 0, 1)
    t = np.clip((t - .30) / .45, 0, 1)             # corta o ruído do fundo e fecha o preto
    a = t * t * (3 - 2 * t)
    return Image.fromarray((a * 255).astype(np.uint8), 'L')


def apara(a, folga=4):
    cx = a.point(lambda v: 255 if v > 24 else 0).getbbox()
    return a.crop((max(0, cx[0] - folga), max(0, cx[1] - folga), min(a.width, cx[2] + folga), min(a.height, cx[3] + folga)))


def atena_com_coruja():
    """A Atena do protótipo com a corujinha no chão, à direita da lança: uma figura só."""
    at = Image.open(PROTO / 'atena-700.webp').getchannel('A'); co = Image.open(PROTO / 'corujinha.webp').getchannel('A')
    co = co.resize((150, round(co.height * 150 / co.width)), Image.LANCZOS)
    tela = Image.new('L', (at.width + 36 + co.width, at.height), 0)
    tela.paste(at, (0, 0)); tela.paste(co, (at.width + 36, at.height - co.height - 6))
    return tela


def fonte(nome):
    if nome == 'atena+coruja': return atena_com_coruja()
    if nome.startswith('proto:'): return Image.open(PROTO / nome[6:]).getchannel('A')
    return alfa_do_mestre(MESTRES / nome)


def main():
    SAIDA.mkdir(parents=True, exist_ok=True)
    pedidas = sys.argv[1:] or list(FIGURAS)
    for chave in pedidas:
        nome, grande, pequena = FIGURAS[chave]
        a = apara(fonte(nome)); grande = min(grande, a.width); pequena = min(pequena, grande // 2); dims = None
        for f in SAIDA.glob(chave + '-[0-9]*.webp'): f.unlink()
        for larg in (grande, pequena):
            alt = round(a.height * larg / a.width); m = a.resize((larg, alt), Image.LANCZOS)
            niv = 8 if larg >= 700 else 16         # poucos tons de alfa e WebP sem perda: metade do peso do WebP com perda
            m = Image.fromarray((np.round(np.asarray(m, dtype=np.float32) / 255 * (niv - 1)) / (niv - 1) * 255).astype(np.uint8), 'L')
            rgba = Image.merge('RGBA', (Image.new('L', m.size, 0),) * 3 + (m,))
            d = SAIDA / f'{chave}-{larg}.webp'; rgba.save(d, 'WEBP', lossless=True, quality=100, method=6)
            dims = dims or (larg, alt); print(f'{d.name}: {larg}x{alt}, {d.stat().st_size / 1024:.1f} kB')
        print(f'  {chave}: largura {dims[0]}, altura {dims[1]}, pequena {pequena}')


if __name__ == '__main__': main()
