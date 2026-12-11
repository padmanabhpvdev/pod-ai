When an **OpenCode free model** hits `FreeUsageLimitError` (per-network quota for the day/period, resets after a few hours), PodAI **automatically retries your message on other keyless models** — starting with Pollinations (GPT-6 Luna) — instead of showing an error. Every provider/model in the picker runs without local proxy; keyless means no API key, no login, nothing to configure.

**You only see an error if every keyless model can't answer right now** (quota, rate-limit, or connection). Next steps shown in-app: retry in a few minutes, or add any provider's key in Settings (most have a free tier).

**Local dev note:** open the app at `http://127.0.0.1:5173`, not `localhost`, so Pollinations isn't bot-checked. (Pollinations only checks the literal `localhost` origin; `127.0.0.1` and deployed sites are never challenged.)
