---
layout: post
title: "Pix vai ser taxado em 2027? O que é o split payment e quando começa"
seo_title: "Split payment em 2027: como funciona e quando começa"
date: 2026-12-26 12:00:00 -0300
categoria: pratica
categoria_label: "Da prática"
resumo: "A transferência por Pix continua sem tributo. A reforma criou a separação automática do IBS e da CBS quando uma venda é paga. Eu explico quem entra, quando começa e o efeito no seu caixa."
description: "Pix vai ser taxado em 2027? Não. Entenda o split payment da LC 214/2025: como o banco separa IBS e CBS, quem entra primeiro e o efeito no caixa."
marca: "Art. 31"
image: "/assets/img/og/pix-taxado-2027-split-payment.jpg"
arte: mascara
estilos: [painel, posts]
---

A pergunta sobre o Pix voltou com força neste fim de ano, então vamos por partes. O Pix que você manda para a sua mãe chega inteiro, sem tributo nenhum sobre a transferência, e a Receita Federal reafirmou isso em dezembro. O boato cresceu em volta de uma regra que existe de verdade e que ganhou um nome difícil, *split payment*. A reforma tributária criou um mecanismo que separa o imposto de uma venda no instante em que o pagamento é liquidado, e o Pix está entre os meios de pagamento alcançados. Para quem compra, o preço é o mesmo. Para quem vende, muda o dia em que o dinheiro do imposto sai da conta.
{% comment %}CONFERIR: não localizei hoje, em gov.br/receitafederal, a nota de dezembro de 2026 em que a Receita reafirma que não há tributo sobre a transferência por Pix. A afirmação é a do texto de 26 de dezembro.{% endcomment %}

Eu resumi o assunto em pouco mais de um minuto de vídeo. Aqui vai o caminho completo, com o artigo da lei e a conta que a empresa precisa fazer.

{% assign pt_v = site.data.ultimos.videos | where: "id", "_k0DMa7YL44" | first %}
<div class="pn pt-video pt-video--short">{% if pt_v %}{% include yt-fachada.html v=pt_v nivel="span" %}{% else %}<a class="pt-video__reserva" href="https://www.youtube.com/shorts/_k0DMa7YL44" target="_blank" rel="noopener">Assistir no YouTube ao vídeo sobre o Pix e o split payment</a>{% endif %}</div>
<script src="{{ '/assets/js/yt.js' | relative_url }}" defer></script>

## O que diz a lei

O art. 31 da Lei Complementar 214/2025 determina que os prestadores de serviços de pagamento e as instituições que operam os sistemas "deverão segregar e recolher", no momento da liquidação financeira da transação, os valores do IBS e da CBS. Segregar, aqui, é separar. A regra se aplica às transações de pagamento "relativas a operações com bens ou com serviços".

Esse recorte resolve a dúvida mais comum. O dinheiro que você manda para a sua mãe não paga uma compra, portanto não há operação tributada nem valor a separar. O tributo incide sobre a venda, e o Pix é apenas o meio pelo qual ela foi paga.

## Como a separação funciona

Vamos imaginar a loja do Seu João vendendo para outra empresa. No procedimento padrão do art. 32, o fornecedor, que é o Seu João, informa no documento fiscal os débitos de IBS e CBS daquela operação e vincula a nota ao pagamento. Antes de entregar o dinheiro a ele, a instituição consulta o sistema do Comitê Gestor e da Receita. O valor retido corresponde aos débitos da operação menos a parte que já tenha sido extinta, inclusive com créditos do próprio fornecedor.
{% comment %}CONFERIR: o art. 32, § 1º, da LC 214/2025 foi alterado pela Lei Complementar 227/2026. Na redação que li hoje no Planalto, quem transmite ao prestador de serviço de pagamento as informações de vínculo e de valor é o "originador da transação de pagamento" (pagador ou recebedor), e o § 2º-A trata da inclusão do vínculo no documento fiscal pelo fornecedor. A frase acima repete o texto de 26 de dezembro, que descreve a redação anterior. O dono precisa decidir se ajusta.{% endcomment %}

