export type Severity = 'low' | 'medium' | 'high'

export interface CaptchaDetection {
  type: string
  method: 'element' | 'iframe'
  selector?: string
  src?: string
  description: string
}

export interface FieldInfo {
  tag: string
  type: string
  name: string
  id: string
  label: string
  required: boolean
  hidden: boolean
  honeypot: boolean
  honeypotReason: string
  conditionallyHidden: boolean
  autocomplete: string
  inShadowDom: boolean
  shadowDepth: number
}

export interface FormAnalysis {
  index: number
  id: string
  name: string
  action: string
  method: string
  fields: FieldInfo[]
  inShadowDom: boolean
}

export interface ShadowRootInfo {
  hostSelector: string
  depth: number
  elementCount: number
  formCount: number
  inputCount: number
}

export interface BotProtection {
  name: string
  description: string
  evidence: string
  severity: Severity
}

export interface HoneypotField {
  label: string
  reason: string
  formId: string
}

export interface FillResult {
  filled: number
  fileFields: string[]
}

export interface IframeInfo {
  src: string
  sameOrigin: boolean
  ats: string | null
  isCaptcha: boolean
}

export interface PageAnalysis {
  url: string
  title: string
  scrapedAt: string
  stats: {
    totalElements: number
    totalForms: number
    totalFields: number
    totalIframes: number
    totalScripts: number
    shadowRoots: number
    honeypots: number
    captchas: number
    botProtections: number
  }
  captchas: CaptchaDetection[]
  botProtections: BotProtection[]
  forms: FormAnalysis[]
  shadowDoms: ShadowRootInfo[]
  honeypots: HoneypotField[]
  iframes: IframeInfo[]
}
