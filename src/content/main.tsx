interface ScrapedData {
  url: string
  title: string
  description: string
  scrapedAt: string
  headings: Array<{ level: string; text: string }>
  links: Array<{ text: string; href: string }>
  paragraphs: string[]
}

function scrapePage(): ScrapedData {
  return {
    url: window.location.href,
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
    scrapedAt: new Date().toISOString(),
    headings: Array.from(document.querySelectorAll('h1, h2, h3'))
      .map(el => ({ level: el.tagName.toLowerCase(), text: el.textContent?.trim() ?? '' }))
      .filter(h => h.text),
    links: Array.from(document.querySelectorAll('a[href]'))
      .map(el => ({ text: el.textContent?.trim() ?? '', href: (el as HTMLAnchorElement).href }))
      .filter(l => l.href.startsWith('http')),
    paragraphs: Array.from(document.querySelectorAll('p'))
      .map(el => el.textContent?.trim() ?? '')
      .filter(Boolean),
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'SCRAPE_PAGE') {
    sendResponse({ success: true, data: scrapePage() })
  }
  return true
})
