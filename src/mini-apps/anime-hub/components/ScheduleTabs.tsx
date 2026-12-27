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
      className="ah-tab-list"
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
            className="ah-tab"
          >
            {SCHEDULE_DAY_LABELS[day]}
            {today === day ? " · Hari ini" : ""}
          </button>
        );
      })}
    </div>
  );
}
