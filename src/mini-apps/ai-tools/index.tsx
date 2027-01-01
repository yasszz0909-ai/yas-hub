"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, Check, Copy, Database, Eye, ListChecks, Search, Star } from "lucide-react";
import { AI_PROMPTS, PROMPT_CATEGORIES, type AiPrompt } from "./prompts";
import { AI_SKILLS, SKILL_CATEGORIES, type AiSkill } from "./skills";
import { copyText } from "./clipboard";
import BigPromptLibrary from "./big-library";
import { PromptPreviewDialog, type PreviewPrompt } from "./prompt-preview";

type Tab = "library" | "skills" | "big";

const FAVORITES_KEY = "yas-hub:ai-tools:favorites";

type FavoriteMap = Record<string, string[]>;

export default function AiTools() {
  const [tab, setTab] = useState<Tab>("library");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewPrompt | null>(null);
  const [favorites, setFavorites] = useState<FavoriteMap>({ prompts: [], skills: [] });

  const [promptQuery, setPromptQuery] = useState("");
  const [promptCategory, setPromptCategory] = useState<string>("Semua");
  const [promptFavoriteOnly, setPromptFavoriteOnly] = useState(false);

  const [skillQuery, setSkillQuery] = useState("");
  const [skillCategory, setSkillCategory] = useState<string>("Semua");
  const [skillFavoriteOnly, setSkillFavoriteOnly] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        // Format lama: hanya daftar id prompt.
        setFavorites({
          prompts: parsed.filter((item): item is string => typeof item === "string"),
          skills: [],
        });
        return;
      }
      if (parsed && typeof parsed === "object") {
        const record = parsed as Partial<FavoriteMap>;
        setFavorites({
          prompts: Array.isArray(record.prompts)
            ? record.prompts.filter((item): item is string => typeof item === "string")
            : [],
          skills: Array.isArray(record.skills)
            ? record.skills.filter((item): item is string => typeof item === "string")
            : [],
        });
      }
    } catch {
      // Data rusak: mulai dari kosong.
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Penyimpanan penuh atau diblokir.
    }
  }, [favorites]);

  const filteredPrompts = useMemo(() => {
    const needle = promptQuery.trim().toLowerCase();
    return AI_PROMPTS.filter((item) => {
      if (promptCategory !== "Semua" && item.category !== promptCategory) return false;
      if (promptFavoriteOnly && !favorites.prompts.includes(item.id)) return false;
      if (!needle) return true;
      return (
        item.title.toLowerCase().includes(needle) ||
        item.use.toLowerCase().includes(needle) ||
        item.prompt.toLowerCase().includes(needle)
      );
    });
  }, [promptQuery, promptCategory, promptFavoriteOnly, favorites.prompts]);

  const filteredSkills = useMemo(() => {
    const needle = skillQuery.trim().toLowerCase();
    return AI_SKILLS.filter((item) => {
      if (skillCategory !== "Semua" && item.category !== skillCategory) return false;
      if (skillFavoriteOnly && !favorites.skills.includes(item.id)) return false;
      if (!needle) return true;
      return (
        item.name.toLowerCase().includes(needle) ||
        item.summary.toLowerCase().includes(needle) ||
        item.steps.some((step) => step.toLowerCase().includes(needle))
      );
    });
  }, [skillQuery, skillCategory, skillFavoriteOnly, favorites.skills]);

  const toggleFavorite = (kind: "prompts" | "skills", id: string) => {
    setFavorites((prev) => ({
      ...prev,
      [kind]: prev[kind].includes(id)
        ? prev[kind].filter((item) => item !== id)
        : [...prev[kind], id],
    }));
  };

  const handleCopy = async (id: string, value: string) => {
    const ok = await copyText(value);
    if (!ok) return;
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1800);
  };

  const fieldClass =
    "w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-[var(--yh-text-primary)]">AI Tools</h1>
        <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
          {AI_PROMPTS.length} prompt pilihan, pustaka komunitas 100.000 prompt, dan {AI_SKILLS.length}{" "}
          alur kerja (skill) berserta langkahnya. Salin, sesuaikan, tempel ke chatbot AI pilihanmu.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "library" as const, label: `Pustaka Prompt (${AI_PROMPTS.length})`, icon: BookOpen },
          { id: "skills" as const, label: `Skills Library (${AI_SKILLS.length})`, icon: ListChecks },
          { id: "big" as const, label: "Pustaka 100K", icon: Database },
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

      {tab === "big" ? (
        <BigPromptLibrary />
      ) : tab === "library" ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={promptQuery}
                onChange={(event) => setPromptQuery(event.target.value)}
                placeholder="Cari prompt, mis. ringkas, coding, video…"
                className={`${fieldClass} pl-9`}
                aria-label="Cari prompt"
              />
            </div>
            <button
              type="button"
              aria-pressed={promptFavoriteOnly}
              onClick={() => setPromptFavoriteOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border px-3 py-2 text-sm font-medium transition-colors ${
                promptFavoriteOnly
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                  : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
              }`}
            >
              <Star
                className="h-4 w-4"
                aria-hidden="true"
                fill={promptFavoriteOnly ? "currentColor" : "none"}
              />
              Favorit
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["Semua", ...PROMPT_CATEGORIES].map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={promptCategory === item}
                onClick={() => setPromptCategory(item)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  promptCategory === item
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
                  favorite={favorites.prompts.includes(item.id)}
                  copied={copiedId === item.id}
                  onToggleFavorite={() => toggleFavorite("prompts", item.id)}
                  onCopy={() => handleCopy(item.id, item.prompt)}
                  onPreview={() =>
                    setPreview({
                      title: item.title,
                      category: item.category,
                      use: item.use,
                      prompt: item.prompt,
                      sourceUrl: item.sourceUrl,
                      sourceLabel: item.sourceLabel,
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={skillQuery}
                onChange={(event) => setSkillQuery(event.target.value)}
                placeholder="Cari skill, mis. debug, riset, storyboard…"
                className={`${fieldClass} pl-9`}
                aria-label="Cari skill"
              />
            </div>
            <button
              type="button"
              aria-pressed={skillFavoriteOnly}
              onClick={() => setSkillFavoriteOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border px-3 py-2 text-sm font-medium transition-colors ${
                skillFavoriteOnly
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                  : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
              }`}
            >
              <Star
                className="h-4 w-4"
                aria-hidden="true"
                fill={skillFavoriteOnly ? "currentColor" : "none"}
              />
              Favorit
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["Semua", ...SKILL_CATEGORIES].map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={skillCategory === item}
                onClick={() => setSkillCategory(item)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  skillCategory === item
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <p className="text-xs text-[var(--yh-text-muted)]">
            {filteredSkills.length} skill ditampilkan
          </p>

          {filteredSkills.length === 0 ? (
            <div className="rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-center text-sm text-[var(--yh-text-secondary)]">
              Tidak ada skill yang cocok dengan pencarianmu.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredSkills.map((item) => (
                <SkillCard
                  key={item.id}
                  item={item}
                  favorite={favorites.skills.includes(item.id)}
                  copied={copiedId === item.id}
                  onToggleFavorite={() => toggleFavorite("skills", item.id)}
                  onCopy={() => handleCopy(item.id, item.prompt)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <PromptPreviewDialog
        item={preview}
        copied={copiedId === "preview"}
        onClose={() => setPreview(null)}
        onCopy={() => {
          if (preview) void handleCopy("preview", preview.prompt);
        }}
      />
    </div>
  );
}

function PromptCard({
  item,
  favorite,
  copied,
  onToggleFavorite,
  onCopy,
  onPreview,
}: {
  item: AiPrompt;
  favorite: boolean;
  copied: boolean;
  onToggleFavorite: () => void;
  onCopy: () => void;
  onPreview: () => void;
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
      {item.sourceUrl ? (
        <a
          href={item.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-fit text-[11px] text-[var(--yh-text-muted)] underline decoration-dotted underline-offset-2 hover:text-[var(--yh-accent-text)]"
        >
          Sumber: {item.sourceLabel ?? "komunitas"}
        </a>
      ) : null}
      <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3 text-xs leading-relaxed text-[var(--yh-text-primary)]">
        {item.prompt}
      </pre>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onPreview}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Pratinjau
        </button>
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
      </div>
    </article>
  );
}

function SkillCard({
  item,
  favorite,
  copied,
  onToggleFavorite,
  onCopy,
}: {
  item: AiSkill;
  favorite: boolean;
  copied: boolean;
  onToggleFavorite: () => void;
  onCopy: () => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--yh-text-primary)]">{item.name}</h3>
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

      <p className="text-xs leading-relaxed text-[var(--yh-text-secondary)]">{item.summary}</p>

      <ol className="space-y-1.5">
        {item.steps.map((step, index) => (
          <li
            key={step}
            className="flex gap-2 text-xs leading-relaxed text-[var(--yh-text-primary)]"
          >
            <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--yh-border-surface)] text-[10px] font-semibold text-[var(--yh-text-muted)]">
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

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
        {copied ? "Tersalin" : "Salin prompt skill"}
      </button>
    </article>
  );
}
