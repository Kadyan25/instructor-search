import { formatMinutes } from "@/lib/format";
import type { TimeWindow } from "@/lib/types";

function formatWindow(window: TimeWindow): string {
  return `${window.day} ${formatMinutes(window.startMinute)} - ${formatMinutes(window.endMinute)}`;
}

function ScheduleList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h4>
      {items.length === 0 ? (
        <p className="mt-1 text-sm text-slate-500">None</p>
      ) : (
        <ul className="mt-1 space-y-1 text-sm text-slate-700">
          {items.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ResultSchedule({ availability }: { availability: TimeWindow[] }) {
  return <ScheduleList title="Weekly availability" items={availability.map(formatWindow)} />;
}
