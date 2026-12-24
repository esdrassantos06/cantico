## Shell e tokens

- Respostas curtas: bullets, sem repetir código ou docs; citar caminhos e linhas.
- Explorar com `rg` e `sed -n` em intervalos; nunca `cat` de ficheiro grande inteiro.
- Excluir `node_modules`, `.next`, `graphify-out`, `.git`, `dist` e `coverage` em buscas.
- Só inspecionar `node_modules` quando a API não puder ser confirmada de outra forma.
- Agrupar chamadas independentes em paralelo; truncar saídas longas com `tail` ou `head`.
- Não colar ficheiros, planos ou logs enormes no chat; resumir.
- Carregar skills, docs e subagentes só quando necessário; evitar extração semântica pesada sem pedido.
- Usar `graphify query` para perguntas sobre o código e `graphify update` incremental no fim de cada fase.
- Testar apenas o relevante e mostrar só o resultado final das verificações.

## Graphify

- Depois de concluir cada fase, atualizar o grafo em `graphify-out/` com o fluxo de update incremental.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
