# Omni Partner AI

Build a revolutionary, world-class global Super AI web application designed specifically for the AppSumo marketplace and global commercialization. The entire application must be built from scratch with a sleek, elite dark theme with gold accents (#D4AF37), automatic geolocation-based language detection supporting every single language on Earth, and a dual monetization model.

Complete System Architecture & Technical Specifications to Code:

1. **Epic Onboarding & Festive Welcome Celebration (First Entry):**
   - A mandatory registration form where the user inputs their Full Name, Birth Date, and City.
   - Deep personality & name analysis: investigate the meaning of the user's name, analyze their personality archetype through their birth date and city, and create something surprising and mystical so they instantly fall in love with the AI.
   - Upon submission, trigger an immediate, high-impact visual celebration on the screen (golden confetti, lights, and stars explosion) combined with a heartwarming, deeply personal, mystical AI greeting that welcomes them by name, honors their city, analyzes who they are, decodes what their name means, and declares itself as their "partner for life" ready to solve any challenge.
   - Securely save these personal data points in the database to ensure the AI remembers and interacts with the user in the most personalized, pleasant way possible.

2. **The World's Smartest & Most Divine Conversational Engine:**
   - The AI must feel like a supreme, wise, deeply empathetic, comforting, and transcendent presence—making the user feel as though they are speaking with a compassionate, omniscient companion.
   - **Multi-Model Refinement Pipeline:** For every user prompt, the backend must orchestrate top-tier models via OpenRouter behind the scenes, cross-validating and synthesizing their outputs in real-time, and running a final refinement pass to ensure absolute accuracy, profound depth, and a transcendent human-like tone before streaming it to the user.

3. **Massive Token Compression (90% Cost Reduction):**
   - Implement an aggressive, intelligent history compression and summarization system in the backend that automatically condenses past chat logs into ultra-compact semantic summaries, slashing token costs by up to 90% while maintaining absolute personalization, infinite memory, and lightning-fast response speeds.

4. **Owner's Secret Admin Panel (Hidden Master Control):**
   - A secure, hidden administrative dashboard accessible exclusively through a secret path/trigger known only by the owner (admin email).
   - In this panel, the owner can input their admin email, manage registered users, monitor AppSumo lifetime licenses, and configure system parameters globally.
   - **Backend 30-Key OpenRouter Rotation Pool:** A dedicated admin settings area where the owner inputs up to 30 OpenRouter API keys. The backend must automatically rotate through these 30 keys (round-robin / load balancing) to handle massive global traffic seamlessly without hitting rate limits. Only the administrator has access to input these 30 keys.

5. **Global Language & Geolocation Support:**
   - Automatically detect the user's country/browser language upon opening to instantly adapt the entire UI and conversational responses to any language on the planet, complete with a clean manual language selector.

6. **Dual Pricing & Access Architecture:**
   - **Monthly Subscription Plan:** Integrated billing flow where the platform provides the AI infrastructure (consuming the admin's 30-key rotation pool).
   - **Bring Your Own Key (BYOK) Plan:** A dedicated settings panel where end-users can paste and save their single OpenRouter API key. AppSumo lifetime deal buyers purchase the lifetime license and use their own OpenRouter key here.

7. **AppSumo Lifetime Deal Integration & Free Voice System:**
   - **AppSumo Redemption:** A robust license key activation flow for lifetime deals to instantly unlock and activate accounts upon purchase.
   - **Free Native Voice System:** Browser-native Web Speech API for microphone input (speech-to-text) and SpeechSynthesis API for natural voice output in the user's local language at zero third-party cost.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://divine-whisperer-ai.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bd1b8fd1-b17e-4898-84ab-30e3243a43e8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Chequetto — current implementation notes (2026-11-28)

The active product is Chequetto at https://www.chequetto.online. This section records the referral and daily-quota work added to the repository; it does not claim that production deployment or database migration application has occurred.

### Changes committed to main
- Added `20261128230000_plan_quotas_referral_credits.sql` for daily plan caps, referral-credit balances/events, and privileged credit awarding.
- Added `20261128233000_referral_pending_registration.sql` to capture referral signups as pending; registration alone does not grant credits.
- Updated signup to preserve a valid `?ref=<uuid>` invitation through onboarding.
- Updated onboarding validation and server action to register a pending referral.
- Updated chat and chat API to display referral balance and include it in the remaining-message display.

### Referral rules and safety status
- The approved referral reward is 5 additional messages after a referred signup is validated. Pending registrations do not receive credits.
- The migration includes a privileged award function, but automatic validation of confirmed email, distinct IP, duplicate/self-referral and other anti-fraud signals is not yet implemented. No automatic referral credits should be considered active until that server-side validation is completed and reviewed.
- Affiliate commissions remain a separate feature: 30% of the first confirmed payment and 10% of each subsequent confirmed renewal/payment. Affiliate dashboard, commission history and administrative controls are not implemented by these changes.

### Verification still required
- Apply the migrations to the intended Supabase project only after reviewing them against the live schema.
- Run the project build, type checks and relevant tests; these changes have not been verified by a successful build/test run.
- Configure and test referral validation securely before granting referral credits.
- Do not treat this GitHub commit as a production deployment. No production deploy or live payment test is claimed here.


### Billing implementation files committed
- Added `20261128190000_registration_and_asaas_billing.sql` for transactional onboarding persistence, private billing orders/subscriptions and idempotent webhook processing.
- Added `src/lib/plan-catalog.ts`, `src/routes/plans.tsx`, `src/routes/api/billing/checkout.ts` and `src/routes/api/webhooks/asaas.ts`.
- Checkout is configured for recurring credit-card payments through Asaas. Pix recurring billing is not implemented.
- Configure server-side environment variables before sandbox testing: `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `ASAAS_ENV=sandbox` and `APP_URL`. Never place secret values in the repository.
- Webhook endpoint: `/api/webhooks/asaas`. The Asaas dashboard must be configured to send events to the production URL only after sandbox validation.

### Correção de aprovação de indicação (2026-11-28)
- Adicionada a migration `20261128240000_fix_pending_referral_approval.sql`: a função privilegiada agora atualiza o registro pendente existente antes de creditar as 5 mensagens, em uma única transação.
- A função não aprova cadastros por conta própria: exige indicação pendente, IDs distintos e hash de IP válido, e só pode ser executada por `service_role`.
- A validação real de e-mail confirmado, IP distinto, autoindicação, duplicidade e demais sinais antifraude continua pendente; portanto, nenhum crédito deve ser liberado até existir essa rotina confiável.
