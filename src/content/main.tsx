import type {
  PageAnalysis,
  CaptchaDetection,
  BotProtection,
  FormAnalysis,
  FieldInfo,
  ShadowRootInfo,
  HoneypotField,
  IframeInfo,
  FillResult,
} from '@/types/scraper'
import { johnDoe, type UserProfile } from '@/johndoe'

// ─── Signatures ──────────────────────────────────────────────────────────────

const CAPTCHA_ELEMENTS = [
  { selector: '.g-recaptcha', type: 'reCAPTCHA v2', desc: "Checkbox 'I'm not a robot'" },
  { selector: '.h-captcha, [data-hcaptcha-widget-id]', type: 'hCaptcha', desc: 'Image selection challenge' },
  { selector: '.cf-turnstile', type: 'Cloudflare Turnstile', desc: 'Turnstile challenge (may be invisible)' },
  { selector: '[data-aws-waf-token], #AwsWafCaptcha', type: 'AWS WAF CAPTCHA', desc: 'AWS WAF bot challenge' },
  // Must be last — catches remaining [data-sitekey] that aren't hCaptcha/Turnstile
  { selector: '[data-sitekey]:not(.h-captcha):not(.cf-turnstile)', type: 'reCAPTCHA', desc: 'reCAPTCHA widget' },
]

const CAPTCHA_IFRAME_PATTERNS = [
  { host: 'google.com/recaptcha', type: 'reCAPTCHA', desc: 'Google reCAPTCHA iframe' },
  { host: 'recaptcha.net', type: 'reCAPTCHA', desc: 'Google reCAPTCHA (alt domain)' },
  { host: 'hcaptcha.com', type: 'hCaptcha', desc: 'hCaptcha iframe' },
  { host: 'challenges.cloudflare.com', type: 'Cloudflare Turnstile', desc: 'Cloudflare challenge iframe' },
  { host: 'arkoselabs.com', type: 'Arkose Labs', desc: 'Arkose Labs puzzle CAPTCHA' },
  { host: 'funcaptcha.com', type: 'FunCaptcha', desc: 'FunCaptcha puzzle iframe' },
  { host: 'captcha-delivery.com', type: 'DataDome', desc: 'DataDome CAPTCHA iframe' },
  { host: 'service.mtcaptcha.com', type: 'MTCaptcha', desc: 'MTCaptcha iframe' },
]

const BOT_SCRIPT_SIGNATURES: Array<{
  patterns: string[]
  name: string
  desc: string
  severity: 'low' | 'medium' | 'high'
}> = [
  {
    patterns: ['datadome.co/', 'ddjskey', '/dd.js'],
    name: 'DataDome',
    desc: 'Real-time bot detection. Monitors mouse movement, keyboard rhythm, scroll behavior, and timing patterns.',
    severity: 'high',
  },
  {
    patterns: ['px.js', 'perimeterx.com', '/_pxvid', '_px.js'],
    name: 'PerimeterX / HUMAN',
    desc: 'Browser fingerprinting + behavioral analysis. Tracks cursor movement, typing cadence, and interaction timing.',
    severity: 'high',
  },
  {
    patterns: ['_abck=', 'bm_sz=', 'ak_bmsc=', '/akam/'],
    name: 'Akamai Bot Manager',
    desc: 'Cookie-based bot detection. Sends encrypted behavioral telemetry on every request.',
    severity: 'high',
  },
  {
    patterns: ['incapsula', 'imperva', 'reese84'],
    name: 'Imperva (Incapsula)',
    desc: 'Bot detection and DDoS protection. May trigger JavaScript challenges before allowing access.',
    severity: 'high',
  },
  {
    patterns: ['arkoselabs.com', 'funcaptcha'],
    name: 'Arkose Labs',
    desc: 'Behavioral risk engine + interactive challenges. May show 3D puzzles before form submission.',
    severity: 'high',
  },
  {
    patterns: ['recaptcha/api.js?render=', 'grecaptcha.execute(', 'grecaptcha.ready('],
    name: 'reCAPTCHA v3 (invisible)',
    desc: 'Invisible score-based CAPTCHA. A score below 0.5 silently blocks submission — browse naturally, no rush.',
    severity: 'medium',
  },
  {
    patterns: ['fingerprintjs', 'fingerprint.com/v', 'fpjs.io'],
    name: 'FingerprintJS Pro',
    desc: 'Browser fingerprinting for identity and fraud detection. Tracks canvas, WebGL, fonts, and plugins.',
    severity: 'medium',
  },
  {
    patterns: ['shape.js', 'f5.com/shape', '_fs_uid'],
    name: 'Shape Security (F5)',
    desc: 'Dynamically renames form field attributes on every page load. Field names/ids change each visit.',
    severity: 'high',
  },
  {
    patterns: ['kasada.io', 'kpsdk', '149e9513-01fa'],
    name: 'Kasada',
    desc: 'Obfuscated JavaScript challenges. Validates browser environment integrity before allowing submission.',
    severity: 'high',
  },
  {
    patterns: ['queue-it.net', 'queueit.com'],
    name: 'Queue-it',
    desc: 'Virtual waiting room. May delay or queue your session during high traffic.',
    severity: 'low',
  },
  {
    patterns: ['cloudflare.com/cdn-cgi/challenge-platform', 'cf-mitigated'],
    name: 'Cloudflare Bot Management',
    desc: 'Enterprise Cloudflare bot detection. May inject JavaScript challenges.',
    severity: 'medium',
  },
  {
    patterns: ['distilnetworks', '_distilPublisherId'],
    name: 'Distil Networks',
    desc: 'Bot detection service (now part of Imperva).',
    severity: 'medium',
  },
]

