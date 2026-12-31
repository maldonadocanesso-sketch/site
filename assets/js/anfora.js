/* ÁTICO: a ânfora que gira com a rolagem. WebGL puro, sem biblioteca (uns 8 kB comprimido).
   Uma superfície de revolução com a pintura feita em um canvas 2D: lado A em figuras negras,
   lado B em figuras vermelhas, como nas ânforas "bilíngues" de Atenas.
   Quem carrega este módulo é o _includes/anfora.html, e só em tela larga e sem pedido de movimento reduzido.
   O include já liga a classe .em-cena antes da primeira pintura (para a página não pular depois); este módulo
   acha cada <section data-anfora>, lê as cenas da lista (data-fig de cada item) e monta o vaso. Se o WebGL
   falhar, tira a classe e a lista simples volta a valer.
   Custo na rolagem: nenhuma leitura de layout (as medidas ficam guardadas e só são refeitas quando a página
   muda de tamanho), um desenho WebGL por quadro e nada disso enquanto a seção está longe da tela. */

const raiz = getComputedStyle(document.documentElement);
const VERNIZ = raiz.getPropertyValue('--atico-verniz').trim() || '#14110F', ARGILA = raiz.getPropertyValue('--atico-argila').trim() || '#CF5F38';
const LADO_A = [0.022, 0.478], LADO_B = [0.522, 0.978]; // o trecho da volta que cada lado ocupa; as alças ficam entre eles
const TW = 2048, TH = 1024;
const ESC_X = 0.98; // no bojo, um pixel do canvas vale mais na horizontal que na vertical

