import { useSyncExternalStore } from "react"

// Whether the Terms of Use prompt is on screen, so pages' own pop-ups (the dashboard tour) wait
// for it instead of opening a second dialog on top of it.
let open = false
const listeners = new Set<() => void>()

export function setTermsPromptOpen(next: boolean): void {
  if (open === next) return
  open = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useTermsPromptOpen(): boolean {
  return useSyncExternalStore(subscribe, () => open, () => false)
}
