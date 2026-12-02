# AlgoLens — Setup

> Step 9. Every command below is checked against `package.json` and `vite.config.ts`.

## 1. Prerequisites
| Tool | Version | Check |
|---|---|---|
| Node.js | 18 or newer (20 LTS / 22 LTS recommended; built and tested on 22.x) | `node -v` |
| npm | 9 or newer (ships with Node) | `npm -v` |
| A modern browser | Chrome/Edge 111+, Firefox 113+, Safari 16.2+ (needs CSS `color-mix()`) | — |

No database, no Docker, no API keys.

## 2. Get the code and install
```bash
# from the unzipped folder (or after git clone)
cd algolens
npm install
```

## 3. Environment variables
None. There is deliberately no `.env.example`, because nothing reads environment variables. If you host under a
sub-path, the build already uses relative asset paths (`base: './'`), so no change is needed.

## 4. Database / migrations / seed
Not applicable. Seed data (sample graph, mazes, RFC 1071 words, CRC examples) ships in code — see DATABASE.md §5.

## 5. Run the dev server
```bash
npm run dev
```
Open the printed URL (default **http://localhost:5173/**). Edits reload instantly.

## 6. Tests and checks
```bash
npm test            # Vitest, 73 tests, ~6 s
npm run typecheck   # TypeScript strict mode, no output = OK
```

## 7. Production builds
```bash
npm run build          # → dist/           (index.html + hashed assets, for any static host)
npm run preview        # serve dist/ at http://localhost:4173/
npm run build:single   # → dist-single/index.html  (one self-contained file, opens from file://)
```

## 8. OS differences
| Topic | Windows | macOS / Linux |
|---|---|---|
| Install Node | Installer from nodejs.org or `nvm-windows` | `nvm install --lts` (recommended) or Homebrew / distro package |
| Shell | PowerShell or Command Prompt; commands above work unchanged | Terminal |
| Opening the single file | Double-click `dist-single\index.html` | `open dist-single/index.html` (macOS) / `xdg-open …` (Linux) |
| Quick-open shortcut | Ctrl + K | ⌘ + K on macOS, Ctrl + K on Linux |

## 9. Common errors and fixes
| # | Symptom | Cause | Fix |
|---|---|---|---|
| 1 | `SyntaxError: Unexpected token` or `crypto.getRandomValues is not a function` when starting Vite | Node older than 18 | Upgrade Node (`nvm install --lts && nvm use --lts`), then `npm install` again |
| 2 | `Port 5173 is in use` | Another dev server is running | Stop it, or run `npm run dev -- --port 5174` |
| 3 | `npm ERR! ERESOLVE unable to resolve dependency tree` | Old npm or a stale lockfile | Update npm (`npm i -g npm@latest`), delete `node_modules` and `package-lock.json`, run `npm install` |
| 4 | `EACCES: permission denied` during install (macOS/Linux) | Node installed system-wide with root-owned folders | Don't use `sudo`; install Node with `nvm` so npm writes to your home folder |
| 5 | PowerShell: `npm.ps1 cannot be loaded because running scripts is disabled` | Execution policy | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, or run the commands in Command Prompt |
| 6 | Blank page when double-clicking `dist/index.html` | Browsers block ES module scripts on `file://` | Use `npm run preview`, or open `dist-single/index.html` instead |
| 7 | `vitest: command not found` / `vite: not found` | Dev dependencies not installed | Run `npm install` in the project folder (not globally) |
| 8 | `npm run build` stops with TypeScript errors | The build runs `tsc --noEmit` first | Run `npm run typecheck` to see the exact file and line, fix, rebuild |
| 9 | Text appears in a system font | Offline, or `fonts.googleapis.com` is blocked | Nothing breaks; fonts load when online. The fallback stack is defined in `tokens.css` |
| 10 | Theme or speed resets after reload | Browser blocks `localStorage` (private window, strict settings) | Expected; preferences are optional. Allow site data to keep them |
| 11 | Colours look flat or missing in an old browser | `color-mix()` unsupported | Update the browser (see prerequisites) |
