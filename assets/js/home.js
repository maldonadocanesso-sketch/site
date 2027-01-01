/* Página inicial: o movimento (GSAP) e o portão do Hefesto em WebGL. A página já está completa sem este arquivo.
   ?y=1234 rola ao carregar, ?inteira=1 salta as animações de tempo, ?cena=0 desliga o WebGL (design/sistema.md, seção 7). */
(function () {
  'use strict';
  var d = document, raiz = d.documentElement, w = window;
  var busca = new URLSearchParams(location.search);
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var foto_ = busca.has('y') || busca.has('inteira');
  var palco = d.querySelector('.palco');
  var abertura = d.querySelector('.abertura');
  var topo = d.getElementById('topo');
  if (!abertura || !topo) return;

  var yIni = parseInt(busca.get('y'), 10);
  if (yIni > 0) {
    raiz.style.scrollBehavior = 'auto';
    var rola = function () { w.scrollTo(0, yIni); };
    rola(); w.addEventListener('load', function () { rola(); setTimeout(rola, 60); setTimeout(rola, 400); });
  }

  /* Cabeçalho (tom da seção, some ao descer) e trilho (capítulo atual) */
  var tons = [].slice.call(d.querySelectorAll('main [data-tom]'));
  var gaveta = topo.querySelector('.gaveta');
  var yAnt = w.scrollY, marcado = false;
  var trilho = [].slice.call(d.querySelectorAll('.trilho a')).map(function (a) { return { a: a, alvo: d.querySelector(a.getAttribute('href')) }; }).filter(function (t) { return t.alvo; });
  function cabecalho() {
    marcado = false;
    var y = w.scrollY, tom = 'escuro';
    for (var i = 0; i < tons.length; i++) {
      var r = tons[i].getBoundingClientRect();
      if (r.top <= 40 && r.bottom > 40) tom = tons[i].getAttribute('data-tom');
    }
    topo.setAttribute('data-tom', tom);
    var meio = w.innerHeight * 0.5, atual = null;
    for (var j = 0; j < trilho.length; j++) { if (trilho[j].alvo.getBoundingClientRect().top <= meio) atual = trilho[j]; }
    for (j = 0; j < trilho.length; j++) {
      var aqui = trilho[j] === atual;
      trilho[j].a.classList.toggle('aqui', aqui);
      if (aqui) trilho[j].a.setAttribute('aria-current', 'true'); else trilho[j].a.removeAttribute('aria-current');
    }
    topo.classList.toggle('rolou', y > w.innerHeight * 0.6);
    /* o cabeçalho só some com o ponteiro: quem navega pelo teclado precisa dele à vista */
    if (!(gaveta && gaveta.open) && !topo.contains(d.activeElement)) topo.classList.toggle('some', y > yAnt && y > 300);
    yAnt = y;
  }
  w.addEventListener('scroll', function () { if (!marcado) { marcado = true; requestAnimationFrame(cabecalho); } }, { passive: true });
  topo.addEventListener('focusin', function () { topo.classList.remove('some'); });
  cabecalho();

  /* Selic ao vivo, com a série e a conta de /ferramentas/selic/ */
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var PRINCIPAL = 1000000; /* R$ 10.000,00, em centavos */
  function montaSelic() {
    var regua = d.getElementById('selic-mes'), svg = d.getElementById('selic-barras'), bloco = d.getElementById('selic');
    if (!regua || !svg) return null;
    if (!w.Selic || !w.SELIC_TAXAS) { if (bloco) bloco.classList.add('selic--parada'); return null; } /* sem a série, fica o exemplo do HTML */
    var S = w.Selic, taxas = S.abrir(w.SELIC_TAXAS), ultimo = S.ultimo(taxas), pagamento = S.soma(ultimo, 1);
    var meses = [], m;
    for (m = '2012-01'; m <= ultimo; m = S.soma(m, 1)) meses.push(m);
    var n = meses.length;
    var pct = d.getElementById('selic-pct'), venc = d.getElementById('selic-venc'), total = d.getElementById('selic-total'), pag = d.getElementById('selic-pag');
    var max = 0, barras = [], ns = 'http://www.w3.org/2000/svg', i;
    for (i = 0; i < n; i++) max = Math.max(max, taxas[meses[i]]);
    svg.setAttribute('viewBox', '0 0 ' + (n * 10) + ' 220');
    for (i = 0; i < n; i++) {
      var h = Math.round(taxas[meses[i]] / max * 212), r = d.createElementNS(ns, 'rect');
      r.setAttribute('x', i * 10 + 2); r.setAttribute('y', 220 - h); r.setAttribute('width', 6); r.setAttribute('height', h);
      svg.appendChild(r); barras.push(r);
    }
    var nome = function (mes) { var p = mes.split('-'); return MESES[+p[1] - 1] + ' de ' + p[0]; };
    var fmt = function (c) { return (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var inicial = meses.indexOf('2021-03');
    regua.max = n - 1; regua.value = inicial > -1 ? inicial : n - 13;
    pag.textContent = nome(pagamento);
    var ate = d.getElementById('selic-ate'); if (ate) ate.textContent = ultimo.slice(0, 4);
    var mostrado = { v: 0 };
    function pinta(i, animar) {
      var conta = S.calcular(PRINCIPAL, meses[i], pagamento, taxas);
      if (conta.erro) return;
      for (var k = 0; k < n; k++) barras[k].setAttribute('class', k === i ? 'v' : (k > i ? 's' : ''));
      venc.textContent = nome(meses[i]);
      regua.setAttribute('aria-valuetext', nome(meses[i]));
      total.textContent = 'R$\u00a0' + fmt(conta.total);
      var escreve = function () { pct.textContent = fmt(Math.round(mostrado.v)); };
      if (animar && w.gsap && !calmo) w.gsap.to(mostrado, { v: conta.taxa, duration: 0.6, ease: 'power3.out', onUpdate: escreve, overwrite: true });
      else { mostrado.v = conta.taxa; escreve(); }
    }
    regua.addEventListener('input', function () { pinta(+regua.value, true); });
    pinta(+regua.value, false);
    return { mostrado: mostrado, barras: barras, pct: pct, fmt: fmt };
  }
  /* Em tela larga o gráfico nasce já (o GSAP conta com ele). No celular, só quando a seção chega perto:
     são 180 barras e uma conta que não precisam pesar na abertura da página. */
  var largo = !calmo && !foto_ && matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches;
  var selic = null;
  (function () {
    var alvo = d.getElementById('selic');
    if (largo || foto_ || !alvo || !('IntersectionObserver' in w)) { selic = montaSelic(); return; }
    var o = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { o.disconnect(); selic = montaSelic(); } }, { rootMargin: '900px 0px' });
    o.observe(alvo);
  })();

  /* Faíscas: sobem do martelo enquanto a abertura está na tela; rolar é a martelada */
  function naFoto(img, u, v) {
    var r = img.getBoundingClientRect(), iw = img.naturalWidth || 1672, ih = img.naturalHeight || 941;
    var e = Math.max(r.width / iw, r.height / ih), op = getComputedStyle(img).objectPosition.split(' ');
    var px = parseFloat(op[0]) / 100, py = parseFloat(op[1]) / 100;
    return { x: r.left + (r.width - iw * e) * px + u * iw * e, y: r.top + (r.height - ih * e) * py + v * ih * e, e: e };
  }
  var foto = d.querySelector('.palco__img');
  var cena = null, progresso = 0;
  if (w.Faiscas && foto && palco && !foto_) {
    var naTela = true, sopro = 0, topoAnt = palco.getBoundingClientRect().top, yF = w.scrollY;
    if ('IntersectionObserver' in w) new IntersectionObserver(function (es) { naTela = es[0].isIntersecting; if (naTela) w.Faiscas.acorda(); }).observe(palco);
    w.Faiscas.fonte(function (dt, nova) {
      var topoP = palco.getBoundingClientRect().top, anda = topoP - topoAnt; topoAnt = topoP;
      passoAnda = anda;
      if (!naTela) return false;
      sopro *= 0.93;
      var taxa = (fino ? 1.6 : 0.8) + sopro * (fino ? 46 : 16);
      if (Math.random() < taxa * dt) {
        var vertical = (foto.currentSrc || '').indexOf('hefesto-v') > -1;
        /* no celular o texto cobre a estátua da metade em diante: as faíscas param ali */
        if (vertical) { var ra = abertura.getBoundingClientRect(); if (-ra.top > (ra.height - w.innerHeight) * 0.3) return true; }
        var o = vertical ? naFoto(foto, 0.70, 0.683) : naFoto(foto, 0.809, 0.604), l = 46 * o.e;
        if (o.y >= 0 && o.y <= w.innerHeight && o.x >= 0 && o.x <= w.innerWidth) {
          nova({ x: o.x + (Math.random() - 0.5) * l, y: o.y + (Math.random() - 0.5) * l * 0.3, vx: (Math.random() - 0.5) * (50 + sopro * 260), vy: -(30 + Math.random() * 80 + sopro * 240), vida: 1.6 + Math.random() * 2.6, tam: 0.6 + Math.random() * 1.1, anda: function () { return passoAnda; }, pressa: function () { return naTela ? 1 : 5; } });
        }
      }
      return true;
    });
    w.addEventListener('scroll', function () { var y = w.scrollY; if (progresso < 0.97 || !cena) sopro = Math.min(1, sopro + Math.abs(y - yF) / 1100); yF = y; }, { passive: true });
  }
  var passoAnda = 0;

  var gsap, ST, Split;
  function leProgresso() {
    var r = abertura.getBoundingClientRect(), curso = r.height - w.innerHeight;
    progresso = curso > 0 ? Math.min(1, Math.max(0, -r.top / curso)) : 0;
    if (cena) cena.progresso(progresso);
  }

  /* O GSAP só é pedido em tela larga com ponteiro fino. No celular fica o movimento de CSS (revelação por rolagem,
     luz da abertura), que não ocupa o processador: medido em 01/01/2027, o GSAP travava 1,6 s de um celular lento. */
  var pedeGsap = largo;
  var eu = d.currentScript, pasta = eu && eu.getAttribute('data-vendor');
  function carrega(nomes, fim) {
    if (!nomes.length) return fim();
    var s = d.createElement('script'); s.src = pasta + nomes[0]; s.onload = function () { carrega(nomes.slice(1), fim); };
    s.onerror = function () { raiz.classList.remove('gs'); }; d.head.appendChild(s);
  }
  if (pedeGsap && pasta) raiz.classList.add('gs');   /* já na primeira pintura, para o CSS de reserva não animar junto */
  if (pedeGsap && pasta) carrega(['gsap.min.js', 'ScrollTrigger.min.js', 'SplitText.min.js'], movimento);
  function movimento() {
    gsap = w.gsap; ST = w.ScrollTrigger; Split = w.SplitText;
    if (!gsap || !ST || !Split) return;
    gsap.registerPlugin(ST, Split);
    raiz.classList.add('gs');
    var mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', function () {
      /* Título linha a linha (sem aria-label: em parágrafo ele é proibido, e as linhas continuam legíveis) */
      var prontos = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
      prontos.then(function () {
        d.querySelectorAll('[data-linhas]').forEach(function (el) {
          Split.create(el, { type: 'lines', mask: 'lines', linesClass: 'linha', autoSplit: true, aria: 'none', onSplit: function (self) {
            return gsap.from(self.lines, { yPercent: 112, duration: 1.25, ease: 'expo.out', stagger: 0.085, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
          } });
        });
        ST.refresh();
      });

      ST.batch('[data-surge]', { start: 'top 90%', once: true, onEnter: function (els) { gsap.from(els, { opacity: 0, y: 36, duration: 1.1, ease: 'expo.out', stagger: 0.09, overwrite: true }); } });

      /* A Selic conta de zero e as barras se erguem */
      if (selic) {
        ST.create({ trigger: '.selic__numero', start: 'top 82%', once: true, onEnter: function () {
          var alvo = selic.mostrado.v; selic.mostrado.v = 0;
          var escreve = function () { selic.pct.textContent = selic.fmt(Math.round(selic.mostrado.v)); };
          gsap.to(selic.mostrado, { v: alvo, duration: 1.7, ease: 'power3.out', onUpdate: escreve, onComplete: function () { selic.mostrado.v = alvo; escreve(); } });
          gsap.from(selic.barras, { scaleY: 0, transformOrigin: '50% 100%', duration: 1.1, ease: 'expo.out', stagger: { each: 0.004, from: 'start' } });
        } });
      }

      /* só opacidade, sem visibility: o que ainda não apareceu continua alcançável pelo Tab */
      var entra = function (alvo, gatilho, de) { if (d.querySelector(alvo) && d.querySelector(gatilho)) gsap.from(alvo, Object.assign({ opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: gatilho, start: 'top 82%', once: true } }, de)); };
      entra('.h-porta > *', '.h-portas__grade', { y: 44, stagger: 0.05, scrollTrigger: { trigger: '.h-portas__grade', start: 'top 55%', once: true } });
      entra('.sessao', '.sessoes', { y: 70, stagger: 0.1 });
      entra('.pn-sessao', '.pn-sessoes', { y: 70, stagger: 0.1 });
      entra('.pn-redes > li', '.pn-redes', { y: 40, stagger: 0.08 });
      entra('.chamada span', '.chamada', { yPercent: 60, stagger: 0.12, duration: 1.4, scrollTrigger: { trigger: '.chamada', start: 'top 92%', once: true } });

      /* Teclado: o foco num bloco ainda por revelar traz o bloco para o meio da tela */
      d.addEventListener('focusin', function (e) {
        var el = e.target;
        if (!el.closest || !el.closest('main') || !el.matches(':focus-visible') || el.closest('.abertura, .anfora, .trilho')) return;
        var r = el.getBoundingClientRect();
        if (r.top > w.innerHeight * 0.6) w.scrollBy({ top: r.top - w.innerHeight * 0.4, behavior: 'auto' });
      });

      /* Sem animation-timeline no navegador, a luz da abertura é conduzida daqui */
      if (!(w.CSS && CSS.supports && CSS.supports('animation-timeline: view()'))) {
        var luz = d.querySelector('.palco__luz');
        var tl = gsap.timeline({ scrollTrigger: { trigger: abertura, start: 'top top', end: 'bottom bottom', scrub: true }, defaults: { ease: 'none' } });
        tl.to(luz, { '--esc': 0.9, '--lx': '71%', '--ly': '26%', '--lr': '34vmax', duration: 22 })
          .to(luz, { '--esc': 0.92, '--lx': '74%', '--ly': '46%', '--lr': '30vmax', duration: 24 })
          .to(luz, { '--esc': 0.94, '--lx': '80%', '--ly': '62%', '--lr': '24vmax', duration: 22 })
          .to(luz, { '--esc': 0.95, '--lx': '74%', '--ly': '30%', '--lr': '26vmax', duration: 32 });
      }
    });
  }

  /* A cena: só tela larga, ponteiro fino, máquina e conexão capazes, depois do load */
  var c = navigator.connection || {};
  var pode = !calmo && palco && foto &&
    matchMedia('(min-width: 1024px) and (min-aspect-ratio: 5/4)').matches && (fino || busca.has('cena')) &&
    !c.saveData && (!c.effectiveType || c.effectiveType === '4g') &&
    (navigator.deviceMemory || 8) >= 4 && (navigator.hardwareConcurrency || 4) >= 4;
  if (busca.get('cena') === '0') pode = false;
  if (pode) {
    var base = (d.currentScript && d.currentScript.src) || '';
    var liga = function () {
      import(new URL('cena.js', base || location.href).href).then(function (m) {
        return m.default({ palco: palco, foto: foto, mapa: foto.getAttribute('data-mapa'), posicao: [0.74, 0.5], parado: foto_ });
      }).then(function (api) {
        if (!api) return;
        cena = api; palco.classList.add('tem-cena'); leProgresso();
        w.addEventListener('scroll', leProgresso, { passive: true });
        w.addEventListener('resize', leProgresso);
        w.addEventListener('pointermove', function (e) { cena.cursor(e.clientX, e.clientY); }, { passive: true });
      }).catch(function () { /* fica a foto, que já estava lá */ });
    };
    var depois = function () { (w.requestIdleCallback || setTimeout)(liga, { timeout: 1200 }); };
    if (d.readyState === 'complete') depois(); else w.addEventListener('load', depois);
  }
})();

