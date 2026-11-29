import { useCallback, useEffect, useState } from 'react'
import { CONVERTERS } from '../converters/definitions'
import { DEFAULT_FORMAT_CONFIG, type FormatConfig, type FormatMode } from '../math/format'

export type ThemeMode = 'dark' | 'light'

export interface CalcHistoryItem {
  id: string
  expr: string
  value: number
  timestamp: number
}

interface PersistedState {
  theme: ThemeMode
  formatConfig: FormatConfig
  pinnedToolIds: string[]
  recentToolIds: string[]
  pinnedUnitsByConverter: Record<string, string[]>
  calcHistory: CalcHistoryItem[]
  angleMode: 'deg' | 'rad'
}

const STORAGE_KEY = 'benchcalc:v1:state'

const DEFAULT_PINNED_UNITS: Record<string, string[]> = Object.fromEntries(
  CONVERTERS.map((c) => [c.id, c.defaultPinnedUnitIds]),
)

const DEFAULT_STATE: PersistedState = {
  theme: 'dark',
  formatConfig: DEFAULT_FORMAT_CONFIG,
  pinnedToolIds: ['calculator', 'length', 'pressure', 'flow-volumetric'],
  recentToolIds: ['length', 'pressure', 'flow-volumetric', 'pipe-flow'],
  pinnedUnitsByConverter: DEFAULT_PINNED_UNITS,
  calcHistory: [],
  angleMode: 'deg',
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    return {
      ...DEFAULT_STATE,
      ...parsed,
      formatConfig: {
        ...DEFAULT_FORMAT_CONFIG,
        ...(parsed.formatConfig ?? {}),
      },
      pinnedUnitsByConverter: {
        ...DEFAULT_PINNED_UNITS,
        ...(parsed.pinnedUnitsByConverter ?? {}),
      },
    }
  } catch {
    return DEFAULT_STATE
  }
}

export function useAppState() {
  const [state, setState] = useState<PersistedState>(loadState)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme)
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', state.theme === 'dark' ? '#0d1015' : '#f4f6f9')
    }
  }, [state.theme])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors in restricted contexts
    }
  }, [state])

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
  }, [])

  const setFormatMode = useCallback((mode: FormatMode) => {
    setState((prev) => ({
      ...prev,
      formatConfig: { ...prev.formatConfig, mode },
    }))
  }, [])

  const setFormatPrecision = useCallback((precision: number) => {
    setState((prev) => ({
      ...prev,
      formatConfig: { ...prev.formatConfig, precision: Math.min(Math.max(precision, 2), 8) },
    }))
  }, [])

  const cycleFormatMode = useCallback(() => {
    const order: FormatMode[] = ['auto', 'eng', 'sci', 'fixed']
    setState((prev) => {
      const idx = order.indexOf(prev.formatConfig.mode)
      const next = order[(idx + 1) % order.length]
      return { ...prev, formatConfig: { ...prev.formatConfig, mode: next } }
    })
  }, [])

  const togglePinTool = useCallback((toolId: string) => {
    setState((prev) => {
      const exists = prev.pinnedToolIds.includes(toolId)
      const pinnedToolIds = exists
        ? prev.pinnedToolIds.filter((id) => id !== toolId)
        : [toolId, ...prev.pinnedToolIds]
      return { ...prev, pinnedToolIds }
    })
  }, [])

  const recordToolVisit = useCallback((toolId: string) => {
    setState((prev) => {
      const recentToolIds = [toolId, ...prev.recentToolIds.filter((id) => id !== toolId)].slice(0, 6)
      return { ...prev, recentToolIds }
    })
  }, [])

  const togglePinUnit = useCallback((converterId: string, unitId: string) => {
    setState((prev) => {
      const current = prev.pinnedUnitsByConverter[converterId] ?? []
      const exists = current.includes(unitId)
      const next = exists ? current.filter((id) => id !== unitId) : [...current, unitId]
      return {
        ...prev,
        pinnedUnitsByConverter: {
          ...prev.pinnedUnitsByConverter,
          [converterId]: next,
        },
      }
    })
  }, [])

  const addCalcHistory = useCallback((expr: string, value: number) => {
    setState((prev) => {
      const item: CalcHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        expr,
        value,
        timestamp: Date.now(),
      }
      return {
        ...prev,
        calcHistory: [item, ...prev.calcHistory].slice(0, 40),
      }
    })
  }, [])

  const clearCalcHistory = useCallback(() => {
    setState((prev) => ({ ...prev, calcHistory: [] }))
  }, [])

  const toggleAngleMode = useCallback(() => {
    setState((prev) => ({ ...prev, angleMode: prev.angleMode === 'deg' ? 'rad' : 'deg' }))
  }, [])

  return {
    ...state,
    toggleTheme,
    setFormatMode,
    setFormatPrecision,
    cycleFormatMode,
    togglePinTool,
    recordToolVisit,
    togglePinUnit,
    addCalcHistory,
    clearCalcHistory,
    toggleAngleMode,
  }
}
