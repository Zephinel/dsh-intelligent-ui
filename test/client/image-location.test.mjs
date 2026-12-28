import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveImageLocation } from '../../src/client/image-location.ts'
import { createWorkspaceImageResolver } from '../../src/client/image-source.ts'

function sessionsWith(session, row) {
  return {
    binding: () => (session === undefined ? undefined : { session }),
    list: {
      getSnapshot: () => ({ byId: row === undefined ? {} : { s: row } }),
    },
  }
}

test('joins a relative image path to the open Session working directory', () => {
  const sessions = sessionsWith({
    executionWorkingDirectory: () => '/work/project',
    workingDirectory: () => '/work/project',
    projections: { faceOf: () => ({ getSnapshot: () => null }) },
  })
  assert.deepEqual(resolveImageLocation(sessions, 's', 'figures/a.png'), {
    path: '/work/project/figures/a.png',
  })
})

test('carries the execution host id and resolves against that host directory', () => {
  const sessions = sessionsWith({
    executionWorkingDirectory: () => '/srv/app',
    workingDirectory: () => '/local/app',
    projections: {
      faceOf: name => ({
        getSnapshot: () => (name === 'workingDirectoryHost' ? { id: 'host-1', cwd: '/srv/app' } : null),
      }),
    },
  })
  assert.deepEqual(resolveImageLocation(sessions, 's', './figures/a.png'), {
    hostId: 'host-1',
    path: '/srv/app/figures/a.png',
  })
})

test('keeps an absolute path independent of the Session directory', () => {
  const sessions = sessionsWith(undefined, { cwd: '/work/project' })
  assert.deepEqual(resolveImageLocation(sessions, 's', '/tmp/a.png'), { path: '/tmp/a.png' })
})

test('falls back to the listed Session directory when no binding exists', () => {
  const sessions = sessionsWith(undefined, {
    cwd: '/work/original',
    projectionValues: { workingDirectory: '/work/moved' },
  })
  assert.deepEqual(resolveImageLocation(sessions, 's', 'figures/a.png'), {
    path: '/work/moved/figures/a.png',
  })
})

test('uses the Windows separator of a Windows working directory', () => {
  const sessions = sessionsWith(undefined, { cwd: 'C:\\work\\project' })
  assert.deepEqual(resolveImageLocation(sessions, 's', 'figures/a.png'), {
    path: 'C:\\work\\project\\figures/a.png',
  })
})

test('returns undefined when a relative path has no known working directory', () => {
  const sessions = sessionsWith(undefined, undefined)
  assert.equal(resolveImageLocation(sessions, 's', 'figures/a.png'), undefined)
})

test('invalid workingDirectoryHost projections fall back to the local directory', () => {
  for (const invalid of [{ id: '', cwd: '/remote' }, { id: 'host-1' }, { cwd: '/remote' }]) {
    const sessions = sessionsWith({
      executionWorkingDirectory: () => '/local',
      workingDirectory: () => '/local',
      projections: { faceOf: () => ({ getSnapshot: () => invalid }) },
    })
    assert.deepEqual(resolveImageLocation(sessions, 's', 'figures/a.png'), {
      path: '/local/figures/a.png',
    })
  }
})

test('a valid execution host keeps its id for absolute paths too', () => {
  const sessions = sessionsWith({
    executionWorkingDirectory: () => '/srv/app',
    workingDirectory: () => '/local',
    projections: {
      faceOf: name => ({
        getSnapshot: () => (name === 'workingDirectoryHost' ? { id: 'host-1', cwd: '/srv/app' } : null),
      }),
    },
  })
  assert.deepEqual(resolveImageLocation(sessions, 's', '/abs/a.png'), {
    hostId: 'host-1',
    path: '/abs/a.png',
  })
})

test('handles POSIX root, trailing slashes and leading ./ segments', () => {
  assert.deepEqual(resolveImageLocation(sessionsWith(undefined, { cwd: '/' }), 's', 'a.png'), {
    path: '/a.png',
  })
  assert.deepEqual(resolveImageLocation(sessionsWith(undefined, { cwd: '/work/' }), 's', './figures/a.png'), {
    path: '/work/figures/a.png',
  })
})

test('handles Windows roots and UNC working directories', () => {
  assert.deepEqual(resolveImageLocation(sessionsWith(undefined, { cwd: 'C:\\' }), 's', 'a.png'), {
    path: 'C:\\a.png',
  })
  assert.deepEqual(
    resolveImageLocation(sessionsWith(undefined, { cwd: '\\\\server\\share\\dir' }), 's', 'a.png'),
    { path: '\\\\server\\share\\dir\\a.png' },
  )
})

test('falls back to workingDirectory when executionWorkingDirectory is absent', () => {
  const sessions = sessionsWith({
    workingDirectory: () => '/local/work',
    projections: { faceOf: () => ({ getSnapshot: () => null }) },
  })
  assert.deepEqual(resolveImageLocation(sessions, 's', 'figures/a.png'), {
    path: '/local/work/figures/a.png',
  })
})

test('a non-string listed workingDirectory falls back to the listed cwd', () => {
  const sessions = sessionsWith(undefined, {
    cwd: '/work/project',
    projectionValues: { workingDirectory: 42 },
  })
  assert.deepEqual(resolveImageLocation(sessions, 's', 'figures/a.png'), {
    path: '/work/project/figures/a.png',
  })
})

test('resolver and locator pass the resolved host location to the Remote', async () => {
  const seen = []
  const bytes = new Uint8Array(24)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  bytes.set([0x00, 0x00, 0x00, 0x01], 16)
  bytes.set([0x00, 0x00, 0x00, 0x01], 20)
  const sessions = sessionsWith({
    executionWorkingDirectory: () => '/srv/app',
    workingDirectory: () => '/local',
    projections: {
      faceOf: () => ({ getSnapshot: () => ({ id: 'host-1', cwd: '/srv/app' }) }),
    },
  })
  const resolver = createWorkspaceImageResolver('s', {
    locate: path => resolveImageLocation(sessions, 's', path),
    remote: {
      async stat(sessionId, location) {
        seen.push(['stat', sessionId, location])
        return { ok: true, value: { bytes: bytes.byteLength } }
      },
      async readBytes(sessionId, location, options) {
        seen.push(['readBytes', sessionId, location, options])
        return { ok: true, value: { data: bytes } }
      },
    },
    createObjectUrl: () => 'blob:test',
  })
  const result = await resolver('figures/a.png')
  assert.equal(result.ok, true)
  assert.deepEqual(seen, [
    ['stat', 's', { hostId: 'host-1', path: '/srv/app/figures/a.png' }],
    ['readBytes', 's', { hostId: 'host-1', path: '/srv/app/figures/a.png' }, {}],
  ])
})