/* Os laços de vídeo (brasa, oficina e o Hefesto no celular): só carregam quando chegam perto da tela,
   pausam fora dela e não existem para quem pediu menos movimento ou economia de dados. A imagem fica embaixo. */
(function () {
  var c = navigator.connection || {};
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || c.saveData || !('IntersectionObserver' in window)) return;
  var vs = document.querySelectorAll('video[data-laco]');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) {
        if (!v.getAttribute('src')) {
          if (v.dataset.media && !matchMedia(v.dataset.media).matches) { io.unobserve(v); return; }
          v.addEventListener('playing', function () { v.classList.add('tocando'); }, { once: true });
          v.src = v.dataset.src;
        }
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else if (v.getAttribute('src')) v.pause();
    });
  }, { rootMargin: '300px 0px' });
  // A imagem estática mantém a abertura visível enquanto a página é carregada.
  function observar() {
    vs.forEach(function (v) {
      if (v.dataset.media && c.effectiveType && c.effectiveType !== '4g') return;
      io.observe(v);
    });
  }
  function aposCarga() {
    if (window.requestIdleCallback) window.requestIdleCallback(observar, {timeout: 2000});
    else window.setTimeout(observar, 250);
  }
  if (document.readyState === 'complete') aposCarga();
  else window.addEventListener('load', aposCarga, {once:true});
})();
