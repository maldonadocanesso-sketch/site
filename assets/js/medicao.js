/* rafaelcanesso.com · contagem de visitas pelo GoatCounter, sem cookie e sem nada guardado no navegador.
   Só é carregado quando o _config.yml liga a medição (_includes/medicao.html).
   Conta a página pelo endereço fixo que o Jekyll escreveu em data-caminho: location.search e location.hash
   não são lidos, porque é ali que as calculadoras guardam os números de quem usa.
   Página pré-renderizada só conta quando a pessoa chega a vê-la. Quem pede para não ser rastreado não é contado. */
(function () {
  'use strict';
  var d = document, w = window, n = navigator, eu = d.currentScript;
  if (!eu) return;
  var conta = eu.getAttribute('data-conta'), caminho = eu.getAttribute('data-caminho') || '/', titulo = eu.getAttribute('data-titulo') || '';
  if (!/^[a-z0-9-]+$/i.test(conta || '')) return;
  if (/^(localhost|127\.|\[::1\]|.*\.(test|localhost)$)/.test(location.hostname) || location.protocol === 'file:') return;
  if (n.webdriver || n.doNotTrack === '1' || n.globalPrivacyControl) return;
  var base = 'https://' + conta + '.goatcounter.com/count';

  function manda(p, t, evento) {
    var q = 'p=' + encodeURIComponent(p) + '&t=' + encodeURIComponent(t) +
      '&s=' + encodeURIComponent([w.screen.width, w.screen.height, w.devicePixelRatio || 1].join(',')) +
      '&rnd=' + Math.random().toString(36).slice(2, 7);
    if (evento) q += '&e=true';
    else {
      /* de onde a pessoa veio: só o site e o caminho, sem o que vier depois de ? */
      var r = '';
      try { if (d.referrer) { var u = new URL(d.referrer); if (u.host !== location.host) r = u.host + u.pathname; } } catch (e) {}
      q += '&r=' + encodeURIComponent(r);
    }
    var img = new Image(); img.referrerPolicy = 'no-referrer'; img.src = base + '?' + q;
  }

  function visita() { manda(caminho, titulo, false); }
  if (d.prerendering) d.addEventListener('prerenderingchange', visita, { once: true });
  else if (d.visibilityState === 'hidden') d.addEventListener('visibilitychange', function v() { if (d.visibilityState === 'visible') { d.removeEventListener('visibilitychange', v); visita(); } });
  else visita();

  /* O clique no botão de contato vira evento, com a página de origem no nome: contato-whatsapp/ferramentas/selic/ */
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-contato]');
    if (!a) return;
    var tipo = a.getAttribute('data-contato') === 'email' ? 'email' : 'whatsapp';
    var pos = a.getAttribute('data-posicao');   /* onde o botão estava: fica só aqui, nunca na mensagem que a pessoa manda */
    var de = ''; try { de = sessionStorage.getItem('diario-de') || ''; } catch (err) {}   /* o canal por onde a pessoa chegou (yt, ig, li), o mesmo que vai no fim da mensagem */
    if (!/^[a-z]{2,4}$/.test(de)) de = '';
    manda('contato-' + tipo + caminho + (pos ? '@' + pos : '') + (de ? '~' + de : ''), 'Contato por ' + (tipo === 'email' ? 'e-mail' : 'WhatsApp') + ': ' + titulo, true);
  }, true);
})();
