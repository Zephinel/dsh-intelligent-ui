/**
 * Tests for the composer Intelligent UI control.
 *
 * Run: node --test test/client/toggle.test.mjs
 *
 * The pure command helpers import as TypeScript source (Node >= 22.18 strips
 * type annotations). The TSX component cannot be loaded that way, so this test
 * bundles it with the repo's existing esbuild devDependency — React stays
 * external and resolves from the repo's node_modules — then server-renders it
 * to assert the markup contract. No new dependencies.
 */
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  effectiveView,
  enableCommand,
  publishMode,
  readSyncedMode,
  resetSyncedMode,
  runCommand,
  sameView,
  startModeSync,
  styleCommand,
  subscribeSyncedMode,
} from '../../src/client/commands.ts'
import { createStyleCatalog } from '../../src/client/styles.ts'
import { translate, zh } from '../../src/shared/locales.ts'
import { bundleForNode } from '../support/bundle.mjs'
import {
  conversationSnapshot,
  inputSnapshot,
  sessionSnapshot,
  sessionsSnapshot,
  toggleInputActions,
  workspacesSnapshot,
} from '../support/toggle-harness.ts'

const root = join(import.meta.dirname, '..', '..')
const { module: { ToggleControl }, cleanup } = await bundleForNode({
  entry: join(root, 'src/client/ToggleControl.tsx'),
  tempDir: join(import.meta.dirname, '.tmp-toggle'),
  outfile: 'toggle-control.mjs',
  buildOptions: {
    external: ['react', 'react/jsx-runtime', 'react-dom', 'maplibre-gl', 'lucide-react', 'lucide-react/*', 'katex'],
    plugins: [{ name: 'stub-css', setup(api) {
      api.onResolve({ filter: /\.css$/ }, () => ({ path: 'css', namespace: 'stub-css' }))
      api.onLoad({ filter: /.*/, namespace: 'stub-css' }, () => ({ contents: '', loader: 'js' }))
    } }],
  },
})
after(cleanup)

/** One projection view with sensible defaults. */
const view = (overrides = {}) => ({
  sessionEnable: 'inherit',
  sessionStyle: 'inherit',
  globalEnabled: true,
  globalStyle: 'auto',
  enabled: true,
  style: 'auto',
  pending: false,
  ...overrides,
})

/**
 * Server-render the control for one projection view.
 * @param {import('../../src/shared/intelligent-ui.ts').IntelligentUIModeView | undefined} projection
 * @param {{
 *   session?: Record<string, unknown>,
 *   sessions?: Record<string, unknown>,
 *   conversation?: Record<string, unknown>,
 *   workspaces?: Record<string, unknown>,
 *   input?: unknown,
 *   inputActions?: unknown,
 *   composerBlock?: unknown,
 *   sessionId?: string,
 *   flip?: (scope: string) => Promise<string | null>,
 *   setStyle?: (style: string) => Promise<string | null>,
 *   t?: (key: string, params?: Record<string, string | number>) => string,
 * }} [options]
 * @returns {{ html: string, projectionKeys: string[] }}
 */
function render(projection, options = {}) {
  resetSyncedMode()
  const projectionKeys = []
  const session = sessionSnapshot(options.session)
  const sessions = options.sessions ?? sessionsSnapshot
  const conversation = options.conversation ?? conversationSnapshot
  const workspaces = workspacesSnapshot(options.workspaces)
  const input = 'input' in options ? options.input : inputSnapshot
  const inputActions = 'inputActions' in options ? options.inputActions : toggleInputActions
  const composerBlock = 'composerBlock' in options ? options.composerBlock : undefined
  const html = renderToStaticMarkup(createElement(ToggleControl, {
    useProjection: (key) => {
      projectionKeys.push(key)
      return projection
    },
    useSession: (selector) => selector(session),
    useSessions: (selector) => selector(sessions),
    useConversation: (selector) => selector(conversation),
    useWorkspaces: (selector) => selector(workspaces),
    useInput: (selector) => selector(input),
    inputActions,
    useComposerBlock: (selector) => selector(composerBlock),
    styles: createStyleCatalog(),
    sessionId: options.sessionId ?? 'session-1',
    flip: options.flip ?? (async () => null),
    setStyle: options.setStyle ?? (async () => null),
    t: options.t,
  }))
  return { html, projectionKeys }
}