/* perfil: [altura 0..1, raio] */
const PERFIL = [
  [0.000, 0.000], [0.000, 0.200], [0.012, 0.224], [0.034, 0.222], [0.050, 0.158], [0.066, 0.122],
  [0.090, 0.140], [0.150, 0.222], [0.240, 0.322], [0.340, 0.398], [0.440, 0.440], [0.520, 0.450],
  [0.600, 0.432], [0.662, 0.388], [0.712, 0.312], [0.746, 0.226], [0.768, 0.176], [0.805, 0.150],
  [0.862, 0.143], [0.905, 0.152], [0.936, 0.182], [0.958, 0.232], [0.972, 0.252], [1.000, 0.246],
  [1.000, 0.200], [0.960, 0.148], [0.900, 0.128]
];
const ALT = 2.62, RAIO = 1.8;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function malha() {
  const pts = [];
  const N = PERFIL.length, SUB = 6;
  for (let i = 0; i < N - 1; i++) {
    const a = PERFIL[Math.max(0, i - 1)], b = PERFIL[i], c = PERFIL[i + 1], d = PERFIL[Math.min(N - 1, i + 2)];
    const quina = (i === 0 || i === 22 || i === 23); // base e lábio ficam retos
    for (let s = 0; s < SUB; s++) {
      const t = s / SUB;
      pts.push(quina ? [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t] : [catmull(a[0], b[0], c[0], d[0], t), Math.max(0, catmull(a[1], b[1], c[1], d[1], t))]);
    }
  }
  pts.push(PERFIL[N - 1]);
  const SEG = 96, pos = [], nor = [], uv = [], idx = [];
  const R = pts.length;
  for (let i = 0; i < R; i++) {
    const p = pts[i], q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(R - 1, i + 1)];
    let dr = (q1[1] - q0[1]) * RAIO, dy = (q1[0] - q0[0]) * ALT;
    const L = Math.hypot(dr, dy) || 1; dr /= L; dy /= L;
    const dentro = i > 23 * SUB; // depois do lábio a parede desce por dentro
    for (let j = 0; j <= SEG; j++) {
      const u = j / SEG, f = u * Math.PI * 2, sn = Math.sin(f), cs = Math.cos(f);
      const r = p[1] * RAIO;
      pos.push(r * sn, (p[0] - 0.5) * ALT, r * cs);
      nor.push(dy * sn, -dr, dy * cs);
      uv.push(u, dentro ? 0.985 : p[0]);
    }
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < SEG; j++) {
    const a = i * (SEG + 1) + j, b = a + SEG + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  /* as duas alças, entre o lado A e o lado B */
  const bez = (t, a, b, c, d) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; };
  const yDe = h => (h - 0.5) * ALT;
  const P = [[0.27, yDe(0.905)], [0.72, yDe(0.965)], [0.80, yDe(0.810)], [0.655, yDe(0.690)]];
  const PASSOS = 26, LADOS = 10, GROSSO = 0.042;
  [0, Math.PI].forEach(f0 => {
    const base = pos.length / 3, sn = Math.sin(f0), cs = Math.cos(f0);
    for (let i = 0; i <= PASSOS; i++) {
      const t = i / PASSOS, e = 0.002;
      const ro = bez(t, P[0][0], P[1][0], P[2][0], P[3][0]), y = bez(t, P[0][1], P[1][1], P[2][1], P[3][1]);
      let tr = bez(t + e, P[0][0], P[1][0], P[2][0], P[3][0]) - ro, ty = bez(t + e, P[0][1], P[1][1], P[2][1], P[3][1]) - y;
      const L = Math.hypot(tr, ty); tr /= L; ty /= L;
      const nr = ty, ny = -tr; // normal no plano da alça
      for (let k = 0; k <= LADOS; k++) {
        const a = k / LADOS * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        // seção achatada: mais larga de lado do que de frente
        const or = nr * ca * GROSSO, oy = ny * ca * GROSSO, ot = sa * GROSSO * 1.45;
        const rr = ro + or;
        pos.push(rr * sn + ot * cs, y + oy, rr * cs - ot * sn);
        nor.push(nr * ca * sn + sa * cs, ny * ca, nr * ca * cs - sa * sn);
        uv.push(0.001, 0.985);
      }
    }
    for (let i = 0; i < PASSOS; i++) for (let k = 0; k < LADOS; k++) {
      const a = base + i * (LADOS + 1) + k, b = a + LADOS + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  });
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

/* ---------- a pintura ---------- */
function meandro(c, x0, x1, y, h, cor) {
  const u = h / 24, w = 32 * u;
  c.save(); c.strokeStyle = cor; c.lineWidth = 3 * u; c.lineCap = 'butt'; c.lineJoin = 'miter';
  const n = Math.round((x1 - x0) / w), passo = (x1 - x0) / n;
  c.beginPath();
  c.moveTo(x0, y + 1.5 * u); c.lineTo(x1, y + 1.5 * u);
  c.moveTo(x0, y + 22.5 * u); c.lineTo(x1, y + 22.5 * u);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * passo, k = passo / 32;
    c.moveTo(x + 26 * k, y + 22.5 * u); c.lineTo(x + 26 * k, y + 7 * u); c.lineTo(x + 8 * k, y + 7 * u);
    c.lineTo(x + 8 * k, y + 16.5 * u); c.lineTo(x + 19 * k, y + 16.5 * u); c.lineTo(x + 19 * k, y + 11.5 * u);
  }
  c.stroke(); c.restore();
}

/* onde fica o centro de cada cena na volta do vaso (0..1) e quanto de largura ela pode ter */
function reparte(n) {
  const a = Math.ceil(n / 2), b = n - a, centros = [], largos = [];
  for (let i = 0; i < n; i++) {
    const lado = i < a ? LADO_A : LADO_B, k = i < a ? a : b, j = i < a ? i : i - a, vao = (lado[1] - lado[0]) / k;
    centros.push(lado[0] + vao * (j + 0.5)); largos.push(vao * 0.93);
  }
  return { a, centros, largos };
}

