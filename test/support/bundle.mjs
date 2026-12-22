/**
 * Bundle one component or entry with esbuild for Node-side tests, import it,
 * and return the module plus its temporary-directory cleanup.
 *
 * Tests keep React and other runtime modules external so they resolve from the
 * repository's node_modules; buildOptions adjusts the external set or adds
 * resolution stubs without repeating the shared per-file lifecycle.
 */
import { build } from 'esbuild'
import { mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Build and import one TypeScript/TSX entry as an ESM module.
 * @param {{ entry: string, tempDir: string, outfile: string, buildOptions?: import('esbuild').BuildOptions }} options
 * @returns {Promise<{ module: Record<string, any>, cleanup: () => Promise<void> }>}
 */
export async function bundleForNode({ entry, tempDir, outfile, buildOptions = {} }) {
  await mkdir(tempDir, { recursive: true })
  const output = join(tempDir, outfile)
  await build({
    entryPoints: [entry],
    outfile: output,
    bundle: true,
    format: 'esm',
    platform: 'node',
    jsx: 'automatic',
    target: 'node22',
    logLevel: 'silent',
    ...buildOptions,
  })
  let module
  try {
    module = await import(pathToFileURL(output).href)
  } catch (error) {
    await rm(tempDir, { recursive: true, force: true })
    throw error
  }
  return {
    module,
    cleanup: () => rm(tempDir, { recursive: true, force: true }),
  }
}
