# Verification — dsh-intelligent-ui docs

Run from the repo root. Current expected values are dated 2026-12-28; derive them from the commands, never copy them forward blindly.

## Guards

| Command | Expected (2026-12-28) | What it proves |
| --- | --- | --- |
| `npm run check` | typecheck `tsc --noEmit` (pass; `src/client` excluded because its DSH platform types are not local dependencies); build: `host lib/index.js 903.0 kB`, `client lib/client.js 4.21 MB (js 3.97 MB, css 249.2 kB)`, `page lib/standalone.js + lib/standalone.css 3.45 MB + 527.7 kB`; tests: 910 total = Host 329 + Client 541 + packaging 40; `check: 42/42` gallery programs plus `49/49` runtime component descriptions; `render-check: 42/42` plus free composition in light/dark; `contrast-check: colour contract OK`; `i18n-check: localized chrome OK (4 programs, zh + en fallback)`; `typography-check: 22/22`; `media-row-check: 17/17`; `pressable-select-check: 9/9`; `css-contract-check: 50/50`; `prop-contract-check: 63/63`; `nested-css-contract: 28/28 direct + 5/5 scoped`; `capture-token-contract: ok (23 alias tokens)`; `check:docs-facts` pack 71 files; non-build 3,911,833 bytes; `check:docs-install` ok (pinned @0.7.3 in 5 docs); `check:docs-links` ok; `check:pack-facts` ok (71 files; non-build unpacked 3,911,833 bytes); `check:release-notes` ok | Build artifacts, behavior, docs/consistency guards (facts, links and the packed manifest), renderer, i18n, typography and contract claims |
| `npm run check:docs-install` | `docs-install: ok (@zephinel/dsh-intelligent-ui@<version> in 5 docs)` | Every documented CLI install of this package pins `package.json` version; bare package names, stale pins and marketplace/Desktop current-version claims fail (pnpm 11/12 resolves bare latest to the previous mature version for 24h). Git/link/file installs are exempt; part of `npm run check` |
| `npm run check:published-install` | `published-install: ok (<pinned spec> from the published docs installed into a throwaway DSH_HOME)` | Post-publish proof that the **published tarball** ships pinned install commands: downloads/extracts the tarball, scans `README.md`, `README.en.md` and the shipped integration reference, fails on a bare/stale pin, then installs the pinned spec into a throwaway `DSH_HOME`. 0.7.0 failed because its frozen tarball still had bare commands; 0.7.1 and later releases must pass after publish |
| `npm run check:docs-links` | `docs-links: ok (… docs; … local links; … anchors; … repository links; clone URL ok)` | README/docs/Agent-Skill local links and anchors, README repository links, and the public clone URL; part of `npm run check` |
| `npm run check:pack-facts` | `pack-facts: ok (71 files; non-build unpacked 3,911,833 bytes)` | The packed file count and the non-build (`lib/` excluded) byte sum match `docs/current-facts.json` (build first; `--ignore-scripts`); catches README text edits and added/removed packed files without depending on npm/tar/gzip versions or the host esbuild output |
| `npm run check:release-notes` | `release-notes: ok (<version>; N highlight(s)[, M English])` | `release-notes/<version>.md` exists and its `## Highlights` has at least one bullet; an optional `<version>.en.md` must also have Highlights when present; run by `publish.yml` before `npm publish`; the update prompt reads the same tag-pinned file (English UIs prefer `.en.md`, falling back to the default) |
| `npm run pack:check` | 71 files; docs record the portable **non-build 3,911,833 bytes** via `check:pack-facts` — compressed and total unpacked sizes vary with the build/toolchain and are deliberately not quoted in docs; envelope/`files` claims still come from the command output; includes `README.md`, `README.en.md`, `assets/`, `skills/`, `locale/`, `licenses/` (docs and `CHANGELOG.md` excluded) | Packaging claims, shipped-file lists, screenshot assets |
| `node --test test/packaging/*.test.mjs` | 40 pass (doc-facts-guard 11 + guardrails 8 + install-script 3 + manifest 11 + references 7) | Package, README pair and changelog (including unique CHANGELOG bullets), screenshots, locale meta, catalog counts, prompt/Skill guardrails, decision policy, the `render_ui`/`edit_ui_blocks` contract rows, `SKILL.md` hard-rule references, the shipped file count, the renderer-README script coverage and the CI workflow contract (PR gate, browser suites, tag publishing, packaged-manifest and registry verification) |
| `node --test test/packaging/guardrails.test.mjs` | 8 pass | The prompt and Agent Skill keep the extension checkout read-only while answering, and the enabled-session decision policy stays single-sourced |
| `node --test test/packaging/references.test.mjs` | 7 pass | `references/components.md` names/counts and `SKILL.md` hard-rule counts/references against `vendor/spec.json`; `integration.md`'s tool-contract rows (`render_ui` + `edit_ui_blocks`) against the host schemas and its shipped file count against `package.json` `files` |
| `node --test test/host/*.test.mjs` | 329 pass (artifact-base, artifact-edit, artifact-revisions, artifact-structure, dsh04-route-registration, export-routes, layout, mode, on-demand, result-store, skill, style-routes, style-store, tool-schema, tool, update-routes, validation) | Tool contract, switch semantics, embedded skill, settings config, `@Each`-generated article validation and warning scope, edit-envelope capture/apply, multi-envelope batching and per-request selectors, requestId lineage meta, branch base validation/latest+1, `edit_ui_blocks` composition incl. temporary-style snapshots, nested CST edits and orderByParent hierarchical reconstruction, the authoritative program registry/idempotency ledger and deterministic structure-route validation/application (including cross-container move), nested additions validation/fragment ordering/insertion, `render_ui` temporary-style fallback rejection, arrangement normalization, the zero-model restore route (copying temporaryStyle), the revision registry/query route, the experimental document-mode prompt/validation/result-meta cases, the ordinary inline/deliverable prompt cases including dedicated document and on-demand prompts, and the npm update check (stable-version comparison, release-notes parsing and tags, default + English `?lang=en` URLs/caches and English→default fallback, silent failure, missing notes retry, unknown/prerelease current version, GET-only, default-auth contract; DSH 0.4 connection-shaped route registration with exact route count/duplicate detection and DELETE; session-only prompt gating) |
| `node --test test/client/*.test.mjs` | 541 pass (54 files: artifact-base, composer-seat, artifact-block-bundle, artifact-block-props, artifact-blocks, artifact-edit-auto-submit, artifact-edit-batch-order, artifact-edit-batch, artifact-edit-deep-structure, artifact-edit-reconcile, artifact-edit-remap, artifact-edit, artifact-style-switch, artifact-thumbnails, artifact-version-default, artifact-version, edit-tabs, export-data, export-html-plan, export-image-plan, export-image-targets, export-versions, followup-hide, image-location, image-source, diagnostics, inline-registration, intelligent-ui-identity, local-revisions, locales, nested-blocks, nested-performance, notice-copy, on-demand, panel-width, program-cst, programs, remix-icon-names, revision-fallbacks, runtime-state, settings, style-actions, style-snapshot, style-targets, style-template-exchange, style-theme, styles, theme-prop, to-assistant, toggle, update-prompt, update-prompt-controller, version-items, visual-viewport) | Client extractor (incl. block-edit revision cards and the recorded document presentation flag), switch control (incl. Chinese), dictionaries (incl. dead-key, EN/ZH text-fence, control-label quote and 1-vs-N plural checks), the composer notice copy split (lead + detail, zh/en), settings page (incl. image-export defaults, template import and the experimental document-mode switch), template codec/actions, export message/Turn lookup, follow-up hiding semantics, HTML-export theme resolution, image-frame geometry and single-file page assembly, block recognition/deterministic reorder, multi-draft store and chip labels, requestId/batch envelope parsing, deterministic refs/stale/probe, Turn-close reconciliation and failed-draft restore, branch mode, local revision cards/restore mapping, sessionStorage draft persistence/hydration/cleanup, cross-tab lease claim/takeover/expiry, temporary-style content-edit gating/snapshot serialization, nested CST-to-display mapping, CST structure operations/insertNode/cross-container moveNode, bundle splicing, runtime state, inline diagnostic classification/slot registration (`render_ui` + `edit_ui_blocks`), visual-viewport bounds, and the document-mode replay/meta path; composer-seat runs the real client apply and pins the switch to the additive `conversation.input.right` list instead of the official voice input's single activity seat |
| `npm run test:browser` | twelve suites (plus manual visual baselines under `test/browser/visual-baselines/`, no automated pixel diff): on-demand (114 assertions), style-panel, style-theme (five recorded answers incl. a chrome-less document answer with no card header), inline-ui (settled `openui` fence, streaming code block, invalid fallback, silent excess args, partial warning, localized/empty/fatal fallbacks, switch remount, and collapsed single root outline Card), anchored-overlay (visualViewport clamping for overlays and update prompt), image export (76 assertions incl. the follow-up-removal toggle), standalone interactive page, Article spacing, settings/template exchange/management (101 assertions), Artifact block editing and arrangement (945 checks), nested-edit-renderer (75 checks), and update-prompt (39 checks); Chrome required; run `npm run build` first | Browser behavior cited by docs |
| `npm run test:renderer` | `42/42` parse + `49/49` runtime component descriptions, `42/42` render, contrast OK, i18n 4 programs, typography 22/22, media-row 17/17, pressable-select 9/9, CSS contract 50/50, prop contract 63/63, nested-css-contract 28/28 direct + 5/5 scoped, capture-token contract 23 aliases (Chrome for the latter group) | Renderer behavior cited by docs |

