/**
 * Safe recursive-descent mathematical expression evaluator.
 * Supports arithmetic, parentheses, powers (^ or **), SI suffixes (G, M, k, m, u/µ, n, p),
 * scientific notation (1.5e-3), constants (pi, e, tau, ans), and engineering functions.
 */

export interface EvalOptions {
  ans?: number
  angleMode?: 'deg' | 'rad'
}

export interface EvalResult {
  ok: true
  value: number
  isExpression: boolean
}

export interface EvalError {
  ok: false
  error: string
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; name: string }
  | { type: 'op'; op: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }

const SI_MULTIPLIERS: Record<string, number> = {
  T: 1e12,
  G: 1e9,
  M: 1e6,
  k: 1e3,
  m: 1e-3,
  u: 1e-6,
  µ: 1e-6,
  μ: 1e-6,
  n: 1e-9,
  p: 1e-12,
}

const PLAIN_NUMBER_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/

function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  const s = input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/\*\*/g, '^')

  while (i < s.length) {
    const ch = s[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }

    // Number literal (with optional scientific notation and optional SI suffix)
    if (/\d/.test(ch) || (ch === '.' && i + 1 < s.length && /\d/.test(s[i + 1]))) {
      let start = i
      while (i < s.length && /\d/.test(s[i])) i++
      if (i < s.length && s[i] === '.') {
        i++
        while (i < s.length && /\d/.test(s[i])) i++
      }
      // Scientific notation e.g. 1.5e-3
      if (i < s.length && (s[i] === 'e' || s[i] === 'E')) {
        const expStart = i
        i++
        if (i < s.length && (s[i] === '+' || s[i] === '-')) i++
        const digitsStart = i
        while (i < s.length && /\d/.test(s[i])) i++
        if (i === digitsStart) {
          // Not a valid exponent, rewind so 'e' can be parsed as constant if needed
          i = expStart
        }
      }
      let num = Number(s.slice(start, i))
      if (!Number.isFinite(num)) {
        throw new Error('Number out of range')
      }
      // Check for single-letter SI suffix directly attached to a number (not followed by letters)
      if (
        i < s.length &&
        Object.prototype.hasOwnProperty.call(SI_MULTIPLIERS, s[i]) &&
        (i + 1 >= s.length || !/[a-zA-Z_]/.test(s[i + 1]))
      ) {
        num *= SI_MULTIPLIERS[s[i]]
        i++
      }
      tokens.push({ type: 'num', value: num })
      continue
    }

    // Identifier (function or constant)
    if (/[a-zA-Z_]/.test(ch)) {
      const start = i
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) i++
      tokens.push({ type: 'ident', name: s.slice(start, i).toLowerCase() })
      continue
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' })
      i++
      continue
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' })
      i++
      continue
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' })
      i++
      continue
    }
    if ('+-*/^%'.includes(ch)) {
      tokens.push({ type: 'op', op: ch })
      i++
      continue
    }

    throw new Error(`Unexpected character "${ch}"`)
  }

  return tokens
}

