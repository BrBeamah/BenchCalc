import { ArrowLeft, Moon, Pin, SlidersHorizontal, Sun } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CncOpId } from './cnc/types'
import { CircleCylinderTool } from './components/CircleCylinderTool'
import { CncOperationView } from './components/CncOperationView'
import { CncSettingsView } from './components/CncSettingsView'
import { ComplexHoleTool } from './components/ComplexHoleTool'
import { Dashboard } from './components/Dashboard'
import { GasFlowTool } from './components/GasFlowTool'
import { OhmsLawTool } from './components/OhmsLawTool'
import { OrificeFlowTool } from './components/OrificeFlowTool'
import { PipeFlowTool } from './components/PipeFlowTool'
import { PurgeTimeTool } from './components/PurgeTimeTool'
import { ReferenceTablesView } from './components/ReferenceTablesView'
import { RichardsonTool } from './components/RichardsonTool'
import { ThermalExpansionTool } from './components/ThermalExpansionTool'
import { ThermalPowerTool } from './components/ThermalPowerTool'
import { TriangleSolverTool } from './components/TriangleSolverTool'
import { UnitConverterView } from './components/UnitConverterView'
import { CONVERTER_MAP } from './converters/definitions'
import { useAppState } from './state/useAppState'
import { useCncSettings } from './state/useCncSettings'
import { TOOL_MAP } from './tools/registry'

function getToolIdFromHash(): string | null {
  const hash = window.location.hash
  if (!hash.startsWith('#tool=')) return null
  const id = decodeURIComponent(hash.slice('#tool='.length))
  return TOOL_MAP[id] ? id : null
}

interface NavHistoryState {
  toolId: string | null
  depth: number
}

export function App() {
  const appState = useAppState()
  const cncSettings = useCncSettings()
  const [activeToolId, setActiveToolId] = useState<string | null>(() => getToolIdFromHash())
  const historyDepthRef = useRef(0)
  const [showFormatBar, setShowFormatBar] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const notify = useCallback((msg: string) => {
    setToast(msg)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 1800)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const initialToolId = getToolIdFromHash()
    const currentState = window.history.state as NavHistoryState | null
    if (!currentState || typeof currentState.depth !== 'number') {
      window.history.replaceState({ toolId: initialToolId, depth: 0 } satisfies NavHistoryState, '')
      historyDepthRef.current = 0
    } else {
      historyDepthRef.current = currentState.depth
    }

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as NavHistoryState | null
      const nextToolId =
        state && 'toolId' in state
          ? state.toolId && TOOL_MAP[state.toolId]
            ? state.toolId
            : null
          : getToolIdFromHash()
      historyDepthRef.current = typeof state?.depth === 'number' ? state.depth : 0
      setActiveToolId(nextToolId)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const openTool = useCallback(
    (toolId: string) => {
      appState.recordToolVisit(toolId)
      if (toolId !== activeToolId) {
        const nextDepth = historyDepthRef.current + 1
        historyDepthRef.current = nextDepth
        window.history.pushState(
          { toolId, depth: nextDepth } satisfies NavHistoryState,
          '',
          `#tool=${encodeURIComponent(toolId)}`,
        )
      }
      setActiveToolId(toolId)
      window.scrollTo({ top: 0, behavior: 'instant' })
    },
    [activeToolId, appState],
  )

  const goBack = useCallback(() => {
    if (historyDepthRef.current > 0) {
      window.history.back()
    } else {
      window.history.replaceState(
        { toolId: null, depth: 0 } satisfies NavHistoryState,
        '',
        window.location.pathname + window.location.search,
      )
      setActiveToolId(null)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [])

  const activeTool = activeToolId ? TOOL_MAP[activeToolId] : null
  const isPinned = activeToolId ? appState.pinnedToolIds.includes(activeToolId) : false

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-left">
          {activeTool ? (
            <>
              <button
                id="nav-back-btn"
                type="button"
                className="icon-btn"
                aria-label="Back to dashboard"
                onClick={goBack}
              >
                <ArrowLeft size={19} />
              </button>
              <h1 className="view-title">{activeTool.name}</h1>
            </>
          ) : (
            <h1 className="brand-title">
              <span className="brand-mark">BC</span>
              <span>BenchCalc</span>
            </h1>
          )}
        </div>

        <div className="top-bar-right">
          {activeTool && (
            <>
              {activeTool.kind !== 'reference' && activeTool.kind !== 'cnc' && (
                <button
                  type="button"
                  className={`pill-btn ${showFormatBar ? 'amber' : ''}`}
                  title="Toggle number formatting controls"
                  onClick={() => setShowFormatBar((s) => !s)}
                >
                  <SlidersHorizontal size={13} />
                  <span>
                    {appState.formatConfig.mode.toUpperCase()} {appState.formatConfig.precision}
                  </span>
                </button>
              )}
              <button
                type="button"
                className={`icon-btn ${isPinned ? 'active' : ''}`}
                aria-label={isPinned ? 'Unpin tool' : 'Pin tool to favorites'}
                onClick={() => appState.togglePinTool(activeTool.id)}
              >
                <Pin size={17} fill={isPinned ? 'currentColor' : 'none'} />
              </button>
            </>
          )}
          <button
            id="theme-toggle-btn"
            type="button"
            className="icon-btn"
            aria-label={`Switch to ${appState.theme === 'dark' ? 'light' : 'dark'} theme`}
            onClick={appState.toggleTheme}
          >
            {appState.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {!activeTool && (
        <Dashboard
          pinnedToolIds={appState.pinnedToolIds}
          recentToolIds={appState.recentToolIds}
          onOpenTool={openTool}
          onTogglePinTool={appState.togglePinTool}
        />
      )}

      {activeTool?.kind === 'converter' && CONVERTER_MAP[activeTool.id] && (
        <UnitConverterView
          key={activeTool.id}
          converter={CONVERTER_MAP[activeTool.id]}
          pinnedUnitIds={appState.pinnedUnitsByConverter[activeTool.id] ?? []}
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onTogglePinUnit={(unitId) => appState.togglePinUnit(activeTool.id, unitId)}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'triangle-solver' && (
        <TriangleSolverTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'circle-cylinder' && (
        <CircleCylinderTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'pipe-flow' && (
        <PipeFlowTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'gas-flow' && (
        <GasFlowTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'orifice-flow' && (
        <OrificeFlowTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'thermal-power' && (
        <ThermalPowerTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'purge-time' && (
        <PurgeTimeTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'richardson' && (
        <RichardsonTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'ohms-law' && (
        <OhmsLawTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'thermal-expansion' && (
        <ThermalExpansionTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'cnc-settings' && (
        <CncSettingsView
          settings={cncSettings.settings}
          onUpdate={cncSettings.updateSettings}
          onReset={cncSettings.resetSettings}
          onNotify={notify}
        />
      )}

      {activeTool?.id === 'cnc-complex-hole' && (
        <ComplexHoleTool
          settings={cncSettings.settings}
          onNotify={notify}
        />
      )}

      {activeTool?.kind === 'cnc' &&
        activeTool.id !== 'cnc-settings' &&
        activeTool.id !== 'cnc-complex-hole' && (
          <CncOperationView
            key={activeTool.id}
            opId={activeTool.id as CncOpId}
            settings={cncSettings.settings}
            onNotify={notify}
          />
        )}

      {activeTool?.kind === 'reference' && (
        <ReferenceTablesView initialTab={activeTool.refTab} onNotify={notify} />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