test('an absent projection renders nothing (deployment without the switch)', () => {
  const { html, projectionKeys } = render(undefined)
  assert.equal(html, '')
  assert.deepEqual(projectionKeys, ['intelligent-ui'])
})

test('off renders the closed chip with its own command hint', () => {
  const { html } = render(view({ sessionEnable: 'off', globalEnabled: false, enabled: false }))
  assert.match(html, /data-dsh-iui-toggle="true"/)
  assert.match(html, /data-state="off"/)
  assert.match(html, /aria-label="Intelligent UI: off"/)
  assert.match(html, /aria-haspopup="menu"/)
  assert.match(html, /aria-expanded="false"/)
  assert.match(html, />UI: Off</)
  assert.match(html, /\/iui off/)
  assert.doesNotMatch(html, /role="menu"/)
  assert.doesNotMatch(html, /disabled=""/)
})

test('session scope labels the chip This session only and hints the session command', () => {
  const { html } = render(view({ sessionEnable: 'on' }))
  assert.match(html, /data-state="on"/)
  assert.match(html, /aria-label="Intelligent UI: this session only"/)
  assert.match(html, />UI: This session only</)
  assert.match(html, /\/iui on/)
  assert.doesNotMatch(html, /disabled=""/)
})

test('inherit labels the chip Follow global and shows the global state', () => {
  const { html } = render(view({ sessionEnable: 'inherit', globalEnabled: true }))
  assert.match(html, /data-state="inherit"/)
  assert.match(html, /aria-label="Intelligent UI: follow global \(Global is on\)"/)
  assert.match(html, />UI: Follow global · global on</)
  assert.match(html, /\/iui inherit/)
  assert.doesNotMatch(html, /disabled=""/)
})

test('inherit warns when the global switch is off', () => {
  const { html } = render(view({ sessionEnable: 'inherit', globalEnabled: false }))
  assert.match(html, /data-state="inherit"/)
  assert.match(html, /aria-label="Intelligent UI: follow global \(Global is off\)"/)
  assert.match(html, />UI: Follow global · global off</)
  assert.match(html, /Global is off/)
})

test('a Chinese locale seat translates the chip, aria label and tooltip', () => {
  const t = translate(zh)
  const { html } = render(view({ sessionEnable: 'on' }), { t })
  assert.match(html, /data-state="on"/)
  assert.match(html, /aria-label="智能 UI：仅本会话"/)
  assert.match(html, />UI：仅本会话</)
  assert.match(html, /title="智能 UI 在本会话开启（\/iui on） — 点击更改"/)
})

test('pending disables the chip and reports the pending state', () => {
  for (const sessionEnable of ['off', 'on', 'inherit']) {
    const { html } = render(view({ sessionEnable, pending: true }))
    assert.match(html, /data-state="pending"/)
    assert.match(html, /disabled=""/)
  }
})

test('a removed session disables the chip without changing its state', () => {
  const { html } = render(view({ sessionEnable: 'inherit' }), {
    session: sessionSnapshot({ removed: true }),
  })
  assert.match(html, /data-state="inherit"/)
  assert.match(html, />UI: Follow global · global on</)
  assert.match(html, /disabled=""/)
})

test('a raised composer block disables the chip without changing its state', () => {
  const { html } = render(view({ sessionEnable: 'inherit' }), {
    composerBlock: { reason: 'Read-only viewer' },
  })
  assert.match(html, /data-state="inherit"/)
  assert.match(html, />UI: Follow global · global on</)
  assert.match(html, /disabled=""/)
})

test('a missing live input disables the chip without changing its state', () => {
  for (const options of [{ input: undefined }, { inputActions: undefined }]) {
    const { html } = render(view({ sessionEnable: 'inherit' }), options)
    assert.match(html, /data-state="inherit"/)
    assert.match(html, />UI: Follow global · global on</)
    assert.match(html, /disabled=""/)
  }
})

test('a hero without a workspace binding disables the chip', () => {
  const { html } = render(view({ sessionEnable: 'inherit' }), {
    session: sessionSnapshot({ blank: true }),
    sessions: { byId: { 'session-1': { blank: true, cwd: '/workspace/gone' } } },
    workspaces: workspacesSnapshot({ items: [], phase: 'ready' }),
  })
  assert.match(html, /data-state="inherit"/)
  assert.match(html, /disabled=""/)
})

