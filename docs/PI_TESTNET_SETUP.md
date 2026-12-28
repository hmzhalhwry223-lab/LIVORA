# LIVORA Pi Testnet setup

This guide is for the isolated Pi Testnet integration. Do not merge this work into `main` or enable real-Pi payments until the Testnet flow has been tested and the Mainnet app has its own separate registration.

## Network separation

Pi fixes the network when an app is registered. A registered app cannot be switched between Testnet and Mainnet. LIVORA therefore needs two separate Pi Developer Portal apps:

- **LIVORA Testnet** — development and test transactions only.
- **LIVORA Mainnet** — production, created separately after Testnet acceptance.

Never reuse Testnet app credentials, wallet keys, or payment identifiers in Mainnet.

## Register LIVORA Testnet

1. Open **Pi Browser** and go to `pi://develop.pinet.com`.
2. Choose **New App**.
3. Name: `LIVORA Testnet`.
4. Description: `LIVORA social platform — Testnet integration and wallet/payment flow testing.`
5. Select **Pi Testnet**. Verify this selection before saving; it cannot be changed later.
6. Configure a development/hosted URL that you control. Use a dedicated Testnet URL, not the production Mainnet URL.
7. In the app configuration, generate the Testnet Server API Key and create/connect the Testnet app wallet as prompted.
8. Keep the Server API Key and wallet secret/private key on the server only. Do not commit them, put them in frontend variables, or send them in chat.

## Values needed to finish the code integration

After registering the app, record these values privately:

- Testnet app's registered URL / app identifier shown by the portal.
- The exact Testnet hosted URL and whether URL verification is complete.
- Confirmation that the app wallet is created and connected.
- Confirmation that the Testnet Server API Key has been generated.

Add server secrets through the hosting provider's encrypted environment-variable settings. Do not paste secret values into GitHub files or issues.

## Implementation and acceptance checklist

- [ ] Register the Testnet app in Pi Developer Portal.
- [ ] Confirm the Testnet network indicator appears when opening the app in Pi Browser.
- [ ] Load and initialize the official Pi SDK in the Pi Browser/Sandbox environment only.
- [ ] Authenticate a Testnet Pioneer and verify the access token on the LIVORA backend.
- [ ] Persist the verified Pi UID using the existing account model; do not trust a client-supplied UID.
- [ ] Implement payment creation, server-side approval, and server-side completion using the official Platform API.
- [ ] Make payment callbacks idempotent; verify payment ID, amount, memo, and recipient before crediting any in-app balance.
- [ ] Keep token-ledger credits separate from Pi blockchain balance. Never represent test-π as real Pi.
- [ ] Test cancellation, duplicate callbacks, network errors, invalid tokens, and replay attempts.
- [ ] Run `npm run build` and relevant tests before opening a production PR.

## Existing LIVORA code

The repository already has `api/auth/pi.ts`, which verifies a Pi access token by calling Pi's `/v2/me` endpoint and returns the verified UID and username. Reuse and harden this server-side verification path rather than trusting browser-provided profile fields.

## Mainnet is a separate later phase

Do not create or connect the production wallet as part of this Testnet task. Mainnet requires a separately registered Mainnet app, its own URL/configuration, app wallet setup, and Pi's approval process for applicable incoming/outgoing payment wallets. App-to-user payouts are not automatically enabled for every app.
