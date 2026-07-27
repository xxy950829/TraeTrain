# AGENTS.md

This file provides guidance to Qoder (qoder.com) when working with code in this repository.

## Project Overview

Trae Skin (package name `trae-skin`): a zero-intrusion, reversible skinning tool for the **Trae Work** Electron app (`TRAE SOLO CN.exe`). It never modifies the app's files — it launches Trae Work with `--remote-debugging-port` and injects a `<style>` tag into the workbench page via Chrome DevTools Protocol (CDP). Runtime: TypeScript executed directly with `ts-node` for dev commands; the double-click shortcut path (`TraeSkin.bat` → bundled `bin\node.exe` → `dist/launcher.js`) runs the compiled output and requires `npm run build` after any src change.

## Commands

```
npm run launch            # Kill any running Trae Work, relaunch it with CDP, inject skin, start tray + web panel
npm run build             # tsc + copy src/ui/web static assets to dist/ — REQUIRED for the double-click shortcut to pick up changes
npm run panel             # Attach to an already-running CDP-enabled Trae Work; start web panel + tray
npm run list              # List skins in ~/.trae-skin/skins (builtin + imported)
npm run switch -- <id>    # Apply skin by id (requires running Trae Work with CDP)
npm run restore           # Remove injected CSS, revert to original look
npm run typecheck         # tsc --noEmit (the only lint-like check; no ESLint configured)
npm run test              # ts-node scripts/test-logic.ts — pure logic tests, no CDP/Trae Work needed
```

- Tests are a hand-rolled `ok()/okAsync()` assert harness in `scripts/test-logic.ts` printing ✓/✗; there is no test framework, so a "single test" is run by editing/commenting in that file.
- `scripts/` also contains ad-hoc e2e/CDP debugging scripts (`test-e2e-*.ts`, `inspect-dom*.js`, `screenshot.js`, etc.) run via `npx ts-node scripts/<file>.ts` — they require a live Trae Work with CDP.
- Windows-only in practice: launcher uses `tasklist`/`taskkill`; end users start via the desktop shortcut (`安装桌面快捷方式.bat` / `create-shortcut.vbs` creates it) → `TraeSkin.vbs` (hidden) → `TraeSkin.bat` → `bin\node.exe dist\launcher.js`.

## Architecture

Two entry points, shared core:

- **`src/launcher.ts`** (`npm run launch`): kills existing `TRAE SOLO CN.exe` (single-instance app would otherwise forward and exit), spawns it with a free CDP port from `CDP_PORT_CANDIDATES`, waits for CDP ready, re-applies the last skin from config, starts web panel + tray, auto-opens the panel in a browser. Critically deletes `ELECTRON_RUN_AS_NODE` from the child env (otherwise Trae Work degrades to a plain Node process and exits with code 9).
- **`src/main.ts`** (`npm run start/list/switch/restore/panel`): CLI that attaches to an already-running CDP port (probes candidates via `/json/version`).

Core pipeline (`src/core/`):
1. `SkinManager` — orchestrator. `bootstrap()` ensures `~/.trae-skin/` dirs, copies repo `builtin-skins/` into it, loads config. `applySkin()` = generate CSS → inject via CDP → apply editor theme → persist `currentSkinId`.
2. `skinGenerator.ts` — turns a `skin.json` (`SkinConfig`) into one CSS string. Contains the DOM knowledge of Trae Work's "solo-lite" shell: `REGION_SELECTORS` maps regions (`global`, `main-panel`, `sidebar`, `chat-panel`, `main-area`, …) to selectors like `#solo-lite-root`, `.solo-lite-chat-panel-container`. Enforces hard caps (region mask opacity ≤ 0.1, blur forced to 0) and emits a broad "punch-through" rule forcing descendant containers to `background: transparent !important` so the wallpaper shows through.
3. `CdpEngine` — connects via `chrome-remote-interface` to the workbench page target (picked by `WORKBENCH_URL_KEYWORDS`), injects/removes a `<style id="trae-skin-shell-css">` through `Runtime.evaluate`. `disconnect()` removes injected CSS (reversibility guarantee).
4. `ThemeEngine` — best-effort VS Code color theme switch through the page; degrades gracefully to shell-only skin if no VS Code API is exposed.

UI (`src/ui/`): `webServer.ts` is an Express panel (default port 9224) serving static `src/ui/web/` plus a small JSON API (`/api/skins`, `/api/skins/:id/preview`, `/api/apply`, `/api/restore`); `tray.ts` provides a systray2 menu. Both call back into the same `SkinManager` instance.

Skins: each is a directory with `skin.json` (schema in `src/models/skin.ts`) + `assets/` images; images are inlined as data URIs (compressed with sharp if oversized, see `src/utils/base64Utils.ts`). All ports/paths/timeouts live in `src/models/constants.ts` (including the hardcoded default Trae Work exe path, overridable via `~/.trae-skin/config.json`).

## Gotchas

- **Runtime skin data lives in `~/.trae-skin/skins/`, not the repo.** `ensureBuiltinSkinsCopied()` only copies skins that are *missing* there — editing `builtin-skins/*/skin.json` in the repo has no effect for an existing install until the corresponding folder under `~/.trae-skin/skins/builtin/` is deleted or updated manually.
- `npm run launch` intentionally force-kills the running Trae Work process; this is expected behavior, not a bug.
- **The double-click shortcut runs `dist/`, not `src/`.** Any change under `src/` (including `src/ui/web` static files) is invisible to shortcut users until `npm run build` is run.
- CSS injection targets one page target; selectors in `skinGenerator.ts` are tightly coupled to Trae Work's solo-lite DOM class names — verify against the live DOM (see `scripts/inspect-dom*.js`) before changing them.
- Code comments and console/CLI output are in Chinese; keep that convention.
