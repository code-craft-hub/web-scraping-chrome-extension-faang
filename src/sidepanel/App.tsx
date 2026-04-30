import { useEffect, useState, type ReactNode } from "react";
import type { AppMessage, ElementData, PageData } from "@/types/scraping";
import "./App.css";

// ─── Technique definitions ────────────────────────────────────────────────────

type Category =
  | "css"
  | "xpath"
  | "legacy"
  | "text"
  | "attributes"
  | "traversal";

interface Technique {
  id: string;
  name: string;
  category: Category;
  description: string;
  code: (el: ElementData) => string;
  result: (el: ElementData) => string;
}

const CAT: Record<Category, string> = {
  css: "CSS Selector",
  xpath: "XPath",
  legacy: "Legacy DOM",
  text: "Text Extraction",
  attributes: "Attributes",
  traversal: "Traversal",
};

const CAT_COLOR: Record<Category, string> = {
  css: "#3b82f6",
  xpath: "#8b5cf6",
  legacy: "#6b7280",
  text: "#10b981",
  attributes: "#f59e0b",
  traversal: "#ef4444",
};

const TECHNIQUES: Technique[] = [
  // ── CSS Selectors ────────────────────────────────────────────────────────
  {
    id: "qs",
    name: "querySelector",
    category: "css",
    description:
      "Finds the FIRST element matching any CSS selector. Returns the element or null. The most versatile single-element selector.",
    code: (el) => `document.querySelector('${el.cssSelector}')`,
    result: (el) =>
      `→ <${el.tagName}${el.id ? `#${el.id}` : ""}${el.classList[0] ? `.${el.classList[0]}` : ""}>`,
  },
  {
    id: "qsa",
    name: "querySelectorAll",
    category: "css",
    description:
      "Finds ALL elements matching a CSS selector. Returns a static NodeList (not live). Spread with [...] to use array methods.",
    code: (el) =>
      `// By tag:\n[...document.querySelectorAll('${el.tagName}')]\n\n// By class:\n${el.classList[0] ? `[...document.querySelectorAll('.${el.classList[0]}')]` : "// (no class on this element)"}\n\n// Combined:\n[...document.querySelectorAll('${el.cssSelector}')]`,
    result: (el) =>
      `${el.tagName}: multiple elements on page\n${el.classList[0] ? `.${el.classList[0]}: elements with this class` : ""}`,
  },
  {
    id: "css-attr",
    name: "Attribute Selector",
    category: "css",
    description:
      'Target elements by their attribute values using [attr], [attr="val"], [attr*="val"] (contains), [attr^="val"] (starts-with), [attr$="val"] (ends-with).',
    code: (el) => {
      const a = el.attributes[0];
      if (!a)
        return `// No attributes — example syntax:\ndocument.querySelectorAll('[data-id="123"]')\ndocument.querySelectorAll('[href*="example.com"]')\ndocument.querySelectorAll('[class^="btn"]')`;
      return `// Exact match:\ndocument.querySelectorAll('[${a.name}="${a.value}"]')\n\n// Contains:\ndocument.querySelectorAll('[${a.name}*="${a.value.slice(0, 10)}"]')\n\n// Has attribute (any value):\ndocument.querySelectorAll('[${a.name}]')`;
    },
    result: (el) => {
      const a = el.attributes[0];
      return a
        ? `Attribute: ${a.name}="${a.value}"`
        : "No attributes found on element";
    },
  },
  {
    id: "css-pseudo",
    name: "Pseudo-class Selectors",
    category: "css",
    description:
      "Target elements by their position or state. Useful for scraping repeating structures like lists, tables, and grids.",
    code: (el) =>
      `// Every other row (zebra scraping):\ndocument.querySelectorAll('${el.tagName}:nth-child(odd)')\n\n// First element of type:\ndocument.querySelector('${el.tagName}:first-of-type')\n\n// Direct children only:\ndocument.querySelectorAll('ul > li')\n\n// Immediate following sibling:\ndocument.querySelectorAll('h2 + p')`,
    result: (el) =>
      `Element is at depth ${el.depth} with ${el.childCount} children`,
  },

  // ── XPath ────────────────────────────────────────────────────────────────
  {
    id: "xpath-id",
    name: "XPath — by id",
    category: "xpath",
    description:
      "XPath is more expressive than CSS. document.evaluate() runs the query and returns an XPathResult. FIRST_ORDERED_NODE_TYPE gives one element.",
    code: (el) =>
      el.id
        ? `const result = document.evaluate(\n  '//*[@id="${el.id}"]',\n  document,\n  null,\n  XPathResult.FIRST_ORDERED_NODE_TYPE,\n  null\n)\nconst el = result.singleNodeValue`
        : `// This element has no id.\n// XPath by class example:\ndocument.evaluate(\n  '//*[@class="${el.className}"]',\n  document, null,\n  XPathResult.FIRST_ORDERED_NODE_TYPE, null\n).singleNodeValue`,
    result: (el) =>
      el.id ? `XPath: //*[@id="${el.id}"]` : `No id — XPath: ${el.xpath}`,
  },
  {
    id: "xpath-path",
    name: "XPath — full path",
    category: "xpath",
    description:
      "A precise path expression navigating from the root. Use ORDERED_NODE_SNAPSHOT_TYPE to get all matches and iterate with snapshotItem(i).",
    code: (el) =>
      `// Exact path to this element:\nconst snap = document.evaluate(\n  '${el.xpath}',\n  document, null,\n  XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null\n)\nfor (let i = 0; i < snap.snapshotLength; i++) {\n  console.log(snap.snapshotItem(i))\n}`,
    result: (el) => `XPath: ${el.xpath}`,
  },
  {
    id: "xpath-text",
    name: "XPath — text contains",
    category: "xpath",
    description:
      "XPath can search by text content — something CSS selectors cannot do. Great for scraping pages where elements lack unique classes or ids.",
    code: (el) => {
      const t = el.textContent.trim().slice(0, 25).replace(/"/g, '\\"');
      return t
        ? `// Find by text content:\ndocument.evaluate(\n  '//${el.tagName}[contains(., "${t}")]',\n  document, null,\n  XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null\n)\n\n// Exact text match:\ndocument.evaluate(\n  '//${el.tagName}[text()="${t}"]',\n  document, null,\n  XPathResult.FIRST_ORDERED_NODE_TYPE, null\n).singleNodeValue`
        : `// No text content\n// Example — find links containing "Login":\ndocument.evaluate(\n  '//a[contains(text(),"Login")]',\n  document, null,\n  XPathResult.FIRST_ORDERED_NODE_TYPE, null\n).singleNodeValue`;
    },
    result: (el) =>
      el.textContent
        ? `Text preview: "${el.textContent.trim().slice(0, 60)}"`
        : "Element has no text",
  },
  {
    id: "xpath-attr",
    name: "XPath — attribute query",
    category: "xpath",
    description:
      "XPath attribute predicates are more flexible than CSS. You can combine multiple attribute conditions or query by partial values.",
    code: (el) => {
      const a =
        el.attributes.find((x) => x.name !== "class" && x.name !== "id") ??
        el.attributes[0];
      return a
        ? `// Has attribute:\ndocument.querySelectorAll('[${a.name}]')\n\n// XPath equivalent (more powerful):\ndocument.evaluate(\n  '//${el.tagName}[@${a.name}]',\n  document, null,\n  XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null\n)\n\n// Multiple conditions:\ndocument.evaluate(\n  '//${el.tagName}[@${a.name} and @class]',\n  document, null,\n  XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null\n)`
        : `// Example — all links with rel="nofollow":\ndocument.evaluate(\n  '//a[@rel="nofollow"]',\n  document, null,\n  XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null\n)`;
    },
    result: (el) => {
      const a =
        el.attributes.find((x) => x.name !== "class" && x.name !== "id") ??
        el.attributes[0];
      return a
        ? `Attribute: ${a.name}="${a.value}"`
        : "No non-class attributes";
    },
  },

  // ── Legacy DOM ───────────────────────────────────────────────────────────
  {
    id: "getbyid",
    name: "getElementById",
    category: "legacy",
    description:
      "The fastest DOM lookup — O(1) hash table lookup by id. Predates querySelector but still the best choice when you have a unique id.",
    code: (el) =>
      el.id
        ? `document.getElementById('${el.id}')`
        : `// No id on this element.\n// document.getElementById('some-id')`,
    result: (el) =>
      el.id ? `<${el.tagName}#${el.id}>` : "Element has no id attribute",
  },
  {
    id: "getbyclass",
    name: "getElementsByClassName",
    category: "legacy",
    description:
      "Returns a LIVE HTMLCollection — it updates automatically as the DOM changes. Unlike querySelectorAll which is static. Accepts multiple space-separated classes.",
    code: (el) =>
      el.classList[0]
        ? `// Live collection — updates when DOM changes:\nconst live = document.getElementsByClassName('${el.classList[0]}')\n\n// Multiple classes (AND):\n// document.getElementsByClassName('${el.classList.slice(0, 2).join(" ")}')\n\n// Convert to array for map/filter:\n[...document.getElementsByClassName('${el.classList[0]}')]`
        : `// Element has no classes.\n// document.getElementsByClassName('my-class')`,
    result: (el) =>
      el.classList[0]
        ? `Live HTMLCollection — class: .${el.classList[0]}`
        : "No class names",
  },
  {
    id: "getbytag",
    name: "getElementsByTagName",
    category: "legacy",
    description:
      'Returns a live HTMLCollection of all elements with the given tag. Use "*" to get every element. Very fast — browsers optimize tag lookups.',
    code: (el) =>
      `// All elements of this tag:\n[...document.getElementsByTagName('${el.tagName}')]\n\n// Every element on the page:\n[...document.getElementsByTagName('*')]\n\n// Within a specific container:\nconst container = document.querySelector('.content')\n[...container.getElementsByTagName('p')]`,
    result: (el) => `All <${el.tagName}> elements on the page`,
  },
  {
    id: "getbyname",
    name: "getElementsByName",
    category: "legacy",
    description:
      "Returns elements with a matching name attribute. Primarily used for form inputs, radio buttons, and checkboxes.",
    code: (el) =>
      el.name
        ? `document.getElementsByName('${el.name}')`
        : `// No name attribute.\n// Mostly used with form elements:\ndocument.getElementsByName('email')\ndocument.getElementsByName('gender') // radio group`,
    result: (el) =>
      el.name ? `name="${el.name}"` : "No name attribute on this element",
  },

  // ── Text Extraction ──────────────────────────────────────────────────────
  {
    id: "textcontent",
    name: "textContent",
    category: "text",
    description:
      "Returns ALL text in the subtree including hidden elements (display:none). Fastest text property — no layout reflow required.",
    code: () =>
      `element.textContent\n\n// Trim whitespace:\nelement.textContent.trim()\n\n// All text on the page:\ndocument.body.textContent`,
    result: (el) => `"${el.textContent.trim().slice(0, 200) || "(empty)"}"`,
  },
  {
    id: "innertext",
    name: "innerText",
    category: "text",
    description:
      "Returns only VISIBLE text, respecting CSS. Strips hidden elements, collapses whitespace like a browser renders it. Triggers layout reflow — slower than textContent.",
    code: () =>
      `element.innerText\n\n// Difference from textContent:\n// textContent: "Item 1Item 2Item 3"\n// innerText:   "Item 1\\nItem 2\\nItem 3"`,
    result: (el) =>
      `"${el.innerText.trim().slice(0, 200) || "(empty or hidden)"}"`,
  },
  {
    id: "innerhtml",
    name: "innerHTML",
    category: "text",
    description:
      "Gets the HTML markup of the element's contents. Useful for capturing the full structure. Never set innerHTML with untrusted data — XSS risk.",
    code: () =>
      `element.innerHTML\n\n// Safe text-only version:\nelement.textContent\n\n// Parse the HTML:\nconst parser = new DOMParser()\nconst doc = parser.parseFromString(element.innerHTML, 'text/html')`,
    result: (el) => el.innerHTML.slice(0, 300) || "(empty)",
  },
  {
    id: "outerhtml",
    name: "outerHTML",
    category: "text",
    description:
      "Like innerHTML but includes the element itself. Useful for serializing an element or comparing before/after DOM changes.",
    code: () =>
      `element.outerHTML\n\n// Clone via serialization:\nconst clone = document.createElement('div')\nclone.innerHTML = element.outerHTML\nconst el = clone.firstElementChild`,
    result: (el) => el.outerHTML.slice(0, 300),
  },

  // ── Attributes ───────────────────────────────────────────────────────────
  {
    id: "getattr",
    name: "getAttribute",
    category: "attributes",
    description:
      "Returns the string value of any attribute, or null if absent. More reliable than reading properties directly — always returns the HTML attribute value.",
    code: (el) => {
      const a = el.attributes[0];
      return a
        ? `element.getAttribute('${a.name}')  // → "${a.value}"\n\n// Check existence:\nelement.hasAttribute('${a.name}')  // → true\n\n// All attribute names:\n[...element.attributes].map(a => a.name)`
        : `element.getAttribute('class')\nelement.getAttribute('href')\nelement.getAttribute('data-id')\n\n// Returns null if absent:\nelement.getAttribute('nonexistent')  // → null`;
    },
    result: (el) =>
      el.attributes.length
        ? el.attributes.map((a) => `${a.name} = "${a.value}"`).join("\n")
        : "No attributes",
  },
  {
    id: "dataset",
    name: "dataset (data-* attributes)",
    category: "attributes",
    description:
      "A DOMStringMap of all data-* attributes. Keys are camelCased (data-user-id → dataset.userId). Very commonly used by modern web apps to embed structured data.",
    code: (el) =>
      Object.keys(el.dataset).length
        ? `element.dataset\n// → ${JSON.stringify(el.dataset, null, 2)}\n\n// Access individual:\nelement.dataset.${Object.keys(el.dataset)[0]}\n\n// All data attributes as object:\nObject.fromEntries(\n  [...element.attributes]\n    .filter(a => a.name.startsWith('data-'))\n    .map(a => [a.name.slice(5), a.value])\n)`
        : `// No data-* attributes on this element.\n// Example usage:\nelement.dataset.userId   // ← data-user-id\nelement.dataset.itemType // ← data-item-type`,
    result: (el) =>
      Object.keys(el.dataset).length
        ? JSON.stringify(el.dataset, null, 2)
        : "No data-* attributes on this element",
  },
  {
    id: "attrs-all",
    name: "All attributes (NamedNodeMap)",
    category: "attributes",
    description:
      "element.attributes is a live NamedNodeMap of every attribute. Spread it into an array to use map/filter. Useful for scraping all metadata from an element at once.",
    code: () =>
      `// Array of {name, value} objects:\n[...element.attributes].map(a => ({\n  name: a.name,\n  value: a.value\n}))\n\n// As a plain object:\nObject.fromEntries(\n  [...element.attributes].map(a => [a.name, a.value])\n)\n\n// Filter by prefix:\n[...element.attributes]\n  .filter(a => a.name.startsWith('aria-'))\n  .map(a => a.value)`,
    result: (el) =>
      el.attributes.length
        ? el.attributes.map((a) => `${a.name}: "${a.value}"`).join("\n")
        : "No attributes",
  },

  // ── Traversal ────────────────────────────────────────────────────────────
  {
    id: "closest",
    name: "closest()",
    category: "traversal",
    description:
      "Walks UP the DOM tree from the element, returning the nearest ancestor that matches the selector (or the element itself). Returns null if none found.",
    code: (el) =>
      `// Find nearest ancestor:\nelement.closest('${el.tagName}')\nelement.closest('[data-section]')\nelement.closest('article')\n\n// Pattern: click delegation\ndocument.body.addEventListener('click', e => {\n  const card = e.target.closest('.card')\n  if (card) scrapeCard(card)\n})`,
    result: (el) => `Searches up from <${el.tagName}> (depth ${el.depth})`,
  },
  {
    id: "parent",
    name: "Parent / children / siblings",
    category: "traversal",
    description:
      "Navigate the element tree directly without selectors. These are live properties — always reflect the current DOM state.",
    code: (el) =>
      `element.parentElement          // → parent node\nelement.children               // → live HTMLCollection of children\n[...element.children]          // → array of children\nelement.firstElementChild      // → first child element\nelement.lastElementChild       // → last child element\nelement.nextElementSibling     // → next sibling\nelement.previousElementSibling // → prev sibling\n\n// Current element:\n// children: ${el.childCount}, depth: ${el.depth}`,
    result: (el) => `Depth: ${el.depth} · Children: ${el.childCount}`,
  },
  {
    id: "treewalker",
    name: "TreeWalker",
    category: "traversal",
    description:
      "The most efficient way to walk all nodes in a subtree. Use NodeFilter.SHOW_TEXT to extract every text node, or SHOW_ELEMENT for elements only. Far faster than recursion for large DOMs.",
    code: () =>
      `// Extract all text nodes:\nconst walker = document.createTreeWalker(\n  document.body,\n  NodeFilter.SHOW_TEXT,\n  {\n    acceptNode: (node) =>\n      node.textContent.trim()\n        ? NodeFilter.FILTER_ACCEPT\n        : NodeFilter.FILTER_SKIP\n  }\n)\nconst texts = []\nwhile (walker.nextNode()) {\n  texts.push(walker.currentNode.textContent.trim())\n}\n\n// Walk only elements:\nconst elWalker = document.createTreeWalker(\n  document.body,\n  NodeFilter.SHOW_ELEMENT\n)`,
    result: () => "Walks all text/element nodes in a subtree",
  },
  {
    id: "nodeiterator",
    name: "NodeIterator",
    category: "traversal",
    description:
      "Similar to TreeWalker but simpler — only forward/backward iteration. Use document.createNodeIterator() to scan all nodes matching a filter.",
    code: () =>
      `const iter = document.createNodeIterator(\n  document.body,\n  NodeFilter.SHOW_TEXT\n)\nconst texts = []\nlet node\nwhile ((node = iter.nextNode())) {\n  const t = node.textContent.trim()\n  if (t) texts.push(t)\n}`,
    result: () => "Linear traversal over all matching nodes",
  },
  {
    id: "mutation",
    name: "MutationObserver",
    category: "traversal",
    description:
      "Watches the DOM for changes — essential for scraping dynamic/SPA pages where content loads after the initial HTML. Fires a callback whenever nodes are added, removed, or attributes change.",
    code: () =>
      `const observer = new MutationObserver((mutations) => {\n  for (const m of mutations) {\n    // New nodes added:\n    m.addedNodes.forEach(node => {\n      if (node.nodeType === 1) {\n        console.log('Added:', node)\n      }\n    })\n    // Attribute changed:\n    if (m.type === 'attributes') {\n      console.log(\n        m.attributeName,\n        m.target.getAttribute(m.attributeName)\n      )\n    }\n  }\n})\n\nobserver.observe(document.body, {\n  childList: true,   // watch for added/removed nodes\n  subtree: true,     // include all descendants\n  attributes: true,  // watch attribute changes\n})\n\n// Stop observing:\nobserver.disconnect()`,
    result: () => "Reactive — fires callback on every DOM change",
  },
];

// ─── UI helpers ───────────────────────────────────────────────────────────────

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="code-block">
      <button
        className="copy-btn"
        onClick={() => {
          navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? "✓ copied" : "copy"}
      </button>
      <pre>{code}</pre>
    </div>
  );
}

