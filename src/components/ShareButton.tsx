import toast from 'react-hot-toast'

export async function copy(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(label === 'link' ? 'Link copied without marks' : 'Card code copied')
  } catch {
    window.prompt('Select and copy this ' + label, text)
  }
}

export function ShareButton() {
  return (
    <button id="share-btn" className="primary" title="Copy link without marks" onClick={() => copy(location.href, 'link')}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 15l6-6M11 6l2-2a5 5 0 0 1 7 7l-2 2M6 11l-2 2a5 5 0 0 0 7 7l2-2"/></svg>
      Copy link
    </button>
  )
}
