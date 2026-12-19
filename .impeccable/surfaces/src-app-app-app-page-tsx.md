---
version: 1
slug: "src-app-app-app-page-tsx"
primary_target: "src/app/(app)/app/page.tsx"
related_targets: ["src/app/(app)/app/layout.tsx","src/app/globals.css"]
---

# Surface brief: app logado do CineLog (todas as telas autenticadas, com as públicas herdando o mundo)

Mode: operate. Audience and job: see PRODUCT.md (registrar no celular, no escuro, logo após assistir).
Constraints: tema escuro único; significados fixos de cor (dourado = nota, verde = assistido, azul = quero ver, vermelho = perigo); WCAG AA; nada de cara de rede social, streaming, painel SaaS ou brilho/neon; menos cards; barra inferior com 4 abas.

## Direction contract

THESIS: O diário é um catálogo de festival que você mesmo escreve: cada registro é uma ficha numerada e a nota é a cédula de voto do público. Recusa a grade escura de pôsteres de streaming e os cards de painel.

OWN-WORLD: Fundo preto quente de sala (#100F0D) com texto marfim de papel (#EDE6D8) e fios de 1px em vez de caixas. Títulos em Archivo condensado, caixa-alta, peso 700+; corpo em Geist; números (datas, durações, Nº, notas) em Geist Mono tabular. As cores fazem trabalho: dourado só na cédula e nas notas, verde no visto e no Continuar, azul no quero ver, vermelho no perigo. Listas de fichas, não cards.

STORY: A pessoa abre o app depois dos créditos, encontra o título pela busca ou pelo Continuar, marca Assisti com um toque e vota na cédula. Volta ao Início e vê a ficha nova no topo do diário com o seu número.

FIRST VIEWPORT: Início no celular. Cabeçalho com CINELOG condensado, a contagem "N registros no diário" em mono e o avatar que leva ao Perfil. Abaixo, a busca de 48px. Depois, a faixa Continuar entre dois fios, com pôster, título condensado, código T2E05 e os botões Assisti (verde) e Até aqui. Em seguida, "Seu diário": fichas numeradas com pôster carimbado de visto, metadados e a cédula de 5 casas com a nota em mono. A barra inferior tem 4 abas (Início, Buscar, Biblioteca, Clube), com um traço acima da aba ativa. Assinatura: a cédula numerada como controle e exibição da nota.

FORM: Catálogo da Mostra; posição 5 da lista ordenada; seed:aa64ed45c2bf223e

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Raises (desafiantes recusados)
- ikeda-datamatics: algarismos tabulares alinhados em todo dado.
- rw-timetable-slide-rack: escala curta de quatro tamanhos, hierarquia por peso e caixa-alta.
- pop-culture-shelf-doujin-event-catalog: estado marcado no próprio pôster.
- japanese-high-density-web: listas densas no lugar de cards.
- brand-identity-canon-saville-catalog-sleeve: cada registro numerado no diário.
- vernacular-ephemera-jet-age-ticket-wallet: estados carimbados; remover oferece desfazer.

## Open decisions
- Perfil sai da barra e entra pelo avatar do cabeçalho; Próximos, Quero ver, Para você e Top 10 entram por Início, Buscar e Biblioteca.
