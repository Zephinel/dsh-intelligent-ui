/**
 * Theme standard-prop wiring.
 *
 * DSH publishes `useTheme` on every slot as a global standard prop; a plugin
 * whose components read it injects the `theme` service (start after the publish,
 * unload when withdrawn). This guard keeps
 * both theme-reading surfaces on that standard prop (no private body-attribute
 * subscription) and the client's inject list in step with them.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const client = new URL('../../src/client/', import.meta.url)
const read = (name) => readFileSync(new URL(name, client), 'utf8')

/** Slice the parameter list between the opening parenthesis and its closing token. */
function paramsOf(source, marker, end) {
  const start = source.indexOf(marker)
  assert.ok(start >= 0, `${marker} is present`)
  const stop = source.indexOf(end, start)
  assert.ok(stop > start, `${end} follows ${marker}`)
  return source.slice(start, stop)
}

test('the client injects theme so the slot useTheme prop is published before start', () => {
  assert.match(read('index.tsx'), /export const inject = \[[^\]]*'theme'/, 'inject lists theme')
})

test('the card list reads the active scheme from the useTheme standard prop', () => {
  const source = read('IntelligentUICards.tsx')
  const params = paramsOf(source, 'export function IntelligentUICards({', '): ReactNode {')
  assert.match(params, /\buseTheme\b/, 'useTheme is received from the slot props')
  assert.match(source, /useTheme\(snapshot => snapshot\.active\.colorScheme\)/, 'the active scheme is selected from the snapshot')
})

test('the export action reads the active scheme from the useTheme standard prop', () => {
  const source = read('ExportAction.tsx')
  const params = paramsOf(source, 'export function ExportAction({', '}: ExportActionProps)')
  assert.match(params, /\buseTheme\b/, 'useTheme is received from the slot props')
  assert.match(source, /useTheme\(snapshot => snapshot\.active\.colorScheme\)/, 'the active scheme is selected from the snapshot')
})

test('the private body-attribute theme subscription is gone', () => {
  assert.equal(existsSync(new URL('theme-mode.ts', client)), false, 'theme-mode.ts is deleted')
  for (const file of ['IntelligentUICards.tsx', 'ExportAction.tsx']) {
    assert.doesNotMatch(read(file), /theme-mode/, `${file} has no private theme subscription`)
  }
})
