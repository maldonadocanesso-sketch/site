/* rafaelcanesso.com · o que toda página usa.
   Menu do celular, friso de progresso, sumário do artigo, canal de origem (?de=), copiar link,
   faísca no clique e botão magnético. A página já está completa sem este arquivo. */
(function () {
  'use strict';
  var d = document, w = window, raiz = d.documentElement;
  var calmo = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fino = w.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var topo = d.getElementById('topo');

  /* ── Menu no celular: a gaveta trava a rolagem, fecha no Esc e ao escolher um destino ── */
  var gaveta = topo && topo.querySelector('.gaveta');
  if (gaveta) {
    var botao = gaveta.querySelector('summary');
    gaveta.addEventListener('toggle', function () {
      raiz.style.overflow = gaveta.open ? 'hidden' : '';
      topo.classList.remove('some');
      if (botao) botao.setAttribute('aria-label', gaveta.open ? 'Fechar o menu' : 'Abrir o menu');
    });
    gaveta.querySelectorAll('nav a').forEach(function (a) { a.addEventListener('click', function () { gaveta.open = false; }); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && gaveta.open) { gaveta.open = false; if (botao) botao.focus(); } });
    /* voltar pelo botão do navegador não pode deixar a página travada */
    w.addEventListener('pageshow', function () { if (gaveta.open) gaveta.open = false; raiz.style.overflow = ''; });
  }

  /* ── Menu antigo em faixa (.tabs), se alguma página ainda o usar: a aba aberta vem para o meio ── */
  var faixa = d.querySelector('.tabs');
  if (faixa) {
    var aba = faixa.querySelector('[aria-current]');
    var centrar = function (el) { faixa.scrollLeft = el.offsetLeft - faixa.offsetLeft - (faixa.clientWidth - el.offsetWidth) / 2; };
    faixa.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) centrar(e.target); });
    if (aba) { centrar(aba); if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { centrar(aba); }); }
  }

  /* ── Friso de progresso: o meandro enche conforme a página desce.
        Onde o navegador tem animation-timeline o CSS faz sozinho; aqui fica a reserva. ── */
  var friso = d.querySelector('#progress span + span');
  var temLinhaDoTempo = w.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()');
  if (friso && (!temLinhaDoTempo || calmo)) {
    var marcado = false;
    var mede = function () {
      marcado = false;
      var total = raiz.scrollHeight - w.innerHeight;
      var feito = total > 0 ? Math.min(Math.max(w.scrollY / total, 0), 1) : 0;
      friso.style.clipPath = 'inset(0 ' + ((1 - feito) * 100).toFixed(2) + '% 0 0)';
    };
    w.addEventListener('scroll', function () { if (!marcado) { marcado = true; requestAnimationFrame(mede); } }, { passive: true });
    w.addEventListener('resize', mede);
    mede();
  }

  /* ── Sumário do artigo: montado a partir dos subtítulos (h2) ── */
  var artigo = d.querySelector('.post-content');
  var toc = d.querySelector('.post-toc');
  if (toc && artigo) {
    var heads = artigo.querySelectorAll('h2[id]');
    if (heads.length >= 3) {
      var ol = toc.querySelector('ol');
      var links = [];
      heads.forEach(function (h) {
        var li = d.createElement('li');
        var a = d.createElement('a');
        a.href = '#' + h.id;
        a.textContent = h.textContent;
        li.appendChild(a); ol.appendChild(li); links.push(a);
      });
      toc.hidden = false;
      if ('IntersectionObserver' in w) {
        var spy = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            links.forEach(function (l) {
              var aqui = l.getAttribute('href') === '#' + e.target.id;
              l.classList.toggle('on', aqui);
              if (aqui) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
            });
          });
        }, { rootMargin: '-80px 0px -78% 0px' });
        heads.forEach(function (h) { spy.observe(h); });
      }
    }
  }

  /* ── Quem chega com ?de=yt, ig ou li: o canal fica guardado só nesta sessão do navegador
        e entra no fim do texto pronto dos botões de contato. Nada é enviado a terceiros. ── */
  var canais = { yt: 'YouTube', ig: 'Instagram', li: 'LinkedIn' };
  var de = (/[?&]de=(yt|ig|li)(?=&|$)/.exec(location.search) || [])[1];
  try {
    if (de) sessionStorage.setItem('diario-de', de);
    else de = sessionStorage.getItem('diario-de');
  } catch (e) { /* navegador sem armazenamento: vale só nesta página */ }
  /* A última linha do texto pronto diz de onde a pessoa escreve. O formato é sempre "frase: origem", no fim do link,
     e o canal entra depois, entre parênteses: "Cheguei pelo seu site: selic (YouTube)". A frase antiga do include
     (_includes/contato-botao.html) é trocada aqui, e continua valendo para quem está sem JavaScript. */
  var FRASE_ANTIGA = encodeURIComponent('Vim do Diário Tributário: '), FRASE = encodeURIComponent('Cheguei pelo seu site: ');
  var ASSUNTO_ANTIGO = 'subject=' + encodeURIComponent('Diário Tributário: '), ASSUNTO = 'subject=' + encodeURIComponent('Contato pelo site: ');
  d.querySelectorAll('a[data-contato]').forEach(function (a) {
    var h = a.getAttribute('href'), i = h.lastIndexOf(FRASE_ANTIGA);
    if (h.indexOf('text=') < 0 && h.indexOf('body=') < 0) return;   /* e-mail escrito por extenso: o endereço fica como está */
    if (i > -1) h = h.slice(0, i) + FRASE + h.slice(i + FRASE_ANTIGA.length);
    h = h.replace(ASSUNTO_ANTIGO, ASSUNTO);
    if (canais[de]) h += encodeURIComponent(' (' + canais[de] + ')');
    a.setAttribute('href', h);
  });

  /* ── Copiar link do artigo ── */
  var copy = d.querySelector('.share-copy');
  if (copy && navigator.clipboard) {
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText(copy.getAttribute('data-url')).then(function () {
        var old = copy.textContent;
        copy.textContent = 'Link copiado';
        var aviso = d.querySelector('.share-aviso');
        if (aviso) { aviso.textContent = 'Link copiado'; setTimeout(function () { aviso.textContent = ''; }, 1800); }
        setTimeout(function () { copy.textContent = old; }, 1800);
      });
    });
  } else if (copy) {
    copy.hidden = true;
  }

  /* ── Faíscas: a resposta do clique. Uma tela fixa, criada só quando a primeira faísca salta.
        Em parede de forja a faísca é brasa; em cerâmica (cabeçalho de página, ânfora, 404) é lasca de verniz e argila.
        A página inicial usa a mesma tela para as faíscas do martelo (window.Faiscas). ── */
  var Faiscas = (function () {
    if (calmo || !w.requestAnimationFrame) return null;
    var c, x, P = [], W = 0, H = 0, dpr = 1, vivo = false, ult = 0, fontes = [];
    function monta() {
      if (c) return;
      c = d.createElement('canvas'); c.className = 'faiscas'; c.setAttribute('aria-hidden', 'true'); d.body.appendChild(c);
      x = c.getContext('2d'); mede(); w.addEventListener('resize', mede);
    }
    function mede() { dpr = Math.min(w.devicePixelRatio || 1, 2); W = w.innerWidth; H = w.innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function nova(p) { if (P.length < 240) { p.t = 0; p.f = Math.random() * 6.28; P.push(p); } }
    function passo(t) {
      var dt = Math.min((t - ult) / 1000, 0.05); ult = t;
      x.clearRect(0, 0, W, H);
      var ativa = false, i;
      for (i = 0; i < fontes.length; i++) if (fontes[i](dt, nova)) ativa = true;
      x.lineCap = 'round';
      for (i = P.length - 1; i >= 0; i--) {
        var p = P[i]; p.t += dt * (p.pressa ? p.pressa() : 1);
        if (p.t > p.vida) { P.splice(i, 1); continue; }
        p.f += dt * 3; if (!p.cor) p.vx += Math.sin(p.f) * 22 * dt;
        p.vy += (p.g === undefined ? -8 : p.g) * dt; p.vx *= 0.99; p.vy *= 0.99;
        p.x += p.vx * dt; p.y += p.vy * dt + (p.anda ? p.anda() : 0);
        var k = p.t / p.vida, a = k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9;
        var rx = p.vx * 0.045, ry = p.vy * 0.045, m = Math.sqrt(rx * rx + ry * ry) || 1, corte = Math.min(1, 16 / m);
        rx *= corte; ry *= corte;
        if (p.cor) {
          x.globalCompositeOperation = 'source-over'; x.lineCap = 'butt';
          x.globalAlpha = a; x.strokeStyle = p.cor; x.lineWidth = p.tam * 1.9;
          x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - rx * 0.8, p.y - ry * 0.8); x.stroke(); x.globalAlpha = 1;
        } else {
          x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
          x.strokeStyle = 'rgba(226,88,30,' + (a * 0.22).toFixed(3) + ')'; x.lineWidth = p.tam * 3.2;
          x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - rx, p.y - ry); x.stroke();
          x.strokeStyle = 'rgba(255,' + Math.round(140 + 90 * (1 - k)) + ',' + Math.round(60 + 90 * (1 - k)) + ',' + (a * 0.95).toFixed(3) + ')'; x.lineWidth = p.tam * (1 - k * 0.4);
          x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - rx, p.y - ry); x.stroke();
        }
      }
      if (P.length || ativa) requestAnimationFrame(passo); else { vivo = false; x.clearRect(0, 0, W, H); }
    }
    function acorda() { monta(); if (!vivo && !d.hidden) { vivo = true; ult = performance.now(); requestAnimationFrame(passo); } }
    d.addEventListener('visibilitychange', function () { if (c && (P.length || fontes.length)) acorda(); });
    var CERAMICA = ['#14110F', '#ECE2CE', '#9A3A1C'];
    return {
      estouro: function (px, py, n, ceramica) {
        monta();
        for (var i = 0; i < n; i++) {
          var ang = Math.random() * 6.283, v = 60 + Math.random() * 260;
          nova({ x: px, y: py, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 90, vida: 0.45 + Math.random() * 0.8, tam: 0.6 + Math.random() * 1.3, g: 460, cor: ceramica ? CERAMICA[i % 3] : null });
        }
        acorda();
      },
      /* uma fonte é chamada a cada quadro com (dt, nova) e devolve true enquanto quiser a tela acordada */
      fonte: function (f) { fontes.push(f); acorda(); },
      acorda: acorda
    };
  })();
  w.Faiscas = Faiscas;
  if (Faiscas) {
    d.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      var alvo = e.target.closest && e.target.closest('a, button, summary, label, input[type="range"]');
      if (!alvo || alvo.closest('.pn-sala')) return;
      var ceramica = !!alvo.closest('.cabeca, .anfora, .erro, .divisor, .vazio');
      Faiscas.estouro(e.clientX, e.clientY, alvo.matches('.botao, .topo__contato, .chamada, .pn-botao') ? 26 : 12, ceramica);
    }, { passive: true });
  }

  /* ── Botão magnético: o botão vem ao encontro do cursor. Só com ponteiro fino; o teclado não sente nada. ── */
  if (fino && !calmo) {
    d.querySelectorAll('[data-magnetico]').forEach(function (b) {
      var f = parseFloat(b.getAttribute('data-forca')) || 0.3;
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var limite = function (v) { return Math.max(-16, Math.min(16, v)).toFixed(1) + 'px'; };
        b.style.setProperty('--mx', limite((e.clientX - r.left - r.width / 2) * f));
        b.style.setProperty('--my', limite((e.clientY - r.top - r.height / 2) * f));
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }
})();
