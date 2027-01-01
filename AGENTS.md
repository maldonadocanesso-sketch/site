# Regras para quem escreve ou reescreve neste repositório (Codex, Astra, ChatGPT, Claude)

Leia o `CLAUDE.md` inteiro antes de mexer: ali estão o desenho, a voz, o SEO e as regras de publicação. Este arquivo resume o que mais pesa para a busca e para a captação, fechado em 01/01/2027 em dupla (Claude e Astra), depois de pesquisa em fontes de 2025 e 2026.

## Ao escrever ou reescrever um texto

1. **A resposta vem antes da história.** Todo artigo de intenção prática abre com a resposta em duas ou três frases que se sustentam sozinhas, com a lei e o artigo, e com o prazo quando houver prazo. A narrativa, o exemplo e o raciocínio vêm depois. Nada de resposta escondida em aba, sanfona ou PDF.
2. **Subtítulos que dizem a pergunta real.** O `##` descreve a dúvida de quem chega pela busca ("Quando cabe exceção de pré-executividade?"). A voz pessoal fica nos parágrafos.
3. **Uma página por intenção de busca.** Antes de criar texto novo, veja se já existe página para aquela dúvida; se existir, melhore a que existe. Não crie página por cidade nem por variação de palavra.
4. **Não mude `title`, `seo_title`, `description`, `permalink`, `passo`, `date` nem o nome do arquivo** ao reescrever a voz. O endereço e o título são o que o Google já conhece.
5. **Não mude o conteúdo jurídico ao mexer na voz.** Lei, artigo, prazo, alíquota e número ficam como estão. Afirmação jurídica nova só com a fonte oficial lida no dia.
6. **Voz de equipe nas páginas de serviço (pedido do Rafael em 01/01/2027).** Página inicial (menos "Quem sou"), `/atuacao/`, `/contato/`, `/contadores/`, `/comece/`, botões e o bloco do próximo passo falam em "nós": "examinamos", "como conduzimos os casos", "fale conosco". Artigo assinado, `/sobre/` e a linha do autor continuam pessoais (no artigo, "eu"; na assinatura, terceira pessoa: "Atua na defesa de..."). Não escreva "nossa equipe", "nossos advogados" nem número de profissionais: seria afirmação de fato sobre a estrutura.
6. **Links internos pela pertinência.** Cada artigo aponta, dentro de uma frase, para a calculadora e para o artigo vizinho do assunto, com um texto que diz para onde o link leva. Sem "saiba mais".
7. **Limites da OAB (Provimento 205/2021):** sem promessa de resultado, sem "especialista", "melhor" ou "referência", sem preço, sem "consulta grátis", sem caso de cliente, sem convite para contratar.
8. **Redação:** sem travessão, sem a construção "não é X, é Y", sem tríade retórica, sem pergunta retórica no fecho.
9. **Nunca o endereço de rua.** Só "São Caetano do Sul, no ABC paulista".

## Decisões de arquitetura já tomadas (não refazer)

- A seção de textos chama-se **Artigos**; o endereço continua `/diario/`.
- Os guias de execução fiscal e de sócio serão incorporados aos artigos já publicados sobre o mesmo assunto; o de holding vira a comparação quantitativa e o do acordo com a PGFN vira o acompanhamento dos editais. Isso entra depois que a reescrita de voz dos artigos chegar ao repositório.
- As páginas de cidade tratam de um problema municipal concreto. A expressão "advogado tributarista" com região fica para uma só página, `/atuacao/abc-paulista/`.
- As páginas de `/atuacao/` são a prioridade de publicação, antes de mais artigos. Cada uma depende da leitura do Rafael.
- Não usar `llms.txt`, `FAQPage`, `LegalService` sem endereço, páginas em massa, pop-up de saída nem "perto de mim" no texto.

## Antes de enviar

`git pull --rebase origin main` (há mais de uma sessão escrevendo), `bash design/ferramentas/montar.sh design/_previa-seo/jekyll` e `python design/ferramentas/seo.py auditar design/_previa-seo/jekyll`. Com erro, não publique.
