import { useCallback, useState, type SetStateAction } from 'react'

// In-memory session store: persists tool & converter inputs while the app is open
// without polluting localStorage across restarts.
const sessionStore = new Map<string, unknown>()

export function useSessionState<T>(
  key: string,
  initialValue: T | (() => T),
): [T, (value: SetStateAction<T>) => void] {
  const [state, setState] = useState<T>(() => {
    if (sessionStore.has(key)) {
      return sessionStore.get(key) as T
    }
    const resolved =
      typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue
    sessionStore.set(key, resolved)
    return resolved
  })

  const setSessionState = useCallback(
    (value: SetStateAction<T>) => {
      setState((prev) => {
        const next =
          typeof value === 'function' ? (value as (prevState: T) => T)(prev) : value
        sessionStore.set(key, next)
        return next
      })
    },
    [key],
  )

  return [state, setSessionState]
}
