import { formatMinutes } from "@/lib/format";
import type { BookingDTO, TimeWindow } from "@/lib/types";

function formatWindow(window: TimeWindow): string {
  return `${window.day} ${formatMinutes(window.startMinute)} - ${formatMinutes(window.endMinute)}`;
}

function formatBooking(booking: BookingDTO): string {
  return `${booking.title}: ${formatWindow(booking)} (${booking.startDate} to ${booking.endDate})`;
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

export function ResultSchedule({
  availability,
  bookings,
}: {
  availability: TimeWindow[];
  bookings: BookingDTO[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <ScheduleList title="Weekly availability" items={availability.map(formatWindow)} />
      <ScheduleList title="Sample timetable" items={bookings.map(formatBooking)} />
    </div>
  );
}
