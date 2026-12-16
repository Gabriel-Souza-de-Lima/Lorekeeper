# Fidelidade visual do Phandelver V2

O HTML aprovado de SHA-256 `6618e8d13feae6d6896ef2ad557de9eefa7b3f2ae0164c9200cb2354c112e18e` é normativo para as superfícies equivalentes. A base auditada é `03f3e3d`. PHV2-01 a PHV2-13 continuam funcionais. O [aceite visual do mantenedor](../ux-ui/auditoria/uxr-07.md#aceite-visual-do-mantenedor) encerrou a UXR-07 como etapa de produto. As notas de rodadas abaixo preservam o estado histórico.

| ID | Critério | Origem da divergência inicial |
| --- | --- | --- |
| FV-01 | Lateral 232/68, marca e botão na linha, Sobre no fim, cabeçalho móvel até 700 px, rolagem independente. | Grade 224/72, cabeçalho em duas linhas e conteúdo sem fixação. |
| FV-02 | Área 1180/850 e tokens do HTML. Compare tipografia, bordas, raios, ícones e áreas de toque. | Valores de raiz anteriores, bordas sempre opacas, largura aplicada ao próprio main. |
| FV-03 | Indicadores 4/2 colunas no ponto de 900 px. Sessões recentes, missões, pendências e pessoas conforme composição de referência. | Indicadores auto-fit, cartões afins em listas simples e pessoas sem grade. |
| FV-04 | Anexos com quantidade, último arquivo e lista expansível, formulário sob demanda. | Disclosure externo genérico e registros sem grade responsiva. |
| FV-05 | Coleções, leitura e formulários seguem os componentes normativos. Controles extras preservam contratos e proteção. | Superfícies operacionais mantinham hierarquia e medidas da UXR-06. |
| FV-06 | Prova visual com fixture Phandelver, cinco larguras, CSS computado, tolerância geométrica de até 2 CSS px e evidência lado a lado. | A validação anterior media reflow e interação, sem equivalência de geometria. |

A auditoria extraiu as regras do CSS original, incluindo as variações de 900 e 700 px. Foram examinados shell, leitura, grupos de ação, diálogos, coleções, anexos, busca, editor, wiki, perspectivas, campanhas, anotações, lixeira, importação e Sobre. A comparação de capturas usa Chromium, escala 1, viewport de 900 px de altura e as cinco larguras acordadas.

## Implementação e exceções

A lateral compartilhada usa a mesma grade, espaçamento, seletores ativos e vetores do HTML. O nome real da campanha pode ocupar mais linhas no grupo contextual. O destino Sobre fica na base quando há espaço e permanece alcançável por rolagem quando o conteúdo excede a altura. No acervo o contexto de campanha fica ausente. O cabeçalho móvel usa marca, ícone e expansão em fluxo.

Os registros recentes têm número visual independente, título marfim de 18 px (17 no móvel), data, resumo e seta. Os painéis de missões e pendências usam divisores e exibição parcial do total. Pessoas têm painel de largura total e grade 2/1. Anexos têm título, ação, total, último registro e lista expansível. Os dados reais mantêm os nomes dos PDFs de ensaio e os controles de renomeação e vinculação. A descrição longa da campanha fica na área secundária, de modo que o cabeçalho e os indicadores continuem comparáveis. Estado real, metadados e ações administrativas permanecem disponíveis.

Os tokens normativos foram aplicados ao shell, painéis, campos, leitura, editor, diálogos, anotações, busca, favoritos, importação e Sobre. Wiki, sessões, missões, pendências, busca, favoritos e lixeira reaproveitam hierarquia e divisores de registros. A tipografia e área de leitura seguem o modelo nas regiões comparáveis. O editor mantém controles adicionais de gravação, revisões e rascunho. Navegação contextual, ações destravadas por confirmação, perspectivas, exportação e backup seguem os contratos funcionais. Inputs, seletor nativo e diálogo mantêm borda opaca para identificação e foco; divisores, painéis e atalhos secundários usam borda suave. O texto de estado preserva seu significado além da cor.

## Ensaio reproduzível

Com a aplicação compilada, execute o teste `phandelver-visual.spec.ts` na suíte E2E. A execução padrão mede a aplicação contra o oráculo de valores extraídos do CSS aprovado. Com `PHANDELVER_REFERENCE` apontando para o HTML original, o mesmo teste confere o hash e compara CSS computado e geometria diretamente com o protótipo nas mesmas condições de navegador. A tolerância é de até 2 CSS px nas regiões equivalentes. Esse ensaio não depende da igualdade pixel a pixel de telas que contêm dados ou ações operacionais adicionais.

O arquivo de evidências reúne a referência, a aplicação anterior, a revisão e composições de comparação nas cinco larguras. A imagem de diferença é diagnóstica e inclui diferenças de texto real, origem e ações. As asserções de CI usam as regiões equivalentes. Os snapshots raster da aplicação ficam como evidência da rodada, e seu congelamento como baseline visual depende do aceite comparativo. Leitores de tela e dispositivos físicos ficam pendentes de avaliação.

### Evidências desta rodada

Em 1280 CSS px, a faixa dos indicadores passou de x=272,00, y=239,58 e 960,00 × 96,70 para x=283,19, y=157,08 e 945,62 × 90,50, iguais aos valores calculados no protótipo. Sessões recentes passou de 536,77 para 508,17 px de altura, frente a 506,67 px do HTML. Essa diferença de 1,50 px também foi medida a 1920 px. A lateral passou de 224 para 232 px, com rolagem independente confirmada a 360 px de altura. O teste direto verifica o hash original, as coordenadas e estilos selecionados em cinco larguras.

Red reprovou a fonte de 25,6 px dos indicadores frente ao valor normativo móvel. Green validou os valores e a composição atualizada. Refactor reuniu os estilos compartilhados do shell e dos registros e manteve a identificação opaca de controles. O cenário direto passou em três repetições. Lint, análise de tipos, build, 5 unitários, 84 de integração e 62 E2E passaram localmente. O aviso de tamanho do bundle permanece. [Teste visual](../../tests/e2e/phandelver-visual.spec.ts)

## Refinamento de alinhamento após o PR #89

Base `4e81f1c`. A lateral recolhida herdava a ordem do cabeçalho horizontal ao empilhar os controles. O reset `.session-list { padding: 0 }` anulava o recuo de `.panel` em listas que acumulavam as duas classes. Pendências preservava o recuo porque o painel envolvia a lista. O rodapé de sessão compartilhava o divisor opaco e o recuo lateral dos cartões de campanha, com a folga inferior acumulada pelo padding do registro.

| ID | Aceitação |
| --- | --- |
| FV-R01 | Expansão no topo da faixa desktop, marca acionável, Sobre alcançável por rolagem, alinhamento horizontal e cabeçalho expandido/móvel preservados. |
| FV-R02 | Missões, Wiki e Personagens usam o mesmo recuo de Pendências, inclusive no último registro e nas linhas divisórias. |
| FV-R03 | A ação reversível usa a base horizontal do registro, folgas equilibradas e divisor suave. |
| FV-R04 | Corrigir a colisão apenas onde a lista com divisores também é painel. |
| FV-R05 | Conferir 320, 390, 768, 1280 e 1920 CSS px e altura desktop reduzida. |
| FV-R06 | Repetir FV-01 a FV-06 com a referência imutável. Nenhum snapshot definitivo antes do aceite. |

O refinamento preserva PHV2-01 a PHV2-13, MVP-03/MVP-06 e os requisitos UX-G05/G07/G08, UX-F01/F08/F12.

A faixa recolhida apresenta o acionador, a marca e os destinos em ordem vertical. O grupo Sobre permanece alcançável a 360 CSS px de altura. No desktop aberto, marca e acionador continuam na mesma linha. No mobile, o menu abre em fluxo.

O token compartilhado usa 18 CSS px no desktop e 14 no mobile. O recuo entre a borda externa e o início do registro passa de 1 para 19 CSS px no desktop e de 1 para 15 no mobile, incluindo a borda de 1 px. Os divisores acompanham o recuo dos registros. O rodapé de sessão tem 12 CSS px de folga acima e abaixo do botão, além do divisor superior de 1 px. O divisor usa a mesma cor semântica do separador entre registros. A área principal continua independente do botão de exclusão reversível.

A colisão também ocorria em Busca e Lixeira. Pendências e Favoritos usam uma lista dentro do painel e já preservavam o recuo. Campanhas, Informações, Perspectivas, anotações, anexos e formulários foram conferidos pela composição de seus estilos e ficaram fora da correção. Sessões recebeu somente o ajuste do rodapé. A regra de recuo fica restrita aos painéis que também são listas de registros com divisores.

O teste de regressão começou reprovando a ordem acessível da lateral recolhida. Com a correção, ele verifica ordem e alinhamento, rolagem da lateral, recuos internos em cinco larguras e folgas e divisores do rodapé. A fixture completa cobre listas povoadas, campanha vazia e sessão de título longo sem resumo. A variante de carga mantém a verificação de paginação e conteúdo extenso. As capturas comparáveis usam Chromium com a mesma fixture e escala em 390 e 1280 CSS px. A apresentação móvel foi emulada. O aceite comparativo e a conferência em dispositivo físico ficam pendentes. [Teste do refinamento](../../tests/e2e/phandelver-spacing.spec.ts)

A regressão local inclui lint, análise de tipos, build, 5 testes unitários, 84 de integração e 63 E2E com dois workers, inclusive comparação direta com o HTML original. O aviso conhecido do Vite permanece em 520,25 kB para o maior arquivo JavaScript minificado (154,26 kB gzip).

## Auditoria mobile após o PR #90

A auditoria Windows em `4e2ab16` mediu a faixa de indicadores abaixo da referência por 279,5 px (320), 248 px (390) e 93 px (699 e 700). O painel de visão geral duplicava a navegação contextual ao recolher o menu, com ocultação da cópia restrita ao desktop. Atalhos de retorno, busca e captura rápida também duplicavam destinos no corpo em janelas estreitas.

| ID | Aceitação |
| --- | --- |
| FV-M01 | Um único menu móvel, acionável por teclado, em fluxo e sem espaço residual quando recolhido. |
| FV-M02 | Comparação direta das regiões equivalentes da visão geral com tolerância de 2 CSS px. Diferenças de conteúdo e suas consequências registradas separadamente. |
| FV-M03 | Medição nos limites 699–701 e 899–901, nas demais larguras de auditoria e com altura reduzida. |
| FV-M04 | Testes distinguem valores normativos locais da comparação direta com o HTML original. |
| FV-M05 | Preservação do desktop, recuos e ações do PR #90 e proteção de alterações pendentes. |

Permanecem aplicáveis FV-01 a FV-06, FV-R01 a FV-R06, PHV2-01 a PHV2-13 e os requisitos UX-G05/G07/G08.

### Geometria e navegação

A navegação global e os destinos da campanha usam a mesma lateral nos dois layouts. O acionador mantém o foco na expansão. O menu móvel recolhe após a mudança efetiva de tela e o foco vai ao destino. Cancelar a saída ou receber um erro ao carregar o destino mantém o menu aberto e a tela atual. Os atalhos do acervo para Busca e Anotações rápidas e o retorno duplicado da visão geral foram removidos. Ações de conteúdo, atalhos dos indicadores e retornos contextuais permanecem.

Nova sessão ocupa uma linha própria até 700 px, como no HTML. Em tamanhos intermediários a data e os demais metadados podem quebrar sem empurrar a ação para outra linha. A auditoria complementar consultou as capturas anexadas de Campanhas, Sessões, Missões, Pendências, Wiki, Personagens, Informações, Anotações, Busca, Favoritos, Sobre, Anexos e telas de detalhe. A inspeção dos consumidores do shell confirmou a duplicação adicional no acervo. Os demais retornos têm finalidade contextual e os grupos de navegação das coleções representam paginação ou ações sobre registros.

| Largura CSS px | Indicadores antes | Indicadores depois | Diferença descontadas as linhas de conteúdo |
| ---: | ---: | ---: | ---: |
| 320 | +279,5 | −26 | 0 |
| 390 | +248 | −6,5 | 0 |
| 699 | +93 | 0 | 0 |
| 700 | +93 | 0 | 0 |
| 701 | −5 | −5 | 0 |
| 768 | +21 | +21 | 0 |
| 899 | +58 | +21 | 0 |
| 900 | +58 | +21 | 0 |
| 901 | +58 | +21 | 0 |
| 1280 | 0 | 0 | 0 |
| 1920 | 0 | 0 | 0 |
| 2560 | 0 | 0 | 0 |

Valores em CSS px, medidos na aplicação antes e depois contra o HTML original em Chromium, com altura de 900 px e escala 1. Nos 320, 390 e 701 px, a segunda linha do rótulo exclusivo do protótipo ocupa 26 px. Os metadados reais acrescentam uma linha a 390 px (19,5 px) e em parte da faixa intermediária desktop (21 px). A tabela mantém o deslocamento absoluto visível. A comparação direta mede as distâncias entre as regiões equivalentes com tolerância de 2 px, inclusive largura e altura dos indicadores e de Sessões recentes. Nos painéis seguintes, as larguras, os eixos e os intervalos são comparáveis. As alturas de Missões, Pendências, Pessoas e Anexos variam com os registros exibidos, os estados, os títulos, os nomes de arquivo e os controles operacionais. O pacote de evidências contém as coordenadas brutas, capturas, sobreposições e imagens de diferença. A auditoria em dispositivo físico e o parecer de aceite ficam com o mantenedor.

Red reproduziu a navegação duplicada e o recolhimento diante de uma falha de rede. Green removeu os destinos duplicados e moveu o recolhimento para a transição confirmada de tela. Refactor consolidou a comparação geométrica, a verificação do foco e a navegação dos testes existentes pelo menu real. Sem `PHANDELVER_REFERENCE`, o teste informa que a comparação direta ficou sem execução e roda as asserções locais de estrutura e estilo. Com a variável ativa, a comparação valida o hash original, as caixas equivalentes e os espaçamentos nas 12 larguras.

### Verificação do CI do PR #90

O [CI do candidato](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/runs/46922940670) aprovou o checkout sintético `6bb0534`. A integração da App produziu `4e2ab16` com a mesma árvore. Nas consultas do commit integrado, os checks disponíveis eram `reconcile` da [publicação da App](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/runs/46923553619). A API e a página do workflow CI ainda não listavam um run `push` para esse SHA. O workflow oficial está ativo e possui o gatilho `push` para a main, sem `workflow_dispatch`. A falta de uma execução impede reexecutar a regressão oficial para esse commit pelo procedimento atual.

A regressão local aprovou lint, análise de tipos, build, 5 unitários, 84 testes de integração e 63 E2E com dois workers e `PHANDELVER_REFERENCE` ativo. A cobertura inclui as fixtures `complete` e `load`, recuos e exclusão reversível, cancelamento da navegação, recuperação de rascunhos, falhas, conflitos e reenvios.

### Sincronização do ensaio após o PR #91

O CI pós-merge de `4a6d416` registrou 62 E2E aprovados e timeout no clique de Pendências em FV-R01–05. O teste consultava a visibilidade uma única vez antes de decidir se abriria o menu. Na reprodução controlada, ao cruzar de 1280 para 320 px, a Visão geral continuou ativa e Pendências ainda estava visível com `aria-expanded=true`. A entrega do evento de mídia recolheu o menu antes do clique e reproduziu a espera pelo botão. Depois de aguardar o estado recolhido, abrir o menu e clicar, Pendências foi exibida e o menu recolheu novamente.

O ensaio aguarda o estado do menu após o redimensionamento e a navegação confirmada. A correção se restringe ao teste e mantém as verificações de FV-R01–05. As anotações públicas preservam a falha remota. A rede do ambiente retornou HTTP 403 no download do log completo e do artefato, então o viewport e o estado exatos da falha remota ficaram indisponíveis. [CI pós-merge do PR #91](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/runs/46957189964/job/143734703106)

As 20 rodadas antes da correção passaram sem a intervenção controlada. A falha foi reproduzida ao entregar explicitamente o evento entre a consulta de visibilidade e o clique. A navegação funcionou na mesma transição ao aguardar `aria-expanded`. A versão final passou em 20 repetições com dois workers e na regressão de 63 E2E no Linux, com as fixtures `complete` e `load` e a comparação direta com o HTML original. Lint, análise de tipos, build, 5 testes unitários e 84 de integração passaram. A ausência histórica de CI pós-merge no commit `4e2ab16` do PR #90 segue registrada separadamente.

## Divergências remanescentes após o PR #92

A auditoria sobre `ab53a23` apresentou parecer B. Campanhas e Favoritos começavam diretamente no título. Controles regulares usavam `.5rem`, que equivale a 7 CSS px com raiz de 14 px.

| Critério | Aceitação |
| --- | --- |
| FV-F01 | Campanhas e Favoritos usam contexto do acervo, com a mesma distância entre contexto e título que o HTML de referência. |
| FV-F02 | Nova sessão e controles regulares têm raio computado de 8 CSS px. Variantes de painel, abas e navegação mantêm seus papéis. |
| FV-F03 | Estados isolados incluem campanha única, múltiplas campanhas, favorito criado pelo contrato real, vazio e título extenso. |
| FV-F04 | Preservar PHV2, FV, FV-R e FV-M, inclusive a sincronização do PR #92. |
| FV-F05 | Investigar UX64-01/02 e restringir qualquer alteração a uma causa demonstrada. |

### Composição e medidas

Campanhas e Favoritos reutilizam `.workspace-context` com o nome do acervo e do destino. O título começa no topo do cabeçalho mesmo quando as ações operacionais de Campanhas ocupam mais altura. O rótulo do protótipo e os subtítulos exclusivos da maquete não foram transpostos. Busca, Anotações rápidas e Importação têm retorno operacional próprio acima de seus cabeçalhos. Sobre usa a identificação do aplicativo. Essas áreas ficaram fora do ajuste.

O token de controle passou de `.5rem` para `8px`. Nova sessão, Nova campanha, Exportar acervo e o campo de Favoritos foram verificados no CSS computado. As abas mantêm 0 px e os painéis de referência mantêm 12 px. A alteração não uniformiza as variantes de geometria.

A comparação usa uma instância isolada criada pela API, com uma campanha e uma página explicitamente marcada como favorita, além dos estados vazios e de múltiplas campanhas com título extenso. O protótipo usa personagens em destaque para simular Favoritos. A aplicação usa marcações persistidas no contrato de favoritos. Filtros, nomes de campanha, metadados, contagens e ações operacionais explicam diferenças fora do recorte equivalente. As fixtures de referência e carga mantêm as campanhas de controle.

UX64-01/02 reproduziu o timeout ao reter a resposta de abertura da campanha. Pressionar Enter abriu o menu enquanto a tela anterior ainda estava ativa. Liberar a resposta confirmou a navegação e recolheu o menu antes do clique de Pendências. O teste passou a esperar o foco no título da campanha, o estado recolhido e a confirmação de abertura antes do clique. A resposta controlada de Pendências e a asserção do estado de carregamento permanecem. O ZIP `evidencias-ab53a23.zip`, seu log e o trace da auditoria local não estavam disponíveis. A reprodução controlada identifica um mecanismo suficiente para a falha, sem confirmar a ordem exata de eventos no ensaio original.

Nas 12 larguras, o intervalo contexto → título coincidiu nas duas telas. Foram 12 CSS px até 700 px e 18 CSS px nas demais larguras. Em 320 e 390 px, o título passou de y=76 para y=106, frente a y=132 no HTML. Em 701 px, passou de y=24 para y=60, frente a y=86 no HTML. Os 26 px restantes correspondem à segunda linha do rótulo exclusivo da referência. Em 1280, 1920 e 2560 px, passou de y=24 para y=60, coincidindo com o HTML. O pacote registra todas as coordenadas antes e depois, as capturas completas e a comparação de pixels na região do título.

Red mediu raio computado de 7 px e reproduziu o timeout de UX64-01/02 em condição controlada. Green verificou 8 px e sincronizou a abertura com o destino confirmado. Refactor reutilizou o estilo contextual já existente e restringiu o alinhamento aos títulos simples com esse contexto. UX64-01/02 e o ensaio de recuos passaram em 20 repetições cada com dois workers.

A regressão local aprovou lint, análise de tipos, build, 5 testes unitários, 84 de integração e 64 E2E com dois workers e `PHANDELVER_REFERENCE` ativado. O HTML mantém o hash original. A ausência histórica do CI pós-merge em `4e2ab16` (PR #90) continua registrada separadamente. A avaliação visual definitiva permanece com o mantenedor.

## Refinamento residual de estilo

A auditoria local de `c3505b1` aprovou FV-F01 a FV-F05 e manteve parecer B. Os três critérios abaixo delimitam as divergências de estilo que restaram.

| ID | Aceitação |
| --- | --- |
| FV-T01 | Títulos de registros equivalentes usam 17/22,1 CSS px até 700 px e 18/23,4 acima. |
| FV-T02 | Metadados de Favoritos usam a cor semântica secundária do Codex. |
| FV-T03 | Metadados de Campanhas usam o tamanho e a altura de linha computados no HTML original. |

A verificação compara estilos computados nas 12 larguras da matriz. A tolerância geométrica continua reservada a posições e dimensões equivalentes.

A regra de 17 px no mobile estava restrita às Sessões. Ela passou a valer para a classe compartilhada por Campanhas, Favoritos, Busca, Wiki, Personagens, Missões, Pendências e Lixeira, além dos registros de sessão. O papel tipográfico de Pessoas em destaque continua distinto, assim como os títulos de página e seção. Os metadados secundários em `small` dos registros passaram a usar `--muted`. Os estados semânticos mantêm suas cores próprias.

Campanhas separou os metadados do rótulo de estado. A escala dos metadados parte da raiz de 14 px e segue a proporção de `small` da referência. A base explícita é necessária porque o cartão fica dentro de um `h2`, que ampliaria o tamanho herdado. As diferenças de distribuição por controles, conteúdo, quebras de linha e rótulos da maquete continuam fora da equivalência de estilo deste recorte.

Red reproduziu 18 px no título móvel. As medições de base também registraram 12,25/18,375 px nos metadados de Campanhas e a cor principal em Favoritos. Green conferiu os estilos normativos e comparou diretamente seus valores com o HTML original. Refactor centralizou a regra móvel e a cor no papel compartilhado, preservando a sincronização, os recuos e as ações. Lint, análise de tipos, build, 5 unitários, 84 testes de integração e 64 E2E passaram com as variantes `complete` e `load`. A comparação direta local usou `PHANDELVER_REFERENCE` e o hash original.

FV-T01 a FV-T03 encerram as três divergências técnicas de estilo no recorte medido. O pacote da rodada conserva medidas brutas e capturas comparáveis. O aceite visual integral e os snapshots definitivos permanecem pendentes.

A revisão das capturas revelou uma segunda herança no cartão de Campanhas. A medição registrou peso 700, enquanto a referência usa 400. A regra final aplica a família de interface do Codex e peso 400 aos metadados, mantendo 11,6667/17,5 px. A comparação direta passou a exigir família e peso nas 12 larguras. A regressão completa foi repetida após esse ajuste.

A [linha de base raster](42-snapshots-visuais.md) registra a aplicação aceita no PR #94. Ela complementa as verificações geométricas, de CSS e a comparação direta com o HTML original.
