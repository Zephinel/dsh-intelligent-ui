/**
 * Resolve one model-authored workspace image path into the explicit
 * WorkspaceLocation accepted by DSH 0.4 Workspace Files RPCs.
 */
import { isAbsoluteWorkspacePath, resolveWorkspacePath } from './workspace-path.ts'

/** Explicit location accepted by `workspaceFiles.stat` / `readBytes`. */
export interface WorkspaceImageLocation {
  readonly path: string
  readonly hostId?: string
}

/** Minimal open-Session surface read by the image locator. */
interface ImageSession {
  readonly projections?: {
    faceOf(name: string): { getSnapshot(): unknown }
  }
  executionWorkingDirectory?(): string | undefined
  workingDirectory?(): string | undefined
}

/** Minimal Session-list snapshot used when no open binding exists. */
interface ImageSessionList {
  readonly byId?: Readonly<Record<string, {
    cwd?: string
    projectionValues?: { workingDirectory?: unknown }
  } | undefined>>
}

/** Minimal client-root session service read by the locator. */
export interface ImageLocationSessions {
  binding(sessionId: string): { readonly session: ImageSession } | undefined
  list?: { getSnapshot(): ImageSessionList }
}

/** Validate the opaque workingDirectoryHost projection snapshot. */
function isWorkingDirectoryHost(value: unknown): value is { id: string; cwd: string } {
  if (typeof value !== 'object' || value === null) return false
  const id: unknown = Reflect.get(value, 'id')
  const cwd: unknown = Reflect.get(value, 'cwd')
  return typeof id === 'string' && id.length > 0 && typeof cwd === 'string'
}

/** Read the listed Session's local directory without opening it. */
function listedWorkingDirectory(sessions: ImageLocationSessions, sessionId: string): string | undefined {
  const snapshot = sessions.list?.getSnapshot()
  const row = snapshot?.byId !== undefined && Object.hasOwn(snapshot.byId, sessionId)
    ? snapshot.byId[sessionId]
    : undefined
  const projected = row?.projectionValues?.workingDirectory
  return typeof projected === 'string' ? projected : row?.cwd
}

/**
 * Resolve a Session-bound image path to an absolute WorkspaceLocation.
 * @returns the explicit location, or undefined when no absolute path is known.
 */
export function resolveImageLocation(
  sessions: ImageLocationSessions,
  sessionId: string,
  path: string
): WorkspaceImageLocation | undefined {
  const binding = sessions.binding(sessionId)
  const session = binding?.session
  const hostSnapshot = session?.projections?.faceOf('workingDirectoryHost').getSnapshot()
  const host = isWorkingDirectoryHost(hostSnapshot) ? hostSnapshot : undefined
  const workingDirectory = host?.cwd
    ?? session?.executionWorkingDirectory?.()
    ?? session?.workingDirectory?.()
    ?? listedWorkingDirectory(sessions, sessionId)
  const resolved = resolveWorkspacePath(workingDirectory, path)
  if (!isAbsoluteWorkspacePath(resolved)) return undefined
  return host === undefined ? { path: resolved } : { hostId: host.id, path: resolved }
}
