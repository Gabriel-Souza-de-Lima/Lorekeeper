# C1-03 — Snapshots de regressão visual

O padrão raster registra a aplicação aceita no PR #94, commit `473fe2c`. A geração partiu de `73e832d`, cuja árvore de código e dependências coincide com a versão aceita. O Phandelver V2 é a referência normativa imutável das regiões equivalentes. [Aceite do mantenedor](../ux-ui/auditoria/uxr-07.md#aceite-visual-do-mantenedor) · [Fidelidade visual e SHA-256 do HTML](41-fidelidade-phandelver-v2.md)

| Verificação | Evidência |
| --- | --- |
| Funcional | Estado e comportamento observáveis nos testes unitários, integração SQLite e E2E. |
| Geometria e CSS | Dimensões, estilos computados e regiões equivalentes com as tolerâncias FV existentes. A matriz original de 12 larguras continua aplicável. |
| Snapshot raster | Compara a captura da aplicação real via `toHaveScreenshot` no ambiente canônico. |
| Comparação direta | `PHANDELVER_REFERENCE` aponta para o HTML original, verificado pelo hash. Sem a variável, a suíte informa que essa comparação direta ficou sem execução. |

## Matriz de cobertura

| Fixture | Largura CSS px | Estados |
| --- | --- | --- |
| complete | 1280 | Acervo, visão geral expandida e recolhida, sessões, editor, lixeira preenchida, campanha vazia, busca preenchida, favoritos, anotações rápidas vazias e encaminhadas, personagens, página da wiki, evidências, perspectivas e anexos expandidos. |
| complete | 390 | Visão geral com menu recolhido e expandido. |
| complete | 700, 701 e 768 | Visão geral nas duas bordas da transição móvel e no tablet com lateral expandida. |
| load | 1280 | Missões ativas e encerradas, pendências abertas nas páginas 1 e 2, fechadas e formulário de criação. |

Os 27 estados priorizam percursos e regiões sujeitos a mudanças nas próximas entregas. 390, 768 e 1280 representam mobile, tablet e desktop. O par 700/701 captura a mudança de navegação e composição. As demais larguras da auditoria ficam nas verificações geométricas e de CSS.

## Ambiente e execução

Linux Debian 13.7 x86-64, Chromium Debian 156.0.8078.79 (pacote `156.0.8078.79-1~deb13u1`), Fontconfig `2.15.0-2.3`, fontes Liberation `1:2.1.5-3`, Node e Playwright fixados pelo repositório. O arquivo Fontconfig do teste limita as fontes a Liberation Sans, Serif e Mono, incluindo a substituição de Georgia no Linux. A aplicação mantém suas famílias originais. O teste confere plataforma, versão do navegador e pacotes de fontes. Capturas de Windows, outras distribuições ou versões de Chromium exigem o ambiente canônico antes de determinar uma regressão.

Cada fluxo inicializa Fastify com SQLite em memória e a fixture existente. O tempo da população e o relógio do navegador ficam fixos. A sessão do navegador usa locale pt-BR, UTC, altura de 900 CSS px, escala 1, sRGB, modo escuro e movimento reduzido. Ações são sincronizadas por estados observáveis. A captura aguarda as fontes, desativa animações, oculta o cursor de edição e retorna ao topo, com foco neutro. Para evidências e anexos, rola para a região após confirmar sua presença. O navegador abre o build servido pelo Fastify. O teste não usa máscaras.

O teste admite zero pixels divergentes acima de um limiar de cor de 0,005. O limiar acomoda oscilações de até uma unidade em cada canal RGB de oito bits, observadas somente nos cantos antialias do contorno do item ativo da lateral. A inspeção bruta encontrou 14 e 22 pixels nessa condição em duas regiões. O viewport inteiro participa da comparação. Os testes geométricos e funcionais continuam protegendo foco e acessibilidade, incluindo estados que as capturas com foco neutro não exercitam.

```sh
npm ci --include=dev
npm run build
CI=true LOREKEEPER_VISUAL=1 XDG_CACHE_HOME=/tmp/lorekeeper-visual-cache \
  npx playwright test tests/e2e/phandelver-snapshots.spec.ts --workers=2 --update-snapshots=none
```

Para incluir a regressão completa no mesmo ambiente, use `LOREKEEPER_VISUAL=1 LOREKEEPER_CHROMIUM_PATH=/usr/bin/chromium npm test`. Forneça o HTML original em `PHANDELVER_REFERENCE` para somar a comparação direta. O workflow vigente roda a suíte funcional, geométrica e de CSS como antes. Os testes raster aparecem como ignorados sem a opção explícita, pois o runner Ubuntu instala um Chromium Playwright diferente. Tornar o raster obrigatório no CI depende de aprovação específica de um runner reproduzível ou de provisionamento equivalente.

## Revisar e atualizar referências

Em falha, compare as imagens esperada, obtida e de diferença em `test-results/` e confira estado da fixture, build, fontes e navegador. Uma divergência inesperada deve ser corrigida na origem e retestada contra a referência versionada. Para mudança visual intencional e aprovada, documente o motivo, execute o teste afetado no ambiente canônico e gere as imagens com `--update-snapshots=all`, limitando com `-g` ao fluxo pertinente. Confira a diferença, repita com `--update-snapshots=none` e encaminhe o diff de imagens à revisão específica. O CI não atualiza referências automaticamente.

O conjunto versionado contém apenas as imagens selecionadas. O protocolo do bot exige revisão específica de arquivos sem diff textual. Android físico, teclado virtual, TalkBack, leitores de tela, conformidade integral WCAG, referência HTML no CI e implantação operacional Linux continuam no [roadmap](../ROADMAP.md#validações-complementares).

## Evidências de aceitação

Red alterou temporariamente o recuo dos cartões do acervo de 16 para 28 px no CSS compilado. A captura detectou 35.627 pixels divergentes. Green restaurou o arquivo compilado e obteve aprovação sem regravar a referência. Refactor restringiu as fontes do navegador e ajustou a comparação ao ruído medido nos cantos antialias. Nenhuma alteração do experimento entrou no código de produção.

As três repetições dos cinco fluxos passaram com dois workers em 29,9 s no total, aproximadamente 10 s por rodada isolada. A suíte conjunta levou cerca de 1,7 min para 69 E2E, incluindo os cinco fluxos raster e a comparação direta com o HTML original. Lint, análise de tipos, build, 5 unitários e 84 testes de integração passaram. A execução focal sem a opção raster contabilizou cinco testes ignorados. O conjunto contém 27 PNGs, com 1.830.881 bytes.
