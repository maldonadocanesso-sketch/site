# Mudança para rafaelcanesso.com

**Feito em 31/12/2026, pelo caminho "sair já".** Repositório `maldonadocanesso-sketch/site`; `www` aponta para `maldonadocanesso-sketch.github.io`. Os registros AAAA foram retirados do DNS, porque o IPv6 do GitHub falhava em cerca de dois terços das conexões na rede testada. O resto deste arquivo é o plano original, guardado como histórico.

## A decisão: ficar 12 meses ou sair já

O Rafael pediu para tirar o site do GitHub da Veiga. Há dois caminhos:

- **Sair já (recomendado depois da revisão).** O repositório novo nasce na conta pessoal dele, com o domínio próprio. Em `VEIGALAW/diario-tributario` ficam só páginas de redirecionamento imediato, uma por endereço antigo, com a canonical nova. O Google lê esse redirecionamento como permanente, embora prefira o 301. O site tem poucas páginas e pouco histórico de busca, então o risco é pequeno, e o conteúdo deixa de depender da conta do escritório.
- **Ficar 12 meses.** É o plano detalhado abaixo. Dá o 301 automático e mantém o site numa conta que não é dele.

No caminho "sair já", valem as mesmas seções de DNS, Search Console e IndexNow, com o `www` apontado para `<conta-pessoal>.github.io` e a verificação do domínio feita na conta pessoal. O redirecionamento só entra no repositório antigo depois que o domínio novo responder em HTTPS.

## O caminho de ficar 12 meses

Pôr `rafaelcanesso.com` no repositório atual, `VEIGALAW/diario-tributario`, e **deixar o repositório nessa conta por pelo menos 12 meses**. O público passa a ver só o domínio próprio desde o primeiro dia. A transferência para uma conta pessoal do GitHub fica para depois de janeiro de 2028.

O motivo é um só: enquanto o repositório continua onde está, o GitHub redireciona sozinho cada link antigo para a página equivalente no domínio novo. A transferência desliga isso.

