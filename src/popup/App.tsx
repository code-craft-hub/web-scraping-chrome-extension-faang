import { useEffect, useState } from "react";
import "./App.css";

type A11yBoolKey =
  | "highContrast"
  | "largeCursor"
  | "caretHighlight"
  | "focusHighlight"
  | "stickyKeys"
  | "spokenFeedback";

type AnimationPolicy = "allowed" | "once" | "none";

const BOOL_FEATURES: { key: A11yBoolKey; label: string }[] = [
  { key: "highContrast", label: "High Contrast" },
  { key: "largeCursor", label: "Large Cursor" },
  { key: "caretHighlight", label: "Caret Highlight" },
  { key: "focusHighlight", label: "Focus Highlight" },
  { key: "stickyKeys", label: "Sticky Keys" },
  { key: "spokenFeedback", label: "Spoken Feedback" },
];

const INITIAL_A11Y = BOOL_FEATURES.reduce(
  (acc, { key }) => ({ ...acc, [key]: false }),
  {} as Record<A11yBoolKey, boolean>,
);

// Returns the ChromeSetting for a key, or null if unavailable on this platform.
function getSetting<T>(key: string): chrome.types.ChromeSetting<T> | null {
  const ns = chrome.accessibilityFeatures as unknown as Record<
    string,
    chrome.types.ChromeSetting<T> | undefined
  >;
  return ns[key] ?? null;
}

export default function App() {
  const [a11y, setA11y] = useState<Record<A11yBoolKey, boolean>>(INITIAL_A11Y);
  const [animPolicy, setAnimPolicy] = useState<AnimationPolicy>("allowed");
  const [badgeText, setBadgeText] = useState("");
  const [badgeInput, setBadgeInput] = useState("");

  useEffect(() => {
    BOOL_FEATURES.forEach(({ key }) => {
      const setting = getSetting<boolean>(key);
      if (!setting) return;
      setting.get({}, (details) => {
        setA11y((prev) => ({ ...prev, [key]: details.value as boolean }));
      });
    });

    getSetting<AnimationPolicy>("animationPolicy")?.get({}, (details) => {
      setAnimPolicy(details.value as AnimationPolicy);
    });

    chrome.action.getBadgeText({}, setBadgeText);
  }, []);

  const toggleA11y = (key: A11yBoolKey) => {
    const setting = getSetting<boolean>(key);
    if (!setting) return;
    const next = !a11y[key];
    setting.set({ value: next }, () => {
      setA11y((prev) => ({ ...prev, [key]: next }));
    });
  };

  const setAnimationPolicy = (value: AnimationPolicy) => {
    getSetting<AnimationPolicy>("animationPolicy")?.set({ value }, () => {
      setAnimPolicy(value);
    });
  };

  const applyBadge = () => {
    const text = badgeInput.slice(0, 4);
    chrome.action.setBadgeText({ text });
    chrome.action.setBadgeBackgroundColor({
      color: text ? "#E53E3E" : "#4A90D9",
    });
    setBadgeText(text);
    setBadgeInput("");
  };

  const clearBadge = () => {
    chrome.action.setBadgeText({ text: "" });
    setBadgeText("");
  };

  const isChromeos = BOOL_FEATURES.some(({ key }) => getSetting(key) !== null);

  return (
    <div className="p-4 w-[400px]">
      <h2 className="text-base font-bold mb-1 text-gray-200">
        chrome.accessibilityFeatures
      </h2>

      {/* animationPolicy — works on all platforms */}
      <div className="mb-4">
        <p className="text-xs text-gray-400 mb-2">
          Animation Policy (all platforms)
        </p>
        <div className="flex gap-2">
          {(["allowed", "once", "none"] as AnimationPolicy[]).map((val) => (
            <button
              key={val}
              onClick={() => setAnimationPolicy(val)}
              className={`px-3 py-1 text-xs rounded border transition-colors ${
                animPolicy === val
                  ? "bg-blue-600 border-blue-500 text-white"
                  : "bg-gray-800 border-gray-600 text-gray-300 hover:border-blue-500"
              }`}
            >
              {val}
            </button>
          ))}
        </div>
      </div>

      {/* Boolean features — ChromeOS only */}
      <p className="text-xs text-gray-500 mb-2">
        Boolean features{" "}
        <span className="text-yellow-500">(ChromeOS only)</span>
      </p>
      <div className="space-y-2 mb-5">
        {BOOL_FEATURES.map(({ key, label }) => {
          const available = isChromeos && getSetting(key) !== null;
          return (
            <label
              key={key}
              className={`flex items-center gap-3 select-none ${
                available ? "cursor-pointer" : "cursor-not-allowed opacity-40"
              }`}
            >
              <input
                type="checkbox"
                checked={a11y[key]}
                onChange={() => toggleA11y(key)}
                disabled={!available}
                className="w-4 h-4 accent-blue-500"
              />
              <span className="text-sm">{label}</span>
            </label>
          );
        })}
      </div>

      <hr className="border-gray-700 mb-4" />

      <h2 className="text-base font-bold mb-3 text-gray-200">
        chrome.action — Badge
      </h2>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs text-gray-400">Current:</span>
        <code className="text-xs bg-gray-800 border border-gray-600 px-2 py-0.5 rounded">
          {badgeText || "(empty)"}
        </code>
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          maxLength={4}
          value={badgeInput}
          onChange={(e) => setBadgeInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && applyBadge()}
          placeholder="max 4 chars"
          className="flex-1 px-2 py-1 text-sm bg-gray-800 border border-gray-600 rounded focus:outline-none focus:border-blue-500"
        />
        <button
          onClick={applyBadge}
          className="px-3 py-1 text-sm bg-blue-600 rounded hover:bg-blue-500 transition-colors"
        >
          Set
        </button>
        <button
          onClick={clearBadge}
          className="px-3 py-1 text-sm bg-gray-700 rounded hover:bg-gray-600 transition-colors"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
