# AlgoLens — MCP (AI tool access)

> Step 12. **The app itself uses no MCP servers** — it is a static site. This file covers optional tools for an AI
> assistant working *on* the codebase, configured with least privilege.

## Useful servers
| Server | Why | Access |
|---|---|---|
| Filesystem (scoped to this repo) | Read and edit source and docs | Read/write, **only** the `algolens/` folder |
| GitHub | Open PRs, read issues | Read by default; PR creation needs confirmation |
| Playwright / browser | Visual QA: screenshots at 375 / 1440 px, console-error sweep | Local dev server only (`http://localhost:5173`) |

## Example config (placeholders only — never commit real tokens)
```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/algolens"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": { "GITHUB_PERSONAL_ACCESS_TOKEN": "${GITHUB_TOKEN}" }
    }
  }
}
```

## Rules
- Read-only by default; writes limited to `src/`, root `*.md` and `docs/`.
- Blocked: deleting files outside `dist*/`, force-pushing, editing `package.json` dependencies without owner approval (AGENTS.md).
- Destructive actions (delete, force push, publish) always need explicit confirmation.

## Connection tests
- Filesystem: ask the assistant to list `src/algorithms` — expect 5 folders.
- GitHub: ask for the repository's open PRs — expect a list or "none".
- Browser: ask for a screenshot of `http://localhost:5173/#/sorting/merge-sort` with `npm run dev` running.

## Troubleshooting
| Problem | Fix |
|---|---|
| Server not listed | Restart the client after editing the config; check JSON syntax |
| `ENOENT` on start | Node/npx missing from PATH — install Node 18+ |
| 401 from GitHub | Token missing/expired; export `GITHUB_TOKEN` in the shell that launches the client |
