# Roadmap do Lorekeeper

Este documento reúne o planejamento vigente e o histórico das entregas. As propostas futuras dependem de aprovação específica. Consulte a [arquitetura](ARCHITECTURE.md), o [MVP](MVP.md) e o [protocolo de continuidade](DEVELOPMENT.md#protocolo-de-continuidade).

## Incrementos do MVP

| Ordem | Entrega | Verificação para avançar |
| --- | --- | --- |
| 1 — implementado e validado | Campanhas e editor de sessões. Estrutura web, banco com migrações, dashboard, criação e arquivamento, sessões e Markdown com a política inicial de gravação automática, substituída pela confirmação explícita nas sessões existentes. | Criar uma campanha, escrever duas sessões, reiniciar o processo com o mesmo volume e reabrir os textos. Testar migração, isolamento entre campanhas e gravação condicionada à versão. Usar dados de teste nesta etapa. |
| 2 — concluído | Integridade do editor e acesso em dois dispositivos. Rascunhos locais, reenvio idempotente, histórico, resolução de conflitos e implantação privada. | Usar dois contextos de navegador e os computadores de jogo. Testar perda de conexão, perda da resposta após a gravação, fechamento com rascunho confirmado e duas abas com edições concorrentes. Verificar bloqueio do acesso externo. |
| 3 — implementado e validado | Caixa de entrada, wiki e busca. Notas rápidas, cadastro básico das entidades, tags, vínculos, backlinks e busca global. | Anotar uma descoberta, vincular um NPC, recuperar a sessão pela busca e confirmar o isolamento de campanhas homônimas. Verificar o estado do índice após edição, arquivamento e restauração de texto. |
| 4 — implementado com validação complementar | Portabilidade e piloto pessoal. Exportação, rotina de backup com cópia externa, ensaio de restauração e revisão da interface responsiva. | Restaurar em instância separada e completar o fluxo de criação de campanha, registro de sessões, troca de computador e busca. Medir tempo de restauração e só então iniciar o uso com o acervo real. |

## Aceite do Incremento 2

- **I2-01 a I2-06 aprovados.** A suíte cobre migração e persistência de revisões, reenvio idempotente, recuperação de rascunhos, edições concorrentes e restauração. Os testes antecederam a implementação e foram executados no CI das entregas integradas. [Especificação e evidências](specs/04-integridade-do-editor.md)
- **I2-07 aprovado.** O mantenedor relatou 4/4 verificações em host Windows com SQLite de teste e HTTPS privado via Tailscale. Passaram acesso e gravação, sincronização entre dois dispositivos autorizados, bloqueio a acesso externo e isolamento da porta 3000. [Registro do ensaio](specs/06-ensaio-de-acesso-privado.md#resultado-do-ensaio-manual)
- **Validação operacional em Linux pendente de uma implantação Linux.** A comprovação funcional do acesso privado em Windows encerra o Incremento 2. Gerenciamento de serviço, permissões locais, configuração de rede e recuperação após reinício em Linux ficam para a validação de um futuro host Linux.

## Entregas do Incremento 3

- A caixa de entrada recebe anotações rápidas e permite encaminhá-las para campanhas. [Especificação](specs/07-captura-de-anotacoes-rapidas.md)
- Os vínculos entre notas e sessões estão disponíveis no editor, com leitura de campanhas arquivadas e recuperação após perda de resposta. [Especificação](specs/09-vinculos-entre-anotacoes-e-sessoes.md)

- O cadastro básico da wiki organiza personagens, NPCs, localidades e missões por campanha. [Especificação](specs/10-cadastro-da-wiki.md)

- A visão geral oferece acesso às missões abertas e ao personagem em destaque. [Especificação](specs/11-visao-geral-da-wiki.md)

- Sessões e páginas da wiki permitem navegar por vínculos manuais nos dois sentidos. [Especificação](specs/12-vinculos-da-wiki.md)

- Menções em Markdown de sessões atualizam os backlinks na gravação e ficam navegáveis na prévia. [Especificação](specs/13-mencoes-markdown.md)

- Tags podem ser adicionadas e removidas em sessões, páginas da wiki e notas encaminhadas. [Especificação](specs/14-tags.md)

- A busca global indexa títulos e textos e combina filtros de campanha, categoria e tag. [Especificação](specs/15-busca-global.md)

- O título das páginas da wiki pode ser corrigido sem alterar o destino das menções. Os testes percorrem pesquisa, navegação, backlinks e o isolamento entre campanhas. [Especificação](specs/16-renomeia-pagina.md)

## Entregas do Incremento 4

- O painel exporta o acervo salvo em ZIP com Markdown e JSON versionado. [Especificação](specs/17-exportacao-portavel.md)

- O comando de cópia verifica a integridade do SQLite e permite ensaiar a restauração em outra instância. [Especificação](specs/18-backup-sqlite.md)

- A CLI gera e recupera cópias externas criptografadas. A especificação define frequência diária e retenção. A implementação foi verificada com restauração isolada. O relato do uso operacional está registrado no piloto. [Especificação](specs/19-backup-externo.md)

- O ensaio automatizado registra em tela estreita, restaura uma cópia criptografada e recupera a sessão pela busca em outro contexto. O encerramento documental do piloto depende de confirmar a cobertura restante de I4-04c. [Roteiro do piloto](specs/20-piloto-responsivo.md)

## Controle de sessões

- SC-01 separa revisão textual da versão de concorrência. SC-02 adiciona confirmação explícita no editor de sessões existentes. SC-03 cria a sessão no primeiro Salvar. SC-04 disponibiliza a lixeira reversível e filtra sessões excluídas das consultas e exportações normais. [Critérios](specs/22-salvamento-manual.md)

## Pós-MVP — Organização e experiência de campanha

P1 a P10-B foram implementadas e validadas nos recortes abaixo. P9 conserva Favoritos, com a localização rápida substituída no Phandelver V2.

| Ordem | Entrega | Validação |
| --- | --- | --- |
| P1 | Retomar campanha com sessões e vínculos já registrados. O Phandelver V2 atualizou a apresentação. | Navegação, vazio, lixeira, isolamento e rascunhos. [Especificação](specs/24-retomar-campanha.md) |
| P2 | Pendências, pistas e perguntas com histórico de estado. | Cadastro, vínculos, consulta contextual e complemento do painel P1. [Especificação](specs/25-pendencias.md) |
| P3 | Selecionar e criar entidades no editor com `[[Nome]]`. | Cancelamento preserva texto e confirmação usa IDs estáveis. [Especificação](specs/26-referencias-durante-a-escrita.md) |
| P4 | Templates opcionais de sessão. | Aplicação local e confirmação para substituir texto. [Especificação](specs/27-modelos-de-sessao.md) |
| P5 | Anexos de imagens e PDFs. | Validar armazenamento local, exportação e restauração isolada. [Especificação](specs/28-anexos.md) |
| P6 | Edição de pendências. | Confirmar, cancelar e resolver conflitos sem perder histórico. [Especificação](specs/29-edicao-de-pendencias.md) |
| P7 | Resumo de sessão e destaques escritos pelo usuário. | Preservar salvamento manual, retomada e portabilidade. [Especificação](specs/30-resumo-de-sessao.md) |
| P8 | Importação de TXT e Markdown. | Prévia, confirmação, idempotência e busca. [Especificação](specs/31-importacao-de-texto.md) |
| P9 | Favoritos, Busca e histórico da navegação rápida. | Teclado, foco, rascunhos e persistência. [Especificação](specs/32-navegacao-rapida.md) |
| P10-A | Fatos, rumores e evidências. | [Especificação e evidências](specs/33-fatos-rumores-e-teorias.md). |
| P10-B | Perspectivas e conhecimento dos personagens. | [Especificação e evidências](specs/34-perspectivas-e-conhecimento.md). |

### Encerramento do ciclo funcional

P6–P9 foram integrados com validação pós-merge. O acervo existente foi verificado com migrações aditivas V12–V15 em bancos temporários, usando testes de preservação, integridade e rollback. A importação inicial tem sessão como destino editável e limite de 512 KiB em UTF-8. O resumo e os destaques são escritos pelo usuário, e os favoritos incluem sessões e páginas da wiki.

A P10 encerrou o ciclo técnico com os 16 critérios aprovados na validação automatizada local do Windows, incluindo as regressões de foco de P10-14 e P10-03. A avaliação automatizada da P10 e o aceite visual posterior são evidências distintas. [P10-A](specs/33-fatos-rumores-e-teorias.md#aceite-local-no-windows) · [P10-B](specs/34-perspectivas-e-conhecimento.md#aceite-local-no-windows)

## Ciclo de UX/UI

A [documentação de UX/UI](ux-ui/README.md) reúne a proposta revisada e o histórico. O mantenedor aprovou os 45 requisitos revisados como base da auditoria da interface existente.

| Etapa | Objetivo | Estado |
| --- | --- | --- |
| UXR-01 | Levantamento de requisitos | Concluído |
| UXR-02 | Auditoria independente | Concluído |
| Revisão do mantenedor | Aprovação dos requisitos para a UXR-03 | Concluído |
| UXR-03 | [Auditoria da interface existente](ux-ui/auditoria/uxr-03.md) | Concluída com pendências de validação humana e em dispositivos reais |
| UXR-04 | [Arquitetura de informação e prototipação](ux-ui/prototipos/README.md) | Propostas entregues. Os padrões selecionados orientaram a UXR-05 e a UXR-06 |
| UXR-05 | [Consolidação da experiência e refinamento visual](ux-ui/prototipos/uxr-05.md) | Concluída. [Codex e decisões de experiência aprovados](ux-ui/design-system-codex.md) |
| UXR-06 | [Implementação incremental com SDD/TDD](ux-ui/design-system-codex.md#divisão-proposta-da-uxr-06) | [UXR-06.1](specs/35-uxr-06-1-fundamentos-codex.md) implementada e refinada com auditoria no Windows. Refinamento aprovado pelo mantenedor. [UXR-06.2](specs/36-uxr-06-2-escrita-e-recuperacao.md) e [UXR-06.3](specs/37-uxr-06-3-busca-wiki-perspectivas.md) aprovadas pelo mantenedor. [UXR-06.4](specs/38-uxr-06-4-superficies-e-regressao.md) aprovada tecnicamente pelo mantenedor |
| UXR-07 | [Validação e aceite final](ux-ui/auditoria/uxr-07.md) | [Refinamento após avaliação humana](specs/39-uxr-07-refinamento.md). Concluída como etapa de produto. [Aceite visual do mantenedor](ux-ui/auditoria/uxr-07.md#aceite-visual-do-mantenedor) |
| Phandelver V2 | [A–D](specs/40-phandelver-v2.md) | Implementado e aceito visualmente, com validações complementares registradas abaixo |
| Fidelidade visual V2 | [FV-01 a FV-06](specs/41-fidelidade-phandelver-v2.md) | Comparações geométricas e de estilo registradas até FV-T03. Snapshots definitivos aguardam estabelecimento |

## Ciclo 1 — Consolidação do produto

| ID | Entrega e estado | Origem e condição para avançar |
| --- | --- | --- |
| C1-01 | Reconciliação histórica e documental registrada nesta revisão. README oficial implementado e validado. | O [PR #96](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/pull/96) integrou o README em `98aec01`. O [CI pós-merge](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/runs/47993090856) passou. A consolidação segue o fluxo protegido. |
| C1-02 | UXR-07 concluída como etapa de produto. | O mantenedor aceitou a interface de `473fe2c` após o PR #94. [Aceite e limites](ux-ui/auditoria/uxr-07.md#aceite-visual-do-mantenedor). |
| C1-03 | Concluída. Linha de base raster com 27 snapshots integrada em `03510ad` após revisão e aceite do mantenedor. | [PR #98](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/pull/98) · [Matriz, execução canônica e evidências](specs/42-snapshots-visuais.md). |
| P11 | Especificação documental autorizada. Implementação aguardando aprovação própria. | Arquivar e restaurar anotações rápidas, inclusive encaminhadas, com a mesma identidade e relações. A `main` auditada e os PRs abertos ainda carecem da nova especificação e da implementação. O [contrato atual](specs/07-captura-de-anotacoes-rapidas.md) cobre captura e encaminhamento. O SDD deve detalhar disponibilidade por superfície, concorrência, migração, busca, exportação e backup. |
| C1-04 | Auditoria de desempenho adiada dentro da consolidação. | Medir bundles, carregamento inicial, navegação em campanhas extensas, FTS, memória, mobile e rede privada. Usar as [fixtures Phandelver V2](specs/40-phandelver-v2.md) e acordar ambiente, cenários e critérios antes de executar. O aviso de bundle é um dado da compilação. Diagnóstico de defeito depende de medições. |
| C1-05 | Consolidação de manuais parcialmente atendida por README e guias existentes. | Organizar utilização, instalação e atualização, operação, backup e recuperação. Usar [README](../README.md), [desenvolvimento](DEVELOPMENT.md) e [restauração](specs/19-backup-externo.md). Aprovar o recorte antes de editar. |
| C1-06 | Versionamento beta e fluxo do GitHub Releases estabelecidos. Política estável pendente. | Aproveitar SemVer, sequência de atualização e o fluxo da C1-08C ao definir a política da linha estável. |
| C1-07 | Preparação da primeira release estável aguardando decisão. A beta inicial usa SemVer `v0.1.0-beta.1` e sequência 1; a política estável permanece em C1-06. | Após a política, decidir quais validações e manuais serão exigidos para o lançamento. Versão e data permanecem em aberto. |
| C1-08 | Distribuição local Windows x64. C1-08A concluída quanto à implementação e integração. C1-08B concluída quanto à implementação e integração em `a3180ee`, com [CI pós-merge aprovado](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/runs/50274832857) e ensaios nativos pendentes. C1-08C concluída quanto à implementação e publicação. A [beta experimental `v0.1.0-beta.1`](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/releases/tag/v0.1.0-beta.1) usa a sequência 1 e o commit `3d396aa`. | [Escopo, critérios e riscos](specs/43-distribuicao-windows.md). O PR #101 integrou a C1-08A em `7dd4158` com [CI pós-merge aprovado](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/runs/50270911983). O acesso privado com a nova política ainda requer ensaio real. O mantenedor transferiu os ensaios nativos complementares para a C1-08C, com validação progressiva em computadores reais, sem exigir VM. O [build Windows e a preparação do Draft](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/runs/50282145806) passaram. Os [ensaios complementares](specs/43-ensaio-windows.md#pendências-e-risco-na-beta-privada) avançam em computadores reais conforme o uso e os relatos. Manter campanhas fictícias até comprovar a recuperação em outra conta ou computador com o instalador publicado. [Evidências da publicação](specs/45-release-windows.md#primeira-beta-publicada). |

Após a publicação da beta, a próxima entrega autorizada é a elaboração documental da nova P11. A aprovação da especificação precede a implementação. A auditoria de desempenho, a consolidação de manuais e as decisões da linha estável dependem de recorte e autorização próprios.

## Ciclo 2 — Expansão funcional

As propostas abaixo recuperam o planejamento pós-MVP. A ordem será decidida segundo necessidades de uso e autorização do mantenedor.

| ID | Proposta e estado | Base entregue e escopo restante |
| --- | --- | --- |
| C2-01 | Offline e PWA adiados. | [IndexedDB, rascunhos e reenvio](specs/04-integridade-do-editor.md) protegem fluxos específicos. Restam abertura a frio offline, instalação, campanhas selecionadas no dispositivo, fila ampliada, busca local, cache e atualização de service worker. Exigir estratégia para conflitos, migrações e alterações pendentes. [Arquitetura](ARCHITECTURE.md#salvamento-e-sincronização). |
| C2-02 | Organização avançada parcialmente atendida. | A [wiki](specs/10-cadastro-da-wiki.md), o catálogo de sessões, as [pendências](specs/25-pendencias.md), [informações](specs/33-fatos-rumores-e-teorias.md) e [perspectivas](specs/34-perspectivas-e-conhecimento.md) já organizam entidades, preparação e histórico. Facções e itens estruturados, linhas do tempo real e ficcional, preparação dedicada e evolução do histórico dependem de necessidades demonstradas. [Produto](PRODUCT.md). |
| C2-03 | Grafo adiado. | [Vínculos, menções e backlinks](specs/13-mencoes-markdown.md) já sustentam navegação textual. A proposta é visualizar e percorrer relações narrativas sobre os dados existentes. A adequação da persistência será avaliada quando houver escopo aprovado. |
| C2-04 | Arquivos e importações avançadas parcialmente atendidos. | [Anexos de imagem e PDF](specs/28-anexos.md) e [importação TXT/Markdown](specs/31-importacao-de-texto.md) com prévia e origem estão disponíveis. Extração de PDF, importadores para outras ferramentas, capas e outras evoluções de arquivos aguardam escopo. Preservar fonte e revisão prévia. |
| C2-05 | Biblioteca de regras adiada. | Metadados de sistema e versão identificam campanhas. A biblioteca prevê regras da casa, organização e consulta, distinção entre D&D 5e 2014 e 2024 e registro de origem e licença. [Proposta de produto](PRODUCT.md#55-biblioteca-pessoal-de-regras). |

## Ciclo 3 — Integrações e inteligência

| ID | Proposta opcional sujeita à aprovação | Condição para avançar |
| --- | --- | --- |
| C3-01 | Google Drive e Discord. | Avaliar benefício depois dos fluxos de importação, com revisão de privacidade, custo, manutenção e dependência externa. [Produto](PRODUCT.md). |
| C3-02 | Consultas em linguagem natural, resumos, descoberta de relações e auxílio à organização. | Avaliar sobre o acervo existente. O uso pleno do Lorekeeper continua independente de IA e serviços externos. Assistência indica as fontes, distingue fatos, relatos e hipóteses, preserva originais e exige confirmação explícita para alterações. [Produto](PRODUCT.md#51-assistente-de-ia-contextual). |

## Validações complementares

| ID | Estado e evidência | Condição e relação com o ciclo |
| --- | --- | --- |
| V-01 | Android físico com Chrome, retrato, paisagem, teclado virtual e toque ainda sem evidências específicas. Há verificações em Chromium emulado. | Complementar ao aceite visual. Ensaiar em dispositivo real quando disponível. [Auditoria UXR-07](ux-ui/auditoria/uxr-07.md). |
| V-02 | TalkBack, leitores de tela no Windows, conformidade integral WCAG 2.2 AA e usabilidade por tarefas seguem com cobertura parcial ou sem evidência específica. | Complementares. O mantenedor ainda precisa decidir quais tarefas e evidências serão condições da primeira release. [Matriz](ux-ui/auditoria/rastreabilidade-uxr-06.md). |
| V-03 | Desempenho em acervos extensos aguardando auditoria. Fixtures de carga exercitam fluxos e paginação. | Vinculado a C1-04, com cenários e métricas a aprovar. |
| V-04 | Snapshots definitivos estabelecidos com execução raster sob demanda no ambiente canônico. A comparação direta já roda localmente com o HTML original via `PHANDELVER_REFERENCE`. CI executa as asserções locais, com comparação direta pendente de fornecimento autorizado do HTML. | Snapshots integram C1-03. Incluir a referência no CI é uma decisão separada sobre disponibilidade e direitos de distribuição. Preservar o hash original. [Fidelidade](specs/41-fidelidade-phandelver-v2.md). |
| V-05 | Implantação operacional em Linux adiada. CI Linux comprova execução automatizada. O ensaio de host I2-07 foi relatado em Windows. | Depende de necessidade real de implantação Linux, incluindo serviço, permissões, rede e recuperação após reinício. [I2-07](specs/06-ensaio-de-acesso-privado.md). |
| V-06 | Piloto I4 com evidência automatizada e uso operacional relatado. I4-04c carece de encerramento documental para a cobertura em dispositivos e tarefas. | Confirmar quais partes do roteiro foram exercitadas e quais são necessárias para fechar o ensaio. [Piloto I4](specs/20-piloto-responsivo.md). |
| V-07 | Ausência histórica do CI pós-merge do PR #90 para `4e2ab16`. | Registrar como lacuna daquele commit. O CI do candidato passou e os checks de reconciliação são de outro workflow. [Registro histórico](specs/41-fidelidade-phandelver-v2.md#verificação-do-ci-do-pr-90). |
| V-08 | Execução automatizada dos snapshots raster no CI, atividade complementar a avaliar. | A linha de base de C1-03 roda sob demanda no ambiente canônico. A automação depende de avaliação da reprodução desse ambiente no CI e de autorização específica do mantenedor. [Estratégia raster](specs/42-snapshots-visuais.md#ambiente-e-execução). |

O aceite visual encerra a etapa de produto. As evidências complementares continuam rastreáveis por critério. O estabelecimento da linha de base fecha o recorte técnico de regressão visual, e os requisitos da primeira release estável serão decididos em C1-06 e C1-07.

## Uso e manutenção operacional

O mantenedor relatou que o cadastramento de uma campanha de uso real foi concluído e validado com apoio local. A rotina de backup agendado foi corrigida e executada com sucesso antes e depois do cadastramento. As cópias externas criptografadas passaram por restauração isolada e verificação de integridade. O repositório oferece evidência direta da implementação e dos ensaios com fixtures. Os resultados no ambiente operacional vêm do relato do mantenedor. [Piloto](specs/20-piloto-responsivo.md) · [Backup](specs/19-backup-externo.md).

A manutenção recorrente cobre disponibilidade do servidor, execução de backups, verificação de cópias externas, ensaios de restauração, atualização segura, preservação em migrações e investigação de falhas. A periodicidade dessas atividades é independente do estado de conclusão das funcionalidades.

## Decisões substituídas, suspensas e fora do escopo

| Decisão | Estado e origem |
| --- | --- |
| Exclusão de notas rápidas | Substituída por arquivamento reversível na nova P11, conforme decisão do mantenedor. |
| Exclusão definitiva de sessões | Suspensa sem previsão. A proposta anterior da P11 fica registrada no histórico. [Controle de sessões](specs/21-controle-de-sessoes.md). |
| Exclusão definitiva generalizada | Fora do escopo atual. Necessidades de privacidade ou armazenamento exigem nova especificação e aprovação. |
| Navegação rápida por Ctrl+K | Substituída por Busca e Favoritos independentes no Phandelver V2. [Histórico P9](specs/32-navegacao-rapida.md) · [PHV2-07](specs/40-phandelver-v2.md). |
| Filtros temporais na visão geral e Momento da campanha | Fora da composição vigente da visão geral definida pelo Phandelver V2. A recuperação por Busca e a consulta ao catálogo de sessões continuam disponíveis. O mantenedor excluiu expressamente o seletor, os filtros temporais globais e o condicionamento das informações a uma sessão selecionada ao aprovar a implementação definitiva do V2. [Composição atual](specs/40-phandelver-v2.md). |
| Colaboração multiusuário, cadastro público, monetização, fichas completas e VTT | Fora do escopo atual do produto pessoal. [Produto](PRODUCT.md#2-escopo-e-restrições). |
| IA obrigatória | Fora do escopo. Assistência opcional permanece no Ciclo 3. [Produto](PRODUCT.md#51-assistente-de-ia-contextual). |
| Integração protegida após CI como nova política | Proposta arquivada pelo mantenedor conforme o PR #70. [Registro histórico](specs/proposta-integracao-apos-ci.md). |