## Screenshot reproduction

`npm run capture:readme` runs `capture-screenshots.mjs` (seven production-component fixtures at 2x: layout, settings, toggle, panel, armed hint, temporary result, dark temporary result), `capture-editor-screenshot.mjs` (editor captures in Chinese and English; the fixture itinerary/dashboard/quiz card captures are produced separately with `--card=<kind>` and are not part of this command) and `build-readme-bento.mjs` (five bento composites: overview-zh/en, components, controls, temporary), retaining 36 README assets, including the two committed real-session inline captures documented in `docs/screenshots/inline-ui.md`; the capture script itself only regenerates the deterministic component/menu fixtures. The `settings` fixture renders the real Plugin detail page (including the Experimental group), so recapture it with `node scripts/capture-screenshots.mjs settings` after a settings-page copy or grouping change. The generation composites (`intelligent-ui-readme-generation-zh/en.webp`) are composed by `build-readme-generation-bento.mjs` from the committed 2x captures of real DSH sessions (`assets/intelligent-ui-real-*.webp`, provenance in `docs/screenshots/real-generation.md`) and are deliberately not part of `capture:readme`. English and Chinese READMEs use language-matched overview, generation and editor captures; the remaining component captures are shared English-UI fixtures. `node scripts/capture-screenshots.mjs --dark --out-dir=/tmp/iui-r4-dark` checks all seven against fixed dark tokens without overwriting shipped light captures. Services are deterministic fakes; shell card glyphs use lucide stand-ins because DSH primitives are supplied by the live loader. The script also asserts that `DARK_THEME` defines every `--dsw-alias-*` token present in `THEME`; a missing `bg-module-platform` override previously produced a white-on-dark Temporary-style badge in the dark capture. These are component captures, not real-model DSH evidence.

