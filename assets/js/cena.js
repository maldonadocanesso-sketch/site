/* FORJA · camada 2: o Hefesto reiluminado em WebGL puro, sem biblioteca.
   A foto vira matéria: o mapa de profundidade dá o relevo, a rolagem leva a luz da forja
   em volta da estátua e o cursor carrega uma brasa que acende o mármore de perto.
   A <img> continua embaixo. Se algo falhar aqui, é ela que fica. */

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

/* Em ordem: paralaxe, normal (forma do mapa de profundidade, grão da foto), mármore sem a luz da foto, luz da forja
   dando a volta, contraluz com fio de brasa, brasa do cursor, forja respirando. */
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D uFoto, uProf;
uniform vec2 uEsc, uDes, uTexel, uCur;
uniform float uT, uAsp, uCurF, uTempo, uZoom;

float prof(vec2 u){ return texture2D(uProf, u).r; }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
float vulto(vec2 u){ return smoothstep(.03, .12, lum(texture2D(uFoto, u).rgb)) * smoothstep(.15, .30, prof(u)); }
vec2 beira(vec2 u, vec2 r){ return vec2(vulto(u + vec2(r.x, 0.)) - vulto(u - vec2(r.x, 0.)), vulto(u + vec2(0., r.y)) - vulto(u - vec2(0., r.y))); }