test('a hero keeps the chip enabled once a workspace is bound or still resolving', () => {
  for (const options of [
    {
      session: sessionSnapshot({ blank: true }),
      sessions: { byId: { 'session-1': { blank: true, cwd: '/workspace/demo' } } },
      workspaces: workspacesSnapshot({ items: [{ sessionIds: ['session-1'] }], phase: 'ready' }),
    },
    {
      session: sessionSnapshot({ blank: true }),
      sessions: { byId: { 'session-1': { blank: true, cwd: '/workspace/demo' } } },
      workspaces: workspacesSnapshot({ items: [], phase: 'pending' }),
    },
  ]) {
    const { html } = render(view({ sessionEnable: 'inherit' }), options)
    assert.match(html, /data-state="inherit"/)
    assert.doesNotMatch(html, /disabled=""/)
  }
})

test('an active session without a workspace stays enabled', () => {
  const { html } = render(view({ sessionEnable: 'inherit' }), {
    session: sessionSnapshot(),
    workspaces: workspacesSnapshot({ items: [], phase: 'ready' }),
  })
  assert.match(html, /data-state="inherit"/)
  assert.doesNotMatch(html, /disabled=""/)
})

test('the command helpers spell the host command for every value', () => {
  assert.equal(enableCommand('off'), '/iui off')
  assert.equal(enableCommand('on'), '/iui on')
  assert.equal(enableCommand('inherit'), '/iui inherit')
  assert.equal(styleCommand('auto'), '/iui style auto')
  assert.equal(styleCommand('card'), '/iui style card')
  assert.equal(styleCommand('article'), '/iui style article')
  assert.equal(styleCommand('inherit'), '/iui style inherit')
  assert.equal(styleCommand('cs_abcdef'), '/iui style cs_abcdef')
})

test('runCommand normalizes both failure channels', async () => {
  assert.equal(await runCommand(async () => null, 'on'), null)
  assert.equal(await runCommand(async () => 'permission denied (E_DENIED)', 'off'), 'permission denied (E_DENIED)')
  assert.equal(await runCommand(async () => { throw new Error('transport closed') }, 'inherit'), 'transport closed')
  assert.equal(await runCommand(async () => { throw 'nope' }, 'style card'), 'nope')
})


test('cross-tab views publish, subscribe, and stop overriding once cleared', () => {
  resetSyncedMode()
  startModeSync()
  const seen = []
  const unsubscribe = subscribeSyncedMode(() => seen.push(readSyncedMode()))
  const base = view()
  const optimistic = view({ sessionEnable: 'on', enabled: true })
  publishMode(optimistic, 'session-1', base)
  assert.deepEqual(readSyncedMode(), { sessionId: 'session-1', view: optimistic, base })
  assert.equal(seen.length, 1)
  assert.deepEqual(effectiveView(undefined, readSyncedMode(), 'session-1'), optimistic)
  assert.equal(effectiveView(undefined, readSyncedMode(), 'session-2'), undefined)
  unsubscribe()
  publishMode(view(), 'session-2', base)
  assert.equal(seen.length, 1, 'unsubscribed listeners stop receiving updates')
  resetSyncedMode()
  assert.equal(readSyncedMode(), undefined)
})

test('operation changes settle an optimistic mode view even when style and scope stay the same', () => {
  const base = { sessionEnable: 'on', sessionStyle: 'inherit', globalEnabled: false, globalStyle: 'auto', enabled: true, style: 'auto', pending: false, onDemand: null }
  const armed = { ...base, onDemand: { operationId: 'op-1', status: 'armed', clientInstanceId: 'tab-1', resultIds: [] } }
  assert.equal(sameView(base, armed), false)
  assert.equal(sameView(armed, { ...armed, onDemand: { ...armed.onDemand, status: 'running' } }), false)
  assert.equal(sameView(armed, { ...armed, onDemand: { ...armed.onDemand, resultIds: ['r-1'] } }), false)
  assert.equal(sameView(armed, { ...armed, pending: true, onDemand: { ...armed.onDemand, resultIds: [] } }), true)
})
