import fs from "node:fs";
import path from "node:path";
import { History } from "lucide-react";

export default function ChangelogPage() {
  let content = "Changelog belum tersedia.";
  try {
    content = fs.readFileSync(path.join(process.cwd(), "CHANGELOG.md"), "utf8");
  } catch {
    // Keep fallback text when file is unavailable.
  }

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header>
          <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
            <History className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Changelog
          </h1>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            Riwayat perubahan dan rilis Yas-Hub.
          </p>
        </header>
        <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)]">
          <pre className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--yh-text-secondary)]">
            {content}
          </pre>
        </div>
      </div>
    </section>
  );
}