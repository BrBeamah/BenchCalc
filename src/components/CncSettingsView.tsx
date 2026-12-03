import { RotateCcw } from 'lucide-react'
import type { CncUnits, MachineSettings, WcsCode } from '../cnc/types'

interface CncSettingsViewProps {
  settings: MachineSettings
  onUpdate: (patch: Partial<MachineSettings>) => void
  onReset: () => void
  onNotify: (msg: string) => void
}

export function CncSettingsView({
  settings,
  onUpdate,
  onReset,
  onNotify,
}: CncSettingsViewProps) {
  const numChange = (key: keyof MachineSettings, raw: string) => {
    const val = Number(raw)
    if (Number.isFinite(val)) {
      onUpdate({ [key]: val })
    }
  }

  return (
    <main className="page-body">
      <section className="panel form-grid">
        <div className="metric-tile-head">
          <span className="section-label">Haas VF-1 Hard Limits</span>
          <button
            type="button"
            className="pill-btn"
            onClick={() => {
              onReset()
              onNotify('Reset to Haas VF-1 defaults')
            }}
          >
            <RotateCcw size={12} />
            <span>Reset VF-1</span>
          </button>
        </div>

        <div className="cnc-grid-2">
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-max-rpm">Max RPM</label>
            <input
              id="cnc-max-rpm"
              type="number"
              className="field-input"
              value={settings.maxRpm}
              onChange={(e) => numChange('maxRpm', e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-max-feed">Max Feed (IPM)</label>
            <input
              id="cnc-max-feed"
              type="number"
              className="field-input"
              value={settings.maxFeedIpm}
              onChange={(e) => numChange('maxFeedIpm', e.target.value)}
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="cnc-pos-feed">
            <span>Positioning Feed (IPM)</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>replaces G00</span>
          </label>
          <input
            id="cnc-pos-feed"
            type="number"
            className="field-input"
            value={settings.positioningFeedIpm}
            onChange={(e) => numChange('positioningFeedIpm', e.target.value)}
          />
        </div>

        <div className="cnc-grid-3">
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-max-x">Max X (in)</label>
            <input
              id="cnc-max-x"
              type="number"
              className="field-input"
              value={settings.maxTravelXIn}
              onChange={(e) => numChange('maxTravelXIn', e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-max-y">Max Y (in)</label>
            <input
              id="cnc-max-y"
              type="number"
              className="field-input"
              value={settings.maxTravelYIn}
              onChange={(e) => numChange('maxTravelYIn', e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-max-z">Max Z (in)</label>
            <input
              id="cnc-max-z"
              type="number"
              className="field-input"
              value={settings.maxTravelZIn}
              onChange={(e) => numChange('maxTravelZIn', e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="panel form-grid">
        <span className="section-label">Program &amp; Safety Defaults</span>

        <div className="cnc-grid-2">
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-wcs">Work Offset</label>
            <select
              id="cnc-wcs"
              className="field-select mono"
              value={settings.defaultWcs}
              onChange={(e) => onUpdate({ defaultWcs: e.target.value as WcsCode })}
            >
              {(['G54', 'G55', 'G56', 'G57', 'G58', 'G59'] as const).map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-prog-num">Program #</label>
            <input
              id="cnc-prog-num"
              type="number"
              className="field-input"
              value={settings.programNumber}
              onChange={(e) => numChange('programNumber', e.target.value)}
            />
          </div>
        </div>

        <div className="cnc-grid-2">
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-safe-z">Safe Z (in)</label>
            <input
              id="cnc-safe-z"
              type="number"
              step="0.1"
              className="field-input"
              value={settings.safeZIn}
              onChange={(e) => numChange('safeZIn', e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-retract-z">R-Plane Z (in)</label>
            <input
              id="cnc-retract-z"
              type="number"
              step="0.05"
              className="field-input"
              value={settings.retractZIn}
              onChange={(e) => numChange('retractZIn', e.target.value)}
            />
          </div>
        </div>

        <div className="cnc-grid-2" style={{ alignItems: 'end' }}>
          <div className="field-group">
            <span className="field-label">Default Units</span>
            <div className="segmented">
              {(['in', 'mm'] as CncUnits[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  className={`seg-btn ${settings.defaultUnits === u ? 'active' : ''}`}
                  onClick={() => onUpdate({ defaultUnits: u })}
                >
                  {u === 'in' ? 'in (G20)' : 'mm (G21)'}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Flood Coolant</span>
            <button
              type="button"
              className={`pill-btn ${settings.coolant ? 'amber' : ''}`}
              style={{ height: 34, justifyContent: 'center' }}
              onClick={() => onUpdate({ coolant: !settings.coolant })}
            >
              {settings.coolant ? 'M08 ON' : 'OFF'}
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}