function pinta(imgs, rep) {
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
  const c = cv.getContext('2d', { willReadFrequently: true }); // canvas em memória comum: sobe para a textura sem leitura de volta da placa
  const Y = t => (1 - t) * TH;
  const faixa = (t0, t1, cor, u0 = 0, u1 = 1) => { c.fillStyle = cor; c.fillRect(u0 * TW, Y(t1), (u1 - u0) * TW, Y(t0) - Y(t1)); };
  faixa(0, 1, VERNIZ);
  // pescoço: meandro
  faixa(0.795, 0.875, ARGILA);
  meandro(c, 0, TW, Y(0.868), Y(0.802) - Y(0.868), VERNIZ);
  // ombro: línguas
  faixa(0.700, 0.752, ARGILA);
  c.fillStyle = VERNIZ;
  const NL = 150, lw = TW / NL, ly = Y(0.752), lh = Y(0.700) - ly;
  for (let i = 0; i < NL; i++) {
    const x = i * lw + lw * 0.16, w = lw * 0.68;
    c.beginPath(); c.moveTo(x, ly); c.lineTo(x + w, ly); c.lineTo(x + w, ly + lh * 0.62);
    c.arc(x + w / 2, ly + lh * 0.62, w / 2, 0, Math.PI); c.closePath(); c.fill();
  }
  // friso principal
  const f0 = 0.300, f1 = 0.686;
  faixa(f0, f1, ARGILA, LADO_A[0], LADO_A[1]);                 // lado A: painel de argila
  faixa(f1 - 0.006, f1, ARGILA, LADO_B[0], LADO_B[1]);         // lado B: dois filetes
  faixa(f0, f0 + 0.006, ARGILA, LADO_B[0], LADO_B[1]);
  const alto = (Y(f0) - Y(f1)) * 0.86, chao = Y(f0) - (Y(f0) - Y(f1)) * 0.055;
  const aux = document.createElement('canvas'), ca = aux.getContext('2d');
  imgs.forEach((im, i) => {
    if (!im) return;
    const k = Math.min(alto / im.height, rep.largos[i] * TW / (im.width * ESC_X));
    const w = im.width * ESC_X * k, hh = im.height * k, x = rep.centros[i] * TW - w / 2, y = chao - hh;
    if (i < rep.a) { c.drawImage(im, x, y, w, hh); return; }
    aux.width = im.width; aux.height = im.height;
    ca.clearRect(0, 0, aux.width, aux.height); ca.globalCompositeOperation = 'source-over'; ca.drawImage(im, 0, 0);
    ca.globalCompositeOperation = 'source-in'; ca.fillStyle = ARGILA; ca.fillRect(0, 0, aux.width, aux.height);
    c.drawImage(aux, x, y, w, hh);
  });
  // meandro sob o friso
  faixa(0.236, 0.290, ARGILA);
  meandro(c, 0, TW, Y(0.285), Y(0.241) - Y(0.285), VERNIZ);
  // raios da base
  faixa(0.066, 0.190, ARGILA);
  c.fillStyle = VERNIZ;
  const NR = 44, rw = TW / NR, ry0 = Y(0.066), ry1 = Y(0.190);
  for (let i = 0; i < NR; i++) { c.beginPath(); c.moveTo(i * rw + rw * 0.12, ry0); c.lineTo(i * rw + rw * 0.5, ry1); c.lineTo(i * rw + rw * 0.88, ry0); c.closePath(); c.fill(); }
  return cv;
}

