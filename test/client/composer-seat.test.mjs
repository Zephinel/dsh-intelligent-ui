/**
 * Composer seat registration.
 *
 * DSH declares `conversation.input.activity` as a single seat, which the
 * official voice-input bundle fills. The Intelligent UI switch is an additive
 * control, so it must live in the list seat `conversation.input.right` with
 * its own list id. This test runs the real client `apply` against a recording
 * slot service, so a registration drift fails without booting the shell.
 */
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { join } from 'node:path'
import { bundleForNode } from '../support/bundle.mjs'

const root = join(import.meta.dirname, '..', '..')
const { module: { apply }, cleanup } = await bundleForNode({
  entry: join(root, 'src/client/index.tsx'),
  tempDir: join(import.meta.dirname, '.tmp-composer-seat'),
  outfile: 'client-entry.mjs',
  buildOptions: {
    packages: 'external',
    loader: { '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.woff': 'dataurl', '.woff2': 'dataurl' },
    plugins: [{
      name: 'stub-platform-assets',
      setup(api) {
        api.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives\/client$/ }, () => ({ path: 'platform', namespace: 'stub' }))
        api.onResolve({ filter: /\.css$/ }, () => ({ path: 'css', namespace: 'stub' }))
        api.onLoad({ filter: /.*/, namespace: 'stub' }, args => ({
          contents: args.path === 'platform' ? 'export const DisclosureRow = () => null\nexport const ReferenceChip = () => null\n' : '',
          loader: 'js',
        }))
      },
    }],
  },
})

after(cleanup)

test('the composer toggle takes the additive right-control list seat, not the single activity seat', () => {
  const registrations = []
  const composerBlock = { getSnapshot: () => undefined, subscribe: () => () => {} }
  let blockSessionId
  apply({
    effect: () => () => {},
    inject: () => {},
    locale: { register: () => () => {} },
    remote: { commands: { execute: async () => ({ ok: true, value: {} }) } },
    sessions: { binding: () => ({ ctx: {} }) },
    uiConversation: {},
    conversation: {
      blocks: {
        storeFor: (sessionId) => {
          blockSessionId = sessionId
          return composerBlock
        },
      },
    },
    slots: {
      inject: (_name, fn) => fn(),
      register: (options, _component) => { registrations.push(options) },
    },
  })

  const toggle = registrations.find(entry => entry.name === 'conversation.input.right')
  assert.ok(toggle, 'the composer switch is a conversation.input.right list entry')
  assert.equal(toggle.id, 'intelligent-ui.toggle')
  assert.equal(toggle.locale, 'intelligent-ui')
  assert.equal(
    registrations.some(entry => entry.name === 'conversation.input.activity'),
    false,
    'no Intelligent UI entry collides with the single seat used by the official voice input',
  )
  const injected = toggle.inject('session-1')
  assert.equal(blockSessionId, 'session-1')
  assert.equal(injected.hooks.composerBlock, composerBlock)
})