export function evaluateExpression(
  rawInput: string,
  options: EvalOptions = {},
): EvalResult | EvalError {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    return { ok: false, error: 'Empty input' }
  }

  // Handle mixed fractions like "1 3/8" -> "1 + 3/8"
  const normalized = trimmed.replace(/^([+-]?\d+)\s+(\d+\s*\/\s*\d+)$/, '$1 + $2')

  const isExpression = !PLAIN_NUMBER_RE.test(trimmed)

  try {
    const tokens = tokenize(normalized)
    if (tokens.length === 0) {
      return { ok: false, error: 'Empty input' }
    }

    let pos = 0
    const peek = () => tokens[pos]
    const consume = () => tokens[pos++]
    const angleMode = options.angleMode ?? 'deg'
    const toRad = (x: number) => (angleMode === 'deg' ? (x * Math.PI) / 180 : x)
    const fromRad = (x: number) => (angleMode === 'deg' ? (x * 180) / Math.PI : x)

    function parseExpr(): number {
      let left = parseTerm()
      while (peek()?.type === 'op' && (peek() as { op: string }).op.match(/^[+-]$/)) {
        const op = (consume() as { op: string }).op
        const right = parseTerm()
        left = op === '+' ? left + right : left - right
      }
      return left
    }

    function parseTerm(): number {
      let left = parsePower()
      while (true) {
        const next = peek()
        if (next?.type === 'op' && (next.op === '*' || next.op === '/' || next.op === '%')) {
          consume()
          const right = parsePower()
          if (next.op === '*') left *= right
          else if (next.op === '/') {
            if (right === 0) throw new Error('Division by zero')
            left /= right
          } else {
            left %= right
          }
        } else if (next?.type === 'lparen' || next?.type === 'ident') {
          // Implicit multiplication: 2pi, 3(4+5), 2sin(30)
          const right = parsePower()
          left *= right
        } else {
          break
        }
      }
      return left
    }

    function parsePower(): number {
      const base = parseUnary()
      if (peek()?.type === 'op' && (peek() as { op: string }).op === '^') {
        consume()
        const exp = parsePower() // Right-associative: 2^3^2 = 2^9
        return Math.pow(base, exp)
      }
      return base
    }

    function parseUnary(): number {
      const next = peek()
      if (next?.type === 'op' && (next.op === '+' || next.op === '-')) {
        consume()
        const val = parseUnary()
        return next.op === '-' ? -val : val
      }
      return parsePrimary()
    }

    function parsePrimary(): number {
      const tok = peek()
      if (!tok) throw new Error('Unexpected end of expression')

      if (tok.type === 'num') {
        consume()
        return tok.value
      }

      if (tok.type === 'lparen') {
        consume()
        const val = parseExpr()
        if (peek()?.type !== 'rparen') {
          throw new Error('Missing closing parenthesis')
        }
        consume()
        return val
      }

      if (tok.type === 'ident') {
        consume()
        const name = tok.name

        // Function call
        if (peek()?.type === 'lparen') {
          consume()
          const args: number[] = []
          if (peek()?.type !== 'rparen') {
            args.push(parseExpr())
            while (peek()?.type === 'comma') {
              consume()
              args.push(parseExpr())
            }
          }
          if (peek()?.type !== 'rparen') {
            throw new Error(`Missing closing parenthesis in ${name}()`)
          }
          consume()
          return evalFunction(name, args)
        }

        // Constants
        if (name === 'pi') return Math.PI
        if (name === 'e') return Math.E
        if (name === 'tau') return Math.PI * 2
        if (name === 'ans') {
          if (options.ans === undefined || !Number.isFinite(options.ans)) {
            throw new Error('No previous answer (Ans)')
          }
          return options.ans
        }

        throw new Error(`Unknown identifier "${name}"`)
      }

      throw new Error('Invalid syntax')
    }

    function evalFunction(name: string, args: number[]): number {
      const requireArgs = (n: number) => {
        if (args.length !== n) throw new Error(`${name}() expects ${n} argument(s)`)
      }
      switch (name) {
        case 'sqrt':
          requireArgs(1)
          if (args[0] < 0) throw new Error('sqrt of negative number')
          return Math.sqrt(args[0])
        case 'cbrt':
          requireArgs(1)
          return Math.cbrt(args[0])
        case 'abs':
          requireArgs(1)
          return Math.abs(args[0])
        case 'ln':
          requireArgs(1)
          if (args[0] <= 0) throw new Error('ln domain error')
          return Math.log(args[0])
        case 'log':
        case 'log10':
          requireArgs(1)
          if (args[0] <= 0) throw new Error('log domain error')
          return Math.log10(args[0])
        case 'log2':
          requireArgs(1)
          if (args[0] <= 0) throw new Error('log2 domain error')
          return Math.log2(args[0])
        case 'exp':
          requireArgs(1)
          return Math.exp(args[0])
        case 'sin':
          requireArgs(1)
          return Math.sin(toRad(args[0]))
        case 'cos':
          requireArgs(1)
          return Math.cos(toRad(args[0]))
        case 'tan':
          requireArgs(1)
          return Math.tan(toRad(args[0]))
        case 'asin':
          requireArgs(1)
          return fromRad(Math.asin(args[0]))
        case 'acos':
          requireArgs(1)
          return fromRad(Math.acos(args[0]))
        case 'atan':
          requireArgs(1)
          return fromRad(Math.atan(args[0]))
        case 'rad':
          requireArgs(1)
          return (args[0] * Math.PI) / 180
        case 'deg':
          requireArgs(1)
          return (args[0] * 180) / Math.PI
        case 'round':
          requireArgs(1)
          return Math.round(args[0])
        case 'floor':
          requireArgs(1)
          return Math.floor(args[0])
        case 'ceil':
          requireArgs(1)
          return Math.ceil(args[0])
        case 'pow':
          requireArgs(2)
          return Math.pow(args[0], args[1])
        case 'min':
          if (args.length < 1) throw new Error('min() expects at least 1 argument')
          return Math.min(...args)
        case 'max':
          if (args.length < 1) throw new Error('max() expects at least 1 argument')
          return Math.max(...args)
        default:
          throw new Error(`Unknown function "${name}()"`)
      }
    }

    const value = parseExpr()
    if (pos < tokens.length) {
      throw new Error('Unexpected trailing input')
    }
    if (!Number.isFinite(value)) {
      throw new Error('Result is not finite')
    }

    // Eliminate floating-point dust near zero (e.g. sin(pi) -> 0)
    const cleaned = Math.abs(value) < 1e-15 ? 0 : value
    return { ok: true, value: cleaned, isExpression }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid expression' }
  }
}