const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv;
uniform mat4 uProj; uniform float uGiro; uniform float uInclina; uniform float uBalanco;
varying vec3 vNor; varying vec2 vUv; varying vec3 vPos;
void main(){
  float c=cos(uGiro), s=sin(uGiro);
  vec3 p=vec3(c*aPos.x+s*aPos.z, aPos.y, -s*aPos.x+c*aPos.z);
  vec3 n=vec3(c*aNor.x+s*aNor.z, aNor.y, -s*aNor.x+c*aNor.z);
  float ci=cos(uInclina), si=sin(uInclina);
  p=vec3(p.x, ci*p.y-si*p.z, si*p.y+ci*p.z);
  n=vec3(n.x, ci*n.y-si*n.z, si*n.y+ci*n.z);
  float cb=cos(uBalanco), sb=sin(uBalanco);
  p=vec3(cb*p.x-sb*p.y, sb*p.x+cb*p.y, p.z);
  n=vec3(cb*n.x-sb*n.y, sb*n.x+cb*n.y, n.z);
  vNor=n; vUv=aUv; vPos=p;
  gl_Position=uProj*vec4(p.x, p.y, p.z-6.9, 1.0);
}`;
const FS = `
precision mediump float;
uniform sampler2D uTex;
varying vec3 vNor; varying vec2 vUv; varying vec3 vPos;
float ruido(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec3 n=normalize(vNor);
  vec3 v=normalize(vec3(-vPos.x, -vPos.y, 6.9-vPos.z));
  if(dot(n,v)<0.0) n=-n;
  vec3 l1=normalize(vec3(-0.55, 0.62, 0.72));
  vec3 l2=normalize(vec3(0.85, 0.15, 0.45));
  vec4 t=texture2D(uTex, vUv);
  float verniz=1.0-smoothstep(0.16, 0.42, t.r);
  float dif=max(dot(n,l1),0.0);
  float borda=pow(1.0-max(dot(n,v),0.0), 2.6);
  // argila: fosca, quase chapada
  float g=ruido(floor(vUv*vec2(900.0,450.0)));
  vec3 argila=t.rgb*(0.80+0.26*dif)*(0.975+0.05*g)-borda*0.16;
  // verniz: preto que brilha
  vec3 h1=normalize(l1+v), h2=normalize(l2+v);
  float e1=pow(max(dot(n,h1),0.0), 60.0)*0.46;
  float e2=pow(max(dot(n,h2),0.0), 18.0)*0.10;
  float janela=smoothstep(0.985,0.997,dot(n,h1))*0.22;
  vec3 preto=vec3(0.078,0.067,0.059)*(0.75+0.5*dif)+vec3(1.0,0.93,0.84)*(e1+e2+janela)+vec3(0.42,0.30,0.22)*borda*0.42;
  vec3 cor=mix(argila, preto, verniz);
  gl_FragColor=vec4(cor, 1.0);
}`;

function carrega(src) {
  return new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
}

/* A montagem é fatiada para não segurar a rolagem: cada passo devolve a vez ao navegador antes do seguinte. */
const folga = () => new Promise(ok => { if (window.scheduler && scheduler.yield) scheduler.yield().then(ok); else setTimeout(ok, 0); });

async function criaVaso(canvas, fontes, rep, perdeu) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  /* os shaders compilam na placa enquanto as figuras chegam; só depois de prontos se pergunta o resultado
     (perguntar antes faria a página esperar parada pela compilação) */
  const paralelo = gl.getExtension('KHR_parallel_shader_compile');
  const compila = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram(), vs = compila(gl.VERTEX_SHADER, VS), fs = compila(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(prog, vs); gl.attachShader(prog, fs);
  gl.linkProgram(prog); gl.flush();
  const imgs = await Promise.all(fontes.map(carrega));
  await folga();
  const m = malha();
  await folga();
  const pintura = pinta(imgs, rep);
  await folga();
  if (paralelo) for (let i = 0; i < 240 && !gl.getProgramParameter(prog, paralelo.COMPLETION_STATUS_KHR); i++) await new Promise(ok => setTimeout(ok, 16));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || gl.getShaderInfoLog(vs) || gl.getShaderInfoLog(fs));
  gl.useProgram(prog);
  const liga = (nome, dados, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, nome); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); };
  liga('aPos', m.pos, 3); liga('aNor', m.nor, 3); liga('aUv', m.uv, 2);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
  const U = n => gl.getUniformLocation(prog, n);
  const uProj = U('uProj'), uGiro = U('uGiro'), uInclina = U('uInclina'), uBalanco = U('uBalanco');
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);

  const est = { u: rep.centros[0], dx: 0, dy: 0, pedido: 0, perdido: false };
  function tamanho() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    const fov = 25 * Math.PI / 180, f = 1 / Math.tan(fov / 2), asp = w / h, perto = 1, longe = 20;
    // em palco estreito o vaso encolhe para caber na largura
    const fx = asp < 0.78 ? f * (asp / 0.78) : f;
    gl.uniformMatrix4fv(uProj, false, new Float32Array([fx / asp, 0, 0, 0, 0, fx, 0, 0, 0, 0, (longe + perto) / (perto - longe), -1, 0, 0, 2 * longe * perto / (perto - longe), 0]));
  }
  function desenha() {
    est.pedido = 0; if (est.perdido) return;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uGiro, -(est.u * Math.PI * 2) + est.dx * 0.16);
    gl.uniform1f(uInclina, 0.105 + est.dy * 0.05);
    gl.uniform1f(uBalanco, est.dx * -0.012);
    gl.drawElements(gl.TRIANGLES, m.idx.length, gl.UNSIGNED_SHORT, 0);
  }
  const pede = () => { if (!est.pedido) est.pedido = requestAnimationFrame(desenha); };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); est.perdido = true; perdeu(); });
  /* a tela toma o seu tamanho antes (isso pergunta à placa) e a textura sobe por último, sem nenhuma pergunta depois dela:
     toda pergunta espera a fila inteira, e a fila com a textura é a mais longa */
  tamanho();
  await folga();
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pintura);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); // todo aparelho com a extensão aceita pelo menos 2; acima do teto dele, o valor é cortado
  desenha();
  return {
    gira(u) { est.u = u; if (est.pedido) { cancelAnimationFrame(est.pedido); } desenha(); },   // já dentro de um quadro: desenha na hora
    olha(dx, dy) { est.dx = dx; est.dy = dy; pede(); },
    tamanho() { tamanho(); pede(); },
    agora() { tamanho(); desenha(); }
  };
}

/* ---------- a cena: o quadro preso (position: sticky, no CSS) e a rolagem que gira o vaso ---------- */
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const suave = t => t * t * (3 - 2 * t);

async function monta(sec) {
  const desliga = () => sec.classList.remove('em-cena', 'chegou');
  const cv = sec.querySelector('.anfora-vaso canvas'), trilho = sec.querySelector('.anfora-trilho');
  const itens = [...sec.querySelectorAll('.anfora-cena')], n = itens.length;
  if (!cv || !trilho || !n || n > ROMANOS.length) return desliga();
  const rep = reparte(n);
  let vivo = true;
  const vaso = await criaVaso(cv, itens.map(li => li.dataset.fig), rep, () => { vivo = false; desliga(); });
  if (!vaso) return desliga();
  sec.classList.add('em-cena');
  const larga = matchMedia('(min-width:900px) and (min-height:600px)'); // abaixo disso o CSS volta para a lista
  const elN = sec.querySelector('[data-anfora-n]'), elLado = sec.querySelector('[data-anfora-lado]');
  let atual = -1;
  function ativa(i) {
    if (i === atual) return; atual = i;
    itens.forEach((li, k) => li.classList.toggle('ativa', k === i));
    if (elN) elN.textContent = ROMANOS[i] + ' / ' + ROMANOS[n - 1];
    if (elLado) elLado.textContent = i < rep.a ? 'Lado A · figuras negras' : 'Lado B · figuras vermelhas';
  }
  /* de 0 a 1 ao longo do trilho. Entre uma área e a seguinte o vaso dá uma volta inteira a mais (acelera e freia),
     para o giro ser visto, e a fita anda um quadro. Os dois saem da mesma conta e chegam juntos. */
  const fita = sec.querySelector('.anfora-fita__trilho'), meada = sec.querySelector('[data-anfora-meada]');
  const parte = p => { const f = Math.min(n - 1, Math.max(0, p * (n - 1))), i = Math.min(Math.max(0, n - 2), Math.floor(f)); return [i, n < 2 ? 0 : suave(f - i)]; };
  const uDe = p => { const [i, s] = parte(p); return n < 2 ? rep.centros[0] : rep.centros[i] + (rep.centros[i + 1] - rep.centros[i]) * s + i + s; };
  /* as medidas ficam guardadas: a rolagem só lê scrollY, que não força layout */
  let topo = 0, curso = 0, perto = false, naTela = false;
  const mede = () => { topo = trilho.getBoundingClientRect().top + scrollY; curso = trilho.offsetHeight - innerHeight; };
  const progresso = () => curso > 0 ? Math.min(1, Math.max(0, (scrollY - topo) / curso)) : 0;
  mede();
  let alvo = progresso(), p = alvo, quadro = 0, antes = 0;
  function pinta(agora) {
    const [i, s] = parte(p);
    if (fita) fita.style.transform = 'translate3d(' + (-(i + s) / n * 100).toFixed(3) + '%,0,0)';
    if (meada) meada.style.setProperty('--anfora-p', p.toFixed(4));
    vaso.gira(uDe(p) + Math.sin(agora / 1500) * 0.011);   // parado, o vaso balança de leve: a cena está viva
  }
  /* enquanto o quadro está na tela o desenho não para (o balanço); fora dela, nada roda */
  function passo(agora) {
    quadro = 0; if (!vivo) return;
    const dt = antes ? Math.min(64, agora - antes) : 16.7; antes = agora;
    p += (alvo - p) * (1 - Math.exp(-dt / 150));  // a inércia do giro, igual em tela de 60 ou de 120 Hz
    if (Math.abs(alvo - p) < 0.0002) p = alvo;
    pinta(agora);
    if (naTela && !document.hidden && larga.matches) quadro = requestAnimationFrame(passo); else antes = 0;
  }
  const acorda = () => { if (!quadro && vivo && naTela && !document.hidden) quadro = requestAnimationFrame(passo); };
  function rola() {
    if (!vivo || !perto || !larga.matches) return;
    alvo = progresso(); ativa(Math.round(alvo * (n - 1)));
    if (alvo > 0.03) sec.classList.add('rolou');
    acorda();
  }
  new IntersectionObserver(es => { naTela = es[es.length - 1].isIntersecting; if (naTela) { if (Math.abs(alvo - p) > 0.3) p = alvo; acorda(); } }).observe(trilho);
  document.addEventListener('visibilitychange', acorda);
  ativa(Math.round(alvo * (n - 1))); pinta(0); vaso.agora();
  addEventListener('scroll', rola, { passive: true });
  /* a página mudou de tamanho (janela, fonte que chegou, imagem acima): mede de novo, fora da rolagem */
  let medir = 0;
  const remede = () => { if (!medir) medir = requestAnimationFrame(() => { medir = 0; mede(); rola(); }); };
  addEventListener('resize', remede);
  const ro = new ResizeObserver(remede); ro.observe(document.body); ro.observe(trilho);
  new ResizeObserver(() => { if (vivo) vaso.tamanho(); }).observe(cv);
  /* longe da tela a rolagem não faz conta nem desenha */
  new IntersectionObserver(es => { perto = es[es.length - 1].isIntersecting; if (perto) { mede(); rola(); } }, { rootMargin: '50% 0px' }).observe(sec);
  /* clicar em uma área (ou chegar a ela pelo teclado) leva a rolagem até a cena dela */
  const vaiPara = (i, modo) => { mede(); scrollTo({ top: topo + curso * (n > 1 ? i / (n - 1) : 0) + 2, behavior: modo }); };
  const emCena = () => vivo && larga.matches && sec.classList.contains('em-cena');
  itens.forEach((li, i) => {
    li.addEventListener('click', e => { if (!e.target.closest('a') && emCena()) vaiPara(i, 'smooth'); });
    li.addEventListener('focusin', () => { if (i !== atual && emCena()) vaiPara(i, 'auto'); });
  });
  sec.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && emCena()) vaso.olha((e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2); });
  /* o vaso aparece quando a seção chega à tela */
  new IntersectionObserver((es, o) => { if (es.some(x => x.isIntersecting)) { sec.classList.add('chegou'); o.disconnect(); } }, { threshold: 0.25 }).observe(trilho.firstElementChild);
}

function liga() {
  const rede = navigator.connection || {}, pode = window.WebGLRenderingContext && !rede.saveData && (navigator.hardwareConcurrency || 4) >= 4;
  document.querySelectorAll('[data-anfora]').forEach(sec => {
    if (!pode) { sec.classList.remove('em-cena', 'chegou'); return; }
    monta(sec).catch(e => { sec.classList.remove('em-cena', 'chegou'); console.warn('ânfora', e); });
  });
}
/* o módulo pode chegar antes do fim da página (quando já está guardado no navegador): espera todas as seções */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', liga); else liga();
