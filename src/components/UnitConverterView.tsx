import { ArrowUpDown, Star } from 'lucide-react'
import { useMemo } from 'react'
import { convertUnit, type ConverterDef, type UnitDef } from '../converters/types'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, toNearestFraction, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface UnitConverterViewProps {
  converter: ConverterDef
  pinnedUnitIds: string[]
  formatConfig: FormatConfig
  showFormatBar: boolean
  onTogglePinUnit: (unitId: string) => void
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

const QUICK_OPS = ['+', '-', '*', '/', '(', ')', '^']

export function UnitConverterView({
  converter,
  pinnedUnitIds,
  formatConfig,
  showFormatBar,
  onTogglePinUnit,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: UnitConverterViewProps) {
  const [rawInput, setRawInput] = useSessionState(`converter:${converter.id}:rawInput`, '1')
  const [inputUnitId, setInputUnitId] = useSessionState(
    `converter:${converter.id}:inputUnitId`,
    converter.defaultInputUnitId,
  )

  const fallbackTargetId = useMemo(() => {
    const other = converter.units.find((u) => u.id !== converter.defaultInputUnitId)
    return other ? other.id : converter.defaultInputUnitId
  }, [converter])

  const [targetUnitId, setTargetUnitId] = useSessionState(
    `converter:${converter.id}:targetUnitId`,
    fallbackTargetId,
  )

  const inputUnit = useMemo(
    () => converter.units.find((u) => u.id === inputUnitId) ?? converter.units[0],
    [converter.units, inputUnitId],
  )

  const targetUnit = useMemo(() => {
    const found = converter.units.find((u) => u.id === targetUnitId && u.id !== inputUnit.id)
    if (found) return found
    return converter.units.find((u) => u.id !== inputUnit.id) ?? inputUnit
  }, [converter.units, targetUnitId, inputUnit])

  const evalResult = useMemo(() => evaluateExpression(rawInput), [rawInput])

  const otherUnits = useMemo(
    () => converter.units.filter((u) => u.id !== inputUnit.id),
    [converter.units, inputUnit.id],
  )

  const { pinnedUnits, unpinnedUnits } = useMemo(() => {
    const pinnedSet = new Set(pinnedUnitIds)
    const pinned = otherUnits.filter((u) => pinnedSet.has(u.id))
    const unpinned = otherUnits.filter((u) => !pinnedSet.has(u.id))
    return { pinnedUnits: pinned, unpinnedUnits: unpinned }
  }, [otherUnits, pinnedUnitIds])

  const handleSwapUnits = () => {
    // Swaps active input unit with the target unit, keeping the numeric input value
    const prevInput = inputUnit.id
    setInputUnitId(targetUnit.id)
    setTargetUnitId(prevInput)
  }

  const handleSwapToTargetValue = (unit: UnitDef) => {
    // Promotes a unit row into the active input with its converted value
    if (evalResult.ok) {
      const converted = convertUnit(evalResult.value, inputUnit, unit)
      const prevInput = inputUnit.id
      setInputUnitId(unit.id)
      setTargetUnitId(prevInput)
      setRawInput(formatNumber(converted, { mode: 'auto', precision: 6 }))
    } else {
      const prevInput = inputUnit.id
      setInputUnitId(unit.id)
      setTargetUnitId(prevInput)
    }
  }

  const handleQuickOffset = (deltaBase: number) => {
    if (!evalResult.ok) return
    const currentBase = inputUnit.toBaseFn
      ? inputUnit.toBaseFn(evalResult.value)
      : evalResult.value * inputUnit.toBase
    const nextBase = currentBase + deltaBase
    const nextVal = inputUnit.fromBaseFn ? inputUnit.fromBaseFn(nextBase) : nextBase / inputUnit.toBase
    setRawInput(formatNumber(nextVal, { mode: 'auto', precision: 6 }))
  }

  const handleCopy = (formatted: string, symbol: string) => {
    void copyTextToClipboard(formatted, onNotify, `${formatted} (${symbol})`)
  }

  const appendOp = (op: string) => {
    setRawInput((prev) => `${prev}${op}`)
  }

  const renderUnitRow = (unit: UnitDef) => {
    const isPinned = pinnedUnitIds.includes(unit.id)
    const isTarget = unit.id === targetUnit.id
    const numericVal = evalResult.ok ? convertUnit(evalResult.value, inputUnit, unit) : NaN
    const formatted = Number.isFinite(numericVal) ? formatNumber(numericVal, formatConfig) : '—'
    const fraction =
      converter.fractionUnitId === unit.id && Number.isFinite(numericVal)
        ? toNearestFraction(numericVal)
        : null

    return (
      <div
        key={unit.id}
        className={`unit-row ${isTarget ? 'is-target' : ''}`}
      >
        <div className="unit-row-left">
          <button
            type="button"
            className={`pin-mini-btn ${isPinned ? 'pinned' : ''}`}
            aria-label={isPinned ? `Unpin ${unit.name}` : `Pin ${unit.name}`}
            onClick={() => onTogglePinUnit(unit.id)}
          >
            <Star size={16} fill={isPinned ? 'currentColor' : 'none'} />
          </button>
          <div className="unit-meta" onClick={() => setTargetUnitId(unit.id)} style={{ cursor: 'pointer' }}>
            <div className="unit-sym-line">
              <span className="unit-symbol">{unit.symbol}</span>
              {unit.note && <span className="unit-note">{unit.note}</span>}
            </div>
            <span className="unit-name">{unit.name}</span>
          </div>
        </div>

        <div className="unit-row-right">
          <button
            type="button"
            className="unit-val-btn"
            title="Tap to copy value"
            onClick={() => {
              if (Number.isFinite(numericVal)) handleCopy(formatted, unit.symbol)
            }}
          >
            <span className="unit-val-num">{formatted}</span>
            {fraction && (
              <span className="unit-fraction">
                {fraction.exact ? '= ' : '≈ '}
                {fraction.label}
              </span>
            )}
          </button>
          {Number.isFinite(numericVal) && (
            <CopyButton
              value={formatted}
              label={`${formatted} (${unit.symbol})`}
              onNotify={onNotify}
              ariaLabel={`Copy ${unit.symbol} value`}
            />
          )}
          <button
            type="button"
            className={`row-action-btn ${isTarget ? 'active' : ''}`}
            title={`Swap ${unit.symbol} value into input`}
            aria-label={`Swap ${unit.symbol} value into input`}
            onClick={() => handleSwapToTargetValue(unit)}
          >
            <ArrowUpDown size={15} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <main className="page-body">
      {showFormatBar && (
        <FormatBar
          config={formatConfig}
          onModeChange={onModeChange}
          onPrecisionChange={onPrecisionChange}
        />
      )}

      {/* Input Panel */}
      <section className="panel" aria-label={`${converter.name} input`}>
        <div className="converter-input-row">
          <div className="input-with-paste expr-paste-wrap">
            <input
              id={`converter-input-${converter.id}`}
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="expr-input"
              value={rawInput}
              placeholder="0 or 3/8 or 12.5*4"
              onChange={(e) => setRawInput(e.target.value)}
            />
            <PasteButton
              onPaste={setRawInput}
              onNotify={onNotify}
              ariaLabel={`Paste into ${converter.name} input`}
            />
          </div>
          <select
            id={`converter-unit-${converter.id}`}
            className="unit-select"
            aria-label="Input unit"
            value={inputUnit.id}
            onChange={(e) => {
              const nextId = e.target.value
              if (nextId === targetUnit.id) {
                setTargetUnitId(inputUnit.id)
              }
              setInputUnitId(nextId)
            }}
          >
            {converter.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.symbol}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="swap-btn"
            title={`Swap input unit (${inputUnit.symbol}) with target (${targetUnit.symbol})`}
            aria-label={`Swap ${inputUnit.symbol} and ${targetUnit.symbol}`}
            onClick={handleSwapUnits}
          >
            <ArrowUpDown size={19} />
          </button>
        </div>

        <div className="eval-meta-row">
          {evalResult.ok ? (
            evalResult.isExpression ? (
              <span className="eval-preview-group">
                <button
                  type="button"
                  className="eval-preview-btn"
                  onClick={() => handleCopy(formatNumber(evalResult.value, formatConfig), inputUnit.symbol)}
                >
                  = {formatNumber(evalResult.value, formatConfig)} {inputUnit.symbol}
                </button>
                <CopyButton
                  value={formatNumber(evalResult.value, formatConfig)}
                  label={`${formatNumber(evalResult.value, formatConfig)} (${inputUnit.symbol})`}
                  onNotify={onNotify}
                  ariaLabel="Copy evaluated expression"
                />
              </span>
            ) : (
              <span className="target-indicator">
                Swap target: <strong className="mono">{targetUnit.symbol}</strong>
              </span>
            )
          ) : rawInput.trim() ? (
            <span className="eval-error">{evalResult.error}</span>
          ) : (
            <span className="target-indicator">Enter a number or math expression</span>
          )}

          {converter.fractionUnitId === inputUnit.id && evalResult.ok && (() => {
            const frac = toNearestFraction(evalResult.value)
            return frac ? (
              <span className="unit-fraction">
                {frac.exact ? '= ' : '≈ '}
                {frac.label}
              </span>
            ) : null
          })()}
        </div>

        {/* Quick Inline Math Keys */}
        <div className="op-strip">
          {QUICK_OPS.map((op) => (
            <button
              key={op}
              type="button"
              className="op-key"
              onClick={() => appendOp(op)}
            >
              {op}
            </button>
          ))}
          <button
            type="button"
            className="op-key secondary"
            onClick={() => setRawInput('')}
          >
            CLR
          </button>
        </div>

        {/* Optional Quick Offsets (e.g. Gauge <-> Absolute Pressure) */}
        {converter.quickOffsets && (
          <div className="op-strip" style={{ marginTop: 8 }}>
            {converter.quickOffsets.map((off) => (
              <button
                key={off.label}
                type="button"
                className="op-key secondary"
                style={{ flex: 1 }}
                onClick={() => handleQuickOffset(off.deltaBase)}
              >
                {off.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Pinned / Favorite Units */}
      {pinnedUnits.length > 0 && (
        <section>
          <div className="section-header">
            <h2 className="section-label">Favorite Units</h2>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Tap value to copy · ⇅ to swap
            </span>
          </div>
          <div className="unit-list">{pinnedUnits.map(renderUnitRow)}</div>
        </section>
      )}

      {/* All Other Units */}
      {unpinnedUnits.length > 0 && (
        <section>
          <div className="section-header">
            <h2 className="section-label">All Other Units</h2>
          </div>
          <div className="unit-list">{unpinnedUnits.map(renderUnitRow)}</div>
        </section>
      )}
    </main>
  )
}
