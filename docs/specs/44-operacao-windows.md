# C1-08B — Operação e manutenção Windows

- **Estado** — implementação autorizada; implementada e integrada pelo PR #103 em `a3180ee`, com [CI pós-merge aprovado](https://github.com/Gabriel-Souza-de-Lima/Lorekeeper/actions/runs/50274832857). Ensaios nativos em computadores independentes continuam pendentes.
- **Rastreabilidade** — [WIN-05 a WIN-07 e WIN-09](43-distribuicao-windows.md#cenários-e-critérios-de-aceitação), [MVP-12](../MVP.md), [cópia SQLite](18-backup-sqlite.md) e [LKBACK01](19-backup-externo.md).

## Backup e recuperação

O painel usa o runtime instalado, fora da API HTTP. A chave binária de 32 bytes fica protegida por DPAPI na conta Windows e só sai em arquivo de recuperação após ação explícita. Guardar a chave separada das cópias. A chave fornecida para recuperar outro acervo vale apenas para aquela operação; a instalação não troca sua chave própria. O processo filho recebe a chave pelo stdin, sem caminho de chave bruta temporário nem argumento sensível.

A agenda diária às 19h é opt-in. O painel registra tarefa interativa no Agendador do Windows, com execução no retorno da sessão e reposição de execução perdida. O painel aberto também verifica tarefas vencidas e, após falha, volta a tentar em intervalos de quinze minutos enquanto estiver aberto. A política do Windows pode impedir o registro da tarefa; o painel informa a falha. A data do último sucesso só avança após verificação. Destino indisponível fica visível e nunca é substituído automaticamente por uma pasta local. Destino no mesmo disco protege contra falha lógica do acervo, mas não protege contra perda física do disco.

Para restaurar, mostrar o arquivo selecionado, pedir confirmação, encerrar o servidor e verificar a saída. Servidor supervisionado e restauração compartilham uma trava SQLite independente, liberada pelo sistema após término do processo. O runtime restaura em staging ao lado do acervo, autentica o arquivo, verifica integridade e migra somente a cópia. Antes da publicação, conserva uma cópia do acervo anterior. Arquivos auxiliares ativos bloqueiam a troca. A publicação sobre o banco fechado usa operação única no mesmo volume; falhas anteriores deixam o banco anterior utilizável. Com a restauração concluída, a cópia anterior permanece disponível. Sessões e rascunhos do navegador continuam seguindo seus contratos existentes.

## Atualização e reinstalação

O instalador conserva binários verificados em `Programs\Lorekeeper\versions\<sequência>-<revisão>`. A primeira abertura verifica o manifesto da versão, prepara e migra uma cópia SQLite e publica um seletor único com a revisão e o banco correspondente. O par anterior fica utilizável até a publicação e preservado após ela. Se a preparação falhar, o painel consegue encaminhar à versão anteriormente selecionada. Uma falha no instalador antes da ativação não altera o seletor. Após haver gravações no novo acervo, o par anterior é uma cópia preventiva, com dados do momento da atualização.

O instalador exige que o painel esteja fechado. O runtime instalado e a manutenção usam uma trava SQLite própria para impedir troca com processo ativo, inclusive entre sessões Windows. A sequência é inteira crescente e uma sequência já ativada não aceita outra revisão. O instalador bloqueia sequência anterior antes de instalar. Reinstalar a mesma revisão preserva o seletor, o acervo, a chave DPAPI e as configurações. A desinstalação remove o aplicativo e tenta remover a tarefa de backup, preservando dados, cópias e chave. A edição de ensaio C1-08A com binários na raiz deve ser desinstalada primeiro, após cópia verificada; o acervo legado continua elegível a importação por cópia. Não remover o banco antigo.

## Build e validação nativa

Use [o roteiro de preparação e construção da C1-08A](43-ensaio-windows.md#preparar-em-windows-x64), acrescentando `-ReleaseSequence 1` na primeira distribuição avaliada e incrementando a sequência para a revisão seguinte. Use duas revisões autorizadas com sequência distinta e guarde os manifestos e hashes de ambas. O arquivo gerado inclui a versão, como `Lorekeeper-0.1.0-beta.1-Windows-x64.exe`.

Em computador Windows separado ou perfil de ensaio autorizado, sem instalar ferramentas na instalação operacional:

1. Instale a primeira versão e crie campanha, sessão, revisão, vínculo e anexo fictícios. Configure a agenda, abra o painel e faça um backup em unidade compatível; desconecte o destino para demonstrar falha visível e reconecte antes da próxima tentativa. Verifique última e próxima execuções e repita com a sessão fechada no horário agendado. Registre o resultado do Agendador e do painel.
2. Exporte a chave e mova a cópia e a chave separadamente para uma segunda conta/PC. Restaure com chave errada, depois com a correta. Repita com falha controlada (arquivo truncado ou destino sem permissão). Confirme integridade de anexos, histórico e vínculos. Após uma restauração sobre acervo fictício existente, confira que a cópia anterior é legível.
3. Com o servidor ativo, confira que a instalação de outra revisão não prossegue. Pare o servidor e feche o painel. Instale revisão superior. Verifique a primeira abertura e que o seletor somente avança após migração. Com dados fictícios, provoque falha removendo um arquivo da versão nova antes de ativá-la; confirme que o par anterior ainda abre. Retome com outro artefato limpo e confira os dados. Teste downgrade, desinstalação com dados preservados e reinstalação da mesma revisão.
4. Registre versão e build Windows, status de elevação, hashes, resultados e limitações por critério. Verifique o agendamento sem elevação, DPAPI, links físicos, comportamento de desligamento, integridade do instalador, o acesso privado já planejado e o efeito da remoção da tarefa na desinstalação. Nenhum arquivo ou chave real deve sair da máquina de ensaio.

## Critérios e evidência

| ID | Critério | Teste ou evidência |
| --- | --- | --- |
| WIN-05 | Publicar cópia verificável de WAL e expor sucesso, falha, próxima execução e recuperação após horário perdido | Integração em SQLite e ensaio de painel, agenda e unidade externa no Windows |
| WIN-06 | Recuperar com a chave exportada; chave errada, falha de migração, interrupção ou acervo ocupado conservam os dados | Integração com SQLite em disco e ensaio Windows de exportação e recuperação em outra conta |
| WIN-07 | Upgrade, downgrade, falha, desinstalação e reinstalação preservam o acervo e sua compatibilidade | Teste de integridade, preservação, rollback e roteiro Windows |
| WIN-09 | Regressão Linux e smoke do instalador Windows | CI e validação nativa separada |

C1-08C requer autorização própria. A validação em Windows pode ocorrer em computadores reais isolados. Uso com campanhas reais depende de comprovar backup e recuperação.

## Evidências de desenvolvimento

- **Red** — testes focais falharam antes das operações de manutenção, exclusividade e ativação. A repetição após uma migração interrompida também revelou arquivos auxiliares do WAL deixados por uma abertura somente leitura da origem.
- **Green** — os cenários verificam cópia de WAL, chave errada sem modificação do arquivo ativo, bloqueio concorrente, preservação de histórico, vínculo e bytes de anexo, recuperação do par anterior em falha de migração, downgrade, reinstalação da mesma revisão e rejeição de manifesto adulterado.
- **Refactor** — backup, restauração e upgrade reaproveitam a verificação de integridade do SQLite. O upgrade copia um banco fechado sob exclusividade antes de migrar. O backup com servidor parado verifica que a restauração seguinte permanece disponível.
- **Pendente no Windows** — compilação do painel/instalador atualizado e execução de DPAPI, Agendador, identidade da unidade, substituição e links no NTFS, fechamento pelo instalador e reinstalação. Os testes Linux comprovam a lógica portável e não homologam esses comportamentos nativos. Antes de orientar campanhas reais, confirme recuperação de outra conta com o instalador final.
