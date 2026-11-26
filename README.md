# DEVICE_INSPECTOR — GitHub + Vercel

Static HTML/CSS/vanilla JavaScript frontend, Vercel serverless API functions, optional Telegram delivery, and optional TTL-based Upstash Redis storage.

## Deploy
1. Upload these files to a private or public GitHub repository. Never commit a real `.env` file or bot token.
2. Import the repository in Vercel.
3. Add environment variables in Vercel Project Settings:
   - `TELEGRAM_BOT_TOKEN`: a **new token** generated after revoking the token exposed in chat.
   - `TELEGRAM_CHAT_ID`: your private Telegram chat ID.
   - `TELEGRAM_WEBHOOK_SECRET`: a long random secret for Telegram webhook authentication.
   - `RETENTION_DAYS`: 7 (the API clamps the configured value to 1–30 days).
   - Optional `REPORTS_KV_REST_API_URL` and `REPORTS_KV_REST_API_TOKEN` for Upstash Redis REST.
4. Redeploy after setting variables.
5. The website auto-scans locally. It only submits the current report after the visitor checks the consent box and presses SEND REPORT TO OPERATOR.
6. Set the Telegram webhook to `https://api.telegram.org/bot<NEW_TOKEN>/setWebhook` with `url=https://YOUR-DOMAIN/api/telegram-webhook` and `secret_token` equal to `TELEGRAM_WEBHOOK_SECRET`. Do not paste the real URL/token into a public repo or chat.

## Important implementation notes
- Browser scan values are read client-side; unsupported APIs are shown as not supported.
- Location is only requested after a visitor clicks the location button.
- Public IP lookup is an optional external request to api.ipify.org after a confirmation prompt. This external service necessarily sees the requesting IP.
- Scan reports are not sent to Telegram until explicit consent. The consent UI states that the report is sent to the operator and may be retained.
- Telegram delivery sends a truncated message (Telegram message-size limits). Optional Upstash Redis storage keeps the full report with TTL; without Redis variables the API does **not** persist the report and returns `stored: false`. Telegram is itself an external processor and is not end-to-end secret storage.
- The API does not automatically infer or attach a visitor IP from request headers.
- This is a starter deployment, not a complete production privacy/compliance review. Add rate limiting and abuse protection before public launch. Publish a privacy notice explaining purpose, recipients, retention, contact details, and applicable legal basis. Consider not collecting IP or detailed device fingerprints unless genuinely necessary.
- The webhook currently supports `/start`, `/help`, `/status` only. It does not expose a report archive or arbitrary visitor lookup.
