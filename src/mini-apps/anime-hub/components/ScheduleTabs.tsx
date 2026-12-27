"use client";

import type { ScheduleDayName } from "../types";
import { SCHEDULE_DAY_LABELS, SCHEDULE_DAY_ORDER } from "../format";

interface ScheduleTabsProps {
  selected: ScheduleDayName | null;
  today?: ScheduleDayName | null;
  onSelect: (day: ScheduleDayName) => void;
}

export default function ScheduleTabs({
  selected,
  today,
  onSelect,
}: ScheduleTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Pilih hari jadwal"
      className="flex flex-wrap gap-2"
    >
      {SCHEDULE_DAY_ORDER.map((day) => {
        const active = selected === day;
        return (
          <button
            key={day}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(day)}
            className={`rounded-[var(--yh-radius-pill)] border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] ${
              active
                ? "border-transparent bg-[var(--yh-accent)] text-[var(--yh-accent-fg)]"
                : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            }`}
          >
            {SCHEDULE_DAY_LABELS[day]}
            {today === day ? " (Hari ini)" : ""}
          </button>
        );
      })}
    </div>
  );
}
