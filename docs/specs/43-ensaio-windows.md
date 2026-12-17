# C1-08A — Construção e ensaio em Windows

O protocolo abaixo pode ser usado diretamente pelo Codex Local. O aceite exige uma VM limpa ou computador independente. Use exclusivamente dados fictícios e guarde evidências fora do repositório. Preserve a instalação operacional, bancos, snapshots, regras, credenciais e Tailscale do mantenedor. O escopo termina na C1-08A.

## Preparar em Windows x64

1. Em um host de build Windows x64, obtenha Git, PowerShell de 64 bits, o compilador .NET Framework 4.x do Windows, Inno Setup 6 Unicode e `dumpbin.exe` dos Visual Studio Build Tools. Registre versões e proveniência. A VM de instalação não precisa dessas ferramentas.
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
| WIN-03 | Abrir dois atalhos simultaneamente e verificar painel e servidor únicos; minimizar e reabrir. Em uma rodada isolada, ocupar porta 3000 com processo conhecido e conferir mensagem, ausência de browser apontando para ele e origem estável. Exercitar início com banco bloqueado, falha de acesso ou disco no limite usando exclusivamente a VM e um banco fictício. Também verificar o logon opcional em perfil separado. |
| WIN-04 | Parar pelo painel durante operação controlada, conferir confirmação, resultado da requisição, liberação da porta e banco íntegro ao reabrir. Simular desaparecimento do supervisor em ensaio isolado, conferir EOF e parada do filho. Verificar que o painel fecha cooperativamente, mantém diagnóstico quando falha e informa sobre alterações sem confirmação. |
| WIN-08 local | Verificar interface, assets, busca, exportação e download. Usar Host inesperado, origem externa/nula, mutação sem Origin e preflight, e confirmar que o SQLite permanece sem alterações indevidas. Verificar porta direta indisponível a partir de outro dispositivo. |
| WIN-09 | Fazer smoke dos fluxos no pacote, rodar regressão da revisão exata num checkout de desenvolvimento e registrar resultados. Manter as referências raster e a execução canônica conforme a especificação 42. |
| Limites do instalador | Tentar executar novamente com binários ou acervo existentes, verificar bloqueio. Desinstalar com painel fechado, confirmar que binários/atalhos/entrada opcional de logon foram removidos e que o acervo foi preservado. A migração de banco e reinstalação com dados aguardam C1-08B. |

Para acesso privado futuro, configurar explicitamente `LOREKEEPER_HTTPS_ORIGINS` no ambiente do usuário, com URLs HTTPS canônicas `.ts.net`, separadas por vírgulas. O proxy deve preservar o Host e encaminhar para 127.0.0.1. Os metadados do proxy não concedem autorização. Manter Serve privado e ACLs apropriadas, sem Funnel. O ensaio remoto usa perfil e ambiente aprovados em separado. O host do mantenedor fica intacto.

Windows 10 x64 está fora do instalador inicial. Avaliar em VM isolada com Windows 10 22H2 e cobertura de atualizações aplicável, registrando o build e os limites de Node, .NET, Inno Setup, SQLite e da manutenção do sistema. Para triagem técnica, use o staging reproduzido do mesmo pacote com a mesma revisão e execute o painel e o smoke, sem alterar o piso oficial do instalador. Windows 10 regular encerrou suporte em outubro de 2025; cobertura ESU, quando elegível, não equivale a suporte regular. Não publicar suporte efetivo sem decisão e ensaio do artefato destinado a esse sistema.

## Relatório do Codex Local

Entregue revisão, SHA-256, manifesto, DLLs, versão/ABI de Node, versão de Windows, privilégios, capturas e uma linha por critério com resultado, reprodução e evidência. Distinga instalação, runtime e testes de integração. Registre bloqueio, falha e teste não executado separadamente. Preserve hashes e snapshots aprovados, mantenha o PR em revisão específica até o aceite do mantenedor e `validar` aprovado e interrompa ao terminar o ensaio. A integração e o pós-merge são etapas posteriores ao aceite. Não gere release, não distribua executáveis e não inicie C1-08B, C1-08C ou P11.