const ATS_IFRAME_PATTERNS = [
  { host: 'boards.greenhouse.io', name: 'Greenhouse' },
  { host: 'greenhouse.io', name: 'Greenhouse' },
  { host: 'jobs.lever.co', name: 'Lever' },
  { host: 'lever.co', name: 'Lever' },
  { host: 'myworkdayjobs.com', name: 'Workday' },
  { host: 'smartrecruiters.com', name: 'SmartRecruiters' },
  { host: 'jobvite.com', name: 'Jobvite' },
  { host: 'icims.com', name: 'iCIMS' },
  { host: 'bamboohr.com', name: 'BambooHR' },
  { host: 'taleo.net', name: 'Oracle Taleo' },
  { host: 'successfactors', name: 'SAP SuccessFactors' },
  { host: 'ashbyhq.com', name: 'Ashby' },
  { host: 'applytojob.com', name: 'JazzHR' },
  { host: 'recruitee.com', name: 'Recruitee' },
  { host: 'workable.com', name: 'Workable' },
  { host: 'eightfold.ai', name: 'Eightfold AI' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getSelector(el: Element): string {
  const tag = el.tagName.toLowerCase()
  const id = el.id ? `#${el.id}` : ''
  const cls = el.classList.length ? `.${[...el.classList].slice(0, 2).join('.')}` : ''
  return `${tag}${id || cls}`
}

function getFieldLabel(el: Element): string {
  const ariaLabel = el.getAttribute('aria-label')?.trim()
  if (ariaLabel) return ariaLabel

  const labelledBy = el.getAttribute('aria-labelledby')
  if (labelledBy) {
    const text = labelledBy
      .split(' ')
      .map(id => document.getElementById(id)?.textContent?.trim())
      .filter(Boolean)
      .join(' ')
    if (text) return text
  }

  if (el.id) {
    try {
      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`)
      const text = label?.textContent?.trim()
      if (text) return text
    } catch { /* ignore invalid id */ }
  }

  const parentLabel = el.closest('label')?.textContent?.trim()
  if (parentLabel) return parentLabel

  return el.getAttribute('placeholder')?.trim()
    || el.getAttribute('name')
    || el.id
    || '(unlabeled)'
}

// CSS-based honeypot detection causes massive false positives: frameworks like Google Forms
// hide radio/checkbox inputs with opacity:0 for custom styling, and conditional inputs
// (e.g. "Other:" text fields) start as display:none and are shown by JS — neither is a trap.
// Only suspicious name/id patterns are reliable honeypot signals.
function checkHoneypot(el: Element): { is: boolean; reason: string } {
  const name = (el.getAttribute('name') || '').toLowerCase()
  const id = el.id.toLowerCase()
  if (/\bhoneypot\b|bot_field|bot_check|trap_field|\bspam\b|_gotcha|h_email|confirm_email_2|url_2|email_2|phone_2|website2$/i.test(`${name} ${id}`)) {
    return { is: true, reason: `suspicious name: "${name || id}"` }
  }
  return { is: false, reason: '' }
}

// Detect inputs that are CSS-hidden (not radio/checkbox which use this pattern legitimately,
// and not type=hidden which has its own `hidden` flag). These are conditional fields
// revealed by JavaScript — not honeypots, just informational.
function isCssHidden(el: Element): boolean {
  try {
    const type = (el.getAttribute('type') || '').toLowerCase()
    if (type === 'radio' || type === 'checkbox' || type === 'hidden') return false
    const style = window.getComputedStyle(el)
    if (style.display === 'none') return true
    if (style.visibility === 'hidden') return true
    if (parseFloat(style.opacity) === 0) return true
    if (style.position !== 'static') {
      if (parseFloat(style.left) < -200 || parseFloat(style.top) < -200) return true
    }
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) return true
  } catch { /* getComputedStyle may fail in edge cases */ }
  return false
}

function analyzeField(el: Element, inShadowDom = false, shadowDepth = 0): FieldInfo {
  const honey = checkHoneypot(el)
  const inputEl = el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  const tag = el.tagName.toLowerCase()
  const type = tag === 'input' ? ((inputEl as HTMLInputElement).type || 'text') : tag

  return {
    tag,
    type,
    name: el.getAttribute('name') || '',
    id: el.id,
    label: getFieldLabel(el),
    required: inputEl.required || el.hasAttribute('required'),
    hidden: type === 'hidden',
    honeypot: honey.is,
    honeypotReason: honey.reason,
    conditionallyHidden: !honey.is && isCssHidden(el),
    autocomplete: el.getAttribute('autocomplete') || '',
    inShadowDom,
    shadowDepth,
  }
}

function traverseShadow(
  root: ShadowRoot,
  hostSelector: string,
  depth: number,
  allShadows: ShadowRootInfo[],
  allShadowFields: FieldInfo[],
) {
  root.querySelectorAll('input, select, textarea').forEach(el => {
    allShadowFields.push(analyzeField(el, true, depth))
  })

  root.querySelectorAll('*').forEach(el => {
    if (el.shadowRoot) {
      const sel = `${hostSelector} > ${getSelector(el)}`
      allShadows.push({
        hostSelector: sel,
        depth: depth + 1,
        elementCount: el.shadowRoot.querySelectorAll('*').length,
        formCount: el.shadowRoot.querySelectorAll('form').length,
        inputCount: el.shadowRoot.querySelectorAll('input, select, textarea').length,
      })
      traverseShadow(el.shadowRoot, sel, depth + 1, allShadows, allShadowFields)
    }
  })
}

// ─── Main Analyzer ───────────────────────────────────────────────────────────

function analyzePage(): PageAnalysis {
  // CAPTCHAs — element-based
  const captchas: CaptchaDetection[] = []
  const seenCaptchaSelectors = new Set<string>()

  for (const { selector, type, desc } of CAPTCHA_ELEMENTS) {
    for (const el of document.querySelectorAll(selector)) {
      const sel = getSelector(el)
      if (!seenCaptchaSelectors.has(sel)) {
        seenCaptchaSelectors.add(sel)
        captchas.push({ type, method: 'element', selector: sel, description: desc })
      }
    }
  }

  // iFrames
  const iframeEls = Array.from(document.querySelectorAll('iframe'))
  const iframes: IframeInfo[] = iframeEls.map(iframe => {
    const src = iframe.src || iframe.getAttribute('src') || ''
    const captchaMatch = CAPTCHA_IFRAME_PATTERNS.find(p => src.includes(p.host))
    const atsMatch = ATS_IFRAME_PATTERNS.find(p => src.includes(p.host))

    if (captchaMatch) {
      captchas.push({ type: captchaMatch.type, method: 'iframe', src, description: captchaMatch.desc })
    }

    let sameOrigin = false
    try { sameOrigin = iframe.contentDocument !== null } catch { /* cross-origin */ }

    return { src, sameOrigin, ats: atsMatch?.name ?? null, isCaptcha: !!captchaMatch }
  })

  // Bot protection — script src + inline content + cookies
  const botProtections: BotProtection[] = []
  const scriptContent = Array.from(document.querySelectorAll('script'))
    .map(s => (s.src + ' ' + (s.textContent || '')).toLowerCase())
    .join('\n')
  const cookieStr = document.cookie.toLowerCase()

  for (const { patterns, name, desc, severity } of BOT_SCRIPT_SIGNATURES) {
    const hit = patterns.find(p => scriptContent.includes(p.toLowerCase()))
    if (hit) {
      botProtections.push({ name, description: desc, evidence: hit, severity })
    }
  }

  // Cookie-based signals
  if ((cookieStr.includes('datadome') || cookieStr.includes('dd_s')) && !botProtections.find(b => b.name === 'DataDome')) {
    botProtections.push({ name: 'DataDome', description: 'DataDome session cookie detected.', evidence: 'cookie:datadome', severity: 'high' })
  }
  if (cookieStr.includes('_abck') && !botProtections.find(b => b.name === 'Akamai Bot Manager')) {
    botProtections.push({ name: 'Akamai Bot Manager', description: 'Akamai bot sensor cookie (_abck) detected.', evidence: 'cookie:_abck', severity: 'high' })
  }

  // Shadow DOM — full recursive traversal
  const shadowDoms: ShadowRootInfo[] = []
  const shadowFields: FieldInfo[] = []

  document.querySelectorAll('*').forEach(el => {
    if (el.shadowRoot) {
      const sel = getSelector(el)
      shadowDoms.push({
        hostSelector: sel,
        depth: 1,
        elementCount: el.shadowRoot.querySelectorAll('*').length,
        formCount: el.shadowRoot.querySelectorAll('form').length,
        inputCount: el.shadowRoot.querySelectorAll('input, select, textarea').length,
      })
      traverseShadow(el.shadowRoot, sel, 1, shadowDoms, shadowFields)
    }
  })

  // Forms — standard DOM
  const forms: FormAnalysis[] = Array.from(document.querySelectorAll('form')).map((form, idx) => ({
    index: idx,
    id: form.id,
    name: form.getAttribute('name') || '',
    action: form.action,
    method: (form.method || 'GET').toUpperCase(),
    fields: Array.from(form.querySelectorAll('input, select, textarea')).map(el => analyzeField(el, false, 0)),
    inShadowDom: false,
  }))

  // Shadow DOM fields as a virtual form entry
  if (shadowFields.length > 0) {
    forms.push({
      index: forms.length,
      id: '__shadow_dom__',
      name: 'Shadow DOM Fields',
      action: '',
      method: '',
      fields: shadowFields,
      inShadowDom: true,
    })
  }

  // Honeypots
  const honeypots: HoneypotField[] = forms.flatMap(f =>
    f.fields
      .filter(field => field.honeypot)
      .map(field => ({
        label: field.label || field.name || field.id,
        reason: field.honeypotReason,
        formId: f.id || `form-${f.index}`,
      }))
  )

  const allFields = forms.flatMap(f => f.fields)

  return {
    url: window.location.href,
    title: document.title,
    scrapedAt: new Date().toISOString(),
    stats: {
      totalElements: document.querySelectorAll('*').length,
      totalForms: document.querySelectorAll('form').length,
      totalFields: allFields.length,
      totalIframes: iframeEls.length,
      totalScripts: document.querySelectorAll('script').length,
      shadowRoots: shadowDoms.length,
      honeypots: honeypots.length,
      captchas: captchas.length,
      botProtections: botProtections.length,
    },
    captchas,
    botProtections,
    forms,
    shadowDoms,
    honeypots,
    iframes,
  }
}

// ─── Form Filler ─────────────────────────────────────────────────────────────

type ProfileKey = keyof UserProfile

interface FieldMapping {
  patterns: RegExp[]
  key: ProfileKey
}

// Ordered from most-specific to least-specific so longer names win over short ones
const FIELD_MAPPINGS: FieldMapping[] = [
  // Name
  { patterns: [/first[\s_-]?name/i, /given[\s_-]?name/i, /\bfname\b/i], key: 'firstName' },
  { patterns: [/last[\s_-]?name/i, /sur[\s_-]?name/i, /family[\s_-]?name/i, /\blname\b/i], key: 'lastName' },
  { patterns: [/full[\s_-]?name/i, /^name$/i, /your[\s_-]?name/i], key: 'fullName' },

  // Contact
  { patterns: [/\bemail\b/i, /e[\s_-]?mail[\s_-]?address/i], key: 'email' },
  { patterns: [/\bphone\b/i, /\bmobile\b/i, /\btelephone\b/i, /\b(tele)?cel+\b/i], key: 'phone' },

  // Identity
  { patterns: [/date[\s_-]?of[\s_-]?birth/i, /\bdob\b/i, /birth[\s_-]?date/i, /\bbirthday\b/i], key: 'dateOfBirth' },
  { patterns: [/\bgender\b/i, /\bsex\b(?!ual)/i], key: 'gender' },
  { patterns: [/\bnationality\b/i, /\bcitizenship\b/i], key: 'nationality' },

  // Address (most-specific first)
  { patterns: [/address[\s_-]?line[\s_-]?2/i, /address2/i, /\bapt\b/i, /\bapartment\b/i, /\bsuite\b/i], key: 'addressLine2' },
  { patterns: [/address[\s_-]?line[\s_-]?1/i, /address1/i, /street[\s_-]?address/i, /\baddress\b/i], key: 'address' },
  { patterns: [/\bcity\b/i, /\btown\b/i, /\blocality\b/i], key: 'city' },
  { patterns: [/\bcounty\b/i, /\bstate\b/i, /\bprovince\b/i, /\bregion\b/i], key: 'county' },
  { patterns: [/\bcountry\b/i], key: 'country' },
  { patterns: [/post[\s_-]?code/i, /zip[\s_-]?code/i, /postal[\s_-]?code/i, /\bzip\b/i], key: 'postcode' },

  // Professional
  { patterns: [/job[\s_-]?title/i, /current[\s_-]?title/i, /position[\s_-]?title/i, /\btitle\b/i], key: 'currentTitle' },
  { patterns: [/current[\s_-]?(employer|company|organization)/i, /\bemployer\b/i, /company[\s_-]?name/i], key: 'currentEmployer' },
  { patterns: [/years[\s_-]?(of[\s_-]?)?experience/i, /experience[\s_-]?years/i, /how[\s_-]?many[\s_-]?years/i], key: 'yearsExperience' },
  { patterns: [/expected[\s_-]?salary/i, /desired[\s_-]?salary/i, /salary[\s_-]?expect/i, /\bsalary\b/i, /\bcompensation\b/i], key: 'salaryExpected' },
  { patterns: [/notice[\s_-]?period/i], key: 'noticePeriod' },
  { patterns: [/start[\s_-]?date/i, /available[\s_-]?from/i, /\bavailability\b/i], key: 'availableFrom' },
  { patterns: [/right[\s_-]?to[\s_-]?work/i, /work[\s_-]?auth/i, /authorized[\s_-]?to[\s_-]?work/i, /work[\s_-]?permit/i, /work[\s_-]?eligib/i], key: 'workAuthorized' },
  { patterns: [/\bsponsorship\b/i, /visa[\s_-]?sponsor/i, /require[\s_-]?sponsor/i, /need[\s_-]?sponsor/i], key: 'requireSponsorship' },

  // Online presence
  { patterns: [/\blinkedin\b/i], key: 'linkedin' },
  { patterns: [/\bgithub\b/i], key: 'github' },
  { patterns: [/\bwebsite\b/i, /\bportfolio\b/i, /personal[\s_-]?url/i, /\bhomepage\b/i], key: 'website' },

  // Education
  { patterns: [/\buniversity\b/i, /\bcollege\b/i, /\binstitution\b/i, /alma[\s_-]?mater/i, /school[\s_-]?name/i], key: 'university' },
  { patterns: [/\bdegree\b/i, /\bqualification\b/i, /education[\s_-]?level/i, /highest[\s_-]?education/i], key: 'degree' },
  { patterns: [/field[\s_-]?of[\s_-]?study/i, /\bmajor\b/i, /\bdiscipline\b/i, /course[\s_-]?of[\s_-]?study/i], key: 'degreeField' },
  { patterns: [/graduation[\s_-]?year/i, /year[\s_-]?of[\s_-]?grad/i, /\bgrad[\s_-]?year\b/i], key: 'graduationYear' },
  { patterns: [/\bgpa\b/i, /grade[\s_-]?point[\s_-]?average/i], key: 'gpa' },

  // Content
  { patterns: [/\bskills\b/i, /key[\s_-]?skills/i, /technical[\s_-]?skills/i, /competenc/i], key: 'skills' },
  { patterns: [/professional[\s_-]?summary/i, /about[\s_-]?me/i, /\bsummary\b/i, /\bprofile\b/i, /\bbio\b/i], key: 'summary' },
  { patterns: [/cover[\s_-]?letter/i, /motivation[\s_-]?letter/i, /why[\s_-]?(do[\s_-]?you|are[\s_-]?you|apply)/i, /\bmessage\b/i, /tell[\s_-]?us[\s_-]?about/i], key: 'coverLetter' },

  // EEO
  { patterns: [/\bethnicity\b/i, /ethnic[\s_-]?background/i, /\brace\b/i], key: 'ethnicity' },
  { patterns: [/\bveteran\b/i, /military[\s_-]?status/i, /armed[\s_-]?forces/i], key: 'veteranStatus' },
  { patterns: [/\bdisabilit/i, /\bdisabled\b/i], key: 'disability' },
]

function getFieldHint(el: Element): string {
  const input = el as HTMLInputElement
  const labelFor = input.id
    ? (() => { try { return document.querySelector(`label[for="${CSS.escape(input.id)}"]`)?.textContent || '' } catch { return '' } })()
    : ''
  return [
    input.name,
    input.id,
    input.placeholder,
    el.getAttribute('aria-label'),
    el.getAttribute('data-label'),
    el.closest('label')?.textContent,
    labelFor,
    el.getAttribute('aria-labelledby')
      ? document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent
      : '',
  ].filter(Boolean).join(' ')
}

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

function findBestSelectOption(select: HTMLSelectElement, value: string): string | null {
  const options = Array.from(select.options).filter(o => o.value !== '' && o.value !== '0')
  const lower = value.toLowerCase()

  // Exact value/text match
  for (const o of options) {
    if (o.value.toLowerCase() === lower || o.text.toLowerCase() === lower) return o.value
  }
  // Contains match
  for (const o of options) {
    if (o.text.toLowerCase().includes(lower) || lower.includes(o.text.toLowerCase())) return o.value
  }
  return null
}

function fillForm(): FillResult {
  const profile = johnDoe
  const selectors = 'input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]), select, textarea'
  const fields = document.querySelectorAll<HTMLElement>(selectors)

  let filled = 0
  const fileFields: string[] = []
  const handledRadioGroups = new Set<string>()

  for (const el of fields) {
    const input = el as HTMLInputElement
    const type = input.type?.toLowerCase() || el.tagName.toLowerCase()

    if (type === 'file') {
      fileFields.push(getFieldLabel(el) || input.name || input.id || 'file input')
      continue
    }

    const hint = getFieldHint(el)
    if (!hint.trim()) continue

    let matchedKey: ProfileKey | undefined
    for (const { patterns, key } of FIELD_MAPPINGS) {
      if (patterns.some(p => p.test(hint))) { matchedKey = key; break }
    }
    if (!matchedKey) continue

    const value = profile[matchedKey]
    if (!value) continue

    if (el.tagName === 'SELECT') {
      const optVal = findBestSelectOption(el as HTMLSelectElement, value)
      if (optVal !== null) {
        ;(el as HTMLSelectElement).value = optVal
        el.dispatchEvent(new Event('change', { bubbles: true }))
        filled++
      }
    } else if (type === 'radio') {
      const groupName = input.name
      if (handledRadioGroups.has(groupName)) continue
      handledRadioGroups.add(groupName)

      const radios = document.querySelectorAll<HTMLInputElement>(`input[type=radio][name="${CSS.escape(groupName)}"]`)
      for (const r of radios) {
        const rHint = (r.value + ' ' + getFieldLabel(r)).toLowerCase()
        if (rHint.includes(value.toLowerCase()) || value.toLowerCase().includes(r.value.toLowerCase())) {
          r.checked = true
          r.dispatchEvent(new Event('change', { bubbles: true }))
          filled++
          break
        }
      }
    } else if (type === 'checkbox') {
      const truthy = /\b(yes|true|1)\b/i.test(value)
      input.checked = truthy
      el.dispatchEvent(new Event('change', { bubbles: true }))
      filled++
    } else {
      setNativeValue(el as HTMLInputElement | HTMLTextAreaElement, value)
      filled++
    }
  }

  return { filled, fileFields }
}

// ─── Message Listener ────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'ANALYZE_PAGE') {
    try {
      sendResponse({ success: true, data: analyzePage() })
    } catch (e) {
      sendResponse({ success: false, error: String(e) })
    }
  }
  if (message.type === 'FILL_FORM') {
    try {
      sendResponse({ success: true, result: fillForm() })
    } catch (e) {
      sendResponse({ success: false, error: String(e) })
    }
  }
  return true
})