E se a consulta não puder ser feita? Aí a instituição separa o débito cheio, e o excesso deve ser devolvido em até três dias úteis. O art. 34 esclarece ainda que o banco responde pela separação e pelo repasse, sem se tornar responsável tributário pela operação, e que o contribuinte continua obrigado a pagar eventual saldo.

## Quem entra primeiro

O Manual de Operações do Comitê Gestor do IBS, na versão 1.0.1, chama a primeira fase de "B2B Opcional". Nela, "o split aplica-se exclusivamente a operações entre Pessoas Jurídicas (PJs)", e a adoção é facultativa para quem inicia a transação. Os bancos e as demais instituições participantes, por sua vez, precisam se adequar.
{% comment %}CONFERIR: não li hoje o Manual de Operações do Split Payment, versão 1.0.1, no site do Comitê Gestor. As citações entre aspas são as do texto de 26 de dezembro.{% endcomment %}

A previsão divulgada pela imprensa a partir de nota da Receita é o segundo semestre de 2027, ainda sem dia marcado. Eu também não encontrei norma que fixe quando o mecanismo será obrigatório, e as datas que circulam divergem entre si.

O consumidor final está fora dessa primeira fase, mas continua dentro do desenho da lei. O art. 35, § 1º, prevê que o split entre em funcionamento de forma simultânea, nos principais meios de pagamento do varejo, para as vendas a quem não é contribuinte regular do IBS e da CBS. Quando isso acontecer, o comprador continuará pagando o preço da mercadoria. A diferença aparecerá na conta de quem vende.

## O efeito no caixa

O mecanismo antecipa o momento em que o valor sai das mãos da empresa, sem criar um tributo novo e sem alterar, por si, a alíquota. Hoje, entre receber do cliente e recolher o imposto, passam-se dias ou semanas, e muitos negócios usam esse intervalo como capital de giro.

Com a separação na liquidação, a empresa recebe o líquido. Quem compra insumos com crédito tende a sentir menos, porque o crédito reduz o valor retido no procedimento padrão. Quem opera com margem curta e poucos créditos precisa refazer a projeção com o dinheiro que efetivamente entrará.

## Os dois lados

A Receita apresenta o split payment como instrumento contra a sonegação e a concorrência desleal, e o argumento tem peso: quem emite nota e não recolhe disputa preço com quem recolhe. Há também um ganho para o comprador, cujo crédito depende da extinção do débito na etapa anterior e fica mais seguro quando o recolhimento ocorre no pagamento.

A crítica está no custo da transição. O fisco passa a receber antes, e a perda de prazo recai sobre empresas que sempre pagaram em dia. O resultado dependerá da velocidade da consulta, da devolução dos excessos e do reconhecimento dos créditos, pontos que só a operação vai mostrar.

## O que dá para fazer agora

Convém calcular quanto do capital de giro da sua empresa vem hoje do intervalo entre receber e recolher e simular o recebimento líquido nas vendas para outras empresas. Verifique também se o sistema de emissão de notas conseguirá vincular documento e pagamento. São tarefas de 2027, só que o orçamento do ano se fecha nestas semanas.

## Base legal

- [Lei Complementar 214/2025](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm), arts. 27, 31 a 35 e 47
- Manual de Operações do Split Payment, versão 1.0.1, Comitê Gestor do IBS, item 1.2
- Na imprensa: A Tribuna (RJ), 23 de dezembro de 2026, e Exame, 11 de dezembro de 2026

<p class="nota">Texto atualizado até 26 de dezembro de 2026. A redação foi revista em 31 de dezembro de 2026, sem mudança de conteúdo.</p>

<p class="pt-irmas"><span class="placa">Do mesmo assunto</span> <a href="{{ '/diario/ibs-cbs-base-lucro-presumido/' | relative_url }}">IBS e CBS na base do lucro presumido</a> <a href="{{ '/diario/pis-cofins-janeiro-fevereiro-2027-adiamento-cbs/' | relative_url }}">PIS e Cofins em janeiro e fevereiro de 2027</a> <a href="{{ '/ferramentas/estoque/' | relative_url }}">Conta do crédito de CBS sobre o estoque</a></p>
