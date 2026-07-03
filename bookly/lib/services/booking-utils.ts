/**
 * MODULE: Booking Utils — pure functions, no Prisma, testable
 * ЭТАП: 3
 */

export interface TimeSlot {
  start: Date;
  end: Date;
}

export function slotsOverlap(a: TimeSlot, b: TimeSlot): boolean {
  return a.start < b.end && a.end > b.start;
}

export function generateTimeSlots(
  date: Date,
  workStart: string,
  workEnd: string,
  durationMinutes: number,
  stepMinutes: number = 30,
  bufferBefore: number = 0,
  bufferAfter: number = 0,
  existingBookings: TimeSlot[] = [],
  now?: Date
): TimeSlot[] {
  const [startH, startM] = workStart.split(":").map(Number);
  const [endH, endM] = workEnd.split(":").map(Number);

  const slots: TimeSlot[] = [];
  const currentTime = now ?? new Date();

  let current = new Date(date);
  current.setHours(startH, startM, 0, 0);

  const workEndTime = new Date(date);
  workEndTime.setHours(endH, endM, 0, 0);

  const totalDuration = durationMinutes + bufferBefore + bufferAfter;

  while (current.getTime() + totalDuration * 60000 <= workEndTime.getTime()) {
    const slotStart = new Date(current.getTime() + bufferBefore * 60000);
    const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60000);

    if (slotStart <= currentTime) {
      current = new Date(current.getTime() + stepMinutes * 60000);
      continue;
    }

    const overlaps = existingBookings.some((b) =>
      slotsOverlap({ start: slotStart, end: slotEnd }, b)
    );

    if (!overlaps) {
      slots.push({ start: slotStart, end: slotEnd });
    }

    current = new Date(current.getTime() + stepMinutes * 60000);
  }

  return slots;
}
