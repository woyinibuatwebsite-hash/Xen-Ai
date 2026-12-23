# XKiro provider configuration

XEN AI chat routing: XKiro → Groq → TokenMurah (if configured).

Set these **server-only** Vercel environment variables (Preview first):
- `XKIRO_API_KEY`: newly rotated XKiro key, never committed.
- `XKIRO_BASE_URL`: verified full HTTPS OpenAI-compatible chat completions endpoint, e.g. format `https://YOUR-VERIFIED-HOST/v1/chat/completions`. The actual XKiro endpoint must be confirmed from its docs.
- `XKIRO_MODEL`: exact model ID from XKiro's API catalog.
- `GROQ_API_KEY`: existing fallback key.

If any XKiro variable is missing, the backend skips XKiro and tries Groq. If XKiro returns an error before any response content is emitted, the backend tries Groq. If a streamed response has already begun, the request ends with an error instead of mixing two models' answers.

The XKiro endpoint is assumed to accept OpenAI-style chat-completions messages, bearer authentication, and SSE for streaming. Verify this against XKiro's official documentation before enabling in production. Image attachments require a model that supports image input.

After setting the variables, redeploy the preview branch, test an authenticated text chat, confirm `_xenProvider.provider` is `xkiro`, then test fallback by disabling XKiro only in a controlled preview environment. Do not use the previously shared API key.