## README and changelog structural checks

`npm run check:docs-links` automates the local-link/anchor, repository-link and clone-URL checks below; the shell snippets remain the manual checks for heading parity, language switchers and changelog wiring.

Anti-rot checks — run after any README edit (the contract is in `SKILL.md` § README index contract):

```sh
# The README pair is an index, not a manual: ~110-120 lines; >130 is drift
wc -l README.md README.en.md

# The documentation index stays document-level: 6 body rows per README
grep -c '^| \[' README.md README.en.md

# Long-form sections that belong in docs/ must not come back
! grep -qE '^## (核心能力|构建、测试与部署|上架与分发|常见问题|已知限制|致谢与第三方依赖)' README.md
! grep -qE '^## (Capabilities|Build, test and deploy|Publication and listing|FAQ|Known limitations|Credits and third-party dependencies)' README.en.md

# Required survivor lines: guarded verification counts, map-data attribution, precise CI wording
grep -q '893/893' README.md && grep -q '893/893' README.en.md && \
grep -q 'OpenMapTiles' README.md && grep -q 'OpenMapTiles' README.en.md && \
grep -q '纯文档改动只跑文档检查' README.md && echo 'README anti-rot OK'
```

```sh
# Same heading depth sequence in both languages
diff <(grep -E '^#{1,3} ' README.md | sed 's/[^#].*//') <(grep -E '^#{1,3} ' README.en.md | sed 's/[^#].*//')

# Every asset a README references exists
grep -oE 'assets/[A-Za-z0-9._-]+' README.md README.en.md | while IFS=: read -r _ img; do test -e "$img" || echo "DANGLING $img"; done

# The shipped set (36 files) and which README uses each asset are guarded by
# `test/packaging/manifest.test.mjs`: language-matched captures (inline/overview/generation/editing
# -zh and -en) belong to their own README, shared fixtures appear in both, and a README that
# points at a missing file fails.

# Language switchers exist
grep -q '\[English\](README.en.md)' README.md && grep -q '\[中文\](README.md)' README.en.md && echo 'switchers ok'

# Changelog is English-only, repo-only, linked from both READMEs, and carries an Unreleased section
test -f CHANGELOG.md || echo 'MISSING CHANGELOG.md'
grep -q 'CHANGELOG.md' README.md && grep -q 'CHANGELOG.md' README.en.md && echo 'changelog links ok'
grep -q '^## \[Unreleased\]' CHANGELOG.md && echo 'changelog section ok'

# Clone URL in the READMEs matches the configured remote (SSH/HTTPS normalized)
node --input-type=module <<'NODE'
import fs from 'node:fs'
import { execSync } from 'node:child_process'
const raw = execSync('git config --get remote.origin.url', { encoding: 'utf8' }).trim()
const url = raw
  .replace(/^git@github\.com:/, 'https://github.com/')
  .replace(/^ssh:\/\/git@github\.com\//, 'https://github.com/')
  .replace(/\.git$/, '')
let bad = 0
for (const readme of ['README.md', 'README.en.md']) {
  if (!fs.readFileSync(readme, 'utf8').includes(url)) {
    console.log('CLONE URL DRIFT', readme, 'expected', url)
    bad++
  }
}
console.log(bad ? 'clone URL mismatch' : 'clone URL ok')
if (bad) process.exitCode = 1
NODE
```

