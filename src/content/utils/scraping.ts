import type { ElementData, PageData } from '@/types/scraping'

export function getCssSelector(el: Element): string {
  if (el.id) return `#${CSS.escape(el.id)}`

  const parts: string[] = []
  let current: Element | null = el

  while (current && current !== document.documentElement) {
    if (current.id) {
      parts.unshift(`#${CSS.escape(current.id)}`)
      break
    }

    let selector = current.tagName.toLowerCase()

    if (current.className) {
      selector += [...current.classList].map((c) => `.${CSS.escape(c)}`).join('')
    }

    const parent = current.parentElement
    if (parent) {
      const sameTag = [...parent.children].filter((s) => s.tagName === current!.tagName)
      if (sameTag.length > 1) {
        selector += `:nth-of-type(${sameTag.indexOf(current) + 1})`
      }
    }

    parts.unshift(selector)
    current = current.parentElement
  }

  return parts.join(' > ')
}

export function getXPath(el: Element): string {
  if (el.id) return `//*[@id="${el.id}"]`

  const parts: string[] = []
  let current: Element | null = el

  while (current && current.nodeType === Node.ELEMENT_NODE) {
    let idx = 1
    let sib = current.previousElementSibling
    while (sib) {
      if (sib.tagName === current.tagName) idx++
      sib = sib.previousElementSibling
    }
    const tag = current.tagName.toLowerCase()
    parts.unshift(idx > 1 ? `${tag}[${idx}]` : tag)
    current = current.parentElement
  }

  return '/' + parts.join('/')
}

export function getElementData(el: Element): ElementData {
  const attributes = [...el.attributes].map((a) => ({ name: a.name, value: a.value }))

  const dataset: Record<string, string> = {}
  if (el instanceof HTMLElement) {
    Object.entries(el.dataset).forEach(([k, v]) => { dataset[k] = v ?? '' })
  }

  let depth = 0
  let p = el.parentElement
  while (p) { depth++; p = p.parentElement }

  return {
    tagName: el.tagName.toLowerCase(),
    id: el.id,
    className: el.className,
    classList: [...el.classList],
    attributes,
    dataset,
    textContent: (el.textContent ?? '').trim().slice(0, 500),
    innerText: el instanceof HTMLElement ? el.innerText.trim().slice(0, 500) : '',
    innerHTML: el.innerHTML.trim().slice(0, 1000),
    outerHTML: el.outerHTML.trim().slice(0, 1200),
    xpath: getXPath(el),
    cssSelector: getCssSelector(el),
    depth,
    childCount: el.children.length,
    href: el instanceof HTMLAnchorElement ? el.href : null,
    src: el instanceof HTMLImageElement ? el.src : null,
    name: el.getAttribute('name'),
    type: el.getAttribute('type'),
  }
}

export function scanPage(): PageData {
  return {
    title: document.title,
    url: window.location.href,

    metaTags: [...document.querySelectorAll('meta')]
      .map((m) => ({
        name: m.getAttribute('name') ?? m.getAttribute('itemprop') ?? '',
        content: m.getAttribute('content') ?? '',
        property: m.getAttribute('property') ?? undefined,
      }))
      .filter((m) => m.name || m.property)
      .slice(0, 30),

    links: [...document.links]
      .map((a) => ({
        href: (a as HTMLAnchorElement).href,
        text: ((a as HTMLAnchorElement).textContent ?? '').trim().slice(0, 100),
        rel: (a as HTMLAnchorElement).rel,
      }))
      .slice(0, 100),

    images: [...document.images]
      .map((img) => ({
        src: img.src,
        alt: img.alt,
        width: img.naturalWidth,
        height: img.naturalHeight,
      }))
      .slice(0, 50),

    tables: [...document.querySelectorAll('table')].map((table) => ({
      headers: [...table.querySelectorAll('th')].map((th) => th.textContent?.trim() ?? ''),
      rows: [...table.querySelectorAll('tr')]
        .map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent?.trim() ?? ''))
        .filter((r) => r.length > 0),
    })),

    forms: [...document.forms].map((form) => ({
      id: form.id,
      action: form.action,
      method: form.method,
      fields: [...form.elements]
        .filter((el) => (el as HTMLInputElement).name)
        .map((el) => {
          const inp = el as HTMLInputElement
          return { name: inp.name, type: inp.type ?? '', value: inp.value ?? '' }
        }),
    })),

    jsonLd: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => {
      try { return [JSON.parse(s.textContent ?? '')] } catch { return [] }
    }),

    headings: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
      .map((h) => ({ level: parseInt(h.tagName[1]), text: h.textContent?.trim() ?? '' }))
      .slice(0, 50),

    elementCount: ['div', 'span', 'p', 'a', 'img', 'button', 'input', 'ul', 'li',
      'section', 'article', 'nav', 'header', 'footer', 'main', 'table', 'form']
      .reduce<Record<string, number>>((acc, tag) => {
        acc[tag] = document.querySelectorAll(tag).length
        return acc
      }, {}),
  }
}
