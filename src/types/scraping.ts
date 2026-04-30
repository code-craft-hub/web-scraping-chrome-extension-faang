export interface AttributeData {
  name: string
  value: string
}

export interface ElementData {
  tagName: string
  id: string
  className: string
  classList: string[]
  attributes: AttributeData[]
  dataset: Record<string, string>
  textContent: string
  innerText: string
  innerHTML: string
  outerHTML: string
  xpath: string
  cssSelector: string
  depth: number
  childCount: number
  href: string | null
  src: string | null
  name: string | null
  type: string | null
}

export interface LinkData {
  href: string
  text: string
  rel: string
}

export interface ImageData {
  src: string
  alt: string
  width: number
  height: number
}

export interface TableData {
  headers: string[]
  rows: string[][]
}

export interface FormFieldData {
  name: string
  type: string
  value: string
}

export interface FormData {
  id: string
  action: string
  method: string
  fields: FormFieldData[]
}

export interface MetaData {
  name: string
  content: string
  property?: string
}

export interface PageData {
  title: string
  url: string
  metaTags: MetaData[]
  links: LinkData[]
  images: ImageData[]
  tables: TableData[]
  forms: FormData[]
  jsonLd: unknown[]
  headings: { level: number; text: string }[]
  elementCount: Record<string, number>
}

export type AppMessage =
  | { type: 'ELEMENT_SELECTED'; data: ElementData }
  | { type: 'PAGE_SCANNED'; data: PageData }
  | { type: 'ACTIVATE_PICKER' }
  | { type: 'DEACTIVATE_PICKER' }
  | { type: 'SCAN_PAGE' }
