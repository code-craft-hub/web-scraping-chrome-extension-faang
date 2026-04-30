import { useEffect, useRef, useState } from 'react'
import type { AppMessage } from '@/types/scraping'
import { getElementData, scanPage } from '../utils/scraping'
import './App.css'

export default function App() {
  const [pickerActive, setPickerActive] = useState(false)
  const highlightRef = useRef<HTMLDivElement | null>(null)

  // Create the highlight overlay directly on <html> so it overlays the whole page
  useEffect(() => {
    const div = document.createElement('div')
    div.id = 'crx-highlight'
    document.documentElement.appendChild(div)
    highlightRef.current = div
    return () => div.remove()
  }, [])

  useEffect(() => {
    const handler = (msg: AppMessage) => {
      if (msg.type === 'ACTIVATE_PICKER') setPickerActive(true)
      if (msg.type === 'DEACTIVATE_PICKER') setPickerActive(false)
      if (msg.type === 'SCAN_PAGE') {
        chrome.runtime.sendMessage({ type: 'PAGE_SCANNED', data: scanPage() })
      }
    }
    chrome.runtime.onMessage.addListener(handler)
    return () => chrome.runtime.onMessage.removeListener(handler)
  }, [])

  useEffect(() => {
    const h = highlightRef.current
    if (!h) return

    if (!pickerActive) {
      h.style.display = 'none'
      document.documentElement.style.cursor = ''
      return
    }

    document.documentElement.style.cursor = 'crosshair'

    const onOver = (e: MouseEvent) => {
      const t = e.target as Element
      if (t.closest('#crxjs-app') || t.id === 'crx-highlight') return
      const r = t.getBoundingClientRect()
      h.style.cssText = `
        display: block; position: fixed;
        top: ${r.top}px; left: ${r.left}px;
        width: ${r.width}px; height: ${r.height}px;
        outline: 2px solid #3b82f6;
        background: rgba(59,130,246,0.08);
        pointer-events: none; z-index: 2147483646;
        box-sizing: border-box;
      `
    }

    const onClick = (e: MouseEvent) => {
      const t = e.target as Element
      if (t.closest('#crxjs-app') || t.id === 'crx-highlight') return
      e.preventDefault()
      e.stopImmediatePropagation()
      chrome.runtime.sendMessage({ type: 'ELEMENT_SELECTED', data: getElementData(t) })
      setPickerActive(false)
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerActive(false)
    }

    document.addEventListener('mouseover', onOver, true)
    document.addEventListener('click', onClick, true)
    document.addEventListener('keydown', onKey)

    return () => {
      document.documentElement.style.cursor = ''
      document.removeEventListener('mouseover', onOver, true)
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('keydown', onKey)
      if (h) h.style.display = 'none'
    }
  }, [pickerActive])

  if (!pickerActive) return null

  return (
    <div className="crx-hint-bar">
      Click any element &nbsp;·&nbsp; <kbd>Esc</kbd> to cancel
    </div>
  )
}
