# Lorekeeper

**Uma memória organizada para suas campanhas de RPG de mesa.**

[![CI da branch main](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/workflows/ci.yml)

O Lorekeeper é uma aplicação web pessoal para registrar o que aconteceu na mesa e encontrar essa informação depois. Surgiu da dificuldade de recuperar acontecimentos, personagens e descobertas espalhados entre documentos, aplicativos e dispositivos. O acervo reúne os registros por campanha, preserva seu histórico e permite conectá-los conforme o jogo avança.

O foco é a escrita livre, com organização progressiva e acesso privado. Combate em VTT, gestão completa de fichas e substituição de ferramentas como Foundry VTT ou D&D Beyond ficam fora do escopo. O Lorekeeper funciona sem serviços de inteligência artificial.

[Funcionalidades](#funcionalidades) · [Galeria](#galeria) · [Arquitetura](#arquitetura) · [Instalação](#instalação-e-execução) · [Privacidade](#privacidade-e-preservação) · [Documentação](#documentação)

![Visão geral com navegação lateral, indicadores da campanha fictícia, sessões recentes e registros em aberto](docs/assets/readme/visao-geral.webp)

*Aplicação real em ambiente isolado, com dados fictícios da fixture Phandelver V2.*

**Windows x64** — [GitHub Releases](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/releases). A [primeira beta experimental está disponível](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/releases/tag/v0.1.0-beta.1). Use campanhas fictícias até a comprovação da recuperação em outra conta ou computador. [Guia de instalação e uso](docs/releases/v0.1.0-beta.1.md)

## Funcionalidades

| Área | O que está disponível |
| --- | --- |
| **Campanhas** | Múltiplas campanhas, arquivamento reversível, visão geral com indicadores, sessões recentes e personagens em destaque. |
| **Sessões** | Editor Markdown com prévia, modelos opcionais, resumos e destaques. Importação de TXT ou Markdown com prévia. Salvamento explícito, proteção de rascunho, histórico de revisões e lixeira com restauração. |
| **Wiki e organização** | Páginas por campanha para personagens jogadores, NPCs, localidades e missões. Pendências para pistas, perguntas e tarefas. Tags, menções e backlinks conectam os registros. |
| **Consulta e captura** | Busca global com filtros, favoritos, anotações rápidas e encaminhamento para campanhas. Imagens e PDFs vinculados, navegação contextual e interface responsiva. |
| **Preservação** | Exportação portátil, backup SQLite consistente, cópia externa criptografada e procedimentos de restauração. Os fluxos aplicáveis usam versões e identificadores para reconciliar concorrência e reenvios. |

### Informações, evidências e perspectivas

Uma informação pode ser registrada como observação, relato de NPC, rumor ou teoria. O registro global preserva a origem e o estado da informação, incluindo confirmação, contestação e refutação. Evidências favoráveis, contrárias e contextuais ajudam a reconstruir por que a avaliação mudou.

Por exemplo, um marinheiro afirma que a ponte do cais caiu. Uma personagem que ouviu a conversa conhece o rumor. Outro personagem descobre na sessão seguinte que a ponte continua de pé. O acervo conserva as duas fontes e permite acompanhar o que cada personagem descobriu. Perspectivas representam conhecimento narrativo. O acesso à aplicação segue o modelo privado de implantação.

## Galeria

<details>
<summary>Acervo e editor de sessões</summary>

![Acervo com campanhas fictícias e ações de criação, importação e exportação](docs/assets/readme/acervo.webp)

![Editor de sessão com anotações Markdown, ações de gravação e metadados expansíveis](docs/assets/readme/editor.webp)

</details>

<details>
<summary>Wiki, informações e perspectivas</summary>

![Página da personagem fictícia Elara na wiki da campanha](docs/assets/readme/wiki.webp)

![Registro de informação narrativa com origem e evidências](docs/assets/readme/informacoes.webp)

![Consulta de conhecimento por personagem na campanha fictícia](docs/assets/readme/perspectivas.webp)

</details>

<details>
<summary>Visão geral no celular</summary>

<img src="docs/assets/readme/mobile.webp" alt="Visão geral a 390 pixels, com menu recolhido e indicadores em duas colunas" width="390">

</details>

## Princípios

- Registrar rapidamente durante a sessão e estruturar o conteúdo quando fizer sentido.
- Manter informações conectadas, navegáveis e com origem consultável.
- Preservar a história das campanhas e privilegiar operações reversíveis.
- Manter os dados sob controle do usuário e reduzir dependências externas.
- Adotar complexidade proporcional ao uso pessoal e ao custo de manutenção.

## Arquitetura

A interface React, escrita em TypeScript, é compilada pelo Vite. Um processo Node.js com Fastify serve a interface e a API. O SQLite armazena o acervo com better-sqlite3, e o FTS5 indexa a busca. O navegador usa IndexedDB para proteger rascunhos e renderiza a prévia Markdown. Os registros confirmados ficam no servidor.

```mermaid
flowchart LR
    subgraph Navegador
        Web["Interface React e prévia Markdown"]
        Draft["Rascunhos locais no IndexedDB"]
        Web <--> Draft
    end
    Web <-->|HTTP| API["Fastify e API"]
    API <--> DB["SQLite e índice FTS5"]
    DB --> Export["Exportação portátil em ZIP"]
    DB --> Backup["Backup integral e cópia criptografada"]
    Backup --> Restore["Restauração verificada"]
```

O código se divide entre `src/web`, `src/server` e os contratos TypeScript em `src/contracts.ts`. Testes e fixtures ficam em `tests/`. [Arquitetura detalhada](docs/ARCHITECTURE.md)

## Instalação e execução

Use Node.js **24.22.3** e npm **11.19.1**, conforme `.nvmrc` e `package.json`. Em Linux, a instalação de better-sqlite3 pode exigir Python 3, make e compilador C++.

```sh
git clone https://github.com/Gabriel-Souza-de-Lima/Lorekeeper.git
cd Lorekeeper
npm ci --include=dev
npm run build
npm start
```

O checkout exige acesso de leitura ao repositório. Com NVM, execute `nvm install` e `nvm use` antes de instalar as dependências. Abra [http://127.0.0.1:3000](http://127.0.0.1:3000). O servidor entrega os arquivos compilados de `dist/`. Rode `npm run build` novamente após editar o frontend.

| Variável | Finalidade |
| --- | --- |
| `PORT` | Porta local do servidor. O padrão é `3000`. |
| `LOREKEEPER_DB_PATH` | Caminho do SQLite. O padrão é `data/lorekeeper.sqlite`. |
| `LOREKEEPER_CHROMIUM_PATH` | Caminho opcional de um Chromium existente para os E2E. |
| `PLAYWRIGHT_BROWSERS_PATH` | Diretório opcional dos navegadores do Playwright. |

### Demonstração isolada

Após compilar, execute o comando abaixo. A fixture cria um banco em diretório temporário, escolhe uma porta livre em loopback e imprime a URL em `origin`. Use `load` no lugar de `complete` para experimentar listas de maior volume.

```sh
node tests/fixtures/phandelver/serve.ts complete
```

### Verificações locais

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Em Linux, use `npx playwright install --with-deps chromium` se precisar instalar as bibliotecas do navegador. [Guia de desenvolvimento](docs/DEVELOPMENT.md)

## Privacidade e preservação

- **Acesso.** O servidor escuta em loopback. Entre dispositivos, a implantação prevista usa HTTPS em rede privada autorizada e mantém o backend restrito à máquina hospedeira. A aplicação foi projetada para uma pessoa, sem contas multiusuário ou controle granular.
- **Dados confirmados.** O servidor grava no SQLite. Dispositivos autorizados acessam a mesma instância, com controle de versão nos fluxos aplicáveis.
- **Rascunhos.** O navegador protege alterações locais e permite recuperá-las nos fluxos cobertos. Rascunhos são específicos do navegador e não representam funcionamento offline integral.
- **Exportação e backup.** O ZIP disponibiliza registros em Markdown e JSON conforme seu contrato. O backup SQLite é a cópia integral para restauração. A cópia externa criptografada protege o backup fora da instância. [Exportação](docs/specs/17-exportacao-portavel.md) · [Backup e restauração](docs/specs/18-backup-sqlite.md) · [Backup criptografado](docs/specs/19-backup-externo.md)

## Qualidade e desenvolvimento

As entregas partem de especificações e critérios de aceitação rastreáveis (**SDD**). O ciclo **TDD** vai de Red, com a falha esperada, a Green, com a implementação mínima, e Refactor. A regressão combina testes unitários, integração em SQLite real, E2E com Playwright e Chromium e comparações visuais. Migrações exercitam integridade, preservação e rollback. O GitHub Actions roda ESLint, análise de tipos, build e testes. O Ruleset da `main` exige o check `validar` para integração de PRs. [Processo de desenvolvimento](docs/DEVELOPMENT.md) · [Execuções de CI](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/workflows/ci.yml)

## Estado do projeto

O MVP e os incrementos de organização e conhecimento narrativo estão entregues. O refinamento visual foi integrado e recebeu aceite do mantenedor. A UXR-07 foi encerrada como etapa de produto. Os snapshots definitivos foram autorizados e aguardam estabelecimento. A direção da P11 é arquivar e restaurar anotações rápidas, inclusive encaminhadas, preservando identidade e relações. A elaboração da especificação foi autorizada. A implementação depende de aprovação específica. A proposta de exclusão definitiva de sessões foi suspensa. [Roadmap](docs/ROADMAP.md) · [Validação UXR-07](docs/ux-ui/auditoria/uxr-07.md)

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [Produto](docs/PRODUCT.md) e [MVP](docs/MVP.md) | Objetivos, restrições e escopo funcional. |
| [Arquitetura](docs/ARCHITECTURE.md) | Implantação privada, persistência, busca e recuperação. |
| [Desenvolvimento](docs/DEVELOPMENT.md) | Comandos, validações e integração protegida. |
| [Roadmap](docs/ROADMAP.md) e [Especificações](docs/specs/README.md) | Estado das entregas, critérios e testes. |
| [UX/UI](docs/ux-ui/README.md) e [Design System Codex](docs/ux-ui/design-system-codex.md) | Experiência, identidade visual e validação. |
| [Phandelver V2](docs/specs/40-phandelver-v2.md) e [Fidelidade visual](docs/specs/41-fidelidade-phandelver-v2.md) | Fixture fictícia, referência aprovada e comparações. |

## Autoria e licenciamento

Projeto pessoal mantido por [Gabriel Souza de Lima](https://github.com/Gabriel-Souza-de-Lima). O repositório não declara uma licença formal de uso ou redistribuição.
