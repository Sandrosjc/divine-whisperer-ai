<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Render the public workspace and authenticated dashboard from one shared workspace component; guests must not receive private queries.
- Public entry resumes only a validated non-anonymous account session; never identify or sign users in by IP. The auth search mode distinguishes returning-user entry from registration.
- Application schema extensions live in app-database types rather than edits to generated integration types; these contracts do not apply database migrations.
- Validate onboarding through a shared schema on both client and server; mark the profile complete only after the greeting and profile save succeed.
- Administrator entry never grants a role; existing roles are checked on the server because hidden URLs and matching emails are not authorization.
- Display measured account usage only; do not present estimated savings, costs, or unconnected multimedia services as working functionality.
- AI provider keys come from env pools (GEMINI_API_KEYS, MISTRAL_API_KEYS, GROK_API_KEYS, GROQ_API_KEYS, OPENROUTER_KEYS; any count, comma/newline separated) interleaved by index in src/lib/provider-pool.server.ts, with built-in AI as last fallback — so adding accounts needs no code change.
 
## TRAVA DE SEGURANÇA — AUTORIZAÇÃO DE SANDRO

- Não altere arquivos, código, documentação, configurações, banco de dados, integrações ou funcionalidades por iniciativa própria.
- Faça somente o que Sandro pedir explicitamente. Não amplie o escopo nem inclua correções ou melhorias extras.
- A implementação de mudanças deve ocorrer exclusivamente por meio de um prompt preparado para o Lovable e autorizado por Sandro. Não edite diretamente o repositório, não crie commits e não publique alterações.
- Antes de qualquer implementação, mostre: **TRAVA DE SEGURANÇA: nenhuma alteração será feita sem pedido explícito de Sandro e execução autorizada pelo prompt do Lovable. Escopo autorizado: [descrever exatamente].**
- Se o pedido não definir claramente o escopo, pare e peça esclarecimento.
- Preserve tudo o que não estiver explicitamente incluído no pedido.
- Nunca afirme que algo foi implementado, testado ou publicado sem evidência.
- Encontrar um problema não autoriza corrigi-lo; relate-o e aguarde autorização.
- Estas instruções orientam agentes que leem este arquivo, mas não são, sozinhas, um bloqueio técnico inviolável. A proteção efetiva também depende das permissões e proteções de branch configuradas no GitHub/Lovable.

- News SSR reads use a public read-only server-function boundary; news feeds are fixed and never accept user-supplied fetch URLs, keeping credentials and network access server-only.
