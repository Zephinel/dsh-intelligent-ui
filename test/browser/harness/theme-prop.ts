/**
 * Harness stand-in for DSH's `useTheme` standard prop.
 *
 * The browser harnesses mount production slot components without the shell's
 * theme service, so this supplies the same light/dark signal those fixtures
 * already depend on: the body's `data-ds-dark-theme` attribute, with the
 * system preference as the pre-DSH fallback. It subscribes to both sources, so live attribute changes still re-render the cards.
 */
import { useSyncExternalStore } from 'react'

type Scheme = 'light' | 'dark'

function readScheme(): Scheme {
  if (typeof document === 'undefined') return 'light'
  if (document.body?.hasAttribute('data-ds-dark-theme')) return 'dark'
  if (typeof window !== 'undefined' && '__DSH_BOOT__' in window) return 'light'
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function subscribe(listener: () => void): () => void {
  if (typeof document === 'undefined') return () => undefined
  const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(listener)
  if (document.body !== null) observer?.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
  const media = typeof window === 'undefined' ? undefined : window.matchMedia?.('(prefers-color-scheme: dark)')
  media?.addEventListener('change', listener)
  return () => {
    observer?.disconnect()
    media?.removeEventListener('change', listener)
  }
}

type ThemeSnapshot = { readonly active: { readonly colorScheme: Scheme } }
const LIGHT: ThemeSnapshot = { active: { colorScheme: 'light' } }
const DARK: ThemeSnapshot = { active: { colorScheme: 'dark' } }

/** Read the active color scheme through the DSH `useTheme` selector contract. */
export function useTheme<T>(selector: (snapshot: ThemeSnapshot) => T): T {
  const scheme = useSyncExternalStore(subscribe, readScheme, () => 'light')
  return selector(scheme === 'dark' ? DARK : LIGHT)
}
