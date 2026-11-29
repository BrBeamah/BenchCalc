import { ArrowLeft, Moon, Pin, SlidersHorizontal, Sun } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { CalculatorView } from './components/CalculatorView'
import { Dashboard } from './components/Dashboard'
import { PipeFlowTool } from './components/PipeFlowTool'
import { TapDrillTool } from './components/TapDrillTool'
import { UnitConverterView } from './components/UnitConverterView'
import { CONVERTER_MAP } from './converters/definitions'
import { useAppState } from './state/useAppState'
import { TOOL_MAP } from './tools/registry'

export function App() {
  const appState = useAppState()
  const [activeToolId, setActiveToolId] = useState<string | null>(null)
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

  const openTool = useCallback(
    (toolId: string) => {
      appState.recordToolVisit(toolId)
      setActiveToolId(toolId)
      window.scrollTo({ top: 0, behavior: 'instant' })
    },
    [appState],
  )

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
                onClick={() => setActiveToolId(null)}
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

      {activeTool?.kind === 'calculator' && (
        <CalculatorView
          history={appState.calcHistory}
          angleMode={appState.angleMode}
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onAddHistory={appState.addCalcHistory}
          onClearHistory={appState.clearCalcHistory}
          onToggleAngleMode={appState.toggleAngleMode}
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
        />
      )}

      {activeTool?.id === 'tap-drill' && (
        <TapDrillTool
          formatConfig={appState.formatConfig}
          showFormatBar={showFormatBar}
          onModeChange={appState.setFormatMode}
          onPrecisionChange={appState.setFormatPrecision}
        />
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
