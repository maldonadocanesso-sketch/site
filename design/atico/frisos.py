"""Frisos do Ático em SVG, desenhados por código. Todos repetem na horizontal e servem de máscara de uma cor só.

  python design/atico/frisos.py

Saída em assets/img/atico/: friso-meandro.svg, friso-linguas.svg, friso-raios.svg, friso-ondas.svg (geometria pura)
e friso-procissao.svg (o contorno do friso de procissão do protótipo, traçado com o OpenCV: precisa de opencv-python).
A altura de todos é 24 no viewBox, menos a procissão, que tem 400."""
import pathlib, re

EPS = 1.0   # tolerância do traçado da procissão, em pixels do original
RAIZ = pathlib.Path(__file__).resolve().parents[2]
SAIDA = RAIZ / 'assets' / 'img' / 'atico'
PROCISSAO = RAIZ / 'design' / 'prototipos' / 'atico' / 'img' / 'friso-procissao.webp'


def svg(larg, alt, miolo):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {larg} {alt}" width="{larg}" height="{alt}">{miolo}</svg>\n'


def meandro():
    # a grega: dois filetes e a chave que entra e volta, módulo de 32
    return svg(32, 24, '<path d="M0 1.5H32M0 22.5H32M26 22.5V7H8V16.5H19V11.5" fill="none" stroke="#000" stroke-width="3"/>')


def linguas():
    return svg(14, 24, '<path d="M2 0H12V17a5 5 0 0 1-10 0Z"/>')


def raios():
    return svg(16, 24, '<path d="M0 24 8 0 16 24Z"/>')


def ondas():
    # a onda que corre ("cão correndo"): uma voluta por módulo de 30, sobre um filete
    return svg(30, 24, '<path d="M0 22.5H30" fill="none" stroke="#000" stroke-width="3"/>'
                       '<path d="M0 21C0 9 7 2.5 16 2.5c6.5 0 10.5 4 10.5 8.8 0 4-2.8 6.7-6.3 6.7-2.9 0-4.7-1.9-4.7-4.2 0-1.8 1.3-3 2.9-3" '
                       'fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>')


def procissao(folga=60, eps=EPS):
    import cv2, numpy as np
    from PIL import Image
    a = np.asarray(Image.open(PROCISSAO).getchannel('A'))
    h, w = a.shape; k = 2                                    # traça no dobro para o contorno cair no meio do pixel
    g = cv2.resize(a, (w * k, h * k), interpolation=cv2.INTER_CUBIC)
    _, b = cv2.threshold(g, 127, 255, cv2.THRESH_BINARY)
    cs, _ = cv2.findContours(b, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    d = []
    for c in cs:
        if cv2.contourArea(c) < 14 * k * k: continue          # cisco
        p = cv2.approxPolyDP(c, eps * k, True).reshape(-1, 2) / k
        if len(p) < 3: continue
        p = p + [folga / 2, 0]
        q = np.round(np.stack([p, (p + np.roll(p, -1, axis=0)) / 2], 1).reshape(-1, 2) * 2).astype(int)   # vértice, ponto médio, vértice...
        n = lambda v: re.sub(r'^(-?)0\.', r'\1.', f'{v / 2:g}')
        ini = q[-1]; s = f'M{n(ini[0])} {n(ini[1])}q'; at = ini          # curvas quadráticas pelos pontos médios, em coordenada relativa
        for i in range(0, len(q), 2):
            c, f = q[i] - at, q[i + 1] - at; at = q[i + 1]
            s += ' '.join(n(v) for v in (*c, *f)) + ' '
        d.append(re.sub(r' (?=-)', '', s.strip()) + 'z')
    return svg(w + folga, h, '<path fill-rule="evenodd" d="' + ''.join(d) + '"/>')


if __name__ == '__main__':
    SAIDA.mkdir(parents=True, exist_ok=True)
    for nome, f in (('meandro', meandro), ('linguas', linguas), ('raios', raios), ('ondas', ondas), ('procissao', procissao)):
        d = SAIDA / f'friso-{nome}.svg'; d.write_text(f(), encoding='utf-8'); print(d.name, f'{d.stat().st_size / 1024:.1f} kB')
