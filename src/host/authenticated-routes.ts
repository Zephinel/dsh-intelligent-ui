/**
 * DSH 0.4 Host HTTP route registration contract.
 *
 * The extension keeps its existing Node request/response handlers on
 * `webServer.register` instead of moving them to `connection.fetch.register`.
 * DSH 0.4's WebServer defaults every handler route to `auth: 'required'`, and
 * the connection service installs the `webserver/authorize` listener that
 * applies the trusted-Host/Origin fence and admits a live Peer. Requiring both
 * services keeps these routes unmounted in deployments without that fence; the
 * handlers themselves never perform authentication.
 *
 * This architecture also preserves two behaviors the Fetch route registry
 * cannot represent as-is: the artifact-revision route owns `DELETE` (DSH 0.4's
 * `ConnectionFetchMethod` allows only GET/HEAD/POST), and every POST handler
 * enforces its own bounded body read before parsing (Fetch routes buffer the
 * whole body up to the connection cap before dispatch).
 */
import type { IncomingMessage, ServerResponse } from 'node:http'

/** Services that must both be composed before a route is registered. */
export const AUTHENTICATED_ROUTE_SERVICES = ['webServer', 'connection'] as const

/** One exact HTTP handler route on the DSH WebServer. */
export interface ExactNodeRoute {
  readonly kind: 'exact'
  readonly path: string
  readonly handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>
}

/** Structural WebServer subset used by the extension's route modules. */
export interface WebServerRouteHost {
  register(route: ExactNodeRoute): () => void
}

/** Services present when the authenticated route scope resolves. */
export interface AuthenticatedRouteServices {
  readonly webServer?: WebServerRouteHost
  /**
   * Present only to require the DSH authentication fence (it installs the
   * `webserver/authorize` admission listener). DSH 0.4 removed the old
   * `requestRejection` helper; handlers must not call it.
   */
  readonly connection?: unknown
  effect?(fn: () => unknown): unknown
}

/** Minimal Cordis context shape the route modules consume. */
export interface AuthenticatedRouteContext {
  inject?: (dependencies: readonly string[], callback: (scoped: AuthenticatedRouteServices) => void) => unknown
}

/**
 * Run one route-registration callback once the WebServer and connection
 * authentication services are both available.
 * @param ctx - Host or scoped Cordis context with optional `inject`.
 * @param callback - registers exact routes and owns their effect.
 * @param onUnavailable - optional report for a context without `inject`.
 */
export function injectAuthenticatedRoutes(
  ctx: AuthenticatedRouteContext,
  callback: (scoped: AuthenticatedRouteServices, webServer: WebServerRouteHost) => void,
  onUnavailable?: () => void,
): void {
  if (typeof ctx.inject !== 'function') {
    onUnavailable?.()
    return
  }
  ctx.inject(AUTHENTICATED_ROUTE_SERVICES, (scoped) => {
    const webServer = scoped.webServer
    // Cordis only invokes this callback with both dependencies resolved; the
    // explicit check keeps hand-built/partial test scopes from exposing an
    // unauthenticated route too.
    if (scoped.connection === undefined || typeof webServer?.register !== 'function') {
      onUnavailable?.()
      return
    }
    callback(scoped, webServer)
  })
}
