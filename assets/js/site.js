/* Diário Tributário: menu no celular, progresso de leitura, sumário, copiar link e origem do contato */
(function () {
  var nav = document.getElementById('nav');

  /* No celular o menu rola de lado: a aba focada pelo teclado vem para o meio */
  nav.querySelector('.tabs').addEventListener('focusin', function (e) {
    if (e.target.matches(':focus-visible')) this.scrollLeft = e.target.offsetLeft - this.offsetLeft - (this.clientWidth - e.target.offsetWidth) / 2;
  });

  /* A seção aberta já aparece à vista */
  var aba = nav.querySelector('.tab[aria-current]');
  if (aba) {
    var faixa = aba.parentNode;
    var centrar = function () { faixa.scrollLeft = aba.offsetLeft - faixa.offsetLeft - (faixa.clientWidth - aba.offsetWidth) / 2; };
    centrar();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(centrar);
  }

  /* Barra de progresso de leitura (só em posts) */
  var bar = document.getElementById('progress');
  var article = document.querySelector('.post-content');
  if (bar && article) {
    var ticking = false;
    var update = function () {
      var start = article.getBoundingClientRect().top + window.scrollY - 120;
      var total = article.offsetHeight - window.innerHeight + 240;
      var done = Math.min(Math.max((window.scrollY - start) / Math.max(total, 1), 0), 1);
      bar.style.transform = 'scaleX(' + done + ')';
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* Sumário do post: montado a partir dos subtítulos (h2) */
  var toc = document.querySelector('.post-toc');
  if (toc && article) {
    var heads = article.querySelectorAll('h2[id]');
    if (heads.length >= 3) {
      var ol = toc.querySelector('ol');
      var links = [];
      heads.forEach(function (h) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + h.id;
        a.textContent = h.textContent;
        li.appendChild(a); ol.appendChild(li); links.push(a);
      });
      toc.hidden = false;
      if ('IntersectionObserver' in window) {
        var spy = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            links.forEach(function (l) { l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id); });
          });
        }, { rootMargin: '-60px 0px -80% 0px' });
        heads.forEach(function (h) { spy.observe(h); });
      }
    }
  }

  /* Quem chega com ?de=yt, ig ou li: o canal fica guardado só nesta sessão do navegador
     e entra no fim do texto pronto dos botões de contato. Nada é enviado a terceiros. */
  var canais = { yt: 'YouTube', ig: 'Instagram', li: 'LinkedIn' };
  var de = (/[?&]de=(yt|ig|li)(?=&|$)/.exec(location.search) || [])[1];
  try {
    if (de) sessionStorage.setItem('diario-de', de);
    else de = sessionStorage.getItem('diario-de');
  } catch (e) { /* navegador sem armazenamento: vale só nesta página */ }
  if (canais[de]) {
    document.querySelectorAll('a[data-contato]').forEach(function (a) {
      a.href += encodeURIComponent(' (' + canais[de] + ')');
    });
  }

  /* Copiar link do post */
  var copy = document.querySelector('.share-copy');
  if (copy && navigator.clipboard) {
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText(copy.getAttribute('data-url')).then(function () {
        var old = copy.textContent;
        copy.textContent = 'Link copiado';
        var aviso = document.querySelector('.share-aviso');
        if (aviso) { aviso.textContent = 'Link copiado'; setTimeout(function () { aviso.textContent = ''; }, 1800); }
        setTimeout(function () { copy.textContent = old; }, 1800);
      });
    });
  } else if (copy) {
    copy.hidden = true;
  }
})();
