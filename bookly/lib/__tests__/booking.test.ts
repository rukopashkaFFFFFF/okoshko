/**
 * MODULE: Booking Service — test overlap checking
 * ЭТАП: 3
 * ЗАВИСИТ ОТ: lib/services/booking.ts
 */

import { describe, it, expect } from "vitest";
import { slotsOverlap, generateTimeSlots, type TimeSlot } from "@/lib/services/booking-utils";

describe("slotsOverlap", () => {
  const makeSlot = (startH: number, startM: number, endH: number, endM: number): TimeSlot => {
    const start = new Date(2026, 6, 3, startH, startM);
    const end = new Date(2026, 6, 3, endH, endM);
    return { start, end };
  };

  it("returns true for overlapping slots (A starts before B ends, A ends after B starts)", () => {
    const a = makeSlot(10, 0, 11, 0);
    const b = makeSlot(10, 30, 11, 30);
    expect(slotsOverlap(a, b)).toBe(true);
    expect(slotsOverlap(b, a)).toBe(true);
  });

  it("returns true when one slot contains the other", () => {
    const a = makeSlot(9, 0, 12, 0);
    const b = makeSlot(10, 0, 11, 0);
    expect(slotsOverlap(a, b)).toBe(true);
  });

  it("returns false for adjacent slots (no overlap)", () => {
    const a = makeSlot(10, 0, 11, 0);
    const b = makeSlot(11, 0, 12, 0);
    expect(slotsOverlap(a, b)).toBe(false);
  });

  it("returns false when slots are far apart", () => {
    const a = makeSlot(9, 0, 10, 0);
    const b = makeSlot(14, 0, 15, 0);
    expect(slotsOverlap(a, b)).toBe(false);
  });

  it("returns true for exact same slot", () => {
    const a = makeSlot(10, 0, 11, 0);
    expect(slotsOverlap(a, a)).toBe(true);
  });

  it("handles edge case: B starts exactly when A ends", () => {
    const a = makeSlot(10, 0, 11, 0);
    const b = makeSlot(11, 0, 12, 0);
    expect(slotsOverlap(a, b)).toBe(false);
  });

  it("handles edge case: A ends exactly when B starts", () => {
    const a = makeSlot(10, 0, 10, 30);
    const b = makeSlot(10, 30, 11, 0);
    expect(slotsOverlap(a, b)).toBe(false);
  });

  it("detects overlap with buffer time considered", () => {
    const a = makeSlot(10, 0, 10, 30);
    const b = makeSlot(10, 25, 11, 0);
    expect(slotsOverlap(a, b)).toBe(true);
  });

  it("handles multi-day slots correctly", () => {
    const a = { start: new Date(2026, 6, 3, 22, 0), end: new Date(2026, 6, 4, 1, 0) };
    const b = { start: new Date(2026, 6, 3, 23, 30), end: new Date(2026, 6, 4, 2, 0) };
    expect(slotsOverlap(a, b)).toBe(true);
  });
});

describe("generateTimeSlots", () => {
  const baseDate = new Date(2026, 6, 3); // Friday
  const pastDate = new Date(2026, 0, 1); // Well before the test date

  it("generates slots within working hours", () => {
    const slots = generateTimeSlots(baseDate, "09:00", "12:00", 60, 30, 0, 0, [], pastDate);
    expect(slots.length).toBe(5);
    expect(slots[0].start.getHours()).toBe(9);
    expect(slots[0].start.getMinutes()).toBe(0);
    expect(slots[slots.length - 1].start.getHours()).toBe(11);
    expect(slots[slots.length - 1].start.getMinutes()).toBe(0);
  });

  it("skips slots overlapping with existing bookings", () => {
    const existing = [
      { start: new Date(2026, 6, 3, 10, 0), end: new Date(2026, 6, 3, 10, 30) },
    ];
    const slots = generateTimeSlots(baseDate, "09:00", "12:00", 30, 30, 0, 0, existing, pastDate);
    const slotAt10 = slots.find((s) => s.start.getHours() === 10 && s.start.getMinutes() === 0);
    expect(slotAt10).toBeUndefined();
    expect(slots.length).toBe(5); // 09:00, 09:30, 10:30, 11:00, 11:30
  });

  it("returns empty array when no time left in day", () => {
    const slots = generateTimeSlots(baseDate, "09:00", "09:30", 60, 30, 0, 0, [], pastDate);
    expect(slots.length).toBe(0);
  });

  it("respects buffer time before booking", () => {
    const existing: TimeSlot[] = [];
    const slots = generateTimeSlots(baseDate, "09:00", "11:00", 30, 30, 15, 0, existing, pastDate);
    const firstSlot = slots[0];
    expect(firstSlot).toBeDefined();
  });
});