void main(){
  vec2 uv = (v - .5) / uZoom + .5;
  uv = uv * uEsc + uDes;
  float d0 = prof(uv);
  vec2 mov = (uCur - vec2(.5)) * vec2(-.016, -.011) * uCurF + vec2(0., (uT - .3) * .018);
  uv += mov * (d0 - .30);
  vec3 c = texture2D(uFoto, uv).rgb;
  float d = prof(uv);
  float m = smoothstep(.20, .40, d);
  vec2 e = uTexel * 3.5, f = uTexel * 1.3;
  float dx = prof(uv + vec2(e.x, 0.)) - prof(uv - vec2(e.x, 0.));
  float dy = prof(uv + vec2(0., e.y)) - prof(uv - vec2(0., e.y));
  float degrau = abs(dx) + abs(dy);
  dx = clamp(dx, -.03, .03); dy = clamp(dy, -.03, .03);
  float lx = lum(texture2D(uFoto, uv + vec2(f.x, 0.)).rgb) - lum(texture2D(uFoto, uv - vec2(f.x, 0.)).rgb);
  float ly = lum(texture2D(uFoto, uv + vec2(0., f.y)).rgb) - lum(texture2D(uFoto, uv - vec2(0., f.y)).rgb);
  vec3 n = normalize(vec3(-(dx * 7.5 + lx * .9), -(dy * 7.5 + ly * .9), 1.));

  vec3 P = vec3(uv.x * uAsp, uv.y, d * .5);
  float l = lum(c);
  vec3 liso = mix(vec3(.42), c / max(l, .07) * .42, .42) * vec3(1., .94, .84);
  vec3 alb = mix(c, liso, .52 * m);

  float t = smoothstep(0., 1., uT);
  float a = mix(-.35, 3.45, t);
  vec3 C = vec3(.735 * uAsp, .52, .0);
  float z1 = mix(.62, -.08, smoothstep(.52, .98, uT));
  vec3 L1 = C + vec3(-cos(a) * .95, sin(a) * .62 - .04, z1);
  vec3 Ld = L1 - P; float dist = length(Ld); Ld /= dist;
  float dif = max(dot(n, Ld), 0.);
  float at = 1. / (1. + dist * dist * 1.35);
  float I1 = mix(3.0, 2.0, t);
  vec3 quente = mix(vec3(1., .86, .68), vec3(1., .60, .32), smoothstep(.5, .95, uT));
  vec3 frio = vec3(.030, .036, .050) * (1. - .6 * smoothstep(.8, 1., uT));
  vec3 relit = alb * (frio + quente * dif * at * I1);
  vec3 Hh = normalize(Ld + vec3(0., 0., 1.));
  relit += quente * pow(max(dot(n, Hh), 0.), 26.) * .09 * m * at * I1;
  float fase = smoothstep(.56, .84, uT);
  float ang = mix(2.55, 1.15, smoothstep(.56, 1., uT));
  vec2 dirL = vec2(cos(ang), sin(ang));
  vec2 b1 = beira(uv, uTexel * 1.25), b2 = beira(uv, uTexel * 6.);
  float f1 = clamp(length(b1) * 1.25, 0., 1.), f2 = clamp(length(b2) * .9, 0., 1.);
  float lado1 = .04 + .96 * smoothstep(-.15, .75, dot(-normalize(b1 + 1e-5), dirL));
  float lado2 = .03 + .97 * smoothstep(-.1, .8, dot(-normalize(b2 + 1e-5), dirL));
  vec3 brasaFio = vec3(1., .46, .17);
  vec3 penumbra = c * vec3(.17, .145, .13) + alb * quente * dif * at * .22;
  float tremor = .93 + .07 * sin(uTempo * 6.3 + uv.y * 31.);
  relit = mix(relit, penumbra, fase);
  relit += (brasaFio * f1 * lado1 * .95 + vec3(1., .58, .28) * f1 * f1 * lado1 * .22 + brasaFio * f2 * lado2 * .2) * fase * tremor;

  vec3 Lc = vec3(uCur.x * uAsp, uCur.y, d * .5 + .14) - P; float dc = length(Lc); Lc /= dc;
  float tor = max(dot(n, Lc), 0.) / (1. + dc * dc * 46.);
  vec3 brasa = alb * vec3(1., .52, .22) * tor * 2.6 * uCurF * (.92 + .08 * sin(uTempo * 9.));

  float k = smoothstep(.015, .15, uT);
  vec3 cor = mix(c, relit, k) + brasa * mix(.5, 1., k);
  cor += c * (1. - m) * (.18 * sin(uTempo * 2.3) + .12 * sin(uTempo * 5.1)) * smoothstep(.25, .0, uv.x) * step(.02, l);
  gl_FragColor = vec4(cor, 1.);
}`;

function carrega(src) {
  /* decode(): a imagem abre fora da linha principal */
  return new Promise((ok, erro) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = erro; i.src = src; });
}

export default async function inicia({ palco, foto, mapa, parado }) {
  const tela = document.createElement('canvas');
  tela.className = 'cena'; tela.setAttribute('aria-hidden', 'true');
  const gl = tela.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  /* o shader compila enquanto as imagens chegam; só se pergunta o resultado quando está pronto */
  const paralelo = gl.getExtension('KHR_parallel_shader_compile');
  const faz = (tipo, txt) => { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); return s; };
  const prog = gl.createProgram(), sv = faz(gl.VERTEX_SHADER, VERT), sf = faz(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, sv); gl.attachShader(prog, sf); gl.linkProgram(prog); gl.flush();

  if (!foto.complete) await new Promise(r => foto.addEventListener('load', r, { once: true }));
  const [imgFoto, imgProf] = await Promise.all([carrega(foto.currentSrc || foto.src), carrega(mapa)]);
  if (paralelo) for (let i = 0; i < 240 && !gl.getProgramParameter(prog, paralelo.COMPLETION_STATUS_KHR); i++) await new Promise(r => setTimeout(r, 16));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || gl.getShaderInfoLog(sf) || gl.getShaderInfoLog(sv));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const textura = (img, n) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const U = {}; ['uFoto', 'uProf', 'uEsc', 'uDes', 'uTexel', 'uCur', 'uT', 'uAsp', 'uCurF', 'uTempo', 'uZoom'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  await new Promise(r => setTimeout(r, 0));
  textura(imgFoto, 0); textura(imgProf, 1);
  gl.uniform1i(U.uFoto, 0); gl.uniform1i(U.uProf, 1);
  const iw = imgFoto.naturalWidth, ih = imgFoto.naturalHeight;
  gl.uniform1f(U.uAsp, iw / ih); gl.uniform2f(U.uTexel, 1 / iw, 1 / ih);

  let W = 0, H = 0, esc = [1, 1], des = [0, 0];
  function mede() {
    const r = palco.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr));
    tela.width = W; tela.height = H; gl.viewport(0, 0, W, H);
    /* a mesma conta de object-fit: cover da <img>, com o mesmo object-position */
    const op = getComputedStyle(foto).objectPosition.split(' '), px = parseFloat(op[0]) / 100, py = parseFloat(op[1]) / 100;
    const e = Math.max(r.width / iw, r.height / ih), vw = r.width / (iw * e), vh = r.height / (ih * e);
    esc = [vw, vh]; des = [(1 - vw) * px, (1 - vh) * (1 - py)];
    gl.uniform2f(U.uEsc, esc[0], esc[1]); gl.uniform2f(U.uDes, des[0], des[1]);
  }
  mede(); new ResizeObserver(mede).observe(palco);

  const alvo = { t: 0, cx: .7, cy: .55, f: 0 }, at = { t: 0, cx: .7, cy: .55, f: 0 };
  let naTela = true, rodando = false, perdido = false, t0 = performance.now();
  function quadro(agora) {
    rodando = false;
    if (perdido) return;
    const s = parado ? 1 : .085;
    at.t += (alvo.t - at.t) * (parado ? 1 : .11); at.cx += (alvo.cx - at.cx) * s; at.cy += (alvo.cy - at.cy) * s; at.f += (alvo.f - at.f) * (parado ? 1 : .05);
    gl.uniform1f(U.uT, at.t); gl.uniform2f(U.uCur, at.cx, at.cy); gl.uniform1f(U.uCurF, at.f);
    gl.uniform1f(U.uTempo, (agora - t0) / 1000); gl.uniform1f(U.uZoom, 1 + at.t * .09);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (naTela && !document.hidden) pede();
  }
  function pede() { if (!rodando) { rodando = true; requestAnimationFrame(quadro); } }
  new IntersectionObserver(es => { naTela = es[0].isIntersecting; if (naTela) pede(); }).observe(palco);
  document.addEventListener('visibilitychange', pede);
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); perdido = true; tela.classList.remove('viva'); palco.classList.remove('tem-cena'); });

  if (parado) tela.style.transition = 'none';
  palco.querySelector('picture').after(tela);
  quadro(performance.now());
  requestAnimationFrame(() => tela.classList.add('viva'));
  pede();

  return {
    progresso(p) { alvo.t = p; pede(); },
    cursor(x, y) {
      const r = palco.getBoundingClientRect();
      if (y < r.top || y > r.bottom) { alvo.f = 0; return; }
      alvo.cx = ((x - r.left) / r.width) * esc[0] + des[0];
      alvo.cy = (1 - (y - r.top) / r.height) * esc[1] + des[1];
      alvo.f = 1; pede();
    }
  };
}
