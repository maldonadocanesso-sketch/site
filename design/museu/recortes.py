# Prepara as obras do blog: fundo igual ao da página, bordas apagadas e três recortes.
import sys, os, numpy as np
from PIL import Image, ImageFilter
S, OUT = sys.argv[1], sys.argv[2]; so = set(sys.argv[3:]); os.makedirs(OUT, exist_ok=True)
FUNDO = np.array([13, 11, 9], float)
# foco da miniatura: centro x, centro y, lado (fração da altura)
FOCO = dict(hefesto=(.52,.22,.46), mnemosine=(.40,.40,.72), atena=(.51,.30,.62), temis=(.43,.36,.78), prometeu=(.53,.28,.56), mascara=(.5,.47,.98), atlas=(.52,.34,.80), inacabado=(.48,.34,.70),
  nike=(.45,.36,.80), colunas=(.35,.5,1), jano=(.495,.47,1), cratera=(.53,.55,.98), cronos=(.47,.34,.70), hermes=(.46,.30,.62), escriba=(.42,.52,.80), sisifo=(.42,.42,.86), midas=(.80,.46,.66), leitor=(.49,.28,.56), estratos=(.49,.5,.94), condor=(.45,.26,.56), cornucopia=(.32,.52,.78), coruja=(.50,.30,.58))
# retrato: escala extra, deslocamento x (fração da largura do quadro)
RET = dict(midas=(1.5,-.20), cornucopia=(1.28,.10), sisifo=(1.18,0), condor=(1.12,0), temis=(1.0,0), cronos=(1.1,0), nike=(1.08,0), hefesto=(1.04,.0), escriba=(1.12,0))
PRETO = dict(jano=17, atlas=13, mascara=13, mnemosine=11)
def limpar(a, borda, p=9):
    a = np.clip(a - p, 0, None) * 255 / (255 - p)
    h, w = a.shape[:2]
    def rampa(n, m0, m1):
        r = np.ones(n); 
        for k, m in ((0, m0), (1, m1)):
            m = max(2, int(n * m)); s = np.linspace(0, 1, m); s = s * s * (3 - 2 * s)
            if k == 0: r[:m] *= s
            else: r[-m:] *= s[::-1]
        return r
    l, r, t, b = borda
    m = rampa(w, l, r)[None, :] * rampa(h, t, b)[:, None]
    return a * m[..., None]
def fechar(a): return Image.fromarray(np.clip(FUNDO + a * (255 - FUNDO) / 255, 0, 255).round().astype('uint8'))
def quadro(a, W, H, esc, ox, oy):  # cola a imagem (sem fundo) num quadro WxH
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); im = im.resize((round(im.width * esc), round(im.height * esc)), Image.LANCZOS)
    if esc > 1: im = im.filter(ImageFilter.UnsharpMask(1.2, 40, 2))
    q = Image.new('RGB', (W, H)); q.paste(im, (round(ox), round(oy))); return np.asarray(q, float)
for f in sorted(os.listdir(S)):
    n = f[:-4]
    if so and n not in so: continue
    a = np.asarray(Image.open(f'{S}/{f}').convert('RGB'), float)
    if n == 'hefesto': a = a * np.array([1.06, 1.0, .90])
    bordas = dict(hefesto=(.10,.06,.02,.05), mnemosine=(.10,.12,.02,.16), sisifo=(.09,.04,.02,.07), atlas=(.12,.13,.02,.05), mascara=(.22,.22,.02,.05), jano=(.2,.2,.02,.03), cratera=(.12,.12,.02,.04), inacabado=(.15,.2,.02,.02), coruja=(.2,.2,.02,.02))
    a = limpar(a, bordas.get(n, (.02, .02, .012, .02)), PRETO.get(n, 9))
    h, w = a.shape[:2]; lum = a.max(2); forte = lum > 46
    cols = np.where(forte.mean(0) > .012)[0]; lins = np.where(forte.mean(1) > .006)[0]
    x0, x1, y0, y1 = cols[0], cols[-1], lins[0], lins[-1]
    # deitada: corta o vazio dos lados, a escultura encosta à direita
    m = int(.045 * w); cx0, cx1 = max(0, x0 - m), min(w, x1 + m)
    if n == 'hefesto': cx0 = 0
    if n in ('mnemosine', 'colunas'): cx0, cx1 = 0, w
    d = fechar(a[:, cx0:cx1]); d.save(f'{OUT}/{n}.webp', quality=84, method=6)
    # em pé
    W, H = 900, 1125; bw, bh = x1 - x0, y1 - y0; e, dx = RET.get(n, (1, 0))
    esc = min(W * .86 / bw, H * .66 / bh) * e
    ox = W / 2 - (x0 + x1) / 2 * esc + dx * W; alt = bh * esc; oy = H * .37 - alt / 2 - y0 * esc if alt < H * .6 else H * .055 - y0 * esc
    fechar(quadro(a, W, H, esc, ox, oy)).save(f'{OUT}/{n}-ret.webp', quality=82, method=6)
    # miniatura
    fx, fy, lado = FOCO[n]; L = lado * h; X, Y = fx * w - L / 2, max(0, fy * h - L / 2) if n not in ('jano',) else fy * h - L / 2
    esc = 360 / L; fechar(quadro(a, 360, 360, esc, -X * esc, -Y * esc)).save(f'{OUT}/{n}-min.webp', quality=80, method=6)
    print(n, d.size, (x0, y0, x1, y1), *[os.path.getsize(f'{OUT}/{n}{s}.webp') // 1024 for s in ('', '-ret', '-min')])
