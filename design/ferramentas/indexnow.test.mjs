// node --test design/ferramentas/indexnow.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { lerSitemap, escolher, corpo } from './indexnow.mjs';

const XML = `<urlset>
<url><loc>https://rafaelcanesso.com/</loc><lastmod>2026-12-26</lastmod></url>
<url><loc>https://rafaelcanesso.com/ferramentas/selic/</loc></url>
<url><loc>https://rafaelcanesso.com/guias/a/?x=1&amp;y=2</loc><lastmod>2027-01-12</lastmod><image:image><image:loc>https://rafaelcanesso.com/a.jpg</image:loc></image:image></url>
<url><loc>https://outro.exemplo/pagina/</loc><lastmod>2027-01-12</lastmod></url>
</urlset>`;
const site = 'https://rafaelcanesso.com';

test('lê loc e lastmod, e não confunde a imagem com a página', () => {
  const u = lerSitemap(XML);
  assert.equal(u.length, 4);
  assert.deepEqual(u[0], { loc: 'https://rafaelcanesso.com/', lastmod: '2026-12-26' });
  assert.equal(u[1].lastmod, null);
  assert.equal(u[2].loc, 'https://rafaelcanesso.com/guias/a/?x=1&y=2');
});
test('endereço de outro domínio fica de fora', () => {
  const { lista, fora } = escolher(lerSitemap(XML), { site });
  assert.equal(lista.length, 3); assert.equal(fora, 1);
});
test('--desde deixa só o que tem lastmod a partir da data', () => {
  assert.deepEqual(escolher(lerSitemap(XML), { site, desde: '2027-01-01' }).lista, ['https://rafaelcanesso.com/guias/a/?x=1&y=2']);
});
test('--so aceita caminho do sitemap e recusa o que não está nele', () => {
  assert.deepEqual(escolher(lerSitemap(XML), { site, so: ['/ferramentas/selic/'] }).lista, ['https://rafaelcanesso.com/ferramentas/selic/']);
  assert.throws(() => escolher(lerSitemap(XML), { site, so: ['/nao-existe/'] }), /fora do sitemap/);
});
test('o corpo segue o protocolo', () => {
  const c = corpo(site, 'abc12345', ['https://rafaelcanesso.com/']);
  assert.deepEqual(c, { host: 'rafaelcanesso.com', key: 'abc12345', keyLocation: 'https://rafaelcanesso.com/abc12345.txt', urlList: ['https://rafaelcanesso.com/'] });
});
