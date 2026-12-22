/** 780 -> "1:00 PM" */
export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = String(total % 60).padStart(2, "0");
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
}

/** "14:30" (from <input type="time">) -> 870 */
export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

/** 870 -> "14:30" */
export function minutesToTime(total: number): string {
  const hours = String(Math.floor(total / 60)).padStart(2, "0");
  return `${hours}:${String(total % 60).padStart(2, "0")}`;
}

export function formatGrade(grade: number): string {
  return grade === 0 ? "K" : String(grade);
}

export function formatBand(band: { minGrade: number; maxGrade: number }): string {
  return `${formatGrade(band.minGrade)}-${formatGrade(band.maxGrade)}`;
}
