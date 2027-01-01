(() => {
  const guia = document.querySelector('[data-municipios]');
  if (!guia) return;
  const campo = guia.querySelector('input');
  const cidades = [...guia.querySelectorAll('li')];
  const grupos = [...guia.querySelectorAll('section')];
  const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[- ]+/g, ' ').trim();
  function filtrar() {
    const busca = normalizar(campo.value);
    let n = 0;
    for (const item of cidades) {
      item.hidden = !normalizar(item.querySelector('a').textContent).includes(busca);
      if (!item.hidden) n++;
    }
    grupos.forEach(g => { g.hidden = !g.querySelector('li:not([hidden])'); });
    guia.querySelector('[role=status]').textContent = n ? n + ' de ' + cidades.length : 'Nenhuma cidade encontrada. Confira o nome ou limpe o campo.';
  }
  campo.addEventListener('input', filtrar);
  guia.querySelector('[data-campo]').hidden = false;
  filtrar();
})();
