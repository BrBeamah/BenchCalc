import { Delete, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import type { CalcHistoryItem } from '../state/useAppState'
import { useSessionState } from '../state/useSessionState'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface CalculatorViewProps {
  history: CalcHistoryItem[]
  angleMode: 'deg' | 'rad'
  formatConfig: FormatConfig
  showFormatBar: boolean
  onAddHistory: (expr: string, value: number) => void
  onClearHistory: () => void
  onToggleAngleMode: () => void
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

const SI_KEYS = ['G', 'M', 'k', 'm', 'u', 'n']
const SCI_KEYS = ['sin(', 'cos(', 'tan(', 'sqrt(', 'log(', 'ln(', 'pi', '^']

export function CalculatorView({
  history,
  angleMode,
  formatConfig,
  showFormatBar,
  onAddHistory,
  onClearHistory,
  onToggleAngleMode,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: CalculatorViewProps) {
  const [expr, setExpr] = useSessionState('calc:expr', '')
  const [showSci, setShowSci] = useSessionState('calc:showSci', true)

  const lastAns = history.length > 0 ? history[0].value : undefined

  const liveEval = useMemo(
    () => (expr.trim() ? evaluateExpression(expr, { ans: lastAns, angleMode }) : null),
    [expr, lastAns, angleMode],
  )

  const insert = (token: string) => {
    setExpr((prev) => prev + token)
  }

  const handleBackspace = () => {
    setExpr((prev) => prev.slice(0, -1))
  }

  const handleEvaluate = () => {
    if (!expr.trim()) return
    const res = evaluateExpression(expr, { ans: lastAns, angleMode })
    if (res.ok) {
      onAddHistory(expr.trim(), res.value)
      setExpr(formatNumber(res.value, { mode: 'auto', precision: 8 }))
    } else {
      onNotify(res.error)
    }
  }

  const handleCopyResult = (val: number) => {
    const formatted = formatNumber(val, formatConfig)
    void copyTextToClipboard(formatted, onNotify)
  }

  return (
    <main className="page-body" style={{ gap: 12 }}>
      {showFormatBar && (
        <FormatBar
          config={formatConfig}
          onModeChange={onModeChange}
          onPrecisionChange={onPrecisionChange}
        />
      )}

      {/* Scrollable Tape */}
      <section>
        <div className="section-header" style={{ marginBottom: 6 }}>
          <h2 className="section-label">Tape History</h2>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="pill-btn accent" onClick={onToggleAngleMode}>
              {angleMode.toUpperCase()}
            </button>
            <button
              type="button"
              className={`pill-btn ${showSci ? 'amber' : ''}`}
              onClick={() => setShowSci((s) => !s)}
            >
              SCI
            </button>
            {history.length > 0 && (
              <button
                type="button"
                className="pill-btn"
                aria-label="Clear tape history"
                onClick={onClearHistory}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="calc-tape">
          {history.length === 0 ? (
            <div className="tape-empty">
              Try <span className="mono">10k * 4.7u</span>, <span className="mono">sqrt(3^2 + 4^2)</span>, or <span className="mono">3/8 + 1/16</span>
            </div>
          ) : (
            history.map((item) => {
              const formattedVal = formatNumber(item.value, formatConfig)
              return (
                <div key={item.id} className="tape-row">
                  <button
                    type="button"
                    className="tape-item"
                    onClick={() => insert(formatNumber(item.value, { mode: 'auto', precision: 8 }))}
                  >
                    <span className="tape-expr">{item.expr}</span>
                    <span className="tape-val">= {formattedVal}</span>
                  </button>
                  <CopyButton
                    value={formattedVal}
                    onNotify={onNotify}
                    ariaLabel={`Copy ${formattedVal}`}
                  />
                </div>
              )
            })
          )}
        </div>
      </section>

      {/* Expression Input + Live Preview */}
      <section className="panel" style={{ padding: 12 }}>
        <div className="input-with-paste expr-paste-wrap">
          <input
            id="calc-expr-input"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="expr-input"
            style={{ width: '100%' }}
            placeholder="0"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleEvaluate()
              }
            }}
          />
          <PasteButton
            onPaste={(txt) => setExpr((prev) => (prev ? `${prev}${txt}` : txt))}
            onNotify={onNotify}
            ariaLabel="Paste into calculator"
          />
        </div>
        <div className="eval-meta-row">
          {liveEval ? (
            liveEval.ok ? (
              <span className="eval-preview-group">
                <button
                  type="button"
                  className="eval-preview-btn"
                  onClick={() => handleCopyResult(liveEval.value)}
                >
                  = {formatNumber(liveEval.value, formatConfig)}
                </button>
                <CopyButton
                  value={formatNumber(liveEval.value, formatConfig)}
                  onNotify={onNotify}
                  ariaLabel="Copy live result"
                />
              </span>
            ) : (
              <span className="eval-error">{liveEval.error}</span>
            )
          ) : (
            <span className="target-indicator">
              {lastAns !== undefined ? `Ans = ${formatNumber(lastAns, formatConfig)}` : 'SI prefixes: G M k m u n'}
            </span>
          )}
        </div>
      </section>

      {/* SI Prefix Strip */}
      <div className="op-strip" style={{ marginTop: 0 }}>
        {SI_KEYS.map((si) => (
          <button key={si} type="button" className="op-key secondary" style={{ flex: 1 }} onClick={() => insert(si)}>
            {si === 'u' ? 'µ' : si}
          </button>
        ))}
        <button type="button" className="op-key secondary" onClick={() => insert('ans')}>
          Ans
        </button>
      </div>

      {/* Scientific Functions */}
      {showSci && (
        <div className="calc-keypad">
          {SCI_KEYS.map((fn) => (
            <button key={fn} type="button" className="calc-key fn" onClick={() => insert(fn)}>
              {fn}
            </button>
          ))}
        </div>
      )}

      {/* Main Numeric Keypad */}
      <div className="calc-keypad">
        <button type="button" className="calc-key danger" onClick={() => setExpr('')}>AC</button>
        <button type="button" className="calc-key op" onClick={() => insert('(')}>(</button>
        <button type="button" className="calc-key op" onClick={() => insert(')')}>)</button>
        <button type="button" className="calc-key op" onClick={() => insert('/')}>÷</button>

        <button type="button" className="calc-key" onClick={() => insert('7')}>7</button>
        <button type="button" className="calc-key" onClick={() => insert('8')}>8</button>
        <button type="button" className="calc-key" onClick={() => insert('9')}>9</button>
        <button type="button" className="calc-key op" onClick={() => insert('*')}>×</button>

        <button type="button" className="calc-key" onClick={() => insert('4')}>4</button>
        <button type="button" className="calc-key" onClick={() => insert('5')}>5</button>
        <button type="button" className="calc-key" onClick={() => insert('6')}>6</button>
        <button type="button" className="calc-key op" onClick={() => insert('-')}>−</button>

        <button type="button" className="calc-key" onClick={() => insert('1')}>1</button>
        <button type="button" className="calc-key" onClick={() => insert('2')}>2</button>
        <button type="button" className="calc-key" onClick={() => insert('3')}>3</button>
        <button type="button" className="calc-key op" onClick={() => insert('+')}>+</button>

        <button type="button" className="calc-key" onClick={() => insert('0')}>0</button>
        <button type="button" className="calc-key" onClick={() => insert('.')}>.</button>
        <button type="button" className="calc-key op" aria-label="Backspace" onClick={handleBackspace}>
          <Delete size={19} style={{ verticalAlign: 'middle' }} />
        </button>
        <button type="button" className="calc-key eq" onClick={handleEvaluate}>=</button>
      </div>
    </main>
  )
}