| Pergunta | Resposta | De onde vem |
|---|---|---|
| O `github.io` antigo redireciona com 301 quando o projeto tem domínio próprio? | Sim, página por página e com o `?de=yt` preservado. | **Observado** em 31/12/2026 em `expressjs.github.io/expressjs.com/en/starter/installing.html?de=yt`, que devolve `301` para `expressjs.com/en/starter/installing.html?de=yt`. A documentação do GitHub consultada não promete esse 301 com todas as letras. |
| E depois de transferir o repositório? | O endereço do código redireciona, o do site não. | Documentado em [Transferring a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository): "we don't redirect GitHub Pages associated with the repository". |
| Por quanto tempo manter o redirecionamento? | Pelo menos 1 ano. | [Google, mudança de site](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes). Os 180 dias aparecem na [ferramenta Mudança de endereço](https://support.google.com/webmasters/answer/9370220). |
| Dá para usar a ferramenta Mudança de endereço? | Não. Ela não aceita propriedade com caminho, e o site antigo mora em `/diario-tributario/`. O 301 faz o trabalho. | Mesma página de ajuda. |

`VEIGALAW` aparece na API do GitHub como conta de **usuário**, e não como organização. Quem tem a senha dela controla o site. Vale combinar com o escritório, por escrito, que o domínio e o conteúdo são do Rafael e que o repositório fica ali durante os 12 meses.

## Custo

Hospedagem: zero, no GitHub Pages com repositório público. O `.com` sai perto de US$ 11 a 12 por ano (a Porkbun mostrava US$ 11,81 em 31/12/2026; a Cloudflare cobra o preço de custo e mostra o valor na compra). O `.com.br`, opcional, custa cerca de R$ 40 por ano.

Os [limites do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) proíbem usar o serviço para tocar loja ou negócio on-line. Um diário com calculadoras gratuitas cabe. Venda de curso dentro do site pediria outra hospedagem.

## Ordem de execução

Fazer numa manhã de pouco movimento, com as calculadoras novas já publicadas. Quem faz: **R** é o Rafael, **C** é o Claude com autorização dele.

1. **R** Comprar `rafaelcanesso.com` na Cloudflare, no nome e no e-mail pessoal, com renovação automática e verificação em duas etapas. O `.com.br` é opcional.
2. **R** No GitHub, com a conta `VEIGALAW`: Settings (da conta) › Pages › Add a domain. Copiar o código TXT que aparece. Essa verificação impede que outra pessoa use o domínio no GitHub.
3. **R** Lançar no DNS os registros da tabela abaixo. Esperar a verificação do passo 2 ficar verde (até 24 horas).
4. **C** Anotar o último commit da `main` e conferir que o patch ainda se aplica: `git apply --check design/dominio.patch`.
5. **R** No repositório: Settings › Pages › Custom domain › `rafaelcanesso.com` › Save. O GitHub cria um arquivo `CNAME` na `main`, e o 301 começa.
6. **C** Em seguida, sem intervalo: `git pull`, `git apply design/dominio.patch`, commit e push. Entre os passos 5 e 6 o site aparece sem estilo por um ou dois minutos, porque as páginas ainda apontam para `/diario-tributario/`.
7. **R** Marcar Enforce HTTPS assim que a opção aparecer (até 24 horas). Antes disso, o endereço antigo leva para a versão `http`.
8. **C** Conferir, com os comandos da seção Conferência.
9. **R** Search Console, IndexNow e perfis, nas seções abaixo.

**Se algo der errado:** apagar o domínio em Settings › Pages e reverter o commit do passo 6. O site volta ao endereço antigo.

## DNS

Zona de `rafaelcanesso.com`, no painel da Cloudflare, onde o domínio é comprado (ela exige o DNS dela). Deixar os registros do GitHub em **DNS only** (nuvem cinza), para o GitHub conseguir emitir o HTTPS:

| Nome | Tipo | Valor |
|---|---|---|
| `@` | A | `185.199.108.153` |
| `@` | A | `185.199.109.153` |
| `@` | A | `185.199.110.153` |
| `@` | A | `185.199.111.153` |
| `@` | AAAA | `2606:50c0:8000::153` |
| `@` | AAAA | `2606:50c0:8001::153` |
| `@` | AAAA | `2606:50c0:8002::153` |
| `@` | AAAA | `2606:50c0:8003::153` |
| `www` | CNAME | `veigalaw.github.io` |
| `_github-pages-challenge-VEIGALAW` | TXT | o código do passo 2 |
| `@` | TXT | o código do Search Console |

Com o `www` apontado assim, o GitHub leva `www.rafaelcanesso.com` para o endereço sem `www`. Não criar registro curinga (`*`): o GitHub avisa que ele abre a porta para terceiros. Fonte: [Managing a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

**`rafaelcanesso.com.br` (opcional, para proteger o nome):** comprado no Registro.br, com o DNS apontado para o plano gratuito da Cloudflare e uma regra de redirecionamento 301 para `https://rafaelcanesso.com/`, com o mesmo caminho e preservando o que vem depois do `?`. Fonte: [Cloudflare, Redirects](https://developers.cloudflare.com/rules/url-forwarding/).

## Mapa de endereços

Regra única: sai `https://veigalaw.github.io/diario-tributario`, entra `https://rafaelcanesso.com`, e o resto do caminho não muda.

| Antigo, depois de `/diario-tributario` | Novo, depois de `rafaelcanesso.com` |
|---|---|
| `/` | `/` |
| `/comece/?de=yt` | `/comece/?de=yt` |
| `/diario/<texto>/` | `/diario/<texto>/` |
| `/ferramentas/<conta>/` | `/ferramentas/<conta>/` |
| `/sobre/`, `/videos/`, `/publicacoes/`, `/doutorado/`, `/pratica/`, `/ideias/` | iguais |
| `/feed.xml`, `/sitemap.xml` | iguais |

Não renomear nenhuma página junto com a mudança. O Google recomenda redirecionar direto para o destino final, sem cadeia.

## Onde está o endereço antigo

No repositório, tudo que muda está em `design/dominio.patch`, testado com `git apply --check`:

- `_config.yml`: `author.url`, `url` e `baseurl` (que fica vazio).
- `README.md`: linha "No ar em".

E três linhas do `CLAUDE.md`, para trocar à mão no mesmo commit: a URL pública, a frase do `robots.txt` (passa a valer, porque o site vai morar na raiz) e o caminho do sitemap.

Os links internos usam `relative_url`. A prévia montada com `baseurl` vazio não deixou nenhuma menção a `veigalaw` nem a `/diario-tributario/` nas 27 páginas.

Ficam onde estão, sem apagar: `googled03c1e71b6cf69a9.html`, `google2573b1e52d4b4e53.html` e `29477483e0cb945c5c4e8065b8f2dc67.txt`.

Fora do repositório (**R**): link do perfil no YouTube e no Instagram (`/comece/?de=yt` e `?de=ig`), LinkedIn, descrições dos vídeos que citam o site, miniatura biográfica do Migalhas, assinatura de e-mail e slides. Os links antigos continuam funcionando pelo 301, então a troca pode ser feita com calma, a começar pelos perfis.

## Search Console

1. Criar a propriedade do tipo **Domínio** `rafaelcanesso.com`, com a mesma conta Google da atual, e confirmar pelo TXT.
2. Enviar `https://rafaelcanesso.com/sitemap.xml`.
3. Inspecionar e pedir indexação da home, de `/comece/`, de `/ferramentas/selic/` e dos três textos com mais impressões.
4. Manter a propriedade antiga aberta. Os avisos de redirecionamento nela são esperados. As impressões passam de uma para a outra ao longo de semanas.

## IndexNow

A chave atual serve, porque o arquivo passa a ficar na raiz. Depois do HTTPS, enviar uma vez os endereços do sitemap com `host` igual a `rafaelcanesso.com`. Cada domínio precisa da própria chave publicada, então não enviar os endereços antigos por aqui. Fonte: [IndexNow](https://www.indexnow.org/faq).

## Conferência

```bash
# cada página do sitemap responde 200 e aponta para si mesma
python ~/.claude/skills/diretor-seo/scripts/seo.py no-ar https://rafaelcanesso.com

# links antigos: 301 e o caminho certo no Location
for c in "" "comece/?de=yt" "ferramentas/estoque/" "diario/pix-taxado-2027-split-payment/"; do
  curl -sI "https://veigalaw.github.io/diario-tributario/$c" | grep -i "^HTTP\|^location"
done

# www e .com
curl -sI https://www.rafaelcanesso.com/ | grep -i "^HTTP\|^location"
curl -sI "https://rafaelcanesso.com.br/comece/?de=ig" | grep -i "^HTTP\|^location"
```

Repetir os links antigos uma vez por mês.

## Depois de 12 meses, se ele quiser tirar o repositório de lá

Olhar primeiro, na propriedade antiga do Search Console, se ainda chega gente pelos links velhos. Se não chegar, transferir em Settings › Transfer ownership: quem recebe tem um dia para aceitar. Verificar o domínio na conta nova e trocar o CNAME do `www` para `<conta-nova>.github.io`.

Se ainda chegar gente, ou se a saída tiver de ser antes do prazo, criar na conta `VEIGALAW`, logo após a transferência, um repositório novo com o nome `diario-tributario`. Ele teria uma página por endereço antigo, cada uma com `<meta http-equiv="refresh" content="0; url=...">` e a canonical da página nova. O Google [trata esse redirecionamento imediato como permanente](https://developers.google.com/search/docs/crawling-indexing/301-redirects). Funciona, e dá mais trabalho e menos garantia que o 301.

## Só o Rafael faz

Comprar os domínios, criar a conta da Cloudflare, mexer no DNS, verificar o domínio e salvar o campo Custom domain, ligar o HTTPS, criar a propriedade no Search Console, trocar os links dos perfis e combinar a permanência do repositório com o escritório.
