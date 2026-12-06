# Roadmap — Chequetto Super AI

- [ ] Make returning-account entry visible, validate saved sessions and soften registration invitation

- [x] Confirm scope choices
- [x] Brand the assistant as "Chequetto" everywhere
- [x] Onboarding form + golden celebration + mystical name/personality greeting
- [x] Chat engine with memory compression (OpenRouter pool → built-in AI fallback; BYOK)
- [x] Language auto-detect + selector
- [x] Voice input/output (browser native)
- [x] BYOK OpenRouter key settings
- [x] Hidden admin panel (/sanctum) + 30-key rotation pool
- [x] AppSumo license redemption (only monetization path at launch)
- [x] Admin: generate/track AppSumo license keys
- [ ] Build a friendly dashboard and a truthful, personalized account-completion flow
- [ ] Add the A administration entry and neutral license branding
- [ ] Improve language selection with flags and persist the chosen language
- [ ] Verify dashboard, onboarding validation and navigation
- [ ] PayPal payments, token top-ups and automatic license email — blocked by payment credentials, package prices and verified sending domain
- [ ] Multimedia and omnichannel services — blocked by the complete technology inventory and service connections
- [ ] End-to-end test with a real account (sign up → onboarding → chat → redeem)
- [x] Remove the A button; owner console opens from Settings for verified owners
- [x] Name-first welcome for visitors, offline warm conversation, daily gratitude pill, share button
- [ ] Help/FAQ center, guided tour and automatic emails — emails blocked by a verified sending domain


## Chequetto Dev (/dev e /programacao) — diretriz aprovada em 03/12/2026

**Status: planejado / bloqueado até homologação Asaas.**

### Prioridade Zero — Asaas
- [ ] Concluir e homologar SQL das tabelas billing.
- [ ] Conferir variáveis de ambiente.
- [ ] Homologar checkout, pagamentos e webhook ponta a ponta.
- [ ] Obter aprovação de Sandro antes de considerar a cobrança atual concluída.

### Fase Chequetto Dev — somente após Prioridade Zero
- [ ] Preparar card visual destacado Chequetto Dev com selo Em Breve ou Lista de Espera, sem checkout ou cobrança.
- [ ] Rota principal `/dev` e alias `/programacao`.
- [ ] Preços: mensal R$ 89,90; trimestral R$ 229,00 (15% de desconto); anual R$ 647,00 (40% de desconto).
- [ ] Planejar rotação de chaves/modelos de código: Claude 3.5 Sonnet, GPT-4o e DeepSeek Coder.
- [ ] Planejar contexto inteligente: árvore do repositório, regras de arquitetura e histórico de commits.
- [ ] Planejar CI/CD: GitHub Actions validando alterações antes do merge.
- [ ] Planejar Render Deploy Hooks e leitura de status/logs via API.
- [ ] Homologar todos os componentes antes de produção.

**Posicionamento comercial:** Super IA para código e engenharia, alternativa nacional com cobrança em reais, PIX, boleto e cartão, sem IOF.

**Preservação:** cérebro da IA, limites de teste e regras de login existentes permanecem intactos. Não liberar cobrança do Chequetto Dev antes da homologação Asaas e autorização de Sandro.

Detalhamento oficial: consultar a seção “Diretriz oficial — Chequetto Dev (/dev e /programacao)” no README.md.

## Jornal Chequetto — escopo autorizado 06/12/2026
- [ ] Coleta segura, redação limitada e fallback honesto em seis idiomas.
- [ ] Página editorial, API pública, links e prefill sem envio automático.
- [ ] SEO, sitemap, testes e documentação com evidências.
