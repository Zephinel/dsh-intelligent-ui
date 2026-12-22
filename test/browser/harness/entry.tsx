import { createElement, useState, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { ToggleControl } from '../../../src/client/ToggleControl.tsx'
import { createStyleCatalog } from '../../../src/client/styles.ts'
import { templates } from './style-fixtures.ts'
import type { IntelligentUIModeView } from '../../../src/shared/intelligent-ui.ts'
import { toggleStandardProps } from '../../support/toggle-harness.ts'

const base: IntelligentUIModeView = {
  sessionEnable: 'inherit',
  sessionStyle: 'inherit',
  globalEnabled: true,
  globalStyle: 'auto',
  enabled: true,
  style: 'auto',
  pending: false,
  onDemand: null,
}

const state = window as unknown as {
  __catalogReads: number
  __applyFailure: boolean
}
Object.assign(state, { __catalogReads: 0, __applyFailure: false })
const styles = createStyleCatalog({ fetch: async () => {
  state.__catalogReads++
  return new Response(JSON.stringify({ templates }))
} })
const calls: string[] = []
;(window as unknown as { __calls: string[] }).__calls = calls

/** Toggle fixture so the E2E can also exercise the disabled Display style row. */
function Harness(): ReactElement {
  const [view, setView] = useState<IntelligentUIModeView>(base)
  ;(window as unknown as { __setEnabled: (enabled: boolean) => void }).__setEnabled = (enabled) => {
    setView(enabled ? base : { ...base, sessionEnable: 'off', globalEnabled: false, enabled: false })
  }
  return createElement(ToggleControl, {
    ...toggleStandardProps,
    useProjection: () => view,
    styles,
    sessionId: 'e2e-session',
    flip: async (scope: string) => { calls.push(`enable:${scope}`); return null },
    setStyle: async (style: string) => { calls.push(`style:${style}`); return state.__applyFailure ? 'Fixture apply failed' : null },
  } as never)
}

createRoot(document.getElementById('root')!).render(createElement(Harness))
