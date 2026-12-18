# Especificações de funcionalidades

Crie um arquivo `<id>-<nome-da-funcionalidade>.md` por incremento funcional, usando um nome curto no singular, como `01-gerenciamento-de-campanhas.md`. Use o [modelo](./TEMPLATE.md) e referencie os IDs da tabela do [MVP](../MVP.md) e as seções relevantes do [produto](../PRODUCT.md). Mantenha os IDs de critérios ao revisar a especificação.

Comece pelos comportamentos do incremento. Inclua os casos em que a operação falha e o estado que deve ser preservado. Se uma ambiguidade alterar comportamento observável, dados ou regras de negócio, registre a decisão pendente e leve-a para revisão. Com a especificação definida, associe os testes aos critérios e siga o [processo de desenvolvimento](../DEVELOPMENT.md).

As especificações de campanhas e sessões serão as primeiras antes do código da aplicação.


## Entregas P10

- [P10-A — Fatos, rumores e evidências](33-fatos-rumores-e-teorias.md)
- [P10-B — Perspectivas e conhecimento dos personagens](34-perspectivas-e-conhecimento.md)

## P11

A elaboração da nova P11 foi autorizada. O [roadmap](../ROADMAP.md#ciclo-1--consolidação-do-produto) registra arquivamento reversível, escopo e dependências até que exista especificação própria aprovada.

## Distribuição

- [C1-08 — Distribuição e instalação local para Windows](43-distribuicao-windows.md) — arquitetura e validação da distribuição.
- [C1-08B — Operação e manutenção Windows](44-operacao-windows.md) — backup, restauração e atualização manual.

## Requisitos transversais de UX/UI

Consulte o [índice de UX/UI](../ux-ui/README.md) para a proposta revisada, as matrizes e o histórico das decisões. Vincule a respectiva especificação funcional ao propor uma mudança de comportamento.

- [C1-08C — Automação da distribuição Windows](45-release-windows.md) — build, Draft e validação progressiva.
