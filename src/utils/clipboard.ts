export async function copyTextToClipboard(
  text: string,
  onNotify?: (msg: string) => void,
  label?: string,
): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    onNotify?.(label ? `Copied ${label}` : `Copied ${text}`)
    return true
  } catch {
    onNotify?.(`Copy failed — ${text}`)
    return false
  }
}

export async function readTextFromClipboard(
  onPaste: (text: string) => void,
  onNotify?: (msg: string) => void,
): Promise<void> {
  try {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      onNotify?.('Clipboard paste unavailable')
      return
    }
    const raw = await navigator.clipboard.readText()
    const trimmed = raw.trim()
    if (!trimmed) {
      onNotify?.('Clipboard is empty')
      return
    }
    onPaste(trimmed)
    onNotify?.(`Pasted ${trimmed}`)
  } catch {
    onNotify?.('Clipboard permission denied')
  }
}
