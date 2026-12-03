import { useCallback, useState } from 'react'
import { DEFAULT_HAAS_VF1_SETTINGS, type MachineSettings } from '../cnc/types'

const CNC_SETTINGS_KEY = 'benchcalc:v1:cnc-settings'

function loadSettings(): MachineSettings {
  try {
    const raw = localStorage.getItem(CNC_SETTINGS_KEY)
    if (!raw) return DEFAULT_HAAS_VF1_SETTINGS
    const parsed = JSON.parse(raw) as Partial<MachineSettings>
    return { ...DEFAULT_HAAS_VF1_SETTINGS, ...parsed }
  } catch {
    return DEFAULT_HAAS_VF1_SETTINGS
  }
}

export function useCncSettings() {
  const [settings, setSettings] = useState<MachineSettings>(loadSettings)

  const updateSettings = useCallback((patch: Partial<MachineSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(CNC_SETTINGS_KEY, JSON.stringify(next))
      } catch {
        // ignore storage quota errors
      }
      return next
    })
  }, [])

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_HAAS_VF1_SETTINGS)
    try {
      localStorage.setItem(CNC_SETTINGS_KEY, JSON.stringify(DEFAULT_HAAS_VF1_SETTINGS))
    } catch {
      // ignore
    }
  }, [])

  return { settings, updateSettings, resetSettings }
}