function TechCard({ t, el }: { t: Technique; el: ElementData }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="tech-card">
      <button className="tech-header" onClick={() => setOpen((o) => !o)}>
        <span className="tech-name">{t.name}</span>
        <span
          className="tech-badge"
          style={{
            background: CAT_COLOR[t.category] + "22",
            color: CAT_COLOR[t.category],
            border: `1px solid ${CAT_COLOR[t.category]}44`,
          }}
        >
          {CAT[t.category]}
        </span>
        <span className="chevron">{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="tech-body">
          <p className="tech-desc">{t.description}</p>
          <div className="label">Code</div>
          <CodeBlock code={t.code(el)} />
          <div className="label">Result for selected element</div>
          <div className="result-box">{t.result(el)}</div>
        </div>
      )}
    </div>
  );
}

// ─── Page scan view ───────────────────────────────────────────────────────────

function PageSection({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="tech-card">
      <button className="tech-header" onClick={() => setOpen((o) => !o)}>
        <span className="tech-name">{title}</span>
        <span className="count-badge">{count}</span>
        <span className="chevron">{open ? "▲" : "▼"}</span>
      </button>
      {open && <div className="tech-body">{children}</div>}
    </div>
  );
}

function PageView({ data }: { data: PageData }) {
  return (
    <div className="techniques-list">
      <div className="element-badge" style={{ marginBottom: 12 }}>
        <code>{data.url}</code>
        <div style={{ marginTop: 4, fontSize: 11, color: "#94a3b8" }}>
          {data.title}
        </div>
      </div>

      <PageSection title="Meta Tags" count={data.metaTags.length}>
        <div className="label">Code</div>
        <CodeBlock
          code={`// All meta tags:\n[...document.querySelectorAll('meta')].map(m => ({\n  name: m.getAttribute('name'),\n  property: m.getAttribute('property'),\n  content: m.getAttribute('content'),\n}))\n\n// Description:\ndocument.querySelector('meta[name="description"]')?.content\n\n// OG title:\ndocument.querySelector('meta[property="og:title"]')?.content`}
        />
        <div className="label">Found</div>
        <div className="result-box">
          {data.metaTags.slice(0, 10).map((m, i) => (
            <div key={i}>
              <span style={{ color: "#94a3b8" }}>{m.property ?? m.name}:</span>{" "}
              {m.content.slice(0, 60)}
            </div>
          ))}
        </div>
      </PageSection>

      <PageSection title="Links" count={data.links.length}>
        <div className="label">Code</div>
        <CodeBlock
          code={`// All <a> and <area> elements:\n[...document.links].map(a => ({\n  href: a.href,\n  text: a.textContent.trim(),\n  rel: a.rel,\n}))\n\n// External links only:\n[...document.links]\n  .filter(a => !a.href.startsWith(location.origin))\n  .map(a => a.href)`}
        />
        <div className="label">
          Found ({data.links.length} total, showing 8)
        </div>
        <div className="result-box">
          {data.links.slice(0, 8).map((l, i) => (
            <div key={i}>
              <span style={{ color: "#64748b" }}>{l.text || "(no text)"}</span>{" "}
              → {l.href.slice(0, 60)}
            </div>
          ))}
        </div>
      </PageSection>

      <PageSection title="Images" count={data.images.length}>
        <div className="label">Code</div>
        <CodeBlock
          code={`// All images:\n[...document.images].map(img => ({\n  src: img.src,\n  alt: img.alt,\n  width: img.naturalWidth,\n  height: img.naturalHeight,\n}))\n\n// Images with missing alt text:\n[...document.images].filter(img => !img.alt)`}
        />
        <div className="label">
          Found ({data.images.length} total, showing 8)
        </div>
        <div className="result-box">
          {data.images.slice(0, 8).map((img, i) => (
            <div key={i}>
              {img.src.slice(0, 60)}{" "}
              <span style={{ color: "#64748b" }}>
                ({img.width}×{img.height})
              </span>
            </div>
          ))}
        </div>
      </PageSection>

      <PageSection title="Tables" count={data.tables.length}>
        <div className="label">Code</div>
        <CodeBlock
          code={`[...document.querySelectorAll('table')].map(table => ({\n  headers: [...table.querySelectorAll('th')]\n    .map(th => th.textContent.trim()),\n  rows: [...table.querySelectorAll('tr')]\n    .map(tr => [...tr.querySelectorAll('td')]\n      .map(td => td.textContent.trim())\n    ).filter(r => r.length)\n}))`}
        />
        {data.tables.length > 0 && (
          <>
            <div className="label">First table</div>
            <div className="result-box">
              {data.tables[0].headers.length > 0 && (
                <div style={{ color: "#94a3b8" }}>
                  Headers: {data.tables[0].headers.join(", ")}
                </div>
              )}
              <div>{data.tables[0].rows.length} rows</div>
              {data.tables[0].rows[0] && (
                <div style={{ fontSize: 11 }}>
                  Row 1: {data.tables[0].rows[0].join(" | ")}
                </div>
              )}
            </div>
          </>
        )}
      </PageSection>

      <PageSection title="Forms" count={data.forms.length}>
        <div className="label">Code</div>
        <CodeBlock
          code={`// All forms:\n[...document.forms].map(form => ({\n  id: form.id,\n  action: form.action,\n  method: form.method,\n  fields: [...form.elements]\n    .filter(el => el.name)\n    .map(el => ({ name: el.name, type: el.type, value: el.value }))\n}))\n\n// Read form as FormData:\nconst fd = new FormData(document.forms[0])\n[...fd.entries()]`}
        />
        {data.forms.map((form, i) => (
          <div key={i} className="result-box" style={{ marginTop: 4 }}>
            <div>
              <span style={{ color: "#94a3b8" }}>id:</span>{" "}
              {form.id || "(none)"} ·{" "}
              <span style={{ color: "#94a3b8" }}>method:</span> {form.method}
            </div>
            {form.fields.slice(0, 5).map((f, j) => (
              <div key={j} style={{ fontSize: 11 }}>
                {f.name} ({f.type})
              </div>
            ))}
          </div>
        ))}
      </PageSection>

      <PageSection title="JSON-LD / Structured Data" count={data.jsonLd.length}>
        <div className="label">Code</div>
        <CodeBlock
          code={`[...document.querySelectorAll(\n  'script[type="application/ld+json"]'\n)].flatMap(s => {\n  try { return [JSON.parse(s.textContent)] }\n  catch { return [] }\n})`}
        />
        {data.jsonLd.length > 0 && (
          <>
            <div className="label">Found</div>
            <div className="result-box" style={{ fontSize: 11 }}>
              {JSON.stringify(data.jsonLd[0], null, 2).slice(0, 400)}
            </div>
          </>
        )}
      </PageSection>

      <PageSection title="Headings" count={data.headings.length}>
        <div className="label">Code</div>
        <CodeBlock
          code={`[...document.querySelectorAll(\n  'h1, h2, h3, h4, h5, h6'\n)].map(h => ({\n  level: parseInt(h.tagName[1]),\n  text: h.textContent.trim()\n}))`}
        />
        <div className="label">Found</div>
        <div className="result-box">
          {data.headings.slice(0, 12).map((h, i) => (
            <div key={i}>
              <span style={{ color: "#64748b" }}>H{h.level}</span>{" "}
              {h.text.slice(0, 80)}
            </div>
          ))}
        </div>
      </PageSection>

      <PageSection
        title="Element Count"
        count={Object.keys(data.elementCount).length}
      >
        <div className="label">Code</div>
        <CodeBlock
          code={`// Count any tag:\ndocument.querySelectorAll('div').length\n\n// Count all at once:\n['div','p','a','img','button','input']\n  .reduce((acc, tag) => ({\n    ...acc,\n    [tag]: document.querySelectorAll(tag).length\n  }), {})`}
        />
        <div className="label">Counts</div>
        <div className="result-box">
          {Object.entries(data.elementCount).map(([tag, n]) => (
            <div key={tag}>
              <code style={{ color: "#7dd3fc" }}>{`<${tag}>`}</code> {n}
            </div>
          ))}
        </div>
      </PageSection>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [element, setElement] = useState<ElementData | null>(null);
  const [page, setPage] = useState<PageData | null>(null);
  const [picking, setPicking] = useState(false);
  const [view, setView] = useState<"element" | "page">("element");
  const [filter, setFilter] = useState<Category | "all">("all");

  useEffect(() => {
    const handler = (msg: AppMessage) => {
      if (msg.type === "ELEMENT_SELECTED") {
        setElement(msg.data);
        setView("element");
        setPicking(false);
        console.log("Element selected:", msg.data);
      }
      if (msg.type === "PAGE_SCANNED") {
        setPage(msg.data);
        setView("page");
        console.log("Page scan result:", msg.data);
      }
    };
    chrome.runtime.onMessage.addListener(handler);
    return () => chrome.runtime.onMessage.removeListener(handler);
  }, []);

  const activatePicker = () => {
    setPicking(true);
    chrome.runtime.sendMessage({ type: "ACTIVATE_PICKER" });
  };

  const cancelPicker = () => {
    setPicking(false);
    chrome.runtime.sendMessage({ type: "DEACTIVATE_PICKER" });
  };

  const scanPage = () => {
    chrome.runtime.sendMessage({ type: "SCAN_PAGE" });
  };

  const filtered =
    filter === "all"
      ? TECHNIQUES
      : TECHNIQUES.filter((t) => t.category === filter);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-title">Web Scraper Toolkit</div>
        <div className="header-sub">Learn every DOM scraping technique</div>
      </header>

      <div className="controls">
        {picking ? (
          <button className="btn btn-cancel" onClick={cancelPicker}>
            ✕ Cancel (Esc)
          </button>
        ) : (
          <>
            <button className="btn btn-pick" onClick={activatePicker}>
              ⊕ Pick Element
            </button>
            <button className="btn btn-scan" onClick={scanPage}>
              ⊞ Scan Page
            </button>
          </>
        )}
      </div>

      {picking && (
        <div className="hint-box">
          Switch to the page tab — hover an element and click to inspect it
        </div>
      )}

      {!element && !page && !picking && (
        <div className="empty-state">
          <div className="empty-icon">⊕</div>
          <p>
            Click <strong>Pick Element</strong> to select any element on the
            page and see all scraping techniques applied to it.
          </p>
          <p>
            Click <strong>Scan Page</strong> to extract all links, images,
            tables, meta tags, and structured data.
          </p>
        </div>
      )}

      {element && view === "element" && (
        <>
          <div className="element-badge">
            <code>
              {`<${element.tagName}`}
              {element.id && ` id="${element.id}"`}
              {element.className &&
                ` class="${element.className.slice(0, 40)}"`}
              {`>`}
            </code>
            <div className="element-meta">
              depth: {element.depth} · children: {element.childCount} ·{" "}
              {element.attributes.length} attrs
            </div>
          </div>

          <div className="filter-bar">
            {(
              [
                "all",
                "css",
                "xpath",
                "legacy",
                "text",
                "attributes",
                "traversal",
              ] as const
            ).map((c) => (
              <button
                key={c}
                className={`filter-btn ${filter === c ? "active" : ""}`}
                onClick={() => setFilter(c)}
                style={
                  c !== "all" && filter === c
                    ? {
                        background: CAT_COLOR[c as Category] + "33",
                        borderColor: CAT_COLOR[c as Category],
                      }
                    : {}
                }
              >
                {c === "all"
                  ? `All (${TECHNIQUES.length})`
                  : CAT[c as Category]}
              </button>
            ))}
          </div>

          <div className="techniques-list">
            {filtered.map((t) => (
              <TechCard key={t.id} t={t} el={element} />
            ))}
          </div>

          <button
            className="btn btn-scan"
            style={{ margin: "0 12px 12px", width: "calc(100% - 24px)" }}
            onClick={scanPage}
          >
            ⊞ Also Scan This Page
          </button>
        </>
      )}

      {page && view === "page" && (
        <>
          <div className="tab-bar">
            <button
              className={`tab ${view === "element" ? "active" : ""}`}
              onClick={() => setView("element")}
              disabled={!element}
            >
              Element
            </button>
            <button
              className={`tab ${view === "page" ? "active" : ""}`}
              onClick={() => setView("page")}
            >
              Page Scan
            </button>
          </div>
          <PageView data={page} />
        </>
      )}

      {element && page && (
        <div className="tab-bar" style={{ order: -1 }}>
          <button
            className={`tab ${view === "element" ? "active" : ""}`}
            onClick={() => setView("element")}
          >
            Element
          </button>
          <button
            className={`tab ${view === "page" ? "active" : ""}`}
            onClick={() => setView("page")}
          >
            Page Scan
          </button>
        </div>
      )}
    </div>
  );
}
