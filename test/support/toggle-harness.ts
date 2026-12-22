/**
 * Standard slot props for standalone ToggleControl mounts and Node tests.
 *
 * The production slot framework supplies these Session and global hooks; a
 * direct component mount must provide the same complete surface so the chip's
 * composer-lock derivation runs instead of silently skipping hooks.
 */
type Selector = (snapshot: unknown) => unknown
const select = (snapshot: unknown) => (selector: Selector): unknown => selector(snapshot)

/** One Session snapshot with the fields the composer-lock derivation reads. */
export const sessionSnapshot = (overrides: Record<string, unknown> = {}) => ({
  removed: false,
  blank: false,
  awaitingFirstTurn: false,
  running: false,
  promptAttempted: false,
  openState: 'open',
  ...overrides,
})

/** One workspace-list snapshot with the fields the composer-lock derivation reads. */
export const workspacesSnapshot = (overrides: Record<string, unknown> = {}) => ({
  items: [],
  phase: 'ready',
  ...overrides,
})

export const sessionsSnapshot = { byId: {} }
export const conversationSnapshot = { activeTargets: new Set<string>() }
export const inputSnapshot = { draft: '', draftRev: 0, phase: 'plain', occurrences: [] }

/** Complete InputActions stand-in for direct mounts that never edit the draft. */
export const toggleInputActions = {
  insertQuote: () => false,
  captureInsertion: () => ({ start: 0, end: 0, draftRev: 0 }),
  insertText: () => false,
  setDraft: () => {},
  persistDraft: () => {},
  addAttachments: () => false,
  removeAttachment: () => {},
  pruneAttachments: () => {},
  submit: () => {},
}

const session = sessionSnapshot()

export const toggleStandardProps = {
  useSession: select(session),
  useSessions: select(sessionsSnapshot),
  useConversation: select(conversationSnapshot),
  useWorkspaces: select(workspacesSnapshot()),
  useInput: select(inputSnapshot),
  inputActions: toggleInputActions,
  useComposerBlock: select(undefined),
}
