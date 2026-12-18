# C1-08A — Construção e ensaio em Windows

O protocolo abaixo pode ser usado diretamente pelo Codex Local. O roteiro preserva os critérios de ensaio originalmente definidos. A C1-08A pode ser integrada após revisão específica e CI aprovado; o ensaio nativo complementar foi transferido à C1-08C. Use computadores reais independentes. A decisão do mantenedor dispensa infraestrutura de virtualização. Use exclusivamente dados fictícios e guarde evidências fora do repositório. Preserve a instalação operacional, bancos, snapshots, regras, credenciais e Tailscale do mantenedor. A execução com testadores requer a autorização própria da C1-08C.

## Preparar em Windows x64

1. Em um host de build Windows x64, obtenha Git, PowerShell de 64 bits, o compilador .NET Framework 4.x do Windows, Inno Setup 6 Unicode e `dumpbin.exe` dos Visual Studio Build Tools. Registre versões e proveniência. O computador de teste não precisa dessas ferramentas.
2. Faça checkout limpo da revisão exata do PR em um diretório isolado. Registre `git status --porcelain` e `git rev-parse HEAD`. Adquira o ZIP oficial `node-v24.22.3-win-x64.zip` do [diretório da revisão Node](https://nodejs.org/dist/v24.22.3/). Verifique o manifesto de hashes assinado, assinante e SHA-256 do ZIP pelos canais oficiais do Node antes de informar o hash ao script.
3. No PowerShell de build, aponte para os caminhos reais e use uma saída nova fora da árvore Git.

```powershell
.\packaging\windows\Build.ps1 `
  -NodeZip 'C:\insumos\node-v24.22.3-win-x64.zip' `
  -NodeSha256 '<SHA-256 oficial verificado>' `
  -InnoCompiler 'C:\Program Files (x86)\Inno Setup 6\ISCC.exe' `
  -Dumpbin '<caminho de dumpbin.exe>' `
  -OutputDirectory 'C:\ensaios\Lorekeeper-C1-08A'
```

O script prepara o pacote com `git archive`, dependências fixadas e manifesto por arquivo. Confere runtime e ABI, carrega o addon de produção, abre SQLite com FTS5, compila o painel, inspeciona PE x64 e produz o relatório de DLLs, o instalador e seu SHA-256. O painel WinForms usa o .NET Framework do Windows; confirme a versão presente no alvo. Inspecione licenças e avisos transitivos listados no manifesto, inclusive registros sem identificação. Preserve os textos existentes e trate direitos pendentes antes da distribuição beta. Compare o manifesto com os arquivos instalados e confirme ausência de dados, fixtures, chaves, configurações particulares e ferramentas. Anote qualquer DLL além das fornecidas pelo Windows. Se uma dependência falhar, registre o diagnóstico antes de propor redistribuição app-local ou outro pré-requisito.

## Ensaio de instalação e operação

| Critério | Evidência esperada |
| --- | --- |
| WIN-01 | Registrar edição, build e situação de suporte do Windows 11 x64, perfil padrão e ausência de Node/npm/Git/Python/compiladores. Instalar offline. Capturar telas do instalador, atalhos e painel, hash do artefato, runtime/ABI e funcionamento do addon no ambiente limpo. Registrar comportamento de assinatura/SmartScreen; conservar proteções e reportar bloqueio. |
| WIN-02 | Usar perfil com espaços e caracteres Unicode. Confirmar caminhos reais e acervo vazio, criar campanha, sessão, anexo e busca, reiniciar e conferir dados. Inspecionar arquivos instalados contra os hashes do manifesto. |
| WIN-03 | Abrir dois atalhos simultaneamente e verificar painel e servidor únicos; minimizar e reabrir. Em uma rodada isolada, ocupar porta 3000 com processo conhecido e conferir mensagem, ausência de browser apontando para ele e origem estável. Exercitar início com banco bloqueado, falha de acesso ou disco no limite em ambiente isolado com banco fictício. Também verificar o logon opcional em perfil separado. |
| WIN-04 | Parar pelo painel durante operação controlada, conferir confirmação, resultado da requisição, liberação da porta e banco íntegro ao reabrir. Simular desaparecimento do supervisor em ensaio isolado, conferir EOF e parada do filho. Verificar que o painel fecha cooperativamente, mantém diagnóstico quando falha e informa sobre alterações sem confirmação. |
| WIN-08 local | Verificar interface, assets, busca, exportação e download. Usar Host inesperado, origem externa/nula, mutação sem Origin e preflight, e confirmar que o SQLite permanece sem alterações indevidas. Verificar porta direta indisponível a partir de outro dispositivo. |
| WIN-09 | Fazer smoke dos fluxos no pacote, rodar regressão da revisão exata num checkout de desenvolvimento e registrar resultados. Manter as referências raster e a execução canônica conforme a especificação 42. |
| Limites do instalador | Tentar executar novamente com binários ou acervo existentes, verificar bloqueio. Desinstalar com painel fechado, confirmar que binários/atalhos/entrada opcional de logon foram removidos e que o acervo foi preservado. A migração de banco e reinstalação com dados aguardam C1-08B. |

Para acesso privado futuro, configurar explicitamente `LOREKEEPER_HTTPS_ORIGINS` no ambiente do usuário, com URLs HTTPS canônicas `.ts.net`, separadas por vírgulas. O proxy deve preservar o Host e encaminhar para 127.0.0.1. Os metadados do proxy não concedem autorização. Manter Serve privado e ACLs apropriadas, sem Funnel. O ensaio remoto usa perfil e ambiente aprovados em separado. O host do mantenedor fica intacto.

Windows 10 x64 está fora do instalador inicial. Avaliar, se disponível, em computador independente com Windows 10 22H2 e cobertura de atualizações aplicável, registrando o build e os limites de Node, .NET, Inno Setup, SQLite e da manutenção do sistema. Para triagem técnica, use o staging reproduzido do mesmo pacote com a mesma revisão e execute o painel e o smoke, sem alterar o piso oficial do instalador. Windows 10 regular encerrou suporte em outubro de 2025; cobertura ESU, quando elegível, não equivale a suporte regular. Não publicar suporte efetivo sem decisão e ensaio do artefato destinado a esse sistema.

## Pendências e risco na beta privada

Todos os itens abaixo aguardam evidência nativa suficiente. Use dados fictícios até validar a recuperação da C1-08B. A fase inicial é assistida pelo mantenedor em equipamento autorizado; os testes que provocam falhas ficam restritos ao ambiente de ensaio.

| Pendência | Risco | Momento na C1-08C |
| --- | --- | --- |
| Instalação sem ferramentas e carregamento de dependências nativas em computador independente | Alto: falha de instalação ou de acesso ao acervo | Rodada inicial, antes de ampliar a beta |
| Instalação offline e por usuário padrão, sem elevação | Médio: pacote incompleto ou fluxo inacessível | Rodada inicial em perfil representativo |
| SmartScreen e políticas de execução | Médio: bloqueio ou identificação insuficiente do editor | Conferir antes de oferecer o instalador a cada grupo. Preservar as proteções do Windows |
| Inicialização, parada, reabertura e persistência no pacote | Alto: indisponibilidade ou perda de gravação | Rodada inicial com acervo fictício e conferência após reiniciar |
| Aberturas simultâneas, conflito de porta, falhas de acesso ao banco e Unicode | Alto: instância errada, indisponibilidade ou falha de persistência | Roteiro assistido em máquina isolada antes de ampliar a beta |
| Bloqueio de substituição e preservação na desinstalação | Alto: perda de dados | Verificar primeiro com dados fictícios e cópia recuperável |
| Diferentes DPIs, escalas e operação por teclado | Médio: controles inacessíveis | Rodada inicial em escalas disponíveis, ampliar cobertura com relatos |
| Windows 10 x64 | Médio: compatibilidade e suporte de segurança insuficientes | Triagem separada se houver equipamento disponível. Fora do suporte inicial |
| WIN-08 em rede real e WIN-09 no pacote | Alto: exposição indevida ou divergência funcional | Validar isolamento na rodada inicial; Tailscale privado somente em ensaio opcional autorizado |
| WIN-05 a WIN-07, operações de backup, recuperação e atualização | Alto: perda ou corrupção de dados | Implementação e validação próprias na C1-08B; confirmar antes de recomendar campanhas reais |
| WIN-10, identidade do artefato, licença, instruções e suporte | Médio: distribuição incorreta ou suporte insuficiente | Conferir antes de disponibilizar o artefato a testadores |

### Roteiro curto para amigos

Instale o arquivo recebido do mantenedor e abra Lorekeeper pelo menu Iniciar. Crie uma campanha fictícia com algumas sessões e registros. Encerre pelo painel, abra de novo e confira se os registros continuam lá. Se algo falhar, informe versão do Lorekeeper e do Windows, o que esperava, o que aconteceu e a mensagem de erro. Uma captura é opcional. Se pedirem um diagnóstico, abra o log local pelo painel e revise o conteúdo antes de enviar. O roteiro funciona sem ferramentas de desenvolvimento, sem telemetria e sem coleta automática.

## Relatório do Codex Local

Entregue revisão, SHA-256, manifesto, DLLs, versão/ABI de Node, versão de Windows, privilégios, capturas e uma linha por critério com resultado, reprodução e evidência. Distinga instalação, runtime e testes de integração. Registre bloqueio, falha e teste não executado separadamente. Preserve hashes e snapshots aprovados, vincule o resultado ao hash do artefato e à etapa autorizada. A distribuição da beta, a publicação de release e o início de C1-08B, C1-08C ou P11 exigem autorização própria.
