/**
 * Browser-safe path joining for Workspace Files locations.
 *
 * DSH 0.4 requires an absolute `location.path` for workspace files. Model
 * authored image sources may still be relative, so join them to the Session's
 * working directory with the same lexical rules the Host helper uses.
 */

/** Whether a path is absolute in either spelling the Host accepts. */
export function isAbsoluteWorkspacePath(path: string): boolean {
  return path.startsWith('/') || /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\')
}

/** Whether a path uses a Windows drive or UNC prefix. */
function isWindowsStylePath(path: string): boolean {
  return /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\')
}

/** Resolve a Workspace-relative path against a Session working directory. */
export function resolveWorkspacePath(workingDirectory: string | undefined, path: string): string {
  if (isAbsoluteWorkspacePath(path)) return path
  if (workingDirectory === undefined || workingDirectory === '') return path
  const separator = isWindowsStylePath(workingDirectory) && workingDirectory.includes('\\') ? '\\' : '/'
  const base = workingDirectory.replace(/[/\\]+$/, '')
  const relative = path.replace(/^(?:\.?[/\\])+/, '')
  return `${base}${separator}${relative}`
}
