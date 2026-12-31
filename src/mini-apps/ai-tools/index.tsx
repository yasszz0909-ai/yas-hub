"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Search,
  Sparkles,
  Star,
  Wand2,
} from "lucide-react";
import { AI_PROMPTS, PROMPT_CATEGORIES, type AiPrompt } from "./prompts";

const PROVIDERS = [
  { id: "openai", label: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  { id: "groq", label: "Groq", baseUrl: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
  { id: "openrouter", label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "openai/gpt-4o-mini" },
  {
    id: "gemini",
    label: "Google Gemini (OpenAI-compatible)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-flash",
  },
  { id: "custom", label: "Custom (OpenAI-compatible)", baseUrl: "", model: "" },
] as const;

const SETTINGS_KEY = "yas-hub:ai-tools:settings";
const FAVORITES_KEY = "yas-hub:ai-tools:favorites";

type Tab = "library" | "builder";

interface Settings {
  providerId: string;
  baseUrl: string;
  model: string;
  apiKey: string;
}

const DEFAULT_SETTINGS: Settings = {
  providerId: "openai",
  baseUrl: PROVIDERS[0].baseUrl,
  model: PROVIDERS[0].model,
  apiKey: "",
};

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

export default function AiTools() {
  const [tab, setTab] = useState<Tab>("library");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("Semua");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [role, setRole] = useState("");
  const [task, setTask] = useState("");
  const [context, setContext] = useState("");
  const [outputFormat, setOutputFormat] = useState("");
  const [tone, setTone] = useState("");
  const [constraints, setConstraints] = useState("");

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [showKey, setShowKey] = useState(false);
  const [refining, setRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);
  const [refined, setRefined] = useState<string | null>(null);

  useEffect(() => {
    try {
      const rawSettings = localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings) as Partial<Settings>;
        setSettings((prev) => ({
          providerId: parsed.providerId ?? prev.providerId,
          baseUrl: parsed.baseUrl ?? prev.baseUrl,
          model: parsed.model ?? prev.model,
          apiKey: parsed.apiKey ?? "",
        }));
      }
      const rawFavorites = localStorage.getItem(FAVORITES_KEY);
      if (rawFavorites) {
        const parsed = JSON.parse(rawFavorites) as unknown;
        if (Array.isArray(parsed)) {
          setFavorites(parsed.filter((item): item is string => typeof item === "string"));
        }
      }
    } catch {
      // Abaikan data rusak, pakai nilai bawaan.
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Penyimpanan penuh atau diblokir.
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Penyimpanan penuh atau diblokir.
    }
  }, [favorites]);

  const filteredPrompts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return AI_PROMPTS.filter((item) => {
      if (category !== "Semua" && item.category !== category) return false;
      if (favoriteOnly && !favorites.includes(item.id)) return false;
      if (!needle) return true;
      return (
        item.title.toLowerCase().includes(needle) ||
        item.use.toLowerCase().includes(needle) ||
        item.prompt.toLowerCase().includes(needle)
      );
    });
  }, [query, category, favoriteOnly, favorites]);

  const builtPrompt = useMemo(() => {
    const sections: string[] = [];
    if (role.trim()) sections.push(`Peran: ${role.trim()}`);
    if (task.trim()) sections.push(`Tugas: ${task.trim()}`);
    if (context.trim()) sections.push(`Konteks: ${context.trim()}`);
    if (outputFormat.trim()) sections.push(`Format keluaran: ${outputFormat.trim()}`);
    if (tone.trim()) sections.push(`Nada: ${tone.trim()}`);
    if (constraints.trim()) sections.push(`Batasan: ${constraints.trim()}`);
    return sections.join("\n");
  }, [role, task, context, outputFormat, tone, constraints]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopy = async (id: string, value: string) => {
    const ok = await copyText(value);
    if (!ok) return;
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1800);
  };

  const handleProviderChange = (providerId: string) => {
    const preset = PROVIDERS.find((item) => item.id === providerId) ?? PROVIDERS[0];
    setSettings((prev) => ({
      ...prev,
      providerId,
      baseUrl: preset.baseUrl,
      model: preset.model,
    }));
  };

  const refineWithAi = async () => {
    setRefineError(null);
    if (!builtPrompt.trim()) {
      setRefineError("Isi minimal kolom Tugas sebelum menyempurnakan prompt.");
      return;
    }
    if (!settings.apiKey.trim()) {
      setRefineError("API key belum diisi. Buka bagian Setelan API untuk memasukkannya.");
      return;
    }
    const baseUrl = settings.baseUrl.trim().replace(/\/+$/, "");
    if (!baseUrl) {
      setRefineError("Base URL penyedia belum diisi.");
      return;
    }
    if (!settings.model.trim()) {
      setRefineError("Nama model belum diisi.");
      return;
    }

    setRefining(true);
    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${settings.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: settings.model.trim(),
          temperature: 0.4,
          messages: [
            {
              role: "system",
              content:
                "Kamu ahli prompt engineering. Tulis ulang prompt pengguna menjadi satu prompt yang lebih jelas, spesifik, dan terstruktur. Balas hanya dengan isi prompt hasil perbaikan, tanpa penjelasan tambahan.",
            },
            {
              role: "user",
              content: `Sempurnakan prompt berikut:\n\n${builtPrompt}`,
            },
          ],
        }),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(
          `Penyedia menolak permintaan (${response.status}). ${detail.slice(0, 180)}`.trim()
        );
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error("Penyedia tidak mengembalikan teks.");
      setRefined(text);
    } catch (error) {
      setRefineError(error instanceof Error ? error.message : "Gagal menghubungi penyedia AI.");
    } finally {
      setRefining(false);
    }
  };

  const fieldClass =
    "w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]";
  const labelClass = "mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-[var(--yh-text-primary)]">AI Tools</h1>
        <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
          Pustaka prompt AI siap pakai beserta kegunaannya, plus Prompt Builder. Data tersimpan di
          browsermu; kunci API hanya dipakai untuk menghubungi penyedia pilihanmu.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "library" as const, label: "Pustaka Prompt", icon: BookOpen },
          { id: "builder" as const, label: "Prompt Builder", icon: Wand2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? "border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                  : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === "library" ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari prompt, mis. ringkas, coding, video…"
                className={`${fieldClass} pl-9`}
                aria-label="Cari prompt"
              />
            </div>
            <button
              type="button"
              aria-pressed={favoriteOnly}
              onClick={() => setFavoriteOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border px-3 py-2 text-sm font-medium transition-colors ${
                favoriteOnly
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                  : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
              }`}
            >
              <Star
                className="h-4 w-4"
                aria-hidden="true"
                fill={favoriteOnly ? "currentColor" : "none"}
              />
              Favorit
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["Semua", ...PROMPT_CATEGORIES].map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  category === item
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <p className="text-xs text-[var(--yh-text-muted)]">
            {filteredPrompts.length} prompt ditampilkan
          </p>

          {filteredPrompts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-center text-sm text-[var(--yh-text-secondary)]">
              Tidak ada prompt yang cocok dengan pencarianmu.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredPrompts.map((item) => (
                <PromptCard
                  key={item.id}
                  item={item}
                  favorite={favorites.includes(item.id)}
                  copied={copiedId === item.id}
                  onToggleFavorite={() => toggleFavorite(item.id)}
                  onCopy={() => handleCopy(item.id, item.prompt)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label htmlFor="ai-role" className={labelClass}>
                Peran AI
              </label>
              <input
                id="ai-role"
                type="text"
                value={role}
                onChange={(event) => setRole(event.target.value)}
                placeholder="Contoh: editor bahasa yang teliti"
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="ai-task" className={labelClass}>
                Tugas *
              </label>
              <textarea
                id="ai-task"
                value={task}
                onChange={(event) => setTask(event.target.value)}
                placeholder="Contoh: tulis ulang paragraf pembuka agar lebih jelas"
                rows={3}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="ai-context" className={labelClass}>
                Konteks
              </label>
              <textarea
                id="ai-context"
                value={context}
                onChange={(event) => setContext(event.target.value)}
                placeholder="Latar belakang, audiens, atau data pendukung"
                rows={3}
                className={fieldClass}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ai-format" className={labelClass}>
                  Format keluaran
                </label>
                <input
                  id="ai-format"
                  type="text"
                  value={outputFormat}
                  onChange={(event) => setOutputFormat(event.target.value)}
                  placeholder="Tabel, poin, 300 kata"
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="ai-tone" className={labelClass}>
                  Nada
                </label>
                <input
                  id="ai-tone"
                  type="text"
                  value={tone}
                  onChange={(event) => setTone(event.target.value)}
                  placeholder="Santai, formal, persuasif"
                  className={fieldClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="ai-constraints" className={labelClass}>
                Batasan
              </label>
              <input
                id="ai-constraints"
                type="text"
                value={constraints}
                onChange={(event) => setConstraints(event.target.value)}
                placeholder="Jangan memakai istilah teknis, maksimal 5 poin"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className={labelClass}>Prompt tersusun</span>
                <button
                  type="button"
                  onClick={() => builtPrompt && handleCopy("built", builtPrompt)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  {copiedId === "built" ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Salin
                </button>
              </div>
              <pre className="min-h-[120px] whitespace-pre-wrap break-words rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3.5 text-sm text-[var(--yh-text-primary)]">
                {builtPrompt || "Isi kolom di sebelah kiri; prompt akan tersusun di sini."}
              </pre>
            </div>

            <div className="rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
              <div className="mb-3 flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">Setelan API</h2>
              </div>
              <div className="space-y-3">
                <div>
                  <label htmlFor="ai-provider" className={labelClass}>
                    Penyedia
                  </label>
                  <select
                    id="ai-provider"
                    value={settings.providerId}
                    onChange={(event) => handleProviderChange(event.target.value)}
                    className={fieldClass}
                  >
                    {PROVIDERS.map((provider) => (
                      <option key={provider.id} value={provider.id}>
                        {provider.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-base-url" className={labelClass}>
                    Base URL
                  </label>
                  <input
                    id="ai-base-url"
                    type="url"
                    value={settings.baseUrl}
                    onChange={(event) =>
                      setSettings((prev) => ({ ...prev, baseUrl: event.target.value }))
                    }
                    placeholder="https://api.openai.com/v1"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="ai-model" className={labelClass}>
                    Model
                  </label>
                  <input
                    id="ai-model"
                    type="text"
                    value={settings.model}
                    onChange={(event) =>
                      setSettings((prev) => ({ ...prev, model: event.target.value }))
                    }
                    placeholder="gpt-4o-mini"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="ai-api-key" className={labelClass}>
                    API key
                  </label>
                  <div className="relative">
                    <input
                      id="ai-api-key"
                      type={showKey ? "text" : "password"}
                      value={settings.apiKey}
                      onChange={(event) =>
                        setSettings((prev) => ({ ...prev, apiKey: event.target.value }))
                      }
                      placeholder="Tempel API key milikmu di sini"
                      autoComplete="off"
                      spellCheck={false}
                      className={`${fieldClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      aria-label={showKey ? "Sembunyikan API key" : "Tampilkan API key"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[var(--yh-text-muted)] transition-colors hover:text-[var(--yh-text-primary)]"
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--yh-text-muted)]">
                    Kunci disimpan hanya di localStorage browsermu dan dikirim langsung ke
                    penyedia—tidak melalui server yas-hub.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={refineWithAi}
                disabled={refining}
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
              >
                {refining ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                {refining ? "Menyempurnakan…" : "Sempurnakan dengan AI"}
              </button>
              {refineError ? (
                <p className="rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
                  {refineError}
                </p>
              ) : null}
              {refined ? (
                <div className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--yh-text-secondary)]">
                      Hasil penyempurnaan
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("refined", refined)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                    >
                      {copiedId === "refined" ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Salin
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap break-words text-sm text-[var(--yh-text-primary)]">
                    {refined}
                  </pre>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PromptCard({
  item,
  favorite,
  copied,
  onToggleFavorite,
  onCopy,
}: {
  item: AiPrompt;
  favorite: boolean;
  copied: boolean;
  onToggleFavorite: () => void;
  onCopy: () => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--yh-text-primary)]">{item.title}</h3>
          <span className="mt-1 inline-block rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--yh-text-muted)]">
            {item.category}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={favorite ? "Hapus dari favorit" : "Tandai favorit"}
          aria-pressed={favorite}
          className="rounded-full p-1.5 text-[var(--yh-text-muted)] transition-colors hover:text-[var(--yh-accent-text)]"
        >
          <Star
            className="h-4 w-4"
            aria-hidden="true"
            fill={favorite ? "currentColor" : "none"}
          />
        </button>
      </div>
      <p className="text-xs leading-relaxed text-[var(--yh-text-secondary)]">{item.use}</p>
      <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3 text-xs leading-relaxed text-[var(--yh-text-primary)]">
        {item.prompt}
      </pre>
      <button
        type="button"
        onClick={onCopy}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {copied ? "Tersalin" : "Salin prompt"}
      </button>
    </article>
  );
}