Local links and anchors (README pair, changelog, docs pairs, Agent Skill references, test/renderer README):

```sh
node --input-type=module <<'NODE'
import fs from 'node:fs'
import path from 'node:path'
const root = process.cwd()
const files = [
  'README.md', 'README.en.md', 'CHANGELOG.md', 'test/renderer/README.md', 'test/browser/README.md',
  'docs/usage.md', 'docs/usage.en.md',
  'docs/limitations.md', 'docs/limitations.en.md',
  'docs/architecture.md', 'docs/architecture.en.md',
  'docs/development.md', 'docs/development.en.md',
  'docs/verification.md', 'docs/verification.en.md',
  'skills/intelligent-ui/SKILL.md',
  ...fs.readdirSync('skills/intelligent-ui/references').map(f => `skills/intelligent-ui/references/${f}`),
]
const slug = (h) => h.replace(/`/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/\*\*|__/g, '').replace(/<[^>]+>/g, '').trim().toLowerCase()
  .replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-')
const anchors = new Map()
const anchorsOf = (file) => {
  const set = new Set()
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = /^#{1,6}\s+(.+)$/.exec(line)
    if (m) set.add(slug(m[1]))
  }
  return set
}
let broken = 0
for (const md of files) {
  for (const m of fs.readFileSync(md, 'utf8').matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    const raw = m[2]
    if (/^[a-z]+:/i.test(raw) || raw.startsWith('/')) continue
    const [target, anchor] = raw.split('#')
    const file = target === '' ? md : path.resolve(path.dirname(md), target)
    if (!fs.existsSync(file)) { console.log('MISSING FILE', md, '->', raw); broken++; continue }
    if (anchor) {
      if (!anchors.has(file)) anchors.set(file, anchorsOf(file))
      if (!anchors.get(file).has(decodeURIComponent(anchor).toLowerCase())) {
        console.log('MISSING ANCHOR', md, '->', raw); broken++
      }
    }
  }
}
console.log(broken ? `${broken} broken local link(s)` : 'local links ok')
if (broken) process.exitCode = 1
NODE
```

## Detailed docs checks

The five detailed doc pairs (`usage`, `limitations`, `architecture`, `development`, `verification`) are repo-only (not in `package.json` `files`); the READMEs link to them with absolute GitHub URLs so the links also work on npm.

```sh
# Docs pairs: same heading depth sequence and working language switcher
for base in usage limitations architecture development verification; do
  diff <(grep -E '^#{1,3} ' "docs/$base.md" | sed 's/[^#].*//') \
       <(grep -E '^#{1,3} ' "docs/$base.en.md" | sed 's/[^#].*//') || echo "heading drift: $base"
