/* Fachada de vídeo: o YouTube só é chamado depois do clique.
   Todo link com data-yt="<id do vídeo>" abre o reprodutor do youtube-nocookie numa sala (dialog) por cima da
   página. Sem este script, ou em navegador sem <dialog>, o link continua sendo um link para o YouTube.
   Teclado: Enter no cartão abre; o foco vai para o botão Fechar; Esc, Fechar ou clique fora fecham;
   o foco volta para o cartão de onde a pessoa saiu. Ctrl, Shift ou botão do meio continuam abrindo outra aba.
   Atributos opcionais no link: data-yt-forma="short" (tela em pé), data-yt-titulo, data-yt-inicio (segundos). */
(function () {
  'use strict';
  if (!('HTMLDialogElement' in window) || window.__pnYt) return;
  window.__pnYt = true;

  var ORIGEM = 'https://www.youtube-nocookie.com';
  var sala, quadro, titulo, fora, origemDoFoco;

  function cria(tag, classe, texto) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  }

  function monta() {
    sala = cria('dialog', 'pn-sala');
    sala.setAttribute('aria-labelledby', 'pn-sala-titulo');
    var topo = cria('div', 'pn-sala__topo');
    titulo = cria('h2', 'pn-sala__titulo');
    titulo.id = 'pn-sala-titulo';
    var fechar = cria('button', 'pn-sala__fechar', 'Fechar');
    fechar.type = 'button';
    fechar.setAttribute('autofocus', '');
    fechar.addEventListener('click', function () { sala.close(); });
    topo.append(titulo, fechar);
    quadro = cria('div', 'pn-sala__quadro');
    fora = cria('a', 'pn-sala__fora', 'Abrir no YouTube');
    fora.target = '_blank';
    fora.rel = 'noopener';
    sala.append(topo, quadro, fora);
    // Clique no escuro em volta fecha. O clique dentro do quadro nunca chega aqui: é do iframe.
    sala.addEventListener('click', function (e) { if (e.target === sala) sala.close(); });
    sala.addEventListener('close', function () {
      quadro.textContent = '';                       // tira o iframe: o vídeo para e a conexão acaba
      document.documentElement.classList.remove('pn-sala-aberta');
      if (origemDoFoco && document.contains(origemDoFoco)) origemDoFoco.focus({ preventScroll: true });
      origemDoFoco = null;
    });
    document.body.append(sala);
  }

  function abre(link) {
    var id = link.getAttribute('data-yt');
    if (!/^[\w-]{11}$/.test(id)) return false;
    if (!sala) monta();
    var nome = link.getAttribute('data-yt-titulo') || link.getAttribute('aria-label') || 'Vídeo';
    var inicio = parseInt(link.getAttribute('data-yt-inicio'), 10);
    var f = cria('iframe');
    f.src = ORIGEM + '/embed/' + id + '?autoplay=1&rel=0&playsinline=1' + (inicio > 0 ? '&start=' + inicio : '');
    f.title = 'Reprodutor do YouTube: ' + nome;
    f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    quadro.textContent = '';
    quadro.append(f);
    sala.classList.toggle('pn-sala--em-pe', link.getAttribute('data-yt-forma') === 'short');
    titulo.textContent = nome;
    fora.href = link.href;
    origemDoFoco = link;
    document.documentElement.classList.add('pn-sala-aberta');
    sala.showModal();
    return true;
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest && e.target.closest('a[data-yt]');
    if (link && abre(link)) e.preventDefault();
  });

  // Nada de preconnect ao passar o mouse ou o foco: abrir conexão com o YouTube antes do clique já entrega
  // o endereço da pessoa a um terceiro, e a página promete que isso só acontece quando ela clica.

  // Diz ao leitor de tela que o cartão abre um diálogo, já que com o script ele deixa de sair da página.
  function marca() {
    document.querySelectorAll('a[data-yt]').forEach(function (a) { a.setAttribute('aria-haspopup', 'dialog'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', marca); else marca();
})();
