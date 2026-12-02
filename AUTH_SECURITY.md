# AlgoLens — Auth & Security

> Step 11. Follows the OWASP Top 10 where it applies to a static, client-only app.

## 1. Authentication — not used in the MVP
AlgoLens has no accounts, no server and no personal data (PRD §3 non-goals), so there is nothing to log in to.
Adding auth would add attack surface without user value.

**If V2 adds accounts** (e.g. saved inputs): use a hosted provider (Clerk / Auth0 / Supabase Auth) rather than
hand-rolled auth; short-lived access token (15 min) in memory + rotating refresh token in an `HttpOnly; Secure;
SameSite=Lax` cookie; Argon2id or bcrypt (cost ≥ 12) for any stored password; email reset links valid 30 min, single
use. Revisit this file before writing any of it.

## 2. Roles and permissions
| Role | Can |
|---|---|
| Anonymous visitor (only role) | Use every visualizer, edit inputs locally, store theme/speed in their own browser |

## 3. Threats that do apply, and the controls in place
| Risk | Control | Why |
|---|---|---|
| XSS (OWASP A03) | All text rendered through React (auto-escaped); no `dangerouslySetInnerHTML`, `innerHTML` or `eval` anywhere | User input (arrays, bits, text) can never become markup |
| Malformed input / DoS by huge input | Every input validated before a trace is built (DATABASE.md §3): size caps, integer ranges, bit-string regexes | Bounded traces keep memory and CPU predictable |
| Supply chain (A06) | 2 runtime deps (react, react-dom), 6 dev deps, versions pinned exactly; run `npm audit` before release | Small, pinned surface |
| Storage misuse | `localStorage` holds only two validated preference values, read through `core/storage.ts` with try/catch | Nothing sensitive stored; corrupt values are ignored |
| Clickjacking | Host with `Content-Security-Policy: frame-ancestors 'self'` (or `X-Frame-Options: SAMEORIGIN`) unless embedding is wanted | No sensitive actions exist, but this is the safe default |
| Third-party requests | Only Google Fonts (CSS + font files). No analytics, no trackers | Minimal data leaves the browser |

**CORS / CSRF / rate limiting**: not applicable (no API, no cookies, no state-changing requests).

## 4. Recommended response headers (static host)
```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'
Referrer-Policy: strict-origin-when-cross-origin
X-Content-Type-Options: nosniff
Permissions-Policy: camera=(), microphone=(), geolocation=()
```
The inline theme bootstrap in `index.html` needs either a hash in `script-src` or moving it to a file if you enforce
this CSP. The single-file build inlines all scripts, so use it only where a strict CSP is not required.

## 5. Secrets
None exist. Never commit `.env` files; `.gitignore` excludes build output and `node_modules`.

## 6. Pre-launch checklist
- [x] No `dangerouslySetInnerHTML` / `innerHTML` / `eval` in `src/` (`grep -rn "dangerouslySetInnerHTML\|innerHTML\|eval(" src` → empty)
- [x] Every user input validated with a clear message
- [x] Dependencies pinned
- [ ] `npm audit --omit=dev` clean at release time
- [ ] Security headers configured on the chosen host
