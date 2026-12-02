# AlgoLens — Integrations

> Step 13. **The MVP has no third-party integrations** other than Google Fonts (a stylesheet link, no SDK). No payments,
> AI, storage or email services are needed by any PRD feature.

## Candidates for V2 (not built)
| Integration | Why | How it would plug in |
|---|---|---|
| Privacy-friendly analytics (Plausible / Umami) | See which algorithms students open most | One `<script>` tag behind a `src/services/analytics.ts` wrapper exposing `track(event)`; no-op if blocked |
| Error monitoring (Sentry) | Catch runtime errors from real browsers | `src/services/monitoring.ts` wrapper called from the error boundary; DSN in `VITE_SENTRY_DSN` (public DSN, not a secret) |
| Self-hosted fonts (@fontsource) | Full offline use of the single-file build | Replace the Google Fonts link; adds ~180 KB to the single file |

## Rules if any are added
- Each behind a small swappable module in `src/services/`; components never import a vendor SDK directly.
- Must fail silently (ad blockers, offline) — the app keeps working without them.
- Document env vars here and in README; update AUTH_SECURITY.md (CSP) and SETUP.md.
- Test against the vendor's sandbox/test project before production keys.
- Respect cost and rate limits; analytics must not collect personal data.