done
grep -q '\[English\](architecture.en.md)' docs/architecture.md && \
grep -q '\[中文\](architecture.md)' docs/architecture.en.md && echo 'doc switchers ok'

# README documentation links resolve to repo files (absolute GitHub URLs)
node --input-type=module <<'NODE'
import fs from 'node:fs'
const prefix = 'https://github.com/Zephinel/dsh-intelligent-ui/blob/main/'
let ok = 0, bad = 0
for (const readme of ['README.md', 'README.en.md']) {
  for (const m of fs.readFileSync(readme, 'utf8').matchAll(new RegExp(prefix.replaceAll('.', '\\.') + '([^)\\s]+)', 'g'))) {
    if (fs.existsSync(m[1])) ok++
    else { console.log('MISSING DOC LINK', readme, '->', m[1]); bad++ }
  }
}
console.log(`doc links: ${ok} ok, ${bad} broken`)
if (bad) process.exitCode = 1
NODE
```

## Updating counts after a test or packaging change

1. Run `npm run check` and `npm run pack:check`; read the real numbers. If a packed file changed (README/package.json/assets/skills/locale/licenses/patch/icon), refresh `nonBuildUnpackedBytes` from `npm run pack:check` too — `check:pack-facts` fails otherwise; the absolute packed/unpacked sizes stay as the local gate record.
2. Update the 已验证 / verification bullet in **both** `docs/verification.md` and `docs/verification.en.md`: Host / Client / packaging counts, renderer `42/42` pairs plus the contract checks (`media-row 17/17`, `pressable-select 9/9`, `CSS contract 50/50`, `prop contract 63/63`), typography `22/22`, i18n program count, pack file count and sizes.
3. If the change introduced a new test file or suite, keep the totals inside the same sentence and verify `npm test` totals match the sum.
4. Never adjust a count by arithmetic on a previous docs value.
5. Append the user-visible change to `CHANGELOG.md`; move `Unreleased` entries under the new version when publishing.
6. When a roadmap milestone from `docs/plans/artifact-edit-followups/README.md` or `docs/plans/artifact-edit-m3/README.md` lands, update its dated verification record and milestone status there; do not rewrite the historical `docs/verification*.md` entries.

## Examples and vocabulary

- Requirement: complete fenced programs (`root = …`) across `skills/intelligent-ui/references/*.md` must parse against the library. The 2026-10-20 audit parsed 15/15 and the 2026-10-22 audit parsed 16/16; if examples change, re-run that ad-hoc parse (bundle `src/lib/library.ts` with esbuild, `createParser(library.toJSONSchema())`, parse every fenced block that starts with `root =`). If it becomes routine, promote it to a renderer test.
- Vocabulary: `node --test test/packaging/references.test.mjs` is the guard for component/function/action names and counts. Update `references/components.md` and `SKILL.md` together with `vendor/spec.json` changes.

## Known expected non-bugs (do not "fix")

- `docs/verification.md` / `docs/verification.en.md` is a historical verification record; its past tense claims are not current-state claims.
- Dated milestone sections inside `docs/architecture*.md` (for example "验证：Node 628/628 … artifact-edit 519 checks") are historical snapshots like the verification record; only the newest 当前验证/Current verification line is a current claim. Do not rewrite the milestone lines.
- `docs/plans/artifact-edit-followups/README.md` and `docs/plans/artifact-edit-m3/README.md` are as-planned docs that also carry dated verification records (M1/M2 Phase 1 on 2026-11-04; M3-1a/M3-1b/M3-1c/M3-2/M3-3/M3-4 on 2026-11-05 M4-0–M4-5, B2-5, B2-6, B1-5, B2-8/9/10 and the editing-width user-feedback fix (M4 plan), including real-GUI evidence); they are not part of the historical verification docs and are expected to be updated as milestones land. The M3-1c reconciliation code/UI is covered by `test/client/artifact-edit-reconcile.test.mjs` and the artifact-edit browser suite; the real-model partial-success path is explicitly not GUI-validated.
- `CHANGELOG.md` is repo-only by design; its absence from `npm pack` (71 files) is expected, not a missing shipped file.
- Release planning is intentionally not part of the shipped READMEs; don't re-add a release checklist to public docs.
- `docs/` is excluded from npm `files`; the README links to it with absolute GitHub URLs so links work on npm. Don't switch to relative links unless docs are added to `files`.
- The repository and npm package are public; the README clone and GitHub Issues links are live. The stable version `0.7.3` is intentionally tagged `latest`.
- Host/Client version-skew passages quote old Host strings (`Usage: /iui [on|off]`, "already off for this session") on purpose.
- Screenshots under `assets/` include language-matched Chinese/English captures (`inline`, `overview`, `generation`, `editing`) plus shared English-UI component fixtures. A new live-session Chinese or English capture requires a real session.
- Model-facing English text (tool description, generation prompt, Agent Skill body) and the `/iui` Host replies / command-palette description are English by design.
- `npm run typecheck` is wired through `tsconfig.json` and `npm run check`; it excludes `src/client` because DSH platform packages are runtime-provided. Do not claim the browser half is type-checked.
- CI lives in `.github/workflows/ci.yml`: a `changes` job classifies the diff (only CHANGELOG/PRODUCT/docs/.agents are docs-only; the README pair is packed and takes the full gate); `verify` always runs (required-check-safe) and runs the full local gate for code changes or just docs-facts/docs-links for docs-only changes (the docs fast path does not re-pack); PR runs cancel superseded pushes while every main commit has its own concurrency group so it runs to completion; `browser` runs the twelve Chrome suites on main/manual dispatch only, split into an `artifact-edit` shard and an other-suites shard (artifact-edit dominates: ~58 s of ~78 s locally / 88 s of suites in the first real run; the suite has a known small flake probability, so CI gives each suite a 600 s per-attempt limit and up to three attempts, and the harness bounds every CDP command at 30 s); `verify` runs `check:pack-facts` inside the local gate (packed count + non-build bytes vs current-facts, no second prepare; absolute lib bytes differ between macOS and Linux, so only non-build bytes are compared); README edits are excluded from the docs-only fast path because the README pair is packed; `check:release` is not in CI yet (Linux runner behaviour unverified) and stays a local pre-release gate. `.github/workflows/publish.yml` remains the release workflow and publishes on `v*` tags via Trusted Publishing (OIDC + provenance); it now runs `npm run check`, `npm run pack:check`, requires a CHANGELOG section, reviewed `release-notes/<version>.md` highlights (`check:release-notes`; an English file is validated when present) and a `Release-Notes-Review: sha256=<hash>` approval in the tagged commit, then verifies the published registry version/dist-tag.
- Release verification: after pushing a `v*` tag, watch `gh run list --workflow=publish.yml`; the workflow now verifies the published registry version and `latest` dist-tag itself; the manual follow-ups are `npm run check:published-install` (the documented pin installs the release) and optionally `npm audit signatures` from a temporary install. See the release bullet in `docs/verification*.md`.
- `lib/` is gitignored; artifact sizes are build outputs and must come from a fresh `npm run check`.
- On a maintainer machine whose `git config remote.origin.url` uses an SSH host alias that resolves to GitHub (for example `git@<ssh-alias>:…` instead of `git@github.com:…`), the clone-URL check reports drift unless the host alias is normalized to `github.com` first; the READMEs still hold the public HTTPS clone URL.
- `references/components.md` has no generator script; it is hand-maintained against `vendor/spec.json` and guarded by tests.
- The local-link checker below treats Markdown image syntax inside inline code (for example `![alt](source)` or `![alt](路径)`) as a link and reports the pseudo-target as missing; these are false positives. Only entries without a leading `!` are real links.
- The README documentation-link checker below does not strip a trailing `#anchor` before `fs.existsSync`, so an anchored absolute link reports as missing; check the file part separately.
