---
name: CineLog
description: Diário pessoal de filmes e séries, escrito como o catálogo de uma mostra.
colors:
  sala: "#100F0D"
  sala-surface: "#171513"
  sala-elevated: "#211E1A"
  fio: "#2E2A25"
  marfim: "#EDE6D8"
  marfim-secondary: "#A39C90"
  cinza-decorativo: "#5E5850"
  cedula-dourada: "#F2C230"
  visto-verde: "#2BD46A"
  quero-ver-azul: "#5B8DEF"
  perigo-vermelho: "#EF5B4C"
typography:
  display:
    fontFamily: "Archivo, sans-serif"
    fontSize: "clamp(2rem, 1.7rem + 1.3vw, 2.5rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0.01em"
    fontVariation: "'wdth' 75"
  headline:
    fontFamily: "Archivo, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0.01em"
    fontVariation: "'wdth' 75"
  title:
    fontFamily: "Archivo, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0.01em"
    fontVariation: "'wdth' 75"
  body:
    fontFamily: "Geist, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1rem
    letterSpacing: "0.1em"
  num:
    fontFamily: "Geist Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    fontFeature: "'tnum'"
rounded:
  stamp: "2px"
  poster: "3.6px"
  ballot: "4px"
  control: "6px"
  full: "9999px"
spacing:
  gutter: "16px"
  gutter-md: "32px"
  ficha-y: "16px"
  ficha-gap: "16px"
  section: "40px"
components:
  button-primary:
    backgroundColor: "{colors.marfim}"
    textColor: "{colors.sala}"
    rounded: "{rounded.control}"
    height: "48px"
  button-watched:
    backgroundColor: "{colors.visto-verde}"
    textColor: "{colors.sala}"
    rounded: "{rounded.control}"
    height: "48px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.marfim}"
    rounded: "{rounded.control}"
    height: "48px"
  ballot-cell:
    backgroundColor: "transparent"
    textColor: "{colors.marfim-secondary}"
    rounded: "{rounded.ballot}"
    height: "48px"
  ballot-cell-filled:
    backgroundColor: "{colors.cedula-dourada}"
    textColor: "{colors.sala}"
  stamp-visto:
    backgroundColor: "{colors.sala}"
    textColor: "{colors.visto-verde}"
    rounded: "{rounded.stamp}"
  search-input:
    backgroundColor: "transparent"
    textColor: "{colors.marfim}"
    rounded: "{rounded.control}"
    height: "48px"
  bottom-tab:
    backgroundColor: "{colors.sala}"
    textColor: "{colors.marfim-secondary}"
    height: "64px"
  bottom-tab-active:
    textColor: "{colors.marfim}"
---

# Design System: CineLog

## Overview
**Creative North Star: "Catálogo da Mostra"**

O diário é um catálogo de festival que a própria pessoa escreve. Cada registro é uma ficha numerada, e a nota é a cédula de voto do público. A tela é uma sala escura depois dos créditos: fundo preto quente, texto marfim de papel e fios de 1px no lugar de caixas. O app é usado no celular, à noite, logo depois de assistir. A ordem de leitura vem do peso e da caixa-alta, não de cartões.

O sistema recusa de propósito quatro caras: rede social (sem feed, curtidas ou avatares alheios), streaming (sem grade escura de pôsteres; a arte de fundo só aparece no hero do detalhe), painel SaaS e brilho ou neon.

**Key Characteristics:**
- Listas de fichas separadas por fios, nunca grades de cards.
- Títulos em Archivo condensado e caixa-alta; números em Geist Mono tabular.
- Cor só com significado: dourado = nota, verde = assistido, azul = quero ver, vermelho = perigo.
- Estados carimbados no próprio pôster (VISTO, EM CURSO, PAUSADA, PAREI, QUERO VER).
- A cédula de cinco casas é o controle e a exibição da nota.

## Colors
Paleta de sala de cinema: um preto quente, um marfim de papel e quatro cores que só aparecem quando carregam significado.

