"use client";

interface TitleMatchWarningProps {
  matchedViaNormalizedTitle: boolean;
}

export default function TitleMatchWarning({ matchedViaNormalizedTitle }: TitleMatchWarningProps) {
  if (!matchedViaNormalizedTitle) {
    return null;
  }

  return (
    <div className="mb-4 rounded-[var(--yh-radius-control)] border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
      Judul ditemukan dengan variasi penulisan. Hasil pencarian mungkin tidak 100% persis.
    </div>
  );
}
