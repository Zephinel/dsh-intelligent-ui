/**
 * DSH 0.4 route-registration regression: every Host HTTP route must mount with
 * the connection service shape 0.4 actually provides (no requestRejection),
 * while keeping the existing DELETE and Node-handler contracts.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  ARTIFACT_HISTORY_PROGRAM_ROUTE_PATH, ARTIFACT_HISTORY_ROUTE_PATH,
  ARTIFACT_RESTORE_ROUTE_PATH, ARTIFACT_REVISION_ROUTE_PATH,
} from '../../src/shared/artifact-edit.ts'
import { ARTIFACT_BASE_ROUTE_PATH } from '../../src/shared/artifact-base.ts'
import { ARTIFACT_STRUCTURE_ROUTE_PATH } from '../../src/shared/artifact-structure.ts'
import { STYLES_ROUTE_PATH } from '../../src/shared/style-templates.ts'
import { UPDATE_ROUTE_PATH } from '../../src/shared/update-check.ts'
import {
  EXPORT_STANDALONE_CSS_PATH, EXPORT_STANDALONE_JS_PATH,
} from '../../src/shared/intelligent-ui.ts'

const plugin = await import('../../lib/index.js')
const originalHome = process.env.DSH_HOME

/** Invoke one exact route handler without a network server. */
function call(route, { method, url }) {
  const result = { status: 0, headers: {}, body: undefined }
  route.handler({ method, url, headers: {} }, {
    writeHead(status, headers = {}) {
      result.status = status
      result.headers = headers
    },
    end(body) {
      result.body = body
    },
  })
  return result
}

test('DSH 0.4-shaped Host services register every route and keep DELETE', () => {
  const home = mkdtempSync(join(tmpdir(), 'iui-dsh04-routes-'))
  process.env.DSH_HOME = home
  try {
    const artifactsFile = join(home, 'dsh-intelligent-ui-artifacts.json')
    writeFileSync(artifactsFile, JSON.stringify({
      version: 1,
      revisions: [{
        revisionId: 'call-2', artifactId: 'call-1', baseRevisionId: 'call-1',
        revision: 2, sessionId: 's1', style: 'card', editedBlockIds: ['b1'], createdAt: 2,
      }],
    }))
    const routes = []
    const registeredPaths = new Set()
    const webServer = {
      register(route) {
        if (registeredPaths.has(route.path)) throw new Error(`duplicate route registration: ${route.path}`)
        registeredPaths.add(route.path)
        routes.push(route)
        return () => {}
      },
    }
    // DSH 0.4's HostConnectionHandle has no requestRejection member.
    const connection = Object.freeze({})
    const effect = (fn) => fn()
    plugin.apply({
      tools: { register() {} },
      systemPrompt: { section() {} },
      logger: { warn() {} },
      on() { return () => {} },
      agents: { list: () => [] },
      fiber: {},
      effect,
      inject(dependencies, callback) {
        if (dependencies.includes('webServer')) {
          callback(dependencies.includes('connection')
            ? { webServer, connection, effect }
            : { webServer, effect })
          return () => {}
        }
        if (dependencies.includes('agents')) {
          callback({ agents: { list: () => [] }, effect })
          return () => {}
        }
        return () => {}
      },
    }, undefined)

    const expectedPaths = [
      UPDATE_ROUTE_PATH, STYLES_ROUTE_PATH, ARTIFACT_BASE_ROUTE_PATH,
      ARTIFACT_REVISION_ROUTE_PATH, ARTIFACT_RESTORE_ROUTE_PATH,
      ARTIFACT_HISTORY_ROUTE_PATH, ARTIFACT_HISTORY_PROGRAM_ROUTE_PATH,
      ARTIFACT_STRUCTURE_ROUTE_PATH, EXPORT_STANDALONE_JS_PATH, EXPORT_STANDALONE_CSS_PATH,
    ]
    const paths = new Set(routes.map(route => route.path))
    assert.equal(routes.length, expectedPaths.length, 'exactly the eight API routes plus two standalone asset routes register')
    assert.equal(paths.size, routes.length, 'every registered route path is unique')
    for (const path of expectedPaths) {
      assert.ok(paths.has(path), `${path} is registered with the DSH 0.4 connection shape`)
    }
    for (const route of routes) {
      assert.equal(route.auth, undefined, `${route.path} uses the WebServer default auth: required`)
    }

    const styles = call(routes.find(route => route.path === STYLES_ROUTE_PATH), {
      method: 'GET', url: STYLES_ROUTE_PATH,
    })
    assert.equal(styles.status, 200)

    const revisionRoute = routes.find(route => route.path === ARTIFACT_REVISION_ROUTE_PATH)
    const deleted = call(revisionRoute, {
      method: 'DELETE',
      url: `${ARTIFACT_REVISION_ROUTE_PATH}?artifactId=call-1&revisionId=call-2`,
    })
    assert.equal(deleted.status, 200)
    assert.deepEqual(JSON.parse(deleted.body), { ok: true })
    assert.deepEqual(JSON.parse(readFileSync(artifactsFile, 'utf8')).revisions, [])
  } finally {
    rmSync(home, { recursive: true, force: true })
    if (originalHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = originalHome
  }
})
