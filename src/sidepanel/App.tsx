import { useState } from "react";
import type {
  PageAnalysis,
  FormAnalysis,
  FieldInfo,
  BotProtection,
  CaptchaDetection,
  Severity,
  FillResult,
} from "@/types/scraper";
import applyUrls from "../apply_url.json";
import "./App.css";

type TabId = "overview" | "forms" | "protection" | "advanced";

// ─── Utility components ───────────────────────────────────────────────────────

function SeverityBadge({ severity }: { severity: Severity }) {
  const cls =
    severity === "high"
      ? "bg-red-700 text-white"
      : severity === "medium"
        ? "bg-yellow-600 text-white"
        : "bg-blue-700 text-white";
  return (
    <span
      className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold shrink-0 ${cls}`}
    >
      {severity}
    </span>
  );
}

function StatCard({
  label,
  value,
  warn,
}: {
  label: string;
  value: number;
  warn?: boolean;
}) {
  return (
    <div className="bg-gray-800 rounded p-2 text-center">
      <div
        className={`text-lg font-bold ${warn && value > 0 ? "text-red-400" : "text-white"}`}
      >
        {value}
      </div>
      <div className="text-[10px] text-gray-400 leading-tight mt-0.5">
        {label}
      </div>
    </div>
  );
}

const FIELD_TYPE_COLORS: Record<string, string> = {
  hidden: "bg-gray-700 text-gray-400",
  submit: "bg-green-900 text-green-400",
  button: "bg-green-900 text-green-400",
  file: "bg-purple-900 text-purple-400",
  password: "bg-red-900 text-red-400",
  checkbox: "bg-indigo-900 text-indigo-400",
  radio: "bg-indigo-900 text-indigo-400",
  select: "bg-orange-900 text-orange-400",
  textarea: "bg-teal-900 text-teal-400",
};

function FieldRow({ field }: { field: FieldInfo }) {
  const typeBg = FIELD_TYPE_COLORS[field.type] ?? "bg-blue-900 text-blue-400";
  const label = field.label || field.name || field.id || "—";

  return (
    <div
      className={`flex items-center gap-2 py-1.5 border-b border-gray-700/40 ${field.honeypot ? "opacity-50" : ""}`}
    >
      <span
        className={`text-[9px] px-1 py-0.5 rounded shrink-0 font-mono min-w-[32px] text-center ${typeBg}`}
      >
        {field.type.slice(0, 5)}
      </span>
      <span className="text-xs flex-1 truncate text-gray-200" title={label}>
        {label}
        {field.inShadowDom && (
          <span className="ml-1 text-[9px] text-purple-400">⬡</span>
        )}
      </span>
      {field.required && !field.hidden && !field.honeypot && (
        <span className="text-[9px] text-red-400 shrink-0">req</span>
      )}
      {field.honeypot && (
        <span
          className="text-[9px] bg-red-900 text-red-300 px-1 rounded shrink-0"
          title={`Honeypot: ${field.honeypotReason}`}
        >
          trap
        </span>
      )}
      {field.conditionallyHidden && !field.honeypot && (
        <span
          className="text-[9px] bg-gray-700 text-gray-400 px-1 rounded shrink-0"
          title="Shown/hidden by JavaScript (e.g. an 'Other:' text input)"
        >
          cond
        </span>
      )}
      {field.hidden && !field.honeypot && (
        <span className="text-[9px] text-gray-600 shrink-0">hidden</span>
      )}
    </div>
  );
}

function FormCard({ form }: { form: FormAnalysis }) {
  const [open, setOpen] = useState(true);
  const label =
    form.id === "__shadow_dom__"
      ? "⬡ Shadow DOM Fields"
      : form.name || form.id || `Form ${form.index + 1}`;

  const visible = form.fields.filter((f) => !f.hidden && !f.honeypot);
  const hidden = form.fields.filter((f) => f.hidden && !f.honeypot);
  const traps = form.fields.filter((f) => f.honeypot);

  return (
    <div className="mb-3 bg-gray-800 rounded-lg overflow-hidden border border-gray-700/50">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-gray-750 transition-colors"
      >
        <span className="text-xs font-medium text-gray-200">{label}</span>
        <div className="flex items-center gap-2 shrink-0">
          {form.method && (
            <span className="text-[9px] text-gray-500 font-mono">
              {form.method}
            </span>
          )}
          <span className="text-[10px] text-gray-500">
            {form.fields.length} fields
          </span>
          <span className="text-gray-500 text-[10px]">{open ? "▲" : "▼"}</span>
        </div>
      </button>

      {open && (
        <div className="px-3 pb-2.5">
          {form.action && (
            <p className="text-[10px] text-gray-600 font-mono truncate mb-2">
              {form.action}
            </p>
          )}
          {traps.length > 0 && (
            <div className="mb-2 p-2 bg-red-950 border border-red-800 rounded text-[10px] text-red-300">
              ⚠ {traps.length} honeypot field{traps.length > 1 ? "s" : ""} — do
              not fill these
            </div>
          )}
          {visible.map((f, i) => (
            <FieldRow key={i} field={f} />
          ))}
          {traps.map((f, i) => (
            <FieldRow key={`t${i}`} field={f} />
          ))}
          {hidden.length > 0 && (
            <p className="text-[10px] text-gray-600 mt-1.5">
              + {hidden.length} hidden input{hidden.length > 1 ? "s" : ""}{" "}
              (auto-submitted by the page)
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Tabs ────────────────────────────────────────────────────────────────────

function OverviewTab({ data }: { data: PageAnalysis }) {
  const { stats, captchas, botProtections, iframes } = data;
  const highThreats = botProtections.filter((b) => b.severity === "high");
  const atsList = iframes.filter((f) => f.ats);

  return (
    <div className="p-3 space-y-4">
      <div className="grid grid-cols-3 gap-1.5">
        <StatCard label="Forms" value={stats.totalForms} />
        <StatCard label="Fields" value={stats.totalFields} />
        <StatCard label="CAPTCHAs" value={stats.captchas} warn />
        <StatCard label="Bot Shields" value={stats.botProtections} warn />
        <StatCard label="Honeypots" value={stats.honeypots} warn />
        <StatCard label="Shadow DOM" value={stats.shadowRoots} />
      </div>

      {captchas.length > 0 && (
        <section>
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            CAPTCHAs detected
          </h3>
          <div className="space-y-2">
            {captchas.map((c, i) => (
              <div
                key={i}
                className="p-2.5 bg-red-950 border border-red-800/60 rounded text-xs"
              >
                <p className="font-medium text-red-300">{c.type}</p>
                <p className="text-red-400/80 text-[11px] mt-0.5">
                  {c.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {highThreats.length > 0 && (
        <section>
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Active bot protection
          </h3>
          <div className="space-y-2">
            {highThreats.map((b, i) => (
              <div
                key={i}
                className="p-2.5 bg-yellow-950 border border-yellow-800/60 rounded text-xs"
              >
                <p className="font-medium text-yellow-300">{b.name}</p>
                <p className="text-yellow-400/80 text-[11px] mt-0.5">
                  {b.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {atsList.length > 0 && (
        <section>
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            ATS platform
          </h3>
          <div className="space-y-1.5">
            {atsList.map((f, i) => (
              <div
                key={i}
                className="p-2.5 bg-indigo-950 border border-indigo-800/60 rounded text-xs"
              >
                <p className="text-indigo-300 font-medium">{f.ats}</p>
                <p className="text-indigo-500 text-[10px] font-mono truncate mt-0.5">
                  {f.src}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {stats.captchas === 0 &&
        stats.botProtections === 0 &&
        stats.honeypots === 0 && (
          <p className="text-xs text-green-400 text-center py-4">
            No protection layers detected on this page
          </p>
        )}
    </div>
  );
}

function FormsTab({ data }: { data: PageAnalysis }) {
  if (data.forms.length === 0) {
    return (
      <p className="text-xs text-gray-500 text-center p-8">
        No forms detected on this page.
      </p>
    );
  }
  return (
    <div className="p-3">
      {data.forms.map((form, i) => (
        <FormCard key={i} form={form} />
      ))}
    </div>
  );
}

function ProtectionTab({ data }: { data: PageAnalysis }) {
  return (
    <div className="p-3 space-y-5">
      {data.captchas.length > 0 && (
        <section>
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            CAPTCHAs ({data.captchas.length})
          </h3>
          <div className="space-y-2">
            {data.captchas.map((c: CaptchaDetection, i) => (
              <div
                key={i}
                className="p-2.5 bg-gray-800 rounded border border-red-900/60 text-xs"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-red-300 font-medium">{c.type}</span>
                  <span className="text-[9px] text-gray-600 uppercase bg-gray-700 px-1.5 py-0.5 rounded">
                    {c.method}
                  </span>
                </div>
                <p className="text-gray-400 text-[11px]">{c.description}</p>
                {c.selector && (
                  <p className="text-gray-600 text-[10px] font-mono mt-1 truncate">
                    {c.selector}
                  </p>
                )}
                {c.src && (
                  <p className="text-gray-600 text-[10px] font-mono mt-1 truncate">
                    {c.src}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {data.botProtections.length > 0 && (
        <section>
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Bot Protection ({data.botProtections.length})
          </h3>
          <div className="space-y-2">
            {data.botProtections.map((b: BotProtection, i) => (
              <div
                key={i}
                className={`p-2.5 rounded border text-xs ${
                  b.severity === "high"
                    ? "bg-red-950 border-red-800/60 text-red-300"
                    : b.severity === "medium"
                      ? "bg-yellow-950 border-yellow-800/60 text-yellow-300"
                      : "bg-blue-950 border-blue-800/60 text-blue-300"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium">{b.name}</span>
                  <SeverityBadge severity={b.severity} />
                </div>
                <p className="text-[11px] opacity-80">{b.description}</p>
                <p className="text-[10px] opacity-40 font-mono mt-1">
                  evidence: {b.evidence}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.honeypots.length > 0 && (
        <section>
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Honeypot traps — do NOT fill ({data.honeypots.length})
          </h3>
          <div className="space-y-1.5">
            {data.honeypots.map((h, i) => (
              <div
                key={i}
                className="p-2 bg-red-950 border border-red-800/60 rounded text-xs"
              >
                <p className="text-red-300 font-medium">"{h.label}"</p>
                <p className="text-red-500/70 text-[10px] mt-0.5">
                  Reason: {h.reason}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.captchas.length === 0 &&
        data.botProtections.length === 0 &&
        data.honeypots.length === 0 && (
          <p className="text-xs text-green-400 text-center py-8">
            No protection layers detected on this page.
          </p>
        )}
    </div>
  );
}

function AdvancedTab({ data }: { data: PageAnalysis }) {
  return (
    <div className="p-3 space-y-5">
      {data.shadowDoms.length > 0 && (
        <section>
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Shadow DOM roots ({data.shadowDoms.length})
          </h3>
          <div className="space-y-1.5">
            {data.shadowDoms.map((s, i) => (
              <div
                key={i}
                className="p-2 bg-purple-950 border border-purple-800/60 rounded text-xs"
              >
                <p className="font-mono text-purple-300 text-[11px] truncate">
                  {s.hostSelector}
                </p>
                <div className="flex gap-3 mt-1 text-[10px] text-purple-400/60">
                  <span>depth {s.depth}</span>
                  <span>{s.elementCount} elements</span>
                  {s.formCount > 0 && (
                    <span className="text-purple-300">{s.formCount} forms</span>
                  )}
                  {s.inputCount > 0 && (
                    <span className="text-purple-300">
                      {s.inputCount} inputs
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.iframes.length > 0 && (
        <section>
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            iFrames ({data.iframes.length})
          </h3>
          <div className="space-y-1.5">
            {data.iframes.map((f, i) => (
              <div
                key={i}
                className="p-2 bg-gray-800 rounded border border-gray-700/50 text-xs"
              >
                <div className="flex flex-wrap items-center gap-1 mb-1">
                  {f.ats && (
                    <span className="text-[9px] bg-indigo-700 text-white px-1.5 py-0.5 rounded font-medium">
                      {f.ats}
                    </span>
                  )}
                  {f.isCaptcha && (
                    <span className="text-[9px] bg-red-700 text-white px-1.5 py-0.5 rounded">
                      CAPTCHA
                    </span>
                  )}
                  {f.sameOrigin && (
                    <span className="text-[9px] bg-green-900 text-green-300 px-1.5 py-0.5 rounded">
                      same-origin
                    </span>
                  )}
                  {!f.sameOrigin && !f.ats && !f.isCaptcha && (
                    <span className="text-[9px] text-gray-600">
                      cross-origin
                    </span>
                  )}
                </div>
                <p className="text-gray-500 text-[10px] font-mono truncate">
                  {f.src || "(no src)"}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
          Page stats
        </h3>
        <div className="bg-gray-800 rounded p-2.5 space-y-1.5">
          {[
            ["Total elements", data.stats.totalElements],
            ["Script tags", data.stats.totalScripts],
            ["iFrames", data.stats.totalIframes],
            ["Shadow roots", data.stats.shadowRoots],
          ].map(([label, val]) => (
            <div key={label} className="flex justify-between text-[11px]">
              <span className="text-gray-500">{label}</span>
              <span className="text-gray-300 font-mono">{val}</span>
            </div>
          ))}
        </div>
      </section>

      {data.shadowDoms.length === 0 && data.iframes.length === 0 && (
        <p className="text-xs text-gray-500 text-center">
          No shadow DOM or iframes found.
        </p>
      )}
    </div>
  );
}

// ─── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [data, setData] = useState<PageAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [filling, setFilling] = useState(false);
  const [fillResult, setFillResult] = useState<FillResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("overview");

  async function fillForm() {
    setFilling(true);
    setFillResult(null);
    setError(null);
    try {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!activeTab.id) throw new Error("No active tab");
      const response = await chrome.tabs.sendMessage(activeTab.id, { type: "FILL_FORM" });
      if (!response?.success) throw new Error(response?.error || "Fill failed");
      setFillResult(response.result as FillResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setFilling(false);
    }
  }

  async function analyze() {
    setData(null);   // clear stale state so loading UI is guaranteed to render
    setError(null);
    setLoading(true);
    try {
      const [activeTab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!activeTab.id) throw new Error("No active tab");
      const response = await chrome.tabs.sendMessage(activeTab.id, {
        type: "ANALYZE_PAGE",
      });
      if (!response?.success)
        throw new Error(
          response?.error ||
            "Content script did not respond — try reloading the page first",
        );
      setData(response.data as PageAnalysis);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  function openAllApplyUrls() {
    for (const { apply_url } of applyUrls) {
      chrome.tabs.create({ url: apply_url, active: false })
    }
  }

  function exportJson() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    chrome.downloads.download({
      url: URL.createObjectURL(blob),
      filename: `form-analysis-${data.scrapedAt.slice(0, 10)}.json`,
    });
  }

  const TABS: { id: TabId; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "forms", label: `Forms${data ? ` (${data.stats.totalForms})` : ""}` },
    {
      id: "protection",
      label: `Guard${data ? ` (${data.stats.captchas + data.stats.botProtections})` : ""}`,
    },
    { id: "advanced", label: "Advanced" },
  ];

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="shrink-0 px-3 pt-3 pb-2 border-b border-gray-700 space-y-1.5">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-bold tracking-tight">Form Analyzer</h1>
          <div className="flex gap-1.5">
            <button
              onClick={openAllApplyUrls}
              className="px-2 py-1 text-[10px] bg-emerald-700 hover:bg-emerald-600 rounded transition-colors"
              title={`Open all ${applyUrls.length} job application URLs in new tabs`}
            >
              Open {applyUrls.length} Jobs
            </button>
            <button
              onClick={fillForm}
              disabled={filling}
              className="px-2 py-1 text-[10px] bg-violet-700 hover:bg-violet-600 disabled:opacity-50 rounded transition-colors"
              title="Auto-fill all form fields with John Doe's profile"
            >
              {filling ? "Filling…" : "Fill Form"}
            </button>
            {data && (
              <button
                onClick={exportJson}
                className="px-2 py-1 text-[10px] bg-gray-700 hover:bg-gray-600 rounded transition-colors"
              >
                Export JSON
              </button>
            )}
            <button
              onClick={analyze}
              disabled={loading}
              className="px-2.5 py-1 text-[10px] bg-blue-700 hover:bg-blue-600 disabled:opacity-50 rounded transition-colors font-semibold"
            >
              {loading ? "Analyzing…" : "Analyze Page"}
            </button>
          </div>
        </div>
        {data && (
          <p className="text-[10px] text-gray-500 truncate">{data.url}</p>
        )}
        {error && <p className="text-[10px] text-red-400">{error}</p>}
        {fillResult && (
          <div className="text-[10px] leading-tight">
            <span className="text-green-400">
              ✓ Filled {fillResult.filled} field{fillResult.filled !== 1 ? "s" : ""}
            </span>
            {fillResult.fileFields.length > 0 && (
              <span className="text-yellow-400 ml-2">
                · {fillResult.fileFields.length} file{fillResult.fileFields.length !== 1 ? "s" : ""} need manual upload:{" "}
                {fillResult.fileFields.join(", ")}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Tab bar */}
      {data && (
        <div className="shrink-0 flex border-b border-gray-700">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2 text-[10px] font-medium transition-colors ${
                tab === t.id
                  ? "text-white border-b-2 border-blue-500"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {!data && !loading && (
          <div className="flex flex-col items-center justify-center h-full text-center px-6 gap-2">
            <p className="text-sm text-gray-300">
              Navigate to a job application page
            </p>
            <p className="text-[11px] text-gray-600 leading-relaxed">
              Click Analyze Page to detect CAPTCHAs, bot shields, shadow DOM
              fields, honeypots, and every form element on the page.
            </p>
          </div>
        )}
        {loading && (
          <div className="flex items-center justify-center h-full">
            <p className="text-xs text-gray-400 animate-pulse">
              Scanning page structure…
            </p>
          </div>
        )}
        {data && !loading && tab === "overview" && <OverviewTab data={data} />}
        {data && !loading && tab === "forms" && <FormsTab data={data} />}
        {data && !loading && tab === "protection" && (
          <ProtectionTab data={data} />
        )}
        {data && !loading && tab === "advanced" && <AdvancedTab data={data} />}
      </div>

      {/* Footer */}
      {data && (
        <div className="shrink-0 px-3 py-1.5 border-t border-gray-700 text-[10px] text-gray-600 flex justify-between">
          <span>{data.title.slice(0, 40) || "Untitled"}</span>
          <span>{new Date(data.scrapedAt).toLocaleTimeString()}</span>
        </div>
      )}
    </div>
  );
}
