import type { BookingDTO, TimeWindow } from "@/lib/types";
import { formatMinutes } from "@/lib/format";

interface InstructorScheduleProps {
  availability: TimeWindow[];
  bookings: BookingDTO[];
}

function formatWindow(window: TimeWindow): string {
  return `${window.day} ${formatMinutes(window.startMinute)} to ${formatMinutes(window.endMinute)}`;
}

/** Read only: bookings come from the seed data and are not edited here. */
export function InstructorSchedule({ availability, bookings }: InstructorScheduleProps) {
  return (
    <div className="grid gap-4 text-sm sm:grid-cols-2">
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
      <div>
        <h4 className="font-medium text-slate-700">Booked classes</h4>
        {bookings.length === 0 ? (
          <p className="text-slate-500">No booked classes</p>
        ) : (
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-600">
            {bookings.map((booking) => (
              <li key={`${booking.title}-${booking.startDate}-${booking.startMinute}`}>
                {booking.title}: {formatWindow(booking)} ({booking.startDate} to {booking.endDate})
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
