import type { TimeWindow } from "@/lib/types";
import { formatMinutes } from "@/lib/format";

interface InstructorScheduleProps {
  availability: TimeWindow[];
}

function formatWindow(window: TimeWindow): string {
  return `${window.day} ${formatMinutes(window.startMinute)} to ${formatMinutes(window.endMinute)}`;
}

export function InstructorSchedule({ availability }: InstructorScheduleProps) {
  return (
    <div className="text-sm">
      <div>
        <h4 className="font-medium text-slate-700">Availability</h4>
        {availability.length === 0 ? (
          <p className="text-slate-500">No availability added</p>
        ) : (
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-600">
            {availability.map((window) => (
              <li key={`${window.day}-${window.startMinute}`}>{formatWindow(window)}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