### Primary
- **Cédula dourada** (#F2C230): nota e aba ativa da navegação. Aparece no preenchimento da cédula, no valor em mono, no ranking do Top 10, na seleção de texto e no cursor de digitação.

### Secondary
- **Visto verde** (#2BD46A): assistido. Usado no botão Assisti, no carimbo VISTO/VENDO, no rótulo Continuar e na barra de progresso.
- **Quero ver azul** (#5B8DEF): lista de desejos e o carimbo QUERO VER. Também é a cor do anel de foco.
- **Perigo vermelho** (#EF5B4C): remoções e erros.

### Neutral
- **Sala** (#100F0D): o fundo de todas as telas, a barra inferior e o texto sobre botões claros.
- **Sala superfície** (#171513) e **Sala elevada** (#211E1A): o diálogo e o estado de hover; não servem como fundo de seção.
- **Fio** (#2E2A25): toda borda e divisor de 1px.
- **Marfim** (#EDE6D8): o texto principal e o botão primário.
- **Marfim secundário** (#A39C90): metadados, rótulos e abas inativas.
- **Cinza decorativo** (#5E5850): fica abaixo de 4.5:1 sobre o fundo, por isso só serve para ícones de placeholder e bordas inativas, nunca para texto.

### Named Rules
**The Meaning-Only Color Rule.** Cada cor acesa tem um significado fixo. Uma tela sem nota, sem visto e sem lista de desejos fica inteiramente em marfim sobre sala.

**The Hairline Rule.** Fichas e seções se separam por fios de 1px (#2E2A25). Só números, notas e grupos ganham um bloco de vidro.

## Typography
**Display Font:** Archivo (eixo variável de largura em 75%, peso 800, caixa-alta), com fallback sans-serif. É a voz dos títulos de catálogo.
**Body Font:** Geist, para leitura, ações e metadados.
**Label/Mono Font:** Geist Mono tabular, só para números: Nº do registro, datas no campo, código T2E05, a contagem do diário e a nota.

### Hierarchy
- **Display** (800, 28–40px fluidos, altura de linha 1.1, caixa-alta, largura 75%): o h1 de cada página e o título da obra.
- **Headline** (800, 22–24px fluidos, caixa-alta condensada): títulos de seção como "Seu diário".
- **Title** (800, 18px, caixa-alta condensada): o título de cada ficha.
- **Body** (400, 14–16px, altura de linha 1.5, até cerca de 65 caracteres): sinopses e descrições.
- **Stat** (Archivo 800 condensado, 28–32px, tabular): o número que importa na tela (contagem, nota, posição), com rótulo de 12px ao lado ou abaixo.
- **Label** (600, 12px, espaçamento 0.1em, caixa-alta, marfim secundário): nomes de seção como DIREÇÃO, ELENCO e ÍNDICE. Nunca vai acima de um título como "eyebrow".
- **Num** (Geist Mono, 12px, tabular): apenas dados numéricos.

### Named Rules
**The Numbers-Only Mono Rule.** Mono serve só para números e códigos no meio do texto; números de destaque usam Stat. Metadados que misturam palavras ("Filme · 2023 · 12/12/26") ficam em Geist com `tabular-nums`.

## Layout
Grid de 8pt: espaços entre blocos em múltiplos de 8 (8, 16, 24, 32, 40), com meio passo de 4 só dentro de componentes. Alvos de toque têm 48px (40px nos botões pequenos).

Coluna única de leitura com no máximo 672px (`max-w-2xl`) nas listas e 1024px no detalhe do título. As margens laterais são 16px no celular e 32px a partir de 768px, sempre somadas à área segura (`--safe-top`, `--safe-right`, `--safe-bottom`, `--safe-left`; `px-safe` nas páginas públicas e no admin).

No celular há uma barra inferior flutuante, em forma de pílula e solta das bordas, com 4 abas (Início, Buscar, Biblioteca, Clube). A partir de 768px ela dá lugar a uma barra lateral de 224px com todos os destinos. Todas as páginas, menos as raízes, têm o botão Voltar no topo (36px à vista, 48px de toque).

## Elevation & Depth
Vidro em três camadas, sobre uma luz quente e fraca no fundo:
- **glass-tile:** blocos no fluxo (notas, números, grupos). Sem desfoque, para não pesar em listas.
- **glass:** barras fixas e o botão Voltar. Desfoque de 20px.
- **glass-raised:** diálogos, menus e avisos. Desfoque de 32px e a única sombra larga do sistema.

Com `prefers-reduced-transparency` ou `prefers-contrast: more`, as camadas ficam opacas; no contraste alto, as bordas também ficam mais claras. As listas continuam separadas por fios, sem vidro.

## Motion
- **Pulso:** todo botão afunda ao toque e pulsa ao clique (320ms).
- **Expansão:** o pôster ou cartão tocado cresce até a página de destino (420ms), e o diálogo cresce do botão que o abriu (320ms).
- **Borracha:** no topo, puxar estica o conteúdo com resistência; ao soltar, ele volta com mola (480ms).
- **Deslize:** trocar de aba leva a página para o lado da aba tocada; as barras ficam paradas. Voltar traz a página pela esquerda.
- **Barra:** encolhe ao rolar para baixo e volta ao rolar para cima. O ícone selecionado preenche e faz um gesto curto, próprio do desenho.
- **Envio que precisa esperar:** o botão recolhe até um círculo com o ícone de carregamento, fica verde com um check e a mensagem, e só então o diálogo fecha (`SubmitButton`).
- **Otimismo:** o estado muda no toque, sem spinner. Se o servidor falhar, volta e um alerta explica.
- **Reset:** tocar na aba atual zera a página.
- Com `prefers-reduced-motion`, tudo acontece sem animação.

## Shapes
Cantos quase retos. O carimbo usa 2px, o pôster 3.6px com anel interno de 1px, a casa da cédula 4px e botões e campos 6px. Redondos são só o avatar, a barra inferior, o botão Voltar e o botão durante o envio. Os cartões da retrospectiva usam 16px. A folha inferior do diálogo tem 4.8px só nos cantos de cima. Badges são etiquetas retangulares em caixa-alta, não pílulas.

## Components

### Ficha
*O registro de catálogo.* É uma linha com o número (mono, em três dígitos, como 012) ou a posição no ranking (dourada, em dois dígitos), o pôster carimbado e o título condensado que serve de link. Abaixo vêm os metadados em uma linha e, por fim, a nota ou as ações. Cada ficha tem um fio embaixo, e a lista tem um fio em cima.

### Cédula (Signature Component)
*O voto do público.* São seis casas: uma estreita para o 0 e cinco de 48px de altura. Cada casa de 1 a 5 tem duas metades tocáveis, n−0,5 à esquerda e n à direita, feitas de radios nativos. O preenchimento dourado avança da esquerda, e o algarismo fica no canto inferior esquerdo, em sala sobre o dourado. O valor aparece em mono dourado de 24px na linha do rótulo. "Sem nota" é diferente de 0. A versão de leitura (`Stars`) usa casas de 12px ou 16px com o número ao lado.

### Carimbo
*Estado marcado no pôster.* Etiqueta girada −6° no canto inferior esquerdo do pôster, com borda de 1px na cor do estado, fundo de sala a 85% e texto de 7px em caixa-alta com espaçamento 0.05em. Pausada e Parei usam o marfim secundário. Palavras sem duplo sentido ("Em curso", não "Vendo").

### Buttons
- **Primário:** fundo marfim e texto sala.
- **Marcar como assistido / Marcar visto:** contornado com um círculo vazio enquanto não foi visto. Só depois de visto fica preenchido em verde ("Assistido", "Visto", com círculo marcado). Verde cheio é um estado, nunca um convite.
- **Contornado:** borda marfim a 30% que vai a 60% no hover.
- **Fantasma:** para ações secundárias, como Até aqui e Avaliar.
- **Medidas:** 48px de altura em telas de toque e 6px de raio. O foco mostra um anel azul de 3px a 50%.
- **Durante o envio:** o botão otimista não muda, porque o novo estado já aparece na tela. O que espera o servidor usa `SubmitButton`, fica `aria-busy` e ignora novos cliques.

### Inputs
A busca tem 48px de altura, ícone de lupa e texto de 16px, e o campo Ano fica em mono. Os campos usam borda de fio, raio de 6px e cursor dourado.

### Estado vazio
*A sala depois da sessão.* Ilustração vetorial centralizada (176px), título em display, texto curto e até duas ações. Não leva fios de moldura.

### Hero do detalhe
Ocupa 44% da altura (38% no episódio), de ponta a ponta, por baixo da barra de status. A arte some num degradê até a sala; no pé ficam o pôster pequeno, o título, os metadados e a nota geral à direita. Sem arte, o pôster desfocado preenche a cena.

### Página da série e do episódio
*Pouco na tela, o resto a um toque.* A série mostra a sinopse em duas linhas, a temporada num select marfim, **Informações** e **⋯**. Informações abre uma folha com um cartão por assunto; ⋯ guarda status, compartilhar e remover. Cada episódio é um cartão com imagem, número, título e um check redondo: tocar no cartão abre o episódio, tocar no check só marca, sem mexer na rolagem. A nota fica na página do episódio, na cédula compacta (casas de 36px), e salva no toque.

### Navigation
Barra inferior com 4 abas. A aba ativa fica amarela sobre uma pílula que desliza até ela, com o ícone preenchido, então o estado não depende só de cor. Ao rolar, o topo mostra o pôster e o título da página sobre desfoque. Os filtros são abas de índice com sublinhado de 2px no item ativo e rolagem horizontal no celular.

## Do's and Don'ts

### Do:
- **Do** usar fios de 1px (#2E2A25) para separar fichas e seções.
- **Do** reservar o dourado (#F2C230) para a nota e o verde (#2BD46A) para o assistido.
- **Do** mostrar o estado como carimbo no pôster e também em texto.
- **Do** usar Geist Mono tabular só em números e códigos.
- **Do** manter alvos de toque com pelo menos 48px (40px nos botões pequenos).
- **Do** ilustrar estados vazios com as cenas da sala (sala vazia, balde de pipoca vazio, refri derramado), em vetor geométrico de traço marfim secundário.

### Don't:
- **Don't** transformar listas de títulos em grades de cards. Blocos de vidro são para números, notas e grupos.
- **Don't** pôr rótulos pequenos ("eyebrows") acima de títulos.
- **Don't** usar desfoque dentro de listas, nem brilho ou neon.
- **Don't** usar glifos unicode no lugar de ícones; os ícones vêm de lucide.
- **Don't** usar uma barra lateral colorida em um bloco para dar destaque; use fios acima e abaixo.
- **Don't** pôr mais de 4 abas na barra inferior.
