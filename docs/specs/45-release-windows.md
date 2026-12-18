# C1-08C — Distribuição Windows pelo GitHub Releases

- **Estado** — autorizada. A publicação definitiva é uma ação do mantenedor.
- **Rastreabilidade** — [WIN-01, WIN-05 a WIN-10](43-distribuicao-windows.md), [C1-08B](44-operacao-windows.md) e [roteiro de ensaios](43-ensaio-windows.md).

O canal oficial é o GitHub Releases do repositório público. A divulgação começa com amigos, e o download publicado fica disponível publicamente. A beta é experimental e orienta o uso de campanhas fictícias até comprovar backup e recuperação com o instalador final em outra conta ou computador.

## Versionamento, construção e revisão

1. Atualize a versão SemVer da beta em `package.json` e no lockfile, e adicione `docs/releases/v<versão>.md`. A primeira versão é `0.1.0-beta.1`, com sequência 1. Aumente a sequência a cada versão distribuída, sem reutilizar revisão ou tag. O mesmo SemVer é usado no painel, no instalador, nos metadados, no nome do arquivo e na tag, que recebe o prefixo `v`. O manifesto também guarda o SHA completo.
2. Mudanças nos workflows e manifestos passam pela revisão específica vigente. A compilação de PR interno roda com permissão de leitura e disponibiliza artefatos de ensaio. Um runner Windows verifica os SHA-256 fixados do Node e do Inno Setup, chama o empacotamento existente, compila frontend e WinForms, testa o componente nativo do SQLite, instala o pacote e testa ativação, backup e restauração de dados fictícios.
3. Após integração e CI aprovado, acione **Actions → Distribuição Windows → Run workflow** na `main`, com a sequência escolhida. A execução exige `validar` aprovado no CI pós-merge para o SHA exato. O build tem acesso somente de leitura. Um segundo job, sem checkout, confere o manifesto e o SHA-256 dos arquivos recebidos antes de criar apenas um Draft experimental.
4. O Draft é gerado como pré-release com instalador, `SHA256.txt`, manifesto, relatório de dependências nativas e notas. Uma versão existente não é sobrescrita. O mantenedor confere a versão, SHA e avisos de licença antes de publicar. Não há publicação por push ou por PR.

Os textos de licença do Node e das dependências são distribuídos no pacote e listados no manifesto, com aviso adicional para `abstract-logging`. Revise o manifesto final e qualquer item marcado `REVIEW`. O repositório público continua sem licença própria declarada. O mantenedor pode conceder termos de uso e redistribuição específicos para a beta ou adotar uma licença aberta após análise dos direitos sobre o conteúdo.

## Evidências e limites

| Critério | Evidência exigida |
| --- | --- |
| WIN-01, WIN-09 | Build Windows, instalação em runner e smoke do runtime selecionado. A instalação em computador independente, offline e sem elevação continua no roteiro nativo. |
| WIN-05, WIN-06 | Smoke criptografado com dados fictícios, integridade e chave errada no runner. DPAPI, agenda, unidades externas e recuperação em outra conta ou computador exigem evidência própria. |
| WIN-07, WIN-08 | Regressão existente e teste de ativação. Atualização e recuperação após falha em computadores reais e acesso privado com a nova política seguem o roteiro. |
| WIN-10 | Download do Draft com identidade, SHA-256 e instruções. SmartScreen, DPI e Windows 10 permanecem com a cobertura registrada no roteiro. |

O ambiente de CI não comprova experiência de usuário final. A beta pode avançar progressivamente em computadores reais sem infraestrutura de virtualização.
