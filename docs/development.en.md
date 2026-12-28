# Development and deployment

[中文](development.md) | English

[← Back to README](../README.en.md)

This page expands the installation and development details summarised in the README.

## Installation

Requires DSH `^0.4.0-rc.1` (the `dsh` CLI, validated on 0.4.0-rc.1) and Node `^24.22.3 || >=26.13.1` (the DSH 0.4 runtime requirement). The browser half additionally requires a deployment that composes `@deepseek-ai/dsh-client-locale` and the theme service `@deepseek-ai/dsh-client-ui-theme` (both included by default in DSH Web 0.4.0; without either the switch and card do not mount, while the Host tool and prompt keep working).

Install the DSH CLI and confirm the tool versions (`package.json` `engines.dsh` requires DSH `^0.4.0-rc.1`; the repository has no Node `engines` or `.nvmrc` pin, so pick Node `^24.22.3 || >=26.13.1` yourself; the Host's Node 22 build target does not mean the whole toolchain was verified on Node 22. Git is only needed to get the source, and no minimum version is specified):

```bash
npm install -g @deepseek-ai/dsh
node --version   # v24.22.3+ or v26.13.1+
npm --version
dsh --version    # validated: 0.4.0-rc.1; inline UI uses the conversation.chat.markdown.fence slot
```

`dsh plugin` forwards to pnpm, so pnpm must be on PATH; without it DSH reports `pnpm was not found`.

Install the bundle from npm or GitHub (recommended):

```bash
# npm 0.7.3: inline UI and turn-tail cards (with editing, export and templates; pinned)
dsh plugin --profile web add @zephinel/dsh-intelligent-ui@0.7.3
# or follow the latest commits on GitHub main (needs the build toolchain)
dsh plugin --profile web add github:Zephinel/dsh-intelligent-ui
# Restart the DSH process that serves the Web UI (foreground `dsh web`: Ctrl+C, then run it again;
# DSH Desktop: quit and reopen the app; systemd/launchd: restart the corresponding service)
```

> The npm package name is **`@zephinel/dsh-intelligent-ui`**: the unscoped `dsh-intelligent-ui` is taken by another, unrelated project, so the package uses the `@zephinel` scope. GitHub installs are unaffected.

pnpm 11/12 enables a 24-hour `minimumReleaseAge` by default: a bare package name resolves to the previous mature version during a release day, so the npm command above pins the version and installs immediately. Follow `latest` with that delay in mind.

Both install sources provide only published or committed code; neither installs uncommitted changes from the current checkout. Before the first use of a profile, `dsh plugin --profile web list` shows and initializes it. A GitHub main install runs the `prepare` build from source; pnpm may ask you to allow build scripts on the first attempt, then retry. Desktop **Add plugin** also accepts a Git address: arrow → **Install a third-party plugin** → `github:Zephinel/dsh-intelligent-ui`.

On the Web side you can also install and enable it from the **Plugins** page. DSH Desktop installs the same bundle inside the app: **Plugins** in the sidebar → **Add plugin** (or the arrow → **Install a third-party plugin**) → enter the package name and version → **Install** → **Enable now**. The desktop profile is owned by the Electron app, so `dsh plugin --profile desktop` is rejected; if the **UI** control does not appear after enabling, quit and reopen Desktop. A mainland-China mirror can lag behind the official npm registry for a fresh release; switch the install source back to npm if the version is not found. With a bundle install the skill appears automatically along with the Host plugin and needs no separate installation.

### Local checkout (development)

When changing the extension itself, install from a local checkout. The extension has **no development server of its own** — it runs inside DSH. The loop is: build → install into the profile → restart DSH Web → open the URL it prints; the **UI** control on the right of the composer means it worked. There is no watch mode: rebuild with `npm run build` and restart.

```bash
npm install && npm run build
node scripts/install.mjs  # writes $DSH_HOME/profiles/web/cordis.patch.yml (automatic backup)
```

The page disconnects after the restart; reopen it with the newly printed URL. To uninstall:

```bash
node scripts/install.mjs --uninstall   # then restart the DSH Web process the same way
```

> On the old 0.2.2-rc.1 build, the host rebuilds the plugin tree after the patch file changes (Host tools appear immediately), but the browser-side plugin may stay on the old revision: **refreshing the page** usually fixes it; if it is still broken, restart.

### Two install modes and switching

Use the **dev row** (`scripts/install.mjs`) for local development and the **bundle install** (`dsh plugin add` or the plugin marketplace) for release validation and ordinary use. Both declare the same loader row id, so **do not install both in one profile**.

| Mode | What the profile holds | When to use it |
|---|---|---|
| Dev row | A marked insert block in `cordis.patch.yml` whose `name` points at the checkout's `lib/index.js` | Day-to-day code changes: rebuild, restart, done; nothing is copied |
| Bundle | Installed with `dsh plugin`; `name` is the package name and the code lives in the profile's `node_modules` copy | Release validation and regular use; reinstall to update |

Switch from a bundle install to the dev row:

```bash
dsh plugin --profile web remove @zephinel/dsh-intelligent-ui
# remove the old `- id: intelligent-ui` config row from cordis.patch.yml if it is still there
npm run build
node scripts/install.mjs   # writes only id + name (an insert block), no config
```

`install.mjs` does not write `config`. Add the previous settings as a **separate override row** after the marked block (rerunning install.mjs will not overwrite it):

```yaml
- id: intelligent-ui
  config:
    freeComposition: true
    globalEnabled: false
    answerStyle: auto
    exportBackground: "#ecfdf5"
    exportScale: 2x
    removeFollowUps: true
```

(Use the current values; these are all Host Config fields — the experimental `documentMode` switch defaults to off and is added only when needed; inline UI is the ordinary-answer default and has no separate switch. With `globalEnabled: false` enable the plugin per session with the **UI** switch in the composer. `install.mjs` replaces the template's empty `[]` with the insert block and writes `[]` back when uninstalling leaves no entries.)

Verify and roll back:

```bash
dsh --profile web --dump-config | grep -A12 'id: intelligent-ui'
# dev row: `name` starts with file:// and points at the checkout's lib/index.js, with config present
# bundle:  `name` is '@zephinel/dsh-intelligent-ui'
node scripts/install.mjs --uninstall   # remove the dev row before re-installing the bundle, then restart
```

`install.mjs` backs up the patch under `$DSH_HOME/backups/dsh-intelligent-ui-*` before writing.

The day-to-day loop depends on what changed:

```bash
# skills/intelligent-ui/SKILL.md only: just restart (the skill is read from the checkout at boot)
# prompt (scripts/generate-prompt.mjs), Host or Client: build first
npm run build
# then restart the process hosting the DSH Web UI
```

There is no watch mode; after rebuilding `lib/client.js` a page refresh may still get the old revision, so a restart is the reliable path (see the next section).

## Development

```bash
npm run build          # full build of prompt + host + client
npm run build:client   # rebuild the browser bundle only
npm run build:host     # rebuild the Host only
npm run typecheck      # tsc --noEmit; src/client is excluded because its runtime platform packages lack local types
npm test               # run the Host, Client and packaging Node tests after a build
npm run check          # typecheck + build + Host/Client/packaging tests + renderer + docs facts/links and packaged-manifest facts
npm run check:docs-links # README/docs/Agent-Skill local links, anchors, repository links and clone URL (already inside check)
npm run check:pack-facts # packed file count and non-build bytes match docs/current-facts.json (already inside check)
npm run pack:check     # npm pack --dry-run, checks the final published file list
npm run check:release  # pack → throwaway DSH_HOME install → check full packaged file hashes, mount, served bundle → uninstall (needs dsh + pnpm)
npm run test:browser   # 12 Chrome suites: on-demand, style panel, theme, inline UI, anchored-overlay, image export, standalone page, Article, settings, update-prompt, Artifact block editing and arrangement, nested edit-renderer
```

The five browser-based renderer checks inside `npm run check` (`typography`, `media-row`, `pressable-select`, `css-contract`, `prop-contract`) need a local Chrome; `nested-css-contract` is static and does not. Without Chrome those checks skip while the other tests still run. For a non-default Chrome location, set `CHROME_BIN` (it also applies to the browser suites).

- `scripts/build.mjs`: bundles the Host into an ESM with Node built-ins and `@deepseek-ai/schemastery` external (the latter backs the Plugin detail page Config schema); the Client becomes a CJS body plus a `window.__ModuleLoader__.load({ id, factory })` shell, with React/Cordis/DSH client platform packages injected by the loader, third-party libraries bundled privately, and CSS collected into a string that is injected when the plugin loads. It also builds the standalone page entry into `lib/standalone.js` / `lib/standalone.css` (KaTeX fonts inlined) for the interactive-page export.
- `scripts/generate-prompt.mjs`: rewrites the OpenUI Lang prompt generated upstream into a version invoked through `render_ui` / inline `openui` fences, maintaining the ordinary four-form inline/deliverable and document-mode prompt variants plus the layout/spacing contract (the renderer owns the page rhythm; the model does not add root gaps or manual blank blocks). The on-demand preamble lives in `src/host/index.ts` (`ON_DEMAND_TOOL_PREAMBLE` / `buildOnDemandPromptText`), not this script; rebuild after editing.
- `scripts/install.mjs`: profile install/uninstall for a local checkout (writes a marked patch block, with automatic backup).
- `scripts/release-check.mjs`: the pre-release package-level check. It extracts the `npm pack` artifact and compares every packed file with the checkout (every packed path must exist in the checkout, and `lib/`, `skills/`, `locale/` plus the bundle patch must hash-match it), then installs the tarball into a throwaway `$DSH_HOME` (booting Web on an isolated port) and verifies that the installed file set and hashes are byte-identical to the tarball, that the composed tree carries the loader row, that the boot graph and the actually served client bundle come from the installed package, and that uninstall removes the dependency, bundle row and directory. `npm pack` runs the repository's `prepare` build (rewriting the ignored `lib/`), but the script never reads or writes the user's profiles or the running service; the `dsh` CLI and pnpm must be on PATH.
- `scripts/capture-screenshots.mjs`: `node scripts/capture-screenshots.mjs` captures the component tour, UI menu/style panel, armed hint, temporary result (light/dark) and settings at 2x in Chrome. Fixed tokens, production components and fake projection/catalog/form services need no DSH; shell card glyphs use lucide stand-ins. `--dark --out-dir=/tmp/iui-dark` reruns all captures in dark mode in a separate directory; skips without Chrome. Never hand-edit images.
- `src/lib/**`: the port of the upstream component library and 59 library `@functions` (including the M4-1 `nestedEditLibrary` container HOC, the `nested-edit.css` direct-child selector compensation and the B2-6 `runtimeState`/`onRuntimeStateChange` forwarding); `src/lib/render.tsx` is the DSH wrapper (theme isolation, error boundary, `@ToAssistant` backfill), and `src/lib/i18n.tsx` gives renderer components their `t` seat plus the English fallback.
- `src/client/**`: DSH Slot registrations (the composer UI switch, the Plugin detail page `plugins.bundle.config` and the export entry in the message action strip), the turn-tail card, the `render_ui` / `edit_ui_blocks` process rows (one-line failure reason), the program extractor (including block-edit revision cards and `requestId`), export message/Turn lookup, the image-export pipeline (SnapDOM plus frame composition), interactive-page assembly (asset fetch + theme snapshot + inline HTML), and the `ctx.locale` dictionary registration; it also contains Artifact block editing and arrangement (multi-draft store, one active canvas plus the draft switcher, one composer chip per draft, edit view/Edit page panel/block popover, live order preview, background revision probe, per-envelope sent-message summary, Turn-close `requestId` reconciliation restoring failed drafts, branch mode for outdated revisions, `local-revisions.ts` zero-model local revision cards persisted in localStorage and rendered per Turn, `store.ts` sessionStorage draft persistence/lazy hydration, `tabs.ts` BroadcastChannel cross-tab soft leases, temporary-style content editing (snapshot travels with the request; order/global-only requests blocked), `nested.ts` CST-to-nested block mapping with the opt-in **Nested blocks** edit mode, the **Nested block order** same-parent reordering UI (`nestedOrder`, drag/keyboard/reset), arrangement-row duplicate/two-step delete/**Move to…** cross-container moves with local structural revision cards (kind structure), nested-group **Add block** model additions, and structure preview→diff modal confirmation.
- `src/standalone/**`: the standalone page entry and chrome (card title/collapse, `@ToAssistant` copy fallback, theme styles); `npm run build` emits `lib/standalone.*`, and the Host serves them on same-origin routes for the export flow.
- `src/shared/**`: Host/Client protocol constants (`intelligent-ui.ts`) and the bilingual UI dictionaries (`locales.ts`); Artifact block editing also defines its request envelope and shape checks (`artifact-edit.ts`, including `requestId`, `parseEditRequestTexts`, multi-card batch caps, and the B1 block/style discriminated envelope with its style serializer), block recognition/wrapping and deterministic reordering (`artifact-blocks.ts`), block-fragment slicing/splicing (`artifact-block-bundle.ts`), the base-registration contract and validation (`artifact-base.ts`, shared by the Host route and the client), the B2 structure-route target contract (`artifact-structure.ts` `targetStyle`/`sessionStyleScope` with single-intent validation), the M4 source CST/structure engine (`program-cst.ts`, including `insertNode` and cross-container `moveNode`), and the seven-container whitelist (`artifact-containers.ts`) here.
- `src/host/**`: tool registration (`render_ui` and the block-fragment tool `edit_ui_blocks`, selected by `editRequestId` / `requestId`+`artifactId` when several requests are pending; branch requests may target an older base), program validation, the system prompt section, the settings Config (`globalEnabled` / `answerStyle` / `freeComposition` / `documentMode` / `exportBackground` / `exportScale` / `removeFollowUps`), embedded skill registration, and (when `webServer` is available) the same-origin routes serving the interactive-page assets; `mode.ts` implements the global defaults + session overrides for the switch and style (persistence file, commands, projection, per-agent tool visibility, denying both tools when off); `artifact-revisions.ts` / `artifact-edit.ts` provide the revision registry, the authenticated query route and the POST zero-model restore route, plus the multi-envelope parser (`parseEditRequestTexts`), per-`requestId` pending map, branch validation, targetOrder validation, fragment composition and deterministic reordering controller, plus M4-2 `orderByParent` hierarchical validation and deepest-first rebuilding, the M4-3 authoritative program registry + idempotency ledger + `POST /api/intelligent-ui/artifact-structure` deterministic structure route, the M4-4 shared container whitelist with Section children-argument mapping, `artifact-base.ts` for the base-registration lifecycle plus the `resolveArtifactBase` boundary shared with the structure route, `artifact-revisions.ts` for the temporary-style result-snapshot boundary (recorded before the revision write) and history-source inference, plus `program-validation.ts` (shared program/Article validation moved out of index.ts) and the B2 structure-route `executeStyleSwitch` branch (Host-resolved durable targets, H1 base-style check, no-op/drop-snapshot rules, `styleSwitch` capability).
- `skills/intelligent-ui/**`: the Agent Skill shipped with the package.
- `vendor/`: upstream source (components/functions/generated artifacts) and licenses.

## Development tip: restart the Web service after renaming or rebuilding the client

The browser-side plugin module uses **`package.json`'s `name` as its `__ModuleLoader__` registration id**, while a running DSH Web host caches the client module graph and bundle snapshot by revision. While the service is running:

- you rename the package (for example switching between `dsh-intelligent-ui` / `@zephinel/dsh-intelligent-ui`), or
- you rebuild `lib/client.js` or `lib/standalone.*` (`npm run build` / the `prepare` hook of `npm pack` also rebuilds it; the Host routes cache assets per process)

afterwards **a page refresh alone may fetch the old revision**, and the page shows:

```
Failed to load plugins
… import failed: client-modules: … already executed without registering "<package name>";
… loaded without registering "<package name>" via __ModuleLoader__.load
```

The meaning is: the id actually registered by the loaded bundle does not match the row id in the browser's boot graph (the typical cause is the rename/rebuild above). In that case **restart the DSH process that serves the Web UI once** (for a foreground `dsh web`, press Ctrl+C and start it again; under launchd/systemd, restart the service; for DSH Desktop, quit and reopen) so the host recomputes the graph; a plain refresh does not fix it. The same applies after release when users upgrade the plugin or change configuration: refresh first, and restart only if the error persists.

The packaging test in `npm run check` verifies that the registration id in `lib/client.js` matches `name` in `package.json`, preventing the published artifact and the package name from drifting apart.

### Host/Client version mismatch (common during development)

The Host half loads only at **process start**; the browser half is re-fetched from the current `lib/client.js` by the module loader on **page refresh**. So refreshing without restarting can produce "new control + old Host":

- the new control sends `/iui on|off|inherit` or `/iui style …`, while the old Host only understands `on|off`, so a red `Usage: …` appears in the command line (the rendering of a command with `kind: 'error'`, not a crash);
- the old Host's success messages are also the old ones (for example "already off for this session").

When you see this mixed state, first **restart the DSH process that serves the Web UI** (then refresh the page) so both halves switch to the current build; `/iui on` then returns the normal success message. The same applies to plugin upgrades after release: after a bundle update the host must be restarted, not merely refreshed.

### Tool JSON Schema subset (activation failure triage)

DSH 0.2.2's `dsh-tools` accepts only `type` / `oneOf` / `properties` / `required` / `additionalProperties` / `items` / `enum` / `const` plus annotations (`description` / `title` / `default` / `examples`). `src/host/tool-schema.ts` validates the `render_ui` parameter and output schemas against the same subset before registering any tool, route or prompt section, so an invalid schema fails the whole plugin activation and names the offending keyword instead of leaving the prompt enabled with a missing tool. Put limits in `description` and enforce them in execute; `test/host/tool-schema.test.mjs` pins the subset and failure shape, while `test/host/tool.test.mjs` keeps guarding the actual parameter/output schemas. These errors surface only when the Host activates; restart the host after fixing.

### Hard requirement for new Host-side collaborative state

Any capability that adds new Host-side collaborative state (for example the authoritative program registry, or this round's base registration) must ship all four of the following together:

1. **State version**: persisted files and route bodies carry a schema version, and reading an old version either fails safely or migrates explicitly.
2. **Idempotent registration/migration path**: existing content must enter the authoritative state through one provenance-checked, write-once, replayable path; the design may not depend on the client resending everything, a manual script or a background job.
3. **Legacy-shape test**: fixtures are "a card rendered / a state file written before the capability existed", so the upgrade path is covered instead of only fresh data.
4. **Mixed-version degradation**: new client + old Host (or the reverse) has defined behavior: which UI copy and which non-authoritative path it degrades to when a route or field is missing, without blocking the main flow.

The counter-example is the old card before base registration: the same card failed differently across structure operations, revision history and restore. Reference implementation: `src/shared/artifact-base.ts` (shared contract and validation), `src/host/artifact-base.ts` (registration lifecycle and base resolve boundary), `src/client/artifact-edit/artifact-base.ts` (single-flight ensure and old-Host capability cache).

## Continuous integration (CI)

Two GitHub Actions workflows (GitHub-hosted `ubuntu-latest`, Node 24; Chrome comes from the runner and each job resolves its path and fails loudly if it is missing, so the typography check cannot silently skip):

- [`ci.yml`](../.github/workflows/ci.yml): a `changes` job classifies the diff first; the `verify` job **always runs on PRs and main pushes** (so a required status check is never skipped by path filters): full changes run `npm run check` (typecheck/build/Node/renderer/docs-facts/docs-links/pack-facts) and the generated-file check, while CHANGELOG/PRODUCT/docs/.agents-only changes run just `check:docs-facts` + `check:docs-links` (seconds); the README pair is packed content, so README edits take the full gate, where `check:pack-facts` validates the packed bytes. The `browser` job runs the twelve Chrome suites only on main pushes/manual dispatch, split into two shards: `artifact-edit` alone (locally ~58 of the ~78 seconds the whole suite needs) and the other eleven suites. The first real CI run measured 88 s of suites in one job; after sharding the wall time is set by the longest shard. It is not a PR gate (the suite has a known small flake probability). In CI each suite has a 600 s per-attempt limit and up to three attempts (the job fails only when all fail); the harness also bounds every CDP command at 30 s so a wedged Chrome fails fast instead of holding the job.
- Concurrency: PRs share one group with `cancel-in-progress`, so only the latest push runs; on main every commit gets its own group (including the SHA), so each main commit runs to completion — a release branch must not skip gates.
- Caches: only the `actions/setup-node` npm cache (keyed by the lockfile); `lib/` is an ignored build artifact that rebuilds in ~0.8 s, so it is not cached.
- [`publish.yml`](../.github/workflows/publish.yml): triggered by `v*` tags, see [Releasing (Trusted Publishing)](#releasing-trusted-publishing).

`npm run check:release` (pack → install into a throwaway `DSH_HOME` → serve → uninstall) is not wired into CI yet: its Linux runner behaviour still needs a spike, so it remains a **local pre-release gate** — do not release from a machine that has not run it. Branch protection (required `verify` status check) and the `v*` tag restriction are GitHub repository settings the maintainer enables, not code. First measured run: **118 s** wall (verify 51 s, single browser job 102 s with 88 s of suites); after sharding and de-duplication full runs are **80–93 s** (verify 47–51 s, artifact-edit shard 68–79 s, other-suites shard 40–58 s, runner variance; the final run `363324d` took **81 s**); the docs-only push took **34 s** before and **21 s** after the classification fetch was narrowed to the diff base (changes + docs fast gate; browser and npm ci are skipped).

## Pre-release checks

Run these in order before publishing:

```bash
npm run check          # typecheck, build, Node/renderer tests, docs-facts and check:docs-install
npm run check:release  # install the packed artifact into a throwaway DSH_HOME and check full file hashes, mount, client bundle and uninstall
npm run check:release-notes   # preview the release-notes gate
node scripts/release-notes-approval.mjs --verify --message "$(git show -s --format=%B HEAD)"  # release commit carries the approval hash (before the tag)
npm run pack:check     # confirm the final published file list
git diff --check
```

`check:release` needs the `dsh` CLI and pnpm on PATH; `npm pack` first runs the repository build (writing only the ignored `lib/`), and the script boots its own isolated instance, so it never reads or writes the current profile or the running service. Publishing itself is triggered by a `v*` tag through [publish.yml](../.github/workflows/publish.yml) (Trusted Publishing, OIDC and provenance); details are in the next section.

## Layout (release-related)

| Path | Purpose |
|---|---|
| `lib/index.js` / `lib/client.js` / `lib/standalone.js` / `lib/standalone.css` | build artifacts published to npm; the last two are the standalone renderer assets for interactive-page export |
| `cordis.patch.yml` | DSH bundle patch (inserts the `intelligent-ui` row) |
| `.github/workflows/publish.yml` | tag-triggered release workflow (Trusted Publishing / OIDC + provenance); not shipped in the npm package |
| `locale/en.json` / `locale/zh.json` | display name and description for the plugin marketplace/plugin detail page; `meta.detail` names the concise detail guide (`locale/detail.*.md`), falling back to the README when absent |
| `src/shared/locales.ts` | bilingual UI dictionaries (`ctx.locale` registration and the renderer's English fallback) |
| `README.md` / `README.en.md` | Chinese / English docs, linked to each other at the top |
| `docs/` | detailed docs (usage, limitations, architecture, development, verification); not shipped in the npm package |
| `CHANGELOG.md` | release changelog (English, historical, append-only); not shipped in the npm package |
| `assets/` | README screenshots: bilingual inline UI, overview, real-session generation and editor captures, plus component tour, controls, on-demand and settings captures (WebP + PNG) |
| `screenshots.json` | curated screenshots for community markets, with paths relative to the repository root; not shipped in the npm package |
| `icon.svg` | plugin card icon |
| `skills/intelligent-ui/` | the embedded Agent Skill that also ships with the package |
| `licenses/` | full text of third-party licenses (Open Intelligent UI, OpenUI, lucide, Remix Icon, KaTeX, MapLibre, zod, SnapDOM, React) |
| `LICENSE` / `NOTICE` | this project's MIT license and third-party attribution notices |

## Releasing (Trusted Publishing)

Releases run in GitHub Actions; no npm token is stored in the repository or CI.

**One-time setup** (package owner, requires npm account 2FA) — either:

```bash
npm login
npm trust github @zephinel/dsh-intelligent-ui --file publish.yml \
  --repo Zephinel/dsh-intelligent-ui --allow-publish --yes
```

or npmjs.com → the package → Settings → Trusted Publishing → GitHub Actions, with repository `Zephinel/dsh-intelligent-ui` and workflow `publish.yml`.

**Publishing a version**:

1. Update the version in `package.json` / `package-lock.json`, `CHANGELOG.md`, the README status and version pins, and the matching docs;
2. write and human-review `release-notes/<version>.md` (required) plus an optional `release-notes/<version>.en.md` for English UIs (the Host falls back to the default file when it is missing); `## Highlights` with at least one bullet, format in `release-notes/README.md`; `npm run check:release-notes` previews the gate locally; after approval run `node scripts/release-notes-approval.mjs` and put the printed `Release-Notes-Review: sha256=<hash>` line in the release commit body (`publish.yml` refuses a missing or mismatched approval);
3. run `npm run check`;
4. commit and push `main`;
5. before tagging, launch an **independent subagent** for read-only verification (operation and verification are separate; checklist and prompt in `.agents/skills/release-iui/references/independent-verification.md`). It verifies the **release commit tree** (`git show <sha>:README.md`, `git show <sha>:skills/intelligent-ui/references/integration.md`), not a later HEAD on main. Only PASS proceeds; fix and re-verify after FAIL/CONDITIONAL;
6. create and push an annotated tag that matches the version (`main` was pushed in step 4), with the verification verdict in the tag message:

```bash
git tag -a v<version> -m "<version> — <UTC date>" -m "Release-Verification: PASS (<verifier>)"
git push origin v<version>
```

`publish.yml` rejects a tag whose message has no `Release-Verification: PASS` record; the line is a process record, not cryptographic proof of independence.

7. create a GitHub Release page titled `<version> — YYYY-MM-DD` (for example `0.7.3 — 2026-12-28`) with a short summary (its body can reuse the highlights from `release-notes/<version>.md`). npm publish is triggered by the tag; the Release page is created separately. After publish, a **fresh** independent subagent verifies the registry, tag, Release, tag-pinned notes and `npm run check:published-install` (which downloads the published tarball and scans the README pair and shipped integration install commands), and its verdict is recorded.

> The main agent performs the release operations; an independent subagent performs verification. The main agent must not substitute its own results for the verifier's PASS, and must not tag or announce before that PASS.

`.github/workflows/publish.yml` rejects a tag that does not match `package.json`, runs `npm run check` and `npm run pack:check`, requires a `CHANGELOG.md` section for the version, reviewed `## Highlights` in `release-notes/<version>.md` (`npm run check:release-notes`), a `Release-Notes-Review: sha256=<hash>` approval in the tagged commit that matches the notes content, and a `Release-Verification: PASS` record in the tag message, then publishes with OIDC + `--provenance`; no `NODE_AUTH_TOKEN` is needed. The job afterwards verifies the published registry version and `latest` dist-tag by polling the registry endpoints directly for up to ten minutes to cover propagation delay. `npm run check:release` is not wired into the publish workflow yet (Linux runner behaviour unverified); run it locally before releasing.

> Version convention: production releases use stable semver (for example `0.7.3`, tag `v0.7.3`), and the GitHub Release title carries the date; CHANGELOG section dates and GitHub Release titles use the **UTC publish date** (only the historical `0.1.0-26-10-21` suffix kept the local date, an exception). Historical versions used `<semver>-YY-MM-DD` (for example `0.3.0-26-10-22`); that suffix is a semver prerelease and was only used for those prerelease builds. The early `0.0.0-stage` (npm staging publish) and `0.1.0-26-10-20` were published before the tag/GitHub Release flow existed and have no tag or Release; every other published version has both.

> The old direct-publish granular token flow is removed in January 2027; this pipeline does not depend on a long-lived token.

## Community marketplace maintenance

Once listed, continue developing and releasing through the workflow above. Each new version does not need a new listing request.

- **Listing locations**: the extension is published to npm and GitHub (DSH has no built-in official plugin marketplace; Discover only reads user-added index sources). Each market index reads the npm versions when it rebuilds, so it may still show the previous release until then:
  - **npm package**: [`@zephinel/dsh-intelligent-ui`](https://www.npmjs.com/package/@zephinel/dsh-intelligent-ui); **GitHub repository**: [Zephinel/dsh-intelligent-ui](https://github.com/Zephinel/dsh-intelligent-ui) (topics: `dsh-plugin`, `dsh-bundle`, `deepseek-harness`, `intelligent-ui`, `agent-skills`).
  - **awesome-dsh-plugin / dsh-market**: [awesome entry](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/data/plugins/Zephinel__dsh-intelligent-ui.yml) · [listing page](https://awesome-dsh-plugin.com/p/Zephinel/dsh-intelligent-ui/); dsh-market's catalog comes from awesome and syncs with it.
  - **Open Plugin Market**: [index entry](https://dshopen.org/plugins/@zephinel/dsh-intelligent-ui/) ([dshopen.org](https://dshopen.org/)).
  - **bradeGithub/DSH-Plugins-Marketplace**: [repository](https://github.com/bradeGithub/DSH-Plugins-Marketplace), auto-indexed from the GitHub `dsh-plugin` topic.
- **Version updates**: publish production releases to npm's `latest` tag and confirm it with `npm view @zephinel/dsh-intelligent-ui dist-tags`. awesome / dsh-market automatically associates the npm package that points to this repository; the Open Plugin Market entry takes the npm version when its index rebuilds. Each market refreshes on its own build schedule and shows the previous release until then. Do not write a market's "current version" into docs; state the refresh policy and point users to the pinned install command or GitHub main for immediate use. Keep the npm package's `repository` pointing here and retain the GitHub `dsh-plugin` topic for automatic discovery. [awesome listing rules](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md#npm-package--npm-包optional--可选) · [Open Plugin Market maintenance rules](https://github.com/polang233/dsh-plugin-index/blob/main/.github/CONTRIBUTING.md)
- **Screenshots**: update this repository's `screenshots.json` and the corresponding images, then push to the default branch. Keep 1-8 screenshots with valid repository-relative paths. Markets pick them up in a later build; no separate market PR or npm release is needed just to update marketplace screenshots. [Screenshot rules](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md#screenshots--截图optional-recommended--可选推荐)
- **Listing corrections**: update the relevant market entry when the package name, repository URL or category changes, or the description becomes outdated. For awesome, edit only `data/plugins/Zephinel__dsh-intelligent-ui.yml`; for Open Plugin Market, add details to the original [listing request](https://github.com/polang233/dsh-plugin-index/issues/40) or submit a correction request.
