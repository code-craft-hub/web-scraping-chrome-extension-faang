import { useState, useEffect } from 'react'
import './App.css'

interface ScrapedData {
  url: string
  title: string
  description: string
  scrapedAt: string
  headings: Array<{ level: string; text: string }>
  links: Array<{ text: string; href: string }>
  paragraphs: string[]
}

type Tab = 'links' | 'headings' | 'paragraphs'

export default function App() {
  const [data, setData] = useState<ScrapedData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('links')

  useEffect(() => {
    chrome.storage.local.get('lastScrape', (result) => {
      if (result.lastScrape) setData(result.lastScrape as ScrapedData)
    })
  }, [])

  async function scrape() {
    setLoading(true)
    setError(null)
    try {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!activeTab.id) throw new Error('No active tab found')
      const response = await chrome.tabs.sendMessage(activeTab.id, { type: 'SCRAPE_PAGE' })
      if (!response?.success) throw new Error('Content script did not respond')
      setData(response.data)
      chrome.storage.local.set({ lastScrape: response.data })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  function download() {
    if (!data) return
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    chrome.downloads.download({
      url,
      filename: `scrape-${data.scrapedAt.slice(0, 10)}.json`,
    })
  }

  function clear() {
    setData(null)
    setError(null)
    chrome.storage.local.remove('lastScrape')
  }

  return (
    <div className="w-[420px] p-4 bg-gray-900 text-white min-h-[200px]">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-base font-bold tracking-wide">Web Scraper</h1>
        <div className="flex gap-2">
          {data && (
            <>
              <button
                onClick={download}
                className="px-2.5 py-1 text-xs bg-emerald-700 hover:bg-emerald-600 rounded transition-colors"
              >
                Export JSON
              </button>
              <button
                onClick={clear}
                className="px-2.5 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors"
              >
                Clear
              </button>
            </>
          )}
          <button
            onClick={scrape}
            disabled={loading}
            className="px-2.5 py-1 text-xs bg-blue-700 hover:bg-blue-600 disabled:opacity-50 rounded transition-colors"
          >
            {loading ? 'Scraping…' : 'Scrape Page'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-3 p-2.5 bg-red-950 border border-red-800 rounded text-xs text-red-300">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="mb-3 p-3 bg-gray-800 rounded-lg text-sm">
            <p className="font-medium truncate">{data.title}</p>
            <p className="text-gray-400 text-xs truncate mt-0.5">{data.url}</p>
            {data.description && (
              <p className="text-gray-300 text-xs mt-1 line-clamp-2">{data.description}</p>
            )}
            <div className="flex gap-4 mt-2 text-xs text-gray-400">
              <span>{data.links.length} links</span>
              <span>{data.headings.length} headings</span>
              <span>{data.paragraphs.length} paragraphs</span>
            </div>
          </div>

          <div className="flex gap-1 mb-2">
            {(['links', 'headings', 'paragraphs'] as Tab[]).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-2.5 py-1 text-xs rounded capitalize transition-colors ${
                  tab === t ? 'bg-blue-700' : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                {t} ({t === 'links' ? data.links.length : t === 'headings' ? data.headings.length : data.paragraphs.length})
              </button>
            ))}
          </div>

          <div className="max-h-52 overflow-y-auto space-y-1 pr-0.5">
            {tab === 'links' && data.links.map((l, i) => (
              <div key={i} className="text-xs p-2 bg-gray-800 rounded">
                <p className="text-blue-300 truncate">{l.text || '(no text)'}</p>
                <p className="text-gray-500 truncate">{l.href}</p>
              </div>
            ))}
            {tab === 'headings' && data.headings.map((h, i) => (
              <div key={i} className="text-xs p-2 bg-gray-800 rounded flex gap-2 items-baseline">
                <span className="text-gray-500 uppercase text-[10px] shrink-0 w-5">{h.level}</span>
                <span className="truncate">{h.text}</span>
              </div>
            ))}
            {tab === 'paragraphs' && data.paragraphs.slice(0, 30).map((p, i) => (
              <div key={i} className="text-xs p-2 bg-gray-800 rounded text-gray-300 line-clamp-2">
                {p}
              </div>
            ))}
          </div>

          <p className="mt-2 text-[10px] text-gray-600">
            Scraped at {new Date(data.scrapedAt).toLocaleTimeString()}
          </p>
        </>
      )}

      {!data && !loading && !error && (
        <p className="text-gray-500 text-xs text-center mt-10">
          Click "Scrape Page" to extract data from the current tab.
        </p>
      )}
    </div>
  )
}
