import { Check, ClipboardPaste, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { copyTextToClipboard, readTextFromClipboard } from '../utils/clipboard'

interface PasteButtonProps {
  onPaste: (text: string) => void
  onNotify?: (msg: string) => void
  ariaLabel?: string
}

export function PasteButton({
  onPaste,
  onNotify,
  ariaLabel = 'Paste from clipboard',
}: PasteButtonProps) {
  return (
    <button
      type="button"
      className="paste-btn"
      title="Paste from clipboard"
      aria-label={ariaLabel}
      onClick={() => {
        void readTextFromClipboard(onPaste, onNotify)
      }}
    >
      <ClipboardPaste size={15} />
    </button>
  )
}

interface CopyButtonProps {
  value: string
  label?: string
  onNotify?: (msg: string) => void
  ariaLabel?: string
  className?: string
}

export function CopyButton({
  value,
  label,
  onNotify,
  ariaLabel = 'Copy value to clipboard',
  className = '',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1200)
    return () => window.clearTimeout(timer)
  }, [copied])

  return (
    <button
      type="button"
      className={`copy-btn ${copied ? 'copied' : ''} ${className}`.trim()}
      title="Copy value"
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation()
        void copyTextToClipboard(value, onNotify, label).then((ok) => {
          if (ok) setCopied(true)
        })
      }}
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  )
}
